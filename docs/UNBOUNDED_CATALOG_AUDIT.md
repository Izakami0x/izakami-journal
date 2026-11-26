# Unbounded Concept and Playbook Catalog Audit — D-025

**Reviewed branch:** `sakai-rihito`  
**Reviewed source HEAD:** `f3d930391d16f28359734a683b9edb88c6edd4f4`  
**Review date:** 2026-11-26  
**Scope:** Current catalog implementation and the boundary between Phase 05 and dependent phases. This is a source review, not a test run or a claim that D-025 is fully complete.

## 1. Governing rule

The 16 Concepts (C01–C16) and Playbook IDs PB01–PB10 describe workbook baseline identities/slots, not application collection limits. PB02–PB10 are blank workbook placeholders and are not seeded records. New Concepts and Playbooks use immutable server-generated UUIDs. There is no approved product-level maximum. Operational safeguards such as file size, request size, and rendering performance must not be presented as entity-count caps.

Authority: D-025, `docs/AI_CONTEXT.md`, `docs/WORKBOOK_DASHBOARD_AUDIT.md`, and the source workbook mapping.

## 2. Current implementation findings

| Surface | Source evidence | Audit result |
|---|---|---|
| Concept creation | `backend/app/catalog.py`: `create_concept` uses `uuid4()`; `ConceptCreate` has no collection-count field or cap | No count cap found; UUID creation implemented |
| Playbook creation | `create_playbook` uses `uuid4()`; selected Concept IDs are validated against persisted records | No count cap found; UUID creation implemented |
| Identity on edit | Update functions load the existing entity by path ID and update editable fields only; request models forbid extra fields | API does not expose an ID-replacement field |
| Reordering | `EntityOrderInput` rejects duplicate IDs; reorder functions require the complete current ID set | Complete collection ordering; no 16/10 cap |
| Playbook–Concept persistence | `_write_playbook_selections` reads the Concept collection and writes selected state for each Concept | Dynamic relationship handling; no fixed 16-item slice |
| Catalog UI rendering | `frontend/src/PlaybooksPage.tsx` maps the full Concept and Playbook arrays; search filters without slicing to workbook slot counts | No visible 16/10 truncation in the current catalog page |
| Concept search | Existing frontend regression renders 150 custom Concepts and searches the collection | Covered by frontend regression |
| Playbook selector | Regression renders 16 baseline Concepts plus 150 custom Concepts and selects custom Concept 150 | Owner-run Windows 10 pass on `a8db0c4d5dd06d42be867b42dfce0b01ce9511de` |
| Large backend catalogs | Existing backend regressions read/reorder 166 Concepts and 151 Playbooks | Recorded in roadmap; diagnostic read benchmark covers up to 500 Concepts / 250 Playbooks |
| Playbook library above 10 | Frontend regression renders and searches a 151-Playbook library, including Playbook 150 | Owner-run targeted local test passed: 1 passed, 14 intentionally skipped; exact tested HEAD and runtime/platform versions were not supplied |
| Trade selection | `GET /api/trade-options` returns active catalog choices; historical resolver preserves archived references | API foundation exists; Trade CRUD and Trade UI are not implemented |
| Analytics / Dashboard | No production calculation engine or Dashboard/analytics UI exists in the current application source | Cannot verify dynamic Concept contribution or Playbook performance yet; retain as downstream work |
| Import/export and merge | Requirements are specified, but no import/export implementation exists in the current application source | Cannot verify dynamic round-trip behavior; do not claim complete end-to-end D-025 |

## 3. Phase ownership and sequencing

- **Phase 05 — Concepts and Playbooks:** finish and verify the catalog itself: unbounded persistence, UUID identity, editable roles/fields, archive lifecycle, active-versus-historical reference APIs, complete catalog rendering/search/selection/reordering, and regression coverage above the workbook baseline. The 151-Playbook frontend regression added after the reviewed source HEAD has now passed in an owner-run targeted local test.
- **Phase 06 — Trade journal:** implement Trade CRUD and UI, including active-only new-Trade selection of any configured Playbook/Concept and historical resolution of archived references. Do not start Trade CRUD before Phase 05 exit criteria are met.
- **Phase 07 — Calculation engine:** calculate and verify Concept contribution and Playbook performance using all configured entities and workbook-derived reference vectors.
- **Phase 08 — Dashboard and analytics:** render dynamic outputs and filters for all configured Playbooks/Concepts; do not reproduce the workbook's ten/16-row display ceilings.
- **Import/export and Merge:** implement according to D-021, D-022, D-024, D-025 and the canonicalization/recovery specifications. Preserve arbitrary valid UUID-identified Concepts/Playbooks and their relationships through export, restore, and merge. This audit does not assign implementation to an earlier phase or imply that the feature exists.

## 4. Current gaps and next action

1. The 151-Playbook frontend regression is complete: owner-reported targeted local result is 1 passed, 14 intentionally skipped. The supplied output omitted the exact tested HEAD and runtime/platform versions; these are explicitly left unknown in `TEST_RESULTS.md`.
2. The catalog-side unbounded Concept/Playbook coverage gap identified by this audit is closed at the targeted regression level. A formal Phase 05 exit audit should now reconcile all phase-local criteria and evidence before any Phase 06 work begins.
3. Keep the broad D-025 end-to-end requirement open until its dependent Trade, calculation, Dashboard, and import/export surfaces are implemented and verified in their owning workstreams.
4. Catalog archive/restore controls and catalog archived-state labels are implemented; archived indicators in historical Trade views remain Phase 06 work.

## 5. Verification boundary

This review inspected source and documentation at the stated branch HEAD. It did not execute tests, run the application, inspect a live database, or verify hosted CI. GitHub Actions remains paused by owner direction. The only new test added as a result of this audit is pending owner-run execution.


## 6. Follow-up verification — 2026-11-26

The owner ran the added frontend regression `searches a Playbook library larger than the workbook baseline without truncating results` from the frontend package. Result: **1 passed, 14 intentionally skipped**; target test duration 323 ms and total command duration 2.72 s. The regression exercises a 151-Playbook library, verifies Playbook 151 is rendered, confirms the count is 151, and checks that searching for Playbook 150 filters unrelated Playbook 149.

The supplied output did not include the exact local HEAD SHA or runtime/platform versions. Do not infer those details. This is targeted owner-run local automated evidence, not a full frontend-suite result or CI. No production code changed and GitHub Actions was not triggered.

This closes the specific Playbook-library-above-ten regression gap. It does not close broad D-025: Trade workflows, calculation outputs, Dashboard/analytics rendering, and import/export/Merge remain assigned to their later phases or dedicated workstream. The formal Phase 05 exit audit subsequently passed; Phase 05 is closed and Phase 06 is eligible to begin under the roadmap gate policy.


## 7. Formal Phase 05 exit decision — 2026-11-26

The owner-approved 151-Playbook render/search regression has passed (1 passed, 14 intentionally skipped). Together with the existing 166-Concept selector, backend 166/151 read/reorder coverage, active-only options and historical resolver tests, archive lifecycle evidence, read benchmark, and scoped UI/keyboard review, this closes the remaining Phase 05 catalog/reference-foundation gates.

**Phase 05 decision: PASS — complete.** See `docs/PHASE_05_EXIT_AUDIT.md` for the requirement-by-requirement evidence matrix and limitations. The broad D-025 end-to-end requirement remains open across Phase 06 Trade workflows, Phase 07 calculations, Phase 08 Dashboard/analytics, and the dedicated recovery/portability workstream. No downstream implementation is implied by this catalog audit.
