# Workbook Formula Audit

**Source:** `Trading_Playbook_Case_Study_Main.xlsx`  
**Audit date:** 2026-11-25  
**Status:** Trade Log and Playbooks formulas transcribed; Dashboard formula/filter/validation/conditional-formatting and display-format audits completed. Owner dispositions D-018, D-019, and D-020 are recorded. Exact t-stat formulas are reconciled below. The two source-workbook `_xlfn.MAXIFS` / `_xlfn.MINIFS` formulas passed LibreOffice Calc 25.2.3.2 compatibility checks (see section 8). Microsoft Excel 365 was not tested. Production calculation parity remains pending until the Phase 07 Decimal engine and test harness exist.

This document records what the workbook formulas actually do. Where formulas contradict a simplified label or prior summary, the formula is authoritative until the owner approves a change.

## 1. Trade Log calculated columns

Calculated columns are AM–CD. The formulas below were read from row 6 and are filled down the 1,000-row log.

| Column | Header | Formula behavior |
|---|---|---|
| AM | Valid? | 1 only when the row has a numeric date, all entry/stop/exit prices, symbol, valid Long/Short direction, known playbook, date-only value, required size in Currency mode, and stop on correct side. Otherwise 0. |
| AN | Data check | Returns the first applicable validation message. Warnings include inconsistent MAE/MFE, missing phase/time, unconfigured symbol in Currency mode, no required rules, and fewer than four evidence links. |
| AO | Value / point | 1 in R-only mode; in Currency mode looks up Settings multiplier, defaulting to 1 when missing. |
| AP | Rules required | Looks up the playbook's required-rule count (Playbooks column U). |
| AQ | Rules met | Counts selected Required concepts present on the trade, plus one if any selected Any-of concept is present. |
| AR | Rule adherence | Rules met / required rules; blank when there are no required rules. |
| AS | Veto ticked | Counts selected playbook Veto concepts present on the trade. |
| AT | Ticked outside playbook | Counts concepts marked on the trade but not selected in that playbook. |
| AU | Plan followed? | 1 when adherence ≥ FollowThr, no veto is ticked, and mistake tag is blank or `None`; otherwise 0. |
| AV | Evidence (links 0–4) | Counts non-empty links in Q:T (four evidence slots). |
| AW | Tag (clean) | For valid rows, blank tag becomes `None`; invalid rows return blank. |
| AX | Status (clean) | For valid rows, blank status becomes `Taken`; invalid rows return blank. |
| AY | Risk / unit | Absolute entry-to-initial-stop distance. |
| AZ | Risk (1R) | RiskAssumed in R-only mode; otherwise risk/unit × size × value/point. |
| BA | Gross P/L | Direction-adjusted exit movement / risk per unit × risk amount. Algebraically, in Currency mode this is direction-adjusted price movement × size × multiplier. |
| BB | Net P/L | Gross P/L less fees/slippage in Currency mode; fees are explicitly ignored in R-only mode. |
| BC | R-multiple | Net P/L / risk amount. |
| BD | Result | Win if net P/L > 0; Loss if < 0; BE if exactly 0. |
| BE | MAE (R) | Direction-adjusted adverse excursion divided by risk/unit, floored at zero. |
| BF | MFE (R) | Direction-adjusted favorable excursion divided by risk/unit, floored at zero. |
| BG | Capture % (winners) | Realized R / MFE only when both are numeric and positive. |
| BH | Weekday # | WEEKDAY(date, 2), Monday = 1. |
| BI | Day of week | Text weekday name from date. |
| BJ | Hour | Hour component of entry time for valid rows with numeric time. |
| BK | Session | Uses approximate-match lookup against Settings session start hours. Start hours must be ascending, with first at 0. |
| BL | Week start | Monday of the trade's week. |
| BM | In date range | Valid row and date within optional inclusive From/To filters. |
| BN | In filter | BM plus optional playbook, phase, and status filters. Blank status is normalized to Taken. |
| BO | R (in filter) | R-multiple only for rows included by BN. |
| BP | R squared | R-multiple squared for every valid row, independent of dashboard filter. |
| BQ | Cum. P/L | Prior cumulative P/L plus current net P/L only when BN=1. |
| BR | Equity | StartBal + cumulative filtered P/L; displays 2 decimals. |
| BS | Peak equity | Running maximum of starting balance, prior peak, and current equity; displays 2 decimals. |
| BT | Drawdown | Current equity − peak equity (therefore zero or negative); monetary display uses 2 decimals. |
| BU | Drawdown % | Drawdown / peak equity; formula returns 0 if division errors; displays 1 decimal percent. |
| BV | Streak | Signed consecutive net win/loss count for included rows; BE resets to zero; excluded rows carry prior streak forward. |
| BW | Trades that day | Count of included trades on the same date. |
| BX | First of day | Marks first included trade for that date. |
| BY | Day net P/L | Sum of included net P/L for that date. |
| BZ | Trades that week | Count of included trades with same Monday week start. |
| CA | First of week | Marks first included trade for that week. |
| CB | Chart X | Sequential included-trade index. |
| CC | Chart equity | Carries last equity across empty rows; otherwise current equity. Chart helper displays whole numbers (`#,##0`), unlike BR's 2-decimal display. |
| CD | Chart DD% | Carries last drawdown % across empty rows; otherwise current drawdown %. Helper displays 1 decimal percent; chart axis displays whole percent. |

### Important formula-derived details

- **R-only mode:** AZ = assumed risk, BA is price movement converted to R then scaled by assumed risk, and BB ignores fees. BC is therefore the price-derived R multiple.
- **Currency mode:** AZ = absolute stop distance × size × configured multiplier. BA equals direction-adjusted price movement × size × multiplier. BB subtracts fees/slippage. BC is net P/L divided by the initial risk amount.
- The validity formula does not exclude a row for missing phase, missing entry time, missing MAE/MFE, or missing evidence links.
- The Data check formula reports the first matching condition; it does not return a complete list of every issue.
- MAE/MFE inconsistency is a warning, not an exclusion.
- Missing time affects time analysis but not general validity.
- The date range and other Dashboard filters affect BN and therefore the cumulative equity/drawdown/streak sequence.
- BP (R squared) is calculated for every valid row, not only filtered rows. Dashboard formulas must be checked carefully to determine which population is used for t-statistics.

## 2. Playbooks calculated columns

Playbooks rows 6–15 represent ten playbook slots.

| Column | Formula behavior |
|---|---|
| U — Rules required | Number of selected Required concepts plus one if one or more selected Any-of concepts exist. |
| AA — Trades | Count of valid/included trade rows for the playbook using `tl_indate` (date-range inclusion), not the dashboard's full BN filter. |
| AB — Win rate | Positive net P/L count / AA. |
| AC — Net P/L | Sum of net P/L for playbook rows included by tl_indate. |
| AD — Expectancy (R) | Average R for included playbook rows. |
| AE — Profit factor | Gross profit / absolute gross loss. If no losses but positive profit, text is `no losses`; if neither positive profit nor losses, text is an en dash. |
| AF — Avg adherence | Average adherence for the playbook rows. |
| AG — t-stat | Sample standard deviation formula from sum of R² and mean R; blank below 3 trades or when sample variance is zero. |
| AH — Verdict | No trades yet; Too early until MinSample; otherwise requires positive expectancy and PF > 1 (or no-loss PF state) for positive-edge verdict. t-stat ≥ 2 yields significant; otherwise positive, not yet significant. Failing the edge condition returns No edge / negative. |

### Verdict formula nuance

The workbook verdict formula uses:
- AA ≥ MinSample.
- AD > 0.
- PF numeric and > 1, or PF is non-numeric (the formula's representation for the no-loss case).
- AG ≥ 2 for the “Positive edge – significant” label.

The formula does not require a separate confidence interval or a formal hypothesis test.

## 3. Named ranges

Named ranges include:
- Settings: `StartBal`, `RMode`, `RiskAssumed`, `MinSample`, `MinBreak`, `MaxDay`, `MaxWeek`, `FollowThr`, `AdhTarget`, `StreakAlert`.
- Dashboard filters: `f_Play`, `f_From`, `f_To`, `f_Phase`, `f_Status`.
- Trade Log ranges: `tl_n`, `tl_date`, `tl_time`, `tl_sym`, `tl_dir`, `tl_pb`, `tl_phase`, `tl_status`, `tl_entry`, `tl_stop`, `tl_exit`, `tl_size`, `tl_fees`, `tl_mae`, `tl_mfe`, `tl_tag`, evidence-link ranges, concept ranges `tl_c01`–`tl_c16`, and derived ranges for validity, inclusion, P/L, R, adherence, excursions, equity, drawdown, streaks, and daily/weekly aggregation.

The complete defined-name list is available in the source workbook. This summary is not a replacement for checking exact range references when implementing.

## 4. Dashboard audit reference

The complete Dashboard formula-family, filter population, validation, chart, and conditional-formatting audit is in `WORKBOOK_DASHBOARD_AUDIT.md`. It records all 933 Dashboard formulas by section and row family, all 13 exposed validation groups across the workbook, all 41 exposed conditional-formatting ranges, and eight charts.

## 5. Remaining audit and verification work

- [x] Transcribe Dashboard KPI/table formula families and section row ranges.
- [x] Map which Dashboard areas use BN (`tl_inc`) versus BM (`tl_indate`).
- [x] Capture exposed data-validation lists and ranges.
- [x] Capture exposed conditional-formatting ranges and semantic states.
- [x] Inventory Dashboard charts and their data ranges.
- [ ] Execute independent reference vectors against the production Decimal calculation engine in Phase 07; the source workbook's spreadsheet-function compatibility is a separate completed check.
- [x] Resolve the identified formula/wording quirks with the owner before changing behavior (D-018 through D-020); preserve source formulas and approved presentation rules.
- [x] Complete exact date/time, decimal precision, and rounding specifications (owner-approved D-020; equity/drawdown display audit recorded in DECIMAL_DATE_TIME_POLICY.md and WORKBOOK_DASHBOARD_AUDIT.md).


## 6. Workbook-wide formula scan (read-only)

A second read-only scan of all formula cells found:
- 46,065 formulas across the workbook, consistent with the initial inventory.
- Exactly two compatibility markers: Dashboard `M13` uses `_xlfn.MAXIFS`; Dashboard `J14` uses `_xlfn.MINIFS`.
- No formula text containing literal `#REF!`, `#NAME?`, or `#VALUE!` error markers.
- No external workbook links.
- No occurrences of the scanned volatile/dynamic functions `INDIRECT`, `OFFSET`, `NOW`, `TODAY`, `RAND`, `RANDBETWEEN`, `CELL`, or `INFO`.
- 97 defined names remain part of the workbook's fixed-range/name-based design.

This is a static formula-text scan only. It does not evaluate formulas, prove that cached results are current, validate Excel/LibreOffice compatibility, or replace the independent reference-vector tests in `CALCULATION_REFERENCE_VECTORS.md`. The source workbook remained unmodified.


## 6. Verified t-statistic formulas and D-018 reconciliation

The original source workbook `Trading_Playbook_Case_Study_Main.xlsx` was re-opened on 2026-11-25 and the exact formulas were inspected directly (Playbooks row 6 and Dashboard cells J15/B11).

### Playbooks

- `Playbooks!AG6` computes the signed t-statistic from the playbook's date-only population:
  - `AA6` is the included playbook trade count.
  - `AD6` is average R (expectancy).
  - The sample variance is `(SUMIFS(tl_r2, tl_pb, B6, tl_indate, 1) - AA6 * AD6^2) / (AA6 - 1)`.
  - `AG6 = AD6 / (sample standard deviation / SQRT(AA6))`.
  - It returns blank for fewer than 3 trades or zero sample variance.
- `Playbooks!AH6` first checks no trades and the configured `MinSample` threshold. At or above the minimum sample, it only enters the positive-edge branch when `AD6 > 0` and the profit-factor condition is met (`AE6 > 1`, or AE is nonnumeric for the workbook's no-loss state). Within that positive-edge branch, it labels the result significant only when `AG6 >= 2`.
- Because the verdict's t-stat comparison is nested inside the positive-expectancy gate, the signed comparison is intentional. A negative t-stat cannot be classified as a significant positive edge; the verdict returns **No edge / negative** when the sample-size gate is satisfied and expectancy/PF gates fail. Do not replace `AG6 >= 2` with `ABS(AG6) >= 2`.

### Dashboard

- `Dashboard!J15` is `=IF(OR(COUNTIFS(tl_inc,1)<2,$G$15=0),0,$D$15/($G$15/SQRT(COUNTIFS(tl_inc,1))))`.
- `D15` is the average included R value; `G15` is Excel `STDEV(tl_rinc)` (sample standard deviation); the resulting t-statistic is signed. Dashboard J15 returns numeric 0 below 2 included trades or when sample SD is zero.
- The Dashboard narrative formula in `B11` tests `ABS($J$15)>=2`. That is the absolute-value indicator covered by D-018, and its original wording is overconfident. The application must preserve the signed statistic and use D-018's cautious rule-of-thumb wording. Always show or otherwise make clear the sign/direction: an absolute threshold reached with negative average R is not a positive edge.

### Reconciliation and regression requirement

There is no unresolved source-formula contradiction. D-018's absolute-value rule-of-thumb applies to the Dashboard explanatory indicator; the Playbooks verdict is a separate positive-edge classification with a signed t-stat comparison after explicit positive-expectancy and profit-factor gates. Preserve both behaviors, replace overconfident narrative wording, and do not describe either threshold as proof of a genuine edge.

A negative-mean fixture is retained in `CALCULATION_REFERENCE_VECTORS.md` to verify the signed statistic, the Dashboard absolute-value indicator, and the Playbooks negative-edge verdict independently.

**Status:** Source-level t-stat formula verification complete. Production implementation and automated calculation-parity tests remain pending.


## 7. Target-test formula source check

The original workbook's Dashboard target-test rows 29–33 were re-opened. For the 2R row (row 31), the target is `E31 = 2`; the denominator `F31` counts included trades with a logged MFE (MFE ≥ 0); `G31` is the share of those trades whose MFE is at least the target; and `H31` is `=G31*E31-(1-G31)`. This matches the documented optimistic estimate: `P(reach T) × T − (1 − P(reach T)) × 1R`. It assumes a trade that reached target did so before its stop and that every other trade lost exactly 1R; it is not a realized or sequence-aware outcome.

This source check exposed an arithmetic error in V-EX-03: among MFE values 2.4R, 1.2R, 2.1R, and 0.5R, only two of four reach 2R. The corrected probability is 0.5 and the formula result is 0.5R. The input values are retained; only the expected count/probability/result were corrected in `CALCULATION_REFERENCE_VECTORS.md`.


## 8. Spreadsheet-engine compatibility verification (2026-11-25)

The two source-workbook compatibility markers are Dashboard `M13` (`=_xlfn.MAXIFS(tl_net,tl_inc,1)`) and `J14` (`=_xlfn.MINIFS(tl_net,tl_inc,1)`). They were tested with LibreOffice Calc 25.2.3.2:

1. A separate controlled `.xlsx` fixture used the exact `_xlfn` formula forms and the same defined-name structure (`tl_net`, `tl_inc`). With eligible values `-120`, `250`, and `-10` and excluded values `40` and `999`, LibreOffice recalculated MAXIFS to `250` and MINIFS to `-120`.
2. The original workbook was opened and recalculated by LibreOffice in a temporary output directory. The two formula expressions remained in the output and a scan of all recalculated cells found no formula-error cells. The recalculated workbook retained the five source sheets and 97 defined names.
3. The original workbook was not saved or modified. SHA-256 of the source file: `986240746d8ae2f9e00ba07da037938f90f5f033d47fa71a9d79552bd83eeb5a`.

**Result:** PASS for the two formula forms in LibreOffice Calc 25.2.3.2. **Not tested:** Microsoft Excel 365. This narrow compatibility check does not establish full workbook fidelity across spreadsheet applications; the openpyxl audit already records unsupported Excel validation/conditional-formatting extensions. Production reference-vector parity remains a Phase 07 test and must execute against the implemented Decimal engine.


## 8. Trade Log MAE/MFE inconsistency warning source verification — 2026-11-27

The original source workbook `Trading_Playbook_Case_Study_Main.xlsx` was reopened read-only. The Data check formula in `Trade Log!AN6` (copied through AN1005 with row-relative references) contains two nested warning conditions after the preceding row-validity checks:

- **MAE inconsistency:** `AND(ISNUMBER(N6),IF(E6="Long",N6>MIN(I6,K6),N6<MAX(I6,K6)))`. In field terms: Long warns when MAE price is strictly greater than the lower of Entry and Exit; Short warns when MAE price is strictly less than the higher of Entry and Exit.
- **MFE inconsistency:** `AND(ISNUMBER(O6),IF(E6="Long",O6<MAX(I6,K6),O6>MIN(I6,K6)))`. In field terms: Long warns when MFE price is strictly less than the higher of Entry and Exit; Short warns when MFE price is strictly greater than the lower of Entry and Exit.

The inequalities are strict: equality at the relevant boundary is not flagged. The formula checks MAE and MFE independently. The surrounding Data check formula reports only the first applicable message, but the application diagnostic contract returns all applicable diagnostics. The API therefore evaluates each warning independently when its excursion price, Entry, Exit, and valid direction are available; it does not suppress one warning because another diagnostic exists. Both conditions are warning-only and do not alter the workbook AM validity result. The source workbook was not modified.


## 9. Execution & Discipline residual formula verification — 2026-11-28

The supplied `Trading_Playbook_Case_Study_Main.xlsx` was reopened in formula mode and inspected read-only. It was not saved or modified.

| Requirement | Exact source | Verified behavior |
|---|---|---|
| Mistake-tag share | `Dashboard!M41` | `=IF(COUNTIFS(tl_inc,1)=0,0,COUNTIFS(tl_inc,1,tl_tagn,"<>None")/COUNTIFS(tl_inc,1))`. Denominator is the full `tl_inc=1` population; numerator counts normalized tags other than `None`. Empty population returns numeric 0. |
| Full-evidence share | `Dashboard!D42` | `=IF(COUNTIFS(tl_inc,1)=0,"–",COUNTIFS(tl_inc,1,tl_evid,">=4")/COUNTIFS(tl_inc,1))`. Full evidence is at least four links in the four workbook evidence slots. Empty population returns the en dash display state. |
| Losing-streak alert | `Dashboard!B43`, `Settings!C14` / named range `StreakAlert` | Alert comparison is current losing streak magnitude `>= StreakAlert` (inclusive). The current streak is the last signed value in `tl_streak`; only a negative value can trigger. Default threshold is 3. |
| Streak sequence semantics | `Trade Log!BV6` (copied down) | Included positive net P/L increments/reset-to-1 the win streak; included negative net P/L decrements/reset-to-−1 the loss streak; included break-even resets to 0; rows outside the current `BN=1` filter population carry the preceding streak forward. |
| Plan-followed low sample | `Dashboard!L47:L48` | Blank when the row has no label or zero trades; otherwise `low sample` iff row trade count `< MinBreak`. |
| Adherence-band low sample | `Dashboard!L52:L55` | Same zero-row and strict-less-than behavior. |
| Cost-of-mistakes low sample | `Dashboard!L59:L68` | Same behavior for every configured tag, including reserved `None`. |
| Low-sample threshold | `Settings!C9` / named range `MinBreak` | Configured minimum breakdown count; default is 10. A row exactly equal to the minimum is not flagged. |

**Not a workbook metric:** no Dashboard formula or label defines average trades per week. The source defines average trades per day (`Dashboard!G39`), most trades in one week (`Dashboard!G40`), and weeks over the weekly limit (`Dashboard!J40`). Do not add an average-weekly metric as workbook parity work.

The source workbook was not modified. These formula findings supersede the earlier residual audit's assumptions that full-evidence share and the losing-streak alert were absent from the workbook itself. Their API/UI outputs were still missing at the time of the audit. The formula evidence also establishes the exact low-sample and mistake-share semantics before implementation.
