# Changelog

Notable user-facing changes to Izakami Journal are recorded here.

## Unreleased

### Added
- Initial Edge Ledger Dashboard composition: verdict/sample context, five KPI cards, expectancy and R analytics, recent Trades, monthly R calendar, Playbook analysis, tabbed breakdowns, and target tests, backed by the production Dashboard aggregate API.
- Recent Dashboard Trade selection opens the existing Journal Trade drawer.
- Trade API adherence output derived from the source-workbook Playbook rules: REQUIRED, ANY_OF, TAG, VETO, extra-concept count, and plan-followed status.
- D-033 archive-interval handling: archived Concepts are excluded from the adherence rule set for Trades created at or after their archive timestamp, while earlier Trades retain historical participation. Restoring a Concept reactivates the relationship under current-configuration recalculation.

### Verification
- Dashboard implementation and regression tests are authored on `phase-09-v2`; owner-run frontend checks and Dashboard visual acceptance are pending.
- Implementation and regression tests are authored on `phase-07`; owner-run Ruff and pytest verification is pending.
- GitHub Actions remains paused and was not triggered.


## 2026-11-28 — D-039 Dashboard design refinement

- Reaffirmed the exact Edge Ledger Dashboard composition and explicitly excluded the earlier hybrid eight-chart layout.
- Removed the unused hybrid chart matrix from the Dashboard while preserving detailed workbook-backed metrics and backend/API data.
- Applied Dashboard-scoped light/dark brand tokens, contrast, spacing, table/calendar density, tabular numerals, focus, and reduced-motion refinements.
- Added a regression assertion that prevents the rejected chart matrix from returning.

Verification and owner visual acceptance are pending; see docs/TEST_RESULTS.md and docs/ROADMAP.md.


## 2026-11-28 — Reports workspace (D-040)

- Moved the complete supplementary workbook-analysis and comparison detail out of Dashboard into Reports.
- Added Edge Ledger's Overview, Market behaviour, Risk, and Compare tab structure.
- Preserved existing API values, shared filters, workbook comparison populations, and caveats.
- Dashboard frontend tests are owner-reported passed and visual acceptance is explicit. The owner reports corrected Reports frontend tests passed and confirms visual acceptance; screenshots are not required as documentation evidence. Corrected-run lint/typecheck/build remain unconfirmed.


## 2026-11-28 — Journal Trade View rework

- Replaced the Journal card-list workspace with the Edge Ledger full-width Trade View, shared filters, API-backed KPI row, and compact Trade table.
- Added a contextual Trade detail drawer with Notes, Stats, and Playbook tabs, plus a separate centered Add/Edit modal.
- Added Whole page / By timeframe presentation for existing notes and persisted evidence links; no new evidence storage or fields were introduced.
- Preserved backend-owned analytics, Trade persistence, draft handling, diagnostics, validation, and archived-reference behavior.
- Verification and owner visual acceptance are pending.

## 2026-11-29 — Edge Ledger New/Edit Trade editor refinement

- Reorganized New Trade and Edit Trade into the Edge Ledger centered modal structure: ordered identity selector bar, 320px left-side result/prices/Playbook checklist, and right-side Evidence and notes workspace.
- Added role-grouped Required, Any of, Veto, and Tag Playbook checklist controls, with active outside-Playbook Concepts separately available and archived historical tags preserved under the existing rules.
- Matched the reference Save trade / Close header actions and modal sizing while retaining the production data model and existing evidence-link fields.
- Kept calculations backend-owned; new or changed results are shown after persistence rather than approximated in the browser.
- Added/updated regression coverage. Local tests, lint, typecheck, build, and editor visual acceptance are pending.


## 2026-11-29 — Playbooks Concept definitions and hybrid editor (D-043)

- Added persisted Concept input types (Checkbox, Number, Dropdown), Required to save, and ordered Dropdown options.
- Added typed Number/Dropdown values to Trade persistence and Trade-entry controls while retaining existing checkbox presence compatibility.
- Added centered Concept Definition and Playbook editor modals while retaining searchable Concept and Playbook library lists.
- Added a New Rule/Concept picker and Required-to-save column to selected-Playbook Rules.
- Added migration, API, Trade, and frontend regression coverage. Verification and owner visual acceptance are pending; GitHub Actions remains paused.


## 2026-12-02 — Settings section navigation (D-055)

- Reorganized the existing Settings controls into Account & P/L, Thresholds, Instruments, Sessions, Mistake tags, and Data & backup sections.
- Added sticky desktop section navigation and wrapping navigation pills below 900px, with an accessible active-section state.
- Preserved existing Settings fields, GET/PUT routes, payload shape, save behavior, and reserved None tag behavior.
- No backend, schema, migration, API, or calculation changes.
- Automated verification and owner light/dark visual acceptance remain pending.
