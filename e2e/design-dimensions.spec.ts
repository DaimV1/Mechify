import { test, expect } from "./support/fixtures.ts";

test.use({ hasTouch: true });

for (const [tool, ...keys] of [
  ["tolerance-stack", "size0", "size1", "size2"],
  ["material-weight", "b", "h", "length"],
  ["threads", "thread"],
  ["profile-selector", "load", "span"],
  ["pneumatic-flow", "pressure", "stroke"],
]) {
  test(`${tool} drawing targets editable fields by pointer and keyboard`, async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto((isMobile ? "/en" : "") + "/calculators/" + tool, { waitUntil: "networkidle" });
    const view = page.locator("svg.design-view");
    await expect(view.getByRole("button")).toHaveCount(keys.length);
    for (const key of keys) {
      const id = tool + "-" + key;
      const link = view.locator(`[aria-controls="${id}"]`);
      const field = page.locator("#" + id);
      await expect(link).toHaveAccessibleName(isMobile ? /^Edit / : /^Bewerk /);
      const label = link.locator("text").first();
      if (isMobile) {
        // WebKit can report the SVG origin for Playwright's text bounding box.
        const { x, y } = await label.evaluate((text) => {
          text.scrollIntoView({ block: "center", behavior: "instant" });
          const rect = text.getBoundingClientRect();
          return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        });
        await page.touchscreen.tap(x, y);
      } else await label.click();
      await expect(field).toBeFocused();
      for (const action of ["Enter", "Space"]) {
        await link.focus();
        await page.keyboard.press(action);
        await expect(field).toBeFocused();
      }
    }
    const hit = view.locator(".dimension-hit").first();
    await expect(hit).toHaveCSS("transition-duration", "0s");
    await page.emulateMedia({ media: "print", reducedMotion: "no-preference" });
    await expect(page.locator(".dimension-hint")).toBeHidden();
    await expect(hit).toHaveCSS("transition-duration", "0s");
  });
}

for (const [tool, mode, editable, solved] of [
  ["threads", "drill", "drill", "thread"],
  ["material-weight", "dimension", "b", "length"],
  ["profile-selector", "load", "size", "load"],
]) {
  test(`${tool} does not link a calculated dimension`, async ({ page }) => {
    await page.goto("/en/calculators/" + tool, { waitUntil: "networkidle" });
    await page.locator("#" + tool + "-solve").selectOption(mode);
    const view = page.locator("svg.design-view");
    await expect(view.locator(`[aria-controls="${tool}-${solved}"]`)).toHaveCount(0);
    await view.locator(`[aria-controls="${tool}-${editable}"]`).press("Enter");
    await expect(page.locator("#" + tool + "-" + editable)).toBeFocused();
  });
}
