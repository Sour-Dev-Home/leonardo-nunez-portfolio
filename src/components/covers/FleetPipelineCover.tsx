// gpu-fleet's card cover: the pipeline in miniature, footage in and spoken words out (design B, approved by the
// maintainer on 5 December 2026). Drawn at rest in its finished state: the frame at Player, the line filled, the
// line spoken. That still is the first paint and the reduced-motion picture; work.css ("Animated covers") plays it.
// The accent marks only the stations I decide (Footage filled, Scenes and Bible ringed); Words is dashed because it
// isn't built yet. The spoken line is invented: never put real dialogue or descriptions of the game's footage here.
// Decorative, like every cover: the card's title names the project.

const STATIONS: { x: number; label: string; kind: "me" | "ring" | "code" | "none" }[] = [
  { x: 40, label: "Footage", kind: "me" },
  { x: 88, label: "Scenes", kind: "ring" },
  { x: 136, label: "Fleet", kind: "code" },
  { x: 184, label: "Bible", kind: "ring" },
  { x: 232, label: "Words", kind: "none" },
  { x: 280, label: "Player", kind: "code" },
];

export function FleetPipelineCover() {
  return (
    <svg className="fc" viewBox="0 0 320 180" aria-hidden="true" focusable="false">
      <g className="fc-strip">
        {Array.from({ length: 10 }, (_, i) => (
          <g key={i}>
            <rect className="fc-paper" x={-4 + i * 40} y={14} width={34} height={26} />
            <rect className="fc-ink" x={-2 + i * 40} y={9} width={5} height={3} />
            <rect className="fc-ink" x={24 + i * 40} y={9} width={5} height={3} />
            <rect className="fc-ink" x={-2 + i * 40} y={42} width={5} height={3} />
            <rect className="fc-ink" x={24 + i * 40} y={42} width={5} height={3} />
          </g>
        ))}
      </g>
      <line className="fc-rail" x1={40} y1={92} x2={280} y2={92} />
      <line className="fc-fill" x1={40} y1={92} x2={280} y2={92} />
      {STATIONS.map((s) => (
        <circle key={s.label} className={`fc-st fc-${s.kind}`} cx={s.x} cy={92} r={s.kind === "ring" ? 6 : 7} />
      ))}
      {STATIONS.map((s) => (
        <text key={s.label} className="fc-label" x={s.x} y={118} textAnchor="middle">
          {s.label}
        </text>
      ))}
      <g className="fc-tok">
        <rect className="fc-ink" x={29} y={69} width={22} height={15} />
        <rect className="fc-me" x={33} y={73} width={14} height={7} />
      </g>
      <g className="fc-line">
        <path className="fc-ink" d="M40 144 l5 0 l6 -5 l0 16 l-6 -5 l-5 0 z" />
        <path className="fc-wave" d="M56 142 q4 5 0 10" />
        <g className="fc-arcs">
          <path className="fc-wave" d="M61 139 q7 8 0 16" />
          <path className="fc-wave" d="M66 136 q10 11 0 22" />
        </g>
        <text className="fc-say" x={64} y={152}>
          “A hooded woman sits down across from him.”
        </text>
      </g>
    </svg>
  );
}
