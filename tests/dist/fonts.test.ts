import { describe, it, expect } from "vitest";
import { builtCss, distFileExists, page } from "./helpers";

const css = builtCss();

describe("fonts", () => {
  it("are self-hosted, with no font CDN anywhere", () => {
    expect(css).not.toMatch(/fonts\.(googleapis|gstatic)\.com|jsdelivr|unpkg/);
    for (const file of [
      "fonts/fraunces-latin-full-normal.woff2",
      "fonts/public-sans-latin-wght-normal.woff2",
      "fonts/gochi-hand-latin-400-normal.woff2",
    ]) {
      expect(distFileExists(file), file).toBe(true);
    }
  });

  it("never swap in late (font-display: optional on every face)", () => {
    // Inlined CSS repeats per page, so count distinct faces.
    const faces = [...new Set(css.match(/@font-face\s*{[^}]*}/g) ?? [])];
    expect(faces.length).toBe(4);
    for (const face of faces) expect(face).toMatch(/font-display:\s*optional/);
  });

  it("preloads the two faces every page uses", () => {
    const preloads = page("index.html")
      .querySelectorAll('link[rel="preload"][as="font"]')
      .map((l) => l.getAttribute("href"));
    expect(preloads.sort()).toEqual([
      "/fonts/fraunces-latin-full-normal.woff2",
      "/fonts/public-sans-latin-wght-normal.woff2",
    ]);
  });
});

describe("the sidenote font", () => {
  const preloads = (file: string) =>
    page(file)
      .querySelectorAll('link[rel="preload"][as="font"]')
      .map((l) => l.getAttribute("href"));

  // font-display: optional only uses a font that arrives within ~100 ms, so pages
  // that can show sidenotes preload it; other pages don't pay for it.
  it("is preloaded on pages that can show sidenotes: the kit and case studies without On this page", () => {
    for (const file of ["kit.html", "projects/lanes.html", "projects/leonardonunez-dev.html"]) {
      expect(preloads(file), file).toContain("/fonts/gochi-hand-latin-400-normal.woff2");
    }
  });

  // Case studies with On this page hang their notes in italics instead of drawing yellow sidenotes.
  it("is not preloaded on case studies with On this page", () => {
    for (const file of ["projects/satisfactory-dash.html", "projects/gpu-fleet.html", "projects/metaphor-refantazio.html"]) {
      expect(preloads(file), file).not.toContain("/fonts/gochi-hand-latin-400-normal.woff2");
    }
  });

  // Italics are set by sidenotes and by hung notes, so every case study and the kit preload the italic face.
  it("comes with the italic face preloaded on those pages", () => {
    for (const file of ["kit.html", "projects/satisfactory-dash.html", "projects/gpu-fleet.html", "projects/lanes.html"]) {
      expect(preloads(file), file).toContain("/fonts/public-sans-latin-wght-italic.woff2");
    }
  });

  it("is not preloaded elsewhere", () => {
    for (const file of ["index.html", "about.html", "404.html"]) {
      expect(preloads(file), file).not.toContain("/fonts/gochi-hand-latin-400-normal.woff2");
    }
  });
});

describe("the display face", () => {
  it("is set with SOFT 30 (direction 3)", () => {
    expect(css).toContain('"SOFT" 30');
    expect(css).not.toContain('"SOFT" 50');
  });
});

describe("the 404 page", () => {
  it("asks search engines not to index it", () => {
    expect(page("404.html").querySelector('meta[name="robots"]')?.getAttribute("content")).toBe("noindex");
  });
});
