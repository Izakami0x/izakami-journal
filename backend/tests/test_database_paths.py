"""Platform-specific user-data directory and permission checks."""

from __future__ import annotations

import os
from pathlib import Path

import pytest

from backend.app import database


def test_explicit_data_directory_override_takes_priority(tmp_path, monkeypatch):
    override = tmp_path / "custom-data"
    monkeypatch.setenv("IZAKAMI_JOURNAL_DATA_DIR", str(override))
    monkeypatch.setenv("XDG_DATA_HOME", str(tmp_path / "xdg"))

    assert database.get_data_directory() == override
    assert override.is_dir()


def test_linux_uses_xdg_data_home_and_restricts_directory_permissions(
    tmp_path, monkeypatch
):
    data_home = tmp_path / "xdg-data"
    monkeypatch.delenv("IZAKAMI_JOURNAL_DATA_DIR", raising=False)
    monkeypatch.setenv("XDG_DATA_HOME", str(data_home))
    monkeypatch.setattr(database.sys, "platform", "linux")

    directory = database.get_data_directory()

    assert directory == data_home / "izakami-journal"
    assert directory.is_dir()
    if os.name == "posix":
        assert directory.stat().st_mode & 0o777 == 0o700


def test_linux_defaults_to_user_local_share_when_xdg_is_unset(
    tmp_path, monkeypatch
):
    monkeypatch.delenv("IZAKAMI_JOURNAL_DATA_DIR", raising=False)
    monkeypatch.delenv("XDG_DATA_HOME", raising=False)
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    monkeypatch.setattr(database.sys, "platform", "linux")

    assert database.get_data_directory() == (
        tmp_path / ".local" / "share" / "izakami-journal"
    )


def test_windows_uses_localappdata(monkeypatch, tmp_path):
    local_app_data = tmp_path / "LocalAppData"
    monkeypatch.delenv("IZAKAMI_JOURNAL_DATA_DIR", raising=False)
    monkeypatch.setenv("LOCALAPPDATA", str(local_app_data))
    monkeypatch.setattr(database.sys, "platform", "win32")

    directory = database.get_data_directory()

    assert directory == local_app_data / "Izakami Journal"
    assert directory.is_dir()


def test_windows_requires_localappdata(monkeypatch):
    monkeypatch.delenv("IZAKAMI_JOURNAL_DATA_DIR", raising=False)
    monkeypatch.delenv("LOCALAPPDATA", raising=False)
    monkeypatch.setattr(database.sys, "platform", "win32")

    with pytest.raises(RuntimeError, match="LOCALAPPDATA"):
        database.get_data_directory()


@pytest.mark.skipif(os.name != "posix", reason="POSIX permission semantics only")
def test_database_file_is_restricted_to_owner_after_startup(tmp_path, monkeypatch):
    from backend.app import main as main_module

    database_path = tmp_path / "private-data" / "journal.sqlite3"
    database_path.parent.mkdir(mode=0o700)
    database_path.parent.chmod(0o700)
    test_engine = database.make_engine(f"sqlite:///{database_path.as_posix()}")
    monkeypatch.setattr(main_module, "DATABASE_PATH", database_path)
    monkeypatch.setattr(main_module, "engine", test_engine)

    try:
        main_module.initialize_database()
        assert database_path.exists()
        assert database_path.stat().st_mode & 0o777 == 0o600
    finally:
        test_engine.dispose()
