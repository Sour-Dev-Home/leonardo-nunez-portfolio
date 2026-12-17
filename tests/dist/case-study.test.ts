import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { SITE, page, metaContent, hrefs, distFileExists, builtPages } from "./helpers";
import { RUNNABLE_SCRIPTS } from "./budget";

const GH = "https://github.com/Sour-Dev-Home/satisfactory-dash/blob/main/";

describe("satisfactory-dash case study", () => {
  const doc = page("projects/satisfactory-dash.html");

  it("has its own title, canonical URL and article preview", () => {
    expect(doc.querySelector("title")?.text).toBe("satisfactory-dash | Leonardo Nunez");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      `${SITE}/projects/satisfactory-dash`,
    );
    expect(metaContent(doc, 'meta[property="og:type"]')).toBe("article");
    expect(metaContent(doc, 'meta[name="description"]')).toMatch(/^A Satisfactory server dashboard/);
  });

  // The page is concept D (a rail and one text column): its sections, figures, sources and proofs are in
  // satisfactory-dash.test.ts. Here: what every case study page has.
  it("renders the heading and the stack (in the rail, with its facts) and keeps the demo", () => {
    expect(doc.querySelector("h1")?.text).toBe("satisfactory-dash");
    expect(doc.querySelector(".rail-facts")?.text.replace(/\s+/g, " ")).toContain("Shipped · public demo");
    const links = hrefs(doc);
    expect(links).toContain("/");
    expect(links).toContain("https://demo.satis-manager.com");
    expect(links).toContain("https://satis-manager.com");
    // ADR-0066 deleted the Node agent's and the Electron app's workspaces, so links into them 404.
    for (const gone of ["agent/", "server-manager/"]) {
      expect(links.filter((h) => h.startsWith(GH + gone)), gone).toEqual([]);
    }
  });

  it("keeps its figures in the satis world, with no cover above the heading", () => {
    expect(doc.querySelector(".satis-cover")).toBeNull();
    expect(doc.querySelector('.world-satis figure[data-figure="outage"]')).not.toBeNull();
    expect(doc.querySelector('figure[data-figure="cutover"]')).not.toBeNull();
  });

  it("references media that is actually in the build", () => {
    const media = [
      ...doc.querySelectorAll("video source").map((s) => s.getAttribute("src") ?? ""),
      ...doc.querySelectorAll(".case-study-body img").map((i) => i.getAttribute("src") ?? ""),
    ];
    expect(media).toContain("/demo/satisfactory-dash-walkthrough.mp4");
    for (const src of media) {
      expect(distFileExists(src.slice(1)), src).toBe(true);
    }
  });

  // Replaces "ships no JavaScript": the figures run here, within the page's budget (budget.ts).
  it("runs only its own module scripts, from the build", () => {
    const scripts = doc.querySelectorAll(RUNNABLE_SCRIPTS);
    expect(scripts.length).toBeGreaterThan(0);
    for (const s of scripts) expect(s.getAttribute("type")).toBe("module");
  });

  it("uses a link-preview image made from its cover", () => {
    expect(metaContent(doc, 'meta[property="og:image"]')).toBe(`${SITE}/og/satisfactory-dash.png`);
    expect(distFileExists("og/satisfactory-dash.png")).toBe(true);
    expect(distFileExists("covers/satisfactory-dash.webp")).toBe(true);
  });
});

describe("data-only projects", () => {
  it("get no page", () => {
    expect(distFileExists("projects/local-worker.html")).toBe(false);
  });
});

// Source comments are notes for whoever edits the layout, not copy: an HTML comment in an .astro
// file ships to every visitor. React's empty "<!-- -->" text separators are the only comments left.
describe("every case study", () => {
  const studies = builtPages().filter((f) => f.startsWith("projects/"));

  it("is built", () => {
    expect(studies.length).toBeGreaterThanOrEqual(3);
  });

  it.each(studies)("%s ships no source comments", (file) => {
    const html = readFileSync(join(process.cwd(), "dist", file), "utf-8");
    const comments = [...html.matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1].trim()).filter(Boolean);
    expect(comments).toEqual([]);
  });
});

describe("every case study", () => {
  const names = readdirSync(join(process.cwd(), "dist", "projects")).filter((f) => f.endsWith(".html"));

  it("never links to itself from its own content", () => {
    expect(names).toHaveLength(5);
    for (const name of names) {
      const self = `/projects/${name.replace(".html", "")}`;
      const links = page(`projects/${name}`).querySelectorAll("main a").map((a) => a.getAttribute("href"));
      expect(links, name).not.toContain(self);
    }
  });
});
