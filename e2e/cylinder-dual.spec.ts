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
  expect(Number(await page.locator("#pneu-bore").inputValue())).toBeCloseTo(39.48050918188989, 11);
  await expect(answer).toHaveText("6 bar");
  await page.locator("#pneu-available").fill("5");
  await expect(page.getByText(/Insufficient available pressure/)).toBeVisible();
  await page.locator("#pneu-available").fill("8");
  await expect(page.getByText(/Insufficient available pressure/)).toHaveCount(0);
  await page.getByRole("button", { name: "Nederlands", exact: true }).click();
  await expect(page.locator("#pneu-available")).toHaveValue("8");
  await expect(answer).toHaveText("6 bar");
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

test("theoretical operating point and stock comparison remain separate", async ({ page }) => {
  await page.goto("/en/calculators/pneumatic-cylinder?f=450&p=6&eta=0.9#main", {
    waitUntil: "networkidle",
  });
  const mode = page.locator("#pneu-mode");
  const answer = page.locator('dl[aria-live="polite"] dd').first();
  await expect(answer).toHaveText("Ø40 mm");
  await expect(page.getByText("Ø32.5735 mm")).toBeVisible();
  await expect(page.getByText(/Force margin.*228.58 N/)).toBeVisible();
  await mode.selectOption("force");
  await expect(answer).toHaveText("450 N");
  await expect(page.locator("#pneu-rod")).toHaveValue("16");
  await mode.selectOption("pressure");
  await expect(answer).toHaveText("6 bar");
  await page.locator("#pneu-bore").fill("32");
  await expect(answer).toHaveText("6.217 bar");
  await expect(page.getByText(/Insufficient available pressure/)).toBeVisible();
});

test("retraction retains unlisted rod and bore across reload, language and mode", async ({
  page,
}) => {
  await page.goto(
    "/en/calculators/pneumatic-cylinder?mode=force&dir=retract&D=36&d=11&p=6&eta=0.9#main",
    { waitUntil: "networkidle" },
  );
  const mode = page.locator("#pneu-mode");
  await mode.selectOption("bore");
  await expect(page.getByText("Ø36 mm", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nederlands", exact: true }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("#pneu-rod")).toHaveValue("11");
  await mode.selectOption("pressure");
  expect(Number(await page.locator("#pneu-bore").inputValue())).toBeCloseTo(36, 12);
  await expect(page.locator('dl[aria-live="polite"] dd').first()).toHaveText("6 bar");
  expect(new URL(page.url()).hash).toBe("#main");
});

for (const locale of ["en", "nl"]) {
  test(`exact force and clipboard across 1000 N in ${locale}`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (value: string) => {
            document.body.dataset.clip = value;
          },
        },
      });
    });
    const nl = locale === "nl";
    await page.goto(`${nl ? "" : "/en"}/calculators/pneumatic-cylinder?p=6&eta=0.9`, {
      waitUntil: "networkidle",
    });
    const mode = page.locator("#pneu-mode");
    const result = page.locator('dl[aria-live="polite"] dd').first();
    for (const force of ["999", "1000", "1001", "1"]) {
      await page.locator("#pneu-force").fill(force);
      if (force === "1") {
        await expect(result).toHaveText("Ø8 mm");
        await expect(page.locator("#pneu-rod")).toHaveValue("");
      }
      await mode.selectOption("force");
      if (force === "1") {
        await expect(result).toHaveCount(0);
        await page.locator("#pneu-rod").fill("1");
      }
      await expect(result).toHaveText(force + " N");
      await page
        .getByRole("button", { name: /Copy result|Kopieer resultaat|Copied|Gekopieerd/ })
        .first()
        .click();
      const clip = await page.locator("body").getAttribute("data-clip");
      expect(clip).toContain(
        (nl
          ? "Rendement η=0,9: effectieve uittrekkracht "
          : "Efficiency eta=0.9: effective extend force ") +
          force +
          " N",
      );
      await mode.selectOption("pressure");
      await expect(result).toHaveText("6 bar");
      await expect(page.locator("#pneu-force")).toHaveValue(force);
      await mode.selectOption("bore");
      await expect(page.locator("#pneu-pressure")).toHaveValue("6");
    }
  });
}
