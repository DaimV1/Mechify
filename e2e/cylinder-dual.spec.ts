import { test, expect } from "./support/fixtures.ts";
test("separate cylinder loads, supply check and explicit stock size selection", async ({
  page,
}) => {
  await page.goto(
    "/en/calculators/pneumatic-cylinder?mode=bore&dir=both&f=450&fr=600&p=6&D=36&d=12&eta=0.9#main",
    { waitUntil: "networkidle" },
  );
  const answer = page.locator('dl[aria-live="polite"] dd').first();
  const mode = page.locator("#pneu-mode");
  await expect(answer).toHaveText("Ø50 mm");
  await mode.selectOption("pressure");
  await expect(page.locator("#pneu-bore")).toHaveValue("36");
  await expect(answer).toHaveText("7.3683 bar");
  await expect(page.getByText(/Insufficient available pressure/)).toBeVisible();
  await page.locator("#pneu-available").fill("8");
  await expect(page.getByText(/Insufficient available pressure/)).toHaveCount(0);
  await page.getByRole("button", { name: "Nederlands", exact: true }).click();
  await expect(page.locator("#pneu-available")).toHaveValue("8");
  await expect(answer).toHaveText("7,3683 bar");
  await mode.selectOption("bore");
  await page.locator("#pneu-pressure").fill("6");
  await page.getByRole("button", { name: /Bereken druk met adviesmaat/ }).click();
  await expect(page.locator("#pneu-bore")).toHaveValue("50");
  await expect(answer).toHaveText("4,042 bar");
  await page.locator("#pneu-return-force").fill("");
  await expect(answer).toHaveCount(0);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#pneu-return-force")).toHaveValue("");
  expect(new URL(page.url()).hash).toBe("#main");
});
test("rapid inverse edits preserve every digit and the fragment after reload", async ({ page }) => {
  await page.goto("/en/calculators/shaft-diameter?solve=1#main", { waitUntil: "networkidle" });
  const d = page.getByRole("textbox", { name: /Outside diameter/ });
  await d.fill("");
  await d.pressSequentially("1234567", { delay: 4 });
  await expect(d).toHaveValue("1234567");
  await expect(page).toHaveURL(/inv_D=1234567#main$/);
  await page.reload({ waitUntil: "networkidle" });
  await expect(d).toHaveValue("1234567");
});
