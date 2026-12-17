import { test, expect } from "./support/fixtures.ts";

for (const [tool, query, field, invalid, correction] of [
  ["fit-tolerances", "d=25&rev1=34", "#fit-min", "bad", "-34567"],
  ["fasteners", "m=M10&k=0.2", "#fastener-torque", "-1", "00030"],
  ["o-ring-grooves", "cord=3.55&rev1=4.97", "#oring-depth-check", "0", "2,84"],
]) {
  test(`${tool} legacy reverse input remains actionable after EN → NL and reload`, async ({
    page,
  }) => {
    await page.goto(`/en/tools/${tool}?${query}&rev0=${invalid}#main`, {
      waitUntil: "networkidle",
    });
    const input = page.locator(field);
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription(/Enter /);
    await page.getByRole("button", { name: "Nederlands", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/tools/${tool}\\?.*#main$`));
    await expect(input).toHaveAccessibleDescription(/Vul /);
    await page.reload({ waitUntil: "networkidle" });
    await expect(input).toHaveValue(invalid);
    await expect(input).toHaveAccessibleDescription(/Vul /);
    const copy = page.getByRole("button", { name: "Kopieer resultaat", exact: true });
    await expect(copy).toHaveCount(0);
    await input.press("ControlOrMeta+A");
    await input.pressSequentially(correction);
    await expect(input).toHaveValue(correction);
    await expect(input).not.toHaveAttribute("aria-invalid");
    if (tool === "fit-tolerances") {
      await expect(page.getByRole("button", { name: /Bekijk passing H7\/h6/ })).toBeVisible();
      await expect(copy).toHaveCount(0);
    } else {
      await expect(copy).toBeVisible();
    }
    if (tool === "o-ring-grooves") await expect(page.locator("figure")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await expect(page).toHaveURL((url) => url.searchParams.get("rev0") === correction);
    await page.reload({ waitUntil: "networkidle" });
    await expect(input).toHaveValue(correction);
  });
}
