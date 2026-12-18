import { describe, expect, it } from "vitest";
import { builtCss, page } from "./helpers";

// Step 17: the signature elements of the three rail case studies (header, rail marker, next-project
// footer) and the card-to-page transition. Order is Home's: gpu-fleet, Metaphor, satisfactory-dash.
const PAGES = [
  { slug: "gpu-fleet", mark: ["LEASE EXPIRED", "RETRIED, NOT LOST"], motif: "leases", marker: "ticket", footer: "rings" },
  { slug: "metaphor-refantazio", mark: ["play it", "by ear"], motif: "rings", marker: "ping", footer: "belts" },
  { slug: "satisfactory-dash", mark: ["60 / min"], motif: "belts", marker: "item", footer: undefined },
] as const;

const PROOF_KIND: Record<string, string> = { "gpu-fleet": "ticket", "satisfactory-dash": "tag", "metaphor-refantazio": "ping" };

describe.each(PAGES)("signatures: $slug", ({ slug, mark, motif, marker, footer }) => {
  const doc = page(`projects/${slug}.html`);

  it("opens with the coloured header: status, the title as the page's one h1, the lead, in the project's skin", () => {
    const head = doc.querySelector("article > header.phead")!;
    expect(head.getAttribute("data-skin")).toBe(slug);
    expect(head.getAttribute("data-vt")).toBe(slug);
    expect(head.querySelector(".phead-status .status")).not.toBeNull();
    expect(head.querySelectorAll("h1")).toHaveLength(1);
    expect(head.querySelector("h1 .sig-title")).not.toBeNull();
    expect(head.querySelector(".phead-lead")!.text.length).toBeGreaterThan(40);
    // Above the two-column layout.
    const html = doc.querySelector("article")!.innerHTML;
    expect(html.indexOf("phead")).toBeLessThan(html.indexOf("rail-layout"));
  });

  it("draws the project's teal drawing and one faded mark behind the header, both aria-hidden", () => {
    const head = doc.querySelector("header.phead")!;
    const svg = head.querySelector("svg.motif")!;
    expect(svg.classList.contains(`motif-${motif}`)).toBe(true);
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    // gpu-fleet's header fills the right half of the short header: the wide leases drawing (a wide viewBox).
    expect(svg.classList.contains("motif-wide")).toBe(slug === "gpu-fleet");
    const fmark = head.querySelector(".fmark")!;
    expect(fmark.getAttribute("aria-hidden")).toBe("true");
    // The words are generated content (data-t), so they are pure decoration: nothing to read, nothing to contrast-check.
    expect(fmark.querySelectorAll("[data-t]").map((e) => e.getAttribute("data-t"))).toEqual([...mark]);
    expect(fmark.text.trim()).toBe("");
    // A decoration is never named for the transition: a named element escapes the box's clip.
    expect(svg.getAttribute("style") ?? "").not.toContain("view-transition-name");
  });

  it("keeps a small title line in the rail, and no second h1", () => {
    const rail = doc.querySelector(".rail")!;
    expect(rail.querySelector("p.rail-title")).not.toBeNull();
    expect(rail.querySelector("h1")).toBeNull();
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
  });

  it("has a rail marker of its own kind, aria-hidden, that the script moves", () => {
    const mk = doc.querySelector(".rail nav .rail-mark")!;
    expect(mk.getAttribute("data-marker")).toBe(marker);
    expect(mk.getAttribute("aria-hidden")).toBe("true");
    expect(doc.querySelectorAll(".rail nav .rail-belt").length).toBe(marker === "item" ? 1 : 0);
  });

  it("draws no divider above the main headings (they were removed in fix round 3)", () => {
    const h2s = doc.querySelectorAll(".rail-main h2:not(.visually-hidden)");
    expect(h2s.length).toBeGreaterThanOrEqual(6);
    expect(doc.querySelectorAll(".sdiv")).toHaveLength(0);
    for (const h2 of h2s) expect(h2.previousElementSibling?.querySelector("svg") ?? null, h2.text).toBeNull();
  });

  it("gives every Proof line its project's own object: aria-hidden decoration, and the word Proof for a screen reader", () => {
    const proofs = doc.querySelectorAll("p.proof");
    expect(proofs.length).toBeGreaterThanOrEqual(5);
    for (const p of proofs) {
      expect(p.classList.contains(`proof-${PROOF_KIND[slug]}`)).toBe(true);
      expect(p.querySelector(".visually-hidden")!.text.trim()).toBe("Proof:");
      const deco = p.querySelectorAll(".proof-deco");
      expect(deco.length).toBeGreaterThan(0);
      for (const d of deco) expect(d.getAttribute("aria-hidden")).toBe("true");
      // The words of the proof are not inside an aria-hidden part.
      expect(p.querySelector(".proof-text")!.getAttribute("aria-hidden") ?? null).toBeNull();
    }
  });

  it(footer ? `shows the next project's ${footer} drawing, aria-hidden, in the footer card` : "shows no drawing in the footer (lanes has none)", () => {
    const next = doc.querySelector(".ending .next")!;
    const svg = next.querySelector("svg.motif");
    if (!footer) {
      expect(svg).toBeNull();
      expect(next.classList.contains("has-motif")).toBe(false);
      return;
    }
    expect(svg?.classList.contains(`motif-${footer}`)).toBe(true);
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(next.classList.contains("has-motif")).toBe(true);
  });
});

describe("signatures: the other case studies and the transition", () => {
  it("leave lanes and leonardonunez.dev as they were: no header, marker, divider or drawing", () => {
    for (const slug of ["lanes", "leonardonunez-dev"]) {
      const doc = page(`projects/${slug}.html`);
      expect(doc.querySelector(".phead"), slug).toBeNull();
      expect(doc.querySelector(".sdiv"), slug).toBeNull();
      expect(doc.querySelector("svg.motif"), slug).toBeNull();
      expect(doc.querySelector("header.cs-head"), slug).not.toBeNull();
    }
  });

  it("turns cross-document view transitions on, and off under reduced motion", () => {
    const css = builtCss().replace(/\s+/g, " ");
    expect(css).toMatch(/@view-transition\s*\{\s*navigation:\s*auto/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{\s*@view-transition\s*\{\s*navigation:\s*none/);
  });

  it("pairs each Home card with the case header, and its title with the page's title, by one name", () => {
    const css = builtCss();
    const home = page("index.html");
    for (const slug of ["gpu-fleet", "metaphor-refantazio", "satisfactory-dash"]) {
      expect(css).toContain(`[data-vt=${slug}]{view-transition-name:card-${slug}}`.replace(/\{/, "{").replace(/\s/g, ""));
      const card = home.querySelector(`#work .work-card[data-vt="${slug}"]`)!;
      const head = page(`projects/${slug}.html`).querySelector(`header.phead[data-vt="${slug}"]`)!;
      // Same title markup on both sides, so one image can carry it: same text, same line breaks.
      expect(card.querySelector(".sig-title")!.innerHTML).toBe(head.querySelector(".sig-title")!.innerHTML);
    }
  });
});
