"""Move Concept role and required-to-save settings onto each Playbook rule.

Revision ID: 0007_playbook_concept_rules
Revises: 0006_concept_input_definitions
"""
import sqlalchemy as sa
from alembic import op

revision = "0007_playbook_concept_rules"
down_revision = "0006_concept_input_definitions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "playbook_concept",
        sa.Column("role", sa.String(length=16), nullable=False, server_default="TAG"),
    )
    op.add_column(
        "playbook_concept",
        sa.Column("required_to_save", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    # Preserve the existing catalog-wide values as each Playbook's initial rule
    # configuration. Owners can then customize each Playbook independently.
    op.execute(
        """
        UPDATE playbook_concept
        SET role = (
            SELECT concept.role
            FROM concept
            WHERE concept.id = playbook_concept.concept_id
        ),
        required_to_save = (
            SELECT concept.required_to_save
            FROM concept
            WHERE concept.id = playbook_concept.concept_id
        )
        """
    )
    # The legacy Concept-level flag is no longer authoritative. Keep its
    # compatibility column at the neutral default after copying its value.
    op.execute("UPDATE concept SET required_to_save = 0")


def downgrade() -> None:
    op.drop_column("playbook_concept", "required_to_save")
    op.drop_column("playbook_concept", "role")
