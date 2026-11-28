> **UI reference precedence update (2026-11-28):** For all screen composition, content placement, labels, visual hierarchy, interactions, and responsive layouts, the sole owner-designated reference is now `design/edge-ledger/`. Follow `docs/EDGE_LEDGER_UI_REFERENCE.md` and compare against its light/dark screenshots. This supersedes the older `design/WebUI/` references and any conflicting layout directions in this document. This specification remains authoritative for production constraints, accessibility, safe rendering, workbook/API fidelity, persistence, and scope boundaries. Where its older layout descriptions conflict with Edge Ledger, Edge Ledger wins for UI only; workbook and production-domain authority remain unchanged.

# UI Production Specification — Izakami Journal

**Status (2026-11-27):** Concept/Playbook UI and initial API-backed Trade Journal UI implemented. Owner-reported frontend tests, lint, typecheck, build, PC desktop workflow, and dark/light theme acceptance passed locally. Phase 06 workbook diagnostics are displayed by category and affected field. Mobile/narrow-screen compatibility is out of scope by owner direction; no NVDA/screen-reader result is claimed.  
**Approved:** 2026-11-25  
**Authoritative UI reference:** `design/edge-ledger/` (owner-selected; see `docs/EDGE_LEDGER_UI_REFERENCE.md`)  
**Related:** `UI_DRAFT_AUDIT.md`, `PRODUCT_SPECIFICATION.md`, `WORKBOOK_MAPPING.md`, `VALIDATION_RULES.md`, `DATABASE_SCHEMA.md`

This is the normative UI contract for production implementation. The original prototype is a visual reference only. Workbook behavior and approved architecture decisions remain authoritative.

## 1. Design principles

- Swiss-modern minimalist visual language: restrained, neutral, compact, clear hierarchy, deliberate spacing, minimal decoration.
- Optimize for a desktop-first local journal while remaining responsive at narrow window widths.
- Provide light and graphite-dark themes with equivalent contrast, hierarchy, and functionality.
- Use a restrained accent for interactive focus and distinct semantic states for positive, negative, warning, and neutral values. Never rely on color alone.
- Prefer dense but legible information presentation; avoid unnecessary scrolling, oversized cards, and redundant labels.
- Use a local/system font stack. No Google Fonts, remote font CDN, analytics, telemetry, or external runtime asset dependency.
- Accessibility is a production requirement: semantic controls, keyboard navigation, visible focus, labels, status announcements, contrast, and reduced-motion respect.

## 2. Application information architecture

Keep five primary areas:
1. Dashboard
2. Journal
3. Reports
4. Playbooks
5. Settings

The owner-supplied floating toolbar in `design/references/toolbar/` supersedes the persistent left rail and bottom navigation for the shared shell. Keep it vertically centered at the left edge, proximity-revealed, overlaying the page without reserving a content column. Only the toolbar surface receives translucent fill and backdrop blur. Active navigation is icon-highlighted without a persistent label; hover/focus tooltips expose section names. Preserve all five primary areas and keyboard access.

## 3. Dashboard

Preserve the prototype's KPI-first layout, filters, charts, tables, and breakdowns. Organize content into four collapsible groups:

### 3.1 Performance
Core profitability and edge metrics, including net P/L, win rate, profit factor, expectancy, average P/L, trade count, wins/losses/BE, average win/loss, payoff ratio, largest win/loss, gross profit/loss, return, average R, standard deviation, t-stat, and sample-size context.

### 3.2 Risk
Average/realized R:R, max/current drawdown and percentages, recovery factor, current/peak equity, MAE/MFE, capture percentage, coverage, and workbook-defined target tests. Preserve the workbook's exact metric labels and caveats.

### 3.3 Execution & Discipline
Adherence, plan-followed counts/comparison, day win rate, streaks, days/weeks traded, average/max trades per day, max trades per week, overtrading, best/worst day, mistake-tag count/cost, evidence count, veto count, phase counts, and adherence bands.

### 3.4 Market Behaviour
Playbook, phase, Taken/Missed, instrument, direction, concept contribution, session, weekday, and entry-hour breakdowns.

### 3.5 Filters and workbook exceptions
Keep the workbook-defined Playbook, date-from, date-to, phase, and status filters discoverable. Show active filters and provide a clear reset action. Preserve the source workbook's intentional exceptions: the Playbook, Phase, and Taken/Missed comparison tables use date-only inclusion plus their own grouping criterion and ignore the Playbook/Phase/Status filters. Other relevant dashboard sections use the included filtered dataset as specified by the formula audit. Do not make all charts/tables share one generic filter pipeline.

Collapsible sections are a presentation behavior only. Collapsing a section must not change calculations or filter scope. Charts and tables must represent only workbook-defined metrics; no invented analytics.

## 4. Journal

**Phase 06 implementation status:** `frontend/src/TradePage.tsx` provides an API-backed Trade list/editor using the approved desktop list-left/editor-right split view. It loads Trade records, active Trade options, and configured mistake tags; it creates drafts and patches existing records. The owner confirmed PC desktop workflow, keyboard navigation/focus restoration, incomplete-draft persistence, visible request-error retention, and both themes. Owner-reported focused/full frontend tests, lint, typecheck, and production build passed locally. The editor presents saved-record exclusions, warnings, and analysis-specific omissions separately, with the affected field and explanation. It does not calculate P/L, R, adherence, or aggregates; statistical inclusion and calculations remain Phase 07. Mobile/narrow-screen compatibility is out of scope by owner direction.

Preserve the split view: trade/setup list on the left and selected-record editor on the right at suitable desktop widths. Narrow layouts may stack the list and editor with clear navigation back to the list.

Group the editor into:
- Trade identity and classification: date, local entry time, symbol, direction, playbook, phase, status.
- Prices and sizing: entry, initial stop, exit, size, fees/slippage, MAE, MFE.
- Live risk/result summary: display backend-calculated values and current validation state. This is a view of authoritative backend results, not an independent frontend calculator.
- Concept presence: offer active Concepts independently of the Playbook's selected Concept relationship, allowing valid extra tags. Retain an already-persisted archived Concept by stable ID with an archived indicator; permit explicit removal but never new archived selection. The initial UI implements this presence-tag model; the richer Playbook checklist/derived adherence feedback remains dependent on Phase 07.
- Notes and mistake tag.
- Evidence links: Weekly/Daily, 4H/1H, M15, Entry, Exit.

Evidence arrangement: Summary/notes and timeframe evidence remain clear; M15 appears above Entry and Exit. Entry and Exit are side by side on desktop in whole-page evidence mode and stack on narrow screens. Evidence fields are links only. Do not persist pasted/dropped image data or add image-attachment storage without separate owner approval.

### Validation feedback
- Validate at field and record level with clear explanations. The Phase 06 Journal UI presents persisted workbook diagnostics in separate exclusion, warning, and analysis-omission groups, identifies the affected field/record, and explains the impact. API request errors retain the editor and entered values. Statistical inclusion and calculated outcomes remain Phase 07.
- Distinguish invalid/excluded records, warning-but-counted records, and analysis-specific omissions.
- Explain the affected metric scope; do not silently discard data.
- Preserve entered values when validation fails.
- Blank status normalizes to Taken as specified.
- Show field-level feedback without obscuring the editing workflow.

## 5. Reports

Retain a dedicated Reports area for the workbook's analytical detail and tabular breakdowns. It must use the same authoritative backend metric definitions and filter-scope rules as the Dashboard. Do not create duplicate or divergent calculation logic in the Reports UI. No new report metric or export format is implied by this navigation item.

## 6. Playbooks and Concepts

Provide distinct management surfaces or clearly separated tabs:

### 6.1 Concept Library
- List, create, edit, reorder, and archive concepts.
- Support the workbook's 16 baseline identities and unlimited additional UUID concepts.
- Edit display name and assigned role; role vocabulary remains Required, Any of, Tag, Veto.
- Clearly communicate role semantics.
- Archive-only lifecycle per D-026: archived concepts remain available in historical references and calculations, but are hidden from new trade/playbook selections by default. No permanent-delete action.

### 6.2 Playbook Library
- List, create, edit, reorder, and archive playbooks.
- Preserve baseline PB01–PB10 identities; no product-level maximum.
- Edit authored playbook fields and concept relationships using a clear relationship editor.
- Show derived performance from backend calculations, with sample-size context and cautious statistical wording.
- Archived playbooks remain linked to historical trades and visible with an archived indicator, but are hidden from new trade selections by default. No permanent-delete action.

Large collections must remain usable. Avoid hard-coded 16/10 display limits or fixed-size grids. Search/filtering within the library is an implementation affordance, not a new analytical metric.

## 7. Settings

Organize settings into these groups:
1. General and account assumptions.
2. P/L calculation mode and assumed risk.
3. Instrument multipliers.
4. Trading sessions.
5. Analysis thresholds.
6. Mistake tags.
7. Import, export, backup, and recovery.

All workbook-defined editable settings must persist in SQLite and drive backend calculations. The Settings UI must not silently clamp invalid values. Preserve the approved Decimal/date/time behavior and clearly warn that exported `.izj` files are unencrypted and readable by anyone who obtains them. Full Restore must use preview and explicit confirmation.

## 8. Interaction and accessibility

- All core flows must be keyboard-operable.
- Provide a first-in-order skip link so keyboard users can bypass the floating primary navigation and reach the main content directly.
- Provide visible focus states and logical tab order.
- Use semantic headings, buttons, inputs, labels, and table structures.
- Associate validation messages with their fields and announce important state changes accessibly.
- Use tooltips only for supplementary clarification, never as the sole source of essential information.
- Provide non-color indicators for positive/negative/warning states.
- Respect reduced-motion settings; transitions must not delay data entry.
- Confirm destructive or replacement actions; archiving is reversible and is not deletion.
- Ensure light and dark themes preserve all information and status distinctions.

## 9. Technical boundaries

- Frontend: React + TypeScript + Vite.
- Backend: Python + FastAPI, same-origin local serving.
- Persistence: SQLite via SQLAlchemy 2 and Alembic.
- Backend/domain layer is authoritative for validation, calculations, filtering, and persistence.
- All financial calculations use Python Decimal. The frontend may format returned decimal strings but must not use JavaScript floating-point arithmetic as the source of financial truth.
- Browser localStorage/IndexedDB may store non-authoritative UI preferences only.
- Bind user-authored content safely; do not inject untrusted text into raw HTML.
- Loopback-only local access; no LAN binding, cloud sync, analytics, telemetry, or hosted accounts.
- No external font or runtime network dependencies.

## 10. Explicit non-goals unless separately approved

- Persistent pasted/dropped screenshot or image attachments.
- Broker connectivity, order execution, market data, AI analysis, collaboration, cloud sync, or notifications.
- New metrics or changed workbook formula semantics.
- A second independent calculation engine in the browser.

## 11. Approval and verification boundary

Owner approval covers this visual foundation and the refinements described here. The owner has since run the current Concept/Playbook workspace locally and confirmed that it works. This is a basic functional smoke confirmation, not a complete visual review across all supported widths/themes, a full keyboard/accessibility review, or a screen-reader audit. The running production build must be reviewed at desktop and narrow widths, in both themes, with keyboard/accessibility checks and workbook-backed data before final UI sign-off.


## 12. Implementation status — 2026-11-25

The initial Concept and Playbook management workspace is implemented in `frontend/src/PlaybooksPage.tsx` and connected to the local catalog APIs:

- Separate Concept Library and Playbook Library tabs.
- Search by display name or stable ID.
- Create and edit Concept names/roles and Playbook authored fields/Concept selections.
- Reorder the complete collection, including archived entries, through explicit order APIs.
- Archive and restore actions; archived entries remain visible with an indicator and are not presented as new selectable Concepts.
- When editing a Playbook, an already-selected archived Concept remains checked and may be retained or explicitly removed. An unselected archived Concept cannot be newly selected.
- Responsive layouts and entity-specific accessible action labels are implemented. The Concept/Playbook tablist now implements roving tab focus plus ArrowLeft/ArrowUp, ArrowRight/ArrowDown, Home, and End navigation; CI passed with 16 Vitest and 4 Playwright tests. This remains targeted coverage, not full screen-reader sign-off.
- Vitest component tests and Playwright browser coverage exercise the initial catalog workspace, including create/edit, archive, reorder, archived-selection behavior, a narrow 390px viewport, large-catalog search, keyboard tab activation, and dark-theme switching. The latest CI run reports 15 Vitest and 4 Playwright tests passing.
- Large-collection regression coverage verifies that the backend can read/reorder 166 Concepts and 151 Playbooks and that the UI can search a 150-Concept library without truncating the list.

This is the first catalog UI implementation slice, not final UI sign-off. Remaining work includes reviewing the running app at desktop and narrow widths, checking both themes, keyboard and screen-reader behavior, large-collection usability/performance, and future historical Trade-reference indicators. The UI does not yet display Playbook performance outputs because the Trade/calculation engine is not implemented. Dashboard, Journal, and Reports remain scheduled workspaces.


## 13. Theme contrast and focus visibility review — 2026-11-25

A targeted code-based review identified insufficient light-theme contrast in subtle labels, muted text, metadata codes, and the former gold focus accent. The implementation now uses theme-aware contrast tokens for muted/subtle text, error text, metadata codes, accent states, and focus indicators. Keyboard-focused buttons/links and focused form controls use the dedicated focus-ring token. Archived catalog rows retain normal text opacity and communicate archive state through their explicit label.

The regression test asserts at least 4.5:1 for normal-text tokens and 3:1 for focus/accent indicators against the light surface/canvas and dark surface backgrounds. CI validation passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020). This is not a complete audit of every UI color, every component boundary, all rendered states, assistive technology, or screen-reader behavior. Final review across desktop/narrow widths and both themes remains required.


## 14. Tab-panel association and focus-selector refinement — 2026-11-25

Both Concept and Playbook tabpanels now remain mounted with stable IDs so each tab's `aria-controls` reference resolves to an element. The inactive panel uses the native `hidden` attribute and an explicit CSS hidden rule. The catalog form controls now use the same theme-aware focus-ring token as keyboard-focused buttons and links. Regression coverage checks both panel targets, the inactive hidden state, and focus-token usage by the relevant interactive selectors.

CI validation passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020). This corrects the DOM relationship and stylesheet wiring but does not replace keyboard testing across all controls, manual desktop/narrow visual review, or a screen-reader audit.


## 15. Interactive control-boundary contrast — 2026-11-25

A separate `--control-border` token now provides at least 3:1 contrast against the light and dark control surfaces. It is used for Settings/catalog form controls and relevant secondary/utility controls and Concept-selection boundaries. Decorative separators and card outlines continue to use the lighter `--line` token to preserve hierarchy. The regression suite checks the token contrast and confirms Settings/catalog field selectors use it.

CI validation passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020). This is not a full audit of every border or non-text element; final rendered-state review remains required.


## 2026-11-25 — CI verification and test-harness corrections

**Verified commit:** `550fde1c9cd15155f9047970b8b098d0cdaa35c8` on `sakai-rihito`  
**GitHub Actions run:** [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020) — **success**, all four jobs completed successfully.

- Ubuntu backend: Ruff passed; pytest **38 passed**.
- Arch Linux userspace-container backend: Ruff passed; pytest **38 passed**. This is not native Arch desktop validation.
- Windows Server backend: Ruff passed; pytest **37 passed, 1 skipped** (the existing platform-specific skip).
- Frontend: ESLint, TypeScript, Vitest **17 passed across 3 files**, Vite production build, Playwright **4 passed**, npm audit **0 vulnerabilities**.

The first run on the contrast/tabpanel changes failed because the new test used a Node URL that Vitest transformed to a non-file URL. Two follow-up attempts exposed a TypeScript declaration issue and then duplicate text queries caused by the now-mounted hidden tabpanel. The next run exposed the same duplicate-query assumption in two Playwright smoke checks. These were corrected by reading the stylesheet from the Vitest package working directory and scoping Concept assertions to the active tabpanel, with the asynchronous catalog load awaited before querying it. The final run above verifies the corrected implementation and smoke tests together.

This run verifies the branch head at the stated commit. It does not constitute a full WCAG audit, screen-reader sign-off, native Arch desktop test, or packaged Windows launcher test. Phase 05 remains open.


## 16. Follow-up sidebar contrast review — 2026-11-26

The follow-up code review found that the prior focus-ring test checked only content surfaces and missed the dark sidebar where primary navigation buttons receive keyboard focus. The light-theme focus ring now uses the darker accent so it reaches at least 3:1 against the light surfaces and the sidebar's normal, hover, and active backgrounds. Dark-theme focus remains tested against its content and sidebar states.

The review also corrected small sidebar navigation-code and secondary-footer text that did not reach 4.5:1, and changed the foundation-panel footer to the theme-aware muted text token. The regression suite now calculates these contrast pairs and verifies the CSS selectors use the intended tokens.

CI run [45734611951](https://github.com/Izakami0x/izakami-journal/actions/runs/45734611951) passed all four jobs, including the expanded contrast regression. This targeted correction does not constitute full rendered-state review, complete keyboard testing of every control, screen-reader testing, or final accessibility sign-off.


## 17. Skip repeated navigation — 2026-11-26

The application shell now places a "Skip to main content" link before the persistent sidebar. It is visually hidden when not focused, becomes visible on keyboard focus, and targets the main content section with programmatic focus support. Its surface, text, and focus styling use the existing theme tokens; the reveal transition is disabled when the user requests reduced motion.

Playwright checks that the first Tab after page load focuses the skip link and that activating it transfers focus to the main content. This is the selected implementation for WCAG 2.2 Success Criterion 2.4.1 (Bypass Blocks).

CI run [45735509282](https://github.com/Izakami0x/izakami-journal/actions/runs/45735509282) passed all four jobs, including the first-Tab skip-link focus and Enter-to-main-content Playwright test. This targeted browser test does not replace a screen-reader audit or complete keyboard review of all application controls.


## 18. Keyboard focus for Concept selection — 2026-11-26

The Concept-selection checkboxes in the Playbook editor use an explicit 2px solid outline with 3px offset when keyboard-focused. The outline color comes from the theme-aware `--focus-ring` token. A stylesheet regression verifies the selector/token wiring, and Playwright follows normal Tab navigation from the Written rules field to the first Concept checkbox and verifies the computed focus outline.

CI run [45737880070](https://github.com/Izakami0x/izakami-journal/actions/runs/45737880070) passed all four jobs, including the Tab-navigation check and computed checkbox focus outline. This targeted test does not replace manual keyboard review of every control or a screen-reader audit.


## 19. Narrow catalog focus order — 2026-11-26

At narrow widths, the Concept and Playbook editor remains before its library in both DOM order and visual stacking order. Do not reverse the visual order with CSS alone: keyboard focus must not jump to controls positioned below the currently visible library. The 390px Playwright test checks that the editor appears before the library and that Tab from the selected Concept tab reaches the first editor field.

CI run [45738525956](https://github.com/Izakami0x/izakami-journal/actions/runs/45738525956) passed all four jobs, including the 390px visual-order and keyboard focus-sequence assertions. This targeted regression does not replace final responsive visual review or screen-reader testing.


## 20. Focus management for catalog editing — 2026-11-26

When a user activates an entity's Edit action in the Concept or Playbook library, move focus to the corresponding editor's name field after the selected record is loaded into the form. This keeps keyboard focus with the action's result instead of leaving it on a control in the library while the editor changes elsewhere on the page. Vitest and Playwright cover both editor types.

CI run [45739426097](https://github.com/Izakami0x/izakami-journal/actions/runs/45739426097) passed all four jobs, including both Concept and Playbook editor focus-transfer checks. Focus restoration after save/cancel and screen-reader testing remain outside this targeted change.

## 21. Focus after primary workspace navigation — 2026-11-26

When a user activates a primary workspace navigation item and the active page changes, move programmatic focus to the newly rendered page-level H1. The heading must have `tabIndex={-1}` so it is focusable programmatically but does not become an extra stop in sequential keyboard navigation. Apply the theme-aware focus-ring token with `:focus-visible` so keyboard-triggered navigation leaves a visible destination indicator. Preserve `aria-current="page"` on the active navigation button.

Do not move focus on initial page render or when unrelated state such as the color theme changes. This avoids unexpected focus theft while giving client-side navigation a clear destination for keyboard and assistive-technology users. Validate both the component behavior and the rendered browser behavior. CI run [45741134145](https://github.com/Izakami0x/izakami-journal/actions/runs/45741134145) passed all four jobs on branch-head commit `5b4104a026637f2c284bc979ae5a1bb0e7148c44`, including the browser assertion for keyboard focus transfer and the visible 2px focus outline.

This is targeted interaction guidance, not a full screen-reader sign-off.

## 22. Focus restoration after cancelling catalog edits — 2026-11-26

When the user enters a Concept or Playbook editor through an Edit action and then cancels, restore focus to the originating Edit action. If that action is no longer available in the document, move focus to the relevant library search field. Do not leave focus on the Cancel control after it is removed. Successful save behavior remains separate from cancellation behavior.

The Concept and Playbook components implement this with retained trigger references and state-transition effects. A Vitest regression covers both cancellation paths. CI run [45743705271](https://github.com/Izakami0x/izakami-journal/actions/runs/45743705271) passed. This targeted test does not replace manual keyboard review or screen-reader testing.



## 23. Keyboard-only catalog workflow acceptance — 2026-11-26

A Chromium Playwright walkthrough exercises the Concept and Playbook management flows with keyboard input only. It covers navigation, tab switching, Concept creation/search/edit/cancel/archive/restore/reorder, Playbook editing, Concept checkbox toggling, and Playbook archive/restore. Edit moves focus into the editor; Cancel returns focus to the originating Edit action. The test restores the baseline Concept order after its reorder checks.

CI run [45745282216](https://github.com/Izakami0x/izakami-journal/actions/runs/45745282216) passed with 9 Playwright tests. This automated test is not a complete manual keyboard audit, screen-reader audit, or responsive rendered visual sign-off.



## 24. Narrow workspace navigation — 2026-11-26

Desktop retains the compact persistent left navigation. At viewport widths of 760px or narrower, use a fixed 68px bottom navigation bar with all five workspace labels visible: Dashboard, Journal, Reports, Playbooks, and Settings. Hide the desktop brand/sidebar footer elements in this narrow navigation mode. Keep each navigation item a semantic button with its existing accessible name and active-page indication.

The application shell is viewport-height constrained at narrow widths. The main workspace is a dedicated scroll container with height `calc(100vh - 68px)` and vertical overflow, so page content ends above the fixed bottom bar rather than passing underneath it. Reserve no extra body scroll region that would duplicate the main scroll area.

The narrow-viewport Playwright regression checks fixed navigation placement, visible labels, and the main workspace scroll container at 390px. The twelve-image visual artifact covers both catalog tabs at 390px (editor/top and scrolled-library states) and 1440px in light and dark themes. Final verification passed in [CI run 45748056794](https://github.com/Izakami0x/izakami-journal/actions/runs/45748056794), including 10 Playwright tests and screenshot artifact upload. This does not replace screen-reader testing or manual keyboard review.


## 25. Phase 06 Trade Journal acceptance update — 2026-11-27

The owner reports focused TradePage/App tests, the full frontend suite, ESLint, TypeScript type-check, and Vite production build passed locally. The owner also confirmed the PC desktop workflows (editor opening, Tab navigation, Cancel/focus restoration, incomplete draft save, and visible validation feedback without losing entered values) and both light/dark themes. The diagnostic UI regression verifies that exclusions, warnings, and analysis omissions render as distinct groups. These are local/owner-confirmed results, not CI. Mobile/narrow-screen compatibility is out of scope. No NVDA or other screen-reader test result is supplied; do not infer one. Phase 07 calculations and dashboard metrics are not part of this UI acceptance.


## 26. Phase 08 Task 01 — Dashboard Performance slice

The fresh Phase 08 implementation adds an API-backed Dashboard page with the workbook's five filters (Playbook, From date, To date, Phase, Status) and the initial Performance group. Playbook options are loaded from `GET /api/playbooks`, which includes archived Playbooks for historical filtering. Aggregate values are loaded from `GET /api/dashboard/aggregates`; the frontend formats backend-provided values and does not calculate financial metrics.

The filter panel displays active selections, provides Reset, blocks reversed date ranges before making an aggregate request, and preserves the workbook's date-only population note for the Playbook, Phase, and Taken/Missed comparisons. The Performance view renders the workbook-defined core KPI set and supporting profitability/sample metrics. Loading, API error/retry, and no-eligible-trade states are explicit.

**Verification status:** implementation and component/App regression tests are authored. Owner-run Windows 10 frontend tests, lint, typecheck, and production build are pending. This is the first vertical slice only; Risk, Execution & Discipline, Market Behaviour, comparison/breakdown tables, and all eight charts remain unimplemented in Phase 08. GitHub Actions remains paused and was not triggered.


## Phase 08 Task 02 — Risk & Reward implementation status (2026-11-27)

The Risk & Reward Dashboard group is authored using the existing Phase 07 aggregate API. It presents drawdown/equity/recovery metrics, realized reward/risk, winner/loser MAE/MFE, capture and D-019 threshold diagnostics, recorded excursion coverage count, and the dynamic target-test table. The target estimate and MAE/MFE event-order caveats are displayed. The group uses a native disclosure and semantic responsive table. Automated verification and owner visual acceptance are pending; see `TEST_RESULTS.md`. No frontend calculation or API behavior was added.


**Nullable presentation detail (2026-11-27):** The API target-test estimated_expectancy_r may be null when no eligible recorded MFE values exist. Render this unavailable value as an em dash without an R suffix; render numeric estimates to two decimals with the R suffix. The regression fixture covers the zero-eligible case.


## Phase 08 Task 02 — Risk & Reward verification checkpoint (2026-11-27)

The owner reports that focused Dashboard tests, the full frontend test suite, ESLint, TypeScript typecheck, and Vite production build passed locally on Windows 10 at exact `phase-08` HEAD `4c45c6fa53fd0df0a6efed7d31cb97410b892639`; the working tree was clean and synchronized with `origin/phase-08`. Exact test counts and runtime versions were not supplied. This is local owner-run evidence, not CI; GitHub Actions remains paused and was not triggered.

**Automated verification:** PASS. **Owner visual acceptance:** PENDING. Before Task 02 is accepted, review the native disclosure in expanded/collapsed states, labels and precision, null/unavailable values, target table and caveats, light/dark themes, and narrow-screen table overflow. Do not start Task 03 until explicit owner approval.


## Phase 08 Task 02 — Risk & Reward owner acceptance (2026-11-27)

The owner visually accepted the implemented Risk & Reward Dashboard group after the owner-run Windows 10 automated frontend checks were reported passed at code HEAD `4c45c6fa53fd0df0a6efed7d31cb97410b892639`. Accepted review scope: native disclosure expansion/collapse; metric labels and precision; null/unavailable values; target-test table and explanatory caveats; light and dark themes; and narrow-screen layout/table overflow.

The slice continues to use existing API-provided values; no frontend financial calculations are authorized. This is owner acceptance of Task 02 only, not a full Dashboard, accessibility, cross-platform, or Phase 08 sign-off. See `docs/TEST_RESULTS.md` for the evidence boundary. The next implementation slice is Execution & Discipline, subject to the workbook and roadmap sequence.


## Phase 08 Task 03 — Execution & Discipline implementation status (2026-11-27)

The Execution & Discipline group is authored using the existing API response. It renders available KPIs, API-supported alert states, the plan-followed comparison, four workbook adherence bands, and dynamic configured mistake-tag performance. The configured daily/weekly limits are read from Settings for alert labels; no browser-side analytics are calculated.

The current API does not supply average trades/week, mistake-tag/full-evidence shares, low-sample flags for the execution tables, or a losing-streak alert result. Do not invent these values or derive them in the UI. Task 03 remains pending owner-run automated verification and visual acceptance in both themes and narrow widths. See `docs/TEST_RESULTS.md`.


## Phase 08 Task 03 — Execution & Discipline owner acceptance (2026-11-27)

The owner confirmed that the Execution & Discipline implementation works after receiving the requested Windows 10 verification commands and visual-review checklist. Task 03 is recorded as accepted. Exact tested HEAD, test transcripts/counts, runtime versions, screenshots, and itemized visual observations were not supplied; do not infer them. This is owner-reported acceptance, not CI. GitHub Actions remains paused.

Known API parity gaps remain unresolved and must not be calculated in the browser: average trades/week, mistake-tag share, full-evidence share, low-sample flags for the execution tables, and a losing-streak alert result. Task 04 is the next Dashboard slice under the workbook and roadmap sequence.


## Phase 08 Task 04 — Market Behaviour presentation status (2026-11-27)

The Dashboard Market Behaviour group is authored using the existing Phase 07 aggregate response. It displays the date-range-only Playbook/Phase/Status comparison populations separately from the combined-filter instrument/direction/Concept/session/weekday/entry-hour breakdowns. It preserves dynamic configured entities, historical archived indicators, low-sample flags, the observational nature of Concept contribution, and the distinction between date-only weekday analysis and entry-time-dependent session/hour analysis. Date-range comparisons remain visible even when the combined filtered population is empty. No frontend analytics are calculated. Windows 10 automated verification and owner visual acceptance remain pending.


### Task 04 robustness follow-up (2026-11-27)

The Market Behaviour group is conditionally mounted only when both `date_range_comparisons` and `per_entity_breakdowns` are available. This protects the application shell and older/incomplete aggregate fixtures from runtime errors without suppressing valid Market Behaviour data. Owner-reported full-suite test failure identified the missing-data case; post-fix verification and visual acceptance remain pending.


### Task 04 comparison typing robustness — 2026-11-27

The Market Behaviour comparison display adapter uses a structural row type with the known optional Playbook/Phase/Status identity fields. Do not require `Record<string, unknown>` or cast the concrete API comparison collections to an arbitrary index-signature type. This preserves the typed API contract while allowing the table to render its selected label and Playbook-only metadata. The corrective source change is authored; owner-run typecheck, remaining automated checks, and visual acceptance are pending. See `docs/TEST_RESULTS.md`.


### Task 04 automated verification update — 2026-11-27

The owner reports that the Windows 10 full frontend test suite, ESLint, TypeScript typecheck, and Vite production build all passed after the Market Behaviour incomplete-payload guard and typed comparison-row correction. Exact tested HEAD, transcripts, test/build counts, and runtime versions were not supplied; treat this as owner-reported local verification, not CI. Visual review of Market Behaviour in both themes and at responsive widths remains pending, as does explicit owner acceptance. See `docs/TEST_RESULTS.md`.


## 2026-11-27 — Phase 08 Task 04 Market Behaviour — owner accepted

The owner reports that all requested frontend checks passed after the incomplete-aggregate guard and typed comparison-row correction, then explicitly accepted Task 04. Record this as owner-reported Windows 10 verification and owner visual acceptance. The owner did not supply exact command transcripts, test counts, runtime versions, tested local HEAD, screenshots, or itemized visual observations; do not infer those details. This is local verification, not GitHub Actions CI. GitHub Actions remains paused and was not triggered.

| Gate | Result |
|---|---|
| Full frontend tests (npm test) | **OWNER REPORTED PASS** |
| ESLint (npm run lint) | **OWNER REPORTED PASS** |
| TypeScript typecheck (npm run typecheck) | **OWNER REPORTED PASS** |
| Vite production build (npm run build) | **OWNER REPORTED PASS** |
| Market Behaviour visual acceptance | **OWNER ACCEPTED**; detailed checklist observations were not supplied |
| GitHub Actions | **NOT RUN** — paused by owner direction |

Task 04 is accepted. No API, backend, database, dependency, workflow, or workbook changes are authorized by this acceptance. **Next Dashboard slice: Task 05 — the eight source-workbook charts**, subject to a fresh review of the workbook chart definitions, existing Phase 07 chart-series API, API contracts, and UI production specification. Keep chart rendering presentation-only; do not calculate analytics in the frontend. Do not proceed to later filter-dependent tables until Task 05 passes its own automated and owner visual-acceptance gates. Continue only on phase-08; do not merge, rebase, force-push, rewrite history, or modify another branch.


## 3.6 Workbook Dashboard charts — Phase 08 Task 05

The eight source-workbook charts belong inside the collapsible Market Behaviour group. Render the API-provided equity/drawdown sequence and the existing Playbook, instrument, session, weekday, and entry-hour breakdown series. Preserve the source population distinctions: Playbook chart uses the date-range-only comparison population; other category charts and both trade-sequence charts use the combined filters, with weekday based on date-only eligibility and session/entry-hour based on time-of-day eligibility. The frontend must not calculate or reconstruct analytics. Use accessible chart names/descriptions, responsive SVG rendering, visible zero baselines for signed category values, and horizontal scrolling rather than truncating dynamic category collections. Follow workbook chart-axis display precision (whole-number equity/category values and whole-percent drawdown axis) without rounding the API values or financial calculations. Empty/null series must be presented as unavailable chart data rather than fabricated zeros. Task 05 implementation is authored; automated verification and owner visual acceptance remain pending.


### Task 05 chart regression follow-up — 2026-11-27

Added a negative instrument P/L fixture and an assertion that the SVG chart renders a distinct negative-value bar. Chart axis scaling now uses reductions rather than spreading dynamic value arrays into function arguments, and exact-zero values do not draw a misleading one-pixel bar. These are presentation/robustness changes only; the API values remain authoritative. All automated verification and visual review remain pending owner execution. GitHub Actions remains paused.


### Phase 09 Journal composition update — 2026-11-28

The Journal page now uses the owner-selected WebUI composition: compact Trade record cards on the left and a persistent selected-record editor panel on the right at desktop widths, with a clear empty-selection state. The editor groups identity/classification, prices/sizing, Concept presence, and Summary/notes plus timeframe evidence; Entry and Exit evidence links are paired below Weekly/Daily, 4H/1H, and M15. Narrow layouts stack the list and editor. Existing production field coverage, API authority, validation, draft persistence, diagnostics, archived references, and evidence-link-only storage remain unchanged. This is a layout refinement, not a new feature.

### Owner Journal interaction clarification — 2026-11-28

The Journal's final intended interaction is not a permanently visible split pane. Default to a full-width Trade View. Opening an existing Trade uses a substantial right-side overlay drawer that leaves part of the list visible behind it. Creating a Trade uses a separate large centered overlay. The editor offers Whole page and By timeframe evidence modes over the existing notes/evidence-link fields. Preserve all production data and behavior; see docs/PHASE_09_DESIGN_DIRECTION.md for the authoritative layout mapping.
