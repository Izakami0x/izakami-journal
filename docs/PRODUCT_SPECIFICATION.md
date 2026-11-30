# Product Specification

**Status:** Workbook-derived baseline; implementation-neutral  
**Source:** `Trading_Playbook_Case_Study_Main.xlsx`

## 1. Product purpose

The product helps a trader evaluate whether a specific combination of trading concepts (a playbook) has an edge. It combines structured setup/trade logging, concept adherence, trade outcome metrics, execution analysis, and time/session breakdowns.

The application must preserve the workbook's definitions and workflow. This document does not authorize functionality beyond the workbook.

## 2. Primary workflow

1. **Settings:** configure P/L mode, account assumptions, analysis thresholds, session hours, mistake tags, and instrument multipliers.
2. **Playbooks:** maintain the workbook's 16 baseline concepts and 10 baseline playbooks, with no fixed application maximum for either collection; assign concept roles and select concepts for each playbook.
3. **Trade Log / Journal:** record one row per closed trade/setup, fill required inputs, mark status, record optional excursion/evidence fields, and check concepts present at entry.
4. **Dashboard:** filter and evaluate profitability, edge, risk, execution, setup breakdowns, and time/session behavior.

## 3. Functional areas

### 3.1 Settings
Editable values and defaults are listed in `WORKBOOK_MAPPING.md`. Settings must drive dependent calculations and labels. The workbook's R-only mode is the default. Currency P/L mode is an alternative. Instrument multipliers, session hours, mistake tags, and analysis thresholds must be editable as workbook settings.

### 3.2 Playbook configuration
- The workbook supplies 16 baseline concepts (C01–C16). D-025 expands the application to an unbounded concept library; new concepts receive immutable UUIDs.
- The workbook reserves ten baseline Playbook IDs (PB01–PB10), but only PB01 is populated with a name, thesis, authored fields, and selected Concept flags. PB02–PB10 are blank placeholders and are not seeded as Playbook records. D-025 expands the application to an unbounded playbook library; user-created Playbooks receive immutable UUIDs.
- Concepts have a configurable role: Required, Any of, Tag, Veto.
- Playbooks contain an ID, name, thesis, input concept selections, and calculated performance fields.
- The only seeded baseline Playbook is PB01, a reversal setup. Its source checkbox selections are C01–C09 and C11–C15; C10 and C16 are unchecked. The written rule mentions m15 CHoCH even though C10 is unchecked; preserve both source facts without silently changing either.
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
- Boolean presence/absence for every configured concept; the application must support concepts added beyond the workbook's original 16 columns.

Status is Taken or Missed. Blank status is treated as Taken in the workbook. All valid setups are included in playbook-edge calculations, whether Taken or Missed.

### 3.4 Validation and data quality
Validation must distinguish hard exclusions, warnings that do not exclude a row, and analysis-specific omissions. Exact rules are in `VALIDATION_RULES.md`.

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

Detailed formulas and edge cases are maintained in `CALCULATIONS_AND_FORMULAS.md` and `WORKBOOK_FORMULA_AUDIT.md`.

## 5. User experience requirements

The owner-approved visual foundation is the Edge Ledger draft in `design/WebUI/`. Its source review and discrepancies are documented in `UI_DRAFT_AUDIT.md`; the production requirements and approved refinements are in `UI_PRODUCTION_SPECIFICATION.md`. Approval covers visual direction and information architecture only, not prototype behavior or code.

Preserve these approved design decisions:
- Compact, clear dashboard with filters and KPI hierarchy.
- Journal split view with trade list and selected trade editor.
- Distinct visual states for positive, negative, warnings, and neutral data.
- Evidence grouped by Weekly/Daily, 4H/1H, M15, Entry, and Exit.
- Entry and Exit evidence side by side on desktop in whole-page mode, stacked on narrow screens.
- Responsive navigation and light/dark appearance.

Apply the approved refinements: collapsible dashboard groups; explicit validation feedback in the journal; separate Concept and Playbook management; categorized Settings; keyboard accessibility; and a local/system font stack with no external font request. Correct all workbook mismatches before production. Do not carry over synthetic demo trades, invented playbooks, extra concept fields, incomplete calculations, unsafe HTML insertion, or in-memory-only state.

The workbook specifies evidence hyperlink fields. The prototype's pasted/dropped embedded-image storage is not part of the approved product scope; persistent image attachments require a separate explicit scope decision.

## 6. Remaining product and delivery decisions

The core local-first architecture, stack, backup/recovery format, import/merge behavior, Decimal/date-time rules, unbounded Concepts/Playbooks model, archive-only lifecycle (D-026), supported OS targets (D-028), and distribution policy (D-029/D-030) are approved. Q-005 is resolved; packaging implementation and platform verification remain pending. The proposed implementation sequence and verification matrix are in `RELEASE_PACKAGING_PLAN.md`. The visual-foundation portion of Q-002 is resolved by owner approval, but final visual review of the running production build remains a release/design verification gate. Chart-library selection is an implementation choice constrained to the workbook's eight existing charts; it must not introduce new metrics or data sources.


### Concept input types — owner-approved application extension (D-045)

New Concepts may use Checkbox, Number, or Text inputs. Text accepts a free-form string on each Trade. Existing Dropdown Concepts remain supported for historical compatibility, but Dropdown is no longer offered for new Concept creation. This application extension does not alter the source workbook's original checkbox definitions or any workbook calculation.
