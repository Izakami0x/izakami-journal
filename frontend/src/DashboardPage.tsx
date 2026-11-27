import { useEffect, useMemo, useState } from "react";

interface PlaybookOption {
  id: string;
  name: string;
  is_archived: boolean;
}

interface SettingsResponse {
  profile: {
    pnl_mode: "R_ONLY" | "CURRENCY";
  };
}

interface DashboardFilters {
  playbook_id: string;
  from_date: string;
  to_date: string;
  phase: string;
  status: string;
}

interface DashboardMetrics {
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
  filters: DashboardFilters;
  eligible_trade_count: number;
  metrics: DashboardMetrics;
}

const emptyFilters: DashboardFilters = {
  playbook_id: "",
  from_date: "",
  to_date: "",
  phase: "",
  status: "",
};

const locale = undefined;

function formatDecimal(
  value: string | null | undefined,
  fractionDigits = 2,
  multiplier = 1n,
): string {
  if (value === null || value === undefined || value === "") return "—";
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return value;

  const negative = match[1] === "-";
  const whole = match[2];
  const fraction = match[3] ?? "";
  const divisor = 10n ** BigInt(fraction.length);
  const scale = 10n ** BigInt(fractionDigits);
  const unrounded = BigInt(whole + fraction) * multiplier * scale;
  const rounded = (unrounded + divisor / 2n) / divisor;
  const wholePart = rounded / scale;
  const fractionPart = (rounded % scale).toString().padStart(fractionDigits, "0");
  const groupedWhole = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    useGrouping: true,
  }).format(wholePart);
  const decimalSeparator = new Intl.NumberFormat(locale)
    .formatToParts(1.1)
    .find((part) => part.type === "decimal")?.value ?? ".";
  const sign = negative && rounded !== 0n ? "−" : "";
  return fractionDigits > 0
    ? `${sign}${groupedWhole}${decimalSeparator}${fractionPart}`
    : `${sign}${groupedWhole}`;
}

function formatPercent(value: string | null | undefined): string {
  return value === null || value === undefined
    ? "—"
    : `${formatDecimal(value, 1, 100n)}%`;
}

function formatSpecial(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  if (value === "no losses") return "No losses";
  if (value === "–" || value === "—") return "—";
  return formatDecimal(value);
}

async function responseError(response: Response): Promise<string> {
  try {
    const body: { detail?: unknown } = await response.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) {
      return body.detail
        .map((item) => {
          if (typeof item === "object" && item !== null && "msg" in item) {
            return String(item.msg);
          }
          return "Invalid request";
        })
        .join("; ");
    }
  } catch {
    // Use the status-based fallback when the response is not JSON.
  }
  return `Request failed (${response.status}). Please try again.`;
}

async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(await responseError(response));
  return (await response.json()) as T;
}

function MetricCard({
  label,
  value,
  note,
  emphasis = "normal",
}: {
  label: string;
  value: string;
  note?: string;
  emphasis?: "normal" | "positive" | "negative";
}) {
  return (
    <article className="dashboard-metric">
      <span className="dashboard-metric-label">{label}</span>
      <strong className={`dashboard-metric-value dashboard-value-${emphasis}`}>{value}</strong>
      {note && <small className="dashboard-metric-note">{note}</small>}
    </article>
  );
}

export default function DashboardPage() {
  const [playbooks, setPlaybooks] = useState<PlaybookOption[]>([]);
  const [pnlMode, setPnlMode] = useState<"R_ONLY" | "CURRENCY" | null>(null);
  const [metadataLoading, setMetadataLoading] = useState(true);
  const [metadataError, setMetadataError] = useState("");
  const [filters, setFilters] = useState<DashboardFilters>(emptyFilters);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      requestJson<PlaybookOption[]>("/api/playbooks", controller.signal),
      requestJson<SettingsResponse>("/api/settings", controller.signal),
    ])
      .then(([playbookRows, settings]) => {
        setPlaybooks(playbookRows);
        setPnlMode(settings.profile.pnl_mode);
      })
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setMetadataError(
          reason instanceof Error ? reason.message : "Could not load Dashboard options.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setMetadataLoading(false);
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

  const invalidDateRange = Boolean(
    filters.from_date && filters.to_date && filters.from_date > filters.to_date,
  );

  useEffect(() => {
    if (invalidDateRange) {
      setData(null);
      setError("");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError("");
    const url = queryString
      ? `/api/dashboard/aggregates?${queryString}`
      : "/api/dashboard/aggregates";

    requestJson<DashboardResponse>(url, controller.signal)
      .then(setData)
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setData(null);
        setError(reason instanceof Error ? reason.message : "Could not load Dashboard metrics.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [invalidDateRange, queryString]);

  function updateFilter<K extends keyof DashboardFilters>(
    key: K,
    value: DashboardFilters[K],
  ) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  const activeFilterCount = Object.values(filters).filter(Boolean).length;
  const metrics = data?.metrics;
  const emptyPopulation = data !== null && data.eligible_trade_count === 0;

  return (
    <div className="dashboard-page">
      <section className="dashboard-filter-panel" aria-labelledby="dashboard-filters-title">
        <div className="dashboard-filter-heading">
          <div>
            <span className="dashboard-eyebrow">DATASET SCOPE</span>
            <h2 id="dashboard-filters-title">Dashboard filters</h2>
          </div>
          <button
            className="dashboard-reset"
            type="button"
            onClick={() => setFilters(emptyFilters)}
            disabled={activeFilterCount === 0}
          >
            Reset filters
          </button>
        </div>
        <div className="dashboard-filter-grid">
          <label className="dashboard-field">
            <span>Playbook</span>
            <select
              value={filters.playbook_id}
              onChange={(event) => updateFilter("playbook_id", event.target.value)}
            >
              <option value="">All playbooks</option>
              {playbooks.map((playbook) => (
                <option key={playbook.id} value={playbook.id}>
                  {playbook.name}{playbook.is_archived ? " (archived)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="dashboard-field">
            <span>From date</span>
            <input
              type="date"
              value={filters.from_date}
              onChange={(event) => updateFilter("from_date", event.target.value)}
            />
          </label>
          <label className="dashboard-field">
            <span>To date</span>
            <input
              type="date"
              value={filters.to_date}
              onChange={(event) => updateFilter("to_date", event.target.value)}
            />
          </label>
          <label className="dashboard-field">
            <span>Phase</span>
            <select
              value={filters.phase}
              onChange={(event) => updateFilter("phase", event.target.value)}
            >
              <option value="">All phases</option>
              <option value="BACKTEST">Backtest</option>
              <option value="FORWARD_TEST">Forward test</option>
            </select>
          </label>
          <label className="dashboard-field">
            <span>Status</span>
            <select
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">All setups</option>
              <option value="TAKEN">Taken</option>
              <option value="MISSED">Missed</option>
            </select>
          </label>
        </div>
        <div className="dashboard-filter-meta">
          <span>{activeFilterCount === 0 ? "Showing all eligible Trades" : `${activeFilterCount} active filter${activeFilterCount === 1 ? "" : "s"}`}</span>
          <span>COMBINED FILTER POPULATION</span>
        </div>
        {invalidDateRange && (
          <p className="dashboard-inline-error" role="alert">
            The From date must be on or before the To date.
          </p>
        )}
        {metadataError && (
          <p className="dashboard-inline-error" role="alert">
            Dashboard filter options: {metadataError}
          </p>
        )}
        {metadataLoading && <p className="dashboard-muted">Loading filter options…</p>}
      </section>

      <section className="dashboard-section" aria-labelledby="dashboard-performance-title">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-eyebrow">01 / PERFORMANCE</span>
            <h2 id="dashboard-performance-title">Performance</h2>
            <p>Profitability and edge metrics for the selected eligible Trade population.</p>
          </div>
          <span className="dashboard-mode">
            {pnlMode === "R_ONLY"
              ? "R-ONLY MODE"
              : pnlMode === "CURRENCY"
                ? "CURRENCY MODE"
                : "P/L MODE UNAVAILABLE"}
          </span>
        </div>

        <div className="dashboard-status-line" role="status" aria-live="polite">
          {loading ? "Updating performance…" : error ? "Performance unavailable" : metrics ? `${data?.eligible_trade_count ?? 0} eligible trades` : "Waiting for data"}
        </div>
        {error && <div className="dashboard-state dashboard-state-error" role="alert">{error}</div>}
        {!error && !invalidDateRange && emptyPopulation && (
          <div className="dashboard-state">
            <strong>No eligible Trades in this filter selection.</strong>
            <p>Try widening the date range or clearing one or more filters.</p>
          </div>
        )}
        {metrics && !error && (
          <>
            <div className="dashboard-metric-grid dashboard-metric-grid-primary">
              <MetricCard label="Net P/L" value={formatDecimal(metrics.net_pl)} emphasis={
                !metrics.net_pl || /^-?0(?:\.0*)?$/.test(metrics.net_pl)
                  ? "normal"
                  : metrics.net_pl.startsWith("-") ? "negative" : "positive"
              } note="Included Trade outcomes" />
              <MetricCard label="Win rate" value={formatPercent(metrics.win_rate)} note="Break-even Trades are not wins" />
              <MetricCard label="Profit factor" value={formatSpecial(metrics.profit_factor)} note="Gross profit ÷ gross loss" />
              <MetricCard label="Expectancy" value={formatDecimal(metrics.expectancy_pl)} note="Average expected P/L per Trade" />
              <MetricCard label="Average P/L" value={formatDecimal(metrics.average_net_pl)} note="Net P/L ÷ eligible Trades" />
              <MetricCard label="Trade count" value={String(metrics.trade_count)} note={metrics.sample_vs_minimum} />
            </div>

            <div className="dashboard-metric-group">
              <h3>Outcomes and averages</h3>
              <div className="dashboard-metric-grid">
                <MetricCard label="Wins" value={String(metrics.wins)} />
                <MetricCard label="Losses" value={String(metrics.losses)} />
                <MetricCard label="Break-even" value={String(metrics.breakeven)} />
                <MetricCard label="Average win" value={formatDecimal(metrics.average_win_pl)} />
                <MetricCard label="Average loss" value={formatDecimal(metrics.average_loss_pl)} />
                <MetricCard label="Payoff ratio" value={formatSpecial(metrics.payoff_ratio)} />
              </div>
            </div>

            <div className="dashboard-metric-group">
              <h3>Profit distribution</h3>
              <div className="dashboard-metric-grid">
                <MetricCard label="Gross profit" value={formatDecimal(metrics.gross_profit)} />
                <MetricCard label="Gross loss" value={formatDecimal(metrics.gross_loss)} />
                <MetricCard label="Largest win" value={formatDecimal(metrics.largest_win)} />
                <MetricCard label="Largest loss" value={formatDecimal(metrics.largest_loss)} />
                <MetricCard label="Loss rate" value={formatPercent(metrics.loss_rate)} />
                <MetricCard label="Return on starting balance" value={formatPercent(metrics.return_on_starting_balance)} />
              </div>
            </div>

            <div className="dashboard-metric-group">
              <h3>R-multiple and sample context</h3>
              <div className="dashboard-metric-grid">
                <MetricCard
                  label="Average R"
                  value={metrics.average_r === null ? "—" : `${formatDecimal(metrics.average_r)} R`}
                />
                <MetricCard
                  label="Standard deviation"
                  value={metrics.standard_deviation_r === null
                    ? "—"
                    : `${formatDecimal(metrics.standard_deviation_r)} R`}
                />
                <MetricCard label="Dashboard t-stat" value={formatDecimal(metrics.t_stat)} note="Rule-of-thumb context; not proof of an edge" />
                <MetricCard
                  label="Minimum sample"
                  value={metrics.sample_size_ok ? "Threshold met" : "Below threshold"}
                  note={metrics.sample_vs_minimum}
                  emphasis={metrics.sample_size_ok ? "positive" : "normal"}
                />
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
