// Renders the share pictures (1200 × 630 PNG) in public/og/: default, gpu-fleet, metaphor-refantazio, decisions.
// The other og pictures (satisfactory-dash, lanes, leonardonunez-dev) come from render-covers.mjs.
// Templates and styles are in scripts/og/. Fonts come from public/fonts/; the gpu-fleet bars from
// public/images/gpu-fleet/trial-swimlane.svg; the Metaphor walk from the site's walk data.
// Run: npm run render:og [name ...]   (OG_OUT=<folder> writes somewhere else, to compare)
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";

const OUT = process.env.OG_OUT ?? "public/og";
const read = (p) => readFileSync(p, "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Inlined as data URLs: a page set from a string can't load file:// fonts.
const font = (file) => `data:font/woff2;base64,${readFileSync(`public/fonts/${file}`).toString("base64")}`;
const fontFaces = `
  @font-face { font-family: "Fraunces"; src: url("${font("fraunces-latin-full-normal.woff2")}") format("woff2-variations"); font-weight: 100 900; font-style: normal; font-display: block; }
  @font-face { font-family: "Public Sans"; src: url("${font("public-sans-latin-wght-normal.woff2")}") format("woff2-variations"); font-weight: 100 900; font-style: normal; font-display: block; }`;

// gpu-fleet: one bar per shot, read from the site's own timeline drawing. Stops if the drawing changes,
// because the picture's words ("89 shots", "11:59") would then be wrong.
function swimlane() {
  const svg = read("public/images/gpu-fleet/trial-swimlane.svg");
  const rows = svg.split('<g class="row">').slice(1).map((chunk) => {
    const name = /<title>([^<]+)<\/title>/.exec(chunk)[1];
    const stat = /class="rowstat"[^>]*>([^<]+)</.exec(chunk)[1];
    const bars = [...chunk.matchAll(/<g class="bar done"><title>[^<]*<\/title><rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
    return { name, stat, bars };
  });
  const x0 = Math.min(...rows.flatMap((r) => r.bars.map((b) => b[0])));
  const x1 = Math.max(...rows.flatMap((r) => r.bars.map((b) => b[0] + b[1])));
  const total = rows.reduce((n, r) => n + r.bars.length, 0);
  const wall = /wall time ([\d:]+)/.exec(svg)[1];
  if (total !== 89 || wall !== "11:59") throw new Error(`the timeline changed: ${total} bars, wall time ${wall}`);
  rows.sort((a, b) => b.bars.length - a.bars.length); // the PC first: it did most of the work
  return rows
    .map((r) => {
      const rects = r.bars.map(([x, w]) => `<rect x="${(x - x0).toFixed(2)}" y="0" width="${Math.max(w - 1.2, 0.8).toFixed(2)}" height="46"/>`).join("");
      const jobs = /^(\d+) jobs/.exec(r.stat)[1];
      return `<div class="who">${esc(r.name.replace(/[()]/g, "").replace("PC RX", "PC, RX").replace("Colab T4", "Colab, T4"))} <span>· ${jobs} shots</span></div>` +
        `<svg viewBox="0 0 ${(x1 - x0).toFixed(2)} 46" preserveAspectRatio="none" aria-hidden="true">${rects}</svg>`;
    })
    .join("\n");
}

// Metaphor: the end of the "tower" walk from the site's walk-replay data. A virtual walk on a hand-made
// test map, not game footage; the picture says "Test walk".
function walk() {
  const w = JSON.parse(read("src/components/metaphor/walk/data/tower.json"));
  const map = w.layout.maps[0];
  if (!w.summary.reached) throw new Error("this walk did not reach its target");
  const k = 0.4, pad = 22, X = (z) => pad + z * k, Y = (x) => pad + (x + 200) * k;
  const W = 1200 * k + 2 * pad, Hh = 400 * k + 2 * pad;
  const ground = map.ground.map((g) => `<rect x="${X(g.minZ)}" y="${Y(g.minX)}" width="${(g.maxZ - g.minZ) * k}" height="${(g.maxX - g.minX) * k}" fill="${g.ramp ? "#d8d1c2" : "#ebe5d8"}"/>`).join("");
  const steps = map.ground.filter((g) => g.ramp).map((g) => Array.from({ length: 9 }, (_, i) => { const z = g.minZ + ((i + 1) * (g.maxZ - g.minZ)) / 10; return `<line y1="${Y(g.minX)}" y2="${Y(g.maxX)}" x1="${X(z)}" x2="${X(z)}" stroke="#5c574f" stroke-width="1"/>`; }).join("")).join("");
  const walls = map.walls.map((l) => `<line x1="${X(l.z1)}" y1="${Y(l.x1)}" x2="${X(l.z2)}" y2="${Y(l.x2)}" stroke="#141414" stroke-width="4" stroke-linecap="square"/>`).join("");
  const pts = w.path.map((p) => `${X(p.z).toFixed(1)},${Y(p.x).toFixed(1)}`).join(" ");
  const last = w.path[w.path.length - 1], t = w.layout.objective;
  const cues = w.transcript.filter((e) => e.kind === "cue").map((e) => `<circle cx="${X(e.z)}" cy="${Y(e.x)}" r="6" fill="#f3efe6" stroke="#b83a14" stroke-width="3"/>`).join("");
  return {
    WALK: `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="A top-down test map: a hall, stairs and an upper floor. A straight path runs from the start to the target.">${ground}${steps}${walls}` +
      `<circle cx="${X(t.z)}" cy="${Y(t.x)}" r="${80 * k}" fill="none" stroke="#b83a14" stroke-width="3" stroke-dasharray="6 5"/>` +
      `<polyline points="${pts}" fill="none" stroke="#b83a14" stroke-width="4"/>${cues}` +
      `<circle cx="${X(w.path[0].z)}" cy="${Y(w.path[0].x)}" r="8" fill="#141414"/>` +
      `<circle cx="${X(last.z)}" cy="${Y(last.x)}" r="10" fill="#b83a14" stroke="#141414" stroke-width="3"/></svg>`,
    CUES: String(w.transcript.filter((e) => e.kind === "cue").length),
  };
}

// Decisions: the count bar, from the same file the page reads. Stops if the counts do not add up.
function tally() {
  const data = JSON.parse(read("src/data/records.json"));
  const sum = data.projects.reduce((n, p) => n + p.count, 0);
  if (sum !== data.total) throw new Error(`records.json: the counts add up to ${sum}, not ${data.total}`);
  return {
    TOTAL: String(data.total),
    BAR: data.projects.map((p) => `<i style="flex: ${p.count}"></i>`).join(""),
    LIST: data.projects.map((p) => `<li><i></i><b>${p.count}</b><span>${esc(p.label)}</span></li>`).join(""),
  };
}

const fill = (tpl, map) => Object.entries(map).reduce((s, [k, v]) => s.replaceAll(`<!--${k}-->`, v), read(`scripts/og/${tpl}.tpl.html`));
const pictures = {
  default: () => read("scripts/og/og-default.tpl.html"),
  "gpu-fleet": () => fill("og-gpu-fleet", { LANES: swimlane() }),
  "metaphor-refantazio": () => fill("og-metaphor-refantazio", walk()),
  decisions: () => fill("og-decisions", tally()),
};

const css = read("scripts/og/og.css");
const wanted = process.argv.slice(2);
const names = Object.keys(pictures).filter((n) => !wanted.length || wanted.includes(n));
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const name of names) {
  const html = pictures[name]().replace(/<link rel="stylesheet" href="[^"]*og\.css">/, `<style>${fontFaces}\n${css}</style>`);
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await sharp(png).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}.png`);
}
await browser.close();
