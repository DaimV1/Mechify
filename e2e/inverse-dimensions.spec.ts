import { test, expect } from "./support/fixtures.ts";

const cases: [string, string, string[]][] = [
  ["transmission", "ratio", ["n1 n2", "torque"]],
  ["motor-specification", "motor", ["speed power", "traction power"]],
  ["shaft-diameter", "shaft", ["D", "D"]],
  ["buckling", "buckling", ["critical critical effective", "critical critical weak"]],
  ["beam-deflection", "beam", ["L I", "load L", "L I", "line L", "L I", "load L", "L I", "line L"]],
  ["bearing-life", "life", ["P rpm", "rpm", "P rpm", "rpm"]],
  ["bolted-joint", "bolt", ["ext ext residual", "residual"]],
];

test.use({ hasTouch: true });

for (const [route, tool, modes] of cases) {
  for (const [i, mode] of modes.entries()) {
    test(
      route + " inverse mode " + (i + 1) + " focuses editable fields",
      async ({ page, isMobile }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const en = i % 2 === 0;
        await page.goto((en ? "/en" : "") + "/calculators/" + route + "?solve=" + (i + 1));
        const figure = page.locator(".inverse-figure");
        const links = figure.locator("svg [role=button]");
        const keys = mode.split(" ");
        await expect(links).toHaveCount(keys.length);
        for (const [j, key] of keys.entries()) {
          const id = "inverse-" + tool + "-" + key;
          const field = page.locator("#" + id);
          const link = links.nth(j);
          await expect(link).toHaveAttribute("aria-controls", id);
          await expect(link).toHaveAccessibleName(en ? /^Edit / : /^Bewerk /);
          await expect(field).toBeEditable();
          // WebKit can report the SVG origin for Playwright's text bounding box.
          const center = await link.locator("text").evaluate((text) => {
            text.scrollIntoView({ block: "center", behavior: "instant" });
            const rect = text.getBoundingClientRect();
            return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
          });
          if (isMobile) await page.touchscreen.tap(center.x, center.y);
          else await page.mouse.click(center.x, center.y);
          await expect(field).toBeFocused();
          await link.focus();
          await page.keyboard.press((i + j) % 2 ? "Enter" : "Space");
          await expect(field).toBeFocused();
        }
        const fields = page.locator(".inverse-layout input");
        const captions = figure.locator("figcaption button");
        await expect(captions).toHaveCount(await fields.count());
        for (const [j, button] of (await captions.all()).entries()) {
          await button.click();
          await expect(fields.nth(j)).toBeFocused();
        }
      },
    );
  }
}

test("beam motion follows screen preferences and print keeps static values", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/calculators/beam-deflection?solve=1");
  const figure = page.locator(".inverse-figure");
  const load = figure.locator("[data-load-x]");
  await expect(load).toHaveCSS("transition-property", "transform");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(load).toHaveCSS("transition-duration", "0s");
  await page.locator("#inverse-beam-offset").fill("250");
  await expect(load).toHaveAttribute("data-load-x", "110");
  await page.emulateMedia({ media: "print", reducedMotion: "no-preference" });
  await expect(load).toHaveCSS("transition-duration", "0s");
  await expect(figure.locator(".dimension-hint")).toBeHidden();
  await expect(figure.locator("figcaption button").first()).toBeHidden();
  await expect(figure.getByText("δ 0,1 mm", { exact: true }).last()).toBeVisible();
});
