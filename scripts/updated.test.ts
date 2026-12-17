// A case study's "Last updated" date must not be older than its last text change. Git history is not available in
// CI's shallow clones, so the last known change is recorded in scripts/updated-ledger.json next to a hash of the
// file (without its `updated:` line). Edit a page and the hash no longer matches: the test fails until the ledger
// is updated on purpose, and "changed" can only be today or later if the words changed. Then `updated` must be on or
// after "changed". A change that is not text (a figure's width, a class) re-records the hash and keeps the date.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import ledger from "./updated-ledger.json";

const read = (slug: string) => {
  const file = `src/content/projects/${slug}/index.mdx`;
  return existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : "";
};
const updatedOf = (source: string) => /^updated: (\d{4}-\d{2}-\d{2})$/m.exec(source)?.[1];
const hashOf = (source: string) => createHash("sha256").update(source.replace(/^updated: .*\n/m, "")).digest("hex").slice(0, 16);

describe("each case study's updated date", () => {
  it.each(Object.entries(ledger))("%s: the ledger matches the file, and updated is not before the last text change", (slug, entry) => {
    const source = read(slug);
    expect(source, `${slug} has no case study file`).not.toBe("");
    expect(hashOf(source), `${slug} changed: if its words changed, set updated to that day and record "changed" and "hash" in scripts/updated-ledger.json; if not, record only the hash`).toBe(entry.hash);
    const updated = updatedOf(source);
    expect(updated, `${slug} needs an updated date`).toBeDefined();
    expect(updated! >= entry.changed, `${slug}: updated ${updated} is before its last text change ${entry.changed}`).toBe(true);
  });

  it("covers every case study with an updated date", async () => {
    const { readdirSync } = await import("node:fs");
    const slugs = readdirSync("src/content/projects").filter((s) => updatedOf(read(s)));
    expect(slugs.sort()).toEqual(Object.keys(ledger).sort());
  });
});
