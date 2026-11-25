"""Settings defaults, canonicalization, validation, and persistence."""
from __future__ import annotations

from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
import unicodedata

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.models import InstrumentSetting, MistakeTag, SettingsProfile, TradingSession

DEFAULT_PROFILE = {
    "id": "default", "starting_balance": "10000", "pnl_mode": "R_ONLY",
    "assumed_risk": "200", "min_trades_playbook": 30, "min_trades_breakdown": 10,
    "max_trades_day": 5, "max_trades_week": 20, "plan_followed_threshold": "1",
    "rule_adherence_target": "0.7", "losing_streak_alert": 3,
}
DEFAULT_SESSIONS = [
    {"id": "SESSION01", "name": "Asia", "start_hour": 0, "display_order": 1},
    {"id": "SESSION02", "name": "London", "start_hour": 7, "display_order": 2},
    {"id": "SESSION03", "name": "New York", "start_hour": 13, "display_order": 3},
    {"id": "SESSION04", "name": "After-hours", "start_hour": 21, "display_order": 4},
]
DEFAULT_TAGS = [
    "None", "FOMO/chased", "Revenge trade", "Moved stop", "Exited early",
    "Held loser too long", "Oversized", "Hesitated/late entry", "Other rule break",
]
DEFAULT_INSTRUMENTS = [
    ("EURUSD", "100000"), ("GBPUSD", "100000"), ("XAUUSD", "100"),
    ("NQ", "20"), ("ES", "50"), ("BTCUSD", "1"), ("AAPL", "1"),
]

def decimal_text(value: str) -> str:
    try:
        number = Decimal(value)
    except (InvalidOperation, TypeError):
        raise ValueError("Enter a valid decimal string.") from None
    if not number.is_finite():
        raise ValueError("Decimal values must be finite.")
    return format(number.normalize(), "f") if number else "0"

def symbol_key(value: str) -> tuple[str, str]:
    display = unicodedata.normalize("NFC", value).strip()
    if not display:
        raise ValueError("Instrument symbol cannot be empty.")
    return display.upper(), display

def tag_key(value: str) -> tuple[str, str]:
    display = unicodedata.normalize("NFC", value.replace("\r\n", "\n").replace("\r", "\n")).strip()
    if not display:
        raise ValueError("Mistake tags cannot be empty.")
    return display, display

class ProfileInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    starting_balance: str
    pnl_mode: str
    assumed_risk: str
    min_trades_playbook: int = Field(ge=1)
    min_trades_breakdown: int = Field(ge=1)
    max_trades_day: int = Field(ge=1)
    max_trades_week: int = Field(ge=1)
    plan_followed_threshold: str
    rule_adherence_target: str
    losing_streak_alert: int = Field(ge=1)

    @field_validator("starting_balance", "assumed_risk", "plan_followed_threshold", "rule_adherence_target")
    @classmethod
    def valid_decimal_strings(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("Financial and threshold values must be decimal strings.")
        return decimal_text(value)

    @field_validator("pnl_mode")
    @classmethod
    def valid_mode(cls, value: str) -> str:
        if value not in {"R_ONLY", "CURRENCY"}:
            raise ValueError("P/L mode must be R_ONLY or CURRENCY.")
        return value

    @model_validator(mode="after")
    def validate_ranges(self):
        if Decimal(self.starting_balance) <= 0 or Decimal(self.assumed_risk) <= 0:
            raise ValueError("Starting balance and assumed risk must be greater than zero.")
        for name in ("plan_followed_threshold", "rule_adherence_target"):
            if not Decimal("0") <= Decimal(getattr(self, name)) <= Decimal("1"):
                raise ValueError(f"{name} must be between 0 and 1.")
        if self.max_trades_week < self.max_trades_day:
            raise ValueError("Maximum trades per week cannot be lower than maximum trades per day.")
        return self

class SessionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str
    name: str
    start_hour: int = Field(ge=0, le=23)
    display_order: int = Field(ge=1, le=4)

    @field_validator("name")
    @classmethod
    def non_empty_name(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Session name cannot be empty.")
        return value.strip()

class InstrumentInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    symbol: str
    value_per_point: str

    @field_validator("value_per_point")
    @classmethod
    def valid_multiplier(cls, value: str) -> str:
        result = decimal_text(value)
        if Decimal(result) <= 0:
            raise ValueError("Instrument multiplier must be greater than zero.")
        return result

class SettingsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    profile: ProfileInput
    sessions: list[SessionInput]
    mistake_tags: list[str]
    instruments: list[InstrumentInput]

    @model_validator(mode="after")
    def validate_collections(self):
        expected = [f"SESSION{i:02d}" for i in range(1, 5)]
        sessions = sorted(self.sessions, key=lambda item: item.display_order)
        if len(sessions) != 4 or [item.id for item in sessions] != expected:
            raise ValueError("Exactly SESSION01–SESSION04 are required in their fixed order.")
        hours = [item.start_hour for item in sessions]
        if hours[0] != 0 or any(a >= b for a, b in zip(hours, hours[1:])):
            raise ValueError("Session hours must start at 0 and be strictly ascending.")
        if [item.display_order for item in sessions] != [1, 2, 3, 4]:
            raise ValueError("Session display order must be 1 through 4.")
        tags = [tag_key(value)[0] for value in self.mistake_tags]
        if not tags or self.mistake_tags[0] != "None" or tags.count("None") != 1:
            raise ValueError('The reserved "None" tag must appear exactly once and first.')
        if len(tags) != len(set(tags)):
            raise ValueError("Mistake tags must be unique after normalization.")
        keys = [symbol_key(item.symbol)[0] for item in self.instruments]
        if len(keys) != len(set(keys)):
            raise ValueError("Instrument symbols must be unique after normalization.")
        return self

def ensure_defaults(db: Session) -> None:
    if db.get(SettingsProfile, "default") is None:
        db.add(SettingsProfile(**DEFAULT_PROFILE, updated_at=datetime.now(UTC).isoformat()))
    if not db.scalars(select(TradingSession)).first():
        db.add_all([TradingSession(**item) for item in DEFAULT_SESSIONS])
    if not db.scalars(select(MistakeTag)).first():
        db.add_all([MistakeTag(normalized_value=value, display_value=value, display_order=i)
                    for i, value in enumerate(DEFAULT_TAGS, start=1)])
    if not db.scalars(select(InstrumentSetting)).first():
        db.add_all([InstrumentSetting(symbol_key=symbol, display_symbol=symbol,
                    value_per_point=value, display_order=i)
                    for i, (symbol, value) in enumerate(DEFAULT_INSTRUMENTS, start=1)])
    db.commit()

def read_settings(db: Session) -> dict:
    ensure_defaults(db)
    profile = db.get(SettingsProfile, "default")
    return {
        "profile": {key: getattr(profile, key) for key in (
            "starting_balance", "pnl_mode", "assumed_risk", "min_trades_playbook",
            "min_trades_breakdown", "max_trades_day", "max_trades_week",
            "plan_followed_threshold", "rule_adherence_target", "losing_streak_alert")},
        "sessions": [{"id": x.id, "name": x.name, "start_hour": x.start_hour,
                      "display_order": x.display_order}
                     for x in db.scalars(select(TradingSession).order_by(TradingSession.display_order))],
        "mistake_tags": [x.display_value for x in db.scalars(
            select(MistakeTag).order_by(MistakeTag.display_order))],
        "instruments": [{"symbol": x.display_symbol, "value_per_point": x.value_per_point}
                        for x in db.scalars(select(InstrumentSetting).order_by(InstrumentSetting.display_order))],
    }

def write_settings(db: Session, payload: SettingsInput) -> dict:
    try:
        profile_values = payload.profile.model_dump()
        db.merge(SettingsProfile(id="default", **profile_values, updated_at=datetime.now(UTC).isoformat()))
        for model in (TradingSession, MistakeTag, InstrumentSetting):
            db.query(model).delete()
        db.add_all([TradingSession(**item.model_dump()) for item in payload.sessions])
        db.add_all([MistakeTag(normalized_value=tag_key(value)[0], display_value=tag_key(value)[1],
                               display_order=i)
                    for i, value in enumerate(payload.mistake_tags, start=1)])
        db.add_all([InstrumentSetting(symbol_key=symbol_key(item.symbol)[0],
                    display_symbol=symbol_key(item.symbol)[1],
                    value_per_point=item.value_per_point, display_order=i)
                    for i, item in enumerate(payload.instruments, start=1)])
        db.commit()
    except Exception:
        db.rollback()
        raise
    return read_settings(db)
