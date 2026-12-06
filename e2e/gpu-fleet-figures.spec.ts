import { expect, test, type Page } from "@playwright/test";

const PAGE = "/projects/gpu-fleet";

// The five figures: the wrapper class, its text equivalent's summary, and whether it plays once on view.
const FIGURES = [
  { name: "D1 a worker dies", sel: ".ff-d1", summary: "The steps and numbers", items: 7, plays: true },
  { name: "D2 drill clocks", sel: ".ff-d2", summary: "The steps and numbers", items: 3, plays: true },
  { name: "A2 credential lifetimes", sel: ".ff-a2", summary: "The rows", items: 6, plays: false },
  { name: "T2 how an alert fires", sel: ".ff-t2", summary: "The rule's steps and numbers", items: 5, plays: true },
  { name: "A1 one job", sel: ".ff-a1", summary: "The steps and numbers", items: 5, plays: true },
] as const;

const phone = (page: Page) => (page.viewportSize()?.width ?? 1280) <= 640;
const layout = (page: Page) => (phone(page) ? "phone" : "desktop");

test.describe("gpu-fleet figures", () => {
  for (const f of FIGURES) {
    test(`${f.name}: draws the layout that fits, names it, and has a text equivalent`, async ({ page }) => {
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
      await expect(details.locator("li")).toHaveCount(f.items);
      await expect(details.locator("li").first()).toBeVisible();
    });

    test(`${f.name}: every label is at least 12 px as shown`, async ({ page }) => {
      await page.goto(PAGE);
      const small = await page.locator(`${f.sel} svg[data-layout="${layout(page)}"]`).evaluate((svg) => {
        const scale = (svg as SVGSVGElement).getScreenCTM()!.a;
        return [...svg.querySelectorAll("text")]
          .map((t) => ({ text: t.textContent!.trim().slice(0, 30), px: parseFloat(getComputedStyle(t).fontSize) * scale }))
          .filter((t) => t.text && t.px < 11.95);
      });
      expect(small).toEqual([]);
    });

    test(`${f.name}: does not run an animation with reduced motion`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(PAGE);
      const fig = page.locator(f.sel);
      await fig.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
      // the play class may be added, but figures.css only animates under no-preference: nothing runs
      await expect(fig.locator(`svg[data-layout="${layout(page)}"]`)).toBeVisible();
      expect(await fig.evaluate((el) => getComputedStyle(el.querySelector(".a, .g, .gv, .draw") ?? el).animationName)).toBe("none");
    });
  }

  for (const f of FIGURES.filter((x) => x.plays)) {
    test(`${f.name}: plays once when scrolled into view`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(PAGE);
      const fig = page.locator(f.sel);
      await expect(fig).not.toHaveClass(/play/);
      await fig.scrollIntoViewIfNeeded();
      await expect(fig).toHaveClass(/play/);
      expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBeGreaterThan(0);
    });
  }

  test("A2 credential lifetimes: still, with no animation and no script hook", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(PAGE);
    const fig = page.locator(".ff-a2");
    await fig.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(fig.locator(`svg[data-layout="${layout(page)}"] text`).filter({ hasText: "stored AWS key" })).toBeVisible();
    await expect(fig.locator(`svg[data-layout="${layout(page)}"] text`).filter({ hasText: /^none$/ })).toBeVisible();
  });

  test("T2: the table lists ten failures and marks the kill-switch gap", async ({ page }) => {
    await page.goto(PAGE);
    const table = page.locator(".ff-t2 table");
    await expect(table.locator("tbody tr")).toHaveCount(10);
    await expect(table.locator("tr.gap th")).toContainText("The kill switch itself fired");
    await expect(table.locator("tr.gap td")).toContainText("Not yet proven by a drill");
  });

  test("the first paint is the finished still: every figure shows its last mark before any script runs", async ({ page }) => {
    await page.route("**/_astro/*.js", (r) => r.abort());
    await page.goto(PAGE);
    const last = { ".ff-d1": "token A:", ".ff-d2": "revoked token gets 401", ".ff-t2": "firing", ".ff-a1": "current token only" } as const;
    for (const [sel, text] of Object.entries(last)) {
      const el = page.locator(`${sel} svg[data-layout="${layout(page)}"] text`).filter({ hasText: text }).first();
      expect(await el.evaluate((n) => getComputedStyle(n).opacity)).toBe("1");
    }
  });
});
