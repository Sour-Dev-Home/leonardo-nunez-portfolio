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
// The rule group's evaluation interval IS in the repo (alerts.yaml:14, interval: 1m) but the approved mockup left it
// "needs a number", so it is not drawn.
export const THRESHOLD_SECONDS = 600;
export const FOR_SECONDS = 120;
export const FIRES_AT = THRESHOLD_SECONDS + FOR_SECONDS;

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

export const STEPS = [
  "A job is queued and nobody claims it. Its age grows one second per second.",
  "At 600 s (10 min) the age crosses the threshold: the rule goes pending.",
  "It holds for 2 minutes (for: 2m), then fires at 12 min. In the live check, queue-stuck went pending at 600 s and fired 2 minutes later.",
  "The dead-letters rule has for: 0s and fired on its first evaluation.",
];
