# Decisions and Open Questions

This is the decision register. A proposal is not an approved decision until the status is marked **Approved** with owner confirmation.

## Approved

| ID | Decision | Rationale | Date |
|---|---|---|---|
| D-001 | The supplied Excel workbook is the authoritative initial product specification. | Preserves intended workflow and semantics; prevents scope drift. | 2026-11-25 |
| D-002 | The app must implement the complete intended product, not an MVP. | Explicit project-owner direction. | 2026-11-25 |
| D-003 | No user-facing feature beyond workbook scope without explicit approval. | Explicit project-owner scope constraint. | 2026-11-25 |
| D-004 | Documentation and progress tracking are mandatory deliverables. | AI continuity and project governance requirement. | 2026-11-25 |
| D-005 | The repository is `Izakami0x/izakami-journal`; default branch is `main`. | Confirmed through connected GitHub repository metadata. | 2026-11-25 |
| D-006 | `design/WebUI/` is the owner's visual/interaction reference, not approved production business logic. | Static review found workbook mismatches; later visual-direction approval is recorded separately in D-027. | 2026-11-25 |
| D-007 | The application runs only on the owner's main computer, with journal data stored locally; no hosted account, LAN access, or automatic cloud synchronization. | Owner explicitly limited runtime access to the main computer and prefers privacy. | 2026-11-25 |
| D-008 | Provide manual export and import so the owner can transfer or restore journal data on another device. Export/import is file-based and owner-initiated; devices do not synchronize automatically. | Owner wants portability across devices without network access or cloud sync. | 2026-11-25 |
| D-009 | Support both import modes: (1) full restore, replacing the destination journal with the selected backup after explicit confirmation; and (2) merge, adding imported records to the destination without blindly duplicating records. | Owner explicitly approved both restore and merge workflows. | 2026-11-25 |
| D-010 | Each journal record has a stable UUID identity; UUID is preserved through export/import and is the primary merge identity. | Owner explicitly selected UUID identity. Prevents mutable trade fields from being used as identity. | 2026-11-25 |
| D-011 | When merge finds the same UUID with different record content, ask the owner to resolve the conflict; never silently choose either version. | Owner explicitly selected ask-on-conflict behavior. | 2026-11-25 |
| D-012 | Merge does not propagate deletions: a record absent from the import file is retained in the destination. | Owner selected keep behavior for deletion handling; absence is not treated as an instruction to delete. | 2026-11-25 |
| D-013 | Production stack is React + TypeScript + Vite; Python + FastAPI; SQLite; SQLAlchemy 2 + Alembic; Decimal-based Python domain calculations; pytest, Vitest/Testing Library, and Playwright. | Owner approved the architecture recommendation. | 2026-11-25 |
| D-014 | Local database protection baseline is OS full-disk/device encryption; SQLite itself must not be described as encrypted by default. | Owner approved the recommended local protection approach. | 2026-11-25 |
| D-015 | Portable backups use a versioned `.izj` format direction with password-based authenticated encryption and integrity validation. | Initially approved encrypted manual export/import; the encryption requirement was later superseded by D-023. | Superseded by D-023 on 2026-11-25 |
| D-023 | Portable `.izj` backups are unencrypted and require no password. Retain versioned format, canonical payload, schema/structure validation, and an integrity checksum to detect accidental corruption. Do not claim the checksum authenticates the file or protects against deliberate tampering; anyone obtaining a backup may read its contents. Local database protection remains the approved OS full-disk/device encryption baseline. | Owner explicitly rejected password-based file encryption and password prompts on 2026-11-25. This supersedes the encryption portion of D-015; other approved backup-format and integrity requirements remain. | 2026-11-25 |
| D-024 | Adopt `BACKUP_CONTAINER_AND_RECOVERY.md` as the normative passwordless `.izj` container, checksum, import-validation, Full Restore, safety-backup, retention, and recovery specification: single UTF-8 JSON document; SHA-256 over canonical envelope excluding integrity object; separate format/schema versions; stage and validate before writes; verified SQLite online safety backup; transactional row replacement; retain 10 latest verified automatic pre-restore copies; preserve unreadable databases for explicit recovery; 100 MiB and depth-64 initial limits; explicit unencrypted-file warnings and restore confirmation. | Owner approved all 11 Q-014 recommendations as written on 2026-11-25. This settles the technical design, not implementation or test completion. | 2026-11-25 |
| D-025 | Resolve the D-022 configuration schema gates and extend the concept/playbook model: instrument symbols use NFC + outer-whitespace trim + uppercase comparison keys while preserving internal characters/suffixes; workbook Settings inputs are editable; concept labels and assigned roles are editable while role vocabulary/semantics remain invariant; authored playbook fields and concept selections are editable; session rows use SESSION01–SESSION04; mistake tags remain a normalized additive string list with reserved `None`; Concepts and Playbooks are unbounded collections, with C01–C16 and PB01–PB10 retained as baseline identities and new entities assigned immutable UUIDs. | Owner approved Q-015A/B/C and explicitly added no fixed maximum for concepts or playbooks on 2026-11-25. This resolves D-022 schema gates. Settings and Concept/Playbook configuration models, catalog APIs, and the initial management UI are implemented with regression coverage; dynamic Trade selection, analytics, and import/export integration remain pending. | 2026-11-25 |
| D-026 | Concepts and Playbooks are removed from active use by archiving, not permanent deletion. Archived entities remain stored and retain historical trade/playbook relationships and analytics; they are hidden from new Trade and Playbook selections by default and shown with an archived indicator wherever historical references remain. Archived Concepts continue to participate in calculations for historical Playbooks that reference them; owners may remove a Concept from a Playbook through an explicit Playbook edit. The initial product exposes no hard-delete action. | Owner approved the archive-only recommendation for both Concepts and Playbooks on 2026-11-25. This resolves Q-016 and protects historical records and analytics. Concept/Playbook archive and restore APIs and catalog affordances are implemented; tests verify stable IDs and retained Playbook–Concept relationships. Trade-reference indicators, Trade selection filtering, and downstream historical analytics remain pending. | 2026-11-25 |
| D-027 | Edge Ledger visual direction and specified UI refinements are approved as the production UI foundation; prototype code and behavior are not approved as production functionality. | Owner approved the existing information architecture and visual language subject to workbook/architecture corrections, accessibility, local fonts, and the production UI specification. | 2026-11-25 |
| D-028 | Supported operating-system targets are Windows 10, Windows 11, and Arch Linux. **Windows 10 is the primary development and release target.** Windows 11 and Arch Linux remain secondary targets; neither is the primary platform or a prerequisite for prioritizing Windows 10 work. Windows 10 compatibility must carry a clear end-of-support warning; do not imply it receives standard Microsoft security updates. The portable distribution approach is recorded separately in D-029. | Owner clarified on 2026-11-25 that Windows 10, not Arch Linux, is the primary target. Windows 11 and Arch Linux remain secondary targets for now. Windows 10 reached end of support on 2025-10-14; compatibility does not change that security status. This supersedes the original platform priority recorded earlier on 2026-11-25. | 2026-11-25 |
| D-029 | Use a portable, extracted-folder distribution for the initial release; do not ship a traditional installer or desktop wrapper. Provide platform-specific launch scripts; keep the frontend as static assets and run the local FastAPI service, with all access loopback-only. At the time D-029 was approved, exact archive formats, Python runtime provisioning/bundling, and update/distribution mechanism were still open; these details were subsequently resolved by D-030. | Owner accepted the portable no-installer recommendation on 2026-11-25. This keeps the distribution aligned with the approved browser + local-service architecture without adding a desktop-wrapper runtime; it does not imply runtime independence or verified OS compatibility. | 2026-11-25 |
| D-030 | Use `.zip` archives for Windows 10 (primary target) and Windows 11; use `.tar.gz` for the secondary Arch Linux target. Bundle a platform-specific Python runtime and application dependencies in each platform's extracted application folder; do not require a separate system Python installation for end users. Keep source-based backend execution available for development. Updates are manual and owner-initiated: download and extract a new release into a new folder, then launch that version; do not add an automatic update checker or background downloads. Store the journal database, backups, and other user data outside the application folder. Application replacement must not overwrite user data; startup migrations must be tested and must fail safely without silently damaging the existing journal. Preserve loopback-only access, no telemetry, and no external runtime services. | Owner approved the archive, runtime-bundling, and manual-update defaults on 2026-11-25. Windows 10 is the primary release target; Windows 11 and Arch Linux are secondary targets. This is a design decision, not evidence that bundles, migrations, or platform compatibility have been implemented or tested. | 2026-11-25 |
| D-031 | On a fresh installation, seed all 16 workbook Concepts (C01–C16) and only the one fully populated workbook Playbook (PB01), including its source-defined fields and selected Concept relationships. Do not create Playbook records for PB02–PB10: the workbook contains those reserved IDs but their definition fields and Concept selections are blank. Keep those IDs available for a future authoritative definition; new user-created Playbooks receive UUIDs under D-025. Create zero Trade records; do not import workbook sample/partial Trade Log rows. This clarifies D-017: an empty initial journal means no trade history, not an empty configuration library. | After receiving and inspecting the authoritative workbook on 2026-11-25, the owner approved the source-faithful recommendation to seed all 16 Concepts and PB01 only. PB02–PB10 are blank placeholders, not defined Playbooks; inventing their names, fields, or relationships would contradict D-001. Three populated Trade Log starter rows remain excluded under D-017. | 2026-11-25 |
| D-032 | Manual NVDA/screen-reader testing is optional and is not a Phase 05 or routine release gate for this personal-use application. Retain practical accessibility fundamentals (semantic controls, explicit labels/descriptions, keyboard operation, visible focus, and clear status/error feedback) and automated regressions that protect these workflows. Prioritize owner workflows and workbook fidelity over broad accessibility certification work. | Owner explicitly approved this adjustment on 2026-11-26 after clarifying the application is for personal use and is not being prepared for sale. No NVDA test was performed as part of this decision. | 2026-11-26 |
| D-034 | Trade records may be saved while incomplete, matching the workbook's permissive input rows. Missing workbook-required-for-statistics fields are persisted as NULL and the record is excluded from statistics until the workbook eligibility requirements are satisfied. Missing Phase is warning-only and does not by itself exclude a record. Blank Status normalizes to TAKEN; blank Fees normalizes to zero. Non-empty invalid enum values and unknown/archived references remain rejected at the Trade write boundary. | Owner explicitly approved incomplete Trade persistence on 2026-11-26 after the workbook audit. This preserves partially entered work without treating it as a valid statistical observation. | 2026-11-26 |
| D-033 | For a **new Trade** using an active Playbook that still references an archived Concept, exclude that archived Concept from the adherence denominator until the owner explicitly removes the relationship from the Playbook or restores the Concept. The archived Concept is not selectable as a new Trade presence tag while archived. This rule is distinct from historical calculations, where D-026 continues to apply the current Playbook configuration and retained relationship. | Owner approved the recommendation on 2026-11-26. Counting an unselectable Concept against a new Trade would penalize adherence for a Concept the user cannot mark present; requiring an explicit Playbook edit preserves the relationship rather than silently rewriting configuration. | 2026-11-26 |
| D-016 | If any merge conflict remains unresolved, cancel the entire merge; apply no partial changes. | Owner explicitly approved the recommended conflict-cancellation behavior. | 2026-11-25 |
| D-017 | Start with a clean, empty journal; do not automatically migrate existing workbook sample/partial rows. | Owner explicitly selected an empty initial journal. | 2026-11-25 |
| D-018 | Preserve the workbook's exact t-stat calculation and display behavior for compatibility, while replacing overconfident explanatory wording with a cautious description. Present absolute t-stat ≥ 2 as a rule-of-thumb indicator, not proof of a genuine edge; retain the roughly 30-trade guidance as sample-size context, not a guarantee. | Owner approved the recommendation to preserve formula behavior while avoiding claims stronger than the statistic supports. | 2026-11-25 |
| D-019 | Preserve Dashboard excursion diagnostic formulas G23 and J23 exactly, but use neutral labels: “Losers with MFE ≥1R” and “Winners with MAE ≥0.5R”. Remove unsupported temporal wording such as “first” or “before reversing”. | Owner approved the recommendation because the formulas measure excursion magnitude, not event order. | 2026-11-25 |
| D-020 | Adopt the complete decimal, input precision, display rounding, fee, size, date, time, and API-boundary policy in `DECIMAL_DATE_TIME_POLICY.md`: exact Decimal preservation and calculations; display-only ROUND_HALF_UP; non-negative fees; Currency-mode size > 0; date-only ISO date strictly after 2000-01-01; separate local wall-clock entry time; decimal JSON strings. | Owner explicitly approved the complete Q-011 policy on 2026-11-25. | 2026-11-25 |
| D-021 | Adopt `IMPORT_EXPORT_CANONICALIZATION.md` as the authoritative trade-record canonicalization policy for Merge: compare all persisted user-authored trade fields by stable IDs; apply the approved Decimal, date/time, optional-value, text, status, and collection normalization; exclude derived/regenerated fields; preserve destination order and append new imports in imported order; collapse equivalent duplicate UUIDs within a file and reject conflicting duplicates before writes. | Owner explicitly approved the complete Q-012 proposal on 2026-11-25. | 2026-11-25 |
| D-022 | Adopt `IMPORT_EXPORT_CONFIGURATION_MERGE.md` as the authoritative configuration reconciliation policy for Merge: field-level Settings conflicts; stable-ID Concepts/Playbooks; symbol-keyed Decimal multipliers; additive, order-preserving simple editable lists; preserve destination-only values; validate references; stage and apply all selected trade/configuration changes atomically; keep full restore separate. | Owner approved Q-013 on 2026-11-25; schema details were resolved by D-025. | 2026-11-25 |
| D-041 | Replace the persistent sidebar and responsive bottom navigation with the owner-supplied floating center-left toolbar in `design/references/toolbar/`. The toolbar overlays the workspace, reveals/hides by left-edge pointer proximity, blurs only its own translucent surface, provides Add Trade as the top action, uses icon-only active highlighting, and shows page names only on hover/focus. Keep the existing five primary areas and repository light/dark theme tokens. | The owner explicitly requested this shell change on 2026-11-29 to reduce navigation's permanent screen footprint. The supplied HTML/CSS/JS files are the visual/interaction reference; production must adapt them to React/TypeScript and preserve existing Add Trade, navigation, keyboard, touch, and accessibility behavior. | 2026-11-29 |

## Open decisions

| ID | Question | Why it matters | Status |
|---|---|---|---|
| Q-001 | Which framework and language should be used? | Affects architecture, testing, maintainability, and UI integration. | Resolved — approved stack D-013 |
| Q-002 | Which visual and interaction elements of the UI draft are approved for production? | The draft contains a useful visual system but also behavior outside workbook scope. | Resolved for visual foundation and refinements by D-027; final running-build visual verification remains a release gate |
| Q-003 | What local database, encryption-at-rest approach, and portable export/import file format should be used? Define exact duplicate/conflict comparison, conflict-resolution UI, and restore safety-backup/recovery behavior. | Core technology and protection direction approved; detailed implementation remains. | Partially resolved — SQLite, OS disk encryption baseline, unencrypted versioned .izj direction (D-023), trade-record canonicalization (D-021), configuration Merge policy/schema (D-022/D-025), and backup/recovery specification (D-024) approved; implementation and conflict-resolution UI details remain |
| Q-004 | Should the application be accessible only on this computer, or also from other devices on the same trusted home network? | Determines network binding and access controls. | Resolved — main computer only; loopback-only |
| Q-005 | What is the intended deployment target and packaging format? | Affects operational design, release artifacts, installation, updates, and security controls. | Resolved by D-028 through D-030: Windows 10 is the primary target and uses a `.zip`; Windows 11 is a secondary Windows target and uses a `.zip`; Arch Linux is secondary and uses `.tar.gz`; portable extracted folders with bundled platform-specific Python runtimes; manual owner-initiated folder-based updates. Platform compatibility and release artifacts still require implementation and test evidence |
| Q-006 | Should any Excel data be migrated, or should the app start with a clean journal? | Workbook contains sample/partial rows; no migration workflow is specified. | Resolved — seed baseline configuration C01–C16 and populated PB01 only; do not seed blank PB02–PB10 placeholders and import zero Trade Log rows; empty means no trade history (D-017, D-031) |
| Q-007 | Exact date/time storage and timezone behavior for web clients. | Workbook says session hours use user's logged time zone; app must preserve date-only and local-time semantics. | Resolved by D-020: ISO date-only trade date, separate local wall-clock entry time, no UTC conversion; minute-precision UI. |
| Q-008 | Exact decimal precision and rounding/display rules. | Important for prices, risk, P/L, and parity with spreadsheet formulas. | Resolved by D-020 and the completed source-format audit: lossless Decimal, display-only ROUND_HALF_UP, and all input/output display precision rules are documented in DECIMAL_DATE_TIME_POLICY.md. |
| Q-009 | How should the web app handle the workbook's t-stat display and wording differences? Dashboard J15 returns 0 below 2 trades or at zero variance; Playbooks AG is blank below 3 trades or at zero variance. The Dashboard wording overstates what the threshold establishes. | Avoid silently changing source behavior or overstating evidence. | Resolved by D-018: preserve formula/display behavior; use cautious rule-of-thumb wording |
| Q-010 | How should the web app present the Dashboard's two excursion diagnostics currently labelled as reaching/dipping a threshold “first”? G23 only checks whether a losing trade's MFE is ≥1R; J23 only checks whether a winning trade's MAE is ≥0.5R. Neither formula contains event sequencing, so neither can establish that the excursion happened first. | Avoid presenting excursion magnitude as proof of temporal order. Preserve the workbook's observable numeric formulas unless the owner approves a change; choose wording that accurately describes what is measured. | Resolved by D-019: preserve both formulas and use neutral, non-temporal labels. |
| Q-011 | What decimal precision, rounding, fee, and date/time rules should the application use? | Determines lossless persistence, formula parity, validation, API types, and session classification. | Resolved by D-020: complete policy approved; implementation and regression tests required. |
| Q-012 | What exact canonical field comparison and duplicate-UUID handling should trade-record Merge use? | Prevents false duplicates, silent data loss, and ambiguous imports while preserving UUID identity and order-sensitive journal behavior. | Resolved by D-021: approved trade-record canonicalization and duplicate-UUID policy. Configuration-entity merge semantics remain a separate open item. |
| Q-013 | How should Merge reconcile Settings, Concepts, Playbooks, instrument multipliers, and editable lists? | Prevents accidental configuration overwrite, broken trade references, and ambiguous conflict handling while preserving destination-only configuration. | Resolved by D-022; schema gates resolved by D-025. |

| Q-014 | What exact passwordless `.izj` container, checksum, strict validation, safety-backup retention, and Full Restore/recovery procedure should be implemented? | Determines portability, corruption detection, and whether a failed or interrupted restore can leave the local journal damaged. | Resolved by D-024; implementation and test evidence pending |
| Q-015 | What schema rules govern symbol identity, editable configuration fields, and structured lists? | Prevents ambiguous merge identity and accidental loss or rejection of valid configuration; the owner also requested unlimited concept/playbook additions. | Resolved by D-025; Concepts and Playbooks have no fixed product-level maximum. |
| Q-016 | How should a Concept or Playbook be removed from active use without breaking historical trades, playbook relationships, or analytics? | These entities have stable IDs and can be referenced by historical records; hard deletion risks orphaning history. | Resolved by D-026: archive only; retain references and historical analytics, hide from new selections by default, and expose no permanent deletion. See `DATABASE_SCHEMA.md` section 7. |

## Scope-change proposals

Add proposals below before implementing any feature not represented by the workbook. Include user need, impact, risks, and explicit approval.


## Approved architecture decisions and remaining details

Approved decisions D-013 through D-017 settle the stack, local encryption baseline, initial encrypted-backup direction (superseded by D-023), all-or-nothing merge cancellation, and a zero-trade initial journal. D-031 clarifies that fresh installs preload all 16 baseline Concepts and the only populated baseline Playbook PB01; blank PB02–PB10 placeholders are not seeded. D-023 is the current passwordless, unencrypted backup policy. D-028 settles supported operating systems with Windows 10 as primary and Windows 11/Arch Linux as secondary targets; D-029 selects portable no-installer distribution; D-030 settles per-OS archive formats, bundled platform-specific Python runtimes, and manual owner-initiated folder updates. Q-014 is resolved by D-024; its approved backup/recovery design still requires implementation and test evidence. Trade-record canonicalization is approved by D-021; configuration Merge semantics and schema details are approved by D-022/D-025. Concepts and Playbooks have no fixed product-level maximum. D-026 resolves Q-016 with archive-only lifecycle behavior. The physical schema is specified in `DATABASE_SCHEMA.md`; implementation and tests remain pending.


## D-035 — Dynamic MFE-derived Dashboard target ladder — 2026-11-27

**Status:** Approved by owner.

Preserve the five source-workbook Dashboard target defaults (1R, 1.5R, 2R, 3R, 4R). Automatically append every missing whole-number target from 5R through the floor of the highest recorded MFE R in the current combined Dashboard filter population after Phase 06 all_statistics eligibility. Use MFE, not realized/closed R. Keep the ladder unique and ascending; recalculate the existing MFE-based target statistics for each target. Missing/negative MFE does not generate targets. The ladder is derived per Dashboard response and is not persisted in Settings. Changing Dashboard filters can change the derived ladder. This extends the workbook's five editable target rows without changing the target-hit or optimistic expectancy formulas. No database migration is required.

**Rationale:** retain the workbook's useful default comparison points while allowing the Dashboard to expose additional whole-R levels reached by the historical trade sample without a fixed upper limit or manual target maintenance.


## D-036 — Filtered monthly R calendar — 2026-11-28

**Status:** Approved by owner.

Add a month-navigable R calendar to the Dashboard Performance area, following the layout and interaction shown in `design/WebUI/`. The initial month is the latest month containing eligible Trades. Each populated date displays the sum of realized R and the number of eligible Trades; each Sunday-start calendar week displays the sum of its in-month daily R and Trade count. Previous/next month navigation must allow viewing months with no eligible Trades. Use the existing combined Dashboard filters (date range, Playbook, Phase, and Status) and Phase 06 `all_statistics` eligibility. Include break-even Trades in counts and preserve a numeric zero R result; excluded/incomplete Trades contribute nothing. The backend supplies exact Decimal-string daily and weekly aggregates; the frontend only renders and navigates. No new persisted fields, database migration, Settings, or workbook edits are required.

**Rationale:** the owner explicitly selected the monthly R calendar from the WebUI prototype as part of the Dashboard composition. Keeping aggregation in the backend preserves the established calculation-authority boundary; the prototype supplies layout/interaction only, not its sample data or calculations.


## D-037 — Edge Ledger Dashboard and Reports content placement — 2026-11-28

**Status:** Approved by owner.

Phase 09 must place existing production information in the same Dashboard and Reports areas and hierarchy used by the owner-designated Edge Ledger reference. This is a content-placement decision, not an instruction to independently reduce or delete workbook-backed analytics.

Use `docs/PHASE_09_CONTENT_PLACEMENT_AUDIT.md` as the detailed production-to-reference mapping. Dashboard follows the Edge Ledger overview, KPI, activity, Playbook analysis, compact breakdown, and target-test composition. Detailed performance statistics, market-behaviour analysis, risk diagnostics, and grouped comparisons are placed in Reports Overview, Market behaviour, Risk, and Compare respectively. Preserve the underlying workbook/API calculations, filter populations, metric units, and null/zero semantics. Entry-hour analysis remains available as a production extension under Reports → Market behaviour.

The reference's missing production capabilities are not to be fabricated or calculated in React: overall filtered-population verdict, aggregate total Net R, cumulative-R series, all-range daily-R series, and filtered recent-trade feed. Any required API extension must be separately specified and implemented in the backend.

D-037 does not supersede the Edge Ledger visual authority, source workbook, or API/domain authority. It does not authorize API/schema/dependency changes and does not waive the shared-shell acceptance gate. Dashboard implementation begins only after the owner completes the pending correction test rerun and explicitly accepts the shared shell.

## D-038 — Exact Edge Ledger Dashboard parity and backend API extensions — 2026-11-28

**Status:** Approved by owner.

The production Dashboard must reproduce the complete Edge Ledger Dashboard composition as a faithful clone: the same widgets, section order, placements, labels, displayed contents, card hierarchy, chart types, and interactions. The source workbook and existing production domain rules remain authoritative for formulas, metric populations, eligibility, Decimal precision, filter exceptions, and null/zero behavior. Edge Ledger remains the visual and interaction authority only; its demo data and prototype-only calculations are not production authority.

The owner explicitly authorizes the backend/API extensions required to supply every reference Dashboard widget. The approved additions to `GET /api/dashboard/aggregates` are:

- An overall filtered-population verdict and its sample/verdict context, calculated in the backend using the documented workbook-compatible sample, average-R, profit-factor, and t-stat rules plus the configured minimum sample size. The reference labels may be used, but t-stat >= 2 must remain a rule-of-thumb indicator under D-018, not proof of a genuine edge.
- Aggregate total Net R, distinct from average R/expectancy.
- A cumulative-R curve with a drawdown strip, calculated from eligible realized R in persisted Trade sequence order; cumulative R starts at zero, running peak starts at zero, and drawdown R is cumulative R minus running peak.
- A date-ordered daily Net R series with exact Decimal totals and eligible Trade counts, including zero-R days.
- A filtered recent-Trades projection containing the latest eight statistically eligible Trades, ordered by trade date descending and persisted sequence descending as the tie-breaker. Each row supplies the existing Trade ID so selection can open the existing Trade detail drawer.
- The total persisted journal-record count used by the reference banner's logged-record context; this is distinct from the filtered eligible count and includes saved incomplete records.
- Backend-computed expectancy-widget components needed by the reference presentation: winners-add R, losers-take R, next-100-Trades projection, and break-even win rate, alongside the existing expectancy/average-R and winner/loser inputs.

All filter-dependent additions use the existing combined inclusive date/Playbook/Phase/Status filter population and Phase 06 `all_statistics` eligibility unless an existing workbook-defined filter exception explicitly applies. Recent Trades use the same filtered eligible population. The logged-record total is global and unfiltered, matching the reference banner's separate total-record context. Daily totals group by the Trade's date-only value; the cumulative curve preserves persisted sequence order. All financial arithmetic remains Python Decimal with unrounded API decimal strings. The frontend renders returned values and may calculate only presentation geometry; it must not derive financial analytics.

This approval authorizes backend/domain/API implementation and its regression tests. It does not authorize a database migration, dependency addition, workbook modification, workflow/CI change, or branch integration. No migration is expected for these response-only aggregates. The shared-shell verification/visual-acceptance gate was initially required for Dashboard UI work and has since been cleared by owner-reported corrected frontend tests and explicit visual acceptance. Dashboard UI implementation is now authorized, subject to its own verification and visual-acceptance gate; backend API work was separately authorized. Work remains restricted to `phase-09-v2`, and GitHub Actions remains paused.

**Rationale:** the owner wants the complete Edge Ledger Dashboard rather than a reduced or approximate adaptation. Backend-owned additions preserve the visual clone while retaining the workbook and production calculation authority.


## D-039 — Edge Ledger Dashboard refinement; hybrid chart layout excluded — 2026-11-28

**Status:** Approved by owner.

Keep the Dashboard's exact design/edge-ledger/ composition. Apply only the non-conflicting principles from docs/PHASE_09_DESIGN_DIRECTION.md: remove decorative/filler treatment, avoid redundant labels, use italics and monospace selectively, maintain a coherent token system, prioritize the reference's existing primary information, group with deliberate spacing, use specific headings, keep icons consistent, improve contrast, control wrapping, align numeric data with tabular numerals, provide truthful loading/empty/error states, and limit motion to useful feedback with reduced-motion support.

**The hybrid eight-chart Dashboard layout is explicitly rejected and must not be implemented.** This owner instruction supersedes the earlier Preferred Dashboard direction: Hybrid Analytical Layout and the eight-chart placement assessment for Dashboard use. Do not add the equity/drawdown + six breakdown/hour chart matrix to the Dashboard, including as a collapsed Dashboard subsection. The Dashboard remains the Edge Ledger five-KPI overview, three-card expectancy/cumulative-R/daily-R row, recent Trades/calendar activity row, Playbook analysis, breakdown tabs, and target-test composition. Keep workbook-backed data and calculations authoritative; do not remove or alter backend/API metrics merely because a separate chart matrix is excluded from this screen. Future Reports presentation remains subject to its own approved scope and review gate.

Apply the owner palette as restrained semantic tokens without replacing the Edge Ledger composition: Stone Grey for neutral borders, Deep Indigo for light-theme primary text, Vermillion as a limited non-status brand highlight, Black Basalt for the dark Dashboard canvas, Bone for dark-theme primary text, and Glacier Blue for dark-theme brand highlight/focus. Retain Edge Ledger selection/accent behavior and keep positive green, negative red, and warning amber distinct from the brand highlight.

This is a Dashboard presentation-only refinement. It does not authorize changes to workbook formulas, API populations, financial calculations, persisted data, database schema, dependencies, other screens, CI, or branch integration. Work only on phase-09-v2. Automated verification and Dashboard visual acceptance remain required; Reports must not begin before Dashboard acceptance.

**Rationale:** the owner wants the Edge Ledger Dashboard, refined with the compatible design principles and brand palette—not a hybrid of two competing Dashboard layouts.


## D-040 — Move supplementary workbook analysis to Reports — 2026-11-28

**Status:** Approved by owner.

The owner explicitly approved the refined Edge Ledger Dashboard and instructed that everything formerly under the Dashboard disclosure "Additional workbook analysis and comparison detail" move to the Reports section, using Edge Ledger as the layout reference.

Dashboard retains its approved Edge Ledger composition: filters/verdict, active alerts, five KPI cards, expectancy/cumulative-R/daily-R row, recent Trades/monthly calendar, Playbook analysis, compact breakdown tabs, and target-test table. It no longer carries the supplementary detailed-analysis disclosure.

Reports follows the Edge Ledger four-tab structure:
- Overview: compact two-column workbook statistics, detailed performance and execution/discipline information.
- Market behaviour: paired By session and By weekday tables; preserve workbook-backed entry-hour and concept-contribution analysis.
- Risk: paired adherence-band and drawdown panels, plus all risk, equity, MAE/MFE, winner-capture, and excursion diagnostics.
- Compare: Playbook, Symbol, Session, Direction, Phase, Status, and Weekday dimension tabs above the grouped comparison table.

Use the existing GET /api/dashboard/aggregates response and the same Playbook, Phase, Status, From, and To filters as Dashboard. No new API route, backend calculation, database migration, dependency, workbook edit, demo data, or CI/workflow change is authorized or required for this presentation move. Backend/API remains the calculation authority.

Preserve documented populations: Playbook, Phase, and Taken/Missed comparisons use the selected date range only and intentionally ignore Playbook, Phase, and Status filters; other dimensions use the combined selected filters. Keep currency equity and drawdown clearly labelled in account currency/percentage, not as cumulative R. Keep t-stat wording qualified as a rule-of-thumb, not proof. MAE/MFE diagnostics must disclose that excursion magnitude does not establish event order relative to stop/exit.

The Reports implementation is authored on phase-09-v2. The owner reports all frontend tests passed after the correction and confirms the visual review is satisfactory; screenshots are not required as documentation evidence. This clears the D-040 Reports screen gate by owner confirmation. Exact test transcript/count/HEAD were not supplied. Corrected-run lint, typecheck, and build remain unconfirmed. The owner has explicitly accepted the Dashboard visually. GitHub Actions remains paused and was not triggered.


D-040 clarification: Reports consumes the exact same Dashboard filter state hoisted in the App shell. It does not render a second independent Reports filter bar. The active Playbook, Phase, Status, From, and To selections persist while navigating between Dashboard and Reports; both pages request aggregates using the same normalized filter values. This mirrors the Edge Ledger prototype's shared filter state.


## 2026-11-29 — Journal verification syntax correction

The first owner-run Windows 10 check exposed an extra closing parenthesis in `TradePage.tsx`'s filtered-trade expression. This prevented TradePage/App test collection and caused typecheck/build parser failures; 32 tests in four other suites passed. ESLint completed with a React Fast Refresh warning. The syntax-only correction is authored on `phase-09-v2` at `b116173627402d38ee4518965eb5489d2ed3b664`. No verification pass is claimed; owner rerun and Journal visual acceptance remain required. CI remains paused.



## D-042 — Playbooks performance presentation and archive visibility (2026-11-29)

**Status:** Approved by owner for Phase 09 implementation.

- Reproduce the Edge Ledger selected-Playbook hierarchy with active Playbook tabs, summary/performance context, and role-grouped Concept Rules table.
- Add a read-only backend performance endpoint. Use the workbook's date-range-valid Playbook population after Phase 06 `all_statistics` eligibility; include TAKEN and MISSED setups and do not inherit Dashboard Phase/Status filters.
- Per-Concept follow rate is present eligible Trades divided by all eligible Trades for the Playbook. Net R is the sum of R multiples for Trades where that Concept is present. PF and win rate use net P/L, preserving the workbook's profitability basis. All financial/statistical calculations remain backend-owned and Decimal-based.
- Omit prototype Input and Required-to-save columns because the production Concept schema does not define those properties.
- Expose Archive Playbook in the selected view and active list. Archived Playbooks disappear from the normal active UI but are not deleted; existing Trade references and historical analytics remain resolvable. The restore endpoint remains a recovery path, not a normal UI archive browser.
- No database/schema/workbook/dependency/workflow changes. Work only on `phase-09-v2`; GitHub Actions remains paused.


## D-043 — Playbooks hybrid UI and persisted Concept input definitions — 2026-11-29

**Status:** Approved by owner for Phase 09 implementation. This supersedes D-042 only for the Concept-property exclusion and Playbooks presentation. D-042 remains authoritative for performance population, metric definitions, archive visibility, and backend-owned calculations.

The owner approved a hybrid workspace. Keep the current searchable, ordered Concept Library list, search, identity, role, archive state, and Edit/Archive/Restore actions. Add New Concept; create/edit opens a centered modal styled after the Edge Ledger Concept Definition card. Keep the current searchable Playbook Library and summary; add Add Playbook; create/edit opens a centered modal with editable name, thesis, entry trigger, stop-loss rule, target/exit rule, invalidation, and archive action. Keep the Rules table grouped Required / Any of / Veto / Tag with Used, Required to save, Follow rate, Net R, Profit factor, and Win rate. Remove the Input column; input type is defined in the Concept Library. Add New Rule/Concept to select an existing active Concept without duplicating it and provide a route to create a Concept.

Persist Concept input_type (CHECKBOX, NUMBER, DROPDOWN), required_to_save (boolean), and ordered options. Dropdown requires at least one trimmed, non-empty, unique option. Checkbox and Number store no options. Reject incompatible payloads; switching away from Dropdown must clear options atomically or reject the update. Existing Concepts migrate to CHECKBOX, false, and no options. Preserve IDs, order, roles, archive state/timestamps, PlaybookConcept relationships, TradeConceptPresence rows, and historical Trade references.

Trade entry consumes these definitions. Preserve existing Checkbox behavior; add Number and Dropdown values using a backwards-compatible typed representation. Dropdown values must match the Concept's saved options. Required-to-save is a Trade save validation rule, not a workbook statistical eligibility rule. Preserve incomplete-draft behavior for unrelated core fields and report precise missing required Concept inputs.

Follow rate, Net R, Profit factor, and Win rate remain backend-provided selected-Playbook metrics; do not show them as universal global Concept metrics. The owner authorizes SQLite/Alembic, SQLAlchemy model, catalog and Trade APIs, Trade-entry UI, Playbooks UI, and regression tests. No workbook edits, dependency changes, workflow/CI changes, unrelated features, or branch changes. Work only on phase-09-v2; CI remains paused. Playbooks verification and owner visual acceptance remain required before Settings.


### D-043 implementation clarification — historical input compatibility

The authored implementation keeps the original TradeConceptPresence.present flag and adds nullable value text for Number/Dropdown entries. Existing checkbox rows are not rewritten. Trade API reads preserve concept_ids and also return concept_values keyed by Concept ID. Number values are normalized decimal strings; Dropdown values must match the saved option list.

To prevent historical Trades from being reinterpreted, input_type becomes immutable after a Concept has any Trade presence row. Dropdown options may be added or reordered, but an option already used by a Trade value cannot be removed. Create a new Concept if a different input type is needed.

Required-to-save is enforced for a complete Trade only after all seven existing core fields are populated. Incomplete drafts remain saveable, and this field does not alter workbook statistical eligibility. These are implementation clarifications in support of D-043's approved data-preservation and draft-compatibility requirements.


## D-044 — Playbook-scoped Concept rules and separate Dropdown options management — 2026-11-29

**Status:** Approved by owner. This refines D-043's property placement and editor behavior; it does not change D-042's performance population, metrics, archive semantics, or backend calculation ownership.

1. **Concept Definition editor:** Add/Edit contains only Concept name and Input type. Role and Required-to-save are not global Concept properties in the active UI or Trade behavior.
2. **Dropdown options:** Manage options separately from the Concept Definition modal, using a Manage Options action in the Concept Library list. A Dropdown Concept may be created before options are configured; a Trade cannot save a Dropdown value that is not in its saved option list.
3. **Playbook-owned rules:** Every Playbook–Concept relationship owns Used, Role (Required / Any of / Veto / Tag), and Required to save. The same Concept can have different roles and save requirements in different Playbooks. The Input column is excluded from the Playbook rule table because Input type belongs to the Concept definition.
4. **Migration:** Add the per-relationship Role and Required-to-save fields. Copy legacy Concept-level values to each existing relationship so current Playbooks preserve their behavior. Unspecified relationships default to Used=false, Role=Tag, and Required-to-save=false; selected rules set Used=true.
5. **Trade behavior:** Adherence uses the Role on the Trade's selected Playbook relationship. Required-to-save applies only to Used relationships marked Required-to-save for that Playbook, and only when the seven existing core Trade fields are complete. Incomplete drafts remain saveable. These checks do not alter statistical eligibility.
6. **View behavior:** Playbook View mode is read-only. Attempting to interact with a field, Used checkbox, or Role/Required control prompts whether to edit the actual Playbook. Edit mode opens only after confirmation; a direct Edit Playbook action is also available.

The owner authorizes the additive SQLite/Alembic migration, SQLAlchemy relationship model, catalog/Trade APIs, Trade editor role resolution, Playbooks UI, and regression tests required for these semantics. Preserve stable Concept/Playbook IDs, Trade presence/value rows, historical references, archive behavior, and all existing financial calculations. No workbook, dependency, workflow, CI, or unrelated feature changes. Work only on `phase-09-v2`; GitHub Actions remains paused. Automated verification and explicit Playbooks visual acceptance remain mandatory before Settings.


## D-045 — Text Input added alongside Dropdown — 2026-11-30

**Status:** Amended by the owner's explicit clarification: retain Dropdown and add Text Input as an additional Concept input type.

1. New Concept definitions offer Checkbox, Number, Dropdown, and Text Input. Dropdown continues to use its predefined ordered options; Text Input accepts a free-form string and does not use an options list.
2. Trade entry renders Dropdown Concepts as option selectors and Text Input Concepts as ordinary text inputs. Text values persist through the existing concept_values string mapping and TradeConceptPresence.value column.
3. Text values follow the existing typed-value boundary: outer whitespace is trimmed, blank values are treated as absent, internal whitespace/content is retained, and a present Text Input Concept requires a non-empty value. Playbook Required-to-save behavior remains unchanged.
4. Dropdown option management remains available for newly created and existing Dropdown Concepts. Text Input Concepts cannot have Dropdown options. No schema migration is needed: concept.input_type is stored in a string column and Trade values already use nullable text.
5. Existing Dropdown Concepts, their saved options, and historical Trade values must remain unchanged and fully supported; they are not legacy-only.
6. Checkbox and Number behavior, Playbook-scoped Used/Role/Required-to-save, archive/history semantics, financial calculations, and workbook behavior remain unchanged.

This is an additive Concept input type choice and preserves the previously approved Dropdown workflow. It authorizes only the selector/test/documentation correction on top of the already-authored Text implementation. No database migration, workbook edit, dependency change, workflow/CI change, or branch integration is authorized. Continue only on phase-09-v2; GitHub Actions remains paused.



## D-046 — Dashboard visual and layout refinement — 2026-12-01

**Status:** Approved by owner; implementation authored, verification pending.

The owner explicitly approved a Dashboard-specific visual/layout refinement. It is presentation-only and does not change API calls, response/data shapes, calculation authority, financial metrics, populations, filter semantics, persistence, workbook behavior, dependencies, or backend code.

The Dashboard presentation is refined as follows:
- Keep the five KPI row, but replace Trade win % and Day win % gauges with three-segment outcome bars, and replace the Profit factor ring with a 0–3 scale and break-even marker.
- Keep the three existing SVG analytical charts; order and size them as Cumulative R (6/12), Net daily R (3/12), and Trade expectancy (3/12). Cumulative R uses axes, gridlines, point markers, positive/negative area tint to the zero baseline, peak and drawdown annotations, and focusable native SVG titles. Net daily R uses signed bars, ticks, date labels, and focusable native SVG titles. Do not add a chart library or the rejected hybrid eight-chart matrix.
- Keep recent trades and monthly activity as the next row, with a 4/8 split. Add month navigation, Today, month summary, and a calendar legend where supported by the existing calendar response.
- Recompose Playbook analysis into a 7/5 independent-column layout: left stack of Does discipline pay, Cost of mistakes, Breakdown tabs, and Target test; right dumbbell concept comparison grouped Required, Any of, Veto, Tag.
- Analysis tables use right-aligned numeric columns, client-side sortable headers, default Trades-descending order (eligible-count descending for Target test), and zero-trade rows hidden behind Show N unused controls. The Recent trades table sorts by Date descending by default and supports Date, Symbol, and Net R sorting.
- Add quick date-range chips through the existing Dashboard filter callback, sticky desktop filters, and responsive single-column behavior below 900px.
- Preserve the existing global theme toggle, using the requested compact Light/Dark presentation.

This decision supersedes D-039 and the Edge Ledger Dashboard composition details only where the above presentation instructions conflict. D-039's exclusion of the hybrid eight-chart matrix remains in force. Edge Ledger remains the general visual reference for shared tokens, typography discipline, accessible controls, and the other screens. The existing workbook/API remains the sole authority for business data and calculations.

**Existing API limitations; do not fabricate missing fields:**
- The current recent-trades projection supplies only Trade ID, date, symbol, and R multiple. It does not supply direction or Playbook name, so the Dashboard must not invent ▲/▼ direction or Playbook columns without a separately approved API/data-contract change.
- The cumulative-R points supply trade sequence, cumulative R, peak R, and drawdown R, but no trade date or per-trade R. The SVG tooltip therefore identifies the trade sequence and available cumulative/drawdown values; it cannot show a date or individual trade R without changing the API response.

No backend, API, domain, schema, workbook, dependency, CI/workflow, or branch-integration change is authorized. Continue only on phase-09-v2. Automated Windows 10 frontend tests, lint, typecheck, build, and light/dark/responsive visual review remain pending. GitHub Actions remains paused.


### D-046 owner screenshot follow-up — activity row layout — 2026-12-01

The owner reviewed the Dashboard activity row and identified two presentation defects. The monthly calendar's outer grid was retaining an eight-column template while each nested weekday/week row also defined its own eight columns; each nested row was therefore placed into a single outer grid track and compressed. The outer calendar grid now uses one full-width column so every nested row receives the available card width. The Recent trades table inherited the shared 520px minimum table width, which forced horizontal scrolling inside its narrower card and hid Net R. The Recent trades table now overrides that minimum, uses fixed proportional columns, and fits its card without a horizontal scrollbar. Other analytical tables retain their existing minimum width/overflow behavior. No API, data, calculation, sorting, or trade-selection behavior changes.

The owner supplied screenshots showing both defects. The CSS and calendar row-structure regression assertion are authored on phase-09-v2; owner-run frontend checks and post-fix desktop/light-dark/responsive visual confirmation remain pending.


## D-047 — Playbook Definition modal two-tab redesign — 2026-12-01

**Status:** Approved by the owner for a presentation-only implementation.

Replace the single long Add/Edit/View Playbook form with a fixed-shell modal:
- Fixed header with title and in-row close action; fixed Details/Rules tabs; independently scrollable active panel; fixed footer with Archive, dirty-only Unsaved changes, Cancel/Close, and Save/Create.
- Details fields remain in the existing persisted order and use full-width name, thesis, and instruments/timeframes; paired entry/stop-loss and target/exit/invalidation fields; and full-width written rules. Textarea placeholders are guidance only and never become saved values. Empty execution-rule fields show a warning-colored Not defined marker without adding validation.
- Rules uses one Role select per Concept: Not used, Required, Any of, Veto, Tag. Not used maps to Used=false; other choices map to Used=true and the chosen existing Role. The relationship's saved Role and Required-to-save value are retained when it is set to Not used. The independent Needed to complete trade checkbox maps to the existing `required_to_save` field and is disabled while unused.
- Existing semantics remain authoritative: Required concepts are individually required for adherence; Any-of is one grouped adherence rule requiring at least one member; Veto presence marks the plan not followed; Tag is descriptive and creates no adherence penalty. Needed to complete trade remains separate from the Required adherence Role and applies only through the existing D-044 validation.
- Role groups and hints follow those existing semantics. Group placement is snapshotted when the modal opens so a changed row does not jump during editing; counts and the Rules used-concept count update immediately. Not used is collapsed by default. Archived unused Concepts are hidden; archived used Concepts remain visible with an Archived badge and the explanation Still affects this playbook.
- Both tab panels remain mounted. Tabs support tablist semantics and arrow/Home/End navigation. Validation recovery selects the relevant tab and focuses a field. Dirty Close/Cancel/Escape/backdrop dismissal asks before discarding; Playbook archive asks for confirmation. Existing View-mode read-only/edit-confirm behavior and focus containment are retained.

The implementation must not change the database/model, API requests or payload shape, backend validation, Playbook save logic, workbook, dependencies, or unrelated pages. Existing fields and relationship properties remain the only persisted data. Keep light/dark themes, ensure the footer remains visible on desktop and mobile, keep modal text at least 11px, and avoid horizontal overflow at 360px.

Implementation is authored on `phase-09-v2` in `frontend/src/PlaybooksPage.tsx`, `frontend/src/PlaybooksPage.test.tsx`, and the appended Playbook-modal CSS section in `frontend/src/styles.css`. No backend, schema, API, calculation, workbook, dependency, or CI workflow changes are part of D-047.

**Verification status: NOT RUN.** Focused/full frontend tests, lint, typecheck, production build, and owner visual acceptance in light/dark desktop and 360px mobile remain pending. GitHub Actions remains paused.


## D-048 — Playbook Library split list/detail redesign — 2026-12-01

**Status:** Approved by the owner for a presentation-only redesign of the Playbook Library tab. This replaces the earlier Playbook View modal; Add and Edit modals remain.

- Remove the Playbook selection-chip row, Configuration Library eyebrow/header counts, and Identity / Rules / Status list label. Retain the Concept Library / Playbook Library navigation tabs.
- Use a two-column workspace: 300px Playbook list and flexible selected-Playbook detail. Select the first active Playbook by default and visually highlight the selected row.
- The list places search, Add Playbook, and the Show archived count link at the top. Rows show only the Playbook name and selected-concept count. Each row uses a keyboard-operable overflow menu for Move up, Move down, Archive (with existing confirmation), or Restore for archived rows. No row View/Edit buttons.
- The selected detail begins with name, thesis, one Edit Playbook action, and an overflow menu for Archive/Restore. Below the existing settings-driven minimum sample threshold, show the early-data notice and omit Verdict; at/above the threshold show Verdict. Keep the seven requested metrics in a four-column responsive grid.
- The rule performance table groups only Used concepts by their Playbook-scoped Role. Its columns are Rule, Present in, Net R, Profit factor, and Win rate. The backend `follow_rate` is confirmed to be concept-presence frequency: `trades_present / eligible_playbook_trades`; display the backend-provided present count and percentage, not an adherence rate. Show the Needed to complete trade badge only when the existing relationship flag is true. Keep Archived badges for archived Concepts still used by the Playbook. Suppress per-row low-sample flags while the early-data notice is active.
- Remove the New Rule / Concept action from this detail; Concept creation remains in the Concept Library.
- Put the existing definition fields in a collapsed native details disclosure, in this order: instruments/timeframes, entry trigger, stop-loss rule, target/exit rule, invalidation, written rules.
- On narrow screens, stack list and detail; selecting a row scrolls to the detail. The rule table has a horizontally scrollable wrapper. Native buttons and details/summary menus retain keyboard operation and visible focus.
- Keep both light and dark themes.

This decision changes only Playbook Library presentation and its replacement of the old View modal. Preserve all existing backend-owned metrics, eligible-trade populations, settings thresholds, API requests/response data, archive/order operations, relationship semantics, Add/Edit modal behavior, and Playbook save payloads. No backend, API, schema, calculation, workbook, dependency, CI workflow, or branch-integration changes are authorized. Continue only on `phase-09-v2`; GitHub Actions remains paused.

**Verification status: NOT RUN.** Owner-run focused/full frontend tests, lint, typecheck, production build, and desktop light/dark plus narrow/mobile keyboard review remain pending.


## D-049 — Journal trade list presentation refinement (2026-12-01)

**Status:** Approved by the owner for a presentation-only Journal refinement.

- Use one Journal header with a short description and the Add trade action. Remove the old Trade view label and redundant eyebrow/description.
- Move search into the filter bar without changing its existing searchable fields or the shared Dashboard filter semantics. Show Clear filters only while at least one filter or the search query is active; clearing resets both.
- Keep the four KPI cards in label, value, visual, caption order. Rename the final card to Avg win / avg loss. Show “Early data: {n} of 30 trades” once above the cards while fewer than 30 counted trades are available.
- Calculate the profit-factor ring's visual percentage as gross profit / (gross profit + gross loss). This is a visual proportion only; keep the displayed profit factor and backend metric unchanged. A zero-trade population uses a neutral ring.
- Entry/Exit display precision: EURUSD uses five decimal places; every symbol containing JPY uses three. Other symbols preserve the decimal precision already present in the saved price string. Display formatting must not mutate or round persisted values or calculations.
- Use the table columns in this order: Date, Symbol, Side, Playbook, Entry, Exit, Net R, Net P/L, Adherence, Issues, Notes, Status. Side is Long/Short from the stored direction; dates display as 28 Nov 2026. Right-align only Entry, Exit, Net R, and Net P/L.
- Issues must distinguish missing required fields, other exclusions, warnings, and analysis omissions by their actual diagnostic categories. Expose their details on hover, keyboard focus, and tap. Draft rows include Continue draft, which opens the existing editor directly. Notes/evidence use an accessible note icon instead of a dot.
- Replace the list note with: “Drafts are incomplete. Archived items remain in past records.”

Preserve trade data, calculations, API contracts, filtering/search scope, editor payloads, drawer behavior, and both themes. No backend, schema, workbook, dependency, or CI changes are authorized. The current API does not expose an account-currency field; do not invent a currency label for Net P/L. The existing CSS rules specified by the owner are appended after existing styles, and obsolete table nth-child alignment rules are removed.

**Implementation status:** Authored on phase-09-v2 in frontend/src/TradePage.tsx, frontend/src/TradePage.test.tsx, and frontend/src/styles.css.

**Verification status: NOT RUN.** Focused/full frontend tests, lint, typecheck, production build, and desktop light/dark, narrow-layout, keyboard/focus, and issue-detail interaction review remain pending. GitHub Actions remains paused.


## D-050 — Journal workflow states, sorting, continuity and responsive behavior (2026-12-01)

**Status:** Approved by the owner as an addition to the D-049 Journal refinement.

- Journal records show distinct loading, retryable load-error, no-trades-yet (with Add trade), and no-matching-trades (with Clear filters) states.
- Add sortable Date, Symbol, Net R, and Net P/L columns. Default order is newest date first; missing values remain last.
- Closing a Trade drawer preserves active filters, sort order, and list scroll position. Closing restores keyboard focus to the originating trade row/card.
- Add This week (Monday through the current local date), This month (month start through the current local date), and All (clear only the date range) presets. Other active filters remain unchanged when a date preset is selected.
- Show save success or failure feedback. A failed save keeps the editor open with all entered values intact; a successful save closes the editor and reports success.
- Confirm before discarding a changed Trade editor draft. An unchanged editor can close without a confirmation prompt.
- Below 600px, replace the wide table presentation with individual trade cards showing Symbol, Side, Date, Net R, and Status.
- Trade rows/cards open with Enter; after closing the drawer, focus returns to the originating row/card.
- For recognized six-letter currency-code pairs, show a non-blocking warning when the trade date is Saturday. The warning does not disable or reject saving.

These are Journal UI/workflow and accessibility enhancements only. Preserve calculations, trade payloads, stored values, API contracts, workbook semantics, existing filter/search scope, and both themes. Date presets change only the existing date-filter fields. The Saturday forex warning is presentation-only and must not add validation, mutate trade data, or prevent saving. No backend, schema, workbook, dependency, or CI changes are authorized. Continue only on phase-09-v2; GitHub Actions remains paused.

**Implementation status:** Authored in frontend/src/TradePage.tsx, frontend/src/TradePage.test.tsx, and frontend/src/styles.css.

**Verification status: NOT RUN.** Focused/full frontend tests, lint, typecheck, production build, and owner visual/interaction review remain pending.

## D-051 — Add/Edit Trade identity selector refinement (2026-12-01)

**Status:** Approved by the owner for a presentation and input-affordance refinement.

- Keep the identity fields in this order: Symbol, Direction, Date, Time, Playbook, Phase, Status. Use a four-column desktop grid; Playbook spans two columns. At 900px and below use two columns; at 600px and below use one column. The fifth direct field child must remain Playbook.
- Direction remains unselected for a new Trade. Long/Short controls use `aria-pressed`; the selected control shows a check mark and a solid accent inset border.
- Add Trade autofocuses Symbol. Offer saved instruments from the existing Settings instruments list as native suggestions. Newly typed symbols are uppercased; an untouched existing Trade symbol must retain its exact stored value.
- Show required asterisks and accessible required state only for fields already required by the existing completion logic: Symbol, Direction, Date, Playbook, Entry, Initial stop, and Exit. Time, Phase, Status, and Size remain optional. Do not add native validation or change save behavior.
- Use the Playbook and Phase placeholders “Select playbook” and “Select phase”.
- Date warnings are advisory only. A recognized forex pair on Saturday or Sunday shows “Weekend date. Check before saving.” A Taken Trade with a date later than the current local date shows “Future date. Check before saving.” The future warning takes precedence when both apply; Missed Trades do not receive the future-date warning.
- Render the warning inside the Date field directly below its input, with a warning icon, 6px gap, 12px type, 1.4 line height, and warning-color input border. The warning container remains mounted with `role="status"`; the Date input references it through `aria-describedby` only while a warning is present. The empty container reserves no layout space.

Preserve existing Trade values, request payloads, save behavior, validation/completion rules, API contracts, and both themes. No backend, schema, calculation, workbook, dependency, or CI changes are authorized. Continue only on phase-09-v2; GitHub Actions remains paused.

**Implementation status:** Authored in frontend/src/TradePage.tsx, frontend/src/TradePage.test.tsx, and appended CSS in frontend/src/styles.css.

**Verification status: NOT RUN.** Focused/full frontend tests, lint, typecheck, production build, and owner desktop light/dark, narrow-layout, keyboard, and warning-state review remain pending.


## D-052 — Playbook rule table fits without horizontal scrolling (2026-12-01)

**Status:** Owner-requested presentation refinement to D-048.

The selected Playbook's Rule performance table must fit the available detail-panel width without a horizontal scrollbar. Remove the table's fixed 590px minimum width and the wrapper's horizontal auto-overflow. Use a fixed-layout, full-width table with wrapping cells and compact mobile spacing so all five columns remain visible. Preserve all rule rows, group headings, values, ordering, and existing Playbook behavior. Keep both themes and the existing responsive list/detail layout.

No data, API, calculations, save/archive behavior, backend, schema, workbook, dependency, or CI changes are authorized. Verification and owner visual review remain pending.


## D-053 — Journal trade table fits without horizontal scrolling (2026-12-01)

**Status:** Owner-requested presentation refinement to D-049/D-050.

The Journal trade table must fit the available page width without a horizontal scrollbar. Remove its forced minimum width and horizontal-scroll wrapper behavior. Use a fixed-layout, full-width table, compact column widths, and wrapping for long values and labels. Preserve all twelve columns, sortable headers, every trade row, issue details, keyboard row activation, and the existing below-600px trade-card presentation. Keep both themes.

This is presentation and accessibility-label cleanup only. Preserve trade values, sorting, filtering, calculations, drawer behavior, API contracts, and all save semantics. No backend, schema, workbook, dependency, or CI changes are authorized. Verification and owner visual review remain pending; continue only on phase-09-v2.


## D-054 — Reports analytics structure, shared filters, and responsive tables (2026-12-02)

**Status:** Owner-approved corrections superseding the earlier Reports prompt wherever they conflict.

- Reports tabs are Overview, Discipline, Timing, Risk, and Compare. Persist the selected tab in `?tab=`; retain ARIA tab roles and arrow-key navigation.
- Do not extend the aggregate API response. Equity-curve points contain only `trade_index`, `equity`, and `drawdown_pct`; the x-axis is Trade #. `EquitySeries` receives a formatter. Drawdown history uses `percentText` for its latest value and y-axis labels. Display current/max drawdown amounts and both percentages as negative magnitudes using `-Math.abs(Number(value))`, without changing API values.
- Extract the Dashboard filter controls into shared `FilterBar`. Reports accepts optional `onFiltersChange`; with it, render the shared filter bar. Without it, show read-only active-filter chips and a Change on Dashboard link. Preserve the existing aggregate fetch, `readError`, `queryString`, and retry behavior. Remove the Reports context sentence “Workbook-backed statistics · API-calculated”.
- Share the Dashboard's default 30-trade threshold; do not introduce a second literal. While `eligible_trade_count` is below threshold, show “Early data: {n} of 30 trades” and hide Sample columns and row flags. At/above threshold, show a “Low sample” badge only for rows whose `flag` is set.
- Discipline contains plan-followed comparison, mistake-tag performance, adherence bands, and Concept breakdowns grouped by role. Timing contains sessions, weekdays, and a 24-slot entry-hour bar strip; its table includes only hours with trades. Risk contains drawdown and risk/reward. Overview retains all 36 original entries, grouped without loss or duplication into four expandable sections; move the t-stat note into its help popover.
- Use one `StatsTable` with a columns config, no more than seven columns, and `data-label` on every `td`. Strip role suffixes from Concept names and group by role. Map mistake tag `None` to “No mistake tag”, pin it first, and put zero-trade tags behind a toggle. Compare retains `compareRows` memoization, hides zero-trade rows, supports sort state and a Columns menu, and disambiguates duplicate names with “ (2)”, “ (3)”.
- Use the specified Reports table width/wrapping CSS, remove the old 680px/900px minimum-width rules, and reuse existing `reports-*` classes instead of parallel `rp-*` equivalents.

Preserve all existing API values, calculations, data, and retry semantics. No backend/API/schema/data-model/dependency/workflow changes are authorized. Owner visual verification is required at 360px, 768px, and 1280px on every Reports tab. The document width must not exceed the viewport width, and no descendant in `.edge-reports` may have `scrollWidth > clientWidth + 1`.

**Implementation authored on phase-09-v2; verification and visual acceptance pending.** GitHub Actions remains paused.


## D-055 — Settings section navigation and layout (2026-12-02)

The owner approved a compatibility-first Settings redesign. The first implementation slice separates the existing settings controls into six anchored sections: Account & P/L, Thresholds, Instruments, Sessions, Mistake tags, and Data & backup. Desktop uses a sticky 190px section navigation beside the content; at widths below 900px the navigation becomes wrapping pills above the content. The active section is exposed with `aria-current="location"` and updated by section-link selection and IntersectionObserver.

This slice is presentation/navigation only. Preserve the existing Settings GET/PUT routes and payload shape, all existing fields, current form state/update behavior, reserved None tag behavior, and save/error feedback. Do not change backend models, validators, database schema/migrations, trade/report calculations, or API behavior. The previous Settings visual acceptance applies to the prior layout and does not constitute acceptance of this redesign.

**Deferred to later approved slices:** draft/baseline tracking, section dirty/error indicators, validation and field-level API error mapping, sticky save bar, keyboard save shortcut, beforeunload/page-switch guards, computed 1R display, percentage-formatted threshold controls, session timeline, and any backend hardening. These must be implemented incrementally with tests and without changing the API contract. No database migration or backend change is part of D-055.

Implementation and regression tests are authored on `phase-09-v2`. Owner-local automated verification and 360px/768px/1280px light/dark visual review remain pending. GitHub Actions remains paused and was not triggered.

## D-056 — Permanent Journal Trade deletion

**Status:** Approved by the owner on 2026-12-03.

**User problem:** The owner needs to remove an incorrectly entered or unwanted Trade from the Journal rather than leave it in historical records.

**Workbook boundary:** The source workbook defines Trade entry and calculations but does not define a Trade deletion workflow. The existing archive-only decision applies to shared Concepts and Playbooks, not individual Trade records.

**Impact and maintenance:** Add a destructive action in the Journal drawer and one DELETE API endpoint. Delete only the Trade and its owned Concept-presence/evidence rows transactionally; do not change shared catalog data, schema, or import/merge behavior. The UI requires explicit confirmation. No new dependency or migration is needed.

**Calculation impact:** No formula or calculation rule changes. A deleted Trade is absent from subsequent Journal, Dashboard, Reports, and Playbook aggregates because those are derived from persisted Trades. Remaining Trade values and sequence numbers are not rewritten.

- Add a Delete trade action to the existing Journal detail drawer. Require explicit confirmation identifying the Trade and warning that deletion cannot be undone.
- Deletion is permanent. Remove the Trade plus its owned Concept-presence and evidence-link rows in one database transaction. Do not delete or modify shared Concepts, Playbooks, or other Trades.
- Preserve the sequence values of all remaining Trades; do not renumber history. Deletion removes that record from Journal lists and all calculations/analytics that derive from persisted Trades.
- Expose `DELETE /api/trades/{trade_id}`; return 404 for an unknown ID. A failed delete leaves the drawer and record intact and displays an error. A successful delete closes the drawer and refreshes the Journal and summary.
- This is a scoped extension to the initial Trade journal workflow. It does not change import/merge semantics: absence from an import remains non-deletion, and deletion is not propagated as a tombstone during merge.

No schema migration, dependency, workbook, calculation-formula, or CI/workflow change is authorized. Continue only on `phase-09-v2`. Verification and owner visual review remain required.
