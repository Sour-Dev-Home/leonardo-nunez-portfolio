import { expect, test, type Page } from "@playwright/test";
import { pageTag } from "./pages";

const PAGE = "/projects/metaphor-refantazio";
const tag = { tag: pageTag("metaphor") };

// The seven figures: the wrapper class, its text equivalent's summary, how many list items it has, and whether it plays once on view.
const FIGURES = [
  { name: "F1 startup gate", sel: ".ff-m1", summary: "The checks, in words", items: 6, plays: true },
  { name: "F2 one line's path", sel: ".ff-m2", summary: "The steps", items: 8, plays: true },
  { name: "F3 who gets to talk", sel: ".ff-m3", summary: "Both panels in words", items: 0, plays: true },
  { name: "F4 the beacon", sel: ".ff-m4", summary: "The three frames in words", items: 3, plays: true },
  { name: "F5 the probe log", sel: ".ff-m5", summary: "The log in words", items: 6, plays: true },
  { name: "F6 menu focus", sel: ".ff-m6", summary: "The four steps in words", items: 4, plays: true },
  { name: "F7 anchors", sel: ".ff-m7", summary: "The comparison in words", items: 4, plays: false },
] as const;

const phone = (page: Page) => (page.viewportSize()?.width ?? 1280) <= 640;
const layout = (page: Page) => (phone(page) ? "phone" : "desktop");

test.describe("metaphor figures", () => {
  for (const f of FIGURES) {
    test(`${f.name}: draws the layout that fits, names it, and has a text equivalent`, tag, async ({ page }) => {
      await page.goto(PAGE);
      const fig = page.locator(f.sel);
      await expect(fig).toHaveCount(1);
      const svg = fig.locator(`svg[data-layout="${layout(page)}"]`);
      await expect(svg).toBeVisible();
      await expect(fig.locator(`svg[data-layout="${phone(page) ? "desktop" : "phone"}"]`)).toBeHidden();
      await expect(svg).toHaveAttribute("role", "img");
      const labelled = await svg.getAttribute("aria-labelledby");
      expect(labelled).not.toContain(" ");
      await expect(page.locator(`#${labelled}`)).not.toHaveText("");
      const described = await svg.getAttribute("aria-describedby");
      await expect(page.locator(`#${described}`)).not.toHaveText("");
      const details = fig.locator("details");
      await expect(details.locator("summary")).toHaveText(f.summary);
      await details.locator("summary").click();
      if (f.items) await expect(details.locator("li")).toHaveCount(f.items);
      await expect(details.locator("p, li").first()).toBeVisible();
    });

    test(`${f.name}: every label is at least 12 px as shown`, tag, async ({ page }) => {
      await page.goto(PAGE);
      const small = await page.locator(`${f.sel} svg[data-layout="${layout(page)}"]`).evaluate((svg) => {
        const scale = (svg as SVGSVGElement).getScreenCTM()!.a;
        return [...svg.querySelectorAll("text")]
          .map((t) => ({ text: t.textContent!.trim().slice(0, 30), px: parseFloat(getComputedStyle(t).fontSize) * scale }))
          .filter((t) => t.text && t.px < 11.95);
      });
      expect(small).toEqual([]);
    });

    test(`${f.name}: does not run an animation with reduced motion`, tag, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(PAGE);
      const fig = page.locator(f.sel);
      await fig.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
      await expect(fig.locator(`svg[data-layout="${layout(page)}"]`)).toBeVisible();
      expect(await fig.evaluate((el) => getComputedStyle(el.querySelector(".a, .g, .gv, .draw, .tk") ?? el).animationName)).toBe("none");
    });
  }

  for (const f of FIGURES.filter((x) => x.plays)) {
    test(`${f.name}: plays once when scrolled into view`, tag, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(PAGE);
      const fig = page.locator(f.sel);
      await expect(fig).not.toHaveClass(/play/);
      await fig.scrollIntoViewIfNeeded();
      await expect(fig).toHaveClass(/play/);
      expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(0);
    });
  }

  test("F7 anchors: static, with no animation and no script hook", tag, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(PAGE);
    const fig = page.locator(".ff-m7");
    await expect(fig).not.toHaveAttribute("data-ff-play", /.*/);
    await fig.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(fig.locator(`svg[data-layout="${layout(page)}"] text`).filter({ hasText: /0:42 lands in line 3/ }).first()).toBeVisible();
  });

  test("F3: the speech policy's rules are a real table that says the policy is off by default", tag, async ({ page }) => {
    await page.goto(PAGE);
    const table = page.locator(".ff-m3 table");
    await expect(table.locator("caption")).toContainText("off by default");
    await expect(table.locator("tbody tr")).toHaveCount(4);
    await expect(table.locator("tbody tr").first().locator("th")).toContainText("dialogue");
    await expect(table.locator("tr", { hasText: "Urgent" })).toContainText("never goes stale");
  });

  test("the figures keep their promises in words: invented examples, testing status, no 'next day'", tag, async ({ page }) => {
    await page.goto(PAGE);
    const text = (await page.locator("article, main").first().innerText()).replace(/\s+/g, " ");
    expect(text).not.toMatch(/the next day/i);
    expect(text).not.toMatch(/review only|illustrative, not from/i);
    await expect(page.locator("figure:has(.ff-m1) figcaption")).toContainText("invented example");
    await expect(page.locator("figure:has(.ff-m3) figcaption")).toContainText("testing feature that is off by default");
    await expect(page.locator("figure:has(.ff-m5) figcaption")).toContainText("drawn evenly");
    await expect(page.locator("figure:has(.ff-m7) figcaption")).toContainText("designed and being built");
  });

  test("the first paint is the finished still: every figure shows its last mark before any script runs", tag, async ({ page }) => {
    await page.route("**/_astro/*.js", (r) => r.abort());
    await page.goto(PAGE);
    const last = { ".ff-m1": "hooks loaded", ".ff-m2": "the line is spoken", ".ff-m3": "dropped: stale", ".ff-m4": "stop", ".ff-m5": "F8 mark", ".ff-m6": "tab's name once" } as const;
    for (const [sel, text] of Object.entries(last)) {
      const el = page.locator(`${sel} svg[data-layout="${layout(page)}"] text`).filter({ hasText: text }).first();
      expect(await el.evaluate((n) => getComputedStyle(n).opacity)).toBe("1");
    }
  });
});
