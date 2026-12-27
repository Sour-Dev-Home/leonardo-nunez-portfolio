import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import sharp from "sharp";
import { builtFiles, distFileExists, hrefs, page, pageCss } from "./helpers";
import { RUNNABLE_SCRIPTS } from "./budget";

// The Underlid case study and its card on Home. Its code is private, so nothing may link to it, and the page must not
// claim what nobody has checked (the approved handoff's list).
const FILE = "projects/underlid.html";
const doc = () => (distFileExists(FILE) ? page(FILE) : parse(""));
const flat = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const card = () => page("index.html").querySelector('#work .work-card[data-skin="underlid"]')!;

describe("underlid: private code", () => {
  it("links to no repository but the site's own and the profile, anywhere on its page or its card", () => {
    const host = (href: string) => new URL(href, "https://example.com").hostname;
    const github = [...hrefs(doc()), ...card().querySelectorAll("a").map((a) => a.getAttribute("href")!)].filter((h) => /(^|\.)github\.com$/.test(host(h)));
    expect(github.length).toBeGreaterThan(0);
    expect(doc().querySelector("header.phead")).not.toBeNull();
    for (const href of github) expect(href).toMatch(/^https:\/\/github\.com\/Sour-Dev-Home(\/leonardo-nunez-portfolio.*)?$/);
    expect(doc().querySelectorAll(".rail-main a")).toHaveLength(0);
    expect(card().querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual(["/projects/underlid"]);
  });

  // Listed by what is public, so that this file needn't name the private one.
  it("links to no repository of mine but the public ones, in any built file", () => {
    // Each was public when read with `gh repo view` on 2026-12-26. A new one is added here only once it is public.
    const PUBLIC = [
      "gpu-fleet", "lanes", "leonardo-nunez-portfolio", "local-worker", "metaphor-accessibility",
      "satisfactory-dash", "satisfactory-dash-mod", "umbrapen",
    ];
    const found = new Set<string>();
    for (const file of builtFiles().filter((f) => /\.(html|css|js|xml|txt)$/.test(f)))
      for (const [, repo] of readFileSync(join(process.cwd(), "dist", file), "utf-8").matchAll(/github\.com\/Sour-Dev-Home\/([\w-]+(?:\.[\w-]+)*)/g))
        found.add(repo);
    expect(found.size).toBeGreaterThan(3);
    expect([...found].filter((repo) => !PUBLIC.includes(repo))).toEqual([]);
  });

  it("names its files and sources, unlinked, and says why", () => {
    expect([...doc().querySelectorAll("figure.code figcaption code")].map((c) => c.text)).toEqual([
      "app/engine/hermes.mjs", "app/scripts/bring-pack.mjs", "app/src/why.ts", "app/engine/play.mjs", "app/src/exam.ts",
    ]);
    const src = doc().querySelector("details.src")!;
    expect(src.querySelectorAll("li")).toHaveLength(5);
    expect(flat(src.text)).toContain("Named, not linked, while the repository is private.");
  });
});

describe("underlid: the page", () => {
  it("is in the project's skin, in progress on the iPad, with the eye as its header", () => {
    const head = doc().querySelector("header.phead")!;
    expect(head.getAttribute("data-skin")).toBe("underlid");
    expect(head.getAttribute("data-vt")).toBe("underlid");
    expect(flat(head.querySelector("h1")!.text)).toBe("Underlid");
    expect(flat(head.querySelector(".status")!.text)).toBe("In progress · iPad prototype");
    expect(head.querySelectorAll(".ul-ball > .ul-iris, .ul-ball > .ul-lid")).toHaveLength(2);
    const button = head.querySelector("button.ul-switch")!;
    expect(button.getAttribute("aria-label")).toBe("Lights off");
    expect(head.querySelectorAll(".ul-trace path")).toHaveLength(2);
    expect(flat(doc().querySelector(".rail-facts")!.text)).toContain("Last updated 26 Dec 2026");
  });

  it("has five problems, each with a Proof line under a ruler of 30 marks", () => {
    expect(doc().querySelectorAll("#problems .prob")).toHaveLength(5);
    const proofs = doc().querySelectorAll("p.proof");
    expect(proofs).toHaveLength(5);
    for (const p of proofs) expect(p.querySelectorAll(".proof-marks line")).toHaveLength(30);
  });

  it("claims nothing the handoff rules out", () => {
    const text = flat(doc().querySelector("main")?.text);
    for (const words of ["There are no testers yet.", "Nobody has taken it.", "Nobody with medical training has checked the app", "is in no store", "Android hasn’t been tried"])
      expect(text).toContain(words);
    expect(text).not.toMatch(/\b(the first|the only) (app|game)\b|daily (page|clip)/i);
    expect(text).toContain("This wave is made up; the app uses real recordings.");
  });

  it("shows three pictures of the app, described and without metadata", async () => {
    const pictures = doc().querySelectorAll(".ul-shots img");
    expect(pictures.map((i) => i.getAttribute("src"))).toEqual(["home", "learn", "result"].map((n) => `/images/underlid/${n}.webp`));
    for (const picture of pictures) {
      expect(picture.getAttribute("alt")!.length).toBeGreaterThan(40);
      const meta = await sharp(join(process.cwd(), "dist", picture.getAttribute("src")!)).metadata();
      expect([meta.width, meta.height].map(String)).toEqual([picture.getAttribute("width"), picture.getAttribute("height")]);
      expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    }
  });

  it("loads and preloads Familjen Grotesk on this page only, with its licence", () => {
    const file = "/fonts/familjen-grotesk-latin-700-normal.woff2";
    expect(distFileExists("fonts/LICENSE-familjen-grotesk.txt")).toBe(true);
    expect(pageCss(FILE)).toContain(file);
    expect(doc().querySelector(`link[rel="preload"][as="font"][href="${file}"]`)).not.toBeNull();
    for (const other of ["index.html", "projects/umbrapen.html", "projects/gpu-fleet.html"]) expect(pageCss(other), other).not.toContain("familjen");
  });
});

describe("underlid: the card", () => {
  it("sits directly before Umbrapen, with one eye, the status above the name and no JavaScript", () => {
    const names = page("index.html").querySelectorAll("#work .work-card h3").map((h) => flat(h.text));
    expect(names.indexOf("Underlid")).toBe(names.indexOf("Umbrapen") - 1);
    const html = card().innerHTML;
    expect(card().querySelectorAll(".ul-ball")).toHaveLength(1);
    expect(html.indexOf("work-card-status")).toBeLessThan(html.indexOf("sig-title"));
    expect(card().querySelector(".work-card-fact")!.text).toBe("Players are tested on nights that no lesson shows.");
    expect(page("index.html").querySelectorAll(RUNNABLE_SCRIPTS)).toHaveLength(0);
  });
});
