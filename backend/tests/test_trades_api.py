# ruff: noqa: I001

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.catalog import ensure_catalog_defaults
from backend.app.database import get_db
from backend.app.main import app
from backend.app.models import Base
from backend.app.settings import ensure_defaults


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
