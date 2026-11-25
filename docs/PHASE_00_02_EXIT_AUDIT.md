# Phase 00–02 Exit Audit

**Audit date:** 2026-11-25  
**Audited branch:** `sakai-rihito`  
**Initial audit baseline commit:** `d855009d0e83f082475ac23c154af781a3e9a4a7`  
**Scope:** Evidence review of the three written exit criteria in `ROADMAP.md`. This is a documentation/decision audit, not a software test run.

## Executive result

The literal written exit criteria for Phases 00, 01, and 02 have sufficient documentary evidence, and the pre-Phase-03 source-workbook compatibility check has now passed in LibreOffice Calc 25.2.3.2. The owner approved moving production calculation parity to Phase 07, where the production Decimal engine will exist. **All three phases are formally closed.** Microsoft Excel 365 was not tested.

| Phase | Written exit criterion | Evidence reviewed | Criterion result |
|---|---|---|---|
| 00 — Repository and source audit | Repo contents, workbook, UI draft, and existing assets inventoried and reconciled | Repository root and `docs/` inventory; `README.md`; `WORKBOOK_MAPPING.md`; `WORKBOOK_FORMULA_AUDIT.md`; `WORKBOOK_DASHBOARD_AUDIT.md`; `UI_DRAFT_AUDIT.md`; `PROGRESS.md`; `TEST_RESULTS.md` | **PASS** |
| 01 — Product specification and documentation | Workbook formulas, filters, validations, design audit, and scope documented | `PRODUCT_SPECIFICATION.md`; `WORKBOOK_MAPPING.md`; `WORKBOOK_FORMULA_AUDIT.md`; `WORKBOOK_DASHBOARD_AUDIT.md`; `VALIDATION_RULES.md`; `UI_DRAFT_AUDIT.md`; `UI_PRODUCTION_SPECIFICATION.md`; `SCOPE_AND_CONSTRAINTS.md`; `TEST_RESULTS.md` | **PASS** |
| 02 — Architecture and data design | Stack, persistence, domain boundaries, deployment, security, and schema approved | `DECISIONS.md` (D-007 through D-030); `ARCHITECTURE.md`; `DATABASE_SCHEMA.md`; `DECIMAL_DATE_TIME_POLICY.md`; `BACKUP_CONTAINER_AND_RECOVERY.md`; `IMPORT_EXPORT_CANONICALIZATION.md`; `IMPORT_EXPORT_CONFIGURATION_MERGE.md`; `CONFIGURATION_SCHEMA_DECISIONS.md`; `RELEASE_PACKAGING_PLAN.md` | **PASS** |

## Evidence and limitations by phase

### Phase 00 — PASS

- The repository root was inspected. It contains the README, documentation, and design assets.
- The documentation inventory was inspected; the workbook mapping and audits record the source workbook's sheets, dimensions, formulas, validation/formatting/chart inventory, and important source limitations.
- The UI draft files `design/WebUI/index.html`, `app.js`, and `style.css` were inventoried and reviewed. Their behavior and workbook mismatches are recorded in `UI_DRAFT_AUDIT.md`.
- `TEST_RESULTS.md` records successful workbook open/read, structural inventory, UI source retrieval, and a JavaScript syntax check. Browser rendering and interaction tests were not run.
- The original workbook was inspected read-only and was not modified. The repository does not contain a production application.

**Boundary:** Phase 00's written criterion asks for inventory and reconciliation, not production correctness or browser-level verification. Those remain later verification tasks.

### Phase 01 — PASS

- Workbook formulas and derived-field behavior are transcribed in `WORKBOOK_FORMULA_AUDIT.md` and `CALCULATIONS_AND_FORMULAS.md`.
- Dashboard formulas, filters, filter exceptions, validation/conditional-formatting inventory, and chart inventory are documented in `WORKBOOK_DASHBOARD_AUDIT.md`.
- Validation behavior is specified in `VALIDATION_RULES.md`.
- The owner UI draft's visual structure, behavior, discrepancies, and production corrections are documented in `UI_DRAFT_AUDIT.md` and `UI_PRODUCTION_SPECIFICATION.md`.
- Product boundaries and non-goals are documented in `SCOPE_AND_CONSTRAINTS.md`.
- Formula interpretation decisions D-018 through D-020 are recorded. The t-stat source formulas were re-opened and verified; the independent arithmetic review of reference-vector expectations is recorded as a documentation QA result.

**Open verification (not a failure of the written documentation criterion):**
- At the time of the initial documentary audit, the two `_xlfn` formulas had not yet been recalculated. The 2026-11-25 addendum below records the subsequent LibreOffice Calc 25.2.3.2 compatibility pass; Microsoft Excel 365 remains untested.
- Production calculation parity has not been run because no production calculation engine or test harness exists. The reference vectors are specifications, not executed application tests.

### Phase 02 — PASS

- The approved stack and separation of presentation, application, domain, persistence, and infrastructure responsibilities are documented in `ARCHITECTURE.md` and D-013.
- Local SQLite persistence, loopback-only operation, OS-level device-encryption baseline, and local data ownership are documented in D-007, D-013, D-014, and the architecture.
- Domain requirements and physical relational schema are documented in `DATABASE_SCHEMA.md`; Decimal and local date/time rules are in D-020 and `DECIMAL_DATE_TIME_POLICY.md`.
- Backup/recovery, import/merge, identity, archive lifecycle, unbounded Concepts/Playbooks, supported OS targets, and portable distribution policies are documented and owner-approved in D-021 through D-030 and their normative specifications.
- Deployment direction is specified in `RELEASE_PACKAGING_PLAN.md`; the PyInstaller one-folder option is explicitly only a candidate, not an approved implementation choice.

**Open implementation/verification (not a failure of the written architecture approval criterion):**
- The chart library remains an engineering selection.
- Schema, migrations, backup/recovery, canonicalization, archive lifecycle, launchers, archives, and platform behavior have not been implemented/tested.
- No production app, database, API, migrations, packaging artifacts, or automated app test harness exists.

## Resolved Phase 03 entry-gate sequencing

The roadmap's written Phase 00–02 exit criteria are satisfied by the evidence above, but its current next-action list also says to complete spreadsheet-engine compatibility and independent calculation parity before beginning the application foundation.

These are different kinds of work and should not be conflated:

1. **Spreadsheet-engine compatibility** for the two source-workbook `_xlfn` formulas was tested before application implementation and passed in LibreOffice Calc 25.2.3.2. Microsoft Excel 365 was not available and remains untested.
2. **Production calculation parity** requires the production Decimal calculation engine and its test harness. Neither exists before Phase 03. Requiring production-engine parity before starting Phase 03 creates a circular dependency; the natural execution gate is the calculation-engine workstream (Phase 07), after the foundation exists.
3. **Feature implementation** for D-021, D-024, D-025, D-026 and **release/platform implementation** for D-028–D-030 belong to their respective implementation/release workstreams. Their approval is already documented; their implementation must not be represented as complete.

**Recommended gate clarification:** keep the two source-workbook spreadsheet-engine compatibility checks as a pre-Phase-03 prerequisite if the owner wants that check before implementation; move production-engine reference-vector execution to the Phase 07 calculation-engine acceptance gate. Do not silently change this sequencing policy without owner confirmation.

## Formal disposition

- Evidence result: **all three literal exit criteria PASS**.
- Formal roadmap phase statuses: **Phase 00 Complete; Phase 01 Complete; Phase 02 Complete** after the LibreOffice compatibility check passed and the owner confirmed the Phase 07 sequencing for production calculation parity.
- Phase 03: **unblocked and next in sequence**. Its implementation is not included in this audit/closure update.
- No application code, schema migrations, packaging code, or runtime artifacts were created.
- No software tests were run during this audit.
- No branch was merged, rebased, force-pushed, or rewritten. Only `sakai-rihito` is to be modified.


## 2026-11-25 addendum — pre-Phase-03 compatibility gate

- Tested source workbook Dashboard `M13` (`=_xlfn.MAXIFS(tl_net,tl_inc,1)`) and `J14` (`=_xlfn.MINIFS(tl_net,tl_inc,1)`) with LibreOffice Calc 25.2.3.2.
- Controlled fixture with eligible values -120, 250, -10 and excluded values 40, 999 returned MAXIFS = 250 and MINIFS = -120 using the exact `_xlfn` formula forms and named-range pattern.
- LibreOffice recalculated a temporary copy of the original workbook; both formulas remained present and no formula-error cells were found. Five sheets and 97 defined names remained.
- Source workbook was not modified. SHA-256: `986240746d8ae2f9e00ba07da037938f90f5f033d47fa71a9d79552bd83eeb5a`.
- Microsoft Excel 365 was unavailable and remains untested; this is not an Excel compatibility claim.
- Owner approved the sequencing: production reference-vector execution is a Phase 07 acceptance gate, after the production Decimal engine is implemented.
- **Formal disposition:** Phase 00 Complete; Phase 01 Complete; Phase 02 Complete. Phase 03 is now unblocked and is the next phase. No Phase 03 implementation is included in this audit update.
