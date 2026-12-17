import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { SITE, builtPages, distFileExists, metaContent, page } from "./helpers";

function readDist(file: string): string {
  return readFileSync(join(process.cwd(), "dist", file), "utf-8");
}

/** The URL a built page is served at (build.format is "file": slashless URLs). */
function urlOf(file: string): string {
  if (file === "index.html") return `${SITE}/`;
  return `${SITE}/${file.replace(/\.html$/, "")}`;
}

describe("sitemap.xml", () => {
  it("exists", () => {
    expect(distFileExists("sitemap.xml")).toBe(true);
  });

  it("lists every page except the kit and the 404, and nothing else", () => {
    const locs = [...readDist("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expected = builtPages()
      .filter((f) => f !== "kit.html" && f !== "404.html")
      .map(urlOf);
    expect([...locs].sort()).toEqual([...expected].sort());
    for (const loc of locs) expect(loc).not.toMatch(/kit|404/);
  });
});

describe("robots.txt", () => {
  it("points to the sitemap", () => {
    expect(readDist("robots.txt")).toMatch(/^Sitemap: https:\/\/leonardonunez\.dev\/sitemap\.xml\r?$/m);
  });
});

describe("Person data", () => {
  const blocks = (file: string) => page(file).querySelectorAll('script[type="application/ld+json"]');

  it("is on Home once, parses, and holds no contact details", () => {
    const found = blocks("index.html");
    expect(found).toHaveLength(1);
    const text = found[0].text;
    const data = JSON.parse(text);
    expect(data["@type"]).toBe("Person");
    expect(text).not.toMatch(/@[\w-]+\.\w+/);
    expect(text).not.toMatch(/mailto/i);
    for (const key of ["email", "address", "telephone", "image"]) expect(data).not.toHaveProperty(key);
  });

  it("is not on About or a case study", () => {
    expect(blocks("about.html")).toHaveLength(0);
    expect(blocks("projects/satisfactory-dash.html")).toHaveLength(0);
  });
});

describe("og:type", () => {
  it("is website on the 404 page and About, article on a case study", () => {
    expect(metaContent(page("404.html"), 'meta[property="og:type"]')).toBe("website");
    expect(metaContent(page("about.html"), 'meta[property="og:type"]')).toBe("website");
    expect(metaContent(page("projects/satisfactory-dash.html"), 'meta[property="og:type"]')).toBe("article");
  });
});
