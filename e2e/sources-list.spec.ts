import { expect, test } from "@playwright/test";
import { PAGES, RAIL_PAGES } from "./pages";

// The owner, 2026-12-17: in "Sources and proof" a group's heading ("The move to AWS") was too hard to tell from its
// links. A heading must differ from its links in typeface and size, and links must not be as heavy as headings.
for (const { path } of PAGES.filter(({ name }) => RAIL_PAGES.includes(name))) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path}: each sources heading stands apart from its links (${colorScheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await page.locator("details.src summary").click();
      const s = await page.evaluate(() => {
        const css = (el: Element) => getComputedStyle(el);
        const h = document.querySelector(".src-group h3")!;
        // A source in a private repository is named, not linked.
        const a = document.querySelector(".src-group a") ?? document.querySelector(".src-group .named")!;
        return {
          hFont: css(h).fontFamily, aFont: css(a).fontFamily,
          hSize: parseFloat(css(h).fontSize), aSize: parseFloat(css(a).fontSize),
          hWeight: Number(css(h).fontWeight), aWeight: Number(css(a).fontWeight),
        };
      });
      expect(s.hFont).not.toBe(s.aFont);
      expect(s.hSize).toBeGreaterThanOrEqual(s.aSize * 1.25);
      expect(s.aWeight).toBeLessThan(s.hWeight);
    });
  }
}
