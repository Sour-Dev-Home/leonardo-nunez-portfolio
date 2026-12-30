import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    bristleBrush: { picture(clear: boolean): Promise<Blob>; resting(): Promise<boolean> };
  }
}

// CI has no graphics chip, so Chrome draws with the processor, which is slow.
test.slow();

async function open(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/brush");
  await page.locator(".bb-stage.is-ready").waitFor({ timeout: 45_000 });
  return errors;
}

/** How many painted pixels the picture has, and the average colour of those. */
const paint = (page: Page) =>
  page.evaluate(async () => {
    const image = await createImageBitmap(await window.bristleBrush.picture(true));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    let count = 0;
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      count++;
      for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    }
    return { count, colour: sum.map((v) => Math.round(v / Math.max(count, 1))) };
  });

async function drag(page: Page) {
  const box = (await page.locator("[data-view]").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.4);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width * (0.2 + i * 0.05), box.y + box.height * 0.4);
  await page.mouse.up();
}

test("paints with the mouse, undoes it and clears", async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator("[data-undo]")).toBeDisabled();
  await expect(page.locator(".bb-start")).toHaveText("Paint here");
  expect((await paint(page)).count).toBe(0);

  await drag(page);
  const first = await paint(page);
  expect(first.count).toBeGreaterThan(5000);
  expect(first.colour[2], "blue paint").toBeGreaterThan(first.colour[0]);
  await expect(page.locator(".bb-start")).toHaveCSS("opacity", "0");

  await page.locator("[data-undo]").click();
  expect((await paint(page)).count).toBe(0);
  await drag(page);
  await page.locator("[data-clear]").click();
  expect((await paint(page)).count).toBe(0);
  expect(errors).toEqual([]);
});

test("a finger paints and does not scroll the page", async ({ page }) => {
  await open(page);
  const box = (await page.locator("[data-view]").boundingBox())!;
  const touch = await page.context().newCDPSession(page);
  const at = (i: number) => [{ x: box.x + box.width * 0.5, y: box.y + box.height * (0.85 - i * 0.05) }];
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(0) });
  for (let i = 1; i <= 12; i++) await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(i) });
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect((await paint(page)).count).toBeGreaterThan(2000);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("the colour chosen is the colour painted", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Flat ink" }).check({ force: true });
  await page.getByRole("radio", { name: "Rust" }).check({ force: true });
  await drag(page);
  const { colour } = await paint(page);
  // #b83a14, give or take the small differences between bristles.
  [184, 58, 20].forEach((v, i) => expect(Math.abs(colour[i] - v)).toBeLessThan(20));
});

test("a new kind of paint leaves the strokes already there as they are", async ({ page }) => {
  await open(page);
  await drag(page);
  await page.getByText("More settings").click();
  await page.getByRole("button", { name: "Dry the paint now" }).click();
  const before = await paint(page);
  await page.getByRole("radio", { name: "Flat ink" }).check({ force: true });
  expect(await paint(page)).toEqual(before);
});

test("shows only the controls the tool uses", async ({ page }) => {
  await open(page);
  await expect(page.locator(".bb-colours")).toBeVisible();
  await page.getByRole("radio", { name: "Scrape" }).check({ force: true });
  await expect(page.locator(".bb-colours")).toBeHidden();
  await expect(page.getByRole("radio", { name: "Nicks" })).toBeAttached();
  await expect(page.locator("[data-hint]")).toContainText("scratch paint away");
});

test("saves the picture with its paper", async ({ page }) => {
  await open(page);
  await drag(page);
  const [download] = await Promise.all([page.waitForEvent("download"), page.locator("[data-save]").click()]);
  expect(download.suggestedFilename()).toBe("bristle-brush.png");
  const corner = await page.evaluate(async () => {
    const image = await createImageBitmap(await window.bristleBrush.picture(false));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    return [...context.getImageData(4, 4, 1, 1).data];
  });
  expect(corner[3]).toBe(255);
  expect(corner[0]).toBeGreaterThan(200);
});

test("stops drawing when nothing moves", async ({ page }) => {
  await open(page);
  await page.getByRole("radio", { name: "Dry", exact: true }).check({ force: true });
  await drag(page);
  await expect.poll(() => page.evaluate(() => window.bristleBrush.resting()), { timeout: 20_000 }).toBe(true);
});

test("says what is wrong when the browser has no WebGL2", async ({ page }) => {
  // The brush runs in a worker, which an init script does not reach, so its script is served with WebGL2 taken away.
  await page.route(/brush\.worker/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: `OffscreenCanvas.prototype.getContext = () => null;${await response.text()}` });
  });
  await page.goto("/brush");
  await expect(page.getByRole("alert")).toContainText("needs WebGL2");
  await expect(page.locator("[data-save]")).toBeDisabled();
});

test("shows a reference picture, hides it, and says when a file is not a picture", async ({ page }) => {
  const errors = await open(page);
  await page.getByText("More settings").click();
  const picture = page.getByRole("img", { name: "Your reference picture" });
  const file = page.locator("[data-ref-file]");
  await expect(picture).toBeHidden();

  await file.setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from("not a picture") });
  await expect(page.getByRole("button", { name: "could not be opened" })).toBeVisible();
  await expect(picture).toBeHidden();

  await file.setInputFiles("public/images/brush/flat.webp");
  await expect(picture).toBeVisible();
  const drawn = await picture.evaluate((el: HTMLCanvasElement) => {
    const { data } = el.getContext("2d")!.getImageData(0, 0, el.width, el.height);
    return { wide: el.width > el.height, dark: data.some((v, i) => i % 4 === 0 && v < 60 && data[i + 3] === 255) };
  });
  expect(drawn).toEqual({ wide: true, dark: true });

  await page.getByRole("button", { name: "Hide the reference picture" }).click();
  await expect(picture).toBeHidden();
  await expect(page.getByRole("button", { name: "Add a reference picture" })).toBeVisible();
  expect(errors).toEqual([]);
});
