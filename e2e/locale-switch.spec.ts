import { test, expect } from "./support/fixtures.ts";

/** QA-001: switching the site language must actually translate visible copy, on every route it's tried. */
test.describe("Locale switch", () => {
  test("fit-tolerances: only the header switches languages and preserves inputs", async ({ page }) => {
    await page.goto("/tools/fit-tolerances", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Nominale passing" })).toBeVisible();

    await expect(page.getByRole("group", { name: "Taal", exact: true })).toHaveCount(1);
    await expect(page.locator(".tool-toolbar select")).toHaveCount(0);
    await page.locator("#fit-diameter").fill("32");
    const header = page.locator("header.header");
    await header.getByRole("button", { name: "English", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Nominal fit" })).toBeVisible();
    await expect(page.locator(".tool-toolbar select")).toHaveCount(0);
    await expect(page.locator("#fit-diameter")).toHaveValue("32");
    await header.getByRole("button", { name: "Nederlands", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Nominale passing" })).toBeVisible();
    await expect(page.locator("#fit-diameter")).toHaveValue("32");
  });

  test("iso-2768: locale switch also translates the provenance badge", async ({ page }) => {
    await page.goto("/tools/iso-2768", { waitUntil: "networkidle" });
    const nl = page.getByText("VERVALLEN / VEROUDERDE NORM", { exact: true });
    const en = page.getByText("LEGACY / WITHDRAWN STANDARD", { exact: true });
    // Both dimensional and geometrical tables are the withdrawn 1989 editions.
    await expect(nl).toHaveCount(2);
    await expect(nl.first()).toBeVisible();
    await expect(nl.last()).toBeVisible();

    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(en).toHaveCount(2);
    await expect(en.first()).toBeVisible();
    await expect(en.last()).toBeVisible();
    await expect(nl).toHaveCount(0);
  });

  test("English locale survives client-side navigation to the toolkit", async ({ page }) => {
    await page.goto("/tools/fit-tolerances", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "English", exact: true }).click();
    await page.locator('a[href="/en/toolkit"]:visible').first().click();
    await expect(page).toHaveURL(/\/en\/toolkit$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("English SSR URL owns language, preserves shared inputs and has matching metadata", async ({
  page,
  consoleErrors,
}) => {
  await page.goto("/tools/fit-tolerances?d=30#main", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/en/tools/fit-tolerances" &&
      url.searchParams.get("d") === "30" &&
      url.searchParams.get("fit") === "H7/h6" &&
      url.hash === "#main",
  );
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://www.mechify.nl/en/tools/fit-tolerances",
  );
  await page.goto("/en/tools/fit-tolerances", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Nominal fit" })).toBeVisible();
  await expect(page.locator('a[href="/en/toolkit"]').first()).toHaveAttribute(
    "href",
    "/en/toolkit",
  );
  expect(consoleErrors).toEqual([]);
});
