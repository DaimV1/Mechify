import { test, expect } from "./support/fixtures.ts";

test("Bearing seat measurements include both limits, persist and copy the check", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/tools/bearing-fits?d=20&D=47&rev0=20,002&rev1=47.007#calculator", {
    waitUntil: "networkidle",
  });
  const results = page.locator("dl");
  await expect(results).toContainText("20,002 … 20,015 mm");
  await expect(results).toContainText("46,982 … 47,007 mm");
  await expect(results.getByText("Zitting binnen advies")).toHaveCount(2);
  await expect(page.getByText(/inwendige lagerspeling/)).toBeVisible();
  const a = page.locator("#bearing-shaft-reading"),
    b = page.locator("#bearing-housing-reading");
  await a.fill("20.015");
  await b.fill("46.982");
  await expect(results.getByText("Zitting binnen advies")).toHaveCount(2);
  await a.fill("");
  await a.pressSequentially("20,0151");
  await expect(results.getByText("Zitting buiten advies")).toHaveCount(1);
  await page.getByRole("button", { name: "English" }).click();
  await expect(a).toHaveValue("20,0151");
  await page.locator("#bearing-side").selectOption("los");
  await expect(results).toContainText("47.000 … 47.025 mm");
  await expect(results.getByText("Seat outside guidance")).toHaveCount(2);
  await page.getByRole("button", { name: "Copy result", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain("Shaft · k6 · 20.0151 mm · Seat outside guidance");
  await page.getByRole("button", { name: "Select fits", exact: true }).click();
  await expect(a).toHaveCount(0);
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Check seats", exact: true }).click();
  await expect(a).toHaveValue("20,0151");
  await expect(results.getByText("Seat outside guidance")).toHaveCount(2);
  expect(new URL(page.url()).hash).toBe("#calculator");
});

test("Bearing seat check blocks invalid dimensions and out-of-scope floating H7", async ({
  page,
}) => {
  await page.goto("/en/tools/bearing-fits?mode=check&d=20&D=50&side=los&rev0=20.012&rev1=50.025", {
    waitUntil: "networkidle",
  });
  await expect(page.getByText("Seat within guidance")).toHaveCount(2);
  const D = page.locator("#bearing-housing-diameter");
  const copy = page.getByRole("button", { name: "Copy result", exact: true });
  for (const size of ["51", "20", "19", "abc"]) {
    await D.fill(size);
    await expect(D).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("dl")).toHaveCount(0);
    await expect(copy).toHaveCount(0);
    await expect(page.locator("figure")).not.toContainText("H7");
  }
  await D.fill("50");
  await expect(copy).toBeVisible();
  await page.locator("#bearing-shaft-reading").fill("-1");
  await expect(copy).toHaveCount(0);
  await expect(page.locator("#bearing-shaft-reading")).toHaveAccessibleDescription(
    "Enter a positive diameter.",
  );
});
