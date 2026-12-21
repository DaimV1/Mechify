import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"] as const) {
  test(`CAD macro validation is explicit and keyboard-operable (${locale})`, async ({ page }) => {
    await page.goto("/cad/macros", { waitUntil: "networkidle" });
    if (locale === "en") {
      await page.getByRole("button", { name: "English", exact: true }).click();
    }

    await expect(
      page.getByText(
        locale === "nl" ? /SolidWorks DXF is tijdelijk/ : /SolidWorks DXF is temporarily/,
      ),
    ).toBeVisible();
    await expect(page.locator('a[href="/macros/solidworks-flat-pattern-dxf.bas"]')).toHaveCount(0);
    await expect(page.locator('a[href="/macros/inventor-flat-pattern-dxf.bas"]')).toHaveCount(1);
    await expect(
      page.locator("pre code").filter({ hasText: /SetSuppression2|ExportToDWG2/ }),
    ).toHaveCount(0);
    await expect(page.getByTestId("macro-validation")).toHaveCount(13);
    await expect(
      page.getByText(
        locale === "nl"
          ? "Geen compile- of runtimetest in CAD."
          : "No compile or runtime test in CAD.",
      ),
    ).toBeVisible();
    await expect(
      page.getByText(locale === "nl" ? "Uitgevoerd in CAD" : "Executed in CAD"),
    ).toHaveCount(13);

    const download = page
      .getByRole("link", {
        name:
          locale === "nl"
            ? "Download Exporteer naar STEP (.bas)"
            : "Download Export to STEP (.bas)",
      })
      .first();
    await download.focus();
    await expect(download).toBeFocused();

    const details = page
      .getByText(
        locale === "nl"
          ? "Bekijk VBA-code voor Exporteer naar STEP"
          : "View VBA code for Export to STEP",
        { exact: true },
      )
      .first();
    await details.focus();
    await page.keyboard.press("Enter");
    await expect(details.locator("xpath=..")).toHaveAttribute("open", "");

    await expect(
      page
        .getByRole("button", {
          name:
            locale === "nl"
              ? "Kopieer code voor Exporteer naar STEP"
              : "Copy code for Export to STEP",
        })
        .first(),
    ).toBeVisible();
  });
}

test("quarantined SolidWorks DXF source is unavailable through direct production URLs", async ({
  request,
}) => {
  for (const prefix of ["/macros", "/cad/quarantine"]) {
    const response = await request.get(prefix + "/solidworks-flat-pattern-dxf.bas", {
      headers: { Accept: "application/octet-stream" },
    });
    expect(response.status()).toBe(404);
  }
});
