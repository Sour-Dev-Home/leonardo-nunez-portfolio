// Runs /brush: joins the controls and the pointer (Brush.astro) to the brush, which runs in a worker (brush.worker.ts).
import type { FromBrush, Point, ToBrush } from "./brush.worker";
import { AREA, companion, DEFAULTS, KINDS, MORE, SIZE, SWATCHES, TOOLS, USES, WETNESS, type Kind, type Settings } from "./settings";

const page = document.querySelector<HTMLElement>("[data-brush]")!;
const get = <T extends HTMLElement>(name: string) => page.querySelector<T>(`[data-${name}]`)!;
const stage = get("stage");
const view = get<HTMLCanvasElement>("view");
const message = get("message");
const undo = get<HTMLButtonElement>("undo");
const S: Settings = { ...DEFAULTS };
let worker: Worker | undefined;
/** The visitor chose the second colour, so a new first colour leaves it alone. */
let ownSecond = false;

function say(text: string): void {
  message.textContent = text;
  message.hidden = false;
}

const send = (message: ToBrush, transfer: Transferable[] = []) => worker?.postMessage(message, transfer);

const inputs = (name: string) => page.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`);

/** Shows the settings in the controls, and only the controls the tool uses. */
function sync(): void {
  for (const name of ["tool", "shape", "surface", "scratch", "ink"] as const) {
    for (const input of inputs(name)) input.checked = input.value === S[name];
  }
  for (const { key, text } of [SIZE, AREA, WETNESS, ...MORE]) {
    const input = page.querySelector<HTMLInputElement>(`input[name="${key}"]`)!;
    input.value = String(S[key]);
    const words = text(S[key], S);
    input.setAttribute("aria-valuetext", words);
    const output = input.closest("[data-for]")!.querySelector("output");
    if (output) output.textContent = words;
  }
  for (const key of ["follow", "fresh", "lift"] as const) inputs(key)[0].checked = S[key];
  for (const key of ["ink2", "paper"] as const) inputs(key)[0].value = S[key];
  const own = !SWATCHES.some(({ ink }) => ink === S.ink);
  const pick = get<HTMLInputElement>("pick");
  pick.value = S.ink;
  pick.parentElement!.classList.toggle("is-on", own);
  pick.parentElement!.style.setProperty("--own", own ? S.ink : "transparent");
  for (const el of page.querySelectorAll<HTMLElement>("[data-for]")) el.hidden = !USES[S.tool].includes(el.dataset.for!);
  get("hint").textContent = TOOLS.find(({ value }) => value === S.tool)!.hint;
}

function setInk(ink: string): void {
  S.ink = ink;
  if (!ownSecond) S.ink2 = SWATCHES.find((s) => s.ink === ink)?.ink2 ?? companion(ink);
}

const SLIDER_KEYS = new Set<string>([SIZE, AREA, WETNESS, ...MORE].map(({ key }) => key));

type Command = (ToBrush & { type: "settings" })["then"][number];

function change(input: HTMLInputElement): void {
  const { name, value } = input;
  /** What the brush has to do again once it has the new settings. */
  const then: Command[] = [];
  if (name === "kind") {
    Object.assign(S, KINDS[value as Kind]);
    then.push("rewet", "dip");
  } else if (name === "ink" || input.dataset.pick !== undefined) {
    setInk(value);
  } else if (name === "ink2" || name === "paper") {
    S[name] = value;
    if (name === "ink2") ownSecond = true;
  } else if (name === "follow" || name === "fresh" || name === "lift") {
    S[name] = input.checked;
  } else if (name === "tool" || name === "shape" || name === "surface" || name === "scratch") {
    Object.assign(S, { [name]: value });
    if (name === "shape") then.push("buildBrush");
    if (name === "surface") then.push("setSurface");
  } else if (SLIDER_KEYS.has(name)) {
    Object.assign(S, { [name]: Number(value) });
    if (name === "runny") then.push("rewet");
    if (name === "count") then.push("buildBrush");
    if (name === "load") then.push("dip");
  } else {
    return;
  }
  sync();
  send({ type: "settings", settings: S, then });
}

page.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement) change(event.target);
});

const waiting = new Map<number, (message: FromBrush) => void>();
let asked = 0;
/** The painting as a PNG. `clear`: only the paint, on a see-through background. */
const picture = (clear: boolean) =>
  new Promise<Blob>((done) => {
    waiting.set(++asked, (message) => message.type === "picture" && done(message.blob));
    send({ type: "picture", id: asked, clear });
  });
const resting = () =>
  new Promise<boolean>((done) => {
    waiting.set(++asked, (message) => message.type === "resting" && done(message.resting));
    send({ type: "resting", id: asked });
  });

async function save(): Promise<void> {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(await picture(inputs("clear-paper")[0].checked));
  link.download = "bristle-brush.png";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}

function buttons(): void {
  const command = (...then: Command[]) => send({ type: "settings", settings: S, then });
  undo.addEventListener("click", () => command("undo"));
  get("clear").addEventListener("click", () => command("clear"));
  get("dry").addEventListener("click", () => command("dryNow"));
  get("dip").addEventListener("click", () => command("dip"));
  get("save").addEventListener("click", () => void save());
  window.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.key.toLowerCase() !== "z") return;
    event.preventDefault();
    command("undo");
  });
  get("reset").addEventListener("click", () => {
    const { tool } = S;
    Object.assign(S, DEFAULTS, { tool });
    ownSecond = false;
    inputs("kind").forEach((input) => (input.checked = input.value === "thick"));
    sync();
    command("rewet", "buildBrush", "setSurface");
  });
}

function pointer(width: number, height: number): void {
  const ring = get("ring");
  const aim = get("aim");
  let active: number | null = null;
  let from = [0, 0];
  const point = (e: PointerEvent, box: DOMRect): Point => {
    const { tiltX = 0, tiltY = 0 } = e;
    const tilt = tiltX || tiltY ? { amount: Math.min(1, Math.hypot(tiltX, tiltY) / 60), dir: Math.atan2(tiltY, tiltX) } : null;
    const x = ((e.clientX - box.left) / box.width) * width;
    const y = ((e.clientY - box.top) / box.height) * height;
    return [x, y, e.pointerType === "pen" ? e.pressure : 0.5, e.timeStamp, tilt];
  };
  view.addEventListener("pointerdown", (e) => {
    if (active !== null || e.button !== 0) return;
    // A pointer that is already gone cannot be captured; its stroke still counts.
    try {
      view.setPointerCapture(e.pointerId);
    } catch {}
    active = e.pointerId;
    from = [e.clientX, e.clientY];
    stage.classList.add("is-used");
    send({ type: "down", point: point(e, view.getBoundingClientRect()), mouse: e.pointerType !== "pen" });
  });
  view.addEventListener("pointermove", (e) => {
    const box = view.getBoundingClientRect();
    const across = ((S.tool === "scrape" ? S.area : S.size) * box.width) / width;
    ring.hidden = false;
    ring.style.width = ring.style.height = `${across}px`;
    ring.style.transform = `translate(${e.clientX - box.left - across / 2}px,${e.clientY - box.top - across / 2}px)`;
    if (e.pointerId !== active) return;
    if (S.tool === "splat" || S.tool === "dab") {
      const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
      aim.hidden = false;
      aim.style.width = `${Math.hypot(dx, dy)}px`;
      aim.style.transform = `translate(${from[0] - box.left}px,${from[1] - box.top}px) rotate(${Math.atan2(dy, dx)}rad)`;
    }
    const all = e.getCoalescedEvents?.() ?? [];
    send({ type: "move", points: (all.length ? all : [e]).map((one) => point(one, box)) });
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== active) return;
    active = null;
    aim.hidden = true;
    send({ type: "up", time: e.timeStamp });
  };
  view.addEventListener("pointerup", end);
  view.addEventListener("pointercancel", end);
  view.addEventListener("pointerleave", () => (ring.hidden = true));
  view.addEventListener("contextmenu", (e) => e.preventDefault());
}

function reference(): void {
  const button = get<HTMLButtonElement>("ref");
  const file = get<HTMLInputElement>("ref-file");
  const picture = get<HTMLCanvasElement>("ref-picture");
  button.addEventListener("click", () => {
    if (picture.hidden) return file.click();
    picture.hidden = true;
    button.textContent = "Add a reference picture";
  });
  file.addEventListener("change", async () => {
    const chosen = file.files?.[0];
    if (!chosen) return;
    file.value = "";
    // Drawn, never put in the page as an address, so a file can only ever be a picture here.
    const image = await createImageBitmap(chosen).catch(() => null);
    if (!image) {
      button.textContent = "That picture could not be opened. Try another";
      return;
    }
    const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
    picture.width = Math.max(1, Math.round(image.width * scale));
    picture.height = Math.max(1, Math.round(image.height * scale));
    picture.getContext("2d")!.drawImage(image, 0, 0, picture.width, picture.height);
    image.close();
    picture.hidden = false;
    button.textContent = "Hide the reference picture";
  });
}

async function start(): Promise<void> {
  // Chrome may load this page before anyone opens it: leave the graphics chip alone until they do.
  if ((document as Document & { prerendering?: boolean }).prerendering) {
    await new Promise((done) => document.addEventListener("prerenderingchange", done, { once: true }));
  }
  // The painting takes the shape of the space it has, and keeps it if the window changes later.
  const tall = matchMedia("(max-width: 60rem)").matches;
  const [width, height] = tall ? [1300, 1200] : [2000, 1250];
  stage.style.setProperty("--shape", `${width / height}`);
  sync();
  reference();
  const wrong = "The brush needs WebGL2, and it did not start in this browser. Try a current version of Chrome, Edge, Firefox or Safari.";
  if (!("transferControlToOffscreen" in view)) return say(wrong);
  worker = new Worker(new URL("./brush.worker.ts", import.meta.url), { type: "module" });
  worker.onerror = () => say(wrong);
  worker.onmessage = ({ data }: MessageEvent<FromBrush>) => {
    if (data.type === "ready") {
      buttons();
      pointer(width, height);
      for (const button of page.querySelectorAll<HTMLButtonElement>("button[data-needs-brush]")) button.disabled = false;
      get("start").textContent = "Paint here";
      stage.classList.add("is-ready");
      // For the browser tests.
      Object.assign(window, { bristleBrush: { picture, resting } });
    } else if (data.type === "history") undo.disabled = !data.canUndo;
    else if (data.type === "failed") say(wrong);
    else if (data.type === "lost") say("The graphics chip stopped responding, and the painting is lost. Reload the page to start again.");
    else if ("id" in data) {
      waiting.get(data.id)?.(data);
      waiting.delete(data.id);
    }
  };
  const size = () => ({ w: Math.round(view.clientWidth * devicePixelRatio), h: Math.round(view.clientHeight * devicePixelRatio) });
  const screen = size();
  const canvas = view.transferControlToOffscreen();
  send({ type: "start", canvas, settings: S, width, height, undoSteps: tall ? 6 : 12, screen }, [canvas]);
  new ResizeObserver(() => send({ type: "resize", screen: size() })).observe(view);
}
void start();
