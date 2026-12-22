// A line whose width is the pen's pressure, as one closed SVG path. Used by the header drawing, the Proof line's side
// stroke and the delay figure.
export type Point = [number, number];

const n1 = (v: number) => v.toFixed(1);

/** The outline around `points`, `radius(i)` to each side of point i. A single point is a dot. */
export function outline(points: Point[], radius: (i: number) => number): string {
  if (!points.length) return "";
  if (points.length === 1) {
    const [x, y] = points[0];
    const r = radius(0);
    return `M${n1(x - r)} ${n1(y)}L${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}Z`;
  }
  const left: string[] = [];
  const right: string[] = [];
  let nx = 0;
  let ny = 1;
  points.forEach(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(points.length - 1, i + 1)];
    const d = Math.hypot(bx - ax, by - ay);
    // A pen held still has no direction: keep the last one.
    if (d > 0) {
      nx = -(by - ay) / d;
      ny = (bx - ax) / d;
    }
    const r = radius(i);
    left.push(`${n1(x + nx * r)} ${n1(y + ny * r)}`);
    right.unshift(`${n1(x - nx * r)} ${n1(y - ny * r)}`);
  });
  return `M${left.concat(right).join("L")}Z`;
}

/** The Proof line's stroke: a gentle curve down a 30 by 100 box, thin at the top and hard at the bottom. */
export function sideStroke(): string {
  const points: Point[] = Array.from({ length: 29 }, (_, i) => [14 + 4 * Math.sin((i / 28) * 7), 2 + 94 * (i / 28)]);
  return outline(points, (i) => 0.6 + 4.2 * (i / 28));
}
