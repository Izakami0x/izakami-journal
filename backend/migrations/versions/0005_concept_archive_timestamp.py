"""Track the start of the current Concept archive interval."""

import sqlalchemy as sa
from alembic import op

revision = "0005_concept_archive_timestamp"
down_revision = "0004_trade_drafts"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "concept",
        sa.Column("archived_at", sa.String(length=40), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("concept", "archived_at")
