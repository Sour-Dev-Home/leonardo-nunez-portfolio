// F7, "Anchored to a line, not a timestamp". Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026):
//  - docs/adr/0027-cutscene-descriptions-mapped-by-dialogue-anchors.md (status: proposed, :2): anchors are a scene ID
//    and a line index, which the mod already reads, and they survive video edits and languages (:10); timestamps are
//    rejected, they break on video edits and drift across languages (:48); code owns structure, the model only fills
//    text into slots (:14); the scene-card format is :23-37
//  - docs/adr/0031-in-engine-scene-descriptions-play-on-a-key-never-over-voice.md (status: proposed, :2; proposed
//    2026-12-03, amended 2026-12-04): a summary after the first line's voice or earlier on a key press; details on F3;
//    nothing read automatically over a voiced line; a soft cue on a box where a new description starts; a
//    description is anchored to the line index where its shot begins and stays in effect until the next (:11-37)
//  - flag key 8 (too long, wrong, missing): docs/players/reference/keys-and-speech.md:64 and :102-109; no testing mark
//    now (descriptionFlags is `true`, settings.md:242; it needs sceneDescriptions on)
//  - the reader is behind the setting sceneDescriptions, on by default: docs/players/reference/settings.md:220 (it was
//    "testing, off" at 2ef4a4c). The caption says so, and that ADR 0027 and 0031 are still `status: proposed` (:2 in each).
//    The page says the mod speaks scene-card descriptions (PR #1564).
//  - the fleet ran pass 1 on chapter 1 on 3 December: the page
// The scene name, the line count, and every box's start and end time are invented (the real scene ids and timings are
// not drawn); the "other language" timings are drawn longer in line 3 to make the point, and the figure says so.
export const SCENE = "tavern-02";
export const TIMESTAMP_SECONDS = 42;
export const ANCHOR_LINE = 4;
export const AXIS_SECONDS = 60;
export const STATUS = "on by default; both ADRs are still proposed";

export type Box = { from: number; to: number };
const rows = (pairs: [number, number][]): Box[] => pairs.map(([from, to]) => ({ from, to }));
/** Seconds into the invented scene. */
export const ENGLISH = rows([[0, 6], [8, 16], [18, 28], [34, 44], [46, 52], [54, 60]]);
export const OTHER = rows([[0, 7], [9, 18], [20, 44], [45, 52], [53, 56.5], [57, 60]]);

/** Wide drawing: the axis runs x 130 to 550; phone: x 12 to 308. */
export const xWide = (t: number) => 130 + (420 * t) / AXIS_SECONDS;
export const xPhone = (t: number) => 12 + (296 * t) / AXIS_SECONDS;

export const PLAYBACK = [
  "a summary after the first line's voice, or on a key",
  "details on F3; never spoken over a voiced line",
  "a soft cue on a box where a new description starts",
  "key 8 flags one as too long, wrong or missing",
];

export const CAPTION = `Cutscene descriptions are on by default in the mod, but the two decision records behind them are still proposed. A description is tied to “scene ${SCENE}, line ${ANCHOR_LINE}”, not to “0:42 in the video”, so it plays at the right box even when a video is re-cut or voiced in another language. The scene and its timings are invented. The gpu-fleet page shows how the descriptions are written.`;

export const DESC = `Two video timelines of an invented scene, ${SCENE}: English voice and another language, with six text boxes falling at different times. A description anchored at 0:42 lands in line 4 in English but in line 3 in the other language. A description anchored to line ${ANCHOR_LINE} lands at line ${ANCHOR_LINE} in both. Playback as designed: a summary after the first voice line or on a key, details on F3, never over a voiced line, a soft cue where a new description starts, and a flag key (8) for a description that is too long, wrong or missing.`;

export const LIST = [
  "A summary plays after the first line's voice, or on a key; details on F3.",
  "Never automatically over a voiced line.",
  "A soft cue on a box where a new description starts.",
  "Key 8 flags a description as too long, wrong or missing.",
];

export const BODY = `A description is tied to “scene ${SCENE}, line ${ANCHOR_LINE}”, not to “0:42 in the video”. In the English voice track 0:42 falls in line 4, but in another language the lines run longer and 0:42 falls in line 3. The mod knows the current scene and line, so the line anchor plays at the right box either way. Code owns the structure; a model only fills text into slots. The scene name and the timings are invented, and the other language's are drawn to make the point. Descriptions are on by default, and the two ADRs behind them are still proposed.`;
