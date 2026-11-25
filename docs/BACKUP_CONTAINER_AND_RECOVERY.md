# Backup Container and Restore Recovery Specification

**Status:** Approved specification — D-024  
**Date:** 2026-11-25  
**Scope:** Manual `.izj` export/import, integrity validation, pre-restore safety copies, and recovery.  
**Authority:** D-008, D-009, D-014, D-015 (superseded as to encryption), D-023, D-021, and D-022. The owner approved all 11 recommendations as written on 2026-11-25; this document is the normative backup-container and restore-recovery specification.

## 1. Goals and non-goals

### Goals
- Keep backups passwordless and unencrypted.
- Make the portable file self-contained, inspectable, versioned, and easy to validate.
- Detect accidental file corruption before any database writes.
- Reject malformed, unsupported, oversized, or semantically invalid imports safely.
- Ensure Full Restore never begins until the current journal has a verified safety copy.
- Ensure failed or interrupted restore/merge operations cannot leave partially applied records.
- Keep manual backups under the owner's control; no cloud upload or automatic synchronization.

### Non-goals
- Confidentiality for exported files.
- Authentication of the file's author or proof that it came from Izakami Journal.
- Protection against a malicious person who can modify the file and recompute its checksum.
- Automatic backup to cloud, LAN, or another device.
- Automatic propagation of deletions between devices.

**Privacy warning:** Anyone who obtains an exported `.izj` file can read its contents. The SHA-256 checksum is an accidental-corruption check, not encryption, a digital signature, or tamper-proof authentication.

## 2. Recommended portable file format

### Recommendation: one UTF-8 JSON document, no ZIP/archive layer

Use a single JSON document with the `.izj` extension. Do not compress it or wrap it in ZIP. This avoids archive extraction/path traversal and decompression-bomb concerns, reduces dependencies, and allows ordinary JSON tooling to inspect the file.

Suggested logical envelope:

```json
{
  "format": "izakami-journal-backup",
  "format_version": 1,
  "schema_version": 1,
  "app_version": "1.0.0",
  "exported_at": "2026-11-25T00:00:00Z",
  "record_counts": {
    "trades": 0,
    "concepts": 16,
    "playbooks": 10
  },
  "payload": {
    "settings": {},
    "concepts": [],
    "playbooks": [],
    "instrument_multipliers": [],
    "editable_lists": {},
    "trades": []
  },
  "integrity": {
    "algorithm": "sha256",
    "scope": "envelope_without_integrity",
    "digest": "<64 lowercase hexadecimal characters>"
  }
}
```

This is an illustrative shape, not a frozen schema. Exact payload field names must follow the approved domain/data model.

### Canonical checksum calculation

- Serialize the complete envelope excluding the `integrity` property into canonical UTF-8 JSON.
- Canonical serialization rules: recursively sort object keys; use UTF-8; no byte-order mark; no insignificant whitespace; do not ASCII-escape ordinary Unicode; reject duplicate object keys; reject NaN/Infinity; represent all financial Decimal values as canonical decimal strings, never JSON floating-point numbers.
- Compute SHA-256 over those exact canonical bytes and store the lowercase hexadecimal digest in `integrity.digest`.
- On import, parse with duplicate-key detection, reconstruct the same envelope-without-integrity object, canonicalize it using the same specified rules, and compare digests using a constant-time comparison function where available.
- Reject unknown checksum algorithms, malformed digest lengths/characters, missing integrity metadata, and mismatches before database writes.
- The checksum covers metadata and payload together, so changes to schema/version/count metadata also invalidate it.
- The checksum does not prove who created the file. A person who changes the document can calculate a new checksum; schema and semantic validation remain mandatory.

### Versioning

Keep these concepts separate:
- `format_version`: version of the outer file/envelope and checksum rules.
- `schema_version`: version of the journal data model represented by the payload.
- `app_version`: informational exporter version; never use it as a substitute for schema compatibility.

Import rules:
- Supported older schema: migrate in memory/staging to the current application schema before preview or writes; do not mutate the source file.
- Current schema: validate normally.
- Newer unsupported schema: reject with a clear message; never guess or discard fields.
- Unsupported `format_version`: reject before interpreting payload.
- Preserve stable UUIDs, trade order, Decimal values, date-only values, local wall-clock times, evidence URLs, and configuration identities according to D-020 through D-022.

## 3. Export workflow

1. Read a consistent database snapshot using SQLite's online backup/read transaction facilities; do not copy a live database file blindly because SQLite may use WAL sidecar files.
2. Build the canonical payload from authoritative persisted data only. Do not export derived metrics, validation output, cache state, browser preferences, or transient UI state.
3. Validate the snapshot and payload invariants before writing the file.
4. Build the envelope, compute its checksum, and serialize the final document.
5. Write to a uniquely named temporary file in the destination directory.
6. Flush and sync the file, then atomically replace/rename it to the user-selected destination on the same filesystem. Clean up the temporary file after failure.
7. Report success only after the final file exists and its bytes can be read back and checksum-verified.

If writing, syncing, renaming, or read-back verification fails, report export failure and do not present a partial file as a successful backup. Do not overwrite an existing destination without an explicit user-selected overwrite action.

## 4. Import validation pipeline

No import mode may write to the destination database until all applicable stages complete.

1. **File selection and safety checks:** confirm readable regular file; enforce configured maximum file size before parsing; reject empty files and unexpected file types.
2. **Strict parse:** UTF-8 only; reject BOM if canonical format disallows it, invalid JSON, duplicate keys, non-finite numbers, excessive nesting, and malformed envelope types.
3. **Envelope checks:** format identifier, supported format version, schema version, required fields, timestamp syntax, record-count field types, and integrity metadata.
4. **Integrity:** recompute and compare SHA-256 before interpreting the payload as trusted input. A passing checksum means only that the bytes match the included digest.
5. **Schema migration:** migrate supported older payload versions in isolated memory/staging; reject unsupported newer versions.
6. **Structural and semantic validation:** validate required fields, UUID uniqueness, stable concept/playbook identities, role invariants, Decimal strings, date/time policy, evidence fields, editable-list structures, instrument multipliers, and all foreign references.
7. **Count reconciliation:** compare manifest counts with actual payload counts; reject mismatches.
8. **Mode-specific staging:** build a complete Merge plan under D-021/D-022, or a complete Full Restore replacement plan. Resolve all Merge conflicts before writes.
9. **Preview:** show source metadata, counts, additions/skips/conflicts as relevant, and destination impact. Show an explicit warning that the backup is unencrypted and readable by anyone who obtains it.
10. **Commit gate:** require the relevant explicit user confirmation. For Full Restore, also require a newly created and verified safety backup.

Any failure or cancellation before commit leaves the destination unchanged.

## 5. Full Restore: recommended transaction strategy

### Recommendation: stage first, then replace application rows in one SQLite transaction

Do not replace the live SQLite database file with an imported file. Instead:
- Parse, validate, and migrate the portable payload into a fully staged domain representation.
- Preview the complete replacement and require explicit confirmation.
- Create and verify a pre-restore safety backup of the current live database.
- Begin one SQLite write transaction.
- Replace all application-owned journal/configuration rows using dependency-safe ordering and validated references.
- Rebuild any derived state that is intentionally persisted; preferably keep derived metrics calculated rather than authoritative.
- Run database/application invariants inside the transaction.
- Commit once. On any exception, validation failure, or write failure, roll back the entire transaction.

This avoids cross-platform live-database file swapping and avoids WAL sidecar/connection replacement hazards. It also makes SQLite transaction rollback the primary crash-recovery mechanism.

The application must prevent concurrent writes during the restore operation. Close or suspend other database sessions and use an application-level maintenance/restore lock. Reads may be blocked briefly during the commit window.

### Crash behavior

- Crash before transaction: destination remains unchanged; verified safety backup remains available.
- Crash during uncommitted transaction: SQLite recovery must yield the complete pre-restore state, never a partial mixture.
- Crash after commit: destination is the complete restored state. The pre-restore safety backup remains available for manual recovery.
- On next startup, run database integrity and migration checks before normal use. If the database cannot be opened or fails integrity checks, do not silently initialize an empty journal; enter a recovery state and preserve the existing files for inspection.

## 6. Pre-restore safety backup

### Location recommendation

Store automatic safety copies under the application's private data directory, separate from the live database, for example:

```text
<app-data>/
  journal.sqlite3
  backups/
    pre-restore/
      pre-restore-<UTC timestamp>-<random id>.sqlite3
```

Use restrictive current-user filesystem permissions. Do not place safety copies in the user's export destination or silently upload them elsewhere. The exact OS-specific application-data path remains dependent on the supported-OS decision.

### Creation and verification

- Use SQLite's online backup API to create a consistent snapshot; never use a raw file copy of an active database as the only safety mechanism.
- Write to a temporary file in the same backup directory, flush/sync it, close it, and finalize it to its unique name.
- Reopen the copy independently and require `PRAGMA integrity_check` to return exactly `ok`.
- Require `PRAGMA foreign_key_check` to return no rows.
- Verify the expected application schema/version and compare key table counts with the source snapshot.
- Only mark the safety copy verified after all checks pass.
- If creation or verification fails, abort Full Restore. Do not offer a bypass that proceeds without a verified safety copy.

### Retention recommendation

- Keep the 10 most recent verified automatic pre-restore safety copies.
- Never automatically delete user-created/exported `.izj` files.
- Never delete the only verified safety copy for the current restore attempt.
- Prune older automatic copies only after a newer safety copy is verified and the restore transaction has completed successfully.
- Do not prune during startup recovery or while a restore is in progress.
- A later retention change must not delete files outside the application's dedicated automatic-safety-backup directory.

The count of 10 is a proposed default, not an owner-approved limit.

## 7. Recovery workflow

Provide a recovery screen/state when startup detects a database integrity/open failure or an interrupted operation marker:
- Do not automatically overwrite, delete, or initialize the damaged database.
- Preserve the original database and related SQLite sidecar files for diagnosis until recovery is complete.
- List available verified pre-restore safety copies with timestamp, size, and verification status.
- Let the owner choose a verified safety copy and preview its timestamp/schema/record counts before recovery.
- Restore the selected copy through a staged, verified process and one controlled database transaction or safe database-recovery procedure.
- Verify integrity and foreign keys after recovery before returning to normal use.
- If no verified copy exists, explain the condition and preserve files; do not silently create an empty journal.
- Keep a concise local recovery log with timestamps and outcomes, but never log full trade notes, evidence URLs, or entire backup payloads.

Manual `.izj` import remains available as a separate recovery source. It must pass the same strict validation and Full Restore safety-copy gate.

## 8. Merge behavior

Merge continues to follow D-016, D-021, and D-022:
- Stage all trades and configuration before writes.
- Resolve every conflict explicitly.
- Any unresolved conflict, cancellation, validation error, or write failure cancels the entire merge.
- Apply the selected trade/configuration changes in one SQLite transaction.
- No partial writes; destination-only records/configuration remain.
- The pre-restore safety backup is required for Full Restore, not for ordinary Merge; however, an optional manual export before Merge may be offered only if it does not add friction or change the approved workflow.

## 9. Limits and defensive parsing

Proposed initial defaults, pending owner approval:
- Maximum `.izj` file size: 100 MiB.
- Reject nesting deeper than 64 levels.
- Reject duplicate JSON keys, non-finite numeric values, invalid UTF-8, and malformed UUIDs.
- Bound every collection by its schema-defined maximum or an explicit implementation limit; do not silently truncate records.
- Reject unknown required fields or invalid enum/role values where forward compatibility cannot be guaranteed. Optional extension fields may be preserved only if a documented compatibility rule exists; otherwise reject rather than silently discard.
- Never extract paths or files from an imported backup; the format is a single JSON file.

The exact size/count limits should be tested against realistic maximum journals before release and may be raised deliberately.

## 10. Required user-facing warnings and confirmations

Before export:
- “This backup is not encrypted. Anyone who obtains the file can read its contents.”
- Do not suggest that a checksum protects confidentiality or proves authenticity.

Before Full Restore:
- Show source file name, export time, schema version, and record/configuration counts.
- Show that Full Restore replaces the entire current journal.
- Show the destination's current trade/configuration counts.
- State that a verified safety copy will be created before replacement.
- Require an explicit final confirmation distinct from selecting the file.

Before manual recovery:
- Explain which database state will be replaced and which verified safety copy is selected.
- Never make recovery a silent automatic action.

## 11. Required implementation and test gates

- Deterministic export bytes for identical logical payload/metadata inputs, except explicitly variable export metadata.
- Decimal values round-trip without float conversion or precision loss.
- Checksum mismatch, missing checksum, malformed digest, changed metadata, truncated file, invalid UTF-8, duplicate keys, invalid JSON, unsupported format/schema, and count mismatch all reject before writes.
- A recomputed checksum on maliciously modified content still must pass full schema/semantic validation; checksum is not authenticity.
- Export failure at each write/sync/rename/read-back stage never reports success or leaves a misleading final partial file.
- Safety backup creation/verification failure blocks Full Restore.
- Injected failure at every stage of replacement rolls back to the exact prior logical database state.
- Forced process termination before, during, and immediately after commit results in either the complete old state or complete new state, never a partial mixture.
- Startup recovery never silently initializes an empty journal over an unreadable database.
- Retention never deletes manual exports, unverified files as if verified, or the only safety copy for an active restore.
- Merge all-or-nothing tests remain as specified in D-021/D-022.
- All restore/recovery tests must run on every supported OS once that scope is decided.

## 12. Owner-approved decisions (D-024)

The owner approved all 11 recommendations below as written on 2026-11-25:
1. **Container:** one uncompressed UTF-8 JSON document with `.izj` extension; no ZIP.
2. **Checksum:** SHA-256 over canonicalized envelope fields excluding only the integrity object; checksum is corruption detection, not authentication.
3. **Canonical JSON:** sorted keys, compact separators, UTF-8, no BOM, duplicate-key rejection, finite JSON values only, Decimal values as canonical strings.
4. **Versioning:** separate format version and journal schema version; migrate supported older schemas in staging; reject unsupported newer schemas.
5. **Full Restore:** validate/stage first; verified SQLite online-backup snapshot; replace application rows in one SQLite transaction rather than swapping the live database file.
6. **Safety-copy location:** private application-data directory under `backups/pre-restore/`.
7. **Safety-copy verification:** SQLite integrity check, foreign-key check, schema/version check, and key row-count reconciliation.
8. **Retention:** keep the latest 10 verified automatic pre-restore copies; never auto-delete manual `.izj` exports.
9. **Recovery:** never silently reset an unreadable database; preserve files and offer explicit recovery from a verified safety copy.
10. **Defensive limits:** initial 100 MiB file limit and maximum JSON nesting depth 64, subject to realistic-volume testing.
11. **Warnings:** clearly state backups are unencrypted and readable by anyone who obtains them; require explicit Full Restore confirmation after preview and verified safety-copy creation.

D-024 approves all recommendations in this specification. Approval establishes requirements, not implementation or test completion. Implement and verify them against the test gates in section 11.
