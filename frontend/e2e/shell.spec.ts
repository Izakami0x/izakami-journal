import { expect, test } from "@playwright/test";

test("serves the production shell and API from one local origin", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
  await expect(page.getByText("NO JOURNAL DATA HAS BEEN CREATED")).toBeVisible();

  const health = await page.evaluate(async () => {
    const response = await fetch("/api/health");
    return {
      status: response.status,
      body: await response.json(),
    };
  });

  expect(health).toEqual({
    status: 200,
    body: {
      status: "ok",
      application: "izakami-journal",
    },
  });
});

test("keyboard users can skip repeated navigation and focus main content", async ({ page }) => {
  await page.goto("/");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });

  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await expect.poll(async () => (
    skipLink.evaluate((element) => element.getBoundingClientRect().top)
  )).toBeGreaterThanOrEqual(0);

  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("changing primary areas moves visible keyboard focus to the new page heading", async ({ page }) => {
  await page.goto("/");
  const settingsNavigation = page.locator(".primary-nav").getByRole("button", { name: "Settings" });
  await settingsNavigation.focus();
  await page.keyboard.press("Enter");

  const pageHeading = page.getByRole("heading", { name: "Settings", exact: true });
  await expect(pageHeading).toBeFocused();
  await expect(settingsNavigation).toHaveAttribute("aria-current", "page");
  await expect(pageHeading).toHaveCSS("outline-width", "2px");
  await expect(pageHeading).toHaveCSS("outline-style", "solid");
});

test("keyboard users can see focus on Playbook Concept checkboxes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Playbooks/ }).click();
  await page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }).click();

  const writtenRules = page.getByRole("textbox", { name: "Written rules" });
  await writtenRules.focus();
  await page.keyboard.press("Tab");

  const firstConcept = page.locator(".catalog-concept-option input[type='checkbox']").first();
  await expect(firstConcept).toBeFocused();
  const focusStyle = await firstConcept.evaluate((element) => {
    const style = window.getComputedStyle(element);
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor,
    };
  });
  expect(focusStyle).toEqual({
    outlineWidth: "2px",
    outlineStyle: "solid",
    outlineColor: "rgb(168, 117, 44)",
  });
});

test("editing catalog entities moves keyboard focus into the editor", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Playbooks/ }).click();

  await page.getByRole("button", { name: "Edit Bias determined (W/D structure)" }).click();
  await expect(page.getByRole("textbox", { name: "Display name" })).toBeFocused();

  await page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }).click();
  await page.getByRole("button", { name: "Edit Playbook 1 - Reversal Setup" }).click();
  await expect(page.getByRole("textbox", { name: "Playbook name" })).toBeFocused();
});

test("loads, saves, and reloads persisted Settings from the local API", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Settings/ }).click();
  await expect(page.getByRole("heading", { name: "Account assumptions" })).toBeVisible();
  const balance = page.getByLabel("Starting balance");
  await expect(balance).toHaveValue("10000");
  await balance.fill("12500");
  await page.getByRole("button", { name: "SAVE SETTINGS" }).first().click();
  await expect(page.getByRole("status")).toContainText("Settings saved to this device.");

  await page.reload();
  await page.getByRole("button", { name: /Settings/ }).click();
  await expect(page.getByLabel("Starting balance")).toHaveValue("12500");
});

test("loads the source-faithful Concept and Playbook libraries", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Playbooks/ }).click();

  await expect(page.getByRole("heading", { name: "All concepts" })).toBeVisible();
  const conceptPanel = page.getByRole("tabpanel");
  await expect(conceptPanel.getByText("Bias determined (W/D structure)")).toBeVisible();
  await expect(conceptPanel.getByText("CHoCH on m15 at/near HTF PD array")).toBeVisible();

  await page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }).click();
  await expect(page.getByRole("heading", { name: "All playbooks" })).toBeVisible();
  await expect(page.getByText("Playbook 1 - Reversal Setup")).toBeVisible();
  await expect(page.getByText("PB01")).toBeVisible();
  await expect(page.getByText("PB02")).toHaveCount(0);

  await page.getByRole("button", { name: "Edit Playbook 1 - Reversal Setup" }).click();
  await expect(page.getByRole("heading", { name: "Edit playbook" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /CHoCH on m15 at\/near HTF PD array/ })).not.toBeChecked();
});

test("catalog workspace remains usable on a narrow viewport and by keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: /Playbooks/ }).click();

  const library = page.locator(".catalog-library").first();
  const editor = page.locator(".catalog-editor").first();
  await expect(library).toBeVisible();
  await expect(editor).toBeVisible();
  const libraryBox = await library.boundingBox();
  const editorBox = await editor.boundingBox();
  expect(libraryBox).not.toBeNull();
  expect(editorBox).not.toBeNull();
  expect(editorBox!.y).toBeLessThan(libraryBox!.y);

  const conceptTab = page.getByRole("tab", { name: /CONCEPT LIBRARY/ });
  await conceptTab.focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Display name" })).toBeFocused();

  const search = page.getByRole("textbox", { name: "Search concepts" });
  await search.fill("C01");
  const conceptPanel = page.getByRole("tabpanel");
  await expect(conceptPanel.getByText("Bias determined (W/D structure)")).toBeVisible();
  await expect(conceptPanel.getByText("HTF FVG")).toHaveCount(0);

  const playbookTab = page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ });
  await playbookTab.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "All playbooks" })).toBeVisible();

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator(".app-shell")).toHaveClass(/theme-dark/);
});
