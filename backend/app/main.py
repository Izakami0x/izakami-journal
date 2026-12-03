# ruff: noqa: I001
"""Local FastAPI application entry point."""
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from datetime import date

from fastapi import Depends, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from .catalog import (
    ConceptCreate,
    ConceptOptionsUpdate,
    ConceptUpdate,
    EntityOrderInput,
    PlaybookCreate,
    PlaybookUpdate,
    create_concept,
    create_playbook,
    ensure_catalog_defaults,
    read_concepts,
    read_playbooks,
    reorder_concepts,
    reorder_playbooks,
    set_concept_archived,
    set_playbook_archived,
    update_concept,
    update_concept_options,
    update_playbook,
)
from .database import DATABASE_PATH, engine, get_db
from .settings import SettingsInput, ensure_defaults, read_settings, write_settings
from .trade_references import (
    TradeReferenceResolutionInput,
    read_trade_options,
    resolve_trade_references,
)
from .trades import (
    TradeInput,
    create_trade,
    delete_trade,
    list_trades,
    read_dashboard_aggregates,
    read_playbook_performance,
    read_trade,
    update_trade,
)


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
        ensure_defaults(db)
        ensure_catalog_defaults(db)


def _catalog_response(operation):
    try:
        return operation()
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc.args[0])) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "application": "izakami-journal"}


@app.get("/api/concepts", tags=["concepts"])
def get_concepts(active_only: bool = False, db: Session = Depends(get_db)) -> list[dict]:
    return read_concepts(db, active_only=active_only)


@app.put("/api/concepts/order", tags=["concepts"])
def put_concept_order(payload: EntityOrderInput, db: Session = Depends(get_db)) -> list[dict]:
    return _catalog_response(lambda: reorder_concepts(db, payload.ordered_ids))


@app.post("/api/concepts", status_code=201, tags=["concepts"])
def post_concept(payload: ConceptCreate, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: create_concept(db, payload))


@app.patch("/api/concepts/{concept_id}", tags=["concepts"])
def patch_concept(
    concept_id: str, payload: ConceptUpdate, db: Session = Depends(get_db)
) -> dict:
    return _catalog_response(lambda: update_concept(db, concept_id, payload))


@app.put("/api/concepts/{concept_id}/options", tags=["concepts"])
def put_concept_options(
    concept_id: str, payload: ConceptOptionsUpdate, db: Session = Depends(get_db)
) -> dict:
    return _catalog_response(lambda: update_concept_options(db, concept_id, payload))


@app.post("/api/concepts/{concept_id}/archive", tags=["concepts"])
def archive_concept(concept_id: str, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: set_concept_archived(db, concept_id, True))


@app.post("/api/concepts/{concept_id}/restore", tags=["concepts"])
def restore_concept(concept_id: str, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: set_concept_archived(db, concept_id, False))


@app.get("/api/playbooks", tags=["playbooks"])
def get_playbooks(active_only: bool = False, db: Session = Depends(get_db)) -> list[dict]:
    return read_playbooks(db, active_only=active_only)


@app.put("/api/playbooks/order", tags=["playbooks"])
def put_playbook_order(payload: EntityOrderInput, db: Session = Depends(get_db)) -> list[dict]:
    return _catalog_response(lambda: reorder_playbooks(db, payload.ordered_ids))


@app.post("/api/playbooks", status_code=201, tags=["playbooks"])
def post_playbook(payload: PlaybookCreate, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: create_playbook(db, payload))


@app.patch("/api/playbooks/{playbook_id}", tags=["playbooks"])
def patch_playbook(
    playbook_id: str, payload: PlaybookUpdate, db: Session = Depends(get_db)
) -> dict:
    return _catalog_response(lambda: update_playbook(db, playbook_id, payload))


@app.get("/api/playbooks/{playbook_id}/performance", tags=["playbooks"])
def get_playbook_performance(playbook_id: str, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: read_playbook_performance(db, playbook_id))


@app.post("/api/playbooks/{playbook_id}/archive", tags=["playbooks"])
def archive_playbook(playbook_id: str, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: set_playbook_archived(db, playbook_id, True))


@app.post("/api/playbooks/{playbook_id}/restore", tags=["playbooks"])
def restore_playbook(playbook_id: str, db: Session = Depends(get_db)) -> dict:
    return _catalog_response(lambda: set_playbook_archived(db, playbook_id, False))


@app.get("/api/trade-options", tags=["trades"])
def get_trade_options(db: Session = Depends(get_db)) -> dict:
    """Return active catalog entities available for a new Trade."""
    return read_trade_options(db)


@app.post("/api/trade-references/resolve", tags=["trades"])
def post_trade_reference_resolution(
    payload: TradeReferenceResolutionInput, db: Session = Depends(get_db)
) -> dict:
    """Resolve existing Trade references, retaining archived entities for history."""
    return _catalog_response(lambda: resolve_trade_references(db, payload))


@app.get("/api/trades", tags=["trades"])
def get_trades(db: Session = Depends(get_db)) -> list[dict]:
    """Return Trade records in their stable journal sequence."""
    return list_trades(db)


@app.get("/api/dashboard/aggregates", tags=["dashboard"])
def get_dashboard_aggregates(
    playbook_id: str | None = None,
    from_date: date | None = None,
    to_date: date | None = None,
    phase: str | None = None,
    status: str | None = None,
    db: Session = Depends(get_db),
) -> dict:
    """Return core aggregates using the workbook's full Dashboard filter set."""
    return _catalog_response(lambda: read_dashboard_aggregates(
        db,
        playbook_id=playbook_id,
        from_date=from_date,
        to_date=to_date,
        phase=None if phase is None else phase.strip().upper(),
        status=None if status is None else status.strip().upper(),
    ))


@app.post("/api/trades", status_code=201, tags=["trades"])
def post_trade(payload: TradeInput, db: Session = Depends(get_db)) -> dict:
    """Create a Trade or an incomplete draft."""
    return _catalog_response(lambda: create_trade(db, payload))


@app.get("/api/trades/{trade_id}", tags=["trades"])
def get_trade(trade_id: str, db: Session = Depends(get_db)) -> dict:
    """Read a persisted Trade and resolve its historical catalog references."""
    return _catalog_response(lambda: read_trade(db, trade_id))


@app.delete("/api/trades/{trade_id}", tags=["trades"])
def delete_trade_record(trade_id: str, db: Session = Depends(get_db)) -> dict:
    """Permanently delete a Trade and its evidence and Concept entries."""
    return _catalog_response(lambda: delete_trade(db, trade_id))


@app.patch("/api/trades/{trade_id}", tags=["trades"])
def patch_trade(
    trade_id: str, payload: TradeInput, db: Session = Depends(get_db)
) -> dict:
    """Update only supplied Trade fields and optionally replace child collections."""
    return _catalog_response(lambda: update_trade(db, trade_id, payload))


@app.get("/api/settings", tags=["settings"])
def get_settings(db: Session = Depends(get_db)) -> dict:
    return read_settings(db)


@app.put("/api/settings", tags=["settings"])
def update_settings(payload: SettingsInput, db: Session = Depends(get_db)) -> dict:
    return write_settings(db, payload)


_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="frontend")
