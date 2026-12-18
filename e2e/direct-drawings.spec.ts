import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"]) {
  test(
    "direct load diagrams react to edits and clear invalid results (" + locale + ")",
    async ({ page, consoleErrors }) => {
      const en = locale === "en";
      const root = (en ? "/en" : "") + "/calculators/";
      const drawing = page.locator("figure.direct-drawing");
      await page.goto(root + "bearing-life?C=12&P=3", { waitUntil: "networkidle" });
      await expect(drawing.locator(".direct-scale > div").first()).toHaveAttribute("style", /25%/);
      await expect(drawing.getByRole("img")).toHaveAccessibleName(
        en ? /Ball bearing/ : /Kogellager/,
      );
      await page.locator("#bearing-type").selectOption("roller");
      await expect(drawing.getByRole("img")).toHaveAccessibleName(
        en ? /Roller bearing/ : /Rollenlager/,
      );
      await page.locator("#bearing-life-P").fill("6");
      await expect(drawing.locator(".direct-scale > div").first()).toHaveAttribute("style", /50%/);
      await page.locator("#bearing-life-P").fill("0");
      await expect(drawing).toHaveCount(0);

      await page.goto(root + "bolted-joint?fv=20&fz=2&phi=0.2&fa=10", { waitUntil: "networkidle" });
      await expect(drawing.locator(".direct-label").first()).toContainText("10 kN");
      await page.locator("#bolted-joint-fa").fill("24");
      await expect(drawing.getByRole("img")).toHaveAccessibleName(
        en ? /Clamping lost/ : /Klemkracht weggevallen/,
      );
      await expect(drawing.locator(".direct-label").first()).toContainText("0 kN");
      await page.locator("#bolted-joint-phi").fill("1.2");
      await expect(drawing).toHaveCount(0);

      await page.goto(root + "shaft-diameter?t=50&tau=40&d=20&do=40&di=20", {
        waitUntil: "networkidle",
      });
      await expect(drawing).toHaveCount(2);
      const radii = await drawing
        .last()
        .locator("circle")
        .evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute("r"))));
      expect(radii[1] / radii[0]).toBeCloseTo(0.5);
      await page.locator("#shaft-inner").fill("40");
      await expect(drawing).toHaveCount(1);
      await page.locator("#shaft-torque").fill("");
      await expect(drawing).toHaveCount(0);
      expect(consoleErrors).toEqual([]);
    },
  );
}
