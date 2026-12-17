import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { page } from "./helpers";

describe("media reserves its space before it loads", () => {
  const pages = readdirSync(join(process.cwd(), "dist"), { recursive: true, encoding: "utf-8" })
    .filter((f) => f.endsWith(".html"))
    .map((f) => f.replace(/\\/g, "/"));

  it("gives every img and video a width and height", () => {
    const missing = pages.flatMap((file) =>
      page(file)
        .querySelectorAll("img, video")
        .filter((el) => !el.getAttribute("width") || !el.getAttribute("height"))
        .map((el) => `${file}: <${el.tagName.toLowerCase()} ${el.getAttribute("src") ?? el.getAttribute("poster")}>`),
    );
    expect(missing).toEqual([]);
  });

  it("ships the satis cover stills at their sizes", async () => {
    const card = await sharp(join(process.cwd(), "dist/covers/satisfactory-dash.webp")).metadata();
    const og = await sharp(join(process.cwd(), "dist/og/satisfactory-dash.png")).metadata();
    expect([card.width, card.height, og.width, og.height]).toEqual([1600, 900, 1200, 630]);
  });

  it("ships the lanes cover stills at their sizes", async () => {
    const card = await sharp(join(process.cwd(), "dist/covers/lanes.webp")).metadata();
    const og = await sharp(join(process.cwd(), "dist/og/lanes.png")).metadata();
    expect([card.width, card.height, og.width, og.height]).toEqual([1600, 900, 1200, 630]);
  });

  it("ships the leonardonunez.dev cover stills at their sizes", async () => {
    const card = await sharp(join(process.cwd(), "dist/covers/leonardonunez-dev.webp")).metadata();
    const og = await sharp(join(process.cwd(), "dist/og/leonardonunez-dev.png")).metadata();
    expect([card.width, card.height, og.width, og.height]).toEqual([1600, 900, 1200, 630]);
  });

  it.each(["default", "gpu-fleet", "metaphor-refantazio", "decisions"])(
    "ships og/%s.png at 1200 × 630, under 300,000 bytes",
    async (name) => {
      const file = join(process.cwd(), `dist/og/${name}.png`);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height]).toEqual([1200, 630]);
      expect(statSync(file).size).toBeLessThan(300_000);
    },
  );

  it.each(["gpu-fleet", "metaphor-refantazio"])("ships the %s diagram cover at 1600 × 900", async (name) => {
    const card = await sharp(join(process.cwd(), `dist/covers/${name}.webp`)).metadata();
    expect([card.width, card.height]).toEqual([1600, 900]);
  });
});
