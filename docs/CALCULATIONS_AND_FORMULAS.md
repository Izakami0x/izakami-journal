# Calculations and Formula Semantics

**Status:** Workbook-derived; see the first-pass formula transcription in [Workbook Formula Audit](WORKBOOK_FORMULA_AUDIT.md).  
**Source:** `Trading_Playbook_Case_Study_Main.xlsx`

## 1. Initial risk and direction

- The initial stop defines 1R.
- Risk per unit = absolute value of entry price − initial stop.
- For Long, the stop must be below entry; for Short, above entry.
- Entry equal to stop is invalid.
- Direction-adjusted price movement = exit − entry for Long; entry − exit for Short.

## 2. P/L modes — exact formula behavior

### R-only mode
- Risk amount (1R) = Settings assumed risk per trade.
- Gross P/L = (direction-adjusted exit movement / risk per unit) × assumed risk.
- Net P/L = gross P/L; fees/slippage are explicitly ignored.
- Instrument multipliers and size do not affect the calculation.
- Currency P/L is therefore R × assumed risk; R-multiples remain price-derived.

### Currency P/L mode
- Value/point = configured symbol multiplier; missing symbol configuration falls back to 1 and is warned.
- Risk amount (1R) = risk per unit × size × value/point.
- Gross P/L = (direction-adjusted exit movement / risk per unit) × risk amount. Algebraically this is direction-adjusted price movement × size × value/point.
- Net P/L = gross P/L − fees/slippage.
- R-multiple = net P/L / risk amount.
- Size must be numeric and positive for validity.

## 3. Outcomes and playbook metrics

- Win if net P/L > 0; Loss if net P/L < 0; BE if net P/L = 0.
- Playbook win rate = positive-net trade count / included playbook trades.
- Gross profit = sum of positive net P/L.
- Gross loss = absolute sum of negative net P/L.
- Profit factor = gross profit / gross loss. Workbook displays a textual no-loss state when gross loss is zero and gross profit is positive; otherwise it displays an en dash when both are zero.
- Playbook expectancy (R) = average R across included playbook trades.
- Net P/L = sum of net P/L for included playbook trades.
- Average adherence = average adherence across the included playbook trades.

## 4. Playbook adherence

- Required concepts each count as one required rule.
- All selected Any-of concepts together count as one required rule if the playbook selects one or more of them.
- A trade satisfies that Any-of rule if at least one selected Any-of concept is present.
- Tag concepts do not contribute to required-rule count or adherence.
- A present selected Veto concept increments veto count.
- Adherence = rules met / required rules; blank when no required rules.
- Plan followed = adherence ≥ FollowThr AND veto count = 0 AND mistake tag is blank or `None`.
- Ticked concepts not selected by the playbook are counted separately as extra concepts; they do not increase adherence.

## 5. Excursions

- MAE (R) and MFE (R) are direction-aware excursion distances divided by risk per unit, floored at zero.
- Capture % is realized R / MFE only when both values are numeric and positive.
- The Data check formula flags inconsistent MAE/MFE but does not invalidate the trade.
- Target tests are based on the probability of MFE reaching a target. The workbook's stated interpretation is optimistic because MFE alone does not establish that target occurred before the stop.

## 6. Equity, drawdown, and streaks

- Dashboard inclusion = date-range inclusion plus optional playbook, phase, and status filters.
- Cumulative P/L adds a row's net P/L only when it is included by the dashboard filter.
- Equity = starting balance + cumulative filtered P/L.
- Peak equity = running maximum of starting balance, previous peak, and current equity.
- Drawdown = current equity − peak equity (non-positive in the workbook helper column).
- Drawdown % = drawdown / peak equity; formula returns zero on division error.
- Workbook display precision: Trade Log equity, peak equity, and monetary drawdown use 2 decimals; Trade Log drawdown % uses 1 decimal. Dashboard max drawdown amount and current/peak equity use 2 decimals; max/current drawdown percentages use 1 decimal. Equity chart feed/axis use whole numbers; drawdown chart feed uses 1 decimal percent while its axis uses whole percent. These are display-only differences; calculations and persistence retain full Decimal precision.
- Streak is a signed consecutive win/loss count for included rows; BE resets to zero; excluded rows carry the previous streak forward.
- Trade-log order matters.

## 7. Time and aggregation

- Weekday numbering uses Monday = 1.
- Week start is Monday.
- Entry hour is extracted from logged entry time.
- Session is selected by approximate match against ascending session start hours in Settings; first start hour must be 0.
- Missing entry time is a warning and is skipped in time analysis.
- Daily and weekly trade counts are computed over dashboard-included records.

## 8. Statistical t-stat and verdict

- Playbook t-stat is based on the sample standard deviation of R: mean R divided by (sample standard deviation / sqrt(n)).
- The workbook leaves t-stat blank below 3 trades and when sample variance is zero.
- The verdict first requires minimum sample size (default 30).
- Positive edge requires positive average R and profit factor > 1, or the workbook's non-numeric no-loss PF state.
- t-stat ≥ 2 changes the positive verdict to “Positive edge – significant”; otherwise it is “Positive, not yet significant”.
- Failing the positive-edge condition returns “No edge / negative”.
- This is a workbook rule of thumb, not a formal guarantee of statistical significance.

## 9. Dashboard filter distinction

- Trade Log BM represents date-range inclusion.
- BN adds playbook, phase, and status filters.
- Playbook summary formulas use date-range inclusion, not the complete BN filter.
- The Dashboard itself states that playbook / phase / Taken-vs-Missed tables are exceptions to the selected filters.
- The first-pass audit maps which helper columns are filtered; each Dashboard section still needs formula-by-formula confirmation.

## 10. Formula parity gate

Before implementation, complete `WORKBOOK_FORMULA_AUDIT.md` and create independent reference fixtures for:
- Long/Short, win/loss/BE.
- Both P/L modes, including fees behavior.
- Concept role combinations and veto/mistake behavior.
- Invalid vs warning-only rows.
- Filtered equity/drawdown/streaks.
- Sample variance, zero variance, no-loss PF, and verdict thresholds.
- Dashboard filter exceptions and target tests.


## T-statistic compatibility and presentation (owner-approved D-018)

Calculation: mean(R) / (sample standard deviation(R) / sqrt(n)). Preserve the workbook's two display conventions exactly:

- Dashboard: return/display numeric 0 when fewer than two included trades or sample standard deviation is zero.
- Playbooks: display blank when fewer than three trades or sample variance is zero.

These differences are intentional compatibility requirements unless the owner later approves a change. Do not unify the two behaviors. In explanatory UI text, describe |t| ≥ 2 as a rule-of-thumb indicator only. It is not proof of a genuine edge and should not be described as proof that results are statistically distinguishable from luck. Keep the workbook's approximately 30+ trade recommendation as sample-size context, not a reliability guarantee.


## 11. Independent reference vectors

The hand-calculable fixtures and expected values are specified in [Calculation Reference Vectors](CALCULATION_REFERENCE_VECTORS.md). These are specifications, not executed tests. The Python Decimal engine must be tested against the literal expected outputs before formula parity can be claimed. The vector document records independent expected values; the approved Decimal/date/time implementation policy is now D-020 in `DECIMAL_DATE_TIME_POLICY.md`.


## 12. Approved Decimal, rounding, and date/time policy (D-020)

The owner approved the complete policy in [DECIMAL_DATE_TIME_POLICY.md](DECIMAL_DATE_TIME_POLICY.md) on 2026-11-25. Parse and persist financial values losslessly as Decimal-derived canonical decimal values; never use binary floating point for domain calculations or API numeric inputs. Do not round intermediate calculations. Apply `ROUND_HALF_UP` only to presentation using workbook-equivalent field precision: prices/excursions 2–5 decimals, size 2–4, fees 2, monetary P/L/risk 2, and R 2. Negative fees are invalid; zero is allowed. Currency mode requires size > 0; R-only mode does not. Trade date is date-only ISO and strictly later than 2000-01-01; entry time is a separate local wall-clock value, not UTC-converted. API decimals are JSON strings. See the policy document for boundary tests and remaining display-format audit work.


## 8. Phase 07 implementation status — 2026-11-27

The first single-Trade calculation layer is authored in `backend/app/calculations.py`. It implements the formulas in Sections 1–2 using Python `Decimal`, with literal test expectations from V-PL-01 through V-PL-09 in `backend/tests/test_calculations.py`. No intermediate/display rounding is performed.

This is a pure calculation function, not a statistical eligibility evaluator. It does not yet consume the Phase 06 diagnostics response, and it does not implement excursions, target tests, adherence, aggregates, or Dashboard behavior. Tests are authored but have not yet been run; production parity is not established.



## 13. Phase 07 statistical eligibility boundary

The calculation domain exposes a pure eligibility gate that consumes the Phase 06
diagnostics object. A Trade is included in all-statistics calculations only when
its `exclusions` list is empty. Warning-only diagnostics and analysis-specific
omissions (such as missing entry time) do not exclude the Trade from general
statistics. The gate does not use the seven-field `draft.is_incomplete` helper
or trust the derived `has_exclusions` convenience boolean.

`calculate_trade_if_eligible` returns no calculation for an excluded Trade and
delegates to the pure single-Trade calculator otherwise. The Trade/API
serialization layer is not changed by this domain-only slice. Per-analysis
omissions still need to be applied by the relevant time/session analysis.



## 14. Persisted Trade calculation orchestration — Phase 07

The Trade serialization path now applies the Phase 06 `diagnostics.exclusions` list through the pure eligibility gate before invoking the Decimal single-Trade calculator.

- `statistical_eligibility.all_statistics` is true exactly when the exclusions list is empty. Warnings do not affect this decision.
- `statistical_eligibility.time_of_day` additionally requires that the diagnostics contain no `time_of_day` analysis omission. Missing entry time therefore affects only that analysis.
- `calculation` is null for an excluded record. Eligible records expose exact Decimal strings for risk per unit, risk amount, gross P/L, net P/L, R multiple, outcome, and value-per-point. R-only value-per-point is null.
- Current persisted Settings and instrument multipliers are used. Currency mode retains the documented multiplier-1 fallback for unconfigured symbols; R-only ignores size, fees, and multipliers.
- Calculations are derived during serialization and are not written to the database. Existing incomplete/invalid journal records remain readable and editable.
- API regression tests are authored for the integration boundary; owner-run verification is pending. This does not complete excursion, adherence, aggregate, or Dashboard calculations.


## 15. Phase 07 excursion and target calculation implementation — 2026-11-27

The pure Decimal domain layer now includes:

- MAE (R): Long `max(Entry − MAE price, 0) / risk per unit`; Short `max(MAE price − Entry, 0) / risk per unit`.
- MFE (R): Long `max(MFE price − Entry, 0) / risk per unit`; Short `max(Entry − MFE price, 0) / risk per unit`.
- Capture: realized R / MFE R only when both are positive; otherwise unavailable. No temporal ordering is inferred.
- Target test: eligible population is included Trades with recorded numeric MFE R ≥ 0; reached count uses inclusive MFE R ≥ target; reach probability is reached / eligible; estimated expectancy is `P × target − (1 − P) × 1R`. A target with no eligible MFE population has no result.

Implementation is authored in `backend/app/calculations.py`; literal V-EX tests are authored. Owner execution remains pending. No API serialization or Dashboard integration is claimed.


## Phase 07 excursion and target-test verification — 2026-11-27

Owner-reported Windows 10 local verification passed for backend Ruff, the focused calculation test module, and the full backend suite at `phase-07` HEAD `e0d366fc9a2223649f73b6b9b0f3108956cbce10`. One expected Windows skip: `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). This is not CI; GitHub Actions remains paused. See `TEST_RESULTS.md` for the evidence record. Excursion/target domain functions are verified; API integration, adherence, aggregates, and Dashboard remain pending.


## Phase 07 Playbook adherence and D-033 implementation — 2026-11-27

The pure adherence evaluator and Trade API response are now authored. Per Trade:

- Each selected `REQUIRED` Concept is one required rule.
- All selected `ANY_OF` Concepts form one rule; it is met when at least one is present.
- `TAG` Concepts do not affect the denominator or rules met.
- Present selected `VETO` Concepts increment veto count and prevent plan-followed.
- Present Concepts outside the Playbook selection increment extra-concept count only.
- Adherence is rules met / required rules; it is null when there are no required rules.
- Plan-followed requires non-null adherence at or above the Settings threshold, zero vetoes, and a blank or `None` mistake tag. No-rule Playbooks are not automatically followed.

D-033 is implemented by comparing Trade `created_at` to selected Concept `archived_at`. If the Trade was created at or after the archive timestamp, that Concept is omitted from the Trade's active rule set. Trades created before the timestamp retain the selected relationship in historical calculations. Restoring a Concept clears `archived_at`; current-configuration recalculation then includes the relationship for all Trades. Relationships and persisted Trade Concept presence are never rewritten by this calculation.

**Verification:** implementation and tests authored; owner-run Ruff/pytest execution is pending. See `TEST_RESULTS.md`.


## Phase 07 adherence and D-033 verification — 2026-11-27

Owner-reported Windows 10 verification passed backend Ruff, focused calculation tests, focused Trade API tests, and the full backend suite at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. One expected skip remains for POSIX permission semantics at `backend/tests/test_database_paths.py:72`. The pure adherence evaluator, per-Trade API response, and D-033 archive-interval/restore behavior are locally verified. This is not CI; GitHub Actions remains paused. Ordered aggregates and remaining Phase 07 performance calculations are not implied to be complete.


## 16. Ordered equity, drawdown, and streak implementation

The pure calculation domain now exposes `calculate_equity_curve`. It consumes net P/L values and full-filter inclusion flags in persisted Trade Log sequence order. Starting from Settings starting balance, included rows add net P/L; excluded rows do not. Peak equity is the running maximum of starting balance and current equity. Monetary drawdown is equity minus peak; drawdown percentage is drawdown divided by peak, with no intermediate rounding. Signed streak is positive for consecutive wins, negative for consecutive losses, and zero for break-even; excluded rows carry the previous streak. Literal vectors V-EQ-01 and V-EQ-02 specify expected outputs. Owner-run verification is pending; this function is not yet wired to an API aggregate or Dashboard.


## Phase 07 ordered equity/drawdown/streak — owner verification — 2026-11-27

The owner reports that the requested Windows 10 PowerShell verification passed at exact `phase-07` HEAD `0dfe26cc1c78be3d5585e3761edc2ffa67cbf1c6`: `python -m ruff check backend`, `python -m pytest backend/tests/test_calculations.py -v`, and `python -m pytest backend/tests -v`. The full backend suite reported one expected skip at `backend/tests/test_database_paths.py:72` because that test covers POSIX-only permission semantics; this is expected on Windows and is not a failure. This verifies the ordered equity, running peak, drawdown/drawdown percentage, filtered-row carry-forward, and signed win/loss/break-even streak behavior covered by V-EQ-01/V-EQ-02 and the added input-validation tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Phase 07 remains in progress; broader aggregate metrics, Dashboard analytics/rendering, backup/import/export, and release packaging remain outstanding.


## 17. Phase 07 core aggregate calculation layer — authored 2026-11-27

The pure Decimal domain now includes `calculate_trade_aggregates` for an already-eligible, fully filtered Trade population supplied in persisted Trade Log order. The caller remains responsible for applying the full Dashboard filter and Phase 06 statistical eligibility; the aggregate function does not filter or sort records.

The result includes:
- Trade count, wins, losses, and breakeven; win rate uses all included Trades as the denominator, so breakeven is not a win.
- Gross profit as the sum of positive net P/L, gross loss as the absolute sum of negative net P/L, net P/L, average net P/L, and average R (expectancy in R).
- Profit factor as a Decimal when gross loss is positive; the workbook text state `no losses` when gross profit is positive and gross loss is zero; an en dash when both gross profit and gross loss are zero.
- Days traded and daily win rate, based on each day's combined net P/L; a day is winning only when its daily total is positive.
- Return on starting balance, current equity/peak/drawdown, maximum drawdown amount/percentage, and recovery factor.
- Empty populations return zero totals and null rates/averages. Recovery factor is null when maximum drawdown is zero because the denominator is undefined.

All financial arithmetic remains Decimal and unrounded. Trade dates must be canonical date-only ISO strings; net P/L and R inputs must be finite Decimal values. Input order is preserved for equity and streak derivation. The function is pure domain logic and is not yet integrated into Trade API aggregation or Dashboard rendering.

**Status:** implementation and reference-vector regression tests are owner-verified locally on Windows 10 at exact `phase-07` HEAD `bd5bedbf7b19d96d00664a21b599ffcab6643731`; the owner reports all requested tests passed with one expected POSIX-permission skip. Individual command transcripts and pass counts were not supplied. This verifies the pure aggregate calculation layer only; persisted Trade/API integration and Dashboard rendering remain outstanding. See `CALCULATION_REFERENCE_VECTORS.md` and `TEST_RESULTS.md`.


## 18. Persisted Trade aggregate API integration — authored 2026-11-27

`GET /api/dashboard/aggregates` now integrates the pure aggregate calculator with persisted Trade records. The optional filters are stable `playbook_id`, inclusive `from_date` / `to_date`, `phase`, and `status`. All supplied filters combine, matching the workbook `tl_inc` population used by core profitability/edge, risk/reward, execution/behavior, plan-followed, adherence-band, and mistake-tag-cost sections. The query preserves ascending Trade `sequence`; Phase 06 diagnostics are recalculated through the existing Trade serializer, and only records with an empty all-statistics exclusion list enter the aggregate calculation. Current Settings starting balance is used. Financial outputs are exact Decimal strings; undefined/empty ratios retain the pure calculator's null or workbook special-state representation.

This is not the complete Dashboard calculation surface. The workbook's Playbook comparison, Phase comparison, and Taken-vs-Missed tables intentionally use date-range-only populations and must not inherit the full filter set. Other per-entity breakdowns and metric families also remain separate work. Dashboard rendering remains Phase 08.

**Status:** API/service and regression tests are owner-verified locally on Windows 10 at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`; backend Ruff, focused Trade API tests, and the full backend suite passed with one expected POSIX-permission skip. See `API_CONTRACTS.md`, `WORKBOOK_DASHBOARD_AUDIT.md`, and `TEST_RESULTS.md`.


## 18. Persisted Trade aggregate API integration — authored 2026-11-27

`GET /api/dashboard/aggregates` now integrates the pure aggregate calculator with persisted Trade records. The optional filters are stable `playbook_id`, inclusive `from_date` / `to_date`, `phase`, and `status`. All supplied filters combine, matching the workbook `tl_inc` population used by core profitability/edge, risk/reward, execution/behavior, plan-followed, adherence-band, and mistake-tag-cost sections. The query preserves ascending Trade `sequence`; Phase 06 diagnostics are recalculated through the existing Trade serializer, and only records with an empty all-statistics exclusion list enter the aggregate calculation. Current Settings starting balance is used. Financial outputs are exact Decimal strings; undefined/empty ratios retain the pure calculator's null or workbook special-state representation.

This is not the complete Dashboard calculation surface. The workbook's Playbook comparison, Phase comparison, and Taken-vs-Missed tables intentionally use date-range-only populations and must not inherit the full filter set. Other per-entity breakdowns and metric families also remain separate work. Dashboard rendering remains Phase 08.

**Status:** core persisted aggregate API and regression tests are owner-verified locally on Windows 10 at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`; the subsequent risk/reward and target-test extension is authored and awaits owner-run verification. See `API_CONTRACTS.md`, `WORKBOOK_DASHBOARD_AUDIT.md`, and `TEST_RESULTS.md`.


## 19. Persisted Trade aggregate API verification — 2026-11-27

The persisted Trade integration now has owner-reported Windows 10 verification at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`. Backend Ruff, the focused Trade API test module, and the full backend suite passed; the full suite reported one expected POSIX-only permission skip at `backend/tests/test_database_paths.py:72`. This verifies the service/route's integration of Phase 06 eligibility, combined Dashboard filters, persisted Trade ordering, and the pure aggregate calculator. It does not close the remaining Dashboard metric families, date-only comparison populations, per-entity breakdowns, or frontend rendering. This is local owner-reported evidence, not CI; GitHub Actions remains paused.



## 20. Dashboard risk/reward, excursion, and target-test metrics — authored 2026-11-27

The persisted aggregate endpoint now composes the existing pure `calculate_excursions` and `calculate_target_test` functions with the new pure `calculate_trade_risk_reward` aggregate.

For each included Trade, MAE and MFE are derived in R from the recorded excursion prices and the absolute Entry-to-initial-Stop distance. The same initial risk basis is used for long and short Trades. Excursion values are floored at zero; missing prices remain null. Winner capture is defined only when realized R and MFE R are both positive, as realized R / MFE R.

The risk/reward aggregate:
- Uses all included winning/losing Trades for average realized winner/loser R; a missing outcome side produces zero, matching the workbook's IFERROR(...,0) cells.
- Calculates realized reward/risk as average winner R / absolute average loser R; a zero losing average yields null (the workbook displays an en dash).
- Averages MAE/MFE only over Trades of the relevant outcome with that excursion recorded.
- Averages capture only over winners with defined capture.
- Calculates losing-trade MFE >=1R as count(MFE >=1R) / count(recorded losing MFE >=0R).
- Calculates winning-trade MAE >=0.5R as count(MAE >=0.5R) / count(recorded winning MAE >=0R).
- Counts Trades with both excursions recorded.

The target-test rows use the workbook's initial values 1R, 1.5R, 2R, 3R, and 4R. Eligible count is the number of included Trades with recorded MFE R >=0; reached count uses inclusive MFE R >= target; expectancy is P(reach) × target − (1 − P(reach)) × 1R. The output is an optimistic upper-bound guide only, not a realized-execution backtest and not evidence of target-before-stop ordering. The target ladder retains the five workbook defaults and appends every missing whole-number target from 5R through floor(maximum recorded MFE R) in the current combined Dashboard filter population.

All metrics use the same full combined Dashboard filter population and Phase 06 all-statistics eligibility as the core aggregate endpoint. Missing entry time is not a general-statistics exclusion. Decimal calculations remain unrounded; API Decimal values are strings or null.

**Status:** implementation and regression tests authored; owner-run Ruff and pytest verification pending. Dashboard presentation remains Phase 08.


## 21. Dashboard risk/reward and target-test API — owner verification — 2026-11-27

The pure risk/reward aggregation, recorded MAE/MFE denominators, winner capture, excursion-threshold ratios, and five workbook-default MFE target rows are integrated into `GET /api/dashboard/aggregates`. The owner reports the full backend pytest suite passed on Windows 10 at exact `phase-07` HEAD `8139f8910213358dbb12afb3ae4a9fdb83b2a326`: **159 passed, 1 skipped, 0 failed**. The expected skip is the POSIX-only permission test at `backend/tests/test_database_paths.py:72`. The corrected fixed-point Decimal expectancy representation is covered by the passing suite. This is local owner-run verification, not CI; GitHub Actions remains paused. Ruff was not reported for this checkpoint. See `TEST_RESULTS.md`.


## 22. Dashboard execution and behaviour metrics — authored 2026-11-27

The new pure `calculate_execution_behavior` function accepts an already-filtered, all-statistics-eligible population in persisted Trade sequence order. It computes execution KPIs, daily/weekly activity, streaks, plan-followed comparison, adherence bands, and mistake-tag performance.

Daily P/L is grouped by ISO trade date; weekly counts use Monday-based week starts. Day win rate is positive-net-P/L days divided by days traded. Daily/weekly over-limit counts use current `SettingsProfile.max_trades_day` and `max_trades_week`. Consecutive win/loss streaks are evaluated in persisted sequence order; break-even resets the streak. Adherence bands use the workbook thresholds: >=0.9999, [0.75,0.9999), [0.5,0.75), and [0,0.5). Plan-followed comparison excludes records with unavailable plan-followed state; adherence bands exclude unavailable adherence. Per-tag rows use the configured Settings mistake-tag list including reserved `None` for clean Trades.

The API passes only Trades already included by the same combined Dashboard filters and Phase 06 all-statistics eligibility used by core metrics. Decimal performance values are serialized as strings; undefined values remain null. Implementation and regression tests are authored; owner-run verification is pending.


## 23. Dashboard execution and behaviour calculations — owner verification — 2026-11-27

The execution/behaviour calculation functions and persisted aggregate API integration are owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: **161 passed, 1 skipped, 0 failed**. The expected skip is the POSIX-only permission test at `backend/tests/test_database_paths.py:72`. The test suite covers the implementation described in section 22, including workbook adherence-band boundaries, day/week aggregation, streak handling, plan-followed comparisons, and configured mistake-tag output. Ruff remains unconfirmed because the clean post-fix result was not supplied. This is local owner-run pytest evidence, not CI.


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


## Phase 07 per-entity Dashboard calculation/API verification — 2026-11-27

The per-entity breakdown calculation and persisted `GET /api/dashboard/aggregates` integration are owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `28a42353ba81928b32b0d1f70ee4276759c83de1`: **170 passed, 1 skipped, 0 failed** in 11.47 seconds. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). This verifies the regression tests for configured instrument rows, LONG/SHORT groups, Concept present/not-present contribution, session boundaries, weekday and entry-hour grouping, combined Dashboard filters, and missing-entry-time handling. Ruff was not reported in this checkpoint and is not claimed. This is local owner-run evidence, not CI; GitHub Actions remains paused. The complete Phase 07 reference-vector/exit audit is still open; Dashboard presentation remains Phase 08.


## 14. Core Dashboard profitability and statistical metrics

The pure aggregate calculator and `GET /api/dashboard/aggregates` use the already filtered, Phase 06 all-statistics-eligible population. The workbook formulas in Dashboard rows 9–15 are preserved:

- Average win and average loss magnitude use only positive and negative net P/L rows respectively; a missing side returns numeric zero.
- Payoff ratio is average win divided by average loss magnitude; when average loss is zero, the workbook displays an en dash.
- Currency expectancy is win rate × average win − loss rate × average loss. Break-even Trades remain in the total-trade denominator but contribute to neither win nor loss rate. The implementation uses the algebraically equivalent `(gross profit − gross loss) / trade count` form to avoid repeating intermediate divisions and keep currency expectancy equal to the average-net-P/L cross-check under Decimal arithmetic.
- Largest win/loss use MAXIFS/MINIFS over the entire included population, not winner/loser-only subsets. Empty population returns zero for these source formulas.
- Average R and sample standard deviation of R use the same filtered population. STDEV is sample standard deviation (n−1).
- Dashboard t-stat is signed mean R divided by (sample standard deviation / square root of included count). It returns numeric zero for fewer than two included Trades or zero standard deviation. This differs intentionally from Playbook comparison t-stat behavior.
- The Dashboard sample indicator compares included count with `SettingsProfile.min_trades_playbook` (source `MinSample`, default 30) and exposes the count/minimum label. This is a sample-size context indicator, not a reliability guarantee.

All numeric API values are serialized as fixed-point Decimal strings. Empty-population values follow the source formulas where they return zero; the API retains null for undefined aggregate expectancy/average fields where no population exists. See `WORKBOOK_DASHBOARD_AUDIT.md`, `WORKBOOK_FORMULA_AUDIT.md`, and V-FL-03 / V-ST-01–03.


## Phase 07 approved dynamic MFE target ladder — 2026-11-27

The owner approved retaining the workbook's five defaults (1R, 1.5R, 2R, 3R, 4R) and appending every missing integer target from 5R through floor(highest recorded MFE R). A highest MFE of 7.76R adds 5R, 6R, and 7R; a highest MFE of 6.4R adds 5R and 6R.

The maximum comes from the current combined date/Playbook/Phase/Status Dashboard population after Phase 06 all_statistics eligibility, matching tl_inc. Missing and negative MFE do not contribute. Targets are unique, cumulative within that population, and sorted ascending. Inclusive reach (MFE >= target) and optimistic expectancy remain unchanged. No Settings persistence or migration is required. Changing Dashboard filters can change the derived maximum and target list.

The target test remains an optimistic MFE-frequency estimate and does not establish target-before-stop ordering. Pure calculation and API regressions are authored; owner-run Windows 10 verification is pending.


## Phase 07 equity/drawdown series and API contract — 2026-11-27

The ordered equity calculation is also exposed to Phase 08 through `GET /api/dashboard/aggregates` → `metrics.equity_curve`. Each point has a contiguous one-based `trade_index`, exact fixed-point Decimal-string `equity`, and exact fixed-point Decimal-string `drawdown_pct`. The series is derived from the same combined Dashboard filter population after Phase 06 `all_statistics` eligibility and follows persisted Trade order. Ineligible rows do not contribute or advance the index; an empty population returns an empty list. The equity chart uses `equity`; the drawdown chart uses `drawdown_pct`. API values remain unrounded; chart-axis whole-number/whole-percent display formatting belongs to Phase 08 and must not alter calculation values.

The API implementation was added in commit `cc96d33f863a343926bd8d62e4b189ccac9b7bed` and dedicated regressions in `9f5203db25bff296ac2321822431d0ae73e7c38a`. The latest owner-run Windows 10 full backend suite (**190 passed, 1 expected POSIX-permission skip**) and Ruff result at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf` predate those commits and do not verify the new chart-series endpoint. This new slice is awaiting owner-run verification; GitHub Actions remains paused.
