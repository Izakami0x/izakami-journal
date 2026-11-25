# ruff: noqa: I001
"""Create persisted workbook Settings tables."""
import sqlalchemy as sa
from alembic import op

revision = "0001_settings"
down_revision = None
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.create_table("settings_profile",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("starting_balance", sa.Text(), nullable=False),
        sa.Column("pnl_mode", sa.String(16), nullable=False),
        sa.Column("assumed_risk", sa.Text(), nullable=False),
        sa.Column("min_trades_playbook", sa.Integer(), nullable=False),
        sa.Column("min_trades_breakdown", sa.Integer(), nullable=False),
        sa.Column("max_trades_day", sa.Integer(), nullable=False),
        sa.Column("max_trades_week", sa.Integer(), nullable=False),
        sa.Column("plan_followed_threshold", sa.Text(), nullable=False),
        sa.Column("rule_adherence_target", sa.Text(), nullable=False),
        sa.Column("losing_streak_alert", sa.Integer(), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
    )
    op.create_table("session",
        sa.Column("id", sa.String(16), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("start_hour", sa.Integer(), nullable=False, unique=True),
        sa.Column("display_order", sa.Integer(), nullable=False, unique=True),
    )
    op.create_table("mistake_tag",
        sa.Column("normalized_value", sa.Text(), primary_key=True),
        sa.Column("display_value", sa.Text(), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False, unique=True),
    )
    op.create_table("instrument_setting",
        sa.Column("symbol_key", sa.Text(), primary_key=True),
        sa.Column("display_symbol", sa.Text(), nullable=False),
        sa.Column("value_per_point", sa.Text(), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False, unique=True),
    )

def downgrade() -> None:
    op.drop_table("instrument_setting")
    op.drop_table("mistake_tag")
    op.drop_table("session")
    op.drop_table("settings_profile")
