// The models behind the three Umbrapen figures: pure, no DOM, so the first paint (built HTML), the views in the
// browser and the tests draw from the same rules. Sources are in Sour-Dev-Home/umbrapen at commit 4ab4f92:
// agent/src/Core/Pen/StrokeFollower.cs (100 ms and 250 ms) and docs/adr/0011 and 0012 (pairing).
import { outline, type Point } from "../stroke";

// ---------- silence ----------
export const CONTACT_MS = 100;
export const RANGE_MS = 250;
export type PenState = "touching" | "raised" | "gone";
export const penAfter = (ms: number): PenState => (ms < CONTACT_MS ? "touching" : ms < RANGE_MS ? "raised" : "gone");
export const SILENCE_SAY: Record<PenState, string> = {
  touching: "The pen is still touching. A short gap like this is normal on Wi-Fi, and the stroke goes on.",
  raised: "The PC has raised the pen, so nothing more is drawn. If frames return now, the same stroke goes on.",
  gone: "The PC has taken the pen away, as if it had left the tablet.",
};

// ---------- pairing ----------
export const PAIR_STEPS: readonly { name: string; say: string }[] = [
  { name: "Scan", say: "The PC shows a code. The iPad’s camera reads the secret from the screen, so it never crosses the network." },
  { name: "Prove", say: "Each side proves to the other that it knows the secret, and they agree on keys for this session. The code can’t be used again." },
  { name: "Allow", say: "A person at the PC says yes. Until then, nothing this iPad sends can reach the pen." },
  { name: "Key", say: "The PC sends a new random key for this iPad alone, encrypted. The code’s secret is thrown away." },
  { name: "Draw", say: "The iPad connects again with its own key. Removing the iPad on the PC deletes that key and ends the session." },
];

// ---------- delay ----------
/** A pen sample: x and y in 0..1 of the drawing area, pressure p in 0..1, the time in ms, and whether it starts a stroke. */
export interface Ink {
  x: number;
  y: number;
  p: number;
  at: number;
  start?: boolean;
}
export const DEMO_MS = 3400;
export const HOLD_MS = 1300;
const shape = (t: number) => ({
  x: 0.14 + 0.72 * t + 0.05 * Math.sin(t * 16),
  y: 0.5 - 0.27 * Math.sin(t * 9.4) * (1 - t * 0.3),
  p: 0.15 + 0.85 * Math.pow(Math.sin(Math.PI * t), 1.3),
});
/** The stroke the figure draws by itself until the reader draws. */
export const DEMO_INK: Ink[] = Array.from({ length: 171 }, (_, i) => ({ ...shape(i / 170), at: (i / 170) * DEMO_MS, start: i === 0 }));
export const demoTime = (elapsed: number): number => elapsed % (DEMO_MS + HOLD_MS);

/** The last sample reached by `until`: where that pen is. */
export function lastAt(ink: Ink[], until: number): Ink | undefined {
  let last: Ink | undefined;
  for (const point of ink) {
    if (point.at > until) break;
    last = point;
  }
  return last;
}

/** The SVG path of everything drawn by `until` on a w by h screen: one closed outline per stroke, wider with pressure. */
export function inkPath(ink: Ink[], until: number, w: number, h: number): string {
  const strokes: Ink[][] = [];
  for (const point of ink) {
    if (point.at > until) break;
    if (point.start || !strokes.length) strokes.push([]);
    strokes[strokes.length - 1].push(point);
  }
  return strokes
    .map((s) =>
      outline(
        s.map((p): Point => [p.x * w, p.y * h]),
        (i) => Math.max(0.5, s[i].p * w * 0.011),
      ),
    )
    .join("");
}
