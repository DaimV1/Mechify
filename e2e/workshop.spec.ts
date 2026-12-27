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

test("changing a search clears the previous size before opening the next one", async ({ page }) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox");
  const card = page.locator(".workshop-lookup");
  await search.fill("M8");
  await search.press("Enter");
  await expect(card.getByRole("status")).toContainText("6,8 mm");
  await search.fill("M10");
  await expect(card).toHaveCount(0);
  await search.press("Enter");
  await expect(card.getByRole("status")).toContainText("8,5 mm");
  await expect(card.getByRole("combobox")).toHaveValue("10");
});

test("fine thread sizes are explicitly for cutting taps without a method selector", async ({
  page,
}) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("M8x1");
  await page.getByRole("button", { name: /Boren & tappen Welke/ }).click();
  const card = page.locator(".workshop-lookup");
  const result = card.getByRole("status");
  await expect(card.getByLabel("Draadmaat")).toHaveValue("M8 × 1");
  await expect(result.locator("dd")).toHaveText(["7 mm", "1 mm"]);
  await expect(result).toContainText("snijtap");
  await expect(card.getByRole("button")).toHaveCount(0);
  const size = card.getByLabel("Draadmaat");
  await size.selectOption({ label: "M8 × 0,75" });
  await expect(size).toHaveValue("M8 × 0.75");
  await expect(result.locator("dd")).toHaveText(["7,2 mm", "0,75 mm"]);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(card.getByLabel("Thread size")).toHaveValue("M8 × 0.75");
  await expect(result.locator("dd")).toHaveText(["7.2 mm", "0.75 mm"]);
});

test("legacy form tap links suppress drill sizes and handoffs until explicit confirmation", async ({
  page,
}) => {
  await page.goto("/workshop?mode=threads&thread=8&tapMethod=form", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await expect(card.getByRole("status")).toContainText("vormtap");
  await expect(card.locator("dd, a, details")).toHaveCount(0);
  await card.getByLabel("Draadmaat").selectOption("10");
  await expect(card.locator("dd, a, details")).toHaveCount(0);
  await page.goto("/en/workshop?mode=threads&thread=8&tapMethod=cut&tapMethod=form", {
    waitUntil: "networkidle",
  });
  await expect(card.getByRole("status")).toContainText("form tap");
  await expect(card.locator("dd, a, details")).toHaveCount(0);
  await card.getByRole("button", { name: "Show cutting tap size" }).click();
  await expect(card.getByRole("status")).toContainText("cutting tap");
  await expect(card.getByRole("link", { name: /Calculate drilling speed/ })).toContainText(
    "6.8 mm",
  );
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
  await expect(result).toContainText("Groefbreedte b");
  await expect(lookup).toContainText("as-Ø >17 t/m 22 mm");
  await diameter.fill("23");
  await expect(result).toContainText(/8\s*×\s*7\s*mm/);
  await page.getByRole("button", { name: /Passingen Welke/ }).press("Space");
  await expect(page.locator(".workshop-lookup")).toHaveCount(1);
  await page.getByRole("button", { name: /Spiebanen Hoe/ }).press("Enter");
  await expect(diameter).toHaveValue("23");
  await diameter.fill("-1");
  await expect(diameter).toHaveAttribute("aria-invalid", "true");
  await expect(result.locator("dl")).toHaveCount(0);
  await expect(diameter).toHaveAccessibleDescription(/6.*110 mm/);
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
  await lookup.getByRole("link", { name: /Open the fits tool/ }).click();
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
});

test("rapid decimal input in fits transfers the exact drawing size", async ({ page }) => {
  await page.goto("/en/workshop?mode=fits&fitSide=hole&fitClass=H7", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const nominal = card.getByLabel("Nominal size (mm)");
  await nominal.pressSequentially("25,5");
  await expect(nominal).toHaveValue("25,5");
  await expect(card.getByRole("status")).toContainText("25.500 – 25.521 mm");
  await card.getByRole("link", { name: /Check a measured size/ }).click();
  await expect(nominal).toHaveValue("25.5");
  await card.getByLabel("Measured size (mm)").pressSequentially("25.510");
  await expect(card.getByRole("status")).toContainText("Within limits");
});

test("fits hands a drawing nominal and class to measurement without re-entry", async ({ page }) => {
  await page.goto("/workshop?mode=fits&fitSide=hole&fitClass=H7&fitD=25.02", {
    waitUntil: "networkidle",
  });
  const card = page.locator(".workshop-lookup");
  await card.getByRole("link", { name: /Controleer een gemeten maat/ }).click();
  await expect(card.getByLabel("Tolerantieklasse")).toHaveValue("H7");
  await expect(card.getByLabel("Nominale maat (mm)")).toHaveValue("25.02");
  await card.getByLabel("Gemeten maat (mm)").fill("25,018");
  const result = card.getByRole("status");
  await expect(result).toContainText("Onder de ondergrens");
  await expect(result).toContainText("2 µm onder de ondergrens");
  await expect(result).not.toContainText("aangenomen");
});

test("unknown measured external thread shows indicative matches inline", async ({ page }) => {
  await page.goto("/workshop?mode=thread-id", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByRole("button", { name: "Buitendraad meten" }).click();
  await card.getByLabel("Buiten-Ø (mm)").fill("13,16");
  const detail = card.locator('a[href*="/calculators/thread-id"]');
  await expect(detail).toHaveCount(0);
  await card.getByLabel("Eenheid spoed").selectOption("tpi");
  await card.getByLabel("Gangen per inch (TPI)").fill("19");
  await card.getByLabel("Draadvorm").selectOption("straight");
  await expect(card.getByRole("status")).toContainText("G 1/4 · cilindrisch");
  await expect(card.getByRole("status")).not.toContainText("R 1/4");
  await expect(card.getByRole("status")).toContainText("Indicatie, geen bevestiging");
  await expect(detail).toHaveAttribute("href", /pitch=19/);
  await card.getByLabel("Gangen per inch (TPI)").fill("0");
  await expect(detail).toHaveCount(0);
  await expect(card.getByRole("status")).not.toContainText("G 1/4");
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
    "Toerental boren",
    "Passingen",
    "Maat controleren",
    "Spiebanen",
  ]) {
    await page.getByRole("checkbox", { name, exact: true }).check();
  }
  await page.getByRole("checkbox", { name: "Conushoek", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "al vijf favorieten" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Conushoek" })).not.toBeChecked();
  await page.getByRole("button", { name: "Omhoog: Toerental boren" }).click();
  await page.getByRole("checkbox", { name: "Maat controleren" }).uncheck();
  await page.getByRole("button", { name: "Klaar met kiezen" }).click();
  const group = page.getByRole("group", { name: "Vastgezette snelkaarten" });
  await expect(group.getByRole("button")).toHaveText([
    "Toerental boren",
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
  ).toHaveText(["Drilling speed", "Drilling & tapping", "Fits", "Keyways"]);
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
  await card.getByLabel("Boor-Ø (mm)", { exact: true }).fill("10");
  await card.getByLabel("Snijsnelheid (m/min)").fill("100");
  await expect(card.getByRole("status")).toContainText("3183,1 rpm");
  const full = card.getByRole("link");
  await expect(full).toHaveAttribute(
    "href",
    "/calculators/machining?op=drill&d=10&vc=100&feed=none",
  );
  await card.getByLabel("Boor-Ø (mm)", { exact: true }).fill("0");
  await expect(card.getByRole("status")).not.toContainText("rpm");
  await page.getByRole("button", { name: /Maat controleren Valt/ }).click();
  const tolerantie = card.getByLabel("Tolerantieklasse");
  await tolerantie.selectOption("H7");
  const measured = card.getByLabel("Gemeten maat (mm)");
  const result = card.getByRole("status");
  await card.getByLabel("Nominale maat (mm)").fill("25");
  await measured.fill("25,021");
  await expect(result).toContainText("Binnen grensmaten");
  await expect(result).toContainText("Zonder meetonzekerheid (U)");
  await expect(result).toContainText("25,000 – 25,021 mm");
  await measured.fill("25,021001");
  await expect(result).toContainText("Boven de bovengrens");
  await measured.fill("24,999");
  await expect(result).toContainText("Onder de ondergrens");
  await tolerantie.selectOption("h6");
  await expect(result).toContainText("24,987 – 25,000 mm");
  await expect(result).toContainText("Binnen grensmaten");
  await tolerantie.selectOption("JS7");
  await expect(result).toContainText("24,9895 – 25,0105 mm");
  await card.getByLabel("Nominale maat (mm)").fill("2");
  await measured.fill("2");
  await tolerantie.selectOption("p6");
  await expect(result).toContainText("Geen betrouwbare grensmaten");
  await expect(result).not.toContainText("Binnen grensmaten");
});

test("former spindle favorites migrate to drilling without inserting extra cards", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("mechify.workshop.quick-favorites.v1", '["fits","rpm"]'),
  );
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("group", { name: "Vastgezette snelkaarten" }).getByRole("button"),
  ).toHaveText(["Passingen", "Toerental boren"]);
  await page.getByRole("button", { name: "Alle taken", exact: true }).click();
  await page.getByRole("button", { name: "Favoriet: Toerental frezen", exact: true }).click();
  await page.getByRole("button", { name: "Favorieten", exact: true }).click();
  await expect(
    page.getByRole("group", { name: "Vastgezette snelkaarten" }).getByRole("button"),
  ).toHaveText(["Passingen", "Toerental boren", "Toerental frezen"]);
});

test("drill catalog ignores unknown material and diameter outside the manufacturer table", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/workshop?mode=rpm-drill", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const diameter = card.getByLabel("Boor-Ø (mm)");
  const status = card.getByRole("status");
  await diameter.fill("20");
  await card.getByRole("button", { name: "Fabrikantwaarde", exact: true }).click();
  await expect(status).not.toContainText("rpm");
  await card.getByLabel("Werkstukmateriaal").selectOption("P2.1.Z.AN");
  await expect(status).toContainText("1750,7 rpm");
  await expect(status).toContainText("110 m/min");
  await expect(card.getByRole("link", { name: "Bron: startwaarden Sandvik" })).toHaveAttribute(
    "href",
    /corodrill-870-metric/,
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await diameter.fill("8");
  await expect(status).toContainText("buiten de tabel");
  await expect(status).not.toContainText("rpm");
  await card.getByRole("button", { name: "Handmatig", exact: true }).click();
  await card.getByLabel("Snijsnelheid (m/min)").fill("25");
  await expect(status).toContainText("994,72 rpm");
});

for (const [mode, label, speed, op] of [
  ["rpm-mill", "Effective cutting Ø (mm)", "355", "mill"],
  ["rpm-turn", "Workpiece Ø at the cut (mm)", "405", "turn"],
] as const) {
  test(`${mode} uses its own diameter and keeps the right operation in the full calculator`, async ({
    page,
  }) => {
    await page.goto(`/en/workshop?mode=${mode}`, { waitUntil: "networkidle" });
    const card = page.locator(".workshop-lookup");
    await card.getByLabel(label, { exact: true }).fill("50");
    await card.getByRole("button", { name: "Manufacturer data", exact: true }).click();
    await card.getByLabel("Workpiece material").selectOption("P2.1.Z.AN");
    await expect(card.getByRole("status")).toContainText(`vc ${speed} m/min`);
    await expect(card.getByRole("link", { name: /Open spindle speed and feed/ })).toHaveAttribute(
      "href",
      `/en/calculators/machining?op=${op}&d=50&vc=${speed}&feed=none`,
    );
  });
}

test("drilling calculates the real cutting speed and machine feed from the selected speed step", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/workshop?mode=rpm-drill", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const status = card.getByRole("status");
  await card.getByLabel("Boor-Ø (mm)").fill("20");
  await card.getByRole("button", { name: "Fabrikantwaarde", exact: true }).click();
  await card.getByLabel("Werkstukmateriaal").selectOption("P2.1.Z.AN");
  await expect(status).toContainText("1750,7 rpm");
  await expect(status).not.toContainText("mm/min");
  await card.getByLabel("Ingesteld toerental (rpm)").fill("1600");
  await card.getByRole("button", { name: /Gebruik fabrikantwaarde: 0,32/ }).click();
  await expect(status).toContainText("1600 rpm");
  await expect(status).toContainText("100,53 m/min");
  await expect(status).toContainText("512 mm/min");
  await card.getByLabel("Ingesteld toerental (rpm)").fill("1000");
  await expect(status).toContainText("320 mm/min");
  await expect(status).toContainText("buiten het getoonde tabelbereik");
  await card.getByLabel("Ingesteld toerental (rpm)").fill("0");
  await expect(status).not.toContainText("mm/min");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("milling computes table feed using effective teeth, feed per tooth and actual spindle speed", async ({
  page,
}) => {
  await page.goto("/en/workshop?mode=rpm-mill", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const status = card.getByRole("status");
  await card.getByLabel("Effective cutting Ø (mm)").fill("10");
  await card.getByLabel("Cutting speed (m/min)").fill("100");
  await card.getByLabel("Set spindle speed (rpm)").fill("3000");
  await card.getByLabel("Feed per tooth (mm/tooth)").fill("0.05");
  await expect(status).not.toContainText("mm/min");
  await card.getByLabel("Effective teeth (z)").fill("4");
  await expect(status).toContainText("600 mm/min");
  await expect(status).toContainText("94.25 m/min");
  await expect(card.getByRole("link", { name: /Open spindle speed and feed/ })).toHaveAttribute(
    "href",
    "/en/calculators/machining?op=mill&d=10&speed=rpm&rpm=3000&feed=step&fz=0.05&z=4",
  );
  await card.getByLabel("Effective teeth (z)").fill("4.5");
  await expect(status).not.toContainText("mm/min");
});

test("turning shows actual cutting speed and feed per revolution at chosen rpm", async ({
  page,
}) => {
  await page.goto("/en/workshop?mode=rpm-turn", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByLabel("Workpiece Ø at the cut (mm)").fill("50");
  await card.getByLabel("Cutting speed (m/min)").fill("100");
  await card.getByLabel("Set spindle speed (rpm)").fill("600");
  await card.getByLabel("Feed per revolution (mm/rev)").fill("0.15");
  const result = card.getByRole("status");
  await expect(result).toContainText("90 mm/min");
  await expect(result).toContainText("94.25 m/min");
  await expect(result).toContainText("0.15 mm/rev");
  await expect(card).toContainText("rpm increases at smaller diameters");
});

test("measurement requires a drawing size and preserves it for the next part", async ({ page }) => {
  await page.goto("/workshop?mode=measure", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const result = card.getByRole("status");
  const reading = card.getByLabel("Gemeten maat (mm)");
  const nominal = card.getByLabel("Nominale maat (mm)");
  await reading.fill("25,510");
  await card.getByLabel("Tolerantieklasse").selectOption("H7");
  await expect(nominal).toHaveValue("");
  await expect(result).toContainText("nominale maat van de tekening");
  await expect(result.locator("strong")).toHaveCount(0);
  await expect(card.getByRole("link")).toHaveCount(0);
  await nominal.pressSequentially("25,5");
  await expect(nominal).toHaveValue("25,5");
  await expect(result).toContainText("25,500 – 25,521 mm");
  await expect(result).toContainText("Binnen grensmaten");
  await card.getByRole("button", { name: "Volgend onderdeel" }).click();
  await expect(reading).toHaveValue("");
  await expect(reading).toBeFocused();
  await expect(nominal).toHaveValue("25,5");
  await expect(card.getByLabel("Tolerantieklasse")).toHaveValue("H7");
  await expect(result.locator("strong")).toHaveCount(0);
  await reading.fill("25,522");
  await expect(result).toContainText("Boven de bovengrens");
  await nominal.fill("0");
  await expect(result.locator("strong")).toHaveCount(0);
});

test("conus card shows the half-angle and transfers all three dimensions", async ({ page }) => {
  await page.goto("/en/workshop?mode=taper", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByLabel("Large diameter (mm)").fill("40");
  await card.getByLabel("Small diameter (mm)").fill("20");
  await card.getByLabel("Axial length (mm)").fill("80");
  await expect(card.getByRole("status")).toContainText("7.125°");
  await expect(card.getByRole("status")).toContainText("Included angle: 14.25°");
  await expect(card.getByRole("link")).toHaveAttribute(
    "href",
    "/en/calculators/taper?large=40&small=20&length=80",
  );
});

test("selected catalog feed never falls back to the old manual value between diameter bands", async ({
  page,
}) => {
  await page.goto("/en/workshop?mode=rpm-drill", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const diameter = card.getByLabel("Drill Ø (mm)");
  const feed = card.getByLabel("Feed per revolution (mm/rev)");
  const result = card.getByRole("status");
  await diameter.fill("10");
  await card.getByLabel("Set spindle speed (rpm)").fill("1000");
  await feed.fill("0.1");
  await expect(result).toContainText("100 mm/min");
  await expect(result).toContainText("31.42 m/min");
  await card.getByRole("button", { name: "Manufacturer data", exact: true }).click();
  await card.getByLabel("Workpiece material").selectOption("P2.1.Z.AN");
  await card.getByRole("button", { name: /Use manufacturer feed/ }).click();
  await expect(result).toContainText("180 mm/min");
  await diameter.fill("11.995");
  await expect(card).toContainText("No catalog feed for this diameter");
  await expect(feed).toHaveValue("");
  await expect(result).not.toContainText("mm/min");
  await expect(card.locator('a[href*="/calculators/machining"]')).toHaveCount(0);
});

test("pair transfers each zone independently and U survives next part", async ({ page }) => {
  await page.goto("/en/workshop?mode=fits", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const result = card.getByRole("status");
  await card.getByRole("button", { name: "Hole + shaft" }).click();
  await card.getByLabel("Nominal size (mm)").pressSequentially("25");
  await card.getByLabel("Tolerance class").selectOption("H7/g6");
  await expect(result).toContainText("0.007 – 0.041 mm");
  await card.getByRole("link", { name: /Check hole · H7/ }).click();
  const measured = card.getByLabel("Measured size (mm)");
  const u = card.getByLabel(/Expanded uncertainty/);
  await measured.pressSequentially("25.020");
  await u.fill("2");
  await expect(result).toContainText("Inconclusive");
  await expect(result).toContainText("25.018 – 25.022 mm");
  await expect(card.getByRole("link")).toHaveAttribute("href", /mode=H7&d=25&value=25.02&u=2/);
  await card.getByRole("button", { name: "Next part" }).click();
  await expect(measured).toHaveValue("");
  await expect(u).toHaveValue("2");
  await expect(card.getByLabel("Nominal size (mm)")).toHaveValue("25");
  await measured.fill("25.003");
  await page.getByRole("button", { name: /Fits What/ }).click();
  await card.getByRole("link", { name: /Check shaft · g6/ }).click();
  await expect(card.getByLabel("Tolerance class")).toHaveValue("g6");
  await expect(measured).toHaveValue("");
  await expect(u).toHaveValue("");
  await measured.fill("24.98");
  await expect(result).toContainText("Within limits");
  await page.getByRole("button", { name: "Reset inputs" }).click();
  await expect(card.getByLabel("Nominal size (mm)")).toHaveValue("");
  await expect(measured).toHaveValue("");
  await page.getByRole("button", { name: /Fits What/ }).click();
  await expect(result).toContainText("0.007 – 0.041 mm");
});

test("tap handoff always starts with the latest drill diameter", async ({ page }) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  await page.getByRole("searchbox").fill("M8");
  await page.getByRole("searchbox").press("Enter");
  const card = page.locator(".workshop-lookup");
  const drill = card.getByLabel("Boor-Ø (mm)");
  await card.getByRole("link", { name: /Bereken boortoerental/ }).click();
  await expect(drill).toHaveValue(/^6[.,]8$/);
  await drill.fill("20");
  await page.getByRole("button", { name: /Boren & tappen Welke/ }).click();
  await card.getByLabel("Draadmaat").selectOption("10");
  await card.getByRole("link", { name: /Bereken boortoerental/ }).click();
  await expect(drill).toHaveValue(/^8[.,]5$/);
});

test("keyway boundary and taper ratio stay independent between tasks", async ({ page }) => {
  await page.goto("/workshop?mode=keyways", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const d = card.getByLabel("Asdiameter (mm)");
  await d.fill("30,000");
  await expect(card.getByRole("status")).toContainText("8 × 7");
  await d.fill("");
  await d.pressSequentially("30,001");
  await expect(d).toHaveValue("30,001");
  await expect(card.getByRole("status")).toContainText("10 × 8");
  await page.getByRole("button", { name: /Conushoek Welke/ }).click();
  await card.getByRole("button", { name: "Verhouding" }).click();
  await card.getByLabel(/Verhouding 1/).fill("5");
  await expect(card.getByRole("status")).toContainText("5,7106°");
  await page.getByRole("button", { name: /Spiebanen Hoe/ }).click();
  await expect(d).toHaveValue("30,001");
  await card.getByRole("link").click();
  await expect(page.locator("#key-diameter")).toHaveValue("30.001");
  await expect(page.locator("dl")).toContainText("10 × 8");
});

test("21 mm at 14 TPI provides a distinguishing check per possible pipe thread", async ({
  page,
}) => {
  await page.goto("/workshop?mode=thread-id", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByRole("button", { name: "Buitendraad meten" }).click();
  await card.getByLabel("Buiten-Ø (mm)").fill("21");
  await card.getByLabel("Eenheid spoed").selectOption("tpi");
  await card.getByLabel("Gangen per inch (TPI)").fill("14");
  const rows = card.getByRole("listitem");
  await expect(rows).toHaveCount(3);
  await expect(rows.filter({ hasText: "G 1/2" })).toContainText(/gelijke waarden.*55°/);
  await expect(rows.filter({ hasText: "R 1/2" })).toContainText(/vierde.*55°/);
  await expect(rows.filter({ hasText: "NPT" })).toContainText(/vierde.*60°/);
});

test("assembly distinguishes socket and external hex heads, resets and rejects unlisted sizes", async ({
  page,
}) => {
  await page.goto("/workshop?mode=assembly", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  const result = card.getByRole("status");
  await expect(result.locator("dd")).toHaveText(["6 mm", "13 mm", "8 mm"]);
  await card.getByLabel("Boutnorm").selectOption("4017");
  await card.getByLabel("Draadmaat").selectOption("10");
  await expect(result.locator("dd")).toHaveText(["16 mm", "6,58 mm"]);
  await expect(result).toContainText("Steeksleutel of dop");
  await page.getByRole("button", { name: "Invoer herstellen" }).click();
  await expect(result.locator("dd")).toHaveText(["6 mm", "13 mm", "8 mm"]);
  await page.goto("/en/workshop?mode=assembly&boltSize=24", { waitUntil: "networkidle" });
  await expect(result).toContainText("Choose a listed standard and size");
  await expect(result.locator("dd")).toHaveCount(0);
});

test("roughness reads legacy single-unit URLs and compares mixed units at the exact boundary", async ({
  page,
}) => {
  await page.goto("/en/calculators/roughness?param=Ra&unit=uin&limit=64&measured=63", {
    waitUntil: "networkidle",
  });
  const result = page.locator(".shop-results");
  const measured = page.locator("#roughness-measured");
  await expect(page.locator("#roughness-measured-unit")).toHaveValue("uin");
  await expect(result).toContainText("At or below limit");
  await page.locator("#roughness-unit").selectOption("um");
  await expect(measured).toHaveValue("63");
  await expect(page.locator("#roughness-limit")).toHaveValue("");
  await page.locator("#roughness-limit").fill("1.6");
  await expect(result).toContainText("63 µin ≈ 1.6002 µm");
  await expect(result).toContainText("Above limit");
  await page.locator("#roughness-limit").fill("1.6002");
  await expect(result).toContainText("At or below limit");
  await page.reload({ waitUntil: "networkidle" });
  await expect(result).toContainText("At or below limit");
  await page.locator("#roughness-measured-unit").selectOption("um");
  await expect(measured).toHaveValue("");
  await expect(page.locator("#roughness-limit")).toHaveValue("1.6002");
});
