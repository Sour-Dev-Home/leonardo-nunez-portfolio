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
  it("says dev mode writes the transcript, not 'dev builds' (ADR 0004 amended by ADR 0034, 2026-12-09)", () => {
    expect(all(p.STEPS, p.AFTER, p.DESC)).not.toMatch(/dev builds/i);
    expect(all(p.STEPS)).toMatch(/dev mode.*transcript\.txt/);
    expect(all(p.DESC)).toMatch(/dev mode.*transcript\.txt/);
  });
});

describe("F3 speech pacing and the speech policy", () => {
  it("uses the code's numbers: 300 ms settle, 5 s stale, 2 s repeat window", () => {
    expect([s.SETTLE_MS, s.STALE_SECONDS, s.REPEAT_SECONDS]).toEqual([300, 5, 2]);
  });
  it("maps kinds to classes as SpeechKinds.ClassOf does", () => {
    const row = (c: string) => s.RULES.find((r) => r.klass === c)!;
    expect(row("Interrupt").kinds).toMatch(/moves.*keys.*dialogue/i);
    expect(row("Queue").kinds).toMatch(/notices.*callouts.*help.*battle events.*pop-ups.*status/i);
    // SpeechPolicy.cs:337 (a46f2960, #1699): a target line is never dropped as stale, so it is not in the row that drops
    expect(row("Queue").kinds).not.toMatch(/target/i);
    expect(row("Urgent").kinds).toMatch(/enemy noticed/i);
    expect(row("Urgent").rule).toMatch(/never goes stale/);
    expect(row("Queue").rule).toMatch(/dropped after 5 s/);
    expect(s.RULES.at(-1)!.rule).toMatch(/said once.*not for keys or dialogue/i);
  });
  it("says the policy is on by default (settings.md:58 at a46f2960)", () => {
    expect(s.POLICY_STATUS).toBe("on by default");
    expect(s.CAPTION).toMatch(/speech policy, on by default/);
    expect(s.DESC).toMatch(/on by default/);
    expect(all(s.POLICY_STATUS, s.CAPTION, s.DESC)).not.toMatch(/testing|off by default|being tested/i);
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
    // SpeechPolicy.Place: a newer queued line of the same kind replaces a waiting one, so the two waiting lines differ in kind
    const queueRow = s.RULES.find((r) => r.klass === "Queue")!;
    expect(s.SEQUENCE.notice1.kind).not.toBe(s.SEQUENCE.notice2.kind);
    expect(queueRow.kinds).toMatch(/notices/i);
    expect(queueRow.kinds).toMatch(/callouts/i);
    expect(queueRow.rule).toMatch(/newer line of the same kind replaces a waiting one/);
    expect(s.SEQUENCE_TEXT).toMatch(/same kind would replace/);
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
  it("draws frame 3 as nearing the door: gaps follow the formula, shrink toward 0.2 s, and stop at arrival (Beacon.cs:146, :289-291)", () => {
    expect(b.APPROACH_UNITS.length).toBeGreaterThan(3);
    expect(b.APPROACH_GAPS_MS).toEqual(b.APPROACH_UNITS.map((d) => b.intervalMs(d)));
    for (let i = 1; i < b.APPROACH_GAPS_MS.length; i++) expect(b.APPROACH_GAPS_MS[i]).toBeLessThan(b.APPROACH_GAPS_MS[i - 1]);
    // every drawn pulse is before arrival, so a pulse was scheduled; the gaps stay above the 200 ms floor
    expect(Math.min(...b.APPROACH_UNITS)).toBeGreaterThan(b.ARRIVAL_UNITS);
    expect(Math.min(...b.APPROACH_GAPS_MS)).toBeGreaterThan(b.NEAR_INTERVAL_MS);
    expect(Math.min(...b.APPROACH_GAPS_MS)).toBeLessThan(b.NEAR_INTERVAL_MS + 20);
    // pulse positions are the running sum of the gaps, and the stop mark follows the last pulse
    const xs = b.APPROACH_PULSE_X;
    expect(xs[0]).toBe(0);
    expect(xs[1]).toBeCloseTo((b.APPROACH_GAPS_MS[0] / 1000) * b.PX_PER_SECOND, 6);
    expect(b.APPROACH_STOP_X).toBeCloseTo(xs.at(-1)! + (b.APPROACH_GAPS_MS.at(-1)! / 1000) * b.PX_PER_SECOND, 6);
    expect(b.APPROACH_STOP_X).toBeLessThan(b.STRIP_SECONDS * b.PX_PER_SECOND);
    expect(all(b.LIST[2], b.DESC, b.CAPTION)).toMatch(/150 units \(or in reach\)/);
    expect(b.LIST[2]).toMatch(/shrink/);
    expect(b.LIST[2]).not.toMatch(/every 0\.2 s, then/);
  });
  it("calls the sonar always on by default, as Sonar.cs:32 has it", () => {
    expect(b.SONAR_LABEL).toBe("Sonar (default: always on)");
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
    expect(l.MARKS.map((m) => m.logged)).toEqual(Array.from({ length: 27 }, (_, i) => i % 2 === 0));
    expect(l.DESC).toMatch(/evenly/);
    expect(l.CAPTION).toMatch(/evenly/);
  });
  it("leaves 101.1 to 104.5 s empty: no press between the last move before F8 and 104541 ms (finding :28-30)", () => {
    expect(l.QUIET_FROM_MS).toBe(101110);
    expect(l.QUIET_TO_MS).toBe(104541);
    const ms = l.MARKS.map((m) => l.FIRST_MS + m.t * (l.LAST_MS - l.FIRST_MS));
    expect(ms.filter((x) => x > l.QUIET_FROM_MS + 1e-6 && x < l.QUIET_TO_MS - 1e-6)).toEqual([]);
    expect(ms.some((x) => Math.abs(x - l.QUIET_FROM_MS) < 1e-6)).toBe(true);
    expect(ms.some((x) => Math.abs(x - l.QUIET_TO_MS) < 1e-6)).toBe(true);
    expect(l.F8_MS).toBeGreaterThan(l.QUIET_FROM_MS);
    expect(l.F8_MS).toBeLessThan(l.QUIET_TO_MS);
    // the other moves are spread evenly on each side of the gap
    const before = ms.filter((x) => x <= l.QUIET_FROM_MS + 1e-6);
    const after = ms.filter((x) => x >= l.QUIET_TO_MS - 1e-6);
    expect(before.length + after.length).toBe(27);
    for (const side of [before, after]) {
      const gaps = side.slice(1).map((x, i) => x - side[i]);
      for (const g of gaps) expect(g).toBeCloseTo(gaps[0], 6);
    }
  });
  it("says the matches are inferred from the order the log implies, not that they were all right", () => {
    const text = all(l.CAPTION, l.DESC, l.LIST);
    expect(text).not.toMatch(/right enemy/);
    expect(text).toMatch(/matched the enemy the press led to, in the order the log implies/);
    expect(text).not.toMatch(/Enemy A|A, B and C/);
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
  it("reads more on F3: 'No more details' is today's outcome, the description is how it will work once details arrive (keys-and-speech.md:75-76)", () => {
    expect(m.LIST.join(" ")).toMatch(/F3/);
    expect(m.LIST[2]).toMatch(/today.*“No more details”/);
    expect(m.LIST[2]).toMatch(/once details arrive.*“Cures poison/);
    expect(m.DESC).toMatch(/today.*No more details.*once details arrive/);
    expect(m.DESC).not.toMatch(/where none exists/);
    expect(m.LIST[2]).not.toMatch(/where none exists/);
  });
  it("explains why a row speaks on focus: a playback chord would take 60 presses for a 30-row list (ADR 0023:20-21)", () => {
    expect(m.NOTE).toMatch(/^Lines interrupt rather than queue, so fast scrolling doesn't fall behind; a row speaks on focus because a playback chord would take 60 presses for a 30-row list\./);
    expect(m.NOTE).not.toMatch(/otherwise take 60 presses/);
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
  it("says the descriptions are on by default and the two ADRs are still proposed", () => {
    // settings.md:220 (a46f2960): sceneDescriptions is `true`; ADR 0027 and 0031 are `status: proposed`
    for (const text of [a.CAPTION, a.STATUS, a.BODY]) expect(text).toMatch(/on by default/);
    expect(a.STATUS).toMatch(/proposed/);
    expect(a.CAPTION).toMatch(/still proposed/);
    expect(all(a.CAPTION, a.STATUS, a.BODY, a.DESC, a.LIST, ...a.PLAYBACK)).not.toMatch(/being built|testing switch|off by default|\(testing\)|for testing/);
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
