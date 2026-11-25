# Architecture

**Status:** Technology recommendation documented; owner approval pending.  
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

- The current draft uses plain HTML, CSS, and JavaScript with DOM-string rendering and delegated event listeners.
- It has no package manager configuration, module boundaries, API, database, migrations, automated test runner, or production build.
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

This is a deployment/privacy direction, not yet approval of a specific language, framework, database, encryption scheme, or packaging method.

## 5. Decisions required before implementation

- Frontend framework and language.
- Backend/API approach (if required).
- Database and migration strategy.
- Authentication and authorization model.
- Local database and migration strategy.
- Deployment and environment configuration for a single-computer, loopback-only runtime.
- Portable export/import file format and schema versioning; validation; exact conflict comparison and resolution interaction; restore confirmation, safety-backup behavior, and recovery requirements.
- Decimal arithmetic and date/time libraries.
- Charting/visualization library, constrained to workbook dashboard outputs.

## 6. Domain design requirements

Model at minimum:
- Settings and editable lists.
- Instrument multiplier configuration.
- Exactly 16 concept definitions and roles.
- Ten playbook slots and selected concepts.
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

The UI draft has been inspected and its mismatches are documented in `UI_DRAFT_AUDIT.md`. Before scaffolding or installing dependencies, present a reasoned recommendation for framework, local persistence, portable export/import, and deployment. The owner has approved main-computer-only access and manual file-based portability; the exact technology and file format still require a reasoned proposal and approval.

## 9. Recommended implementation architecture (proposal; not yet approved)

This is a reasoned recommendation for owner review. It is not authorization to scaffold the application, install dependencies, or treat any technology choice as final.

### 9.1 Proposed stack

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

### 9.3 Proposed local security model

- No hosted account, login service, remote API, telemetry, or third-party analytics.
- Bind the server to loopback only and serve frontend/API from one origin.
- Validate Host and Origin headers, use strict same-origin policy, and protect state-changing requests against CSRF and cross-origin browser requests. CORS must not be treated as the sole security boundary.
- Store database files in the current OS user's application-data directory with restrictive filesystem permissions.
- Do not claim SQLite is encrypted by default. Prefer OS full-disk/device encryption for the local database; document that anyone with access to the logged-in OS account may be able to access it.
- Make exported backup files password-encrypted by default, using vetted authenticated encryption and a memory-hard password key derivation function. Never implement cryptography manually. Final algorithm, library, password recovery warning, and file format require approval and dependency review.
- Do not store passwords or encryption keys in the repository or logs.

### 9.4 Proposed portable backup format

Use a versioned .izj file, implemented as a documented container with a manifest (format identifier, schema version, app/export version, creation timestamp, record counts, encryption metadata), a canonical JSON payload (settings, concepts, playbooks, trades, UUIDs, trade order, and evidence URLs), and integrity verification before import writes. Use password-based authenticated encryption for the payload, subject to approval. Apply strict size/count limits and reject malformed, unsupported, or suspicious archives.

The import pipeline parses and validates the complete file before opening a write transaction. Full restore creates and verifies a pre-restore safety backup before replacement. Merge stages UUID comparisons and conflict choices, then applies all selected changes in one transaction. If validation fails, the owner cancels, or any write fails, the destination remains unchanged. Unknown newer schema versions are rejected safely rather than guessed.

### 9.5 Proposed domain and persistence rules

- UUID is the primary key for every trade/setup record and is preserved exactly across export/import.
- Store explicit trade-log sequence/order; do not derive order from UUID or mutable timestamps. Reordering, if exposed, must be explicit and tested because equity, drawdown, and streaks are order-sensitive.
- Keep date-only trade date separate from local entry time. Store the time-zone context needed to interpret session analysis; never silently convert a date-only value through UTC.
- Store user-entered values and editable settings as authoritative data. Calculate validation and analytics from current inputs/settings; cache derived results only if profiling proves necessary and invalidation is reliable.
- Use normalized relational tables for settings, instrument multipliers, mistake tags, concepts, playbooks, playbook-concept selections, trades, trade-concept presence, and evidence links. Preserve workbook C01–C16 and PB01–PB10 identities.
- Treat evidence as URLs/links only unless the owner separately approves attachments.

### 9.6 Import behavior details recommended for approval

- Same UUID and canonical equivalent content: skip as already present.
- Same UUID and different canonical content: show a side-by-side field-level comparison and require an explicit choice of destination or imported version.
- Cancel at any unresolved conflict: cancel the entire merge, with no partial writes. This is the safest interpretation of ask-on-conflict and transactional import.
- Multiple entries with the same UUID inside one import: reject the file as ambiguous unless all entries are canonically equivalent, in which case collapse to one and report it.
- Canonical comparison includes persisted user-authored fields and stable relationships, but excludes derived metrics, validation messages, export timestamps, and regenerated metadata. Normalize dates, decimal representations, absent/null optional fields, and collection ordering under a written schema contract.
- Full restore is replacement, not merge. Preview counts and destination impact; require deliberate confirmation; make a verified safety backup first.

### 9.7 Packaging and runtime recommendation

Package the frontend as static assets and run the Python service locally. Provide platform-specific launch scripts and explain the data directory on first run. Keep the backend runnable from source for development. A desktop wrapper is not recommended initially: it adds another runtime and packaging surface without being required by the approved browser workflow. Final OS targets and installer format remain open.

### 9.8 Alternatives considered

- Browser-only IndexedDB: fewer moving parts, but weaker fit for robust transactional restore/merge, backup, and schema migration.
- Electron/Tauri desktop shell: potentially polished distribution, but adds packaging and runtime complexity before a need for native desktop integration is established.
- Hosted database/cloud app: conflicts with the approved main-computer-only and no-cloud direction.
- Heavier backend or microservices: unnecessary for a single-user local application and increases operational complexity.

### 9.9 Decisions still requiring owner approval

1. Approve or reject React/TypeScript + Python/FastAPI + SQLite.
2. Approve the versioned .izj portable backup concept and password-encrypted export approach.
3. Approve OS-level full-disk encryption as the local database protection baseline rather than adding SQLCipher as a mandatory dependency.
4. Approve cancel-entire-merge behavior when any conflict is unresolved, and reject internally inconsistent duplicate UUIDs.
5. Confirm first supported operating system(s) and packaging expectations.
6. Confirm whether the app starts with an empty journal or imports any existing workbook rows. No migration should be assumed.