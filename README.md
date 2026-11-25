# Izakami Journal

A trading-playbook research and journaling web application derived from the supplied Excel workbook `Trading_Playbook_Case_Study_Main.xlsx`.

> **Project status:** Phases 00–02 are closed. Phase 03 application foundation is complete: the React/TypeScript/Vite shell, FastAPI local service, test configuration, and CI baseline are now present on `sakai-rihito`. This is foundation work only; Settings, journal workflows, calculations, SQLite schema/migrations, packaging, and platform verification remain pending.

## Source of truth

- [AI Context](docs/AI_CONTEXT.md) — mandatory operating context for every AI-assisted session.
- [Product Specification](docs/PRODUCT_SPECIFICATION.md) — workbook-derived functional requirements.
- [Scope and Constraints](docs/SCOPE_AND_CONSTRAINTS.md) — strict feature boundaries and non-goals.
- [Roadmap](docs/ROADMAP.md) — phase gates and completion criteria.
- [Database Schema](docs/DATABASE_SCHEMA.md) — approved physical SQLite schema specification, including archive-only Concept/Playbook lifecycle; implementation remains pending.
- [Progress Log](docs/PROGRESS.md) — dated, evidence-based project history.
- [Decisions](docs/DECISIONS.md) — approved decisions and unresolved questions.
- [Workbook Mapping](docs/WORKBOOK_MAPPING.md) — sheet-by-sheet source mapping.
- [Formula Audit](docs/WORKBOOK_FORMULA_AUDIT.md) — workbook formula transcription and compatibility notes.
- [Calculation Reference Vectors](docs/CALCULATION_REFERENCE_VECTORS.md) — hand-derived expected values for future calculation-engine tests; not yet executed.
- [UI Draft Audit](docs/UI_DRAFT_AUDIT.md) — review of the owner's Edge Ledger prototype, approved visual direction, and required corrections.
- [UI Production Specification](docs/UI_PRODUCTION_SPECIFICATION.md) — normative production UI layout, interaction, accessibility, and implementation requirements.

## Development setup

Requirements: Python 3.12+ and Node.js 22.22.2+ (the frontend test environment is pinned to this minimum).

Backend (from the repository root):

```bash
python -m pip install -e ".[dev]"
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

Frontend (in a second terminal):

```bash
cd frontend
npm ci
npm run dev
```

Open the Vite URL printed by the development server. Requests under `/api` are proxied to the loopback-only FastAPI service.

For a production-style local run, from the repository root:

```bash
cd frontend
npm ci
npm run build
cd ..
python -m pip install -e .
uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

FastAPI serves the compiled `frontend/dist` application and the `/api` routes from the same loopback-only origin. `frontend/package-lock.json` is committed; use `npm ci` for deterministic clean installs.

## Supported operating systems

The approved targets are Arch Linux (primary development/release target), Windows 11 (supported Windows baseline), and Windows 10 compatibility (D-028). Windows 10 reached end of support on 2025-10-14; compatibility does not mean it receives standard Microsoft security updates. The initial distribution is a portable extracted folder with no traditional installer or desktop wrapper (D-029). Archive formats, bundled platform-specific Python runtimes, and manual update behavior are settled by D-030. Application data remains outside the application folder and untouched by application replacement. Platform support is not verified until separate environment tests are recorded.

## Source workbook

The Excel workbook is the authoritative product specification for the initial application. The web application must preserve its workflows, domain rules, calculations, validation behavior, and dashboard semantics. Do not silently add features or replace workbook behavior with assumptions.

## Owner UI draft

The original reference files are preserved in [design/WebUI](design/WebUI/). The owner approved their visual direction subject to the [UI audit](docs/UI_DRAFT_AUDIT.md) and [production UI specification](docs/UI_PRODUCTION_SPECIFICATION.md). Use them as visual/interaction references only. Do not carry over synthetic data, incorrect business logic, unsafe rendering, or in-memory-only persistence.

## Working rules

1. Read `docs/AI_CONTEXT.md` before making project changes.
2. Keep implementation within `docs/SCOPE_AND_CONSTRAINTS.md`.
3. Update `docs/PROGRESS.md`, `docs/ROADMAP.md`, and relevant specifications whenever project state changes.
4. A feature is not complete because code exists. It is complete only after the defined tests pass and evidence is recorded.
5. Preserve source workbook semantics; document ambiguities instead of guessing.
6. Do not overwrite or modify the original source workbook.

See [Roadmap](docs/ROADMAP.md) for the controlled delivery sequence.
