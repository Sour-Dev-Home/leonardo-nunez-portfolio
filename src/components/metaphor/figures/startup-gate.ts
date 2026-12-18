// F1, "Will this hook go in?": the five startup checks. Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026;
// paths are in that repo):
//  - the rule, and its order: src/Metaphor.Core/HookPlanner.cs:24-27 and the Decide method, :111-141
//  - the refusal strings: build :115 ("not checked on game build" + the first 8 characters of the running build's
//    SHA-256), missing signature :119, incomplete scan :123, nowhere / N times :133-134, partner :102-104
//  - the one known build: src/Metaphor.Core/known-game-builds.json:3-6 (sha256 548ddc95..., Steam build 18330018)
//  - the adapter: src/Metaphor.Hooks/PassThrough.cs:7-11 (catch-all around the observer, always calls the original),
//    :83-86 (the call). Hooks that change the game's behaviour (IChangesBehaviour) are hooked by the hook itself
//    (PassThrough.cs:34, class SelfHooked :50), not wrapped this way: the figure draws observing hooks only.
//  - a failed hook is logged, the rest still install, the status file reports hooks loaded out of hooks expected:
//    docs/adr/0006-hooks-through-reloaded-shared-hooks.md:25-26
//  - signatures are byte patterns with ?? wildcards (src/Metaphor.Core/hook-signatures.json:5); the figure draws no
//    real pattern.
// Open item settled as an invented example: there is no recorded "loaded / expected" count the figure could cite, so the
// three hooks, their names and the 2-of-3 count are invented, and the figure and its text say so.

export const BUILD_PREFIX = "548ddc95";

export type Check = { name: string; asks: string; refusal: string; refusalTwice?: string };

export const CHECKS: Check[] = [
  { name: "Build check", asks: "a build this hook names?", refusal: `not checked on game build ${BUILD_PREFIX}` },
  { name: "Signature on file", asks: "a byte pattern with ??", refusal: "no signature X in hook-signatures.json" },
  { name: "Full scan", asks: "read all of the code?", refusal: "the scan couldn't read all of the game's code" },
  { name: "Exactly one match", asks: "not nowhere, not twice", refusal: "signature X matched nowhere", refusalTwice: "matched 2 times" },
  { name: "Partner check", asks: "pairs go in together", refusal: "its partner Y can't go in (…)" },
];

export type ExampleHook = { name: string; stopsAt: number | null };
/** Three invented observing hooks. */
export const EXAMPLE: ExampleHook[] = [
  { name: "ShowLine", stopsAt: null },
  { name: "OpenList", stopsAt: 4 },
  { name: "ReadHP", stopsAt: null },
];
export const EXPECTED = EXAMPLE.length;
export const LOADED = EXAMPLE.filter((h) => h.stopsAt === null).length;

export const CAPTION =
  "Each hook passes five checks at startup, in order. Fail one and that hook is skipped with the reason in the log; the others still go in, and each observing hook is wrapped so the game's own function always runs. The three hooks and the counts are an invented example.";

export const DESC = `Three invented observing hooks pass five checks in order: build check, signature on file, a full scan, exactly one match, partner check. ShowLine and ReadHP pass all five and are installed in a pass-through adapter. OpenList stops at check 4 because its signature matched 2 times; it is skipped with that reason logged and the others still install. Status in this invented example: hooks loaded ${LOADED}, expected ${EXPECTED}.`;

export const LIST = [
  `Build check: is the running game's SHA-256 one this hook names? If not: “${CHECKS[0].refusal}”.`,
  `Signature on file (a byte pattern with ?? wildcards). If not: “${CHECKS[1].refusal}”.`,
  `The scan read all of the game's code. If not: “${CHECKS[2].refusal}”.`,
  `The signature matches exactly once. If not: “${CHECKS[3].refusal}” or “… ${CHECKS[3].refusalTwice}”.`,
  `A paired hook goes in only with its partner. If not: “${CHECKS[4].refusal}”.`,
  "Installed through a pass-through adapter: an error in the hook's observer is caught and the original function always runs. The status file reports hooks loaded against hooks expected.",
];

export const NOTE = `Example (invented): of three hooks, ShowLine and ReadHP install; OpenList is skipped because its signature matched twice. Status: ${LOADED} of ${EXPECTED} loaded. The names and counts are made up. The figure shows observing hooks; the few hooks that change what the game does are hooked by hand and are not drawn.`;
