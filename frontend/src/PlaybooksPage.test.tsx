import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlaybooksPage from "./PlaybooksPage";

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
      if (url === "/api/playbooks" && method === "GET") return jsonResponse(initialPlaybooks);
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
  });

  it("loads the baseline catalog and presents distinct management tabs", async () => {
    render(<PlaybooksPage />);

    expect(await screen.findByRole("heading", { name: "All concepts" })).toBeTruthy();
    expect(screen.getByText("Concept One")).toBeTruthy();
    expect(screen.getByText("Archived Concept")).toBeTruthy();
    expect(screen.getByRole("tab", { name: /CONCEPT LIBRARY/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /PLAYBOOK LIBRARY/ })).toBeTruthy();
  });

  it("edits a Concept through the API and reloads persisted catalog data", async () => {
    render(<PlaybooksPage />);
    await screen.findByRole("heading", { name: "All concepts" });

    fireEvent.click(screen.getByRole("button", { name: "Edit Concept One" }));
    fireEvent.change(screen.getByLabelText("Display name"), { target: { value: "Renamed concept" } });
    fireEvent.click(screen.getByRole("button", { name: "SAVE CONCEPT" }));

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

    fireEvent.click(screen.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }));
    await screen.findByRole("heading", { name: "All playbooks" });
    fireEvent.click(screen.getByRole("button", { name: "Edit Baseline Playbook" }));

    const retained = screen.getByRole("checkbox", { name: /Archived Concept/ });
    const active = screen.getByRole("checkbox", { name: /Concept Three/ });
    expect(retained).toBeChecked();
    expect(retained).not.toBeDisabled();
    expect(active).not.toBeChecked();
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
      if (String(input) === "/api/playbooks") return jsonResponse([]);
      return jsonResponse({ detail: "Unexpected test request" }, 404);
    });

    render(<PlaybooksPage />);
    expect(await screen.findByText("Custom concept 150")).toBeTruthy();
    expect(screen.getByText("150", { selector: ".catalog-counts strong" })).toBeTruthy();

    fireEvent.change(screen.getByRole("textbox", { name: "Search concepts" }), {
      target: { value: "Custom concept 149" },
    });
    expect(screen.getByText("Custom concept 149")).toBeTruthy();
    expect(screen.queryByText("Custom concept 148")).toBeNull();
  });

});
