// Where each of the pipeline's steps sits in the two-lane diagram on gpu-fleet's case study. Everything is computed
// from STATIONS (pipeline.ts), so the picture and the list read from one source: add a step there and it appears
// in both. Pure numbers and words, no markup: PipelineDiagram.astro draws them.
import type { Station } from "./pipeline";

/** me: a filled rust dot. code: a filled teal dot. both: code, then me (a teal ring with a rust outer ring).
 *  wait: built only in part, so nobody has heard it yet (a dashed grey dot between the lanes). */
export type LaneKind = "me" | "code" | "both" | "wait";

export function laneKind(s: Pick<Station, "who" | "built">): LaneKind {
  return s.built === "part" ? "wait" : s.who;
}

export interface LanePoint {
  name: string;
  kind: LaneKind;
  x: number;
  y: number;
  /** Where the label's baseline sits. Wide: the label is centred on x. Narrow: it sits beside the dot, off the line
   *  (Me's to the left, the rest to the right), so the ink line never runs through a word. */
  labelX: number;
  labelY: number;
  anchor: "start" | "middle" | "end";
}

export interface LaneLayout {
  width: number;
  height: number;
  points: LanePoint[];
  /** One line through every point, in order. */
  path: string;
  /** The two lanes: the lane's name, the position of its guide line, and its ink. */
  lanes: { name: "Me" | "Code"; at: number; ink: "rust" | "teal" }[];
}

/** Wide: the steps run left to right and the lanes are rows. Narrow: they run top to bottom and the lanes are columns. */
export function laneLayout(stations: Pick<Station, "name" | "who" | "built">[], shape: "wide" | "narrow"): LaneLayout {
  const wide = shape === "wide";
  // Me's lane, Code's lane, and the game step's place between them.
  const [me, code, mid] = wide ? [62, 162, 112] : [104, 190, 147];
  const step = wide ? 70 : 62;
  const start = wide ? 70 : 52;
  const across = (k: LaneKind) => (k === "me" ? me : k === "wait" ? mid : code);
  const points: LanePoint[] = stations.map((s, i) => {
    const kind = laneKind(s);
    const along = start + i * step;
    const lane = across(kind);
    // Wide: Me's labels go above their dots and the rest below. Narrow: beside the dot.
    const labelY = wide ? (kind === "me" ? lane - 20 : lane + 30) : along + 5;
    const labelX = wide ? along : kind === "me" ? lane - 16 : lane + 16;
    const anchor = wide ? "middle" : kind === "me" ? "end" : "start";
    return { name: s.name, kind, x: wide ? along : lane, y: wide ? lane : along, labelX, labelY, anchor };
  });
  const path = points.map((p, i) => `${i ? "L" : "M"} ${p.x} ${p.y}`).join(" ");
  return {
    width: wide ? start + (stations.length - 1) * step + 50 : 340,
    height: wide ? 212 : start + (stations.length - 1) * step + 30,
    points,
    path,
    lanes: [
      { name: "Me", at: me, ink: "rust" },
      { name: "Code", at: code, ink: "teal" },
    ],
  };
}
