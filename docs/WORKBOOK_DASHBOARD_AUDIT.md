# Dashboard Formula, Filter, Validation, and Formatting Audit

**Source:** `Trading_Playbook_Case_Study_Main.xlsx`  
**Audit date:** 2026-11-25  
**Source file size:** 905,388 bytes  
**Status:** Structural/formula mapping, display-format audit, and owner disposition of the identified quirks are complete (D-018 through D-020). Production calculation parity is implemented and owner-verified by the latest Windows 10 backend suite (190 passed, 1 expected POSIX-permission skip); the source workbook remains read-only. LibreOffice compatibility evidence is recorded below; Microsoft Excel 365 was not tested.

The source workbook was opened read-only with openpyxl. It was not saved or modified. openpyxl emitted warnings that Excel Data Validation and Conditional Formatting extensions are not fully supported by its reader; this is an important reason never to round-trip/save the original workbook through openpyxl. The counts and formulas below describe what the reader exposed, not a claim that every Excel extension feature was interpreted by openpyxl.

## 1. Workbook-wide structural inventory

| Sheet | Used dimensions | Formula count | Data validation groups | Conditional-formatting ranges | Charts |
|---|---:|---:|---:|---:|---:|
| Guide | 40 × 3 | 0 | 0 | 0 | 0 |
| Dashboard | 179 × 13 | 933 | 3 | 33 | 8 |
| Playbooks | 18 × 34 | 90 | 2 | 3 | 0 |
| Trade Log | 1,005 × 82 | 45,032 | 7 | 5 | 0 |
| Settings | 66 × 4 | 10 | 1 | 0 | 0 |
| **Total** | — | **46,065** | **13** | **41** | **8** |

The workbook has no formal Excel Table objects. It uses fixed worksheet ranges and defined names. Trade Log capacity is 1,000 data rows (6–1005). There are 97 defined names in the inspected workbook; they include Settings parameters, Dashboard filters, and fixed Trade Log ranges.

## 2. Dashboard filters and population semantics

Filter controls are:
- `C4`: Playbook; values are All Playbooks plus the configured playbook names sourced from Settings helper cells.
- `F4`: From date.
- `H4`: To date.
- `J4`: Phase; All phases, Backtest, Forward test.
- `L4`: Status; All setups, Taken, Missed.

Named filter ranges are `f_Play`, `f_From`, `f_To`, `f_Phase`, and `f_Status`.

Two different inclusion populations are material:

- `tl_indate` aliases Trade Log `BM6:BM1005`: valid rows within the optional inclusive date range only.
- `tl_inc` aliases Trade Log `BN6:BN1005`: valid rows within the date range and optional playbook, phase, and status filters.

The Dashboard note at F5 explicitly says the selected filters recalculate everything except the playbook, phase, and Taken-vs-Missed tables. Direct formula inspection confirms:

| Dashboard area | Rows | Population |
|---|---:|---|
| Core profitability and edge | 9–15 | `tl_inc` (all active filters) |
| Risk and reward | 19–25 | `tl_inc` |
| Execution and behavior KPIs | 37–43 | `tl_inc` |
| Plan followed vs. not followed | 47–48 | `tl_inc` |
| Adherence bands | 52–55 | `tl_inc` |
| Mistake-tag cost | 59–68 | `tl_inc` |
| Playbook comparison | 73–82 | `tl_indate` + playbook criterion |
| Phase comparison | 86–87 | `tl_indate` + phase criterion |
| Taken vs. Missed | 91–92 | `tl_indate` + normalized status criterion |
| Instrument breakdown | 96–110 | `tl_inc` + symbol criterion |
| Direction breakdown | 114–115 | `tl_inc` + direction criterion |
| Concept contribution | 119–134 | `tl_inc` + concept present/absent criterion |
| Session/killzone | 139–142 | `tl_inc` + session criterion |
| Day of week | 146–152 | `tl_inc` + weekday criterion |
| Entry hour | 156–179 | `tl_inc` + hour criterion |

Do not apply the full filter set globally. In particular, the Playbook, Phase, and Taken/Missed tables intentionally ignore the playbook/phase/status filters while still honoring the date range. Playbook performance cells on the Playbooks sheet also use date-range inclusion.

## 3. Core profitability and edge (rows 9–15)

- Net P/L: `B9 = SUMIFS(tl_net, tl_inc, 1)`.
- Win rate: `D9 = IF(COUNTIFS(tl_inc,1)=0,"–",D12/COUNTIFS(tl_inc,1))`; positive net-P/L trades divided by included trade count. Break-even is a non-win.
- Loss rate: `M12 = IF(COUNTIFS(tl_inc,1)=0,0,G12/COUNTIFS(tl_inc,1))`; losses divided by all included Trades.
- Average win: `D13 = IFERROR(AVERAGEIFS(tl_net,tl_inc,1,tl_net,">0"),0)`.
- Average loss magnitude: `G13 = IFERROR(-AVERAGEIFS(tl_net,tl_inc,1,tl_net,"<0"),0)`.
- Payoff ratio: `J13 = IF(G13=0,"–",D13/G13)`.
- Expectancy (currency P/L): `H9 = win_rate × average_win − loss_rate × average_loss`. This is a weighted average of positive and negative net P/L outcomes; break-even contributes zero.
- Average P/L cross-check: `J9 = IF(COUNTIFS(tl_inc,1)=0,"–",B9/COUNTIFS(tl_inc,1))`.
- Profit factor: gross profit divided by absolute gross loss. If there are no losses but positive gross profit, display `no losses`; if neither gains nor losses exist, display an en dash.
- Largest win: `M13 = MAXIFS(tl_net,tl_inc,1)`; largest loss: `J14 = MINIFS(tl_net,tl_inc,1)`. Both operate on every included row, not only positive/negative outcomes. With no matching rows, the source formula returns zero.
- Average R: `D15 = IFERROR(AVERAGE(tl_rinc),0)`.
- Sample standard deviation of R: `G15 = IFERROR(STDEV(tl_rinc),0)`; STDEV uses sample variance (n−1).
- Dashboard t-statistic: `J15 = IF(OR(COUNTIFS(tl_inc,1)<2,G15=0),0,D15/(G15/SQRT(COUNTIFS(tl_inc,1))) )`. It is signed; the explanatory threshold uses `ABS(J15)>=2` as a rule-of-thumb only (D-018).
- Minimum sample indicator: `L10` compares included count with named range `MinSample`; `M15` displays `COUNTIFS(tl_inc,1)&" / "&MinSample`. Settings C8 defaults to 30.
- Expectancy/trade: win rate × average win − loss rate × average loss.
- Average P/L: net P/L divided by included trades (cross-check of expectancy).
- Trade count, wins, losses, and break-even counts are explicit.
- Average win/loss, payoff ratio, gross profit/loss, largest win/loss, return on starting balance, average R, standard deviation of R, t-stat, and sample/minimum indicator are displayed.
- The largest win/loss formulas are `M13 = _xlfn.MAXIFS(tl_net,tl_inc,1)` and `J14 = _xlfn.MINIFS(tl_net,tl_inc,1)`.

The R average and standard deviation use the filtered R range `tl_rinc` (Trade Log `BO6:BO1005`), not the unfiltered `tl_r` range.

## 4. Risk and reward (rows 19–25)

Includes:
- Average R and realized reward/risk (average winning R divided by absolute average losing R).
- Maximum drawdown and maximum drawdown percentage from filtered drawdown ranges.
- Recovery factor = filtered net profit / maximum drawdown.
- Current drawdown, current equity, and peak equity.
- Average MAE and MFE in R, separately for winners and losers.
- Winner capture percentage.
- Percentage of losers whose MFE reached at least 1R, among losers with recorded MFE.
- Percentage of winners whose MAE reached at least 0.5R, among winners with recorded MAE.
- Count of included trades with both MAE and MFE logged.

The former `first` wording was not established by the formulas and is superseded by D-019. G23 is `COUNTIFS(tl_inc,1,tl_net,"<0",tl_mfer,">=1") / COUNTIFS(tl_inc,1,tl_net,"<0",tl_mfer,">=0")`: it measures the share of losing trades with recorded MFE whose MFE reached at least 1R. J23 is `COUNTIFS(tl_inc,1,tl_net,">0",tl_maer,">=0.5") / COUNTIFS(tl_inc,1,tl_net,">0",tl_maer,">=0")`: it measures the share of winning trades with recorded MAE whose MAE reached at least 0.5R. Neither formula contains event ordering proving that the excursion happened before stop/exit or target. Preserve both numeric formulas and use the approved neutral labels: “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”. Remove “first” and “before reversing” from all user-facing labels/explanations. Do not claim temporal precedence from MAE/MFE alone. See D-019 (Q-010 resolved).

## 5. Target test (rows 27–33)

Five editable target rows are prefilled at 1R, 1.5R, 2R, 3R, and 4R (cells E29:E33). Each row calculates:
- Eligible denominator: included trades with numeric MFE (MFE R ≥ 0).
- Reached count: included trades with MFE R ≥ the target.
- Reach percentage: reached / eligible denominator.
- Estimated expectancy: `P(reach target) × target − (1 − P(reach target)) × 1R`.

This is explicitly described as an optimistic upper-bound guide. It assumes a target-reaching trade hit target before stop and assumes every other trade lost exactly 1R. It is not a realized-execution backtest.

## 6. Execution and behavior (rows 37–68)

KPI and alert source formulas were re-opened and verified against the supplied workbook on 2026-11-28:

- Average trades/day is `Dashboard!G39` = included trades / days traded. The workbook does **not** define average trades/week. It defines weeks traded (`D40`), most trades in one week (`G40`), and weeks above the weekly limit (`J40`).
- Mistake-tag share is `Dashboard!M41`: `IF(COUNTIFS(tl_inc,1)=0,0,COUNTIFS(tl_inc,1,tl_tagn,"<>None")/COUNTIFS(tl_inc,1))`. The denominator is every included Trade; the numerator excludes the normalized `None` tag. An empty population returns numeric zero.
- Full-screenshot-evidence share is `Dashboard!D42`: `IF(COUNTIFS(tl_inc,1)=0,"–",COUNTIFS(tl_inc,1,tl_evid,">=4")/COUNTIFS(tl_inc,1))`. A full evidence set means at least four links in the four required slots; an empty population displays an en dash.
- The combined alert text in `Dashboard!B43` includes a losing-streak alert when the current signed streak is negative and its absolute value is greater than or equal to `StreakAlert` (named range `Settings!$C$14`). The current signed streak comes from `Trade Log!BV6:BV1005`; a break-even included Trade resets it to zero, and a Trade excluded by the combined Dashboard filter carries the prior streak forward.
- Daily and weekly over-limit alerts use `MaxDay` and `MaxWeek`; veto and below-target adherence alerts are also present.

Subtables:
- Plan followed vs. not followed: counts, win rate, net/average P/L, average R, profit factor, average adherence, and low-sample flag (`Dashboard!L47:L48`).
- Adherence bands: 100% (≥0.9999), 75–99% (≥0.75 and <0.9999), 50–74% (≥0.5 and <0.75), and below 50% (<0.5); same performance measures and low-sample flags (`Dashboard!L52:L55`).
- Cost of mistakes: each configured Settings tag, including `None`, with the same performance measures and low-sample flags (`Dashboard!L59:L68`).
- Each low-sample formula returns blank for zero trades; for a non-empty row it returns `low sample` only when the row count is strictly less than `MinBreak` (named range `Settings!$C$9`). A count equal to the configured minimum is not low sample.

## 7. Setup and context breakdowns (rows 70–134)

- Playbook rows 73–82: ten workbook slots; trade count, win rate, net P/L, average P/L, average R, profit factor, adherence, and playbook verdict.
- Phase rows 86–87: Backtest and Forward test.
- Status rows 91–92: Taken and Missed, using normalized status (blank becomes Taken).
- Instrument rows 96–110: ten slots sourced from Settings symbol list.
- Direction rows 114–115: Long and Short.
- Concept contribution rows 119–134: the workbook displays 16 baseline concept slots. For each, it compares present vs. not-TRUE populations: counts, win rates, average R, and difference in average R. The label includes the concept role and low-sample warning if either side is below `MinBreak`. D-025 explicitly expands the application to an unbounded concept collection; the app must render this analysis dynamically for every configured concept rather than reproducing the workbook's 16-row ceiling.

Concept contribution is observational. The “without” group uses `<>TRUE`, which includes FALSE and blank checkbox values; it must not be described as a causal effect.

## 8. Time and session analysis (rows 136–179)

- Session/killzone rows 139–142 use the four configured Settings session names and entry-hour classification.
- Day-of-week rows 146–152 use Monday=1 through Sunday=7.
- Entry-hour rows 156–179 cover all 24 hours.
- Each table reports trade count, win rate, net P/L, average P/L, average R, profit factor, average adherence, and low-sample flag.
- Session and entry-hour analysis use valid, filtered rows with a numeric entry time. Day-of-week analysis uses the date-only Trade date and does not require entry time. Missing time is a warning/analysis omission, not general invalidity.

## 9. Dashboard charts

Eight charts are embedded:
1. Equity curve: Trade Log chart X (CB) vs chart equity (CC).
2. Drawdown percentage: chart X (CB) vs chart DD% (CD).
3. Net P/L by playbook: Dashboard G73:G82 vs B73:B82.
4. Net P/L by instrument: G96:G105 vs B96:B105.
5. Net P/L by session: G139:G142 vs B139:B142.
6. Net P/L by weekday: G146:G152 vs B146:B152.
7. Net P/L by entry hour: G156:G179 vs B156:B179.
8. Average R by entry hour: I156:I179 vs B156:B179.


### Equity and drawdown display precision (read-only source audit)

| Surface | Source cells | Number format | Required UI presentation |
|---|---|---|---|
| Trade Log equity | BR6:BR1005 | `#,##0.00;[Red]\-#,##0.00;0.00` | 2 decimals |
| Trade Log peak equity | BS6:BS1005 | same monetary format | 2 decimals |
| Trade Log monetary drawdown | BT6:BT1005 | same monetary format | 2 decimals |
| Trade Log drawdown % | BU6:BU1005 | `0.0%;[Red]\-0.0%;0.0%` | 1 decimal percent |
| Dashboard max drawdown amount | F19 | monetary format above | 2 decimals |
| Dashboard max drawdown % / current drawdown % | H19 / L19 | `0.0%` | 1 decimal percent |
| Dashboard current equity / peak equity | J21 / M21 | monetary format above | 2 decimals |
| Equity chart feed / vertical axis | Trade Log CC / chart 1 Y axis | `#,##0` | Whole-number chart display only |
| Drawdown chart feed / vertical axis | Trade Log CD / chart 2 Y axis | `0.0%` feed; `0%` axis | Feed 1 decimal; axis whole percent |

The chart feeds are separate helper columns. CC carries BR but displays as an integer; CD carries BU but the chart axis is whole-percent. These are chart presentation choices only. They do not authorize rounding BR/BS/BT/BU, calculations, database values, or Dashboard KPI values to the chart's coarser precision. The source workbook was inspected read-only; no formulas or workbook content were changed.

## 10. Data validation audit

The source reader exposed 13 validation groups:

| Sheet | Range | Type / allowed values | Meaning |
|---|---|---|---|
| Dashboard | L4 | List: `All setups,Taken,Missed` | Status filter |
| Dashboard | J4 | List: `All phases,Backtest,Forward test` | Phase filter |
| Dashboard | F4, H4 | Date, minimum serial 36526 (2000-01-01) | Optional date bounds |
| Playbooks | B6:B15 | Custom: `COUNTIF($B$6:$B$15,B6)=1` | Unique playbook names |
| Playbooks | E4:T4 | List: `Required,Any of,Tag,Veto` | Role assignment for 16 concepts |
| Trade Log | B6:B1005 | Date, minimum serial 36526 | Trade date |
| Trade Log | C6:C1005 | Time, 0 to 0.99999 | Entry time |
| Trade Log | E6:E1005 | List: `Long,Short` | Direction |
| Trade Log | G6:G1005 | List: `Backtest,Forward test` | Phase |
| Trade Log | H6:H1005 | List: `Taken,Missed` | Execution status |
| Trade Log | I6:M1005 and O6 | Decimal, minimum 0 | Entry, stop, exit, size, fees/slippage, and first MAE/MFE field per exact range |
| Trade Log | N6:N1005 and O7:O1005 | Decimal, minimum 0 | Remaining MAE/MFE numeric inputs |
| Settings | C6 | List: `R only,Currency P/L` | P/L mode |

The two Trade Log decimal validations overlap at O6: the first range includes O6, and the second range begins N6 and includes O7:O1005. Preserve the effective numeric non-negative requirement for all applicable price/size/fee/MAE/MFE inputs, but confirm exact cell-to-field mapping before implementing.

Concept checkbox cells W:AL are boolean checkboxes in the workbook's UI; they are not represented by a standard list validation in the exposed validation collection. The application should model them as explicit booleans.

## 11. Conditional formatting audit

The reader exposed 41 conditional-formatting ranges: 33 Dashboard, 3 Playbooks, and 5 Trade Log.

### Dashboard (33 ranges)
- Positive/negative number coloring for net P/L, expectancy, average P/L, drawdown, and performance table P/L/R columns.
- Profit factor coloring around 1.0.
- Adherence coloring against `AdhTarget`.
- Recovery-factor coloring for positive/negative outcomes.
- Concept-contribution coloring for positive/negative differences.
- Playbook verdict text coloring for “Positive edge”, “Positive, not yet significant”, “No edge”, and “Too early”.
- Low-sample flags are text-driven in the table formulas; the CF rules emphasize verdict and metric states rather than calculating sample reliability independently.

### Playbooks (3 ranges)
- Role cells E4:T4 color by Required, Any of, and Veto role.
- Selected concept cells E6:T15 receive selected-state formatting.
- Verdict cells AH6:AH15 color by verdict prefix (positive significant, positive not significant, no edge, too early).

### Trade Log (5 ranges)
- Input row A:V highlights when a populated trade ID has Valid?=0.
- Data check AN highlights errors, warnings, and OK with distinct states.
- Rule adherence AR highlights values below `AdhTarget`.
- Veto count AS highlights values above zero.
- Result BD colors Win and Loss states.

Differential-style colors inspected include green (`FF1E7B4F`), red (`FFB3261E`), amber (`FFB26A00`), pale yellow (`FFFFF0C2`), pale red (`FFF6C9C5`), pale green (`FFD5EFE0`), pale teal (`FFCDEBEC`), pale blue (`CFE0F5`/`CDEBD9` family), and neutral grey. The app should reproduce the semantic states and the approved UI design system; exact Excel cell colors need not be copied blindly if they conflict with the owner's approved web design.

## 12. Formula quirks and compatibility notes

The following points must be preserved or handled explicitly. Owner-disposition items already approved are recorded below; do not treat them as still awaiting approval.

1. **Dashboard t-stat small-sample behavior — resolved by D-018:** Dashboard J15 returns numeric 0 when fewer than two included trades or standard deviation is zero. Playbooks AG returns blank below three trades or when sample variance is zero. Preserve both distinct display behaviors.
2. **Statistical wording — resolved by D-018:** Replace the Dashboard's overconfident “statistically distinguishable from luck” wording. Absolute t-stat ≥ 2 is a rule-of-thumb indicator, not proof of a genuine edge. Roughly 30+ trades is sample-size context, not a reliability guarantee.
3. **MAXIFS/MINIFS compatibility:** M13 and J14 contain `_xlfn.MAXIFS` and `_xlfn.MINIFS` markers in the source file as read. The application should compute maximum/minimum directly over the same valid, filtered population (`tl_inc`), matching the formulas' intended semantics. This is not a reason to depend on Excel's formula engine. If the original workbook is used as a live reference calculator, verify those functions in the spreadsheet software/version actually used; this audit did not recalculate the workbook.
4. **Excursion threshold wording — resolved by D-019:** Preserve G23/J23 numeric formulas, but use “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”. Neither metric proves event order; never use “first” or “before reversing”.
5. **Target test optimism:** Preserve the source formula `P(MFE ≥ target) × target − (1 − P) × 1R` and label it as an optimistic upper-bound guide. MFE does not prove that target occurred before stop; this is not realized-execution expectancy.
6. **Date/time semantics — resolved by D-020:** Store date-only trade date separately from local wall-clock entry time; do not convert either through UTC. Apply the strict date boundary and local session-hour behavior in `DECIMAL_DATE_TIME_POLICY.md`.

The source workbook was inspected read-only. No Excel or LibreOffice recalculation was performed, so formula-engine compatibility remains unverified. Independent application calculation tests are still required before claiming parity.

## 13. Owner disposition: t-stat behavior and wording (D-018)

The owner approved preserving the workbook's exact t-stat calculation and display behavior for compatibility:
- Dashboard J15 continues to return numeric 0 when fewer than two included trades or sample standard deviation is zero.
- Playbooks AG continues to display blank below three trades or when sample variance is zero.
- Do not normalize these differences as part of implementation.

The explanatory language must be more cautious than the current Dashboard wording. Present absolute t-stat ≥ 2 as a rule-of-thumb indicator, not proof that an edge is genuine or “statistically distinguishable from luck.” Keep the roughly 30+ trade recommendation as sample-size context, not a guarantee. Preserve the numeric threshold and sample behavior while avoiding overclaiming.

## 14. Verification limitations and next tests

- Structural inspection and formula transcription were performed on the actual source file.
- No workbook formulas were recalculated by Excel or LibreOffice in this audit.
- No application reference implementation or calculation parity tests exist yet.
- openpyxl warnings about unsupported Excel validation/conditional-formatting extensions were observed; source workbook was not saved, so it was not modified by the audit.
- Independent expected-value specifications are maintained in `CALCULATION_REFERENCE_VECTORS.md`. The next engineering task is to implement the Decimal domain engine and execute those vectors, extending fixtures for any uncovered formula edge cases discovered during implementation. Keep spreadsheet-engine compatibility for the two `_xlfn` markers as a separate check; the application must not depend on Excel.


## 15. Owner-approved application extension: unbounded Concepts and Playbooks (D-025)

The workbook's fixed ranges describe its original baseline, not the application's capacity. The owner explicitly approved adding concepts and playbooks without a fixed product-level maximum. Preserve C01–C16 and PB01–PB10 as baseline identities where present; new entries use immutable UUIDs. The application must dynamically generate concept contribution rows and playbook performance outputs for all entities, and allow all entities in trade/playbook selectors and filters. Do not treat the workbook's fixed formula ranges, dashboard row count, or slot count as application limits. Use scalable UI presentation (e.g. scrolling/virtualization) as needed without restricting creation. This is an explicit D-003 scope exception recorded in D-025; workbook baseline calculations and role semantics remain authoritative unless separately approved.



## 16. Phase 07 risk/reward and target-test API implementation mapping — 2026-11-27

The Phase 07 API extension maps the source formulas in Dashboard rows 19–33 into the persisted aggregate response:

- Realized reward/risk and average winner/loser R preserve the outcome-specific average-R formulas.
- MAE/MFE averages and winner capture use only recorded excursion values. Missing excursion fields are not imputed as zero.
- The G23/J23 ratios preserve their exact recorded-value denominators and the owner-approved neutral labels from D-019; neither metric claims temporal precedence.
- The target-test API currently emits the workbook's five initial targets (1R, 1.5R, 2R, 3R, 4R). It preserves the MFE >= 0 eligible denominator, inclusive MFE >= target reach test, and optimistic upper-bound expectancy formula.
- All of these metrics use the same fully combined `tl_inc` filter population and Phase 06 statistical eligibility as the core aggregates. A missing entry time remains an omission from time-of-day analysis only.

**Implementation status:** API and regression tests authored on `phase-07`; owner-run verification pending. The target values are defaults only in this slice; persistence and UI for editing target values are not yet implemented. Dashboard rendering remains Phase 08.


## 17. Phase 07 risk/reward and target-test API — owner verification — 2026-11-27

The API implementation of the workbook risk/reward, MAE/MFE, winner-capture, excursion-threshold, and five default target-test metrics is owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `8139f8910213358dbb12afb3ae4a9fdb83b2a326`: **159 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. The Decimal expectancy assertion now matches the API's fixed-point string serialization. This confirms the API regression suite, not Dashboard rendering or editable target persistence. Ruff was not reported for this checkpoint. This is local evidence, not CI; GitHub Actions remains paused.


## 18. Phase 07 Dashboard execution and behaviour mapping — authored 2026-11-27

Dashboard rows 36–68 are mapped to `metrics.execution_behavior` in the existing aggregate API. KPI calculations preserve workbook concepts for adherence, plan-followed rate, day win rate, ordered win/loss streaks, days/weeks traded, average/maximum trade frequency, daily/weekly limit breaches, best/worst day, winning/losing days, mistake tags, full screenshot evidence, vetoes, and Backtest/Forward-test counts.

The plan-followed table compares eligible Trades with true vs. false plan-followed state. The adherence table uses the workbook's four bands, including the 0.9999 boundary for 100%. Cost-of-mistakes rows are keyed by configured Settings tags (excluding reserved `None`), not a hard-coded list. The KPI and these three tables use the combined `tl_inc` population and Phase 06 all-statistics eligibility. Date-only comparison populations remain intentionally separate and are not included in this batch.

**Status:** implementation and regression tests authored on `phase-07`; owner-run Ruff and pytest verification pending. Dashboard rendering remains Phase 08.


## 19. Phase 07 execution and behaviour API — owner verification — 2026-11-27

The Dashboard rows 36–68 execution/behaviour API mapping is owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. The verified scope is the API/calculation implementation and automated backend regressions, not Dashboard rendering or the still-outstanding date-range-only comparison populations and per-entity breakdowns. Ruff is not marked passed because a clean post-fix output was not supplied. This is local owner-run evidence, not CI; GitHub Actions remains paused.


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


## 20. Phase 07 per-entity breakdown implementation mapping — 2026-11-27

The authored metrics.per_entity_breakdowns API family maps Dashboard rows 96–179 to the already combined tl_inc population after Phase 06 all_statistics eligibility:

- Instrument rows are generated from the current Settings instrument list in display order. The workbook's configured-symbol rows are retained even when their count is zero. Symbol matching uses the D-025 canonical key (NFC normalization, trim outer whitespace, uppercase); an unconfigured symbol remains eligible for overall metrics but does not receive a configured instrument row.
- Direction rows are fixed Long and Short groups.
- Concept contribution is generated for every current Concept, including archived Concepts. The present side is the Trade's true Concept-presence selection; the not-present side is the complement, matching the workbook's <>TRUE semantics for both false and blank. Each side reports count, win rate, and average R; the difference is present average R minus not-present average R. Flag the row if either side is below MinBreak, including zero. This is observational, not causal.
- Session rows use the four configured Settings session start hours in ascending order. A Trade belongs to the session with the greatest start hour less than or equal to its local entry hour; exact boundary hours enter the new session.
- Weekday rows use the date-only Trade date and Monday=1 through Sunday=7. Entry-hour rows cover 0–23.
- Source-formula check (read-only, 2026-11-27): Trade Log!BH6 is =IF(AM6=1,WEEKDAY(B6,2),"") and Dashboard!E146 counts =COUNTIFS(tl_inc,1,tl_wd,1); neither requires entry time. By contrast, Trade Log!BJ6 derives the hour only when entry time is numeric, BK6 maps that hour to a session, and Dashboard session/hour tables filter on tl_sess/tl_hr. Therefore missing entry time excludes only session and entry-hour analysis, not weekday analysis.
- Session and entry-hour tables use only Trades with Phase 06 time_of_day eligibility. Weekday rows use the date-only Trade date and include all statistically eligible filtered Trades, including those with missing entry time. Missing entry time is omitted from session and entry-hour groups only; it remains in instrument, direction, Concept, weekday, and core populations.
- Standard instrument/direction/session/weekday/hour rows report trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, and low-sample flag. Empty groups return zero count and null metrics; non-empty groups below MinBreak are flagged. Concept rows use their separate present/not-present metrics and flag if either side is below MinBreak.

The API implementation and regression tests are authored on phase-07; owner-run Ruff and pytest verification is pending. This mapping does not implement Dashboard rendering (Phase 08).


## Phase 07 per-entity Dashboard breakdown API — owner verification — 2026-11-27

The per-entity breakdown API and its pure calculation/API regression tests are owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `28a42353ba81928b32b0d1f70ee4276759c83de1`: **170 passed, 1 skipped, 0 failed** in 11.47 seconds. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). The owner also reported a clean working tree on `phase-07` tracking `origin/phase-07`, and the tested HEAD matches the remote branch head. Ruff was not reported for this checkpoint and is not claimed. This is local owner-run evidence, not CI; GitHub Actions remains paused. Dashboard rendering remains Phase 08. See `TEST_RESULTS.md` for the evidence record.


## Phase 07 approved dynamic MFE target ladder — 2026-11-27

The source workbook's Dashboard!E29:E33 cells are editable target inputs initially set to 1R, 1.5R, 2R, 3R, and 4R. The target-test formulas use the combined tl_inc population: count eligible numeric MFE values (MFE R >= 0), count rows whose MFE R is at least the target, and calculate optimistic expectancy P(reach) × target − (1 − P(reach)) × 1R.

The owner approved retaining those five defaults and automatically appending every missing whole-number target from 5R through floor(highest recorded MFE R) in the current combined Dashboard filter population after Phase 06 all_statistics eligibility. Thus 7.76R adds 5R, 6R, and 7R; 6.4R adds 5R and 6R. The target list is unique, cumulative across included historical Trades, and sorted ascending. Missing/negative MFE does not create targets. The API recalculates the original workbook statistics for every generated target.

This is a derived response, not a persisted Settings value; no schema migration is needed. Changing Dashboard filters can change the included maximum MFE and generated target list. The target-test formula remains an optimistic estimate and does not establish target-before-stop ordering. Calculation/API tests are authored; owner verification is pending.


## Phase 07 equity/drawdown chart-data API status — 2026-11-27

The source workbook chart inventory specifies (1) Trade Log chart X (CB) vs chart equity (CC), and (2) chart X (CB) vs chart drawdown percentage (CD). The Phase 07 API already supplies these series through `GET /api/dashboard/aggregates` → `metrics.equity_curve`, with `trade_index`, `equity`, and `drawdown_pct`. The endpoint uses the combined `tl_inc`-equivalent population after Phase 06 all-statistics eligibility and retains persisted Trade order. Dedicated API regressions for the row-by-row sequence, invalid/ineligible Trade exclusion, combined filter behavior, and empty population were added in commit `9f5203db25bff296ac2321822431d0ae73e7c38a`; owner-run execution is pending. Values remain unrounded Decimal strings; whole-number equity and whole-percent drawdown are chart-axis presentation rules for Phase 08 only. No further Phase 07 chart-feed calculation is required.

Owner-run Windows 10 verification before the equity/drawdown series addition: backend Ruff passed; full backend pytest **190 passed, 1 expected POSIX-permission skip, 0 failed** at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf` plus the import-order-only correction now committed. The equity/drawdown series API was subsequently added in commit `cc96d33f863a343926bd8d62e4b189ccac9b7bed`, with dedicated tests in `9f5203db25bff296ac2321822431d0ae73e7c38a`; those new changes still require owner-run verification. See `TEST_RESULTS.md` and `PHASE_07_EXIT_AUDIT.md`. GitHub Actions remains paused and was not triggered.
