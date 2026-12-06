// The cutscene description pipeline, one station at a time: how a recorded playthrough becomes a description a blind
// player hears, for the Metaphor: ReFantazio accessibility mod. Ported from the gpu-fleet session's pipeline explainer
// (handed over on 5 December 2026). Every example below is invented: a tavern, a knight, a hooded woman called Mara,
// a courier and a market square. Never swap in real dialogue, script-table text or descriptions made from footage
// (gpu-fleet ADR 0081).
//
// The numbers change. They all live here, dated AS_OF, and the page shows that date.

export const AS_OF = "5 December 2026";

/** Who does a station's work: code, me, or code proposing and me deciding. */
export type Who = "code" | "me" | "both";
/** How far a station is built. "merge": built and reviewed on the pass 2 v2 branch, not on main yet. */
export type Built = "built" | "merge" | "part" | "none";
/** Which animated example a station shows (PipelineScene.astro). */
export type Scene = "film" | "wave" | "cut" | "fleet" | "bible" | "names" | "choice" | "write" | "listen" | "card" | "game";

export interface Station {
  name: string;
  who: Who;
  built: Built;
  /** Who does it, in words. */
  by: string;
  what: string;
  in: string;
  /** A short example of the output file. Invented. */
  out: string;
  scene: Scene;
  /** Everything the animation shows, in words: the scene is decorative (aria-hidden), so this is what a screen
   *  reader gets instead. */
  shows: string;
}

export const WHO_LABEL: Record<Who, string> = { code: "code runs it", me: "I decide", both: "code proposes, I decide" };
export const BUILT_LABEL: Record<Built, string> = {
  built: "built",
  merge: "built, awaiting merge",
  part: "partly built",
  none: "not built yet",
};

export const STATIONS: Station[] = [
  {
    name: "Footage",
    who: "me",
    built: "built",
    by: "Me, once per chapter (the tables once per game)",
    what: "A recorded playthrough of the chapter goes into the footage folder, which never leaves my PC. The mod's repo exports the script table (every line and its speaker) and the game's event data (who stands where, where the camera is).",
    in: "A long playthrough video",
    out: "playthrough.mkv\nscript-table.jsonl   29,752 lines\nevt-timeline.jsonl   783 events parsed",
    scene: "film",
    shows: "A strip of film frames, hours long, beside two tables exported from the game: the script table and the event data.",
  },
  {
    name: "Scene borders",
    who: "both",
    built: "built",
    by: "Code proposes, I confirm each scene",
    what: "fleet-segment transcribes the audio and matches it to the script table, so each scene's start and end fall where its first and last lines are heard. I confirm or nudge every border in fleet-review.",
    in: "Video and script table",
    out: '{"scene":"ch1-s002","kind":"evt",\n "start":100.0,"end":115.0}\nlines matched: 2, score 0.90',
    scene: "wave",
    shows: "An audio waveform with two script lines pinned to it, and the scene's start at 100.0 s and end at 115.0 s marked around them, waiting for my confirmation.",
  },
  {
    name: "Shots",
    who: "code",
    built: "built",
    by: "Code",
    what: "fleet-segment shots finds the camera cuts inside each confirmed scene and writes one small clip per shot, named by its hash, plus a manifest.",
    in: "Confirmed borders",
    out: "shot piece start   length file\n001  1     0.000   2.000  shots/3f9a….mp4\n002  1     2.000   2.000  shots/b71c….mp4\n003  1     4.000   2.500  shots/0d4e….mp4",
    scene: "cut",
    shows: "One scene split at each camera cut into five shot clips.",
  },
  {
    name: "Pass 1",
    who: "code",
    built: "part",
    by: "Code, on the fleet",
    what: "Every shot goes to a vision model on one of the workers cleared for footage (my PC, my laptop or Colab) and comes back as a structured observation. Today I enqueue, watch and fetch by command; a runner will turn that into one button.",
    in: "Shot clips",
    out: '{"setting":"a market square",\n "people":[{"appearance":"a courier\n   in a red scarf","position":"left",\n   "doing":"waiting"}],\n "camera":"wide","confidence":"high"}',
    scene: "fleet",
    shows: "Shot clips flying out to three workers, the PC, the laptop and Colab, and an observation coming back: a market square, a wide shot.",
  },
  {
    name: "Story bible",
    who: "both",
    built: "merge",
    by: "Code describes, I place and confirm",
    what: "Code finds each speaker's candidate shots and locates about 90% of them from the event data; the local model describes a crop of just that person. A speaker code can't locate gets a place-me card, and I click them once. I check every card and confirm it.",
    in: "Script table, event data, frames",
    out: '{"id":"char-03","label":"the hooded woman",\n "full":"A woman in a dark hooded cloak,\n   a lantern at her belt.",\n "speaker":"Mara","appearances":[...]}',
    scene: "bible",
    shows: "Two people in a frame. A crop box drawn from the event data closes on the hooded woman, and her card reads: a woman in a dark hooded cloak, a lantern at her belt. I confirm it.",
  },
  {
    name: "Names",
    who: "me",
    built: "none",
    by: "Me, once for the whole game",
    what: "I decide when the player learns each name, so a description never uses a name the player hasn't heard yet. A names page will propose the moment; I decide once per character.",
    in: "Script table",
    out: 'Mara: "the hooded woman" until s004 line 3,\n      her name from then on',
    scene: "names",
    shows: 'The dialogue box over five scenes: the speaker is "???" for three of them, then "Mara". Descriptions say "the hooded woman" before scene 4 and "Mara" from then on.',
  },
  {
    name: "Choices",
    who: "me",
    built: "merge",
    by: "Me",
    what: "I mark where the player answers a question, so the description before it gives the context needed to choose, and nothing interrupts the options.",
    in: "A scene's lines",
    out: "ch1-s009 line 12: a choice, 2 answers",
    scene: "choice",
    shows: 'A question, "Will you come with us?", with two answers, "I\'ll come." and "Not yet." I mark it, so the context plays before the answers.',
  },
  {
    name: "Pass 2",
    who: "code",
    built: "none",
    by: "Code, on my GPU (next to build)",
    what: "A runner will write each scene's texts from pass 1, the dialogue and the bible: an orientation, descriptions between lines, choice context, movie cards and recaps, each with an importance.",
    in: "Pass 1 observations, dialogue, bible",
    out: '{"type":"orientation","importance":"essential",\n "brief":"Night. A crowded tavern."}\n{"type":"between","after":3,\n "brief":"A hooded woman sits down across\n   from him."}',
    scene: "write",
    shows: 'Typed entries being written: an essential orientation, "Night. A crowded tavern. The knight sits alone."; between lines 3 and 4, "A hooded woman sits down across from him."; and on request, "She slides a sealed letter across."',
  },
  {
    name: "Review",
    who: "me",
    built: "merge",
    by: "Me",
    what: "On the pass 2 page and in the listening room, which speaks each text over the scene's video at its place. I confirm every scene's texts, the importance on the reference scenes, and verdicts on a sample.",
    in: "Pass 2 texts, per scene",
    out: "ch1-s002  texts reviewed\n          importance confirmed\n          no entry marked wrong",
    scene: "listen",
    shows: 'The listening room: a video with a timeline, three description marks on it, and "A hooded woman sits down" spoken at its place. The texts are marked reviewed.',
  },
  {
    name: "Scene card",
    who: "code",
    built: "merge",
    by: "Code",
    what: "The export writes a scene card only for a scene reviewed on its current texts. An unreviewed or stale scene is refused, with the reason, so nothing unchecked reaches a player.",
    in: "Reviewed pass 2 texts",
    out: '{"schema":"scene-card-v2",\n "scene":"ch1-s002",\n "entries":[ ... 7 texts ... ]}',
    scene: "card",
    shows: "A scene card for ch1-s002 goes to the export: a reviewed scene is written, a stale one is refused.",
  },
  {
    name: "In game",
    who: "code",
    built: "part",
    by: "The mod; blind testers set the defaults",
    what: "The mod reads the cards and speaks them at the right moments. A listening round with blind players on 5 to 10 reference scenes will decide what plays by itself and what waits for a key.",
    in: "Scene cards",
    out: '♪ tone  "A hooded woman sits down across from him."\n(the box holds until it ends)',
    scene: "game",
    shows: 'The knight in a tavern says "…and nobody comes here by accident." A hooded woman appears; a tone plays, then "A hooded woman sits down across from him."',
  },
];

/** Chapter 1's opening, stage by stage. */
export const PROGRESS: { stage: string; done: number; of: number; text?: string }[] = [
  { stage: "Scenes found", done: 8, of: 8 },
  { stage: "Borders confirmed", done: 5, of: 8 },
  { stage: "Described by pass 1", done: 5, of: 8 },
  { stage: "Story bible confirmed", done: 1, of: 1, text: "yes, 9 characters" },
  { stage: "Pass 2 texts", done: 0, of: 8 },
  { stage: "Scene cards", done: 0, of: 8 },
];

export const GAME = { scenes: "about 1,096", lines: "29,752", eventsParsed: 783, speakersLocated: "about 90%" };

/** What stays mine at full scale: reviewing, not writing. */
export const MANUAL: { part: string; often: string; shrinks: string }[] = [
  { part: "Find and record playthrough footage", often: "Per chapter", shrinks: "It doesn't: it is the input" },
  { part: "Confirm scene borders", often: "Per scene, about 1,096", shrinks: "I check proposals instead of marking from scratch" },
  { part: "Name decisions", often: "Once for the game", shrinks: "Easier once the exporter adds the name shown in the box" },
  { part: "Story bible: place-me clicks, check, confirm", often: "Per chapter", shrinks: "Confirmed characters carry into later chapters" },
  { part: "Mark choices", often: "Per choice", shrinks: "Small already" },
  { part: "Review pass 2 texts and importance", often: "Per scene; importance on reference scenes", shrinks: "Importance review drops once the model agrees with me often enough" },
  { part: "Blind listening feedback", often: "Once, then now and then", shrinks: "Needs other people, not me" },
];

/** Next to build, in order, and what each waits on or unlocks. */
export const NEXT: { item: string; note: string }[] = [
  { item: "Pass 2 v2 merged to main, after a fix round from its final review", note: "waits on my approval" },
  { item: "The pass 2 runner", note: "the missing link to the first scene card" },
  { item: "The names page", note: "waits on my sign-off on the plan" },
  { item: "One-button pass 1", note: "waits on my review of its IAM plan" },
  { item: "Chapter 1's opening, end to end", note: "the first scene card a player can hear" },
];

/** The figure's whole state is which station is showing. */
export interface PipelineView {
  station: number;
  /** How much of the rail is filled, 0 to 1. */
  filled: number;
}

export function viewAt(station: number): PipelineView {
  const n = STATIONS.length;
  const i = ((station % n) + n) % n;
  return { station: i, filled: i / (n - 1) };
}

/** The line a station's notes open with, which the storyboard checks word for word. */
export function headingFor(i: number): string {
  return `${i + 1}. ${STATIONS[i].name}`;
}
