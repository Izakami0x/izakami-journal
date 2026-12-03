import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
const stylesheet = readFileSync("src/styles.css", "utf8").replace(/\r\n?/g, "\n");
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlaybooksPage from "./PlaybooksPage";



function cssToken(selector: string, token: string): string {
  const rootBlock = stylesheet.match(/:root\s*\{([^}]*)\}/)?.[1] ?? "";
  const themeBlock = selector === ":root"
    ? ""
    : stylesheet.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
  const declarations = new Map<string, string>();
  for (const block of [rootBlock, themeBlock]) {
    for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      declarations.set(match[1], match[2].trim());
    }
  }
  const resolve = (name: string, visited = new Set<string>()): string => {
    if (visited.has(name)) throw new Error(`Circular CSS token reference: ${name}`);
    const value = declarations.get(name);
    if (!value) throw new Error(`Missing CSS token ${name} in ${selector}`);
    const alias = value.match(/^var\((--[\w-]+)\)$/);
    if (alias) return resolve(alias[1], new Set([...visited, name]));
    const hex = value.match(/^(#[\da-fA-F]{3}(?:[\da-fA-F]{3})?)$/)?.[1];
    if (!hex) throw new Error(`CSS token ${name} is not a resolvable hex colour: ${value}`);
    return hex.length === 4
      ? `#${hex.slice(1).split("").map((channel) => channel + channel).join("")}`
      : hex;
  };
  return resolve(token);
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(foreground: string, background: string): number {
  const values = [relativeLuminance(foreground), relativeLuminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const initialConcepts = [
  { id: "C01", name: "Concept One", role: "REQUIRED" as const, display_order: 1, is_archived: false },
  { id: "C02", name: "Archived Concept", role: "TAG" as const, display_order: 2, is_archived: true },
  { id: "C03", name: "Concept Three", role: "VETO" as const, display_order: 3, is_archived: false },
];

const initialPlaybooks = [{
  id: "PB01",
  name: "Baseline Playbook",
  thesis: "Source thesis",
  instruments_timeframes: "",
  entry_trigger: "",
  stop_loss_rule: "",
  target_exit_rule: "",
  written_rules: "",
  invalidation: "",
  display_order: 1,
  is_archived: false,
  selected_concept_ids: ["C01", "C02"],
}];


const initialPerformance = {
  playbook: { id: "PB01", name: "Baseline Playbook", thesis: "Source thesis", is_archived: false },
  eligible_trade_count: 2,
  performance: { trades: 2, win_rate: "0.5", net_pl: "10", net_r: "0.5", average_r: "0.25", profit_factor: "1.5", average_adherence: "0.75", verdict: "Early sample", t_stat: null },
  concepts: [
    { concept_id: "C01", name: "Concept One", role: "REQUIRED", is_archived: false, required_to_save: true, used: true, trades: 1, follow_rate: "0.5", net_r: "1", profit_factor: "no losses", win_rate: "1", flag: "low sample" },
    { concept_id: "C02", name: "Archived Concept", role: "VETO", is_archived: true, required_to_save: false, used: true, trades: 1, follow_rate: "0.5", net_r: "-1", profit_factor: "0", win_rate: "0", flag: "low sample" },
    { concept_id: "C03", name: "Concept Three", role: "TAG", is_archived: false, required_to_save: false, used: false, trades: 0, follow_rate: "0", net_r: null, profit_factor: null, win_rate: null, flag: null },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("PlaybooksPage", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? "GET";
      if (url === "/api/concepts" && method === "GET") return jsonResponse(initialConcepts);
      if (url === "/api/settings" && method === "GET") return jsonResponse({ profile: { min_trades_playbook: 30 } });
      if (url === "/api/playbooks/PB01/performance" && method === "GET") return jsonResponse(initialPerformance);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks") && method === "GET") return jsonResponse(initialPlaybooks);
      if (url === "/api/concepts/C01" && method === "PATCH") {
        return jsonResponse({ ...initialConcepts[0], name: "Renamed concept" });
      }
      if (url === "/api/playbooks/PB01" && method === "PATCH") {
        return jsonResponse({ ...initialPlaybooks[0], name: "Updated playbook" });
      }
      if (url === "/api/concepts/order" && method === "PUT") {
        const body = JSON.parse(String(init?.body)) as { ordered_ids: string[] };
        return jsonResponse(body.ordered_ids.map((id, index) => ({
          ...initialConcepts.find((item) => item.id === id)!,
          display_order: index + 1,
        })));
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps theme text, accent, and focus tokens above WCAG contrast thresholds", () => {
    expect(stylesheet).toContain(
      "button:focus-visible, a:focus-visible { outline: 2px solid var(--focus-ring);",
    );
    expect(stylesheet).toContain(
      ".settings-field input:focus, .settings-field select:focus { outline: 2px solid var(--focus-ring);",
    );
    expect(stylesheet).toContain(
      ".catalog-field input:focus, .catalog-field select:focus, .catalog-field textarea:focus, .catalog-search input:focus { outline: 2px solid var(--focus-ring);",
    );
    expect(stylesheet).toContain(
      '.catalog-concept-option input[type="checkbox"]:focus-visible {\n  outline: 2px solid var(--focus-ring);\n  outline-offset: 3px;\n}',
    );

    expect(stylesheet).toContain(
      ".settings-field input, .settings-field select { width: 100%; min-width: 0; height: 33px; padding: 0 9px; border: 1px solid var(--control-border);",
    );
    expect(stylesheet).toContain(".settings-page { display: grid; gap: 12px; width: 100%; max-width: none; }");
    expect(stylesheet).toContain(".catalog-modal.playbook-definition-modal {");
    expect(stylesheet).toContain("  overflow-y: auto;\n  overflow-x: hidden;\n  padding: 20px 24px;");
    expect(stylesheet).toContain(".pb-required-control span { display: inline; }");
    expect(stylesheet).toContain("grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);");
    expect(stylesheet).toContain(".catalog-archived-section { margin-top: 14px; padding-top: 13px; border-top: 1px solid var(--line); }");
    expect(stylesheet).toContain(".pb-library { display:grid; grid-template-columns:300px minmax(0,1fr); gap:16px; align-items:start; }");
    expect(stylesheet).toContain(".pb-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr));");
    expect(stylesheet).toContain(".pb-rule-table-wrap { width:100%; overflow:hidden;");
    expect(stylesheet).toContain(".pb-detail table { width:100%; min-width:0; table-layout:fixed;");
    expect(stylesheet).toContain(".pb-item.is-selected { border-left-color:var(--accent); background:var(--canvas); }");
    expect(stylesheet).toContain(".pb-library { display:grid; grid-template-columns:300px minmax(0,1fr); gap:16px; align-items:start; }");
    expect(stylesheet).toContain(".pb-stats { display:grid; grid-template-columns:repeat(4,minmax(0,1fr));");
    expect(stylesheet).toContain(".pb-rule-table-wrap { width:100%; overflow:hidden;");
    expect(stylesheet).toContain(".pb-detail table { width:100%; min-width:0; table-layout:fixed;");
    expect(stylesheet).toContain(".pb-item.is-selected { border-left-color:var(--accent); background:var(--canvas); }");
    expect(stylesheet).toContain(
      ".catalog-field input, .catalog-field select, .catalog-field textarea, .catalog-search input { width: 100%; min-width: 0; padding: 10px; border: 1px solid var(--control-border);",
    );

    const themes = [
      {
        selector: ":root",
        backgrounds: ["#ffffff", "#eef1f4"],
        surface: "#ffffff",
        focusBackgrounds: ["#ffffff", "#eef1f4", "#e6e9fc"],
      },
      {
        selector: ".theme-dark",
        backgrounds: ["#18212b", "#0f151c"],
        surface: "#18212b",
        focusBackgrounds: ["#18212b", "#0f151c", "#222b55"],
      },
    ];

    for (const theme of themes) {
      for (const token of ["--ink", "--ink-muted", "--accent", "--positive", "--negative", "--danger", "--code", "--subtle"]) {
        const foreground = cssToken(theme.selector, token);
        for (const background of theme.backgrounds) {
          expect(contrastRatio(foreground, background), `${theme.selector} ${token} on ${background}`)
            .toBeGreaterThanOrEqual(4.5);
        }
      }

      const warning = cssToken(theme.selector, "--warning");
      expect(contrastRatio(warning, theme.surface), `${theme.selector} warning on surface`)
        .toBeGreaterThanOrEqual(4.5);

      const onAccent = cssToken(theme.selector, "--on-accent");
      const accent = cssToken(theme.selector, "--accent");
      expect(contrastRatio(onAccent, accent), `${theme.selector} on-accent on accent`)
        .toBeGreaterThanOrEqual(4.5);

      const controlBorder = cssToken(theme.selector, "--control-border");
      expect(contrastRatio(controlBorder, theme.surface), `${theme.selector} control border`)
        .toBeGreaterThanOrEqual(3);

      for (const token of ["--focus-ring", "--accent"]) {
        const indicator = cssToken(theme.selector, token);
        const backgrounds = token === "--focus-ring" ? theme.focusBackgrounds : theme.backgrounds;
        for (const background of backgrounds) {
          expect(contrastRatio(indicator, background), `${theme.selector} ${token} on ${background}`)
            .toBeGreaterThanOrEqual(3);
        }
      }
    }

    const lightSidebarMuted = cssToken(":root", "--brand-subtle");
    const lightSidebar = cssToken(":root", "--brand-sidebar");
    expect(contrastRatio(lightSidebarMuted, lightSidebar), "light-theme sidebar utility text")
      .toBeGreaterThanOrEqual(4.5);

    const darkSidebarMuted = cssToken(".theme-dark", "--brand-sidebar-muted");
    const darkSidebar = cssToken(".theme-dark", "--brand-sidebar");
    expect(contrastRatio(darkSidebarMuted, darkSidebar), "dark-theme sidebar utility text")
      .toBeGreaterThanOrEqual(4.5);
  });

  it("loads the baseline catalog and presents distinct management tabs", async () => {
    render(<PlaybooksPage />);

    expect(await screen.findByRole("heading", { name: "All concepts" })).toBeTruthy();
    const conceptPanel = screen.getByRole("tabpanel");
    expect(within(conceptPanel).getByText("Concept One")).toBeTruthy();
    expect(within(conceptPanel).queryByText("Archived Concept")).toBeNull();
    const showArchivedConcepts = within(conceptPanel).getByRole("button", { name: "Show archived (1)" });
    fireEvent.click(showArchivedConcepts);
    const archivedConcepts = within(conceptPanel).getByRole("region", { name: "Archived concepts" });
    expect(within(archivedConcepts).getByText("Archived Concept")).toBeTruthy();
    expect(within(archivedConcepts).getByRole("button", { name: "Restore Archived Concept" })).toBeTruthy();
    fireEvent.click(within(conceptPanel).getByRole("button", { name: "Hide archived" }));
    expect(within(conceptPanel).queryByText("Archived Concept")).toBeNull();
    const conceptTab = screen.getByRole("tab", { name: /Concept library/ });
    expect(conceptTab).toHaveAttribute("aria-selected", "true");
    expect(conceptTab).toHaveAttribute("aria-controls", "concept-library-panel");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("id", "concept-library-panel");
    const playbookTab = screen.getByRole("tab", { name: /Playbook library/ });
    expect(playbookTab).toHaveAttribute("aria-controls", "playbook-library-panel");
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(2);
    expect(document.getElementById("playbook-library-panel")).toHaveAttribute("hidden");
  });

  it("exposes the two-field Concept editor and per-Playbook rule controls", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    const conceptPanel = screen.getByRole("tabpanel", { name: /Concept library/ });
    expect(within(conceptPanel).getByRole("button", { name: "+ NEW CONCEPT" })).toBeTruthy();
    fireEvent.click(within(conceptPanel).getByRole("button", { name: "+ NEW CONCEPT" }));
    expect(within(conceptPanel).getByRole("dialog", { name: "New concept" })).toBeTruthy();
    expect(within(conceptPanel).getByRole("textbox", { name: "Name" })).toBeTruthy();
    expect(within(conceptPanel).getByRole("combobox", { name: "Input type" })).toBeTruthy();
    expect(within(conceptPanel).queryByRole("combobox", { name: "Role" })).toBeNull();
    expect(within(conceptPanel).queryByRole("checkbox", { name: "Required to save" })).toBeNull();
    const inputType = within(conceptPanel).getByRole("combobox", { name: "Input type" });
    expect(within(inputType).getByRole("option", { name: "Checkbox" })).toBeTruthy();
    expect(within(inputType).getByRole("option", { name: "Number" })).toBeTruthy();
    expect(within(inputType).getByRole("option", { name: "Dropdown" })).toBeTruthy();
    expect(within(inputType).getByRole("option", { name: "Text Input" })).toBeTruthy();
    fireEvent.change(inputType, { target: { value: "TEXT" } });
    expect(within(conceptPanel).queryByRole("textbox", { name: /Dropdown options/ })).toBeNull();
    fireEvent.click(within(conceptPanel).getByRole("button", { name: "Close concept definition" }));
    expect(within(conceptPanel).getByRole("textbox", { name: "Search concepts" })).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    const playbookPanel = screen.getByRole("tabpanel", { name: /Playbook library/ });
    expect(within(playbookPanel).getByRole("button", { name: "+ Add playbook" })).toBeTruthy();
    fireEvent.click(within(playbookPanel).getByRole("button", { name: "+ Add playbook" }));
    expect(within(playbookPanel).getByRole("dialog", { name: "New playbook" })).toBeTruthy();
    expect(within(playbookPanel).queryByText("Unsaved changes")).toBeNull();
    for (const name of [
      "Playbook name",
      "Thesis",
      "Instruments / timeframes",
      "Entry trigger",
      "Stop-loss rule",
      "Target / exit rule",
      "Invalidation",
      "Written rules",
    ]) {
      expect(within(playbookPanel).getByRole("textbox", { name })).toBeTruthy();
    }
    expect(within(playbookPanel).getByRole("tab", { name: /Details/ })).toHaveAttribute("aria-selected", "true");
    const rulesTab = within(playbookPanel).getByRole("tab", { name: /Rules 0/ });
    fireEvent.click(rulesTab);
    const rulesPanel = within(playbookPanel).getByRole("tabpanel", { name: "Rules 0" });
    expect(within(rulesPanel).getByText("Concept", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).getByText("Role", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).getByText("Needed to complete trade", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).queryByText("Input")).toBeNull();
    fireEvent.click(within(rulesPanel).getByRole("button", { name: /Not used/ }));
    expect(within(rulesPanel).getByRole("combobox", { name: "Role for Concept One" })).toHaveValue("NOT_USED");
    expect(within(rulesPanel).getByRole("checkbox", { name: "Needed to complete trade Concept One" })).toBeDisabled();
    expect(within(playbookPanel).getByRole("textbox", { name: "Search playbooks" })).toBeTruthy();
  });

  it("keeps keyboard Tab navigation inside each modal dialog", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") {
        return jsonResponse(initialConcepts.map((concept) => concept.id === "C01"
          ? { ...concept, input_type: "DROPDOWN" as const, options: [] }
          : concept));
      }
      if (String(input) === "/api/playbooks") return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("button", { name: "+ NEW CONCEPT" }));
    const conceptDialog = screen.getByRole("dialog", { name: "New concept" });
    const conceptName = within(conceptDialog).getByRole("textbox", { name: "Name" });
    const conceptClose = within(conceptDialog).getByRole("button", { name: "Close concept definition" });
    const conceptLastAction = within(conceptDialog).getByRole("button", { name: "Create concept" });
    await waitFor(() => expect(conceptName).toHaveFocus());
    fireEvent.change(conceptName, { target: { value: "Focus containment test" } });
    conceptLastAction.focus();
    fireEvent.keyDown(conceptLastAction, { key: "Tab" });
    expect(conceptClose).toHaveFocus();
    conceptClose.focus();
    fireEvent.keyDown(conceptClose, { key: "Tab", shiftKey: true });
    expect(conceptLastAction).toHaveFocus();

    fireEvent.click(conceptClose);
    fireEvent.click(screen.getByRole("button", { name: "Manage options for Concept One" }));
    const optionsDialog = screen.getByRole("dialog", { name: "Manage Dropdown options" });
    const cancelOptions = within(optionsDialog).getByRole("button", { name: "Cancel" });
    const closeOptions = within(optionsDialog).getByRole("button", { name: "Close Dropdown options" });
    cancelOptions.focus();
    fireEvent.keyDown(cancelOptions, { key: "Tab" });
    expect(closeOptions).toHaveFocus();

    fireEvent.click(closeOptions);
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "+ Add playbook" }));
    const playbookDialog = screen.getByRole("dialog", { name: "New playbook" });
    const playbookName = within(playbookDialog).getByRole("textbox", { name: "Playbook name" });
    const playbookLastAction = within(playbookDialog).getByRole("button", { name: "Cancel" });
    const playbookClose = within(playbookDialog).getByRole("button", { name: "Close Playbook Definition" });
    await waitFor(() => expect(playbookName).toHaveFocus());
    playbookLastAction.focus();
    fireEvent.keyDown(playbookLastAction, { key: "Tab" });
    expect(playbookClose).toHaveFocus();
  });

  it("supports roving-focus arrow, Home, and End navigation across catalog tabs", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    const conceptTab = screen.getByRole("tab", { name: /Concept library/ });
    const playbookTab = screen.getByRole("tab", { name: /Playbook library/ });

    expect(conceptTab).toHaveAttribute("tabindex", "0");
    expect(playbookTab).toHaveAttribute("tabindex", "-1");

    conceptTab.focus();
    fireEvent.keyDown(conceptTab, { key: "ArrowRight" });
    expect(playbookTab).toHaveFocus();
    expect(playbookTab).toHaveAttribute("aria-selected", "true");
    expect(playbookTab).toHaveAttribute("tabindex", "0");
    expect(conceptTab).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(playbookTab, { key: "ArrowLeft" });
    expect(conceptTab).toHaveFocus();
    expect(conceptTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(conceptTab, { key: "End" });
    expect(playbookTab).toHaveFocus();
    expect(playbookTab).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(playbookTab, { key: "Home" });
    expect(conceptTab).toHaveFocus();
    expect(conceptTab).toHaveAttribute("aria-selected", "true");
  });

  it("moves focus into the matching editor when a Concept or Playbook is selected for editing", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("button", { name: "Edit Concept One" }));
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());

    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    await screen.findByRole("region", { name: "Playbook list" });
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    await waitFor(() => expect(screen.getByLabelText("Playbook name")).toHaveFocus());
  });

  it("restores keyboard focus to the originating Edit action when cancelling either editor", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    const conceptEdit = screen.getByRole("button", { name: "Edit Concept One" });
    fireEvent.click(conceptEdit);
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(conceptEdit).toHaveFocus());

    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    await screen.findByRole("region", { name: "Playbook list" });
    const playbookEdit = screen.getByRole("button", { name: "Edit playbook" });
    fireEvent.click(playbookEdit);
    await waitFor(() => expect(screen.getByLabelText("Playbook name")).toHaveFocus());
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(playbookEdit).toHaveFocus());
  });

  it("edits a Concept through the API and reloads persisted catalog data", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("button", { name: "Edit Concept One" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Renamed concept" } });
    fireEvent.click(screen.getByRole("button", { name: "Save concept" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/concepts/C01", expect.objectContaining({
        method: "PATCH",
      }));
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Concept updated.");
  });

  it("keeps an already-selected archived Concept editable but disables new archived selections", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    await screen.findByRole("region", { name: "Playbook list" });
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    fireEvent.click(screen.getByRole("tab", { name: /Rules/ }));

    const notUsedGroup = screen.getByRole("button", { name: /Not used/ });
    fireEvent.click(notUsedGroup);
    const retained = screen.getByRole("combobox", { name: "Role for Archived Concept" });
    const active = screen.getByRole("combobox", { name: "Role for Concept Three" });
    expect(retained).toHaveValue("TAG");
    expect(retained).not.toBeDisabled();
    expect(active).toHaveValue("NOT_USED");
    expect(active).not.toBeDisabled();
  });

  it("sends complete order lists to the API", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("button", { name: "Move Concept One down" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/concepts/order", expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ ordered_ids: ["C02", "C01", "C03"] }),
      }));
    });
  });


  it("searches a catalog larger than the workbook baseline without truncating results", async () => {
    const manyConcepts = Array.from({ length: 150 }, (_, index) => ({
      id: `custom-${index + 1}`,
      name: `Custom concept ${index + 1}`,
      role: "TAG" as const,
      display_order: index + 1,
      is_archived: false,
    }));
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(manyConcepts);
      if ((String(input) === "/api/playbooks?active_only=true" || String(input) === "/api/playbooks")) return jsonResponse([]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    const conceptPanel = screen.getByRole("tabpanel");
    expect(within(conceptPanel).getByText("Custom concept 150")).toBeTruthy();
    expect(document.querySelector(".catalog-counts")).toBeNull();

    fireEvent.change(screen.getByRole("textbox", { name: "Search concepts" }), {
      target: { value: "Custom concept 149" },
    });
    expect(within(conceptPanel).getByText("Custom concept 149")).toBeTruthy();
    expect(within(conceptPanel).queryByText("Custom concept 148")).toBeNull();
  });


  it("creates a Concept using a server-generated identity", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts" && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as {
          name: string; input_type: string;
        };
        return jsonResponse({
          id: "new-concept-uuid",
          ...body,
          display_order: 4,
          is_archived: false,
        }, 201);
      }
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks")) return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("button", { name: "+ NEW CONCEPT" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Owner concept" },
    });
    fireEvent.change(screen.getByLabelText("Input type"), { target: { value: "DROPDOWN" } });
    fireEvent.click(screen.getByRole("button", { name: "Create concept" }));

    await waitFor(() => {
      const createCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url) === "/api/concepts" && init?.method === "POST",
      );
      expect(createCall).toBeTruthy();
      expect(JSON.parse(String(createCall?.[1]?.body))).toEqual({
        name: "Owner concept",
        input_type: "DROPDOWN",
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Concept created.");
  });

  it("creates a Playbook with the active Concept selection", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks") && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { selected_concept_ids: string[]; concept_rules: Array<{ concept_id: string; used: boolean; role: string; required_to_save: boolean }> };
        return jsonResponse({
          ...initialPlaybooks[0],
          ...body,
          id: "new-playbook-uuid",
          display_order: 2,
          is_archived: false,
        }, 201);
      }
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks")) return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    await screen.findByRole("region", { name: "Playbook list" });
    fireEvent.click(screen.getByRole("button", { name: "+ Add playbook" }));
    fireEvent.change(screen.getByLabelText("Playbook name"), {
      target: { value: "New setup" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Rules/ }));
    fireEvent.click(screen.getByRole("button", { name: /Not used/ }));
    fireEvent.change(screen.getByRole("combobox", { name: "Role for Concept Three" }), { target: { value: "TAG" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      const createCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url) === "/api/playbooks" && init?.method === "POST",
      );
      expect(createCall).toBeTruthy();
      const body = JSON.parse(String(createCall?.[1]?.body)) as { selected_concept_ids: string[]; concept_rules: Array<{ concept_id: string; used: boolean; role: string; required_to_save: boolean }> };
      expect(body.selected_concept_ids).toEqual(["C03"]);
      expect(body.concept_rules.find((rule) => rule.concept_id === "C03")).toEqual({
        concept_id: "C03", used: true, role: "TAG", required_to_save: false,
      });
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Playbook created.");
  });

  it("archives a Concept through the reversible archive action", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts/C01/archive" && init?.method === "POST") {
        return jsonResponse({ ...initialConcepts[0], is_archived: true });
      }
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks")) return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("button", { name: "Archive Concept One" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith("/api/concepts/C01/archive", expect.objectContaining({
        method: "POST",
      }));
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Concept archived");
  });


  it("keeps internal Concept and Playbook IDs out of the visible catalog UI", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    expect(screen.queryByText("C01", { exact: true })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/i }));
    await screen.findByRole("region", { name: "Playbook list" });
    expect(screen.queryByText("PB01", { exact: true })).toBeNull();
  });

  it("shows archived Concepts only in the expandable section at the bottom of the library", async () => {
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(initialConcepts);
      if (String(input) === "/api/playbooks") return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    const library = screen.getByRole("region", { name: "All concepts" });
    expect(within(library).queryByText("Archived Concept")).toBeNull();
    fireEvent.click(within(library).getByRole("button", { name: "Show archived (1)" }));
    const archived = within(library).getByRole("region", { name: "Archived concepts" });
    expect(within(archived).getByText("Archived Concept")).toBeTruthy();
    expect(within(archived).getByRole("button", { name: "Restore Archived Concept" })).toBeTruthy();
  });

  it("shows archived Playbooks only in the expandable section at the bottom of the library", async () => {
    const archivedPlaybook = { ...initialPlaybooks[0], id: "PB-ARCHIVE", name: "Archived Playbook", is_archived: true };
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(initialConcepts);
      if (String(input) === "/api/playbooks") return jsonResponse([...initialPlaybooks, archivedPlaybook]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    const panel = screen.getByRole("tabpanel", { name: /Playbook library/ });
    const library = within(panel).getByRole("region", { name: "Playbook list" });
    expect(within(library).queryByText("Archived Playbook")).toBeNull();
    fireEvent.click(within(library).getByRole("button", { name: "Show archived (1)" }));
    const archived = within(library).getByRole("region", { name: "Archived Playbooks" });
    expect(within(archived).getByText("Archived Playbook")).toBeTruthy();
    fireEvent.click(within(archived).getByRole("button", { name: "Actions for Archived Playbook" }));
    expect(within(archived).getByRole("button", { name: "Restore" })).toBeTruthy();
  });

  it("searches a Playbook library larger than the workbook baseline without truncating results", async () => {
    const manyPlaybooks = Array.from({ length: 151 }, (_, index) => ({
      ...initialPlaybooks[0],
      id: `custom-playbook-${index + 1}`,
      name: `Custom playbook ${index + 1}`,
      display_order: index + 1,
      selected_concept_ids: ["C01"],
    }));
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(initialConcepts);
      if ((String(input) === "/api/playbooks?active_only=true" || String(input) === "/api/playbooks")) return jsonResponse(manyPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    const playbookPanel = screen.getByRole("tabpanel", { name: /Playbook library/ });

    expect(within(playbookPanel).getByRole("button", { name: "Select Custom playbook 151" })).toBeTruthy();
    expect(document.querySelector(".catalog-counts")).toBeNull();

    fireEvent.change(within(playbookPanel).getByRole("textbox", { name: "Search playbooks" }), {
      target: { value: "Custom playbook 150" },
    });
    const playbookLibrary = within(playbookPanel).getByRole("region", { name: "Playbook list" });
    expect(within(playbookLibrary).getByText("Custom playbook 150")).toBeTruthy();
    expect(within(playbookLibrary).queryByText("Custom playbook 149")).toBeNull();
  });

  it("offers Concepts beyond the workbook baseline in the Playbook selector", async () => {
    const manyConcepts = [
      ...initialConcepts,
      ...Array.from({ length: 150 }, (_, index) => ({
        id: `custom-${index + 1}`,
        name: `Custom concept ${index + 1}`,
        role: "TAG" as const,
        display_order: 17 + index,
        is_archived: false,
      })),
    ];
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks") && init?.method === "POST") {
        const body = JSON.parse(String(init.body)) as { selected_concept_ids: string[] };
        return jsonResponse({
          ...initialPlaybooks[0],
          ...body,
          id: "new-playbook-uuid",
          display_order: 1,
          is_archived: false,
        }, 201);
      }
      if (url === "/api/concepts") return jsonResponse(manyConcepts);
      if ((url === "/api/playbooks?active_only=true" || url === "/api/playbooks")) return jsonResponse([]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    await screen.findByRole("region", { name: "Playbook list" });
    fireEvent.click(screen.getByRole("button", { name: "+ Add playbook" }));
    fireEvent.change(screen.getByLabelText("Playbook name"), {
      target: { value: "Large catalog setup" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Rules/ }));
    fireEvent.click(screen.getByRole("button", { name: /Not used/ }));
    fireEvent.change(await screen.findByRole("combobox", { name: "Role for Custom concept 150" }), { target: { value: "REQUIRED" } });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));

    await waitFor(() => {
      const createCall = fetchMock.mock.calls.find(
        ([url, init]) => String(url) === "/api/playbooks" && init?.method === "POST",
      );
      expect(createCall).toBeTruthy();
      expect(JSON.parse(String(createCall?.[1]?.body)).selected_concept_ids).toEqual(["custom-150"]);
    });
  });


  it("loads selected Playbook performance and per-Concept metrics from the API", async () => {
    const performance = {
      playbook: { id: "PB01", name: "Baseline Playbook", thesis: "Source thesis", is_archived: false },
      eligible_trade_count: 2,
      performance: { trades: 2, win_rate: "0.5", net_pl: "10", net_r: "0.5", average_r: "0.25", profit_factor: "2", average_adherence: "0.8", verdict: "Too early (2/30 trades)", t_stat: null },
      concepts: [{ concept_id: "C01", name: "Concept One", role: "REQUIRED", is_archived: false, required_to_save: true, used: true, trades: 1, follow_rate: "0.5", net_r: "1", profit_factor: "no losses", win_rate: "1", flag: "low sample" }],
    };
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(initialConcepts);
      if (String(input) === "/api/playbooks") return jsonResponse(initialPlaybooks);
      if (String(input) === "/api/playbooks/PB01/performance") return jsonResponse(performance);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Select Baseline Playbook" }));
    expect(await screen.findByText("Early data: 2 of 30 trades. Don't draw conclusions yet.")).toBeTruthy();
    const rulesTable = screen.getByRole("table");
    expect(within(rulesTable).getByText("Concept One")).toBeTruthy();
    expect(within(rulesTable).getByText("Needed to complete trade")).toBeTruthy();
    expect(within(rulesTable).queryByText("Input", { selector: "th" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Use Concept One in Baseline Playbook" })).toBeNull();
  });

  it("shows Verdict once the configured minimum Playbook trade threshold is reached", async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks") return jsonResponse(initialPlaybooks);
      if (url === "/api/settings") return jsonResponse({ profile: { min_trades_playbook: 2 } });
      if (url === "/api/playbooks/PB01/performance") return jsonResponse(initialPerformance);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    expect(await screen.findByText("Early sample")).toBeInTheDocument();
    expect(screen.queryByText(/Early data:/)).toBeNull();
    expect(screen.getByText("Verdict")).toBeInTheDocument();
    expect(screen.getAllByText("low sample")).toHaveLength(2);
  });

  it("keeps rule assignment in Edit and removes the New Rule action from the detail", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    expect(screen.queryByRole("button", { name: /NEW RULE \/ CONCEPT/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Not used/ }));
    expect(within(dialog).getByRole("combobox", { name: "Role for Concept Three" })).toBeInTheDocument();
  });

  it("archives a Playbook and removes it from the active UI", async () => {
    let archived = false;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks") {
        return jsonResponse(archived
          ? [{ ...initialPlaybooks[0], is_archived: true }]
          : initialPlaybooks);
      }
      if (url === "/api/playbooks/PB01/archive" && init?.method === "POST") {
        archived = true;
        return jsonResponse({ ...initialPlaybooks[0], is_archived: true });
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    const archiveConfirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Actions for Baseline Playbook" }));
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    expect(archiveConfirm).toHaveBeenCalledWith("Archive this Playbook? Historical Trade references will be preserved.");
    await waitFor(() => expect(screen.queryByText("Baseline Playbook")).toBeNull());
    expect(await screen.findByRole("status")).toHaveTextContent("Playbook archived and removed from the active UI");
    archiveConfirm.mockRestore();
  });


  it("restores an archived Playbook to the active library", async () => {
    let archived = true;
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks") {
        return jsonResponse(archived
          ? [{ ...initialPlaybooks[0], is_archived: true }]
          : initialPlaybooks);
      }
      if (url === "/api/playbooks/PB01/restore" && init?.method === "POST") {
        archived = false;
        return jsonResponse({ ...initialPlaybooks[0], is_archived: false });
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: /Show archived/ }));
    expect(await screen.findByRole("button", { name: "Actions for Baseline Playbook" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Actions for Baseline Playbook" }));
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Playbook restored to active use.");
    expect(await screen.findByRole("button", { name: "Select Baseline Playbook" })).toHaveAttribute("aria-pressed", "true");
  });


  it("manages Dropdown options separately from the Concept definition", async () => {
    let savedOptions = ["London", "New York"];
    const dropdownConcepts = initialConcepts.map((concept) => ({
      ...concept,
      input_type: concept.id === "C01" ? "DROPDOWN" as const : "CHECKBOX" as const,
      options: concept.id === "C01" ? savedOptions : [],
    }));
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts/C01/options" && init?.method === "PUT") {
        savedOptions = (JSON.parse(String(init.body)) as { options: string[] }).options;
        return jsonResponse({ ...dropdownConcepts[0], options: savedOptions });
      }
      if (url === "/api/concepts") return jsonResponse(dropdownConcepts.map((item) =>
        item.id === "C01" ? { ...item, options: savedOptions } : item,
      ));
      if (url === "/api/playbooks?active_only=true" || url === "/api/playbooks") return jsonResponse(initialPlaybooks);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("button", { name: "Manage options for Concept One" }));
    const dialog = screen.getByRole("dialog", { name: "Manage Dropdown options" });
    const options = within(dialog).getByRole("textbox", { name: "Options" });
    fireEvent.change(options, { target: { value: "London\nNew York\nTokyo" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save options" }));
    await waitFor(() => {
      const call = fetchMock.mock.calls.find(([url, init]) =>
        String(url) === "/api/concepts/C01/options" && init?.method === "PUT",
      );
      expect(call).toBeTruthy();
      expect(JSON.parse(String(call?.[1]?.body))).toEqual({
        options: ["London", "New York", "Tokyo"],
      });
    });
  });

  it("selects the first Playbook and shows the split detail view instead of a View modal", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    expect(screen.getByRole("button", { name: "Select Baseline Playbook" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("heading", { name: "Baseline Playbook" })).toBeInTheDocument();
    expect(screen.getByText("Source thesis")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit playbook" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "View Baseline Playbook" })).toBeNull();
    expect(screen.queryByText("CONFIGURATION LIBRARY")).toBeNull();
    expect(document.querySelector(".playbook-selection-tabs")).toBeNull();
    expect(screen.getByText("Playbook definition").closest("details")).not.toHaveAttribute("open");
    const rowMenu = screen.getByRole("button", { name: "Actions for Baseline Playbook" });
    rowMenu.focus();
    expect(rowMenu).toHaveFocus();
    fireEvent.click(rowMenu);
    expect(screen.getByRole("button", { name: "Move down" })).toBeInTheDocument();
  });

  it("shows the early-data notice and presence-based rule table without low-sample flags", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    expect(await screen.findByText("Early data: 2 of 30 trades. Don't draw conclusions yet.")).toBeInTheDocument();
    expect(screen.queryByText("Early sample")).toBeNull();
    expect(screen.getByRole("columnheader", { name: "Present in" })).toBeInTheDocument();
    expect(screen.getAllByText("1 / 2")).toHaveLength(2);
    expect(screen.getAllByText("1 / 2")).toHaveLength(2);
    expect(screen.getByText("Needed to complete trade")).toBeInTheDocument();
    expect(screen.getByText("Archived", { selector: ".pb-badge" })).toBeInTheDocument();
    expect(screen.queryByText("low sample")).toBeNull();
    expect(within(screen.getByRole("region", { name: "Baseline Playbook" })).queryByText("Concept Three")).toBeNull();
  });

  it("keeps both editor tabs mounted, updates rule state, and keeps Save in the footer", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    const rulesTab = within(dialog).getByRole("tab", { name: /Rules 2/ });
    fireEvent.click(rulesTab);
    const rulesPanel = within(dialog).getByRole("tabpanel", { name: /Rules/ });
    expect(within(rulesPanel).getByText("Concept", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).getByText("Role", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).getByText("Needed to complete trade", { selector: ".pb-columns span" })).toBeTruthy();
    expect(within(rulesPanel).getByRole("button", { name: /Not used/ })).toHaveAttribute("aria-expanded", "false");
    const conceptRole = within(rulesPanel).getByRole("combobox", { name: "Role for Concept One" });
    fireEvent.change(conceptRole, { target: { value: "NOT_USED" } });
    expect(conceptRole).toHaveValue("NOT_USED");
    expect(within(dialog).getByRole("tab", { name: /Rules 1/ })).toBeInTheDocument();
    expect(within(rulesPanel).getByRole("button", { name: /Tag/ })).toHaveTextContent("Tag 1");
    expect(within(dialog).getByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(dialog.querySelector("#pb-details-panel")).toHaveAttribute("hidden");
    expect(dialog.querySelector("#pb-rules-panel")).not.toHaveAttribute("hidden");
    fireEvent.click(within(dialog).getByRole("tab", { name: /Details/ }));
    expect(dialog.querySelector("#pb-details-panel")).not.toHaveAttribute("hidden");
    expect(dialog.querySelector("#pb-rules-panel")).toHaveAttribute("hidden");
    expect(within(dialog).getByRole("textbox", { name: "Thesis" })).toHaveValue("Source thesis");
  });

  it("asks before discarding dirty Playbook edits", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Playbook name" }), { target: { value: "Changed name" } });
    expect(within(dialog).getByText("Unsaved changes")).toBeInTheDocument();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(confirm).toHaveBeenCalledWith("Discard unsaved Playbook changes?");
    expect(screen.getByRole("dialog", { name: "Edit playbook" })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Close Playbook Definition" }));
    fireEvent.mouseDown(dialog.parentElement as HTMLElement);
    expect(confirm).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("dialog", { name: "Edit playbook" })).toBeInTheDocument();
    confirm.mockReturnValue(true);
    fireEvent.keyDown(within(dialog).getByRole("button", { name: "Close Playbook Definition" }), { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Edit playbook" })).toBeNull();
    confirm.mockRestore();
  });

  it("keeps Required role separate from the Needed to complete trade checkbox", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "+ Add playbook" }));
    const dialog = screen.getByRole("dialog", { name: "New playbook" });
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Not used/ }));
    const role = within(dialog).getByRole("combobox", { name: "Role for Concept One" });
    const neededBeforeRoleChange = within(dialog).getByRole("checkbox", { name: "Needed to complete trade Concept One" });
    expect(neededBeforeRoleChange).toBeDisabled();
    fireEvent.change(role, { target: { value: "REQUIRED" } });
    expect(within(dialog).getByRole("combobox", { name: "Role for Concept One" })).toHaveValue("REQUIRED");
    const neededAfterRoleChange = within(dialog).getByRole("checkbox", { name: "Needed to complete trade Concept One" });
    expect(neededAfterRoleChange).not.toBeDisabled();
    fireEvent.click(neededAfterRoleChange);
    expect(within(dialog).getByRole("checkbox", { name: "Needed to complete trade Concept One" })).toBeChecked();
  });
  it("retains archived Concepts used by the Playbook with an Archived badge and explanation", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    expect(within(dialog).getByText("Archived Concept")).toBeInTheDocument();
    expect(within(dialog).getByText("Still affects this playbook")).toBeInTheDocument();
    expect(within(dialog).getByText("Archived", { selector: ".pb-badge" })).toBeInTheDocument();
  });

  it("hides archived Concepts that are not assigned to the Playbook", async () => {
    const playbook = {
      ...initialPlaybooks[0],
      selected_concept_ids: ["C01"],
      concept_rules: [
        { concept_id: "C01", used: true, role: "REQUIRED" as const, required_to_save: false },
        { concept_id: "C02", used: false, role: "TAG" as const, required_to_save: false },
        { concept_id: "C03", used: false, role: "TAG" as const, required_to_save: false },
      ],
    };
    fetchMock.mockImplementation(async (input) => {
      if (String(input) === "/api/concepts") return jsonResponse(initialConcepts);
      if (String(input) === "/api/playbooks") return jsonResponse([playbook]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    expect(within(dialog).queryByText("Archived Concept")).toBeNull();
  });

  it("saves an unchanged Playbook with the same fields and relationship payload", async () => {
    const playbook = {
      ...initialPlaybooks[0],
      concept_rules: [
        { concept_id: "C01", used: true, role: "REQUIRED" as const, required_to_save: false },
        { concept_id: "C02", used: true, role: "TAG" as const, required_to_save: true },
        { concept_id: "C03", used: false, role: "VETO" as const, required_to_save: false },
      ],
    };
    const savedBody: { current: Record<string, unknown> | null } = { current: null };
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks" && (init?.method ?? "GET") === "GET") return jsonResponse([playbook]);
      if (url === "/api/playbooks/PB01" && init?.method === "PATCH") {
        savedBody.current = JSON.parse(String(init.body)) as Record<string, unknown>;
        return jsonResponse(playbook);
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(savedBody.current).not.toBeNull());
    expect(savedBody.current).toEqual({
      name: "Baseline Playbook",
      thesis: "Source thesis",
      instruments_timeframes: "",
      entry_trigger: "",
      stop_loss_rule: "",
      target_exit_rule: "",
      written_rules: "",
      invalidation: "",
      selected_concept_ids: ["C01", "C02"],
      concept_rules: [
        { concept_id: "C01", used: true, role: "REQUIRED", required_to_save: false },
        { concept_id: "C02", used: true, role: "TAG", required_to_save: true },
        { concept_id: "C03", used: false, role: "VETO", required_to_save: false },
      ],
    });
  });

  it("opens the first validation-error tab and focuses its field", async () => {
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks" && (init?.method ?? "GET") === "GET") return jsonResponse(initialPlaybooks);
      if (url === "/api/playbooks/PB01" && init?.method === "PATCH") {
        return jsonResponse({ detail: [{ loc: ["body", "entry_trigger"], msg: "Invalid entry trigger" }] }, 422);
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog", { name: "Edit playbook" });
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("entry_trigger: Invalid entry trigger");
    await waitFor(() => {
      expect(within(dialog).getByRole("tab", { name: /Details/ })).toHaveAttribute("aria-selected", "true");
      expect(within(dialog).getByRole("textbox", { name: /Entry trigger/ })).toHaveFocus();
    });
  });

  it("maps Not used to Used=false without erasing the relationship's saved role or save requirement", async () => {
    const playbook = {
      ...initialPlaybooks[0],
      concept_rules: [
        { concept_id: "C01", used: true, role: "REQUIRED" as const, required_to_save: true },
        { concept_id: "C02", used: true, role: "VETO" as const, required_to_save: false },
        { concept_id: "C03", used: false, role: "TAG" as const, required_to_save: false },
      ],
    };
    const savedBody: {
      current: {
        concept_rules: Array<{ concept_id: string; used: boolean; role: string; required_to_save: boolean }>;
        selected_concept_ids: string[];
      } | null;
    } = { current: null };
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input);
      if (url === "/api/concepts") return jsonResponse(initialConcepts);
      if (url === "/api/playbooks" && (init?.method ?? "GET") === "GET") return jsonResponse([playbook]);
      if (url === "/api/playbooks/PB01" && init?.method === "PATCH") {
        savedBody.current = JSON.parse(String(init.body)) as NonNullable<typeof savedBody.current>;
        return jsonResponse(playbook);
      }
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });
    fireEvent.click(screen.getByRole("tab", { name: /Playbook library/ }));
    fireEvent.click(screen.getByRole("button", { name: "Edit playbook" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("tab", { name: /Rules/ }));
    const getRoleSelect = () => within(dialog).getByRole("combobox", { name: "Role for Concept One" });
    fireEvent.change(getRoleSelect(), { target: { value: "NOT_USED" } });
    const notUsedRow = within(dialog).getByText("Concept One").closest(".pb-row");
    expect(notUsedRow?.parentElement).toHaveTextContent("Not used");

    fireEvent.change(getRoleSelect(), { target: { value: "VETO" } });
    const vetoRow = within(dialog).getByText("Concept One").closest(".pb-row");
    expect(vetoRow?.parentElement).toHaveTextContent("Veto");

    fireEvent.change(getRoleSelect(), { target: { value: "NOT_USED" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(savedBody.current).not.toBeNull());
    if (savedBody.current === null) throw new Error("Playbook PATCH payload was not captured.");
    const payload = savedBody.current;
    const rules = payload.concept_rules;
    expect(rules.find((rule) => rule.concept_id === "C01")).toEqual({
      concept_id: "C01", used: false, role: "VETO", required_to_save: true,
    });
    expect(payload.selected_concept_ids).toEqual(["C02"]);
  });


});
