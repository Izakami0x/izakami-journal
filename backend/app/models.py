# ruff: noqa: I001
"""SQLAlchemy models for Settings, Concepts, and Playbooks."""
from sqlalchemy import CheckConstraint, ForeignKey, Index, Integer, String, Text

from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class SettingsProfile(Base):
    __tablename__ = "settings_profile"
    __table_args__ = (
        CheckConstraint("pnl_mode IN ('R_ONLY', 'CURRENCY')", name="ck_settings_profile_pnl_mode"),
        CheckConstraint("min_trades_playbook >= 1", name="ck_settings_profile_min_trades_playbook_positive"),
        CheckConstraint("min_trades_breakdown >= 1", name="ck_settings_profile_min_trades_breakdown_positive"),
        CheckConstraint("max_trades_day >= 1", name="ck_settings_profile_max_trades_day_positive"),
        CheckConstraint("max_trades_week >= 1", name="ck_settings_profile_max_trades_week_positive"),
        CheckConstraint("losing_streak_alert >= 1", name="ck_settings_profile_losing_streak_alert_positive"),
    )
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
    __table_args__ = (
        CheckConstraint("start_hour BETWEEN 0 AND 23", name="ck_session_start_hour_range"),
        CheckConstraint("display_order BETWEEN 1 AND 4", name="ck_session_display_order_range"),
    )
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
    archived_at: Mapped[str | None] = mapped_column(String(40), nullable=True)
    input_type: Mapped[str] = mapped_column(
        String(16), nullable=False, default="CHECKBOX", server_default="CHECKBOX"
    )
    required_to_save: Mapped[bool] = mapped_column(
        default=False, server_default="0", nullable=False
    )
    created_at: Mapped[str] = mapped_column(String(40), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False)


class ConceptOption(Base):
    __tablename__ = "concept_option"
    __table_args__ = (
        CheckConstraint("position >= 0", name="ck_concept_option_position_nonnegative"),
        Index("ix_concept_option_concept_id", "concept_id"),
    )
    concept_id: Mapped[str] = mapped_column(
        String, ForeignKey("concept.id", ondelete="CASCADE"), primary_key=True
    )
    position: Mapped[int] = mapped_column(Integer, primary_key=True)
    value: Mapped[str] = mapped_column(Text, nullable=False)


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
    role: Mapped[str] = mapped_column(
        String(16), nullable=False, default="TAG", server_default="TAG"
    )
    required_to_save: Mapped[bool] = mapped_column(
        default=False, server_default="0", nullable=False
    )


class Trade(Base):
    __tablename__ = "trade"
    __table_args__ = (
        CheckConstraint("sequence > 0", name="ck_trade_sequence_positive"),
        CheckConstraint("direction IN ('LONG', 'SHORT')", name="ck_trade_direction"),
        CheckConstraint("phase IN ('BACKTEST', 'FORWARD_TEST')", name="ck_trade_phase"),
        CheckConstraint("status IN ('TAKEN', 'MISSED')", name="ck_trade_status"),
        Index("ix_trade_trade_date", "trade_date"),
        Index("ix_trade_playbook_id", "playbook_id"),
        Index("ix_trade_symbol", "symbol"),
        Index("ix_trade_phase", "phase"),
        Index("ix_trade_status", "status"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    sequence: Mapped[int] = mapped_column(Integer, nullable=False, unique=True)
    trade_date: Mapped[str | None] = mapped_column(String(10))
    entry_time: Mapped[str | None] = mapped_column(String(5))
    symbol: Mapped[str | None] = mapped_column(Text)
    direction: Mapped[str | None] = mapped_column(String(8))
    playbook_id: Mapped[str | None] = mapped_column(
        String, ForeignKey("playbook.id", ondelete="RESTRICT"), nullable=True
    )
    phase: Mapped[str | None] = mapped_column(String(16))
    status: Mapped[str] = mapped_column(String(8), nullable=False, default="TAKEN")
    entry_price: Mapped[str | None] = mapped_column(Text)
    initial_stop: Mapped[str | None] = mapped_column(Text)
    exit_price: Mapped[str | None] = mapped_column(Text)
    size: Mapped[str | None] = mapped_column(Text)
    fees: Mapped[str] = mapped_column(Text, nullable=False, default="0")
    mae_price: Mapped[str | None] = mapped_column(Text)
    mfe_price: Mapped[str | None] = mapped_column(Text)
    mistake_tag: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[str] = mapped_column(String(40), nullable=False)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False)


class TradeConceptPresence(Base):
    __tablename__ = "trade_concept_presence"
    __table_args__ = (
        Index("ix_trade_concept_presence_concept_id", "concept_id"),
    )

    trade_id: Mapped[str] = mapped_column(
        String, ForeignKey("trade.id", ondelete="RESTRICT"), primary_key=True
    )
    concept_id: Mapped[str] = mapped_column(
        String, ForeignKey("concept.id", ondelete="RESTRICT"), primary_key=True
    )
    present: Mapped[bool] = mapped_column(default=True, server_default="1", nullable=False)
    value: Mapped[str | None] = mapped_column(Text, nullable=True)


class EvidenceLink(Base):
    __tablename__ = "evidence_link"
    trade_id: Mapped[str] = mapped_column(
        String, ForeignKey("trade.id", ondelete="RESTRICT"), primary_key=True
    )
    evidence_type: Mapped[str] = mapped_column(String(16), primary_key=True)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    __table_args__ = (
        CheckConstraint(
            "evidence_type IN ('WEEKLY_DAILY', 'H4_H1', 'M15', 'ENTRY', 'EXIT')",
            name="ck_evidence_link_type",
        ),
    )
