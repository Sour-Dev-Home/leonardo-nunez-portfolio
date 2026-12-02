// Renders the hand-drawn diagram covers in scripts/covers/*.svg to the work card's
// 1600 × 900 picture in public/covers/ (lossless WebP), with the site's own fonts. For projects
// without a world on /kit (those use render-covers.mjs). Run: npm run render:diagram-covers
import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import sharp from "sharp";

const names = ["gpu-fleet", "metaphor-refantazio"];
// Inlined as data URLs: a page set from a string can't load file:// fonts.
const font = (file) => `data:font/woff2;base64,${readFileSync(`public/fonts/${file}`).toString("base64")}`;
const fontFaces = `
  @font-face { font-family: "Fraunces"; src: url("${font("fraunces-latin-full-normal.woff2")}"); font-weight: 100 900; }
  @font-face { font-family: "Public Sans"; src: url("${font("public-sans-latin-wght-normal.woff2")}"); font-weight: 100 900; }
  @font-face { font-family: "Public Sans"; src: url("${font("public-sans-latin-wght-italic.woff2")}"); font-weight: 100 900; font-style: italic; }
  html, body { margin: 0; }
  svg { display: block; }`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
for (const name of names) {
  const svg = readFileSync(`scripts/covers/${name}.svg`, "utf8");
  await page.setContent(`<!doctype html><style>${fontFaces}</style>${svg}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1600, height: 900 } });
  // Lossless WebP: half the bytes of the PNG for flat diagrams, which keeps the
  // home page's first cover within the Lighthouse budget.
  await sharp(png).webp({ lossless: true }).toFile(`public/covers/${name}.webp`);
}
await browser.close();
