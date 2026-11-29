"""Persist Concept input definitions and typed Trade concept values."""

import sqlalchemy as sa
from alembic import op

revision = "0006_concept_input_definitions"
down_revision = "0005_concept_archive_timestamp"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Additive columns avoid rebuilding the referenced Concept table in SQLite.
    # API validation restricts input_type to the supported values.
    op.add_column(
        "concept",
        sa.Column(
            "input_type",
            sa.String(length=16),
            nullable=False,
            server_default="CHECKBOX",
        ),
    )
    op.add_column(
        "concept",
        sa.Column(
            "required_to_save",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.create_table(
        "concept_option",
        sa.Column("concept_id", sa.String(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("value", sa.Text(), nullable=False),
        sa.CheckConstraint(
            "position >= 0", name="ck_concept_option_position_nonnegative"
        ),
        sa.ForeignKeyConstraint(
            ["concept_id"], ["concept.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("concept_id", "position"),
        sa.UniqueConstraint("concept_id", "value", name="uq_concept_option_value"),
    )
    op.create_index(
        "ix_concept_option_concept_id", "concept_option", ["concept_id"]
    )
    op.add_column(
        "trade_concept_presence", sa.Column("value", sa.Text(), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("trade_concept_presence", "value")
    op.drop_index("ix_concept_option_concept_id", table_name="concept_option")
    op.drop_table("concept_option")
    op.drop_column("concept", "required_to_save")
    op.drop_column("concept", "input_type")
