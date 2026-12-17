import { test, expect } from "./support/fixtures.ts";

test("Keyway lookup preserves the shaft interval, groove depths and separate inputs", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/keyways?d=22&rev0=8&rev1=7#calculator", { waitUntil: "networkidle" });
  const result = page.locator("dl");
  await expect(page.getByText("Asbereik · 22 < d ≤ 30 mm")).toBeVisible();
  await expect(result).toContainText("4,0 +0,2/0 mm");
  await expect(result).toContainText("3,3 +0,2/0 mm");
  await expect(page.locator("figure")).toContainText("t₂ 3,3 +0,2/0");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page.getByText("Shaft range · 22 < d ≤ 30 mm")).toBeVisible();
  await page.getByRole("button", { name: "Copy result", exact: true }).click();
  const copy = await page.evaluate(() => navigator.clipboard.readText());
  expect(copy).toContain("22 < d ≤ 30 mm");
  expect(copy).toContain("Hub keyway · depth t₂: 3.3 +0.2/0 mm");
  expect(copy).not.toContain("NaN");
  await page.getByRole("button", { name: "Key from shaft" }).click();
  await expect(page.locator("#key-diameter")).toHaveValue("22");
  await expect(result).toContainText("6 × 6 mm");
  await page.locator("#key-diameter").fill("30");
  await expect(result).toContainText("8 × 7 mm");
  await page.getByRole("button", { name: "Shaft range from key" }).click();
  await page.reload({ waitUntil: "networkidle" });
  const height = page.locator("#key-height");
  await expect(height).toHaveValue("7");
  await height.fill("8");
  await expect(page.getByText(/No match in this table/)).toBeVisible();
  await expect(result).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Copy result", exact: true })).toHaveCount(0);
  await expect(page.locator("figure")).not.toContainText("t₂ 3.3");
  await height.fill("-3");
  await height.blur();
  await expect(height).toHaveAttribute("aria-invalid", "true");
  await height.fill("7");
  await expect(result).toContainText("8 × 7 mm");
  expect(new URL(page.url()).hash).toBe("#calculator");
});
