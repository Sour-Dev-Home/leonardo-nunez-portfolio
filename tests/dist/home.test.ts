import { statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, it, expect } from "vitest";
import { SITE, page, metaContent, hrefs, distFileExists } from "./helpers";
import { RUNNABLE_SCRIPTS } from "./budget";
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

  it("runs work, how I work, more projects, contact, in that order", () => {
    const ids = doc.querySelectorAll("section[id]").map((s) => s.id);
    expect(ids).toEqual(["top", "work", "how", "more", "contact"]);
  });

  it("tells one real change in five numbered steps, then who does what, in under a minute", () => {
    const how = doc.querySelector("#how")!;
    expect(how.querySelector("h2")?.text).toBe("How I work");
    expect(how.querySelectorAll(".how-steps > li h3").map((h) => h.text)).toEqual([
      "The question", "The decision", "What it found", "The fix", "The second look",
    ]);
    expect(how.querySelectorAll(".how-n").map((n) => n.text)).toEqual(["1", "2", "3", "4", "5"]);
    expect(how.querySelectorAll(".how-split dt").map((t) => t.text)).toEqual(["What’s mine", "What the agents do"]);
    // The states of the one figure are words, not only colours.
    expect(how.querySelectorAll(".how-test li").map((l) => l.text.trim())).toEqual(["Failed before the fix", "Passed after it"]);
    // About 230 words a minute.
    expect(how.text.split(/\s+/).length).toBeLessThan(230);
  });

  it("doesn't fade 'How I work' in", () => {
    expect(doc.querySelector("#how")!.classList.contains("reveal")).toBe(false);
    expect(doc.querySelectorAll("#how .reveal")).toHaveLength(0);
  });

  // Fails on purpose until the change it tells is merged: see HOW_PULL_REQUEST in src/data/how-i-work.ts.
  it("links 'How I work' to a real pull request, not to the placeholder", () => {
    const links = doc.querySelectorAll("#how a").map((a) => a.getAttribute("href"));
    expect(links).toHaveLength(1);
    expect(links[0]).toMatch(/^https:\/\/github\.com\/Sour-Dev-Home\/umbrapen\/pull\/\d+$/);
  });

  it("has no numbers row: the proof row is gone from Home", () => {
    expect(doc.querySelectorAll(".proof, .proof-row, .proof-n")).toHaveLength(0);
    expect(doc.text).not.toContain("pull requests merged in my own merge-gate project");
  });

  it("lists every project in order", () => {
    const cards = doc.querySelectorAll("#work .work-card h3").map((h) => h.text.replace(/\s+/g, " ").trim());
    // The maintainer's order (2026-12-17): gpu-fleet, Metaphor, satisfactory-dash. Umbrapen joined below them once
    // its delay was measured (2026-12-22), and Underlid was placed directly before it (2026-12-26).
    expect(cards).toEqual(["gpu-fleet", "Metaphor: ReFantazio accessibility mod", "satisfactory-dash", "Underlid", "Umbrapen"]);
    const more = doc.querySelectorAll("#more .more h3").map((h) => h.text.trim());
    expect(more).toEqual(["lanes", "leonardonunez.dev", "local-worker", "Bristle Brush"]);
  });

  it("heads the work 'Selected work' and 'More projects', with the count line", () => {
    expect(doc.querySelector("#work h2")?.text).toBe("Selected work");
    expect(doc.querySelector("#work .meta")?.text).toBe("5 of 9 projects. Each opens a case study.");
    expect(doc.querySelector("#more h2")?.text).toBe("More projects");
  });

  it("shows title, status and one line on every card, and keeps tools, one fact and the links in the part that opens", () => {
    const cards = doc.querySelectorAll("#work .work-card");
    expect(cards).toHaveLength(5);
    const facts = [
      "The first real batch: 89 of 89 jobs done in 12 minutes, on two GPUs.",
      "v0.2.0 released on 29 December 2026; free and GPL-3.0.",
      "In production on AWS; sign-up open since November 2026.",
      "Players are tested on nights that no lesson shows.",
      "About 50 ms from Pencil to line in Krita, measured through the test page on 22 December 2026, before the app.",
    ];
    cards.forEach((card, i) => {
      const name = card.querySelector("h3")!.text.replace(/\s+/g, " ").trim();
      expect(card.querySelector(".work-card-status .status")).not.toBeNull();
      expect(card.querySelector(".work-card-summary")!.text.trim().length).toBeGreaterThan(40);
      const more = card.querySelector(".work-card-more")!;
      expect(more.querySelectorAll(".stack-list li").length).toBeGreaterThan(0);
      expect(more.querySelectorAll(".stack-list li").length).toBeLessThanOrEqual(5);
      expect(more.querySelector(".work-card-fact")!.text).toBe(facts[i]);
      // The title is the card's one link to its case study (stretched over it); "Read the case study" is words only.
      expect(card.querySelectorAll("a").filter((a) => a.getAttribute("href")!.startsWith("/projects/"))).toHaveLength(1);
      expect(more.querySelector(".work-card-cta")?.getAttribute("aria-hidden")).toBe("true");
      // Underlid's code is private: its card links to nothing but its page.
      expect(card.querySelector(".project-links a:last-child")?.text.trim()).toBe(name === "Underlid" ? undefined : `Repository: ${name}`);
      for (const hidden of card.querySelectorAll(".project-links .visually-hidden")) expect(hidden.text).toBe(`: ${name}`);
      // No anchor inside an anchor, and the other links are not inside the title link.
      expect(card.querySelectorAll("a a")).toHaveLength(0);
      expect(card.querySelectorAll("h3 a")).toHaveLength(1);
      expect(card.querySelector("h3 a")!.getAttribute("href")).toBe(card.getAttribute("data-vt") ? `/projects/${card.getAttribute("data-vt")}` : "");
    });
    expect(doc.querySelectorAll("a").filter((a) => a.text.trim() === "Repo")).toHaveLength(0);
    expect(doc.querySelectorAll(".badge")).toHaveLength(0);
  });

  it("has no thumbnail slots: gpu-fleet's animated cover is the only picture left on a card", () => {
    expect(doc.querySelectorAll("#work .work-card-media")).toHaveLength(1);
    expect(doc.querySelectorAll("#work .work-card img")).toHaveLength(0);
    expect(doc.querySelector('#work .work-card[data-vt="gpu-fleet"] .work-card-media-anim svg.fc')).not.toBeNull();
  });

  it("gives each card its project's skin, corner drawing (belts, rings, none for gpu-fleet) and view-transition group", () => {
    const by = (slug: string) => doc.querySelector(`#work .work-card[data-skin="${slug}"]`)!;
    expect(by("gpu-fleet").querySelector("svg.motif")).toBeNull();
    expect(by("satisfactory-dash").querySelector("svg.motif-belts")?.getAttribute("aria-hidden")).toBe("true");
    expect(by("metaphor-refantazio").querySelector("svg.motif-rings")?.getAttribute("aria-hidden")).toBe("true");
    expect(by("umbrapen").querySelector("svg.motif-umbra")?.getAttribute("aria-hidden")).toBe("true");
    for (const svg of doc.querySelectorAll("#work svg.motif")) expect(svg.getAttribute("focusable")).toBe("false");
    for (const slug of ["gpu-fleet", "satisfactory-dash", "metaphor-refantazio", "umbrapen"]) expect(by(slug).getAttribute("data-vt")).toBe(slug);
  });

  it("breaks Metaphor's card title after the colon, with ReFantazio on the splat", () => {
    const title = doc.querySelector('#work .work-card[data-skin="metaphor-refantazio"] h3 .sig-title')!;
    expect(title.querySelectorAll("br")).toHaveLength(1);
    expect(title.querySelector(".hl")?.text).toBe("ReFantazio");
  });

  it("shows each card's state in words, in the new order", () => {
    const states = doc.querySelectorAll("#work .work-card .status").map((s) => [s.text, s.classList.contains("is-building")]);
    expect(states).toEqual([
      ["Core shipped · extending", true],
      ["Released · v0.2.0", true],
      ["Shipped · public demo", false],
      ["In progress · iPad prototype", true],
      ["In progress · with an iPad app", true],
    ]);
    expect(doc.querySelector("#more .status")?.text).toBe("Retired");
    expect(doc.querySelectorAll("#more .status")).toHaveLength(1);
  });

  it("opens only satisfactory-dash's demo from a card", () => {
    const demos = doc.querySelectorAll("#work .work-card a").filter((a) => a.text.trim().startsWith("Open the demo"));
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
      "/projects/metaphor-refantazio",
      "/projects/satisfactory-dash",
      "/projects/underlid",
      "/projects/umbrapen",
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

describe("home page: the hero", () => {
  const doc = page("index.html");
  const hero = doc.querySelector("section#top")!;

  it("has one filled button, and it opens an email", () => {
    const buttons = hero.querySelectorAll(".btn");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("href")).toMatch(/^mailto:/);
    expect(buttons[0].text.trim()).toBe("Email me");
  });

  it("leads with the headline as the h1, light with the second half heavy, and one line under it", () => {
    const h1 = hero.querySelector("h1")!;
    expect(h1.text.replace(/\s+/g, " ").trim()).toBe("Software in production, with every decision written down.");
    expect(h1.querySelector("b")?.text).toBe("with every decision written down.");
    expect(hero.querySelector(".hero-more")?.text).toBe(
      "I design the system, AI coding agents help build it, and nothing merges until the tests pass.",
    );
    expect(hero.querySelector(".label")?.text).toBe("Leonardo Nunez · Full-stack, backend, platform and AI tooling");
    expect(doc.querySelectorAll("h1")).toHaveLength(1);
  });

  it("states the mod's reach as released: a screen reader, from a new game to the royal capital", () => {
    const text = doc.text;
    expect(text).toContain("Speaks Metaphor: ReFantazio through a screen reader, from a new game to the royal capital. Made for blind players.");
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
