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
    min_trades_playbook: number;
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

interface DashboardVerdict { code:string; label:string; detail:string }
interface DashboardExpectancy { expectancy_r:string|null; winners_add_r:string|null; losers_take_r:string|null; next_100_trades_r:string|null; break_even_win_rate:string|null }
interface DashboardCumulativePoint { trade_index:number; cumulative_r:string; peak_r:string; drawdown_r:string }
interface DashboardCumulativeCurve { points:DashboardCumulativePoint[]; peak_r:string; max_drawdown_r:string }
interface DashboardDailyR { date:string; net_r:string; trade_count:number }
interface DashboardRecentTrade { id:string; trade_date:string; symbol:string; r_multiple:string }

interface DashboardMetrics {
  overall_verdict:DashboardVerdict; net_r:string; expectancy:DashboardExpectancy; cumulative_r_curve:DashboardCumulativeCurve; daily_r_series:DashboardDailyR[]; recent_trades:DashboardRecentTrade[];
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
  logged_trade_count:number;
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
      <div className="dashboard-r-calendar-navigation">
        <strong aria-live="polite">{monthLabel}</strong>
        <div className="dashboard-r-calendar-arrows">
          <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
          <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
        </div>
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


function EdgeGauge({value,label}:{value:string|null;label:string}){const f=value===null?0:Math.max(0,Math.min(1,Number(value)));return <svg className="edge-gauge" viewBox="0 0 100 58" role="img" aria-label={`${label}: ${formatPercent(value)}`}><path d="M10 50 A40 40 0 0 1 90 50" pathLength="100" className="edge-gauge-track"/><path d="M10 50 A40 40 0 0 1 90 50" pathLength="100" strokeDasharray={`${f*100} 100`} className="edge-gauge-value"/></svg>}
function EdgeRing({value}:{value:string|null}){const parsed=value===null?0:Number(value),n=Number.isFinite(parsed)?Math.max(0,parsed):(value==="no losses"?100:0),f=n===0?0:n/(1+n);return <svg className="edge-ring" viewBox="0 0 84 84" role="img" aria-label={`Profit factor ${formatNumber(value)}`}><circle cx="42" cy="42" r="32" className="edge-ring-track"/><circle cx="42" cy="42" r="32" pathLength="100" strokeDasharray={`${f*100} 100`} className="edge-ring-value"/></svg>}
function EdgeSpark({values}:{values:string[]}){const ns=values.map(Number).filter(Number.isFinite);if(ns.length<2)return <svg className="edge-sparkline" viewBox="0 0 180 34"/>;const lo=Math.min(0,...ns),hi=Math.max(0,...ns),r=hi-lo||1;return <svg className="edge-sparkline" viewBox="0 0 180 34" role="img" aria-label="Cumulative R sparkline"><polyline points={ns.map((v,i)=>`${i/(ns.length-1)*180},${30-(v-lo)/r*26}`).join(" ")}/></svg>}
function EdgeCurve({curve}:{curve:DashboardCumulativeCurve}){const ns=curve.points.map(p=>Number(p.cumulative_r));if(!ns.length)return <p className="edge-empty">No cumulative R data for these filters.</p>;const lo=Math.min(0,...ns),hi=Math.max(0,...ns),r=hi-lo||1,pts=ns.map((v,i)=>({x:24+i/Math.max(1,ns.length-1)*592,y:18+(hi-v)/r*166})),line=pts.map(p=>`${p.x},${p.y}`).join(" "),zero=18+hi/r*166;return <svg className="edge-chart" viewBox="0 0 640 245" role="img" aria-label="Cumulative R curve and drawdown"><line x1="24" x2="616" y1={zero} y2={zero} className="edge-zero"/><polygon points={`24,${zero} ${line} 616,${zero}`} className="edge-area"/><polyline points={line} className="edge-line"/><rect x="24" y="198" width="592" height="36" className="edge-drawdown-bg"/>{curve.points.map((p,i)=>{const d=Math.abs(Number(p.drawdown_r)),w=592/curve.points.length;return d>0?<rect key={p.trade_index} x={24+i*w} y="198" width={Math.max(1,w-1)} height={d/Math.max(1,Number(curve.max_drawdown_r))*36} className="edge-drawdown"/>:null})}</svg>}
function EdgeDaily({rows}:{rows:DashboardDailyR[]}){if(!rows.length)return <p className="edge-empty">No daily R data for these filters.</p>;const ns=rows.map(r=>Number(r.net_r)),hi=Math.max(0,...ns),lo=Math.min(0,...ns),range=hi-lo||1,z=16+hi/range*126,slot=592/rows.length,w=Math.max(2,Math.min(18,slot-3));return <svg className="edge-chart edge-daily-chart" viewBox="0 0 640 170" role="img" aria-label="Net daily R signed bars"><line x1="24" x2="616" y1={z} y2={z} className="edge-zero"/>{rows.map((r,i)=>{const v=Number(r.net_r),h=Math.abs(v)/range*126;return <rect key={r.date} x={24+i*slot+(slot-w)/2} y={v>=0?z-h:z} width={w} height={Math.max(1,h)} className={v>=0?"edge-positive-bar":"edge-negative-bar"}><title>{r.date}: {formatSignedR(r.net_r)} · {r.trade_count} trades</title></rect>})}</svg>}
function EdgeExpectancyBars({winners,losers}:{winners:string|null;losers:string|null}){const w=winners===null?0:Math.abs(Number(winners)),l=losers===null?0:Math.abs(Number(losers)),max=Math.max(w,l,0.000001);return <div className="edge-expectancy-bars"><div><span>Winners add</span><div className="edge-expectancy-track"><i className="edge-expectancy-win" style={{width:`${w/max*100}%`}}/></div><b className="edge-positive-text">{formatR(winners)}</b></div><div><span>Losers take</span><div className="edge-expectancy-track"><i className="edge-expectancy-loss" style={{width:`${l/max*100}%`}}/></div><b className="edge-negative-text">{formatR(losers)}</b></div></div>}
function EdgeMetric({label,value,note,children}:{label:string;value:string;note?:string;children?:ReactNode}){return <article className="edge-kpi"><span>{label}</span><div className="edge-kpi-main"><strong>{value}</strong>{children}</div>{note&&<small>{note}</small>}</article>}

export default function DashboardPage({onSelectTrade}:{onSelectTrade?:(id:string)=>void}) {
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


  const kpis=metrics?.execution_behavior?.kpis;
  const [breakdownTab,setBreakdownTab]=useState<"Playbook"|"Symbol"|"Session"|"Direction"|"Phase"|"Status"|"Weekday">("Playbook");
  const breakdownRows=metrics?.date_range_comparisons&&metrics.per_entity_breakdowns?({
    Playbook:metrics.date_range_comparisons.playbooks.map(r=>({label:r.name,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Symbol:metrics.per_entity_breakdowns.instruments.map(r=>({label:r.symbol,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Session:metrics.per_entity_breakdowns.sessions.map(r=>({label:r.session,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Direction:metrics.per_entity_breakdowns.directions.map(r=>({label:r.direction,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Phase:metrics.date_range_comparisons.phases.map(r=>({label:r.phase,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Status:metrics.date_range_comparisons.statuses.map(r=>({label:r.status,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
    Weekday:metrics.per_entity_breakdowns.weekdays.map(r=>({label:r.weekday,trades:r.trades,win_rate:r.win_rate,average_r:r.average_r,profit_factor:r.profit_factor,average_adherence:r.average_adherence})),
  })[breakdownTab]:[];
  const alerts=kpis?[
    ...(kpis.losing_streak_alert?[`Losing streak of ${Math.abs(kpis.current_streak)}: step back`]:[]),
    ...(kpis.days_over_daily_limit>0?[`${kpis.days_over_daily_limit} day(s) over daily trade limit`]:[]),
    ...(kpis.trades_with_veto>0?[`${kpis.trades_with_veto} trade(s) with a veto ticked`]:[]),
    ...(kpis.trades_with_mistake_tag>0?[`${kpis.trades_with_mistake_tag} trade(s) with a mistake tag`]:[]),
  ]:[];
  return (
    <div className="dashboard-page edge-dashboard">
      <section className="edge-filter-bar" aria-label="Dashboard filters">
        <label><span>Playbook</span><select value={filters.playbook_id} onChange={e=>updateFilter("playbook_id",e.target.value)}><option value="">All playbooks</option>{playbooks.map(p=><option key={p.id} value={p.id}>{p.name}{p.is_archived?" (Archived)":""}</option>)}</select></label>
        <label><span>Phase</span><select value={filters.phase} onChange={e=>updateFilter("phase",e.target.value as PhaseFilter)}><option value="">All phases</option><option value="BACKTEST">Backtest</option><option value="FORWARD_TEST">Forward test</option></select></label>
        <label><span>Status</span><select value={filters.status} onChange={e=>updateFilter("status",e.target.value as StatusFilter)}><option value="">All setups</option><option value="TAKEN">Taken</option><option value="MISSED">Missed</option></select></label>
        <label><span>From</span><input type="date" value={filters.from_date} onChange={e=>updateFilter("from_date",e.target.value)}/></label>
        <label><span>To</span><input type="date" value={filters.to_date} onChange={e=>updateFilter("to_date",e.target.value)}/></label>
        <button type="button" onClick={()=>setFilters(EMPTY_FILTERS)} disabled={!activeFilters.length}>Reset</button>
      </section>
      {reversedDates&&<p className="dashboard-error" role="alert">From date must not be later than To date.</p>}
      {playbookError&&<p className="dashboard-note" role="status">Playbook options could not be loaded: {playbookError}</p>}
      {activeFilters.length>0&&<div className="edge-active-filters" aria-label="Active filters">{activeFilters.map(f=><span key={f}>{f}</span>)}</div>}
      {isLoading&&<div className="dashboard-state" role="status">Loading Dashboard metrics…</div>}
      {!isLoading&&error&&<div className="dashboard-state dashboard-state-error" role="alert"><strong>Dashboard data unavailable</strong><p>{error}</p><button className="dashboard-reset" onClick={()=>setRetry(v=>v+1)}>Retry</button></div>}
      {!isLoading&&!error&&!reversedDates&&metrics&&data&&typeof metrics.overall_verdict?.label==="string"&&<>
        <section className="edge-verdict"><div><span className="edge-kicker">{data.eligible_trade_count} COUNTED OF {data.logged_trade_count} LOGGED TRADES</span><h2>{metrics.overall_verdict.label}</h2><p>{metrics.overall_verdict.detail}</p></div><div className="edge-sample"><span>Sample size</span><div className="edge-progress"><i style={{width:`${Math.min(100,data.eligible_trade_count/(dashboardSettings?.min_trades_playbook??30)*100)}%`}}/></div><strong>{data.eligible_trade_count} / {dashboardSettings?.min_trades_playbook??30} trades for a verdict</strong></div></section>
        {alerts.length>0&&<div className="edge-alerts" aria-label="Active alerts">{alerts.map(a=><span key={a}>{a}</span>)}</div>}
        <section className="edge-kpi-grid" aria-label="Dashboard key performance indicators">
          <EdgeMetric label="Net P/L" value={formatNumber(metrics.net_pl)} note={`${metrics.trade_count} counted trades · ${formatSignedR(metrics.net_r)} total Net R`}><EdgeSpark values={metrics.cumulative_r_curve.points.map(p=>p.cumulative_r)}/></EdgeMetric>
          <EdgeMetric label="Trade win %" value={formatPercent(metrics.win_rate)} note={`W ${metrics.wins} · L ${metrics.losses} · BE ${metrics.breakeven}`}><EdgeGauge value={metrics.win_rate} label="Trade win rate"/></EdgeMetric>
          <EdgeMetric label="Profit factor" value={formatNumber(metrics.profit_factor)}><EdgeRing value={metrics.profit_factor}/></EdgeMetric>
          <EdgeMetric label="Day win %" value={formatPercent(kpis?.day_win_rate??null)} note={`${kpis?.winning_days??0} winning · ${kpis?.losing_days??0} losing days`}><EdgeGauge value={kpis?.day_win_rate??null} label="Day win rate"/></EdgeMetric>
          <EdgeMetric label="Average win / loss" value={formatNumber(metrics.risk_reward.realized_reward_risk)} note={`Avg win ${formatR(metrics.risk_reward.average_winner_r)} · avg loss ${formatR(metrics.risk_reward.average_loser_r)}`}><div className="edge-contribution"><i style={{width:`${metrics.risk_reward.realized_reward_risk===null?0:(Number.isFinite(Number(metrics.risk_reward.realized_reward_risk))?Math.min(100,Number(metrics.risk_reward.realized_reward_risk)/(1+Number(metrics.risk_reward.realized_reward_risk))*100):(metrics.risk_reward.realized_reward_risk==="no losses"?100:0))}%`}}/></div></EdgeMetric>
        </section>
        <section className="edge-analytics-grid" aria-label="Performance analytics">
          <article className="edge-card"><h3>Trade expectancy</h3><strong className="edge-expectancy-value">{formatR(metrics.expectancy.expectancy_r)}</strong><p>Win % × average win R − loss % × average loss R</p><EdgeExpectancyBars winners={metrics.expectancy.winners_add_r} losers={metrics.expectancy.losers_take_r}/><div className="edge-expectancy-foot"><div><span>Next 100 trades</span><b>{formatR(metrics.expectancy.next_100_trades_r)}</b></div><div><span>Break-even win rate</span><b>{formatPercent(metrics.expectancy.break_even_win_rate)}</b></div></div></article>
          <article className="edge-card"><h3>Cumulative R</h3><EdgeCurve curve={metrics.cumulative_r_curve}/><div className="edge-chart-summary"><span>Peak {formatSignedR(metrics.cumulative_r_curve.peak_r)}</span><span>Max drawdown {formatSignedR(`-${metrics.cumulative_r_curve.max_drawdown_r}`)}</span></div></article>
          <article className="edge-card"><h3>Net daily R</h3><EdgeDaily rows={metrics.daily_r_series}/><p className="edge-card-note">{metrics.daily_r_series.length} trading days · zero reference</p></article>
        </section>
        <section className="edge-activity-grid" aria-label="Recent activity">
          <article className="edge-card"><h3>Recent trades</h3><div className="dashboard-table-wrap"><table className="edge-table"><thead><tr><th>Date</th><th>Symbol</th><th>Net R</th></tr></thead><tbody>{metrics.recent_trades.map(t=><tr key={t.id}><td><button className="edge-row-link" type="button" onClick={()=>onSelectTrade?.(t.id)}>{t.trade_date}</button></td><td>{t.symbol}</td><td className={Number(t.r_multiple)>0?"edge-positive-text":Number(t.r_multiple)<0?"edge-negative-text":""}>{formatSignedR(t.r_multiple)}</td></tr>)}</tbody></table></div>{!metrics.recent_trades.length&&<p className="edge-empty">No recent eligible trades.</p>}</article>
          <article className="edge-card"><h3>Monthly activity</h3><DashboardMonthlyRCalendar key={queryString} months={metrics.monthly_r_calendar}/></article>
        </section>
        <h2 className="edge-section-title">Playbook analysis</h2>
        <section className="edge-analysis-grid">
          <article className="edge-card"><h3>Does discipline pay?</h3><div className="dashboard-table-wrap"><table className="edge-table"><thead><tr><th></th><th>Trades</th><th>Win rate</th><th>Avg R</th><th>Profit factor</th></tr></thead><tbody>{[{label:"Plan followed",row:metrics.execution_behavior.plan_followed_comparison.followed},{label:"Plan not followed",row:metrics.execution_behavior.plan_followed_comparison.not_followed}].map(x=><tr key={x.label}><th>{x.label}</th><td>{x.row.trades}</td><td>{formatPercent(x.row.win_rate)}</td><td>{formatR(x.row.average_r)}</td><td>{formatNumber(x.row.profit_factor)}</td></tr>)}</tbody></table></div><h3 className="edge-subheading">Cost of mistakes</h3><div className="dashboard-table-wrap"><table className="edge-table"><thead><tr><th>Mistake tag</th><th>Trades</th><th>Win rate</th><th>Avg R</th><th>Profit factor</th><th>Adherence</th></tr></thead><tbody>{Object.entries(metrics.execution_behavior.mistake_tag_performance).map(([tag,row])=><tr key={tag}><th>{tag==="None"?"No mistake tag":tag}</th><td>{row.trades}</td><td>{formatPercent(row.win_rate)}</td><td>{formatR(row.average_r)}</td><td>{formatNumber(row.profit_factor)}</td><td>{formatPercent(row.average_adherence)}</td></tr>)}</tbody></table></div></article>
          <article className="edge-card"><h3>Which concept carries the edge?</h3><p className="edge-card-note">Average R with the box ticked vs. not ticked. Descriptive association, not causal evidence.</p>{metrics.per_entity_breakdowns.concepts.map(c=><div className="edge-concept-row" key={c.concept_id}><span>{c.name}<small>{c.role} · {c.present.trades} present / {c.not_present.trades} absent</small></span><b>{formatR(c.present.average_r)}</b><div className="edge-concept-track"><i className={Number(c.average_r_difference??"0")<0?"negative":""} style={{left:Number(c.average_r_difference??"0")<0?`${50-Math.min(50,Math.abs(Number(c.average_r_difference??"0"))*25)}%`:"50%",width:`${Math.min(50,Math.abs(Number(c.average_r_difference??"0"))*25)}%`}}/></div><b>{formatR(c.not_present.average_r)}</b></div>)}</article>
        </section>
        <section className="edge-final-grid">
          <article className="edge-card"><div className="edge-tabs" role="tablist" aria-label="Breakdown dimension">{(["Playbook","Symbol","Session","Direction","Phase","Status","Weekday"] as const).map(tab=><button key={tab} type="button" role="tab" aria-selected={breakdownTab===tab} className={breakdownTab===tab?"active":""} onClick={()=>setBreakdownTab(tab)}>{tab}</button>)}</div><div className="dashboard-table-wrap"><table className="edge-table"><thead><tr><th>{breakdownTab}</th><th>Trades</th><th>Win rate</th><th>Avg R</th><th>Profit factor</th><th>Adherence</th></tr></thead><tbody>{breakdownRows.map(row=><tr key={row.label}><th>{row.label}</th><td>{row.trades}</td><td>{formatPercent(row.win_rate)}</td><td>{formatR(row.average_r)}</td><td>{formatNumber(row.profit_factor)}</td><td>{formatPercent(row.average_adherence)}</td></tr>)}</tbody></table></div></article>
          <article className="edge-card"><h3>Target test</h3><p className="edge-card-note">How often MFE reached a fixed target. Optimistic upper bound.</p><div className="dashboard-table-wrap"><table className="edge-table"><thead><tr><th>Target</th><th>With MFE</th><th>Reached</th><th>Reach rate</th><th>Est. expectancy</th></tr></thead><tbody>{metrics.target_tests.map(t=><tr key={t.target_r}><th>{formatNumber(t.target_r)}R</th><td>{t.eligible_count}</td><td>{t.reached_count}</td><td>{formatPercent(t.reach_probability)}</td><td>{formatR(t.estimated_expectancy_r)}</td></tr>)}</tbody></table></div><p className="edge-card-note">Optimistic upper-bound only; MFE does not establish event order relative to stop or exit.</p></article>
        </section>
        <details className="dashboard-legacy-analysis"><summary>Additional workbook analysis and comparison detail</summary>
          <details className="dashboard-performance"><summary><h2>Detailed performance statistics</h2></summary><DashboardCharts metrics={metrics}/><div className="dashboard-secondary-metrics">{[["Gross profit",formatNumber(metrics.gross_profit)],["Gross loss (magnitude)",formatNumber(metrics.gross_loss)],["Average net P/L",formatNumber(metrics.average_net_pl)],["Average win",formatNumber(metrics.average_win_pl)],["Average loss (magnitude)",formatNumber(metrics.average_loss_pl)],["Payoff ratio",formatNumber(metrics.payoff_ratio)],["Expectancy P/L",formatNumber(metrics.expectancy_pl)],["Largest win",formatNumber(metrics.largest_win)],["Largest loss",formatNumber(metrics.largest_loss)],["Loss rate",formatPercent(metrics.loss_rate)],["Return on starting balance",formatPercent(metrics.return_on_starting_balance)],["Average R",formatNumber(metrics.average_r)],["R standard deviation",formatNumber(metrics.standard_deviation_r)],["t-stat of average R",formatNumber(metrics.t_stat)]].map(([label,value])=><Metric key={label} label={label} value={value} note={label==="t-stat of average R"?"Rule-of-thumb only; not proof of a genuine edge.":undefined}/>)}</div></details>
          <details className="dashboard-risk"><summary><h2>Risk and excursion metrics</h2></summary><div className="dashboard-risk-metrics">{[["Maximum drawdown",formatNumber(metrics.max_drawdown)],["Maximum drawdown %",formatPercent(metrics.max_drawdown_pct)],["Current drawdown",formatNumber(metrics.current_drawdown)],["Current drawdown %",formatPercent(metrics.current_drawdown_pct)],["Current equity",formatNumber(metrics.current_equity)],["Peak equity",formatNumber(metrics.peak_equity)],["Recovery factor",formatNumber(metrics.recovery_factor)],["Average winning R",formatR(metrics.risk_reward.average_winner_r)],["Average losing R",formatR(metrics.risk_reward.average_loser_r)],["Realized reward / risk",formatNumber(metrics.risk_reward.realized_reward_risk)],["Average MAE winners",formatNumber(metrics.risk_reward.average_mae_winners)],["Average MAE losers",formatNumber(metrics.risk_reward.average_mae_losers)],["Average MFE winners",formatNumber(metrics.risk_reward.average_mfe_winners)],["Average MFE losers",formatNumber(metrics.risk_reward.average_mfe_losers)],["Winner capture",formatPercent(metrics.risk_reward.winner_capture_pct)],["Losers with MFE ≥1R",formatPercent(metrics.risk_reward.losers_mfe_at_least_1r_pct)],["Winners with MAE ≥0.5R",formatPercent(metrics.risk_reward.winners_mae_at_least_half_r_pct)],["Trades with both MAE and MFE",formatNumber(metrics.risk_reward.trades_with_both_excursions,0)]].map(([label,value])=><Metric key={label} label={label} value={value}/>)}</div></details>
          <details className="dashboard-execution"><summary><h2>Detailed execution and discipline</h2></summary><div className="dashboard-execution-tables">
            <PerformanceTable title="Plan-followed performance" rows={[{label:"Plan followed",summary:metrics.execution_behavior.plan_followed_comparison.followed},{label:"Plan not followed",summary:metrics.execution_behavior.plan_followed_comparison.not_followed}]}/>
            <PerformanceTable title="Rule-adherence bands" rows={[{label:"100% adherence",summary:metrics.execution_behavior.adherence_bands["100_PERCENT"]},{label:"75–99% adherence",summary:metrics.execution_behavior.adherence_bands["75_TO_99"]},{label:"50–74% adherence",summary:metrics.execution_behavior.adherence_bands["50_TO_74"]},{label:"Below 50% adherence",summary:metrics.execution_behavior.adherence_bands["BELOW_50"]}]}/>
            <PerformanceTable title="Mistake-tag performance" rows={Object.entries(metrics.execution_behavior.mistake_tag_performance).map(([label,summary])=>({label:label==="None"?"No mistake tag":label,summary}))}/>
          </div>
          <div className="dashboard-execution-metrics">{[
            ["Average rule adherence",formatPercent(kpis?.average_rule_adherence??null)],["Plan-followed rate",formatPercent(kpis?.plan_followed_rate??null)],["Plan-followed count",formatNumber(kpis?.plan_followed_count??0,0)],
            ["Day win rate",formatPercent(kpis?.day_win_rate??null)],["Maximum win streak",formatNumber(kpis?.max_win_streak??0,0)],["Maximum loss streak",formatNumber(kpis?.max_loss_streak??0,0)],["Current streak",formatNumber(kpis?.current_streak??0,0)],
            ["Days traded",formatNumber(kpis?.days_traded??0,0)],["Weeks traded",formatNumber(kpis?.weeks_traded??0,0)],["Average trades per day",formatNumber(kpis?.average_trades_per_day??null)],
            ["Most trades in one day",formatNumber(kpis?.most_trades_in_one_day??0,0)],["Most trades in one week",formatNumber(kpis?.most_trades_in_one_week??0,0)],["Days over daily limit",formatNumber(kpis?.days_over_daily_limit??0,0)],["Weeks over weekly limit",formatNumber(kpis?.weeks_over_weekly_limit??0,0)],
            ["Best day net P/L",formatNumber(kpis?.best_day_net_pl??null)],["Worst day net P/L",formatNumber(kpis?.worst_day_net_pl??null)],["Mistake-tag share",formatPercent(kpis?.mistake_tag_share??null)],["Full-evidence share",formatPercent(kpis?.full_screenshot_evidence_share??null)],
            ["Trades with veto",formatNumber(kpis?.trades_with_veto??0,0)],["Backtest trades",formatNumber(kpis?.backtest_trades??0,0)],["Forward-test trades",formatNumber(kpis?.forward_test_trades??0,0)]
          ].map(([label,value])=><Metric key={label} label={label} value={value}/>)}</div>
        </details>
          <MarketBehaviour comparisons={metrics.date_range_comparisons} breakdowns={metrics.per_entity_breakdowns}/>
        </details>
      </>}
      {!isLoading&&!error&&!reversedDates&&data&&(!metrics||typeof metrics.overall_verdict?.label!=="string")&&<div className="dashboard-state" role="status"><strong>No eligible trades match these filters.</strong><p>Try a wider date range or reset one or more filters.</p></div>}
    </div>
  );
}
