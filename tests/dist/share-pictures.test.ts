import { describe, it, expect } from "vitest";
import { SITE, metaContent, page } from "./helpers";

describe("share pictures", () => {
  it("gives gpu-fleet and the Metaphor mod their own picture, not the default", () => {
    const gpu = page("projects/gpu-fleet.html");
    const metaphor = page("projects/metaphor-refantazio.html");
    expect(metaContent(gpu, 'meta[property="og:image"]')).toBe(`${SITE}/og/gpu-fleet.png`);
    expect(metaContent(metaphor, 'meta[property="og:image"]')).toBe(`${SITE}/og/metaphor-refantazio.png`);
  });

  it.each([
    ["index.html", "Leonardo Nunez. I build software with AI coding agents and run it in production."],
    ["about.html", "Leonardo Nunez. I build software with AI coding agents and run it in production."],
    ["projects/gpu-fleet.html", "gpu-fleet: 89 shots described in 11 minutes 59 seconds on two GPUs."],
    ["projects/metaphor-refantazio.html", "Metaphor: ReFantazio accessibility mod. The game, spoken, with tones to find the way."],
  ])("%s describes its picture, once", (file, alt) => {
    const doc = page(file);
    expect(doc.querySelectorAll('meta[property="og:image:alt"]')).toHaveLength(1);
    expect(metaContent(doc, 'meta[property="og:image:alt"]')).toBe(alt);
  });

  it("keeps the older pictures without a made-up alt text", () => {
    expect(page("projects/satisfactory-dash.html").querySelectorAll('meta[property="og:image:alt"]')).toHaveLength(0);
  });
});
