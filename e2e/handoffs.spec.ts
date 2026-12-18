import { test, expect } from "./support/fixtures.ts";

test("both flow links use the selected stock pair and require speed", async ({ page }) => {
  await page.goto(
    "/en/calculators/pneumatic-cylinder?mode=bore&dir=both&f=450&fr=600&p=6&D=36&d=12&eta=0.9&l=123,45",
    { waitUntil: "networkidle" },
  );
  await expect(page.getByRole("link", { name: /Flow on extension/ })).toHaveAttribute(
    "href",
    /direction=extend/,
  );
  await page.getByRole("link", { name: /Flow on retraction/ }).click();
  await expect(page).toHaveURL(/\/en\/calculators\/pneumatic-flow\?/);
  for (const [key, value] of Object.entries({
    direction: "retract",
    bore: "50",
    rod: "20",
    stroke: "123.45",
    pressure: "6",
    speed: "",
  })) {
    await expect(page.locator("#pneumatic-flow-" + key)).toHaveValue(value);
  }
  await page.locator("#pneumatic-flow-speed").fill("200");
  await expect(page.getByText("0.61725 s", { exact: true })).toBeVisible();
});

test("calculated pressure stays unrounded and invalid geometry suppresses the link", async ({
  page,
}) => {
  await page.goto(
    "/calculators/pneumatic-cylinder?mode=pressure&dir=extend&f=450&p=2&D=32&d=12&eta=0.9",
    { waitUntil: "networkidle" },
  );
  const link = page.getByRole("link", { name: /Debiet bij uitschuiven/ });
  await expect(link).toBeVisible();
  await page.locator("#pneu-rod").fill("32");
  await expect(link).toHaveCount(0);
  await page.locator("#pneu-rod").fill("12");
  await link.click();
  await expect(page).toHaveURL(/(?:^https?:\/\/[^/]+)\/calculators\/pneumatic-flow\?/);
  expect(Number(await page.locator("#pneumatic-flow-pressure").inputValue())).toBeCloseTo(
    4500 / (Math.PI * 16 ** 2 * 0.9),
    13,
  );
  await expect(page.locator("#pneumatic-flow-stroke")).toHaveValue("300");
});

test("combined shaft check inherits only torque at the operating point", async ({ page }) => {
  await page.goto("/en/calculators/drive-power?mode=torque&p=1.5&n=750&t=4", {
    waitUntil: "networkidle",
  });
  const link = page.getByRole("link", { name: /Check bending and torsion/ });
  await page.locator("#drive-power").fill("0");
  await expect(link).toHaveCount(0);
  await page.locator("#drive-power").fill("1.5");
  await link.click();
  await expect(page).toHaveURL(/\/en\/calculators\/combined-shaft\?/);
  expect(Number(await page.locator("#combined-shaft-torque").inputValue())).toBeCloseTo(
    60 / Math.PI,
    13,
  );
  for (const k of ["bending", "diameter"])
    await expect(page.locator("#combined-shaft-" + k)).toHaveValue("");
});
