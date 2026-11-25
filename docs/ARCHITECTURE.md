# Architecture

**Status:** Not approved; decision-gated  
**Purpose:** Record the architecture requirements and the decisions that must be made before implementation.

## 1. Constraints from the product

- Browser-based web application.
- Workbook-defined Settings, Playbooks, Trade Log, and Dashboard workflows.
- Deterministic financial/domain calculations.
- Persistent user-entered records and settings.
- Dashboard calculations must be reproducible and filter semantics explicit.
- Responsive UI based on the owner's existing draft.
- No broker, live-data, or order-execution integrations.
- Maintainable and testable production implementation.

## 2. Required separation of concerns

Regardless of selected stack, maintain clear boundaries:

1. **Presentation:** screens, forms, controls, tables, charts, responsive layout.
2. **Application/use cases:** workflows for settings, playbooks, journal records, and dashboard queries.
3. **Domain:** validation, playbook roles, calculations, metrics, and statistical rules.
4. **Persistence:** repositories/adapters for settings, playbooks, trades, and evidence URLs.
5. **Infrastructure:** runtime configuration, logging, deployment, and security.

The domain layer must not depend on UI components or database-specific APIs.

## 3. Decisions required before implementation

- Frontend framework and language.
- Backend/API approach (if required).
- Database and migration strategy.
- Authentication and authorization model.
- Local-first vs hosted persistence expectations.
- Deployment and environment configuration.
- Backup/export/recovery requirements.
- Decimal arithmetic and date/time libraries.
- Charting/visualization library, constrained to workbook dashboard outputs.

## 4. Domain design requirements

Model at minimum:
- Settings and editable lists.
- Instrument multiplier configuration.
- Concept definitions and roles.
- Playbooks and selected concepts.
- Trade/setup records and concept presence.
- Validation findings (exclusion vs warning).
- Derived metrics and dashboard query/filter state.

Avoid storing derived metrics as authoritative user inputs unless the chosen architecture documents a cache/recalculation strategy. Preserve trade-log order for order-sensitive metrics.

## 5. Security and reliability

The selected architecture must define:
- Data ownership and access control.
- Input validation at trust boundaries.
- Secret management.
- Safe database migrations.
- Backup and restore.
- Error handling and observability.
- Protection against accidental data loss.
- Production configuration and deployment rollback.

## 6. Architecture approval gate

Do not scaffold the application or install dependencies until the owner UI draft and the open questions in `DECISIONS.md` have been reviewed sufficiently to make a reasoned recommendation. Present the recommended architecture with trade-offs and obtain approval where decisions materially affect data ownership, hosting, or user access.
