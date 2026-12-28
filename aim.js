/* Roulette, the last turn: the room goes black, a wide beam of light opens from the token in the middle, searches the table, and
   narrows in on whoever had it. Then a shot. Painted over the table by the graphics card with the tools of zero.js (the kit).
   ui.js tells what it gets (c): the token, who it is, and what the shot does. */
window.TrinityAim = (T, kit) => {
const { M, wait } = T, cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); }, mix = (a, b, q) => a + (b - a) * q;

/* A: the token. B: the middle of whoever it is. v: half the angle of the beam, where it points, how bright, how dark the room is. w: how far it reaches in px, time since the shot, how locked it is. pool: half the size of the place it lights up */
const BEAM = kit.FULL + `
uniform vec4 w, pool;
void main(){
  vec2 P = spot(), q = P - A, d = dir(v.y), n = vec2(-d.y, d.x); float r = length(q), x = dot(q, d), y = dot(q, n), a = atan(y, x), hit = w.y, lock = w.z, far = r / w.x;
  float edge = (v.x - abs(a)) * r, blur = 5. + r * .022, in_ = smoothstep(-blur, blur, edge) * smoothstep(1.12, .86, far), fall = 1.25 - .62 * clamp(far, 0., 1.);
  vec3 c = mix(vec3(1., .90, .70), vec3(1., .80, .62), lock); vec3 l = vec3(0.);
  // Smoke that hangs in the room, and dust that glitters in the light.
  float mist = fbm(q / U * 1.5 + vec2(t * .16, -t * .11) + seed), thin = fbm(q / U * 4.2 - vec2(t * .28, t * .1)), glint = 0.;
  for (int i = 0; i < 2; i++) { vec2 g = q / U * (7. + float(i) * 5.) + vec2(t * .22, t * (.35 - .5 * float(i))) + float(i) * 7.; vec2 k = floor(g), f = fract(g) - .5 - .32 * (vec2(hash(k + seed), hash(k + 3.1 + seed)) - .5) * 2.; float h = hash(k + 8.8); glint += step(.80, h) * exp(-dot(f, f) * (150. - 60. * h)) * (.5 + .5 * sin(t * (2. + 5. * h) + h * 40.)); }
  l += c * in_ * fall * (.07 + .34 * mist * mist + .20 * thin * thin + glint * .75);
  l += c * exp(-abs(edge) / (2.5 + r * .008)) * smoothstep(1.05, .5, far) * step(0., x + r * .3) * .30;             // the sides of the triangle
  l += c * exp(-abs(y) / (U * .10 + r * .10)) * smoothstep(0., .06, far) * in_ * .13 * fall;                       // the heart of the beam
  // Where it lands.
  vec2 g = (P - B) / pool.xy; float R0 = length(g), land = smoothstep(1.12, .80, R0) * lock, ring = exp(-pow((R0 - .97) * 16., 2.)) * lock; l += c * (land * (.05 + .07 * mist) + ring * .16);
  // The lamp itself.
  float h = r / U; l += c * (exp(-h * 3.6) * .9 + exp(-h * h * 42.) * 1.1); l *= v.z;
  float lit = max(in_ * fall * .97, land * .92) * min(1., v.z), cover = v.w * .975 * (1. - clamp(lit, 0., .94));
  if (hit >= 0.) {      // the shot
    float f = exp(-hit * 15.), s = abs(sin(a * 4.5 + seed)) * .6 + .4 * noise(vec2(a * 6., seed)); l += vec3(1., .86, .6) * f * (exp(-h * 1.1) * 1.8 + pow(s, 5.) * exp(-h * 1.6) * 2. + in_ * .55);
    float along = smoothstep(0., .02, far) * step(0., x) * smoothstep(length(B - A) + 6., length(B - A) - 6., x), run = exp(-hit * 11.); l += vec3(1., .93, .78) * along * (exp(-y * y / 10.) * 1.8 + exp(-abs(y) / 16.) * .5) * run; cover *= 1. - .35 * f;
    float e = h - 4.4 * (1. - exp(-hit * 5.)); l += vec3(1., .8, .55) * exp(-e * e * 60.) * exp(-hit * 6.) * .4;
  }
  l = 1. - exp(-l * 1.35); color = vec4(l, clamp(cover, 0., 1.));
}`;

const LOCK = 2050, SHOT = 2520, LIFE = 3700;
/* c.at, c.to: from where and to whom. c.pool(): where their cards lie, and half the size of that. c.hit(): the bullet arrives. c.miss: it is turned away. */
async function roulette(c) {
  const s = c.T; let lies = c.pool(), looked = 0; const dx = c.to.x - c.at.x, dy = c.to.y - c.at.y, D = Math.hypot(dx, dy) || 1, way = Math.atan2(dy, dx), U = c.W < 760 ? 74 : 118, tight = Math.max(.13, Math.min(.27, Math.atan(lies.w * .5 / D))), WIDE = 1.12, all = Math.hypot(c.W, c.H) * .72, reach = D + Math.max(lies.h, 60) + 30, turn = Math.random() < .5 ? -1 : 1;
  T.duck?.(LIFE * s); T.sfx('aimed', { lock: LOCK * s, shot: SHOT * s, pan: T.panOf(c.at.x), to: T.panOf(c.to.x), miss: !!c.miss });
  const shown = kit.full(c, 'aim', BEAM, U, LIFE, t => {
    if (t > .9 + .8 * looked && looked < 2) { looked++; lies = c.pool(); }      // your own hand draws together once your turn is over
    const ms = t * 1000, open = soft((ms - 330) / 420), q = soft((ms - 620) / (LOCK - 620)), left = (1 - q) ** 1.35, u = (ms - SHOT) / 1000, gone = soft((ms - SHOT - 260) / 620);
    const swing = turn * left * (1.05 * Math.sin(1.1 + ms / 1000 * 4.1) + .22 * Math.sin(ms / 1000 * 9.3)), shiver = ms < SHOT && ms > LOCK ? .004 * Math.sin(ms * .09) : 0, blink = ms < 760 && ms > 330 ? (Math.sin(ms * .11) > -.35 ? 1 : .35) : 1;
    return { A: [c.at.x, c.at.y], B: [lies.x, lies.y], v: [Math.max(.02, mix(tight, WIDE, left) * open), way + swing + shiver, open * blink * mix(1, 1.25, soft((ms - LOCK) / 160)) * (1 - gone), soft(ms / 300) * (1 - soft((ms - SHOT - 330) / 760))], w: [mix(reach, all, left), u, soft((ms - LOCK + 260) / 300), 0], pool: [lies.w, lies.h, 0, 0] };
  });
  if (!shown) { const e = document.createElement('div'); e.className = 'fxp'; e.style.cssText = `left:${c.W / 2}px;top:${c.H / 2}px;width:${c.W}px;height:${c.H}px;background:radial-gradient(ellipse ${lies.w * 1.3}px ${lies.h * 1.5}px at ${c.to.x}px ${c.to.y}px,#0000 60%,#000 100%)`; T.$('fx').append(e); kit.anim(e, { opacity: [0, 1, 1, 0], offset: [0, .1, .75, 1] }, LIFE * s); setTimeout(() => e.remove(), LIFE * s); }
  await wait(SHOT * s); if (!c.live()) return;
  const ux = dx / D, uy = dy / D, k = c.k, { x, y } = c.at;
  M.sparks(x, y, 20, '#ffcf7a', { way, wide: .5, speed: [300, 1100], c2: '#ff6a1f' }); T.quake(8, 320);
  for (let i = 0; i < 9; i++) M.cast?.({ k: 'smoke', x: x + ux * i * 6, y: y + uy * i * 6, vx: ux * (20 + Math.random() * 150), vy: uy * (20 + Math.random() * 150) - 26, drag: 2, w: (30 + Math.random() * 34) * k, s0: .4, s1: 2, life: 800 + Math.random() * 900, c: '#d8cfd2', c2: '#4b4048', a: .4, in: .05, out: .7, spin: Math.random() * 2 - 1 });
  await wait(55 * s); if (!c.live()) return;
  c.hit(ux, uy); await wait(520 * s);
}
return { roulette, warm: () => kit.warm('aim', BEAM) };
};
