// T2, "How an alert fires, and what each signal catches". Sources (gpu-fleet origin/main, read 5 December 2026):
//  - the rule: observability/grafana/alerts.yaml:46-67 (Oldest queued job waiting over 10 minutes: gt 600, for: 2m);
//    "queue-stuck went pending at 600 s and firing 2 minutes later": docs/learning-log.md:197-198
//  - dead letters, for: 0s, fired on its first evaluation: alerts.yaml:17-37 and docs/learning-log.md:197
//  - queued jobs nobody has asked for, for: 15m: alerts.yaml:79-104
//  - SLO 95% of jobs done within 15 minutes of enqueue: docs/adr/0018-observability-opentelemetry.md:24; the SLO can't
//    see a job that never finishes: docs/learning-log.md:181
//  - uptime check every 300 s from 6 regions, broker_down after 600 s: docs/learning-log.md:739; Cloud Run 5xx (more
//    than 5 in a 5-minute window) and Cloud SQL down (database/up below 1 for 5 min, or missing for 10): docs/adr/
//    0061-alerts-reach-the-maintainer.md:14-16
//  - the kill-switch gap: the uptime check signs in as Google's monitoring agent, so removing allUsers does not fail
//    it; the budget or flood email and the IAM-change email announce it instead; not yet proven by a drill with
//    public access off: ADR 0061:17-21 and docs/learning-log.md:730-732
//  - kill switch triggers, $20 gross budget (ADR 0024:12, :17-18) or more than 5 client errors a second for 5 min
//    (docs/adr/0028-phase4-security-review.md:16); AWS $5 budget, emails only, "a tripwire, not a cap":
//    docs/learning-log.md:716 and :733
// The age line in the figure is the definition of a stuck job's age (one second per second), not recorded data.
// The rule group's evaluation interval is in the repo (observability/grafana/alerts.yaml:14, interval: 1m); it is
// said in the details text, not drawn (the chart is the rule's life, not the evaluation cadence).
export const THRESHOLD_SECONDS = 600;
export const FOR_SECONDS = 120;
export const FIRES_AT = THRESHOLD_SECONDS + FOR_SECONDS;
/** How often the rule group is evaluated (alerts.yaml:14, interval: 1m). */
export const EVAL_INTERVAL_SECONDS = 60;

// Geometry. The time axis runs 840 s (the threshold sits at 5/7 of it, firing at 6/7); the playhead sweeps it in the
// first 0.85 of the animation. Wide drawing: x 40 to 384; phone: x 40 to 304.
export const AXIS_SECONDS = 840;
export const SWEEP = 0.85;
export const xWide = (t: number) => 40 + (344 * t) / AXIS_SECONDS;
export const xPhone = (t: number) => 40 + (264 * t) / AXIS_SECONDS;
/** The animation fraction at which the playhead reaches a time: (t / axis) × sweep. */
export const atTime = (t: number) => ((t / AXIS_SECONDS) * SWEEP).toFixed(3);

const m = (s: number) => `${s / 60} min`;
export const DESC = `A job is queued and nobody claims it, so the age of the oldest queued job grows by one second every second. At ${THRESHOLD_SECONDS} seconds, ${m(THRESHOLD_SECONDS)}, it crosses the threshold and the rule goes from normal to pending. The rule holds for ${FOR_SECONDS / 60} minutes, then fires at ${FIRES_AT / 60} minutes.`;

export const STEPS = [
  "A job is queued and nobody claims it. Its age grows one second per second.",
  `At ${THRESHOLD_SECONDS} s (${m(THRESHOLD_SECONDS)}) the age crosses the threshold: the rule goes pending.`,
  `It holds for ${FOR_SECONDS / 60} minutes (for: 2m), then fires at ${m(FIRES_AT)}. In the live check, queue-stuck went pending at ${THRESHOLD_SECONDS} s and fired ${FOR_SECONDS / 60} minutes later.`,
  "The dead-letters rule has for: 0s and fired on its first evaluation.",
  `The rules are evaluated every minute (interval: ${EVAL_INTERVAL_SECONDS / 60}m).`,
];

export type Coverage = { failure: string; signal: string; gap?: boolean };

export const COVERAGE: Coverage[] = [
  { failure: "Jobs finish slowly", signal: "SLO: 95% of jobs done within 15 min of enqueue" },
  { failure: "A job never finishes", signal: "Oldest queued job over 10 min, for 2 min (the SLO can't see a job that never finishes)" },
  { failure: "A job no worker can take", signal: "Queued jobs nobody has asked for, for 15 min" },
  { failure: "A job fails 3 times", signal: "Dead letters, on the first evaluation (for: 0s)" },
  { failure: "The broker is unreachable", signal: "Uptime check every 300 s from 6 regions; broker_down after 600 s" },
  { failure: "The broker is erroring", signal: "Cloud Run 5xx: more than 5 in a 5-minute window" },
  { failure: "The database is down", signal: "Cloud SQL down: up below 1 for 5 min, or missing for 10" },
  { failure: "Spend or a request flood", signal: "Kill switch: $20 gross budget, or more than 5 client errors a second for 5 min" },
  { failure: "AWS spend", signal: "$5 budget, emails only: a tripwire, not a cap" },
  {
    failure: "The kill switch itself fired",
    signal:
      "Not the uptime check: it signs in as Google's monitoring agent, so it keeps passing. The budget or flood email and the IAM-change email say so instead. Not yet proven by a drill with public access off.",
    gap: true,
  },
];

