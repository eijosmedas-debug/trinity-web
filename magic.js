/* Light, sparks, smoke, fire and shockwaves, drawn by the graphics card on one layer above the
   table. Everything is a square that a small program paints as one of the KINDS below.
   TrinityMagic.cast({...}) puts one on screen; the recipes further down (lay, wave, blow ...)
   build whole effects from them. The language is art deco, as on the cards: fine gold lines,
   nested diamonds, stepped frames, rods and fans. The shockwave (ring) is kept for a few moments. Without WebGL 2 nothing is drawn and the game goes on. */
(() => {
const KINDS = ['glow', 'spark', 'smoke', 'ring', 'fan', 'rays', 'flare', 'flame', 'beam', 'slash', 'cracks', 'shard', 'paper', 'bolt', 'edge', 'dust', 'frame', 'diamond', 'sheen', 'chevrons', 'rods', 'scales', 'leaf', 'water'];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i])), STRIDE = 16, MAX = 4000;

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner; layout(location=1) in vec4 box; layout(location=2) in vec4 info; layout(location=3) in vec4 one; layout(location=4) in vec4 two;
uniform vec2 size; out vec2 p; flat out vec4 v; flat out vec4 c1; flat out vec4 c2; flat out vec2 px;
void main(){ p = corner; v = info; c1 = one; c2 = two; px = box.zw;
  float s = sin(info.x), c = cos(info.x); vec2 q = corner * box.zw * .5; q = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + box.xy;
  gl_Position = vec4(q / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 p; flat in vec4 v; flat in vec4 c1; flat in vec4 c2; flat in vec2 px; uniform float time; out vec4 color;
float hash(vec2 a){ vec3 q = fract(vec3(a.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash2(vec2 a){ return vec2(hash(a), hash(a + 71.7)); }
float noise(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 a){ float s = 0., g = .5; for(int i = 0; i < 4; i++){ s += g * noise(a); a = mat2(1.6, 1.2, -1.2, 1.6) * a + 3.1; g *= .5; } return s; }
mat2 turn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
void main(){
  int kind = int(v.y + .5); float q = v.z, seed = v.w * 97., d = length(p), a = c1.a; vec3 hot = c1.rgb, cool = c2.rgb, light = vec3(0); float cover = 0., one = 2. / max(px.x, 1.);
  if (kind == 0) {                                   // glow: a soft light with a hot heart
    float g = exp(-d * d * 4.6) * smoothstep(1., .6, d), core = exp(-d * d * 46.); light = hot * g + mix(hot, vec3(1), .85) * core;
  } else if (kind == 1) {                            // spark: a hot head and a thinning tail
    float x = p.x * .5 + .5, w = .1 + .62 * x * x, y = abs(p.y) / w, s = exp(-y * y * 4.) * smoothstep(0., .5, x) * smoothstep(1., .86, x);
    light = mix(cool, hot, x) * s + vec3(1) * exp(-y * y * 26.) * smoothstep(.45, .95, x) * smoothstep(1., .9, x) * (1. - q * .7);
  } else if (kind == 2) {                            // smoke: billows, lit from above, that tear apart as they age
    vec2 u = turn(seed + q * .8) * p; float n = fbm(u * 1.7 + seed), m = fbm(u * 1.7 + seed + n * 1.4 + vec2(0, -q * .7)), k = smoothstep(1., .1, d + (m - .5) * 1.25) * smoothstep(1., .72, d);
    float top = fbm(u * 1.7 + seed + n * 1.4 + turn(seed + q * .8) * vec2(0, -.17)); cover = k * smoothstep(q * .75 - .1, q * .75 + .3, m) ; light = mix(cool, hot, clamp(.5 + (m - top) * 3.2, 0., 1.));
  } else if (kind == 3) {                            // ring: a shockwave with a torn trailing edge
    vec2 u = p / max(d, .001); float n = fbm(u * 3.2 + seed), f = fbm(u * 11. + seed + q * 2.), R = .9 + (n - .5) * .05 * (1. - q), e = d - R, w = max(.012, .035 * (1. - q));
    float front = exp(-e * e / (w * w)), tail = smoothstep(-.5 * (1. - q * .55), 0., e) * step(e, 0.) * (.25 + f * 1.1); light = mix(hot, vec3(1), .75) * front * (.65 + f * .7) + hot * pow(tail, 1.9) * .75 + hot * exp(-abs(e) * 14.) * .22; light *= smoothstep(1., .95, d);
  } else if (kind == 4) {                            // fan: a sunburst of fine straight rays in stepped lengths
    float n = 40., ang = atan(p.y, p.x) / 6.28318 * n, id = floor(ang + .5), off = abs(ang - id) / n * 6.28318 * d, m = mod(id + n * 4., 4.), len = m < .5 ? .95 : m > 1.5 && m < 2.5 ? .74 : .55;
    float on = 1. - pow(1. - min(1., q * 2.6), 3.), reach = mix(.2, len, on), w = one * .9 + (m < .5 ? .011 : .005) * d, l = smoothstep(w * 1.5, w * .4, off) * smoothstep(.2, .3, d) * smoothstep(reach, reach - .02, d);
    vec2 t = vec2(d - reach, off); float tip = m < .5 ? smoothstep(.03, .018, abs(t.x) + t.y * 1.6) : 0.; light = mix(cool, hot, d) * l * (.45 + .55 * d) + mix(hot, vec3(1), .6) * tip * on;
  } else if (kind == 5) {                            // rays: shafts of light around a point
    vec2 u = p / max(d, .001), z = turn(time * .1 + seed) * u, y = turn(-time * .14 + seed) * u; float n = noise(z * 5.5 + seed) * noise(y * 8. + seed * 2.), s = pow(smoothstep(.12, .62, n), 1.3);
    light = mix(cool, hot, exp(-d * 2.)) * s * exp(-d * 1.9) * smoothstep(1., .55, d) * 1.7 + hot * exp(-d * 7.) * .5;
  } else if (kind == 6) {                            // flare: a star glint
    float h = exp(-abs(p.y) * 70.) * exp(-abs(p.x) * 3.4) * smoothstep(1., .6, abs(p.x)), t = exp(-abs(p.x) * 90.) * exp(-abs(p.y) * 6.5), g = exp(-d * d * 60.);
    light = mix(hot, vec3(1), .5) * (h + t) + hot * exp(-d * 9.) * .5 + vec3(1) * g;
  } else if (kind == 7) {                            // flame: licks upwards from the bottom of the square
    float y = 1. - (p.y * .5 + .5), n = fbm(vec2(p.x * 1.5 + seed, y * -1.3 + p.y * .9 + q * 3.2 + seed)), wide = (1. - y) * .95 + .05, s = smoothstep(wide, wide * .15, abs(p.x + (n - .5) * .9 * y) ) * smoothstep(0., .1, y);
    float f = s * smoothstep(y * .95 + q * .25, y * .95 + q * .25 - .55, 1. - n); f = clamp(s * (1.25 - y * 1.1 - q * .35) - (n - .42) * 1.5 * (y + .25), 0., 1.);
    light = mix(cool, hot, smoothstep(.08, .55, f)) * smoothstep(.0, .35, f) + vec3(1, .95, .75) * smoothstep(.55, 1., f) * .75; f *= 1.; float rim = smoothstep(1., .8, abs(p.x)) * smoothstep(-1., -.6, p.y); light *= rim; cover = f * .25 * rim;
  } else if (kind == 8) {                            // beam: a column of light that shoots out along x
    float x = p.x * .5 + .5, len = px.x / px.y, out_ = min(1., q * 7.), n = fbm(vec2(x * len * 1.6 - time * 7., p.y * 2.2 + seed)), y = abs(p.y + (n - .5) * .22), w = .62 * smoothstep(0., .035, x) * (1. - smoothstep(.78, 1., q)) * min(1., q * 9.);
    float core = smoothstep(w * .5, w * .08, y) * (.75 + n * .5), sheath = exp(-pow(y / max(w, .001), 2.) * 2.6) * (.55 + n * .9), head = smoothstep(out_, out_ - .04, x); light = (mix(cool, hot, sheath) * sheath * 1.15 + vec3(1, .99, .94) * core) * head * smoothstep(1., .75, abs(p.y));
  } else if (kind == 9) {                            // slash: a crescent that sweeps past and tears
    vec2 u = vec2(p.x, p.y + .62); float r = length(u), t = atan(u.x, u.y) / 1.05, head = mix(-1.05, 1.15, smoothstep(0., .34, q)), w = .52 * (1. - t * t) * smoothstep(-1.1, .5, t + .7 * (1. - q)), e = (r - 1.12), n = fbm(vec2(t * 3. + seed, r * 13.));
    float in_ = step(abs(t), 1.) * smoothstep(head + .02, head - .08, t), body = smoothstep(-w, 0., e) * smoothstep(.02, 0., e), tear = smoothstep(q * 1.15 - .25, q * 1.15 + .12, n + .25 * (t + 1.) * .5);
    light = (mix(cool, hot, body) * body * body + vec3(1) * smoothstep(-w * .4, 0., e) * smoothstep(.02, 0., e)) * in_ * tear + hot * exp(-abs(e) * 16.) * .3 * in_ * (1. - q);
  } else if (kind == 10) {                           // cracks: broken ground with light in it
    vec2 u = p * 4.2 + seed, i = floor(u), f = fract(u); u += (noise(u * 2.) - .5) * .5; i = floor(u); f = fract(u); float m1 = 9.; vec2 mr, mg;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + hash2(i + g) - f; float e = dot(r, r); if (e < m1) { m1 = e; mr = r; mg = g; } }
    float e2 = 9.; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = mg + vec2(x, y), r = g + hash2(i + g) - f; if (dot(mr - r, mr - r) > .00001) e2 = min(e2, dot(.5 * (mr + r), normalize(r - mr))); }
    float reach = smoothstep(0., .16, q), near = smoothstep(reach, reach * .25, d + (noise(p * 5. + seed) - .5) * .5), w = .055 * near; cover = smoothstep(w, w * .4, e2) * near * .85; light = vec3(.03, .015, .04) * cover + (hot * smoothstep(w * .8, 0., e2) + hot * exp(-e2 * 13.) * .3) * near * (1. - smoothstep(.25, .95, q)) * 1.3;
  } else if (kind == 11) {                           // shard: a chip of ice, glass or stone
    vec2 A = vec2(-.85, .5 - hash(vec2(seed, 1.)) * .5), B = vec2(.9 - hash(vec2(seed, 2.)) * .3, .1 + .5 * hash(vec2(seed, 3.))), C = vec2(.2 - .7 * hash(vec2(seed, 4.)), -.85);
    #define SIDE(a, b) ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x))
    float s1 = SIDE(A, B), s2 = SIDE(B, C), s3 = SIDE(C, A), in_ = max(smoothstep(0., .06, min(-s1, min(-s2, -s3))), smoothstep(0., .06, min(s1, min(s2, s3)))); vec2 mid = (A + B + C) / 3.; float side = step(0., SIDE(mid, C)), glint = pow(max(0., sin(v.x * 3. + seed)), 9.);
    cover = in_ * mix(.55, .95, c2.a < .5 ? 1. : 0.); light = mix(cool, hot, side * .75 + .25 * (p.y * -.5 + .5)) * cover + vec3(1) * in_ * glint * .8;
  } else if (kind == 12) {                           // paper: confetti that flips as it falls
    float f = cos(time * (5. + hash(vec2(seed)) * 6.) + seed), w = max(.08, abs(f)); vec2 u = vec2(p.x, p.y / w); cover = smoothstep(1., .9, max(abs(u.x), abs(u.y))); light = mix(hot * (.55 + .45 * abs(f)), vec3(1), pow(abs(f), 14.) * .55) * cover * (f < 0. ? .72 : 1.);
  } else if (kind == 13) {                           // bolt: lightning along x, that jumps
    float s = floor(time * 26.) + seed, env = 1. - p.x * p.x, y = p.y - (noise(vec2(p.x * 3.2 + s * 7.3, s)) - .5) * 1.25 * env - (noise(vec2(p.x * 11. + s * 3.1, s)) - .5) * .5 * env, k = abs(y); light = vec3(1) * exp(-k * k * 2600.) + hot * exp(-k * 17.) * .9; light *= smoothstep(1., .94, abs(p.x)) * (.55 + .45 * hash(vec2(s)));
  } else if (kind == 14) {                           // edge: light pressing in from the borders of the screen
    float e = pow(smoothstep(.7, 1.5, length(p)), 1.5) * .8; light = hot * e * (.8 + .4 * fbm(p * 2.4 + seed + q));
  } else if (kind == 16) {                           // frame: two fine lines with stepped corners, drawn from the middle of the short sides
    vec2 P = abs(p) * px * .5, H = px * .5 - 5.; float st = min(H.x, H.y) * .13, on = 1. - pow(1. - min(1., q * 2.4), 2.);
    #define BOX(b) (length(max(P - (b), 0.)) + min(max(P.x - (b).x, P.y - (b).y), 0.))
    float e = min(BOX(H - vec2(st, 0.)), BOX(H - vec2(0., st))), f = min(BOX(H - vec2(st + 6., 6.)), BOX(H - vec2(6., st + 6.)));
    float s = (P.x / H.x + 1. - P.y / H.y) * .5, shown = smoothstep(on + .01, on - .04, s); light = (hot * smoothstep(1.7, .5, abs(e)) + cool * .6 * smoothstep(1.2, .3, abs(f)) + hot * .2 * exp(-abs(e) * .22)) * shown + vec3(1) * smoothstep(1.7, .5, abs(e)) * exp(-pow((s - on) * 16., 2.)) * (1. - on);
  } else if (kind == 17) {                           // diamond: nested diamonds, as on the back of the cards
    float e = abs(p.x) + abs(p.y), on = 1. - pow(1. - min(1., q * 2.2), 3.), w = one * 1.6 + .006;
    for (int i = 0; i < 3; i++) { float r = (.94 - float(i) * .24) * mix(.35, 1., clamp(on * 1.5 - float(i) * .25, 0., 1.)); light += mix(hot, cool, float(i) * .35) * smoothstep(w * (1.8 - float(i) * .3), w * .5, abs(e - r)); } light += mix(hot, vec3(1), .4) * smoothstep(.17, .13, e) * on + hot * .1 * smoothstep(.94, .3, e);
  } else if (kind == 18) {                           // sheen: light running over polished gold
    float u = p.x + p.y * .42, at = mix(-1.7, 1.7, q), b = u - at, m = smoothstep(1., .985, abs(p.x)) * smoothstep(1., .99, abs(p.y)); light = (mix(hot, vec3(1), .5) * exp(-b * b * 34.) * .75 + hot * exp(-(b + .42) * (b + .42) * 260.) * .7) * m;
  } else if (kind == 19) {                           // chevrons: a row of arrows moving along x
    float len = px.x / px.y, u = p.x * len, f = fract((u + abs(p.y) * .75) * .8 - q * 2.2), l = smoothstep(.0, .07, f) * smoothstep(.27, .2, f), thin = smoothstep(.36, .39, f) * smoothstep(.45, .42, f); light = (hot * l + cool * thin * .8) * smoothstep(.92, .86, abs(p.y)) * smoothstep(1., .35, abs(p.x)) * smoothstep(q * 3.4 - 1., q * 3.4 - 1.4, p.x - .01);
  } else if (kind == 20) {                           // rods: slender bars that rise in steps, tallest in the middle
    float n = 6., c = p.x * n, id = floor(c + .5), k = abs(id) / n, h = (1. - k * .82) * (1. - pow(1. - clamp(q * 2.6 - k * .5, 0., 1.), 3.)), y = .5 - p.y * .5, off = abs(c - id) / n, w = one * .8 + .008; if (abs(id) > 5.5) h = 0.;
    light = (mix(cool, hot, y / max(h, .01)) * smoothstep(w * 1.7, w * .5, off) * step(y, h) * (.3 + .7 * y / max(h, .01)) + mix(hot, vec3(1), .5) * smoothstep(.042, .024, off * 1.2 + abs(y - h) * px.y / px.x)) * step(.02, h);
  } else if (kind == 21) {                           // scales: a pattern of fans that rolls out from the middle
    vec2 P = p * px * .5; float s = 62., on = 1. - pow(1. - q, 1.7), l = 0.; bool hit = false;
    float r0 = floor(P.y / (s * .25)); for (int i = 4; i >= 0; i--) { if (hit) break; float r = r0 + float(i), o = mod(r, 2.) * .5; vec2 b = vec2((floor(P.x / s - o) + .5 + o) * s, r * s * .25 + s * .02); if (P.y > b.y) continue; float e = length(P - b); if (e < s * .5) { hit = true; for (int j = 0; j < 3; j++) l += smoothstep(1.5, .4, abs(e - s * (.485 - float(j) * .13))) * (1. - float(j) * .28); } }
    float band = smoothstep(on, on - .05, d) * smoothstep(on - .5, on - .08, d); light = mix(cool, hot, band) * l * band + hot * exp(-pow((d - on) * 90., 2.)) * .8; light *= smoothstep(1., .94, d);
  } else if (kind == 22) {                           // leaf: a flake of gold leaf, turning
    float f = cos(time * (3. + hash(vec2(seed)) * 4.) + seed), e = abs(p.x) / max(.12, abs(f)) + abs(p.y); cover = smoothstep(1., .82, e); light = mix(cool, hot, .5 + .5 * f) * cover + vec3(1, .97, .86) * pow(abs(f), 12.) * cover * .7;
  } else if (kind == 23) {                           // water: the wake of something drawn through a still surface, from left to right
    vec2 P = p * px * .5, dx = vec2(1.6, 0.); float M = px.y * .5, L = px.x * .5 - M, h[3]; h[0] = h[1] = h[2] = 0.;
    for (int i = 0; i < 14; i++) {
      float u = (float(i) + .5) / 14., age = q - u * .46; if (age < 0.) break;
      vec2 at = vec2(mix(-L, L, u), -sin(u * 3.1416) * M * .16); float far = age * M * 1.75, wide = 13. + age * 46., strong = exp(-age * 3.4) * smoothstep(0., .035, age);
      for (int j = 0; j < 3; j++) { float e = length(P + (j == 1 ? dx.xy : j == 2 ? dx.yx : vec2(0.)) - at) - far; h[j] += cos(e * .21) * exp(-e * e / (wide * wide)) * strong; }
    }
    vec2 slope = vec2(h[1] - h[0], h[2] - h[0]) / 1.6; vec3 n = normalize(vec3(-slope * 5.5, 1.)); float shine = pow(max(0., dot(n, normalize(vec3(-.42, -.62, .8)))), 34.), flat_ = pow(.8 / length(vec3(.42, .62, .8)), 34.);
    float edge = smoothstep(1., .7, abs(p.y)) * smoothstep(1., 1. - .5 * px.y / px.x, abs(p.x)), wet = clamp(abs(h[0]) * .9 + length(slope) * 5., 0., 1.);
    light = (vec3(1) * max(0., shine - flat_) * .95 + hot * max(0., h[0]) * .26 + cool * wet * .3) * edge; cover = (clamp(-h[0], 0., 1.) * .42 + wet * .1) * edge;
  } else {                                           // dust: a low cloud that rolls outwards
    vec2 u = p / max(d, .001); float n = fbm(p * 2.6 + seed), m = fbm(u * 3. + seed), R = .72 + (m - .5) * .3; cover = exp(-pow((d - R) / (.2 + .1 * q), 2.)) * smoothstep(q * .7, q * .7 + .4, n + .12) * smoothstep(1., .82, d); light = mix(cool, hot, n);
  }
  float add = c2.a; if (add >= .5) color = vec4(light * a * (kind == 2 ? cover : 1.), cover * a); else { if (kind == 2 || kind == 15) light *= cover; color = vec4(light, max(cover, kind == 11 || kind == 12 || kind == 10 ? 0. : 0.)) * a; }
}`;

let gl = null, canvas = null, uni = null, buffer = null, data = null, list = [], running = false, last = 0, W = 0, H = 0, broken = false, clock = 0;
const api = { slow: () => 1, still: () => false, get count() { return list.length; }, KINDS };
const R = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;
const seen = {}, rgb = c => seen[c] ??= Array.isArray(c) ? c : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

function begin() {
  if (gl || broken) return !!gl;
  canvas = document.getElementById('magic');
  gl = canvas?.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { broken = true; return false; }
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); broken = true; gl = null; return false; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program); gl.useProgram(program);
  uni = { size: gl.getUniformLocation(program, 'size'), time: gl.getUniformLocation(program, 'time') };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  data = new Float32Array(MAX * STRIDE); buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);      // light adds to the page, smoke covers it
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; broken = true; list = []; });
  return true;
}
function fit() {
  const k = Math.min(innerWidth < 760 ? 1.5 : 1.35, devicePixelRatio || 1), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
  W = innerWidth; H = innerHeight;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
}
function frame(now) {
  if (!gl) { running = false; return; }
  const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now; clock += dt;
  fit();
  let n = 0, keep = 0;
  for (const o of list) {
    o.t += dt;
    if (o.t >= o.life) { continue; }
    list[keep++] = o;
    if (o.t < 0) continue;
    const q = o.t / o.life, was = [o.x, o.y];
    if (o.goal) { const s = o.ease === 'in' ? q * q : q * q * (3 - 2 * q), r = 1 - s; o.x = r * r * o.from.x + 2 * s * r * o.via.x + s * s * o.goal.x; o.y = r * r * o.from.y + 2 * s * r * o.via.y + s * s * o.goal.y; if (o.face) o.rot = Math.atan2(o.y - was[1], o.x - was[0]); }
    else if (o.vx || o.vy || o.fall) { const d = Math.exp(-o.drag * dt); o.vx *= d; o.vy = o.vy * d + o.fall * dt; if (o.flutter && o.vy > o.flutter) o.vy = o.flutter; o.x += (o.vx + (o.flutter ? Math.sin(clock * 3 + o.seed * 40) * 42 : 0)) * dt; o.y += o.vy * dt; if (o.face) o.rot = Math.atan2(o.vy, o.vx); }
    o.rot += o.spin * dt;
    if (n >= MAX) continue;
    const grow = o.s0 + (o.s1 - o.s0) * (1 - (1 - q) ** o.pow), a = o.a * Math.min(1, o.in ? q / o.in : 1) * Math.min(1, o.out ? (1 - q) / o.out : 1), at = n++ * STRIDE;
    let w = o.w * grow; const h = o.h * grow;
    if (o.stretch) w = Math.max(h * 1.3, Math.hypot(o.vx, o.vy) * o.stretch * grow);
    data[at] = o.x; data[at + 1] = o.y; data[at + 2] = w; data[at + 3] = h; data[at + 4] = o.rot; data[at + 5] = o.kind; data[at + 6] = o.hold ? Math.min(q, o.hold) : q; data[at + 7] = o.seed;
    data[at + 8] = o.c[0]; data[at + 9] = o.c[1]; data[at + 10] = o.c[2]; data[at + 11] = a; data[at + 12] = o.c2[0]; data[at + 13] = o.c2[1]; data[at + 14] = o.c2[2]; data[at + 15] = o.add;
  }
  list.length = keep;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (n) { gl.uniform2f(uni.size, W, H); gl.uniform1f(uni.time, clock); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * STRIDE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
  if (list.length) requestAnimationFrame(frame); else { running = false; canvas.style.display = 'none'; }
}
const COVERS = new Set(['smoke', 'shard', 'paper', 'dust', 'cracks', 'leaf']);
/* k: what kind. x, y, w, h, rot; vx, vy, drag, fall, spin; or goal {x, y} and via {x, y} for a curved
   way. life, delay in ms (stretched with the speed of the game unless raw). s0 to s1: size over
   its life, pow: how early it grows. in, out: share of its life it fades. c, c2: colours. */
function cast(o) {
  if (api.still() || !begin()) return null;
  const T = o.raw ? 1 : api.slow(), v = { x: 0, y: 0, w: 40, rot: 0, spin: 0, vx: 0, vy: 0, drag: 0, fall: 0, a: 1, s0: 1, s1: 1, pow: 2, in: .06, out: .4, c: '#ffd98a', ...o };
  v.h ??= v.w; v.kind = K[v.k]; v.c2 = rgb(v.c2 || v.c); v.c = rgb(v.c); v.add ??= COVERS.has(v.k) ? 0 : 1; v.seed ??= Math.random();
  v.life = Math.max(.03, (o.life ?? 600) / 1000 * T); v.t = -(o.delay || 0) / 1000 * T; v.vx /= T; v.vy /= T; v.fall /= T * T; v.drag /= T; v.spin /= T;
  if (v.goal) { v.from ??= { x: v.x, y: v.y }; v.via ??= { x: (v.from.x + v.goal.x) / 2, y: (v.from.y + v.goal.y) / 2 }; }
  list.push(v);
  if (!running) { running = true; canvas.style.display = ''; last = performance.now(); requestAnimationFrame(frame); }
  return v;
}
/* Many at once, thrown out from a point. way and wide: direction and spread (whole circle: TAU). */
function spray(n, o) {
  if (api.still() || !begin()) return;
  if (innerWidth < 760) n = Math.ceil(n * .65);
  for (let i = 0; i < n; i++) {
    const a = (o.way ?? 0) + R(-.5, .5) * (o.wide ?? TAU), v = R(...o.speed), pick = x => Array.isArray(x) && typeof x[0] === 'number' ? R(...x) : x, w = pick(o.size);
    cast({ ...o, x: o.x + (o.dx ? R(-o.dx, o.dx) : 0), y: o.y + (o.dy ? R(-o.dy, o.dy) : 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), w, h: o.k === 'spark' ? w : undefined, life: pick(o.life), delay: pick(o.delay ?? 0), c: Array.isArray(o.cs) ? o.cs[i % o.cs.length] : o.c, rot: R(0, TAU), spin: o.spin ? R(-o.spin, o.spin) : 0 });
  }
}
/* Draw one unseen speck of every kind, so that the first real effect does not stutter. */
function warm() { if (api.still() || !begin()) return false; KINDS.forEach((k, i) => cast({ k, raw: 1, x: 4 + i, y: 4, w: 3, a: .004, life: 260 })); return true; }
Object.assign(api, { cast, spray, clear() { list = []; }, warm });

/* ---------- recipes ---------- */
const GOLD = '#ffcf6b', AMBER = '#ff8f2e', small = () => innerWidth < 760 ? .66 : 1;
const sparks = (x, y, n, c, o = {}) => spray(n, { k: 'spark', x, y, size: [4, 9], speed: [160, 820], stretch: .055, face: 1, drag: 3.4, fall: 520, life: [240, 640], c, c2: c, in: 0, out: .5, ...o });
const shock = (x, y, size, c, o = {}) => cast({ k: 'ring', x, y, w: size, s0: .08, s1: 1, pow: 3, life: 620, c, in: 0, out: .75, ...o });
const flash = (x, y, size, c, o = {}) => { cast({ k: 'glow', x, y, w: size, s0: .7, s1: 1.15, life: 260, c, in: 0, out: .9, ...o }); };
const dust = (x, y, size, o = {}) => cast({ k: 'dust', x, y, w: size, s0: .35, s1: 1, pow: 2.6, life: 900, c: '#cbb7bd', c2: '#5c4656', a: .5, in: .04, out: .6, ...o });
const motes = (x, y, n, c, o = {}) => spray(n, { k: 'glow', x, y, size: [5, 13], speed: [15, 90], up: 30, drag: .8, fall: -30, life: [600, 1500], c, in: .2, out: .6, ...o });
Object.assign(api, { sparks, shock, flash, dust, motes, small,
  leaves(x, y, n, c = GOLD, o = {}) { spray(n, { k: 'leaf', x, y, size: [5, 11], speed: [70, 330], up: 60, drag: 2.2, fall: 240, flutter: 90, life: [600, 1300], c, c2: '#6b4a1c', in: .05, out: .5, ...o }); },
  /* A line of arrows from one point towards another. */
  arrows(x0, y0, x1, y1, h, c = GOLD, o = {}) { cast({ k: 'chevrons', x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.hypot(x1 - x0, y1 - y0), h, rot: Math.atan2(y1 - y0, x1 - x0), life: 1080, c, c2: '#8a5f22', in: .1, out: .35, ...o }); },
  /* Something unseen is drawn through water from one point to another. h: how far its waves reach. */
  wake(x0, y0, x1, y1, h, life = 2100, o = {}) { cast({ k: 'water', x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.hypot(x1 - x0, y1 - y0) + 2 * h, h: 2 * h, rot: Math.atan2(y1 - y0, x1 - x0), life, c: '#a9dcec', c2: '#2b7391', in: 0, out: .3, ...o }); },
  /* A card comes to rest on a pile: every number has a flourish of its own.
     n: the number, h: height of the card, c: its colour, count: how many were played together. */
  lay(n, x, y, h, c, count = 1) {
    const w = h * .64, more = Math.min(3, count - 1), line = (k, o) => cast({ k, x, y, c, c2: GOLD, in: .04, out: .45, ...o, life: (o.life ?? 760) * 1.5, delay: (o.delay ?? 0) * 1.5 }), frame = (s0, s1, o) => line('frame', { w: w + 16, h: h + 16, s0, s1, pow: 3, ...o });
    api.land(x, y, h);
    if (n === 3 || n === 4 || n === 7) return;      // these just land: what they do is shown right after
    [
      () => line('diamond', { w: h * 2.3, s0: 1.25, s1: .72, life: 820 }),                                                             // 0 closes in on somebody
      () => {},                                                                                                                         // 1 the water speaks for itself
      () => { for (const s of [-1, 1]) api.arrows(x, y + s * h * .56, x, y + s * h * 1.35, w * .56, c); },                             // 2 up and down
      null,
      null,
      () => { frame(1, 1.08, { c: '#ffb04a' }); api.leaves(x, y - h * .3, 8, '#ff9a3a', { way: -Math.PI / 2, wide: 1.4, speed: [90, 300], fall: -30 }); },      // 5 embers
      () => line('fan', { w: h * 2.7, life: 900 }),                                                                                       // 6 the sun
      null,
      () => { frame(1.55, 1, { life: 620 }); frame(1.9, 1, { life: 720, a: .5 }); },                                                      // 8 a gate that closes
      () => ['#ff9a3a', '#59c2ff', '#4fe07a', '#ff5a86'].forEach((s, i) => line('sheen', { w, h, c: s, life: 520, delay: i * 95, in: 0, out: .1 })),      // 9 every colour runs over it
      () => { api.arrows(x - w * 1.2, y - h * .64, x + w * 1.2, y - h * .64, h * .24, c); api.arrows(x + w * 1.2, y + h * .64, x - w * 1.2, y + h * .64, h * .24, c); },      // 10 there and back
      () => { line('diamond', { w: h * 2.1, s0: .5, s1: 1 }); line('fan', { w: h * 2.9, a: .55 }); },                                   // 11
    ][n]?.();
    for (let i = 0; i < more; i++) frame(1, 1.22 + i * .2, { delay: 90 + i * 90, a: .7 - i * .15 });
    api.leaves(x, y, 3 + 4 * more, c);
    if (n === 11 && count > 1) { shock(x, y, h * 3, GOLD, { a: .9 }); flash(x, y, h * 2.4, GOLD, { a: .6 }); }
  },
  land(x, y, h) { dust(x, y, h * 1.7, { a: .22, life: 600 }); },
  /* The light a moving card leaves behind, one stretch of its way. */
  trail(x0, y0, x1, y1, w, c, a = .3) { const d = Math.hypot(x1 - x0, y1 - y0); if (d < 3) return; cast({ k: 'glow', raw: 1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: d + w * 1.5, h: w * 1.15, rot: Math.atan2(y1 - y0, x1 - x0), life: 260, s1: .55, a: a * Math.min(1, d / 26), c, in: 0, out: 1 }); if (Math.random() < d / 130) cast({ k: 'spark', x: x1 + R(-.3, .3) * w, y: y1 + R(-.4, .4) * w, w: 5, vx: (x1 - x0) * 3 + R(-50, 50), vy: (y1 - y0) * 3 + R(-50, 50), face: 1, stretch: .06, drag: 3, life: R(200, 420), c }); },
  /* A soft light behind something that happens. */
  aura(x, y, size, c, o = {}) { cast({ k: 'glow', x, y, w: size * 1.3, life: 1400, c, in: .2, out: .5, ...o, a: .3 }); },
  /* The chosen colour rolls out over the table as a pattern of fans behind one fine edge. */
  wave(x, y, far, c) {
    const s = small(); flash(x, y, 460 * s, c, { life: 420, a: .6 });
    cast({ k: 'diamond', x, y, w: 520 * s, s0: .4, s1: 1, pow: 3, life: 1100, c, c2: GOLD, in: 0, out: .5 }); cast({ k: 'fan', x, y, w: 900 * s, life: 1300, c: GOLD, c2: c, a: .55, in: .05, out: .5 });
    cast({ k: 'scales', x, y, w: far * 2.1, life: 1900, c, c2: GOLD, a: .5, in: 0, out: .35 }); api.leaves(x, y, 30, c, { speed: [160, 900], drag: 1.6 });
  },
  /* A hard blow, for the few things that land with force. wave: with the shockwave. */
  blow(x, y, size, c, { smoke = 0, cracks = 1, n = 40, wave = true } = {}) {
    flash(x, y, size * 1.5, '#ffffff', { life: 170 }); flash(x, y, size * 2.2, c, { life: 380 }); if (wave) shock(x, y, size * 2.5, c); dust(x, y, size * 2.3, { life: 1100 });
    cast({ k: 'flare', x, y, w: size * 3.4, h: size * 1.3, life: 360, c, in: 0, out: .9 }); if (cracks) cast({ k: 'cracks', x, y, w: size * 2.3, life: 1700, c, a: .95, out: .4 });
    sparks(x, y, n, c, { speed: [220, 1300], life: [260, 820] }); if (smoke) spray(smoke, { k: 'smoke', x, y, size: [size * .35, size * .75], speed: [40, 420], drag: 2.4, up: 20, s0: .5, s1: 1.4, life: [700, 1500], c: '#8d7f92', c2: '#1b1220', a: .6, in: .05, out: .6 });
  },
  shards(x, y, n, c, c2, o = {}) { spray(n, { k: 'shard', x, y, size: [8, 30], speed: [120, 900], up: 120, drag: 1.4, fall: 900, spin: 9, life: [500, 1200], c, c2, a: .95, in: 0, out: .35, ...o }); },
  confetti(x, y, n, way, power = 1) { spray(n, { k: 'paper', x, y, size: [8, 15], way, wide: 1, speed: [500 * power, 1750 * power], drag: 1.5, fall: 900, flutter: 170, spin: 5, life: [2200, 4200], cs: ['#ffcf5a', '#ffe9ad', '#ec4f7c', '#4fc3f7', '#45c96a', '#ff8f3a', '#ffffff'], in: 0, out: .15 }); },
});
window.TrinityMagic = api;
})();
