import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "node-html-parser";
import sharp from "sharp";
import { distFileExists, page } from "./helpers";

// The Umbrapen case study and its card on Home. Every number and claim is the approved text's; these keep the
// sentences that matter from drifting.
const FILE = "projects/umbrapen.html";
const COMMIT = "6876db89f0d7170d741bb195410355c1e28347f7";
const BLOB = `https://github.com/Sour-Dev-Home/umbrapen/blob/${COMMIT}/`;
// What came with the iPad app is newer than that commit.
const APP = "https://github.com/Sour-Dev-Home/umbrapen/blob/56483e58fdae5134ee865239d4bead89007da803/";
const PENCIL_TEST = `${APP}agent/tests/App.Tests/WindowModelTests.Parts.cs#L216`;
const PLAN = "https://github.com/Sour-Dev-Home/umbrapen/blob/8aaea29f6421e200114cc9f1b2d0c11d2f2aa633/docs/find-the-pc-again.md";

// The website came later still: its tests and files are read from the commit that has them, whichever it is.
const SITE_FILES = [
  "site/tests/check.test.ts#L98", "site/tests/check.test.ts#L127", "site/tests/release.test.ts#L26", "site/tests/workflow.test.ts#L41",
  "docs/adr/0021-the-website-is-built-with-astro.md", "site/_headers", "docs/website.md",
  "docs/website.md#set-up-once",
];
const SITE_LINK = /^https:\/\/github\.com\/Sour-Dev-Home\/umbrapen\/blob\/([^/]+)\/(.+)$/;

const doc = () => (distFileExists(FILE) ? page(FILE) : parse(""));
const flat = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
const body = () => flat(doc().querySelector(".case-study-body")?.text);

describe("umbrapen case study", () => {
  it("is built, in the project's skin, in progress and not shipped", () => {
    expect(distFileExists(FILE)).toBe(true);
    expect(doc().querySelector("header.phead")?.getAttribute("data-skin")).toBe("umbrapen");
    expect(flat(doc().querySelector(".phead-status")?.text)).toBe("In progress · with an iPad app");
    expect(flat(doc().querySelector(".rail-facts")?.text)).toContain("Last updated 26 Dec 2026");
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

  it("says that the app is built, not that the project stopped", () => {
    expect(body()).toContain("I had a price, a sign-up page and a marketing plan. The limit that stopped me isn’t in my code.");
    expect(body()).toContain("So I paid the fee and built one.");
    expect(body()).toContain("but I haven’t measured whether it does.");
    expect(flat(doc().querySelector("article")?.text)).not.toMatch(/not selling|against selling|or building the native app/i);
  });

  it("counts its tests at one commit and names mutation testing with its score", () => {
    const checked = doc().querySelector("#checked")!;
    expect(checked.querySelectorAll(".big dd").map((d) => flat(d.text))).toEqual(["2,967", "1,413", "408", "20"]);
    expect(flat(checked.text)).toContain("Counted at commit b1df0b9. In a normal run, 21 of the Windows program’s tests are skipped, and so are 43 for the page.");
    for (const words of ["Mutation testing with Stryker.NET", "2,144 small mistakes, called mutants", "They caught 1,931, a mutation score of 90%", "a second run gave 92%"])
      expect(flat(checked.text)).toContain(words);
    expect(checked.querySelector(".mutants [role=img]")?.getAttribute("aria-label")).toBe("Of 2,144 mutants, the tests caught 1,931 and missed 213.");
  });

  it("names a cost for each path not taken", () => {
    const paths = doc().querySelectorAll("#tradeoffs li");
    expect(paths.map((p) => flat(p.querySelector("h3")?.text))).toEqual([
      "Another drawing app", "The real app first", "A server in the middle",
    ]);
    for (const p of paths) expect(flat(p.text)).toContain("The cost:");
  });

  it("mentions no screen mirroring and offers no download", () => {
    expect(body()).not.toMatch(/mirror/i);
    expect(body()).toContain("There is still nothing to download.");
    expect(doc().querySelector(".case-study-body a[download]")).toBeNull();
  });

  it("shows three pictures of the app, described, and says where they come from", async () => {
    const figure = doc().querySelector("#start .app-shots")!.parentNode!;
    const pictures = figure.querySelectorAll("img");
    expect(pictures.map((i) => i.getAttribute("src"))).toEqual(["connect", "draw", "set-the-pen"].map((n) => `/images/umbrapen/app-${n}.webp`));
    for (const picture of pictures) {
      expect(picture.getAttribute("alt")!.length).toBeGreaterThan(40);
      const meta = await sharp(join(process.cwd(), "dist", picture.getAttribute("src")!)).metadata();
      expect([meta.width, meta.height].map(String)).toEqual([picture.getAttribute("width"), picture.getAttribute("height")]);
      expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    }
    expect(flat(figure.querySelector("figcaption")?.text)).toBe("Made by the app’s own tests on a simulated iPad, with made-up lines.");
  });

  it("tells the two new stories of what broke first, then the four old ones", () => {
    expect(doc().querySelectorAll("#broke h3").map((h) => flat(h.text))).toEqual([
      "Asking for the PC by name", "Seven handles at a time",
      "Pausing locked the iPad out", "A locked PC didn’t stop the pen", "Safari held back what the page needed", "A tool wasn’t whose I thought",
    ]);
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

  it("names the encryption, keeps a test for each claim in the sources and says what it doesn't cover", () => {
    const system = doc().querySelector("#system")!;
    const text = flat(system.text);
    for (const words of ["Noise_NNpsk0_25519_ChaChaPoly_SHA256", "Apple’s CryptoKit", "loads over plain http", "No outside expert has audited the design."])
      expect(text).toContain(words);
    expect(system.querySelectorAll(".crypto dt").map((t) => flat(t.text))).toEqual(["A shared secret", "New keys every time", "Sealed and counted"]);
    const sources = doc().querySelectorAll("details.src a").map((a) => a.getAttribute("href"));
    for (const test of ["Noise/NoiseHandshakeTests.cs#L70", "Noise/NoiseHandshakeTests.cs#L52", "Envelope/SecureChannelTests.cs#L50", "Envelope/SecureChannelTests.cs#L16", "Noise/NoiseHandshakeTests.cs#L14"])
      expect(sources).toContain(`${BLOB}agent/tests/Session.Tests/${test}`);
  });

  it("leaves the proposal's own labels out", () => {
    const text = flat(doc().querySelector("main")?.text);
    expect(text).not.toContain("To decide");
    expect(text).not.toContain("The pen and its shadow");
    expect(text).not.toContain("The case page");
  });

  it("puts the website section right before how it's checked, and in the rail", () => {
    const ids = doc().querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"));
    expect(ids.indexOf("website")).toBe(ids.indexOf("checked") - 1);
    expect(flat(doc().querySelector('.rail nav a[href="#website"]')?.text)).toBe("The website");
  });

  it("links to the website and pictures its start page, described and small", async () => {
    const section = doc().querySelector("#website");
    expect(section?.querySelector('a[href="https://umbrapen.com"]')?.text).toBe("umbrapen.com");
    const picture = section!.querySelector("figure img")!;
    expect(picture.getAttribute("alt")!.length).toBeGreaterThan(40);
    expect(picture.getAttribute("loading")).toBe("lazy");
    const file = join(process.cwd(), "dist", picture.getAttribute("src")!);
    const meta = await sharp(file).metadata();
    expect(meta.format).toBe("webp");
    expect([meta.width, meta.height].map(String)).toEqual([picture.getAttribute("width"), picture.getAttribute("height")]);
    expect(meta.width).toBe(1280);
    expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    expect(statSync(file).size).toBeLessThanOrEqual(60_000);
  });

  it("names four choices with their cost, what the first look found, and then the proof", () => {
    const section = doc().querySelector("#website")!;
    expect(section, "the website section").not.toBeNull();
    const choices = section.querySelectorAll("ul.items li");
    expect(choices.map((c) => flat(c.querySelector("h3")?.text))).toEqual([
      "A small script first, then Astro", "One script, allowed by its fingerprint", "One privacy text", "Online only after my yes",
    ]);
    for (const c of choices) expect(flat(c.text)).toContain("The cost:");
    const found = "What the first look at the live site found: Cloudflare had switched on its own error reporting, which asks visitors’ browsers to report failed connections. The privacy page didn’t mention it, so I switched it off.";
    const text = flat(section.text);
    expect(text).toContain(found);
    expect(text.indexOf(found)).toBeGreaterThan(text.indexOf("Online only after my yes"));
    const tries = text.indexOf("GitHub refused each time (the tries and the answers).");
    expect(tries).toBeGreaterThan(text.indexOf(found));
    const link = section.querySelectorAll("a").find((a) => flat(a.text) === "the tries and the answers");
    expect(SITE_LINK.exec(link!.getAttribute("href")!)?.[2]).toBe("docs/website.md#set-up-once");
    expect(text.indexOf("The build stops at a dead link")).toBeGreaterThan(tries);
    const files = section.querySelectorAll("p.proof a").map((a) => SITE_LINK.exec(a.getAttribute("href")!)?.[2]);
    expect(files).toEqual([SITE_FILES[1], SITE_FILES[0], SITE_FILES[2], SITE_FILES[3]]);
  });

  it("no longer says that a script builds the site or that it is uploaded by hand", () => {
    const text = flat(doc().querySelector("#website")?.text);
    expect(text).toContain("So Astro with TypeScript builds it now.");
    expect(text).toContain("At first I uploaded every change by hand.");
    expect(text).not.toMatch(/135 KB|28 tests|a few clicks/);
  });

  // Fails on purpose until the change it describes is merged: see SITE_PINNED in src/components/umbrapen/data.ts.
  it("reads the website's files from a real commit, not from the placeholder", () => {
    const commits = doc().querySelectorAll("#website p.proof a").map((a) => SITE_LINK.exec(a.getAttribute("href")!)?.[1]);
    expect(commits.length).toBeGreaterThan(0);
    for (const commit of commits) expect(commit).toMatch(/^[0-9a-f]{40}$/);
    expect(doc().toString()).not.toContain("AFTER-MERGE");
  });

  it("gives away no address of the host's own", () => {
    expect(doc().querySelector("#website"), "the website section").not.toBeNull();
    expect(doc().toString()).not.toMatch(/workers\.dev|pages\.dev/i);
  });

  it("has the nine sections of its rail, in order", () => {
    const ids = ["start", "system", "problems", "measured", "broke", "limit", "website", "checked", "tradeoffs"];
    expect(doc().querySelectorAll(".rail-main > section").map((s) => s.getAttribute("id"))).toEqual(ids);
    expect(doc().querySelectorAll(".rail nav a").map((a) => a.getAttribute("href"))).toEqual(ids.map((i) => `#${i}`));
  });

  it("ends the pencil's part and each hard problem with a side-stroke Proof line, linked at a fixed commit", () => {
    const proofs = doc().querySelectorAll("p.proof");
    expect(proofs).toHaveLength(5);
    expect(doc().querySelectorAll("#problems p.proof")).toHaveLength(3);
    expect(doc().querySelectorAll("#system p.proof a").map((a) => a.getAttribute("href"))).toEqual([PENCIL_TEST]);
    for (const a of doc().querySelectorAll("#problems p.proof a")) expect(a.getAttribute("href")).toContain(BLOB);
    for (const p of proofs) {
      expect(p.classList.contains("proof-side")).toBe(true);
      expect(flat(p.querySelector(".visually-hidden")?.text)).toBe("Proof:");
      for (const d of p.querySelectorAll(".proof-deco")) expect(d.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("keeps every source in the one closed fold-out, pinned to that commit, or to its own when it is newer", () => {
    const all = doc().querySelectorAll("details");
    expect(all).toHaveLength(1);
    expect(all[0]?.getAttribute("open")).toBeUndefined();
    const hrefs = doc().querySelectorAll('.case-study-body a[href*="/umbrapen/blob/"]').map((a) => a.getAttribute("href")!);
    expect(hrefs.length).toBeGreaterThan(5);
    const site = SITE_LINK.exec(hrefs.find((h) => h.endsWith("/docs/website.md")) ?? "")?.[1];
    expect([...new Set(hrefs.filter((h) => !h.startsWith(BLOB)))].sort()).toEqual(
      [PENCIL_TEST, `${APP}agent/src/App/PencilPlace.cs`, `${APP}docs/adr/0014-tools-on-the-ipad.md`, `${APP}docs/adr/0018-waiting-for-a-paired-ipad.md`, PLAN,
        ...SITE_FILES.map((f) => `https://github.com/Sour-Dev-Home/umbrapen/blob/${site}/${f}`)].sort(),
    );
  });

  it("draws the four figures with their first state in the HTML", () => {
    const d = doc();
    const pencil = d.querySelector('figure[data-figure="pencil"]')!;
    expect(pencil.querySelectorAll("button[data-state]").map((b) => [b.text, b.getAttribute("aria-pressed")])).toEqual([
      ["Waiting", "true"], ["Connected", "false"], ["Paused", "false"], ["No iPad", "false"],
    ]);
    expect(pencil.querySelector(".body")?.getAttribute("d")).toBe("M58 0H102V36L80 104L58 36Z");
    expect(flat(pencil.querySelector("[aria-live]")?.text)).toContain("The PC waits for an iPad.");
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
