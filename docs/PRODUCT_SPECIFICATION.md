# Product Specification

**Status:** Workbook-derived baseline; implementation-neutral  
**Source:** `Trading_Playbook_Case_Study_Main.xlsx`

## 1. Product purpose

The product helps a trader evaluate whether a specific combination of trading concepts (a playbook) has an edge. It combines structured setup/trade logging, concept adherence, trade outcome metrics, execution analysis, and time/session breakdowns.

The application must preserve the workbook's definitions and workflow. This document does not authorize functionality beyond the workbook.

## 2. Primary workflow

1. **Settings:** configure P/L mode, account assumptions, analysis thresholds, session hours, mistake tags, and instrument multipliers.
2. **Playbooks:** maintain a concept library and define up to ten playbook rows, selecting concepts and their roles.
3. **Trade Log:** record one row per closed trade/setup, fill required inputs, mark status, record optional excursion/evidence fields, and check concepts present at entry.
4. **Dashboard:** filter and evaluate profitability, edge, risk, execution, setup breakdowns, and time/session behavior.

## 3. Functional areas

### 3.1 Settings
Editable values and defaults are listed in `WORKBOOK_MAPPING.md`. Settings must drive dependent calculations and labels. The workbook's R-only mode is the default. Currency P/L mode is an alternative.

### 3.2 Playbook configuration
- Concept library has 16 slots (C01–C16).
- Playbook sheet has 10 playbook slots.
- Concepts have a configurable role: Required, Any of, Tag, Veto.
- Playbooks contain an ID, name, thesis, instrument/timeframe description, concept selections, and calculated performance fields.
- The initial PB01 is a reversal setup, prefilled in the workbook.
- Performance includes trade count, win rate, net P/L, expectancy (R), profit factor, average adherence, t-stat, and verdict.
- Verdicts distinguish too-early sample, positive edge with significance, positive but not yet significant, and other outcomes as defined by the workbook.

### 3.3 Trade logging
One row represents one closed trade/setup. User inputs include:
- Date (date only), entry time, symbol, direction, playbook, phase, status.
- Entry, initial stop, exit.
- Size and fees/slippage.
- MAE and MFE prices.
- Mistake tag.
- Weekly/Daily, 4H/1H, M15, Entry, and Exit evidence links.
- Notes.
- Boolean presence/absence for each of the 16 concepts.

Status is Taken or Missed. Blank status is treated as Taken in the workbook. All valid setups are included in playbook-edge calculations, whether Taken or Missed.

### 3.4 Validation and data quality
Validation must distinguish:
- Hard exclusions that prevent a row from contributing to statistics.
- Warnings that flag a row but do not exclude it.
- Analysis-specific omissions (for example, missing time skips time-of-day analysis but does not necessarily exclude the trade).

Exact rules are in `VALIDATION_RULES.md`.

### 3.5 Dashboard
Dashboard sections:
- Core profitability and edge.
- Risk and reward.
- Execution and behavior.
- Playbook, phase, status, instrument, direction, and concept breakdowns.
- Session/killzone, day-of-week, and entry-hour analysis.

Filters: playbook, from date, to date, phase, status. The source workbook explicitly states that some playbook/phase/Taken-vs-Missed tables ignore selected filters. Preserve those exceptions.

## 4. Metric definitions

The workbook's definitions are authoritative:
- Win rate = wins / counted trades; BE is not a win.
- Profit factor = gross profit / absolute gross loss.
- Expectancy = win% × average win − loss% × average loss.
- Equity = starting balance + cumulative net P/L in log order.
- Drawdown = decline from running peak.
- Recovery factor = net profit / max drawdown.
- MAE/MFE measured in R.
- Capture % = realized R / MFE for winners.
- Target test = P(MFE ≥ target) × target − (1 − P) × 1R, optimistic because target-before-stop is assumed.
- Adherence = required rules met / required rules; Any-of group is one rule.
- Plan followed requires adherence threshold, no veto, and no mistake tag.
- t-stat = mean R / (sample stdev R / sqrt(n)); |t| ≥ 2 is a rule of thumb, with 30+ trades suggested.
- Concept contribution is average R with vs. without a concept and is observational.

Detailed formulas and edge cases are maintained in `CALCULATIONS_AND_FORMULAS.md`.

## 5. User experience requirements inferred from workbook form

- Preserve the Settings → Playbooks → Trade Log → Dashboard mental model.
- Make calculated values visually distinct from editable inputs.
- Avoid exposing formula/helper columns as editable controls.
- Provide clear data-quality explanations.
- Keep filters and summary tables' scope visible to the user.
- The final visual design must be reconciled with the owner's existing UI draft before implementation.

These are behavior/usability requirements, not a license to invent new modules.

## 6. Explicitly unresolved

The workbook does not fully specify web architecture, authentication, hosting, backup strategy, import/export behavior, or concurrent multi-device editing. These are architecture/product decisions to be recorded in `DECISIONS.md`, not silently assumed.
