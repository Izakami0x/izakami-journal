# Changelog

All notable user-visible changes will be recorded here. Documentation-only baseline entries are recorded to preserve project history.

## Unreleased

### Frontend
- Reorganized Settings into the compact Edge Ledger single-card layout with P/L mode first, two-column assumptions, and retained instrument, session, mistake-tag, and data-portability configuration. Existing API persistence and validation behavior are unchanged. Verification and Settings visual acceptance are pending.
- Expanded Settings to the available desktop content width and separated archived Concepts and Playbooks behind independent Show archived controls, with archived records grouped at the bottom of each library. Existing archive/restore behavior and historical references are preserved. Automated verification and visual acceptance remain pending.
- Replaced the persistent sidebar/bottom navigation with the owner-supplied floating center-left toolbar: proximity reveal/hide, toolbar-only backdrop blur, active icon highlight, hover/focus labels, and a top Add Trade action wired to the existing Journal editor. Verification and visual acceptance are pending.
- Edit actions now move keyboard focus into the selected Concept or Playbook editor; added Vitest and Playwright regressions (CI passed in run [45739426097](https://github.com/Izakami0x/izakami-journal/actions/runs/45739426097)).
- Aligned the narrow catalog's visual stack with its editor-first DOM/keyboard focus order; added a 390px focus-sequence regression (CI passed in run [45738525956](https://github.com/Izakami0x/izakami-journal/actions/runs/45738525956)).
- Added an explicit theme-aware keyboard focus indicator to Playbook Concept-selection checkboxes, with a Playwright Tab-navigation regression (CI passed in run [45737880070](https://github.com/Izakami0x/izakami-journal/actions/runs/45737880070)).
- Added a keyboard-first skip-to-main-content link before persistent navigation, with a Playwright focus-transfer regression (CI passed in run [45735509282](https://github.com/Izakami0x/izakami-journal/actions/runs/45735509282)).
- Extended theme contrast coverage to sidebar focus states, corrected the light-theme focus ring for dark navigation surfaces, and raised contrast for sidebar utility and foundation-footer text (CI passed in run [45734611951](https://github.com/Izakami0x/izakami-journal/actions/runs/45734611951)).
- Corrected Vitest and Playwright assertions to scope Concept queries to the active tabpanel; final GitHub Actions run 45613119020 passed all four jobs (17 Vitest, 4 Playwright, 0 npm audit vulnerabilities).
- Improved interactive control-boundary contrast with a separate light/dark `--control-border` token and automated threshold checks (CI passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020)).
- Kept both catalog tabpanel targets mounted and hid the inactive panel natively so each tab's `aria-controls` relationship remains valid.
- Applied the dedicated focus-ring token to catalog form controls and added selector/tabpanel regression assertions (CI passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020)).
- Improved light/dark theme text, accent, and keyboard-focus contrast; removed archived-row opacity reduction and added contrast-threshold regression coverage (CI passed in run [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020)).
- Added arrow-key, Home, and End keyboard navigation with roving focus for the Concept and Playbook library tabs; CI passed (16 Vitest, 4 Playwright).
- Added the initial Concept and Playbook management workspace with separate libraries, search, create/edit forms, reorder controls, archive/restore actions, and archived indicators.
- Added accessible entity-specific action labels and responsive catalog layouts; the owner has run the workspace locally and confirmed basic functionality. Formal visual/accessibility sign-off remains pending.
- Preserved accessible primary-navigation names when the sidebar collapses at narrow widths.
- Added large-collection regression coverage beyond the workbook's baseline Concept and Playbook counts.

### Backend
- Added validated create/edit APIs for Concepts and Playbooks, using immutable server-generated UUIDs for new entities.
- Added archive/restore APIs that preserve historical identities and Playbook–Concept relationships; permanent deletion is not exposed.
- Added active-only catalog read filters for future Trade selection controls while retaining archived records in default reads.
- Added validation preventing new Playbook selections of archived or unknown Concepts while allowing an existing archived selection to be retained or explicitly removed.


### Documentation
- Established the project README and source-of-truth documentation structure.
- Added mandatory AI context, workbook mapping, scope controls, roadmap, decision register, architecture/data-model planning, validation and calculation contracts, and test strategy.
- Added baseline progress and test evidence.


## 2026-11-25 — CI verification and test-harness corrections

**Verified commit:** `550fde1c9cd15155f9047970b8b098d0cdaa35c8` on `sakai-rihito`  
**GitHub Actions run:** [45613119020](https://github.com/Izakami0x/izakami-journal/actions/runs/45613119020) — **success**, all four jobs completed successfully.

- Ubuntu backend: Ruff passed; pytest **38 passed**.
- Arch Linux userspace-container backend: Ruff passed; pytest **38 passed**. This is not native Arch desktop validation.
- Windows Server backend: Ruff passed; pytest **37 passed, 1 skipped** (the existing platform-specific skip).
- Frontend: ESLint, TypeScript, Vitest **17 passed across 3 files**, Vite production build, Playwright **4 passed**, npm audit **0 vulnerabilities**.

The first run on the contrast/tabpanel changes failed because the new test used a Node URL that Vitest transformed to a non-file URL. Two follow-up attempts exposed a TypeScript declaration issue and then duplicate text queries caused by the now-mounted hidden tabpanel. The next run exposed the same duplicate-query assumption in two Playwright smoke checks. These were corrected by reading the stylesheet from the Vitest package working directory and scoping Concept assertions to the active tabpanel, with the asynchronous catalog load awaited before querying it. The final run above verifies the corrected implementation and smoke tests together.

This run verifies the branch head at the stated commit. It does not constitute a full WCAG audit, screen-reader sign-off, native Arch desktop test, or packaged Windows launcher test. Phase 05 remains open.


## 2026-11-30 — Archived catalog row layout correction

Owner visual review found that archived Concept and Playbook rows collapsed their detail column to the 30px ordering-control track. Active rows contain three grid children, but archived rows intentionally omit the ordering controls and contain only details plus actions; the shared three-column grid therefore placed details in the narrow first track. The CSS now gives archived rows a two-column desktop layout (details flex, actions intrinsic) and a stacked narrow layout (actions below details). This is presentation-only; active rows, archive/restore behavior, APIs, data, and Settings are unchanged. Owner rerun and visual acceptance are pending.

- Corrected archived Concept and Playbook row grids so details use the available width and action controls no longer collide with text; desktop archive layout accepted by the owner. Automated owner-run frontend checks report 65 tests passed, lint/typecheck/build passed; narrow/keyboard acceptance remains pending.

- Added Tab/Shift+Tab focus containment to the four catalog modal dialogs and regression coverage; owner verification is pending.

- Added the free-form Text Concept input type in place of Dropdown for new Concept definitions and Trade entry; legacy Dropdown Concepts retain their historical options and select behavior. Backend/frontend regression coverage is authored; verification is pending.

- Added the free-form Text Concept input type in place of Dropdown for new Concept definitions and Trade entry; legacy Dropdown Concepts retain their historical options and select behavior. Backend/frontend regression coverage is authored; verification is pending.
