import { test, expect } from "./support/fixtures.ts";

for (const [path, container] of [
  ["/tools/keyways?d=20", "figure"],
  ["/calculators/drive-power", ".live-schematic"],
  ["/en/calculators/threads", ".design-sheet"],
  ["/calculators/bearing-life?C=12&P=3", ".direct-drawing"],
  ["/en/calculators/beam-deflection?solve=1&inv_offset=250", ".inverse-figure"],
  ["/en/calculators/spring", "figure"],
]) {
  test(`blueprint remains fully drawn with reduced motion and in print on ${path}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const drawing = page.locator(container + " svg.tool-blueprint").first();
    await expect(drawing).toBeVisible();
    await expect(drawing).toHaveCSS("background-image", /image\/svg/);
    await expect(drawing).toHaveCSS("mask-image", "none");
    const profile = drawing.locator(".bp-profile").first();
    await expect(profile).toHaveAttribute("pathLength", "1");
    await expect(profile).toHaveCSS("stroke-dasharray", "none");
    await expect(profile).toHaveCSS("animation-name", "none");
    await page.emulateMedia({ media: "print", reducedMotion: "no-preference" });
    await expect(drawing).toHaveCSS("background-image", "none");
    await expect(profile).toHaveCSS("animation-name", "none");
    await expect(profile).toHaveCSS("stroke-dasharray", "none");
  });
}

test("keyboard focus immediately completes the drawing and preserves dimension links", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Wait for the client-rendered input instead of focusing the prerendered SVG.
  await page.goto("/en/calculators/spring?wire=3.5");
  await expect(page.locator("#spring-wire")).toHaveValue("3.5");
  const drawing = page.locator("svg.advanced-view.tool-blueprint");
  const profile = drawing.locator(".bp-profile").first();
  await expect(profile).toHaveCSS("animation-name", "bp-trace");
  const wire = drawing.locator('[aria-controls="spring-wire"]');
  await wire.focus();
  await expect(wire).toBeFocused();
  await expect(profile).toHaveCSS("animation-duration", "0s");
  await expect(profile).toHaveCSS("stroke-dasharray", "none");
  await expect(wire).toHaveCSS("opacity", "1");
  await page.keyboard.press("Enter");
  await expect(page.locator("#spring-wire")).toBeFocused();
});
