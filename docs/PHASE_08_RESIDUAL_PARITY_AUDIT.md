# Phase 08 Residual Dashboard Parity Audit

**Status:** Source formulas verified; narrowed Task 06 implementation and owner-reported verification complete; Task 06 owner accepted.  
**Reviewed:** 2026-11-28  
**Branch:** `phase-08`  
**Workbook:** owner-uploaded `Trading_Playbook_Case_Study_Main.xlsx`, opened read-only.

## Purpose

Reconcile the accepted Phase 08 Task 03 Execution & Discipline presentation against the authoritative workbook formulas, Phase 07 aggregate calculator/API, and current Dashboard UI. This follow-up does not reopen Phase 07 or alter accepted Dashboard slices. It adds only source-defined outputs omitted from the existing API/UI.

## Corrected findings from source verification

The earlier five-item gap list contained two incorrect assumptions and one item that is not a workbook requirement:

1. **Average trades/week — not a workbook metric.** The workbook defines average trades/day (`Dashboard!G39`), most trades in one week (`Dashboard!G40`), weeks traded (`Dashboard!D40`), and weeks over weekly limit (`Dashboard!J40`). It contains no average trades/week formula. Do not implement one as parity work.
2. **Mistake-tag share — genuine API/UI gap.** `Dashboard!M41` divides included Trades with normalized tag other than `None` by all included Trades. If there are no included Trades, it returns numeric zero.
3. **Full-evidence share — genuine API/UI gap.** `Dashboard!D42` divides included Trades with at least four evidence links by all included Trades. If there are no included Trades, the workbook displays an en dash. The API currently exposes only the qualifying count, and the UI displays that count rather than the percentage.
4. **Losing-streak alert — source behavior exists, API/UI output is missing.** `Dashboard!B43` compares the current signed streak to named range `StreakAlert` (`Settings!$C$14`); it triggers when the current streak is negative and its absolute magnitude is greater than or equal to the configured threshold. The default is 3. `Trade Log!BV6` establishes sequence semantics: included wins/losses extend or restart the signed streak, included break-even resets to zero, and filtered-out rows carry the previous streak forward. The API currently exposes current/max streaks but not the configured threshold result.
5. **Low-sample flags — genuine API/UI gap for the Execution & Discipline tables.** The workbook flags non-empty Plan-followed rows (`Dashboard!L47:L48`), adherence bands (`L52:L55`), and configured mistake-tag rows including `None` (`L59:L68`) with `low sample` only when count is strictly less than named range `MinBreak` (`Settings!$C$9`). Zero-trade rows remain blank; count equal to the minimum is not flagged. The API's generic execution performance summaries currently omit this flag, although other Dashboard breakdown families already expose their own low-sample flags.

## Verified source formulas and edge behavior

- `Dashboard!M41`: `=IF(COUNTIFS(tl_inc,1)=0,0,COUNTIFS(tl_inc,1,tl_tagn,"<>None")/COUNTIFS(tl_inc,1))`.
- `Dashboard!D42`: `=IF(COUNTIFS(tl_inc,1)=0,"–",COUNTIFS(tl_inc,1,tl_evid,">=4")/COUNTIFS(tl_inc,1))`.
- `Dashboard!B43`: losing alert term is `-MIN(0,IFERROR(LOOKUP(1E+99,tl_streak),0))>=StreakAlert`.
- `Trade Log!BV6`: `=IF(A6="","",IF(BN6=1,IF(BB6>0,IF(N(BV5)>0,N(BV5)+1,1),IF(BB6<0,IF(N(BV5)<0,N(BV5)-1,-1),0)),N(BV5)))`.
- `Dashboard!L47` (copied across the three table families): `=IF(OR($B47="",$E47=0),"",IF($E47<MinBreak,"low sample",""))`.
- `MinBreak` resolves to `Settings!$C$9` (default 10); `StreakAlert` resolves to `Settings!$C$14` (default 3).

## Narrowed Task 06 — authorized scope

The owner approved proceeding with the recommended correction, subject to the workbook-derived scope above. Implement only:

- Backend/API mistake-tag share and full-screenshot-evidence share, preserving their distinct empty-population semantics.
- Backend/API losing-streak alert boolean and applied threshold, using the configured `SettingsProfile.losing_streak_alert`.
- Backend low-sample flags for Plan-followed, adherence-band, and configured mistake-tag performance rows; render API-supplied flags in the three Execution & Discipline tables.
- Pure calculation tests, API regression tests, and frontend rendering tests for numerators, denominators, configured thresholds, inclusive/strict boundaries, empty groups, and break-even/filter-sequence behavior.
- Update API contracts and project documentation; keep analytics in the backend and React presentation-only.

Do **not** implement average trades/week. Do not alter existing counts, accepted Performance/Risk & Reward/Market Behaviour/chart slices, workbook contents, dependencies, workflows, or branch structure. Preserve the combined Dashboard filters, Phase 06 all-statistics eligibility, persisted Trade order, and configured Settings values. CI remains paused and must not be triggered.

## Acceptance gates

1. Source formula evidence recorded in `WORKBOOK_DASHBOARD_AUDIT.md` and `WORKBOOK_FORMULA_AUDIT.md` before implementation.
2. Backend Ruff, focused calculation/API tests, and full backend tests run by the owner on Windows 10.
3. Frontend focused/full tests, lint, typecheck, and build run by the owner on Windows 10.
4. Owner visually reviews the changed Execution & Discipline KPIs, alerts, and sample flags before accepting Task 06.

This work is a Phase 08 API/presentation follow-up against the closed Phase 07 calculation layer. It does not reopen Phase 07 or authorize integration/branch changes.


## Implementation status — authored on phase-08

The narrowed source-defined follow-up is now authored:

- `calculate_execution_behavior` returns `mistake_tag_share`, `full_screenshot_evidence_share`, `losing_streak_alert`, and `losing_streak_alert_threshold`.
- The calculator receives `min_trades_breakdown` and `losing_streak_alert` from the persisted Settings profile, with workbook defaults only as defensive fallbacks.
- Plan-followed, adherence-band, and configured mistake-tag performance summaries include `flag` with the verified non-empty/strictly-less-than semantics.
- The Dashboard displays the two shares with their existing counts as notes, renders the API-provided losing-streak alert, and adds the Sample column to the three Execution & Discipline tables.
- Calculation, API, and frontend regression cases were authored for shares, empty populations, configured thresholds, streak reset, low-sample boundaries, and display.

**Verification is not claimed.** The assistant did not run the repository's backend or frontend test suites. The owner must run backend Ruff/focused and full pytest, frontend focused/full tests/lint/typecheck/build on Windows 10, and visually review the changed Execution & Discipline group. CI remains paused.


## 2026-11-28 — Phase 08 Task 06 Execution & Discipline — owner accepted

The owner explicitly approved the updated Execution & Discipline section after visual review. Together with the previously reported Windows 10 automated checks, this closes Task 06's implementation, automated-verification, and visual-acceptance gates.

**Owner-reported Windows 10 automated results:**
- Backend Ruff: passed.
- Full backend pytest: **193 passed, 1 skipped in 13.49s**. The expected skip is `backend/tests/test_database_paths.py:72`, which checks POSIX-only permission semantics.
- Full frontend test suite: passed; exact test-file/test counts were not supplied.
- Frontend ESLint, TypeScript typecheck, and Vite production build: passed.

The owner explicitly approved the visual presentation. No itemized screenshot checklist was supplied. Exact tested HEAD, runtime versions, full command transcripts, frontend test counts, and working-tree/synchronization state remain unknown and are not inferred. This is owner-run local evidence, not CI. GitHub Actions remains paused and was not triggered.

**Task 06 status: OWNER ACCEPTED.** The workbook-defined mistake-tag share, full-evidence share, configured current losing-streak alert/threshold, and low-sample flags are implemented and accepted. Average trades/week remains intentionally excluded because the workbook does not define it. Phase 08 remains in progress; this acceptance does not authorize integration, branch changes, CI, or work outside the next roadmap-defined slice. Continue only on `phase-08`; preserve all branch-safety rules.
