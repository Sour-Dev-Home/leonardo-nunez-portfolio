// Umbrapen's header drawing, in a 440 x 300 box: a tablet with a Pencil, and the PC's screen behind it as its shadow,
// drawing the same stroke a moment later. The built markup is the still (the stroke at 86%, the PC 13% behind); the
// motion is CSS in signature.css: a mask along the stroke's centre line draws it, and offset-path carries the Pencil.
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

const PENCIL = `<g transform="rotate(38)"><path d="M0 0l-7-20v-92q0-6 7-6t7 6v92z"/><path d="M0 0l-3-9h6z" fill="var(--sg-umbra)"/></g>`;

function ink(id: string, cls: string, t: number, fill: string): string {
  return (
    `<mask id="${id}" maskUnits="userSpaceOnUse" x="-30" y="-30" width="220" height="140">` +
    `<path class="${cls}" d="${centre}" pathLength="1" fill="none" stroke="#fff" stroke-width="16" stroke-dasharray="1 1" style="stroke-dashoffset:${(1 - along(t)).toFixed(3)}"/></mask>` +
    `<path d="${outline(points, (i) => press(i / SAMPLES))}" fill="${fill}" mask="url(#${id})"/>`
  );
}
const rider = (cls: string, t: number) => `class="${cls}" style="offset-path:path('${centre}');offset-distance:${(along(t) * 100).toFixed(1)}%"`;

export function umbra(): string {
  const shadow = REST - LAG;
  return (
    `<g transform="translate(150 96)"><rect width="262" height="164" rx="7" fill="var(--sg-umbra)"/><path d="M108 164h46l6 22h-58z" fill="var(--sg-umbra)"/>` +
    `<g transform="translate(34 34) scale(1.28)">${ink("umbra-pc", "draw late", shadow, "var(--sg-teal)")}` +
    `<circle ${rider("ride late", shadow)} r="5" fill="none" stroke="var(--sg-teal)" stroke-width="2"/></g></g>` +
    `<g transform="translate(36 34)"><rect width="206" height="146" rx="13" fill="var(--sg-bg)" stroke="var(--sg-fg)" stroke-width="2.4"/>` +
    `<rect x="10" y="10" width="186" height="126" rx="4" fill="none" stroke="var(--sg-fg)" stroke-width="1" opacity=".45"/>` +
    `<g transform="translate(28 34)">${ink("umbra-pen", "draw", REST, "var(--sg-rust)")}<g ${rider("ride", REST)} fill="var(--sg-fg)">${PENCIL}</g></g></g>`
  );
}
