// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { footerMotif, SIGNATURES, slugFromPath } from "../components/signature/data";

// signature.css reads like a design rule book, so these read the stylesheet itself: a regression fails here before
// anyone looks at a picture (the pictures are checked in e2e/signature.spec.ts).
const css = readFileSync(join(process.cwd(), "src/design/signature.css"), "utf-8").replace(/\r\n/g, "\n");
const code = css.replace(/\/\*[\s\S]*?\*\//g, ""); // the rules, without the comments that name what they avoid
const fonts = readFileSync(join(process.cwd(), "src/design/signature-fonts.css"), "utf-8").replace(/\r\n/g, "\n");
const SLUGS = ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio"];

describe("signature.css keeps the site's anti-AI rules", () => {
  it("has no box-shadow, text-shadow, gradient, blur or glow", () => {
    expect(code).not.toMatch(/box-shadow|text-shadow|gradient|blur\(|drop-shadow|backdrop-filter/);
  });

  it("gives every stacked card a 1.5px ink border, and the splat no filter (it is a mask)", () => {
    expect(css).toMatch(/\.work-card \{[^}]*border: 1\.5px solid var\(--sg-edge\)/);
    expect(css).toMatch(/:root \{\s*--sg-edge: var\(--ink\);/);
    expect(css).not.toMatch(/\[data-skin\] \{\s*--sg-edge/);
    const hl = css.slice(css.indexOf(".hl::before"), css.indexOf("/* ---------- the drawings"));
    expect(hl).toMatch(/background: #f3efe6/);
    expect(hl).toMatch(/-webkit-mask: url\("\/images\/metaphor\/splat-shard14-core\.webp"\)/);
    expect(hl).not.toMatch(/filter/);
  });

  it("tucks each card 32px under the next, and lays the cards apart on touch", () => {
    expect(css).toMatch(/\.work-card \+ \.work-card \{\s*margin-top: -32px;/);
    expect(css).toMatch(/@media \(hover: none\)[\s\S]*\.work-card \+ \.work-card \{\s*margin-top: var\(--space-4\)/);
  });
});

describe("signature.css: motion", () => {
  it("animates drawings only under no-preference, and never names a drawing for the transition", () => {
    const animated = css.match(/animation: sg-[\w-]+/g) ?? [];
    expect(animated.length).toBeGreaterThan(0);
    // Every `animation:` that starts a drawing sits inside the no-preference block.
    const noPref = css.slice(css.indexOf("@media (prefers-reduced-motion: no-preference)"));
    for (const a of ["sg-ride", "sg-ticket", "sg-hold", "sg-ping"]) expect(noPref).toContain(`animation: ${a}`);
    expect(css).not.toMatch(/\.motif[^{]*\{[^}]*view-transition-name/);
  });

  it("stops the card transitions and the rail marker under reduced motion", () => {
    const reduce = css.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}\n/g)!.join("");
    expect(reduce).toMatch(/\.work-card-more[\s\S]*transition: none/);
    expect(reduce).toMatch(/\.rail-mark[\s\S]*transition: none/);
  });

  it("pairs the card, the title for each project, and gives the text of each side its own name", () => {
    for (const slug of SLUGS) {
      expect(css).toContain(`[data-vt="${slug}"] {\n  view-transition-name: card-${slug};`);
      expect(css).toContain(`view-transition-name: title-${slug};`);
      expect(css).toContain(`view-transition-name: desc-${slug};`);
      expect(css).toContain(`view-transition-name: lead-${slug};`);
      // The title moves as one image: the old one is hidden and the new one is not animated.
      expect(css).toContain(`::view-transition-old(title-${slug})`);
      expect(css).toContain(`::view-transition-new(title-${slug})`);
    }
    expect(css).toMatch(/::view-transition-old\(title-gpu-fleet\),[\s\S]*?\{\s*animation: none;\s*opacity: 0;/);
  });
});

describe("signature fonts", () => {
  it("are three self-hosted faces with font-display: optional", () => {
    expect(fonts.match(/@font-face/g)).toHaveLength(3);
    expect(fonts.match(/font-display: optional;/g)).toHaveLength(3);
    expect(fonts).not.toMatch(/https?:/);
    for (const f of ["Special Elite", "Big Shoulders Stencil Display", "Mrs Saint Delafield"]) expect(fonts).toContain(`"${f}"`);
  });
});

describe("signatures data", () => {
  it("gives each rail page a drawing, a mark and a rail marker", () => {
    expect(Object.keys(SIGNATURES).sort()).toEqual([...SLUGS].sort());
    expect(SIGNATURES["gpu-fleet"].motif).toBe("leases");
    expect(SIGNATURES["satisfactory-dash"].motif).toBe("belts");
    expect(SIGNATURES["metaphor-refantazio"].motif).toBe("rings");
    expect(SIGNATURES["gpu-fleet"].marker).toBe("ticket");
    expect(SIGNATURES["satisfactory-dash"].marker).toBe("item");
    expect(SIGNATURES["metaphor-refantazio"].marker).toBe("ping");
  });

  it("shows the NEXT project's drawing in a footer: Metaphor after gpu-fleet, belts after Metaphor, none for lanes", () => {
    expect(footerMotif("metaphor-refantazio")).toBe("rings");
    expect(footerMotif("satisfactory-dash")).toBe("belts");
    expect(footerMotif("lanes")).toBeUndefined();
  });

  it("finds the slug in a built or dev path", () => {
    expect(slugFromPath("/projects/gpu-fleet")).toBe("gpu-fleet");
    expect(slugFromPath("/projects/gpu-fleet.html")).toBe("gpu-fleet");
    expect(slugFromPath("/projects/gpu-fleet/")).toBe("gpu-fleet");
  });
});
