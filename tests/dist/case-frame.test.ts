import { describe, it, expect } from "vitest";
import { page, metaContent, distFileExists, railStudies } from "./helpers";

// Every case study starts (name, one sentence, the facts) and ends (next project, how to reach me) the same way.
// The order is the one projects are listed in on Home, wrapping round.
// Home's order (`order` in each frontmatter): gpu-fleet, Metaphor, satisfactory-dash (maintainer's ruling, 2026-12-17), then the rest.
const SLUGS = ["gpu-fleet", "metaphor-refantazio", "satisfactory-dash", "lanes", "leonardonunez-dev", "umbrapen"];
// The pages on the rail frame (frontmatter `frame: rail`): the rail holds the name, a lead and the facts, not the head.
const RAIL = railStudies();

describe.each(SLUGS)("case-study frame: %s", (slug) => {
  const doc = page(`projects/${slug}.html`);

  it("has one h1 and it is the first heading", () => {
    const headings = doc.querySelectorAll("h1, h2, h3, h4");
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
    expect(headings[0].tagName).toBe("H1");
  });

  // The rail pages (concept D) have their own opening, tested in each page's own test (gpu-fleet, satisfactory-dash, metaphor). These three are about the head.
  const head = it.skipIf(RAIL.includes(slug));

  head("opens with the back link, the label, the name, the summary and then the facts", () => {
    const head = doc.querySelector("header.cs-head");
    expect(head).not.toBeNull();
    const kids = head!.childNodes.filter((n) => "tagName" in n).map((n) => (n as unknown as { tagName: string; classNames: string }).classNames || (n as unknown as { tagName: string }).tagName);
    expect(kids.join(" ")).toMatch(/cs-back\s+label\s+H1\s+cs-sum\s+cs-facts/);
    expect(head!.querySelector(".cs-back a")?.text.trim()).toBe("← All projects");
    expect(head!.querySelector(".cs-back a")?.getAttribute("href")).toBe("/");
    expect(head!.querySelector(".label")?.text.trim()).toBe("Case study");
  });

  head("puts the summary, equal to the meta description, before the facts", () => {
    const head = doc.querySelector("header.cs-head")!;
    const sum = head.querySelector(".cs-sum")!;
    expect(sum.text.trim()).toBe(metaContent(doc, 'meta[name="description"]'));
    expect(head.innerHTML.indexOf("cs-sum")).toBeLessThan(head.innerHTML.indexOf("cs-facts"));
  });

  head("has facts: a status, a date that is not in the future, at most five tools and a Repository link", () => {
    const facts = doc.querySelector(".cs-facts")!;
    const time = facts.querySelector("time");
    expect(time).not.toBeNull();
    const when = new Date(time!.getAttribute("datetime") ?? "");
    expect(Number.isNaN(when.getTime())).toBe(false);
    expect(when.getTime()).toBeLessThanOrEqual(Date.now());
    expect(facts.text).toMatch(/Last updated\s+\d{1,2} [A-Z][a-z]{2} \d{4}/);
    // A shipped project with no status label has no mark (StatusMark, docs/STYLE.md): leonardonunez.dev.
    expect(facts.querySelector(".status") !== null).toBe(slug !== "leonardonunez-dev");
    const tools = facts.querySelector(".cs-stack")!.text.split(" · ");
    expect(tools.length).toBeGreaterThanOrEqual(1);
    expect(tools.length).toBeLessThanOrEqual(5);
    expect(facts.querySelectorAll("a").map((a) => a.text.trim())).toContain("Repository");
  });

  it("ends with exactly one ending, after the body, with one filled Email me button", () => {
    const endings = doc.querySelectorAll(".ending");
    expect(endings).toHaveLength(1);
    const html = doc.querySelector("article")!.outerHTML;
    expect(html.indexOf('class="ending"')).toBeGreaterThan(html.indexOf("case-study-body"));
    const buttons = endings[0].querySelectorAll(".btn");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("href")).toMatch(/^mailto:/);
    expect(buttons[0].text.trim()).toBe("Email me");
    expect(endings[0].text).toContain("Questions about this project? Email is the fastest way to reach me.");
    const links = endings[0].querySelectorAll(".reach a").map((a) => a.text.trim());
    expect(links).toEqual(["Email me", "LinkedIn", "Résumé (PDF)"]);
  });

  it("names the next project, in the listed order, and that page is built", () => {
    const next = doc.querySelector(".ending .next")!;
    const want = SLUGS[(SLUGS.indexOf(slug) + 1) % SLUGS.length];
    expect(next.getAttribute("href")).toBe(`/projects/${want}`);
    expect(distFileExists(`projects/${want}.html`)).toBe(true);
    expect(next.querySelector(".label")?.text.trim()).toBe("Next project");
    expect(next.querySelector("strong")?.text.trim()).toMatch(/ →$/);
    const nextDoc = page(`projects/${want}.html`);
    expect(next.querySelector("span:last-child")?.text.trim()).toBe(metaContent(nextDoc, 'meta[name="description"]'));
  });
});

describe("case-study frame: the six pages", () => {
  it("visit all six by following Next project from gpu-fleet, and come back", () => {
    const seen: string[] = [];
    let slug = "gpu-fleet";
    do {
      seen.push(slug);
      slug = page(`projects/${slug}.html`).querySelector(".ending .next")!.getAttribute("href")!.replace("/projects/", "");
    } while (slug !== "gpu-fleet" && seen.length < 10);
    expect(seen).toEqual(SLUGS);
  });

  it("states each project's facts as its frontmatter says", () => {
    const text = (s: string) => page(`projects/${s}.html`).querySelector(".cs-facts")!.text;
    expect(text("lanes")).toContain("Retired");
    expect(text("lanes")).toContain("Node.js · GitHub Actions · Claude Code");
    // The rail pages keep their facts in the rail: the status words and the date as text, and the demo (only where the
    // project has one) as an icon link with a label.
    const facts = (s: string) => page(`projects/${s}.html`).querySelector(".rail-facts")!;
    expect(facts("gpu-fleet").text.replace(/\s+/g, " ")).toContain("Core shipped · extending");
    expect(facts("satisfactory-dash").text.replace(/\s+/g, " ")).toContain("Shipped · public demo");
    expect(facts("metaphor-refantazio").text.replace(/\s+/g, " ")).toContain("Released · v0.1.1");
    for (const s of RAIL) {
      const [words, day] = s === "umbrapen" ? ["26 Dec 2026", "2026-12-26"] : s === "metaphor-refantazio" ? ["25 Dec 2026", "2026-12-25"] : ["17 Dec 2026", "2026-12-17"];
      expect(facts(s).text.replace(/\s+/g, " "), s).toContain(`Last updated ${words}`);
      expect(facts(s).querySelector("time")!.getAttribute("datetime"), s).toBe(day);
      expect(facts(s).text).not.toContain("Open the demo");
    }
    const demo = (s: string) => page(`projects/${s}.html`).querySelectorAll('.rail .links a[aria-label="Open the demo"]');
    expect(demo("gpu-fleet")).toHaveLength(0);
    expect(demo("satisfactory-dash").map((a) => a.getAttribute("href"))).toEqual(["https://demo.satis-manager.com"]);
    expect(text("leonardonunez-dev")).toContain("Astro · TypeScript · Playwright · Vitest · Cloudflare Workers");
  });
});
