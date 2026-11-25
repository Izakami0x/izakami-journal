# Import/Merge Canonicalization — Trade Record Policy

**Status:** Approved specification (D-021, 2026-11-25). Implementation and regression tests are still pending.  
**Related decisions:** D-010 (UUID identity), D-011 (ask on same-UUID conflict), D-012 (retain destination-only records), D-016 (cancel entire merge on unresolved conflict), D-020 (Decimal/date/time policy), D-021 (this canonicalization policy).  
**Purpose:** Define when two trade records with the same UUID are equivalent for merge deduplication, and how duplicate UUIDs inside one import file are handled.

## 1. Approved comparison boundary

Use the UUID only to locate the candidate record. Compare the canonical persisted trade content separately.

Include all persisted user-authored trade fields and stable references:
- Trade date and local entry time.
- Symbol, direction, playbook ID, phase, and status.
- Entry, initial stop, exit, size, fees/slippage, MAE price, and MFE price.
- Mistake tag and notes.
- Evidence URLs for Weekly/Daily, 4H/1H, M15, Entry, and Exit.
- The set of concept-presence flags, keyed by stable concept IDs C01–C16.

Exclude values that are derived or regenerated:
- Validity result, data-check warning, multiplier lookup result, adherence, veto/plan-followed calculations, P/L, R, excursions in R, outcome, time/session labels, filter inclusion, equity, peak, drawdown, streaks, daily/weekly aggregates, and chart-feed values.
- UI selection, sort/filter state, cached calculations, export timestamp, and other container/transport metadata.

A change to any included user-authored field is a content conflict, even if the calculated metrics happen to remain the same. A change only to excluded derived data is not a conflict.

## 2. Approved canonical normalization

Apply schema-version migration/validation first. Compare records only after both have been converted to the same supported canonical schema version. Never guess how to interpret an unknown newer schema.

### 2.1 UUID and stable references
- Parse UUIDs as UUID values and serialize in lowercase canonical hyphenated form.
- UUID is the merge key, not a mutable trade field.
- Compare playbook references by stable playbook ID (PB01–PB10), not display name.
- Compare concept presence as a set of stable IDs (C01–C16), not by UI checkbox order.

### 2.2 Decimal values
- Parse decimal strings into Decimal; reject non-finite values and malformed strings.
- Normalize insignificant trailing zeros and exponent notation for equality without rounding or changing numeric value. For example, `1.2300` and `1.23` are equivalent.
- Normalize positive and negative zero to the same numeric zero.
- Do not compare display-formatted or quantized values. Do not convert through binary floating point.
- Preserve the exact numeric value in the canonical payload; normalization is for numeric equality and canonical serialization only.

### 2.3 Dates and times
- Trade date must be a strict ISO date-only value; do not parse a datetime and truncate it.
- Entry time is a separate local wall-clock value. Compare its canonical minute-resolution representation exactly; do not convert through UTC or infer a timezone.
- A date or time value that fails D-020 validation makes the import invalid before merge comparison.

### 2.4 Optional values and text
- For schema-declared optional fields only, treat omitted, null, and the empty string as the same empty value where the field is textual; treat omitted and null as equivalent for nullable non-text fields.
- Do not treat whitespace-only text as empty.
- Normalize Unicode text to NFC and line endings to LF.
- Do not trim, case-fold, or otherwise rewrite non-empty notes, thesis-like text, tags, or evidence URL strings. Validate URLs separately; compare their normalized stored strings.
- Required fields missing from a record are invalid, not equivalent to empty values.

### 2.5 Status
- Normalize blank/omitted status to `Taken`, matching the workbook's effective behavior.
- Explicit `Taken` and blank status therefore compare as equivalent.
- `Missed` remains distinct from `Taken`.

### 2.6 Object and collection ordering
- Serialize object keys in a deterministic order.
- Concept-presence values are canonicalized by stable concept ID; their original UI order is irrelevant.
- Evidence is keyed by its fixed evidence slot, not compared as an unordered list.
- Preserve the trade-log sequence separately from trade content. Sequence position is not part of same-UUID content equality; an already-present destination record keeps its local position. Newly inserted records are appended in the imported file's relative order. This prevents a sequence-only difference from creating a false field conflict while preserving deterministic ordering for imported additions.

## 3. Approved merge outcomes

| Situation | Proposed behavior |
|---|---|
| Imported UUID absent locally | Stage as a new record; append after existing destination records, preserving imported relative order |
| Same UUID and canonical content equivalent | Skip as already present; report as skipped duplicate |
| Same UUID and canonical content differs | Show field-level comparison of included persisted fields; require explicit choice of destination or imported version |
| Any conflict unresolved or owner cancels | Cancel entire merge; no partial writes |
| Different UUIDs with identical trade fields | Keep as distinct records |
| Destination-only UUID absent from import | Retain destination record; absence is not deletion |

## 4. Approved handling of duplicate UUIDs inside one import file

Approved handling:
- If a UUID occurs more than once and all occurrences have equivalent canonical trade content, collapse them to one staged record and report the duplicate count.
- If a UUID occurs more than once with differing canonical content, reject the entire import as ambiguous before any destination write.
- Never choose the first/last occurrence silently.
- Preserve the first occurrence's position in the imported sequence when equivalent duplicates are collapsed.

## 5. Important boundary: configuration merge is not settled here

This approved policy defines trade-record equality only. The .izj payload also contains settings, concepts, playbooks, instrument multipliers, and editable lists. Their merge semantics are not yet approved.

Before implementation, separately decide whether Merge should:
1. leave destination configuration authoritative and import trades only (requiring referenced playbooks to exist locally), or
2. reconcile configuration entities by stable IDs/keys with explicit conflict handling.

Do not silently replace destination settings or playbook definitions during a trade merge. Full restore remains the approved whole-journal replacement workflow, with preview, confirmation, and verified safety backup.

## 6. Required implementation and regression tests

- Decimal numeric equivalence: `1.2300` equals `1.23`; distinct values remain conflicts; no float conversion.
- Null/omitted/empty normalization applies only to schema-declared optional fields.
- Whitespace-only notes remain distinct from empty notes; non-empty text is not trimmed or case-folded.
- Unicode NFC and newline normalization are deterministic.
- Blank status equals `Taken`; `Missed` differs.
- Concept order does not affect equality; concept identity does.
- Evidence slot changes and URL changes create conflicts.
- Changes to any included trade input create a conflict; changes only to derived metrics do not.
- Same UUID/equivalent content skips; same UUID/different content prompts; different UUIDs remain distinct.
- Duplicate UUIDs in one file collapse only when all content is equivalent; conflicting duplicates reject the whole file.
- Trade sequence is preserved for new imports; existing duplicate records retain destination order.
- Unresolved conflicts cancel the entire merge without partial writes.
- API/database/export/import round trips preserve exact Decimal values, date-only trade date, and local entry time.

