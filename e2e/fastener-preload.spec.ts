import { test, expect } from "./support/fixtures.ts";

test("Preload from torque preserves the K range across locale, copy and mode changes", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/fasteners?m=M10&rev0=30&k=0.2#tool", { waitUntil: "networkidle" });
  await expect(page.getByText("≈ 15000 N", { exact: true })).toBeVisible();
  const torque = page.locator("#fastener-torque");
  await torque.fill("");
  await torque.pressSequentially("12345");
  await expect(torque).toHaveValue("12345");
  await expect.poll(() => new URL(page.url()).searchParams.get("rev0")).toBe("12345");
  await torque.fill("30");
  await page.locator("#fastener-min").fill("0,15");
  await expect(page.getByRole("button", { name: "Kopieer resultaat" })).toHaveCount(0);
  await page.locator("#fastener-max").fill("0,25");
  await expect(page.getByText("12000 – 20000 N")).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByText("12000 – 20000 N")).toBeVisible();
  await page.locator("#fastener-min").fill("0.08");
  await expect(page.getByText(/nominal yield load/)).toBeVisible();
  await page.getByRole("button", { name: "Copy result", exact: true }).click();
  const copy = await page.evaluate(() => navigator.clipboard.readText());
  expect(copy).toContain("12000 – 37500 N");
  expect(copy).toContain("nominal yield load");
  await page.getByRole("button", { name: "Calculate torque" }).click();
  await expect(page.locator("#fastener-torque")).toHaveCount(0);
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.getByRole("button", { name: "Calculate torque" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Calculate preload" }).click();
  await expect(page.getByText("12000 – 37500 N")).toBeVisible();
  await page.locator("#fastener-max").fill("0.19");
  await expect(page.locator("#fastener-max")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("button", { name: "Copy result", exact: true })).toHaveCount(0);
});
