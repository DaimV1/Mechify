import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"] as const) {
  const en = locale === "en";
  const prefix = en ? "/en" : "";
  const beam = prefix + "/calculators/beam-deflection";
  const name = en
    ? /Compare sections for this midspan load/
    : /Vergelijk profielen voor deze middenlast/;

  test(`midspan load preserves precision and requires a deflection limit (${locale})`, async ({
    page,
  }) => {
    await page.goto(beam + "?L=1200,5&posA=600,25&f=700,1234567890123&material=aluminium", {
      waitUntil: "networkidle",
    });
    await page.getByRole("link", { name }).click();
    await expect(page.locator("#profile-selector-solve")).toHaveValue("section");
    expect(new URL(page.url()).pathname).toBe(prefix + "/calculators/profile-selector");
    await expect(page.locator("#profile-selector-span")).toHaveValue("1200.5");
    await expect(page.locator("#profile-selector-load")).toHaveValue("700.1234567890123");
    await expect(page.locator("#profile-selector-e")).toHaveValue("70000");
    const limit = page.locator("#profile-selector-limit");
    const copy = page.getByRole("button", {
      name: en ? "Copy result" : "Kopieer resultaat",
      exact: true,
    });
    await expect(limit).toHaveValue("");
    await expect(limit).toHaveAttribute("aria-invalid", "true");
    await expect(copy).toHaveCount(0);
    await limit.fill("2");
    await expect(copy).toBeVisible();
  });

  test(`only valid simply supported central point loads transfer (${locale})`, async ({ page }) => {
    await page.goto(beam + "?L=1200&posA=600&f=700&material=aluminium&allow=2", {
      waitUntil: "networkidle",
    });
    const link = page.getByRole("link", { name });
    await expect(link).toBeVisible();
    for (const [id, invalid, valid] of [
      ["a", "600.000000001", "600"],
      ["force", "0", "700"],
      ["force", "1000000000001", "700"],
      ["allowable", "-1", "2"],
      ["h", "", "100"],
    ]) {
      const field = page.locator("#beam-" + id);
      await field.fill(invalid);
      await expect(link).toHaveCount(0);
      await field.fill(valid);
      await expect(link).toBeVisible();
    }
    await page.locator("#beam-type").selectOption("uitkraging");
    await expect(link).toHaveCount(0);
    await page.locator("#beam-type").selectOption("opgelegd");
    await page.locator("#beam-load-kind").selectOption("verdeeld");
    await expect(link).toHaveCount(0);
    await page.locator("#beam-load-kind").selectOption("puntlast");
    await link.click();
    await expect(page.locator("#profile-selector-limit")).toHaveValue("2");
    // 700 N × (1200 mm)³ / (48 × 70000 N/mm² × 2 mm)
    await expect(page.locator("dd").filter({ hasText: /^180000 mm⁴$/ })).toBeVisible();
  });
}
