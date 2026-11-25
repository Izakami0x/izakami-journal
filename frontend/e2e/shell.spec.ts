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
  await expect(page.getByText("Bias determined (W/D structure)")).toBeVisible();
  await expect(page.getByText("CHoCH on m15 at/near HTF PD array")).toBeVisible();

  await page.getByRole("tab", { name: /PLAYBOOK LIBRARY/ }).click();
  await expect(page.getByRole("heading", { name: "All playbooks" })).toBeVisible();
  await expect(page.getByText("Playbook 1 - Reversal Setup")).toBeVisible();
  await expect(page.getByText("PB01")).toBeVisible();
  await expect(page.getByText("PB02")).toHaveCount(0);

  await page.getByRole("button", { name: "Edit Playbook 1 - Reversal Setup" }).click();
  await expect(page.getByRole("heading", { name: "Edit playbook" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /CHoCH on m15 at\/near HTF PD array/ })).not.toBeChecked();
});
