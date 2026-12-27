// What the exercise says to each pick. The page it shows is Wake: the steady rhythm fills more than half of it.
import { ALPHA_SECONDS, PAGE_SECONDS } from "../wave";

export const STAGES = ["Wake", "N1", "N2", "N3", "REM"] as const;
export type Stage = (typeof STAGES)[number];

export const QUESTION = "Which stage is this?";
export const PROMPT = "Thirty seconds from the back of the head. Pick one.";
const FILLS = `fills ${ALPHA_SECONDS} of ${PAGE_SECONDS} seconds`;

export const ANSWERS: Record<Stage, { title: string; say: string }> = {
  Wake: { title: "Yes, Wake", say: `The steady rhythm ${FILLS}. More than half means Wake.` },
  N1: { title: "Why not N1", say: `In N1 this rhythm fades. Here it still ${FILLS}: Wake.` },
  N2: { title: "Why not N2", say: `N2 shows short bursts that come and go. This rhythm ${FILLS}: Wake.` },
  N3: { title: "Why not N3", say: "N3 needs tall, slow waves on more than 6 seconds. There are none here: it’s Wake." },
  REM: { title: "Why not REM", say: `This rhythm ${FILLS}. More than half means Wake.` },
};
