# Edge Ledger UI Reference — Application-Wide Visual Authority

**Status:** Owner-designated authoritative UI reference for the entire production application.  
**Effective:** 2026-11-28  
**Reference source:** `design/edge-ledger/` on `phase-09-v2`  
**Visual targets:** `design/edge-ledger/reference/prototype-light-*.png` and `prototype-dark-*.png`  
**Implementation stack:** Existing repository stack and conventions; currently React 19 + TypeScript + Vite, existing CSS approach, and same-origin FastAPI APIs.

## 1. Authority and precedence

The owner explicitly designated `design/edge-ledger/` as the **sole UI reference for every project screen**. This replaces the earlier `design/WebUI/` composition direction and the earlier screenshot-derived Journal layout directions. Do not use WebUI as an alternative, fallback, or co-equal layout reference.

The Edge Ledger source contains its own mandatory guidance:
1. Match the prototype screenshots first.
2. Adapt the result to the repository's existing framework, language, styling, data/API layer, naming, and lint conventions.
3. Do not copy the prototype's plain HTML/CSS/vanilla-JavaScript stack or add libraries without approval.
4. Use the screenshots in `design/edge-ledger/reference/` as the final visual comparison target at 1440 × 900, in both light and dark themes.
5. Preserve accessible controls, focus rings, keyboard operation, and responsive behavior.

**Authority boundary:** Edge Ledger controls UI composition, hierarchy, placement, labels, interaction patterns, visual tokens, and screen-level presentation. It does not replace the source workbook, product specification, validation rules, backend calculations, API contracts, persisted schema, archive semantics, or approved architecture. The source workbook and existing documented authority hierarchy remain authoritative for business behavior. Frontend components present backend/API results; they do not recreate financial analytics from the prototype.

The prototype's `app.js` explicitly labels its trades, playbooks, concepts, settings, and persistence as demo-only. Never copy generated trades, seeded entities, in-memory persistence, mock calculations, or prototype assumptions into production. Some formulas in the prototype may be illustrative or inconsistent with the workbook and production domain. Reuse a formula or business rule only when it is independently established by the workbook and existing authoritative project documentation.

## 2. Global visual system

- App shell: fluid main workspace with the owner-supplied floating toolbar in `design/references/toolbar/`; the toolbar is a compact icon rail pinned at vertical center-left and overlays the page instead of reserving a 200px sidebar column.
- The toolbar stays tucked off-canvas until the pointer approaches its left-edge reveal zone, or keyboard focus/touch exposes it. Only the toolbar surface uses translucent theme-aware fill and backdrop blur; never apply a screen-wide backdrop or dim layer.
- Toolbar order: Add Trade action, Dashboard, Journal, Reports, Playbooks, divider, Settings. The active section is icon-highlighted with no persistent text label; labels appear only on icon hover/focus.
- Main content: maximum width approximately 1320px; desktop padding approximately 22px vertical / 26px horizontal. The floating toolbar may overlap the page and must not consume a permanent content column.
- Keep the same center-left toolbar at narrow widths with compact sizing; do not restore the previous fixed bottom navigation.
- Five navigation areas, in order: Dashboard, Journal, Reports, Playbooks, Settings.
- The supplied toolbar files are a shell/navigation override only. Edge Ledger remains authoritative for page composition, visual tokens, and page interactions.
- Light and dark themes must preserve the same hierarchy and semantic meaning.
- Typography: Schibsted Grotesk is the reference face, with a compatible repository-local/system fallback. Do not introduce a remote font/CDN runtime dependency; follow the production repository's asset/security conventions.
- Use tabular numerals for financial values, percentages, ratios, dates, and comparable table columns.
- Cards: compact, approximately 9px radius, subtle one-pixel border, restrained padding; avoid unnecessary decoration.
- Use indigo for primary interaction/selection, green for profit/positive, red for loss/negative, amber for warnings, and neutral for ordinary states. Never collapse semantic states into the brand accent.
- Keep headings specific, labels concise, and spacing deliberate. Preserve the compact density shown in screenshots without clipping or hiding real records.
- Focus indicators must remain visible. Respect reduced-motion preferences; the reference only animates useful sample-size progress feedback.
- Tables use compact row spacing, subtle separators, left-aligned identity column, right-aligned numeric columns, and clear row hover/focus states.

### Reference token values

Light:
- Page `#EEF1F4`
- Panel/card `#FFFFFF`
- Main text `#16202B`
- Muted text `#667585`
- Border `#DDE3E9`
- Accent `#2D44D8`, accent tint `#E6E9FC`
- Profit `#0E8A66`, profit tint `#DDF3EA`
- Loss `#D1453B`, loss tint `#FBE4E1`
- Warning `#9A6410`, warning tint `#FBF0D6`

Dark:
- Page `#0F151C`
- Panel/card `#18212B`
- Main text `#E7ECF1`
- Muted text `#8D9BAA`
- Border `#27323E`
- Accent `#8E9BFF`, accent tint `#222B55`
- Profit `#35C79B`, profit tint `#12362D`
- Loss `#F27B70`, loss tint `#3C1F1D`
- Warning `#E3B04B`, warning tint `#3A2E14`

These are reference anchors, not permission to regress contrast. Recheck text, chart, focus, and semantic-state contrast in both themes.

## 3. Dashboard — exact composition

Follow the vertical order in the reference screenshot and `dash()` implementation:

1. **Page heading and purpose:** Dashboard; supporting prompt “Does this playbook pay, and do you follow it?”
2. **Filter bar:** Playbook, Phase, Status, From date, To date.
3. **Verdict/sample banner:** verdict and explanatory context on the left; sample-size progress and counted/required trade count on the right.
4. **Alert chips:** only show meaningful active alerts (e.g. losing streak, daily trade limit, veto, mistake tags); no filler badges.
5. **Five KPI cards** in one compact row where space allows:
   - Net P/L, counted-trade count, Net R, and sparkline.
   - Trade win % with gauge and W/L counts.
   - Profit factor with ring.
   - Day win % with gauge and winning/losing day counts.
   - Average win/loss trade with ratio and green/red contribution bar.
6. **Three-column analytical row:**
   - Trade expectancy: expectancy per trade, formula/context, winners-add vs losers-take comparison, next-100 projection, break-even win rate.
   - Cumulative R: cumulative equity curve with a drawdown strip beneath and a zero reference.
   - Net daily R: signed daily bars with a zero reference.
7. **Two-column activity row:**
   - Recent trades: latest eight rows, Date, Symbol, Net R; selecting a row opens the Trade side drawer.
   - Monthly calendar: Sunday–Saturday plus Week column; each day shows date, net R, and trade count; each week shows aggregate R and count; previous/next month controls.
8. **Playbook analysis heading.**
9. **Two-column analysis row:**
   - “Does discipline pay?” comparison of Plan followed / Plan not followed, plus “Cost of mistakes” breakdown.
   - “Which concept carries the edge?” comparison of average R for ticked vs unticked concept.
10. **Final two-column row:**
    - Tabbed breakdowns: Playbook, Symbol, Session, Direction, Phase, Status, Weekday.
    - Target test table: target, MFE population, reached count/probability, estimated expectancy.

Preserve the hierarchy, compact grids, and labels. Real API availability, workbook-defined filters, population rules, null/zero semantics, and calculations take precedence over the prototype's demo output. If a displayed reference item has no production API/domain equivalent, do not fabricate it; document the missing capability and keep the rest of the composition faithful.

## 4. Journal — Trade View, side drawer, and editor

### Default Trade View

- Page title “Trade view”, short instruction, and primary “+ Add trade” action.
- Shared filter bar: Playbook, Phase, Status, From, To.
- Four compact KPI cards: Net P/L, Profit factor, Trade win %, Average win/loss (omit Day win % here).
- Full-width compact trade table with columns, in order:
  1. Open date
  2. Symbol and direction
  3. Status
  4. Playbook
  5. Entry
  6. Exit
  7. Net R
  8. Net $
  9. Adherence
  10. Flags
  11. Notes marker
- Row click/keyboard activation opens the side drawer. Keep the table as the primary workspace; do not reserve a permanent editor pane.

### Existing Trade side drawer

- Right-aligned overlay, approximately 68vw and capped around 980px; full viewport height, with the underlying Journal dimmed but still visibly contextual.
- Header: newer/older Trade navigation, Symbol, direction pill, status pill, date/time/phase, Edit trade, Close.
- Net-result strip immediately below: Net R, currency result where supported, adherence, and rule counts.
- Tabs in order: Notes, Stats, Playbook.
- Notes tab contains the shared Evidence and notes workspace.
- Stats tab contains live result diagnostics and editable numeric Trade fields.
- Playbook tab contains the selected Playbook checklist grouped by Required, Any of, Veto, and Tag, with outside-Playbook concepts available separately.
- Keep the panel distinct from the centered add/edit modal. Do not convert it to a full-screen route on desktop.

### Add/Edit Trade modal

- Centered modal, width `min(1180px, 94vw)`, max height 94vh, with one outer border and internal scrolling. The header remains sticky while the body scrolls.
- Sticky header identifies Add trade / Edit trade, uses sentence-case helper text, shows the compact backend-calculated Result pill, and keeps Save trade and Close visible. Save remains a submit button for the existing form.
- Full-width identity row order: Symbol, Long/Short, Date, Time, Playbook, Phase, Status.
- Two-column editor below identity: left column (320–400px) contains Prices & sizing with exactly Entry, Initial stop (1R), Exit, and Size; the Playbook checklist; then collapsed Advanced fields (MAE price, MFE price, Fees + slippage, Mistake tag). Advanced opens by default only when one of those values is non-default.
- Right column: Evidence and notes, with compact segmented mode control, horizontally scrolling underline timeframe tabs, content indicators, and evenly spaced Whole page fields.
- Concept checklist rows show user-facing names and hints only; internal Concept IDs remain attributes, not visible labels. Dropdown Concept controls stack their label above a full-width select. Required-rule progress updates as checklist values change.
- Keep the production field inventory, validation, API payloads, and backend calculations unchanged. Do not add demo-only symbol choices or mock fields.

## 5. Evidence and notes — shared component

This component is shared by the Journal side drawer Notes tab and Add/Edit modal.

- Header “Evidence and notes” with a two-option view switch: **Whole page** and **By timeframe**.
- Section order: Summary, Weekly / Daily, 4H / 1H, m15, Entry, Exit.
- Whole page mode stacks Summary, Weekly / Daily, 4H / 1H, and m15 at full width; Entry and Exit are side by side at desktop widths with a 26px gap. Stack them on narrow viewports.
- By timeframe mode shows one section at a time and exposes tabs for all six sections. A small indicator marks sections containing saved material.
- Each section visually groups its title, evidence area, notes editor, and TradingView link.
- Reference prototype supports multiple pasted/dropped images and rich-text formatting. These are not automatically approved production capabilities. Current production evidence model is workbook/API-backed link fields and existing persisted notes only; do not add image upload/storage, HTML editing, or new fields without explicit scope approval. Preserve the visual section hierarchy and empty-state spacing using approved production fields.

## 6. Reports

- Page title “Reports”, short explanation that it shares Dashboard filters and a current population count.
- Compact tab bar: Overview, Market behaviour, Risk, Compare.
- Overview: one compact two-column statistics list/card.
- Market behaviour: paired side-by-side By session and By weekday panels/tables.
- Risk: paired Adherence bands and Drawdown panels.
- Compare: dimension tabs (Playbook, Symbol, Session, Direction, Phase, Status, Weekday) above the grouped comparison table.
- Reuse existing backend/API metrics only. Reports remains subject to the product roadmap and current implementation status; the visual reference does not authorize invented analytics or a premature Reports feature.

## 7. Playbooks

**Production-model clarification (D-042):** The Edge Ledger's Input and Required to save columns are prototype-only and are not part of the approved production Concept model; omit them rather than inventing persistence fields. The production Rules table retains Rule, Used, Role, Follow rate, Net R, Profit factor, and Win rate. Per-Concept performance is supplied by the backend using eligible Trades assigned to the selected Playbook. Archive is available from the selected Playbook and removes the Playbook from the active UI while preserving historical references.


- Page title and concise explanation that the Journal checklist is built from Playbooks.
- Playbook tabs across the top, with a “+ New playbook” action.
- Selected Playbook summary card:
  - Name and current performance/verdict context on the left.
  - Thesis grouped with Entry trigger, Stop-loss rule, Target / exit rule, and Invalidation fields.
- Full-width Rules card/table below.
- Group rules by role: Required, Any of, Veto, Tag. Show each role's meaning.
- Table columns in order: Rule, Used, Role, Input, Required to save, Follow rate, Net R, Profit factor, Win rate.
- Keep the table full width and dense; use horizontal table overflow only when necessary for genuinely wide tabular data, not as the page layout.
- Preserve the production Concept library / Playbook relationship, unbounded catalog policy, archive-only lifecycle, and existing editing semantics. Prototype role labels/layout do not replace the workbook-derived rules.

## 8. Settings

- Page title “Settings”.
- Compact single configuration card with a clear first P/L mode control, followed by grouped two-column numeric/configuration fields.
- Prototype-visible groups include Starting balance, Assumed risk per trade, minimum trades for verdict, minimum trades per row, max trades per day, max trades per week, plan-followed adherence threshold, adherence target, losing-streak alert; then Sessions and Mistake tags.
- The prototype's Settings screen is intentionally incomplete. Production must retain every approved existing Settings group and field, including all workbook-defined assumptions, instrument multipliers, sessions, analysis thresholds, mistake tags, and import/export/backup controls where required by the product specification. Reproduce the compact grouping and visual hierarchy; do not omit production settings to match the prototype's limited sample.

## 9. Responsive and accessibility behavior

- Desktop reference viewport is 1440 × 900; compare both themes against the supplied screenshot files.
- Below 900px, keep the compact floating center-left toolbar (do not use the historical bottom tab bar) and stack the Dashboard grids, Journal/editor columns, Reports paired panels, Playbooks content, Settings fields, and Entry/Exit evidence.
- Side drawer becomes full-width on narrow screens; modal may use nearly the full viewport while retaining a close affordance and internal scrolling.
- Preserve keyboard activation for Journal rows and visible focus styles for all controls.
- Provide semantic headings, labels, accessible names, status text, and meaningful chart descriptions.
- Respect reduced motion and safe-area insets.
- Do not force all content into one viewport. Normal page and panel scrolling is appropriate for long records and unbounded catalogs. Never clip, hide, cap, or truncate production records to imitate the screenshot.

## 10. Existing repository implementation constraints

- Use the current React + TypeScript + Vite frontend and current CSS conventions.
- Keep same-origin API access through the existing frontend data layer and FastAPI backend.
- Backend/domain owns calculations and analytics; frontend is a presentation and interaction layer.
- SQLite persistence and existing API contracts remain authoritative.
- No unapproved dependencies, database migrations, workbook modifications, or workflow changes.
- Do not patch the prototype into the production bundle. Recreate its composition using production components and APIs.
- Keep `design/edge-ledger/` as the reference artifact and do not change it unless the owner asks.
- Work only on the currently authorized branch, `phase-09-v2`; preserve all other branches. Do not merge, rebase, force-push, rewrite history, or perform branch integration without new explicit owner instruction.
- GitHub Actions CI remains paused; do not trigger it or edit workflows without explicit authorization.

## 11. Per-screen review gate

A screen is not accepted merely because code exists or automated tests pass. Before calling each screen done:
1. Compare the running production screen against the matching light and dark Edge Ledger screenshot at 1440 × 900.
2. Check content order, relative sizing, alignment, spacing, table density, labels, overlays, and interaction states.
3. Check the narrow responsive layout and keyboard/focus behavior.
4. Verify every displayed value and action is backed by an existing production API/domain capability.
5. Run focused tests, full frontend tests, lint, typecheck, and build locally as appropriate; record exact owner-provided evidence. Do not claim local results without owner output.
6. Obtain explicit owner visual acceptance before moving to the next screen.

## 12. Source files reviewed

- `design/edge-ledger/index.html`
- `design/edge-ledger/app.js` (including its AI-reader header, screen map, component comments, business-rule warnings, and delegated interaction handlers)
- `design/edge-ledger/style.css` (design-token and visual-spec header, layout, overlay, and responsive rules)
- `design/edge-ledger/reference/README.md`
- All available `prototype-light-*.png` and `prototype-dark-*.png` screenshot targets listed in the reference README.


## Phase 09 Playbooks hybrid clarification — D-043 (owner approved 2026-11-29)

Keep the current Concept Library as a searchable ordered list with identity, role, archive state, and row actions. Add New Concept; create/edit opens a centered modal styled after the Edge Ledger Concept Definition card, with Input type, Required to save, and a conditional ordered options editor for Dropdown. Keep the current Playbook Library list and summary. Add Add Playbook; create/edit opens a centered modal based on the Edge Ledger Playbook definition card, with editable name, thesis, entry trigger, stop-loss rule, target/exit rule, invalidation, and archive action. Keep the selected-Playbook Rules table grouped Required, Any of, Veto, and Tag. Keep Used, Required to save, and backend-provided Follow rate, Net R, Profit factor, and Win rate. Remove the Input column; the Concept Library owns Input type. Add New Rule/Concept to attach an existing active Concept without duplicating it and provide a path to create a Concept. Do not move selected-Playbook analytics into the global Concept Library. The prototype remains visual/interaction reference only; production data and analytics remain API-backed.


## D-043 implementation status — authored, owner review pending (2026-11-29)

The hybrid Concept/Playbook library and modal editors, New Rule/Concept picker, Rules Required-to-save column, and typed Trade controls are authored. The Concept and Playbook libraries remain searchable list views; editor surfaces are centered modals. This does not clear the Playbooks gate. Automated verification and owner visual acceptance at desktop and narrow widths, in light/dark themes and keyboard navigation, remain required. Do not begin Settings.


## Owner-approved catalog archive presentation refinement — 2026-11-30

In both Concept Library and Playbook Library, show active records by default. Archived records must be hidden behind an independent Show archived control for each library and, when expanded, appear in a clearly separated section at the bottom of that library. Preserve Restore actions and all existing historical-reference semantics. This owner clarification refines library presentation without changing the API or data model. Settings should use the available content width on desktop rather than an arbitrary narrow fixed cap, while preserving responsive breakpoints.


## Catalog presentation refinement — hide internal identifiers (2026-11-30)

Concept and Playbook IDs remain stable internal identifiers used by the API, database relationships, ordering, archive/restore, and Trade references. Do not render raw IDs/UUIDs in the normal Concept Library, Playbook Library, Playbook rule table, or Concept picker. Show user-meaningful labels and metadata instead. Keep IDs in persistence and API payloads; this is a presentation-only change. Search and actions must continue to operate on stable IDs internally.



## Dashboard-specific owner override — D-046 (2026-12-01)

The owner's newer Dashboard redesign task is authoritative for the Dashboard presentation where it differs from the exact composition in Section 3 above. It keeps the five KPI overview, three existing analytical charts, recent Trades/calendar activity, and Playbook analysis/breakdown/target-test content, but changes the KPI visuals, chart ordering and spans, analysis-column arrangement, table interactions, filters, and responsive details as documented in D-046 (docs/DECISIONS.md). This is a Dashboard-only presentation override; it does not change API/data shapes, workbook semantics, filters, calculations, or the other screens. The rejected hybrid eight-chart matrix remains prohibited. Where the existing API does not provide recent-trade direction/Playbook name or cumulative-point dates/per-trade R, do not fabricate those values.


## Journal-specific owner override — D-049 (2026-12-01)

The owner-approved Journal list refinement in docs/DECISIONS.md D-049 supersedes conflicting Journal list labels and presentation details in this reference. Apply the single Journal header, integrated search/filter bar, four KPI cards and early-data notice, corrected profit-factor ring proportion, symbol-aware Entry/Exit precision, 12-column trade list, categorized accessible Issues disclosure, Continue draft action, accessible Notes icon, left-aligned text/right-aligned numeric cells, and the revised list footnote. Preserve the current production API, stored values, calculations, filtering/search scope, editor payloads, drawer behavior, and light/dark themes. D-049 is a Journal-only presentation override; it does not change the Dashboard, Reports, Playbooks, Settings, or shared shell.


## Journal-specific owner override — D-050 (2026-12-01)

D-050 in docs/DECISIONS.md extends the D-049 Journal refinement with distinct loading, retryable error, no-trades and no-match states; date presets (This week, This month, All); sortable Date, Symbol, Net R and Net P/L columns with newest-first default; preservation of filters, sort and scroll position when the detail drawer closes; success/failure save feedback and unsaved-change confirmation; and trade cards below 600px showing Symbol, Side, Date, Net R and Status. Keyboard Enter opens a row/card and focus returns to that row/card after closing. Recognized six-letter ISO currency pairs dated Saturday display a warning that does not block saving. Preserve existing stored data, calculation behavior, API contracts, filter/search scope and save payloads. D-050 is a Journal-only workflow and responsive override; it does not change the Dashboard, Reports, Playbooks, Settings or shared shell.

## Add/Edit Trade identity selector owner override — D-051 (2026-12-01)

D-051 in docs/DECISIONS.md is the current owner override for the Add/Edit Trade identity selector bar. Preserve field order Symbol, Direction, Date, Time, Playbook, Phase, Status; four desktop columns with Playbook spanning two; two columns at 900px and below; one column at 600px and below. Direction is initially unset for new Trades and communicates selection with `aria-pressed`, check mark, and accent border. Add autofocuses Symbol; native suggestions come from saved Settings instruments; newly typed values are uppercased without rewriting untouched historical values. Required markers match existing completion fields only. Use “Select playbook” and “Select phase” placeholders. Date warnings are advisory, accessible, mounted in the Date field, and do not block saving: future Taken dates supersede the weekend-forex warning. Keep light/dark themes and all existing API, validation, and save semantics.


## 2026-12-01 — D-052 Playbook Library table width refinement

The owner requested removal of the horizontal scrollbar in the Playbook Library. The identified source was the selected Playbook's Rule performance table: its wrapper used `overflow-x:auto` and the table required `min-width:590px`. Updated `frontend/src/styles.css` so the wrapper clips horizontal overflow, the table uses the available width with fixed layout and wrapping cells, and mobile spacing is compact. Updated the existing Playbooks CSS regression assertions in `frontend/src/PlaybooksPage.test.tsx`. This is presentation-only; all table rows, values, grouping, ordering, API/data/calculation behavior, and archive/save behavior remain unchanged. The explicit D-048 horizontal-scroll behavior is superseded by D-052. Focused/full frontend tests, lint, typecheck, build, and owner desktop/narrow light/dark visual review have NOT RUN for this refinement. GitHub Actions remains paused and was not triggered; continue only on `phase-09-v2`.


## 2026-12-01 — D-053 Journal table width refinement

The owner requested removal of the horizontal scrollbar in the Journal. The Journal trade table had a 1,320px minimum width in the D-049 override (and an earlier 1,080px base minimum), plus a horizontally scrollable wrapper. Updated `frontend/src/styles.css` with a full-width fixed-layout table, compact proportional columns, and wrapping cells; retained the existing below-600px trade cards. Updated the wrapper's accessible label and removed scroll-only keyboard semantics, and added a focused regression test confirming the twelve-column table remains present without a scrollable-group label. This is presentation-only; trade records, values, sorting, filters, calculations, issue details, drawer behavior, and API/save behavior are unchanged. D-053 supersedes the former Journal table overflow behavior. Focused/full frontend tests, lint, typecheck, build, and owner desktop/tablet/mobile light/dark visual review have NOT RUN. GitHub Actions remains paused and was not triggered; continue only on `phase-09-v2`.


## 2026-12-02 — D-054 Reports analytics and responsive corrections authored

Implemented the owner-corrected Reports structure on `phase-09-v2`. Reports now has Overview, Discipline, Timing, Risk, and Compare tabs, with the active tab stored in `?tab=` and arrow-key navigation for both tablists. The Overview retains all 36 original statistics, grouped into four expandable sections; the t-stat caveat is in its help popover. Discipline now contains plan-followed comparison, mistake-tag performance, adherence bands, and role-grouped Concept contribution. Timing contains sessions, weekdays, and all 24 entry-hour slots with a table limited to hours that have trades. Risk contains drawdown and risk/reward only. Compare retains its memoized dimension rows, filters zero-trade rows, supports sorting and a seven-column maximum Columns menu, and suffixes duplicate labels.

The shared Dashboard filter controls were extracted to `frontend/src/FilterBar.tsx` and are now used by Dashboard and Reports. Reports accepts optional `onFiltersChange`; without it, Reports shows read-only active-filter chips and a Change on Dashboard link. The default 30-trade threshold is shared through `frontend/src/reportThresholds.ts`; Dashboard still honors its existing Settings profile override. Reports displays the Early data banner and suppresses Sample columns/row labels until the threshold is met. After the threshold, flagged rows show a Low sample badge.

Equity-curve types remain limited to `trade_index`, `equity`, and `drawdown_pct`; the chart x-axis is Trade # and `EquitySeries` accepts a formatter. Drawdown history uses `percentText` for its latest value and y-axis labels. Current/max drawdown amounts and percentages are displayed as negative magnitudes without changing API values. No API fields, backend, schema, calculations, or stored data were changed. The obsolete Reports context sentence was removed. Reports tables use one `StatsTable` component, at most seven columns, and `data-label` on every data cell. The Reports fixed minimum table widths were removed and the approved overflow-prevention CSS was appended; equivalent classes use the existing `reports-*` names.

Changed frontend files: `ReportsPage.tsx`, `ReportsPage.test.tsx`, `DashboardPage.tsx`, `FilterBar.tsx`, `reportThresholds.ts`, `App.tsx`, and `styles.css`.

**Verification status: NOT RUN.** Owner-local focused/full frontend tests, lint, typecheck, production build, and browser checks at 360px, 768px, and 1280px across every Reports tab remain pending. The owner must check `document.documentElement.scrollWidth <= document.documentElement.clientWidth` and verify that `[...document.querySelectorAll(".edge-reports *")].filter(e => e.scrollWidth > e.clientWidth + 1)` returns an empty array. GitHub Actions remains paused and was not triggered.

 
## Settings-specific owner override — D-055 (2026-12-02)

The current Settings redesign uses six sections: Account & P/L, Thresholds, Instruments, Sessions, Mistake tags, and Data & backup. On desktop, show a sticky 190px section navigation beside the content. Below 900px, move navigation above the content as wrapping pills. Highlight the active section and expose it through `aria-current="location"`. Keep all current Settings fields and the existing GET/PUT contract. This override replaces the previous single-card Settings arrangement only; it does not authorize backend, schema, migration, calculation, or persistence changes. Automated and owner visual verification are pending.
