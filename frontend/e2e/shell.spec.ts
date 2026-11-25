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
