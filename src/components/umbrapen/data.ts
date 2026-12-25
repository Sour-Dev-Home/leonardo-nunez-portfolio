// The links, lists and code behind the Umbrapen case study (src/content/projects/umbrapen/index.mdx). Prose stays in
// the MDX. Everything read from the repository is at one commit.
export const REPO = "https://github.com/Sour-Dev-Home/umbrapen";
/** The commit the page's linked tests and excerpt are read from. */
export const PINNED = "6876db89f0d7170d741bb195410355c1e28347f7";
/** The commit the counts in "How it's checked" are from: the one that added the tests for missed mutants. */
export const COUNTED = "2e189464334829b3f3b6c2bfbb325a52fdf57014";
export const AT_PINNED = `${REPO}/blob/${PINNED}/`;

/** The rail's section list: the nav link, and the id the section carries in the MDX. */
export const SECTIONS = [
  { id: "start", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Hard problems", icon: "wrench" },
  { id: "measured", title: "What was measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "limit", title: "Why I nearly stopped", icon: "octagon-x" },
  { id: "checked", title: "How it’s checked", icon: "list-checks" },
  { id: "tradeoffs", title: "Paths I didn’t take", icon: "scale" },
] as const;

/** The line under the name, in the header. */
export const RAIL_LEAD =
  "My iPad already had a good pen. Windows just couldn’t see it. Umbrapen passes the Apple Pencil on as a real pen, so a drawing app gets pressure instead of a mouse.";

export const RAIL_LINKS = [{ label: "Repository on GitHub", href: REPO, icon: "github", set: "brand" }] as const;

const FOLLOWER = "agent/src/Core/Pen/StrokeFollower.cs";
export const SNIPPET = {
  file: "StrokeFollower.cs",
  href: `${AT_PINNED}${FOLLOWER}#L108-L118`,
  code: `var silentUs = nowUs - _lastFrameUs;
if (silentUs >= RangeTimeoutUs)
{
    // Before a raise that is still owed: when that keeps failing, this may work.
    Leave();
    return;
}

Settle();
if (silentUs >= ContactTimeoutUs)
    Raise();`,
};

const PAIRING = "agent/tests/Session.Tests/Pairing/PairingTests.cs";
const STROKE = "agent/tests/Core.Tests/Pen/StrokeFollowerTests.cs";
const CONNECTION = "agent/tests/App.Tests/ConnectionTests.cs";
export const SOURCES = [
  {
    title: "Hard problems",
    links: [
      { text: "Of_two_devices_with_one_code_only_the_first_pairs", href: `${AT_PINNED}${PAIRING}#L233` },
      { text: "A_pairing_session_never_reaches_the_pen", href: `${AT_PINNED}${PAIRING}#L88` },
      { text: "docs/adr/0011-security-model-noise-pairing-and-limits.md", href: `${AT_PINNED}docs/adr/0011-security-model-noise-pairing-and-limits.md` },
      { text: "docs/adr/0012-when-and-where-the-agent-listens.md", href: `${AT_PINNED}docs/adr/0012-when-and-where-the-agent-listens.md` },
      { text: FOLLOWER, href: `${AT_PINNED}${FOLLOWER}#L108-L118` },
      { text: "Without_frames_the_pen_rises_after_100_ms_and_leaves_after_250_ms", href: `${AT_PINNED}${STROKE}#L198` },
      { text: "A_pen_held_still_for_5_s_is_not_raised", href: `${AT_PINNED}${STROKE}#L213` },
      { text: "Without_one_private_network_nothing_listens", href: `${AT_PINNED}${CONNECTION}#L70` },
    ],
  },
  {
    title: "Why I nearly stopped",
    links: [{ text: "support.apple.com/120123", href: "https://support.apple.com/120123" }],
  },
  {
    title: "How it’s checked",
    links: [
      { text: `Commit ${COUNTED.slice(0, 7)}`, href: `${REPO}/commit/${COUNTED}` },
      { text: "stryker-mutator.io", href: "https://stryker-mutator.io/docs/stryker-net/introduction/" },
    ],
  },
];
