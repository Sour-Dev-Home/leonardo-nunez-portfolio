// Steps the pipeline figure from station to station (pipeline.ts). It draws what viewAt says and decides nothing.
// The reader moves it: a station button, Previous and Next, the arrow keys inside the figure, or Play, which dwells
// DWELL seconds on each station and stops at the last. It opens paused on station 1, so nothing changes under a
// reader who hasn't asked; under reduced motion the token jumps and the examples stand still (pipeline.css).
import { STATIONS, viewAt } from "./pipeline";
import { startLoop, whileOnScreen } from "../../../design/figure/loop";
import { tickGoal, wireControls } from "../../../design/figure/controls";

/** Seconds on each station while playing. */
export const DWELL = 4.2;

export function mount(root: HTMLElement): () => void {
  const route = root.querySelector<HTMLElement>(".pl-route")!;
  const tok = root.querySelector<HTMLElement>("[data-tok]")!;
  const fill = root.querySelector<HTMLElement>("[data-fill]")!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-station]")];
  const scenes = [...root.querySelectorAll<SVGSVGElement>("[data-scene]")];
  const notes = [...root.querySelectorAll<HTMLElement>("[data-note]")];
  const pp = root.querySelector<HTMLButtonElement>("[data-playpause]")!;
  const last = STATIONS.length - 1;
  let cur = 0;
  let t = 0;

  const place = () => {
    const r = route.getBoundingClientRect();
    const b = buttons[cur].getBoundingClientRect();
    tok.style.left = `${b.left - r.left + b.width / 2}px`;
  };

  function show(i: number) {
    const v = viewAt(i);
    cur = v.station;
    t = 0;
    buttons.forEach((b, j) => b.setAttribute("aria-current", String(j === cur)));
    scenes.forEach((s, j) => s.toggleAttribute("hidden", j !== cur));
    notes.forEach((n, j) => n.toggleAttribute("hidden", j !== cur));
    fill.style.width = `${v.filled * 100}%`;
    place();
    if (cur === last) tickGoal(root, "end");
    if (STATIONS[cur].built === "none") tickGoal(root, "unbuilt");
  }

  // Playing: dwell on a station, then step; at the last one, stop (the play button turns back to Play).
  function frame(dt: number): boolean {
    t += dt;
    if (t < DWELL) return true;
    if (cur === last) {
      pp.click();
      return false;
    }
    show(cur + 1);
    return true;
  }

  const loop = startLoop(frame, { autoplay: false });
  const offScreen = whileOnScreen(root, loop);
  const unwire = wireControls(root, loop, () => show(0));

  const off: (() => void)[] = [];
  const on = <E extends Event>(el: EventTarget, type: string, fn: (e: E) => void) => {
    el.addEventListener(type, fn as EventListener);
    off.push(() => el.removeEventListener(type, fn as EventListener));
  };
  // Any step the reader takes by hand pauses Play.
  const byHand = (i: number) => {
    if (loop.playing()) pp.click();
    show(i);
  };
  on(pp, "click", () => {
    if (!loop.playing()) return;
    if (cur === last) show(0);
    t = 0;
    loop.wake();
  });
  buttons.forEach((b, i) => on(b, "click", () => byHand(i)));
  on(root.querySelector("[data-prev]")!, "click", () => byHand(cur - 1));
  on(root.querySelector("[data-next]")!, "click", () => byHand(cur + 1));
  on<KeyboardEvent>(root, "keydown", (e) => {
    const to = { ArrowRight: cur + 1, ArrowLeft: cur - 1, Home: 0, End: last }[e.key];
    if (to === undefined || (e.target as Element).closest("input")) return;
    e.preventDefault();
    byHand(to);
    if (buttons.includes(document.activeElement as HTMLButtonElement)) buttons[cur].focus();
  });
  const ro = new ResizeObserver(place);
  ro.observe(route);

  show(0);
  pp.setAttribute("data-ready", "");
  return () => {
    loop.destroy();
    offScreen();
    unwire();
    ro.disconnect();
    off.forEach((f) => f());
  };
}
