import { expect, test, type Page } from "@playwright/test";

// The Home cards (see signature.spec.ts for the stack, the hover opening and the transition). These are the older
// checks that still apply, rewritten for the overlapped cards: links stay clickable above the stretched title link,
// the whole card is the link, and keyboard focus outlines the whole card.
const card = "#work .work-card:has(.work-card-link)";

/** Opens a card the way a reader does: hover where a pointer can, else it is already open (touch shows everything). */
async function open(page: Page, slug: string) {
  const el = page.locator(`#work .work-card[data-skin="${slug}"]`);
  // Rest the pointer off the cards first: a card left hovered sits above the top 32px of the one after it.
  await page.mouse.move(0, 0);
  // Mid-screen, so the opened card's links are on screen and reaching them scrolls nothing from under the pointer.
  await el.evaluate((e) => e.scrollIntoView({ block: "center" }));
  if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) await el.hover({ position: { x: 20, y: 20 } });
  return el;
}

test.use({ reducedMotion: "reduce" }); // no transition: the end state is immediate

test("an animated cover is in colour at rest", async ({ page }) => {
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
  // gpu-fleet, Metaphor and Umbrapen: Repository; satisfactory-dash: Open the demo and Repository.
  expect(widths).toHaveLength(5);
  for (const [before, plain] of widths) expect(Math.abs(before - plain)).toBeLessThan(0.5);
});

test("'Read the case study →' shows once the card is open, in the card's accent colour, and is not a link", async ({ page }) => {
  await page.goto("/");
  const el = await open(page, "satisfactory-dash");
  const cta = el.locator(".work-card-cta");
  await expect(cta).toBeVisible();
  await expect(cta).toHaveText("Read the case study →");
  expect(await cta.evaluate((e) => e.closest("a"))).toBeNull();
  const [link, ink] = await cta.evaluate((e) => [
    getComputedStyle(e).color,
    getComputedStyle(e.closest(".work-card")!.querySelector(".work-card-summary")!).color,
  ]);
  expect(link).not.toBe(ink);
});

test("keyboard focus outlines the whole card", async ({ page }) => {
  await page.goto("/");
  await page.locator(`${card} .work-card-link`).first().focus();
  const outline = await page.locator(card).first().evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("a card's one-line description is a readable width, up to its column", async ({ page }) => {
  await page.goto("/");
  const [text, column] = await page
    .locator(`${card} .work-card-summary`)
    .first()
    .evaluate((p) => [p.getBoundingClientRect().width, p.parentElement!.getBoundingClientRect().width]);
  // 46ch caps it on a wide column; on a narrow one it fills the column.
  expect(text / column).toBeGreaterThan(0.45);
});

test("clicking anywhere on a case-study card opens the case study", async ({ page }) => {
  await page.goto("/");
  const el = await open(page, "metaphor-refantazio");
  const href = (await el.locator(".work-card-link").getAttribute("href"))!;
  // A real pointer click on the description: the stretched title link sits over it and should receive the click.
  const box = (await el.locator(".work-card-summary").boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(new RegExp(`${href}$`));
});

test("the repository and demo links on a clickable card stay clickable above the stretched link", async ({ page }) => {
  await page.goto("/");
  for (const slug of ["gpu-fleet", "metaphor-refantazio", "satisfactory-dash", "umbrapen"]) {
    const el = await open(page, slug);
    const links = el.locator(".project-links a");
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      await link.scrollIntoViewIfNeeded();
      const hit = await link.evaluate((a) => {
        const r = a.getBoundingClientRect();
        return r.width > 0 && a.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      });
      expect(hit, `${slug}: ${await link.textContent()}`).toBe(true);
    }
  }
});

test("every card's text starts on the same left edge", async ({ page, viewport }) => {
  test.skip(viewport!.width !== 1280, "checked at 1280, where the cards sit beside their heading");
  await page.goto("/");
  const lefts = await page.locator("#work .work-card .work-card-body").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().left)));
  expect(lefts).toHaveLength(5);
  expect(new Set(lefts).size).toBe(1);
});
