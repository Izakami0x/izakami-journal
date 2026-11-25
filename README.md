# Izakami Journal

A trading-playbook research and journaling web application derived from the supplied Excel workbook `Trading_Playbook_Case_Study_Main.xlsx`.

> **Project status:** Documentation and source-specification phase. The repository was empty when access was first confirmed. No application implementation has been audited or approved yet.

## Source of truth

- [AI Context](docs/AI_CONTEXT.md) — mandatory operating context for every AI-assisted session.
- [Product Specification](docs/PRODUCT_SPECIFICATION.md) — workbook-derived functional requirements.
- [Scope and Constraints](docs/SCOPE_AND_CONSTRAINTS.md) — strict feature boundaries and non-goals.
- [Roadmap](docs/ROADMAP.md) — phase gates and completion criteria.
- [Progress Log](docs/PROGRESS.md) — dated, evidence-based project history.
- [Decisions](docs/DECISIONS.md) — decisions and unresolved questions.
- [Workbook Mapping](docs/WORKBOOK_MAPPING.md) — sheet-by-sheet source mapping.
- [Formula Audit](docs/WORKBOOK_FORMULA_AUDIT.md) — first-pass transcription of workbook formulas.

## Source workbook

The Excel workbook is the authoritative product specification for the initial application. The web application must preserve its workflows, domain rules, calculations, validation behavior, and dashboard semantics. Do not silently add features or replace workbook behavior with assumptions.

## Working rules

1. Read `docs/AI_CONTEXT.md` before making project changes.
2. Keep implementation within `docs/SCOPE_AND_CONSTRAINTS.md`.
3. Update `docs/PROGRESS.md`, `docs/ROADMAP.md`, and relevant specifications whenever project state changes.
4. A feature is not complete because code exists. It is complete only after the defined tests pass and evidence is recorded.
5. Preserve source workbook semantics; document ambiguities instead of guessing.
6. Do not overwrite or modify the original source workbook.

## Repository structure

```
docs/       Product, domain, architecture, testing, and progress documentation
design/     User-provided UI draft and approved visual references
src/        Application source (to be established after the implementation audit)
tests/      Automated and manual verification (to be established with the architecture)
```

See [Roadmap](docs/ROADMAP.md) for the controlled delivery sequence.
