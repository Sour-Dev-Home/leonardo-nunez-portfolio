import { describe, it, expect } from "vitest";
import { SITE, metaContent, page } from "./helpers";

describe("share pictures", () => {
  it("gives gpu-fleet and the Metaphor mod their own picture, not the default", () => {
    const gpu = page("projects/gpu-fleet.html");
    const metaphor = page("projects/metaphor-refantazio.html");
    expect(metaContent(gpu, 'meta[property="og:image"]')).toBe(`${SITE}/og/gpu-fleet.png`);
    expect(metaContent(metaphor, 'meta[property="og:image"]')).toBe(`${SITE}/og/metaphor-refantazio.png`);
  });

  it.each(["index.html", "about.html", "projects/gpu-fleet.html", "projects/metaphor-refantazio.html"])(
    "%s has exactly one non-empty og:image:alt",
    (file) => {
      const doc = page(file);
      expect(doc.querySelectorAll('meta[property="og:image:alt"]')).toHaveLength(1);
      expect(metaContent(doc, 'meta[property="og:image:alt"]')?.trim().length).toBeGreaterThan(0);
    },
  );

  it("keeps the older pictures without a made-up alt text", () => {
    expect(page("projects/satisfactory-dash.html").querySelectorAll('meta[property="og:image:alt"]')).toHaveLength(0);
  });
});
