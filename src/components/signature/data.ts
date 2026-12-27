// What each rail case page brings of its own signature: the corner drawing, the faded mark behind the header, the
// next-project footer drawing and the rail marker. The leads are the pages' own (the header shows them; the rail
// no longer does). Everything here is decoration or already-written copy; nothing is a claim.
import { RAIL_LEAD as FLEET_LEAD } from "../fleet/case/data";
import { RAIL_LEAD as SATIS_LEAD } from "../satis/data";
import { RAIL_LEAD as METAPHOR_LEAD } from "../metaphor/case/data";
import { RAIL_LEAD as UMBRAPEN_LEAD } from "../umbrapen/data";
import { RAIL_LEAD as UNDERLID_LEAD } from "../underlid/data";
import type { MotifKind } from "./Motif";

export type Mark =
  | { kind: "stamp"; title: string; sub: string }
  | { kind: "stencil"; text: string }
  | { kind: "script"; lines: [string, string] }
  // Words that get heavier letter by letter, in the display face the page already loads.
  | { kind: "press"; text: string };

export interface Signature {
  lead: string;
  /** The teal drawing off the header's top-right corner. */
  motif: MotifKind;
  /** The faded rust mark behind everything in the header. */
  mark: Mark;
  /** The rail marker. */
  marker: "ticket" | "item" | "ping" | "shadow";
  /** A face that only a figure on the page uses, preloaded for the same reason as the mark's (markFontFile). */
  figureFont?: string;
}

/** Underlid's header is one eye (components/underlid), so it has no corner drawing and no faded mark. */
export interface EyeSignature {
  lead: string;
  motif?: undefined;
  mark?: undefined;
  marker: "eye";
  figureFont?: string;
}

export const SIGNATURES: Record<string, Signature | EyeSignature> = {
  underlid: { lead: UNDERLID_LEAD, marker: "eye", figureFont: "/fonts/familjen-grotesk-latin-700-normal.woff2" },
  "gpu-fleet": {
    lead: FLEET_LEAD,
    motif: "leases",
    mark: { kind: "stamp", title: "LEASE EXPIRED", sub: "RETRIED, NOT LOST" },
    marker: "ticket",
  },
  "satisfactory-dash": {
    lead: SATIS_LEAD,
    motif: "belts",
    mark: { kind: "stencil", text: "60 / min" },
    marker: "item",
  },
  "metaphor-refantazio": {
    lead: METAPHOR_LEAD,
    motif: "rings",
    mark: { kind: "script", lines: ["play it", "by ear"] },
    marker: "ping",
  },
  umbrapen: {
    lead: UMBRAPEN_LEAD,
    motif: "umbra",
    mark: { kind: "press", text: "press harder" },
    marker: "shadow",
    figureFont: "/fonts/gabarito-latin-700-normal.woff2",
  },
};

/** The drawing a next-project footer shows: the NEXT page's own. lanes (and anything else) has none. */
export function footerMotif(nextSlug: string): MotifKind | undefined {
  return SIGNATURES[nextSlug]?.motif;
}

/** The woff2 the page's faded mark is set in (preloaded: font-display: optional never swaps a late font in). */
export function markFontFile(slug: string): string | undefined {
  const kind = SIGNATURES[slug]?.mark?.kind;
  // "press" is set in the display face, which every page already loads.
  const files: Partial<Record<Mark["kind"], string>> = {
    stamp: "special-elite-latin-400-normal",
    stencil: "big-shoulders-stencil-display-latin-800-normal",
    script: "mrs-saint-delafield-latin-400-normal",
  };
  const file = kind && files[kind];
  return file ? `/fonts/${file}.woff2` : undefined;
}

/** The project's slug from a page URL's path: "/projects/gpu-fleet", "/projects/gpu-fleet.html" and a trailing slash all give "gpu-fleet". */
export function slugFromPath(pathname: string): string {
  return (pathname.split("/").filter(Boolean).pop() ?? "").replace(/\.html$/, "");
}
