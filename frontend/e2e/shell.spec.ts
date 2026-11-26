import { mkdir } from "node:fs/promises";
import { expect, test } from "@playwright/test";

async function tabTo(page: import("@playwright/test").Page, target: import("@playwright/test").Locator, maxTabs = 100) {
  for (let index = 0; index < maxTabs; index += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) {
      return;
    }
  }
  throw new Error("Keyboard Tab navigation did not reach the requested control.");
}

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
  await expect(page.locator(".sidebar")).toHaveCSS("position", "fixed");
  await expect(page.locator(".main-panel")).toHaveCSS("overflow-y", "auto");
  await expect(page.locator(".nav-item").first().locator("span").nth(1)).toBeVisible();
  await expect(page.getByRole("button", { name: "Dashboard", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Settings", exact: true })).toBeVisible();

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

test("capture responsive catalog review screenshots", async ({ page }) => {
  await mkdir("test-results/ui-review", { recursive: true });

  const views = [
    { name: "desktop-light-concepts", width: 1440, height: 1000, dark: false, library: "concepts" },
    { name: "desktop-light-playbooks", width: 1440, height: 1000, dark: false, library: "playbooks" },
    { name: "desktop-dark-concepts", width: 1440, height: 1000, dark: true, library: "concepts" },
    { name: "desktop-dark-playbooks", width: 1440, height: 1000, dark: true, library: "playbooks" },
    { name: "narrow-light-concepts", width: 390, height: 844, dark: false, library: "concepts" },
    { name: "narrow-light-playbooks", width: 390, height: 844, dark: false, library: "playbooks" },
    { name: "narrow-dark-concepts", width: 390, height: 844, dark: true, library: "concepts" },
    { name: "narrow-dark-playbooks", width: 390, height: 844, dark: true, library: "playbooks" },
  ] as const;

  for (const view of views) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.goto("/");
    await page.getByRole("button", { name: "Playbooks", exact: true }).click();

    if (view.dark) {
      await page.getByRole("button", { name: "Switch to dark theme" }).click();
      await expect(page.locator(".app-shell")).toHaveClass(/theme-dark/);
    } else {
      await expect(page.locator(".app-shell")).not.toHaveClass(/theme-dark/);
    }

    if (view.library === "playbooks") {
      await page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }).click();
      await expect(page.getByRole("heading", { name: "All playbooks" })).toBeVisible();
    } else {
      await expect(page.getByRole("heading", { name: "All concepts" })).toBeVisible();
      await expect(page.locator(".catalog-counts")).toContainText("16 CONCEPTS");
    }

    await page.screenshot({
      path: `test-results/ui-review/${view.name}${view.width <= 760 ? "-editor" : ""}.png`,
      fullPage: view.width > 760,
      animations: "disabled",
    });

    if (view.width <= 760) {
      await page.locator(".catalog-layout:not([hidden]) .catalog-library").scrollIntoViewIfNeeded();
      await expect(page.locator(".catalog-layout:not([hidden]) .catalog-library")).toBeInViewport();
      await page.screenshot({
        path: `test-results/ui-review/${view.name}-library.png`,
        fullPage: false,
        animations: "disabled",
      });
    }
  }
});

test("Concept and Playbook catalog workflows are operable using the keyboard alone", async ({ page }) => {
  await page.goto("/");

  const playbooksNavigation = page.getByRole("button", { name: "Playbooks", exact: true });
  await tabTo(page, playbooksNavigation);
  await page.keyboard.press("Enter");
  const pageHeading = page.getByRole("heading", { name: "Playbooks", exact: true });
  await expect(pageHeading).toBeFocused();

  const conceptTab = page.getByRole("tab", { name: /CONCEPT LIBRARY/ });
  await tabTo(page, conceptTab);
  await expect(conceptTab).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Tab");
  const conceptName = page.getByRole("textbox", { name: "Display name" });
  await expect(conceptName).toBeFocused();
  await page.keyboard.type("Keyboard QA concept");

  await page.keyboard.press("Tab");
  const conceptRole = page.getByRole("combobox", { name: "Role" });
  await expect(conceptRole).toBeFocused();
  await page.keyboard.press("End");
  await expect(conceptRole).toHaveValue("VETO");
  await page.keyboard.press("Tab");
  const createConcept = page.getByRole("button", { name: "CREATE CONCEPT" });
  await expect(createConcept).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept created.");

  const conceptSearch = page.getByRole("textbox", { name: "Search concepts" });
  await tabTo(page, conceptSearch);
  await page.keyboard.type("Keyboard QA concept");
  const editConcept = page.getByRole("button", { name: "Edit Keyboard QA concept" });
  await tabTo(page, editConcept);
  await page.keyboard.press("Enter");
  await expect(conceptName).toBeFocused();
  await page.keyboard.press("Control+A");
  await page.keyboard.type("Discarded keyboard rename");

  const cancelConcept = page.getByRole("button", { name: "CANCEL" });
  await tabTo(page, cancelConcept);
  await page.keyboard.press("Enter");
  await expect(editConcept).toBeFocused();

  const archiveConcept = page.getByRole("button", { name: "Archive Keyboard QA concept" });
  await tabTo(page, archiveConcept);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept archived");
  const restoreConcept = page.getByRole("button", { name: "Restore Keyboard QA concept" });
  await tabTo(page, restoreConcept);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept restored");

  await tabTo(page, conceptSearch);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  const moveSecondConceptUp = page.getByRole("button", { name: "Move HTF FVG up" });
  await tabTo(page, moveSecondConceptUp);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept order saved.");
  const moveSecondConceptDown = page.getByRole("button", { name: "Move HTF FVG down" });
  await tabTo(page, moveSecondConceptDown);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept order saved.");
  const orderedConcepts = page.locator(".catalog-entity-title strong");
  await expect(orderedConcepts.nth(0)).toHaveText("Bias determined (W/D structure)");
  await expect(orderedConcepts.nth(1)).toHaveText("HTF FVG");
  await expect(orderedConcepts.nth(2)).toHaveText("HTF Swing");

  await tabTo(page, conceptTab);
  await page.keyboard.press("ArrowRight");
  const playbookTab = page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ });
  await expect(playbookTab).toBeFocused();
  await expect(playbookTab).toHaveAttribute("aria-selected", "true");

  const editPlaybook = page.getByRole("button", { name: "Edit Playbook 1 - Reversal Setup" });
  await tabTo(page, editPlaybook);
  await page.keyboard.press("Enter");
  const playbookName = page.getByRole("textbox", { name: "Playbook name" });
  await expect(playbookName).toBeFocused();

  const conceptCheckbox = page.getByRole("checkbox", { name: /CHoCH on m15/ });
  await tabTo(page, conceptCheckbox);
  await page.keyboard.press("Space");
  await expect(conceptCheckbox).toBeChecked();
  const cancelPlaybook = page.getByRole("button", { name: "CANCEL" });
  await tabTo(page, cancelPlaybook);
  await page.keyboard.press("Enter");
  await expect(editPlaybook).toBeFocused();
  await expect(conceptCheckbox).not.toBeChecked();

  const archivePlaybook = page.getByRole("button", { name: "Archive Playbook 1 - Reversal Setup" });
  await tabTo(page, archivePlaybook);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Playbook archived");
  const restorePlaybook = page.getByRole("button", { name: "Restore Playbook 1 - Reversal Setup" });
  await tabTo(page, restorePlaybook);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Playbook restored");

  await tabTo(page, playbookTab);
  await page.keyboard.press("ArrowLeft");
  await expect(conceptTab).toBeFocused();
  const archiveTestConcept = page.getByRole("button", { name: "Archive Keyboard QA concept" });
  await tabTo(page, archiveTestConcept);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toContainText("Concept archived");
});
