import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(join(process.cwd(), "src/components/case/case.css"), "utf8");

describe("case.css: concept D uses the site's tokens and no rules", () => {
  it("has no colour of its own, so light and dark both come from tokens.css", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toMatch(/\b(?:rgb|hsl|oklch)a?\(/);
  });

  it("draws no rules, borders, shadows or gradients", () => {
    expect(css).not.toMatch(/\bborder(?:-(?:top|bottom|left|right|inline|block))?\s*:/);
    expect(css).not.toMatch(/box-shadow|gradient|backdrop-filter/);
  });

  it("is sticky only from 60rem, and the rail stacks (stays static) below it", () => {
    const sticky = css.indexOf("position: sticky");
    expect(sticky).toBeGreaterThan(css.indexOf("@media (min-width: 60rem)"));
    expect(css.slice(0, css.indexOf("@media (min-width: 60rem)"))).not.toContain("position: sticky");
  });
});
