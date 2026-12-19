import { test, expect } from "./support/fixtures.ts";

for (const prefix of ["", "/en"]) {
  test(`output torque and chosen solid diameter carry over in ${prefix || "NL"}`, async ({
    page,
  }) => {
    await page.goto(
      prefix + "/calculators/transmission?speed=1500&torque=8,1234567891234&ratio=10&efficiency=92",
      { waitUntil: "networkidle" },
    );
    const size = page.getByRole("link", {
      name: /Size the solid output shaft|Dimensioneer de massieve uitgaande as/,
    });
    const efficiency = page.getByRole("textbox", { name: /Efficiency|Rendement/ });
    await efficiency.fill("101");
    await expect(size).toHaveCount(0);
    await efficiency.fill("0");
    await expect(size).toHaveCount(0);
    await efficiency.fill("92");
    await size.click();
    await expect(page).toHaveURL(
      new RegExp(`^https?://[^/]+${prefix}/calculators/shaft-diameter\\?`),
    );
    await expect(page.locator("#shaft-torque")).toHaveValue("74.73580245993529");
    await expect(page.locator("#shaft-tau-allow")).toHaveValue("");
    const combined = page.getByRole("link", {
      name: /Check the solid shaft for bending|Controleer de massieve as op buiging/,
    });
    await page.locator("#shaft-tau-allow").fill("40");
    await expect(combined).toHaveCount(0);
    for (const invalid of ["0", "1e13", "1e-13"]) {
      await page.locator("#shaft-d-check").fill(invalid);
      await expect(combined).toHaveCount(0);
    }
    await page.locator("#shaft-d-check").fill("24,56789");
    await combined.click();
    await expect(page).toHaveURL(
      new RegExp(`^https?://[^/]+${prefix}/calculators/combined-shaft\\?`),
    );
    await expect(page.locator("#combined-shaft-torque")).toHaveValue("74.73580245993529");
    await expect(page.locator("#combined-shaft-diameter")).toHaveValue("24.56789");
    await expect(page.locator("#combined-shaft-bending")).toHaveValue("");
  });
}
