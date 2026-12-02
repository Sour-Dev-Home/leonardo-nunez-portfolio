import { expect, test, type Page } from "@playwright/test";

// A case-study card with a cover: not every card has one, so the first card may not.
const card = ".work-card:has(.work-card-link):has(.work-card-media img)";
const media = `${card} .work-card-media img`;
const filter = (page: Page) => page.locator(media).first().evaluate((el) => getComputedStyle(el).filter);
const arrow = (page: Page) =>
  page
    .locator(`${card} .work-card-link`)
    .first()
    .evaluate((el) => getComputedStyle(el, "::after").opacity);

test.use({ reducedMotion: "reduce" }); // no transition: the end state is immediate

test("a work card's cover is grayscale until hovered", async ({ page }) => {
  await page.goto("/");
  expect(await filter(page)).toBe("grayscale(1)");
  await page.locator(card).first().hover();
  expect(await filter(page)).toBe("none");
});

test("hovering a case-study card shows an arrow by its title", async ({ page }) => {
  await page.goto("/");
  expect(await arrow(page)).toBe("0");
  await page.locator(card).first().hover();
  expect(await arrow(page)).toBe("1");
});

test("keyboard focus colours the cover and outlines the whole card", async ({ page }) => {
  await page.goto("/");
  await page.locator(`${card} .work-card-link`).first().focus();
  expect(await filter(page)).toBe("none");
  const outline = await page.locator(card).first().evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("a card's summary runs the width of its column, as wide as the cover", async ({ page }) => {
  await page.goto("/");
  const [text, column] = await page
    .locator(`${card} .work-card-summary`)
    .first()
    .evaluate((p) => [p.getBoundingClientRect().width, p.parentElement!.getBoundingClientRect().width]);
  expect(text / column).toBeGreaterThan(0.9);
});

test("clicking anywhere on a case-study card opens the case study", async ({ page }) => {
  await page.goto("/");
  // A real pointer click on the cover: the stretched link sits on top of it, and
  // that is exactly what should receive the click.
  const first = page.locator(card).first();
  const href = (await first.locator(".work-card-link").getAttribute("href"))!;
  const cover = page.locator(media).first();
  await cover.scrollIntoViewIfNeeded();
  const box = (await cover.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("the repo and demo links on a clickable card stay clickable", async ({ page }) => {
  await page.goto("/");
  const links = page.locator(`${card} .project-links a`);
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    const onTop = await link.evaluate((el) => {
      const r = el.getBoundingClientRect();
      el.scrollIntoView({ block: "center" });
      const s = el.getBoundingClientRect();
      return document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2) === el && r.width > 0;
    });
    expect(onTop).toBe(true);
  }
});
