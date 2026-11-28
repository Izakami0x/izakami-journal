import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./DashboardPage";

const metrics = {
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
      return response({ profile: { max_trades_day: 5, max_trades_week: 20 }, sessions: [], mistake_tags: ["None", "FOMO/chased"], instruments: [] });
    }
    if (url.startsWith("/api/dashboard/aggregates")) {
      return response({
        filters: {
          playbook_id: null, from_date: null, to_date: null, phase: null, status: null,
        },
        eligible_trade_count: 2,
        metrics,
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Dashboard", () => {
  beforeEach(() => { mockApi(); });
  afterEach(() => vi.unstubAllGlobals());

  it("loads the aggregate API and renders workbook Performance metrics", async () => {
    render(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "Performance overview" })).toBeTruthy();
    expect(screen.getByText("Net profit / loss")).toBeTruthy();
    expect(screen.getByText("Expectancy / trade")).toBeTruthy();
    expect(screen.getByText("W 1 · L 1 · BE 0")).toBeTruthy();
    expect(screen.getByText("Below minimum sample · 2 / 30")).toBeTruthy();
  });

  it("renders Performance as an initially expanded collapsible group", async () => {
    render(<DashboardPage />);
    const heading = await screen.findByRole("heading", { name: "Performance overview" });
    const disclosure = heading.closest("details");
    const summary = heading.closest("summary");

    expect(disclosure).toBeTruthy();
    expect(summary).toBeTruthy();
    expect((disclosure as HTMLDetailsElement).open).toBe(true);
    expect(screen.getByText("Net profit / loss")).toBeTruthy();

    fireEvent.click(summary as HTMLElement);
    expect((disclosure as HTMLDetailsElement).open).toBe(false);
    // Native <details> hides its closed content visually; it does not remove it from the DOM.
    expect(screen.getByText("Net profit / loss")).toBeTruthy();

    fireEvent.click(summary as HTMLElement);
    expect((disclosure as HTMLDetailsElement).open).toBe(true);
    expect(screen.getByText("Net profit / loss")).toBeTruthy();
  });

  it("renders the API-backed monthly R calendar and navigates between months", async () => {
    render(<DashboardPage />);
    const calendar = await screen.findByRole("region", { name: "Monthly R calendar" });
    expect(calendar).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "R per month" })).toBeNull();
    expect(screen.queryByText("MONTHLY PERFORMANCE")).toBeNull();
    expect(screen.queryByText("Daily net R and trade count, with weekly totals. Uses the current Dashboard filters.")).toBeNull();
    const navigation = calendar.querySelector(".dashboard-r-calendar-navigation");
    const arrows = navigation?.querySelector(".dashboard-r-calendar-arrows");
    const monthLabel = screen.getByText("December 2026");
    expect(arrows).not.toBeNull();
    expect(arrows?.querySelector('[aria-label="Previous month"]')).not.toBeNull();
    expect(arrows?.querySelector('[aria-label="Next month"]')).not.toBeNull();
    expect(monthLabel.compareDocumentPosition(arrows as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(monthLabel.parentElement).toBe(navigation);
    expect(screen.getByLabelText("2026-12-01: +2.00R, 1 trade")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("November 2026")).toBeTruthy();
    expect(screen.getByLabelText("2026-11-24: +2.00R, 1 trade")).toBeTruthy();
    expect(screen.getByLabelText("2026-11-25: −1.00R, 1 trade")).toBeTruthy();
    expect(screen.getByLabelText("Week 4: +1.00R, 2 trades")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("December 2026")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("January 2027")).toBeTruthy();
    expect(screen.getByText("No eligible trades in this month for the current filters.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "MISSED" } });
    expect(await screen.findByText("December 2026")).toBeTruthy();
  });

  it("renders Risk & Reward metrics and the API-provided target ladder", async () => {
    render(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "Risk & reward" })).toBeTruthy();
    expect(screen.getByText("Maximum drawdown")).toBeTruthy();
    expect(screen.getByText("Realized reward / risk")).toBeTruthy();
    expect(screen.getByText("Losers with MFE ≥1R")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Target reach tests" })).toBeTruthy();
    expect(screen.getByText("1.00R")).toBeTruthy();
    expect(screen.getByText("1.50R")).toBeTruthy();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText("—R")).toBeNull();
    expect(screen.getByText(/Optimistic upper-bound estimate only/)).toBeTruthy();
  });

  it("renders Execution & Discipline KPIs, configured alerts, and dynamic performance tables", async () => {
    render(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "Execution & discipline" })).toBeTruthy();
    expect(screen.getByText("Average rule adherence")).toBeTruthy();
    expect(screen.getByText("65.0%")).toBeTruthy();
    expect(screen.getByText("3 losses")).toBeTruthy();
    expect(screen.getByText("Execution alerts")).toBeTruthy();
    expect(screen.getByText(/1 day exceeded the configured daily trade limit of 5 trades/)).toBeTruthy();
    expect(screen.getByText(/Current losing streak: 3 trades \(alert threshold: 3\)/)).toBeTruthy();
    expect(screen.getByText("Mistake-tag share")).toBeTruthy();
    expect(screen.getByText("Full-evidence share")).toBeTruthy();
    expect(screen.getAllByText("50.0%").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Sample").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("low sample").length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "Plan-followed performance" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Rule-adherence bands" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Mistake-tag performance" })).toBeTruthy();
    expect(screen.getByText("No mistake tag")).toBeTruthy();
    expect(screen.getByText("FOMO/chased")).toBeTruthy();
  });

  it("renders all eight workbook charts from API-provided series", async () => {
    const { container } = render(<DashboardPage />);
    const chartRegion = await screen.findByRole("region", { name: "Dashboard charts" });
    const performanceHeading = screen.getByRole("heading", { name: "Performance overview" });
    const performanceDisclosure = performanceHeading.closest("details");
    const primaryMetrics = container.querySelector(".dashboard-metric-grid");
    const secondaryMetrics = container.querySelector(".dashboard-secondary-metrics");
    const marketHeading = screen.getByRole("heading", { name: "Market behaviour" });
    const marketDisclosure = marketHeading.closest("details");
    expect(performanceDisclosure?.contains(chartRegion)).toBe(true);
    expect(marketDisclosure?.contains(chartRegion)).toBe(false);
    expect(primaryMetrics).toBeTruthy();
    expect(secondaryMetrics).toBeTruthy();
    expect((primaryMetrics as Element).compareDocumentPosition(chartRegion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chartRegion.compareDocumentPosition(secondaryMetrics as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    for (const title of [
      "Equity curve",
      "Drawdown percentage",
      "Net P/L by playbook",
      "Net P/L by instrument",
      "Net P/L by session",
      "Net P/L by weekday",
      "Net P/L by entry hour",
      "Average R by entry hour",
    ]) {
      expect(screen.getByRole("img", { name: title })).toBeTruthy();
    }
    expect(screen.getByText(/Playbook comparison is date-range only/)).toBeTruthy();
    expect(container.querySelector(".dashboard-chart-fill-negative")).toBeTruthy();
    expect(container.querySelector(".dashboard-chart-area")).toBeTruthy();
    expect(container.querySelectorAll(".dashboard-chart-category-row").length).toBeGreaterThanOrEqual(5);
    expect(screen.getByRole("img", { name: "Average R by entry hour" }).getAttribute("aria-label")).toBe("Average R by entry hour");
    const hourLabels = Array.from(container.querySelectorAll(".dashboard-chart-hour-label")).map((label) => label.textContent);
    expect(hourLabels).toEqual(["09", "11", "09", "11"]);
    expect(screen.getByRole("img", { name: "Average R by entry hour" }).querySelector("desc")?.textContent).toContain("10:00: unavailable");
  });

  it("renders date-range comparisons and all workbook Market Behaviour breakdowns", async () => {
    render(<DashboardPage />);
    expect(await screen.findByRole("heading", { name: "Market behaviour" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Playbook comparison · date range only" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Phase comparison · date range only" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Taken vs. Missed · date range only" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Instrument breakdown" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Direction breakdown" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Concept contribution" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Session / killzone breakdown" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Day-of-week breakdown" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Entry-hour breakdown" })).toBeTruthy();
    expect(screen.getByText(/descriptive associations, not causal effects/)).toBeTruthy();
  });

  it("includes selected filters in the aggregate API request and exposes archived Playbooks", async () => {
    const fetchMock = vi.mocked(fetch);
    render(<DashboardPage />);
    const playbook = await screen.findByLabelText("Playbook");
    expect((playbook as HTMLSelectElement).options.length).toBe(3);
    fireEvent.change(playbook, { target: { value: "PB02" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-11-27" } });
    fireEvent.change(screen.getByLabelText("Phase"), { target: { value: "BACKTEST" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "MISSED" } });

    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain(
        "/api/dashboard/aggregates?playbook_id=PB02&from_date=2026-11-01&to_date=2026-11-27&phase=BACKTEST&status=MISSED",
      );
    });
    expect(screen.getByText("Playbook: Archived setup")).toBeTruthy();
  });

  it("blocks reversed dates without requesting an invalid population", async () => {
    const fetchMock = vi.mocked(fetch);
    render(<DashboardPage />);
    await screen.findByRole("heading", { name: "Performance overview" });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-11-27" } });
    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([input]) =>
        String(input) === "/api/dashboard/aggregates?to_date=2026-11-27",
      )).toBe(true);
    });
    const before = fetchMock.mock.calls.filter(([input]) =>
      String(input).startsWith("/api/dashboard/aggregates"),
    ).length;
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-11-28" } });
    expect(screen.getByRole("alert").textContent).toContain("From date must not be later");
    await waitFor(() => {
      const after = fetchMock.mock.calls.filter(([input]) =>
        String(input).startsWith("/api/dashboard/aggregates"),
      ).length;
      expect(after).toBe(before);
    });
  });

  it("resets all active filters", async () => {
    render(<DashboardPage />);
    await screen.findByRole("heading", { name: "Performance overview" });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "MISSED" } });
    expect(screen.getByText("Status: Missed")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "RESET FILTERS" }));
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe("");
    expect(screen.queryByText("Status: Missed")).toBeNull();
  });

  it("renders an explicit empty state when no eligible trades match", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/playbooks") {
        return response([]);
      }
      return response({
        filters: { playbook_id: null, from_date: null, to_date: null, phase: null, status: null },
        eligible_trade_count: 0,
        metrics,
      });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DashboardPage />);
    expect(await screen.findByText("No eligible trades match these filters.")).toBeTruthy();
  });

  it("shows an API error and a retry action", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === "/api/playbooks") return response([]);
      return response({ detail: "Database is unavailable." }, 503);
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<DashboardPage />);
    expect(await screen.findByText("Database is unavailable.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "RETRY" })).toBeTruthy();
  });
});
