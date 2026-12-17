import { z } from "astro/zod";

// One decision on /decisions: src/content/decisions/<id>.md, frontmatter only. src/content.config.ts uses this
// schema, so an invalid decision fails the build.

export const GROUP_IDS = ["keys", "cost", "proof", "turns"] as const;
export type GroupId = (typeof GROUP_IDS)[number];

/** The four groups, in the order the page shows them. */
export const GROUPS: readonly { id: GroupId; title: string; meta: string }[] = [
  { id: "keys", title: "Who holds a key", meta: "Three decisions about credentials and limits." },
  { id: "cost", title: "What it may cost", meta: "Two decisions about a bill that cannot run away." },
  { id: "proof", title: "How I know it works", meta: "Two decisions, and what the checks found." },
  { id: "turns", title: "Where I changed my mind", meta: "One store replaced, one idea rejected, one tool of my own retired." },
];

// A record link is pinned to a commit, so the words on this page keep matching the record they point to.
const PINNED_RECORD = /^https:\/\/github\.com\/Sour-Dev-Home\/[^/]+\/blob\/[0-9a-f]{40}\//;
const pinned = z.string().regex(PINNED_RECORD, "a record link must be pinned to a 40-character commit");

const rowSchema = z
  .object({
    kind: z.enum(["chose", "down", "cost", "then"]),
    label: z.string().min(1),
    // `**bold**` becomes <b>.
    text: z.string().min(1).optional(),
    items: z.array(z.string().min(1)).min(1).optional(),
    sourceLink: z.object({ text: z.string().min(1), url: z.url() }).optional(),
  })
  .refine((row) => row.text !== undefined || row.items !== undefined, "a row needs text or items");

export const decisionSchema = z
  .object({
    project: z.string().min(1),
    record: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    dateShown: z.string().min(1),
    // Left out when the record has none (Metaphor ADR 0002): never print a status the record does not give.
    status: z.string().min(1).optional(),
    group: z.enum(GROUP_IDS),
    order: z.number().int(),
    reversed: z.boolean().optional(),
    figure: z.object({ value: z.string().min(1), label: z.string().min(1) }).optional(),
    question: z.string().min(1),
    rows: z.array(rowSchema).min(1),
    quote: z.object({ text: z.string().min(1), by: z.string().min(1) }).optional(),
    linkText: z.string().min(1),
    recordUrl: pinned,
    recordUrl2: pinned.optional(),
    anchor: z.string().regex(/^d-[\w-]+$/),
  })
  .refine((d) => d.rows.some((r) => r.kind === "chose"), "a decision needs a chose row")
  .refine((d) => d.rows.some((r) => r.kind === "cost"), "a decision needs a cost row");

export type DecisionData = z.infer<typeof decisionSchema>;
export type DecisionRow = DecisionData["rows"][number];

/** Group order first, then `order` inside the group. */
export function sortDecisions<T extends Pick<DecisionData, "group" | "order">>(decisions: readonly T[]): T[] {
  const rank = (g: GroupId) => GROUP_IDS.indexOf(g);
  return [...decisions].sort((a, b) => rank(a.group) - rank(b.group) || a.order - b.order);
}

/** `**bold**` in a row's text, as HTML. The rest is escaped, so the frontmatter can't inject markup. */
export function inlineBold(text: string): string {
  const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return escape(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}
