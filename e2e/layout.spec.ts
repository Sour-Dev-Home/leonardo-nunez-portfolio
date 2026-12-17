import { expect, test } from "@playwright/test";
import { overflowX, titleGap } from "../src/design/checks/checks";
import { inPage } from "./in-page";
import { PAGES, pageTag } from "./pages";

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
    const gap = await inPage(page, "h1", titleGap);
    expect(Math.abs(gap)).toBeLessThan(1);
  });
}

// On Home the h1 sits beside the portrait, so the check above measures it against its own box.
// This one measures what it stands for: the portrait and the sentence share the content's left edge.
test("home: the hero's first block and its sentence start at the same left edge", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const left = (sel: string) => page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().left);
  expect(Math.abs((await left(".hero-id")) - (await left(".hero-lede")))).toBeLessThan(1);
  expect(Math.abs((await left(".hero-id")) - (await left(".proof")))).toBeLessThan(1);
});
