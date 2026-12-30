// The grain and the surfaces the paint lands on, as RGBA pixels. Plain arithmetic, no graphics chip: surfaces.worker.js runs it.
const mix = (a, b, t) => a + (b - a) * t;
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

// Paper grain. Red: depth, evened out so that every depth is equally common. Green: smooth noise for droplet edges.
export function grainPixels() {
  const N = 512, field = octaves => {
    const f = new Float32Array(N * N);
    for (const [cells, sx, amp] of octaves) {
      const cy = cells, cx = Math.max(1, Math.round(cells / sx)), g = Float32Array.from({ length: cx * cy }, Math.random);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = x / N * cx, Y = y / N * cy, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u*u*(3-2*u); v = v*v*(3-2*v);
        const i2 = (i + 1) % cx, j2 = (j + 1) % cy;
        f[y*N+x] += amp * mix(mix(g[j*cx+i], g[j*cx+i2], u), mix(g[j2*cx+i], g[j2*cx+i2], u), v);
      }
    }
    return f;
  };
  const even = f => { const order = Uint32Array.from(f, (_, i) => i).sort((a, b) => f[a] - f[b]), out = new Float32Array(f.length); order.forEach((p, k) => out[p] = k / f.length); return out; };
  const depth = even(field([[40, 1, .3], [128, 1, .8], [256, 1, 1]])), wob = even(field([[24, 1, 1], [60, 1, .4]])), px = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) { px[i*4] = depth[i] * 255; px[i*4+1] = wob[i] * 255; px[i*4+3] = 255; }
  return px;
}

/* ---------- the surface: paper fibres or canvas weave ---------- */
// Paint sticks to the high points first. After the heights are made, every bump and dip smaller than CLING pixels is
// levelled off. So at any wetness the paint forms joined patches with whole gaps, and never single-pixel crumbs.
const SN = 1024, CLING = 46;
function ranked(h) {                                         // spread heights evenly from 0 to 1, and return the order from low to high
  const n = h.length, B = 65536; let lo = Infinity, hi = -Infinity; for (const v of h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const start = new Uint32Array(B + 1), bin = new Uint16Array(n), order = new Uint32Array(n), k = (B - 1) / (hi - lo || 1);
  for (let i = 0; i < n; i++) start[(bin[i] = (h[i] - lo) * k | 0) + 1]++;
  for (let i = 0; i < B; i++) start[i + 1] += start[i];
  const at = start.slice(); for (let i = 0; i < n; i++) order[at[bin[i]]++] = i;
  for (let i = 0; i < n; i++) h[i] = (start[bin[i]] + start[bin[i] + 1]) / 2 / n;
  return order;
}
function level(h, down) {                                    // remove bumps (down) or dips smaller than CLING pixels
  const n = h.length, M = SN - 1, order = ranked(h), root = new Int32Array(n).fill(-1), size = new Int32Array(n);
  const find = i => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
  for (let k = 0; k < n; k++) {
    const p = order[down ? n - 1 - k : k], x = p & M, y = p >> 10; root[p] = p; size[p] = 1;
    for (let j = 0; j < 4; j++) {
      const q = j === 0 ? y << 10 | (x + 1 & M) : j === 1 ? y << 10 | (x - 1 & M) : j === 2 ? (y + 1 & M) << 10 | x : (y - 1 & M) << 10 | x;
      if (root[q] < 0) continue; const a = find(q); if (a === p) continue;
      if (size[a] < CLING) { root[a] = p; size[p] += size[a]; } else size[p] = CLING;
    }
  }
  const out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = h[find(i)]; h.set(out);
}
function lumps(cells, amp, h) {                              // smooth broad unevenness that tiles
  const g = Float32Array.from({ length: cells * cells }, Math.random);
  for (let y = 0; y < SN; y++) for (let x = 0; x < SN; x++) {
    const X = x / SN * cells, Y = y / SN * cells, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u*u*(3-2*u); v = v*v*(3-2*v); const i2 = (i+1) % cells, j2 = (j+1) % cells;
    h[y * SN + x] += amp * mix(mix(g[j*cells+i], g[j*cells+i2], u), mix(g[j2*cells+i], g[j2*cells+i2], u), v);
  }
}
export function surfacePixels(kind) {
  const h = new Float32Array(SN * SN), M = SN - 1;
  if (kind === "canvas") {
    const T = 96, step = SN / T, wide = [0, 1].map(() => Float32Array.from({ length: T }, () => .8 + .4 * Math.random())), lift = Float32Array.from({ length: T * T }, () => gauss() * .2);
    const sway = new Float32Array(SN * SN), sway2 = new Float32Array(SN * SN); for (const w of [sway, sway2]) { lumps(20, 7, w); lumps(90, 4, w); lumps(230, 2.5, w); }
    for (let y = 0; y < SN; y++) for (let x = 0; x < SN; x++) {
      const n = y * SN + x, X = (x + sway[n]) / step, Y = (y + sway2[n]) / step, i = Math.floor(X), j = Math.floor(Y), u = X - i - .5, v = Y - j - .5, I = i % T, J = j % T;
      const across = (i + j) % 2 === 0, a = across ? v : u, b = across ? u : v, w = wide[across ? 0 : 1][across ? J : I];   // each crossing shows one thread on top
      h[n] = Math.sqrt(Math.max(0, 1 - (a / (.56 * w)) ** 2)) * .7 + Math.cos(b * 3.1416) * .32 + lift[J * T + I] + .07 * Math.sin((a * 4 + b * 1.8) * 6.2832);
    }
    lumps(14, .4, h); lumps(48, .35, h); lumps(210, .4, h);
  } else {
    for (let f = 0; f < 7000; f++) {                         // thousands of curved fibres lying over each other
      let x = Math.random() * SN, y = Math.random() * SN, a = Math.random() * 6.2832, bend = gauss() * .03; const len = 18 + Math.random() * 60, top = .15 + Math.random() * .5, r = 1.2 + Math.random() * 1.9, R = Math.ceil(r);
      for (let i = 0; i < len; i++) {
        x += Math.cos(a); y += Math.sin(a); a += bend + gauss() * .07; const X = Math.round(x), Y = Math.round(y), end = Math.min(1, i / 8, (len - i) / 8);
        for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
          const d = Math.hypot(X + u - x, Y + v - y) / (r + .4); if (d >= 1) continue; const n = (Y + v & M) << 10 | (X + u & M), z = top * end * (1 - d * d); if (z > h[n]) h[n] = z;
        }
      }
    }
    lumps(20, .4, h); lumps(56, .5, h); lumps(130, .55, h); lumps(260, .3, h);
  }
  for (let i = 0; i < h.length; i++) h[i] = -h[i];           // high points become low numbers: painted first
  level(h, true); level(h, false);
  const soft = new Float32Array(h.length);
  for (let y = 0; y < SN; y++) for (let x = 0; x < SN; x++) { let t = 0; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) t += h[(y + v & M) << 10 | (x + u & M)] * (2 - Math.abs(u)) * (2 - Math.abs(v)); soft[y * SN + x] = t / 16; }
  ranked(soft);
  const px = new Uint8Array(h.length * 4); for (let i = 0; i < soft.length; i++) px[i * 4] = soft[i] * 255;
  return px;
}
