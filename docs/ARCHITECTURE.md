# Architecture

**Status:** Approved architecture and Phase 03 foundation implementation are in place. The initial React/TypeScript/Vite frontend shell, FastAPI health endpoint, loopback development proxy, test configuration, and CI workflow have been added. Initial SQLite persistence and migrations for workbook Settings are implemented. The remaining product tables/workflows, calculation engine, backup/recovery implementation, packaging, and platform verification remain pending.  
**Purpose:** Record architecture requirements and evaluate options before implementation.

## 1. Constraints from the product and inspected UI

- Browser-based web application.
- Workbook-defined Settings, Playbooks, Trade Log, and Dashboard workflows.
- The owner UI reference is a vanilla HTML/CSS/JavaScript prototype in `design/WebUI/`.
- Deterministic financial/domain calculations with explicit precision.
- Persistent user-entered records and settings; the prototype's in-memory state is insufficient.
- Dashboard calculations must be reproducible and filter semantics explicit.
- Responsive UI preserving the draft's compact layout and evidence arrangement.
- No broker, live-data, or order-execution integrations.
- Maintainable, accessible, secure, testable production implementation.

## 2. Required separation of concerns

Regardless of selected stack, maintain clear boundaries:

1. **Presentation:** screens, forms, controls, tables, charts, responsive layout.
2. **Application/use cases:** workflows for settings, playbooks, journal records, and dashboard queries.
3. **Domain:** validation, playbook roles, calculations, metrics, and statistical rules.
4. **Persistence:** repositories/adapters for settings, playbooks, trades, and evidence URLs.
5. **Infrastructure:** runtime configuration, logging, deployment, and security.

The domain layer must not depend on UI components or database-specific APIs.

## 3. Architecture evaluation observations

- The owner reference draft uses plain HTML, CSS, and JavaScript with DOM-string rendering and delegated event listeners.
- The production foundation has React/TypeScript/Vite and FastAPI project boundaries, lint/type/test configuration, and a frontend build. The first SQLAlchemy/Alembic Settings persistence slice is implemented; remaining domain modules, product tables, and workflows remain unimplemented.
- Its current state is volatile and is lost on refresh.
- Its calculation functions are embedded in the UI file and mix display formatting, sample data, and domain behavior.
- The prototype can inform screen layout and interactions, but should not be adopted as the production architecture without refactoring.

## 4. Approved direction: private local-first operation

The owner prefers to keep journal data private. Design the default deployment around these constraints:

- Run the application locally on the owner's computer and serve the UI to a browser on that computer.
- Store records in a local database; do not require a hosted database or online account.
- Do not add cloud synchronization, broker integrations, third-party analytics, or telemetry by default.
- Keep backups under the owner's control; define a documented manual backup and restore process.
- Prefer loopback-only network binding by default. LAN access, if desired, requires a separate explicit decision and suitable access controls.
- Explain the limits of local privacy accurately: local storage reduces third-party exposure but does not by itself protect data from malware, other users with OS access, or an unencrypted backup.

The owner has additionally approved the technology stack and backup/security direction recorded in section 9. Supported operating systems are settled by D-028; the portable distribution approach is settled by D-029; archive formats, bundled platform-specific Python runtimes, and manual update behavior are settled by D-030.

## 5. Remaining implementation choices and owner decisions

Approved: stack, SQLite persistence, local single-user/no-login operation, loopback-only access, OS-level disk-encryption baseline, manual unencrypted `.izj` backup/recovery design, import/merge semantics, Decimal/date-time rules, and unbounded Concepts/Playbooks.

Still open: chart-library selection (engineering choice constrained to the workbook's eight charts), independent formula-parity evidence, and implementation/verification of D-030 release artifacts, bundled runtimes, launch scripts, and safe update/migration behavior. The UI visual foundation is approved by D-027; final running-build review remains a release gate. Concept/Playbook archive behavior is approved by D-026. Do not reopen approved architecture decisions without a demonstrated blocker and explicit owner approval.

## 6. Domain design requirements

Model at minimum:
- Settings and editable lists.
- Instrument multiplier configuration.
- The workbook's 16 baseline concept definitions and 10 baseline playbook definitions, plus user-created additions without a fixed product-level maximum.
- Concepts have stable identities and editable labels/assigned roles; playbooks have stable identities and editable authored fields/concept selections. All trade/playbook references and analytics operate over the complete dynamic collections.
- Trade/setup records and concept presence.
- Evidence hyperlink fields.
- Validation findings (exclusion vs warning).
- Derived metrics and dashboard query/filter state.

Avoid storing derived metrics as authoritative user inputs unless the chosen architecture documents a cache/recalculation strategy. Preserve trade-log order for order-sensitive metrics.

## 7. Security and reliability

The selected architecture must define:
- Data ownership and access control.
- Input validation at trust boundaries.
- Secret management.
- Safe database migrations.
- Backup and restore.
- Error handling and observability.
- Protection against accidental data loss.
- Production configuration and deployment rollback.

## 8. Architecture approval gate

The core stack and local-first architecture are approved. The physical SQLite schema specification is in `DATABASE_SCHEMA.md`, including the approved D-026 archive-only lifecycle for Concepts and Playbooks. Backup/recovery, import/merge, configuration canonicalization, and Decimal/date-time policies are specified and approved. Phase 02 remains in progress until the remaining technical verification gates are settled; supported OS targets are approved by D-028, portable no-installer distribution by D-029, release packaging/update policy by D-030, and the visual foundation by D-027. No application implementation or test gate may be marked complete without execution evidence.

## 9. Approved implementation architecture

The owner approved the following stack and design direction on 2026-11-25. These are binding project decisions unless the owner explicitly changes them.

### 9.1 Approved stack

| Layer | Recommendation | Reason |
|---|---|---|
| Frontend | React + TypeScript + Vite | Typed UI state and reusable screens/components suit the dashboard, journal editor, filters, and responsive navigation. Vite produces static assets that the local backend can serve. |
| Backend | Python + FastAPI | Python suits a calculation-heavy domain layer; FastAPI provides a small typed local HTTP API and request validation. |
| Persistence | SQLite | A single-user, single-computer journal does not need a database server. SQLite is transactional, portable, and easy to back up. |
| Data access/migrations | SQLAlchemy 2 + Alembic | Explicit models and versioned schema migrations keep persistence separate from domain rules and make upgrades testable. |
| Domain calculations | Pure Python modules using Decimal | Financial calculations need deterministic decimal arithmetic and must be independently testable without the UI or database. |
| Frontend tests | Vitest + Testing Library; Playwright for browser E2E | Unit/component tests cover UI behavior; E2E tests verify important workflows in a real browser. |
| Backend tests | pytest | Suitable for domain, API, persistence, import/export, and migration tests. |

Use a same-origin local application: FastAPI serves the compiled frontend and exposes /api endpoints. Bind only to 127.0.0.1 (and IPv6 loopback only if required), never 0.0.0.0. No external hosting or database service is required.

### 9.2 Why not browser-only storage

IndexedDB/localStorage would simplify deployment, but the approved product needs durable local records, transactional full restore and merge, conflict handling, schema migrations, and dependable backup/recovery. A local SQLite database behind a small local API provides clearer transaction boundaries and a more reliable export/restore implementation. Browser storage may be used only for non-authoritative UI preferences, not as the journal source of truth.

### 9.3 Approved local security model

- No hosted account, login service, remote API, telemetry, or third-party analytics.
- Bind the server to loopback only and serve frontend/API from one origin.
- Validate Host and Origin headers, use strict same-origin policy, and protect state-changing requests against CSRF and cross-origin browser requests. CORS must not be treated as the sole security boundary.
- Store database files in the current OS user's application-data directory with restrictive filesystem permissions.
- Do not claim SQLite is encrypted by default. Prefer OS full-disk/device encryption for the local database; document that anyone with access to the logged-in OS account may be able to access it.
- Exported `.izj` backups are unencrypted and require no password (D-023). Include an integrity checksum to detect accidental corruption, but do not describe it as authentication or tamper protection. Warn that anyone obtaining the file may read its contents.
- Do not store passwords or encryption keys in the repository or logs.

### 9.4 Approved portable backup direction (D-023)

Use a versioned `.izj` file, implemented as a documented container with a manifest (format identifier, schema version, app/export version, creation timestamp, record counts, and integrity metadata) and a canonical JSON payload (settings, concepts, playbooks, trades, UUIDs, trade order, and evidence URLs). Backups are unencrypted and require no password. Include a standard integrity checksum (for example SHA-256) and verify it before import writes. A checksum detects accidental corruption but does not authenticate the publisher or prevent deliberate tampering if an attacker can alter both payload and checksum. Clearly warn that anyone obtaining the backup can read its contents. Apply strict size/count limits and reject malformed, unsupported, or suspicious files.

The import pipeline parses and validates the complete file before opening a write transaction. Full restore creates and verifies a pre-restore safety backup before replacement. Merge stages UUID comparisons and conflict choices, then applies all selected changes in one transaction. If validation fails, the owner cancels, or any write fails, the destination remains unchanged. Unknown newer schema versions are rejected safely rather than guessed.

### 9.5 Proposed domain and persistence rules

- UUID is the primary key for every trade/setup record and is preserved exactly across export/import.
- Store explicit trade-log sequence/order; do not derive order from UUID or mutable timestamps. Reordering, if exposed, must be explicit and tested because equity, drawdown, and streaks are order-sensitive.
- Keep date-only trade date separate from local wall-clock entry time. Do not convert either through UTC or infer/rewrite historical time zones. Session analysis uses the recorded local hour and configured session thresholds, as approved in D-020.
- Store user-entered values and editable settings as authoritative data. Calculate validation and analytics from current inputs/settings; cache derived results only if profiling proves necessary and invalidation is reliable.
- Use normalized relational tables for settings, instrument multipliers, mistake tags, concepts, playbooks, playbook-concept selections, trades, trade-concept presence, and evidence links. Preserve workbook C01–C16 and PB01–PB10 baseline identities, but do not impose fixed collection counts. New concepts and playbooks use immutable UUIDs; schema, UI, references, analytics, and import/export must support unbounded collections.
- Treat evidence as URLs/links only unless the owner separately approves attachments.

### 9.6 Approved import behavior and remaining implementation details

- Same UUID and canonical equivalent content: skip as already present.
- Same UUID and different canonical content: show a side-by-side field-level comparison and require an explicit choice of destination or imported version.
- Cancel at any unresolved conflict: cancel the entire merge, with no partial writes. The owner explicitly approved this behavior.
- Multiple entries with the same UUID inside one import: if all occurrences have canonically equivalent trade content, collapse them to one staged record and report the duplicate count; if any occurrence differs, reject the entire import before destination writes (D-021).
- The approved field-by-field trade comparison and normalization rules are defined in `IMPORT_EXPORT_CANONICALIZATION.md` (D-021). Compare all persisted user-authored trade fields and stable references; exclude derived metrics, validation messages, export timestamps, and regenerated metadata; apply the documented Decimal/date/null/text/status/relationship normalization and deterministic ordering.
- Configuration Merge semantics are approved by D-022 and specified in `IMPORT_EXPORT_CONFIGURATION_MERGE.md`. The schema-level details are resolved by D-025 in `CONFIGURATION_SCHEMA_DECISIONS.md`; implement NFC/trim/uppercase symbol keys, approved editable/invariant fields, stable session IDs, and additive normalized mistake tags.
- Full restore is replacement, not merge. Preview counts and destination impact; require deliberate confirmation; make a verified safety backup first.

### 9.7 Packaging and runtime recommendation

Distribute the application as a portable, extracted folder with no traditional installer and no Electron/Tauri-style desktop wrapper for the initial release. Package the frontend as static assets and run the local FastAPI service. Provide platform-specific launch scripts; use `.tar.gz` for Arch Linux and `.zip` for Windows 11/10. Bundle the platform-specific Python runtime and application dependencies so end users do not need to install Python separately. Keep the backend runnable from source for development. Updates are manual: the owner downloads a release, extracts it into a new folder, and launches that version. Do not add an automatic update checker or background downloads. Keep journal data and backups in the OS application-data location outside the release folder; replacing the application folder must not overwrite user data. Apply database migrations with explicit tests and fail safely if a migration cannot complete. Preserve loopback-only access and no telemetry/external runtime services. These are the approved D-029/D-030 decisions; supported OS targets are approved by D-028. The proposed implementation sequence, candidate runtime bundler, launcher behavior, data-directory boundaries, migration safeguards, and per-OS verification matrix are documented in `RELEASE_PACKAGING_PLAN.md`. That plan is engineering guidance, not a new owner-approved tooling decision.

### 9.8 Alternatives considered

- Browser-only IndexedDB: fewer moving parts, but weaker fit for robust transactional restore/merge, backup, and schema migration.
- Electron/Tauri desktop shell: potentially polished distribution, but adds packaging and runtime complexity before a need for native desktop integration is established.
- Hosted database/cloud app: conflicts with the approved main-computer-only and no-cloud direction.
- Heavier backend or microservices: unnecessary for a single-user local application and increases operational complexity.

### 9.9 Remaining owner and engineering decisions

1. Follow `RELEASE_PACKAGING_PLAN.md` to implement and verify D-030's per-OS portable archives, bundled Python runtimes, platform launch behavior, and manual folder-update/migration safeguards. The one-folder PyInstaller approach remains a candidate until a native packaging spike provides evidence. Supported OS targets are Arch Linux (primary), Windows 11, and Windows 10 compatibility under D-028.
2. Implement the approved D-026 archive lifecycle for Concepts and Playbooks, including archived indicators, selection filtering, and historical analytics preservation.
3. Review the running production UI before final visual sign-off; the visual-foundation approval for Q-002 is recorded in D-027.
4. Complete independent calculation reference vectors and parity tests; verify the two MAXIFS/MINIFS compatibility cases at the application-semantics level.
5. Select a charting library constrained to the workbook's eight existing charts and exact metrics.
6. Implement and test the approved D-021 through D-025 import, merge, backup, and dynamic-entity requirements.
7. D-017 requires a clean, empty trade journal and no automatic import of workbook sample/partial trade rows. Keep configuration initialization distinct from trade-data migration.

## 10. Owner approvals recorded 2026-11-25

- Approved stack: React + TypeScript + Vite; Python + FastAPI; SQLite; SQLAlchemy 2 + Alembic; Python Decimal for financial domain calculations; pytest, Vitest/Testing Library, and Playwright for test coverage.
- Approved local protection baseline: OS full-disk/device encryption for the local database. SQLite is not represented as encrypted by default.
- Approved portable backup direction (D-023): versioned, unencrypted `.izj` file with canonical payload, schema validation, and an integrity checksum. No password is required; checksum is not authentication or confidentiality.
- Approved merge cancellation: if any conflict remains unresolved, cancel the entire merge with no partial writes.
- Approved trade-record canonicalization (D-021): `IMPORT_EXPORT_CANONICALIZATION.md` defines included/excluded fields, normalization, trade ordering, duplicate UUID handling, and required regression tests.
- Approved configuration Merge policy (D-022): `IMPORT_EXPORT_CONFIGURATION_MERGE.md` defines field-level Settings conflicts, stable-ID Concepts/Playbooks, symbol-keyed Decimal multipliers, additive simple-list behavior, reference validation, atomic staging, and the separation from full restore. Section 8 schema gates are resolved by D-025; implement and test the resulting rules.
- Approved initial state: a clean, empty journal. Do not migrate workbook sample/partial rows automatically.
- Supported OS targets: Arch Linux (primary), Windows 11, and Windows 10 compatibility (D-028). Portable no-installer distribution is approved by D-029; release formats, bundled runtimes, and manual update policy are approved by D-030, but implementation and platform tests remain pending.


### 9.10 Unbounded concept and playbook collections (D-025)

The workbook's C01–C16 concepts and PB01–PB10 playbooks are baseline definitions only. The application must not enforce a product-level maximum. Store concepts and playbooks as normalized entities with immutable IDs; preserve legacy baseline IDs where those baseline entities exist and use UUIDs for new entries. All selection controls, trade references, playbook-concept relationships, performance tables, concept contribution outputs, search/filter options, and `.izj` import/export/merge must query the complete collections dynamically. Do not hard-code 16 or 10 as schema, validation, UI, pagination, or analytics limits. Use pagination/virtualization only as a presentation/performance technique, never as a creation cap.


## Owner-approved UI architecture constraints (2026-11-25)

The Edge Ledger draft is approved as a visual reference only. Production UI requirements are specified in `UI_PRODUCTION_SPECIFICATION.md`; discrepancies and owner approval boundary are in `UI_DRAFT_AUDIT.md`.

- React + TypeScript frontend; Python + FastAPI same-origin backend; SQLite is authoritative.
- Backend/domain layer owns validation and all authoritative financial calculations using Python Decimal. The frontend may format and present returned values but must not independently calculate financial truth using JavaScript Number.
- Keep the five-area information architecture: Dashboard, Journal, Reports, Playbooks, Settings.
- Dashboard uses collapsible Performance, Risk, Execution & Discipline, and Market Behaviour groups while preserving every workbook metric and filter exception.
- Journal retains list/editor split view, grouped inputs, field-level validation, and approved evidence layout.
- Concepts and Playbooks have separate management experiences and obey unbounded collection and D-026 archive semantics.
- Settings are grouped by account assumptions, P/L calculation, instruments, sessions, thresholds, mistake tags, and import/export/backup.
- No external font CDN, analytics, telemetry, or runtime network dependency. Use local/system fonts.
- User-authored text must be rendered safely; never interpolate untrusted text into raw HTML.
- Evidence links only; persistent pasted/dropped image attachments remain out of scope absent a separate owner decision.
- Browser storage may hold only non-authoritative UI preferences. No journal records or calculations are authoritative in the browser.


### T-stat parity hold

D-018's absolute t-stat ≥ 2 explanatory indicator must not be conflated with the source workbook's Playbook verdict comparison, transcribed as `AG >= 2`. Verify exact AG/AH and Dashboard J15 formulas before implementation. Preserve workbook verdict behavior unless the owner approves a formula change; if signed verdict and absolute explanatory indicator differ, model and present them as distinct concepts. See `WORKBOOK_FORMULA_AUDIT.md`.


### 9.11 Approved operating-system support matrix (D-028)

- **Arch Linux:** primary development and release target, matching the owner's main computer. Validate the local Python/FastAPI runtime, frontend build, SQLite storage, launch/runbook, and backup/restore workflows on Arch Linux.
- **Windows 11:** supported Windows baseline. Validate installation/runtime, local-only binding, data-directory permissions, launch behavior, SQLite persistence, and backup/restore workflows.
- **Windows 10:** compatibility target for the owner's secondary computer. Include Windows 10 in compatibility testing where practical and document any limitations. Windows 10 reached end of support on 2025-10-14; compatibility is not a security endorsement and does not restore standard Microsoft security updates. Recommend a supported Windows release for secure daily use.
- Keep the app local-only and loopback-bound on every platform. Do not introduce LAN listening, hosted services, telemetry, or cloud dependencies to achieve cross-platform support.
- D-029 approves a portable extracted-folder distribution with no traditional installer or desktop wrapper. D-030 specifies Arch Linux `.tar.gz`, Windows 11/10 `.zip`, bundled platform-specific Python runtimes, and manual owner-initiated folder updates. User data must remain outside the application folder; no automatic update checks or background downloads are permitted. These choices require implementation and platform-specific verification before release.
- Platform tests must be recorded separately by OS/version in `TEST_RESULTS.md`; a pass on one platform does not establish support on another.
