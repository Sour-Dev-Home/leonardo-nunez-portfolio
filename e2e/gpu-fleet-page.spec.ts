import { expect, test, type Page } from "@playwright/test";

// The gpu-fleet case study is concept D (approved 2026-12-17): a rail beside one text column. These check what a
// stylesheet can get wrong in a browser: the rail sticks from 960 px and stacks below it, every nav link lands on its
// section, and nothing scrolls the page sideways at any width. The built HTML is checked in tests/dist/gpu-fleet.test.ts.
const PATH = "/projects/gpu-fleet";

const header = (page: Page) => page.evaluate(() => document.querySelector("header")!.getBoundingClientRect().height);

test("the rail is sticky from 960 px, and stays in view after scrolling a long way", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PATH, { waitUntil: "networkidle" });
  const rail = page.locator(".rail");
  expect(await rail.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
  const before = await rail.boundingBox();
  const content = await page.locator(".rail-main").boundingBox();
  // beside the text, not above it
  expect(before!.x + before!.width).toBeLessThanOrEqual(content!.x);
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: "instant" }));
  await page.waitForTimeout(100);
  const after = await rail.boundingBox();
  expect(after!.y, "the rail moved with the page instead of sticking").toBeGreaterThanOrEqual(0);
  expect(after!.y).toBeLessThan(200);
  expect(after!.y).toBeGreaterThanOrEqual(await header(page));
  // all of its links can still be reached: either it fits the window, or it scrolls inside itself
  const links = await page.locator(".rail nav a").count();
  expect(links).toBe(8);
  const fits = await rail.evaluate((el) => el.scrollHeight <= el.clientHeight + 1);
  const overflowY = await rail.evaluate((el) => getComputedStyle(el).overflowY);
  expect(fits || overflowY === "auto").toBe(true);
  await expect(page.locator('.rail nav a[href="#pipeline"]')).toBeVisible();
});

test("under 960 px the rail is static and stacks above the text", async ({ page }) => {
  for (const width of [959, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(PATH, { waitUntil: "networkidle" });
    expect(await page.locator(".rail").evaluate((el) => getComputedStyle(el).position), `${width}px`).toBe("static");
    const rail = (await page.locator(".rail").boundingBox())!;
    const content = (await page.locator(".rail-main").boundingBox())!;
    expect(rail.y + rail.height, `${width}px: the rail is above the text`).toBeLessThanOrEqual(content.y + 1);
  }
});

test("every nav link lands on its section, below the sticky header", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); // no smooth scroll to wait for
  await page.goto(PATH, { waitUntil: "networkidle" });
  const targets = await page.locator(".rail nav a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  expect(targets).toHaveLength(8);
  const head = await header(page);
  for (const href of targets) {
    await page.locator(`.rail nav a[href="${href}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    const top = await page.locator(href).evaluate((el) => el.getBoundingClientRect().top);
    expect(top, href).toBeGreaterThanOrEqual(head - 1);
    expect(top, href).toBeLessThan(240);
  }
});

test("the icon-only links have names and are big enough to tap", async ({ page }) => {
  await page.goto(PATH, { waitUntil: "networkidle" });
  const links = page.locator(".rail .links a");
  await expect(links).toHaveCount(3);
  for (const a of await links.all()) {
    await expect(a).toHaveAttribute("aria-label", /.+/);
    const box = (await a.boundingBox())!;
    // rounded: the browser can measure a 44 px box as 43.99994
    expect(Math.round(box.width)).toBeGreaterThanOrEqual(44);
    expect(Math.round(box.height)).toBeGreaterThanOrEqual(44);
  }
});

test("no sideways page scroll at 320, 360, 390, 768 and 1280 px, in light and dark", async ({ page }) => {
  test.setTimeout(90_000); // ten page loads
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [320, 360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      // "load", not "networkidle": ten loads with the video and pictures made this one time out on a busy machine
      await page.goto(PATH, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => {
        const doc = document.documentElement;
        // a scrolling box (a code block, a picture in .scroll) may be wider than the page: it scrolls inside itself
        const inside = (el: Element) => !!el.closest("pre, .scroll");
        const out = [...document.querySelectorAll(".case-study-body *")]
          .filter((el) => !inside(el) && el.getBoundingClientRect().right > doc.clientWidth + 1)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "").split(" ")[0]}`);
        // The site header (on every page, not this one's) is a few px too wide at 320: 2 on Windows, 4 in CI's
        // fonts. Measure it rather than hard-code it; this page may add no overflow of its own.
        const header = document.querySelector("body > header");
        const headerOverflow = header ? Math.max(0, Math.ceil(Math.max(...[header, ...header.querySelectorAll("*")].map((el) => el.getBoundingClientRect().right)) - doc.clientWidth)) : 0;
        return { scroll: doc.scrollWidth - doc.clientWidth, out, headerOverflow };
      });
      expect(wide.out, `${width}px ${colorScheme}`).toEqual([]);
      expect(wide.headerOverflow, `${width}px header`).toBeLessThanOrEqual(width === 320 ? 8 : 0);
      expect(wide.scroll, `${width}px ${colorScheme}`).toBeLessThanOrEqual(wide.headerOverflow);
    }
  }
});

test("a wide code block or picture can be focused, so a keyboard can scroll it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(PATH, { waitUntil: "networkidle" });
  for (const box of await page.locator(".case-study-body pre, .case-study-body .scroll").all()) {
    await expect(box).toHaveAttribute("tabindex", "0");
  }
});

test("shows the wide diagram on a desktop and the tall one on a phone, never both", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(PATH, { waitUntil: "networkidle" });
  await expect(page.locator(".arch .wide")).toBeVisible();
  await expect(page.locator(".arch .tall")).toBeHidden();
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.locator(".arch .wide")).toBeHidden();
  await expect(page.locator(".arch .tall")).toBeVisible();
});

test("the closed list is the page's only fold-out, and opens", async ({ page }) => {
  await page.goto(PATH, { waitUntil: "networkidle" });
  await expect(page.locator("details")).toHaveCount(1);
  const details = page.locator("details.src");
  await expect(details).not.toHaveAttribute("open", "");
  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open", "");
  await expect(details.locator("a").first()).toBeVisible();
});
