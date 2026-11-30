import { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./DashboardPage";
import { EMPTY_DASHBOARD_FILTERS } from "./dashboardFilters";

const metrics = {
  overall_verdict: { code: "TOO_EARLY", label: "Too early to judge", detail: "The sample is below the configured minimum." },
  net_r: "1",
  expectancy: { expectancy_r: "0.5", winners_add_r: "1", losers_take_r: "0.5", next_100_trades_r: "50", break_even_win_rate: "0.3333333333333333333333333333" },
  cumulative_r_curve: { points: [{ trade_index: 1, cumulative_r: "2", peak_r: "2", drawdown_r: "0" }, { trade_index: 2, cumulative_r: "1", peak_r: "2", drawdown_r: "-1" }], peak_r: "2", max_drawdown_r: "1" },
  daily_r_series: [{ date: "2026-11-24", net_r: "2", trade_count: 1 }, { date: "2026-11-25", net_r: "-1", trade_count: 1 }],
  recent_trades: [{ id: "trade-2", trade_date: "2026-11-25", symbol: "EURUSD", r_multiple: "-1" }, { id: "trade-1", trade_date: "2026-11-24", symbol: "EURUSD", r_multiple: "2" }],
  trade_count: 2, wins: 1, losses: 1, breakeven: 0,
  win_rate: "0.5", gross_profit: "200", gross_loss: "100",
  profit_factor: "2", net_pl: "100", average_net_pl: "50",
  average_win_pl: "200", average_loss_pl: "100", payoff_ratio: "2",
  expectancy_pl: "50", largest_win: "200", largest_loss: "-100",
  loss_rate: "0.5", average_r: "0.5", standard_deviation_r: "1",
  t_stat: "0.7", sample_vs_minimum: "2 / 30", sample_size_ok: false,
  return_on_starting_balance: "0.01",
  current_equity: "10100", peak_equity: "10200",
  current_drawdown: "-100", current_drawdown_pct: "-0.0098",
  max_drawdown: "-150", max_drawdown_pct: "-0.0147",
  recovery_factor: "0.6667",
  risk_reward: {
    average_winner_r: "2", average_loser_r: "-1",
    realized_reward_risk: "2",
    average_mae_winners: "0.2", average_mae_losers: "0.3",
    average_mfe_winners: "2.5", average_mfe_losers: "0.8",
    winner_capture_pct: "0.8",
    losers_mfe_at_least_1r_pct: "0.25",
    winners_mae_at_least_half_r_pct: "0.1",
    trades_with_both_excursions: 1, eligible_trade_count: 2,
  },
  target_tests: [
    { target_r: "1", eligible_count: 2, reached_count: 1, reach_probability: "0.5", estimated_expectancy_r: "0" },
    { target_r: "1.5", eligible_count: 2, reached_count: 1, reach_probability: "0.5", estimated_expectancy_r: "0.25" },
    { target_r: "2", eligible_count: 0, reached_count: 0, reach_probability: null, estimated_expectancy_r: null },
  ],
  execution_behavior: {
    kpis: {
      adherence_target: "0.7", below_adherence_target: true,
      average_rule_adherence: "0.65", plan_followed_rate: "0.5", plan_followed_count: 1,
      day_win_rate: "0.5", max_win_streak: 2, max_loss_streak: 1,
      days_traded: 2, weeks_traded: 1, average_trades_per_day: "1",
      most_trades_in_one_day: 1, most_trades_in_one_week: 2,
      days_over_daily_limit: 1, weeks_over_weekly_limit: 0,
      best_day_net_pl: "200", worst_day_net_pl: "-100",
      winning_days: 1, losing_days: 1, trades_with_mistake_tag: 1,
      mistake_tag_share: "0.5",
      full_screenshot_evidence_trades: 1, full_screenshot_evidence_share: "0.5",
      trades_with_veto: 1, backtest_trades: 1, forward_test_trades: 1,
      current_streak: -3, losing_streak_alert: true, losing_streak_alert_threshold: 3,
    },
    plan_followed_comparison: {
      followed: { trades: 1, win_rate: "1", net_pl: "200", average_pl: "200", average_r: "2", profit_factor: "no losses", average_adherence: "1", flag: "low sample" },
      not_followed: { trades: 1, win_rate: "0", net_pl: "-100", average_pl: "-100", average_r: "-1", profit_factor: "–", average_adherence: "0.3", flag: "low sample" },
    },
    adherence_bands: {
      "100_PERCENT": { trades: 1, win_rate: "1", net_pl: "200", average_pl: "200", average_r: "2", profit_factor: "no losses", average_adherence: "1", flag: "low sample" },
      "75_TO_99": { trades: 0, win_rate: null, net_pl: null, average_pl: null, average_r: null, profit_factor: null, average_adherence: null },
      "50_TO_74": { trades: 0, win_rate: null, net_pl: null, average_pl: null, average_r: null, profit_factor: null, average_adherence: null },
      "BELOW_50": { trades: 1, win_rate: "0", net_pl: "-100", average_pl: "-100", average_r: "-1", profit_factor: "–", average_adherence: "0.3" },
    },
    mistake_tag_performance: {
      "None": { trades: 1, win_rate: "1", net_pl: "200", average_pl: "200", average_r: "2", profit_factor: "no losses", average_adherence: "1" },
      "FOMO/chased": { trades: 1, win_rate: "0", net_pl: "-100", average_pl: "-100", average_r: "-1", profit_factor: "–", average_adherence: "0.3", flag: "low sample" },
    },
  },
  equity_curve: [
    { trade_index: 1, equity: "10200", drawdown_pct: "0" },
    { trade_index: 2, equity: "10100", drawdown_pct: "-0.009803921568627450980392156863" },
  ],
  monthly_r_calendar: [
    {
      month: "2026-11",
      days: [
        { date: "2026-11-24", net_r: "2", trade_count: 1 },
        { date: "2026-11-25", net_r: "-1", trade_count: 1 },
      ],
      weeks: [{ week_index: 3, net_r: "1", trade_count: 2 }],
    },
    {
      month: "2026-12",
      days: [{ date: "2026-12-01", net_r: "2", trade_count: 1 }],
      weeks: [{ week_index: 0, net_r: "2", trade_count: 1 }],
    },
  ],
  date_range_comparisons: {
    playbooks: [{ playbook_id: "PB01", name: "Reversal Setup", is_archived: false, trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", t_stat: "0.7", verdict: "Too early (2/30)" }],
    phases: [{ phase: "BACKTEST", trades: 1, win_rate: "1", net_pl: "200", average_pl: "200", average_r: "2", profit_factor: "no losses", average_adherence: "1", flag: "low sample" }, { phase: "FORWARD_TEST", trades: 1, win_rate: "0", net_pl: "-100", average_pl: "-100", average_r: "-1", profit_factor: "–", average_adherence: "0.3", flag: "low sample" }],
    statuses: [{ status: "TAKEN", trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" }, { status: "MISSED", trades: 0, win_rate: null, net_pl: null, average_pl: null, average_r: null, profit_factor: null, average_adherence: null, flag: null }],
  },
  per_entity_breakdowns: {
    instruments: [
      { symbol: "EURUSD", symbol_key: "EURUSD", trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" },
      { symbol: "GBPUSD", symbol_key: "GBPUSD", trades: 1, win_rate: "0", net_pl: "-50", average_pl: "-50", average_r: "-0.5", profit_factor: "0", average_adherence: "0.5", flag: "low sample" },
    ],
    directions: [{ direction: "LONG", trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" }, { direction: "SHORT", trades: 0, win_rate: null, net_pl: null, average_pl: null, average_r: null, profit_factor: null, average_adherence: null, flag: null }],
    concepts: [{ concept_id: "C01", name: "Structure bias", role: "REQUIRED", is_archived: false, present: { trades: 1, win_rate: "1", average_r: "2" }, not_present: { trades: 1, win_rate: "0", average_r: "-1" }, average_r_difference: "3", flag: "low sample" }],
    sessions: [{ session: "Asia", session_id: "asia", start_hour: 0, trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" }],
    weekdays: [{ weekday: "Monday", weekday_number: 1, trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" }],
    entry_hours: [
      { hour: 9, trades: 2, win_rate: "0.5", net_pl: "100", average_pl: "50", average_r: "0.5", profit_factor: "2", average_adherence: "0.8", flag: "low sample" },
      { hour: 10, trades: 0, win_rate: null, net_pl: null, average_pl: null, average_r: null, profit_factor: null, average_adherence: null, flag: null },
      { hour: 11, trades: 1, win_rate: "0", net_pl: "-25", average_pl: "-25", average_r: "-0.25", profit_factor: "0", average_adherence: "0.5", flag: "low sample" },
    ],
  },
};

function response(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}

function mockApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/playbooks") {
      return response([
        { id: "PB01", name: "Reversal Setup", is_archived: false },
        { id: "PB02", name: "Archived setup", is_archived: true },
      ]);
    }
    if (url === "/api/settings") {
      return response({ profile: { max_trades_day: 5, max_trades_week: 20, min_trades_playbook: 30 }, sessions: [], mistake_tags: ["None", "FOMO/chased"], instruments: [] });
    }
    if (url.startsWith("/api/dashboard/aggregates")) {
      return response({
        filters: {
          playbook_id: null, from_date: null, to_date: null, phase: null, status: null,
        },
        eligible_trade_count: 2,
        logged_trade_count: 4,
        metrics,
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function DashboardHarness({ onSelectTrade }: { onSelectTrade?: (id: string) => void }) {
  const [filters, setFilters] = useState(EMPTY_DASHBOARD_FILTERS);
  return <DashboardPage filters={filters} onFiltersChange={setFilters} onSelectTrade={onSelectTrade} />;
}

describe("Dashboard", () => {
  beforeEach(() => { mockApi(); });
  afterEach(() => vi.unstubAllGlobals());

  it("renders the Edge Ledger Dashboard hierarchy from production aggregate fields", async () => {
    render(<DashboardHarness />);
    expect(await screen.findByRole("heading", { name: "Too early to judge" })).toBeTruthy();
    const kpis = screen.getByRole("region", { name: "Dashboard key performance indicators" });
    expect(within(kpis).getByText("Net P/L")).toBeTruthy();
    expect(within(kpis).getByText("Trade win %")).toBeTruthy();
    expect(within(kpis).getByText("Profit factor")).toBeTruthy();
    expect(within(kpis).getByText("Day win %")).toBeTruthy();
    expect(within(kpis).getByText("Average win / loss")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Performance analytics" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Dashboard charts" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Performance charts" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Trade expectancy" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Cumulative R" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Net daily R" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Recent trades" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Playbook analysis" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Target test" })).toBeTruthy();
    expect(screen.queryByText("Additional workbook analysis and comparison detail")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Detailed performance statistics" })).toBeNull();
    expect(screen.getByText(/2 COUNTED OF 4 LOGGED TRADES/)).toBeTruthy();
  });

  it("shows only active alert chips and the concept comparison", async () => {
    render(<DashboardHarness />);
    expect(await screen.findByRole("region", { name: "Dashboard key performance indicators" })).toBeTruthy();
    const alerts = screen.getByLabelText("Active alerts");
    expect(alerts.textContent).toContain("Losing streak");
    expect(alerts.textContent).toContain("day(s) over daily trade limit");
    expect(alerts.textContent).toContain("veto ticked");
    expect(alerts.textContent).not.toContain("mistake tag");
    expect(screen.getByText("1 trade(s) with a mistake tag")).toBeTruthy();
    expect(screen.getByText(/Descriptive association, not causal evidence/)).toBeTruthy();
  });

  it("renders the API-backed monthly R calendar and navigates months", async () => {
    render(<DashboardHarness />);
    const calendar = await screen.findByRole("region", { name: "Monthly R calendar" });
    expect(calendar).toBeTruthy();
    expect(screen.getByText("December 2026")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByLabelText("2026-11-24: +2.00R, 1 trade")).toBeTruthy();
    expect(screen.getByLabelText("2026-11-25: −1.00R, 1 trade")).toBeTruthy();
    const calendarGrid = calendar.querySelector(".dashboard-r-calendar-grid");
    expect(calendarGrid).toBeTruthy();
    expect(calendarGrid?.children.length).toBeGreaterThan(1);
    for (const row of Array.from(calendarGrid?.children ?? [])) {
      expect(row.childElementCount).toBe(8);
    }
  });

  it("includes selected filters in the aggregate API request", async () => {
    const fetchMock = vi.mocked(fetch);
    render(<DashboardHarness />);
    await screen.findByRole("option", { name: "Archived setup (Archived)" });
    fireEvent.change(screen.getByLabelText("Playbook"), { target: { value: "PB02" } });
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-27" } });
    fireEvent.change(screen.getByLabelText("Phase"), { target: { value: "BACKTEST" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "MISSED" } });
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain("/api/dashboard/aggregates?playbook_id=PB02&from_date=2026-11-01&to_date=2026-11-27&phase=BACKTEST&status=MISSED");
    });
  });

  it("opens a selected recent trade through the Journal selection callback", async () => {
    const onSelectTrade = vi.fn();
    render(<DashboardHarness onSelectTrade={onSelectTrade} />);
    const button = await screen.findByRole("button", { name: "2026-11-25" });
    fireEvent.click(button);
    expect(onSelectTrade).toHaveBeenCalledWith("trade-2");
  });


  it("uses stacked outcome bars and a profit-factor scale instead of gauges or rings", async () => {
    const { container } = render(<DashboardHarness />);
    expect(await screen.findByRole("region", { name: "Dashboard key performance indicators" })).toBeTruthy();
    expect(container.querySelector(".edge-gauge")).toBeNull();
    expect(container.querySelector(".edge-ring")).toBeNull();
    expect(container.querySelectorAll(".edge-stack-bar")).toHaveLength(2);
    expect(screen.getByRole("img", { name: /Profit factor scale from zero to three/ })).toBeTruthy();
    expect(screen.getByText("Low confidence (n=2)")).toBeTruthy();
  });

  it("keeps zero-trade breakdown rows collapsed until requested", async () => {
    render(<DashboardHarness />);
    await screen.findByRole("region", { name: "Dashboard key performance indicators" });
    fireEvent.click(screen.getByRole("tab", { name: "Status" }));
    const breakdownCard = screen.getByRole("heading", { name: "Breakdown" }).closest("article");
    expect(breakdownCard).not.toBeNull();
    const reveal = within(breakdownCard as HTMLElement).getByRole("button", { name: "Show 1 unused" });
    expect(screen.queryByText("MISSED")).toBeNull();
    fireEvent.click(reveal);
    expect(screen.getByText("MISSED")).toBeTruthy();
    expect(reveal.getAttribute("aria-expanded")).toBe("true");
  });

  it("applies quick date ranges through the existing aggregate filter request", async () => {
    const fetchMock = vi.mocked(fetch);
    render(<DashboardHarness />);
    await screen.findByRole("option", { name: "Archived setup (Archived)" });
    const today = new Date();
    const end = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 6);
    const start = startDate.getFullYear() + "-" + String(startDate.getMonth() + 1).padStart(2, "0") + "-" + String(startDate.getDate()).padStart(2, "0");
    fireEvent.click(screen.getByRole("button", { name: "7D" }));
    expect(screen.getByRole("button", { name: "7D" }).getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain("/api/dashboard/aggregates?from_date=" + start + "&to_date=" + end);
    });
  });


  it("sorts recent trades by a selected column without changing trade selection", async () => {
    render(<DashboardHarness />);
    await screen.findByRole("region", { name: "Dashboard key performance indicators" });
    const table = document.querySelector(".edge-recent-table");
    expect(table).toBeTruthy();
    expect(within(table as HTMLElement).getAllByRole("row")[1]?.textContent).toContain("2026-11-25");
    fireEvent.click(screen.getByRole("button", { name: "Sort by Net R" }));
    fireEvent.click(screen.getByRole("button", { name: "Sort by Net R" }));
    expect(within(table as HTMLElement).getAllByRole("row")[1]?.textContent).toContain("2026-11-24");
    expect(screen.getByRole("button", { name: "Sort by Net R" }).textContent).toContain("▼");
  });


  it("renders cumulative and daily SVG charts with axes, annotations, and focusable data points", async () => {
    render(<DashboardHarness />);
    await screen.findByRole("region", { name: "Dashboard key performance indicators" });
    const cumulative = screen.getByRole("img", { name: /Cumulative R starts/ });
    expect(cumulative.querySelectorAll(".edge-gridline")).toHaveLength(4);
    expect(cumulative.querySelector(".edge-zero")).toBeTruthy();
    expect(cumulative.querySelectorAll('circle[tabindex="0"]')).toHaveLength(2);
    expect(cumulative.textContent).toContain("Peak +2.00R");
    expect(cumulative.textContent).toContain("Max drawdown −1.00R");
    const daily = screen.getByRole("img", { name: /Net daily R for 2 trading days/ });
    expect(daily.querySelector(".edge-zero")).toBeTruthy();
    expect(daily.querySelectorAll('rect[tabindex="0"]')).toHaveLength(2);
    expect(daily.querySelectorAll("title")).toHaveLength(2);
  });

  it("shows a retry action when the aggregate API fails", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/playbooks") return response([]);
      if (String(input) === "/api/settings") return response({ profile: { max_trades_day: 5, max_trades_week: 20, min_trades_playbook: 30 } });
      return response({ detail: "Database is unavailable." }, 503);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DashboardHarness />);
    expect(await screen.findByText("Database is unavailable.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
  });
});
