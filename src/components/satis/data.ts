// The links and lists behind the satisfactory-dash case study (concept D, src/content/projects/satisfactory-dash/
// index.mdx). Prose stays in the MDX; what a component or a test needs as data lives here.

const ORG = "https://github.com/Sour-Dev-Home/";
export const REPO = `${ORG}satisfactory-dash`;
export const MOD = `${ORG}satisfactory-dash-mod`;
/**
 * satisfactory-dash origin/main when the page was written (2026-12-17): every code and test link the page adds is
 * pinned to it, and the proof files are listed in tests/dist/satisfactory-proof-files.json with their line counts at
 * this commit (`node scripts/check-proof-files.mjs` re-checks them against a local clone).
 */
export const PINNED = "afa3954";
export const AT_PINNED = `${REPO}/blob/${PINNED}/`;
/** The decision records and docs the page cited before this layout (they track main); new links use AT_PINNED. */
const MAIN = `${REPO}/blob/main/`;
const ADRS = `${MAIN}docs-vault/wiki/decisions/`;

/** The rail's section list: the nav link, and the id the section carries in the MDX. A test keeps them equal. */
export const SECTIONS = [
  { id: "start", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Six hard problems", icon: "wrench" },
  { id: "measured", title: "What I measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "checked", title: "How it’s checked", icon: "list-checks" },
  { id: "tradeoffs", title: "Trade-offs", icon: "scale" },
  { id: "built", title: "How it was built", icon: "users-round" },
] as const;

export const RAIL_LEAD = "A dashboard for a Satisfactory server that traces a backed-up machine to the belt capping it, fed by its own server mod.";

/** The icon-only links under the nav. Each has an aria-label. */
export const RAIL_LINKS = [
  { label: "Code on GitHub", href: REPO, icon: "github", set: "brand" },
  { label: "Open the demo", href: "https://demo.satis-manager.com", icon: "monitor", set: "lucide" },
  { label: "Decision records", href: `${ADRS}README.md`, icon: "scale", set: "lucide" },
] as const;

/** Game server to dashboard, in the order the data travels. */
export const FLOW = [
  { icon: "gamepad-2", name: "The game server", what: "A Satisfactory dedicated server. It only answers on the machine that runs it." },
  { icon: "cpu", name: "SatisDashAgent, a mod", what: "Runs inside the server, reads the game and pushes snapshots out over HTTPS, oldest first. Nothing connects in." },
  { icon: "cloud", name: "The backend on AWS", what: "A small ECS Fargate task and an RDS PostgreSQL database, behind an outbound-only Cloudflare tunnel." },
  { icon: "monitor", name: "The dashboard", what: "A React app on Cloudflare Workers, reading the backend." },
] as const;

export interface SourceGroup {
  title: string;
  links: { text: string; href: string }[];
}

const adr = (n: string, slug: string) => ({ text: `ADR-${n}`, href: `${ADRS}${n}-${slug}.md` });
const pr = (n: number) => ({ text: `PR #${n}`, href: `${REPO}/pull/${n}` });
const modPr = (n: number) => ({ text: `Mod PR #${n}`, href: `${MOD}/pull/${n}` });
const file = (text: string, path: string) => ({ text, href: `${MAIN}${path}` });
const test = (text: string, path: string, lines: string) => ({ text, href: `${AT_PINNED}${path}#${lines}` });

/**
 * Every source the case study cites, by the section it supports. The page shows them in one closed list. The
 * links the page had before this layout (tests/dist/satisfactory-links.json) all stay.
 */
export const SOURCES: SourceGroup[] = [
  {
    title: "Overall",
    links: [
      { text: "satisfactory-dash on GitHub", href: REPO },
      { text: "The mod, satisfactory-dash-mod, on GitHub", href: MOD },
      { text: "The running site, satis-manager.com", href: "https://satis-manager.com" },
      { text: "The public demo", href: "https://demo.satis-manager.com" },
      { text: "lanes, the tool that ran most of the build", href: `${ORG}lanes` },
      { text: "Decision records on GitHub", href: `${REPO}/tree/main/docs-vault/wiki/decisions` },
      { text: "Decision records, with the index", href: `${ADRS}README.md` },
    ],
  },
  {
    title: "What it does",
    links: [
      adr("0023", "live-map"),
      pr(718),
      pr(576),
      pr(582),
      pr(666),
      pr(670),
      adr("0036", "metrics-page"),
      adr("0056", "metrics-page-build"),
      pr(665),
      pr(667),
      pr(717),
      pr(719),
      pr(720),
      file("Metrics page colours (index.css)", "frontend/src/index.css"),
      pr(556),
      pr(564),
      pr(569),
    ],
  },
  {
    title: "The system",
    links: [
      adr("0031", "edge-agent"),
      adr("0034", "backend-on-aws"),
      adr("0066", "mod-only-retire-node-agent-and-direct-poll"),
      file("Pairing request contract (pairing.ts)", "packages/shared/src/pairing.ts"),
      { text: "Pair a server (satis-manager.com/pair)", href: "https://satis-manager.com/pair" },
    ],
  },
  {
    title: "Finding the bottleneck",
    links: [
      adr("0048", "bottleneck-finder"),
      pr(570),
      pr(575),
      pr(578),
      pr(581),
      test("Test: the cut names the lowest-capacity conveyor", "backend/src/modules/telemetry/services/bottleneckFinder.test.ts", "L272-L278"),
      test("Test: a generated factory ten times the size", "backend/src/modules/telemetry/services/bottleneckFinder.test.ts", "L538-L549"),
    ],
  },
  {
    title: "The production planner",
    links: [
      adr("0050", "production-planner"),
      adr("0055", "planner-logical-factories"),
      adr("0059", "planner-orthogonal-routing"),
      pr(669),
      pr(672),
      pr(677),
      pr(690),
      pr(695),
      pr(696),
      pr(698),
      pr(701),
      pr(711),
      pr(712),
      pr(714),
      pr(716),
      test("Test: a group split over seven products is shared", "backend/src/modules/telemetry/services/factoryReduction.test.ts", "L261-L273"),
      test("Test: a graph of over 2,000 groups reduces within budget", "backend/src/modules/telemetry/services/factoryReduction.test.ts", "L634-L651"),
    ],
  },
  {
    title: "How data gets in",
    links: [
      { text: "Issue #425, the health check", href: `${REPO}/issues/425` },
      file("DataAge.tsx, the stale marker", "frontend/src/components/DataAge.tsx"),
      { text: "Pusher.h, the mod's queue and backoff", href: `${MOD}/blob/main/mod/SatisDashAgent/Source/SatisDashCore/Public/SatisDash/Pusher.h` },
      test("Test: the ECS health check never asks for the database", "infra/aws/tests/static.test.mjs", "L176-L188"),
    ],
  },
  {
    title: "The move to AWS",
    links: [
      file("AWS runbook, with the five-step cutover", "docs-vault/wiki/runbooks/aws.md"),
      { text: "Issue #217, the move as it went", href: `${REPO}/issues/217` },
      adr("0035", "backups-off-aws"),
      file("Budget alarm (variables.tf)", "infra/aws/variables.tf"),
      file("ECS task and health check (ecs.tf)", "infra/aws/ecs.tf"),
      test("Test: no NAT gateway and no inbound rule on the task", "infra/aws/tests/static.test.mjs", "L69-L75"),
      test("Runbook step 3: compare each table’s row count, stop on a mismatch", "docs-vault/wiki/runbooks/aws.md", "L520-L525"),
      test("Test: the restore check fails on a missing table", "scripts/restore-check.test.mjs", "L30-L34"),
    ],
  },
  {
    title: "Deploys with no downtime",
    links: [
      adr("0049", "automated-staged-deploys"),
      adr("0054", "deploy-uptime"),
      pr(585),
      pr(598),
      pr(599),
      pr(601),
      pr(602),
      pr(604),
      pr(605),
      pr(643),
      pr(647),
      pr(652),
      pr(653),
      pr(705),
      pr(706),
      { text: "Issue #600, the overlap rollout and its production check", href: `${REPO}/issues/600` },
      test("leaderLock.ts, the advisory-lock election", "backend/src/platform/db/leaderLock.ts", "L160-L174"),
      test("Test: one leader among two, and a takeover within one interval", "backend/src/platform/db/leaderLock.db.test.ts", "L68-L92"),
    ],
  },
  {
    title: "Moving the agent into the game",
    links: [
      adr("0039", "mod-as-end-state-research"),
      adr("0042", "build-the-mod"),
      adr("0058", "native-readers-remove-frm"),
      { text: "ADR-0058 at the pinned commit, with the tick-cost run", href: `${AT_PINNED}docs-vault/wiki/decisions/0058-native-readers-remove-frm.md#L445-L449` },
      modPr(6),
      modPr(7),
      modPr(8),
      modPr(9),
      modPr(14),
      modPr(15),
      modPr(16),
      modPr(18),
      modPr(28),
      modPr(29),
      modPr(87),
      modPr(93),
      modPr(94),
      modPr(95),
      { text: "Mod release 0.2.0", href: `${MOD}/releases/tag/v0.2.0` },
      { text: "Mod 0.3.0 release notes", href: `${MOD}/blob/main/docs/releases/0.3.0.md` },
      { text: "Mod end-to-end checklist", href: `${MOD}/blob/main/docs/e2e-checklist.md` },
      pr(873),
      pr(875),
      pr(876),
      pr(877),
      pr(881),
      pr(882),
      pr(883),
    ],
  },
  {
    title: "How it’s checked",
    links: [
      { text: "Issue #561, the supply-chain list", href: `${REPO}/issues/561` },
      pr(563),
      pr(565),
      pr(566),
      pr(607),
      pr(640),
      pr(704),
      file("static.test.mjs, the infrastructure checks", "infra/aws/tests/static.test.mjs"),
      file("Dependabot settings", ".github/dependabot.yml"),
      file("image.yml, signed build provenance", ".github/workflows/image.yml"),
      { text: "The workflows", href: `${REPO}/tree/main/.github/workflows` },
      file(".npmrc, the install-script policy", ".npmrc"),
      file("migration-immutable.mjs", "scripts/migration-immutable.mjs"),
      pr(483),
    ],
  },
  {
    title: "How it was built",
    links: [
      pr(482),
      adr("0043", "retire-lanes"),
      adr("0033", "delivery-workflow"),
      adr("0016", "frontend-ui-architecture"),
      file("CLAUDE.md, the rules every session follows", "CLAUDE.md"),
      { text: "CLAUDE.md in the mod", href: `${MOD}/blob/main/CLAUDE.md` },
      file("architecture-advisor.md", ".claude/agents/architecture-advisor.md"),
    ],
  },
];
