import { describe, expect, it } from "vitest";
import { CREDENTIALS, MODELS, RAIL_LINKS, SECTIONS, SOURCES, logBar } from "./data";
import { CLAIM, RESULT_KEY } from "./snippets";

describe("the page's data", () => {
  it("has a nav entry for each section, with unique ids and an icon", () => {
    expect(SECTIONS.map((s) => s.id)).toEqual(["start", "system", "problems", "measured", "broke", "checked", "tradeoffs", "pipeline"]);
    expect(new Set(SECTIONS.map((s) => s.id)).size).toBe(SECTIONS.length);
    expect(SECTIONS[0].title).toBe("Why, who, how, what");
  });

  it("names every icon-only link", () => {
    expect(RAIL_LINKS.map((l) => l.label)).toEqual(["Code on GitHub", "Learning log", "Decision records"]);
  });

  it("draws a log bar: nothing for no time, the full width for an hour, longer for longer", () => {
    expect(logBar(0)).toBe(0);
    expect(logBar(1)).toBe(0);
    expect(logBar(3600)).toBe(96);
    expect(logBar(60)).toBeLessThan(logBar(300));
    expect(logBar(300)).toBeLessThan(logBar(600));
    expect(CREDENTIALS.map((c) => logBar(c.seconds))).toEqual([48, 67, 75, 96, 0]);
  });

  it("marks exactly one model as chosen, the one the page says it chose", () => {
    expect(MODELS.filter((m) => m.chosen).map((m) => m.name)).toEqual(["Claude Sonnet 5.5, chosen"]);
    // The page's own claim: Sonnet gives up about 8 points against Opus, for half the price.
    const [sonnet, opus] = [MODELS[2], MODELS[3]];
    expect(opus.caught - sonnet.caught).toBe(8);
    expect(Number(sonnet.cost.slice(1)) * 2).toBe(Number(opus.cost.slice(1)));
  });

  it("lists each source once, and pins every GitHub file to a commit, except the research doc that tracks main", () => {
    const hrefs = SOURCES.flatMap((g) => g.links.map((l) => l.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const h of hrefs.filter((h) => h.includes("/blob/"))) {
      expect(h, h).toMatch(/\/blob\/([0-9a-f]{7,40}|main\/docs\/research\/)/);
    }
  });
});

describe("the code excerpts", () => {
  it("are read from one pinned gpu-fleet commit, and say what was left out", () => {
    for (const s of [CLAIM, RESULT_KEY]) expect(s.href).toContain("/blob/6cae83b/");
    expect(CLAIM.code).toContain("FOR UPDATE SKIP LOCKED");
    expect(CLAIM.code).toMatch(/left out/);
    expect(CLAIM.code).toContain("..."); // columns left out of the UPDATE and RETURNING lists
    expect(RESULT_KEY.code).toContain("hashlib.sha256(json.dumps(parts)");
  });
});
