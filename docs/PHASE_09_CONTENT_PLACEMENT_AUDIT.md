# Phase 09 — Dashboard and Reports Content Placement Audit

**Status:** Owner-approved content-placement direction; documentation mapping authored. UI implementation remains gated on shared-shell owner acceptance.  
**Branch:** `phase-09-v2` only  
**Reference:** `design/edge-ledger/` and `docs/EDGE_LEDGER_UI_REFERENCE.md`  
**Production inventory:** `frontend/src/DashboardPage.tsx`, `GET /api/dashboard/aggregates`, and the current API contracts.

## 1. Purpose and authority

This document maps the information currently shown on the production Dashboard to the screen and tab where Edge Ledger places the equivalent information. The goal is to reproduce Edge Ledger's information architecture and content positioning, not to independently redesign the Dashboard or remove workbook-backed analysis.

- Edge Ledger controls screen placement, grouping, hierarchy, and presentation.
- The source workbook and documented authority hierarchy continue to control product behavior, metric definitions, populations, and filter exceptions.
- Existing production API/domain data must be preserved. Moving a section does not authorize deleting its information.
- Do not reproduce Edge Ledger demo data, mock calculations, or prototype-only behavior.
- Do not derive financial analytics in the frontend or relabel one metric as another merely to fill a reference slot.
- Where the prototype has no equivalent for an existing workbook-backed production metric, retain that metric in the most relevant Reports area and identify the adaptation as a production extension.

This is a content-placement specification only. It does not authorize API, calculation, schema, dependency, or workbook changes.

## 2. Target screen structure

### Dashboard

Follow the Edge Ledger order:

1. Page heading and purpose.
2. Shared filters: Playbook, Phase, Status, From date, To date.
3. Verdict/sample context. Show only verdict data supplied by a production API; do not calculate a verdict in React.
4. Active alert chips only.
5. Five compact KPI cards: Net P/L/trade count, trade win rate, profit factor, day win rate, and average win/loss.
6. Three-column analytical row: trade expectancy, cumulative R, and net daily R — only where each exact series is available from the backend.
7. Activity row: recent trades and the existing monthly R calendar.
8. Playbook analysis: plan-followed comparison/cost of mistakes and concept contribution.
9. Compact tabbed breakdowns: Playbook, Symbol, Session, Direction, Phase, Status, and Weekday.
10. Target-test table.

The Dashboard should not retain separate expanded Risk & Reward, Execution & Discipline, and Market Behaviour sections in their current form. Their detailed information is redistributed below.

### Reports

Use the Edge Ledger four-tab structure:

- **Overview:** compact two-column statistics list for detailed profitability, trade outcomes, execution summaries, streaks, trading-day results, and descriptive MAE/MFE statistics.
- **Market behaviour:** paired By session and By weekday panels. Preserve the workbook's entry-hour analysis as an additional production-supported view in this tab; it has no separate equivalent in the reference prototype.
- **Risk:** paired Adherence bands and Drawdown panels, with the production risk diagnostics grouped here where they are more useful than in the general statistics list.
- **Compare:** dimension tabs and a grouped comparison table for Playbook, Symbol/Instrument, Session, Direction, Phase, Status, and Weekday.

Reports shares the Dashboard filter controls/population context, but each data family must retain its documented workbook/API population. In particular, the date-range-only Playbook, Phase, and Taken/Missed comparisons must not accidentally inherit the full combined filter set.

## 3. Production content mapping

| Current production content | Destination | Placement and treatment |
|---|---|---|
| Dashboard heading, five filters, active-filter context | Dashboard; shared with Reports | Keep at the top of Dashboard. Reports shows the same active filters and current population count as Edge Ledger specifies. |
| Sample count/minimum indicator | Dashboard | Place in the verdict/sample context. The current API supplies sample count/minimum status, but the overall filtered-population verdict is not a top-level response field. Do not infer it in the frontend. |
| Net P/L, trade count, win rate, profit factor, day win rate, average winner/loser | Dashboard KPI row | Recompose into Edge Ledger's five KPI cards using existing API values. The current API does not expose a total Net R KPI; do not substitute average R or calculate a total in React. |
| Secondary performance metrics: wins/losses/break-even counts, average P/L, gross profit/loss, payoff ratio, largest win/loss, loss rate, return on starting balance, average R, standard deviation, t-stat | Reports → Overview | Move out of the expanded Dashboard Performance section into the compact statistics list. Preserve units, null/zero display semantics, and t-stat qualification. |
| Trade expectancy | Dashboard analytical row | Keep as the first analytical card, using the backend's expectancy/average-R fields. |
| Current equity and drawdown chart series | Reports → Risk | The production API exposes equity and drawdown percentage, not cumulative R. Keep these values labelled correctly in the Risk area; never relabel the equity curve as cumulative R. |
| Net P/L by Playbook, Instrument, Session, Weekday; Net P/L by Entry Hour; Average R by Entry Hour | Reports → Compare / Market behaviour | Preserve the comparison data in the grouped report tables. Session and weekday belong in Market behaviour; entry hour is a production extension there. The separate category charts need not be duplicated if the corresponding table preserves the same information. |
| Monthly R calendar | Dashboard activity row | Keep. Its backend daily/weekly Decimal aggregates and month navigation are already implemented under D-036. |
| Recent trades | Dashboard activity row | This is part of the Edge Ledger composition, but the current Dashboard aggregate response has no recent-trade projection. The existing Trade list contract is not a documented filtered recent-activity feed. Do not fake rows or implement frontend-only analytics; identify a backend contract gap before adding it. |
| Active alerts: daily/weekly limits, losing streak, veto, below-target adherence, mistake-tag presence | Dashboard alert chips | Move active alerts to the top of Dashboard. Show only triggered alerts; do not display a large always-open execution section. |
| Plan-followed vs. not-followed comparison | Dashboard → Playbook analysis | Keep as a compact comparison in the discipline portion of Playbook analysis. |
| Mistake-tag cost/performance | Dashboard → Playbook analysis | Keep as the Cost of mistakes breakdown, using the existing mistake-tag performance response. |
| Concept contribution | Dashboard → Playbook analysis | Keep as the concept comparison shown in Edge Ledger. Retain the explicit observational/not-causal qualification. |
| Detailed execution KPIs: adherence, plan-followed rate/count, streaks, days/weeks traded, trade-frequency limits, best/worst day, mistake/evidence/veto counts, Backtest/Forward-test counts | Reports → Overview | Move the detailed statistics out of the Dashboard. Active alerts remain on Dashboard; the detailed measurements remain accessible in Reports. |
| Rule-adherence bands | Reports → Risk | Place beside the drawdown panel, matching the Edge Ledger Risk tab. |
| Drawdown, current/peak equity, recovery factor | Reports → Risk | Group with the drawdown panel and its supporting metrics. |
| Average winner/loser R, realized reward/risk, average MAE/MFE by outcome, winner capture | Reports → Overview | Edge Ledger's Overview statistics list explicitly includes average MAE/MFE and winner capture. Keep these descriptive statistics in Overview. |
| MAE/MFE threshold rates and count of Trades with both excursions | Reports → Risk | Group with risk diagnostics. Preserve the warning that excursion magnitudes do not establish event order relative to stop/exit. |
| Target reach tests | Dashboard final analysis row | Keep on Dashboard: the Edge Ledger Dashboard composition includes a Target test table. Preserve the optimistic-upper-bound explanation and the D-035 dynamic MFE target ladder. |
| Playbook, Phase, Taken/Missed, Instrument, Direction, Session, Weekday breakdowns | Dashboard tabbed breakdowns and Reports → Compare / Market behaviour | Dashboard gets the compact tabbed breakdown presentation from Edge Ledger. Reports provides the deeper comparison table and dedicated session/weekday analysis. Preserve each API population; do not apply filters globally. |
| Entry-hour breakdown | Reports → Market behaviour | Retain as an additional production view because it is workbook-backed but absent from the reference's paired Session/Weekday panels. |

## 4. Exact-reference differences and API gaps

The following Edge Ledger Dashboard items cannot currently be reproduced exactly from the documented production API response:

1. **Overall verdict banner:** the API supplies sample-size status and per-Playbook comparison verdicts, but no single verdict for the current overall filtered population. React must not reconstruct the verdict formula.
2. **Total Net R KPI:** the API exposes average R, not a dedicated aggregate total-Net-R field. Do not treat average R as total R.
3. **Cumulative R chart:** the current `equity_curve` is currency equity plus drawdown percentage. It is not a cumulative-R series.
4. **Net daily R chart:** the API supplies daily/weekly R within the month-grouped calendar response, not a general date-range daily-R chart series.
5. **Recent trades panel:** no documented Dashboard-filtered recent-trades response is currently available.

These are explicit capability gaps, not permission to fabricate content or silently substitute metrics. Any API extension required to reproduce them must be separately scoped, implemented in the backend, and documented. The existing monthly R calendar remains available and should not be mistaken for the missing all-range daily chart feed.

The production workbook has eight Dashboard chart series, while Edge Ledger's visual Dashboard has a smaller analytical row. Preserve the underlying workbook-supported comparison information through the appropriate Reports tables. The equity/drawdown series remains in Reports → Risk. Do not keep multiple separate charts when the same comparison is already clearly available in the corresponding report table unless a later visual review shows that the chart adds distinct value.

## 5. Implementation and acceptance order

1. Complete the outstanding shared-shell focused/full test rerun and owner visual review in light/dark at 1440 × 900 and a narrow viewport.
2. Obtain explicit owner acceptance of the shared shell.
3. Implement the Dashboard content placement from this map, using only existing API-backed fields. Record any unresolved API gaps; do not fill them with frontend calculations.
4. Run focused/full frontend tests, lint, typecheck, and build locally; the owner supplies the actual results.
5. Obtain owner visual acceptance of Dashboard before implementing Reports.
6. Implement Reports Overview, Market behaviour, Risk, and Compare from the same map and production API authority.
7. Verify Reports and obtain explicit owner visual acceptance before proceeding to another screen.

No Dashboard or Reports UI implementation is authorized by this mapping before the shared-shell acceptance gate is complete.
