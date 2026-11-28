# Phase 09 Implementation Plan

**Status:** Edge Ledger is the sole UI authority. The shared application shell is authored on `phase-09-v2`. The owner-approved Dashboard/Reports content-placement audit is documented; implementation remains gated on the shell test rerun and explicit visual acceptance. The latest owner transcript reports TypeScript typecheck and production build success on the pre-correction checkout; lint is unconfirmed.  
**Recorded:** 2026-11-28  
**Development branch:** `phase-09-v2` only  
**Visual comparison target:** Edge Ledger reference screenshots at 1440 × 900 in light and dark themes, plus a narrow viewport.  
**Normative UI source:** `design/edge-ledger/` and `docs/EDGE_LEDGER_UI_REFERENCE.md`.

## 1. Objective and authority

Implement the Edge Ledger composition across Dashboard, Journal, Reports, Playbooks, and Settings in staged, owner-reviewed slices.

The owner explicitly designated `design/edge-ledger/` as the strict and sole UI reference for the entire project. It supersedes `design/WebUI/` and earlier screenshot-derived layout directions. Read the complete UI reference document, prototype source comments, CSS visual specification/tokens, and reference README before UI work. Match the reference screenshots first, then adapt to the repository's existing React 19 + TypeScript + Vite frontend, CSS conventions, FastAPI API layer, accessibility requirements, and approved architecture.

The source workbook and documented authority hierarchy remain authoritative for product behavior. Edge Ledger governs presentation only: composition, hierarchy, labels, placement, visual tokens, and interaction patterns. The frontend presents API results; it must not recreate financial analytics or infer missing data. Do not copy demo records, mock calculations, in-memory persistence, or prototype-only capabilities. Do not add dependencies without owner approval.

## 2. Non-negotiable repository rules

- Work only on `phase-09-v2`.
- Preserve `phase-09`, `main`, and every other branch unchanged.
- Never merge, rebase, force-push, rewrite history, or perform branch integration without new explicit owner instruction.
- Read the current `README.md` and `docs/AI_CONTEXT.md` before planning, coding, reviewing, or changing documentation. Also read current `PROGRESS.md`, `ROADMAP.md`, and `DECISIONS.md` at the start of a work session.
- Inspect the current repository state before assuming a local checkout or prior work is synchronized.
- GitHub Actions is paused. Do not trigger CI or modify workflow files without explicit authorization.
- Do not proceed to the next screen/slice until the current slice has passed its owner-run verification and received explicit visual acceptance.
- Never claim local tests passed without owner-supplied output. Keep local results, CI results, visual acceptance, and not-run checks distinct.

## 3. Implementation sequence and screen boundaries

Follow the screen-specific requirements and exact screenshot targets in `docs/EDGE_LEDGER_UI_REFERENCE.md`.

| Order | Slice | Required boundary |
|---|---|---|
| 1 | Shared application shell | Persistent 200px navigation rail, compact 1320px workspace frame, page-heading row/theme control, Edge Ledger light/dark tokens, responsive bottom navigation below 900px. Preserve five navigation areas, active state, skip link, focus management, and existing page components. |
| 2 | Dashboard | Implement the Edge Ledger heading/filter/sample context/alerts/KPI hierarchy and then the remaining analytical sections in reference order. Use only supported API values and preserve workbook population/filter semantics. Document missing API support rather than fabricating verdicts, recent trades, or cumulative-R values. |
| 3 | Journal | Match the reference Trade View, contextual selected-trade side peek/drawer, centered add/edit workflow, and evidence presentation using existing production fields and APIs. Preserve drafts, validation, diagnostics, archived-reference behavior, and persistence. |
| 4 | Reports | Match the reference's page composition only where supported production report surfaces exist. Do not invent report calculations, exports, or duplicate Dashboard logic. |
| 5 | Playbooks | Match the reference's selected-Playbook information hierarchy and library presentation while retaining the production Concept/Playbook management workflows, archive semantics, accessible tabs, and dynamic catalog behavior. |
| 6 | Settings | Match the reference's compact settings composition while retaining every required production setting, validation rule, persistence behavior, and accessible control. |

Each slice must remain presentation-focused unless an independently justified API/domain change is approved and documented. No UI reference authorizes changing workbook formulas, API populations, persisted schema, validation, or product scope.

## 3A. Dashboard and Reports content placement

The owner clarified that Phase 09 must follow Edge Ledger's placement of information, not invent a new Dashboard/Reports split. The current production Dashboard content has been inventoried and mapped in [Phase 09 Content Placement Audit](PHASE_09_CONTENT_PLACEMENT_AUDIT.md). That audit is the implementation checklist for the Dashboard and Reports slices.

The mapping keeps Edge Ledger's Dashboard overview, five-KPI hierarchy, activity row, Playbook analysis, compact breakdown tabs, and target-test placement. Detailed performance statistics move to Reports Overview; session/weekday and entry-hour analysis move to Reports Market behaviour; adherence bands and drawdown/risk diagnostics move to Reports Risk; grouped dimension comparisons move to Reports Compare. Existing workbook-backed information must remain accessible. The entry-hour view is an explicit production extension because the reference's Market behaviour tab shows only session and weekday.

The audit also records API gaps. Do not derive or fabricate an overall verdict, total Net R, cumulative-R chart, all-range daily-R chart, or filtered recent-trade feed. Do not relabel currency equity as cumulative R. Any needed API additions require separate backend scope and contracts.

This mapping is documentation/design work only. The shared-shell acceptance gate in section 4 remains mandatory; no Dashboard or Reports UI work may begin before the owner completes the correction rerun and explicitly accepts the shell.

## 4. Shared shell — implementation and verification status

Authored on `phase-09-v2`:
- `frontend/src/App.tsx`: removed the old topbar, moved the existing theme toggle into the compact page-heading row, and preserved the five navigation areas, active state, page focus management, skip link, local-workspace indicator, and existing page components.
- `frontend/src/styles.css`: added Edge Ledger light/dark semantic tokens, a 200px neutral desktop navigation rail, active indigo-tint navigation state, 1320px workspace width, compact desktop frame, and responsive bottom navigation below 900px with safe-area padding.
- `frontend/src/App.test.tsx`: added shell structure, removed-topbar, compact-heading, and theme-toggle state regressions.

The slice does not redesign Dashboard or page-specific content and does not change backend/API/domain/database/workbook/dependencies/workflows.

### Owner-run Windows 10 verification and correction

The owner supplied a run showing:
- Focused `PlaybooksPage.test.tsx`: 14 passed / 1 failed.
- Full frontend suite: 44 passed / 1 failed (45 total).
- The sole failure was a stale assertion in the Playbooks contrast test expecting legacy `.nav-code` width 19px and `.panel-foot` padding 15px. The current Edge Ledger shell uses 17px and 14px. The contrast-ratio checks themselves were no longer failing.
- `npm run typecheck`: completed successfully.
- `npm run build`: succeeded.
- `npm run lint`: included in the command list, but no result appeared in the supplied output; status remains unconfirmed.

A test-only correction is authored: remove unrelated fixed layout-string assertions and calculate light sidebar contrast using the actual Edge Ledger `--brand-subtle` and `--brand-sidebar` tokens. Existing WCAG thresholds remain unchanged. The correction has not yet been rerun by the owner.

### Acceptance gate — shared shell

- [x] Shared shell implementation authored.
- [x] Light/dark contrast tokens corrected without weakening the contrast thresholds.
- [x] Stale legacy layout assertions removed from the contrast regression.
- [ ] Owner reruns focused Playbooks test and full frontend suite against the test correction.
- [ ] Owner confirms frontend lint.
- [x] Owner-reported typecheck and production build succeeded on the pre-correction checkout.
- [ ] Owner visually reviews light and dark themes at 1440 × 900 and a narrow viewport.
- [ ] Owner explicitly accepts the shared shell.

Do not begin Dashboard-specific composition until this gate is complete. The automated results are local owner-run evidence, not CI. No browser visual review or final accessibility acceptance is implied by Vitest/typecheck/build results.

## 5. Documentation and handoff requirements

For every meaningful slice:
1. Update the relevant UI specification/implementation notes.
2. Update `ROADMAP.md` with the actual status and next gate.
3. Append a dated, evidence-based entry to `PROGRESS.md`.
4. Update `TEST_RESULTS.md` only with executed checks and exact outcomes; record missing output as unconfirmed.
5. Update `CHANGELOG.md` when user-visible behavior changes.
6. Record material owner decisions in `DECISIONS.md`.
7. Fetch back every changed file and verify the final content on `phase-09-v2`.

Do not treat an authored implementation, a passing unit test, a successful typecheck/build, or a prior screen's visual acceptance as evidence that a different screen is accepted.
