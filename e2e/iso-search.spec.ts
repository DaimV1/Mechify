import { test, expect } from "./support/fixtures.ts";

test("ISO 2768 legacy search separates linear limits and preserves selection", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/iso-2768?len=30&rev0=0,2&lc=c#main", { waitUntil: "networkidle" });
  const max = page.locator("#iso2768-deviation");
  const size = page.locator("#iso2768-size");
  await expect(page.locator("#iso2768-leg")).toHaveCount(0);
  await expect(page.locator("#iso2768-geo-class")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Bekijk klasse/ })).toHaveCount(2);
  await expect(page.getByText("m — middel · ±0,2 mm · 29,8 … 30,2 mm")).toBeVisible();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(max).toHaveValue("0,2");
  await expect(page.getByText("m — medium · ±0.2 mm · 29.8 … 30.2 mm")).toBeVisible();
  await page.getByRole("button", { name: "Copy result", exact: true }).click();
  const copy = await page.evaluate(() => navigator.clipboard.readText());
  expect(copy).toContain("WITHDRAWN STANDARD: ISO 2768-1:1989");
  expect(copy).not.toContain("Run-out");
  await size.fill("30.001");
  await expect(page.getByRole("button", { name: /View class/ })).toHaveCount(1);
  await page.getByRole("button", { name: "View class f" }).click();
  await expect(page.locator("#iso2768-linear-class")).toHaveValue("f");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#iso2768-linear-class")).toHaveValue("f");
  await expect(page.locator("#iso2768-leg")).toHaveValue("30");
  await page.getByRole("button", { name: "Find a class" }).click();
  await expect(max).toHaveValue("0,2");
  expect(new URL(page.url()).hash).toBe("#main");
});
test("ISO 2768 search excludes unavailable classes and out-of-range sizes", async ({ page }) => {
  await page.goto("/en/tools/iso-2768?mode=search&rev0=10&d=4000", { waitUntil: "networkidle" });
  const max = page.locator("#iso2768-deviation");
  const size = page.locator("#iso2768-size");
  const matches = page.getByRole("button", { name: /View class/ });
  await expect(matches).toHaveCount(3);
  await expect(page.getByRole("button", { name: "View class f" })).toHaveCount(0);
  await size.fill("4000.1");
  await expect(matches).toHaveCount(0);
  await size.blur();
  await expect(size).toHaveAttribute("aria-invalid", "true");
  await expect(size).toHaveAccessibleDescription(/Table 1 ends at 4000 mm/);
  await size.fill("0.5");
  await expect(matches).toHaveCount(3);
  await expect(page.getByRole("button", { name: "View class v" })).toHaveCount(0);
  await max.fill("");
  await max.pressSequentially("0.04999");
  await expect(max).toHaveValue("0.04999");
  await expect(page.getByText(/No class meets/)).toBeVisible();
  await max.fill("-1");
  await max.blur();
  await expect(max).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Copy result", exact: true })).toHaveCount(0);
});
