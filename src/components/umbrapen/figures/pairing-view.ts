import { PAIR_STEPS } from "./model";

export function mount(root: HTMLElement): () => void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("button[data-step]")];
  const say = root.querySelector("[aria-live]")!;
  const show = (e: Event) => {
    const step = Number((e.currentTarget as HTMLElement).dataset.step);
    root.querySelectorAll<SVGGElement>("g[data-s]").forEach((g) => g.classList.toggle("on", Number(g.dataset.s) === step));
    buttons.forEach((b, i) => (i === step ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current")));
    say.textContent = PAIR_STEPS[step].say;
  };
  buttons.forEach((b) => b.addEventListener("click", show));
  root.querySelector(".ub-steps")!.setAttribute("data-ready", "");
  return () => buttons.forEach((b) => b.removeEventListener("click", show));
}
