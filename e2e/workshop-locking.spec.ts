import { test, expect } from "@playwright/test";

test("locking clears products when usage, environment or confirmation changes", async ({
  page,
}) => {
  await page.goto("/workshop?mode=locking", { waitUntil: "networkidle" });
  const card = page.locator(".workshop-locking");
  const task = card.getByLabel("Wat ga je doen?");
  const environment = card.getByLabel("Toepassing");
  const answer = card.locator(".workshop-locking-answer");
  await task.selectOption("bolt");
  await environment.selectOption("normal");
  await expect(answer).toHaveCount(0);
  await card.getByRole("button", { name: "Ja" }).click();
  await expect(answer).toContainText("LOCTITE 243");
  await card.getByRole("button", { name: "Nee of onzeker" }).click();
  await expect(answer).toHaveCount(0);
  await expect(card).toContainText("vereiste borgsterkte");
  await card.getByRole("button", { name: "Ja" }).click();
  await environment.selectOption("food");
  await expect(answer).toHaveCount(0);
  await expect(card).toContainText("kwaliteitsdienst");
  await environment.selectOption("normal");
  await expect(answer).toHaveCount(0);
  await card.getByRole("button", { name: "Ja" }).click();
  await task.selectOption("guide");
  await expect(environment).toHaveValue("");
  await expect(answer).toHaveCount(0);
  await environment.selectOption("normal");
  await card.getByRole("button", { name: "Nee of onzeker" }).click();
  await expect(card).toContainText("Meng geen onbekende vetten");
  await page.getByRole("button", { name: "Invoer herstellen" }).click();
  await expect(task).toHaveValue("");
});

test("English locking search, O-ring guidance and per-card memory", async ({ page }) => {
  await page.goto("/en/workshop", { waitUntil: "networkidle" });
  const search = page.getByRole("searchbox");
  await search.fill("Loctite");
  await search.press("Enter");
  const card = page.locator(".workshop-locking");
  await card.getByLabel("What are you doing?").selectOption("seal");
  await card.getByLabel("Application").selectOption("normal");
  await card.getByRole("button", { name: "Yes" }).click();
  await expect(card).toContainText("Parker O-Lube");
  await expect(card.getByRole("link")).toHaveAttribute("href", /^https:\/\/www\.parker\.com/);
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.locator(".workshop-task-open").filter({ hasText: "Bolt length" }).click();
  await page.locator(".workshop-task-open").filter({ hasText: "Locking & lubrication" }).click();
  await expect(card).toContainText("Parker O-Lube");
});
