import { test, expect } from "./support/fixtures.ts";

for (const [prefix, name] of [
  ["", "Werkplaats"],
  ["/en", "Workshop"],
] as const) {
  test(`${name} opens from the main navigation in the selected language`, async ({
    page,
    consoleErrors,
  }) => {
    await page.goto(`${prefix}/toolkit`, { waitUntil: "networkidle" });
    const navigation = page.locator("#navigation");
    if (!(await navigation.isVisible())) await page.locator(".menu-button").click();
    await navigation.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(`${prefix}/workshop`);
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1, name, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("contentinfo").getByRole("link", { name, exact: true }),
    ).toHaveAttribute("href", `${prefix}/workshop`);
    expect(consoleErrors).toEqual([]);
  });
}

test("all tasks opens M8 in place and the full tool keeps the chosen size", async ({ page }) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await expect(page.locator(".workshop-task-line a")).toHaveCount(0);
  await page.getByRole("searchbox").fill("M8");
  await expect(page.locator(".workshop-task")).toHaveCount(1);
  await page.getByRole("button", { name: /Boren & tappen Welke/ }).press("Enter");
  await expect(page).toHaveURL(/\/workshop\?.*thread=8\b/);
  const lookup = page.locator(".workshop-lookup");
  await expect(lookup.getByRole("combobox")).toHaveValue("8");
  await expect(lookup.getByRole("status").locator("dd")).toHaveText(["6,8 mm", "9 mm", "1,25 mm"]);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/workshop\?.*thread=8\b/);
  await expect(lookup.getByRole("status")).toContainText(/6\.80?\s*mm/);
  await lookup.locator('a[href*="/calculators/threads"]').click();
  await expect(page.locator("#threads-thread")).toHaveValue("8");
});

test("22 mm is included in the smaller key range and invalid input clears the handoff", async ({
  page,
}) => {
  await page.goto("/workshop?mode=keyways&keyD=22", { waitUntil: "networkidle" });
  const lookup = page.locator(".workshop-lookup");
  const diameter = lookup.getByLabel("Asdiameter (mm)");
  const result = lookup.getByRole("status");
  await expect(diameter).toHaveValue("22");
  await expect(result).toContainText(/6\s*×\s*6\s*mm/);
  await diameter.fill("23");
  await expect(result).toContainText(/8\s*×\s*7\s*mm/);
  await page.getByRole("button", { name: /Passingen Welke/ }).press("Space");
  await expect(page.locator(".workshop-lookup")).toHaveCount(1);
  await page.getByRole("button", { name: /Spiebanen Hoe/ }).press("Enter");
  await expect(diameter).toHaveValue("23");
  await diameter.fill("-1");
  await expect(diameter).toHaveAttribute("aria-invalid", "true");
  await expect(result.locator("dl")).toHaveCount(0);
  await expect(diameter).toHaveAccessibleDescription(/7.*110 mm/);
  await expect(lookup.getByRole("link")).toHaveCount(0);
});

test("25 H7 prefills fit and fits within narrow viewport without overflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/en/workshop?mode=fits&fitD=20&fit=H7%2Fh6", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("25 H7");
  await page.getByRole("button", { name: /Fits What/ }).click();
  const lookup = page.locator(".workshop-lookup");
  await expect(lookup.getByRole("button", { name: "Hole", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(lookup.getByLabel("Tolerance class")).toHaveValue("H7");
  await expect(lookup.getByRole("status")).toContainText(/25(?:\.000)?\s*[…–-]\s*25\.021\s*mm/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await lookup.getByRole("link").click();
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
});

test("fits accepts the shaft, nominal and class from an empty card", async ({ page }) => {
  await page.goto("/workshop?mode=fits", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByRole("button", { name: "As", exact: true }).click();
  await card.getByLabel("Nominale maat (mm)").fill("25");
  await card.getByLabel("Tolerantieklasse").selectOption("h6");
  await expect(card.getByRole("status")).toContainText("24,987 – 25,000 mm");
});

test("fits shows only classes for the selected part and preserves their case in search", async ({
  page,
}) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("25 h6");
  await page.getByRole("button", { name: /Passingen Welke/ }).click();
  const card = page.locator(".workshop-lookup");
  const grade = card.getByLabel("Tolerantieklasse");
  await expect(card.getByRole("button", { name: "As", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(grade).toHaveValue("h6");
  await expect(card.getByRole("status")).toContainText("24,987 – 25,000 mm");
  await card.getByRole("button", { name: "Gat", exact: true }).click();
  await expect(grade.getByRole("option", { name: "h6", exact: true })).toHaveCount(0);
  await expect(grade).toHaveValue("");
  await expect(card.getByRole("status")).not.toContainText("24,987");
  await grade.selectOption("H7");
  await expect(card.getByRole("status")).toContainText("25,000 – 25,021 mm");
});

test("only selected quick cards persist and can be reordered without touching toolkit favorites", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("mechify.favorites"))
      localStorage.setItem("mechify.favorites", '["bearing-fits"]');
  });
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Favorieten", exact: true }).click();
  await expect(page.getByRole("group", { name: "Vastgezette snelkaarten" })).toHaveCount(0);
  await page.getByRole("button", { name: "Kies je snelkaarten" }).click();
  for (const name of [
    "Boren & tappen",
    "Toerental",
    "Passingen",
    "Maat controleren",
    "Spiebanen",
  ]) {
    await page.getByRole("checkbox", { name, exact: true }).check();
  }
  await page.getByRole("checkbox", { name: "Conushoek", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "al vijf favorieten" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Conushoek" })).not.toBeChecked();
  await page.getByRole("button", { name: "Omhoog: Toerental" }).click();
  await page.getByRole("checkbox", { name: "Maat controleren" }).uncheck();
  await page.getByRole("button", { name: "Klaar met kiezen" }).click();
  const group = page.getByRole("group", { name: "Vastgezette snelkaarten" });
  await expect(group.getByRole("button")).toHaveText([
    "Toerental",
    "Boren & tappen",
    "Passingen",
    "Spiebanen",
  ]);
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("group", { name: "Pinned quick cards" }).getByRole("button"),
  ).toHaveText(["Spindle speed", "Drilling & tapping", "Fits", "Keyways"]);
  expect(await page.evaluate(() => localStorage.getItem("mechify.favorites"))).toBe(
    '["bearing-fits"]',
  );
  await page.getByRole("button", { name: "All tasks", exact: true }).click();
  await page.getByRole("button", { name: "Favorite: Taper angle" }).click();
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(
    page
      .getByRole("group", { name: "Pinned quick cards" })
      .getByRole("button", { name: "Taper angle" }),
  ).toBeVisible();
});

test("favorite thread size stays in favorites on an implicit default view", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("mechify.workshop.quick-favorites.v1", '["threads"]'),
  );
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByLabel("Draadmaat").selectOption("10");
  await expect(page.getByRole("button", { name: "Favorieten", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#workshop-result")).toContainText("8,5 mm");
  const bounds = await page.locator("#workshop-result").boundingBox();
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
});

test("inline spindle and measurement cards replace stale results on invalid input", async ({
  page,
}) => {
  await page.goto("/workshop?mode=rpm", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByLabel("Diameter (mm)", { exact: true }).fill("10");
  await card.getByLabel("Snijsnelheid (m/min)").fill("100");
  await expect(card.getByRole("status")).toContainText("3183,1 rpm");
  const full = card.getByRole("link");
  await expect(full).toHaveAttribute("href", "/calculators/machining?d=10&vc=100");
  await card.getByLabel("Diameter (mm)", { exact: true }).fill("0");
  await expect(card.getByRole("status")).not.toContainText("rpm");
  await page.getByRole("button", { name: /Maat controleren Valt/ }).click();
  const tolerantie = card.getByLabel("Tolerantieklasse");
  await tolerantie.selectOption("H7");
  const measured = card.getByLabel("Gemeten maat (mm)");
  const result = card.getByRole("status");
  const confirm25 = card.getByRole("button", { name: "Bevestig Ø25 mm", exact: true });
  await measured.fill("25,021");
  await expect(result).not.toContainText("Binnen grensmaten");
  await expect(result).not.toContainText("25,021 mm");
  await confirm25.click();
  await expect(result).toContainText("Binnen grensmaten");
  await expect(result).toContainText("25,000 – 25,021 mm");
  await measured.fill("25,021001");
  await expect(result).not.toContainText("Binnen grensmaten");
  await confirm25.click();
  await expect(result).toContainText("Boven de bovengrens");
  await measured.fill("24,999");
  await confirm25.click();
  await expect(result).toContainText("Onder de ondergrens");
  await tolerantie.selectOption("h6");
  await expect(result).not.toContainText("Onder de ondergrens");
  await confirm25.click();
  await expect(result).toContainText("24,987 – 25,000 mm");
  await expect(result).toContainText("Binnen grensmaten");
  await tolerantie.selectOption("JS7");
  await confirm25.click();
  await expect(result).toContainText("24,9895 – 25,0105 mm");
  await measured.fill("2");
  await tolerantie.selectOption("p6");
  await card.getByRole("button", { name: "Bevestig Ø2 mm", exact: true }).click();
  await expect(result).toContainText("Geen betrouwbare grensmaten");
  await expect(result).not.toContainText("Binnen grensmaten");
});

test("measurement suggestion is editable and no result is shown until drawing size is confirmed", async ({
  page,
}) => {
  await page.goto("/workshop?mode=measure", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const result = card.getByRole("status");
  await card.getByLabel("Gemeten maat (mm)").fill("25,018");
  await card.getByLabel("Tolerantieklasse").selectOption("H7");
  await expect(result).toContainText("Bevestig eerst");
  await card.getByRole("button", { name: "Andere maat" }).click();
  await card.getByLabel("Nominale maat (mm)").fill("25,02");
  await expect(result).not.toContainText("Onder de ondergrens");
  await card.getByRole("button", { name: "Bevestig nominale maat" }).click();
  await expect(result).toContainText("Onder de ondergrens");
  await expect(result).toContainText("25,020 – 25,041 mm");
  await card.getByRole("button", { name: "Wijzig maat" }).click();
  await card.getByLabel("Nominale maat (mm)").fill("0");
  await expect(card.getByRole("button", { name: "Bevestig nominale maat" })).toBeDisabled();
  await expect(result).not.toContainText("Onder de ondergrens");
});

test("conus card shows the half-angle and transfers all three dimensions", async ({ page }) => {
  await page.goto("/en/workshop?mode=taper", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByLabel("Large diameter (mm)").fill("40");
  await card.getByLabel("Small diameter (mm)").fill("20");
  await card.getByLabel("Axial length (mm)").fill("80");
  await expect(card.getByRole("status")).toContainText("7.125°");
  await expect(card.getByRole("link")).toHaveAttribute(
    "href",
    "/en/calculators/taper?large=40&small=20&length=80",
  );
});
