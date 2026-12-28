/* The game is won: what can be worn from the store instead of the lightning. None of these leaves the table: rockets go up
   from the piles, the turn token lifts off and turns out to be a mirror ball, lanterns rise from everything that lies there,
   and coins burst out of the winner's hand, roll over the felt and come home again. Painted over the table by the graphics card
   with the tools of zero.js (the kit). effects.js gives them out in the slot 'win'.

   What they get (c), besides the usual: sx, sy the winner's hand. token {x, y, w}, spots [{x, y}]: the piles. seats [{x, y}].
   beat(z): lets the cards on the table jump. coin(ms): takes the token away for as long as that. */
window.TrinityGlory = (T, kit) => {
const { M, wait } = T, { FULL, full, edge } = kit, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], mix = (a, b, q) => a + (b - a) * q, cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); };
const later = (c, ms, f) => setTimeout(() => { if (c.live()) f(); }, ms * c.T), hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);

/* ---------- fireworks ---------- */
/* one: where it bursts x, y, when, how large. two: its colour, and what kind. from: where it goes up x, y, when. */
const SHELLS = 16, SKY = FULL + `
uniform vec4 one[${SHELLS}], two[${SHELLS}], from[${SHELLS}];
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float cover = 0., felt = .55 + .9 * fbm(P / U * 3.) * (.8 + .4 * noise(P / U * 60.));
  for (int i = 0; i < ${SHELLS}; i++) {
    vec4 o = one[i], c = two[i], f = from[i]; float u = t - o.z, w = t - f.z, sd = float(i) * 7.3 + seed; if (w < 0. || u > 3.2) continue; vec3 col = c.rgb;
    // It leaves the table: a flash on the felt, and a trail of sparks that hangs in the air for a while.
    vec2 g = (P - f.xy) / U; float gr = length(vec2(g.x, g.y * 1.7)); l += vec3(1., .72, .36) * (exp(-gr * gr * 9.) * exp(-w * 5.) * 1.3 + exp(-pow((gr - w * 2.6) * 9., 2.)) * exp(-w * 7.) * .6) * felt;
    float q = clamp(w / (o.z - f.z), 0., 1.), e = 1. - (1. - q) * (1. - q); vec2 A1 = f.xy, B1 = o.xy, bow = vec2((A1.x - B1.x) * .0 + sin(sd) * .35 * U, 0.);
    { float s = clamp(dot(P - A1, B1 - A1) / dot(B1 - A1, B1 - A1), 0., 1.); vec2 C = mix(A1, B1, s) + bow * s * (1. - s) * 2. + vec2(sin(s * 26. + sd) * 2.5 * s, 0.); float d = length(P - C) / U, be = e - s, when = w - (1. - sqrt(max(0., 1. - s))) * (o.z - f.z);
      if (be > -.02 && when < 1.3) { float sm = exp(-pow(d / (.03 + .07 * when), 2.)) * exp(-when * 3.); l += vec3(1., .66, .3) * exp(-pow(d / (.012 + .02 * when), 2.)) * exp(-when * 9.) * 1.5 + vec3(1., .5, .2) * sm * .3 * noise(P * .16 + sd - vec2(0., t * 30.)) + col * sm * .05; float gl = pow(noise(P * .45 + sd), 9.) * exp(-pow(d / (.05 + .08 * when), 2.)) * exp(-when * 2.6); l += vec3(1., .8, .45) * gl * 9.; }
      if (u < 0.) { float h = length(P - (mix(A1, B1, e) + bow * e * (1. - e) * 2.)) / U; l += vec3(1., .93, .8) * exp(-h * h * 1100.) * 2.4 + vec3(1., .6, .25) * exp(-h * 15.) * .7; } }
    if (u < 0.) continue;
    // What the light does to the table under it.
    vec2 b = (P - o.xy - vec2(0., o.w * .85)) / o.w; float fl = exp(-u * 2.1) * (1. - exp(-u * 60.)); l += col * exp(-dot(b * vec2(.62, 1.15), b * vec2(.62, 1.15)) * 1.05) * fl * felt * .62; l += mix(col, vec3(1.), .5) * exp(-u * 13.) * exp(-dot(b, b) * .5) * .20;
    // The stars.
    vec2 p = (P - o.xy) / o.w; float kind = c.w, drag = kind > 1.5 ? 1.75 : 2.7, fall = kind > 1.5 ? .15 : .085; p.y -= fall * u * u; float far = length(p); if (far < 1.7) {
      l += (vec3(1.) * exp(-far * far * 60.) * 2. + col * exp(-far * 3.4) * .9) * exp(-u * 8.);
      if (kind > .5 && kind < 1.5) { p = turn(sd) * p; p.y /= .42; far = length(p); }
      float r = far, a = atan(p.y, p.x) / 6.28318 + .5, all = exp(-u * (kind > 1.5 ? .85 : 1.35)) * (1. - ease(kind > 1.5 ? 2.2 : 1.6, kind > 1.5 ? 3.1 : 2.5, u));
      for (int j = 0; j < 4; j++) {
        float fj = float(j); if (kind > .5 && kind < 1.5 && j > 0) break; float n = kind > .5 && kind < 1.5 ? 34. : 30. - fj * 6., cell = floor(a * n + fj * .37), h = hash(vec2(cell, sd + fj * 11.)), h2 = hash(vec2(cell + 31., sd + fj * 3.)), da = (fract(a * n + fj * .37) - .5 - (h2 - .5) * .5) / n * 6.28318, v = (kind > .5 && kind < 1.5) ? .92 : mix(1., .3, fj / 3.6) * mix(.86, 1.04, h);
        float hd = v * (1. - exp(-u * drag)), tl = v * (1. - exp(-max(0., u - (kind > 1.5 ? .62 : .24)) * drag)), y = r * da * 1.0, wd = .0085 + .004 * h; float tr = smoothstep(tl, mix(tl, hd, .92), r) * smoothstep(hd + .012, hd, r) * exp(-y * y / (wd * wd)); float hh = exp(-(y * y + (r - hd) * (r - hd)) * 5200.), tw = .55 + .45 * sin(t * (17. + h * 26.) + h * 40.); tw = mix(1., tw, ease(.5, 1.1, u));
        vec3 sc = kind > 1.5 ? mix(vec3(1., .70, .30), vec3(1., .9, .66), h) : j == 2 ? mix(col, vec3(1., .95, .82), .75) : mix(col, vec3(1.), .12); l += (sc * tr * 1.15 + mix(sc, vec3(1.), .55) * hh * 1.9 + sc * exp(-(y * y + (r - hd) * (r - hd)) * 420.) * .32) * all * tw;
      }
      // It crackles as it goes out.
      if (kind < .5) { vec2 k = floor(p * 17.), z = fract(p * 17.) - .5; float h = hash(k + floor(t * 15.) * 3.7 + sd); l += vec3(1., .94, .8) * step(.955, h) * exp(-dot(z, z) * 34.) * ease(.75, 1.05, u) * (1. - ease(1.5, 2.1, u)) * smoothstep(1.06, .6, length(p)) * 1.5; }
      float sm = fbm(p * 2.1 + sd + vec2(0., u * .3)) * smoothstep(1.15, .1, length(p) / (.35 + .75 * (1. - exp(-u * 2.)))); l += col * sm * exp(-u * 2.4) * .28;
    }
  }
  l = 1. - exp(-l * 1.25); color = vec4(l, cover);
}`;

/* ---------- the mirror ball ---------- */
/* A: the ball. B: the spot on the table under it. v: its radius, how high it hangs (both in px), how much light, time since the last beat. one[0].x: which beat */
const BALL = FULL + `
uniform vec4 one[1];
const float PI = 3.14159;
vec3 hue(float h){ return clamp(.55 + .62 * cos(6.28318 * (h + vec3(0., .67, .33))), 0., 1.); }
/* The spots of one lamp: every mirror throws one onto the table. */
vec3 spots(vec3 d, float spin, float grid, float some, float s){
  float th = acos(clamp(-d.z, -1., 1.)), row = floor(th / grid), mid = (row + .5) * grid, cols = max(3., floor(6.28318 * sin(mid) / grid)), ph = (atan(d.y, d.x) + spin) / 6.28318 * cols + hash(vec2(row, s)) * 9., c = mod(floor(ph), cols), h = hash(vec2(c + 3.1, row + s)); if (h > some) return vec3(0.);
  vec2 f = vec2((fract(ph) - .5) * 6.28318 / cols * sin(mid) / grid, th / grid - row - .5), z = abs(turn(h * 30.) * f); float e = max(z.x, z.y * 1.12), a = smoothstep(.33, .20, e) + .35 * exp(-e * e * 9.); return hue(h / some + s * .13 + floor(one[0].x / 2.) * .17) * a * (.75 + .25 * sin(t * 5. + h * 60.));
}
void main(){
  vec2 P = spot(); float R0 = v.x, on = v.z, beat = v.w; vec3 l = vec3(0.); float cover = 0., pulse = exp(-beat * 5.), felt = .7 + .6 * fbm(P / U * 3.);
  vec3 d = normalize(vec3(P - B, -max(v.y, 1.) - U * .55)); float far = length(P - B) / U, fade = on / (1. + far * far * .055);
  if (on > .001) {
    vec3 s = spots(d, t * .62, .104, .38, 1.) + spots(d, -t * .41, .155, .30, 5.) * .8; l += s * fade * felt * (.50 + .45 * pulse); 
    // The beams in the air between the ball and the table.
    vec2 q = P - A; float r = length(q) / U, k = atan(q.y, q.x) / 6.28318, be = pow(noise(vec2(k * 34. + t * 3.3, seed)), 5.) + pow(noise(vec2(k * 57. - t * 4., seed + 9.)), 6.); be *= smoothstep(R0 / U * .9, R0 / U * 1.5, r); l += hue(k * 2. + t * .05 + one[0].x * .13) * be * exp(-r * .62) * on * (.42 + .5 * pulse);
    // The beat runs over the felt.
    float rr = length((P - B) * vec2(1., 1.25)) / U, e = rr - beat * 6.4; l += hue(one[0].x * .19 + .1) * (exp(-e * e * 60.) * .75 + exp(-abs(e) * 3.) * step(e, 0.) * .16) * exp(-beat * 2.9) * felt * on;
    float dark = .34 * on * smoothstep(1.2, 5., far); cover = max(cover, dark);
  }
  { vec2 q = (P - B) / R0; float up = v.y / R0; float sh = exp(-dot(q, q) / (1.1 + up * .25)) * .7 / (1. + up * .22); cover = max(cover, sh * step(.001, R0)); l *= 1. - sh * .7; }
  vec2 q = (P - A) / R0; float r = length(q), px = 1.5 / R0 * scr.x / res.x;
  l += (hue(one[0].x * .13) * .4 + .3) * exp(-max(0., r - 1.) * 3.2) * step(1., r) * on * (.28 + .5 * pulse);
  if (r < 1. + px) {
    vec3 n = vec3(q, sqrt(max(0., 1. - r * r))); float tl = .62, ct = cos(tl), st = sin(tl); vec3 m = vec3(n.x, n.y * ct - n.z * st, n.y * st + n.z * ct); float rows = 17., la = asin(clamp(m.y, -1., 1.)) / PI * rows, row = floor(la), lm = (row + .5) / rows * PI, cols = max(3., floor(2. * rows * cos(lm))), lo = (atan(m.x, m.z) + t * .62) / 6.28318 * cols, c = floor(lo); vec2 f = vec2(fract(lo), fract(la)) - .5;
    float am = (c + .5) / cols * 6.28318 - t * .62; vec3 w = vec3(sin(am) * cos(lm), sin(lm), cos(am) * cos(lm)), N = vec3(w.x, w.y * ct + w.z * st, -w.y * st + w.z * ct); float h = hash(vec2(mod(c, cols), row) + 7.); N = normalize(N + (vec3(hash(vec2(c, row + 2.)), h, .5) - .5) * .10); vec3 rf = reflect(vec3(0., 0., -1.), N);
    // The room it reflects: a dark hall, a warm lamp over the table and coloured lamps around it.
    vec3 room = mix(vec3(.05, .045, .07), vec3(.34, .29, .30), smoothstep(-.4, 1., -rf.y)) + vec3(1., .82, .55) * pow(max(0., dot(rf, normalize(vec3(-.5, -.7, .5)))), 9.) * 1.1; for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566 + .4 + t * .16; vec3 L = normalize(vec3(cos(a), sin(a) * .85, .38)); float k = max(0., dot(rf, L)); room += hue(float(i) * .21 + one[0].x * .07) * (pow(k, 26.) * 1.5 + pow(k, 5.) * .30) * (.35 + .65 * on); room += vec3(1.) * pow(k, 240.) * 3.5 * on; }
    float gap = smoothstep(.5, .43, abs(f.x)) * smoothstep(.5, .43, abs(f.y)); vec3 ball = room * (.55 + .8 * h) * mix(.12, 1., gap); ball += vec3(.10, .09, .13) * pow(1. - n.z, 2.); ball *= .55 + .45 * n.z; ball += vec3(1.) * step(.93, hash(vec2(mod(c, cols), row) + floor(t * 5. + h * 7.))) * gap * on * .75;
    float in_ = smoothstep(1. + px, 1. - px, r); l = mix(l, ball * 1.35, in_); cover = max(cover, in_);
  }
  l = 1. - exp(-l * 1.2); color = vec4(l, cover);
}`;

/* ---------- lanterns ---------- */
/* one: x, y, size, lean. two: how much it glows, how much of it is there, and where it stands over the table x, y. three: its colour. */
const LAMPS = 14, PAPER = FULL + `
uniform vec4 one[${LAMPS}], two[${LAMPS}], three[${LAMPS}];
void main(){
  vec2 P = spot(); vec3 l = vec3(0.), pool = vec3(0.); float cover = 0., felt = .5 + 1. * fbm(P / U * 3.) * (.8 + .4 * noise(P / U * 60.)), dim = 0.;
  for (int i = 0; i < ${LAMPS}; i++) { vec4 o = one[i], w = two[i]; if (w.y <= 0.) continue; vec2 g = (P - w.zw) / U; float hi = length(w.zw - o.xy) / U, d = dot(g * vec2(1., 1.25), g * vec2(1., 1.25)); pool += mix(vec3(1., .50, .16), three[i].rgb, .35) * w.x * w.y * exp(-d / (.35 + hi * .55)) / (1. + hi * .55) * .85; dim = max(dim, w.y); }
  l += pool * felt * .66; cover = .30 * dim * v.x * (1. - clamp(dot(pool, vec3(.4)), 0., 1.));
  for (int i = 0; i < ${LAMPS}; i++) {
    vec4 o = one[i], w = two[i]; if (w.y <= 0.) continue; vec2 p = turn(-o.w) * (P - o.xy) / o.z; float hal = length(p * vec2(1., .85)); vec3 tone = three[i].rgb; float fl = .88 + .12 * noise(vec2(t * 7., float(i) * 5.)), glow = w.x * fl; l += mix(vec3(1., .55, .2), tone, .4) * exp(-hal * 2.2) * .42 * glow * w.y; if (hal > 1.3) continue;
    // Paper over a frame: narrow at the bottom, round at the top, lit from inside by a flame.
    float y = p.y, wide = .50 * mix(.60, 1., smoothstep(.62, -.25, y)) * sqrt(max(0., 1. - pow(clamp((-y - .12) / .56, 0., 1.), 2.6))), px = 2. / o.z * scr.x / res.x, in_ = smoothstep(px, -px, abs(p.x) - wide) * smoothstep(px, -px, y - .60) * smoothstep(px, -px, -y - .68);
    float x = clamp(p.x / max(wide, .01), -1., 1.), lon = asin(x), rib = abs(fract(lon / 3.14159 * 6. + .5) - .5), hoop = min(abs(y - .22), abs(y + .22)), grain = fbm(vec2(lon * 3., y * 5.) + float(i) * 9.), crease = fbm(vec2(lon * 8., y * 2.) + float(i) * 3.), inside = exp(-pow(length(vec2(p.x * 1.1, (y - .42) * .95)) / .62, 2.));
    vec3 c = tone * (.30 + 1.15 * inside + .24 * smoothstep(.3, -.6, y)) * (.70 + .45 * grain) * (.82 + .3 * crease); c += vec3(1., .80, .42) * inside * inside * .95; c *= .52 + .48 * sqrt(max(0., 1. - x * x)); c *= 1. - .34 * smoothstep(.075, .015, rib) * smoothstep(1., .85, abs(x)); c *= 1. - .30 * smoothstep(.022, .008, hoop);
    { vec2 m = vec2(lon * .5, y + .10) * 5.2; float tr = max(abs(m.x) * .866 + m.y * .5, -m.y); float s = line(tr - .42, .10); c *= 1. - .42 * s; }      // the sign of the game, painted on it
    c *= mix(vec3(1., .74, .50), vec3(1.), clamp(dot(c, vec3(.45)), 0., 1.)); c *= mix(.35, 1., glow); float base = smoothstep(.03, .016, abs(y - .585)) * smoothstep(px, -px, abs(p.x) - wide * 1.04); c = mix(c, vec3(.20, .09, .03) + vec3(1., .6, .2) * inside * .5, base);
    vec2 f = vec2(p.x * 1., y - .60); float lick = exp(-pow(f.x / (.055 * smoothstep(-.17, .02, f.y) + .004), 2.)) * smoothstep(-.17, -.02, f.y) * smoothstep(.06, .02, f.y); 
    float a = in_ * w.y; l = l * (1. - a) + c * a * 1.35; cover = mix(cover, .94, a); l += vec3(1., .78, .4) * lick * glow * w.y * 1.5;
  }
  l = 1. - exp(-l * 1.2); color = vec4(l, cover);
}`;

/* ---------- coins ---------- */
/* one: x, y on the table, size, height over it. two: how it is turned: the way it faces x, y, z, and the turn of its picture. */
const COINS = 46, GOLDEN = FULL + `
uniform vec4 one[${COINS}], two[${COINS}];
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float cover = 0.;
  { vec2 q = (P - A) / U; float r = length(q), k = atan(q.y, q.x), ray = pow(noise(dir(k) * 6. + seed) * noise(dir(k) * 15. - t * .3), 1.6) * 5.; l += vec3(1., .72, .28) * (exp(-r * r * .8) * .75 + ray * exp(-r * 1.1) * .5) * v.x * (.6 + .8 * fbm(P / U * 3.)); }
  for (int i = 0; i < ${COINS}; i++) { vec4 o = one[i]; if (o.z <= 0.) continue; vec2 q = (P - o.xy - vec2(o.w * .30, o.w * .42 + o.z * .10)) / o.z; float so = .10 + o.w / U * .35, nz = mix(.55, 1., abs(two[i].z)); float sh = smoothstep(1. + so, 1. - so, length(q * vec2(1., 1.) / vec2(1., nz))) * .62 / (1. + o.w / U * .7); cover = max(cover, sh); l *= 1. - sh; }
  for (int i = 0; i < ${COINS}; i++) {
    vec4 o = one[i]; if (o.z <= 0.) continue; float big = o.z * (1. + o.w / U * .10); vec2 q = (P - o.xy + vec2(0., o.w)) / big; if (dot(q, q) > 1.6) continue; vec3 n = normalize(two[i].xyz); if (n.z < 0.) n = -n; float px = 1.6 / big * scr.x / res.x, sn = length(n.xy); vec2 e = sn > .01 ? n.xy / sn : vec2(0., 1.); float nz = max(n.z, .06), m = dot(q, e), k = dot(q, vec2(-e.y, e.x)), th = .17 * sn;
    float m0 = m + th * .5, m1 = m0 - clamp(m0, 0., th) , body = length(vec2(m1 / nz, k)), al = smoothstep(1. + px / nz, 1. - px / nz, body); if (al <= 0.) continue; float mf = (m0 - th) / nz; vec2 f = vec2(mf, k); float r = length(f), face = smoothstep(1. + px / nz, 1. - px / nz, r);
    vec3 L = normalize(vec3(-.45, -.62, .64)), H = normalize(L + vec3(0., 0., 1.)); vec3 side = vec3(.62, .36, .08) * (.35 + .95 * max(0., dot(normalize(vec3(e * m1 / nz + vec2(-e.y, e.x) * k, .2)), L))) * (.72 + .28 * step(.5, fract(atan(k, m1 / nz) * 11.)));
    f = turn(two[i].w) * f; float rim = smoothstep(.80, .84, r) - smoothstep(.95, 1., r), tr = max(abs(f.x) * .866 + f.y * .5, -f.y), em = line(tr - .27, .045) + line(r - .62, .028) + smoothstep(.13, .10, r), rise = clamp(rim + em, 0., 1.); vec2 gr = vec2(dFdx(rise), -dFdy(rise)) * big * .03 * (res.x / scr.x); vec3 N = normalize(n + vec3(-gr, 0.) * .55); float df = max(0., dot(N, L)), sp = pow(max(0., dot(N, H)), 34.) * mix(1., .30, smoothstep(.9, 1., n.z)), an = .5 + .5 * sin(atan(f.y, f.x) * 2. + dot(n.xy, vec2(5., 3.)));
    vec3 g = mix(vec3(.50, .27, .05), vec3(1., .74, .28), df * .85 + rise * .16) * (.62 + .45 * an) + vec3(1., .86, .56) * sp * .85 + vec3(.26, .15, .03); g *= 1. - .22 * smoothstep(.76, .81, r) * smoothstep(.85, .81, r); vec3 c = mix(side, g, face); l = mix(l, c * 1.25, al); cover = max(cover, al);
  }
  l = 1. - exp(-l * 1.45); color = vec4(l, cover);
}`;
const SRC = { fireworks: SKY, disco: BALL, lanterns: PAPER, coins: GOLDEN };
const TONES = ['#ff4f7e', '#4fb4ff', '#48e07c', '#ffc23f', '#ff7d2e', '#b67bff'];

async function fireworks(c) {
  const { W, H, k, T: s } = c, phone = W < 760, U = phone ? 92 : 130, one = new Float32Array(SHELLS * 4), two = new Float32Array(SHELLS * 4), from = new Float32Array(SHELLS * 4);
  // One goes up from the winner alone, high over the table, and the word bursts out of it. All the others come up behind it: from the piles, the token and the seats, in turns.
  const word = { x: W / 2, y: H * (phone ? .36 : .37) }, FIRST = .84;
  const base = [...c.spots, c.token, ...c.seats], order = [{ x: c.sx, y: c.sy }, ...base.slice().sort(() => Math.random() - .5), { x: c.sx - U * 1.1, y: c.sy }, { x: c.sx + U * 1.1, y: c.sy }, ...base.slice().sort(() => Math.random() - .5)];
  for (let i = 0; i < SHELLS; i++) {
    const a = order[i % order.length], last = i >= SHELLS - 3, at = i === 0 ? .05 : last ? 3.55 + (i - SHELLS + 3) * .14 : FIRST + .02 + i * .2 + R(-.05, .05), size = (i === 0 ? phone ? 2.1 : 2.6 : last ? 1.55 : R(.95, 1.35)) * U, up = i === 0 ? U * 2.5 : R(1.05, 1.9) * U, RISE = i === 0 ? FIRST - .05 : R(.44, .58);
    const x = i === 0 ? word.x : Math.max(size * .55, Math.min(W - size * .55, a.x + R(-.7, .7) * U)), y = i === 0 ? word.y : Math.max(size * .62, a.y - up), kind = i === 0 || i === SHELLS - 2 ? 2 : i % 4 === 2 ? 1 : 0, tone = kind === 2 ? '#ffb84a' : TONES[i % 6];
    one.set([x, y, at + RISE, size], i * 4); two.set([...hex(tone), kind], i * 4); from.set([a.x, a.y, at, 0], i * 4);
    later(c, at * 1000, () => { T.sfx('rocket', { ms: RISE * 1000 * s, pan: T.panOf(a.x), to: T.panOf(x), vol: .7 }); M.sparks(a.x, a.y, 9, '#ffcf7a', { way: Math.PI / 2, wide: 2.6, speed: [40, 330], c2: '#ff6a1a', life: [240, 620] }); M.dust(a.x, a.y, 70 * k, { life: 520 }); });
    later(c, (at + RISE) * 1000, () => { T.sfx('firework', { pan: T.panOf(x), big: i ? size / U * .78 : 1.5, crackle: kind !== 1 }); c.beat(i === 0 || last ? 1 : .45); T.quake(i === 0 ? 9 : last ? 4 : 1.5, i ? 160 : 380); if (i === 0) { M.sparks(x, y, 60, '#ffe2a0', { speed: [200, 1300], c2: '#ff9a2e', life: [400, 1300] }); M.flash(x, y, size * 1.6, '#ffd27a', { life: 420 }); } });
    // A few of the stars come all the way down, and bounce on the felt.
    later(c, (at + RISE + .7) * 1000, () => { for (let n = 0; n < 5; n++) { const px = x + R(-.7, .7) * size, py = y + size * R(.7, 1.1); M.cast?.({ k: 'spark', x: px, y: py, vx: R(-50, 50), vy: R(40, 90), fall: 240, face: 1, stretch: .1, w: 14, h: 8, life: 620, c: tone, c2: '#fff2cf', in: .1, out: .4 }); M.sparks(px + R(-20, 20), py + 60 * k, 2, tone, { way: -Math.PI / 2, wide: 1.6, speed: [30, 170], delay: 560, life: [200, 480] }); } });
  }
  full(c, 'fireworks', SKY, U, 6900, () => ({ one, two, from })); await wait(FIRST * 1000 * s); return word;
}

async function disco(c) {
  const { W, H, k, T: s, token: o } = c, phone = W < 760, U = phone ? 92 : 130, BEAT = .5, UP = .62, LIFE = 5.35, R1 = Math.max(o.w * .92, phone ? 46 : 62), lift = phone ? 74 : 104, one = new Float32Array(4), t1 = LIFE - .55; let rad = 0;
  T.sfx('disco', {}); T.duck(LIFE * 1000 * s - 300); c.coin(LIFE * 1000 * s); M.flash(o.x, o.y, o.w * 3, '#ffe6b0', { life: 380 });
  full(c, 'disco', BALL, U, LIFE * 1000, t => {
    const a = soft(t / UP), b = soft((t - t1) / .5), z = a * (1 - b), i = Math.max(0, Math.floor((t - .5) / BEAT)), since = t < .5 ? 9 : (t - .5) % BEAT; rad = mix(o.w * .5, R1, z) * (1 + .05 * Math.exp(-since * 9) * z); one[0] = i;
    return { A: [o.x, o.y - lift * z - Math.sin(t * 2.4) * 3 * z], B: [o.x, o.y], v: [rad, lift * z, soft((t - .34) / .3) * (1 - soft((t - t1) / .4)), since], one };
  });
  for (let b = 0; b < 10; b++) later(c, 500 + b * BEAT * 1000, () => { if (b * BEAT + .5 > t1) return; c.beat(b % 2 ? .75 : 1.15); T.quake(b % 4 ? 1.5 : 3.5, 150); if (b % 2 === 0) for (const p of [{ x: c.sx, y: c.sy }, ...c.seats]) M.cast?.({ k: 'ring', x: p.x, y: p.y, w: 230 * k, s0: .3, s1: 1, pow: 1.6, life: 460, c: TONES[(b + 1) % 6], a: .5, in: 0, out: .7 }); });
  later(c, LIFE * 1000 - 90, () => { M.flash(o.x, o.y, o.w * 2.6, '#ffe6b0', { life: 300 }); T.sfx('place', {}); });
  await wait(1250 * s);
}

async function lanterns(c) {
  const { W, H, k, T: s } = c, phone = W < 760, U = phone ? 92 : 130, one = new Float32Array(LAMPS * 4), two = new Float32Array(LAMPS * 4), three = new Float32Array(LAMPS * 4), LIFE = 6.6, tones = ['#ff8a2e', '#ff9e38', '#ff6a30', '#ffad48', '#ee4a30'];
  const base = [{ x: c.sx, y: c.sy }, c.token, ...c.spots, ...c.seats]; for (let i = 0; base.length < LAMPS; i++) base.push(i % 3 === 0 ? { x: c.sx + (i % 2 ? 1 : -1) * U * R(.9, 1.7), y: c.sy + R(-8, 8) } : { x: c.token.x + (i % 2 ? 1 : -1) * R(1.7, phone ? 2 : 3.9) * U, y: c.token.y + R(-.9, 1.2) * U });
  const list = base.slice(0, LAMPS).map((p, i) => ({ ...p, at: i ? .12 + i * .115 + R(0, .1) : 0, size: (i ? R(.40, .56) : .68) * U, sway: R(.10, .26) * (i % 2 ? 1 : -1), ph: R(0, 6), v: R(.82, 1.1) }));
  list.forEach((p, i) => { three.set([...hex(tones[i % 5]), 1], i * 4); later(c, p.at * 1000, () => { M.flash(p.x, p.y, 120 * k, '#ffb060', { life: 420, a: .7 }); M.motes(p.x, p.y, 5, '#ffc27a', { dx: 20 * k, dy: 14 * k, up: 60 }); }); });
  T.sfx('lanterns', { ms: 4200 * s }); let n = 0;
  full(c, 'lanterns', PAPER, U, LIFE * 1000, t => {
    // Those that are highest lie nearest to the eye, so they are drawn last.
    const now = list.map((p, i) => { const u = t - p.at, open = soft(u / .55), up = Math.max(0, u - .35), h = (.10 * up + .19 * up * up / (1 + .22 * up)) * p.v * U * 1.55; return { p, i, u, open, h }; }).sort((a, b) => a.h - b.h);
    now.forEach(({ p, i, u, open, h }, j) => {
      const sw = Math.sin(u * 1.25 + p.ph) * p.sway * U * Math.min(1, u / 1.4), z = p.size * open * (1 + h / U * .13), there = u < 0 ? 0 : Math.min(1, u * 5) * (1 - soft((t - LIFE + 1.1) / 1)); one.set([p.x + sw, p.y - z * .3 - h, Math.max(1, z), Math.cos(u * 1.25 + p.ph) * p.sway * .5], j * 4); two.set([soft((u - .12) / .4), there, p.x + sw * .8, p.y - h * .22], j * 4); three.set([...hex(tones[i % 5]), 1], j * 4);
    });
    if (++n % 9 === 0) { const q = pick(now); if (q.u > .5) M.motes(q.p.x, q.p.y - q.h, 1, '#ffb86a', { dx: 14, dy: 10, up: 24, life: [700, 1500] }); }
    return { one, two, three, v: [soft(t / .6) * (1 - soft((t - LIFE + 1) / .9)), 0, 0, 0] };
  });
  await wait(1300 * s);
}

async function coins(c) {
  const { W, H, k, T: s } = c, phone = W < 760, U = phone ? 92 : 130, N = phone ? 34 : COINS, one = new Float32Array(COINS * 4), two = new Float32Array(COINS * 4), HOME = 3.05, LIFE = 4.7, low = (c.floor || H) - 16, out = c.sy < H * .45 ? -1 : 1, G = 9.5 * U; let last = 0, heard = 0, seen = 0;
  const home = { x: c.sx, y: c.sy }, all = Array.from({ length: N }, (_, i) => {
    const at = i < 16 ? R(0, .10) : .10 + (i - 16) * .024, a = -Math.PI / 2 + R(-1.35, 1.35), far = R(.9, phone ? 4.4 : 5.4) * U * (i % 3 ? 1 : .7), x = Math.max(24, Math.min(W - 24, home.x + Math.cos(a) * far * (phone ? .55 : 1.25))), y = Math.max(H * .14, Math.min(low, home.y + out * Math.sin(a) * far * .8)), vz = R(3.6, 5.6) * U, air = 2 * vz / G;
    return { at, x: home.x + R(-14, 14), y: home.y, vx: (x - home.x) / (air * 1.28), vy: (y - home.y) / (air * 1.28), z: 4, vz, size: R(.155, .215) * U, a: R(0, TAU), w: R(9, 17), tip: R(0, TAU), roll: R(-3, 3), rest: 0, back: HOME + i * .017 + R(0, .12), seen: 0 };
  });
  T.sfx('coins', {}); T.sfx('coinrain', { ms: 1500 * s, vol: .55 }, 260 * s); M.flash(home.x, home.y, 420 * k, '#ffd77a', { life: 520 }); M.leaves(home.x, home.y, 26, '#ffcf6b', { speed: [160, 760], up: 260 }); M.sparks(home.x, home.y, 40, '#ffe6a8', { way: -Math.PI / 2 * out, wide: 2.4, speed: [200, 1100], c2: '#ff9a2e' }); c.beat(1);
  full(c, 'coins', GOLDEN, U, LIFE * 1000, t => {
    const dt = Math.min(.034, t - last); last = t;
    all.forEach((o, i) => {
      if (t < o.at || o.seen) { one[i * 4 + 2] = 0; return; }
      let x = o.x, y = o.y, z = o.z, up;
      if (t < o.back) {
        for (let n = 0; n < 2; n++) { const d = dt / 2; o.x += o.vx * d; o.y += o.vy * d; o.z += o.vz * d; o.vz -= G * d; if (o.z < 0) { o.z = 0; if (o.vz < -.55 * U) { if (o.vz < -1.6 * U) { M.sparks(o.x, o.y, 2, '#ffe09a', { speed: [40, 240], life: [140, 340] }); if (t - heard > .05) { heard = t; T.sfx('clink', { vol: .28, pan: T.panOf(o.x) }); } } o.vz *= -.40; o.vx *= .62; o.vy *= .62; o.w *= .7; } else { o.vz = 0; o.rest += d; const f = Math.exp(-d * 3.4); o.vx *= f; o.vy *= f; } } o.a += o.w * d; o.tip += o.roll * d; }
        x = o.x; y = o.y; z = o.z;
        const flat = Math.exp(-o.rest * 3.2), wob = o.rest > 0 ? .95 * flat : 1; up = o.rest > 0 ? [Math.cos(o.a * (1 + (1 - flat) * 1.4)) * wob * .8, Math.sin(o.a * (1 + (1 - flat) * 1.4)) * wob * .8, 1] : [Math.sin(o.a) * Math.cos(o.tip), Math.sin(o.a) * Math.sin(o.tip), Math.cos(o.a)];
      } else {      // home to whoever won
        const q = Math.min(1, (t - o.back) / .52), e = q * q * (2.2 - 1.2 * q), h = Math.sin(q * Math.PI) * .7 * U; x = mix(o.x, home.x, e); y = mix(o.y, home.y, e); z = o.z * (1 - q) + h; const a = q * 11 + o.tip; up = [Math.sin(a) * .9, Math.cos(a * .7) * .5, Math.cos(a)]; if (q >= 1) { o.seen = 1; if (seen++ % 3 === 0) { M.flash(home.x + R(-16, 16), home.y + R(-10, 10), 110 * k, '#ffe08a', { life: 220 }); T.sfx('clink', { vol: .4, pan: T.panOf(home.x) }); } if (seen === N) { M.leaves(home.x, home.y, 16, '#ffcf6b', { speed: [80, 420] }); M.flash(home.x, home.y, 300 * k, '#ffe08a', { life: 420 }); } }
      }
      one.set([x, y, o.size, z], i * 4); two.set([...up, o.tip * .5], i * 4);
    });
    return { one, two, A: [home.x, home.y], v: [soft(t / .12) * Math.exp(-t * .9) + .55 * soft((t - HOME) / .4) * (1 - soft((t - LIFE + .5) / .5)), 0, 0, 0] };
  });
  await wait(1000 * s);
}
return { fireworks, disco, lanterns, coins, warm(id) { kit.warm(id, SRC[id]); } };
};
