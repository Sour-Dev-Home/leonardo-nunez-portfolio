// F5, "Green in tests, silent in the game". Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026):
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
//  - F8 key: docs/players/reference/keys-and-speech.md:65, :96-99
//  - the setting battleTargetSpeech has no Testing flag and defaults to true: src/Metaphor.Features.Battle/
//    BattleFeature.cs:116-123 and docs/players/reference/settings.md:78. OPEN ITEM SETTLED: target speech is on by
//    default now (it was a testing feature when the finding was written), so the figure says so.
// Not in the finding: which of the 27 moves were the logged ones, and each move's own time. The finding does give the last move
// before F8 (101110 ms) and the next press (104541 ms), with none between (:28-30), so 101.1 to 104.5 s is left empty. The marks
// are drawn evenly on each side of that gap (13 up to it, 14 after it),
// alternating logged and hidden (14 logged, 13 hidden, the counts being real), and
// the figure and its text say the positions between the quoted ones are evenly drawn. The F8 mark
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

/** The last move before F8 and the next press (finding :28-30): nothing between them. */
export const QUIET_FROM_MS = 101110;
export const QUIET_TO_MS = 104541;
const BEFORE = 13;
const spread = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
/** Drawn times of the 27 moves: evenly from the first move to 101110 ms (13), then evenly from 104541 ms to the last (14). */
export const MARK_MS = [...spread(FIRST_MS, QUIET_FROM_MS, BEFORE), ...spread(QUIET_TO_MS, LAST_MS, MOVES - BEFORE)];
/** Marks at t from 0 (first move) to 1 (last move); logged ones alternate with hidden ones. */
export const MARKS = MARK_MS.map((ms, i) => ({ t: (ms - FIRST_MS) / (LAST_MS - FIRST_MS), logged: i % 2 === 0 }));
export const F8_FRACTION = (F8_MS - FIRST_MS) / (LAST_MS - FIRST_MS);
export const seconds = (ms: number) => (ms / 1000).toFixed(1);

export const RULED_OUT = [
  { theory: "cursor index", why: `the game never called it on a move (PR #${PR_DEAD_SWAP})` },
  { theory: "package words", why: "a clock, not a target" },
];

export const CAPTION =
  "Battle target speech passed its tests but said nothing in the game. A probe log showed every target move is a press, a sound cue and a fetch of the new target's name in the same millisecond; each logged fetch matched the enemy the press led to, in the order the log implies. The fix says that name. The marks are drawn evenly on each side of the quiet stretch around the F8 mark.";

export const DESC = `Two theories were ruled out first: the cursor index, which the game never called on a move, and package words, which turned out to be a clock, not a target. The probe log of one battle shows ${MOVES} target moves from ${seconds(FIRST_MS)} to ${seconds(LAST_MS)} seconds; each is a pad press, UI cue 13 and a fetch of the enemy's name in the same millisecond. ${LOGGED} fetches were logged and each matched the enemy the press led to, in the order the log implies; ${HIDDEN} were hidden by the log's ${GATE_MS / 1000} second repeat gate. The player pressed F8 at ${seconds(F8_MS)} seconds. The fix: say the name the game just fetched. The moves are drawn evenly on each side of the quiet stretch around F8.`;

export const LIST = [
  `Target speech passed its tests but said nothing in the game.`,
  `A probe log of one battle (three enemies) showed ${MOVES} target moves between ${seconds(FIRST_MS)} s and ${seconds(LAST_MS)} s. Each was a pad press, UI cue 13 (the target-move sound) and a fetch of the new target's name, all in the same millisecond.`,
  `${LOGGED} fetches were logged and each matched the enemy the press led to, in the order the log implies; the other ${HIDDEN} were hidden by the log's ${GATE_MS / 1000}-second repeat gate, though the mod's observers still saw them. Which of the ${MOVES} were logged and each move's own time are not in the record, so the marks are drawn evenly and alternately, leaving the stretch with no press (101.1 to 104.5 s) empty.`,
  `The player marked a moment with F8 at ${seconds(F8_MS)} s, drawn at its real place in the window.`,
  `Two earlier theories were ruled out first: a cursor index (the game never called it on a move) and package words (a clock, not a target).`,
  `The fix says the name the game just fetched. Battle target speech is on by default now.`,
];
