import { expect, test } from "@playwright/test";
import { pageTag } from "./pages";

// Direction 3 ("Loud"): light, large h1; heavy h2; labels and the menu in
// sentence case. Computed styles, so a rule that loses a cascade fight fails here.
test("a case study: heavy h2, h1 at least twice the body size", { tag: pageTag("case-study") }, async ({ page }) => {
  await page.goto("/projects/satisfactory-dash");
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

test("home: the hero sentence is at least 1.5 times the name", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  const size = (sel: string) => page.locator(sel).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(await size(".hero-lede")).toBeGreaterThanOrEqual(1.5 * (await size(".hero h1")));
});

test("home: the hero sentence is in Fraunces, light with two heavy phrases", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/");
  const font = (sel: string) =>
    page.locator(sel).first().evaluate((el) => [getComputedStyle(el).fontFamily, getComputedStyle(el).fontVariationSettings]);
  expect(await font(".hero-lede")).toEqual(await font(".proof-n"));
  expect((await font(".hero-lede"))[0]).toContain("Fraunces");
  await expect(page.locator(".hero-lede")).toHaveCSS("font-weight", "300");
  await expect(page.locator(".hero-lede b").first()).toHaveCSS("font-weight", "800");
});

test("home: the name sits right under its label, and the sentence clears the portrait", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const box = (sel: string) => page.locator(sel).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom };
  });
  expect((await box(".hero-idtext h1")).top - (await box(".hero-idtext .label")).bottom).toBeLessThan(6);
  expect((await box(".hero-lede")).top - (await box(".hero-id")).bottom).toBeGreaterThanOrEqual(32);
});

// On Home the h1 sits beside the portrait, so layout.spec's title check measures it against its own box.
// This one measures what that check stands for: the portrait, the sentence and the proof row share one left edge.
test("home: the hero's first block, its sentence and the proof row start at the same left edge", { tag: pageTag("home") }, async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const left = (sel: string) => page.locator(sel).first().evaluate((el) => el.getBoundingClientRect().left);
  expect(Math.abs((await left(".hero-id")) - (await left(".hero-lede")))).toBeLessThan(1);
  expect(Math.abs((await left(".hero-id")) - (await left(".proof")))).toBeLessThan(1);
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

test("a case study: the way back is tall enough to tap", { tag: pageTag("case-study") }, async ({ page }) => {
  await page.goto("/projects/satisfactory-dash");
  expect(Math.round((await page.locator("main a", { hasText: "Back to all projects" }).boundingBox())!.height)).toBeGreaterThanOrEqual(44);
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
