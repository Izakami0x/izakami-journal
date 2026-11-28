# Phase 09 Design Direction

**Status:** Owner-approved design principles, chart direction, brand palette, and five-page WebUI composition. First Dashboard slice and revised Performance chart placement are visually accepted. Monthly R calendar is authored; verification/review pending.  
**Recorded:** 2026-11-28  
**Target platform:** Windows 10 desktop, with 1920 × 1080 (1080p) as the primary visual review baseline. Responsive behavior remains required at narrower viewport sizes.

## Purpose

Phase 09 is the UI integration and refinement phase. Use this document as the owner-approved design brief when planning the application-wide visual system and refining the Dashboard. It records the owner's design-quality requirements and the preferred chart-dashboard direction. It does not authorize implementation ahead of the roadmap gates or change Phase 08 acceptance criteria.

## Owner's 17 design principles

Apply these principles deliberately across the application:

1. **Remove filler badges.** Keep badges only when they communicate a meaningful state or action.
2. **Remove redundant labels.** Avoid repeating information already clear from headings, context, or values.
3. **Use italics intentionally.** Do not italicize arbitrary words for decoration.
4. **Use monospace selectively.** Reserve monospace for code, identifiers, timestamps, or technical values where it improves distinction; use the primary UI typeface elsewhere.
5. **Establish a design system.** Define reusable color, typography, spacing, radius, border, elevation, focus, and motion tokens; use shared component patterns rather than one-off styling.
6. **Give the primary feature visual priority.** Allocate space according to analytical importance and task frequency.
7. **Group related content with deliberate spacing.** Use consistent spacing and clear hierarchy instead of excessive borders or decoration.
8. **Write specific headlines.** Headings should identify the metric, entity, or task rather than use generic labels.
9. **Use a controlled accent color.** Establish a restrained accent palette with semantic states; the Dashboard concept uses yellow as its primary accent, subject to theme contrast and semantic-color separation.
10. **Keep icons consistent.** Use one coherent icon family, consistent stroke/weight, sizing, and alignment.
11. **Remove unnecessary embellishments.** Avoid decorative elements that compete with information.
12. **Improve text contrast.** Meet accessible contrast requirements in both light and dark themes, including secondary text, chart labels, and focus indicators.
13. **Wrap headlines intentionally.** Avoid awkward clipping, orphaned words, and uncontrolled wrapping at supported widths.
14. **Align by visual balance.** Use consistent layout rules while checking optical alignment, not only numeric/pixel alignment.
15. **Use tabular numerals for data.** Align financial values, percentages, ratios, dates, and other comparable numeric columns with tabular figures.
16. **Provide loading states.** Make initial loads, refreshes, and delayed operations understandable; avoid blank or misleading content while data is pending.
17. **Animate useful feedback only.** Use restrained motion for state transitions and confirmation/error feedback; respect reduced-motion preferences and avoid decorative animation.

## Preferred Dashboard direction: Hybrid Analytical Layout

The owner's preferred direction is the hybrid analytical layout, subject to final design review during Phase 09:

- Desktop baseline: 1920 × 1080.
- First analytical row: Equity Curve and Drawdown % receive the largest, equal-priority chart areas.
- Breakdown area: Net P/L by Playbook, Instrument, and Session share a three-column row; Net P/L by Weekday, Net P/L by Entry Hour, and Average R by Entry Hour share a second three-column row.
- Use the full available content width with no horizontal chart scrollbars at the 1080p desktop baseline.
- Preserve all source/API categories and data. Do not remove, cap, silently truncate, or aggregate categories merely to avoid overflow. Choose chart orientation, responsive sizing, label density, and layout to preserve readability and completeness.
- At narrower widths, reflow the grid and allow normal page-level vertical scrolling. Avoid nested horizontal scrolling for chart content wherever practicable.
- Chart styles should follow data semantics rather than visual uniformity:
  - Equity Curve: line chart; subtle area fill is optional and must not obscure the series.
  - Drawdown %: drawdown area/line chart with a clearly readable zero reference and negative drawdown direction.
  - Net P/L by Playbook, Instrument, Session, and Weekday: diverging horizontal bars with a visible zero baseline.
  - Net P/L by Entry Hour: chronological vertical column chart, preserving the complete hour sequence.
  - Average R by Entry Hour: column chart with a zero reference and readable R-axis formatting.
- Use tabular numerals for chart ticks, tooltips, KPI values, and tables. Keep axis formatting faithful to workbook display conventions; API values remain authoritative and must not be changed by presentation code.
- Loading, empty, unavailable, error, and refreshed states must be visually distinct and truthful. Never present missing data as zero.
- Tooltips and animations must add useful information or feedback, remain keyboard/touch accessible where applicable, and respect reduced-motion settings.

## Owner brand palette — 2026-11-28

The owner supplied the following brand colors for Phase 09. These are named palette anchors; map them to semantic tokens according to contrast and purpose rather than using every anchor as a text or surface color.

| Theme | Name | Hex | Intended role |
|---|---|---|---|
| Light | Stone Grey | `#B8BECB` | Neutral palette anchor |
| Light | Deep Indigo | `#142950` | Primary dark brand/surface anchor |
| Light | Vermillion | `#E93D0D` | Restrained brand accent |
| Dark | Black Basalt | `#0B1013` | Primary dark canvas anchor |
| Dark | Bone | `#E8F3F6` | Primary light text/surface anchor |
| Dark | Glacier Blue | `#1BA8CD` | Restrained dark-theme accent |

Implementation must retain separate semantic tokens for positive, negative, warning, neutral, border, muted text, and focus states. Do not collapse status meaning into the brand accent. Verify WCAG contrast for text and focus indicators in both themes.

## Visual reference and implementation boundary

The approved direction is represented by the owner's 2026-11-28 1080p desktop hybrid Dashboard mockup: prominent equity/drawdown charts, two rows of three breakdown charts, dark neutral surfaces, restrained yellow accent, consistent iconography, specific headings, readable contrast, and deliberate spacing.

The mockup is a visual reference, not a source of product data, calculation logic, or permission to change workbook semantics. The source workbook, API contracts, product specification, and existing documented authority hierarchy remain authoritative. The frontend must not independently calculate financial analytics.

## Phase 09 acceptance expectations

Before implementation, audit the existing UI production specification and current application styles/components, then propose a coherent token/component system and a screen-by-screen refinement plan. For each affected screen, validate:

- 1080p desktop composition and visual hierarchy.
- Narrow viewport reflow without chart-level horizontal scrollbars or clipped content.
- Light and dark theme contrast.
- Keyboard focus, accessible names, and status announcements where needed.
- Tabular numeric alignment and readable chart labels.
- Loading, empty, error, and success feedback.
- Reduced-motion behavior and useful, restrained transitions.
- Source-workbook and API semantic fidelity.

Do not treat the mockup as blanket approval to redesign every screen. Review and approve the implementation plan and representative screen samples before broad application of the design system.


## Approved chart-type assessment — 2026-11-28

The owner explicitly approved the following chart-type assessment for the Phase 09 redesign:

1. Equity Curve — line chart.
2. Drawdown % — area + line chart, with a clear zero reference and negative drawdown direction.
3. Net P/L by Playbook — horizontal diverging bars.
4. Net P/L by Instrument — horizontal diverging bars.
5. Net P/L by Session — horizontal diverging bars.
6. Net P/L by Weekday — horizontal diverging bars.
7. Net P/L by Entry Hour — chronological vertical columns.
8. Average R by Entry Hour — vertical columns with a zero reference.

This assessment is the approved Phase 09 design direction. It does not authorize changes to the currently accepted Phase 08 charts. Preserve the API's category populations, chronology, values, and source-workbook semantics in the redesign.


## Owner-approved Performance chart placement — 2026-11-28

The owner requests that the eight Performance charts appear **immediately below the first six primary Performance KPI cards** in the Performance disclosure. The intended order is:

1. Performance heading and first six primary KPI cards (Net P/L, win rate, profit factor, expectancy, average P/L, and total trades).
2. Performance charts: the two equity/drawdown charts and six breakdown/hour charts, retaining the approved hybrid chart grid and all existing API series semantics.
3. Remaining secondary Performance metrics.

The charts belong to Performance, not Market Behaviour. Market Behaviour continues to own its workbook comparison and breakdown tables. This changes presentation hierarchy only; it does not change chart populations, calculations, filters, API values, category rows, null handling, or source-workbook behavior. This is an approved Phase 09 refinement and should be verified in the same light/dark and responsive review workflow.


## Owner-directed five-page layout target — 2026-11-28

The owner explicitly selected the existing `design/WebUI/` prototype as the **exact page-composition reference** for all five primary areas: Dashboard, Journal, Reports, Playbooks, and Settings. This direction applies to arrangement, not only color or styling. Match its compact information density, section hierarchy/order, card proportions, two-/three-column grouping, and split-pane relationships in the production React pages.

| Page | Required composition to reproduce |
|---|---|
| Dashboard | Compact KPI-first layout; filters and verdict/sample context; first six primary Performance KPI cards; approved eight charts immediately below those cards; remaining analytical sections grouped in compact paired/grid arrangements. |
| Journal | Full-width Trade View by default; existing Trade opens in a substantial right-side overlay drawer while the list remains visible; NEW TRADE opens in a large centered editor overlay; Whole page and By timeframe evidence modes. |
| Reports | Compact tab navigation and grouped two-column analytical panels/tables when the Reports page is authorized and implemented. It remains a placeholder until then. |
| Playbooks | Compact selected-Playbook/thesis header; grouped descriptive fields in two columns; full-width rules table. Preserve the production Concept/Playbook management model and workflows. |
| Settings | Compact configuration composition with two-column field groupings and clear sections for every required production setting. Do not drop required groups to match the smaller prototype's incomplete settings. |

The purpose is to reduce avoidable vertical scrolling by reproducing the reference's deliberate use of width and grouping. Do not force all content into one screen: normal page scrolling is expected for genuinely long records, tables, or unbounded collections. Never hide, clip, cap, truncate, or silently omit production data to mimic the prototype's sample viewport. On narrower screens, reflow split panes and grids into a readable sequence.

**Authority boundary:** `design/WebUI/` controls the layout target only. It does not authorize synthetic data, prototype calculations, prototype-only controls, memory-only persistence, new fields, or new product features. The source workbook, backend APIs, product specification, UI production specification, and existing persisted workflows remain authoritative for behavior. Apply this target progressively after the current Dashboard chart-placement follow-up is verified and visually accepted; keep the work on `phase-09` and retain page-by-page review gates.


## Owner-approved monthly R calendar — 2026-11-28

The owner selected the month calendar in `design/WebUI/` for the Dashboard Performance area. Match its compact month-navigation and calendar-grid composition: latest eligible month by default, previous/next month controls, daily net realized R and Trade count, and Sunday-start weekly totals. Positive, negative, and zero-result days remain visually distinct; zero-R Trades still count. Empty dates remain visible, and navigation into a month without eligible Trades shows an explicit empty-month state.

The calendar uses the existing combined Dashboard filters and Phase 06 all-statistics eligibility. The backend returns exact daily and month-scoped weekly Decimal-string aggregates; the frontend only formats and displays them. Do not copy prototype synthetic Trades, calculations, or in-memory state. Keep the existing approved eight-chart matrix and its placement immediately below the first six Performance KPI cards; place the monthly calendar after the chart matrix and before secondary Performance metrics. No database/workbook changes or new dependencies.


## Monthly R calendar header refinement — 2026-11-28

Following owner visual review, remove the redundant eyebrow (MONTHLY PERFORMANCE), title (R per month), and explanatory subtitle from the calendar card. The calendar should present a single compact control row: previous/next month arrows grouped on the left, with the active Month Year label right-aligned on the same horizontal axis. Preserve the calendar grid, daily values/counts, weekly totals, filters, and navigation behavior.


## Monthly R calendar header alignment correction — 2026-11-28

Correction to the previous header refinement: the active Month Year label belongs on the LEFT and the previous/next month arrows belong together on the RIGHT, on the same horizontal axis. Keep the eyebrow, title, and explanatory subtitle removed. Preserve all calendar content and behavior.


## Journal composition implementation — 2026-11-28

The Journal slice now follows the selected WebUI composition: persistent desktop two-pane layout, compact record cards at left, selected Trade editor/empty selection panel at right, grouped identity/classification and prices/sizing fields, separate Concept checklist, and a Summary/notes + Weekly/Daily, 4H/1H, M15 evidence group above side-by-side Entry/Exit links. The production API, field inventory, draft semantics, validation, diagnostics, archived-reference rules, and persistence remain unchanged. Prototype mock data, calculations, and image paste/drop behavior are excluded. Narrow layouts stack the list before the editor; all records remain available through vertical list scrolling.

## Journal interaction correction — owner reference screenshots, 2026-11-28

This section **supersedes the earlier persistent list-left/editor-right Journal composition**. The owner clarified the intended interaction with five reference screenshots:

- **Journal default view:** a full-width, compact Trade View/list/table is the primary workspace. Do not reserve a permanent editor column when no Trade is being edited.
- **Existing Trade selection:** open a Notion-like right-side detail drawer over the Journal. It should occupy a substantial portion of the viewport while leaving a visible portion of the underlying list; it must not become a full-screen takeover. The list remains the contextual background.
- **New Trade:** open a centered, large editor overlay/workspace, visually distinct from the existing-Trade side drawer. It should use the available center space without becoming a full-screen route.
- **Evidence presentation:** provide explicit **Whole page** and **By timeframe** modes. Whole page displays Summary, Weekly/Daily, 4H/1H, M15, and Entry/Exit evidence together, with Entry and Exit paired. By timeframe provides focused navigation among those same evidence sections. These are presentation modes over the existing persisted notes/evidence-link fields, not new data fields.
- Keep all production Trade fields, diagnostics, archived references, draft behavior, server validation, persistence, keyboard focus restoration, and API authority. Do not add image paste/drop or prototype-only data/behavior. The reference screenshots determine composition and interaction only.
- Responsive behavior: the drawer and centered editor must remain usable on narrower screens; a narrow viewport may use a near-full-width panel, but preserve a close affordance and a clear return to the Journal.

The first persistent split-pane implementation is an interim pass and is **not owner-accepted**. Replace that composition before requesting Journal visual review. Keep the work on phase-09; CI remains paused.

## Journal overlay implementation status — 2026-11-28

The corrected implementation is authored: full-width default Trade View; right-side existing-Trade drawer overlay; centered NEW TRADE overlay; Whole page and By timeframe evidence modes over the current production fields. This replaces the interim persistent split-pane. Automated checks and owner visual acceptance remain pending.


## Latest owner UI direction — Edge Ledger supersedes WebUI (2026-11-28)

The owner explicitly designated `design/edge-ledger/` as the **sole UI reference for the whole project**, replacing `design/WebUI/` and the earlier Dashboard/Journal screenshot directions. Its comments in `app.js`, design tokens and measured visual specification in `style.css`, reference README, and all light/dark target screenshots are part of the required source. See `docs/EDGE_LEDGER_UI_REFERENCE.md` for the complete screen-by-screen layout and interaction contract.

Match the Edge Ledger screenshots first (1440 × 900, light and dark), then adapt to the existing React/TypeScript/Vite stack and repository conventions. This changes the UI reference and page composition; it does not change the workbook/API/domain/persistence authority hierarchy. Do not port demo data, prototype-only formulas, in-memory persistence, or unapproved image upload/storage. The old WebUI composition table and earlier Journal layout directions in this document are superseded for UI purposes.

**Current branch:** all work for this UI-guidance iteration is authorized only on `phase-09-v2`. Keep `phase-09` unchanged as baseline. No other branch modifications or integration operations. CI remains paused.


## 2026-11-28 — Edge Ledger conformance audit and first implementation slice

The owner-designated sole UI reference is `design/edge-ledger/`; see `docs/EDGE_LEDGER_UI_REFERENCE.md`. All earlier WebUI and standalone screenshot directions are superseded for UI composition.

### Production Dashboard audit
Current production Dashboard composition is materially different from Edge Ledger:
- A separate, large filter panel replaces the reference's compact heading/filter bar.
- Performance, Risk, and Execution & Discipline are expandable sections rather than one compact continuous page.
- Six primary KPI tiles replace the reference's five-card KPI row.
- The existing eight chart cards and monthly R calendar are Phase 09 additions, but their current ordering/layout does not reproduce Edge Ledger's three-column expectancy, cumulative-R, and daily-R row followed by recent trades beside the calendar.
- The app shell's 248px dark sidebar, 70px top bar, and large page padding conflict with the reference's 200px neutral navigation rail, compact content frame, and 22px/26px main padding.

### Data/API boundary discovered
The current Dashboard aggregate API already provides production values for Net P/L, trade win rate, profit factor, day win rate (inside `execution_behavior.kpis`), and payoff ratio/average win-loss amounts. Existing metrics also provide expectancy inputs, equity in account currency, drawdown, and monthly R calendar data. The top-level API does **not** currently provide an overall Playbook verdict; `sample_size_ok` and `sample_vs_minimum` are sample sufficiency indicators only and must not be presented as proof of an edge. The aggregate response does not provide a filtered recent-trades list or cumulative-R series. The frontend must not derive those by filtering an unscoped `GET /api/trades` response or by converting currency equity into R.

### First implementation slice — shared application shell
Implement the cross-screen foundation before page-specific Dashboard content:
1. Replace the current dark 248px sidebar with Edge Ledger's approximately 200px neutral navigation rail, active-state accent tint, compact five-item navigation, and consistent brand treatment.
2. Align the main workspace to the reference's compact padding and 1320px maximum content width; remove the oversized top-bar/page-heading spacing where it conflicts.
3. Map existing light/dark theme state to Edge Ledger's light and dark token values and semantic positive/negative/warning/accent colors, preserving contrast and tabular numerals.
4. At widths below 900px, use the reference bottom navigation and compact content padding; stack content without clipping or hiding records.
5. Keep routing, focus management, skip link, theme toggle, and all page-specific business behavior intact.

**Slice boundary:** shared App shell and global design tokens only. Do not redesign Dashboard filters, metrics, charts, calendar, Journal, Reports, Playbooks, or Settings in this first slice. Owner visual review is required in both themes at 1440 × 900 and below 900px before moving to the Dashboard top composition slice.


### Edge Ledger shell contrast implementation note — 2026-11-28

The first owner-run full frontend suite found a light-theme muted-text contrast shortfall (4.325:1 on #f4f5f6) in the existing Playbooks WCAG regression. Updated the shared light/dark text, danger, focus, and control-border tokens to meet the existing test thresholds. The test itself remains unchanged. Owner rerun and visual review are pending.

## 2026-11-28 — Owner clarification: Edge Ledger Dashboard only; hybrid layout excluded

The owner confirmed that the Dashboard must preserve the exact Edge Ledger composition and apply only the non-conflicting design principles and brand tokens from this document. **Do not implement the earlier Hybrid Analytical Layout or its eight-chart matrix on the Dashboard.** This clarification supersedes the earlier Dashboard hybrid-layout preference and chart-type assessment wherever they conflict with the Edge Ledger Dashboard. They are not an alternative Dashboard direction and must not be reintroduced as a primary, secondary, or collapsed Dashboard chart section.

The required Dashboard structure remains:
1. Compact filters and verdict/sample context.
2. Active alert chips only when a meaningful alert is present.
3. The five Edge Ledger KPI cards.
4. The three-card expectancy, cumulative-R/drawdown, and daily-R analytical row.
5. Recent Trades beside the monthly R calendar.
6. Playbook analysis.
7. Compact tabbed breakdowns and the target-test table.

Apply the 17 design principles without changing that structure: remove filler and redundant labels, use italics/monospace only when meaningful, use consistent design tokens and component patterns, preserve the reference's visual priority and spacing, use specific headings and consistent icons, avoid embellishment, meet contrast requirements, manage wrapping and alignment, use tabular numerals, distinguish loading/empty/unavailable/error states, and respect reduced motion.

Palette application is restrained and subordinate to the Edge Ledger visual reference: Stone Grey for neutral borders; Deep Indigo for light-theme primary text; Vermillion only as a limited brand highlight, never as a loss/warning state; Black Basalt for the dark Dashboard canvas; Bone for dark-theme primary text; Glacier Blue for dark-theme brand highlight/focus. Keep positive green, negative red, warning amber, and interactive selection/accent semantics distinct.

The supplementary collapsed workbook-statistics area may preserve existing detailed metrics while their approved Reports destinations are pending, but it must not contain the rejected eight-chart hybrid matrix. Do not delete, recalculate, or relabel backend/API data to implement this presentation decision.

This is a Dashboard-only presentation clarification. It does not change workbook/API/domain authority, calculations, filters, persisted data, dependencies, or the review gate. The current Dashboard styling refinement is authored on phase-09-v2; focused/full frontend verification and owner visual review remain pending. Reports remains blocked until Dashboard acceptance.


## 2026-11-28 — D-040 Reports placement

The owner explicitly accepted the refined Dashboard and directed that all content from its "Additional workbook analysis and comparison detail" disclosure be placed in Reports using the Edge Ledger Reports layout. The Dashboard no longer contains this disclosure. Reports uses the Edge Ledger four-tab composition (Overview, Market behaviour, Risk, Compare), preserves all workbook-backed details and comparison populations, and reuses the existing production aggregate API. This is a screen-placement decision only; workbook/API/domain authority and calculation semantics do not change. See D-040 and the Phase 09 Content Placement Audit.
