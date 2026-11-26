# Validation Rules

**Authority:** Source workbook, D-020, D-034, and the approved Phase 06/07 boundary (2026-11-27).

## 1. Diagnostic contract

The Trade API must return record-level diagnostics without preventing incomplete draft persistence. Diagnostics are not trading metrics and do not calculate P/L, R, adherence, or statistical aggregates.

Each diagnostic item has:
- `code`: stable machine-readable identifier.
- `field`: affected Trade field, or null for a record-level condition.
- `message`: concise user-facing explanation.
- `severity`: `exclusion`, `warning`, or `analysis_omission`.
- `scope`: `all_statistics`, a named analysis such as `time_of_day`, or `none`.

The response groups items into `exclusions`, `warnings`, and `analysis_omissions`. Do not infer full statistical eligibility from draft completeness or diagnostic status. Phase 07 consumes these classifications and owns statistical inclusion and all calculations.

## 2. Exclusion rules (workbook AM validity)

A saved record is excluded from all statistics when any applies:
- Missing date, symbol, direction, Playbook, entry price, initial stop, or exit price.
- Stop equals entry.
- Long: initial stop is greater than or equal to entry.
- Short: initial stop is less than or equal to entry.
- Playbook reference cannot be resolved.
- Size is missing or not greater than zero while Settings P/L mode is `CURRENCY`.

These conditions are diagnostics on persisted records, not reasons to reject an incomplete draft. Malformed supplied values, unsupported enums, invalid date/time strings, negative numeric inputs, and unknown/archived newly assigned references remain rejected by the API input/write boundary.

## 3. Warning rules (do not independently exclude)

- Missing Phase.
- Symbol not configured in Settings while P/L mode is `CURRENCY`; retain the workbook fallback multiplier of 1. Do not warn for this condition in `R_ONLY` mode.
- Playbook has no selected REQUIRED or ANY_OF rule contribution (ANY_OF groups count as one required rule).
- Fewer than four evidence links across `WEEKLY_DAILY`, `H4_H1`, `M15`, and `ENTRY`. `EXIT` is not part of this count.
- MAE price inconsistent with Entry/Exit interval and direction: for Long, `MAE price > MIN(Entry, Exit)`; for Short, `MAE price < MAX(Entry, Exit)`.
- MFE price inconsistent with Entry/Exit interval and direction: for Long, `MFE price < MAX(Entry, Exit)`; for Short, `MFE price > MIN(Entry, Exit)`.
- These are strict comparisons. Equality with the relevant interval boundary is accepted. Evaluate each warning only when its excursion price, Entry, Exit, and a valid direction are present. These warnings do not independently exclude a Trade.

Warnings do not change the record's statistical inclusion classification. Phase 07 remains responsible for actual aggregation.

## 4. Analysis-specific omission

- Missing Entry time omits the record from time-of-day analysis only. It does not exclude the record from other statistics. Surface the omission distinctly from all-statistics exclusions.

## 5. Existing input and persistence rules

- Direction: `LONG` or `SHORT`.
- Status: `TAKEN` or `MISSED`; blank defaults to `TAKEN`.
- Phase: `BACKTEST` or `FORWARD_TEST`; blank is warning-only.
- Mistake tag is Settings-driven.
- Date is date-only ISO and strictly later than 2000-01-01.
- Entry time is separate local wall-clock `HH:MM`; never convert through UTC.
- Decimal inputs are JSON strings and persisted losslessly; no binary float conversion or intermediate rounding.
- Entry/stop/exit and size allow zero at the input boundary; Fees must be non-negative; MAE/MFE inputs, when supplied, must be greater than zero.
- Concept presence is independent of Playbook membership; extra tags remain valid.
- Archived/unknown references cannot be newly assigned. Existing archived historical references may remain unchanged.

## 6. User feedback requirements

For every diagnostic:
- Identify the affected field/record.
- Explain the condition and whether it excludes all statistics, affects one analysis, or is warning-only.
- Preserve entered values so the owner can correct them.
- Return all applicable diagnostics, not only the first matching issue.
- Do not conflate API request rejection with a saved record's workbook diagnostic state.

## 7. Verification checklist

- [x] Every exclusion rule has positive and negative tests. The seven missing-core-field exclusions, stop-side/equality exclusion, Currency-mode Size exclusion, and defensive unresolved-versus-resolved Playbook classifier branch have regression coverage. The owner reports Ruff, the focused Trade API module, and the full backend suite passed after the direct classifier regression; the full suite had one expected Windows skip for POSIX-only permission semantics.
- [x] Warnings are proven not to create exclusions (owner-reported passing backend cases include warning-only and MAE/MFE scenarios with no exclusions).
- [x] Missing time is omitted only from time-of-day analysis (owner-reported passing backend regression).
- [x] Currency mode missing/zero Size exclusions and R-only optional Size are tested (owner-reported passing backend regression).
- [x] Unknown Currency-mode symbol uses multiplier 1 and warns; the API regression covers the warning in Currency mode and its absence in R-only mode.
- [x] No-required-rules and fewer-than-four-evidence conditions are tested (including EXIT exclusion from the four-link count; owner-reported passing backend regression).
- [x] Exact workbook MAE/MFE warning formulas are verified against Trade Log column AN; strict boundary comparisons have positive/negative regression tests.
- [x] API list/detail responses return the same deterministic diagnostics (owner-reported passing backend regression gate).
- [x] UI presents diagnostics by field and distinguishes exclusions, warnings, and analysis omissions (owner-reported passing frontend regression gate).
- [ ] Phase 07 tests prove the calculation engine consumes these classifications correctly.


### Verification status update — 2026-11-27

The owner reports that backend Ruff, the Trade API regression module, and the full backend test suite passed after the MAE/MFE implementation. The owner also previously reported the frontend regression, lint, typecheck, full suite, and build passed. This closes the reported execution gate, but does not automatically complete every checklist item: the individual exclusion-rule positive/negative coverage review remains open, and Phase 07 consumption tests remain intentionally deferred. Full transcripts, counts, runtime versions, and tested HEAD SHA were not supplied. Local owner-reported results are not CI.

### Seven required core-field regression — 2026-11-27

A parameterized API test has been added for each of the seven required core fields. Each case begins with an otherwise complete valid Trade, omits exactly one field, and asserts that the saved record returns only the corresponding `missing_required_*` exclusion. A complete-core-field control case asserts that no missing-required-field exclusion is present. The owner subsequently reported the focused Trade API module, full backend suite, and Ruff all passed. The full suite had one expected Windows skip for the POSIX-only permission test at `backend/tests/test_database_paths.py:72`. This is local owner-reported evidence, not CI; exact counts, runtime versions, and tested HEAD SHA were not supplied.

The defensive `unknown_playbook_reference` classifier branch is covered directly with in-memory ORM objects for both unresolved and resolved inputs. This avoids corrupting persisted data or bypassing SQLite foreign-key enforcement; normal API writes continue to reject unknown IDs.



### Defensive unresolved-Playbook branch regression — 2026-11-27

The owner subsequently reported that backend Ruff, the focused Trade API module, and the full backend suite passed after this regression. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` because POSIX permission semantics do not apply on Windows. This is owner-reported local evidence, not CI; exact counts, runtime versions, working-tree state, and tested HEAD SHA were not supplied. The broad positive/negative exclusion checklist is closed. Phase 07 consumption tests remain deferred to Phase 07.


### Defensive Playbook regression verification — 2026-11-27

The owner reports `python -m ruff check backend`, `python -m pytest backend/tests/test_trades_api.py -v`, and `python -m pytest backend/tests -v` all passed after the unresolved/resolved classifier regression was added. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is owner-reported local evidence, not CI; exact counts, versions, working-tree state, and tested SHA were not supplied. The Phase 06 positive/negative exclusion checklist is closed. Phase 07 tests proving calculation-engine consumption remain intentionally pending.



## Phase 07 calculation-consumption verification

The persisted Trade response consumes Phase 06 diagnostics as follows:

- An empty `diagnostics.exclusions` list permits general-statistics calculation, regardless of warnings.
- Any exclusion produces `statistical_eligibility.all_statistics = false` and `calculation = null`; the journal record remains readable.
- A `time_of_day` omission changes only `statistical_eligibility.time_of_day`; it does not suppress the general calculation.
- Currency mode uses current configured multipliers or the documented fallback of 1. R-only mode ignores size, fees, and multipliers.
- Regression tests are authored for these API-level cases. Owner-run execution remains pending; this checklist item must not be marked verified until results are supplied.
