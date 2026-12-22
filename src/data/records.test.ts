import { describe, it, expect } from "vitest";
import records from "./records.json";

describe("records.json", () => {
  it("has five projects whose counts add up to the total", () => {
    expect(records.projects.map((p) => p.slug)).toEqual(["gpu-fleet", "satisfactory-dash", "metaphor-refantazio", "lanes", "umbrapen"]);
    expect(records.projects.reduce((n, p) => n + p.count, 0)).toBe(records.total);
  });

  it("says when the count was made, as a date", () => {
    expect(records.counted).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(records.counted))).toBe(false);
  });

  it("links each project's index on GitHub", () => {
    for (const p of records.projects) expect(p.indexUrl).toMatch(/^https:\/\/github\.com\/Sour-Dev-Home\//);
  });
});
