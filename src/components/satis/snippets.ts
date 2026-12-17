import { AT_PINNED } from "./data";

// The one code excerpt on the satisfactory-dash case study, shortened from satisfactory-dash origin/main at afa3954
// (read with `git show`). "Shortened" means: the parts left out are marked with a "// ..." note; nothing else is
// changed or added, apart from taking out the common indent.

/** backend/src/platform/db/leaderLock.ts, lines 160-174: what a tick does after trying the advisory lock. */
export const LEADER = {
  file: "backend/src/platform/db/leaderLock.ts",
  href: `${AT_PINNED}backend/src/platform/db/leaderLock.ts#L160-L174`,
  code: `if (result.rows[0]?.locked === true) {
  this.locked = true;
  if (this.stopped) return; // stop() releases it
  this.leader = true;
  this.followerLogged = false;
  this.recovered();
  this.options.logger.info({}, "this instance is now the leader: starting leader-only workers");
  await this.runCallback("onAcquired");
} else {
  // ... (left out: this instance logs once that it is a follower, and tries again next tick)
}`,
};
