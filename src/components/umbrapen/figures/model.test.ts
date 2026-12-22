// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CONTACT_MS, DEMO_INK, DEMO_MS, HOLD_MS, demoTime, inkPath, lastAt, PAIR_STEPS, penAfter, RANGE_MS, SILENCE_SAY, type Ink } from "./model";

describe("silence (StrokeFollower.cs: raised at 100 ms, gone at 250 ms)", () => {
  it("uses the two timeouts of the source", () => {
    expect([CONTACT_MS, RANGE_MS]).toEqual([100, 250]);
  });
  it.each([
    [0, "touching"],
    [99, "touching"],
    [100, "raised"],
    [249, "raised"],
    [250, "gone"],
    [300, "gone"],
  ])("after %i ms the pen is %s", (ms, state) => {
    expect(penAfter(ms)).toBe(state);
  });
  it("says each state in the approved words", () => {
    expect(SILENCE_SAY.touching).toMatch(/^The pen is still touching\./);
    expect(SILENCE_SAY.raised).toMatch(/^The PC has raised the pen/);
    expect(SILENCE_SAY.gone).toBe("The PC has taken the pen away, as if it had left the tablet.");
  });
});

describe("pairing", () => {
  it("has the five steps in order, each with its sentence", () => {
    expect(PAIR_STEPS.map((s) => s.name)).toEqual(["Scan", "Prove", "Allow", "Key", "Draw"]);
    for (const s of PAIR_STEPS) expect(s.say.length).toBeGreaterThan(40);
  });
});

describe("delay demo", () => {
  it("draws for 3.4 s, holds for 1.3 s and starts over", () => {
    expect([DEMO_MS, HOLD_MS]).toEqual([3400, 1300]);
    expect(demoTime(1000)).toBe(1000);
    expect(demoTime(4700 + 20)).toBe(20);
    expect(DEMO_INK).toHaveLength(171);
    expect(DEMO_INK[0]).toMatchObject({ at: 0, start: true });
    expect(DEMO_INK.at(-1)!.at).toBe(3400);
  });
  it("finds the last point reached by a time, so the PC's pen trails by the delay", () => {
    expect(lastAt(DEMO_INK, -1)).toBeUndefined();
    expect(lastAt(DEMO_INK, 1000)!.at).toBeLessThanOrEqual(1000);
    expect(lastAt(DEMO_INK, 1000)!.at).toBeGreaterThan(lastAt(DEMO_INK, 880)!.at);
  });
  const line: Ink[] = [
    { x: 0, y: 0.5, p: 0.5, at: 0, start: true },
    { x: 0.5, y: 0.5, p: 0.5, at: 10 },
    { x: 0.6, y: 0.5, p: 0.5, at: 20, start: true },
    { x: 0.9, y: 0.5, p: 0.5, at: 30 },
  ];
  it("outlines one closed shape per stroke, only up to the time asked", () => {
    expect(inkPath(line, -1, 400, 300)).toBe("");
    expect(inkPath(line, 10, 400, 300).match(/M/g)).toHaveLength(1);
    expect(inkPath(line, 30, 400, 300).match(/M[^Z]*Z/g)).toHaveLength(2);
    expect(inkPath(line, 10, 400, 300)).not.toMatch(/NaN/);
  });
  it("draws a wider line for more pressure", () => {
    const width = (p: number) => {
      const d = inkPath(line.map((q) => ({ ...q, p })), 10, 400, 300);
      const ys = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2]));
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(width(1)).toBeGreaterThan(width(0.2) * 3);
  });
});
