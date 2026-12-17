import { test, expect } from "./support/fixtures.ts";

test("Existing O-ring groove checks nominal fill, squeeze limits and old links", async ({
  page,
}) => {
  await page.goto("/tools/o-ring-grooves?cord=3.55&rev0=2,84&rev1=3.48172262745&wf=0#calculator", {
    waitUntil: "networkidle",
  });
  const depth = page.locator("#oring-depth-check");
  const width = page.locator("#oring-width-check");
  await expect(page.locator("#oring-squeeze")).toHaveCount(0);
  await expect(page.locator("dl")).toContainText("100,1 %");
  await expect(page.getByText(/Overvuld/)).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText(/Overfilled/)).toBeVisible();
  await expect(page.locator("dl")).toContainText("100.1 %");
  await width.fill("0");
  await expect(width).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("dl")).toHaveCount(0);
  await width.fill("4.97");
  for (const [type, min, max] of [
    ["statisch", "3.0175", "2.485"],
    ["dynamisch", "3.195", "2.982"],
  ]) {
    await page.getByLabel("Application").selectOption(type);
    await depth.fill("2.48");
    await expect(page.getByText("Squeeze outside the guideline.")).toBeVisible();
    for (const boundary of [min, max]) {
      await depth.fill(boundary);
      await expect(page.getByText("Squeeze outside the guideline.")).toHaveCount(0);
    }
  }
  await depth.fill("3.55");
  await expect(page.getByText("No compression.")).toBeVisible();
  await page.getByRole("button", { name: "Size groove" }).click();
  await expect(page.locator("#oring-width")).toHaveValue("0");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check groove" }).click();
  await expect(depth).toHaveValue("3.55");
  await expect(page.getByText("No compression.")).toBeVisible();
});
