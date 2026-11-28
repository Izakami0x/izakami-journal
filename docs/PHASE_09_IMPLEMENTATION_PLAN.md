# Phase 09 Implementation Plan

**Status:** First representative implementation slice is owner-accepted; all four frontend automated checks are owner-reported passed. A focused Performance chart placement refinement is authored on `phase-09`; follow-up verification and visual review are pending.  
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

- Journal, Playbooks, and Settings are implemented as distinct page components with existing workflows and validation behavior. Their data behavior is not a Phase 09 redesign target.
- Reports remains a scheduled placeholder surface. Phase 09 may refine its shared shell presentation only; it must not invent report functionality or duplicate Dashboard calculations.
- The normative UI specification contains older narrow-screen status language and a chart rule that allowed horizontal scrolling. The newer owner-approved Phase 09 design direction supersedes those presentation constraints for Phase 09 work: narrow layouts must reflow, and redesigned charts must avoid chart-level horizontal scrolling without truncating data.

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
| 1 | Shared shell | Apply tokens to navigation, top bar, page headings, content width, theme control, and narrow navigation; establish the shared visual baseline. | No new navigation areas, routing system, or account/cloud UI. |
| 2 | Dashboard charts | Redesign the eight charts to the approved chart types and hybrid grid; preserve complete categories, chronology, zero references, API values, and population semantics. | No backend/API/calculation changes; no category caps, aggregation, truncation, or fabricated values. |
| 3 | Dashboard sections | Refine KPI hierarchy, filter grouping, disclosure headings, tables, chart/table spacing, and empty/loading/error states using shared tokens. | No metric changes, filter changes, or workbook parity changes. |
| 4 | Journal | Apply the shared visual system to the existing list/editor split, form groups, diagnostics, evidence links, validation and request states. | No workflow, field, validation, or persistence changes; no image upload. |
| 5 | Playbooks | Apply shared tokens to the Concept/Playbook catalog, tabs, list/editor, archive states, and dense forms. | No catalog behavior, role semantics, or relationship changes. |
| 6 | Settings | Apply shared tokens to settings groups, fields, list editors, and save/error feedback. | No settings schema/default/validation changes. |
| 7 | Reports placeholder | Align its foundation/placeholder surface with the shared shell and clearly communicate its current state. | No invented reports, analytics, exports, or duplicate calculation path. |

This is a staged plan, not blanket authorization to change all screens at once. Each surface receives its own focused implementation, tests, and review checkpoint.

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
