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

## Open decisions

| ID | Question | Why it matters | Status |
|---|---|---|---|
| Q-001 | Which framework and language should be used? | Affects architecture, testing, maintainability, and UI integration. | Open; UI draft inspected |
| Q-002 | Which visual and interaction elements of the UI draft are approved for production? | The draft contains a useful visual system but also behavior outside workbook scope. | Review findings documented; owner confirmation pending |
| Q-003 | What persistence model is expected (local-only, hosted account, or another model)? | Determines database, auth, backup, and deployment. Workbook does not specify. | Open |
| Q-004 | Is this single-user or does the owner require multiple users/devices? | Affects identity, data isolation, concurrency, and hosting. | Open |
| Q-005 | What is the intended deployment target? | Affects operational design and security controls. | Open |
| Q-006 | Should any Excel data be migrated, or should the app start with a clean journal? | Workbook contains sample/partial rows; no migration workflow is specified. | Open |
| Q-007 | Exact date/time storage and timezone behavior for web clients. | Workbook says session hours use user's logged time zone; app must preserve date-only and local-time semantics. | Needs specification |
| Q-008 | Exact decimal precision and rounding/display rules. | Important for prices, risk, P/L, and parity with spreadsheet formulas. | Needs formula audit |

## Scope-change proposals

Add proposals below before implementing any feature not represented by the workbook. Include user need, impact, risks, and explicit approval.
