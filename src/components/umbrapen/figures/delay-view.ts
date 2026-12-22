// Draws the delay figure from the model: the demo stroke on the loop's clock, or the reader's own ink on the page's.
import { wireControls } from "../../../design/figure/controls";
import { prefersReducedMotion, startLoop, whileOnScreen } from "../../../design/figure/loop";
import { IPAD, PC, STILL_AT } from "./captions";
import { DEMO_INK, demoTime, inkPath, lastAt, type Ink } from "./model";

export function mount(root: HTMLElement): () => void {
  const pad = root.querySelector<SVGSVGElement>(".ub-screen.ipad")!;
  const screen = root.querySelector<SVGSVGElement>(".ub-screen:not(.ipad)")!;
  const range = root.querySelector<HTMLInputElement>('input[type="range"]')!;
  const out = root.querySelector("output")!;
  const play = root.querySelector<HTMLButtonElement>("[data-playpause]")!;

  let ink: Ink[] = [];
  let byHand = false;
  let down = false;
  let elapsed = prefersReducedMotion() ? STILL_AT : 0;

  const dot = (el: Element, point: Ink | undefined, [w, h]: readonly [number, number]) => {
    el.toggleAttribute("hidden", !point);
    if (!point) return;
    el.setAttribute("cx", String(point.x * w));
    el.setAttribute("cy", String(point.y * h));
  };
  const draw = () => {
    const wait = +range.value;
    const points = byHand ? ink : DEMO_INK;
    const now = byHand ? performance.now() : demoTime(elapsed);
    const here = byHand ? ink[ink.length - 1] : lastAt(points, now);
    pad.querySelector("path")!.setAttribute("d", inkPath(points, now, ...IPAD));
    screen.querySelector("path")!.setAttribute("d", inkPath(points, now - wait, ...PC));
    dot(pad.querySelector(".dot")!, here, IPAD);
    dot(screen.querySelector(".ghost")!, here, PC);
    dot(screen.querySelector(".dot")!, lastAt(points, now - wait), PC);
  };

  const loop = startLoop(
    (dt) => {
      elapsed += dt * 1000;
      draw();
      // With the reader's own ink, stop once the PC's pen has caught up.
      return !byHand || down || (ink.length > 0 && performance.now() - ink[ink.length - 1].at < +range.value + 50);
    },
    { autoplay: !prefersReducedMotion() },
  );
  const offScreen = whileOnScreen(root, loop);
  const unwire = wireControls(root, loop, () => {
    ink = [];
    byHand = true;
    draw();
  });

  const put = (e: PointerEvent, start: boolean) => {
    const box = pad.getBoundingClientRect();
    const scale = box.width / pad.clientWidth || 1;
    const edge = pad.clientLeft * scale;
    ink.push({
      x: (e.clientX - box.left - edge) / (box.width - 2 * edge),
      y: (e.clientY - box.top - edge) / (box.height - 2 * edge),
      p: e.pointerType === "pen" ? Math.max(0.1, e.pressure) : 0.45,
      at: performance.now(),
      start,
    });
    if (ink.length > 4000) ink.splice(0, 1000);
    loop.wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!byHand) {
      byHand = true;
      ink = [];
    }
    down = true;
    // A paused figure (or reduced motion) still has to follow the reader's own hand.
    if (!loop.playing()) play.click();
    try {
      pad.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer tracks: drawing works without the capture.
    }
    put(e, true);
  };
  const onMove = (e: PointerEvent) => {
    if (down) put(e, false);
  };
  const onUp = () => {
    down = false;
  };
  const onRange = () => {
    out.textContent = `${range.value} ms`;
    loop.wake();
    draw();
  };
  // After Clear there is nothing to play, and someone on a keyboard can't draw: Play brings the demo back.
  const onPlay = () => {
    if (!byHand || down || ink.length > 0 || !loop.playing()) return;
    byHand = false;
    elapsed = 0;
    loop.wake();
  };
  // After wireControls' own listener, so `playing` is already the new state.
  play.addEventListener("click", onPlay);
  pad.addEventListener("pointerdown", onDown);
  pad.addEventListener("pointermove", onMove);
  pad.addEventListener("pointerup", onUp);
  pad.addEventListener("pointercancel", onUp);
  range.addEventListener("input", onRange);
  onRange();
  play.setAttribute("data-ready", "");

  return () => {
    loop.destroy();
    offScreen();
    unwire();
    play.removeEventListener("click", onPlay);
    pad.removeEventListener("pointerdown", onDown);
    pad.removeEventListener("pointermove", onMove);
    pad.removeEventListener("pointerup", onUp);
    pad.removeEventListener("pointercancel", onUp);
    range.removeEventListener("input", onRange);
  };
}
