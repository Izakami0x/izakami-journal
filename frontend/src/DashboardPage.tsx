import { useEffect, useMemo, useState, type ReactNode } from "react";
import { EMPTY_DASHBOARD_FILTERS, type DashboardFilters, type PhaseFilter, type StatusFilter } from "./dashboardFilters";

interface PlaybookOption {
  id: string;
  name: string;
  is_archived: boolean;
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


function safeNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function signedNumber(value: string | null): string {
  const number = safeNumber(value);
  if (number === null) return "—";
  return (number > 0 ? "+" : number < 0 ? "−" : "") + formatNumber(Math.abs(number).toString());
}

function EdgeStackBar({ wins, breakeven, losses, label }: { wins: number; breakeven: number; losses: number; label: string }) {
  const total = Math.max(0, wins) + Math.max(0, breakeven) + Math.max(0, losses);
  const width = (value: number) => total > 0 ? Math.max(0, value) / total * 100 : 0;
  return <div className="edge-stack-wrap">
    <div className="edge-stack-bar" role="img" aria-label={label}>
      <i className="edge-stack-win" style={{ width: width(wins) + "%" }} />
      <i className="edge-stack-flat" style={{ width: width(breakeven) + "%" }} />
      <i className="edge-stack-loss" style={{ width: width(losses) + "%" }} />
    </div>
    {total === 0 && <span className="edge-stack-empty">No counted outcomes</span>}
  </div>;
}

function EdgeProfitFactorScale({ value }: { value: string | null }) {
  const parsed = safeNumber(value);
  const noLosses = value === "no losses";
  const width = parsed === null ? (noLosses ? 100 : 0) : Math.max(0, Math.min(3, parsed)) / 3 * 100;
  return <div className="edge-profit-factor-scale" role="img" aria-label={noLosses ? "Profit factor infinite, no losing trades" : parsed === null ? "Profit factor unavailable; scale from zero to three, break-even at one" : "Profit factor scale from zero to three; break-even at one"}>
    <div className="edge-profit-factor-track"><i style={{ width: width + "%" }} /><span className="edge-profit-factor-marker" /></div>
    <span className="edge-profit-factor-break-even">Break-even</span>
  </div>;
}

function EdgeSpark({ values }: { values: string[] }) {
  const ns = values.map(Number).filter(Number.isFinite);
  if (ns.length < 2) return <div className="edge-sparkline-empty" aria-label="Not enough trades for a sparkline" />;
  const lo = Math.min(0, ...ns);
  const hi = Math.max(0, ...ns);
  const range = hi - lo || 1;
  return <svg className="edge-sparkline" viewBox="0 0 180 34" role="img" aria-label="Cumulative R sparkline">
    <polyline points={ns.map((v, i) => (i / (ns.length - 1) * 180) + "," + (30 - (v - lo) / range * 26)).join(" ")} />
  </svg>;
}

function EdgeCurve({ curve }: { curve: DashboardCumulativeCurve }) {
  const points = curve.points.map((point) => ({ ...point, value: safeNumber(point.cumulative_r) }))
    .filter((point) => point.value !== null);
  if (points.length === 0) return <p className="edge-empty">No cumulative R data for these filters.</p>;
  const values = points.map((point) => point.value as number);
  const peakValue = safeNumber(curve.peak_r) ?? Math.max(...values);
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, peakValue, ...values);
  const range = hi - lo || 1;
  const left = 66, right = 650, top = 22, bottom = 180;
  const x = (index: number) => left + index / Math.max(1, points.length - 1) * (right - left);
  const y = (value: number) => top + (hi - value) / range * (bottom - top);
  const zero = y(0);
  const plotted = points.map((point, index) => ({ x: x(index), y: y(point.value as number), value: point.value as number, source: point }));
  const line = plotted.map((point) => point.x + "," + point.y).join(" ");
  const ticks = [0, 1, 2, 3].map((index) => hi - (hi - lo) * index / 3);
  const peakIndex = values.indexOf(peakValue);
  const peak = peakIndex >= 0 ? plotted[peakIndex]! : { x: left, y: y(peakValue), value: peakValue, source: points[0]! };
  const drawdownValues = points.map((point) => safeNumber(point.drawdown_r) ?? 0);
  const troughIndex = drawdownValues.indexOf(Math.min(...drawdownValues));
  const trough = plotted[troughIndex]!;
  const drawdownPeakValue = safeNumber(points[troughIndex]!.peak_r) ?? 0;
  let drawdownPeakIndex = -1;
  for (let index = 0; index <= troughIndex; index += 1) {
    if (Math.abs((safeNumber(points[index]!.cumulative_r) ?? 0) - drawdownPeakValue) < 0.0000001) drawdownPeakIndex = index;
  }
  const drawdownPeak = drawdownPeakIndex >= 0 ? plotted[drawdownPeakIndex]! : { x: left, y: y(drawdownPeakValue), value: drawdownPeakValue, source: points[0]! };
  const start = formatSignedR(points[0]!.cumulative_r);
  const end = formatSignedR(points[points.length - 1]!.cumulative_r);
  const peakText = formatSignedR(curve.peak_r);
  const drawdownText = formatSignedR("-" + Math.abs(safeNumber(curve.max_drawdown_r) ?? 0));
  const axisIndexes = Array.from(new Set([0, Math.round((points.length - 1) / 3), Math.round((points.length - 1) * 2 / 3), points.length - 1]));
  return <div className="edge-curve-wrap">
    <svg className="edge-chart edge-curve-chart" viewBox="0 0 680 226" role="img"
      aria-label={"Cumulative R starts " + start + ", ends " + end + ", peak " + peakText + ", maximum drawdown " + drawdownText}>
      {ticks.map((tick, index) => <g key={index}>
        <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} className="edge-gridline" />
        <text x="56" y={y(tick) + 4} textAnchor="end" className="edge-axis-label">{formatNumber(tick.toString())}R</text>
      </g>)}
      {troughIndex > drawdownPeakIndex && <rect x={drawdownPeak.x} y={top} width={Math.max(1, trough.x - drawdownPeak.x)} height={bottom - top} className="edge-drawdown-span" />}
      {plotted.slice(0, -1).map((point, index) => {
        const next = plotted[index + 1]!;
        const positive = (point.value + next.value) / 2 >= 0;
        return <polygon key={index} points={point.x + "," + zero + " " + point.x + "," + point.y + " " + next.x + "," + next.y + " " + next.x + "," + zero}
          className={positive ? "edge-area-positive" : "edge-area-negative"} />;
      })}
      <line x1={left} x2={right} y1={zero} y2={zero} className="edge-zero" />
      <polyline points={line} className="edge-line" />
      {plotted.map((point) => <circle key={point.source.trade_index} cx={point.x} cy={point.y} r="3" className="edge-curve-point" tabIndex={0}
        aria-label={"Trade #" + point.source.trade_index + " · " + formatSignedR(point.source.cumulative_r) + " cumulative"}
        ><title>{"Trade #" + point.source.trade_index + " · " + formatSignedR(point.source.drawdown_r) + " drawdown · cumulative " + formatSignedR(point.source.cumulative_r)}</title></circle>)}
      <circle cx={peak.x} cy={peak.y} r="4" className="edge-peak-point" />
      <text x={Math.min(right - 4, peak.x + 8)} y={Math.max(top + 12, peak.y - 10)} className="edge-annotation">Peak {peakText}</text>
      <text x={Math.min(right - 4, trough.x + 6)} y={bottom - 7} className="edge-annotation">Max drawdown {drawdownText}</text>
      {axisIndexes.map((index) => <text key={index} x={x(index)} y="207" textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"} className="edge-axis-label">{"#" + points[index]!.trade_index}</text>)}
    </svg>
    {points.length < 3 && <p className="edge-card-note">More trades will reveal the curve.</p>}
  </div>;
}

function EdgeDaily({ rows }: { rows: DashboardDailyR[] }) {
  if (rows.length === 0) return <p className="edge-empty">No daily R data for these filters.</p>;
  const visible = rows.length > 31 ? rows.slice(-30) : rows;
  const values = visible.map((row) => safeNumber(row.net_r) ?? 0);
  const hi = Math.max(0, ...values);
  const lo = Math.min(0, ...values);
  const range = hi - lo || 1;
  const left = 44, right = 650, top = 16, bottom = 160;
  const zero = top + hi / range * (bottom - top);
  const slot = (right - left) / visible.length;
  const width = Math.min(28, Math.max(2, slot * .58));
  const ticks = [hi, (hi + lo) / 2, lo];
  return <div className="edge-daily-wrap">
    <svg className="edge-chart edge-daily-chart" viewBox="0 0 680 205" role="img"
      aria-label={"Net daily R for " + visible.length + " trading days, from " + visible[0]!.date + " to " + visible[visible.length - 1]!.date}>
      {ticks.map((tick, index) => <g key={index}>
        <line x1={left} x2={right} y1={top + (hi - tick) / range * (bottom - top)} y2={top + (hi - tick) / range * (bottom - top)} className="edge-gridline" />
        <text x="36" y={top + (hi - tick) / range * (bottom - top) + 4} textAnchor="end" className="edge-axis-label">{formatNumber(tick.toString())}R</text>
      </g>)}
      {visible.map((row, index) => {
        const value = safeNumber(row.net_r) ?? 0;
        const height = Math.abs(value) / range * (bottom - top);
        const barX = left + index * slot + (slot - width) / 2;
        const barY = value >= 0 ? zero - height : zero;
        const dayLabel = row.date.slice(8, 10);
        return <g key={row.date}>
          <rect x={barX} y={barY} width={width} height={Math.max(1, height)} rx="3" className={value >= 0 ? "edge-positive-bar" : "edge-negative-bar"} tabIndex={0}
            aria-label={row.date + ": " + formatSignedR(row.net_r) + ", " + row.trade_count + " trades"}>
            <title>{row.date + " · " + formatSignedR(row.net_r) + " · " + row.trade_count + " trades"}</title>
          </rect>
          {visible.length <= 14 && <text x={barX + width / 2} y={value >= 0 ? Math.max(11, barY - 5) : Math.min(174, barY + height + 13)} textAnchor="middle" className="edge-value-label">{formatSignedR(row.net_r)}</text>}
          {(index === 0 || index === visible.length - 1 || index % Math.max(1, Math.ceil(visible.length / 5)) === 0) && <text x={barX + width / 2} y="194" textAnchor="middle" className="edge-axis-label">{dayLabel}</text>}
        </g>;
      })}
      <line x1={left} x2={right} y1={zero} y2={zero} className="edge-zero" />
    </svg>
    <p className="edge-card-note">{rows.length > 31 ? "Showing last 30 days · " + visible[0]!.date + " to " + visible[visible.length - 1]!.date : rows.length + " trading days"}{rows.length < 3 ? " · Low sample" : ""}</p>
  </div>;
}

function EdgeExpectancyBars({ winners, losers }: { winners: string | null; losers: string | null }) {
  const win = Math.max(0, Math.abs(safeNumber(winners) ?? 0));
  const loss = Math.max(0, Math.abs(safeNumber(losers) ?? 0));
  const total = win + loss;
  const winWidth = total > 0 ? win / total * 100 : 0;
  return <div className="edge-expectancy-bars">
    <div className="edge-expectancy-labels"><span>Winners add {winners === null ? "—" : formatSignedR(String(Math.abs(safeNumber(winners) ?? 0)))}</span><span>Losers take {losers === null ? "—" : formatSignedR("-" + Math.abs(safeNumber(losers) ?? 0))}</span></div>
    <div className="edge-expectancy-track" role="img" aria-label={"Winners add " + (winners === null ? "—" : formatSignedR(String(Math.abs(safeNumber(winners) ?? 0)))) + ", losers take " + (losers === null ? "—" : formatSignedR("-" + Math.abs(safeNumber(losers) ?? 0))) }>
      <i className="edge-expectancy-win" style={{ width: winWidth + "%" }} />
      <i className="edge-expectancy-loss" style={{ width: (total > 0 ? 100 - winWidth : 0) + "%" }} />
    </div>
    {total === 0 && <p className="edge-empty">No expectancy contribution data.</p>}
  </div>;
}

function EdgeMetric({ label, value, note, children, valueClass }: { label: string; value: string; note?: string; children?: ReactNode; valueClass?: string }) {
  return <article className="edge-kpi">
    <span>{label}</span>
    <strong className={"edge-kpi-value " + (valueClass ?? "")}>{value}</strong>
    {children && <div className="edge-kpi-visual">{children}</div>}
    {note && <small>{note}</small>}
  </article>;
}

type DashboardTableValue = string | number | null;
interface DashboardTableColumn {
  key: string;
  label: string;
  render?: (value: DashboardTableValue, row: Record<string, DashboardTableValue>) => ReactNode;
}
function DashboardSortableTable({ columns, rows, emptyMessage, sampleCount }: { columns: DashboardTableColumn[]; rows: Record<string, DashboardTableValue>[]; emptyMessage: string; sampleCount: number }) {
  const [sort, setSort] = useState(() => ({ key: columns.some((column) => column.key === "trades") ? "trades" : columns.some((column) => column.key === "eligible") ? "eligible" : columns[0]?.key ?? "", direction: "desc" as "asc" | "desc" }));
  const [showUnused, setShowUnused] = useState(false);
  const active = rows.filter((row) => Number(row.trades ?? 0) > 0);
  const unused = rows.filter((row) => Number(row.trades ?? 0) <= 0);
  const compare = (a: Record<string, DashboardTableValue>, b: Record<string, DashboardTableValue>) => {
    const left = a[sort.key], right = b[sort.key];
    const leftNumber = safeNumber(typeof left === "string" || typeof left === "number" ? left : null);
    const rightNumber = safeNumber(typeof right === "string" || typeof right === "number" ? right : null);
    let result = leftNumber !== null && rightNumber !== null
      ? leftNumber - rightNumber
      : String(left ?? "").localeCompare(String(right ?? ""));
    if (sort.direction === "desc") result *= -1;
    return result;
  };
  const visible = [...active].sort(compare).concat(showUnused ? [...unused].sort(compare) : []);
  if (rows.length === 0) return <p className="edge-empty">{emptyMessage}</p>;
  return <>
    <div className="dashboard-table-wrap">
      <table className="edge-table">
        <thead><tr>{columns.map((column, index) => <th key={column.key} scope="col" className={index === 0 ? "edge-table-identity" : "edge-table-number"}>
          <button type="button" className="edge-sort-button" aria-label={"Sort by " + column.label}
            onClick={() => setSort((current) => ({ key: column.key, direction: current.key === column.key && current.direction === "asc" ? "desc" : current.key === column.key ? "asc" : "asc" }))}>
            {column.label}{sort.key === column.key ? (sort.direction === "asc" ? " ▲" : " ▼") : ""}
          </button>
        </th>)}</tr></thead>
        <tbody>{visible.map((row, rowIndex) => <tr key={String(row.key ?? row.label ?? rowIndex)} className={Number(row.trades ?? 0) <= 0 ? "is-unused" : ""}>
          {columns.map((column, index) => {
            const value = row[column.key] ?? null;
            return index === 0
              ? <th key={column.key} scope="row">{column.render ? column.render(value, row) : value === null || value === "—" || value === "–" ? <span className="edge-missing">—</span> : String(value)}</th>
              : <td key={column.key}>{column.render ? column.render(value, row) : value === null || value === "—" || value === "–" ? <span className="edge-missing">—</span> : String(value)}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    {sampleCount === 0 && <p className="edge-empty">No counted trades in this sample.</p>}
    {sampleCount > 0 && sampleCount < 3 && <p className="edge-card-note">Low sample (n={sampleCount}); treat comparisons as descriptive.</p>}
    {active.length === 0 && sampleCount > 0 && <p className="edge-empty">No groups have counted trades in this sample.</p>}
    {unused.length > 0 && <button type="button" className="edge-unused-toggle" aria-expanded={showUnused} onClick={() => setShowUnused((value) => !value)}>
      {showUnused ? "Hide unused" : "Show " + unused.length + " unused"}
    </button>}
  </>;
}

function EdgeConceptComparison({ concepts }: { concepts: DashboardConceptBreakdown[] }) {
  const roleGroups = [
    { role: "REQUIRED", label: "Required" },
    { role: "ANY_OF", label: "Any of" },
    { role: "VETO", label: "Veto" },
    { role: "TAG", label: "Tag" },
  ];
  const comparable = concepts.filter((concept) => concept.present.trades > 0 && concept.not_present.trades > 0
    && safeNumber(concept.present.average_r) !== null && safeNumber(concept.not_present.average_r) !== null && safeNumber(concept.average_r_difference) !== null);
  const unavailable = concepts.filter((concept) => !comparable.includes(concept));
  const extent = Math.max(1, ...comparable.flatMap((concept) => [Math.abs(Number(concept.present.average_r)), Math.abs(Number(concept.not_present.average_r))]));
  const axisX = (value: number) => 12 + (value + extent) / (extent * 2) * 296;
  return <>
    {concepts.length === 0 && <p className="edge-empty">No concept comparison data for these filters.</p>}
    {concepts.length > 0 && comparable.length === 0 && <p className="edge-empty">No concept pairs have trades on both sides yet.</p>}
    {roleGroups.map((group) => {
      const rows = comparable.filter((concept) => concept.role === group.role)
        .sort((a, b) => Math.abs(Number(b.average_r_difference ?? 0)) - Math.abs(Number(a.average_r_difference ?? 0)));
      if (rows.length === 0) return null;
      return <section className="edge-concept-group" key={group.role}>
        <h4>{group.label}</h4>
        {rows.map((concept) => {
          const present = Number(concept.present.average_r);
          const absent = Number(concept.not_present.average_r);
          const delta = safeNumber(concept.average_r_difference) ?? 0;
          const lowSample = concept.present.trades < 3 || concept.not_present.trades < 3;
          const xPresent = axisX(present), xAbsent = axisX(absent);
          return <div className={"edge-concept-dumbbell" + (lowSample ? " is-low-sample" : "")} key={concept.concept_id}>
            <div className="edge-concept-meta"><span>{concept.name}<small>present {concept.present.trades} · absent {concept.not_present.trades}</small></span>{lowSample && <span className="edge-low-n">low n</span>}</div>
            <svg className="edge-dumbbell-track" viewBox="0 0 320 34" role="img" aria-label={concept.name + ": present " + formatR(concept.present.average_r) + ", absent " + formatR(concept.not_present.average_r)}>
              <line x1="12" x2="308" y1="17" y2="17" className="edge-dumbbell-axis" />
              <line x1={axisX(0)} x2={axisX(0)} y1="3" y2="31" className="edge-dumbbell-zero" />
              <line x1={xPresent} x2={xAbsent} y1="17" y2="17" className={delta >= 0 ? "edge-dumbbell-positive" : "edge-dumbbell-negative"} />
              <circle cx={xPresent} cy="17" r="5" className="edge-dumbbell-present" />
              <circle cx={xAbsent} cy="17" r="5" className="edge-dumbbell-absent" />
            </svg>
            <strong className={delta >= 0 ? "edge-positive-text" : "edge-negative-text"}>{formatSignedR(delta.toString())}</strong>
          </div>;
        })}
      </section>;
    })}
    {comparable.length > 0 && <div className="edge-dumbbell-ticks">
      <div>{[-extent, -extent / 2, 0, extent / 2, extent].map((tick, index) => <span key={index}>{formatSignedR(tick.toString())}</span>)}</div>
    </div>}
    {unavailable.length > 0 && <details className="edge-no-comparison">
      <summary>{unavailable.length} concepts with no comparison yet</summary>
      {unavailable.map((concept) => <p key={concept.concept_id}>{concept.name} · present {concept.present.trades} · absent {concept.not_present.trades}</p>)}
    </details>}
  </>;
}

function DashboardMonthlyRCalendar({ months }: { months: DashboardMonthlyRCalendar[] }) {
  const latestMonth = months.length > 0
    ? months[months.length - 1].month
    : new Date().getFullYear() + "-" + String(new Date().getMonth() + 1).padStart(2, "0");
  const [monthOverride, setMonthOverride] = useState<string | null>(null);
  const visibleMonth = monthOverride ?? latestMonth;
  const [yearText, monthText] = visibleMonth.split("-");
  const year = Number(yearText), monthNumber = Number(monthText);
  const monthData = months.find((item) => item.month === visibleMonth);
  const firstDay = new Date(year, monthNumber - 1, 1);
  const sundayOffset = firstDay.getDay();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const weekCount = Math.ceil((sundayOffset + daysInMonth) / 7);
  const dayMap = new Map((monthData?.days ?? []).map((item) => [item.date, item]));
  const weekMap = new Map((monthData?.weeks ?? []).map((item) => [item.week_index, item]));
  const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(firstDay);
  const now = new Date();
  const todayMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  const todayKey = todayMonth + "-" + String(now.getDate()).padStart(2, "0");
  const monthTotal = (monthData?.days ?? []).reduce((sum, day) => sum + (safeNumber(day.net_r) ?? 0), 0);
  const monthTrades = (monthData?.days ?? []).reduce((sum, day) => sum + day.trade_count, 0);
  function moveMonth(offset: number) {
    const next = new Date(year, monthNumber - 1 + offset, 1);
    setMonthOverride(next.getFullYear() + "-" + String(next.getMonth() + 1).padStart(2, "0"));
  }
  return <section className="dashboard-monthly-r" aria-label="Monthly R calendar">
    <div className="dashboard-r-calendar-header">
      <strong aria-live="polite">{monthLabel}</strong>
      <div className="dashboard-r-calendar-tools">
        <span>Month total: {formatSignedR(monthTotal.toString())} · {monthTrades} {monthTrades === 1 ? "trade" : "trades"}</span>
        <button type="button" onClick={() => setMonthOverride(todayMonth)}>Today</button>
        <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month">‹</button>
        <button type="button" onClick={() => moveMonth(1)} aria-label="Next month">›</button>
      </div>
    </div>
    <div className="dashboard-r-calendar-grid" role="grid" aria-label={monthLabel + " trading results"}>
      <div className="dashboard-r-calendar-row dashboard-r-calendar-weekdays" role="row">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div role="columnheader" key={day}>{day}</div>)}
        <div role="columnheader">Week</div>
      </div>
      {Array.from({ length: weekCount }, (_, weekIndex) => {
        const week = weekMap.get(weekIndex);
        return <div className="dashboard-r-calendar-row" role="row" key={weekIndex}>
          {Array.from({ length: 7 }, (_, weekday) => {
            const dayNumber = weekIndex * 7 + weekday - sundayOffset + 1;
            if (dayNumber < 1 || dayNumber > daysInMonth) return <div className="dashboard-r-calendar-outside" role="gridcell" aria-hidden="true" key={weekday} />;
            const dateKey = visibleMonth + "-" + String(dayNumber).padStart(2, "0");
            const day = dayMap.get(dateKey);
            const dayClass = !day ? "empty" : Number(day.net_r) > 0 ? "positive" : Number(day.net_r) < 0 ? "negative" : "flat";
            return <div className={"dashboard-r-calendar-day " + dayClass + (dateKey === todayKey ? " is-today" : "")}
              role="gridcell" aria-label={day ? dateKey + ": " + formatSignedR(day.net_r) + ", " + day.trade_count + " " + (day.trade_count === 1 ? "trade" : "trades") : dateKey + ": no eligible trades"} key={weekday}>
              <span className="dashboard-r-calendar-date">{dayNumber}</span>
              {day && <><strong>{formatSignedR(day.net_r)}</strong><small>{day.trade_count} {day.trade_count === 1 ? "trade" : "trades"}</small></>}
            </div>;
          })}
          <div className={"dashboard-r-calendar-week-total " + (!week ? "empty" : Number(week.net_r) > 0 ? "positive" : Number(week.net_r) < 0 ? "negative" : "flat")} role="gridcell"
            aria-label={week && week.trade_count > 0 ? "Week " + (weekIndex + 1) + ": " + formatSignedR(week.net_r) + ", " + week.trade_count + " trades" : "Week " + (weekIndex + 1) + ": no eligible trades"}>
            <span>Week</span>
            {week && week.trade_count > 0 && <><strong>{formatSignedR(week.net_r)}</strong><small>{week.trade_count} {week.trade_count === 1 ? "trade" : "trades"}</small></>}
          </div>
        </div>;
      })}
    </div>
    <div className="dashboard-calendar-legend"><span><i className="profit" />Profit day</span><span><i className="loss" />Loss day</span><span><i className="none" />No trades</span></div>
    {!monthData && <p className="dashboard-r-calendar-empty">No eligible trades in this month for the current filters.</p>}
  </section>;
}


export default function DashboardPage({onSelectTrade,filters,onFiltersChange}:{onSelectTrade?:(id:string)=>void;filters:DashboardFilters;onFiltersChange:(filters:DashboardFilters)=>void}) {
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
    onFiltersChange({ ...filters, [key]: value });
  }

  const responseMetrics = data?.metrics;
  const metrics = responseMetrics && typeof responseMetrics.overall_verdict?.label === "string"
    ? responseMetrics
    : null;
  const isLoading = !reversedDates && requestState?.key !== requestKey;
  const error = requestState?.key === requestKey ? requestState.error ?? "" : "";



  const kpis = metrics?.execution_behavior?.kpis;
  const [breakdownTab, setBreakdownTab] = useState<"Playbook" | "Symbol" | "Session" | "Direction" | "Phase" | "Status" | "Weekday">("Playbook");
  const [showTargetNote, setShowTargetNote] = useState(false);
  const [recentSort, setRecentSort] = useState({ key: "trade_date", direction: "desc" as "asc" | "desc" });
  const breakdownRows = metrics?.date_range_comparisons && metrics.per_entity_breakdowns ? ({
    Playbook: metrics.date_range_comparisons.playbooks.map((row) => ({ label: row.name, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Symbol: metrics.per_entity_breakdowns.instruments.map((row) => ({ label: row.symbol, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Session: metrics.per_entity_breakdowns.sessions.map((row) => ({ label: row.session, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Direction: metrics.per_entity_breakdowns.directions.map((row) => ({ label: row.direction, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Phase: metrics.date_range_comparisons.phases.map((row) => ({ label: row.phase, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Status: metrics.date_range_comparisons.statuses.map((row) => ({ label: row.status, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
    Weekday: metrics.per_entity_breakdowns.weekdays.map((row) => ({ label: row.weekday, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r, profit_factor: row.profit_factor, average_adherence: row.average_adherence })),
  })[breakdownTab] : [];
  const alerts = kpis ? [
    ...(kpis.losing_streak_alert ? ["Losing streak of " + Math.abs(kpis.current_streak) + ": step back"] : []),
    ...(kpis.days_over_daily_limit > 0 ? [kpis.days_over_daily_limit + " day(s) over daily trade limit"] : []),
    ...(kpis.trades_with_veto > 0 ? [kpis.trades_with_veto + " trade(s) with a veto ticked"] : []),
  ] : [];
  const activeFilterCount = activeFilters.length;
  const today = new Date();
  const todayIso = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  const quickRanges = [
    { label: "7D", from: (() => { const date = new Date(today); date.setDate(date.getDate() - 6); return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0"); })(), to: todayIso },
    { label: "30D", from: (() => { const date = new Date(today); date.setDate(date.getDate() - 29); return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0"); })(), to: todayIso },
    { label: "90D", from: (() => { const date = new Date(today); date.setDate(date.getDate() - 89); return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0"); })(), to: todayIso },
    { label: "YTD", from: today.getFullYear() + "-01-01", to: todayIso },
    { label: "All", from: "", to: "" },
  ];
  const winningDays = kpis?.winning_days ?? 0;
  const losingDays = kpis?.losing_days ?? 0;
  const breakevenDays = Math.max(0, (kpis?.days_traded ?? 0) - winningDays - losingDays);
  const profitFactor = metrics?.profit_factor ?? null;
  const noLosses = profitFactor === "no losses";
  const rewardRisk = metrics?.risk_reward.realized_reward_risk ?? null;
  const rewardRiskNumber = safeNumber(rewardRisk);
  const hasRewardRisk = rewardRiskNumber !== null || rewardRisk === "no losses";
  const rewardWinWidth = rewardRiskNumber !== null ? rewardRiskNumber / (1 + rewardRiskNumber) * 100 : rewardRisk === "no losses" ? 100 : 0;
  const mistakeCount = kpis?.trades_with_mistake_tag ?? 0;
  const minTrades = dashboardSettings?.min_trades_playbook ?? 30;
  const lowConfidence = (metrics?.trade_count ?? 0) < 30;

  const disciplineRows = metrics ? [
    { label: "Plan followed", trades: metrics.execution_behavior.plan_followed_comparison.followed.trades, win_rate: metrics.execution_behavior.plan_followed_comparison.followed.win_rate, average_r: metrics.execution_behavior.plan_followed_comparison.followed.average_r, profit_factor: metrics.execution_behavior.plan_followed_comparison.followed.profit_factor },
    { label: "Plan not followed", trades: metrics.execution_behavior.plan_followed_comparison.not_followed.trades, win_rate: metrics.execution_behavior.plan_followed_comparison.not_followed.win_rate, average_r: metrics.execution_behavior.plan_followed_comparison.not_followed.average_r, profit_factor: metrics.execution_behavior.plan_followed_comparison.not_followed.profit_factor },
  ] : [];
  const mistakeRows = metrics ? Object.entries(metrics.execution_behavior.mistake_tag_performance).map(([tag, row]) => ({
    label: tag === "None" ? "No mistake tag" : tag, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r,
    profit_factor: row.profit_factor, adherence: row.average_adherence,
  })) : [];
  const breakdownTableRows = breakdownRows.map((row) => ({
    label: row.label, trades: row.trades, win_rate: row.win_rate, average_r: row.average_r,
    profit_factor: row.profit_factor, adherence: row.average_adherence,
  }));
  const recentTrades = metrics?.recent_trades.slice(0, 8).sort((left, right) => {
    const leftValue = recentSort.key === "trade_date" ? left.trade_date : recentSort.key === "symbol" ? left.symbol : left.r_multiple;
    const rightValue = recentSort.key === "trade_date" ? right.trade_date : recentSort.key === "symbol" ? right.symbol : right.r_multiple;
    const leftNumber = recentSort.key === "r_multiple" ? safeNumber(leftValue) : null;
    const rightNumber = recentSort.key === "r_multiple" ? safeNumber(rightValue) : null;
    let order = leftNumber !== null && rightNumber !== null ? leftNumber - rightNumber : String(leftValue).localeCompare(String(rightValue));
    if (recentSort.direction === "desc") order *= -1;
    return order;
  }) ?? [];
  const targetRows = metrics?.target_tests.map((row) => ({
    label: formatNumber(row.target_r) + "R", target: formatNumber(row.target_r) + "R", trades: row.eligible_count,
    eligible: row.eligible_count, reached: row.reached_count, reach_rate: row.reach_probability, expectancy: row.estimated_expectancy_r,
  })) ?? [];

  return (
    <div className="dashboard-page edge-dashboard">
      <section className="edge-filter-bar" aria-label="Dashboard filters">
        <label><span>Playbook</span><select value={filters.playbook_id} onChange={(event) => updateFilter("playbook_id", event.target.value)}><option value="">All playbooks</option>{playbooks.map((playbook) => <option key={playbook.id} value={playbook.id}>{playbook.name}{playbook.is_archived ? " (Archived)" : ""}</option>)}</select></label>
        <label><span>Phase</span><select value={filters.phase} onChange={(event) => updateFilter("phase", event.target.value as PhaseFilter)}><option value="">All phases</option><option value="BACKTEST">Backtest</option><option value="FORWARD_TEST">Forward test</option></select></label>
        <label><span>Status</span><select value={filters.status} onChange={(event) => updateFilter("status", event.target.value as StatusFilter)}><option value="">All setups</option><option value="TAKEN">Taken</option><option value="MISSED">Missed</option></select></label>
        <label><span>From</span><input type="date" value={filters.from_date} onChange={(event) => updateFilter("from_date", event.target.value)} /></label>
        <label><span>To</span><input type="date" value={filters.to_date} onChange={(event) => updateFilter("to_date", event.target.value)} /></label>
        <div className="edge-quick-ranges" role="group" aria-label="Quick date ranges">
          {quickRanges.map((range) => <button key={range.label} type="button" className={filters.from_date === range.from && filters.to_date === range.to ? "is-active" : ""}
            aria-pressed={filters.from_date === range.from && filters.to_date === range.to}
            onClick={() => onFiltersChange({ ...filters, from_date: range.from, to_date: range.to })}>{range.label}</button>)}
        </div>
        <button type="button" className="edge-reset-button" onClick={() => onFiltersChange(EMPTY_DASHBOARD_FILTERS)} disabled={!activeFilterCount}>Reset{activeFilterCount > 0 && <span>{activeFilterCount}</span>}</button>
      </section>
      {reversedDates && <p className="dashboard-error" role="alert">From date must not be later than To date.</p>}
      {playbookError && <p className="dashboard-note" role="status">Playbook options could not be loaded: {playbookError}</p>}
      {activeFilters.length > 0 && <div className="edge-active-filters" aria-label="Active filters">{activeFilters.map((filter) => <span key={filter}>{filter}</span>)}</div>}
      {isLoading && <div className="dashboard-state" role="status">Loading Dashboard metrics…</div>}
      {!isLoading && error && <div className="dashboard-state dashboard-state-error" role="alert"><strong>Dashboard data unavailable</strong><p>{error}</p><button className="dashboard-reset" onClick={() => setRetry((value) => value + 1)}>Retry</button></div>}
      {!isLoading && !error && !reversedDates && metrics && data && typeof metrics.overall_verdict?.label === "string" && <>
        <section className={"edge-verdict verdict-" + (metrics.overall_verdict.code === "POSITIVE" ? "positive" : metrics.overall_verdict.code === "NEGATIVE" ? "negative" : "neutral")}>
          <div className="edge-verdict-copy">
            <span className="edge-kicker">{data.eligible_trade_count} COUNTED OF {data.logged_trade_count} LOGGED TRADES</span>
            <h2>{metrics.overall_verdict.label}</h2>
            <p>{metrics.overall_verdict.detail}</p>
            {mistakeCount > 0 && <span className="edge-mistake-chip">{mistakeCount} trade(s) with a mistake tag</span>}
          </div>
          <div className="edge-sample"><div className="edge-progress"><i style={{ width: Math.min(100, data.eligible_trade_count / minTrades * 100) + "%" }} /></div><strong>{data.eligible_trade_count} / {minTrades} trades for a verdict</strong></div>
        </section>
        {alerts.length > 0 && <div className="edge-alerts" aria-label="Active alerts">{alerts.map((alert) => <span key={alert}>{alert}</span>)}</div>}
        <section className="edge-kpi-grid" aria-label="Dashboard key performance indicators">
          <EdgeMetric label="Net P/L" value={signedNumber(metrics.net_pl)} valueClass={Number(metrics.net_pl) > 0 ? "edge-positive-text" : Number(metrics.net_pl) < 0 ? "edge-negative-text" : ""}
            note={metrics.trade_count + " counted trades · " + formatSignedR(metrics.net_r) + " total"}>
            <EdgeSpark values={metrics.cumulative_r_curve.points.map((point) => point.cumulative_r)} />
          </EdgeMetric>
          <EdgeMetric label="Trade win %" value={formatPercent(metrics.win_rate)} note={"W " + metrics.wins + " · L " + metrics.losses + " · BE " + metrics.breakeven}>
            <EdgeStackBar wins={metrics.wins} breakeven={metrics.breakeven} losses={metrics.losses} label={"Wins " + metrics.wins + ", breakeven " + metrics.breakeven + ", losses " + metrics.losses} />
          </EdgeMetric>
          <EdgeMetric label="Profit factor" value={noLosses ? "∞" : formatNumber(profitFactor)} note={noLosses ? "No losing trades" : profitFactor === null ? "No counted trades" : "Gross profit ÷ gross loss"}>
            <EdgeProfitFactorScale value={profitFactor} />
          </EdgeMetric>
          <EdgeMetric label="Day win %" value={formatPercent(kpis?.day_win_rate ?? null)} note={winningDays + " winning · " + losingDays + " losing days"}>
            <EdgeStackBar wins={winningDays} breakeven={breakevenDays} losses={losingDays} label={"Winning days " + winningDays + ", breakeven days " + breakevenDays + ", losing days " + losingDays} />
          </EdgeMetric>
          <EdgeMetric label="Average win / loss" value={rewardRisk === "no losses" ? "∞ : 1" : rewardRiskNumber === null ? "—" : formatNumber(rewardRisk) + " : 1"}
            note={"Avg win " + (metrics.risk_reward.average_winner_r === null ? "—" : formatSignedR(String(Math.abs(Number(metrics.risk_reward.average_winner_r))))) + " · avg loss " + (metrics.risk_reward.average_loser_r === null ? "—" : formatSignedR(String(-Math.abs(Number(metrics.risk_reward.average_loser_r)))))}>
            <div className={"edge-contribution" + (hasRewardRisk ? "" : " is-empty")} role="img" aria-label={hasRewardRisk ? "Average win and loss contribution" : "Average win and loss contribution unavailable"}><i style={{ width: rewardWinWidth + "%" }} /></div>
          </EdgeMetric>
        </section>
        <section className="edge-analytics-grid" aria-label="Performance analytics">
          <article className="edge-card edge-chart-hero"><h3>Cumulative R</h3><EdgeCurve curve={metrics.cumulative_r_curve} /></article>
          <article className="edge-card edge-daily-card"><h3>Net daily R</h3><EdgeDaily rows={metrics.daily_r_series} /></article>
          <article className="edge-card edge-expectancy-card">
            <h3>Trade expectancy</h3>
            <strong className="edge-expectancy-value">{formatR(metrics.expectancy.expectancy_r)}</strong>
            <p className="edge-card-note">Win % × avg win − loss % × avg loss</p>
            <EdgeExpectancyBars winners={metrics.expectancy.winners_add_r} losers={metrics.expectancy.losers_take_r} />
            <div className="edge-expectancy-foot">
              <div><span>Break-even win rate</span><b>{formatPercent(metrics.expectancy.break_even_win_rate)}</b></div>
              <div className={lowConfidence ? "is-low-confidence" : ""}><span>Next 100 trades</span><b>{formatR(metrics.expectancy.next_100_trades_r)}</b>{lowConfidence && <em className="edge-low-n">Low confidence (n={metrics.trade_count})</em>}</div>
            </div>
          </article>
        </section>
        <section className="edge-activity-grid" aria-label="Recent activity">
          <article className="edge-card edge-recent-card">
            <h3>Recent trades</h3>
            <div className="dashboard-table-wrap"><table className="edge-table edge-recent-table"><thead><tr>
              {([{ key: "trade_date", label: "Date" }, { key: "symbol", label: "Symbol" }, { key: "r_multiple", label: "Net R" }] as const).map((column) => <th key={column.key} scope="col">
                <button type="button" className="edge-sort-button" aria-label={"Sort by " + column.label}
                  onClick={() => setRecentSort((current) => ({ key: column.key, direction: current.key === column.key && current.direction === "asc" ? "desc" : current.key === column.key ? "asc" : "asc" }))}>
                  {column.label}{recentSort.key === column.key ? (recentSort.direction === "asc" ? " ▲" : " ▼") : ""}
                </button>
              </th>)}
            </tr></thead><tbody>
              {recentTrades.map((trade) => <tr key={trade.id} tabIndex={0} onClick={() => onSelectTrade?.(trade.id)}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectTrade?.(trade.id); } }}
                aria-label={"Open trade " + trade.trade_date + " " + trade.symbol}>
                <td><button className="edge-row-link" type="button" onClick={(event) => { event.stopPropagation(); onSelectTrade?.(trade.id); }}>{trade.trade_date}</button></td>
                <td>{trade.symbol}</td>
                <td className={Number(trade.r_multiple) > 0 ? "edge-positive-text" : Number(trade.r_multiple) < 0 ? "edge-negative-text" : ""}>{formatSignedR(trade.r_multiple)}</td>
              </tr>)}
            </tbody></table></div>
            {metrics.recent_trades.length === 0 && <p className="edge-empty">No recent eligible trades.</p>}
            {metrics.trade_count > 0 && metrics.trade_count < 3 && <p className="edge-card-note">Low sample (n={metrics.trade_count}).</p>}
          </article>
          <article className="edge-card edge-calendar-card"><h3>Monthly activity</h3><DashboardMonthlyRCalendar key={queryString} months={metrics.monthly_r_calendar} /></article>
        </section>
        <section className="edge-analysis-section" aria-labelledby="playbook-analysis-title">
          <div className="edge-analysis-heading"><h2 id="playbook-analysis-title" className="edge-section-title">Playbook analysis</h2><p>Review discipline, mistake cost, and concept-level associations across the selected sample.</p></div>
          <div className="edge-analysis-grid">
            <div className="edge-analysis-left">
              <article className="edge-card"><h3>Does discipline pay?</h3>
                <DashboardSortableTable sampleCount={metrics.trade_count} emptyMessage="No discipline comparison data." rows={disciplineRows} columns={[
                  { key: "label", label: "Plan" }, { key: "trades", label: "Trades" }, { key: "win_rate", label: "Win rate", render: (value) => value === null ? <span className="edge-missing">—</span> : formatPercent(String(value)) },
                  { key: "average_r", label: "Avg R", render: (value) => value === null ? <span className="edge-missing">—</span> : formatR(String(value)) }, { key: "profit_factor", label: "Profit factor", render: (value) => value === null || value === "–" || value === "—" ? <span className="edge-missing">—</span> : formatNumber(String(value)) },
                ]} />
              </article>
              <article className="edge-card"><h3>Cost of mistakes</h3>
                <DashboardSortableTable sampleCount={metrics.trade_count} emptyMessage="No mistake-tag data." rows={mistakeRows} columns={[
                  { key: "label", label: "Mistake tag" }, { key: "trades", label: "Trades" }, { key: "win_rate", label: "Win rate", render: (value) => value === null ? <span className="edge-missing">—</span> : formatPercent(String(value)) },
                  { key: "average_r", label: "Avg R", render: (value) => value === null ? <span className="edge-missing">—</span> : formatR(String(value)) }, { key: "profit_factor", label: "Profit factor", render: (value) => value === null || value === "–" || value === "—" ? <span className="edge-missing">—</span> : formatNumber(String(value)) }, { key: "adherence", label: "Adherence", render: (value) => value === null ? <span className="edge-missing">—</span> : formatPercent(String(value)) },
                ]} />
              </article>
              <article className="edge-card"><h3>Breakdown</h3>
                <div className="edge-tabs" role="tablist" aria-label="Breakdown dimension">
                  {(["Playbook", "Symbol", "Session", "Direction", "Phase", "Status", "Weekday"] as const).map((tab) =>
                    <button key={tab} type="button" role="tab" aria-selected={breakdownTab === tab} className={breakdownTab === tab ? "active" : ""} onClick={() => setBreakdownTab(tab)}>{tab}</button>)}
                </div>
                <DashboardSortableTable sampleCount={metrics.trade_count} emptyMessage="No breakdown data for this dimension." rows={breakdownTableRows} columns={[
                  { key: "label", label: breakdownTab }, { key: "trades", label: "Trades" }, { key: "win_rate", label: "Win rate", render: (value) => value === null ? <span className="edge-missing">—</span> : formatPercent(String(value)) },
                  { key: "average_r", label: "Avg R", render: (value) => value === null ? <span className="edge-missing">—</span> : formatR(String(value)) }, { key: "profit_factor", label: "Profit factor", render: (value) => value === null || value === "–" || value === "—" ? <span className="edge-missing">—</span> : formatNumber(String(value)) }, { key: "adherence", label: "Adherence", render: (value) => value === null ? <span className="edge-missing">—</span> : formatPercent(String(value)) },
                ]} />
              </article>
              <article className="edge-card"><h3>Target test</h3>
                <p className="edge-card-note">How often MFE reached a fixed target. Optimistic upper bound.</p>
                <DashboardSortableTable sampleCount={metrics.trade_count} emptyMessage="No target-test data for this sample." rows={targetRows} columns={[
                  { key: "target", label: "Target" }, { key: "eligible", label: "With MFE" }, { key: "reached", label: "Reached" },
                  { key: "reach_rate", label: "Reach rate", render: (value) => value === null ? <span className="edge-missing">—</span> : <span className="edge-reach-cell">{formatPercent(String(value))}<i><b style={{ width: Math.max(0, Math.min(100, (safeNumber(value as string | number | null) ?? 0) * 100)) + "%" }} /></i></span> },
                  { key: "expectancy", label: "Est. expectancy", render: (value) => value === null ? <span className="edge-missing">—</span> : formatR(String(value)) },
                ]} />
                <p className="edge-target-footnote"><button type="button" aria-expanded={showTargetNote} onClick={() => setShowTargetNote((value) => !value)}>ⓘ Method note</button>{showTargetNote && <span>Optimistic upper-bound only; MFE does not establish event order relative to stop or exit.</span>}</p>
              </article>
            </div>
            <article className="edge-card edge-concept-card"><h3>Which concept carries the edge?</h3>
              <p className="edge-card-note">Descriptive association, not causal evidence.</p>
              <EdgeConceptComparison concepts={metrics.per_entity_breakdowns.concepts} />
            </article>
          </div>
        </section>
      </>}
      {!isLoading && !error && !reversedDates && data && (!metrics || typeof metrics.overall_verdict?.label !== "string") && <div className="dashboard-state" role="status"><strong>No eligible trades match these filters.</strong><p>Try a wider date range or reset one or more filters.</p></div>}
    </div>
  );
}
