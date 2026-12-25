import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import { distFileExists, page } from "./helpers";

// The Umbrapen case study and its card on Home. Every number and claim is the approved text's; these keep the
// sentences that matter from drifting.
const FILE = "projects/umbrapen.html";
const COMMIT = "6876db89f0d7170d741bb195410355c1e28347f7";
const BLOB = `https://github.com/Sour-Dev-Home/umbrapen/blob/${COMMIT}/`;

const doc = () => (distFileExists(FILE) ? page(FILE) : parse(""));
const flat = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const body = () => flat(doc().querySelector(".case-study-body")?.text);

describe("umbrapen case study", () => {
  it("is built, in the project's skin, in progress and not shipped", () => {
    expect(distFileExists(FILE)).toBe(true);
    expect(doc().querySelector("header.phead")?.getAttribute("data-skin")).toBe("umbrapen");
    expect(flat(doc().querySelector(".phead-status")?.text)).toBe("In progress · works in Krita");
    expect(flat(doc().querySelector(".rail-facts")?.text)).toContain("Last updated 24 Dec 2026");
    expect(flat(doc().querySelector("article")?.text)).not.toMatch(/shipped/i);
    expect(doc().querySelector('.rail .links a[aria-label="Open the demo"]')).toBeNull();
  });

  it("states the measured delay with its method and limits", () => {
    for (const words of [
      "about 50 ms",
      "Six strokes gave 40 to 56 ms",
      "120 pictures a second",
      "by eye",
      "4,693 pen samples",
      "12 ms at the median",
      "25 ms for 95%",
      "18.7 ms",
      "under 0.1 ms",
      "75 to 100 ms",
      "not a finished product’s number",
    ]) expect(body()).toContain(words);
    expect(body()).not.toMatch(/not (been )?measured|hasn’t been measured|Fingers are ignored/i);
  });

  it("says that the app is being built, not that the project stopped", () => {
    expect(body()).toContain("I had a price, a sign-up page and a marketing plan. The limit that stopped me isn’t in my code.");
    expect(body()).toContain("Then I changed my mind. I’ve paid it, and I’m building the app now.");
    expect(flat(doc().querySelector("article")?.text)).not.toMatch(/not selling|against selling|or building the native app/i);
  });

  it("counts its tests at one commit and names mutation testing with its score", () => {
    const checked = doc().querySelector("#checked")!;
    expect(checked.querySelectorAll(".big dd").map((d) => flat(d.text))).toEqual(["2,377", "1,307", "354", "19"]);
    expect(flat(checked.text)).toMatch(/Counted at commit (?!0{7})[0-9a-f]{7}\./);
    for (const words of ["Mutation testing with Stryker.NET", "2,144 small mistakes, called mutants", "They caught 1,931, a mutation score of 90%", "a second run gave 92%"])
      expect(flat(checked.text)).toContain(words);
    expect(checked.querySelector(".mutants [role=img]")?.getAttribute("aria-label")).toBe("Of 2,144 mutants, the tests caught 1,931 and missed 213.");
  });

  it("names a cost for each path not taken", () => {
    const paths = doc().querySelectorAll("#tradeoffs li");
    expect(paths.map((p) => flat(p.querySelector("h3")?.text))).toEqual([
      "Another drawing app", "The real app first", "The free way around Apple’s fee", "A server in the middle", "Every drawing program at once",
    ]);
    for (const p of paths) expect(flat(p.text)).toContain("The cost:");
  });

  it("mentions no screen mirroring and offers no download", () => {
    expect(body()).not.toMatch(/mirror/i);
    expect(body()).toContain("There is nothing to download yet");
    expect(doc().querySelector(".case-study-body a[download]")).toBeNull();
  });

  it("shows the overlay clip after the measured delay: never by itself, poster first, described, honest", () => {
    const measured = doc().querySelector("#measured")!;
    const video = measured.querySelector("video")!;
    expect(video, "a video in the measured section").not.toBeNull();
    for (const attr of ["controls", "playsinline", "muted"]) expect(video.hasAttribute(attr), attr).toBe(true);
    for (const attr of ["autoplay", "loop"]) expect(video.hasAttribute(attr), attr).toBe(false);
    expect(video.getAttribute("preload")).toBe("none");
    expect([video.getAttribute("width"), video.getAttribute("height")]).toEqual(["1920", "1080"]);
    expect(video.getAttribute("poster")).toBe("/demo/umbrapen-overlay-poster.webp");
    expect(video.querySelector("source")!.getAttribute("src")).toBe("/demo/umbrapen-overlay.mp4");
    for (const file of ["demo/umbrapen-overlay.mp4", "demo/umbrapen-overlay-poster.webp"]) expect(distFileExists(file), file).toBe(true);
    expect(statSync(join(process.cwd(), "dist/demo/umbrapen-overlay.mp4")).size).toBeLessThan(4_000_000);
    const caption = flat(video.parentNode!.querySelector("figcaption")?.text);
    for (const words of ["a quarter of the speed", "added the rings, partly by eye, and the blue colour", "stretched", "combined neighbouring pictures", "about 50 ms"])
      expect(caption).toContain(words);
    const description = flat(measured.querySelector(`#${video.getAttribute("aria-describedby")}`)?.text);
    for (const words of ["10-second clip with no sound", "Mid-stroke", "orange ring", "blue ring", "Krita"]) expect(description).toContain(words);
    expect(measured.innerHTML.indexOf("about 50 ms")).toBeLessThan(measured.innerHTML.indexOf("<video"));
  });

  it("names the encryption, links a test for each claim and says what it doesn't cover", () => {
    const system = doc().querySelector("#system")!;
    const text = flat(system.text);
    for (const words of ["Noise_NNpsk0_25519_ChaChaPoly_SHA256", "X25519", "ChaCha20-Poly1305", "loads over plain http", "No outside expert"])
      expect(text).toContain(words);
    const claims = system.querySelectorAll(".crypto dd");
    expect(claims).toHaveLength(5);
    for (const claim of claims) expect(claim.querySelector("a")?.getAttribute("href")).toContain(BLOB);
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

  it("is a full card under Selected work, not a plain line", () => {
    const home = page("index.html");
    expect(home.querySelector('#more a[href="/projects/umbrapen"]')).toBeNull();
    const link = home.querySelector('#work a[href="/projects/umbrapen"]');
    expect(link?.text.trim()).toBe("Umbrapen");
    expect(flat(home.querySelector('#work [data-skin="umbrapen"]')?.text)).toContain("Turns an iPad and Apple Pencil into a real Windows pen, with pressure. Encrypted, over home Wi-Fi.");
  });

  it("holds no local path", () => {
    const source = readFileSync(join(process.cwd(), "src/content/projects/umbrapen/index.mdx"), "utf-8");
    expect(source).not.toMatch(/[A-Z]:\\|\/Users\//);
  });
});
