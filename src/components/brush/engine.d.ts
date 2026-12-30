import type { Settings } from "./settings";

/** How a pen is held: from 0, upright, to 1, and the direction it leans in radians. */
export interface Tilt {
  amount: number;
  dir: number;
}

export interface BrushOptions {
  view: OffscreenCanvas;
  /** Read live: change it, and the next stroke uses it. */
  settings: Settings;
  /** The painting's own size in pixels. Both must be even. */
  width: number;
  height: number;
  undoSteps: number;
  onHistory: (canUndo: boolean) => void;
  /** The graphics chip gave up, and the painting is gone. */
  onLost: () => void;
}

export interface Brush {
  /** A stroke: `down`, any number of `move`s, then `up`. x and y are painting pixels, times milliseconds. */
  down(x: number, y: number, pressure: number, time: number, mouse: boolean, tilt: Tilt | null): void;
  move(x: number, y: number, pressure: number, time: number, tilt: Tilt | null): void;
  up(time: number): void;
  undo(): void;
  clear(): void;
  /** Dries all wet paint at once. */
  dryNow(): void;
  /** Loads the brush again. */
  dip(): void;
  /** Call after changing `shape` or `count`. */
  buildBrush(): void;
  /** Call after changing `surface`. */
  setSurface(): void;
  /** Call after changing `runny`: paint already down keeps the wetness it had. */
  rewet(): void;
  /** Draws again, after a change that shows without a stroke (the paper colour). */
  wake(): void;
  /** The canvas's size on the screen, in the screen's own pixels. */
  resize(width: number, height: number): void;
  /** The painting as a picture. `clear`: only the paint, on a see-through background. */
  toCanvas(clear: boolean): OffscreenCanvas;
  /** Whether drawing has stopped until the next change. */
  resting(): boolean;
}

/** Rejects when the browser has no WebGL2 or its graphics chip cannot run the brush. */
export function createBrush(options: BrushOptions): Promise<Brush>;
