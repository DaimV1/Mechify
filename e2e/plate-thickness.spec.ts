import { test, expect } from "./support/fixtures.ts";

test("Sheet thickness filters by leg and known die, keeps separate Z and hole dimensions", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/edges?rev0=15,12&material=rvs&ba_a=60&keep=ok#main", {
    waitUntil: "networkidle",
  });
  const leg = page.locator("#kanten-available");
  const pick = page.getByRole("button", { name: /^(Kies|Select) 3 mm / });
  await expect(page.locator("#kanten-thickness")).toHaveCount(0);
  await expect(pick).toContainText("s ≥ 15,12 mm · w = 20 mm");
  await leg.fill("15,119");
  await expect(pick).toHaveCount(0);
  await leg.fill("100");
  await expect(page.getByRole("button", { name: /^Kies (8|10) mm / })).toHaveCount(0);
  await leg.fill("-2");
  await leg.blur();
  await expect(leg).toHaveAttribute("aria-invalid", "true");
  await leg.fill("");
  await leg.pressSequentially("15,12");
  await expect(pick).toBeVisible();
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(leg).toHaveValue("15,12");
  await expect(pick).toContainText("15.12");
  await page.locator("#kanten-kind").selectOption("scherp");
  await expect(pick).toHaveCount(0);
  await page.locator("#kanten-kind").selectOption("haaks");
  await pick.click();
  await expect(page.locator("#kanten-thickness")).toHaveValue("3");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#kanten-thickness")).toHaveValue("3");
  await expect(page.locator("dl").first()).toContainText("24.75 mm");
  const check = page.locator("details").filter({ hasText: "Additional check:" });
  await check.locator("summary").click();
  const diameter = check.getByLabel("Hole diameter Ø (mm)");
  await diameter.fill("");
  await expect(diameter).toHaveValue("");
  await diameter.fill("6");
  await check.getByLabel(/outside face to hole edge/).pressSequentially("15.12");
  await expect(check.getByText(/^Hole edge outside the minimum/)).toBeVisible();
  await expect(check.locator("dl")).toContainText("18.12 mm");
  const actual = check.getByLabel(/Actual leg length/);
  await actual.fill("21.121");
  await expect(check.getByRole("alert")).toHaveCount(0);
  await actual.fill("21.12");
  await expect(check.getByRole("alert")).toContainText("sheet edge");
  await check.getByRole("button", { name: "Copy result", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("sheet edge");
  await actual.fill("20");
  await expect(check.getByRole("alert")).toContainText("sheet edge");
  await page.getByRole("radio", { name: "Find sheet thickness" }).check();
  await expect(leg).toHaveValue("15,12");
  const url = new URL(page.url());
  expect(url.hash).toBe("#main");
  expect(url.searchParams.get("ba_a")).toBe("60");
  expect(url.searchParams.get("keep")).toBe("ok");
});
