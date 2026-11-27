import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import DashboardPage from "./DashboardPage";

function aggregate(overrides: Record<string, unknown> = {}) {
  return {
    filters: { playbook_id: null, from_date: null, to_date: null, phase: null, status: null },
    eligible_trade_count: 2,
    metrics: {
      trade_count: 2, wins: 1, losses: 1, breakeven: 0, win_rate: "0.5",
      gross_profit: "1200", gross_loss: "400", profit_factor: "3",
      net_pl: "800", average_net_pl: "400", average_win_pl: "1200",
      average_loss_pl: "400", payoff_ratio: "3", expectancy_pl: "400",
      largest_win: "1200", largest_loss: "-400", loss_rate: "0.5",
      average_r: "0.75", standard_deviation_r: "1.0606601717798212",
      t_stat: "1", sample_vs_minimum: "2 / 30", sample_size_ok: false,
      return_on_starting_balance: "0.08",
      ...overrides,
    },
  };
}

function installFetch(
  aggregateResponse: unknown = aggregate(),
  aggregateStatus = 200,
) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url === "/api/playbooks") {
      return { ok: true, status: 200, json: async () => [
        { id: "pb-one", name: "Reversal", is_archived: false },
      ] } as Response;
    }
    if (url === "/api/settings") {
      return { ok: true, status: 200, json: async () => ({
        profile: { pnl_mode: "R_ONLY" },
      }) } as Response;
    }
    return {
      ok: aggregateStatus >= 200 && aggregateStatus < 300,
      status: aggregateStatus,
      json: async () => aggregateStatus >= 400
        ? { detail: "Dashboard request failed." }
        : aggregateResponse,
    } as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Dashboard performance foundation", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("loads the performance metrics and formats decimal strings for display", async () => {
    installFetch();
    render(<DashboardPage />);

    expect(await screen.findByText("800.00")).toBeTruthy();
    expect(screen.getAllByText("50.0%").length).toBeGreaterThan(0);
    expect(screen.getAllByText("3.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2 / 30").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1,200.00").length).toBeGreaterThan(0);
    expect(screen.getByText("−400.00")).toBeTruthy();
    expect(screen.getByText("8.0%")).toBeTruthy();
  });

  it("sends the selected workbook filters to the aggregate endpoint", async () => {
    const fetchMock = installFetch();
    render(<DashboardPage />);

    await screen.findByText("800.00");
    fireEvent.change(screen.getByLabelText("Playbook"), { target: { value: "pb-one" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-01-31" } });
    fireEvent.change(screen.getByLabelText("Phase"), { target: { value: "BACKTEST" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "TAKEN" } });

    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(urls.some((url) =>
        url.startsWith("/api/dashboard/aggregates?") &&
        url.includes("playbook_id=pb-one") &&
        url.includes("from_date=2026-01-01") &&
        url.includes("to_date=2026-01-31") &&
        url.includes("phase=BACKTEST") &&
        url.includes("status=TAKEN"),
      )).toBe(true);
    });
  });

  it("resets all five filters and reloads the unfiltered population", async () => {
    const fetchMock = installFetch();
    render(<DashboardPage />);
    await screen.findByText("800.00");

    fireEvent.change(screen.getByLabelText("Playbook"), { target: { value: "pb-one" } });
    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-01-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-01-31" } });
    fireEvent.change(screen.getByLabelText("Phase"), { target: { value: "BACKTEST" } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "TAKEN" } });

    await waitFor(() => {
      expect(fetchMock.mock.calls.some(([url]) =>
        String(url).includes("playbook_id=pb-one") &&
        String(url).includes("status=TAKEN"),
      )).toBe(true);
    });

    const unfilteredCallsBeforeReset = fetchMock.mock.calls.filter(
      ([url]) => String(url) === "/api/dashboard/aggregates",
    ).length;
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));

    await waitFor(() => {
      const unfilteredCallsAfterReset = fetchMock.mock.calls.filter(
        ([url]) => String(url) === "/api/dashboard/aggregates",
      ).length;
      expect(unfilteredCallsAfterReset).toBeGreaterThan(unfilteredCallsBeforeReset);
    });
    expect((screen.getByLabelText("Playbook") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("From date") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("To date") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Phase") as HTMLSelectElement).value).toBe("");
    expect((screen.getByLabelText("Status") as HTMLSelectElement).value).toBe("");
  });

  it("rejects a reversed date range without requesting invalid filters", async () => {
    const fetchMock = installFetch();
    render(<DashboardPage />);
    await screen.findByText("800.00");

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-02-01" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-01-01" } });

    expect((await screen.findByRole("alert")).textContent).toContain(
      "The From date must be on or before the To date.",
    );
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([url]) => String(url));
      expect(urls.some((url) =>
        url.includes("from_date=2026-02-01") && url.includes("to_date=2026-01-01"),
      )).toBe(false);
    });
  });

  it("shows an API error without presenting stale metrics", async () => {
    installFetch(undefined, 500);
    render(<DashboardPage />);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Dashboard request failed.",
    );
    expect(screen.queryByText("800.00")).toBeNull();
  });

  it("shows an explicit empty-population state", async () => {
    installFetch({
      ...aggregate({ trade_count: 0, wins: 0, losses: 0, breakeven: 0, sample_vs_minimum: "0 / 30" }),
      eligible_trade_count: 0,
    });
    render(<DashboardPage />);
    expect(await screen.findByText("No eligible Trades in this filter selection.")).toBeTruthy();
  });
});
