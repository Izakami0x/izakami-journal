import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

describe("application shell", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("renders the approved primary navigation and an empty foundation state", () => {
    render(<App />);
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeTruthy();
    for (const label of ["Dashboard", "Journal", "Reports", "Playbooks", "Settings"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeTruthy();
    }
    expect(screen.getByText("NO JOURNAL DATA HAS BEEN CREATED")).toBeTruthy();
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
