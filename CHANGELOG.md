# Changelog

Notable user-facing changes to Izakami Journal are recorded here.

## Unreleased

### Added
- Trade API adherence output derived from the source-workbook Playbook rules: REQUIRED, ANY_OF, TAG, VETO, extra-concept count, and plan-followed status.
- D-033 archive-interval handling: archived Concepts are excluded from the adherence rule set for Trades created at or after their archive timestamp, while earlier Trades retain historical participation. Restoring a Concept reactivates the relationship under current-configuration recalculation.

### Verification
- Implementation and regression tests are authored on `phase-07`; owner-run Ruff and pytest verification is pending.
- GitHub Actions remains paused and was not triggered.
