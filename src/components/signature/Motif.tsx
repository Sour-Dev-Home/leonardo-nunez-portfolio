// A project's teal line drawing, in a 400 x 400 box meant to bleed off a corner. Decoration only: aria-hidden, and
// pointer-events are off in signature.css. Colours come from the --sg-teal / --sg-rust / --sg-paper of whatever
// holds it, so one drawing serves the paper, black and rust grounds. The motion is in signature.css and runs only
// where that file allows it (the case header; a Home card while hovered or focused) and never under reduced motion.
// leases: tickets slide to three GPU chips (gpu-fleet). belts: five belts, the fourth slow (satisfactory-dash).
// rings: sonar rings (Metaphor). umbra: a tablet and its shadow, the PC (Umbrapen; its own 440 x 300 box). Plain React
// with no island: it is rendered to HTML at build time.
import { umbra } from "../umbrapen/umbra";

export type MotifKind = "leases" | "belts" | "rings" | "umbra";

function leases(): string {
  const chips: [number, number, number][] = [
    [285, 100, 3],
    [295, 225, 3.8],
    [220, 325, 4.6],
  ];
  const parts = chips.map(([x, y, d]) => {
    const path = `M 150 190 C 230 190, ${x - 70} ${y}, ${x - 34} ${y}`;
    const pins = [-14, -5, 4, 13]
      .map((o) => `<line x1="${x + o}" y1="${y - 30}" x2="${x + o}" y2="${y - 24}"/><line x1="${x + o}" y1="${y + 24}" x2="${x + o}" y2="${y + 30}"/>`)
      .join("");
    return (
      `<path d="${path}" fill="none" stroke="var(--sg-teal)" stroke-width="1.2" stroke-dasharray="3 5"/>` +
      `<g class="chip" stroke="var(--sg-teal)" stroke-width="1.6">${pins}<rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="5" fill="var(--sg-paper)"/>` +
      // A flat fill change only: the inner square darkens while the chip holds a ticket.
      `<rect class="hold" x="${x - 13}" y="${y - 13}" width="26" height="26" rx="3" fill="var(--sg-teal)" stroke="none" style="--dur:${d}s"/></g>` +
      `<rect class="tk" x="-11" y="-7" width="22" height="14" rx="2" fill="var(--sg-rust)" style="offset-path:path('${path}');offset-distance:100%;--dur:${d}s"/>`
    );
  });
  const stack = [0, 1, 2]
    .map((i) => `<rect x="${118 + i * 3}" y="${170 - i * 5}" width="52" height="34" rx="3" fill="var(--sg-paper)" stroke="var(--sg-teal)" stroke-width="1.4"/>`)
    .join("");
  return parts.join("") + stack;
}

/** The same leases drawing, scaled up for the short case header: a 1100 x 300 canvas pinned to the right, with the
 *  stack at about 58% across and three chips near the right edge. The first chip holds a ticket (its inner square
 *  pulses by fill-opacity, a flat change); the other two sit at rest. */
function leasesWide(): string {
  const chips: [number, number, number][] = [
    [930, 40, 4],
    [960, 120, 5.2],
    [850, 200, 6.4],
  ];
  const T = "var(--sg-teal)";
  const parts = chips.map(([x, y, d], i) => {
    const path = `M 710 160 C 800 160, ${x - 80} ${y + 30}, ${x - 6} ${y + 30}`;
    const pins = [1, 2, 3]
      .map((n) => `<line x1="${x + 15 * n}" y1="${y - 6}" x2="${x + 15 * n}" y2="${y}"/><line x1="${x + 15 * n}" y1="${y + 60}" x2="${x + 15 * n}" y2="${y + 66}"/>`)
      .join("");
    const inner = `<rect${i === 0 ? ' class="hold"' : ""} x="${x + 15}" y="${y + 15}" width="30" height="30" rx="3" fill="${T}" fill-opacity="${i === 0 ? 0.5 : 0.25}" stroke="none" style="--dur:${d}s"/>`;
    return (
      `<path d="${path}" fill="none" stroke="${T}" stroke-width="1.6" stroke-dasharray="3 6"/>` +
      `<g class="chip" stroke="${T}" stroke-width="1.8">${pins}<rect x="${x}" y="${y}" width="60" height="60" rx="5" fill="var(--sg-paper)"/>${inner}</g>` +
      `<rect class="tk" x="-11" y="-7" width="22" height="14" rx="2" fill="var(--sg-rust)" style="offset-path:path('${path}');offset-distance:100%;--dur:${d}s"/>`
    );
  });
  const stack = [0, 1, 2]
    .map((i) => `<rect x="${640 + i * 4}" y="${150 - i * 6}" width="64" height="42" rx="3" fill="var(--sg-paper)" stroke="${T}" stroke-width="1.6"/>`)
    .join("");
  return parts.join("") + `<g class="stack">${stack}</g>`;
}

function belts(): string {
  let s = "";
  [60, 130, 200, 270, 340].forEach((y, i) => {
    const slow = i === 3;
    const c = slow ? "var(--sg-rust)" : "var(--sg-teal)";
    const d = `M -80 ${y} C 150 ${y} 210 200 300 200`;
    s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${slow ? 3 : 1.4}"/>`;
    // Items ride the belt; the slow belt crawls and its items bunch up, the backup the dashboard traces.
    const n = slow ? 5 : 4;
    const dur = slow ? 14 : 3.2;
    for (let k = 0; k < n; k++) {
      const at = slow ? 0.06 + k * 0.07 : k / n;
      s += `<circle class="item" r="${slow ? 4.5 : 3.5}" fill="${c}" style="offset-path:path('${d}');offset-distance:${(at * 100).toFixed(0)}%;--dur:${dur}s;animation-delay:${(-at * dur).toFixed(2)}s"/>`;
    }
  });
  // Mirrored: the belts enter from off the right edge and meet a machine near the left.
  return `<g transform="translate(400 0) scale(-1 1)">${s}<rect x="300" y="168" width="64" height="64" rx="6" fill="var(--sg-paper)" stroke="var(--sg-teal)" stroke-width="2"/><rect x="316" y="184" width="32" height="32" rx="3" fill="var(--sg-teal)" opacity=".5"/></g>`;
}

function rings(): string {
  const circles = [60, 110, 160].map((r) => `<circle class="r" cx="200" cy="200" r="${r}"/>`).join("");
  return `<g fill="none" stroke="var(--sg-teal)" stroke-width="1.6">${circles}</g><circle cx="200" cy="200" r="9" fill="var(--sg-teal)"/>`;
}

const DRAW: Record<MotifKind, () => string> = { leases, belts, rings, umbra };

export function Motif({ kind, className, wide }: { kind: MotifKind; className?: string; wide?: boolean }) {
  // Only the leases drawing has a wide form (gpu-fleet's header); any other kind ignores the flag.
  const isWide = wide && kind === "leases";
  return (
    <svg
      className={["motif", `motif-${kind}`, isWide && "motif-wide", className].filter(Boolean).join(" ")}
      viewBox={isWide ? "0 0 1100 300" : kind === "umbra" ? "0 0 440 300" : "0 0 400 400"}
      preserveAspectRatio={isWide ? "xMaxYMid slice" : undefined}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: isWide ? leasesWide() : DRAW[kind]() }}
    />
  );
}
