import { test, expect } from "./support/fixtures.ts";
test("Identify a measured groove, switch language and check width without claiming full compliance", async ({
  page,
}) => {
  await page.goto("/tools/seeger-grooves?rev0=20&kind=as&d=20");
  await expect(page.getByRole("link", { name: /Mogelijke ring.*DSH-21/ })).toBeVisible();
  await page.locator("#circlip-kind").selectOption("boring");
  await expect(page.getByRole("link", { name: /Mogelijke ring.*DHO-19/ })).toBeVisible();
  await page.locator("#circlip-kind").selectOption("as");
  await page.getByRole("button", { name: "Groef controleren" }).click();
  await page.locator("#circlip-d2").fill("18,87");
  await page.locator("#circlip-b").fill("1,29");
  await expect(page.getByText(/Te smal/)).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText(/Too narrow/)).toBeVisible();
  await page.locator("#circlip-b").fill("1.3");
  await expect(page.getByText(/Only the minimum checked/)).toBeVisible();
  await page.locator("#circlip-b").fill("12");
  await expect(page.getByText(/Only the minimum checked/)).toBeVisible();
  await expect(page.getByText(/No upper limit is known.*axial play/)).toBeVisible();
  await page.getByRole("button", { name: "Identify circlip" }).click();
  await expect(page.getByRole("link", { name: /Candidate.*DSH-20/ })).toBeVisible();
  await expect(page.getByText(/Only the minimum checked/)).toBeVisible();
  await page.getByRole("button", { name: /Check groove/ }).click();

  await page.locator("#circlip-d2").fill("19.001");
  await expect(page.getByText(/Outside range/)).toBeVisible();
});
