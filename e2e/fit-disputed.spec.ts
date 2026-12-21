import { test, expect } from "./support/fixtures.ts";

for (const locale of ["nl", "en"] as const) {
  const en = locale === "en";
  const prefix = en ? "/en" : "";

  test(`disputed p6 limits stay unavailable through Ø3 mm (${locale})`, async ({ page }) => {
    await page.goto(`${prefix}/tools/fit-tolerances?d=3&fit=H7%2Fp6`, { waitUntil: "networkidle" });
    const panel = page
      .locator(".calc-workbench section")
      .filter({ has: page.locator("#fit-select") });
    await expect(panel.getByRole("alert")).toContainText("ISO 286-2");
    await expect(panel.locator("dl")).toHaveCount(0);
    const copy = panel.getByRole("button", {
      name: /Copy (result|callout)|Kopieer (resultaat|maataanduiding)/,
    });
    await expect(copy).toHaveCount(0);
    for (const [index, label] of [
      [0, "H7/p6"],
      [2, "p6"],
    ] as const) {
      const table = page.locator("table.ref-table").nth(index);
      const column = (await table.locator("thead th").allTextContents()).findIndex((s) =>
        s.startsWith(label),
      );
      expect(column).toBeGreaterThan(0);
      await expect(
        table
          .locator("tbody tr")
          .first()
          .locator("td")
          .nth(column - 1),
      ).toHaveText(/^—( †)?$/);
    }
    await page.evaluate(() => {
      window.print = () => {
        document.body.dataset.printed = "yes";
      };
      localStorage.setItem(
        "mechify-projects-v1",
        JSON.stringify([
          {
            tool: "fit-tolerances",
            locale: "nl",
            query: "?d=2,5&fit=H7%2Fp6",
            inputs: ["2,5"],
            results: ["old p6 limits"],
            time: 1,
            project: "Legacy",
          },
        ]),
      );
    });
    await page.getByRole("button", { name: /Report \/ PDF|Rapport \/ PDF/ }).click();
    await expect(page.locator("body")).not.toHaveAttribute("data-printed", "yes");
    await page.getByRole("button", { name: /Project &/ }).click();
    await page.getByRole("button", { name: /Save version|Versie opslaan/ }).click();
    await expect(page.locator(".project-row")).toHaveCount(1);
    await page.getByRole("checkbox", { name: /Legacy/ }).check();
    await expect(page.locator(".project-compare")).toContainText("ISO 286-2");
    await expect(page.locator(".project-compare")).not.toContainText("old p6 limits");
    await page.locator("#fit-diameter").fill(en ? "3.001" : "3,001");
    await expect(panel).toContainText(en ? "3.013 / 3.021" : "3,013 / 3,021");
    await expect(copy).toHaveCount(3);
    await page.goto(`${prefix}/workshop?mode=fits&fitD=3&fit=H7%2Fp6`);
    await expect(page.locator(".workshop-check-result").filter({ hasText: "p6" })).toContainText(
      en ? "No reliable shaft limits" : "Geen betrouwbare asgrenzen",
    );
  });
}
