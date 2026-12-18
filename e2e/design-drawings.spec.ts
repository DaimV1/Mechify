import { test, expect } from "./support/fixtures.ts";

for (const [tool, field, change, expected] of [
  ["tolerance-stack", "size0", "70", "Δ = 30 mm"],
  ["material-weight", "length", "2000", "15.7 kg"],
  ["threads", "engagement", "12", "M8 × 1.25"],
  ["profile-selector", "load", "1000", "IPE 100"],
  ["pneumatic-flow", "bore", "60", "Ø60 / Ø20 mm"],
]) {
  test(`design view for ${tool} updates and hides on invalid input`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/calculators/" + tool, { waitUntil: "networkidle" });
    const sheet = page.locator("figure.design-sheet");
    const fieldInput = page.locator("#" + tool + "-" + field);
    if (tool === "threads") {
      await page.locator("#threads-cone").selectOption("on");
      await expect(sheet).toContainText("h = 3.5 mm");
    }
    await fieldInput.fill(change);
    await expect(sheet).toContainText(expected);
    await expect(sheet.getByRole("img")).toBeVisible();
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await fieldInput.fill("");
    await expect(sheet).toHaveCount(0);
  });
}
