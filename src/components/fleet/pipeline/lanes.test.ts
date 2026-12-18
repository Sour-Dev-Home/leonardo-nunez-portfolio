import { describe, expect, it } from "vitest";
import { STATIONS } from "./pipeline";
import { laneKind, laneLayout } from "./lanes";

// The two-lane diagram is generated from STATIONS, so what the list says and what the picture draws cannot drift.
describe("laneKind", () => {
  it("is me, code, both (code then me), or wait (built only in part: nobody has heard it yet)", () => {
    expect(STATIONS.map((s) => laneKind(s))).toEqual([
      "me", "both", "code", "code", "both", "me", "me", "code", "me", "code", "wait",
    ]);
  });
});

describe.each(["wide", "narrow"] as const)("laneLayout(%s)", (shape) => {
  const lay = laneLayout(STATIONS, shape);

  it("has one point per step, in order, each with its station's name", () => {
    expect(lay.points.map((p) => p.name)).toEqual(STATIONS.map((s) => s.name));
    expect(lay.points).toHaveLength(11);
  });

  it("draws one line through every point, in order", () => {
    const pts = lay.points.map((p) => `${p.x} ${p.y}`);
    expect(lay.path).toBe(pts.map((p, i) => `${i ? "L" : "M"} ${p}`).join(" "));
  });

  it("puts me on one lane, code on the other, and the game step between them", () => {
    const along = (p: { x: number; y: number }) => (shape === "wide" ? p.y : p.x);
    const by = (k: string) => lay.points.filter((p) => p.kind === k).map(along);
    expect(new Set(by("me")).size).toBe(1);
    expect(new Set(by("code")).size).toBe(1);
    expect(new Set(by("both")).size).toBe(1);
    expect(by("both")[0]).toBe(by("code")[0]);
    const [me, code, wait] = [by("me")[0], by("code")[0], by("wait")[0]];
    expect(wait).toBeGreaterThan(Math.min(me, code));
    expect(wait).toBeLessThan(Math.max(me, code));
  });

  it(shape === "narrow" ? "puts each label beside its dot, so the line never runs through a word" : "centres each label on its dot, above Me's and below the rest", () => {
    for (const p of lay.points) {
      if (shape === "narrow") {
        expect(Math.abs(p.labelX - p.x)).toBeGreaterThanOrEqual(16);
        expect(p.anchor).toBe(p.kind === "me" ? "end" : "start");
        expect(p.labelX < p.x).toBe(p.kind === "me");
      } else {
        expect(p.labelX).toBe(p.x);
        expect(p.anchor).toBe("middle");
        expect(p.labelY < p.y).toBe(p.kind === "me");
      }
    }
  });

  it("keeps every point and its label inside the box", () => {
    for (const p of lay.points) {
      expect(p.x).toBeGreaterThan(20);
      expect(p.x).toBeLessThan(lay.width - 20);
      expect(p.labelY).toBeGreaterThan(8);
      expect(p.labelY).toBeLessThan(lay.height);
    }
  });
});
