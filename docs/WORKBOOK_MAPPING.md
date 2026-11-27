# Workbook Mapping

This document maps the supplied workbook `Trading_Playbook_Case_Study_Main.xlsx` to application behavior. It is based on direct inspection of the workbook's five worksheets. The workbook remains the authoritative reference for exact cell formulas and formatting.

## Workbook inventory

| Sheet | Used dimensions | Application responsibility |
|---|---:|---|
| Guide | 40 × 3 | Workflow, definitions, assumptions, data-quality guidance |
| Dashboard | 179 × 13 | Filters, KPIs, analytics, breakdowns |
| Playbooks | 18 × 34 | Concept library, role assignment, playbook definitions and verdicts |
| Trade Log | 1,005 × 82 | User-entered trade/setup records and calculated helper fields |
| Settings | 66 × 4 | Defaults, thresholds, lists, sessions, instrument multipliers |

## Guide

The Guide defines the user workflow:
1. Settings.
2. Playbooks.
3. Trade Log.
4. Dashboard.

It explains:
- R-only and Currency P/L modes.
- Concept roles and how they affect adherence.
- Taken/Missed treatment.
- Required inputs and quality checks.
- Statistical interpretation and minimum sample cautions.
- Assumptions and limitations.

## Settings

Key values directly observed:
- Starting balance: 10,000.
- P/L mode: R only.
- Assumed risk per trade: 200.
- Minimum trades/playbook verdict: 30.
- Minimum trades/breakdown reliability: 10.
- Maximum trades/day: 5.
- Maximum trades/week: 20.
- Plan-followed threshold: 1.
- Rule-adherence target: 0.7.
- Losing streak alert: 3.
- Session hours: Asia 0, London 7, New York 13, After-hours 21 (user's logged time zone).
- Mistake tag list: None; FOMO/chased; Revenge trade; Moved stop; Exited early; Held loser too long; Oversized; Hesitated/late entry; Other rule break.
- Multipliers: EURUSD 100000; GBPUSD 100000; XAUUSD 100; NQ 20; ES 50; BTCUSD 1; AAPL 1.

The workbook explains that multipliers apply only in Currency P/L mode. An unknown symbol defaults to multiplier 1 in that mode and is flagged.

## Playbooks

- Rows 6–15 reserve IDs PB01–PB10, but only row 6 (PB01) contains a Playbook definition. Rows 7–15 (PB02–PB10) have blank names, theses, instruments/timeframes, selected Concept flags, and authored rules. Do not seed those blank rows as Playbooks. D-025 keeps the baseline IDs available; user-created Playbooks receive UUIDs.
- Columns E–T provide 16 baseline concept definitions with IDs C01–C16; these columns are not an application limit after D-025.
- Row 4 contains role assignments; row 5 contains concept names.
- Role semantics: Required, Any of, Tag, Veto.
- Initial roles:
  - C01 Required.
  - C02–C08 Any of.
  - C09–C12 Required.
  - C13 Veto.
  - C14 Required.
  - C15–C16 Tag.
- The only populated baseline Playbook is PB01: `Playbook 1 - Reversal Setup`. Its selected Concept flags are C01–C09 and C11–C15; C10 and C16 are unchecked. The written PB01 rules separately state that a valid setup needs an m15 CHoCH, despite C10 being unchecked. Preserve the checkbox state literally and record this source inconsistency; do not silently reconcile it.
- PB01 thesis: W/D bias from market structure (intermediate swings) → 4H/1H PD array as POI (FVG or intermediate level) → M15 liquidity sweep at/near POI → M5–M2 2022 Model entry. Target assessment is during forward test.
- Playbook outputs include trade count, win rate, net P/L, expectancy (R), profit factor, average adherence, t-stat, and verdict.
- The workbook recommends otherwise-identical playbooks differing by one concept for concept contribution comparisons.

## Trade Log

- Rows 6–1005 provide 1,000 data rows in the workbook only; this is not an application trade-count limit.
- Columns B–AL are user input; AM–CD are calculated/helper columns.
- Input area includes date, entry time, symbol, direction, playbook, phase, status, entry/initial stop/exit, size, fees/slippage, MAE/MFE, mistake tag, evidence links, notes, and concept presence checkboxes. The workbook has 16 baseline checkboxes; the application must support presence for every configured Concept dynamically.
- One row per closed trade/setup; no blank rows between records.
- Initial stop defines 1R.
- Derived columns include validation/data check, multiplier, required-rule count, rules met, adherence, veto count, extra tags, plan-followed, evidence count, normalized status, risk, gross/net P/L, R, outcome, MAE/MFE in R, capture, weekday/time/session, filters, equity, peak, drawdown, streak, and daily/weekly aggregations.
- Workbook starter rows contain examples/partial data; they must not be mistaken for a clean production dataset.

### Status and inclusion
- Taken and Missed are supported.
- Blank status is treated as Taken.
- All valid setups count for playbook edge, including missed setups.
- Status filter and Taken-vs-Missed analysis are execution analysis and should not change the all-setups playbook edge sample.

## Dashboard

Filter controls:
- Playbook.
- From date.
- To date.
- Phase.
- Status.

Sections:
1. Core profitability & edge: net P/L, win rate, profit factor, expectancy/trade, average P/L, trade count, wins/losses/BE, average win/loss, payoff ratio, largest win/loss, gross profit/loss, return, average R, standard deviation R, t-stat, sample/minimum.
2. Risk & reward: average R, realized R:R, max drawdown and %, recovery factor, current drawdown, current/peak equity, MAE/MFE averages for winners/losers, capture %, losers reaching ≥1R first, winners dipping ≥0.5R, MAE/MFE coverage, and editable target tests.
3. Execution & behavior: adherence, plan-followed counts, day win rate, win/loss streaks, days traded, average/max trades/day, overtrading, weeks traded, max trades/week, best/worst day, mistake-tag count/cost, evidence count, veto count, backtest/forward-test counts, plan-followed comparison, adherence bands.
4. Breakdowns: playbook, phase, Taken/Missed, instrument, direction, and concept contribution.
5. Time/session: session/killzone, day of week, entry hour.

**Important filter exception:** the workbook explicitly says filters recalculate everything except the playbook / phase / Taken-vs-missed tables. Implement this exception intentionally; do not force all tables to share one filtered dataset.

## Data-quality classifications

### Excluded from statistics
- Missing date/symbol/direction/playbook.
- Missing entry/initial stop/exit.
- Stop invalid for direction or equal to entry.
- Unknown playbook.
- Date includes time where date-only is required.
- Missing size in Currency P/L mode.

### Flagged but counted
- Inconsistent MAE/MFE.
- Missing phase.
- Missing time (time analysis omission only).
- Symbol missing from Settings (multiplier defaults to 1 in Currency mode).
- Playbook with no required rules.
- Missing screenshot/evidence links.

## Source inspection caveat

This mapping records sheet structure and workbook-described behavior. Before implementing the calculation engine, extract and document exact formulas, named ranges, validation lists, and dashboard filter formulas into the calculation and validation specifications. Do not infer formula details from labels alone.


## Application extensions approved by D-025

The workbook's 16 concept columns and 10 playbook rows are baseline definitions, not application capacity limits. The application supports unbounded Concepts and Playbooks using immutable identities. Additional concepts must be available for playbook configuration and trade presence marking; additional playbooks must be available for trade assignment and dashboard filters/performance. Analytics must be generated dynamically over all configured entities. The source workbook's fixed row/column ranges are implementation details of Excel, not application constraints.


## Phase 07 dynamic breakdown populations

The backend Dashboard API implements the six remaining workbook breakdown families from the combined filtered population (tl_inc) after Phase 06 statistical eligibility. Instrument rows follow the configured Settings symbols; direction is Long/Short; Concept contribution compares each configured Concept's present versus not-present populations; session rows use the configured local-hour boundaries; weekday rows use Monday–Sunday; entry-hour rows cover 0–23. Archived Concepts remain in historical contribution analysis. Missing entry time omits a Trade from session and entry-hour analysis only; weekday grouping uses the date-only Trade date and still includes the Trade. See WORKBOOK_DASHBOARD_AUDIT.md and API_CONTRACTS.md for the response and exact grouping rules.
