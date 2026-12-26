import { prefersReducedMotion } from "../../../design/figure/loop";
import { glide, GLIDE_MS, linkView, pencilArt } from "./pencil";

export function mount(root: HTMLElement): () => void {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("button[data-state]")];
  const part = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const body = part(".body");
  const tip = part(".tip");
  const shadow = part<SVGPathElement>(".shadow");
  const field = part<HTMLElement>(".up-field");
  const title = part(".up-title");
  const text = part(".up-text");
  const say = part("[aria-live]");

  let now = linkView(buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.state).pose;
  let frame = 0;

  const draw = () => {
    const art = pencilArt(now);
    body.setAttribute("d", art.body);
    tip.setAttribute("d", art.tip);
    tip.setAttribute("fill", art.point);
    shadow.setAttribute("transform", art.shift);
    shadow.setAttribute("fill", art.shade);
    shadow.style.visibility = art.shown ? "visible" : "hidden";
    field.style.backgroundColor = art.field;
  };
  const pick = (e: Event) => {
    const button = e.currentTarget as HTMLButtonElement;
    const to = linkView(button.dataset.state);
    // From where the pencil is, also when it is still on its way.
    const from = now;
    const start = performance.now();
    cancelAnimationFrame(frame);
    const step = (at: number) => {
      const ms = prefersReducedMotion() ? GLIDE_MS : at - start;
      now = glide(from, to.pose, ms);
      draw();
      if (ms < GLIDE_MS) frame = requestAnimationFrame(step);
    };
    step(start);
    title.textContent = to.title;
    text.textContent = to.text;
    say.textContent = to.say;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
  };

  buttons.forEach((b) => b.addEventListener("click", pick));
  part(".ub-steps").setAttribute("data-ready", "");
  return () => {
    cancelAnimationFrame(frame);
    buttons.forEach((b) => b.removeEventListener("click", pick));
  };
}
