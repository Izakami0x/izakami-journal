import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import TradePage from "./TradePage";

const settings = { mistake_tags: ["None", "FOMO/chased", "Revenge trade"] };
const playbookDefinitions = [{ id: "PB01", name: "Reversal setup", thesis: null, written_rules: null, selected_concept_ids: ["C01"], concept_rules: [{ concept_id: "C01", used: true, role: "REQUIRED", required_to_save: false }], is_archived: false }];
const activeOptions = {
  concepts: [{ id: "C01", name: "Liquidity sweep", role: "REQUIRED", is_archived: false }],
  playbooks: [{ id: "PB01", name: "Reversal setup", is_archived: false }],
};
const archivedTrade = {
  id: "trade-1", sequence: 1, trade_date: "2026-11-20", entry_time: "10:30",
  symbol: "EURUSD", direction: "LONG", playbook_id: "PB-OLD",
  playbook: { id: "PB-OLD", name: "Retired setup", is_archived: true },
  phase: "BACKTEST", status: "TAKEN", entry_price: "1.1000", initial_stop: "1.0950",
  exit_price: "1.1100", size: null, fees: "0", mae_price: null, mfe_price: null,
  mistake_tag: null, notes: null, concept_ids: ["C-OLD"],
  concepts: [{ id: "C-OLD", name: "Old market structure", role: "TAG", is_archived: true }],
  evidence_links: {}, draft: { is_incomplete: false, missing_required_fields: [] },
  diagnostics: { exclusions: [], warnings: [], analysis_omissions: [], has_exclusions: false },
};
function jsonResponse(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as Response;
}
function getSelectorField(container: HTMLElement, name: RegExp) {
  const selector = container.querySelector(".trade-editor-selector-bar");
  if (!(selector instanceof HTMLElement)) throw new Error("Trade editor selector bar was not rendered.");
  return within(selector).getByLabelText(name);
}

describe("TradePage", () => {
  const fetchMock = vi.fn<typeof fetch>();
  let defaultFetchImplementation: ReturnType<typeof fetchMock.getMockImplementation>;
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/trades" && method === "GET") return jsonResponse([]);
      if (url === "/api/trade-options" && method === "GET") return jsonResponse(activeOptions);
      if (url === "/api/settings" && method === "GET") return jsonResponse(settings);
      if (url === "/api/playbooks" && method === "GET") return jsonResponse(playbookDefinitions);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 0, net_pl: null, profit_factor: null, win_rate: null, risk_reward: { average_winner_r: null, average_loser_r: null, realized_reward_risk: null } } });
      if (url === "/api/trades" && method === "POST") {
        return jsonResponse({ ...archivedTrade, ...JSON.parse(String(init?.body)), id: "new-trade", sequence: 1 }, 201);
      }
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    defaultFetchImplementation = fetchMock.getMockImplementation();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it("displays calculated Journal values to exactly two decimals without changing API precision", async () => {
    const trade = { ...archivedTrade, calculation: { net_pl: "1022.784810126582278481012658", r_multiple: "5.123456789", outcome: "WIN" } };
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([trade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 1, net_pl: "1022.784810126582278481012658", net_r: "5.123456789", profit_factor: "2.3456789", win_rate: "1", risk_reward: { average_winner_r: "5.123456789", average_loser_r: "-1.23456789", realized_reward_risk: "4.1500001" } } });
      if (url === "/api/concepts") return jsonResponse([]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    expect((await screen.findAllByText("1022.78")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("5.12R").length).toBeGreaterThan(0);
    expect(screen.queryByText("5.123456789R")).toBeNull();
    expect(screen.getByText("2.35")).toBeTruthy();
    expect(screen.queryByText("1022.784810126582278481012658")).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("tab", { name: "Stats" }));
    expect(screen.getAllByText("1022.78").length).toBeGreaterThan(0);
  });

  it("shows the consolidated Journal header and full-width records before a record is opened", async () => {
    render(<TradePage />);
    expect(await screen.findByText("No trades yet")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Trade records" })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens an existing Trade in a right-side detail drawer over the Journal", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input).startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 1, net_pl: "100", profit_factor: "2", win_rate: "1", risk_reward: { average_winner_r: "2", average_loser_r: "-1", realized_reward_risk: "2" } } });
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    expect(await screen.findByRole("dialog", { name: "EURUSD" })).toBeTruthy();
    expect(document.querySelector(".trade-drawer-overlay")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Trade records" })).toBeTruthy();
  });

  it("permanently deletes a Trade only after confirmation and refreshes the Journal", async () => {
    let deleted = false;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/trades" && method === "GET") return jsonResponse(deleted ? [] : [archivedTrade]);
      if (url === "/api/trades/trade-1" && method === "DELETE") {
        deleted = true;
        return jsonResponse({ deleted: true, id: "trade-1" });
      }
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: deleted ? 0 : 1 } });
      if (url === "/api/concepts") return jsonResponse([]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete trade" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith("/api/trades/trade-1", expect.objectContaining({ method: "DELETE" })));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("This cannot be undone."));
    expect(await screen.findByText("Trade #1 deleted.")).toHaveAttribute("role", "status");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByText("No trades yet")).toBeTruthy();
  });

  it("does not delete a Trade when the confirmation is cancelled", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([archivedTrade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse([]);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: {} });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete trade" }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(fetchMock).not.toHaveBeenCalledWith("/api/trades/trade-1", expect.objectContaining({ method: "DELETE" }));
    expect(screen.getByRole("dialog", { name: "EURUSD" })).toBeTruthy();
  });

  it("moves focus into the Trade drawer and restores focus when it closes", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([archivedTrade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse([]);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: {} });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    const rowAction = await screen.findByRole("button", { name: "View Trade #1" });
    const originatingRow = rowAction.closest("tr");
    expect(originatingRow).not.toBeNull();
    fireEvent.click(rowAction);
    const close = screen.getByRole("button", { name: "Close trade details" });
    await waitFor(() => expect(close).toHaveFocus());
    fireEvent.click(close);
    await waitFor(() => expect(originatingRow).toHaveFocus());
  });

  it("opens NEW TRADE in a centered editor with Whole page and By timeframe evidence modes", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    expect(await screen.findByRole("dialog", { name: "Add trade" })).toBeTruthy();
    expect(document.querySelector(".trade-editor-overlay-new")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Whole page" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "By timeframe" }));
    expect(screen.getByRole("tablist", { name: "Evidence sections" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "M15" }));
    expect(screen.getByLabelText("M15 URL")).toBeTruthy();
  });

  it("matches the Edge Ledger New Trade editor structure and selector order", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);

    expect(await screen.findByRole("dialog", { name: "Add trade" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Add trade" })).toBeTruthy();
    const selector = document.querySelector(".trade-editor-selector-bar");
    expect(selector).toBeTruthy();
    expect(selector?.textContent).toContain("Symbol");
    expect(selector?.textContent).toContain("Direction");
    expect(selector?.textContent).toContain("Date");
    expect(selector?.textContent).toContain("Time");
    expect(selector?.textContent).toContain("Playbook");
    expect(selector?.textContent).toContain("Phase");
    expect(selector?.textContent).toContain("Status");
    expect(document.querySelector(".trade-editor-sidebar > .trade-editor-prices")).toBeTruthy();
    expect(document.querySelector(".trade-editor-sidebar > .trade-playbook-checklist")).toBeTruthy();
    expect(document.querySelector(".trade-editor-sidebar > .trade-editor-advanced")).toBeTruthy();
    expect(document.querySelector(".trade-editor-evidence-column > .trade-editor-evidence")).toBeTruthy();
    expect(document.querySelector(".trade-editor-topbar")).toBeTruthy();
    expect(screen.getByText("Result:")).toBeTruthy();
    expect(screen.getByText("pending")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Playbook checklist" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Direction" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save trade" })).toBeTruthy();

    fireEvent.change(within(selector as HTMLElement).getByLabelText(/^Playbook/), { target: { value: "PB01" } });
    expect(screen.getByText("Liquidity sweep")).toBeTruthy();
    expect(document.querySelector(".trade-playbook-role-group")).toBeTruthy();
  });

  it("keeps advanced price fields collapsed by default and removes internal Concept IDs from checklist text", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    const dialog = await screen.findByRole("dialog", { name: "Add trade" });
    const advanced = dialog.querySelector(".trade-editor-advanced") as HTMLDetailsElement;
    expect(advanced).toBeTruthy();
    expect(advanced.open).toBe(false);
    const maeField = within(dialog).getByLabelText("MAE price");
    expect(maeField.closest("details")).toBe(advanced);
    expect(advanced.open).toBe(false);
    fireEvent.change(getSelectorField(dialog, /^Playbook/), { target: { value: "PB01" } });
    expect(within(dialog).getByText("Liquidity sweep")).toBeTruthy();
    expect(within(dialog).queryByText("C01", { exact: true })).toBeNull();
    expect(within(dialog).queryByText(/· checkbox/i)).toBeNull();
  });

  it("updates the required checklist progress when a Concept checkbox is toggled", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    const dialog = await screen.findByRole("dialog", { name: "Add trade" });
    fireEvent.change(getSelectorField(dialog, /^Playbook/), { target: { value: "PB01" } });
    expect(within(dialog).getByText("Required 0/1")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("checkbox"));
    expect(within(dialog).getByText("Required 1/1 ✓")).toBeTruthy();
  });

  it("groups notes and timeframe evidence before side-by-side Entry and Exit links", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    const evidence = screen.getByRole("region", { name: "Evidence and notes" });
    expect(within(evidence).getByText("Summary")).toBeTruthy();
    expect(within(evidence).getByText("Weekly / Daily")).toBeTruthy();
    expect(within(evidence).getByText("4H / 1H")).toBeTruthy();
    expect(within(evidence).getByText("M15")).toBeTruthy();
    expect(within(evidence).getByText("Entry")).toBeTruthy();
    expect(within(evidence).getByText("Exit")).toBeTruthy();
    expect(evidence.querySelector(".trade-evidence-entry-exit")?.textContent).toContain("Entry");
  });

  it("requests workbook KPIs using the active shared Dashboard filters", async () => {
    render(<TradePage filters={{ playbook_id: "PB01", from_date: "2026-11-01", to_date: "2026-11-28", phase: "BACKTEST", status: "TAKEN" }} onFiltersChange={vi.fn()} />);
    await screen.findByText("No trades yet");
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain("/api/dashboard/aggregates?playbook_id=PB01&from_date=2026-11-01&to_date=2026-11-28&phase=BACKTEST&status=TAKEN");
    });
    expect(screen.getByRole("region", { name: "Journal key performance indicators" })).toBeTruthy();
  });

  it("shows the persisted Playbook rule checklist grouped by role", async () => {
    const trade = {
      ...archivedTrade,
      playbook_id: "PB01",
      playbook: { id: "PB01", name: "Reversal setup", is_archived: false },
      concept_ids: ["C01"],
      concepts: [{ id: "C01", name: "Liquidity sweep", role: "REQUIRED", is_archived: false }],
      adherence: { rules_required: 1, rules_met: 1, rule_adherence: "1", veto_count: 0, extra_concept_count: 0, plan_followed: true },
    };
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([trade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse(activeOptions.concepts);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: {} });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(screen.getByRole("tab", { name: "Playbook" }));
    expect(screen.getByRole("region", { name: "Playbook checklist" })).toBeTruthy();
    expect(screen.getByText("Required")).toBeTruthy();
    expect(screen.getByText("Liquidity sweep")).toBeTruthy();
    expect(screen.getByText("✓")).toBeTruthy();
  });

  it("loads the journal from the Trade API and shows an empty state", async () => {
    render(<TradePage />);
    expect(await screen.findByText("No trades yet")).toBeTruthy();
    const requestedUrls = fetchMock.mock.calls.map(([input]) => String(input));
    expect(requestedUrls).toEqual(expect.arrayContaining(["/api/trades", "/api/trade-options"]));
  });

  it("creates and persists an incomplete Trade draft without fabricating required fields", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    fireEvent.change(screen.getByLabelText(/^Symbol/), { target: { value: "EURUSD" } });
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));

    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([url, init]) => String(url) === "/api/trades" && init?.method === "POST");
      expect(call).toBeTruthy();
      const body = JSON.parse(String(call?.[1]?.body));
      expect(body.symbol).toBe("EURUSD");
      expect(body.trade_date).toBeNull();
      expect(body.direction).toBeNull();
      expect(body.playbook_id).toBeNull();
      expect(body.status).toBe("TAKEN");
      expect(body.fees).toBe("0");
    });
  });

  it("shows archived historical Playbook and Concept indicators and retains their IDs on edit", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/trades" && method === "GET") return jsonResponse([archivedTrade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/trades/trade-1" && method === "PATCH") {
        return jsonResponse(archivedTrade);
      }
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    const record = await screen.findByRole("button", { name: "View Trade #1" });
    expect(record).toBeTruthy();
    fireEvent.click(record);
    fireEvent.click(await screen.findByRole("button", { name: "Edit trade" }));
    expect(await screen.findByRole("option", { name: /archived historical reference/ })).toBeTruthy();
    fireEvent.click(screen.getByText("Concepts outside this Playbook"));
    const archivedConcept = screen.getByRole("checkbox", { name: /Old market structure/ });
    expect(archivedConcept).toBeChecked();
    expect(archivedConcept).not.toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([url, init]) => String(url) === "/api/trades/trade-1" && init?.method === "PATCH");
      expect(call).toBeTruthy();
      const body = JSON.parse(String(call?.[1]?.body));
      expect(body.playbook_id).toBe("PB-OLD");
      expect(body.concept_ids).toEqual(["C-OLD"]);
    });
  });

  it("moves focus into the editor and restores it to the originating action on cancel", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    const edit = await screen.findByRole("button", { name: "View Trade #1" });
    fireEvent.click(edit);
    const drawerEdit = await screen.findByRole("button", { name: "Edit trade" });
    fireEvent.click(drawerEdit);
    await waitFor(() => expect(screen.getByLabelText(/^Symbol/)).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "Close trade editor" }));
    await waitFor(() => expect(drawerEdit).toHaveFocus());
  });


  it("restores focus to the numeric-edit action when its editor is cancelled", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input).startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: {} });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("tab", { name: "Stats" }));
    const numericEdit = await screen.findByRole("button", { name: "Edit numeric fields" });
    fireEvent.click(numericEdit);
    await waitFor(() => expect(screen.getByLabelText(/^Symbol/)).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "Close trade editor" }));
    await waitFor(() => expect(numericEdit).toHaveFocus());
  });

  it("renders exclusions, warnings, and analysis omissions as distinct diagnostics", async () => {
    const diagnosticTrade = {
      ...archivedTrade,
      diagnostics: {
        exclusions: [{
          code: "initial_stop_wrong_side", field: "initial_stop",
          message: "For a Long Trade, the initial stop must be below Entry.",
          severity: "exclusion" as const, scope: "all_statistics",
        }],
        warnings: [{
          code: "missing_phase", field: "phase",
          message: "Phase is not set. This is a warning and does not exclude the Trade.",
          severity: "warning" as const, scope: "none",
        }],
        analysis_omissions: [{
          code: "missing_entry_time", field: "entry_time",
          message: "Entry time is missing; this Trade is omitted from time-of-day analysis only.",
          severity: "analysis_omission" as const, scope: "time_of_day",
        }],
        has_exclusions: true,
      },
    };
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/trades") return jsonResponse([diagnosticTrade]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    const record = await screen.findByRole("button", { name: "View Trade #1" });
    expect(record.closest("tr")?.textContent).toContain("1");
    fireEvent.click(record);
    fireEvent.click(await screen.findByRole("tab", { name: "Stats" }));
    expect(await screen.findByText("EXCLUDED FROM ALL STATISTICS")).toBeTruthy();
    expect(screen.getByText("WARNINGS — RECORD STILL COUNTED")).toBeTruthy();
    expect(screen.getByText("Omitted from specific analysis")).toBeTruthy();
    expect(screen.getAllByText("For a Long Trade, the initial stop must be below Entry.")).toHaveLength(2);
  });

  it("shows backend validation feedback and keeps the editor open", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades" && init?.method === "POST") {
        return jsonResponse({ detail: "Invalid trade date." }, 422);
      }
      if (String(input) === "/api/trades") return jsonResponse([]);
      if (String(input) === "/api/trade-options") return jsonResponse(activeOptions);
      if (String(input) === "/api/settings") return jsonResponse(settings);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (String(input) === "/api/concepts") return jsonResponse([]);
      if (String(input) === "/api/playbooks") return jsonResponse(playbookDefinitions);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/), { target: { value: "2026-11-27" } });
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid trade date.");
    expect(screen.getByRole("heading", { name: "Add trade" })).toBeTruthy();
  });
  it("renders Number, Text, and legacy Dropdown Concept inputs and submits typed values", async () => {
    const typedOptions = {
      concepts: [
        { id: "C01", name: "Risk score", role: "TAG", is_archived: false, input_type: "NUMBER", required_to_save: false, options: [] },
        { id: "C02", name: "Session", role: "TAG", is_archived: false, input_type: "DROPDOWN", required_to_save: false, options: ["London", "New York"] },
        { id: "C03", name: "Market condition", role: "TAG", is_archived: false, input_type: "TEXT", required_to_save: false, options: [] },
      ],
      playbooks: [{ id: "PB01", name: "Reversal setup", is_archived: false }],
    };
    const typedPlaybooks = [{
      ...playbookDefinitions[0],
      selected_concept_ids: ["C01", "C02", "C03"],
      concept_rules: [
        { concept_id: "C01", used: true, role: "REQUIRED", required_to_save: true },
        { concept_id: "C02", used: true, role: "TAG", required_to_save: false },
        { concept_id: "C03", used: true, role: "TAG", required_to_save: false },
      ],
    }];
    const submitted: { current: Record<string, unknown> | null } = { current: null };
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/trades" && method === "GET") return jsonResponse([]);
      if (url === "/api/trade-options") return jsonResponse(typedOptions);
      if (url === "/api/concepts") return jsonResponse(typedOptions.concepts);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(typedPlaybooks);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: {} });
      if (url === "/api/trades" && method === "POST") {
        submitted.current = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return jsonResponse({ ...archivedTrade, ...submitted.current, id: "new-trade", sequence: 1 }, 201);
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    const editor = screen.getByRole("dialog", { name: "Add trade" });
    fireEvent.change(getSelectorField(editor, /^Playbook/), { target: { value: "PB01" } });
    fireEvent.change(await screen.findByLabelText("Risk score"), { target: { value: "0" } });
    fireEvent.change(screen.getByLabelText("Session"), { target: { value: "London" } });
    fireEvent.change(screen.getByLabelText("Market condition"), { target: { value: "Strong displacement" } });
    const riskScoreInput = screen.getByLabelText("Risk score");
    expect(riskScoreInput.closest("label")?.querySelector('em[aria-label="Required"]')).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));

    await waitFor(() => expect(submitted.current).not.toBeNull());
    expect(submitted.current).toMatchObject({
      concept_ids: ["C01", "C02", "C03"],
      concept_values: { C01: "0", C02: "London", C03: "Strong displacement" },
    });
  });


  it("formats Entry and Exit prices by symbol precision without changing stored values", async () => {
    const priceTrades = [
      { ...archivedTrade, id: "eur", sequence: 1, symbol: "EURUSD", entry_price: "1.085465", exit_price: "1.1234" },
      { ...archivedTrade, id: "jpy", sequence: 2, symbol: "USDJPY", entry_price: "149.52", exit_price: "150.25" },
      { ...archivedTrade, id: "btc", sequence: 3, symbol: "BTCUSD", entry_price: "67234.123456", exit_price: "67235.654321" },
    ];
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse(priceTrades);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse([]);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 3, gross_profit: "0", gross_loss: "0", net_pl: null, profit_factor: null, win_rate: null } });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    expect(await screen.findByText("1.08547")).toBeTruthy();
    expect(priceTrades[0].entry_price).toBe("1.085465");
    expect(screen.getByText("1.12340")).toBeTruthy();
    expect(screen.getByText("149.520")).toBeTruthy();
    expect(screen.getByText("150.250")).toBeTruthy();
    expect(screen.getByText("67234.123456")).toBeTruthy();
    expect(screen.getByText("67235.654321")).toBeTruthy();
    const tradeTable = screen.getByRole("table");
    expect(within(tradeTable).getAllByText("20 Nov 2026")).toHaveLength(3);
    expect(within(tradeTable).getAllByText("Long")).toHaveLength(3);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("tab", { name: "Stats" }));
    expect(screen.getAllByText("1.08547").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1.12340").length).toBeGreaterThan(0);
  });

  it("uses gross profit divided by gross profit plus gross loss for the profit-factor ring", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse([]);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 2, gross_profit: "300", gross_loss: "100", net_pl: "200", profit_factor: "3", win_rate: "0.5" } });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    await screen.findByText("Early data: 2 of 30 trades");
    const ring = document.querySelector(".trade-kpi-ring");
    expect(ring?.classList.contains("is-neutral")).toBe(false);
    expect((ring?.querySelector("i") as HTMLElement).style.getPropertyValue("--trade-kpi-value")).toBe("75%");
  });

  it("shows a neutral profit-factor ring when there are no counted trades", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    expect(document.querySelector(".trade-kpi-ring.is-neutral")).toBeTruthy();
  });

  it("shows Clear filters only for an active filter or search and clears both", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
    const searchInput = screen.getByRole("textbox", { name: "Search trades" });
    fireEvent.change(searchInput, { target: { value: "EURUSD" } });
    const clear = screen.getByRole("button", { name: "Clear filters" });
    fireEvent.click(clear);
    expect(searchInput).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });

  it("shows correctly categorized issue counts and opens a draft directly in the editor", async () => {
    const draftTrade = {
      ...archivedTrade,
      draft: { is_incomplete: true, missing_required_fields: ["Date", "Entry", "Exit"] },
      diagnostics: {
        exclusions: [
          { code: "missing_required_trade_date", field: "trade_date", message: "Trade date is missing.", severity: "exclusion" as const, scope: "all_statistics" },
          { code: "missing_required_entry_price", field: "entry_price", message: "Entry is missing.", severity: "exclusion" as const, scope: "all_statistics" },
          { code: "missing_required_exit_price", field: "exit_price", message: "Exit is missing.", severity: "exclusion" as const, scope: "all_statistics" },
        ],
        warnings: [{ code: "missing_phase", field: "phase", message: "Phase is not set.", severity: "warning" as const, scope: "none" }],
        analysis_omissions: [{ code: "missing_entry_time", field: "entry_time", message: "Entry time is missing.", severity: "analysis_omission" as const, scope: "time_of_day" }],
        has_exclusions: true,
      },
    };
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/trades") return jsonResponse([draftTrade]);
      if (url === "/api/trade-options") return jsonResponse(activeOptions);
      if (url === "/api/settings") return jsonResponse(settings);
      if (url === "/api/playbooks") return jsonResponse(playbookDefinitions);
      if (url === "/api/concepts") return jsonResponse([]);
      if (url.startsWith("/api/dashboard/aggregates")) return jsonResponse({ metrics: { trade_count: 0 } });
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<TradePage />);
    const issueSummary = await screen.findByText("3 missing, 1 warning, 1 omission");
    expect(issueSummary.getAttribute("title")).toContain("Trade date is missing.");
    fireEvent.click(await screen.findByRole("button", { name: "Continue draft" }));
    expect(await screen.findByRole("dialog", { name: "Edit trade" })).toBeTruthy();
    expect(screen.getByLabelText(/^Symbol/)).toHaveValue("EURUSD");
  });


  it("opens the Add trade editor from the No trades yet state", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    expect(screen.getByRole("dialog", { name: "Add trade" })).toBeTruthy();
  });

  it("shows a loading error with Retry and recovers when the request succeeds", async () => {
    let shouldFail = true;
    const base = defaultFetchImplementation;
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades" && (init?.method ?? "GET") === "GET" && shouldFail) {
        shouldFail = false;
        return jsonResponse({ detail: "Temporary connection error" }, 503);
      }
      return base!(input, init);
    });
    render(<TradePage />);
    expect(await screen.findByText("Temporary connection error")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("No trades yet");
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("shows No matching trades and clears search and filters", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    await screen.findByRole("button", { name: "View Trade #1" });
    fireEvent.change(screen.getByRole("textbox", { name: "Search trades" }), { target: { value: "does-not-exist" } });
    expect(await screen.findByText("No matching trades")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByRole("button", { name: "View Trade #1" })).toBeTruthy();
  });

  it("sorts Date newest first by default and sorts Symbol, Net R and Net P/L on demand", async () => {
    const records = [
      { ...archivedTrade, id: "older", sequence: 1, trade_date: "2026-11-18", symbol: "GBPUSD", calculation: { r_multiple: "1", net_pl: "10", outcome: "WIN" } },
      { ...archivedTrade, id: "newer", sequence: 2, trade_date: "2026-11-21", symbol: "EURUSD", calculation: { r_multiple: "2", net_pl: "30", outcome: "WIN" } },
      { ...archivedTrade, id: "middle", sequence: 3, trade_date: "2026-11-19", symbol: "USDJPY", calculation: { r_multiple: "-1", net_pl: "-5", outcome: "LOSS" } },
    ];
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse(records);
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    const rowSymbols = () => screen.getAllByRole("button", { name: /^View Trade #/ }).map((button) => button.textContent);
    await screen.findByRole("button", { name: "View Trade #2" });
    expect(rowSymbols()).toEqual(["EURUSD", "USDJPY", "GBPUSD"]);
    fireEvent.click(screen.getByRole("button", { name: /^Date/ }));
    expect(rowSymbols()).toEqual(["GBPUSD", "USDJPY", "EURUSD"]);
    fireEvent.click(screen.getByRole("button", { name: /^Date/ }));
    expect(rowSymbols()).toEqual(["EURUSD", "USDJPY", "GBPUSD"]);
    fireEvent.click(screen.getByRole("button", { name: /^Symbol/ }));
    expect(rowSymbols()).toEqual(["EURUSD", "GBPUSD", "USDJPY"]);
    fireEvent.click(screen.getByRole("button", { name: /^Net R/ }));
    expect(rowSymbols()).toEqual(["USDJPY", "GBPUSD", "EURUSD"]);
    fireEvent.click(screen.getByRole("button", { name: /^Net P\/L/ }));
    expect(rowSymbols()).toEqual(["USDJPY", "GBPUSD", "EURUSD"]);
  });

  it("applies This week, This month and All date presets without clearing other filters", async () => {
    const onFiltersChange = vi.fn();
    render(<TradePage filters={{ playbook_id: "PB01", from_date: "", to_date: "", phase: "", status: "" }} onFiltersChange={onFiltersChange} />);
    const today = new Date();
    const iso = (date: Date) => date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
    const weekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    fireEvent.click(screen.getByRole("button", { name: "This week" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ playbook_id: "PB01", from_date: iso(weekStart), to_date: iso(today), phase: "", status: "" });
    fireEvent.click(screen.getByRole("button", { name: "This month" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ playbook_id: "PB01", from_date: iso(new Date(today.getFullYear(), today.getMonth(), 1)), to_date: iso(today), phase: "", status: "" });
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(onFiltersChange).toHaveBeenLastCalledWith({ playbook_id: "PB01", from_date: "", to_date: "", phase: "", status: "" });
  });

  it("retains editor input and shows an error when saving fails", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades" && init?.method === "POST") return jsonResponse({ detail: "Save rejected by server" }, 400);
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    const symbol = screen.getByRole("combobox", { name: /^Symbol/ });
    fireEvent.change(symbol, { target: { value: "EURUSD" } });
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Save rejected by server");
    expect(symbol).toHaveValue("EURUSD");
    expect(screen.getByRole("dialog", { name: "Add trade" })).toBeTruthy();
  });

  it("asks before discarding unsaved editor changes", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    fireEvent.change(screen.getByRole("combobox", { name: /^Symbol/ }), { target: { value: "EURUSD" } });
    fireEvent.click(screen.getByRole("button", { name: "Close trade editor" }));
    expect(screen.getByRole("dialog", { name: "Add trade" })).toBeTruthy();
    expect(confirm).toHaveBeenCalledOnce();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Close trade editor" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Add trade" })).toBeNull());
    confirm.mockRestore();
  });

  it("warns for weekend forex dates without blocking the save", async () => {
    const submitted: { current: Record<string, unknown> | null } = { current: null };
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades" && init?.method === "POST") {
        submitted.current = JSON.parse(String(init.body));
        return jsonResponse({ ...archivedTrade, ...submitted.current, id: "new-trade", sequence: 2 }, 201);
      }
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    fireEvent.change(screen.getByRole("combobox", { name: /^Symbol/ }), { target: { value: "EURUSD" } });
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/), { target: { value: "2026-11-28" } });
    expect(screen.getByText("Weekend date. Check before saving.")).toBeTruthy();
    expect(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/)).toHaveAttribute("aria-describedby", "trade-date-warning");
    expect(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/)).toHaveClass("has-warning");
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/), { target: { value: "2026-11-29" } });
    expect(screen.getByText("Weekend date. Check before saving.")).toBeTruthy();
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/), { target: { value: "2026-11-28" } });
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));
    await screen.findByText("Trade draft saved to the journal.");
    expect(submitted.current).not.toBeNull();
    expect(submitted.current?.trade_date).toBe("2026-11-28");
  });

  it("lays out identity fields in order and marks only completion-required fields", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    const editor = screen.getByRole("dialog", { name: "Add trade" });
    await waitFor(() => expect(within(editor).getByLabelText(/^Symbol/)).toHaveFocus());
    const selector = editor.querySelector(".trade-editor-selector-bar") as HTMLElement;
    const labels = [...selector.querySelectorAll(":scope > .trade-field > span")].map((node) => node.textContent?.replace("*", "").trim());
    expect(labels).toEqual(["Symbol", "Direction", "Date", "Time", "Playbook", "Phase", "Status"]);
    expect(within(editor).getByRole("option", { name: "Select playbook" })).toBeTruthy();
    expect(within(editor).getByRole("option", { name: "Select phase" })).toBeTruthy();
    for (const name of ["Symbol", "Date", "Playbook"]) {
      expect(getSelectorField(editor, new RegExp("^" + name)).getAttribute("aria-required")).toBe("true");
    }
    expect(within(editor).getByRole("group", { name: "Direction" }).getAttribute("aria-required")).toBe("true");
    expect(within(editor).getByLabelText("Time").getAttribute("aria-required")).toBeNull();
    const prices = editor.querySelector(".trade-editor-prices") as HTMLElement;
    for (const name of ["Entry", "Initial stop (1R)", "Exit"]) {
      expect(within(prices).getByLabelText(name, { exact: false }).getAttribute("aria-required")).toBe("true");
    }
    expect(within(editor).getByLabelText("Size").getAttribute("aria-required")).toBe("false");
    expect(editor.querySelector("#trade-date-warning")).toHaveAttribute("role", "status");
    expect(editor.querySelector("#trade-date-warning")).toBeEmptyDOMElement();
    expect(getSelectorField(editor, /^Date/)).not.toHaveAttribute("aria-describedby");
    const long = within(editor).getByRole("button", { name: "Long" });
    const short = within(editor).getByRole("button", { name: "Short" });
    expect(long).toHaveAttribute("aria-pressed", "false");
    expect(short).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(long);
    expect(long).toHaveAttribute("aria-pressed", "true");
    expect(long).toHaveTextContent("✓");
    expect(short).toHaveAttribute("aria-pressed", "false");
  });

  it("suggests saved instruments and uppercases newly typed symbols", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      if (String(input) === "/api/settings") return jsonResponse({ ...settings, instruments: [{ symbol: "XAUUSD", value_per_point: "100" }] });
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    await screen.findByRole("button", { name: "View Trade #1" });
    fireEvent.click(screen.getByRole("button", { name: "+ Add trade" }));
    const symbol = screen.getByRole("combobox", { name: /^Symbol/ });
    expect(symbol).toHaveAttribute("list", "trade-editor-saved-instruments");
    expect(document.querySelector('#trade-editor-saved-instruments option[value="XAUUSD"]')).toBeTruthy();
    expect(document.querySelector('#trade-editor-saved-instruments option[value="EURUSD"]')).toBeNull();
    fireEvent.change(symbol, { target: { value: "gbpusd" } });
    expect(symbol).toHaveValue("GBPUSD");
  });

  it("preserves the exact stored symbol value when editing an untouched Trade", async () => {
    const legacyTrade = { ...archivedTrade, symbol: "eurusd" };
    const savedBody: { current: Record<string, unknown> | null } = { current: null };
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/trades" && (init?.method ?? "GET") === "GET") return jsonResponse([legacyTrade]);
      if (url === "/api/trades/trade-1" && init?.method === "PATCH") {
        savedBody.current = JSON.parse(String(init.body)) as Record<string, unknown>;
        return jsonResponse({ ...legacyTrade, ...savedBody.current });
      }
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    fireEvent.click(await screen.findByRole("button", { name: "View Trade #1" }));
    fireEvent.click(await screen.findByRole("button", { name: "Edit trade" }));
    const symbol = await screen.findByLabelText(/^Symbol/);
    expect(symbol).toHaveValue("eurusd");
    expect(symbol).toHaveClass("trade-symbol-input");
    fireEvent.click(screen.getByRole("button", { name: "Save trade" }));
    await waitFor(() => expect(savedBody.current).not.toBeNull());
    expect(savedBody.current?.symbol).toBe("eurusd");
  });

  it("prioritizes a future Taken warning over the weekend warning and suppresses future warnings for Missed", async () => {
    render(<TradePage />);
    await screen.findByText("No trades yet");
    fireEvent.click(screen.getAllByRole("button", { name: "+ Add trade" }).at(-1)!);
    fireEvent.change(screen.getByRole("combobox", { name: /^Symbol/ }), { target: { value: "EURUSD" } });
    const nextSaturday = new Date();
    nextSaturday.setDate(nextSaturday.getDate() + ((6 - nextSaturday.getDay() + 7) % 7 || 7));
    const dateValue = nextSaturday.getFullYear() + "-" + String(nextSaturday.getMonth() + 1).padStart(2, "0") + "-" + String(nextSaturday.getDate()).padStart(2, "0");
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Date/), { target: { value: dateValue } });
    expect(screen.getByText("Future date. Check before saving.")).toBeTruthy();
    expect(screen.queryByText("Weekend date. Check before saving.")).toBeNull();
    fireEvent.change(getSelectorField(screen.getByRole("dialog", { name: "Add trade" }), /^Status/), { target: { value: "MISSED" } });
    expect(screen.getByText("Weekend date. Check before saving.")).toBeTruthy();
    expect(screen.queryByText("Future date. Check before saving.")).toBeNull();
  });

  it("opens a trade row with Enter and restores focus to that row after closing", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    render(<TradePage />);
    await screen.findByRole("button", { name: "View Trade #1" });
    const row = screen.getByRole("button", { name: "View Trade #1" }).closest("tr");
    expect(row).not.toBeNull();
    (row as HTMLTableRowElement).focus();
    fireEvent.keyDown(row as HTMLTableRowElement, { key: "Enter" });
    expect(await screen.findByRole("dialog", { name: /EURUSD/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close trade details" }));
    await waitFor(() => expect(document.activeElement).toBe(row));
  });

  it("renders mobile trade cards with symbol, side, date, Net R and status", async () => {
    const trade = { ...archivedTrade, calculation: { net_pl: "12", r_multiple: "1.25", outcome: "WIN" } };
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse([trade]);
      const base = defaultFetchImplementation;
      return base!(input, init);
    });
    const { container } = render(<TradePage />);
    await screen.findByRole("button", { name: "View Trade #1" });
    const card = container.querySelector(".trade-mobile-card") as HTMLElement;
    expect(card).not.toBeNull();
    expect(within(card).getByText("Long")).toBeTruthy();
    expect(within(card).getByText("20 Nov 2026")).toBeTruthy();
    expect(within(card).getByText("1.25R")).toBeTruthy();
    expect(within(card).getByText("Taken")).toBeTruthy();
  });


  it("preserves sort order and restores page scroll when the trade drawer closes", async () => {
    const records = [
      { ...archivedTrade, id: "trade-b", sequence: 1, symbol: "GBPUSD" },
      { ...archivedTrade, id: "trade-a", sequence: 2, symbol: "EURUSD" },
    ];
    const base = defaultFetchImplementation;
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse(records);
      return base!(input, init);
    });
    const scrollDescriptor = Object.getOwnPropertyDescriptor(window, "scrollY");
    Object.defineProperty(window, "scrollY", { configurable: true, value: 245 });
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
    try {
      render(<TradePage />);
      await screen.findByRole("button", { name: "View Trade #1" });
      fireEvent.click(screen.getByRole("button", { name: /^Symbol/ }));
      expect(screen.getAllByRole("button", { name: /^View Trade #/ }).map((button) => button.textContent)).toEqual(["EURUSD", "GBPUSD"]);
      fireEvent.click(screen.getByRole("button", { name: "View Trade #2" }));
      fireEvent.click(screen.getByRole("button", { name: "Close trade details" }));
      await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 245));
      expect(screen.getAllByRole("button", { name: /^View Trade #/ }).map((button) => button.textContent)).toEqual(["EURUSD", "GBPUSD"]);
    } finally {
      if (scrollDescriptor) Object.defineProperty(window, "scrollY", scrollDescriptor);
      else Reflect.deleteProperty(window, "scrollY");
      scrollTo.mockRestore();
    }
  });


  it("renders the Journal trade table as a non-scrollable full-width records table", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/trades") return jsonResponse([archivedTrade]);
      return defaultFetchImplementation!(input, init);
    });
    render(<TradePage />);
    const tableGroup = await screen.findByRole("group", { name: "Trade records table" });
    expect(tableGroup.querySelector("table.trade-table")).not.toBeNull();
    expect(tableGroup.querySelectorAll("thead th")).toHaveLength(12);
    expect(screen.queryByRole("group", { name: "Scrollable Trade table" })).toBeNull();
  });

});
