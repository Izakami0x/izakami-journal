# Scope and Constraints

## 1. Scope principle

The supplied Excel workbook is the boundary of the initial product. Implement its workflows, fields, roles, validation, calculations, settings, and dashboard outputs. Do not add unrelated capabilities.

## 2. In scope

- Settings and editable workbook assumptions.
- An unbounded Concept library and unbounded Playbook library. The workbook's 16 concepts (C01–C16) and 10 playbooks (PB01–PB10) are baseline definitions, not application limits.
- Trade/setup journal fields and concept checkboxes.
- Taken/Missed status semantics.
- Validation, exclusion, and warning behavior.
- R-only and Currency P/L calculation modes.
- Workbook-defined trade metrics and analytics.
- Dashboard filters and documented filter exceptions.
- Evidence/chart links and notes as fields.
- Responsive web UI and reliable persistence required to deliver these workbook features.
- Documentation, automated tests, manual verification, build/release process.

## 3. Explicitly approved extension

D-025 extends the workbook's fixed concept/playbook slot counts: users may add Concepts and Playbooks without a product-level maximum. New entries use immutable UUIDs and must be supported in selection controls, trade references, analytics, persistence, and `.izj` import/export/merge. The original workbook entries remain baseline configuration.

D-044 refines the approved catalog behavior: Concept definitions contain only Name and Input type; legacy Dropdown options are managed separately; Used, Role, and Required-to-save are Playbook–Concept relationship properties, not global Concept settings. D-045 replaces Dropdown with free-form Text for new Concept definitions while preserving existing Dropdown records for historical compatibility. These are approved extensions of the existing Concept/Playbook workflow, not new product areas.

## 4. Out of scope unless explicitly approved

- Broker/API integrations or order execution.
- Live market data, price feeds, charting, or alerts.
- AI-generated trade commentary or strategy recommendations.
- Social sharing, leaderboards, collaboration, or multi-user team workspaces.
- Subscription, billing, or monetization.
- Automated backtesting or strategy optimization beyond workbook-defined statistics.
- Calendar integrations, reminders, or push notifications.
- Mobile native applications.
- Importing arbitrary broker statements or automatic Excel migration, unless separately specified.
- Any extra dashboard KPI or scoring model not represented in the workbook.

## 5. Non-negotiable constraints

1. Do not silently change workbook formula semantics.
2. Do not silently convert warnings into exclusions or vice versa.
3. Do not treat Missed setups as absent from playbook-edge statistics.
4. Preserve the initial stop as the 1R basis.
5. Preserve log order for equity, drawdown, and streaks.
6. Preserve dashboard filter exceptions.
7. Do not hard-code PB01's concepts as universal application logic.
8. Treat instrument multipliers as editable user assumptions.
9. Never overwrite the source workbook.
10. No feature is complete without tests and recorded evidence.
11. Keep documentation synchronized with implementation.
12. The approved stack is React + TypeScript + Vite; Python + FastAPI; SQLite; SQLAlchemy 2 + Alembic. Runtime is local and loopback-only. Supported OS targets and archive/runtime/update policy are approved by D-028 through D-030; implementation and platform verification remain pending.

## 6. Change control

A proposed feature outside this scope must be recorded as a scope-change request in `DECISIONS.md`, including:
- User problem it solves.
- Why the workbook does not already define it.
- Data and UI impact.
- Security/maintenance cost.
- Whether it changes calculations or existing workflows.

Do not implement it until the owner approves it.

## 7. Quality bar

Production readiness requires deterministic calculations, strong input validation, safe persistence, recoverable data, understandable errors, accessible UI, responsive layouts, repeatable tests, and a documented release process. These are engineering quality attributes, not extra user-facing product features.
