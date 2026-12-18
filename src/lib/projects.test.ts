import { describe, it, expect } from "vitest";
import { projectSchema, hasCaseStudy, toProjects, type ProjectData } from "./projects";

const valid = { name: "P", summary: "S", description: "D", status: "shipped", stack: ["TS"], order: 1 };

function data(over: Partial<ProjectData> = {}): ProjectData {
  return {
    name: "P",
    summary: "S",
    description: "D",
    status: "shipped",
    stack: ["TS"],
    order: 1,
    world: false,
    featured: false,
    retired: false,
    toc: false,
    ...over,
  };
}

describe("projectSchema", () => {
  it("requires a summary short enough for search and link previews", () => {
    const { summary: _omitted, ...withoutSummary } = valid;
    expect(() => projectSchema.parse(withoutSummary)).toThrow();
    expect(() => projectSchema.parse({ ...valid, summary: "x".repeat(126) })).toThrow();
    expect(projectSchema.parse({ ...valid, summary: "x".repeat(125) }).summary).toHaveLength(125);
  });

  it("accepts a minimal project and defaults world to false", () => {
    expect(projectSchema.parse(valid).world).toBe(false);
  });

  it("rejects an unknown status", () => {
    expect(() => projectSchema.parse({ ...valid, status: "done" })).toThrow();
  });

  it("accepts an optional short status label and rejects a long one", () => {
    expect(projectSchema.parse({ ...valid, statusLabel: "Pre-release · 6 builds" }).statusLabel).toBe("Pre-release · 6 builds");
    expect(projectSchema.parse(valid).statusLabel).toBeUndefined();
    expect(() => projectSchema.parse({ ...valid, statusLabel: "" })).toThrow();
    expect(() => projectSchema.parse({ ...valid, statusLabel: "x".repeat(33) })).toThrow();
  });

  it("defaults featured and retired to false", () => {
    const parsed = projectSchema.parse(valid);
    expect(parsed.featured).toBe(false);
    expect(parsed.retired).toBe(false);
    expect(projectSchema.parse({ ...valid, featured: true, retired: true })).toMatchObject({ featured: true, retired: true });
  });

  it("accepts up to five card tools, each one also in the stack", () => {
    const stack = ["A", "B", "C", "D", "E", "F"];
    expect(projectSchema.parse({ ...valid, stack, cardStack: ["A", "B", "C", "D", "E"] }).cardStack).toHaveLength(5);
    expect(projectSchema.parse(valid).cardStack).toBeUndefined();
  });

  it("rejects six card tools", () => {
    const stack = ["A", "B", "C", "D", "E", "F"];
    expect(() => projectSchema.parse({ ...valid, stack, cardStack: stack })).toThrow();
  });

  it("rejects a card tool that is not in the stack", () => {
    expect(() => projectSchema.parse({ ...valid, stack: ["TS"], cardStack: ["Rust"] })).toThrow(/stack/);
  });

  it("accepts the day a page last changed as a YYYY-MM-DD date, and rejects anything else", () => {
    expect(projectSchema.parse({ ...valid, updated: "2026-12-10" }).updated).toEqual(new Date("2026-12-10"));
    expect(projectSchema.parse(valid).updated).toBeUndefined();
    expect(() => projectSchema.parse({ ...valid, updated: "last Tuesday" })).toThrow();
    expect(() => projectSchema.parse({ ...valid, updated: "2026-13-45" })).toThrow();
  });

  it("shows no contents list unless a project asks for one", () => {
    expect(projectSchema.parse(valid).toc).toBe(false);
    expect(projectSchema.parse({ ...valid, toc: true }).toc).toBe(true);
  });

  // The rail layout (concept D) is opt-in: a page that doesn't ask keeps the head and "On this page".
  it("uses the rail layout only when a project asks for it", () => {
    expect(projectSchema.parse(valid).frame).toBeUndefined();
    expect(projectSchema.parse({ ...valid, frame: "rail" }).frame).toBe("rail");
    expect(() => projectSchema.parse({ ...valid, frame: "wide" })).toThrow();
  });

  it("rejects a repoUrl that isn't a URL", () => {
    expect(() => projectSchema.parse({ ...valid, repoUrl: "github.com/x" })).toThrow();
  });

  it("rejects an empty stack", () => {
    expect(() => projectSchema.parse({ ...valid, stack: [] })).toThrow();
  });

  it("rejects an ogImage that isn't a root-relative path", () => {
    expect(() => projectSchema.parse({ ...valid, ogImage: "og.png" })).toThrow();
    expect(projectSchema.parse({ ...valid, ogImage: "/og.png" }).ogImage).toBe("/og.png");
  });

  it("accepts an optional share-picture alt text and rejects an empty one", () => {
    expect(projectSchema.parse({ ...valid, ogImageAlt: "A picture" }).ogImageAlt).toBe("A picture");
    expect(projectSchema.parse(valid).ogImageAlt).toBeUndefined();
    expect(() => projectSchema.parse({ ...valid, ogImageAlt: "" })).toThrow();
    expect(() => projectSchema.parse({ ...valid, ogImageAlt: "x".repeat(161) })).toThrow();
  });

  it("accepts a cover with a root-relative src and an optional focus point", () => {
    expect(projectSchema.parse({ ...valid, cover: { src: "/covers/p.webp" } }).cover).toEqual({ src: "/covers/p.webp" });
    expect(projectSchema.parse({ ...valid, cover: { src: "/c.png", focus: "50% 20%" } }).cover?.focus).toBe("50% 20%");
    expect(() => projectSchema.parse({ ...valid, cover: { src: "c.png" } })).toThrow();
    expect(() => projectSchema.parse({ ...valid, cover: { src: "/c.png", focus: "top; color: red" } })).toThrow();
  });
});

describe("hasCaseStudy", () => {
  it("is false with no body or a whitespace-only body", () => {
    expect(hasCaseStudy({})).toBe(false);
    expect(hasCaseStudy({ body: "  \n\t" })).toBe(false);
  });

  it("is true when the body has content", () => {
    expect(hasCaseStudy({ body: "## The problem" })).toBe(true);
  });
});

describe("toProjects", () => {
  it("sorts by order", () => {
    const result = toProjects([
      { id: "b", data: data({ name: "B", order: 2 }) },
      { id: "a", data: data({ name: "A", order: 1 }) },
    ]);
    expect(result.map((p) => p.name)).toEqual(["A", "B"]);
  });

  it("breaks order ties by name so the home page order is stable", () => {
    const result = toProjects([
      { id: "z", data: data({ name: "Zeta", order: 1 }) },
      { id: "a", data: data({ name: "Alpha", order: 1 }) },
    ]);
    expect(result.map((p) => p.name)).toEqual(["Alpha", "Zeta"]);
  });

  it("sets a slug only for projects with a case study", () => {
    const [withBody, withoutBody] = toProjects([
      { id: "with-body", body: "## Hi", data: data({ order: 1 }) },
      { id: "no-body", body: "", data: data({ order: 2 }) },
    ]);
    expect(withBody.slug).toBe("with-body");
    expect(withoutBody.slug).toBeUndefined();
  });
});
