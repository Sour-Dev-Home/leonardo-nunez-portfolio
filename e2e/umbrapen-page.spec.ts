import { expect, test, type Locator, type Page } from "@playwright/test";

const PATH = "/projects/umbrapen";
const fig = (page: Page, name: string) => page.locator(`figure[data-figure="${name}"]`);

/** Opens the page and waits until the figure's script has mounted. */
async function ready(page: Page, name: string) {
  await page.goto(PATH);
  const f = fig(page, name);
  await f.scrollIntoViewIfNeeded();
  await f.locator("[data-ready]").waitFor();
  return f;
}

test.describe("umbrapen figures", () => {
  test("work without JavaScript: each shows a still and its words, and no dead control", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto(PATH);
    await expect(fig(page, "delay").locator("svg path.ink").first()).toBeVisible();
    await expect(fig(page, "delay").locator('input[type="range"]')).toBeHidden();
    await expect(fig(page, "pairing").locator(".ub-nojs li")).toHaveCount(5);
    await expect(fig(page, "pairing").locator(".ub-nojs li").last()).toBeVisible();
    await expect(fig(page, "pairing").locator("button").first()).toBeHidden();
    await expect(fig(page, "silence").locator(".ub-nojs li")).toHaveCount(3);
    await expect(fig(page, "silence").locator('input[type="range"]')).toBeHidden();
    await expect(fig(page, "pencil").locator(".up-field .body")).toBeVisible();
    await expect(fig(page, "pencil").locator(".ub-nojs li")).toHaveCount(4);
    await expect(fig(page, "pencil").locator(".ub-nojs li").last()).toBeVisible();
    await expect(fig(page, "pencil").locator("button").first()).toBeHidden();
    await context.close();
  });

  /** How far down the pencil's tip is, in the drawing's own units. */
  const tipOf = (f: Locator) => f.locator(".tip").evaluate((tip) => Number(/L80 ([\d.]+)Z$/.exec(tip.getAttribute("d")!)![1]));

  test("pencil: the keyboard picks a state, its sentence is announced and the pencil gets there", async ({ page }) => {
    const f = await ready(page, "pencil");
    await f.getByRole("button", { name: "Connected" }).press("Space");
    await expect(f.locator("[aria-live]")).toHaveText("The iPad is connected. The pencil’s tip touches its shadow.");
    await expect(f.getByRole("button", { name: "Connected" })).toHaveAttribute("aria-pressed", "true");
    await expect(f.locator('button[aria-pressed="true"]')).toHaveCount(1);
    await expect.poll(() => tipOf(f)).toBe(138);
    await f.getByRole("button", { name: "No iPad" }).press("Enter");
    await expect(f.locator(".shadow")).toBeHidden();
    expect(await tipOf(f)).toBe(204);
  });

  test("pencil: turns around on the way, without a jump", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const f = await ready(page, "pencil");
    const way = await f.evaluate(async (figure) => {
      const at = () => Number(/L80 ([\d.]+)Z$/.exec(figure.querySelector(".tip")!.getAttribute("d")!)![1]);
      const press = (state: string) => figure.querySelector<HTMLButtonElement>(`button[data-state="${state}"]`)!.click();
      press("none");
      while (at() < 130) await new Promise(requestAnimationFrame);
      const before = at();
      press("paused");
      return { before, after: at() };
    });
    expect(way.before).toBeLessThan(204);
    expect(way.after).toBe(way.before);
    await expect.poll(() => tipOf(f)).toBe(82);
  });

  test("pencil: is there at once under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const f = await ready(page, "pencil");
    const tip = await f.evaluate((figure) => {
      figure.querySelector<HTMLButtonElement>('button[data-state="paused"]')!.click();
      return figure.querySelector(".tip")!.getAttribute("d");
    });
    expect(tip).toBe("M73.2 61H86.8L80 82Z");
  });

  test("delay: the keyboard moves the slider and clears, and a drawn line appears on both screens", async ({ page }) => {
    const f = await ready(page, "delay");
    await f.getByRole("slider", { name: "Delay" }).press("End");
    await expect(f.locator("output")).toHaveText("300 ms");
    await f.getByRole("button", { name: "Clear" }).press("Enter");
    await expect(f.locator(".ub-screen path.ink").first()).toHaveAttribute("d", "");
    for (const dot of await f.locator(".ub-screen circle").all()) await expect(dot).toBeHidden();
    const pad = f.locator(".ub-screen.ipad");
    await pad.scrollIntoViewIfNeeded();
    const box = (await pad.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.4, { steps: 8 });
    await page.mouse.up();
    for (const ink of await f.locator(".ub-screen path.ink").all()) await expect(ink).toHaveAttribute("d", /^M.+Z$/);
  });

  test("delay: Play brings the demo back after Clear, for someone who can't draw", async ({ page }) => {
    const f = await ready(page, "delay");
    await f.getByRole("button", { name: "Clear" }).press("Enter");
    await f.getByRole("button", { name: "Pause" }).press("Enter");
    await f.getByRole("button", { name: "Play" }).press("Enter");
    await expect(f.locator(".ub-screen path.ink").first()).toHaveAttribute("d", /^M.+Z$/);
  });

  test("delay: opens paused under reduced motion, and Play starts it", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const f = await ready(page, "delay");
    const ink = f.locator(".ub-screen path.ink").first();
    const still = await ink.getAttribute("d");
    await page.waitForTimeout(300);
    expect(await ink.getAttribute("d")).toBe(still);
    await f.getByRole("button", { name: "Play" }).press("Enter");
    await expect(f.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect.poll(() => ink.getAttribute("d")).not.toBe(still);
  });

  test("pairing: each step is picked from the keyboard, and its sentence is announced", async ({ page }) => {
    const f = await ready(page, "pairing");
    await f.getByRole("button", { name: "Allow" }).press("Enter");
    await expect(f.locator("[aria-live]")).toContainText("A person at the PC says yes.");
    await expect(f.getByRole("button", { name: "Allow" })).toHaveAttribute("aria-current", "step");
    await expect(f.locator('g[data-s="2"]')).toHaveClass("on");
    await expect(f.locator("g.on")).toHaveCount(1);
  });

  test("silence: the keyboard runs the pen from touching to gone", async ({ page }) => {
    const f = await ready(page, "silence");
    const slider = f.getByRole("slider", { name: "Silence" });
    await expect(f.locator("[aria-live]")).toContainText("still touching");
    await slider.press("Home");
    for (let i = 0; i < 20; i++) await slider.press("ArrowRight");
    await expect(f.locator("output")).toHaveText("100 ms");
    await expect(f.locator("[aria-live]")).toContainText("has raised the pen");
    await slider.press("End");
    await expect(f.locator("[aria-live]")).toContainText("has taken the pen away");
  });

  test("labels in the figures are at least 12px as shown", async ({ page }) => {
    const f = await ready(page, "pairing");
    for (const step of ["Scan", "Prove", "Allow", "Key", "Draw"]) {
      await f.getByRole("button", { name: step }).click();
      const small = await f.locator("svg").evaluate((svg: SVGSVGElement) => {
        const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
        return [...svg.querySelectorAll("text")]
          .filter((t) => !t.closest("g[data-s]") || t.closest("g[data-s]")!.classList.contains("on"))
          .map((t) => ({ text: t.textContent, px: parseFloat(getComputedStyle(t).fontSize) * scale }))
          .filter((t) => t.px < 12);
      });
      expect(small, step).toEqual([]);
    }
  });
});

test.describe("umbrapen header and Proof lines", () => {
  test("the header drawing stays clear of the title and lead", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const drawing = (await page.locator(".phead .motif-umbra").boundingBox())!;
    for (const sel of [".phead .sig-title", ".phead-lead"]) {
      const box = (await page.locator(sel).boundingBox())!;
      const apart = box.x + box.width <= drawing.x + 1 || box.y >= drawing.y + drawing.height - 1;
      expect(apart, sel).toBe(true);
    }
  });

  test("the Proof stroke draws itself as it scrolls into view", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(PATH);
    const stroke = page.locator(".proof-side svg.proof-pen").first();
    expect(await stroke.evaluate((el) => getComputedStyle(el).animationName)).toBe("sg-proof-draw");
    expect(await stroke.evaluate((el) => getComputedStyle(el).getPropertyValue("animation-timeline"))).toContain("view");
  });

  test("the Proof stroke is drawn in full under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    const strokes = page.locator(".proof-side svg");
    await expect(strokes).toHaveCount(10);
    for (const s of await strokes.all()) {
      expect(await s.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).clipPath])).toEqual(["none", "none"]);
    }
  });
});
