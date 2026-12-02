"""Add database-level constraints for persisted Settings."""
import sqlalchemy as sa
from alembic import op

revision = "0002_settings_hardening"
down_revision = "0001_settings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("settings_profile") as batch_op:
        batch_op.create_check_constraint(
            "ck_settings_profile_pnl_mode",
            "pnl_mode IN ('R_ONLY', 'CURRENCY')",
        )
        for column in (
            "min_trades_playbook",
            "min_trades_breakdown",
            "max_trades_day",
            "max_trades_week",
            "losing_streak_alert",
        ):
            batch_op.create_check_constraint(
                f"ck_settings_profile_{column}_positive",
                f"{column} >= 1",
            )

    with op.batch_alter_table("session") as batch_op:
        batch_op.create_check_constraint(
            "ck_session_start_hour_range",
            "start_hour BETWEEN 0 AND 23",
        )
        batch_op.create_check_constraint(
            "ck_session_display_order_range",
            "display_order BETWEEN 1 AND 4",
        )


def downgrade() -> None:
    with op.batch_alter_table("session") as batch_op:
        batch_op.drop_constraint("ck_session_display_order_range", type_="check")
        batch_op.drop_constraint("ck_session_start_hour_range", type_="check")

    with op.batch_alter_table("settings_profile") as batch_op:
        for column in (
            "losing_streak_alert",
            "max_trades_week",
            "max_trades_day",
            "min_trades_breakdown",
            "min_trades_playbook",
        ):
            batch_op.drop_constraint(
                f"ck_settings_profile_{column}_positive",
                type_="check",
            )
        batch_op.drop_constraint("ck_settings_profile_pnl_mode", type_="check")
