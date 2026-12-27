import { ANSWERS, type Stage } from "./answers";

/** A pick turns the page over: the answer in words, and the seconds that decide it marked on the wave. */
export function mount(root: HTMLElement): () => void {
  const stages = root.querySelector<HTMLElement>(".ul-stages")!;
  const pick = (event: Event) => {
    const stage = (event.target as Element).closest<HTMLButtonElement>("button[data-stage]")?.dataset.stage as Stage | undefined;
    if (!stage) return;
    root.querySelector(".ul-q")!.textContent = ANSWERS[stage].title;
    root.querySelector(".ul-say")!.textContent = ANSWERS[stage].say;
    root.querySelector(".ul-reader")!.classList.add("is-done");
  };
  stages.addEventListener("click", pick);
  stages.setAttribute("data-ready", "");
  return () => stages.removeEventListener("click", pick);
}
