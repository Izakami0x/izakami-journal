# AI Context — Mandatory Project Operating Brief

**Status:** Baseline context, version 1.1  
**Last verified against source:** 2026-11-25  
**Primary source:** `Trading_Playbook_Case_Study_Main.xlsx` supplied by the project owner  
**Repository:** `Izakami0x/izakami-journal`

Current handoff: work only on phase-09-v2. D-048 Playbook Library split list/detail redesign, D-049–D-051 Journal refinements, D-052 Playbook Library table-width refinement, D-053 Journal table-width refinement, D-054 Reports analytics/responsive corrections, and D-055 Settings section navigation are owner-accepted. D-055 owner-local Windows 10 / PowerShell 5.1 verification passed: focused Settings tests 5/5; full frontend tests, lint, typecheck, and production build all exited 0. The owner confirmed D-055 visual acceptance at 360px, 768px, and 1280px in both light and dark themes, including responsive navigation, active-section updates, accessible fields, working Save settings, and no overlap or horizontal scrollbar. The transcript does not include full-suite test totals, exact tested HEAD SHA, or Node/npm versions. These are owner-run local results, not CI. Preserve D-047's presentation-only scope and D-044 relationship semantics. D-055 acceptance covers only the first section-navigation slice; draft/dirty state, field validation, sticky save bar, and navigation guards remain out of scope pending separate authorization. GitHub Actions remains paused.

This document is the persistent handoff contract for every AI assistant, agent, or developer working on Izakami Journal. Read it before planning, coding, reviewing, or changing project documentation. If a future instruction conflicts with this document, identify the conflict explicitly and ask for clarification when it changes approved scope. Never silently reinterpret the product.

## 1. Product identity and goal

Izakami Journal is a web application that reproduces and operationalizes the trading-playbook case-study and journal workflow defined by the supplied Excel workbook. Its purpose is to record setups/trades consistently and evaluate whether a specific combination of concepts (a playbook) demonstrates an edge.

The requested delivery is the complete intended product, built and verified as a production-quality application—not a throwaway MVP. “Production-quality” means maintainable architecture, reliable calculations, clear validation, robust persistence, accessible and responsive UI, security appropriate to the selected deployment model, and repeatable tests. It does **not** authorize adding product capabilities absent from the workbook.

## 2. Authority hierarchy

Use this order when deciding what is true:

1. **Explicit, current project-owner instructions** for newly approved decisions.
2. **The source workbook** for existing product behavior, labels, fields, calculations, assumptions, and workflow.
3. **This documentation set**, which transcribes and organizes the workbook and records approved decisions.
4. **Implementation and tests**, which must conform to the above.
5. General industry practice or AI inference, which may inform implementation quality but must never silently change product behavior.

When workbook behavior is ambiguous, inconsistent, incomplete, or technically awkward:
- Record the exact ambiguity in `DECISIONS.md`.
- Preserve the observable workbook behavior where it can be established.
- Do not “fix” a formula or business rule without owner approval.
- Separate a proposed improvement from the current specification.
- Add a regression test for every clarified behavior.

## 3. Scope lock

The workbook contains five sheets: Guide, Dashboard, Playbooks, Trade Log, and Settings. The app's initial scope is the behavior represented by those sheets and their formulas, validations, lists, and explanatory text.

Do not introduce unrequested capabilities such as broker connections, order execution, market-data feeds, AI trade analysis, social/community functions, subscriptions, multi-user collaboration, automated strategy discovery, or notifications. These are non-goals unless the owner explicitly approves a scope change.

Do not infer features from the word “web app.” Web delivery is the target form; the workbook remains the product definition.

## 4. Source workbook facts

### Workbook structure
- `Guide`: 40 rows × 3 columns.
- `Dashboard`: 179 rows × 13 columns.
- `Playbooks`: 18 rows × 34 columns.
- `Trade Log`: 1,005 rows × 82 columns.
- `Settings`: 66 rows × 4 columns.
- Trade log capacity in the workbook: 1,000 data rows (rows 6–1005).
- The workbook includes sample/partial starter trade rows. Do not treat those rows as reliable evidence of expected production statistics without checking the workbook's validity rules.

### Workflow
Settings → Playbooks → Trade Log → Dashboard. The user configures analysis assumptions and lists, defines playbooks from concepts, records each closed trade/setup and the concepts present at entry, then evaluates the results.

### Trade log inputs
The user-entered area is columns B–AL. Core fields include date, entry time, symbol, direction, playbook, phase, status, entry price, initial stop, exit price, size, fees/slippage, MAE/MFE prices, mistake tag, chart/evidence links, notes, and concept checkboxes. Calculated columns AM–CD are derived; the user must not overwrite derived values.

### Playbook concepts and roles
The source workbook supplies 16 baseline Concepts (C01–C16), but D-025 explicitly removes any fixed application limit: users may add Concepts without a product-level maximum. The following Role assignments are the workbook's baseline configuration for PB01, not global Concept properties:
- Required: each selected required concept must be present.
- Any of: at least one selected member of the group must be present; the group counts as one required rule.
- Tag: descriptive; no adherence penalty, still analysed.
- Veto: if present, the plan is not followed and a dashboard alert is raised.

D-044 makes Role and Required-to-save settings specific to each Playbook–Concept relationship. The PB01 baseline Role assignments are copied to PB01 during seeding/migration; new Playbooks begin with their own independent rules. The only populated baseline Playbook is PB01, `Playbook 1 - Reversal Setup`: W/D structure bias → 4H/1H PD array (FVG or intermediate swing/level) → M15 liquidity sweep at/near the array → M5–M2 2022 Model entry. Its checked Concept flags are C01–C09 and C11–C15; C10 and C16 are unchecked. The written rules nevertheless say a valid setup needs an m15 CHoCH (C10). Preserve this source inconsistency rather than silently reconciling it. This is a starting configuration, not permission to hard-code the strategy into the application. The source workbook reserves IDs PB01–PB10, but only PB01 has a populated definition. PB02–PB10 have blank names, theses, instruments/timeframes, concept flags, and authored rules; do not seed them as Playbook records. D-025 explicitly removes any fixed application limit: user-created Playbooks receive UUIDs.

### Status semantics
Status values are Taken and Missed. A blank status is treated as Taken by the workbook. All valid setups count toward playbook edge, including missed setups. Status filtering and Taken-vs-Missed analysis are execution analyses and must not accidentally redefine the overall playbook sample.

### Settings defaults and lists
- Starting balance: 10,000.
- P/L mode: R only.
- Assumed risk per trade in R-only mode: 200.
- Minimum trades per playbook verdict: 30.
- Minimum trades for breakdown reliability: 10.
- Maximum trades/day: 5.
- Maximum trades/week: 20.
- Plan-followed adherence threshold: 1.
- Rule-adherence target: 0.7.
- Losing-streak alert: 3.
- Session/killzone hour placeholders: Asia 0, London 7, New York 13, After-hours 21, interpreted in the user's logged time zone.
- Mistake tags: None; FOMO/chased; Revenge trade; Moved stop; Exited early; Held loser too long; Oversized; Hesitated/late entry; Other rule break.
- Contract multipliers supplied: EURUSD 100000, GBPUSD 100000, XAUUSD 100, NQ 20, ES 50, BTCUSD 1, AAPL 1. These matter only in Currency P/L mode and must be treated as user-editable assumptions, not universal broker truth.

## 5. Calculation and analytics invariants

- Initial stop defines 1R; it is not a subsequently moved stop.
- R-multiple is direction-aware for Long and Short.
- R-only mode scales currency P/L as R × assumed risk/trade; size, fees, and multipliers are ignored.
- Currency P/L mode uses price movement × size × value/point − fees/slippage.
- In Currency mode, net P/L is converted to R using the initial risk basis.
- Win rate = winners / counted trades; breakeven is not a win.
- Profit factor = gross profit / absolute gross loss.
- Expectancy = win% × average win − loss% × average loss; average R represents expectancy in R.
- Equity = starting balance + cumulative net P/L in trade-log order.
- Drawdown is measured from running peak equity; recovery factor = net profit / maximum drawdown.
- MAE and MFE are measured in R. Capture percentage is a winner's realized R divided by its MFE.
- Target test uses P(MFE ≥ target) × target − (1 − P) × 1R; it is an optimistic upper bound because it assumes target is reached before stop.
- Rule adherence = required rules met / required rules; an Any-of group counts as one rule.
- Plan followed iff adherence meets configured threshold, no veto is present, and no mistake tag is present.
- Streaks follow log order; breakeven resets a streak.
- Day win rate = positive-net-P/L days / days traded.
- t-stat of average R = mean(R) / (sample standard deviation(R) / sqrt(n)). Preserve the workbook's exact display behavior: Dashboard J15 returns 0 when fewer than two included trades or sample standard deviation is zero; Playbooks AG is blank below three trades or when sample variance is zero. Do not normalize these differences silently.
- Present absolute t-stat ≥ 2 as a rule-of-thumb indicator, not proof that an edge is genuine or statistically established. Retain the workbook's roughly 30+ trade guidance as sample-size context, not a guarantee. Avoid phrases such as “statistically distinguishable from luck” unless separately qualified.
- Concept contribution compares average R with vs. without each concept and is observational, not proof of causation.

See `CALCULATIONS_AND_FORMULAS.md`, `WORKBOOK_FORMULA_AUDIT.md`, `WORKBOOK_DASHBOARD_AUDIT.md`, and `CALCULATION_REFERENCE_VECTORS.md` for formula detail and independent expected-value fixtures. The vector document is a specification only until its cases are executed against the production engine. Owner-approved t-stat handling is recorded in D-018. The approved decimal/date/time policy is D-020; see `DECIMAL_DATE_TIME_POLICY.md`.

## 6. Approved Decimal and date/time policy (D-020)

The owner approved the complete policy in `DECIMAL_DATE_TIME_POLICY.md` on 2026-11-25. It is binding for implementation:
- Parse numeric input from decimal strings into Python `Decimal`; preserve exact entered numeric value without truncation or storage-scale rounding. Use lossless canonical decimal persistence, never binary floating-point for financial values.
- Keep all intermediate financial calculations unrounded. Apply `ROUND_HALF_UP` only for display: prices/excursions 2–5 decimals; size 2–4; fees 2; monetary P/L/risk 2; R 2. Do not mutate stored values during formatting. Equity/peak/drawdown amounts display to 2 decimals; drawdown percentages display to 1 decimal in the Trade Log and Dashboard. The equity chart alone uses whole-number display; the drawdown chart axis alone uses whole-percent display. See `DECIMAL_DATE_TIME_POLICY.md` and `WORKBOOK_DASHBOARD_AUDIT.md`.
- Reject negative fees/slippage; zero is valid. Currency P/L requires size > 0; R-only does not require size and ignores size/fees/multiplier.
- Store trade date as a date-only ISO calendar value, strictly later than 2000-01-01. Keep entry time separate as local wall-clock time at minute UI precision. Do not convert either through UTC; session classification uses the recorded local hour.
- API decimal values are JSON strings; date and time are separate inputs; reject a date string containing a time component.
- Implement the boundary and round-trip regression tests listed in `DECIMAL_DATE_TIME_POLICY.md` before claiming policy compliance.

## 7. Data quality behavior

### Excluded from statistics
- Missing date, symbol, direction, or playbook.
- Incomplete entry, initial stop, or exit.
- Stop equal to entry or on the wrong side for the direction.
- Unknown playbook.
- Date containing a time component where date-only is required.
- Missing size in Currency P/L mode.

### Flagged but counted
- Inconsistent MAE/MFE.
- Missing phase.
- Missing entry time (excluded from time-of-day analysis).
- Symbol absent from Settings (Currency mode multiplier defaults to 1).
- Playbook with no required rules.
- Missing screenshot/evidence links.

These categories must remain distinct: “invalid/excluded” is not interchangeable with “warning/flagged but counted.”

## 8. Dashboard behavior

Dashboard filters include playbook, date range, phase, and status. Some tables intentionally ignore selected filters. Preserve each section's exact filter semantics as documented in the workbook and mapped in `WORKBOOK_MAPPING.md`; do not apply a global filter indiscriminately.

Dashboard areas include core profitability/edge; risk/reward; execution/behavior; setup, phase, status, and instrument breakdowns; and time/session analysis. Target tests, playbook comparisons, Taken vs Missed, concept contribution, adherence bands, mistake cost, time/day/session summaries, streaks, and equity/drawdown measures are all in scope because they are represented in the source workbook.

## 9. Owner-designated production UI reference

The owner-designated visual, layout, and interaction reference for page composition is `design/edge-ledger/`, including Dashboard, Journal, Reports, Playbooks, and Settings. Follow `docs/EDGE_LEDGER_UI_REFERENCE.md` for authoritative page compositions, labels, interaction patterns, visual tokens, screenshots, and responsive behavior. The owner-supplied `design/references/toolbar/` is the explicit override for the shared navigation shell only; it supersedes the Edge Ledger persistent left rail and the historical responsive bottom navigation.

- `design/edge-ledger/` supersedes `design/WebUI/` and every earlier screenshot-based or screen-specific UI direction. Do not use the old WebUI prototype as a production UI reference.
- The Edge Ledger prototype is a visual/interaction reference only. Its synthetic data, mock calculations, invented entities, in-memory persistence, and prototype-only behavior are not production authority.
- The source workbook, product specification, backend APIs, validation rules, and persisted data model remain authoritative for business behavior.
- Preserve existing production workflows and API-backed data behavior while implementing the reference. Frontend code presents API data; it must not invent calculations, records, or fallback business rules.
- Implement in staged slices. The shared shell must be owner-verified and explicitly accepted before Dashboard-specific content work proceeds. Do not move to another page/slice until the current slice's required tests and owner visual review are complete.
- Review both light and dark themes and narrow layouts against the supplied Edge Ledger references. Keep keyboard focus and reduced-motion behavior intact.
- For the shared shell, use `design/references/toolbar/toolbar.html`, `toolbar.css`, and `toolbar.js` as the owner's exact toolbar reference, adapted to React/TypeScript rather than copied as a vanilla-JS runtime. The toolbar is center-left, floating above page content, auto-reveals when the pointer approaches the left-edge zone, and hides after the pointer leaves. Only its own translucent surface receives backdrop blur; do not blur, dim, or cover the whole screen. Its top filled plus action opens the existing production Add Trade modal. Keep Dashboard, Journal, Reports, Playbooks, and Settings icons in the supplied order. Active state is icon highlight only; section labels are hover/focus tooltips, never persistent active labels. Use the existing repository light/dark semantic tokens, preserve the skip link and page-focus behavior, and keep the toolbar usable with keyboard and touch. Do not reserve a 200px sidebar or add bottom navigation.

The Edge Ledger draft's paste/drop image storage is not a workbook requirement. Preserve the workbook evidence-link fields; do not introduce persistent image-upload storage without explicit owner approval.

### Phase 09 Dashboard and Reports content placement

The owner clarified that the goal is to place existing production information in the same Dashboard/Reports areas and hierarchy used by Edge Ledger, not independently reduce or delete analytics. Follow `docs/PHASE_09_CONTENT_PLACEMENT_AUDIT.md` when implementing these screens. Preserve workbook-backed information, metric units, null/zero behavior, and each documented filter population. Dashboard keeps the Edge Ledger overview, activity, Playbook analysis, compact breakdowns, and target tests; detailed statistics and risk/market comparisons move into the corresponding Reports tabs. The audit identifies production API gaps (overall verdict, total Net R, cumulative-R series, all-range daily-R series, and filtered recent-trade feed). Do not invent these values, derive financial analytics in React, or substitute equity for cumulative R. Any required API extension must be separately scoped and implemented in the backend.

This content-placement direction does not supersede the Edge Ledger visual reference or the source workbook. The shared-shell gate has since been cleared by the owner's corrected frontend test report and explicit visual acceptance. Dashboard UI is authored; its own focused/full frontend rerun and visual acceptance remain pending. Do not begin Reports until Dashboard visual acceptance.

### Dashboard design clarification — D-039 (2026-11-28)

The owner reconfirmed that the Dashboard must preserve the exact Edge Ledger composition and apply only non-conflicting principles and palette tokens from docs/PHASE_09_DESIGN_DIRECTION.md. **Do not implement the hybrid eight-chart layout on the Dashboard**; this supersedes the earlier hybrid Dashboard preference and chart matrix assessment. The Dashboard remains the five-KPI row, expectancy/cumulative-R/daily-R row, recent Trades plus monthly calendar, Playbook analysis, breakdown tabs, and target test. Do not add the hybrid charts as a collapsed Dashboard subsection.

Apply the design principles without changing layout: remove filler/redundant decoration, use consistent tokens and icons, deliberate spacing, specific headings, accessible contrast/focus, controlled wrapping/alignment, tabular numerals, truthful loading/empty/error states, selective italics/monospace, and useful reduced-motion-aware feedback. Use Stone Grey for neutral borders, Deep Indigo for light-theme primary text, Vermillion only as a restrained brand highlight, Black Basalt for the dark canvas, Bone for dark-theme primary text, and Glacier Blue for dark-theme highlight/focus. Preserve distinct positive green, negative red, warning amber, and Edge Ledger interactive accent semantics.

The collapsed supplementary Dashboard section may retain existing detailed workbook-backed metrics until their Reports destinations are implemented, but it must not host the rejected chart matrix. Do not delete or alter backend/API metrics, formulas, filters, calculations, or persisted data to implement this visual decision. This is Dashboard-only; Reports remains blocked until Dashboard automated checks and owner visual acceptance are complete.

## 10. Privacy, local storage, and manual portability

The owner has explicitly approved a main-computer-only application:
- The application runs on the owner's main computer and is accessed through a browser on that same computer.
- The local service must bind to loopback only. Do not expose the app to the home LAN or public internet.
- Journal data is stored locally; no hosted account, hosted database, automatic cloud sync, telemetry, or third-party analytics by default.
- Provide manual, owner-initiated export and import through a portable file. This lets the owner transfer or restore data on another device without enabling remote access or automatic synchronization.
- Each device has an independent local copy. Data changes on one device appear on another only after a deliberate export/import operation.
- Both import modes are approved and required:
  1. **Full restore:** replace the destination journal with the imported backup only after a clear preview and explicit confirmation. Protect the pre-import destination state, preferably with an automatic safety backup.
  2. **Merge:** add imported records to the destination without blindly duplicating records. Validate before writing; detect duplicate and conflicting records; do not silently overwrite local edits.
- Both modes must validate integrity and schema version, run transactionally, report what happened, and leave the destination unchanged if validation or import fails.
- **Approved merge identity:** every journal record has a stable UUID. Preserve the UUID in every export/import; use it as the primary identity, not mutable trade fields.
- **Approved duplicate behavior (D-021):** use `IMPORT_EXPORT_CANONICALIZATION.md` as the authoritative field-level equality specification. Compare all persisted user-authored trade fields and stable references; normalize Decimal/date/time/optional values/text/status as specified; compare concept selections by stable ID; exclude derived and regenerated fields. Same UUID plus canonical-equivalent content is skipped.
- **Approved conflict behavior:** same UUID with different content requires asking the owner which version to keep. Never silently overwrite either version. The owner also approved cancelling the entire merge if any conflict remains unresolved; no partial writes are allowed.
- **Approved deletion behavior:** during merge, a record missing from the import file is retained on the destination. Absence is not a delete command; do not propagate deletions or infer tombstones. Records with different UUIDs remain distinct even if their trade details appear similar.
- **Important distinction:** full restore is still an explicit replacement of the destination after preview/confirmation and safety protection. The merge keep-deletion rule does not prevent a confirmed full restore from replacing destination-only records.
- Exact trade-record content equivalence and duplicate-UUID-in-file behavior are approved in `IMPORT_EXPORT_CANONICALIZATION.md` (D-021). Equivalent repeated UUIDs within one file collapse to one staged record and are reported; differing content for a repeated UUID rejects the entire import before writes. Same-UUID local/import conflicts require field-level owner resolution; unresolved conflicts cancel the entire merge. Configuration merge semantics, detailed conflict comparison UI, and safety-backup/recovery mechanics remain to be designed.
- Do not claim local storage is automatically encrypted or immune to malware or other operating-system users.

The database (SQLite), stack, local data-protection baseline, and unencrypted `.izj` backup direction are approved by D-013–D-017 and D-023. No password or encryption is used for backup files; an integrity checksum detects accidental corruption but does not authenticate or conceal contents. Anyone with a backup can read it. Schema migration and implementation/testing remain pending; configuration Merge semantics and schema rules are approved by D-022/D-025; backup/recovery design is approved by D-024; supported OS targets are approved by D-028: Windows 10 (primary), Windows 11 and Arch Linux (secondary); portable no-installer distribution is approved by D-029; D-030 settles Arch Linux `.tar.gz`, Windows 11/10 `.zip`, bundled platform-specific Python runtimes, and manual owner-initiated folder updates. Packaging implementation, safe migrations, and platform tests remain pending. Trade-record canonicalization Q-012 is resolved by D-021; implementation and regression tests remain pending. Manual portability and both import modes (full restore and merge) are approved; their implementation is not yet built.

## 11. Engineering rules

- Follow the owner-approved stack in `ARCHITECTURE.md` and decisions D-013 through D-017. Do not change the stack or security direction without an explicit owner-approved change. Supported OS targets are Windows 10 (primary), Windows 11 and Arch Linux (secondary) under D-028; portable no-installer distribution is approved by D-029; release archives, bundled platform-specific Python runtimes, and manual owner-initiated updates are specified by D-030. Implement and test these requirements before making release claims.
- Keep business calculations in a deterministic, independently testable domain layer, separate from UI rendering and persistence.
- Follow approved D-020 and `DECIMAL_DATE_TIME_POLICY.md`: parse/persist financial values losslessly as Decimal-derived canonical values; use no binary floating point for financial calculations or API decimal inputs; do not round intermediate calculations; apply `ROUND_HALF_UP` only for display at the approved field precision. Reject negative fees; require positive size only in Currency mode. Keep trade date date-only and entry time as separate local wall-clock time, with no UTC conversion.
- Keep all defaults and editable assumptions traceable to Settings.
- Never overwrite the original source workbook.
- Do not claim tests passed unless they were run and results recorded.
- Avoid unrelated dependencies and unnecessary services.
- Do not store secrets in the repository.
- Keep commits focused and messages descriptive.

## 12. Documentation is part of delivery

For every meaningful change:
1. Update the relevant specification or architecture document.
2. Update `ROADMAP.md` with the actual phase status.
3. Append a dated entry to `PROGRESS.md` describing what changed and evidence.
4. Update `TEST_RESULTS.md` with test commands, outcomes, and known gaps when tests are run.
5. Update `CHANGELOG.md` when user-visible behavior or shipped capabilities change.
6. Record material decisions in `DECISIONS.md`.

Do not let docs drift behind code.

## 13. Required working loop for AI agents

At the start of each session:
1. Read this file.
2. Read current `PROGRESS.md`, `ROADMAP.md`, and `DECISIONS.md`.
3. Inspect the current repository state before assuming prior work remains unchanged.
4. Identify the current phase and its acceptance criteria.
5. Work only on the next justified task.

Before each change:
- State the goal and affected files.
- Identify source-of-truth requirements being implemented.
- Identify risks and tests.

After each change:
- Run appropriate tests or state why they could not be run.
- Review the diff.
- Update progress and test evidence.
- Report exactly what changed and what remains.

Never restart from scratch, change the stack, redesign approved UI, or expand scope without first checking current docs and obtaining owner approval.

## 14. Current project state at baseline

- Repository access confirmed on 2026-11-25; default branch is `main`.
- Initial documentation foundation and first-pass workbook formula audit are committed.
- The owner UI draft in `design/WebUI/` has now been inspected; see `UI_DRAFT_AUDIT.md`.
- The prototype's JavaScript passes a Node syntax check. This is not a browser or application test.
- No production application, database, API, test harness, or deployment configuration has been implemented. Architecture stack and core data-protection decisions are now approved; implementation has not yet started.
- Approved stack: React + TypeScript + Vite; Python + FastAPI; SQLite; SQLAlchemy 2 + Alembic; Python Decimal domain calculations; pytest, Vitest/Testing Library, and Playwright.
- Approved local security direction: OS full-disk/device encryption for the local database; SQLite is not encrypted by default. Manual `.izj` backups are unencrypted and require no password (D-023). They will carry an integrity checksum to detect accidental corruption, not to authenticate the file or prevent deliberate tampering. Anyone with a backup can read its contents. The exact container/checksum/recovery mechanics are approved in `BACKUP_CONTAINER_AND_RECOVERY.md` (D-024): single JSON `.izj`, canonical SHA-256 integrity, strict validation, verified SQLite safety copy, transactional Full Restore, retention and explicit recovery. Approval is not evidence of implementation or test completion.
- Approved import behavior: UUID identity; D-021 canonical trade-field comparison and duplicate-UUID-in-file policy; ask on same-UUID local/import content conflict; cancel the entire merge if any conflict remains unresolved; retain destination-only records; full restore replaces only after preview/confirmation and a verified safety backup.
- Approved initial state is a clean, empty journal. Do not automatically migrate workbook sample/partial rows.
- Supported OS targets are approved by D-028: Windows 10 (primary), Windows 11 and Arch Linux (secondary). D-029 approves portable extracted-folder distribution without an installer or desktop wrapper. D-030 specifies Arch Linux `.tar.gz`, Windows 11/10 `.zip`, bundled platform-specific Python runtimes and dependencies, and manual owner-initiated folder updates. Keep user data outside the application folder; do not add automatic update checks, background downloads, telemetry, or non-loopback access. Implementation and platform tests remain pending.
- Dashboard formula/filter mapping, exposed validation-list inventory, conditional-formatting inventory, and chart inventory are documented in `WORKBOOK_DASHBOARD_AUDIT.md`. The t-stat display/wording discrepancy is resolved by D-018. Q-010 is resolved by D-019: preserve Dashboard G23/J23 formulas and use neutral labels “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”; never imply event order from MAE/MFE. Q-011 is resolved by D-020: the owner approved the complete Decimal, display-rounding, fee/size, and date/time policy in `DECIMAL_DATE_TIME_POLICY.md`. Q-007 is resolved by the approved separate date-only/local wall-clock policy; Q-008 is resolved for calculation precision and display formats by D-020 and the completed equity/drawdown source audit; the identified owner formula/wording dispositions are complete (D-018 through D-020), and the signed-versus-absolute t-stat source formulas were verified on 2026-11-25. Independent calculation reference vectors are documented in `CALCULATION_REFERENCE_VECTORS.md`; their literal arithmetic has received a separate QA review, but production calculation parity tests have not been executed. Owner dispositions for the identified formula quirks are complete (D-018 through D-020); static workbook formula scanning is documented. Production calculation parity remains pending for Phase 07. The two source-workbook `_xlfn` formula compatibility checks passed in LibreOffice Calc 25.2.3.2; Microsoft Excel 365 was not tested. Phase 00–02 exit criteria are closed; implementation of approved architecture and security requirements remains future work.
- No production feature is complete at this stage.

## 15. Definition of done

The project is not done until every workbook-defined workflow and metric is implemented or explicitly dispositioned with owner approval; validation and edge cases match the specification; dashboard filters and exceptions are verified against reference calculations; the UI is responsive/accessibile and faithful to the approved draft; persistence, backup/recovery, security, and deployment are tested; automated tests cover domain calculations, validation, persistence, and UI-critical flows; a repeatable production build/deployment procedure exists; and docs/roadmap/test results reflect the actual release.


## Configuration Merge approval status (D-022)

The owner approved Q-013 as D-022 and Q-015 as D-025. `IMPORT_EXPORT_CONFIGURATION_MERGE.md` and `CONFIGURATION_SCHEMA_DECISIONS.md` are authoritative. D-025 resolves symbol normalization (NFC + trim outer whitespace + uppercase key; preserve internal characters/suffixes), editable/invariant attributes, session stable IDs, and mistake-tag normalization. Concepts and Playbooks have no fixed product-level maximum; C01–C16 and PB01–PB10 are baseline IDs, and new entities use immutable UUIDs. Support additional entities through UI, database, references, analytics, and import/export. D-021 governs trade-record canonicalization; D-022/D-025 govern configuration reconciliation. Do not silently overwrite differing values or propagate deletions.


## Backup container and recovery approval status (D-024)

The owner approved all 11 Q-014 recommendations as written. `BACKUP_CONTAINER_AND_RECOVERY.md` is the normative specification. Implement the single UTF-8 JSON `.izj` container, canonical SHA-256 checksum, format/schema version handling, strict staged validation, verified SQLite online safety copy, transactional Full Restore, retention of 10 latest verified automatic pre-restore copies, explicit recovery without silent database initialization, initial 100 MiB/depth-64 limits, and unencrypted-file warnings. Do not claim implementation or test compliance until evidenced. Supported OS targets are approved by D-028: Windows 10 (primary), Windows 11 and Arch Linux (secondary). D-029 approves portable no-installer distribution. D-030 specifies Arch Linux `.tar.gz`, Windows 11/10 `.zip`, bundled platform-specific Python runtimes/dependencies, and manual owner-initiated folder updates; implementation and platform tests remain pending.


## Unbounded Concepts and Playbooks — D-025

The workbook defines 16 baseline Concepts (C01–C16), reserves Playbook IDs PB01–PB10, and fully populates only PB01. PB02–PB10 are blank placeholders, not defined Playbook records. These baseline IDs are not application limits. The owner explicitly approved no fixed product-level maximum for either collection. Preserve baseline IDs where present; assign immutable UUIDs to newly created entities. Do not hard-code 16/10 in database constraints, validation, UI controls, selection lists, analytics, dashboard tables, or import/export. New concepts must be selectable in trades and playbooks; new playbooks must be selectable in trades. Dynamic performance and concept-contribution outputs must include all relevant entities. General resource/file-size safeguards are technical protections, not product caps. Phase ownership is explicit: Phase 05 verifies the catalog and reference API foundation; Trade creation/selection UI is Phase 06; production calculations are Phase 07; Dashboard/analytics rendering is Phase 08; backup/import/export and Merge are implemented and verified under their dedicated recovery/portability work. Do not claim end-to-end D-025 completion while these dependent surfaces are absent. See `UNBOUNDED_CATALOG_AUDIT.md` for the current evidence-based implementation audit.


## Physical data model and remaining lifecycle decision

The physical SQLite schema specification is documented in `DATABASE_SCHEMA.md`. It models Settings, four stable Sessions, additive Mistake Tags, normalized instrument multipliers, unbounded Concepts and Playbooks, Playbook–Concept relationships, UUID Trades with explicit sequence order, dynamic trade–concept presence, and five evidence-link types. Financial values are canonical Decimal strings in SQLite TEXT; never use floats for financial values. The workbook's C01–C16 and PB01–PB10 are baseline identities, not caps. Current Settings and current Concept/Playbook configuration apply when recalculating historical records, matching the workbook's formula model; no per-trade configuration snapshots are introduced.

D-026 resolves Q-016: Concepts and Playbooks use archive-only removal, never permanent deletion in the initial product. Archived entities retain stable IDs, historical trade/playbook relationships, and analytics; they are hidden from new selections by default and shown with an archived indicator in historical views. An archived Concept remains part of calculations for existing Playbooks until the user explicitly edits that relationship. Portable no-installer distribution is approved by D-029; D-030 specifies platform archive formats, bundled runtimes, and manual folder updates. The UI visual foundation is approved by D-027, with final running-build review still required. The repository currently has no production app source or database migrations.


## 15. Owner-approved UI direction (2026-11-25)

The owner approved the Edge Ledger prototype in `design/WebUI/` as the visual and information-architecture foundation, subject to the corrections and refinements in `UI_DRAFT_AUDIT.md` and the normative `UI_PRODUCTION_SPECIFICATION.md`.

Preserve the five primary areas (Dashboard, Journal, Reports, Playbooks, Settings), compact desktop shell, light/dark themes, journal split view, KPI hierarchy, and evidence arrangement (M15 above Entry/Exit; Entry and Exit side by side on desktop and stacked on narrow screens).

Implement the approved refinements: collapsible Dashboard groups (Performance, Risk, Execution & Discipline, Market Behaviour); clear active-filter/reset affordances; grouped Journal editor and field-level validation; distinct Concept Library and Playbook Library management; categorized Settings; keyboard accessibility and visible focus; and a local/system font stack without external font/network dependencies.

This approval does NOT authorize porting the prototype's synthetic trades, invented Playbook seed, extra concept definitions, incomplete calculations, in-memory-only state, pasted-image persistence, unsafe HTML insertion, or external font loading. The prototype remains a read-only visual reference. Production uses the approved React + TypeScript frontend and FastAPI/SQLite architecture; Python Decimal calculations and backend validation remain authoritative.

The owner approved the visual foundation, not final pixel-level screens. Review the running production UI before final visual sign-off. Do not claim browser, interaction, calculation-parity, or production tests have passed unless they have actually been run.


## 16. Approved operating-system targets (D-028)

- Windows 10 is the primary development and release target. Windows 11 and Arch Linux are secondary targets.
- Windows 11 is the supported Windows baseline.
- Windows 10 compatibility is explicitly included for the owner's secondary computer. Clearly disclose that Windows 10 reached end of support on 2025-10-14; compatibility is not a security endorsement and does not restore standard Microsoft security updates.
- Keep all platform builds local-only and loopback-bound. Do not add LAN access, hosted accounts, cloud sync, telemetry, or external runtime dependencies.
- D-030 settles release packaging: Arch Linux `.tar.gz`; Windows 11/10 `.zip`; bundled platform-specific Python runtime and application dependencies; manual owner-initiated updates by extracting a new version into a separate folder. Do not add automatic update checks or background downloads. Keep database/backups outside the app folder; test migrations and fail safely. No implementation or platform compatibility is implied.
- Record platform-specific build, installation, runtime, persistence, backup, and recovery test results separately. No OS compatibility is considered verified until tested on that OS.


## 17. Verified t-stat formula interpretation (2026-11-25)

The exact original workbook formulas were re-opened and verified. Playbooks AG is a signed sample t-statistic; AH checks `AG >= 2` only inside the positive-expectancy and profit-factor gate, so negative expectancy returns “No edge / negative” once the sample threshold is met. Dashboard J15 is also signed, while Dashboard B11's explanatory threshold checks `ABS(J15) >= 2`. D-018 applies to the Dashboard explanatory rule-of-thumb and its cautious wording, not as a replacement for the Playbooks positive-edge verdict. Preserve the sign and direction in the UI, do not claim proof of a genuine edge, and do not change the workbook formulas. V-ST-05 covers the negative-mean case. Source verification is complete. LibreOffice Calc 25.2.3.2 compatibility for the two `_xlfn` formulas passed on 2026-11-25; Microsoft Excel 365 was not tested. Production parity tests remain assigned to Phase 07 after the Decimal engine is implemented.


## 18. Approved portable distribution and release packaging (D-029/D-030)

The initial release uses a portable, extracted-folder distribution with no traditional installer and no Electron/Tauri-style desktop wrapper. Keep the frontend as static assets and run the Python/FastAPI service locally; provide platform-specific launch scripts and preserve loopback-only access. Use `.tar.gz` for Arch Linux and `.zip` for Windows 11 and Windows 10. Bundle a platform-specific Python runtime and application dependencies so end users do not need a separate system Python installation. Keep the backend runnable from source for development.

Updates are manual and owner-initiated: download a new release, extract it into a new folder, and launch that version. Do not add an automatic update checker or background downloads. Keep the journal database, backups, and other user data outside the application folder in the OS application-data location; replacing the application folder must not overwrite user data. Database migrations must be explicitly tested and must fail safely without silently damaging the existing journal. Preserve no telemetry, no external runtime services, and loopback-only access. These are approved design decisions, not evidence of implementation or platform compatibility. Supported OS targets remain Windows 10 (primary), Windows 11 and Arch Linux (secondary) under D-028. The proposed engineering sequence and verification matrix are documented in `RELEASE_PACKAGING_PLAN.md`; PyInstaller one-folder is only a candidate pending a native platform spike.


## 19. Current implementation state — Phase 03 (2026-11-25)

The Phase 00–02 exit audit is closed. Active implementation is on branch `sakai-rihito`; never merge branches, modify `main`, force-push, rebase, or rewrite history.

The initial Phase 03 foundation has been added:
- React + TypeScript + Vite frontend shell with the five approved navigation areas, responsive neutral styling, light/dark presentation toggle, and an explicit empty-journal state. It contains no seeded trades or fabricated playbooks/concepts.
- FastAPI service with a minimal `GET /api/health` endpoint and optional production static serving from `frontend/dist`.
- Vite development server bound to `127.0.0.1`, with `/api` proxied to `http://127.0.0.1:8000`.
- pytest/Ruff, Vitest/Testing Library, Playwright smoke-test, frontend lint/type/build scripts, and a GitHub Actions workflow.
- Python and direct frontend dependency versions are pinned. `frontend/package-lock.json` is committed, and clean-checkout `npm ci` is verified in GitHub Actions run `45554355818`.

No SQLite schema, migrations, persistence, settings, trade workflow, calculation engine, import/export, backup/recovery, or release packaging has been implemented. The initial shell is structural only and must not be represented as a functioning journal.

Phase 03 exit criteria were subsequently met and closed after clean-checkout `npm ci`, all configured CI checks, FastAPI production static-serving integration, diff review, and fetch-back verification. See `docs/PHASE_03_EXIT_AUDIT.md`. Keep production Decimal calculation parity in Phase 07.


## 20. Latest Phase 03 CI evidence and runner correction (2026-11-25)

Latest completed run before correction: `45550531628`, commit `a0de7e00f818900e73985313acbdc953811cf895`. Backend dependency install, Ruff, and pytest passed. Frontend dependency install, ESLint, TypeScript type-check, Vitest (3/3), and Vite build passed. The only blocking step was Playwright 1.52.0 installing Chromium dependencies on GitHub's `ubuntu-latest`, which had resolved to Ubuntu 26.04; Playwright 1.52.0 reports that Ubuntu 26.04 is unsupported. The browser smoke test was skipped because installation failed. This is a runner compatibility failure, not evidence of an application test assertion failure.

Both CI jobs are now pinned to `ubuntu-24.04` for a stable, supported Playwright environment. Do not claim the fix passed until the subsequent Actions run confirms browser installation and the Playwright smoke test. Node.js 20 action deprecation notices were warnings, not the cause of failure. At the time of this interim runner note, the lockfile and FastAPI production-serving checks were still outstanding. They were subsequently completed; see Section 23 and `docs/PHASE_03_EXIT_AUDIT.md`.


## 21. Playwright smoke-test locator correction (2026-11-25)

Workflow run `45552224998` confirms the Ubuntu 24.04 runner pin resolved the browser-installation incompatibility: Chromium installation completed. Backend checks, frontend lint/typecheck/unit tests, and frontend production build passed. The browser smoke test itself failed because `getByRole("heading", { name: "Dashboard" })` matched both the `Dashboard` h1 and `Dashboard workspace` h2, triggering Playwright strict mode before the empty-journal text assertion.

The locator has been made exact with `getByRole("heading", { name: "Dashboard", exact: true })`; the journal-data assertion remains in place. This code correction is not yet verified by a subsequent CI run. Keep Phase 03 In Progress until the browser test passes, the npm lockfile/`npm ci` requirement is met, production FastAPI static serving is tested, and the complete diff/fetch-back review is recorded.


## 22. Phase 03 CI recheck — latest run passed (2026-11-25)

The first four workflow runs failed for diagnosed reasons: runs #1/#2 had backend setuptools package-discovery errors and frontend Testing Library assertion failures; run #3 had Playwright browser installation incompatibility with Ubuntu 26.04; run #4 had an ambiguous Dashboard heading locator in the Playwright smoke test. The corrections are verified by workflow run [45552650975](https://github.com/Izakami0x/izakami-journal/actions/runs/45552650975), commit `828d7f6f0ba5546b4ec2628c6117958d216c7b78`: backend and frontend jobs both passed, including dependency installation, Ruff, pytest, ESLint, TypeScript, Vitest (3/3), Vite build, Playwright Chromium installation, and the browser smoke test. The empty-journal assertion is included in the passing smoke test. Current CI is green on Ubuntu 24.04. Phase 03 is not closed: npm lockfile/`npm ci` clean-install verification and FastAPI production static-serving integration remain outstanding, along with final diff/fetch-back review.


## 23. Phase 03 closure and current implementation state (2026-11-25)

Phase 03 — Application foundation is **Complete** on `sakai-rihito`. This status is based on the written Phase 03 exit criteria and the evidence matrix in `docs/PHASE_03_EXIT_AUDIT.md`, not on CI being green alone.

- `frontend/package-lock.json` is committed (npm lockfile v3; 333 package records). CI uses lockfile-based caching and `npm ci`; clean-checkout installation passed in run [45554355818](https://github.com/Izakami0x/izakami-journal/actions/runs/45554355818).
- Backend dependency install, Ruff, and pytest passed. Frontend `npm ci`, ESLint, TypeScript type-check, Vitest (3/3), Vite build, Playwright Chromium install, and browser smoke test passed in the same run.
- Playwright now starts FastAPI/Uvicorn against the built `frontend/dist`, explicitly bound to `127.0.0.1:8000`. The browser loads the SPA and calls `/api/health` from the same origin; the test passed.
- The final implementation diff from the prior green CI baseline contained the CI workflow, Playwright config, browser smoke test, and npm lockfile. Documentation and the Phase 03 exit audit were updated and fetched back.
- At the time of Phase 03 closure, a one-off `npm audit` report found 15 frontend dependency findings. These were subsequently remediated in the post-closure maintenance work recorded in Section 24; the latest verified `npm audit` reports zero vulnerabilities.

No SQLite schema/migrations, persistence, Settings, Playbooks, trade workflow, calculation engine, import/export, backup/recovery, release packaging, or native OS compatibility has been implemented. Production calculation parity remains assigned to Phase 07. The next phase may proceed only within the roadmap and source-of-truth requirements.

Continue to work only on `sakai-rihito`. Never merge, rebase, force-push, rewrite history, or modify `main`.


## 24. CI runtime warnings and dependency security maintenance (2026-11-25)

This section supersedes the historical dependency-risk note in Section 23. The follow-up was completed and verified; it does not reopen Phase 03 or add product functionality.

### GitHub Actions runtime
- Updated `actions/checkout`, `actions/setup-node`, and `actions/setup-python` from the older v4/v5 lines to **v7**.
- These versions are compatible with the GitHub Actions Node.js 24 action runtime. GitHub retired Node.js 20 for JavaScript actions on 2026-09-23; the earlier CI warning is resolved.
- The application's own frontend toolchain remains on **Node.js 22.22.2** and npm 10.9.7 in the verified run. This is distinct from the Node.js 24 runtime used internally by JavaScript actions.
- The workflow remains pinned to `ubuntu-24.04`, uses `permissions: contents: read`, and has no CI step that commits or pushes to the repository.

### Frontend dependency remediation
The committed npm lockfile was regenerated from the updated `frontend/package.json`. The final direct toolchain versions are:
- Vite 6.4.6
- Playwright 1.65.1
- Vitest 5.1.1
- ESLint 10.15.0 and `@eslint/js` 10.0.1
- `typescript-eslint` 8.74.0
- `eslint-plugin-react-hooks` 7.1.1
- `eslint-plugin-react-refresh` 0.5.8
- jsdom 31.0.1

CI now runs `npm ci` followed by `npm audit --audit-level=low`. The audit is a required gate, not an informational-only step. The final run reported **0 vulnerabilities**.

### Python test-client warning remediation
- Updated FastAPI from 0.115.12 to 0.165.0, which permits the current Starlette line.
- Replaced the deprecated `httpx` test-client dependency with `httpx2==2.16.2`, as required by the current Starlette TestClient implementation.
- Changed CI package installation from editable to normal wheel installation to avoid setuptools' editable-install build warning. Local development instructions remain editable for convenient source iteration.
- The final backend test log contains no deprecation/build-backend warnings.

### Final verification
- Workflow run [45558117553](https://github.com/Izakami0x/izakami-journal/actions/runs/45558117553), tested commit `533724db55e435359323a885132f9fe60ab80170`, completed successfully.
- Backend: dependency installation, Ruff, and pytest passed (1 test).
- Frontend: `npm ci`, `npm audit --audit-level=low` (0 vulnerabilities), ESLint, TypeScript, Vitest (3/3), Vite production build, Playwright Chromium installation, and FastAPI-backed browser smoke test (1/1) passed.
- The browser smoke test continued to verify the built SPA and same-origin `/api/health`.
- Frontend and backend job logs were checked for Node 20 runtime warnings, npm deprecation warnings, Python deprecation warnings, and editable-build warnings; none were present in this final run.
- Node.js/npm versions recorded by CI: Node `v22.22.2`, npm `10.9.7`.

### Current maintenance rules
- Keep `frontend/package-lock.json` committed and use `npm ci` in CI.
- Keep `npm audit --audit-level=low` as a required CI check; investigate advisories instead of suppressing the audit.
- Keep JavaScript actions on Node 24-compatible releases. Re-check the action runtime changelog when upgrading major versions.
- Update this file, `docs/TEST_RESULTS.md`, and `docs/PROGRESS.md` when dependency or CI policy changes.
- Do not claim future runs are warning-free based on this one run; this is evidence for the exact tested commit and environment.

Continue to work only on `sakai-rihito`. Never merge, rebase, force-push, rewrite history, or modify `main`.

## 25. Dependabot version-update policy (2026-11-25)

The repository now has `.github/dependabot.yml` on `sakai-rihito`. It configures version-update checks for:
- npm manifests and lockfile in `/frontend`;
- Python dependencies in the repository root (`pyproject.toml`);
- GitHub Actions references in the root workflow directory.

All three ecosystems target **`sakai-rihito`**, run weekly on Monday at 09:00 Asia/Manila, and have an open version-update PR limit of five each. Minor and patch updates are grouped by ecosystem; major updates remain separate reviewable PRs. Labels identify dependency, language/package manager, and GitHub Actions updates.

This is proposal automation only. It does not merge PRs, approve changes, push commits, or alter `main`. Every proposed dependency change must be reviewed and pass the existing CI checks before the owner decides what to do. No automatic merge is configured.

The `target-branch` setting scopes **version-update PRs** to `sakai-rihito`. Dependabot security-update PRs are a separate feature with separate repository settings and limits; this file does not enable or retarget that feature. Do not claim security-update behavior has been changed.

The first scheduled Dependabot run has not yet been observed. Treat the configuration as committed but operational behavior as pending first-run verification.


## 26. Phase 04 Settings persistence implementation — 2026-11-25

Current branch head: `685bd71e2aa015869998bb3a34f37b39931f9f0e` on `sakai-rihito`. Main remains `e0636d2c04ce61af17ed19b74a7f5eef1d2cc8c1`.

Phase 04 has started. The repository now contains:
- SQLAlchemy 2 models and Alembic initial migration for the workbook Settings profile, four sessions, mistake tags, and instrument multipliers.
- A per-user SQLite data path: XDG data directory on Linux and LOCALAPPDATA on Windows; POSIX directory/database permissions are restricted.
- First-run initialization of workbook Settings defaults, without importing or creating workbook trade rows (D-017).
- Settings GET/PUT endpoints, Decimal-string handling, and validation/canonicalization for P/L mode, thresholds, sessions, tags, and instrument multipliers.
- Backend tests covering defaults, idempotent seeding, Settings round trips, normalization, invalid configuration, API read, and fresh Alembic startup migration.

Verification:
- CI run [45561998926](https://github.com/Izakami0x/izakami-journal/actions/runs/45561998926) passed both backend and frontend jobs on the exact tested commit.
- Backend Ruff passed; pytest: 10 passed, no warnings.
- Frontend ESLint, TypeScript, Vitest (3 passed), Vite build, npm audit (0 vulnerabilities), and Playwright smoke test passed.
- This is Linux CI evidence only. Windows 11/10 and Arch Linux runtime behavior are not yet tested.

Phase 04 remains in progress. Settings UI, dedicated database reopen/restart tests, upgrade-path tests, and wider platform verification remain. Concepts, Playbooks, trade records, calculation engine, import/export, backup/recovery, and release packaging are not implemented by this slice.

Continue to work only on `sakai-rihito`. Never merge, rebase, force-push, rewrite history, or modify `main`.


## 27. Phase 04 Settings UI — 2026-11-25

Latest implementation commit: `9b5680d148ea82c7f1a70aae272b82c10fb77023` on `sakai-rihito`.

The Settings screen now uses the real local API:
- Loads the persisted Settings profile and reference lists with `GET /api/settings`.
- Saves the complete Settings document with `PUT /api/settings`.
- Edits starting balance, P/L mode, assumed risk, analysis thresholds, instrument multipliers, the four fixed session slots, and mistake tags.
- Preserves the fixed `None` mistake tag and stable session IDs.
- Displays API validation feedback and keeps invalid user-entered values visible; it does not silently clamp.
- Includes an informational data-portability section only. Import/export, backup, and recovery controls are not implemented.

Verification: CI run [45563159285](https://github.com/Izakami0x/izakami-journal/actions/runs/45563159285) passed both jobs on the exact implementation commit:
- Backend Ruff passed; 10 pytest tests passed, including first-run migration.
- Frontend ESLint, TypeScript, Vite build, and npm audit passed (0 vulnerabilities).
- Vitest: 7 tests passed.
- Playwright: 2 tests passed, including a real browser Settings load/save/reload test against the local FastAPI API.

Phase 04 remains in progress. Application-process restart tests, populated-database migration-upgrade tests, and Windows/Arch Linux verification remain. Do not implement backup/recovery or import/export by adding placeholder actions; those need their own real workflows.


## 28. Phase 04 Settings persistence lifecycle verification — 2026-11-25

Tested commit: `19cccbe2d661b13f5a317a2c21f887feab405636`; CI run [45564187897](https://github.com/Izakami0x/izakami-journal/actions/runs/45564187897) passed both jobs.

- Added a two-independent-process FastAPI test that saves a complete non-default Settings document in process one and verifies the same document through the API in process two using the same per-user SQLite directory.
- Added a populated Settings database test proving that reapplying the current Alembic head does not reset saved configuration.
- Added an initial migration test against a pre-existing SQLite file containing an unrelated user-data table/row; migration and default initialization preserve that row.
- Backend Ruff passed; pytest 13 passed. Frontend ESLint, TypeScript, Vitest 7, Vite build, npm audit (0 vulnerabilities), and Playwright 2 passed.
- Migration graph currently contains only `0001_settings`. There is no earlier application schema or second revision, so no genuine version-to-version upgrade can yet be tested. Add that regression when the next actual schema revision is introduced; do not add a no-op migration just to simulate an upgrade.
- Evidence is from Ubuntu 24.04 CI only. Arch Linux, Windows 11, and Windows 10 data-directory/permission behavior remains pending.

Phase 04 remains in progress. Continue to work only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.


## 29. Phase 04 platform-specific data-directory verification — 2026-11-25

Tested commit: `9f3d3b8911198e3e27fa0d937f1a72bda5684478`; CI run [45566491471](https://github.com/Izakami0x/izakami-journal/actions/runs/45566491471) passed all four jobs.

- Added platform-path tests for override, Linux XDG/default locations, Windows LOCALAPPDATA, and missing LOCALAPPDATA.
- POSIX tests verify directory mode 0700 and database mode 0600 after startup.
- Ubuntu 24.04: Ruff passed, pytest 19 passed.
- Arch Linux userspace container: Ruff passed, pytest 19 passed. This is container evidence on an Ubuntu runner, not a native Arch host.
- Windows Server 2022 runner: Ruff passed, pytest 18 passed and 1 POSIX-only test skipped. PowerShell ACL inspection confirmed no broad-principal write ACE for Everyone, Authenticated Users, or BUILTIN\Users.
- Frontend regression job passed: ESLint, TypeScript, Vitest 7, Vite build, npm audit (0 vulnerabilities), Playwright 2.
- Aligned Windows data folder with the release plan: `%LOCALAPPDATA%\IzakamiJournal`.
- Native Arch Linux, Windows 11, and Windows 10 desktop verification remains pending. No packaged archives or launchers were tested.

Phase 04 remains in progress. Never treat container/Server runner results as native desktop compatibility. Continue only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.

## 30. Native Windows development validation — 2026-11-25

User-executed PowerShell validation on a native Windows desktop checkout completed successfully:

- Python 3.15.2; backend Ruff completed without reported errors; pytest **18 passed, 1 skipped** in 5.92s. The skipped test is POSIX-only permission coverage.
- Node.js v26.13.1 and npm 11.20.0; `npm ci`, `npm audit --audit-level=low`, ESLint, TypeScript type-check, Vitest (**7 passed**), and Vite build completed without reported errors. Detailed audit output was not retained; do not assert a zero-vulnerability result from this local run.
- PowerShell requests to `http://127.0.0.1:8000/api/health` and `http://127.0.0.1:8000/` both returned HTTP 200.
- `Get-NetTCPConnection` showed `127.0.0.1:8000` in Listen state.
- Owner confirmed the machine runs Windows 10. Local Python/Node/npm versions are newer than the project's CI baselines (Python 3.12, Node.js 22.22.2, npm 10.9.7).
- No local Playwright E2E, packaged archive, or launcher test was reported. Do not infer packaged Windows 10 release readiness or Windows 11 compatibility from this development smoke test.

Treat this as additional native Windows development evidence. Phase 04 remains in progress. Continue to work only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.


## 29. Phase 04 platform verification update — 2026-11-25

The owner confirmed the local Windows machine is **Windows 10**. Native Windows 10 development validation is recorded in `docs/TEST_RESULTS.md`: backend Ruff and pytest (18 passed, one expected POSIX-only skip), frontend lint/type-check/Vitest (7 passed)/build, and local FastAPI smoke checks (`/` and `/api/health` both HTTP 200; listener on `127.0.0.1:8000`). The local Python 3.15.2 / Node.js 26.13.1 / npm 11.20.0 toolchain is newer than the CI baseline. This is development-environment evidence only.

Do not claim Windows 10 packaged-release readiness, Windows 11 compatibility, or Windows 10 ACL/data-directory verification from this result. Native Arch Linux and Windows 11 verification remain open; Windows 10 data-directory/ACL and packaged `.zip`/launcher checks also remain open. The existing Windows Server 2022 ACL CI result is separate evidence and is not a Windows 10 desktop test.

Phase 04 Settings functionality, API/UI persistence, restart persistence, and current-migration safety tests are implemented. The migration graph still has only `0001_settings`; add a genuine version-to-version upgrade regression only when the next actual schema revision exists. Do not add an artificial no-op migration. Continue only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.


## 30. Platform priority correction — 2026-11-25

The owner clarified that **Windows 10 is the primary development and release target**. This supersedes the earlier same-day D-028 priority statement that named Arch Linux as primary. Windows 11 and Arch Linux remain secondary targets for now; do not prioritize native Arch verification ahead of the Windows 10 workstream. D-030 archive formats are correspondingly prioritized: Windows 10 `.zip` first, Windows 11 `.zip` and Arch Linux `.tar.gz` as secondary builds. Keep the Windows 10 end-of-support warning explicit. The owner considers Windows 10 compatibility acceptable for the current work; do not block Settings-phase progress on Arch Linux or Windows 11 desktop checks. Packaged Windows 10 release validation remains a separate release gate. Continue only on `sakai-rihito`.


## 31. Phase 04 closure and Phase 05 handoff — 2026-11-25

Phase 04 Settings is **closed** against the roadmap criterion: workbook Settings inputs/lists are configurable, persisted, validated, and tested. Evidence includes Settings backend defaults/canonicalization/validation and GET/PUT API tests; SQLite/Alembic persistence; production Settings UI; reload persistence; independent-process restart/reopen; current-head migration reapplication without resetting values; initial migration preserving unrelated pre-existing SQLite data; CI backend/frontend checks; and the owner's native Windows 10 development smoke test. See `docs/PHASE_04_EXIT_AUDIT.md` and `docs/TEST_RESULTS.md`.

Do not reopen Phase 04 for Windows 10 packaged release testing; that is separate release work. Do not create a no-op migration to manufacture version-to-version upgrade coverage. The current graph has only `0001_settings`; add a genuine upgrade regression with the next actual schema revision.

Phase 05 (Concepts and Playbooks) is in progress. D-031 requires fresh installs to seed all 16 baseline Concepts (C01–C16) and only the fully populated baseline Playbook PB01, including exact source-defined fields and selected Concept relationships, while creating zero Trade records. PB02–PB10 are reserved IDs with blank definitions and are not seeded. The authoritative workbook was inspected directly on 2026-11-25. PB01's selected Concepts are C01–C09 and C11–C15; C10 and C16 are unchecked, although the written rules mention m15 CHoCH/C10. Preserve this source inconsistency. The three populated Trade Log starter rows are excluded under D-017. The first Phase 05 implementation step is complete: Alembic revision `0002_concepts_playbooks`, Concept/Playbook models, idempotent source-faithful seed, and read-only `GET /api/concepts` and `GET /api/playbooks` endpoints are implemented and CI-verified. Concept/Playbook create/edit APIs, archive actions, production management UI, dynamic Trade references, and large-collection regression tests remain pending. Performance outputs belong to the Phase 07 calculation engine. Continue only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.


## 32. Phase 05 baseline initialization approved — 2026-11-25

D-031 is approved in its corrected form: fresh installs preload all 16 workbook baseline Concepts (C01–C16) and only the fully populated baseline Playbook PB01, including exact workbook-defined names, fields, roles, and selected Concept relationships. PB02–PB10 remain reserved blank IDs and are not seeded as Playbook records. Create zero Trade records and do not import sample/partial Trade Log rows. This clarifies D-017: the initial journal is empty of trade history, not configuration.

The source audit is complete: the authoritative workbook was inspected directly. All 16 Concept names and roles and the full PB01 fields/selections are verified; PB02–PB10 contain no populated Playbook definitions. PB01's checkbox/written-rule mismatch is documented and must be preserved literally. Proceed with the PB01-only seed manifest and implementation; do not invent PB02–PB10. Continue only on `sakai-rihito`; never merge, rebase, force-push, rewrite history, or modify `main`.



## 33. Phase 05 schema and seed implementation update — 2026-11-25

The first Phase 05 application slice is implemented on `sakai-rihito`. Alembic revision `0002_concepts_playbooks` adds `concept`, `playbook`, and `playbook_concept` tables after `0001_settings`; existing Settings data is retained. SQLAlchemy models, startup seeding, and read-only `GET /api/concepts` and `GET /api/playbooks` endpoints are present.

Fresh initialization seeds exactly 16 workbook Concepts and the only populated workbook Playbook, PB01. PB01 persists all 16 Concept selection flags, including explicit false values for C10 and C16. PB02–PB10 remain unseeded blank workbook placeholders. No Trade table or Trade records are created by this phase. The written-rule/checkbox inconsistency for C10 remains preserved exactly; consult `PHASE_05_SEED_MANIFEST.md` before changing baseline data.

CI run [45587377125](https://github.com/Izakami0x/izakami-journal/actions/runs/45587377125) passed all four jobs for tested application commit `52d2ae5391970bbdf0e8f714d32173b24c8b894a`. A subsequent documentation-only CI run [45587800794](https://github.com/Izakami0x/izakami-journal/actions/runs/45587800794) also passed all four jobs at `e2296d708f8cc1169836f58815ca4f0086338ea4`.

This is a schema, seed, and read-only API milestone—not Phase 05 completion. Still pending: editable catalog APIs and validation, D-026 archive/restore behavior, production management UI, dynamic Trade references, and large-collection/API/persistence/browser regression tests. Do not mark D-025 unbounded-collection behavior complete until its remaining schema, UI, selection, analytics, import/export, and performance requirements are implemented and verified. Performance outputs remain assigned to Phase 07.

Continue only on `sakai-rihito`. Before further implementation, inspect current branch/head and relevant files; do not assume the last known state is unchanged. Preserve the project source-of-truth hierarchy, avoid invented workbook values, update the relevant specification, roadmap, progress log, and test evidence for every meaningful change, and fetch back all changed files. Never merge, rebase, force-push, rewrite history, or modify `main`.


## 34. Phase 05 Concept/Playbook management API milestone — 2026-11-25

The next Phase 05 backend slice is implemented on `sakai-rihito`:

- `POST /api/concepts` creates a Concept with a server-generated UUID and appended display order.
- `PATCH /api/concepts/{concept_id}` edits the name and/or supported role without changing identity.
- `POST /api/concepts/{concept_id}/archive` and `/restore` toggle archive state without deleting the Concept or changing its relationships.
- `POST /api/playbooks` creates a Playbook with a server-generated UUID, authored fields, and selected Concept IDs.
- `PATCH /api/playbooks/{playbook_id}` edits authored fields and, when explicitly supplied, its Concept selection list.
- Matching Playbook archive/restore endpoints preserve the Playbook and its relationships.
- Pydantic validation rejects empty names, unsupported Concept roles, unknown/duplicate Concept selections, null/empty update payloads, and attempts to newly select archived Concepts.
- Existing selected archived Concepts may remain selected through an edit; an owner may explicitly remove the relationship. Archiving alone does not rewrite historical Playbook–Concept relationships.
- IDs are generated server-side and immutable through the API. No hard-delete route exists. No product-level Concept/Playbook maximum was introduced.

The complete request/response and selection semantics are in `docs/API_CONTRACTS.md`. D-025 and D-026 remain the authority. In particular, future Trade creation must exclude archived Concepts and Playbooks from new selections by default while retaining historical references. The current implementation does not yet include Trade APIs, Trade records, the production catalog UI, historical archived indicators, or analytics.

CI run [45591878049](https://github.com/Izakami0x/izakami-journal/actions/runs/45591878049) passed all four jobs at tested commit `bb4c752c62a8fc4917f01756d6d6f9de6bd671f6`; Ubuntu backend pytest reported 33 passed and Ruff passed. The Windows Server 2022 backend/ACL job, Arch userspace-container backend job, and frontend lint/type/unit/build/audit/Playwright job also passed. The preceding run [45591809790](https://github.com/Izakami0x/izakami-journal/actions/runs/45591809790) exposed a test-fixture omission: the new API fixture had not seeded the baseline catalog. The fixture was corrected to initialize the baseline; the succeeding full run is green.

Continue next with production Concept and Playbook management UI, driven by the API contract. Do not start Trade workflow implementation until its earlier Phase 05 catalog requirements and UI are stable. Before editing, inspect current branch/head and diffs; update relevant specifications, roadmap, dated progress, test evidence, and changelog when behavior changes; fetch back every changed file. Work only on `sakai-rihito`; never modify `main`, merge, rebase, force-push, or rewrite history.


## 35. Phase 05 catalog UI and ordering milestone — 2026-11-25

The initial Concept/Playbook management UI is now implemented in `frontend/src/PlaybooksPage.tsx` and connected to the local API. The Playbooks primary navigation opens separate Concept Library and Playbook Library tabs. The UI supports search by name/ID, create/edit, complete-collection reordering, archive/restore, role explanations, selected-Concept editing, and archived status indicators. Entity action buttons have entity-specific accessible labels.

Ordering is exposed by `PUT /api/concepts/order` and `PUT /api/playbooks/order`. Each request must provide the complete existing ID list exactly once, including archived entities. The backend assigns consecutive display-order values. Do not reorder by mutable display names or omit archived IDs from a full-order request. See `docs/API_CONTRACTS.md`.

Archived Concept behavior in the editor is deliberate: an already-selected archived Concept remains checked and may be retained or explicitly removed; an unselected archived Concept cannot be newly selected. Archiving does not rewrite relationships. Archived Playbooks remain visible in the library and can be restored. No permanent-delete action exists.

CI run [45593956456](https://github.com/Izakami0x/izakami-journal/actions/runs/45593956456) passed all four jobs at tested commit `2dcdc2f36ef08bb7f9579d1127f43b86ab377a5d`: Ubuntu backend Ruff + pytest (35 passed), Windows Server 2022 backend/ACL, Arch userspace-container backend, and frontend (Vitest 11 passed, Playwright 3 passed, lint/typecheck/build/npm audit). The browser tests load the real local API and verify the source-faithful catalog, PB01-only seed, and unchecked C10 selection.

The UI is an initial implementation slice, not final production sign-off. Still pending: review running screens at desktop and narrow widths, both themes, keyboard/screen-reader behavior, large-collection usability/performance, historical Trade-reference indicators, and the Playbook performance outputs that depend on the future Trade/calculation engine. Dashboard, Journal, and Reports remain unimplemented workspaces.

Next work should be final catalog UI review/refinement and remaining Phase 05 acceptance gates. Do not begin Trade/calculation implementation ahead of the catalog's stability requirements. Keep the repository source of truth current and continue only on `sakai-rihito`.


## 36. Catalog responsive/keyboard verification and compact navigation fix — 2026-11-25

A narrow-viewport Playwright test was added for the catalog workspace at 390px: verify the stacked library/editor layout, search filtering, keyboard activation of the Playbook tab, and theme switching. The first run [45594561039](https://github.com/Izakami0x/izakami-journal/actions/runs/45594561039) failed because the compact sidebar hid the text labels from the accessible names of primary navigation buttons. The issue was corrected by adding explicit `aria-label={area.label}` values in `frontend/src/App.tsx`.

The corrected CI run [45594897172](https://github.com/Izakami0x/izakami-journal/actions/runs/45594897172) passed all four jobs at commit `ee2a8fbc5924f6b6aba3687f562d4ec7a4cfc506`: backend Ruff + pytest (35 passed), frontend Vitest (11 passed), Playwright (4 passed), lint/typecheck/build/npm audit, Windows Server 2022 backend/ACL, and Arch userspace-container backend. The Arch job is not native desktop verification; the Windows runner is not Windows 10/11 desktop verification.

This is smoke coverage, not a full screen-reader audit or final visual sign-off. Keep the final responsive/accessibility review and large-collection usability/performance tests open. Do not mark Phase 05 complete from these checks.


## 37. Phase 05 large-collection regression coverage — 2026-11-25

D-025 requires unbounded Concept/Playbook collections and no product-level maximum. Regression coverage now exceeds the workbook baseline:

- Backend tests add 150 UUID Concepts and 150 UUID Playbooks to the 16-Concept/PB01 baseline, then verify GET and complete reorder for 166 Concepts and 151 Playbooks.
- A backend test verifies a newly created UUID Concept can be selected by a newly created Playbook.
- Frontend test renders and searches a 150-Concept library and confirms a late-list result is reachable without truncation.

CI run [45595826018](https://github.com/Izakami0x/izakami-journal/actions/runs/45595826018) passed all four jobs at commit `8744c77cab28481a41ee8b23349f12a06351ae2f`: backend Ruff + pytest (37 passed), frontend Vitest (12 passed), Playwright (4 passed), lint/typecheck/build/npm audit, Windows Server 2022 backend/ACL, and Arch userspace-container backend.

This is regression evidence at finite tested sizes, not a product cap, scalability guarantee, or performance benchmark. Do not claim infinite scale or measured performance. Still pending: profiling at larger representative volumes, eliminating fixed-count assumptions in downstream Trade/analytics/dashboard/import-export code, and implementing those workflows. Continue to respect D-025 and D-026.


## 38. Catalog UI create/archive interaction test milestone — 2026-11-25

Additional frontend tests now cover creating a Concept (with identity generated by the backend), creating a Playbook with an active Concept selection, and archiving a Concept through the reversible archive action. The broader UI test set also covers editing, archived Concept selection behavior, reorder requests, 150-item search, narrow viewport stacking, keyboard tab activation, theme switching, and live API-backed PB01 display.

CI run [45596710067](https://github.com/Izakami0x/izakami-journal/actions/runs/45596710067) passed all four jobs at commit `3e1e968f36706fc0c979275ad26da458a8ea9739`: backend Ruff + pytest (37 passed), frontend Vitest (15 passed), Playwright (4 passed), lint/typecheck/build/npm audit, Windows Server 2022 backend/ACL, and Arch userspace-container backend.

The UI test-only TypeScript issue in preceding run [45596546468](https://github.com/Izakami0x/izakami-journal/actions/runs/45596546468) was corrected by narrowing the mock's parsed request type; no production behavior changed.

This closes the current initial catalog interaction test slice. It does not complete Phase 05: final visual/screen-reader sign-off, full D-025 downstream dynamic references, Trade integration, and performance profiling remain pending.


## 39. Active-only catalog read contract — 2026-11-25

The catalog read APIs now support `?active_only=true`:

- `GET /api/concepts` and `GET /api/playbooks` continue returning all entities by default, including archived entries for management/history.
- `GET /api/concepts?active_only=true` returns only active Concepts.
- `GET /api/playbooks?active_only=true` returns only active Playbooks.

Use active-only reads as the source for future Trade selection controls. Use default reads for management and historical display. The backend still validates Playbook Concept selections and rejects attempts to newly select archived Concepts. No Trade forms/API exist yet.

CI run [45597305673](https://github.com/Izakami0x/izakami-journal/actions/runs/45597305673) passed all four jobs at tested commit `5051f98eb9a6ded2aba2c4a87d116d03c6d29e30`: backend Ruff + pytest (38 passed), frontend Vitest (15 passed), Playwright (4 passed), lint/typecheck/build/npm audit, Windows Server 2022 backend/ACL, and Arch userspace-container backend. The Ruff issue in the preceding run was a long test signature, corrected before this green run.

This makes the active/historical catalog distinction explicit for Phase 06 Trade selectors but does not complete Trade integration or Phase 05's full exit criterion.


## 40. Catalog tab/panel accessibility semantics — 2026-11-25

The Concept and Playbook tabs now have stable IDs and explicit `aria-controls` references to the active labelled `tabpanel`. Vitest asserts the tab/panel association. This complements entity-specific action labels, compact-sidebar navigation labels, and the 390px keyboard smoke test.

CI run [45597962559](https://github.com/Izakami0x/izakami-journal/actions/runs/45597962559) passed all four jobs at commit `e5a65b5742b40e717adc67f4efd3a510a164dec5`: backend pytest (38 passed), frontend Vitest (15 passed), Playwright (4 passed), lint/typecheck/build/npm audit, Windows Server backend/ACL, and Arch userspace-container backend.

This remains preliminary accessibility coverage. Do not claim full screen-reader verification or final UI sign-off.

## 41. Owner functional confirmation of the Phase 05 catalog UI — 2026-11-25

The owner ran the updated application locally and confirmed: “yeah it works.” Record this as owner-confirmed functional smoke feedback for the initial Concept/Playbook management workspace. It supports that the running UI is usable in the owner's environment; it is not a CI result and does not establish a complete visual review across desktop/narrow widths, both themes, a full keyboard workflow, or screen-reader accessibility.

Do not ask the owner to repeat the same basic “does it run?” check unless a later change introduces a relevant regression. Continue with code-based review and targeted validation where useful. Phase 05 remains open: formal responsive/accessibility sign-off, representative-volume performance profiling, dynamic Trade references, and downstream Trade/analytics/dashboard/import-export integration remain outstanding.

## 42. Phase 05 catalog tab keyboard navigation — 2026-11-25

A code-based accessibility review found that the Concept/Playbook tablist had semantic tab roles and selected-state attributes but did not implement the expected arrow-key and Home/End navigation pattern. The tab controls now use roving tab focus: only the selected tab is in the normal Tab sequence; ArrowLeft/ArrowUp and ArrowRight/ArrowDown move between the two tabs, while Home and End move to the first and last tab. Focus and selected panel state move together.

A Vitest interaction test covers both arrow directions, Home/End, focus movement, selected state, and tabIndex state. Corrected CI run 45601611778 passed all four jobs at commit 260566fd13190570f5406c8087a2553d14c570e3: backend, Windows Server 2022 backend/ACL, Arch userspace-container backend, and frontend. Frontend reported 16 Vitest tests and 4 Playwright tests passed; lint, type-check, build, and npm audit passed (0 vulnerabilities).

Continue to assess the inactive tab's panel association, screen-reader behavior, contrast, focus visibility, and responsive layouts as separate acceptance checks. Phase 05 remains open.


## 43. Phase 05 light/dark theme contrast and focus review — 2026-11-25

A code-based WCAG contrast review found light-theme text and indicator tokens below their applicable thresholds: the prior subtle label color measured 2.48:1 on white, the prior muted text measured 3.60:1 on the light canvas, the catalog metadata code color measured 3.66:1 on white, and the prior gold focus accent measured 2.97:1 on white. The dark-theme muted text already met normal-text contrast.

The catalog/theme stylesheet now uses theme-aware muted, subtle, danger, and code tokens; a distinct high-contrast focus ring; a darker light-theme accent and a lighter dark-theme accent; and no longer lowers the opacity of archived catalog rows (their archived label remains the status indicator). The focus ring is applied to keyboard-focused buttons/links and form controls.

A Vitest regression checks normal-text tokens at 4.5:1 and focus/accent indicators at 3:1 against the light surface/canvas and dark surface colors. CI run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020) passed all four jobs, including the 17-test frontend suite. This is a targeted theme-token contrast check, not a full WCAG audit, screen-reader audit, or final UI sign-off. Phase 05 remains open.


## 44. Phase 05 tab-panel relationship correction — 2026-11-25

A follow-up accessibility review found that both tabs had `aria-controls` references, but conditional rendering removed the inactive tab's target panel from the DOM. The Concept and Playbook tabpanels are now both mounted with stable IDs; the inactive panel receives the native `hidden` attribute and is explicitly hidden by CSS. This preserves both tab-to-panel relationships while keeping inactive content out of the visible/accessibility tree. Vitest now asserts that both panel targets exist and that the inactive one is hidden.

The same pass corrected the remaining catalog form-control focus selector to use the dedicated theme-aware focus-ring token and expanded the regression test to verify the actual button/link, Settings, and catalog form focus selectors. Commits: `c141240a25fa990eea22473b3358b9a1c204c0a1`, `392ee9c46397179ebf677173242a843c0187e35f`, `e84262d026922f24b5f4bc62475acd0946ca395d`, `f59391aa2433e5fb6cea7fb3761e3d89b9dd963f`, and `2953337cd5ec3b7841d21971e47b4d52e64ab6c0` on `sakai-rihito`. CI validation passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020). Phase 05 remains open; this is not a full screen-reader audit or final accessibility sign-off.


## 45. Phase 05 interactive control-boundary contrast — 2026-11-25

A broader non-text contrast check found the prior shared border color `#e4e6e9` too faint to reliably identify light-theme form-control boundaries against white surfaces. A separate theme-aware `--control-border` token now provides at least 3:1 contrast against the control surface: light `#858d97` on white measures 3.36:1; dark `#69727d` on `#22262b` measures 3.12:1. It is applied to Settings and catalog inputs/selects/textareas/search fields and the visible boundaries of secondary/utility controls, concept options, and fieldset grouping. Decorative separators and card borders retain the lighter `--line` token. Settings remove-button hover now uses the current theme accent rather than a hardcoded light-theme gold.

Vitest now checks the control-border threshold against each theme's surface and verifies the Settings/catalog field selectors use the token. Commits: `00836a0e6c7e501f5a448c7eda24d6c7619e4b5b` and `5bcb68b77e2e1891c26bfa078002c839344d73b9` on `sakai-rihito`. CI validation passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020). This is targeted token/control coverage, not a complete non-text contrast audit or final UI sign-off.


## 2026-11-25 — CI verification and test-harness corrections

**Verified commit:** `550fde1c9cd15155f9047970b8b098d0cdaa35c8` on `sakai-rihito`  
**GitHub Actions run:** [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020) — **success**, all four jobs completed successfully.

- Ubuntu backend: Ruff passed; pytest **38 passed**.
- Arch Linux userspace-container backend: Ruff passed; pytest **38 passed**. This is not native Arch desktop validation.
- Windows Server backend: Ruff passed; pytest **37 passed, 1 skipped** (the existing platform-specific skip).
- Frontend: ESLint, TypeScript, Vitest **17 passed across 3 files**, Vite production build, Playwright **4 passed**, npm audit **0 vulnerabilities**.

The first run on the contrast/tabpanel changes failed because the new test used a Node URL that Vitest transformed to a non-file URL. Two follow-up attempts exposed a TypeScript declaration issue and then duplicate text queries caused by the now-mounted hidden tabpanel. The next run exposed the same duplicate-query assumption in two Playwright smoke checks. These were corrected by reading the stylesheet from the Vitest package working directory and scoping Concept assertions to the active tabpanel, with the asynchronous catalog load awaited before querying it. The final run above verifies the corrected implementation and smoke tests together.

This run verifies the branch head at the stated commit. It does not constitute a full WCAG audit, screen-reader sign-off, native Arch desktop test, or packaged Windows launcher test. Phase 05 remains open.


## 46. Phase 05 follow-up contrast and focus review — 2026-11-26

A second code-based pass compared focus indicators against the backgrounds where they actually render, including the dark sidebar's normal, hover, and active states. It found that the light-theme focus ring passed on the main content surfaces but fell below the 3:1 non-text threshold against the dark sidebar. It also found that the 8–9px sidebar code/footer text and the foundation-panel footer text were below the 4.5:1 normal-text threshold in the light theme.

The follow-up updates the light-theme focus ring to the existing darker accent, adds a shared high-contrast sidebar text token for the sidebar code and secondary footer line, and uses the theme-aware muted text token for the foundation footer. The Vitest contrast regression now includes light/dark sidebar backgrounds and hover/active states, plus the sidebar text token and selector wiring.

**Validation:** CI run [45734611951](https://github.com/Izakami0x/izakami-journal/actions/runs/45734611951) passed all four jobs at commit `02157fd7ffdb0d01c2d477365cbcc8bda5c2b5af`. Ubuntu pytest: 38 passed; Windows Server pytest: 37 passed, 1 skipped, with ACL check passed; Arch userspace-container pytest: 38 passed; frontend: 17 Vitest and 4 Playwright tests passed, lint/type-check/build passed, npm audit found 0 vulnerabilities. This is a targeted code-based contrast review, not a complete WCAG audit, rendered-state visual review, screen-reader audit, or Phase 05 closure.


## 47. Persistent-navigation bypass link — 2026-11-26

The shell's persistent sidebar and header previously had no direct keyboard path to the main content. Added a first-in-order "Skip to main content" link, visually hidden until focused, with a focusable main-content target. The link uses the existing theme-aware surface, text, and focus tokens and respects reduced-motion preferences.

Added a Playwright test that starts at page load, tabs to the skip link, activates it, and verifies focus reaches the main content. This implements the W3C WCAG 2.2 Bypass Blocks pattern for repeated navigation.

**Validation:** CI run [45735509282](https://github.com/Izakami0x/izakami-journal/actions/runs/45735509282) passed all four jobs at implementation commit `e0179e5a19d322260708446e6d624430c1e083c6`; the subsequent documentation-only branch-head run [45735789246](https://github.com/Izakami0x/izakami-journal/actions/runs/45735789246) also passed all four jobs. Frontend coverage included 17 Vitest and 5 Playwright tests. This is a targeted keyboard-navigation improvement, not a screen-reader audit or final accessibility sign-off.


## 48. Keyboard focus for Concept selection checkboxes — 2026-11-26

The Concept-selection checkboxes in the Playbook editor now have an explicit `:focus-visible` outline using the shared theme-aware `--focus-ring` token, rather than relying only on the browser's default checkbox focus treatment. The indicator is 2px solid with a 3px offset. The stylesheet regression checks the exact selector/token wiring, and Playwright verifies normal Tab navigation from the Written rules field to the first Concept checkbox and inspects its computed focus outline.

**Validation:** CI run [45737880070](https://github.com/Izakami0x/izakami-journal/actions/runs/45737880070) passed all four jobs at branch-head commit `f46aadfaa5e7084110f64c8a99143dbeb78e1d37`. Frontend: 17 Vitest and 6 Playwright tests passed; lint, type-check, production build, and npm audit (0 vulnerabilities) passed. Ubuntu backend pytest: 38 passed; Arch userspace-container pytest: 38 passed; Windows Server pytest: 37 passed, 1 skipped (POSIX-only permission test), with the Windows application-data ACL check passing. This is a targeted focus-visibility improvement, not complete keyboard testing of every control or screen-reader sign-off.


## 49. Narrow catalog visual and keyboard focus order — 2026-11-26

A responsive-layout review found that the catalog CSS visually placed the library before the editor below 1050px, while DOM and keyboard focus order remained editor-first. This could cause keyboard focus to move to controls positioned below the visible list. Removed the CSS-only order reversal so the narrow stacked layout follows the existing editor-first DOM and keyboard sequence. The 390px Playwright test now asserts editor-before-library visual order and tabs from the selected Concept tab into the first editor field.

**Validation:** CI run [45738525956](https://github.com/Izakami0x/izakami-journal/actions/runs/45738525956) passed all four jobs at branch-head commit `544627c5044876d7a5020aad0702e968e730078a`. Frontend: 17 Vitest and 6 Playwright tests passed; lint, type-check, production build, and npm audit (0 vulnerabilities) passed. Ubuntu backend pytest: 38 passed; Arch userspace-container pytest: 38 passed; Windows Server pytest: 37 passed, 1 skipped (POSIX-only permission test), with the Windows application-data ACL check passing. This is a targeted narrow-layout focus-order correction, not final responsive visual or screen-reader sign-off.


## 50. Focus management when editing catalog entities — 2026-11-26

Selecting an Edit action in the Concept or Playbook library now moves keyboard focus to the corresponding name field in the editor. The component uses refs and effects tied to the selected entity ID so focus moves after the editor state renders. Vitest covers both entity types; Playwright verifies the actual browser focus transfer for the baseline Concept and PB01 Playbook.

**Validation:** CI run [45739426097](https://github.com/Izakami0x/izakami-journal/actions/runs/45739426097) passed all four jobs at branch-head commit `67a66d102f09ec7bd6f8cbceba885c260bf3d6a4`. Frontend: 18 Vitest and 7 Playwright tests passed; lint, type-check, production build, and npm audit (0 vulnerabilities) passed. Ubuntu backend pytest: 38 passed; Arch userspace-container pytest: 38 passed; Windows Server pytest: 37 passed, 1 skipped (POSIX-only permission test), with the Windows application-data ACL check passing. This does not replace full keyboard testing of every control or screen-reader sign-off.

## 51. Focus management after primary workspace navigation — 2026-11-26

When a primary navigation button changes the active workspace, move programmatic focus to the newly rendered page-level H1. This provides a clear destination and reading starting point in the client-side application without making the entire page a live region. Do not move focus on initial render or on theme-only changes. Keep the navigation button's `aria-current="page"` state. The page heading uses `tabIndex={-1}` so it can receive programmatic focus without entering the normal Tab sequence, and `:focus-visible` styling makes the destination visible for keyboard navigation.

Regression coverage belongs in both the application-shell Vitest test and the Playwright shell test. **Validation:** [CI run 45741134145](https://github.com/Izakami0x/izakami-journal/actions/runs/45741134145) passed all four jobs on branch-head commit `5b4104a026637f2c284bc979ae5a1bb0e7148c44`. Frontend: ESLint, TypeScript, Vitest (18 tests), Vite build, Playwright (8 tests), and npm audit (0 vulnerabilities) passed. Ubuntu pytest: 38 passed; Arch userspace-container pytest: 38 passed; Windows Server pytest: 37 passed, 1 skipped (POSIX-only permission test), and Windows application-data ACL check passed.

This targeted behavior does not replace manual keyboard or screen-reader testing.


## 52. Restore catalog focus after cancelling edits — 2026-11-26

Canceling an edit previously removed the focused Cancel button without restoring the user's position in the library. The Concept and Playbook editors now remember the Edit action that opened them and return focus to that action after cancellation. If the originating action is no longer connected to the document, focus falls back to that library's search field. Successful saves retain their existing focus behavior.

A Vitest regression covers both Concept and Playbook cancellation paths. **Validation:** CI run [45743705271](https://github.com/Izakami0x/izakami-journal/actions/runs/45743705271) passed all four jobs on commit 6d9820f2036c3fba184e43864b4ebcdee3d6b3db: frontend 19 Vitest and 8 Playwright tests; Ubuntu backend 38 passed; Arch userspace-container backend 38 passed; Windows Server backend 37 passed and 1 POSIX-only test skipped. Frontend lint, TypeScript, production build, and npm audit (0 vulnerabilities) passed. This is a targeted focus-restoration fix, not full keyboard or screen-reader sign-off.



## 53. Bounded Playbook catalog relationship reads — 2026-11-26

The Playbook catalog reader previously issued one relationship SELECT for every Playbook (an N+1 query pattern). It now loads the Playbook collection once and fetches all selected Playbook–Concept relationships in one additional query, then groups those rows in memory. For a non-empty catalog, the read path uses at most two SELECT statements regardless of the number of Playbooks; an empty catalog requires only the Playbook SELECT.

A backend regression creates 151 Playbooks, counts SQL SELECT statements for GET /api/playbooks, and asserts exactly two. **Validation:** CI run [45744466441](https://github.com/Izakami0x/izakami-journal/actions/runs/45744466441) passed all four jobs on commit 6daa2c138e5fd3aac395004ba1cba4da8a46383f: Ubuntu backend 39 passed; Arch userspace-container backend 39 passed; Windows Server backend 38 passed and 1 POSIX-only test skipped; frontend 19 Vitest and 8 Playwright passed. Lint, type-check, production build, and npm audit (0 vulnerabilities) passed.

This removes the identified per-Playbook query growth. It is not a substitute for profiling representative larger catalog volumes or measuring frontend rendering performance.

## 54. Keyboard-only Concept and Playbook workflow coverage — 2026-11-26

Added a Chromium Playwright walkthrough that performs the catalog workflows through keyboard input only. The test navigates to Playbooks with Tab and Enter; creates a Concept by typing and using the Role select; searches; opens Edit; changes a value and cancels; archives and restores the Concept; moves two baseline Concepts down/up to restore their original order; switches to the Playbook tab with ArrowRight; edits PB01; toggles the C10 Concept checkbox with Space and cancels; then archives and restores PB01. The walkthrough does not use locator.click(), locator.fill(), locator.focus(), or mouse input.

**Validation:** CI run [45745282216](https://github.com/Izakami0x/izakami-journal/actions/runs/45745282216) passed all four jobs on commit `775fc91c8aab480cd228901fc37d3ebe55d2b789`. Frontend: ESLint, TypeScript, 19 Vitest tests, production build, 9 Playwright tests, and npm audit (0 vulnerabilities) passed. Ubuntu backend: 39 passed. Arch Linux userspace-container backend: 39 passed. Windows Server backend: 38 passed, 1 POSIX-only test skipped; Windows application-data ACL check passed.

This is automated Chromium keyboard interaction coverage for the stated paths. It is not a manual keyboard audit of every control, a screen-reader/assistive-technology audit, or final rendered responsive visual sign-off. Phase 05 remains open.

## 55. Rendered catalog review and narrow navigation — 2026-11-26

The Chromium E2E suite captures twelve PNGs for the Concept and Playbook libraries at 1440×1000 and 390×844, in light and dark themes:
- Four desktop full-page screenshots (both libraries × both themes).
- Four narrow editor/top-of-page viewport screenshots (both libraries × both themes).
- Four narrow library viewport screenshots after scrolling the main content container (both libraries × both themes).

The screenshots are uploaded as a GitHub Actions artifact with a seven-day retention period. The capture test runs before the keyboard workflow that creates temporary test data; it asserts the baseline catalog count is 16 Concepts so screenshots do not silently include keyboard-test fixtures. On narrow screens, the main workspace scrolls within a viewport that ends above the fixed bottom navigation; this prevents the navigation from covering form fields or library content.

**Visual review:** the desktop two-column layout and narrow editor-before-library stack rendered cleanly at the captured sizes in both themes. The original narrow left rail hid all navigation labels and displayed only numeric codes. Although its buttons retained accessible names, the visual labels were not self-describing. Narrow layouts now use a fixed bottom navigation with all five visible labels (Dashboard, Journal, Reports, Playbooks, Settings); desktop retains the persistent left sidebar. The bottom navigation is 68px high, and the main workspace uses a 100vh-minus-navigation scroll viewport.

**Final validation:** CI run [45748056794](https://github.com/Izakami0x/izakami-journal/actions/runs/45748056794) passed all four jobs on commit `e8290082dd389e678b0b17a2fe2747158d3dc4a4`. Frontend: ESLint, TypeScript, 19 Vitest tests, production build, 10 Playwright tests, and npm audit (0 vulnerabilities) passed. Ubuntu backend: 39 passed. Arch Linux userspace-container backend: 39 passed. Windows Server backend: 38 passed, 1 POSIX-only test skipped; Windows application-data ACL check passed. The 12-image artifact was uploaded successfully. The initial screenshot attempt had a strict-locator failure because both hidden tab panels matched; the test was scoped to the active visible panel and the corrected branch-head run passed.

This is a manual visual review of the captured Concept/Playbook screens at the two stated viewport sizes and themes. It is not a review of every future workspace, a native Windows rendering review, or a screen-reader/accessibility sign-off. Manual screen-reader testing and keyboard review of paths not covered by automation remain open. Phase 05 remains open.


## 56. Phase 05 catalog accessibility source review — 2026-11-26

A scoped source-level review inspected the Concept/Playbook React markup, workspace navigation, form controls, status/error feedback, tab semantics, focus behavior, and the existing keyboard E2E workflow.

Verified in source:
- The workspace has a skip-to-main-content link, a labeled primary navigation, a page-level heading that receives focus after workspace navigation, and a theme toggle with a state-dependent accessible name.
- The Concept/Playbook switch uses a named tablist, two tabs with aria-selected, roving tab stops, stable aria-controls targets, and two tabpanels labeled by their corresponding tabs. The inactive panel is natively hidden.
- Concept and Playbook editor fields are wrapped in visible labels; the Concept selection uses a fieldset and legend; list actions use item-specific accessible names.
- Loading and successful-operation feedback use role=status; failures use role=alert.
- The Concept Role select now references its explanatory text with aria-describedby="concept-role-meaning". A Vitest regression verifies the description and accessible names of all editor fields and catalog search controls.

**Validation:** CI run [45749650052](https://github.com/Izakami0x/izakami-journal/actions/runs/45749650052) passed all four jobs on implementation commit f75f21b501b4c4ea1d8d016ac43b78fcb2707c71. Frontend: ESLint, TypeScript, 20 Vitest tests across 3 files, Vite production build, 10 Playwright tests, npm audit (0 vulnerabilities), and 12 screenshot artifact upload passed. Ubuntu backend: 39 passed. Arch Linux userspace-container backend: 39 passed. Windows Server backend: 38 passed, 1 POSIX-only test skipped; Windows application-data ACL check passed. Screenshot artifact ID: 15085465033 (seven-day retention).

**Known limitation:** this is a source-level review plus automated DOM/accessibility-semantic assertions. It does not prove how NVDA announces the controls, state changes, or tab transitions on the owner's Windows 10 setup. API validation errors are currently summarized in a global alert rather than associated with individual fields; field-specific error association remains an accessibility gap to assess against actual validation behavior. Manual NVDA testing and manual keyboard review of uncovered paths remain open. Phase 05 remains open.


## 57. Owner-approved accessibility and verification priority adjustment (D-032) — 2026-11-26

The owner clarified that Izakami Journal is primarily a personal-use application, not a product being prepared for sale or formal accessibility certification. This instruction supersedes earlier Phase 05 notes that treated manual NVDA/screen-reader testing as a required exit gate.

- **Manual NVDA/screen-reader testing is optional and non-gating.** Do not schedule it as a prerequisite for Phase 05 completion or routine release verification. It may be used as a diagnostic if a concrete interaction raises a question; never claim it was run unless it was.
- Keep practical engineering fundamentals: semantic HTML/controls, explicit labels and useful descriptions, keyboard-operable controls, visible focus, and clear status/error feedback.
- Keep automated accessible-name, semantic-relationship, keyboard, and focus regressions where they protect existing workflows. Do not expand these into a broad compliance project without owner approval.
- The current catalog's desktop/narrow and light/dark visual review is recorded separately; this is not a blanket sign-off for future Journal/Dashboard workspaces.
- Prioritize owner workflows: reliable trade entry; stable Trade → Concept → Playbook references; correct workbook-derived calculations; historical retrieval/review; and data integrity/recovery. Follow the workbook and approved decisions rather than inventing convenience features.
- Phase 05 remains open for its actual Concept/Playbook requirements, especially active-versus-historical dynamic references and dependent-view behavior. Phase 06 Trade entry and Phase 07 calculation implementation remain subsequent roadmap work.


## 58. Trade persistence schema foundation — 2026-11-26

A first persistence-schema slice has been added as Alembic migration `0003_trade_records`, with SQLAlchemy models in `backend/app/models.py`:

- `trade`: immutable string UUID primary key, unique positive explicit sequence, workbook-defined user-authored inputs, stable Playbook FK, and application timestamps.
- `trade_concept_presence`: composite Trade/Concept identity, sparse checked/present rows, and stable Concept FK.
- `evidence_link`: at most one URL per Trade and each of the five workbook evidence slots (`WEEKLY_DAILY`, `H4_H1`, `M15`, `ENTRY`, `EXIT`).
- Lookup indexes support date, Playbook, symbol, phase, status, and Concept breakdown queries. Foreign keys use RESTRICT so referenced Trade history cannot be silently orphaned by deleting a Playbook or Concept.

This is schema groundwork only. It does not add Trade creation/read/update APIs, active selection endpoints, Trade UI, validation behavior, or calculations. A fresh database must still start with zero Trade rows. The Phase 05 dependency remains open until new-selection filtering and historical archived-reference resolution are implemented and tested; the complete Trade journal remains Phase 06 work. **Verification:** CI run [45755535878](https://github.com/Izakami0x/izakami-journal/actions/runs/45755535878) passed all four jobs on commit `5ed575bf91859d6bbc0efad9ea1124ffafb6a837`: Ubuntu backend 40 passed; Arch Linux userspace-container backend 40 passed; Windows Server backend 39 passed with 1 POSIX-only skip; frontend ESLint, TypeScript, 20 Vitest tests, Vite build, 10 Playwright tests, and screenshot artifact upload passed. This is CI verification of the migration and current test suite, not native Windows 10 or Arch desktop verification.


## 59. Trade selection and historical reference API foundation — 2026-11-26

The catalog-reference API slice adds:

- `GET /api/trade-options`: active Concepts and Playbooks only, for new Trade selection.
- `POST /api/trade-references/resolve`: resolve a supplied Playbook ID and Concept IDs for historical display, including archived entities. Responses include current names/roles/order and explicit archive flags.
- Resolution uses immutable IDs. Renaming, reordering, archiving, or restoring a catalog entity does not rewrite its identity or historical reference. Unknown IDs and duplicate Concept IDs are rejected.
- The resolver accepts archived entities only because it is a historical-reference resolver. Future Trade creation must use the active-only selection policy and reject archived references at the write boundary.

This is reference API groundwork only. There are still no Trade create/read/update endpoints, Trade UI, workbook input validation, calculations, or persisted Trade records. The resolver does not itself prove that a submitted reference belongs to an existing Trade; the Trade read layer must call it with references loaded from the stored Trade and presence rows. Verification evidence must be added to `TEST_RESULTS.md` before treating this slice as complete.


## 60. Repository-managed manual test scripts — 2026-11-26

Owner instruction: every repeatable manual-test area must have its test procedure represented by a runnable test script committed to this repository. Do not rely on chat-only command snippets as the sole durable test artifact.

- Store manual test scripts under `scripts/manual/`.
- Windows 10 is the primary target; use Windows PowerShell-compatible `.ps1` scripts for owner-run manual/API smoke tests unless a different format is justified by the test environment.
- Each script must explain its purpose through its name/output, identify prerequisites and target endpoint/environment, assert expected behavior (not merely that a command executed), print per-test PASS/FAIL results, summarize totals, and exit non-zero on failure.
- State clearly whether the script is read-only or mutates persistent data. Mutating tests must use isolated/test data where possible and define cleanup/restoration; never leave baseline journal data changed without explicit owner approval.
- Keep manual scripts separate from automated CI tests unless a later owner-approved change integrates them. Do not imply that a manual script ran because it was created.
- Add/maintain a script as each new repeatable manual test is introduced. Update the relevant documentation and record actual execution evidence, environment, commit, expected/actual results, and limitations in `docs/TEST_RESULTS.md`.
- When guiding the owner through manual testing, prefer running the repository script over pasting multi-line commands into an interactive PowerShell prompt. Give exact run instructions and review the observed output before recording a pass.

Current Trade-reference manual scripts:
- `scripts/manual/test_trade_reference_api.ps1` is read-only and covers the active-options baseline, resolver happy path, and invalid-reference/request validation. The owner ran it on Windows 10 and reported all six cases passing after the PowerShell HTTP error-body capture fix. This is owner-run evidence, not CI.
- `scripts/manual/test_trade_reference_archive_lifecycle.ps1` starts a separate FastAPI process with a temporary `IZAKAMI_JOURNAL_DATA_DIR`, verifies Concept/Playbook archive filtering, relationship retention, archived historical resolution, restore behavior, and cleanup, then stops the process and deletes the temporary data directory. It does not use or mutate the owner's live journal database. The owner ran it on Windows 10 and reported 10 passed, 0 failed; only the total was supplied, so record this as owner-reported summary evidence, not independently observed console output. See `docs/TEST_RESULTS.md`.

This standing rule applies to future manual test areas, not only the Trade reference API.

## 61. Owner-run Trade reference archive lifecycle verification — 2026-11-26

The owner reported that `scripts/manual/test_trade_reference_archive_lifecycle.ps1` completed with 10 passed and 0 failed on the native Windows 10 environment. The ten script assertions cover isolated backend startup, seeded C01/PB01 baseline and relationship, Concept archive/filter/historical resolution, Playbook archive/filter/historical resolution, restoration, and final isolated-state verification. The script uses a temporary SQLite data directory and does not touch the owner's live journal database. Only the total was provided, not the individual console output; preserve that evidence limitation in `TEST_RESULTS.md`.

This completes the owner-run manual check of the current Trade-reference archive lifecycle API slice, but it does not close Phase 05 or the roadmap's CI-dependent reference API gate. GitHub Actions remains blocked by the previously confirmed billing issue. Manual execution is not CI evidence, and no Trade CRUD, Trade UI, or calculation functionality is implied by these checks.


## 62. Trade reference acceptance matrix — 2026-11-26

Added `docs/TRADE_REFERENCE_ACCEPTANCE_MATRIX.md` as the traceable acceptance boundary for the Phase 05 Trade-reference foundation and its Phase 06/07 dependencies.

Important constraints:
- The active-only `GET /api/trade-options` and historical `POST /api/trade-references/resolve` endpoints are implemented, but the latest API CI gate remains pending because of the confirmed GitHub Actions billing block. Owner-run manual evidence is recorded separately and does not replace CI.
- The resolver is for historical display/reference integrity only. Future Trade create/update operations must independently reject archived or unknown references; never treat client filtering or the resolver as write authorization.
- Trade Concept-presence tags are not restricted to a Playbook's selected Concept relationships. Workbook behavior permits checked Concepts outside the Playbook as extra tags. The selected Playbook–Concept relationship's Role determines rule/adherence semantics; do not use the legacy global Concept Role for current behavior.
- Historical Trade reads must resolve the IDs actually persisted on the Trade and expose archived indicators; the resolver alone does not implement historical Trade reads or UI.
- D-026 preserves archived Concept relationships and their historical calculation participation. Under owner-approved D-033, an archived Concept still linked to an active Playbook is excluded from the adherence denominator for a **new** Trade until the owner explicitly removes or restores the relationship/Concept. It remains part of historical calculations under D-026.
- The matrix distinguishes implemented API checks from future Trade workflow, UI, and Phase 07 calculation tests. Do not mark future rows complete from schema or endpoint existence alone.

The matrix is planning/traceability documentation, not evidence that Trade CRUD, Trade UI, or calculation behavior has been implemented. D-033 resolves the archived-Concept/new-Trade denominator edge case; implement and test it in Phase 07. Continue only on `sakai-rihito`; follow the README and this document, and keep roadmap/progress/test evidence synchronized.


## 63. Catalog read benchmark — 2026-11-26

`scripts/benchmarks/benchmark_catalog_reads.py` is a diagnostic-only benchmark for the current Concept and Playbook read paths. It seeds deterministic synthetic records in temporary SQLite files, measures the existing `read_concepts` and `read_playbooks` functions, counts SELECT statements, and removes all temporary data on exit. It never uses the configured/live journal database.

Dataset sizes: 16/1, 16/151, 250/100, and 500/250 (Concepts/Playbooks). The script performs three warmups and at least five measured repetitions, reporting median/p95 latency, result counts, SELECT counts, and runtime/platform metadata. No latency threshold is approved; do not declare pass/fail based on elapsed time alone. Expected query shape is one SELECT for Concept reads and at most two for non-empty Playbook reads, independent of catalog size.

The benchmark has not been run merely because the script exists. Record owner-run output and exact environment/commit in `TEST_RESULTS.md`. It measures backend read/materialization only—not HTTP latency, browser rendering, or write performance. Keep the temporary-database isolation and do not alter the user's live journal data.


## Current verification policy (owner-approved 2026-11-26)

GitHub Actions CI is paused by owner direction. Do not trigger CI, treat a CI-only gate as a blocker, or change workflow files to work around the billing issue unless the owner explicitly revises this policy. Prefer repeatable local automated checks on the owner's primary Windows 10 machine; use documented manual checks where automation is impractical. Keep local automated, owner-run manual, historical CI, and not-run evidence clearly separate. A local pass does not prove hosted-runner behavior or cross-platform compatibility. Never describe local verification as CI. Continue to record the exact environment, command/scenario, result, and tested commit when supplied. The owner may resume CI explicitly later.


## 64. Full local backend and lint verification — 2026-11-26

The owner synchronized the Windows 10 checkout to `sakai-rihito` commit `12886327eecb4af519b89a5c71317cb36467f28f`, then ran:

- `python -m pytest backend/tests -v`: **44 passed, 1 skipped** in 8.09 seconds (Windows 10, Python 3.15.2, pytest 8.3.5). The only skip is the POSIX-only permission-semantics test at `backend/tests/test_database_paths.py:72`.
- `python -m ruff check backend`: **All checks passed** (Ruff version not supplied).

Both commands emitted an unrelated editable-install `.pth` warning for a missing `izakami_trade_manager` source path. Both checks completed successfully; the unrelated installation was not modified. These are owner-run local results, not CI. No workflow was triggered. Frontend checks, browser workflows, packaging, hosted runners, and cross-platform verification are not implied. See `docs/TEST_RESULTS.md` and `docs/PROGRESS.md`.

Phase 05 remains open. These backend results do not close the remaining manual keyboard acceptance or downstream unbounded behavior gates, and do not authorize starting Phase 06 before the Phase 05 exit criteria are satisfied.


## 65. Owner-run frontend verification — 2026-11-26

The owner verified the frontend on native Windows 10 using branch `sakai-rihito`, exact tested HEAD `7b3da5fa302130e6702c1b87035d3ce7fe1b4dd5`, with an empty `git status --short` after the checks.

- Targeted stylesheet contrast/focus regression: 1 passed; 12 other Playbooks tests were intentionally skipped by the name filter.
- Full Vitest suite: 20 passed across App (3), Settings (4), and Playbooks (13) test files.
- ESLint: `npm run lint` completed without reported errors or warnings.
- TypeScript: `npm run typecheck` completed without reported errors.
- Production build: `npm run build` succeeded; 31 modules transformed, Vite completed in 951 ms.
- The targeted test's Windows line-ending failure was fixed by normalizing CRLF/CR to LF in the in-memory stylesheet string read by the test. This does not change application CSS or contrast values.
- This is owner-run local evidence, not CI. GitHub Actions remains paused and was not triggered. No Playwright/browser E2E, npm audit, packaging, hosted-runner, or cross-platform result is implied.
- Phase 05 remains open; this verification does not satisfy remaining manual keyboard acceptance or downstream reference/dependent-view requirements.


## 66. Phase 05 exit audit and closure — 2026-11-26

The formal Phase 05 evidence review is recorded in `docs/PHASE_05_EXIT_AUDIT.md`. **Phase 05 is complete** on `sakai-rihito` at reviewed branch head `7871d4377b13ee21f26a201b8ff62e981a0d9dd0`.

The Phase 05-owned Concepts/Playbooks catalog and reference foundation are evidenced: source-faithful baseline; server-generated UUIDs and immutable edit identity; editable roles/fields; archive/restore with retained relationships; no 16/10 cap; large-collection backend/frontend regressions; active-only new-selection options; historical stable-ID resolution including archived entities; representative read profiling; scoped responsive/visual review; and keyboard/accessibility fundamentals. Verification evidence and its limitations are recorded in the exit audit and `TEST_RESULTS.md`.

This closure does **not** close broad D-025 end-to-end behavior. Phase 06 owns Trade CRUD/UI, active-only write-boundary validation, persisted historical reads, and archived indicators. Phase 07 owns the production Decimal calculation engine, reference-vector execution, dynamic Concept contribution/Playbook performance, and D-033 runtime behavior. Phase 08 owns Dashboard/analytics rendering. Backup, import/export, and configuration Merge remain in the dedicated recovery/portability workstream.

GitHub Actions remains paused by owner direction. The audit did not trigger CI or run tests; it reconciled previously recorded local/manual and historical CI evidence. Do not describe the closure as a full-suite run or as end-to-end D-025 completion. Phase 06 is eligible to begin under the roadmap gate policy.

## 67. Owner-authorized one-time integration into main — 2026-11-26

The owner explicitly authorized integrating `sakai-rihito` into `main` after the earlier standing branch-safety rule prohibited all merges and modifications to `main`. This current owner instruction supersedes those earlier prohibitions **only for this specific integration**.

- Scope: integrate the complete current `sakai-rihito` history into `main` once.
- The live GitHub comparison before this authorization was applied showed `sakai-rihito` 534 commits ahead of `main` and 0 commits behind, with `main` as the merge base. Use a fast-forward-only update; do not create a merge commit, rebase, force-push, or rewrite history.
- GitHub Actions CI remains paused by owner direction. Do not trigger CI as part of this integration.
- Before moving `main`, re-check the source and destination refs and require the expected source SHA and destination SHA to match the reviewed values. Abort if either ref moved or the comparison is no longer a clean fast-forward.
- Verify the resulting `main` ref points to the exact integrated source commit and re-compare the branches after the update.
- This is not permission to continue development on `main`, change other branches, or repeat this integration in the future. Continue normal project work only on `sakai-rihito`; obtain explicit owner authorization for any later exception.
- Record the actual source SHA, destination SHA, resulting SHA, method, and verification outcome in `docs/PROGRESS.md`. Do not claim tests or CI passed unless they were actually run.


## 68. Owner-directed Phase 06 branch restriction — 2026-11-26

The owner explicitly directed that all remaining Phase 06 development use **`phase-06` only**, and that **`main` must not be touched**.

- `phase-06` is the sole authorized development branch for the remainder of Phase 06.
- Do not modify `main` in any way. Do not merge, rebase, force-push, rewrite branch history, or modify any other branch.
- This current owner instruction supersedes earlier instructions naming `sakai-rihito` as the sole development branch, but only for the remainder of Phase 06.
- The earlier one-time `sakai-rihito` → `main` fast-forward integration is historical and does not grant permission for any new `main` operation.
- Before each repository change, re-read the current README and this AI Context from `phase-06`; verify the target branch is exactly `phase-06`.
- At the end of Phase 06, stop and request a new explicit owner instruction before changing branches or beginning work in another phase.
- GitHub Actions remains paused. Do not trigger CI or change workflows unless the owner explicitly revises that policy.

This is a branch-safety instruction, not approval to bypass any other scope, test, documentation, or workbook-source requirements.


## 69. Owner-approved incomplete Trade persistence (D-034) — 2026-11-26

The owner approved saving incomplete Trade records, matching the source workbook's permissive Trade Log input rows.

- Missing date, symbol, direction, Playbook, entry price, initial stop, and exit price are SQL NULL, not fabricated placeholder values.
- Those seven fields are required for statistical eligibility. A row missing any one remains excluded from statistics until completed.
- Missing Phase is warning-only and does not independently exclude a complete row.
- Blank Status normalizes to TAKEN; blank Fees/Slippage normalizes to Decimal zero.
- Supplied non-empty invalid enum values and unknown/archived Playbook or Concept references remain rejected at the Trade write boundary. NULL Playbook is allowed only for an incomplete draft.
- Concept presence remains independent of Playbook selected Concepts; extra tags are valid.
- D-020 Decimal/date/time behavior remains binding.
- Forward migration 0004_trade_drafts relaxes relevant Trade column nullability without rewriting 0003_trade_records. Downgrade refuses while incomplete drafts exist.
- Persistence does not imply statistical eligibility. The evaluator and calculations must be separately implemented and tested; calculation behavior remains Phase 07.
- Migration/model/schema regression changes are authored. Owner-run Windows 10 verification: `python -m pytest backend/tests/test_trade_schema.py -v` passed (**2 passed**), including the regression that upgrades a populated `0003_trade_records` database through `0004_trade_drafts` and verifies the existing Trade row is preserved. `python -m ruff check backend` also passed (**All checks passed**). The supplied follow-up output omitted the tested branch/commit SHA and runtime versions; see `docs/TEST_RESULTS.md`. The migration-preservation upgrade-path gate is closed for the tested case. The Trade API regression/lint gate was subsequently closed by owner-run 8/8 API tests and Ruff pass (Sections 72–73). The initial Trade UI is now authored; its frontend verification remains pending. Full backend-suite verification, statistical eligibility evaluation, and downgrade behavior remain pending. Do not claim those areas verified.
- Initial Trade CRUD backend services/routes are implemented in `backend/app/trades.py` and `backend/app/main.py`: POST create (including incomplete drafts), GET list/detail with persisted historical reference resolution and archived flags, and PATCH partial updates. The API validates newly assigned references against active catalogs, persists independent Concept-presence tags and evidence links, applies D-020 Decimal/date/time input rules, and returns a core-field draft-completeness indicator. The targeted API regression and Ruff gate subsequently passed under owner-run local verification (8/8 tests; Ruff `All checks passed`; Sections 72–73).


## 70. Initial Trade CRUD API implementation authored — 2026-11-26

The first Trade workflow backend slice is authored on `phase-06`.

- `POST /api/trades` creates complete records or incomplete drafts with server-assigned immutable UUID and journal sequence.
- `GET /api/trades` and `GET /api/trades/{trade_id}` read persisted Trade fields, Concept-presence tags, evidence links, and current Playbook/Concept labels plus archived indicators.
- `PATCH /api/trades/{trade_id}` updates supplied scalar fields only; supplied `concept_ids` and `evidence_links` replace their respective child collections.
- New/changed references are checked against active Concepts/Playbooks. Existing archived references may remain on an existing Trade when unchanged. Extra Concept tags outside Playbook selections are allowed.
- Decimal inputs are JSON strings and use the shared lossless canonicalizer. Date/time and enum validation follow D-020 and the workbook input contract. Evidence links are restricted to the five workbook slots and HTTP(S) URLs.
- The returned `draft` object reports missing D-034 core fields only. It is not a complete statistical-eligibility evaluator and must not be treated as one.
- API contract and Trade Reference Acceptance Matrix were updated. Automated API tests in `backend/tests/test_trades_api.py` passed 8/8 in the owner-run local follow-up; backend Ruff also passed (Section 73).
- The initial Trade editor/list UI is authored in `frontend/src/TradePage.tsx` and mounted from Journal navigation. Its frontend regression file is `frontend/src/TradePage.test.tsx`; local test execution, lint, typecheck, build, and manual visual/keyboard acceptance remain pending.
- Full workbook eligibility diagnostics, calculation formulas, and dashboard aggregation remain unimplemented. Statistical calculations remain Phase 07.


## 71. Trade API test collection correction — 2026-11-27

The owner's first Windows 10 attempt to run `python -m pytest backend/tests/test_trades_api.py -v` collected zero tests because `backend/tests/test_trades_api.py` used `@pytest.fixture` without importing `pytest`. The same undefined name was reported by `python -m ruff check backend`. Added the missing import on `phase-06`. This is a test-harness correction, not evidence that the API implementation passes. The owner must rerun both commands; API behavior remains unverified until then. The reported editable-install `.pth` warning points to a missing external path and is separate from the collection error; it has not been modified. GitHub Actions remains paused and was not triggered.


## 72. Owner-run Trade API regression tests — 2026-11-27

The owner supplied the post-fix test output for `backend/tests/test_trades_api.py`: all eight named tests reported **PASSED** (8/8). Coverage includes incomplete draft persistence/read, Decimal precision and independent Concept/evidence data, partial PATCH and child-collection replacement, rejection of unknown/archived newly assigned references, historical archived indicators, Decimal/date/time/enum validation, 404/422 behavior, and blank Status/Fees defaults. This is owner-reported local test evidence, not CI. The supplied excerpt omitted the pytest session summary, environment/platform details, branch/working-tree state, and exact tested HEAD SHA; do not infer them. The separate `python -m ruff check backend` result has not yet been supplied, so the Phase 06 API verification gate remains open pending Ruff. GitHub Actions remains paused and was not triggered.


## 73. Trade API local verification gate closed — 2026-11-27

Following the eight passing targeted Trade API tests recorded in Section 72, the owner reported the result of `python -m ruff check backend` as **All checks passed**. The Phase 06 Trade API test-and-lint gate is therefore closed under the owner-approved local-first verification policy. The supplied Ruff message did not include command transcript, runtime/platform details, branch/working-tree state, or exact tested HEAD SHA; do not infer those. The eight passing test cases and Ruff result are owner-reported local evidence, not CI. This closes only the targeted API regression/lint gate. The initial Trade editor/list UI and historical archived-reference indicators have since been authored on `phase-06`; frontend verification and manual responsive/theme/keyboard acceptance remain outstanding. Statistical eligibility and production calculations remain Phase 07. GitHub Actions remains paused and was not triggered.


## 74. Initial Trade Journal UI authored — 2026-11-27

The first API-backed Trade Journal editor/list slice is authored on the sole authorized Phase 06 branch, `phase-06`.

- `frontend/src/TradePage.tsx` is mounted in `frontend/src/App.tsx` under the Journal workspace.
- It loads `GET /api/trades`, `GET /api/trade-options`, and `GET /api/settings`; configured `mistake_tags` are used for the Mistake tag selector.
- It creates new Trade rows/drafts through `POST /api/trades` and edits existing records through `PATCH /api/trades/{trade_id}`.
- Inputs cover workbook Trade fields, independent Concept-presence tags, five evidence URL slots, and notes. Empty fields are sent as null where appropriate; blank Status and Fees preserve backend/workbook defaults.
- New selection options are active-only. An archived Playbook or Concept already referenced by a historical Trade is visibly identified and retained by stable ID during an unrelated edit. Existing archived Concept tags may be removed; archived entities are not offered as new selections.
- The list displays stable journal sequence, current Playbook and Concept labels, status, and the API's seven-core-field draft indicator. The UI explicitly warns that this indicator is not full workbook statistical eligibility.
- Regression tests are authored in `frontend/src/TradePage.test.tsx` and `frontend/src/App.test.tsx` for initial load/empty state, draft payload, archived-reference indicators and retention, backend validation feedback, and Journal navigation.
- **Verification is pending:** no frontend tests, lint, typecheck, build, browser E2E, or manual visual/keyboard checks have been reported for this slice. GitHub Actions remains paused and was not triggered.
- The editor and list now use the approved desktop split view while stacking editor-first at narrower widths. This layout has not yet had manual responsive/theme/keyboard acceptance. Full field-level workbook diagnostics, the live calculation summary, statistical eligibility, and calculations remain unimplemented; do not infer them from the draft flag. Phase 07 owns production statistical eligibility/calculation behavior.


## Current Phase 06 frontend verification note — 2026-11-27

- The owner's first focused Vitest run for `TradePage.test.tsx` and `App.test.tsx` reported **8 passed, 1 failed** (9 total). All four `App.test.tsx` tests passed; four of five `TradePage.test.tsx` tests passed.
- The sole failure was the empty-state test using `toHaveBeenCalledWith("/api/trades")`, which expected a one-argument mock call. The component's `requestJson(url, init?)` calls `fetch(url, init)`, so the runtime mock records a second argument of `undefined`. This is a test assertion mismatch, not evidence of an application/API defect.
- Corrected the test to assert that the expected endpoint URLs were requested without coupling to the optional `RequestInit` argument. The correction is on `phase-06`; owner rerun is pending. No application behavior was changed.
- Do not mark the focused UI test gate passed until the owner supplies a passing rerun. Frontend lint, type-check, full suite, build, and manual UI acceptance remain pending. GitHub Actions remains paused and must not be triggered.


## Current Phase 06 frontend verification update — 2026-11-27

- Owner supplied a successful local Windows PowerShell run from `C:\\Users\\Izakami\\dev\\izakami-journal\\frontend` using Vitest 5.1.1.
- Focused command `npm test -- TradePage.test.tsx App.test.tsx`: **2 test files passed; 9 tests passed** (App 4/4, TradePage 5/5).
- `npm run lint`: **PASS** (ESLint exited successfully).
- `npm run typecheck`: **PASS** (TypeScript `tsc -b --pretty` exited successfully).
- Full `npm test`: **4 test files passed; 28 tests passed** (App 4, SettingsPage 4, TradePage 5, PlaybooksPage 15).
- `npm run build`: **PASS**; Vite transformed 32 modules and emitted the production assets.
- This successful run supersedes the earlier 8/9 first attempt and closes the automated frontend verification gate for the current Trade Journal UI slice under the local-first policy. The supplied output did not include Node version, exact branch/working-tree state, or tested HEAD SHA; do not infer them.
- This automated run did not itself close manual UI acceptance. Subsequent owner-confirmed desktop checks are recorded in Section 75. Mobile/narrow-screen compatibility is out of scope by owner direction. Light-theme review remains pending. This UI slice does not implement full statistical eligibility, workbook warning diagnostics, calculations, or Dashboard analytics. GitHub Actions remains paused and was not triggered.

## 75. Owner-confirmed Phase 06 desktop manual checks — 2026-11-27

The owner confirmed the following manual checks for the Trade Journal UI:

- New Trade opens the editor.
- Tab navigation moves through the form.
- Cancel closes the editor.
- Focus returns to the originating New Trade button.
- Saving an incomplete draft containing Symbol `EURUSD` succeeds; the row appears in the Trade list and is marked as a draft.
- Submitting an invalid value produces visible validation feedback and does not silently discard the entered value.

The desktop layout was previously reviewed from owner-supplied screenshots. The owner explicitly limits the application interface target to PC; mobile and narrow-screen compatibility are out of scope and must not block Phase 06.

**Theme acceptance:** the owner subsequently confirmed that the light theme works. Dark and light theme acceptance is therefore owner-confirmed. No screen-reader/NVDA test result is supplied; do not infer one.

These manual checks supplement, but do not replace, the owner-run local frontend verification recorded above. They do not implement or verify the full workbook statistical-eligibility evaluator, field-level warning diagnostics, production calculations, or Dashboard analytics. Do not close Phase 06 until its complete phase-local exit criteria have been reconciled and evidenced. GitHub Actions remains paused and was not triggered.


## 76. Owner-approved Phase 06 diagnostic / Phase 07 calculation boundary — 2026-11-27

The owner approved the phase boundary after the Phase 06 exit audit:

- Phase 06 implements workbook-derived input validation and deterministic per-record diagnostics: all-statistics exclusions, warning-only conditions, and analysis-specific omissions. It preserves incomplete draft persistence, returns all applicable issues, and presents them at field/record level in the Journal UI.
- Phase 06 does not calculate P/L, R, adherence, or aggregate statistics.
- Phase 07 consumes Phase 06 classifications and owns statistical inclusion, Decimal calculations, Playbook performance/adherence, and Dashboard-facing metrics.
- The existing seven-core-field `draft` indicator is not a full diagnostic or statistical-eligibility result.
- Exclusions include missing workbook-required core fields, stop equal to/wrong side of entry, unresolved Playbook, and missing/non-positive Size in Currency mode.
- Warnings include missing Phase, unconfigured Currency-mode symbol (multiplier fallback 1), no required Playbook rules, and fewer than four Q:T evidence links (EXIT is excluded from the count).
- Missing Entry time is an analysis-specific omission for time-of-day analysis only.
- The workbook formula audit says MAE/MFE inconsistency is warning-only but does not transcribe its exact comparison formula. Verify the source formula before implementing this diagnostic; do not infer or invent it.
- Keep Phase 06 open until its diagnostics API/UI and regression gates are evidenced. Do not start Phase 07 or change branches without a new explicit owner instruction.


## 77. Phase 06 Trade diagnostic implementation authored — 2026-11-27

The first Phase 06 diagnostic slice is authored on `phase-06`.

- `backend/app/trades.py` now derives diagnostics during Trade list/detail serialization using current Settings, instrument configuration, Playbook–Concept selections, and persisted evidence links.
- Implemented exclusions: missing seven workbook-required core fields; direction-sensitive initial-stop equality/wrong-side; missing or non-positive Size in Currency mode.
- Implemented warnings: missing Phase; unconfigured Currency-mode symbol (documented multiplier fallback 1); Playbook with no selected REQUIRED/ANY_OF rule contribution; fewer than four Q:T evidence links. EXIT does not count.
- Implemented analysis omission: missing Entry time omits time-of-day analysis only.
- The response retains the existing `draft` object and adds `diagnostics.exclusions`, `diagnostics.warnings`, `diagnostics.analysis_omissions`, and `diagnostics.has_exclusions`. No P/L, R, adherence, or aggregate calculations are performed.
- `frontend/src/TradePage.tsx` presents diagnostic counts in the journal list and separates exclusions, warnings, and analysis omissions in the selected Trade editor. CSS and frontend presentation tests were added.
- Backend API regression cases were added for the diagnostic classifications, directional stop rules, Currency/R-only size behavior, evidence counting, no-required-rule warning, and list/detail/PATCH recomputation.
- **Verification is pending.** No owner-run backend tests, Ruff, frontend tests, lint, type-check, or build result has been supplied for this implementation. GitHub Actions remains paused and was not triggered.
- Exact MAE/MFE inconsistency formula remains unverified and is intentionally not implemented. Do not claim the complete workbook warning set is finished.


## 78. Stop-equality diagnostic test fixture correction — 2026-11-27

The first owner-run diagnostic API regression run reported 13/14 passing tests. The only failure was a test-data mismatch: the shared fixture's Entry was `1.10000123456`, while the equality test set Initial Stop to `1.10`. These values are unequal, so the diagnostic implementation correctly emitted no stop-side exclusion. Updated the test to set both Entry and Initial Stop to `1.10` for both Long and Short cases. No production validation code changed. The corrected test has not yet been rerun; do not claim the diagnostic backend gate passes until the owner supplies a passing rerun. GitHub Actions remains paused and was not triggered.


## 79. Backend Ruff style correction — 2026-11-27

The owner supplied backend Ruff output identifying `I001` import formatting and `E501` line length in `backend/app/trades.py`. Reformatted the `.models` import block one imported name per line and split the evidence-warning message across adjacent string literals. This is a formatting-only production-source change; diagnostic behavior is unchanged. Corrected Ruff and backend test reruns are pending. GitHub Actions remains paused and was not triggered.


## 80. Phase 06 diagnostic verification reported — 2026-11-27

The owner reports that the corrected backend diagnostic checks passed (Trade API regression module and backend Ruff) and that all requested frontend diagnostic checks passed (focused TradePage/App tests, ESLint, TypeScript type-check, full frontend suite, and Vite production build). Treat these as owner-reported local results, not CI. The supplied status messages did not include full transcripts, exact environment/runtime versions, test counts, branch/working-tree state, or tested HEAD SHA; do not infer them.

The diagnostic API/UI verification gate is reported passed. The exact source-workbook MAE/MFE inconsistency comparison is still not transcribed or verified, so that warning remains intentionally unimplemented. Phase 06 remains open. Do not start Phase 07 or change branches without explicit new owner instruction. GitHub Actions remains paused and was not triggered.


## 81. Source-verified MAE/MFE diagnostic formulas — 2026-11-27

The owner reattached the original source workbook. Read-only inspection of `Trade Log!AN6` confirmed:

- MAE warning: Long when MAE price > MIN(Entry, Exit); Short when MAE price < MAX(Entry, Exit).
- MFE warning: Long when MFE price < MAX(Entry, Exit); Short when MFE price > MIN(Entry, Exit).
- Both are strict comparisons; equality at the boundary is accepted. MAE and MFE are evaluated independently and are warning-only. The workbook's AN formula is first-match, while the app diagnostic contract returns all applicable conditions.
- The source workbook was inspected read-only and was not modified. Implementation and regression coverage are now authored on `phase-06`; owner-run backend verification for this follow-up has since been reported passed by the owner. Do not close Phase 06 until those checks pass and the final exit audit is reconciled.


## 82. MAE/MFE implementation verification reported passed — 2026-11-27

The owner reports that all requested backend checks passed after the source-verified MAE/MFE diagnostic implementation:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS.

Treat these as owner-reported local results, not CI. The owner did not provide full transcripts, test counts, runtime versions, branch/working-tree state, or the exact tested HEAD SHA; do not infer them. This closes the reported backend test/lint gate for the current Phase 06 changes. Frontend source was not changed by the MAE/MFE follow-up; its earlier local test/lint/typecheck/build gate remains the relevant frontend evidence. The complete Phase 06 exit audit is still required before closing the phase. Do not start Phase 07 or change branches without explicit new owner instruction. GitHub Actions remains paused and was not triggered.

## 83. Seven-field exclusion regression added — 2026-11-27

Added parameterized tests in `backend/tests/test_trades_api.py` for all seven workbook-required-for-statistics fields: `trade_date`, `symbol`, `direction`, `playbook_id`, `entry_price`, `initial_stop`, and `exit_price`. Each test case starts from an otherwise complete valid Trade payload, removes exactly one field, verifies the draft still saves (HTTP 201), and asserts exactly the matching `missing_required_*` exclusion is returned. A complete-core-field control case asserts no missing-required-field exclusion appears. This is diagnostic regression coverage only; it does not implement calculations or alter production code. The owner subsequently reported that `python -m ruff check backend`, `python -m pytest backend/tests/test_trades_api.py -v`, and `python -m pytest backend/tests -v` all passed after these tests were added. The full backend suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` because it tests POSIX-only permission semantics. This is owner-reported local evidence, not CI; exact counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied. The seven-field regression gate is reported passed. A direct classifier regression has now been authored for both unresolved and resolved Playbook references. It uses in-memory SQLAlchemy model objects and does not corrupt or bypass the database. Owner-run verification is pending; keep the broad exclusion checklist open until Ruff and backend tests pass. GitHub Actions remains paused; do not trigger CI. Phase 06 remains open and Phase 07 has not started.



## 84. Defensive unresolved-Playbook classifier regression authored — 2026-11-27

Added `test_unresolved_playbook_diagnostic_handles_defensive_missing_reference` to `backend/tests/test_trades_api.py`. The test calls `_trade_diagnostics` directly with in-memory SQLAlchemy model objects: an unresolved non-null Playbook ID must emit exactly the `unknown_playbook_reference` all-statistics exclusion, while supplying the matching Playbook object must not emit that exclusion. The Trade fixture has otherwise complete core fields, a valid phase/time, a non-excluding R-only size, and all four required evidence links so the assertions isolate the defensive branch. No database row is inserted with an invalid foreign key; no SQLite constraints are bypassed or changed. Existing API regression coverage still asserts that unknown Playbook IDs are rejected at create/update boundaries. Test authored on `phase-06`; the owner subsequently reported backend Ruff, the focused Trade API module, and the full backend suite passed. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` because it tests POSIX-only permission semantics. This is owner-reported local evidence, not CI; exact counts, versions, working-tree state, and tested SHA were not supplied. The defensive unresolved/resolved Playbook classifier regression gate is reported passed. The broad exclusion-coverage checklist is closed. GitHub Actions remains paused; Phase 07 has not started.


## 85. Defensive unresolved-Playbook regression verification — 2026-11-27

The owner reports all requested checks passed after adding the direct unresolved/resolved Playbook classifier regression:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS, with one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`).

This is owner-reported local Windows verification, not GitHub Actions CI. Exact pass counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied and are not inferred. The direct classifier regression covers both the unresolved exclusion and resolved control; existing API tests continue to reject unknown Playbook IDs at write boundaries. The broad Phase 06 exclusion-coverage checklist is now closed. Continue with the full Phase 06 requirement-by-requirement exit audit; do not start Phase 07 or change branches without explicit owner instruction. GitHub Actions remains paused and was not triggered.


## 86. Phase 06 exit audit passed — 2026-11-27

`docs/PHASE_06_EXIT_AUDIT.md` records a PASS decision and closes Phase 06. The roadmap status is Complete. The audit covers D-034 draft persistence, Trade CRUD, active-only write-boundary checks, historical archived references, D-020 Trade API input validation, all workbook-derived exclusions/warnings/analysis omissions, deterministic API serialization, Journal UI diagnostic feedback, owner-reported backend/frontend local verification, and owner-confirmed PC desktop/theme acceptance.

Latest backend verification was owner-reported as passed for backend Ruff, the focused Trade API module, and the full backend suite, with one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is local evidence, not CI. Exact pass counts, runtime versions, working-tree state, and tested SHA were not supplied. GitHub Actions remains paused and was not triggered.

Phase 07 has **not** started. It owns statistical inclusion, Decimal calculations/display behavior, Playbook adherence/performance, D-033 runtime behavior, and calculation reference-vector execution. Phase 08 owns Dashboard analytics. Recovery/portability and release work remain separate. Phase 06 is closed. The owner subsequently gave explicit authorization to merge `phase-06` into `main` and create `phase-07`; that handoff is recorded in Section 87. Phase 07 development is authorized only on `phase-07`. Do not modify `main`, `phase-06`, or any other branch during Phase 07. Do not merge, rebase, force-push, or rewrite branch history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.


## 87. Phase 07 branch authorization and handoff — 2026-11-27

The owner explicitly authorized the completed Phase 06 integration and Phase 07 branch creation:

- Phase 06 was integrated into `main` through pull request [#9](https://github.com/Izakami0x/izakami-journal/pull/9), using a normal merge commit (not rebase or force-push).
- Merge commit on `main`: `ce1cc43ed869757d1f3ceef4b582b021d7629a39`.
- `phase-07` was created directly from the updated `main` at that exact commit.
- **Sole authorized Phase 07 development branch: `phase-07`.** Do not modify `main`, `phase-06`, or any other branch during Phase 07. Do not merge, rebase, force-push, or rewrite branch history.
- At Phase 07 completion, stop and ask the owner for explicit instructions before merging or changing branches.

Phase 07 is now active as a workstream, but implementation has not yet begun. Its approved scope is to consume Phase 06 diagnostic classifications, implement statistical inclusion and the Decimal calculation engine, calculate workbook-derived trade metrics and Playbook adherence/performance, implement D-033 runtime behavior, and execute the independent calculation reference vectors. Phase 08 Dashboard rendering remains separate. Follow the workbook, D-020, D-018, D-019, D-025, D-026, D-033, and the literal vectors in `CALCULATION_REFERENCE_VECTORS.md`; never derive expected values from production functions. Keep intermediate financial calculations as exact `Decimal`; do not use binary floats or round intermediate values. GitHub Actions remains paused and must not be triggered. Owner-run local Windows 10 checks and any manual acceptance must be recorded separately from CI.


## 88. Phase 07 first calculation slice authored — 2026-11-27

The owner authorized Phase 07 development on `phase-07`. The backend architecture and the applicable source formula, D-020, validation, and literal V-PL reference-vector documents were inspected before implementation.

- Added `backend/app/calculations.py`, a pure calculation-domain module with no database, ORM, API, or presentation dependencies.
- Added `backend/tests/test_calculations.py` with literal expected-value regression cases for V-PL-01 through V-PL-09.
- Implemented direction-aware risk-per-unit and price movement; R-only risk amount, gross/net P/L and R; Currency-mode risk amount, gross/net P/L and R; Currency multiplier fallback 1; and Win/Loss/BE classification.
- R-only explicitly ignores Size, Fees/Slippage, and instrument multiplier. Currency mode requires positive Size, non-negative Fees/Slippage, and uses a configured positive multiplier or fallback 1.
- The module accepts decimal strings and rejects binary-float inputs; it performs no display rounding or persistence.
- Invalid core calculation inputs (unsupported direction/mode, invalid stop side/equality, non-finite decimals, invalid risk/size/fees/multiplier) raise `ValueError`. Statistical inclusion is not yet connected to Phase 06 diagnostics; callers must not treat this pure function as an eligibility evaluator.
- No ORM/API/frontend integration, excursion/target metrics, adherence, aggregates, or Dashboard rendering were added in this slice.
- Owner-run Windows 10 verification was reported passing at branch HEAD `a67c4e665d302a4cf7b1b5913900bfeb62362b9e`: backend Ruff, focused calculation tests, and the full backend suite passed. The full suite had one expected skip for POSIX permission semantics (`backend/tests/test_database_paths.py:72`). Exact pass counts and runtime versions were not supplied. This is local evidence, not CI. GitHub Actions remains paused and must not be triggered.
- Source implementation commit: `60f127c220821e732eb1354217d3807019be5c2e`. Test implementation commit: `9a130424387cf66e047599cd7078bf1f7c736f9c`.

Continue using only `phase-07`. Do not modify other branches, merge, rebase, force-push, or rewrite history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.



## 89. Phase 07 diagnostics-driven eligibility follow-up — 2026-11-27

- Added a pure `is_statistically_eligible` gate that requires the Phase 06 diagnostics mapping to contain an `exclusions` list and returns eligible only when that list is empty.
- Warning-only diagnostics and analysis-specific omissions do not exclude a Trade from general statistics. The predicate deliberately does not use `draft.is_incomplete` or trust the derived `has_exclusions` convenience flag.
- Added `calculate_trade_if_eligible`, which returns no calculation for excluded Trades and delegates to the pure single-Trade calculation for eligible Trades.
- Currency gross P/L now uses direction-adjusted movement × Size × multiplier, algebraically equivalent to the audited workbook formula but avoiding an unnecessary repeating division before multiplication.
- Regression tests for excluded/warning-only/analysis-omission/malformed diagnostics and a repeating-ratio Currency case passed in the owner's Windows 10 run at `a67c4e665d302a4cf7b1b5913900bfeb62362b9e`, together with backend Ruff and the full backend suite. The full suite had one expected POSIX-permission skip. Exact pass counts and runtime versions were not supplied; this is local evidence, not CI.
- The slice remains pure domain logic; Trade/API serialization integration, time-analysis omission handling, remaining metrics, adherence/D-033, aggregates, and Dashboard rendering remain pending. Dashboard rendering remains Phase 08.
- Continue using only `phase-07`. Do not modify other branches, merge, rebase, force-push, or rewrite history. GitHub Actions remains paused.


## 90. Phase 07 first-slice owner verification — 2026-11-27

The owner reported the following local Windows 10 checks passed against exact branch HEAD `a67c4e665d302a4cf7b1b5913900bfeb62362b9e`:

- `python -m ruff check backend`
- `python -m pytest backend/tests/test_calculations.py -v`
- `python -m pytest backend/tests -v`

The full backend suite had one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. Exact pass counts and Python/Ruff/pytest versions were not supplied. These results are owner-reported local verification, not CI. GitHub Actions remains paused and was not triggered. The first single-Trade calculation and diagnostics eligibility slice is locally verified; end-to-end API/ORM orchestration, analysis-specific omission handling, remaining metrics, adherence/D-033, aggregates, and Phase 08 Dashboard remain open.

Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.



## 91. Phase 07 persisted-Trade calculation orchestration authored — 2026-11-27

- The Phase 07 Trade serialization path now consumes the existing Phase 06 diagnostics for every persisted Trade returned by create, list, detail, and update operations.
- Responses expose `statistical_eligibility.all_statistics` and `statistical_eligibility.time_of_day`. The first is true only when the diagnostics `exclusions` list is empty. The time-of-day flag additionally requires no `time_of_day` analysis omission.
- Responses expose a `calculation` object for eligible Trades and `null` for excluded Trades. The object contains exact Decimal strings for risk per unit, 1R risk amount, gross/net P/L, R multiple, outcome, and value-per-point (null in R-only mode).
- Settings are read from the persisted default Settings profile. Currency calculations use the current configured instrument multiplier; an unconfigured symbol follows the existing warning and multiplier-1 fallback. R-only continues to ignore Size, Fees/Slippage, and instrument multipliers.
- Warning-only conditions do not block calculations. Missing entry time blocks only time-of-day inclusion. Excluded drafts/Trades remain persisted and readable, with no calculation.
- This is serialization-time calculation from current Settings/catalog configuration; no derived values are persisted. Existing Trade CRUD request fields and journal ordering are unchanged.
- API regression tests cover R-only warning-only inclusion/time omission, excluded-record retention, Currency configured multiplier, and unknown-symbol fallback. Owner-reported Windows 10 verification passed backend Ruff, the focused Trade API module, and the full backend suite at exact `phase-07` HEAD `33ebe7943c62fd707a50a840e21b90817d6672ba`; the full suite had one expected skip (`backend/tests/test_database_paths.py:72`, POSIX permission semantics only). This is local evidence, not CI; exact pass counts and runtime versions were not supplied. GitHub Actions remains paused.
- GitHub Actions remains paused and was not triggered. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 92. Phase 07 excursion and target metrics authored — 2026-11-27



## Phase 07 excursion and target metrics authored — 2026-11-27

Added pure Decimal domain functions in `backend/app/calculations.py`:

- `calculate_excursions` calculates direction-aware MAE and MFE in R from the initial stop risk basis, floors adverse/favorable distances at zero, preserves missing excursion inputs as unavailable, and calculates capture only when realized R and MFE are both positive.
- `calculate_target_test` evaluates recorded non-negative MFE values only, counts a target as reached at the inclusive `MFE >= target` boundary, and returns eligible/reached counts, reach probability, and the workbook's optimistic target expectancy formula.
- The target estimate is not a realized-execution backtest and does not establish whether a target occurred before a stop or exit.
- Added literal regressions for V-EX-01, V-EX-02, and V-EX-03 plus missing/zero/negative excursion boundaries and empty target populations.

The new functions remain pure domain logic. They are not yet wired into Trade API serialization, aggregate analytics, or Dashboard presentation. The new tests are authored but have **not** been run by the owner; no Ruff or pytest pass is claimed for this commit. GitHub Actions remains paused and was not triggered. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## Phase 07 excursion and target-test owner verification — 2026-11-27

The owner reports that all requested checks passed locally on Windows 10 PowerShell at exact branch HEAD `e0d366fc9a2223649f73b6b9b0f3108956cbce10`:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_calculations.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS, with one expected skip.

Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is not a failure and is expected on Windows. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI. GitHub Actions remains paused and was not triggered.

The pure Decimal excursion, capture, and MFE-frequency target-test domain functions and their regression tests are now owner-verified. They are not yet integrated into Trade API serialization, aggregate analytics, or Dashboard presentation. Playbook adherence/D-033 and ordered aggregate metrics remain outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 Concept archive interval timestamp — 2026-11-27

Added nullable `concept.archived_at` through Alembic migration `0005_concept_archive_timestamp`. It records the UTC ISO timestamp when a Concept enters its current archived interval; repeated archive requests preserve the original timestamp, and restoring an archived Concept clears it. Existing archived Concepts are assigned the migration timestamp as a conservative boundary: existing Trades remain historical, while Trades created after migration are within the known archived interval. Existing active Concepts retain `archived_at = NULL`. Concept API reads and archive/restore responses expose the field. This is timestamp infrastructure for D-033; the adherence calculation and historical/new-Trade interval classification remain pending implementation and owner verification. No CI was triggered; continue only on `phase-07`.


## Phase 07 Concept archive timestamp — owner verification — 2026-11-27

The owner reports that all requested tests passed locally on Windows 10 PowerShell at exact `phase-07` HEAD `a98b8029f10a435cff16fd6d417273782f2313fd`. The full backend suite passed with one expected skip: `backend/tests/test_database_paths.py:72` — `POSIX permission semantics only`. The skip is platform-specific and expected on Windows; it is not a failure. This verifies the authored Concept archive timestamp lifecycle and migration-boundary regression tests as part of the reported test run. Exact pass counts and Python/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Backend Ruff was not explicitly reported in this verification message and is not marked passed here. Playbook adherence/D-033 runtime behavior remains outstanding.


## Phase 07 Playbook adherence and D-033 implementation status — 2026-11-27

The current implementation now includes `calculate_playbook_adherence` in `backend/app/calculations.py` and per-Trade adherence serialization in `backend/app/trades.py`. It follows the workbook semantics: each selected REQUIRED concept is one rule; all selected ANY_OF concepts form one rule; TAG concepts do not affect adherence; present selected VETO concepts block plan-followed; extra present concepts outside the Playbook selection are counted separately; plan-followed requires nonblank adherence at/above `SettingsProfile.plan_followed_threshold`, zero vetoes, and a blank or `None` mistake tag. A Playbook with no required rules has `rule_adherence = null` and `plan_followed = false`.

D-033 runtime handling uses the current Concept archive interval: for each selected Concept with non-null `archived_at`, a Trade created at or after that timestamp excludes the Concept from its active adherence rule set. A Trade created before the timestamp retains the relationship in its calculation. The Playbook–Concept relationship and historical Trade presence rows are not rewritten. Restoring clears `archived_at`; because the application uses current-configuration recalculation rather than per-Trade snapshots, the restored relationship participates again for all Trade reads, including Trades created during the prior archive interval. This behavior is covered by authored pure and API regression tests.

**Status:** implementation and regression tests authored on `phase-07`; owner execution is pending. The latest implementation is not verified by Ruff or pytest yet. GitHub Actions remains paused and was not triggered. Do not mark Phase 07 adherence/D-033 complete until the owner runs backend Ruff, focused calculation and Trade API tests, and the full backend suite and supplies the tested HEAD. No CI is to be triggered.


## Phase 07 Playbook adherence and D-033 — owner verification — 2026-11-27

The owner reports that backend Ruff, focused calculation tests, focused Trade API tests, and the full backend test suite passed locally on Windows 10 PowerShell at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. The full suite had one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is expected on Windows and is not a failure. The reported checks verify the Playbook adherence evaluator, Trade adherence serialization, and D-033 archive-interval/restore behavior covered by the regression tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. REF-08 and REF-09 / D-033 runtime acceptance are locally verified; Phase 07 remains in progress because ordered aggregates, broader performance metrics, and other remaining Phase 07 gates are outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 ordered equity, drawdown, and streak calculation — authored 2026-11-27

The pure calculation domain now contains `calculate_equity_curve`, which consumes Trade rows in caller-supplied persisted sequence order and returns per-row equity, running peak, monetary drawdown, drawdown percentage, and signed streak. Only rows marked included add net P/L and advance/reset streaks. Excluded rows carry forward prior state; included break-even rows reset streak to zero. Calculations use Decimal without intermediate rounding. Literal vectors V-EQ-01 and V-EQ-02 cover filtered carry-forward and peak recovery. Implementation and tests are authored; owner-run Ruff/pytest verification is pending. This is not API aggregation or Dashboard integration.

## Phase 07 ordered equity/drawdown/streak — owner verification — 2026-11-27

The owner reports that the requested Windows 10 PowerShell verification passed at exact `phase-07` HEAD `0dfe26cc1c78be3d5585e3761edc2ffa67cbf1c6`: `python -m ruff check backend`, `python -m pytest backend/tests/test_calculations.py -v`, and `python -m pytest backend/tests -v`. The full backend suite reported one expected skip at `backend/tests/test_database_paths.py:72` because that test covers POSIX-only permission semantics; this is expected on Windows and is not a failure. This verifies the ordered equity, running peak, drawdown/drawdown percentage, filtered-row carry-forward, and signed win/loss/break-even streak behavior covered by V-EQ-01/V-EQ-02 and the added input-validation tests. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered. Phase 07 remains in progress; broader aggregate metrics, Dashboard analytics/rendering, backup/import/export, and release packaging remain outstanding.


## 93. Phase 07 core aggregate calculation layer authored — 2026-11-27

Added `TradeAggregateInput`, `TradeAggregateMetrics`, and pure `calculate_trade_aggregates` in `backend/app/calculations.py`. The calculator accepts only an already-eligible, fully filtered population in persisted Trade Log order; caller owns Phase 06 eligibility and full Dashboard filter application. It computes trade/win/loss/breakeven counts, win rate, gross/net P/L, profit factor including the workbook's no-loss/en-dash states, average net P/L, average R, return on starting balance, daily win rate, equity/drawdown metrics, and recovery factor. It uses Decimal without intermediate rounding and validates date-only ISO dates and finite Decimal P/L/R inputs. Empty rates/averages are null; recovery factor is null when maximum drawdown is zero because the denominator is undefined. No API or Dashboard integration is claimed.

Regression tests for the mixed-outcome aggregate fixture, profit-factor special states, recovery factor, daily win rate, empty population, and invalid inputs are authored but have **not** been run by the owner. GitHub Actions remains paused and was not triggered. Continue only on `phase-07`; no other branch may be modified.


## 94. Phase 07 core aggregate calculation — owner verification — 2026-11-27

Owner-reported local Windows 10 PowerShell verification at exact `phase-07` HEAD `bd5bedbf7b19d96d00664a21b599ffcab6643731`: the owner reports all requested tests passed. The full backend suite reported one expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This platform-specific skip is expected on Windows and is not a failure. The supplied message did not include individual command transcripts, pass counts, or runtime versions, so those details are not inferred. This is local owner-reported evidence, not GitHub Actions CI; CI remains paused and was not triggered.

This verifies the authored pure `calculate_trade_aggregates` domain function and its aggregate regression tests as reported by the owner. The exact individual commands were not included in the supplied message; do not claim specific Ruff or focused-test commands beyond the reported all-tests-passed result. The implementation still accepts an already-eligible, fully filtered Trade population in persisted order; caller-side Phase 06 eligibility and full Dashboard filter application remain integration responsibilities. No Trade API aggregate integration or Dashboard rendering is verified by this result. GitHub Actions remains paused. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 95. Phase 07 persisted Trade aggregate API — authored 2026-11-27

Added `read_dashboard_aggregates` and `GET /api/dashboard/aggregates` on the authorized `phase-07` branch. Optional query filters are `playbook_id` (stable ID), `from_date`, `to_date` (inclusive ISO dates), `phase` (`BACKTEST` / `FORWARD_TEST`), and `status` (`TAKEN` / `MISSED`). The core population applies all five dimensions together, matching the workbook's `tl_inc` semantics. The query retains ascending persisted Trade sequence; each selected record is serialized through the existing Phase 06 diagnostics/calculation path; only records with `statistical_eligibility.all_statistics = true` enter the aggregate calculator. Decimal outputs are returned as strings. The endpoint uses current Settings starting balance.

Regression tests cover valid/invalid record inclusion, mixed win/loss/breakeven metrics, inclusive dates, all optional filters, and invalid date/phase inputs. The implementation and tests were subsequently owner-verified locally on Windows 10 at exact HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`; see the immediately following owner-verification record. GitHub Actions remains paused and was not triggered. This is a core aggregate endpoint only: do not imply full Dashboard KPI/table coverage, exception-population tables, per-entity breakdowns, or frontend rendering. Continue only on `phase-07`; no other branch may be modified.


## Phase 07 persisted Trade aggregate API — owner verification — 2026-11-27

The owner reports that the Windows 10 PowerShell verification passed at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS, with one expected skip.

Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is platform-specific and expected on Windows; it is not a failure. The run verifies the persisted `GET /api/dashboard/aggregates` service/route and its API regressions, including combined filters, statistical eligibility, persisted sequence order, and aggregate outputs. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered.

The core persisted aggregate API verification gate is now closed. Phase 07 remains in progress: remaining workbook Dashboard metric families, date-range-only comparison populations, per-entity breakdowns, and related acceptance work remain outstanding; Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.



## 96. Phase 07 Dashboard risk/reward and target-test API — authored 2026-11-27

Extended `GET /api/dashboard/aggregates` with workbook rows 19–33 analytics. The same combined `tl_inc` filter population and Phase 06 all-statistics eligibility gate are used; missing entry time remains an analysis-only omission and does not remove a Trade from these metrics.

The response's `metrics.risk_reward` includes average winner/loser R, realized reward/risk, average MAE/MFE for winners and losers, average winner capture, losing-trade MFE ≥1R ratio, winning-trade MAE ≥0.5R ratio, count with both excursions recorded, and total eligible Trade count. Recorded MAE/MFE prices are converted to R using each Trade's initial entry-stop risk basis through the existing pure `calculate_excursions` function. The two threshold ratios use their exact workbook denominators (losers with numeric MFE; winners with numeric MAE) and neutral non-temporal meanings; do not claim event order.

The response's `metrics.target_tests` includes the workbook's five initial target rows (1R, 1.5R, 2R, 3R, 4R), eligible numeric-MFE count, reached count, reach probability, and optimistic expectancy `P(reach) × target − (1 − P(reach)) × 1R`. These are current workbook defaults; user-editable target persistence/UI is not implemented in this slice. The estimate is not realized-execution expectancy and does not prove target-before-stop ordering.

Pure calculation and API regression tests have been authored, including missing-data denominators, positive/negative excursion thresholds, empty target populations, and literal target expectancy values. **Status: AUTHORED; NOT RUN / NOT VERIFIED.** Do not claim Ruff or pytest success until the owner supplies Windows 10 output and exact HEAD. GitHub Actions remains paused. Continue only on `phase-07`; Dashboard rendering remains Phase 08.


## 97. Dashboard risk/reward and target API partial verification — 2026-11-27

Owner supplied Windows 10 PowerShell output: calculation tests passed 78/78; Trade API tests reported 33 passed and one failed. The only failure was a string-format expectation mismatch: actual target expectancy was `"0.0"` while the test expected `"0"`. The API serializes Decimal values with fixed-point `format(value, "f")`; the test expectation was corrected to `"0.0"` without changing production behavior. The supplied output did not include the tested HEAD, Ruff result, or full backend-suite result. Therefore this Dashboard risk/reward and target-test API slice remains **NOT VERIFIED** until the owner reruns the checks against the corrected commit and supplies the exact HEAD. Python 3.15.2 and pytest 8.3.5 were shown in the supplied output. A stale editable-install `.pth` warning referenced a missing path under `E:\\Downloads\\...`; it did not block the displayed test runs. GitHub Actions remains paused. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 98. Dashboard risk/reward and target-test API — owner verification — 2026-11-27

The owner supplied the exact tested Windows 10 PowerShell HEAD: `8139f8910213358dbb12afb3ae4a9fdb83b2a326` on the authorized `phase-07` branch. The complete backend test suite passed: **159 passed, 1 skipped, 0 failed**. The single skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows and not a failure.

This verifies the Dashboard risk/reward and target-test API implementation and its regression tests as part of the full backend suite, including the corrected fixed-point Decimal expectation. This is owner-run local pytest evidence, not CI. GitHub Actions remains paused and was not triggered. The supplied verification did not include a Ruff result; do not mark Ruff passed for this checkpoint. Phase 07 remains in progress: remaining execution/behavior metrics, date-range-only comparison populations, and per-entity breakdowns remain outstanding. Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 99. Phase 07 Dashboard execution and behaviour API — authored 2026-11-27

Added pure `calculate_execution_behavior` and integrated it into `GET /api/dashboard/aggregates` under `metrics.execution_behavior`. The source workbook mapping is Dashboard rows 36–68:
- KPIs: configured adherence target and below-target flag, average recorded rule adherence, plan-followed share/count, day win rate, maximum win/loss streak, days/weeks traded, average and maximum daily/weekly trade counts, days/weeks over configured limits, best/worst day net P/L, winning/losing days, mistake-tagged Trades, four-link screenshot evidence, veto presence, Backtest/Forward-test counts, and current signed streak.
- Comparison tables: plan-followed vs. not-followed, four workbook adherence bands (100% uses >=0.9999; 75–99%, 50–74%, below 50%), and per-configured-mistake-tag performance.
- The input population is the same fully combined date/Playbook/Phase/Status filtered population and Phase 06 all-statistics eligibility gate as core aggregates. Sequence-based streaks retain persisted Trade order. Daily buckets use calendar dates; weekly buckets start Monday. Settings mistake tags and max daily/weekly trade limits are read from current persisted Settings.
- Missing adherence and plan-followed values remain unavailable and are not silently converted into adherence observations. Empty comparison rows return zero count and null metrics.

Regression tests were added for pure calculation boundaries and API response integration. **Status: OWNER-VERIFIED by full backend pytest at exact HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e` (161 passed, 1 expected POSIX-only skip).** Ruff was subsequently confirmed clean by the owner: `python -m ruff check backend` — `All checks passed!`. GitHub Actions remains paused and was not triggered. Date-range-only comparison populations, per-entity breakdowns, and Dashboard rendering remain outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 100. Phase 07 Dashboard execution and behaviour API — owner verification — 2026-11-27

The owner reports that the full backend pytest suite passed on Windows 10 PowerShell at exact authorized `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: **161 passed, 1 skipped, 0 failed**. The one skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.

This closes the pytest verification gate for the Dashboard execution/behaviour API extension described in section 99. The passing full suite covers the pure calculation tests and API integration tests along with the existing backend regression suite. The owner previously supplied Ruff output showing one fixable import-order issue in `backend/app/trades.py`; the recommended `ruff --fix` and clean rerun were not included in the subsequent report. The owner subsequently supplied the clean post-fix result: `python -m ruff check backend` — **All checks passed!** The editable-install `.pth` warning referenced a missing legacy path under `E:\\Downloads\\...`; it did not prevent Ruff from running and is separate from the lint finding.

This is owner-run local Windows 10 pytest evidence, not CI. GitHub Actions remains paused and was not triggered. The date-range-only comparison populations, per-entity breakdowns, and Dashboard rendering remain outstanding. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## Phase 07 execution/behaviour verification correction — 2026-11-27

The owner subsequently supplied the clean post-fix Windows 10 PowerShell result at exact tested code HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: `python -m ruff check backend` — **All checks passed!**; `python -m pytest backend/tests -v` — **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). This supersedes earlier statements that clean Ruff evidence was unavailable. The only local `backend/app/trades.py` diff was the Ruff import-order correction; the remote branch already contained that exact ordering. The owner discarded the duplicate local diff and pulled the documentation updates with `--ff-only`, confirming a clean local working tree at documentation branch HEAD `f8f13161d785aba9cd9e01d9de4d0bfe563abdca`. Test evidence remains tied to code HEAD `4acd65c3...`, not later code changes. A stale editable-install `.pth` warning referenced a missing legacy source path and did not block either check. These are owner-run Windows 10 results, not CI; GitHub Actions remains paused and was not triggered. Date-range-only comparison populations and per-entity breakdowns remain outstanding; Dashboard rendering remains Phase 08.


## Phase 07 date-range-only Dashboard comparison populations — authored 2026-11-27

Implemented the workbook's three intentional filter exceptions in `GET /api/dashboard/aggregates` under `metrics.date_range_comparisons`:

- `playbooks`: one row for every configured Playbook, in display order, including archived historical Playbooks and zero-trade Playbooks. Rows are grouped by immutable Playbook ID; each includes name/archive state, trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, t-statistic, and workbook verdict.
- `phases`: fixed Backtest and Forward-test rows.
- `statuses`: fixed Taken and Missed rows; stored blank status is normalized to Taken.

The comparison input is filtered by the inclusive From/To dates only and then by Phase 06 `all_statistics` eligibility. The selected Playbook, Phase, and Status filters do not affect these three tables. Missing Phase is warning-only: it remains in Playbook and Status comparisons but naturally matches neither Phase row. Missing adherence is omitted from the adherence average, not treated as zero. Empty groups return zero trades and null numeric metrics; Playbooks return the workbook's `No trades yet` verdict.

The Playbook verdict preserves the Playbooks-sheet logic: fewer than `SettingsProfile.min_trades_playbook` trades is `Too early (n/min trades)`; otherwise positive average R plus profit factor greater than 1 (or the workbook's nonnumeric special state) is positive edge, with t-stat >= 2 marked significant. The t-stat uses sample variance and remains unavailable for fewer than three trades or zero variance. Phase/Status rows use `SettingsProfile.min_trades_breakdown` for the `low sample` flag. Decimal values are serialized as fixed-point strings; undefined values are null. All configured Playbooks are included dynamically, consistent with D-025; archived Playbooks remain available for historical calculations under D-026.

The pure calculator and API regressions are authored. **Owner-run Ruff and pytest verification is pending**; GitHub Actions remains paused and was not triggered. This slice does not implement the remaining instrument, direction, concept, session, weekday, or entry-hour breakdowns. Dashboard rendering remains Phase 08.


This entry supersedes earlier Phase 07 status lines that described the Playbook/Phase/Status date-range-only tables as unimplemented. It does not supersede the outstanding per-entity breakdown or Dashboard-rendering work.


## 2026-11-27 verification handoff — Dashboard date-range comparison assertion

The owner supplied Windows 10 output for `python -m pytest backend/tests/test_trades_api.py -v`: **35 passed, 1 failed**. The failure is in `test_dashboard_aggregates_include_only_eligible_trades_in_journal_order`; its exact `metrics` dictionary assertion predates `metrics.date_range_comparisons`. The endpoint now returns that additional independent metric family. The dedicated API tests for filter-independent date-range comparisons and missing-Phase population semantics passed in the same run. The test has been corrected to pop the date-range comparison field, assert its three expected groups (`playbooks`, `phases`, `statuses`), and then retain the original exact assertion for core metrics. This is a test-only correction; production behavior was not changed. **The correction has not been run by the owner.** Require Ruff, focused calculation tests, focused Trade API tests, and the full backend suite at an exact `phase-07` HEAD before recording verification. The supplied run did not include `git rev-parse HEAD`; do not infer the tested commit. The stale editable-install `.pth` warning did not block pytest. GitHub Actions remains paused and must not be triggered. Continue only on `phase-07`; do not modify any other branch, merge, rebase, force-push, or rewrite branch history.


## 2026-11-27 Ruff verification handoff — import ordering

The owner supplied `python -m ruff check backend` output with one `I001` error in the import block of `backend/app/trades.py`; Ruff marked it fixable. The import block has been reordered in a follow-up commit on `phase-07`. This is a source-only import-order correction; no runtime logic changed. **No clean post-correction Ruff result has been supplied.** The owner must rerun `python -m ruff check backend`, followed by focused calculation tests, focused Trade API tests, and the full backend suite, and provide the exact tested HEAD. Do not infer that the original failing Ruff run was on the latest commit because the transcript omitted `git rev-parse HEAD`. The stale editable-install `.pth` warning is separate from Ruff's I001 result. GitHub Actions remains paused and must not be triggered; continue only on `phase-07`.


## Phase 07 date-range-only Dashboard comparison verification — 2026-11-27

Owner-run Windows 10 PowerShell verification was completed against local code based on exact authorized branch HEAD `74086cfca32a4451ed6e8b6ea57b55c6ab16c65f`. The owner reports that the requested Ruff, focused calculation tests, focused Trade API tests, and full backend test suite all passed. The supplied full-suite summary is **167 passed, 1 skipped, 0 failed** (11.76 seconds). The single expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only, expected on Windows. The supplied `git status --short --branch` showed only the Ruff-generated import-order change in `backend/app/trades.py`; therefore the test evidence applies to the working tree based on that HEAD with this source-only import correction, not to the pristine commit alone. The correction changes import ordering only and has no runtime behavior impact.

This closes the owner-verification gate for the date-range-only Playbook/Phase/Status comparison populations and their corrected API assertion. Ruff and pytest evidence is owner-run local Windows 10 evidence, not CI. GitHub Actions remains paused and was not triggered. The comparison slice is verified; remaining Phase 07 per-entity breakdowns (instrument, direction, concept, session, weekday, and entry hour) remain outstanding. Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 101. Phase 07 per-entity Dashboard breakdowns — authored 2026-11-27

Added the pure calculate_dashboard_entity_breakdowns calculation and integrated it into GET /api/dashboard/aggregates as metrics.per_entity_breakdowns. The response contains instrument, direction, Concept contribution, session, weekday, and entry-hour collections.

- Instrument rows follow the configured Settings instrument list and display order, including empty configured symbols. Matching uses the D-025 normalized symbol key. Unconfigured symbols remain part of overall statistics but are not emitted as configured-instrument rows.
- Direction rows are fixed LONG and SHORT.
- Concept contribution is generated for all configured Concepts, including archived Concepts. Present and not_present populations preserve the workbook's TRUE / <>TRUE complement semantics. Each side reports count, win rate, and average R; the difference is present average R minus not-present average R. A low-sample flag is emitted when either side is below min_trades_breakdown, including an empty side. The comparison is observational, not causal.
- Session rows use configured ascending Settings start hours and the Trade's local entry hour. Exact start-hour boundaries belong to the new session.
- Weekday rows use the date-only Trade date, Monday through Sunday. Entry-hour rows cover all 24 hours.
- All breakdowns use the combined Dashboard filter population and Phase 06 all_statistics eligibility. Session and entry-hour groups additionally require Phase 06 time_of_day eligibility. Weekday groups use the date-only Trade date and include statistically eligible Trades with missing entry time. Missing entry time does not exclude the Trade from instrument, direction, Concept, weekday, or core metrics.
- Standard categorical rows report trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, and low-sample flag. Empty groups return zero trades and null numeric metrics. Decimal values, including nested Concept metrics, serialize as fixed-point strings.

Pure calculation and API regressions are authored in backend/tests/test_calculations.py and backend/tests/test_trades_api.py. **Status: AUTHORED; NOT RUN / NOT VERIFIED.** Do not claim Ruff or pytest success. Required owner-run Windows 10 checks: backend Ruff, focused calculation tests, focused Trade API tests, and the full backend suite, with exact tested HEAD. GitHub Actions remains paused and was not triggered. This section supersedes earlier Phase 07 status statements that list these six breakdowns as unimplemented; they are now authored, but remain unverified. Dashboard rendering remains Phase 08. Continue only on phase-07; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 102. Phase 07 per-entity Dashboard breakdowns — owner verification — 2026-11-27

The owner supplied Windows 10 PowerShell verification at exact authorized `phase-07` HEAD `28a42353ba81928b32b0d1f70ee4276759c83de1`. The full backend pytest suite passed: **170 passed, 1 skipped, 0 failed** in 11.47 seconds. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows. The supplied `git status --short --branch` showed a clean working tree on `phase-07` tracking `origin/phase-07`; the reported HEAD matches the remote branch head.

This verifies the per-entity Dashboard breakdown calculation/API regressions at that exact HEAD. The supplied message did not include backend Ruff output, so Ruff is not marked passed at this checkpoint. This is owner-run local evidence, not CI; GitHub Actions remains paused and was not triggered. Phase 07 remains in progress: do not treat this slice's passing test suite as completion of the entire phase or of the complete calculation-reference-vector exit gate. Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 103. Phase 07 core Dashboard profitability/statistics — authored 2026-11-27

The pure Decimal aggregate calculator and persisted `GET /api/dashboard/aggregates` response now include the Dashboard rows 9–15 metrics: average win, average loss magnitude, payoff ratio, currency expectancy, largest win/loss, loss rate, sample standard deviation of R, signed Dashboard t-statistic, and MinSample count/status. The MinSample value is read from `SettingsProfile.min_trades_playbook` (default 30).

Important workbook semantics:
- Average win uses positive net P/L only; average loss is returned as a positive magnitude from negative net P/L only. A missing outcome side yields zero.
- Payoff ratio is average win / average loss magnitude; when average loss is zero the source displays an en dash.
- Expectancy is win rate × average win − loss rate × average loss. Break-even Trades remain in the total denominator but in neither win nor loss counts.
- Largest win/loss are MAXIFS/MINIFS over the entire filtered included population, not winner/loser-only subsets. The empty source-formula result is zero.
- Standard deviation is sample STDEV (n−1). Dashboard t-stat is signed and returns numeric zero below two Trades or at zero sample SD. Do not unify it with the separate Playbook comparison t-stat behavior.
- Dashboard sample indicator is count / MinSample and count >= MinSample. This is sample-size context, not a reliability guarantee.

Regression tests are authored for V-FL-03 and V-ST-01–03, mixed outcome formulas, empty states, and API filter exclusion behavior. Exact source formulas were read from the supplied workbook without modifying it and transcribed into `WORKBOOK_DASHBOARD_AUDIT.md`.

**Status:** authored; owner verification pending. Required owner-run Windows 10 checks: backend Ruff, focused calculation tests, focused Trade API tests, and full backend suite at exact `phase-07` HEAD. GitHub Actions remains paused and was not triggered. Dashboard rendering remains Phase 08. Continue only on `phase-07`; no other branches, merges, rebases, force-pushes, or history rewrites.


## 104. Phase 07 Dashboard profitability/statistics — partial owner verification and test correction — 2026-11-27

The owner supplied Windows 10 PowerShell output using Python 3.15.2 and pytest 8.3.5:

- `python -m pytest backend/tests/test_calculations.py -v`: **96 passed, 0 failed**.
- `python -m pytest backend/tests/test_trades_api.py -v`: **37 passed, 1 failed**.

The sole API failure was `test_dashboard_largest_win_and_loss_ignore_trades_outside_full_filters`. The expected extrema were `"120"` and `"-80"`, while the endpoint returned `"120.0"` and `"-80.0"`. The response values preserve the Decimal exponent through the existing fixed-point serializer (`format(value, "f")`); the values and filter population were numerically correct. This is a test expectation mismatch, not a production calculation defect. The regression expectations were changed to `"120.0"` and `"-80.0"` in test-only commit `19f8e74c5a26b2185b91c962ccb488eec8fcb6a7`. No production code or API serialization behavior was changed.

The owner-supplied output did not include `git rev-parse HEAD`, so the exact tested local commit is unknown and must not be inferred. The test-only correction has not yet been run by the owner. Ruff and the full backend suite were not included and remain unverified for this slice. Required next checks on the updated `phase-07` branch: backend Ruff, focused calculation tests, focused Trade API tests, full backend suite, and exact HEAD/status output. The editable-install `.pth` warning referenced a missing legacy source path; it did not prevent these displayed pytest modules from running. GitHub Actions remains paused and was not triggered. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 105. Phase 07 core Dashboard profitability/statistics — owner verification — 2026-11-27

**Branch:** `phase-07`  
**Exact tested HEAD:** `56fd1cdc05bf052617cb3eb886dbc0a5912672a5`  
**Environment:** Windows 10, PowerShell; Python 3.15.2; pytest 8.3.5.  
**Remote confirmation:** GitHub comparison reports this exact commit is identical to the current `phase-07` branch head (0 ahead / 0 behind).

Owner-supplied results:

- `python -m pytest backend/tests/test_calculations.py -v`: **96 passed, 0 failed**.
- `python -m pytest backend/tests/test_trades_api.py -v`: the earlier focused run had **37 passed, 1 failed** because the expected Decimal strings omitted the serializer's trailing `.0`. The test-only expectations were corrected in the branch. The subsequent full backend suite passed, so the corrected regression is included in the passing full-suite result; a separate successful focused-module transcript was not supplied.
- `python -m pytest backend/tests -v`: **181 passed, 1 skipped, 0 failed** in 11.83 seconds.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.
- Backend Ruff: **not supplied / not verified** for this checkpoint.
- Git working-tree status: **not supplied**; do not infer cleanliness.
- GitHub Actions: paused by owner direction and not triggered.

The full backend suite closes the owner-run pytest verification gate for the core Dashboard profitability/statistics slice, including the corrected largest-win/largest-loss API regression. This is owner-run local Windows 10 evidence, not CI. The editable-install warning references a missing legacy source path under `E:\\Downloads\\...`; it did not prevent pytest from running. Do not claim Ruff passed or that the working tree is clean. Phase 07 remains in progress: complete the remaining exit-criteria and reference-vector audit before considering phase closure. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 106. Phase 07 calculation reference-vector audit — authored 2026-11-27

A source-to-test traceability index is recorded in `CALCULATION_REFERENCE_VECTORS.md`. The audit identified and added direct regression coverage for: (1) V-AG-02 row-by-row equity, peak, drawdown, and streak outputs; (2) all eight V-FL-04 local session boundary times; and (3) V-ST-05 negative-mean signed t-stat = -2, absolute magnitude = 2, and the Playbook `No edge / negative` verdict. The later filtered-equity sequence fixtures are uniquely named V-EQ-01/V-EQ-02 to avoid colliding with the original V-AG-01/V-AG-02 aggregate vectors. The three new tests have not been owner-run. The previous full backend pass (181 passed, 1 expected Windows skip) applies to code HEAD `56fd1cdc05bf052617cb3eb886dbc0a5912672a5`, before these audit tests were added. Require owner-run backend Ruff and full pytest on the updated exact `phase-07` HEAD. Keep the vector audit open until results and traceability are reviewed. GitHub Actions remains paused; work only on `phase-07`, with no merge, rebase, force-push, or history rewrite.


## 107. Phase 07 reference-vector audit — owner verification — 2026-11-27

**Branch:** `phase-07`  
**Exact tested HEAD:** `ef04f1729134482c4137926f4c796411c039a5aa`  
**Environment:** Windows 10, PowerShell.  
**Owner-reported full backend suite:** **184 passed, 1 skipped, 0 failed** in 12.20 seconds.  
**Expected skip:** `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.

The owner confirmed `git rev-parse HEAD` equals the exact remote `phase-07` branch head. The complete backend pytest suite therefore verifies the three latest direct vector-audit regressions at this exact branch tip: V-AG-02 row-by-row equity/peak/drawdown/streak, V-FL-04's eight local session boundaries, and V-ST-05's negative signed t-stat and Playbook verdict. This supersedes the earlier statement that these three tests were awaiting owner verification.

The supplied message did not include a Ruff result or `git status --short --branch`; neither is marked verified, and working-tree cleanliness is not inferred. This is owner-run local Windows 10 evidence, not CI. GitHub Actions remains paused and was not triggered. The Phase 07 vector-audit pytest gate is closed for the current tested HEAD, but Phase 07 itself remains in progress until all remaining exit criteria are reviewed. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 108. Phase 07 working exit audit — 2026-11-27

The working requirement-by-requirement audit is recorded in `docs/PHASE_07_EXIT_AUDIT.md`. Current branch HEAD during that audit was `b90575e6732cbc8742aa678bad15c513c8554b2b`; the latest owner-tested code HEAD remains `ef04f1729134482c4137926f4c796411c039a5aa`, with only documentation commits after that code HEAD. The owner reports the full backend suite at the tested code HEAD passed: **184 passed, 1 expected POSIX-permission skip, 0 failed**. Ruff was not included in the supplied result and remains unverified; working-tree cleanliness is not inferred.

The source workbook was re-opened read-only. One Phase 07 parity gap was found: `Dashboard!E29:E33` are five editable target inputs (defaults 1, 1.5, 2, 3, 4 R), but the Dashboard aggregate API currently hardcodes those defaults and cannot accept or persist edited values. The pure target calculator rejects target values <= 0, while the workbook cells have no exposed data-validation rule. The recommended resolution is to persist five configurable positive Decimal targets in Settings, with the workbook defaults and row positions. This requires owner approval before schema/validation changes; do not implement until approved.

The workbook audit also contained an incorrect sentence describing five adherence bands. The source cells Dashboard rows 52–55 define four bands; implementation and tests already use the correct four bands. `docs/WORKBOOK_DASHBOARD_AUDIT.md` has been corrected.

**Phase 07 is not closed.** The current full-suite pytest gate is closed for the implemented calculation/API slice, but the editable-target workflow must be resolved, implemented, and tested, and Ruff must be verified against the updated implementation. Dashboard rendering remains Phase 08; backup/import/export and release packaging remain later-phase work. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.


## 109. Owner-approved dynamic MFE target ladder — 2026-11-27

The owner approved a dynamic MFE-derived target ladder, superseding the fixed-five persisted Settings proposal in section 108. Preserve the five workbook defaults: 1R, 1.5R, 2R, 3R, 4R. From the current combined date/Playbook/Phase/Status Dashboard filter population after Phase 06 all_statistics eligibility, find the highest recorded non-negative MFE R and append every missing whole-number target from 5R through floor(maximum MFE R). Sort ascending and deduplicate. A 7.76R Trade adds 5R, 6R, and 7R; a 6.4R maximum adds 5R and 6R. Use MFE, never realized/closed R. Missing/negative MFE does not generate targets. Recalculate the existing target-test statistics for every target; preserve inclusive reach (MFE >= target) and optimistic expectancy semantics. The list is derived per response, not persisted in Settings; no database migration or Settings API change is required. Higher targets remain while the Trade that established the maximum remains in the selected population; changing Dashboard filters may change the generated ladder.

Implementation is authored on phase-07: pure generate_target_ladder helper plus aggregate API integration and focused unit/API regressions. **Not owner-verified yet.** Require Windows 10 Ruff, focused calculation tests, focused Trade API tests, full backend suite, exact HEAD, and working-tree status. GitHub Actions remains paused. Continue only on phase-07; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 110. Dynamic MFE target ladder — owner verification — 2026-11-27

## 2026-11-27 — Dynamic MFE target ladder owner verification

**Branch:** `phase-07`  
**Exact tested commit:** `bcea8e77deb0e7931548ea99162a853fa78367cf`  
**Environment:** Owner-run Windows 10 PowerShell.  
**Working-tree qualification:** The owner tested this commit with one local, uncommitted import-order-only change in `backend/app/calculations.py` (Ruff I001 correction: `ROUND_FLOOR, Decimal, InvalidOperation`). The working tree was not clean; this source-only change does not alter runtime behavior. The reported HEAD was `bcea8e77deb0e7931548ea99162a853fa78367cf`, tracking `origin/phase-07`.

Owner-supplied results:
- `python -m ruff check backend`: **All checks passed**.
- `python -m pytest backend/tests -v`: **190 passed, 1 skipped, 0 failed** in 19.15 seconds.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.
- `git diff --check`: passed (no output).
- `git status --short --branch`: `## phase-07...origin/phase-07` with only `M backend/app/calculations.py`.
- The diff contains only the Ruff import-order correction; no calculation logic changed.

The full backend suite includes the dynamic MFE-derived target-ladder calculation and API regressions. This closes the owner-run full-backend pytest and Ruff verification gates for the implementation at this commit plus the stated local import-order correction. Focused module results were not separately supplied in the transcript and are not independently claimed here. This is local Windows 10 evidence, not CI. GitHub Actions remains paused and was not triggered. Phase 07 remains open pending a complete exit-criteria review; this verification alone is not a phase-closure decision. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.


## 111. Phase 07 current implementation and verification state — 2026-11-27

The current authorized development branch is `phase-07` only. This current branch instruction in the repository README supersedes historical branch names and instructions in earlier dated baseline sections. Never modify another branch, merge, rebase, force-push, or rewrite history. At Phase 07 completion, stop and request explicit owner instruction before any merge or branch change.

The Phase 07 implementation includes the Decimal calculation engine, Phase 06 statistical eligibility consumption, Playbook adherence and D-033 archive intervals, ordered equity/drawdown/streak calculations, all Dashboard aggregate families, the combined-filter and date-only comparison populations, six per-entity breakdowns, and the approved dynamic MFE-derived target ladder. The Dashboard aggregate API now exposes `metrics.equity_curve`, with sequential `trade_index`, exact Decimal-string `equity`, and exact Decimal-string `drawdown_pct`. The endpoint builds this series from the same filtered, all-statistics-eligible Trades in persisted sequence order. The API implementation was added in commit `cc96d33f863a343926bd8d62e4b189ccac9b7bed`; dedicated regressions for ordered points, invalid Trade exclusion, filtered populations, and empty populations were added in `9f5203db25bff296ac2321822431d0ae73e7c38a`. This data contract supplies the workbook's equity and drawdown chart series; chart rendering remains Phase 08. **The new endpoint/test commits post-date the last owner-run 190-pass/Ruff verification and require a fresh owner-run check.**

Owner-run Windows 10 / PowerShell verification at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf`, with only the Ruff I001 import-order correction (`ROUND_FLOOR, Decimal, InvalidOperation`) in the working tree: `python -m ruff check backend` — All checks passed; `python -m pytest backend/tests -v` — **190 passed, 1 skipped, 0 failed** in 19.15 seconds; `git diff --check` passed. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). The import correction is now committed. The owner confirmed local HEAD `0d12fda4f56841af64449a9681bffe493b2a7137` before the new equity/drawdown API and test commits were added. Those two source/test commits are therefore newer than the owner-tested code; the later documentation reconciliation follows them. This is local owner-run evidence, not CI. GitHub Actions remains paused and was not triggered.

The prior owner-run verification at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf` (plus the import-order-only correction now committed) closes the Ruff and full backend pytest gates for the code present at that checkpoint. It does **not** cover the later equity/drawdown chart-series API/test commits `cc96d33f863a343926bd8d62e4b189ccac9b7bed` and `9f5203db25bff296ac2321822431d0ae73e7c38a`. Those new changes require Windows 10 Ruff, focused Trade API tests, the full backend suite, exact HEAD, and working-tree evidence. The expected Windows skip is not a failure. No CI has been run; GitHub Actions remains paused. Phase 07 remains open until this new slice is verified and the current exit audit is formally reviewed. Dashboard rendering, charts, and interactive filters remain Phase 08; backup/import/export and release packaging remain later phases.


## 112. Phase 07 verification and exit decision — 2026-11-27

This section supersedes earlier dated Phase 07 notes that say the equity/drawdown chart-series API verification is pending or that Phase 07 remains open.

Owner-run verification on Windows 10 / PowerShell at exact code HEAD ce3bd8b91cc436dcf640f2c5e54b4462afb7cf2a:
- `python -m ruff check backend`: **All checks passed**.
- `python -m pytest backend/tests/test_trades_api.py -v`: **40 passed, 0 failed** in 4.76s.
- `python -m pytest backend/tests -v`: **190 passed, 1 skipped, 0 failed** in 12.19s.
- Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only; expected on Windows.
- `git diff --check`: passed (no output).
- `git rev-parse HEAD`: exact match to the code HEAD above.
- `git status --short --branch`: `## phase-07...origin/phase-07` (clean working tree, synchronized with origin).
- GitHub Actions was not run; CI remains paused by owner direction.
- Python emitted a stale editable-install `.pth` warning pointing to a missing legacy path under `E:\\Downloads\\izakami_trade_manager_full_mvp\\...`. It did not prevent Ruff or pytest from completing and is not a repository test failure.

This verifies the equity/drawdown chart-series API and its dedicated regressions as part of the focused Trade API and full backend suites. It is local owner-run evidence, not CI.

The owner-supplied evidence closes the remaining Phase 07 verification gate. The equity/drawdown chart-series API and dedicated regressions are covered by the focused Trade API suite and full backend suite at the exact code HEAD above. The Phase 07 requirement-by-requirement exit review is complete: workbook-derived Decimal calculations, statistical eligibility, adherence/archive behavior, ordered equity/drawdown/streak calculations, aggregate metrics, combined and date-only filter populations, per-entity breakdowns, dynamic MFE target ladder, equity/drawdown chart feed contract, and reference-vector regressions are implemented and covered by the passing backend suite. **Phase 07 is closed.** Phase 08 may begin as the next planned phase, but continue only on the currently authorized `phase-07` branch until the owner explicitly authorizes any branch change, merge, or integration. Do not merge, rebase, force-push, rewrite history, or modify another branch. CI remains paused.

## 113. Phase 08 clean restart authorization — 2026-11-27

This section supersedes any earlier Phase 08 handoff, branch, implementation, or verification state in this file.

- Phase 07 is closed and integrated into `main` through PR #10 using normal merge commit `910044e6fb95fa5bb360e840abad727c15f1843f`.
- The owner explicitly approved abandoning the previous Phase 08 development line and creating a clean Phase 08 branch from `main`.
- The previous Phase 08 history is preserved on reference-only branch `phase-08-abandoned-2026-11-27`, currently at `222469e4354c7d7f7ab089f209f361a320760441`. Do not develop from or modify that branch.
- The new `phase-08` branch was reset to the exact Phase 07 merge baseline `910044e6fb95fa5bb360e840abad727c15f1843f`. The branch was verified identical to `main` at that baseline before this documentation checkpoint. Subsequent documentation commits on `phase-08` establish this authorization and restart state.
- Sole authorized development branch: `phase-08`. Do not modify `main`, `phase-07`, or any other branch. Do not merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration or any branch change.
- Phase 08 starts fresh: do not carry forward the old DashboardPage implementation, tests, styling, or assumptions as accepted implementation. They remain available only for historical reference on the archived branch. Reassess the source workbook, current roadmap, UI production specification, API contracts, and existing Phase 07 aggregate API before designing the new implementation.
- Follow the roadmap's phase boundaries. Phase 08 is Dashboard rendering/analytics presentation, charts, responsive presentation, and interactive filters using the completed Phase 07 API. Do not introduce unapproved product features or move later-phase work forward.
- The owner explicitly said the previously discussed widget suggestion belongs in Phase 09 planning, not Phase 08. Do not implement, scaffold, or include that widget in Phase 08. Revisit it only when planning Phase 09 and only after checking the then-current roadmap and obtaining any required approval.
- The source workbook remains authoritative; do not modify it. Backend/API calculation semantics remain authoritative; do not duplicate financial calculations in React.
- GitHub Actions CI remains paused by owner direction. Do not trigger or modify workflows unless explicitly authorized. Record local owner-run checks separately from CI and do not claim tests passed without evidence.

**Restart state:** branch setup is complete. No application source, tests, schema, dependencies, or workflow files have been changed as part of this restart. The next task is a complete Phase 08 requirements reassessment from the clean baseline, not immediate coding.


## 114. Phase 08 Task 01 — Dashboard Performance slice — 2026-11-27

The owner approved proceeding with the recommended first vertical slice on the sole authorized `phase-08` branch. The fresh implementation is authored in `frontend/src/DashboardPage.tsx`, mounted by `frontend/src/App.tsx`, and styled in `frontend/src/styles.css`. It loads the full Playbook catalog (including archived Playbooks) from `GET /api/playbooks`, then requests `GET /api/dashboard/aggregates` with the workbook's Playbook, From date, To date, Phase, and Status filters. It renders the workbook-defined Performance metrics from the API response; do not reproduce financial calculations in the frontend.

The filter UI displays active filters, provides Reset, blocks reversed date ranges before issuing the aggregate request, and makes the date-only comparison exception visible. Loading, API error/retry, and no-eligible-trade states are included. Component tests in `DashboardPage.test.tsx` and updated app-shell tests are authored.

**Verification is pending.** No local Windows 10 frontend tests, ESLint, TypeScript typecheck, Vite build, or manual rendered review have been run for this slice. Do not describe the implementation as verified until the owner supplies those results. GitHub Actions remains paused and was not triggered. No backend, database schema, dependency, lockfile, source workbook, or CI workflow changes were made.

Remaining Phase 08 scope includes Risk, Execution & Discipline, Market Behaviour, date-only comparison tables, per-entity breakdown presentation, and all eight source-workbook charts. The widget proposal remains excluded and deferred to Phase 09 planning. Continue only on `phase-08`; never modify `main`, `phase-07`, or another branch; never merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration.


## 115. Phase 08 Dashboard test fixture correction — 2026-11-27

The first owner-run frontend suite reported 29 passed and 6 failed; all six failures were in `DashboardPage.test.tsx`. The focused rerun with expanded stack instrumentation showed that Vitest invoked the test's fetch mock with no URL during cleanup. The root cause was `beforeEach(() => mockApi())`: the expression-bodied hook returned the mock function, which Vitest treated as a cleanup callback. Corrected the hook to `beforeEach(() => { mockApi(); })` so the mock is installed without returning it. Removed the temporary stack-trace instrumentation.

Correction commit: `09e6977a11f990483dfed9c6e903205b263fd725` on the sole authorized `phase-08` branch.

**Verification remains pending.** The corrected focused and full frontend test suites have not yet been run by the owner. Do not claim the Dashboard slice verified or proceed to the remaining Dashboard sections until the focused tests, full test suite, ESLint, TypeScript typecheck, Vite production build, and manual rendered review are complete. GitHub Actions remains paused and was not triggered. No backend, schema, dependency, lockfile, workbook, or CI workflow changes were made.


## 116. Phase 08 Dashboard invalid-date loading and lint correction — 2026-11-27

The owner supplied Windows PowerShell output showing ESLint rejected the synchronous `setLoading(false)` call inside the Dashboard aggregate effect's reversed-date branch (`react-hooks/set-state-in-effect`). Corrected `frontend/src/DashboardPage.tsx` on the sole authorized `phase-08` branch: the effect now returns without a synchronous state update for reversed dates, and the visible loading state is derived as `loading && !reversedDates`. The existing reversed-date alert remains the user-facing validation feedback, and the aggregate request remains blocked while the date range is invalid.

Correction commit: `a075507b45b79e8a71d15c2aeac77b1fe7c6940e`.

The no-argument fetch failures reported earlier were caused by the test hook returning the mock function; the corrected block-bodied `beforeEach` hook is present in the branch. The supplied stack trace was from the diagnostic test version, while the current branch test file no longer contains that instrumentation. Therefore, rerun the focused Dashboard tests against the latest branch tip before drawing conclusions about the corrected fixture.

**Verification remains pending:** focused Dashboard tests, full frontend tests, ESLint, TypeScript typecheck, Vite production build, and owner visual review. The owner's latest ESLint output is evidence of the pre-correction lint failure, not a pass after this change. No CI was triggered; CI remains paused. Continue only on `phase-08`; do not modify another branch, merge, rebase, force-push, or rewrite history.


## 117. Phase 08 Dashboard request-state lint correction — 2026-11-27

The owner reran ESLint after section 116 and supplied a second `react-hooks/set-state-in-effect` failure at the synchronous `setLoading(true)` call in the aggregate effect. The prior correction removed only the invalid-date branch's `setLoading(false)`; that did not satisfy the rule because the effect still synchronously set loading and cleared the error.

Reworked `frontend/src/DashboardPage.tsx` so request loading/error status is derived from a request key composed of the serialized Dashboard filters and retry counter, compared with the most recently completed request state. The effect no longer calls `setLoading` or `setError` synchronously. It starts the request, aborts obsolete requests, and records success/error only in asynchronous completion callbacks. The current request displays loading until its matching completion is recorded; a matching error is displayed only for that request key. Retry increments the key and therefore re-enters loading. Reversed date ranges continue to prevent aggregate requests and show the existing validation alert. No API or financial calculation behavior changed.

Correction commit: `4f12df42ee51eec0116ba29a12bf831bb4865081` on the sole authorized `phase-08` branch.

**Verification remains pending:** rerun focused Dashboard tests, full frontend tests, ESLint, TypeScript typecheck, Vite production build, and owner visual review. No pass is inferred. GitHub Actions remains paused and was not triggered. Continue only on `phase-08`; do not modify another branch, merge, rebase, force-push, or rewrite history.


## 118. Phase 08 Performance slice — automated owner verification — 2026-11-27

This section supersedes the pending automated-verification statements in sections 114–117 for the current first Dashboard Performance slice.

**Owner-run environment:** Windows 10 / PowerShell. Frontend commands were run from `frontend`; exact Node.js/npm versions and full test counts were not supplied.

**Exact tested repository HEAD:** `860cf8867adb433f8accf9bab8da56ce1c8d3c71` on `phase-08`.

**Owner-supplied results:**
- `npm run lint`: passed; ESLint completed without reported errors.
- `npm test`: passed; owner reports the full frontend test suite passed. Exact test/pass counts were not included.
- `npm run typecheck`: passed; `tsc -b --pretty` completed without reported errors.
- Vite production build: passed; output reported 33 modules transformed and generated `dist/index.html`, CSS, and JavaScript bundles. The transcript included the successful Vite build output; the separate build command banner was not included, so no unshown command details are inferred.
- `git rev-parse HEAD`: `860cf8867adb433f8accf9bab8da56ce1c8d3c71`.
- `git status --short --branch`: `## phase-08...origin/phase-08`; working tree clean and branch synchronized with origin.

These are local owner-run Windows 10 results, not GitHub Actions CI. CI remains paused and was not triggered. No backend verification, cross-platform verification, or CI result is implied.

**Remaining gate:** owner visual review of the Dashboard Performance slice on desktop in light and dark themes, including filter interactions, archived Playbook selection, reversed-date validation, loading, API error/retry, empty-state behavior, and responsive layout. Do not proceed to Risk, Execution & Discipline, Market Behaviour, comparison tables, per-entity breakdowns, or charts until this visual review is completed and approved. Continue only on `phase-08`; do not modify other branches, merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration.


## 119. Phase 08 Performance slice — owner visual acceptance — 2026-11-27

The owner completed and approved the manual visual/interaction review of the first Dashboard Performance slice on Windows 10. All nine reported scenarios passed:

- Light theme appearance.
- Dark theme appearance.
- All five filters.
- Archived Playbook selection.
- Reset behavior.
- Reversed-date validation.
- Loading state.
- API error and retry behavior.
- Empty state.
- Responsive layout.

This closes the owner visual-review gate for Phase 08 Task 01. Together with the automated frontend results recorded in section 118, the first Dashboard Performance slice is accepted. The automated results remain local owner-run Windows 10 evidence, not CI; GitHub Actions remains paused and was not triggered. This acceptance is scoped only to the Performance slice and does not imply that the remaining Dashboard sections or charts are implemented or reviewed.

**Next authorized work:** proceed with the next Phase 08 Dashboard slice according to the current roadmap, UI production specification, workbook audit, and API contracts. Keep API calculations authoritative; do not duplicate financial calculations in React. Continue only on `phase-08`; do not modify another branch, merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration.


## 120. Phase 08 Task 02 — Risk & Reward presentation authored — 2026-11-27

The next Dashboard vertical slice adds the workbook-defined Risk & Reward group to the existing API-backed Dashboard. It consumes the existing `GET /api/dashboard/aggregates` response only; no backend calculations, API contract, database, dependencies, or workbook files were changed.

The UI renders:
- Current and peak equity; current and maximum monetary/percentage drawdown; recovery factor.
- Average winning/losing R and realized reward/risk.
- Average recorded MAE and MFE for winners and losers.
- Winner capture; the neutral D-019 excursion labels “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”.
- The count of eligible trades with both MAE and MFE recorded, with the API-provided eligible denominator.
- The API-provided dynamic target ladder, including eligible/reached counts, reach probability, and estimated expectancy.

The target table preserves the API's target ordering and values. Its note explains that the expectancy is an optimistic upper-bound estimate, assumes target-before-stop and a 1R loss for non-reaching trades, and is not a realized-execution backtest. A separate note clarifies that MAE/MFE threshold percentages do not establish event ordering. Monetary values display to two decimals, percentage values to one decimal, and R/ratio values to two decimals; underlying API strings remain unchanged.

The Risk & Reward group uses a native keyboard-operable disclosure. Target rows use a semantic table with horizontal overflow containment at narrow widths. Regression coverage was added to `DashboardPage.test.tsx`.

**Implementation commits:** `1efc520816e8ae6a67acf94cf7bae3fbc9968fec` (Dashboard), `6a45db23225b6041c51bd0ab2dd6b703feefa449` (tests), `ffe22661eb90bfb964a2eac3df74b6eabfba8446` (styles), and `847d556d30b7fb0cec13e5610f99e8c7e7d6a472` (test assertion correction).

**Verification status: PENDING.** The owner has not yet run frontend tests, lint, typecheck, production build, or manual visual/interaction review for Task 02. Do not claim the new slice passes. Required local Windows 10 checks: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` from `frontend`; then visually review the expanded/collapsed Risk group, metric labels/precision/nulls, target table, and both themes. Confirm the exact tested HEAD and `git status --short --branch`. GitHub Actions remains paused and must not be triggered.

Task 01 Performance acceptance remains intact. Task 02 does not implement the remaining Execution & Discipline, Market Behaviour, date-only comparison tables, per-entity breakdowns, or the eight charts. Continue only on `phase-08`; do not modify another branch, merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop for explicit owner instruction before integration.


## 121. Phase 08 Task 02 Risk & Reward nullable target estimate correction — authored

A source review of the Task 02 target-test table found that estimated_expectancy_r is nullable when the API has no eligible recorded MFE values. Rendering the placeholder as —R incorrectly implied a numeric R value. Added a small formatR presentation helper so unavailable values render as —, while available estimates retain two decimals and the R suffix. Added a regression fixture with an unavailable target estimate and no eligible denominator, asserting that —R is never rendered.

Source/test changes are authored on phase-08 in commits e523d08e2aadb9bb4258924215134ebdc7d594d9, dc2cd63dc091a2d440c97a236bda6f84f56ddb05, b51cb6de6a03116968ada5e2fc8bb24596b4afe6, and e57e5e75ea9bf8545919dbd86a10aeefc2f8e380.

**Verification remains pending.** The owner must run focused/full frontend tests, lint, typecheck, and production build on Windows 10, then visually review Task 02. No local pass is claimed. CI remains paused and was not triggered. Continue only on phase-08; do not modify other branches, merge, rebase, force-push, or rewrite history.


## 122. Phase 08 Task 02 — Risk & Reward automated owner verification — 2026-11-27

**Owner-run environment:** Windows 10 / PowerShell; frontend checks run from `frontend`. Exact Node.js/npm versions and test counts were not supplied.

**Branch:** `phase-08`  
**Exact tested repository HEAD:** `4c45c6fa53fd0df0a6efed7d31cb97410b892639`  
**Working tree / remote state:** Owner supplied `git status --short --branch` output `## phase-08...origin/phase-08`; clean and synchronized. The owner also supplied the matching `git rev-parse HEAD` value.

**Owner-reported local results:**
- Focused Dashboard test run — passed; exact counts not supplied.
- Full frontend test suite (`npm test`) — passed; exact counts not supplied.
- ESLint (`npm run lint`) — passed.
- TypeScript typecheck (`npm run typecheck`) — passed.
- Vite production build (`npm run build`) — passed; detailed build statistics were not supplied.

These are owner-run local Windows 10 results, not GitHub Actions CI. CI remains paused and was not triggered. No backend, API, database, dependency, workbook, or workflow verification is implied.

**Remaining gate:** explicit owner visual/interaction acceptance of the Risk & Reward disclosure and target table, including metric labels/precision, unavailable/null values, explanatory caveats, both light and dark themes, and narrow-screen behavior/overflow. Task 02 is automated-check verified but is not accepted or complete until this review is approved. Do not start Task 03 before acceptance. Continue only on `phase-08`; do not modify other branches, merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop for explicit owner instruction before integration.


## Phase 08 current handoff — Task 02 accepted (2026-11-27)

The owner explicitly accepted the Task 02 Risk & Reward Dashboard slice after completing its visual/interaction review. The owner-run Windows 10 automated checks were already reported passed at exact tested code HEAD `4c45c6fa53fd0df0a6efed7d31cb97410b892639`, with a clean working tree synchronized to `origin/phase-08` at that time. The accepted review covered the expanded/collapsed disclosure, metric labels and precision, null/unavailable values, target table and explanatory caveats, light and dark themes, and narrow-screen layout/table overflow. This closes Task 02's visual acceptance gate; it does not imply additional test runs, CI, cross-platform verification, or Phase 08 completion.

Continue Phase 08 only on `phase-08`. Task 03 Execution & Discipline is the next Dashboard slice, subject to the workbook, `WORKBOOK_DASHBOARD_AUDIT.md`, API contracts, roadmap, and UI production specification. Keep all calculations and filter-population semantics in the authoritative API; the frontend renders supplied values only. Do not begin later Dashboard groups, comparisons, breakdowns, or charts ahead of the roadmap sequence and owner-review gates.

The README branch-safety rule remains mandatory: do not modify `main`, `phase-07`, or any other branch; never merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration or any branch change. GitHub Actions remains paused by owner direction and must not be triggered. Update README, AI_CONTEXT, ROADMAP, PROGRESS, TEST_RESULTS, and relevant specifications when project state changes.


## Phase 08 current handoff — Task 03 authored, verification pending (2026-11-27)

Task 02 Risk & Reward is accepted. Task 03 Execution & Discipline presentation is now authored on `phase-08`, consuming the existing `metrics.execution_behavior` aggregate response. It renders API-supplied execution KPIs, plan-followed performance, the four workbook adherence bands, dynamic configured mistake-tag performance, and alert states supported by API-supplied limit counts, adherence status, and veto counts. The UI reads the configured daily/weekly limits from `GET /api/settings` for alert wording only; it does not calculate analytics in the browser.

**Known Phase 07 API contract gaps for complete workbook parity:** the current response does not provide average trades per week, mistake-tag share, full-evidence share, low-sample flags for the three performance tables, or a losing-streak alert boolean/threshold result. Do not derive these in the frontend. Record them as explicit API gaps; any backend/API correction requires a separately authorized scope decision rather than silently adding client calculations.

Task 03 is implementation-authored only. Owner-run Windows 10 focused/full frontend tests, ESLint, TypeScript typecheck, Vite production build, and owner visual acceptance remain pending. Do not start the next Dashboard slice until those gates pass and the owner explicitly accepts Task 03. Continue only on `phase-08`; do not modify other branches, merge, rebase, force-push, or rewrite history. GitHub Actions remains paused and must not be triggered.


## Phase 08 current handoff — Task 03 Execution & Discipline accepted (2026-11-27)

The owner replied "yeah it works" after receiving the requested Windows 10 automated verification commands and visual-review checklist. Record Task 03 as owner-accepted based on that confirmation. The owner did not provide exact `git rev-parse HEAD`, `git status`, command transcripts, test counts, runtime versions, screenshots, or itemized visual findings in that reply. Do not invent those details or claim a particular code HEAD was tested. Classify this as owner-reported local verification/visual acceptance; it is not CI. GitHub Actions remains paused and was not triggered.

Task 03's known API parity gaps remain open: average trades/week, mistake-tag share, full-evidence share, low-sample flags for the three execution performance tables, and a losing-streak alert result. Do not derive these in the frontend. Task 04 is next according to the Phase 08 roadmap; read the relevant workbook audit, API contract, and UI specification before implementation. Continue only on `phase-08`; never modify another branch, merge, rebase, force-push, or rewrite history. At Phase 08 completion, stop and request explicit owner instruction before integration.


## Phase 08 current handoff — Task 04 Market Behaviour authored (2026-11-27)

Task 03 Execution & Discipline remains owner-accepted. Task 04 adds the Market Behaviour presentation using only the existing Phase 07 `metrics.date_range_comparisons` and `metrics.per_entity_breakdowns` response data. It renders Playbook, Phase, and Taken/Missed comparisons using the date-range-only population, plus instrument, direction, Concept present/not-present, session, weekday, and entry-hour breakdowns using the combined filter population. Archived Playbooks/Concepts remain identified in historical rows. Concept contribution is explicitly described as observational, not causal; not-present includes false and unset selections. Session/hour tables retain the API's time-of-day eligibility; weekday remains date-only.

The Market Behaviour group is rendered independently of the combined `eligible_trade_count` empty-state branch so date-range-only comparison tables remain visible even when the selected Playbook/Phase/Status filters yield zero combined eligible Trades. No frontend analytics calculations, backend/API changes, dependencies, or workbook changes were made. This is authored implementation only: Windows 10 focused/full frontend tests, ESLint, TypeScript typecheck, production build, and owner visual acceptance remain pending. Do not start charts or another Dashboard slice until the owner verifies and explicitly accepts Task 04. GitHub Actions remains paused and must not be triggered. Continue only on `phase-08`; do not modify other branches, merge, rebase, force-push, or rewrite history.


### Task 04 verification feedback — compatibility guard added (2026-11-27)

Owner-run full frontend test output exposed a runtime crash in the application-shell test because its minimal dashboard aggregate fixture supplies `metrics: {}` without Market Behaviour groups. The Dashboard now renders Market Behaviour only when both `date_range_comparisons` and `per_entity_breakdowns` are present. This is a defensive presentation guard for incomplete/older payloads; it does not change the API contract or calculations and valid populated responses still render the complete group. The reported run before this correction was 37/38 tests passing, with the App shell test failing. The correction has not yet been rerun by the owner. Task 04 remains pending owner verification and visual acceptance.


## Phase 08 Task 04 type-safety follow-up — 2026-11-27

The Market Behaviour comparison renderer must preserve the API's explicit typed row contracts. Do not coerce typed comparison arrays to `Record<string, unknown>` merely to support dynamic label selection. The display adapter may declare the known optional identity/display fields (`playbook_id`, `name`, `is_archived`, `t_stat`, `verdict`, `phase`, `status`) while retaining the shared summary shape. The current corrective implementation removes the three unsafe casts; owner-run verification is pending. All existing branch, workbook, API-authority, and CI-pause rules remain in force.


### Task 04 owner verification update — 2026-11-27

The owner reports all requested Windows 10 frontend checks passed after the incomplete-aggregate render guard and typed comparison-row correction: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. Exact command transcripts, test/build counts, runtime versions, and tested local HEAD were not supplied; do not infer them. Treat this as owner-reported local verification, not CI. GitHub Actions remains paused. Task 04 is not accepted until the owner completes visual review and explicitly approves it. Do not start charts before that gate closes.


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


## 2026-11-27 — Phase 08 Task 05 — eight workbook charts authored; verification pending

Task 04 Market Behaviour is owner-accepted. Task 05 adds all eight source-workbook charts to the Market Behaviour group using only existing Phase 07 aggregate API response fields. No API/backend/database/dependency/workbook/workflow changes were made. The source workbook was inspected read-only; the original workbook remains unchanged.

**Chart-to-source/API mapping:**
1. Equity curve — `metrics.equity_curve[].trade_index` × `equity`.
2. Drawdown percentage — `metrics.equity_curve[].trade_index` × `drawdown_pct`.
3. Net P/L by Playbook — date-range-only `metrics.date_range_comparisons.playbooks` (`name` / `net_pl`).
4. Net P/L by instrument — combined-filter `metrics.per_entity_breakdowns.instruments` (`symbol` / `net_pl`).
5. Net P/L by session — combined-filter `sessions` (`session` / `net_pl`).
6. Net P/L by weekday — combined-filter date-only `weekdays` (`weekday` / `net_pl`).
7. Net P/L by entry hour — combined-filter time-of-day `entry_hours` (`hour` / `net_pl`).
8. Average R by entry hour — the same API `entry_hours` rows (`hour` / `average_r`).

The two trade-sequence charts use the API's persisted-order, statistically eligible combined-filter equity series; no equity, drawdown, grouping, or performance calculations were added to React. The six category charts consume the API's existing date-only or combined-filter populations as appropriate. SVG chart geometry is presentation-only. Axis formatting follows the workbook: equity and category-chart value axes display whole numbers; drawdown chart axis displays whole percentages. API/source values are not rounded or mutated. The eight charts are nested inside the collapsible Market Behaviour group, preserving the four-group Dashboard information architecture. Category collections are not capped; long category axes scroll horizontally and dense labels are thinned for readability without dropping data points.

**Implementation files:** `frontend/src/DashboardPage.tsx`, `frontend/src/DashboardPage.test.tsx`, and `frontend/src/styles.css`. Regression coverage asserts all eight accessible chart images render from the API fixture. No test, lint, typecheck, build, or visual-review pass is claimed yet.

| Gate | Status |
|---|---|
| Focused Dashboard tests | **PENDING OWNER RUN** |
| Full frontend tests (`npm test`) | **PENDING OWNER RUN** |
| ESLint (`npm run lint`) | **PENDING OWNER RUN** |
| TypeScript typecheck (`npm run typecheck`) | **PENDING OWNER RUN** |
| Vite production build (`npm run build`) | **PENDING OWNER RUN** |
| Owner visual review (desktop, light/dark, responsive and chart overflow) | **PENDING** |
| GitHub Actions | **NOT RUN** — paused by owner direction |

Task 05 is not accepted. Do not proceed to later Dashboard work until the owner-run checks pass and the owner explicitly accepts the chart presentation. Continue only on `phase-08`; do not merge, rebase, force-push, rewrite history, or modify another branch.


### Task 05 chart regression follow-up — 2026-11-27

Added a negative instrument P/L fixture and an assertion that the SVG chart renders a distinct negative-value bar. Chart axis scaling now uses reductions rather than spreading dynamic value arrays into function arguments, and exact-zero values do not draw a misleading one-pixel bar. These are presentation/robustness changes only; the API values remain authoritative. All automated verification and visual review remain pending owner execution. GitHub Actions remains paused.


## Phase 09 design direction — owner instruction (2026-11-28)

The owner supplied 17 UI/UX principles for Phase 09 and selected the Hybrid Analytical Dashboard direction for a 1920 × 1080 desktop baseline. The complete owner-approved design brief, chart-section layout, chart-type rationale, responsive/no-chart-scrollbar requirements, design-system expectations, and acceptance checklist are recorded in [docs/PHASE_09_DESIGN_DIRECTION.md](PHASE_09_DESIGN_DIRECTION.md). Read that document before Phase 09 UI planning or implementation. This is future-phase planning only: do not redesign or modify the current Phase 08 chart implementation on the basis of this brief unless the owner separately authorizes a Phase 08 correction. Keep workbook and API semantics authoritative, preserve all dynamic data, and do not fabricate or truncate chart categories to avoid overflow.


## Phase 08 current handoff — Task 05 accepted; Phase 09 chart redesign deferred (2026-11-28)

The owner explicitly accepted Phase 08 Task 05 as-is after reviewing the eight-chart implementation. This closes Task 05's acceptance gate and authorizes progression to the next Phase 08 roadmap item. Treat the existing charts as an interim implementation; the owner specifically acknowledged the current horizontal chart scrollbars and agreed that the redesign belongs in Phase 09. Do not make Phase 08 chart-layout corrections unless separately authorized.

**Owner-reported Windows 10 automated verification:** `npm test` passed (5 test files, 39 tests); `npm run lint`, `npm run typecheck`, and `npm run build` passed. These are owner-run local results, not CI. GitHub Actions remains paused and was not triggered. The owner did not provide a fresh tested HEAD or working-tree output in the acceptance reply; do not infer either.

**Accepted Phase 09 chart architecture:** Equity Curve — line; Drawdown — area + line; Net P/L by Playbook, Instrument, Session, and Weekday — horizontal diverging bars; Net P/L by Entry Hour — chronological vertical columns; Average R by Entry Hour — vertical columns with a zero reference. The chart-type assessment is approved design direction, not Phase 08 implementation authorization. Update `docs/PHASE_09_DESIGN_DIRECTION.md` to reflect this specific chart-type recommendation. Preserve all source/API populations and semantics.

Phase 08 Task 05 is accepted; Phase 08 remains in progress. Continue only on `phase-08`. Do not merge, rebase, force-push, rewrite history, or modify another branch. CI remains paused. Keep README, AI_CONTEXT, ROADMAP, PROGRESS, TEST_RESULTS, and relevant specifications synchronized as state changes.


## Phase 08 residual parity review — 2026-11-28

The owner authorized a residual parity review after accepting Task 05. The review is recorded in `docs/PHASE_08_RESIDUAL_PARITY_AUDIT.md`. It found five Execution & Discipline parity items: average trades/week; mistake-tag share; full-evidence share; a losing-streak threshold alert result; and low-sample flags for Plan-followed, Adherence-band, and Cost-of-mistakes tables. These are API/domain gaps with corresponding UI omissions, not frontend-only work. The existing response provides the related counts/current streak/maximum streaks and existing daily/weekly/veto/adherence alerts. Do not calculate missing analytics in React.

The audit identifies required source-formula verification before coding and proposes Phase 08 Task 06 (backend/API parity plus display/tests). **Task 06 is proposed only and is not authorized.** Do not reopen Phase 07, alter accepted Dashboard slices, or implement these gaps until the owner explicitly approves the follow-up. If declined, retain the limitations and do not claim full workbook Dashboard parity. Continue only on `phase-08`; preserve all branch/CI rules.


## 2026-11-28 — Phase 08 Task 06 authorized source-verified handoff

The owner reattached the authoritative `Trading_Playbook_Case_Study_Main.xlsx` and authorized the residual Execution & Discipline follow-up. The workbook was inspected read-only and not modified. This is a Phase 08 API/presentation correction against the closed Phase 07 calculation layer; do not reopen Phase 07.

The earlier five-item residual proposal was corrected against the actual formulas:
- Do not add average trades/week: the workbook has no such metric.
- Add mistake-tag share from `Dashboard!M41`: non-`None` normalized tags divided by all included Trades; empty population = 0.
- Add full-evidence share from `Dashboard!D42`: at least four evidence links divided by all included Trades; empty population = unavailable/en dash.
- Add the losing-streak alert output from `Dashboard!B43`: current signed streak must be negative and its magnitude must be >= `StreakAlert` (`Settings!C14`). `Trade Log!BV6` defines ordered behavior: break-even resets; rows excluded by current Dashboard filters carry the previous streak.
- Add low-sample flags to Plan-followed (`Dashboard!L47:L48`), adherence-band (`L52:L55`), and configured mistake-tag (`L59:L68`) rows. Non-empty counts strictly below `MinBreak` (`Settings!C9`) are flagged; zero-trade rows remain blank; equality is not flagged.

Exact formula evidence is recorded in `WORKBOOK_DASHBOARD_AUDIT.md`, `WORKBOOK_FORMULA_AUDIT.md`, and `PHASE_08_RESIDUAL_PARITY_AUDIT.md`. Implement only the narrowed authorized scope, keep calculations in the backend, preserve combined-filter/statistical-eligibility and persisted-sequence semantics, update required docs, and add boundary/empty-population regression coverage. Do not change accepted Dashboard slices, workbook, dependencies, workflows, or branches. Continue only on `phase-08`; no merge/rebase/force-push/history rewrite. CI remains paused and must not be triggered. Windows 10 is primary. Owner-run tests and visual review are still required; never claim they passed until evidence is supplied.


## 2026-11-28 — Phase 08 Task 06 implementation handoff

Task 06's narrowed implementation is authored on `phase-08`:
- Backend `calculate_execution_behavior` returns the workbook-defined mistake-tag share, full-evidence share, losing-streak alert and applied threshold; it receives the current Settings `min_trades_breakdown` and `losing_streak_alert`.
- The three Execution & Discipline performance summary families return `flag` with the exact non-empty / strictly-less-than low-sample rule.
- The Dashboard renders the two shares (retaining the existing counts as notes), the API-provided losing-streak alert, and a Sample column for the three tables.
- Pure calculation, API, and frontend regression tests have been authored for the new outputs and important boundaries.

**No local tests are claimed.** The owner must run backend Ruff and focused/full pytest, then frontend focused/full tests, lint, typecheck, and build on Windows 10. The owner must visually review the changed Execution & Discipline group before accepting Task 06. GitHub Actions remains paused. Do not change the source workbook, dependencies, workflows, accepted Dashboard slices, or branches. Continue only on `phase-08`; do not merge, rebase, force-push, or rewrite history.


## 2026-11-28 — Task 06 test-suite verification update

Owner reports full Windows 10 backend pytest passed: **193 passed, 1 skipped in 13.49s**; the skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). Owner also reports all frontend tests passed; no exact frontend count/transcript was supplied.

This confirms pytest and frontend test-suite gates only. Backend Ruff, frontend ESLint, TypeScript typecheck, production build, and owner visual review remain pending/unreported. Do not infer these from the test-suite passes. Task 06 remains unaccepted until the remaining checks and visual review are complete. CI remains paused. No tested HEAD, runtime versions, or working-tree status were supplied.


## 2026-11-28 — Task 06 automated verification update

Owner confirms all remaining commands previously supplied also passed: backend Ruff, frontend ESLint, TypeScript typecheck, and production build. Combined with full backend pytest (**193 passed, 1 expected POSIX-only skip**) and the frontend test suite pass, all Task 06 automated local-check categories are owner-reported passed on Windows 10.

Exact tested HEAD, runtime versions, full command transcripts, frontend test counts, and working-tree state were not supplied and must not be inferred. These are local results, not CI; GitHub Actions remains paused. Only owner visual review and explicit acceptance of the changed Execution & Discipline group remain before Task 06 can be accepted.


## 2026-11-28 — Phase 08 Task 06 Execution & Discipline — owner accepted

The owner explicitly approved the updated Execution & Discipline section after visual review. Together with the previously reported Windows 10 automated checks, this closes Task 06's implementation, automated-verification, and visual-acceptance gates.

**Owner-reported Windows 10 automated results:**
- Backend Ruff: passed.
- Full backend pytest: **193 passed, 1 skipped in 13.49s**. The expected skip is `backend/tests/test_database_paths.py:72`, which checks POSIX-only permission semantics.
- Full frontend test suite: passed; exact test-file/test counts were not supplied.
- Frontend ESLint, TypeScript typecheck, and Vite production build: passed.

The owner explicitly approved the visual presentation. No itemized screenshot checklist was supplied. Exact tested HEAD, runtime versions, full command transcripts, frontend test counts, and working-tree/synchronization state remain unknown and are not inferred. This is owner-run local evidence, not CI. GitHub Actions remains paused and was not triggered.

**Task 06 status: OWNER ACCEPTED.** The workbook-defined mistake-tag share, full-evidence share, configured current losing-streak alert/threshold, and low-sample flags are implemented and accepted. Average trades/week remains intentionally excluded because the workbook does not define it. Phase 08 remains in progress; this acceptance does not authorize integration, branch changes, CI, or work outside the next roadmap-defined slice. Continue only on `phase-08`; preserve all branch-safety rules.


## Phase 08 exit audit handoff — 2026-11-28

The formal audit is `docs/PHASE_08_EXIT_AUDIT.md`. The sole development branch remains `phase-08`; audited HEAD was `0d67bf5b54506b32b6c0612dc30d65f31bde7cb3`, and the branch was identical to it during the audit. Tasks 01–06 are owner-accepted. The source workbook was reopened read-only and no metric/filter/chart parity defect was identified. One UI-specification gap remains: the Performance group is rendered as a static `<section>` while the approved UI Production Specification requires four collapsible Dashboard groups. Do not modify the accepted slice until the owner explicitly authorizes a correction or approves a documented exception. Phase 08 remains open. The chart horizontal-scrollbar redesign is an accepted Phase 09 deferral. CI remains paused; do not trigger workflows. No integration, merge, rebase, force-push, history rewrite, or other-branch change is authorized.


## 2026-11-28 — P08-EXIT-01 Performance disclosure correction handoff

The owner explicitly authorized correction of the Phase 08 exit-audit finding. On `phase-08`, Performance is now an initially expanded native `<details>/<summary>` disclosure. Matching plus/minus and keyboard-focus styles were added, and `DashboardPage.test.tsx` covers initial expansion, native `open` state transitions, and reopen; browser-level hiding remains part of visual review. Implementation commit: `d0434316154cbc4c596790344930f4c4ae2b2f10`. This is presentation-only; do not alter API calculations, metrics, filter scope, chart feeds, or workbook semantics as part of this correction. Owner must run Windows 10 `cd frontend; npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`, then visually review the Dashboard including keyboard focus and responsive layouts. The assistant has not run these tests. Do not claim verification or close Phase 08 until owner reports results and approves the visual change. CI remains paused; do not trigger workflows. Continue only on `phase-08`; no merge, rebase, force-push, history rewrite, or other-branch changes. At Phase 08 completion, stop and request explicit owner instruction before integration.


## 2026-11-28 — P08-EXIT-01 native disclosure test follow-up

The owner's first Windows 10 `npm test` run returned 39 passed and 1 failed (40 total, five test files). The sole failure was the Performance disclosure regression expecting a metric node to disappear from the DOM when native `<details>` closed. Native `<details>` keeps its content in the DOM and applies browser rendering behavior to hide it. The test was corrected to assert the `open` state toggles while metric content remains queryable. This is test-only; do not change the UI component/styles to satisfy the invalid DOM-removal expectation. Await owner rerun of `npm test`, plus lint, typecheck, build, and visual review. Phase 08 remains open; continue only on `phase-08`; CI remains paused; do not integrate or change branches.

## 2026-11-28 — P08-EXIT-01 owner verification update

The owner reports that, after the native `<details>` regression assertion correction, all four Windows 10 frontend checks passed: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. Exact rerun counts, transcripts, runtime versions, tested HEAD, and working-tree status were not supplied and are not inferred. These are owner-reported local results, not CI. GitHub Actions remains paused and was not triggered.

The only remaining Phase 08 gate is the owner's visual review and explicit acceptance of the Performance disclosure (initially expanded, collapses/reopens, indicator/focus styling, themes, and narrow layout). Keep Phase 08 open until that approval. Then re-evaluate the full exit criteria, update all status documents, and stop for explicit owner direction before integration or branch changes. Continue only on `phase-08`.


## 2026-11-28 — Phase 08 final closure handoff

Phase 08 is **CLOSED**. The owner reports the final Windows 10 frontend checks passed after correcting the native `<details>` regression assertion: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. The owner explicitly approved the Performance disclosure visual result. Tasks 01–06 were already owner-accepted. The final decision and evidence boundaries are recorded in `docs/PHASE_08_EXIT_AUDIT.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, and `docs/TEST_RESULTS.md`.

Do not infer exact rerun counts, transcripts, runtime versions, tested HEAD, or working-tree synchronization; these were not supplied. These are owner-run local Windows 10 results, not CI. GitHub Actions remains paused and was not triggered. The eight-chart horizontal overflow remains an accepted Phase 09 deferral. Phase 09 design direction is approved, but implementation has not started.

**Mandatory stop:** Phase 08 completion does not authorize integration or branch changes. Stop and obtain explicit owner instruction before any merge, rebase, force-push, history rewrite, or branch modification. Preserve all README branch-safety rules; never change any branch except the explicitly authorized development branch. Continue to treat README and this AI Context as mandatory instructions.


## 2026-11-28 — Phase 09 kickoff and branch authorization

Phase 08 is closed and was integrated into `main` through PR #11 using normal merge commit `aa1d2a262bfbc6d2322ce410e6e3ff5d502042bb`. The owner explicitly authorized creation of `phase-09` from that exact commit and designated `phase-09` as the sole Phase 09 development branch. This current authorization supersedes the historical Phase 08 stop/branch instructions above.

**Current branch rules:** Work only on `phase-09`. Do not modify `main`, `phase-08`, or any other branch. Never merge, rebase, force-push, rewrite branch history, or perform any other integration/branch operation without a new explicit owner instruction. Do not assume the owner's local Windows checkout has synchronized until they confirm it.

The owner-approved Phase 09 design direction is in `docs/PHASE_09_DESIGN_DIRECTION.md`; the repository audit and proposed staged work are in `docs/PHASE_09_IMPLEMENTATION_PLAN.md`. Phase 09 is UI integration/refinement only. Preserve workbook semantics, API-authoritative analytics, current filter populations, and all existing persistence behavior. Do not add dependencies or change workflows. GitHub Actions remains paused; do not trigger CI.

The first proposed implementation slice is the shared CSS token foundation and Dashboard chart region, subject to explicit owner approval of the implementation plan and representative sample. Do not broadly refactor other screens before the representative sample is visually accepted. Windows 10 is primary; Phase 09 responsive requirements apply at narrower widths despite older status language in the UI specification. The accepted chart-type matrix is authoritative for presentation: Equity line; Drawdown area + line; Playbook/Instrument/Session/Weekday Net P/L horizontal diverging bars; Entry Hour Net P/L chronological vertical columns; Entry Hour Average R vertical columns with zero reference.

No Phase 09 application code or tests have been authored/run at this kickoff. Record owner-run test and visual-review evidence only when supplied.

## Phase 09 owner brand palette (2026-11-28)

The owner supplied these exact visual palette anchors for Phase 09:
- Light: Stone Grey `#B8BECB`, Deep Indigo `#142950`, Vermillion `#E93D0D`.
- Dark: Black Basalt `#0B1013`, Bone `#E8F3F6`, Glacier Blue `#1BA8CD`.

Use semantic CSS tokens and verify contrast. Brand accents must not replace distinct positive, negative, warning, neutral, border, muted-text, or focus semantics. See `PHASE_09_DESIGN_DIRECTION.md` and `PHASE_09_IMPLEMENTATION_PLAN.md`.


## 2026-11-28 — Phase 09 local compile failure and correction

The owner reported that the first Windows 10 focused Dashboard test command (`npm test -- src/DashboardPage.test.tsx`) failed during esbuild transformation, before any tests ran (0 tests). The error pointed to `DashboardPage.tsx` line 435 and was caused by a missing closing brace in the JSX expression for the preceding category-track inline style assertion. The expression was corrected on `phase-09`; this was a syntax-only change with no intended runtime/chart behavior change. The owner must rerun focused tests before any verification gate is marked passed. Do not claim local checks or visual review passed. CI remains paused; continue only on `phase-09` and preserve all branch rules.


## 2026-11-28 — Phase 09 full-suite test failure and regression correction

The owner ran the full frontend suite (`npm test`) on Windows 10. Vitest compiled and executed all five test files: App 4/4, Settings 4/4, Trade 6/6, Dashboard 11/11, and Playbooks 14/15; overall 39 passed and 1 failed. The only failure was the Playbooks stylesheet regression's stale literal expectations for the pre-Phase 09 `--sidebar-muted` and `--muted` references. The Phase 09 shell intentionally uses `--brand-sidebar-muted` and `--brand-muted`. Updated the test to assert those current references and verify the actual light (`#B8BECB` on `#142950`) and dark (`#91A9B2` on `#070B0D`) sidebar utility-text contrast at >= 4.5:1. This is a test-only alignment with the approved token mapping; application CSS and behavior are unchanged. The revised test has not been run yet. Do not claim the suite passes until the owner reruns it. Continue only on `phase-09`; CI remains paused; preserve all branch rules.


## 2026-11-28 — Phase 09 full frontend test suite passed

The owner reports that the corrected full frontend `npm test` suite passed on Windows 10. Record this as owner-reported local verification, not CI. Exact test counts/transcript, runtime versions, tested HEAD SHA, and local working-tree synchronization were not supplied and must not be inferred. The previous 39/40 run and stale Playbooks-token regression history remain part of the audit trail; the corrected test rerun is now reported passed. The full frontend test-suite gate for the first representative Phase 09 slice is cleared. ESLint, TypeScript typecheck, and production build are now owner-reported passed; owner visual review at 1920 × 1080 and narrower widths in both themes remains pending. Do not proceed to later Dashboard sections or other screens until the remaining checks and explicit visual acceptance are complete. Continue only on `phase-09`; do not modify other branches or perform integration operations. GitHub Actions remains paused.


## 2026-11-28 — Phase 09 frontend automated checks passed

The owner reports all four frontend automated checks passed locally on Windows 10: `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`. The reported production build used Vite 6.4.6, transformed 33 modules, and completed successfully in 1.15 seconds. Exact test counts/full transcript, runtime versions beyond the reported Vite version, tested HEAD SHA, and local working-tree synchronization were not supplied and must not be inferred. These are owner-run local results, not CI. The full automated verification gate for the first representative Phase 09 slice is cleared. The remaining gate is explicit owner visual acceptance at 1920 × 1080 and narrower widths in both themes, including keyboard focus and reduced-motion behavior. Do not proceed to later Dashboard sections or other screens until visual acceptance is recorded. Continue only on `phase-09`; do not modify other branches or perform integration operations. GitHub Actions remains paused.


## Phase 09 owner acceptance and current layout instruction — 2026-11-28

The owner reports that the first representative Phase 09 slice (shared theme-token foundation and eight-chart Dashboard redesign) is working and accepts the visual result. The owner also directs that the eight Performance charts be placed immediately after the first six primary Performance KPI cards, before the secondary Performance metric grid. Keep the charts inside the Performance disclosure, not inside Market Behaviour. This is a presentation-order change only: preserve the chart series, API-owned values, populations, null/zero distinctions, category completeness, chronology, and backend/frontend authority boundary. Implement only on `phase-09`; update the design direction, implementation plan, README, progress, roadmap, and test evidence. The four automated frontend checks previously reported passed apply to the prior layout; rerun them after this follow-up before claiming the updated layout verified. GitHub Actions remains paused.


## Owner direction: exact five-page WebUI composition — 2026-11-28

The owner explicitly requires production page/card/section arrangements across Dashboard, Journal, Reports, Playbooks, and Settings to match the composition in `design/WebUI/`, not merely its visual styling. Use its compact KPI-first Dashboard, full-width Journal with contextual Trade drawer and centered NEW TRADE overlay, compact tabbed/two-column Reports panels when Reports is authorized, selected-Playbook/thesis plus rules-table arrangement, and compact grouped/two-column Settings layout. See `docs/PHASE_09_DESIGN_DIRECTION.md` and Section 4 of `docs/PHASE_09_IMPLEMENTATION_PLAN.md` for the full mapping.

This layout direction is owner-approved for Phase 09, but execution remains staged: complete verification and visual acceptance of the current Dashboard chart-placement follow-up before changing another page. Then proceed page-by-page with tests and owner review. Use `design/WebUI/` as a layout reference only. Do not port synthetic sample data, prototype calculations, unsupported features, or in-memory persistence. Do not change workbook/API semantics, production fields, validation, persistence, or accessibility behavior. Reduce unnecessary vertical scrolling through compact spatial grouping; preserve normal scrolling for genuinely long/unbounded content and never clip or omit data. Work only on `phase-09`; CI remains paused.


## Phase 09 latest owner verification — 2026-11-28

The owner reports the focused Dashboard test, full frontend test suite, lint, typecheck, and production build all passed on Windows 10 after the Performance chart-placement refinement. This is local owner-run evidence, not CI; exact counts/transcripts, tested HEAD, and local checkout synchronization are not inferred. Visual acceptance of the revised placement remains pending. The owner additionally selected the month-navigable monthly R calendar from `design/WebUI/` for the Dashboard; it should show per-day net R and trade count and weekly R/trade totals, using production API data and existing filter semantics only. Keep the current visual-review gate before implementing it. GitHub Actions remains paused.


## Phase 09 monthly R calendar — owner-approved 2026-11-28

The owner approved the WebUI-style monthly R calendar for the Dashboard Performance section (D-036). Place it after the eight Performance charts and before secondary Performance metrics. It opens on the latest month with eligible Trades, supports previous/next month navigation, shows daily net realized R and Trade count, and shows Sunday-first weekly totals limited to each month's dates. Break-even Trades count and remain numeric zero; empty dates/months are not represented as zero-trade records.

The backend owns exact daily/weekly aggregation in `GET /api/dashboard/aggregates` using the same combined filters and Phase 06 `all_statistics` eligibility. Frontend is presentation/navigation only. Do not port the prototype's synthetic data or mock calculations. No database migration, workbook change, or dependency is authorized. Implementation is on `phase-09`; local verification and owner review are required. GitHub Actions remains paused.


## Phase 09 monthly R calendar verification update — 2026-11-28

The owner reports that the full backend and full frontend test suites passed locally on Windows 10 after the monthly R calendar implementation and Ruff import-order correction. These are owner-reported local results, not CI; do not infer exact counts, transcripts, runtime versions, tested HEAD SHA, or local checkout synchronization. Backend/frontend test-suite gates are cleared for this slice. The Ruff rerun result was not explicitly reported and must not be marked passed; frontend lint, typecheck, and production build after the calendar change are also unconfirmed. Owner visual review/explicit acceptance remains required before work proceeds to another page. GitHub Actions remains paused. Continue only on `phase-09`; preserve all branch-safety rules.


## Phase 09 monthly R calendar header refinement — 2026-11-28

The owner visually accepted the calendar, then requested a compact header with no MONTHLY PERFORMANCE eyebrow, R per month heading, or explanatory subtitle. Place previous/next arrows together at the left and the active Month Year label at the right on the same horizontal axis. This is presentation-only; preserve month navigation, API data, filters, daily/week totals, and empty states. The header refinement is authored on phase-09; rerun frontend verification and obtain owner confirmation before proceeding to Journal. GitHub Actions remains paused.


## Phase 09 monthly R calendar header alignment correction — 2026-11-28

The owner corrected the alignment: active Month Year at the left, previous/next arrows together at the right on the same horizontal axis. Keep the eyebrow, title, and explanatory subtitle removed. This supersedes the previous left-arrows/right-month-label instruction. Preserve calendar data, filters, daily/weekly totals, empty states, and navigation. Rerun frontend checks and obtain owner confirmation before Journal work. Continue only on phase-09; CI remains paused.


## Phase 09 Journal layout implementation — 2026-11-28

The first Journal layout slice is authored on `phase-09`: persistent desktop Trade list-left/editor-right layout, compact API-backed record cards, grouped identity/classification and prices/sizing sections, separate Concept checklist, and Summary/notes followed by Weekly/Daily, 4H/1H, M15, and paired Entry/Exit evidence links. Narrow layouts stack list then editor. Preserve all existing API contracts, backend validation, draft persistence, diagnostics, archived-reference behavior, focus restoration, and field coverage. Do not port prototype mock data/calculations or image paste/drop behavior. No owner verification/visual acceptance yet; do not proceed to another page until this slice is verified and accepted. CI remains paused; work only on `phase-09`.


## Phase 09 Dashboard visual gate cleared — 2026-11-28

The owner approved the corrected monthly R calendar header visually: Month Year left, previous/next arrows grouped right on the same row. This clears the Dashboard visual acceptance gate. The next active slice is Journal composition; do not advance to Playbooks or another page until the Journal's focused/full frontend checks, lint, typecheck, build, and owner visual acceptance are complete. Work only on `phase-09`; CI remains paused.

## Journal composition correction — 2026-11-28

The owner's latest screenshots supersede the earlier persistent Journal split-pane direction. The default Journal must be a full-width Trade View/list. Selecting an existing Trade opens a substantial right-side Notion-like drawer overlay, leaving part of the list visible. NEW TRADE opens a distinct large centered editor overlay. Both editor presentations support Whole page and By timeframe evidence modes using existing fields only: Summary/notes, Weekly/Daily, 4H/1H, M15, Entry, Exit. Whole page displays all sections and pairs Entry/Exit; By timeframe navigates among the same sections. The first persistent split-pane implementation is interim and unaccepted; replace it before requesting review. Preserve production API authority, fields, validation, persistence, drafts, diagnostics, archived references, accessibility/focus behavior; exclude prototype-only image paste/drop and mock behavior. Work only on phase-09; CI remains paused.

## Corrected Journal overlay implementation — 2026-11-28

The interim persistent split-pane has been replaced on phase-09. Journal defaults to a full-width Trade View; an existing Trade opens in a right-side overlay drawer leaving the list visible; NEW TRADE opens in a centered overlay. Both editors have Whole page and By timeframe modes for the existing Summary/notes and five evidence-link fields. Close button and Escape key close the editor; responsive widths are defined. Focused regressions cover these states. All API/persistence/validation/draft/diagnostic/archived-reference behavior is preserved. No backend/API/schema/workbook/dependency/workflow change. Local verification and owner visual acceptance are pending; do not proceed to another page. CI remains paused.


## Latest owner instruction — Edge Ledger is the sole application UI reference (2026-11-28)

The owner uploaded `design/edge-ledger/` on `phase-09-v2` and explicitly directed that it be used **strictly as the UI reference for the whole project**. This supersedes every earlier UI layout/composition direction based on `design/WebUI/` and earlier standalone screenshots. Read `docs/EDGE_LEDGER_UI_REFERENCE.md` and the source prototype comments before any UI planning, coding, review, or documentation changes. Compare each screen to the exact light/dark screenshot targets in `design/edge-ledger/reference/`; match the reference composition, labels, content placement, interaction patterns, and responsive behavior, then implement using the existing React + TypeScript + Vite stack and current repository conventions. Do not copy the prototype's vanilla-JS stack, demo records, mock calculations, or in-memory persistence. Keep all existing workbook/API/domain/persistence authority boundaries. The UI audit and production specification are subordinate to the Edge Ledger UI Reference for UI composition, while their product-scope and implementation constraints remain in force.

**Current branch authorization:** The owner explicitly authorized `phase-09-v2` as the active branch for this new UI-guidance iteration. Work only on `phase-09-v2`; leave `phase-09`, `main`, and every other branch unchanged. Never merge, rebase, force-push, rewrite history, or perform branch integration without new explicit instruction. The v2 branch was created from the exact `phase-09` HEAD `5e9ba6a7b988019b6f5ca8291c584e994759cf98`; its initial commit was verified equal to that base. The owner has since added four commits containing the Edge Ledger reference artifact. Preserve those owner-authored changes. Do not trigger GitHub Actions; CI remains paused.


## 2026-11-28 owner directive — Edge Ledger is the sole UI reference; phase-09-v2 is active

This addendum is the latest controlling project instruction and supersedes all earlier UI-reference and active-branch statements in this historical document, including the old `design/WebUI/` reference in Sections 9 and 15, the older `sakai-rihito`/phase-06/phase-07/phase-08 branch instructions, and the Phase 09 WebUI layout decision.

### Sole UI reference
- The owner explicitly designated `design/edge-ledger/` as the **strict, sole UI reference for the entire project**: Dashboard, Journal, Reports, Playbooks, and Settings.
- Read `docs/EDGE_LEDGER_UI_REFERENCE.md`, the source comments in `design/edge-ledger/app.js`, the measured visual specification and tokens in `design/edge-ledger/style.css`, and `design/edge-ledger/reference/README.md` before UI work.
- Match the supplied Edge Ledger screenshot targets first (1440 × 900, light and dark); adapt second to the existing React + TypeScript + Vite frontend, current FastAPI API layer, CSS conventions, accessibility, and product architecture.
- `design/WebUI/` is superseded. Do not use it as a fallback, co-equal, or alternate UI reference.
- Edge Ledger governs UI composition, labels, placement, hierarchy, visual tokens, and interactions only. It does not override the source workbook, product requirements, validation, calculations, API contracts, persistence schema, or approved engineering/security decisions.
- The prototype's demo trades, mock analytics/formulas, in-memory persistence, and paste/drop image storage are not production requirements. Do not copy them or introduce image upload/storage without explicit approval.
- Existing production UI work is a baseline to reassess, not presumed conformant to Edge Ledger. Obtain owner visual acceptance one screen/slice at a time before proceeding to the next screen.

### Active branch and safety
- The owner created `phase-09-v2` from the exact `phase-09` HEAD `5e9ba6a7b988019b6f5ca8291c584e994759cf98` to provide a separate UI-guidance iteration.
- **Only `phase-09-v2` is authorized for current work.** Preserve `phase-09` as the unchanged baseline. Do not modify `phase-09`, `main`, `phase-08`, or any other branch.
- Never merge, rebase, force-push, rewrite history, or perform branch integration without new explicit owner instruction.
- Read the current `README.md` and this `AI_CONTEXT.md` from `phase-09-v2` before further planning, coding, review, or documentation edits. Fetch back and verify all changed files.
- GitHub Actions remains paused. Do not trigger CI or edit workflow files without explicit authorization.

### Initial Dashboard implementation audit — 2026-11-28
The production Dashboard is API-backed and currently has a separate filter panel, expandable Performance/Risk/Execution sections, six primary KPI tiles, eight Phase 09 charts, and the monthly R calendar. Edge Ledger's Dashboard has a compact heading/filter bar, sample/verdict banner, alert chips, five KPI cards, expectancy/cumulative-R/daily-R analytical row, recent trades plus monthly calendar, and lower Playbook analysis/breakdowns.

Production API support already exists for the five KPI concepts: Net P/L, trade win rate, profit factor, day win rate (under execution behavior KPIs), and average win/loss payoff ratio. The existing API also exposes expectancy inputs, equity curve in equity currency, drawdown, and monthly R calendar. Do not invent a top-level Playbook verdict or treat sample-size sufficiency as proof of edge. A cumulative-R series and a filtered recent-trades summary are not currently part of the Dashboard aggregate response; do not derive them from unrelated/unfiltered client-side data. Any future addition must be justified against the workbook and API contract and implemented in the backend/domain layer.

The first implementation slice is the **shared application shell** (200px reference navigation rail, Edge Ledger theme tokens, compact main frame, top-level navigation and responsive bottom-nav behavior) because the current 248px dark sidebar, 70px top bar, and oversized page padding are visibly inconsistent across all five screens. This slice must not redesign page-specific content. After owner visual acceptance of the shell in both themes and desktop/narrow widths, proceed to the Dashboard top composition slice (heading/filters, sample context, supported five KPI cards) and then the remaining Dashboard regions in Edge Ledger order. The initial shell slice is not yet implemented or tested as of this addendum.


### Shared application shell implementation status — authored, owner verification pending (2026-11-28)

The first Edge Ledger implementation slice is now authored on `phase-09-v2`:
- `frontend/src/App.tsx`: removed the old top breadcrumb bar; moved the existing light/dark toggle into the compact page-heading row; retained the five navigation areas, active state, page focus management, skip link, local-workspace indicator, and existing page components.
- `frontend/src/styles.css`: applied Edge Ledger light/dark tokens, 200px neutral navigation rail, active indigo-tint nav state, 1320px workspace width, compact 22px/26px desktop frame, 22px page heading, and bottom navigation below 900px with safe-area padding.
- `frontend/src/App.test.tsx`: added shell-structure, removed-topbar, compact-heading, and theme-toggle state assertions.

This slice is shared-shell only. It does not change Dashboard filters/metrics/charts/calendar, Journal content/editor behavior, Reports, Playbooks, Settings content, backend/API/domain, database, workbook, dependencies, or workflows. No tests/lint/typecheck/build or browser visual review have been run by the assistant. At the time of this historical entry, owner verification/visual acceptance was pending. The owner subsequently reported the corrected full frontend test suite passed and explicitly accepted the shell visually on 2026-11-28; see the later acceptance entry. Dashboard-specific composition is now authorized.


### Edge Ledger shell verification follow-up — 2026-11-28

The owner reported `npm test -- src/App.test.tsx` passed (4/4), while `npm test` reported 44 passed / 1 failed (45 total). The sole failure was the existing Playbooks WCAG contrast test: light `:root --muted` (#667585) on #f4f5f6 measured 4.325:1. Light/dark contrast tokens were adjusted in `frontend/src/styles.css`; the regression test was not weakened. The token values now meet all contrast thresholds encoded by that test based on independent calculations. Full frontend rerun, lint, typecheck, build, and visual review remain pending. See `docs/TEST_RESULTS.md`.

## Edge Ledger shared-shell owner rerun — 2026-11-28

The owner supplied a Windows 10 rerun transcript after the light/dark contrast-token correction. The full frontend suite reported 44 passed / 1 failed (45 total); the sole failure was not a contrast-ratio failure. `PlaybooksPage.test.tsx` still asserted legacy exact CSS strings for `.nav-code` width 19px and `.panel-foot` padding 15px, while the current Edge Ledger shell uses 17px and 14px. The production stylesheet is not to be changed merely to satisfy these unrelated historical layout assertions. The test was corrected to remove those unrelated assertions and calculate light sidebar contrast from the actual Edge Ledger `--brand-subtle` and `--brand-sidebar` tokens. WCAG thresholds remain unchanged.

The same owner transcript shows `npm run typecheck` completed and `npm run build` succeeded. Although `npm run lint` appeared in the command list, no lint output/result was included; do not record it as passed. Focused/full tests must be rerun after the test-only correction. Owner visual review/acceptance remains pending. These are local owner-run results, not CI; GitHub Actions remains paused and was not triggered.

**Current controlling branch rule:** work only on `phase-09-v2`. Preserve `phase-09`, `main`, and every other branch unchanged. Never merge, rebase, force-push, rewrite history, or perform branch integration without new explicit owner instruction. Read the current README and AI Context before each planning/coding/review/documentation task and fetch back every changed file.

## 2026-11-28 — Owner approval: exact Edge Ledger Dashboard clone and backend/API parity (D-038)

This is the latest controlling Dashboard scope instruction and supersedes D-037's earlier statement that API/schema changes were not authorized. D-037 remains the approved placement map; D-038 authorizes the backend/domain/API additions required to reproduce every Edge Ledger Dashboard widget faithfully.

### Exact Dashboard clone
- Reproduce the complete `design/edge-ledger/` Dashboard composition: same widgets, section order, placements, labels, displayed contents, hierarchy, chart types, and interactions.
- Edge Ledger governs visual and interaction behavior only. The source workbook, this authority hierarchy, documented calculation engine, persisted data, filter populations, and validation semantics remain authoritative for business behavior.
- Do not copy prototype demo records, mock calculations, vanilla-JS implementation, in-memory persistence, or prototype-only features.

### Approved backend/API additions
The owner approved extending `GET /api/dashboard/aggregates` with: overall filtered-population verdict; aggregate total Net R distinct from average R; cumulative-R curve and drawdown strip; all-range daily Net R series; filtered latest-eight recent-Trades projection; global persisted logged-record count for the reference banner; and backend-computed expectancy-widget components (winners-add, losers-take, next-100-Trades projection, break-even win rate). The exact response contract and calculation rules are in `docs/API_CONTRACTS.md` under D-038.

All filter-dependent additions use the existing combined inclusive date/Playbook/Phase/Status filters and Phase 06 `all_statistics` eligibility unless an existing workbook-defined population exception applies. Preserve date-range-only Playbook/Phase/Status comparisons and time-of-day eligibility boundaries. Use Decimal for all financial arithmetic and serialize exact fixed-point decimal strings; no financial calculations belong in React. The cumulative-R curve follows persisted Trade sequence order, begins at zero, and measures drawdown from its running peak. The daily series groups by date-only Trade date and retains zero-R days. Recent Trades use the filtered eligible population, date descending and sequence descending as tie-breaker. The logged-record count is global/unfiltered and includes saved incomplete records.

### Gate and branch rules
- The shared-shell UI acceptance gate has since been cleared by owner-reported frontend test success and explicit visual acceptance. Dashboard UI work is authorized; Dashboard itself still requires its own verification and visual acceptance.
- The owner has reported the corrected full frontend test suite passed and explicitly accepted the shared shell visually. The Dashboard UI gate is therefore cleared. Do not proceed from Dashboard to Reports until the Dashboard itself passes its own owner-run checks and visual acceptance.
- Work only on `phase-09-v2`; preserve `phase-09`, `main`, `phase-08`, and every other branch. Never merge, rebase, force-push, rewrite history, or integrate branches without new explicit owner instruction.
- GitHub Actions remains paused; do not trigger CI or edit workflow files.
- Do not claim local checks pass without owner-supplied output. The owner subsequently reported the D-038 full backend suite passed (212 passed, 1 expected POSIX-only Windows skip); exact tested HEAD and a fresh Ruff result were not supplied. See the later verification entry and `TEST_RESULTS.md`.

### Additional owner instruction for assistant workflow
Before every repository-related answer, reread the current `README.md` on `phase-09-v2` and follow its instructions thoroughly. Continue to read `AI_CONTEXT.md`, `PROGRESS.md`, `ROADMAP.md`, and `DECISIONS.md` at the start of each work session, inspect the current branch state, and fetch back every changed file.

## 2026-11-28 — D-038 backend/API parity implementation authored

The D-038 response-only backend/domain implementation and regression tests are now authored on `phase-09-v2`:
- `backend/app/calculations.py`: adds the total realized-R aggregate to `TradeAggregateMetrics`, a zero-based persisted-sequence cumulative-R curve with signed drawdown points and positive maximum-drawdown magnitude, date-ascending daily-R aggregation including zero-R days, workbook-compatible overall verdict labels, and backend-computed expectancy-card components.
- `backend/app/trades.py`: extends the existing `GET /api/dashboard/aggregates` response with global logged-record count, total Net R, verdict, expectancy components, cumulative-R curve, all-range daily-R series, and up to eight filtered eligible recent Trades ordered by date/sequence descending.
- `backend/tests/test_calculations.py` and `backend/tests/test_trades_api.py`: add pure calculation and API regression coverage for the new fields, boundary conditions, empty populations, filtering, incomplete-record count, date ordering, and recent-row cap.

No route change, database schema/migration, dependency, workbook, workflow, or frontend UI change was made. The existing currency equity curve, monthly calendar, target tests, and separate filter populations remain unchanged by design.

**Verification is pending:** no owner-run Ruff, focused calculation/API pytest, or full backend pytest output has been supplied for this implementation. Do not claim a pass. GitHub Actions remains paused and was not triggered. Update `TEST_RESULTS.md` only after the owner supplies actual Windows 10 results. This backend verification note predates shell acceptance; the shell gate was subsequently cleared. Dashboard UI implementation is now authored, with its own frontend checks and visual acceptance pending.


## Phase 09 D-038 backend verification update — 2026-11-28

The first owner-run Windows 10 verification reports backend Ruff passed and the focused calculation suite passed (121 tests). The focused Trade API suite and full backend suite each report one failure in the same existing aggregate API test: its expected `days_traded = 2` and `daily_win_rate = 0.5` conflict with the independent V-AG-06 reference vector, which counts a zero-net trading day in the denominator. The fixture contains three distinct dates, including a valid break-even-only day; the correct expected values are three days and 1/3. Only the API test expectation was corrected; production calculations were not changed. The corrected API and full backend suites still require owner rerun. The supplied transcript does not include the tested HEAD SHA or local working-tree state. This is local owner-run evidence, not CI; GitHub Actions remains paused. Dashboard UI remains blocked on shared-shell owner verification and explicit visual acceptance.


## 2026-11-28 — Shared shell accepted; Dashboard implementation started

The owner reports the corrected full frontend test suite passed and explicitly accepts the shared Edge Ledger shell visually. Exact test counts, transcripts, tested HEAD, and screenshot observations were not supplied. This clears the shared-shell gate for Dashboard UI work. The first Dashboard composition is authored in `frontend/src/DashboardPage.tsx` and `frontend/src/styles.css`, with recent-trade selection connected to the existing Journal drawer through `App.tsx` and `TradePage.tsx`. It consumes the D-038 aggregate fields for verdict, total Net R, expectancy, cumulative R/drawdown, daily R, recent Trades, and logged-record count. Dashboard-focused tests were updated. This implementation has not yet been owner-run or visually reviewed; do not claim verification or acceptance. GitHub Actions remains paused; continue only on `phase-09-v2`.


## 2026-11-28 — Dashboard test-selector correction

The owner reran the Dashboard checks on Windows 10 after the Dashboard runtime correction. Focused Dashboard Vitest reported 5 passed / 1 failed; full Vitest reported 38 passed / 1 failed. The sole remaining failure was the hierarchy test's global `screen.getByText("Net P/L")` query: the same label correctly appears in the KPI card, chart axis, and multiple comparison-table headers. ESLint completed without reported diagnostics, `tsc -b --pretty` passed, and `vite build` succeeded. This is a test-query ambiguity, not evidence of a production rendering defect.

Corrected `frontend/src/DashboardPage.test.tsx` in commit `477855294d7d164f17d89f46aef5ec9474ff3eeb`: import Testing Library's `within`, scope the five KPI label assertions to the named KPI region, and preserve all production UI behavior. The corrected focused/full test suites have not yet been rerun. Dashboard visual review remains blocked until the owner reports all automated checks passing; Reports remains blocked until Dashboard visual acceptance. GitHub Actions remains paused; work only on `phase-09-v2`.


## 2026-11-28 — D-040 Reports relocation and owner verification update

The owner explicitly confirmed that all frontend tests passed for the D-039 Dashboard refinement and separately approved the Dashboard visually. Exact test transcript, count, environment details, and tested HEAD SHA were not supplied. Record this as an owner-reported frontend test pass only; do not infer lint, typecheck, or build results. This clears the Dashboard gate for beginning Reports.

The owner approved moving all content formerly under the Dashboard disclosure "Additional workbook analysis and comparison detail" into Reports. The Dashboard no longer renders this disclosure. Keep its accepted Edge Ledger composition and existing Playbook-analysis, breakdown-tab, and target-test widgets.

Reports uses the Edge Ledger four-tab layout:
- Overview: compact two-column detailed workbook statistics and execution/discipline metrics, including plan-followed and mistake-tag performance.
- Market behaviour: paired session and weekday panels, plus entry-hour and concept-contribution analysis.
- Risk: adherence bands and drawdown panels, plus all currency equity/drawdown and MAE/MFE excursion diagnostics.
- Compare: Playbook, Symbol, Session, Direction, Phase, Status, and Weekday dimension tabs.

Reuse the existing GET /api/dashboard/aggregates endpoint and the same five Dashboard filters. Preserve the workbook's date-range-only Playbook/Phase/Status comparison populations; other comparison dimensions use combined filters. Never relabel currency equity/drawdown as R. Keep t-stat and MAE/MFE caveats visible. No backend/API/domain/calculation/database/workbook/dependency/CI change is part of this presentation slice.

Reports implementation is authored on phase-09-v2; focused/full Reports tests, full frontend tests, lint, typecheck, build, and owner visual review remain pending. The Dashboard's visual acceptance is received; its frontend tests are owner-reported passed, with exact transcript/count/HEAD not supplied.


D-040 clarification: Reports consumes the exact same Dashboard filter state hoisted in the App shell. It does not render a second independent Reports filter bar. The active Playbook, Phase, Status, From, and To selections persist while navigating between Dashboard and Reports; both pages request aggregates using the same normalized filter values. This mirrors the Edge Ledger prototype's shared filter state.

## 2026-11-28 — D-040 Reports incomplete-response correction

The first owner-run Reports verification passed the focused Reports and Dashboard suites (6 tests each), but the full frontend suite failed (46 passed / 1 failed, 47 total) because the App shell's empty `metrics: {}` fixture exposed an unsafe comparison-row dereference in Reports. Typecheck/build also found two optional Session/Weekday label type errors. ESLint completed with a React Fast Refresh `only-export-components` warning. A correction is authored on `phase-09-v2`: comparison collections are now guarded, optional labels receive a safe fallback, and a focused incomplete-aggregate regression test is added. All corrected checks remain pending owner rerun. Do not claim the Reports gate passed or begin another screen before corrected verification and Reports visual acceptance. GitHub Actions remains paused.

## 2026-11-28 — D-040 Reports incomplete-response correction

Owner subsequently reports all frontend tests passed after the correction and confirms the Reports visual review is satisfactory; screenshots are not required as documentation evidence. This clears the Reports screen gate by owner confirmation. Exact transcript, counts, and tested HEAD were not supplied. Corrected-run lint, typecheck, and build remain unconfirmed. See README and TEST_RESULTS for the evidence boundary.


## 2026-11-28 — Current Phase 09 Journal slice

D-040 Reports is owner-accepted. The owner reports all corrected frontend tests passed and verbally confirms Reports visual review is satisfactory; screenshots are not required as documentation evidence. Exact transcript/count/tested HEAD and corrected-run lint/typecheck/build remain unconfirmed.

The next active slice is the Edge Ledger Journal rework on `phase-09-v2`. The authored UI in `frontend/src/TradePage.tsx` and `frontend/src/styles.css` replaces the previous card-list presentation with the reference Trade View: shared Dashboard filters, API-backed four-KPI row, full-width compact table, keyboard/click row activation, contextual right-side drawer with Notes/Stats/Playbook tabs, and centered Add/Edit modal. Evidence uses only existing persisted notes and the five existing evidence-link fields; no image upload, rich-text HTML, or new persistence fields were added. The Playbook drawer reads existing `GET /api/playbooks` and `GET /api/concepts` definitions and the Trade's existing adherence response; it does not fabricate rule state. Dashboard aggregate values remain backend-owned and are presented without recomputing financial metrics.

The Journal implementation and regression updates are authored, not verified. Focused/full frontend tests, lint, typecheck, production build, and owner visual acceptance are pending. Do not advance to Playbooks until the Journal slice passes owner-run checks and receives explicit owner acceptance. GitHub Actions remains paused. Continue only on `phase-09-v2`; do not modify other branches or integrate history.

## 2026-11-29 — Journal verification syntax correction

The owner's first Windows 10 Journal verification attempt could not compile `frontend/src/TradePage.tsx`: the `filteredTrades` `.filter(...).sort(...)` expression had an extra closing parenthesis. The focused TradePage and App suites did not collect; the full frontend run had 32 passing tests in four suites and two failed-to-load suites. ESLint exited after reporting a React Fast Refresh `only-export-components` warning. Typecheck and build failed at the same syntax error. The extra parenthesis has been corrected on `phase-09-v2` in commit `b116173627402d38ee4518965eb5489d2ed3b664`. This is a syntax-only correction; no verification pass is claimed. Owner must rerun focused TradePage/App tests, full frontend tests, lint, typecheck, and build. Journal visual acceptance remains pending. GitHub Actions remains paused; do not proceed to Playbooks.

## 2026-11-29 — Journal focus and lint correction authored

After pulling the syntax correction, the owner's Windows 10 rerun reported:
- Focused `TradePage.test.tsx`: 12 passed / 1 failed. The sole failure was focus not returning to the originating Trade-table action after cancelling the Edit modal; focus remained on the drawer's EDIT TRADE button.
- Focused `App.test.tsx`: 7 passed.
- Full frontend suite: 51 passed / 1 failed (52 total), the same focus-restoration failure.
- `npm run lint`: failed with two React-hook errors in `TradePage.tsx` (`react-hooks/set-state-in-effect` for synchronously clearing summary state in an effect, and `react-hooks/refs` for passing `event.currentTarget` through the render-defined edit handler). An existing Dashboard Fast Refresh warning also remained.
- `npm run typecheck` and `npm run build`: passed.

Corrected `TradePage.tsx` on `phase-09-v2` in commit `1edebb831330b16307dd8e4047fdd95b126908bd`: focus restoration now targets the row action that opened the drawer (with a drawer-action fallback for programmatically opened Trades); edit handlers no longer receive `event.currentTarget`; aggregate summary state is keyed to the serialized active filter query so stale KPIs are hidden immediately on filter changes without synchronous state resets inside an effect. These changes are authored, not verified. Owner must rerun focused TradePage/App tests, the full frontend suite, lint, typecheck, and build. Journal visual review and explicit acceptance remain pending. Do not advance to Playbooks. CI remains paused; work only on `phase-09-v2`.

### Journal lint-warning cleanup follow-up

The existing `react-refresh/only-export-components` warning in `DashboardPage.tsx` was traced to exporting shared filter types/defaults from the component module. The shared `DashboardFilters`, `PhaseFilter`, `StatusFilter`, and `EMPTY_DASHBOARD_FILTERS` definitions are now in `frontend/src/dashboardFilters.ts`; App, Dashboard, TradePage, and Dashboard tests import them from that module. This is a module-boundary cleanup only; it does not change filter values, state ownership, UI behavior, or API behavior. It is authored on `phase-09-v2` and has not been linted/tested locally. Rerun all frontend checks; do not claim the warning is gone until the owner's ESLint output confirms it.

## Journal display precision follow-up (2026-11-29)
- Owner explicitly requested that Journal numeric values be displayed with exactly two decimal places.
- `TradePage.tsx` now formats read-only numeric values using decimal-string ROUND_HALF_UP logic; it does not convert financial values through JavaScript floating point for rounding.
- This is display-only. Input values, API payloads, database values, and backend calculations remain unchanged and full precision is retained.
- Regression test uses the reported value `1022.784810126582278481012658` and expects `1022.78`. Latest changes await owner-run frontend verification.

 
## Owner verification follow-up — Journal display and static checks (2026-11-29)

The owner ran local Windows 10 checks after pulling `c1d5ce1` and `3d4817d`. At `c1d5ce1`, focused TradePage tests passed 13/13, App tests passed 7/7, and the full frontend suite passed 52/52. ESLint failed on `react-hooks/refs` at the drawer Edit callback; TypeScript typecheck and production build failed because ReportsPage and its test still imported `DashboardFilters` from DashboardPage after the type was moved to `dashboardFilters.ts`. After pulling `3d4817d`, the new Journal decimal-format regression test failed only because `1022.78` intentionally appears in both the KPI and table and the test used a single-element query; full suite was 52/53. The same lint/type errors remained. These defects were corrected in source: Reports imports now use `dashboardFilters.ts`; the drawer edit callback passes its event target into a ref-free handler; repeated-value assertions accept both valid occurrences; and all Journal read-only R/P&L result displays, including saved preview and detail drawer, use two-decimal formatting. Corrected revision still requires owner verification. Do not claim lint, typecheck, build, or tests pass for the corrected revision until output is supplied.


## 2026-11-29 — Journal focus restoration follow-up

The owner's Windows 10 rerun after pulling `566ab4e` reported the two-decimal formatting regression passed, focused TradePage tests 13 passed / 1 failed, and the full frontend suite 52 passed / 1 failed. The only test failure remained editor-cancel focus restoration: the drawer Edit callback replaced the saved originating table-row action with the drawer Edit button. ESLint reported `react-hooks/refs` at the callback that passed `event.currentTarget` to the helper. The fix is authored on `phase-09-v2` in commit `7a5cfe58c3b7476bbc0395ba845da6614d349340`: `editTrade` now selects the saved row trigger or a drawer Edit fallback inside the event handler; the JSX callback no longer passes `event.currentTarget`. The owner output did not include typecheck or build results, so those are unconfirmed for this revision. Rerun focused/full frontend tests, lint, typecheck, and build. Journal visual review and explicit acceptance remain pending; do not advance to Playbooks. GitHub Actions remains paused.


## Journal editor layout checkpoint (2026-11-29)

The owner reports the first four Journal visual checks complete: desktop light theme, desktop dark theme, narrow responsive layout, and Trade drawer/navigation. The current New/Edit Trade editor was then reworked to follow the authoritative Edge Ledger modal composition: header with Save/Close, selector bar ordered Symbol, Direction, Date, Time, Playbook, Phase, Status; a 320px left column for backend-supplied saved result, numeric inputs, and role-grouped Playbook checklist; and a right Evidence and notes column with Whole page / By timeframe modes. Existing notes and evidence-link fields, incomplete-draft behavior, API save/validation, diagnostic display, archived historical references, and focus restoration remain in place. Financial analytics remain backend-owned; the editor does not calculate a live result in the browser. Archived Concepts remain unavailable for new selection and are identified as excluded from new-Trade adherence.

Implementation commits on `phase-09-v2`: `beaee5a` (editor structure), `bbe901c` (Edge Ledger modal styling), `fad9491` (historical Concept retention), `f84a0f0` (layout regression coverage), `ea97f62` (close action/archive guidance), and `eb33dcb` (focus test update). This revision has not been owner-run. Do not claim tests, lint, typecheck, build, or editor visual acceptance. Keep the Journal gate open and do not begin Playbooks. GitHub Actions remains paused; no branch integration is permitted.


## 2026-11-29 — Journal editor callback verification handoff

The owner pulled `phase-09-v2` at code commit `cfe8698262472a640482ed8e8c699f60bb6dfe48` and ran the frontend checks on Windows 10. Owner-reported results: `npm test -- src/TradePage.test.tsx` passed 15 tests; `npm test -- src/App.test.tsx` passed 7 tests; full `npm test` passed 54 tests. `npm run lint` failed with one `react-hooks/refs` error because the drawer Edit handler called a function that read a ref; `npm run typecheck` failed because the Stats editor handler passed a second argument to a one-argument function; `npm run build` was blocked by that TypeScript error. The follow-up correction changes `editTrade` to receive the actual invoking button as an explicit argument, removes the drawer-button ref read, and adds focus-restoration regression coverage for both drawer Edit and Stats numeric Edit. The correction is authored but has not yet been run locally. Do not claim lint/typecheck/build pass until the owner reruns them on the corrected commit. GitHub Actions remains paused; do not trigger CI.


## 2026-11-29 — Follow-up owner verification of Journal editor callback correction

The owner pulled `caa8e601440c7212a38e2e0df1d82bb9e929859f` on Windows 10. Reported results: focused TradePage tests passed 16/16; App tests passed 7/7; full frontend suite passed 55/55; `npm run typecheck` passed; `npm run build` passed (Vite 6.4.6, 35 modules transformed). `npm run lint` still failed with one `react-hooks/refs` error at the drawer Edit JSX because `event.currentTarget` was passed into `editTrade`, which writes the value into a ref. The follow-up correction moves the `editTriggerRef.current = event.currentTarget` assignment directly into each Edit button's event handler and restores `editTrade(trade)` to a one-argument state-transition helper. This avoids passing the DOM element into a helper that accesses a ref. The correction is authored but awaits owner rerun. Results are owner-reported local checks, not CI; GitHub Actions remains paused.


## 2026-11-29 — Journal Edit focus-target lint correction

The owner reran Windows 10 frontend checks after commit `c8742fd`:
- `npm test -- src/TradePage.test.tsx`: PASS, 16/16.
- `npm test -- src/App.test.tsx`: PASS, 7/7.
- `npm test`: executed; the pasted output was interleaved with lint/typecheck/build output and did not include a reliable final Vitest summary, so the full-suite pass count is **unconfirmed**.
- `npm run lint`: FAIL, one `react-hooks/refs` error. ESLint still treated the inline JSX callback's `editTriggerRef.current = event.currentTarget` assignment as ref access during render.
- `npm run typecheck`: PASS.
- `npm run build`: PASS (Vite transformed 35 modules and completed the production build).

**Correction authored on `phase-09-v2` in commit `5fa3a38e9717bf4433afd869fa99e6ba283d569f`:** replaced the Edit-trigger ref with React state holding the invoking element; introduced a named `handleEditTrade` event handler passed directly to both Edit buttons; and kept `editTrade(trade)` as a state transition with no ref access. New Trade focus restoration now uses the same state-held trigger. This preserves the intended focus-return behavior while removing ref reads/writes from JSX callback expressions. No API, backend, calculation, persistence, workbook, dependency, workflow, or visual-layout changes were made.

**Verification:** this latest correction has not been run by the owner. Rerun focused TradePage/App tests, the full frontend suite, lint, typecheck, and build. Journal editor visual review and explicit Journal acceptance remain pending; do not begin Playbooks. GitHub Actions remains paused and was not triggered.


## 2026-11-29 — Journal KPI gauge and editor width refinement

Based on the owner's supplied screenshots, the Journal Trade win % gauge track is now neutral (`var(--line)`) instead of using the loss/danger color; the positive measured arc remains green. This avoids presenting the neutral remainder of a win-rate gauge as a loss state.

The New/Edit Trade editor layout now explicitly stretches to the available content width. The 320px left sidebar remains fixed, while the Evidence and notes column fills the remaining right-hand space; its fieldset is explicitly full-width and border-box sized. The existing responsive breakpoint continues to stack the editor columns at 900px and below. This is a CSS-only presentation change; no API, workbook, calculation, persistence, or data behavior changed.

The owner has not yet supplied a post-change local test/build run or visual acceptance. Recheck New Trade and Edit Trade at 1440 × 900 and narrow width, in light and dark themes. Keep the Journal acceptance gate open and do not begin Playbooks. GitHub Actions remains paused.


## 2026-11-29 — Trade win % KPI surface refinement

Following the owner's reference screenshot, the Journal's third KPI card (Trade win %) now has a transparent background rather than the filled surface used by the other KPI cards. Its existing border, spacing, typography, neutral gauge track, and green win-rate arc are retained. This is a CSS-only visual adjustment; no data or calculation behavior changed.

The owner has not yet supplied local verification or visual acceptance for the combined Journal changes. Recheck both themes and the responsive layout after pulling. Keep the Journal acceptance gate open; do not begin Playbooks. GitHub Actions remains paused.


## 2026-11-29 — Corrected Trade win % gauge track color

Clarification from the owner: keep the Trade win % KPI card background as before (the filled card surface); the unwanted danger color was the **bar track**, specifically the shared `.trade-kpi-gauge, .trade-kpi-wl` background. The CSS now removes the transparent-card override and changes that shared track from a danger/surface color mix to the neutral theme line token (`var(--line)`). The green success fill remains unchanged. This corrects the interpretation of the prior visual request; no KPI data, calculation, or layout behavior changed.

The owner has not yet rerun local checks or confirmed the rendered result after this CSS correction. Verify both light and dark themes and rerun frontend checks. Journal visual acceptance remains pending; do not begin Playbooks. GitHub Actions remains paused.


## 2026-11-29 — Remove Trade win % gauge track background entirely

Owner clarification: do not replace the danger-colored gauge track background with another color. The `background` declaration is now removed entirely from the shared `.trade-kpi-gauge, .trade-kpi-wl` rule. The rule retains only its height, overflow, and border-radius declarations. The KPI card surface remains unchanged; the green value/fill styling remains governed by its separate existing rule. This is a CSS-only change with no data or calculation impact.

Owner local verification and visual confirmation for this exact revision remain pending. GitHub Actions remains paused; continue only on `phase-09-v2`.


## 2026-11-29 — Journal owner verification and visual acceptance

The owner confirms that all requested Journal frontend checks now work: focused TradePage tests, focused App tests, the full frontend test suite, ESLint, TypeScript typecheck, and production build. This is owner-reported local verification on the owner's Windows 10 environment, not GitHub Actions CI. Exact command transcripts, test counts, runtime versions, local working-tree state, and tested commit SHA were not supplied and are intentionally not inferred.

The owner also explicitly confirms the Journal visual review is satisfactory and that screenshots are not required as documentation evidence. This verbal confirmation is accepted as the owner visual-acceptance record for the New/Edit Trade editor and the Journal slice, including the previously reported desktop light/dark, narrow responsive, and drawer/navigation checks. No independent screenshot inspection is claimed.

**Journal gate: CLEARED.** Focused/full frontend tests, lint, typecheck, production build, and owner visual acceptance are accepted on the evidence stated above. This is not a claim of CI success. GitHub Actions remains paused and was not triggered. Work remains restricted to `phase-09-v2`; no other branch was changed. Playbooks may now begin as the next Phase 09 slice, subject to the existing roadmap and AI Context instructions.


## 2026-11-29 — Owner-approved floating toolbar shell override

The owner explicitly requests replacement of the oversized sidebar with the supplied `design/references/toolbar/` reference. This applies to the shared navigation shell before Playbooks begins. Implement only on `phase-09-v2`. Preserve Edge Ledger page compositions and the repository's theme palette. The toolbar must float at center-left, overlay rather than reserve layout width, auto-hide/reveal by pointer proximity, blur only its own surface, provide Add Trade at the top, show active navigation by highlight only, and reveal labels on hover/focus. Retain keyboard navigation, touch access, reduced-motion behavior, and the skip link. Do not trigger GitHub Actions CI.


## 2026-11-29 — Floating toolbar verification and owner visual acceptance

The owner confirms the corrected floating-toolbar revision on `phase-09-v2` passes the previously requested Windows 10 frontend checks: focused App tests, focused TradePage tests, full frontend tests, ESLint, TypeScript typecheck, and production build. The owner also confirms the visual tests/review passed. This verbal confirmation is accepted as the toolbar's owner visual-acceptance record; no independent screenshot inspection is claimed. Exact command transcripts, counts, runtime versions, local working-tree state, and tested HEAD SHA were not supplied and are not inferred. This is owner-reported local verification, not CI. GitHub Actions remains paused and was not triggered. The shared-shell gate is cleared; Playbooks is the next Phase 09 slice. Continue only on `phase-09-v2`.


## 2026-11-29 — Playbooks implementation and archive visibility

The owner approved the Phase 09 Playbooks implementation recommendation: add read-only backend performance data for the selected Playbook and its Concepts; keep financial/statistical calculations in the backend; do not add database/schema/workbook/dependency/workflow changes. The Playbooks UI adds selected-Playbook tabs, summary metrics, role-grouped Concept rows, and API-backed Used/follow-rate/Net-R/profit-factor/win-rate values. The prototype-only Input and Required-to-save fields are omitted because the production Concept model does not support them. Follow rate is present Trades divided by eligible Playbook Trades; per-Concept Net R is the sum of R multiples for present Trades; PF and win rate use net P/L, consistent with workbook profitability basis. The population includes date-range-valid, Phase 06 all_statistics-eligible Trades for that Playbook, both TAKEN and MISSED, without Dashboard Phase/Status filters.

Playbook archiving uses the existing archive endpoint and archive flag. The active Playbooks UI fetches `/api/playbooks?active_only=true`; archived items disappear from active tabs/list. Do not delete Playbook rows or historical Trade references. The restore endpoint remains available for recovery, but the normal UI does not show archived Playbooks or a restore list. Existing Trade reads and analytics must continue resolving archived historical references.

Implementation is authored on `phase-09-v2`. Owner-run backend Ruff/pytest and frontend focused/full tests, lint, typecheck, production build, and Playbooks visual acceptance remain pending. GitHub Actions remains paused and must not be triggered.


## 2026-11-29 — Playbooks backend verification checkpoint

The owner reports Windows 10 backend pytest success for Playbooks: 46 focused Trade API tests passed; the full backend suite passed 214 with one expected POSIX-only permission test skipped. Ruff initially failed on one E501 line in the Playbooks regression test; the line was reformatted in commit 55d91464086e24cd8322932ef2418ceef72c6202, pending owner rerun. These are owner-run local results, not CI. Playbooks frontend checks and visual acceptance remain pending; do not begin Settings until both gates clear. GitHub Actions remains paused. Continue only on phase-09-v2.


## 2026-11-29 — Playbooks frontend verification findings and correction authored

The owner ran the first Windows 10 frontend verification batch. Focused Playbooks tests: 2 failed, 15 passed. Full frontend suite: 2 failed, 57 passed. ESLint: one error in `PlaybooksPage.tsx` at the performance-loading effect (synchronous state updates inside the effect). TypeScript typecheck and production build passed. The two failures were: (1) the tab test expected both management tabpanels to exist, but the Playbooks panel was conditionally mounted only for the editor/empty-selection view; (2) the performance test used an unscoped `getByText("Concept One")`, which matched the same Concept in the management catalog and performance table.

Correction authored on `phase-09-v2`:
- The Playbooks management tabpanel now remains mounted and owns the Playbook selection tabs, management editor/list, and selected-Playbook performance view. It is hidden when the Concepts tab is active, preserving the tab's accessible control relationship across views.
- Performance loading is derived from whether the response snapshot belongs to the currently selected Playbook object. The effect now only performs the request and records its asynchronous result/error; it no longer synchronously clears or sets loading state.
- The duplicate-name regression assertion is scoped to the Rules table.

Frontend implementation commit: `f0765aeeddf2a913a45214399b999238f942a853`; focused test correction commit: `c397eb547bdda90782ba47e99ccd1ad67c7cc0e6`. These changes are authored, not yet rerun locally. The initial passing typecheck/build do not verify this corrected revision. Rerun focused/full frontend tests, lint, typecheck, and production build on the latest branch tip. Then perform owner visual review in light/dark at 1440 × 900 and narrow widths and explicitly accept Playbooks before proceeding to Settings. No backend, API, calculation, schema, workbook, dependency, workflow, or CI changes. GitHub Actions remains paused.


## 2026-11-29 — Playbooks frontend rerun exposed null-snapshot guard defect

The owner fast-forwarded `phase-09-v2` to `89a09bdc41973d8bbbc0a2b33a9c6a0c99a05fee` and ran the requested Windows 10 frontend batch. The focused Playbooks suite reported 16 failed / 1 passed; the full suite reported 16 failed / 43 passed. The common root cause was a render-time TypeError in `PlaybooksPage.tsx`: optional chaining in the snapshot comparison allowed the `null` snapshot and `undefined` selected Playbook to compare equal, then attempted to read `.data` from null. TypeScript independently reported TS18047 at the same expression; therefore the production build also failed. ESLint completed without a reported error in the supplied transcript. The failures are a cascading render failure from this one defect, not 16 independently diagnosed behavior regressions.

Correction authored on `phase-09-v2` in commit `dfb6f5ec92d78f07ec64b857acfcbf6b5ed0fe2f`: explicitly require `performanceSnapshot !== null` before comparing its Playbook and reading its data. This preserves the intended derived-loading approach and addresses the null dereference/type narrowing issue.

This correction has not yet been run by the owner. Rerun focused/full frontend tests, lint, typecheck, and production build on the latest branch tip. Visual review remains blocked until automated checks pass. Do not begin Settings. No backend, API, calculations, schema, workbook, dependencies, workflows, or CI changes. GitHub Actions remains paused.


## 2026-11-29 — Playbooks frontend rerun and remaining test assertion

The owner fast-forwarded the Windows 10 checkout to `2c8357708c2a4ab8ded8318c471dddfd02d2e42f` and ran the requested frontend commands from the already-open `frontend` directory. The extra `cd frontend` therefore produced a harmless path error (`frontend\\frontend` did not exist); the subsequent npm commands still ran from the correct frontend directory, as confirmed by Vitest's reported project path.

Results on that commit:
- Focused Playbooks tests: **1 failed, 16 passed**.
- Full frontend suite: **1 failed, 58 passed** across 6 files.
- ESLint: no error reported; the transcript proceeded to typecheck.
- TypeScript typecheck: completed with no reported error.
- Production build: **passed** (Vite 6.4.6; 35 modules transformed).

The remaining failure is only an ambiguous test query in the large Playbook library test. `Custom playbook 151` intentionally appears twice inside the Playbooks panel: once as a selection button and once as the editor heading. The assertion used `getByText`, which requires a unique match. The production UI behavior is not implicated by this failure.

A narrow test-only correction was committed on `phase-09-v2` as `d5c2dbe09c85e24aae715c381bdc3b1750433cce`: the assertion now targets the Playbook selection button by accessible role and name. No application code, API, calculation, persistence, schema, workbook, dependency, workflow, or CI behavior changed.

The corrected test has **not** yet been rerun by the owner. Rerun the focused Playbooks tests and full frontend checks on the latest branch tip. Playbooks visual review/explicit acceptance remains pending; do not begin Settings. GitHub Actions remains paused and was not triggered. These are owner-run local results, not CI.


## 2026-11-29 — Playbooks frontend rerun: second duplicate assertion found

The owner fast-forwarded the Windows 10 checkout to `4ce4346588c7110502e7a749a4808fd1656f6c98`. The shell was already in the repository's `frontend` directory, so the extra `cd frontend` failed harmlessly; the subsequent npm commands still ran from the correct frontend project, confirmed by Vitest's reported project path.

Results on `4ce4346`:
- Focused Playbooks tests: **1 failed, 16 passed**.
- Full frontend suite: **1 failed, 58 passed** across 6 files.
- ESLint: completed without a reported error.
- TypeScript typecheck: completed without a reported error.
- Production build: **passed** (Vite 6.4.6; 35 modules transformed).

The previous test-only correction changed the initial assertion for `Custom playbook 151` to target its selection button, but the same test had a second unscoped `getByText("Custom playbook 150")` assertion after search. The selected Playbook name is also rendered in the editor heading, so this query returned two elements. This is a second ambiguous assertion in the same regression test, not an application failure.

The remaining assertion now targets the selection button by role and accessible name. This test-only change is committed on `phase-09-v2` as `b0cf298fb94fd889c1e70d5845cb9b4c0ca369af`. No application code, API, calculations, persistence, schema, workbook, dependencies, workflow, or CI behavior changed.

The owner has not yet rerun this revision. Rerun the focused Playbooks tests, full frontend tests, lint, typecheck, and build from the current `frontend` directory without changing directories. Playbooks visual review and explicit acceptance remain pending; do not begin Settings. GitHub Actions remains paused and was not triggered. These are owner-run local results, not CI.


## 2026-11-29 — Playbooks search assertion scope

The Playbook selector buttons and the searchable `All playbooks` catalog list are separate UI surfaces. Search filters the catalog list; it does not remove Playbooks from the selector. Regression assertions for search inclusion/exclusion must be scoped to the `All playbooks` region, not the entire Playbooks tabpanel. Do not change selector behavior to satisfy a test that conflates these surfaces. Test-only correction `28672e363c36e17ccb39738078c6f46e2a8eaa4a` scopes both assertions to that region; owner verification remains pending.


## Owner-approved Playbooks model/UI extension — D-043 (2026-11-29)

D-043 supersedes D-042 only for Concept input properties and Playbooks presentation. Persist Concept input_type (CHECKBOX, NUMBER, DROPDOWN), required_to_save (boolean), and ordered Dropdown options. Dropdown requires a non-empty, trimmed, unique option list. Checkbox and Number have no options. Reject incompatible payloads; clear Dropdown options atomically when switching type or reject the update. Existing Concepts migrate to CHECKBOX, false, and no options. Preserve IDs, order, roles, archive state/timestamps, PlaybookConcept relations, TradeConceptPresence rows, and historical Trade references.

Keep the current searchable ordered Concept Library and Playbook Library list views. Add dedicated New Concept and Add Playbook actions with centered modals styled after the Edge Ledger Concept Definition and Playbook definition cards. Concept editor includes input type, Required to save, and conditional Dropdown options. Playbook editor includes editable name, thesis, entry trigger, stop-loss rule, target/exit rule, invalidation, and archive action. Retain the selected-Playbook Rules grouping and Used, Required to save, Follow rate, Net R, Profit factor, and Win rate. Remove the Rules table Input column; input type belongs in the Concept Library. Add New Rule/Concept to attach existing active Concepts without duplicates and provide a route to create a Concept.

Analytics remain backend-owned and scoped to the selected Playbook; do not show them as global Concept metrics. Trade entry consumes persisted input definitions; preserve Checkbox behavior and add typed Number/Dropdown values with Dropdown option validation. Required-to-save validation must preserve incomplete drafts and must not silently become workbook statistical eligibility. Keep financial/statistical calculations in backend Decimal code.

D-043 authorizes the necessary SQLite/Alembic, model, API, Trade-entry UI, Playbooks UI, and regression-test changes only. No workbook, dependency, workflow/CI, unrelated feature, or branch changes. Work only on phase-09-v2; CI remains paused. Do not begin Settings until Playbooks automated verification and owner visual acceptance clear.


## D-043 implementation state — 2026-11-29

The D-043 code is authored on phase-09-v2 but is not yet owner-verified. Current changes include migration 0006, Concept input fields/options, typed Trade Concept values, API read/write validation, Trade entry controls, hybrid library/modal UI, the New Rule/Concept picker, and new regression tests. Treat all of this as **implementation authored, verification pending**. Do not claim tests, lint, typecheck, build, migration upgrade, or visual acceptance have passed.

Compatibility rules implemented:
- Existing Concepts migrate to CHECKBOX, required_to_save=false, and no options.
- TradeConceptPresence retains its existing present flag and gains nullable value text. Historical checkbox rows keep value=NULL.
- Trade payloads retain concept_ids as the set of present Concepts and add concept_values keyed by Concept ID for Number/Dropdown values. Number values are normalized decimal strings; Dropdown values must exactly match an active option.
- Required-to-save applies to active Concepts when all seven existing core Trade fields are complete. Incomplete drafts remain saveable; required Concept inputs do not become statistical eligibility rules.
- Once a Concept has a Trade presence row, its input type cannot be changed. Dropdown options already used by Trade values cannot be removed. Create a new Concept for a different input type to preserve historical meaning.
- The selected-Playbook performance API exposes required_to_save per Concept. Follow rate, Net R, PF, and win rate remain backend-owned and Playbook-scoped.
- The global Concept Library remains a searchable list. Its editor and the Playbook editor are centered modals. The Playbooks Rules table has no Input column; it retains Required to save and the existing analytics. New Rule/Concept attaches existing active Concepts and links to Concept creation.

The branch remains phase-09-v2 only. Do not trigger GitHub Actions. Settings remains blocked until all Playbooks automated checks and owner visual acceptance are complete.


## 2026-11-29 — D-043 backend verification report

The owner ran the focused D-043 backend regression batch on Windows 10: **72 passed** across `test_concept_input_migration.py`, `test_catalog_management.py`, and `test_trades_api.py`. The full backend suite reported **222 passed, 1 skipped**; the skip is `test_database_paths.py:72`, which checks POSIX permission semantics and is expected on Windows. These are owner-reported local results, not CI. Ruff found one I001 import-order issue in migration 0006. That import-only correction is committed as `69d7bb5045b5ba031c9390af1b471222fd35e8a6`; Ruff rerun is pending. No frontend D-043 checks or visual acceptance are established by this backend run. GitHub Actions remains paused. Settings remains blocked.


## 2026-11-29 — Dropdown option test fixture correction

The owner-run frontend batch found one failing Playbooks test. The test supplied a literal backslash-n sequence where the Concept editor expects actual line breaks (one Dropdown option per line). Production code correctly splits the textarea value on newline characters. The fixture is corrected to use an actual newline; this is a test-only change. Rerun focused and full frontend tests, lint, typecheck, and build before marking the frontend gate passed. Owner-reported initial results: 60 tests passed, 1 failed; lint, typecheck, and build passed. GitHub Actions remains paused; visual acceptance remains pending.


## Owner-approved D-044 Playbook-scoped Concept rule refinement — 2026-11-29

D-044 supersedes the D-043 global Concept Role and Required-to-save placement. Concept Definition Add/Edit UI contains only Concept name and Input type. Dropdown options are managed in a separate Manage Options action from the Concept Library list. A Dropdown Concept may be created with no options, then configured separately; Trade values still must match a saved option. Checkbox and Number Concepts do not have option lists.

Each Playbook owns its Concept rule assignments. The `playbook_concept` relationship is authoritative for:
- `selected` / UI label **Used**
- `role`: REQUIRED, ANY_OF, VETO, or TAG
- `required_to_save`: whether a complete Trade assigned to this Playbook must include the Concept

The same Concept may have different Role and Required-to-save settings in different Playbooks. Unspecified Playbook relationships default to Used=false, Role=TAG, and Required-to-save=false; explicitly selected rules set Used=true. Existing relationships retain their current behavior through migration `0007_playbook_concept_rules`, which copies the legacy Concept role and Required-to-save values onto each existing relationship. Do not use the legacy global Concept fields for current Playbook or Trade behavior.

`GET /api/playbooks` returns `concept_rules` as well as backward-compatible `selected_concept_ids`. Create/update requests accept per-Playbook rule assignments. When supplied, `concept_rules` is authoritative; omitted relationship rows remain unchanged. Trade adherence uses each selected relationship's Role. Required-to-save validation applies only to Used and Required-to-save relationships for the Trade's selected Playbook; it does not leak to another Playbook and does not affect statistical eligibility. Incomplete drafts remain saveable.

Playbook Add/Edit/View uses one centered definition surface with a rule table containing Concept, Used, Role, and Required to save. Do not add an Input column. View mode is read-only: field/checkbox/role interaction prompts whether the owner wants to edit the actual Playbook; only after confirmation switch to Edit mode. The explicit Edit Playbook action is also available.

The current implementation adds migration 0007, per-Playbook API/model behavior, the separate Dropdown options endpoint, Trade editor role overlay, Playbooks modal/view behavior, and regression tests. All new D-044 changes are authored but **verification is pending**. Do not claim backend/frontend tests, Ruff, lint, typecheck, build, migration upgrade, or visual acceptance passed until the owner runs the current branch tip. GitHub Actions remains paused. Continue only on `phase-09-v2`; do not begin Settings until Playbooks automated checks and owner visual acceptance are clear.


## 2026-11-29 — D-044 targeted verification corrections

The first owner-run D-044 verification transcript identified a migration regression (legacy Concept `required_to_save` remained true after its value had been copied to the Playbook relationship), a Ruff import-order issue, ambiguous Playbooks checkbox test selectors, an escaped-newline Dropdown test fixture, and a Trade editor fixture that still modeled the superseded Concept-global Role/Required-to-save contract.

Targeted corrections are authored on `phase-09-v2`:
- Migration 0007 now clears the legacy Concept-level `required_to_save` compatibility field after copying it to existing PlaybookConcept rows. The relationship-level values remain authoritative and preserve the prior behavior.
- Migration import ordering is corrected.
- Playbooks tests use exact Used/Required-to-save accessible names, assert the relationship-level create payload, and use actual newline characters for Dropdown options.
- The typed Trade editor test supplies relationship-level rules from the selected Playbook and neutral legacy Concept fields.

Commits: `d60b724658ea5244ef32801a7a3091e12c05f7ed`, `7d053b84be604f170f86d9eb1e7199bd51bff38c`, and `cb0dd40087a30f37070856a486767395f32ece47`.

These corrections have not been executed locally. Do not treat earlier failing counts as results for this revision. Run the full D-044 backend/frontend verification and migration upgrade on the current branch tip; visual acceptance remains pending. GitHub Actions remains paused and must not be triggered. Settings remains blocked.


## 2026-11-29 — D-044 follow-up verification findings

The owner uploaded a Windows PowerShell transcript for branch HEAD `337ea329831391546725e1d23a8c0b5b26e730d9`. The fast-forward pull and HEAD check succeeded. Backend Ruff/pytest did not execute because the shell was already in the frontend directory, making the root-relative `.venv\Scripts\python` path invalid; the subsequent `Set-Location frontend` also attempted a nonexistent nested directory.

Frontend tests ran: focused Playbooks/Trade tests reported 35 passed and 2 failed; the full suite reported 61 passed and 2 failed. Remaining test failures were an ambiguous Used checkbox query for Custom concept 150 and a typed Trade test that did not select its Playbook before asserting the Playbook-scoped Required-to-save marker. Frontend lint emitted no reported diagnostics. Typecheck and build failed with 21 TypeScript errors caused by a nullable mapped Playbook Concept array and an incompatible type predicate in `TradePage.tsx`.

Follow-up corrections are authored on `phase-09-v2`:
- Replace the Boolean type-predicate filter with an explicit non-null filter so TypeScript narrows the mapped Playbook Concept entries correctly.
- Use the exact accessible name `Use Custom concept 150` in the large-catalog test.
- Select `PB01` in the typed Trade editor test before asserting its relationship-scoped Required-to-save marker.

Commits: `7abe8a3c07ea4289a2183febd7367235756d5758`, `ffa055ac4e45386bd0aaea9be51289d794d9117a`, and `427b475198994bb5b8277bbd7a0a85ab13bcedd1`.

No post-correction tests have run. The lint command reported no diagnostics in the transcript, but the overall gate is not cleared. Re-run backend checks from the repository root, then frontend checks from `frontend`, on the latest HEAD. GitHub Actions remains paused. Settings remains blocked.


## 2026-11-29 — D-044 latest verification state

Owner-run Windows 10 verification on `phase-09-v2` HEAD `305a13102a9a8e797d18300b2068bc2c319f249d`: Ruff passed; focused backend tests 75 passed; full backend suite 225 passed / 1 expected POSIX-only skip; frontend lint emitted no diagnostics; frontend typecheck and production build passed. Focused frontend tests had 36 passed / 1 failed; full frontend tests had 62 passed / 1 failed. The single failure is a test query ambiguity: the global Journal filter and Add Trade dialog each label a select as Playbook. The test correction now scopes the query to the Add Trade dialog using Testing Library `within`; this correction is authored but not owner-verified. Do not claim the frontend test gate is clear until focused and full frontend suites pass on the new commit. Migration upgrade and Playbooks visual acceptance are still pending. Do not begin Settings. GitHub Actions remains paused and must not be triggered.


## 2026-11-30 — Phase 09 Playbooks gate cleared; Settings active

The owner reports that all frontend tests for the D-044 Playbooks slice passed and that the visual checks were completed and accepted. Exact test counts, tested HEAD SHA, and a transcript were not supplied; do not invent them. The earlier Windows 10 backend evidence remains the recorded result for HEAD `305a13102a9a8e797d18300b2068bc2c319f249d`: Ruff passed, focused backend tests 75 passed, full backend suite 225 passed with one expected POSIX-only skip. No GitHub Actions run is implied.

The Playbooks slice is owner-accepted. Settings is now the active Phase 09 screen. Its existing `GET /api/settings` / `PUT /api/settings` contract, settings model, validation, and persisted values remain authoritative. The Settings UI is being reorganized into the compact Edge Ledger single-card composition: P/L mode first; two-column profile fields; and retained instrument multipliers, editable sessions, mistake tags, and the existing data-portability status note. This is a presentation-only change. Do not add migrations, APIs, dependencies, workbook changes, workflow changes, or placeholder import/export/backup actions. Import/export and backup/recovery remain separate approved workflows and must not be represented as implemented.

Current Settings source changes are authored on `phase-09-v2`; owner-run focused/full frontend tests, lint, typecheck, production build, desktop light/dark comparison at 1440 × 900, narrow layout, keyboard/focus review, and explicit Settings visual acceptance remain pending. GitHub Actions remains paused. Continue only on `phase-09-v2`; do not merge, rebase, force-push, rewrite history, or modify another branch.


## 2026-11-30 — Settings verification regression correction

The first owner-run Settings verification reported 62 passed / 1 failed in the full frontend suite. The only failure was a stale exact CSS assertion in `PlaybooksPage.test.tsx` expecting the old Settings control dimensions (38px height, 10px horizontal padding); the compact Settings layout correctly uses 33px height and 9px horizontal padding. The test-only assertion correction is committed as `527546625697881bf35509b2dbacb64664bd1344`. No production CSS or behavior changed. The focused Settings test previously reported 4 passed; lint, typecheck, and build did not trigger their failure guards in the supplied transcript, but the corrected full suite and all automated checks must be rerun on the new branch tip. Settings visual acceptance remains pending. GitHub Actions remains paused; continue only on `phase-09-v2`.


## 2026-11-30 — Owner-requested Settings width and catalog archive presentation

The owner requested that Settings use the available desktop content width instead of leaving a large unused right-side area, while retaining responsive narrow layouts. The owner also requested that archived Concepts and Playbooks be hidden by default in their respective libraries, revealed through independent Show archived controls, and displayed in distinct sections at the bottom of each library. This is a presentation refinement only: retain existing archive/restore API semantics, stable IDs, archived Trade/Playbook references, and active-only selection behavior. The implementation fetches archived Playbooks through the existing unfiltered catalog endpoint; no backend or schema changes are authorized. Owner-run automated verification and visual acceptance for this refinement are pending. Continue only on `phase-09-v2`; GitHub Actions remains paused.


## 2026-11-30 — Settings/catalog test fixture correction

The owner-provided transcript for the Settings width/catalog archive refinement showed 61 passed / 3 failed in the full frontend suite. All three failures were Playbooks test fixtures returning Unexpected test request because they mocked /api/playbooks?active_only=true while the current UI reads the unfiltered /api/playbooks endpoint to include archived records. The focused Settings file passed 4 tests; lint and typecheck completed without reported diagnostics; Vite production build passed. Tested HEAD was not included in the transcript.

Test-only correction commit: d04ea1299e9122f088b0af2b4f4797d7e8db8d73. Three fixture expectations now match the unfiltered GET; the archive reload fixture returns the archived record. Added direct coverage that archived Concepts remain hidden by default and appear with Restore in the bottom archive section when expanded. No production behavior or API contract changed.

The correction is not yet verified. Rerun focused and full frontend tests, lint, typecheck, and build, then obtain desktop light/dark, narrow-width, and keyboard/focus visual acceptance. Continue only on phase-09-v2; do not trigger GitHub Actions or change other branches.


## 2026-11-30 — Archived catalog row layout correction

Owner visual review found that archived Concept and Playbook rows collapsed their detail column to the 30px ordering-control track. Active rows contain three grid children, but archived rows intentionally omit the ordering controls and contain only details plus actions; the shared three-column grid therefore placed details in the narrow first track. The CSS now gives archived rows a two-column desktop layout (details flex, actions intrinsic) and a stacked narrow layout (actions below details). This is presentation-only; active rows, archive/restore behavior, APIs, data, and Settings are unchanged. Owner rerun and visual acceptance are pending.

## 2026-12-01 current Trade editor handoff

The owner requested a visual/layout-only redesign of the Add/Edit Trade modal. Implementation is authored on `phase-09-v2`: sticky header with submit Save/Close and compact result pill; full-width identity row; grid areas for identity, prices, checklist, Advanced, Evidence, and header actions; exactly four primary price fields; collapsed Advanced values; per-Playbook checklist progress; hidden internal Concept IDs; stacked Dropdown controls; and compact evidence mode/tabs. Existing API, field names, validation, and backend calculation behavior were not intentionally changed. Frontend verification and light/dark, responsive, keyboard, scroll, and submit/save review remain pending. See the latest dated entries in `docs/PROGRESS.md`, `docs/ROADMAP.md`, and `docs/TEST_RESULTS.md`. Continue only on `phase-09-v2`; GitHub Actions remains paused.



## 2026-12-01 — Dashboard D-046 visual/layout refinement authored

Read the current README, AI Context, DashboardPage, dashboardFilters, DashboardPage tests, App tests, the Edge Ledger Dashboard specification/content-placement audit, D-039, and the existing Dashboard/Edge CSS rules before editing. Confirmed the active branch was phase-09-v2 at ed968604a6d334b66295e50a4cde029a28150d70.

Authored a Dashboard-only presentation refinement:
- Replaced win/day gauges with stacked outcome bars and the profit-factor ring with a scale bar.
- Reordered the existing SVG chart row to Cumulative R (6/12), Net daily R (3/12), Trade expectancy (3/12), adding axes, markers, labels, zero baselines, peak/drawdown context, and keyboard-focusable SVG data points.
- Reworked filters with sticky desktop placement, quick date ranges, reset count, and responsive controls.
- Added calendar Today/month summary/legend controls.
- Split Playbook analysis into independent 7/5 columns, with separate discipline and mistake-cost cards, underline breakdown tabs, target-test reach bars/footnote disclosure, sortable tables, zero-trade disclosure, and grouped concept dumbbells.
- Updated the existing shell theme toggle label to sentence-case Light/Dark without changing its accessible switch names.
- Added Dashboard regression tests for KPI visual types, quick ranges, and hidden zero-trade rows; updated the alert assertion to reflect the mistake-tag chip moving into the verdict strip.

No API calls, response types, backend/domain calculations, filter populations, schema, workbook, dependencies, or CI workflows were intentionally changed. The recent-trades response does not contain direction or Playbook name; cumulative-R points do not contain dates or per-trade R. Those requested labels/tooltips cannot be fully populated without an API/data-contract change and are not fabricated. D-046 records this limitation and supersedes conflicting Dashboard presentation details in D-039 while retaining the ban on the hybrid eight-chart matrix.

**Verification status:** no local Windows 10 commands have been run for this authored slice. Focused/full frontend tests, lint, typecheck, production build, and light/dark/responsive visual review are pending owner verification. GitHub Actions remains paused. Continue only on phase-09-v2.


## 2026-12-01 — Dashboard activity row layout correction authored

Owner screenshots exposed two D-046 presentation defects: the calendar's outer eight-column grid compressed each nested weekday/week row into one track, overlapping day/weekday labels; and the Recent trades table inherited the shared 520px minimum width, causing horizontal scrolling and hiding Net R. The calendar outer grid now has one full-width column while each row retains its own eight-column day/week layout. The Recent trades table now overrides the shared minimum width, uses fixed proportional columns, and fits the card without horizontal scrolling. Other dashboard analysis tables retain their existing overflow behavior. Added a calendar row-structure regression assertion. No API, response, calculation, sorting, selection, backend, schema, workbook, dependency, or workflow behavior changed.

**Verification status: NOT RUN.** Owner must rerun focused/full Dashboard frontend tests, lint, typecheck, and build, then review the activity row in desktop light/dark and narrow layouts. GitHub Actions remains paused; continue only on phase-09-v2.


D-047 verification handoff update (2026-12-01): the first owner run reported 77/83 full frontend tests passing, six Playbooks test failures, one ESLint error, and three TypeScript errors (also blocking build). Corrections are authored for modal focus refs/validation timing, warning-label accessibility, collapsed Not used test setup, render-time dirty-state ref access, validation path typing, and nullable test payload typing. Corrective checks have NOT RUN; do not claim D-047 passes. Continue only on `phase-09-v2`, read README and this document first, and preserve the presentation-only scope.


## 2026-12-01 D-047 latest verification handoff

Owner reports focused Playbooks tests 33/33 passed, full frontend tests 83/83 passed, and ESLint passed. Typecheck still failed on the validation path callback's implicit type and TypeScript narrowing of the asynchronous PATCH test payload; a follow-up type-only correction is authored on `phase-09-v2`. No corrected typecheck/build result or explicit visual acceptance is available yet. Keep D-047 open. Read README and this file before any further repository work; preserve presentation-only scope, branch discipline, and paused CI policy.


## D-047 verification status — 2026-12-01

The latest owner-run Windows checks report 33/33 focused Playbooks tests, 83/83 full frontend tests, and ESLint passing. The typecheck still had two errors; follow-up changes now explicitly type validation path segments and capture the asynchronous PATCH payload in a mutable holder, including waiting on that holder's current value. Corrected typecheck/build and visual acceptance have not yet been reported. Do not mark D-047 accepted. Continue only on `phase-09-v2`; CI remains paused.

## 2026-12-01 — D-051 Add/Edit Trade identity selector handoff

The owner approved D-051 for the Add/Edit Trade identity selector bar. Source, tests, and appended CSS are authored on phase-09-v2. The selector field order is Symbol, Direction, Date, Time, Playbook, Phase, Status; Playbook spans two columns in the four-column desktop grid. Responsive breakpoints are 900px (two columns) and 600px (one column). Direction starts unset for new Trades and uses aria-pressed, a check mark, and a solid accent border when selected. Add autofocuses Symbol. Saved instrument symbols from Settings populate the native suggestions; new typed values are uppercased while untouched historical values are preserved. Required markers reflect only existing completion requirements (Symbol, Direction, Date, Playbook, Entry, Initial stop, Exit). Playbook/Phase placeholders are “Select playbook” and “Select phase”. Weekend forex dates and future Taken dates show one advisory warning; the future warning takes precedence, and warnings never block saving. Warning remains mounted as role=status, Date references it with aria-describedby while active, and the warning is in normal flow below Date.

No backend/API/schema/calculation/workbook/dependency/CI changes are authorized. Focused/full frontend tests, lint, typecheck, build, and owner visual/interaction acceptance remain pending. GitHub Actions remains paused; continue only on phase-09-v2.

## 2026-12-01 — D-050 focused test result update

The owner confirms the corrected focused TradePage test run passed after the test-only corrections to focus restoration and responsive duplicate markup assertions. No fresh transcript, exact count, tested HEAD SHA, or runtime versions were supplied. Only the focused test rerun is closed; full frontend suite, lint, typecheck, build, and D-050 visual/interaction review remain pending. This is owner-reported local verification, not CI. GitHub Actions remains paused.


## 2026-12-01 — D-051 focused test selector correction handoff

The owner-provided focused TradePage run reported 23/39 tests passing. Failure excerpts show exact label/name queries failing against controls whose labels now contain visible required-marker asterisks. Test-only selectors were changed to prefix matching; no production source or behavior changed. The corrected focused suite has not yet been run. Keep D-051 verification pending, do not infer the tested HEAD from the transcript, and do not trigger GitHub Actions. Continue only on `phase-09-v2`.

## 2026-12-01 — D-051 second focused test selector correction handoff

The owner-provided focused TradePage transcript in `design/screenshots/1.txt` reports 29/39 tests passing and 10 failing. Five Symbol queries used role `textbox`, but a native datalist input exposes role `combobox`; four Playbook label queries also matched the separate Playbook checklist region; one Date query also matched Date presets. These are test-query ambiguities, not evidence of production behavior defects. Test-only correction committed as `47f9d76f871c3ce6277d394a2d2f6a344e8c8655`: use the Symbol `combobox` role and scope Playbook/Date field queries to `.trade-editor-selector-bar`. No production source or CSS changed. The corrected focused test has NOT RUN. Do not infer the tested source HEAD or runtime versions from the transcript. Continue only on `phase-09-v2`; read README and this file before further changes. GitHub Actions remains paused.

## 2026-12-01 — D-051 third focused test selector correction handoff

Owner-provided focused TradePage output reports 37/39 passing on Vitest 5.1.1. The two failures were test-query ambiguities: the required-marker assertion searched the whole editor and also matched the Playbook checklist section; the global Status label query matched both Journal filter and editor field. Test-only correction committed as `104dd849dec30793c62b811d359f705a514c0173`: required Symbol/Date/Playbook assertions now use selector-bar-scoped lookups, and Status is scoped to the Add Trade selector bar. No production source/CSS changed. Corrected focused suite has NOT RUN. Do not infer tested HEAD or further runtime versions. Continue only on `phase-09-v2`; GitHub Actions remains paused.


## D-051 fourth focused test selector correction — 2026-12-01

Owner-provided Windows frontend run on Vitest 5.1.1 reports 38/39 focused TradePage tests passing. The sole failure is an ambiguous required-field test query: the editor contains both the Entry price input and Entry chart-link input. Test-only correction committed as 405d5cd358f6a4725f31ebf56440380f18ff86b1: scope Entry, Initial stop, and Exit required-marker assertions to `.trade-editor-prices`. No production source or CSS changed. The corrected focused suite has NOT RUN. Do not infer the tested HEAD from the transcript. GitHub Actions remains paused.


## D-051 fifth focused test selector correction — 2026-12-01

Owner-provided Windows Vitest 5.1.1 run reports 38/39 focused TradePage tests passing. The remaining test now correctly scopes required price assertions to `.trade-editor-prices`, but the generated prefix RegExp treated the parentheses in `Initial stop (1R)` as regex operators. Test-only correction committed as `670d6f2765f9df065a09a19b954963da69ad7df4`: escape regex metacharacters in each required price label before matching. No production source or CSS changed. The corrected focused suite has NOT RUN. Do not infer the tested HEAD from the transcript. GitHub Actions remains paused.


## 2026-12-01 — D-051 test-file syntax correction

The owner-provided Windows run of `npm test -- src/TradePage.test.tsx` did not execute any tests: esbuild reported a transform syntax error on the required-price label assertion at `frontend/src/TradePage.test.tsx:741`. The preceding regex-escaping correction had been malformed during patch construction. Corrected the test-only assertion in commit `07cc2157731388d5e03f74676359ae8478c6c294` by using `getByLabelText(name, { exact: false })` inside the already-scoped `.trade-editor-prices` container; this avoids regex escaping entirely. The resulting source line was fetched and checked. No production source, CSS, API, or behavior changed. The corrected focused suite has NOT RUN; rerun it before interpreting D-051 verification. The failed run provides no test pass/fail count. Do not infer the exact tested HEAD. GitHub Actions remains paused and was not triggered.


## 2026-12-01 — D-052 Playbook Library table width refinement

The owner requested removal of the horizontal scrollbar in the Playbook Library. The identified source was the selected Playbook's Rule performance table: its wrapper used `overflow-x:auto` and the table required `min-width:590px`. Updated `frontend/src/styles.css` so the wrapper clips horizontal overflow, the table uses the available width with fixed layout and wrapping cells, and mobile spacing is compact. Updated the existing Playbooks CSS regression assertions in `frontend/src/PlaybooksPage.test.tsx`. This is presentation-only; all table rows, values, grouping, ordering, API/data/calculation behavior, and archive/save behavior remain unchanged. The explicit D-048 horizontal-scroll behavior is superseded by D-052. Focused/full frontend tests, lint, typecheck, build, and owner desktop/narrow light/dark visual review have NOT RUN for this refinement. GitHub Actions remains paused and was not triggered; continue only on `phase-09-v2`.


## 2026-12-01 — D-053 Journal table width refinement

The owner requested removal of the horizontal scrollbar in the Journal. The Journal trade table had a 1,320px minimum width in the D-049 override (and an earlier 1,080px base minimum), plus a horizontally scrollable wrapper. Updated `frontend/src/styles.css` with a full-width fixed-layout table, compact proportional columns, and wrapping cells; retained the existing below-600px trade cards. Updated the wrapper's accessible label and removed scroll-only keyboard semantics, and added a focused regression test confirming the twelve-column table remains present without a scrollable-group label. This is presentation-only; trade records, values, sorting, filters, calculations, issue details, drawer behavior, and API/save behavior are unchanged. D-053 supersedes the former Journal table overflow behavior. Focused/full frontend tests, lint, typecheck, build, and owner desktop/tablet/mobile light/dark visual review have NOT RUN. GitHub Actions remains paused and was not triggered; continue only on `phase-09-v2`.


## 2026-12-02 — D-053 focused Journal tests passed

The owner reports that all tests passed in the focused `npm test -- src/TradePage.test.tsx` run after pulling the Journal table-width refinement. This confirms the focused TradePage test file, including the D-053 regression assertion, passed in the owner's local environment. The transcript, exact test count, tested HEAD SHA, and runtime versions were not supplied. This is owner-reported local test evidence, not assistant-run verification or GitHub Actions CI. Full frontend suite, lint, typecheck, production build, and owner desktop/tablet/mobile light/dark visual review remain pending; D-053 is not fully accepted. GitHub Actions remains paused and was not triggered.


## 2026-12-02 — D-054 Reports analytics and responsive corrections authored

Implemented the owner-corrected Reports structure on `phase-09-v2`. Reports now has Overview, Discipline, Timing, Risk, and Compare tabs, with the active tab stored in `?tab=` and arrow-key navigation for both tablists. The Overview retains all 36 original statistics, grouped into four expandable sections; the t-stat caveat is in its help popover. Discipline now contains plan-followed comparison, mistake-tag performance, adherence bands, and role-grouped Concept contribution. Timing contains sessions, weekdays, and all 24 entry-hour slots with a table limited to hours that have trades. Risk contains drawdown and risk/reward only. Compare retains its memoized dimension rows, filters zero-trade rows, supports sorting and a seven-column maximum Columns menu, and suffixes duplicate labels.

The shared Dashboard filter controls were extracted to `frontend/src/FilterBar.tsx` and are now used by Dashboard and Reports. Reports accepts optional `onFiltersChange`; without it, Reports shows read-only active-filter chips and a Change on Dashboard link. The default 30-trade threshold is shared through `frontend/src/reportThresholds.ts`; Dashboard still honors its existing Settings profile override. Reports displays the Early data banner and suppresses Sample columns/row labels until the threshold is met. After the threshold, flagged rows show a Low sample badge.

Equity-curve types remain limited to `trade_index`, `equity`, and `drawdown_pct`; the chart x-axis is Trade # and `EquitySeries` accepts a formatter. Drawdown history uses `percentText` for its latest value and y-axis labels. Current/max drawdown amounts and percentages are displayed as negative magnitudes without changing API values. No API fields, backend, schema, calculations, or stored data were changed. The obsolete Reports context sentence was removed. Reports tables use one `StatsTable` component, at most seven columns, and `data-label` on every data cell. The Reports fixed minimum table widths were removed and the approved overflow-prevention CSS was appended; equivalent classes use the existing `reports-*` names.

Changed frontend files: `ReportsPage.tsx`, `ReportsPage.test.tsx`, `DashboardPage.tsx`, `FilterBar.tsx`, `reportThresholds.ts`, `App.tsx`, and `styles.css`.

**Verification status: NOT RUN.** Owner-local focused/full frontend tests, lint, typecheck, production build, and browser checks at 360px, 768px, and 1280px across every Reports tab remain pending. The owner must check `document.documentElement.scrollWidth <= document.documentElement.clientWidth` and verify that `[...document.querySelectorAll(".edge-reports *")].filter(e => e.scrollWidth > e.clientWidth + 1)` returns an empty array. GitHub Actions remains paused and was not triggered.

D-054 follow-up commits `37c02c2`, `ffc5b1a`, `6d9049e`, and `cf9d59e` address incomplete Reports payload guards, hidden popover assertions, TradePage request-body test capture, and stale App test expectations. Owner rerun is pending; do not mark tests passed.


## Current Settings handoff — D-055 accepted (2026-12-03)

The first Settings redesign slice is owner-accepted: six anchored sections with responsive section navigation. Owner-local Windows 10 / PowerShell 5.1 verification passed (focused Settings tests 5/5; full frontend tests, lint, typecheck, and production build all exited 0), and the owner confirmed light/dark visual acceptance at 360px, 768px, and 1280px. Existing Settings GET/PUT contracts, payload shape, fields, save behavior, and backend remain unchanged. Acceptance is limited to section navigation; do not proceed to draft/dirty state, field validation, sticky save bar, or navigation guards without separate owner authorization. No backend/schema/migration/calculation changes were made in this slice.


## 2026-12-03 — D-052 Playbook Library table width refinement accepted

The owner supplied a Windows 10 / Windows PowerShell 5.1 transcript for D-052. The focused Playbooks suite passed 35/35; full frontend tests, lint, typecheck, and production build also exited 0. The transcript does not include full-suite test totals or the exact tested HEAD SHA. The owner explicitly confirmed the Playbook Library visual review at 360px, 768px, and 1280px in both light and dark themes: no horizontal scrollbar, the Rule performance table fits, headings/cells remain readable without overlap, all rows/values remain accessible, and the two-column layout remains usable at narrower widths.

**Accepted:** D-052 Playbook Library table-width refinement. These are owner-run local results and owner visual acceptance, not CI; GitHub Actions remains paused and was not triggered. Continue on `phase-09-v2`.


## 2026-12-03 — D-055 Settings section navigation accepted

Owner-provided Windows 10 (build 19045) / Windows PowerShell 5.1 transcript:

| Command | Result | Captured detail |
|---|---|---|
| `npm test -- src/SettingsPage.test.tsx` | PASS | 5/5 tests; exit code 0 |
| `npm test` | PASS | Exit code 0; full-suite test total not included |
| `npm run lint` | PASS | Exit code 0 |
| `npm run typecheck` | PASS | Exit code 0 |
| `npm run build` | PASS | Exit code 0 |

The transcript does not identify the exact tested HEAD SHA or Node/npm versions. These are owner-run local results, not CI. GitHub Actions remains paused and was not triggered.

The owner explicitly confirmed visual acceptance at 360px, 768px, and 1280px in both light and dark themes: no horizontal scrollbar; desktop section navigation remains sticky and approximately 190px wide; below 900px the navigation becomes wrapping pills; the active section updates during navigation/scrolling; all existing fields remain accessible; Save settings works; and text/controls do not overlap.

**Accepted:** D-055 Settings section navigation. This acceptance covers only the first navigation slice. Draft/dirty state, field validation, sticky save bar, and navigation guards remain out of scope and require separate authorization. No backend, schema, migration, API-contract, calculation, or stored-data changes are implied.
