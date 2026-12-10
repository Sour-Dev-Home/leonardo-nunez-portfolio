// D1, "A worker dies; its job moves". Numbers and where they come from (gpu-fleet origin/main, read 5 December 2026):
//  - lease 60 s: broker/src/fleet_broker/app.py:277 (ttl_seconds: float = 60.0)
//  - renew at 2/3 of the lease, so every 40 s: worker/src/fleet_worker/protocol.py:60 (RENEW_AFTER_FRACTION = 2 / 3)
//  - an expired lease nobody has re-leased can still be renewed: broker/src/fleet_broker/store.py:519-527 (heartbeat)
//  - the real Colab restart drill, leases expired after about 2.5 minutes, jobs finished, none lost:
//    docs/learning-log.md:294
// The restart moment (between 80 s and 140 s) is placed for the drawing. Per-job claim times in the drill are not
// recorded anywhere, which is why the axis ends at "later". The three-failures variant is left out on purpose.
export const LEASE_SECONDS = 60;
export const RENEW_EVERY_SECONDS = (LEASE_SECONDS * 2) / 3;
/** When the first worker renews, in seconds since its claim. */
export const RENEWALS = [RENEW_EVERY_SECONDS, 2 * RENEW_EVERY_SECONDS];
/** The lease runs out one lease after the last renewal. */
export const EXPIRES_AT = RENEWALS[RENEWALS.length - 1] + LEASE_SECONDS;

/** Every moment the lease's expiry sits at, as the renewals move it. */
export const EXPIRIES = [LEASE_SECONDS, ...RENEWALS.map((r) => r + LEASE_SECONDS)];

// Geometry. Wide drawing: time runs right from x 72 at 1.5 units a second over 316 units; the playhead sweeps that
// width in the first 0.8 of the animation. Phone drawing: time runs down from y 64 at 1.25 units a second over 296
// units, swept in the first 0.95.
export const WIDE = { origin: 72, perSecond: 1.5, extent: 316, sweep: 0.8 };
export const PHONE = { origin: 64, perSecond: 1.25, extent: 296, sweep: 0.95 };
export const xWide = (t: number) => WIDE.origin + t * WIDE.perSecond;
export const yPhone = (t: number) => PHONE.origin + t * PHONE.perSecond;
/** The animation fraction at which the playhead reaches a time: (t / axis) × sweep. */
export const atWide = (t: number) => (((t * WIDE.perSecond) / WIDE.extent) * WIDE.sweep).toFixed(3);
export const atPhone = (t: number) => (((t * PHONE.perSecond) / PHONE.extent) * PHONE.sweep).toFixed(3);

const [R1, R2] = RENEWALS;
export const DESC = `Colab session 1 claims a job at 0 seconds: attempt 1, token A, a ${LEASE_SECONDS} second lease. It renews at ${R1} and ${R2} seconds, each time moving the expiry ${LEASE_SECONDS} seconds ahead. The session restarts and renewals stop. The lease expires at ${EXPIRES_AT} seconds and nothing happens then: there is no reaper. Session 2's next claim finds the lapsed lease and takes the same job as attempt 2 with token B, and finishes it. If session 1 returns with token A, the broker refuses it.`;

export const STEPS = [
  `0 s: Colab session 1 claims the job: attempt 1, token A. The lease lasts ${LEASE_SECONDS} s.`,
  `The worker renews at two thirds of the lease, every ${RENEW_EVERY_SECONDS} s (${R1} s, ${R2} s). Each renewal moves the expiry to ${LEASE_SECONDS} s ahead.`,
  `The session restarts. Renewals stop, so the lease runs out ${LEASE_SECONDS} s after the last one (${EXPIRES_AT} s here).`,
  "Nothing runs at that moment: there is no reaper. Until someone claims the job, the old lease could even still be renewed.",
  "Session 2's next claim finds the lapsed lease and gets the same job: attempt 2, token B. It finishes.",
  "Only now, with token B in place, is token A refused if session 1 comes back: the token, not the worker, owns the job.",
  "In the real Colab drill, the restarted session's leases expired after about 2.5 minutes and the jobs finished, none lost.",
];
