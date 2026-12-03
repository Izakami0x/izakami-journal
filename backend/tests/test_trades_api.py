# ruff: noqa: I001

from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.catalog import ensure_catalog_defaults
from backend.app.database import get_db
from backend.app.main import app
from backend.app.models import Base, Playbook, Trade
from backend.app.settings import ensure_defaults
from backend.app.trades import _trade_diagnostics


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    with Session(engine) as db:
        ensure_defaults(db)
        ensure_catalog_defaults(db)

    def override_db():
        with Session(engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def complete_trade_payload(**overrides):
    payload = {
        "trade_date": "2026-11-26",
        "entry_time": "09:30",
        "symbol": "EURUSD",
        "direction": "LONG",
        "playbook_id": "PB01",
        "phase": "BACKTEST",
        "status": "TAKEN",
        "entry_price": "1.10000123456",
        "initial_stop": "1.09",
        "exit_price": "1.12",
        "size": "0.123456789",
        "fees": "0.10",
        "concept_ids": ["C16"],
        "evidence_links": {"ENTRY": "https://example.com/entry"},
    }
    payload.update(overrides)
    return payload


def test_create_incomplete_trade_persists_as_draft_and_is_readable(client):
    response = client.post("/api/trades", json={})

    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["sequence"] == 1
    assert trade["trade_date"] is None
    assert trade["direction"] is None
    assert trade["playbook_id"] is None
    assert trade["status"] == "TAKEN"
    assert trade["fees"] == "0"
    assert trade["draft"] == {
        "is_incomplete": True,
        "missing_required_fields": [
            "date", "symbol", "direction", "playbook", "entry_price",
            "initial_stop", "exit_price",
        ],
    }

    detail = client.get(f"/api/trades/{trade['id']}")
    assert detail.status_code == 200
    assert detail.json() == trade
    assert client.get("/api/trades").json() == [trade]


def test_create_trade_preserves_decimal_precision_extra_concepts_and_evidence(client):
    response = client.post("/api/trades", json=complete_trade_payload(
        status=" missed ",
        phase=None,
        fees="0.100000",
    ))

    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["status"] == "MISSED"
    assert trade["phase"] is None
    assert trade["entry_price"] == "1.10000123456"
    assert trade["size"] == "0.123456789"
    assert trade["fees"] == "0.1"
    assert trade["concept_ids"] == ["C16"]
    assert trade["concepts"][0]["id"] == "C16"
    assert trade["evidence_links"] == {
        "ENTRY": "https://example.com/entry",
    }
    assert trade["draft"]["is_incomplete"] is False


def test_patch_updates_only_supplied_fields_and_replaces_child_collections(client):
    created = client.post("/api/trades", json=complete_trade_payload()).json()

    response = client.patch(
        f"/api/trades/{created['id']}",
        json={
            "notes": "Updated review",
            "concept_ids": ["C01", "C16"],
            "evidence_links": {"EXIT": "https://example.com/exit"},
        },
    )

    assert response.status_code == 200, response.text
    updated = response.json()
    assert updated["notes"] == "Updated review"
    assert updated["trade_date"] == "2026-11-26"
    assert updated["entry_price"] == "1.10000123456"
    assert updated["concept_ids"] == ["C01", "C16"]
    assert updated["evidence_links"] == {
        "EXIT": "https://example.com/exit",
    }


def test_create_and_patch_reject_unknown_or_archived_new_references(client):
    assert client.post("/api/concepts/C02/archive").status_code == 200
    assert client.post("/api/playbooks/PB01/archive").status_code == 200

    archived_playbook = client.post(
        "/api/trades", json={"playbook_id": "PB01"}
    )
    archived_concept = client.post(
        "/api/trades", json={"concept_ids": ["C02"]}
    )
    unknown_playbook = client.post(
        "/api/trades", json={"playbook_id": "missing"}
    )
    unknown_concept = client.post(
        "/api/trades", json={"concept_ids": ["missing"]}
    )
    assert archived_playbook.status_code == 422
    assert archived_concept.status_code == 422
    assert unknown_playbook.status_code == 422
    assert unknown_concept.status_code == 422

    created = client.post("/api/trades", json={}).json()
    rejected = client.patch(
        f"/api/trades/{created['id']}",
        json={"playbook_id": "PB01"},
    )
    assert rejected.status_code == 422


def test_historical_trade_read_keeps_archived_reference_indicators(client):
    created = client.post("/api/trades", json=complete_trade_payload()).json()
    assert client.post("/api/concepts/C16/archive").status_code == 200
    assert client.post("/api/playbooks/PB01/archive").status_code == 200

    response = client.get(f"/api/trades/{created['id']}")

    assert response.status_code == 200
    trade = response.json()
    assert trade["playbook"]["id"] == "PB01"
    assert trade["playbook"]["is_archived"] is True
    assert trade["concepts"][0]["id"] == "C16"
    assert trade["concepts"][0]["is_archived"] is True

    # An edit that leaves historical references untouched remains valid.
    updated = client.patch(
        f"/api/trades/{created['id']}",
        json={"notes": "Historical record"},
    )
    assert updated.status_code == 200
    assert updated.json()["playbook"]["is_archived"] is True
    assert updated.json()["concepts"][0]["is_archived"] is True


def test_delete_trade_removes_owned_records_and_returns_not_found_afterward(client):
    created = client.post("/api/trades", json=complete_trade_payload()).json()

    deleted = client.delete(f"/api/trades/{created['id']}")

    assert deleted.status_code == 200, deleted.text
    assert deleted.json() == {"deleted": True, "id": created["id"]}
    assert client.get(f"/api/trades/{created['id']}").status_code == 404
    assert client.get("/api/trades").json() == []
    assert client.delete(f"/api/trades/{created['id']}").status_code == 404


def test_trade_input_enforces_decimal_date_time_and_enum_contract(client):
    invalid_payloads = [
        {"entry_price": 1.25},
        {"fees": "-0.01"},
        {"mae_price": "0"},
        {"trade_date": "2000-01-01"},
        {"trade_date": "2026-11-26T09:30:00"},
        {"entry_time": "24:00"},
        {"direction": "SIDEWAYS"},
        {"phase": "LIVE"},
        {"status": "PENDING"},
        {"evidence_links": {"ENTRY": "file:///local/chart.png"}},
        {"evidence_links": {"UNKNOWN": "https://example.com"}},
    ]

    for payload in invalid_payloads:
        response = client.post("/api/trades", json=payload)
        assert response.status_code == 422, (payload, response.text)


def test_trade_not_found_returns_404_and_unknown_fields_are_rejected(client):
    assert client.get("/api/trades/missing").status_code == 404
    assert client.patch("/api/trades/missing", json={"notes": "x"}).status_code == 404
    assert client.post("/api/trades", json={"unrecognized": "value"}).status_code == 422


def test_blank_status_and_fees_normalize_to_workbook_defaults(client):
    response = client.post("/api/trades", json={"status": "", "fees": ""})

    assert response.status_code == 201, response.text
    assert response.json()["status"] == "TAKEN"
    assert response.json()["fees"] == "0"


def test_trade_diagnostics_distinguish_exclusions_warnings_and_analysis_omissions(client):
    response = client.post("/api/trades", json={})
    assert response.status_code == 201, response.text
    diagnostics = response.json()["diagnostics"]

    assert {item["field"] for item in diagnostics["exclusions"]} == {
        "trade_date", "symbol", "direction", "playbook_id",
        "entry_price", "initial_stop", "exit_price",
    }
    assert diagnostics["has_exclusions"] is True
    assert [item["code"] for item in diagnostics["warnings"]] == [
        "missing_phase", "insufficient_evidence_links",
    ]
    assert diagnostics["analysis_omissions"][0]["scope"] == "time_of_day"
    assert all(item["severity"] == "exclusion" for item in diagnostics["exclusions"])


def test_trade_diagnostics_apply_directional_stop_and_currency_size_rules(client):
    long_wrong = client.post("/api/trades", json=complete_trade_payload(
        initial_stop="1.11",
    )).json()
    assert "initial_stop_wrong_side" in {
        item["code"] for item in long_wrong["diagnostics"]["exclusions"]
    }

    short_wrong = client.post("/api/trades", json=complete_trade_payload(
        direction="SHORT", initial_stop="1.09",
    )).json()
    assert "initial_stop_wrong_side" in {
        item["code"] for item in short_wrong["diagnostics"]["exclusions"]
    }

    settings = client.get("/api/settings").json()
    settings["profile"]["pnl_mode"] = "CURRENCY"
    assert client.put("/api/settings", json=settings).status_code == 200
    missing_size = client.post("/api/trades", json=complete_trade_payload(
        size=None,
    )).json()
    assert "currency_size_required" in {
        item["code"] for item in missing_size["diagnostics"]["exclusions"]
    }


def test_trade_diagnostics_warn_without_excluding_for_quality_conditions(client):
    trade = client.post("/api/trades", json=complete_trade_payload(
        entry_time=None,
        phase=None,
        symbol="UNCONFIGURED",
        evidence_links={"EXIT": "https://example.com/exit"},
    )).json()
    diagnostics = trade["diagnostics"]
    assert diagnostics["exclusions"] == []
    warning_codes = {item["code"] for item in diagnostics["warnings"]}
    assert warning_codes == {"missing_phase", "insufficient_evidence_links"}
    assert [item["code"] for item in diagnostics["analysis_omissions"]] == [
        "missing_entry_time",
    ]

    settings = client.get("/api/settings").json()
    settings["profile"]["pnl_mode"] = "CURRENCY"
    assert client.put("/api/settings", json=settings).status_code == 200
    currency_trade = client.post("/api/trades", json=complete_trade_payload(
        symbol="UNCONFIGURED",
        evidence_links={
            "WEEKLY_DAILY": "https://example.com/w",
            "H4_H1": "https://example.com/h",
            "M15": "https://example.com/m",
            "ENTRY": "https://example.com/e",
            "EXIT": "https://example.com/x",
        },
    )).json()
    assert currency_trade["diagnostics"]["exclusions"] == []
    assert "unconfigured_currency_symbol" in {
        item["code"] for item in currency_trade["diagnostics"]["warnings"]
    }
    assert "insufficient_evidence_links" not in {
        item["code"] for item in currency_trade["diagnostics"]["warnings"]
    }


def test_trade_diagnostics_warn_when_playbook_has_no_required_rules(client):
    created = client.post("/api/playbooks", json={"name": "No required rules"})
    assert created.status_code == 201, created.text
    playbook_id = created.json()["id"]
    trade = client.post("/api/trades", json=complete_trade_payload(
        playbook_id=playbook_id,
    )).json()
    assert "playbook_has_no_required_rules" in {
        item["code"] for item in trade["diagnostics"]["warnings"]
    }
    assert trade["adherence"] == {
        "rules_required": 0,
        "rules_met": 0,
        "rule_adherence": None,
        "veto_count": 0,
        "extra_concept_count": 1,
        "plan_followed": False,
    }


def test_trade_diagnostics_cover_stop_equality_and_zero_currency_size(client):
    for direction in ("LONG", "SHORT"):
        equal_stop = client.post("/api/trades", json=complete_trade_payload(
            direction=direction,
            entry_price="1.10",
            initial_stop="1.10",
        )).json()
        assert "initial_stop_wrong_side" in {
            item["code"] for item in equal_stop["diagnostics"]["exclusions"]
        }

    r_only_without_size = client.post("/api/trades", json=complete_trade_payload(
        size=None,
    )).json()
    assert "currency_size_required" not in {
        item["code"] for item in r_only_without_size["diagnostics"]["exclusions"]
    }

    settings = client.get("/api/settings").json()
    settings["profile"]["pnl_mode"] = "CURRENCY"
    assert client.put("/api/settings", json=settings).status_code == 200
    zero_size = client.post("/api/trades", json=complete_trade_payload(
        size="0",
    )).json()
    assert "currency_size_required" in {
        item["code"] for item in zero_size["diagnostics"]["exclusions"]
    }


def test_trade_diagnostics_are_consistent_across_list_detail_and_patch(client):
    created = client.post("/api/trades", json=complete_trade_payload(
        phase=None,
        entry_time=None,
    )).json()
    trade_id = created["id"]

    listed = client.get("/api/trades").json()[0]
    detailed = client.get(f"/api/trades/{trade_id}").json()
    assert listed["diagnostics"] == detailed["diagnostics"]

    updated = client.patch(f"/api/trades/{trade_id}", json={
        "phase": "BACKTEST",
        "entry_time": "10:15",
        "evidence_links": {
            "WEEKLY_DAILY": "https://example.com/w",
            "H4_H1": "https://example.com/h",
            "M15": "https://example.com/m",
            "ENTRY": "https://example.com/e",
        },
    }).json()
    remaining_warning_codes = {item["code"] for item in updated["diagnostics"]["warnings"]}
    assert "missing_phase" not in remaining_warning_codes
    assert "insufficient_evidence_links" not in remaining_warning_codes
    assert updated["diagnostics"]["analysis_omissions"] == []
    assert updated["diagnostics"]["exclusions"] == []



def test_trade_diagnostics_warn_for_workbook_mae_mfe_inconsistencies_by_direction(client):
    cases = [
        ("LONG", "1.10000123456", "1.12", "1.1001", "1.119", "1.09"),
        ("SHORT", "1.10000123456", "1.09", "1.10", "1.0901", "1.11"),
    ]
    for direction, entry, exit_price, mae, mfe, stop in cases:
        trade = client.post("/api/trades", json=complete_trade_payload(
            direction=direction,
            entry_price=entry,
            exit_price=exit_price,
            initial_stop=stop,
            mae_price=mae,
            mfe_price=mfe,
        )).json()
        warning_codes = {item["code"] for item in trade["diagnostics"]["warnings"]}
        assert "mae_inconsistent_with_entry_exit" in warning_codes
        assert "mfe_inconsistent_with_entry_exit" in warning_codes
        assert trade["diagnostics"]["exclusions"] == []
        assert any(item["field"] == "mae_price" for item in trade["diagnostics"]["warnings"])
        assert any(item["field"] == "mfe_price" for item in trade["diagnostics"]["warnings"])


def test_trade_diagnostics_accept_mae_mfe_interval_boundaries(client):
    cases = [
        ("LONG", "1.10000123456", "1.12", "1.10000123456", "1.12", "1.09"),
        ("SHORT", "1.10000123456", "1.09", "1.10000123456", "1.09", "1.11"),
    ]
    for direction, entry, exit_price, mae, mfe, stop in cases:
        trade = client.post("/api/trades", json=complete_trade_payload(
            direction=direction,
            entry_price=entry,
            exit_price=exit_price,
            initial_stop=stop,
            mae_price=mae,
            mfe_price=mfe,
        )).json()
        warning_codes = {item["code"] for item in trade["diagnostics"]["warnings"]}
        assert "mae_inconsistent_with_entry_exit" not in warning_codes
        assert "mfe_inconsistent_with_entry_exit" not in warning_codes
        assert trade["diagnostics"]["exclusions"] == []

@pytest.mark.parametrize(
    ("field", "diagnostic_code"),
    [
        ("trade_date", "missing_required_trade_date"),
        ("symbol", "missing_required_symbol"),
        ("direction", "missing_required_direction"),
        ("playbook_id", "missing_required_playbook_id"),
        ("entry_price", "missing_required_entry_price"),
        ("initial_stop", "missing_required_initial_stop"),
        ("exit_price", "missing_required_exit_price"),
    ],
)
def test_each_missing_core_field_independently_excludes_trade(
    client, field, diagnostic_code,
):
    response = client.post(
        "/api/trades",
        json=complete_trade_payload(**{field: None}),
    )

    assert response.status_code == 201, response.text
    diagnostics = response.json()["diagnostics"]
    missing_field_codes = {
        item["code"]
        for item in diagnostics["exclusions"]
        if item["code"].startswith("missing_required_")
    }
    assert missing_field_codes == {diagnostic_code}
    assert diagnostics["has_exclusions"] is True


def test_complete_core_fields_do_not_trigger_missing_field_exclusions(client):
    response = client.post("/api/trades", json=complete_trade_payload())

    assert response.status_code == 201, response.text
    diagnostics = response.json()["diagnostics"]
    assert not [
        item for item in diagnostics["exclusions"]
        if item["code"].startswith("missing_required_")
    ]

def test_unresolved_playbook_diagnostic_handles_defensive_missing_reference():
    evidence_links = {
        "WEEKLY_DAILY": "https://example.com/weekly",
        "H4_H1": "https://example.com/h4",
        "M15": "https://example.com/m15",
        "ENTRY": "https://example.com/entry",
    }
    trade = Trade(
        trade_date="2026-11-26",
        entry_time="09:30",
        symbol="EURUSD",
        direction="LONG",
        playbook_id="missing-playbook",
        phase="BACKTEST",
        entry_price="1.10",
        initial_stop="1.09",
        exit_price="1.12",
        size="1",
    )

    unresolved = _trade_diagnostics(
        trade=trade,
        playbook=None,
        required_rule_counts={},
        pnl_mode="R_ONLY",
        instrument_keys=set(),
        evidence_links=evidence_links,
    )

    assert unresolved["exclusions"] == [{
        "code": "unknown_playbook_reference",
        "field": "playbook_id",
        "message": "The referenced Playbook could not be resolved.",
        "severity": "exclusion",
        "scope": "all_statistics",
    }]
    assert unresolved["has_exclusions"] is True

    resolved = _trade_diagnostics(
        trade=trade,
        playbook=Playbook(id="missing-playbook"),
        required_rule_counts={"missing-playbook": 1},
        pnl_mode="R_ONLY",
        instrument_keys=set(),
        evidence_links=evidence_links,
    )

    assert resolved["exclusions"] == []
    assert resolved["has_exclusions"] is False
    assert all(
        item["code"] != "unknown_playbook_reference"
        for item in resolved["warnings"]
    )




def test_trade_calculation_api_includes_warning_only_trade_and_omits_time_analysis(client):
    response = client.post("/api/trades", json=complete_trade_payload(
        entry_time=None,
        phase=None,
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        size=None,
        fees="999",
    ))

    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["diagnostics"]["exclusions"] == []
    assert trade["diagnostics"]["warnings"]
    assert trade["statistical_eligibility"] == {
        "all_statistics": True,
        "time_of_day": False,
    }
    assert trade["calculation"] == {
        "risk_per_unit": "5",
        "risk_amount": "200",
        "gross_pl": "400",
        "net_pl": "400",
        "r_multiple": "2",
        "outcome": "WIN",
        "value_per_point": None,
    }


def test_trade_calculation_api_excludes_invalid_trade_without_losing_journal_record(client):
    response = client.post("/api/trades", json=complete_trade_payload(
        entry_price="100",
        initial_stop="100",
        exit_price="110",
    ))

    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["id"]
    assert trade["statistical_eligibility"] == {
        "all_statistics": False,
        "time_of_day": False,
    }
    assert trade["calculation"] is None
    assert "initial_stop_wrong_side" in {
        item["code"] for item in trade["diagnostics"]["exclusions"]
    }
    assert client.get(f"/api/trades/{trade['id']}").json()["id"] == trade["id"]


def test_trade_calculation_api_uses_currency_settings_and_multiplier_fallback(client):
    settings = client.get("/api/settings").json()
    settings["profile"]["pnl_mode"] = "CURRENCY"
    assert client.put("/api/settings", json=settings).status_code == 200

    configured = client.post("/api/trades", json=complete_trade_payload(
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        size="2",
        fees="3",
    ))
    assert configured.status_code == 201, configured.text
    configured_trade = configured.json()
    assert configured_trade["statistical_eligibility"]["all_statistics"] is True
    assert configured_trade["calculation"] == {
        "risk_per_unit": "5",
        "risk_amount": "1000000",
        "gross_pl": "2000000",
        "net_pl": "1999997",
        "r_multiple": "1.999997",
        "outcome": "WIN",
        "value_per_point": "100000",
    }

    fallback = client.post("/api/trades", json=complete_trade_payload(
        symbol="UNCONFIGURED",
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        size="2",
        fees="3",
    ))
    assert fallback.status_code == 201, fallback.text
    fallback_trade = fallback.json()
    assert "unconfigured_currency_symbol" in {
        item["code"] for item in fallback_trade["diagnostics"]["warnings"]
    }
    assert fallback_trade["statistical_eligibility"]["all_statistics"] is True
    assert fallback_trade["calculation"] == {
        "risk_per_unit": "5",
        "risk_amount": "10",
        "gross_pl": "20",
        "net_pl": "17",
        "r_multiple": "1.7",
        "outcome": "WIN",
        "value_per_point": "1",
    }


def test_trade_api_adherence_applies_d033_archive_interval_and_restore(client):
    present_without_c01 = ["C02", "C09", "C11", "C12", "C14", "C16"]
    historical = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=present_without_c01,
            mistake_tag=None,
        ),
    )
    assert historical.status_code == 201, historical.text
    historical_trade = historical.json()
    assert historical_trade["adherence"] == {
        "rules_required": 6,
        "rules_met": 5,
        "rule_adherence": "0.8333333333333333333333333333",
        "veto_count": 0,
        "extra_concept_count": 1,
        "plan_followed": False,
    }

    assert client.post("/api/concepts/C01/archive").status_code == 200

    # A new Trade cannot select archived C01; D-033 removes that rule from
    # this Trade's denominator without deleting the Playbook relationship.
    during_archive = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=present_without_c01,
            mistake_tag=None,
        ),
    )
    assert during_archive.status_code == 201, during_archive.text
    during_archive_trade = during_archive.json()
    assert during_archive_trade["adherence"] == {
        "rules_required": 5,
        "rules_met": 5,
        "rule_adherence": "1",
        "veto_count": 0,
        "extra_concept_count": 1,
        "plan_followed": True,
    }

    # Historical records continue using the retained relationship while the
    # Concept is archived; restoring clears the interval and current config
    # again applies to every Trade, including one created during the interval.
    assert client.get(
        f"/api/trades/{historical_trade['id']}"
    ).json()["adherence"]["rules_required"] == 6
    assert client.post("/api/concepts/C01/restore").status_code == 200
    restored_view = client.get(
        f"/api/trades/{during_archive_trade['id']}"
    ).json()["adherence"]
    assert restored_view["rules_required"] == 6
    assert restored_view["rules_met"] == 5
    assert restored_view["rule_adherence"] == "0.8333333333333333333333333333"
    assert restored_view["plan_followed"] is False


def test_trade_api_adherence_plan_followed_requires_no_veto_or_mistake(client):
    vetoed = client.post(
        "/api/trades",
        json=complete_trade_payload(concept_ids=["C01", "C02", "C09", "C11", "C12", "C13", "C14"]),
    )
    assert vetoed.status_code == 201, vetoed.text
    assert vetoed.json()["adherence"]["rule_adherence"] == "1"
    assert vetoed.json()["adherence"]["veto_count"] == 1
    assert vetoed.json()["adherence"]["plan_followed"] is False

    mistaken = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=["C01", "C02", "C09", "C11", "C12", "C14"],
            mistake_tag="FOMO/chased",
        ),
    )
    assert mistaken.status_code == 201, mistaken.text
    assert mistaken.json()["adherence"]["rule_adherence"] == "1"
    assert mistaken.json()["adherence"]["plan_followed"] is False


def test_dashboard_aggregates_include_only_eligible_trades_in_journal_order(client):
    win = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-26",
        entry_time=None,
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        phase=None,
        status="TAKEN",
    ))
    loss = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-24",
        entry_price="100",
        initial_stop="95",
        exit_price="95",
        phase="FORWARD_TEST",
        status="TAKEN",
    ))
    breakeven = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-25",
        entry_price="100",
        initial_stop="95",
        exit_price="100",
        phase="BACKTEST",
        status="MISSED",
    ))
    invalid = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-25",
        entry_price="100",
        initial_stop="100",
        exit_price="110",
        phase="BACKTEST",
        status="TAKEN",
    ))
    draft = client.post("/api/trades", json={})
    assert all(
        response.status_code == 201
        for response in (win, loss, breakeven, invalid, draft)
    )
    assert win.json()["statistical_eligibility"] == {
        "all_statistics": True,
        "time_of_day": False,
    }

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["filters"] == {
        "playbook_id": None,
        "from_date": None,
        "to_date": None,
        "phase": None,
        "status": None,
    }
    assert result["eligible_trade_count"] == 3
    assert result["logged_trade_count"] == 5
    overall_verdict = result["metrics"].pop("overall_verdict")
    expectancy = result["metrics"].pop("expectancy")
    cumulative_r_curve = result["metrics"].pop("cumulative_r_curve")
    daily_r_series = result["metrics"].pop("daily_r_series")
    recent_trades = result["metrics"].pop("recent_trades")
    equity_curve = result["metrics"].pop("equity_curve")
    monthly_r_calendar = result["metrics"].pop("monthly_r_calendar")
    assert result["metrics"].pop("net_r") == "1"
    assert overall_verdict == {
        "code": "TOO_EARLY",
        "label": "Too early to judge",
        "detail": "3 of 30 trades logged",
    }
    assert expectancy == {
        "expectancy_r": "0.3333333333333333333333333333",
        "winners_add_r": "0.6666666666666666666666666666",
        "losers_take_r": "0.3333333333333333333333333333",
        "next_100_trades_r": "33.33333333333333333333333333",
        "break_even_win_rate": "0.3333333333333333333333333333",
    }
    assert cumulative_r_curve == {
        "points": [
            {"trade_index": 1, "cumulative_r": "2", "peak_r": "2", "drawdown_r": "0"},
            {"trade_index": 2, "cumulative_r": "1", "peak_r": "2", "drawdown_r": "-1"},
            {"trade_index": 3, "cumulative_r": "1", "peak_r": "2", "drawdown_r": "-1"},
        ],
        "peak_r": "2",
        "max_drawdown_r": "1",
    }
    assert daily_r_series == [
        {"date": "2026-11-24", "net_r": "-1", "trade_count": 1},
        {"date": "2026-11-25", "net_r": "0", "trade_count": 1},
        {"date": "2026-11-26", "net_r": "2", "trade_count": 1},
    ]
    assert recent_trades == [
        {
            "id": win.json()["id"],
            "trade_date": "2026-11-26",
            "symbol": "EURUSD",
            "r_multiple": "2",
        },
        {
            "id": breakeven.json()["id"],
            "trade_date": "2026-11-25",
            "symbol": "EURUSD",
            "r_multiple": "0",
        },
        {
            "id": loss.json()["id"],
            "trade_date": "2026-11-24",
            "symbol": "EURUSD",
            "r_multiple": "-1",
        },
    ]
    assert monthly_r_calendar == [
        {
            "month": "2026-11",
            "days": [
                {"date": "2026-11-24", "net_r": "-1", "trade_count": 1},
                {"date": "2026-11-25", "net_r": "0", "trade_count": 1},
                {"date": "2026-11-26", "net_r": "2", "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 3, "net_r": "1", "trade_count": 3},
            ],
        },
    ]
    assert equity_curve == [
        {"trade_index": 1, "equity": "10400", "drawdown_pct": "0"},
        {
            "trade_index": 2,
            "equity": "10200",
            "drawdown_pct": "-0.01923076923076923076923076923",
        },
        {
            "trade_index": 3,
            "equity": "10200",
            "drawdown_pct": "-0.01923076923076923076923076923",
        },
    ]
    execution = result["metrics"].pop("execution_behavior")
    date_range_comparisons = result["metrics"].pop("date_range_comparisons")
    assert set(date_range_comparisons) == {"playbooks", "phases", "statuses"}
    entity_breakdowns = result["metrics"].pop("per_entity_breakdowns")
    assert set(entity_breakdowns) == {
        "instruments", "directions", "concepts", "sessions", "weekdays", "entry_hours",
    }
    expected_std_r = (Decimal("7") / Decimal("3")).sqrt()
    expected_t_stat = (Decimal("1") / Decimal("3")) / (
        expected_std_r / Decimal("3").sqrt()
    )
    assert result["metrics"] == {
        "trade_count": 3,
        "wins": 1,
        "losses": 1,
        "breakeven": 1,
        "win_rate": "0.3333333333333333333333333333",
        "gross_profit": "400",
        "gross_loss": "200",
        "profit_factor": "2",
        "net_pl": "200",
        "average_net_pl": "66.66666666666666666666666667",
        "average_win_pl": "400",
        "average_loss_pl": "200",
        "payoff_ratio": "2",
        "expectancy_pl": "66.66666666666666666666666667",
        "largest_win": "400",
        "largest_loss": "-200",
        "loss_rate": "0.3333333333333333333333333333",
        "average_r": "0.3333333333333333333333333333",
        "standard_deviation_r": format(expected_std_r, "f"),
        "t_stat": format(expected_t_stat, "f"),
        "sample_vs_minimum": "3 / 30",
        "sample_size_ok": False,
        "return_on_starting_balance": "0.02",
        "days_traded": 3,
        "winning_days": 1,
        "daily_win_rate": "0.3333333333333333333333333333",
        "current_equity": "10200",
        "peak_equity": "10400",
        "current_drawdown": "-200",
        "current_drawdown_pct": "-0.01923076923076923076923076923",
        "max_drawdown": "200",
        "max_drawdown_pct": "0.01923076923076923076923076923",
        "recovery_factor": "1",
        "risk_reward": {
            "average_winner_r": "2",
            "average_loser_r": "-1",
            "realized_reward_risk": "2",
            "average_mae_winners": None,
            "average_mae_losers": None,
            "average_mfe_winners": None,
            "average_mfe_losers": None,
            "winner_capture_pct": None,
            "losers_mfe_at_least_1r_pct": None,
            "winners_mae_at_least_half_r_pct": None,
            "trades_with_both_excursions": 0,
            "eligible_trade_count": 3,
        },
        "target_tests": [
            {
                "target_r": "1", "eligible_count": 0, "reached_count": 0,
                "reach_probability": None, "estimated_expectancy_r": None,
            },
            {
                "target_r": "1.5", "eligible_count": 0, "reached_count": 0,
                "reach_probability": None, "estimated_expectancy_r": None,
            },
            {
                "target_r": "2", "eligible_count": 0, "reached_count": 0,
                "reach_probability": None, "estimated_expectancy_r": None,
            },
            {
                "target_r": "3", "eligible_count": 0, "reached_count": 0,
                "reach_probability": None, "estimated_expectancy_r": None,
            },
            {
                "target_r": "4", "eligible_count": 0, "reached_count": 0,
                "reach_probability": None, "estimated_expectancy_r": None,
            },
        ],
    }

    assert execution["kpis"]["adherence_target"] == "0.7"
    assert execution["kpis"]["days_traded"] == 3
    assert execution["kpis"]["day_win_rate"] == "0.3333333333333333333333333333"
    assert execution["kpis"]["weeks_traded"] == 1
    assert execution["kpis"]["max_win_streak"] == 1
    assert execution["kpis"]["max_loss_streak"] == 1
    assert isinstance(execution["kpis"]["trades_with_veto"], int)
    assert "followed" in execution["plan_followed_comparison"]
    assert "not_followed" in execution["plan_followed_comparison"]
    assert "100_PERCENT" in execution["adherence_bands"]
    assert "FOMO/chased" in execution["mistake_tag_performance"]


def test_dashboard_monthly_r_calendar_uses_filtered_statistically_eligible_trades(client):
    trades = [
        complete_trade_payload(
            trade_date="2026-11-01", entry_price="100", initial_stop="95",
            exit_price="110", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-11-01", entry_price="100", initial_stop="95",
            exit_price="95", status="MISSED",
        ),
        complete_trade_payload(
            trade_date="2026-11-08", entry_price="100", initial_stop="95",
            exit_price="100", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-12-01", entry_price="100", initial_stop="95",
            exit_price="110", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-11-01", entry_price="100", initial_stop="100",
            exit_price="110", status="TAKEN",
        ),
    ]
    responses = [client.post("/api/trades", json=payload) for payload in trades]
    assert all(response.status_code == 201 for response in responses)

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["eligible_trade_count"] == 4
    assert result["metrics"]["monthly_r_calendar"] == [
        {
            "month": "2026-11",
            "days": [
                {"date": "2026-11-01", "net_r": "1", "trade_count": 2},
                {"date": "2026-11-08", "net_r": "0", "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": "1", "trade_count": 2},
                {"week_index": 1, "net_r": "0", "trade_count": 1},
            ],
        },
        {
            "month": "2026-12",
            "days": [
                {"date": "2026-12-01", "net_r": "2", "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": "2", "trade_count": 1},
            ],
        },
    ]


    missed_only = client.get(
        "/api/dashboard/aggregates",
        params={"status": "MISSED"},
    )
    assert missed_only.status_code == 200, missed_only.text
    assert missed_only.json()["metrics"]["monthly_r_calendar"] == [
        {
            "month": "2026-11",
            "days": [
                {"date": "2026-11-01", "net_r": "-1", "trade_count": 1},
            ],
            "weeks": [
                {"week_index": 0, "net_r": "-1", "trade_count": 1},
            ],
        },
    ]


def test_dashboard_execution_behavior_exposes_workbook_shares_alert_and_low_sample_flags(client):
    evidence = {
        "WEEKLY_DAILY": "https://example.com/weekly",
        "H4_H1": "https://example.com/h4",
        "M15": "https://example.com/m15",
        "ENTRY": "https://example.com/entry",
    }
    complete_rules = ["C01", "C02", "C09", "C11", "C12", "C14"]
    trades = [
        complete_trade_payload(
            exit_price="1.09", concept_ids=complete_rules,
            mistake_tag="FOMO/chased", evidence_links=evidence,
        ),
        complete_trade_payload(
            exit_price="1.09", concept_ids=complete_rules,
            mistake_tag=None,
        ),
        complete_trade_payload(
            exit_price="1.09", concept_ids=complete_rules,
            mistake_tag=None,
        ),
    ]
    for payload in trades:
        response = client.post("/api/trades", json=payload)
        assert response.status_code == 201, response.text

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    execution = response.json()["metrics"]["execution_behavior"]
    kpis = execution["kpis"]
    assert kpis["trades_with_mistake_tag"] == 1
    assert kpis["mistake_tag_share"] == "0.3333333333333333333333333333"
    assert kpis["full_screenshot_evidence_trades"] == 1
    assert kpis["full_screenshot_evidence_share"] == "0.3333333333333333333333333333"
    assert kpis["current_streak"] == -3
    assert kpis["losing_streak_alert"] is True
    assert kpis["losing_streak_alert_threshold"] == 3
    assert execution["plan_followed_comparison"]["followed"]["flag"] == "low sample"
    assert execution["plan_followed_comparison"]["not_followed"]["flag"] == "low sample"
    assert execution["adherence_bands"]["100_PERCENT"]["flag"] == "low sample"
    assert execution["mistake_tag_performance"]["None"]["flag"] == "low sample"
    assert execution["mistake_tag_performance"]["FOMO/chased"]["flag"] == "low sample"


def test_dashboard_execution_behavior_preserves_empty_share_and_alert_semantics(client):
    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    kpis = response.json()["metrics"]["execution_behavior"]["kpis"]
    assert kpis["mistake_tag_share"] == "0"
    assert kpis["full_screenshot_evidence_share"] is None
    assert kpis["losing_streak_alert"] is False
    assert kpis["losing_streak_alert_threshold"] == 3


def test_dashboard_aggregates_apply_inclusive_date_playbook_phase_and_status_filters(client):
    client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-24",
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        phase="BACKTEST",
        status="TAKEN",
    ))
    client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-25",
        entry_price="100",
        initial_stop="95",
        exit_price="95",
        phase="FORWARD_TEST",
        status="TAKEN",
    ))
    client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-25",
        entry_price="100",
        initial_stop="95",
        exit_price="100",
        phase="BACKTEST",
        status="MISSED",
    ))

    response = client.get(
        "/api/dashboard/aggregates",
        params={
            "playbook_id": "PB01",
            "from_date": "2026-11-25",
            "to_date": "2026-11-25",
            "phase": "backtest",
            "status": "missed",
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["filters"] == {
        "playbook_id": "PB01",
        "from_date": "2026-11-25",
        "to_date": "2026-11-25",
        "phase": "BACKTEST",
        "status": "MISSED",
    }
    assert result["eligible_trade_count"] == 1
    assert result["logged_trade_count"] == 3
    assert result["metrics"]["net_r"] == "0"
    assert result["metrics"]["overall_verdict"] == {
        "code": "TOO_EARLY",
        "label": "Too early to judge",
        "detail": "1 of 30 trades logged",
    }
    assert result["metrics"]["cumulative_r_curve"] == {
        "points": [
            {"trade_index": 1, "cumulative_r": "0", "peak_r": "0", "drawdown_r": "0"},
        ],
        "peak_r": "0",
        "max_drawdown_r": "0",
    }
    assert result["metrics"]["daily_r_series"] == [
        {"date": "2026-11-25", "net_r": "0", "trade_count": 1},
    ]
    assert result["metrics"]["recent_trades"] == [
        {
            "id": client.get("/api/trades").json()[2]["id"],
            "trade_date": "2026-11-25",
            "symbol": "EURUSD",
            "r_multiple": "0",
        },
    ]
    assert result["metrics"]["expectancy"] == {
        "expectancy_r": "0",
        "winners_add_r": "0",
        "losers_take_r": "0",
        "next_100_trades_r": "0",
        "break_even_win_rate": None,
    }
    assert result["metrics"]["trade_count"] == 1
    assert result["metrics"]["breakeven"] == 1
    assert result["metrics"]["wins"] == 0
    assert result["metrics"]["losses"] == 0
    assert result["metrics"]["profit_factor"] == "–"
    assert result["metrics"]["net_pl"] == "0"
    assert result["metrics"]["equity_curve"] == [
        {"trade_index": 1, "equity": "10000", "drawdown_pct": "0"},
    ]

    empty_response = client.get(
        "/api/dashboard/aggregates",
        params={"from_date": "2027-01-01"},
    )
    assert empty_response.status_code == 200, empty_response.text
    assert empty_response.json()["metrics"]["equity_curve"] == []
    assert empty_response.json()["metrics"]["monthly_r_calendar"] == []
    assert empty_response.json()["metrics"]["net_r"] == "0"
    assert empty_response.json()["metrics"]["overall_verdict"]["code"] == "NO_TRADES"
    assert empty_response.json()["metrics"]["expectancy"] == {
        "expectancy_r": None,
        "winners_add_r": None,
        "losers_take_r": None,
        "next_100_trades_r": None,
        "break_even_win_rate": None,
    }
    assert empty_response.json()["metrics"]["cumulative_r_curve"] == {
        "points": [], "peak_r": "0", "max_drawdown_r": "0",
    }
    assert empty_response.json()["metrics"]["daily_r_series"] == []
    assert empty_response.json()["metrics"]["recent_trades"] == []




def test_dashboard_recent_trades_are_filtered_date_sorted_and_capped_at_eight(client):
    created = []
    dates = [
        "2026-11-01", "2026-11-10", "2026-11-03", "2026-11-09", "2026-11-02",
        "2026-11-08", "2026-11-04", "2026-11-07", "2026-11-05", "2026-11-06",
    ]
    for index, trade_date in enumerate(dates):
        response = client.post(
            "/api/trades",
            json=complete_trade_payload(
                trade_date=trade_date,
                exit_price="110" if index % 2 == 0 else "95",
                status="TAKEN" if index < 9 else "MISSED",
            ),
        )
        assert response.status_code == 201, response.text
        created.append(response.json())

    # An incomplete draft contributes to the global logged count but not to the
    # filtered statistically eligible recent-Trades projection.
    draft = client.post("/api/trades", json={})
    assert draft.status_code == 201, draft.text

    response = client.get(
        "/api/dashboard/aggregates", params={"status": "TAKEN"}
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["logged_trade_count"] == 11
    assert result["eligible_trade_count"] == 9
    recent = result["metrics"]["recent_trades"]
    assert len(recent) == 8
    expected = sorted(
        (item for item in created[:9]),
        key=lambda item: (item["trade_date"], item["sequence"]),
        reverse=True,
    )[:8]
    assert [item["id"] for item in recent] == [item["id"] for item in expected]
    assert [item["trade_date"] for item in recent] == [
        item["trade_date"] for item in expected
    ]
    assert all(item["r_multiple"] is not None for item in recent)



def test_dashboard_largest_win_and_loss_ignore_trades_outside_full_filters(client):
    included = [
        ("103", "BACKTEST"),
        ("98.875", "BACKTEST"),
        ("100.75", "BACKTEST"),
        ("98", "BACKTEST"),
        ("122.5", "FORWARD_TEST"),
        ("87.5", "FORWARD_TEST"),
    ]
    for exit_price, trade_phase in included:
        response = client.post(
            "/api/trades",
            json=complete_trade_payload(
                entry_price="100",
                initial_stop="95",
                exit_price=exit_price,
                phase=trade_phase,
                status="TAKEN",
            ),
        )
        assert response.status_code == 201, response.text

    response = client.get(
        "/api/dashboard/aggregates",
        params={"phase": "BACKTEST"},
    )
    assert response.status_code == 200, response.text
    metrics = response.json()["metrics"]
    assert metrics["trade_count"] == 4
    assert metrics["largest_win"] == "120.0"
    assert metrics["largest_loss"] == "-80.0"


def test_dashboard_aggregates_reject_reversed_date_range_and_invalid_filters(client):
    reversed_dates = client.get(
        "/api/dashboard/aggregates",
        params={"from_date": "2026-11-26", "to_date": "2026-11-25"},
    )
    assert reversed_dates.status_code == 422
    assert "From date must not be later than To date." in reversed_dates.text

    invalid_phase = client.get(
        "/api/dashboard/aggregates",
        params={"phase": "LIVE"},
    )
    assert invalid_phase.status_code == 422


def test_dashboard_risk_reward_and_target_tests_use_recorded_mae_mfe(client):
    winner = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-24",
        entry_price="100",
        initial_stop="95",
        exit_price="110",
        mae_price="98",
        mfe_price="112",
    ))
    loser = client.post("/api/trades", json=complete_trade_payload(
        trade_date="2026-11-25",
        entry_price="100",
        initial_stop="95",
        exit_price="95",
        mae_price="94",
        mfe_price="104",
    ))
    assert winner.status_code == 201, winner.text
    assert loser.status_code == 201, loser.text

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    metrics = response.json()["metrics"]

    assert metrics["risk_reward"] == {
        "average_winner_r": "2",
        "average_loser_r": "-1",
        "realized_reward_risk": "2",
        "average_mae_winners": "0.4",
        "average_mae_losers": "1.2",
        "average_mfe_winners": "2.4",
        "average_mfe_losers": "0.8",
        "winner_capture_pct": "0.8333333333333333333333333333",
        "losers_mfe_at_least_1r_pct": "0",
        "winners_mae_at_least_half_r_pct": "0",
        "trades_with_both_excursions": 2,
        "eligible_trade_count": 2,
    }
    assert metrics["target_tests"] == [
        {
            "target_r": "1", "eligible_count": 2, "reached_count": 1,
            "reach_probability": "0.5", "estimated_expectancy_r": "0.0",
        },
        {
            "target_r": "1.5", "eligible_count": 2, "reached_count": 1,
            "reach_probability": "0.5", "estimated_expectancy_r": "0.25",
        },
        {
            "target_r": "2", "eligible_count": 2, "reached_count": 1,
            "reach_probability": "0.5", "estimated_expectancy_r": "0.5",
        },
        {
            "target_r": "3", "eligible_count": 2, "reached_count": 0,
            "reach_probability": "0", "estimated_expectancy_r": "-1",
        },
        {
            "target_r": "4", "eligible_count": 2, "reached_count": 0,
            "reach_probability": "0", "estimated_expectancy_r": "-1",
        },
    ]


def test_dashboard_date_range_comparisons_ignore_playbook_phase_and_status_filters(client):
    second_playbook = client.post(
        "/api/playbooks", json={"name": "Second Playbook"}
    )
    assert second_playbook.status_code == 201, second_playbook.text
    second_playbook_id = second_playbook.json()["id"]

    records = [
        complete_trade_payload(
            trade_date="2026-11-24", entry_price="100",
            initial_stop="95", exit_price="110",
            phase="BACKTEST", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-11-25", entry_price="100",
            initial_stop="95", exit_price="95",
            phase="FORWARD_TEST", status="MISSED",
        ),
        complete_trade_payload(
            trade_date="2026-11-25", entry_price="100",
            initial_stop="95", exit_price="105",
            phase="BACKTEST", status="MISSED",
        ),
        complete_trade_payload(
            trade_date="2026-11-25", entry_price="100",
            initial_stop="95", exit_price="95",
            playbook_id=second_playbook_id,
            phase="FORWARD_TEST", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-11-25", entry_price="100",
            initial_stop="100", exit_price="110",
            playbook_id=second_playbook_id,
            phase="BACKTEST", status="TAKEN",
        ),
        complete_trade_payload(
            trade_date="2026-11-23", entry_price="100",
            initial_stop="95", exit_price="110",
            playbook_id=second_playbook_id,
            phase="BACKTEST", status="TAKEN",
        ),
    ]
    created = [client.post("/api/trades", json=row) for row in records]
    assert all(item.status_code == 201 for item in created)
    assert client.post(
        f"/api/playbooks/{second_playbook_id}/archive"
    ).status_code == 200

    response = client.get(
        "/api/dashboard/aggregates",
        params={
            "playbook_id": "PB01",
            "from_date": "2026-11-24",
            "to_date": "2026-11-25",
            "phase": "BACKTEST",
            "status": "TAKEN",
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["eligible_trade_count"] == 1

    comparisons = result["metrics"]["date_range_comparisons"]
    assert [row["playbook_id"] for row in comparisons["playbooks"]] == [
        "PB01", second_playbook_id,
    ]
    assert comparisons["playbooks"][0]["trades"] == 3
    assert comparisons["playbooks"][0]["win_rate"] == (
        "0.6666666666666666666666666667"
    )
    assert comparisons["playbooks"][0]["profit_factor"] == "3"
    assert comparisons["playbooks"][0]["verdict"] == "Too early (3/30 trades)"
    assert comparisons["playbooks"][1]["trades"] == 1
    assert comparisons["playbooks"][1]["is_archived"] is True

    assert [row["phase"] for row in comparisons["phases"]] == [
        "BACKTEST", "FORWARD_TEST",
    ]
    assert [row["trades"] for row in comparisons["phases"]] == [2, 2]
    assert comparisons["phases"][0]["profit_factor"] == "no losses"
    assert comparisons["phases"][1]["profit_factor"] == "0"
    assert all(row["flag"] == "low sample" for row in comparisons["phases"])

    assert [row["status"] for row in comparisons["statuses"]] == [
        "TAKEN", "MISSED",
    ]
    assert [row["trades"] for row in comparisons["statuses"]] == [2, 2]
    assert comparisons["statuses"][0]["net_pl"] == "200"
    assert comparisons["statuses"][1]["net_pl"] == "0"
    assert all(row["flag"] == "low sample" for row in comparisons["statuses"])


def test_dashboard_date_comparisons_keep_missing_phase_in_date_population(client):
    created = client.post(
        "/api/trades",
        json=complete_trade_payload(phase=None, status="TAKEN"),
    )
    assert created.status_code == 201, created.text
    assert created.json()["statistical_eligibility"]["all_statistics"] is True

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    comparisons = response.json()["metrics"]["date_range_comparisons"]
    assert comparisons["playbooks"][0]["trades"] == 1
    assert [row["trades"] for row in comparisons["phases"]] == [0, 0]
    assert comparisons["statuses"][0]["trades"] == 1


def test_dashboard_per_entity_breakdowns_apply_combined_filters_and_time_eligibility(
    client,
):
    other_playbook = client.post(
        "/api/playbooks", json={"name": "Other breakdown playbook"}
    )
    assert other_playbook.status_code == 201, other_playbook.text
    other_playbook_id = other_playbook.json()["id"]

    first = client.post(
        "/api/trades",
        json=complete_trade_payload(
            trade_date="2026-11-23",
            entry_time="06:59",
            symbol="EURUSD",
            direction="LONG",
            entry_price="100",
            initial_stop="95",
            exit_price="110",
            phase="BACKTEST",
            status="TAKEN",
            concept_ids=["C01"],
        ),
    )
    excluded_by_filters = client.post(
        "/api/trades",
        json=complete_trade_payload(
            trade_date="2026-11-24",
            entry_time="07:00",
            symbol="XAUUSD",
            direction="SHORT",
            playbook_id=other_playbook_id,
            entry_price="100",
            initial_stop="105",
            exit_price="110",
            phase="BACKTEST",
            status="TAKEN",
            concept_ids=["C02"],
        ),
    )
    missing_time = client.post(
        "/api/trades",
        json=complete_trade_payload(
            trade_date="2026-11-25",
            entry_time=None,
            symbol="EURUSD",
            direction="LONG",
            entry_price="100",
            initial_stop="95",
            exit_price="100",
            phase="BACKTEST",
            status="TAKEN",
            concept_ids=[],
        ),
    )
    assert all(
        response.status_code == 201
        for response in (first, excluded_by_filters, missing_time)
    )
    assert missing_time.json()["statistical_eligibility"] == {
        "all_statistics": True,
        "time_of_day": False,
    }

    response = client.get(
        "/api/dashboard/aggregates",
        params={
            "playbook_id": "PB01",
            "from_date": "2026-11-23",
            "to_date": "2026-11-25",
            "phase": "BACKTEST",
            "status": "TAKEN",
        },
    )
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["eligible_trade_count"] == 2
    breakdowns = result["metrics"]["per_entity_breakdowns"]

    eurusd = next(row for row in breakdowns["instruments"] if row["symbol"] == "EURUSD")
    xauusd = next(row for row in breakdowns["instruments"] if row["symbol"] == "XAUUSD")
    assert eurusd["trades"] == 2
    assert eurusd["net_pl"] == "400"
    assert xauusd["trades"] == 0
    assert xauusd["net_pl"] is None

    assert breakdowns["directions"][0]["direction"] == "LONG"
    assert breakdowns["directions"][0]["trades"] == 2
    assert breakdowns["directions"][1]["direction"] == "SHORT"
    assert breakdowns["directions"][1]["trades"] == 0

    structure = next(
        row for row in breakdowns["concepts"] if row["concept_id"] == "C01"
    )
    assert structure["present"]["trades"] == 1
    assert structure["present"]["average_r"] == "2"
    assert structure["not_present"]["trades"] == 1
    assert structure["not_present"]["average_r"] == "0"
    assert structure["average_r_difference"] == "2"

    assert breakdowns["sessions"][0]["session"] == "Asia"
    assert breakdowns["sessions"][0]["trades"] == 1
    assert breakdowns["sessions"][1]["session"] == "London"
    assert breakdowns["sessions"][1]["trades"] == 0
    assert breakdowns["weekdays"][0]["weekday"] == "Monday"
    assert breakdowns["weekdays"][0]["trades"] == 1
    assert breakdowns["weekdays"][1]["weekday"] == "Tuesday"
    assert breakdowns["weekdays"][1]["trades"] == 0
    assert breakdowns["weekdays"][2]["weekday"] == "Wednesday"
    assert breakdowns["weekdays"][2]["trades"] == 1
    assert breakdowns["entry_hours"][6]["trades"] == 1
    assert breakdowns["entry_hours"][7]["trades"] == 0


def test_dashboard_target_ladder_expands_from_maximum_mfe_and_keeps_prior_targets(client):
    for mfe_price in ("138.8", "132"):
        response = client.post(
            "/api/trades",
            json=complete_trade_payload(
                entry_price="100",
                initial_stop="95",
                exit_price="110",
                mfe_price=mfe_price,
            ),
        )
        assert response.status_code == 201, response.text

    response = client.get("/api/dashboard/aggregates")
    assert response.status_code == 200, response.text
    targets = response.json()["metrics"]["target_tests"]

    assert [item["target_r"] for item in targets] == [
        "1", "1.5", "2", "3", "4", "5", "6", "7"
    ]
    assert [item["reached_count"] for item in targets[-3:]] == [2, 2, 1]
    assert [item["eligible_count"] for item in targets[-3:]] == [2, 2, 2]


def test_dashboard_target_ladder_uses_the_combined_dashboard_filter_population(client):
    for phase, mfe_price in (("BACKTEST", "138.8"), ("FORWARD_TEST", "146")):
        response = client.post(
            "/api/trades",
            json=complete_trade_payload(
                entry_price="100",
                initial_stop="95",
                exit_price="110",
                phase=phase,
                mfe_price=mfe_price,
            ),
        )
        assert response.status_code == 201, response.text

    response = client.get("/api/dashboard/aggregates", params={"phase": "BACKTEST"})
    assert response.status_code == 200, response.text
    targets = response.json()["metrics"]["target_tests"]

    assert [item["target_r"] for item in targets] == [
        "1", "1.5", "2", "3", "4", "5", "6", "7"
    ]
    assert targets[-1]["eligible_count"] == 1
    assert targets[-1]["reached_count"] == 1


def test_playbook_performance_uses_valid_taken_and_missed_trades_and_concept_presence(client):
    winning = client.post("/api/trades", json=complete_trade_payload(
        entry_price="1.1", fees="0", concept_ids=["C01"],
    ))
    losing = client.post("/api/trades", json=complete_trade_payload(
        status="MISSED", entry_price="1.1", exit_price="1.08", fees="0", concept_ids=["C16"],
    ))
    incomplete = client.post("/api/trades", json={"playbook_id": "PB01"})
    assert winning.status_code == losing.status_code == incomplete.status_code == 201
    response = client.get("/api/playbooks/PB01/performance")
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["eligible_trade_count"] == 2
    assert result["performance"]["trades"] == 2
    assert Decimal(result["performance"]["win_rate"]) == Decimal("0.5")
    assert Decimal(result["performance"]["net_r"]) == Decimal("0")
    assert Decimal(result["performance"]["profit_factor"]) == Decimal("1")
    by_id = {item["concept_id"]: item for item in result["concepts"]}
    assert Decimal(by_id["C01"]["follow_rate"]) == Decimal("0.5")
    assert Decimal(by_id["C01"]["net_r"]) == Decimal("2")
    assert by_id["C01"]["profit_factor"] == "no losses"
    assert Decimal(by_id["C01"]["win_rate"]) == Decimal("1")
    assert by_id["C01"]["used"] is True
    assert Decimal(by_id["C16"]["follow_rate"]) == Decimal("0.5")
    assert Decimal(by_id["C16"]["net_r"]) == Decimal("-2")
    assert Decimal(by_id["C16"]["profit_factor"]) == Decimal("0")
    assert Decimal(by_id["C16"]["win_rate"]) == Decimal("0")
    assert by_id["C16"]["used"] is False


def test_playbook_performance_keeps_archived_playbook_history_and_rejects_unknown_id(client):
    trade = client.post("/api/trades", json=complete_trade_payload()).json()
    assert client.post("/api/playbooks/PB01/archive").status_code == 200
    response = client.get("/api/playbooks/PB01/performance")
    assert response.status_code == 200
    assert response.json()["playbook"]["is_archived"] is True
    assert response.json()["eligible_trade_count"] == 1
    assert client.get(f"/api/trades/{trade['id']}").json()["playbook"]["is_archived"] is True
    assert client.get("/api/playbooks/missing/performance").status_code == 404


def test_trade_persists_number_and_dropdown_concept_values(client):
    number = client.post(
        "/api/concepts",
        json={"name": "Risk score", "role": "TAG", "input_type": "NUMBER"},
    ).json()
    dropdown = client.post(
        "/api/concepts",
        json={
            "name": "Session",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["London", "New York"],
        },
    ).json()

    response = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[number["id"], dropdown["id"]],
            concept_values={number["id"]: "0", dropdown["id"]: "London"},
        ),
    )
    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["concept_values"] == {
        number["id"]: "0",
        dropdown["id"]: "London",
    }
    values_by_id = {item["id"]: item for item in trade["concepts"]}
    assert values_by_id[number["id"]]["value"] == "0"
    assert values_by_id[number["id"]]["input_type"] == "NUMBER"
    assert values_by_id[dropdown["id"]]["value"] == "London"
    assert values_by_id[dropdown["id"]]["options"] == ["London", "New York"]


def test_trade_persists_free_text_concept_values(client):
    text_concept = client.post(
        "/api/concepts",
        json={"name": "Market condition", "input_type": "TEXT"},
    ).json()
    value = "Strong bullish displacement above prior-day high"
    response = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[text_concept["id"]],
            concept_values={text_concept["id"]: value},
        ),
    )
    assert response.status_code == 201, response.text
    trade = response.json()
    assert trade["concept_values"][text_concept["id"]] == value
    concept = next(item for item in trade["concepts"] if item["id"] == text_concept["id"])
    assert concept["input_type"] == "TEXT"
    assert concept["value"] == value
    assert concept["options"] == []


def test_trade_typed_concept_values_reject_invalid_or_mismatched_values(client):
    number = client.post(
        "/api/concepts",
        json={"name": "Risk score", "role": "TAG", "input_type": "NUMBER"},
    ).json()
    dropdown = client.post(
        "/api/concepts",
        json={
            "name": "Session",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["London", "New York"],
        },
    ).json()
    text_concept = client.post(
        "/api/concepts",
        json={"name": "Market condition", "input_type": "TEXT"},
    ).json()
    invalid_number = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[number["id"]],
            concept_values={number["id"]: "not numeric"},
        ),
    )
    invalid_option = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[dropdown["id"]],
            concept_values={dropdown["id"]: "Tokyo"},
        ),
    )
    missing_value = client.post(
        "/api/trades",
        json=complete_trade_payload(concept_ids=[number["id"]]),
    )
    missing_text_value = client.post(
        "/api/trades",
        json=complete_trade_payload(concept_ids=[text_concept["id"]]),
    )
    mismatched_ids = client.post(
        "/api/trades",
        json=complete_trade_payload(concept_ids=[], concept_values={number["id"]: "1"}),
    )
    assert invalid_number.status_code == 422
    assert invalid_option.status_code == 422
    assert missing_value.status_code == 422
    assert missing_text_value.status_code == 422
    assert mismatched_ids.status_code == 422


def test_used_concept_input_type_and_existing_dropdown_values_are_protected(client):
    dropdown = client.post(
        "/api/concepts",
        json={
            "name": "Session",
            "role": "TAG",
            "input_type": "DROPDOWN",
            "options": ["London", "New York"],
        },
    ).json()
    trade = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[dropdown["id"]],
            concept_values={dropdown["id"]: "London"},
        ),
    )
    assert trade.status_code == 201, trade.text

    type_change = client.patch(
        f"/api/concepts/{dropdown['id']}",
        json={"input_type": "NUMBER"},
    )
    option_removal = client.patch(
        f"/api/concepts/{dropdown['id']}",
        json={"options": ["New York"]},
    )
    assert type_change.status_code == 422
    assert "used in a Trade" in type_change.json()["detail"]
    assert option_removal.status_code == 422
    assert "already used by Trades" in option_removal.json()["detail"]

    historical = client.get(f"/api/trades/{trade.json()['id']}").json()
    assert historical["concept_values"][dropdown["id"]] == "London"


def test_required_to_save_concepts_gate_complete_trades_but_allow_incomplete_drafts(client):
    required = client.post(
        "/api/concepts",
        json={
            "name": "Execution grade",
            "role": "TAG",
            "input_type": "NUMBER",
        },
    ).json()
    baseline_playbook = client.get("/api/playbooks").json()[0]
    rules = [
        {
            **rule,
            "used": True,
            "required_to_save": True,
        } if rule["concept_id"] == required["id"] else rule
        for rule in baseline_playbook["concept_rules"]
    ]
    rules.append({
        "concept_id": required["id"],
        "used": True,
        "role": "TAG",
        "required_to_save": True,
    })
    configured = client.patch(
        "/api/playbooks/PB01",
        json={"concept_rules": rules},
    )
    assert configured.status_code == 200, configured.text

    draft = client.post("/api/trades", json={})
    assert draft.status_code == 201, draft.text

    rejected = client.post("/api/trades", json=complete_trade_payload())
    assert rejected.status_code == 422
    assert "Execution grade" in rejected.json()["detail"]

    accepted = client.post(
        "/api/trades",
        json=complete_trade_payload(
            concept_ids=[required["id"]],
            concept_values={required["id"]: "7.5"},
        ),
    )
    assert accepted.status_code == 201, accepted.text

    independent_playbook = client.post(
        "/api/playbooks",
        json={"name": "No required execution grade"},
    )
    assert independent_playbook.status_code == 201, independent_playbook.text
    independent_trade = client.post(
        "/api/trades",
        json=complete_trade_payload(
            playbook_id=independent_playbook.json()["id"],
            concept_ids=[],
        ),
    )
    assert independent_trade.status_code == 201, independent_trade.text

def test_trade_adherence_uses_the_selected_playbooks_own_concept_role(client):
    required_playbook = client.post(
        "/api/playbooks",
        json={
            "name": "Required C01",
            "concept_rules": [{
                "concept_id": "C01",
                "used": True,
                "role": "REQUIRED",
                "required_to_save": False,
            }],
        },
    )
    tag_playbook = client.post(
        "/api/playbooks",
        json={
            "name": "Tag C01",
            "concept_rules": [{
                "concept_id": "C01",
                "used": True,
                "role": "TAG",
                "required_to_save": False,
            }],
        },
    )
    assert required_playbook.status_code == 201, required_playbook.text
    assert tag_playbook.status_code == 201, tag_playbook.text

    required_trade = client.post(
        "/api/trades",
        json=complete_trade_payload(
            playbook_id=required_playbook.json()["id"],
            concept_ids=[],
        ),
    )
    tag_trade = client.post(
        "/api/trades",
        json=complete_trade_payload(
            playbook_id=tag_playbook.json()["id"],
            concept_ids=[],
        ),
    )
    assert required_trade.status_code == 201, required_trade.text
    assert tag_trade.status_code == 201, tag_trade.text
    assert required_trade.json()["adherence"]["rules_required"] == 1
    assert required_trade.json()["adherence"]["rules_met"] == 0
    assert tag_trade.json()["adherence"]["rules_required"] == 0
    assert tag_trade.json()["adherence"]["rule_adherence"] is None

