// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { footerMotif, markFontFile, SIGNATURES, slugFromPath } from "../components/signature/data";

// signature.css reads like a design rule book, so these read the stylesheet itself: a regression fails here before
// anyone looks at a picture (the pictures are checked in e2e/signature.spec.ts).
const css = readFileSync(join(process.cwd(), "src/design/signature.css"), "utf-8").replace(/\r\n/g, "\n");
const code = css.replace(/\/\*[\s\S]*?\*\//g, ""); // the rules, without the comments that name what they avoid
const fonts = readFileSync(join(process.cwd(), "src/design/signature-fonts.css"), "utf-8").replace(/\r\n/g, "\n");
const SLUGS = ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio", "umbrapen"];

describe("underlid's signature", () => {
  it("has an eye for a header and a rail mark, no corner drawing and no faded mark", () => {
    expect(SIGNATURES.underlid).toMatchObject({ marker: "eye", figureFont: "/fonts/familjen-grotesk-latin-700-normal.woff2" });
    expect(footerMotif("underlid")).toBeUndefined();
    expect(markFontFile("underlid")).toBeUndefined();
  });

  it("names the eye's three parts only where view transition groups nest, so it never escapes the card's clip", () => {
    const nested = code.slice(code.indexOf("@supports (view-transition-group: contain)"));
    const outside = code.replace(nested.slice(0, nested.indexOf("\n}\n") + 3), "");
    for (const part of ["eye", "pupil", "lid"]) {
      expect(nested).toContain(`view-transition-name: ${part}-underlid;`);
      expect(outside).not.toContain(`view-transition-name: ${part}-underlid;`);
    }
  });
});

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
    expect(hl).toMatch(/-webkit-mask: url\("\/images\/metaphor\/title-blot\.webp"\)/);
    expect(hl).not.toMatch(/filter/);
  });

  it("paints Metaphor's header with two flat masks, on the case page only", () => {
    for (const file of ["header-ink", "header-burst"]) expect(code).toContain(`mask: url("/images/metaphor/${file}.webp")`);
    expect(code).not.toMatch(/\.work-card[^{]*\{[^}]*header-(ink|burst)/);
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

describe("umbrapen's signature", () => {
  it("has its own plum drawing, a mark in the site's own face (nothing extra to preload) and a two-dot marker", () => {
    expect(SIGNATURES.umbrapen).toMatchObject({ motif: "umbra", marker: "shadow", mark: { kind: "press", text: "press harder" } });
    expect(markFontFile("umbrapen")).toBeUndefined();
    expect(code).toMatch(/\[data-skin="umbrapen"\] \{[^}]*--sg-bg: #8c2f6b[^}]*--sg-umbra: #5f1d48[^}]*--sg-screen: #1c1b1a/);
  });

  it("draws the PC in plum on its own page, and leaves the other pages' teal alone", () => {
    const teals = [...code.matchAll(/(\.case-study\[data-sig[^{]*)\{\s*--sg-teal: (#\w+)/g)].map(([, selector, colour]) => [selector.trim(), colour]);
    expect(teals).toEqual([
      [".case-study[data-sig]", "#00707e"],
      [".case-study[data-sig]", "#4fc6d0"],
      ['.case-study[data-sig="umbrapen"]', "#8c2f6b"],
      ['.case-study[data-sig="umbrapen"] .next', "#00707e"],
      ['.case-study[data-sig="umbrapen"]', "#e79ac8"],
      ['.case-study[data-sig="umbrapen"] .next', "#4fc6d0"],
      // Underlid's second colour, the night blue: its ruler, diagram and rail mark.
      ['.case-study[data-sig="underlid"]', "#2b38a0"],
      ['.case-study[data-sig="underlid"]', "#a9b4ff"],
    ]);
  });

  it("draws the side-stroke Proof line under .proof-side only, so no other project's line changes", () => {
    expect(code).toMatch(/\.proof-side \{[^}]*background: none/);
    for (const [, selector] of code.matchAll(/([^{}]*proof-(?:side|word|pen|pc)[^{}]*)\{/g))
      for (const part of selector.split(",")) expect(part.trim()).toMatch(/^\.proof-side/);
  });

  it("animates the Proof stroke and the header drawing only under no-preference", () => {
    const blocks = code.split("@media (prefers-reduced-motion: no-preference)");
    expect(blocks[0]).not.toMatch(/animation[\w-]*: (?:sg-proof|sg-umbra|view)/);
    expect(blocks.slice(1).join("")).toContain("sg-proof-draw");
    expect(blocks.slice(1).join("")).toContain("sg-umbra-draw");
  });
});

describe("signatures data", () => {
  it("gives each rail page a drawing, a mark and a rail marker", () => {
    expect(Object.keys(SIGNATURES).sort()).toEqual([...SLUGS, "underlid"].sort());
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

describe("signature.css: fix round 3", () => {
  it("has no section divider rules", () => {
    expect(code).not.toContain(".sdiv");
  });

  it("opens a Home card on hover or keyboard focus (:focus-visible), never on :focus-within, so a clicked link that the back/forward cache restores does not hold it open", () => {
    expect(code).not.toContain("focus-within");
    expect(code).toContain(".work-card:is(:hover, :has(:focus-visible))");
  });

  it("lets the case header be as tall as its content, with short padding", () => {
    const head = code.slice(code.indexOf(".phead {"), code.indexOf("}", code.indexOf(".phead {")));
    expect(head).not.toMatch(/min-height/);
    expect(head).toContain("padding: clamp(22px, 3.4vw, 34px) clamp(22px, 4vw, 40px)");
    expect(code).toMatch(/\.phead \.sig-title \{[^}]*font-size: clamp\(40px, 6vw, 68px\)/);
  });

  it("gives each project's Proof its own box, with 20px inside and 28px around", () => {
    for (const kind of ["ticket", "tag", "ping"]) expect(code).toContain(`.proof-${kind}`);
    expect(code).toMatch(/\.proof \{[^}]*padding: 20px/);
    expect(code).toMatch(/\.proof \{[^}]*margin: 28px 0/);
    expect(code).toMatch(/\.proof-ticket \{[^}]*border: 1\.5px solid var\(--ink\)/);
    expect(code).toMatch(/\.proof-ping \{[^}]*border: 1\.5px solid var\(--sg-teal\)/);
    expect(code).toMatch(/\.proof-tag \{[^}]*border-left: 4px solid var\(--sg-teal\)/);
  });

  it("moves the gpu-fleet header drawing only under no-preference, and fades it on phones", () => {
    expect(code).toMatch(/@media \(max-width: 40rem\)[\s\S]*\.motif-wide[\s\S]*opacity: 0\.45/);
  });
});

describe("work.css: the cover animations follow the same open rule", () => {
  it("run on hover or keyboard focus, not on :focus-within", () => {
    const work = readFileSync(join(process.cwd(), "src/design/work.css"), "utf-8");
    expect(work).not.toContain("focus-within");
    expect(work).toContain(".work-card:has(:focus-visible) .fc-tok");
  });
});

describe("the two proof classes never share a name", () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), "utf-8");
  it("the Home row is .proof-row; case Proof lines are .proof with no p. specificity trick", () => {
    const shell = read("src/design/shell.css");
    expect(shell).toContain(".proof-row {");
    expect(shell).not.toMatch(/\.proof[\s{,:]/);
    expect(read("src/components/ProofRow.tsx")).toContain('className="proof-row"');
    expect(code).not.toMatch(/\bp\.proof/);
    expect(code).toMatch(/\n\.proof \{/);
    expect(read("src/components/case/case.css")).not.toMatch(/\.proof\b/);
  });
});
