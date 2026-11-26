"""Allow incomplete Trade drafts while retaining enum and FK integrity."""

import sqlalchemy as sa
from alembic import op

revision = "0004_trade_drafts"
down_revision = "0003_trade_records"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # SQLite requires a table rebuild for these nullability changes. Keep the
    # existing CHECK constraints, indexes, and RESTRICT foreign key intact.
    with op.batch_alter_table("trade", recreate="always") as batch_op:
        batch_op.alter_column("trade_date", existing_type=sa.String(10), nullable=True)
        batch_op.alter_column("symbol", existing_type=sa.Text(), nullable=True)
        batch_op.alter_column("direction", existing_type=sa.String(8), nullable=True)
        batch_op.alter_column("playbook_id", existing_type=sa.String(), nullable=True)
        batch_op.alter_column("phase", existing_type=sa.String(16), nullable=True)
        batch_op.alter_column("entry_price", existing_type=sa.Text(), nullable=True)
        batch_op.alter_column("initial_stop", existing_type=sa.Text(), nullable=True)
        batch_op.alter_column("exit_price", existing_type=sa.Text(), nullable=True)


def downgrade() -> None:
    # A downgrade cannot safely restore NOT NULL if draft rows were saved.
    # Fail rather than discard or invent values for those records.
    bind = op.get_bind()
    incomplete = bind.execute(
        sa.text(
            "SELECT COUNT(*) FROM trade WHERE trade_date IS NULL OR symbol IS NULL "
            "OR direction IS NULL OR playbook_id IS NULL OR phase IS NULL "
            "OR entry_price IS NULL OR initial_stop IS NULL OR exit_price IS NULL"
        )
    ).scalar_one()
    if incomplete:
        raise RuntimeError(
            "Cannot downgrade 0004_trade_drafts while incomplete Trade drafts exist."
        )

    with op.batch_alter_table("trade", recreate="always") as batch_op:
        batch_op.alter_column("trade_date", existing_type=sa.String(10), nullable=False)
        batch_op.alter_column("symbol", existing_type=sa.Text(), nullable=False)
        batch_op.alter_column("direction", existing_type=sa.String(8), nullable=False)
        batch_op.alter_column("playbook_id", existing_type=sa.String(), nullable=False)
        batch_op.alter_column("phase", existing_type=sa.String(16), nullable=False)
        batch_op.alter_column("entry_price", existing_type=sa.Text(), nullable=False)
        batch_op.alter_column("initial_stop", existing_type=sa.Text(), nullable=False)
        batch_op.alter_column("exit_price", existing_type=sa.Text(), nullable=False)
