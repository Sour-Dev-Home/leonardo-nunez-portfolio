// The walk replay's model: pure functions over one exported virtual walk (metaphor-accessibility, tools/Metaphor.FieldWalk,
// `export` command; format in its docs/contributors/how-to/export-a-virtual-walk.md). The walks are the tool's hand-made
// test maps, not the game's. Positions are game units; heading is radians, 0 facing +Z and pi/2 facing +X, the
// player's left. The drawing turns the map so +Z (ahead at the start) points right and +X (left) points up.

export interface Pose { ms: number; map: number; x: number; y: number; z: number; heading: number }
export interface Sound { action: "play" | "hold"; name: string; hertz: number | null; pan: number }
export interface Entry extends Pose { kind: "said" | "cue" | "act"; text: string; sound: Sound | null }
export interface Ground { minX: number; minZ: number; maxX: number; maxZ: number; y: number; yAtMaxZ: number | null; ramp: boolean }
export interface Wall { x1: number; z1: number; x2: number; z2: number }
export interface Thing { id: string; kind: "door" | "exit" | "examine" | "trigger"; x: number; y: number; z: number; name: string | null; radius: number }
export interface WalkMap { id: number; name: string; ground: Ground[]; walls: Wall[]; things: Thing[] }
export interface Summary {
  fixture: string;
  player: string;
  reached: boolean;
  milliseconds: number;
  noMarker: number;
  bumps: number;
  deadEnds: number;
  why: string | null;
}
export interface Walk {
  format: number;
  fixture: string;
  layout: {
    start: { map: number; x: number; z: number };
    maps: WalkMap[];
    route: { map: number; x: number; z: number }[];
    objective: { text: string | null; map: number; x: number; z: number } | null;
  };
  summary: Summary;
  transcript: Entry[];
  path: Pose[];
}

/** A game position on the drawing: +Z to the right, +X up. */
export const toScreen = (x: number, z: number) => ({ sx: z, sy: -x });

/** The drawing's box around a map's ground, with `pad` units each side. */
export function bounds(map: WalkMap, pad = 60) {
  const xs = map.ground.flatMap((g) => [g.minX, g.maxX]);
  const zs = map.ground.flatMap((g) => [g.minZ, g.maxZ]);
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return { x: minZ - pad, y: -maxX - pad, w: maxZ - minZ + 2 * pad, h: maxX - minX + 2 * pad };
}

/** Where the player stood at `ms`: between two poses on the same map, part way; across a map change, the earlier. */
export function poseAt(path: Pose[], ms: number): Pose {
  if (ms <= path[0].ms) return path[0];
  let lo = 0;
  let hi = path.length - 1;
  if (ms >= path[hi].ms) return path[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (path[mid].ms <= ms) lo = mid;
    else hi = mid;
  }
  const [a, b] = [path[lo], path[hi]];
  if (a.map !== b.map) return a;
  const f = (ms - a.ms) / (b.ms - a.ms);
  const turn = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
  return { ms, map: a.map, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, heading: a.heading + turn * f };
}

/** The index of the first line after `ms`, counting on from `next`: the lines from `next` up to it are due. */
export function dueBy(transcript: Entry[], next: number, ms: number): number {
  let i = next;
  while (i < transcript.length && transcript[i].ms <= ms) i++;
  return i;
}

/** The way the player faces, as a unit step on the drawing. */
export const facing = (heading: number) => ({ dx: Math.cos(heading), dy: -Math.sin(heading) });

/** Where a cue comes from: the guidance tone from the route point it is leading to (or the target when the route is
 *  done), every other sound from where the player stands. `marks` is how many route points the player has passed. */
export function sourceOf(walk: Walk, entry: Entry, marks: number): { x: number; z: number } {
  const { route, objective } = walk.layout;
  if (entry.sound?.name === "Guidance") {
    const next = route[marks] ?? objective;
    if (next) return { x: next.x, z: next.z };
  }
  return { x: entry.x, z: entry.z };
}

/** A cue as a short tone: a held tone at its recorded pitch, a played cue (no pitch recorded) at a fixed chime. */
export function toneOf(sound: Sound): { hertz: number; pan: number; seconds: number } {
  const hertz = Math.min(4000, Math.max(40, sound.hertz ?? 1320));
  return { hertz, pan: Math.max(-1, Math.min(1, sound.pan)), seconds: sound.name === "Bump" ? 0.12 : 0.08 };
}

/** The summary panel's rows. */
export function summaryRows(s: Summary): [string, string][] {
  return [
    ["Reached the target", s.reached ? "Yes" : "No"],
    ["Time", `${(s.milliseconds / 1000).toFixed(1)} s`],
    ["Bumps into walls", String(s.bumps)],
    ['"No marker" lines', String(s.noMarker)],
    ["Why it failed", s.why ?? "It didn't fail."],
  ];
}

/** A said line as the caption shows it. */
export const caption = (text: string) => `The mod says: “${text}”`;

/** An act line as the player's note shows it. */
export const actNote = (text: string) => `Player: ${text}`;
