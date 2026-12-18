import { expect, test } from "@playwright/test";
import { overflowX, titleGap } from "../src/design/checks/checks";
import { inPage } from "./in-page";
import { PAGES, RAIL_PAGES, pageTag } from "./pages";

for (const { name, path, status } of PAGES) {
  test(`${name} loads with status ${status}`, { tag: pageTag(name) }, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(status);
  });

  test(`${name} has no horizontal page scroll`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const overflow = await inPage(page, "html", overflowX);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test(`${name}: Tab shows the skip link and Enter moves focus to the content`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    const skip = page.locator("a.skip");
    await expect(skip).toBeFocused();
    // In view is not enough: the sticky header could still cover it.
    const onTop = await skip.evaluate((link) => {
      const box = link.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      return hit === link;
    });
    expect(onTop).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
    if ((await page.locator("main a, main button").count()) > 0) {
      await page.keyboard.press("Tab");
      await expect(page.locator("main :focus")).toHaveCount(1);
    }
  });

  test(`${name}: the page title starts at the left edge of the content`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    // Caught on /about and /kit: a grid meant for the home hero's portrait put the
    // kicker in one column and the h1 in the other.
    if (RAIL_PAGES.includes(name)) {
      // A rail page's title is in its coloured header: it starts at the header's padding edge.
      const gap = await page.evaluate(() => {
        const head = document.querySelector(".phead")!;
        const pad = parseFloat(getComputedStyle(head).paddingLeft);
        return document.querySelector(".phead h1")!.getBoundingClientRect().left - (head.getBoundingClientRect().left + head.clientLeft + pad);
      });
      expect(Math.abs(gap)).toBeLessThan(1);
      return;
    }
    const gap = await inPage(page, "h1", titleGap);
    expect(Math.abs(gap)).toBeLessThan(1);
  });
}
