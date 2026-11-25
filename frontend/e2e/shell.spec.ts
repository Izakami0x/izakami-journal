import { expect, test } from "@playwright/test";

test("loads the local application shell", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true })
  ).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary navigation" })).toBeVisible();
  await expect(page.getByText("NO JOURNAL DATA HAS BEEN CREATED")).toBeVisible();
});
