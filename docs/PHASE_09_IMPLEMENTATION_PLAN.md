# Phase 09 Implementation Plan

**Status:** First representative slice and Performance chart placement are owner-accepted; the owner reports all frontend automated checks passed for the placement. The monthly R calendar is authored on `phase-09`; its backend/frontend verification and visual review are pending.  
**Recorded:** 2026-11-28  
**Development branch:** `phase-09`  
**Primary target:** Windows 10 desktop, 1920 × 1080 visual review baseline; responsive narrow layouts remain required.

## 1. Objective and boundaries

Phase 09 integrates and refines the existing application UI using the owner-approved design principles and Hybrid Analytical Dashboard direction in `PHASE_09_DESIGN_DIRECTION.md`.

This phase is presentation and interaction refinement. It must not change workbook-defined behavior, backend calculations, API populations, persistence semantics, or approved product scope. The frontend remains a presentation layer: it must not calculate financial analytics or reconstruct missing API values.

The eight-chart horizontal-overflow redesign is the first major product-facing target because it is the explicitly accepted Phase 08 deferral. The redesign must retain every category and the existing API population distinctions.

## 2. Repository audit findings

### Application shell

- `App.tsx` owns the five-area navigation, page heading, local theme toggle, and shared shell.
- The desktop shell uses a persistent 248px left sidebar; narrow layouts switch to a fixed bottom navigation.
- The current content width is capped at 1180px, which does not use the available 1920px dashboard canvas effectively.
- Navigation, status, and theme controls are implemented directly in the shell. Preserve the existing five-area information architecture and keyboard focus behavior.

### Styling and design tokens

- Styling is concentrated in one large `frontend/src/styles.css` file.
- Existing CSS variables cover basic colors and focus, but spacing, typography scale, radii, elevation, semantic chart colors, and motion are not consistently tokenized.
- Component styling contains repeated literal spacing, borders, font sizes, and surface treatments.
- Light and dark themes already exist and must remain functionally equivalent. Existing focus-visible and reduced-motion behavior must be preserved or improved, not regressed.
- No new dependency is justified for the design-system work. Continue using the existing React/CSS/SVG stack.

### Dashboard and chart implementation

- `DashboardPage.tsx` owns the API-backed Dashboard, its data types, metric/table components, and all eight SVG chart renderers.
- The Dashboard correctly receives API analytics and formats values for display; that authority boundary must remain unchanged.
- The current chart grid uses two columns. The line renderer uses a fixed 720px SVG viewBox; the category renderer expands its SVG width based on category count.
- All six category charts currently use the same vertical-column renderer. Dynamic category counts therefore create wide SVGs and horizontal chart scrollbars.
- The owner-approved Phase 09 direction instead requires horizontal diverging bars for Playbook, Instrument, Session, and Weekday; chronological vertical columns for Entry Hour Net P/L; and vertical columns with a zero reference for Entry Hour Average R.
- Equity remains a line chart. Drawdown changes to an area + line treatment with a clear zero reference and negative drawdown direction.
- The current Dashboard already distinguishes the date-range-only Playbook comparison population from combined-filter breakdowns. This must not be altered.
- Existing Market Behaviour tables, including the direction and concept-contribution tables, remain in place. The chart redesign must not remove or cap table rows or chart categories.

### Other screens and scope

- Journal, Playbooks, and Settings are existing production page components with established workflows, validation, and persistence. Their **data behavior** remains out of scope for layout refinement; their card/section arrangement is now explicitly in scope under the owner's 2026-11-28 direction to reproduce the five-page `design/WebUI/` composition.
- Reports remains a scheduled placeholder surface. Match the reference page's compact tabbed/report-panel composition only when its approved production surface is implemented; do not invent report functionality, analytics, exports, or duplicate Dashboard calculations.
- `design/WebUI/` is the normative source for page composition, content grouping, relative sizing, card placement, two-/three-column grids, and compact density across Dashboard, Journal, Reports, Playbooks, and Settings. It is **not** authoritative for mock data, domain logic, calculations, persistence, field inventory, or prototype-only interactions. The source workbook, API contracts, product specification, and documented authority hierarchy remain authoritative for behavior.
- The normative UI specification's general density requirement is reinforced: avoid unnecessary vertical scrolling and oversized cards. At 1920 × 1080, use the reference's compact spatial arrangement and available width. Preserve normal page scrolling where real content exceeds the viewport; do not clip, hide, cap, or silently discard records, settings, rules, or analytical rows to force a one-screen fit.
- The newer owner-approved Phase 09 direction continues to govern responsive behavior: reflow grids at narrower widths and avoid nested horizontal scrolling where practicable. Keep the reference's desktop two-pane relationships where appropriate, then stack them cleanly on narrow screens.

## 3. Proposed design-system foundation

Create a small, CSS-native token layer in `styles.css`, grouped by purpose and mapped for both themes:

1. **Color:** canvas, surface levels, primary/secondary text, border, focus, accent, positive, negative, warning, neutral, and chart-specific semantic colors.
2. **Typography:** body and display families using the existing local/system stack; a restrained type scale; weights; line heights; letter spacing; tabular-number utility.
3. **Spacing:** a consistent compact spacing scale for page gutters, section gaps, card padding, and control spacing.
4. **Shape and depth:** shared radii, border widths, and restrained elevation/surface separation.
5. **Layout:** shell/sidebar widths, content max-width, dashboard grid gaps, and chart minimum sizing.
6. **Interaction:** visible focus treatment, control states, and motion durations/easing with reduced-motion fallback.

Use existing class-based component patterns and CSS custom properties rather than introducing a component library or styling dependency. Extract a shared React component only when it removes real duplication and does not broaden the refactor.

### Owner-supplied brand palette

The owner supplied these exact anchors on 2026-11-28: light Stone Grey `#B8BECB`, Deep Indigo `#142950`, Vermillion `#E93D0D`; dark Black Basalt `#0B1013`, Bone `#E8F3F6`, and Glacier Blue `#1BA8CD`. Map them to semantic CSS variables with contrast checks. Positive/negative/warning states remain distinct from brand accents.

## 4. Screen-by-screen refinement plan

| Order | Surface | Planned refinement | Explicit non-goals |
|---|---|---|---|
| 1 | Shared shell | Match the reference's compact desktop shell, persistent left navigation, content width, heading rhythm, theme control, and narrow bottom navigation. | No new navigation areas, routing system, or account/cloud UI. |
| 2 | Dashboard | Match the reference's compact KPI-first hierarchy, filter/hero placement, chart and analytical-panel grouping; retain the owner-approved eight-chart hybrid matrix and the requested placement directly after the first six primary KPI cards. | No metric, filter, population, calculation, or workbook parity changes. No category caps, aggregation, truncation, or fabricated values. |
| 3 | Journal | Match the reference's two-pane trade list/editor arrangement; compact trade toolbar; editor/checklist and evidence panel grouping; whole-page evidence order with Summary/HTF/M15 above side-by-side Entry and Exit at desktop widths. | No workflow, field, validation, evidence-storage, or persistence changes; no image upload. |
| 4 | Reports | When the scheduled surface is implemented, match the reference's compact tab bar and grouped two-column analytical panels/tables. | No invented report functionality, analytics, exports, or duplicate calculation path. |
| 5 | Playbooks | Match the reference's selected-Playbook header/thesis grouping, compact two-column descriptive fields, and full-width rules table. Keep the production Concept/Playbook library workflows and accessible tab behavior. | No catalog behavior, role semantics, archive lifecycle, or relationship changes. |
| 6 | Settings | Match the reference's compact configuration panel and two-column field arrangement, while grouping all required production settings into clear compact sections. | No settings schema/default/validation changes; do not omit production-required settings. |

This is a staged plan, not blanket authorization to change all screens at once. The owner has now explicitly selected the five-page WebUI layout as the target for Phase 09. Complete the current Dashboard chart-placement follow-up verification first; then implement the remaining page compositions in roadmap order, each with focused tests and an owner review checkpoint. Do not treat the five-page direction as permission to change data behavior or prototype-only functionality.

## 5. First representative implementation slice

After owner approval of this plan, the recommended first code slice is the **shared token foundation plus the Dashboard chart region only**:

- Add the CSS token groups and theme mappings.
- Apply the tokens only to the app shell and Dashboard chart components needed for the representative sample.
- Rework chart renderers according to the approved chart-type matrix.
- Rework the chart grid to the approved hybrid composition: Equity and Drawdown as the prominent first row; Playbook, Instrument, and Session in the next three-column row; Weekday, Entry Hour Net P/L, and Entry Hour Average R in the final three-column row.
- Preserve all eight charts and the surrounding Market Behaviour tables.
- Keep all chart data sourced from the existing API response.

This gives the owner a representative desktop and responsive sample of the new visual language before it is propagated to Journal, Playbooks, and Settings.

## 6. Chart-specific implementation and acceptance requirements

| Chart | Rendering | Required behavior |
|---|---|---|
| Equity Curve | Line | Preserve filtered trade order and trade index; retain whole-number axis display only. |
| Drawdown % | Area + line | Draw below the zero reference in the negative direction; retain whole-percent axis display only. |
| Net P/L by Playbook | Horizontal diverging bars | Date-range-only population; all configured Playbooks, including zero-trade rows where supplied; visible zero baseline. |
| Net P/L by Instrument | Horizontal diverging bars | Combined-filter population; retain every configured instrument row; visible zero baseline. |
| Net P/L by Session | Horizontal diverging bars | Combined-filter, time-of-day-eligible population; preserve configured session order and all rows. |
| Net P/L by Weekday | Horizontal diverging bars | Combined-filter, date-only eligible population; preserve Monday–Sunday order and all rows. |
| Net P/L by Entry Hour | Vertical columns | Combined-filter, time-of-day-eligible population; preserve chronological 00:00–23:00 sequence. |
| Average R by Entry Hour | Vertical columns | Same entry-hour population; preserve null/unavailable values and a visible zero reference. |

For all charts:
- Do not round or mutate API values; apply only the documented display formatting.
- Distinguish unavailable/null values from numeric zero.
- Retain negative and exact-zero semantics; never create a misleading minimum-height zero bar.
- Provide accessible names/descriptions and useful tooltips or equivalent text where necessary.
- Use tabular numerals for numeric ticks and values.
- Avoid chart-level horizontal scrolling at the 1080p baseline and narrower widths. Reflow the page and adjust chart geometry/label density without removing categories.
- Respect light/dark contrast, keyboard/touch interaction, and reduced-motion preferences.

## 7. Verification and review gates

For each implementation slice:

1. Add or update focused regression tests for layout logic, chart semantics, accessible labels, empty/null behavior, and responsive class/layout decisions where testable.
2. Run the focused frontend tests, then the full frontend suite, lint, typecheck, and production build on the owner's Windows 10 environment.
3. Record only results actually reported by the owner. Do not infer local test success or CI behavior.
4. Owner visually reviews the representative screen at 1920 × 1080 and narrower widths, in light and dark themes, including keyboard focus and reduced-motion behavior.
5. Do not proceed to broad application of a shared pattern until the representative sample is explicitly accepted.
6. Keep README, AI_CONTEXT, ROADMAP, PROGRESS, TEST_RESULTS, and affected specifications synchronized.

GitHub Actions remains paused. Do not trigger CI or edit workflow files unless the owner explicitly changes that instruction.

## 8. Branch and integration boundary

Phase 09 development is restricted to the existing `phase-09` branch. Do not modify `main`, `phase-08`, or any other branch. Do not merge, rebase, force-push, rewrite history, or perform any other integration/branch operation without a new explicit owner instruction. The local Windows checkout's synchronization state is unknown until the owner confirms it.

## 9. Current status

- Phase 09 branch exists and is based on the Phase 08 merge commit.
- Owner-approved design principles and chart types are documented.
- Owner supplied and approved the light/dark brand palette; exact values are recorded in `PHASE_09_DESIGN_DIRECTION.md`.
- Shared CSS theme tokens, shell palette mapping, wider content canvas, and responsive eight-chart Dashboard redesign are authored on `phase-09`.
- Four category breakdowns now use horizontal diverging bars; entry-hour charts use chronological columns; drawdown uses an area + line treatment.
- Regression coverage was updated for the eight charts, negative category bars, null hourly values, and chronological hour labels.
- The owner reports the corrected full frontend `npm test` suite passed on Windows 10; exact counts/transcript and tested HEAD are not inferred.
- ESLint, typecheck, and production build are owner-reported passed; owner visual review remains pending.
- Next gate: remaining Windows 10 automated checks and owner visual review in light/dark themes at 1920 × 1080 and narrower widths.


### Verification incident — 2026-11-28

The first owner-run focused Dashboard test attempt failed during TSX transformation before test execution (0 tests). A missing closing brace in the category chart's inline style JSX expression was corrected on `phase-09`. Owner rerun is required before treating the focused test gate as passed. All other automated checks and visual review remain pending.


### Full-suite regression follow-up — 2026-11-28

The owner's first full `npm test` run compiled and executed five frontend test files: 39 passed and 1 failed. Dashboard passed all 11 tests. The sole failure was the Playbooks stylesheet test's literal expectations for pre-Phase 09 token names. The test now checks the approved Phase 09 token references and actual light/dark sidebar contrast. No application behavior or CSS was changed for this correction. The owner must rerun the test suite; no pass is claimed. Lint, typecheck, build, and visual review remain pending.


### Corrected frontend test suite — 2026-11-28

The owner reports that the corrected full frontend `npm test` suite passed on Windows 10. This clears the full test-suite gate for the first representative slice. The earlier 39/40 result and test-only Playbooks token correction remain in the audit trail. Exact test counts/transcript, runtime versions, tested HEAD SHA, and local synchronization are not inferred. ESLint, typecheck, production build, and owner visual review remain pending. Do not extend the design system to other screens or proceed to the next Dashboard section until the remaining automated checks and explicit visual acceptance are complete.


### Frontend automated verification — 2026-11-28

The owner reports all four frontend automated checks passed locally on Windows 10: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. The reported production build used Vite 6.4.6, transformed 33 modules, and completed in 1.15 seconds. Exact test counts/transcript, runtime versions beyond the reported Vite version, tested HEAD SHA, and local synchronization are not inferred. Automated verification for the first representative slice is cleared. The remaining gate is explicit owner visual acceptance at 1920 × 1080 and narrower widths in both themes, including keyboard focus and reduced-motion behavior. Do not extend the design system to other screens or proceed to the next Dashboard section until visual acceptance is recorded.


## Owner-approved Performance chart placement follow-up — 2026-11-28

The owner accepted the visual result of the first representative slice and requested a focused layout refinement: move the complete eight-chart block into the Performance disclosure, immediately after the first six primary KPI cards and before the secondary metric grid. Remove the chart block from Market Behaviour; leave Market Behaviour's comparison and breakdown tables intact.

**Implementation boundary:** frontend presentation order and regression coverage only. Do not change API contracts, calculations, filters, chart populations, chart types, series values, null/zero semantics, category completeness, or dependencies. Keep work on `phase-09`. The previous four automated frontend checks and visual acceptance refer to the pre-follow-up layout; the owner must rerun local checks and visually review the updated placement before this follow-up is considered accepted. GitHub Actions remains paused.


## Owner-directed five-page WebUI layout alignment — 2026-11-28

The owner explicitly directs that production card and section arrangements across all five pages match the composition in `design/WebUI/`: Dashboard, Journal, Reports, Playbooks, and Settings. This is stronger than merely borrowing its colors or general visual style. Treat the reference's page composition, section order, compact card density, relative sizing, desktop grids, and split-pane relationships as the layout target.

The implementation mapping is recorded in Section 4. In particular:
- Dashboard: compact KPI-first composition, filters and verdict area, approved eight-chart matrix, then grouped analytical panels/tables.
- Journal: persistent trade list on the left and selected-trade editor on the right; group trade details/checklist separately from evidence and notes; preserve the desktop Summary/Weekly-Daily/4H-1H/M15 then side-by-side Entry/Exit arrangement.
- Reports: compact tabs and grouped two-column analytical panels/tables when the scheduled Reports surface is implemented; retain its current placeholder status until its roadmap authorization.
- Playbooks: compact selected-Playbook/thesis header, grouped descriptive fields, and full-width rules table, while preserving production Concept/Playbook catalog workflows.
- Settings: compact grouped configuration panel and two-column field layouts, without omitting any production-required setting groups.

The goal is to remove **unnecessary** vertical page length by using the reference's spatial composition and available desktop width. It is not a requirement to force every page into one viewport. Preserve normal page scrolling for genuinely long content and large unbounded collections; never clip, hide, cap, or discard records or fields to imitate a screenshot. Responsive layouts must reflow rather than create unusable nested scroll areas.

The prototype remains a layout reference only. Its synthetic records, mock calculations, in-memory persistence, unsupported features, and incomplete workbook behavior must not be ported. Preserve all existing backend/API authority, workbook semantics, accessibility, keyboard behavior, and persisted data workflows.

**Gate:** finish the currently authored Dashboard chart-placement follow-up and obtain owner-run automated verification plus visual acceptance before extending layout changes to the other pages. Then proceed page-by-page with focused tests and review; no simultaneous all-screen rewrite.


## 2026-11-28 — Performance chart placement verification status

The owner reports all requested Windows 10 frontend automated checks passed for the follow-up that places all eight charts immediately below the first six primary Performance KPI cards. Exact counts/transcripts, tested HEAD, and local synchronization remain unknown. This clears the automated gate only; explicit visual acceptance of the revised placement is still required. The owner also requested the monthly R calendar from `design/WebUI/`; its reference behavior is a month-navigable calendar showing each day's net R and trade count, plus weekly R and trade-count totals. Implement it using authoritative production API data and existing filter semantics only—never the prototype's synthetic records or frontend mock calculations. Start after the current revised Dashboard placement is visually accepted.


## 2026-11-28 — Monthly R calendar implementation slice

After owner visual acceptance of the revised eight-chart placement, the owner approved the WebUI-style monthly R calendar in the Dashboard Performance disclosure. The intended placement is after the eight-chart matrix and before secondary Performance metrics. The initial month is the latest month with eligible Trades; controls navigate to previous/next months. Daily cells show net realized R and Trade count; Sunday-first weekly totals show only the current month's contribution, including partial first/last weeks. Zero-R Trades count and remain visibly distinct from dates with no Trades.

The existing `GET /api/dashboard/aggregates` contract is extended with `metrics.monthly_r_calendar`. The backend derives daily and weekly Decimal totals from the same combined-filter, Phase 06 all-statistics-eligible Trade population. The frontend must not aggregate Trades or calculate R. Prototype synthetic data/calculations are excluded. No schema migration, workbook edit, new dependency, or new persisted field. Focused backend calculation/API and frontend interaction regressions are included; all local checks remain pending owner execution. GitHub Actions remains paused.


### Monthly R calendar header refinement — 2026-11-28

Owner visually accepted the calendar and requested a compact header. Remove the three redundant text elements and place both month arrows together at the left, with the Month Year label aligned to the right on the same row. This is a presentation-only refinement; no API, calculation, filter, or calendar-grid behavior changes. Focused frontend regression coverage checks removed copy and control order/alignment structure. Owner rerun of focused/full frontend checks and visual confirmation of the header refinement are required before moving to Journal.


### Monthly R calendar header alignment correction — 2026-11-28

The owner corrected the requested alignment: Month Year on the left; previous/next arrows grouped on the right, all on one row. The redundant eyebrow/title/subtitle remain removed. This supersedes the immediately preceding left-arrows/right-month-label instruction. No behavior or data changes.


## Phase 09 Journal layout slice — 2026-11-28

Implemented the first Journal composition pass against `design/WebUI/`: a persistent desktop list-left/editor-right grid, compact API-backed Trade record cards, right-side selected-editor/empty state, grouped identity/classification and prices/sizing sections, separate Concept checklist, and notes/timeframe evidence before side-by-side Entry/Exit links. Narrow layouts stack list then editor. Existing API calls, payloads, field semantics, server validation, draft persistence, diagnostics, archived historical references, and focus restoration are preserved. No mock calculations, synthetic data, image paste/drop, backend/API/schema/workbook/dependency/workflow changes.

Focused TradePage regressions were updated/added for the split-pane composition, card-based record access, archived references, diagnostics, and evidence grouping. Owner-run verification and visual acceptance are pending; do not proceed to Playbooks or another page until this Journal slice is verified and accepted. Continue only on `phase-09`; CI remains paused.

## 2026-11-28 — Journal interaction correction from owner screenshots

The owner clarified that the previous persistent list/editor split pane is not the desired final composition. Replace it with three distinct states: (1) full-width Journal Trade View as the default; (2) existing Trade opens in a substantial right-side overlay drawer while a portion of the Journal remains visible; (3) NEW TRADE opens a large centered editor overlay. The editor must include Whole page and By timeframe evidence modes over the existing Summary/notes and evidence-link fields. Whole page shows Summary, Weekly/Daily, 4H/1H, M15, then paired Entry/Exit; By timeframe focuses one of those sections at a time. Preserve all production fields, API/persistence/validation/draft/diagnostic/archived-reference semantics and focus behavior. Do not add image paste/drop, mock data, new backend fields, or new dependencies. The previously authored split-pane is an interim, unaccepted layout and must be replaced before owner verification. After implementation, rerun focused/full frontend checks, lint, typecheck, build, and obtain visual acceptance. CI remains paused; branch remains phase-09 only.

## 2026-11-28 — Corrected Journal overlays authored

Replaced the interim persistent split-pane with the owner's clarified interaction: the default Trade View is full-width; selecting an existing Trade opens a right-side overlay drawer that leaves part of the Journal visible; NEW TRADE opens a separate centered overlay. Both use the same production editor fields and server-backed save behavior. Added Whole page and By timeframe modes for Summary/notes, Weekly/Daily, 4H/1H, M15, Entry, and Exit; Whole page displays all evidence with Entry/Exit paired, while By timeframe focuses the selected section. Added close and Escape affordances and responsive overlay widths. Focused regressions now cover the full-width default, existing-Trade drawer, centered creation overlay, evidence mode switching, and existing persistence/diagnostic behavior. No API, backend, database, workbook, dependency, or workflow changes. Owner-run focused/full frontend checks, lint, typecheck, build, and visual acceptance remain pending; do not advance to another page. CI remains paused.


## 2026-11-28 — Edge Ledger replaces the UI reference

Owner uploaded `design/edge-ledger/` on `phase-09-v2` and directed that it be the sole UI reference for the entire application. This supersedes the earlier `design/WebUI/` composition plan, the persistent split-pane Journal plan, and the subsequent screenshot-derived drawer/modal reinterpretation wherever they differ from Edge Ledger. The authoritative UI spec is `docs/EDGE_LEDGER_UI_REFERENCE.md`. Match the Edge Ledger light/dark screenshot targets and its screen order, content placement, labels, interactions, visual tokens, and responsive behavior. Reimplement using the repository's React/TypeScript/Vite stack and existing components/data layer. Preserve source workbook and production API/domain authority; never copy prototype mock data, mock calculations, memory-only persistence, or unapproved image storage. Current branch authorization is `phase-09-v2` only; leave `phase-09` and all other branches untouched. CI remains paused.


## 2026-11-28 — Edge Ledger production audit and next slice

The owner-designated sole UI reference is `design/edge-ledger/`; the authoritative screen-by-screen spec is `docs/EDGE_LEDGER_UI_REFERENCE.md`. This supersedes the earlier WebUI-based layout plan. The reference artifact is preserved unchanged.

### Audit findings
- Existing `App.tsx` has a 248px dark sidebar, separate 70px top bar, breadcrumb/theme toggle, and generous page heading/content padding. Edge Ledger specifies a 200px light/dark-aware navigation rail, active accent-tint nav items, a fluid workspace with 22px/26px main padding and 1320px maximum width, and bottom navigation below 900px.
- Existing Dashboard content has a standalone filter card; six KPI tiles; Performance/Risk/Execution expandable groups; eight chart cards; and monthly R calendar. Edge Ledger's order is heading/description, compact inline filters, sample/verdict banner, alert chips, five KPI cards, three-column expectancy/cumulative-R/daily-R row, recent trades + monthly calendar, and lower Playbook analysis/breakdowns.
- Existing API already supports the five reference KPI categories: net P/L, trade win rate, profit factor, day win rate, and average win/loss ratio. Day win rate is nested under execution behavior; average win/loss values and payoff ratio are in the aggregate metrics.
- A production overall verdict, filtered recent-trades list, and cumulative-R series are not established by the current Dashboard aggregate response. Do not invent them or calculate them from unfiltered trade data in the frontend. Treat sample readiness separately from a Playbook edge verdict.

### Next implementation slice: shared shell
The first code slice is deliberately cross-screen and limited to the shared shell:
- App navigation rail and active states.
- Main workspace width/padding and top-level page-heading frame.
- Edge Ledger light/dark semantic theme tokens.
- Responsive bottom navigation below 900px.
- Preserve navigation state, theme toggle, skip link, focus behavior, and all existing page content/logic.

Out of scope for this slice: Dashboard page-specific content or metrics; all Journal/Reports/Playbooks/Settings page layouts; API/backend/database/workbook changes; new dependencies; CI/workflow changes.

**Acceptance gate:** focused App tests, full frontend tests, ESLint, TypeScript check, and production build, followed by owner visual review against the Edge Ledger dashboard/screen reference at 1440 × 900 in both themes and a narrow viewport. No next Dashboard content slice until this shared shell is explicitly accepted. The assistant does not claim owner-local checks or visual acceptance; the owner supplies that evidence. GitHub Actions remains paused. Work only on `phase-09-v2`.


### Shared shell implementation record — 2026-11-28

Authored on `phase-09-v2`: `App.tsx`, shared `styles.css` shell/theme tokens, and `App.test.tsx` regression coverage. Removed the old topbar and moved theme switching into the compact page heading; preserved navigation, active state, focus management, skip link, and all page components. Added the 200px neutral nav rail, 1320px main frame, Edge Ledger light/dark tokens, and bottom nav below 900px. No page-specific content, backend/API/domain, database, workbook, dependencies, or CI workflow changed. Automated checks and owner visual review remain pending. This slice is not accepted until owner verifies both themes at desktop and narrow widths.


### Shared-shell contrast follow-up — 2026-11-28

The focused App tests passed (owner-reported 4/4). The full suite exposed one pre-existing Playbooks contrast regression (44/45 passed): light `--muted` on #f4f5f6 was 4.325:1. Updated the light/dark theme contrast tokens in `styles.css` while retaining the original WCAG assertions. Independent calculations meet the test's literal contrast thresholds. Full suite rerun, lint, typecheck, build, and owner visual review remain pending.