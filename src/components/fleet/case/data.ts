// The numbers, links and lists behind the gpu-fleet case study (concept D, src/content/projects/gpu-fleet/index.mdx).
// Prose stays in the MDX; what a component or a test needs as data lives here. Every figure is read from the
// gpu-fleet repository or the page's earlier text; the file and line are named beside it.

export const REPO = "https://github.com/Sour-Dev-Home/gpu-fleet";
/** The docs as they were when the page's measurements were written (be143cd), and two later snapshots. */
export const DOCS = `${REPO}/blob/be143cd/docs/`;
export const DOCS_DEC4 = `${REPO}/blob/1ea6f9c/docs/`;
export const DOCS_DEC16 = `${REPO}/blob/237540af8fcdda29c4f45793062cce46c389dad2/docs/`;
/** gpu-fleet origin/main, where the two code snippets and the two cited tests are read from. */
export const PINNED = "6cae83b";
export const AT_PINNED = `${REPO}/blob/${PINNED}/`;

/** The rail's section list: the nav link, and the id the section carries in the MDX. A test keeps them equal. */
export const SECTIONS = [
  { id: "start", title: "Why, who, how, what", icon: "compass" },
  { id: "system", title: "The system", icon: "network" },
  { id: "problems", title: "Seven hard problems", icon: "wrench" },
  { id: "measured", title: "What I measured", icon: "chart-no-axes-column" },
  { id: "broke", title: "What broke", icon: "bug" },
  { id: "checked", title: "How it’s checked", icon: "list-checks" },
  { id: "tradeoffs", title: "Trade-offs", icon: "scale" },
  { id: "pipeline", title: "The pipeline", icon: "route" },
] as const;

/** The line under the name in the rail. */
export const RAIL_LEAD = "A job queue that runs GPU work on hardware I already have, for $0 in new GPU costs, without giving any worker a cloud key.";

/** The icon-only links under the nav. Each has an aria-label. */
export const RAIL_LINKS = [
  { label: "Code on GitHub", href: REPO, icon: "github", set: "brand" },
  { label: "Learning log", href: `${DOCS}learning-log.md`, icon: "notebook-pen", set: "lucide" },
  { label: "Decision records", href: `${REPO}/tree/be143cd/docs/adr`, icon: "scale", set: "lucide" },
] as const;

export const RUNS = [
  { icon: "monitor", name: "My PC" },
  { icon: "laptop", name: "My laptop" },
  { icon: "notebook-text", name: "Colab" },
  { icon: "cloud", name: "Cloud Run" },
  { icon: "boxes", name: "Kubernetes" },
  { icon: "server", name: "Homelab VMs" },
] as const;

/**
 * What each credential is worth, for "A worker’s machine can’t be trusted with keys". Seconds and scopes are
 * src/components/fleet/figures/credentials.ts as it stood (read from gpu-fleet origin/main on 5 December 2026):
 * lease token 60 s, renewed every 40 s (broker app.py:277, worker protocol.py:60); upload link 300 s and download
 * link 600 s (broker s3.py:32-33); the broker's AWS session 3600 s, no deletes and never derived text (ADR 0025, ADR
 * 0043 lines 17-19). The stored AWS key is none (ADR 0025).
 */
export const CREDENTIALS = [
  { name: "Lease token", seconds: 60, lasts: "60 s", opens: "one job, renewed every 40 s" },
  { name: "Upload link", seconds: 300, lasts: "5 min", opens: "one object, exact length and hash" },
  { name: "Download link", seconds: 600, lasts: "10 min", opens: "one object, read only" },
  { name: "Broker’s AWS session", seconds: 3600, lasts: "1 hour", opens: "no deletes, no derived text" },
  { name: "Stored AWS key", seconds: 0, lasts: "none", opens: "there isn’t one to steal" },
] as const;

/** A bar's length in pixels on a log scale: 1 s is nothing, an hour is the full 96 px. No time, no bar. */
export function logBar(seconds: number, longest = 3600, full = 96): number {
  return seconds > 1 ? Math.round((Math.log10(seconds) / Math.log10(longest)) * full) : 0;
}

/**
 * The model comparison (learning log and docs/research/2026-12-10-pass1-model-comparison.md): the share of the
 * hand-checked events each model caught, its false claims, and its cost per chapter, from published batch prices.
 * All four saw the same 220 frames and the same instruction.
 */
export const MODELS = [
  { name: "Qwen3-VL 8B, on my own GPU", caught: 56, falseClaims: 12, cost: "$0", chosen: false },
  { name: "Claude Haiku 5.5", caught: 67, falseClaims: 8, cost: "$0.09", chosen: false },
  { name: "Claude Sonnet 5.5, chosen", caught: 75, falseClaims: 1, cost: "$1.70", chosen: true },
  { name: "Claude Opus 5.5", caught: 83, falseClaims: 3, cost: "$3.40", chosen: false },
] as const;

export interface SourceGroup {
  title: string;
  links: { text: string; href: string }[];
}

const adr = (n: string, slug: string, base = DOCS) => ({ text: `ADR ${n}`, href: `${base}adr/${n}-${slug}.md` });
const pr = (n: number) => ({ text: `PR #${n}`, href: `${REPO}/pull/${n}` });
const decision = (n: string, text = `Decision ${n}`) => ({ text, href: `/decisions#d-${n}` });

/** Every source the case study cites, by the section it supports. The page shows them in one closed list. */
export const SOURCES: SourceGroup[] = [
  {
    title: "Overall",
    links: [
      { text: "Code on GitHub", href: REPO },
      { text: "Phases, with what closed each one", href: `${DOCS}phases.md` },
      { text: "Learning log, with every number and its date", href: `${DOCS}learning-log.md` },
      { text: "Runbook", href: `${DOCS}runbook.md` },
      { text: "Evidence, each claim tied to its proof (last checked 29 November)", href: `${DOCS}evidence.md` },
      { text: "Decision records on GitHub", href: `${REPO}/tree/be143cd/docs/adr` },
      { text: "Architecture decisions on this site", href: "/decisions" },
    ],
  },
  {
    title: "The system",
    links: [
      adr("0014", "container-images-and-compose"),
      adr("0021", "cloud-run-and-cloud-sql-deployment"),
      adr("0030", "colab-notebook-workers"),
      adr("0031", "fleet-enqueue-upload-inputs"),
      adr("0033", "cloud-run-job-backend"),
      adr("0034", "kubernetes-workers-scaled-by-keda"),
      adr("0035", "gke-autopilot-per-session"),
      adr("0036", "homelab-workers-on-proxmox"),
      adr("0037", "ansible-converge-test-in-ci"),
      { text: "Clearance by backend", href: `${DOCS}architecture.md#clearance-by-backend` },
      pr(94),
    ],
  },
  {
    title: "Seven hard problems",
    links: [
      adr("0003", "content-addressed-results"),
      adr("0006", "lease-lifecycle"),
      adr("0015", "data-class-clearance-capabilities"),
      decision("0024"),
      decision("0025"),
      adr("0028", "phase4-security-review"),
      adr("0029", "named-worker-tokens"),
      adr("0039", "pass-1-footage-jobs"),
      adr("0043", "broker-role-signs-footage"),
      adr("0044", "contributor-mode"),
      adr("0046", "local-review-app-and-corrections-log"),
      adr("0062", "keep-aws-on-the-paid-plan", DOCS_DEC4),
      pr(111),
      { text: "The test that races 8 threads for 50 jobs", href: `${AT_PINNED}broker/tests/test_store.py#L85-L110` },
      { text: "The SKIP LOCKED test", href: `${AT_PINNED}broker/tests/test_store.py#L113-L125` },
      {
        text: "The new-draft test (test_a_new_draft_makes_old_edits_stale_and_the_bible_unconfirmed)",
        href: `${AT_PINNED}review/tests/test_bible.py#L135-L142`,
      },
    ],
  },
  {
    title: "What I measured",
    links: [
      adr("0040", "final-pass-1-prompt"),
      adr("0041", "job-timeline"),
      adr("0042", "pass-1-instruct-model"),
      adr("0052", "chapter-to-pass1-shots-enqueue-results"),
      decision("0104"),
      adr("0106", "pass2-written-by-sonnet-through-claude-code", DOCS_DEC16),
      adr("0112", "claude-suggests-who-is-in-a-movie-scene", DOCS_DEC16),
      { text: "The full model comparison, with every try and its paired tests", href: `${REPO}/blob/main/docs/research/2026-12-10-pass1-model-comparison.md` },
      pr(128),
    ],
  },
  {
    title: "What broke",
    links: [adr("0032", "live-stack-flags-in-one-wrapper"), adr("0047", "review-app-look-demo-and-browser-check"), pr(112)],
  },
  {
    title: "How it’s checked",
    links: [
      adr("0017", "terraform-aws-layout-and-state"),
      adr("0027", "telemetry-destination"),
      adr("0057", "fleet-dash-live-page-and-snapshot", DOCS_DEC4),
      adr("0061", "alerts-reach-the-maintainer", DOCS_DEC4),
    ],
  },
  {
    title: "Trade-offs",
    links: [
      decision("0002"),
      decision("0005", "Decision 0005 to 0020"),
      adr("0008", "short-polling-with-backoff"),
      adr("0019", "public-broker-on-cloud-run"),
      adr("0049", "adr-trade-offs-and-decision-map"),
    ],
  },
  {
    title: "The pipeline",
    links: [
      adr("0048", "segmenter-voice-anchors-evt-timing-picture-snap"),
      adr("0067", "pass2-v2-typed-entries-dialogue-importance-bible", DOCS_DEC4),
      adr("0056", "review-chapter-proxy"),
      adr("0070", "names-page-game-wide-reveals", DOCS_DEC16),
      adr("0110", "a-chapter-runs-from-fleet-review-one-step-at-a-time", DOCS_DEC16),
      adr("0113", "the-export-writes-a-folder-the-mod-can-read", DOCS_DEC16),
      pr(100),
      pr(114),
      pr(150),
      { text: "Learning log, 15 and 16 December", href: `${DOCS_DEC16}learning-log.md` },
    ],
  },
];
