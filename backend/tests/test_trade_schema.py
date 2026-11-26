from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

from backend.app.database import make_engine


def test_trade_migration_creates_workbook_reference_schema_and_indexes(tmp_path):
    database_path = tmp_path / "trade-schema.sqlite3"
    root = Path(__file__).resolve().parents[2]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database_path.as_posix()}")

    command.upgrade(config, "head")

    engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    try:
        inspector = inspect(engine)
        assert {
            "trade",
            "trade_concept_presence",
            "evidence_link",
        }.issubset(set(inspector.get_table_names()))

        concept_columns = {column["name"] for column in inspector.get_columns("concept")}
        assert "archived_at" in concept_columns

        trade_columns = {column["name"] for column in inspector.get_columns("trade")}
        assert trade_columns == {
            "id", "sequence", "trade_date", "entry_time", "symbol", "direction",
            "playbook_id", "phase", "status", "entry_price", "initial_stop",
            "exit_price", "size", "fees", "mae_price", "mfe_price", "mistake_tag",
            "notes", "created_at", "updated_at",
        }
        trade_indexes = {
            index["name"] for index in inspector.get_indexes("trade")
        }
        assert {
            "ix_trade_trade_date",
            "ix_trade_playbook_id",
            "ix_trade_symbol",
            "ix_trade_phase",
            "ix_trade_status",
        }.issubset(trade_indexes)
        assert {
            "ix_trade_concept_presence_concept_id"
        }.issubset({
            index["name"]
            for index in inspector.get_indexes("trade_concept_presence")
        })

        with engine.begin() as connection:
            connection.execute(text(
                "INSERT INTO concept "
                "(id, name, role, display_order, is_archived, created_at, updated_at) "
                "VALUES ('C01', 'Concept', 'REQUIRED', 1, 1, 'now', 'now')"
            ))
            connection.execute(text(
                "INSERT INTO playbook "
                "(id, name, thesis, instruments_timeframes, entry_trigger, "
                "stop_loss_rule, target_exit_rule, written_rules, invalidation, "
                "display_order, is_archived, created_at, updated_at) "
                "VALUES ('PB01', 'Playbook', '', '', '', '', '', '', '', 1, 1, 'now', 'now')"
            ))
            connection.execute(text(
                "INSERT INTO trade "
                "(id, sequence, trade_date, entry_time, symbol, direction, playbook_id, "
                "phase, status, entry_price, initial_stop, exit_price, size, fees, "
                "mae_price, mfe_price, mistake_tag, notes, created_at, updated_at) "
                "VALUES ('trade-1', 1, '2026-11-26', '09:30', 'EURUSD', 'LONG', "
                "'PB01', 'BACKTEST', 'TAKEN', '1.1', '1.0', '1.2', NULL, '0', "
                "NULL, NULL, NULL, NULL, 'now', 'now')"
            ))
            connection.execute(text(
                "INSERT INTO trade_concept_presence (trade_id, concept_id, present) "
                "VALUES ('trade-1', 'C01', 1)"
            ))
            connection.execute(text(
                "INSERT INTO evidence_link (trade_id, evidence_type, url) "
                "VALUES ('trade-1', 'ENTRY', 'https://example.invalid/chart')"
            ))

        # Drafts may preserve partial workbook input without inventing required fields.
        with engine.begin() as connection:
            connection.execute(text(
                "INSERT INTO trade "
                "(id, sequence, trade_date, entry_time, symbol, direction, playbook_id, "
                "phase, status, entry_price, initial_stop, exit_price, size, fees, "
                "mae_price, mfe_price, mistake_tag, notes, created_at, updated_at) "
                "VALUES ('draft-1', 2, NULL, NULL, NULL, NULL, NULL, NULL, "
                "'TAKEN', NULL, NULL, NULL, NULL, '0', NULL, NULL, NULL, NULL, 'now', 'now')"
            ))
            draft = connection.execute(text(
                "SELECT trade_date, symbol, direction, playbook_id, phase, status, fees "
                "FROM trade WHERE id = 'draft-1'"
            )).one()
            assert draft == (None, None, None, None, None, "TAKEN", "0")
            assert connection.execute(text(
                "SELECT count(*) FROM trade WHERE id = 'trade-1'"
            )).scalar_one() == 1

        # Non-empty enum values remain constrained even though drafts may omit them.
        with engine.connect() as connection:
            with pytest.raises(IntegrityError):
                connection.execute(text(
                    "INSERT INTO trade "
                    "(id, sequence, direction, status, fees, created_at, updated_at) "
                    "VALUES ('bad-direction', 3, 'SIDEWAYS', 'TAKEN', '0', 'now', 'now')"
                ))

        # Archive state affects new-selection policy, not historical FK resolution.
        with engine.begin() as connection:
            assert connection.execute(text(
                "SELECT is_archived FROM playbook WHERE id = 'PB01'"
            )).scalar_one() == 1
            assert connection.execute(text(
                "SELECT is_archived FROM concept WHERE id = 'C01'"
            )).scalar_one() == 1
            assert connection.execute(text(
                "SELECT count(*) FROM trade_concept_presence "
                "WHERE trade_id = 'trade-1' AND concept_id = 'C01'"
            )).scalar_one() == 1

        with engine.connect() as connection:
            with pytest.raises(IntegrityError):
                connection.execute(text(
                    "INSERT INTO trade "
                    "(id, sequence, trade_date, symbol, direction, playbook_id, phase, "
                    "status, entry_price, initial_stop, exit_price, fees, created_at, updated_at) "
                    "VALUES ('trade-2', 3, '2026-11-27', 'EURUSD', 'LONG', "
                    "'missing-playbook', 'BACKTEST', 'TAKEN', '1.1', '1.0', '1.2', "
                    "'0', 'now', 'now')"
                ))

        with engine.connect() as connection:
            with pytest.raises(IntegrityError):
                connection.execute(text("DELETE FROM playbook WHERE id = 'PB01'"))
            with pytest.raises(IntegrityError):
                connection.execute(text("DELETE FROM concept WHERE id = 'C01'"))
    finally:
        engine.dispose()



def test_trade_draft_migration_preserves_existing_trade_rows(tmp_path):
    database_path = tmp_path / "trade-draft-upgrade.sqlite3"
    root = Path(__file__).resolve().parents[2]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database_path.as_posix()}")

    # Start from the pre-draft schema and persist a complete historical row.
    command.upgrade(config, "0003_trade_records")
    engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    try:
        with engine.begin() as connection:
            connection.execute(text(
                "INSERT INTO concept "
                "(id, name, role, display_order, is_archived, created_at, updated_at) "
                "VALUES ('C01', 'Concept', 'REQUIRED', 1, 0, 'before', 'before')"
            ))
            connection.execute(text(
                "INSERT INTO playbook "
                "(id, name, thesis, instruments_timeframes, entry_trigger, "
                "stop_loss_rule, target_exit_rule, written_rules, invalidation, "
                "display_order, is_archived, created_at, updated_at) "
                "VALUES ('PB01', 'Playbook', '', '', '', '', '', '', '', 1, 0, "
                "'before', 'before')"
            ))
            connection.execute(text(
                "INSERT INTO trade "
                "(id, sequence, trade_date, entry_time, symbol, direction, playbook_id, "
                "phase, status, entry_price, initial_stop, exit_price, size, fees, "
                "mae_price, mfe_price, mistake_tag, notes, created_at, updated_at) "
                "VALUES ('existing-trade', 1, '2026-11-26', '09:30', 'EURUSD', "
                "'LONG', 'PB01', 'BACKTEST', 'TAKEN', '1.1', '1.0', '1.2', "
                "'2', '0.5', NULL, NULL, NULL, 'existing history', 'before', 'before')"
            ))

        # Apply only the forward draft migration to the populated database.
        command.upgrade(config, "head")

        with engine.connect() as connection:
            preserved = connection.execute(text(
                "SELECT id, sequence, trade_date, symbol, direction, playbook_id, "
                "phase, status, entry_price, initial_stop, exit_price, size, fees, "
                "notes, created_at, updated_at FROM trade WHERE id = 'existing-trade'"
            )).one()
            assert preserved == (
                "existing-trade", 1, "2026-11-26", "EURUSD", "LONG", "PB01",
                "BACKTEST", "TAKEN", "1.1", "1.0", "1.2", "2", "0.5",
                "existing history", "before", "before",
            )
            assert connection.execute(text(
                "SELECT count(*) FROM trade"
            )).scalar_one() == 1
    finally:
        engine.dispose()



def test_concept_archive_timestamp_migration_preserves_existing_archive_state(tmp_path):
    database_path = tmp_path / "concept-archive-upgrade.sqlite3"
    root = Path(__file__).resolve().parents[2]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database_path.as_posix()}")

    command.upgrade(config, "0004_trade_drafts")
    engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    try:
        with engine.begin() as connection:
            connection.execute(text(
                "INSERT INTO concept "
                "(id, name, role, display_order, is_archived, created_at, updated_at) "
                "VALUES ('C01', 'Archived legacy concept', 'REQUIRED', 1, 1, "
                "'created-before', 'updated-before')"
            ))
            connection.execute(text(
                "INSERT INTO concept "
                "(id, name, role, display_order, is_archived, created_at, updated_at) "
                "VALUES ('C02', 'Active legacy concept', 'TAG', 2, 0, "
                "'created-before', 'updated-before')"
            ))

        command.upgrade(config, "head")

        with engine.connect() as connection:
            rows = connection.execute(text(
                "SELECT id, is_archived, archived_at, created_at, updated_at "
                "FROM concept ORDER BY id"
            )).all()
            assert rows[0][0] == "C01"
            assert rows[0][1] == 1
            assert rows[0][2] is not None
            assert rows[0][3:] == ("created-before", "updated-before")
            assert rows[1] == (
                "C02", 0, None, "created-before", "updated-before",
            )
    finally:
        engine.dispose()
