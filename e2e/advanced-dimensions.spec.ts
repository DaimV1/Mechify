import { test, expect } from "./support/fixtures.ts";

for (const [tool, key, solve, always] of [
  ["combined-shaft", "diameter", "diameter", "torque"],
  ["spring", "wire", "wire", "mean"],
  ["weld", "throat", "throat", "load"],
  ["conveyor", "speed", "speed", "payload"],
  ["thermal-expansion", "length", "length", "alpha"],
]) {
  test(`${tool} links dimension symbols only to editable inputs`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/calculators/" + tool, { waitUntil: "networkidle" });
    const view = page.locator("svg.advanced-view");
    const field = page.locator("#" + tool + "-" + key);
    const trigger = view.locator('[aria-controls="' + tool + "-" + key + '"]');
    await expect(trigger).toHaveAccessibleName(/^Edit /);
    await trigger.locator("text").click();
    await expect(field).toBeFocused();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(field).toBeFocused();
    await page.locator("#" + tool + "-mode").selectOption(solve);
    await expect(field).toHaveCount(0);
    await expect(trigger).toHaveCount(0);
    await expect(view).toBeVisible();
    expect(await view.evaluate((svg) => svg.getAnimations({ subtree: true }).length)).toBe(0);
    await page.locator("#" + tool + "-" + always).fill("");
    await expect(view).toHaveCount(0);
  });
}
