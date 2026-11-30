# Data Model and Database Schema

**Current input-type clarification (D-045, 2026-11-30):** New Concepts use CHECKBOX, NUMBER, or TEXT. TEXT is free-form and reuses the existing nullable text value column. DROPDOWN remains a legacy compatibility type for already-persisted Concepts and historical Trades; it is not offered for new Concept creation. No schema migration is required for TEXT.

**Status:** Physical schema specification based on approved D-007 through D-026 and the source workbook.  
**Implementation status (2026-11-27):** Settings tables (`0001_settings`), Concept/Playbook tables (`0002_concepts_playbooks`), and Trade/Trade–Concept presence/evidence tables (`0003_trade_records`, with draft nullability in `0004_trade_drafts`) are implemented. The baseline Concepts and PB01 are seeded idempotently. Catalog APIs/UI, Trade CRUD APIs, active-only write-boundary validation, historical archived-reference resolution, and the initial API-backed Trade Journal UI are implemented. Phase 06 diagnostics (all-statistics exclusions, warnings, and analysis-specific omissions) are implemented and covered by owner-reported local backend/frontend verification. Owner-reported Windows backend Ruff, focused Trade API tests, and full backend suite passed; the full suite had one expected POSIX-only permission skip. Frontend tests, lint, typecheck, build, and PC desktop/theme acceptance were previously owner-confirmed locally. GitHub Actions remains paused; these are not CI results. Statistical calculations and Dashboard analytics remain later phases.  
**Technology:** SQLite + SQLAlchemy 2 + Alembic.

This document defines the intended relational model across the product. The physical schema includes Settings (`0001_settings`), Concepts/Playbooks (`0002_concepts_playbooks`), and Trade/Trade–Concept presence/evidence links (`0003_trade_records`), with incomplete-draft support in `0004_trade_drafts`. Trade CRUD, reference validation, diagnostics, and the initial Journal UI are implemented. Statistical inclusion and calculations remain Phase 07.

### First-run baseline seed (D-031)

A fresh database must contain the workbook Settings defaults, four Sessions, mistake tags, instrument multipliers, all 16 baseline Concepts C01–C16, and only the one populated baseline Playbook PB01. PB02–PB10 are reserved workbook IDs with blank definition fields and no selected Concept flags; they are not Playbook records and must not be seeded as empty or invented entities. Keep those IDs available for a future authoritative source definition. New user-authored Concepts and Playbooks receive UUIDs. Do not import the three populated starter rows in the workbook Trade Log: the initial Trade collection must contain zero records. The PB01 Concept selections must match the source checkboxes exactly: C01–C09 and C11–C15 selected; C10 and C16 not selected. The written PB01 rule mentioning m15 CHoCH while C10 is unchecked is a source inconsistency; retain both source facts and do not silently reconcile them.

## 1. Modeling principles

1. SQLite is the authoritative local journal store. Browser storage is limited to non-authoritative UI preferences.
2. All primary identities are immutable. Trades use UUIDs. The workbook's baseline Concept IDs C01–C16 and Playbook IDs PB01–PB10 are preserved. New Concepts and Playbooks use UUIDs. There is no product-level count limit for either collection.
3. Relationships use IDs, never editable labels or display order.
4. User-entered financial values and financial settings are losslessly stored as canonical decimal strings in SQLite TEXT columns. Python domain calculations use `Decimal`; never SQLite REAL or Python float for financial values.
5. Trade date and local wall-clock entry time are separate. Do not convert the trade date/time to UTC.
6. Trade order is explicit and stable because equity, drawdown, streaks, and related metrics are order-sensitive.
7. Derived metrics and validation findings are calculated from authoritative inputs and current settings. They are not independently editable or authoritative persisted values.
8. All foreign keys are enabled and checked. Deleting a referenced entity must never silently orphan or cascade-delete trade history.
9. Schema migrations are versioned with Alembic. Each migration must be tested against an empty database and a realistic populated fixture, with rollback/recovery behavior documented.

## 2. Proposed tables

### 2.1 `settings_profile` — one local profile

One row only; use a fixed primary key such as `default`.

| Column | Type | Rules |
|---|---|---|
| id | TEXT PK | Fixed singleton key |
| starting_balance | TEXT | Canonical Decimal; default `10000` |
| pnl_mode | TEXT | `R_ONLY` or `CURRENCY`; default `R_ONLY` |
| assumed_risk | TEXT | Canonical Decimal; default `200` |
| min_trades_playbook | INTEGER | Default 30 |
| min_trades_breakdown | INTEGER | Default 10 |
| max_trades_day | INTEGER | Default 5 |
| max_trades_week | INTEGER | Default 20 |
| plan_followed_threshold | TEXT | Canonical Decimal; default `1` |
| rule_adherence_target | TEXT | Canonical Decimal; default `0.7` |
| losing_streak_alert | INTEGER | Default 3 |
| updated_at | TEXT | Application metadata; ISO-8601 UTC |

All workbook-designated input settings are editable. Validate ranges and types at the domain boundary. Do not silently clamp invalid values.

### 2.2 `session` — four stable session records

Exactly four workbook session records, identified as SESSION01–SESSION04. Their labels and start hours are editable. Hours are local logged hours, integer 0–23. Preserve ascending start-hour order; reject duplicate or out-of-order hours rather than silently sorting user intent.

| Column | Type | Rules |
|---|---|---|
| id | TEXT PK | SESSION01 through SESSION04 |
| name | TEXT | Non-empty editable label |
| start_hour | INTEGER | 0–23; unique and ascending by configured order |
| display_order | INTEGER | Stable order 1–4 |

The four baseline sessions are Asia 0, London 7, New York 13, and After-hours 21.

### 2.3 `mistake_tag` — additive editable string list

| Column | Type | Rules |
|---|---|---|
| normalized_value | TEXT PK | NFC-normalized canonical comparison value |
| display_value | TEXT | Preserved display text |
| display_order | INTEGER | Destination order; new imported values append |

Keep `None` as the reserved first sentinel. Normalize using Unicode NFC and the approved simple-list rules; do not case-fold non-empty user text unless the canonicalization specification explicitly requires it. A trade retains the tag text it was recorded with so later list edits do not rewrite historical input.

### 2.4 `instrument_setting` — symbol-keyed multiplier

| Column | Type | Rules |
|---|---|---|
| symbol_key | TEXT PK | NFC + trim outer whitespace + uppercase |
| display_symbol | TEXT | User-facing spelling |
| value_per_point | TEXT | Canonical positive Decimal |
| display_order | INTEGER | Stable presentation order |

Do not remove punctuation or internal characters from the comparison key. Preserve broker suffixes (for example, `.a`) so distinct broker symbols do not collapse. A trade stores its entered symbol; Currency mode resolves the current multiplier by normalized key. An unconfigured symbol uses multiplier 1 and emits the workbook-defined warning.

### 2.5 `concept` — unbounded concept library

| Column | Type | Rules |
|---|---|---|
| id | TEXT PK | Immutable; C01–C16 for workbook baseline, UUID for new Concepts |
| name | TEXT | Editable, non-empty |
| input_type | TEXT | `CHECKBOX`, `NUMBER`, or `TEXT` for new Concepts; legacy `DROPDOWN` definitions remain readable for compatibility. Defines the Trade-entry value control |
| display_order | INTEGER | Editable ordering; not identity |
| is_archived | INTEGER | Boolean; default false; archived Concepts are hidden from new selections by default |
| created_at / updated_at | TEXT | Application metadata |

The legacy `role` and `required_to_save` Concept columns remain for compatibility with the original catalog and migration history. They are not authoritative after migration 0007; active role and Required-to-save settings live on each `playbook_concept` relationship. The Concept Definition editor edits only name and input type. There is no fixed count limit.

### 2.6 `playbook` — unbounded playbook library

| Column | Type | Rules |
|---|---|---|
| id | TEXT PK | Immutable; PB01–PB10 for workbook baseline, UUID for new Playbooks |
| name | TEXT | Editable, non-empty |
| thesis | TEXT | Editable |
| instruments_timeframes | TEXT | Editable |
| entry_trigger | TEXT | Editable |
| stop_loss_rule | TEXT | Editable |
| target_exit_rule | TEXT | Editable |
| written_rules | TEXT | Editable |
| invalidation | TEXT | Editable |
| display_order | INTEGER | Editable ordering; not identity |
| is_archived | INTEGER | Boolean; default false; archived Playbooks are hidden from new Trade selections by default |
| created_at / updated_at | TEXT | Application metadata |

Performance outputs (trade count, win rate, net P/L, expectancy, profit factor, average adherence, t-stat, verdict) are derived and are not persisted as user inputs. There is no fixed count limit.

### 2.7 `playbook_concept` — Playbook-specific Concept rules

| Column | Type | Rules |
|---|---|---|
| playbook_id | TEXT FK | References `playbook.id` |
| concept_id | TEXT FK | References `concept.id` |
| selected | INTEGER | Boolean; UI label: Used |
| role | TEXT | `REQUIRED`, `ANY_OF`, `TAG`, or `VETO`; scoped to this Playbook |
| required_to_save | INTEGER | Boolean; complete Trades for this Playbook must include the Concept when selected and true |
| PRIMARY KEY | | (`playbook_id`, `concept_id`) |

A Concept may have a different role and Required-to-save setting in every Playbook. Existing rows are retained; migration 0007 copies legacy Concept values into each existing relationship as the initial configuration. A Playbook may have explicit unselected rows so role/required settings survive toggling Used off. Validate all references against the complete staged Concept collection during import.

### 2.8 `trade` — journal records

| Column | Type | Rules |
|---|---|---|
| id | TEXT PK | UUID; immutable and preserved in backups |
| sequence | INTEGER UNIQUE | Explicit log order; positive and deterministic |
| trade_date | TEXT NULL | ISO date only when supplied; later than 2000-01-01. NULL is allowed for an incomplete draft. |
| entry_time | TEXT NULL | Local wall-clock HH:MM; no timezone conversion |
| symbol | TEXT NULL | User-entered symbol text when supplied; NULL is allowed for an incomplete draft. |
| direction | TEXT NULL | `LONG` or `SHORT` when supplied; NULL is allowed for an incomplete draft. Non-NULL values remain enum-constrained. |
| playbook_id | TEXT NULL FK | References `playbook.id` when supplied; NULL is allowed for an incomplete draft. Non-NULL values must resolve to an active Playbook at the Trade write boundary. |
| phase | TEXT NULL | `BACKTEST` or `FORWARD_TEST` when supplied; missing Phase is warning-only and does not exclude the row from statistics. |
| status | TEXT | `TAKEN` or `MISSED`; blank input normalizes to `TAKEN` |
| entry_price | TEXT NULL | Canonical Decimal when supplied; NULL is allowed for an incomplete draft. |
| initial_stop | TEXT NULL | Canonical Decimal when supplied; NULL is allowed for an incomplete draft. |
| exit_price | TEXT NULL | Canonical Decimal when supplied; NULL is allowed for an incomplete draft. |
| size | TEXT NULL | Canonical Decimal; required and >0 in Currency mode |
| fees | TEXT | Canonical Decimal; >=0 |
| mae_price | TEXT NULL | Canonical Decimal |
| mfe_price | TEXT NULL | Canonical Decimal |
| mistake_tag | TEXT NULL | Recorded text; blank/None equivalence follows D-021 |
| notes | TEXT NULL | User-authored text |
| created_at / updated_at | TEXT | Application metadata |

Use CHECK constraints for safe enumerations and non-negative fees where compatible with the domain. Domain validation remains authoritative for direction-aware stop rules and mode-dependent requirements. Do not impose spreadsheet's 1,000-row capacity as an application cap.

### 2.9 `trade_concept_presence` — concepts observed at entry

| Column | Type | Rules |
|---|---|---|
| trade_id | TEXT FK | References `trade.id` |
| concept_id | TEXT FK | References `concept.id` |
| present | INTEGER | Boolean; true rows can be stored sparsely |
| PRIMARY KEY | | (`trade_id`, `concept_id`) |

Unchecked/absent is false, not unknown. Preserve a row only for a checked concept if sparse storage is used. Concept additions must not require altering the `trade` table.

### 2.10 `evidence_link` — five workbook link fields

| Column | Type | Rules |
|---|---|---|
| trade_id | TEXT FK | References `trade.id` |
| evidence_type | TEXT | `WEEKLY_DAILY`, `H4_H1`, `M15`, `ENTRY`, `EXIT` |
| url | TEXT | URL/link only; no embedded image storage |
| PRIMARY KEY | | (`trade_id`, `evidence_type`) |

### 2.11 `app_metadata`

Store only required application metadata such as schema-compatible format markers or local initialization state. Do not store passwords, encryption keys, telemetry identifiers, or unnecessary personal data.

## 3. Relationships

- One settings profile has four sessions, many mistake tags, and many instrument settings.
- One Playbook selects many Concepts through `playbook_concept`.
- One Trade references exactly one Playbook.
- One Trade may mark many Concepts present through `trade_concept_presence`.
- One Trade may have zero to five evidence links.
- Concept and Playbook IDs are immutable and independent of names/order.

## 4. Calculation and historical-edit semantics

The workbook references the current Settings and Playbooks configuration when calculating its rows; it does not maintain per-trade snapshots of old settings, concept roles, or playbook definitions. Preserve that behavior:

- Editing a setting recalculates affected historical trade metrics and dashboard outputs using the current setting.
- Renaming a Concept changes its displayed name in historical reports but does not change its ID or trade links.
- Changing a Concept's assigned role affects adherence and plan-followed calculations for historical trades under the current role.
- Editing a Playbook's selected Concepts or rule text affects calculations/reporting for all trades that reference that Playbook, using the current configuration.
- Do not introduce configuration version history or per-trade snapshots in the initial product; that would change workbook semantics and requires separate owner approval.

## 5. Ordering and import/merge invariants

- Trade `sequence` is independent of UUID and timestamps.
- Existing destination trades retain their sequence during Merge. New imported trades append in source-import order. An existing same-UUID trade retains its destination position (D-021).
- Settings lists preserve destination order; imported new simple-list values append in imported order (D-022/D-025).
- Concepts and Playbooks preserve their IDs and destination order; newly imported entities append in imported order. Same-ID differing content requires field-level choice.
- Full Restore restores the imported sequence/order exactly.
- All staged relationships must resolve before writes. Use foreign keys and validate references before applying the single atomic Merge transaction.

## 6. Integrity and indexes

- Enable `PRAGMA foreign_keys=ON` for every SQLite connection.
- Run `PRAGMA integrity_check` and `PRAGMA foreign_key_check` in backup/restore verification.
- Index `trade.sequence` (unique), `trade.trade_date`, `trade.playbook_id`, `trade.symbol`, `trade.phase`, `trade.status`, `playbook_concept.concept_id`, and `trade_concept_presence.concept_id`.
- Use explicit transactions for every multi-entity write.
- Avoid cascading deletion of trade or configuration history.
- Apply Alembic migrations transactionally where SQLite supports the operation; test rebuild-table migrations explicitly.

## 7. Approved Concept/Playbook archive lifecycle (D-026)

The owner approved archive-only removal for both Concepts and Playbooks. Archiving changes active-selection availability, not historical identity or data:

- Concepts and Playbooks have an `is_archived` boolean, default false. Archiving must not delete or rewrite the entity, its stable ID, or its relationships.
- Archived Concepts are hidden from new Trade concept selections and new Playbook concept selections by default. Existing trade-presence records and Playbook–Concept relationships remain intact.
- Archived Playbooks are hidden from new Trade Playbook selections by default. Existing trades retain their Playbook references.
- Historical records continue to display archived names/references with a clear archived indicator.
- Archived Concepts continue to participate in adherence and other calculations for historical Playbooks that reference them. A user may explicitly remove the relationship by editing the Playbook; archiving alone does not remove it.
- Historical analytics continue to include valid trades and their archived Playbook/Concept references under the workbook's current-configuration calculation semantics.
- No permanent-delete action is exposed in the initial product. Foreign-key and relationship protections remain in force.

The `is_archived` columns, archive/restore APIs, and catalog UI are implemented. API regression tests verify that archiving preserves IDs and existing relationships, archived Concepts cannot be newly selected, and an already-selected archived Concept can be retained or explicitly removed through a Playbook edit. Trade selection integration, historical archived indicators, and Trade-presence persistence are also implemented and covered by Phase 06 API/UI regressions.

## 8. Implementation gates not settled by this schema

- Supported operating systems and packaging/installer target remain undecided.
- The workbook has two `_xlfn` formulas: Dashboard M13 uses MAXIFS and Dashboard J14 uses MINIFS. The application must independently implement and test their intended filtered maximum/minimum behavior rather than depend on Excel at runtime.
- Independent hand-calculable reference vectors must be completed and executed before calculation parity can be claimed.
- Exact Phase values are Backtest and Forward test; Status values are Taken and Missed. These are workbook validation lists, not Settings-managed lists.
- D-017 and D-031 require a zero-trade initial journal with the complete workbook baseline configuration seeded on first run: Settings, four Sessions, mistake tags, Concepts C01–C16, and the only populated Playbook PB01 with its source-defined fields and selected Concept relationships. PB02–PB10 are blank reserved IDs, not Playbook records. No sample/partial Trade Log rows are imported. 'Empty journal' means no trade history, not an empty configuration library. Seed content must be verified against the authoritative workbook before implementation.



### Incomplete Trade drafts (D-034)

- Trade records may be saved while incomplete. Missing date, symbol, direction, Playbook, entry price, initial stop, and exit price are stored as SQL NULL; do not invent placeholders.
- Those seven fields are required for statistical eligibility. A row missing any one is excluded from statistics until completed.
- Missing Phase is warning-only and does not independently exclude an otherwise complete row.
- Blank Status normalizes to TAKEN; blank Fees/Slippage normalizes to Decimal zero.
- NULL Playbook is permitted for an incomplete draft. Any supplied unknown or archived Playbook/Concept reference remains invalid at the Trade write boundary.
- Concept-presence tags remain independent of Playbook selected Concepts; extra tags are valid.
- This schema change does not implement the eligibility evaluator or calculations. Calculation behavior remains Phase 07.
- Migration 0004 is forward-only while incomplete drafts exist; downgrade refuses rather than fabricating values or losing draft data.


## Phase 07 Concept archive interval timestamp — 2026-11-27

Added nullable `concept.archived_at` through Alembic migration `0005_concept_archive_timestamp`. It records the UTC ISO timestamp when a Concept enters its current archived interval; repeated archive requests preserve the original timestamp, and restoring an archived Concept clears it. Existing archived Concepts are assigned the migration timestamp as a conservative boundary: existing Trades remain historical, while Trades created after migration are within the known archived interval. Existing active Concepts retain `archived_at = NULL`. Concept API reads and archive/restore responses expose the field. This is timestamp infrastructure for D-033; the adherence calculation and historical/new-Trade interval classification remain pending implementation and owner verification. No CI was triggered; continue only on `phase-07`.


## 2026-11-27 — Concept archive timestamp verification

The owner reports that the migration/schema regression tests and full backend suite passed on Windows 10 at `phase-07` HEAD `a98b8029f10a435cff16fd6d417273782f2313fd`. The full suite had one expected skip for POSIX-only permission semantics (`backend/tests/test_database_paths.py:72`). This is local owner-reported verification, not CI. The `archived_at` column lifecycle and migration boundary are verified by the reported test run; D-033 adherence behavior is not implemented by this schema change.


## D-043 — Concept input definitions (approved; implementation pending)

The owner approved persisted Concept input definitions. Extend concept with input_type (CHECKBOX, NUMBER, or DROPDOWN), required_to_save (non-null boolean), and ordered Dropdown options. Prefer a normalized child table keyed by Concept ID and option position/value rather than an opaque JSON string. Existing Concepts migrate to CHECKBOX, false, and no options. Do not change IDs, display order, roles, archive timestamps, PlaybookConcept rows, TradeConceptPresence rows, or historical Trade references.

TradeConceptPresence currently stores boolean present per Concept/Trade. Add a nullable textual value (or equivalent additive representation) for Number/Dropdown values while preserving present and existing checkbox rows. Do not invent values for historical records. Dropdown values must match the Concept's current options. Required-to-save validation must preserve incomplete-draft behavior and be covered by regression tests. Implementation status: pending; this is an approved design constraint, not evidence of a completed migration.


## D-043 implementation status — authored, verification pending

Migration 0006 is authored as an additive SQLite migration:
- concept.input_type: non-null text, default CHECKBOX.
- concept.required_to_save: non-null boolean, default false.
- concept_option: normalized ordered options keyed by Concept ID and position, with per-Concept value uniqueness.
- trade_concept_presence.value: nullable text for Number/Dropdown values; the existing present flag remains unchanged.

Existing Concepts receive CHECKBOX/false/no-options defaults. Existing Trade presence and PlaybookConcept rows are preserved; no historical values are invented. Input type cannot change after a Concept has any Trade presence row, and a Dropdown option used by a Trade cannot be removed. This protects historical input meaning. No migration execution or regression result is claimed yet.
