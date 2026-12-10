// The pipeline figure's storyboard (PipelineFigure.astro). The question, in the case study's words: how does one
// cutscene get from a recorded playthrough to a description a blind player hears? The model is pipeline.ts: the
// figure's state is the station showing. Every fact comes from the gpu-fleet session's explainer of 5 December 2026,
// checked against gpu-fleet's main branch (214d14d) and its feat/pass2-v2 branch.
import { STATIONS, headingFor, viewAt, type PipelineView } from "./pipeline";
import type { Input, Storyboard } from "../../../design/figure/storyboard";

const at = (i: number) => `[data-station="${i}"]`;
const go = (i: number) => (s: PipelineView) => void Object.assign(s, viewAt(i));
const inputs: Input<PipelineView>[] = [
  { at: 2, click: "[data-next]", apply: (s) => void Object.assign(s, viewAt(s.station + 1)) },
  { at: 4, click: at(4), apply: go(4) },
  { at: 6, click: at(7), apply: go(7) },
  { at: 8, click: at(10), apply: go(10) },
];
const on = (i: number) => (s: PipelineView) => s.station === i || `on station ${s.station + 1}, expected ${i + 1}`;
const cut = { dur: "slow", ease: "ease-in-out", reduced: "instant" } as const;

export const pipelineStoryboard: Storyboard<PipelineView> = {
  figure: "pipeline",
  page: "/projects/gpu-fleet",
  seed: 0, // nothing random
  inputs,
  replay: (t, ins) => {
    const s = viewAt(0);
    for (const i of [...ins].sort((a, b) => a.at - b.at)) if (i.at <= t) i.apply(s);
    return s;
  },
  beats: [
    { id: "footage", teaches: "It starts from a playthrough I record, and two tables the mod exports.", caption: headingFor(0), at: 1, holds: on(0) },
    {
      id: "borders",
      teaches: "Code proposes where each scene starts and ends; I confirm it.",
      caption: headingFor(1),
      at: 3,
      enter: { ...cut, moves: "the film frame rides to station 2; the waveform's lines pin, then the borders appear" },
      holds: on(1),
    },
    {
      id: "bible",
      teaches: "Code locates most speakers; I place the rest with one click and confirm each card.",
      caption: headingFor(4),
      at: 5,
      enter: { ...cut, moves: "the frame rides to station 5; the crop box closes on the hooded woman" },
      holds: on(4),
    },
    {
      id: "pass2",
      teaches: "The step that writes the words is the one not built yet.",
      caption: headingFor(7),
      at: 7,
      enter: { ...cut, moves: "the frame rides to station 8; the entries type out" },
      holds: (s) => (on(7)(s) === true && STATIONS[s.station].built === "none") || "station 8 should be pass 2, not built",
    },
    {
      id: "in-game",
      teaches: "The player hears a tone, then the description, at its moment.",
      caption: headingFor(10),
      at: 9,
      enter: { ...cut, moves: "the frame rides to the last station; the tone, then the spoken line" },
      holds: on(10),
    },
  ],
};
