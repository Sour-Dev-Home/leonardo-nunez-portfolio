import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import type { HTMLElement } from "node-html-parser";
import { page, hrefs, METAPHOR_READ_LIMIT, visibleReadWords, railStudies } from "./helpers";
import linksBefore from "./metaphor-links.json";
import proofFiles from "./metaphor-proof-files.json";

const ORG = "https://github.com/Sour-Dev-Home/";
const M = `${ORG}metaphor-accessibility/`;
// metaphor-accessibility origin/main when the page was written (2026-12-17): every test and code link the page adds is
// pinned to it. The links the page had before this layout are pinned to 2ef4a4c and stay as they were.
const PINNED = proofFiles.commit;

// The page is concept D (the owner approved the layout on gpu-fleet and satisfactory-dash on 2026-12-17): a sticky rail
// and one text column that opens with Why, Who, How, What. Same frame as tests/dist/gpu-fleet.test.ts.
describe("metaphor case study: concept D", () => {
  const doc = page("projects/metaphor-refantazio.html");
  const body = doc.querySelector(".case-study-body")!;
  const SECTION_IDS = ["start", "system", "problems", "measured", "broke", "checked", "tradeoffs", "next"];

  it("is on the rail frame, by its frontmatter", () => {
    expect(railStudies()).toContain("metaphor-refantazio");
    expect(body.classList.contains("rail-layout")).toBe(true);
    expect(doc.querySelector("header.cs-head")).toBeNull();
  });

  it("has the header (title, lead) and the rail (small title, the facts and three named icon links)", () => {
    const rail = body.querySelector(".rail")!;
    expect(rail.querySelector("h1")).toBeNull();
    expect(rail.querySelector(".rail-title")?.text.trim()).toBe("Metaphor: ReFantazio accessibility mod");
    // The header title is the name, broken after the colon, with ReFantazio on the splat; the rest is read but not seen.
    const h1 = doc.querySelector(".phead h1")!;
    expect(h1.text.replace(/\s+/g, " ").trim()).toBe("Metaphor: ReFantazio accessibility mod");
    expect(h1.querySelectorAll("br")).toHaveLength(1);
    expect(h1.querySelector(".hl")?.text).toBe("ReFantazio");
    expect(doc.querySelector(".phead .phead-lead")!.text.trim().length).toBeGreaterThan(40);
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(doc.querySelectorAll("h1, h2, h3, h4")[0].tagName).toBe("H1");
    expect(rail.querySelector(".rail-facts")!.text.replace(/\s+/g, " ")).toContain("Released · v0.1.1");
    expect(rail.querySelector(".rail-facts")!.text.replace(/\s+/g, " ")).toContain("Last updated 26 Dec 2026");
    expect(rail.querySelectorAll(".links a").map((a) => [a.getAttribute("aria-label"), a.getAttribute("href")])).toEqual([
      ["Code on GitHub", "https://github.com/Sour-Dev-Home/metaphor-accessibility"],
      ["Releases", `${M}releases`],
      ["Decision records", `${M}tree/2ef4a4c/docs/adr`],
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

  it("names Who as blind players and the owner, with no scale of sight the repository doesn't give", () => {
    const who = body.querySelectorAll("#start dl > div").find((d) => d.querySelector("dt")!.text.trim() === "Who")!;
    const text = who.querySelector("dd")!.text.replace(/\s+/g, " ");
    expect(text).toMatch(/blind players/i);
    expect(text).toMatch(/\bme\b/i);
    const all = body.text.replace(/\s+/g, " ");
    expect(all).not.toMatch(/low[- ]vision/i);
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
      "Five hard problems",
      "What I measured",
      "What broke",
      "How it’s checked",
      "Trade-offs",
      "What’s next",
    ]);
  });

  it("keeps the startup gate and the path of one line in the system section", () => {
    expect(body.querySelectorAll("#system .ff-m1")).toHaveLength(1);
    expect(body.querySelectorAll("#system .ff-m2")).toHaveLength(1);
  });

  it("shows the five hard problems, each with an icon heading, an ask, a body and exactly one Proof line", () => {
    const probs = body.querySelectorAll("#problems .prob");
    expect(probs.map((p) => p.querySelector("h3")!.text.trim())).toEqual([
      "A game that was never meant to be modded",
      "One voice, and no burst cut short",
      "Finding the way by ear",
      "Testing guidance without a player",
      "Every menu screen needs a voice",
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
  // fixture (tests/dist/metaphor-proof-files.json, re-checked against a clone by scripts/check-proof-files.mjs).
  it("links each Proof to a test file that exists at the pinned commit, and a line range inside it", () => {
    const re = new RegExp(`^${M.replace(/[./]/g, "\\$&")}blob/${PINNED}/(.+?)(?:#L(\\d+)-L(\\d+))?$`);
    for (const p of body.querySelectorAll("#problems .prob")) {
      const links = p.querySelectorAll("p.proof a").map((a) => a.getAttribute("href")!);
      const title = p.querySelector("h3")!.text;
      expect(links.length, title).toBeGreaterThan(0);
      let tests = 0;
      for (const h of links) {
        const m = re.exec(h);
        expect(m, `${h} is not pinned to ${PINNED}`).not.toBeNull();
        const [, path, from, to] = m!;
        const lines = (proofFiles.files as Record<string, number>)[path];
        expect(lines, `${path} is not in the fixture`).toBeGreaterThan(0);
        expect(from, `${h} has no line range`).toBeTruthy();
        expect(Number(from)).toBeLessThanOrEqual(Number(to));
        expect(Number(to), `${h} runs past the end of the file (${lines} lines)`).toBeLessThanOrEqual(lines);
        if (/^tests\//.test(path)) tests++;
      }
      expect(tests, `${title}: its Proof names a test file`).toBeGreaterThan(0);
    }
  });

  it("shows one shortened code excerpt, linked to its file at the pinned commit", () => {
    const figs = body.querySelectorAll("figure.code");
    expect(figs).toHaveLength(1);
    expect(figs[0].querySelector("figcaption")!.text).toMatch(/shortened/);
    expect(figs[0].querySelector("pre")!.text).toContain("matches.Count != 1");
    expect(figs[0].querySelector("pre")!.getAttribute("tabindex")).toBe("0");
    const href = figs[0].querySelector("figcaption a")!.getAttribute("href")!;
    expect(href).toMatch(new RegExp(`^${M.replace(/[./]/g, "\\$&")}blob/${PINNED}/src/Metaphor\\.Core/HookPlanner\\.cs#L\\d+-L\\d+$`));
    expect(proofFiles.files["src/Metaphor.Core/HookPlanner.cs"]).toBeGreaterThanOrEqual(137);
  });

  it("has at most one code block in each problem", () => {
    for (const p of body.querySelectorAll("#problems .prob")) expect(p.querySelectorAll("figure.code").length).toBeLessThanOrEqual(1);
  });

  it("keeps the seven figures and the walk replay, each in the section it proves a point for", () => {
    for (const [sel, section] of [
      [".ff-m1", "system"],
      [".ff-m2", "system"],
      [".ff-m3", "problems"], // who gets to talk
      [".ff-m4", "problems"], // the beacon
      [".ff-m6", "problems"], // menu focus
      [".ff-m5", "broke"], // the probe log
      [".ff-m7", "next"], // anchors
      ['figure[data-figure="walk-replay"]', "problems"],
    ] as const) {
      const found = body.querySelectorAll(sel);
      expect(found, sel).toHaveLength(1);
      expect(found[0].closest("section")?.getAttribute("id"), sel).toBe(section);
    }
  });

  // The beacon's phone drawing had text at y 600 and 616 in a viewBox 590 high: it spilled over the "in words" summary
  // below it, which then could not be clicked (found by e2e/metaphor-figures.spec.ts once the figure sat in the rail).
  it("keeps every line of text inside its figure's drawing", () => {
    const outside: string[] = [];
    for (const svg of body.querySelectorAll(".ff svg[viewBox]")) {
      const [, , , height] = svg.getAttribute("viewBox")!.split(/\s+/).map(Number);
      for (const t of svg.querySelectorAll("text")) {
        const y = Number(t.getAttribute("y"));
        if (y > height) outside.push(`${svg.getAttribute("data-layout")} drawing ${height} high: "${t.text.slice(0, 30)}" at y ${y}`);
      }
    }
    expect(outside).toEqual([]);
  });

  it("explains the replay before it, and starts nothing on its own", () => {
    const replay = body.querySelector('figure[data-figure="walk-replay"]')!;
    expect(replay.querySelectorAll("button").length).toBeGreaterThan(0);
    expect(body.text).toMatch(/Nothing plays until you press Play/);
  });

  it("shows what broke with a lesson each, what I measured, and trade-offs that each state their cost", () => {
    const broke = body.querySelectorAll("#broke ul.items > li");
    expect(broke.length).toBeGreaterThanOrEqual(4);
    for (const li of broke) expect(li.querySelectorAll("p.lesson")).toHaveLength(1);
    expect(body.querySelectorAll("#measured ul.items > li").length).toBeGreaterThanOrEqual(5);
    const trade = body.querySelectorAll("#tradeoffs ul.items > li");
    expect(trade.length).toBeGreaterThanOrEqual(6);
    for (const li of trade) expect(li.text).toContain("The cost:");
  });

  // The seven figures keep their own text equivalent, a "…, in words" fold-out inside the figure, which the existing
  // e2e/metaphor-figures.spec.ts tests. The page's one fold-out of its own is the sources list.
  it("has exactly one details of its own, closed, outside every section, holding every source link", () => {
    const own = doc.querySelectorAll("details").filter((d) => !d.closest(".ff-details") && !d.classList.contains("ff-details"));
    expect(own).toHaveLength(1);
    for (const d of doc.querySelectorAll("details.ff-details")) expect(d.closest("figure"), d.text.slice(0, 30)).not.toBeNull();
    const d = body.querySelector("details.src")!;
    expect(own[0]).toBe(d);
    expect(d.hasAttribute("open")).toBe(false);
    expect(d.querySelector("summary")!.text.trim()).toBe("Sources and proof");
    const parent = d.parentNode as HTMLElement;
    expect(parent.classList.contains("rail-main")).toBe(true);
    expect(parent.lastElementChild).toBe(d);
    expect(d.closest("section")).toBeNull();
    const inside = new Set(hrefs(d as HTMLElement));
    // every link the page had before this layout stays, grouped in the list
    const want = [...linksBefore.map((p) => `${ORG}${p}`), "https://github.com/ethindp/prism"];
    expect(want.filter((h) => !inside.has(h))).toEqual([]);
    // and every link in the text or a Proof is in it too, so a source can't be cited and then lost
    const outside = hrefs(body).filter((h) => !inside.has(h) && !h.startsWith("#") && h !== "/");
    const rail = new Set(body.querySelectorAll(".rail a").map((a) => a.getAttribute("href")));
    expect(outside.filter((h) => !rail.has(h) && h !== "/projects/gpu-fleet")).toEqual([]);
    // grouped by section, each group named
    const groups = d.querySelectorAll("h3").map((h) => h.text.trim());
    expect(groups.length).toBeGreaterThanOrEqual(7);
    expect(new Set(groups).size).toBe(groups.length);
  });

  it("pins every GitHub file in the list to a commit", () => {
    for (const h of hrefs(body.querySelector("details.src") as HTMLElement).filter((h) => h.startsWith(M) && /\/(blob|tree)\//.test(h))) {
      expect(h, h).toMatch(/\/(blob|tree)\/(2ef4a4c|a46f296)\//);
    }
  });

  it("keeps few links in the text: the sources are in the list", () => {
    const inText = body.querySelectorAll(".rail-main a").filter((a) => !a.closest("details"));
    expect(inText.length).toBeLessThanOrEqual(14);
  });

  it("has no yellow notes, asides, hung notes or cost labels: the list is the only fold-out of its own", () => {
    expect(doc.querySelectorAll(".sidenote, .sidenote-note, .aside, .hang, .callout, .tradeoff, .tradeoff-label")).toHaveLength(0);
  });

  it("hides every decorative icon", () => {
    for (const svg of body.querySelectorAll("svg.i")) expect(svg.getAttribute("aria-hidden"), svg.outerHTML.slice(0, 60)).toBe("true");
    for (const a of body.querySelectorAll("a")) {
      const name = (a.getAttribute("aria-label") ?? a.text).replace(/\s+/g, " ").trim();
      expect(name.length, a.outerHTML.slice(0, 100)).toBeGreaterThan(0);
    }
  });

  it(`shows at most ${METAPHOR_READ_LIMIT} words without opening anything (figures and the closed list not counted)`, () => {
    const n = visibleReadWords(body);
    expect(n, `${n} visible words`).toBeLessThanOrEqual(METAPHOR_READ_LIMIT);
    expect(n).toBeGreaterThan(1200); // the owner rejected short pages (2026-12-17)
  });

  // Claims the repository contradicted, or could not support, fixed on 2026-12-17 (see the commit).
  it("no longer carries the claims the repository did not support", () => {
    const text = body.text.replace(/\s+/g, " ");
    expect(text).not.toMatch(/181 architecture tests/); // stale (5 December); the rules are 21 now
    expect(text).not.toMatch(/\b20 architecture rules/);
    expect(text).not.toMatch(/Dozens of screens/); // the census page counts them: 86 voiced
    expect(text).not.toMatch(/NSA/); // no source in the repository
    expect(text).not.toMatch(/within 40 units of where they belong/); // the finding says: of walkable ground
    expect(text).not.toMatch(/as of 16 December/i);
    expect(text).not.toMatch(/ran pass 1 on chapter 1 on 3 December/); // no source for the date
    expect(text).not.toMatch(/about 150 turns and 270k tokens/); // PR #1050: 154 turns, a 266k-token context
  });

  it("states the numbers its sources give", () => {
    const text = body.text.replace(/\s+/g, " ");
    expect(text).toMatch(/21 architecture rules/);
    expect(text).toMatch(/86 voiced, 2 partly and 8 unhandled/);
    expect(text).toMatch(/183 of 267 map points within 40 units of walkable ground/);
    expect(text).toMatch(/1,207 merged pull requests/);
    expect(text).toMatch(/154 turns/);
  });
});

describe("metaphor: the opening and the ending keep what other tests rely on", () => {
  const text = page("projects/metaphor-refantazio.html").querySelector(".case-study-body")!.text.replace(/\s+/g, " ");
  it("says v0.1.1 shipped, and chapter 1 is still open", () => {
    expect(text).toContain("v0.1.1, on 18 December 2026, speaks the game from a new game to the royal capital");
    expect(text).toContain("Chapter 1, played through by ear.");
    expect(text).toContain("Nobody has done that yet.");
  });
  it("says how far it was checked, and nowhere that it is playable blind", () => {
    expect(text).toContain("It is checked by ear in parts, not yet played through blind or confirmed by a blind player.");
    for (const file of ["index.html", "about.html", "decisions.html", "kit.html", "projects/metaphor-refantazio.html", "projects/gpu-fleet.html"]) {
      expect(page(file).toString(), file).not.toMatch(/playable (blind|by ear|from)|lets blind players play|so blind players can play/i);
    }
  });
  it("keeps the fan-made, not-affiliated notice", () => {
    expect(text).toMatch(/not affiliated with, endorsed by or sponsored by ATLUS or SEGA/);
  });
});

describe("metaphor source description", () => {
  // Not shown on the site, but other agents read it as the project's summary: it must not contradict the page.
  const front = readFileSync("src/content/projects/metaphor-refantazio/index.mdx", "utf8").split(/^---$/m)[1];
  it("is on the rail frame and was updated on 26 December", () => {
    expect(front).toMatch(/^frame: rail$/m);
    expect(front).toMatch(/^updated: 2026-12-26$/m);
    expect(front).not.toMatch(/playable/i);
    expect(front).not.toMatch(/^toc: true$/m);
  });
});

// Facts the page got wrong against the mod repo at a46f2960 (settings.md:58, :298, :300; keys-and-speech.md:48;
// PR #1055; PR #797). Each fails on the old sentence.
describe("metaphor: statements checked against the mod repo at a46f2960", () => {
  const text = page("projects/metaphor-refantazio.html").querySelector(".case-study-body")!.text.replace(/\s+/g, " ");
  it("says the speech policy is on by default, not a testing feature", () => {
    expect(text).toContain("The policy is on by default.");
    expect(text).not.toMatch(/policy is a testing feature/);
  });
  it("says auto-walk and the map cursor are on by default; only walking to the cursor is still tested", () => {
    expect(text).toContain("Auto-walk and the map cursor are on by default; only walking to the cursor is still being tested.");
    expect(text).not.toMatch(/Auto-walk and a map cursor are still being tested/);
  });
  it("says reading less did not cut the long session's turns or cost", () => {
    expect(text).toContain("Reading 40% less in a later one did not cut the cost: it still ran 160 turns.");
    expect(text).not.toMatch(/helped by 40%/);
  });
  it("says which figures are medians of 3 runs and that the 129-query replay was one run", () => {
    expect(text).toContain("the 129-query replay was one run");
    expect(text).not.toContain("These are medians of 3 runs on 23 November.");
  });
  it("holds back by ear only the features that need it, and never pays for a signing service", () => {
    expect(text).toContain("each feature that needs a by-ear check");
    expect(text).not.toContain("I listen to each change in the game");
    expect(text).toContain("never paying for a signing service (ADR 0017)");
    expect(text).not.toMatch(/never a paid service/);
  });
  it("does not call shipped, on-by-default features a testing build", () => {
    expect(text).not.toMatch(/A testing build already speaks/);
    expect(text).not.toMatch(/the mod’s testing build reads/);
    // settings.md at a46f2960: soundFiles and sampledSounds true, field.soundSet 3, so samples play by default
    expect(text).not.toMatch(/generated in code by default|a testing sound set/);
    expect(text).toMatch(/by default the third set adds recorded samples/);
    expect(text).not.toContain("Decided, in testing");
  });
});
