# Phase 09 Implementation Plan

**Status (2026-11-30):** All five screens (shared shell, Dashboard, Reports, Journal, Playbooks, Settings) have owner visual acceptance. The latest Settings/catalog refinement has owner-run Windows 10 frontend verification: 65 tests passed across 6 files; lint, typecheck, and production build passed. The transcript omitted tested HEAD and working-tree status. The archived Playbook desktop row layout is visually accepted after the two-column grid correction. The owner confirmed the narrow-viewport catalog layout works. Catalog modal Tab/Shift+Tab focus containment and regression coverage are authored. D-045 adds a free-form Text Concept input while retaining legacy Dropdown records; owner verification and visual/browser keyboard review remain open. GitHub Actions is paused.
**Recorded:** 2026-11-28  
**Development branch:** `phase-09-v2` only  
**Visual comparison target:** Edge Ledger reference screenshots at 1440 × 900 in light and dark themes, plus a narrow viewport.  
**Normative UI source:** `design/edge-ledger/` and `docs/EDGE_LEDGER_UI_REFERENCE.md`.

## 1. Objective and authority

Implement the Edge Ledger composition across Dashboard, Journal, Reports, Playbooks, and Settings in staged, owner-reviewed slices.

The owner explicitly designated `design/edge-ledger/` as the strict and sole UI reference for the entire project. It supersedes `design/WebUI/` and earlier screenshot-derived layout directions. Read the complete UI reference document, prototype source comments, CSS visual specification/tokens, and reference README before UI work. Match the reference screenshots first, then adapt to the repository's existing React 19 + TypeScript + Vite frontend, CSS conventions, FastAPI API layer, accessibility requirements, and approved architecture.

The source workbook and documented authority hierarchy remain authoritative for product behavior. Edge Ledger governs presentation only: composition, hierarchy, labels, placement, visual tokens, and interaction patterns. The frontend presents API results; it must not recreate financial analytics or infer missing data. Do not copy demo records, mock calculations, in-memory persistence, or prototype-only capabilities. Do not add dependencies without owner approval.

## 2. Non-negotiable repository rules

- Work only on `phase-09-v2`.
- Preserve `phase-09`, `main`, and every other branch unchanged.
- Never merge, rebase, force-push, rewrite history, or perform branch integration without new explicit owner instruction.
- Read the current `README.md` and `docs/AI_CONTEXT.md` before planning, coding, reviewing, or changing documentation. Also read current `PROGRESS.md`, `ROADMAP.md`, and `DECISIONS.md` at the start of a work session.
- Inspect the current repository state before assuming a local checkout or prior work is synchronized.
- GitHub Actions is paused. Do not trigger CI or modify workflow files without explicit authorization.
- Do not proceed to the next screen/slice until the current slice has passed its owner-run verification and received explicit visual acceptance.
- Never claim local tests passed without owner-supplied output. Keep local results, CI results, visual acceptance, and not-run checks distinct.

## 3. Implementation sequence and screen boundaries

Follow the screen-specific requirements and exact screenshot targets in `docs/EDGE_LEDGER_UI_REFERENCE.md`.

| Order | Slice | Required boundary |
|---|---|---|
| 1 | Shared application shell | Owner-supplied floating center-left toolbar, auto-reveal/hide, local toolbar-only backdrop blur, Edge Ledger light/dark tokens, fluid 1320px workspace, five icon navigation areas, Add Trade action, hover/focus tooltips, skip link, focus management, and touch/narrow-layout support. |
| 2 | Dashboard API parity | D-038 backend/domain response additions are authored and owner-reported full backend pytest passed (212 passed, 1 expected Windows skip). These provide overall verdict, total Net R, cumulative-R/drawdown series, all-range daily-R series, recent-Trades projection, logged-record count, and expectancy-widget components. The frontend must consume these API values and must not calculate analytics. |
| 3 | Dashboard UI | Reproduce the complete Edge Ledger Dashboard composition exactly: same widgets, placements, labels, contents, hierarchy, and interactions. Use the verified D-038 API fields plus existing API values; preserve workbook formulas, populations, null/zero semantics, and filter exceptions. |
| 4 | Journal | Match the reference Trade View, contextual selected-trade side peek/drawer, centered add/edit workflow, and evidence presentation using existing production fields and APIs. Preserve drafts, validation, diagnostics, archived-reference behavior, and persistence. |
| 5 | Reports | Match the reference's page composition only where supported production report surfaces exist. Do not invent report calculations, exports, or duplicate Dashboard logic. |
| 6 | Playbooks | Match the reference's selected-Playbook information hierarchy and library presentation while retaining the production Concept/Playbook management workflows, archive semantics, accessible tabs, and dynamic catalog behavior. |
| 7 | Settings | Match the reference's compact settings composition while retaining every required production setting, validation rule, persistence behavior, and accessible control. |

Each slice must remain presentation-focused unless an independently justified API/domain change is approved and documented. No UI reference authorizes changing workbook formulas, API populations, persisted schema, validation, or product scope.

## 3A. Dashboard and Reports content placement

The owner clarified that Phase 09 must reproduce Edge Ledger's placement and complete Dashboard composition, not invent a new Dashboard/Reports split. The production inventory is mapped in [Phase 09 Content Placement Audit](PHASE_09_CONTENT_PLACEMENT_AUDIT.md). D-037 approves the placement; D-038 explicitly approves the backend/API extensions required to reproduce all reference Dashboard widgets. The audit and [API Contracts](API_CONTRACTS.md) are the implementation specifications.

The mapping keeps Edge Ledger's Dashboard overview, five-KPI hierarchy, activity row, Playbook analysis, compact breakdown tabs, and target-test placement. Detailed performance statistics move to Reports Overview; session/weekday and entry-hour analysis move to Reports Market behaviour; adherence bands and drawdown/risk diagnostics move to Reports Risk; grouped dimension comparisons move to Reports Compare. Existing workbook-backed information must remain accessible. The entry-hour view is an explicit production extension because the reference's Market behaviour tab shows only session and weekday.

The audit records the API gaps and D-038 now authorizes their backend resolution: overall verdict, total Net R, cumulative-R/drawdown series, all-range daily-R series, filtered recent-Trades feed, logged-record count, and expectancy-widget components. Do not derive these values in React or relabel currency equity as cumulative R. Implement the response contract in the backend/domain layer with Decimal and regression coverage.

This mapping and D-038 are approved scope decisions. The shared-shell gate has been cleared by the owner's reported corrected frontend test pass and explicit visual acceptance. Dashboard UI work is now underway; Reports remains gated on Dashboard's own verification and explicit visual acceptance.

## 4. Shared shell — implementation and verification status

Authored on `phase-09-v2`:
- `frontend/src/App.tsx`: removed the old topbar, moved the existing theme toggle into the compact page-heading row, and preserved the five navigation areas, active state, page focus management, skip link, local-workspace indicator, and existing page components.
- `frontend/src/styles.css`: the current owner-directed shell replaces the 200px rail/bottom navigation with a floating center-left toolbar, proximity reveal/hide, toolbar-only backdrop blur, active icon highlight, and hover/focus labels while preserving Edge Ledger light/dark tokens and the fluid workspace.
- `frontend/src/App.test.tsx`: added shell structure, removed-topbar, compact-heading, and theme-toggle state regressions.

The slice does not redesign Dashboard or page-specific content and does not change backend/API/domain/database/workbook/dependencies/workflows.

### Owner-run Windows 10 verification and correction

The owner supplied a run showing:
- Focused `PlaybooksPage.test.tsx`: 14 passed / 1 failed.
- Full frontend suite: 44 passed / 1 failed (45 total).
- The sole failure was a stale assertion in the Playbooks contrast test expecting legacy `.nav-code` width 19px and `.panel-foot` padding 15px. The current Edge Ledger shell uses 17px and 14px. The contrast-ratio checks themselves were no longer failing.
- `npm run typecheck`: completed successfully.
- `npm run build`: succeeded.
- `npm run lint`: included in the command list, but no result appeared in the supplied output; status remains unconfirmed.

A test-only correction is authored: remove unrelated fixed layout-string assertions and calculate light sidebar contrast using the actual Edge Ledger `--brand-subtle` and `--brand-sidebar` tokens. Existing WCAG thresholds remain unchanged. The correction has not yet been rerun by the owner.

### Acceptance gate — shared shell

- [x] Shared shell implementation authored.
- [x] Light/dark contrast tokens corrected without weakening the contrast thresholds.
- [x] Stale legacy layout assertions removed from the contrast regression.
- [x] Owner reports corrected full frontend test suite passed; exact count/transcript/HEAD not supplied.
- [ ] Frontend lint/typecheck/build on the corrected shell revision remain unconfirmed from the supplied result.
- [x] Owner explicitly accepts the shared shell visually.

The shared-shell gate is complete by owner report and explicit acceptance. Dashboard-specific UI composition may proceed. The Dashboard itself remains subject to separate owner-run automated checks and visual acceptance. These are local owner-run reports, not CI; GitHub Actions remains paused.

## 5. Documentation and handoff requirements

For every meaningful slice:
1. Update the relevant UI specification/implementation notes.
2. Update `ROADMAP.md` with the actual status and next gate.
3. Append a dated, evidence-based entry to `PROGRESS.md`.
4. Update `TEST_RESULTS.md` only with executed checks and exact outcomes; record missing output as unconfirmed.
5. Update `CHANGELOG.md` when user-visible behavior changes.
6. Record material owner decisions in `DECISIONS.md`.
7. Fetch back every changed file and verify the final content on `phase-09-v2`.

Do not treat an authored implementation, a passing unit test, a successful typecheck/build, or a prior screen's visual acceptance as evidence that a different screen is accepted.


### Dashboard UI implementation — first composition authored (2026-11-28)

The first Edge Ledger Dashboard composition is authored in `frontend/src/DashboardPage.tsx` and `frontend/src/styles.css`. It follows the reference's filters, verdict/sample banner, active alert chips, five KPI cards, three-column analytical row, recent-trades/monthly-calendar activity row, Playbook analysis, tabbed breakdowns, and target-test table. It consumes the D-038 backend fields directly; chart geometry is presentation-only. Existing detailed workbook metrics remain accessible in a supplementary collapsed section pending their Reports destinations. Recent-trade selection is connected to the existing Journal drawer through `App.tsx` and `TradePage.tsx`.

The Dashboard regression suite has been rewritten for the new composition and interactions. Focused/full frontend tests, lint, typecheck, production build, and owner visual review remain pending. Do not begin Reports until Dashboard is explicitly accepted.


### D-039 Dashboard visual refinement — 2026-11-28

The owner reconfirmed exact Edge Ledger Dashboard composition and rejected the hybrid eight-chart layout. This supersedes the earlier hybrid Dashboard direction; no equity/drawdown + six breakdown/hour chart matrix may appear anywhere on the Dashboard, including collapsed details. The existing Edge Ledger sequence remains unchanged: filters/verdict, active alerts, five KPI cards, expectancy/cumulative-R/daily-R row, recent Trades/monthly calendar, Playbook analysis, breakdown tabs, and target test.

The Dashboard refinement applies the compatible design principles and restrained brand palette only. The authored slice removes the legacy eight-chart Dashboard matrix and its unused rendering helpers/styles, retains the detailed workbook-backed metrics in the collapsed supplementary area, and adds Dashboard-scoped light/dark tokens and interaction/typography/spacing refinements. Stone Grey, Deep Indigo, Vermillion, Black Basalt, Bone, and Glacier Blue are mapped to neutral/brand roles; positive green, negative red, warning amber, and Edge Ledger selection remain semantically distinct. No backend/API/domain/formula/data/schema/dependency/workflow changes are part of this slice.

A regression assertion prevents the rejected Dashboard chart matrix from returning. Owner-run focused/full frontend tests, lint, typecheck, build, and visual review remain pending for this refinement. Do not begin Reports until Dashboard receives explicit visual acceptance.


### D-040 — Reports implementation authored — 2026-11-28

The owner confirmed the D-039 frontend tests passed and explicitly accepted the Dashboard visually. This clears the Reports start gate; exact test transcript/count/HEAD were not supplied, and lint/typecheck/build are not inferred.

The complete former Dashboard supplementary disclosure is moved into frontend/src/ReportsPage.tsx. Reports follows the Edge Ledger four-tab composition:
- Overview: detailed workbook statistics, execution/discipline KPIs, full plan-followed and mistake-tag performance tables.
- Market behaviour: session and weekday panels, entry-hour breakdown, and concept contribution.
- Risk: adherence bands, account-currency equity/drawdown, recovery factor, reward/risk, and MAE/MFE diagnostics.
- Compare: Playbook, Symbol, Session, Direction, Phase, Status, and Weekday dimensions.

The page uses the existing /api/dashboard/aggregates endpoint and the same five filters as Dashboard. Documented date-range-only comparison exceptions remain intact. The Dashboard no longer contains the supplementary disclosure. No backend/API/domain/calculation/database/workbook/dependency/workflow/CI change was made.

frontend/src/ReportsPage.test.tsx, App navigation coverage, and a Dashboard absence regression are authored. The owner reports corrected frontend tests passed and confirms Reports visual review is satisfactory; screenshots are not required as documentation evidence. Reports is owner-accepted. Exact test transcript/count/HEAD were not supplied; corrected-run lint, typecheck, and production build remain unconfirmed.


D-040 clarification: Reports consumes the exact same Dashboard filter state hoisted in the App shell. It does not render a second independent Reports filter bar. The active Playbook, Phase, Status, From, and To selections persist while navigating between Dashboard and Reports; both pages request aggregates using the same normalized filter values. This mirrors the Edge Ledger prototype's shared filter state.


### Journal Trade View rework — authored 2026-11-28

The current Journal implementation is authored in `frontend/src/TradePage.tsx`, `frontend/src/App.tsx`, and `frontend/src/styles.css`:
- Shared Dashboard filter state is passed into Journal; the same filter values drive the existing aggregate API request and the visible Trade list.
- Four reference-order KPI cards consume `GET /api/dashboard/aggregates`, including the cumulative-R sparkline data. The frontend does not recalculate financial analytics.
- The Trade list is a full-width compact table with the eleven reference columns, date/sequence ordering, and click/keyboard row activation.
- Existing Trade selection opens a contextual right-side drawer with newer/older navigation, Notes/Stats/Playbook tabs, result/adherence context, workbook diagnostics, and evidence presentation.
- Add/Edit uses a separate centered modal. Existing persisted fields, draft behavior, validation, archived references, and save APIs remain in place.
- Playbook rule grouping uses the existing `/api/playbooks` selected Concept IDs and `/api/concepts` current roles, while presence values and adherence remain Trade/API-owned.
- Whole page and By timeframe modes render the existing Summary notes and Weekly/Daily, 4H/1H, M15, Entry, and Exit link fields. Prototype image upload and rich-text editing are intentionally excluded because they are not part of the approved production data model.

No backend/API/domain/calculation/database/workbook/dependency/workflow change was made. The slice is authored only; focused/full frontend tests, lint, typecheck, production build, and explicit owner visual acceptance remain pending. Reports is already owner-accepted; Journal is the current gate. Do not begin Playbooks until Journal is verified and accepted.

### 2026-11-29 — Journal syntax correction checkpoint

The first owner verification attempt found a parser error in `TradePage.tsx` line 250. The extra closing parenthesis in the filtered-trade `.filter(...).sort(...)` expression is corrected on `phase-09-v2`. The first run's 32 passing tests came from four other suites; TradePage/App suites did not collect. ESLint emitted a Fast Refresh warning; typecheck/build stopped at the syntax error. Rerun all focused/full frontend tests, lint, typecheck, and build before visual review or Playbooks. No pass is inferred.

### 2026-11-29 — Journal focus and lint correction checkpoint

After the syntax correction was pulled, the owner reported 12/13 focused TradePage tests, 7/7 App tests, and 51/52 tests in the full frontend suite. The only test failure concerns returning focus to the Trade-table action after cancelling the Edit modal. ESLint reported two React-hook errors in `TradePage.tsx` (synchronous summary state reset in an effect and passing `event.currentTarget` through the edit handler), plus the existing Dashboard Fast Refresh warning. Typecheck and production build passed.

The focus and lint corrections are authored in `TradePage.tsx` on `phase-09-v2` at `1edebb831330b16307dd8e4047fdd95b126908bd`. They remain pending owner rerun. Keep the Journal acceptance gate open until focused/full tests, lint, typecheck, build, and owner visual acceptance are complete. Do not start Playbooks. CI remains paused.

The existing Dashboard Fast Refresh warning is also addressed in source by moving shared filter types/defaults to `frontend/src/dashboardFilters.ts`; all consumers were updated. This is not yet verified. Keep lint and the full Journal acceptance gate open pending owner rerun.

### 2026-11-29 — Journal New/Edit Trade modal parity

The current production Add/Edit editor was compared directly with the Edge Ledger prototype's `modalH()`, `hb()`, `stats()`, `chk()`, and `evh()` composition and the corresponding `.md` / `.eg` styles. The authored refinement now follows the reference structure: centered modal header with Save/Close, Symbol / Direction / Date / Time / Playbook / Phase / Status selector bar, 320px left result/prices/Playbook-checklist column, and right Evidence and notes column. The role checklist uses production Playbook selected Concept IDs and current Concept roles; active Concepts outside the Playbook remain separately available. Archived references, existing persisted notes/evidence links, diagnostics, incomplete drafts, and backend-owned calculations remain authoritative. Prototype-only demo data, browser financial calculations, image upload, rich-text editing, and new persisted fields are excluded.

The owner reports the first four Journal visual checks complete (desktop light, desktop dark, narrow responsive, Trade drawer/navigation). The editor-specific regression test has been updated to assert selector order, the two-column layout, and the role-grouped checklist. Relevant source/test commits are on `phase-09-v2`; no owner-run verification of this revision has been supplied. Focused/full frontend tests, lint, typecheck, build, and explicit New/Edit modal visual acceptance remain pending. Do not begin Playbooks until the Journal gate is cleared. GitHub Actions remains paused.


### 2026-11-29 — Owner floating toolbar override (current shell refinement)

The owner supplied `design/references/toolbar/` and explicitly requested that it replace the persistent sidebar before Playbooks starts. The production shell is adapted in React/TypeScript: top Add Trade action opens the existing Journal modal; Dashboard, Journal, Reports, Playbooks, and Settings use the reference icons/order; active state is highlight-only; names are hover/focus tooltips. The toolbar is centered vertically at the left edge, floats over the page, reveals near the left-edge proximity zone, and applies translucent backdrop blur only to its own panel. It does not reserve page width or add a full-screen overlay. Theme colors come from the current repository tokens. Keyboard shortcuts from the supplied reference are retained, while keyboard focus, touch reveal, reduced motion, and the skip link remain supported. Automated checks and owner visual acceptance for this shell refinement are pending; do not start Playbooks until this shared-shell change is verified and accepted. GitHub Actions remains paused.


### Playbooks — implementation authored (2026-11-29)

Selected-Playbook tabs, summary/performance context, and role-grouped Rules table are authored. The new read-only API returns workbook-eligible Playbook performance and per-Concept follow rate, Net R, PF, and win rate using backend Decimal calculations. The existing archive API is exposed in the UI; active catalogue reads exclude archived Playbooks, while historical Trade references remain intact. Owner-run verification and visual acceptance are pending. Do not advance to Settings until this gate clears.


## 2026-11-30 — Settings screen implementation slice

The D-044 Playbooks gate has cleared by owner report. Settings is now the active screen in the Phase 09 sequence.

The Settings UI must follow the Edge Ledger compact single-card composition while preserving the complete production configuration contract. Put P/L mode first; group numeric assumptions in two columns; retain instrument multipliers, editable session names/start hours, mistake tags, and the existing data-portability status. Continue using the existing Settings API and validation. Do not add import/export/backup placeholder actions or make backend/schema changes as part of this presentation slice.

Implementation is authored in `frontend/src/SettingsPage.tsx` and `frontend/src/styles.css`, with regression updates in `frontend/src/SettingsPage.test.tsx`. Owner-run focused/full frontend checks, lint, typecheck, build, light/dark desktop comparison, narrow layout, keyboard/focus review, and explicit Settings visual acceptance remain pending. See `docs/TEST_RESULTS.md` for the verification commands and evidence boundary.


## 2026-11-30 — Settings width and catalog archive refinement

The owner requested the Settings configuration surface use the available desktop content width and requested independent archive disclosure controls in the Concept and Playbook libraries. Active records remain visible by default. Each Show archived control reveals a distinct archive section at the bottom of its library, including Restore actions. The existing unfiltered GET /api/playbooks endpoint is used to retrieve archived Playbooks; no backend or schema changes are authorized.

Implementation is authored in SettingsPage.tsx, PlaybooksPage.tsx, and styles.css. The initial owner transcript exposed three stale Playbooks test fixtures that mocked the former active-only endpoint. Test fixtures and archived-Concept visibility coverage were corrected in d04ea1299e9122f088b0af2b4f4797d7e8db8d73. Corrected tests and the full frontend checks remain pending. Complete the documented desktop light/dark, narrow-width, and keyboard/focus review before accepting the slice.


## 2026-11-30 — Archived catalog row layout correction

Owner visual review found that archived Concept and Playbook rows collapsed their detail column to the 30px ordering-control track. Active rows contain three grid children, but archived rows intentionally omit the ordering controls and contain only details plus actions; the shared three-column grid therefore placed details in the narrow first track. The CSS now gives archived rows a two-column desktop layout (details flex, actions intrinsic) and a stacked narrow layout (actions below details). This is presentation-only; active rows, archive/restore behavior, APIs, data, and Settings are unchanged. Owner rerun and visual acceptance are pending.



## 2026-12-01 — Dashboard D-046 implementation status

The owner approved a Dashboard-only presentation refinement, recorded in D-046. The implementation is authored in DashboardPage, App theme-toggle presentation, styles, and Dashboard tests. It preserves the existing API and data shapes. Recent-trade direction/Playbook name and cumulative-point date/per-trade R remain unavailable from the existing response and are not fabricated. Run the full local frontend checks and obtain light/dark/responsive owner acceptance before considering this slice complete. No backend/API/schema/workbook/dependency/workflow changes are included.
