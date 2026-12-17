import { test, expect } from "./support/fixtures.ts";

test("Fit search includes both boundaries and preserves interference through selection and reload", async ({
  page,
}) => {
  await page.goto("/tools/fit-tolerances?d=25&rev0=0&rev1=34#main");
  const panel = page.locator("section").filter({ has: page.locator("#fit-diameter") });
  await expect(panel.locator("#fit-select")).toHaveCount(0);
  const matches = panel.locator("li").filter({ has: page.getByRole("button") });
  await expect(matches).toHaveCount(1);
  await expect(matches).toContainText("H7/h6 · 0 … 34 µm");
  await expect(matches).toContainText("Gat H7 · 25,000 … 25,021 mm");
  await expect(matches).toContainText("As h6 · 24,987 … 25,000 mm");
  await page.locator("#fit-max").fill("");
  await page.locator("#fit-max").pressSequentially("33,99");
  await expect(page.locator("#fit-max")).toHaveValue("33,99");
  await expect(panel.getByText(/Geen beschikbare/)).toBeVisible();
  await page.locator("#fit-max").fill("-1");
  await expect(page.locator("#fit-max")).toHaveAttribute("aria-invalid", "true");
  await page.locator("#fit-min").fill("-35");
  await page.getByRole("button", { name: "English" }).click();
  await expect(matches).toContainText("H7/p6 · -35 … -1 µm");
  await expect(matches).toContainText("Shaft p6 · 25.022 … 25.035 mm");
  await panel.getByRole("button", { name: /View fit H7\/p6/ }).click();
  await expect(page.locator("#fit-select")).toHaveValue("H7/p6");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#fit-select")).toHaveValue("H7/p6");
  await page.getByRole("button", { name: "Find a fit" }).click();
  await expect(page.locator("#fit-min")).toHaveValue("-35");
  await expect(page.locator("#fit-max")).toHaveValue("-1");
  expect(new URL(page.url()).hash).toBe("#main");
});
test("Fit search excludes disputed and unavailable bands", async ({ page }) => {
  await page.goto("/tools/fit-tolerances?mode=clearance&d=3&rev0=-500&rev1=500");
  const p6 = page.getByRole("button", { name: /Bekijk passing H7\/p6/ });
  await expect(page.getByRole("button", { name: /Bekijk passing H7\/h6/ })).toBeVisible();
  await expect(p6).toHaveCount(0);
  for (const d of ["3,001", "50"]) {
    await page.locator("#fit-diameter").fill(d);
    await expect(p6).toBeVisible();
  }
  await page.locator("#fit-diameter").fill("50,0001");
  await expect(p6).toHaveCount(0);
  await expect(page.getByText("Gat H7 · 50,0001 … 50,0301 mm")).toHaveCount(2);
  await page.locator("#fit-min").fill("invalid");
  await expect(page.locator("#fit-min")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: /Bekijk passing/ })).toHaveCount(0);
});
