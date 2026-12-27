import { describe, it, expect } from "vitest";
import { builtCss, builtPages, distFileExists, page, pageCss } from "./helpers";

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
    // The site's four, the three of the case-page headers' marks (signature-fonts.css), and the PC window's in
    // Umbrapen's pencil figure, Underlid's "lights off", and the narrowed system serif behind Underlid's name.
    expect(faces.length).toBe(10);
    for (const face of faces) expect(face).toMatch(/font-display:\s*optional/);
  });

  it("loads and preloads Gabarito on Umbrapen's case page only", () => {
    const file = "/fonts/gabarito-latin-700-normal.woff2";
    expect(distFileExists(file)).toBe(true);
    expect(distFileExists("fonts/LICENSE-gabarito.txt")).toBe(true);
    expect(pageCss("projects/umbrapen.html")).toContain(file);
    expect(page("projects/umbrapen.html").querySelector(`link[rel="preload"][as="font"][href="${file}"]`)).not.toBeNull();
    const others = builtPages().filter((other) => other !== "projects/umbrapen.html");
    expect(others.length).toBeGreaterThan(5);
    for (const other of others) {
      expect(pageCss(other), other).not.toMatch(/gabarito/i);
      expect(page(other).querySelector(`link[href="${file}"]`), other).toBeNull();
    }
  });

  it("loads the header-mark faces on the three rail case pages only", () => {
    const has = (file: string, name: string) => pageCss(file).includes(name);
    for (const name of ["special-elite", "big-shoulders-stencil-display", "mrs-saint-delafield"]) {
      expect(distFileExists(`fonts/${name}-latin-${name === "big-shoulders-stencil-display" ? 800 : 400}-normal.woff2`), name).toBe(true);
      expect(distFileExists(`fonts/LICENSE-${name}.txt`), name).toBe(true);
      for (const file of ["index.html", "about.html", "projects/lanes.html", "kit.html"]) expect(has(file, name), `${file} ${name}`).toBe(false);
      for (const file of ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio"]) expect(has(`projects/${file}.html`, name), file).toBe(true);
    }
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

// The faded header marks use faces with font-display: optional, which a late font never replaces; so each case
// page preloads its own face (and no other page, and no other case page, preloads it).
describe("the header-mark faces", () => {
  const FACE: Record<string, string> = {
    "gpu-fleet": "/fonts/special-elite-latin-400-normal.woff2",
    "satisfactory-dash": "/fonts/big-shoulders-stencil-display-latin-800-normal.woff2",
    "metaphor-refantazio": "/fonts/mrs-saint-delafield-latin-400-normal.woff2",
  };
  const markPreloads = (file: string) =>
    page(file)
      .querySelectorAll('link[rel="preload"][as="font"]')
      .map((l) => l.getAttribute("href")!)
      .filter((h) => Object.values(FACE).includes(h));

  it("are preloaded each on its own case page only, as crossorigin woff2", () => {
    for (const [slug, face] of Object.entries(FACE)) {
      expect(markPreloads(`projects/${slug}.html`), slug).toEqual([face]);
      const link = page(`projects/${slug}.html`).querySelector(`link[rel="preload"][href="${face}"]`)!;
      expect(link.getAttribute("type")).toBe("font/woff2");
      expect(link.hasAttribute("crossorigin")).toBe(true);
    }
    for (const file of ["index.html", "about.html", "kit.html", "projects/lanes.html"]) expect(markPreloads(file), file).toEqual([]);
  });
});

describe("the sidenote font", () => {
  const preloads = (file: string) =>
    page(file)
      .querySelectorAll('link[rel="preload"][as="font"]')
      .map((l) => l.getAttribute("href"));

  // font-display: optional only uses a font that arrives within ~100 ms, so pages
  // that can show sidenotes preload it; other pages don't pay for it.
  it("is preloaded on pages that can show sidenotes", () => {
    for (const file of ["kit.html", "projects/satisfactory-dash.html"]) {
      expect(preloads(file), file).toContain("/fonts/gochi-hand-latin-400-normal.woff2");
    }
  });

  // Sidenote pages also set italics (the note's lead, emphasis in long prose).
  it("comes with the italic face preloaded on those pages", () => {
    for (const file of ["kit.html", "projects/satisfactory-dash.html"]) {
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
