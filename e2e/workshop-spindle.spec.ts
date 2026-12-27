import { test, expect } from "@playwright/test";

test("M8 drill accepts manual speed and limits the catalog to the actual tool", async ({
  page,
}) => {
  await page.goto("/workshop?mode=threads&thread=8", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByRole("link", { name: /Bereken boortoerental/ }).click();
  const diameter = card.getByLabel("Boor-Ø (mm)");
  await expect(diameter).toHaveValue("6,8");
  const result = card.getByRole("status");
  await card.getByLabel("Snijsnelheid (m/min)").fill("20");
  await expect(result).toContainText("936,21 rpm");
  await card.getByLabel("Ingesteld toerental (rpm)").fill("900");
  await expect(result).toContainText("19,23 m/min");
  await card.getByRole("button", { name: "Fabrikantwaarde", exact: true }).click();
  const material = card.getByLabel("Werkstukmateriaal");
  await material.selectOption("P2.1.Z.AN");
  await expect(result).not.toContainText("rpm");
  const tool = card.getByLabel("Boortype");
  await tool.selectOption("hss");
  await expect(material).toHaveValue("");
  await material.selectOption("Rm ≤850 MPa");
  await expect(result).toContainText("25–30 m/min");
  await tool.selectOption("hsco");
  await expect(result).not.toContainText("rpm");
  await material.selectOption("Rm ≤1200 MPa");
  await expect(result).toContainText("10–14 m/min");
  await tool.selectOption("carbide");
  await material.selectOption("C45 (1.0503)");
  await expect(result).toContainText("110 m/min");
  await material.selectOption("1.4301");
  await expect(result).toContainText("45 m/min");
  await diameter.fill("6,85");
  await expect(result).not.toContainText("rpm");
  await expect(card.getByRole("link", { name: /Open toerental/ })).toHaveCount(0);
});

test("turning limits both feed and speed before handing off", async ({ page }) => {
  await page.goto("/en/workshop?mode=rpm-turn", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-lookup");
  await card.getByLabel("Workpiece Ø at the cut (mm)").fill("20");
  await card.getByLabel("Cutting speed (m/min)").fill("100");
  await card.getByLabel("Feed per revolution (mm/rev)").fill("0.18");
  const limit = card.getByLabel("Maximum spindle speed (rpm)");
  await limit.fill("1250");
  const result = card.getByRole("status");
  await expect(result).toContainText("78.54 m/min");
  await expect(result).toContainText("225 mm/min");
  await card.getByLabel("Set spindle speed (rpm)").fill("2000");
  await expect(result).toContainText("Capped");
  await expect(card.getByRole("link", { name: /Open spindle/ })).toHaveAttribute(
    "href",
    "/en/calculators/machining?op=turn&d=20&speed=rpm&rpm=1250&feed=step&fn=0.18",
  );
  await limit.fill("0");
  await expect(result).not.toContainText("mm/min");
  await expect(card.getByRole("link", { name: /Open spindle/ })).toHaveCount(0);
});
