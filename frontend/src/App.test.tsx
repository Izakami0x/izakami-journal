import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

describe("application shell", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders the approved primary navigation and Dashboard workspace", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      return {
        ok: true,
        status: 200,
        json: async () => url === "/api/playbooks"
          ? []
          : url === "/api/settings"
            ? { profile: { pnl_mode: "R_ONLY" } }
            : {
                filters: { playbook_id: null, from_date: null, to_date: null, phase: null, status: null },
                eligible_trade_count: 0,
                metrics: {
                  trade_count: 0, wins: 0, losses: 0, breakeven: 0, win_rate: null,
                  gross_profit: null, gross_loss: null, profit_factor: "–", net_pl: null,
                  average_net_pl: null, average_win_pl: null, average_loss_pl: null,
                  payoff_ratio: "–", expectancy_pl: null, largest_win: null, largest_loss: null,
                  loss_rate: null, average_r: null, standard_deviation_r: null, t_stat: "0",
                  sample_vs_minimum: "0 / 30", sample_size_ok: false, return_on_starting_balance: null,
                },
              },
      } as Response;
    }));
    render(<App />);
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeTruthy();
    for (const label of ["Dashboard", "Journal", "Reports", "Playbooks", "Settings"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeTruthy();
    }
    expect(await screen.findByRole("heading", { name: "Performance" })).toBeTruthy();
  });

  it("changes the active area and moves focus to its heading", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => ({
      ok: true, status: 200,
      json: async () => String(input) === "/api/trades"
        ? []
        : String(input) === "/api/trade-options"
          ? { concepts: [], playbooks: [] }
          : { mistake_tags: ["None"] },
    }) as Response));
    render(<App />);
    const journalNavigation = screen.getByRole("button", { name: /Journal/ });
    fireEvent.click(journalNavigation);
    const pageHeading = screen.getByRole("heading", { name: "Journal" });
    expect(pageHeading).toBeTruthy();
    expect(journalNavigation.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(pageHeading);
    expect(screen.getByRole("heading", { name: "Trade records" })).toBeTruthy();
    expect(await screen.findByText("No trades recorded yet.")).toBeTruthy();
  });

  it("renders the Trade journal when Journal navigation is selected", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: RequestInfo | URL) => ({
      ok: true, status: 200,
      json: async () => String(input) === "/api/trades"
        ? []
        : String(input) === "/api/trade-options"
          ? { concepts: [], playbooks: [] }
          : { mistake_tags: ["None"] },
    }) as Response));
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Journal/ }));
    expect(screen.getByRole("heading", { name: "Journal" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Trade records" })).toBeTruthy();
  });

  it("exposes an accessible theme toggle", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeTruthy();
  });
});
