"""Add Trade records, dynamic Concept presence, and evidence links."""
import sqlalchemy as sa
from alembic import op

revision = "0003_trade_records"
down_revision = "0002_concepts_playbooks"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "trade",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("sequence", sa.Integer(), nullable=False, unique=True),
        sa.Column("trade_date", sa.String(10), nullable=False),
        sa.Column("entry_time", sa.String(5), nullable=True),
        sa.Column("symbol", sa.Text(), nullable=False),
        sa.Column("direction", sa.String(8), nullable=False),
        sa.Column(
            "playbook_id",
            sa.String(),
            sa.ForeignKey("playbook.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("phase", sa.String(16), nullable=False),
        sa.Column("status", sa.String(8), nullable=False),
        sa.Column("entry_price", sa.Text(), nullable=False),
        sa.Column("initial_stop", sa.Text(), nullable=False),
        sa.Column("exit_price", sa.Text(), nullable=False),
        sa.Column("size", sa.Text(), nullable=True),
        sa.Column("fees", sa.Text(), nullable=False),
        sa.Column("mae_price", sa.Text(), nullable=True),
        sa.Column("mfe_price", sa.Text(), nullable=True),
        sa.Column("mistake_tag", sa.Text(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
        sa.CheckConstraint("sequence > 0", name="ck_trade_sequence_positive"),
        sa.CheckConstraint(
            "direction IN ('LONG', 'SHORT')", name="ck_trade_direction"
        ),
        sa.CheckConstraint(
            "phase IN ('BACKTEST', 'FORWARD_TEST')", name="ck_trade_phase"
        ),
        sa.CheckConstraint(
            "status IN ('TAKEN', 'MISSED')", name="ck_trade_status"
        ),
    )
    op.create_index("ix_trade_trade_date", "trade", ["trade_date"])
    op.create_index("ix_trade_playbook_id", "trade", ["playbook_id"])
    op.create_index("ix_trade_symbol", "trade", ["symbol"])
    op.create_index("ix_trade_phase", "trade", ["phase"])
    op.create_index("ix_trade_status", "trade", ["status"])

    op.create_table(
        "trade_concept_presence",
        sa.Column(
            "trade_id",
            sa.String(),
            sa.ForeignKey("trade.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column(
            "concept_id",
            sa.String(),
            sa.ForeignKey("concept.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("present", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_index(
        "ix_trade_concept_presence_concept_id",
        "trade_concept_presence",
        ["concept_id"],
    )

    op.create_table(
        "evidence_link",
        sa.Column(
            "trade_id",
            sa.String(),
            sa.ForeignKey("trade.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("evidence_type", sa.String(16), primary_key=True),
        sa.Column("url", sa.Text(), nullable=False),
        sa.CheckConstraint(
            "evidence_type IN ('WEEKLY_DAILY', 'H4_H1', 'M15', 'ENTRY', 'EXIT')",
            name="ck_evidence_link_type",
        ),
    )


def downgrade() -> None:
    op.drop_table("evidence_link")
    op.drop_index(
        "ix_trade_concept_presence_concept_id", table_name="trade_concept_presence"
    )
    op.drop_table("trade_concept_presence")
    op.drop_index("ix_trade_status", table_name="trade")
    op.drop_index("ix_trade_phase", table_name="trade")
    op.drop_index("ix_trade_symbol", table_name="trade")
    op.drop_index("ix_trade_playbook_id", table_name="trade")
    op.drop_index("ix_trade_trade_date", table_name="trade")
    op.drop_table("trade")
