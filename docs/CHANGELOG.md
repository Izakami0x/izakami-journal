# Changelog

All notable user-visible changes will be recorded here. Documentation-only baseline entries are recorded to preserve project history.

## Unreleased

### Frontend
- Improved interactive control-boundary contrast with a separate light/dark `--control-border` token and automated threshold checks (CI pending).
- Kept both catalog tabpanel targets mounted and hid the inactive panel natively so each tab's `aria-controls` relationship remains valid.
- Applied the dedicated focus-ring token to catalog form controls and added selector/tabpanel regression assertions (CI pending).
- Improved light/dark theme text, accent, and keyboard-focus contrast; removed archived-row opacity reduction and added contrast-threshold regression coverage (CI pending).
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
