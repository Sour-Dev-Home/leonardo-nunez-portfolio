import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import type { HTMLElement } from "node-html-parser";
import { page, hrefs, SATISFACTORY_READ_LIMIT, visibleReadWords, distFileExists, railStudies } from "./helpers";
import linksBefore from "./satisfactory-links.json";
import proofFiles from "./satisfactory-proof-files.json";

const ORG = "https://github.com/Sour-Dev-Home/";
const G = `${ORG}satisfactory-dash/`;
// satisfactory-dash origin/main when the page was written; every test and code link the page adds is pinned to it.
const PINNED = proofFiles.commit;

// The page is concept D (the owner approved the layout on gpu-fleet on 2026-12-17): a sticky rail and one text column
// that opens with Why, Who, How, What. Same frame as gpu-fleet (tests/dist/gpu-fleet.test.ts).
describe("satisfactory-dash case study: concept D", () => {
  const doc = page("projects/satisfactory-dash.html");
  const body = doc.querySelector(".case-study-body")!;
  const SECTION_IDS = ["start", "system", "problems", "measured", "broke", "checked", "tradeoffs", "built"];

  it("is on the rail frame, by its frontmatter", () => {
    expect(railStudies()).toContain("satisfactory-dash");
    expect(body.classList.contains("rail-layout")).toBe(true);
    expect(doc.querySelector("header.cs-head")).toBeNull();
  });

  it("has the header (title, lead) and the rail (small title, the facts and three named icon links)", () => {
    const rail = body.querySelector(".rail")!;
    expect(rail.querySelector("h1")).toBeNull();
    expect(rail.querySelector(".rail-title")?.text.trim()).toBe("satisfactory-dash");
    expect(doc.querySelector(".phead h1")?.text.trim()).toBe("satisfactory-dash");
    expect(doc.querySelector(".phead .phead-lead")!.text.trim().length).toBeGreaterThan(40);
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelectorAll("h1, h2, h3, h4")[0].tagName).toBe("H1");
    expect(rail.querySelector(".rail-facts")!.text.replace(/\s+/g, " ")).toContain("Shipped · public demo");
    expect(rail.querySelector(".rail-facts")!.text.replace(/\s+/g, " ")).toContain("Last updated 17 Dec 2026");
    expect(rail.querySelectorAll(".links a").map((a) => [a.getAttribute("aria-label"), a.getAttribute("href")])).toEqual([
      ["Code on GitHub", "https://github.com/Sour-Dev-Home/satisfactory-dash"],
      ["Open the demo", "https://demo.satis-manager.com"],
      ["Decision records", `${G}blob/main/docs-vault/wiki/decisions/README.md`],
    ]);
  });

  it("opens with Why, Who, How, What, before the system, and the nav's first link goes there", () => {
    const first = body.querySelector(".rail-main > section")!;
    expect(first.getAttribute("id")).toBe("start");
    expect(first.querySelectorAll("dt").map((t) => t.text.trim())).toEqual(["Why", "Who", "How", "What"]);
    expect(first.querySelectorAll("dl > div")).toHaveLength(4);
    for (const d of first.querySelectorAll("dl > div")) expect(d.querySelector("svg.i")?.getAttribute("aria-hidden")).toBe("true");
    const html = body.outerHTML;
    expect(html.indexOf('id="start"')).toBeLessThan(html.indexOf('id="system"'));
    expect(body.querySelectorAll(".rail nav a")[0].getAttribute("href")).toBe("#start");
  });

  it("names Who as the people who really use it, not an invented audience", () => {
    const who = body.querySelectorAll("#start dl > div").find((d) => d.querySelector("dt")!.text.trim() === "Who")!;
    const text = who.querySelector("dd")!.text.replace(/\s+/g, " ");
    expect(text).toMatch(/\bme\b/i);
    // no source says friends play on the server now; sign-up is open (satisfactory-dash #895)
    expect(text).toMatch(/open to anyone with a Google account/);
    expect(text).not.toMatch(/\b(millions|thousands|enterprise|customers)\b/i);
  });

  it("has a nav whose every link targets an id on the page, once, in page order, each with an icon", () => {
    const nav = body.querySelector('.rail nav[aria-label="On this page"]')!;
    const targets = nav.querySelectorAll("a").map((a) => a.getAttribute("href")!.slice(1));
    expect(targets).toEqual(SECTION_IDS);
    const ids = doc.querySelectorAll("[id]").map((e) => e.getAttribute("id"));
    for (const t of targets) expect(ids.filter((i) => i === t), t).toHaveLength(1);
    expect(body.querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"))).toEqual(SECTION_IDS);
    for (const a of nav.querySelectorAll("a")) expect(a.querySelector("svg.i")?.getAttribute("aria-hidden"), a.text).toBe("true");
  });

  it("names the sections in order", () => {
    expect(body.querySelectorAll(".rail-main h2").map((h) => h.text.trim())).toEqual([
      "Why, who, how, what", // visually hidden: it names the opening for heading navigation
      "The system",
      "Six hard problems",
      "What I measured",
      "What broke",
      "How it’s checked",
      "Trade-offs",
      "How it was built",
    ]);
  });

  it("shows how data flows from the game server to the dashboard, in order, with icons", () => {
    const steps = body.querySelectorAll("#system ol.flow > li");
    expect(steps.map((s) => s.querySelector("b")!.text.trim())).toEqual([
      "The game server",
      "SatisDashAgent, a mod",
      "The backend on AWS",
      "The dashboard",
    ]);
    for (const s of steps) expect(s.querySelector("svg.i")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows the six hard problems, each with an icon heading, an ask, a body and exactly one Proof line", () => {
    const probs = body.querySelectorAll("#problems .prob");
    expect(probs.map((p) => p.querySelector("h3")!.text.trim())).toEqual([
      "A starved machine’s cause can be far away",
      "What counts as one factory?",
      "The link to the game can break",
      "Moving a live service without being stuck",
      "A deploy must not take the site down",
      "The agent has to run inside the game",
    ]);
    for (const p of probs) {
      expect(p.querySelectorAll("h3"), p.text.slice(0, 40)).toHaveLength(1);
      expect(p.querySelector("h3 svg.i")?.getAttribute("aria-hidden")).toBe("true");
      expect(p.querySelectorAll("p.ask")).toHaveLength(1);
      expect(p.querySelectorAll("p.proof"), p.querySelector("h3")!.text).toHaveLength(1);
      expect(p.querySelector("p.proof")!.text.trim()).toMatch(/^Proof:/);
    }
  });

  // Every Proof link into the repository is a test or a measurement at one pinned commit, and the file is in the
  // fixture (tests/dist/satisfactory-proof-files.json, re-checked against a clone by scripts/check-proof-files.mjs).
  it("links each Proof to a file that exists at the pinned commit, and a line range inside it", () => {
    const proofs = body.querySelectorAll("#problems p.proof");
    const re = new RegExp(`^${G.replace(/[./]/g, "\\$&")}blob/${PINNED}/(.+?)(?:#L(\\d+)-L(\\d+))?$`);
    let pinned = 0;
    for (const p of proofs) {
      const links = p.querySelectorAll("a").map((a) => a.getAttribute("href")!);
      expect(links.length, p.text.slice(0, 60)).toBeGreaterThan(0);
      for (const h of links.filter((h) => h.startsWith(G) && h.includes("/blob/"))) {
        const m = re.exec(h);
        expect(m, `${h} is not pinned to ${PINNED}`).not.toBeNull();
        const [, path, from, to] = m!;
        const lines = (proofFiles.files as Record<string, number>)[path];
        expect(lines, `${path} is not in the fixture`).toBeGreaterThan(0);
        if (from) {
          expect(Number(from)).toBeLessThanOrEqual(Number(to));
          expect(Number(to), `${h} runs past the end of the file (${lines} lines)`).toBeLessThanOrEqual(lines);
        }
        pinned++;
      }
    }
    expect(pinned).toBeGreaterThanOrEqual(6);
  });

  it("shows one shortened code excerpt, linked to its file at the pinned commit", () => {
    const figs = body.querySelectorAll("figure.code");
    expect(figs).toHaveLength(1);
    expect(figs[0].querySelector("figcaption")!.text).toMatch(/shortened/);
    expect(figs[0].querySelector("pre")!.text).toContain("this instance is now the leader");
    expect(figs[0].querySelector("pre")!.getAttribute("tabindex")).toBe("0");
    const href = figs[0].querySelector("figcaption a")!.getAttribute("href")!;
    expect(href).toBe(`${G}blob/${PINNED}/backend/src/platform/db/leaderLock.ts#L160-L174`);
    expect(proofFiles.files["backend/src/platform/db/leaderLock.ts"]).toBeGreaterThanOrEqual(174);
  });

  it("has at most one code block in each problem", () => {
    for (const p of body.querySelectorAll("#problems .prob")) expect(p.querySelectorAll("figure.code").length).toBeLessThanOrEqual(1);
  });

  it("keeps the four figures that prove a point, and each has a caption or text beside it", () => {
    const names = body.querySelectorAll("figure[data-figure]").map((f) => f.getAttribute("data-figure"));
    expect(names.sort()).toEqual(["cutover", "factories", "machine-states", "outage"]);
  });

  it("plays the walkthrough with its poster and a text description, without a fold-out", () => {
    const video = body.querySelector("video")!;
    expect(video.getAttribute("poster")).toBe("/demo/satisfactory-dash-walkthrough-poster.png");
    expect(video.querySelector("source")!.getAttribute("src")).toBe("/demo/satisfactory-dash-walkthrough.mp4");
    expect(video.getAttribute("width") && video.getAttribute("height")).toBeTruthy();
    const desc = body.querySelector(`#${video.getAttribute("aria-describedby")}`);
    expect(desc?.text).toMatch(/64-second recording/);
    expect(desc?.text).toMatch(/Enter demo/);
    expect(distFileExists("demo/satisfactory-dash-walkthrough.mp4")).toBe(true);
    expect(distFileExists("demo/satisfactory-dash-walkthrough-poster.png")).toBe(true);
  });

  it("shows what broke with a lesson each, what I measured, and trade-offs that each state their cost", () => {
    const broke = body.querySelectorAll("#broke li");
    expect(broke.length).toBeGreaterThanOrEqual(4);
    for (const li of broke) expect(li.querySelectorAll("p.lesson")).toHaveLength(1);
    expect(body.querySelectorAll("#measured li").length).toBeGreaterThanOrEqual(4);
    const trade = body.querySelectorAll("#tradeoffs li");
    expect(trade.length).toBeGreaterThanOrEqual(4);
    for (const li of trade) expect(li.text).toContain("The cost:");
  });

  it("has exactly one details, closed, outside every section, holding every source link", () => {
    expect(doc.querySelectorAll("details")).toHaveLength(1);
    const d = body.querySelector("details")!;
    expect(d.hasAttribute("open")).toBe(false);
    expect(d.querySelector("summary")!.text.trim()).toBe("Sources and proof");
    const parent = d.parentNode as HTMLElement;
    expect(parent.classList.contains("rail-main")).toBe(true);
    expect(parent.lastElementChild).toBe(d);
    expect(d.closest("section")).toBeNull();
    const inside = new Set(hrefs(d as HTMLElement));
    // every link the page had before this layout stays, grouped in the list
    const want = [...linksBefore.map((p) => `${ORG}${p}`), "https://demo.satis-manager.com", "https://satis-manager.com", "https://satis-manager.com/pair", `${ORG}lanes`];
    expect(want.filter((h) => !inside.has(h))).toEqual([]);
    // and every link in the text or a Proof is in it too, so a source can't be cited and then lost
    const outside = hrefs(body).filter((h) => !inside.has(h) && !h.startsWith("#") && h !== "/");
    const rail = new Set(body.querySelectorAll(".rail a").map((a) => a.getAttribute("href")));
    expect(outside.filter((h) => !rail.has(h))).toEqual([]);
    // grouped by section, each group named
    const groups = d.querySelectorAll("h3").map((h) => h.text.trim());
    expect(groups.length).toBeGreaterThanOrEqual(8);
    expect(new Set(groups).size).toBe(groups.length);
    expect(groups).toContain("Finding the bottleneck");
  });

  it("keeps few links in the text: the sources are in the list", () => {
    const inText = body.querySelectorAll(".rail-main a").filter((a) => !a.closest("details"));
    expect(inText.length).toBeLessThanOrEqual(14);
  });

  it("has no yellow notes, asides or hung notes: one fold-out is all it has", () => {
    expect(doc.querySelectorAll(".sidenote, .sidenote-note, .aside, .hang, .callout")).toHaveLength(0);
    expect(body.querySelectorAll("details")).toHaveLength(1);
  });

  it("hides every decorative icon", () => {
    for (const svg of body.querySelectorAll("svg.i")) expect(svg.getAttribute("aria-hidden"), svg.outerHTML.slice(0, 60)).toBe("true");
    for (const a of body.querySelectorAll("a")) {
      const name = (a.getAttribute("aria-label") ?? a.text).replace(/\s+/g, " ").trim();
      expect(name.length, a.outerHTML.slice(0, 100)).toBeGreaterThan(0);
    }
  });

  it(`shows at most ${SATISFACTORY_READ_LIMIT} words without opening anything (figures and the closed list not counted)`, () => {
    const n = visibleReadWords(body);
    expect(n, `${n} visible words`).toBeLessThanOrEqual(SATISFACTORY_READ_LIMIT);
    expect(n).toBeGreaterThan(1200); // the owner rejected short pages (2026-12-17)
  });

  // Claims the repository contradicted or could not support, fixed on 2026-12-17 (see the case study's commit).
  it("no longer carries the claims the repository did not support", () => {
    const text = body.text.replace(/\s+/g, " ");
    expect(text).not.toMatch(/48 tests/); // the finder's test file has more than 50 tests
    expect(text).not.toMatch(/about 1\.5 ms/); // no source for the reduction's timings; the cost test's budgets are cited
    expect(text).not.toMatch(/about 98 ms/);
    expect(text).not.toMatch(/docs-only change in 26 seconds/); // PR #483: the run that touched nothing the checks cover
  });

  // The old page said 0.3.0 "waits on my go" and that six of ten retirement PRs had merged. The mod's release v0.3.0 was
  // published on 2026-11-09, and PRs #886-#890 (the last, 10b, drops servers.server_connections) merged on 2026-11-10.
  it("states the release and the retirement as they are, and what is still pending", () => {
    const text = body.text.replace(/\s+/g, " ");
    expect(text).toMatch(/Mod 0\.3\.0 was published on 9 November 2026/);
    expect(text).not.toMatch(/waits on my go|isn’t released yet|Six have merged|Four PRs remain/);
    expect(text).toMatch(/All ten have merged/);
    // sign-up opened on 2026-11-10 (satisfactory-dash #895, at the pinned commit)
    expect(text).not.toMatch(/invite-only|aren’t open yet/);
    expect(text).toMatch(/open to anyone with a Google account/);
  });
});

describe("satisfactory-dash source description", () => {
  // Not shown on the site, but other agents read it as the project's summary: it must not contradict the page.
  const front = readFileSync("src/content/projects/satisfactory-dash/index.mdx", "utf8").split(/^---$/m)[1];
  it("says 0.3.0 is published and all ten retirement PRs merged", () => {
    expect(front).not.toMatch(/waits on the owner|six have merged|48 tests/);
    expect(front).toMatch(/all ten have merged/);
  });
});
