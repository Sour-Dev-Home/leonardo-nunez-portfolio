// Umbrapen's header drawing, in a 440 x 300 box: the iPad's dark screen, the pencil from above as in the app, and its
// hard shadow, which runs into the PC. The PC draws the same stroke a moment later. The built markup is the still (the
// stroke at 86%, the PC 13% behind); the motion is CSS in signature.css: a mask along the stroke's centre line draws
// it, and offset-path carries the pencil and its shadow.
import { outline, type Point } from "./stroke";

const REST = 0.86;
const LAG = 0.13;
const SAMPLES = 120;

const at = (t: number): Point => [t * 150 + 14 * Math.sin(t * 15), 46 - 34 * Math.sin(t * 9.4) * (1 - t * 0.35) + t * 14];
const press = (t: number) => 0.7 + 5.2 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.04)), 1.4);

const points = Array.from({ length: SAMPLES + 1 }, (_, i) => at(i / SAMPLES));
const lengths = points.reduce<number[]>((all, [x, y], i) => [...all, i ? all[i - 1] + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0], []);
const centre = `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
/** How far along the centre line, from 0 to 1, the stroke has got at time t. */
const along = (t: number) => lengths[Math.round(t * SAMPLES)] / lengths[SAMPLES];

function ink(id: string, cls: string, t: number, fill: string): string {
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-30" y="-30" width="220" height="140">` +
    `<path class="${cls}" d="${centre}" pathLength="1" fill="none" stroke="#fff" stroke-width="16" stroke-dasharray="1 1" style="stroke-dashoffset:${(1 - along(t)).toFixed(3)}"/></mask>` +
    `<path d="${outline(points, (i) => press(i / SAMPLES))}" fill="${fill}" mask="url(#${id})"/>`
  );
}
const rider = (cls: string, t: number) => `class="${cls}" style="offset-path:path('${centre}');offset-distance:${(along(t) * 100).toFixed(1)}%"`;

/** Where the iPad's drawing area starts. */
const PAD = "translate(38 170)";

export function umbra(): string {
  return (
    // The PC, as deep as the shadow: the shadow ends in it. It is cut at the monitor's left edge.
    `<path d="M236 90q0-6 6-6h184q6 0 6 6v148q0 6-6 6h-68l5 20h-58l5-20h-68q-6 0-6-6z" fill="var(--sg-umbra)"/>` +
    `<rect x="14" y="136" width="208" height="150" rx="14" fill="var(--sg-teal)"/><rect x="23" y="145" width="190" height="132" rx="6" fill="var(--sg-screen)"/>` +
    `<clipPath id="umbra-gap"><path d="M-40-40H237V340H-40z"/></clipPath>` +
    `<g clip-path="url(#umbra-gap)"><g transform="${PAD}"><path ${rider("ride", REST)} d="M0 0L58-42L330-165V-128L74-14z" fill="var(--sg-umbra)"/></g></g>` +
    `<g transform="${PAD}">${ink("umbra-pen", "draw", REST, "var(--sg-rust)")}</g>` +
    `<g transform="translate(252 116) scale(1.06)">${ink("umbra-pc", "draw late", REST - LAG, "var(--sg-teal)")}</g>` +
    `<g transform="${PAD}"><g ${rider("ride", REST)}><path d="M-17-420H17V-53L0 0L-17-53z" fill="var(--sg-soft)"/><path d="M-5.3-16.5H5.3L0 0z" fill="var(--sg-rust)"/></g></g>`
  );
}
