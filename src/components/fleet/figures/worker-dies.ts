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

export const STEPS = [
  "0 s: Colab session 1 claims the job: attempt 1, token A. The lease lasts 60 s.",
  "The worker renews at two thirds of the lease, every 40 s (40 s, 80 s). Each renewal moves the expiry to 60 s ahead.",
  "The session restarts. Renewals stop, so the lease runs out 60 s after the last one (140 s here).",
  "Nothing runs at that moment: there is no reaper. Until someone claims the job, the old lease could even still be renewed.",
  "Session 2's next claim finds the lapsed lease and gets the same job: attempt 2, token B. It finishes.",
  "Only now, with token B in place, is token A refused if session 1 comes back: the token, not the worker, owns the job.",
  "In the real Colab drill, the restarted session's leases expired after about 2.5 minutes and the jobs finished, none lost.",
];
