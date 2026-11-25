# Izakami Journal

A trading-playbook research and journaling web application derived from the supplied Excel workbook `Trading_Playbook_Case_Study_Main.xlsx`.

> **Project status:** Specification and architecture documentation are in progress. Core stack, local-first deployment direction, backup/recovery policy, import/merge rules, Decimal/date-time policy, unbounded Concepts/Playbooks, supported OS targets (Arch Linux, Windows 11, plus Windows 10 compatibility), and portable no-installer distribution and release packaging/update policy (D-029/D-030) are approved. Arch Linux releases use `.tar.gz`; Windows 11 and Windows 10 releases use `.zip`; each platform release includes a bundled platform-specific Python runtime and launch script. Updates are manual and owner-initiated. No production application source code or migrations have been created yet.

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
