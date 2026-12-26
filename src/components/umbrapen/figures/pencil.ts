// The model behind "The pencil shows the connection": pure, no DOM, so the first paint (built HTML), the view in the
// browser and the tests draw from the same rules. The places, the colours and the time are the PC window's own, in
// Sour-Dev-Home/umbrapen at commit 56483e5: agent/src/App/PencilPlace.cs, PencilView.cs and Tokens.xaml.
import { ease, lerp } from "../../../design/figure/ease";

type Rgb = readonly [number, number, number];
const PLUM: Rgb = [140, 47, 107];
const DEEP: Rgb = [95, 29, 72];
const INK: Rgb = [28, 27, 26];
const PINK: Rgb = [231, 154, 200];
const LIFTED: Rgb = [140, 74, 117];

/** Where the pencil and its shadow are, and their colours. Two of them can be mixed. */
export interface Pose {
  /** How far down the pencil's tip is. */
  tip: number;
  /** How much of the shadow has come in from the right: 0 is none, 1 all. */
  reach: number;
  field: Rgb;
  point: Rgb;
  shade: Rgb;
}
export type LinkState = "waiting" | "connected" | "paused" | "none";
export interface LinkView {
  id: LinkState;
  /** The button, and the state's line where there is no JavaScript. */
  name: string;
  short: string;
  /** The PC window's own words. */
  title: string;
  text: string;
  /** The sentence that is announced. */
  say: string;
  pose: Pose;
}

/** How far down the shadow's tip is. It stays there, and the pencil comes down to it. */
export const GROUND = 138;
/** How long the pencil takes from one state to another. */
export const GLIDE_MS = 350;

const day = { field: PLUM, point: INK, shade: DEEP };
export const LINK_STATES: readonly LinkView[] = [
  {
    id: "waiting",
    name: "Waiting",
    short: "the tip hangs above its shadow.",
    title: "Waiting for your iPad",
    text: "Open Umbrapen on your iPad.",
    say: "The PC waits for an iPad. The shadow is there, and the pencil’s tip hangs above it.",
    pose: { tip: 104, reach: 1, ...day },
  },
  {
    id: "connected",
    name: "Connected",
    short: "the tip touches its shadow.",
    title: "Ready to draw",
    text: "iPad is connected.",
    say: "The iPad is connected. The pencil’s tip touches its shadow.",
    pose: { tip: GROUND, reach: 1, ...day },
  },
  {
    id: "paused",
    name: "Paused",
    short: "the tip is far above its shadow, and the page is darker.",
    title: "Paused",
    text: "The pen does nothing on this PC.",
    say: "The pen does nothing on this PC. The tip is far above its shadow, and the page is darker.",
    pose: { tip: 82, reach: 1, field: DEEP, point: PINK, shade: LIFTED },
  },
  {
    id: "none",
    name: "No iPad",
    short: "a pencil without a shadow.",
    title: "No iPad is connected",
    text: "Connect one that is paired, or add a new one.",
    say: "No iPad is connected, and none is expected. The pencil has no shadow.",
    pose: { tip: 204, reach: 0, ...day },
  },
];
export const linkView = (id: string | undefined): LinkView => LINK_STATES.find((s) => s.id === id) ?? LINK_STATES[0];

const mix = (a: Rgb, b: Rgb, p: number): Rgb => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2], b[2], p)];

/** The pose `ms` after it left `from` for `to`. A new state on the way starts from the pose of that moment. */
export function glide(from: Pose, to: Pose, ms: number): Pose {
  if (ms >= GLIDE_MS) return to;
  const p = ease.inOutCubic(Math.max(0, ms) / GLIDE_MS);
  return {
    tip: lerp(from.tip, to.tip, p),
    reach: lerp(from.reach, to.reach, p),
    field: mix(from.field, to.field, p),
    point: mix(from.point, to.point, p),
    shade: mix(from.shade, to.shade, p),
  };
}

const rgb = (colour: Rgb) => `rgb(${colour.map(Math.round).join(", ")})`;
const px = (n: number) => +n.toFixed(2);

/** What the drawing sets, in its 200 x 300 box. */
export function pencilArt({ tip, reach, field, point, shade }: Pose) {
  const shoulder = px(tip - 68);
  return {
    body: `M58 0H102V${shoulder}L80 ${px(tip)}L58 ${shoulder}Z`,
    tip: `M73.2 ${px(tip - 21)}H86.8L80 ${px(tip)}Z`,
    shadow: `M80 ${GROUND}L138 ${GROUND - 42}L340 ${GROUND - 133}V${GROUND - 102}L154 ${GROUND - 14}Z`,
    shift: `translate(${px(130 * (1 - reach))} ${px(-62 * (1 - reach))})`,
    shown: reach > 0,
    field: rgb(field),
    point: rgb(point),
    shade: rgb(shade),
  };
}
