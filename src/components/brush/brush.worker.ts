// The brush's own thread: page.ts sends it strokes and settings, and it draws on the page's canvas.
import { createBrush, type Brush, type Tilt } from "./engine.js";
import type { Settings } from "./settings";

/** x and y in painting pixels, pressure from 0 to 1, time in milliseconds, and how a pen is held. */
export type Point = [x: number, y: number, pressure: number, time: number, tilt: Tilt | null];
type Size = { w: number; h: number };
export type ToBrush =
  | { type: "start"; canvas: OffscreenCanvas; settings: Settings; width: number; height: number; undoSteps: number; screen: Size }
  | { type: "settings"; settings: Settings; then: ("undo" | "clear" | "dryNow" | "dip" | "buildBrush" | "setSurface" | "rewet")[] }
  | { type: "resize"; screen: Size }
  | { type: "down"; point: Point; mouse: boolean }
  | { type: "move"; points: Point[] }
  | { type: "up"; time: number }
  | { type: "picture"; id: number; clear: boolean }
  | { type: "resting"; id: number };
export type FromBrush =
  | { type: "ready" | "failed" | "lost" }
  | { type: "history"; canUndo: boolean }
  | { type: "picture"; id: number; blob: Blob }
  | { type: "resting"; id: number; resting: boolean };

const send = (message: FromBrush) => self.postMessage(message);
let brush: Brush | undefined;
let S: Settings;
// The window can change size while the brush is still starting.
let screen: Size;

type Step = (ToBrush & { type: "settings" })["then"][number];
/** Only these steps can be asked for, so each is named here and none is looked up by the message's words. */
function run(brush: Brush, step: Step): void {
  switch (step) {
    case "undo": return brush.undo();
    case "clear": return brush.clear();
    case "dryNow": return brush.dryNow();
    case "dip": return brush.dip();
    case "buildBrush": return brush.buildBrush();
    case "setSurface": return brush.setSurface();
    case "rewet": return brush.rewet();
  }
}

self.onmessage = async ({ data }: MessageEvent<ToBrush>) => {
  if (data.type === "start") {
    const { canvas, settings, width, height, undoSteps } = data;
    S = settings;
    screen = data.screen;
    try {
      const made = await createBrush({
        view: canvas,
        settings: S,
        width,
        height,
        undoSteps,
        onHistory: (canUndo) => send({ type: "history", canUndo }),
        onLost: () => send({ type: "lost" }),
      });
      // Settings changed in the meantime are in S already, but the brush may have been built before they came.
      made.buildBrush();
      made.setSurface();
      made.resize(screen.w, screen.h);
      brush = made;
      send({ type: "ready" });
    } catch (error) {
      console.error(error);
      send({ type: "failed" });
    }
  } else if (data.type === "settings") {
    Object.assign(S, data.settings);
    if (!brush) return;
    for (const step of data.then) run(brush, step);
    brush.wake();
  } else if (data.type === "resize") {
    screen = data.screen;
    brush?.resize(screen.w, screen.h);
  } else if (!brush) return;
  else if (data.type === "down") {
    const [x, y, pressure, time, tilt] = data.point;
    brush.down(x, y, pressure, time, data.mouse, tilt);
  } else if (data.type === "move") for (const point of data.points) brush.move(...point);
  else if (data.type === "up") brush.up(data.time);
  else if (data.type === "picture") send({ type: "picture", id: data.id, blob: await brush.toCanvas(data.clear).convertToBlob({ type: "image/png" }) });
  else send({ type: "resting", id: data.id, resting: brush.resting() });
};
