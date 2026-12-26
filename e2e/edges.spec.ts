import { expect, test } from "@playwright/test";
import { PAGES, RAIL_PAGES, pageTag } from "./pages";

// One left edge (docs/STYLE.md, "Case-study layout"): headings, text, lists and figures all start on it. Only a page
// with hung parts (today the kit) sets its text in from the headings, to make room for them.
// The rail pages (concept D, RAIL_PAGES) have no head, hung parts or "On this page" list. Their layout is checked in
// gpu-fleet-page.spec.ts and satisfactory-dash-page.spec.ts.
const STUDIES = PAGES.filter(({ path, name }) => path.startsWith("/projects/") && !RAIL_PAGES.includes(name));

for (const { name, path } of STUDIES) {
  test(`${name}: every block shares one left and one right edge, under the page's name`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const m = await page.evaluate(() => {
      const edges = (el: Element) => ({ left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right) });
      return {
        name: edges(document.querySelector(".cs-head h1")!).left,
        blocks: [...document.querySelectorAll(".case-study-body > *")]
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .map((el) => ({ tag: `${el.tagName}.${el.className}`, ...edges(el) })),
      };
    });
    expect(m.blocks.length).toBeGreaterThan(5);
    for (const b of m.blocks) {
      expect(b.left, `${b.tag} starts under the page's name`).toBe(m.name);
      expect(b.right, `${b.tag} ends where the others end`).toBe(m.blocks[0].right);
    }
  });

  test(`${name}: the space above a section heading is at least twice the space below it`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const gaps = await page
      .locator(".case-study-body h2")
      .evaluateAll((els) => els.map((el) => [parseFloat(getComputedStyle(el).marginTop), parseFloat(getComputedStyle(el).marginBottom)]));
    expect(gaps.length).toBeGreaterThan(1);
    // The first one follows the head's rule, not a section; the test below measures it.
    for (const [above, below] of gaps.slice(1)) expect(above).toBeGreaterThanOrEqual(2 * below);
  });

  test(`${name}: the first section starts close under the head`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const gap = await page.evaluate(() => {
      const h2 = document.querySelector(".case-study-body h2")!.getBoundingClientRect();
      // On a phone "On this page" sits between the two; on a wide screen it is beside the text.
      const above = [...document.querySelectorAll(".cs-head, .toc")].map((el) => el.getBoundingClientRect().bottom);
      return h2.top - Math.max(...above.filter((bottom) => bottom <= h2.top));
    });
    expect(gap).toBeGreaterThanOrEqual(24);
    expect(gap).toBeLessThanOrEqual(48);
  });
}

test("kit: a hung part floats on the page edge from 40rem and the paragraph after it wraps round it", { tag: pageTag("kit") }, async ({ page }) => {
  await page.goto("/kit", { waitUntil: "networkidle" });
  const width = page.viewportSize()!.width;
  const measured = await page.locator(".kit-prose .hang").evaluateAll((els) =>
    els.map((el) => {
      const hang = el.getBoundingClientRect();
      const p = el.nextElementSibling!.getBoundingClientRect();
      const prose = el.closest(".prose")!.getBoundingClientRect();
      return { float: getComputedStyle(el).float, left: Math.round(hang.left), proseLeft: Math.round(prose.left), pTop: Math.round(p.top), hangTop: Math.round(hang.top), pLeft: Math.round(p.left), hangRight: Math.round(hang.right) };
    }),
  );
  expect(measured).toHaveLength(5);
  for (const m of measured) {
    if (width >= 640) {
      expect(m.float).toBe("left");
      expect(m.pTop - m.hangTop).toBeLessThan(40); // beside it, not below it
      expect(m.pLeft).toBeLessThanOrEqual(m.hangRight + 40);
    } else {
      expect(m.float).toBe("none");
    }
    // The page edge is the prose box's own left edge: the text sits --hang in from it (0 below 64rem).
    if (width >= 640) expect(m.left).toBe(m.proseLeft);
  }
});

test("kit: on a wide screen the contents list stays in view while scrolling; on a phone it is closed", { tag: pageTag("kit") }, async ({ page }) => {
  await page.goto("/kit", { waitUntil: "networkidle" });
  const toc = page.locator(".kit-prose-wrap details.toc");
  const width = page.viewportSize()!.width;
  if (width >= 1152) {
    await expect(page.locator('.kit-prose-wrap > nav[aria-label="On this page"]')).toHaveCSS("position", "sticky");
    await expect(page.locator(".kit-prose-wrap .toc-wide li").first()).toBeVisible();
    await expect(toc.locator("li").first()).toBeHidden();
  } else {
    expect(await toc.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
    await expect(toc.locator("li").first()).toBeHidden();
  }
});
