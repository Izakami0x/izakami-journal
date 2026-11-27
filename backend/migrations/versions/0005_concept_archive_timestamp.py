"""Track the start of the current Concept archive interval."""

from datetime import UTC, datetime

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
    # Existing archived Concepts have no recoverable archive timestamp. Use
    # the migration boundary so existing Trades remain historical while all
    # Trades created after this upgrade are classified within the known
    # archived interval.
    bind = op.get_bind()
    bind.execute(
        sa.text(
            "UPDATE concept SET archived_at = :archived_at "
            "WHERE is_archived = 1 AND archived_at IS NULL"
        ),
        {"archived_at": datetime.now(UTC).isoformat()},
    )


def downgrade() -> None:
    op.drop_column("concept", "archived_at")
