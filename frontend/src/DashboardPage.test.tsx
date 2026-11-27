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
