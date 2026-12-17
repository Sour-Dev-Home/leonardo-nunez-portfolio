import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { SITE, page, metaContent, hrefs, distFileExists, builtPages, isOrderedSubset, SECTION_NAMES, READ_LIMIT, visibleReadWords } from "./helpers";
import linksBefore from "./satisfactory-links.json";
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

  it("renders the heading, stack and every section", () => {
    expect(doc.querySelector("h1")?.text).toBe("satisfactory-dash");
    expect(doc.querySelector(".cs-stack")?.text.split(" · ")).toContain("PostgreSQL");
    const h2 = doc.querySelectorAll(".case-study-body h2").map((h) => h.text.trim());
    expect(h2).toEqual(["In short", "The problem", "The approach", "Results", "Trade-offs"]);
    expect(isOrderedSubset(h2, SECTION_NAMES)).toBe(true);
    // There is no "What's next": the page has none and invents none.
    expect(h2).not.toContain("What’s next");
    expect(doc.querySelectorAll(".case-study-body h3").map((h) => h.text.trim())).toEqual([
      "Finding the bottleneck",
      "The production planner",
      "How data gets in",
      "The move to AWS",
      "Keeping it running",
      "Shipping it",
      "Moving the agent into the game",
      "The mod’s workflow",
      "One way in",
      "How to set it up",
      "How it was built",
    ]);
  });

  it("opens with In short: a paragraph of 80 words or fewer", () => {
    const first = doc.querySelector(".case-study-body h2")!;
    expect(first.text.trim()).toBe("In short");
    const p = first.nextElementSibling!;
    expect(p.tagName).toBe("P");
    expect(p.text.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(p.text).toContain("public demo");
  });

  it(`shows at most ${READ_LIMIT} words to the end of Results (closed details, figures and Sources not counted)`, () => {
    const n = visibleReadWords(doc.querySelector(".case-study-body")!);
    expect(n, `${n} visible words`).toBeLessThanOrEqual(READ_LIMIT);
    expect(n).toBeGreaterThan(500); // a page shortened to nothing would pass the limit
  });

  it("never stacks closed lines: no details directly after a details", () => {
    for (const d of doc.querySelectorAll(".case-study-body details")) {
      expect(d.nextElementSibling?.tagName === "DETAILS", d.querySelector("summary")?.text ?? "").toBe(false);
    }
  });

  it("states outcomes in Results, with at least three of them", () => {
    const body = doc.querySelector(".case-study-body")!;
    const h2 = body.querySelectorAll("h2").find((h) => h.text.trim() === "Results")!;
    const items = h2.nextElementSibling!.querySelectorAll("li");
    expect(items.length).toBeGreaterThanOrEqual(3);
    expect(h2.nextElementSibling!.text).toContain("29.925");
  });

  it("keeps record and issue links out of sentences: they sit in a Sources line", () => {
    const body = doc.querySelector(".case-study-body")!;
    const loose = body
      .querySelectorAll("a")
      .filter((a) => !a.closest(".sources") && /^(ADR[ -]?\d|#\d+$)/.test(a.text.trim()))
      .map((a) => a.text.trim());
    expect(loose).toEqual([]);
    // one line per group of parts, not one every few lines
    const sources = body.querySelectorAll("p.sources").length;
    expect(sources).toBeGreaterThanOrEqual(4);
    expect(sources).toBeLessThanOrEqual(6);
  });

  it("writes a record as 'ADR 0055', never 'ADR-0055', and links 0034 and 0043 to the Decisions page first", () => {
    expect(doc.querySelector(".case-study-body")!.text).not.toMatch(/ADR-\d/);
    const links = hrefs(doc);
    expect(links).toContain("/decisions#d-s0034");
    expect(links).toContain("/decisions#d-s0043");
    const labels = doc.querySelectorAll(".sources a").map((a) => a.text.trim());
    expect(labels).toContain("Decision 0034");
    expect(labels).toContain("Decision 0043");
    expect(labels.indexOf("Decision 0034")).toBeLessThan(labels.indexOf("ADR 0034"));
  });

  // The cover repeated the page's own heading, so it only makes the card and preview stills.
  it("places both figures in the article, with no cover above the heading", () => {
    expect(doc.querySelector(".satis-cover")).toBeNull();
    expect(doc.querySelector('.world-satis figure[data-figure="outage"]')).not.toBeNull();
    expect(doc.querySelector('figure[data-figure="cutover"]')).not.toBeNull();
  });

  it("keeps the deeper material in closed 'More detail' sections", () => {
    const details = doc.querySelectorAll(".case-study-body details");
    expect(details.filter((d) => /More detail/.test(d.querySelector("summary")?.text ?? "")).length).toBeGreaterThanOrEqual(2);
    for (const d of details) expect(d.hasAttribute("open")).toBe(false);
  });

  it("links every claim's source in the public repo", () => {
    const links = hrefs(doc);
    expect(links).toContain("/");
    for (const path of [
      "frontend/src/components/DataAge.tsx",
      "docs-vault/wiki/decisions/0058-native-readers-remove-frm.md",
      "docs-vault/wiki/decisions/0066-mod-only-retire-node-agent-and-direct-poll.md",
      "infra/aws/ecs.tf",
      "docs-vault/wiki/runbooks/aws.md",
      "docs-vault/wiki/decisions/0031-edge-agent.md",
      "docs-vault/wiki/decisions/0034-backend-on-aws.md",
      "docs-vault/wiki/decisions/0035-backups-off-aws.md",
    ]) {
      expect(links.some((h) => h.startsWith(GH + path)), path).toBe(true);
    }
    // ADR-0066 deleted the Node agent's and the Electron app's workspaces, so links into them 404.
    for (const gone of ["agent/", "server-manager/"]) {
      expect(links.filter((h) => h.startsWith(GH + gone)), gone).toEqual([]);
    }
    expect(links).toContain("https://demo.satis-manager.com");
    expect(links).toContain("https://satis-manager.com");
  });

  // The source links the page had before the content pass (step 14), as paths under the GitHub organisation.
  it("keeps every source link the page had before it was shortened", () => {
    const links = new Set(hrefs(doc));
    expect(linksBefore.filter((path) => !links.has(`https://github.com/Sour-Dev-Home/${path}`))).toEqual([]);
  });

  // With every "More detail" closed, a sentence may not lean on something inside one.
  it("makes sense with everything closed", () => {
    const body = doc.querySelector(".case-study-body")!;
    const open = body.querySelectorAll("p, li").filter((p) => !p.closest("details")).map((p) => p.text);
    for (const dangling of [/^That is the logical factory/, /^The questions were answered/, /last retirement step/]) {
      expect(open.filter((t) => dangling.test(t.trim()))).toEqual([]);
    }
  });

  it("links an issue number to that issue, not to a file", () => {
    const a = doc.querySelectorAll(".case-study-body a").find((l) => l.text.trim() === "#425");
    expect(a?.getAttribute("href")).toBe("https://github.com/Sour-Dev-Home/satisfactory-dash/issues/425");
  });

  it("tells how it was built in a hung note: three agents first, then lanes", () => {
    const notes = doc.querySelectorAll(".case-study-body .hang-note").map((n) => n.text);
    expect(notes.some((t) => /architect/.test(t) && /lanes/i.test(t))).toBe(true);
    expect(doc.querySelectorAll(".case-study-body .hang-note .label").map((l) => l.text.trim())).toEqual(["True story", "How it was built"]);
    expect(doc.querySelectorAll(".sidenote-note")).toHaveLength(0);
    for (const h of doc.querySelectorAll(".hang")) expect(h.nextElementSibling?.tagName).toBe("P");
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
