# ruff: noqa: I001
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

from backend.app.database import get_db, make_engine
from backend.app import main as main_module
from backend.app.main import app
from backend.app.models import Base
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
