"""Trade record CRUD, workbook-faithful draft handling, and reference validation."""
from __future__ import annotations

import re
import unicodedata
from datetime import UTC, date, datetime
from decimal import Decimal
from urllib.parse import urlsplit
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from .calculations import (
    DashboardBreakdownConcept,
    DashboardBreakdownInstrument,
    DashboardBreakdownSession,
    DashboardBreakdownTrade,
    DashboardComparisonPlaybook,
    DashboardComparisonTrade,
    PlaybookConceptRule,
    TradeAggregateInput,
    TradeCalculationInput,
    TradeRiskRewardInput,
    calculate_cumulative_r_curve,
    calculate_daily_r_series,
    calculate_dashboard_date_comparisons,
    calculate_dashboard_entity_breakdowns,
    calculate_dashboard_expectancy,
    calculate_dashboard_verdict,
    calculate_equity_curve,
    calculate_excursions,
    calculate_execution_behavior,
    calculate_monthly_r_calendar,
    calculate_playbook_adherence,
    calculate_target_test,
    calculate_trade_aggregates,
    calculate_trade_if_eligible,
    calculate_trade_risk_reward,
    generate_target_ladder,
    is_statistically_eligible,
)
from .models import (
    Concept,
    ConceptOption,
    EvidenceLink,
    InstrumentSetting,
    MistakeTag,
    Playbook,
    PlaybookConcept,
    SettingsProfile,
    Trade,
    TradeConceptPresence,
    TradingSession,
)
from .settings import decimal_text, symbol_key

_REQUIRED_FOR_CORE_COMPLETENESS = (
    ("trade_date", "date"),
    ("symbol", "symbol"),
    ("direction", "direction"),
    ("playbook_id", "playbook"),
    ("entry_price", "entry_price"),
    ("initial_stop", "initial_stop"),
    ("exit_price", "exit_price"),
)
_DIRECTIONS = {"LONG", "SHORT"}
_PHASES = {"BACKTEST", "FORWARD_TEST"}
_STATUSES = {"TAKEN", "MISSED"}
_EVIDENCE_TYPES = {"WEEKLY_DAILY", "H4_H1", "M15", "ENTRY", "EXIT"}
_DECIMAL_FIELDS = (
    "entry_price", "initial_stop", "exit_price", "size", "fees", "mae_price", "mfe_price"
)


class TradeInput(BaseModel):
    """Shared create/PATCH payload. Omitted PATCH fields remain unchanged."""

    model_config = ConfigDict(extra="forbid")

    trade_date: str | None = None
    entry_time: str | None = None
    symbol: str | None = None
    direction: str | None = None
    playbook_id: str | None = None
    phase: str | None = None
    status: str | None = "TAKEN"
    entry_price: str | None = None
    initial_stop: str | None = None
    exit_price: str | None = None
    size: str | None = None
    fees: str | None = "0"
    mae_price: str | None = None
    mfe_price: str | None = None
    mistake_tag: str | None = None
    notes: str | None = None
    concept_ids: list[str] = Field(default_factory=list)
    concept_values: dict[str, str] = Field(default_factory=dict)
    evidence_links: dict[str, str] = Field(default_factory=dict)

    @field_validator(
        "trade_date", "entry_time", "symbol", "playbook_id", "mistake_tag", "notes",
        mode="before",
    )
    @classmethod
    def normalize_optional_text(cls, value):
        if value is None:
            return None
        if not isinstance(value, str):
            raise ValueError("Text fields must be strings.")
        normalized = unicodedata.normalize("NFC", value).strip()
        return normalized or None

    @field_validator("trade_date")
    @classmethod
    def valid_trade_date(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
            raise ValueError("Trade date must be a date-only YYYY-MM-DD string.")
        parsed = date.fromisoformat(value)
        if parsed <= date(2000, 1, 1):
            raise ValueError("Trade date must be later than 2000-01-01.")
        return parsed.isoformat()

    @field_validator("entry_time")
    @classmethod
    def valid_entry_time(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", value):
            raise ValueError("Entry time must use 24-hour HH:MM local wall-clock format.")
        return value

    @field_validator("direction", "phase", "status", mode="before")
    @classmethod
    def normalize_enums(cls, value, info):
        if value is None:
            return "TAKEN" if info.field_name == "status" else None
        if not isinstance(value, str):
            raise ValueError(f"{info.field_name} must be a string.")
        normalized = value.strip().upper()
        if not normalized:
            return "TAKEN" if info.field_name == "status" else None
        allowed = {
            "direction": _DIRECTIONS,
            "phase": _PHASES,
            "status": _STATUSES,
        }[info.field_name]
        if normalized not in allowed:
            raise ValueError(f"Invalid {info.field_name}: {value}.")
        return normalized

    @field_validator(*_DECIMAL_FIELDS, mode="before")
    @classmethod
    def valid_decimal_strings(cls, value, info):
        if value is None:
            return "0" if info.field_name == "fees" else None
        if not isinstance(value, str):
            raise ValueError(f"{info.field_name} must be supplied as a decimal JSON string.")
        raw = value.strip()
        if not raw:
            return "0" if info.field_name == "fees" else None
        normalized = decimal_text(raw)
        number = Decimal(normalized)
        if info.field_name in {"mae_price", "mfe_price"}:
            if number <= 0:
                raise ValueError(f"{info.field_name} must be greater than zero.")
        elif number < 0:
            raise ValueError(f"{info.field_name} cannot be negative.")
        return normalized

    @field_validator("concept_ids", mode="before")
    @classmethod
    def valid_concept_ids(cls, value):
        if value is None:
            return []
        if not isinstance(value, list) or any(
            not isinstance(item, str) or not item.strip() for item in value
        ):
            raise ValueError("concept_ids must be a list of non-empty string IDs.")
        normalized = [item.strip() for item in value]
        if len(normalized) != len(set(normalized)):
            raise ValueError("Concept references must not contain duplicate IDs.")
        return normalized

    @field_validator("concept_values", mode="before")
    @classmethod
    def valid_concept_values(cls, value):
        if value is None:
            return {}
        if not isinstance(value, dict):
            raise ValueError("concept_values must be an object keyed by Concept ID.")
        result = {}
        for concept_id, raw_value in value.items():
            if not isinstance(concept_id, str) or not concept_id.strip():
                raise ValueError("Concept value keys must be non-empty Concept IDs.")
            if not isinstance(raw_value, str):
                raise ValueError("Concept values must be strings.")
            normalized = raw_value.strip()
            if normalized:
                result[concept_id.strip()] = normalized
        return result

    @field_validator("evidence_links", mode="before")
    @classmethod
    def valid_evidence_links(cls, value):
        if value is None:
            return {}
        if not isinstance(value, dict):
            raise ValueError("evidence_links must be an object keyed by evidence type.")
        result = {}
        for evidence_type, raw_url in value.items():
            if evidence_type not in _EVIDENCE_TYPES:
                raise ValueError(f"Unknown evidence type: {evidence_type}.")
            if not isinstance(raw_url, str):
                raise ValueError("Evidence URLs must be strings.")
            url = raw_url.strip()
            if not url:
                continue
            parsed = urlsplit(url)
            if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                raise ValueError(f"Evidence URL for {evidence_type} must be an HTTP(S) URL.")
            result[evidence_type] = url
        return result


def _active_reference_check(
    db: Session,
    playbook_id: str | None,
    concept_ids: list[str],
    *,
    retained_playbook_id: str | None = None,
    retained_concept_ids: set[str] | None = None,
) -> None:
    retained_concepts = retained_concept_ids or set()
    if playbook_id is not None:
        playbook = db.get(Playbook, playbook_id)
        if playbook is None:
            raise ValueError(f"Unknown Playbook ID: {playbook_id}.")
        if playbook.is_archived and playbook_id != retained_playbook_id:
            raise ValueError(f"Archived Playbook cannot be newly selected: {playbook_id}.")

    concepts = {
        item.id: item
        for item in db.scalars(select(Concept).where(Concept.id.in_(concept_ids)))
    } if concept_ids else {}
    missing = [concept_id for concept_id in concept_ids if concept_id not in concepts]
    if missing:
        raise ValueError(f"Unknown Concept ID(s): {', '.join(missing)}.")
    archived_new = [
        concept_id for concept_id in concept_ids
        if concepts[concept_id].is_archived and concept_id not in retained_concepts
    ]
    if archived_new:
        raise ValueError(
            "Archived Concepts cannot be newly selected: " + ", ".join(archived_new)
        )



def _validate_concept_inputs(
    db: Session,
    concept_ids: list[str],
    concept_values: dict[str, str],
    *,
    playbook_id: str | None,
    core_complete: bool,
) -> None:
    if not set(concept_values).issubset(set(concept_ids)):
        raise ValueError("Typed Concept values must belong to present Concept IDs.")
    concepts = {
        item.id: item
        for item in db.scalars(select(Concept).where(Concept.id.in_(concept_ids)))
    } if concept_ids else {}
    missing = [concept_id for concept_id in concept_ids if concept_id not in concepts]
    if missing:
        raise ValueError(f"Unknown Concept ID(s): {', '.join(missing)}.")
    for concept_id, value in concept_values.items():
        concept = concepts[concept_id]
        if concept.input_type == "CHECKBOX":
            raise ValueError(f"Checkbox Concept {concept_id} cannot have a typed value.")
        if concept.input_type == "NUMBER":
            try:
                concept_values[concept_id] = decimal_text(value)
            except ValueError as exc:
                raise ValueError(f"Concept {concept_id} requires a valid number.") from exc
        elif concept.input_type == "DROPDOWN":
            options = db.scalars(
                select(ConceptOption.value)
                .where(ConceptOption.concept_id == concept_id)
                .order_by(ConceptOption.position)
            ).all()
            if value not in options:
                raise ValueError(f"Concept {concept_id} value must match one of its options.")
    for concept_id in concept_ids:
        concept = concepts[concept_id]
        if concept.input_type != "CHECKBOX" and concept_id not in concept_values:
            raise ValueError(f"Concept {concept_id} requires a value.")
    if core_complete and playbook_id is not None:
        required = db.scalars(
            select(Concept)
            .join(
                PlaybookConcept,
                PlaybookConcept.concept_id == Concept.id,
            )
            .where(
                PlaybookConcept.playbook_id == playbook_id,
                PlaybookConcept.selected.is_(True),
                PlaybookConcept.required_to_save.is_(True),
                Concept.is_archived.is_(False),
            )
        ).all()
        absent = [item.name for item in required if item.id not in set(concept_ids)]
        if absent:
            raise ValueError(
                "Complete Trades require these Concept inputs for this Playbook: "
                + ", ".join(absent)
            )


def _diagnostic(
    code: str,
    field: str | None,
    message: str,
    severity: str,
    scope: str,
) -> dict:
    return {
        "code": code,
        "field": field,
        "message": message,
        "severity": severity,
        "scope": scope,
    }


def _trade_diagnostics(
    trade: Trade,
    playbook: Playbook | None,
    required_rule_counts: dict[str, int],
    pnl_mode: str,
    instrument_keys: set[str],
    evidence_links: dict[str, str],
) -> dict:
    """Classify workbook input-quality conditions without calculating metrics."""
    exclusions = []
    warnings = []
    analysis_omissions = []

    for field, label in _REQUIRED_FOR_CORE_COMPLETENESS:
        if getattr(trade, field) is None:
            exclusions.append(_diagnostic(
                f"missing_required_{field}",
                field,
                f"{label.replace('_', ' ').capitalize()} is required for statistical inclusion.",
                "exclusion",
                "all_statistics",
            ))

    if trade.playbook_id is not None and playbook is None:
        exclusions.append(_diagnostic(
            "unknown_playbook_reference",
            "playbook_id",
            "The referenced Playbook could not be resolved.",
            "exclusion",
            "all_statistics",
        ))

    if trade.entry_price is not None and trade.initial_stop is not None and trade.direction:
        entry = Decimal(trade.entry_price)
        stop = Decimal(trade.initial_stop)
        wrong_side = (
            stop >= entry if trade.direction == "LONG" else stop <= entry
        )
        if wrong_side:
            exclusions.append(_diagnostic(
                "initial_stop_wrong_side",
                "initial_stop",
                (
                    "For a Long Trade, the initial stop must be below Entry."
                    if trade.direction == "LONG"
                    else "For a Short Trade, the initial stop must be above Entry."
                ),
                "exclusion",
                "all_statistics",
            ))

    if pnl_mode == "CURRENCY" and (
        trade.size is None or Decimal(trade.size) <= 0
    ):
        exclusions.append(_diagnostic(
            "currency_size_required",
            "size",
            "Size must be greater than zero in Currency P/L mode.",
            "exclusion",
            "all_statistics",
        ))

    if (
        trade.mae_price is not None
        and trade.entry_price is not None
        and trade.exit_price is not None
        and trade.direction in ("LONG", "SHORT")
    ):
        mae = Decimal(trade.mae_price)
        entry = Decimal(trade.entry_price)
        exit_price = Decimal(trade.exit_price)
        mae_inconsistent = (
            mae > min(entry, exit_price)
            if trade.direction == "LONG"
            else mae < max(entry, exit_price)
        )
        if mae_inconsistent:
            warnings.append(_diagnostic(
                "mae_inconsistent_with_entry_exit",
                "mae_price",
                "MAE price is inconsistent with the Trade direction and Entry/Exit interval.",
                "warning",
                "none",
            ))

    if (
        trade.mfe_price is not None
        and trade.entry_price is not None
        and trade.exit_price is not None
        and trade.direction in ("LONG", "SHORT")
    ):
        mfe = Decimal(trade.mfe_price)
        entry = Decimal(trade.entry_price)
        exit_price = Decimal(trade.exit_price)
        mfe_inconsistent = (
            mfe < max(entry, exit_price)
            if trade.direction == "LONG"
            else mfe > min(entry, exit_price)
        )
        if mfe_inconsistent:
            warnings.append(_diagnostic(
                "mfe_inconsistent_with_entry_exit",
                "mfe_price",
                "MFE price is inconsistent with the Trade direction and Entry/Exit interval.",
                "warning",
                "none",
            ))

    if trade.phase is None:
        warnings.append(_diagnostic(
            "missing_phase",
            "phase",
            "Phase is not set. This is a warning and does not exclude the Trade.",
            "warning",
            "none",
        ))

    if (
        pnl_mode == "CURRENCY"
        and trade.symbol is not None
        and symbol_key(trade.symbol)[0] not in instrument_keys
    ):
        warnings.append(_diagnostic(
            "unconfigured_currency_symbol",
            "symbol",
            "This symbol is not configured. The workbook uses a value-per-point multiplier of 1.",
            "warning",
            "none",
        ))

    if (
        playbook is not None
        and required_rule_counts.get(playbook.id, 0) == 0
    ):
        warnings.append(_diagnostic(
            "playbook_has_no_required_rules",
            "playbook_id",
            "This Playbook has no selected Required or Any-of rules.",
            "warning",
            "none",
        ))

    evidence_count = sum(
        1 for key in ("WEEKLY_DAILY", "H4_H1", "M15", "ENTRY")
        if evidence_links.get(key)
    )
    if evidence_count < 4:
        warnings.append(_diagnostic(
            "insufficient_evidence_links",
            "evidence_links",
            f"{evidence_count} of 4 required evidence links are present "
            "(Weekly/Daily, H4/H1, M15, Entry).",
            "warning",
            "none",
        ))

    if trade.entry_time is None:
        analysis_omissions.append(_diagnostic(
            "missing_entry_time",
            "entry_time",
            "Entry time is missing; this Trade is omitted from time-of-day analysis only.",
            "analysis_omission",
            "time_of_day",
        ))

    return {
        "exclusions": exclusions,
        "warnings": warnings,
        "analysis_omissions": analysis_omissions,
        "has_exclusions": bool(exclusions),
    }


def _serialize_trades(db: Session, trades: list[Trade]) -> list[dict]:
    if not trades:
        return []
    trade_ids = [item.id for item in trades]
    playbook_ids = {item.playbook_id for item in trades if item.playbook_id is not None}
    playbooks = {
        item.id: item
        for item in db.scalars(select(Playbook).where(Playbook.id.in_(playbook_ids)))
    } if playbook_ids else {}

    presence_rows = db.execute(
        select(TradeConceptPresence, Concept)
        .join(Concept, Concept.id == TradeConceptPresence.concept_id)
        .where(TradeConceptPresence.trade_id.in_(trade_ids))
        .order_by(TradeConceptPresence.trade_id, Concept.display_order, Concept.id)
    ).all()
    concepts_by_trade: dict[str, list[dict]] = {trade_id: [] for trade_id in trade_ids}
    values_by_trade: dict[str, dict[str, str]] = {trade_id: {} for trade_id in trade_ids}
    concept_ids = {concept.id for _, concept in presence_rows}
    trade_by_id = {item.id: item for item in trades}
    rule_settings = {}
    if playbook_ids:
        rule_rows = db.execute(
            select(
                PlaybookConcept.playbook_id,
                PlaybookConcept.concept_id,
                PlaybookConcept.role,
                PlaybookConcept.required_to_save,
            ).where(
                PlaybookConcept.playbook_id.in_(playbook_ids),
                PlaybookConcept.selected.is_(True),
            )
        ).all()
        rule_settings = {
            (playbook_id, concept_id): (role, required_to_save)
            for playbook_id, concept_id, role, required_to_save in rule_rows
        }
    options_by_concept: dict[str, list[str]] = {concept_id: [] for concept_id in concept_ids}
    if options_by_concept:
        option_rows = db.execute(
            select(ConceptOption.concept_id, ConceptOption.value)
            .where(ConceptOption.concept_id.in_(options_by_concept))
            .order_by(ConceptOption.concept_id, ConceptOption.position)
        ).all()
        for concept_id, value in option_rows:
            options_by_concept[concept_id].append(value)
    for presence, concept in presence_rows:
        if presence.present:
            options = options_by_concept[concept.id]
            trade = trade_by_id[presence.trade_id]
            role, required_to_save = rule_settings.get(
                (trade.playbook_id, concept.id),
                ("TAG", False),
            )
            concepts_by_trade[presence.trade_id].append({
                "id": concept.id,
                "name": concept.name,
                "role": role,
                "display_order": concept.display_order,
                "is_archived": concept.is_archived,
                "input_type": concept.input_type,
                "required_to_save": required_to_save,
                "options": options,
                "value": presence.value,
            })
            if presence.value is not None:
                values_by_trade[presence.trade_id][concept.id] = presence.value

    evidence_rows = db.scalars(
        select(EvidenceLink).where(EvidenceLink.trade_id.in_(trade_ids))
    ).all()
    evidence_by_trade: dict[str, dict[str, str]] = {trade_id: {} for trade_id in trade_ids}
    for item in evidence_rows:
        evidence_by_trade[item.trade_id][item.evidence_type] = item.url

    settings = db.get(SettingsProfile, "default")
    pnl_mode = settings.pnl_mode if settings is not None else "R_ONLY"
    instrument_multipliers = {
        item.symbol_key: item.value_per_point
        for item in db.scalars(select(InstrumentSetting)).all()
    }
    instrument_keys = set(instrument_multipliers)
    rule_rows = db.execute(
        select(
            PlaybookConcept.playbook_id,
            Concept.id,
            PlaybookConcept.role,
            Concept.archived_at,
        )
        .join(Concept, Concept.id == PlaybookConcept.concept_id)
        .where(
            PlaybookConcept.playbook_id.in_(playbook_ids),
            PlaybookConcept.selected.is_(True),
        )
        .order_by(PlaybookConcept.playbook_id, Concept.id)
    ).all() if playbook_ids else []
    rules_by_playbook: dict[str, list[PlaybookConceptRule]] = {
        playbook_id: [] for playbook_id in playbook_ids
    }
    for playbook_id, concept_id, role, archived_at in rule_rows:
        rules_by_playbook[playbook_id].append(
            PlaybookConceptRule(
                concept_id=concept_id,
                role=role,
                archived_at=archived_at,
            )
        )

    results = []
    for trade in trades:
        playbook = playbooks.get(trade.playbook_id)
        concepts = concepts_by_trade[trade.id]
        adherence = None
        trade_required_rule_counts = {}
        if playbook is not None:
            adherence = calculate_playbook_adherence(
                selected_concepts=rules_by_playbook.get(playbook.id, []),
                present_concept_ids={item["id"] for item in concepts},
                mistake_tag=trade.mistake_tag,
                follow_threshold=(
                    settings.plan_followed_threshold
                    if settings is not None else "1"
                ),
                trade_created_at=trade.created_at,
            )
            trade_required_rule_counts[playbook.id] = adherence.rules_required
        missing_fields = [
            label for field, label in _REQUIRED_FOR_CORE_COMPLETENESS
            if getattr(trade, field) is None
        ]
        diagnostics = _trade_diagnostics(
            trade, playbook, trade_required_rule_counts, pnl_mode, instrument_keys,
            evidence_by_trade[trade.id],
        )
        eligible = is_statistically_eligible(diagnostics)
        time_of_day_eligible = eligible and not any(
            item["scope"] == "time_of_day"
            for item in diagnostics["analysis_omissions"]
        )
        calculation = calculate_trade_if_eligible(
            TradeCalculationInput(
                direction=trade.direction,
                entry_price=trade.entry_price,
                initial_stop=trade.initial_stop,
                exit_price=trade.exit_price,
                pnl_mode=pnl_mode,
                assumed_risk=settings.assumed_risk if settings is not None else "200",
                size=trade.size,
                fees=trade.fees,
                value_per_point=(
                    instrument_multipliers.get(symbol_key(trade.symbol)[0])
                    if trade.symbol is not None else None
                ),
            ),
            diagnostics,
        )
        calculation_payload = None if calculation is None else {
            "risk_per_unit": format(calculation.risk_per_unit, "f"),
            "risk_amount": format(calculation.risk_amount, "f"),
            "gross_pl": format(calculation.gross_pl, "f"),
            "net_pl": format(calculation.net_pl, "f"),
            "r_multiple": format(calculation.r_multiple, "f"),
            "outcome": calculation.outcome,
            "value_per_point": (
                None if calculation.value_per_point is None
                else format(calculation.value_per_point, "f")
            ),
        }
        results.append({
            "id": trade.id,
            "sequence": trade.sequence,
            "trade_date": trade.trade_date,
            "entry_time": trade.entry_time,
            "symbol": trade.symbol,
            "direction": trade.direction,
            "playbook_id": trade.playbook_id,
            "playbook": None if playbook is None else {
                "id": playbook.id,
                "name": playbook.name,
                "display_order": playbook.display_order,
                "is_archived": playbook.is_archived,
            },
            "phase": trade.phase,
            "status": trade.status,
            "entry_price": trade.entry_price,
            "initial_stop": trade.initial_stop,
            "exit_price": trade.exit_price,
            "size": trade.size,
            "fees": trade.fees,
            "mae_price": trade.mae_price,
            "mfe_price": trade.mfe_price,
            "mistake_tag": trade.mistake_tag,
            "notes": trade.notes,
            "concept_ids": [item["id"] for item in concepts],
            "concept_values": values_by_trade[trade.id],
            "concepts": concepts,
            "evidence_links": evidence_by_trade[trade.id],
            "diagnostics": diagnostics,
            "statistical_eligibility": {
                "all_statistics": eligible,
                "time_of_day": time_of_day_eligible,
            },
            "adherence": None if adherence is None else {
                "rules_required": adherence.rules_required,
                "rules_met": adherence.rules_met,
                "rule_adherence": (
                    None if adherence.rule_adherence is None
                    else format(adherence.rule_adherence, "f")
                ),
                "veto_count": adherence.veto_count,
                "extra_concept_count": adherence.extra_concept_count,
                "plan_followed": adherence.plan_followed,
            },
            "calculation": calculation_payload,
            "draft": {
                "is_incomplete": bool(missing_fields),
                "missing_required_fields": missing_fields,
            },
            "created_at": trade.created_at,
            "updated_at": trade.updated_at,
        })
    return results


def list_trades(db: Session) -> list[dict]:
    trades = db.scalars(select(Trade).order_by(Trade.sequence)).all()
    return _serialize_trades(db, trades)


def read_trade(db: Session, trade_id: str) -> dict:
    trade = db.get(Trade, trade_id)
    if trade is None:
        raise KeyError(f"Trade '{trade_id}' was not found.")
    return _serialize_trades(db, [trade])[0]


def create_trade(db: Session, payload: TradeInput) -> dict:
    values = payload.model_dump(exclude={"concept_ids", "concept_values", "evidence_links"})
    concept_ids = payload.concept_ids
    concept_values = payload.concept_values
    evidence_links = payload.evidence_links
    _active_reference_check(db, values.get("playbook_id"), concept_ids)
    core_complete = all(
        values.get(field) is not None for field, _ in _REQUIRED_FOR_CORE_COMPLETENESS
    )
    _validate_concept_inputs(
        db,
        concept_ids,
        concept_values,
        playbook_id=values.get("playbook_id"),
        core_complete=core_complete,
    )

    sequence = (db.scalar(select(func.max(Trade.sequence))) or 0) + 1
    now = datetime.now(UTC).isoformat()
    values["status"] = values.get("status") or "TAKEN"
    values["fees"] = values.get("fees") or "0"
    trade = Trade(
        id=str(uuid4()),
        sequence=sequence,
        **values,
        created_at=now,
        updated_at=now,
    )
    try:
        db.add(trade)
        db.flush()
        db.add_all([
            TradeConceptPresence(
                trade_id=trade.id,
                concept_id=concept_id,
                present=True,
                value=concept_values.get(concept_id),
            )
            for concept_id in concept_ids
        ])
        db.add_all([
            EvidenceLink(trade_id=trade.id, evidence_type=evidence_type, url=url)
            for evidence_type, url in evidence_links.items()
        ])
        db.commit()
    except Exception:
        db.rollback()
        raise
    return read_trade(db, trade.id)


def delete_trade(db: Session, trade_id: str) -> dict:
    """Permanently delete a Trade and its owned child records."""
    trade = db.get(Trade, trade_id)
    if trade is None:
        raise KeyError(f"Trade '{trade_id}' was not found.")

    try:
        db.execute(delete(TradeConceptPresence).where(
            TradeConceptPresence.trade_id == trade_id
        ))
        db.execute(delete(EvidenceLink).where(EvidenceLink.trade_id == trade_id))
        db.delete(trade)
        db.commit()
    except Exception:
        db.rollback()
        raise
    return {"deleted": True, "id": trade_id}


def update_trade(db: Session, trade_id: str, payload: TradeInput) -> dict:
    trade = db.get(Trade, trade_id)
    if trade is None:
        raise KeyError(f"Trade '{trade_id}' was not found.")

    values = payload.model_dump(
        exclude={"concept_ids", "concept_values", "evidence_links"}, exclude_unset=True
    )
    existing_concept_ids = set(db.scalars(
        select(TradeConceptPresence.concept_id).where(
            TradeConceptPresence.trade_id == trade_id,
            TradeConceptPresence.present.is_(True),
        )
    ).all())

    if "playbook_id" in values:
        _active_reference_check(
            db,
            values["playbook_id"],
            [],
            retained_playbook_id=trade.playbook_id,
        )
    if (
        "concept_values" in payload.model_fields_set
        and "concept_ids" not in payload.model_fields_set
    ):
        raise ValueError("concept_ids must be supplied when updating typed Concept values.")
    next_concept_ids = (
        payload.concept_ids if "concept_ids" in payload.model_fields_set
        else sorted(existing_concept_ids)
    )
    existing_values = {
        row.concept_id: row.value
        for row in db.scalars(
            select(TradeConceptPresence).where(
                TradeConceptPresence.trade_id == trade_id,
                TradeConceptPresence.present.is_(True),
            )
        )
        if row.value is not None
    }
    next_concept_values = (
        payload.concept_values if "concept_values" in payload.model_fields_set
        else {key: value for key, value in existing_values.items() if key in next_concept_ids}
    )
    if "concept_ids" in payload.model_fields_set or "concept_values" in payload.model_fields_set:
        _active_reference_check(
            db,
            values.get("playbook_id", trade.playbook_id),
            next_concept_ids,
            retained_playbook_id=trade.playbook_id,
            retained_concept_ids=existing_concept_ids,
        )
    prospective = {field: getattr(trade, field) for field, _ in _REQUIRED_FOR_CORE_COMPLETENESS}
    prospective.update({key: value for key, value in values.items() if key in prospective})
    core_complete = all(
        prospective[field] is not None for field, _ in _REQUIRED_FOR_CORE_COMPLETENESS
    )
    if "concept_ids" in payload.model_fields_set or "concept_values" in payload.model_fields_set:
        _validate_concept_inputs(
            db,
            next_concept_ids,
            next_concept_values,
            playbook_id=values.get("playbook_id", trade.playbook_id),
            core_complete=core_complete,
        )
    elif core_complete:
        _validate_concept_inputs(
            db,
            sorted(existing_concept_ids),
            existing_values,
            playbook_id=values.get("playbook_id", trade.playbook_id),
            core_complete=True,
        )

    try:
        for field, value in values.items():
            setattr(trade, field, value)
        if (
            "concept_ids" in payload.model_fields_set
            or "concept_values" in payload.model_fields_set
        ):
            db.execute(delete(TradeConceptPresence).where(
                TradeConceptPresence.trade_id == trade_id
            ))
            db.add_all([
                TradeConceptPresence(
                    trade_id=trade_id,
                    concept_id=concept_id,
                    present=True,
                    value=next_concept_values.get(concept_id),
                )
                for concept_id in next_concept_ids
            ])
        if "evidence_links" in payload.model_fields_set:
            db.execute(delete(EvidenceLink).where(EvidenceLink.trade_id == trade_id))
            db.add_all([
                EvidenceLink(trade_id=trade_id, evidence_type=evidence_type, url=url)
                for evidence_type, url in payload.evidence_links.items()
            ])
        trade.updated_at = datetime.now(UTC).isoformat()
        db.commit()
    except Exception:
        db.rollback()
        raise
    return read_trade(db, trade_id)



def read_playbook_performance(db: Session, playbook_id: str) -> dict:
    """Return workbook-eligible Playbook and per-Concept performance.

    Uses date-range-valid Trades after Phase 06 all-statistics eligibility.
    Includes TAKEN and MISSED setups; Dashboard Phase/Status filters do not apply.
    """
    playbook = db.get(Playbook, playbook_id)
    if playbook is None:
        raise KeyError(f"Playbook '{playbook_id}' was not found.")
    trades = db.scalars(
        select(Trade).where(Trade.playbook_id == playbook_id).order_by(Trade.sequence)
    ).all()
    serialized = _serialize_trades(db, trades)
    eligible = [item for item in serialized if item["statistical_eligibility"]["all_statistics"]]
    comparison_rows = []
    for item in eligible:
        calculation = item["calculation"]
        if calculation is None:
            raise RuntimeError("An eligible Playbook Trade has no calculation.")
        adherence = item["adherence"]
        comparison_rows.append(DashboardComparisonTrade(
            playbook_id=playbook_id, phase=item["phase"],
            status=item["status"] or "TAKEN",
            net_pl=Decimal(calculation["net_pl"]),
            r_multiple=Decimal(calculation["r_multiple"]),
            adherence=(None if adherence is None or adherence["rule_adherence"] is None
                       else Decimal(adherence["rule_adherence"])),
        ))
    settings = db.get(SettingsProfile, "default")
    min_playbook_sample = settings.min_trades_playbook if settings is not None else 30
    min_breakdown_sample = settings.min_trades_breakdown if settings is not None else 10
    summary = calculate_dashboard_date_comparisons(
        comparison_rows,
        [DashboardComparisonPlaybook(playbook.id, playbook.name, playbook.is_archived)],
        min_playbook_sample=min_playbook_sample,
        min_breakdown_sample=min_breakdown_sample,
    )["playbooks"][0]
    summary["net_r"] = (
        sum((row.r_multiple for row in comparison_rows), Decimal("0"))
        if comparison_rows else None
    )
    playbook_rules = {
        item.concept_id: item
        for item in db.scalars(
            select(PlaybookConcept).where(PlaybookConcept.playbook_id == playbook_id)
        ).all()
    }
    concepts = db.scalars(select(Concept).order_by(Concept.display_order, Concept.id)).all()
    rule_rows = []
    for concept in concepts:
        relation = playbook_rules.get(concept.id)
        present = [item for item in eligible if concept.id in item["concept_ids"]]
        count = len(present)
        net_values = [Decimal(item["calculation"]["net_pl"]) for item in present]
        net_r = sum((Decimal(item["calculation"]["r_multiple"]) for item in present), Decimal("0"))
        gross_profit = sum((value for value in net_values if value > 0), Decimal("0"))
        gross_loss = -sum((value for value in net_values if value < 0), Decimal("0"))
        if count == 0:
            profit_factor = None
        elif gross_loss > 0:
            profit_factor = gross_profit / gross_loss
        elif gross_profit > 0:
            profit_factor = "no losses"
        else:
            profit_factor = "–"
        rule_rows.append({
            "concept_id": concept.id, "name": concept.name,
            "role": relation.role if relation is not None else "TAG",
            "is_archived": concept.is_archived,
            "required_to_save": (
                relation.required_to_save if relation is not None else False
            ),
            "input_type": concept.input_type,
            "used": relation.selected if relation is not None else False,
            "trades": count,
            "follow_rate": None if not eligible else Decimal(count) / Decimal(len(eligible)),
            "net_r": None if count == 0 else net_r,
            "profit_factor": profit_factor,
            "win_rate": (
                None if count == 0
                else Decimal(sum(value > 0 for value in net_values)) / Decimal(count)
            ),
            "flag": "low sample" if 0 < count < min_breakdown_sample else None,
        })
    def decimal_strings(value):
        if isinstance(value, Decimal):
            return format(value, "f")
        if isinstance(value, dict):
            return {key: decimal_strings(item) for key, item in value.items()}
        if isinstance(value, list):
            return [decimal_strings(item) for item in value]
        return value
    return {
        "playbook": {"id": playbook.id, "name": playbook.name, "thesis": playbook.thesis,
                     "is_archived": playbook.is_archived},
        "eligible_trade_count": len(eligible),
        "performance": decimal_strings(summary),
        "concepts": decimal_strings(rule_rows),
    }


def read_dashboard_aggregates(
    db: Session,
    *,
    playbook_id: str | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
    phase: str | None = None,
    status: str | None = None,
) -> dict:
    """Return core Dashboard aggregates for the workbook's full-filter population.

    The workbook's tl_inc population applies date range, Playbook, Phase, and
    Status filters together, then includes only statistically valid rows.
    Query predicates preserve the persisted Trade sequence order; statistical
    eligibility is evaluated using the same diagnostics used by Trade reads.
    """
    if from_date is not None and to_date is not None and from_date > to_date:
        raise ValueError("From date must not be later than To date.")
    if phase not in {None, "BACKTEST", "FORWARD_TEST"}:
        raise ValueError("Phase filter must be BACKTEST or FORWARD_TEST.")
    if status not in {None, "TAKEN", "MISSED"}:
        raise ValueError("Status filter must be TAKEN or MISSED.")
    if playbook_id is not None and not playbook_id.strip():
        raise ValueError("Playbook filter must be a non-empty ID when supplied.")

    logged_trade_count = db.scalar(select(func.count(Trade.id))) or 0
    date_range_statement = select(Trade)
    if from_date is not None:
        date_range_statement = date_range_statement.where(
            Trade.trade_date >= from_date.isoformat()
        )
    if to_date is not None:
        date_range_statement = date_range_statement.where(
            Trade.trade_date <= to_date.isoformat()
        )
    date_range_trades = db.scalars(
        date_range_statement.order_by(Trade.sequence)
    ).all()
    date_range_serialized = _serialize_trades(db, date_range_trades)
    serialized = [
        item for item in date_range_serialized
        if (
            (playbook_id is None or item["playbook_id"] == playbook_id)
            and (phase is None or item["phase"] == phase)
            and (status is None or (item["status"] or "TAKEN") == status)
        )
    ]

    date_range_comparison_rows = []
    for item in date_range_serialized:
        if not item["statistical_eligibility"]["all_statistics"]:
            continue
        calculation = item["calculation"]
        if calculation is None:
            raise RuntimeError(
                "An eligible date-range Trade did not produce a calculation."
            )
        adherence = item["adherence"]
        date_range_comparison_rows.append(DashboardComparisonTrade(
            playbook_id=item["playbook_id"],
            phase=item["phase"],
            status=item["status"] or "TAKEN",
            net_pl=Decimal(calculation["net_pl"]),
            r_multiple=Decimal(calculation["r_multiple"]),
            adherence=(
                None if adherence is None or adherence["rule_adherence"] is None
                else Decimal(adherence["rule_adherence"])
            ),
        ))
    comparison_playbooks = [
        DashboardComparisonPlaybook(
            id=item.id,
            name=item.name,
            is_archived=item.is_archived,
        )
        for item in db.scalars(
            select(Playbook).order_by(Playbook.display_order, Playbook.id)
        ).all()
    ]
    settings = db.get(SettingsProfile, "default")
    date_range_comparisons = calculate_dashboard_date_comparisons(
        date_range_comparison_rows,
        comparison_playbooks,
        min_playbook_sample=(
            settings.min_trades_playbook if settings is not None else 30
        ),
        min_breakdown_sample=(
            settings.min_trades_breakdown if settings is not None else 10
        ),
    )
    aggregate_rows = []
    risk_reward_rows = []
    for item in serialized:
        if not item["statistical_eligibility"]["all_statistics"]:
            continue
        calculation = item["calculation"]
        if calculation is None:
            raise RuntimeError(
                "An eligible Trade did not produce a calculation for aggregation."
            )
        net_pl = Decimal(calculation["net_pl"])
        r_multiple = Decimal(calculation["r_multiple"])
        aggregate_rows.append(TradeAggregateInput(
            trade_date=item["trade_date"],
            net_pl=net_pl,
            r_multiple=r_multiple,
        ))
        excursion = calculate_excursions(
            direction=item["direction"],
            entry_price=item["entry_price"],
            initial_stop=item["initial_stop"],
            mae_price=item["mae_price"],
            mfe_price=item["mfe_price"],
            realized_r=format(r_multiple, "f"),
        )
        risk_reward_rows.append(TradeRiskRewardInput(
            net_pl=net_pl,
            r_multiple=r_multiple,
            mae_r=excursion.mae_r,
            mfe_r=excursion.mfe_r,
            capture_pct=excursion.capture_pct,
        ))

    starting_balance = (
        settings.starting_balance if settings is not None else "10000"
    )
    min_sample = settings.min_trades_playbook if settings is not None else 30
    metrics = calculate_trade_aggregates(
        aggregate_rows,
        starting_balance=starting_balance,
        min_sample=min_sample,
    )
    overall_verdict = calculate_dashboard_verdict(metrics, min_sample=min_sample)
    cumulative_r_curve = calculate_cumulative_r_curve([
        row.r_multiple for row in aggregate_rows
    ])
    daily_r_series = calculate_daily_r_series([
        (row.trade_date, format(row.r_multiple, "f"))
        for row in aggregate_rows
    ])
    recent_trades = sorted(
        (
            item for item in serialized
            if item["statistical_eligibility"]["all_statistics"]
        ),
        key=lambda item: (item["trade_date"], item["sequence"]),
        reverse=True,
    )[:8]
    recent_trade_projection = [
        {
            "id": item["id"],
            "trade_date": item["trade_date"],
            "symbol": item["symbol"],
            "r_multiple": item["calculation"]["r_multiple"],
        }
        for item in recent_trades
    ]
    equity_points = calculate_equity_curve(
        net_pl_values=[format(row.net_pl, "f") for row in aggregate_rows],
        included=[True] * len(aggregate_rows),
        starting_balance=starting_balance,
    )
    equity_curve = [
        {
            "trade_index": index,
            "equity": format(point.equity, "f"),
            "drawdown_pct": format(point.drawdown_pct, "f"),
        }
        for index, point in enumerate(equity_points, start=1)
    ]
    risk_reward = calculate_trade_risk_reward(risk_reward_rows)
    expectancy = calculate_dashboard_expectancy(metrics, risk_reward)
    execution_rows = []
    for item in serialized:
        if not item["statistical_eligibility"]["all_statistics"]:
            continue
        adherence = item["adherence"]
        execution_rows.append({
            "trade_date": item["trade_date"],
            "net_pl": Decimal(item["calculation"]["net_pl"]),
            "r_multiple": Decimal(item["calculation"]["r_multiple"]),
            "adherence": (
                None if adherence is None or adherence["rule_adherence"] is None
                else Decimal(adherence["rule_adherence"])
            ),
            "plan_followed": (
                None if adherence is None else adherence["plan_followed"]
            ),
            "veto_count": 0 if adherence is None else adherence["veto_count"],
            "evidence_count": sum(
                key in item["evidence_links"]
                for key in ("WEEKLY_DAILY", "H4_H1", "M15", "ENTRY")
            ),
            "phase": item["phase"],
            "mistake_tag": (
                "None" if item["mistake_tag"] in (None, "", "None")
                else item["mistake_tag"]
            ),
        })
    monthly_r_calendar = calculate_monthly_r_calendar([
        (item["trade_date"], format(item["r_multiple"], "f"))
        for item in execution_rows
    ])
    mistake_tags = [
        item.display_value for item in db.scalars(
            select(MistakeTag).order_by(MistakeTag.display_order)
        ).all()
    ]
    execution_behavior = calculate_execution_behavior(
        execution_rows,
        mistake_tags=mistake_tags,
        max_trades_day=settings.max_trades_day if settings is not None else 5,
        max_trades_week=settings.max_trades_week if settings is not None else 20,
        adherence_target=(
            settings.rule_adherence_target if settings is not None else "0.7"
        ),
        min_trades_breakdown=(
            settings.min_trades_breakdown if settings is not None else 10
        ),
        losing_streak_alert=(
            settings.losing_streak_alert if settings is not None else 3
        ),
    )

    breakdown_rows = []
    for item in serialized:
        if not item["statistical_eligibility"]["all_statistics"]:
            continue
        adherence = item["adherence"]
        breakdown_rows.append(DashboardBreakdownTrade(
            symbol_key=symbol_key(item["symbol"])[0],
            direction=item["direction"],
            trade_date=item["trade_date"],
            entry_time=item["entry_time"],
            time_of_day_eligible=item["statistical_eligibility"]["time_of_day"],
            net_pl=Decimal(item["calculation"]["net_pl"]),
            r_multiple=Decimal(item["calculation"]["r_multiple"]),
            adherence=(
                None if adherence is None or adherence["rule_adherence"] is None
                else Decimal(adherence["rule_adherence"])
            ),
            concept_ids=tuple(item["concept_ids"]),
        ))
    breakdown_instruments = [
        DashboardBreakdownInstrument(
            symbol_key=item.symbol_key,
            symbol=item.display_symbol,
        )
        for item in db.scalars(
            select(InstrumentSetting).order_by(InstrumentSetting.display_order)
        ).all()
    ]
    breakdown_concepts = [
        DashboardBreakdownConcept(
            id=item.id,
            name=item.name,
            role=item.role,
            is_archived=item.is_archived,
        )
        for item in db.scalars(
            select(Concept).order_by(Concept.display_order, Concept.id)
        ).all()
    ]
    breakdown_sessions = [
        DashboardBreakdownSession(
            id=item.id,
            name=item.name,
            start_hour=item.start_hour,
        )
        for item in db.scalars(
            select(TradingSession).order_by(TradingSession.display_order)
        ).all()
    ]
    entity_breakdowns = calculate_dashboard_entity_breakdowns(
        breakdown_rows,
        instruments=breakdown_instruments,
        concepts=breakdown_concepts,
        sessions=breakdown_sessions,
        min_breakdown_sample=(
            settings.min_trades_breakdown if settings is not None else 10
        ),
    )
    mfe_values = [
        None if item.mfe_r is None else format(item.mfe_r, "f")
        for item in risk_reward_rows
    ]
    target_tests = []
    for target_value in generate_target_ladder(mfe_values):
        target_r = format(target_value, "f")
        target_test = calculate_target_test(mfe_values, target_r)
        target_tests.append({
            "target_r": target_r,
            "eligible_count": 0 if target_test is None else target_test.eligible_count,
            "reached_count": 0 if target_test is None else target_test.reached_count,
            "reach_probability": (
                None if target_test is None
                else format(target_test.reach_probability, "f")
            ),
            "estimated_expectancy_r": (
                None if target_test is None
                else format(target_test.estimated_expectancy_r, "f")
            ),
        })

    def decimal_value(value: Decimal | None) -> str | None:
        return None if value is None else format(value, "f")

    def comparison_value(value: object) -> object:
        if isinstance(value, Decimal):
            return format(value, "f")
        if isinstance(value, dict):
            return {
                key: comparison_value(item) for key, item in value.items()
            }
        if isinstance(value, list):
            return [comparison_value(item) for item in value]
        return value

    def comparison_row(row: dict[str, object]) -> dict[str, object]:
        return {
            key: comparison_value(value) for key, value in row.items()
        }

    return {
        "logged_trade_count": logged_trade_count,
        "filters": {
            "playbook_id": playbook_id,
            "from_date": None if from_date is None else from_date.isoformat(),
            "to_date": None if to_date is None else to_date.isoformat(),
            "phase": phase,
            "status": status,
        },
        "eligible_trade_count": metrics.trade_count,
        "metrics": {
            "trade_count": metrics.trade_count,
            "wins": metrics.wins,
            "losses": metrics.losses,
            "breakeven": metrics.breakeven,
            "win_rate": decimal_value(metrics.win_rate),
            "gross_profit": decimal_value(metrics.gross_profit),
            "gross_loss": decimal_value(metrics.gross_loss),
            "profit_factor": (
                metrics.profit_factor
                if isinstance(metrics.profit_factor, str)
                else format(metrics.profit_factor, "f")
            ),
            "net_pl": decimal_value(metrics.net_pl),
            "net_r": decimal_value(metrics.net_r),
            "overall_verdict": overall_verdict,
            "expectancy": {
                key: decimal_value(value) for key, value in expectancy.items()
            },
            "cumulative_r_curve": {
                "points": [
                    {
                        "trade_index": point.trade_index,
                        "cumulative_r": format(point.cumulative_r, "f"),
                        "peak_r": format(point.peak_r, "f"),
                        "drawdown_r": format(point.drawdown_r, "f"),
                    }
                    for point in cumulative_r_curve.points
                ],
                "peak_r": format(cumulative_r_curve.peak_r, "f"),
                "max_drawdown_r": format(cumulative_r_curve.max_drawdown_r, "f"),
            },
            "daily_r_series": [
                {
                    "date": point.trade_date,
                    "net_r": format(point.net_r, "f"),
                    "trade_count": point.trade_count,
                }
                for point in daily_r_series
            ],
            "recent_trades": recent_trade_projection,
            "average_net_pl": decimal_value(metrics.average_net_pl),
            "average_win_pl": decimal_value(metrics.average_win_pl),
            "average_loss_pl": decimal_value(metrics.average_loss_pl),
            "payoff_ratio": (
                metrics.payoff_ratio
                if isinstance(metrics.payoff_ratio, str)
                else format(metrics.payoff_ratio, "f")
            ),
            "expectancy_pl": decimal_value(metrics.expectancy_pl),
            "largest_win": decimal_value(metrics.largest_win),
            "largest_loss": decimal_value(metrics.largest_loss),
            "loss_rate": decimal_value(metrics.loss_rate),
            "average_r": decimal_value(metrics.average_r),
            "standard_deviation_r": decimal_value(metrics.standard_deviation_r),
            "t_stat": decimal_value(metrics.t_stat),
            "sample_vs_minimum": metrics.sample_vs_minimum,
            "sample_size_ok": metrics.sample_size_ok,
            "return_on_starting_balance": decimal_value(
                metrics.return_on_starting_balance
            ),
            "days_traded": metrics.days_traded,
            "winning_days": metrics.winning_days,
            "daily_win_rate": decimal_value(metrics.daily_win_rate),
            "current_equity": decimal_value(metrics.current_equity),
            "peak_equity": decimal_value(metrics.peak_equity),
            "current_drawdown": decimal_value(metrics.current_drawdown),
            "current_drawdown_pct": decimal_value(metrics.current_drawdown_pct),
            "max_drawdown": decimal_value(metrics.max_drawdown),
            "max_drawdown_pct": decimal_value(metrics.max_drawdown_pct),
            "recovery_factor": decimal_value(metrics.recovery_factor),
            "equity_curve": equity_curve,
            "monthly_r_calendar": comparison_value(monthly_r_calendar),
            "risk_reward": {
                "average_winner_r": decimal_value(risk_reward.average_winner_r),
                "average_loser_r": decimal_value(risk_reward.average_loser_r),
                "realized_reward_risk": decimal_value(risk_reward.realized_reward_risk),
                "average_mae_winners": decimal_value(risk_reward.average_mae_winners),
                "average_mae_losers": decimal_value(risk_reward.average_mae_losers),
                "average_mfe_winners": decimal_value(risk_reward.average_mfe_winners),
                "average_mfe_losers": decimal_value(risk_reward.average_mfe_losers),
                "winner_capture_pct": decimal_value(risk_reward.winner_capture_pct),
                "losers_mfe_at_least_1r_pct": decimal_value(
                    risk_reward.losers_mfe_at_least_1r_pct
                ),
                "winners_mae_at_least_half_r_pct": decimal_value(
                    risk_reward.winners_mae_at_least_half_r_pct
                ),
                "trades_with_both_excursions": risk_reward.trades_with_both_excursions,
                "eligible_trade_count": risk_reward.eligible_trade_count,
            },
            "target_tests": target_tests,
            "execution_behavior": execution_behavior,
            "date_range_comparisons": {
                key: [comparison_row(row) for row in rows]
                for key, rows in date_range_comparisons.items()
            },
            "per_entity_breakdowns": {
                key: [comparison_row(row) for row in rows]
                for key, rows in entity_breakdowns.items()
            },
        },
    }
