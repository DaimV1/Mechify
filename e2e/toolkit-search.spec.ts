import { test, expect } from "./support/fixtures.ts";

test("Toolkit search keeps fast typing, filters, and shared hash on reload", async ({ page }) => {
  await page.goto("/toolkit#main", { waitUntil: "networkidle" });
  const input = page.getByRole("searchbox");
  await input.pressSequentially("zekerring");
  await expect(input).toHaveValue("zekerring");
  await page.getByRole("button", { name: "Maatvoering & verbindingen", exact: true }).click();
  await expect(page).toHaveURL(/toolkit\?q=zekerring&categorie=tools#main$/);
  await page.reload({ waitUntil: "networkidle" });
  await expect(input).toHaveValue("zekerring");
  await expect(page.getByRole("heading", { name: "Seegerringgroef" })).toBeVisible();
  await page.getByRole("button", { name: /Wis filters/ }).click();
  await expect(input).toHaveValue("");
  await expect(page).toHaveURL(/toolkit#main$/);
});
