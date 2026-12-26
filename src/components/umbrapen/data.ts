// The links, lists and code behind the Umbrapen case study (src/content/projects/umbrapen/index.mdx). Prose stays in
// the MDX. Everything read from the repository is at a fixed commit.
export const REPO = "https://github.com/Sour-Dev-Home/umbrapen";
/** The commit the page's linked tests and excerpt are read from, but for what came with the iPad app (APP_PINNED). */
export const PINNED = "6876db89f0d7170d741bb195410355c1e28347f7";
/** The commit of the window's pencil and of the decision records linked with it. */
export const APP_PINNED = "56483e58fdae5134ee865239d4bead89007da803";
/** The commit that brought the plan for finding the PC again. */
const PLAN_PINNED = "8aaea29f6421e200114cc9f1b2d0c11d2f2aa633";
/** The commit all four counts in "How it's checked" are from. Tests are counted with the skipped ones. */
export const COUNTED = "b1df0b901dd110d0ccd153cdae11ef558e95af1c";
/** The commit that added the tests for missed mutants. */
const MUTANTS = "2e189464334829b3f3b6c2bfbb325a52fdf57014";
export const AT_PINNED = `${REPO}/blob/${PINNED}/`;
const AT_APP = `${REPO}/blob/${APP_PINNED}/`;
/**
 * The commit that brought the website's Astro build, its tests and its release workflow, as "The website" describes them.
 * PLACEHOLDER until that change is merged: put its commit on main here (40 digits), and check the line numbers of the
 * tests. tests/dist/umbrapen.test.ts fails while it says AFTER-MERGE, so the page can't go live without it.
 */
const SITE_PINNED = "COMMIT-AFTER-MERGE";
export const AT_SITE = `${REPO}/blob/${SITE_PINNED}/`;
/** The test behind the Proof line of "The pencil shows the connection". */
export const PENCIL_TEST = `${AT_APP}agent/tests/App.Tests/WindowModelTests.Parts.cs#L216`;

/** The rail's section list: the nav link, and the id the section carries in the MDX. */
export const SECTIONS = [
  { id: "start", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Hard problems", icon: "wrench" },
  { id: "measured", title: "What was measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "limit", title: "Why I nearly stopped", icon: "octagon-x" },
  { id: "website", title: "The website", icon: "monitor" },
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
const NOISE = "agent/tests/Session.Tests/Noise/NoiseHandshakeTests.cs";
const CHANNEL = "agent/tests/Session.Tests/Envelope/SecureChannelTests.cs";
const NOT_GROWING = "faede60e45f8c6f0c0199211deaba5eb06e4e91a";
export const SOURCES = [
  {
    title: "The system",
    links: [
      { text: "ThePencilMovesWithTheConnection", href: PENCIL_TEST },
      { text: "agent/src/App/PencilPlace.cs", href: `${AT_APP}agent/src/App/PencilPlace.cs` },
      { text: "docs/adr/0014-tools-on-the-ipad.md", href: `${AT_APP}docs/adr/0014-tools-on-the-ipad.md` },
      { text: "docs/adr/0018-waiting-for-a-paired-ipad.md", href: `${AT_APP}docs/adr/0018-waiting-for-a-paired-ipad.md` },
      { text: "A_different_secret_or_prologue_is_refused", href: `${AT_PINNED}${NOISE}#L70` },
      { text: "Two_handshakes_with_the_same_secret_share_no_key", href: `${AT_PINNED}${NOISE}#L52` },
      { text: "Changing_any_byte_is_rejected", href: `${AT_PINNED}${CHANNEL}#L50` },
      { text: "A_replayed_packet_opens_once", href: `${AT_PINNED}${CHANNEL}#L16` },
      { text: "Both_sides_match_the_published_vector", href: `${AT_PINNED}${NOISE}#L14` },
    ],
  },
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
    title: "What broke",
    links: [
      { text: "docs/find-the-pc-again.md", href: `${REPO}/blob/${PLAN_PINNED}/docs/find-the-pc-again.md` },
      { text: `Commit ${NOT_GROWING.slice(0, 7)}: Umbrapen may not grow with use`, href: `${REPO}/commit/${NOT_GROWING}` },
    ],
  },
  {
    title: "Why I nearly stopped",
    links: [{ text: "support.apple.com/120123", href: "https://support.apple.com/120123" }],
  },
  {
    title: "The website",
    links: [
      { text: "it refuses dead links, a second h1, a bare email address and a page that it can’t read", href: `${AT_SITE}site/tests/check.test.ts#L127` },
      { text: "it refuses what loads from another address, or what isn’t there", href: `${AT_SITE}site/tests/check.test.ts#L98` },
      { text: "before the release there is no link to a store on any page", href: `${AT_SITE}site/tests/release.test.ts#L26` },
      { text: "the approval comes before the key, and the site’s packages never run beside it", href: `${AT_SITE}site/tests/workflow.test.ts#L41` },
      { text: "docs/adr/0021-the-website-is-built-with-astro.md", href: `${AT_SITE}docs/adr/0021-the-website-is-built-with-astro.md` },
      { text: "site/_headers", href: `${AT_SITE}site/_headers` },
      { text: "docs/website.md", href: `${AT_SITE}docs/website.md` },
    ],
  },
  {
    title: "How it’s checked",
    links: [
      { text: `Commit ${COUNTED.slice(0, 7)}: the counts`, href: `${REPO}/commit/${COUNTED}` },
      { text: `Commit ${MUTANTS.slice(0, 7)}: tests for the missed mutants`, href: `${REPO}/commit/${MUTANTS}` },
      { text: "stryker-mutator.io", href: "https://stryker-mutator.io/docs/stryker-net/introduction/" },
    ],
  },
];
