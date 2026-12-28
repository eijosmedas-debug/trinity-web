/* Three ways a card is destroyed when a 5 discards it, from the store: a cold ghost fire, dust in the wind, and the void. The card
   itself is a picture on the graphics card, so it is really that card that burns, falls apart or is wound in, and that comes back
   the same way on the discard pile. (Shattered is in vanish.js, which tells what a card in the list is.)
   There is one canvas for all of them. A card that is discarded while others are on their way simply joins them. */
window.TrinityWaste = (T, HEAD) => {
const { M } = T, MOST = 8, R = (a, b) => a + Math.random() * (b - a), rad = Math.PI / 180, CELL = [256, 400];
const BASE = HEAD.replace('out vec4 color;', `out vec4 color; uniform vec2 scr; uniform vec4 fr[${MOST}], go[${MOST}], st[${MOST}]; uniform int many; uniform sampler2D atlas;`) + `
vec2 spot(){ return vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res * scr; }
/* The card at a spot on it. u: from its middle, in heights of the card. asp: width by height. px: how large a point is. */
vec4 card(float slot, vec2 u, float asp, float px){
  vec2 q = abs(u) - vec2(asp, 1.) * .5 + .045; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .045, a = smoothstep(px, -px, d); if (a <= 0.) return vec4(0.);
  vec2 v = clamp(vec2(u.x / asp, u.y) + .5, .004, .996); return vec4(textureLod(atlas, (vec2(mod(slot, 4.), floor(slot / 4.)) + v) / vec2(4., 2.), 0.).rgb, 1.) * a;
}
/* The way from one place to the other, in a bow. x: how far along (0 to 1), y: how far beside it, in px. */
vec2 way(vec2 P, vec2 A, vec2 B, float bow){ vec2 d = B - A; float L = length(d) + .01; d /= L; float s = dot(P - A, d) / L; return vec2(s, dot(P - A, vec2(-d.y, d.x)) - bow * L * .2 * sin(clamp(s, 0., 1.) * 3.14159)); }
void over(inout vec3 l, inout float cover, vec3 c, float a){ l = l * (1. - a) + c * a; cover = max(cover * (1. - a) + a, a); }
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float cover = 0.;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= many) break; vec4 a = fr[i], b = go[i], o = st[i]; if (o.z < 0.) continue; float q = o.z, sl = o.w, sd = sl * 7.3 + seed, bow = mod(sl, 2.) < .5 ? 1. : -1., px1 = scr.x / res.x / a.w * 1.1, px2 = scr.x / res.x / b.w * 1.1; vec2 u = turn(-o.x) * (P - a.xy) / a.w, w = turn(-o.y) * (P - b.xy) / b.w; float asp = a.z / a.w, bsp = b.z / b.w;
    KIND
  }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;
const make = (helpers, kind) => BASE.replace('void main(){', helpers + '\nvoid main(){').replace('KIND', kind);

/* ---------- ghost fire ---------- */
const GHOST = make(`
/* Flames that stand on a line. h: how far above it. */
float tongue(vec2 u, float h, float sd, float wide){
  float w1 = fbm(vec2(u.x * 3.4 + sd, u.y * 2.1 + t * 2.3)), w2 = fbm(vec2(u.x * 6.2 + w1 * 2.6 - sd, u.y * 3.3 + t * 3.9 + w1)), side = smoothstep(wide + .13, wide - .16, abs(u.x + (w1 - .45) * .30 * h) + h * .16);
  return clamp((w2 * 1.75 + .16 - h * 1.12) * side, 0., 1.) * smoothstep(-.13, .02, h);
}
vec3 cold(float f){ vec3 c = mix(vec3(0., .05, .10), vec3(.01, .36, .42), smoothstep(.02, .32, f)); c = mix(c, vec3(.07, .92, .72), smoothstep(.26, .58, f)); return mix(c, vec3(.86, 1., .95), smoothstep(.56, .92, f)); }
/* A card behind a front that runs up over it. grow: it comes back instead. */
void scorch(inout vec3 l, inout float cover, vec2 u, float asp, float px, float slot, float e, float sd, float amt, bool grow){
  if (abs(u.x) > 1.2 || u.y > 1.1 || u.y < -1.9) return; float n = (fbm(u * 5.5 + sd) - .45) * .30 + (noise(u * 26. + sd) - .5) * .035, d = u.y + n - e; if (grow) d = -d; vec4 k = card(slot, u, asp, px);
  if (k.a > 0. && d < 0.) { float hot = smoothstep(-.10, 0., d), ch = smoothstep(-.24, -.03, d); vec3 c = k.rgb; if (grow) { c = c * (1. + 1.4 * smoothstep(-.42, 0., d)) + vec3(.05, .7, .58) * smoothstep(-.34, 0., d) * .8; } else { c = mix(c, c * vec3(.10, .17, .18), ch); c += vec3(.10, .85, .70) * pow(hot, 3.) * 1.5 * (.5 + noise(u * 34. - t * 3.)); } over(l, cover, c * 1.12, k.a); }
  l += vec3(.45, 1., .88) * exp(-d * d * 1900.) * k.a * 1.5 * amt; float h = e - n * .8 - u.y, f = tongue(u, h, sd, asp * .5) * amt; vec3 c = cold(f); float al = smoothstep(.03, .42, f) * .82; l = l * (1. - al * .55) + c * smoothstep(.02, .3, f) * 1.55; cover = max(cover, al * .75);
  vec2 g = vec2(u.x * .9, (u.y - e + .12) * .85); l += vec3(.02, .42, .40) * exp(-dot(g, g) * 3.6) * amt * .75;
}`, `
    float R1 = length(P - a.xy) / a.w, R2 = length(P - b.xy) / b.w, burn = clamp(q / .47, 0., 1.), rise = clamp((q - .60) / .33, 0., 1.);
    if (q < .66 && R1 < 2.6) { float e = mix(.66, -.80, burn), amt = smoothstep(0., .08, q) * (1. - smoothstep(.45, .60, q)); scorch(l, cover, u, asp, px1, sl, e, sd, amt, false); }
    // What burnt goes on as a spirit: a long flame that flies to the pile.
    if (q > .28 && q < .80) { vec2 s = way(P, a.xy - vec2(0., a.w * .22), b.xy, bow); float head = smoothstep(.28, .66, q) * 1.06, tail = smoothstep(.44, .78, q) * 1.06, len = max(.02, head - tail), x = (s.x - tail) / len; if (x > -.1 && x < 1.12) { float n = fbm(vec2(s.x * 6. - t * 3.2, s.y / a.w * 3.2 + sd)), n2 = fbm(vec2(s.x * 13. - t * 5., s.y / a.w * 6. + n * 3.)), wd = (.05 + .24 * smoothstep(0., .85, x) * smoothstep(1.1, .8, x)) * a.w; float f = clamp((1. - abs(s.y + (n - .45) * a.w * .55) / wd) * .75 + (n2 - .45) * 1.2, 0., 1.) * smoothstep(-.08, .25, x) * smoothstep(1.1, .92, x); l += cold(f) * smoothstep(.02, .3, f) * 1.3; cover = max(cover, smoothstep(.1, .6, f) * .5); vec2 c = P - (mix(a.xy - vec2(0., a.w * .22), b.xy, head) + vec2(-(b.y - a.y), b.x - a.x) * bow * .2 * sin(clamp(head, 0., 1.) * 3.14159)); float r = length(c) / a.w; l += (vec3(.85, 1., .95) * exp(-r * r * 160.) * 1.7 + vec3(.05, .75, .62) * exp(-r * 6.5) * .9) * (1. - smoothstep(.62, .68, q)); } }
    if (q > .58 && R2 < 3.2) { vec2 v = (P - b.xy) / b.w; float hh = .5 * bsp, e = mix(hh + .18, -hh - .28, rise), n = (fbm(v * 5.5 + sd) - .45) * .22, d = e - v.y - n, amt = smoothstep(.58, .66, q) * (1. - smoothstep(.87, .98, q)); vec4 k = card(sl, w, bsp, px2); if (k.a > 0. && d < 0.) over(l, cover, (k.rgb * (1. + 1.5 * smoothstep(-.30, 0., d)) + vec3(.04, .62, .52) * smoothstep(-.28, 0., d) * .9) * 1.12, k.a); l += vec3(.45, 1., .88) * exp(-d * d * 1700.) * k.a * 1.4 * amt; float f = tongue(vec2(v.x * .72, v.y), e - v.y, sd + 2., .36) * amt, al = smoothstep(.03, .42, f) * .8; l = l * (1. - al * .5) + cold(f) * smoothstep(.02, .3, f) * 1.4; cover = max(cover, al * .7); l += vec3(.02, .42, .40) * exp(-dot(v, v) * 2.4) * amt * .7; }`);

/* ---------- dust ---------- */
/* The card is cut into grains, and every grain goes in one of a dozen winds. Seen from a point on the screen: which grain has come here with each of them? */
const DUST = make(`
void crumble(inout vec3 l, inout float cover, vec2 u, float asp, float px, float slot, float z, float sd, vec2 wind, float turned){
  if (abs(u.x) > 2.3 || abs(u.y) > 2.3) return; vec2 dirw = normalize(wind); float n0 = fbm(u * 3. + sd);
  float from = dot(u, -dirw) * .42 + .40 + (n0 - .45) * .34, age = z * 1.55 - from; vec4 k = card(slot, u, asp, px); float stays = smoothstep(.035, -.005, age - .02 * noise(u * 60.));
  if (k.a * stays > 0.) { float ed = smoothstep(-.20, .0, age); vec3 c = mix(k.rgb, vec3(.62, .47, .27) * (.35 + dot(k.rgb, vec3(.6))) * (.7 + .6 * noise(u * 70.)), ed * .85); c *= 1. - .35 * ed * step(.5, noise(u * 40.)); over(l, cover, c * 1.12, k.a * stays); l += vec3(1., .78, .40) * exp(-age * age * 1100.) * k.a * 1.3; l += vec3(.9, .55, .22) * exp(-abs(age) * 9.) * k.a * .35; }
  for (int j = 0; j < 13; j++) {
    float fj = (float(j) + .5) / 13., sw = sin(fj * 40. + sd) , sp = .55 + 1.15 * fract(fj * 7.7); vec2 cur = vec2(noise(u * 2.1 + fj * 9. + t * .8) - .5, noise(u * 2.1 - fj * 7. - t * .7) - .5), go_ = dirw * sp + vec2(-dirw.y, dirw.x) * sw * .42 + cur * 1.1, s = u; float ag = max(0., age);
    for (int m = 0; m < 3; m++) { ag = max(0., z * 1.55 - (dot(s, -dirw) * .42 + .40 + (fbm(s * 3. + sd) - .45) * .34)); s = u - go_ * (ag * ag * 1.35 + ag * .16); }
    if (ag <= .012 || abs(s.x) > asp * .5 || abs(s.y) > .5) continue; vec2 g = s * 58., c0 = floor(g), f = fract(g) - .5; float h = hash(c0 + sd), h2 = hash(c0 + 17. + sd); if (floor(h * 13.) != float(j)) continue; f -= (vec2(h2, fract(h2 * 7.)) - .5) * .5; float life = 1. - smoothstep(.45 + .6 * h2, .85 + .7 * h2, ag), rr = (.60 - .12 * smoothstep(0., .6, ag)) * (.72 + .5 * h2), dot_ = smoothstep(rr, rr * .35, length(f)) * life; if (dot_ <= 0.) continue;
    vec4 kc = card(slot, (c0 + .5) / 58., asp, .01); vec3 c = mix(kc.rgb * 1.7 + .10, vec3(1.15, .82, .42) * (.45 + 1.1 * h2), smoothstep(.0, .16, ag)); float tw = pow(.5 + .5 * sin(t * (9. + h * 20.) + h2 * 40.), 6.); c += vec3(1., .85, .5) * tw * step(.6, h2) * 2.2; over(l, cover, c * 1.2, dot_ * kc.a);
  }
  float hz = fbm(u * 2.4 - dirw * t * 1.3 + sd) * smoothstep(1.5, .1, length(u - dirw * z * .7)) * smoothstep(.12, .5, z) * smoothstep(1.05, .65, z); l += vec3(.62, .45, .24) * hz * .85; cover = max(cover, hz * .55);
}`, `
    vec2 d = b.xy - a.xy; vec2 wa = turn(-o.x) * (normalize(d) + vec2(bow * .8, -.35)), wb = turn(-o.y) * (normalize(-d) + vec2(-bow * .9, .15)); float z1 = clamp(q / .60, 0., 1.), z2 = 1. - clamp((q - .50) / .46, 0., 1.);
    if (q < .66) crumble(l, cover, u, asp, px1, sl, z1, sd, wa, 0.);
    if (q > .22 && q < .92) { vec2 s = way(P, a.xy, b.xy, bow); float y = s.y / a.w; if (abs(y) < 1. && s.x > -.1 && s.x < 1.1) { float on = smoothstep(.22, .42, q) * (1. - smoothstep(.70, .90, q)), ribs = 0.; for (int m = 0; m < 3; m++) { float fm = float(m), z0 = 22. + fm * 9.; vec2 g = vec2(s.x * length(d) / a.w * z0 - t * (34. + fm * 15.), y * z0 + sin(s.x * 7. + fm * 2.1 + t * 3.) * 3.), c0 = floor(g), f = fract(g) - .5; float h = hash(c0 + sd + fm * 31.); ribs += smoothstep(.30, .05, length(f + (vec2(fract(h * 9.), fract(h * 23.)) - .5) * .4)) * step(.60, h) * (.4 + h); } float body = exp(-pow(y / (.09 + .17 * sin(clamp(s.x, 0., 1.) * 3.14159)), 2.)), ends = smoothstep(-.02, .12, s.x) * smoothstep(1.03, .9, s.x) * smoothstep((q - .22) * 3.4, (q - .22) * 3.4 - .3, s.x) * smoothstep((q - .62) * 3.6 - .2, (q - .62) * 3.6 + .1, s.x); l += (vec3(1.1, .80, .42) * ribs * 2.4 + vec3(.62, .44, .22) * fbm(vec2(s.x * 9. - t * 4., y * 5.)) * 1.1) * body * ends * on; cover = max(cover, body * ends * on * .5); } }
    if (q > .48) crumble(l, cover, w, bsp, px2, sl, z2, sd + 5., wb, 1.);`);

/* ---------- the void ---------- */
/* Around the hole everything is wound in: what is seen at a point lay further out, and further round, a moment ago. */
const VOID = make(`
void hole(inout vec3 l, inout float cover, vec2 g, float open, float sd, float way_, float pull){
  if (open <= .001) return; float r = length(g) / open, a = atan(g.y, g.x); if (r > 4.5) return; const vec3 VIO = vec3(.60, .24, 1.), PALE = vec3(.93, .82, 1.);
  float shade = exp(-pow(max(0., r - .9) * 1.15, 2.)) * .78 * smoothstep(0., .25, open); l *= 1. - shade; cover = max(cover, shade); float lr = log(r + .02); vec2 s = dir(a + way_ * (lr * 1.55 + t * 3.2)); float n = fbm(s * 2.6 + vec2(lr * 1.7 + t * 1.8 * way_, sd)), th = pow(1. - abs(2. * noise(s * 6.5 + vec2(lr * 2.6 + t * 4. * way_, sd)) - 1.), 6.), disc = smoothstep(.92, 1.10, r) * smoothstep(2.5, 1.05, r);
  l += (mix(VIO, PALE, smoothstep(1.7, 1.02, r) * .8) * (th * 1.5 + pow(n, 2.) * 1.7) * disc + VIO * exp(-max(0., r - 1.) * 2.4) * step(1., r) * .55) * (1. + pull * .6); cover = max(cover, disc * n * .8); float e = r - 1.03 - .03 * sin(a * 3. + t * 9.); l += PALE * exp(-e * e * 900.) * 1.7 + VIO * exp(-e * e * 70.) * .9;
  float in_ = smoothstep(1.03, .96, r); vec3 deep = vec3(.012, .004, .03); float far = 1. / (r + .28); vec2 st_ = dir(a + way_ * (t * .9 + 1.3 * far)) * far * 2.6; float sk = pow(noise(st_ * 5. + sd), 12.) * 2.2; deep += (vec3(.7, .5, 1.) * sk + VIO * pow(fbm(st_ * 1.3 + sd), 3.) * .8) * smoothstep(.05, .9, r); over(l, cover, deep, in_);
}
vec4 wound(float slot, vec2 u, float asp, float px, float k, float way_){ float r = length(u); vec2 s = normalize(u + 1e-5) * sqrt(r * r + k); s = turn(way_ * k * 3.4 / (r + .22)) * s; vec4 c = card(slot, s, asp, px * (1. + k * 3. / (r + .1))); float deep = clamp(k / (r * r + .10), 0., 1.); c.rgb = c.rgb * (1. - .45 * deep) + vec3(.55, .22, 1.) * deep * c.a * .55; return c; }`, `
    float R1 = length(P - a.xy) / a.w, R2 = length(P - b.xy) / b.w, in1 = clamp((q - .10) / .34, 0., 1.), k1 = in1 * in1 * in1 * .62 + in1 * .02, o1 = .34 * smoothstep(0., .16, q) * (1. - smoothstep(.43, .53, q)) * (1. + .12 * sin(t * 26.) * in1), out1 = 1. - clamp((q - .60) / .32, 0., 1.), k2 = out1 * out1 * .62, o2 = .33 * smoothstep(.46, .60, q) * (1. - smoothstep(.80, .97, q));
    if (q < .56 && R1 < 3.) { hole(l, cover, vec2(u.x, u.y) , o1, sd, 1., in1); if (k1 < .44) { vec4 c = wound(sl, u, asp, px1, k1, 1.); over(l, cover, c.rgb / max(c.a, .01) * 1.12, c.a); } float f = q - .50; if (f > 0.) l += vec3(.95, .85, 1.) * exp(-f * 60.) * exp(-R1 * R1 * 9.) * 2.; }
    // The space between them is torn open for a moment.
    if (q > .40 && q < .66) { vec2 s = way(P, a.xy, b.xy, bow * .5); float on = smoothstep(.40, .47, q) * (1. - smoothstep(.56, .66, q)), y = s.y / a.w + (fbm(vec2(s.x * 9., t * 6.)) - .45) * .16, ends = smoothstep(-.01, .06, s.x) * smoothstep(1.01, .94, s.x) * smoothstep((q - .40) * 11., (q - .40) * 11. - .25, s.x); l += (vec3(.93, .82, 1.) * exp(-y * y * 5200.) * 1.6 + vec3(.60, .24, 1.) * exp(-abs(y) * 17.) * .8) * ends * on; }
    if (q > .45 && R2 < 3.2) { hole(l, cover, (P - b.xy) / b.w, o2, sd + 3., -1., out1); if (k2 < .44) { vec4 c = wound(sl, w, bsp, px2, k2, -1.); over(l, cover, c.rgb / max(c.a, .01) * (1.12 + .8 * smoothstep(.1, 0., k2) * (1. - smoothstep(.88, 1., q))), c.a); } }`);

const KINDS = { ghost: { src: GHOST, ms: 1400, sound: 'scorch' }, dust: { src: DUST, ms: 1620, sound: 'ashes' }, abyss: { src: VOID, ms: 1550, sound: 'maw' } };
let gl = null, canvas = null, atlas = null, box = null, seed = 0; const built = {}, jobs = [];
function begin() {
  if (gl) return !gl.isContextLost();
  cell = document.createElement('canvas'); cell.width = CELL[0]; cell.height = CELL[1];
  canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl) return false;
  canvas.addEventListener('webglcontextlost', () => { gl = null; for (const k in built) delete built[k]; });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, CELL[0] * 4, CELL[1] * 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return true;
}
function program(id) {
  if (built[id] !== undefined) return built[id]; const p = gl.createProgram(), add = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; };
  add(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 at; void main(){ gl_Position = vec4(at, 0., 1.); }'); const f = add(gl.FRAGMENT_SHADER, KINDS[id].src); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('waste', id, gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p)); return built[id] = null; }
  const u = {}; for (const k of ['res', 'scr', 't', 'seed', 'fr', 'go', 'st', 'many', 'atlas']) u[k] = gl.getUniformLocation(p, k); return built[id] = { p, u };
}
let cell = null;
const lists = [0, 1, 2].map(() => new Float32Array(MOST * 4)); let running = false, last = 0, slow = 0, q = 1;
function frame(now) {
  for (let i = jobs.length; i--;) { const j = jobs[i]; if (!j.live()) { jobs.splice(i, 1); j.end(); } else if (now - j.t0 >= j.ms) { jobs.splice(i, 1); j.o.done(); j.end(); } }
  if (!jobs.length || !gl) { running = false; for (const j of jobs.splice(0)) { j.o.done(); j.end(); } box?.remove(); return; }
  const W = innerWidth, H = innerHeight; if (now - last > 27 && now - last < 200 && ++slow > 8 && q > .5) { q *= .7; slow = 0; } last = now; const cw = Math.round(W * q), ch = Math.round(H * q); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const id of new Set(jobs.map(j => j.id))) {
    const P = program(id), mine = jobs.filter(j => j.id === id); if (!P || !mine.length) continue;
    mine.forEach((j, i) => { const { from: a, to: b } = j.o; lists[0].set([a.x, a.y, a.w, a.h], i * 4); lists[1].set([b.x, b.y, b.w, b.h], i * 4); lists[2].set([a.rot * rad, b.rot * rad, Math.max(0, now - j.t0) / j.ms, j.slot], i * 4); });
    gl.useProgram(P.p); gl.uniform2f(P.u.res, cw, ch); gl.uniform2f(P.u.scr, W, H); gl.uniform1f(P.u.t, (now - mine[0].born) / 1000 / mine[0].T); gl.uniform1f(P.u.seed, seed); gl.uniform1i(P.u.many, mine.length); gl.uniform1i(P.u.atlas, 0); gl.uniform4fv(P.u.fr, lists[0]); gl.uniform4fv(P.u.go, lists[1]); gl.uniform4fv(P.u.st, lists[2]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);
}
/* Sparks and light that go with it. */
function trim(id, o, s, live) {
  const { from: a, to: b } = o, k = innerWidth < 760 ? .62 : 1, at = (ms, f) => setTimeout(() => { if (live()) f(); }, (o.at || 0) + ms * s), ms = KINDS[id].ms;
  if (id === 'ghost') { T.sfx('revive', { ms: 430 * s, pan: T.panOf(b.x) }, (o.at || 0) + ms * .6 * s); for (let i = 0; i < 9; i++) at(70 + i * 64, () => M.sparks(a.x + R(-.4, .4) * a.w, a.y + a.h * (.55 - i * .14), 3, '#c8fff0', { way: -Math.PI / 2, wide: 1.2, speed: [60, 340], c2: '#19c8b0' })); at(ms * .64, () => { M.flash(b.x, b.y, b.h * 1.9, '#38e6d0', { a: .7 }); M.sparks(b.x, b.y, 14, '#c8fff0', { speed: [80, 460], c2: '#19c8b0' }); }); at(ms * .92, () => M.motes(b.x, b.y, 14, '#7af0d0', { dx: b.h / 2, dy: b.w / 2 })); }
  if (id === 'dust') { at(ms * .2, () => M.dust(a.x, a.y, a.h * 1.1)); at(ms * .9, () => { M.motes(b.x, b.y, 16, '#ffe2a6', { dx: b.h / 2, dy: b.w / 2 }); M.land(b.x, b.y, b.h * .7); }); }
  if (id === 'abyss') { at(ms * .51, () => { M.flash(a.x, a.y, a.h * 1.7, '#e6d0ff', { life: 240 }); M.sparks(a.x, a.y, 30, '#efe0ff', { speed: [140, 860], c2: '#8a3aff' }); T.quake(4.5, 220); }); at(ms * .94, () => { M.flash(b.x, b.y, b.h * 1.5, '#c79aff', { life: 280 }); M.sparks(b.x, b.y, 18, '#efe0ff', { speed: [90, 480], c2: '#8a3aff' }); T.quake(2.5, 150); }); }
}
/* The same as in vanish.js: plays it for every card in the list, together. */
async function run(id, cards, live) {
  if (!begin() || !program(id)) { cards.forEach(o => o.done()); return; }
  const s = Math.max(.6, T.speed()), K = KINDS[id]; if (!jobs.length) { seed = R(0, 40); q = Math.min(1.25, devicePixelRatio || 1); slow = 0; }
  await Promise.all(cards.map((o, i) => new Promise(end => {
    const free = Array.from({ length: MOST }, (_, n) => n).find(n => !jobs.some(j => j.slot === n)); if (free === undefined) { o.done(); return end(); }
    const x = cell.getContext('2d'); x.drawImage(o.pic, 0, 0, ...CELL); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texSubImage2D(gl.TEXTURE_2D, 0, free % 4 * CELL[0], (free >> 2) * CELL[1], gl.RGBA, gl.UNSIGNED_BYTE, cell);
    const now = performance.now(); jobs.push({ id, o, slot: free, t0: now + (o.at || 0), born: now, ms: K.ms * s, T: s, live, end });
    T.sfx(K.sound, { ms: id === 'ghost' ? K.ms * .47 * s : K.ms * s, pan: T.panOf(o.from.x), to: T.panOf(o.to.x), vol: 1 / Math.sqrt(cards.length) }, o.at || 0); trim(id, o, s, live);
    if (!running) { running = true; last = now; box = document.createElement('div'); box.className = 'vanish'; box.style.cssText = 'inset:0;translate:none'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; box.append(canvas); T.$('fx').append(box); requestAnimationFrame(frame); }
  })));
}
const slot = {}; for (const id in KINDS) slot[id] = { run: (cards, live) => run(id, cards, live), warm() { try { if (begin()) program(id); } catch { /* then without */ } } };
return { slot };
};
