# ruff: noqa: I001
"""SQLite location, engine, and session lifecycle for the local journal."""
from __future__ import annotations

import os
import sys
from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

def get_data_directory() -> Path:
    override = os.environ.get("IZAKAMI_JOURNAL_DATA_DIR")
    if override:
        path = Path(override).expanduser()
    elif sys.platform == "win32":
        root = os.environ.get("LOCALAPPDATA")
        if not root:
            raise RuntimeError("LOCALAPPDATA is required for the journal data directory")
        path = Path(root) / "Izakami Journal"
    else:
        root = os.environ.get("XDG_DATA_HOME")
        base = Path(root).expanduser() if root else Path.home() / ".local" / "share"
        path = base / "izakami-journal"
    path.mkdir(parents=True, exist_ok=True)
    if os.name == "posix":
        path.chmod(0o700)
    return path

def get_database_path() -> Path:
    return get_data_directory() / "journal.sqlite3"

def make_engine(database_url: str):
    engine = create_engine(database_url, connect_args={"check_same_thread": False})
    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
    return engine

DATABASE_PATH = get_database_path()
engine = make_engine(f"sqlite:///{DATABASE_PATH.as_posix()}")
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
