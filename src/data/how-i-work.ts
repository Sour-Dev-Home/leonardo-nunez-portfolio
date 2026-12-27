// The words, the evidence and the two counts of "How I work" on Home (src/components/HowIWork.tsx).

/** The change that the story tells, merged on 26 December 2026. */
export const HOW_PULL_REQUEST = "https://github.com/Sour-Dev-Home/umbrapen/pull/140";

/**
 * Counted on 26 December 2026. Days: the last runs of new random days on each version of the change, 370 + 379 + 396 + 112.
 * Planted mistakes: those of the last full round, of which the simulated days alone caught 9 and other tests the rest.
 */
export const HOW_COUNTS = { days: "1,257", planted: 11, caughtByDays: 9 } as const;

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
    measured: `${HOW_COUNTS.days} simulated days. Of ${HOW_COUNTS.planted} planted mistakes they caught ${HOW_COUNTS.caughtByDays}, and other tests the rest.`,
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
    text: "Separate AI reviewers that hadn’t written the code found more ways to lose the click. Those were fixed before the merge. Windows’ lock itself is only imitated so far.",
  },
];

export const HOW_SPLIT = [
  { who: "What’s mine", what: "The questions, the decisions, trying it on real devices, the final yes." },
  { who: "What the agents do", what: "Most of the typing, and much of the checking." },
] as const;
