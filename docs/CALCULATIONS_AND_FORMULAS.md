# Calculations and Formula Semantics

**Status:** Workbook-derived formula contract; exact cell-by-cell transcription remains a required audit task before implementation.

## 1. Sign conventions and 1R

- The initial stop defines 1R.
- Direction must be considered for both Long and Short.
- Risk per unit is the absolute distance between entry and initial stop.
- Stop must be below entry for Long and above entry for Short.
- Entry equal to stop is invalid.
- Do not use a subsequently moved stop as the 1R denominator.

For a direction-aware price movement:
- Long favorable movement: exit − entry.
- Short favorable movement: entry − exit.

R-multiple is the direction-adjusted movement divided by absolute initial risk distance. In Currency P/L mode, fees/slippage reduce net P/L and the net amount is expressed in R using the initial risk basis.

## 2. P/L modes

### R-only mode
- Currency P/L = R × assumed risk per trade.
- Size, fees, and contract multipliers are ignored.
- Assumed risk affects currency display only; R-multiples do not change.

### Currency P/L mode
- Gross currency P/L = direction-adjusted price movement × size × value/point.
- Net currency P/L = gross P/L − fees and slippage.
- Instrument multiplier/value per point is read from Settings.
- If a symbol has no configured multiplier, the workbook uses 1 and flags the symbol.
- Missing size excludes the row from Currency P/L statistics.

The exact treatment of pip/tick conventions and instrument-specific quote currencies must follow the workbook formulas; verify before implementation rather than assume broker conventions.

## 3. Outcome and core statistics

- Win: positive net result.
- Loss: negative net result.
- Breakeven: zero result; not a win.
- Win rate = wins / counted trades.
- Gross profit = sum of positive net results.
- Gross loss = absolute sum of negative net results.
- Profit factor = gross profit / gross loss.
- Expectancy = win rate × average win − loss rate × average loss.
- Average R is the expectancy in R.
- Average P/L = total net P/L / counted trades.
- Payoff ratio = average win / absolute average loss.
- Return % = net P/L / starting balance, subject to workbook display semantics.

Zero-denominator behavior (for example, no losses or no trades) must be transcribed from formulas and tested; do not invent display values.

## 4. Equity and drawdown

- Equity = starting balance + cumulative net P/L in trade-log order.
- Peak equity = running maximum of equity.
- Drawdown = peak equity − current equity.
- Drawdown % uses the workbook's defined denominator; verify exact formula.
- Maximum drawdown is the maximum observed drawdown.
- Recovery factor = net profit / maximum drawdown.

Trade-log order matters. Do not sort records invisibly before computing equity, drawdown, or streaks. Any UI sorting must be presentation-only unless the owner approves a different chronology model.

## 5. MAE/MFE and target tests

- MAE and MFE are excursions from entry in the favorable/adverse direction and are expressed in R.
- Capture % for winners = realized R / MFE.
- Track losing trades that reached at least 1R favorable excursion first.
- Track winners that experienced at least 0.5R adverse excursion.
- Target test at target T:
  `P(MFE >= T) * T - (1 - P(MFE >= T)) * 1R`.
- This is explicitly an optimistic upper bound: MFE reaching target does not prove the target was reached before the stop.

The exact inclusion population for each excursion statistic must be matched to the workbook formulas.

## 6. Playbook adherence

For a given playbook:
- Required concepts each contribute one required rule.
- Any-of concepts selected in the playbook form a single group; at least one selected member must be present to satisfy that rule.
- Tag concepts are descriptive and do not affect adherence.
- A present Veto concept invalidates plan-followed status.
- Adherence = rules met / required rule count.
- A playbook with no required rules is flagged.
- Plan followed iff adherence ≥ configured threshold, veto count = 0, and no mistake tag is present.

Confirm exact treatment of a blank/None mistake tag from workbook formulas before implementation.

## 7. Streaks and time metrics

- Streaks are evaluated in trade-log order.
- Breakeven resets a win or loss streak.
- Day win rate = positive-net-P/L days / days traded.
- Session/killzone and entry-hour calculations use the user's logged time zone.
- Missing time is flagged and omitted from time-of-day analysis.
- Daily and weekly trade counts are used for overtrading checks against configured limits.

## 8. Statistical significance and sample reliability

- t-stat of average R = mean(R) / (sample standard deviation(R) / sqrt(n)).
- |t| ≥ 2 is a rule of thumb, not a guarantee of statistical significance.
- Workbook suggests approximately 30 or more trades for playbook evaluation.
- Settings default minimum trades/playbook verdict = 30.
- Settings default minimum trades/breakdown reliability = 10.
- Concept contribution (average R with vs. without a concept) is observational and must not be described as causal.

## 9. Required formula audit before implementation

- [ ] Capture exact formulas for all calculated Trade Log columns AM–CD.
- [ ] Capture exact Dashboard formulas and their filter dependencies.
- [ ] Capture exact Playbooks verdict formula and threshold semantics.
- [ ] Capture all named ranges and dynamic lists.
- [ ] Capture all zero/blank/error handling.
- [ ] Build reference fixtures from workbook examples and independently calculated edge cases.
- [ ] Record formula parity results in `TEST_RESULTS.md`.

No formula should be implemented solely from this summary when the workbook contains an exact formula that can be inspected.
