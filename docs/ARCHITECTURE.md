# Architecture

**Status:** Not approved; proposal pending owner decisions.  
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
