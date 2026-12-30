// The brush: hundreds of bristles, wet paint and light, drawn with WebGL2. Moved here from a stand-alone page, so it keeps that
// page's compact style; engine.d.ts describes what the site's own code may use. settings.ts explains the settings in S.
// No library. Everything stays in the visitor's browser. It runs in a worker (brush.worker.ts) on an off-screen canvas, so neither
// starting it nor painting ever holds up the page.
import { grainPixels, surfacePixels } from "./surfaces.js";

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());

export async function createBrush({ view, settings: S, width: W, height: H, undoSteps, onHistory, onLost }) {
/* ---------- WebGL ---------- */
const gl = view.getContext("webgl2", { alpha:false, antialias:false });
if (!gl) throw new Error("no WebGL2");
view.addEventListener("webglcontextlost", e => { e.preventDefault(); onLost(); });
const together = gl.getExtension("KHR_parallel_shader_compile"), programs = [];
function program(vs, fs) {
  const p = gl.createProgram(), shaders = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => {
    const s = gl.createShader(t); gl.shaderSource(s, "#version 300 es\n" + src); gl.compileShader(s); gl.attachShader(p, s); return s;
  });
  gl.linkProgram(p); programs.push({ p, shaders });
  return { p, u: name => gl.getUniformLocation(p, name) };
}
async function compiled() {
  while (together && !gl.isContextLost() && programs.some(({ p }) => !gl.getProgramParameter(p, together.COMPLETION_STATUS_KHR))) await new Promise(done => setTimeout(done, 16));
  for (const { p, shaders } of programs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map(s => gl.getShaderInfoLog(s)).join(" ") + gl.getProgramInfoLog(p));
}
// One mark = a short tapered line. Bristles and droplets both use it.
const FLOATS = 16, MAX = 16384;
// PIGMENTS. A colour is spread over ten bands of light (basis curves after Smits, 1999), and paint mixes by how strongly it
// absorbs and scatters each band (Kubelka-Munk). That is why blue and yellow give green. Whatever the ten bands miss is carried along.
const PIGMENT = `
const float SC[10] = float[](.971,.9426,1.,1.,1.,1.,.1564,0.,0.,0.), SM[10] = float[](1.,1.,.9685,.2229,0.,.0458,.8369,1.,1.,.9959), SY[10] = float[](0.,0.,.1088,.6651,1.,1.,.9996,.9586,.9685,.984);
const float SR[10] = float[](.1012,.0515,0.,0.,0.,0.,.8325,1.,1.,1.), SG[10] = float[](0.,0.,.0273,.7937,1.,.9418,.1719,0.,0.,.0025), SB[10] = float[](1.,1.,.8916,.3323,0.,0.,.0003,.0369,.0483,.0496);
const vec3 SEE[10] = vec3[](vec3(.0033,-.0034,.0282),vec3(.0488,-.0576,.4684),vec3(-.0176,-.0088,.5282),vec3(-.1593,.206,.1016),vec3(-.1837,.4769,-.0415),vec3(.2205,.3672,-.0531),vec3(.6152,.0642,-.0249),vec3(.395,-.039,-.0055),vec3(.0739,-.0063,-.0012),vec3(.0039,.0007,-.0002));
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toScreen(vec3 c) { c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void parts(vec3 c, out float w, out vec3 two, out vec3 one) {   // white, then cyan magenta yellow, then red green blue
  w = min(c.r, min(c.g, c.b)); two = one = vec3(0);
  if (c.r <= c.g && c.r <= c.b) { two.x = min(c.g, c.b) - c.r; one = vec3(0, max(c.g - c.b, 0.), max(c.b - c.g, 0.)); }
  else if (c.g <= c.r && c.g <= c.b) { two.y = min(c.r, c.b) - c.g; one = vec3(max(c.r - c.b, 0.), 0, max(c.b - c.r, 0.)); }
  else { two.z = min(c.r, c.g) - c.b; one = vec3(max(c.r - c.g, 0.), max(c.g - c.r, 0.), 0); }
}
vec3 pigment(vec3 a, vec3 b, float t) {
  a = toLight(a); b = toLight(b); float wa, wb; vec3 a2, a1, b2, b1, seenA = vec3(0), seenB = vec3(0), seen = vec3(0); parts(a, wa, a2, a1); parts(b, wb, b2, b1);
  for (int i = 0; i < 10; i++) {
    vec3 two = vec3(SC[i], SM[i], SY[i]), one = vec3(SR[i], SG[i], SB[i]);
    float ra = wa + dot(a2, two) + dot(a1, one), rb = wb + dot(b2, two) + dot(b1, one), fa = .06 + .94 * clamp(ra, 0., 1.), fb = .06 + .94 * clamp(rb, 0., 1.);
    float k = mix((1. - fa) * (1. - fa) / (2. * fa), (1. - fb) * (1. - fb) / (2. * fb), t);
    seen += SEE[i] * (1. + k - sqrt(k * k + 2. * k) - .06) / .94; seenA += SEE[i] * ra; seenB += SEE[i] * rb;
  }
  return toScreen(seen + mix(a - seenA, b - seenB, t));
}`;
// WET PAINT. Next to its height, every spot stores when it was last painted. It stays wet for a while after that, then dries.
const WET = PIGMENT + `
uniform highp sampler2D uUnder, uUnderH; uniform float uNow, uDry, uDryAt, uRelief;
float wetAt(ivec2 p, out vec3 colour, out float high) {
  p = clamp(p, ivec2(0), ivec2(${W - 1}, ${H - 1})); colour = vec3(0); high = 0.; if (uDry <= 0.) return 0.;
  vec4 c = texelFetch(uUnder, p, 0); if (c.a < .02) return 0.; vec2 h = texelFetch(uUnderH, p, 0).rg; float when = h.g / c.a; if (when <= uDryAt) return 0.;
  colour = min(c.rgb / c.a, 1.); high = h.r * 8.; return c.a * (1. - smoothstep(.3, 1., (uNow - when) / uDry));
}
`, WETTER = WET + `
vec3 intoWet(vec3 colour, float high, float strength) {      // paint laid on wet paint takes on some of its colour
  vec3 below; float h, w = wetAt(ivec2(gl_FragCoord.xy), below, h); if (w < .01) return colour;
  float amount = w * (h + .3) * strength; return pigment(colour, below, amount / (amount + high + .4));
}`;
let marks, screen, splatter, dabber, fader, lighter, prober, flower;
{
  marks = program(`precision highp float; precision highp int;
` + WET + `
layout(location=0) in vec4 aLine; layout(location=1) in vec4 aShape; layout(location=2) in vec4 aColor; layout(location=3) in vec4 aMix;
out vec2 vPos; flat out vec4 vLine; flat out vec4 vShape; flat out vec3 vColor; flat out float vWet; flat out float vCap;
void main() {
  vec2 a = aLine.xy, b = aLine.zw, d = b - a; float len = length(d);
  vec2 t = len > 1e-3 ? d / len : vec2(1, 0), n = vec2(-t.y, t.x);
  float pad = max(aShape.x, aShape.y) * (aColor.w > 2.5 ? 1. : aColor.w > 1.5 ? 1.5 : aColor.w > .5 ? (uDry > 0. ? 2.6 : 1.5) : 1.) + (aColor.w > .5 && aColor.w < 1.5 && uDry > 0. ? 4. : 1.5);
  vCap = aColor.w < .5 ? aColor.w : 0.; vWet = 0.; if (aColor.w > .5 && aColor.w < 1.5) { vec3 c; float h; vWet = wetAt(ivec2((a.x + b.x) * .5, float(${H}) - (a.y + b.y) * .5), c, h) * (.4 + .6 * min(h / 4., 1.)); }
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vPos = mix(a - t * pad, b + t * pad, q.x) + n * pad * (q.y * 2. - 1.);
  vLine = aLine; vShape = aShape; vColor = aMix.w > .002 ? pigment(aColor.rgb, aMix.rgb, aMix.w) : aColor.rgb;
  vShape.w = aColor.w > 2.5 ? -1000. : aColor.w > 1.5 ? -200. - aShape.w : aColor.w > .5 ? -1. - aShape.w : aShape.w;
  gl_Position = vec4(vPos / vec2(${W}, ${H}) * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`, `
precision highp float; precision highp int; flat in float vWet; flat in float vCap; in vec2 vPos; flat in vec4 vLine; flat in vec4 vShape; flat in vec3 vColor; layout(location=0) out vec4 o; layout(location=1) out vec4 oH;
uniform sampler2D uGrain, uSurface; uniform float uRough, uSoft, uSheer, uRunny;` + WETTER + `
void main() {
  float blur = .75, high = 0., body = 1.;
  vec2 pa = vPos - vLine.xy, ba = vLine.zw - vLine.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0., 1.), r = mix(vShape.x, vShape.y, h), d = length(pa - ba * h) - r, cover = 1.; vec3 colour = vColor;
  if (vShape.w < -900.) {                                    // smearing: a bristle carries off some of the wet paint below. Thick paint gets lower, thin paint wears through
    vec3 c; float t, w = wetAt(ivec2(gl_FragCoord.xy), c, t), along = dot(pa, ba); if (w < .01 || along < 0. || along >= dot(ba, ba)) discard;
    float take = w * vShape.z * smoothstep(.75, -.75, d), deep = texture(uSurface, vPos / 1024.).r;
    o = vec4(take * (1. - .85 * smoothstep(.4, 3.5, t)) * mix(1., 1.25 - .9 * deep, uRough)); oH = vec4(take, o.r, 0, 0); return;
  }
  if (vShape.w < -150.) {                                    // scratch: a leaf shape with a crumbling edge and leftover specks inside
    vec2 q = vPos / 512. + vShape.w * vec2(.137, .291);
    r = vShape.x * pow(max(4. * h * (1. - h), 0.), .6); d = length(pa - ba * h) - r;
    float crumb = textureLod(uGrain, q * 2.3, 0.).g - .5, dust = textureLod(uGrain, q * 1.3, 0.).r - .5;
    d += crumb * (r * .95 + .9) + dust * (r * .7 + 1.1);
    cover = 1. - vShape.z * smoothstep(-.12, .2, textureLod(uGrain, q * .9, 0.).r - .62 + .3 * crumb);
    blur += 2.2 * uSoft; cover *= 1. - .75 * uSoft * smoothstep(.3, .8, textureLod(uGrain, q * .55, 0.).g);   // faint marks are softer and uneven
  } else if (vShape.w < 0.) {
    r *= 1. + .5 * vWet; d = length(pa - ba * h) - r;        // a drop landing in a puddle spreads out                                       // droplet: uneven outline
    vec2 q = vPos / 512. * clamp(6. / vShape.x, .1, 1.4) + vec2(vShape.w * .37, vShape.w * .71);
    d += (textureLod(uGrain, q, 0.).g - .5) * r * .42;
    float up = clamp(-d / max(r, 1.), 0., 1.); high = min(r * .45, 5.) * (1. - .6 * uRunny) * sqrt(1. - (1. - up) * (1. - up));
    if (uDry > 0.) {                                         // look around: wet paint nearby pulls the drop towards it, and the two join
      vec3 sum = vec3(0), c; float near = 0., tall = 0., t, w, ring = clamp(r * .7, 2., 16.); ivec2 at = ivec2(gl_FragCoord.xy); float here = wetAt(at, c, t); sum = c * here * 2.; near = here * 2.; tall = t * here * 2.;
      for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .4; w = wetAt(at + ivec2(round(vec2(cos(a), sin(a)) * ring * (i % 2 == 0 ? 1. : .55))), c, t); sum += c * w; near += w; tall += t * w; }
      if (near > .02) {
        float share = near / 10.; tall /= near; d -= share * (r * .55 + 1.5); blur += here * min(r * .4, 6.);
        float below = share * (tall + .4), mine = max(high, min(r * .2, 1.5)); colour = pigment(vColor, sum / near, below / (below + mine));
        high = min(mix(high, tall + mine * .55, share), 7.);
      }
    }
  } else {                                                   // bristle: paint only reaches as deep into the paper as it is wet
    float depth = mix(.12, texture(uSurface, vPos / 1024.).r, uRough), edge = clamp(fwidth(depth) * .8, .012, .12);
    float along = dot(pa, ba); if ((along < 0. && vCap < .1) || (along >= dot(ba, ba) && vCap < .3)) discard;   // pieces meet without overlapping
    cover = smoothstep(-edge, edge, vShape.z - depth);
    // Thin paint lets what is below show through. Several bristles pass over each spot, so each one alone is faint.
    float film = clamp((vShape.z - depth) * .7 + (vShape.z - .6) * 1.1, 0., 1.), across = clamp(length(pa - ba * h) / max(r, .5), 0., 1.);
    body = pow(mix(.035, 1., film * film), uSheer); high = vShape.w * (1. - .45 * (1. - uRunny) * across * across) * mix(.35 + .65 * film, 1., uRunny * .7); if (cover > .003) colour = intoWet(vColor, high, .55);
  }
  float a = smoothstep(blur, -blur, d) * cover * body;
  o = vec4(colour * a, a); oH = vec4(high / 8. * a, uNow * a, uRelief * a, a);
}`);
  const stampVS = `
out vec2 vP; uniform vec4 uBox;
void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vP = q * uBox.zw; gl_Position = vec4((uBox.xy + vP) / vec2(${W}, ${H}) * vec2(2, -2) + vec2(-1, 1), 0, 1); }`;
  const noiseFS = `
precision highp float; in vec2 vP; layout(location=0) out vec4 o; layout(location=1) out vec4 oH; uniform vec3 uColor; uniform float uR, uSeed;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .53 + noise(p * 2.03 + 17.) * .27 + noise(p * 4.1 + 31.) * .13 + noise(p * 8.3 + 47.) * .07; }` + WETTER;
  // SPLAT: circles and tapered fingers that melt together like wet paint, with holes cut out.
  splatter = program(stampVS, noiseFS + `
uniform highp sampler2D uShapes; uniform int uCount; uniform float uRunny;
void main() {
  vec2 q = vP / uR + uSeed, p = vP + (vec2(fbm(q * 2.1), fbm(q * 2.1 + 9.)) - .5) * uR * .30 + (vec2(noise(q * 11.), noise(q * 11. + 5.)) - .5) * uR * .035 + (vec2(fbm(vP / 26. + uSeed), fbm(vP / 26. + uSeed + 60.)) - .5) * min(uR * .08, 16.);
  vec2 ph = vP + (vec2(fbm(q * 5.), fbm(q * 5. + 23.)) - .5) * uR * .42;
  float d = 1e5, hole = 1e5;
  for (int i = 0; i < uCount; i++) {
    vec4 l = texelFetch(uShapes, ivec2(i, 0), 0), s = texelFetch(uShapes, ivec2(i, 1), 0);
    vec2 pa = (s.w > .5 ? ph : p) - l.xy, ba = l.zw - l.xy; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0., 1.), e = length(pa - ba * h) - mix(s.x, s.y, h);
    if (s.w > .5) hole = min(hole, e); else { float k = max(s.z - abs(d - e), 0.) / s.z; d = min(d, e) - k * k * s.z * .25; }
  }
  d = max(d, -hole); float a = smoothstep(.8, -.8, d);
  float up = clamp(-d / (min(uR * .05, 9.) + 1.5), 0., 1.), high = min(uR * .018 + .6, 4.) * (1. - .65 * uRunny) * sqrt(1. - (1. - up) * (1. - up)) * (.55 + .9 * fbm(q * 2.6 + 70.)); oH = vec4(high / 8. * a, uNow * a, uRelief * a, a);
  o = vec4(a > .003 ? intoWet(uColor, high, 2.6 * pow(smoothstep(.25, .75, fbm(q * 3.2 + (vec2(fbm(q * 4.), fbm(q * 4. + 19.)) - .5) * 2.4 + 90.)), 2.)) * a : vec3(0), a);
}`);
  // DAB: when a wet brush is pulled off, air runs in from the edge and leaves branching ridges.
  dabber = program(stampVS, noiseFS + `
uniform sampler2D uGrain; uniform vec2 uHalf, uPull; uniform vec4 uTurn; uniform float uAmount, uRough, uSoft, uRunny;
void main() {
  vec2 q = vP / uR, f = vec2(dot(vP, uTurn.xy), dot(vP, uTurn.zw)) / uHalf;
  float body = mix(length(f), max(abs(f.x), abs(f.y)), uHalf.x > uHalf.y * 1.2 ? .75 : 0.);
  float stretch = length(uPull); vec2 u = stretch > .01 ? uPull / stretch : vec2(1, 0);
  vec2 g = vec2(dot(q, u) / (1. + 3.5 * min(stretch, 1.2)), dot(q, vec2(-u.y, u.x)) * (1. + .5 * min(stretch, 1.2)));
  vec2 w = g * 3.4 + uSeed; w += (vec2(fbm(w * .9), fbm(w * .9 + 13.)) - .5) * 1.7;
  float veins = 1. - abs(2. * fbm(w * 1.7) - 1.), fine = 1. - abs(2. * noise(w * 6.3) - 1.), patches = fbm(w * .8 + 40.);
  float edge = body + (fbm(q * 4.5 + uSeed) - .5) * .7;
  float have = uAmount * .75 + (patches - .5) * 1.9 + (veins - .72) * 1.7 + (fine - .5) * .22 - smoothstep(.2, 1.05, edge) * .8 - .14 - (texture(uGrain, gl_FragCoord.xy / 512.).r - .5) * .35 * uRough;
  float b = .02 + .2 * uSoft, a = smoothstep(-b, b, have) * smoothstep(1.02, .98 - .2 * uSoft, edge) * (1. - .5 * uSoft * smoothstep(.35, .7, fbm(w * 1.3 + 80.)));
  float high = min(uR * .014 + .4, 3.) * smoothstep(0., .7, have) * mix(.4 + .9 * veins * veins + .12 * fine, .4 + .15 * veins, uRunny); oH = vec4(high / 8. * a, uNow * a, uRelief * a, a);
  o = vec4(a > .003 ? intoWet(uColor, high, 2.4 * pow(smoothstep(.25, .75, fbm(w * 1.4 + 90.)), 2.)) * a : vec3(0), a);
}`);
  fader = program(`
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., 0, 1); }`, `
precision highp float; layout(location=0) out vec4 o; layout(location=1) out vec4 oH; uniform sampler2D uBefore, uAfter, uBeforeH, uAfterH; uniform float uFade;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = mix(texelFetch(uBefore, p, 0), texelFetch(uAfter, p, 0), uFade); oH = mix(texelFetch(uBeforeH, p, 0), texelFetch(uAfterH, p, 0), uFade); }`);
  // LIGHT from the top left. The slope of the paint decides how bright each spot is. Thin paint also follows the bumps of the surface.
  lighter = program(`
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., 0, 1); }`, `
precision highp float; out vec4 o; uniform highp sampler2D uDoc, uHigh, uSurface; uniform float uRough;
float top(ivec2 p) {
  p = clamp(p, ivec2(0), ivec2(${W - 1}, ${H - 1})); float h = texelFetch(uHigh, p, 0).r * 8.;
  return h + (1. - texelFetch(uSurface, ivec2(p.x, ${H - 1} - p.y) & 1023, 0).r) * uRough * .8 * exp(-h * .8);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(uDoc, p, 0); if (c.a < .004) { o = c; return; }
  float thick = texelFetch(uHigh, p, 0).b / c.a;             // how strongly this paint stands out, as it was when it was painted
  float a = top(p + ivec2(-1, 1)), b = top(p + ivec2(0, 1)), d = top(p + ivec2(1, 1)), e = top(p + ivec2(-1, 0)), f = top(p + ivec2(1, 0)), g = top(p + ivec2(-1, -1)), i = top(p + ivec2(0, -1)), j = top(p + ivec2(1, -1));
  vec2 slope = vec2(d + 2. * f + j - a - 2. * e - g, a + 2. * b + d - g - 2. * i - j) / 8.;
  vec3 n = normalize(vec3(-slope * thick * .8, 1.)), l = normalize(vec3(-.55, .65, .8)), half_ = normalize(l + vec3(0, 0, 1));
  float shade = dot(n, l) / l.z, flat_ = pow(half_.z, 48.), shine = max(pow(max(dot(n, half_), 0.), 48.) - flat_, 0.);
  shade = shade > 1. ? 1. + (shade - 1.) * .6 : max(1. - (1. - shade) * .85, .3);
  o = vec4(min(c.rgb * shade + shine * .22 * thick * c.a, c.a), c.a);
}`);
  // FLOW. Wet paint moves from high spots to lower ones next to them, and downhill, and takes its colour along.
  // What leaves one spot is exactly what arrives next door. A thin film always stays behind, and dry paper holds the edge back a little.
  flower = program(`
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., 0, 1); }`, `
precision highp float; precision highp int; layout(location=0) out vec4 o; layout(location=1) out vec4 oH;
uniform highp sampler2D uDoc, uHigh; uniform sampler2D uSurface; uniform float uNow, uDry, uFrom, uFlow, uDrip, uRunny;` + PIGMENT + `
struct Spot { vec3 colour; float a, m, wet, when, relief, deep; vec2 at; };
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
Spot spot(ivec2 p) {
  Spot s; if (p.x < 0 || p.y < 0 || p.x >= ${W} || p.y >= ${H}) { s.a = -1.; return s; }
  vec4 c = texelFetch(uDoc, p, 0); vec3 h = texelFetch(uHigh, p, 0).rgb; s.a = c.a; s.m = h.r * 8.; s.deep = textureLod(uSurface, (vec2(p.x, ${H - 1} - p.y) + .5) / 1024., 3.).r; s.at = vec2(p);
  s.colour = c.a > .003 ? min(c.rgb / c.a, 1.) : vec3(0); s.when = c.a > .003 ? h.g / c.a : 0.; s.relief = c.a > .003 ? h.b / c.a : 0.;
  s.wet = c.a > .02 && s.when > uFrom ? 1. - smoothstep(.3, 1., (uNow - s.when) / uDry) : 0.; return s;
}
float tension(vec2 at) {                                     // surface tension: a notch fills easily, a spike hardly grows
  float n = 0.; ivec2 p = ivec2(at);
  for (int i = 0; i < 12; i++) { float t = float(i) * .5236; n += texelFetch(uDoc, clamp(p + ivec2(round(vec2(cos(t), sin(t)) * (i % 2 == 0 ? 2. : 4.))), ivec2(0), ivec2(${W - 1}, ${H - 1})), 0).a; }
  return clamp(2.7 - n / 12. * 4.2, .15, 2.6);
}
float over(Spot a, Spot b, float fall) {                     // how much paint goes from a to b
  if (a.a < 0. || b.a < 0. || a.wet <= 0.) return 0.;
  float film = mix(1.6, .1, uRunny); if (a.m <= film) return 0.; float dry = 1. - smoothstep(.1, .6, b.a); if (dry > 0.) dry *= tension(b.at);
  float hold = film + dry * ((.15 + .5 * b.deep) * (1.3 - uRunny) + .15), spare = max(a.m - hold, 0.);
  float level = uFlow * .16 * max(a.m - b.m - .03, 0.), run = 0., most = .15;
  if (fall > 0. && uDrip > 0.) {                             // downhill: paint runs fastest in narrow wandering channels, and those become the drips
    float x = a.at.x + 14. * noise(vec2(a.at.x / 90., a.at.y / 70.)), way = smoothstep(.5, .85, noise(vec2(x / 16., 3.)) * .75 + noise(vec2(x / 61., 9.)) * .4);
    float loose = max(a.m - film * 1.2 - dry * mix(1.6, .1, way), 0.); run = uDrip * mix(.012, .4, way) * loose * min(loose + .3, 1.5); spare = max(spare, loose); most = .45;
  }
  return spare > 0. ? min(a.wet * uRunny * uRunny * (level * step(hold, a.m) + run), spare * most) : 0.;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); Spot me = spot(p); vec3 sum = vec3(0); float gone = 0., got = 0., mixed = 0., when = me.when, relief = me.relief;
  for (int i = 0; i < 4; i++) {
    ivec2 d = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1); Spot q = spot(p + d);
    gone += over(me, q, i == 3 ? 1. : 0.); float f = over(q, me, i == 2 ? 1. : 0.); got += f;
    if (f > 0.) { f *= i == 2 ? .4 : .12; mixed += f; sum += f * (q.colour - me.colour); when = max(when, q.when); if (me.a <= .02) relief = max(relief, q.relief); }   // colour travels more slowly than the paint itself
  }
  float keep = me.m - gone, m = keep + got; vec3 colour = me.colour; float a = me.a;
  if (got > 1e-4) {
    vec3 shift = sum / mixed; float t = mixed / (mixed + max(keep, 1e-4));
    if (a <= .02) colour += shift; else if (dot(abs(shift), vec3(1)) > .006) { vec3 next = me.colour + shift; colour += pigment(me.colour, next, t) - pigment(me.colour, next, 0.); }   // plain paint keeps its exact colour
    colour = clamp(colour, 0., 1.);
    a = max(a, clamp(m / .4, 0., 1.));
  }
  o = vec4(colour * a, a); oH = vec4(m / 8., when * a, relief * a, a);
}`);
  // What the bristles feel: a half-size map of the wet paint, colour and amount, read back once when a stroke starts.
  prober = program(`
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1., 0, 1); }`, `
precision highp float; precision highp int; out vec4 o;` + WET + `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec3 sum = vec3(0), c; float total = 0., thick = 0., h;
  for (int i = 0; i < 4; i++) { float w = wetAt(p + ivec2(i & 1, i >> 1), c, h); sum += c * w; total += w; thick += w * (h + .25); }
  o = total < .05 ? vec4(0) : vec4(sum / total, min(thick / 32., 1.));
}`);
  screen = program(`
out vec2 vPix; uniform vec4 uRect; uniform vec2 uView;
void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vPix = q; vec2 p = uRect.xy + q * uRect.zw; gl_Position = vec4(p / uView * vec2(2, -2) + vec2(-1, 1), 0, 1); }`, `
precision highp float; in vec2 vPix; out vec4 o; uniform sampler2D uDoc, uSurface; uniform vec3 uPaper; uniform float uRough;
void main() {
  vec2 uv = vec2(vPix.x, 1. - vPix.y), e = fwidth(uv) * .25;
  vec4 c = (texture(uDoc, uv + e) + texture(uDoc, uv - e) + texture(uDoc, uv + vec2(e.x, -e.y)) + texture(uDoc, uv + vec2(-e.x, e.y))) * .25;
  vec3 paper = uPaper * (1. - .05 * uRough * texture(uSurface, vPix * vec2(${W}, ${H}) / 1024.).r);
  vec2 at = vPix * vec2(${W}, ${H}); paper *= 1. + uRough * .055 * (texture(uSurface, (at + 1.5) / 1024.).r - texture(uSurface, (at - 1.5) / 1024.).r);
  o = vec4(paper * (1. - c.a) + c.rgb, 1);
}`);
}
// The browser prepares the programs on the side, which takes a second or more the first time. Meanwhile, make the paper.
await new Promise(done => setTimeout(done, 0));
const grain = grainPixels(), firstKind = S.surface, firstSurface = surfacePixels(firstKind);
await compiled();

const data = new Float32Array(MAX * FLOATS), liftData = new Float32Array(MAX * FLOATS); let used = 0, lifts = 0, erasing = false;
function setErase(on) { if (on !== erasing) { flush(); erasing = on; } }
const blend = erase => { gl.enable(gl.BLEND); gl.blendFunc(erase ? gl.ZERO : gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
const SHAPES = 220, shapeData = new Float32Array(SHAPES * 8), shapeTex = gl.createTexture();
gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shapeTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, SHAPES, 2);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
const markVao = gl.createVertexArray(), emptyVao = gl.createVertexArray(), buffer = gl.createBuffer();
gl.bindVertexArray(markVao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS * 4, i * 16); gl.vertexAttribDivisor(i, 1); }

// Each layer holds colour, and next to it the height of the paint in eighths, when it was painted, and how strongly it stands out.
const fine = gl.getExtension("EXT_color_buffer_float");
function layer(withHeight = true, deep = false) {
  const tex = gl.createTexture(), fbo = gl.createFramebuffer(), high = withHeight ? gl.createTexture() : null;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, deep ? gl.RGBA16F : gl.RGBA8, W, H);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, deep ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, deep ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (high) {
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, high); gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RGBA16F : gl.RGBA8, W, H);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, high, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fbo, high };
}
const doc = layer(), work = layer(), lit = layer(false), history = [], spare = [], UNDO = undoSteps;
// See-through strokes are drawn at full strength on a work layer, then mixed with the painting as it was before the stroke.
// That way overlapping scratches in one stroke never add up to more than the chosen opacity.
let faint = null;
const soft = () => faint ? 1 - faint.fade : 0;
function mixFaint() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, doc.fbo); gl.viewport(0, 0, W, H); gl.useProgram(fader.p); gl.bindVertexArray(emptyVao);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, faint.before.tex); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, work.tex);
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, faint.before.high); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, work.high);
  gl.uniform1i(fader.u("uBeforeH"), 6); gl.uniform1i(fader.u("uAfterH"), 7); gl.uniform1i(fader.u("uBefore"), 3); gl.uniform1i(fader.u("uAfter"), 4); gl.uniform1f(fader.u("uFade"), faint.fade);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function copy(from, to) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
  const A = gl.COLOR_ATTACHMENT0, B = gl.COLOR_ATTACHMENT1, blit = () => gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.drawBuffers([A, gl.NONE]); blit(); gl.readBuffer(B); gl.drawBuffers([gl.NONE, B]); blit(); gl.readBuffer(A); gl.drawBuffers([A, B]);
}
function remember() {
  flush(); const s = history.length >= UNDO ? history.shift() : spare.pop() || layer();
  copy(doc, s); history.push(s); onHistory(true);
}
function undo() { if (!history.length || stroke) return; falling.length = 0; used = lifts = 0; stopFlow(); const s = history.pop(); copy(s, doc); spare.push(s); onHistory(history.length > 0); wake(); }

/* ---------- paper grain and surfaces: worked out in surfaces.js ---------- */
function setGrain(px) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
}
const surfaces = {};
function makeSurface(kind) {
  const px = kind === firstKind ? firstSurface : surfacePixels(kind);
  const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return tex;
}
function setSurface() { flush(); const tex = surfaces[S.surface] ??= makeSurface(S.surface); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, tex); wake(); }

function liftMark(x0, y0, x1, y1, r, strength) { if (lifts === MAX) flush(); liftData.set([x0, y0, x1, y1, r, r, strength, 0, 0, 0, 0, 3, 0, 0, 0, 0], lifts++ * FLOATS); wake(); }
function mark(x0, y0, x1, y1, r0, r1, wet, seed, c, drop, dirt = null, share = 0) {
  if (used === MAX) flush();
  data.set([x0, y0, x1, y1, r0, r1, wet, seed, c[0], c[1], c[2], drop, dirt ? dirt[0] : 0, dirt ? dirt[1] : 0, dirt ? dirt[2] : 0, share], used++ * FLOATS); wake();
}
const clock = () => performance.now() / 1000 + 1; let dryAt = 0;
// What new paint mixes with: the painting as it was before this stroke, or for drops the painting right now.
function wetness(u, below = history[history.length - 1]) {
  gl.uniform1i(u("uUnder"), 3); gl.uniform1i(u("uUnderH"), 6); gl.uniform1f(u("uNow"), clock()); gl.uniform1f(u("uDry"), below && fine ? S.dry : 0); gl.uniform1f(u("uDryAt"), dryAt); gl.uniform1f(u("uRelief"), S.thick * 2);
  if (below) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, below.tex); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, below.high); }
}
function flush(below) {
  if (!used && !lifts) return; lastPaint = clock();
  gl.bindFramebuffer(gl.FRAMEBUFFER, (faint ? work : doc).fbo); gl.viewport(0, 0, W, H);
  gl.useProgram(marks.p); gl.uniform1i(marks.u("uGrain"), 0); gl.uniform1i(marks.u("uSurface"), 5); gl.uniform1f(marks.u("uRough"), S.rough * (1 - .45 * S.runny)); gl.uniform1f(marks.u("uRunny"), S.runny); gl.uniform1f(marks.u("uSoft"), soft()); gl.uniform1f(marks.u("uSheer"), S.sheer); wetness(marks.u, below);
  if (lifts) {                                               // first take away what the bristles smear, then lay down what they carry
    gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); gl.bindVertexArray(markVao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, liftData, 0, lifts * FLOATS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lifts); lifts = 0;
  }
  blend(erasing);
  gl.bindVertexArray(markVao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, used * FLOATS);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, used); gl.disable(gl.BLEND); used = 0;
  if (faint) mixFaint();
}

/* ------------------------------------------------------------------ */
/* THE BRUSH. Every bristle has its own place, length, paint and tint. */
/* ------------------------------------------------------------------ */
const smoothNoise = (() => { const t = Float32Array.from({ length: 1024 }, Math.random); return x => { const i = Math.floor(x), f = x - i, k = f*f*(3-2*f); return mix(t[i & 1023], t[(i+1) & 1023], k); }; })();
let bristles = [], clumps = [], nodes = [];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
function buildBrush() {
  const n = S.count, perClump = S.shape === "fan" ? 9 : 14, k = Math.max(3, Math.round(n / perClump));
  const place = () => {
    if (S.shape === "round") { const a = Math.random() * 6.2832, r = Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r]; }
    const x = Math.random() * 2 - 1; return S.shape === "flat" ? [x, (Math.random() * 2 - 1) * .16] : [x, x * x * .4 + gauss() * .05];
  };
  clumps = Array.from({ length: k }, place);
  bristles = Array.from({ length: n }, () => {
    const [x, y] = place(); let c = 0, best = 9;
    clumps.forEach(([cx, cy], i) => { const d = Math.hypot(x - cx, (y - cy) * .5); if (d < best) { best = d; c = i; } });
    const edge = S.shape === "round" ? Math.hypot(x, y) : Math.abs(x);
    return { x, y, c, reach: clamp(.04 + edge ** 3 * .35 + Math.random() * .3 + (S.shape === "fan" ? Math.random() * .25 : 0), 0, .85),
             len: .5 + Math.random() * .9, r: .65 + Math.random() * .75, seed: Math.random() * 900, tint: gauss() * .5, load: 0, tx: 0, ty: 0, on: false };
  });
  const clumpTint = clumps.map(() => gauss() * .6); for (const b of bristles) b.tint += clumpTint[b.c];
  dipBrush();
}
function pigment(a, b, t) {                                  // the same mixing as in the shader, for the two colours on the brush
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, enc = v => { v = clamp(v, 0, 1); return v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055; };
  const table = n => PIGMENT.match(new RegExp(n + "\\[10\\] = float\\[\\]\\(([^)]*)"))[1].split(",").map(Number), T = pigment.T ??= { c: "SC SM SY SR SG SB".split(" ").map(table), see: [...PIGMENT.matchAll(/vec3\((-?\.\d+),(-?\.\d+),(-?\.\d+)\)/g)].map(m => m.slice(1).map(Number)) };
  const parts = c => { const [r, g, b] = c, w = Math.min(r, g, b), hi = [r - w, g - w, b - w], mid = hi[0] + hi[1] + hi[2] - Math.max(...hi), two = [0, 0, 0], one = [0, 0, 0]; two[hi.indexOf(0)] = mid; const m = hi.indexOf(Math.max(...hi)); one[m] = hi[m] - mid; return [w, ...two, ...one]; };
  a = a.map(lin); b = b.map(lin); const A = parts(a), B = parts(b), seen = [0, 0, 0], sa = [0, 0, 0], sb = [0, 0, 0];
  for (let i = 0; i < 10; i++) {
    let ra = A[0], rb = B[0]; T.c.forEach((c, j) => { ra += A[j + 1] * c[i]; rb += B[j + 1] * c[i]; });
    const f = v => .06 + .94 * clamp(v, 0, 1), ks = v => (1 - v) ** 2 / (2 * v), k = mix(ks(f(ra)), ks(f(rb)), t), v = (1 + k - Math.sqrt(k * k + 2 * k) - .06) / .94;
    for (let c = 0; c < 3; c++) { seen[c] += T.see[i][c] * v; sa[c] += T.see[i][c] * ra; sb[c] += T.see[i][c] * rb; }
  }
  return seen.map((v, c) => enc(v + mix(a[c] - sa[c], b[c] - sb[c], t)));
}
let dipSeed = 0;
function dipBrush() {
  dipSeed = Math.random() * 900;
  for (const c of clumps) { c.turn = clamp(gauss() * .55, -.9, .9); c.high = Math.random(); }
  const seed = Math.random() * 900, base = .35 + .85 * S.load;
  for (const b of bristles) b.load = clamp(base * (.35 + .95 * smoothNoise(seed + b.x * 4.5) + .35 * Math.random()), .02, 1.25);
  for (const b of bristles) { if (!S.load) b.load = 0; b.full = Math.max(b.load, .001); b.dirt = 0; b.dirtColour = [0, 0, 0]; b.grab = .15 + 2.1 * smoothNoise(b.seed + 7.7) * smoothNoise(dipSeed + 500 + b.x * 16); b.high = clumps[b.c].high * .75 + Math.random() * .25; b.where = .72 * smoothNoise(dipSeed + 300 + b.x * 2.3 + b.y) + .13 * Math.random(); }
  [...bristles].sort((a, b) => a.where - b.where).forEach((b, i, all) => { b.where = (i + .5) / all.length; });   // evened out, so 40% really means 40% of the brush
  nodes = Array.from({ length: 20 }, () => ({ x:0, y:0, vx:0, vy:0, load: 1, owed: 0, w: .7 + Math.random() * .7, ox: gauss() * .3, oy: gauss() * .3, next: 0 }));
}
const laneStart = row => { const v = Math.sin(row * 127.1 + dipSeed * 3.7) * 43758.5453; return (v - Math.floor(v)) * 900; };   // a random start for each lane
// TWO COLOURS. The second colour sits on part of the brush. Which colour a bristle shows drifts along the stroke
// and changes as its outer paint wears off, so streaks of both colours come and go.
/* ---------- PICKUP: bristles lift wet paint, carry it along and lay it down again ---------- */
const GW = W / 2, GH = H / 2, felt = new Uint8Array(GW * GH * 4), fresh = { at: new Float32Array(GW * GH), c: new Float32Array(GW * GH * 3), v: new Float32Array(GW * GH) };
let probe = null, lastPaint = -1e9;
function feel() {                                            // called when a stroke starts, after the painting has been remembered
  fresh.at.fill(-1);
  if (clock() - lastPaint > S.dry || lastPaint <= dryAt) { felt.fill(0); return; }
  if (!probe) {
    probe = { tex: gl.createTexture(), fbo: gl.createFramebuffer() };
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, probe.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, GW, GH);
    gl.bindFramebuffer(gl.FRAMEBUFFER, probe.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, probe.tex, 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, probe.fbo); gl.viewport(0, 0, GW, GH); gl.useProgram(prober.p); gl.bindVertexArray(emptyVao); wetness(prober.u);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.readPixels(0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, felt);
}
const blendInto = (a, i, b, t) => { for (let c = 0; c < 3; c++) a[i + c] = Math.pow(Math.max(a[i + c], .02), 1 - t) * Math.pow(Math.max(b[c], .02), t); };   // quick pigment-like mixing
const lifted = [0, 0, 0];
function pickUp(b, moved, force, s) {
  const i = (b.tx / 2 | 0) + (b.ty / 2 | 0) * GW; let v = 0;
  if (b.tx >= 0 && b.ty >= 0 && b.tx < W && b.ty < H) {
    if (fresh.at[i] >= 0 && s - fresh.at[i] > S.size * 1.5) { v = fresh.v[i]; for (let c = 0; c < 3; c++) lifted[c] = fresh.c[i * 3 + c]; }   // the stroke crosses itself
    else { const j = ((GH - 1 - (b.ty / 2 | 0)) * GW + (b.tx / 2 | 0)) * 4; v = felt[j + 3] / 255 * 8; for (let c = 0; c < 3; c++) lifted[c] = felt[j + c] / 255; }
  }
  b.dirt *= Math.exp(-moved / (S.size * (.6 + 3.4 * S.pick)));                       // carried paint is laid down again along the way
  const want = Math.min(v, 3.5) * .5 * S.pick * force * b.grab;
  if (want > .01) { const add = Math.max(want - b.dirt * .5, want * .15) * (1 - Math.exp(-moved / (S.size * .3))); blendInto(b.dirtColour, 0, lifted, b.dirt < .004 ? 1 : add / (b.dirt + add)); b.dirt = Math.min(b.dirt + add, 2); }
  return v > .05;
}
function leave(b, colour, share, high) {                     // remember what this stroke laid down, for when it crosses itself
  if (b.tx < 0 || b.ty < 0 || b.tx >= W || b.ty >= H) return;
  const i = (b.tx / 2 | 0) + (b.ty / 2 | 0) * GW, first = fresh.at[i] < 0, a = fresh.c;
  for (let c = 0; c < 3; c++) { const v = Math.pow(Math.max(colour[c], .02), 1 - share) * Math.pow(Math.max(b.dirtColour[c], .02), share); a[i * 3 + c] = first ? v : a[i * 3 + c] * .5 + v * .5; }
  fresh.v[i] = first ? high : Math.max(fresh.v[i] * .7, high); fresh.at[i] = stroke.s;
}
function bristleColour(b, s) {
  if (!S.second) return b.colour;
  const field = b.where + .4 * (smoothNoise(dipSeed + b.c * 7.31 + s / (S.size * 1.1)) - .5), used = 1 - Math.max(b.load, 0) / b.full;
  let t = clamp((S.second * 1.3 - .15 - field + clumps[b.c].turn * used * .6) / .16 + .5, 0, 1); t = t * t * (3 - 2 * t);
  return t === 0 ? b.colour : t === 1 ? b.colour2 : tintColour(b, stroke.ramp[Math.round(t * 24)]);
}
function tintColour(b, base) {
  const t = clamp(b.tint * S.vary * .28 * (1 - .5 * S.runny), -.35, .35);
  return base.map(v => t > 0 ? mix(v, 1, t) : v * (1 + t));
}

// UNRULY HAIRS. Clumps wander a little. Some single hairs stick out, bend sharply now and then, or lift off the surface for a moment.
const part1 = v => v - Math.floor(v), odd = (seed, n) => part1(Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453);
function sharpNoise(seed, x) { const i = Math.floor(x), f = x - i; return mix(odd(seed, i), odd(seed, i + 1), f) * 2 - 1; }   // straight pieces joined at corners
const hair = { off: 0, lift: 0, thin: 1 };
function unruly(b, s) {
  const z = S.size, w = S.wild, stray = odd(b.seed, 3) < .05 + .3 * w;
  hair.off = w * z * .05 * (smoothNoise(dipSeed + b.c * 31.7 + s / (z * .9)) - .5) * 2 + w * z * .012 * sharpNoise(b.seed, s / (z * .35)); hair.lift = 0; hair.thin = 1;
  if (!stray) return;
  const bend = sharpNoise(b.seed + 5, s / (z * (.25 + .6 * odd(b.seed, 9)))), out = (odd(b.seed, 4) - .5) * 2, far = odd(b.seed, 6) ** 2;
  hair.off += w * z * ((.05 + .16 * far) * bend + (.04 + .14 * far) * out); hair.thin = .75 + .2 * odd(b.seed, 7);
  hair.lift = clamp((smoothNoise(b.seed * 3 + s / (z * .5)) - .55) * 5, 0, 1) * Math.min(1, w * 2);
}

let stroke = null, dirty = true, scheduled = false;
function wake() { dirty = true; tick(); }
function tick() { if (!scheduled) { scheduled = true; (self.requestAnimationFrame ?? (draw => setTimeout(() => draw(performance.now()), 16)))(frame); } }
const falling = [];                                          // droplets still in the air
function begin(x, y, p, t, mouse, tilt) {
  const canFade = S.tool === "dab" || S.tool === "scrape"; if (canFade) land(Infinity);
  remember();
  if (canFade && S.fade < 1) { copy(doc, work); faint = { fade: S.fade, before: history[history.length - 1] }; }
  if (S.fresh) dipBrush();
  const sticky = S.tool === "paint" && S.pick > 0 && S.dry > 0 && !!fine; if (sticky) feel();
  const base = hex(S.ink), base2 = hex(S.ink2); for (const b of bristles) { b.on = b.laid = false; b.end = null; b.colour = tintColour(b, base); b.colour2 = tintColour(b, base2); }
  for (const n of nodes) { n.x = x; n.y = y; n.vx = n.vy = 0; }
  stroke = { pts: [{ x, y, p, t, tilt }], sticky, ramp: S.tool === "paint" && S.second ? Array.from({ length: 25 }, (_, i) => pigment(base, base2, i / 24)) : null, mouse, angle: null, s: 0, x, y, p: 0, speed: 0, base, base2, side: 0, vx: 0, vy: 0, hx: x, hy: y, moved: 0 };
}
function extend(x, y, p, t, tilt) {
  const k = stroke, a = k.pts[k.pts.length - 1]; if (t < a.t) return;
  if (S.tool === "splat" || S.tool === "dab") { k.pts.push({ x, y, p: Math.max(p, a.p), t, tilt }); return; }
  const dt = clamp((t - a.t) / 1000, .001, .1), d = Math.hypot(x - a.x, y - a.y);
  if (d < .5) return;
  setErase(S.tool === "scrape");
  const vx = (x - a.x) / dt, vy = (y - a.y) / dt, m = 1 - Math.exp(-dt / .012);
  swing(a.x, a.y, x, y, dt);
  k.vx = mix(k.vx, vx, m); k.vy = mix(k.vy, vy, m); k.speed = Math.hypot(k.vx, k.vy); k.moved += d;
  if (k.mouse) p = clamp(.45 + .5 * Math.min(1, k.moved / (S.size * .25)) - .3 * Math.min(1, k.speed / 7000), .2, 1);
  k.pts.push({ x, y, p, t, tilt });
  if (S.tool !== "flick" && k.pts.length > 2) {               // smooth curve through the middle points
    const [q0, q1, q2] = k.pts.slice(-3), m0 = { x:(q0.x+q1.x)/2, y:(q0.y+q1.y)/2, p:(q0.p+q1.p)/2 }, m1 = { x:(q1.x+q2.x)/2, y:(q1.y+q2.y)/2, p:(q1.p+q2.p)/2 };
    if (k.pts.length === 3) curve(q0, q0, m0, q0.tilt);
    curve(m0, q1, m1, q1.tilt);
  }
}
function curve(a, c, b, tilt) {
  const len = Math.hypot(c.x-a.x, c.y-a.y) + Math.hypot(b.x-c.x, b.y-c.y), n = Math.max(1, Math.ceil(len / Math.max(2, S.size * .018)));
  for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; press(u*u*a.x + 2*u*t*c.x + t*t*b.x, u*u*a.y + 2*u*t*c.y + t*t*b.y, mix(a.p, b.p, t), tilt); }
}
// Moves the brush head to a new place and lets every bristle drag behind its own root.
function press(x, y, p, tilt) {
  const k = stroke, dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy); if (d < 1e-3) return;
  if (S.follow) {
    const want = Math.atan2(dy, dx) + Math.PI / 2;
    if (k.angle === null) k.angle = want;
    else { let diff = (want - k.angle) % Math.PI; if (diff > Math.PI/2) diff -= Math.PI; if (diff < -Math.PI/2) diff += Math.PI; k.angle += diff * (1 - Math.exp(-d / (S.size * .3))); }
  } else if (k.angle === null) k.angle = tilt && tilt.amount > .15 ? tilt.dir + Math.PI / 2 : -.6;
  k.x = x; k.y = y; k.s += d;
  if (S.tool === "scrape") { const f = Math.exp(-d / (S.area * .25)); k.dx = (k.dx ?? dx/d) * f + dx/d * (1-f); k.dy = (k.dy ?? dy/d) * f + dy/d * (1-f); scratch(x, y, d, Math.atan2(k.dy, k.dx), p); return; }
  let wetness = 0; for (const b of bristles) wetness += b.load; wetness = clamp(wetness / bristles.length, 0, 1);
  const split = S.split * (.3 + .7 * (1 - wetness)), cos = Math.cos(k.angle), sin = Math.sin(k.angle), half = S.size / 2 * (.8 + .28 * p);
  const runOut = S.size * (2 + 28 * S.load * S.load), thick = S.size * .0085 * Math.sqrt(320 / S.count) + .35, fast = Math.min(1, k.speed / 6000);
  // LAYERING. Pushed sideways, clumps slip past each other by different amounts, and the leading bristles fold under the rest.
  // The lowest bristle at a spot presses on the paper. Those riding on top of it are held up and leave less paint.
  k.side = mix(clamp((dx * cos + dy * sin) / d * 2.6, -1, 1), k.side, Math.exp(-d / (S.size * .18)));
  const lean = k.side * S.over, slip = lean * half * 1.1, cell = thick * 3, below = new Map(), piled = Math.abs(lean) > .03;
  if (piled) {
    for (const b of bristles) b.z = b.high - b.x * k.side * 1.3;
    bristles.sort((a, b) => a.z - b.z);
    for (const b of bristles) { const key = Math.floor(b.tx / cell) * 4096 + Math.floor(b.ty / cell); b.rank = below.get(key) || 0; below.set(key, b.rank + 1); }
  }
  // The bristle that passes a spot last leaves the top paint, so those furthest behind are drawn last.
  for (const b of bristles) b.z = b.tx * dx + b.ty * dy + (S.runny ? b.high * d * 2 : 0);
  bristles.sort((a, b) => b.z - a.z);
  if (k.sticky && k.s - (k.sent ?? 0) > S.size * .05) { k.sent = k.s; if (lifts) flush(); }   // small even steps, so smears look the same at any speed
  for (const b of bristles) {
    const c = clumps[b.c], lx = mix(b.x, c[0] * (1 + .1 * split), split * .85) * half - slip * (1 - b.high), ly = mix(b.y, c[1], split * .85) * half;
    if (S.wild) unruly(b, k.s);
    const hx = S.wild ? lx + hair.off * Math.min(1, k.s / (S.size * .3)) : lx, rx = x + hx * cos - ly * sin, ry = y + hx * sin + ly * cos, reach = S.size * .4 * S.bend * b.len * (.3 + .7 * p) * (1 + Math.abs(lean) * (1 - b.high)) + 1;
    if (!b.on) { b.tx = rx; b.ty = ry; b.on = true; continue; }
    const ox = b.tx, oy = b.ty, vx = ox - rx, vy = oy - ry, far = Math.hypot(vx, vy);
    if (far > reach) { b.tx = rx + vx / far * reach; b.ty = ry + vy / far * reach; }
    let force = (p * 1.2 - b.reach) / .35;
    if (tilt && tilt.amount) force += (Math.cos(tilt.dir) * (rx - x) + Math.sin(tilt.dir) * (ry - y)) / half * tilt.amount * 1.5;
    if (piled) force -= Math.min(b.rank, 4) * Math.abs(lean) * .4;
    if (S.wild) force -= hair.lift;
    force = clamp(force, 0, 1); if (!force && b.end) { const e = b.end; mark(ox - .3, oy, ox + .3, oy, e[0] * .85, e[0] * .85, e[1], e[2] * .55, e[3], .4, b.dirtColour, e[4]); b.end = null; b.laid = false; }
    if (!force || k.s < b.reach * S.size * .4 * b.len) continue;   // bristles touch down one after another
    const moved = Math.hypot(b.tx - ox, b.ty - oy); if (moved < .05) continue;
    if (k.sticky && pickUp(b, moved, force, k.s)) liftMark(ox, oy, b.tx, b.ty, thick * b.r * 1.15, clamp(S.pick * force * (.1 + .3 * b.grab) * .5, 0, .6));
    const skip = smoothNoise(b.seed + k.s / (S.size * .4)), full = Math.pow(Math.max(b.load, 0) + (b.dirt ? Math.min(b.dirt * .8, .9) : 0), .7) * (.6 + .4 * force) * (1 - .4 * fast) * (.8 + .4 * skip);
    // STREAKS. Neighbouring bristles run out and catch again together, in thin lanes along the stroke. The drier, the stronger.
    const lane = lx / (S.size * .012 + 1.2) + 500, row = Math.floor(lane), part = lane - row, run = k.s / (S.size * .7 + 40);
    const s0 = laneStart(row), s1 = laneStart(row + 1);
    const streak = mix(smoothNoise(s0 + run), smoothNoise(s1 + run), part) * .6 + mix(s0 * 7 % 1, s1 * 7 % 1, part) * .4;
    const wet = full + (streak - .5) * 1.5 * clamp(1.15 - full, 0, .8) * (1 - .6 * S.runny) * (streak > .5 ? clamp(full * 3.5, 0, 1) : 1);   // an empty bristle leaves nothing
    if (wet > .03) { const r = thick * b.r * (.7 + .5 * force) * (1 + .8 * S.runny * Math.min(1, full * 1.5)) * (S.wild ? hair.thin : 1); 
      const ridge = smoothNoise(dipSeed + 150 + (lx / (S.size * .028) + 300)), rim = clamp((Math.abs(b.x) - .74) / .26, 0, 1);   // paint piles up in ridges, and along the sides
      const high = (1.2 + S.size * .014) * mix(.2 + .95 * ridge + .2 * b.r + .55 * rim * full, .5 + .12 * ridge + .25 * rim * full, S.runny) * (1 - .55 * S.runny) * clamp(full, .05, 1.1) * mix(.8 + .4 * skip, 1, S.runny);
      const colour = bristleColour(b, k.s), share = b.dirt > .004 ? b.dirt / (b.dirt + Math.max(b.load, 0) * .9 + .001) : 0;
      mark(ox, oy, b.tx, b.ty, r, r, wet, high, colour, S.runny && !b.laid ? .2 : 0, b.dirtColour, share); b.laid = true; if (S.runny) b.end = [r, wet, high, colour, share, moved]; if (k.sticky) leave(b, colour, share, high); }
    b.load -= moved * force / runOut;
  }
}
function roundEnds() {                                       // wet paint has no square ends
  for (const b of bristles) if (b.end) { const [r, wet, high, colour, share] = b.end; mark(b.tx - .3, b.ty, b.tx + .3, b.ty, r * .85, r * .85, wet, high * .55, colour, .4, b.dirtColour, share); b.end = null; }
}
function finish(t) { const painting = stroke && S.tool === "paint"; endStroke(t); if (painting && S.runny) roundEnds(); if (faint) { flush(); faint = null; } }
function endStroke(t) {
  const k = stroke; if (!k) return;
  if (S.tool === "splat" || S.tool === "dab") {
    const a = k.pts[0], b = k.pts[k.pts.length - 1], far = Math.hypot(b.x - a.x, b.y - a.y) > 12;
    (S.tool === "splat" ? splat : dab)(a.x, a.y, far ? b.x - a.x : 0, far ? b.y - a.y : 0, k.mouse ? .7 : clamp(b.p, .15, 1), k.base, S.lift);
    stroke = null; return;
  }
  setErase(S.tool === "scrape");
  const last = k.pts[k.pts.length - 1], idle = (t - last.t) / 1000, speed = idle > .06 ? 0 : k.speed;
  if (S.tool !== "flick") {
    if (k.pts.length === 1) { if (S.tool === "scrape") tapScratch(last.x, last.y); else if (S.load) dab(last.x, last.y, 0, 0, k.mouse ? .7 : clamp(last.p, .15, 1), k.base, false); }   // a tap leaves a brush print
    else {
      if (k.pts.length === 2) curve(k.pts[0], k.pts[0], last, last.tilt); else { const q = k.pts[k.pts.length - 2]; curve({ x:(q.x+last.x)/2, y:(q.y+last.y)/2, p:(q.p+last.p)/2 }, last, last, last.tilt); }
      if (speed > 300) {                                     // the brush lifts while still moving, which leaves a ragged tail
        const len = Math.min(speed * .045, S.size * 1.3), ux = k.vx / k.speed, uy = k.vy / k.speed, n = Math.ceil(len / Math.max(2, S.size * .018));
        for (let i = 1; i <= n; i++) press(last.x + ux * len * i / n, last.y + uy * len * i / n, last.p * (1 - i / n), last.tilt);
      }
    }
  } else if (k.moved < 12) burst(last.x, last.y);
  if (speed > 300) {                                         // the hand stops, the paint keeps going
    let x = last.x, y = last.y, vx = k.vx, vy = k.vy;
    for (let i = 0; i < 40; i++) { const f = Math.exp(-.004 / .018), nx = x + vx * .004, ny = y + vy * .004; swing(x, y, nx, ny, .004); x = nx; y = ny; vx *= f; vy *= f; }
  }
  stroke = null;
}

/* ------------------------------------------------------------------ */
/* SPLATTER. The wet head swings on a spring. Paint lets go when the  */
/* pull (acceleration x paint) beats its grip, which grows with       */
/* stickiness. Released paint = load - grip / acceleration.           */
/* ------------------------------------------------------------------ */
function swing(x0, y0, x1, y1, dt) {
  if (!S.splat || S.tool === "scrape" || (S.tool === "paint" && !S.load)) return;
  const k = stroke, steps = Math.ceil(dt / .002), h = dt / steps, rvx = (x1 - x0) / dt, rvy = (y1 - y0) / dt;
  const grip = 42000 * (1 + 3 * Math.pow(S.stick, 1.5)) * (S.tool === "paint" ? 1.6 : 1), typical = S.size * .011 * (.55 + 1.9 * S.stick) + .6;
  for (const n of nodes) {
    const w = 75 * n.w, damp = .35;
    for (let i = 1; i <= steps; i++) {
      const rx = mix(x0, x1, i / steps), ry = mix(y0, y1, i / steps);
      const ax = w*w*(rx - n.x) + 2*damp*w*(rvx - n.vx), ay = w*w*(ry - n.y) + 2*damp*w*(rvy - n.vy);
      n.vx += ax * h; n.vy += ay * h; n.x += n.vx * h; n.y += n.vy * h;
      const a = Math.hypot(ax, ay), free = n.load - grip / Math.max(a, 1);
      if (free <= 0) continue;
      const out = free * Math.min(1, h * 45); n.load -= out;
      n.owed += out / nodes.length * S.size * S.size * 1.3 * S.splat * (S.tool === "paint" ? .45 : 1);
      for (let guard = 0; guard < 40; guard++) {
        if (!n.next) n.next = clamp(typical * Math.exp(gauss() * .75), .6, S.size * .13);
        const area = 3.1416 * n.next * n.next; if (n.owed < area) break;
        n.owed -= area; launch(n.x + n.ox * S.size * .5, n.y + n.oy * S.size * .5, n.vx, n.vy, n.next, S.tool === "paint" && Math.random() < S.second ? k.base2 : k.base); n.next = 0;
      }
    }
  }
}
function launch(x, y, vx, vy, r, base) {
  const speed = Math.hypot(vx, vy), turn = gauss() * .13, c = Math.cos(turn), s = Math.sin(turn), ux = (vx*c - vy*s) / (speed || 1), uy = (vx*s + vy*c) / (speed || 1);
  const time = .015 + Math.random() * .055, travel = speed * time * (.55 + .45 * Math.min(1, r / (S.size * .02))), lx = x + ux * travel, ly = y + uy * travel;
  const tint = { tint: gauss() * .8 }, colour = tintColour(tint, base), when = performance.now() + time * 1000, seed = Math.random() * 90;
  const stretch = r * Math.min(9, speed / 2600 * (.5 + 2.6 * S.stick) * (.4 + 1.2 * Math.random()));
  falling.push({ when, a: [lx, ly, lx + ux * stretch, ly + uy * stretch, r, r * clamp(1 - stretch / r * .16, .22, 1), 1, seed, colour, 1] });
  if (r > S.size * .014) for (let i = Math.floor(Math.random() * 4); i > 0; i--) {   // small drops break off ahead of a big one
    const f = stretch + r * (1.4 + Math.random() * 3.5), side = gauss() * r * .5, q = r * (.1 + Math.random() * .2), X = lx + ux*f - uy*side, Y = ly + uy*f + ux*side;
    falling.push({ when: when + 8, a: [X, Y, X + ux*q, Y + uy*q, q, q * .7, 1, seed + i, colour, 1] });
  }
  wake();
}
function burst(x, y) {                                       // a tap on the brush: drops fall all around
  const n = Math.round((14 + 70 * S.splat) * (1.4 - S.stick)), typical = S.size * .011 * (.55 + 1.9 * S.stick) + .6;
  if (S.splat) for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, v = Math.abs(gauss()) * S.size * 9; launch(x, y, Math.cos(a) * v, Math.sin(a) * v, clamp(typical * Math.exp(gauss() * .75), .6, S.size * .13), stroke.base); }
}

/* ---------- scrape: many small separate scratches along the stroke ---------- */
let lastDir = -1.1;
function gouge(x, y, dir, len, wide, left) { const c = Math.cos(dir) * len / 2, s = Math.sin(dir) * len / 2; mark(x - c, y - s, x + c, y + s, Math.max(wide, .7), Math.max(wide, .7), left, Math.random() * 90, [0, 0, 0], 2); }
function scratch(x, y, d, dir, p) {
  const k = stroke, A = S.area, push = (.45 + .75 * p) * (.12 + 1.5 * S.cut), rnd = Math.random, c = Math.cos(dir), s = Math.sin(dir); lastDir = dir;
  k.lanes ??= Array.from({ length: 9 }, () => rnd() * 900); k.owed ??= 0;
  const put = (side, along, turn, len, wide, left) => gouge(x - s * side + c * along, y + c * side + s * along, dir + turn, len, wide, left);
  const unit = A * (.06 + .3 * S.chip), rate = { nicks: 17, rough: 44, fine: 34 }[S.scratch] / A * push * Math.pow(.22 / (.06 + .3 * S.chip), .8);
  for (k.owed += d * rate; k.owed > 0; k.owed--) {
    const lane = Math.floor(rnd() * 9), side = ((lane + rnd()) / 9 - .5) * A, busy = smoothNoise(k.lanes[lane] + k.s / (A * .45)), along = (rnd() - .5) * A * .12;
    if (S.scratch === "nicks") {                             // short leaf shapes in loose groups, now and then one across
      if (busy < .34) continue;
      const len = clamp(unit * Math.exp(gauss() * .55), 3, A * .8), turn = gauss() * .16 + (rnd() < .08 ? gauss() * .9 : 0), wide = len * (.045 + .1 * rnd());
      put(side, along, turn, len, wide, rnd() * .9);
      if (rnd() < .55) put(side + wide * (2 + 2 * rnd()), along + gauss() * len * .3, turn + gauss() * .08, len * (.3 + .5 * rnd()), wide * (.4 + .5 * rnd()), rnd());
      for (let n = Math.floor(rnd() * 3); n > 0; n--) put(side + gauss() * unit * .5, along + gauss() * unit * .7, gauss() * .5, 2 + rnd() * unit * .14, .7 + rnd() * unit * .035, 0);
    } else if (S.scratch === "rough") {                      // broken bars that follow the stroke, with crumbs beside them
      if (smoothNoise(k.lanes[lane] * 3 + k.s / (A * 1.3)) < .5) continue;
      const mid = ((lane + .5) / 9 - .5) * A, wide = unit * (.05 + .1 * rnd()) * (.4 + 1.1 * busy);
      put(mid + gauss() * unit * .07, along, gauss() * .04, unit * (1.1 + 1.6 * rnd()), wide, .6 + .4 * rnd());
      if (rnd() < .35) put(mid + gauss() * unit * .42, along, gauss() * .3, 2 + rnd() * unit * .22, .7 + rnd() * unit * .04, 0);
    } else {                                                 // long thin parallel lines
      if (busy < .3) continue;
      put(side, along, gauss() * .035, unit * (1 + 2.6 * rnd()), .6 + A * .0016 + rnd() * rnd() * unit * .045, .3 + .7 * rnd());
    }
  }
}
function tapScratch(x, y) {
  setErase(true); const c = Math.cos(lastDir), s = Math.sin(lastDir), n = 14;
  for (let i = 0; i <= n; i++) { const f = (i / n - .5) * S.area * .7; stroke.s += S.area * .05; scratch(x + c * f, y + s * f, S.area * .05, lastDir, .7); }
}

/* ---------- splat, and dab and lift ---------- */
function stamp(prog, x, y, hx, hy, R, colour, erase, set) {
  setErase(false); flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, (faint ? work : doc).fbo); gl.viewport(0, 0, W, H); gl.useProgram(prog.p); wetness(prog.u); gl.uniform1f(prog.u("uRunny"), S.runny); lastPaint = clock(); gl.bindVertexArray(emptyVao);
  gl.uniform4f(prog.u("uBox"), x, y, hx, hy); gl.uniform3fv(prog.u("uColor"), colour); gl.uniform1f(prog.u("uR"), R); gl.uniform1f(prog.u("uSeed"), Math.random() * 60 + 5);
  set(prog.u); blend(erase); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); if (faint) mixFaint(); wake();
}
function splat(x, y, ax, ay, p, colour) {
  const R = S.size * .5 * (.75 + .35 * p), aim = Math.min(1.5, Math.hypot(ax, ay) / S.size), dir = aim ? Math.atan2(ay, ax) : Math.random() * 6.2832, thin = 1 - S.stick, rnd = Math.random;
  const c = Math.cos(dir), s = Math.sin(dir), list = [];
  const warp = (a, d) => {                                   // a throw with direction stretches the blob
    let u = Math.cos(a - dir) * d, v = Math.sin(a - dir) * d; u = u * (1 + .55 * aim) + aim * R * .25; v *= 1 - .18 * aim; return [u*c - v*s, u*s + v*c];
  };
  const add = (a, b, r0, r1, k, hole = 0) => { if (list.length < SHAPES) list.push([...a, ...b, r0, r1, k, hole]); };
  const ph = [rnd() * 7, rnd() * 7, rnd() * 7], rim = a => R * (.80 + .15 * Math.sin(a * 2 + ph[0]) + .11 * Math.sin(a * 3 + ph[1]) + .08 * Math.sin(a * 5 + ph[2]));
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.2832, q = warp(a, rim(a) * .55 * Math.sqrt(rnd())); add(q, q, R * (.26 + .2 * rnd()), R * .2, R * .14); }
  const lobes = Math.round(30 + 26 * thin);
  for (let i = 0; i < lobes; i++) {
    const a = (i + rnd()) / lobes * 6.2832, d = rim(a) * (.86 + .2 * rnd()), r = R * (.035 + .1 * Math.pow(rnd(), 1.6)) * (1 + .5 * S.stick);
    add(warp(a, d * .45), warp(a, d), r * 1.3, r, R * .035);
  }
  const groups = [dir, dir + gauss() * .9, dir + 2 + rnd() * 2.3], spikes = Math.round((7 + 26 * S.splat) * (.5 + .7 * thin));
  for (let i = 0; i < spikes; i++) {
    const a = rnd() < .65 ? groups[Math.floor(rnd() * 3)] + gauss() * .22 : rnd() * 6.2832, ahead = Math.max(0, Math.cos(a - dir)) * aim, d = rim(a);
    const len = R * .26 * Math.exp(gauss() * .55) * (.6 + .8 * thin) * (1 + 1.3 * ahead), w = R * (.022 + .035 * rnd()) * (1 + .6 * S.stick), end = warp(a + gauss() * .04, d + len);
    add(warp(a, d * .75), end, w * 1.7, R * .006 + .6, R * .045);
    if (rnd() < .4) add(end, end, R * (.012 + .028 * rnd()), 0, R * .02);
    for (let n = Math.floor(rnd() * 3 * S.splat + .4); n > 0; n--) dot(a + gauss() * .05, d + len * (1.15 + rnd() * .8));
  }
  function dot(a, d) {
    const q = warp(a, d), z = clamp(R * .017 * Math.exp(gauss() * .65), .7, R * .09), l = z * rnd() * (.6 + 2.5 * aim), h = Math.hypot(...q) || 1;
    mark(x + q[0], y + q[1], x + q[0] + q[0]/h*l, y + q[1] + q[1]/h*l, z, z * .75, 1, rnd() * 90, colour, 1);
  }
  const holes = Math.round(2 + 9 * (1 - S.load));
  for (let i = 0; i < holes; i++) { const a = rnd() * 6.2832, d = rim(a) * (.3 + .6 * rnd()), z = R * (.012 + .09 * rnd() * rnd()); add(warp(a, d), warp(a + gauss() * .12, d + gauss() * R * .1), z, z * .5, 1, 1); }
  shapeData.fill(0); list.forEach((v, i) => { shapeData.set(v.slice(0, 4), i * 4); shapeData.set(v.slice(4), (SHAPES + i) * 4); });
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shapeTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SHAPES, 2, gl.RGBA, gl.FLOAT, shapeData);
  setErase(false);
  for (let i = Math.round(6 + 60 * S.splat * (.4 + thin)); i > 0; i--) { const a = rnd() < .5 ? groups[Math.floor(rnd() * 3)] + gauss() * .35 : rnd() * 6.2832; dot(a, rim(a) + R * (.12 + Math.abs(gauss()) * .45)); }
  const box = R * (2.6 + aim * 2.5);
  stamp(splatter, x, y, box, box, R, colour, false, u => { gl.uniform1i(u("uShapes"), 2); gl.uniform1i(u("uCount"), list.length); });
}
function dab(x, y, ax, ay, p, colour, erase) {
  const half = S.size / 2, flat = S.shape === "round" ? 1 : .55, pull = [ax / S.size, ay / S.size], turn = ax || ay ? Math.atan2(ay, ax) + Math.PI / 2 : S.follow ? Math.random() * 6.2832 : -.6;
  const c = Math.cos(turn), s = Math.sin(turn), reach = Math.min(1.2, Math.hypot(...pull));
  stamp(dabber, x + ax * .35, y + ay * .35, S.size * 1.4, S.size * 1.4, half, colour, erase, u => {
    gl.uniform2f(u("uHalf"), half, half * (flat + reach * .9)); gl.uniform4f(u("uTurn"), c, s, -s, c); gl.uniform2f(u("uPull"), ...pull);
    gl.uniform1f(u("uAmount"), S.load * (.6 + .6 * p)); gl.uniform1f(u("uRough"), S.rough); gl.uniform1f(u("uSoft"), soft()); gl.uniform1i(u("uGrain"), 0);
  });
}

/* ---------- screen ---------- */
let rect = [0, 0, 1, 1];
function resize(w, h) {                                      // the size on the screen, in the screen's own pixels
  if (!w || !h || (view.width === w && view.height === h)) return; view.width = w; view.height = h;
  const s = Math.max(w / W, h / H); rect = [(w - W*s) / 2, (h - H*s) / 2, W*s, H*s]; wake();
}
function light() {                                           // returns the layer to look at: a lit copy of the painting
  flush();
  gl.bindFramebuffer(gl.FRAMEBUFFER, lit.fbo); gl.viewport(0, 0, W, H); gl.useProgram(lighter.p); gl.bindVertexArray(emptyVao);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, doc.tex); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, doc.high);
  gl.uniform1i(lighter.u("uDoc"), 1); gl.uniform1i(lighter.u("uHigh"), 6); gl.uniform1i(lighter.u("uSurface"), 5); gl.uniform1f(lighter.u("uRough"), S.rough);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return lit;
}
function show(to = null) {                                    // to: a layer to draw into, for a saved picture; otherwise the screen
  const seen = light(), w = to ? W : view.width, h = to ? H : view.height;
  gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fbo ?? null); gl.viewport(0, 0, w, h); gl.clearColor(.165, .173, .18, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(screen.p); gl.bindVertexArray(emptyVao); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, seen.tex);
  gl.uniform1i(screen.u("uDoc"), 1); gl.uniform1i(screen.u("uSurface"), 5); gl.uniform4fv(screen.u("uRect"), to ? [0, 0, W, H] : rect); gl.uniform2f(screen.u("uView"), w, h);
  gl.uniform3fv(screen.u("uPaper"), hex(S.paper)); gl.uniform1f(screen.u("uRough"), S.rough); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function land(now) {                                         // drops land a few at a time, so each lot can join the ones before it
  const due = []; for (let i = falling.length - 1; i >= 0; i--) if (falling[i].when <= now) { due.push(falling[i]); falling[i] = falling[falling.length - 1]; falling.pop(); }
  if (!due.length) return;
  setErase(false); if (!S.dry || faint) { for (const f of due) mark(...f.a); return; }
  flush(); due.sort((a, b) => a.when - b.when);
  const lot = Math.max(6, Math.ceil(due.length / 24)); for (let i = 0; i < due.length; i += lot) { copy(doc, work); for (const f of due.slice(i, i + lot)) mark(...f.a); flush(work); }
}
/* ---------- flow: runs between strokes for as long as the paint is wet ---------- */
let flowUntil = -1, flowFrom = 0, flowLast = 0, seenPaint = -1;
function stopFlow() { flowUntil = -1; poolsHold = -1; seenPaint = lastPaint; }
// The painting has 256 steps per colour, too coarse for hundreds of small moves. So the flow works on two finer copies and writes back what you see.
let pools = null, poolsHold = -1;
function transfer(from, to) {
  gl.useProgram(fader.p); gl.bindVertexArray(emptyVao); gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.viewport(0, 0, W, H); const u = fader.u;
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, from.tex); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, from.high);
  gl.uniform1i(u("uBefore"), 3); gl.uniform1i(u("uAfter"), 3); gl.uniform1i(u("uBeforeH"), 6); gl.uniform1i(u("uAfterH"), 6); gl.uniform1f(u("uFade"), 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function flowSteps(n) {
  flush(); pools ??= [layer(true, true), layer(true, true)];
  if (poolsHold !== lastPaint) { transfer(doc, pools[0]); poolsHold = lastPaint; }
  gl.useProgram(flower.p); gl.bindVertexArray(emptyVao); gl.viewport(0, 0, W, H); const u = flower.u;
  gl.uniform1i(u("uDoc"), 3); gl.uniform1i(u("uHigh"), 6); gl.uniform1i(u("uSurface"), 5); gl.uniform1f(u("uNow"), clock()); gl.uniform1f(u("uDry"), S.dry); gl.uniform1f(u("uFrom"), Math.max(dryAt, flowFrom));
  gl.uniform1f(u("uFlow"), S.flow); gl.uniform1f(u("uDrip"), S.drip * clamp((S.runny - .45) / .25, 0, 1));   // only runny paint drips
  gl.uniform1f(u("uRunny"), S.runny);
  for (let i = 0; i < n * 2; i++) {
    const from = pools[i % 2], to = pools[1 - i % 2];
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, from.tex); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, from.high);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  transfer(pools[0], doc); wake();
}
function flowing(now) {
  if (lastPaint > seenPaint) { seenPaint = lastPaint; flowUntil = lastPaint + Math.min(S.dry, 25); }
  if (!canFlow() || stroke || faint || clock() > flowUntil) { flowLast = now; return; }
  const due = Math.min(3, Math.round((now - flowLast) / 16)); if (due < 1) return; flowLast = now; flowSteps(due);
}
const canFlow = () => fine && S.dry && S.runny && (S.flow || S.drip);
function frame(now) {                                        // runs while paint is moving, then rests until the next change
  scheduled = false; land(now); flowing(now); if (dirty) { dirty = false; show(); }
  if (stroke || falling.length || lastPaint > seenPaint || (canFlow() && clock() <= flowUntil)) tick();
}

/* ---------- the finished picture ---------- */
let picture = null;
function toCanvas(clear) {                                   // clear: only the paint, on nothing. Otherwise paper and all
  land(Infinity); if (!clear) show(picture ??= layer(false));
  const seen = clear ? light() : picture, px = new Uint8Array(W * H * 4), c = new OffscreenCanvas(W, H);
  gl.bindFramebuffer(gl.FRAMEBUFFER, seen.fbo); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const img = new ImageData(W, H), o = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H-1-y)*W + x) * 4, j = (y*W + x) * 4, a = px[i+3]; if (a) { for (let c = 0; c < 3; c++) o[j+c] = px[i+c] * 255 / a; o[j+3] = a; } }
  c.getContext("2d").putImageData(img, 0, 0); return c;
}

setGrain(grain); buildBrush(); setSurface();
return {
  undo, toCanvas, buildBrush, setSurface, wake, resize, dip: dipBrush,
  // A stroke. x and y are painting pixels, p is pressure, t milliseconds, tilt { amount, dir } or null.
  down(x, y, p, t, mouse, tilt) { if (stroke) finish(t); begin(x, y, p, t, mouse, tilt); wake(); },
  move(x, y, p, t, tilt) { if (stroke) extend(x, y, p, t, tilt); },
  up(t) { finish(t); wake(); },
  clear() { remember(); falling.length = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, doc.fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); stopFlow(); wake(); },
  dryNow() { land(Infinity); flush(); dryAt = clock(); stopFlow(); wake(); },
  rewet() { flowFrom = clock(); },
  resting: () => !scheduled,
};
}
