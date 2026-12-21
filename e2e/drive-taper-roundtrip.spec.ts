import { expect, test } from "./support/fixtures.ts";

test("drive carries the shaft operating point through all three targets and a shared URL", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/calculators/drive-power?mode=torque&p=1,5&n=1500&t=4", {
    waitUntil: "networkidle",
  });
  const result = page.locator(".result-number");
  const tabs = page.locator(".calc-tabs");
  await expect(result).toHaveText("9,549 N·m");
  await tabs.getByText("Vermogen", { exact: true }).click();
  await expect(result).toHaveText("1,5 kW");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(result).toHaveText("1.5 kW");
  await page.getByRole("button", { name: "Copy link" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  // 1500 W at 25 rotations per second gives 30/π N·m.
  expect(Number(new URL(link).searchParams.get("t")?.replace(",", "."))).toBeCloseTo(
    30 / Math.PI,
    13,
  );
  await page.goto(link, { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(result).toHaveText("1.5 kW");
  await tabs.getByText("Torque", { exact: true }).click();
  await expect(page.locator("#drive-power")).toHaveValue("1.5");
  await expect(result).toHaveText("9.549 N·m");
  await tabs.getByText("Power", { exact: true }).click();
  await expect(result).toHaveText("1.5 kW");
  await tabs.getByText("Speed", { exact: true }).click();
  await expect(result).toHaveText("1,500 rpm");
  await page.locator("#drive-power").fill("3");
  await expect(result).toHaveText("3,000 rpm");
  await tabs.getByText("Torque", { exact: true }).click();
  await expect(result).toHaveText("9.549 N·m");
});

test("taper keeps the same geometry across angle conventions, sharing and inverse solves", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/calculators/taper?large=40&small=20&length=80&half=5&full=10", {
    waitUntil: "networkidle",
  });
  const solve = page.locator(".calc-workbench select").first();
  const result = page.locator(".calc-workbench dd").first();
  await expect(result).toHaveText("7,12501635 °");
  await solve.selectOption("length");
  await expect(result).toHaveText("80 mm");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  const half = Number(new URL(link).searchParams.get("half")?.replace(",", "."));
  expect(half).toBeCloseTo(7.125016348901798, 13);
  await page.goto(link, { waitUntil: "networkidle" });
  await page.reload({ waitUntil: "networkidle" });
  await expect(result).toHaveText("80 mm");
  await solve.selectOption("angle");
  await expect(page.getByLabel(/Axial length L \(mm\)/)).toHaveValue("80");
  await expect(result).toHaveText("7.12501635 °");
  await solve.selectOption("length");
  await expect(result).toHaveText("80 mm");
  await page.getByRole("combobox", { name: /Known/ }).selectOption("full");
  await expect(result).toHaveText("80 mm");
  await page.getByLabel(/Included angle 2α \(°\)/).fill("90");
  await expect(result).toHaveText("10 mm");
  await solve.selectOption("small");
  await expect(result).toHaveText("20 mm");
  await solve.selectOption("large");
  await expect(result).toHaveText("40 mm");
  await solve.selectOption("angle");
  await expect(result).toHaveText("45 °");
});

test("inverse rounding at the taper length limit preserves valid input", async ({ page }) => {
  await page.goto("/en/calculators/taper?large=23&small=20&length=1000000", {
    waitUntil: "networkidle",
  });
  const solve = page.locator(".calc-workbench select").first();
  await solve.selectOption("length");
  await solve.selectOption("angle");
  await expect(page.getByLabel(/Axial length L \(mm\)/)).toHaveValue("1000000");
  await expect(page.locator(".calc-workbench dd").first()).toBeVisible();
});
