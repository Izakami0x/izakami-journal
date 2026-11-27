# Phase 07 Exit Audit — Updated Working Review

**Audit date:** 2026-11-27  
**Authorized branch:** `phase-07` only  
 **Branch HEAD before the documentation reconciliation:** `9f5203db25bff296ac2321822431d0ae73e7c38a` (equity-series implementation and test commits included)  
**Latest owner-tested code HEAD:** `bcea8e77deb0e7931548ea99162a853fa78367cf` plus the import-order-only Ruff correction now committed  
**Owner-reported verification:** Windows 10 / PowerShell; backend Ruff passed; full backend suite **190 passed, 1 expected skip, 0 failed**.  
**Audit outcome:** **CORE IMPLEMENTATION/VERIFICATION SATISFIED; NEW EQUITY-SERIES API VERIFICATION PENDING; PHASE CLOSURE OPEN.**

## 1. Authority and method

The audit follows the project authority hierarchy: current owner instructions, the original source workbook, approved project documentation, then implementation/tests. The workbook is authoritative and must remain unmodified. The current branch is `phase-07` only; do not modify any other branch, merge, rebase, force-push, or rewrite history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.

Reviewed the current README and AI Context, roadmap, progress and test evidence; workbook formula/filter/dashboard audits; calculation reference vectors; API contracts; calculation and Trade API implementation; and corresponding backend tests. The source workbook Dashboard chart inventory defines the equity series (chart X vs. chart equity) and drawdown percentage series (chart X vs. chart DD%).

## 2. Phase 07 acceptance matrix

| Area | Acceptance | Current result |
|---|---|---|
| Single-Trade domain | R-only and Currency P/L; direction-aware Decimal arithmetic; settings multipliers; no intermediate rounding | **Implemented; regression covered; owner-verified in the full suite** |
| Statistical eligibility | Consume Phase 06 exclusions; warnings remain counted; analysis-specific omissions remain scoped | **Implemented; regression covered; owner-verified** |
| Excursions and capture | Direction-aware MAE/MFE; missing values remain unavailable; no invented event ordering | **Implemented; regression covered; owner-verified** |
| Playbook adherence | REQUIRED, ANY_OF, TAG, VETO, mistake-tag behavior and no-required-rule behavior | **Implemented; regression covered; owner-verified** |
| D-033 archive interval | Historical configuration behavior across archive and restore timestamps | **Implemented; regression covered; owner-verified** |
| Ordered equity and drawdown | Persisted Trade order; running equity/peak; monetary and percentage drawdown; filtered sequence; streak behavior | **Implemented; direct vector and API regressions; owner-verified** |
| Equity/drawdown chart data | API supplies sequential index, equity, and drawdown percentage for the workbook's two chart feeds | **Implementation added in `cc96d33f863a343926bd8d62e4b189ccac9b7bed`; dedicated API tests added in `9f5203db25bff296ac2321822431d0ae73e7c38a`; owner verification pending** |
| Core aggregates | Outcomes, P/L, profit factor states, expectancy, payoff, return, daily win rate, recovery and drawdown | **Implemented; full backend suite owner-verified** |
| Risk/reward | Winner/loser R, MAE/MFE, capture, threshold ratios and missing-data denominators | **Implemented; full backend suite owner-verified** |
| Execution and behaviour | Activity, streaks, over-limit counts, evidence/veto, plan-followed, adherence bands and mistake-tag comparisons | **Implemented; full backend suite owner-verified** |
| Filter populations | Combined date/Playbook/Phase/Status population and date-only comparison exceptions | **Implemented; full backend suite owner-verified** |
| Per-entity breakdowns | Instrument, direction, Concept present/complement, session, weekday and entry hour; D-025/D-026 behavior | **Implemented; full backend suite owner-verified** |
| Target tests | Five workbook defaults plus owner-approved dynamic MFE-derived whole-R targets; inclusive reach and optimistic expectancy | **Implemented; unit/API regressions; owner-verified** |
| Statistical formulas | Dashboard signed t-stat and Playbook comparison signed t-stat/verdict/sample thresholds | **Implemented; direct regressions; owner-verified** |
| Reference vectors | V-PL, V-EX, V-AG, V-PB, V-FL, V-ST source-to-test traceability | **Mapped; direct audit regressions included in owner-verified full suite** |
| Backend lint | Ruff on the tested implementation | **PASS on owner-run Windows 10** |

## 3. Equity and drawdown API contract — implementation added; verification pending

The final source inspection identified the missing chart-data contract and it has now been implemented. `GET /api/dashboard/aggregates` includes `metrics.equity_curve`. Each point contains:

- `trade_index`: contiguous one-based index within the filtered, eligible population.
- `equity`: exact fixed-point Decimal string for running equity.
- `drawdown_pct`: exact fixed-point Decimal string for drawdown percentage, represented as a negative-or-zero fraction (for example `-0.01923...` means approximately -1.923%).

The endpoint constructs the series from the same combined Dashboard filter population and Phase 06 `all_statistics` eligibility used by core metrics. The eligible records retain persisted Trade sequence. Ineligible records do not create chart points or increment the index. The empty population returns an empty list. Dedicated API regressions for ordered values, invalid-record exclusion, selected filter behavior, and empty result were added in commit `9f5203db25bff296ac2321822431d0ae73e7c38a`; owner-run execution is pending.

This is the backend data contract for the workbook's equity and drawdown chart feeds. Chart rendering, chart styling, axis formatting, and interactive filters are Phase 08. The chart-only display precision must not be applied to calculation values or API data.

## 4. Dynamic target ladder

The owner approved preserving the five workbook defaults (1R, 1.5R, 2R, 3R, 4R), then appending each missing whole-number target from 5R through floor(maximum recorded MFE R) in the current combined Dashboard population after Phase 06 all-statistics eligibility. Use MFE, not realized R; ignore missing/negative MFE; sort and deduplicate; retain a higher target while the Trade establishing it remains in the selected population. Recalculate eligible count, reached count, reach probability and optimistic expectancy for every target. No Settings persistence or migration is required. MFE does not prove target-before-stop ordering.

## 5. Owner-run verification evidence

Owner-run Windows 10 / PowerShell verification at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf`, with only the Ruff I001 import-order correction (`ROUND_FLOOR, Decimal, InvalidOperation`) in the working tree: `python -m ruff check backend` — All checks passed; `python -m pytest backend/tests -v` — **190 passed, 1 skipped, 0 failed** in 19.15 seconds; `git diff --check` passed. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). The import correction is now committed. The tested code is unchanged by the subsequent documentation-only commits; current documentation branch HEAD before this update was `0d12fda4f56841af64449a9681bffe493b2a7137`. This is local owner-run evidence, not CI. GitHub Actions remains paused and was not triggered.

The full backend suite at the recorded code HEAD includes the dynamic target-ladder unit/API tests, aggregate/filter tests, and the direct V-AG-02, V-FL-04, and V-ST-05 audit regressions. It predates the equity/drawdown series API and its new regressions, so it does not verify that slice. Focused calculation/API module pass counts were not separately supplied and are not claimed. The stale editable-install `.pth` warning did not block the checks. This is local owner-run evidence, not CI. GitHub Actions remains paused and was not triggered.

The exact Ruff import-order correction included in the tested working tree has since been committed. The owner confirmed local HEAD `0d12fda4f56841af64449a9681bffe493b2a7137`; the equity/drawdown API and test commits `cc96d33f863a343926bd8d62e4b189ccac9b7bed` and `9f5203db25bff296ac2321822431d0ae73e7c38a` were then added to `phase-07`. The branch tip immediately before this documentation reconciliation was `9f5203db25bff296ac2321822431d0ae73e7c38a`. The current documentation commits follow those source/test commits. The local checkout must be fast-forward-pulled before owner verification.

## 6. Phase boundaries

**Phase 07 scope:** deterministic Decimal calculation domain, statistical inclusion, Trade adherence/calculation outputs, workbook Dashboard calculation/aggregation API, exact filter populations, chart data contracts, and source-to-test vector coverage.

**Later phases:** Dashboard page/chart rendering and interactive filters are Phase 08. Backup, import, export, merge and recovery remain in their dedicated later workstream. Portable release packaging and bundled runtimes remain release work. These are not Phase 07 blockers.

## 7. Closure decision

**Phase 07 remains OPEN.** The equity/drawdown API implementation and dedicated regressions have now been added, but the latest owner-run Ruff/full pytest evidence predates them. The immediate remaining gate is owner-run Ruff, focused Trade API tests, and the full backend suite on the latest branch tip, followed by exact HEAD/working-tree evidence. Once those pass, complete the final requirement-by-requirement Phase 07 review and record the formal closure decision. Do not start Phase 08 until that review is complete.

GitHub Actions remains paused. Continue only on `phase-07`; do not modify another branch, merge, rebase, force-push, or rewrite history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.
