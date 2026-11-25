# Configuration Schema Decisions — Q-015 Proposal

**Status:** Approved by the owner on 2026-11-25 as D-025, with the explicit extension that Concepts and Playbooks have no fixed product-level maximum. This document supplements D-022.  
**Date:** 2026-11-25  
**Purpose:** Resolve the remaining configuration-schema gates identified in section 8 of `IMPORT_EXPORT_CONFIGURATION_MERGE.md`, using the supplied workbook as the authoritative behavior source.

## 1. Workbook findings

The source workbook defines these editable configuration areas:

- **Settings:** scalar settings in rows 5–14; four session rows (18–21); mistake tags (25–33); instrument multipliers (38–44).
- **Concept library:** the workbook supplies 16 baseline concept definitions (C01–C16). The owner explicitly approved adding concepts without a fixed product-level maximum. The Playbooks sheet instructs the owner to rename concept headers (row 5) and choose each concept's role (row 4).
- **Playbooks:** the workbook supplies 10 baseline playbook definitions (PB01–PB10). The owner explicitly approved adding playbooks without a fixed product-level maximum. For each playbook, editable inputs are name, thesis, instruments/timeframes, concept selections, entry trigger, stop-loss rule, target/exit rule, written rules, and invalidation. Required-rule count and performance outputs are derived.
- **Derived Settings list:** the Dashboard Playbook Filter List is generated from Playbooks and is not an independently editable list.

This reveals a necessary distinction: role *definitions* are fixed, but the role assigned to a particular concept is editable in the workbook. The approved D-022 wording should be interpreted consistently with that distinction only if the owner approves this proposal.

## 2. Q-015A — Instrument symbol canonicalization

**Proposed rule**

1. Require a non-empty string.
2. Normalize Unicode to NFC.
3. Remove leading and trailing whitespace.
4. Convert the canonical comparison key to Unicode uppercase.
5. Preserve all internal characters, punctuation, separators, and suffixes. Do not remove broker-specific suffixes or punctuation and do not collapse different symbols such as `EURUSD` and `EURUSD.a`.
6. Retain the owner's trimmed NFC spelling as the display value; use the uppercase key only for identity and comparison.
7. Do not treat internal whitespace as insignificant. It remains part of the symbol.
8. If two entries in one imported file normalize to the same key and have numerically equivalent Decimal multipliers, collapse them and report the duplicate. If their multipliers differ, reject the file before writes as an ambiguous duplicate key.
9. During a merge, a matching canonical key with an equal Decimal multiplier is equivalent; a differing multiplier is a field-level conflict requiring an explicit owner choice.

**Examples**

| Entered symbol | Canonical key | Result |
|---|---|---|
| `eurusd` | `EURUSD` | Same key as `EURUSD` |
| ` EURUSD ` | `EURUSD` | Outer whitespace ignored |
| `EURUSD.a` | `EURUSD.A` | Distinct from `EURUSD` |
| `US100.cash` | `US100.CASH` | Suffix preserved |
| `BTC/USD` | `BTC/USD` | Separator preserved |

**Rationale:** Case and accidental outer whitespace should not create duplicate instrument entries, while broker-specific suffixes and punctuation must remain meaningful.

## 3. Q-015B — Editable versus invariant configuration attributes

### Global Settings

- Treat every workbook-designated input value as owner-editable, including starting balance, P/L mode, assumed risk, thresholds, session labels/hours, mistake tags, and instrument multipliers.
- The supported field set, data types, validation rules, enumerated choices, and calculation meaning are application invariants. For example, P/L mode may be selected from the supported modes, but an import cannot invent a new mode.
- Formula-derived values, generated filter options, display-only text, and application metadata are not editable Settings and are not imported as owner configuration.
- Keep D-022 field-level merge behavior for every persisted editable scalar.

### Concepts

- The workbook's baseline concept IDs C01–C16 remain stable identities for those baseline definitions; they are not a maximum or fixed slot count. New concepts receive unique, immutable UUID identities. No product-level cap is imposed.
- Concept display names/labels are editable.
- A concept's assigned role is editable, matching the workbook's explicit instruction to choose roles in row 4.
- The allowed role vocabulary and the calculation semantics of each role are invariant: Required, Any of, Tag, and Veto retain their documented meanings.
- Concept identities are never renamed, reassigned, or remapped by import. Display names may change without changing identity.
- Trade and playbook references continue to use stable concept IDs.
- A changed concept label or role on the same ID is a normal field-level configuration conflict under D-022, not an invalid import.

### Playbooks

- The workbook's baseline playbook IDs PB01–PB10 remain stable identities for those baseline definitions; they are not a maximum or fixed slot count. New playbooks receive unique, immutable UUID identities. No product-level cap is imposed.
- The following persisted fields are editable: playbook name, thesis, instruments/timeframes description, concept-selection flags for C01–C16, entry trigger, stop-loss rule, target/exit rule, written rules, and invalidation text.
- Required-rule count and all performance/analytics/verdict fields are derived and must not be imported as authoritative values.
- The supported relationship structure and validation rules are invariant. Concept selections may reference only C01–C16; playbook identity cannot be changed.
- Changes to editable fields on the same PB ID are resolved field by field under D-022.

## 4. Q-015C — Structured editable lists and stable identity

### Sessions / killzones

- Model the workbook's four session rows as fixed slots with stable IDs SESSION01–SESSION04.
- Slot IDs and slot count are invariant; session name and start hour are editable fields.
- Start hour is an integer from 0 through 23. The configured sequence must be strictly ascending and the first slot must start at hour 0, matching the workbook instruction.
- Do not add, delete, or reorder session slots in this schema version. Rename and adjust the four existing slots instead.
- Merge by session ID and resolve differing name/hour values field by field. A post-merge sequence that violates the ordering/first-hour constraints is invalid and cancels the entire merge.
- This gives each structured row a stable identity without inventing a fragile identity from its editable name or row position.

### Mistake / behaviour tags

- Treat this as a simple string list, not a structured entity list.
- Normalize each value using Unicode NFC, normalize line endings to LF, and trim leading/trailing whitespace for comparison. Preserve case and internal whitespace; do not case-fold.
- Keep the reserved `None` sentinel as the first entry. It is invariant, cannot be removed or duplicated, and retains its exact reserved meaning.
- Other tag strings are editable. Preserve destination order and append genuinely new imported tags in imported order, as already approved in D-022.
- Empty tags are invalid. Duplicate tags after canonicalization collapse within one imported file and are not duplicated during merge.

### Instrument multipliers

- Continue to use the canonical symbol key from Q-015A as the stable identity for each multiplier record.
- The multiplier is a positive Decimal value; persist and compare it under D-020's lossless Decimal policy.
- The display spelling is metadata for presentation, not a second identity.

### Derived lists

- Dashboard filter options generated from playbooks are derived data. Do not include them as separately mergeable list entries.

## 5. Import validation and all-or-nothing implications

- Validate uniqueness and format of all concept/playbook identities before staging writes. Validate the known baseline IDs where present, but do not require fixed counts or reject additional UUID-identified entities.
- Validate all concept role values against the fixed role vocabulary.
- Validate all playbook concept selections against the complete staged concept library, including user-added concepts.
- Validate session slot uniqueness, hours, first-hour rule, and ascending order after reconciliation.
- Validate the reserved `None` tag and tag uniqueness.
- Detect canonical instrument-key collisions before database writes.
- Any invalid configuration or unresolved field conflict cancels the entire merge, including otherwise valid trade additions, consistent with D-016 and D-022.
- Full Restore remains a complete snapshot replacement under D-024; it does not use Merge union/conflict rules.

## 6. Approval and implementation boundary

The owner approved Q-015A, Q-015B, and Q-015C as written, with the following explicit extension approved in the same decision: Concepts and Playbooks are unbounded collections at the product level. The workbook's 16 concepts and 10 playbooks are baseline definitions, not hard limits. New entries use immutable UUIDs, can be referenced by trades/playbooks, and must appear in applicable analytics and import/export flows. Database, filesystem, and backup-size limits remain ordinary technical constraints, not product entry caps.

## 6. Approval and implementation boundary

- Instrument normalization: NFC + outer trim + uppercase comparison key; preserve internal characters and broker suffixes.
- Settings inputs are editable; concept labels and assigned roles are editable; playbook authored fields and concept selections are editable; invariant IDs, supported role vocabulary/semantics, field types, validation, and derived values remain protected.
- Four session rows remain stable SESSION01–SESSION04 records; mistake tags remain an additive normalized string list with a reserved first `None` sentinel.
- Concepts and Playbooks are unbounded collections, matched by immutable IDs. Baseline workbook identifiers C01–C16 and PB01–PB10 remain stable where used; newly created entities use UUIDs.
- No maximum count may be imposed in UI, schema, validation, analytics, or import/export logic. General operational safeguards (e.g. file-size limits and resource protection) are not product-level caps.
- New concepts must be selectable in playbooks and trades. New playbooks must be selectable by trades. Dynamic concept contribution and playbook performance outputs must include all applicable entities, with responsive/scrollable presentation as needed.
- Import/merge must preserve all IDs, accept additional valid entities, and validate references against the complete staged collections. No silent ID remapping.

This approval resolves Q-015 and the schema-level gates in D-022. Implementation and regression testing remain pending.

- **Q-015A:** symbol identity is NFC + trim outer whitespace + uppercase comparison key, preserving internal characters and broker suffixes.
- **Q-015B:** Settings inputs are editable; concept labels and assigned roles are editable while identities, supported role vocabulary/semantics, and derived fields are invariant; playbook authored fields and concept selections are editable while identities and derived fields are invariant.
- **Q-015C:** four fixed session slots use stable IDs and editable name/hour fields; mistake tags remain a normalized simple-string list with a fixed first `None` sentinel; instrument multipliers use the canonical symbol key; generated dashboard lists are derived.

Owner approval is recorded as D-025. Implementation and regression tests remain pending.
