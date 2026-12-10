import { describe, expect, it } from "vitest";
import tower from "./data/tower.json";
import broken from "./data/bend-broken.json";
import { bounds, dueBy, facing, poseAt, sourceOf, summaryRows, toScreen, toneOf, type Entry, type Walk } from "./walk-replay";

const working = tower as unknown as Walk;
const failing = broken as unknown as Walk;

describe("the exported walks", () => {
  it("are the tool's hand-made maps, one working and one with broken guidance", () => {
    expect([working.format, working.fixture, working.summary.reached]).toEqual([1, "tower", true]);
    expect([failing.fixture, failing.summary.reached]).toEqual(["bend-broken", false]);
    expect(failing.summary.why).toContain("the guidance led into walls");
    expect(failing.summary.bumps).toBeGreaterThan(10);
  });

  it("hold only the mod's lines and cues, each cue with its kind, pitch and pan", () => {
    for (const walk of [working, failing]) {
      const cues = walk.transcript.filter((e) => e.kind === "cue");
      expect(cues.length).toBeGreaterThan(0);
      for (const c of cues) {
        expect(c.sound).not.toBeNull();
        expect(Math.abs(c.sound!.pan)).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("the replay model", () => {
  const path = [
    { ms: 0, map: 1, x: 0, y: 0, z: 0, heading: 0 },
    { ms: 100, map: 1, x: 0, y: 0, z: 100, heading: Math.PI / 2 },
    { ms: 200, map: 2, x: 500, y: 0, z: 0, heading: 0 },
  ];

  it("places the player part way between two poses, and turns the short way", () => {
    const p = poseAt(path, 50);
    expect([p.z, p.heading]).toEqual([50, Math.PI / 4]);
    expect(poseAt([{ ...path[0], heading: 3 }, { ...path[1], heading: -3 }], 50).heading).toBeCloseTo(Math.PI, 5);
  });

  it("doesn't slide across a map change, and holds the ends", () => {
    expect(poseAt(path, 150).z).toBe(100);
    expect(poseAt(path, -5)).toBe(path[0]);
    expect(poseAt(path, 999)).toBe(path[2]);
  });

  it("turns the map so ahead (+Z) points right and the player's left (+X) points up", () => {
    expect(toScreen(10, 20)).toEqual({ sx: 20, sy: -10 });
    const ahead = facing(0);
    expect([ahead.dx, ahead.dy]).toEqual([1, -0]);
    expect(facing(Math.PI / 2).dy).toBeCloseTo(-1, 5);
    expect(bounds(working.layout.maps[0], 0)).toEqual({ x: 0, y: -200, w: 1200, h: 400 });
  });

  it("plays each line once, in order, as time passes", () => {
    const lines = working.transcript;
    const first = dueBy(lines, 0, 0);
    expect(lines.slice(0, first).every((e) => e.ms === 0)).toBe(true);
    const all = dueBy(lines, first, working.summary.milliseconds);
    expect(all).toBe(lines.length);
    expect(dueBy(lines, all, working.summary.milliseconds)).toBe(all);
  });

  it("draws the guidance from the route point it leads to, and a bump where the player stands", () => {
    const guidance = failing.transcript.find((e) => e.sound?.name === "Guidance")!;
    expect(sourceOf(failing, guidance, 0)).toEqual({ x: 900, z: 150 });
    expect(sourceOf(failing, guidance, 5)).toEqual({ x: 900, z: 800 });
    const bump = failing.transcript.find((e) => e.sound?.name === "Bump")!;
    expect(sourceOf(failing, bump, 0)).toEqual({ x: bump.x, z: bump.z });
  });

  it("makes a cue a short tone at its pitch and pan, and a played cue a fixed chime", () => {
    expect(toneOf({ action: "hold", name: "Guidance", hertz: 880, pan: -0.5 })).toEqual({ hertz: 880, pan: -0.5, seconds: 0.08 });
    expect(toneOf({ action: "play", name: "Mark", hertz: null, pan: 2 }).pan).toBe(1);
    expect(toneOf({ action: "hold", name: "Bump", hertz: 10, pan: 0 })).toEqual({ hertz: 40, pan: 0, seconds: 0.12 });
  });

  it("summarises reached, time, bumps, no-marker lines and why", () => {
    const rows = Object.fromEntries(summaryRows(failing.summary));
    expect(rows["Reached the target"]).toBe("No");
    expect(rows["Time"]).toBe("40.0 s");
    expect(rows["Bumps into walls"]).toBe(String(failing.summary.bumps));
    expect(rows['"No marker" lines']).toBe("0");
    expect(rows["Why it failed"]).toContain("walls");
    expect(Object.fromEntries(summaryRows(working.summary))["Why it failed"]).toBe("It didn't fail.");
  });

  it("reads a said line as carrying no sound", () => {
    const said: Entry | undefined = working.transcript.find((e) => e.kind === "said");
    expect(said?.sound).toBeNull();
  });
});
