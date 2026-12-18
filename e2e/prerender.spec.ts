import { expect, test } from "@playwright/test";

// The speculation rules in Shell.astro: hovering a same-site link prerenders the
// page, so the click shows it at once. Chrome refuses to finish a prerender while
// automation is attached (status "PrerenderingDisabledByDevTools"), so a test can't
// see the instant swap itself. It checks the part this site controls instead: the
// rules parse, and a hover makes Chrome start prerendering exactly that page.
test("hovering a link makes Chrome prerender that page", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "phones have no hover; one desktop-class run proves the rule");
  const cdp = await page.context().newCDPSession(page);
  const ruleErrors: string[] = [];
  const attempts: string[] = [];
  cdp.on("Preload.ruleSetUpdated", (e) => {
    if (e.ruleSet.errorType) ruleErrors.push(`${e.ruleSet.errorType}: ${e.ruleSet.errorMessage}`);
  });
  cdp.on("Preload.prerenderStatusUpdated", (e) => attempts.push(e.key.url));
  await cdp.send("Preload.enable");

  await page.goto("/", { waitUntil: "networkidle" });
  expect(attempts).toEqual([]); // nothing is prerendered until someone shows intent
  await page.locator(".site-nav").getByRole("link", { name: "About" }).hover();
  await expect.poll(() => attempts.map((url) => new URL(url).pathname)).toContain("/about");
  expect(ruleErrors).toEqual([]);
});

test("links that open elsewhere are never prerendered", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "phones have no hover");
  const cdp = await page.context().newCDPSession(page);
  const attempts: string[] = [];
  cdp.on("Preload.prerenderStatusUpdated", (e) => attempts.push(e.key.url));
  await cdp.send("Preload.enable");

  await page.goto("/", { waitUntil: "networkidle" });
  // The demo link is in the part of satisfactory-dash's card that opens on hover: open the card, then point at the link.
  await page.locator('#work .work-card[data-skin="satisfactory-dash"]').hover({ position: { x: 20, y: 20 } });
  await page.getByRole("link", { name: /^Open the demo/ }).first().hover();
  await page.waitForTimeout(500); // longer than "moderate"'s ~200 ms hover delay
  // Opening the card also points at its stretched title link, a same-site page that may be prerendered; the demo and
  // every other outside link may not.
  expect(attempts.filter((url) => new URL(url).origin !== "http://127.0.0.1:4321")).toEqual([]);
  expect(attempts.map((url) => new URL(url).pathname).every((path) => path.startsWith("/projects/"))).toBe(true);
});

test("the résumé PDF is never prerendered", async ({ page }) => {
  test.skip(page.viewportSize()!.width < 768, "phones have no hover");
  const cdp = await page.context().newCDPSession(page);
  const attempts: string[] = [];
  cdp.on("Preload.prerenderStatusUpdated", (e) => attempts.push(e.key.url));
  await cdp.send("Preload.enable");

  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator("#contact").getByRole("link", { name: "Résumé (PDF)" }).hover();
  await page.waitForTimeout(500);
  expect(attempts).toEqual([]);
});
