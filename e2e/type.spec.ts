import { expect, test } from "@playwright/test";
import { pageTag } from "./pages";

// Direction 3 ("Loud"): light, large h1; heavy h2; labels and the menu in
// sentence case. Computed styles, so a rule that loses a cascade fight fails here.
test("a case study: heavy h2, h1 at least twice the body size", { tag: pageTag("lanes") }, async ({ page }) => {
  await page.goto("/projects/lanes");
  const h2Weight = await page
    .locator(".case-study-body h2")
    .first()
    .evaluate((el) => Number(getComputedStyle(el).fontWeight));
  expect(h2Weight).toBeGreaterThanOrEqual(700);
  const h1 = await page.locator("h1").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const body = await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));
  expect(h1).toBeGreaterThanOrEqual(body * 2);
});

test("home: the menu is not in capitals", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  const transforms = await page
    .locator(".site-nav a")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).textTransform));
  expect(transforms.length).toBeGreaterThan(0);
  for (const t of transforms) expect(t).toBe("none");
});

test("home: the headline is the h1, in Fraunces, light with its second half heavy", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero h1")).toHaveCount(1);
  const family = await page.locator(".hero h1").evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el).fontVariationSettings]);
  expect(family[0]).toContain("Fraunces");
  await expect(page.locator(".hero-lede")).toHaveCSS("font-weight", "300");
  await expect(page.locator(".hero-lede b").first()).toHaveCSS("font-weight", "800");
  const size = (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(await size(".hero-lede")).toBeGreaterThanOrEqual(1.5 * (await size(".hero-more")));
});

test("home: the portrait is larger (about 220-300px wide) beside the headline from 640px, and above it on a phone", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const m = await page.evaluate(() => {
    const img = document.querySelector(".hero-portrait")!.getBoundingClientRect();
    const h1 = document.querySelector(".hero h1")!.getBoundingClientRect();
    return { w: img.width, imgRight: img.right, imgBottom: img.bottom, h1Left: h1.left, h1Top: h1.top };
  });
  const wide = (page.viewportSize()?.width ?? 0) >= 640;
  if (wide) {
    expect(m.w).toBeGreaterThanOrEqual(215);
    expect(m.w).toBeLessThanOrEqual(305);
    expect(m.h1Left).toBeGreaterThanOrEqual(m.imgRight);
  } else {
    expect(m.h1Top).toBeGreaterThanOrEqual(m.imgBottom - 1);
  }
});

test("home: there is no numbers row", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".proof, .proof-row, .proof-n")).toHaveCount(0);
});

test("about: the Background label is not in capitals", { tag: pageTag("about") }, async ({ page }) => {
  await page.goto("/about");
  const t = await page.locator("#background .kicker").evaluate((el) => getComputedStyle(el).textTransform);
  expect(t).toBe("none");
});

test("about: light h1, 4px section rules, footer links tall enough to tap", { tag: pageTag("about") }, async ({ page }) => {
  await page.goto("/about");
  await expect(page.locator("h1").first()).toHaveCSS("font-weight", "300");
  const sections = page.locator("main .section");
  expect(await sections.count()).toBeGreaterThan(0);
  for (const section of await sections.all()) await expect(section).toHaveCSS("border-top-width", "4px");
  for (const link of await page.locator(".site-footer a").all()) {
    expect(Math.round((await link.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
  }
});

test("a case study: the way back is tall enough to tap", { tag: pageTag("lanes") }, async ({ page }) => {
  await page.goto("/projects/lanes");
  expect(Math.round((await page.locator("main a", { hasText: "All projects" }).boundingBox())!.height)).toBeGreaterThanOrEqual(44);
});

// The head of every case study (drawing: mock-case.html): a very heavy name, a light Fraunces sentence one step
// below it, the facts in the text face. Computed styles, so a rule that loses a cascade fight fails here.
// (lanes: a page with the head; the rail pages bring their own, which gpu-fleet-page.spec.ts and satisfactory-dash-page.spec.ts check)
test("a case study: heavy name, light Fraunces sentence, facts in Public Sans", { tag: pageTag("lanes") }, async ({ page }) => {
  await page.goto("/projects/lanes");
  const h1 = page.locator(".cs-head h1");
  await expect(h1).toHaveCSS("font-weight", "800");
  expect(await h1.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Fraunces");
  const size = (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const step4 = await page.evaluate(() => {
    const probe = document.createElement("i");
    probe.style.fontSize = "var(--step-4)";
    document.body.append(probe);
    const px = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return px;
  });
  // --step-4, except on phones, where it is 5% smaller so "leonardonunez." fits (layout.spec: no sideways scroll).
  const phone = (page.viewportSize()?.width ?? 0) <= 640;
  expect(await size(".cs-head h1")).toBeCloseTo(phone ? step4 * 0.95 : step4, 1);
  const sum = page.locator(".cs-sum");
  await expect(sum).toHaveCSS("font-weight", "300");
  expect(await sum.evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Fraunces");
  expect(await size(".cs-sum")).toBeGreaterThanOrEqual(1.5 * (await size(".cs-facts")));
  expect(await page.locator(".cs-facts .meta").first().evaluate((el) => getComputedStyle(el).fontFamily)).toContain("Public Sans");
});

test("a case study ends with the next project's name in heavy Fraunces and one filled button", { tag: pageTag("case-study") }, async ({ page }) => {
  await page.goto("/projects/satisfactory-dash");
  await expect(page.locator(".ending .next strong")).toHaveCSS("font-weight", "800");
  await expect(page.locator(".ending .next strong")).toContainText("lanes →");
  await expect(page.locator(".ending .btn")).toHaveCount(1);
});

test("kit: meta is muted, and every section has the 4px rule", { tag: pageTag("kit") }, async ({ page }) => {
  await page.goto("/kit");
  const [meta, muted] = await page.locator("p.meta").first().evaluate((el) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--muted)";
    el.append(probe);
    return [getComputedStyle(el).color, getComputedStyle(probe).color];
  });
  expect(meta).toBe(muted);
  for (const section of await page.locator(".kit-writing").all()) await expect(section).toHaveCSS("border-top-width", "4px");
});

test("kit: in high-contrast mode the button keeps a box and a status keeps its dot", { tag: pageTag("kit") }, async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/kit");
  // Forced colours drop backgrounds and shadows; borders stay.
  await expect(page.locator(".btn").first()).toHaveCSS("border-top-width", "1px");
  const dots = await page
    .locator(".status")
    .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el, "::before").borderTopWidth)));
  expect(dots.length).toBeGreaterThanOrEqual(3);
  for (const dot of dots) expect(dot).toBeGreaterThan(0);
});

test("kit: a shipped project's dot is solid, and the other marks are rings", { tag: pageTag("kit") }, async ({ page }) => {
  await page.goto("/kit");
  const hole = (sel: string) =>
    page.locator(sel).first().evaluate((el) => {
      const s = getComputedStyle(el, "::before");
      return parseFloat(s.width) - 2 * parseFloat(s.borderTopWidth);
    });
  expect(await hole(".status:not(.is-building, .is-retired)")).toBeLessThanOrEqual(0);
  expect(await hole(".status.is-building")).toBeGreaterThan(2);
  expect(await hole(".status.is-retired")).toBeGreaterThan(2);
});
