# Decisions and Open Questions

This is the decision register. A proposal is not an approved decision until the status is marked **Approved** with owner confirmation.

## Approved

| ID | Decision | Rationale | Date |
|---|---|---|---|
| D-001 | The supplied Excel workbook is the authoritative initial product specification. | Preserves intended workflow and semantics; prevents scope drift. | 2026-11-25 |
| D-002 | The app must implement the complete intended product, not an MVP. | Explicit project-owner direction. | 2026-11-25 |
| D-003 | No user-facing feature beyond workbook scope without explicit approval. | Explicit project-owner scope constraint. | 2026-11-25 |
| D-004 | Documentation and progress tracking are mandatory deliverables. | AI continuity and project governance requirement. | 2026-11-25 |
| D-005 | The repository is `Izakami0x/izakami-journal`; default branch is `main`. | Confirmed through connected GitHub repository metadata. | 2026-11-25 |
| D-006 | `design/WebUI/` is the owner's UI draft reference, not approved production business logic. | Static review found workbook mismatches; retain visual direction while correcting behavior. | 2026-11-25 |
| D-007 | The application runs only on the owner's main computer, with journal data stored locally; no hosted account, LAN access, or automatic cloud synchronization. | Owner explicitly limited runtime access to the main computer and prefers privacy. | 2026-11-25 |
| D-008 | Provide manual export and import so the owner can transfer or restore journal data on another device. Export/import is file-based and owner-initiated; devices do not synchronize automatically. | Owner wants portability across devices without network access or cloud sync. | 2026-11-25 |
| D-009 | Support both import modes: (1) full restore, replacing the destination journal with the selected backup after explicit confirmation; and (2) merge, adding imported records to the destination without blindly duplicating records. | Owner explicitly approved both restore and merge workflows. | 2026-11-25 |
| D-010 | Each journal record has a stable UUID identity; UUID is preserved through export/import and is the primary merge identity. | Owner explicitly selected UUID identity. Prevents mutable trade fields from being used as identity. | 2026-11-25 |
| D-011 | When merge finds the same UUID with different record content, ask the owner to resolve the conflict; never silently choose either version. | Owner explicitly selected ask-on-conflict behavior. | 2026-11-25 |
| D-012 | Merge does not propagate deletions: a record absent from the import file is retained in the destination. | Owner selected keep behavior for deletion handling; absence is not treated as an instruction to delete. | 2026-11-25 |

## Open decisions

| ID | Question | Why it matters | Status |
|---|---|---|---|
| Q-001 | Which framework and language should be used? | Affects architecture, testing, maintainability, and UI integration. | Proposal: React + TypeScript + Vite; Python + FastAPI. Owner approval pending |
| Q-002 | Which visual and interaction elements of the UI draft are approved for production? | The draft contains a useful visual system but also behavior outside workbook scope. | Review findings documented; owner confirmation pending |
| Q-003 | What local database, encryption-at-rest approach, and portable export/import file format should be used? Define exact duplicate/conflict comparison, conflict-resolution UI, and restore safety-backup/recovery behavior. | Local persistence, manual portability, UUID identity, ask-on-conflict, and keep-destination-on-merge-deletion are approved; technical and operational details remain. | Proposal: SQLite; OS disk encryption; password-encrypted versioned .izj backup. Owner approval pending |
| Q-004 | Should the application be accessible only on this computer, or also from other devices on the same trusted home network? | Determines network binding and access controls. | Resolved — main computer only; loopback-only |
| Q-005 | What is the intended deployment target? | Affects operational design and security controls. | Proposal: same-origin local web service on loopback, serving bundled frontend; no desktop wrapper initially. OS/packaging approval pending |
| Q-006 | Should any Excel data be migrated, or should the app start with a clean journal? | Workbook contains sample/partial rows; no migration workflow is specified. | Open — no import of workbook rows assumed |
| Q-007 | Exact date/time storage and timezone behavior for web clients. | Workbook says session hours use user's logged time zone; app must preserve date-only and local-time semantics. | Needs specification |
| Q-008 | Exact decimal precision and rounding/display rules. | Important for prices, risk, P/L, and parity with spreadsheet formulas. | Needs formula audit |

## Scope-change proposals

Add proposals below before implementing any feature not represented by the workbook. Include user need, impact, risks, and explicit approval.


## Proposed technical decisions awaiting owner approval

The following are recommendations only and must not be treated as approved:
- React + TypeScript + Vite frontend; Python + FastAPI backend.
- SQLite local database with SQLAlchemy 2 and Alembic migrations.
- Pure Python Decimal-based domain calculations.
- Versioned .izj portable backup with canonical JSON payload and password-based authenticated encryption.
- OS full-disk encryption as the local database protection baseline; SQLite itself is not encrypted by default.
- An unresolved merge conflict cancels the entire merge; internally inconsistent duplicate UUIDs make an import invalid.
- Same-origin local serving, loopback-only binding, and Host/Origin/CSRF protections.
