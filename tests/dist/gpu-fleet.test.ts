import { describe, it, expect } from "vitest";
import { page, hrefs, isOrderedSubset, builtCss, SECTION_NAMES, READ_LIMIT, visibleReadWords } from "./helpers";

const G = "https://github.com/Sour-Dev-Home/gpu-fleet/";

// Every link the page had before the content pass (steps 13), as paths under the repository. Typed in, so a link
// that goes missing fails here even if nobody remembers it.
const LINKS_BEFORE = [
  "",
  "blob/1ea6f9c/docs/adr/0057-fleet-dash-live-page-and-snapshot.md",
  "blob/1ea6f9c/docs/adr/0061-alerts-reach-the-maintainer.md",
  "blob/1ea6f9c/docs/adr/0062-keep-aws-on-the-paid-plan.md",
  "blob/1ea6f9c/docs/adr/0067-pass2-v2-typed-entries-dialogue-importance-bible.md",
  "blob/be143cd/docs/adr/0003-content-addressed-results.md",
  "blob/be143cd/docs/adr/0006-lease-lifecycle.md",
  "blob/be143cd/docs/adr/0008-short-polling-with-backoff.md",
  "blob/be143cd/docs/adr/0014-container-images-and-compose.md",
  "blob/be143cd/docs/adr/0015-data-class-clearance-capabilities.md",
  "blob/be143cd/docs/adr/0017-terraform-aws-layout-and-state.md",
  "blob/be143cd/docs/adr/0019-public-broker-on-cloud-run.md",
  "blob/be143cd/docs/adr/0021-cloud-run-and-cloud-sql-deployment.md",
  "blob/be143cd/docs/adr/0027-telemetry-destination.md",
  "blob/be143cd/docs/adr/0028-phase4-security-review.md",
  "blob/be143cd/docs/adr/0029-named-worker-tokens.md",
  "blob/be143cd/docs/adr/0030-colab-notebook-workers.md",
  "blob/be143cd/docs/adr/0031-fleet-enqueue-upload-inputs.md",
  "blob/be143cd/docs/adr/0032-live-stack-flags-in-one-wrapper.md",
  "blob/be143cd/docs/adr/0033-cloud-run-job-backend.md",
  "blob/be143cd/docs/adr/0034-kubernetes-workers-scaled-by-keda.md",
  "blob/be143cd/docs/adr/0035-gke-autopilot-per-session.md",
  "blob/be143cd/docs/adr/0036-homelab-workers-on-proxmox.md",
  "blob/be143cd/docs/adr/0037-ansible-converge-test-in-ci.md",
  "blob/be143cd/docs/adr/0039-pass-1-footage-jobs.md",
  "blob/be143cd/docs/adr/0040-final-pass-1-prompt.md",
  "blob/be143cd/docs/adr/0041-job-timeline.md",
  "blob/be143cd/docs/adr/0042-pass-1-instruct-model.md",
  "blob/be143cd/docs/adr/0043-broker-role-signs-footage.md",
  "blob/be143cd/docs/adr/0044-contributor-mode.md",
  "blob/be143cd/docs/adr/0046-local-review-app-and-corrections-log.md",
  "blob/be143cd/docs/adr/0047-review-app-look-demo-and-browser-check.md",
  "blob/be143cd/docs/adr/0048-segmenter-voice-anchors-evt-timing-picture-snap.md",
  "blob/be143cd/docs/adr/0049-adr-trade-offs-and-decision-map.md",
  "blob/be143cd/docs/adr/0052-chapter-to-pass1-shots-enqueue-results.md",
  "blob/be143cd/docs/adr/0056-review-chapter-proxy.md",
  "blob/be143cd/docs/architecture.md#clearance-by-backend",
  "blob/be143cd/docs/evidence.md",
  "blob/be143cd/docs/learning-log.md",
  "blob/be143cd/docs/phases.md",
  "blob/be143cd/docs/runbook.md",
  "blob/main/docs/research/2026-12-10-pass1-model-comparison.md",
  "pull/100",
  "pull/111",
  "pull/112",
  "pull/114",
  "pull/128",
  "pull/150",
  "pull/94",
  "tree/be143cd/docs/adr",
];

// Retargeted to the Decisions page, which holds these records in full (brief 13).
const RETARGETED = {
  "blob/be143cd/docs/adr/0002-pull-based-broker.md": "/decisions#d-0002",
  "blob/be143cd/docs/adr/0020-postgres-job-store.md": "/decisions#d-0005",
  "blob/be143cd/docs/adr/0024-budget-kill-switch.md": "/decisions#d-0024",
  "blob/be143cd/docs/adr/0025-presigned-urls-and-aws-federation.md": "/decisions#d-0025",
};

// Sentences where a record number is the subject may keep it as a link in the sentence. None does today.
const SUBJECT_LINKS: string[] = [];

describe("gpu-fleet case study: the content pass", () => {
  const doc = page("projects/gpu-fleet.html");
  const body = doc.querySelector(".case-study-body")!;
  const text = body.text.replace(/\s+/g, " ");

  it("uses only the six section names, in order, as its h2s", () => {
    const h2 = body.querySelectorAll("h2").map((h) => h.text.trim());
    expect(h2).toEqual(SECTION_NAMES);
    expect(isOrderedSubset(h2, SECTION_NAMES)).toBe(true);
  });

  it(`shows at most ${READ_LIMIT} words to the end of Results (closed details, figures and Sources not counted)`, () => {
    const n = visibleReadWords(body);
    expect(n, `${n} visible words`).toBeLessThanOrEqual(READ_LIMIT);
    expect(n).toBeGreaterThan(500); // a page shortened to nothing would pass the limit
  });

  it("has no Links section and no tradeoff-label lines", () => {
    expect(body.querySelectorAll("h2").map((h) => h.text.trim())).not.toContain("Links");
    expect(body.querySelectorAll(".tradeoff-label")).toHaveLength(0);
  });

  it("keeps record and issue links out of sentences: they sit in a Sources line", () => {
    const loose = body
      .querySelectorAll("a")
      .filter((a) => !a.closest(".sources") && /^(ADR[ -]?\d|#\d+$)/.test(a.text.trim()))
      .map((a) => a.text.trim())
      .filter((t) => !SUBJECT_LINKS.includes(t));
    expect(loose).toEqual([]);
    // one line per section or group of parts, not one every few lines
    const sources = body.querySelectorAll("p.sources");
    expect(sources.length).toBeGreaterThanOrEqual(5);
    expect(sources.length).toBeLessThanOrEqual(7);
  });

  it("shows the pipeline as of 16 December: no apology, no unbuilt station, and what is not proven", () => {
    expect(text).not.toMatch(/dated 5 December 2026|still show pass 2|not built yet|The pipeline is built up to the step before the words/);
    expect(body.querySelectorAll("h3").map((h) => h.text.trim())).toContain("The pipeline is built; the last step is hearing it in the game");
    expect(text).toContain("nobody has yet heard it in the game");
    const fig = body.querySelector('figure[data-figure="pipeline"]')!;
    expect(fig.getAttribute("aria-label")).toContain("16 December 2026");
    expect(fig.querySelector(".pl-key")!.text).not.toMatch(/not built/);
    expect(fig.querySelectorAll(".pl-st.none, .pl-pill.none")).toHaveLength(0);
    const states = fig.querySelectorAll(".pl-st .visually-hidden").map((s) => /partly built/.test(s.text) ? "part" : /built/.test(s.text) ? "built" : "other");
    expect(states).toEqual([...Array(10).fill("built"), "part"]);
    expect(body.querySelector(".fig-goals")!.text).not.toMatch(/isn't built/);
    expect(builtCss()).not.toMatch(/\.pl-st\.none|\.pl-sw\.none/);
  });

  it("dates each progress bar with the record that states it", () => {
    const bars = body.querySelectorAll(".pl-bar").map((b) => `${b.querySelector("dt")!.text.trim()}: ${b.querySelector("dd")!.text.trim()}`);
    expect(bars).toEqual(["Pass 2 texts written: 8 of 8, 15 Dec", "Scene cards exported: 8 of 8, 16 Dec", "Heard in the game: not yet, 16 Dec"]);
  });

  it("keeps every link the page had, except the four records now on the Decisions page", () => {
    const now = new Set(hrefs(doc));
    const missing = LINKS_BEFORE.map((p) => (p === "" ? G.slice(0, -1) : G + p)).filter((h) => !now.has(h));
    expect(missing).toEqual([]);
    for (const [old, target] of Object.entries(RETARGETED)) {
      expect(now.has(G + old), old).toBe(false);
      expect(now.has(target), target).toBe(true);
    }
    expect(now.has("/decisions")).toBe(true);
    expect(now.has("/decisions#d-0104")).toBe(true);
  });

  it("names a record on the Decisions page as 'Decision NNNN' and every other one as 'ADR NNNN'", () => {
    const sourced = body.querySelectorAll(".sources a").map((a) => a.text.trim());
    expect(sourced).toContain("Decision 0104");
    expect(sourced).toContain("ADR 0006");
    expect(sourced.filter((t) => /^ADR (0002|0024|0025|0104)$/.test(t))).toEqual([]);
  });

  it("hangs at least five parts, each directly before a paragraph, with the 11:59 number", () => {
    const hangs = body.querySelectorAll(".hang");
    expect(hangs.length).toBeGreaterThanOrEqual(5);
    for (const h of hangs) expect(h.nextElementSibling?.tagName, h.outerHTML.slice(0, 80)).toBe("P");
    expect(body.querySelectorAll(".hang-num").map((h) => h.querySelector("b")?.text)).toEqual(["11:59"]);
    expect(body.querySelector(".hang-turn time")?.text).toBe("10 Dec 2026");
    expect(body.querySelector(".hang-quote")?.text).toContain("A model shares the blind spots of its own claims.");
    expect(body.querySelector(".hang-note .label")?.text).toBe("A caveat");
  });

  it("states the cost of the Sonnet step with the figure the Decisions page uses", () => {
    const cost = body.querySelector(".hang-cost")!.text.replace(/\s+/g, " ");
    expect(cost).toContain("About 8 points of recall against Opus");
    expect(cost).toContain("1,558");
    expect(text).not.toContain("about 1,000 frames");
  });

  it("marks the chosen model's row in the table", () => {
    const picks = body.querySelectorAll("tr.is-pick").map((r) => r.text.replace(/\s+/g, " "));
    expect(picks).toHaveLength(1);
    expect(picks[0]).toContain("Claude Sonnet");
  });

  it("writes turned-down options as plain text starting 'Turned down:' and costs as a label", () => {
    expect(text).toContain("Turned down: random result IDs");
    const labels = body.querySelectorAll(".tradeoff .label").map((l) => l.text.trim());
    expect(labels.length).toBeGreaterThanOrEqual(6);
    expect(labels.every((l) => l === "The cost")).toBe(true);
  });

  it("drops the stale paragraphs and counts", () => {
    expect(text).not.toContain("Where it stands on");
    expect(text).not.toContain("80 ADRs");
    expect(text).not.toMatch(/ADR-\d/);
    expect(text).toContain("As of 16 December 2026: 112 decision records");
  });

  it("no longer says the pass 2 runner and the names page are still to build", () => {
    expect(text).not.toContain("that waits on the pass 2 runner");
    expect(text).not.toContain("the missing link to the first scene card");
    expect(text).not.toContain("waits on my sign-off on the plan");
    expect(text).toContain("ADR 0106");
  });

  it("keeps the deeper parts in closed More detail sections", () => {
    const more = body.querySelectorAll("details").filter((d) => /^More detail/.test(d.querySelector("summary")?.text.trim() ?? ""));
    expect(more.length).toBeGreaterThanOrEqual(5);
    for (const d of body.querySelectorAll("details")) expect(d.hasAttribute("open")).toBe(false);
  });

  it("never stacks closed lines: no details directly after a details", () => {
    for (const d of body.querySelectorAll("details")) {
      const next = d.nextElementSibling;
      expect(next?.tagName === "DETAILS", d.querySelector("summary")?.text ?? "").toBe(false);
    }
  });

  it("styles the h4 parts like the other headings (Fraunces, clear of floated parts)", () => {
    expect(body.querySelectorAll("h4").length).toBeGreaterThanOrEqual(5);
    const css = builtCss();
    expect(css).toMatch(/\.prose h4\s*\{[^}]*clear:\s*both/);
    expect(css).toMatch(/h1,\s*h2,\s*h3,\s*h4\s*\{[^}]*font-family:\s*var\(--font-display\)/);
  });

  it("keeps wide figures out of closed details", () => {
    expect(body.querySelectorAll("details .wide")).toHaveLength(0);
  });
});

describe("gpu-fleet: where the footage goes", () => {
  // ADR 0103 (Gemini saw chapter 1 once, 9 December), 0104 (frames to Anthropic) and 0112 (the cast step) in the
  // gpu-fleet repository. The page must not claim more than they allow.
  const html = page("projects/gpu-fleet.html").toString();

  it("never says the footage stays on my machines", () => {
    for (const claim of [/never leaves my PC/, /footage can(’|'|&#39;)t leave/, /stayed on my own machines/, /Only machines I control get footage/, /with one exception/]) {
      expect(html).not.toMatch(claim);
    }
  });

  it("names the Gemini test and the cast step", () => {
    expect(html).toMatch(/one-off Gemini test/);
    expect(html).toMatch(/ADR 0112/);
  });

  it("gives the 73% to the description step, not to pass 1", () => {
    expect(html).not.toMatch(/pass 1 catches 73%/);
    expect(html).toMatch(/description step catches 73%/);
  });
});
