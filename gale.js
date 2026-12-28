/* The Ultimate duel start from the store: a bolt of shadow shoots from the challenger to the challenged, and from then on a
   wind of shadow keeps blowing between them, under the cards and the token, while smoke fills the room on both sides of it.
   It goes on until the duel is over and its winner has had their moment; then it thins out (end).
   effects.js gives it out as duel.shadow. c.spots(): where the two hands are now, if they can move. */
window.TrinityGale = T => {
const { M, wait, $ } = T, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), clamp = q => Math.max(0, Math.min(1, q));
const AIR = `#version 300 es
precision highp float;
uniform vec2 res, A, B; uniform vec4 tint; uniform float t, U, front, fill, calm, out_, surge, seed; out vec4 color;
float hash(vec2 a){ vec3 q = fract(vec3(a.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 a){ float s = 0., g = .5; for(int i = 0; i < 4; i++){ s += g * noise(a); a = mat2(1.6, 1.2, -1.2, 1.6) * a + 3.1; g *= .5; } return s; }
void main(){
  vec2 P = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res.y * out_px; vec2 d = B - A; float L = length(d); d /= L; vec2 w = P - A; float x = dot(w, d), y = dot(w, vec2(-d.y, d.x)), s = x / L;
  // The stream: narrow where it leaves the hand, wider on the way, and it breaks against the other player.
  float X = x / U, Y = y / U, sway = (noise(vec2(X * .45 - t * .5, seed)) - .5) * .55 * smoothstep(0., .5, s) * smoothstep(1.15, .6, s), y1 = Y - sway, past = max(0., s - .93), wide = mix(.42, 1.02, smoothstep(-.05, .75, s)) + past * 9. + surge * .28;
  float rough = fbm(vec2(X * .9 - t * 2.1, Y * .8 + seed)), body = smoothstep(wide * 1.12, wide * .45, abs(y1) + (rough - .5) * .85) * smoothstep(front, front - .16, s) * smoothstep(-.09, .05, s) * smoothstep(1.32, .98, s + (rough - .5) * .25);
  float bow = y1 / max(wide, .62), run = t * (3.1 + surge * 3.) * (1.15 - .45 * bow * bow);      // fastest in the middle
  float warp = noise(vec2(X * .3 - run * .5, bow * 2.2 + seed)), f1 = fbm(vec2(X * .5 - run, bow * 3.4 + .5 * sin(X * .8 - t * 1.3))), f2 = fbm(vec2(X * .95 - run * 1.7, bow * 5. + warp * 2.4 + 9.)), fine = pow(1. - abs(2. * noise(vec2(X * .42 - run * 1.25 + 4., bow * 9. + warp * 2.6)) - 1.), 7.);
  float veil = smoothstep(.34, .72, f1 * .55 + f2 * .6); vec3 air = mix(vec3(.012, .008, .03), vec3(.13, .10, .26), veil) + vec3(.46, .38, .86) * pow(veil, 3.) * .42 + vec3(.66, .60, 1.) * fine * (.14 + .36 * f1) * (.7 + surge);
  float airK = body * (.66 + .22 * veil);
  // Clear air in the colour of a suit: only its streaks can be seen, and nothing around it.
  if (tint.a > .5) { float shine = pow(veil, 2.2), k = body * clamp(.10 + .75 * shine + .85 * fine * (.4 + f1), 0., 1.) * (1. - smoothstep(0., 1., out_)); color = vec4(mix(tint.rgb * (.55 + .6 * shine), vec3(1.), fine * .55) * k, k * .8) * calm; return; }
  // Smoke on both sides. It comes in from the walls and rolls along with the wind.
  vec2 uv = P / vec2(res.x / res.y * out_px, out_px), v = P / U * .46 - d * t * .12; float wall = 1. - 1.9 * min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y));
  float side = smoothstep(wide * .55, wide * 1.5 + .25, abs(y1) + (rough - .5) * .5), curl = exp(-max(0., abs(y1) - wide) * .9);
  float w1 = fbm(v + vec2(t * .05, -t * .035) + seed), w3 = fbm(v * 1.35 + vec2(-t * .06, t * .03) + 7.), n = 0., up = 0.; { vec2 m = v * 2.1 + vec2(w1, w3) * 1.05 - d * t * .22 * curl; n = fbm(m) * .8 + fbm(m * 2.7 + vec2(t * .08, -t * .05)) * .2; up = fbm(m + vec2(-.12, -.34)) * .8 + .1; }
  float dens = smoothstep(.55, 1.2, n + fill * 1.0 - .36 + (wall - .4) * (.6 - .38 * fill) + curl * .3 * fill) * mix(1., side, step(.001, front)); float lit = clamp(.38 + (n - up) * 1.9 + (n - .5) * .9, 0., 1.);
  vec3 fume = mix(vec3(.022, .020, .034), vec3(.20, .182, .255), lit * lit) + vec3(.22, .16, .48) * curl * lit * .5 * smoothstep(0., .6, front); float fumeK = dens * (.78 + .14 * lit);
  float cover = clamp(fumeK + airK * (1. - fumeK * .75), 0., .94); vec3 c = mix(fume, air, clamp(airK * 1.25, 0., 1.));
  c += vec3(.45, .34, .9) * exp(-pow((s - front) * L / U * 1.1, 2.)) * exp(-Y * Y * 3.) * step(front, 1.1) * .9;
  float gone = clamp(out_, 0., 1.), left = smoothstep(gone * 1.3 - .3, gone * 1.3, n * .62 + .32) ; cover *= gone > 0. ? left * (1. - gone * .35) * step(gone, .999) : 1.; color = vec4(c * cover, cover);
}`.replace(/out_px/g, 'span').replace('uniform float t, U,', 'uniform float span, t, U,');
let gl = null, canvas = null, prog = null, u = null;
function begin() {
  if (gl && !gl.isContextLost()) return !!prog;
  canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false }); if (!gl) return false;
  const p = gl.createProgram(), add = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; };
  add(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 at; void main(){ gl_Position = vec4(at, 0., 1.); }'); const f = add(gl.FRAGMENT_SHADER, AIR); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('gale', gl.getShaderInfoLog(f)); prog = null; return false; }
  prog = p; u = {}; for (const k of ['res', 'A', 'B', 't', 'U', 'front', 'fill', 'calm', 'out_', 'surge', 'seed', 'span', 'tint']) u[k] = gl.getUniformLocation(p, k);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return true;
}
const warm = () => { try { begin(); } catch { /* then without */ } };
let on = null;      // the wind that blows now: {c, box, t0, blown, fading}
function stop() { if (on) { on.box?.remove(); on = null; } }
function blow(c) {
  stop(); const box = document.createElement('div'); box.className = 'gale'; if (c.lay) c.lay(box); else $('tint').after(box);
  const g = on = { c, box, t0: performance.now(), blown: 0, fading: 0, last: 0 }; if (!begin()) return g;
  box.append(canvas); const seed = R(0, 40); let W = 0, H = 0, q = innerWidth < 760 ? .9 : .55, slow = 0, n = 0;
  requestAnimationFrame(function step(now) {
    if (on !== g) return; if (!c.live() || !box.isConnected) return stop();
    requestAnimationFrame(step); const gap = now - g.last; if (gap < 24) return; g.last = now;      // 30 to 40 pictures a second are enough for smoke
    if (++n > 6 && gap > 60 && ++slow > 8 && q > .3) { q *= .7; slow = 0; W = 0; }
    if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; canvas.width = Math.round(W * q); canvas.height = Math.round(H * q); }
    const [a, b] = c.spots?.() || [c.me, c.foe], t = (now - g.t0) / 1000, since = (now - g.blown) / 1000, sent = g.blown ? clamp(since / .42 / c.T) : 0, out = g.fading ? clamp((now - g.fading) / g.long) : 0;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(prog); gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.span, H); gl.uniform2f(u.A, a.x, a.y); gl.uniform2f(u.B, b.x, b.y); gl.uniform1f(u.t, t); gl.uniform1f(u.U, (c.wide || 118) * (c.k < 1 ? .62 : 1)); gl.uniform4f(u.tint, ...(c.tint || [0, 0, 0, 0]));
    gl.uniform1f(u.front, g.blown ? sent * 1.5 : 0); gl.uniform1f(u.fill, g.blown ? 1 - Math.exp(-since / 2.6) : 0); gl.uniform1f(u.surge, g.blown ? Math.exp(-since * 1.5) : 0); gl.uniform1f(u.out_, out); gl.uniform1f(u.calm, .72 + .28 * Math.exp(-Math.max(0, since - 2) / 1.6)); gl.uniform1f(u.seed, seed); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Specks that are carried along.
    if (g.blown && sent === 1 && (!g.fading || c.tint && out < .5) && Math.random() < (c.tint && since > 3 ? .22 : .5)) { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1, dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, z = R(.02, .5), o = R(-70, 70) * c.k, v = R(520, 1000) * c.k; M.cast?.({ k: 'spark', x: a.x + dx * L * z - dy * o, y: a.y + dy * L * z + dx * o, vx: dx * v, vy: dy * v, w: R(10, 26) * c.k, h: R(1.5, 3), face: 1, life: R(350, 620), c: c.bits?.[0] || '#b7a4ff', c2: c.bits?.[1] || '#2a1a5e', a: c.tint ? .8 : .5, in: .3, out: .4 }); }
  });
  return g;
}
/* The bolt itself, over everything: black, with a violet edge, and frayed. */
function bolt(c, a, b, ms) {
  const q = Math.min(1.5, devicePixelRatio || 1), e = document.createElement('canvas'), x = e.getContext('2d'), t0 = performance.now(), L = Math.hypot(b.x - a.x, b.y - a.y) || 1, dx = (b.x - a.x) / L, dy = (b.y - a.y) / L, k = c.k;
  e.width = c.W * q; e.height = c.H * q; e.style.cssText = `position:absolute;inset:0;width:${c.W}px;height:${c.H}px`; $('fx').append(e);
  const strand = (far, n) => { const l = []; let o = 0; for (let i = 0; i <= n; i++) { o = o * .55 + R(-far, far); const z = i / n, keep = Math.sin(z * Math.PI) ** .5; l.push([z, o * keep]); } return l; };
  let lines = [], beat = -1; const FADE = 420 * c.T;
  requestAnimationFrame(function step(now) {
    const t = now - t0; if (!c.live() || t > ms + FADE) return e.remove(); requestAnimationFrame(step);
    const nb = Math.floor(t / (38 * c.T)); if (nb !== beat && t < ms + 120 * c.T) { beat = nb; lines = [strand(15 * k, 15), strand(30 * k, 12), strand(30 * k, 12), strand(46 * k, 10)]; }
    const head = clamp(t / ms), h = head * head * (1.6 - .6 * head), tail = Math.max(0, h - .85) + clamp((t - ms) / FADE) * .9, alpha = t < ms ? 1 : (1 - (t - ms) / FADE) ** 1.4;
    x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, c.W, c.H); x.lineCap = x.lineJoin = 'round';
    lines.forEach((l, i) => {
      const pts = l.filter(p => p[0] <= h && p[0] >= tail - .12).map(([z, o]) => [a.x + dx * L * z - dy * o, a.y + dy * L * z + dx * o]); if (pts.length < 2) return;
      pts[pts.length - 1] = [a.x + dx * L * h, a.y + dy * L * h]; x.beginPath(); pts.forEach((p, n) => (n ? x.lineTo(...p) : x.moveTo(...p)));
      for (const [w, tone, g] of i ? [[9, '#6a45e8', .22], [3.4, '#07040f', .95], [1, '#c9b8ff', .8]] : [[58, '#4a2bc4', .12], [34, '#6a45e8', .26], [19, '#05030b', .96], [2.2, '#e4daff', .85]]) { x.globalAlpha = g * alpha; x.lineWidth = w * k; x.strokeStyle = tone; x.stroke(); }
    });
    if (t < ms) { const hx = a.x + dx * L * h, hy = a.y + dy * L * h, f = x.createRadialGradient(hx, hy, 0, hx, hy, 46 * k); f.addColorStop(0, '#04020a'); f.addColorStop(.38, '#0a0518f0'); f.addColorStop(.55, '#8a66ffaa'); f.addColorStop(1, '#4a2bc400'); x.globalAlpha = 1; x.fillStyle = f; x.beginPath(); x.arc(hx, hy, 46 * k, 0, TAU); x.fill();
      for (let i = 0; i < 2; i++) M.cast?.({ k: 'smoke', x: hx + R(-14, 14) * k, y: hy + R(-14, 14) * k, vx: dx * R(20, 120), vy: dy * R(20, 120), w: R(70, 130) * k, life: R(520, 900), c: '#5d4b8c', c2: '#08050f', a: .75, s0: .5, s1: 1.4, in: .05, out: .6, spin: R(-2, 2) }); }
  });
}
/* Both players stand in it from here on. Asked for again in the same duel (another pair of 11s), a new bolt feeds the wind. */
async function shadow(c) {
  const s = c.T, [a, b] = c.spots?.() || [c.me, c.foe], CHARGE = 420 * s, FLY = 300 * s, g = on && on.c.live() && !on.fading ? on : blow(c);
  T.sfx('gale', { charge: CHARGE, fly: FLY, pan: T.panOf(a.x), to: T.panOf(b.x) });
  // It gathers in the challenger's hand first.
  M.cast?.({ k: 'glow', x: a.x, y: a.y, w: a.size * 3, life: CHARGE / s + 120, c: '#5a38d8', a: .75, in: .5, out: .2 });
  for (let i = 0; i < 22; i++) { const w = R(0, TAU), d = R(110, 230) * c.k; M.cast?.({ k: i % 2 ? 'spark' : 'smoke', from: { x: a.x + Math.cos(w) * d, y: a.y + Math.sin(w) * d }, via: { x: a.x + Math.cos(w + .9) * d * .6, y: a.y + Math.sin(w + .9) * d * .6 }, goal: { x: a.x, y: a.y }, face: i % 2, w: i % 2 ? R(14, 30) : R(50, 90) * c.k, h: i % 2 ? 3 : undefined, delay: R(0, 160), life: R(230, 330), c: i % 2 ? '#cbbcff' : '#4a3a78', c2: '#0a0616', a: .8, in: .2, out: .15 }); }
  await wait(CHARGE); if (!c.live()) return;
  bolt(c, a, b, FLY); M.flash(a.x, a.y, a.size * 2.2, '#8f6bff', { life: 260 }); T.quake(4, 160); g.blown = performance.now() + FLY * .25;
  await wait(FLY); if (!c.live()) return;
  c.hit(); T.quake(11, 460); M.flash(b.x, b.y, b.size * 3.4, '#7a55ff', { life: 420 }); M.flash(b.x, b.y, b.size * 1.2, '#efe8ff', { life: 170 }); M.cast?.({ k: 'ring', x: b.x, y: b.y, w: b.size * 5.5, s0: .1, s1: 1, pow: 3, life: 700, c: '#9a7cff', a: .8, in: 0, out: .75 }); M.sparks(b.x, b.y, 34, '#d8ccff', { speed: [160, 980], c2: '#4a2bc4' });
  M.spray?.(12, { k: 'smoke', x: b.x, y: b.y, size: [90 * c.k, 190 * c.k], speed: [60, 420], drag: 2.2, s0: .5, s1: 1.5, life: [700, 1300], c: '#53427f', c2: '#07040e', a: .8, in: .04, out: .6 }); M.cast?.({ k: 'edge', x: c.W / 2, y: c.H / 2, w: c.W, h: c.H, life: 900, c: '#3a1fb0', a: .55, in: 0, out: .9 });
  await wait(700 * s);
}
/* A colour is locked: air in that colour streams from the cards in the middle to whoever locked it, for as long as the lock
   lasts (c.holds). After the first gust it calms down a little, so that the cards stay easy to read. tone: '#rrggbb' */
async function draught(c, tone) {
  const s = c.T, rgb = [1, 3, 5].map(i => parseInt(tone.slice(i, i + 2), 16) / 255), g = blow({ ...c, wide: 165, tint: [...rgb, 1], bits: ['#ffffff', tone] }), [a, b] = c.spots();
  g.blown = performance.now(); T.sfx('draught', { ms: 3000 * s, pan: T.panOf(a.x), to: T.panOf(b.x) });
  M.flash(a.x, a.y, 210 * c.k, tone, { life: 380, a: .7 }); M.cast?.({ k: 'ring', x: a.x, y: a.y, w: 340 * c.k, s0: .9, s1: .2, pow: 1.4, life: 460, c: tone, a: .55, in: .1, out: .4 });
  await wait(400 * s); if (!c.live() || on !== g) return;
  M.flash(b.x, b.y, 260 * c.k, tone, { life: 620, a: .5 }); await wait(900 * s); while (on === g && c.live() && c.holds()) await new Promise(r => setTimeout(r, 120)); if (on === g) await end(1200 * s);
}
/* The duel is over: the air stands still and the smoke thins out. */
async function end(ms = 1700) { const g = on; if (!g || g.fading) return; g.fading = performance.now(); g.long = ms; await wait(ms); if (on === g) stop(); }
return { shadow, draught, end, stop, warm, get on() { return !!on; } };
};
