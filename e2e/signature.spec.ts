import { expect, test, type Page } from "@playwright/test";

// Step 17: the Home card stack, the signature headers and the rail marker, as a browser lays them out (the built HTML
// is checked in tests/dist/signatures.test.ts, the stylesheet's rules in src/design/signature.test.ts). The viewport
// projects (360, 390, 768, 1280) run every test; the ones that need a pointer or the sticky rail skip where they can't.

/** Where the splat is, and what sits on it. The splat is the core picture used as a mask, stretched over a box that
 *  extends past the word by the ::before's inset (-.472em -2.96em -.278em -.732em), so a rectangle on the page is mapped into
 *  the picture and its alpha read there. Rust text off the splat disappears into the rust card (so every letter of
 *  "ReFantazio" must be on it), and light text ON the splat disappears into the paper (so "Metaphor:", the status and
 *  the line under the title must be clear of it). Returns the offending letters or lines. */
async function splatCheck(page: Page, scope: string, clear: string[]): Promise<{ off: string[]; covered: string[] }> {
  return page.evaluate(
    async ([scope, clear]) => {
      const hl = document.querySelector<HTMLElement>(`${scope} .hl`)!;
      const text = hl.firstChild as Text;
      const em = parseFloat(getComputedStyle(hl).fontSize);
      const box = hl.getBoundingClientRect();
      const sp = { l: box.left - 0.732 * em, r: box.right + 2.96 * em, t: box.top - 0.472 * em, b: box.bottom + 0.278 * em };
      const bitmap = await createImageBitmap(await (await fetch("/images/metaphor/title-blot.webp")).blob());
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(bitmap, 0, 0);
      const alphaAt = (x: number, y: number) => {
        const px = Math.floor(((x - sp.l) / (sp.r - sp.l)) * bitmap.width);
        const py = Math.floor(((y - sp.t) / (sp.b - sp.t)) * bitmap.height);
        if (px < 0 || py < 0 || px >= bitmap.width || py >= bitmap.height) return 0;
        return ctx.getImageData(px, py, 1, 1).data[3];
      };
      const off: string[] = [];
      for (let i = 0; i < text.length; i++) {
        const range = document.createRange();
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const r = range.getBoundingClientRect();
        // Corners pulled in a little, and the middle: the glyph's ink is inside its box.
        const pts = [
          [r.left + r.width * 0.15, r.top + r.height * 0.3],
          [r.right - r.width * 0.15, r.top + r.height * 0.3],
          [r.left + r.width * 0.15, r.bottom - r.height * 0.25],
          [r.right - r.width * 0.15, r.bottom - r.height * 0.25],
          [r.left + r.width / 2, r.top + r.height / 2],
        ];
        if (pts.some(([x, y]) => alphaAt(x, y) < 200)) off.push(text.data[i]);
      }
      // Light text: every line box of each element (its middle band, along its whole width) must be off the splat.
      const covered: string[] = [];
      for (const sel of clear) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const range = document.createRange();
        // For the title, only its own first text ("Metaphor:"); for the others, all their text.
        const node = sel.endsWith(".sig-title") ? [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent!.trim()) : el;
        range.selectNodeContents(node!);
        for (const r of range.getClientRects()) {
          for (let x = r.left; x <= r.right; x += 4) {
            for (const f of [0.3, 0.5, 0.7]) {
              if (alphaAt(x, r.top + r.height * f) > 30) {
                covered.push(sel);
                x = r.right + 1;
                break;
              }
            }
          }
        }
      }
      return { off, covered: [...new Set(covered)] };
    },
    [scope, clear] as [string, string[]],
  );
}

test.describe("Metaphor's title on the splat", () => {
  test("every letter of ReFantazio sits on the splat, on the Home card", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator('.work-card[data-skin="metaphor-refantazio"]').scrollIntoViewIfNeeded();
    const card = '.work-card[data-skin="metaphor-refantazio"]';
    const r = await splatCheck(page, `${card} .sig-title`, [`${card} .sig-title`, `${card} .work-card-status`, `${card} .work-card-summary`]);
    expect(r.off, "letters of ReFantazio off the splat").toEqual([]);
    expect(r.covered, "light text on the splat").toEqual([]);
  });

  test("every letter of ReFantazio sits on the splat, in the case-page header", async ({ page }) => {
    await page.goto("/projects/metaphor-refantazio", { waitUntil: "networkidle" });
    const r = await splatCheck(page, ".phead .sig-title", [".phead .sig-title", ".phead-status", ".phead-lead"]);
    expect(r.off, "letters of ReFantazio off the splat").toEqual([]);
    expect(r.covered, "light text on the splat").toEqual([]);
  });

  test("the word is deep rust on a paper splat, 8.6:1 either way", async ({ page }) => {
    await page.goto("/projects/metaphor-refantazio", { waitUntil: "networkidle" });
    const [ink, splat] = await page.locator(".phead .hl").evaluate((el) => [
      getComputedStyle(el).color,
      getComputedStyle(el, "::before").backgroundColor,
    ]);
    expect(ink).toBe("rgb(122, 40, 16)");
    expect(splat).toBe("rgb(243, 239, 230)");
  });
});

test.describe("the card stack on Home", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
  });

  test("the cards overlap by 32px, covering only each card's bottom padding, in a 1.5px ink border", async ({ page }) => {
    const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    test.skip(!hoverable, "touch layouts lay the cards apart");
    const cards = page.locator("#work .work-card");
    await expect(cards).toHaveCount(5);
    const info =await cards.evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect();
        const body = el.querySelector(".work-card-body")!.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { top: box.top, bottom: box.bottom, contentBottom: body.bottom, border: cs.borderTopWidth, edge: cs.borderTopColor, z: cs.zIndex };
      }),
    );
    for (let i = 0; i < info.length - 1; i++) {
      expect(info[i].bottom - info[i + 1].top).toBeCloseTo(32, 0);
      // The next card tucks over padding only: this card's content ends above where the next begins.
      expect(info[i].contentBottom).toBeLessThanOrEqual(info[i + 1].top);
    }
    for (const card of info) {
      // Chrome draws a 1.5px border at whole device pixels (1px on a 1x screen), so the width itself is read from the rule.
      expect(Number.parseFloat(card.border)).toBeGreaterThanOrEqual(1);
      expect(card.edge).toBe("rgb(20, 20, 20)");
    }
    const declared = await page.evaluate(() =>
      [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).filter((r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === ".work-card")
        .map((r) => /border: ([\d.]+px) solid/.exec(r.cssText)?.[1])
        .find(Boolean),
    );
    expect(declared).toBe("1.5px");
  });

  test("hovering opens a card in one step: it comes to the front and shows its tools, fact and links", async ({ page }) => {
    const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    test.skip(!hoverable, "touch screens show everything");
    await page.emulateMedia({ reducedMotion: "reduce" }); // end state at once
    const card = page.locator('#work .work-card[data-skin="metaphor-refantazio"]');
    const more = card.locator(".work-card-more");
    expect(await more.evaluate((el) => el.getBoundingClientRect().height)).toBe(0);
    await card.hover({ position: { x: 20, y: 20 } });
    await expect(card.locator(".work-card-fact")).toBeVisible();
    expect(await more.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40);
    expect(await card.evaluate((el) => getComputedStyle(el).zIndex)).toBe("5");
    await expect(card.locator('a:has-text("Repository")')).toBeVisible();
    await expect(card.locator(".work-card-cta")).toBeVisible();
    // No shadow, ever.
    expect(await card.evaluate((el) => getComputedStyle(el).boxShadow)).toBe("none");
  });

  test("on an opened card, 'Read the case study' and the links share one wrapping row", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = page.locator('#work .work-card[data-skin="satisfactory-dash"]');
    await card.scrollIntoViewIfNeeded();
    const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    if (hoverable) await card.hover({ position: { x: 20, y: 20 } });
    const cta = (await card.locator(".work-card-cta").boundingBox())!;
    for (const name of ["Open the demo", "Repository"]) {
      const b = (await card.locator(`a:has-text("${name}")`).boundingBox())!;
      const sameRow = Math.abs(b.y + b.height / 2 - (cta.y + cta.height / 2)) < 4;
      // On one row, or wrapped to the next with the normal gap (the 44px links are taller than the line they follow).
      expect(sameRow || b.y - (cta.y + cta.height) <= 16, `${name}: cta bottom ${cta.y + cta.height}, link top ${b.y}`).toBe(true);
    }
  });

  for (const how of ["click", "tap"] as const) {
    test.describe(`${how}ing the words and the links of an opened card`, () => {
      test.use({ hasTouch: how === "tap" });

      const open = async (page: Page) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        const card = page.locator('#work .work-card[data-skin="satisfactory-dash"]');
        await card.scrollIntoViewIfNeeded();
        const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
        if (hoverable) await card.hover({ position: { x: 20, y: 20 } });
        return card;
      };
      const centre = async (loc: ReturnType<Page["locator"]>) => {
        const b = (await loc.boundingBox())!;
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      };

      test(`${how} on 'Read the case study →' opens the case study`, async ({ page }) => {
        const card = await open(page);
        const p = await centre(card.locator(".work-card-cta"));
        if (how === "tap") await page.touchscreen.tap(p.x, p.y);
        else await page.mouse.click(p.x, p.y);
        await expect(page).toHaveURL(/\/projects\/satisfactory-dash$/);
      });

      test(`${how} on Repository goes to the repository, not the case study`, async ({ page }) => {
        const card = await open(page);
        const repo = card.locator('a:has-text("Repository")');
        const href = await repo.getAttribute("href");
        const p = await centre(repo);
        // The click is caught before it leaves the site; the link it reached is what is checked.
        await page.evaluate(() => {
          (window as unknown as { __hit: string | null }).__hit = null;
          document.addEventListener(
            "click",
            (e) => {
              (window as unknown as { __hit: string | null }).__hit = (e.target as Element).closest("a")?.getAttribute("href") ?? null;
              e.preventDefault();
            },
            true,
          );
        });
        const top = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.getAttribute("href") ?? null, [p.x, p.y]);
        expect(top).toBe(href);
        if (how === "tap") await page.touchscreen.tap(p.x, p.y);
        else await page.mouse.click(p.x, p.y);
        expect(await page.evaluate(() => (window as unknown as { __hit: string | null }).__hit)).toBe(href);
        expect(href).not.toMatch(/\/projects\//);
        await expect(page).toHaveURL(/\/$/);
      });
    });
  }

  test("keyboard focus opens the card too", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = page.locator('#work .work-card[data-skin="satisfactory-dash"]');
    // A real Tab, so :focus-visible is the keyboard's (a script's .focus() would not prove the keyboard path).
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const isActive = () => card.locator(".work-card-link").evaluate((el) => el === document.activeElement);
    for (let i = 0; i < 60 && !(await isActive()); i++) await page.keyboard.press("Tab");
    expect(await isActive()).toBe(true);
    await expect(card.locator(".work-card-fact")).toBeVisible();
    // Playwright counts opacity 0 as visible, so read the box: it must be open (tall) and fully opaque.
    const more = card.locator(".work-card-more");
    await expect.poll(() => more.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40);
    expect(await more.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });

  test("on touch every card shows everything and sits apart", async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    const cards = page.locator("#work .work-card");
    const gaps = await cards.evaluateAll((els) => els.slice(1).map((el, i) => el.getBoundingClientRect().top - els[i].getBoundingClientRect().bottom));
    for (const gap of gaps) expect(gap).toBeGreaterThan(0);
    for (const fact of await page.locator("#work .work-card-fact").all()) await expect(fact).toBeVisible();
    for (const more of await page.locator("#work .work-card-more").all()) {
      expect(await more.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40);
      expect(await more.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    }
    await ctx.close();
  });

  test("the title link covers the whole card, and the other links stay clickable above it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const card = page.locator('#work .work-card[data-skin="satisfactory-dash"]');
    await card.scrollIntoViewIfNeeded();
    const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    if (hoverable) await card.hover({ position: { x: 20, y: 20 } });
    const demo = card.locator('a:has-text("Open the demo")');
    await expect(demo).toBeVisible();
    const demoBox = (await demo.boundingBox())!;
    const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent ?? "", [demoBox.x + 4, demoBox.y + demoBox.height / 2]);
    expect(hit).toContain("Open the demo");
  });
});

test.describe("motion", () => {
  test("a case header's drawing moves, and under reduced motion nothing does", async ({ browser }) => {
    for (const [slug, selector] of [["satisfactory-dash", ".item"], ["metaphor-refantazio", ".r"], ["gpu-fleet", ".tk"]]) {
      const run = async (reducedMotion: "reduce" | "no-preference") => {
        const ctx = await browser.newContext({ reducedMotion });
        const page = await ctx.newPage();
        await page.goto(`/projects/${slug}`, { waitUntil: "networkidle" });
        const names = await page.locator(`.phead .motif ${selector}`).evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
        await ctx.close();
        return names;
      };
      expect((await run("no-preference")).every((n) => n !== "none"), `${slug} moves`).toBe(true);
      expect((await run("reduce")).every((n) => n === "none"), `${slug} is still under reduced motion`).toBe(true);
    }
  });

  test("a Home card's drawing is still at rest and under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    const names = await page.locator("#work .motif *").evaluateAll((els) => els.map((el) => getComputedStyle(el).animationName));
    expect(names.every((n) => n === "none")).toBe(true);
  });
});

test.describe("the rail marker", () => {
  test("moves when the reader reaches another section, and only then", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 960, "the marker is shown beside the sticky rail, from 960px");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const y = () => page.locator(".rail nav").evaluate((el) => el.style.getPropertyValue("--mark-y"));
    const current = () => page.locator('.rail nav a[aria-current="location"]').getAttribute("href");
    expect(await current()).toBe("#start");
    const first = await y();
    // Into the second section: it moves.
    await page.evaluate(() => window.scrollTo({ top: document.getElementById("system")!.getBoundingClientRect().top + scrollY - 200, behavior: "instant" }));
    await expect.poll(current).toBe("#system");
    const second = await y();
    expect(second).not.toBe(first);
    // Scrolling within it: it stays.
    await page.evaluate(() => window.scrollBy(0, 40));
    await page.waitForTimeout(150);
    expect(await current()).toBe("#system");
    expect(await y()).toBe(second);
  });

  test("is drawn beside the nav and never covers a link", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) < 960, "the marker is shown beside the sticky rail, from 960px");
    await page.goto("/projects/metaphor-refantazio", { waitUntil: "networkidle" });
    const mark = (await page.locator(".rail-mark").boundingBox())!;
    const link = (await page.locator(".rail nav a").first().boundingBox())!;
    expect(mark.x + mark.width).toBeLessThanOrEqual(link.x + 1);
    expect(await page.locator(".rail-mark").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
  });
});

// In a view transition the title is a group of its own, drawn outside the card's clip, so Metaphor's splat (which
// reaches left of the card) showed over a dark page and was cut back at the end. Frozen mid-transition, the strip
// beside the card at the title's height must hold no paper-light pixels.
test.describe("the splat stays inside its card during the transition, in dark mode", () => {
  test.use({ colorScheme: "dark" });
  for (const [where, url, box] of [
    ["the case-page header", "/projects/metaphor-refantazio", '.phead[data-vt="metaphor-refantazio"]'],
    ["the Home card", "/", '.work-card[data-vt="metaphor-refantazio"]'],
  ] as const) {
    test(`no paper beside ${where} while a transition is frozen`, async ({ page }) => {
      await page.goto(url, { waitUntil: "networkidle" });
      test.skip(
        !(await page.evaluate(() => CSS.supports("view-transition-group: contain"))),
        "no nested view-transition groups in this browser",
      );
      await page.locator(box).scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const b = (await page.locator(box).boundingBox())!;
      const hl = (await page.locator(`${box} .hl`).boundingBox())!;
      const clip = { x: Math.max(0, b.x - 40), y: hl.y - 40, width: Math.min(38, b.x - 1), height: hl.height + 80 };
      expect(clip.width, "room left of the box to look at").toBeGreaterThan(8);
      const light = async () => {
        const buf = await page.screenshot({ clip });
        return page.evaluate(async (b64) => {
          const img = await createImageBitmap(await (await fetch("data:image/png;base64," + b64)).blob());
          const c = new OffscreenCanvas(img.width, img.height);
          const x = c.getContext("2d")!;
          x.drawImage(img, 0, 0);
          const d = x.getImageData(0, 0, img.width, img.height).data;
          let n = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 190 && d[i + 2] > 180) n++;
          return n;
        }, buf.toString("base64"));
      };
      expect(await light(), "at rest").toBe(0);
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Animation.enable");
      await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
      await page.evaluate(() => (document as any).startViewTransition(() => {}).ready);
      await page.waitForTimeout(300);
      expect(await light(), "light pixels beside the box, transition frozen").toBe(0);
    });
  }
});

test.describe("the transition", () => {
  test("a card click navigates to its case page and back restores Home's scroll", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    const card = page.locator('#work .work-card[data-skin="metaphor-refantazio"]');
    await card.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => Math.round(scrollY));
    await card.locator(".work-card-link").click({ position: { x: 5, y: 5 }, force: true });
    await expect(page).toHaveURL(/\/projects\/metaphor-refantazio$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await page.waitForTimeout(300);
    expect(Math.abs((await page.evaluate(() => Math.round(scrollY))) - y)).toBeLessThan(80);
  });
});

// A project's box is the same in light and dark, so its edge is what keeps it apart from the page: the page's ink
// token (dark in light mode, light in dark mode). WCAG's 3:1 is the floor for a boundary you need to see.
const luminance = (rgb: string) => {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const c = Number(v) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test.describe("the edge of a project's box, in dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("every Home card has an edge at least 3:1 against the page", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const pageBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const cards = page.locator("#work .work-card");
    await expect(cards).toHaveCount(5);
    for (const card of await cards.all()) {
      const edge = await card.evaluate((el) => getComputedStyle(el).borderTopColor);
      const slug = await card.getAttribute("data-skin");
      expect(contrast(edge, pageBg), `${slug} edge ${edge} on ${pageBg}`).toBeGreaterThanOrEqual(3);
    }
  });

  for (const slug of ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio"]) {
    test(`the ${slug} case header has an edge at least 3:1 against the page`, async ({ page }) => {
      await page.goto(`/projects/${slug}`, { waitUntil: "networkidle" });
      const pageBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const [edge, width] = await page.locator(".phead").evaluate((el) => [getComputedStyle(el).borderTopColor, getComputedStyle(el).borderTopWidth]);
      expect(Number.parseFloat(width), `${slug} border width`).toBeGreaterThanOrEqual(1);
      expect(contrast(edge, pageBg), `${slug} edge ${edge} on ${pageBg}`).toBeGreaterThanOrEqual(3);
    });
  }
});

test.describe("the edge of a case header, in light mode", () => {
  test.use({ colorScheme: "light" });
  test("only gpu-fleet's header has a border", async ({ page }) => {
    for (const [slug, has] of [["gpu-fleet", true], ["satisfactory-dash", false], ["metaphor-refantazio", false]] as const) {
      await page.goto(`/projects/${slug}`, { waitUntil: "networkidle" });
      const w = await page.locator(".phead").evaluate((el) => getComputedStyle(el).borderTopWidth);
      expect(Number.parseFloat(w) > 0, slug).toBe(has);
    }
  });
});

// ---------- fix round 3 ----------
const SLUGS3 = ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio"] as const;

// A stand-in, not the real thing: headless Chromium does not restore focus from the back/forward cache, so this
// cannot reproduce the bfcache itself. It reproduces the cause instead (a link focused by a mouse click, the state
// the bfcache would restore) and checks the card still closes when the pointer leaves.
test.describe("a mouse click does not hold a Home card open", () => {
  test("clicking a card's link (navigation prevented), then moving the pointer away, closes the card", async ({ page }) => {
    const hoverable = await page.evaluate(() => matchMedia("(hover: hover)").matches);
    test.skip(!hoverable, "touch screens show everything");
    await page.goto("/", { waitUntil: "networkidle" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    // The case page is not loaded: that is what the back/forward cache restores, a Home with the link still focused.
    await page.evaluate(() => document.addEventListener("click", (e) => e.preventDefault(), true));
    const card = page.locator('#work .work-card[data-skin="gpu-fleet"]');
    const more = card.locator(".work-card-more");
    await card.scrollIntoViewIfNeeded();
    await card.hover({ position: { x: 20, y: 20 } });
    await expect.poll(() => more.evaluate((el) => el.getBoundingClientRect().height)).toBeGreaterThan(40);
    await card.locator(".work-card-link").click({ position: { x: 20, y: 20 } });
    expect(await page.evaluate(() => document.activeElement?.className ?? "")).toContain("work-card-link");
    await page.mouse.move(2, 2);
    await expect.poll(() => more.evaluate((el) => el.getBoundingClientRect().height)).toBeLessThan(4);
    expect(await more.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
  });
});

test.describe("the case headers are as tall as their words", () => {
  for (const slug of SLUGS3) {
    test(`${slug}: no minimum height, and short`, async ({ page }) => {
      await page.goto(`/projects/${slug}`, { waitUntil: "networkidle" });
      const head = page.locator("header.phead");
      expect(await head.evaluate((el) => getComputedStyle(el).minHeight)).toBe("0px");
      const w = page.viewportSize()!.width;
      const h = (await head.boundingBox())!.height;
      // Per page, from the measured heights plus about 15% (at 768 and up: gpu-fleet 208-255, satisfactory-dash
      // 182-226, Metaphor 280-354; phones 229-289, where the lead wraps onto more lines).
      expect(h).toBeLessThan(w >= 768 ? (slug === "metaphor-refantazio" ? 400 : 300) : 330);
      const title = await head.locator(".sig-title").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(title).toBeLessThanOrEqual(68.01);
      // The padding is the short one: clamp(22px,3.4vw,34px) clamp(22px,4vw,40px).
      const pad = await head.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
      expect(pad).toBeLessThanOrEqual(34.01);
    });
  }

  test("the faded mark sits wholly inside the header", async ({ page }) => {
    await page.goto(`/projects/${"satisfactory-dash"}`, { waitUntil: "networkidle" });
    const { head, mark } = await page.evaluate(() => ({
      head: document.querySelector("header.phead")!.getBoundingClientRect().toJSON(),
      mark: document.querySelector("header.phead .fmark")!.getBoundingClientRect().toJSON(),
    }));
    expect(mark.top).toBeGreaterThanOrEqual(head.top);
    expect(mark.bottom).toBeLessThanOrEqual(head.bottom);
  });

  test("Metaphor's lead is 26px or more under the title, clear of the splat", async ({ page }) => {
    await page.goto("/projects/metaphor-refantazio", { waitUntil: "networkidle" });
    const gap = await page.evaluate(() => {
      const t = document.querySelector(".phead .sig-title")!.getBoundingClientRect();
      const l = document.querySelector(".phead-lead")!.getBoundingClientRect();
      return l.top - t.bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(25.5);
  });
});

test.describe("gpu-fleet's header drawing", () => {
  test("never overlaps the title or the lead", async ({ page }) => {
    const w = page.viewportSize()!.width;
    test.skip(w < 700, "on phones the drawing fades behind the text instead");
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const hits = await page.evaluate(() => {
      const text = [".phead-status", ".sig-title", ".phead-lead"].map((s) => {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(`.phead ${s}`)!);
        return { s, rects: [...range.getClientRects()] };
      });
      const out: string[] = [];
      for (const g of document.querySelectorAll(".phead .motif-wide :is(rect, path, line)")) {
        const b = g.getBoundingClientRect();
        if (!b.width && !b.height) continue;
        // A moving ticket is inside its lease; the lease's own box is what is checked.
        if (g.classList.contains("tk")) continue;
        for (const t of text) for (const r of t.rects) if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) out.push(`${g.tagName}.${g.getAttribute("class") ?? ""} x ${t.s}`);
      }
      return out;
    });
    expect(hits).toEqual([]);
  });

  test("fills the right half: the chips sit near the right edge", async ({ page }) => {
    test.skip(page.viewportSize()!.width < 700, "phones fade it behind the text");
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const head = (await page.locator("header.phead").boundingBox())!;
    const chips = await page.locator(".phead .motif-wide .chip").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().right));
    expect(chips).toHaveLength(3);
    expect(Math.max(...chips)).toBeGreaterThan(head.x + head.width * 0.8);
    const stack = (await page.locator(".phead .motif-wide .stack").boundingBox())!;
    expect(stack.x).toBeGreaterThan(head.x + head.width * 0.4);
  });

  test("on a phone it fades behind the text, so the text keeps full contrast", async ({ page }) => {
    test.skip(page.viewportSize()!.width > 640, "phones only");
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    expect(await page.locator(".phead .motif-wide").evaluate((el) => getComputedStyle(el).opacity)).toBe("0.45");
  });

  test("its first chip pulses by fill-opacity only, with no glow", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const holds = page.locator(".phead .motif-wide .hold");
    await expect(holds).toHaveCount(1);
    expect(await holds.evaluate((el) => getComputedStyle(el).animationName)).toBe("sg-hold");
    expect(await holds.evaluate((el) => getComputedStyle(el).filter)).toBe("none");
    await ctx.close();
  });
});

test.describe("the pipeline diagram", () => {
  test("is horizontal when wide and vertical when narrow, never wider than the page", async ({ page }) => {
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const w = page.viewportSize()!.width;
    const fig = page.locator("#pipeline .pipeline-fig");
    await fig.scrollIntoViewIfNeeded();
    const wide = fig.locator("svg.pl-wide");
    const narrow = fig.locator("svg.pl-narrow");
    if (w > 700) {
      await expect(wide).toBeVisible();
      await expect(narrow).toBeHidden();
    } else {
      await expect(narrow).toBeVisible();
      await expect(wide).toBeHidden();
    }
    const box = (await fig.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(w + 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // Eleven dots drawn, text at least 11px once scaled.
    const svg = w > 700 ? wide : narrow;
    expect(await svg.locator("[data-step]").count()).toBe(11);
    const px = await svg.locator("text").first().evaluate((el) => el.getBoundingClientRect().height);
    expect(px).toBeGreaterThan(9);
  });

  test("the plain list is there for screen readers and takes no room", async ({ page }) => {
    await page.goto("/projects/gpu-fleet", { waitUntil: "networkidle" });
    const list = page.locator("#pipeline ol.pipeline-list");
    expect(await list.locator("li").count()).toBe(11);
    expect(((await list.boundingBox()) ?? { width: 0 }).width).toBeLessThanOrEqual(1);
  });
});

test.describe("Proof lines", () => {
  for (const slug of SLUGS3) {
    test(`${slug}: 20px inside, 28px around`, async ({ page }) => {
      await page.goto(`/projects/${slug}`, { waitUntil: "networkidle" });
      const p = page.locator("p.proof").first();
      const s = await p.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { pt: cs.paddingTop, mt: cs.marginTop, mb: cs.marginBottom, pb: cs.paddingBottom };
      });
      // The ticket carries its padding in the stub and the body; the others on the box.
      expect(s.mt).toBe("28px");
      expect(s.mb).toBe("28px");
      if (slug !== "gpu-fleet") expect(s.pt).toBe("20px");
      const w = page.viewportSize()!.width;
      const box = (await p.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(w + 0.5);
    });
  }
});
