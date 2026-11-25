# Phase 05 Baseline Seed Manifest

**Status:** Source-verified; implementation baseline  
**Source file:** `Trading_Playbook_Case_Study_Main.xlsx`  
**Source SHA-256:** `986240746d8ae2f9e00ba07da037938f90f5f033d47fa71a9d79552bd83eeb5a`  
**Worksheet:** `Playbooks`  
**Audit date:** 2026-11-25  
**Decision:** D-031

This manifest records only values observed in the authoritative workbook. It is not permission to infer or fill blank cells.

## Concept baseline

- Concept IDs are positional: C01 maps to column E, continuing through C16 in column T.
- Role source: `Playbooks!E4:T4`.
- Name source: `Playbooks!E5:T5`.

| ID | Source cell | Name | Role |
|---|---|---|---|
| C01 | E5 | Bias determined (W/D structure) | Required |
| C02 | F5 | HTF FVG | Any of |
| C03 | G5 | HTF Swing | Any of |
| C04 | H5 | HTF OB | Any of |
| C05 | I5 | FVG (m15) | Any of |
| C06 | J5 | BSL (m15) | Any of |
| C07 | K5 | SSL (m15) | Any of |
| C08 | L5 | Equal Swing (m15) | Any of |
| C09 | M5 | m15 LQ sweep at/near HTF PD array | Required |
| C10 | N5 | CHoCH on m15 at/near HTF PD array | Required |
| C11 | O5 | Taken during impulse | Required |
| C12 | P5 | No high-impact news (CPI) | Required |
| C13 | Q5 | Consolidating market | Veto |
| C14 | R5 | 2022 Model entry (m5–m2) | Required |
| C15 | S5 | Failed Auction | Tag |
| C16 | T5 | (spare) | Tag |

Role vocabulary is workbook-defined: Required, Any of, Tag, Veto. Application storage uses the normalized enum values `REQUIRED`, `ANY_OF`, `TAG`, and `VETO`; display labels map back to the workbook wording.

## Populated Playbook PB01

- ID: `Playbooks!A6` = `PB01`
- Name: `Playbooks!B6` = `Playbook 1 - Reversal Setup`
- Thesis: `Playbooks!C6`
  > Weekly/Daily bias from market structure (intermediate swings) → 4H/1H PD array as point of interest (FVG or intermediate level) → m15 liquidity sweep at/near the PD array → m5–m2 entry (2022 Model).
- Instruments / timeframes: `Playbooks!D6`
  > (set your symbols) · W/D bias · 4H/1H PD array · m15 sweep · m5–m2 entry
- Concept selection flags: `Playbooks!E6:T6`
- Rules required: `Playbooks!U6` is a formula-derived value, not an authored field.
- Entry trigger: `Playbooks!V6`
  > m5–m2 entry using the 2022 Model after the m15 LQ sweep at/near the HTF PD array
- Stop-loss rule: `Playbooks!W6`
  > (define before the forward test)
- Target / exit rule: `Playbooks!X6`
  > To be assessed during forward test (see Dashboard › Target test)
- Written rules: `Playbooks!Y6`
  > Take trades during impulse, not correction · Valid setup needs a CHoCH on m15 at a 4H/1H PD array · No trade before high-impact news, especially CPI
- Invalidation: `Playbooks!Z6`
  > Consolidating market

### PB01 selected Concept flags

| Concept | Source cell | Selected |
|---|---|---|
| C01 | E6 | Yes |
| C02 | F6 | Yes |
| C03 | G6 | Yes |
| C04 | H6 | Yes |
| C05 | I6 | Yes |
| C06 | J6 | Yes |
| C07 | K6 | Yes |
| C08 | L6 | Yes |
| C09 | M6 | Yes |
| C10 | N6 | No |
| C11 | O6 | Yes |
| C12 | P6 | Yes |
| C13 | Q6 | Yes |
| C14 | R6 | Yes |
| C15 | S6 | Yes |
| C16 | T6 | No |

**Source inconsistency to preserve:** the written rule in Y6 says a valid setup needs a CHoCH on m15, but N6/C10 is unchecked. The seed must store the checkbox as unselected and preserve the written rule verbatim. Do not silently select C10 or rewrite Y6.

## Reserved, undefined Playbook IDs

- `Playbooks!A7:A15` contains IDs PB02–PB10.
- Their names, thesis, instruments/timeframes, Concept selection flags, entry trigger, stop-loss rule, target/exit rule, written rules, and invalidation fields are blank.
- Column U contains formulas for the calculated Rules required field; those formulas return blank while the Playbook name is blank.
- D-031 therefore seeds **PB01 only**. PB02–PB10 are not empty Playbook entities and must not be fabricated or seeded as placeholders. Their IDs remain reserved for a future authoritative definition. New user-created Playbooks use UUIDs under D-025.

## Initial journal invariant

The workbook Trade Log has three populated starter rows. They are sample/partial data, not baseline configuration. D-017 and D-031 require the fresh application's Trade collection to contain zero records. No Trade Log rows are imported.
