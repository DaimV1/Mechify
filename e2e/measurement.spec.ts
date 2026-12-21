import { test, expect } from "./support/fixtures.ts";

test("25 H7 keeps the drawing size and measured value through to uncertainty analysis", async ({
  page,
}) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("25 H7");
  await page.getByRole("button", { name: /Passingen Welke/ }).click();
  const card = page.locator(".workshop-lookup");
  await card.locator('a[href*="mode=measure"]').click();
  await card.getByLabel("Gemeten maat (mm)").fill("25,021");
  await card.locator('a[href*="/calculators/measurement"]').click();
  await expect(page.locator("#measurement-mode")).toHaveValue("H7");
  await expect(page.locator("#measurement-shaft")).toHaveCount(0);
  const reading = page.locator("#measurement-value");
  const result = page.locator(".calc-workbench");
  await expect(reading).toHaveValue(/^25[.,]021$/);
  await expect(result).toContainText("Binnen maatgrenzen");
  await page.locator("#measurement-u").fill("2");
  await expect(result).toContainText("Onbeslist");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(result).toContainText("Inconclusive");
  await reading.fill("25.024");
  await expect(result).toContainText("Outside limits");
  await page.locator("#measurement-d").fill("3151");
  await expect(result).not.toContainText("Outside limits");
});

test("pair search shows both sets of limits and opens the same fit for measurement", async ({
  page,
}) => {
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("28 H7/h6");
  await page.getByRole("button", { name: /Fits What/ }).click();
  const lookup = page.locator(".workshop-lookup");
  await expect(lookup).toContainText("28.021");
  await expect(lookup).toContainText("27.987");
  await expect(lookup.locator('a[href*="/fit-tolerances"]')).toHaveAttribute("href", /fit=H7%2Fh6/);
  await lookup.locator('a[href*="/calculators/measurement"]').click();
  await expect(page.locator("#measurement-d")).toHaveValue("28");
  await expect(page.locator("#measurement-mode")).toHaveValue("H7/h6");
  await page.locator("#measurement-value").fill("28.005");
  await page.locator("#measurement-shaft").fill("27.992");
  const result = page.locator(".calc-workbench");
  await expect(result).toContainText(/0\.0130*\s*mm/);
  await page.locator("#measurement-u").fill("14");
  await expect(result).toContainText("Inconclusive with U");
});

test("roughness search handles decimal commas, equality and parameter changes", async ({
  page,
}) => {
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox");
  const lookup = page.locator(".workshop-lookup");
  await search.fill("Rz 6.3");
  await search.press("Enter");
  await expect(page.locator("#workshop-rough-param")).toHaveValue("Rz");
  await expect(page.locator("#workshop-rough-limit")).toHaveValue("6.3");
  await search.fill("Ra 1,6");
  await search.press("Enter");
  await expect(page.locator("#workshop-rough-param")).toHaveValue("Ra");
  await page.locator("#workshop-rough-measured").fill("1.6");
  await expect(lookup).toContainText("At or below limit");
  await lookup.locator('a[href*="/calculators/roughness"]').click();
  const reading = page.locator("#roughness-measured");
  const result = page.locator(".shop-results");
  await expect(result).toContainText(/62\.992\d* µin/);
  await expect(reading).toHaveValue("1.6");
  await expect(result).toContainText("At or below limit");
  await reading.fill("1.600001");
  await expect(result).toContainText("Above limit");
  await page.locator("#roughness-param").selectOption("Rz");
  await expect(reading).toHaveValue("");
  await expect(result).toHaveCount(0);
});

test("links cannot supply a guessed, missing or ambiguous drawing size", async ({ page }) => {
  for (const suffix of ["", "&d=26&assumed=1", "&d=25.5&d=26"]) {
    await page.goto("/en/calculators/measurement?mode=H7&value=25.510" + suffix, {
      waitUntil: "networkidle",
    });
    await expect(page.locator("#measurement-d")).toHaveValue("");
    await expect(page.locator(".shop-panel [data-report-result]")).toHaveCount(0);
  }
  await page.locator("#measurement-d").fill("25.5");
  const verdict = page.locator(".shop-panel p[data-report-result]");
  await expect(verdict).toContainText("Within limits");
  await expect(verdict).toContainText("without measurement uncertainty");
  await page.locator("#measurement-u").fill("11");
  await expect(verdict).toContainText("Inconclusive");
  await expect(verdict).toContainText("U = 11 µm");
  await page.getByRole("button", { name: "Next part" }).click();
  await expect(page.locator("#measurement-value")).toHaveValue("");
  await expect(page.locator("#measurement-d")).toHaveValue("25.5");
  await expect(page.locator("#measurement-u")).toHaveValue("11");
  await expect(verdict).toHaveCount(0);
});
