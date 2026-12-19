import { test, expect } from "./support/fixtures.ts";

test.use({ hasTouch: true });

for (const locale of ["en", "nl"]) {
  test("direct drawing controls focus only editable fields (" + locale + ")", async ({ page }) => {
    const root = (locale === "en" ? "/en" : "") + "/calculators/";
    const edit = locale === "en" ? /^Edit / : /^Bewerk /;
    const figure = page.locator("figure.direct-drawing");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(root + "bearing-life?C=12&P=3", { waitUntil: "networkidle" });
    const rows = figure.locator("button");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toHaveAccessibleName(edit);
    await rows.first().tap();
    await expect(page.locator("#bearing-life-P")).toBeFocused();
    await rows.last().press("Space");
    await expect(page.locator("#bearing-life-C")).toBeFocused();
    await page.locator("#bearing-life-C").fill("24");
    await expect(figure.locator(".direct-scale > div").first()).toHaveCSS(
      "transition-duration",
      "0s",
    );

    await page.goto(root + "bolted-joint?fv=20&fz=2&phi=0.2&fa=10", { waitUntil: "networkidle" });
    await expect(rows).toHaveCount(1);
    await expect(rows).toHaveAccessibleName(edit);
    await rows.press("Enter");
    await expect(page.locator("#bolted-joint-fkreq")).toBeFocused();

    await page.goto(root + "shaft-diameter?t=50&tau=40&d=20&do=40&di=20", {
      waitUntil: "networkidle",
    });
    await expect(rows).toHaveCount(3);
    await rows.first().click();
    await expect(page.locator("#shaft-d-check")).toBeFocused();
    const section = figure.last().locator("svg");
    await section.getByText("T", { exact: true }).tap();
    await expect(page.locator("#shaft-torque")).toBeFocused();
    await section.getByText(/^D$/).click();
    await expect(page.locator("#shaft-outer")).toBeFocused();
    const inner = section.locator('[aria-controls="shaft-inner"]');
    await expect(inner).toHaveAccessibleName(edit);
    await inner.press("Space");
    await expect(page.locator("#shaft-inner")).toBeFocused();
    await page.locator("#shaft-inner").fill("0");
    await expect(inner).toHaveCount(0);
    await rows.last().tap();
    await expect(page.locator("#shaft-inner")).toBeFocused();
    await page.emulateMedia({ media: "print", reducedMotion: "no-preference" });
    await expect(figure.last().locator(".dimension-hint")).toBeHidden();
    await expect(rows.last()).toBeVisible();
    await expect(section.locator("circle").first()).toHaveCSS("transition-duration", "0s");
  });
}
