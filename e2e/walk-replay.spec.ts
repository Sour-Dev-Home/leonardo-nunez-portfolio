import { expect, test } from "@playwright/test";
import { pageTag } from "./pages";

const PAGE = "/projects/metaphor-refantazio";
const tag = { tag: pageTag("metaphor") };
const FIG = 'figure[data-figure="walk-replay"]';

test.describe("walk replay", () => {
  test("first paint: the working walk's map and summary, labelled, before any script runs", tag, async ({ page }) => {
    await page.route("**/_astro/*.js", (r) => r.abort());
    await page.goto(PAGE);
    const fig = page.locator(FIG);
    const map = fig.locator('svg[data-map="working"]');
    await expect(map).toBeVisible();
    await expect(map).toHaveAttribute("role", "img");
    await expect(page.locator(`#${await map.getAttribute("aria-labelledby")}`)).not.toHaveText("");
    await expect(fig.locator('svg[data-map="broken"]')).toBeHidden();
    await expect(fig.locator('[data-summary="working"] dd').first()).toHaveText("Yes");
    await expect(fig.locator(".fig-caption")).toHaveAttribute("aria-live", "polite");
  });

  test("nothing plays on load; Play, from the keyboard, runs the walk and captions the mod's lines", tag, async ({ page }) => {
    await page.goto(PAGE);
    const fig = page.locator(FIG);
    await fig.scrollIntoViewIfNeeded();
    const play = fig.locator("[data-playpause][data-ready]");
    await expect(play).toHaveAttribute("aria-label", "Play");
    await page.waitForTimeout(500);
    await expect(fig.locator("[data-time]")).toHaveText(/^0\.0 s/);
    await play.focus();
    await page.keyboard.press("Enter");
    await expect(play).toHaveAttribute("aria-label", "Pause");
    await expect(fig.locator(".fig-caption")).toContainText("The mod says:");
    await expect(fig.locator("[data-time]")).not.toHaveText(/^0\.0 s/);
    await expect(fig.locator("[data-time]")).toHaveText(/^3\.2 s of 3\.2 s/, { timeout: 10_000 });
    await expect(play).toHaveAttribute("aria-label", "Play");
    await expect(fig.locator(".fig-caption")).toHaveText("Walk over: the player reached the target.");
  });

  test("the broken walk shows why it failed, and screen off hides the map but keeps the captions", tag, async ({ page }) => {
    await page.goto(PAGE);
    const fig = page.locator(FIG);
    await fig.scrollIntoViewIfNeeded();
    await expect(fig.locator("[data-playpause][data-ready]")).toBeAttached();
    await fig.getByRole("button", { name: "Broken guidance" }).click();
    await expect(fig.getByRole("button", { name: "Broken guidance" })).toHaveAttribute("aria-pressed", "true");
    await expect(fig.locator('svg[data-map="broken"]')).toBeVisible();
    await expect(fig.locator('[data-summary="broken"]')).toContainText("the guidance led into walls");
    const screen = fig.getByRole("button", { name: "Screen off" });
    await screen.click();
    await expect(screen).toHaveAttribute("aria-pressed", "true");
    await expect(fig.locator('svg[data-map="broken"]')).toBeHidden();
    await expect(fig.locator(".fig-caption")).toBeVisible();
  });

  test("with reduced motion it runs no animation, and the rings don't grow", tag, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PAGE);
    const fig = page.locator(FIG);
    await fig.scrollIntoViewIfNeeded();
    await fig.locator("[data-playpause][data-ready]").click();
    await expect(fig.locator(".wr-ring").first()).toBeAttached();
    const r = await fig.locator(".wr-ring").first().getAttribute("r");
    await page.waitForTimeout(200);
    const still = fig.locator(".wr-ring").first();
    if (await still.count()) expect(await still.getAttribute("r")).toBe(r);
    expect(await fig.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  });
});
