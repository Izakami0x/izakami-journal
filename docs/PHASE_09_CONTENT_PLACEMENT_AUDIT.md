# Phase 09 — Dashboard and Reports Content Placement Audit

**Status:** Owner-approved exact Dashboard clone direction (D-037/D-038). Backend/API parity is authored and the owner reports the full backend suite passed (212 passed, 1 expected Windows skip). The owner reports corrected frontend tests passed and explicitly accepts the shared shell. The first Dashboard UI composition is authored; Dashboard verification and visual acceptance remain pending.  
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
- The owner has now explicitly approved the backend/domain/API additions required to reproduce every Edge Ledger Dashboard widget (D-038). The approved response contract is specified in `docs/API_CONTRACTS.md`; no financial analytics may be calculated in React.

D-037 established the placement map. D-038 supersedes its earlier statement that API extensions were not authorized, but does not authorize database migrations, dependencies, workbook edits, workflow changes, or branch integration.

## 2. Target screen structure

### Dashboard

Follow the Edge Ledger order:

1. Page heading and purpose.
2. Shared filters: Playbook, Phase, Status, From date, To date.
3. Verdict/sample context. Show only verdict data supplied by a production API; do not calculate a verdict in React.
4. Active alert chips, matching the reference prototype's active-alert set: current losing streak, days over the daily trade limit, Trades with a veto ticked, and Trades with a mistake tag. Other workbook alert measurements remain available in Reports; do not add unrelated always-visible chips.
5. Five compact KPI cards: (a) Net P/L, counted Trade total, total Net R, and cumulative-R sparkline; (b) Trade win % gauge with W/L counts; (c) Profit factor ring; (d) Day win % gauge with winning/losing-day counts; and (e) average win/loss Trade ratio with green/red contribution bar. Use the workbook's day-win-rate denominator (positive-net-P/L days / days traded), even if the prototype's demo helper differs.
6. Three-column analytical row: Trade expectancy with formula/context, winners-add vs. losers-take comparison, next-100-Trades projection, and break-even win rate; cumulative R with a drawdown strip and zero reference; and signed Net daily R bars with a zero reference.
7. Activity row: the latest eight filtered, statistically eligible Trades (Date, Symbol, Net R; selecting a row opens the existing Trade side drawer) beside the existing monthly R calendar with weekly totals.
8. Playbook analysis: “Does discipline pay?” comparison (Plan followed vs. Plan not followed, with Trades, Win rate, Avg R, Profit factor); “Cost of mistakes” breakdown; and “Which concept carries the edge?” ticked vs. not-ticked average-R comparison. Keep the concept comparison explicitly observational, not causal.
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
| Sample count/minimum indicator and overall verdict | Dashboard | Place together in the verdict/sample banner. The backend supplies the verdict, label/detail, eligible count, minimum count, and total persisted logged-record count. React only renders the API response. |
| Net P/L, trade count, total Net R, win rate, profit factor, day win rate, average winner/loser | Dashboard KPI row | Recompose into the five reference cards. D-038 adds total `net_r` separately from `average_r`; the first card includes Net P/L, counted Trades, Net R, and the cumulative-R sparkline. Day win rate retains the workbook denominator. |
| Secondary performance metrics: wins/losses/break-even counts, average P/L, gross profit/loss, payoff ratio, largest win/loss, loss rate, return on starting balance, average R, standard deviation, t-stat | Reports → Overview | Move out of the expanded Dashboard Performance section into the compact statistics list. Preserve units, null/zero display semantics, and t-stat qualification. |
| Trade expectancy | Dashboard analytical row | Keep as the first analytical card, including the expectancy formula/context, winners-add, losers-take, next-100-Trades projection, and break-even win rate. D-038 requires the backend to return these derived values as Decimal strings. |
| Current equity and drawdown chart series | Reports → Risk | The production API exposes equity and drawdown percentage, not cumulative R. Keep these values labelled correctly in the Risk area; never relabel the equity curve as cumulative R. |
| Net P/L by Playbook, Instrument, Session, Weekday; Net P/L by Entry Hour; Average R by Entry Hour | Reports → Compare / Market behaviour | Preserve the comparison data in the grouped report tables. Session and weekday belong in Market behaviour; entry hour is a production extension there. The separate category charts need not be duplicated if the corresponding table preserves the same information. |
| Monthly R calendar | Dashboard activity row | Keep. Its backend daily/weekly Decimal aggregates and month navigation are already implemented under D-036. |
| Recent trades | Dashboard activity row | D-038 adds a filtered recent-Trades projection of up to eight statistically eligible rows, ordered by trade date descending then persisted sequence descending. Display Date, Symbol, and Net R. Use the existing Trade UUID/detail API to open the drawer. |
| Active alert chips | Dashboard alert chips | Match the reference prototype's four active chip types: current losing streak, days over daily trade limit, Trades with a veto ticked, and Trades with a mistake tag. Show only triggered alerts. Keep weekly-limit and below-adherence measurements in Reports rather than adding unreferenced chips. |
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

## 4. Exact-reference API parity additions (D-038)

The original five API gaps are now explicitly approved for backend/domain implementation. They are not permission to calculate or approximate metrics in React. The complete response contract is in `docs/API_CONTRACTS.md`.

1. **Overall verdict and sample context:** backend verdict object using the workbook-compatible minimum-sample, average-R, profit-factor, and Dashboard t-stat rules. Keep the D-018 rule-of-thumb qualification.
2. **Total Net R:** a distinct aggregate sum of eligible realized R; never substitute average R.
3. **Cumulative R chart:** a new R-denominated cumulative curve and drawdown strip, separate from the existing currency equity/drawdown curve. Use persisted Trade sequence order; cumulative and peak begin at zero.
4. **All-range Net daily R chart:** date-ascending daily sums and counts for the combined-filter, all-statistics-eligible population. Include zero-R dates with eligible Trades.
5. **Recent Trades panel:** at most eight latest filtered, statistically eligible Trades, ordered by date descending and persisted sequence descending; each row carries the existing Trade UUID for the drawer.
6. **Logged-record context:** total persisted Trade count, unfiltered and including saved incomplete drafts, for the banner's total logged-record count. Keep this distinct from the filtered eligible numerator.
7. **Expectancy widget details:** backend-computed winners-add R, losers-take R, next-100-Trades projection, and break-even win rate. The existing average-R, win/loss-rate, and average winner/loser inputs remain the source values.

All filter-dependent additions use the existing combined inclusive date/Playbook/Phase/Status filters and Phase 06 `all_statistics` eligibility. Preserve the workbook's intentional date-range-only Playbook/Phase/Status comparison populations and the distinct session/entry-hour eligibility rules. Use Python Decimal and exact fixed-point JSON strings; no intermediate rounding or binary floating point. No database migration is expected because these are derived response values. The current currency `equity_curve` remains unchanged and continues to appear in Reports → Risk.

The source workbook's day-win-rate denominator (positive-net-P/L days / days traded) takes precedence over the prototype demo helper's different denominator. UI labels and presentation follow Edge Ledger; calculation semantics remain workbook/API authoritative. The Dashboard alert chips follow the reference prototype's active set; detailed weekly-limit and below-target adherence measurements remain accessible in Reports.

The production workbook has eight chart series, while Edge Ledger's Dashboard uses a smaller analytical row. Preserve the workbook-supported comparison information through the appropriate Reports tables. Do not duplicate category charts when the corresponding report table preserves the same information unless later owner review identifies distinct value.

## 5. Implementation and acceptance order

1. Shared-shell gate completed: owner reports corrected full frontend test suite passed and explicitly accepts the shell visually. Exact counts/transcript/HEAD and itemized screenshot observations were not supplied.
2. In parallel with that UI gate, implement the D-038 backend/domain response additions and focused calculation/API regressions on `phase-09-v2`.
3. Run backend Ruff, focused calculation/API tests, and the full backend suite locally; record exact owner-supplied Windows 10 results. Do not trigger CI.
4. Implement and verify the Dashboard clone in exact Edge Ledger order using only API response values. The first composition is authored; automated checks and visual acceptance remain pending.
5. Run focused/full frontend tests, lint, typecheck, and build; obtain owner visual acceptance of Dashboard in both themes and responsive widths.
6. Implement Reports Overview, Market behaviour, Risk, and Compare from the same mapping and production API authority only after Dashboard acceptance.
7. Verify Reports and obtain explicit owner visual acceptance before proceeding to another screen.

The shared-shell UI gate has since been cleared by owner-reported corrected frontend tests and explicit visual acceptance. The first Dashboard UI composition is authored; its own verification and visual acceptance remain pending.


## 6. D-040 implementation status — 2026-11-28

The owner confirmed all frontend tests passed for the D-039 Dashboard refinement and explicitly accepted the Dashboard visually. This clears the Reports gate. Exact frontend test transcript/count/HEAD were not supplied; no lint/typecheck/build result is inferred.

The former Dashboard disclosure "Additional workbook analysis and comparison detail" has been moved into a dedicated Reports page using the Edge Ledger four-tab layout:
- Overview: detailed P/L/R, outcomes, expectancy, t-stat caveat, payoff, return, plan-followed comparison, mistake-tag performance, and execution/discipline KPIs.
- Market behaviour: paired session and weekday tables, plus entry-hour and concept-contribution extensions.
- Risk: adherence bands and drawdown panels, account-currency equity/drawdown history, reward/risk, MAE/MFE averages, winner capture, and threshold diagnostics with the event-order caveat.
- Compare: Playbook, Symbol, Session, Direction, Phase, Status, and Weekday tabs. Playbook/Phase/Status preserve the date-range-only API population; other dimensions preserve combined filters.

The Dashboard retains its accepted Edge Ledger overview and does not duplicate the detailed-analysis disclosure. Reports reuses the existing aggregate API and five shared filters. No backend/API/domain/calculation/schema/workbook/dependency/CI changes are part of this slice. The owner subsequently reported all corrected frontend tests passed and confirmed the visual review is satisfactory; screenshots are not required as documentation evidence. Reports is owner-accepted. Exact test transcript/count/HEAD were not supplied; corrected-run lint/typecheck/build remain unconfirmed.


D-040 clarification: Reports consumes the exact same Dashboard filter state hoisted in the App shell. It does not render a second independent Reports filter bar. The active Playbook, Phase, Status, From, and To selections persist while navigating between Dashboard and Reports; both pages request aggregates using the same normalized filter values. This mirrors the Edge Ledger prototype's shared filter state.



## 2026-12-01 — Dashboard D-046 presentation refinement

The owner has explicitly approved a newer Dashboard-specific presentation task, recorded as D-046 in docs/DECISIONS.md. The task retains the existing production data families and five KPI / three-chart / activity / Playbook-analysis hierarchy, but changes KPI visuals, chart order and spans, calendar controls, filter range chips, and the Playbook-analysis arrangement. The analysis area now uses independent 7/5 columns: discipline, mistake cost, breakdown tabs, and target test in the left stack; grouped concept dumbbells in the right column. This supersedes the corresponding Dashboard placement details above only where they conflict with D-046. It does not revive the hybrid eight-chart matrix or alter any API population, calculation, data shape, or filter semantics.

The current recent-trades API projection does not contain direction or Playbook name, and cumulative-R points do not contain trade dates or individual trade R. Those fields are intentionally not fabricated. See D-046 for the exact limitation and the owner-approved presentation boundary. Automated and visual verification for this refinement remain pending.
