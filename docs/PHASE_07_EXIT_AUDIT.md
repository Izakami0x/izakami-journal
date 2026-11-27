# Phase 07 Exit Audit — Working Audit

**Audit date:** 2026-11-27  
**Authorized branch:** `phase-07` only  
**Branch HEAD during audit:** `b90575e6732cbc8742aa678bad15c513c8554b2b`  
**Latest owner-tested code HEAD:** `ef04f1729134482c4137926f4c796411c039a5aa`  
**Owner-reported verification:** Windows 10 / PowerShell; full backend suite **184 passed, 1 skipped, 0 failed** in 12.20 seconds.  
**Audit outcome:** **NOT READY TO CLOSE** — one workbook workflow gap requires an owner decision and implementation; final Ruff verification is also outstanding.

## 1. Authority and audit method

The audit follows the repository's authority hierarchy: current owner instructions, the original source workbook, approved project documentation, then implementation/tests. The original `Trading_Playbook_Case_Study_Main.xlsx` was opened read-only. It was not saved or modified.

Reviewed:
- `README.md`, `docs/AI_CONTEXT.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, and `docs/DECISIONS.md`.
- `docs/WORKBOOK_DASHBOARD_AUDIT.md`, `docs/CALCULATIONS_AND_FORMULAS.md`, `docs/CALCULATION_REFERENCE_VECTORS.md`, `docs/DECIMAL_DATE_TIME_POLICY.md`, and `docs/API_CONTRACTS.md`.
- `backend/app/calculations.py`, `backend/app/trades.py`, `backend/tests/test_calculations.py`, and `backend/tests/test_trades_api.py`.
- Source workbook sheets Guide, Dashboard, Playbooks, Trade Log, and Settings, with particular attention to Dashboard rows 9–179 and the named filter populations.

The current branch contains eight documentation-only commits after the latest owner-tested code HEAD `ef04f1729134482c4137926f4c796411c039a5aa`; the current branch HEAD is `b90575e6732cbc8742aa678bad15c513c8554b2b`. No application source changes occurred in those documentation commits.

## 2. Phase 07 acceptance matrix

| Area | Source requirement / acceptance | Audit result |
|---|---|---|
| Single-Trade calculations | R-only and Currency P/L; Decimal arithmetic; Settings multipliers; no intermediate rounding | **Implemented and historically owner-verified** |
| Statistical eligibility | Consume Phase 06 exclusions; warnings remain counted; analysis-specific time omissions | **Implemented and historically owner-verified** |
| Excursions and capture | Direction-aware MAE/MFE; missing values remain unavailable; no invented event ordering | **Implemented and historically owner-verified** |
| Target test calculation | MFE eligibility, inclusive target reach, optimistic expectancy formula | **Calculation and default API integration implemented and covered by tests; editable target workflow remains open — see §3** |
| Playbook adherence | REQUIRED, ANY_OF, TAG, VETO, mistake-tag behavior, no-required-rule behavior | **Implemented and historically owner-verified** |
| D-033 archive interval | Historical/current configuration behavior across archive timestamp and restore | **Implemented and historically owner-verified** |
| Ordered equity | Persisted order, running equity/peak, drawdown, filtered-row carry-forward, signed streaks | **Implemented and historically owner-verified** |
| Core aggregate metrics | Outcomes, P/L, profit factor states, expectancy, payoff, return, daily win rate, recovery and drawdown | **Implemented; current full backend pytest suite passes** |
| Risk/reward | Winner/loser R, MAE/MFE, capture, threshold ratios, missing-data denominators | **Implemented; current full backend pytest suite passes** |
| Execution and behaviour | Activity, streaks, over-limit counts, evidence/veto, plan-followed, adherence bands, mistake-tag comparisons | **Implemented; current full backend pytest suite passes** |
| Filter populations | Combined date/Playbook/Phase/Status population and date-only Playbook/Phase/Status exceptions | **Implemented; current full backend pytest suite passes** |
| Per-entity breakdowns | Instrument, direction, Concept presence/complement, session, weekday, entry hour; D-025/D-026 behavior | **Implemented; current full backend pytest suite passes** |
| Statistical formulas | Dashboard signed t-stat behavior, Playbook comparison t-stat/verdict behavior, sample thresholds | **Implemented and directly covered by regression tests** |
| Reference-vector traceability | V-PL, V-EX, V-AG, V-PB, V-FL, V-ST mapping to production tests | **Mapped; latest direct audit tests included in the 184-pass full suite** |
| Backend lint gate | Ruff on the current implementation | **Not verified at the latest owner-tested code HEAD; pending** |

## 3. Open workbook parity gap — editable target inputs

The source workbook has five target input cells:
- `Dashboard!E29:E33` — defaults 1, 1.5, 2, 3, and 4 R.
- The Dashboard sheet is not protected, and these cells have no data-validation rule in the exposed workbook validation inventory. They are editable inputs, not formula outputs.
- Each row's target label and reach/expectancy formulas derive from that row's target cell.

Current implementation:
- `calculate_target_test(mfe_values, target_r)` accepts a supplied target and implements the MFE-frequency formula.
- `GET /api/dashboard/aggregates` currently loops over a hard-coded tuple `("1", "1.5", "2", "3", "4")`.
- The pure calculation function rejects target values less than or equal to zero.
- The current endpoint does not accept a caller-supplied target list or read target values from persistent settings.

**Finding:** The default five-row target calculation is covered, but the workbook's editable-target workflow is not. This is a Phase 07 calculation/API parity gap, not Dashboard rendering alone.

**Recommended resolution for owner approval:** Persist exactly five configurable positive Decimal target values in the user's Settings profile, defaulting to 1, 1.5, 2, 3, and 4. Preserve the five row positions; allow duplicate values because the workbook does not enforce uniqueness; reject non-finite and non-positive values; do not round stored or calculated values. Expose them through the Settings API and use them in the Dashboard aggregate response. The Dashboard UI editor belongs to Phase 08, but the backend contract and persistence must support it.

This recommendation introduces a Settings persistence/schema change. It is **not authorized for implementation until the owner approves it**. If the owner prefers a different persistence or validation policy, record that decision before coding.

## 4. Documentation correction discovered during audit

The source workbook Dashboard rows 52–55 define exactly four adherence bands:
- 100%: adherence `>= 0.9999`.
- 75–99%: `>= 0.75` and `< 0.9999`.
- 50–74%: `>= 0.5` and `< 0.75`.
- Below 50%: `< 0.5`.

The implementation and tests already use these four bands. The sentence in `WORKBOOK_DASHBOARD_AUDIT.md` that listed five bands (including 25–49% and below 25%) was incorrect and is corrected in this audit update.

## 5. Owner-reported verification evidence

At exact tested code HEAD `ef04f1729134482c4137926f4c796411c039a5aa`:
- Full backend suite: **184 passed, 1 skipped, 0 failed** in 12.20 seconds.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows 10.
- The exact tested HEAD matched the remote `phase-07` head at the time of the owner's report.
- The full suite includes the latest direct V-AG-02, V-FL-04, and V-ST-05 reference-vector regressions.

The supplied result did not include `python -m ruff check backend` or `git status --short --branch`. Ruff and working-tree cleanliness are not claimed. This is owner-run local evidence, not CI. GitHub Actions remains paused by owner direction and was not triggered.

## 6. Explicit Phase 07 boundaries

In scope for Phase 07:
- Statistical inclusion and Decimal calculation domain.
- Trade calculation/adherence responses.
- Workbook Dashboard calculation/aggregation API, including exact filter populations and configurable target inputs.
- Source-to-test reference-vector coverage.

Out of scope for Phase 07 and reserved for later phases:
- Dashboard page rendering, charts, interactive filters, and visual presentation (Phase 08).
- Backup, import, export, merge, and restore implementation (later data portability/recovery phase).
- Portable release packaging and bundled runtimes (release phase).

The backend must expose the calculation data and configuration needed by later presentation work; moving UI rendering to Phase 08 does not waive a missing backend calculation or input contract.

## 7. Closure decision and remaining gates

**Phase 07 remains OPEN.** The current 184-pass backend suite closes the full pytest/reference-vector verification gate for the implemented calculation/API slice. It does not close the phase because:

1. The editable target input workflow must be resolved with the owner, implemented, and regression-tested.
2. Backend Ruff must be run and reported against the updated implementation after the target-workflow change (or the owner must explicitly approve a different lint gate).
3. After implementation, run focused calculation tests, focused Trade API tests, the full backend suite, and Ruff on Windows 10; record exact HEAD and working-tree status.

Do not start Phase 08 Dashboard implementation until these Phase 07 gates are closed. Continue only on `phase-07`. Do not modify another branch, merge, rebase, force-push, or rewrite branch history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.
