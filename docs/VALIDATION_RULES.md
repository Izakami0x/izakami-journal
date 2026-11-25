# Validation Rules

## 1. Validation outcomes

The app must distinguish three outcomes:

1. **Invalid / excluded:** row does not contribute to statistics.
2. **Warning / counted:** row contributes, but has a quality issue or a metric-specific omission.
3. **Analysis omission:** row may count generally but is excluded from a particular analysis (for example, missing entry time excludes it from time-of-day analysis).

Do not collapse these into one generic invalid state.

## 2. Exclusion rules from the workbook

A record is excluded from statistics when any of the following applies:
- Date is missing.
- Symbol is missing.
- Direction is missing.
- Playbook is missing.
- Entry price is missing.
- Initial stop is missing.
- Exit price is missing.
- Stop equals entry.
- Stop is on the wrong side of entry for direction.
- Playbook is unknown.
- Date contains a time component where a date-only value is required.
- Size is missing while P/L mode is Currency P/L.

## 3. Warning rules (counted)

Flag, but do not exclude, records with:
- Inconsistent MAE/MFE.
- Missing phase.
- Missing entry time (also omit from time-of-day analysis).
- Symbol not configured in Settings; use multiplier 1 in Currency mode.
- Playbook with no required rules.
- Missing screenshot/evidence links.

## 4. Domain-specific checks

- Direction allowed values: Long / Short.
- Status allowed values: Taken / Missed; blank defaults to Taken.
- Phase is selected from workbook-defined list; inspect exact validation source before coding.
- Mistake tag list is Settings-driven.
- Initial stop is immutable historical risk basis for the trade's R calculation.
- Price fields must be numeric and valid for the selected instrument; exact precision policy remains an architecture/domain decision.
- Concept selections are boolean presence flags; do not assume unselected means unknown.

## 5. User feedback requirements

For each invalid or warning state:
- Identify the affected field/record.
- Explain why it is invalid or flagged.
- Explain whether it is excluded from all statistics or only a specific analysis.
- Avoid silently dropping records.
- Preserve the entered data so the user can correct it.

## 6. Verification checklist

- [ ] Each exclusion rule has a positive and negative test.
- [ ] Warning-only rows are proven to remain in aggregate metrics.
- [ ] Missing time is omitted only from time analyses.
- [ ] Unknown instrument multiplier behavior matches workbook.
- [ ] Blank status behaves as Taken.
- [ ] Invalid stop side is direction-sensitive.
- [ ] Date-only validation is tested across time zones.
- [ ] Currency mode requires size; R-only mode does not.
