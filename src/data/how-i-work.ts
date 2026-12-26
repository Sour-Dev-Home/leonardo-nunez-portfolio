// The words, the evidence and the two counts of "How I work" on Home (src/components/HowIWork.tsx).

/**
 * PLACEHOLDER until the change is merged: put the pull request's number here, and nowhere else.
 * tests/dist/home.test.ts fails while it says AFTER-MERGE, so the page can't go live without it.
 */
export const HOW_PULL_REQUEST = "https://github.com/Sour-Dev-Home/umbrapen/pull/NUMBER-AFTER-MERGE";

/** Counted on 26 December 2026, before the merge. Count again at the merged commit. */
export const HOW_COUNTS = { days: 998, plantedMistakes: 27 } as const;

/** The test of step 4, by its real name: agent/tests/App.Tests/WaitingTests.cs in the Umbrapen repository. */
export const HOW_TEST = "Right_after_unlocking_with_the_port_still_open_the_click_is_not_forgotten";

export const HOW_STEPS: readonly { title: string; text: string; measured?: string }[] = [
  {
    title: "The question",
    text: "What happens to Umbrapen on a bad day: the PC locks, the Wi-Fi drops, the program crashes in the middle of saving?",
  },
  {
    title: "The decision",
    text: "I asked which simulations were worth building, and picked whole simulated days of use over more single tests. They cost more to build, but find problems nobody thought to look for.",
    measured: `${HOW_COUNTS.days} simulated days so far. ${HOW_COUNTS.plantedMistakes} planted mistakes, all caught.`,
  },
  {
    title: "What it found",
    text: "Click “Connect iPad” within a second of unlocking the PC, and the click could get lost. No message, no connection.",
  },
  {
    title: "The fix",
    text: "First a test that failed because of the mistake, then the fix. That sequence now runs with every full check.",
  },
  {
    title: "The second look",
    text: "A separate AI reviewer that hadn’t written the code checked it before it was merged.",
  },
];

export const HOW_SPLIT = [
  { who: "What’s mine", what: "The questions, the decisions, trying it on real devices, the final yes." },
  { who: "What the agents do", what: "Most of the typing, and much of the checking." },
] as const;
