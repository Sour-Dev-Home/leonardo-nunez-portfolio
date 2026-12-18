import { expect, test, type Page } from "@playwright/test";
import { pageTag } from "./pages";

test.use({ reducedMotion: "reduce" }); // anchor jumps are instant, not smooth-scrolled

const headerBottom = (page: Page) =>
  page.locator(".site-header").evaluate((el) => el.getBoundingClientRect().bottom);
const top = (page: Page, selector: string) =>
  page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);

test("the header stays on screen while the page scrolls", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const box = await page.locator(".site-header").boundingBox();
  expect(box?.y).toBe(0);
  await page.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
});

for (const [label, heading] of [
  ["Work", "#work h2"],
  ["Contact", "#contact h2"],
] as const) {
  test(`the ${label} link lands with its heading below the header`, async ({ page, viewport }) => {
    test.skip(label === "Contact" && viewport!.width < 480, "below 30rem the Contact link leaves the bar; the footer carries it");
    await page.goto("/about"); // from another page, so the jump is a full navigation
    await page.locator(".site-nav").getByRole("link", { name: label }).click();
    await expect(page.locator(heading)).toBeInViewport();
    expect(await top(page, heading)).toBeGreaterThanOrEqual(await headerBottom(page));
  });
}

test("the Decisions link opens the Decisions page and is marked as the current page", async ({ page }) => {
  await page.goto("/about");
  await page.locator(".site-nav").getByRole("link", { name: "Decisions" }).click();
  await expect(page).toHaveURL(/\/decisions$/);
  await expect(page.locator(".site-nav a[aria-current='page']")).toHaveText("Decisions");
});

test("the menu stays on one line", async ({ page }) => {
  await page.goto("/decisions");
  const tops = await page.locator(".site-nav a:visible").evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test("on a phone the Contact menu link is hidden and the footer's Email me is the way in", async ({ page, viewport }) => {
  test.skip(viewport!.width >= 480, "from 30rem the Contact link is in the bar");
  await page.goto("/decisions");
  await expect(page.locator(".site-nav").getByRole("link", { name: "Contact" })).toBeHidden();
  await expect(page.locator(".site-nav").getByRole("link", { name: "Decisions" })).toBeVisible();
  await expect(page.locator("footer").getByRole("link", { name: "Email me" })).toBeVisible();
});

test("from 30rem the Contact link is in the bar", async ({ page, viewport }) => {
  test.skip(viewport!.width < 480, "below 30rem it is hidden");
  await page.goto("/decisions");
  await expect(page.locator(".site-nav").getByRole("link", { name: "Contact" })).toBeVisible();
});

test("a sticky section heading never slides under the header", async ({ page, viewport }) => {
  test.skip(viewport!.width < 1024, "section headings are sticky only from 64rem");
  await page.goto("/");
  await page.locator("#work .work-card").last().scrollIntoViewIfNeeded();
  expect(await top(page, "#work h2")).toBeGreaterThanOrEqual(await headerBottom(page));
});

test("decisions: the Chose label is hidden from the eye only, and the approved heavy rules are there", { tag: pageTag("decisions") }, async ({ page }) => {
  await page.goto("/decisions");
  for (const dt of await page.locator(".dec-row.chose dt").all()) await expect(dt).not.toHaveCSS("display", "none");
  await expect(page.locator(".jump")).toHaveCSS("border-top-width", "4px");
  await expect(page.locator(".ending")).toHaveCSS("border-top-width", "4px");
});

test("decisions: the quote's column is wide enough to read", { tag: pageTag("decisions") }, async ({ page }) => {
  for (const width of [1024, 1100, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/decisions");
    expect((await page.locator(".dec-quote").boundingBox())!.width, `${width}px`).toBeGreaterThan(260);
  }
});

test("the name stays whole at 320, 360 and 390 px, light and dark, with the real font", { tag: pageTag("home") }, async ({ page }) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/", { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // The ellipsis is a safety net, so a clipped name must fail here: the text must fit its own box.
      const { scroll, client } = await page.locator(".brand").evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }));
      expect(scroll, `${width}px ${colorScheme}`).toBeLessThanOrEqual(client);
    }
  }
});

test("the name keeps its full size (the body size) at 360 px and wider; only the narrowest phones shrink it", async ({ page }) => {
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/", { waitUntil: "load" });
    const { brand, full } = await page.locator(".brand").evaluate((el) => {
      const probe = document.createElement("span");
      probe.style.fontSize = "var(--step-0)";
      document.body.append(probe);
      const full = getComputedStyle(probe).fontSize;
      probe.remove();
      return { brand: getComputedStyle(el).fontSize, full };
    });
    if (width === 320) expect(Number.parseFloat(brand)).toBeLessThan(Number.parseFloat(full));
    else expect(brand, `${width}px`).toBe(full);
  }
});
