# ruff: noqa: I001
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.database import get_db, make_engine
from backend.app import main as main_module
from backend.app.main import app
from backend.app.models import Base, Trade
from backend.app.settings import SettingsInput, read_settings, write_settings

@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        yield session
    engine.dispose()

def test_defaults_are_workbook_configuration_without_trade_rows(db):
    settings = read_settings(db)
    assert settings["profile"]["starting_balance"] == "10000"
    assert settings["profile"]["pnl_mode"] == "R_ONLY"
    assert [row["start_hour"] for row in settings["sessions"]] == [0, 7, 13, 21]
    assert settings["mistake_tags"][0] == "None"
    assert len(settings["instruments"]) == 7

def test_defaults_are_idempotent(db):
    first = read_settings(db)
    second = read_settings(db)
    assert first == second

def test_settings_round_trip_preserves_decimal_strings(db):
    original = read_settings(db)
    original["profile"]["starting_balance"] = "12345.678901"
    original["profile"]["assumed_risk"] = "87.123456"
    payload = SettingsInput.model_validate(original)
    saved = write_settings(db, payload)
    assert saved["profile"]["starting_balance"] == "12345.678901"
    assert saved["profile"]["assumed_risk"] == "87.123456"

def test_symbol_key_normalizes_case_and_outer_whitespace(db):
    original = read_settings(db)
    original["instruments"][0]["symbol"] = " eurusd "
    saved = write_settings(db, SettingsInput.model_validate(original))
    assert saved["instruments"][0]["symbol"] == "eurusd"
    assert saved["instruments"][0]["value_per_point"] == "100000"

def test_invalid_session_order_is_rejected(db):
    original = read_settings(db)
    original["sessions"][1]["start_hour"] = 0
    with pytest.raises(ValueError):
        SettingsInput.model_validate(original)

def test_reserved_tag_cannot_be_removed(db):
    original = read_settings(db)
    original["mistake_tags"].pop(0)
    with pytest.raises(ValueError):
        SettingsInput.model_validate(original)

def test_instrument_multiplier_must_be_positive(db):
    original = read_settings(db)
    original["instruments"][0]["value_per_point"] = "0"
    with pytest.raises(ValueError):
        SettingsInput.model_validate(original)

def test_settings_api_returns_defaults():
    test_engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(test_engine)
    def override_db():
        with Session(test_engine) as session:
            yield session
    app.dependency_overrides[get_db] = override_db
    try:
        response = TestClient(app).get("/api/settings")
        assert response.status_code == 200
        assert response.json()["profile"]["starting_balance"] == "10000"
    finally:
        app.dependency_overrides.clear()
        test_engine.dispose()

def test_startup_runs_alembic_migration_and_seeds_defaults(tmp_path, monkeypatch):
    database_path = tmp_path / "journal.sqlite3"
    test_engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    monkeypatch.setattr(main_module, "DATABASE_PATH", database_path)
    monkeypatch.setattr(main_module, "engine", test_engine)

    def override_db():
        with Session(test_engine) as session:
            yield session

    app.dependency_overrides[get_db] = override_db
    try:
        with TestClient(app) as client:
            response = client.get("/api/settings")
            assert response.status_code == 200
            assert response.json()["profile"]["starting_balance"] == "10000"
        assert database_path.exists()
    finally:
        app.dependency_overrides.clear()
        test_engine.dispose()

def test_settings_survive_application_process_restart(tmp_path):
    import json
    import os
    import subprocess
    import sys
    from pathlib import Path

    data_dir = tmp_path / "user-data"
    env = os.environ.copy()
    env["IZAKAMI_JOURNAL_DATA_DIR"] = str(data_dir)
    working_directory = Path(__file__).resolve().parents[2]
    save_script = """
import json
from fastapi.testclient import TestClient
from backend.app.main import app

with TestClient(app) as client:
    payload = client.get("/api/settings").json()
    payload["profile"]["starting_balance"] = "12345.6789"
    payload["profile"]["assumed_risk"] = "88.125"
    payload["sessions"][1]["name"] = "London Session"
    payload["mistake_tags"].append("Restart persistence check")
    payload["instruments"][0]["value_per_point"] = "123456.789"
    response = client.put("/api/settings", json=payload)
    assert response.status_code == 200, response.text
    print(json.dumps(response.json(), sort_keys=True))
"""
    read_script = """
import json
from fastapi.testclient import TestClient
from backend.app.main import app

with TestClient(app) as client:
    response = client.get("/api/settings")
    assert response.status_code == 200, response.text
    print(json.dumps(response.json(), sort_keys=True))
"""

    saved_process = subprocess.run(
        [sys.executable, "-c", save_script],
        check=True,
        capture_output=True,
        text=True,
        cwd=working_directory,
        env=env,
    )
    reopened_process = subprocess.run(
        [sys.executable, "-c", read_script],
        check=True,
        capture_output=True,
        text=True,
        cwd=working_directory,
        env=env,
    )

    assert json.loads(reopened_process.stdout) == json.loads(saved_process.stdout)


def test_reapplying_alembic_head_preserves_populated_settings(tmp_path, monkeypatch):
    database_path = tmp_path / "populated.sqlite3"
    test_engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    monkeypatch.setattr(main_module, "DATABASE_PATH", database_path)
    monkeypatch.setattr(main_module, "engine", test_engine)

    try:
        main_module.initialize_database()
        with Session(test_engine) as db:
            original = read_settings(db)
            original["profile"]["starting_balance"] = "23456.789"
            original["profile"]["assumed_risk"] = "91.25"
            saved = write_settings(db, SettingsInput.model_validate(original))

        main_module.initialize_database()

        with Session(test_engine) as db:
            assert read_settings(db) == saved
    finally:
        test_engine.dispose()


def test_initial_migration_preserves_preexisting_database_data(tmp_path, monkeypatch):
    import sqlite3

    from sqlalchemy import text

    database_path = tmp_path / "preexisting.sqlite3"
    with sqlite3.connect(database_path) as connection:
        connection.execute(
            "CREATE TABLE preexisting_user_data "
            "(id INTEGER PRIMARY KEY, payload TEXT NOT NULL)"
        )
        connection.execute(
            "INSERT INTO preexisting_user_data (id, payload) VALUES (1, 'keep-this-data')"
        )

    test_engine = make_engine(f"sqlite:///{database_path.as_posix()}")
    monkeypatch.setattr(main_module, "DATABASE_PATH", database_path)
    monkeypatch.setattr(main_module, "engine", test_engine)

    try:
        main_module.initialize_database()
        with test_engine.connect() as connection:
            value = connection.execute(
                text("SELECT payload FROM preexisting_user_data WHERE id = 1")
            ).scalar_one()
        assert value == "keep-this-data"

        with Session(test_engine) as db:
            settings = read_settings(db)
            assert settings["profile"]["starting_balance"] == "10000"
    finally:
        test_engine.dispose()




def test_settings_cannot_remove_mistake_tag_used_by_trades(db):
    original = read_settings(db)
    db.add(Trade(
        id="trade-tag-reference", sequence=1, status="TAKEN", fees="0",
        mistake_tag="Moved stop", created_at="2026-12-02T00:00:00+00:00",
        updated_at="2026-12-02T00:00:00+00:00",
    ))
    db.commit()
    original["mistake_tags"].remove("Moved stop")

    with pytest.raises(HTTPException) as raised:
        write_settings(db, SettingsInput.model_validate(original))

    assert raised.value.status_code == 409
    assert raised.value.detail["items"] == [{
        "kind": "mistake_tag", "value": "Moved stop", "trade_count": 1,
    }]
    assert "Moved stop" in read_settings(db)["mistake_tags"]


def test_settings_cannot_remove_instrument_used_by_trades(db):
    original = read_settings(db)
    db.add(Trade(
        id="trade-symbol-reference", sequence=1, status="TAKEN", fees="0",
        symbol="eurusd", created_at="2026-12-02T00:00:00+00:00",
        updated_at="2026-12-02T00:00:00+00:00",
    ))
    db.commit()
    original["instruments"] = [
        item for item in original["instruments"] if item["symbol"] != "EURUSD"
    ]

    with pytest.raises(HTTPException) as raised:
        write_settings(db, SettingsInput.model_validate(original))

    assert raised.value.status_code == 409
    assert raised.value.detail["items"] == [{
        "kind": "instrument", "value": "eurusd", "trade_count": 1,
    }]
    assert any(item["symbol"] == "EURUSD" for item in read_settings(db)["instruments"])


def test_settings_accepts_symbol_case_change_when_trade_reference_remains(db):
    original = read_settings(db)
    db.add(Trade(
        id="trade-symbol-case", sequence=1, status="TAKEN", fees="0",
        symbol="eurusd", created_at="2026-12-02T00:00:00+00:00",
        updated_at="2026-12-02T00:00:00+00:00",
    ))
    db.commit()
    original["instruments"][0]["symbol"] = "EURUSD"
    saved = write_settings(db, SettingsInput.model_validate(original))
    assert saved["instruments"][0]["symbol"] == "EURUSD"
