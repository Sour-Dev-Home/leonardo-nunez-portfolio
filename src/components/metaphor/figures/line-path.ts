// F2, "One line, from the game to your screen reader". Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026):
//  - the project split and who may touch memory or Windows APIs: the page's Architecture section; docs/adr/0003-thin-hook-layer.md
//  - the shown-line hook reports that the message window shows a line, as its kind and a hash of its label, not its
//    text: src/Metaphor.Hooks/DialogueHooks.cs:68-81 (doc), :102-114 (Observe; the hook is now an "around" one, #1796-era IObserves3Around, still reporting kind, hash and slot numbers, no text). The Dialogue feature turns that into text
//    (IMessageLookup and TextCleaner: src/Metaphor.Features.Dialogue/DialogueAnnouncer.cs:19, :75)
//  - the text cleaner: tags become a word, a placeholder's value or nothing, whitespace squashed:
//    src/Metaphor.Core/Announcements/TextCleaner.cs:10-25 (rules; a "Reworded" step was added, #1974), :54-55 (class summary)
//  - Announcement(Text, Interrupt, Private), a private one spoken but only its length recorded:
//    src/Metaphor.Core/Announcements/Announcer.cs:3-8, :30-33
//  - one announcer interface, never throws, a silent announcer when no backend starts: Announcer.cs:38-47
//  - dev mode also writes transcript.txt (ADR 0004 amended by ADR 0034, which replaced "dev builds"): docs/adr/0004-announcements-and-transcript.md:9-12
//  - backend order NVDA, JAWS, ZoomText, then OneCore, SAPI; three screen readers first; readers that load a DLL by
//    bare name excluded: src/Metaphor.Hooks/PrismSpeech.cs:17-30. Prism v0.18.3 pinned: the page, ADR 0005
//  - the adapter's catch-all and always-call-original: src/Metaphor.Hooks/PassThrough.cs:7-11, :83-86
// Open items settled: the cleaner's real tag-to-word data is not drawn (the example line and its tags are invented,
// and the text says so). Prism itself falls back from screen readers to Windows voices (PrismSpeech.cs:17-19), so the
// figure shows the whole chain and the failure is "no voice starts", not "Prism doesn't start".

export const BACKENDS = ["NVDA", "JAWS", "ZoomText", "OneCore", "SAPI"];
/** How many of the backends, from the start, are screen readers (PrismSpeech.cs:17-30). */
export const SCREEN_READERS = 3;
export const PRISM_VERSION = "v0.18.3";

/** An invented line and its invented tags. */
export const EXAMPLE = {
  raw: "Morning, <NAME>. <PAD 1> to continue",
  spoken: "Morning, Robin. Press A to continue",
};

export const STEPS = [
  "The game calls its own function to show a line.",
  "The PassThrough adapter (Hooks) wraps the call: the original always runs, and an error in the mod's code is caught and logged.",
  `The shown-line hook reports which line the window shows, and the Dialogue feature looks up its text: the invented “${EXAMPLE.raw}”.`,
  `The text cleaner (Core) turns each tag into a word, a placeholder's value, or nothing: “${EXAMPLE.spoken}”. The tags and the line are invented.`,
  "It becomes an Announcement with a kind: text, interrupt or not, private or not. Private text is spoken but only its length is recorded.",
  "The one announcer takes it. It never throws; in dev mode it also writes it to transcript.txt.",
  `The speech chain (Hooks, Prism ${PRISM_VERSION}) tries ${BACKENDS.slice(0, SCREEN_READERS).join(", ")}, then Windows' ${BACKENDS.slice(SCREEN_READERS).join(" and ")} voices, and uses the first that starts.`,
  "The screen reader or voice speaks it.",
];

export const AFTER = "If a hook throws, the error is caught and the game's own function still runs. If no voice starts, the mod stays quiet.";

export const CAPTION =
  "One line's trip, with an invented example line. Only the Hooks project touches the game or Windows. A bug in the mod's code never skips the game's own function, and if no voice starts, the mod stays quiet instead of crashing.";

export const DESC = `A game function call goes through a pass-through adapter in Hooks, which always runs the game's own function and catches any error. The shown-line hook and the Dialogue feature get the line's text, the invented line Morning, NAME, PAD 1 to continue. Core's text cleaner turns tags into a word, a value or nothing, so it becomes Morning, Robin. Press A to continue. It becomes an Announcement with a kind, goes to the one announcer, which never throws and in dev mode also writes transcript.txt, then to the speech chain in Hooks: ${BACKENDS.join(", ")}, first that starts. If none starts, the mod is silent and nothing throws.`;
