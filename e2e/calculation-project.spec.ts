import { test, expect } from "./support/fixtures.ts";

test("local versions compare and reopen in the active language", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/tools/fit-tolerances?d=25&fit=H7%2Fg6", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Project & vergelijken" }).click();
  await page.getByLabel("Projectnaam").fill("Line A");
  const save = page.getByRole("button", { name: "Versie opslaan" });
  await save.click();
  await page.locator("#fit-diameter").fill("40");
  await expect(page).toHaveURL(/[?&]d=40/);
  await save.click();
  const comparison = page.locator(".project-compare > div");
  await expect(comparison).toHaveCount(2);
  await expect(comparison.first()).toContainText("40");
  await expect(comparison.last()).toContainText("25");
  await expect(comparison.last().locator(".project-result").first()).toContainText("H7");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("button", { name: "Project & compare" }).click();
  await page
    .getByRole("link", { name: /Reopen/ })
    .last()
    .click();
  await expect(page).toHaveURL(/\/en\/tools\/fit-tolerances\?d=25/);
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
  await expect(page.locator("#fit-select")).toHaveValue("H7/g6");
  expect(consoleErrors).toEqual([]);
});

test("print view includes current calculation and excludes project history", async ({ page }) => {
  await page.goto("/en/tools/fit-tolerances?d=25&fit=H7%2Fg6", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Project & compare" }).click();
  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => {
    window.print = () => {
      document.body.dataset.report =
        document.querySelector<HTMLElement>(".project-report")?.innerText ?? "";
      document.body.dataset.projectDisplay = getComputedStyle(
        document.querySelector(".calc-project")!,
      ).display;
    };
  });
  await page.getByRole("button", { name: "Report / PDF" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-report",
    /Mechify.*25.*H7\/g6.*Results.*H7/s,
  );
  await expect(page.locator("body")).toHaveAttribute("data-project-display", "none");
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
});

test("storage failure leaves the calculator available", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await page.goto("/en/tools/fit-tolerances?d=25", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Project & compare" }).click();
  await expect(page.getByText(/Local storage unavailable/)).toBeVisible();
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
});

test("only complete fits and conversions become versions", async ({ page }) => {
  await page.goto("/en/tools/bearing-fits?d=20", { waitUntil: "networkidle" });
  const project = page.getByRole("button", { name: "Project & compare" });
  const save = page.getByRole("button", { name: "Save version" });
  await project.click();
  await save.click();
  await expect(page.locator(".project-row")).toHaveCount(0);
  await page.locator("#bearing-housing-diameter").fill("42");
  await save.click();
  await expect(page.locator(".project-result")).toHaveCount(2);
  await page.goto("/en/calculators/units", { waitUntil: "networkidle" });
  await project.click();
  await save.click();
  await expect(page.locator(".project-result")).toHaveText(/80 in = 2.?032 mm/);
});
