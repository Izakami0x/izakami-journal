# ruff: noqa: I001
"""SQLAlchemy models for the editable Settings configuration."""
from sqlalchemy import Integer, String, Text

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
