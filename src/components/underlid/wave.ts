// The waves the page draws. All of them are made up, from a few sines: none comes from a recording.

const path = (width: number, step: number, y: (x: number) => number, scale = 1) => {
  let d = "";
  for (let x = 0; x <= width; x += step) d += `${x ? "L" : "M"}${(x / scale).toFixed(1).replace(/\.0$/, "")} ${y(x).toFixed(1)}`;
  return d;
};

// The header's two traces, 12 seconds in a 1200 x 100 box.
const header = (f: (t: number) => number) => path(1200, 1.5, (x) => 50 + f((x / 1200) * 12));

/** Awake: a fast, steady rhythm. */
export const awakeTrace = () =>
  header((t) => 17 * (0.7 + 0.3 * Math.sin(t * 1.9)) * Math.sin(2 * Math.PI * 9.4 * t) + 4 * Math.sin(2 * Math.PI * 3.7 * t));
/** Asleep: tall, slow waves. */
export const asleepTrace = () => header((t) => 36 * Math.sin(2 * Math.PI * 0.95 * t + 0.8 * Math.sin(t * 1.3)) + 5 * Math.sin(2 * Math.PI * 6.1 * t));

/** The stretches of the exercise's page that hold the steady rhythm, in seconds. */
export const ALPHA: readonly (readonly [number, number])[] = [[0, 6], [8, 15], [17, 23], [25, 28]];
export const PAGE_SECONDS = 30;
export const ALPHA_SECONDS = ALPHA.reduce((sum, [from, to]) => sum + to - from, 0);

/** The exercise's page: 30 seconds in a 760 x 170 box. */
export const pageWave = () =>
  path(
    3040,
    1,
    (x) => {
      const t = (x / 3040) * PAGE_SECONDS;
      const k = ALPHA.some(([from, to]) => t >= from && t < to) ? 30 * (0.75 + 0.25 * Math.sin(t * 1.7)) : 7;
      return 85 + k * Math.sin(2 * Math.PI * 9.6 * t) + 6 * Math.sin(2 * Math.PI * 5.3 * t + 1) + 4 * Math.sin(2 * Math.PI * 17.1 * t) + 5 * Math.sin(t * 2.1);
    },
    4,
  );
