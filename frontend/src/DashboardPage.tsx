import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";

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

interface DashboardPerformanceSummary {
  trades: number;
  win_rate: string | null;
  net_pl: string | null;
  average_pl: string | null;
  average_r: string | null;
  profit_factor: string | null;
  average_adherence: string | null;
  flag?: string | null;
}

interface DashboardExecutionBehavior {
  kpis: {
    adherence_target: string;
    below_adherence_target: boolean;
    average_rule_adherence: string | null;
    plan_followed_rate: string | null;
    plan_followed_count: number;
    day_win_rate: string | null;
    max_win_streak: number;
    max_loss_streak: number;
    days_traded: number;
    weeks_traded: number;
    average_trades_per_day: string | null;
    most_trades_in_one_day: number;
    most_trades_in_one_week: number;
    days_over_daily_limit: number;
    weeks_over_weekly_limit: number;
    best_day_net_pl: string | null;
    worst_day_net_pl: string | null;
    winning_days: number;
    losing_days: number;
    trades_with_mistake_tag: number;
    mistake_tag_share: string;
    full_screenshot_evidence_trades: number;
    full_screenshot_evidence_share: string | null;
    trades_with_veto: number;
    backtest_trades: number;
    forward_test_trades: number;
    current_streak: number;
    losing_streak_alert: boolean;
    losing_streak_alert_threshold: number;
  };
  plan_followed_comparison: {
    followed: DashboardPerformanceSummary;
    not_followed: DashboardPerformanceSummary;
  };
  adherence_bands: Record<string, DashboardPerformanceSummary>;
  mistake_tag_performance: Record<string, DashboardPerformanceSummary>;
}


interface DashboardComparisonRow extends DashboardPerformanceSummary { flag?: string | null; }
interface DashboardDateComparisons {
  playbooks: (DashboardComparisonRow & { playbook_id: string; name: string; is_archived: boolean; t_stat: string | null; verdict: string })[];
  phases: (DashboardComparisonRow & { phase: string })[];
  statuses: (DashboardComparisonRow & { status: string })[];
}
interface DashboardStandardBreakdownRow extends DashboardPerformanceSummary { flag: string | null; }
interface DashboardConceptBreakdown {
  concept_id: string; name: string; role: string; is_archived: boolean;
  present: { trades: number; win_rate: string | null; average_r: string | null };
  not_present: { trades: number; win_rate: string | null; average_r: string | null };
  average_r_difference: string | null; flag: string | null;
}
interface DashboardEntityBreakdowns {
  instruments: (DashboardStandardBreakdownRow & { symbol: string; symbol_key: string })[];
  directions: (DashboardStandardBreakdownRow & { direction: string })[];
  concepts: DashboardConceptBreakdown[];
  sessions: (DashboardStandardBreakdownRow & { session: string; session_id: string; start_hour: number })[];
  weekdays: (DashboardStandardBreakdownRow & { weekday: string; weekday_number: number })[];
  entry_hours: (DashboardStandardBreakdownRow & { hour: number })[];
}

interface DashboardSettings {
  profile: {
    max_trades_day: number;
    max_trades_week: number;
  };
}

interface DashboardEquityPoint {
  trade_index: number;
  equity: string;
  drawdown_pct: string;
}

interface DashboardCalendarDay {
  date: string;
  net_r: string;
  trade_count: number;
}
interface DashboardCalendarWeek {
  week_index: number;
  net_r: string;
  trade_count: number;
}
interface DashboardMonthlyRCalendar {
  month: string;
  days: DashboardCalendarDay[];
  weeks: DashboardCalendarWeek[];
}

interface DashboardMetrics {
  equity_curve: DashboardEquityPoint[];
  monthly_r_calendar: DashboardMonthlyRCalendar[];
  current_equity: string | null;
  peak_equity: string | null;
  current_drawdown: string | null;
  current_drawdown_pct: string | null;
  max_drawdown: string | null;
  max_drawdown_pct: string | null;
  recovery_factor: string | null;
  risk_reward: DashboardRiskReward;
  target_tests: DashboardTargetTest[];
  execution_behavior: DashboardExecutionBehavior;
  date_range_comparisons: DashboardDateComparisons;
  per_entity_breakdowns: DashboardEntityBreakdowns;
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

function formatSignedR(value: string): string {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  const sign = number > 0 ? "+" : number < 0 ? "−" : "";
  return `${sign}${formatNumber(Math.abs(number).toString())}R`;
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

function PerformanceTable({ title, rows }: {
  title: string;
  rows: { label: string; summary: DashboardPerformanceSummary }[];
}) {
  return (
    <section className="dashboard-execution-table" aria-label={title}>
      <h3>{title}</h3>
      <div className="dashboard-table-wrap">
        <table className="dashboard-table">
          <thead>
            <tr>
              <th scope="col">{title === "Mistake-tag performance" ? "Tag" : "Group"}</th>
              <th scope="col">Trades</th>
              <th scope="col">Win rate</th>
              <th scope="col">Net P/L</th>
              <th scope="col">Average P/L</th>
              <th scope="col">Average R</th>
              <th scope="col">Profit factor</th>
              <th scope="col">Average adherence</th>
              <th scope="col">Sample</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, summary }) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>{formatNumber(summary.trades, 0)}</td>
                <td>{formatPercent(summary.win_rate)}</td>
                <td>{formatNumber(summary.net_pl)}</td>
                <td>{formatNumber(summary.average_pl)}</td>
                <td>{formatR(summary.average_r)}</td>
                <td>{formatNumber(summary.profit_factor)}</td>
                <td>{formatPercent(summary.average_adherence)}</td>
                <td>{summary.flag ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="dashboard-note">No configured groups are available.</p>}
    </section>
  );
}


function MarketTable({ title, rows, keyName }: {
  title: string;
  rows: { label: string; summary: DashboardPerformanceSummary; flag?: string | null; archived?: boolean }[];
  keyName?: string;
}) {
  return <section className="dashboard-market-table" aria-label={title}>
    <h3>{title}</h3><div className="dashboard-table-wrap"><table className="dashboard-table">
      <thead><tr><th scope="col">{keyName ?? "Group"}</th><th scope="col">Trades</th><th scope="col">Win rate</th><th scope="col">Net P/L</th><th scope="col">Average P/L</th><th scope="col">Average R</th><th scope="col">Profit factor</th><th scope="col">Average adherence</th><th scope="col">Sample</th></tr></thead>
      <tbody>{rows.map((row) => <tr key={row.label}><th scope="row">{row.label}{row.archived ? " (Archived)" : ""}</th><td>{formatNumber(row.summary.trades, 0)}</td><td>{formatPercent(row.summary.win_rate)}</td><td>{formatNumber(row.summary.net_pl)}</td><td>{formatNumber(row.summary.average_pl)}</td><td>{formatR(row.summary.average_r)}</td><td>{formatNumber(row.summary.profit_factor)}</td><td>{formatPercent(row.summary.average_adherence)}</td><td>{row.flag ?? "—"}</td></tr>)}</tbody>
    </table></div>{rows.length === 0 && <p className="dashboard-note">No configured groups are available.</p>}
  </section>;
}
interface DashboardComparisonDisplayRow extends DashboardComparisonRow {
  playbook_id?: string;
  name?: string;
  is_archived?: boolean;
  t_stat?: string | null;
  verdict?: string;
  phase?: string;
  status?: string;
}

function MarketComparison({ title, rows, labelKey, playbook = false }: {
  title: string; rows: DashboardComparisonDisplayRow[];
  labelKey: "name" | "phase" | "status"; playbook?: boolean;
}) {
  return <section className="dashboard-market-table" aria-label={title}><h3>{title}</h3>
    <div className="dashboard-table-wrap"><table className="dashboard-table">
      <thead><tr><th scope="col">{labelKey === "name" ? "Playbook" : labelKey === "phase" ? "Phase" : "Status"}</th><th scope="col">Trades</th><th scope="col">Win rate</th><th scope="col">Net P/L</th><th scope="col">Average P/L</th><th scope="col">Average R</th><th scope="col">Profit factor</th><th scope="col">Average adherence</th>{playbook ? <><th scope="col">t-stat</th><th scope="col">Verdict</th></> : <th scope="col">Sample</th>}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={String(row.playbook_id ?? row.phase ?? row.status ?? index)}><th scope="row">{String(row[labelKey] ?? "—")}{row.is_archived === true ? " (Archived)" : ""}</th><td>{formatNumber(row.trades, 0)}</td><td>{formatPercent(row.win_rate)}</td><td>{formatNumber(row.net_pl)}</td><td>{formatNumber(row.average_pl)}</td><td>{formatR(row.average_r)}</td><td>{formatNumber(row.profit_factor)}</td><td>{formatPercent(row.average_adherence)}</td>{playbook ? <><td>{formatNumber(row.t_stat as string | null)}</td><td>{String(row.verdict ?? "—")}</td></> : <td>{String(row.flag ?? "—")}</td>}</tr>)}</tbody>
    </table></div>
  </section>;
}
function MarketBehaviour({ comparisons, breakdowns }: { comparisons: DashboardDateComparisons; breakdowns: DashboardEntityBreakdowns }) {
  const standardRows = (rows: object[], key: string) => rows.map((item) => { const row = item as Record<string, unknown>; return ({
    label: key === "hour" ? String(row[key] ?? "—").padStart(2, "0") + ":00" : String(row[key] ?? "—"), summary: row as unknown as DashboardPerformanceSummary,
    flag: typeof row.flag === "string" ? row.flag : null, archived: row.is_archived === true,
  }); });
  return <details className="dashboard-market" open><summary className="dashboard-section-heading">
    <div><span className="dashboard-eyebrow">04 / MARKET BEHAVIOUR</span><h2>Market behaviour</h2></div><span className="dashboard-sample">WORKBOOK BREAKDOWNS</span>
  </summary><div className="dashboard-market-content">
    <p className="dashboard-note">Playbook, Phase, and Taken/Missed comparisons use the selected date range only and intentionally ignore the Playbook, Phase, and Status filters. Other breakdowns use all selected filters.</p>
    <div className="dashboard-market-grid">
      <MarketComparison title="Playbook comparison · date range only" rows={comparisons.playbooks} labelKey="name" playbook />
      <MarketComparison title="Phase comparison · date range only" rows={comparisons.phases} labelKey="phase" />
      <MarketComparison title="Taken vs. Missed · date range only" rows={comparisons.statuses} labelKey="status" />
      <MarketTable title="Instrument breakdown" rows={standardRows(breakdowns.instruments, "symbol")} />
      <MarketTable title="Direction breakdown" rows={standardRows(breakdowns.directions, "direction")} />
      <section className="dashboard-market-table" aria-label="Concept contribution"><h3>Concept contribution · observational, not causal</h3><div className="dashboard-table-wrap"><table className="dashboard-table">
        <thead><tr><th scope="col">Concept</th><th scope="col">Present trades</th><th scope="col">Present win rate</th><th scope="col">Present avg R</th><th scope="col">Not-present trades</th><th scope="col">Not-present win rate</th><th scope="col">Not-present avg R</th><th scope="col">Difference (R)</th><th scope="col">Sample</th></tr></thead>
        <tbody>{breakdowns.concepts.map((row) => <tr key={row.concept_id}><th scope="row">{row.name} ({row.role}){row.is_archived ? " (Archived)" : ""}</th><td>{formatNumber(row.present.trades, 0)}</td><td>{formatPercent(row.present.win_rate)}</td><td>{formatR(row.present.average_r)}</td><td>{formatNumber(row.not_present.trades, 0)}</td><td>{formatPercent(row.not_present.win_rate)}</td><td>{formatR(row.not_present.average_r)}</td><td>{formatR(row.average_r_difference)}</td><td>{row.flag ?? "—"}</td></tr>)}</tbody>
      </table></div>{breakdowns.concepts.length === 0 && <p className="dashboard-note">No configured concepts are available.</p>}<p className="dashboard-note">“Not present” includes false and unset Concept selections. Differences are descriptive associations, not causal effects.</p></section>
      <MarketTable title="Session / killzone breakdown" rows={standardRows(breakdowns.sessions, "session")} />
      <MarketTable title="Day-of-week breakdown" rows={standardRows(breakdowns.weekdays, "weekday")} />
      <MarketTable title="Entry-hour breakdown" rows={standardRows(breakdowns.entry_hours, "hour")} />
    </div>
  </div></details>;
}


type DashboardChartValue = { label: string; value: string | null };

function DashboardChartCard({ title, children, note }: {
  title: string;
  children: ReactNode;
  note?: string;
}) {
  return <section className="dashboard-chart-card" aria-label={title}>
    <h3>{title}</h3>
    {children}
    {note && <p className="dashboard-note">{note}</p>}
  </section>;
}

function DashboardLineChart({ title, points, valueLabel, formatAxis, area = false }: {
  title: string;
  points: { x: number; y: number }[];
  valueLabel: string;
  formatAxis: (value: number) => string;
  area?: boolean;
}) {
  const width = 720;
  const height = 280;
  const left = 76;
  const right = 20;
  const top = 18;
  const bottom = 48;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  if (points.length === 0) {
    return <DashboardChartCard title={title}><p className="dashboard-chart-empty">No eligible chart data for these filters.</p></DashboardChartCard>;
  }
  const values = points.map((point) => point.y);
  let min = values.reduce((current, value) => Math.min(current, value), area ? 0 : Number.POSITIVE_INFINITY);
  let max = values.reduce((current, value) => Math.max(current, value), area ? 0 : Number.NEGATIVE_INFINITY);
  if (min === max) {
    const padding = Math.abs(min) * 0.05 || 1;
    min -= padding;
    max += padding;
  } else {
    const padding = (max - min) * 0.08;
    min -= padding;
    max += padding;
  }
  if (area) min = Math.min(0, min);
  const xAt = (index: number) => left + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yAt = (value: number) => top + ((max - value) / (max - min)) * plotHeight;
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${xAt(index).toFixed(2)} ${yAt(point.y).toFixed(2)}`).join(" ");
  const areaPath = `${path} L ${xAt(points.length - 1).toFixed(2)} ${yAt(0).toFixed(2)} L ${xAt(0).toFixed(2)} ${yAt(0).toFixed(2)} Z`;
  const ticks = Array.from({ length: 5 }, (_, index) => max - ((max - min) * index) / 4);
  const xLabelIndexes = Array.from(new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]));
  return <DashboardChartCard title={title}>
    <div className="dashboard-chart-viewport">
      <svg className="dashboard-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
        <title>{title}</title>
        <desc>{`${valueLabel} by filtered eligible trade number.`}</desc>
        {ticks.map((tick, index) => <g key={index}>
          <line x1={left} x2={width - right} y1={yAt(tick)} y2={yAt(tick)} className="dashboard-chart-gridline" />
          <text x={left - 10} y={yAt(tick) + 4} textAnchor="end" className="dashboard-chart-axis-text">{formatAxis(tick)}</text>
        </g>)}
        {(area || (min <= 0 && max >= 0)) && <line x1={left} x2={width - right} y1={yAt(0)} y2={yAt(0)} className="dashboard-chart-zero" />}
        {area && <path d={areaPath} className="dashboard-chart-area" />}
        <path d={path} className="dashboard-chart-line" />
        {points.length <= 60 && points.map((point, index) => <circle key={point.x} cx={xAt(index)} cy={yAt(point.y)} r="3" className="dashboard-chart-point"><title>{`Trade ${point.x}: ${formatAxis(point.y)}`}</title></circle>)}
        {xLabelIndexes.map((pointIndex, index) => <text key={points[pointIndex].x} x={xAt(pointIndex)} y={height - 15} textAnchor={index === 0 ? "start" : index === xLabelIndexes.length - 1 ? "end" : "middle"} className="dashboard-chart-axis-text">{points[pointIndex].x}</text>)}
        <text x={left + plotWidth / 2} y={height - 1} textAnchor="middle" className="dashboard-chart-axis-title">Trade # (filtered)</text>
        <text transform={`translate(16 ${top + plotHeight / 2}) rotate(-90)`} textAnchor="middle" className="dashboard-chart-axis-title">{valueLabel}</text>
      </svg>
    </div>
  </DashboardChartCard>;
}

function DashboardHorizontalBarChart({ title, rows, valueLabel }: {
  title: string;
  rows: DashboardChartValue[];
  valueLabel: string;
}) {
  const values = rows.map((row) => row.value === null ? null : Number(row.value));
  const validValues = values.filter((value): value is number => value !== null && Number.isFinite(value));
  if (rows.length === 0) {
    return <DashboardChartCard title={title}><p className="dashboard-chart-empty">No configured categories are available.</p></DashboardChartCard>;
  }
  const negativeExtent = Math.abs(validValues.reduce((minimum, value) => Math.min(minimum, value), 0));
  const positiveExtent = validValues.reduce((maximum, value) => Math.max(maximum, value), 0);
  const totalExtent = negativeExtent + positiveExtent || 1;
  const zeroPosition = negativeExtent + positiveExtent === 0 ? 50 : (negativeExtent / totalExtent) * 100;
  return <DashboardChartCard title={title}>
    <div className="dashboard-chart-category-list" role="img" aria-label={title} aria-description={`${valueLabel} by every returned category: ${rows.map((row) => `${row.label}, ${row.value === null ? "unavailable" : formatNumber(row.value)}`).join("; ")}. Bars diverge from zero.`}>
      {rows.map((row, index) => {
        const value = values[index];
        const valid = value !== null && Number.isFinite(value);
        const negativeWidth = value !== null && Number.isFinite(value) && value < 0 && negativeExtent > 0 ? (Math.abs(value) / negativeExtent) * zeroPosition : 0;
        const positiveWidth = value !== null && Number.isFinite(value) && value > 0 && positiveExtent > 0 ? (value / positiveExtent) * (100 - zeroPosition) : 0;
        return <div className="dashboard-chart-category-row" key={row.label} aria-label={`${row.label}: ${valid ? formatNumber(row.value) : "unavailable"}`}>
          <span className="dashboard-chart-category-label">{row.label}</span>
          <div className="dashboard-chart-track" style={{ "--zero-position": `${zeroPosition}%` } as CSSProperties & { "--zero-position": string }}>
            {negativeWidth > 0 && <span className="dashboard-chart-fill dashboard-chart-fill-negative" title={`${row.label}: ${formatNumber(row.value)}`} style={{ left: `${zeroPosition - negativeWidth}%`, width: `${negativeWidth}%` }} />}
            {positiveWidth > 0 && <span className="dashboard-chart-fill dashboard-chart-fill-positive" title={`${row.label}: ${formatNumber(row.value)}`} style={{ left: `${zeroPosition}%`, width: `${positiveWidth}%` }} />}
          </div>
          <span className="dashboard-chart-category-value">{valid ? formatNumber(row.value, 0) : <em className="dashboard-chart-null">—</em>}</span>
        </div>;
      })}
    </div>
    <p className="dashboard-note">Zero baseline · all returned categories shown</p>
  </DashboardChartCard>;
}

function DashboardColumnChart({ title, rows, valueLabel, formatAxis }: {
  title: string;
  rows: DashboardChartValue[];
  valueLabel: string;
  formatAxis: (value: number) => string;
}) {
  const values = rows.map((row) => row.value === null ? null : Number(row.value));
  const validValues = values.filter((value): value is number => value !== null && Number.isFinite(value));
  if (rows.length === 0) {
    return <DashboardChartCard title={title}><p className="dashboard-chart-empty">No entry-hour rows are available.</p></DashboardChartCard>;
  }
  const width = 560, height = 280, left = 54, right = 12, top = 18, bottom = 42;
  const plotWidth = width - left - right, plotHeight = height - top - bottom;
  let min = validValues.reduce((current, value) => Math.min(current, value), 0);
  let max = validValues.reduce((current, value) => Math.max(current, value), 0);
  if (min === max) { min = -1; max = 1; }
  const yAt = (value: number) => top + ((max - value) / (max - min)) * plotHeight;
  const zeroY = yAt(0);
  const band = plotWidth / Math.max(rows.length, 1);
  const barWidth = Math.max(2, Math.min(18, band * 0.66));
  const ticks = Array.from({ length: 5 }, (_, index) => max - ((max - min) * index) / 4);
  return <DashboardChartCard title={title} note="Blank bars indicate unavailable values, not zero. Hours remain in API order.">
    <div className="dashboard-chart-viewport">
      <svg className="dashboard-chart-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
        <title>{title}</title>
        <desc>{`${valueLabel} by entry hour in chronological order. ${rows.map((row) => `${row.label}: ${row.value === null ? "unavailable" : formatNumber(row.value)}`).join("; ")}. All returned hour slots are retained; unavailable values are not plotted as zero.`}</desc>
        {ticks.map((tick, index) => <g key={index}>
          <line x1={left} x2={width - right} y1={yAt(tick)} y2={yAt(tick)} className="dashboard-chart-gridline" />
          <text x={left - 8} y={yAt(tick) + 4} textAnchor="end" className="dashboard-chart-axis-text">{formatAxis(tick)}</text>
        </g>)}
        <line x1={left} x2={width - right} y1={zeroY} y2={zeroY} className="dashboard-chart-zero" />
        {rows.map((row, index) => {
          const value = values[index];
          if (value === null || !Number.isFinite(value) || value === 0) return null;
          const x = left + band * index + (band - barWidth) / 2;
          const y = Math.min(yAt(value), zeroY);
          return <rect key={row.label} x={x} y={y} width={barWidth} height={Math.max(0, Math.abs(zeroY - yAt(value)))} className={value < 0 ? "dashboard-chart-bar-negative" : "dashboard-chart-bar"}><title>{`${row.label}: ${formatNumber(row.value)}`}</title></rect>;
        })}
        {rows.map((row, index) => index % 3 === 0 || index === rows.length - 1 ? <text key={row.label} x={left + band * (index + 0.5)} y={height - 13} textAnchor="middle" className="dashboard-chart-hour-label">{row.label.slice(0, 2)}</text> : null)}
        <text transform={`translate(15 ${top + plotHeight / 2}) rotate(-90)`} textAnchor="middle" className="dashboard-chart-axis-title">{valueLabel}</text>
      </svg>
    </div>
  </DashboardChartCard>;
}

function DashboardMonthlyRCalendar({ months }: { months: DashboardMonthlyRCalendar[] }) {
  const latestMonth = months.length > 0
    ? months[months.length - 1].month
    : `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
  const [monthOverride, setMonthOverride] = useState<string | null>(null);
  const visibleMonth = monthOverride ?? latestMonth;
  const [yearText, monthText] = visibleMonth.split("-");
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const monthData = months.find((item) => item.month === visibleMonth);
  const firstDay = new Date(year, monthNumber - 1, 1);
  const sundayOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const weekCount = Math.ceil((sundayOffset + daysInMonth) / 7);
  const dayMap = new Map((monthData?.days ?? []).map((item) => [item.date, item]));
  const weekMap = new Map((monthData?.weeks ?? []).map((item) => [item.week_index, item]));
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(firstDay);

  function moveMonth(offset: number) {
    const next = new Date(year, monthNumber - 1 + offset, 1);
    setMonthOverride(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  }

  return <section className="dashboard-monthly-r" aria-label="Monthly R calendar">
    <div className="dashboard-r-calendar-header">
      <div>
        <span className="dashboard-eyebrow">MONTHLY PERFORMANCE</span>
        <h2>R per month</h2>
        <p className="dashboard-note">Daily net R and trade count, with weekly totals. Uses the current Dashboard filters.</p>
      </div>
      <div className="dashboard-r-calendar-navigation">
        <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
        <strong aria-live="polite">{monthLabel}</strong>
        <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
      </div>
    </div>
    <div
      className="dashboard-r-calendar-grid"
      role="grid"
      aria-label={`${monthLabel} trading results`}
    >
      <div className="dashboard-r-calendar-row dashboard-r-calendar-weekdays" role="row">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) =>
          <div role="columnheader" key={day}>{day}</div>,
        )}
        <div role="columnheader">Week</div>
      </div>
      {Array.from({ length: weekCount }, (_, weekIndex) => {
        const week = weekMap.get(weekIndex);
        return <div className="dashboard-r-calendar-row" role="row" key={weekIndex}>
          {Array.from({ length: 7 }, (_, weekday) => {
            const dayNumber = weekIndex * 7 + weekday - sundayOffset + 1;
            if (dayNumber < 1 || dayNumber > daysInMonth) {
              return <div
                className="dashboard-r-calendar-outside"
                role="gridcell"
                aria-hidden="true"
                key={weekday}
              />;
            }
            const dateKey = `${visibleMonth}-${String(dayNumber).padStart(2, "0")}`;
            const day = dayMap.get(dateKey);
            let dayClass = "empty";
            if (day) {
              if (Number(day.net_r) > 0) dayClass = "positive";
              else if (Number(day.net_r) < 0) dayClass = "negative";
              else dayClass = "flat";
            }
            return <div
              className={`dashboard-r-calendar-day ${dayClass}`}
              role="gridcell"
              aria-label={day
                ? `${dateKey}: ${formatSignedR(day.net_r)}, ${day.trade_count} ${day.trade_count === 1 ? "trade" : "trades"}`
                : `${dateKey}: no eligible trades`}
              key={weekday}
            >
              <span className="dashboard-r-calendar-date">{dayNumber}</span>
              {day && <>
                <strong>{formatSignedR(day.net_r)}</strong>
                <small>{day.trade_count} {day.trade_count === 1 ? "trade" : "trades"}</small>
              </>}
            </div>;
          })}
          <div
            className="dashboard-r-calendar-week-total"
            role="gridcell"
            aria-label={week && week.trade_count > 0
              ? `Week ${weekIndex + 1}: ${formatSignedR(week.net_r)}, ${week.trade_count} ${week.trade_count === 1 ? "trade" : "trades"}`
              : `Week ${weekIndex + 1}: no eligible trades`}
          >
            {week && week.trade_count > 0 && <>
              <strong>{formatSignedR(week.net_r)}</strong>
              <small>{week.trade_count} {week.trade_count === 1 ? "trade" : "trades"}</small>
            </>}
          </div>
        </div>;
      })}
    </div>
    {!monthData && (
      <p className="dashboard-r-calendar-empty">
        No eligible trades in this month for the current filters.
      </p>
    )}
  </section>;
}

function DashboardCharts({ metrics }: { metrics: Pick<DashboardMetrics, "equity_curve" | "date_range_comparisons" | "per_entity_breakdowns"> }) {
  const equityPoints = metrics.equity_curve.map((point) => ({ x: point.trade_index, y: Number(point.equity) })).filter((point) => Number.isFinite(point.y));
  const drawdownPoints = metrics.equity_curve.map((point) => ({ x: point.trade_index, y: Number(point.drawdown_pct) })).filter((point) => Number.isFinite(point.y));
  const wholeNumber = (value: number) => Math.round(value).toLocaleString("en-US");
  const wholePercent = (value: number) => `${Math.round(value * 100)}%`;
  return <section className="dashboard-charts" aria-label="Dashboard charts">
    <div className="dashboard-section-heading">
      <div><span className="dashboard-eyebrow">PERFORMANCE ANALYSIS</span><h2>Performance charts</h2></div>
      <span className="dashboard-sample">FILTERED API SERIES</span>
    </div>
    <p className="dashboard-note">Charts use the workbook's chart populations: the Playbook comparison is date-range only; the other category charts and both trade-sequence charts use the combined filters. Axis labels follow the workbook's chart precision; source values remain unrounded.</p>
    <div className="dashboard-chart-grid">
      <DashboardLineChart title="Equity curve" points={equityPoints} valueLabel="Equity" formatAxis={wholeNumber} />
      <DashboardLineChart title="Drawdown percentage" points={drawdownPoints} valueLabel="Drawdown %" formatAxis={wholePercent} area />
      <DashboardHorizontalBarChart title="Net P/L by playbook" valueLabel="Net P/L" rows={metrics.date_range_comparisons.playbooks.map((row) => ({ label: row.name, value: row.net_pl }))} />
      <DashboardHorizontalBarChart title="Net P/L by instrument" valueLabel="Net P/L" rows={metrics.per_entity_breakdowns.instruments.map((row) => ({ label: row.symbol, value: row.net_pl }))} />
      <DashboardHorizontalBarChart title="Net P/L by session" valueLabel="Net P/L" rows={metrics.per_entity_breakdowns.sessions.map((row) => ({ label: row.session, value: row.net_pl }))} />
      <DashboardHorizontalBarChart title="Net P/L by weekday" valueLabel="Net P/L" rows={metrics.per_entity_breakdowns.weekdays.map((row) => ({ label: row.weekday, value: row.net_pl }))} />
      <DashboardColumnChart title="Net P/L by entry hour" valueLabel="Net P/L" formatAxis={wholeNumber} rows={metrics.per_entity_breakdowns.entry_hours.map((row) => ({ label: `${String(row.hour).padStart(2, "0")}:00`, value: row.net_pl }))} />
      <DashboardColumnChart title="Average R by entry hour" valueLabel="Average R" formatAxis={(value) => formatNumber(value, 1)} rows={metrics.per_entity_breakdowns.entry_hours.map((row) => ({ label: `${String(row.hour).padStart(2, "0")}:00`, value: row.average_r }))} />
    </div>
  </section>;
}

export default function DashboardPage() {
  const [filters, setFilters] = useState<DashboardFilters>(EMPTY_FILTERS);
  const [playbooks, setPlaybooks] = useState<PlaybookOption[]>([]);
  const [playbookError, setPlaybookError] = useState("");
  const [dashboardSettings, setDashboardSettings] = useState<DashboardSettings["profile"] | null>(null);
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
    fetch("/api/settings", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        return response.json() as Promise<DashboardSettings>;
      })
      .then((settings) => setDashboardSettings(settings.profile))
      .catch((reason: unknown) => {
        if (reason instanceof Error && reason.name !== "AbortError") {
          setDashboardSettings(null);
        }
      });
    return () => controller.abort();
  }, []);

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
          <details className="dashboard-performance" open>
            <summary className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">01 / PERFORMANCE</span>
                <h2 id="performance-title">Performance overview</h2>
              </div>
              <span className="dashboard-sample">{data.eligible_trade_count} ELIGIBLE TRADES</span>
            </summary>
            <div className="dashboard-metric-grid">
              <Metric label="Net profit / loss" value={formatNumber(metrics.net_pl)} note="After fees and slippage where applicable" emphasis />
              <Metric label="Win rate" value={formatPercent(metrics.win_rate)} note={`W ${metrics.wins} · L ${metrics.losses} · BE ${metrics.breakeven}`} />
              <Metric label="Profit factor" value={formatNumber(metrics.profit_factor)} note="Gross profit ÷ gross loss" />
              <Metric label="Expectancy / trade" value={formatNumber(metrics.expectancy_pl)} note="Expected net P/L per eligible trade" />
              <Metric label="Average P/L per trade" value={formatNumber(metrics.average_net_pl)} note="Net P/L ÷ trades" />
              <Metric label="Total trades" value={formatNumber(metrics.trade_count, 0)} note={metrics.sample_size_ok ? "Sample size meets configured minimum" : `Below minimum sample · ${metrics.sample_vs_minimum}`} />
            </div>
            <DashboardCharts metrics={metrics} />
            <DashboardMonthlyRCalendar key={queryString} months={metrics.monthly_r_calendar} />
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
          </details>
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
          <details className="dashboard-execution" open>
            <summary className="dashboard-section-heading">
              <div>
                <span className="dashboard-eyebrow">03 / EXECUTION &amp; DISCIPLINE</span>
                <h2>Execution &amp; discipline</h2>
              </div>
              <span className="dashboard-sample">FILTERED ELIGIBLE TRADES</span>
            </summary>
            <div className="dashboard-execution-content">
              {(() => {
                const execution = metrics.execution_behavior;
                const kpis = execution.kpis;
                const alerts = [
                  ...(kpis.days_over_daily_limit > 0
                    ? [`${kpis.days_over_daily_limit} ${kpis.days_over_daily_limit === 1 ? "day" : "days"} exceeded the configured daily trade limit${dashboardSettings ? ` of ${dashboardSettings.max_trades_day} trades` : ""}.`]
                    : []),
                  ...(kpis.weeks_over_weekly_limit > 0
                    ? [`${kpis.weeks_over_weekly_limit} ${kpis.weeks_over_weekly_limit === 1 ? "week" : "weeks"} exceeded the configured weekly trade limit${dashboardSettings ? ` of ${dashboardSettings.max_trades_week} trades` : ""}.`]
                    : []),
                  ...(kpis.losing_streak_alert
                    ? [`Current losing streak: ${Math.abs(kpis.current_streak)} trades (alert threshold: ${kpis.losing_streak_alert_threshold}). Step back / cut size.`]
                    : []),
                  ...(kpis.trades_with_veto > 0
                    ? [`${kpis.trades_with_veto} eligible trades contain a veto.`]
                    : []),
                  ...(kpis.below_adherence_target
                    ? [`Average rule adherence is below the configured ${formatPercent(kpis.adherence_target)} target.`]
                    : []),
                ];
                const streakLabel = kpis.current_streak > 0
                  ? `${kpis.current_streak} wins`
                  : kpis.current_streak < 0
                    ? `${Math.abs(kpis.current_streak)} losses`
                    : "No active streak";
                const bandLabels: Record<string, string> = {
                  "100_PERCENT": "100% adherence",
                  "75_TO_99": "75–99% adherence",
                  "50_TO_74": "50–74% adherence",
                  "BELOW_50": "Below 50% adherence",
                };
                const bandOrder = ["100_PERCENT", "75_TO_99", "50_TO_74", "BELOW_50"];
                const bandRows = bandOrder.map((key) => ({
                  label: bandLabels[key],
                  summary: execution.adherence_bands[key],
                })).filter((row) => row.summary !== undefined);
                const mistakeRows = Object.entries(execution.mistake_tag_performance).map(([tag, summary]) => ({
                  label: tag === "None" ? "No mistake tag" : tag,
                  summary,
                }));
                return (
                  <>
                    <div className={alerts.length > 0 ? "dashboard-alerts" : "dashboard-alerts dashboard-alerts-clear"}
                      role={alerts.length > 0 ? "alert" : "status"}>
                      <strong>{alerts.length > 0 ? "Execution alerts" : "No execution alerts"}</strong>
                      {alerts.length > 0 ? (
                        <ul>{alerts.map((alert) => <li key={alert}>{alert}</li>)}</ul>
                      ) : (
                        <p>No daily/weekly limit, losing-streak, adherence, or veto alerts were triggered for this filtered population.</p>
                      )}
                    </div>
                    <div className="dashboard-execution-metrics">
                      <Metric label="Average rule adherence" value={formatPercent(kpis.average_rule_adherence)} note={`Configured target: ${formatPercent(kpis.adherence_target)}`} />
                      <Metric label="Plan-followed share" value={formatPercent(kpis.plan_followed_rate)} note={`${formatNumber(kpis.plan_followed_count, 0)} trades marked followed`} />
                      <Metric label="Day win rate" value={formatPercent(kpis.day_win_rate)} note={`${kpis.winning_days} winning · ${kpis.losing_days} losing days`} />
                      <Metric label="Maximum win streak" value={formatNumber(kpis.max_win_streak, 0)} />
                      <Metric label="Maximum loss streak" value={formatNumber(kpis.max_loss_streak, 0)} />
                      <Metric label="Current streak" value={streakLabel} />
                      <Metric label="Days traded" value={formatNumber(kpis.days_traded, 0)} />
                      <Metric label="Weeks traded" value={formatNumber(kpis.weeks_traded, 0)} />
                      <Metric label="Average trades / day" value={formatNumber(kpis.average_trades_per_day)} />
                      <Metric label="Most trades in one day" value={formatNumber(kpis.most_trades_in_one_day, 0)} />
                      <Metric label="Most trades in one week" value={formatNumber(kpis.most_trades_in_one_week, 0)} />
                      <Metric label="Days over daily limit" value={formatNumber(kpis.days_over_daily_limit, 0)} />
                      <Metric label="Weeks over weekly limit" value={formatNumber(kpis.weeks_over_weekly_limit, 0)} />
                      <Metric label="Best day net P/L" value={formatNumber(kpis.best_day_net_pl)} />
                      <Metric label="Worst day net P/L" value={formatNumber(kpis.worst_day_net_pl)} />
                      <Metric label="Mistake-tag share" value={formatPercent(kpis.mistake_tag_share)} note={`${formatNumber(kpis.trades_with_mistake_tag, 0)} ${kpis.trades_with_mistake_tag === 1 ? "trade" : "trades"} with a mistake tag`} />
                      <Metric label="Full-evidence share" value={formatPercent(kpis.full_screenshot_evidence_share)} note={`${formatNumber(kpis.full_screenshot_evidence_trades, 0)} ${kpis.full_screenshot_evidence_trades === 1 ? "trade" : "trades"} with all four required links`} />
                      <Metric label="Trades with veto" value={formatNumber(kpis.trades_with_veto, 0)} />
                      <Metric label="Backtest trades" value={formatNumber(kpis.backtest_trades, 0)} />
                      <Metric label="Forward-test trades" value={formatNumber(kpis.forward_test_trades, 0)} />
                    </div>
                    <div className="dashboard-execution-tables">
                      <PerformanceTable title="Plan-followed performance" rows={[
                        { label: "Plan followed", summary: execution.plan_followed_comparison.followed },
                        { label: "Plan not followed", summary: execution.plan_followed_comparison.not_followed },
                      ]} />
                      <PerformanceTable title="Rule-adherence bands" rows={bandRows} />
                      <PerformanceTable title="Mistake-tag performance" rows={mistakeRows} />
                    </div>
                    <p className="dashboard-note">
                      All figures use the currently filtered, statistically eligible trades. Adherence bands preserve the workbook boundaries: 100% begins at 0.9999; the remaining bands begin at 0.75 and 0.50.
                    </p>
                  </>
                );
              })()}
            </div>
          </details>
        </>
      )}
      {!isLoading && !error && !reversedDates && metrics && data && metrics.date_range_comparisons && metrics.per_entity_breakdowns && <MarketBehaviour comparisons={metrics.date_range_comparisons} breakdowns={metrics.per_entity_breakdowns} />}
    </div>
  );
}
