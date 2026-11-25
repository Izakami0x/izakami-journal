# Data Model and Database Schema

**Status:** Conceptual only; not a physical schema  
**Gate:** Final schema depends on approved persistence and deployment decisions.

## 1. Candidate domain entities

| Entity | Purpose | Key relationships |
|---|---|---|
| SettingsProfile | Starting balance, P/L mode, thresholds, sessions, lists | One profile configures calculations |
| InstrumentSetting | Symbol and value/point multiplier | Belongs to settings profile |
| MistakeTag | Editable mistake-tag option | Referenced by trade record |
| Concept | Concept ID, name, role | Selected by playbooks; marked on trades |
| Playbook | ID, name, thesis, instrument/timeframe description | Selects concepts; referenced by trades |
| PlaybookConcept | Playbook-to-concept selection | Stores whether a playbook uses a concept |
| Trade | User-entered trade/setup record | References playbook and symbol |
| TradeConceptPresence | Concept presence at entry | Joins trade to concept |
| EvidenceLink | Weekly/Daily, 4H/1H, M15, Entry, Exit references | Belongs to trade |
| TradeValidation | Exclusion/warning findings | Derived from trade and settings |
| DashboardFilter | UI filter state | Query state, not necessarily persisted |

These names are conceptual. Do not treat them as an approved migration or implementation schema.

## 2. Important modeling constraints

- Preserve stable concept IDs C01–C16 as represented by the workbook unless an approved migration strategy changes them.
- Preserve playbook identifiers PB01 onward.
- A trade references a playbook identity, not merely a display name, so renaming does not orphan history.
- Preserve Taken/Missed status and blank-as-Taken behavior where relevant to imported workbook semantics.
- Preserve the initial stop and original entry/exit values.
- Preserve the user's trade-log order for equity, drawdown, and streaks.
- Keep date-only and entry-time semantics separate.
- Store all editable assumptions in Settings rather than hard-coding them in calculations.
- Treat validation findings as reproducible derived results, unless architecture requires a snapshot for auditability.

## 3. Schema questions

Before creating migrations, decide:
- Single-user vs multi-user ownership.
- Whether data is local-only or hosted.
- Whether evidence links are external URLs only.
- Whether trade ordering is explicit (sequence index) or derived from creation order.
- How historical calculation results behave when settings change.
- Whether playbook/concept edits apply retroactively to historical trades or require versioning.

The workbook does not answer all of these questions. Record owner decisions in `DECISIONS.md`.
