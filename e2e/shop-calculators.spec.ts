import { test, expect } from "./support/fixtures.ts";

test("G1/4 search opens the matching straight pipe thread with its pitch", async ({ page }) => {
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("G1/4");
  await page.getByRole("button", { name: /Look up thread size What/ }).click();
  const lookup = page.locator(".workshop-lookup");
  await expect(lookup.getByRole("combobox")).toHaveValue("G 1/4");
  await expect(lookup.getByRole("status")).toContainText("19 TPI");
  await lookup.getByRole("link").click();
  await expect(page).toHaveURL(/[?&]pitch=19(&|$)/);
  await expect(page.locator(".calc-workbench")).toContainText(/G\s*1\/4/);
});

test("blind hole check flags excessive reach beyond the usable depth", async ({ page }) => {
  await page.goto("/en/calculators/bolt-length?solve=check&joint=blind&t=20&usable=15", {
    waitUntil: "networkidle",
  });
  const length = page.locator("#bolt-length-length");
  await length.fill("35");
  await expect(page.locator(".calc-workbench")).toContainText("Within the specified length limits");
  await length.fill("35.1");
  await expect(page.locator(".calc-workbench")).toContainText("beyond the usable depth");
});

test("milling feed per tooth accounts for effective teeth and survives language change", async ({
  page,
}) => {
  await page.goto("/calculators/machining?op=mill&speed=rpm&rpm=1200&z=4&feed=rate", {
    waitUntil: "networkidle",
  });
  await page.getByLabel(/Voedingssnelheid vf \(mm\/min\)/).fill("240");
  await expect(page.locator(".calc-workbench dd")).toContainText(["0,05 mm/tand"]);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page.locator(".calc-workbench dd")).toContainText(["0.05 mm/tooth"]);
});

test("bolt circle follows the shifted centre and clears XY positions on fractional counts", async ({
  page,
}) => {
  await page.goto("/en/calculators/bolt-circle?count=4&pcd=100&start=90&x=10&y=20", {
    waitUntil: "networkidle",
  });
  const rows = page.locator(".calc-workbench tbody tr");
  await expect(rows).toHaveCount(4);
  await expect(rows.first().locator("td")).toHaveText(["1", "90", "10", "70"]);
  await page.getByLabel(/Hole count N/).fill("4.1");
  await expect(rows).toHaveCount(0);
});

test("taper length uses half the included angle", async ({ page }) => {
  await page.goto("/en/calculators/taper?solve=length&angle=full&large=40&small=20", {
    waitUntil: "networkidle",
  });
  await page.getByLabel(/Included angle 2α \(°\)/).fill("90");
  await expect(page.locator(".calc-workbench dd").first()).toHaveText("10 mm");
});
