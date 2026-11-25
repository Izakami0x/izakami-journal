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
| D-013 | Production stack is React + TypeScript + Vite; Python + FastAPI; SQLite; SQLAlchemy 2 + Alembic; Decimal-based Python domain calculations; pytest, Vitest/Testing Library, and Playwright. | Owner approved the architecture recommendation. | 2026-11-25 |
| D-014 | Local database protection baseline is OS full-disk/device encryption; SQLite itself must not be described as encrypted by default. | Owner approved the recommended local protection approach. | 2026-11-25 |
| D-015 | Portable backups use a versioned .izj format direction with password-based authenticated encryption and integrity validation. | Owner approved encrypted manual export/import; concrete cryptographic implementation remains subject to technical review. | 2026-11-25 |
| D-016 | If any merge conflict remains unresolved, cancel the entire merge; apply no partial changes. | Owner explicitly approved the recommended conflict-cancellation behavior. | 2026-11-25 |
| D-017 | Start with a clean, empty journal; do not automatically migrate existing workbook sample/partial rows. | Owner explicitly selected an empty initial journal. | 2026-11-25 |
| D-018 | Preserve the workbook's exact t-stat calculation and display behavior for compatibility, while replacing overconfident explanatory wording with a cautious description. Present absolute t-stat ≥ 2 as a rule-of-thumb indicator, not proof of a genuine edge; retain the roughly 30-trade guidance as sample-size context, not a guarantee. | Owner approved the recommendation to preserve formula behavior while avoiding claims stronger than the statistic supports. | 2026-11-25 |
| D-019 | Preserve Dashboard excursion diagnostic formulas G23 and J23 exactly, but use neutral labels: “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”. Remove unsupported temporal wording such as “first” or “before reversing”. | Owner approved the recommendation because the formulas measure excursion magnitude, not event order. | 2026-11-25 |
| D-020 | Adopt the complete decimal, input precision, display rounding, fee, size, date, time, and API-boundary policy in `DECIMAL_DATE_TIME_POLICY.md`: exact Decimal preservation and calculations; display-only ROUND_HALF_UP; non-negative fees; Currency-mode size > 0; date-only ISO date strictly after 2000-01-01; separate local wall-clock entry time; decimal JSON strings. | Owner explicitly approved the complete Q-011 policy on 2026-11-25. | 2026-11-25 |
| D-021 | Adopt `IMPORT_EXPORT_CANONICALIZATION.md` as the authoritative trade-record canonicalization policy for Merge: compare all persisted user-authored trade fields by stable IDs; apply the approved Decimal, date/time, optional-value, text, status, and collection normalization; exclude derived/regenerated fields; preserve destination order and append new imports in imported order; collapse equivalent duplicate UUIDs within a file and reject conflicting duplicates before writes. | Owner explicitly approved the complete Q-012 proposal on 2026-11-25. | 2026-11-25 |

## Open decisions

| ID | Question | Why it matters | Status |
|---|---|---|---|
| Q-001 | Which framework and language should be used? | Affects architecture, testing, maintainability, and UI integration. | Resolved — approved stack D-013 |
| Q-002 | Which visual and interaction elements of the UI draft are approved for production? | The draft contains a useful visual system but also behavior outside workbook scope. | Review findings documented; owner confirmation pending |
| Q-003 | What local database, encryption-at-rest approach, and portable export/import file format should be used? Define exact duplicate/conflict comparison, conflict-resolution UI, and restore safety-backup/recovery behavior. | Core technology and protection direction approved; detailed implementation remains. | Partially resolved — SQLite, OS disk encryption baseline, encrypted versioned .izj direction, and trade-record canonicalization (D-021) approved; configuration merge, crypto details, conflict-resolution UI details, and recovery mechanics remain open; see D-013–D-015 and D-021 |
| Q-004 | Should the application be accessible only on this computer, or also from other devices on the same trusted home network? | Determines network binding and access controls. | Resolved — main computer only; loopback-only |
| Q-005 | What is the intended deployment target? | Affects operational design and security controls. | Partially resolved — loopback-only local web service approved; supported OS and packaging undecided |
| Q-006 | Should any Excel data be migrated, or should the app start with a clean journal? | Workbook contains sample/partial rows; no migration workflow is specified. | Resolved — clean, empty journal; no automatic workbook-row migration (D-017) |
| Q-007 | Exact date/time storage and timezone behavior for web clients. | Workbook says session hours use user's logged time zone; app must preserve date-only and local-time semantics. | Resolved by D-020: ISO date-only trade date, separate local wall-clock entry time, no UTC conversion; minute-precision UI. |
| Q-008 | Exact decimal precision and rounding/display rules. | Important for prices, risk, P/L, and parity with spreadsheet formulas. | Resolved by D-020 and the completed source-format audit: lossless Decimal, display-only ROUND_HALF_UP, and all input/output display precision rules are documented in DECIMAL_DATE_TIME_POLICY.md. |
| Q-009 | How should the web app handle the workbook's t-stat display and wording differences? Dashboard J15 returns 0 below 2 trades or at zero variance; Playbooks AG is blank below 3 trades or at zero variance. The Dashboard wording overstates what the threshold establishes. | Avoid silently changing source behavior or overstating evidence. | Resolved by D-018: preserve formula/display behavior; use cautious rule-of-thumb wording |
| Q-010 | How should the web app present the Dashboard's two excursion diagnostics currently labelled as reaching/dipping a threshold “first”? G23 only checks whether a losing trade's MFE is ≥1R; J23 only checks whether a winning trade's MAE is ≥0.5R. Neither formula contains event sequencing, so neither can establish that the excursion happened first. | Avoid presenting excursion magnitude as proof of temporal order. Preserve the workbook's observable numeric formulas unless the owner approves a change; choose wording that accurately describes what is measured. | Resolved by D-019: preserve both formulas and use neutral, non-temporal labels. |
| Q-011 | What decimal precision, rounding, fee, and date/time rules should the application use? | Determines lossless persistence, formula parity, validation, API types, and session classification. | Resolved by D-020: complete policy approved; implementation and regression tests required. |
| Q-012 | What exact canonical field comparison and duplicate-UUID handling should trade-record Merge use? | Prevents false duplicates, silent data loss, and ambiguous imports while preserving UUID identity and order-sensitive journal behavior. | Resolved by D-021: approved trade-record canonicalization and duplicate-UUID policy. Configuration-entity merge semantics remain a separate open item. |
| Q-013 | How should Merge reconcile Settings, Concepts, Playbooks, instrument multipliers, and editable lists? | Prevents accidental configuration overwrite, broken trade references, and ambiguous conflict handling while preserving destination-only configuration. | Proposal in `IMPORT_EXPORT_CONFIGURATION_MERGE.md`; owner approval pending. |

## Scope-change proposals

Add proposals below before implementing any feature not represented by the workbook. Include user need, impact, risks, and explicit approval.


## Approved architecture decisions and remaining details

Approved decisions D-013 through D-017 settle the stack, local encryption baseline, encrypted backup direction, all-or-nothing merge cancellation, and clean initial journal. Do not treat supported operating systems, installer packaging, exact cryptographic parameters/library, configuration merge semantics or restore recovery policy as settled. Trade-record canonicalization and duplicate-UUID handling are now approved by D-021.
