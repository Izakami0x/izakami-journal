# Local API Contracts

**Current Concept input contract (D-045, 2026-11-30):** New Concept definitions use CHECKBOX, NUMBER, or TEXT. TEXT is free-form. DROPDOWN remains a legacy compatibility type only; existing Dropdown Concepts and their saved options/Trade values continue to work. Do not offer Dropdown for newly created Concepts. See D-045 in DECISIONS.md.


**Status:** Implemented contract for Settings, Concept/Playbook catalog APIs, Trade CRUD, Phase 06 Trade diagnostics, and Phase 07 Dashboard aggregates. 
**Date:** 2026-11-25  
**Authority:** Product requirements and approved decisions D-025, D-026, and D-031.  
**Runtime:** FastAPI, same-origin local service, loopback-only.

This document records the API behavior implemented in `backend/app/main.py`, `backend/app/catalog.py`, `backend/app/trade_references.py`, and `backend/app/trades.py`. Owner reports the Trade API regression module, full backend test suite, and backend Ruff passed locally after the MAE/MFE diagnostic implementation. The initial Trade Journal UI also passed owner-reported frontend tests, lint, typecheck, build, and manual desktop/theme acceptance. These are local results, not CI. Phase 07 statistical calculations and Dashboard aggregate APIs are implemented. The `GET /api/dashboard/aggregates` contract is documented in the Phase 07 sections below; Dashboard rendering and filter controls are Phase 08.

## General behavior

- JSON request/response bodies.
- The backend is authoritative for validation, identity generation, ordering, persistence, and archive state.
- Unknown request fields are rejected by the Pydantic input models.
- Validation failures return HTTP 422; missing Concept/Playbook IDs return HTTP 404.
- New Concepts and Playbooks receive server-generated UUIDs. Clients cannot choose or mutate an entity ID.
- Baseline IDs C01–C16 and PB01 remain stable. PB02–PB10 are not seeded because the workbook leaves their definitions blank.
- There is no fixed Concept or Playbook count limit.
- Concepts and Playbooks have no permanent-delete endpoint; they remain archive/restore-only. D-056 adds permanent deletion for individual Journal Trades through `DELETE /api/trades/{trade_id}`.

## Concepts

### `GET /api/concepts`

Returns all Concepts, including archived records. Each item contains. Add `?active_only=true` to return only non-archived Concepts; this is the intended source for new selection controls.

- `id`, `name`, `display_order`, `is_archived`, `input_type`, and ordered `options` (empty for Checkbox, Number, and Text; populated only for legacy Dropdown Concepts).
- Legacy `role` and `required_to_save` fields remain in some Concept responses for compatibility, but are not authoritative for Playbook or Trade behavior. Read those values from each Playbook's `concept_rules`.

The caller must use `is_archived` to distinguish active entries from archived historical references. New selection controls should offer active Concepts by default.

### `POST /api/concepts`

Creates a Concept. The active Concept Definition editor sends `name` and `input_type` (`CHECKBOX`, `NUMBER`, or `TEXT`). Text values are free-form strings entered on the Trade. Legacy `DROPDOWN` definitions remain readable and supported for historical Trades; their options continue to use the compatibility options endpoint below, but new Concepts cannot be created as Dropdowns through the active UI. Legacy `role` and `required_to_save` request fields are accepted for compatibility but do not configure any Playbook rule. The name is trimmed and must not be empty. The server assigns a UUID, appends display order after the current maximum, and initializes the Concept as active. Returns HTTP 201 and the created record.

### `PATCH /api/concepts/{concept_id}`

Partially updates the Concept Definition's `name` and/or `input_type`. At least one field is required. The ID and display order are not mutable through this endpoint. Archived Concepts may be edited; their identity and references remain unchanged. Legacy `role` and `required_to_save` fields are not active Playbook settings; use the Playbook relationship contract.

### `PUT /api/concepts/{concept_id}/options`

Updates a Dropdown Concept's ordered options list using `{ "options": ["London", "New York"] }`. Values are trimmed, non-empty, unique, and stored in submitted order. Options are rejected for Checkbox/Number/Text Concepts. A value already used by a Trade cannot be removed. This endpoint remains available only for pre-existing legacy Dropdown Concepts; it is not offered for new Concepts.

### `PUT /api/concepts/order`

Reorders the complete Concept collection. Request body: `{ "ordered_ids": ["C02", "C01"] }`. The list must contain every existing Concept ID exactly once, including archived Concepts. The backend assigns consecutive display-order values starting at 1. Incomplete, duplicate, or unknown ID sets are rejected; IDs cannot be created, removed, or remapped through reordering.

### `POST /api/concepts/{concept_id}/archive` and `POST /api/concepts/{concept_id}/restore`

Set the archive flag to true or false. These actions do not delete the Concept or alter any Playbook–Concept relationship. Restoring makes it available for new selections again. Both return the updated Concept record.

## Playbooks

### `GET /api/playbooks`

Returns all Playbooks, including archived records. Each item contains the authored fields, `display_order`, `is_archived`, backward-compatible `selected_concept_ids`, and `concept_rules` with each relationship's `concept_id`, `used`, `role`, and `required_to_save`. Add `?active_only=true` to return only non-archived Playbooks; this is the intended source for new Trade selections. Selected IDs include existing selected relationships even when their Concept is archived; this preserves historical configuration and permits explicit removal through a later edit.

### `POST /api/playbooks`

Creates a Playbook. Required request field: non-empty `name`. Optional authored text fields default to empty strings:

- `thesis`
- `instruments_timeframes`
- `entry_trigger`
- `stop_loss_rule`
- `target_exit_rule`
- `written_rules`
- `invalidation`

`selected_concept_ids` defaults to an empty list for compatibility. The preferred `concept_rules` list assigns `concept_id`, `used`, `role`, and `required_to_save` per Playbook. If both fields are supplied, `concept_rules` is authoritative. IDs must be unique and refer to existing Concepts; archived Concepts cannot be newly marked used. Unspecified relationships default to Used=false, Role=TAG, and Required-to-save=false. The server assigns a UUID, appends display order, initializes the Playbook as active, and stores the submitted relationship configuration. Returns HTTP 201.

### `PUT /api/playbooks/order`

Reorders the complete Playbook collection. The `ordered_ids` list must contain every existing Playbook ID exactly once, including archived Playbooks. The backend assigns consecutive display-order values starting at 1. Incomplete, duplicate, or unknown ID sets are rejected.

### `PATCH /api/playbooks/{playbook_id}`

Partially updates authored text fields and/or `concept_rules` (preferred) or backward-compatible `selected_concept_ids`. At least one field is required. A supplied name must not be empty; supplied text fields cannot be null. If both relationship fields are omitted, existing relationships are unchanged. When `concept_rules` is supplied, it is authoritative; omitted relationship rows remain unchanged.

When the relationship list is supplied:
- Duplicate IDs and unknown IDs are rejected.
- Active Concepts may be selected.
- An archived Concept may remain selected only if it was already selected by this same Playbook before the update. This permits unrelated edits without breaking the historical relationship.
- An archived Concept cannot be newly selected. The owner may remove an existing archived relationship explicitly by omitting its ID from the submitted selection list.
- Relationship flags are rewritten atomically with the Playbook edit; false selections are retained as explicit false rows for the current Concept collection.

### `POST /api/playbooks/{playbook_id}/archive` and `POST /api/playbooks/{playbook_id}/restore`

Set the archive flag to true or false. These actions preserve the Playbook, all Concept relationships, and its stable ID. Archived Playbooks remain readable for historical references but must be excluded from new Trade Playbook selections by default.

## Archive semantics and future Trade integration

D-026 requires archive-only removal:

- Archived Concepts and Playbooks remain in storage and retain stable identity.
- Existing Playbook–Concept relationships remain intact when either entity is archived.
- Archived Concepts remain part of historical Playbook calculations unless the owner explicitly removes the relationship by editing the Playbook.
- Archived Playbooks and Concepts remain available for historical display with an archived indicator.
- No hard-delete endpoint is provided.
- Future Trade selection APIs/UI must exclude archived entities by default while allowing historical records to resolve and display them.

Trade creation, historical reads, and the Trade Journal UI are implemented in Phase 06. Owner-reported focused/full frontend tests, lint, typecheck, build, and PC desktop/theme acceptance passed locally; calculations remain Phase 07.


## Trade selection and historical reference resolution

These endpoints establish the catalog-reference boundary for the future Trade workflow. They do not create, edit, or retrieve Trade records.

### `GET /api/trade-options`

Returns the active catalog entities available when starting a new Trade:

- `concepts`: active Concept `id`, `name`, `display_order`, `is_archived`, `input_type`, and ordered `options`. The catalog-only Role placeholder is Tag; actual Role and Required-to-save values come from the selected Playbook's `concept_rules`.
- `playbooks`: active Playbook `id`, `name`, `display_order`, and `is_archived`.

Archived entities are excluded. The endpoint uses stable IDs; display order is presentation metadata only.

### `POST /api/trade-references/resolve`

Resolves the references already stored by a historical Trade, including archived entities. Request:

```json
{
  "playbook_id": "PB01",
  "concept_ids": ["C01", "C02"]
}
```

- The Playbook and every Concept are resolved by immutable ID.
- Archived entities are valid historical references and are returned with `is_archived: true`.
- Current names and display-order values are returned; a rename or reorder does not change the stored identity. Role and Required-to-save are resolved from the selected Playbook relationship only when that Concept is Used; otherwise the reference is treated as an extra Tag.
- The Concept response preserves the order of the submitted ID list. It does not imply a product-level concept ordering rule.
- Unknown IDs and duplicate Concept IDs are rejected with HTTP 422. Unknown Playbook IDs are also rejected with HTTP 422.
- Extra request fields are rejected.

This resolver is for historical display/reference integrity, not authorization to create a new Trade using archived entities. New Trade creation must validate submitted references against the active selection policy. Trade record APIs and persistence workflows are implemented. The Journal UI in `frontend/src/TradePage.tsx` has passed owner-reported frontend tests, lint, typecheck, build, and PC desktop/theme acceptance locally.


## Acceptance traceability

See [Trade Reference Acceptance Matrix](TRADE_REFERENCE_ACCEPTANCE_MATRIX.md) for the boundary between selection/resolution and Trade create/read/update workflows. The resolver is not a write authorization mechanism; Trade writes independently validate active references. The matrix also records the workbook-defined distinction between Playbook rule relationships and extra Concept tags, plus the owner-approved D-033 rule: an archived Concept retained by an active Playbook is excluded from the adherence denominator for new Trades until restored or explicitly removed from the Playbook. Historical calculations continue to follow D-026. Runtime calculation implementation and regression coverage remain assigned to Phase 07.


## Trade draft persistence contract — approved, implementation in progress (D-034)

- Missing trade date, symbol, direction, Playbook, entry price, initial stop, exit price, or Phase may be stored as NULL in an incomplete draft. Do not substitute fake values.
- A record missing any of the seven workbook-required-for-statistics core fields (date, symbol, direction, Playbook, entry, initial stop, exit) is excluded from statistics. Eligibility must be derived independently of database nullability.
- Missing Phase is warning-only and does not independently exclude an otherwise complete record.
- Blank Status defaults to TAKEN; blank Fees/Slippage defaults to decimal 0.
- D-020 remains binding: dates are date-only and later than 2000-01-01; decimal values are JSON strings parsed losslessly as Decimal; fees are non-negative; entry time is separate local wall-clock time.
- Non-empty invalid enum values, malformed values, unknown IDs, and archived IDs supplied for a new/changed Trade are rejected. NULL is permitted for an incomplete draft; it is not a bypass for invalid non-NULL references.
- Historical reads resolve exact persisted IDs, including archived references, and preserve extra Concept-presence tags outside Playbook selections.

The database migration and model permit incomplete draft persistence. The Trade CRUD API and initial Journal editor/list UI are implemented. Statistical eligibility and calculations remain Phase 07 work.


## Trade record CRUD API — initial backend slice

The following endpoints persist Trade rows and their independent Concept-presence and evidence-link children. They do not calculate P/L, R, adherence, warnings, or workbook statistics.

### `POST /api/trades`

Creates a Trade or an incomplete draft. The request accepts the workbook input fields:

- `trade_date`, `entry_time`, `symbol`, `direction`, `playbook_id`, `phase`, and `status`.
- `entry_price`, `initial_stop`, `exit_price`, `size`, `fees`, `mae_price`, and `mfe_price`.
- `mistake_tag` and `notes`.
- `concept_ids`: IDs of Concepts marked present on this Trade. This list is independent of the selected Concept relationships on the Playbook; extra tags are valid.
- `evidence_links`: object keyed by `WEEKLY_DAILY`, `H4_H1`, `M15`, `ENTRY`, or `EXIT`, with HTTP(S) URL string values.

The server assigns an immutable UUID and the next positive journal sequence. A missing/blank Status becomes `TAKEN`; missing/blank Fees becomes decimal string `"0"`. Optional and workbook-incomplete inputs are stored as SQL NULL; no placeholder values are fabricated. A NULL Playbook is permitted for a draft.

### `GET /api/trades` and `GET /api/trades/{trade_id}`

List returns records in ascending stable journal sequence. Detail returns one persisted record; an unknown ID returns HTTP 404.

Responses include the stored Trade fields, `concept_ids`, resolved `concepts` and `playbook` metadata, `evidence_links`, and:

```json
{
  "draft": {
    "is_incomplete": true,
    "missing_required_fields": ["date", "symbol", "direction", "playbook", "entry_price", "initial_stop", "exit_price"]
  }
}
```

The draft indicator reports only whether the seven D-034 core fields are missing. It is **not** a full workbook statistical-eligibility result. Stop-side validity, Currency P/L size requirements, all formula exclusions, warning diagnostics, and calculations must not be inferred from `draft.is_incomplete`.

Historical reads resolve the IDs actually persisted on the Trade and return current catalog labels plus `is_archived` flags. Archived references remain readable. A missing Playbook on an incomplete draft is returned as `null`.

### `PATCH /api/trades/{trade_id}`

Updates only supplied scalar fields. Omitted fields remain unchanged. If `concept_ids` is supplied, it replaces the complete presence-tag collection; if `evidence_links` is supplied, it replaces the complete evidence-link collection. Explicit empty arrays/objects clear those collections. Unknown Trade IDs return HTTP 404.

### `DELETE /api/trades/{trade_id}` — D-056

Permanently deletes the identified Trade and its owned `trade_concept_presence` and `evidence_link` rows in one transaction. Shared Concepts, Playbooks, their relationships, and other Trades are not modified. The response is `{"deleted": true, "id": "<trade_id>"}`; an unknown ID returns HTTP 404. Deletion is irreversible through the Journal UI and removes the Trade from subsequent Journal lists and calculated populations. Import/merge absence does not issue or propagate a deletion.

For newly assigned or changed references, the write boundary rejects unknown IDs and archived Concepts/Playbooks with HTTP 422. Existing archived references may remain attached to an existing Trade and are allowed when an update leaves those references unchanged. Concept-presence tags are not constrained by the Playbook's selected Concepts.

### Input validation boundary

- Decimal fields must be JSON strings. Values are canonicalized losslessly using the shared Decimal policy; no binary float conversion or display rounding occurs.
- Entry/stop/exit and size must be non-negative when supplied; Fees must be non-negative; MAE/MFE must be greater than zero when supplied.
- Date must be date-only ISO `YYYY-MM-DD` and strictly later than 2000-01-01. Entry time is separate local `HH:MM`; no UTC conversion occurs.
- Direction, Phase, and Status accept only the supported enum values (case-normalized); blank Status becomes `TAKEN`. Blank Phase remains NULL and is warning-only under the workbook.
- Unknown request fields, malformed evidence URLs, duplicate Concept IDs, invalid enums, and malformed numeric/date/time values are rejected with HTTP 422.
- This API slice does not implement statistical eligibility evaluation, calculation formulas, or dashboard aggregation. Those remain separately scoped and tested work.


## Trade Journal UI — initial implementation

The initial Journal workspace is implemented in `frontend/src/TradePage.tsx` and mounted from the Journal navigation area. It consumes `GET /api/trades`, `GET /api/trade-options`, and `GET /api/settings`; writes new entries with `POST /api/trades`; and edits persisted entries with `PATCH /api/trades/{trade_id}`.

- The editor covers workbook input fields, configured mistake tags, independent Concept-presence checkboxes, and the five evidence-link slots.
- Active-only Playbook and Concept options come from `/api/trade-options`. An already-persisted archived Playbook/Concept is shown with an archived indicator and retained by stable ID; the user can replace an archived Playbook with an active one or remove an archived Concept tag, but cannot newly select archived entities.
- Incomplete entries can be saved without fabricated values. The list labels the API's seven-core-field draft indicator and explicitly warns that it is not the complete statistical-eligibility evaluator.
- Backend validation errors are surfaced without clearing the editor. Search is presentation-only and does not alter backend records or statistics.
- The UI uses the approved desktop list-left/editor-right split view and stacks editor-first at narrower widths. The owner confirmed desktop workflow, dark/light theme, keyboard navigation, focus restoration, incomplete-draft persistence, and visible validation feedback. Mobile/narrow-screen compatibility is out of scope by owner direction; no NVDA result is claimed.
- The editor presents saved-record exclusions, warnings, and analysis-specific omissions separately, identifies each affected field/record, and explicitly distinguishes warnings from exclusions.

Owner reports focused frontend tests, lint, typecheck, the full frontend suite, and production build passed locally. The MAE/MFE follow-up changed backend code only; owner reports the Trade API module, full backend suite, and Ruff passed after that change. These are local owner-reported results, not CI.


## Trade record diagnostics — Phase 06 contract (approved 2026-11-27)

Trade list and detail responses expose a deterministic `diagnostics` object derived from the persisted Trade and current Settings/catalog configuration:

- `exclusions`: workbook AM-validity conditions that exclude the record from all statistics (missing required core fields, stop equal/wrong-side, unresolved Playbook, or missing/non-positive Size in Currency mode).
- `warnings`: non-excluding workbook data-quality conditions (missing Phase, unconfigured Currency-mode symbol with multiplier fallback 1, Playbook with no required rules, fewer than four evidence links across WEEKLY_DAILY/H4_H1/M15/ENTRY, and source-verified MAE/MFE inconsistency checks).
- `analysis_omissions`: conditions that omit a record from one analysis only; missing Entry time omits time-of-day analysis and does not exclude the record elsewhere.

Each item contains a stable `code`, affected `field` (nullable), user-facing `message`, `severity`, and `scope`. Return all applicable items, not just the workbook's first-match Data Check message. Keep the existing `draft` object for backward compatibility; it is not an eligibility result.

Diagnostics are informational and must not prevent saving or editing incomplete drafts. The Phase 06 API does not calculate metrics or decide aggregate populations. Phase 07 consumes these classifications and owns statistical inclusion and calculations.

**MAE/MFE diagnostics:** the API emits independent warning diagnostics when the source-workbook comparisons are met: Long MAE > MIN(Entry, Exit); Short MAE < MAX(Entry, Exit); Long MFE < MAX(Entry, Exit); Short MFE > MIN(Entry, Exit). Comparisons are strict, so equality at the boundary is accepted. Each check requires its excursion value, Entry, Exit, and valid direction. These warnings do not create exclusions. See `WORKBOOK_FORMULA_AUDIT.md`.


## Phase 06 verification status — 2026-11-27

The owner reports the following local checks passed after the defensive unresolved/resolved Playbook classifier regression: backend Ruff, the Trade API regression module, and the full backend test suite, with one expected Windows skip for POSIX-only permission semantics. The earlier frontend verification remains applicable because the MAE/MFE follow-up did not change frontend source: focused TradePage/App tests, full frontend suite, lint, typecheck, and production build were reported passed. Manual desktop workflow and both themes were owner-confirmed. Full transcripts, exact counts for the latest backend run, runtime versions, working-tree state, and tested HEAD SHA were not supplied. These results are not CI. The formal Phase 06 exit audit subsequently passed; see `PHASE_06_EXIT_AUDIT.md`. Phase 07 calculations are not implemented.


### Defensive Playbook regression verification — 2026-11-27

The owner reports backend Ruff, the focused Trade API regression module, and the full backend suite passed after the direct unresolved/resolved Playbook classifier regression was added. The full suite had one expected Windows skip at `backend/tests/test_database_paths.py:72` (`POSIX permission semantics only`). This is owner-reported local evidence, not CI; exact counts, versions, working-tree state, and tested SHA were not supplied. The Phase 06 diagnostic exclusion-coverage gate is closed. The final Phase 06 exit audit remains separate; Phase 07 calculations are not implemented.


### Phase 06 API acceptance closure — 2026-11-27

The Phase 06 exit audit passed. The Trade CRUD and diagnostic API contract is implemented and covered by owner-reported local backend verification: Ruff, focused Trade API module, and full backend suite passed, with one expected Windows skip for POSIX-only permission semantics. This is not CI; exact pass counts, versions, working-tree state, and tested SHA were not supplied. Phase 07 consumes the diagnostic classifications and owns statistical inclusion and calculations.



## Phase 07 Trade calculation response extension

Trade create/list/detail/update responses derive calculation output from the persisted Trade, current Settings, and current instrument configuration. No derived calculation fields are accepted in write requests or persisted.

Each Trade response now includes:

```json
{
  "statistical_eligibility": {
    "all_statistics": true,
    "time_of_day": false
  },
  "calculation": {
    "risk_per_unit": "5",
    "risk_amount": "200",
    "gross_pl": "400",
    "net_pl": "400",
    "r_multiple": "2",
    "outcome": "WIN",
    "value_per_point": null
  }
}
```

- `all_statistics` is based only on an empty Phase 06 `diagnostics.exclusions` list; warnings do not exclude.
- `time_of_day` also requires that no `time_of_day` analysis omission exists.
- `calculation` is null for excluded records; the record remains in the journal.
- All Decimal outputs are exact strings with no display rounding. `value_per_point` is null in R-only mode and the configured/fallback multiplier in Currency mode.
- The output is recalculated on serialization from current Settings and instrument configuration; it is not persisted.
- Existing CRUD inputs, stable journal order, draft metadata, and diagnostics remain unchanged. This extension is not an aggregate or Dashboard API.


## Phase 07 Concept archive interval timestamp — 2026-11-27

Added nullable `concept.archived_at` through Alembic migration `0005_concept_archive_timestamp`. It records the UTC ISO timestamp when a Concept enters its current archived interval; repeated archive requests preserve the original timestamp, and restoring an archived Concept clears it. Existing archived Concepts are assigned the migration timestamp as a conservative boundary: existing Trades remain historical, while Trades created after migration are within the known archived interval. Existing active Concepts retain `archived_at = NULL`. Concept API reads and archive/restore responses expose the field. This is timestamp infrastructure for D-033; the adherence calculation and historical/new-Trade interval classification remain pending implementation and owner verification. No CI was triggered; continue only on `phase-07`.


## 2026-11-27 — Concept archive timestamp verification

Owner-reported Windows 10 tests passed at `phase-07` HEAD `a98b8029f10a435cff16fd6d417273782f2313fd`, including the Concept archive lifecycle and Trade schema/migration regressions plus the full backend suite. The full suite reports one expected skip for POSIX-only permission semantics (`backend/tests/test_database_paths.py:72`). This verifies the `archived_at` API lifecycle behavior covered by those tests; it does not imply that adherence calculations or D-033 Trade classification are implemented. This is local evidence, not CI.


## Phase 07 Trade adherence response — authored 2026-11-27

Trade create/list/detail/update responses now include an `adherence` property when the Playbook reference resolves; it is `null` when no Playbook is assigned or resolved. The object contains:

| Field | Type | Meaning |
|---|---|---|
| `rules_required` | integer | Selected Required concepts plus one when one or more active Any-of concepts exist. |
| `rules_met` | integer | Present selected Required concepts plus one when any active Any-of concept is present. |
| `rule_adherence` | decimal string or null | Rules met / rules required; null when there are no required rules. |
| `veto_count` | integer | Present selected Veto concepts in the Trade's active rule set. |
| `extra_concept_count` | integer | Present concepts not selected by the Playbook. |
| `plan_followed` | boolean | Threshold met, no veto, and mistake tag blank or `None`. |

D-033 archive interval classification uses the persisted Trade creation timestamp and Concept archive timestamp. This field is derived during serialization and is not persisted. The implementation and regression tests are authored but not owner-verified; no frontend/Dashboard presentation is claimed. GitHub Actions remains paused.


## Phase 07 adherence API verification — 2026-11-27

The owner reports backend Ruff, focused calculation tests, focused Trade API tests, and the full backend suite passed on Windows 10 at exact `phase-07` HEAD `82f2c1f70efa884fa379e528b96142686c39b9f2`. The Trade `adherence` response and D-033 Trade-created-at versus Concept-archived-at behavior, including restore recalculation, are locally verified by the reported regression run. One expected full-suite skip is the POSIX-only permission test at `backend/tests/test_database_paths.py:72`. This is owner-reported local evidence, not CI; GitHub Actions remains paused.



## Phase 07 core Dashboard aggregate API — authored 2026-11-27

### `GET /api/dashboard/aggregates`

Returns the current core aggregate metric set for persisted Trades after applying the workbook's combined Dashboard filter population and Phase 06 statistical eligibility.

Optional query parameters:

| Parameter | Meaning |
|---|---|
| `playbook_id` | Stable Playbook ID; omitted means all Playbooks. |
| `from_date` | Inclusive ISO `YYYY-MM-DD` lower date bound. |
| `to_date` | Inclusive ISO `YYYY-MM-DD` upper date bound. |
| `phase` | `BACKTEST` or `FORWARD_TEST`; omitted means all phases. |
| `status` | `TAKEN` or `MISSED`; omitted means both statuses. |

All supplied filters combine. This matches the workbook's `tl_inc` population for the core profitability/edge, risk/reward, execution/behavior, plan-followed, adherence-band, and mistake-tag-cost sections. From/To are inclusive. Reversed date ranges and unsupported Phase/Status values return HTTP 422. Playbook filtering uses the stable ID, not a mutable display name.

The service queries in ascending persisted Trade `sequence`, reuses the existing Trade serialization path for current Settings, Phase 06 diagnostics, and calculations, and includes only records whose `statistical_eligibility.all_statistics` is true. Warnings and time-of-day-only omissions do not exclude a Trade from this core population. The response contains normalized `filters`, `eligible_trade_count`, and `metrics`. Decimal outputs are strings without display rounding; empty-population rates/averages and undefined recovery factor are null; profit factor retains the workbook's `no losses` and en-dash special states.

This endpoint does not yet implement the workbook's date-range-only Playbook comparison, Phase comparison, or Taken-vs-Missed populations, nor the remaining symbol/direction/concept/session/day/hour breakdowns or Dashboard UI. Those populations must remain separate rather than inheriting the full `tl_inc` filter set. The API implementation and regression tests are owner-verified locally on Windows 10 at exact HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`; backend Ruff, focused Trade API tests, and the full backend suite passed with one expected POSIX-permission skip. GitHub Actions remains paused.


## Phase 07 core Dashboard aggregate API — owner verification — 2026-11-27

## Phase 07 persisted Trade aggregate API — owner verification — 2026-11-27

The owner reports that the Windows 10 PowerShell verification passed at exact `phase-07` HEAD `39b5ec5fce2e9f28051b8544dd9cdbd32da6feb0`:

- `python -m ruff check backend` — PASS.
- `python -m pytest backend/tests/test_trades_api.py -v` — PASS.
- `python -m pytest backend/tests -v` — PASS, with one expected skip.

Expected skip: `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This is platform-specific and expected on Windows; it is not a failure. The run verifies the persisted `GET /api/dashboard/aggregates` service/route and its API regressions, including combined filters, statistical eligibility, persisted sequence order, and aggregate outputs. Exact pass counts and Python/Ruff/pytest versions were not supplied. This is owner-reported local verification, not GitHub Actions CI; CI remains paused and was not triggered.

The core persisted aggregate API verification gate is now closed. Phase 07 remains in progress: remaining workbook Dashboard metric families, date-range-only comparison populations, per-entity breakdowns, and related acceptance work remain outstanding; Dashboard rendering remains Phase 08. Continue only on `phase-07`; do not modify other branches, merge, rebase, force-push, or rewrite branch history.



## Phase 07 Dashboard risk/reward and target-test response extension — authored 2026-11-27

`GET /api/dashboard/aggregates` now adds two properties under `metrics`:

### `risk_reward`

| Field | Type | Meaning |
|---|---|---|
| `average_winner_r` | decimal string | Average realized R across all included winning Trades; zero when there are no winners, matching the workbook's IFERROR zero. |
| `average_loser_r` | decimal string | Average realized R across all included losing Trades; zero when there are no losers. |
| `realized_reward_risk` | decimal string or null | Average winner R divided by the absolute average loser R; null when the losing average is zero. |
| `average_mae_winners`, `average_mae_losers` | decimal string or null | Mean recorded MAE R by outcome; only Trades with numeric MAE contribute. |
| `average_mfe_winners`, `average_mfe_losers` | decimal string or null | Mean recorded MFE R by outcome; only Trades with numeric MFE contribute. |
| `winner_capture_pct` | decimal string or null | Mean realized-R / MFE-R for winners with both positive values. |
| `losers_mfe_at_least_1r_pct` | decimal string or null | Losing Trades with MFE R >= 1 divided by losing Trades with recorded MFE R >= 0. |
| `winners_mae_at_least_half_r_pct` | decimal string or null | Winning Trades with MAE R >= 0.5 divided by winning Trades with recorded MAE R >= 0. |
| `trades_with_both_excursions` | integer | Included Trades with both MAE and MFE recorded. |
| `eligible_trade_count` | integer | Size of the fully filtered, all-statistics-eligible population. |

MAE/MFE R is derived from recorded excursion prices using the Trade's initial entry-stop risk distance. Missing values remain unavailable; they are not imputed as zero. The two threshold metrics describe excursion magnitude only and do not establish whether an event happened before exit or stop (D-019).

### `target_tests`

An array beginning with the five workbook default targets (1R, 1.5R, 2R, 3R, and 4R). The API appends every missing whole-number target from 5R through floor(highest recorded MFE R) in the current combined Dashboard filter population after Phase 06 all_statistics eligibility. Each row contains `target_r`, `eligible_count` (numeric MFE R >= 0), `reached_count` (MFE R >= target), `reach_probability`, and `estimated_expectancy_r` = `P(reach) × target − (1 − P(reach)) × 1R`. Missing or negative MFE values do not create targets.

The target estimate is an optimistic upper-bound guide, not realized-execution expectancy; it assumes target-reaching Trades reached target before stop and all others lost exactly 1R. MFE alone does not establish event ordering. The five workbook defaults remain, and additional whole-R targets are generated from the highest recorded MFE in the current filtered eligible population.

Both additions use the existing full-filter `tl_inc` population and Phase 06 statistical eligibility. Missing entry time does not remove a Trade from these metrics. Implementation and tests are authored. Owner-run Windows 10 calculation tests passed (78/78); the Trade API module had 33 passes and one Decimal string-format assertion failure (`0.0` returned versus `0` expected). The assertion was corrected to match fixed-point Decimal serialization; rerun verification is pending. Dashboard rendering remains Phase 08.


## Phase 07 risk/reward and target-test API — owner verification — 2026-11-27

The owner reports the full backend pytest suite passed on Windows 10 PowerShell at exact `phase-07` HEAD `8139f8910213358dbb12afb3ae4a9fdb83b2a326`: **159 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. The full suite covers the risk/reward aggregate response and the five MFE target-test rows, including the corrected Decimal fixed-point expectation. This closes the pytest verification gate for this API extension. Ruff was not reported in this checkpoint and is not claimed. This is local verification, not CI; GitHub Actions remains paused. Remaining Dashboard API families are still outstanding.


## Phase 07 execution and behaviour response extension — authored 2026-11-27

`GET /api/dashboard/aggregates` adds `metrics.execution_behavior` with four sections:

- `kpis`: configured adherence target and below-target flag, average rule adherence, plan-followed rate/count, day win rate, maximum win/loss streak, days/weeks traded, average trades/day, maximum trades/day and week, over-limit day/week counts, best/worst day net P/L, winning/losing day counts, mistake-tagged Trades, full screenshot evidence count, veto count, Backtest/Forward-test counts, and current signed streak.
- `plan_followed_comparison`: `followed` and `not_followed` performance summaries (trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence).
- `adherence_bands`: `100_PERCENT`, `75_TO_99`, `50_TO_74`, and `BELOW_50` performance summaries. Boundaries preserve workbook semantics: 100% is >=0.9999; remaining bands are [0.75,0.9999), [0.5,0.75), and [0,0.5).
- `mistake_tag_performance`: performance summaries keyed by every configured Settings mistake tag, including reserved `None` for clean Trades; configured tags with no matching Trades return zero count and null metrics.

All sections use the existing combined Dashboard filter population and Phase 06 all-statistics eligibility. Trade sequence is retained for streaks; days use calendar dates and weeks use Monday start. Current Settings values supply mistake-tag names and daily/weekly trade limits. Implementation and regression tests are authored; owner-run verification is pending. This does not implement the date-range-only comparison populations, per-entity breakdowns, or Dashboard UI.


## Phase 07 execution and behaviour API — owner verification — 2026-11-27

The `metrics.execution_behavior` extension to `GET /api/dashboard/aggregates` is owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` — POSIX permission semantics only. This verifies the pure execution/behaviour calculations and their API integration regressions. Ruff is not marked passed because the supplied post-fix output did not include a clean Ruff result. This is local owner-run evidence, not CI; GitHub Actions remains paused. Date-range-only comparison populations, per-entity breakdowns, and Dashboard rendering remain outside this API slice.


## Phase 07 execution/behaviour verification correction — 2026-11-27

The owner subsequently supplied the clean post-fix Windows 10 PowerShell result at exact tested code HEAD `4acd65c3ef5de1a3f4e402b4c59e4bd1eb698f7e`: `python -m ruff check backend` — **All checks passed!**; `python -m pytest backend/tests -v` — **161 passed, 1 skipped, 0 failed**. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). This supersedes earlier statements that clean Ruff evidence was unavailable. The only local `backend/app/trades.py` diff was the Ruff import-order correction; the remote branch already contained that exact ordering. The owner discarded the duplicate local diff and pulled the documentation updates with `--ff-only`, confirming a clean local working tree at documentation branch HEAD `f8f13161d785aba9cd9e01d9de4d0bfe563abdca`. Test evidence remains tied to code HEAD `4acd65c3...`, not later code changes. A stale editable-install `.pth` warning referenced a missing legacy source path and did not block either check. These are owner-run Windows 10 results, not CI; GitHub Actions remains paused and was not triggered. Date-range-only comparison populations and per-entity breakdowns remain outstanding; Dashboard rendering remains Phase 08.


## Phase 07 date-range-only Dashboard comparison populations — authored 2026-11-27

Implemented the workbook's three intentional filter exceptions in `GET /api/dashboard/aggregates` under `metrics.date_range_comparisons`:

- `playbooks`: one row for every configured Playbook, in display order, including archived historical Playbooks and zero-trade Playbooks. Rows are grouped by immutable Playbook ID; each includes name/archive state, trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, t-statistic, and workbook verdict.
- `phases`: fixed Backtest and Forward-test rows.
- `statuses`: fixed Taken and Missed rows; stored blank status is normalized to Taken.

The comparison input is filtered by the inclusive From/To dates only and then by Phase 06 `all_statistics` eligibility. The selected Playbook, Phase, and Status filters do not affect these three tables. Missing Phase is warning-only: it remains in Playbook and Status comparisons but naturally matches neither Phase row. Missing adherence is omitted from the adherence average, not treated as zero. Empty groups return zero trades and null numeric metrics; Playbooks return the workbook's `No trades yet` verdict.

The Playbook verdict preserves the Playbooks-sheet logic: fewer than `SettingsProfile.min_trades_playbook` trades is `Too early (n/min trades)`; otherwise positive average R plus profit factor greater than 1 (or the workbook's nonnumeric special state) is positive edge, with t-stat >= 2 marked significant. The t-stat uses sample variance and remains unavailable for fewer than three trades or zero variance. Phase/Status rows use `SettingsProfile.min_trades_breakdown` for the `low sample` flag. Decimal values are serialized as fixed-point strings; undefined values are null. All configured Playbooks are included dynamically, consistent with D-025; archived Playbooks remain available for historical calculations under D-026.

The pure calculator and API regressions are authored. **Owner-run Ruff and pytest verification is pending**; GitHub Actions remains paused and was not triggered. This slice does not implement the remaining instrument, direction, concept, session, weekday, or entry-hour breakdowns. Dashboard rendering remains Phase 08.


## Phase 07 per-entity Dashboard breakdown API — authored 2026-11-27

GET /api/dashboard/aggregates now has an authored metrics.per_entity_breakdowns response family with six collections:

- instruments: one row per configured Settings instrument, in Settings display order, including zero-trade rows. Rows contain symbol/key and the standard performance metrics: trade count, win rate, net P/L, average P/L, average R, profit factor, average recorded adherence, and low-sample flag. Symbols not present in Settings are not given a configured-instrument row.
- directions: fixed LONG and SHORT rows with the same performance metrics.
- concepts: one row for every configured Concept, including archived Concepts. Each row compares present against not_present (the workbook's not-TRUE complement, including absent/false selections), reporting count, win rate, and average R for each side plus average_r_difference (present minus not-present). Role, archive state, and a low-sample flag are included. The comparison is observational, not causal.
- sessions: configured Settings sessions, classified by the last configured start hour less than or equal to the local entry hour.
- weekdays: fixed Monday-through-Sunday rows, using the Trade's date-only calendar date.
- entry_hours: fixed hour rows 0–23.

All six collections use the combined inclusive date/Playbook/Phase/Status filter population and Phase 06 all_statistics eligibility. Session and entry-hour collections additionally use the Phase 06 time_of_day eligibility flag; missing entry time omits a Trade from those two tables only. Weekday rows use the date-only Trade date and include eligible Trades even when entry time is missing. Missing entry time does not remove a Trade from instrument, direction, concept, weekday, or core metrics. Session boundaries use the recorded local wall-clock hour with no UTC conversion. Configured instruments, Concepts, and Sessions are read dynamically from current Settings/catalog data; archived Concepts remain included for historical analysis under D-026. Standard empty groups return zero trades and null numeric metrics. Generic low-sample flags apply to non-empty groups below min_trades_breakdown; Concept rows are flagged when either side is below that threshold, including an empty side. Decimal values, including nested Concept metrics, are serialized as fixed-point strings; undefined values are null.

Pure calculation and API regression tests are authored. **Owner-run Ruff and pytest verification is pending** at the current phase-07 tip. GitHub Actions remains paused and was not triggered. Dashboard rendering remains Phase 08.

This section supersedes the earlier date-range comparison status note in this document that described the six per-entity breakdowns as unimplemented. Their code and regression tests are now authored; owner verification remains pending.


## Phase 07 per-entity Dashboard breakdown API — owner verification — 2026-11-27

The per-entity breakdown API and its pure calculation/API regression tests are owner-verified by the full Windows 10 backend pytest suite at exact `phase-07` HEAD `28a42353ba81928b32b0d1f70ee4276759c83de1`: **170 passed, 1 skipped, 0 failed** in 11.47 seconds. The expected skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only). The owner also reported a clean working tree on `phase-07` tracking `origin/phase-07`, and the tested HEAD matches the remote branch head. Ruff was not reported for this checkpoint and is not claimed. This is local owner-run evidence, not CI; GitHub Actions remains paused. Dashboard rendering remains Phase 08. See `TEST_RESULTS.md` for the evidence record.


## Phase 07 core Dashboard profitability/statistics extension — authored 2026-11-27

`GET /api/dashboard/aggregates` adds these fields under `metrics`, calculated from the same combined inclusive date/Playbook/Phase/Status population after Phase 06 `all_statistics` eligibility:

- `average_win_pl`, `average_loss_pl`: mean positive net P/L and mean loss magnitude; workbook-compatible zero when that side has no rows.
- `payoff_ratio`: average win / average loss magnitude, or the en dash string when average loss is zero.
- `expectancy_pl`: algebraically equivalent to win rate × average win − loss rate × average loss, computed as `(gross profit − gross loss) / trade count` to preserve the average-net-P/L cross-check without repeating intermediate Decimal divisions; null for an empty population.
- `largest_win`, `largest_loss`: MAXIFS/MINIFS-equivalent over every included Trade's net P/L, including the source formula's behavior when the entire population is positive or negative; zero for an empty population.
- `loss_rate`: losing Trades / all included Trades; zero for an empty population.
- `standard_deviation_r`: sample standard deviation (n−1), numeric zero for fewer than two rows or zero variance.
- `t_stat`: signed Dashboard mean-R t-statistic; numeric zero for fewer than two rows or zero standard deviation. Do not substitute the Playbook comparison's blank-below-three behavior.
- `sample_vs_minimum`, `sample_size_ok`: count/minimum label and whether count meets `SettingsProfile.min_trades_playbook` (default 30).

All Decimal values are fixed-point JSON strings. This implementation is authored; owner-run Windows 10 Ruff and pytest verification is pending. Dashboard rendering remains Phase 08.


## Phase 07 approved target-ladder behavior — 2026-11-27

The owner approved a dynamic MFE-derived target ladder. The API starts with the five workbook defaults (1R, 1.5R, 2R, 3R, 4R), then adds every missing whole-number target from 5R through floor(maximum recorded MFE R) in the current combined date/Playbook/Phase/Status Dashboard filter population after Phase 06 all_statistics eligibility. A highest MFE of 7.76R produces targets 5R, 6R, and 7R. Targets are unique and ascending.

The ladder is derived per API response rather than stored in Settings; a higher historical target remains present as long as its Trade remains in the selected population. Changing filters may change the generated ladder. Each row retains the workbook's eligible denominator, inclusive reach test, and optimistic expectancy formula. MFE does not establish target-before-stop ordering.

Pure calculation and API regressions are authored. Owner-run Windows 10 Ruff and pytest verification is pending. No database migration or Settings API change is required. Dashboard rendering remains Phase 08.


## Phase 07 equity and drawdown chart-data API — implementation and verification

`GET /api/dashboard/aggregates` exposes `metrics.equity_curve` for the source workbook's two ordered charts:

- Equity curve: `trade_index` on the horizontal axis and `equity` on the vertical axis.
- Drawdown percentage: `trade_index` on the horizontal axis and `drawdown_pct` on the vertical axis.

Each point is an object with a contiguous one-based `trade_index`, an exact fixed-point Decimal-string `equity`, and an exact fixed-point Decimal-string `drawdown_pct`. Drawdown percentage is a fraction, not a percentage-scaled integer; e.g. `-0.02` represents -2%. The values are not rounded to the workbook's chart-only axis precision in the API.

The endpoint constructs this series from the same combined inclusive date/Playbook/Phase/Status population and Phase 06 `all_statistics` eligibility used by the core aggregate calculations. Persisted Trade order is retained. Ineligible Trades do not produce points or advance the chart index. An empty eligible population returns an empty array. Dedicated API regressions for ordered equity values, invalid Trade exclusion, filter population behavior, and the empty result were added in the test commit noted below; owner-run execution is pending.

The API implementation was added in commit `cc96d33f863a343926bd8d62e4b189ccac9b7bed` and its dedicated regressions in `9f5203db25bff296ac2321822431d0ae73e7c38a`. The previously recorded owner-run full backend suite at code HEAD `bcea8e77deb0e7931548ea99162a853fa78367cf` predates these commits; owner-run verification for this API addition is pending. Dashboard chart rendering, formatting, and interactive filters remain Phase 08; do not duplicate these calculations in the frontend.


## Phase 08 Task 06 — Execution & Discipline parity extension (implemented; owner accepted)

The `metrics.execution_behavior.kpis` response retains its existing counts and now adds the source-workbook percentage/alert outputs:

| Field | Type | Workbook behavior |
|---|---|---|
| `mistake_tag_share` | decimal string | Included Trades with normalized mistake tag other than `None` / all included Trades. Returns `"0"` for an empty population, matching `Dashboard!M41`. |
| `full_screenshot_evidence_share` | decimal string or null | Included Trades with at least four links in WEEKLY_DAILY, H4_H1, M15, and ENTRY / all included Trades. Returns null for an empty population, matching the workbook's en dash at `Dashboard!D42`. |
| `losing_streak_alert` | boolean | True only when the current signed streak is negative and its magnitude is greater than or equal to the configured threshold. |
| `losing_streak_alert_threshold` | integer | The applied `SettingsProfile.losing_streak_alert` value (source `StreakAlert`, `Settings!C14`). |

Existing integer counts `trades_with_mistake_tag` and `full_screenshot_evidence_trades` remain available. Streaks retain persisted sequence order; a break-even included Trade resets the streak, and filtering continues to define the included population. The alert compares the current streak, not the historical maximum.

The three Execution & Discipline performance summary families now include `flag`: `"low sample"` only when the row has at least one Trade and its count is strictly less than `SettingsProfile.min_trades_breakdown` (`MinBreak`, source `Settings!C9`); otherwise null. This applies to Plan-followed, adherence-band, and every configured mistake-tag row including `None`. Zero-trade rows return null flag. The frontend renders this API field; it does not derive the threshold.

The workbook does **not** define average trades/week. It defines average trades/day, most trades in one week, and weeks over the weekly limit; no `average_trades_per_week` field is part of the contract.

All new values use the same combined Dashboard filter population and Phase 06 all-statistics eligibility as the existing Execution & Discipline metrics. The implementation, automated checks, and visual review are owner-accepted. Owner-reported Windows 10 results: backend Ruff passed; full backend pytest 193 passed with one expected POSIX-permission skip; frontend tests, ESLint, TypeScript typecheck, and production build passed. Exact tested HEAD, frontend test count, runtime versions, and full transcripts were not supplied and are not inferred. These are local results, not CI; GitHub Actions remains paused and was not triggered. See `docs/PHASE_08_RESIDUAL_PARITY_AUDIT.md`, `docs/PHASE_08_EXIT_AUDIT.md`, and the source formula audits.


## Phase 08 Task 06 — owner acceptance and verification update (2026-11-28)

The Task 06 API contract above is implemented and owner-accepted. The owner reports Windows 10 backend Ruff and full pytest passed (193 passed, 1 expected POSIX-only skip at `backend/tests/test_database_paths.py:72`, 13.49s), and frontend tests, ESLint, TypeScript typecheck, and Vite production build passed. The owner also explicitly approved the corresponding Execution & Discipline UI. Exact tested HEAD, frontend test count, runtime versions, and full transcripts were not supplied and are not inferred. These are local owner-run results, not CI; GitHub Actions remains paused and was not triggered.

The accepted contract includes `mistake_tag_share`, nullable `full_screenshot_evidence_share`, `losing_streak_alert`, `losing_streak_alert_threshold`, and source-defined `flag` values on Plan-followed, adherence-band, and configured mistake-tag performance summaries. Average trades/week is not part of the contract because the source workbook does not define it. Phase 07 remains closed; Phase 08 remains in progress.


## Phase 09 — monthly R calendar response extension — authored 2026-11-28

`GET /api/dashboard/aggregates` adds `metrics.monthly_r_calendar`, an array sorted by ascending `YYYY-MM`. It is generated from the same combined Dashboard filter population and Phase 06 `statistical_eligibility.all_statistics` population as the core metrics.

Each month item contains:

- `month`: `YYYY-MM`.
- `days`: populated date rows with `date` (`YYYY-MM-DD`), exact Decimal-string `net_r` (sum of realized R), and integer `trade_count`.
- `weeks`: populated Sunday-first calendar rows with zero-based `week_index`, exact Decimal-string `net_r`, and integer `trade_count`. Week totals include only dates belonging to that month, including partial first/last weeks.

Every eligible Trade contributes once, including MISSED and break-even Trades; a zero-R Trade increments the count and leaves the day's/week's R at numeric zero. Statistically excluded/incomplete Trades do not contribute. Dates with no eligible Trades and months with no eligible Trades are omitted from the payload; the frontend renders empty dates and permits navigation to months absent from the response. The endpoint preserves the currently selected Dashboard filters and does not introduce a separate calendar population. Decimal values are unrounded strings. No database migration or new persisted field is introduced.

This is an owner-approved Phase 09 UI extension (D-036) based on the WebUI calendar layout. The backend owns daily/weekly aggregation; the frontend does not derive R totals.

## Phase 09 — Edge Ledger Dashboard parity API extension (D-038; backend pytest owner-verified)

The owner approved extending the existing `GET /api/dashboard/aggregates` response so the production Dashboard can reproduce every Edge Ledger widget without frontend-derived financial analytics. This is a response-only backend/domain extension; no database migration or new persisted field is expected.

### Response additions

| Location | Field | Contract |
|---|---|---|
| Top level | `logged_trade_count` | Total persisted Trade records, unfiltered, including saved incomplete drafts. This is the reference banner's total logged-record context; it is not the filtered eligible count. |
| `metrics` | `net_r` | Exact Decimal-string sum of realized R for the combined-filter, `all_statistics`-eligible population. It is not `average_r`. |
| `metrics` | `overall_verdict` | Object with stable `code`, reference-matching `label`, and explanatory `detail`, calculated by the backend from the same filtered eligible population and configured `min_trades_playbook`. |
| `metrics` | `expectancy` | Object containing `expectancy_r`, `winners_add_r`, `losers_take_r`, `next_100_trades_r`, and nullable `break_even_win_rate`, all Decimal strings where defined. |
| `metrics` | `cumulative_r_curve` | Object containing `points`, `peak_r`, and positive-magnitude `max_drawdown_r`. Each point contains contiguous one-based `trade_index`, `cumulative_r`, `peak_r`, and signed non-positive `drawdown_r`. |
| `metrics` | `daily_r_series` | Date-ascending rows with `date` (ISO date-only), exact Decimal-string `net_r`, and integer `trade_count`. |
| `metrics` | `recent_trades` | At most eight rows with `id` (existing Trade UUID), `trade_date`, `symbol`, and exact Decimal-string `r_multiple`. |

### Calculation and population rules

- **Overall verdict:** zero eligible Trades → `No trades yet`; below configured minimum → `Too early to judge`; otherwise positive edge requires average R > 0 and profit factor > 1 (the existing `no losses` state qualifies when average R is positive). A positive edge with Dashboard t-stat >= 2 uses `Positive edge, significant`; otherwise `Positive, not yet significant`. Failure of the positive-edge condition uses `No edge so far`. The Dashboard t-stat retains the workbook's numeric-zero behavior for fewer than two Trades or zero standard deviation. The explanatory detail must qualify t-stat >= 2 as a rule-of-thumb only under D-018, not proof of a genuine edge. Suggested stable codes: `NO_TRADES`, `TOO_EARLY`, `POSITIVE_SIGNIFICANT`, `POSITIVE_NOT_SIGNIFICANT`, and `NO_EDGE`.
- **Total Net R:** sum each eligible Trade's exact realized R once. Do not substitute average R or currency Net P/L.
- **Expectancy widget:** `expectancy_r` is the existing average R. `winners_add_r` = win rate × average winner R. `losers_take_r` = loss rate × absolute average loser R. `next_100_trades_r` = expectancy R × 100. `break_even_win_rate` = absolute average loser R / (average winner R + absolute average loser R), or null when the denominator is zero. Empty-population values remain null. These are calculated in the backend with Decimal.
- **Cumulative R curve:** use the combined-filter, `all_statistics`-eligible Trades in persisted `Trade.sequence` order, consistent with the workbook-ordered calculation engine. Start cumulative R and running peak at zero. For each included Trade, add realized R; update peak to the maximum cumulative R; drawdown R = cumulative R − peak R. Return exact unrounded Decimal strings. An empty population returns no points and zero peak/drawdown summaries. The existing currency `equity_curve` remains separate and unchanged.
- **Daily Net R:** group the same eligible population by date-only `trade_date`, sort dates ascending, and return exact sum of R plus Trade count. Include dates containing only break-even Trades with `net_r: "0"`; omit dates with no eligible Trades. This is the all-range series, not the month-grouped `monthly_r_calendar` response.
- **Recent Trades:** use the same combined filters and `all_statistics` eligibility. Sort by `trade_date` descending, then persisted `sequence` descending, and return at most eight. The UI displays Date, Symbol, and Net R; selection uses the supplied Trade UUID and the existing `GET /api/trades/{trade_id}` detail contract to open the drawer. Do not return unfiltered rows or rely on the frontend to filter the full journal.
- **Filter boundary:** all additions except `logged_trade_count` use the normalized existing combined inclusive date/Playbook/Phase/Status filter population and Phase 06 `all_statistics` eligibility. Preserve the existing date-range-only Playbook/Phase/Status comparison exceptions and all existing category/time-of-day populations. The global logged-record count is deliberately unfiltered, matching the reference banner's separate total-record count.
- **Serialization:** all financial values are Python Decimal and JSON strings without intermediate or API rounding. Undefined values remain null. No binary floating-point financial calculations are introduced.

### Implementation status — 2026-11-28

The pure Decimal/domain helpers and aggregate API response integration are authored in `backend/app/calculations.py` and `backend/app/trades.py`. Regression coverage is authored in `backend/tests/test_calculations.py` and `backend/tests/test_trades_api.py` for the verdict, total Net R, cumulative curve, daily series, expectancy components, global logged count, filtered recent rows, and empty/filter cases. No database schema, migration, dependency, or route change was required; the existing endpoint was extended.

**Initial owner-run verification (Windows 10; tested HEAD not supplied):** `python -m ruff check backend` passed; `python -m pytest backend/tests/test_calculations.py -v` passed (121 passed). The first focused API/full-suite run exposed one stale Execution & Discipline day-count expectation; the production calculation matched reference vector V-AG-06 and was not changed. The API regression was corrected to expect three eligible trade dates, including a break-even-only day, and a daily win rate of 1/3.

**Corrected owner-run verification (Windows 10; exact tested HEAD not supplied):** the owner reports the full backend suite passed with **212 passed, 1 skipped, 0 failed in 12.50s**. The skip is `backend/tests/test_database_paths.py:72` (POSIX permission semantics only), expected on Windows. This full-suite result includes the corrected calculation and API regressions. The supplied summary did not include a fresh Ruff result or the exact tested HEAD; the earlier Ruff pass applies to the preceding revision. See `TEST_RESULTS.md` for the evidence and limitations. This is owner-run verification, not CI; GitHub Actions remains paused and was not triggered.

### Verification coverage and remaining gate

The authored pure calculation and API regressions cover verdict boundaries (empty, below minimum, exactly minimum, positive/no-loss, PF boundary, t-stat boundary, negative/non-positive expectancy), total-vs-average R, ordered cumulative/peak/drawdown values, zero-R and multiple-trade daily groups, date/sequence recent ordering and the eight-row cap, filter isolation, statistical exclusions, incomplete logged-record count, Decimal serialization, and empty populations. The owner-reported full backend run (212 passed, 1 expected POSIX-only skip) verifies these regressions together with the existing currency `equity_curve`, monthly calendar, target tests, filter exceptions, and other response fields. A fresh Ruff result on the corrected revision was not supplied. GitHub Actions remains paused and must not be triggered.

The D-038 API approval does not waive the shared-shell owner verification/visual-acceptance gate for Dashboard UI implementation. Backend/domain work may proceed independently on `phase-09-v2` while that gate is completed.


## Phase 09 Playbooks performance endpoint — authored 2026-11-29

`GET /api/playbooks/{playbook_id}/performance` returns selected-Playbook performance and per-Concept rule rows. Its population is date-range-valid, Phase 06 `all_statistics`-eligible Trades for that Playbook, including TAKEN and MISSED; Dashboard Phase/Status filters do not apply. Overall metrics and verdict reuse `calculate_dashboard_date_comparisons` with the configured minimum sample. Each Concept row reports selected/used state, role/archive state, present-trade count, follow rate (present / eligible Playbook Trades), Net R (sum of present-trade R multiples), PF (gross positive net P/L / absolute gross negative net P/L), win rate (positive net P/L / present Trades), and low-sample flag. Empty populations serialize numeric metrics as null; no-loss PF is `no losses`, and a population with no gains or losses is an en dash. Decimal values serialize as fixed-point strings. Read-only extension; no schema, database, or workbook changes.

The active Playbooks UI calls `GET /api/playbooks?active_only=true`. Existing archive and restore endpoints remain unchanged. Archived Playbooks are hidden from the active UI, but records and historical Trade references remain preserved.


## D-043 — Concept input definition API extension (approved; implementation pending)

Concept read/create/update contracts include input_type (CHECKBOX, NUMBER, DROPDOWN), required_to_save (boolean), and ordered options. Dropdown requires a non-empty list of trimmed, unique strings; Checkbox and Number return an empty options list. Existing Concepts migrate to Checkbox, not required to save, and no options. Reject unknown input types, null booleans, blank/duplicate options, and options for non-Dropdown types. Type changes clear options atomically or reject the update.

Trade create/read/update preserves concept_ids compatibility for existing checkbox concepts and adds typed per-Concept values for Number/Dropdown. Historical checkbox presence remains readable unchanged. Dropdown values must match saved options. Required-to-save is a Trade save validation rule, not a workbook statistical eligibility rule. Preserve incomplete drafts for unrelated core fields and report precise missing required Concept inputs. Exact additive request/response field names must follow the implementation's existing API conventions; do not repurpose existing fields incompatibly. No implementation or verification is claimed yet.


## D-043 implementation status — authored, verification pending

Concept GET/POST/PATCH contracts now include input_type (CHECKBOX, NUMBER, DROPDOWN), required_to_save, and ordered options. Dropdown requires non-empty, trimmed, unique options; non-Dropdown types require an empty options list. Type changes clear options atomically, but input type is rejected after any Trade presence row exists. Used Dropdown values cannot be removed from the option list.

Trade create/read/update retains concept_ids as the present-Concept ID list and adds concept_values as an object keyed by Concept ID. Checkbox presence continues to use the existing present flag and a null value. Number values are normalized decimal strings; Dropdown values must match a saved option. Trade reads include input_type, required_to_save, options, and the stored value for each present Concept. Trade options and historical reference resolution also expose the input definition.

Required-to-save checks apply to all active Concepts when all seven existing core Trade fields are complete. Incomplete drafts remain saveable. This does not change Phase 06 statistical eligibility. Selected-Playbook performance rows now include required_to_save; financial/statistical metrics remain backend-owned and Playbook-scoped. The implementation and tests are authored, but no verification is claimed.


## 2026-11-29 — D-044 Playbook-scoped Concept rules and Dropdown option management

The D-044 refinement changes the catalog relationship contract while preserving the existing `selected_concept_ids` compatibility field.

### Concept definition and options

- `POST /api/concepts` and `PATCH /api/concepts/{concept_id}` are used by the Concept Definition editor, which edits only `name` and `input_type`.
- A Dropdown Concept may initially have an empty option list so it can be created before its options are configured.
- `PUT /api/concepts/{concept_id}/options` accepts `{ "options": ["London", "New York"] }`. Values are trimmed, non-empty, unique, and stored in submitted order. The endpoint rejects options for non-Dropdown Concepts and rejects removal of values already used by Trades.
- Dropdown options are managed separately from the Concept Definition editor. A Dropdown with no options cannot accept a Trade value until options are configured.

### Playbook Concept rule assignments

`GET /api/playbooks` and `GET /api/playbooks?active_only=true` now include `concept_rules` on each Playbook:

| Field | Type | Meaning |
|---|---|---|
| `concept_id` | string | Stable Concept ID |
| `used` | boolean | Whether this Concept participates in this Playbook |
| `role` | `REQUIRED`, `ANY_OF`, `VETO`, or `TAG` | This Playbook's adherence role for the Concept |
| `required_to_save` | boolean | Whether a complete Trade for this Playbook must include this Concept |

`selected_concept_ids` remains in responses as the IDs whose `concept_rules[].used` value is true. It remains accepted by create/update requests for compatibility with existing callers.

`POST /api/playbooks` and `PATCH /api/playbooks/{playbook_id}` accept `concept_rules` as a list of the objects above. The list may update only supplied Concept relationships; omitted relationships remain unchanged. Duplicate Concept IDs and unknown Concept IDs are rejected. Archived Concepts may remain used only when they were already selected by the same Playbook; they cannot be newly selected. When `concept_rules` and `selected_concept_ids` are both supplied, `concept_rules` is authoritative.

Role and Required-to-save are now persisted on `playbook_concept`, not treated as global Concept settings. Migration `0007_playbook_concept_rules` copies each existing Concept's legacy role and Required-to-save value to its existing Playbook relationship, preserving current behavior as the starting configuration. New relationships default to Tag and not required unless explicitly configured.

Trade adherence uses the role stored on the selected Playbook relationship. Required-to-save validation checks only relationships that are both `used=true` and `required_to_save=true` for the Trade's Playbook. It does not apply across unrelated Playbooks and does not change statistical eligibility. Incomplete drafts remain saveable.

All financial and statistical calculations remain backend-owned. GitHub Actions remains paused. D-044 implementation and regression coverage are authored; owner-run verification is pending.


## 2026-11-30 — D-045 Text Concept input

The active Concept Definition editor now creates Checkbox, Number, or Text Concepts. Text uses the existing concept_values string mapping and nullable TradeConceptPresence.value storage; values are trimmed at the API boundary and may contain arbitrary text. Text has no options. Legacy Dropdown Concepts remain supported for historical records and retain their option-management endpoint and select control. No migration is needed because the persisted input_type column is already a string and Trade Concept values are already nullable text. Backend/frontend regression coverage is authored; owner-run verification remains pending.
