import { AT_PINNED } from "./data";

// The two code excerpts on the case study, shortened from gpu-fleet origin/main at 6cae83b (read with `git show`).
// "Shortened" means: parts left out are marked with "..." or a "--" or "#" note; nothing else is changed or added.

/** broker/src/fleet_broker/store.py, CLAIM_SQL (lines 148-165). Left out: CAP_SQL (a per-token lease cap) and the
 *  columns after attempts and after prompt_version. */
export const CLAIM = {
  file: "broker/src/fleet_broker/store.py",
  href: `${AT_PINNED}broker/src/fleet_broker/store.py#L148-L165`,
  code: `WITH candidate AS (
    SELECT job_id FROM jobs
    WHERE {AVAILABLE_SQL}  -- queued, or its lease ran out; attempts left;
                           -- the worker's clearance, prompts and models
    -- (a per-token lease cap, left out)
    ORDER BY seq
    LIMIT 1
    FOR UPDATE SKIP LOCKED
)
UPDATE jobs SET state = 'leased', lease_token = %(token)s,
                lease_expires_at = %(expires)s, attempts = attempts + 1, ...
FROM candidate
WHERE jobs.job_id = candidate.job_id
RETURNING jobs.job_id, input_sha256, model, prompt_version, ...`,
};

/** broker/src/fleet_broker/addressing.py, result_key (lines 13-21). Left out: the type hints, the docstring and one
 *  comment. */
export const RESULT_KEY = {
  file: "broker/src/fleet_broker/addressing.py",
  href: `${AT_PINNED}broker/src/fleet_broker/addressing.py#L13-L21`,
  code: `def result_key(input_sha256, model, prompt_version, context_sha256=None):
    parts = [input_sha256, model, prompt_version]
    if context_sha256 is not None:
        parts.append(context_sha256)
    return hashlib.sha256(json.dumps(parts).encode("utf-8")).hexdigest()`,
};
