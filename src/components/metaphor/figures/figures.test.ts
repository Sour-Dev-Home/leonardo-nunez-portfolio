import { describe, expect, it } from "vitest";
import * as g from "./startup-gate";
import * as p from "./line-path";
import * as s from "./speech-policy";
import * as b from "./beacon";
import * as l from "./probe-log";
import * as m from "./menu-focus";
import * as a from "./anchors";

// Nothing private or from the game: no local paths, no private hosts.
const PRIVATE = /[A-Z]:\\|\/Users\/|claude\.ai|workers\.dev/;
// The mod's own message labels and the game's file names are not drawn: they are the game's own text and data.
const GAME_TEXT = /EnemyName|SkillName|_Skeleton|\.msg\b|EVT|ECS|METAPHOR\.exe|e\d\d_\d{3}_\d{3}/;
const all = (...texts: (string | string[])[]) => texts.flat().join("\n");

describe("F1 startup gate", () => {
  it("has the five checks in the planner's order, with the planner's refusal wording", () => {
    expect(g.CHECKS.map((c) => c.name)).toEqual(["Build check", "Signature on file", "Full scan", "Exactly one match", "Partner check"]);
    expect(g.CHECKS[0].refusal).toBe("not checked on game build 548ddc95");
    expect(g.CHECKS[1].refusal).toBe("no signature X in hook-signatures.json");
    expect(g.CHECKS[2].refusal).toBe("the scan couldn't read all of the game's code");
    expect(g.CHECKS[3].refusal).toMatch(/matched nowhere/);
    expect(g.CHECKS[3].refusalTwice).toBe("matched 2 times");
    expect(g.CHECKS[4].refusal).toMatch(/^its partner Y can't go in/);
    expect(g.BUILD_PREFIX).toBe("548ddc95");
  });
  it("stops the invented OpenList at check 4 and counts 2 of 3, and says the example is invented", () => {
    const stopped = g.EXAMPLE.filter((h) => h.stopsAt !== null);
    expect(stopped).toEqual([{ name: "OpenList", stopsAt: 4 }]);
    expect(g.EXAMPLE.length - stopped.length).toBe(g.LOADED);
    expect([g.LOADED, g.EXPECTED]).toEqual([2, 3]);
    expect(g.DESC).toMatch(/invented/);
    expect(g.CAPTION).toMatch(/invented/);
    expect(g.NOTE).toMatch(/invented/);
  });
  it("draws only observing hooks, and says so", () => {
    expect(g.CAPTION + g.LIST.join(" ") + g.NOTE).toMatch(/observing/);
  });
  it("carries no private or game text", () => {
    const text = all(g.DESC, g.CAPTION, g.LIST, g.NOTE, g.CHECKS.flatMap((c) => [c.asks, c.refusal]));
    expect(text).not.toMatch(PRIVATE);
    expect(text).not.toMatch(GAME_TEXT);
  });
});

describe("F2 one line's path", () => {
  it("lists the planner's five backends in order, three screen readers first", () => {
    expect(p.BACKENDS).toEqual(["NVDA", "JAWS", "ZoomText", "OneCore", "SAPI"]);
    expect(p.SCREEN_READERS).toBe(3);
    expect(p.PRISM_VERSION).toBe("v0.18.3");
  });
  it("has eight steps and an invented example line", () => {
    expect(p.STEPS).toHaveLength(8);
    expect(p.EXAMPLE.raw).toBe("Morning, <NAME>. <PAD 1> to continue");
    expect(p.EXAMPLE.spoken).toBe("Morning, Robin. Press A to continue");
    expect(p.DESC).toMatch(/invented/);
    expect(p.STEPS.join(" ")).toMatch(/invented/);
  });
  it("says both failure guarantees, and that voices fall back inside Prism", () => {
    const text = all(p.STEPS, p.AFTER, p.DESC);
    expect(text).toMatch(/error is caught and the game's own function still runs/);
    expect(text).toMatch(/no voice starts, the mod stays quiet/);
    expect(p.STEPS[6]).toMatch(/OneCore and SAPI/);
  });
  it("carries no private or game text", () => {
    expect(all(p.STEPS, p.AFTER, p.DESC)).not.toMatch(PRIVATE);
    expect(all(p.STEPS, p.AFTER, p.DESC)).not.toMatch(GAME_TEXT);
  });
});

describe("F3 speech pacing and the speech policy", () => {
  it("uses the code's numbers: 300 ms settle, 5 s stale, 2 s repeat window", () => {
    expect([s.SETTLE_MS, s.STALE_SECONDS, s.REPEAT_SECONDS]).toEqual([300, 5, 2]);
  });
  it("maps kinds to classes as SpeechKinds.ClassOf does", () => {
    const row = (c: string) => s.RULES.find((r) => r.klass === c)!;
    expect(row("Interrupt").kinds).toMatch(/moves.*keys.*dialogue/i);
    expect(row("Queue").kinds).toMatch(/notices.*callouts.*help.*target.*battle events.*pop-ups.*status/i);
    expect(row("Urgent").kinds).toMatch(/enemy noticed/i);
    expect(row("Urgent").rule).toMatch(/never goes stale/);
    expect(row("Queue").rule).toMatch(/dropped after 5 s/);
    expect(s.RULES.at(-1)!.rule).toMatch(/said once.*not for keys or dialogue/i);
  });
  it("says the policy is a testing feature, off by default", () => {
    expect(s.POLICY_STATUS).toBe("being tested, off by default");
    expect(s.CAPTION).toMatch(/testing feature that is off by default/);
    expect(s.DESC).toMatch(/off by default/);
  });
  it("counts the evening session's lines as the issue does", () => {
    expect([s.SESSION.interrupting, s.SESSION.queued]).toEqual([981, 186]);
  });
  it("draws a sequence that obeys the rules it shows", () => {
    const q2 = s.SEQUENCE.notice2;
    expect(q2.droppedAt - q2.queuedAt).toBeGreaterThan(s.STALE_SECONDS);
    expect(s.SEQUENCE.urgent.startsAt).toBeGreaterThan(s.SEQUENCE.menuMove.startsAt);
    // urgent cuts the menu move (not dialogue), and notice 2 is judged only once the speech has ended
    expect(s.SEQUENCE.menuMove.cutAt).toBe(s.SEQUENCE.urgent.startsAt);
    expect(q2.droppedAt).toBe(s.SEQUENCE.dialogue.at(-1)!.endsAt);
  });
  it("carries no private or game text", () => {
    const text = all(s.DESC, s.CAPTION, s.PANEL_A, s.SEQUENCE_TEXT, s.RULES.flatMap((r) => [r.kinds, r.rule]));
    expect(text).not.toMatch(PRIVATE);
    expect(text).not.toMatch(GAME_TEXT);
  });
});

describe("F4 the guidance beacon", () => {
  it("uses the code's constants", () => {
    expect([b.POLL_MS, b.PULSE_MS, b.ARRIVAL_UNITS, b.NEAR_INTERVAL_MS, b.FAR_INTERVAL_MS]).toEqual([50, 80, 150, 200, 1200]);
    expect([b.AHEAD_HZ, b.BEHIND_HZ]).toEqual([880, 440]);
    expect(b.NEARBY_RADIUS_UNITS).toBe(3000);
  });
  it("makes the interval linear in distance, held beyond both ends (Beacon.IntervalMilliseconds)", () => {
    expect(b.intervalMs(0)).toBe(200);
    expect(b.intervalMs(150)).toBe(200);
    expect(b.intervalMs(1575)).toBe(700);
    expect(b.intervalMs(3000)).toBe(1200);
    expect(b.intervalMs(9000)).toBe(1200);
  });
  it("makes the pitch 880 Hz ahead, 440 Hz behind, halfway at the side (Beacon.Hertz)", () => {
    expect(b.hertz(0)).toBeCloseTo(880, 6);
    expect(b.hertz(Math.PI)).toBeCloseTo(440, 6);
    expect(b.hertz(Math.PI / 2)).toBeCloseTo(660, 6);
  });
  it("draws the three frames at intervals the formula gives", () => {
    expect(b.FRAMES.map((f) => f.intervalMs)).toEqual([1200, 700, 200]);
    expect(b.FRAMES[1].intervalMs).toBe(b.intervalMs(b.FRAMES[1].distanceUnits!));
    expect(b.FRAMES[0].intervalMs).toBe(b.intervalMs(b.FRAMES[0].distanceUnits!));
  });
  it("places pulses on the strip at spacing equal to the interval (62.5 px a second)", () => {
    expect(b.PX_PER_SECOND).toBe(62.5);
    expect(b.pulseX(0, 1200)).toEqual([0, 75, 150]);
    expect(b.pulseX(0, 700).map((x) => Math.round(x * 10) / 10)).toEqual([0, 43.8, 87.5, 131.3]);
    expect(b.pulseX(0, 200, 6)).toHaveLength(6);
    expect(b.pulseX(0, 200, 6)[1]).toBe(12.5);
  });
  it("says the floor plan is invented and frame 2's distance is an example", () => {
    expect(b.DESC).toMatch(/invented/);
    expect(b.CAPTION).toMatch(/invented/);
    expect(all(b.LIST)).toMatch(/example distance/);
  });
  it("names the sonar's voices by kind only", () => {
    const text = all(b.SONAR, b.LIST, b.DESC);
    expect(text).not.toMatch(/mallet|bell|plucked|murmur|shimmer|breeze/i);
    expect(b.SONAR).toMatch(/up to 3/);
  });
  it("carries no private or game text", () => {
    expect(all(b.DESC, b.CAPTION, b.LIST, b.SONAR)).not.toMatch(PRIVATE);
    expect(all(b.DESC, b.CAPTION, b.LIST, b.SONAR)).not.toMatch(GAME_TEXT);
  });
});

describe("F5 the probe log", () => {
  it("has the finding's numbers", () => {
    expect([l.MOVES, l.LOGGED, l.HIDDEN]).toEqual([27, 14, 13]);
    expect(l.LOGGED + l.HIDDEN).toBe(l.MOVES);
    expect([l.FIRST_MS, l.LAST_MS, l.F8_MS, l.GATE_MS]).toEqual([95514, 110733, 102946, 2000]);
    expect(l.ENEMIES).toBe(3);
  });
  it("draws 27 marks, 14 of them logged, and says the positions between the quoted ones are even", () => {
    expect(l.MARKS).toHaveLength(27);
    expect(l.MARKS.filter((m) => m.logged)).toHaveLength(14);
    expect(l.MARKS.filter((m) => !m.logged)).toHaveLength(13);
    expect(l.MARKS[0].t).toBe(0);
    expect(l.MARKS.at(-1)!.t).toBe(1);
    const gaps = l.MARKS.slice(1).map((m, i) => m.t - l.MARKS[i].t);
    for (const gap of gaps) expect(gap).toBeCloseTo(1 / 26, 9);
    expect(l.DESC).toMatch(/evenly/);
    expect(l.CAPTION).toMatch(/evenly/);
  });
  it("puts the F8 mark where the log has it", () => {
    expect(l.F8_FRACTION).toBeCloseTo((102946 - 95514) / (110733 - 95514), 9);
    expect(l.F8_FRACTION).toBeCloseTo(0.488, 3);
    expect(l.seconds(l.F8_MS)).toBe("102.9");
    expect(l.seconds(l.FIRST_MS)).toBe("95.5");
    expect(l.seconds(l.LAST_MS)).toBe("110.7");
  });
  it("does not say the fix came the next day, and says target speech is on by default now", () => {
    const text = all(l.CAPTION, l.DESC, l.LIST);
    expect(text).not.toMatch(/next day/i);
    expect(text).toMatch(/on by default/);
    expect(text).not.toMatch(/still a testing feature/i);
  });
  it("names the two ruled-out theories and the two pull requests", () => {
    expect(l.RULED_OUT.map((r) => r.theory)).toEqual(["cursor index", "package words"]);
    expect([l.PR_DEAD_SWAP, l.PR_FIX]).toEqual([1248, 1310]);
  });
  it("carries no private or game text", () => {
    expect(all(l.CAPTION, l.DESC, l.LIST)).not.toMatch(PRIVATE);
    expect(all(l.CAPTION, l.DESC, l.LIST)).not.toMatch(GAME_TEXT);
  });
});

describe("F6 menu focus", () => {
  it("says a row as its text then 'n of total', as ListFocus.Of does", () => {
    expect(m.rowLine(0)).toBe("Herbal tonic, 4 held, 1 of 12");
    expect(m.rowLine(3)).toBe("Antidote, 2 held, 4 of 12");
    expect(m.TOTAL).toBe(12);
  });
  it("says 'n of total' is on by default and can be turned off", () => {
    expect(m.CAPTION + all(m.LIST)).toMatch(/on by default/);
  });
  it("skims: holding Down cuts two lines and finishes the third", () => {
    expect(m.SKIM.cut).toHaveLength(2);
    expect(m.SKIM.finished).toBe(m.rowLine(3));
  });
  it("reads more on F3 and says No more details where none exists", () => {
    expect(m.LIST.join(" ")).toMatch(/F3/);
    expect(m.LIST.join(" ")).toMatch(/No more details/);
  });
  it("names a tab once, then the focused row", () => {
    expect(m.LIST[3]).toMatch(/once/);
  });
  it("says the menu is invented and the wording an example", () => {
    expect(m.DESC).toMatch(/invented/);
    expect(m.CAPTION).toMatch(/invented/);
    expect(m.NOTE).toMatch(/example/);
  });
  it("carries no private or game text", () => {
    expect(all(m.DESC, m.CAPTION, m.LIST, m.NOTE)).not.toMatch(PRIVATE);
    expect(all(m.DESC, m.CAPTION, m.LIST, m.NOTE)).not.toMatch(GAME_TEXT);
  });
});

describe("F7 anchors", () => {
  const inBox = (boxes: a.Box[], t: number) => boxes.findIndex((x) => t >= x.from && t < x.to) + 1;
  it("puts 0:42 in line 4 in English and line 3 in the other language, with invented timings", () => {
    expect(a.TIMESTAMP_SECONDS).toBe(42);
    expect(inBox(a.ENGLISH, a.TIMESTAMP_SECONDS)).toBe(4);
    expect(inBox(a.OTHER, a.TIMESTAMP_SECONDS)).toBe(3);
    expect(a.ENGLISH).toHaveLength(6);
    expect(a.OTHER).toHaveLength(6);
    expect(a.DESC).toMatch(/invented/);
  });
  it("anchors to scene plus line index, which is the same box in both", () => {
    expect(a.ANCHOR_LINE).toBe(4);
    expect(a.ANCHOR_LINE).toBe(inBox(a.ENGLISH, a.TIMESTAMP_SECONDS));
    expect(a.ANCHOR_LINE).not.toBe(inBox(a.OTHER, a.TIMESTAMP_SECONDS));
  });
  it("keeps boxes in order without overlap", () => {
    for (const row of [a.ENGLISH, a.OTHER]) {
      for (const [i, box] of row.entries()) {
        expect(box.to).toBeGreaterThan(box.from);
        if (i > 0) expect(box.from).toBeGreaterThanOrEqual(row[i - 1].to);
      }
    }
  });
  it("says the descriptions are designed and being built, behind a testing switch, with proposed ADRs", () => {
    expect(a.CAPTION).toMatch(/designed and being built/);
    expect(a.CAPTION).toMatch(/testing switch/);
    expect(a.STATUS).toMatch(/proposed/);
    expect(a.CAPTION).toMatch(/invented/);
  });
  it("maps time to x on both drawings", () => {
    expect(a.xWide(42)).toBeCloseTo(424, 6);
    expect(a.xWide(0)).toBe(130);
    expect(a.xPhone(42)).toBeCloseTo(219.2, 1);
  });
  it("carries no private or game text", () => {
    expect(all(a.DESC, a.CAPTION, a.LIST, a.PLAYBACK)).not.toMatch(PRIVATE);
    expect(all(a.DESC, a.CAPTION, a.LIST, a.PLAYBACK)).not.toMatch(GAME_TEXT);
  });
});
