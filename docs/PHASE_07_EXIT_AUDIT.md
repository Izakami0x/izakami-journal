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
| Target test calculation | MFE eligibility, inclusive target reach, optimistic expectancy formula, dynamic whole-R ladder | **Implemented; owner-run full backend suite passed at the documented code HEAD plus import-order-only local correction** |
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
| Backend lint gate | Ruff on the current implementation | **Owner-run Windows 10 Ruff passed with the import-order-only local correction; see section 5** |

## 3. Approved target-ladder enhancement — dynamic MFE-derived targets

The source workbook has five target input cells, Dashboard!E29:E33, initially 1R, 1.5R, 2R, 3R, and 4R. The owner approved retaining these five defaults, then automatically appending every missing whole-number target from 5R through the floor of the highest recorded MFE R in the current combined Dashboard filter population.

Examples: a highest included MFE of 6.4R adds 5R and 6R; 7.76R adds 5R, 6R, and 7R. A later included Trade with lower MFE does not remove a higher target while the earlier higher-MFE Trade remains in the filtered population.

Implementation contract:
- Use recorded MFE R, never realized/closed R.
- Use the combined date/Playbook/Phase/Status Dashboard population after Phase 06 all_statistics eligibility, matching tl_inc.
- Ignore missing and negative MFE values.
- Preserve the five defaults; add every whole integer from 5 through floor(maximum MFE), deduplicate, and sort ascending.
- Recalculate eligible count, reached count, reach probability, and optimistic expectancy for every target.
- Derive the ladder per response; do not persist it in Settings. Changing Dashboard filters can change the maximum and generated ladder.
- No database migration or Settings API change is required. Dashboard presentation remains Phase 08.

This extends the workbook's five editable target rows with automatic MFE-derived whole-R rows without changing the target-test formula or implying target-before-stop ordering.

## 4. Documentation correction discovered during audit

The source workbook Dashboard rows 52–55 define exactly four adherence bands:
- 100%: adherence `>= 0.9999`.
- 75–99%: `>= 0.75` and `< 0.9999`.
- 50–74%: `>= 0.5` and `< 0.75`.
- Below 50%: `< 0.5`.

The implementation and tests already use these four bands. The sentence in `WORKBOOK_DASHBOARD_AUDIT.md` that listed five bands (including 25–49% and below 25%) was incorrect and is corrected in this audit update.

## 5. Owner-reported verification evidence

The owner supplied Windows 10 PowerShell results at reported local HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf`:
- `python -m pytest backend/tests -v`: **190 passed, 1 skipped, 0 failed** in 19.15 seconds.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.
- `python -m ruff check backend`: **All checks passed**.
- `git diff --check`: passed.
- `git status --short --branch`: branch `phase-07`, tracking `origin/phase-07`, with only `M backend/app/calculations.py`.
- The only local diff shown reorders the Decimal imports to satisfy Ruff I001; it does not change runtime behavior.

**Evidence qualification:** the results apply to commit `bcea8e77deb0e7931548ea99162a853fa78367cf` plus that uncommitted import-order-only working-tree change. The working tree was not clean. The full backend suite includes the dynamic MFE target-ladder unit/API regressions. Focused calculation/API module outputs were not separately supplied, so this audit claims the full-suite result rather than independent focused-module pass counts. The missing legacy editable-install `.pth` path warning was emitted but did not prevent Ruff or pytest from completing. This is owner-run local Windows 10 evidence, not CI. GitHub Actions remains paused and was not triggered.

## 6. Explicit Phase 07 boundaries

In scope for Phase 07:
- Statistical inclusion and Decimal calculation domain.
- Trade calculation/adherence responses.
- Workbook Dashboard calculation/aggregation API, including exact filter populations and the dynamic MFE-derived target ladder.
- Source-to-test reference-vector coverage.

Out of scope for Phase 07 and reserved for later phases:
- Dashboard page rendering, charts, interactive filters, and visual presentation (Phase 08).
- Backup, import, export, merge, and restore implementation (later data portability/recovery phase).
- Portable release packaging and bundled runtimes (release phase).

The backend must expose the calculation data and configuration needed by later presentation work; moving UI rendering to Phase 08 does not waive a missing backend calculation or input contract.

## 7. Closure decision and remaining gates

**Phase 07 remains OPEN — do not close it on this verification alone.** The dynamic MFE-derived target ladder's owner-run full backend pytest and Ruff gates are now verified as documented in section 5. The previous blockers listed in the initial audit (target-ladder verification and Ruff) are therefore cleared for the tested code plus the stated import-order-only local correction.

The next task is a final Phase 07 exit review against the complete roadmap and source-workbook requirements. Confirm that every Phase 07 acceptance criterion has implementation, regression coverage, and appropriately qualified owner evidence; resolve any remaining gaps before proposing closure. The current evidence does not establish a clean working tree or a separately tested pristine commit, and GitHub Actions remains paused. Dashboard rendering remains Phase 08; backup/import/export and release packaging remain later-phase work.

Do not start Phase 08 Dashboard implementation until the full Phase 07 exit review is complete and closure is explicitly justified. Continue only on `phase-07`. Do not modify another branch, merge, rebase, force-push, or rewrite branch history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.
