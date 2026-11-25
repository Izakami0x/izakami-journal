# Import/Merge Canonicalization — Configuration Policy

**Status:** Approved specification (D-022, clarified and completed by D-025 on 2026-11-25). Implementation and regression tests are pending.  
**Related decisions:** D-007–D-016 (local operation and import modes), D-021 (trade-record canonicalization), D-022 (this configuration Merge policy).  
**Purpose:** Define how a Merge combines configuration from an unencrypted .izj backup with the destination journal without silently replacing user configuration or breaking imported trade references.

## 1. Design principles

- Merge is additive and conflict-aware; it is not a second form of full restore.
- Preserve destination-only configuration and records.
- Never silently overwrite a differing destination value.
- Compare entities by stable identity, not display labels or row position.
- Stage and validate all configuration and trade changes before opening the write transaction.
- Any unresolved conflict or owner cancellation cancels the entire merge, with no partial writes (D-016).
- Full restore remains whole-journal replacement after preview, explicit confirmation, and a verified safety backup. It does not use Merge reconciliation rules.

## 2. Approved configuration scope

A normal Merge includes the configuration snapshot carried in the backup:
- Global Settings values (including starting balance, P/L mode, assumed risk, thresholds, session hours, and other workbook-defined settings).
- The concept library as an unbounded collection. C01–C16 are the workbook's baseline identities, not a maximum; newly created concepts receive immutable UUIDs. Persist editable attributes and assigned roles.
- The playbook library as an unbounded collection. PB01–PB10 are the workbook's baseline identities, not a maximum; newly created playbooks receive immutable UUIDs. Persist editable attributes and concept relationships.
- Instrument multipliers keyed by normalized instrument symbol.
- Editable list values such as mistake tags, where present in the persisted schema.

No cloud, device synchronization, or external configuration source is involved. UI-only preferences and regenerated/derived values are not journal configuration unless explicitly included in the versioned backup schema.

## 3. Approved reconciliation rules

### 3.1 Global Settings

Treat each persisted setting as an independently comparable field:
- Equal canonical values: keep the destination value; no conflict.
- A field absent from the destination because it is genuinely uninitialized: stage the imported value.
- Different values for the same setting: show the setting name and both values; require the owner to choose destination or imported value for each conflict.
- Settings not present in the imported schema are not interpreted as deletion instructions.
- Do not apply imported settings as a blanket replacement.

### 3.2 Concepts (unbounded collection)

- Match by stable concept ID, never by label or slot display order.
- A concept ID absent locally is staged as an addition only if it is a valid slot in the supported schema.
- Same ID with equivalent persisted content: keep destination.
- Same ID with differing editable content: show field-level differences and require an explicit destination/imported choice.
- A concept's assigned role is editable and may change through an explicit field-level choice. The role vocabulary and calculation meaning of Required, Any of, Tag, and Veto are invariant. Reject unsupported role values, duplicate IDs, or malformed identities; do not reject a valid additional concept.
- Concept references on trades and playbooks remain keyed by concept ID and may target any concept in the staged library.

### 3.3 Playbooks (unbounded collection)

- Match by stable playbook ID, never by name or slot position.
- A playbook ID absent locally is staged as an addition, including its persisted editable attributes and concept selections.
- Same ID with equivalent persisted content: keep destination.
- Same ID with differing content: show field-level differences and require an explicit destination/imported choice.
- Preserve each existing identity; valid new UUIDs are accepted. Reject duplicate/malformed IDs or structurally invalid relationships, not additional entities.
- A trade that references a playbook ID must have that playbook available after reconciliation. If not, reject the staged import; never silently remap the trade to another playbook.

### 3.4 Instrument multipliers

- Normalize instrument symbols using the application's documented symbol canonicalization rule; do not infer that two distinct broker-specific symbols are interchangeable.
- A symbol absent locally is staged as an addition.
- Same symbol and numerically equivalent Decimal multiplier: keep destination.
- Same symbol with a different multiplier: show both values and require an explicit destination/imported choice.
- Do not silently reset a destination multiplier to a workbook default or imported value.

### 3.5 Editable lists

- Reconcile list entries by their documented stable key where one exists.
- For simple string lists with no stable IDs, compare using the field's documented canonical string normalization; preserve destination order and append genuinely new imported values in imported order.
- Equivalent entries are not duplicated.
- Do not interpret absence from the import as deletion.
- If a future list contains structured values or user-defined ordering/meaning that cannot be safely unioned, it requires a separately specified rule before implementation; do not guess.

## 4. Approved Merge preview and conflict resolution

Before any writes, show a preview with counts for:
- Trade records to add, skip, or resolve.
- Configuration fields/entities to add, keep, or resolve.
- Duplicate entries collapsed or rejected during file validation.
- Any invalid references or schema incompatibilities.

For each conflict, show the entity/setting identity, field name, destination value, and imported value. Require an explicit choice for every differing field. The UI may offer a clearly labelled “keep destination” or “use imported” action for a conflict group only if it applies consistently and the owner confirms it.

The owner may cancel at any time. Any unresolved conflict, cancellation, validation error, or write failure cancels the entire merge. Apply all selected trade and configuration changes in one database transaction; verify rollback leaves the destination unchanged.

## 5. Approved validation and schema compatibility requirements

- Validate the complete backup and migrate supported older schemas to one canonical schema before comparing.
- Reject unsupported newer schemas; never guess.
- Reject duplicate or malformed configuration identities where the schema requires uniqueness.
- Validate all trade-to-playbook and trade/playbook-to-concept references against the post-merge staged configuration.
- Validate multiplier values using the approved Decimal policy and the instrument-configuration schema.
- Treat existing entity IDs, supported field schemas, role vocabulary, and role semantics as invariants, not conflict choices. Baseline workbook IDs are preserved, but concept/playbook collection counts are unbounded.
- Do not partially import trades when their referenced configuration is invalid or unresolved.

## 6. Approved full-restore separation

Full restore replaces the destination journal with the selected backup's complete supported snapshot, including settings, concepts, playbooks, multipliers, editable lists, trades, and order. It requires:
1. Complete file validation and preview.
2. Explicit confirmation that destination data will be replaced.
3. Creation of a safety backup.
4. Verification that the safety backup can be read and authenticated before replacement.
5. Atomic replacement or a recoverable transaction strategy.

The detailed backup location, retention, and recovery mechanics remain a separate technical decision.

## 7. Required implementation and regression tests

- Identical settings do not prompt; differing settings require explicit per-field choice.
- Missing/uninitialized destination settings can be populated from import; absent imported fields do not delete destination settings.
- Concepts and playbooks match by stable IDs, not names/order.
- Duplicate/malformed IDs and unsupported role values reject before writes; additional UUID-identified concepts/playbooks are accepted without a product-level count cap. Assigned concept-role changes are editable conflicts; role vocabulary/semantics remain invariant.
- Missing playbooks/concepts referenced by imported trades are either supplied by staged configuration or cause full import rejection; no silent remapping.
- Playbook field and concept-selection conflicts show field-level comparisons and require explicit resolution.
- New instrument symbols append; same-symbol equal Decimal multipliers are equivalent; differing multipliers require explicit choice.
- Editable simple-string lists union without duplicates, preserve destination order, append new imported entries in import order, and do not propagate deletion.
- Structured lists without a defined safe merge rule are blocked pending a specification.
- Preview counts match the staged result.
- Cancel/unresolved conflict/validation error/write failure leaves trades and all configuration unchanged.
- Merge writes all selected changes atomically.
- Full restore replaces all journal data only after explicit confirmation and verified safety backup; Merge rules do not leak into restore.
- Export/import round trips preserve stable IDs, configuration values, list ordering, Decimal multipliers, and trade references.

## 8. Explicit unresolved details

The following schema-level details remain unresolved and must be specified before implementation:
- The exact symbol normalization rule for instrument keys.
- Whether every currently workbook-defined Settings field is editable or fixed.
- Which concept/playbook attributes are editable versus invariant, beyond stable IDs, slot counts, and role semantics.
- Stable IDs and normalization for any structured editable list that may be introduced.
- Backup safety-copy location, retention, verification procedure, and recovery UX.

These details are not revoked by D-022; they remain explicit implementation gates. Resolve them during data-model and backup design before implementation. Do not fill gaps by guessing.
