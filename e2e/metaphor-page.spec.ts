import { expect, test, type Page } from "@playwright/test";

// The Metaphor case study is concept D, like gpu-fleet and satisfactory-dash: a rail beside one text column. These check what a
// stylesheet can get wrong in a browser: the rail sticks from 960 px and stacks below it, every nav link lands on its
// section, nothing scrolls the page sideways at any width, and the page's eight figures fit the column.
// The built HTML is checked in tests/dist/metaphor.test.ts.
const PATH = "/projects/metaphor-refantazio";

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
  await expect(page.locator('.rail nav a[href="#next"]')).toBeVisible();
});

test("the blot behind Five hard problems keeps the heading at 4.5:1 or better, in light and dark", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto(PATH, { waitUntil: "load" });
    const ratio = await page.locator("#problems > h2").evaluate((el) => {
      const lum = (c: string) => {
        const [r, g, b] = c.match(/[\d.]+/g)!.map((v) => Number(v) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const [a, b] = [lum(getComputedStyle(el).color), lum(getComputedStyle(el, "::before").backgroundColor)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio, colorScheme).toBeGreaterThanOrEqual(4.5);
  }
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
        // The site header fits at every width, with any font state, so it may not reach past the viewport at all.
        const header = document.querySelector("body > header");
        const headerOverflow = header ? Math.max(0, Math.ceil(Math.max(...[header, ...header.querySelectorAll("*")].map((el) => el.getBoundingClientRect().right)) - doc.clientWidth)) : 0;
        return { scroll: doc.scrollWidth - doc.clientWidth, out, headerOverflow };
      });
      expect(wide.out, `${width}px ${colorScheme}`).toEqual([]);
      expect(wide.headerOverflow, `${width}px header`).toBe(0);
      expect(wide.scroll, `${width}px ${colorScheme}`).toBeLessThanOrEqual(wide.headerOverflow);
    }
  }
});

test("the site header fits 320 px with no web fonts either", async ({ page }) => {
  await page.route(/\.(woff2?|ttf|otf)(\?.*)?$/, (route) => route.abort());
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(PATH, { waitUntil: "load" });
  const right = await page.evaluate(() => {
    const header = document.querySelector("body > header")!;
    return Math.ceil(Math.max(...[header, ...header.querySelectorAll("*")].map((el) => el.getBoundingClientRect().right)));
  });
  expect(right).toBeLessThanOrEqual(320);
});

test("a wide code block or picture can be focused, so a keyboard can scroll it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(PATH, { waitUntil: "networkidle" });
  for (const box of await page.locator(".case-study-body pre, .case-study-body .scroll").all()) {
    await expect(box).toHaveAttribute("tabindex", "0");
  }
});

test("the eight figures sit inside the text column and keep their own look, light and dark", async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(PATH, { waitUntil: "networkidle" });
      const m = await page.evaluate(() => {
        const col = document.querySelector(".rail-main")!.getBoundingClientRect();
        return [...document.querySelectorAll(".rail-main figure.figure, .rail-main figure[data-figure]")].map((f) => {
          const r = f.getBoundingClientRect();
          const name = f.getAttribute("data-figure") ?? [...(f.querySelector(".ff")?.classList ?? [])].find((c) => /^ff-m\d$/.test(c));
          return { name, left: r.left, right: r.right, colLeft: col.left, colRight: col.right };
        });
      });
      expect(m.map((f) => f.name).sort(), `${width}px ${colorScheme}`).toEqual(["ff-m1", "ff-m2", "ff-m3", "ff-m4", "ff-m5", "ff-m6", "ff-m7", "walk-replay"]);
      for (const f of m) {
        expect(f.left, `${f.name} at ${width}px`).toBeGreaterThanOrEqual(f.colLeft - 1);
        expect(f.right, `${f.name} at ${width}px`).toBeLessThanOrEqual(f.colRight + 1);
      }
    }
  }
});

test("the h1 in the header is the page's one h1, heavy and larger than the body text", async ({ page }) => {
  await page.goto(PATH, { waitUntil: "networkidle" });
  await expect(page.locator("h1")).toHaveCount(1);
  const [h1, body] = await page.evaluate(() => [parseFloat(getComputedStyle(document.querySelector(".phead h1 .sig-title")!).fontSize), parseFloat(getComputedStyle(document.body).fontSize)]);
  expect(h1).toBeGreaterThanOrEqual(body * 1.5);
  await expect(page.locator(".phead h1 .sig-title")).toHaveCSS("font-weight", /^(7|8)\d\d$/);
});

// The name is long ("Metaphor: ReFantazio accessibility mod"; the header shows "Metaphor:" and "ReFantazio" on two lines, the
// rest read but not seen): at every width the title must stay inside the header's padding, and "ReFantazio" must not
// break in the middle of the word.
test("the title stays whole words, inside the header, at every width", async ({ page }) => {
  for (const width of [320, 390, 768, 959, 960, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(PATH, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const head = document.querySelector(".phead")!.getBoundingClientRect();
      const pad = parseFloat(getComputedStyle(document.querySelector(".phead")!).paddingRight);
      // the title's words, not its box: the box reaches round the splat on purpose (padding, see signature.css)
      const titleEl = document.querySelector(".phead .sig-title")!;
      const box = titleEl.getBoundingClientRect();
      const title = { right: box.right - parseFloat(getComputedStyle(titleEl).paddingRight) };
      const hl = document.querySelector(".phead .hl")!;
      const lines = new Set([...Array(hl.firstChild!.textContent!.length).keys()].map((i) => {
        const r = document.createRange();
        r.setStart(hl.firstChild!, i);
        r.setEnd(hl.firstChild!, i + 1);
        return Math.round(r.getBoundingClientRect().top);
      }));
      return { over: title.right - (head.right - pad), lines: lines.size };
    });
    expect(m.over, `${width}px: the title runs past the header's padding`).toBeLessThanOrEqual(1);
    expect(m.lines, `${width}px: ReFantazio broke across lines`).toBe(1);
  }
});

// The seven figures keep their own text equivalent, a fold-out inside the figure (e2e/metaphor-figures.spec.ts).
test("the closed list is the page's only fold-out of its own, and opens", async ({ page }) => {
  await page.goto(PATH, { waitUntil: "networkidle" });
  await expect(page.locator("details:not(.ff-details)")).toHaveCount(1);
  await expect(page.locator("details.ff-details")).toHaveCount(7);
  const details = page.locator("details.src");
  await expect(details).not.toHaveAttribute("open", "");
  await details.locator("summary").click();
  await expect(details).toHaveAttribute("open", "");
  await expect(details.locator("a").first()).toBeVisible();
});
