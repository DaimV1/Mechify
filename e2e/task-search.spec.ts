import { test, expect } from "./support/fixtures.ts";
import { TOOL_ROUTES } from "./support/routes.ts";
test("blocked storage allows temporary favorites and warns about language reloads", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["localStorage", "sessionStorage"])
      Object.defineProperty(window, key, {
        get() {
          throw new Error("blocked");
        },
      });
  });
  await page.goto("/toolkit?q=25%20h7", { waitUntil: "networkidle" });
  const card = page.locator(".tool-card");
  await card.getByRole("button").click();
  await page.locator(".filter-favorite").click();
  await expect(page.getByText(/Opslag geblokkeerd/)).toBeVisible();
  await expect(card.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await card.locator("h3 a").click();
  await expect(page.locator("#measurement-mode")).toHaveValue("h7");
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("25 h7");
  await expect(card.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Show non-favorites" }).click();
  await expect(card.getByRole("button")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("searchbox")).toHaveValue("25 h7");
});
test("Toolkit links open the matching dimensions", async ({ page }) => {
  await page.goto("/toolkit", { waitUntil: "networkidle" });
  for (const [term, href] of [
    ["M8", "/calculators/threads?thread=8"],
    ["G1/4", "/calculators/thread-id?od=13.16&pitch=19&unit=tpi&shape=straight"],
    ["25 H7", "/calculators/measurement?mode=H7&d=25"],
    ["Ra 1,6", "/calculators/roughness?param=Ra&limit=1.6"],
    ["zekerring", "/tools/seeger-grooves"],
    [".stp", "/cad/resources?q=STEP"],
  ]) {
    await page.getByRole("searchbox").fill(term);
    await expect(page.locator('.tool-card h3 a[href="' + href + '"]')).toBeVisible();
  }
});
for (const prefix of ["", "/en"])
  test("first mobile input is visible across 35 tools " + prefix, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "390 px viewport");
    test.setTimeout(150000);
    const routes = TOOL_ROUTES.filter((t) => !t.href.startsWith("/cad/"));
    expect(routes.length).toBeGreaterThanOrEqual(35);
    for (const route of routes) {
      await page.goto(prefix + route.href, { waitUntil: "networkidle" });
      const input = page.locator(".calc-workbench :is(input,textarea,select):visible").first();
      await input.waitFor();
      await page.evaluate(() => document.fonts.ready);
      await expect(input, prefix + route.href).toBeInViewport({ ratio: 0.99 });
    }
  });
