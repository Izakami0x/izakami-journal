import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("application shell", () => {
  it("renders the approved primary navigation and an empty foundation state", () => {
    render(<App />);
    expect(screen.getByRole("navigation", { name: "Primary navigation" })).toBeTruthy();
    for (const label of ["Dashboard", "Journal", "Reports", "Playbooks", "Settings"]) {
      expect(screen.getByRole("button", { name: new RegExp(label) })).toBeTruthy();
    }
    expect(screen.getByText("NO JOURNAL DATA HAS BEEN CREATED")).toBeTruthy();
  });

  it("changes the active area without inventing records and moves focus to its heading", () => {
    render(<App />);
    const journalNavigation = screen.getByRole("button", { name: /Journal/ });
    fireEvent.click(journalNavigation);
    const pageHeading = screen.getByRole("heading", { name: "Journal" });
    expect(pageHeading).toBeTruthy();
    expect(journalNavigation.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(pageHeading);
    expect(screen.getByText("NO JOURNAL DATA HAS BEEN CREATED")).toBeTruthy();
  });

  it("renders the Trade journal when Journal navigation is selected", () => {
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
