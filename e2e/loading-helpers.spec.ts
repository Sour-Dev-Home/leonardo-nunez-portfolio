import { expect, test } from "@playwright/test";
import { overlaps, realFonts, scrubAnimations } from "./loading";

// The detectors are only useful if they can fail, so check them on pages built
// to contain (or not contain) the problem.
test.describe("loading helpers", () => {
  test("overlaps reports two paragraphs drawn on top of each other", async ({ page }) => {
    await page.setContent(`
      <p style="position:absolute;top:10px;left:10px;width:200px">First</p>
      <p style="position:absolute;top:15px;left:20px;width:200px">Second</p>`);
    expect(await overlaps(page)).toHaveLength(1);
  });

  test("overlaps ignores content inside a closed details element", async ({ page }) => {
    await page.setContent(`
      <p>Visible paragraph</p>
      <details><summary>More</summary><p style="margin-top:-40px">Hidden text</p></details>`);
    expect(await overlaps(page)).toEqual([]);
  });

  // A hung part floats beside its paragraph, whose box still runs under it while its lines wrap round.
  test("overlaps ignores a paragraph whose lines wrap round a floated part", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <p style="width:400px;font:16px sans-serif">${"A paragraph that wraps round the floated part beside it. ".repeat(6)}</p>`);
    expect(await overlaps(page)).toEqual([]);
  });

  test("overlaps still reports a floated part drawn over a paragraph's text", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <p style="position:absolute;top:8px;left:20px;width:300px;font:16px sans-serif">
        ${"A paragraph that is drawn straight over the floated part. ".repeat(3)}</p>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("overlaps ignores a list item whose lines wrap round a floated part", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <ul style="width:400px;font:16px sans-serif;margin:0;padding:0;list-style:none"><li>${"An item that wraps round the floated part beside it. ".repeat(6)}</li></ul>`);
    expect(await overlaps(page)).toEqual([]);
  });

  // The float's own box is short, but what it holds runs past it onto the text below.
  test("overlaps reports a hung number that spills out of its float onto the text", async ({ page }) => {
    await page.setContent(`
      <aside class="hang" style="float:left;width:100px;height:30px"><b style="display:block;height:200px;font:16px sans-serif">11:59</b></aside>
      <p style="width:400px;font:16px sans-serif">${"A paragraph that runs on under the spilled number. ".repeat(6)}</p>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("overlaps reports text inside a float that spills out of it onto a paragraph", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;height:20px"><p style="font:16px sans-serif">${"Long hung text that runs past the bottom of its float. ".repeat(4)}</p></aside>
      <p style="width:400px;font:16px sans-serif">${"A paragraph that runs on under the spilled text. ".repeat(6)}</p>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("overlaps reports a paragraph with a background drawn under a float, even when its lines wrap round it", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <p style="width:400px;font:16px sans-serif;background:#eee">${"A paragraph that wraps round the floated part beside it. ".repeat(6)}</p>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("overlaps reports a table whose box runs under a float although its text does not", async ({ page }) => {
    // A fixed 700px box, so a phone-sized window does not push the table below the float.
    await page.setContent(`<div style="width:700px">
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <table style="position:relative;left:-60px;width:400px;font:16px sans-serif;background:#eee"><tr><td style="text-align:right">Cell</td></tr></table></div>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("overlaps reports a figure that covers a float although its text does not", async ({ page }) => {
    await page.setContent(`
      <aside style="float:left;width:100px;margin-right:20px"><p>Hung part</p></aside>
      <figure style="margin:0;width:400px;height:80px;text-align:right;font:16px sans-serif"><span>Caption</span></figure>`);
    expect((await overlaps(page)).length).toBeGreaterThan(0);
  });

  test("scrubAnimations freezes a CSS animation at the requested point", async ({ page }) => {
    await page.setContent(`
      <style>@keyframes slide { from { margin-left: 0 } to { margin-left: 100px } }</style>
      <p id="box" style="animation: slide 1s linear both">Box</p>`);
    expect(await scrubAnimations(page, 0.5)).toBe(1);
    expect(await page.$eval("#box", (el) => getComputedStyle(el).marginLeft)).toBe("50px");
  });
});

test("realFonts: a late font is still the one on the page", async ({ page }) => {
  await page.route(/italic\.woff2/, async (route) => {
    await new Promise((done) => setTimeout(done, 600));
    await route.continue();
  });
  await realFonts(page);
  await page.goto("/", { waitUntil: "networkidle" });
  const quote = page.getByText("A hooded woman sits down").last();
  await quote.scrollIntoViewIfNeeded();
  const cdp = await page.context().newCDPSession(page);
  await quote.evaluate((el) => el.setAttribute("data-quote", ""));
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "[data-quote]" });
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  expect(fonts.map((f) => f.isCustomFont)).toEqual([true]);
});
