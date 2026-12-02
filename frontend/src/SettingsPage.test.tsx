import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SettingsPage from "./SettingsPage";

const initialSettings = {
  profile: {
    starting_balance: "10000",
    pnl_mode: "R_ONLY" as const,
    assumed_risk: "200",
    min_trades_playbook: 30,
    min_trades_breakdown: 10,
    max_trades_day: 5,
    max_trades_week: 20,
    plan_followed_threshold: "1",
    rule_adherence_target: "0.7",
    losing_streak_alert: 3,
  },
  sessions: [
    { id: "SESSION01", name: "Asia", start_hour: 0, display_order: 1 },
    { id: "SESSION02", name: "London", start_hour: 7, display_order: 2 },
    { id: "SESSION03", name: "New York", start_hour: 13, display_order: 3 },
    { id: "SESSION04", name: "After-hours", start_hour: 21, display_order: 4 },
  ],
  mistake_tags: ["None", "FOMO/chased", "Revenge trade"],
  instruments: [{ symbol: "EURUSD", value_per_point: "100000" }],
};

function jsonResponse(body: unknown, ok = true) {
  return {
    ok,
    status: ok ? 200 : 422,
    json: async () => body,
  };
}

describe("SettingsPage", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads persisted settings from the local API", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(initialSettings));
    const { container } = render(<SettingsPage />);
    expect(await screen.findByLabelText("P/L mode")).toHaveProperty("value", "R_ONLY");
    expect(screen.getByLabelText("Starting balance")).toHaveProperty("value", "10000");
    expect(container.querySelectorAll(".settings-config-card")).toHaveLength(1);
    expect(container.querySelectorAll(".settings-section-card")).toHaveLength(6);
    expect(screen.getByRole("navigation", { name: "Settings sections" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Account & P/L" })).toHaveAttribute("aria-current", "location");
    const sectionLinks = [
      ["Account & P/L", "#settings-account"],
      ["Thresholds", "#settings-thresholds"],
      ["Instruments", "#settings-instruments"],
      ["Sessions", "#settings-sessions"],
      ["Mistake tags", "#settings-mistake-tags"],
      ["Data & backup", "#settings-data-backup"],
    ];
    for (const [label, href] of sectionLinks) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
    for (const label of [
      "Assumed risk per trade",
      "Minimum trades per playbook",
      "Minimum trades per breakdown",
      "Maximum trades per day",
      "Maximum trades per week",
      "Plan-followed threshold",
      "Rule-adherence target",
      "Losing streak alert",
    ]) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }
    expect(screen.getByRole("heading", { name: "Instruments" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Sessions" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Mistake tags" })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith("/api/settings");
  });

  it("updates the active section when a navigation link is selected", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(initialSettings));
    render(<SettingsPage />);
    await screen.findByLabelText("P/L mode");
    const thresholdsLink = screen.getByRole("link", { name: "Thresholds" });
    fireEvent.click(thresholdsLink);
    expect(thresholdsLink).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Account & P/L" })).not.toHaveAttribute("aria-current");
  });

  it("sends edited values to the API and displays save confirmation", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(initialSettings))
      .mockResolvedValueOnce(jsonResponse({
        ...initialSettings,
        profile: { ...initialSettings.profile, starting_balance: "12500" },
      }));
    render(<SettingsPage />);
    const balance = await screen.findByLabelText("Starting balance");
    fireEvent.change(balance, { target: { value: "12500" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save settings" })[0]);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.calls[1][0]).toBe("/api/settings");
    expect(fetchMock.mock.calls[1][1].method).toBe("PUT");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).profile.starting_balance).toBe("12500");
    expect(await screen.findByRole("status")).toHaveTextContent("Settings saved to this device.");
  });

  it("keeps the reserved None tag fixed", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(initialSettings));
    render(<SettingsPage />);
    await screen.findByRole("heading", { name: "Mistake tags" });
    expect(screen.getByText("Fixed")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Remove tag None" })).toBeNull();
  });

  it("shows backend validation errors without silently changing values", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(initialSettings))
      .mockResolvedValueOnce(jsonResponse({ detail: [{ msg: "Session hours must start at 0." }] }, false));
    render(<SettingsPage />);
    const balance = await screen.findByLabelText("Starting balance");
    fireEvent.change(balance, { target: { value: "12500" } });
    fireEvent.click(screen.getAllByRole("button", { name: "SAVE SETTINGS" })[0]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Session hours must start at 0.");
    expect(screen.getByLabelText("Starting balance")).toHaveProperty("value", "12500");
  });
});
