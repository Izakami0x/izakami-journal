# Test Strategy

## 1. Principle

The workbook is the reference oracle for expected behavior. Tests must verify behavior, not merely component rendering or code execution. No feature may be marked complete without recorded test evidence.

## 2. Test layers

### Domain/unit tests
- Long and Short R calculations.
- R-only and Currency P/L modes.
- Fees/slippage treatment.
- Zero/blank/invalid values.
- Outcomes, win rate, PF, expectancy, payoff ratio.
- MAE/MFE, capture, target tests.
- Concept roles and adherence.
- Plan-followed/veto/mistake behavior.
- Streaks, daily/weekly aggregation, sessions.
- Equity, peak, drawdown, recovery factor, t-stat.
- Every validation exclusion and warning.

### Integration tests
- Settings persistence and effect on calculations.
- Playbook/concept configuration and adherence calculations.
- Trade creation/editing and derived metrics.
- Dashboard filters and intentional filter exceptions.
- Evidence links and notes persistence.
- Data reload and ordering stability.

### End-to-end tests
- Configure Settings → define a playbook → log Taken and Missed setups → inspect Dashboard.
- Edit settings and verify dependent metrics recalculate.
- Correct an invalid record and verify it enters the eligible sample.
- Verify filters and comparison tables independently.
- Test empty, small-sample, and large-sample states.

### Regression tests
- Every clarified workbook ambiguity becomes a regression test.
- Every bug fix adds a reproducing test.
- Calculation outputs must be compared against independent reference values, not duplicated implementation logic.

## 3. Reference fixtures

Create small, hand-verifiable datasets covering:
- Long win, Long loss, Long breakeven.
- Short win, Short loss, Short breakeven.
- Fees that turn gross profit into net loss.
- R-only sizing with changed assumed risk.
- Currency P/L with known multiplier and size.
- Unknown symbol fallback multiplier.
- Taken vs Missed setup inclusion.
- Required / Any-of / Tag / Veto combinations.
- Invalid stop side and missing required fields.
- MAE/MFE warnings.
- Missing time and phase.
- Consecutive wins/losses and breakeven resets.
- Multiple dates and weeks, including daily win rate by aggregated daily net P/L.
- Dashboard filter exceptions and filtered MAXIFS/MINIFS-equivalent largest-win/loss calculations.
- Session classification at each configured local-hour boundary.
- Recovery factor using the positive maximum-drawdown magnitude.
- Zero gross loss, zero trades, and zero drawdown edge cases.

## 4. UI and accessibility checks

- Keyboard navigation and visible focus.
- Labels and accessible names for controls.
- Form errors associated with fields.
- Responsive behavior at narrow and wide viewports.
- No unintended horizontal overflow in core workflows.
- Clear distinction between editable and calculated values.
- Empty, loading, error, and warning states.
- UI draft fidelity after design approval.

## 5. Production verification

- Reproducible clean install/build.
- Lint, formatting, static/type checks (depending on approved stack).
- Automated test suite.
- Persistence and recovery tests.
- Security review appropriate to selected deployment.
- Performance checks on realistic journal sizes.
- Production build smoke test.
- Deployment/runbook verification.

## 6. Evidence recording

For each run, `TEST_RESULTS.md` must record:
- Date and environment.
- Commit SHA.
- Command or manual scenario.
- Expected result.
- Actual result.
- Pass/fail/blocked.
- Relevant logs or artifact links.
- Known limitations.

A test not run is **Not Run**, not Passed.


## 7. Calculation reference source

Use [CALCULATION_REFERENCE_VECTORS.md](CALCULATION_REFERENCE_VECTORS.md) as the independent expected-value source for the first domain-engine test suite. Keep expected values literal and hand-derived; do not compute expected values by calling production calculation functions. Preserve each vector ID in test names and regression reports. The vectors are specifications only until executed against the implemented engine.


## 8. Decimal and date/time policy test gate

Use [DECIMAL_DATE_TIME_POLICY.md](DECIMAL_DATE_TIME_POLICY.md) as the approved D-020 specification. Add its boundary cases to Python API/domain tests and import/export round-trip tests: exact extra-precision retention, display-only ROUND_HALF_UP, zero/negative fee boundary, Currency/R-only size boundary, strict date boundary and date-with-time rejection, entry-time boundaries, session-hour boundaries, and date/time round-trip without shifting. These tests are required before policy compliance can be claimed.


## 9. Equity and drawdown display regression gate

Preserve the source workbook's separate display formats without rounding internal Decimal values: Trade Log equity/peak/monetary drawdown and Dashboard monetary equity/drawdown values display to 2 decimals; Trade Log and Dashboard drawdown percentages display to 1 decimal. The equity chart feed/axis displays whole numbers, and the drawdown chart axis displays whole percentages (the drawdown feed itself displays 1 decimal). Tests must prove display formatting does not mutate stored values or alter subsequent calculations. See `DECIMAL_DATE_TIME_POLICY.md` and `WORKBOOK_DASHBOARD_AUDIT.md`.


## 10. Approved import/merge canonicalization regression gate (D-021)

Use `IMPORT_EXPORT_CANONICALIZATION.md` as the normative specification for trade-record Merge equality and duplicate handling. Required coverage includes:

- Same UUID with canonically equivalent persisted trade content is skipped; changing any included user-authored field (including notes, evidence URL, or concept selection) creates a conflict.
- Derived metrics, validation output, cached values, UI state, and transport metadata do not affect trade-content equality.
- Decimal numeric equality ignores insignificant trailing zeros/exponent representation without rounding or binary-float conversion; distinct numeric values remain distinct.
- Strict date-only values and separate local minute-resolution entry times compare without timezone conversion.
- Optional null/omitted/empty equivalence applies only where schema-declared; required missing values reject the import. NFC and LF normalization apply, while non-empty text is not trimmed or case-folded.
- Blank status equals `Taken`; `Missed` remains distinct. Concept order is ignored but stable concept identity matters; evidence slots remain distinct.
- Equivalent repeated UUIDs inside one import collapse to one staged record and are reported; conflicting repeated UUIDs reject the entire import before destination writes.
- New records append in imported relative order; existing destination records retain their local positions; destination-only records remain.
- Same-UUID local/import conflicts show field-level differences and require explicit owner choice. Any unresolved conflict or cancellation leaves the destination unchanged; verify transaction rollback/no partial writes.
- Different UUIDs remain separate even when all trade fields match.
- Import API, database, and export round trips preserve canonical Decimal values, date-only trade dates, local entry times, evidence, and stable references.

These tests are required before Merge or import canonicalization can be marked complete. The approved decision does not mean the behavior has been implemented or verified.


## 11. Approved configuration Merge regression gate (D-022)

Use `IMPORT_EXPORT_CONFIGURATION_MERGE.md` as the normative configuration reconciliation specification. These tests are required before configuration Merge can be marked complete. The schema details are resolved by D-025. Required coverage includes:
- Identical Settings fields do not conflict; differing fields require explicit owner choice; absent imported fields do not delete destination values.
- Concepts/playbooks match by immutable IDs; baseline IDs are preserved and additional UUID-identified entities are accepted without a product-level count cap. Duplicate/malformed IDs and unsupported role values reject before writes. Assigned concept-role changes are editable field conflicts; role vocabulary/semantics cannot be redefined.
- Imported trades must resolve all playbook and concept references against the staged post-merge configuration; never silently remap.
- Instrument multipliers compare as Decimal values by normalized symbol; differing same-symbol values require explicit resolution.
- Simple editable string lists union without duplicates, preserve destination order, append new imported values in import order, and do not propagate deletion.
- Unspecified structured lists are blocked until their merge semantics are documented.
- Preview counts reflect the exact staged changes; cancellation, unresolved conflicts, validation errors, and write failures leave the destination unchanged.
- All selected trade and configuration changes commit atomically.
- Full restore remains a distinct replacement workflow requiring preview, explicit confirmation, and a verified safety backup.

D-022/D-025 are approved, but do not claim implementation compliance until these tests have been implemented and executed.


## 12. Unencrypted backup integrity tests (D-023)

- Export and import require no password and never prompt for one.
- Exported `.izj` payload is unencrypted; tests must not imply confidentiality.
- Valid checksum and supported schema allow the file to proceed to full structural and semantic validation.
- Modified/truncated payload with stale checksum is rejected before any database writes.
- A checksum that has been recomputed over modified content does not establish authenticity; semantic validation and explicit preview still apply.
- Malformed, oversized, unsupported-newer-schema, and internally inconsistent files are rejected before writes.
- User-facing export/import surfaces clearly state that backup contents are readable by anyone who obtains the file.
- Failed validation leaves the destination database unchanged.


## 13. Approved backup container and restore recovery test gate (D-024)

Use `BACKUP_CONTAINER_AND_RECOVERY.md` as the normative D-024 container and recovery specification. Required coverage:
- Canonical JSON determinism, UTF-8/BOM behavior, duplicate-key rejection, finite-value enforcement, Decimal-string round trips, and checksum scope.
- Checksum mismatch for payload and metadata edits; missing/malformed checksum; truncated/empty files; invalid UTF-8/JSON; unsupported format/schema; count mismatch.
- Verify a recomputed checksum does not bypass schema/semantic validation and is not treated as authenticity.
- Atomic export failure injection at temporary write, flush/sync, rename, and read-back verification.
- Import size/depth/collection limits and rejection before database writes.
- Supported older-schema staging migration and unsupported newer-schema rejection.
- SQLite online-backup consistency, integrity_check, foreign_key_check, schema/version, and count verification.
- Full Restore aborts if safety-copy creation or verification fails.
- Fault injection and forced process termination before/during/after transaction commit: resulting database is exactly the complete old or complete new state, never a partial mixture.
- Startup recovery preserves unreadable database/sidecar files and never silently creates an empty journal.
- Retention never removes manual exports, unverified safety copies as if valid, or the only safety copy for an active restore.
- Merge remains all-or-nothing under D-016/D-021/D-022.

D-024 is approved, but do not claim implementation compliance until the tests are built and executed and their results are recorded.


## 14. Unbounded Concepts and Playbooks regression gate (D-025)

- Create, edit, persist, reload, export, import, and merge more than 16 concepts and more than 10 playbooks; no fixed product-level maximum is enforced.
- New entities receive unique immutable UUIDs; baseline C01–C16/PB01–PB10 IDs remain stable where present.
- Rename concepts and change assigned roles without changing identity; unsupported role values and attempts to redefine role semantics are rejected.
- New concepts are selectable in trades and playbooks; new playbooks are selectable in trades; dangling references reject the entire staged import.
- Concept contribution analytics and playbook performance outputs include all configured entities, not only the workbook's original 16/10.
- Merge accepts new entities, preserves destination-only entities, detects same-ID conflicts field by field, and remains all-or-nothing.
- Exercise large collections for rendering, search, selection, query performance, export size, and backup validation. Any operational safeguards must not be represented as a user-facing entity-count cap.
- Assert Playbook catalog relationship reads use a bounded number of SQL SELECT statements as the Playbook collection grows; functional collection-size tests alone are not performance evidence.


## 15. Physical SQLite schema regression gate

- Build a new database from Alembic migrations and verify the complete schema, foreign keys, indexes, singleton Settings profile, four stable Session IDs, and workbook default configuration.
- Apply every migration to a realistic populated database fixture; verify no trade values, UUIDs, concept/playbook references, evidence links, or sequence order are lost or silently rewritten.
- Verify all financial fields and editable financial settings round-trip as canonical Decimal strings without binary floating-point conversion or precision loss.
- Create more than 16 Concepts and more than 10 Playbooks; verify there is no schema or API count cap, and verify all dynamic references resolve.
- Verify C01–C16 and PB01–PB10 baseline identities are preserved; newly created entities receive unique immutable UUIDs.
- Verify Phase values are exactly Backtest / Forward test and Status values Taken / Missed, with blank status normalized to Taken.
- Verify trade sequence is unique and stable; Merge appends new trades in imported order without changing existing destination order.
- Verify foreign-key enforcement is enabled on every connection and that malformed/dangling references reject the complete staged import before writes.
- Verify the app starts with no trade records and does not import workbook sample/partial rows.
- Archive lifecycle (D-026): archiving preserves entity IDs, trade-presence records, Playbook–Concept relationships, and historical analytics; it must not cascade-delete or rewrite references. Archived Concepts are excluded from new Trade and Playbook selections by default; archived Playbooks are excluded from new Trade Playbook selections. Historical views retain the references and show an archived indicator. Archived Concepts continue to affect historical Playbook adherence until the relationship is explicitly edited. No permanent-delete operation is exposed. Test archive persistence/reload, selection filtering, historical display, analytics continuity, and foreign-key integrity.


## 16. Cross-platform verification gate (D-028)

Treat operating-system support as three separate verification targets:

- **Arch Linux (primary):** verify clean setup, Python/FastAPI runtime, frontend production assets, loopback-only binding, user-private data directory, SQLite persistence/migrations, launch/runbook, `.izj` export/import, and pre-restore recovery behavior.
- **Windows 11:** verify the same workflows on a clean supported Windows 11 environment, including path handling, file permissions, process startup/shutdown, browser launch, and backup/restore.
- **Windows 10 compatibility:** verify the same core workflows where practical and record exact Windows 10 edition/build and any limitations. User-facing documentation must state that Windows 10 reached end of support on 2025-10-14 and compatibility is not a security endorsement.

Record each environment, OS version/build, Python/runtime versions, commit SHA, commands/scenarios, actual outcomes, and limitations independently in `TEST_RESULTS.md`. A pass on one OS does not imply a pass on another. Until each environment is actually tested, its status is Not Run/Not Verified. Per D-030, the selected archive formats are `.tar.gz` for Arch Linux and `.zip` for Windows 11/10. Archive extraction, bundled-runtime independence, launcher lifecycle, loopback-only binding, data-directory isolation, migration safety, and manual update behavior remain untested until implementation. Follow the platform matrix in `RELEASE_PACKAGING_PLAN.md`; record each OS independently in `TEST_RESULTS.md`.



## 17. Keyboard-only catalog browser acceptance

- Exercise Concept and Playbook workflows in Chromium using keyboard events only; do not use mouse clicks or programmatic locator focus/fill in the keyboard-only test.
- Cover navigation to the catalog, tab switching, Concept creation, search, edit/cancel focus restoration, archive/restore, reorder, Playbook edit, Concept checkbox toggle, and Playbook archive/restore.
- Assert focus enters the editor on Edit and returns to the originating Edit action on Cancel.
- Reverse test-only reorder operations so the seeded baseline order is restored after the walkthrough.
- Treat this automated browser test as targeted keyboard workflow evidence only. Keep manual keyboard review, assistive-technology/screen-reader review, and rendered responsive visual review as separate acceptance activities.



## 18. Rendered catalog review screenshots

- Capture twelve Chromium PNGs for Concept Library and Playbook Library at 1440×1000 and 390×844 in both light and dark themes.
- Desktop: full-page screenshot for each library/theme pair (four images).
- Narrow: viewport screenshot of the editor/top state and a second viewport screenshot after scrolling the main workspace to the library (eight images).
- Assert the baseline Concept count is 16 and run screenshot capture before E2E scenarios that create test-only catalog records.
- Upload the PNGs as a seven-day CI artifact, including when the browser test job later fails (use an always-run upload step).
- Inspect actual rendered screenshots; passing screenshot generation is not itself a visual-quality assertion. Review text clipping, horizontal overflow, control density, responsive stacking, theme contrast, navigation discoverability, and fixed navigation overlap.
- At widths up to 760px, use a fixed bottom navigation with all five labels visible. Constrain the main workspace to a scrollable viewport ending above the 68px bar; do not allow content to render behind the bar. Desktop retains the persistent left sidebar.
- Scope screenshot locators to the active visible tab panel because hidden tab panels remain mounted.
- Keep screen-reader testing and manual keyboard review separate from screenshot capture.


## 19. Catalog accessible-name and description regression gate

- Assert that every Concept editor field and Concept search control has its intended accessible name.
- Assert that every Playbook editor field and Playbook search control has its intended accessible name.
- Assert that the Concept selection fieldset is exposed with its legend as the group name.
- Assert that the Concept Role select references the role explanation using aria-describedby.
- Preserve the named tablist, tab aria-selected state, roving tab stops, tab-to-panel aria-controls relationships, and native hiding of the inactive tabpanel.
- Preserve status semantics for loading/success feedback and alert semantics for failures.
- Keep automated DOM assertions separate from manual assistive-technology validation.


### Optional NVDA spot check (non-gating)

NVDA testing may be used as an additional diagnostic when a specific control or interaction raises a question. It is not required for Phase 05 completion or routine release verification for this owner-operated personal application. Do not claim a screen-reader pass unless the test was actually performed and its environment/results recorded.

Keep the low-cost fundamentals above as required engineering practice: semantic controls, explicit labels and descriptions, keyboard-operable interactions, visible focus, and understandable status/error feedback. Automated accessible-name and relationship regressions remain part of the frontend test suite.

## 20. Trade persistence and dynamic reference regression gate

Before Trade APIs/UI are treated as implemented, test the `0003_trade_records` schema and its future reference behavior:

- A fresh migrated database contains the Trade, Trade–Concept presence, and evidence-link tables, but still contains zero Trade rows.
- Trade IDs are immutable UUIDs and `sequence` is unique, positive, and independent of UUID/timestamps.
- Trade → Playbook and Trade → Concept references use stable IDs, never names or display order.
- Archived Playbooks/Concepts remain resolvable for existing Trade history; archive state must not cascade-delete or rewrite references.
- New Trade selection lists include active Playbooks/Concepts only; historical reads resolve archived entities and expose their archived state.
- Foreign keys reject unknown references and prevent deleting referenced Playbooks/Concepts or silently orphaning Trade history.
- Concept presence remains dynamic: adding a Concept does not require a Trade table migration; sparse rows represent only checked/present Concepts.
- Evidence links are limited to the five workbook slots: `WEEKLY_DAILY`, `H4_H1`, `M15`, `ENTRY`, and `EXIT`.
- Existing Trade sequence/order remains stable when records are later edited or imported; calculation order follows sequence.

The schema foundation alone does not satisfy these API/UI behavior checks. Keep them pending until the corresponding implementation and tests exist.

## 21. Owner-workflow acceptance focus

Prioritize tests that protect the journal's intended use rather than broad compliance exercises:

- Record a trade with the workbook-defined inputs and without unnecessary interaction steps.
- Resolve selected Concepts and Playbooks against stable identities; active entities are selectable for new records while archived entities remain visible in historical records.
- Preserve the Trade → Concept → Playbook relationship when entities are renamed, reordered, archived, or restored.
- Verify calculations against the independent reference vectors once the production Decimal engine exists; never infer calculation correctness from UI behavior.
- Retrieve and review historical records without silently changing their references or order.
- Reject invalid/dangling references and recover from failed writes/imports without partial or corrupt data.
- Validate the actual Windows 10 workflow first; treat Windows 11 and Arch Linux as secondary targets under the existing platform matrix.

These checks must remain grounded in the workbook, approved decisions, and the phase-specific roadmap. Do not implement hypothetical convenience features merely because they are common in other trading journals.


## 20. Trade selection and historical-reference regression gate

- `GET /api/trade-options` returns only active Concepts and Playbooks; archived entities never appear as choices for a new Trade.
- `POST /api/trade-references/resolve` resolves a known Playbook ID and known Concept IDs even when any referenced entity is archived.
- Resolved historical references include current names, Concept roles, display order, and explicit `is_archived` state.
- Rename and reorder Concepts/Playbooks without changing their IDs; resolution must return the updated labels/order against the same IDs.
- Archive and restore referenced entities without deleting or rewriting the IDs used by historical Trade records.
- Reject unknown Playbook IDs, unknown Concept IDs, and duplicate Concept IDs.
- Keep this resolver separate from Trade creation: future Trade write operations must enforce active-only selection. Do not use the historical resolver as a bypass for archived-entity creation.
- The resolver currently accepts explicit IDs and does not read a Trade record. Once Trade read APIs exist, they must obtain the stored references from persistence and call the same stable-ID resolution behavior.


## 20. Repository-managed manual test scripts

Every repeatable manual-test area must have a runnable, version-controlled script under `scripts/manual/`; chat instructions alone are not the durable test artifact. Prefer Windows PowerShell-compatible `.ps1` scripts for owner-run checks because Windows 10 is the primary target.

Each script should:
- State prerequisites, target service/URL, and whether it is read-only or mutates persistent data.
- Assert meaningful expected behavior, including response content where applicable, not only process/HTTP success.
- Report each case as PASS or FAIL, summarize totals, and return a non-zero process exit code if any assertion fails.
- Avoid destructive actions against the owner's baseline data. Use isolated test data and explicit cleanup/restoration for any mutating test.
- Be added or updated as each repeatable manual test area is introduced.
- Be documented with exact invocation instructions; actual runs must be recorded in `TEST_RESULTS.md` with date, environment, commit SHA, expected and actual outcomes, and limitations.

Manual scripts are not automatically part of CI and their existence is not evidence of execution. A script's cases remain Not Run until the owner or an authorized test runner executes them. Keep automated CI results and owner-run manual results distinct.

### Trade reference archive lifecycle manual script

`scripts/manual/test_trade_reference_archive_lifecycle.ps1` is a mutating API test, but it must not target the owner's live journal. It launches a separate FastAPI process with a fresh temporary `IZAKAMI_JOURNAL_DATA_DIR`, validates the seeded C01/PB01 relationship, archive filtering and historical resolution for Concept and Playbook references, restores both entities, verifies the isolated baseline, stops the child process, and deletes the temporary directory. It requires the project Python dependencies and a `python` command. The script's existence is not execution evidence; record the owner's actual run and output in `TEST_RESULTS.md`.


## Trade reference acceptance matrix

Use [Trade Reference Acceptance Matrix](TRADE_REFERENCE_ACCEPTANCE_MATRIX.md) as the scenario-level map for current API coverage and future Trade workflow/calculation tests.

Keep these test boundaries explicit:
- API-level active filtering and historical resolution are Phase 05 reference tests; CI and owner-run manual evidence must be reported separately.
- Trade create/update tests must attempt archived and unknown references at the backend boundary, not merely assert that the UI hides them.
- Trade read tests must load persisted IDs and resolve archived entities with current labels and explicit archive indicators.
- Trade Concept-presence tests must allow extra tags outside the selected Playbook relationship while applying Playbook membership and current Concept roles only to rule/adherence semantics.
- Archive/restore tests must prove that identities and relationships remain stable and that archive alone does not remove a Concept from historical Playbook calculations.
- Phase 07 must test D-033: for a new Trade using an active Playbook that still references an archived Concept, exclude that archived Concept from the adherence denominator while retaining the Playbook–Concept relationship. Verify that restoring the Concept makes it selectable and rule-bearing again. Separately verify D-026 historical calculations continue to include retained archived Concept relationships.
- Calculation cases belong to Phase 07 and must use the independent workbook-derived reference vectors; schema/API existence is not calculation evidence.

The matrix's future-phase rows remain Not Implemented/Not Verified until the owning workflow, regression tests, and evidence exist.


## 18. Catalog read performance benchmark

Use `scripts/benchmarks/benchmark_catalog_reads.py` for a repeatable diagnostic benchmark of the existing Concept and Playbook read functions. It creates temporary SQLite databases and never opens the configured/live journal database.

The fixed datasets cover:
- 16 Concepts / 1 Playbook (workbook baseline).
- 16 Concepts / 151 Playbooks (the existing bounded-query regression scale).
- 250 Concepts / 100 Playbooks.
- 500 Concepts / 250 Playbooks.

For each dataset, record median and nearest-rank p95 elapsed time for `read_concepts` and `read_playbooks`, result row counts, and SELECT statements per invocation. The script uses three warmups and at least five measured repetitions (default 15). It also reports the Python, SQLAlchemy, and platform versions.

This is diagnostic measurement, not a latency pass/fail test: do not invent a performance threshold from one machine. Compare query-count growth separately from elapsed time. Expected query counts are one SELECT for Concepts and one SELECT for Playbooks when empty / two SELECTs for a non-empty Playbook catalog, independent of catalog size. Record actual output, machine/runtime, exact commit, and any anomalies in `TEST_RESULTS.md`. Run on the owner's primary Windows 10 environment; other OS measurements are separate evidence.

The benchmark measures backend SQLAlchemy read functions and their result materialization only. It does not measure HTTP/network overhead, browser rendering, search interaction, or write-path performance. Do not treat it as a substitute for frontend profiling or the existing query-count regression.


## Current verification policy (owner-approved 2026-11-26)

GitHub Actions CI is paused by owner direction. Do not trigger CI, treat a CI-only gate as a blocker, or change workflow files to work around the billing issue unless the owner explicitly revises this policy. Prefer repeatable local automated checks on the owner's primary Windows 10 machine; use documented manual checks where automation is impractical. Keep local automated, owner-run manual, historical CI, and not-run evidence clearly separate. A local pass does not prove hosted-runner behavior or cross-platform compatibility. Never describe local verification as CI. Continue to record the exact environment, command/scenario, result, and tested commit when supplied. The owner may resume CI explicitly later.


## Phase 06 Trade diagnostic regressions

Add deterministic backend tests for each workbook classification:
- Missing each of the seven core fields produces an all-statistics exclusion while the draft remains persistable.
- Long/Short stop-side boundaries, including equality with Entry, are direction-sensitive exclusions.
- Currency mode requires Size > 0; R-only mode does not.
- Missing Phase, unconfigured Currency-mode symbol (fallback multiplier 1), no required Playbook rules, and fewer than four Q:T evidence links are warnings only.
- Missing Entry time is omitted only from time-of-day analysis.
- EXIT evidence does not count toward the four required evidence slots.
- Every applicable diagnostic is returned in stable deterministic order in both list and detail responses.
- PATCH recomputes diagnostics from the resulting persisted record and current Settings/catalog state.
- The MAE/MFE warning test must wait until the exact source workbook formula is verified; do not write a guessed expectation.

Add frontend regressions for distinct exclusion/warning/analysis-omission presentation, field-level associations, multiple simultaneous diagnostics, retained draft input after failed writes, and refreshed diagnostics after save/edit. Keep these tests separate from Phase 07 metric/calculation tests.
