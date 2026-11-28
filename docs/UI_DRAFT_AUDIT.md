> **Latest UI reference update (2026-11-28):** The owner has replaced the prior `design/WebUI/` visual reference with `design/edge-ledger/` as the sole UI authority for the entire project. Use `docs/EDGE_LEDGER_UI_REFERENCE.md` and the Edge Ledger light/dark screenshots for all UI layout, labels, interactions, and visual review. This file is a historical audit of the older WebUI artifact, not an audit of Edge Ledger. Do not assume its prototype-specific findings automatically apply to Edge Ledger; verify any product-scope concern against the current workbook and production specifications. Its WebUI-specific layout conclusions are superseded. Edge Ledger's demo data, formulas, in-memory state, and image paste/drop implementation are likewise not production authority.

# UI Draft Audit — Edge Ledger

**Status:** Reviewed and visual direction approved by owner; production implementation remains pending.  
**Reviewed:** 2026-11-25  
**Repository location:** `design/WebUI/`  
**Files:** `index.html`, `app.js`, `style.css`  
**Related visual reference:** Owner-supplied screenshot showing the 15-minute evidence section and Entry/Exit evidence arranged side by side.

## 1. What was inspected

The repository contains a small, self-contained HTML/CSS/JavaScript prototype:
- `index.html`: application shell with navigation and main-content mount points.
- `app.js`: mock data, domain-like calculations, rendering, and delegated interactions.
- `style.css`: visual system, cards, tables, journal layout, responsive breakpoints, and light/dark themes.

The draft is titled **Edge Ledger** and has five navigation areas:
1. Dashboard
2. Journal
3. Reports
4. Playbooks
5. Settings

## 2. Visual direction worth preserving

- Compact desktop application layout with a persistent left navigation.
- Bottom navigation on narrower screens.
- Neutral light theme and graphite dark theme, with a restrained blue accent and green/red performance states.
- Compact KPI cards, grouped panels, tables, filters, and tabbed breakdowns.
- Journal split view: trade list at left and selected trade editor at right.
- Clear distinction between positive, negative, warning, and neutral states.
- Evidence/notes organized by Summary, Weekly/Daily, 4H/1H, M15, Entry, and Exit.
- In whole-page evidence mode, Entry and Exit are already placed in a two-column layout; the CSS stacks them on narrow screens.

The supplied evidence-layout screenshot reinforces this specific arrangement: M15 evidence and its note appear above the Entry and Exit sections, with Entry and Exit side by side. Preserve this arrangement at suitable desktop widths and stack it on narrow screens.

## 3. Existing prototype behavior

The prototype currently includes:
- Dashboard filters for playbook, phase, status, and date range.
- Summary cards, an equity/drawdown visualization, a calendar, adherence comparison, concept contribution, group breakdowns, and a target-test table.
- A trade list and trade editor with price, size, fees, MAE/MFE, tags, playbook, phase, and status fields.
- Concept checklist rendering based on the selected playbook.
- Evidence image paste/drop, notes, and TradingView URL fields.
- Playbook editing, concept role/input editing, and new playbook/rule controls.
- Settings controls for selected thresholds and R-only/Currency P/L mode.
- Light/dark theme switching.

These are prototype interactions only. They do not establish that the workbook-defined feature set is complete or correct.

## 4. Critical differences from the workbook

The source workbook remains authoritative. The following prototype behavior must not be carried into production unchanged.

### 4.1 Mock data and persistence
- `app.js` generates 38 deterministic synthetic trades at startup.
- Trade records, settings, playbooks, filters, notes, and pasted evidence exist only in JavaScript memory.
- Refreshing the page loses changes.
- There is no database, API, authentication, import, export, backup, or recovery layer.
- Synthetic trades must be removed from the production application; the initial state must not present fabricated records as user data.

### 4.2 Playbooks and concepts
- The workbook supplies 16 baseline concepts (C01–C16); the draft's `C` array contains 17. D-025 makes the application Concept library unbounded, so 16 is the baseline count, not a product limit.
- The draft adds `Entry timeframe` and `Risk per trade (%)` as concepts. These are not among the workbook's baseline concept definitions. Risk assumptions belong in Settings; an entry-timeframe concept must not be silently introduced as baseline data.
- The workbook's C16 is a spare Tag baseline slot; the draft does not preserve that slot. Preserve the exact 16 baseline identities and role mapping, while allowing owner-created additions beyond them.
- The draft pre-populates a second playbook, `Playbook 2 – Asia Sweep Fade`. The workbook pre-populates only the reversal setup; the other nine baseline playbook identities are blank. Do not present the invented second strategy as workbook data.
- The draft's PB01 selected-concept indices omit the CHoCH concept while including the two added concepts. Rebuild PB01 defaults from the exact workbook mapping, not from the prototype array.
- The workbook supplies ten baseline playbook identities (PB01–PB10), but D-025 removes the application limit. Preserve the ten baseline identities and blank/prefilled states while allowing unlimited additional playbooks.

### 4.3 Calculation mismatches
- The Settings UI allows switching to Currency P/L, but the calculation path still derives R from price movement and displays currency as R × assumed risk.
- Size, fees/slippage, and instrument multipliers are not used in the Currency P/L calculation.
- The equity curve and drawdown are calculated in R, not from starting balance and cumulative net currency P/L as in the workbook.
- The prototype's validity check is effectively limited to entry/stop/exit prices and stop direction. It does not enforce the complete workbook exclusion rules for date, symbol, direction, playbook, date-only values, and Currency-mode size.
- A playbook with no required rules is assigned adherence 1 in `adh()`; the workbook leaves adherence blank when required-rule count is zero. This needs exact parity treatment.
- The dashboard/report implementation is partial and does not yet reproduce all workbook KPIs, risk measures, behavior measures, daily/weekly controls, and filter exceptions.

### 4.4 Settings coverage
- The prototype omits editable instrument multiplier settings.
- Session hours and mistake tags are displayed as static lists rather than fully configurable workbook settings.
- It does not implement all workbook settings and their downstream effects.
- Its symbol selector mixes a small static list with additional hard-coded options; it is not driven by the Settings instrument list.

### 4.5 Evidence model
- The workbook defines evidence hyperlink fields for Weekly/Daily, 4H/1H, M15, Entry, and Exit.
- The prototype supports pasted/dropped images stored as in-memory data URLs, plus URL fields.
- Embedded image storage/paste is not established as a workbook requirement. Treat the evidence screenshot layout as a presentation reference, but do not silently make persistent image-upload storage a new product capability. The implementation should first preserve workbook evidence links; any additional attachment-storage behavior requires explicit scope approval.

## 5. Implementation guidance

1. Preserve the draft's visual direction and information architecture where they support the workbook.
2. Rebuild domain state and calculations from the workbook specification; do not port mock calculations as the source of truth.
3. Remove generated sample trades and the invented PB02 seed.
4. Preserve the 16 baseline concept identities and exact initial role mapping, but implement the Concept library as unbounded under D-025. Do not treat the draft's two extra concepts as baseline definitions.
5. Preserve the ten baseline playbook identities and the single prefilled PB01 reversal setup; keep PB02–PB10 initially blank, while allowing unlimited additional owner-created Playbooks under D-025.
6. Drive settings, lists, multipliers, and sessions from persisted Settings data.
7. Implement R-only and Currency P/L as separate, tested calculation paths.
8. Preserve the workbook's distinction between invalid/excluded rows and warning-only rows.
9. Reconcile each dashboard section with the formula audit, especially filter exceptions and order-sensitive equity/drawdown/streak calculations.
10. Keep Entry and Exit evidence side by side on desktop in the whole-page evidence view, stacking responsively on narrow screens.
11. Implement D-026 archive-only lifecycle: archived Concepts/Playbooks remain visible in historical references with an archived indicator but are hidden from new selections by default; never expose permanent deletion.
12. Keep the prototype in `design/WebUI/` as a reference until a production UI is implemented and verified. Do not treat it as production application code.

## 6. Verification performed

| Check | Result | Notes |
|---|---|---|
| Repository tree inspection | PASS | Confirmed the three files under `design/WebUI/`. |
| Source review | PASS | Read all three files. |
| JavaScript syntax check | PASS | `node --check design/WebUI/app.js` equivalent was run against the retrieved prototype file. |
| Browser rendering | NOT RUN | No browser-based runtime test was performed in this review. |
| Interaction testing | NOT RUN | Controls were reviewed statically; no end-to-end behavior test was run. |
| Workbook parity | FAIL / NOT IMPLEMENTED | The discrepancies above mean the draft is not a parity implementation. |

A passing JavaScript syntax check only confirms parse validity. It does not prove the prototype runs correctly in a browser, persists data, or matches the workbook.

## 7. Owner approval and production direction

**Owner decision (2026-11-25):** Approved the existing draft as the visual foundation, subject to the corrections and improvements recorded in this audit. This resolves the UI-direction portion of Q-002. It does not approve the prototype's code, calculations, sample data, in-memory persistence, or unapproved capabilities as production behavior.

The approved production direction is specified in `UI_PRODUCTION_SPECIFICATION.md`.

### Preserve
- Five primary areas: Dashboard, Journal, Reports, Playbooks, Settings.
- Compact desktop shell, persistent left navigation, and responsive narrow-screen navigation.
- Neutral light theme and graphite dark theme, restrained accent, and distinct positive/negative/warning/neutral states.
- KPI hierarchy, grouped analytical panels, tables, filters, and tabbed breakdowns.
- Journal split view with trade list and selected-trade editor.
- Evidence organization and the required M15-above-Entry/Exit arrangement; Entry and Exit side by side on desktop and stacked on narrow screens.

### Approved refinements
- Organize Dashboard into Performance, Risk, Execution & Discipline, and Market Behaviour groups. Sections should be collapsible to control density.
- Keep workbook-defined filters visible and make active filters/reset state clear. Preserve the workbook's intentional filter exceptions.
- Keep the selected trade editor efficient: group trade details, risk/results, playbook checklist, notes, and evidence; show field-level validation and whether an issue excludes the record or only omits a specific analysis.
- Separate Concept Library and Playbook Library management. Provide clear relationship editing rather than relying on an oversized undifferentiated checkbox grid.
- Organize Settings into General & Account Assumptions, P/L Calculation, Instrument Multipliers, Sessions, Analysis Thresholds, Mistake Tags, and Import/Export/Backup.
- Provide keyboard navigation, visible focus, accessible labels, sufficient contrast, and responsive behavior.
- Use a local/system font stack. No runtime dependency on Google Fonts or other external font/network services.

### Mandatory implementation corrections
- Remove synthetic demo trades and invented baseline entities. First launch must follow the approved clean-initial-journal decision and exact baseline configuration policy.
- Rebuild all calculations, validation, filtering, and domain state from the workbook specifications; frontend display logic must not become authoritative.
- Use React + TypeScript and the approved same-origin FastAPI backend. Persist authoritative records in SQLite; browser storage is limited to non-authoritative UI preferences.
- Keep financial calculation in Python using Decimal. Do not use JavaScript floating-point arithmetic for authoritative financial values.
- Implement both R-only and Currency P/L paths, full workbook validation, filter exceptions, and all dashboard metrics.
- Implement unbounded Concepts/Playbooks and D-026 archive-only lifecycle.
- Implement the approved evidence-link model. Pasted/dropped image persistence is not approved and must not be added without a separate scope decision.
- Treat all user-authored text as untrusted input; render safely and do not inject raw user content into HTML.
- The prototype remains preserved in `design/WebUI/` as a reference. Do not patch it into production.

### Approval boundary and verification
The owner approved the visual foundation and the listed refinements, not pixel-perfect final screens or production functionality. The production UI must be reviewed in a running build before visual sign-off is considered complete.

The original source review and syntax check remain the only completed prototype checks. Browser rendering and interaction testing were not performed. Workbook parity remains unimplemented. No production UI, backend, persistence, or automated test has been created by this approval.
