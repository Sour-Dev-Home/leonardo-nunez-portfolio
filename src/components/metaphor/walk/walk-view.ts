// Plays one exported walk on the drawing WalkReplay.astro made: moves the player, shows each said line as the caption
// (and speaks it, if asked), plays each cue as a short panned tone and draws it as rings at its source. Nothing plays
// until the reader presses Play; tones and speech start from that press. With reduced motion the rings don't grow.
import { wireControls } from "../../../design/figure/controls";
import { prefersReducedMotion, startLoop, whileOnScreen } from "../../../design/figure/loop";
import { actNote, caption, dueBy, facing, poseAt, sourceOf, toScreen, toneOf, type Entry, type Walk } from "./walk-replay";

const SVG = "http://www.w3.org/2000/svg";
const RING_MS = 700;
const RING_R = 140;

export function mount(root: HTMLElement): () => void {
  const reduced = prefersReducedMotion();
  const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
  const captionEl = $<HTMLElement>("[data-caption]");
  const actEl = $<HTMLElement>("[data-act]");
  const timeEl = $<HTMLElement>("[data-time]");
  const pp = $<HTMLButtonElement>("[data-playpause]");
  const toggles = {
    tones: $<HTMLButtonElement>("[data-tones]"),
    speak: $<HTMLButtonElement>("[data-speak]"),
    screen: $<HTMLButtonElement>("[data-screen]"),
  };
  const pressed = (b: HTMLButtonElement) => b.getAttribute("aria-pressed") === "true";
  const canSpeak = typeof speechSynthesis !== "undefined" && typeof SpeechSynthesisUtterance !== "undefined";
  if (!canSpeak) toggles.speak.disabled = true;

  const cache = new Map<string, Promise<Walk>>();
  let walk: Walk | null = null;
  let chosen = $<HTMLButtonElement>('[data-walk][aria-pressed="true"]');
  let t = 0;
  let next = 0; // the first transcript line not yet played
  let marks = 0;
  let audio: AudioContext | null = null;
  const rings: { el: SVGCircleElement; born: number }[] = [];

  const svg = () => $<SVGSVGElement>(`svg[data-map="${chosen.dataset.walk}"]`);
  const load = (b: HTMLButtonElement) => {
    const url = b.dataset.url!;
    if (!cache.has(url)) {
      const got = fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json() as Promise<Walk>;
      });
      got.catch(() => cache.delete(url)); // a failed load is tried again on the next choice
      cache.set(url, got);
    }
    return cache.get(url)!;
  };

  // A loaded walk is drawn at once and, if Play was pressed while it loaded, starts moving.
  const show = (b: HTMLButtonElement) =>
    load(b).then(
      (w) => {
        if (chosen !== b) return;
        walk = w;
        draw();
        pp.dataset.ready = "";
        loop.wake();
      },
      () => {
        if (chosen === b) captionEl.textContent = "The walk didn't load. Choose it again to retry.";
      },
    );

  const draw = () => {
    if (!walk) return;
    const pose = poseAt(walk.path, t);
    const p = toScreen(pose.x, pose.z);
    const f = facing(pose.heading);
    const player = svg().querySelector<SVGGElement>("[data-player]")!;
    player.setAttribute("transform", `translate(${Math.round(p.sx)} ${Math.round(p.sy)})`);
    const face = player.querySelector("[data-face]")!;
    face.setAttribute("x2", String(Math.round(f.dx * 48)));
    face.setAttribute("y2", String(Math.round(f.dy * 48)));
    timeEl.textContent = `${(t / 1000).toFixed(1)} s of ${(walk.summary.milliseconds / 1000).toFixed(1)} s`;
  };

  const tone = (e: Entry) => {
    if (!audio || !pressed(toggles.tones) || !e.sound) return;
    const { hertz, pan, seconds } = toneOf(e.sound);
    const at = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const panner = audio.createStereoPanner();
    osc.frequency.value = hertz;
    panner.pan.value = pan;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.12, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    osc.connect(gain).connect(panner).connect(audio.destination);
    osc.start(at);
    osc.stop(at + seconds + 0.02);
  };

  const ring = (e: Entry) => {
    if (!walk) return;
    const src = sourceOf(walk, e, marks);
    const p = toScreen(src.x, src.z);
    const el = document.createElementNS(SVG, "circle");
    el.setAttribute("cx", String(Math.round(p.sx)));
    el.setAttribute("cy", String(Math.round(p.sy)));
    el.setAttribute("r", String(reduced ? RING_R * 0.6 : 10));
    el.setAttribute("class", e.sound?.name === "Bump" ? "wr-ring wr-bump" : "wr-ring");
    svg().querySelector("[data-rings]")!.append(el);
    rings.push({ el, born: t });
  };

  const say = (text: string) => {
    captionEl.textContent = caption(text);
    // Queued, not cut: the browser speaks each line after the one before, as the mod's own speech does.
    if (canSpeak && pressed(toggles.speak)) speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  const happen = (e: Entry) => {
    if (e.kind === "said") say(e.text);
    else if (e.kind === "act") actEl.textContent = actNote(e.text);
    else if (e.sound) {
      if (e.sound.action === "play" && e.sound.name === "Mark") marks++;
      tone(e);
      ring(e);
    }
  };

  const ageRings = () => {
    for (let i = rings.length - 1; i >= 0; i--) {
      const { el, born } = rings[i];
      const age = (t - born) / RING_MS;
      if (age >= 1 || age < 0) {
        el.remove();
        rings.splice(i, 1);
      } else if (!reduced) {
        el.setAttribute("r", String(Math.round(10 + age * RING_R)));
        el.style.opacity = String(1 - age);
      }
    }
  };

  const clearRings = () => {
    rings.forEach((r) => r.el.remove());
    rings.length = 0;
  };

  // Pauses through the control bar's own handler, which relabels the button. At a walk's natural end the last line
  // is still being spoken, so it isn't cut.
  let ending = false;
  const stop = (atEnd = false) => {
    ending = atEnd;
    if (loop.playing()) pp.click();
    ending = false;
  };

  const loop = startLoop(
    (dt) => {
      if (!walk) return false;
      t = Math.min(walk.summary.milliseconds, t + dt * 1000);
      const due = dueBy(walk.transcript, next, t);
      walk.transcript.slice(next, due).forEach(happen);
      next = due;
      ageRings();
      draw();
      if (t >= walk.summary.milliseconds) {
        const end = walk.summary.reached ? "reached the target." : "never reached the target.";
        actEl.textContent = `Player: ${end}`;
        captionEl.textContent = `Walk over: the player ${end}`;
        stop(true);
        return false;
      }
      return true;
    },
    { autoplay: false },
  );

  const reset = () => {
    t = 0;
    next = 0;
    marks = 0;
    clearRings();
    if (canSpeak) speechSynthesis.cancel();
    captionEl.textContent = ""; // an empty live region announces nothing on a reset or a new walk
    actEl.textContent = "Player: waiting.";
    draw();
    loop.wake();
  };

  const off: (() => void)[] = [];
  const on = (el: Element, type: string, fn: (ev: Event) => void) => {
    el.addEventListener(type, fn);
    off.push(() => el.removeEventListener(type, fn));
  };

  // Play is the reader's gesture: the audio starts from it, and a walk at its end starts over. This runs before the
  // control bar's own handler (added after it), so playing() is still the state before the press.
  on(pp, "click", () => {
    if (loop.playing()) {
      if (canSpeak && !ending) speechSynthesis.cancel();
      return;
    }
    if (walk && t >= walk.summary.milliseconds) reset();
    if (!audio && pressed(toggles.tones) && typeof AudioContext !== "undefined") audio = new AudioContext();
    void audio?.resume();
    loop.wake();
  });
  off.push(wireControls(root, loop, reset));

  for (const b of Object.values(toggles)) {
    on(b, "click", () => {
      if (b.disabled) return;
      b.setAttribute("aria-pressed", String(!pressed(b)));
      if (b === toggles.screen) root.classList.toggle("wr-screen-off", pressed(b));
      if (b === toggles.speak && !pressed(b) && canSpeak) speechSynthesis.cancel();
      if (b === toggles.tones && pressed(b) && loop.playing() && !audio && typeof AudioContext !== "undefined") audio = new AudioContext();
    });
  }

  const choose = (b: HTMLButtonElement) => {
    stop();
    chosen = b;
    root.querySelectorAll<HTMLButtonElement>("[data-walk]").forEach((w) => w.setAttribute("aria-pressed", String(w === b)));
    root.querySelectorAll<SVGSVGElement>("svg[data-map]").forEach((s) => s.toggleAttribute("hidden", s.dataset.map !== b.dataset.walk));
    root.querySelectorAll<HTMLElement>("[data-summary]").forEach((s) => s.toggleAttribute("hidden", s.dataset.summary !== b.dataset.walk));
    walk = null;
    reset();
    void show(b);
  };
  root.querySelectorAll<HTMLButtonElement>("[data-walk]").forEach((b) => on(b, "click", () => choose(b)));

  off.push(whileOnScreen(root, loop));
  void show(chosen);

  return () => {
    loop.destroy();
    off.forEach((f) => f());
    clearRings();
    if (canSpeak) speechSynthesis.cancel();
    void audio?.close();
  };
}
