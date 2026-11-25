"""Add Concepts, Playbooks, and their selected Concept relationships."""
import sqlalchemy as sa
from alembic import op

revision = "0002_concepts_playbooks"
down_revision = "0001_settings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "concept",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("role", sa.String(16), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
        sa.CheckConstraint(
            "role IN ('REQUIRED', 'ANY_OF', 'TAG', 'VETO')",
            name="ck_concept_role",
        ),
    )
    op.create_table(
        "playbook",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("thesis", sa.Text(), nullable=False),
        sa.Column("instruments_timeframes", sa.Text(), nullable=False),
        sa.Column("entry_trigger", sa.Text(), nullable=False),
        sa.Column("stop_loss_rule", sa.Text(), nullable=False),
        sa.Column("target_exit_rule", sa.Text(), nullable=False),
        sa.Column("written_rules", sa.Text(), nullable=False),
        sa.Column("invalidation", sa.Text(), nullable=False),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("updated_at", sa.String(40), nullable=False),
    )
    op.create_table(
        "playbook_concept",
        sa.Column(
            "playbook_id", sa.String(),
            sa.ForeignKey("playbook.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column(
            "concept_id", sa.String(),
            sa.ForeignKey("concept.id", ondelete="RESTRICT"),
            primary_key=True,
        ),
        sa.Column("selected", sa.Boolean(), nullable=False, server_default=sa.true()),
    )


def downgrade() -> None:
    op.drop_table("playbook_concept")
    op.drop_table("playbook")
    op.drop_table("concept")
