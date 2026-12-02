import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function dashboardResponse() {
  return {
    filters: { playbook_id: null, from_date: null, to_date: null, phase: null, status: null },
    eligible_trade_count: 0,
    metrics: {},
  };
}

function mockApi() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    const body = url === "/api/concepts" ? []
      : url === "/api/playbooks" ? [{ id: "PB01", name: "Reversal Setup", thesis: null, written_rules: null, selected_concept_ids: [], is_archived: false }]
      : url.startsWith("/api/dashboard/aggregates") ? dashboardResponse()
        : url === "/api/trades" ? []
          : url === "/api/trade-options" ? { concepts: [], playbooks: [] }
            : { mistake_tags: ["None"] };
    return { ok: true, status: 200, json: async () => body } as Response;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("application shell", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("renders the approved primary navigation and the Dashboard workspace", async () => {
    mockApi();
    render(<App />);
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeTruthy();
    expect(document.querySelector(".floating-toolbar")).toBeTruthy();
    expect(document.querySelector(".sidebar")).toBeNull();
    expect(document.querySelector(".floating-toolbar")?.classList.contains("is-visible")).toBe(false);
    expect(document.querySelector(".main-panel")).toBeTruthy();
    expect(document.querySelector(".topbar")).toBeNull();
    expect(screen.getByRole("heading", { name: "Dashboard", level: 1 })).toBeTruthy();
    expect(screen.getByText("Does this playbook pay, and do you follow it?")).toBeTruthy();
    for (const label of ["Dashboard", "Journal", "Reports", "Playbooks", "Settings"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeTruthy();
    }
    expect(await screen.findByText("No eligible trades match these filters.")).toBeTruthy();
  });

  it("changes the active area and moves focus to its heading", async () => {
    mockApi();
    render(<App />);
    const journalNavigation = screen.getByRole("button", { name: /Journal/ });
    fireEvent.click(journalNavigation);
    const pageHeading = screen.getByRole("heading", { name: "Journal", level: 1 });
    expect(pageHeading).toBeTruthy();
    expect(journalNavigation.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(pageHeading);
    expect(screen.getByRole("region", { name: "Trade records" })).toBeTruthy();
    expect(await screen.findByText("No trades recorded yet.")).toBeTruthy();
  });


  it("reveals the floating toolbar from the left-edge proximity zone", () => {
    mockApi();
    render(<App />);
    const revealZone = screen.getByRole("button", { name: "Show navigation" });
    const toolbar = document.querySelector(".floating-toolbar");
    expect(toolbar?.classList.contains("is-visible")).toBe(false);
    fireEvent.pointerEnter(revealZone);
    expect(toolbar?.classList.contains("is-visible")).toBe(true);
    fireEvent.pointerMove(document, { clientX: 320, clientY: 420 });
    expect(toolbar?.classList.contains("is-visible")).toBe(false);
  });

  it("opens the production Add Trade editor from the toolbar action", async () => {
    mockApi();
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Add trade/ }));
    expect(screen.getByRole("heading", { name: "Journal", level: 1 })).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Add trade" })).toBeTruthy();
  });

  it("renders the Trade journal when Journal navigation is selected", async () => {
    mockApi();
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Journal/ }));
    expect(screen.getByRole("heading", { name: "Journal" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Trade records" })).toBeTruthy();
  });

  it("renders the Reports workspace when Reports navigation is selected", async () => {
    mockApi();
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /Reports/ }));
    expect(screen.getByRole("heading", { name: "Reports" })).toBeTruthy();
    expect(await screen.findByText("Report data is unavailable for this response.")).toBeTruthy();
  });

  it("carries the Dashboard filter selection into Reports", async () => {
    const fetchMock = mockApi();
    render(<App />);
    await screen.findByRole("option", { name: "Reversal Setup" });
    fireEvent.change(screen.getByLabelText("Playbook"), { target: { value: "PB01" } });
    fireEvent.click(screen.getByRole("button", { name: /Reports/ }));
    expect(await screen.findByLabelText("Playbook")).toHaveValue("PB01");
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain("/api/dashboard/aggregates?playbook_id=PB01");
    });
  });

  it("shares Dashboard filters with the Journal Trade View", async () => {
    const fetchMock = mockApi();
    render(<App />);
    await screen.findByRole("option", { name: "Reversal Setup" });
    fireEvent.change(screen.getByLabelText("Playbook"), { target: { value: "PB01" } });
    fireEvent.click(screen.getByRole("button", { name: /Journal/ }));
    expect(screen.getByRole("heading", { name: "Journal", level: 1 })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Trade records" })).toBeTruthy();
    await waitFor(() => {
      const urls = fetchMock.mock.calls.map(([input]) => String(input));
      expect(urls).toContain("/api/dashboard/aggregates?playbook_id=PB01");
    });
  });

  it("exposes an accessible theme toggle", () => {
    mockApi();
    render(<App />);
    const shell = document.querySelector(".app-shell");
    expect(shell?.classList.contains("theme-dark")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeTruthy();
    expect(shell?.classList.contains("theme-dark")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(shell?.classList.contains("theme-dark")).toBe(false);
  });
});
