"""Local FastAPI application entry point.

The production frontend is mounted only when a Vite build exists. During
development, Vite proxies /api to this service.
"""
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

app = FastAPI(
    title="Izakami Journal",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    openapi_url=None,
)


@app.get("/api/health", tags=["system"])
def health_check() -> dict[str, str]:
    """Return a minimal process health response; no user data is exposed."""
    return {"status": "ok", "application": "izakami-journal"}


_FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    # Mount last so static assets cannot shadow API routes.
    app.mount("/", StaticFiles(directory=_FRONTEND_DIST, html=True), name="frontend")
