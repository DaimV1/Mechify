import { expect, test } from "@playwright/test";
test("cylinder solves bore, force and pressure with efficiency and direction", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en/calculators/pneumatic-cylinder?f=450&p=6&eta=0.9");
  const first = page.locator('dl[aria-live="polite"] dd').first();
  await expect(first).toHaveText("Ø40 mm");
  await page.locator("#pneu-mode").selectOption("pressure");
  await page.locator("#pneu-bore").fill("32");
  await page.locator("#pneu-rod").fill("12");
  await page.locator("#pneu-dir").selectOption("retract");
  await expect(first).toHaveText("7.2343 bar");
  await page.getByRole("button", { name: "Copy result", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("450 N at 7.2343 bar");
  await page.reload();
  await expect(first).toHaveText("7.2343 bar");
  await page.locator("#pneu-mode").selectOption("force");
  await expect(first).toHaveText("450 N");
  await page.locator("#pneu-dir").selectOption("extend");
  await page.locator("#pneu-pressure").fill("6");
  await expect(first).toHaveText("434.29 N");
});
