import { expect, test, type Page } from "@playwright/test";
import { PAGES, pageTag } from "./pages";

// Case-study layout checks that need a real page: "On this page", the ending, hung numbers and wide figures.
const ALL_STUDIES = PAGES.filter(({ path }) => path.startsWith("/projects/"));
// gpu-fleet is on the rail frame (concept D): no "On this page" disclosure and no hung parts, so the tests about
// those skip it (gpu-fleet-page.spec.ts checks its rail). Every study, it included, still ends the same way.
const STUDIES = ALL_STUDIES.filter(({ name }) => name !== "gpu-fleet");
const ENDINGS = [...ALL_STUDIES, PAGES.find(({ name }) => name === "decisions")!];
const WIDTHS = [320, 360, 390, 600, 768, 900, 1024, 1152, 1280, 1440];
const TOC = 'nav[aria-label="On this page"]';
const WIDE_FROM = 1152; // 72rem: "On this page" moves to its own column

const widthOf = (page: Page) => page.viewportSize()!.width;
const hasToc = (page: Page) => page.locator(TOC).count().then((n) => n > 0);
/** Waits until the page has stopped scrolling (anchor jumps are smooth). */
const settle = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        // A smooth scroll can start late and pause: wait for 600 ms without a move.
        let last = scrollY;
        let still = 0;
        const timer = setInterval(() => {
          still = scrollY === last ? still + 100 : 0;
          last = scrollY;
          if (still >= 600) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      }),
  );

for (const { name, path } of STUDIES) {
  test(`${name}: clicking each "On this page" link leaves its heading in view below the sticky header`, { tag: pageTag(name) }, async ({ page }) => {
    // Reduced motion makes each jump instant. It lands in the same place, and waiting out 14 smooth scrolls took 29 s.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path, { waitUntil: "networkidle" });
    test.skip(!(await hasToc(page)), "no contents list on this page");
    const hrefs = await page.locator(`${TOC} details.toc a`).evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
    expect(hrefs.length).toBeGreaterThan(3);
    const wide = widthOf(page) >= WIDE_FROM;
    for (const href of hrefs) {
      if (!wide) {
        const open = await page.locator(`${TOC} details.toc`).evaluate((d) => (d as HTMLDetailsElement).open);
        if (!open) await page.locator(`${TOC} summary`).click();
      }
      await page.locator(`${TOC} a[href="${href}"]`).locator("visible=true").click();
      await expect(page).toHaveURL(new RegExp(`${href}$`));
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      const m = await page.evaluate((id) => {
        const h = document.getElementById(id)!.getBoundingClientRect();
        return { top: h.top, bottom: h.bottom, header: document.querySelector("header")!.getBoundingClientRect().bottom, height: innerHeight };
      }, href.slice(1));
      expect(m.top, `${href} starts under the header`).toBeGreaterThanOrEqual(m.header - 1);
      expect(m.bottom, `${href} ends inside the window ${JSON.stringify(m)}`).toBeLessThanOrEqual(m.height);
    }
  });

  test(`${name}: a window 600px tall still reaches every "On this page" link`, { tag: pageTag(name) }, async ({ page }) => {
    test.skip(widthOf(page) !== 1280, "one wide viewport is enough");
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto(path, { waitUntil: "networkidle" });
    test.skip(!(await hasToc(page)), "no contents list on this page");
    await page.evaluate(() => scrollTo(0, 1200));
    await settle(page);
    const last = page.locator(`${TOC} a`).locator("visible=true").last();
    await last.scrollIntoViewIfNeeded();
    const m = await page.evaluate(() => {
      const nav = document.querySelector("nav[aria-label='On this page']")!.getBoundingClientRect();
      const a = [...document.querySelectorAll("nav[aria-label='On this page'] a")].filter((x) => x.checkVisibility()).pop()!.getBoundingClientRect();
      return { navTop: nav.top, navBottom: nav.bottom, aTop: a.top, aBottom: a.bottom, header: document.querySelector("header")!.getBoundingClientRect().bottom, height: innerHeight };
    });
    expect(m.navBottom, "the list stays inside the window").toBeLessThanOrEqual(m.height);
    expect(m.navTop, "and under the header").toBeGreaterThanOrEqual(m.header - 1);
    expect(m.aBottom, "the last link can be reached").toBeLessThanOrEqual(m.height);
    expect(m.aTop).toBeGreaterThanOrEqual(m.header - 1);
  });

  test(`${name}: "On this page" is a plain list on a wide screen and a closed disclosure below it`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    test.skip(!(await hasToc(page)), "no contents list on this page");
    await expectTocShape(page, widthOf(page) >= WIDE_FROM);
  });

  test(`${name}: the ending fits the screen at every width`, { tag: pageTag(name) }, async ({ page }) => {
    test.skip(widthOf(page) !== 360, "this test sets its own widths");
    await page.goto(path, { waitUntil: "networkidle" });
    await expectEndingFits(page);
  });

  test(`${name}: wide figures and tables run from the page edge to the text's right edge, and no picture is drawn past its own size`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const m = await page.evaluate(() => {
      const visible = (el: Element) => (el as HTMLElement).offsetParent !== null;
      const prose = document.querySelector(".case-study-body")!.getBoundingClientRect();
      const text = [...document.querySelectorAll(".case-study-body > p")].filter(visible)[0].getBoundingClientRect();
      const h2 = document.querySelector(".case-study-body > h2")!.getBoundingClientRect();
      return {
        pageEdge: h2.left,
        textRight: text.right,
        textWidth: text.width,
        proseRight: prose.right,
        wide: [...document.querySelectorAll(".case-study-body .wide")].filter(visible).map((el) => ({ tag: el.tagName + "." + el.className, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, width: el.getBoundingClientRect().width })),
        figures: [...document.querySelectorAll(".case-study-body figure.wide")].filter(visible).map((el) => el.getBoundingClientRect().width),
        pictures: [...document.querySelectorAll(".case-study-body img")]
          .filter(visible)
          .filter((img) => !/\.svg(\?|$)/.test((img as HTMLImageElement).currentSrc))
          .map((img) => ({ src: (img as HTMLImageElement).currentSrc.split("/").pop(), drawn: img.getBoundingClientRect().width, natural: (img as HTMLImageElement).naturalWidth })),
      };
    });
    expect(m.wide.length, "a case study page has wide parts").toBeGreaterThan(0);
    for (const w of m.wide) {
      expect(Math.abs(w.left - m.pageEdge), `${w.tag} starts on the page edge`).toBeLessThanOrEqual(1);
      expect(Math.abs(w.right - m.proseRight), `${w.tag} reaches the column's right edge`).toBeLessThanOrEqual(1);
    }
    if (widthOf(page) >= 1024) {
      for (const width of m.figures) expect(width, "a wide figure is wider than the text").toBeGreaterThanOrEqual(m.textWidth + 100);
    }
    for (const p of m.pictures) expect(p.drawn, `${p.src} is drawn at ${p.drawn}px, its own width is ${p.natural}px`).toBeLessThanOrEqual(p.natural + 1);
  });
}

for (const { name, path } of ENDINGS) {
  test(`${name}: the next link keeps its label, title and text together when the right half is taller`, { tag: pageTag(name) }, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const gaps = await page.evaluate(() => {
      // Make the right half the taller one, whatever the copy is today.
      (document.querySelector(".ending .reach") as HTMLElement).style.minHeight = "700px";
      const next = document.querySelector(".ending .next")!;
      // The boxes stretch when the grid has spare height, so look at where the text itself sits.
      const text = [...next.children].map((c) => {
        const range = document.createRange();
        range.selectNodeContents(c);
        return range.getBoundingClientRect();
      });
      return { between: text.slice(1).map((k, i) => k.top - text[i].bottom), row: parseFloat(getComputedStyle(next).rowGap) };
    });
    // Label, title and text sit one row gap apart (a line's leading adds a few pixels); never spread over the height.
    for (const g of gaps.between) expect(g).toBeLessThanOrEqual(gaps.row + 12);
  });
}

// No case study uses a hung number yet, so the kit page (which shows every part) stands in for them.
test("kit: a hung number keeps its figure inside its float at every width", { tag: pageTag("kit") }, async ({ page }) => {
  test.skip(widthOf(page) !== 768, "this test sets its own widths");
  await page.goto("/kit", { waitUntil: "networkidle" });
  expect(await page.locator(".hang-num").count()).toBeGreaterThan(0);
  for (const width of [640, 700, 768, 900, 1023, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(() =>
      [...document.querySelectorAll(".hang-num")].map((aside) => {
        const b = aside.querySelector("b")!;
        const range = document.createRange();
        range.selectNodeContents(b);
        return { text: b.textContent, textRight: range.getBoundingClientRect().right, right: aside.getBoundingClientRect().right, width: aside.getBoundingClientRect().width };
      }),
    );
    for (const h of m) {
      expect(h.textRight, `"${h.text}" at ${width}px`).toBeLessThanOrEqual(h.right + 0.5);
      // From 64rem the hung part is as wide as it always was: the margin column plus 9.5rem.
      if (width >= 1024) expect(h.width).toBe(264);
    }
  }
});

test("decisions: the ending fits the screen at every width", { tag: pageTag("decisions") }, async ({ page }) => {
  test.skip(widthOf(page) !== 360, "this test sets its own widths");
  await page.goto("/decisions", { waitUntil: "networkidle" });
  await expectEndingFits(page);
});

test("satisfactory-dash: the yellow notes never meet the contents list at 1280 and wider", { tag: pageTag("case-study") }, async ({ page }) => {
  test.skip(widthOf(page) !== 1280, "this test sets its own widths");
  for (const width of [1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/projects/satisfactory-dash", { waitUntil: "networkidle" });
    const notes = page.locator(".sidenote-note");
    expect(await notes.count()).toBeGreaterThan(0);
    for (let i = 0; i < (await notes.count()); i++) {
      // Shut by default; open with its "psst" toggle, and then it sits in the text, clear of the list.
      await expect(notes.nth(i)).toBeHidden();
      await page.locator(".sidenote-toggle").nth(i).scrollIntoViewIfNeeded();
      await page.locator(".sidenote-toggle").nth(i).click();
      await notes.nth(i).scrollIntoViewIfNeeded();
      await settle(page);
      const m = await page.evaluate((index) => {
        const note = document.querySelectorAll(".sidenote-note")[index].getBoundingClientRect();
        const nav = document.querySelector("nav[aria-label='On this page']")!.getBoundingClientRect();
        return { noteRight: note.right, navLeft: nav.left, overlap: Math.min(note.right, nav.right) - Math.max(note.left, nav.left) > 0 && Math.min(note.bottom, nav.bottom) - Math.max(note.top, nav.top) > 0 };
      }, i);
      expect(m.overlap, `note ${i} at ${width}px`).toBe(false);
      expect(m.noteRight, `note ${i} at ${width}px stays left of the list`).toBeLessThanOrEqual(m.navLeft + 1);
    }
  }
});

test("no JavaScript: \"On this page\" has the same shape", { tag: pageTag("case-study") }, async ({ browser, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== "phone-360", "this test sets its own widths");
  for (const width of [360, 1280]) {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${baseURL}/projects/satisfactory-dash`, { waitUntil: "load" });
    await expectTocShape(page, width >= WIDE_FROM);
    await context.close();
  }
});

/** A wide screen: a plain heading and list, one link per section, nothing else to tab to. Below it: a closed disclosure. */
async function expectTocShape(page: Page, wide: boolean) {
  const m = await page.evaluate((sel) => {
    const nav = document.querySelector(sel)!;
    const shown = (el: Element) => el.checkVisibility({ visibilityProperty: true });
    const stops = [...nav.querySelectorAll("*")].filter((el) => shown(el) && (el as HTMLElement).tabIndex >= 0).map((el) => el.tagName);
    const sections = document.querySelectorAll(".case-study-body > h2").length;
    return {
      stops,
      links: [...nav.querySelectorAll("a")].filter(shown).length,
      sections,
      summary: [...nav.querySelectorAll("summary")].some(shown),
      details: [...nav.querySelectorAll("details")].some(shown),
      open: (nav.querySelector("details") as HTMLDetailsElement).open,
    };
  }, TOC);
  if (wide) {
    expect(m.stops.every((tag) => tag === "A"), `tab stops: ${m.stops.join(",")}`).toBe(true);
    expect(m.summary || m.details, "no disclosure").toBe(false);
    expect(m.links, "each link once").toBe(m.sections);
    // What a screen reader gets: a navigation with each link once, and no disclosure state.
    const tree = await page.locator(TOC).ariaSnapshot();
    expect(tree.match(/^\s*- '?link /gm)?.length, tree).toBe(m.sections);
    expect(tree).not.toMatch(/\[expanded\]|\[collapsed\]|- group|- button|summary:/i);
  } else {
    expect(m.details && m.summary).toBe(true);
    expect(m.open).toBe(false);
    expect(m.links, "closed: no link is shown").toBe(0);
    expect(m.stops).toEqual(["SUMMARY"]);
  }
}

/** At each width: nothing sticks out of the screen, the grid is not stretched, and the arrow stays with the last word. */
async function expectEndingFits(page: Page) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const m = await page.evaluate(() => {
      const next = document.querySelector(".ending .next")!;
      const strong = next.querySelector("strong")!;
      const walker = document.createTreeWalker(strong, NodeFilter.SHOW_TEXT);
      const chars: { node: Text; at: number; ch: string }[] = [];
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        for (let i = 0; i < n.data.length; i++) chars.push({ node: n, at: i, ch: n.data[i] });
      }
      const top = (c: { node: Text; at: number }) => {
        const r = document.createRange();
        r.setStart(c.node, c.at);
        r.setEnd(c.node, c.at + 1);
        return r.getBoundingClientRect().top;
      };
      const arrow = chars.length - 1;
      let letter = arrow - 1;
      while (chars[letter].ch === " " || chars[letter].ch === " ") letter--;
      return {
        arrow: chars[arrow].ch,
        sameLine: Math.abs(top(chars[arrow]) - top(chars[letter])) < 2,
        // The ending's own box, not the document: the site header is 2px wide at 320 (not this test's business).
        scroll: Math.max(...[...document.querySelectorAll(".ending, .ending *")].map((el) => el.getBoundingClientRect().right)),
        ending: document.querySelector(".ending")!.getBoundingClientRect().width,
        nextRight: next.getBoundingClientRect().right,
        strongRight: Math.max(...[...strong.getClientRects()].map((r) => r.right)),
        nextWidth: next.getBoundingClientRect().width,
        inner: innerWidth,
        reach: document.querySelector(".ending .reach")!.getBoundingClientRect().right,
      };
    });
    expect(m.arrow).toBe("→");
    expect(m.scroll, `nothing in the ending sticks out of the screen at ${width}px`).toBeLessThanOrEqual(width);
    expect(m.strongRight, `the title fits its column at ${width}px`).toBeLessThanOrEqual(m.nextRight + 0.5);
    expect(m.nextRight, `the next link is on screen at ${width}px`).toBeLessThanOrEqual(width);
    expect(m.reach, `the reach column is on screen at ${width}px`).toBeLessThanOrEqual(width);
    expect(m.sameLine, `the arrow shares a line with the last word at ${width}px`).toBe(true);
  }
}
