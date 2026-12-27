import { describe, it, expect } from "vitest";
import { page, railStudies } from "./helpers";

describe("case-study layout: On this page", () => {
  it.each(["lanes", "leonardonunez-dev"])("%s has none", (slug) => {
    expect(page(`projects/${slug}.html`).querySelectorAll('nav[aria-label="On this page"]')).toHaveLength(0);
  });

  // The pages on the rail frame (frontmatter `frame: rail`, read from the content): the list is in the rail, a plain
  // nav (no closed summary), and the frame draws no second "On this page" of its own.
  it("the pages on the rail frame, read from the content, are the pages built with the rail, and no others", () => {
    const rail = railStudies();
    expect(rail.length).toBeGreaterThan(0);
    for (const slug of ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio", "umbrapen", "underlid", "lanes", "leonardonunez-dev"]) {
      expect(page(`projects/${slug}.html`).querySelector(".rail-layout") !== null, slug).toBe(rail.includes(slug));
    }
  });

  it.each(railStudies())("%s has its list in the rail, one copy, linking its sections in order", (slug) => {
    const doc = page(`projects/${slug}.html`);
    const navs = doc.querySelectorAll('nav[aria-label="On this page"]');
    expect(navs).toHaveLength(1);
    expect(navs[0].closest(".rail")).not.toBeNull();
    expect(doc.querySelectorAll(".toc, .toc-wide")).toHaveLength(0);
    const ids = doc.querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"));
    expect(navs[0].querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual(ids.map((id) => `#${id}`));
  });
});

describe("case-study layout: the kit shows every part", () => {
  const kit = page("kit.html");

  it("shows each hung form, and every hung part is directly followed by a paragraph", () => {
    const hangs = kit.querySelectorAll(".hang");
    expect(hangs.map((h) => ["quote", "num", "cost", "note", "turn"].find((k) => h.classList.contains(`hang-${k}`))).sort()).toEqual(
      ["cost", "note", "num", "quote", "turn"],
    );
    for (const hang of hangs) expect(hang.nextElementSibling?.tagName, hang.outerHTML.slice(0, 60)).toBe("P");
  });

  it("makes sense when a screen reader reads a hung quote first: a blockquote inside the aside", () => {
    const quote = kit.querySelector("aside.hang-quote.pq")!;
    expect(quote.querySelector("blockquote")).not.toBeNull();
    expect(quote.classList.contains("pq-a")).toBe(true);
  });

  it("shows the Sources line with its label, and the contents list", () => {
    expect(kit.querySelector("p.sources .label")?.text.trim()).toBe("Sources");
    expect(kit.querySelector('nav[aria-label="On this page"] details.toc')).not.toBeNull();
  });
});
