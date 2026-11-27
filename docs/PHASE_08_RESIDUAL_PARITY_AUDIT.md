# Phase 08 Residual Dashboard Parity Audit

**Status:** Review completed; residual API parity work requires owner authorization before implementation.  
**Reviewed:** 2026-11-28  
**Branch:** `phase-08`  
**Baseline:** `c3139f7d3248c94a8e32e58479845fa316593cb6` (review baseline; subsequent documentation commits may advance the branch)

## Purpose and scope

After owner acceptance of Phase 08 Task 05, this audit reconciles the remaining Execution & Discipline Dashboard requirements against:

- `docs/WORKBOOK_DASHBOARD_AUDIT.md` (workbook requirement transcription);
- `backend/app/calculations.py` (`calculate_execution_behavior`);
- `backend/app/trades.py` (`read_dashboard_aggregates`);
- `frontend/src/DashboardPage.tsx` (API response types and rendered metrics/tables);
- `docs/API_CONTRACTS.md`.

This is a parity review, not authorization to change calculations or reopen the accepted Phase 08 slices. The source workbook remains authoritative. The workbook file itself remains read-only.

## Findings

### A. Confirmed backend/API calculation gaps

| Workbook requirement | Current API / implementation evidence | Gap and required owner-approved work |
|---|---|---|
| Average trades per week | `calculate_execution_behavior` returns `weeks_traded` and `most_trades_in_one_week`, but no `average_trades_per_week`; the response interface and Dashboard also have no such field. | Add the workbook-faithful weekly average only after rechecking the exact source formula and denominator (for example, whether it uses active weeks or another basis). |
| Mistake-tag share | API returns `trades_with_mistake_tag` count; Dashboard displays that count. No share field is returned or displayed. | Add the workbook-defined percentage using its exact numerator, denominator, and empty-population behavior. Do not calculate it in React. |
| Full-evidence share | API returns `full_screenshot_evidence_trades` count; Dashboard displays that count. No share field is returned or displayed. | Add the workbook-defined percentage using its exact evidence definition, denominator, and empty-population behavior. Do not calculate it in React. |
| Losing-streak alert | API returns `current_streak`, `max_loss_streak`, and `max_win_streak`; the current UI alerts on daily/weekly limits, vetoes, and adherence only. The execution calculator receives no losing-streak alert threshold and returns no threshold result. | Read the configured workbook Settings threshold and return an explicit API-computed alert result (and, if useful, the applied threshold). Preserve persisted trade sequence and the workbook's streak semantics. |
| Low-sample flags in Execution & Discipline tables | The workbook audit requires a low-sample flag for Plan-followed, Adherence-band, and Cost-of-mistakes rows. The execution `performance()` summaries currently return trade count and performance metrics but no low-sample flag. The frontend `DashboardPerformanceSummary` type and `PerformanceTable` rendering have no execution-table flag. | Return the source-workbook `MinBreak`/configured minimum flag per applicable row, including the workbook's empty/zero-trade behavior; render the supplied flag without deriving it in the frontend. |

These are genuine API/domain parity gaps, not chart-layout issues. The current API contract's earlier summary says “average and maximum trades per day/week”; that wording overstates the implemented response. The implemented response currently contains average trades/day, maximum trades/day, and maximum trades/week, but not average trades/week.

### B. Frontend presentation gaps

| Workbook requirement | Current UI | Classification |
|---|---|---|
| Average trades/week | No field in the response type or UI | Blocked by API gap A1 |
| Mistake-tag share | Count is displayed; share is absent | Blocked by API gap A2 |
| Full-evidence share | Count is displayed; share is absent | Blocked by API gap A3 |
| Losing-streak alert | Current streak and maximum loss streak are displayed; no threshold alert | Blocked by API gap A4 |
| Low-sample indication for the three Execution & Discipline performance tables | No flag is rendered | Blocked by API gap A5 |

No separate Phase 08 frontend-only calculation should be added to fill these gaps. The existing UI must remain a presentation layer over authoritative API values.

### C. Items already present; not residual gaps

- Average trades per day.
- Maximum trades in one day and one week.
- Days/weeks traded and over-limit day/week counts.
- Current, maximum winning, and maximum losing streak values.
- Trade counts for mistake-tagged Trades and Trades with a full evidence set.
- Dynamic configured mistake-tag performance rows.
- Plan-followed and adherence-band performance summaries.
- Existing daily-limit, weekly-limit, veto, and adherence alerts.

Do not duplicate or recalculate these existing values.

## Required source verification before implementation

Before coding the API follow-up, re-open the authoritative workbook formulas and record the exact source cells/formulas for:

1. Average trades per week and its denominator/zero-week behavior.
2. Mistake-tag share and full-evidence share, including their denominators and empty-population behavior.
3. Low-sample flag boundaries for Plan-followed, Adherence bands, and Cost of mistakes.
4. Losing-streak alert comparison, including threshold inclusivity, treatment of break-even trades, and the configured Settings cell/name.

The current audit transcribes the required KPI/table/alert concepts but does not, by itself, establish every formula detail above. Do not infer formulas from metric names or from industry convention. Update `WORKBOOK_DASHBOARD_AUDIT.md` and `WORKBOOK_FORMULA_AUDIT.md` with the verified source evidence before implementation.

## Recommended next slice

**Proposed Phase 08 Task 06 — Execution & Discipline residual API parity.**

Scope, only after owner authorization:

- Complete the four missing API KPI/alert outputs listed above (average trades/week, two shares, losing-streak alert result).
- Add low-sample flags to the three Execution & Discipline performance table families.
- Extend pure calculation tests, API regression tests, response types, and Dashboard rendering tests.
- Keep all calculations and thresholds in the backend; React displays returned values only.
- Preserve combined Dashboard filters, Phase 06 statistical eligibility, persisted trade sequence, configured Settings values, and the source workbook's exact empty/null behavior.
- Do not change the accepted Performance, Risk & Reward, Market Behaviour, or eight-chart slices.
- No workbook edits, dependency additions, CI/workflow changes, or branch changes.

Verification would use the repository's Windows 10 local test policy; CI remains paused. After implementation, the owner must run backend Ruff/pytest and frontend tests/lint/typecheck/build, then visually review the affected Execution & Discipline group before Task 06 can be accepted.

## Decision gate

This audit does **not** authorize reopening Phase 07 or implementing Task 06. The owner must explicitly approve the proposed API parity follow-up. If the owner declines, retain these items as documented, known Dashboard parity limitations; do not mark full workbook Dashboard parity complete.

## Evidence inspected

- `docs/WORKBOOK_DASHBOARD_AUDIT.md`, Sections 2, 6, and 7.
- `backend/app/calculations.py`, `calculate_execution_behavior`.
- `backend/app/trades.py`, `read_dashboard_aggregates` and response assembly.
- `frontend/src/DashboardPage.tsx`, Execution & Discipline response types and render block.
- `docs/API_CONTRACTS.md`, Phase 07 execution/behaviour API contract.
