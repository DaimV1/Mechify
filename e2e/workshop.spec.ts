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

test("M8 quick lookup follows keyboard selection through language switch and full calculator", async ({
  page,
}) => {
  await page.goto("/workshop?mode=threads&thread=6", { waitUntil: "networkidle" });
  const lookup = page.locator(".workshop-lookup");
  const thread = lookup.getByRole("button", { name: "M8", exact: true });
  await expect(lookup.getByRole("button", { name: "M6", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await thread.press("Enter");
  await expect(thread).toHaveAttribute("aria-pressed", "true");
  const result = lookup.getByRole("status");
  await expect(result.locator("dd")).toHaveText(["6,8 mm", "9 mm", "1,25 mm"]);
  await page.getByRole("button", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/workshop\?.*thread=8\b/);
  await expect(result).toContainText(/6\.80?\s*mm/);
  const link = lookup.locator('a[href*="/calculators/threads"]');
  await expect(link).toHaveAttribute("href", /\/en\/calculators\/threads\?.*thread=8\b/);
  await link.click();
  await expect(page.locator("#threads-thread")).toHaveValue("8");
});

test("22 mm is included in the smaller key range and invalid input clears the handoff", async ({
  page,
}) => {
  await page.goto("/workshop?mode=keyways&keyD=22", { waitUntil: "networkidle" });
  const lookup = page.locator(".workshop-lookup");
  const diameter = lookup.locator("#workshop-diameter");
  const result = lookup.getByRole("status");
  await expect(diameter).toHaveValue("22");
  await expect(result).toContainText(/6\s*×\s*6\s*mm/);
  await diameter.fill("23");
  await expect(result).toContainText(/8\s*×\s*7\s*mm/);
  await page.getByRole("button", { name: "Passingen", exact: true }).press("Space");
  await expect(page).toHaveURL(/[?&]mode=fits\b/);
  await page.getByRole("button", { name: "Spiebanen", exact: true }).press("Enter");
  await expect(diameter).toHaveValue("23");
  await diameter.fill("-1");
  await expect(diameter).toHaveAttribute("aria-invalid", "true");
  await expect(result.locator("dl")).toHaveCount(0);
  await expect(diameter).toHaveAccessibleDescription(/7.*110 mm/);
  await expect(lookup.locator('a[href*="/tools/keyways"]')).toHaveCount(0);
  await diameter.fill("23");
  await lookup.locator('a[href*="/tools/keyways"]').click();
  await expect(page.locator("#key-diameter")).toHaveValue("23");
});

test("25 mm H7/g6 shows absolute limits at narrow widths and opens the same fit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/en/workshop?mode=fits&fitD=25&fit=H7%2Fg6", { waitUntil: "networkidle" });
  const lookup = page.locator(".workshop-lookup");
  await expect(lookup.getByRole("button", { name: "H7/g6", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const result = lookup.getByRole("status");
  // Hole deviations 0/+21 µm and shaft deviations −20/−7 µm.
  await expect(result).toContainText(/25(?:\.000)?\s*[…–-]\s*25\.021\s*mm/);
  await expect(result).toContainText(/24\.980?\s*[…–-]\s*24\.993\s*mm/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await lookup.locator('a[href*="/tools/fit-tolerances"]').click();
  await expect(page.locator("#fit-diameter")).toHaveValue("25");
  await expect(page.locator("#fit-select")).toHaveValue("H7/g6");
});

test("task search matches Dutch terms in English and keyboard reset restores links and focus", async ({
  page,
}) => {
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  const tasks = page.getByRole("region", { name: "Find a task" });
  const search = tasks.getByRole("searchbox");
  const bearing = tasks.locator('a[href$="/bearing-fits"]');
  const units = tasks.locator('a[href$="/units"]');
  await expect(units).toBeVisible();
  await search.pressSequentially("lager");
  await expect(bearing).toBeVisible();
  await expect(units).toHaveCount(0);
  await search.fill("zzzzzz");
  await expect(tasks.getByRole("status")).toContainText("No tasks found");
  await expect(tasks.getByRole("link")).toHaveCount(0);
  await search.press("Tab");
  await expect(tasks.getByRole("button", { name: "Clear search" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(search).toBeFocused();
  await expect(search).toHaveValue("");
  await expect(units).toBeVisible();
  await expect(bearing).toBeVisible();
});

test("size search passes the selected size and remembers the task across languages", async ({
  page,
}) => {
  await page.goto("/workshop", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox");
  await search.fill("25 H7");
  await expect(page.locator('.workshop-task a[href*="/tools/fit-tolerances"]')).toHaveAttribute(
    "href",
    /[?&]d=25(&|$)/,
  );
  await search.fill("M12");
  const task = page
    .locator(".workshop-task")
    .filter({ has: page.locator('a[href*="/bolt-length"]') });
  await task.getByRole("button").click();
  await expect(task.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  await task.getByRole("link").click();
  await expect(page.locator("#bolt-length-thread")).toHaveValue("12");
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  for (const name of ["Favorites", "Recent"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(task.getByRole("link")).toHaveAttribute("href", "/en/calculators/bolt-length");
    await expect(task.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  }
});
