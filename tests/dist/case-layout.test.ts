import { describe, it, expect } from "vitest";
import { page, railStudies } from "./helpers";

describe("case-study layout: On this page", () => {
  it.each(["metaphor-refantazio"])("%s has one contents list that matches its h2 ids, in order", (slug) => {
    const doc = page(`projects/${slug}.html`);
    const navs = doc.querySelectorAll('nav[aria-label="On this page"]');
    expect(navs).toHaveLength(1);
    expect(navs[0].querySelector("summary")?.text.trim()).toBe("On this page");
    const ids = doc.querySelectorAll(".case-study-body h2").map((h) => h.getAttribute("id"));
    const links = navs[0].querySelectorAll("details.toc ol a").map((a) => a.getAttribute("href"));
    expect(ids.length).toBeGreaterThan(3);
    expect(links).toEqual(ids.map((id) => `#${id}`));
    // The wide-screen copy is the same list; CSS shows one of the two (a plain list has no summary to tab to).
    expect(navs[0].querySelectorAll(".toc-wide ol a").map((a) => a.getAttribute("href"))).toEqual(links);
    expect(navs[0].querySelectorAll(".toc-wide summary, .toc-wide details, .toc-wide [tabindex]")).toHaveLength(0);
    expect(navs[0].querySelector(".toc-wide .toc-title")?.getAttribute("aria-hidden")).toBe("true");
    // The list comes before the body, so a phone sees it as one line under the head.
    const html = doc.querySelector("article")!.outerHTML;
    expect(html.indexOf("On this page")).toBeLessThan(html.indexOf("case-study-body"));
  });

  it.each(["lanes", "leonardonunez-dev"])("%s has none", (slug) => {
    expect(page(`projects/${slug}.html`).querySelectorAll('nav[aria-label="On this page"]')).toHaveLength(0);
  });

  // The pages on the rail frame (frontmatter `frame: rail`, read from the content): the list is in the rail, a plain
  // nav (no closed summary), and the frame draws no second "On this page" of its own.
  it("the rail pages are gpu-fleet and satisfactory-dash so far", () => {
    expect(railStudies().sort()).toEqual(["gpu-fleet", "satisfactory-dash"]);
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
