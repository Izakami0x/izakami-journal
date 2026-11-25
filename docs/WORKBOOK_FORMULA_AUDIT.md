# Workbook Formula Audit

**Source:** `Trading_Playbook_Case_Study_Main.xlsx`  
**Audit date:** 2026-11-25  
**Status:** Trade Log and Playbooks formulas transcribed; Dashboard formula/filter/validation/conditional-formatting and display-format audits completed. Owner dispositions D-018, D-019, and D-020 are recorded. Independent calculation parity tests and spreadsheet-engine compatibility checks remain outstanding.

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
- [ ] Independently verify formulas and edge cases using test vectors; source workbook formulas were not recalculated in this audit.
- [ ] Resolve formula/wording quirks with the owner before changing behavior.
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


## 6. T-stat signed-value versus absolute-threshold reconciliation

A policy/formula distinction requires explicit verification before implementation:

- Owner decision D-018 says to present **absolute t-stat ≥ 2** as a cautious rule-of-thumb indicator.
- The formula transcription above records the Playbook verdict as checking **AG ≥ 2** after the sample-size, expectancy, and profit-factor gates.
- If AG contains a signed t-statistic, these conditions differ for a negative mean: `ABS(AG) >= 2` can be true while `AG >= 2` is false.
- Do not silently replace the workbook verdict comparison with an absolute-value comparison, and do not silently discard D-018's absolute-threshold wording.

**Required resolution before implementation:** re-open the exact source formulas for Playbooks AG/AH and Dashboard J15, verify whether AG itself is signed or absolute, and distinguish (a) the workbook's exact verdict branch from (b) the explanatory rule-of-thumb indicator approved in D-018. Preserve the workbook's exact verdict behavior unless the owner explicitly approves a formula change. If the two concepts are separate, expose the absolute-threshold explanation without rewriting the workbook verdict.

Status: **Open verification item.** No formula behavior is changed by this note.
