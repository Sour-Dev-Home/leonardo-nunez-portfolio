import { expect, test } from "@playwright/test";

const FIG = 'figure[data-figure="pipeline"]';
const PAGE = "/projects/gpu-fleet";
const heading = (page: import("@playwright/test").Page) => page.locator(`${FIG} .pl-note:not([hidden]) .pl-head`);

test.describe("gpu-fleet pipeline figure", () => {
  test("renders station 1 before its script runs", async ({ page }) => {
    await page.route("**/_astro/*.js", (r) => r.abort());
    await page.goto(PAGE);
    await expect(page.locator(`${FIG} [data-station]`)).toHaveCount(11);
    await expect(heading(page)).toHaveText("1. Footage");
    await expect(page.locator(`${FIG} [data-scene="0"]`)).toBeVisible();
    await expect(page.locator(`${FIG} [data-scene]:visible`)).toHaveCount(1);
  });

  test("works from the keyboard alone, and ticks its goals", async ({ page }) => {
    await page.goto(PAGE);
    await page.locator(FIG).scrollIntoViewIfNeeded();
    await expect(page.locator(`${FIG} [data-playpause]`)).toHaveAttribute("data-ready", "");
    await page.locator(`${FIG} [data-station="0"]`).focus();
    await page.keyboard.press("ArrowRight");
    await expect(heading(page)).toHaveText("2. Scene borders");
    await expect(page.locator(`${FIG} [data-station="1"]`)).toBeFocused();
    await expect(page.locator(`${FIG} [data-station="1"]`)).toHaveAttribute("aria-current", "true");
    // station 2, Scene borders, is where code proposes and I decide
    await expect(page.locator('[data-goal="both"] [data-done]')).toHaveText(" (done)");
    await page.keyboard.press("End");
    await expect(heading(page)).toHaveText("11. In game");
    await expect(page.locator('[data-goal="end"]')).toHaveClass(/done/);
    await page.locator(`${FIG} [data-station="7"]`).focus();
    await page.keyboard.press("Enter");
    await expect(heading(page)).toHaveText("8. Pass 2");
    await expect(page.locator(`${FIG} [data-scene]:visible`)).toHaveCount(1);
  });

  test("Previous and Next step, and the notes are the live region", async ({ page }) => {
    await page.goto(PAGE);
    await page.locator(FIG).scrollIntoViewIfNeeded();
    await expect(page.locator(`${FIG} [data-playpause]`)).toHaveAttribute("data-ready", "");
    await page.locator(`${FIG} [data-next]`).click();
    await expect(heading(page)).toHaveText("2. Scene borders");
    await page.locator(`${FIG} [data-prev]`).click();
    await expect(heading(page)).toHaveText("1. Footage");
    await expect(page.locator(`${FIG} .pl-notes`)).toHaveAttribute("aria-live", "polite");
    await expect(page.locator(`${FIG} .pl-scene`).first()).toHaveAttribute("aria-hidden", "true");
  });

  test("opens paused under reduced motion, and the examples stand still", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PAGE);
    await page.locator(FIG).scrollIntoViewIfNeeded();
    const pp = page.locator(`${FIG} [data-playpause]`);
    await expect(pp).toHaveAttribute("data-ready", "");
    await expect(pp).toHaveAttribute("aria-label", "Play");
    await page.locator(`${FIG} [data-station="1"]`).click();
    const anim = await page.locator(`${FIG} [data-scene="1"] .a1`).first().evaluate((el) => getComputedStyle(el).animationName);
    expect(anim).toBe("none");
    await pp.click();
    await expect(pp).toHaveAttribute("aria-label", "Pause");
  });
});
