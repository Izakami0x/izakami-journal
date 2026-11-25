# AI Context — Mandatory Project Operating Brief

**Status:** Baseline context, version 1.0  
**Last verified against source:** 2026-11-25  
**Primary source:** `Trading_Playbook_Case_Study_Main.xlsx` supplied by the project owner  
**Repository:** `Izakami0x/izakami-journal`

This document is the persistent handoff contract for every AI assistant, agent, or developer working on Izakami Journal. Read it before planning, coding, reviewing, or changing project documentation. If a future instruction conflicts with this document, identify the conflict explicitly and ask for clarification when it changes approved scope. Never silently reinterpret the product.

## 1. Product identity and goal

Izakami Journal is a web application that reproduces and operationalizes the trading-playbook case-study and journal workflow defined by the supplied Excel workbook. Its purpose is to record setups/trades consistently and evaluate whether a specific combination of concepts (a playbook) demonstrates an edge.

The requested delivery is the complete intended product, built and verified as a production-quality application—not a throwaway MVP. “Production-quality” means maintainable architecture, reliable calculations, clear validation, robust persistence, accessible and responsive UI, security appropriate to the selected deployment model, and repeatable tests. It does **not** authorize adding product capabilities absent from the workbook.

## 2. Authority hierarchy

Use this order when deciding what is true:

1. **Explicit, current project-owner instructions** for newly approved decisions.
2. **The source workbook** for existing product behavior, labels, fields, calculations, assumptions, and workflow.
3. **This documentation set**, which transcribes and organizes the workbook and records approved decisions.
4. **Implementation and tests**, which must conform to the above.
5. General industry practice or AI inference, which may inform implementation quality but must never silently change product behavior.

When workbook behavior is ambiguous, inconsistent, incomplete, or technically awkward:
- Record the exact ambiguity in `DECISIONS.md`.
- Preserve the observable workbook behavior where it can be established.
- Do not “fix” a formula or business rule without owner approval.
- Separate a proposed improvement from the current specification.
- Add a regression test for every clarified behavior.

## 3. Scope lock

The workbook contains five sheets: Guide, Dashboard, Playbooks, Trade Log, and Settings. The app's initial scope is the behavior represented by those sheets and their formulas, validations, lists, and explanatory text.

Do not introduce unrequested capabilities such as broker connections, order execution, market-data feeds, AI trade analysis, social/community functions, subscriptions, multi-user collaboration, automated strategy discovery, or notifications. These are non-goals unless the owner explicitly approves a scope change.

Do not infer features from the word “web app.” Web delivery is the target form; the workbook remains the product definition.

## 4. Source workbook facts

### Workbook structure
- `Guide`: 40 rows × 3 columns.
- `Dashboard`: 179 rows × 13 columns.
- `Playbooks`: 18 rows × 34 columns.
- `Trade Log`: 1,005 rows × 82 columns.
- `Settings`: 66 rows × 4 columns.
- Trade log capacity in the workbook: 1,000 data rows (rows 6–1005).
- The workbook includes sample/partial starter trade rows. Do not treat those rows as reliable evidence of expected production statistics without checking the workbook's validity rules.

### Workflow
Settings → Playbooks → Trade Log → Dashboard.
The user configures analysis assumptions and lists, defines playbooks from concepts, records each closed trade/setup and the concepts present at entry, then evaluates the results.

### Trade log inputs
The user-entered area is columns B–AL. Core fields include date, entry time, symbol, direction, playbook, phase, status, entry price, initial stop, exit price, size, fees/slippage, MAE/MFE prices, mistake tag, chart/evidence links, notes, and concept checkboxes. Calculated columns AM–CD are derived; the user must not overwrite derived values.

### Playbook concepts and roles
There are 16 concept slots (C01–C16), with roles:
- Required: each selected required concept must be present.
- Any of: at least one selected member of the group must be present; the group counts as one required rule.
- Tag: descriptive; no adherence penalty, still analysed.
- Veto: if present, the plan is not followed and a dashboard alert is raised.

The prefilled reversal playbook is a W/D structure bias → 4H/1H PD array (FVG or intermediate swing/level) → M15 liquidity sweep at/near the array → M5–M2 2022 Model entry. It is a starting configuration, not permission to hard-code the strategy into the application.

### Status semantics
Status values are Taken and Missed. A blank status is treated as Taken by the workbook. All valid setups count toward playbook edge, including missed setups. Status filtering and Taken-vs-Missed analysis are execution analyses and must not accidentally redefine the overall playbook sample.

### Settings defaults and lists
- Starting balance: 10,000.
- P/L mode: R only.
- Assumed risk per trade in R-only mode: 200.
- Minimum trades per playbook verdict: 30.
- Minimum trades for breakdown reliability: 10.
- Maximum trades/day: 5.
- Maximum trades/week: 20.
- Plan-followed adherence threshold: 1.
- Rule-adherence target: 0.7.
- Losing-streak alert: 3.
- Session/killzone hour placeholders: Asia 0, London 7, New York 13, After-hours 21, interpreted in the user's logged time zone.
- Mistake tags: None; FOMO/chased; Revenge trade; Moved stop; Exited early; Held loser too long; Oversized; Hesitated/late entry; Other rule break.
- Contract multipliers supplied: EURUSD 100000, GBPUSD 100000, XAUUSD 100, NQ 20, ES 50, BTCUSD 1, AAPL 1. These matter only in Currency P/L mode and must be treated as user-editable assumptions, not universal broker truth.

## 5. Calculation and analytics invariants

- Initial stop defines 1R; it is not a subsequently moved stop.
- R-multiple is direction-aware for Long and Short.
- R-only mode scales currency P/L as R × assumed risk/trade; size, fees, and multipliers are ignored.
- Currency P/L mode uses price movement × size × value/point − fees/slippage.
- In Currency mode, net P/L is converted to R using the initial risk basis.
- Win rate = winners / counted trades; breakeven is not a win.
- Profit factor = gross profit / absolute gross loss.
- Expectancy = win% × average win − loss% × average loss; average R represents expectancy in R.
- Equity = starting balance + cumulative net P/L in trade-log order.
- Drawdown is measured from running peak equity; recovery factor = net profit / maximum drawdown.
- MAE and MFE are measured in R. Capture percentage is a winner's realized R divided by its MFE.
- Target test uses P(MFE ≥ target) × target − (1 − P) × 1R; it is an optimistic upper bound because it assumes target is reached before stop.
- Rule adherence = required rules met / required rules; an Any-of group counts as one rule.
- Plan followed iff adherence meets configured threshold, no veto is present, and no mistake tag is present.
- Streaks follow log order; breakeven resets a streak.
- Day win rate = positive-net-P/L days / days traded.
- t-stat of average R = mean(R) / (sample standard deviation(R) / sqrt(n)); |t| ≥ 2 is a rule of thumb, with roughly 30+ trades recommended.
- Concept contribution compares average R with vs. without each concept and is observational, not proof of causation.

See `CALCULATIONS_AND_FORMULAS.md` for full implementation notes and `WORKBOOK_MAPPING.md` for the workbook-to-app map.

## 6. Data quality behavior

### Excluded from statistics
- Missing date, symbol, direction, or playbook.
- Incomplete entry, initial stop, or exit.
- Stop equal to entry or on the wrong side for the direction.
- Unknown playbook.
- Date containing a time component where date-only is required.
- Missing size in Currency P/L mode.

### Flagged but counted
- Inconsistent MAE/MFE.
- Missing phase.
- Missing entry time (excluded from time-of-day analysis).
- Symbol absent from Settings (Currency mode multiplier defaults to 1).
- Playbook with no required rules.
- Missing screenshot/evidence links.

These categories must remain distinct: “invalid/excluded” is not interchangeable with “warning/flagged but counted.”

## 7. Dashboard behavior

Dashboard filters include playbook, date range, phase, and status. Some tables intentionally ignore selected filters. Preserve each section's exact filter semantics as documented in the workbook and mapped in `WORKBOOK_MAPPING.md`; do not apply a global filter indiscriminately.

Dashboard areas include:
1. Core profitability and edge.
2. Risk and reward.
3. Execution and behavior.
4. Setup, phase, status, and instrument breakdowns.
5. Time/session analysis.

The workbook contains target tests, playbook comparisons, Taken vs Missed, concept contribution, adherence bands, mistake cost, time/day/session summaries, streaks, and equity/drawdown measures. Their inclusion is within scope because they are represented in the source workbook.

## 8. Engineering rules

- Do not select a framework, database, hosting platform, authentication model, or state-management library by habit. First inspect the project owner’s UI draft and agree a documented architecture based on actual requirements.
- Keep business calculations in a deterministic, independently testable domain layer, separate from UI rendering and persistence.
- Use explicit decimal/precision and rounding policies. Do not rely on binary floating-point display formatting to define financial results.
- Keep all defaults and editable assumptions traceable to Settings.
- Preserve date/time semantics and the user's logged time zone.
- Keep imported/sample rows distinguishable from valid user records if import behavior is later explicitly specified; do not invent an import feature.
- Never overwrite the original Excel workbook.
- Do not claim tests passed unless they were run and results recorded.
- Avoid unrelated dependencies and unnecessary services.
- Do not store secrets in the repository.
- Keep commits focused and messages descriptive.

## 9. Documentation is part of delivery

For every meaningful change:
1. Update the relevant specification or architecture document.
2. Update `ROADMAP.md` with the actual phase status.
3. Append a dated entry to `PROGRESS.md` describing what changed and evidence.
4. Update `TEST_RESULTS.md` with test commands, outcomes, and known gaps when tests are run.
5. Update `CHANGELOG.md` when user-visible behavior or shipped capabilities change.
6. Record material decisions in `DECISIONS.md`.

Do not let docs drift behind code.

## 10. Required working loop for AI agents

At the start of each session:
1. Read this file.
2. Read current `PROGRESS.md`, `ROADMAP.md`, and `DECISIONS.md`.
3. Inspect the current repository state before assuming prior work remains unchanged.
4. Identify the current phase and its acceptance criteria.
5. Work only on the next justified task.

Before each change:
- State the goal and affected files.
- Identify source-of-truth requirements being implemented.
- Identify risks and tests.

After each change:
- Run appropriate tests or state why they could not be run.
- Review the diff.
- Update progress and test evidence.
- Report exactly what changed and what remains.

Never restart from scratch, change the stack, redesign approved UI, or expand scope without first checking current docs and obtaining owner approval.

## 11. Current project state at baseline

- Repository access confirmed on 2026-11-25.
- Repository was empty at first successful inspection; default branch is `main`.
- A README and initial documentation foundation are being established.
- No application code, tests, package configuration, or UI draft has yet been inspected in this repository.
- The owner has an existing UI draft and intends to provide it; place it under `design/` once supplied.
- No technology stack or deployment model has been approved.
- No production feature is complete at this stage.

## 12. Definition of done

The project is not “done” until:
- Every workbook-defined workflow and metric is implemented or explicitly dispositioned with owner approval.
- Validation and edge cases match the specification.
- Dashboard filters and exceptions are verified against reference calculations.
- UI behavior is responsive, accessible, and faithful to the approved draft.
- Persistence, backup/recovery, security, and deployment behavior are tested for the chosen architecture.
- Automated tests cover domain calculations, validation, persistence, and UI-critical flows.
- A repeatable production build and deployment procedure exists.
- All docs, roadmap statuses, and test results reflect the actual release.
