// Re-checks tests/dist/satisfactory-proof-files.json against a local clone of satisfactory-dash: every file the case
// study's Proof lines and code excerpt link to must exist at the pinned commit, with the line count the fixture says
// (so a line range in a link can be checked in CI, which has no clone). Read only: it runs `git show`.
//
//   node scripts/check-proof-files.mjs <path to the satisfactory-dash clone>
//   node scripts/check-proof-files.mjs <path to the metaphor-accessibility clone> metaphor
// The optional second argument names the fixture, tests/dist/<name>-proof-files.json (default: satisfactory).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const repo = process.argv[2];
const name = process.argv[3] ?? "satisfactory";
if (!repo || !/^[a-z]+$/.test(name)) {
  console.error("usage: node scripts/check-proof-files.mjs <path to a clone of the repository> [satisfactory|metaphor]");
  process.exit(2);
}
const { commit, files } = JSON.parse(readFileSync(new URL(`../tests/dist/${name}-proof-files.json`, import.meta.url), "utf8"));
let bad = 0;
for (const [path, lines] of Object.entries(files)) {
  let text;
  try {
    text = execFileSync("git", ["-C", repo, "show", `${commit}:${path}`], { encoding: "utf8", maxBuffer: 1e8 });
  } catch {
    console.error(`MISSING at ${commit}: ${path}`);
    bad++;
    continue;
  }
  const n = text.replace(/\n$/, "").split("\n").length;
  if (n !== lines) {
    console.error(`LINES ${path}: fixture ${lines}, repo ${n}`);
    bad++;
  }
}
console.log(bad === 0 ? `${Object.keys(files).length} files at ${commit}: ok` : `${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
