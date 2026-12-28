/* Four more ways of winning a duel, from the store, painted by the graphics card with the tools of zero.js (the kit): a beam of
   light, a storm of arrows (drawn on a canvas), a meteor and an anvil. The meteor and the anvil are not for sale at the moment (wares.js). effects.js gives them out in the slot 'finish', and tells what they get (c). */
window.TrinityBlows = (T, kit) => {
const { M, wait } = T, { HEAD, FULL, paint, full, unitOf, dusk, drift, shatter, edge, anim } = kit, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];
const later = (c, ms, f) => setTimeout(() => { if (c.live()) f(); }, ms * c.T);

/* ---------- the beam ---------- */
/* v: how far it has gathered (0 to 1), time since it fired, where it began to burn (x), when it dies out */
const LASER = FULL + `
const vec3 ICE = vec3(.42, .92, 1.), VIO = vec3(.62, .26, 1.), WHITE = vec3(1.);
void main(){
  vec2 P = spot(); float u = v.y, charge = v.x; vec2 d = B - A; float L = length(d); d /= L; vec2 n = vec2(-d.y, d.x), a = (P - A) / U, b = (P - B) / U; float x = dot(a, d), y = dot(a, n), l1 = L / U; vec3 l = vec3(0.); float cover = 0.;
  // It locks on: rings and marks that close in, turn, and hold still.
  { float on = ease(.02, .16, charge) * (1. - ease(.0, .1, u)), z = mix(2.3, 1., 1. - pow(1. - clamp(charge * 1.35, 0., 1.), 3.)), r = length(b) / z, k = atan(b.y, b.x), w = .011 / z, lock = ease(.74, .78, charge), s = 0.; float t1 = k + t * 1.5 * (1. - lock), t2 = k - t * 2.4 * (1. - lock);
    s += line(r - 1.02, w) * step(.16, abs(fract(t1 / 6.28318 * 3.) - .5)) + line(r - .86, w * .7) * step(.3, abs(fract(t2 / 6.28318 * 4.) - .5)) * .9 + line(r - 1.12, w * 2.4) * step(abs(fract(t1 / 6.28318 * 4.) - .5), .045) + line(r - .94, w * 2.6) * step(.86, fract(k / 6.28318 * 60.)) * .4;
    vec2 q = abs(b / z); s += (line(q.y, w * .7) * smoothstep(.18, .2, q.x) * smoothstep(.62, .6, q.x) + line(q.x, w * .7) * smoothstep(.18, .2, q.y) * smoothstep(.62, .6, q.y)) * .8; vec2 c = abs(q - vec2(.72 + .1 * (1. - lock))); s += (line(max(c.x, c.y) - .1, w) * step(.02, (.82 - q.x) + (.82 - q.y) - .18) + 0.) * lock * step(q.x + q.y, 1.72) * step(1.36, q.x + q.y);
    l += (mix(vec3(1., .20, .24), ICE, 0.) * s * (1. + lock * (.5 + .5 * sin(t * 44.)) * .9) + vec3(1., .1, .14) * exp(-r * r * 2.6) * .10) * on; }
  // The light gathers in front of the winner.
  { float r = length(a), k = atan(a.y, a.x), live = u < 0. ? charge : exp(-u * 1.7) * (1. - ease(v.w - .1, v.w + .1, u)), R0 = .05 + .24 * live, lr = log(r + .06); vec2 s = dir(k + lr * 1.7 + t * 3.) ; float th = pow(1. - abs(2. * noise(s * 5. + vec2(lr * 1.4 + t * 5., seed)) - 1.), 7.) * smoothstep(2.3, .4, r) * smoothstep(.08, .4, r), sw = fbm(vec2(k * 2., 0.) + a * 7. / max(R0, .02) * .22 + vec2(t * 3., -t * 2.));
    if (u < .1) l += mix(VIO, ICE, smoothstep(1.4, .2, r)) * th * charge * 1.5; l += (WHITE * exp(-pow(r / R0, 2.) * 2.4) * 2.2 + ICE * exp(-pow(r / R0, 2.) * .7) * (.35 + sw) * 1.3 + VIO * exp(-r / R0 * 1.05) * .55) * live; float e = r - R0 * (1.7 + .25 * sin(t * 40.)); l += ICE * exp(-e * e * 1400.) * live * .7;
    l += ICE * exp(-abs(y) * 60.) * smoothstep(l1, 0., x) * step(0., x) * step(u, 0.) * ease(.5, 1., charge) * (.12 + .25 * step(.5, noise(vec2(t * 40., 1.)))); }
  if (u >= 0.) {
    float open = ease(0., .035, u) * (1. - ease(v.w - .16, v.w, u)), w = (.20 + .03 * sin(u * 90.) + .16 * exp(-u * 14.)) * open + .001, in_ = step(0., x) * smoothstep(l1 + .1, l1 - .02, x), Y = y / w, run = x * 1.3 - u * 19.;
    float f1 = fbm(vec2(run * .9, Y * 1.4 + seed)), f2 = pow(1. - abs(2. * noise(vec2(run * 1.6 + f1 * 2., Y * 2.2)) - 1.), 5.), hel = 0.; for (int i = 0; i < 2; i++) { float s = (i == 0 ? 1. : -1.) * sin(x * 5.2 - u * 34. + noise(vec2(x * 2., u * 12.)) * 1.4) * (1.25 + .3 * sin(u * 30.)); hel += exp(-pow((Y - s) / .17, 2.)); }
    vec3 beam = WHITE * exp(-Y * Y * 1.9) * 3.2 + ICE * exp(-abs(Y) * 1.15) * (.8 + f1 * 1.1) + VIO * exp(-abs(Y) * .42) * (.32 + .5 * f2) + mix(ICE, WHITE, .4) * hel * .85; l += beam * in_ * open; cover = max(cover, exp(-Y * Y * .8) * in_ * open * .95);
    // Where it strikes: it splashes back, and everything glows.
    float r = length(b), k = atan(b.y, b.x), sp = pow(noise(dir(k) * 7. + vec2(seed, u * 7.)) * noise(dir(k) * 19. - u * 5.), 1.7) * 6.5; l += (mix(VIO, ICE, exp(-r * 1.2)) * sp * smoothstep(2.3, .1, r) * (.55 + .45 * noise(vec2(r * 4. - u * 15., k * 3.))) + WHITE * exp(-r * r * 9.) * 2.4 + ICE * exp(-r * 2.1) * .8) * open; cover = max(cover, exp(-r * r * 6.) * open * .9);
    for (int i = 0; i < 2; i++) { float q = u - float(i) * .24; if (q > 0.) { float e = r - 2.7 * (1. - exp(-q * 4.)); l += (WHITE * exp(-e * e * 900. / (1. + q * 9.)) + ICE * exp(-abs(e) * 6.) * step(e, 0.) * .3) * exp(-q * 4.2); } }
    // The trail it burns, white hot and then red.
    vec2 q = (P - vec2(v.z, B.y)) / U; float x1 = (B.x - v.z) / U, s = clamp(q.x / (abs(x1) > .01 ? x1 : .01), 0., 1.), dd = length(q - vec2(s * x1, (noise(vec2(q.x * 5., seed)) - .5) * .09)), cool = exp(-max(0., u - s * v.w * .8) * 2.3) * step(s * v.w * .8 - .02, u + .001), rough = .055 + .03 * noise(P / U * 16.); l += (mix(vec3(1., .18, .05), vec3(1., .85, .6), cool) * exp(-pow(dd / rough, 2.)) * 1.8 + vec3(1., .22, .06) * exp(-dd * 7.) * .4) * cool; cover = max(cover, exp(-pow(dd / rough / 1.7, 2.)) * smoothstep(0., .2, cool) * .85);
    l += ICE * exp(-u * 16.) * exp(-r * r * .25) * 1.4;
  }
  l = 1. - exp(-l * 1.2); color = vec4(l, cover);
}`;

/* ---------- the arrows ---------- */
/* The pictures are drawn once: an arrow that points to the right with its tip at the end, the same one close to the eye and out
   of focus, and the streak it leaves in the air. */
let quiver_ = null;
function quiver() {
  if (quiver_) return quiver_;
  const sheet = (w, h, f) => { const e = document.createElement('canvas'); e.width = w; e.height = h; f(e.getContext('2d')); return e; };
  const arrow = sheet(480, 64, g => {
    const poly = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); }, wood = g.createLinearGradient(0, 27, 0, 37); [[0, '#f3cf9a'], [.35, '#b67c46'], [1, '#3a2010']].forEach(([a, b]) => wood.addColorStop(a, b));
    // the feathers
    for (const up of [-1, 1]) { poly(up < 0 ? '#a3222f' : '#5c0f1a', [26, 32], [8, 32 + up * 25], [92, 32 + up * 21], [122, 32]); g.strokeStyle = '#1b0508b0'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(34 + i * 10, 32); g.lineTo(16 + i * 9.6, 32 + up * 24); g.stroke(); } poly('#f1e3c8', [70, 32 + up * 3], [64, 32 + up * 22], [76, 32 + up * 21.6], [84, 32 + up * 3]); }
    g.fillStyle = wood; g.fillRect(16, 28, 392, 8.5); g.fillStyle = '#1a0d06'; g.fillRect(10, 27, 9, 11); g.fillStyle = '#e9d7b4'; for (const a of [126, 134, 388, 396]) g.fillRect(a, 27, 4, 11);
    poly('#eef2f8', [474, 32], [408, 15], [420, 32]); poly('#79828f', [474, 32], [408, 49], [420, 32]); poly('#c3cad6', [474, 32], [420, 29], [400, 32], [420, 35]); g.strokeStyle = '#ffffffc0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(474, 32); g.lineTo(408, 15); g.stroke();
  });
  const soft_ = sheet(620, 120, g => { g.filter = 'blur(9px) brightness(.5)'; g.drawImage(arrow, 60, 26, 500, 68); }), dark = sheet(480, 64, g => { g.filter = 'blur(3px)'; g.drawImage(arrow, 0, 0); g.filter = 'none'; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, 480, 64); });
  const streak = sheet(256, 32, g => { const im = g.createImageData(256, 32); for (let b = 0; b < 32; b++) for (let a = 0; a < 256; a++) { const v = Math.exp(-(((b - 15.5) / 5) ** 2)) * (a / 255) ** 2.2, i = (b * 256 + a) * 4; im.data.set([255, 214 + 30 * a / 255, 150 + 80 * a / 255, 255 * v], i); } g.putImageData(im, 0, 0); });
  return quiver_ = { arrow, soft: soft_, dark, streak };
}

/* ---------- the meteor ---------- */
/* ang: time since it struck. ax: where it comes from. */
const METEOR = HEAD + `
void main(){
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * S; p.y = -p.y; float u = ang, r0 = length(p); vec3 l = vec3(0.); float cover = 0.; const vec3 FIRE = vec3(1., .34, .06), HOT = vec3(1., .82, .46);
  if (u < 0.) {
    float q = clamp(1. + u / boom, 0., 1.), z = mix(2.1, .92, q); vec2 e = normalize(ax), n = vec2(-e.y, e.x), c = e * (1. - q) * 5.6, d = p - c; float x = dot(d, e), y = dot(d, n), R0 = .42 * z, r = length(d), w = R0 * (1.02 + .34 * max(x, 0.)) ;
    // It lights up the place where it is going to land.
    l += FIRE * exp(-r0 * r0 * 1.3) * q * q * .5; float mark = length(vec2(p.x, p.y / .6)) - mix(2.2, .5, q); l += FIRE * exp(-mark * mark * 260.) * q * .7 * smoothstep(1., .85, q);
    // The tail: flames that are torn off it, and smoke further back.
    float s = x / R0, f1 = fbm(vec2(s * .55 - t * 5.5, y / R0 * 1.5 + seed)), f2 = fbm(vec2(s * 1.2 - t * 9., y / R0 * 2.8 + f1 * 2.)), body = smoothstep(1.18, .2, abs(y) / w + (f1 - .5) * 1.5) * smoothstep(-1.05, -.2, s) * smoothstep(11., 1., s + f1 * 3.), heat = body * (f2 * 1.5 + .35) * smoothstep(9., -.6, s);
    vec3 fl = FIRE * smoothstep(.08, .6, heat) * 1.7 + HOT * pow(smoothstep(.35, 1.1, heat), 1.5) * 1.6 + vec3(.8, .05, .02) * smoothstep(0., .3, heat) * .5; float sm = body * smoothstep(2., 6., s) * smoothstep(.4, .7, f1); l += fl; cover = max(cover, clamp(heat * .9, 0., .85)); l = mix(l, vec3(.10, .07, .07), sm * .5); cover = max(cover, sm * .55);
    // The rock, with fire in its cracks and a white bow of heat in front.
    float lump = (fbm(dir(atan(y, x) + t * 2.2) * 1.8 + seed) - .5) * .34; float rr = r / (R0 * (1. + lump)); if (rr < 1.) { vec3 N = vec3(d / R0, sqrt(max(0., 1. - rr * rr))); vec2 sp = turn(t * 2.2) * N.xy; float g = fbm(sp * 3.4 + N.z * 1.4 + seed), cr = pow(1. - abs(2. * fbm(sp * 2.6 + N.z + 5. + seed) - 1.), 9.), li = clamp(dot(N, normalize(vec3(-e * .9, .55))), 0., 1.); vec3 rock = mix(vec3(.055, .035, .035), vec3(.34, .22, .18), g) * (.25 + 1.2 * li) + FIRE * pow(1. - N.z, 2.) * .9 + (FIRE * 2.2 + HOT * cr) * smoothstep(.25, .85, cr) * 1.5; float in_ = smoothstep(1., .95, rr); l = mix(l, rock, in_); cover = max(cover, in_); }
    float bow = length(vec2(x + R0 * .16, y * .88)) - R0 * 1.1; l += (HOT * 1.4 + .3) * exp(-bow * bow * 160. / (z * z)) * smoothstep(.35, -.6, s) * 1.1;
  } else {
    broken(l, cover, p, u, FIRE, 1.7, 1.25);
    float o = max(u, 0.); vec4 b = blast(vec2(p.x * .9, p.y * 1.06 + o * .18), u * .82 + .06, HOT, FIRE, vec3(.085, .07, .07)); l = l * (1. - b.a * .92) + b.rgb * 1.12; cover = max(cover, b.a * .96);
    vec2 g = vec2(p.x, (p.y - .05) / .6); float r = length(g), a = atan(g.y, g.x), ray = pow(noise(dir(a) * 8. + seed) * noise(dir(a) * 21. - seed), 2.) * 8.; l += mix(FIRE, HOT, exp(-r0)) * ray * smoothstep(3.2 * (1. - exp(-u * 6.)), 0., r0) * exp(-u * 4.6);
    float tongues = pow(fbm(vec2(a * 5., r * 2.2 - u * 3.4) + seed), 2.) * smoothstep(1.7, .3, r) * ease(.15, .5, u) * (1. - ease(1., 1.9, u)); l += (FIRE * 1.6 + HOT * tongues) * tongues * 1.5; l += vec3(1., .9, .75) * exp(-u * 15.) * exp(-r0 * r0 * .6) * 2.4;
  }
  l = 1. - exp(-l * 1.3); l *= smoothstep(S, S * .8, r0); cover *= smoothstep(S, S * .8, r0); color = vec4(l, max(cover, 0.));
}`;

/* ---------- the anvil ---------- */
/* A real one: every ray is followed until it meets the iron. ang: time since it landed. boom: how long it falls. */
const ANVIL = HEAD + `
float box3(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float iron(vec3 p){
  float foot = box3(p - vec3(0., .11, 0.), vec3(.62, .11, .36), .04); foot = max(foot, -(length(vec2(abs(p.x) - .72, p.y + .02)) - .2)); float h = clamp((p.y - .2) / .42, 0., 1.), waist = box3(p - vec3(0., .42, 0.), vec3(mix(.40, .52, h * h) - .12 * sin(h * 3.14), .28, mix(.27, .27, h) - .06 * sin(h * 3.14)), .05);
  float top = box3(p - vec3(.12, .84, 0.), vec3(.74, .19, .29), .025), d = smin(smin(foot, waist, .12), top, .1); float x = clamp((-p.x - .58) / .92, 0., 1.), rr = .27 * sqrt(1. - x * .985) * (1. - x * .25); vec3 q = p - vec3(0., .85 + .13 * x, 0.); float horn = max(length(q.yz) - rr, max(-p.x - 1.5, p.x + .55)) * .75; d = smin(d, horn, .05);
  float hole = max(abs(p.x - .66) - .06, abs(p.z) - .06); return max(d, -max(hole, .9 - p.y));
}
void main(){
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * S; p.y = -p.y; float u = ang, r0 = length(p); vec3 l = vec3(0.); float cover = 0.; const vec3 WARM = vec3(1., .72, .36);
  float q = clamp(1. + u / boom, 0., 1.), high = u < 0. ? (1. - q) : 0., leave = ease(1.25, 1.75, u); vec2 g = vec2(p.x, (p.y - .05) / .6);
  { float z = mix(1.5, .95, q), sh = exp(-dot(g, g) / (z * z * .8)) * (u < 0. ? q * q * .85 : (1. - leave) * .8); cover = max(cover, sh); }
  if (u >= 0.) broken(l, cover, p, u, WARM * .8, .5, .9);
  if (abs(p.x) < 2.4) {
    float A0 = .52, ca = cos(A0), sa = sin(A0), lift = high * 6. + (u > 0. ? .16 * abs(sin(u * 12.)) * exp(-u * 9.) : 0.), sink = leave * 0.; vec3 dir_ = vec3(0., -sa, -ca), up = vec3(0., ca, -sa), o = vec3(p.x, 0., 0.) + up * (-p.y + .02) / 1. - dir_ * 4.; o /= 1.12; float yaw = -.42 + high * .5 + (u > 0. ? .05 * sin(u * 26.) * exp(-u * 8.) : 0.), cy = cos(yaw), sy = sin(yaw); mat3 m = mat3(cy, 0., sy, 0., 1., 0., -sy, 0., cy); vec3 pos = o - vec3(0., lift - sink, 0.); pos = m * pos; vec3 dd = m * dir_; float d = 9., far = 0.; bool hit = false;
    for (int i = 0; i < 54; i++) { d = iron(pos + dd * far); if (d < .003) { hit = true; break; } far += d * .9; if (far > 8.) break; }
    if (hit) {
      vec3 at = pos + dd * far; vec2 e = vec2(.004, 0.); vec3 N = normalize(vec3(iron(at + e.xyy) - iron(at - e.xyy), iron(at + e.yxy) - iron(at - e.yxy), iron(at + e.yyx) - iron(at - e.yyx))), sun = normalize(m * vec3(-.55, .8, .5)), H = normalize(sun - dd); float grain = fbm(at.xz * 9. + at.y * 7. + seed), fine = noise(at.xy * 60. + at.z * 40.), dif = max(0., dot(N, sun)), spec = pow(max(0., dot(N, H)), 46.), rim = pow(1. - max(0., dot(N, -dd)), 3.), top = smoothstep(.985, 1., N.y) * step(1., at.y);
      vec3 c = mix(vec3(.055, .055, .066), vec3(.20, .20, .235), grain) * (.32 + 1.5 * dif) * (.85 + .3 * fine); c = mix(c, vec3(.40, .41, .46) * (.5 + .8 * dif) * (.8 + .35 * grain), top); c += vec3(1., .93, .82) * spec * (.45 + .8 * top) + vec3(.38, .48, .72) * rim * .4 + WARM * rim * .25; float edge_ = smoothstep(.12, 0., abs(at.y - 1.03)) * (1. - top); c += vec3(.5, .48, .46) * edge_ * .22;
      // 1000, struck into the side of it.
      if (abs(N.z) > .7 && at.z > 0. && abs(at.y - .84) < .11 && at.x > -.34 && at.x < .5) { float cx = (at.x + .34) / .21, i = floor(cx); vec2 f = vec2(fract(cx) - .5, (at.y - .84) / .21); float s = i < .5 ? max(abs(f.x) - .07, abs(f.y) - .36) : abs(max(abs(f.x) * 1.25, abs(f.y)) - .30) - .065; c = mix(c, c * .22 + WARM * .02, smoothstep(.03, -.02, s)); c += .2 * smoothstep(.05, .02, abs(s - .03)) * step(f.y, 0.); }
      float shade = smoothstep(-.05, .3, at.y); c *= .45 + .55 * shade; float burn = fbm(at.xy * 3. + at.z + seed), left = leave > 0. ? smoothstep(leave * 1.2 - .08, leave * 1.2, burn + .05) : 1.; c += WARM * smoothstep(.12, 0., burn + .05 - leave * 1.2) * step(.001, leave) * 2.4; l = mix(l, c * 1.5, left); cover = max(cover * (1. - left), left) ; cover = max(cover, left);
    }
  }
  if (u < 0.) { float s = abs(p.x) / (1.05 - .3 * q); float air = pow(noise(vec2(p.x * 11., -p.y * .5 + t * 14.)), 4.) * smoothstep(1., .6, s) * smoothstep(-.1, -1.2, p.y + high * 0.) * ease(.05, .5, q); l += vec3(.8, .85, 1.) * air * .7; }
  if (u >= 0.) {
    vec4 b = blast(vec2(p.x * .72, (p.y - .1) * 1.5), u * .9 + .04, vec3(1., .9, .75), vec3(.30, .24, .18), vec3(.20, .175, .15)); float low = smoothstep(-.75, .2, p.y) * .9; l = l * (1. - b.a * .8 * low) + b.rgb * low; cover = max(cover, b.a * .85 * low); float e = r0; l += WARM * exp(-u * 18.) * exp(-e * e) * 1.4;
  }
  l = 1. - exp(-l * 1.3); l *= smoothstep(S, S * .8, r0); cover *= smoothstep(S, S * .8, r0); color = vec4(l, max(cover, 0.));
}`;
const SRC = { laser: LASER, meteor: METEOR, anvil: ANVIL };

/* The time in a picture whose blow comes when the sound says so: it waits just before it. */
const clock = (c, B) => { const t0 = performance.now(); let hit = 0; return { strike() { hit = performance.now(); }, now: () => { const n = performance.now(); return hit ? (n - hit) / 1000 / c.T : Math.min((n - t0) / 1000 / c.T - B, -.004); } }; };
const tremble = (c, list, ms, late = 0, z = 1) => list.forEach((p, i) => p.s.animate({ rotate: ['0deg', `${1.5 * z}deg`, `${-1.5 * z}deg`, '0deg'], translate: ['0 0', '1px -1px', '-1px 1px', '0 0'] }, { duration: 120 * c.T, iterations: Math.max(1, Math.floor((ms - late) / (120 * c.T))), delay: late + i * 9 }));

async function laser(c) {
  const { me, x, y, k, T: s, lead } = c, from = { x: me.x, y: me.y - 30 * k }, u = unitOf(c) * .9, ms = lead / s, LAST = .82, B = clock(c, ms / 1000), x0 = c.box.l + (c.box.r - c.box.l) * .08, x1 = c.box.r - (c.box.r - c.box.l) * .08, way = Math.random() < .5 ? [x0, x1] : [x1, x0];
  T.sfx('laser', { charge: lead, pan: T.panOf(from.x), to: T.panOf(x) }); dusk(c, ms + 1300, '#03060c'); const list = c.pieces();
  const spot = () => { const u = B.now(); return u < 0 ? x : way[0] + (way[1] - way[0]) * Math.min(1, u / LAST / .8) ** 1.15; };
  full(c, 'laser', LASER, u, ms + 2300, t => { const w = B.now(); return { A: [from.x, from.y], B: [spot(), y], v: [Math.min(1, t * 1000 / ms), w, way[0], LAST] }; });
  tremble(c, list, lead, lead * .5, .8); await c.blow(); if (!c.live()) return;
  B.strike(); c.hit(); T.quake(12, LAST * 1000); edge(c, '#58b8ff', .55, 1000); let t0 = performance.now();
  // Card after card goes as the beam passes over it.
  for (const p of list) { const at = Math.max(0, Math.min(1, (p.cx - way[0]) / (way[1] - way[0] || 1))) ** .87 * LAST * .8 * 1000; p.s.animate({ translate: ['0 0', '2px -2px', '-2px 1px', '0 0'] }, { duration: 60 * s, iterations: Math.max(1, Math.round(at / 60)) }); later(c, at, () => { anim(p.s, { filter: ['brightness(1.3)', 'brightness(2.4) sepia(.5) hue-rotate(150deg)', 'brightness(3) sepia(.6) hue-rotate(150deg) blur(5px)'], opacity: [1, .7, 0], transform: ['none', 'scale(1.04)', `translate(${R(-14, 14)}px,${R(-34, -10)}px) scale(1.12)`] }, 230 * s, { easing: 'linear' }); M.sparks(p.cx, p.cy, 11, '#d6f8ff', { speed: [160, 980], c2: '#9a4aff', life: [260, 800] }); M.motes(p.cx, p.cy, 7, '#9feaff', { dx: 20 * k, dy: 36 * k }); }); }
  const spray = () => { if (!c.live() || performance.now() - t0 > LAST * 900 * s) return; M.sparks(spot(), y, 3, '#c9f8ff', { speed: [300, 1500], c2: '#ff6a3a' }); requestAnimationFrame(spray); }; spray();
  await wait(LAST * 1000 * s); if (!c.live()) return; drift(c, u, 0); M.spray(8, { k: 'smoke', x, y, dx: c.wide * .4, size: [80, 170], speed: [20, 120], up: 50, s1: 1.5, life: [800, 1500], c: '#9fb0d0', c2: '#10131f', a: .4, in: .1, out: .6 });
  await wait(620 * s);
}

/* A storm of arrows. A few land beside them first, then more and more over the whole table, a volley with the blow itself, and
   at last a heavy one that tears the cards apart. What lands stays there, and trembles. */
async function arrows(c) {
  const { box, x, y, k, T: s, lead, W, H } = c, u = unitOf(c), small = W < 760, floor = c.floor || H, art = quiver(), t0 = performance.now(), D = Math.min(1.5, devicePixelRatio || 1), slant = (x > W * .5 ? -1 : 1) * R(.30, .42), all = [], B = lead / s, LAST = 780, many = small ? .62 : 1; let hit = 0, burst = 0, done = false;
  // Where they land: on the cards, close to them, or anywhere on the table around.
  const onCards = () => [R(box.l + 6, box.r - 6), R(box.t + 10, box.b - 6)], around = far => { for (let i = 0; i < 20; i++) { const a = R(0, TAU), r = R(.9, far) * u, p = [x + Math.cos(a) * r * 1.35, y + Math.sin(a) * r]; if (p[0] > 12 && p[0] < W - 12 && p[1] > 16 && p[1] < floor - 10) return p; } return [Math.max(20, Math.min(W - 20, x + R(-2, 2) * u)), Math.max(30, Math.min(floor - 20, y + R(.8, 1.6) * u))]; };
  const add = (when, post, where, o = {}) => { const w = Math.atan2(1, slant) + R(-.07, .07); all.push({ at: when, post, x: where[0], y: where[1], w, size: u * R(.72, .95), fly: R(190, 250), way: H * R(.75, 1), i: all.length, ...o }); };
  [.30, .39, .47].forEach((q, i) => add(B * q, false, around(1.25 + i * .1), { size: u * .9 }));
  for (let i = 0, n = Math.round(34 * many); i < n; i++) { const q = Math.sqrt((i + 1) / n), card = Math.random() < .28; add(B * (.52 + .44 * q) + R(-14, 14), false, card ? onCards() : around(3.6), { card }); }
  for (let i = 0, n = Math.round(20 * many); i < n; i++) add(R(0, 55), true, i ? onCards() : [x, y], { card: true });
  for (let i = 0, n = Math.round(74 * many); i < n; i++) { const card = Math.random() < .42; add(60 + 600 * i / n + R(-10, 10), true, card ? onCards() : around(4.4), { card }); }
  for (let i = 0; i < 9; i++) add(LAST + R(-8, 18), true, onCards(), { card: true, size: u * R(1.35, 1.6), heavy: true });
  for (let i = 0, n = Math.round(16 * many); i < n; i++) add(LAST + (i < 8 ? R(0, 60) : R(120, 420)), true, around(3.4), {});
  const near = Array.from({ length: small ? 5 : 9 }, (_, i) => ({ at: i < 3 ? B * (.6 + i * .13) : 40 + (i - 3) * 110, post: i > 2, x: R(-.05, 1.05) * W, size: u * R(4.2, 6) })), drops = Array.from({ length: small ? 60 : 130 }, () => [R(-.3, 1.3), Math.random(), R(1.5, 2.6), R(.35, 1)]);
  const cards = c.pieces(), pan = T.panOf(x), pre = all.filter(a => !a.post).map(a => [a.at * s, a.card ? .42 : .26, T.panOf(a.x)]); T.sfx('arrows', { shots: pre, rain: lead, pan }); dusk(c, B + LAST + 1500, '#05060a');
  const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = W * D; cv.height = H * D; cv.className = 'fxp'; cv.style.cssText = `left:${W / 2}px;top:${H / 2}px;width:${W}px;height:${H}px`; document.getElementById('fx').append(cv);
  const push = (a, now) => {      // it lands
    a.hit = now; const big = a.heavy ? 1.7 : 1; M.sparks(a.x, a.y, a.card ? 6 : 3, '#ffe0b0', { way: a.w + Math.PI, wide: 2, speed: [90, 620 * big] }); if (a.i % 2 || a.heavy) M.spray(a.heavy ? 3 : 2, { k: 'smoke', x: a.x, y: a.y, dx: 6, size: [26 * k * big, 62 * k * big], speed: [20, 110], up: 40, s1: 1.8, life: [380, 760], c: '#a8957c', c2: '#1d1713', a: .34, in: .05, out: .7 }); if (!a.card && a.i % 3 === 0) M.shards(a.x, a.y, 4, '#8a7a68', '#241d19', { speed: [80, 420], size: [3, 9] }); if (a.i % 3 === 0 || a.heavy) T.quake(a.heavy ? 9 : 4.5, 130);
    if (a.card && !burst) { const p = cards.reduce((m, q) => (Math.hypot(q.cx - a.x, q.cy - a.y) < Math.hypot(m.cx - a.x, m.cy - a.y) ? q : m), cards[0]); p?.s.animate({ translate: ['0 0', `${Math.cos(a.w) * 10}px ${Math.sin(a.w) * 13}px`, '0 0'], rotate: ['0deg', `${R(-5, 5)}deg`, '0deg'], filter: ['brightness(2.1)', 'brightness(1)'] }, 170 * s); }
  };
  const put_ = (pic, px, py, w, len, high, alpha, tip = 0) => { const co = Math.cos(w), si = Math.sin(w); g.setTransform(co * D, si * D, -si * D, co * D, px * D, py * D); g.globalAlpha = alpha; g.drawImage(pic, -len + tip, -high / 2, len, high); };
  requestAnimationFrame(function step() {
    if (!c.live() || done || !cv.isConnected) return cv.remove(); const now = performance.now(), t = (now - t0) / s, base = hit || Math.max(t0 + lead, now + 6), since = hit ? (now - hit) / s : -1, when = a => (a.post ? base + a.at * s : t0 + a.at * s), gone = burst ? Math.max(0, (now - burst) / s - 640) / 420 : 0;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height);
    // The whole sky is full of them, too far away to see one by one.
    const heavy = Math.max(0, Math.min(1, (t / B - .35) / .5)) * (since > LAST ? Math.max(0, 1 - (since - LAST) / 420) : 1), fall = Math.atan2(1, slant); if (heavy > 0) for (const [a, b, v, z] of drops) { const q = (t / 1000 * v + b) % 1.25, py = q * H * 1.25 - 60, px = a * W + slant * py; put_(art.streak, px, py, fall, H * .16 * z * v * .6, 5 * z + 1, .42 * z * heavy); }
    // Their shadows on the table, before they land and after.
    for (const a of all) { const T1 = when(a), q = 1 - (T1 - now) / (a.fly * s); if (q <= 0) continue; const l = a.size; if (!a.hit) { if (q > .35) put_(art.dark, a.x, a.y, a.w - .55 * Math.sign(slant) * -1, l * (.5 + .4 * q), l * .11, .30 * (q - .35), 0); } else if (!a.off) put_(art.dark, a.x, a.y, a.w - .62 * Math.sign(slant) * -1, l * .62, l * .09, .5 * (1 - gone)); }
    for (const a of all) {
      const T1 = when(a), q = 1 - (T1 - now) / (a.fly * s); if (q <= 0) continue; const e = Math.max(0, 1 - q), co = Math.cos(a.w), si = Math.sin(a.w);
      if (q < 1 && !a.hit) { const px = a.x - co * a.way * e, py = a.y - si * a.way * e, z = 1 + 1.5 * e, l = a.size * z; put_(art.streak, px - co * l * .8, py - si * l * .8, a.w, l * 2.1, l * .10, .75); put_(art.arrow, px, py, a.w, l, l * .165, 1); continue; }
      if (!a.hit) push(a, now); const v = (now - a.hit) / 1000 / s;
      // The heavy volley throws those in the cards out over the table.
      if (burst && a.card) { a.off ??= { w: Math.atan2(a.y - y, a.x - x) + R(-.5, .5), d: R(120, 470) * k, r: R(-9, 9) }; const f = Math.max(0, (now - burst) / 1000 / s), z = 1 - Math.exp(-f * 4.5); if (f > .85) continue; put_(art.arrow, a.x + Math.cos(a.off.w) * a.off.d * z, a.y + Math.sin(a.off.w) * a.off.d * z * .8 + 260 * k * f * f, a.w + a.off.r * z, a.size * .84, a.size * .15, Math.min(1, (.85 - f) * 3), a.size * .4); continue; }
      const sway = .15 * Math.sin(v * 82 + a.i) * Math.exp(-v * 8), l = a.size * .84; if (gone >= 1) continue; put_(art.arrow, a.x, a.y, a.w + sway, l, l * .18, 1 - gone, l * .075); if (v < .11) { g.globalCompositeOperation = 'lighter'; put_(art.streak, a.x, a.y, a.w, l * 1.6, l * .16, (1 - v / .11) * .9); g.globalCompositeOperation = 'source-over'; }
    }
    // And some that pass right in front of us.
    for (const a of near) { const q = ((now - (a.post ? base + a.at * s : t0 + a.at * s)) / s) / 170; if (q > 0 && q < 1) { const py = (q * 2.1 - .35) * H; put_(art.soft, a.x + slant * py, py, fall, a.size, a.size * .19, .8); } }
    requestAnimationFrame(step);
  });
  await c.blow(); if (!c.live()) return;
  hit = performance.now(); c.hit(); T.sfx('arrows', { shots: all.filter(a => a.post && a.at < LAST - 20).map(a => [a.at * s, a.at < 56 ? .5 : .34, T.panOf(a.x)]), rain: (LAST + 300) * s, volley: true, last: LAST * s, pan }); edge(c, '#ffb04a', .45); T.quake(13, 260);
  await wait(LAST * s); if (!c.live()) return;
  burst = performance.now(); T.quake(22, 620); T.sfx('crumble', {}); c.gone = true; shatter(c, cards); edge(c, '#ffd08a', .5); M.shock(x, y, 620 * k, '#ffd08a'); M.shards(x, y, 46, '#cdb88f', '#2b2620', { dx: c.wide * .4, speed: [120, 1100] }); M.sparks(x, y, 44, '#ffe0a8', { speed: [220, 1400], c2: '#ff7a2a' }); M.dust(x, y, c.wide * 1.8); drift(c, u, cards.length ? 22 : 0, '#ffe2b0', '#c9762a');
  await wait(1080 * s); done = true; cv.remove();
}

async function meteor(c) {
  const { x, y, k, T: s, lead } = c, u = unitOf(c) * 1.06, ms = lead / s, FLY = Math.min(.78, ms / 1000), B = clock(c, ms / 1000), side = x > c.W / 2 ? -1 : 1, high = y > c.H * .5;
  T.sfx('meteor', { fall: FLY * 1000 * s, pan: T.panOf(x + side * 300), to: T.panOf(x) }, (ms - FLY * 1000) * s); dusk(c, ms + 1500, '#0d0402');
  paint(c, 'meteor', METEOR, u, ms + 3000, () => ({ ang: B.now(), boom: FLY }), high ? { x: side * .55, y: -.83 } : { x: side * .97, y: .24 });      // at the top of the screen it comes in low from the side
  const list = c.pieces(), t0 = performance.now(); tremble(c, list, lead, (ms - FLY * 1000) * s, 1.3); for (const p of list) anim(p.s, { filter: ['brightness(1)', 'brightness(1) sepia(0)', 'brightness(2.1) sepia(.7) saturate(2.4)'], offset: [0, .5, 1] }, lead);
  await c.blow(); if (!c.live()) return;
  B.strike(); c.gone = true; c.hit(); shatter(c, list); T.quake(21, 860); edge(c, '#ff6a1a', .75, 900);
  M.shards(x, y, 36, '#8a6458', '#241517', { speed: [240, 1400], size: [6, 22] }); M.sparks(x, y, 80, '#ffd68a', { speed: [260, 1700], c2: '#ff4a0a', life: [400, 1300] }); M.dust(x, y, u * 2.6);
  for (let i = 0; i < 26; i++) later(c, R(60, 1100), () => M.motes(x + R(-1.5, 1.5) * u, y + R(-.6, .5) * u, 2, '#ff9a3a', { up: 90, life: [700, 1700] }));
  await wait(1450 * s);
}

async function anvil(c) {
  const { box, x, y, k, T: s, lead } = c, u = Math.min(unitOf(c), c.wide * .62 + 30), ms = lead / s, DROP = Math.min(ms, 460) / 1000, B = clock(c, ms / 1000), at = { ...c, y: Math.max(y, u * .95) };
  T.sfx('anvil', { lead, drop: DROP * 1000 * s, pan: T.panOf(x) }); dusk(c, ms + 1700, '#08060a'); const list = c.pieces(), art = paint(at, 'anvil', ANVIL, u, ms + 2900, () => ({ ang: B.now(), boom: DROP }));
  tremble(c, list, lead, 0, 1); for (const p of list) anim(p.s, { filter: ['brightness(1)', 'brightness(.45)'] }, lead, { easing: 'ease-in' });
  await c.blow(); if (!c.live()) return;
  B.strike(); c.hit(); T.quake(20, 700); edge(c, '#ffcf8a', .35); art?.lift(); M.shards(x, at.y, 34, '#8b7d70', '#1b1715', { dx: u * .7, dy: 10, size: [6, 20], speed: [160, 1000] }); M.sparks(x, at.y, 44, '#ffe6b8', { speed: [240, 1300], c2: '#ff9a3a' }); for (const q of [-.6, .6]) M.dust(x + q * u, at.y, 3 * u, { a: .7, life: 1300 });
  // The cards are pressed flat under it, and what sticks out is blown to the sides.
  const out = []; for (const p of list) { const d = p.cx - x; if (Math.abs(d) > u * .75) out.push(p); else { p.s.style.transformOrigin = `${x}px ${at.y}px`; anim(p.s, { transform: ['none', 'scale(1.35,.06)', 'scale(1.3,.09)'], offset: [0, .5, 1] }, 150 * s); anim(p.s, { opacity: [1, 0] }, 400 * s, { delay: 1150 * s, fill: 'forwards' }); } } shatter(c, out);
  await wait(1250 * s); if (!c.live()) return; T.sfx('pop', { pan: T.panOf(x) }); M.motes(x, at.y - u * .5, 36, '#ffd79a', { dx: u * .8, dy: u * .6, up: 70, life: [600, 1400] }); drift(c, u, list.length ? 20 : 0, '#ffe0a8', '#a9702c');
  await wait(560 * s);
}
return { laser, arrows, meteor, anvil, warm(id) { if (id === 'arrows') quiver(); else kit.warm(id, SRC[id]); } };
};
