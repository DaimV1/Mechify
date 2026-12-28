import { test, expect } from "@playwright/test";
test("Both bend panels use the same explicit K", async ({ page }) => {
  await page.goto("/tools/edges?k=0.33", { waitUntil: "networkidle" });
  const extra = page.locator("details").filter({ has: page.locator("#edge-angle") });
  await extra.locator("summary").first().click();
  await expect(extra).toContainText("56,18 mm");
  await page.locator("#kanten-k").fill("0,40");
  await expect(extra).toContainText("56,4 mm");
  await page.locator("#edge-k").fill("");
  await expect(page.locator("#kanten-k")).toHaveValue("");
  await expect(extra).not.toContainText("56,4 mm");
});
test("A radial seal has a separate closed height and cut depth", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/o-ring-grooves?gap=0.1", { waitUntil: "networkidle" });
  await expect(page.locator("figure").first()).toContainText("H 2,84");
  await expect(page.locator("figure").first()).toContainText("t 2,74");
  await page.getByRole("button", { name: "Kopieer resultaat", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("Groefdiepte (radiaal) = 2,74 mm");
  await page.locator("#oring-gap").fill("2,84");
  await expect(page.locator("dl")).toHaveCount(0);
  await page.locator("#oring-direction").selectOption("axiaal");
  await expect(page.locator("dl")).toContainText("2,84 mm");
});
test("Bolt length clears M8 examples on thread selection and URL", async ({ page }) => {
  await page.goto("/en/calculators/bolt-length", { waitUntil: "networkidle" });
  await page.locator("#bolt-length-thread").selectOption("16");
  await expect(page.locator("#bolt-length-nut")).toHaveValue("");
  await expect(page.locator(".shop-results")).toHaveCount(0);
  await page.goto("/en/calculators/bolt-length?thread=16", { waitUntil: "networkidle" });
  await expect(page.locator("#bolt-length-nut")).toHaveValue("");
  await page.goto("/en/calculators/bolt-length?head=pocket&top=8", { waitUntil: "networkidle" });
  await expect(page.locator("#bolt-input-error")).toContainText("top plate");
});
test("Milling actual speed and feed follow the machine setting", async ({ page }) => {
  await page.goto(
    "/en/calculators/machining?op=mill&vc=100&d=10&z=4&fz=0.05&compare=on&setting=3000",
    { waitUntil: "networkidle" },
  );
  await expect(page.locator("dl")).toContainText("94.25 m/min");
  await expect(page.locator("dl")).toContainText("600 mm/min");
});
