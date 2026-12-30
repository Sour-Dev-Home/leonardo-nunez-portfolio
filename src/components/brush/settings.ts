export type Tool = "paint" | "flick" | "splat" | "dab" | "scrape";
export type Kind = "dry" | "thick" | "flat";

export interface Settings {
  tool: Tool;
  shape: "flat" | "round" | "fan";
  surface: "paper" | "canvas";
  scratch: "nicks" | "rough" | "fine";
  follow: boolean;
  fresh: boolean;
  lift: boolean;
  /** Colours as #rrggbb. */
  ink: string;
  ink2: string;
  paper: string;
  /** Painting pixels. */
  size: number;
  area: number;
  /** Number of bristles. */
  count: number;
  /** Seconds. */
  dry: number;
  /** The rest run from 0 to 1. */
  load: number;
  split: number;
  bend: number;
  over: number;
  wild: number;
  rough: number;
  second: number;
  vary: number;
  stick: number;
  splat: number;
  chip: number;
  cut: number;
  fade: number;
  sheer: number;
  runny: number;
  thick: number;
  pick: number;
  flow: number;
  drip: number;
}
export type NumberKey = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];

// Each kind sets the same keys, so going from one to another leaves nothing behind. None touches a colour.
type KindKeys = "load" | "split" | "wild" | "second" | "sheer" | "runny" | "thick" | "dry" | "pick" | "flow" | "drip";
export const KINDS: Record<Kind, Pick<Settings, KindKeys>> = {
  dry: { load: 0.38, split: 0.7, wild: 0.55, second: 0.25, sheer: 0.7, runny: 0.1, thick: 0.4, dry: 30, pick: 0.3, flow: 0, drip: 0 },
  thick: { load: 0.8, split: 0.5, wild: 0.4, second: 0.35, sheer: 0.45, runny: 0.4, thick: 0.6, dry: 30, pick: 0.5, flow: 0.5, drip: 0.2 },
  flat: { load: 0.75, split: 0.5, wild: 0.5, second: 0, sheer: 0, runny: 0.8, thick: 0, dry: 0, pick: 0.5, flow: 0.5, drip: 0.2 },
};

/** The colours on the page, each with the second colour that streaks through it. */
export const SWATCHES = [
  { name: "Black", ink: "#17150f", ink2: "#4a4238" },
  { name: "Rust", ink: "#b83a14", ink2: "#7a2810" },
  { name: "Yellow", ink: "#e0a526", ink2: "#f2794a" },
  { name: "Blue", ink: "#1f4e8c", ink2: "#2a9094" },
  { name: "Teal", ink: "#2a9094", ink2: "#1f4e8c" },
  { name: "White", ink: "#faf7f0", ink2: "#e3d9c3" },
] as const;

export const DEFAULTS: Settings = {
  tool: "paint", shape: "flat", surface: "paper", scratch: "nicks", follow: true, fresh: true, lift: false,
  ink: SWATCHES[3].ink, ink2: SWATCHES[3].ink2, paper: "#e9e2d3",
  size: 200, area: 180, count: 320, bend: 0.45, over: 0.6, rough: 0.6, vary: 0.35, stick: 0.3, splat: 0.5, chip: 0.35, cut: 0.55, fade: 1,
  ...KINDS.thick,
};

/** The second colour for a colour of the visitor's own: the same one, darker, or lighter when it is dark already. */
export function companion(ink: string): string {
  const rgb = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
  const dark = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11 < 70;
  return "#" + rgb.map((v) => Math.round(dark ? v + (255 - v) * 0.25 : v * 0.65).toString(16).padStart(2, "0")).join("");
}

export function wetnessWord(runny: number): string {
  return runny < 0.25 ? "stiff" : runny < 0.6 ? "soft" : "runny";
}
const percent = (v: number) => `${Math.round(v * 100)}%`;
const pixels = (v: number) => `${v} px`;

export interface Slider {
  key: NumberKey;
  label: string;
  min: number;
  max: number;
  step: number;
  text: (value: number, settings: Settings) => string;
}
const part = (key: NumberKey, label: string, text: Slider["text"] = percent): Slider => ({ key, label, min: 0, max: 1, step: 0.01, text });

export const SIZE: Slider = { key: "size", label: "Size", min: 20, max: 700, step: 5, text: pixels };
export const AREA: Slider = { key: "area", label: "Size", min: 30, max: 700, step: 5, text: pixels };
export const WETNESS: Slider = part("runny", "Wetness", wetnessWord);
export const MORE: Slider[] = [
  part("load", "Paint on the brush", (v) => (v ? percent(v) : "none")),
  part("thick", "Paint thickness"),
  part("second", "Second colour amount"),
  part("vary", "Colour variation"),
  { key: "count", label: "Bristles", min: 40, max: 600, step: 10, text: String },
  part("split", "Splitting"),
  part("bend", "Bristle bend"),
  part("over", "Bristle layering"),
  part("wild", "Unruly bristles"),
  part("rough", "Surface roughness"),
  part("sheer", "See-through thin paint"),
  part("stick", "Paint stickiness"),
  part("splat", "Splatter amount"),
  part("pick", "Smearing"),
  part("flow", "Flow"),
  part("drip", "Drips", (v, s) => percent(v) + (v && s.runny <= 0.45 ? " (needs wetter paint)" : "")),
  { key: "dry", label: "Drying time", min: 0, max: 120, step: 5, text: (v) => (v ? `${v} s` : "instant") },
  part("chip", "Scratch size"),
  part("cut", "Scratch strength"),
  { ...part("fade", "Opacity"), min: 0.05 },
];

/** Which controls each tool uses, by the name in their data-for. The page hides the others. */
const wet = ["kinds", "colours", "ink2", "runny", "thick", "flow", "drip", "dry", "dryNow"];
export const USES: Record<Tool, readonly string[]> = {
  paint: [...wet, "size", "count", "load", "split", "bend", "over", "rough", "second", "vary", "stick", "splat", "sheer", "wild", "pick", "shape", "surface", "follow", "fresh", "dip"],
  flick: [...wet, "size", "vary", "stick", "splat", "fresh", "dip"],
  splat: [...wet, "size", "load", "stick", "splat"],
  dab: [...wet, "size", "load", "rough", "fade", "shape", "follow", "lift"],
  scrape: ["area", "chip", "cut", "fade", "scratch"],
};

export const TOOLS: { value: Tool; label: string; hint: string }[] = [
  { value: "paint", label: "Paint", hint: "Drag to paint. Lift fast for a ragged end." },
  { value: "flick", label: "Flick", hint: "Swipe fast and stop to throw drops." },
  { value: "splat", label: "Splat", hint: "Tap to throw a blob. Drag to aim it." },
  { value: "dab", label: "Dab", hint: "Tap to press and lift. Drag to pull the mark." },
  { value: "scrape", label: "Scrape", hint: "Drag in short strokes to scratch paint away." },
];
