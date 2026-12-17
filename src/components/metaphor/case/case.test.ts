import { describe, expect, it } from "vitest";
import { AT_PINNED, FLOW, PINNED, RAIL_LINKS, SECTIONS, SOURCES } from "./data";
import { EXACTLY_ONCE } from "./snippets";

describe("the page's data", () => {
  it("has a nav entry for each section, with unique ids and an icon", () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(["start", "system", "problems", "measured", "broke", "checked", "tradeoffs", "next"]);
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length);
    expect(SECTIONS[0].title).toBe("Why, who, how, what");
    for (const s of SECTIONS) expect(s.icon.length, s.id).toBeGreaterThan(0);
  });

  it("names every icon-only link", () => {
    expect(RAIL_LINKS.map((l) => l.label)).toEqual(["Code on GitHub", "Releases", "Decision records"]);
  });

  it("draws the path from the game to the screen reader in four steps", () => {
    expect(FLOW.map((s) => s.name)).toEqual(["The game", "Metaphor.Hooks", "Five feature libraries", "One announcer, then Prism"]);
  });

  it("lists each source once, and pins every GitHub file to a commit", () => {
    const hrefs = SOURCES.flatMap((g) => g.links.map((l) => l.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs.filter((h) => /\/(blob|tree)\//.test(h))) expect(h, h).toMatch(/\/(blob|tree)\/(2ef4a4c|a46f296)\//);
  });

  it("names each source group once", () => {
    const titles = SOURCES.map((g) => g.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe("the code excerpt", () => {
  it("is read from the pinned metaphor-accessibility commit, and says what was left out", () => {
    expect(PINNED).toBe("a46f296");
    expect(EXACTLY_ONCE.href).toBe(`${AT_PINNED}src/Metaphor.Core/HookPlanner.cs#L113-L137`);
    expect(EXACTLY_ONCE.code).toMatch(/left out/);
    expect(EXACTLY_ONCE.code).toContain("matches.Count != 1");
  });
});
