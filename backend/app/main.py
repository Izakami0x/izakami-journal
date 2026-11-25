# ruff: noqa: I001
"""Local FastAPI application entry point."""
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import Depends, FastAPI
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .database import DATABASE_PATH, engine, get_db
from .catalog import ensure_catalog_defaults, read_concepts, read_playbooks\nfrom .settings import SettingsInput, ensure_defaults, read_settings, write_settings

@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    initialize_database()
    yield


app = FastAPI(
    title="Izakami Journal",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
    lifespan=lifespan,
)

def initialize_database() -> None:
    root = Path(__file__).resolve().parents[2]
    config = Config(str(root / "alembic.ini"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{DATABASE_PATH.as_posix()}")
    command.upgrade(config, "head")
    import os
    if DATABASE_PATH.exists() and os.name == "posix":
        DATABASE_PATH.chmod(0o600)
    with Session(engine) as db:
        ensure_defaults(db)\n        ensure_catalog_defaults(db)

@app.get("/api/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "application": "izakami-journal"}

@app.get("/api/concepts", tags=["concepts"])\ndef get_concepts(db: Session = Depends(get_db)) -> list[dict]:\n    return read_concepts(db)\n\n\n@app.get("/api/playbooks", tags=["playbooks"])\ndef get_playbooks(db: Session = Depends(get_db)) -> list[dict]:\n    return read_playbooks(db)\n\n\n@app.get("/api/settings", tags=["settings"])
def get_settings(db: Session = Depends(get_db)) -> dict:
    return read_settings(db)

@app.put("/api/settings", tags=["settings"])
def update_settings(payload: SettingsInput, db: Session = Depends(get_db)) -> dict:
    return write_settings(db, payload)

_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="frontend")
