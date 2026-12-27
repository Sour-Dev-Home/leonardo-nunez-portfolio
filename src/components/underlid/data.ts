// The lists, the code excerpts and the source names behind the Underlid case study
// (src/content/projects/underlid/index.mdx). The code is private: files are named, never linked.

/** The line under the name, in the header. */
export const RAIL_LEAD = "A game that teaches beginners to read sleep stages from real brain recordings, then tests what they learned.";

/** The rail's section list: the nav link, and the id the section carries in the MDX. */
export const SECTIONS = [
  { id: "why", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Five hard problems", icon: "wrench" },
  { id: "measured", title: "What I measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "checked", title: "How it’s checked", icon: "list-checks" },
  { id: "trade", title: "Trade-offs", icon: "scale" },
] as const;

/** The five excerpts, shortened, under the files' own names. */
export const SNIPPETS = {
  engine: {
    file: "app/engine/hermes.mjs",
    code: `export function takeAway(names) {
  delete Object.getPrototypeOf(Uint8Array.prototype).toSorted;
  for (const name of names) {
    const path = name.split(".");
    const last = path.pop();
    const owner = path.reduce((from, key) => from?.[key], globalThis);
    if (owner) delete owner[last];
  }
}`,
  },
  split: {
    file: "app/scripts/bring-pack.mjs",
    code: `function guard(clips, forTests = false) {
  for (const { id, file, night, heartbeat } of clips) {
    if (!/^SN\\d{3}$/.test(night)) throw new Error(\`unexpected night \${night}\`);
    const kept = Number(night.slice(2)) % 4 === 0;
    if (kept !== forTests) throw new Error(/* … */);
    const named = \`\${id} \${file}\`.match(/SN\\d{3}/g) ?? [];
    if (named.some((other) => other !== night)) throw new Error(\`\${id} isn't from \${night}\`);
  }
}`,
  },
  why: {
    file: "app/src/why.ts",
    code: `export function fits(stage: Stage, { tall, alpha }: Facts): boolean {
  const slow = seconds(tall);
  const waves = stage === "N3" ? slow > N3_FROM
    : stage === "N2" ? slow <= N3_FROM : slow === 0;
  return waves && seconds(alpha) > WAKE_FROM === (stage === "Wake");
}`,
  },
  highlight: {
    file: "app/engine/play.mjs",
    code: `if (words === "Why Wake" && !page.errors.length) {
  const tall = await page.reach(ACCENT.Wake);
  if (tall < 40)
    throw new Error(\`the alpha isn't highlighted: its colour is only \${tall} pixels tall\`);
}`,
  },
  exam: {
    file: "app/src/exam.ts",
    code: `/** The test as it is kept while it is taken:
    the same pages come back if the player leaves. */
export const begin = (exam: Exam | undefined, chance = Math.random()): Exam =>
  exam ?? { first: chance < 0.5 ? 0 : 1 };

/** The set to take now. */
export const setOf = ({ first, before }: Exam): 0 | 1 =>
  (before === undefined ? first : first === 0 ? 1 : 0);`,
  },
};

export const SOURCES = [
  { title: "Decisions", links: [{ text: "docs/adr, records 0001 to 0022" }] },
  { title: "Measurements and failures", links: [{ text: "docs/learning-log.md" }] },
  { title: "Staging rules", links: [{ text: "a published review, doi.org/10.2147/NSS.S401270" }] },
  { title: "Recordings", links: [{ text: "physionet.org/content/hmc-sleep-staging/1.1" }] },
  { title: "The one check", links: [{ text: "scripts/check.sh" }] },
];
