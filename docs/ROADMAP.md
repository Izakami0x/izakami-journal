# Roadmap

**Rule:** A phase is complete only when its exit criteria are evidenced in `TEST_RESULTS.md` and the actual state is recorded in `PROGRESS.md`.

| Phase | Workstream | Status | Exit criteria |
|---|---|---|---|
| 00 | Repository and source audit | In progress | Repo contents, workbook structure, UI draft, and existing assets inventoried |
| 01 | Product specification and documentation | In progress | Workbook behavior mapped; AI context, scope, formulas, validation, decisions, and tests documented |
| 02 | Architecture and data design | Not started | Stack, persistence, domain boundaries, deployment, security, and schema approved |
| 03 | Application foundation | Not started | Reproducible local setup, app shell, lint/type checks, test runner, CI/build baseline |
| 04 | Settings | Not started | All workbook settings and lists configurable, persisted, validated, and tested |
| 05 | Playbooks and concepts | Not started | Concept roles, 16 slots, 10 playbook slots, editing, and performance outputs verified |
| 06 | Trade journal and validation | Not started | Workbook input fields, concept marking, status semantics, exclusions, warnings, and evidence links verified |
| 07 | Calculation engine | Not started | R-only and Currency P/L modes plus all derived metrics pass reference test vectors |
| 08 | Dashboard and analytics | Not started | All dashboard sections, filters, and intentional filter exceptions match workbook behavior |
| 09 | UI integration and refinement | Not started | Owner's UI draft implemented; responsive, accessible, and interaction-tested |
| 10 | Full verification | Not started | Unit, integration, end-to-end, regression, edge-case, and manual test suites pass |
| 11 | Production hardening | Not started | Security, persistence, recovery, performance, error handling, and deployment checks pass |
| 12 | Release | Not started | Production build, deployment/runbook, release notes, known limitations, and sign-off complete |

## Current next actions

- [x] Confirm repository access and permissions.
- [x] Verify repository baseline (empty repository; default branch `main`).
- [x] Inspect source workbook sheet structure and key domain definitions.
- [x] Create initial source-of-truth documentation and design asset folders.
- [x] Transcribe first-pass Trade Log and Playbooks formula behavior.
- [ ] Obtain and inspect the owner's existing UI draft.
- [ ] Complete Dashboard formula/filter mapping and validation-list/conditional-formatting audit.
- [ ] Resolve architecture decisions with evidence from UI draft and product requirements.
- [ ] Implement in phase order; update this roadmap and progress log after every meaningful step.

## Gate policy

Do not start a later phase while a dependency in an earlier phase is unresolved. Parallel work is acceptable only when it does not force assumptions about unresolved architecture or product semantics.
