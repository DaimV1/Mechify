import { test, expect } from "./support/fixtures.ts";

test("CAD resources filter by software, format and source across language and reload", async ({
  page,
}) => {
  await page.goto("/cad/resources?keep=yes#main", { waitUntil: "networkidle" });
  const directory = page.locator(".source-resources");
  const links = directory.locator("article a");
  await expect(links).toHaveCount(22);
  const urls = await links.evaluateAll((items) => items.map((a) => a.getAttribute("href")));
  expect(new Set(urls).size).toBe(urls.length);
  for (const url of urls) expect(url).toMatch(/^https:\/\//);
  await directory
    .getByRole("combobox", { name: "CAD-pakket", exact: true })
    .selectOption("Inventor");
  await directory.getByRole("combobox", { name: "Bestandstype", exact: true }).selectOption("IPT");
  await expect(links).toHaveCount(1);
  await expect(links).toHaveText("MISUMI");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(directory.getByRole("combobox", { name: "CAD software", exact: true })).toHaveValue(
    "Inventor",
  );
  await expect(links).toHaveText("MISUMI");
  await directory
    .getByRole("combobox", { name: "Source type", exact: true })
    .selectOption("standard");
  await expect(directory.getByText(/No matching sources/)).toBeVisible();
  await directory.getByRole("button", { name: "Clear filters" }).click();
  const search = directory.getByRole("searchbox");
  await search.pressSequentially("DIN 471");
  await expect(search).toHaveValue("DIN 471");
  await expect(links).toHaveText("verspanen-metaal");
  await expect(page).toHaveURL(
    (url) =>
      url.searchParams.get("q") === "DIN 471" &&
      url.searchParams.get("keep") === "yes" &&
      url.hash === "#main",
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
