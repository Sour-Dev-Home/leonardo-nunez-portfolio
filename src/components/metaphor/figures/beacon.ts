// F4, "Finding the way by ear". Sources (metaphor-accessibility a46f2960, rechecked 17 December 2026), all in
// src/Metaphor.Features.Field/ unless noted:
//  - panned by bearing from the camera's heading, higher ahead than behind "(stereo alone can't tell them apart)",
//    faster as the target nears; with a planner it points at the next corner of a navmesh route, else straight:
//    Beacon.cs:29-42 (it now also follows a partial route, #2021, and can resume, #2073: not drawn); "No path found, pointing straight": Beacon.cs:75
//  - poll 50 ms :46, pulse 80 ms :49, arrival 150 units :54 (about a fifth of a second's run at about 700 units a
//    second, by-ear walk 2026-11-21, PR #643), near interval 200 ms :57, far interval 1200 ms :60, ahead 880 Hz :63,
//    behind 440 Hz :66
//  - pitch: 440 + 440 × (1 + cos bearing) / 2 (Beacon.cs:233-234); pan from the bearing (Beacon.cs:228-230, CameraFrame.Pan)
//  - OPEN ITEM SETTLED, the interval between 1200 and 200 ms: Beacon.IntervalMilliseconds (Beacon.cs:237-243) is
//    straight-line in the ground distance to the target (the door, not the next corner: BeaconTick.cs:127 measures
//    guided.Unit), 200 ms at 150 units or nearer, 1200 ms at the nearby list's radius or farther, held beyond both.
//    The radius is Nearby.Radius = 30 × UnitsPerStep = 3000 units (Nearby.cs:63-66; 100 units a step is marked
//    "[NEEDS VERIFICATION]" in the code, so the figure speaks in units, not metres). Pulses are scheduled at
//    now + IntervalMilliseconds(distance) (BeaconTick.cs:191).
//  - arrival: Beacon.Arrived, in reach of the target or within 150 units (Beacon.cs:225; BeaconTick.cs:147); the beacon stops before it
//    schedules another pulse (BeaconTick.cs:127-191), so no pulse is drawn at 200 ms "after arrival": frame 3 is the approach
//  - sonar: up to 3 voices, at most two of a kind, ducks under the beacon, always on by default (Sonar.cs:33, "always on (default)"): Sonar.cs:22-37.
//    The sonar's timbres differ between ADR 0030 and the code comment (Sonar.cs:24-27), so they are not named here.
//  - beacon key Y: docs/players/reference/keys-and-speech.md:40
// Frame 2 is drawn at an example distance of 1,575 units, halfway between 150 and 3,000, which the formula puts at
// 700 ms. Frame 1 is at the radius or farther (1,200 ms) and frame 3 nearing the door (gaps shrinking toward 200 ms, then a stop at 150 units or in reach). The floor plan, the
// distances in frames 1 and 2 and the pan positions are invented or qualitative, and the figure says so.
export const POLL_MS = 50;
export const PULSE_MS = 80;
export const ARRIVAL_UNITS = 150;
export const NEAR_INTERVAL_MS = 200;
export const FAR_INTERVAL_MS = 1200;
export const AHEAD_HZ = 880;
export const BEHIND_HZ = 440;
export const NEARBY_RADIUS_UNITS = 3000;

/** The gap between pulse starts for a ground distance (Beacon.IntervalMilliseconds). */
export const intervalMs = (distance: number) => {
  const t = Math.min(1, Math.max(0, (distance - ARRIVAL_UNITS) / (NEARBY_RADIUS_UNITS - ARRIVAL_UNITS)));
  return NEAR_INTERVAL_MS + Math.round((FAR_INTERVAL_MS - NEAR_INTERVAL_MS) * t);
};
/** The pitch for a bearing in radians, 0 straight ahead (Beacon.Hertz). */
export const hertz = (bearing: number) => BEHIND_HZ + ((AHEAD_HZ - BEHIND_HZ) * (1 + Math.cos(bearing))) / 2;

/** Each strip shows 2.4 s in 150 px. */
export const STRIP_SECONDS = 2.4;
export const PX_PER_SECOND = 62.5;
/** x offsets of the pulses that fit one strip from `start` (at most `max`). */
export const pulseX = (start: number, interval: number, max = Infinity) => {
  const xs: number[] = [];
  for (let i = 0; i * interval <= STRIP_SECONDS * 1000 + 1e-6 && xs.length < max; i++) xs.push(start + ((i * interval) / 1000) * PX_PER_SECOND);
  return xs;
};

export type Frame = { name: string; corner: string; intervalMs: number; distanceUnits: number | null };
export const FRAMES: Frame[] = [
  { name: "far", corner: "corner behind-left", intervalMs: 1200, distanceUnits: 3000 },
  { name: "mid-route", corner: "corner ahead-right", intervalMs: 700, distanceUnits: 1575 },
  { name: "nearing", corner: "nearing the door", intervalMs: 200, distanceUnits: 150 },
];

export const SONAR_LABEL = "Sonar (default: always on)";

/** Frame 3: example ground distances at successive pulses on the way in (all above 150 units, so each pulse is scheduled). */
export const APPROACH_UNITS = [600, 480, 380, 290, 210, 160];
/** The gap after each pulse, from the formula at that pulse's distance: shrinking toward 200 ms. */
export const APPROACH_GAPS_MS = APPROACH_UNITS.map((d) => intervalMs(d));
/** x offsets (62.5 px a second) of those pulses on a strip, and of the stop mark one gap after the last. */
export const APPROACH_PULSE_X = APPROACH_GAPS_MS.map((_, i) => (APPROACH_GAPS_MS.slice(0, i).reduce((a, g) => a + g, 0) / 1000) * PX_PER_SECOND);
export const APPROACH_STOP_X = (APPROACH_GAPS_MS.reduce((a, g) => a + g, 0) / 1000) * PX_PER_SECOND;

export const SONAR ="up to 3 nearest things at once, at most two of a kind, played quieter while the beacon sounds";

export const CAPTION =
  "The beacon beeps toward the next corner of a walkable route, not through walls. It is higher when the target is ahead and an octave lower behind (stereo alone can't tell them apart), panned to its side, and faster as you near the door, until it stops at 150 units (or in reach). The floor plan is invented.";

export const DESC = `An invented floor plan: a U of walkable ground around a wall, a door at the top of the left arm, and a route down the right arm, along the bottom and up to the door. Frame 1, far: the beacon points at the next corner, behind and a little left, not through the wall; pulses every 1.2 seconds, a low pitch near the 440 hertz end for behind, panned left. Frame 2, mid-route, at an example distance halfway to the door: the next corner is ahead and a little right; pulses every 0.7 seconds, pitch rising toward 880 hertz, panned right. Frame 3, nearing the door: the gaps between pulses shrink toward 0.2 seconds, then the beacon stops at 150 units from the door (or in reach). The sonar plays up to three nearest things at once, quieter while the beacon sounds.`;

export const LIST = [
  "Far: the next corner is behind and a little left. A pulse every 1.2 s (the door is 3,000 units or more away), a low pitch near the 440 Hz end for behind, panned left. The beacon points at the corner, not at the door through the wall.",
  "Mid-route: the next corner is ahead and a little right. The pulse gap shrinks in a straight line with the distance to the door: 0.7 s at an example distance of 1,575 units, halfway between the ends. The pitch rises toward 880 Hz (ahead), panned right.",
  "Nearing the door: the gaps shrink toward 0.2 s as the distance falls, then the beacon stops at 150 units (or in reach), about a fifth of a second's run away.",
];

export const FORMULA = `The gap runs from ${FAR_INTERVAL_MS} ms at ${NEARBY_RADIUS_UNITS.toLocaleString("en-US")} units or more to ${NEAR_INTERVAL_MS} ms at ${ARRIVAL_UNITS} units or less, in a straight line between. Each pulse lasts ${PULSE_MS} ms. Pitch is 440 + 440 × (1 + cos bearing) / 2 Hz. The sonar plays ${SONAR}. The beacon key is Y. With no route it says “No path found, pointing straight”. The distances in frames 1 and 2 and the pan positions are drawn for the example.`;
