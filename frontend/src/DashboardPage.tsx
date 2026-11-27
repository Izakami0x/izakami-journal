import { useEffect, useMemo, useState } from "react";

type PhaseFilter = "" | "BACKTEST" | "FORWARD_TEST";
type StatusFilter = "" | "TAKEN" | "MISSED";

interface PlaybookOption {
  id: string;
  name: string;
  is_archived: boolean;
}

interface DashboardFilters {
  playbook_id: string;
  from_date: string;
  to_date: string;
  phase: PhaseFilter;
  status: StatusFilter;
}

interface DashboardRiskReward {
  average_winner_r: string | null;
  average_loser_r: string | null;
  realized_reward_risk: string | null;
  average_mae_winners: string | null;
  average_mae_losers: string | null;
  average_mfe_winners: string | null;
  average_mfe_losers: string | null;
  winner_capture_pct: string | null;
  losers_mfe_at_least_1r_pct: string | null;
  winners_mae_at_least_half_r_pct: string | null;
  trades_with_both_excursions: number;
  eligible_trade_count: number;
}

interface DashboardTargetTest {
  target_r: string;
  eligible_count: number;
  reached_count: number;
  reach_probability: string | null;
  estimated_expectancy_r: string | null;
}

interface DashboardMetrics {
  current_equity: string | null;
  peak_equity: string | null;
  current_drawdown: string | null;
  current_drawdown_pct: string | null;
  max_drawdown: string | null;
  max_drawdown_pct: string | null;
  recovery_factor: string | null;
  risk_reward: DashboardRiskReward;
  target_tests: DashboardTargetTest[];
  trade_count: number;
  wins: number;
  losses: number;
  breakeven: number;
  win_rate: string | null;
  gross_profit: string | null;
  gross_loss: string | null;
  profit_factor: string | null;
  net_pl: string | null;
  average_net_pl: string | null;
  average_win_pl: string | null;
  average_loss_pl: string | null;
  payoff_ratio: string | null;
  expectancy_pl: string | null;
  largest_win: string | null;
  largest_loss: string | null;
  loss_rate: string | null;
  average_r: string | null;
  standard_deviation_r: string | null;
  t_stat: string | null;
  sample_vs_minimum: string;
  sample_size_ok: boolean;
  return_on_starting_balance: string | null;
}

interface DashboardResponse {
  filters: { playbook_id: string | null; from_date: string | null; to_date: string | null; phase: PhaseFilter | null; status: StatusFilter | null };
  eligible_trade_count: number;
  metrics: DashboardMetrics;
}

const EMPTY_FILTERS: DashboardFilters = {
  playbook_id: "",
  from_date: "",
  to_date: "",
  phase: "",
  status: "",
};

async function readError(response: Response): Promise<string> {
  try {
    const body: { detail?: unknown } = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail.map((item) =>
        typeof item === "object" && item !== null && "msg" in item
          ? String(item.msg)
          : "Invalid request",
      ).join("; ");
    }
  } catch {
    // Fall back to the HTTP status when the response has no JSON body.
  }
  return `Dashboard request failed (${response.status}). Try again.`;
}

function formatNumber(value: string | number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "string" && !Number.isFinite(Number(value))) return value;
  const number = Number(value);
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(number);
}

function formatPercent(value: string | null): string {
  return value === null ? "—" : `${formatNumber(Number(value) * 100, 1)}%`;
}

function formatR(value: string | null): string {
  return value === null ? "—" : `${formatNumber(value)}R`;
}

function Metric({ label, value, note, emphasis = false }: {
  label: string;
  value: string;
  note?: string;
  emphasis?: boolean;
}) {
  return (
    <article className={emphasis ? "dashboard-metric dashboard-metric-emphasis" : "dashboard-metric"}>
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
    </article>
  );
}

export default function DashboardPage() {
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS);
  const [playbooks, setPlaybooks] = useState<PlaybookOption[]>([]);
  const [playbookError, setPlaybookError] = useState("");
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [requestState, setRequestState] = useState<{
    key: string;
    error: string | null;
  } | null>(null);
  const [retry, setRetry] = useState(0);

  const reversedDates = Boolean(
    filters.from_date && filters.to_date && filters.from_date > filters.to_date,
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/playbooks", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return response.json() as Promise<PlaybookOption[]>;
      })
      .then((items) => setPlaybooks(items))
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setPlaybookError(reason.message);
        }
      });
    return () => controller.abort();
  }, []);

  const queryString = useMemo(() => {
    const query = new URLSearchParams();
    if (filters.playbook_id) query.set("playbook_id", filters.playbook_id);
    if (filters.from_date) query.set("from_date", filters.from_date);
    if (filters.to_date) query.set("to_date", filters.to_date);
    if (filters.phase) query.set("phase", filters.phase);
    if (filters.status) query.set("status", filters.status);
    return query.toString();
  }, [filters]);
  const requestKey = JSON.stringify([queryString, retry]);

  useEffect(() => {
    if (reversedDates) {
      return;
    }
    const controller = new AbortController();
    fetch(`/api/dashboard/aggregates${queryString ? `?${queryString}` : ""}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return response.json() as Promise<DashboardResponse>;
      })
      .then((result) => {
        if (!controller.signal.aborted) {
          setData(result);
          setRequestState({ key: requestKey, error: null });
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted && reason instanceof Error && reason.name !== "AbortError") {
          setRequestState({ key: requestKey, error: reason.message });
        }
      });
    return () => controller.abort();
  }, [queryString, requestKey, reversedDates]);

  const activeFilters = useMemo(() => {
    const entries: string[] = [];
    if (filters.playbook_id) {
      const selected = playbooks.find((item) => item.id === filters.playbook_id);
      entries.push(`Playbook: ${selected?.name ?? filters.playbook_id}`);
    }
    if (filters.from_date) entries.push(`From: ${filters.from_date}`);
    if (filters.to_date) entries.push(`To: ${filters.to_date}`);
    if (filters.phase) entries.push(`Phase: ${filters.phase === "BACKTEST" ? "Backtest" : "Forward test"}`);
    if (filters.status) entries.push(`Status: ${filters.status === "TAKEN" ? "Taken" : "Missed"}`);
    return entries;
  }, [filters, playbooks]);

  function updateFilter<K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const metrics = data?.metrics;
  const isLoading = !reversedDates && requestState?.key !== requestKey;
  const error = requestState?.key === requestKey ? requestState.error ?? "" : "";

  return (
    <div className="dashboard-page">
      <section className="dashboard-filter-panel" aria-labelledby="dashboard-filters-title">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">ANALYSIS CONTROLS</span>
            <h2 id="dashboard-filters-title">Dashboard filters</h2>
          </div>
          <button className="dashboard-reset" type="button" onClick={() => setFilters(EMPTY_FILTERS)} disabled={activeFilters.length === 0}>
            RESET FILTERS
          </button>
        </div>
        <div className="dashboard-filter-grid">
          <label className="dashboard-filter">
            <span>Playbook</span>
            <select value={filters.playbook_id} onChange={(event) => updateFilter("playbook_id", event.target.value)}>
              <option value="">All playbooks</option>
              {playbooks.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}{item.is_archived ? " (Archived)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="dashboard-filter">
            <span>From date</span>
            <input type="date" value={filters.from_date} onChange={(event) => updateFilter("from_date", event.target.value)} />
          </label>
          <label className="dashboard-filter">
            <span>To date</span>
            <input type="date" value={filters.to_date} onChange={(event) => updateFilter("to_date", event.target.value)} />
          </label>
          <label className="dashboard-filter">
            <span>Phase</span>
            <select value={filters.phase} onChange={(event) => updateFilter("phase", event.target.value as PhaseFilter)}>
              <option value="">All phases</option>
              <option value="BACKTEST">Backtest</option>
              <option value="FORWARD_TEST">Forward test</option>
            </select>
          </label>
          <label className="dashboard-filter">
            <span>Status</span>
            <select value={filters.status} onChange={(event) => updateFilter("status", event.target.value as StatusFilter)}>
              <option value="">All setups</option>
              <option value="TAKEN">Taken</option>
              <option value="MISSED">Missed</option>
            </select>
          </label>
        </div>
        {reversedDates && <p className="dashboard-error" role="alert">From date must not be later than To date. Adjust the date range to load results.</p>}
        {playbookError && <p className="dashboard-note" role="status">Playbook options could not be loaded: {playbookError}</p>}
        {activeFilters.length > 0 && (
          <div className="dashboard-active-filters" aria-label="Active filters">
            <span>ACTIVE</span>
            {activeFilters.map((item) => <span className="dashboard-filter-chip" key={item}>{item}</span>)}
          </div>
        )}
        <p className="dashboard-filter-note">Most metrics use all selected filters. Playbook, Phase, and Taken/Missed comparison tables retain the workbook's date-only comparison population.</p>
      </section>

      {isLoading && <div className="dashboard-state" role="status">Loading Dashboard metrics…</div>}
      {!isLoading && error && (
        <div className="dashboard-state dashboard-state-error" role="alert">
          <strong>Dashboard data unavailable</strong>
          <p>{error}</p>
          <button className="dashboard-reset" type="button" onClick={() => setRetry((value) => value + 1)}>RETRY</button>
        </div>
      )}
      {!isLoading && !error && !reversedDates && data && data.eligible_trade_count === 0 && (
        <div className="dashboard-state" role="status">
          <strong>No eligible trades match these filters.</strong>
          <p>Try a wider date range or reset one or more filters. Incomplete or statistically excluded trades are not included.</p>
        </div>
      )}
      {!isLoading && !error && !reversedDates && metrics && data && data.eligible_trade_count > 0 && (
        <>
          <section className="dashboard-performance" aria-labelledby="performance-title">
            <div className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">01 / PERFORMANCE</span>
                <h2 id="performance-title">Performance overview</h2>
              </div>
              <span className="dashboard-sample">{data.eligible_trade_count} ELIGIBLE TRADES</span>
            </div>
            <div className="dashboard-metric-grid">
              <Metric label="Net profit / loss" value={formatNumber(metrics.net_pl)} note="After fees and slippage where applicable" emphasis />
              <Metric label="Win rate" value={formatPercent(metrics.win_rate)} note={`W ${metrics.wins} · L ${metrics.losses} · BE ${metrics.breakeven}`} />
              <Metric label="Profit factor" value={formatNumber(metrics.profit_factor)} note="Gross profit ÷ gross loss" />
              <Metric label="Expectancy / trade" value={formatNumber(metrics.expectancy_pl)} note="Expected net P/L per eligible trade" />
              <Metric label="Average P/L per trade" value={formatNumber(metrics.average_net_pl)} note="Net P/L ÷ trades" />
              <Metric label="Total trades" value={formatNumber(metrics.trade_count, 0)} note={metrics.sample_size_ok ? "Sample size meets configured minimum" : `Below minimum sample · ${metrics.sample_vs_minimum}`} />
            </div>
            <div className="dashboard-secondary-metrics">
              <Metric label="Winning trades" value={formatNumber(metrics.wins, 0)} />
              <Metric label="Losing trades" value={formatNumber(metrics.losses, 0)} />
              <Metric label="Break-even trades" value={formatNumber(metrics.breakeven, 0)} />
              <Metric label="Average win" value={formatNumber(metrics.average_win_pl)} />
              <Metric label="Average loss (magnitude)" value={formatNumber(metrics.average_loss_pl)} />
              <Metric label="Payoff ratio" value={formatNumber(metrics.payoff_ratio)} />
              <Metric label="Gross profit" value={formatNumber(metrics.gross_profit)} />
              <Metric label="Gross loss (magnitude)" value={formatNumber(metrics.gross_loss)} />
              <Metric label="Largest win" value={formatNumber(metrics.largest_win)} />
              <Metric label="Largest loss" value={formatNumber(metrics.largest_loss)} />
              <Metric label="Loss rate" value={formatPercent(metrics.loss_rate)} />
              <Metric label="Return on starting balance" value={formatPercent(metrics.return_on_starting_balance)} />
              <Metric label="Average R-multiple" value={formatNumber(metrics.average_r)} />
              <Metric label="Std deviation of R" value={formatNumber(metrics.standard_deviation_r)} />
              <Metric label="t-stat of average R" value={formatNumber(metrics.t_stat)} note="Rule-of-thumb indicator only; not proof of a genuine edge." />
            </div>
          </section>
          <details className="dashboard-risk" open>
            <summary className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">02 / RISK</span>
                <h2>Risk &amp; reward</h2>
              </div>
              <span className="dashboard-sample">FILTERED ELIGIBLE TRADES</span>
            </summary>
            <div className="dashboard-risk-metrics">
              <Metric label="Maximum drawdown" value={formatNumber(metrics.max_drawdown)} />
              <Metric label="Maximum drawdown %" value={formatPercent(metrics.max_drawdown_pct)} />
              <Metric label="Current drawdown" value={formatNumber(metrics.current_drawdown)} />
              <Metric label="Current drawdown %" value={formatPercent(metrics.current_drawdown_pct)} />
              <Metric label="Current equity" value={formatNumber(metrics.current_equity)} />
              <Metric label="Peak equity" value={formatNumber(metrics.peak_equity)} />
              <Metric label="Recovery factor" value={formatNumber(metrics.recovery_factor)} note="Net P/L ÷ maximum drawdown" />
              <Metric label="Average winning R" value={formatNumber(metrics.risk_reward.average_winner_r)} />
              <Metric label="Average losing R" value={formatNumber(metrics.risk_reward.average_loser_r)} />
              <Metric label="Realized reward / risk" value={formatNumber(metrics.risk_reward.realized_reward_risk)} />
              <Metric label="Average MAE — winners" value={formatNumber(metrics.risk_reward.average_mae_winners)} />
              <Metric label="Average MAE — losers" value={formatNumber(metrics.risk_reward.average_mae_losers)} />
              <Metric label="Average MFE — winners" value={formatNumber(metrics.risk_reward.average_mfe_winners)} />
              <Metric label="Average MFE — losers" value={formatNumber(metrics.risk_reward.average_mfe_losers)} />
              <Metric label="Winner capture" value={formatPercent(metrics.risk_reward.winner_capture_pct)} />
              <Metric label="Losers with MFE ≥1R" value={formatPercent(metrics.risk_reward.losers_mfe_at_least_1r_pct)} />
              <Metric label="Winners with MAE ≥0.5R" value={formatPercent(metrics.risk_reward.winners_mae_at_least_half_r_pct)} />
              <Metric
                label="Trades with both MAE & MFE"
                value={formatNumber(metrics.risk_reward.trades_with_both_excursions, 0)}
                note={`Of ${metrics.risk_reward.eligible_trade_count} eligible trades`}
              />
            </div>
            <div className="dashboard-target-tests">
              <div className="dashboard-section-heading">
                <div>
                  <span className="dashboard-eyebrow">MFE DISTRIBUTION</span>
                  <h3>Target reach tests</h3>
                </div>
              </div>
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th scope="col">Target</th>
                      <th scope="col">Eligible</th>
                      <th scope="col">Reached</th>
                      <th scope="col">Reach rate</th>
                      <th scope="col">Estimated expectancy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.target_tests.map((item) => (
                      <tr key={item.target_r}>
                        <th scope="row">{formatNumber(item.target_r)}R</th>
                        <td>{formatNumber(item.eligible_count, 0)}</td>
                        <td>{formatNumber(item.reached_count, 0)}</td>
                        <td>{formatPercent(item.reach_probability)}</td>
                        <td>{formatR(item.estimated_expectancy_r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="dashboard-note">
                Optimistic upper-bound estimate only: it assumes a reached target occurred before the stop and that every non-reaching trade lost exactly 1R. MFE does not establish event order, so this is not a realized-execution backtest.
              </p>
              <p className="dashboard-note">
                MAE/MFE threshold metrics describe recorded excursion magnitudes only; they do not indicate whether an excursion happened before a stop or exit.
              </p>
            </div>
          </details>
        </>
      )}
    </div>
  );
}
