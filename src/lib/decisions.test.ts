import { describe, it, expect } from "vitest";
import { decisionSchema, GROUPS, inlineBold, sortDecisions, type DecisionData } from "./decisions";

const COMMIT = "237540af8fcdda29c4f45793062cce46c389dad2";
const valid = {
  project: "gpu-fleet",
  record: "ADR 0002",
  date: "2026-11-24",
  dateShown: "24 Nov 2026",
  status: "Accepted",
  group: "keys",
  order: 1,
  figure: { value: "0", label: "cloud keys on any worker" },
  question: "How do GPUs get work without holding cloud keys?",
  rows: [
    { kind: "chose", label: "Chose", text: "**A small broker.** Workers pull." },
    { kind: "down", label: "Turned down", items: ["**Push:** unreachable."] },
    { kind: "cost", label: "The cost", text: "A dependency." },
  ],
  linkText: "Read the full record",
  recordUrl: `https://github.com/Sour-Dev-Home/gpu-fleet/blob/${COMMIT}/docs/adr/0002-pull-based-broker.md`,
  anchor: "d-0002",
};

describe("decisionSchema", () => {
  it("accepts a full decision", () => {
    expect(decisionSchema.safeParse(valid).success).toBe(true);
  });

  it("accepts a decision with no status (Metaphor 0002 has none)", () => {
    const { status: _status, ...rest } = valid;
    expect(decisionSchema.safeParse(rest).success).toBe(true);
  });

  it("rejects a record link that is not pinned to a 40-character commit", () => {
    const main = { ...valid, recordUrl: "https://github.com/Sour-Dev-Home/gpu-fleet/blob/main/docs/adr/0002-pull-based-broker.md" };
    const short = { ...valid, recordUrl: valid.recordUrl.replace(COMMIT, COMMIT.slice(0, 7)) };
    expect(decisionSchema.safeParse(main).success).toBe(false);
    expect(decisionSchema.safeParse(short).success).toBe(false);
  });

  it("rejects a second record link that is not pinned", () => {
    expect(decisionSchema.safeParse({ ...valid, recordUrl2: "https://github.com/Sour-Dev-Home/gpu-fleet/blob/main/x.md" }).success).toBe(false);
  });

  it("rejects a decision with no cost row or no chose row", () => {
    expect(decisionSchema.safeParse({ ...valid, rows: valid.rows.filter((r) => r.kind !== "cost") }).success).toBe(false);
    expect(decisionSchema.safeParse({ ...valid, rows: valid.rows.filter((r) => r.kind !== "chose") }).success).toBe(false);
  });

  it("rejects a row with neither text nor items", () => {
    const rows = [...valid.rows, { kind: "then", label: "What happened" }];
    expect(decisionSchema.safeParse({ ...valid, rows }).success).toBe(false);
  });

  it("rejects an unknown group", () => {
    expect(decisionSchema.safeParse({ ...valid, group: "other" }).success).toBe(false);
  });
});

describe("GROUPS", () => {
  it("are the four groups, in the order of the page, with their titles", () => {
    expect(GROUPS.map((g) => [g.id, g.title])).toEqual([
      ["keys", "Who holds a key"],
      ["cost", "What it may cost"],
      ["proof", "How I know it works"],
      ["turns", "Where I changed my mind"],
    ]);
    expect(GROUPS[1].meta).toBe("Two decisions about a bill that cannot run away.");
  });
});

describe("inlineBold", () => {
  it("turns **bold** into <b> and escapes the rest", () => {
    expect(inlineBold("**A broker.** Workers <pull> & wait.")).toBe("<b>A broker.</b> Workers &lt;pull&gt; &amp; wait.");
  });
});

describe("sortDecisions", () => {
  const d = (group: DecisionData["group"], order: number) => ({ ...valid, group, order, anchor: `${group}-${order}` }) as DecisionData;

  it("sorts by group, then by order inside the group", () => {
    const sorted = sortDecisions([d("turns", 1), d("keys", 2), d("cost", 1), d("keys", 1)]);
    expect(sorted.map((x) => x.anchor)).toEqual(["keys-1", "keys-2", "cost-1", "turns-1"]);
  });
});
