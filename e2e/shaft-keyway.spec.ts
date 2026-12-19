import { test, expect } from "./support/fixtures.ts";

for (const prefix of ["", "/en"]) {
  const name = prefix ? /Look up keyway dimensions/ : /Zoek spiebaanmaten/;
  const destination = prefix + "/tools/keyways?d=";

  test(`torsion passes only the chosen solid diameter to keyways (${prefix || "NL"})`, async ({
    page,
  }) => {
    await page.goto(prefix + "/calculators/shaft-diameter?t=50&tau=40&do=40&di=15", {
      waitUntil: "networkidle",
    });
    const link = page.getByRole("link", { name });
    const diameter = page.locator("#shaft-d-check");
    await expect(link).toHaveCount(0);
    for (const d of ["7", "110"]) {
      await diameter.fill(d);
      await expect(link).toHaveAttribute("href", destination + d);
    }
    for (const d of ["6", "111", "22,5", "22.0000000000000001", "bad", ""]) {
      await diameter.fill(d);
      await expect(link).toHaveCount(0);
    }
    await diameter.fill("22,00");
    await expect(link).toHaveAttribute("href", destination + "22");
    await page.locator("#shaft-tau-allow").fill("");
    await expect(link).toHaveCount(0);
    await page.locator("#shaft-tau-allow").fill("40");
    await expect(
      page.getByText(
        prefix
          ? /Dimensions only\. Check the strength/
          : /Alleen maatvoering\. Controleer de sterkte/,
      ),
    ).toBeVisible();
    await link.click();
    await expect(page.locator("#key-diameter")).toHaveValue("22");
    await expect(page.locator("dl")).toContainText("6 × 6");
  });

  test(`combined shaft excludes solved diameters and incomplete results (${prefix || "NL"})`, async ({
    page,
  }) => {
    await page.goto(
      prefix + "/calculators/combined-shaft?mode=stress&torque=50&bending=20&diameter=22",
      { waitUntil: "networkidle" },
    );
    const link = page.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", destination + "22");
    await page.locator("#combined-shaft-mode").selectOption("diameter");
    await expect(link).toHaveCount(0);
    await page.locator("#combined-shaft-mode").selectOption("stress");
    await page.locator("#combined-shaft-bending").fill("");
    await expect(link).toHaveCount(0);
    await page.locator("#combined-shaft-bending").fill("60");
    await page.locator("#combined-shaft-diameter").fill("22.9");
    await expect(link).toHaveCount(0);
    await page.locator("#combined-shaft-diameter").fill("23");
    await expect(link).toHaveAttribute("href", destination + "23");
    await link.click();
    await expect(page.locator("#key-diameter")).toHaveValue("23");
    await expect(page.locator("dl")).toContainText("8 × 7");
  });
}
