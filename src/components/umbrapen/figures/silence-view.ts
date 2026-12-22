import { penAfter, SILENCE_SAY } from "./model";

export function mount(root: HTMLElement): () => void {
  const range = root.querySelector<HTMLInputElement>('input[type="range"]')!;
  const out = root.querySelector("output")!;
  const mark = root.querySelector<HTMLElement>(".ub-lapse i")!;
  const say = root.querySelector("[aria-live]")!;
  const hush = () => {
    const ms = +range.value;
    out.textContent = `${ms} ms`;
    mark.style.left = `${(ms / +range.max) * 100}%`;
    // Only on a change of state, so a screen reader isn't told the same sentence at every step of the drag.
    const words = SILENCE_SAY[penAfter(ms)];
    if (say.textContent !== words) say.textContent = words;
  };
  range.addEventListener("input", hush);
  hush();
  root.querySelector(".ub-ctl")!.setAttribute("data-ready", "");
  return () => range.removeEventListener("input", hush);
}
