# Calculation Reference Vectors

**Current verification update (2026-11-27):** The latest owner-run Windows 10 full backend suite before the equity/drawdown API addition passed with **190 passed, 1 expected POSIX-permission skip, 0 failed**, and backend Ruff passed. It includes the direct V-AG-02, V-FL-04, and V-ST-05 tests, but predates the later equity/drawdown API and dedicated regression commits. See the current evidence record in `TEST_RESULTS.md` and the Phase 07 audit. The older dated status notes below are historical checkpoints and are superseded by this update.

**Status (2026-11-27):** This remains an independent expected-value specification and an open Phase 07 exit gate. The owner-reported full backend suite passed at code HEAD `56fd1cdc05bf052617cb3eb886dbc0a5912672a5` (181 passed, 1 expected Windows skip). A source-to-test audit identified missing direct assertions for the original V-AG-02 row-by-row equity sequence, V-FL-04's complete eight boundary times, and V-ST-05's negative-mean signed t-stat/verdict. Those direct regressions have now been authored; they are **not yet owner-run**. The audit also reconciles the duplicated equity-vector IDs by naming the later filtered-equity fixtures V-EQ-01/V-EQ-02. The mapping below is the current one-to-one traceability index. Do not close Phase 07 until the updated tests pass locally at an exact HEAD and all source semantics are reviewed.  
**Source of truth:** `Trading_Playbook_Case_Study_Main.xlsx`, transcribed formula behavior, and owner-approved decision D-018.  
**Purpose:** Establish hand-calculable expected values before implementing the Python Decimal calculation engine.

This document is deliberately independent of implementation code. Tests must encode these literal expected values rather than calculate their own expected results by calling production functions.

## 1. Conventions used by the fixtures

- All prices and monetary amounts below are exact decimal inputs.
- Do not round intermediate calculations to display precision. The owner-approved lossless Decimal storage and display-only ROUND_HALF_UP policy is D-020 in `DECIMAL_DATE_TIME_POLICY.md`. Tests should compare exact Decimal values where the formula yields a terminating decimal, and use an explicitly documented tolerance only for irrational results such as square roots.
- Initial stop is the historical 1R basis. A later stop movement must not rewrite it.
- Direction-adjusted movement is `exit - entry` for Long and `entry - exit` for Short.
- A valid Long has `stop < entry`; a valid Short has `stop > entry`.
- A trade is a Win when net P/L > 0, Loss when net P/L < 0, and BE when net P/L = 0.
- Unless a fixture says otherwise, use a valid date, configured playbook, symbol, direction, entry, stop, and exit.
- Currency-mode multipliers are user settings, not universal broker contract specifications.

## 2. Single-trade calculation vectors

### V-PL-01 — R-only Long winner

Settings: mode = R only; assumed risk = 200.

Trade: Long; entry = 100; initial stop = 95; exit = 110; size = 2; fees/slippage = 999; symbol multiplier (if present) = 10.

Expected:
- Risk per unit = 5.
- Price movement = +10.
- R = +2.
- Risk amount (1R) = 200.
- Gross P/L = +400.
- Net P/L = +400.
- Result = Win.

The size, fees/slippage, and symbol multiplier must have no effect in R-only mode.

### V-PL-02 — R-only Short winner

Settings: mode = R only; assumed risk = 200.

Trade: Short; entry = 100; initial stop = 105; exit = 90.

Expected:
- Risk per unit = 5.
- Direction-adjusted movement = +10.
- R = +2.
- Gross P/L = net P/L = +400.
- Result = Win.

This is the direction-symmetry regression for V-PL-01.

### V-PL-03 — R-only Long full-risk loss

Settings: mode = R only; assumed risk = 200.

Trade: Long; entry = 100; stop = 95; exit = 95.

Expected:
- R = -1.
- Gross P/L = net P/L = -200.
- Result = Loss.

### V-PL-04 — R-only breakeven

Settings: mode = R only; assumed risk = 200.

Trade: Long; entry = 100; stop = 95; exit = 100.

Expected:
- R = 0.
- Gross P/L = net P/L = 0.
- Result = BE, not Win.
- Win-rate numerator must not include this trade.

### V-PL-05 — Currency P/L Long winner with fees

Settings: mode = Currency P/L; symbol multiplier = 10.

Trade: Long; entry = 100; stop = 95; exit = 110; size = 2; fees/slippage = 3.

Expected:
- Risk per unit = 5.
- Risk amount = 5 × 2 × 10 = 100.
- Gross P/L = (10 / 5) × 100 = 200.
- Net P/L = 200 − 3 = 197.
- R = 197 / 100 = 1.97.
- Result = Win.

### V-PL-06 — Currency P/L Short winner with fees

Settings: mode = Currency P/L; symbol multiplier = 10.

Trade: Short; entry = 100; stop = 105; exit = 90; size = 2; fees/slippage = 3.

Expected:
- Risk amount = 100.
- Gross P/L = 200.
- Net P/L = 197.
- R = 1.97.
- Result = Win.

### V-PL-07 — Fees turn gross profit into net loss

Settings: mode = Currency P/L; symbol multiplier = 10.

Trade: Long; entry = 100; stop = 95; exit = 100.1; size = 2; fees/slippage = 3.

Expected:
- Risk amount = 100.
- Gross P/L = (0.1 / 5) × 100 = 2.
- Net P/L = 2 − 3 = -1.
- R = -0.01.
- Result = Loss, even though gross P/L is positive.

### V-PL-08 — Unknown symbol fallback

Settings: mode = Currency P/L; symbol has no configured multiplier.

Trade: Long; entry = 100; stop = 95; exit = 110; size = 2; fees = 0.

Expected:
- Value/point falls back to 1.
- Risk amount = 5 × 2 × 1 = 10.
- Gross/net P/L = 20.
- R = 2.
- The record remains counted and receives the workbook's unknown-symbol warning.

### V-PL-09 — Assumed risk setting scales only R-only money values

Use the V-PL-01 price path twice:
- At assumed risk 200: R = 2; net P/L = 400.
- At assumed risk 500: R = 2; net P/L = 1,000.

Expected: R is unchanged; monetary P/L scales linearly with assumed risk in R-only mode.

## 3. Excursion and target vectors

### V-EX-01 — Long MAE, MFE, and capture

Use V-PL-05 with MAE price = 97 and MFE price = 112.

Expected:
- MAE (R) = (100 − 97) / 5 = 0.6.
- MFE (R) = (112 − 100) / 5 = 2.4.
- Capture = realized R / MFE = 1.97 / 2.4 = 0.820833333333… (approximately 82.083333%).

### V-EX-02 — Excursion direction symmetry

Short trade: entry = 100; stop = 105; MAE price = 103; MFE price = 88.

Expected:
- Risk per unit = 5.
- MAE (R) = (103 − 100) / 5 = 0.6.
- MFE (R) = (100 − 88) / 5 = 2.4.

### V-EX-03 — Target test is MFE-frequency based

Four valid trades have MFE (R): 2.4, 1.2, 2.1, 0.5. Test target = 2R.

Expected:
- 2 of 4 trades reached at least 2R MFE (2.4R and 2.1R).
- Estimated hit probability = 0.5.
- Workbook target-test value = 0.5 × 2 − (1 − 0.5) × 1 = 0.5R.

Interpretation constraint: this is an optimistic MFE-based estimate. It does not prove the target was reached before the stop.

## 4. Aggregate metrics and ordered equity vectors

### V-AG-01 — Mixed outcomes

Five included R-only trades, assumed risk = 200, ordered R values: +2, -1, 0, +1, -1.

Expected:
- Trade count = 5.
- Wins = 2; losses = 2; breakeven = 1.
- Win rate = 2 / 5 = 40%.
- Gross profit = 400 + 200 = 600.
- Gross loss = 200 + 200 = 400.
- Profit factor = 600 / 400 = 1.5.
- Net P/L = +200.
- Average R / expectancy = (+2 − 1 + 0 + 1 − 1) / 5 = 0.2R.
- Average net P/L = 40.

### V-AG-02 — Equity, peak, and drawdown preserve log order

Use V-AG-01 with starting balance = 10,000.

Expected row-by-row:
| Trade | Net P/L | Equity | Peak equity | Drawdown |
|---:|---:|---:|---:|---:|
| 1 | +400 | 10,400 | 10,400 | 0 |
| 2 | -200 | 10,200 | 10,400 | -200 |
| 3 | 0 | 10,200 | 10,400 | -200 |
| 4 | +200 | 10,400 | 10,400 | 0 |
| 5 | -200 | 10,200 | 10,400 | -200 |

Expected maximum drawdown = 200. Maximum drawdown percentage = 200 / 10,400 = 1.923076923…%.

### V-AG-03 — Streak transitions

Use the ordered outcome sequence Win, Loss, BE, Win, Loss.

Expected signed streak after each row: +1, -1, 0, +1, -1. BE resets the streak to zero. An excluded-from-filter row carries the previous streak forward rather than resetting it.

### V-AG-04 — Profit-factor special states

- Positive gross profit and zero gross loss: workbook textual state = `no losses`; do not substitute a fabricated finite number.
- Zero gross profit and zero gross loss: workbook display state = en dash (`–`).
- Positive gross profit and positive gross loss: numeric gross profit / absolute gross loss.

### V-AG-05 — Recovery factor

Use V-AG-01 and V-AG-02: net profit = +200 and maximum drawdown magnitude = 200.

Expected recovery factor = net profit / maximum drawdown = 200 / 200 = 1.0. The denominator is the positive magnitude of maximum drawdown, not the signed negative drawdown value.

### V-AG-06 — Daily win rate aggregates by day, not by trade

Three distinct trading days have these included net P/L values:

| Day | Trade net P/L values | Daily net P/L | Winning day? |
|---|---:|---:|---|
| Monday | +100, -20 | +80 | Yes |
| Tuesday | +50, -50 | 0 | No |
| Wednesday | -10 | -10 | No |

Expected:
- Days traded = 3.
- Winning days = 1.
- Daily win rate = 1 / 3 = 33.333333…%.
- Tuesday is not a winning day even though one trade on that day was profitable.

## 5. Playbook adherence vectors

### V-PB-01 — Required + Any-of + Tag + Veto

Configured playbook selects:
- C01 Required.
- C02 and C03 Any-of (together one rule).
- C15 Tag.
- C13 Veto.

Trade marks C01, C03, C13, and C15 present; C02 absent.

Expected:
- Required-rule count = 2 (C01 and the single Any-of group).
- Rules met = 2.
- Adherence = 2 / 2 = 1.
- Veto count = 1.
- Tag presence does not change adherence.
- Plan followed = false because a veto is present, even though adherence meets the threshold.

### V-PB-02 — Missing Any-of group

Use the same playbook, but neither C02 nor C03 is present; C01 is present; veto is absent.

Expected:
- Required-rule count = 2.
- Rules met = 1.
- Adherence = 0.5.
- Any-of group counts once, not once per selected concept.

### V-PB-03 — Tag and extra concepts

A selected Tag concept may be ticked without changing required-rule count or adherence. A ticked concept not selected by the playbook increments the separate “ticked outside playbook” count and does not increase adherence.

### V-PB-04 — No required rules

A playbook with no Required or Any-of rule has blank adherence in workbook semantics and receives the no-required-rules warning. Do not return adherence = 1 or count it as automatically followed.

### V-PB-05 — Mistake tag blocks plan-followed

When adherence meets the threshold and veto count is zero:
- Blank mistake tag or `None` → plan-followed = true.
- Any other configured mistake tag → plan-followed = false.

## 6. Validation, inclusion, and filters

Each item below requires a positive and negative regression test:

| Case | Expected behavior |
|---|---|
| Missing date, symbol, direction, playbook, entry, stop, or exit | Invalid; excluded from statistics |
| Stop equals entry | Invalid; excluded |
| Long stop above or equal to entry | Invalid; excluded |
| Short stop below or equal to entry | Invalid; excluded |
| Unknown playbook | Invalid; excluded |
| Date includes a time component | Invalid; excluded; entry time belongs in its separate field |
| Missing size in Currency P/L mode | Invalid; excluded |
| Missing size in R-only mode | Does not invalidate |
| Blank status | Normalize to Taken |
| Missed status | Valid setup still contributes to playbook edge |
| Missing phase | Warning; still counted |
| Missing entry time | Warning; still counted in general metrics, omitted from time-of-day analysis |
| Unknown symbol in Currency mode | Multiplier defaults to 1; warning; still counted |
| Inconsistent MAE/MFE | Warning; does not invalidate |
| Missing evidence links | Warning; does not invalidate |

### V-FL-01 — Playbook edge versus execution status

Create two otherwise valid records for one playbook, one Taken and one Missed, both inside the date range.

Expected:
- Playbook performance sample includes both records.
- A Dashboard status filter set to Taken includes only the Taken record in sections using the complete Dashboard filter.
- The Playbook summary and the Playbook / Phase / Taken-vs-Missed comparison tables preserve their documented date-only filter behavior and do not inherit the selected status, phase, or playbook filters.

### V-FL-02 — Filtered equity and streaks

Given a mixed log, only rows passing the full Dashboard filter contribute to cumulative filtered P/L and equity. Non-included rows do not add P/L; the streak helper carries its prior value across non-included rows. Preserve source log order.

### V-FL-03 — Largest win/loss use the filtered included population

Suppose `tl_inc` includes four trades with net P/L values +120, -45, +30, and -80. Two other otherwise valid trades have +900 and -500 but are excluded by the selected Dashboard filter.

Expected:
- Largest win (MAXIFS-equivalent) = +120.
- Largest loss (MINIFS-equivalent) = -80.
- The excluded +900 and -500 values must not affect either result.
- The application computes these values directly over the same `tl_inc` population; it does not require an Excel formula engine.

### V-FL-04 — Session thresholds use local entry hour and inclusive lower bounds

Configured session start hours, in ascending order: Asia = 0, London = 7, New York = 13, After-hours = 21.

Expected classification:

| Local entry time | Hour used | Session |
|---|---:|---|
| 00:00 | 0 | Asia |
| 06:59 | 6 | Asia |
| 07:00 | 7 | London |
| 12:59 | 12 | London |
| 13:00 | 13 | New York |
| 20:59 | 20 | New York |
| 21:00 | 21 | After-hours |
| 23:59 | 23 | After-hours |

Classification uses the user's recorded local wall-clock time without UTC conversion. Missing entry time is omitted from session/hour analysis only.

## 7. Statistical vectors and D-018 display parity

Use sample standard deviation (denominator n − 1) for t-statistics.

### V-ST-01 — Exact t-stat threshold

R values = [1, 1, 4].

Expected:
- n = 3.
- Mean R = 2.
- Sample standard deviation = sqrt(3).
- t-stat = 2 / (sqrt(3) / sqrt(3)) = 2 exactly.
- The threshold comparison is inclusive. The Dashboard explanatory indicator uses the absolute value (`ABS(J15) >= 2`) under D-018; preserve the signed t-statistic so the direction of expectancy remains visible. The Playbooks verdict is a separate positive-edge gate described in V-ST-04.

### V-ST-02 — Below-threshold example

R values = [0, 1, 2].

Expected:
- n = 3.
- Mean = 1.
- Sample standard deviation = 1.
- t-stat = 1 / (1 / sqrt(3)) = sqrt(3) ≈ 1.732050808, below the inclusive threshold of 2.

### V-ST-03 — Zero variance and small samples

- Playbooks display blank t-stat when n < 3.
- Playbooks display blank t-stat when sample variance = 0, including [2, 2, 2].
- Dashboard displays numeric 0 when fewer than 2 included trades or sample standard deviation is zero.
- Do not unify the Dashboard and Playbooks display behavior.

### V-ST-04 — Playbook verdict gate (source formula verified)

At the configured minimum sample size (default 30), the workbook verdict additionally requires positive average R and profit factor > 1, or the workbook's non-numeric no-loss PF state. Below minimum sample, return the workbook's “Too early” state. When the edge gates pass, the source formula uses the signed comparison `AG >= 2` for “Positive edge – significant”; otherwise it returns “Positive, not yet significant”. If the sample-size gate passes but expectancy/PF gates fail, it returns “No edge / negative”.

This signed comparison is intentional because the t-stat check is nested inside `AD > 0`. Do not replace it with `ABS(AG) >= 2`. The Dashboard uses a separate absolute-value indicator under D-018. The source formulas were re-opened and verified on 2026-11-25; see `WORKBOOK_FORMULA_AUDIT.md`.

### V-ST-05 — Negative mean, signed t-stat, and absolute indicator

R values = [-1, -1, -4]. Configure `MinSample = 3` for this focused verdict-branch fixture.

Expected:
- n = 3; mean R = -2.
- Sample variance = 3; sample standard deviation = sqrt(3).
- Signed t-statistic = -2 exactly.
- Dashboard absolute-value indicator: `ABS(t) = 2`, so the D-018 rule-of-thumb threshold is met, but the sign is negative and must not be described as a positive edge or proof of a genuine edge.
- Playbooks verdict: **No edge / negative**, because average R is not positive, even though `AG >= 2` is false and `ABS(AG) >= 2` is true.
- With the default `MinSample = 30`, the same three-trade fixture instead returns the earlier “Too early (3/30 trades)” branch; the configured threshold is deliberately set to 3 here to exercise the negative-edge branch.

## 8. Dashboard filter and aggregation regression set

- Date range is inclusive at both ends.
- Full Dashboard filter = date range + optional playbook + phase + status.
- Date-only helper is separate from the full filter.
- Playbook / Phase / Taken-vs-Missed comparison tables honor date range but intentionally ignore playbook, phase, and status selections.
- Weekday numbering is Monday = 1; week starts Monday.
- Session selection uses the configured ascending start-hour thresholds in the user's logged time zone; first threshold must be 0.
- Missing entry time is omitted from hour/session metrics only.
- Daily win rate counts days with positive net P/L divided by days traded; a day with zero or negative net P/L is not a winning day.

## 9. Implementation gate and remaining policies

D-020 has approved Decimal input parsing, lossless canonical numeric persistence, no intermediate rounding, display-only ROUND_HALF_UP, fee/size boundaries, and date/time/API semantics. These policies are specified in `DECIMAL_DATE_TIME_POLICY.md` and must be implemented with regression tests. The remaining import/export gate is exact canonical content equality and malformed duplicate-UUID handling; these are separate from calculation precision.

The workbook's formulas and display quirks remain authoritative. Any proposed correction must be recorded separately and approved before changing behavior.

## 10. Test execution status

These vectors remain the independent expected-value specification. The production Decimal calculation engine and backend test harness exist. Earlier vector families have owner-reported test evidence at their respective checkpoints. The latest direct audit additions for V-AG-02, V-FL-04, and V-ST-05 are owner-verified by the full backend suite at exact `phase-07` HEAD `ef04f1729134482c4137926f4c796411c039a5aa` (184 passed, 1 expected Windows POSIX-permission skip). The mapping below distinguishes implemented test coverage from verification evidence; Ruff was not supplied for that latest checkpoint.


## 11. Approved presentation for excursion diagnostics (D-019)

Preserve the workbook's G23 and J23 numeric formulas exactly. In the application, use these labels:
- **Losers with MFE ≥1R** — share of losing trades with recorded MFE whose MFE reached at least 1R.
- **Winners with MAE ≥0.5R** — share of winning trades with recorded MAE whose MAE reached at least 0.5R.

Do not use “first”, “before reversing”, or other temporal claims. MAE/MFE extrema do not encode the order of price events. This wording decision is approved in D-019.


## 12. Approved display precision and boundary tests (D-020)

Use the exact input/storage/display rules in `DECIMAL_DATE_TIME_POLICY.md`. The owner approved:
- Lossless Decimal parsing and persistence, including values with more decimal places than the workbook's display format.
- No rounding of intermediate calculations; `ROUND_HALF_UP` only for display.
- Prices/excursions 2–5 decimals; size 2–4; fees 2; monetary P/L/risk/equity/peak/drawdown 2; R 2; drawdown percentages 1 decimal in Trade Log/Dashboard.
- Equity chart feed/axis whole-number display and drawdown chart axis whole-percent display, without mutating stored or calculated values.
- Fees must be non-negative; Currency mode requires size > 0; R-only mode does not require size.
- Date-only ISO trade date strictly after 2000-01-01 and separate local wall-clock entry time, with no UTC conversion. API decimals are JSON strings.

The D-020 boundary and round-trip cases are required regression tests, not evidence of tests already run.


## 13. Phase 07 V-EX test authoring status — 2026-11-27

The following literal vectors now have corresponding authored backend tests in `backend/tests/test_calculations.py`:

- V-EX-01: Long MAE/MFE and capture.
- V-EX-02: Short direction symmetry.
- V-EX-03: Four-trade MFE-frequency target test at 2R.

Additional authored boundary tests cover missing excursions, zero-floor excursions, target equality, numeric MFE denominator selection, empty eligible populations, and invalid target/input types. These tests have not yet been executed by the owner. This does not establish production calculation parity. Aggregate, adherence, filter, and statistical vector families remain pending.


## V-EX execution verification — 2026-11-27

The owner reports backend Ruff, `backend/tests/test_calculations.py`, and the full backend suite passed on Windows 10 at exact `phase-07` HEAD `e0d366fc9a2223649f73b6b9b0f3108956cbce10`. V-EX-01, V-EX-02, V-EX-03 and the authored excursion/target boundary tests are therefore owner-verified locally. The full suite had one expected skip at `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). Exact pass counts and runtime versions were not supplied. This is local verification, not CI; GitHub Actions remains paused and was not triggered. API serialization, aggregates, and Dashboard integration remain pending.


## V-PB-06 — Archived Required Concept and D-033 interval

Use a Playbook with two selected REQUIRED Concepts, C01 and C02. C01 receives `archived_at = 2026-11-27T10:00:00+00:00`; C02 remains active. The Trade marks C02 present and C01 absent.

Expected for a Trade created before the timestamp:
- Required rules = 2; rules met = 1; adherence = 0.5; plan-followed is false at threshold 1.

Expected for a Trade created at or after the timestamp:
- C01 is omitted from the active rule set under D-033.
- Required rules = 1; rules met = 1; adherence = 1; plan-followed is true when no veto or mistake tag exists.

## V-PB-07 — Restore returns relationship to current configuration

After restoring C01, its `archived_at` is cleared. Current-configuration recalculation includes C01 again for all Trades, including Trades created during the former archive interval. With C01 absent and C02 present, required rules = 2, rules met = 1, adherence = 0.5, and plan-followed is false at threshold 1.

The pure and API regressions for V-PB-01 through V-PB-07 are owner-verified locally on Windows 10 at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`; see the verification entry below.


## V-PB and D-033 execution verification — 2026-11-27

The owner reports backend Ruff, focused calculation tests, focused Trade API tests, and the full backend suite passed on Windows 10 at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. This locally verifies the authored REQUIRED/ANY_OF/TAG/VETO, extra-concept, mistake-tag, threshold, no-required-rule, archive-boundary, and restore regression cases for V-PB-01 through V-PB-07. The full suite had one expected skip at `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). Exact pass counts and runtime versions were not supplied. This is local evidence, not CI; GitHub Actions remains paused.


## 16. Filtered equity, drawdown, and streak vectors

### V-EQ-01 — Filtered equity and streak sequence

Starting balance = 1,000. Supply Trade Log rows in their persisted sequence:

| Row | Net P/L | Included by full Dashboard filter? |
|---:|---:|---|
| 1 | +100 | Yes |
| 2 | -40 | Yes |
| 3 | +999 | No |
| 4 | -80 | Yes |
| 5 | 0 | Yes |
| 6 | +50 | Yes |
| 7 | -20 | Yes |

Expected per-row values:

| Row | Equity | Peak equity | Drawdown | Signed streak |
|---:|---:|---:|---:|---:|
| 1 | 1,100 | 1,100 | 0 | +1 |
| 2 | 1,060 | 1,100 | -40 | -1 |
| 3 | 1,060 | 1,100 | -40 | -1 |
| 4 | 980 | 1,100 | -120 | -2 |
| 5 | 980 | 1,100 | -120 | 0 |
| 6 | 1,030 | 1,100 | -70 | +1 |
| 7 | 1,010 | 1,100 | -90 | -1 |

The excluded +999 row must not change equity or streak. Its output carries forward the previous equity, peak, drawdown, drawdown percentage, and streak. Drawdown percentage is drawdown / peak equity without intermediate rounding. A break-even included Trade resets the streak to zero. Positive streaks count consecutive wins; negative streaks count consecutive losses.

### V-EQ-02 — New peak and recovery

Starting balance = 1,000; included net P/L sequence = +100, -50, +100.

Expected:
- Equity = 1,100; 1,050; 1,150.
- Peak equity = 1,100; 1,100; 1,150.
- Drawdown = 0; -50; 0.
- Signed streak = +1; -1; +1.



## Phase 07 ordered equity/drawdown/streak — owner verification — 2026-11-27

The owner reports that the requested Windows 10 PowerShell verification passed at exact `phase-07` HEAD `0dfe26cc1c78be3d5585e3761edc2ffa67cbf1c6`: `python -m ruff check backend`, `python -m pytest backend/tests/test_calculations.py -v`, and `python -m pytest backend/tests -v`. The full backend suite reported one expected skip at `backend/tests/test_database_paths.py:72` because that test covers POSIX-only permission semantics; this is expected on Windows and is not a failure. This verifies the ordered equity, running peak, drawdown/drawdown percentage, filtered-row carry-forward, and signed win/loss/break-even streak behavior covered by V-EQ-01/V-EQ-02 and the added input-validation tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Phase 07 remains in progress; broader aggregate metrics, Dashboard analytics/rendering, backup/import/export, and release packaging remain outstanding.


## 15. Phase 07 core aggregate implementation — 2026-11-27

`calculate_trade_aggregates` now has authored backend regressions for the mixed-outcome aggregate fixture and the existing special-state fixtures:

- Mixed outcomes: 5 trades; 2 wins, 2 losses, 1 breakeven; 40% win rate; gross profit 600; gross loss 400; profit factor 1.5; net P/L 200; average R 0.2; average net P/L 40.
- Profit-factor states: numeric ratio when losses exist; `no losses` when gains exist without losses; en dash when both gross profit and gross loss are zero; numeric zero when only losses exist.
- Recovery factor: the source fixture has net profit 200 and maximum drawdown magnitude 200, so recovery factor is 1.0.
- Daily win rate: Monday +80, Tuesday 0, Wednesday -10 produces 1 winning day out of 3 (33.333…%). A zero-P/L day is not a winning day.

The calculator accepts only an already-filtered and statistically eligible population in persisted order. Filtering and eligibility are caller responsibilities. Empty populations return null rates/averages; recovery factor is null when maximum drawdown is zero. The latter is the implementation's undefined-denominator representation and must be reconciled with the exact workbook cell behavior if a zero-drawdown fixture is available.

**Status: OWNER-VERIFIED LOCALLY — 2026-11-27.** The owner reports all requested tests passed on Windows 10 PowerShell at exact `phase-07` HEAD `bd5bedbf7b19d96d00664a21b599ffcab6643731`, with one expected skip for POSIX-only permission semantics at `backend/tests/test_database_paths.py:72`. The supplied message did not include individual command transcripts, pass counts, or runtime versions. This is local owner-reported evidence, not CI.

**Reference-label note:** The document currently reuses V-EQ-01/V-EQ-02 labels in the original aggregate family and the later ordered-equity section. The authored mixed-outcome and ordered-sequence tests target their respective literal tables; the duplicated labels should be reconciled in a separate documentation cleanup rather than silently renumbered in this implementation slice.


## Phase 07 core aggregate reference tests — owner verification — 2026-11-27

Owner-reported local Windows 10 PowerShell verification at exact `phase-07` HEAD `bd5bedbf7b19d96d00664a21b599ffcab6643731`: the owner reports all requested tests passed. The full backend suite reported one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This platform-specific skip is expected on Windows and is not a failure. The supplied message did not include individual command transcripts, pass counts, or runtime versions, so those details are not inferred. This is local owner-reported evidence, not GitHub Actions CI; CI remains paused and was not triggered.

The mixed-outcome aggregate fixture, profit-factor special states, recovery-factor fixture, daily win-rate fixture, empty-population behavior, and invalid-input regressions are owner-verified as part of the reported test run. The duplicated V-AG labels between aggregate and ordered-equity sections remain a documentation issue; they have not been silently renumbered here.



## Phase 07 Dashboard risk/reward and target-test literal vector — authored 2026-11-27

Input population (already eligible and fully filtered, in persisted sequence order):

| Trade | Net P/L | Realized R | MAE R | MFE R | Capture |
|---|---:|---:|---:|---:|---:|
| Winner | 400 | 2 | 0.4 | 2.4 | 2 / 2.4 |
| Loser | -200 | -1 | 1.2 | 0.8 | n/a |
| Breakeven | 0 | 0 | missing | missing | n/a |

Expected risk/reward outputs:
- Average winner R = 2; average loser R = -1; realized reward/risk = 2.
- Average winner MAE = 0.4R; average loser MAE = 1.2R.
- Average winner MFE = 2.4R; average loser MFE = 0.8R.
- Winner capture = 0.8333333333333333333333333333.
- Losing Trades with MFE >=1R = 0 / 1 = 0.
- Winning Trades with MAE >=0.5R = 0 / 1 = 0.
- Trades with both excursions = 2 of 3.

Expected target tests (two Trades have recorded MFE):
| Target | Eligible | Reached | Probability | Optimistic expectancy |
|---:|---:|---:|---:|---:|
| 1R | 2 | 1 | 0.5 | 0 |
| 1.5R | 2 | 1 | 0.5 | 0.25 |
| 2R | 2 | 1 | 0.5 | 0.5 |
| 3R | 2 | 0 | 0 | -1 |
| 4R | 2 | 0 | 0 | -1 |

The target formula is P(reach) × target − (1 − P(reach)) × 1R. It is optimistic and makes no claim that MFE reached target before stop/exit.

**Status: AUTHORED; NOT RUN / NOT VERIFIED.** The pure/API regression tests are awaiting owner-run Windows 10 verification. This vector is separate from the already owner-verified core aggregate vector.


## 14. Core Dashboard profitability/statistics implementation mapping — 2026-11-27

Authored production regressions in `backend/tests/test_calculations.py` and `backend/tests/test_trades_api.py` cover:

- V-FL-03: largest win/loss are computed over the already filtered included population; excluded high/low outcomes do not leak into the result.
- V-ST-01: inclusive t-stat threshold at exactly +2, using sample standard deviation.
- V-ST-02: below-threshold t-stat fixture.
- V-ST-03: Dashboard numeric-zero behavior for fewer than two Trades and zero variance, kept distinct from Playbook comparison behavior.
- Workbook row 9–15 core fields: average win/loss magnitude, payoff ratio, currency expectancy, largest win/loss, loss rate, sample standard deviation, signed t-stat, and MinSample count/status.

**Status: OWNER-VERIFIED LOCALLY.** The full backend suite passed on Windows 10 at exact `phase-07` HEAD `ef04f1729134482c4137926f4c796411c039a5` (184 passed, 1 expected POSIX-permission skip). This verifies the Dashboard profitability/statistics regressions in the current tested tree. V-ST-04/V-ST-05 continue to exercise the separate Playbook comparison verdict path; do not conflate it with the Dashboard t-statistic. Ruff was not reported for this checkpoint.
## 17. Phase 07 source-to-test traceability audit — authored 2026-11-27

The following table maps each literal reference-vector family to its production regression test(s). The test names identify executable coverage; they do not by themselves prove the current branch tip has been run. Historical owner-run evidence is recorded separately in TEST_RESULTS.md.

| Vector | Production regression coverage |
|---|---|
| V-PL-01–09 | test_single_trade_calculations_match_literal_reference_vectors (nine parameter cases, in vector order); test_r_only_ignores_size_fees_and_multiplier_entirely; test_currency_gross_pl_avoids_intermediate_repeating_division |
| V-EX-01 | test_excursion_metrics_match_literal_long_reference_vector |
| V-EX-02 | test_excursion_metrics_match_literal_short_reference_vector |
| V-EX-03 | test_target_test_matches_literal_reference_vector |
| V-AG-01 | test_trade_aggregates_match_mixed_outcome_reference_vector |
| V-AG-02 | test_aggregate_equity_vector_preserves_row_by_row_values |
| V-AG-03 | test_aggregate_equity_vector_preserves_row_by_row_values; test_equity_curve_matches_filtered_ordered_reference_vector |
| V-AG-04 | test_trade_aggregates_preserve_profit_factor_special_states |
| V-AG-05 | test_trade_aggregates_calculate_recovery_factor_from_filtered_equity |
| V-AG-06 | test_trade_aggregates_calculate_daily_win_rate_from_daily_net_pl |
| V-PB-01 | test_playbook_adherence_matches_required_any_of_tag_and_veto_vector |
| V-PB-02 | test_playbook_adherence_any_of_group_counts_once_when_none_present |
| V-PB-03 | test_playbook_adherence_ignores_tag_and_counts_extra_concepts_separately |
| V-PB-04 | test_playbook_with_no_required_rules_has_blank_adherence_and_is_not_followed |
| V-PB-05 | test_mistake_tag_blocks_plan_followed; test_reserved_none_mistake_tag_does_not_block_plan_followed |
| V-PB-06 | test_archived_required_concept_is_excluded_only_for_trades_in_archive_interval; API counterpart test_trade_api_adherence_applies_d033_archive_interval_and_restore |
| V-PB-07 | test_restored_concept_relationship_participates_again_in_current_configuration; API counterpart test_trade_api_adherence_applies_d033_archive_interval_and_restore |
| V-FL-01 | test_dashboard_aggregates_apply_inclusive_date_playbook_phase_and_status_filters; test_dashboard_date_range_comparisons_ignore_playbook_phase_and_status_filters |
| V-FL-02 | test_equity_curve_matches_filtered_ordered_reference_vector |
| V-FL-03 | test_dashboard_largest_win_and_loss_use_entire_supplied_population; API filter regression test_dashboard_largest_win_and_loss_ignore_trades_outside_full_filters |
| V-FL-04 | test_dashboard_session_boundaries_match_literal_local_hour_vector |
| V-ST-01 / V-ST-02 | test_dashboard_statistics_match_exact_and_below_threshold_vectors |
| V-ST-03 | test_dashboard_t_stat_returns_zero_for_small_sample_or_zero_variance; Playbook comparison zero-variance branch in test_dashboard_date_comparison_playbook_t_stat_verdict_boundaries |
| V-ST-04 | test_dashboard_date_comparisons_match_workbook_population_and_verdict_rules; test_dashboard_date_comparison_playbook_t_stat_verdict_boundaries |
| V-ST-05 | test_negative_mean_t_stat_preserves_sign_and_playbook_verdict |

### Audit boundaries

- Phase 06 field diagnostics and API filtering tests provide the record-eligibility inputs consumed by Phase 07; they are not substitutes for the pure calculation vectors.
- V-FL-01 and V-FL-03 have API integration coverage in addition to pure calculation coverage.
- V-FL-04 asserts the eight documented local-time boundary cases and does not convert times through UTC.
- V-ST-05 asserts signed t-stat = -2, absolute magnitude = 2, and the Playbook verdict remains No edge / negative; the Dashboard absolute-threshold indicator is a presentation interpretation, not a positive-edge verdict.
- D-020 precision, validation, and date/time boundary requirements are covered by their policy-specific API/domain tests and are not reclassified as standalone numbered vectors here.
- Dashboard rendering, charts, interactive filters, and visual presentation remain Phase 08, not Phase 07 calculation-vector acceptance.

**Verification status — owner-verified locally:** The owner reports the full backend suite passed on Windows 10 at exact `phase-07` HEAD `ef04f1729134482c4137926f4c796411c039a5aa`: **184 passed, 1 skipped, 0 failed** in 12.20 seconds. The one expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only; expected on Windows). This verifies the direct V-AG-02, V-FL-04, and V-ST-05 regressions mapped above, along with the complete backend pytest suite. The tested HEAD matches the remote `phase-07` branch head. This is owner-run local evidence, not CI; GitHub Actions remains paused and was not triggered. Ruff output was not supplied and is not claimed. The Phase 07 reference-vector audit pytest gate is closed for this tested HEAD; overall Phase 07 closure still depends on the remaining phase exit criteria.


## Phase 07 equity/drawdown API traceability — 2026-11-27

The source workbook's chart feeds are supported by the existing `GET /api/dashboard/aggregates` response at `metrics.equity_curve`: sequential `trade_index`, exact Decimal-string `equity`, and exact Decimal-string `drawdown_pct`. The series is generated from the filtered, Phase 06 all-statistics-eligible Trades in persisted order. The new API regressions assert the row-by-row ordered values, exclusion of an invalid Trade, the selected filter population, contiguous index behavior, and empty-population output. These tests were added in commit `9f5203db25bff296ac2321822431d0ae73e7c38a` after the last owner-run 190-pass/Ruff verification and remain unverified. The API data contract is Phase 07; chart rendering is Phase 08.
