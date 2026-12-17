import { expect, test } from "@playwright/test";
import { PAGES, RAIL_PAGES, pageTag } from "./pages";

// Two left edges and no third (docs/STYLE.md, "Case-study layout"). The page edge holds headings, hung parts and
// wide figures; the text edge is --hang (7rem from 64rem, 0 below) in from it and holds reading text.
// The rail pages (concept D, RAIL_PAGES) have no head, hung parts or "On this page" list. Their layout is checked in
// gpu-fleet-page.spec.ts and satisfactory-dash-page.spec.ts. The other case studies are checked here exactly as before.
const STUDIES = PAGES.filter(({ path, name }) => path.startsWith("/projects/") && !RAIL_PAGES.includes(name));

for (const { name, path } of STUDIES) {
  test(`${name}: headings, hung parts and wide figures share one left edge; text sits 112px in`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const width = page.viewportSize()!.width;
    const edges = await page.evaluate(() => {
      const left = (el: Element) => Math.round(el.getBoundingClientRect().left);
      const visible = (el: Element) => (el as HTMLElement).offsetParent !== null;
      return {
        page: [...document.querySelectorAll(".case-study-body h2, .case-study-body .hang, .case-study-body .wide")].filter(visible).map(left),
        text: [...document.querySelectorAll(".case-study-body > p")].filter(visible).map(left),
      };
    });
    expect(edges.page.length).toBeGreaterThan(0);
    expect(edges.text.length).toBeGreaterThan(0);
    const all = new Set([...edges.page, ...edges.text]);
    if (width >= 1024) {
      expect([...all].sort((a, b) => a - b)).toHaveLength(2);
      const [a, b] = [...all].sort((x, y) => x - y);
      expect(b - a).toBe(112);
      expect(new Set(edges.page).size).toBe(1);
      expect(new Set(edges.text).size).toBe(1);
      expect(edges.text[0]).toBeGreaterThan(edges.page[0]);
    } else {
      expect(all.size).toBe(1);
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
