/* The shop's packs and boxes as real 3D objects: they turn in the light, can be spun with a finger or the
   mouse, and open with light pouring out and the cards flying to their places.
   const s = TrinityOpen3D(canvas, 'pack' | 'box' | 'premium'); await s.ready; await s.open(places); s.stop();
   Gives null where the browser cannot draw in 3D. */
window.TrinityOpen3D = (canvas, kind) => {
'use strict';
const gl = ['webgl2', 'webgl'].reduce((g, k) => g || canvas.getContext(k, { alpha: true, premultipliedAlpha: true, antialias: true }), null);
if (!gl) return null;
// Smaller copies of each picture, so thin gold lines stay whole at a distance and at a slant.
const fine = !!gl.generateMipmap && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext, sharp = gl.getExtension('EXT_texture_filter_anisotropic');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, into = k => k * k * k, spring = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const R = (a, b) => a + Math.random() * (b - a);

/* ---------- matrices, column by column ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const at = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), size = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
const rx = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const ry = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const rz = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const all = (...m) => m.reduce(mul), spot = (m, x, y, z) => [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]);

/* ---------- shaders ---------- */
const program = (v, f) => {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, 'precision highp float;' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  ['p', 'n', 't'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p);
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
};
/* Paper, foil, leather and gold. A pack can be cut across the top: keep 1 is below the tear, -1 the strip above. */
const SOLID = [`attribute vec3 p, n; attribute vec2 t; uniform mat4 M, V; uniform float cut, keep, peel, mouth, split, rip; varying vec3 w, m; varying vec2 u; varying float lx;
void main() { vec3 q = p; u = t; lx = p.x;
  if (keep > .5) q.z += (p.z >= 0. ? 1. : -1.) * mouth * smoothstep(.45, 0., t.y - cut) * (1. - pow(abs(t.x * 2. - 1.), 2.5));
  if (keep < -.5) { float x = p.z >= -.001 ? t.x : 1. - t.x, k = clamp(peel * 1.7 - x, 0., 1.7); q.y += k * k * .30; q.z += k * k * .75; q.x += k * k * .12; }
  vec3 nn = n;
  if (split != 0.) {      // one half: it opens from the top, and the edge along the tear curls outwards
    float o = clamp((rip - t.y) * 1.5, 0., 1.5), near = 1. - smoothstep(0., .62, abs(p.x)), way = p.z >= 0. ? 1. : -1.;
    q.x += split * o * o * (.20 + near * .16); q.z += way * near * o * o * .26; nn = normalize(n + vec3(split * -way * near * o * .9, 0., 0.) * way);
  }
  vec4 a = M * vec4(q, 1.); w = a.xyz; m = mat3(M) * nn; gl_Position = V * a; }`,
`uniform sampler2D map; uniform vec3 eye, lampAt; uniform float cut, keep, peel, lamp, inner, foil, fade, time, round, edge, own, split, rip; varying vec3 w, m; varying vec2 u; varying float lx;
float h(float x) { return fract(sin(x * 91.7) * 4373.3); }
float g2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9173.7); }
float n2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(g2(i), g2(i + vec2(1., 0.)), k.x), mix(g2(i + vec2(0., 1.)), g2(i + 1.), k.x), k.y); }
float crease(vec2 q) { q += 1.3 * vec2(n2(q * .7 + 9.), n2(q * .7 + 31.)); return abs(n2(q) * 2. - 1.) + .5 * abs(n2(q * 2.3 + 5.) * 2. - 1.) + .22 * abs(n2(q * 5.1 + 17.) * 2. - 1.); }
void main() {
  vec4 c = texture2D(map, u); if (c.a < .5) discard;
  if (round > 0.) { vec2 d = abs(u - .5) * vec2(1., 1.55) - vec2(.5 - round, .775 - round); if (length(max(d, 0.)) > round) discard; }
  float side = gl_FrontFacing ? 1. : -1., teeth = abs(fract(u.x * 46.) - .5) * .011;
  if (foil > 0. && (u.y < .002 + teeth || u.y > .998 - teeth)) discard;
  if (keep != 0.) { float x = u.x * 30., j = cut + (mix(h(floor(x)), h(floor(x) + 1.), fract(x)) - .5) * .016 + sin(u.x * 9.) * .004; if ((u.y - j) * keep < 0.) discard; }
  float torn = 0.;
  if (split != 0.) { float y = u.y * 34., j = (mix(h(floor(y)), h(floor(y) + 1.), fract(y)) - .5) * .075 + sin(u.y * 11.) * .028 + sin(u.y * 4. + 1.) * .03, e = (lx - j) * split; if (e < 0.) discard; torn = (1. - smoothstep(.012, .030, e)) * step(u.y, rip); }
  vec3 N = normalize(m) * side, E = normalize(eye - w);
  bool lining = split != 0. && dot(normalize(m), E) * dot(N, E) < 0.;      // the silver inside of the foil, creased into flat facets
  if (lining) { vec2 q = u * vec2(5., 9.) + vec2(3.7, 1.3); float z = crease(q); vec2 g = vec2(crease(q + vec2(.03, 0.)) - z, crease(q + vec2(0., .03)) - z) / .03; N = normalize(N + vec3(-g * .42, 0.)); c.rgb = vec3(.50, .495, .48) * (.80 + .32 * z); }
  else if (foil > 0.) { float a = sin(u.x * 23. + sin(u.y * 17.) * 2.) * sin(u.y * 31. + u.x * 7.); N = normalize(N + vec3(a, sin(u.y * 41. + u.x * 13.), 0.) * .05 * foil); }
  c.rgb = mix(c.rgb, vec3(.93, .90, .84), torn);
  vec3 k = c.rgb; k *= k;                              // light is added up in linear colour
  float gold = smoothstep(.02, .30, k.r - k.b * .8), L = max(0., dot(N, normalize(vec3(-.45, .75, .8)))), L2 = max(0., dot(N, normalize(vec3(.8, .1, .55))));
  vec3 r = reflect(-E, N);
  float strip = smoothstep(.30, .55, r.x * .7 + r.y * .75) * smoothstep(1.02, .72, r.x * .7 + r.y * .75), side2 = smoothstep(.62, .95, r.x), s = pow(max(0., dot(r, normalize(vec3(-.35, .7, .75)))), 26.);
  vec3 o = k * (.55 + 1.75 * L + .45 * L2) + k * gold * (strip * 2.6 + s * 4. + side2 * 1.2) + vec3(1., .93, .82) * (strip * .05 + s * .13 + side2 * .025) * (foil + .30);
  o += mix(vec3(.10, .072, .036), vec3(.09, .36, .20), own) * pow(1. - max(0., dot(N, E)), mix(4., 2.6, own));
  vec3 to = lampAt - w; float d = dot(to, to);
  o += (k * 3. + vec3(.10, .065, .025)) * vec3(1., .76, .40) * min(lamp, 3.2) * max(.12, dot(N, normalize(to)) * .85 + .15) / (1.1 + d);
  o += vec3(1., .80, .45) * edge * (smoothstep(.40, .5, abs(u.x - .5)) + smoothstep(.44, .5, abs(u.y - .5)) + .22);
  o = mix(o, vec3(1.25, .74, .24) * (.35 + min(lamp, 3.) * .32), inner);
  gl_FragColor = vec4(sqrt(o / (1. + o * .22)) * fade, fade); }`];
/* Light that is added to what is behind it. what 0: a shaft from the opening. 1: the filled opening. 2: rays over the whole picture. */
const LIGHT = [`attribute vec3 p, n; attribute vec2 t; uniform mat4 M, V; uniform float what; varying vec2 u; void main() { u = t; gl_Position = what > 1.5 ? vec4(p.xy, 0., 1.) : V * M * vec4(p, 1.); }`,
`uniform float what, power, time, up, own; uniform vec2 from, box; varying vec2 u;
float h(float x) { return fract(sin(x * 127.1) * 43758.5); } float f(float x) { float i = floor(x), k = fract(x); k = k * k * (3. - 2. * k); return mix(h(i), h(i + 1.), k); }
float g2(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 9173.7); }
float n2(vec2 p) { vec2 i = floor(p), k = fract(p); k = k * k * (3. - 2. * k); return mix(mix(g2(i), g2(i + vec2(1., 0.)), k.x), mix(g2(i + vec2(0., 1.)), g2(i + 1.), k.x), k.y); }
void main() { float a; vec3 c = vec3(1., .74, .36);
  if (what < .5) { float y = 1. - u.y; a = pow(1. - y, 1.8) * (.35 + .65 * f(u.x * 11. + time * .7) * f(u.x * 23. - time * 1.1) * 2.) * smoothstep(0., .16, u.x) * smoothstep(1., .84, u.x); }
  else if (what < 1.5) { vec2 d = abs(u - .5) * 2.; a = 1.7 * (1. - .35 * max(d.x, d.y)); c = vec3(1., .86, .58); }
  else { vec2 q = (u - from) * box; float d = length(q); vec2 e = q / (d + .0001);      // by direction, not by angle: an angle has a seam
    float r = n2(e * 6. + time * .22 + 40.) * n2(e * 13. - time * .3 + 90.) + .55 * pow(n2(e * 24. + time * .5 + 200.), 3.);
    float cone = mix(1., smoothstep(-.25, .75, q.y / (d + .02)), up);
    a = (r * exp(-d * 1.15) * 1.5 * cone + .10 / (.05 + d * d * 2.4) * .55 + exp(-d * 1.6) * .22); a *= smoothstep(3.4, 1.2, d); c = mix(c, vec3(1., .93, .78), exp(-d * 2.6)); }
  c = mix(c, vec3(.30, 1., .60) * dot(c, vec3(.5, .4, .3)) + .12 * c, own);      // bought: the light behind it turns green
  gl_FragColor = vec4(c * a * power, 0.); }`];
const SPARK = [`attribute vec3 p, n; attribute vec2 t; uniform mat4 V; uniform vec3 from; uniform float age, spread, scale; varying float a; varying float g;
void main() { float k = age - n.x, life = 1.1 + n.y; a = k < 0. || k > life ? 0. : sin(3.1416 * pow(k / life, .55)); g = n.z;
  vec3 q = from + vec3(p.x * spread, 0., p.z * spread * .5) + vec3(p.x * 1.5, 2.2 + p.y * 2.6, p.z * 1.6 + .4) * (1. - exp(-k * 1.5)) * 1.25 - vec3(0., .55 * k * k, 0.) + vec3(sin(k * 3. + n.z * 9.) * .12, 0., 0.);
  gl_Position = V * vec4(q, 1.); gl_PointSize = scale * (.5 + t.x) * a / gl_Position.w; }`,
`varying float a; varying float g; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(1., .66, .25), vec3(1., .95, .8), g) * a * (pow(max(0., 1. - d), 2.) + smoothstep(.35, 0., d)), 0.); }`];
let solid, light, spark;
try { solid = program(...SOLID); light = program(...LIGHT); spark = program(...SPARK); } catch (e) { console.warn(e); return null; }

/* ---------- shapes: 8 numbers a corner (place, normal, picture) ---------- */
const mesh = v => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); return { b, n: v.length / 8 }; };
/* Four corners, from top left and round; flat. */
const quad = (a, b, c, d, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => {
  const e = [0, 1, 2].map(i => d[i] - a[i]), f = [0, 1, 2].map(i => c[i] - d[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, N = n.map(x => x / l), P = [a, b, c, d].map((q, i) => [...q, ...N, ...uv[i]]);
  return [...P[0], ...P[3], ...P[2], ...P[0], ...P[2], ...P[1]];
};
/* A foil bag: puffed in the middle, pressed flat at the ends, narrower between them. */
function bag(back, W = 1.56, H = 3.12) {
  const nx = 26, ny = 46, s = back ? -1 : 1, v = [];
  const point = (i, j) => { const x = i / nx, y = j / ny, k = clamp((y - .062) / .876), a = Math.sin(Math.PI * k), near = Math.min(k, 1 - k); return [(x - .5) * W * (1 - .035 * a ** .4) * s, (.5 - y) * H, s * (.19 * Math.sin(Math.PI * x) ** .6 * a ** .42 + .014 * Math.sin(x * 34) * Math.exp(-near * 16) * (k > 0 && k < 1 ? 1 : 0)) + s * .004]; };
  const normal = (i, j) => { const a = point(Math.max(0, i - 1), j), b = point(Math.min(nx, i + 1), j), c = point(i, Math.max(0, j - 1)), d = point(i, Math.min(ny, j + 1)), e = b.map((q, k) => q - a[k]), f = c.map((q, k) => q - d[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); return n.map(q => q / l); };
  const c = (i, j) => [...point(i, j), ...normal(i, j), i / nx, j / ny];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) v.push(...c(i, j), ...c(i, j + 1), ...c(i + 1, j + 1), ...c(i, j), ...c(i + 1, j + 1), ...c(i + 1, j));
  return mesh(v);
}
/* A plate with a slanted edge all round, from an outline that bulges everywhere (corners against the clock). uv: which part of the gold picture. */
const inset = (P, k) => P.map((b, i) => {
  const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length], n = (s, t) => { const x = t[0] - s[0], y = t[1] - s[1], l = Math.hypot(x, y); return [-y / l, x / l]; }, m = n(a, b), o = n(b, c), d = 1 + m[0] * o[0] + m[1] * o[1];
  return [b[0] + k * (m[0] + o[0]) / d, b[1] + k * (m[1] + o[1]) / d];
});
const GOLD = [.04, .03, .92, .44], PALE = [.56, .56, .4, .4], DARK = [.06, .56, .12, .4], DIM = [.32, .56, .12, .4];
const shade = ([x, y, w, h]) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const band = (A, a, B, b, uv) => A.flatMap((p, i) => { const j = (i + 1) % A.length; return quad([...B[i], b], [...B[j], b], [...A[j], a], [...A[i], a], shade(uv)); });
const face = (P, z, uv) => { const x0 = Math.min(...P.map(q => q[0])), x1 = Math.max(...P.map(q => q[0])), y0 = Math.min(...P.map(q => q[1])), y1 = Math.max(...P.map(q => q[1])), c = q => [...q, z, 0, 0, 1, uv[0] + uv[2] * (q[0] - x0) / (x1 - x0), uv[1] + uv[3] * (y1 - q[1]) / (y1 - y0)]; return P.slice(1, -1).flatMap((q, i) => [...c(P[0]), ...c(q), ...c(P[i + 2])]); };
/* A small round-headed nail, as a pyramid with eight sides. */
const stud = (x, y, z, r) => { const c = Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4)]); return [...band(c, z, inset(c, r * .5), z + r * .7, PALE), ...face(inset(c, r * .5), z + r * .7, PALE)]; };
const plate = (P, z0, z1, k, uv = GOLD) => { const Q = inset(P, k); return [...band(P, z0, P, z1 - k * .7, uv), ...band(P, z1 - k * .7, Q, z1, PALE), ...face(Q, z1, uv)]; };
/* A flat panel with a back and gold edges. o: its corners against the clock, z: the front. */
const board = (P, z, t, uv) => { const c = (q, s, m) => [...q, s > 0 ? z : z - t, 0, 0, s, ...m(q)]; return { front: mesh(P.slice(1, -1).flatMap((q, i) => [P[0], q, P[i + 2]]).flatMap(q => c(q, 1, uv))), rest: mesh(P.slice(1, -1).flatMap((q, i) => [P[0], P[i + 2], q]).flatMap(q => c(q, -1, uv))), edge: mesh(band(P, z - t, P, z, DIM)) }; };
const plane = (w, h) => mesh(quad([-w / 2, h / 2, 0], [w / 2, h / 2, 0], [w / 2, -h / 2, 0], [-w / 2, -h / 2, 0]));
const CARD = plane(1, 1.551), SCREEN = mesh(quad([-1, 1, 0], [1, 1, 0], [1, -1, 0], [-1, -1, 0]));
const DUST = mesh(Array.from({ length: 190 }, () => [R(-1, 1), R(-.4, 1), R(-1, 1), R(0, 2.1), R(0, 1), Math.random(), Math.random(), 0]).flat());
/* A shaft of light: four walls that widen upwards. */
const shaft = (w, d, h, k) => { const W = w * k, D = d * k, a = [[-w, d], [w, d], [w, -d], [-w, -d]].map(q => q.map(x => x / 2)), b = [[-W, D], [W, D], [W, -D], [-W, -D]].map(q => q.map(x => x / 2)); return mesh([0, 1, 2, 3].flatMap(i => { const j = (i + 1) % 4; return quad([b[i][0], h, b[i][1]], [b[j][0], h, b[j][1]], [a[j][0], 0, a[j][1]], [a[i][0], 0, a[i][1]]); })); };

/* ---------- pictures ---------- */
const maps = {};
function picture(name) {
  if (maps[name]) return maps[name];
  const t = maps[name] = gl.createTexture(), im = new Image();
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 18, 15, 255]));
  t.ready = new Promise(done => { im.onload = () => { if (!dead) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, fine ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (fine) { gl.generateMipmap(gl.TEXTURE_2D); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); } } done(); }; im.onerror = done; });
  im.src = TrinityArt3D[name];
  return t;
}

/* ---------- the three things ---------- */
const FAR = 12, TALL = 8;                       // the camera stands FAR away and sees TALL units of height at the middle
let dead = false, W = 1, H = 1, V, unit = 1, t0 = performance.now(), last = t0, opened = 0, places = null, finish = null, yaw = 0, pitch = 0, vx = 0, vy = 0, held = null, born = t0, lampAt = [0, 0, 0], lamp = 0, bought = 0, own = 0;
const use = p => { gl.useProgram(p.p); return p.u; };
const bind = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); } };
function solidly(m, M, name, o = {}) {
  const u = solid.u;
  bind(m); gl.bindTexture(gl.TEXTURE_2D, picture(name)); gl.uniformMatrix4fv(u.M, false, M);
  for (const k of ['cut', 'keep', 'peel', 'mouth', 'inner', 'foil', 'round', 'edge', 'split', 'rip']) if (u[k]) gl.uniform1f(u[k], o[k] || 0);
  gl.uniform1f(u.fade, o.fade ?? 1); gl.uniform1f(u.lamp, o.lamp ?? lamp);
  gl.drawArrays(gl.TRIANGLES, 0, m.n);
}
function glow(m, M, what, power, o = {}) {
  if (power <= 0) return;
  const u = use(light); bind(m);
  gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.M, false, M); gl.uniform1f(u.what, what); gl.uniform1f(u.power, power); gl.uniform1f(u.time, (performance.now() - t0) / 1000);
  gl.uniform1f(u.up, o.up || 0); gl.uniform1f(u.own, own); gl.uniform2f(u.from, ...(o.from || [0, 0])); gl.uniform2f(u.box, 2 * W / H, -2);
  gl.drawArrays(gl.TRIANGLES, 0, m.n);
}
const onScreen = ([x, y, z]) => { const k = FAR / (FAR - z); return [.5 + x * k / (TALL * W / H), .5 - y * k / TALL]; };

const THINGS = {
  pack: {
    wide: 3.3, tall: 3.4, tilt: .06, sway: 1, seconds: 5.1, first: 2.75, gap: .13, up: 1, stack: true,
    build() { this.front = bag(false); this.behind = bag(true); this.beam = shaft(1.25, .12, 3.4, 2.6); this.hole = mesh(quad([-.68, 0, -.10], [.68, 0, -.10], [.68, 0, .10], [-.68, 0, .10])); },
    from: i => [0, -.12, .06 - i * .014],      // the stack of cards inside, seen when the halves part
    pose(t) { const q = seg(t, 0, .45), hold = seg(t, 1.2, 1.5) * (1 - seg(t, 2.2, 2.4)); return all(at(0, -.25 * soft(q), 0), rz(Math.sin(t * 46) * (.020 * seg(t, .15, .5) * (1 - seg(t, 1.05, 1.25)) + .014 * hold)), size(1 - .06 * soft(q) - .03 * soft(hold) + .09 * out(seg(t, 2.2, 2.6)))); },
    light: t => .45 * seg(t, .5, 1.15) + .5 * seg(t, 1.5, 2.1) + .95 * out(seg(t, 2.1, 2.45)) - .95 * seg(t, 2.9, 3.7), mouth: t => [0, mix(1.22, .1, soft(seg(t, 1.5, 2.3))), 0],
    draw(G, t) {
      // First the strip along the top comes off, then both hands pull and it tears open down the middle.
      const cut = .092, peel = soft(seg(t, .5, 1.15)), open = out(seg(t, 1.1, 1.4)), o = { foil: 1, cut }, halves = [this.behind, this.front];
      if (t < 1.45) for (const m of halves) solidly(m, G, 'pack', t > .5 ? { ...o, keep: 1, mouth: .13 * open } : o);
      else if (t < 3.9) {
        const k = seg(t, 1.45, 2.3), rip = .06 + 1.45 * (.35 * k + .65 * k * k), off = seg(t, 2.2, 3.7), a = out(off);
        for (const s of [-1, 1]) { const M = all(G, at(s * (1.5 * a + 2.4 * off * off), .25 * Math.sin(Math.PI * Math.min(1, off * 1.6)) - 6.5 * off * off, .5 * a), rz(-s * (.10 * k * k + .75 * a)), ry(s * 1.0 * a)); for (const m of halves) solidly(m, M, 'pack', { ...o, keep: 1, mouth: .13, split: s, rip }); }
      }
      if (t > .5 && t < 2.6) { const k = seg(t, 1.15, 2.35), S = all(G, at(4.6 * out(k), 2.1 * k - 3.6 * k * k, 1.2 * k), rz(-3.2 * k), rx(5 * k)); for (const m of [this.front, this.behind]) solidly(m, S, 'pack', { ...o, keep: -1, peel }); }
    },
    shine(G, t, p) { const k = seg(t, 1.05, 1.35) * (1 - seg(t, 1.6, 2.2)); glow(this.hole, all(G, at(0, 1.24, 0)), 1, p * 1.2 * k); glow(this.beam, all(G, at(0, 1.2, 0)), 0, p * .8 * k); },
  },
  box: {
    wide: 5.4, tall: 5.5, low: .62, tilt: .20, sway: .62, seconds: 4.9, first: 2.0, gap: .10, up: 1, extra: 26,
    build() {
      const w = 2.12, d = 1.02, f = .92, b = 2.45, U = -1.75; this.U = U;
      const T = .055, over = (q, h) => [(q[0] + w) / (2 * w), 1 - q[1] / h];
      this.lip = board([[-w, 0], [w, 0], [w, f], [-w, f]], 0, T, q => over(q, f));
      this.walls = [1, -1].map(s => board(s > 0 ? [[-d, 0], [d, 0], [d, b], [-d, f]] : [[-d, 0], [d, 0], [d, f], [-d, b]], 0, T, q => [(s * q[0] + d) / (2 * d), 1 - q[1] / b]));      // right and left, each other's mirror image
      this.rear = mesh(quad([w, b, 0], [-w, b, 0], [-w, 0, 0], [w, 0, 0])); this.floor = mesh(quad([-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d]));
      { const P = [[-512, 0], [512, 0], [512, 344], [360, 344], [360, 404], [108, 482], [0, 600], [-108, 482], [-360, 404], [-360, 344], [-512, 344]].map(([x, y]) => [x / 512 * w, y / 640 * 2.62]), uv = q => over(q, 2.62), O = [0, .6], tri = P.map((q, i) => [O, q, P[(i + 1) % P.length]]);
        this.sign = { front: mesh(tri.flat().flatMap(q => [...q, 0, 0, 0, 1, ...uv(q)])), rest: mesh(tri.map(([a, x, y]) => [a, y, x]).flat().flatMap(q => [...q, -T, 0, 0, -1, ...uv(q)])), edge: mesh(band(P, -T, P, 0, DIM)) }; }
      this.bag = bag(false); this.bagBack = bag(true);
      this.beam = shaft(3.9, 1.8, 4.6, 1.7); this.hole = mesh(quad([-w, 0, -d], [w, 0, -d], [w, 0, d], [-w, 0, d])); this.w = w; this.d = d;
      this.packs = Array.from({ length: 9 }, (_, i) => ({ x: (i % 3 - 1) * 1.36, z: .62 - Math.floor(i / 3) * .62, i, turn: R(-1, 1), side: R(-1, 1) }));
    },
    from: () => [R(-1.5, 1.5), 1.6, R(-.3, .5)],
    pose(t) { const sink = into(seg(t, 3.0, 3.9)); return all(at(0, -.5 * soft(seg(t, .2, 1.2)) - 8 * sink, 0), rz(Math.sin(t * 40) * .014 * seg(t, .1, .5) * (1 - seg(t, .85, 1.1)))); },
    light: t => .55 * seg(t, .15, .8) + 1.9 * out(seg(t, .8, 1.5)) - 1.5 * seg(t, 2.8, 3.7), mouth: [0, -1.0, 0],
    draw(G, t) {
      const fall = spring(seg(t, .8, 1.5)) * (t > .8 ? 1 : 0), B = mul(G, at(0, this.U, 0)), { w, d } = this, lit = { inner: .6 * seg(t, .5, 1.2) };
      solidly(this.floor, B, 'back', lit);
      const panel = (m, M, name) => { solidly(m.front, M, name); solidly(m.rest, M, 'back', lit); solidly(m.edge, M, 'lock'); };
      panel(this.lip, all(B, at(0, 0, d), rx(1.62 * fall)), 'lip');
      for (const s of [-1, 1]) panel(this.walls[s > 0 ? 0 : 1], all(B, at(s * w, 0, 0), rz(-s * 1.5 * fall), ry(s * Math.PI / 2)), 'wall');
      const lean = all(B, at(0, 0, -d), rx(-.34 * fall)); solidly(this.rear, lean, 'back');
      panel(this.sign, all(lean, at(0, 2.30, .03)), 'header');
      for (const p of this.packs) {
        const a = 1.15 + (p.i % 3) * .07 + Math.floor(p.i / 3) * .12, k = seg(t, a, a + .85), gone = seg(t, a + .70, a + .86); if (gone >= 1) continue;
        const M = all(B, at(p.x + (p.x * .5 + p.side * .3) * out(k), 1.30 + 2.0 * out(k), p.z + 1.5 * out(k)), ry(p.turn * 3.2 * k), rx(-.05 - .5 * k), size(.80 * (1 + .25 * gone)));
        for (const m of [this.bag, this.bagBack]) solidly(m, M, 'booster', { foil: .8, edge: 1.2 * k * k + 9 * gone, fade: 1 - gone * gone });
      }
    },
    shine(G, t, p) { const B = mul(G, at(0, this.U, 0)); glow(this.hole, all(B, at(0, .25, 0)), 1, p * .20 * seg(t, .8, 1.4)); glow(this.beam, all(B, at(0, .3, 0)), 0, p * .42 * seg(t, .7, 1.4)); },
  },
  premium: {
    wide: 5.2, tall: 3.6, tilt: .30, sway: .62, seconds: 4.6, first: 1.75, gap: .10, up: 1,
    build() {
      const w = 1.85, h = 1.93, d = .925, l = .46, box = (y0, y1, f, s, b, names) => [
        [mesh(quad([-w, y1, d], [w, y1, d], [w, y0, d], [-w, y0, d])), names[0]], [mesh(quad([w, y1, d], [w, y1, -d], [w, y0, -d], [w, y0, d])), names[1]],
        [mesh(quad([-w, y1, -d], [-w, y1, d], [-w, y0, d], [-w, y0, -d], [[1, 0], [0, 0], [0, 1], [1, 1]])), names[1]], [mesh(quad([w, y1, -d], [-w, y1, -d], [-w, y0, -d], [w, y0, -d])), names[2]]];
      this.body = box(0, h, 0, 0, 0, ['front', 'side', 'back']); this.lid = box(0, l, 0, 0, 0, ['lidf', 'lids', 'back']); this.top = mesh(quad([-w, l, -d], [w, l, -d], [w, l, d], [-w, l, d]));
      const i = .06; this.inside = mesh([...quad([w - i, h, -d + i], [-w + i, h, -d + i], [-w + i, .1, -d + i], [w - i, .1, -d + i]), ...quad([-w + i, h, d - i], [w - i, h, d - i], [w - i, .1, d - i], [-w + i, .1, d - i]), ...quad([-w + i, h, -d + i], [-w + i, h, d - i], [-w + i, .1, d - i], [-w + i, .1, -d + i]), ...quad([w - i, h, d - i], [w - i, h, -d + i], [w - i, .1, -d + i], [w - i, .1, d - i])]);
      this.rim = mesh([[-w, w, d - i, d], [-w, w, -d, -d + i]].flatMap(([a, b, c, e]) => quad([a, h, c], [b, h, c], [b, h, e], [a, h, e])).concat([[-w, -w + i], [w - i, w]].flatMap(([a, b]) => quad([a, h, -d], [b, h, -d], [b, h, d], [a, h, d]))));
      // The bottom is a panel of its own on four gold feet, and there is a floor inside.
      this.bottom = mesh(quad([-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d])); this.floor = mesh(quad([-w + i, .1, d - i], [w - i, .1, d - i], [w - i, .1, -d + i], [-w + i, .1, -d + i]));
      const foot = (x, z) => { const a = .15, b = .11, y = -.13, A = [[-a, 0, a], [a, 0, a], [a, 0, -a], [-a, 0, -a]].map(q => [q[0] + x, q[1], q[2] + z]), B = [[-b, y, b], [b, y, b], [b, y, -b], [-b, y, -b]].map(q => [q[0] + x, q[1], q[2] + z]), uv = [[.052, .012], [.066, .012], [.066, .022], [.052, .022]]; return [...[0, 1, 2, 3].flatMap(k => quad(A[k], A[(k + 1) % 4], B[(k + 1) % 4], B[k], uv)), ...quad(B[0], B[1], B[2], B[3], uv)]; };
      this.feet = mesh([[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([a, b]) => foot(a * (w - .20), b * (d - .20))));
      this.under = mesh(quad([-w + .02, .05, d - .02], [w - .02, .05, d - .02], [w - .02, .05, -d + .02], [-w + .02, .05, -d + .02])); this.hole = mesh(quad([-w + i, 0, -d + i], [w - i, 0, -d + i], [w - i, 0, d - i], [-w + i, 0, d - i])); this.beam = shaft(3.5, 1.6, 4.8, 1.75); this.h = h; this.d = d;
      // The lock: a shield with a crystal on two side plates, held by a strap over the edge of the lid. It is
      // part of the lid and reaches down over the body, where a small gold plate waits for it. Left and right are the same.
      { const shield = (a, top, y, tip) => [[0, tip], [a, y], [a, top], [-a, top], [-a, y]], S = shield(.178, .335, -.10, -.245), z = d + .015, v = [];
        v.push(...plate([[-.252, -.075], [.252, -.075], [.252, .265], [-.252, .265]], d, d + .038, .012));
        for (const s of [-1, 1]) for (const y of [.225, -.035]) v.push(...stud(s * .216, y, d + .038, .013));
        const A = inset(S, .032), C = inset(S, .052), D = inset(S, .066);
        v.push(...band(S, d, S, z + .073, GOLD), ...band(S, z + .073, inset(S, .012), z + .085, PALE), ...band(inset(S, .012), z + .085, A, z + .085, GOLD), ...band(A, z + .085, C, z + .050, DARK), ...band(C, z + .050, D, z + .066, PALE), ...face(D, z + .066, GOLD));
        const g = (x, y) => [x, .085 + y], q = z + .066, R0 = [g(0, -.190), g(.074, .012), g(0, .190), g(-.074, .012)], top = [...g(0, .012), q + .082], ridge = [g(-.026, .004), g(.026, .004)].map(e => [...e, q + .070]);
        v.push(...band(R0.map(([x, y]) => [x * 1.17, .085 + (y - .085) * 1.09]), q, R0, q + .008, DARK));
        const t3 = (a, b, c, uv) => quad(a, a, b, c, shade(uv)).slice(0, 24), [lo, ri, hi, le] = R0.map(e => [...e, q + .008]);
        v.push(...t3(hi, le, ridge[0], PALE), ...t3(hi, ridge[0], ridge[1], PALE), ...t3(hi, ridge[1], ri, GOLD), ...t3(lo, ridge[0], le, GOLD), ...t3(lo, ridge[1], ridge[0], PALE), ...t3(lo, ri, ridge[1], GOLD));
        // the strap: its outline from the side, the same all the way across
        const o = [[l + .004, d - .20], [l + .030, d - .19], [l + .034, d + .012], [l - .010, d + .078], [l - .118, d + .112], [l - .134, d + .100]], h2 = .205;
        for (let i = 0; i < o.length - 1; i++) { const [y0, z0] = o[i], [y1, z1] = o[i + 1]; v.push(...quad([-h2, y0, z0], [h2, y0, z0], [h2, y1, z1], [-h2, y1, z1], shade(i === 2 ? PALE : GOLD))); }
        for (const s of [-1, 1]) { const m = [s * h2, l - .06, d - .02], c = [...o, [l - .134, d], [l, d]]; for (let i = 0; i < c.length; i++) { const a = [s * h2, ...c[i]], b = [s * h2, ...c[(i + 1) % c.length]]; v.push(...(s > 0 ? t3(m, b, a, GOLD) : t3(m, a, b, GOLD))); } }
        this.lock = mesh(v); this.keep = mesh([...plate(shield(.128, h - .035, h - .115, h - .190), d, d + .013, .010), ...face([[-.05, h - .115], [.05, h - .115], [.05, h - .085], [-.05, h - .085]], d + .0135, DARK)]); }
      this.seam = mesh([...quad([-w, .03, d + .012], [w, .03, d + .012], [w, -.03, d + .012], [-w, -.03, d + .012]), ...quad([w + .012, .03, d], [w + .012, .03, -d], [w + .012, -.03, -d], [w + .012, -.03, d]), ...quad([-w - .012, .03, -d], [-w - .012, .03, d], [-w - .012, -.03, d], [-w - .012, -.03, -d])]);
    },
    from: () => [R(-1.3, 1.3), .5, R(-.3, .3)],
    pose(t) { const sink = into(seg(t, 2.9, 3.7)), kick = [.25, .55, .85].reduce((s, a) => s + Math.sin(Math.PI * seg(t, a, a + .2)), 0) * (t < 1.1 ? 1 : 0); return all(at(0, -.55 * soft(seg(t, 1, 1.6)) + .10 * kick - 8 * sink, 0), rz(Math.sin(t * 44) * .03 * kick), size(1 + .025 * kick)); },
    light: t => .5 * seg(t, .2, .95) + 2.1 * out(seg(t, 1.05, 1.7)) - 1.7 * seg(t, 2.8, 3.6), mouth: [0, .75, 0],
    draw(G, t) {
      const B = mul(G, at(0, -1.2, 0)), a = 1.92 * spring(seg(t, 1.05, 1.75)) * (t > 1.05 ? 1 : 0) + .035 * Math.sin(Math.PI * clamp((t % .3) / .2)) * (t > .25 && t < 1.05 ? 1 : 0), L = all(B, at(0, this.h, -this.d), rx(-a), at(0, 0, this.d));
      for (const [m, n] of this.body) solidly(m, B, n);
      solidly(this.bottom, B, 'base'); solidly(this.feet, B, 'base'); solidly(this.floor, B, 'back', { inner: .8 * seg(t, .5, 1.2) });
      for (const [m, n] of this.lid) solidly(m, L, n); solidly(this.top, L, 'top'); solidly(this.lock, L, 'lock'); solidly(this.keep, B, 'lock');
      if (t > .2) { solidly(this.inside, B, 'back', { inner: 1 }); solidly(this.rim, B, 'back'); solidly(this.under, L, 'back', { lamp: lamp * .55 }); }
    },
    shine(G, t, p) { const B = mul(G, at(0, -1.2, 0)), k = seg(t, 1.05, 1.5); glow(this.seam, all(B, at(0, this.h, 0)), 1, 1.1 * seg(t, .2, .9) * (1 - k)); glow(this.hole, all(B, at(0, this.h - .12, 0)), 1, p * .34 * k); glow(this.beam, all(B, at(0, this.h - .1, 0)), 0, p * .40 * k); },
  },
};
const it = THINGS[kind], burst = { pack: 2.1, box: .85, premium: 1.08 }[kind];
it.build();
const names = { pack: ['pack', 'card'], box: ['lip', 'wall', 'back', 'header', 'booster', 'lock', 'card'], premium: ['front', 'side', 'back', 'lidf', 'lids', 'top', 'base', 'lock', 'card'] }[kind];
const ready = Promise.all(names.map(n => picture(n).ready));

function fit() {
  const k = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.6 : 2); W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
  gl.viewport(0, 0, canvas.width, canvas.height);
  const f = FAR / (TALL / 2), n = 1, z = 40, a = W / H;
  V = mul(new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]), at(0, 0, -FAR));
  unit = TALL / H;
}
/* Where the cards are while they fly: out of the opening, a turn through the air, and then to their places. */
let cards = [];
const REST = 1.26;      // how wide the cards in a pack are
function deal(t, G) {
  for (const c of cards) {
    const k = seg(t, c.at, c.at + .75), g = c.to ? soft(seg(t, c.go, c.go + .85)) : 0;
    if (t < c.at) { if (it.stack && t > 1.45) solidly(CARD, all(G, at(...c.from), rz(c.tilt * .02), size(REST)), 'card', { round: .06, edge: .25 * seg(t, 1.9, 2.4), lamp: lamp * .5 }); continue; }
    const a = spot(G, ...c.from), b = c.high, p = [0, 1, 2].map(i => mix(a[i], b[i], out(k))); if (c.start) { /* the box sinks away; the cards do not follow it */ } else c.start = a;
    for (let i = 0; i < 3; i++) p[i] = mix(c.start[i], b[i], out(k));
    p[1] += Math.sin(t * 2 + c.spin) * .06 * k;
    if (!c.to) { const away = into(seg(t, c.go, c.go + .8)); if (away >= 1) continue; p[0] += c.fly[0] * away; p[1] += c.fly[1] * away; p[2] += c.fly[2] * away; }
    const small = it.stack ? mix(REST * it.now, c.small, out(k)) : c.small, s = c.to ? mix(small, c.to.w, g) : small, still = 1 - g, first = it.stack ? Math.sin(Math.PI * Math.min(1, k)) * .5 : 1 - out(k), grow = it.stack ? 1 : .35 + .65 * out(k), lean = it.stack ? out(k) : 1, T = c.to ? [mix(p[0], c.to.x, g), mix(p[1], c.to.y, g) + Math.sin(Math.PI * g) * .25, mix(p[2], 0, g)] : p;
    solidly(CARD, all(at(...T), rz((c.tilt + (it.stack ? 0 : c.spin * .25 * (1 - k))) * still * lean), ry((c.spin * 2.4 * first + Math.sin(t * 1.7 + c.spin) * .35 * lean) * still), rx((-.5 * (it.stack ? first : 1 - k) + .16 * lean) * still), size(s * grow)), 'card', { round: .06, edge: .55 * still * (1 - .5 * k), lamp: lamp * still * .8 });
  }
}
function frame(now) {
  if (dead) return;
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - last) / 1000), life = (now - born) / 1000, t = opened ? (now - opened) / 1000 : 0; last = now;
  if (canvas.clientWidth !== W || canvas.clientHeight !== H) fit();
  if (!opened) { if (!held) { yaw += vx * dt; pitch += vy * dt; vx *= .96; vy *= .94; if (Math.abs(vx) < .3) yaw += (Math.round(yaw / 6.2832) * 6.2832 - yaw) * dt * .7; pitch += -pitch * dt * 1.2; } }
  else { const k = 1 - Math.exp(-dt * 9); yaw += (Math.round(yaw / 6.2832) * 6.2832 - yaw) * k; pitch += -pitch * k; }
  const come = out(seg(life, 0, .9)), calm = 1 - soft(seg(t, 0, .5)), idle = Math.sin(life * .75) * .55 * it.sway * calm + (kind === 'pack' ? 0 : -.38 * mix(.55, 1, calm)), fitting = Math.min(1.45, TALL * W / H * .94 / it.wide, TALL * .62 / it.tall);
  it.now = fitting * 1.03;
  const base = all(at(0, .42 - (it.low || 0) + Math.sin(life * 1.4) * .07 * calm, 0), size(fitting * (.35 + .65 * come)), rx(it.tilt + pitch), ry(idle + yaw - (1 - come) * 4.2)), G = opened ? mul(base, it.pose(t)) : base;
  const p = opened ? Math.max(0, it.light(t)) : 0, mouth = typeof it.mouth === 'function' ? it.mouth(t) : it.mouth, spotAt = spot(G, ...mouth), c = onScreen(spotAt);
  lampAt = spot(G, mouth[0], mouth[1] + .15, mouth[2] + (it.stack ? .9 : 0)); lamp = p * 2.2;
  const since = bought ? (now - bought) / 1000 : 0, flare = Math.sin(Math.PI * Math.sqrt(seg(since, .42, 1.7)));
  own = soft(seg(since, .42, .95)) * (1 - soft(seg(t, burst - .5, burst + .1)));
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.disable(gl.DEPTH_TEST); glow(SCREEN, base, 2, .16 * come + p * .62 + own * (.30 + .55 * flare), { from: c, up: opened ? .35 : 0 });
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
  const u = use(solid); gl.uniformMatrix4fv(u.V, false, V); gl.uniform3f(u.eye, 0, 0, FAR); gl.uniform3f(u.lampAt, ...lampAt); if (u.time) gl.uniform1f(u.time, life); gl.uniform1f(u.own, own); gl.uniform1i(u.map, 0);
  it.draw(G, t); if (opened) deal(t, G);
  gl.depthMask(false);
  if (opened) {
    it.shine(G, t, p);
    const s = use(spark); bind(DUST); gl.uniformMatrix4fv(s.V, false, V); gl.uniform3f(s.from, ...onlyOnce(spotAt)); gl.uniform1f(s.age, t - it.first + .35); gl.uniform1f(s.spread, it.wide * .30 * fitting); gl.uniform1f(s.scale, canvas.height * .42); gl.drawArrays(gl.POINTS, 0, DUST.n);
    gl.disable(gl.DEPTH_TEST); glow(SCREEN, G, 2, p * .30, { from: c, up: .8 });
    if (t >= it.seconds) end();
  }
}
let hold0 = null; const onlyOnce = p => hold0 || (performance.now() - opened > (it.first - .35) * 1000 ? hold0 = p : p);
function end() { const f = finish; finish = null; f?.(); }

/* Spin it by hand. */
const low = kind === 'premium' ? -1.25 : -.9;      // the box may be tipped far enough to see its bottom
const down = e => { if (opened) return; held = { x: e.clientX, y: e.clientY }; vx = vy = 0; canvas.setPointerCapture?.(e.pointerId); };
const drag = e => { if (!held) return; const dx = (e.clientX - held.x) * .011, dy = (e.clientY - held.y) * .008; yaw += dx; pitch = clamp(pitch + dy, low, .9); vx = clamp(dx * 60, -9, 9); vy = 0; held = { x: e.clientX, y: e.clientY }; };
const drop = () => { held = null; };
canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', drag); canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
fit(); requestAnimationFrame(frame);
return {
  ready, seconds: it.seconds, burst, first: it.first, gap: it.gap,
  /* where: the places on the screen the cards end up, [{x, y, w}] in pixels from the canvas' corner, w the width */
  open(where) {
    const n = where.length, more = it.extra || 0, span = Math.min(TALL * W / H * .84, 8.5), w = where[0].w * unit;
    cards = Array.from({ length: n + more }, (_, i) => {
      const own = i < n, k = own ? n > 1 ? i / (n - 1) - .5 : 0 : R(-.5, .5), to = own && { x: (where[i].x - W / 2) * unit, y: (H / 2 - where[i].y) * unit, w: where[i].w * unit };
      return { at: it.first + (own ? i * it.gap : R(0, .9)), go: own ? it.seconds - .95 - (n - 1 - i) * .03 : it.first + R(1, 1.5), from: it.from(i), high: [k * span * (own ? .8 : 1.15), own ? 1.7 - Math.abs(k) * 1.5 + (n > 5 && i % 2 ? .75 : 0) : R(-.6, 3), own ? 1 : R(-1.5, 2.2)], tilt: -k * .7, spin: R(1, 2.6) * (i % 2 ? 1 : -1), small: Math.min(w, 1.25) * (own ? .8 : .62), to, fly: [k * 9, R(1, 6), R(2, 6)] };
    });
    opened = performance.now(); hold0 = null;
    return new Promise(done => { finish = done; });
  },
  /* It is paid for: the light behind it flares up and changes colour, until it is opened. */
  own() { bought = performance.now(); },
  skip: end, get opening() { return !!finish; },
  stop() { if (dead) return; dead = true; end(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', drag); canvas.removeEventListener('pointerup', drop); canvas.removeEventListener('pointercancel', drop); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
};
};
