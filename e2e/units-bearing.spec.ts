import { expect, test } from "./support/fixtures.ts";

for (const locale of ["en", "nl"]) {
  const en = locale === "en";
  const root = (en ? "/en" : "") + "/calculators/";
  test(`units ${locale} scientific notation survives typing, paste, copy and sharing`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(root + "units", { waitUntil: "networkidle" });
    const inputs = page.locator(".calc-workbench input");
    const inch = inputs.first();
    const mm = inputs.last();
    const expected = en ? "0.0254" : "0,0254";
    await inch.fill("");
    await inch.pressSequentially("1e-3");
    await expect(mm).toHaveValue(expected);
    await inch.fill("");
    await page.evaluate(() => navigator.clipboard.writeText("1e-3"));
    await inch.press("Control+v");
    await expect(mm).toHaveValue(expected);
    await page
      .getByRole("button", { name: en ? "Copy result" : "Kopieer resultaat", exact: true })
      .click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
      (en ? "0.001" : "0,001") + " in = " + expected + " mm",
    );
    await page
      .getByRole("button", { name: en ? "Copy link" : "Kopieer link", exact: true })
      .click();
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(url).searchParams.get("val")).toBe("1e-3");
    await page.goto(url, { waitUntil: "networkidle" });
    await expect(inch).toHaveValue("1e-3");
    await expect(mm).toHaveValue(expected);
  });

  test(`units ${locale} rejects invalid URLs and temperatures in both directions`, async ({
    page,
  }) => {
    const inputs = page.locator(".calc-workbench input");
    const error = page.locator("#conversion-error");
    const copy = page.getByRole("button", {
      name: en ? "Copy result" : "Kopieer resultaat",
      exact: true,
    });
    for (const query of ["cat=unknown", "from=bad", "to=k", "from=in&from=ft", "side=bad"]) {
      await page.goto(root + "units?val=1&" + query);
      await expect(error).toBeVisible();
      await expect(copy).toHaveCount(0);
    }
    await page.goto(root + "units?cat=temperatuur&from=f&to=c&val=32");
    await expect(inputs.last()).toHaveValue("0");
    await inputs.first().fill("-459.68");
    await expect(error).toContainText("0 K");
    await expect(inputs.last()).toHaveValue("");
    await expect(copy).toHaveCount(0);
    await inputs.last().fill("-273,16");
    await expect(error).toContainText("0 K");
    await expect(inputs.first()).toHaveValue("");
    await inputs.last().fill("-273.15");
    await expect(inputs.first()).toHaveValue(en ? "-459.67" : "-459,67");
    await expect(copy).toBeVisible();
  });

  test(`bearing ${locale} separates basic life, reliability and static ratio`, async ({ page }) => {
    await page.goto(root + "bearing-life?C=10&P=1&n=1000&rel=95&C0=8&P0=4");
    const results = page.locator(".calc-workbench dd");
    await expect(results).toHaveText([
      /1.?000 × 10⁶/,
      /16.?666[.,]67 h/,
      /640 × 10⁶/,
      /10.?666[.,]67 h/,
      "2",
    ]);
    await page.locator("#bearing-reliability").selectOption("90");
    await expect(results).toHaveText([/1.?000 × 10⁶/, /16.?666[.,]67 h/, "2"]);
  });
}
