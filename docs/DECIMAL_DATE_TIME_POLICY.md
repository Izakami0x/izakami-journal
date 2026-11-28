# Decimal, Input Precision, and Date/Time Policy Audit

**Status:** Source workbook audit complete; application policy approved by the owner as D-020 on 2026-11-25. The Phase 06 Trade API input boundary applies decimal-string, non-negative numeric, date-only, and local-time validation. Owner-reported focused Trade API tests and the full backend suite passed locally, including decimal/date/time contract coverage. Full calculation/display precision behavior and the complete D-020 regression suite remain pending for the calculation and recovery phases.  
**Source:** `Trading_Playbook_Case_Study_Main.xlsx`, inspected read-only on 2026-11-25. The workbook was not saved or modified.

## 1. Source workbook facts

### 1.1 Input columns and number formats

| Field | Trade Log column | Workbook number format | Validation |
|---|---:|---|---|
| Trade date | B | `yyyy-mm-dd` | Date strictly greater than Excel serial 36526 (2000-01-01); blank allowed |
| Entry time | C | `hh:mm` | Time from 0 through 0.99999; blank allowed |
| Entry price | I | `#,##0.00###` | Decimal ≥ 0 |
| Initial stop | J | `#,##0.00###` | Decimal ≥ 0 |
| Exit price | K | `#,##0.00###` | Decimal ≥ 0 |
| Size | L | `#,##0.00##` | Decimal ≥ 0 in cell validation; Currency P/L validity additionally requires numeric size > 0 |
| Fees + slippage | M | `#,##0.00` | Decimal ≥ 0 |
| MAE price | N | `#,##0.00###` | Decimal > 0 |
| MFE price | O | `#,##0.00###` | Decimal > 0 for O7:O1005; O6 is also included in an overlapping ≥0 validation range |

The overlap at O6 is a workbook validation anomaly: I6:M1005 and O6 use a decimal ≥0 rule, while N6:N1005 and O7:O1005 use a decimal >0 rule. Preserve the effective field intent as non-negative trade prices/size/fees and positive excursion prices, but do not reproduce the accidental overlap as a special row-6 product rule.

### 1.2 Precision is primarily display formatting

The workbook's calculation formulas do not apply `ROUND` to the core risk, gross P/L, net P/L, or R calculations. Number formats control what Excel displays:
- Prices and MAE/MFE: at least 2 and up to 5 decimal places.
- Size: at least 2 and up to 4 decimal places.
- Fees/slippage: 2 decimal places.
- Risk amount, gross P/L, net P/L, and R: 2 decimal places.
- Trade Log running equity (BR), peak equity (BS), and monetary drawdown (BT): 2 decimal places.
- Trade Log drawdown percentage (BU): 1 decimal place.
- Dashboard maximum drawdown amount (F19), current equity (J21), and peak equity (M21): 2 decimal places; maximum and current drawdown percentages (H19, L19): 1 decimal place.
- Equity chart feed (CC) and vertical axis: whole-number display (`#,##0`). This is chart-only presentation; it does not quantize BR/BS/BT or underlying values.
- Drawdown chart feed (CD): 1 decimal percent; chart vertical axis: whole percent (`0%`). Dashboard and Trade Log drawdown percentage cells remain 1 decimal percent.

These formats do not prove that the underlying stored values are quantized to those decimal places. For example, the workbook contains EURUSD price values with five decimal places and a size value with five decimal places even though the size display format shows at most four decimals. Therefore, do not reject or truncate a value solely because it has more digits than its display format.

### 1.3 Formula behavior and fees

- R-only mode: assumed risk determines the monetary 1R value. Size, symbol multiplier, and fees/slippage are ignored by the calculation.
- Currency P/L mode: risk amount is absolute entry-stop distance × size × configured multiplier; gross P/L is direction-adjusted movement scaled by size and multiplier; net P/L subtracts fees.
- The Trade Log data validation requires fees/slippage to be non-negative. Negative fees/rebates are not supported by the source workbook's input rule.
- Zero is allowed by the fee validation.
- Currency P/L mode separately requires size to be numeric and greater than zero. A size of zero passes the cell's ≥0 validation but fails row validity.
- Entry/stop/exit validation allows zero, but direction/stop-side validation still applies.
- R-only mode does not require size.

### 1.4 Date and time behavior

- Trade date is a date-only field; the validity formula rejects a date value with a time component (`B <> INT(B)`).
- Entry time is a separate time-of-day field.
- Date validation uses the Excel date rule `greaterThan 36526`, i.e. strictly later than 2000-01-01, not greater-than-or-equal.
- Entry-time validation allows values from 00:00 through 23:59:59.136 (Excel fraction 0.99999); the field is displayed to the minute.
- Settings explicitly says session hours are interpreted in the time zone in which the user logs the trade. It does not store a UTC timestamp or timezone identifier.
- Session classification is based on the logged entry hour and configured ascending start-hour thresholds; the first threshold is 0.
- Do not convert the trade date or entry time through UTC. Preserve the calendar date and local wall-clock entry time as separate values.

## 2. Approved application policy (D-020)

The project owner approved the following complete policy on 2026-11-25. Treat every item below as binding implementation behavior unless a later approved decision supersedes it.

1. **Decimal input and storage:** Parse user-entered decimal strings directly into Python `Decimal`. Preserve the exact entered numeric value without rounding or truncating to the workbook's display scale. Persist Decimal values in a lossless canonical decimal representation (for example, normalized decimal strings in SQLite TEXT columns), not binary floating-point values. Canonicalization may remove insignificant trailing zeros for numeric equality, but must not change the value.
2. **Intermediate calculations:** Never round intermediate values. Perform all financial calculations using Decimal. Do not quantize calculated values before they are used by another formula.
3. **Display-only rounding:** Apply workbook-equivalent formatting at presentation time: prices/excursions minimum 2, maximum 5 decimals; size minimum 2, maximum 4; fees 2; monetary P/L/risk and calculated equity/peak/drawdown amounts 2; R 2. Trade Log and Dashboard drawdown percentages use 1 decimal place. The equity chart feed/axis use whole numbers; the drawdown chart feed uses 1 decimal percent and its axis whole percentages. Use decimal ROUND_HALF_UP for display ties, and retain unrounded Decimal values internally. Chart precision must never be reused as persistence or calculation precision.
4. **Fees:** Reject negative fees/slippage; allow zero. Do not add negative fee/rebate support without an approved scope change.
5. **Size:** In Currency P/L mode, require size > 0. In R-only mode, size may be absent and does not affect calculations.
6. **Date:** Store trade date as a date-only ISO calendar value. Enforce strictly later than 2000-01-01 to match the workbook validation.
7. **Entry time:** Store as a separate local wall-clock time (minute precision for the workbook-equivalent UI); do not convert to UTC. Session classification uses the recorded local hour and configured session thresholds. Do not infer or rewrite historical time zones.
8. **API boundary:** Accept decimal values as JSON strings, not JSON binary floating-point numbers. Validate date and time separately and reject a date string containing a time component.

## 3. Required regression tests

- More than five price decimals and more than four size decimals are retained exactly; display may round without mutating stored/calculation values.
- A half-way display value rounds according to ROUND_HALF_UP for the display only.
- Fees = 0 accepted; fees < 0 rejected.
- Size = 0 rejected in Currency P/L mode; missing/zero size does not invalidate R-only mode (the workbook's validity check does not require it in that mode).
- Date 2000-01-01 rejected; 2000-01-02 accepted; date with time component rejected.
- Entry time 00:00 and the workbook's upper validation boundary are handled correctly; missing entry time warns and is omitted only from time-of-day analysis.
- Session classification uses the local recorded hour, including boundaries exactly at each configured start hour.
- A date or time round-trip through API/database/export/import does not shift the calendar date or wall-clock time.

## 4. Remaining implementation details

- Equity/drawdown display precision is now audited against the Trade Log, Dashboard, and both chart axes. Preserve the distinct cell/chart formats documented in §1.2; no further owner decision is needed for this display-format question.
- The source workbook uses Excel numeric storage; the proposed SQLite decimal-string storage is an application precision safeguard, not an attempt to reproduce Excel's binary floating-point internals.
- If the owner wants sub-minute entry timestamps or timezone conversion in a future version, that is a behavior change requiring separate approval.
- Import/export canonical decimal normalization must be aligned with this policy before merge equivalence is implemented.
- The concrete SQLite column representation and Decimal serialization helpers must implement lossless canonical numeric values; no binary floating-point conversion is permitted at domain/API boundaries.



## 5. Phase 06 API-boundary verification update — 2026-11-27

The owner reports the focused Trade API module, full backend suite, and backend Ruff passed after the latest defensive Playbook classifier regression. Existing Trade API coverage includes lossless decimal input/persistence, date-only and local-time validation, enum normalization, non-negative input constraints, and the Currency-mode Size exclusion. The full backend suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` for POSIX-only permission semantics. This is owner-reported local evidence, not CI; exact test counts, runtime versions, working-tree state, and tested SHA were not supplied.

This does not claim completion of the entire D-020 regression list: display-only ROUND_HALF_UP formatting, calculation precision, session boundary classification, and export/import round-trip behavior remain pending their owning calculation/recovery phases.


## 7. Phase 07 calculation implementation note — 2026-11-27

The initial pure single-Trade calculation module uses Python `Decimal` and decimal-string inputs, rejects binary-float inputs, and does not quantize or round intermediate results. It returns unformatted Decimal outputs. Display-only `ROUND_HALF_UP` formatting remains unimplemented and must be added at the presentation boundary without mutating calculation values. The new module's regression tests are authored but have not yet been run; this note does not claim full D-020 compliance.


### Journal presentation clarification (2026-11-29)
The owner explicitly requested exactly two decimal places for numeric values displayed in the Journal. The Journal UI therefore applies display-only decimal-string `ROUND_HALF_UP` formatting to read-only numeric values. This newer, screen-specific instruction takes precedence over the general workbook display formats for the Journal presentation. It does not alter editable input strings, API decimal strings, database values, or backend calculation precision. Other screens retain their documented workbook-specific display rules unless separately instructed.
