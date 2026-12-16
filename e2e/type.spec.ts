import { expect, test } from "@playwright/test";
import { pageTag } from "./pages";

// Direction 3 ("Loud"): light, large h1; heavy h2; labels and the menu in
// sentence case. Computed styles, so a rule that loses a cascade fight fails here.
test("a case study: heavy h2, h1 at least twice the body size", { tag: pageTag("case-study") }, async ({ page }) => {
  await page.goto("/projects/satisfactory-dash");
  const h2Weight = await page
    .locator(".case-study-body h2")
    .first()
    .evaluate((el) => Number(getComputedStyle(el).fontWeight));
  expect(h2Weight).toBeGreaterThanOrEqual(700);
  const h1 = await page.locator("h1").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const body = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(h1).toBeGreaterThanOrEqual(body * 2);
});

test("home: the menu is not in capitals", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  const transforms = await page
    .locator(".site-nav a")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).textTransform));
  expect(transforms.length).toBeGreaterThan(0);
  for (const t of transforms) expect(t).toBe("none");
});

test("about: the Background label is not in capitals", { tag: pageTag("about") }, async ({ page }) => {
  await page.goto("/about");
  const t = await page.locator("#background .kicker").evaluate((el) => getComputedStyle(el).textTransform);
  expect(t).toBe("none");
});
