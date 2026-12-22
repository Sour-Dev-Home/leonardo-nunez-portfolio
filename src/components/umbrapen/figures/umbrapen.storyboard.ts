// The beats of the three Umbrapen figures (docs/superpowers/specs/2026-12-22-umbrapen-figures.md), checked against
// model.ts. Only tests import this; it never ships.
import { replayFixed, type Storyboard } from "../../../design/figure/storyboard";
import { DELAY_CAPTION, WAIT_MS } from "./captions";
import { DEMO_INK, DEMO_MS, demoTime, lastAt, PAIR_STEPS, penAfter, SILENCE_SAY, type PenState } from "./model";

const PAGE = "/projects/umbrapen";

type Delay = { elapsed: number; wait: number };
const gap = (s: Delay) => {
  const now = demoTime(s.elapsed);
  return lastAt(DEMO_INK, now)!.at - (lastAt(DEMO_INK, now - s.wait)?.at ?? 0);
};

export const delayStoryboard: Storyboard<Delay> = {
  figure: "delay",
  page: PAGE,
  seed: 0,
  inputs: [{ at: 2, click: 'input[type="range"]', value: 300, apply: (s) => (s.wait = 300) }],
  replay: (at, inputs) => replayFixed(() => ({ elapsed: 0, wait: WAIT_MS }), (s, dt) => (s.elapsed += dt * 1000), at, inputs),
  beats: [
    {
      id: "trailing",
      teaches: "The PC's pen is where the Pencil was a moment ago.",
      caption: DELAY_CAPTION,
      at: 1.6,
      holds: (s) => (gap(s) > 0 && gap(s) <= WAIT_MS + 20 ? true : `gap ${gap(s)}`),
    },
    {
      id: "longer-delay",
      teaches: "A longer delay, a longer distance.",
      caption: DELAY_CAPTION,
      at: 2.6,
      enter: { dur: "base", ease: "linear", reduced: "instant", moves: "the teal line falls further behind the rust one" },
      holds: (s) => (s.wait === 300 && gap(s) > 200 ? true : `gap ${gap(s)}`),
    },
    {
      id: "caught-up",
      teaches: "When the Pencil stops, the PC's pen arrives.",
      caption: DELAY_CAPTION,
      at: 4.2,
      enter: { dur: (DEMO_MS + WAIT_MS) / 1000 - 2.6, ease: "linear", reduced: "instant", moves: "the teal line finishes the stroke" },
      holds: (s) => (gap(s) === 0 ? true : `gap ${gap(s)}`),
    },
  ],
};

type Pairing = { step: number };
const pick = (at: number, step: number) => ({ at, click: `button[data-step="${step}"]`, apply: (s: Pairing) => void (s.step = step) });

export const pairingStoryboard: Storyboard<Pairing> = {
  figure: "pairing",
  page: PAGE,
  seed: 0,
  inputs: [pick(1, 1), pick(2, 2), pick(3, 3), pick(4, 4)],
  replay: (at, inputs) => replayFixed(() => ({ step: 0 }), () => {}, at + 1 / 60, inputs),
  beats: PAIR_STEPS.map((step, i) => ({
    id: step.name.toLowerCase(),
    teaches: step.say,
    caption: step.say,
    at: i + 0.5,
    enter: i ? { dur: "base" as const, ease: "ease-out" as const, reduced: "instant" as const, moves: "the step's drawing fades in" } : undefined,
    holds: (s: Pairing) => (s.step === i ? true : `step ${s.step}`),
  })),
};

type Silence = { ms: number };
const drag = (at: number, ms: number) => ({ at, click: 'input[type="range"]', value: ms, apply: (s: Silence) => void (s.ms = ms) });
const beat = (id: string, teaches: string, at: number, state: PenState) => ({
  id,
  teaches,
  caption: SILENCE_SAY[state],
  at,
  enter: at > 1 ? { dur: "fast" as const, ease: "linear" as const, reduced: "instant" as const, moves: "the mark follows the slider" } : undefined,
  holds: (s: Silence) => (penAfter(s.ms) === state ? true : `${s.ms} ms`),
});

export const silenceStoryboard: Storyboard<Silence> = {
  figure: "silence",
  page: PAGE,
  seed: 0,
  inputs: [drag(1, 180), drag(2, 280)],
  replay: (at, inputs) => replayFixed(() => ({ ms: 60 }), () => {}, at, inputs),
  beats: [
    beat("touching", "A short gap is normal and the stroke goes on.", 0.5, "touching"),
    beat("raised", "After 100 ms of silence the PC raises the pen.", 1.5, "raised"),
    beat("gone", "After 250 ms it takes the pen away.", 2.5, "gone"),
  ],
};

export const umbrapenStoryboards = [delayStoryboard, pairingStoryboard, silenceStoryboard];
