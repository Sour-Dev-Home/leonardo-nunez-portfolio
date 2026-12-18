import { statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { SITE, page, metaContent, hrefs, distFileExists } from "./helpers";
import { RUNNABLE_SCRIPTS } from "./budget";
import records from "../../src/data/records.json";
import { CONTACT, REACH, ROLES } from "../../src/lib/contact";

describe("home page", () => {
  const doc = page("index.html");

  it("has the site title and absolute link-preview tags", () => {
    expect(doc.querySelector("title")?.text).toBe(
      "Leonardo Nunez | Full-stack, backend and platform developer",
    );
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`${SITE}/`);
    expect(metaContent(doc, 'meta[property="og:url"]')).toBe(`${SITE}/`);
    expect(metaContent(doc, 'meta[property="og:image"]')).toBe(`${SITE}/og/default.png`);
    expect(metaContent(doc, 'meta[name="description"]')).toMatch(/AI coding agents/);
  });

  it("runs work, more projects, contact, in that order", () => {
    const ids = doc.querySelectorAll("section[id]").map((s) => s.id);
    expect(ids).toEqual(["top", "work", "more", "contact"]);
  });

  it("gives the same merge count in the proof row and on the lanes line", () => {
    const proof = doc.querySelectorAll(".proof-n").at(-1)!.text;
    expect(doc.querySelector("#more")!.text).toContain(`${proof} PRs merged`);
  });

  it("lists every project in order", () => {
    const cards = doc.querySelectorAll("#work .work-card h3").map((h) => h.text.trim());
    expect(cards).toEqual(["gpu-fleet", "satisfactory-dash", "Metaphor: ReFantazio accessibility mod"]);
    const more = doc.querySelectorAll("#more .more h3").map((h) => h.text.trim());
    expect(more).toEqual(["lanes", "leonardonunez.dev", "local-worker"]);
  });

  it("heads the work 'Selected work' and 'More projects', with the count line", () => {
    expect(doc.querySelector("#work h2")?.text).toBe("Selected work");
    expect(doc.querySelector("#work .meta")?.text).toBe("3 of 6 projects. Each opens a case study.");
    expect(doc.querySelector("#more h2")?.text).toBe("More projects");
  });

  it("puts 'Read the case study' straight after the stack on every card, and drops 'Repo' and the badge", () => {
    const cards = doc.querySelectorAll("#work .work-card");
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      const after = card.querySelector(".work-card-summary")!.nextElementSibling!;
      const next = after.classList.contains("stack-list") ? after.nextElementSibling! : after;
      const read = next.querySelector("a.read");
      const name = card.querySelector("h3")!.text.trim();
      // The project's name is there for a screen reader's list of links; sighted readers have the card's heading.
      expect(read?.text.trim()).toBe(`Read the case study: ${name} →`);
      expect(card.querySelectorAll(".project-links a").at(-1)?.text.trim()).toBe(`Repository: ${name}`);
      for (const hidden of card.querySelectorAll(".project-links .visually-hidden")) expect(hidden.text).toBe(`: ${name}`);
      expect(read?.getAttribute("href")).toBe(card.querySelector("h3 a")!.getAttribute("href"));
      expect(card.querySelectorAll(".stack-list li").length).toBeLessThanOrEqual(5);
    }
    expect(doc.querySelectorAll("a").filter((a) => a.text.trim() === "Repo")).toHaveLength(0);
    expect(doc.querySelectorAll(".badge")).toHaveLength(0);
  });

  it("shows each card's state in words", () => {
    const states = doc.querySelectorAll("#work .work-card .status").map((s) => [s.text, s.classList.contains("is-building")]);
    expect(states).toEqual([
      ["Core shipped · extending", true],
      ["Shipped · public demo", false],
      ["Released · v0.1.0", true],
    ]);
    expect(doc.querySelector("#more .status")?.text).toBe("Retired");
    expect(doc.querySelectorAll("#more .status")).toHaveLength(1);
  });

  it("opens only satisfactory-dash's demo from a card", () => {
    const demos = doc.querySelectorAll("#work .work-card a").filter((a) => a.text.trim() === "Open the demo");
    expect(demos.map((a) => a.getAttribute("href"))).toEqual(["https://demo.satis-manager.com"]);
  });

  it("has one filled button in Contact, with the address as text", () => {
    const contact = doc.querySelector("#contact")!;
    expect(contact.querySelectorAll(".btn")).toHaveLength(1);
    expect(contact.querySelector("h2")?.text).toBe("Contact");
    expect(contact.text).not.toContain("Say hello");
    expect(contact.text).toContain(CONTACT.email);
    expect(contact.querySelector(".contact-say")?.text).toBe(`${ROLES} ${REACH}`);
    expect(contact.querySelectorAll(".actions a").map((a) => a.text.trim())).toEqual([
      "Email me",
      "Résumé (PDF)",
      "LinkedIn",
      "GitHub",
    ]);
    // The address is also shown outside any link, so it can be selected and copied.
    const outsideLinks = contact.querySelectorAll("*").filter((el) => el.tagName !== "A" && el.childNodes.some((n) => n.nodeType === 3 && n.text.includes(CONTACT.email)));
    expect(outsideLinks.length).toBeGreaterThan(0);
  });

  it("keeps every external link the old site had, except lanes' repository (its case study has it)", () => {
    const links = hrefs(doc);
    for (const href of [
      "https://github.com/Sour-Dev-Home/satisfactory-dash",
      "https://demo.satis-manager.com",
      "https://github.com/Sour-Dev-Home/local-worker",
      "mailto:leonunez9821@gmail.com",
      "https://github.com/Sour-Dev-Home",
      "https://www.linkedin.com/in/leonardo-nunez-708634248",
      "https://github.com/Sour-Dev-Home/leonardo-nunez-portfolio",
      "/resume/leonardo-nunez-resume.pdf",
    ]) {
      expect(links).toContain(href);
    }
  });

  it("links the résumé in the same tab", () => {
    const link = doc.querySelectorAll("a").find((a) => a.getAttribute("href") === "/resume/leonardo-nunez-resume.pdf");
    expect(link?.text.trim()).toBe("Résumé (PDF)");
    expect(link?.getAttribute("target")).toBeUndefined();
  });

  it("links only to case studies that exist", () => {
    // The proof row also links lanes, ahead of the list; the list is the cards, then More projects. Each card
    // links its case study twice (title and "Read"), so compare the de-duplicated list.
    const inList = [...hrefs(doc.querySelector("#work")!), ...hrefs(doc.querySelector("#more")!)];
    const caseLinks = [...new Set(inList.filter((h) => h.startsWith("/projects/")))];
    expect(caseLinks).toEqual([
      "/projects/gpu-fleet",
      "/projects/satisfactory-dash",
      "/projects/metaphor-refantazio",
      "/projects/lanes",
      "/projects/leonardonunez-dev",
    ]);
    for (const h of hrefs(doc).filter((h) => h.startsWith("/projects/"))) {
      expect(distFileExists(`${h.slice(1)}.html`), h).toBe(true);
    }
  });

  it("keeps the section anchors the header links to", () => {
    for (const id of ["top", "work", "contact"]) {
      expect(doc.querySelector(`#${id}`)).not.toBeNull();
    }
  });

  it("shows a small, described portrait in the hero, with no metadata in the file", async () => {
    const img = doc.querySelector(".hero img.hero-portrait");
    expect(img?.getAttribute("alt")).toMatch(/Leonardo Nunez/);
    expect(img?.getAttribute("width")).toBe("720");
    expect(img?.getAttribute("height")).toBe("900");
    const src = img!.getAttribute("src")!;
    expect(src).toMatch(/\.webp$/);
    const file = join(process.cwd(), "dist", src);
    expect(statSync(file).size).toBeLessThan(150_000);
    // Phone photos carry GPS and camera details in EXIF/XMP; none of it may ship.
    const meta = await sharp(file).metadata();
    expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
  });

  it("ships no JavaScript", () => {
    expect(doc.querySelectorAll(RUNNABLE_SCRIPTS)).toHaveLength(0);
  });
});

describe("home page: hero and proof row", () => {
  const doc = page("index.html");
  const hero = doc.querySelector("section#top")!;

  it("has one filled button, and it opens an email", () => {
    const buttons = hero.querySelectorAll(".btn");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("href")).toMatch(/^mailto:/);
    expect(buttons[0].text.trim()).toBe("Email me");
  });

  it("says what the owner does, in the largest sentence", () => {
    const lede = hero.querySelector(".hero-lede")!;
    expect(lede.text).toContain("AI coding agents");
    expect(lede.text).toContain("run it in production");
    expect(hero.querySelector(".label")?.text).toBe("Full-stack, backend, platform and AI tooling");
    expect(hero.querySelector("h1")?.text).toBe("Leonardo Nunez");
  });

  it("describes the mod as it is today, not as playable blind as a whole", () => {
    const more = hero.querySelector(".hero-more")!.text;
    expect(more).toContain("required checks");
    expect(more).toContain("from a new game through the first boss");
    expect(more).not.toMatch(/playable blind/);
  });

  it("states the mod's reach as released: a screen reader, from a new game through the first boss", () => {
    const text = doc.text;
    expect(text).toContain("Lets blind players play Metaphor: ReFantazio with a screen reader, from a new game through the first boss.");
    expect(text).not.toContain("playable blind");
  });

  it("offers the résumé and a jump to the work", () => {
    const links = hero.querySelectorAll(".actions a").map((a) => [a.text.trim(), a.getAttribute("href")]);
    expect(links).toContainEqual(["Résumé (PDF)", "/resume/leonardo-nunez-resume.pdf"]);
    expect(links).toContainEqual(["See the work ↓", "#work"]);
  });

  it("no longer says 'Full-stack developer' or 'Get in touch'", () => {
    expect(doc.text.match(/Full-stack developer/g) ?? []).toHaveLength(0);
    expect(doc.text).not.toContain("Get in touch");
  });

  it("puts the proof row straight after the hero, three facts that link to where each can be checked", () => {
    const proof = hero.nextElementSibling?.querySelector("ul.proof") ?? hero.nextElementSibling;
    expect(proof?.classList.contains("proof")).toBe(true);
    // It fades in with the hero, not before it.
    expect(proof!.parentNode!.classList.contains("reveal")).toBe(true);
    const items = proof!.querySelectorAll("li");
    expect(items).toHaveLength(3);
    // The demo runs on sample data and never mentions AWS, so "In production on AWS" goes to the case study.
    expect(items.map((li) => li.querySelectorAll("a").map((a) => [a.text, a.getAttribute("href")]))).toEqual([
      [
        ["In production on AWS", "/projects/satisfactory-dash"],
        ["public demo", "https://demo.satis-manager.com"],
      ],
      [["written decisions", "/decisions"]],
      [["pull requests merged", "/projects/lanes"]],
    ]);
    expect(items.map((li) => li.querySelector(".proof-n")!.text)).toEqual(["Live", String(records.total), "368"]);
    expect(items[1].text).toContain("counted 16 Dec 2026");
    expect(items[2].text).toContain("pull requests merged in my own merge-gate project");
  });
});

describe("404 page", () => {
  const doc = page("404.html");

  it("says the page wasn't found and links home", () => {
    expect(doc.querySelector("h1")?.text).toBe("Page not found");
    expect(hrefs(doc)).toContain("/");
  });

  it("links to three case studies that exist", () => {
    const targets = hrefs(doc).filter((h) => h.startsWith("/projects/"));
    expect(targets).toHaveLength(3);
    for (const target of targets) expect(distFileExists(`${target.slice(1)}.html`), target).toBe(true);
  });

  it("is built where Cloudflare Pages looks for it", () => {
    expect(distFileExists("404.html")).toBe(true);
  });
});

describe("home page: the gpu-fleet cover", () => {
  // The case study says the words station is built (pass 2, 15 December 2026); the cover must not say otherwise.
  it("draws no station as unbuilt", () => {
    const stations = page("index.html").querySelectorAll(".fc .fc-st");
    expect(stations).toHaveLength(6);
    expect(stations.filter((s) => s.classList.contains("fc-none"))).toHaveLength(0);
  });
});
