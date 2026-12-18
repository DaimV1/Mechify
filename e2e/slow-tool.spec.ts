import { expect, test } from "./support/fixtures.ts";

test("prerendered bolt controls wait for their own calculator before accepting edits", async ({
  page,
  consoleErrors,
}) => {
  let resume!: () => void;
  const gate = new Promise<void>((resolve) => {
    resume = resolve;
  });
  const chunk = /\/bolted-joint-calc-[^/]+\.js$/;
  const requested = page.waitForRequest(chunk);
  await page.route(chunk, async (route) => {
    await gate;
    await route.continue();
  });
  const factor = page.locator("#bolted-joint-phi");
  const size = page.locator("#bolted-joint-size");
  try {
    await page.goto("/calculators/bolted-joint", { waitUntil: "domcontentloaded" });
    await requested;
    await expect(factor).toBeVisible();
    await expect(factor).toBeDisabled();
    await expect(size).toBeDisabled();
  } finally {
    resume();
  }

  await expect(size).toBeEnabled();
  await factor.fill("1.2");
  await expect(factor).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator(".calc-workbench dd")).toHaveCount(0);
  await expect.poll(() => new URL(page.url()).searchParams.get("phi")).toBe("1.2");
  await page.reload();
  await expect(factor).toBeEnabled();
  await expect(factor).toHaveValue("1.2");
  await expect(factor).toHaveAttribute("aria-invalid", "true");
  await factor.fill("0.5");
  await expect(page.locator(".calc-workbench dd").first()).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
