import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"] as const) {
  const nl = locale === "nl";
  const prefix = nl ? "" : "/en";
  const format = (value: string) => (nl ? value.replace(".", ",") : value);
  const copy = { name: nl ? "Kopieer resultaat" : "Copy result", exact: true };

  test(`torsion minimum passes re-entry and preserves reserve direction (${locale})`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${prefix}/calculators/shaft-diameter?t=50&tau=40&d=18.53&do=18.53&di=0`, {
      waitUntil: "networkidle",
    });
    const results = page.locator("dd");
    await expect(results.first()).toHaveText(format("18.54 mm"));
    const drawing = page.locator("figcaption").filter({ hasText: "Minimum Ø" });
    await expect(drawing).toContainText(format("Minimum Ø 18.54 mm"));
    await expect(drawing).toContainText(format("18.53 mm"));
    await expect(results.filter({ hasText: format("0.999") })).toHaveCount(2);
    await page.getByRole("button", copy).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(format("d_min = 18.54 mm"));
    expect(text).toContain(format("R = 0.999"));
    expect(text).toContain(format("R=0.999"));
    await page.locator("#shaft-d-check").fill(format("18.54"));
    await page.locator("#shaft-outer").fill(format("18.54"));
    await expect(results.filter({ hasText: format("1.001") })).toHaveCount(2);
    await expect(page.getByText(/R < 1/)).toHaveCount(0);
  });

  test(`exactly consumed tolerance budget and zero nominal gap (${locale})`, async ({ page }) => {
    await page.goto(
      `${prefix}/calculators/tolerance-stack?solve=budget&budget=0.3&tol0=0.1&tol1=0.2&size0=0.3&size1=0.1&size2=0.2`,
      {
        waitUntil: "networkidle",
      },
    );
    await expect(page.locator("dd").nth(0)).toHaveText("0 mm");
    await expect(page.locator("dd").nth(1)).toHaveText("0 mm");
    await expect(
      page.getByText(nl ? /Er blijft geen tolerantie/ : /No tolerance remains/),
    ).toBeVisible();
    await page.locator("#tolerance-stack-budget").fill("0.2999999999999999");
    await expect(page.locator("dd")).toHaveCount(0);
    await expect(page.getByRole("button", copy)).toHaveCount(0);
  });

  test(`O-ring sizing uses unrounded fill either side of 100% (${locale})`, async ({ page }) => {
    await page.goto(`${prefix}/tools/o-ring-grooves?cord=3.55&sq=30&wf=1.12198616`, {
      waitUntil: "networkidle",
    });
    await expect(page.locator("dl")).toContainText(">100 %");
    await expect(page.getByRole("button", copy)).toHaveCount(0);
    await page.locator("#oring-width").fill("1.1208765");
    await expect(page.locator("dl")).toContainText(format("100.1 %"));
    await expect(page.getByRole("alert")).toContainText(format("100.1%"));
    await expect(page.getByRole("button", copy)).toHaveCount(0);
    await page.locator("#oring-width").fill("1.12201");
    await expect(page.locator("dl")).toContainText("<100 %");
    await expect(page.getByRole("button", copy)).toBeVisible();
  });
}
