import { expect, test } from "@playwright/test";

// Run with: npx playwright test (after `npx playwright install chromium`).
test("home links to an article and the article renders", async ({ page }) => {
  await page.goto("/");

  const card = page.locator(".post").first();
  await expect(card).toBeVisible();

  const title = await card.locator(".post__title").innerText();
  await card.click();

  await expect(page.locator(".article__title")).toHaveText(title);
  await expect(page.locator(".prose h2").first()).toBeVisible();
});

test("blog search filters the article list", async ({ page }) => {
  await page.goto("/blog");

  const cards = page.locator(".post");
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);

  await page.locator(".field__input").fill("zzz-no-such-article");
  await expect(page.locator(".empty")).toContainText("Nothing matches");

  await page.locator(".field__input").fill("");
  await expect(cards).toHaveCount(total);
});

test("unknown routes render the 404 page", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.locator(".not-found__title")).toBeVisible();
});
