import { test, expect } from "./support/fixtures.ts";
test("global language choice preserves filters and a return visit", async ({ page }) => {
  await page.goto("/toolkit?q=zekerring#main", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Seegerringgroef" })).toBeVisible();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/toolkit\?q=zekerring#main$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/?$/);
  await page.getByRole("button", { name: "Nederlands", exact: true }).click();
  await expect(page).toHaveURL(/:\/\/[^/]+\/$/);
});
