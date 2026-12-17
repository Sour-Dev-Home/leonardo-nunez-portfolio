import { expect, test, type Page } from "@playwright/test";

// A case-study card with a cover: not every card has one, so the first card may not.
const card = ".work-card:has(.work-card-link):has(.work-card-media img)";
const media = `${card} .work-card-media img`;
const filter = (page: Page) => page.locator(media).first().evaluate((el) => getComputedStyle(el).filter);

test.use({ reducedMotion: "reduce" }); // no transition: the end state is immediate

test("a work card's cover is in colour at rest, and stays so on hover", async ({ page }) => {
  await page.goto("/");
  expect(await filter(page)).toBe("none");
  await page.locator(card).first().hover();
  expect(await filter(page)).toBe("none");
});

test("an animated cover is in colour at rest too", async ({ page }) => {
  await page.goto("/");
  const f = await page.locator(".work-card-media-anim .fc").first().evaluate((el) => getComputedStyle(el).filter);
  expect(f).toBe("none");
});

test("the hidden project name leaves the card links looking the same", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const widths = await page.locator(`.work-card .project-links a:has(.visually-hidden)`).evaluateAll((links) =>
    links.map((link) => {
      const before = link.getBoundingClientRect().width;
      // What a sighted reader should see: the same words with no hidden text in them.
      link.textContent = link.textContent!.replace(link.querySelector(".visually-hidden")!.textContent!, "");
      return [before, link.getBoundingClientRect().width];
    }),
  );
  expect(widths).toHaveLength(6);
  for (const [before, plain] of widths) expect(Math.abs(before - plain)).toBeLessThan(0.5);
});

test("the 'Read the case study →' link is visible at rest, and is the accent colour", async ({ page }) => {
  await page.goto("/");
  const read = page.locator(`${card} a.read`).first();
  await expect(read).toBeVisible();
  await expect(read).toHaveText(/^Read the case study: .+ →$/);
  const [link, ink] = await read.evaluate((el) => [
    getComputedStyle(el).color,
    getComputedStyle(el.closest(".work-card")!.querySelector(".work-card-summary")!).color,
  ]);
  expect(link).not.toBe(ink);
});

test("keyboard focus outlines the whole card", async ({ page }) => {
  await page.goto("/");
  await page.locator(`${card} .work-card-link`).first().focus();
  const outline = await page.locator(card).first().evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("a card's summary stays as wide as its text column allows, up to a readable line", async ({ page }) => {
  await page.goto("/");
  const [text, column] = await page
    .locator(`${card} .work-card-summary`)
    .first()
    .evaluate((p) => [p.getBoundingClientRect().width, p.parentElement!.getBoundingClientRect().width]);
  // 60ch caps it on a wide column; on a narrow one it fills the column.
  expect(text / column).toBeGreaterThan(0.6);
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

test("the repository and demo links on a clickable card stay clickable", async ({ page }) => {
  await page.goto("/");
  const links = page.locator(`${card} .project-links a`);
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    const onTop = await link.evaluate((el) => {
      const r = el.getBoundingClientRect();
      el.scrollIntoView({ block: "center" });
      const s = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2)) && r.width > 0;
    });
    expect(onTop).toBe(true);
  }
});

test("every card's text starts on the same left edge", async ({ page, viewport }) => {
  test.skip(viewport!.width !== 1280, "checked at 1280, where the cards sit beside their heading");
  await page.goto("/");
  const lefts = await page.locator("#work .work-card .work-card-body").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
  expect(lefts).toHaveLength(3);
  expect(new Set(lefts).size).toBe(1);
});
