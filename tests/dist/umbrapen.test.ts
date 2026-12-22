import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { distFileExists, page } from "./helpers";

// The Umbrapen case study and its line on Home. Every number and claim is the approved text's; these keep the
// sentences that matter from drifting.
const FILE = "projects/umbrapen.html";
const COMMIT = "4ab4f926db1a2e22923634fb0788f12a9af5d610";
const BLOB = `https://github.com/Sour-Dev-Home/umbrapen/blob/${COMMIT}/`;

const doc = () => (distFileExists(FILE) ? page(FILE) : parse(""));
const flat = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const body = () => flat(doc().querySelector(".case-study-body")?.text);

describe("umbrapen case study", () => {
  it("is built, in the project's skin, in progress and not shipped", () => {
    expect(distFileExists(FILE)).toBe(true);
    expect(doc().querySelector("header.phead")?.getAttribute("data-skin")).toBe("umbrapen");
    expect(flat(doc().querySelector(".phead-status")?.text)).toBe("In progress · first iPad test");
    expect(flat(doc().querySelector(".rail-facts")?.text)).toContain("Last updated 22 Dec 2026");
    expect(flat(doc().querySelector("article")?.text)).not.toMatch(/shipped/i);
    expect(doc().querySelector('.rail .links a[aria-label="Open the demo"]')).toBeNull();
  });

  it("says the delay is not measured, and that it isn't for sale", () => {
    expect(body()).toContain("Not measured yet: the delay.");
    expect(body()).toContain("Umbrapen’s own delay hasn’t been measured yet.");
    expect(body()).toContain("I had a price, a sign-up page and a marketing plan. The limit that stopped me isn’t in my code.");
  });

  it("mentions no screen mirroring and offers no download", () => {
    expect(body()).not.toMatch(/mirror/i);
    expect(body()).toContain("There is nothing to download yet");
    expect(doc().querySelector(".case-study-body a[download]")).toBeNull();
  });

  it("leaves the proposal's own labels out", () => {
    const text = flat(doc().querySelector("main")?.text);
    expect(text).not.toContain("To decide");
    expect(text).not.toContain("The pen and its shadow");
    expect(text).not.toContain("The case page");
  });

  it("has the eight sections of its rail, in order", () => {
    const ids = ["start", "system", "problems", "measured", "broke", "limit", "checked", "tradeoffs"];
    expect(doc().querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"))).toEqual(ids);
    expect(doc().querySelectorAll(".rail nav a").map((a) => a.getAttribute("href"))).toEqual(ids.map((i) => `#${i}`));
  });

  it("ends each hard problem with a side-stroke Proof line, linked at one commit", () => {
    const proofs = doc().querySelectorAll("p.proof");
    expect(proofs).toHaveLength(3);
    for (const p of proofs) {
      expect(p.classList.contains("proof-side")).toBe(true);
      expect(flat(p.querySelector(".visually-hidden")?.text)).toBe("Proof:");
      for (const d of p.querySelectorAll(".proof-deco")) expect(d.getAttribute("aria-hidden")).toBe("true");
      for (const a of p.querySelectorAll("a")) expect(a.getAttribute("href")).toContain(BLOB);
    }
  });

  it("keeps every source in the one closed fold-out, pinned to that commit", () => {
    const all = doc().querySelectorAll("details");
    expect(all).toHaveLength(1);
    expect(all[0]?.getAttribute("open")).toBeUndefined();
    const hrefs = doc().querySelectorAll('.case-study-body a[href*="/umbrapen/blob/"]').map((a) => a.getAttribute("href")!);
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) expect(h.startsWith(BLOB), h).toBe(true);
  });

  it("draws the three figures with their first state in the HTML", () => {
    const d = doc();
    expect(d.querySelectorAll('figure[data-figure="delay"] svg path.ink').length).toBe(2);
    expect(d.querySelector('figure[data-figure="delay"] svg path.ink')?.getAttribute("d")?.length ?? 0).toBeGreaterThan(100);
    expect(d.querySelectorAll('figure[data-figure="pairing"] button[data-step]')).toHaveLength(5);
    expect(flat(d.querySelector('figure[data-figure="pairing"] [aria-live]')?.text)).toContain("The PC shows a code.");
    expect(d.querySelector('figure[data-figure="silence"] input[type="range"]')?.getAttribute("value")).toBe("60");
    expect(flat(d.querySelector('figure[data-figure="silence"] [aria-live]')?.text)).toContain("The pen is still touching.");
  });

  it("is a plain line under More projects, not a card", () => {
    const home = page("index.html");
    expect(home.querySelector('#work a[href="/projects/umbrapen"]')).toBeNull();
    const line = home.querySelector('#more a[href="/projects/umbrapen"]');
    expect(line?.text).toBe("Umbrapen");
    expect(flat(home.querySelector("#more")?.text)).toContain("Turns an iPad and Apple Pencil into a real Windows pen, with pressure. Encrypted, over home Wi-Fi.");
  });

  it("holds no local path", () => {
    const source = readFileSync(join(process.cwd(), "src/content/projects/umbrapen/index.mdx"), "utf-8");
    expect(source).not.toMatch(/[A-Z]:\\|\/Users\//);
  });
});
