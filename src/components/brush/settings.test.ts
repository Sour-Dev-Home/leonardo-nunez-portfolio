import { describe, expect, it } from "vitest";
import { AREA, companion, DEFAULTS, KINDS, MORE, SIZE, SWATCHES, TOOLS, USES, WETNESS, wetnessWord } from "./settings";

const sliders = [SIZE, AREA, WETNESS, ...MORE];

describe("brush settings", () => {
  it("gives every kind of paint the same settings, so none is left over from the last one", () => {
    const keys = Object.values(KINDS).map((kind) => Object.keys(kind).sort());
    expect(keys[1]).toEqual(keys[0]);
    expect(keys[2]).toEqual(keys[0]);
  });

  it("keeps every default and every kind inside its slider", () => {
    for (const { key, min, max } of sliders) {
      for (const from of [DEFAULTS, ...Object.values(KINDS)] as Partial<Record<string, number>>[]) {
        const value = from[key];
        if (value === undefined) continue;
        expect(value, key).toBeGreaterThanOrEqual(min);
        expect(value, key).toBeLessThanOrEqual(max);
      }
    }
  });

  it("has a tool that uses each slider, and one entry per tool", () => {
    const used = new Set(Object.values(USES).flat());
    for (const { key } of sliders) expect(used, key).toContain(key);
    expect(TOOLS.map((t) => t.value)).toEqual(Object.keys(USES));
  });

  it("starts on one of the colours shown", () => {
    expect(SWATCHES.map((s) => s.ink)).toContain(DEFAULTS.ink);
  });

  it("gives a colour of one's own a darker second colour, or a lighter one when it is dark", () => {
    expect(companion("#c86432")).toBe("#824121");
    expect(companion("#000000")).toBe("#404040");
    expect(companion("#ffffff")).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("names how wet the paint is", () => {
    expect([0, 0.4, 0.9].map(wetnessWord)).toEqual(["stiff", "soft", "runny"]);
  });
});
