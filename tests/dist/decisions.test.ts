import { readFileSync, readdirSync } from "node:fs";
import { describe, it, expect } from "vitest";
import records from "../../src/data/records.json";
import { SITE, builtPages, metaContent, page } from "./helpers";
import { RUNNABLE_SCRIPTS } from "./budget";

const doc = page("decisions.html");
const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const DEC = '.dec[id^="d-"]';

describe("decisions page: head", () => {
  it("has its own title, canonical URL and description", () => {
    expect(doc.querySelector("title")?.text).toBe("Decisions | Leonardo Nunez");
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(`${SITE}/decisions`);
    expect(metaContent(doc, 'meta[name="description"]')).toBe(
      "Twelve decisions from four projects, told in full: the question, the choice, what was turned down and what it cost.",
    );
  });

  it("shares its own picture, as a website page, described once", () => {
    expect(metaContent(doc, 'meta[property="og:image"]')).toBe(`${SITE}/og/decisions.png`);
    expect(metaContent(doc, 'meta[property="og:type"]')).toBe("website");
    expect(doc.querySelectorAll('meta[property="og:image:alt"]')).toHaveLength(1);
    expect(metaContent(doc, 'meta[property="og:image:alt"]')).toBe(
      `Twelve decisions and what each one cost. ${records.total} written records in five projects.`,
    );
  });

  it("has the label, the h1 with a heavy second half, and the lede", () => {
    expect(squash(doc.querySelector(".dp-head .label")!.text)).toBe("Decisions");
    const h1 = doc.querySelector("h1")!;
    expect(squash(h1.text)).toBe("Twelve decisions, and what each one cost");
    expect(squash(h1.querySelector("b")!.text)).toBe("and what each one cost");
    expect(squash(doc.querySelector(".dp-lede")!.text)).toBe(
      "I write a record for each decision: the question, what I chose, what I turned down and what it costs. These twelve are told in full, three of them changes of mind.",
    );
  });

  it("has a main landmark the skip link can reach", () => {
    const main = doc.querySelector("main#content");
    expect(main?.getAttribute("tabindex")).toBe("-1");
  });

  it("ships no JavaScript and no leftover draft marks", () => {
    expect(doc.querySelectorAll(RUNNABLE_SCRIPTS)).toHaveLength(0);
    const text = doc.querySelector("main")!.text;
    for (const bad of ["NEEDS VERIFICATION", "date?", "Question for the owner"]) expect(text).not.toContain(bad);
  });
});

describe("decisions page: the count", () => {
  const tally = doc.querySelector(".tally")!;
  const [gpu, dash, meta, lanes, pen] = records.projects;

  it("prints the total and the day it was counted, from records.json", () => {
    expect(squash(tally.querySelector(".label")!.text)).toBe(
      `${records.total} decision records in five repositories, counted ${counted()}`,
    );
  });

  it("draws one bar segment per project, in proportion to its count", () => {
    const bar = tally.querySelector(".tally-bar")!;
    expect(bar.getAttribute("role")).toBe("img");
    expect(bar.getAttribute("aria-label")).toBe(
      `${gpu.label} ${gpu.count}, ${dash.label} ${dash.count}, ${meta.label} ${meta.count}, ${lanes.label} ${lanes.count}, ${pen.label} ${pen.count}`,
    );
    expect(bar.querySelectorAll("i").map((i) => i.getAttribute("style"))).toEqual(
      records.projects.map((p) => `flex: ${p.count}`),
    );
  });

  it("lists each count with its project, linked to that project's index", () => {
    const items = tally.querySelectorAll(".tally-list li");
    expect(items.map((li) => squash(li.text))).toEqual(records.projects.map((p) => `${p.count} ${p.label}`));
    expect(items.map((li) => li.querySelector("a")!.getAttribute("href"))).toEqual(records.projects.map((p) => p.indexUrl));
  });
});

function counted(): string {
  const [y, m, d] = records.counted.split("-").map(Number);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  return `${d} ${month} ${y}`;
}

describe("decisions page: groups and blocks", () => {
  it("has a jump list that names the four groups with their counts", () => {
    const jump = doc.querySelector("ul.jump")!;
    expect(jump.getAttribute("aria-label")).toBe("On this page");
    expect(jump.querySelectorAll("li").map((li) => squash(li.text))).toEqual([
      "Who holds a key5",
      "What it may cost2",
      "How I know it works2",
      "Where I changed my mind3",
    ]);
    expect(jump.querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual(["#keys", "#cost", "#proof", "#turns"]);
  });

  it("has twelve blocks in four groups of 5, 2, 2 and 3, in order", () => {
    expect(doc.querySelectorAll(DEC)).toHaveLength(12);
    const groups = doc.querySelectorAll("section.group");
    expect(groups.map((g) => g.getAttribute("id"))).toEqual(["keys", "cost", "proof", "turns"]);
    expect(groups.map((g) => squash(g.querySelector("h2")!.text))).toEqual([
      "Who holds a key",
      "What it may cost",
      "How I know it works",
      "Where I changed my mind",
    ]);
    expect(groups.map((g) => g.querySelectorAll(DEC).length)).toEqual([5, 2, 2, 3]);
    expect(groups.map((g) => g.querySelectorAll(DEC).map((b) => b.getAttribute("id")))).toEqual([
      ["d-0002", "d-0025", "d-m0002", "d-u0011", "d-u0012"],
      ["d-0024", "d-s0034"],
      ["d-0104", "d-m0015"],
      ["d-0005", "d-0078", "d-s0043"],
    ]);
  });

  it("gives every block a question, a chose row, a cost row and pinned record links", () => {
    for (const block of doc.querySelectorAll(DEC)) {
      const id = block.getAttribute("id");
      expect(block.querySelector("h3.dec-q")?.text.trim().length, id).toBeGreaterThan(20);
      expect(block.querySelectorAll(".dec-row.chose"), id).toHaveLength(1);
      expect(block.querySelectorAll(".dec-row.cost"), id).toHaveLength(1);
      expect(squash(block.querySelector(".dec-row.cost dt")!.text), id).toBe("The cost");
      const links = block.querySelectorAll("a").map((a) => a.getAttribute("href") ?? "");
      expect(links.some((h) => h.includes("github.com/Sour-Dev-Home/")), id).toBe(true);
      const record = block.querySelector(".dec-full")!.querySelectorAll("a").map((a) => a.getAttribute("href")!);
      for (const href of record) {
        expect(href, id).toMatch(/^https:\/\/github\.com\/Sour-Dev-Home\/[^/]+\/blob\/[0-9a-f]{40}\//);
      }
    }
  });

  it("labels the turned-down options as real text, so the strike-through is not the only signal", () => {
    const block = doc.querySelector("#d-0002")!;
    expect(squash(block.querySelector(".dec-row.down dt")!.text)).toBe("Turned down");
    expect(squash(block.querySelector(".dec-row.chose dt")!.text)).toBe("Chose");
    expect(block.querySelectorAll(".dec-row.down li")).toHaveLength(2);
  });

  it("turns **bold** in a row into <b>", () => {
    const chose = doc.querySelector("#d-0002 .dec-row.chose dd")!;
    expect(squash(chose.querySelector("b")!.text)).toBe("A small broker that workers pull from.");
    expect(chose.text).not.toContain("**");
    expect(doc.querySelector("main")!.text).not.toContain("**");
  });

  it("prints the meta line: project, record, date and the status when there is one", () => {
    const meta = (id: string) => doc.querySelectorAll(`#${id} .dec-meta .meta`).map((m) => squash(m.text));
    expect(meta("d-0002")).toEqual(["gpu-fleet", "ADR 0002", "24 Nov 2026", "Accepted"]);
    expect(meta("d-0005")).toEqual(["gpu-fleet", "ADR 0005 → 0020", "25 Nov 2026", "Superseded"]);
    expect(meta("d-m0002")).toEqual(["Metaphor mod", "ADR 0002", "14 Nov 2026"]);
  });

  it("prints no status word for Metaphor 0002", () => {
    expect(doc.querySelector("#d-m0002")!.text).not.toContain("Accepted");
  });

  it("prints the hung figure and its label", () => {
    expect(squash(doc.querySelector("#d-0024 .dec-fig")!.text)).toBe("$20a month, then the door shuts");
    expect(squash(doc.querySelector("#d-m0015 .dec-fig")!.text)).toBe("2real bugs found and fixed");
  });

  it("links both records on the block that reversed a decision", () => {
    const full = doc.querySelector("#d-0005 .dec-full")!;
    expect(squash(full.text)).toBe("Read both records: ADR 0005 · ADR 0020");
    const links = full.querySelectorAll("a");
    expect(links.map((a) => a.getAttribute("href")!.split("/").pop())).toEqual([
      "0005-sqlite-job-store.md",
      "0020-postgres-job-store.md",
    ]);
    expect(squash(doc.querySelector("#d-0002 .dec-full")!.text)).toBe("Read the full record: gpu-fleet ADR 0002");
    expect(doc.querySelector("#d-0002 .dec-full .visually-hidden")!.text).toBe(": gpu-fleet ADR 0002");
  });

  it("gives every record link a name of its own", () => {
    const names = doc.querySelectorAll(".dec-full a").map((a) => squash(a.text));
    expect(new Set(names).size).toBe(names.length);
  });

  it("links each block to the record it names, and shows the date it is filed under", () => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (const file of readdirSync("src/content/decisions")) {
      const d = JSON.parse(readFileSync(`src/content/decisions/${file}`, "utf8").split(/^---\r?$/m)[1]);
      const linked = [d.recordUrl, d.recordUrl2].filter(Boolean).map((u: string) => /\/(\d{4})-[^/]+$/.exec(u)![1]);
      expect(linked, file).toEqual(d.record.match(/\d{4}/g));
      const [y, m, day] = d.date.split("-").map(Number);
      expect(d.dateShown, file).toBe(`${day} ${months[m - 1]} ${y}`);
    }
  });

  it("states only what the sources support", () => {
    const sonnet = squash(doc.querySelector("#d-0104")!.text);
    // One test set for all four models: the 64-event action subset.
    expect(sonnet).toContain("The local model caught 56% of the action events");
    expect(sonnet).toContain("it caught 75%; Haiku 67%, Opus 83%");
    expect(sonnet).not.toContain("58%");
    expect(sonnet).toContain("1,558 in the first measured run");
    expect(sonnet).toContain("caught 79% of 86 events");
    expect(sonnet).toContain("it caught 73%, short of the 78% I set");
    expect(squash(doc.querySelector("#d-s0043")!.text)).not.toContain("387");
    expect(squash(doc.querySelector("#d-s0043 .dec-fig")!.text)).toBe("3required checks replaced it");
    expect(doc.querySelectorAll(DEC).map((b) => squash(b.querySelectorAll(".dec-meta .meta")[3]?.text ?? ""))).toEqual([
      "Accepted", "Accepted", "", "Accepted", "Accepted", "Accepted", "Accepted", "Accepted", "Accepted", "Superseded", "Rejected a day later", "Accepted",
    ]);
  });

  it("says what Umbrapen's encryption and its open port don't cover", () => {
    const noise = squash(doc.querySelector("#d-u0011")!.text);
    expect(noise).toContain("no outside expert has reviewed it");
    expect(noise).toContain("could still get in");
    expect(squash(doc.querySelector("#d-u0012")!.text)).toContain("pausing sent my own iPad away");
  });

  it("marks the reversals", () => {
    expect(doc.querySelectorAll(".dec.is-reversed").map((b) => b.getAttribute("id"))).toEqual(["d-0005", "d-0078", "d-s0043"]);
  });
});

describe("decisions page: three things to get right", () => {
  it("Metaphor 0015 never says a week, and uses the draft wording for the slow suite", () => {
    const block = doc.querySelector("#d-m0015")!;
    expect(block.text).not.toContain("a week");
    expect(block.text).not.toMatch(/four-week|four weeks/i);
    expect(block.text).toContain("a slow suite runs 10,000");
    const pr = block.querySelectorAll("a").find((a) => a.text.trim() === "Pull request #450");
    expect(pr?.getAttribute("href")).toBe("https://github.com/Sour-Dev-Home/metaphor-accessibility/pull/450");
  });

  it("has exactly one quote, in block 0043, with the note and the apostrophe", () => {
    expect(doc.querySelectorAll(".dec-quote")).toHaveLength(1);
    const quote = doc.querySelector("#d-s0043 .dec-quote")!;
    expect(quote.tagName).toBe("FIGURE");
    expect(quote.classList.contains("pq")).toBe(true);
    expect(squash(quote.querySelector("blockquote")!.text)).toBe(
      "“This is getting out of hand. I’ve had to manually interfere dozens of times at this point.”",
    );
    expect(squash(quote.querySelector("figcaption")!.text)).toBe("My note in the record, 20 Oct 2026");
    expect(doc.querySelector("#d-s0043")!.classList.contains("has-quote")).toBe(true);
  });
});

describe("decisions page: ending", () => {
  it("has one ending with one filled button, and the two approved halves", () => {
    expect(doc.querySelectorAll(".ending")).toHaveLength(1);
    expect(doc.querySelectorAll(".btn")).toHaveLength(1);
    const next = doc.querySelector(".ending .next")!;
    expect(next.getAttribute("href")).toBe("/projects/gpu-fleet");
    expect(squash(next.text)).toBe(
      "See a decision at work gpu-fleet → The case study shows these choices running: 89 shots in 12 minutes on two GPUs.",
    );
    const reach = doc.querySelector(".ending .reach")!;
    expect(squash(reach.querySelector("p")!.text)).toBe(
      "Want to talk through one of these? Email is the fastest way to reach me.",
    );
    expect(squash(reach.querySelector(".btn")!.text)).toBe("Email me");
    expect(reach.querySelector(".btn")!.getAttribute("href")).toMatch(/^mailto:/);
    expect(squash(reach.querySelector(".actions a:not(.btn)")!.text)).toBe("Résumé (PDF)");
  });
});

describe("the menu on every page", () => {
  it.each(builtPages())("%s links Decisions between Work and About", (file) => {
    const links = page(file).querySelectorAll(".site-nav a").map((a) => [squash(a.text), a.getAttribute("href")]);
    expect(links).toEqual([
      ["Work", "/#work"],
      ["Decisions", "/decisions"],
      ["About", "/about"],
      ["Contact", "/#contact"],
    ]);
  });

  it("shows no Markdown marks as text", () => {
    expect(page("decisions.html").querySelector("main")?.text).not.toContain("`");
  });
});
