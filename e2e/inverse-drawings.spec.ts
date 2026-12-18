import { test, expect } from "./support/fixtures.ts";
test("inverse drawing follows beam support, position, load case and validity", async ({ page }) => {
  await page.goto("/en/calculators/beam-deflection?solve=1&inv_offset=250");
  const figure = page.locator(".inverse-figure");
  const load = figure.locator("[data-load-x]");
  await expect(load).toHaveAttribute("data-load-x", "110");
  const offset = page.getByLabel("Load position from left");
  await offset.fill("1000");
  await expect(figure).toHaveCount(0);
  const mode = page.getByRole("combobox", { name: "Result and load case" });
  await mode.selectOption("5");
  await expect(load).toHaveAttribute("data-load-x", "320");
  await mode.selectOption("8");
  await expect(figure).toContainText("q 1 N/mm");
  await expect(load).toHaveCount(0);
  await expect(figure.getByRole("img")).toHaveAccessibleName(/I · cantilever, UDL/);
});
test("inverse shaft drawing follows hollow section and clears invalid geometry", async ({
  page,
}) => {
  await page.goto("/calculators/shaft-diameter?solve=2&inv_D=40&inv_bore=20");
  const figure = page.locator(".inverse-figure");
  await expect(figure.locator("[data-bore]")).toHaveAttribute("r", "25.5");
  await page.getByLabel("Binnendiameter").fill("40");
  await expect(figure).toHaveCount(0);
});
