import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"] as const) {
  test(`shaft drawing follows keyboard input and opens the matching fit (${locale})`, async ({
    page,
    consoleErrors,
  }) => {
    const english = locale === "en";
    await page.goto(english ? "/en" : "/", { waitUntil: "networkidle" });
    const panel = page.locator(".shaft-panel");
    const slider = panel.getByRole("slider", { name: english ? "Shaft diameter" : "Asdiameter" });
    const shaft = panel.locator("circle[data-shaft]");
    await expect(slider).toHaveValue("25");
    const drawing = panel.getByRole("img", { name: /Ø25 H7\/g6/ });
    await expect(drawing).toBeVisible();
    // Container sizing must preserve the full viewBox, including the dimension labels.
    const ratio = await drawing.evaluate((svg) => {
      const { width, height } = svg.getBoundingClientRect();
      return width / height;
    });
    expect(ratio).toBeCloseTo(600 / 345, 2);
    // Ø25 H7 is 0/+21 µm and g6 is −20/−7 µm. Clearance changes at 18 and 30.
    await expect(panel).toContainText("7–41 µm");
    const initialRadius = Number(await shaft.getAttribute("r"));
    expect(initialRadius).toBeGreaterThan(0);
    await slider.press("End");
    await expect(slider).toHaveValue("40");
    await expect(panel).toContainText("9–50 µm");
    await expect
      .poll(async () => Number(await shaft.getAttribute("r")) / initialRadius)
      .toBeCloseTo(40 / 25);
    await slider.press("Home");
    await slider.press("ArrowRight");
    await expect(slider).toHaveValue("17");
    await expect(panel).toContainText("6–35 µm");
    await expect
      .poll(async () => Number(await shaft.getAttribute("r")) / initialRadius)
      .toBeCloseTo(17 / 25);

    const previous = await shaft.elementHandle();
    await panel
      .getByRole("button", { name: english ? "Replay drawing" : "Tekening opnieuw opbouwen" })
      .click();
    await expect.poll(() => previous.evaluate((node) => node.isConnected)).toBe(false);
    await expect(shaft).toBeVisible();
    await expect(slider).toHaveValue("17");

    await page
      .getByRole("button", { name: english ? "Nederlands" : "English", exact: true })
      .click();
    await expect(page.locator("html")).toHaveAttribute("lang", english ? "nl" : "en");
    await expect(panel.getByRole("slider")).toHaveValue("17");
    await panel.locator('a[href*="fit-tolerances"]').click();
    await expect(page).toHaveURL(
      (url) => url.pathname === (english ? "/tools/fit-tolerances" : "/en/tools/fit-tolerances"),
    );
    await expect(page.locator("#fit-diameter")).toHaveValue("17");
    await expect(page.locator("#fit-select")).toHaveValue("H7/g6");
    await page.goBack();
    await expect(panel.getByRole("slider")).toHaveValue("17");
    expect(consoleErrors).toEqual([]);
  });
}

test("reduced motion keeps the drawing readable at narrow widths", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const panel = page.locator(".shaft-panel");
  const diagram = panel.locator("svg[role=img]");
  await expect(diagram).toBeVisible();
  await expect(panel.getByRole("button", { name: "Tekening opnieuw opbouwen" })).toHaveCount(0);
  for (const value of ["16", "40"]) {
    await panel.getByRole("slider").fill(value);
    await expect(panel).toContainText(value === "16" ? "6–35 µm" : "9–50 µm");
    expect(
      await diagram.evaluate(
        (node) =>
          node.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length,
      ),
    ).toBe(0);
    expect(
      await panel.evaluate(
        (node) =>
          node.scrollWidth <= node.clientWidth &&
          document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});
