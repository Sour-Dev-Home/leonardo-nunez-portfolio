import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AS_OF, BUILT_LABEL, GOALS, MANUAL, NEXT, PROGRESS, STATIONS, headingFor, viewAt, whoChip } from "./pipeline";

// The case study's list of eleven steps (concept D) reads its icon, one line and who-does-it chip from here, so the
// status of each step has one source.
describe("pipeline data: the short list on the case study", () => {
  it("gives every station its own icon, and the file is in src/icons", () => {
    for (const s of STATIONS) {
      expect(existsSync(join(process.cwd(), "src/icons/lucide", `${s.icon}.svg`)), `${s.name}: ${s.icon}`).toBe(true);
    }
    expect(new Set(STATIONS.map((s) => s.icon)).size).toBe(STATIONS.length);
  });

  it("says who does each station, and that the game step has not been heard yet", () => {
    expect(STATIONS.map((s) => whoChip(s).label)).toEqual([
      "Me",
      "Code, then me",
      "Code",
      "Code",
      "Code, then me",
      "Me",
      "Me",
      "Code",
      "Me",
      "Code",
      "Not heard yet",
    ]);
    expect(whoChip(STATIONS[10]).icon).toBe("hourglass");
  });

  it("shows the heard-in-game state from the station's own state, not from a second list", () => {
    expect(whoChip({ who: "code", built: "built" }).label).toBe("Code");
    expect(whoChip({ who: "code", built: "part" }).label).toBe("Not heard yet");
  });
});

describe("pipeline data", () => {
  it("has the eleven stations, each with every note filled", () => {
    expect(STATIONS).toHaveLength(11);
    for (const s of STATIONS) for (const k of ["name", "by", "what", "in", "out", "shows"] as const) expect(s[k].trim()).not.toBe("");
  });

  it("gives every station its own example scene", () => {
    expect(new Set(STATIONS.map((s) => s.scene)).size).toBe(STATIONS.length);
  });

  it("sends footage only to the workers cleared for it (gpu-fleet ADR 0015)", () => {
    const pass1 = STATIONS.find((s) => s.name === "Pass 1")!;
    expect(pass1.what).toContain("my PC, my laptop or Colab");
    expect(pass1.what + pass1.shows).not.toMatch(/homelab|Cloud Run|Kubernetes|GKE/);
  });

  // gpu-fleet's records up to 2026-12-16: the names page (ADR 0070, 0088), pass 2 by Sonnet (ADR 0106), the chapter
  // runner (ADR 0110) and the export in the mod's layout (ADR 0113) are built. Only the game itself has not played a card.
  it("claims built only for what is on gpu-fleet's main branch, and only the game step is partial", () => {
    expect(STATIONS.filter((s) => s.built === "built").map((s) => s.name)).toEqual([
      "Footage",
      "Scene borders",
      "Shots",
      "Pass 1",
      "Story bible",
      "Names",
      "Choices",
      "Pass 2",
      "Review",
      "Scene card",
    ]);
    expect(STATIONS.filter((s) => s.built === "part").map((s) => s.name)).toEqual(["In game"]);
    // the "not built yet" state is gone: nothing uses it, so nothing may define it
    expect(STATIONS.map((s) => s.built as string)).not.toContain("none");
    expect(Object.keys(BUILT_LABEL)).not.toContain("none");
  });

  it("says the cards are exported but have not been heard in the game", () => {
    const game = STATIONS.find((s) => s.name === "In game")!;
    expect(game.what).toMatch(/exported in the layout the mod reads/);
    expect(game.what).toMatch(/nobody has heard them in the game/i);
  });

  it("keeps the numbers dated, and the progress within range, each bar with its record and date", () => {
    expect(AS_OF).toBe("16 December 2026");
    for (const p of PROGRESS) {
      expect(p.done).toBeLessThanOrEqual(p.of);
      expect(p.date).toMatch(/^\d{1,2} \w{3}$/);
      expect(p.source).toMatch(/ADR \d{4}|learning log/i);
    }
    expect(PROGRESS.map((p) => p.stage)).toEqual(["Pass 2 texts written", "Scene cards exported", "Heard in the game"]);
    expect(MANUAL).toHaveLength(7);
    expect(NEXT).toHaveLength(3);
  });

  it("opens 'what's next' with the one step left, hearing chapter 1's cards in the game", () => {
    expect(NEXT[0].item).toMatch(/in the game/i);
  });

  it("gives every goal a station the figure can show", () => {
    expect(GOALS.map((g) => g.id)).toEqual(["end", "both"]);
    expect(STATIONS.some((s) => s.who === "both")).toBe(true);
    expect(GOALS.map((g) => g.text).join(" ")).not.toMatch(/isn't built|not built/i);
  });

  // gpu-fleet's learning log (2026-12-06, -15 and -16): the names page, the pass 2 runner (ADR 0106) and the export
  // (ADR 0113) are built, so "what's next" must not list them as still to do.
  it("does not list built work as next", () => {
    const next = NEXT.map((n) => `${n.item} ${n.note}`).join(" ");
    expect(next).not.toMatch(/pass 2 runner|names page|one-button/i);
  });

  it("holds no local paths or private links", () => {
    const text = JSON.stringify({ STATIONS, MANUAL, NEXT });
    expect(text).not.toMatch(/[A-Z]:\|\/Users\/|claude\.ai|workers\.dev/);
  });
});

describe("viewAt", () => {
  it("fills the rail up to the station, and wraps at both ends", () => {
    expect(viewAt(0)).toEqual({ station: 0, filled: 0 });
    expect(viewAt(10)).toEqual({ station: 10, filled: 1 });
    expect(viewAt(11).station).toBe(0);
    expect(viewAt(-1).station).toBe(10);
  });

  it("heads each station's notes with its number and name", () => {
    expect(headingFor(4)).toBe("5. Story bible");
  });
});
