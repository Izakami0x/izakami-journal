"""Persist Concept input definitions and typed Trade concept values."""

from alembic import op
import sqlalchemy as sa

revision = "0006_concept_input_definitions"
down_revision = "0005_concept_archive_timestamp"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # SQLite requires table recreation to add a CHECK constraint safely.
    with op.batch_alter_table("concept", recreate="always") as batch_op:
        batch_op.add_column(
            sa.Column(
                "input_type",
                sa.String(length=16),
                nullable=False,
                server_default="CHECKBOX",
            )
        )
        batch_op.add_column(
            sa.Column(
                "required_to_save",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            )
        )
        batch_op.create_check_constraint(
            "ck_concept_input_type",
            "input_type IN ('CHECKBOX', 'NUMBER', 'DROPDOWN')",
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
    with op.batch_alter_table("concept", recreate="always") as batch_op:
        batch_op.drop_constraint("ck_concept_input_type", type_="check")
        batch_op.drop_column("required_to_save")
        batch_op.drop_column("input_type")
