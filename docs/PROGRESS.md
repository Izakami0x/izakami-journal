# Project Progress Log

Every meaningful action must be recorded here. Entries describe observed work and evidence, not intended work.

## 2026-11-25 — Repository access, documentation baseline, and workbook formula audit

### Completed
- Confirmed access to private repository `Izakami0x/izakami-journal`.
- Verified connected GitHub permissions include admin, maintain, push, and pull.
- Verified default branch is `main`.
- Confirmed repository was empty at first successful inspection; no existing source code, tests, or UI assets were available to audit.
- Opened the supplied workbook `Trading_Playbook_Case_Study_Main.xlsx`.
- Confirmed five sheets and dimensions: Guide 40×3; Dashboard 179×13; Playbooks 18×34; Trade Log 1005×82; Settings 66×4.
- Added README and documentation structure, including the mandatory AI operating brief, product specification, scope, roadmap, workbook mapping, calculations, validation, architecture/data model, testing, decisions, changelog, and progress log.
- Created `design/` with `references/`, `screenshots/`, and `assets/` folders for the owner's UI draft and approved assets.
- Performed first-pass formula transcription for Trade Log calculated columns AM–CD.
- Inspected Playbooks formulas for required-rule count, per-playbook metrics, t-stat, and verdict behavior.
- Inspected workbook named ranges and Settings defaults.
- Added `docs/WORKBOOK_FORMULA_AUDIT.md` with observed formula behavior and remaining audit items.
- Re-fetched key GitHub files after writes to confirm the documentation is present on the repository.

### Important formula observations
- In R-only mode, fees/slippage are ignored by the workbook formula.
- In Currency P/L mode, initial risk amount is stop distance × size × configured value/point; gross P/L is price movement × size × multiplier; fees/slippage are subtracted for net P/L.
- The dashboard inclusion filter affects cumulative equity, drawdown, and streak calculations.
- Playbook metrics use date-range inclusion and do not use every dashboard filter.
- The first-pass audit records the exact distinction between invalid rows and warning-only rows.

### Not yet completed
- Detailed Dashboard formula/filter mapping.
- Full data-validation and conditional-formatting audit.
- Inspection of the owner's existing UI draft.
- Architecture approval.
- Application scaffolding or implementation.
- Calculation parity or application tests.

### Evidence
- Repository metadata and contents endpoint confirmed private repository, default branch `main`, and initially empty tree.
- Workbook opened with openpyxl; source file was not modified.
- GitHub fetch confirmed README, AI_CONTEXT, ROADMAP, PROGRESS, and design README are readable after commit.
- No application build or test suite exists yet.
