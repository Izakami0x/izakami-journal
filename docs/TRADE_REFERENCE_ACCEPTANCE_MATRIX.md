# Trade Reference Acceptance Matrix

**Status (2026-11-27):** Acceptance traceability for implemented Trade APIs and the initial Journal UI. Owner-reported local backend/frontend verification and PC desktop/theme acceptance are recorded below; Phase 07 calculation behaviors remain pending.  
**Date:** 2026-11-26  
**Phase:** 05 — Concepts and Playbooks, with downstream dependencies in Phase 06 and Phase 07  
**Authority:** Source workbook, approved decisions D-025/D-026/D-031/D-033, `API_CONTRACTS.md`, and `DATABASE_SCHEMA.md`.

This matrix separates implemented backend/API behavior, verified local/owner-confirmed acceptance, and later-phase calculation behavior. Local results are not GitHub Actions CI.

## 1. Contract boundaries

- Stable Concept and Playbook IDs are authoritative. Names and display order are mutable presentation data, never relationship keys.
- New Trade selection uses active catalog entities only.
- Historical Trade reads use the IDs actually persisted on that Trade and resolve them even when the referenced entities are archived.
- Historical resolution returns current names, roles, and display order plus archive state. The workbook uses current configuration for historical calculations; do not introduce snapshots or version history.
- The historical resolver is not a Trade-write authorization mechanism. A future Trade create/update operation must independently enforce the active-selection policy.
- A Trade's Concept-presence values are independent of whether a Concept is selected in its Playbook. Concepts present on a Trade but not selected by its Playbook are extra tags; do not reject them merely for not belonging to that Playbook.
- The Playbook's selected Concept relationships and each Concept's current role determine which selected Concepts contribute to adherence, veto, and descriptive tagging, under the workbook rules.
- Archiving preserves IDs and relationships. It must not cascade-delete or rewrite Trade references or Playbook–Concept relationships.

## 2. Acceptance matrix

| ID | Scenario / expected behavior | Current implementation | Verification status | Owning phase |
|---|---|---|---|---|
| REF-01 | New-Trade options contain active Concepts and active Playbooks only; return stable IDs and current display metadata. | `GET /api/trade-options` implemented. | Owner-run Windows 10 manual API script: 6/6 pass; targeted local regression suite: 5 passed. GitHub Actions is paused by owner direction and is not a current gate. | 05 |
| REF-02 | Historical resolution accepts known Concept/Playbook IDs whether active or archived and returns current labels, roles, order, and archive flags. | `POST /api/trade-references/resolve` implemented. | Owner-run Windows 10 manual API script: 6/6 pass; targeted local regression suite: 5 passed. GitHub Actions is paused by owner direction and is not a current gate. | 05 |
| REF-03 | Rename or reorder an entity without changing its ID; historical resolution returns the new label/order against the same ID. | Resolver and catalog operations implemented. | Covered by the owner-run targeted backend regression suite (5 passed), including rename/reorder and historical resolution; manual API script also passed. | 05 |
| REF-04 | Archive/restore preserves entity identity, Trade references, and Playbook–Concept relationships; archive changes new-selection availability only. | Catalog archive/restore APIs and reference options/resolver implemented. | Owner reports 10/10 isolated archive lifecycle checks passed on Windows 10; backend archive/reference regressions and the 44-pass full backend run also passed locally. | 05 |
| REF-05 | A new Trade write rejects unknown references, archived Playbooks, and archived Concepts even if the historical resolver can resolve them. | Trade POST/PATCH services validate newly assigned references against active catalog rows; unchanged archived references on existing Trades may be retained. | Owner-run Trade API suite: 8/8 passed; backend Ruff passed. This covers the targeted create/update rejection and retention cases. | 06 |
| REF-06 | A historical Trade read obtains its stored Playbook/Concept IDs from persistence, resolves those IDs, and displays archived indicators without substituting current active options. | GET Trade list/detail reads persisted IDs and returns current Playbook/Concept labels with archive flags. | Owner-reported Trade API module and full backend suite passed. Journal list/editor renders archived Playbook and Concept indicators; focused/full frontend tests, lint/typecheck/build, and owner-confirmed desktop/theme checks passed locally. | 06 |
| REF-07 | Trade Concept-presence controls offer active Concepts. They are not restricted to the Playbook's selected Concept list: checked Concepts outside that list are valid extra tags. | Trade write API accepts active Concept IDs independently of Playbook selections; `/api/trade-options` supplies active-only options. | Owner-reported Trade API module and full backend suite passed, including extra-tag persistence. The editor offers active Concepts and allows retained archived tags to be removed; focused/full frontend tests, lint/typecheck/build passed locally. | 06 |
| REF-08 | Playbook selection determines which present Concepts are rule-bearing; current Concept roles determine REQUIRED, ANY_OF, TAG, and VETO behavior. | Pure adherence evaluator and Trade API response authored; owner verification pending. | Workbook-role vectors and API regressions authored; local Ruff/pytest gate pending. | 07 |
| REF-09 | Archiving a Concept does not remove it from a Playbook relationship or historical calculations; explicit Playbook editing may remove that relationship. | Catalog API preserves selected archived relationships; D-033 per-Trade archive interval evaluator authored. | Historical/new-Trade and restore recalculation API regressions authored; local Ruff/pytest gate pending. | 05 / 07 |
| REF-10 | Historical Trade views show current labels and an archived indicator for each archived referenced entity. | Trade read API returns resolved current labels and `is_archived` flags for persisted references. | Owner-run API suite: 8/8 passed. Historical list/editor indicators are implemented; frontend focused/full tests, lint/typecheck/build and owner-confirmed PC desktop keyboard/focus workflow plus both-theme acceptance passed locally. | 06 |
| REF-11 | Adding Concepts does not require a Trade table migration; presence is stored by stable Concept ID and remains unbounded. | Dynamic `trade_concept_presence` schema and unbounded catalog foundations exist. | Schema/FK tests were verified in earlier CI; Trade UI and presence persistence are now implemented and locally verified. Analytics and import/export remain assigned to later phases. | 05 / 06 / 07+ |
| REF-12 | Reordering catalog entries changes presentation order only; it must not rewrite Trade identity, Concept presence, or relationship identity. | Stable IDs and catalog reorder APIs exist. | Trade CRUD persists stable IDs and resolves current labels independently of display order; owner-reported Trade API tests passed. Analytics/import/export integration remains later-phase work. | 05 / 06 |

## 3. Owner decision: archived Concept linked to an active Playbook

**Decision D-033 — Approved 2026-11-26.**

When an active Playbook still references an archived Concept:

- The archived Concept is not offered as a selectable presence tag for a new Trade.
- The archived Concept is **excluded from the adherence denominator for new Trades** using that Playbook. A new Trade must not be penalized for a Concept it cannot mark present.
- The Playbook–Concept relationship is retained. The owner must explicitly edit the Playbook to remove the relationship; archiving alone does not rewrite it.
- If the Concept is restored before a new Trade is created, it becomes active/selectable again and its relationship participates under the normal current-configuration rules.
- Historical calculations remain governed by D-026 and the workbook's current-configuration semantics: retained archived Concept relationships continue participating in historical Playbook calculations.

This decision settles the product rule only. Phase 07 implementation and regression evidence remain pending.

## 4. Current evidence and blockers

- Trade reference API manual checks: owner-reported 6/6 pass on Windows 10.
- Isolated archive lifecycle manual checks: owner-reported 10/10 pass on Windows 10.
- Combined owner-reported manual checks: 16/16 pass.
- The detailed archive-script console output was not supplied; the result is recorded as owner-reported summary evidence, not independently observed output.
- GitHub Actions CI was previously blocked before runner assignment and is now paused by owner direction. Local automated and manual checks are the current verification path; they are not represented as CI.
- Trade create/read/update API services and routes are implemented on `phase-06`, including draft persistence, reference write checks, historical read resolution, and child Concept/evidence persistence. Owner-reported local backend verification covers the Trade API module, backend Ruff, and full backend suite; the latest rerun after the seven-field regression passed with one expected Windows skip for POSIX-only permission semantics. Frontend focused/full tests, lint, typecheck, and build were previously reported passed locally. Owner-confirmed desktop checks cover editor opening, Tab navigation, Cancel/focus restoration, incomplete-draft save, visible validation feedback, and both dark/light themes. Mobile/narrow-screen review is out of scope. Phase 06 diagnostics are implemented; Phase 07 statistical inclusion and production calculations remain unimplemented.

## 5. Phase gates and next work

### Phase 05 — close catalog/reference foundations

- [x] Run the targeted Trade-reference regression suite locally on Windows 10 (5/5 passed), then run the full backend suite and Ruff on commit `12886327eecb4af519b89a5c71317cb36467f28f` (44 passed, 1 expected Windows skip; Ruff passed). CI is paused by owner direction and is not a current gate.
- [x] Complete the owner-run manual keyboard review for uncovered catalog paths that materially affect owner workflows (Windows 10; owner reports checklist complete with no failure reported; details in `TEST_RESULTS.md`). The responsive visual review and synthetic representative-volume benchmark are also recorded as complete; benchmark measurements are diagnostic, not a latency pass/fail threshold.
- [x] Confirm historical Trade UI indicators and full Trade selection integration remain Phase 06 work until the owning Trade workflow exists; the Phase 05 resolver is reference groundwork only and is not represented as a Trade workflow.

### Phase 06 — Trade persistence and workflow

- [x] Implement Trade create/read/update API services/routes against the existing schema, preserving immutable Trade IDs and explicit sequence; owner reports 8/8 targeted API tests passed and backend Ruff passed.
- [x] Enforce active-only references on every new or changed Trade write; unchanged archived references on existing Trades may be retained. Owner-run API regression and Ruff gate passed.
- [x] Implement backend Trade Concept-presence persistence with active-only validation and allow extra tags outside the selected Playbook relationship. Frontend controls and local frontend verification passed.
- [x] Read historical references from persisted Trade IDs and resolve archived entities in API responses; initial UI display is authored.
- [x] Run targeted Trade CRUD API regressions locally (8/8 passed) and backend Ruff (All checks passed); broader archive/rename/reorder/restore lifecycle coverage across persisted Trade records remains a follow-up.
- [x] Implement historical archived Playbook and Concept indicators in the Trade list/editor; frontend tests and owner-confirmed PC desktop/theme acceptance passed locally.

### Phase 07 — calculations

- [ ] Execute adherence, ANY_OF, VETO, TAG, extra-tag, and archived-reference behavior against the independent workbook-derived reference vectors.
- [ ] Implement and test D-033: exclude archived Concepts from the adherence denominator for new Trades until the owner explicitly removes the Playbook relationship or restores the Concept.
- [ ] Verify current-configuration recalculation for historical Trades; do not add per-Trade configuration snapshots.

Do not mark a row complete because a schema or endpoint exists. Require the owning implementation, automated regression, and recorded evidence.


## 6. Owner-approved verification policy and latest local evidence

GitHub Actions CI is paused by owner direction. CI is not a current delivery gate unless the owner explicitly resumes it. Prefer local automated checks on Windows 10 and documented manual checks where appropriate. Local/manual evidence must never be labeled CI and does not prove hosted-runner or cross-platform behavior.

- Targeted Trade-reference regression suite: owner-run on Windows 10; **5/5 passed in 2.12s** (Python 3.15.2, pytest 8.3.5). This earlier run's exact checkout SHA was not supplied.
- Full backend suite: owner-run on Windows 10, commit `12886327eecb4af519b89a5c71317cb36467f28f`; **44 passed, 1 skipped** in 8.09s. The skip is the expected POSIX-only permission test.
- Backend Ruff: owner-run on the same checkout; **All checks passed** (Ruff version not supplied).
- Existing manual evidence remains separate: 6/6 API script cases and owner-reported 10/10 isolated archive lifecycle checks.
- Both latest commands emitted the unrelated stale editable-install `.pth` warning for the missing `izakami_trade_manager` source path; both completed successfully. This warning is not a Journal test/lint failure.
- The earlier GitHub Actions billing-block runs remain historical evidence only; do not rerun under the current owner policy.


### Phase 05 closure status — 2026-11-26

The Phase 05 catalog/reference-foundation exit audit passed; see `docs/PHASE_05_EXIT_AUDIT.md`. Phase 06 Trade CRUD, active-only writes, historical archived-reference display, Concept-presence persistence, and initial Journal UI have passed owner-reported local backend/frontend verification and PC desktop/theme acceptance. REF-08 and D-033 runtime behavior remain Phase 07 calculation requirements. This matrix does not claim full workbook eligibility, production calculations, or complete UI acceptance.


## 7. Incomplete Trade draft acceptance (D-034)

- Incomplete Trade rows are retained with NULL values rather than fabricated placeholders.
- Date, symbol, direction, Playbook, entry price, initial stop, and exit price are required for statistical eligibility; missing any one excludes the row from statistics.
- Missing Phase is warning-only. Blank Status is Taken; blank Fees/Slippage is zero.
- Draft eligibility is distinct from persistence. No saved row is automatically treated as statistically valid.
- New/changed writes reject supplied unknown or archived references. NULL Playbook is allowed only for an incomplete draft; extra Concept tags outside Playbook selections remain valid.

## 8. Phase 06 desktop manual acceptance update — 2026-11-27

The owner confirmed the initial Journal desktop workflow checks: editor opening, Tab navigation, Cancel/focus restoration, incomplete-draft save, and visible validation feedback without losing entered data. The desktop split layout was previously reviewed from owner-supplied screenshots. Mobile/narrow-screen compatibility is out of scope by owner direction. Both dark and light theme acceptance are owner-confirmed.

This evidence closes those manual scenarios only. It does not close workbook warning/exclusion diagnostics or Phase 07 statistical calculations.

### Theme acceptance follow-up — 2026-11-27

The owner confirmed the Trade Journal works in light theme. Combined with the previously reviewed dark theme, both themes are owner-confirmed for the current UI slice. This is manual owner evidence, not CI. No screen-reader/NVDA result was supplied.


## 9. Phase 06 diagnostic and Phase 07 calculation boundary — 2026-11-27

The owner approved the Phase 06/07 split. Phase 06 owns persistence-compatible workbook diagnostics (exclusions, warnings, and analysis-specific omissions) and field-level UI feedback. Phase 07 owns statistical inclusion, calculations, and adherence. The seven-field draft indicator is not the statistical evaluator.

Diagnostic scenarios and exact classifications are specified in `VALIDATION_RULES.md`. The original workbook's `Trade Log!AN6` MAE/MFE comparison formulas have now been verified, transcribed in `WORKBOOK_FORMULA_AUDIT.md`, and implemented as independent warning diagnostics. Owner reports the initial diagnostic API/UI regression gates passed. The additional backend tests for MAE/MFE direction and strict boundaries were subsequently reported passed; see Section 10.


### Diagnostic verification follow-up — 2026-11-27

The owner reports the corrected backend diagnostic API tests and Ruff passed, and all requested frontend diagnostic checks passed (focused TradePage/App tests, lint, typecheck, full suite, and build). These are local owner-reported results, not CI; exact transcripts, counts, runtime versions, and tested HEAD SHA were not supplied. The initial API/UI diagnostic gate is reported passed. The MAE/MFE formula is now source-verified and implemented; its additional backend tests and Ruff rerun were subsequently reported passed, as recorded in Section 10.


### MAE/MFE source formula verification — 2026-11-27

The original workbook's Trade Log `AN` formula was inspected read-only. Exact strict comparisons and equality behavior are documented in `WORKBOOK_FORMULA_AUDIT.md` and `VALIDATION_RULES.md`. Independent MAE/MFE warning implementation and Long/Short boundary tests are authored on `phase-06`. Owner-run backend verification has since been reported passed; see Section 10. Phase 06 remains open pending final exit audit.


## 10. Phase 06 MAE/MFE backend verification follow-up — 2026-11-27

The owner reports that all requested backend checks passed after the source-verified MAE/MFE warning diagnostics were implemented:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS, including the Long/Short MAE/MFE warning and strict-boundary cases.
- `python -m pytest backend/tests -v` — PASS.

These are owner-reported local results, not CI. Full transcripts, test counts, runtime versions, branch/working-tree state, and tested HEAD SHA were not supplied. This supersedes the earlier notes in Sections 9 and its follow-ups that described MAE/MFE verification as pending. The Phase 06 backend diagnostic verification gate is reported passed. The frontend source was not changed by this MAE/MFE follow-up; earlier frontend local verification and owner-confirmed desktop/theme acceptance remain the applicable evidence.

This does not itself close Phase 06. A final exit audit must still reconcile every Phase 06 requirement and evidence item. Statistical inclusion, production calculations, adherence, and Dashboard analytics remain later-phase work. GitHub Actions remains paused and was not triggered.


## 11. Seven required-core-field regression verification — 2026-11-27

The owner reports that backend Ruff, the focused Trade API regression module, and the full backend suite passed after the seven missing-core-field cases and complete-field control were added. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` because the test exercises POSIX-only permission semantics. Exact test counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied. This is local owner-reported evidence, not CI. The defensive unresolved-Playbook diagnostic branch remains under review; normal API writes reject unknown IDs, and the database's restrictive foreign key prevents orphaned non-null references through supported operations. Phase 06 remains open pending the final exclusion-coverage decision and exit audit.


## 12. Defensive unresolved-Playbook classifier regression — 2026-11-27

Added a direct unit-level regression for the defensive `unknown_playbook_reference` classifier branch. The unresolved case passes a non-null Playbook ID with no resolved Playbook object and expects the all-statistics exclusion; the resolved control supplies the matching Playbook object and expects no such exclusion. The fixture otherwise supplies complete core fields, phase/time, R-only size, and all four required evidence links to isolate this branch. It uses in-memory SQLAlchemy objects and does not insert an invalid foreign key into SQLite or weaken constraints. Existing API coverage continues to verify unknown Playbook IDs are rejected on writes. The new regression is authored but owner-run Ruff and backend tests are pending. Do not close the Phase 06 exclusion checklist or phase exit audit until verification is reported.


### Defensive Playbook regression verification — 2026-11-27

The owner reports backend Ruff, the focused Trade API module, and the full backend suite passed after adding the unresolved/resolved Playbook classifier regression. One expected Windows skip remains: `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is local owner-reported evidence, not CI. The test covers the defensive classifier path without corrupting SQLite; API write-boundary rejection remains covered separately. The broad exclusion-coverage checklist is closed; Phase 07 adherence behavior remains deferred.


### Latest defensive Playbook regression verification — 2026-11-27

The owner reports backend Ruff, the focused Trade API module, and the full backend suite passed after adding the direct unresolved/resolved Playbook classifier regression. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is owner-reported local evidence, not CI; exact counts, runtime versions, working-tree state, and tested SHA were not supplied. The Phase 06 exclusion-coverage checklist is closed. The full Phase 06 exit audit remains separate; Phase 07 adherence/calculation behavior is deferred.


### Phase 06 closure — 2026-11-27

The formal Phase 06 exit audit passed; see `PHASE_06_EXIT_AUDIT.md`. Trade API/UI and diagnostic acceptance requirements owned by Phase 06 are complete under the owner-approved local-first verification policy. REF-08 and D-033 runtime adherence behavior remain Phase 07 work. GitHub Actions remains paused; no CI result is claimed for the latest local checks.


## Phase 07 Concept archive interval timestamp — 2026-11-27

Added nullable `concept.archived_at` through Alembic migration `0005_concept_archive_timestamp`. It records the UTC ISO timestamp when a Concept enters its current archived interval; repeated archive requests preserve the original timestamp, and restoring an archived Concept clears it. Existing archived Concepts are assigned the migration timestamp as a conservative boundary: existing Trades remain historical, while Trades created after migration are within the known archived interval. Existing active Concepts retain `archived_at = NULL`. Concept API reads and archive/restore responses expose the field. This is timestamp infrastructure for D-033; the adherence calculation and historical/new-Trade interval classification remain pending implementation and owner verification. No CI was triggered; continue only on `phase-07`.


## 2026-11-27 — Archive timestamp prerequisite verified

The owner reports all requested tests passed on Windows 10 at `phase-07` HEAD `a98b8029f10a435cff16fd6d417273782f2313fd`, including archive lifecycle, migration/schema, and full backend regression coverage. One expected Windows skip remains for POSIX-only permission semantics (`backend/tests/test_database_paths.py:72`). This locally verifies the timestamp foundation needed for D-033; it does **not** satisfy REF-08 or complete D-033 runtime adherence classification. GitHub Actions remains paused and was not triggered.


## 2026-11-27 — REF-08 / REF-09 adherence implementation authored

REF-08 now has an authored pure adherence evaluator and Trade API response for REQUIRED, ANY_OF, TAG, VETO, extra concepts, mistake tags, no-required-rule behavior, and plan-followed threshold. REF-09 / D-033 now has authored Trade-created-at versus Concept-archived-at classification, preserving historical relationships and excluding archived rules for Trades created during the archive interval. Restore clears the timestamp and current-configuration recalculation reactivates the relationship.

**Status: locally owner-verified.** At exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`, the owner reports backend Ruff, focused calculation tests, focused Trade API tests, and the full backend suite passed on Windows 10. One expected POSIX-permission skip remains. REF-08 and REF-09 / D-033 runtime acceptance are verified locally; GitHub Actions remains paused and was not triggered.


## Phase 07 Playbook adherence and D-033 — owner verification — 2026-11-27

The owner reports that backend Ruff, focused calculation tests, focused Trade API tests, and the full backend test suite passed locally on Windows 10 PowerShell at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. The full suite had one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is expected on Windows and is not a failure. The reported checks verify the Playbook adherence evaluator, Trade adherence serialization, and D-033 archive-interval/restore behavior covered by the regression tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. REF-08 and REF-09 / D-033 runtime acceptance are locally verified; Phase 07 remains in progress because ordered aggregates, broader performance metrics, and other remaining Phase 07 gates are outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 2026-11-28 — Phase 09 Journal UI rework

The Phase 06 Trade persistence and reference contracts above remain unchanged. The Edge Ledger Journal presentation rework is authored on `phase-09-v2`: shared filters, API-backed KPIs, Trade table, contextual drawer, centered Add/Edit modal, and production-field-backed evidence presentation. It adds no API contract, database, or workbook changes. The existing API reference acceptance evidence remains applicable to those unchanged backend contracts; it does not verify the new Journal UI revision. Focused/full frontend tests, lint, typecheck, build, and owner visual acceptance for the reworked Journal remain pending.