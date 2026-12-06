// F3, "Who gets to talk". Sources (metaphor-accessibility 2ef4a4c, read 6 December 2026):
//  - OneCore plays one source on one media player, so a queued line cuts the one playing ("a burst of five was heard as
//    its last line only"); NVDA and SAPI keep their own queue and are not paced: src/Metaphor.Core/Announcements/
//    PacedBackend.cs:5-8 (#1327, from docs/raw-sources/prism-queued-lines-2026-12-01.md)
//  - a line counts as playing for at least 300 ms (Settle): PacedBackend.cs:19-22
//  - kind to class (decided 2026-12-03, #1326): SpeechKind.cs:62-69 (Navigation, Key, Dialogue: interrupt; Notice,
//    Callout, Help, Target, BattleEvent, Popup, Status: queue; Urgent); repeat filter skipped for keys and dialogue: :73
//  - stale after 5 s, repeat window 2 s, poll 50 ms: src/Metaphor.Core/Announcements/SpeechPolicy.cs:34, :37, :40;
//    urgent and "lasting" lines never go stale: :329. Class rules in the doc comment, :5-27 (interrupt cuts; queue
//    first in first out; urgent cuts anything but a dialogue line and waits first in the queue behind one; a line
//    older than 5 s at its turn is dropped). A target move cuts the target said before it (:20-23); the figure draws
//    no battle target, so that exception is left out of the table.
//  - the policy is a testing feature, default "testing, off": src/Metaphor.Core/Announcements/SpeechPolicySetting.cs:10;
//    docs/players/reference/settings.md:58 ("Still being tested", "testing, off"). Checked again against main
//    (0beafc4, 6 December): the row is unchanged. Open item settled: panel B is labelled as a testing feature, off by default.
//  - "In the 2026-12-03 evening session there were 981 interrupting and 186 queued lines": issue #1462 (closed 5 December).
// The sequence in panel B and every line length are invented and drawn to the rules above; the page says "timings
// illustrative". The pacing fix's merge date is not drawn.
export const SETTLE_MS = 300;
export const STALE_SECONDS = 5;
export const REPEAT_SECONDS = 2;
export const SESSION = { interrupting: 981, queued: 186 };
export const POLICY_STATUS = "being tested, off by default";

export type Rule = { kinds: string; klass: string; rule: string };
export const RULES: Rule[] = [
  { kinds: "Your moves, your keys, dialogue", klass: "Interrupt", rule: "Cuts what is playing" },
  { kinds: "Notices, callouts, help, target, battle events, pop-ups, status", klass: "Queue", rule: `Waits first in, first out; a newer line of the same kind replaces a waiting one; dropped after ${STALE_SECONDS} s of waiting` },
  { kinds: "Enemy noticed, chase, ambush", klass: "Urgent", rule: "Cuts anything but dialogue; goes first behind it; never goes stale" },
  { kinds: "The same line again within 2 s", klass: "Any", rule: "Said once (not for keys or dialogue)" },
];

/** Times in seconds on panel B's axis (0 to 6). All invented, drawn to the policy's rules. */
export const SEQUENCE = {
  menuMove: { startsAt: 0, cutAt: 0.6 },
  notice1: { kind: "notice", queuedAt: 0.2, startsAt: 1.8, cutAt: 2.6 },
  notice2: { kind: "callout", queuedAt: 0.3, droppedAt: 5.8 },
  urgent: { startsAt: 0.6, endsAt: 1.8 },
  dialogue: [
    { startsAt: 2.6, endsAt: 4.2 },
    { startsAt: 4.2, endsAt: 5.8 },
  ],
};

export const PANEL_A = `Before: five lines sent together to Windows' OneCore voice, only the last heard. After: each waits for the one before to end (a line counts as playing for at least ${SETTLE_MS} ms), all five heard. NVDA and SAPI queue lines themselves and are not paced.`;

export const SEQUENCE_TEXT = `The invented sequence: a menu move plays; a notice and a callout queue (depth 1, 2; different kinds, since a newer line of the same kind would replace the waiting one); “Enemy noticed” cuts the menu move and plays; the notice starts and is cut by a dialogue line; the callout waits past ${STALE_SECONDS} s and is dropped as stale. Line lengths and times are made up. One evening session's transcript counted ${SESSION.interrupting} interrupting and ${SESSION.queued} queued lines.`;

export const CAPTION =
  "Panel A is the shipped lesson: OneCore plays one line at a time, so lines sent in a burst cut each other off until the mod paced them. Panel B is the speech policy, a testing feature that is off by default: three classes of line, who may cut whom, and how long a notice may wait. Its sequence is invented.";

export const DESC = `Panel A: five lines sent at once to Windows' OneCore voice. Before: each replaces the one playing, so only line 5 is heard. After pacing: each line waits for the one before to end, and all five are heard in order. Panel B, the speech policy, a testing feature that is off by default, with an invented sequence: a menu move plays in the interrupt lane; a notice and a callout queue with depth 1 and 2 (different kinds: a newer line of the same kind would replace the waiting one); an urgent Enemy noticed cuts the menu move and plays ahead of the queue; the notice starts, then is cut by a dialogue line; the callout waits more than ${STALE_SECONDS} seconds and is dropped as stale. A repeat of the same line within ${REPEAT_SECONDS} seconds is said once, except keys and dialogue.`;
