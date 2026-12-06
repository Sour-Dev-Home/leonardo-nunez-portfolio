// A2, "What each credential is worth, and for how long". Sources (gpu-fleet origin/main, read 5 December 2026):
//  - lease token 60 s: broker/src/fleet_broker/app.py:277; renewed at 2/3 of it (every 40 s):
//    worker/src/fleet_worker/protocol.py:60
//  - presigned GET 600 s and PUT 300 s: broker/src/fleet_broker/s3.py:32-33
//  - the broker's AWS session 3600 s: broker/src/fleet_broker/federation.py:30, ADR 0025 line 48 (OIDC to STS,
//    "1 hour, session fleet-broker"); its scope (Get inputs/footage and results/footage, Put results/footage; no
//    derived, no delete, no ACL): docs/adr/0043-broker-role-signs-footage.md:17-19
//  - named worker token: no expiry; revoking it took 18:30:30 to 18:31:30 UTC, about 60 s: docs/learning-log.md:296
//  - stored AWS key: none (no stored keys, ADR 0025; docs/learning-log.md:211)
// Bars are on a log scale from 1 s. The named worker token has no expiry, so its bar runs off the scale.
export const LEASE_SECONDS = 60;
export const RENEW_EVERY_SECONDS = 40;

export type Row = { id: string; name: string; seconds: number | null; label: string; scope: string };

export const ROWS: Row[] = [
  { id: "lease", name: "lease token", seconds: LEASE_SECONDS, label: "60 s", scope: "one job · renewed at 40 s (the tick) while the worker lives" },
  { id: "put", name: "upload link (presigned PUT)", seconds: 300, label: "5 min", scope: "one object · exact length and SHA-256 · no second write" },
  { id: "get", name: "download link (presigned GET)", seconds: 600, label: "10 min", scope: "one object · read only" },
  { id: "aws-session", name: "broker's AWS session", seconds: 3600, label: "1 h", scope: "open and footage prefixes · never derived · no deletes" },
  { id: "worker-token", name: "named worker token", seconds: null, label: "until revoked", scope: "its clearance only · revoked per device in about 60 s" },
  { id: "aws-key", name: "stored AWS key", seconds: null, label: "none", scope: "the broker federates by OIDC; workers get links, never keys" },
];

export const TICKS = [
  { seconds: 1, label: "1 s" },
  { seconds: 60, label: "1 min" },
  { seconds: 600, label: "10 min" },
  { seconds: 3600, label: "1 h" },
  { seconds: 86400, label: "1 day" },
];

/** x on the 400-wide drawing: 1 s at 16, 65.57 px a decade. */
export const logX = (seconds: number) => 16 + 65.57 * Math.log10(seconds);

export const LIST = [
  "Lease token: 60 s, renewed every 40 s while the worker lives. Worth one job.",
  "Upload link (presigned PUT): 5 min. One object, its exact length and SHA-256, and S3 refuses a second write.",
  "Download link (presigned GET): 10 min. One object, read only.",
  "The broker's AWS session: 1 h. The open and footage prefixes, never derived, no deletes.",
  "Named worker token: no expiry. Its own clearance only; revoking it took about 60 s in the drill.",
  "Stored AWS key: none. The broker gets its AWS session by OIDC federation, and workers only get links.",
];
