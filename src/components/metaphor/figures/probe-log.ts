// F5, "Green in tests, silent in the game". Sources (metaphor-accessibility 2ef4a4c, read 6 December 2026):
//  - docs/findings/battle-target-name-fetch-logged.md:10-17: each target move fetches the newly targeted enemy's name,
//    in the move's own millisecond; "14 logged fetches over 27 moves in one session"
//  - :21-27 (session 2026-12-01b): three enemies; 27 target moves from 95514 to 110733 ms, each a pad press and a cue 13
//    in the same millisecond; every one of the 14 logged name fetches is the enemy the press led to; the other 13 moves
//    logged none because the log's repeat gate drops a serial fetched with the same flags less than 2000 ms before
//    (NameListening.QuietMilliseconds); "The mod's observers get every fetch: only the log line is gated."
//  - :28-30: F8 mark 1 at 102946 ms
//  - :36-40: ruled out: the package's words are a clock (a float rising with wall time), not a target
//  - PR #1248 (merged 2026-12-01 07:03 UTC): the game never calls the target cursor's vtable slot or layout focus on a
//    target move; the dead swap was removed and probes added. PR #1310 (merged 2026-12-01 21:13 UTC): say the target
//    by the enemy name it fetches. The caption does not say how long between them.
//  - F8 key: docs/players/reference/keys-and-speech.md:79-83
//  - the setting battleTargetSpeech has no Testing flag and defaults to true: src/Metaphor.Features.Battle/
//    BattleFeature.cs:66-71 and docs/players/reference/settings.md:72. OPEN ITEM SETTLED: target speech is on by
//    default now (it was a testing feature when the finding was written), so the figure says so.
// Not in the finding: which of the 27 moves were the logged ones, and each move's own time. The marks are drawn evenly
// from the first to the last move, alternating logged and hidden (14 logged, 13 hidden, the counts being real), and
// the figure and its text say the positions between the first, the last and the F8 mark are evenly drawn. The F8 mark
// sits at its real fraction of the window.
export const ENEMIES = 3;
export const MOVES = 27;
export const LOGGED = 14;
export const HIDDEN = 13;
export const FIRST_MS = 95514;
export const LAST_MS = 110733;
export const F8_MS = 102946;
export const GATE_MS = 2000;
export const PR_DEAD_SWAP = 1248;
export const PR_FIX = 1310;

/** Marks at even positions t from 0 (first move) to 1 (last move); logged ones alternate with hidden ones. */
export const MARKS = Array.from({ length: MOVES }, (_, i) => ({ t: i / (MOVES - 1), logged: i % 2 === 0 }));
export const F8_FRACTION = (F8_MS - FIRST_MS) / (LAST_MS - FIRST_MS);
export const seconds = (ms: number) => (ms / 1000).toFixed(1);

export const RULED_OUT = [
  { theory: "cursor index", why: `the game never called it on a move (PR #${PR_DEAD_SWAP})` },
  { theory: "package words", why: "a clock, not a target" },
];

export const CAPTION =
  "Battle target speech passed its tests but said nothing in the game. A probe log showed every target move is a press, a sound cue and a fetch of the new target's name in the same millisecond; every logged fetch named the right enemy. The fix says that name. The enemies are invented as A, B and C, and the marks between the first, the last and the F8 mark are drawn evenly.";

export const DESC = `Two theories were ruled out first: the cursor index, which the game never called on a move, and package words, which turned out to be a clock, not a target. The probe log of one battle shows ${MOVES} target moves from ${seconds(FIRST_MS)} to ${seconds(LAST_MS)} seconds; each is a pad press, UI cue 13 and a fetch of the enemy's name in the same millisecond. ${LOGGED} fetches were logged and all named the right enemy; ${HIDDEN} were hidden by the log's ${GATE_MS / 1000} second repeat gate. The player pressed F8 at ${seconds(F8_MS)} seconds. The fix: say the name the game just fetched. The positions of the moves between the first and last are drawn evenly.`;

export const LIST = [
  `Target speech passed its tests but said nothing in the game.`,
  `A probe log of one battle (three enemies, here invented as Enemy A, B and C) showed ${MOVES} target moves between ${seconds(FIRST_MS)} s and ${seconds(LAST_MS)} s. Each was a pad press, UI cue 13 (the target-move sound) and a fetch of the new target's name, all in the same millisecond.`,
  `${LOGGED} fetches were logged and all named the right enemy; the other ${HIDDEN} were hidden by the log's ${GATE_MS / 1000}-second repeat gate, though the mod's observers still saw them. Which of the ${MOVES} were logged and each move's own time are not in the record, so the marks are drawn evenly and alternately.`,
  `The player marked a moment with F8 at ${seconds(F8_MS)} s, drawn at its real place in the window.`,
  `Two earlier theories were ruled out first: a cursor index (the game never called it on a move) and package words (a clock, not a target).`,
  `The fix says the name the game just fetched. Battle target speech is on by default now.`,
];
