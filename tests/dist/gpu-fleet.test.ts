import { describe, it, expect } from "vitest";
import type { HTMLElement } from "node-html-parser";
import { page, hrefs, GPU_FLEET_READ_LIMIT, visibleReadWords, railStudies } from "./helpers";
import linksBefore from "./gpu-fleet-links.json";
import { STATIONS } from "../../src/components/fleet/pipeline/pipeline";

const G = "https://github.com/Sour-Dev-Home/gpu-fleet/";
const PINNED = "6cae83b"; // gpu-fleet origin/main, where the two snippets and the two tests are read from

// The page is concept D (approved 2026-12-17): a sticky rail and one text column that opens with Why, Who, How,
// What. satisfactory-dash uses it too (satisfactory-dash.test.ts); the other case studies keep the head and the
// "On this page" list.
describe("gpu-fleet case study: concept D", () => {
  const doc = page("projects/gpu-fleet.html");
  const body = doc.querySelector(".case-study-body")!;

  it("uses the rail layout: a small title, the sections and the links in the rail, the big title and lead in the header", () => {
    expect(body.classList.contains("rail-layout")).toBe(true);
    expect(doc.querySelector("header.cs-head")).toBeNull();
    const rail = body.querySelector(".rail")!;
    expect(rail.querySelector("h1")).toBeNull();
    expect(rail.querySelector(".rail-title")?.text.trim()).toBe("gpu-fleet");
    expect(doc.querySelector(".phead h1")?.text.trim()).toBe("gpu-fleet");
    expect(doc.querySelector(".phead .phead-lead")?.text.trim()).toBe(
      "A job queue that runs GPU work on hardware I already have, for $0 in new GPU costs, without giving any worker a cloud key.",
    );
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelectorAll("h1, h2, h3, h4")[0].tagName).toBe("H1");
  });

  it("opens with Why, Who, How, What, before the system, and the nav's first link goes there", () => {
    const first = body.querySelector(".rail-main > section")!;
    expect(first.getAttribute("id")).toBe("start");
    expect(first.querySelectorAll("dt").map((t) => t.text.trim())).toEqual(["Why", "Who", "How", "What"]);
    expect(first.querySelectorAll("dl > div")).toHaveLength(4);
    const html = body.outerHTML;
    expect(html.indexOf('id="start"')).toBeLessThan(html.indexOf('id="system"'));
    const links = body.querySelectorAll(".rail nav a");
    expect(links[0].getAttribute("href")).toBe("#start");
  });

  it("has a nav whose every link targets an id on the page, in page order", () => {
    const nav = body.querySelector('.rail nav[aria-label="On this page"]')!;
    const targets = nav.querySelectorAll("a").map((a) => a.getAttribute("href")!.slice(1));
    expect(targets).toEqual(["start", "system", "problems", "measured", "broke", "checked", "tradeoffs", "pipeline"]);
    const ids = doc.querySelectorAll("[id]").map((e) => e.getAttribute("id"));
    for (const t of targets) expect(ids.filter((i) => i === t), t).toHaveLength(1);
    const order = body.querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"));
    expect(order).toEqual(targets);
    for (const a of nav.querySelectorAll("a")) expect(a.querySelector("svg.i")?.getAttribute("aria-hidden"), a.text).toBe("true");
  });

  it("names the sections in order", () => {
    expect(body.querySelectorAll(".rail-main h2").map((h) => h.text.trim())).toEqual([
      "Why, who, how, what", // visually hidden: it names the opening for heading navigation
      "The system",
      "Seven hard problems",
      "What I measured",
      "What broke",
      "How it’s checked",
      "Trade-offs",
      "The pipeline",
    ]);
  });

  it("shows the seven hard problems, each with an ask, a body and one Proof line", () => {
    const probs = body.querySelectorAll("#problems .prob");
    expect(probs).toHaveLength(7);
    for (const p of probs) {
      expect(p.querySelectorAll("h3"), p.text.slice(0, 40)).toHaveLength(1);
      expect(p.querySelectorAll("p.ask")).toHaveLength(1);
      expect(p.querySelectorAll("p.proof")).toHaveLength(1);
      expect(p.querySelector("p.proof")!.text.trim()).toMatch(/^Proof:/);
      expect(p.querySelector("h3 svg.i")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("shows four things that broke, each ending with its lesson, and four trade-offs", () => {
    const broke = body.querySelectorAll("#broke li");
    expect(broke).toHaveLength(4);
    for (const li of broke) expect(li.querySelectorAll("p.lesson")).toHaveLength(1);
    expect(body.querySelectorAll("#tradeoffs li")).toHaveLength(4);
    for (const li of body.querySelectorAll("#tradeoffs li")) expect(li.text).toContain("The cost:");
  });

  it("measures the system: the swimlane, the trace and a model table with the chosen row marked", () => {
    const measured = body.querySelector("#measured")!;
    expect(measured.querySelectorAll("img").map((i) => i.getAttribute("src"))).toEqual([
      "/images/gpu-fleet/trial-swimlane.svg",
      "/images/gpu-fleet/job-trace.webp",
    ]);
    for (const i of measured.querySelectorAll("img")) {
      expect(i.getAttribute("width") && i.getAttribute("height"), "images reserve their space").toBeTruthy();
      expect(i.getAttribute("alt")!.length).toBeGreaterThan(20);
    }
    const picks = measured.querySelectorAll("tr.pick");
    expect(picks).toHaveLength(1);
    expect(picks[0].text).toContain("Claude Sonnet 5.5, chosen");
    expect(measured.querySelectorAll("tbody tr .bar i").length).toBeGreaterThanOrEqual(4);
  });

  it("draws the pipeline as a two-lane diagram from pipeline.ts, with the steps as real text beside it", () => {
    const pipe = body.querySelector("#pipeline")!;
    const steps = pipe.querySelectorAll("ol.pipeline-list > li");
    expect(steps.map((s) => s.querySelector(".step-name")!.text.trim())).toEqual(STATIONS.map((s) => s.name));
    expect(steps).toHaveLength(11);
    for (const s of steps) expect(s.querySelector(".who")!.text.trim().length).toBeGreaterThan(1);
    // The list is for screen readers: visually hidden, the picture is aria-hidden, and there is no visible two-column list.
    expect(pipe.querySelector("ol.pipeline-list")!.classList.contains("visually-hidden")).toBe(true);
    expect(pipe.querySelectorAll("ol.steps")).toHaveLength(0);
    const fig = pipe.querySelector(".pipeline-fig")!;
    expect(fig.getAttribute("aria-hidden")).toBe("true");
    // One wide and one narrow drawing, each with 11 dots and one ink line through them.
    for (const shape of ["wide", "narrow"]) {
      const svg = fig.querySelector(`svg.pl-${shape}`)!;
      expect(svg.querySelectorAll("[data-step]"), shape).toHaveLength(11);
      expect(svg.querySelectorAll("path.pl-line"), shape).toHaveLength(1);
      const kinds = svg.querySelectorAll("[data-step]").map((d) => d.getAttribute("data-kind"));
      expect(kinds).toEqual(["me", "both", "code", "code", "both", "me", "me", "code", "me", "code", "wait"]);
    }
    expect(fig.querySelectorAll(".pl-key > span").map((k) => k.text.trim())).toEqual(["Me", "Code", "Code, then me", "In game: not heard yet"]);
    expect(pipe.text.replace(/\s+/g, " ")).toContain("nobody has heard them in the game yet");
  });

  it("shows both code snippets as shortened, each linked to its file at the pinned commit", () => {
    const figs = body.querySelectorAll("figure.code");
    expect(figs).toHaveLength(2);
    for (const f of figs) expect(f.querySelector("figcaption")!.text).toMatch(/shortened/);
    // node-html-parser keeps a <pre>'s inside as one text, so read the <pre>
    expect(figs[0].querySelector("pre")!.text).toContain("FOR UPDATE SKIP LOCKED");
    expect(figs[1].querySelector("pre")!.text).toContain("def result_key");
    const files = figs.map((f) => f.querySelector("figcaption a")!.getAttribute("href"));
    expect(files[0]).toMatch(new RegExp(`^${G}blob/${PINNED}/broker/src/fleet_broker/store\\.py`));
    expect(files[1]).toMatch(new RegExp(`^${G}blob/${PINNED}/broker/src/fleet_broker/addressing\\.py`));
    for (const f of figs) expect(f.querySelector("pre")!.getAttribute("tabindex"), "a scrolling code block can be focused").toBe("0");
  });

  it("plays the review clip with its poster and its text description", () => {
    const video = body.querySelector("video")!;
    expect(video.getAttribute("poster")).toBe("/demo/gpu-fleet-fix-a-border-poster.webp");
    expect(video.querySelector("source")!.getAttribute("src")).toBe("/demo/gpu-fleet-fix-a-border.mp4");
    expect(video.getAttribute("width") && video.getAttribute("height")).toBeTruthy();
    const desc = body.querySelector(`#${video.getAttribute("aria-describedby")}`);
    expect(desc?.text).toMatch(/13-second clip/);
    expect(body.querySelectorAll("img").some((i) => /review-queue|border/.test(i.getAttribute("src")!)), "no still in place of the clip").toBe(false);
  });

  it("has exactly one details, closed, and every source link is inside it", () => {
    expect(doc.querySelectorAll("details")).toHaveLength(1);
    const d = body.querySelector("details")!;
    expect(d.hasAttribute("open")).toBe(false);
    expect(d.querySelector("summary")!.text.trim()).toBe("Sources and proof");
    // after the pipeline, at the end of the page, and outside every section, so its group headings belong to no h2
    const parent = d.parentNode as HTMLElement;
    expect(parent.classList.contains("rail-main")).toBe(true);
    expect(parent.lastElementChild).toBe(d);
    const inside = new Set(hrefs(d as HTMLElement));
    const want = linksBefore.map((p) => (p.startsWith("/") ? p : p === "" ? G.slice(0, -1) : G + p));
    expect(want.filter((h) => !inside.has(h))).toEqual([]);
    // the sources are grouped by section, each group with a name
    expect(d.querySelectorAll("h3").map((h) => h.text.trim())).toEqual([
      "Overall",
      "The system",
      "Seven hard problems",
      "What I measured",
      "What broke",
      "How it’s checked",
      "Trade-offs",
      "The pipeline",
    ]);
  });

  it("has no link going to one of the four records the Decisions page now holds", () => {
    const now = new Set(hrefs(doc));
    for (const old of ["0002-pull-based-broker", "0020-postgres-job-store", "0024-budget-kill-switch", "0025-presigned-urls-and-aws-federation"]) {
      expect([...now].filter((h) => h.includes(old)), old).toEqual([]);
    }
  });

  it("hides every decorative icon and names every icon-only link", () => {
    for (const svg of body.querySelectorAll("svg.i")) expect(svg.getAttribute("aria-hidden"), svg.outerHTML.slice(0, 60)).toBe("true");
    const rail = body.querySelectorAll(".rail .links a").map((a) => [a.getAttribute("aria-label"), a.getAttribute("href")]);
    expect(rail).toEqual([
      ["Code on GitHub", "https://github.com/Sour-Dev-Home/gpu-fleet"],
      ["Learning log", `${G}blob/be143cd/docs/learning-log.md`],
      ["Decision records", `${G}tree/be143cd/docs/adr`],
    ]);
    for (const a of body.querySelectorAll("a")) {
      const name = (a.getAttribute("aria-label") ?? a.text).replace(/\s+/g, " ").trim();
      expect(name.length, a.outerHTML.slice(0, 100)).toBeGreaterThan(0);
    }
  });

  it("draws the architecture twice, wide and phone, each with a text alternative", () => {
    const svgs = body.querySelectorAll("#system figure.arch svg[role='img']");
    expect(svgs.map((s) => s.classNames)).toEqual(["wide", "tall"]);
    for (const s of svgs) expect(s.getAttribute("aria-label")).toMatch(/Workers ask the broker for jobs/);
    expect(body.querySelectorAll("#system ul.runs li").map((l) => l.text.trim())).toEqual([
      "My PC", "My laptop", "Colab", "Cloud Run", "Kubernetes", "Homelab VMs",
    ]);
  });

  it(`shows at most ${GPU_FLEET_READ_LIMIT} words without opening anything (figures and the closed list not counted)`, () => {
    const n = visibleReadWords(body);
    expect(n, `${n} visible words`).toBeLessThanOrEqual(GPU_FLEET_READ_LIMIT);
    expect(n).toBeGreaterThan(1200); // the owner rejected short pages (2026-12-17)
  });

  it("ships the rail's CSS to the rail pages only, not to the other case studies", () => {
    const sheets = (slug: string) => page(`projects/${slug}.html`).querySelectorAll('link[rel="stylesheet"]').map((l) => l.getAttribute("href"));
    const mine = sheets("gpu-fleet").filter((h) => !sheets("lanes").includes(h));
    expect(mine.length).toBeGreaterThan(0);
    // the rail pages share the sheet; the other case studies never load it
    for (const slug of ["lanes", "leonardonunez-dev"]) {
      expect(sheets(slug).filter((h) => mine.includes(h)), slug).toEqual([]);
    }
    for (const slug of railStudies()) expect(sheets(slug).filter((h) => mine.includes(h)).length, slug).toBeGreaterThan(0);
  });

  // Sticky at 1280 and static below 960 are checked in a browser: e2e/gpu-fleet-page.spec.ts.
});

describe("gpu-fleet: where the footage goes", () => {
  // ADR 0103 (Gemini saw chapter 1 once, 9 December), 0104 (frames to Anthropic) and 0106 (pass 2) in the gpu-fleet
  // repository. The page must not claim more than they allow.
  const html = page("projects/gpu-fleet.html").toString();

  it("never says the footage stays on my machines", () => {
    for (const claim of [/never leaves my PC/, /footage can(’|'|&#39;)t leave/, /stayed on my own machines/, /Only machines I control get footage/, /with one exception/]) {
      expect(html).not.toMatch(claim);
    }
  });

  it("names the Gemini test and every step that sends material to Anthropic", () => {
    // ADR 0112 (16 December) added the movie-cast step: a third one, besides the shot descriptions and pass 2.
    expect(html).toMatch(/one Gemini test/);
    expect(html).toMatch(/to Anthropic: the shot descriptions, pass 2 and the movie-cast suggestions/);
    expect(html).toMatch(/footage goes only to machines I control/);
  });

  it("gives the 73% to the description step, not to pass 1", () => {
    expect(html).not.toMatch(/pass 1 catches 73%/);
    expect(html).toMatch(/description step catches 73%/);
  });

  it("says nobody has heard the cards in the game, and gives no stale count", () => {
    const text = page("projects/gpu-fleet.html").querySelector(".case-study-body")!.text.replace(/\s+/g, " ");
    expect(text).toContain("nobody has heard them in the game yet");
    expect(text).not.toContain("80 ADRs");
    expect(text).not.toContain("Where it stands on");
  });
});

describe("the other case studies keep their old shape", () => {
  it.each(["lanes", "leonardonunez-dev"])("%s has the head, no rail", (slug) => {
    const doc = page(`projects/${slug}.html`);
    expect(doc.querySelector("header.cs-head")).not.toBeNull();
    expect(doc.querySelector(".rail-layout")).toBeNull();
    expect(doc.querySelector(".rail")).toBeNull();
  });
});
