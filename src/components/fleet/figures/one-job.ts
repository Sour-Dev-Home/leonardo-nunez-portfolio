// A1, "One job, start to finish". Sources (gpu-fleet origin/main, read 5 December 2026):
//  - inputs first, then the job; nothing registered if an upload fails: docs/adr/0031-fleet-enqueue-upload-inputs.md
//  - the claim in one SQL statement with FOR UPDATE SKIP LOCKED, oldest job the token is cleared for: ADR 0006 and
//    broker/src/fleet_broker/store.py:4 and :146-155 (the claim SQL)
//  - the token is ownership, only the current token completes: ADR 0006 and store.py:519-527
//  - GET link 600 s and PUT link 300 s: broker/src/fleet_broker/s3.py:32-33
//  - renewed every 40 s: broker/src/fleet_broker/app.py:277 (60 s lease) with worker/src/fleet_worker/protocol.py:60
//    (RENEW_AFTER_FRACTION = 2 / 3)
//  - S3 enforces the signed length, SHA-256 and no-overwrite, measured as 403 / 400 / 412: docs/learning-log.md:211-213
// No timings are drawn: the trace screenshot's 310 ms has no repo source.
export const GET_SECONDS = 600;
export const PUT_SECONDS = 300;
export const RENEW_EVERY_SECONDS = 40;

/** 600 -> "10 minutes". */
export const minutes = (seconds: number) => `${seconds / 60} minutes`;
/** 600 -> "10 min". */
export const min = (seconds: number) => `${seconds / 60} min`;

export const DESC = `Five lifelines: enqueue on my PC, the broker on Cloud Run, Postgres on Cloud SQL, S3 on AWS, and a worker. 1: enqueue puts the input in S3, then posts the job to the broker, which inserts it. 2: the worker asks for work; the broker claims the oldest job the token is cleared for with SKIP LOCKED and answers with a new lease token and a ${minutes(GET_SECONDS)} GET link. 3: the worker gets the input from S3, checks its hash, and if the result already exists only reports done. 4: the worker renews every ${RENEW_EVERY_SECONDS} seconds, asks for an upload link, gets a ${minutes(PUT_SECONDS)} PUT link bound to length and SHA-256, and puts the result; S3 refuses a wrong length, a wrong hash or a second write. 5: the worker completes with its token; the broker recomputes the key, checks the object in S3, and marks the job done only for the current token.`;

export const S3_REFUSALS = { wrongLength: 403, wrongHash: 400, secondWrite: 412 };

export const STEPS = [
  "fleet-enqueue puts the input in S3, then posts the job; the broker inserts it into Postgres. If an upload fails, nothing is registered.",
  `The worker asks for work. The broker claims the oldest job its token is cleared for, with FOR UPDATE SKIP LOCKED, and answers with a fresh lease token and a GET link that lasts ${minutes(GET_SECONDS)}.`,
  "The worker gets the input from S3 and checks its hash. If the result already exists, it only reports the job done.",
  `While it runs, it renews the lease every ${RENEW_EVERY_SECONDS} s. It asks for an upload link bound to the result's exact length and SHA-256, good for ${minutes(PUT_SECONDS)}, and puts the result. S3 refuses a wrong length (403), a wrong hash (400) and a second write (412).`,
  "On complete, the broker recomputes the result's key, checks the object is in S3, and accepts only the current lease token.",
];
