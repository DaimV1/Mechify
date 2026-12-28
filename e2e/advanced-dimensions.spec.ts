import { test, expect } from "./support/fixtures.ts";

for (const [tool, key, solve, always] of [
  ["combined-shaft", "diameter", "diameter", "torque"],
  ["spring", "wire", "wire", "mean"],
  ["weld", "throat", "throat", "load"],
  ["conveyor", "speed", "speed", "payload"],
  ["thermal-expansion", "length", "length", "alpha"],
]) {
  test(`${tool} links dimension symbols only to editable inputs`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/calculators/" + tool, { waitUntil: "networkidle" });
    const view = page.locator("svg.advanced-view");
    const field = page.locator("#" + tool + "-" + key);
    const trigger = view.locator('[aria-controls="' + tool + "-" + key + '"]');
    await expect(trigger).toHaveAccessibleName(/^Edit /);
    await trigger.locator("text").click();
    await expect(field).toBeFocused();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(field).toBeFocused();
    await page.locator("#" + tool + "-mode").selectOption(solve);
    await expect(field).toHaveCount(0);
    await expect(trigger).toHaveCount(0);
    if (tool === "combined-shaft" || tool === "weld") {
      const limit = page.locator(tool === "weld" ? "#weld-shear" : "#combined-shaft-stress");
      await expect(limit).toHaveValue("");
      await expect(view).toHaveCount(0);
      await limit.fill("50");
    }
    await expect(view).toBeVisible();
    expect(await view.evaluate((svg) => svg.getAnimations({ subtree: true }).length)).toBe(0);
    await page.locator("#" + tool + "-" + always).fill("");
    await expect(view).toHaveCount(0);
  });
}

test("spring block and differential clearance include the contact boundary", async ({ page }) => {
  await page.goto("/en/calculators/spring?total=10&free=40", { waitUntil: "networkidle" });
  await expect(page.getByText(/Stroke reaches or exceeds/)).toBeVisible();
  await page.locator("#spring-stroke").fill("7");
  await expect(page.getByText(/Travel to solid 3 mm/)).toBeVisible();
  await page.goto("/calculators/thermal-expansion?low=20&start=20&high=20.2&initialGap=0.0024", {
    waitUntil: "networkidle",
  });
  await expect(page.getByText(/Contact of overlap/)).toBeVisible();
  await page.locator("#thermal-expansion-initialGap").fill("0,1024");
  await expect(page.getByText(/Kleinste resterende spleet 0,1 mm/)).toBeVisible();
});

test("conveyor separates running torque and transfers acceleration to motor sizing", async ({
  page,
}) => {
  await page.goto("/en/calculators/conveyor", { waitUntil: "networkidle" });
  const panel = page.locator(".calc-workbench");
  await expect(panel).toContainText("Continuous drum torque");
  await expect(panel).toContainText("5.75 N·m");
  await expect(panel).toContainText("4 N·m");
  await page.getByRole("link", { name: /Transfer acceleration point/ }).click();
  await expect(page).toHaveURL(/motor-specification\?/);
  const q = new URL(page.url()).searchParams;
  expect(q.get("fb")).toBe("");
  expect(q.get("a")).toBe("0.5");
  expect(q.get("mass")).toBe("70");
  expect(q.get("unit")).toBe("m/s");
  expect(q.get("eta")).toBe("0.85");
});
