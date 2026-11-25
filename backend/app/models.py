# ruff: noqa: I001
"""SQLAlchemy models for Settings, Concepts, and Playbooks."""
from sqlalchemy import ForeignKey, Integer, String, Text

from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class SettingsProfile(Base):
    __tablename__ = "settings_profile"
    id: Mapped[str] = mapped_column(String, primary_key=True, default="default")
    starting_balance: Mapped[str] = mapped_column(Text, nullable=False)
    pnl_mode: Mapped[str] = mapped_column(String(16), nullable=False)
    assumed_risk: Mapped[str] = mapped_column(Text, nullable=False)
    min_trades_playbook: Mapped[int] = mapped_column(Integer, nullable=False)
    min_trades_breakdown: Mapped[int] = mapped_column(Integer, nullable=False)
    max_trades_day: Mapped[int] = mapped_column(Integer, nullable=False)
    max_trades_week: Mapped[int] = mapped_column(Integer, nullable=False)
    plan_followed_threshold: Mapped[str] = mapped_column(Text, nullable=False)
    rule_adherence_target: Mapped[str] = mapped_column(Text, nullable=False)
    losing_streak_alert: Mapped[int] = mapped_column(Integer, nullable=False)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False)

class TradingSession(Base):
    __tablename__ = "session"
    id: Mapped[str] = mapped_column(String(16), primary_key=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    start_hour: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)

class MistakeTag(Base):
    __tablename__ = "mistake_tag"
    normalized_value: Mapped[str] = mapped_column(Text, primary_key=True)
    display_value: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)

class InstrumentSetting(Base):
    __tablename__ = "instrument_setting"
    symbol_key: Mapped[str] = mapped_column(Text, primary_key=True)
    display_symbol: Mapped[str] = mapped_column(Text, nullable=False)
    value_per_point: Mapped[str] = mapped_column(Text, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)


class Concept(Base):
    __tablename__ = "concept"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False)
    is_archived: Mapped[bool] = mapped_column(default=False, nullable=False)
    created_at: Mapped[str] = mapped_column(String(40), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False)


class Playbook(Base):
    __tablename__ = "playbook"
    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    thesis: Mapped[str] = mapped_column(Text, nullable=False, default="")
    instruments_timeframes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    entry_trigger: Mapped[str] = mapped_column(Text, nullable=False, default="")
    stop_loss_rule: Mapped[str] = mapped_column(Text, nullable=False, default="")
    target_exit_rule: Mapped[str] = mapped_column(Text, nullable=False, default="")
    written_rules: Mapped[str] = mapped_column(Text, nullable=False, default="")
    invalidation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    display_order: Mapped[int] = mapped_column(Integer, nullable=False)
    is_archived: Mapped[bool] = mapped_column(default=False, nullable=False)
    created_at: Mapped[str] = mapped_column(String(40), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False)


class PlaybookConcept(Base):
    __tablename__ = "playbook_concept"
    playbook_id: Mapped[str] = mapped_column(
        String, ForeignKey("playbook.id", ondelete="RESTRICT"), primary_key=True
    )
    concept_id: Mapped[str] = mapped_column(
        String, ForeignKey("concept.id", ondelete="RESTRICT"), primary_key=True
    )
    selected: Mapped[bool] = mapped_column(default=True, nullable=False)
