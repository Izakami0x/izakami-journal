# Izakami Journal

A trading-playbook research and journaling web application derived from the supplied Excel workbook `Trading_Playbook_Case_Study_Main.xlsx`.

> **Project status (2026-11-27):** Phases 00–06 are closed; Phase 07 (calculation engine) is in progress on the authorized `phase-07` branch. The pure Decimal single-Trade calculation slice and diagnostics-driven eligibility gate are owner-verified on Windows 10 at `a67c4e665d302a4cf7b1b5913900bfeb62362b9e`; persisted-Trade API calculation orchestration and regression tests are owner-verified locally on Windows 10 at `33ebe7943c62fd707a50a840e21b90817d6672ba` (backend Ruff, focused Trade API tests, and full backend suite passed with one expected POSIX-permission skip). GitHub Actions remains paused. Phase 06 closure is documented in `docs/PHASE_06_EXIT_AUDIT.md`. Phase 05 closure is documented in `docs/PHASE_05_EXIT_AUDIT.md`. The current implementation includes the React/TypeScript/Vite application shell, FastAPI local service, SQLite/SQLAlchemy persistence, Alembic migrations `0001_settings`, `0002_concepts_playbooks`, and `0003_trade_records`, per-user data-directory handling, the Settings API/UI, and source-faithful baseline Concepts/Playbook data. Concept and Playbook create/edit/archive/restore/reorder APIs, active-only read filters, and an initial catalog management UI are implemented with validation and CI coverage. The UI supports separate Concept/Playbook libraries, search, create/edit, reorder, archive/restore, and archived-reference handling. Narrow-viewport and keyboard smoke coverage now passes. A follow-up code review corrected sidebar focus and small utility-text contrast; the expanded contrast regression passed in [CI run 45734611951](https://github.com/Izakami0x/izakami-journal/actions/runs/45734611951). A keyboard skip-to-main-content link is implemented and verified in [CI run 45735509282](https://github.com/Izakami0x/izakami-journal/actions/runs/45735509282). Playbook Concept-selection checkboxes now have an explicit theme-aware keyboard focus indicator, verified in [CI run 45737880070](https://github.com/Izakami0x/izakami-journal/actions/runs/45737880070). The narrow catalog stack now preserves editor-first visual and keyboard focus order, verified in [CI run 45738525956](https://github.com/Izakami0x/izakami-journal/actions/runs/45738525956). Edit actions now move focus into the selected Concept or Playbook editor, verified in [CI run 45739426097](https://github.com/Izakami0x/izakami-journal/actions/runs/45739426097). Primary workspace navigation now moves focus to the new page heading with a visible keyboard focus ring so the destination is immediately identified; verified on the exact branch-head commit `5b4104a026637f2c284bc979ae5a1bb0e7148c44` in [CI run 45741134145](https://github.com/Izakami0x/izakami-journal/actions/runs/45741134145). Canceling Concept/Playbook edits now restores focus to the originating Edit action, verified in [CI run 45743705271](https://github.com/Izakami0x/izakami-journal/actions/runs/45743705271). Playbook reads now batch selected Concept relationships into two SELECT statements for a 151-Playbook catalog, verified in [CI run 45744466441](https://github.com/Izakami0x/izakami-journal/actions/runs/45744466441). A Chromium keyboard-only catalog walkthrough now covers Concept create/search/edit-cancel/archive/restore/reorder and Playbook tab/edit/checkbox/archive/restore paths; verified in [CI run 45745282216](https://github.com/Izakami0x/izakami-journal/actions/runs/45745282216). Twelve rendered catalog screenshots (desktop 1440px full-page; narrow 390px editor and library viewport states; both themes and libraries) are captured as a seven-day CI artifact and were visually reviewed. The numeric-only narrow sidebar was replaced with a labeled bottom navigation, and the main content now scrolls in a reserved viewport above it; verified in [CI run 45748056794](https://github.com/Izakami0x/izakami-journal/actions/runs/45748056794). A targeted source-level accessibility review and accessible-name regression are CI-verified. Manual NVDA testing is optional and is not a Phase 05 gate; basic semantic, labeling, keyboard, focus, and error-feedback practices remain in scope. Active-only Trade selection options and stable-ID historical reference resolution are implemented as API groundwork. The Trade, dynamic Concept-presence, and evidence-link persistence schema is now present in migration 0003; Active-only Trade selection options and stable-ID historical reference resolution (including archived indicators) are now exposed as API groundwork. Trade draft persistence is now supported by forward migration 0004. Owner-run Windows 10 verification passed both targeted Trade schema/migration tests (2 passed), including preservation of pre-existing Trade rows through the 0003→0004 migration, and backend Ruff (`All checks passed`). The tested branch/commit SHA was not included in the supplied output; see `docs/TEST_RESULTS.md`. Trade create/read/update backend API services and routes are implemented and passed the targeted owner-run regression/lint gate, including draft persistence and historical archived-reference responses. After correcting a missing `pytest` import, the owner reran the Trade API test module and all eight tests passed locally. The owner also reran backend Ruff locally and reported `All checks passed`; the targeted API tests and lint now pass locally. The initial Trade journal editor/list UI is authored and connected to the Trade CRUD API. Owner-run Windows frontend verification now passes: focused Trade Journal/App tests 9/9, ESLint, TypeScript type-check, full frontend suite 28/28, and Vite production build. The first focused attempt's single failure was an overly strict fetch-mock argument assertion; the test-only correction was rerun successfully. This is local evidence, not CI; exact tested branch/commit and Node version were not included in the supplied output. Owner manual desktop checks now pass for editor opening, Tab navigation, Cancel/focus restoration, incomplete-draft saving, and visible validation-error retention. Mobile/narrow-screen compatibility is out of scope by owner direction. Owner has confirmed the Journal is readable and functional in both dark and light themes. Statistical eligibility and persisted-Trade P/L calculation orchestration are implemented; the orchestration slice has owner-reported local verification. Excursion/target domain functions and tests are owner-verified locally on Windows 10 at exact `e0d366fc9a2223649f73b6b9b0f3108956cbce10` (backend Ruff, focused calculation tests, and full backend suite passed with one expected POSIX-permission skip). The pure Decimal P/L, eligibility orchestration, excursion, capture, and MFE-based target calculation layers are authored; persisted-Trade P/L orchestration has owner-reported local verification, while the new excursion/target tests await owner execution. Playbook adherence and D-033 runtime behavior are owner-verified locally at `82f2c1f70efa884fa379e528b96142686c39b9f2`; ordered equity/drawdown/streak calculation and its regression tests are owner-verified locally on Windows 10 at `0dfe26cc1c78be3d5585e3761edc2ffa67cbf1c6` (backend Ruff, focused calculation tests, and full backend suite passed with one expected POSIX-permission skip). The pure core aggregate calculator and its regression tests are owner-verified locally on Windows 10 at `bd5bedbf7b19d96d00664a21b599ffcab6643731` (owner reports all requested tests passed; one expected POSIX-permission skip). The core persisted-Trade aggregate endpoint (`GET /api/dashboard/aggregates`) is owner-verified locally on Windows 10 at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0` (backend Ruff, focused Trade API tests, and full backend suite passed with one expected POSIX-permission skip). The per-entity Dashboard breakdown API is owner-verified locally on Windows 10 at exact `phase-07` HEAD `28a42353ba81928b32b0d1f70ee4276759c83de1` (full backend suite: 170 passed, 1 expected POSIX-permission skip); backend Ruff was not reported for this checkpoint. The core Dashboard profitability/statistics API fields (average win/loss, payoff ratio, currency expectancy, filtered largest win/loss, sample R deviation, signed Dashboard t-stat, and MinSample status) are owner-verified by the full backend suite at exact `phase-07` HEAD `56fd1cdc05bf052617cb3eb886dbc0a5912672a5` (181 passed, 1 expected POSIX-permission skip). Backend Ruff was not reported for this checkpoint. The Phase 07 vector-to-test audit added direct regressions for the original row-by-row equity fixture, all eight local session boundaries, and the negative-mean signed t-stat/verdict; the complete backend suite is owner-verified on Windows 10 at exact `phase-07` HEAD `ef04f1729134482c4137926f4c796411c039a5aa` (184 passed, 1 expected POSIX-permission skip). Ruff was not reported for this checkpoint. The preliminary Phase 07 exit audit is recorded in `docs/PHASE_07_EXIT_AUDIT.md`; Phase 07 remains in progress after owner-run Windows 10 verification of the dynamic MFE-derived target ladder at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf` (full backend suite: 190 passed, 1 expected POSIX-permission skip; Ruff passed). The tested working tree included only an import-order correction in `backend/app/calculations.py`; see `docs/TEST_RESULTS.md` for the exact evidence and qualification. Dashboard rendering, backup/import/export, and release packaging remain outstanding. Owner-run local Windows 10 frontend verification on branch-head commit `7b3da5fa302130e6702c1b87035d3ce7fe1b4dd5` now passes: 20 Vitest tests, ESLint, TypeScript type-check, and Vite production build. This is local evidence, not CI; GitHub Actions remains paused.

## Source of truth

- [AI Context](docs/AI_CONTEXT.md) — mandatory operating context for every AI-assisted session.
- [Product Specification](docs/PRODUCT_SPECIFICATION.md) — workbook-derived functional requirements.
- [Scope and Constraints](docs/SCOPE_AND_CONSTRAINTS.md) — strict feature boundaries and non-goals.
- [Roadmap](docs/ROADMAP.md) — phase gates and completion criteria.
- [Database Schema](docs/DATABASE_SCHEMA.md) — approved relational SQLite schema; Settings, Concepts/Playbooks, and the Trade persistence schema are implemented; Trade persistence APIs and the initial Journal UI are implemented; statistical eligibility and later domain areas remain pending.
- [Progress Log](docs/PROGRESS.md) — dated, evidence-based project history.
- [Test Results](docs/TEST_RESULTS.md) — test commands, verified outcomes, and known gaps.
- [Decisions](docs/DECISIONS.md) — approved decisions and unresolved questions.
- [Workbook Mapping](docs/WORKBOOK_MAPPING.md) — sheet-by-sheet source mapping.
- [Formula Audit](docs/WORKBOOK_FORMULA_AUDIT.md) — workbook formula transcription and compatibility notes.
- [Calculation Reference Vectors](docs/CALCULATION_REFERENCE_VECTORS.md) — hand-derived expected values and the Phase 07 source-to-test traceability index; the latest direct audit tests are owner-verified locally; see `docs/TEST_RESULTS.md`.
- [UI Draft Audit](docs/UI_DRAFT_AUDIT.md) — review of the owner's Edge Ledger prototype, approved visual direction, and required corrections.
- [UI Production Specification](docs/UI_PRODUCTION_SPECIFICATION.md) — normative production UI layout, interaction, accessibility, and implementation requirements.
- [API Contracts](docs/API_CONTRACTS.md) — implemented local Settings, Concept/Playbook catalog, archive semantics, and Trade CRUD/reference API behavior.
- [Trade Reference Acceptance Matrix](docs/TRADE_REFERENCE_ACCEPTANCE_MATRIX.md) — separates implemented API behavior from pending Trade workflow and calculation acceptance, including the owner-approved archived-Concept/new-Trade adherence rule.
- [Unbounded Catalog Audit](docs/UNBOUNDED_CATALOG_AUDIT.md) — evidence-based D-025 implementation review and Phase 05/06/07/08 boundaries.
- [Phase 05 Exit Audit](docs/PHASE_05_EXIT_AUDIT.md) — formal evidence review and closure decision for the Concepts/Playbooks catalog and reference foundation.
- [Phase 06 Exit Audit](docs/PHASE_06_EXIT_AUDIT.md) — formal evidence review and closure decision for Trade persistence, CRUD/UI, and workbook-derived diagnostics.
- [Phase 07 Exit Audit](docs/PHASE_07_EXIT_AUDIT.md) — working requirement-by-requirement audit of calculation/API parity, verification evidence, and remaining Phase 07 gates.

## Development setup

Requirements: Python 3.12+ and Node.js 22.22.2+ (the frontend CI environment is pinned to Node.js 22.22.2).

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

FastAPI serves the compiled `frontend/dist` application and the `/api` routes from the same loopback-only origin. `frontend/package-lock.json` is committed; use `npm ci` for deterministic clean installs. The backend development dependencies and frontend checks are exercised by GitHub Actions; see [Test Results](docs/TEST_RESULTS.md).

## Supported operating systems

**Windows 10 is the primary development and release target.** Windows 11 and Arch Linux remain secondary targets for now (D-028). Windows 10 reached end of support on 2025-10-14; compatibility does not mean it receives standard Microsoft security updates.

The approved distribution is a portable extracted folder with no traditional installer or desktop wrapper (D-029). Archive formats, bundled platform-specific Python runtimes, and manual update behavior are settled by D-030: Windows 10/11 `.zip`; secondary Arch Linux `.tar.gz`; manual owner-initiated updates into a new folder. Application data remains outside the application folder.

**Current verification boundary:** CI has passed on Ubuntu 24.04, an Arch Linux userspace container, and a Windows Server 2022 runner. The Arch job is not a native Arch desktop test; Windows Server 2022 is not Windows 11 or Windows 10. Native Windows 10 development validation has been completed by the owner (backend/frontend checks and loopback FastAPI smoke test), but Windows 10 data-directory/ACL and packaged-runtime checks remain open. Native Windows 10 packaged-runtime verification remains pending. Windows 11 and Arch Linux are secondary targets and have not had native desktop/runtime verification. Packaged archives and launchers have not yet been built or tested. See [Test Results](docs/TEST_RESULTS.md) and the [Release Packaging Plan](docs/RELEASE_PACKAGING_PLAN.md).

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
7. **Branch discipline (current owner instruction, 2026-11-27):** Phase 06 was completed on `phase-06` and explicitly integrated into `main` through PR #9. The owner then explicitly authorized `phase-07`, created from the merged `main` commit `ce1cc43ed869757d1f3ceef4b582b021d7629a39`. Use `phase-07` as the sole development branch for all Phase 07 work. Do not modify `main`, `phase-06`, or any other branch during Phase 07. Do not merge, rebase, force-push, or rewrite branch history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change. This current authorization supersedes the earlier Phase 06-only branch restriction; it does not authorize work on other branches.

## Manual testing

Repository-managed manual test scripts live under `scripts/manual/`. Add or update a runnable script for each repeatable manual-test area; use Windows PowerShell-compatible `.ps1` scripts for the primary Windows 10 environment. Scripts should assert expected status codes and response content, print clear PASS/FAIL results, return a non-zero exit code on failure, and state whether they mutate data. Record actual manual-test evidence and limitations in [Test Results](docs/TEST_RESULTS.md); never mark a script or scenario passed until it has actually been run.

Run the Trade reference API checks with `.\scripts\manual\test_trade_reference_api.ps1` while the local backend is running. The archive lifecycle script, `.\scripts\manual\test_trade_reference_archive_lifecycle.ps1`, starts its own FastAPI process against a temporary SQLite data directory, exercises archive/restore behavior, then stops the process and deletes the temporary directory; it does not use the owner's live journal database. It requires the repository Python dependencies to be installed and an available `python` command.

See [Test Strategy](docs/TEST_STRATEGY.md) for the manual-test script convention and [Roadmap](docs/ROADMAP.md) for the controlled delivery sequence.


## Catalog read benchmark

A diagnostic benchmark is available for the Concept and Playbook read paths. From the repository root:

```powershell
python scripts/benchmarks/benchmark_catalog_reads.py
```

It creates and deletes temporary SQLite databases, measures four synthetic catalog sizes, and reports median/p95 read times and SELECT counts. It does not open or modify the configured/live journal database. Use `--repeats 30` for additional measured repetitions. There is no approved latency threshold; review the output rather than treating elapsed time as a pass/fail result. See [Test Strategy](docs/TEST_STRATEGY.md) and [Test Results](docs/TEST_RESULTS.md).


## Current verification policy (owner-approved 2026-11-26)

GitHub Actions CI is paused by owner direction. Do not trigger CI, treat a CI-only gate as a blocker, or change workflow files to work around the billing issue unless the owner explicitly revises this policy. Prefer repeatable local automated checks on the owner's primary Windows 10 machine; use documented manual checks where automation is impractical. Keep local automated, owner-run manual, historical CI, and not-run evidence clearly separate. A local pass does not prove hosted-runner behavior or cross-platform compatibility. Never describe local verification as CI. Continue to record the exact environment, command/scenario, result, and tested commit when supplied. The owner may resume CI explicitly later.


## Phase 06 diagnostic boundary

The owner approved a Phase 06/07 split: Phase 06 implements workbook-derived record diagnostics (all-statistics exclusions, warning-only conditions, and analysis-specific omissions) while preserving incomplete drafts; Phase 07 consumes those classifications for statistical inclusion and calculations. The diagnostic API/UI implementation is authored on `phase-06`. Owner reports the backend and frontend diagnostic verification gates passed. The exact workbook MAE/MFE comparison formulas have since been verified from `Trade Log!AN6` and implemented as warning diagnostics; follow-up backend verification has since been reported passed by the owner. See `docs/VALIDATION_RULES.md`, `docs/API_CONTRACTS.md`, and `docs/ROADMAP.md`.


The first owner-run diagnostic regression run found one test-fixture mismatch (13/14 passed): the equality test compared Entry `1.10000123456` with Stop `1.10`, which are unequal. The test now supplies Entry and Stop as `1.10`; production validation was unchanged. The corrected test rerun subsequently passed; see `docs/TEST_RESULTS.md`. See `docs/TEST_RESULTS.md`.


The owner-run backend Ruff check for the diagnostic slice identified two style issues in `backend/app/trades.py`: import formatting and one overlong diagnostic message line. Both were corrected without changing behavior. The corrected Ruff and diagnostic API reruns subsequently passed; see `docs/TEST_RESULTS.md`.


## Phase 06 diagnostic verification update — 2026-11-27

The owner reports that the corrected backend diagnostic checks passed (Trade API regression module and backend Ruff) and that all requested frontend diagnostic checks passed (focused TradePage/App tests, lint, typecheck, full test suite, and production build). These are owner-reported local results, not GitHub Actions CI; exact transcripts, environment versions, and tested HEAD SHA were not supplied. The source-workbook MAE/MFE comparisons are now verified and implementation is authored. Backend verification for this follow-up was subsequently reported passed; see the later verification entries. Phase 06 remains open pending final exit reconciliation.


## MAE/MFE source formula verified — 2026-11-27

The owner reattached the source workbook and the exact Trade Log `AN` formulas for MAE/MFE inconsistency are now transcribed in `docs/WORKBOOK_FORMULA_AUDIT.md`. The Phase 06 API warning implementation and boundary regression tests are authored on `phase-06`; owner-run verification for this follow-up has since been reported passed by the owner. The workbook was inspected read-only and not modified.


## Phase 06 backend verification follow-up — 2026-11-27

The owner reports that all requested backend checks passed after the source-verified MAE/MFE warning implementation: `python -m ruff check backend`, `python -m pytest backend/tests/test_trades_api.py -v`, and the full `python -m pytest backend/tests -v` suite. This is owner-reported local verification, not GitHub Actions CI. The owner did not provide full transcripts, test counts, runtime versions, branch/working-tree state, or the exact tested HEAD SHA; none are inferred. This supersedes the earlier pending-verification notes for the MAE/MFE follow-up. Phase 06 still requires a final requirement-by-requirement exit audit; Phase 07 has not started. GitHub Actions remains paused and was not triggered.

## Missing-core-field exclusion regression follow-up — 2026-11-27

Added a parameterized Trade API regression for each of the seven workbook-required core fields (date, symbol, direction, Playbook, Entry, initial stop, Exit). Each case saves an otherwise complete Trade with exactly one of those fields absent and asserts that exactly the corresponding `missing_required_*` diagnostic appears. A complete-core-field control case asserts that no missing-required-field exclusion appears. The owner subsequently reported that backend Ruff, the focused Trade API module, and the full backend suite all passed after adding these cases. The full suite had one expected Windows skip: `backend/tests/test_database_paths.py:72`, because POSIX permission semantics do not apply on Windows. Exact test counts, runtime versions, branch/working-tree state, and tested HEAD SHA were not supplied. This is local owner-run evidence, not CI. Phase 06 remains open for the final exclusion-coverage and exit audit. GitHub Actions remains paused and was not triggered.



## Phase 06 seven-field regression verification — 2026-11-27

The owner reports backend Ruff, the focused Trade API regression module, and the full backend suite all passed after adding the seven missing-core-field regression cases. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` because it checks POSIX-only permission semantics. This is owner-reported local verification, not CI; exact counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied. The seven-field regression execution gate is reported passed. A direct classifier regression for unresolved versus resolved Playbook references has now been authored; owner-run verification remains pending. Phase 06 remains open pending that test gate and its formal exit audit. GitHub Actions remains paused and was not triggered.


## Phase 06 verification update — 2026-11-27

The owner reports that backend Ruff, the focused Trade API regression module, and the full backend suite passed after the defensive unresolved/resolved Playbook classifier test was added. The full backend suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is owner-reported local verification, not GitHub Actions CI; exact pass counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied. The Phase 06 diagnostic exclusion-coverage checklist is closed. The full Phase 06 exit audit remains open; Phase 07 has not started. GitHub Actions remains paused and was not triggered.



## Phase 07 diagnostic eligibility update — 2026-11-27

The calculation domain now gates single-Trade calculations using the Phase 06 `diagnostics.exclusions` list. Warning-only conditions and analysis-specific omissions do not exclude a Trade from general statistics. Currency gross P/L uses the source-equivalent direct product to avoid an unnecessary repeating division. Regression tests are authored; owner-run Windows 10 verification is pending. No API/ORM or Dashboard integration is claimed.


### Phase 07 verification — 2026-11-27

The owner reports backend Ruff, the focused calculation test module, and the full backend test suite passed on Windows 10 at `a67c4e665d302a4cf7b1b5913900bfeb62362b9e`. The full suite had one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. These are owner-reported local results, not CI. GitHub Actions remains paused and was not triggered. Exact pass counts and runtime versions were not supplied.



## Phase 07 excursion and target metrics authored — 2026-11-27

Added pure Decimal domain functions in `backend/app/calculations.py`:

- `calculate_excursions` calculates direction-aware MAE and MFE in R from the initial stop risk basis, floors adverse/favorable distances at zero, preserves missing excursion inputs as unavailable, and calculates capture only when realized R and MFE are both positive.
- `calculate_target_test` evaluates recorded non-negative MFE values only, counts a target as reached at the inclusive `MFE >= target` boundary, and returns eligible/reached counts, reach probability, and the workbook's optimistic target expectancy formula.
- The target estimate is not a realized-execution backtest and does not establish whether a target occurred before a stop or exit.
- Added literal regressions for V-EX-01, V-EX-02, and V-EX-03 plus missing/zero/negative excursion boundaries and empty target populations.

The new functions remain pure domain logic. They are not yet wired into Trade API serialization, aggregate analytics, or Dashboard presentation. The new tests are authored but have **not** been run by the owner; no Ruff or pytest pass is claimed for this commit. GitHub Actions remains paused and was not triggered. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## Phase 07 excursion and target-test verification — 2026-11-27

The owner reports backend Ruff, focused calculation tests, and the full backend suite passed on Windows 10 at exact `phase-07` HEAD `e0d366fc9a2223649f73b6b9b0f3108956cbce10`. One expected skip remains at `backend/tests/test_database_paths.py:72` because it checks POSIX-only permission semantics. This is local owner-reported evidence, not CI; GitHub Actions remains paused. Excursion/capture and MFE-based target-test domain functions are verified, but API integration, Playbook adherence/D-033, aggregates, and Dashboard analytics remain outstanding. This supersedes earlier README statements that the excursion/target tests were awaiting owner execution.


## Phase 07 Concept archive interval timestamp — 2026-11-27

Added nullable `concept.archived_at` through Alembic migration `0005_concept_archive_timestamp`. It records the UTC ISO timestamp when a Concept enters its current archived interval; repeated archive requests preserve the original timestamp, and restoring an archived Concept clears it. Existing archived Concepts are assigned the migration timestamp as a conservative boundary: existing Trades remain historical, while Trades created after migration are within the known archived interval. Existing active Concepts retain `archived_at = NULL`. Concept API reads and archive/restore responses expose the field. This is timestamp infrastructure for D-033; the adherence calculation and historical/new-Trade interval classification remain pending implementation and owner verification. No CI was triggered; continue only on `phase-07`.


## Phase 07 Concept archive timestamp — owner verification — 2026-11-27

The owner reports that all requested tests passed locally on Windows 10 PowerShell at exact `phase-07` HEAD `a98b8029f10a435cff16fd6d417273782f2313fd`. The full backend suite passed with one expected skip: `backend/tests/test_database_paths.py:72` — `POSIX permission semantics only`. The skip is platform-specific and expected on Windows; it is not a failure. This verifies the authored Concept archive timestamp lifecycle and migration-boundary regression tests as part of the reported test run. Exact pass counts and Python/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Backend Ruff was not explicitly reported in this verification message and is not marked passed here. Playbook adherence/D-033 runtime behavior remains outstanding.


## Phase 07 Playbook adherence and D-033 implementation — 2026-11-27

Authored the pure Decimal Playbook adherence evaluator and Trade API serialization for workbook REQUIRED, ANY_OF, TAG, VETO, extra-concept, mistake-tag, and plan-followed behavior. D-033 is applied per Trade using `Trade.created_at` against each selected Concept's `archived_at` timestamp: historical Trades created before the archive boundary retain the rule; Trades created at/after the boundary omit that archived Concept from the active rule set. Restoring a Concept clears the timestamp, so current-configuration recalculation includes the relationship again. The API now exposes `adherence` with rules required/met, nullable rule adherence, veto count, extra-concept count, and plan-followed state. **Status:** implementation and regression tests authored on `phase-07`; owner execution is pending. The latest implementation is not verified by Ruff or pytest yet. GitHub Actions remains paused and was not triggered. See `docs/CALCULATIONS_AND_FORMULAS.md`, `docs/CALCULATION_REFERENCE_VECTORS.md`, and `docs/API_CONTRACTS.md`.


## Phase 07 Playbook adherence and D-033 — owner verification — 2026-11-27

The owner reports that backend Ruff, focused calculation tests, focused Trade API tests, and the full backend test suite passed locally on Windows 10 PowerShell at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. The full suite had one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is expected on Windows and is not a failure. The reported checks verify the Playbook adherence evaluator, Trade adherence serialization, and D-033 archive-interval/restore behavior covered by the regression tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. REF-08 and REF-09 / D-033 runtime acceptance are locally verified; Phase 07 remains in progress because ordered aggregates, broader performance metrics, and other remaining Phase 07 gates are outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 ordered equity/drawdown/streak — owner verification — 2026-11-27

The owner reports that the requested Windows 10 PowerShell verification passed at exact `phase-07` HEAD `0dfe26cc1c78be3d5585e3761edc2ffa67cbf1c6`: `python -m ruff check backend`, `python -m pytest backend/tests/test_calculations.py -v`, and `python -m pytest backend/tests -v`. The full backend suite reported one expected skip at `backend/tests/test_database_paths.py:72` because that test covers POSIX-only permission semantics; this is expected on Windows and is not a failure. This verifies the ordered equity, running peak, drawdown/drawdown percentage, filtered-row carry-forward, and signed win/loss/break-even streak behavior covered by V-EQ-01/V-EQ-02 and the added input-validation tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Phase 07 remains in progress; broader aggregate metrics, Dashboard analytics/rendering, backup/import/export, and release packaging remain outstanding.


## Phase 07 core aggregate calculation — owner verification — 2026-11-27

Owner-reported local Windows 10 PowerShell verification at exact `phase-07` HEAD `bd5bedbf7b19d96d00664a21b599ffcab6643731`: the owner reports all requested tests passed. The full backend suite reported one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This platform-specific skip is expected on Windows and is not a failure. The supplied message did not include individual command transcripts, pass counts, or runtime versions, so those details are not inferred. This is local owner-reported evidence, not GitHub Actions CI; CI remains paused and was not triggered.

The pure Decimal aggregate calculator and its authored regression tests are locally verified. No Trade API aggregate integration or Dashboard rendering is implied. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 persisted Trade aggregate API — authored 2026-11-27

The backend now exposes `GET /api/dashboard/aggregates`. It applies the workbook's combined Dashboard filter population (inclusive From/To dates plus optional Playbook, Phase, and Status filters), then excludes Trades with Phase 06 statistical-eligibility exclusions. Eligible calculations are aggregated in stable Trade sequence order using the verified pure Decimal aggregate calculator. The endpoint exposes the current core aggregate metric set only; it does not implement the workbook's other metric families, exception-population tables, per-entity breakdowns, or Dashboard UI. A follow-up risk/reward and target-test API extension is now authored on `phase-07`; owner-run verification is pending. Regression tests and implementation are owner-verified locally on Windows 10 at exact HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`; backend Ruff, focused Trade API tests, and the full backend suite passed with one expected POSIX-permission skip. GitHub Actions remains paused.


## Phase 07 persisted Trade aggregate API — owner verification — 2026-11-27

The owner reports that the Windows 10 PowerShell verification passed at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS, with one expected skip.

Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is platform-specific and expected on Windows; it is not a failure. The run verifies the persisted `GET /api/dashboard/aggregates` service/route and its API regressions, including combined filters, statistical eligibility, persisted sequence order, and aggregate outputs. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered.

The core persisted aggregate API verification gate is now closed. Phase 07 remains in progress: remaining workbook Dashboard metric families, date-range-only comparison populations, per-entity breakdowns, and related acceptance work remain outstanding; Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 Dashboard risk/reward and target-test API — authored 2026-11-27

The existing `GET /api/dashboard/aggregates` response now also includes workbook-derived risk/reward diagnostics (realized reward/risk, winner/loser MAE and MFE averages, winner capture, the two neutral excursion-threshold ratios, and excursion logging coverage) plus the five workbook-default MFE target tests (1R, 1.5R, 2R, 3R, 4R). These use the same fully filtered, statistically eligible population as the core aggregate metrics. Target expectancy remains an optimistic upper-bound estimate and does not establish target-before-stop ordering. Implementation and regression tests are authored; owner-run verification is pending. Dashboard rendering remains Phase 08.


## Phase 07 verification update — 2026-11-27

The owner reports the full backend suite passed locally on Windows 10 PowerShell at exact authorized branch HEAD `8139f8910213358dbb12afb3ae4a9fdb83b2a326`: **159 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This closes the owner-run pytest verification gate for the Dashboard risk/reward and target-test API extension together with the full backend regression suite. This is local owner-run evidence, not GitHub Actions CI; CI remains paused and was not triggered. A Ruff result was not included in this verification report and is not claimed here. Remaining Phase 07 Dashboard metric families and comparison populations remain outstanding; Dashboard rendering remains Phase 08.


## Phase 07 execution and behaviour API — authored 2026-11-27

The existing `GET /api/dashboard/aggregates` response now has an authored `metrics.execution_behavior` extension mapped to workbook Dashboard rows 36–68. It includes adherence/plan-followed/day-win KPIs, ordered streaks, filtered calendar-day and Monday-week activity, configured daily/weekly over-limit counts, evidence/veto/phase/mistake counts, plan-followed comparison, four adherence bands, and performance rows for configured mistake tags. These calculations use the same combined Dashboard filters and all-statistics eligibility population as the core aggregates. The source workbook's Settings tag list and daily/weekly limits are read dynamically. Implementation and regression tests are owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e` (161 passed, 1 expected POSIX-only skip). A clean post-fix Ruff result was not supplied and is not claimed. The date-range-only comparison tables and per-entity breakdowns remain outstanding; Dashboard rendering remains Phase 08.


## Phase 07 Dashboard execution and behaviour API — owner verification — 2026-11-27

The owner reports that the full backend pytest suite passed on Windows 10 PowerShell at exact `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows. This verifies the authored Dashboard execution/behaviour API extension as part of the full backend suite. The owner previously reported one Ruff import-order finding and was instructed to run Ruff's auto-fix followed by a clean Ruff check; a clean post-fix Ruff result was not included in the supplied verification, so Ruff is not marked passed for this checkpoint. This is owner-run local pytest evidence, not CI; GitHub Actions remains paused and was not triggered. Date-range-only comparison populations, per-entity breakdowns, and Dashboard rendering remain outstanding.


## Phase 07 execution/behaviour verification correction — 2026-11-27

The owner subsequently supplied the clean post-fix Windows 10 PowerShell result at exact tested code HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: `python -m ruff check backend` — **All checks passed!**; `python -m pytest backend/tests -v` — **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). This supersedes earlier statements that clean Ruff evidence was unavailable. The only local `backend/app/trades.py` diff was the Ruff import-order correction; the remote branch already contained that exact ordering. The owner discarded the duplicate local diff and pulled the documentation updates with `--ff-only`, confirming a clean local working tree at documentation branch HEAD `f8f13161d785aba9cd9e01d9de4d0bfe563abdca`. Test evidence remains tied to code HEAD `4acd65c3...`, not later code changes. A stale editable-install `.pth` warning referenced a missing legacy source path and did not block either check. These are owner-run Windows 10 results, not CI; GitHub Actions remains paused and was not triggered. Date-range-only comparison populations and per-entity breakdowns remain outstanding; Dashboard rendering remains Phase 08.


## Phase 07 date-range-only Dashboard comparison populations — authored 2026-11-27

Implemented the workbook's three intentional filter exceptions in `GET /api/dashboard/aggregates` under `metrics.date_range_comparisons`:

- `playbooks`: one row for every configured Playbook, in display order, including archived historical Playbooks and zero-trade Playbooks. Rows are grouped by immutable Playbook ID; each includes name/archive state, trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, t-statistic, and workbook verdict.
- `phases`: fixed Backtest and Forward-test rows.
- `statuses`: fixed Taken and Missed rows; stored blank status is normalized to Taken.

The comparison input is filtered by the inclusive From/To dates only and then by Phase 06 `all_statistics` eligibility. The selected Playbook, Phase, and Status filters do not affect these three tables. Missing Phase is warning-only: it remains in Playbook and Status comparisons but naturally matches neither Phase row. Missing adherence is omitted from the adherence average, not treated as zero. Empty groups return zero trades and null numeric metrics; Playbooks return the workbook's `No trades yet` verdict.

The Playbook verdict preserves the Playbooks-sheet logic: fewer than `SettingsProfile.min_trades_playbook` trades is `Too early (n/min trades)`; otherwise positive average R plus profit factor greater than 1 (or the workbook's nonnumeric special state) is positive edge, with t-stat >= 2 marked significant. The t-stat uses sample variance and remains unavailable for fewer than three trades or zero variance. Phase/Status rows use `SettingsProfile.min_trades_breakdown` for the `low sample` flag. Decimal values are serialized as fixed-point strings; undefined values are null. All configured Playbooks are included dynamically, consistent with D-025; archived Playbooks remain available for historical calculations under D-026.

The pure calculator and API regressions are authored. **Owner-run Ruff and pytest verification is pending**; GitHub Actions remains paused and was not triggered. This slice does not implement the remaining instrument, direction, concept, session, weekday, or entry-hour breakdowns. Dashboard rendering remains Phase 08.


## Latest Phase 07 verification note — 2026-11-27

The owner's latest Windows 10 run of `backend/tests/test_trades_api.py` reported **35 passed, 1 failed**. The single failure was an outdated exact-dictionary assertion in `test_dashboard_aggregates_include_only_eligible_trades_in_journal_order`: the test did not account for the newly added `metrics.date_range_comparisons` response field. The three dedicated date-range comparison API tests passed in that run. The assertion has been updated to remove and minimally validate that independent field before checking the legacy core-metrics payload. This correction is authored but **not yet owner-verified**; do not treat the date-range comparison slice as verified until Ruff, focused tests, and the full backend suite pass at a supplied exact HEAD. GitHub Actions remains paused.


## 2026-11-27 — Ruff import-order correction

The owner supplied `python -m ruff check backend` output showing one `I001` import-order error in `backend/app/trades.py`; Ruff identified it as fixable. The import block has been reordered in the latest `phase-07` commit. **The correction is authored but not yet verified by a clean Ruff run.** The editable-install `.pth` warning is unrelated and did not prevent Ruff from reporting the lint result. Do not mark lint or the date-range comparison slice verified until the owner reruns Ruff and the required focused/full pytest commands on the latest exact HEAD.


## Phase 07 date-range-only Dashboard comparison verification — 2026-11-27

Owner-run Windows 10 PowerShell verification was completed against local code based on exact authorized branch HEAD `74086cfca32a4451ed6e8b6ea57b55c6ab16c65f`. The owner reports that the requested Ruff, focused calculation tests, focused Trade API tests, and full backend test suite all passed. The supplied full-suite summary is **167 passed, 1 skipped, 0 failed** (11.76 seconds). The single expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only, expected on Windows. The supplied `git status --short --branch` showed only the Ruff-generated import-order change in `backend/app/trades.py`; therefore the test evidence applies to the working tree based on that HEAD with this source-only import correction, not to the pristine commit alone. The correction changes import ordering only and has no runtime behavior impact.

This closes the owner-verification gate for the date-range-only Playbook/Phase/Status comparison populations and their corrected API assertion. Ruff and pytest evidence is owner-run local Windows 10 evidence, not CI. GitHub Actions remains paused and was not triggered. The comparison slice is verified; remaining Phase 07 per-entity breakdowns (instrument, direction, concept, session, weekday, and entry hour) remain outstanding. Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Latest Phase 07 implementation — per-entity breakdowns authored

The backend now includes an authored metrics.per_entity_breakdowns extension to GET /api/dashboard/aggregates for instruments, direction, Concept contribution, sessions, weekdays, and entry hours. The calculation/API regression tests are authored but have **not yet been run by the owner**. Do not treat this slice as verified until Windows 10 Ruff, focused calculation/API tests, and the full backend suite pass at an exact reported HEAD. GitHub Actions remains paused and was not triggered. Dashboard rendering remains Phase 08.


## 2026-11-27 — Phase 07 Dashboard profitability/statistics partial verification

The owner supplied Windows 10 / Python 3.15.2 output: focused calculation tests passed (**96 passed**); focused Trade API tests reported **37 passed, 1 failed**. The single API failure was only an exact string expectation mismatch in the largest-win/largest-loss regression: fixed-point Decimal serialization returned `"120.0"` where the test expected `"120"` (and the corresponding negative value retains `".0"`). The filtered population and numeric extrema were correct. The regression expectations have been corrected to `"120.0"` and `"-80.0"`; production calculation and serialization code were not changed. The test-only correction is committed on `phase-07` as `19f8e74c5a26b2185b91c962ccb488eec8fcb6a7`.

The focused API test must be rerun after this correction. Ruff and the full backend suite remain unreported for this checkpoint. The supplied test output did not include the exact local HEAD, so do not attribute its results to a specific commit. The editable-install `.pth` warning referenced a missing legacy source path and did not prevent the displayed tests from running. GitHub Actions remains paused and was not triggered.


## Phase 07 core Dashboard profitability/statistics — owner verification — 2026-11-27

**Branch:** `phase-07`  
**Exact tested HEAD:** `56fd1cdc05bf052617cb3eb886dbc0a5912672a5`  
**Environment:** Windows 10, PowerShell; Python 3.15.2; pytest 8.3.5.  
**Remote confirmation:** GitHub comparison reports this exact commit is identical to the current `phase-07` branch head (0 ahead / 0 behind).

Owner-supplied results:

- `python -m pytest backend/tests/test_calculations.py -v`: **96 passed, 0 failed**.
- `python -m pytest backend/tests/test_trades_api.py -v`: the earlier focused run had **37 passed, 1 failed** because the expected Decimal strings omitted the serializer's trailing `.0`. The test-only expectations were corrected in the branch. The subsequent full backend suite passed, so the corrected regression is included in the passing full-suite result; a separate successful focused-module transcript was not supplied.
- `python -m pytest backend/tests -v`: **181 passed, 1 skipped, 0 failed** in 11.83 seconds.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.
- Backend Ruff: **not supplied / not verified** for this checkpoint.
- Git working-tree status: **not supplied**; do not infer cleanliness.
- GitHub Actions: paused by owner direction and not triggered.

The full backend suite closes the owner-run pytest verification gate for the core Dashboard profitability/statistics slice, including the corrected largest-win/largest-loss API regression. This is owner-run local Windows 10 evidence, not CI. The editable-install warning references a missing legacy source path under `E:\\Downloads\\...`; it did not prevent pytest from running. Do not claim Ruff passed or that the working tree is clean. Phase 07 remains in progress: complete the remaining exit-criteria and reference-vector audit before considering phase closure. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.
