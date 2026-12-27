import { expect, test, type Page } from "@playwright/test";

// The Underlid header is one eye with a switch, and the Home card's eye grows into it. Every viewport project runs
// these (360, 390, 768 and 1280 px).
const PATH = "/projects/underlid";

const head = (page: Page) => page.locator(".phead-underlid");
const lights = (page: Page) => page.getByRole("button", { name: /^Lights (on|off)$/ });
/** The lid's vertical offset now, in pixels: below 0 the eye is open, 0 is shut. */
const lid = (page: Page) => head(page).locator(".ul-lid").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m42);
/** The page's own transitions have ended (the sections' fade-in among them). */
const still = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));

async function open(page: Page) {
  await page.goto(PATH, { waitUntil: "networkidle" });
  await still(page);
}

test.describe("underlid: lights off", () => {
  test("shuts the eye and writes the sleeping wave, and lights on opens it again", async ({ page }) => {
    await open(page);
    const open_ = await lid(page);
    expect(open_).toBeLessThan(-100);
    // Its name is the word it shows.
    const shown = () => lights(page).locator("b").evaluate((b) => getComputedStyle(b, "::before").content);
    await expect(lights(page)).toHaveAccessibleName("Lights off");
    expect(await shown()).toBe('"off"');
    await lights(page).click();
    await expect(lights(page)).toHaveAccessibleName("Lights on");
    expect(await shown()).toBe('"on"');
    await expect.poll(() => lid(page)).toBe(0);
    await expect.poll(() => head(page).locator(".ul-over").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41)).toBe(0);
    await lights(page).press("Enter");
    await expect(lights(page)).toHaveAccessibleName("Lights off");
    await expect.poll(() => lid(page)).toBe(open_);
  });

  test("a second tap after 300 ms turns the lid round where it is, and it ends open", async ({ page }) => {
    await open(page);
    const open_ = await lid(page);
    const at = await page.evaluate(async () => {
      const button = document.querySelector<HTMLButtonElement>(".ul-switch")!;
      const y = () => new DOMMatrix(getComputedStyle(document.querySelector(".phead-underlid .ul-lid")!).transform).m42;
      button.click();
      await new Promise((done) => setTimeout(done, 300));
      const before = y();
      button.click();
      return { before, after: y() };
    });
    expect(at.before).toBeGreaterThan(open_);
    expect(at.before).toBeLessThan(0);
    expect(Math.abs(at.after - at.before)).toBeLessThan(12); // no jump
    await still(page);
    expect(await lid(page)).toBe(open_);
    await expect(lights(page)).toHaveAccessibleName("Lights off");
  });

  // The site prerenders a page on hover (Shell.astro), and Chrome won't finish a prerender under automation
  // (prerender.spec.ts), so the page is told it is being prerendered and then that it is shown.
  test("a prerendered page holds the opening until it is shown", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(Document.prototype, "prerendering", { get: () => true, configurable: true }));
    await page.goto(PATH, { waitUntil: "networkidle" });
    await page.waitForTimeout(1600); // longer than the wait and the lid's way together
    const held = await lid(page);
    await page.evaluate(() => document.dispatchEvent(new Event("prerenderingchange")));
    await expect.poll(() => lid(page)).toBeLessThan(held - 20);
  });

  test("under reduced motion nothing animates, the switch works and the pupil stays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH, { waitUntil: "networkidle" });
    const running = () => page.evaluate(() => document.getAnimations().length);
    expect(await running()).toBe(0);
    const open_ = await lid(page);
    const iris = head(page).locator(".ul-iris");
    const where = await iris.boundingBox();
    await page.mouse.move(10, 10);
    await page.mouse.move(200, 400);
    await lights(page).click();
    expect(await running()).toBe(0);
    expect(await lid(page)).toBe(0);
    await lights(page).click();
    expect(await lid(page)).toBe(open_);
    expect(await iris.boundingBox()).toEqual(where);
  });

  test("without JavaScript the eye is open and there is no dead button", async ({ browser, baseURL, viewport }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport });
    const page = await context.newPage();
    await page.goto(PATH);
    await expect(page.locator(".ul-switch")).toBeHidden();
    await expect.poll(() => lid(page)).toBeLessThan(-100);
    await expect(page.locator(".ul-stages")).toBeHidden();
    await expect(page.locator(".ul-nojs")).toBeVisible();
    await context.close();
  });
});

/** Whether the name is inside the header, clear of the pupil, and every line of the words is on the white of the eye. */
const layout = (page: Page) =>
  head(page).evaluate((header) => {
    const box = (sel: string) => header.querySelector(sel)!.getBoundingClientRect();
    const h = header.getBoundingClientRect();
    const name = box(".sig-title");
    const iris = box(".ul-iris");
    const lead = box(".phead-lead");
    const meets = (a: DOMRect, b: DOMRect) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0;
    // The white: its bottom corners are quarter ellipses, half as wide as the ball and 30% as high.
    const ball = box(".ul-ball");
    const rx = ball.width / 2;
    const ry = ball.height * 0.3;
    const cy = ball.bottom - ry;
    const onWhite = (x: number, y: number) => y <= cy || ((x - (ball.left + rx)) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    const off = [".sig-title", ".phead-lead", ".status"].filter((sel) => {
      const range = document.createRange();
      range.selectNodeContents(header.querySelector(sel)!);
      return [...range.getClientRects()].some((r) => !onWhite(r.left, r.bottom - 2) || !onWhite(r.right, r.bottom - 2));
    });
    return {
      nameInside: name.left >= h.left && name.right <= h.right && name.top >= h.top && name.bottom <= h.bottom,      nameOnIris: meets(name, iris),
      leadOnIris: meets(lead, iris),
      off,
    };
  });

test.describe("underlid: the header's cropping", () => {
  test("the name is inside and clear of the eye, and the words are on the white, wherever the pupil looks", async ({ page }) => {
    await open(page);
    const good = { nameInside: true, nameOnIris: false, leadOnIris: false, off: [] };
    expect(await layout(page)).toEqual(good);
    const box = (await head(page).boundingBox())!;
    for (const [x, y] of [[box.x + 1, box.y + 1], [box.x + 1, box.y + box.height - 1], [box.x + box.width - 1, box.y + box.height - 1]]) {
      await page.mouse.move(x, y);
      // The pupil follows in 0.25 s.
      await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
      await still(page);
      expect(await layout(page), `pointer at ${Math.round(x)}, ${Math.round(y)}`).toEqual(good);
    }
  });

  // The faces are `optional`: a slow first visit keeps the system's, which are wider.
  test("the name stays inside when no web font arrives", async ({ page }) => {
    await page.route("**/*.woff2", (route) => route.abort());
    await open(page);
    expect(await layout(page)).toEqual({ nameInside: true, nameOnIris: false, leadOnIris: false, off: [] });
  });

  test("the pupil follows the pointer", async ({ page }) => {
    await open(page);
    const iris = head(page).locator(".ul-iris");
    const before = (await iris.boundingBox())!;
    const box = (await head(page).boundingBox())!;
    await page.mouse.move(box.x + box.width - 1, box.y + 1);
    await expect.poll(async () => (await iris.boundingBox())!.x - before.x).toBeGreaterThan(5);
  });
});

test.describe("underlid: the exercise", () => {
  test("a pick is answered in words and the deciding seconds are marked", async ({ page }) => {
    await open(page);
    const figure = page.locator('figure[data-figure="reader"]');
    await figure.scrollIntoViewIfNeeded();
    await figure.locator(".ul-stages[data-ready]").waitFor();
    await expect(figure.locator(".ul-marks")).toBeHidden();
    await figure.getByRole("button", { name: "N2" }).click();
    await expect(figure.locator(".ul-q")).toHaveText("Why not N2");
    await expect(figure.locator(".ul-say")).toContainText("22 of 30 seconds");
    await expect(figure.locator(".ul-marks")).toBeVisible();
  });
});

test.describe("underlid: from the card into the header", () => {
  /** Clicks a link and stops every transition at `ms`, then reads what `read` says about that moment. */
  async function freeze(page: Page, ms: number) {
    await page.waitForFunction(() => document.getAnimations().some((a) => String((a.effect as KeyframeEffect).pseudoElement).includes("underlid")));
    await page.evaluate((at) => {
      for (const a of document.getAnimations()) {
        a.pause();
        a.currentTime = at;
      }
    }, ms);
  }
  const named = (page: Page) =>
    page.evaluate(() => [...new Set(document.getAnimations().map((a) => String((a.effect as KeyframeEffect).pseudoElement)).filter((p) => p.includes("underlid")))]);

  test("the white, the pupil and the lid each travel on their own, and the white turns from a circle into the header's curve", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator('.work-card[data-skin="underlid"] .work-card-link').click();
    await freeze(page, 0);
    const parts = await named(page);
    for (const part of ["eye-underlid", "pupil-underlid", "lid-underlid", "title-underlid", "card-underlid"])
      expect(parts.filter((p) => p.includes(`group(${part})`)), part).toHaveLength(1);
    // One pupil: the old picture of it is never drawn.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement, "::view-transition-old(pupil-underlid)").opacity)).toBe("0");
    const radius = () => page.evaluate(() => getComputedStyle(document.documentElement, "::view-transition-new(eye-underlid)").borderBottomLeftRadius);
    expect(await radius()).toBe("50%");
    await freeze(page, 550);
    expect(await radius()).toBe("50% 30%");
  });

  test("on the way back the card keeps its place in the stack: over the cards before it, under Umbrapen", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator('.work-card[data-skin="underlid"] .work-card-link').click();
    await page.waitForURL(`**${PATH}`);
    await still(page);
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => location.pathname === "/" && document.getAnimations().some((a) => String((a.effect as KeyframeEffect).pseudoElement).includes("underlid")));
    const z = await page.evaluate(() =>
      ["card-underlid", "card-umbrapen", "site-header"].map((name) => getComputedStyle(document.documentElement, `::view-transition-group(${name})`).zIndex),
    );
    expect(z).toEqual(["1", "2", "3"]);
    expect(await named(page), "the header's eye goes back to the card").toContain("::view-transition-group(pupil-underlid)");
  });

  /** How the lone picture of each part of the eye moves: its animation's name and the lid's cut. */
  const alone = (page: Page, side: "old" | "new") =>
    page.evaluate((which) => {
      const of = (part: string) => getComputedStyle(document.documentElement, `::view-transition-${which}(${part}-underlid)`);
      return { eye: of("eye").display, fades: ["eye", "pupil", "lid"].map((part) => of(part).animationName), lid: of("lid").clipPath };
    }, side);
  const moving = (page: Page, path: string) =>
    page.waitForFunction(
      (at) => location.pathname === at && document.getAnimations().some((a) => String((a.effect as KeyframeEffect).pseudoElement).includes("underlid")),
      path,
    );

  for (const [name, path] of [["another project", "/projects/umbrapen"], ["About", "/about"]]) {
    test(`leaving Home for ${name}, the card's eye fades with its card and the lid stays cut to it`, async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await page.locator('.work-card[data-skin="underlid"]').evaluate((card) => card.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.evaluate((to) => location.assign(to), path);
      await moving(page, path);
      const { eye, fades, lid } = await alone(page, "old");
      expect(eye).toBe("block");
      expect(fades).not.toContain("none");
      expect(lid).toContain("circle(");
    });
  }

  test("coming to Home from About, the card's eye fades in and doesn't come from a header", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator('.work-card[data-skin="underlid"]').evaluate((card) => card.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => location.assign("/about"));
    await page.waitForURL("**/about");
    await still(page);
    await page.evaluate(() => history.back()); // to the same place on Home, so that the card is in view
    await moving(page, "/");
    expect(await alone(page, "new")).toEqual({ eye: "block", fades: ["ul-fade-in", "ul-fade-in", "ul-fade-in"], lid: expect.stringContaining("circle(") });
  });

  test("coming to Underlid from another project, the header is one picture", async ({ page }) => {
    await page.goto("/projects/umbrapen", { waitUntil: "networkidle" });
    await page.evaluate((to) => location.assign(to), PATH);
    await moving(page, PATH);
    expect((await named(page)).filter((p) => /eye|pupil|lid-/.test(p.replace("underlid", "")))).toEqual([]);
  });
});

test("underlid: the card's eye covers no words and doesn't make the card taller", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await still(page);
  const seen = await page.locator('.work-card[data-skin="underlid"]').evaluate((card) => {
    const ball = card.querySelector<HTMLElement>(".ul-ball")!;
    const eye = ball.getBoundingClientRect();
    const [x, y, r] = [eye.left + eye.width / 2, eye.top + eye.height / 2, eye.width / 2];
    const covered = [".status", ".sig-title", ".work-card-summary"].filter((sel) => {
      const range = document.createRange();
      range.selectNodeContents(card.querySelector(sel)!);
      return [...range.getClientRects()].some((b) => Math.hypot(Math.max(b.left, Math.min(x, b.right)) - x, Math.max(b.top, Math.min(y, b.bottom)) - y) < r);
    });
    const height = card.getBoundingClientRect().height;
    ball.style.display = "none";
    return { covered, taller: height - card.getBoundingClientRect().height, minHeight: parseFloat(getComputedStyle(card).minHeight) || 0 };
  });
  expect(seen).toEqual({ covered: [], taller: 0, minHeight: 0 });
});

test("underlid: the section list has room for its marker only where the marker is", async ({ page, viewport }) => {
  await open(page);
  const room = await page.locator(".rail nav").evaluate((nav) => parseFloat(getComputedStyle(nav).paddingLeft));
  if (viewport!.width < 960) expect(room).toBe(0);
  else expect(room).toBeGreaterThan(30);
});
