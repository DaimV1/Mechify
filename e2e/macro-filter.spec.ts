import { test, expect } from "./support/fixtures.ts";

test("CAD macro filters combine task, version and host without claiming compatibility", async ({
  page,
}) => {
  await page.goto("/cad/macros#main", { waitUntil: "networkidle" });
  const downloads = page.locator('a[download][href$=".bas"]');
  await expect(downloads).toHaveCount(13);
  await page.getByRole("combobox", { name: "CAD-pakket", exact: true }).selectOption("Inventor");
  await page.getByRole("combobox", { name: "Taak", exact: true }).selectOption("pdf");
  await page.getByRole("combobox", { name: "API-doelversie", exact: true }).selectOption("2024");
  await expect(downloads).toHaveCount(1);
  await expect(downloads).toHaveAttribute("href", "/macros/inventor-batch-pdf.bas");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("combobox", { name: "Task", exact: true })).toHaveValue("pdf");
  await expect(page.getByRole("combobox", { name: "API target version", exact: true })).toHaveValue(
    "2024",
  );
  await expect(downloads).toHaveCount(1);
  await expect(page.getByTestId("macro-validation")).toContainText("Executed in CADNo");
  await page.getByRole("searchbox").pressSequentially("2025");
  await expect(page.getByRole("searchbox")).toHaveValue("2025");
  await expect(downloads).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters", exact: true }).click();
  await expect(downloads).toHaveCount(13);
  expect(new URL(page.url()).hash).toBe("#main");
});
