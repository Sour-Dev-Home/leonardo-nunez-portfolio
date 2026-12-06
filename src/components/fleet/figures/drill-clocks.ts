// D2, "Drill clocks". Every offset is a logged UTC time minus its drill's trigger, so no number here is typed in by
// hand. Sources (gpu-fleet origin/main, read 5 December 2026):
//  - budget switch, a real billing notice on 26 Nov: notice 19:34:21, switch fired 19:34:54, edge 403 at 19:36:39,
//    broker's 404 again at 19:41:21 after a reviewed apply; telemetry flushes answered 204 throughout:
//    docs/adr/0024-budget-kill-switch.md:81-85
//  - flood switch, a fake incident on 26 Nov: published at about 20:57:00 (so its own 0:00 is approximate), "public
//    access removed" logged 20:57:02, allUsers gone from the policy 20:58:17 while the edge still answered 404, edge 403
//    at 20:58:31: ADR 0024:86-89; "removed in the log and blocked at the edge are different moments. Measure the
//    second": ADR 0024:90
//  - token revocation, 300 jobs on two workers: new registry version 18:30:30, new revision serving 18:31:14, the
//    revoked token's 401 at 18:31:30, 300 of 300 done, none lost: docs/learning-log.md:294-296; "version plus roll":
//    docs/learning-log.md:278
const seconds = (utc: string) => {
  const [h, m, s] = utc.split(":").map(Number);
  return h * 3600 + m * 60 + s;
};

/** Seconds as m:ss. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export type Mark = { utc: string; t: number; label: string };
export type Drill = { id: "budget" | "flood" | "revocation"; name: string; kind: string; trigger: string; marks: Mark[] };

const drill = (d: Omit<Drill, "marks"> & { marks: { utc: string; label: string }[] }): Drill => ({
  ...d,
  marks: d.marks.map((m) => ({ ...m, t: seconds(m.utc) - seconds(d.trigger) })),
});

export const DRILLS: Drill[] = [
  drill({
    id: "budget",
    name: "Budget switch",
    kind: "real billing notice",
    trigger: "19:34:21",
    marks: [
      { utc: "19:34:21", label: "notice published" },
      { utc: "19:34:54", label: "switch fired" },
      { utc: "19:36:39", label: "edge answers 403" },
      { utc: "19:41:21", label: "back, after a reviewed apply" },
    ],
  }),
  drill({
    id: "flood",
    name: "Flood switch",
    kind: "fake incident",
    trigger: "20:57:00",
    marks: [
      { utc: "20:57:02", label: "log: “public access removed”" },
      { utc: "20:58:17", label: "policy changed, edge still 404" },
      { utc: "20:58:31", label: "edge blocks: 403" },
    ],
  }),
  drill({
    id: "revocation",
    name: "Token revoked",
    kind: "300 jobs, none lost",
    trigger: "18:30:30",
    marks: [
      { utc: "18:30:30", label: "new registry version" },
      { utc: "18:31:14", label: "new revision serving" },
      { utc: "18:31:30", label: "revoked token gets 401" },
    ],
  }),
];

/** The shared axis: 7 minutes. The playhead sweeps it in the first 0.85 of the animation. */
export const AXIS_SECONDS = 420;
export const SWEEP = 0.85;
/** The animation fraction at which the playhead reaches an offset: (t / axis) × sweep. */
export const atTime = (t: number) => ((t / AXIS_SECONDS) * SWEEP).toFixed(3);

export const FLUSHES ="flushes: 204 all along";

const [bm, fm, rm] = DRILLS.map((d) => d.marks.map((m) => clock(m.t)));
/** The 89 s between the flood drill's "removed" log line and its edge 403 are two logged times, so exact. */
export const FLOOD_LOG_TO_BLOCK_SECONDS = DRILLS[1].marks[2].t - DRILLS[1].marks[0].t;
// The flood drill's trigger is "about 20:57:00" (ADR 0024:86), so each of its offsets from the trigger is approximate.

export const LIST = [
  `Budget switch (real billing notice, 26 November): notice ${bm[0]}, switch fired ${bm[1]}, edge 403 at ${bm[2]}, the broker's 404 again at ${bm[3]} after a reviewed terraform apply. Telemetry flushes answered 204 throughout.`,
  `Flood switch (fake incident, 26 November; the trigger was published at about 20:57:00, so these offsets are approximate): the log said “public access removed” at about ${fm[0]}; allUsers was gone from the policy at about ${fm[1]} while the edge still answered 404; the edge answered 403 at about ${fm[2]}. ${FLOOD_LOG_TO_BLOCK_SECONDS} seconds, from the logged times, between the log line and a blocked edge.`,
  `Token revocation (300 jobs, two workers, 29 November): new registry version ${rm[0]}, new revision serving ${rm[1]}, the revoked token's 401 at ${rm[2]}. Revocation is “version plus roll”. 300 of 300 jobs done, none lost.`,
];

export const DESC = `Budget switch, from a real billing notice: notice ${bm[0]}, switch fired ${bm[1]}, edge answered 403 at ${bm[2]}, back to the broker's 404 at ${bm[3]} after a reviewed apply; telemetry flushes answered 204 throughout. Flood switch, from a fake incident whose trigger was at about 20:57:00, so its offsets are approximate: the log said public access removed at about ${fm[0]}, the policy lost allUsers at about ${fm[1]} while the edge still answered 404, and the edge answered 403 at about ${fm[2]}; ${FLOOD_LOG_TO_BLOCK_SECONDS} seconds between the two logged times. Token revocation with 300 jobs: new registry version ${rm[0]}, new revision serving ${rm[1]}, the revoked token got 401 at ${rm[2]}; 300 of 300 jobs done, none lost.`;
