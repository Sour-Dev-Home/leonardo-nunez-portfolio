// The links and lists behind the Metaphor case study (concept D, src/content/projects/metaphor-refantazio/index.mdx).
// Prose stays in the MDX; what a component or a test needs as data lives here.

const ORG = "https://github.com/Sour-Dev-Home/";
export const REPO = `${ORG}metaphor-accessibility`;
/**
 * metaphor-accessibility origin/main when the page was rewritten (2026-12-17, a46f2960): every code and test link the
 * page adds is pinned to it, and the files they name are listed in tests/dist/metaphor-proof-files.json with their line
 * counts at this commit (`node scripts/check-proof-files.mjs <clone> metaphor` re-checks them against a local clone).
 */
export const PINNED = "a46f296";
export const AT_PINNED = `${REPO}/blob/${PINNED}/`;
/** The commit the page's links were pinned to before this layout (2ef4a4c). Those links stay as they were. */
const OLD = `${REPO}/blob/2ef4a4c/`;
const ADRS = `${OLD}docs/adr/`;

/** The rail's section list: the nav link, and the id the section carries in the MDX. A test keeps them equal. */
export const SECTIONS = [
  { id: "start", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Five hard problems", icon: "wrench" },
  { id: "measured", title: "What I measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "checked", title: "How it’s checked", icon: "list-checks" },
  { id: "tradeoffs", title: "Trade-offs", icon: "scale" },
  { id: "next", title: "What’s next", icon: "signpost" },
] as const;

export const RAIL_LEAD = "A mod that speaks Metaphor: ReFantazio through a screen reader, with sound cues to find the way, so blind players can play it.";

/** The icon-only links under the nav. Each has an aria-label. */
export const RAIL_LINKS = [
  { label: "Code on GitHub", href: REPO, icon: "github", set: "brand" },
  { label: "Releases", href: `${REPO}/releases`, icon: "tag", set: "lucide" },
  { label: "Decision records", href: `${REPO}/tree/2ef4a4c/docs/adr`, icon: "scale", set: "lucide" },
] as const;

/** The game to the player's ears, in the order the data travels (README.md and docs/coding-standards.md rule 14). */
export const FLOW = [
  { icon: "gamepad-2", name: "The game", what: "Runs as it is. The mod loads into it through Reloaded-II." },
  { icon: "cpu", name: "Metaphor.Hooks", what: "The only project that touches game memory. It hooks the functions that show text and raises events." },
  { icon: "layers", name: "Five feature libraries", what: "Dialogue, Menus, Field, Battle and Updates decide what to say. They never depend on each other." },
  { icon: "headphones", name: "One announcer, then Prism", what: "Every feature speaks through one announcer. Prism hands the text to the screen reader." },
] as const;

export interface SourceGroup {
  title: string;
  links: { text: string; href: string }[];
}

const adr = (n: string, slug: string) => ({ text: `ADR ${n}`, href: `${ADRS}${n}-${slug}.md` });
const pr = (n: number) => ({ text: `PR #${n}`, href: `${REPO}/pull/${n}` });
const issue = (n: number, text: string) => ({ text: `Issue #${n}, ${text}`, href: `${REPO}/issues/${n}` });
const at = (text: string, path: string, lines?: string) => ({ text, href: `${AT_PINNED}${path}${lines ? `#${lines}` : ""}` });

/**
 * Every source the case study cites, by the section it supports. The page shows them in one closed list. The links the
 * page had before this layout (tests/dist/metaphor-links.json) all stay, each in the group of the section that
 * cites it; each appears once.
 */
export const SOURCES: SourceGroup[] = [
  {
    title: "Overall",
    links: [
      { text: "metaphor-accessibility on GitHub (code GPL-3.0, docs CC BY 4.0)", href: REPO },
      { text: "Releases", href: `${REPO}/releases` },
      { text: "Decision records on GitHub", href: `${REPO}/tree/2ef4a4c/docs/adr` },
      at("README: the status, the notice and the licences", "README.md"),
      at("Player docs: install the mod, by ear", "docs/players/how-to/install-the-mod.md"),
    ],
  },
  {
    title: "Why and who",
    links: [
      at("Survey: no built-in screen-reader support", "docs/raw-sources/game-builtin-accessibility-2026-11-15.md"),
      adr("0002", "analysis-methods-under-denuvo"),
    ],
  },
  {
    title: "How a hook is found",
    links: [{ text: "The playbook for adding a hook", href: `${OLD}docs/contributors/how-to/add-a-hook.md` }],
  },
  {
    title: "The system",
    links: [
      adr("0003", "thin-hook-layer"),
      { text: "The coding standards, with the 21 architecture rules (a46f296)", href: `${AT_PINNED}docs/coding-standards.md` },
      { text: "The coding standards (2ef4a4c)", href: `${OLD}docs/coding-standards.md` },
      adr("0006", "hooks-through-reloaded-shared-hooks"),
      adr("0004", "announcements-and-transcript"),
      { text: "Prism, the speech library", href: "https://github.com/ethindp/prism" },
      adr("0005", "prism-speech-backend"),
      adr("0033", "sampled-cues-from-free-licensed-sets"),
      pr(1655),
      adr("0030", "designed-timbres-from-the-navsounds-generator"),
    ],
  },
  {
    title: "A game that was never meant to be modded",
    links: [
      at("HookPlanner.cs, the exactly-once rule", "src/Metaphor.Core/HookPlanner.cs", "L113-L137"),
      at("Test: no match and two matches are skipped", "tests/Metaphor.Core.Tests/HookPlannerTests.cs", "L50-L58"),
      at("Test: a failed install doesn’t stop the others", "tests/Metaphor.Core.Tests/HookInstallationTests.cs", "L135-L161"),
    ],
  },
  {
    title: "One voice, and no line lost",
    links: [at("Test: a burst of five queued lines is heard in order", "tests/Metaphor.Core.Tests/Announcements/PacedBackendTests.cs", "L26-L45")],
  },
  {
    title: "Finding the way by ear",
    links: [
      pr(667),
      at("Test: the beep’s pan follows the bearing", "tests/Metaphor.Features.Field.Tests/BeaconTests.cs", "L24-L31"),
      at("Test: pitch is high ahead and low behind", "tests/Metaphor.Features.Field.Tests/BeaconTests.cs", "L51-L58"),
      at("Test: pulses come faster as the target nears", "tests/Metaphor.Features.Field.Tests/BeaconTests.cs", "L60-L68"),
    ],
  },
  {
    title: "Testing guidance without a player",
    links: [
      issue(1871, "the virtual walk"),
      pr(1899),
      at("Test: the golden walks reach their targets", "tests/Metaphor.Settings.Tests/FieldWalk/FieldWalkPlayerTests.cs", "L14-L25"),
      at("Test: with the guidance broken the player fails and the summary says why", "tests/Metaphor.Settings.Tests/FieldWalk/FieldWalkPlayerTests.cs", "L36-L51"),
    ],
  },
  {
    title: "Every menu screen needs a voice",
    links: [
      adr("0023", "menus-speak-on-focus-with-repeat-and-detail-keys"),
      at("Screen census: every screen class and how far the mod speaks it", "docs/contributors/reference/screen-census.md"),
      at("Test: every screen class a feature speaks is in the census", "tests/Metaphor.Features.Menus.Tests/ScreenCensusTests.cs", "L20-L27"),
    ],
  },
  {
    title: "What a player gets",
    links: [
      at("Keys and what the mod speaks", "docs/players/reference/keys-and-speech.md"),
      pr(689),
      pr(1314),
      pr(1185),
      pr(1116),
      pr(407),
    ],
  },
  {
    title: "What I measured",
    links: [
      pr(797),
      pr(344),
      pr(805),
      at("Finding: the enemy tables", "docs/findings/enemy-tables-affinities-exp-drops.md"),
      at("Finding: the minimap converts map points to the world", "docs/findings/minimap-data-converts-map-points-to-world.md"),
    ],
  },
  {
    title: "What broke",
    links: [pr(1248), pr(1310), pr(1050), pr(1055)],
  },
  {
    title: "How it’s checked",
    links: [
      { text: "scripts/check.sh, the one check script", href: `${OLD}scripts/check.sh` },
      adr("0008", "ci-fast-path-and-windows-gate"),
      at("The ruleset: the five required checks", ".github/rulesets/main.json"),
      { text: "The contributing guide, with the security-review stamp", href: `${OLD}.github/CONTRIBUTING.md` },
      pr(356),
      { text: "The agent workflow", href: `${OLD}docs/agents/workflow.md` },
      at("The standard brief: at most 3 agents, one issue each", "docs/agents/brief.md"),
      pr(1044),
      pr(785),
      adr("0015", "property-tests-not-fuzzing"),
    ],
  },
  {
    title: "Trade-offs",
    links: [adr("0017", "ship-unsigned-sign-later-with-signpath"), adr("0019", "sound-cues-generated-and-played-through-winmm")],
  },
  {
    title: "What’s next",
    links: [
      { text: "Release v0.1.1", href: `${REPO}/releases/tag/v0.1.1` },
      { text: "Release v0.1.0", href: `${REPO}/releases/tag/v0.1.0` },
      issue(546, "the chapter 1 tracker"),
      issue(627, "the start-to-finish run by ear"),
      adr("0016", "release-by-chapter"),
      adr("0031", "in-engine-scene-descriptions-play-on-a-key-never-over-voice"),
      adr("0032", "hrtf-by-our-own-convolution-with-the-mit-kemar-set"),
      pr(1476),
      pr(1564),
      issue(309, "the setup for a human collaborator"),
    ],
  },
];
