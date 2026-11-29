from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, text


def test_concept_input_migration_preserves_existing_catalog_and_trade_presence(tmp_path):
    database_path = tmp_path / "legacy-journal.sqlite3"
    config_path = Path(__file__).resolve().parents[2] / "alembic.ini"
    config = Config(str(config_path))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{database_path.as_posix()}")

    command.upgrade(config, "0005_concept_archive_timestamp")
    engine = create_engine(f"sqlite:///{database_path.as_posix()}")
    with engine.begin() as connection:
        connection.execute(
            text(
                """
                INSERT INTO concept (
                    id, name, role, display_order, is_archived,
                    archived_at, created_at, updated_at
                ) VALUES (
                    'legacy-concept', 'Legacy concept', 'ANY_OF', 17, 0,
                    NULL, '2026-01-01T00:00:00+00:00', '2026-01-01T00:00:00+00:00'
                )
                """
            )
        )
        connection.execute(
            text(
                """
                INSERT INTO trade_concept_presence (trade_id, concept_id, present)
                VALUES ('legacy-trade', 'legacy-concept', 1)
                """
            )
        )
        connection.execute(
            text(
                """
                INSERT INTO playbook_concept (playbook_id, concept_id, selected)
                VALUES ('legacy-playbook', 'legacy-concept', 1)
                """
            )
        )

    command.upgrade(config, "0006_concept_input_definitions")
    with engine.begin() as connection:
        connection.execute(
            text("UPDATE concept SET required_to_save = 1 WHERE id = 'legacy-concept'")
        )
    command.upgrade(config, "head")
    with engine.connect() as connection:
        concept = connection.execute(
            text(
                """
                SELECT id, input_type, required_to_save
                FROM concept WHERE id = 'legacy-concept'
                """
            )
        ).one()
        presence = connection.execute(
            text(
                """
                SELECT trade_id, concept_id, present, value
                FROM trade_concept_presence
                WHERE trade_id = 'legacy-trade'
                """
            )
        ).one()
        relation = connection.execute(
            text(
                """
                SELECT playbook_id, concept_id, selected, role, required_to_save
                FROM playbook_concept
                WHERE playbook_id = 'legacy-playbook'
                """
            )
        ).one()
        option_count = connection.execute(
            text("SELECT COUNT(*) FROM concept_option")
        ).scalar_one()

    engine.dispose()
    assert concept == ("legacy-concept", "CHECKBOX", 0)
    assert presence == ("legacy-trade", "legacy-concept", 1, None)
    assert relation == ("legacy-playbook", "legacy-concept", 1, "ANY_OF", 1)
    assert option_count == 0
