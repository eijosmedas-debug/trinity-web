/* A duel begins: three ways of saying so, from the store, painted over the table by the graphics card with the tools of zero.js
   (the kit): a red carpet, chains with harpoons and two spotlights. effects.js gives them out in the slot 'duel', beside the
   shadow of gale.js, and tells what they get (c). hit() has to be called when it strikes. */
window.TrinityStarts = (T, kit) => {
const { M, wait } = T, { FULL, full, edge, anim, put } = kit, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], mix = (a, b, q) => a + (b - a) * q, cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); };
const later = (c, ms, f) => setTimeout(() => { if (c.live()) f(); }, ms * c.T), unit = c => (c.W < 760 ? 92 : 130);

/* ---------- the red carpet ---------- */
/* A: where it begins, B: where it ends. v: how far it is rolled out (0 to 1), how much of all this is there, half its width at A and at B in px. one: the press: x, y, when. */
const PRESS = 30, CARPET = FULL + `
uniform vec4 one[${PRESS}];
float cloth(vec2 p){ return fbm(vec2(p.x * 2.6, p.y * .55) + seed) * .22 + .055 * sin(p.x * 5.1 + 1.6 * fbm(p * vec2(.6, .9) + seed)) + .02 * noise(p * vec2(5., 14.)); }
void main(){
  vec2 P = spot(), d = B - A; float L = length(d); d /= L; vec2 n = vec2(-d.y, d.x), q = P - A; float x = dot(q, d), y = dot(q, n), open = v.x * L, on = v.y, s = clamp(x / L, 0., 1.), w = mix(v.z, v.w, s), Y = y / w, aY = abs(Y); vec3 l = vec3(0.); float cover = .62 * on, px = 1.3 * scr.x / res.x;
  float lit = 0.; vec3 warm = vec3(1., .74, .36);
  float in_ = step(0., x) * step(x, open), cl_ = smoothstep(px, -px, abs(y) - w) * in_;
  // Velvet: light runs along the folds, and the pile is brightest where it leans away.
  if (cl_ > 0.) {
    vec2 g = vec2(x, y) / U * 1.7; float e = .035, h = cloth(g), hx = cloth(g + vec2(e, 0.)) - h, hy = cloth(g + vec2(0., e)) - h, rip = exp(-(open - x) / U * 1.4) * (1. - step(.999, v.x)); vec3 N = normalize(vec3(-(hx + rip * .012 * cos(x / U * 14.)) / e * .85, -hy / e * .85, 1.)), Lg = normalize(vec3(-.55, -.55, .62)); float df = max(0., dot(N, Lg)), rim = pow(1. - N.z, 1.1), nap = .82 + .36 * noise(vec2(x, y) * .85) * noise(vec2(x, y) * .31 + 4.);
    vec3 c = mix(vec3(.16, .0, .015), vec3(.86, .045, .085), df * df) * nap + vec3(1., .22, .24) * rim * .62; c *= .72 + .5 * exp(-Y * Y * 1.6);
    // The border: two gold cords, and a chain of diamonds woven in between.
    float b = (1. - aY) * w / U, cord = smoothstep(.016, .006, abs(b - .055)) + smoothstep(.012, .004, abs(b - .215)); vec2 z = vec2(fract(x / U * 4.6) - .5, (b - .135) * 4.6); float di = abs(z.x) + abs(z.y) * 1.25, wov = smoothstep(.035, .0, abs(di - .27)) + smoothstep(.12, .07, di); float thr = .7 + .5 * sin((x + y) * 1.5); vec3 gold = mix(vec3(.42, .20, .04), vec3(1., .80, .40), .25 + .9 * df) * thr; c = mix(c, gold * 1.15, clamp(cord + wov, 0., 1.));
    c *= 1. - .55 * exp(-b * 16.); c += warm * .18 * exp(-b * 3.) * (.7 + .3 * sin(t * 9. + x * .03)); l = c * on; cover = max(cover, cl_ * on);
  }
  // Fringe at the far end.
  { float f = x - L; float fr = smoothstep(px, -px, abs(y) - w) * step(0., f) * smoothstep(U * .13, U * .12, f) * step(.995, v.x); float st = .45 + .55 * sin(y * 1.35 + sin(f * .3)); l = mix(l, vec3(1., .76, .34) * st * .9, fr * on); cover = max(cover, fr * on); }
  // What is still rolled up runs ahead of it, and casts a shadow.
  if (v.x < 1.) { float r = U * mix(.40, .09, v.x), c0 = open + r * .7, k = (x - c0) / r, over = smoothstep(px, -px, abs(y) - w * 1.02); float sh = exp(-pow(max(0., k - .3) / 1.1, 2.)) * step(.0, k) * smoothstep(1.25, .9, abs(y) / w) * .75; cover = max(cover, sh * on); l *= 1. - sh * on * step(1., abs(k));
    if (abs(k) < 1.) { float nz = sqrt(1. - k * k), li = max(0., dot(normalize(vec3(k, 0., nz)), normalize(vec3(-.5, 0., .8)))), tx = asin(k) + open / r; vec3 c = mix(vec3(.14, .0, .012), vec3(.92, .06, .10), li) * (.8 + .3 * noise(vec2(tx * 9., y * .4))) + vec3(1., .3, .3) * pow(1. - nz, 2.) * .35; c *= .75 + .25 * smoothstep(.0, .1, abs(fract(tx * .32) - .5)); float bd = (1. - abs(y) / w) * w / U; c = mix(c, vec3(1., .78, .38) * (.3 + li), smoothstep(.016, .006, abs(bd - .055)) + smoothstep(.012, .004, abs(bd - .215))); l = mix(l, c, over * on); cover = max(cover, over * on); } }
  // Along both sides a rail with bulbs, lit one after the other as the carpet goes by. They run towards the other player.
  { float side = abs(y) - w - U * .10, rail = smoothstep(px, -px, abs(side) - U * .075) * in_; vec3 br = mix(vec3(.10, .055, .025), vec3(.42, .26, .11), smoothstep(U * .075, 0., abs(side))) + vec3(1., .78, .4) * smoothstep(U * .014, 0., abs(abs(side) - U * .064)) * .8; l = mix(l, br, rail * on); cover = max(cover, rail * on);
    float st = U * .27, i = floor(x / st), bx = (i + .5) * st, there = step(bx, open) * step(0., bx) * step(bx, L), since = (open - bx) / U; float ch = .42 + .58 * pow(.5 + .5 * cos((i / 3. - t * 2.7) * 6.28318), 3.); ch = mix(1.6, ch, smoothstep(0., 2.4, since + step(.999, v.x) * 3.)); vec2 bq = vec2(x - bx, side) / (U * .058); float r = length(bq); vec3 N = vec3(bq, sqrt(max(0., 1. - r * r))); float glass = smoothstep(1.06, .94, r); vec3 bc = mix(vec3(1., .55, .16), vec3(1., .96, .84), N.z * ch) * (.35 + ch) + vec3(1.) * pow(max(0., dot(N, normalize(vec3(-.5, -.5, .7)))), 30.); l = mix(l, bc, glass * there * on); l += (vec3(1., .62, .24) * exp(-r * .62) * .85 + warm * exp(-r * .19) * .20) * ch * there * on * (1. - glass);
    lit += exp(-abs(side) / U * 1.5) * smoothstep(-.4 * U, .4 * U, x) * smoothstep(open + .4 * U, open - .4 * U, x); }
  l += warm * lit * .16 * on * (.6 + .8 * fbm(P / U * 3.));
  // Stage lights beside the rail, swinging slowly through the dust in the air.
  for (int i = 0; i < 4; i++) for (int j = 0; j < 2; j++) { float si = j == 0 ? -1. : 1., at = (float(i) + .4) / 3.8, wx = mix(v.z, v.w, at); vec2 o = A + d * L * at + n * si * (wx + U * .34); float gone = smoothstep(at, at + .06, v.x); if (gone <= 0.) continue; float a = (.95 + .30 * sin(t * 1.7 + float(i) * 1.9 + float(j) * 2.4)); vec2 bd = d * cos(a) + n * si * sin(a), r = (P - o) / U; float f = dot(r, bd), c = dot(r, vec2(-bd.y, bd.x)); float hw = .05 + .20 * f; float be = step(0., f) * exp(-pow(c / hw, 2.) * 1.7) * exp(-f * .36) * (.45 + .8 * fbm(r * 1.6 + vec2(t * .35, seed))); vec3 tn = (i + j) % 2 == 0 ? vec3(1., .86, .60) : vec3(1., .42, .46); l += tn * be * gone * on * .62; float h = length(r); l += vec3(1., .93, .8) * exp(-h * h * 260.) * 1.6 * gone * on + tn * exp(-h * 9.) * .5 * gone * on; }
  // Where it leads to: a pool of light.
  { vec2 g = (P - B) / U; float r = length(g * vec2(1., 1.1)); l += vec3(1., .80, .46) * (smoothstep(1.75, 1.2, r) * .20 + exp(-pow((r - 1.45) * 7., 2.)) * .16) * smoothstep(.96, 1., v.x) * on; }
  for (int i = 0; i < ${PRESS}; i++) { vec4 o = one[i]; float u = t - o.z; if (u < 0. || u > .32) continue; vec2 g = (P - o.xy) / U; float r = length(g), f = exp(-u * 17.); l += (vec3(.88, .94, 1.) * exp(-r * r * 90.) * 3. + vec3(.62, .78, 1.) * (exp(-r * 2.6) * .55 + exp(-abs(g.y) * 55.) * exp(-abs(g.x) * 1.6) * .8 + exp(-abs(g.x) * 70.) * exp(-abs(g.y) * 3.) * .5)) * f * o.w; }
  l = 1. - exp(-l * 1.35); color = vec4(l, cover);
}`;

/* ---------- the chains ---------- */
/* one: from x, y, to x, y. two: when it leaves, when it lands. v: time since the pull, when they give way */
const CHAINS = FULL + `
uniform vec4 one[2], two[2];
const vec3 HOT = vec3(1., .52, .16);
vec3 metal(vec3 N, float g){ vec3 Lg = normalize(vec3(-.45, -.65, .6)); float d = max(0., dot(N, Lg)), sp = pow(max(0., dot(N, normalize(Lg + vec3(0., 0., 1.)))), 26.); return mix(vec3(.055, .05, .055), vec3(.60, .54, .47), d) * (.62 + .6 * g) + vec3(1., .92, .78) * sp * .95 + vec3(.34, .42, .60) * pow(1. - N.z, 2.5) * .30; }
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float pull = v.x, over = ease(v.y, v.y + .42, pull), cover = .50 * ease(0., .12, t) * (1. - ease(v.y + .1, v.y + .5, pull)); float px = 1.3 * scr.x / res.x;
  for (int i = 0; i < 2; i++) {      // where the points go into the table
    vec4 o = one[i], w = two[i]; float u = t - w.y; if (u > 0.) { vec2 p = (P - o.zw) / U * 1.35; if (length(p) < 4.) broken(l, cover, p, u, HOT, .75, .62); float r = length(p); l += vec3(1., .8, .5) * exp(-u * 15.) * exp(-r * r * .8) * 1.4; }
    float b = t - w.x; vec2 g = (P - o.xy) / U; if (b > 0. && b < .5) l += vec3(1., .72, .36) * (exp(-dot(g, g) * 5.) * exp(-b * 13.) * 1.6 + exp(-pow((length(g) - b * 5.) * 6., 2.)) * exp(-b * 12.) * .5);
  }
  for (int i = 0; i < 2; i++) {
    vec4 o = one[i], w = two[i]; float q = clamp((t - w.x) / (w.y - w.x), 0., 1.); if (t < w.x) continue; vec2 d = o.zw - o.xy; float L = length(d); d /= L; vec2 n = vec2(-d.y, d.x), p = P - o.xy; float hit = t - w.y, x = dot(p, d), y = dot(p, n), tip = L * (1. - (1. - q) * (1. - q)), loose = (1. - q) * .5 + (hit > 0. && pull < 0. ? .10 * exp(-hit * 9.) : 0.), z = U * .135, st = x / L;
    float wave = sin(x / U * 2.7 - t * 34.) * loose * .32 * U * sin(clamp(x / max(tip, 1.), 0., 1.) * 3.14159) + (pull > 0. ? sin(st * 3.14159) * sin(pull * 70.) * exp(-pull * 8.) * .11 * U : 0.); y -= wave; float heat = pull > 0. ? exp(-pull * 2.4) * (.55 + .45 * noise(vec2(st * 30., t * 20.))) + over * 1.2 : 0.; float left = smoothstep(over * 1.25 - .1, over * 1.25, .5 - abs(st - .5) * .0 + .5 * (fbm(vec2(x / U * 3., y / U * 3. + float(i) * 5.)) - .5) + .28 * abs(st - .5) + .12) * step(over, .999);
    // The shadow of the chain on the table.
    { float sy = abs(y - z * 1.2) - z * .7; float sh = smoothstep(z * .9, -z * .4, sy) * step(0., x) * step(x, tip) * .55 * left; cover = max(cover, sh); l *= 1. - sh; }
    // Links: every other one lies flat, the ones between stand on their edge.
    float lk = z * 1.72, slide = pull > 0. ? 0. : (tip - L) , X = x - slide; vec3 c = vec3(0.); float al = 0.; for (int j = 0; j < 2; j++) { float off = float(j) * lk, id = floor((X + off) / (2. * lk)), fx = X + off - (id + .5) * 2. * lk; if (x < -z || x > tip - z * .6) continue; float g = noise(vec2(X, y) * .22 + float(j) * 9.) ;
      if (j == 0) { vec2 a = vec2(max(0., abs(fx) - lk * .62), y); float rr = length(a) - z * .60, th = z * .30, e = rr / th; float in_ = smoothstep(px, -px, abs(rr) - th); if (in_ > 0.) { vec2 dr = length(a) > .01 ? normalize(vec2(a.x * sign(fx), a.y)) : vec2(0., 1.); vec3 N = vec3(dr * e, sqrt(max(0., 1. - e * e))); float un = smoothstep(lk * .3, lk * .95, abs(fx)) * smoothstep(z * .5, 0., abs(y)); c = mix(c, metal(vec3(N.x * d + N.y * n, N.z), g) * (1. - .55 * un), in_ * (1. - al * .0)); al = max(al, in_); } }
      else { vec2 a = vec2(max(0., abs(fx) - lk * .74), y); float rr = length(a), th = z * .31, e = rr / th, in_ = smoothstep(px, -px, rr - th); if (in_ > 0.) { vec3 N = vec3(a.x / th * sign(fx), y / th, sqrt(max(0., 1. - e * e))); c = mix(c, metal(vec3(N.x * d + N.y * n, N.z), g) * 1.08, in_); al = max(al, in_); } } }
    c = c * (1. - heat * .5) + (HOT * 1.5 + vec3(.5, .4, .2) * heat) * heat * .9; al *= left; float burn = smoothstep(.16, 0., abs(left - .5) * .4) * step(.001, over) * step(over, .999); l = mix(l, c * 1.25, al); cover = max(cover * (1. - al), al); cover = max(cover, al); l += HOT * al * burn * .9;
    if (pull > 0.) { float gl = exp(-abs(y) / U * 5.) * smoothstep(-.1 * U, .9 * U, x) * smoothstep(L + .1 * U, L - .5 * U, x); l += HOT * gl * heat * .5; float run = exp(-pow((st - (1. - pull * 4.5)) * 9., 2.)); l += vec3(1., .85, .55) * run * exp(-abs(y) / U * 9.) * smoothstep(-.1 * U, .6 * U, x) * smoothstep(L + .1 * U, L - .3 * U, x) * 1.2; }
    // The point: forged steel with two barbs.
    { vec2 h = vec2(x - tip, y) / (U * .40); float hx = h.x + .02 + step(0., hit) * .16, ay = abs(h.y), bl = max(ay - (.0 - hx) * .42, max(-hx - .62, hx)), bar = max(abs(ay - .20 - (-hx - .50) * .55) - .075 * smoothstep(-1.02, -.55, hx), max(-hx - 1.02, hx + .48)), sha = max(ay - .085, max(-hx - 1.15, hx + .4)), D = min(min(bl, bar), sha), pp = px / (U * .40), in_ = smoothstep(pp, -pp, D); if (hit > 0.) in_ *= smoothstep(-.14, -.22, hx);
      if (in_ > 0.) { float bev = D == bl ? sign(h.y) * .55 : D == sha ? h.y / .085 * .8 : sign(h.y) * -.3; vec3 N = normalize(vec3(bev * n + d * .15, .8)); vec3 cc = metal(N, noise(h * 30.)) * 1.25 + vec3(1., .95, .85) * smoothstep(.022, 0., abs(D)) * .4; cc += HOT * heat * .7; l = mix(l, cc, in_ * left); cover = max(cover, in_ * left); } if (q < 1.) l += vec3(1., .8, .5) * exp(-length(h - vec2(-.1, 0.)) * 2.8) * .5; }
  }
  if (pull > 0.) { vec2 g = (P - B) / U; float r = length(g * vec2(1., 1.2)), e = r - 3.2 * exp(-pull * 6.); l += vec3(1., .74, .4) * exp(-e * e * 60.) * exp(-pull * 4.) * .8; vec2 dd = normalize(A - B); float al = dot(g, dd), ac = dot(g, vec2(-dd.y, dd.x)); l += vec3(1., .82, .55) * pow(noise(vec2(ac * 9., al * .5 - pull * 9.)), 5.) * exp(-abs(ac) * .9) * smoothstep(0., .6, al) * smoothstep(3.6, 1., al) * exp(-pull * 6.) * 2.2; }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;

/* ---------- the spotlights ---------- */
/* one: the lamps x, y, how bright, and how wide in px. two: how bright each tone is (r g b). v: how much of it is there, time since they collide, how high the middle lies in px. press: as above */
const NIGHT = FULL + `
uniform vec4 one[2], two[2], press[${PRESS}];
void main(){
  vec2 P = spot(), C = vec2(scr.x * .5, v.z); vec3 l = vec3(0.); float on = v.x, clash = v.y, cover = 0., light = 0.;
  for (int i = 0; i < 2; i++) {
    vec4 o = one[i]; vec3 c = two[i].rgb; vec2 T_ = i == 0 ? A : B, d = T_ - o.xy; float L = length(d); d /= L; vec2 n = vec2(-d.y, d.x), q = P - o.xy; float x = dot(q, d) / L, y = dot(q, n), hw = mix(U * .10, o.w, clamp(x, 0., 1.2)), Y = y / hw; float br = o.z;
    // The beam, with dust and smoke in it.
    float dust = fbm(q / U * vec2(1.1, 1.1) + vec2(t * .22, -t * .16) + float(i) * 9.), fine = noise(q / U * 34. + vec2(t * 2., t * 1.3)); float be = exp(-pow(abs(Y), 3.4) * 1.5) * smoothstep(-.02, .06, x) * smoothstep(1.05, .90, x) * (1.15 - .62 * x); l += c * be * br * (.16 + .58 * dust * dust + .7 * pow(fine, 9.));
    // The pool it throws on the table, with the rings of the lens.
    vec2 g = (P - T_) / o.w; float r = length(vec2(dot(g, d) * .92, dot(g, n))), pool = smoothstep(1.06, .93, r), ring = exp(-pow((r - .90) * 13., 2.)) * .5 + exp(-pow((r - .55) * 8., 2.)) * .12; l += c * (pool * (.15 + .10 * fbm(P / U * 4.)) + ring * pool * .8 + exp(-r * r * .7) * .12) * br; light = max(light, pool * min(1., br));
    vec2 h = (P - o.xy) / U; l += (c * exp(-length(h) * 1.6) * 1.3 + vec3(1.) * exp(-dot(h, h) * 6.) * 1.5) * br;
  }
  cover = .80 * on * (1. - .82 * light);
  // The crowd in the dark takes pictures.
  for (int i = 0; i < ${PRESS}; i++) { vec4 o = press[i]; float u = t - o.z; if (u < 0. || u > .3) continue; vec2 g = (P - o.xy) / U; float r = length(g), f = exp(-u * 18.); l += vec3(.72, .84, 1.) * (exp(-r * r * 160.) * 3. + exp(-r * 4.) * .4 + exp(-abs(g.y) * 70.) * exp(-abs(g.x) * 2.6) * .7) * f * o.w * on; }
  // Something from each corner meets in the middle.
  for (int i = 0; i < 2; i++) { vec3 c = mix(two[i].rgb, vec3(1.), .1); vec2 S0 = i == 0 ? A : B, d = C - S0; float L = length(d); d /= L; vec2 q = P - S0; float x = dot(q, d) / L, y = dot(q, vec2(-d.y, d.x)) / U, h = 1. + clash / .30; if (clash < 0. && h > 0.) { float e = h * h, b = e - x; float tr = step(0., b) * exp(-b * 3.4) * exp(-pow(y / (.05 + b * .20 + .02 * sin(x * 40. + t * 40.)), 2.)) * (.5 + .9 * noise(vec2(x * 14. - t * 26., y * 9.))); l += (c * 2. + .4) * tr; vec2 k = (P - S0 - d * L * e) / U; l += (c * exp(-length(k) * 4.5) + vec3(1.) * exp(-dot(k, k) * 60.)) * 1.8; } }
  if (clash >= 0.) {
    vec2 g = (P - C) / U; float r = length(g), a = atan(g.y, g.x); vec2 ax_ = normalize(B - A); float si = smoothstep(-.5, .5, dot(normalize(g + .001), ax_)); vec3 c = mix(two[0].rgb, two[1].rgb, si); float ray = pow(noise(dir(a) * 8. + seed) * noise(dir(a) * 23. - seed), 1.8) * 8.; l += c * ray * smoothstep(5.2 * (1. - exp(-clash * 7.)), 0., r) * exp(-clash * 3.4) * 1.1 + vec3(1., .97, .9) * exp(-clash * 14.) * exp(-r * r * .5) * 2.6;
    float e = r - 5.4 * (1. - exp(-clash * 3.2)); l += (vec3(1., .95, .88) * exp(-e * e * 320.) + c * exp(-abs(e) * 4.) * step(e, 0.) * .35) * exp(-clash * 3.4);
    // Along the line between them it goes on burning.
    vec2 m = vec2(-ax_.y, ax_.x); float w = dot(g, ax_), z = dot(g, m), f = fbm(vec2(z * 1.8 + seed, t * 2.8)), bolt = abs(w - (f - .47) * .85); float len = smoothstep(4.6, 1.2, abs(z)); l += (c * exp(-bolt * 9.) * .9 + vec3(1.) * exp(-bolt * bolt * 900.) * 1.3) * len * exp(-clash * 1.7) * smoothstep(.0, .05, clash) * (.7 + .3 * sin(t * 61.)); cover = max(cover, .35 * exp(-r * r * .35) * on);
  }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;
/* The air that is dragged along when the chains have let go: from the challenged player (B) to the challenger (A), closer and closer
   together, and round and round them at the end. v: time since it began. */
const AIR = FULL + `
void main(){
  vec2 P = spot(), d = A - B; float L = length(d) / U, u = v.x; vec2 e = normalize(d), n = vec2(-e.y, e.x), a = (P - B) / U, b = (P - A) / U; float X = dot(a, e), Y = dot(a, n), q = X / L; vec3 l = vec3(0.); float cover = 0.;
  float front = -.15 + 1.45 * ease(0., .42, u), tail = -.6 + 1.9 * ease(.26, .95, u), wide = mix(2.1, .62, smoothstep(-.1, 1., q)), run = X * .42 - u * 10.;
  float w = fbm(vec2(run * .45, Y * .55 + seed)) - .5, yy = Y / wide + w * .42 + .10 * sin(X * 1.7 - u * 9. + seed), core = exp(-yy * yy * 1.15), here = smoothstep(-.42, .05, q) * smoothstep(front, front - .28, q) * smoothstep(tail - .25, tail + .2, q) * smoothstep(1.16, .98, q);
  float n1 = pow(1. - abs(2. * noise(vec2(run * .55, yy * 7. + seed)) - 1.), 7.), n2 = pow(1. - abs(2. * noise(vec2(run * .85 + 7., yy * 17.)) - 1.), 9.), veil = smoothstep(.34, .8, fbm(vec2(run * .7, yy * 2.1 + 3.)));
  float m = here * core; l += (vec3(.95, .97, 1.) * (n1 * .85 + n2 * .7) + vec3(.80, .74, .66) * veil * .42) * m; cover = max(cover, (veil * .34 + n1 * .2) * m);
  float lead = q - front + .06; l += vec3(1., .97, .92) * exp(-lead * lead * 900.) * exp(-yy * yy * 2.6) * (.35 + n1) * step(q, 1.05) * smoothstep(-.2, .1, q) * .8;
  // It winds itself up around the challenger, and is let go.
  float r = length(b * vec2(1., 1.35)), k = atan(b.y, b.x), on = ease(.26, .46, u) * (1. - ease(.66, 1.02, u)), lr = log(r + .08), z = mix(2.6, 1.1, ease(.26, .6, u)); vec2 s = dir(k + lr * 2.1 + u * 13.); float arm = pow(1. - abs(2. * noise(s * 3.2 + vec2(lr * 1.2, seed)) - 1.), 5.), fog = fbm(s * 1.9 + vec2(lr * .9 - u * 2., seed)), band = smoothstep(z * 1.25, z * .5, r) * smoothstep(.16, .55, r);
  l += (vec3(.95, .97, 1.) * arm * .75 + vec3(.80, .74, .66) * fog * fog * .7) * band * on; cover = max(cover, fog * band * on * .3); float burst = u - .60; if (burst > 0.) { float g = r - 3.4 * (1. - exp(-burst * 4.6)); l += vec3(1., .96, .9) * (exp(-g * g * 260. / (1. + burst * 14.)) + exp(-abs(g) * 5.) * step(g, 0.) * .18) * exp(-burst * 5.) * .9; }
  l = 1. - exp(-l * 1.2); color = vec4(l, cover);
}`;
const SRC = { carpet: CARPET, harpoon: CHAINS, lights: NIGHT };

async function carpet(c) {
  const { W, H, me, foe, k, T: s } = c, OPEN = 180, ROLL = 760, LIFE = 2700, U = unit(c), all = Math.hypot(foe.x - me.x, foe.y - me.y) || 1, ux = (foe.x - me.x) / all, uy = (foe.y - me.y) / all, nx = -uy, ny = ux, z = Math.max(.66, k), one = new Float32Array(PRESS * 4);
  const x0 = me.x + ux * me.size * .5, y0 = me.y + uy * me.size * .5, d = Math.max(60, all - me.size * .5 - foe.size * .42), end = { x: x0 + ux * d, y: y0 + uy * d };
  // The press: spots far from the carpet on both sides, wherever there is room for them.
  const press = []; for (let i = 0; i < 400 && press.length < PRESS; i++) { const x = R(14, W - 14), y = R(H * .06, Math.min(H - 60, (c.floor || H) - 24)), off = (x - x0) * nx + (y - y0) * ny; if (Math.abs(off) < Math.min(W, H) * (W < 760 ? .32 : .38) || press.some(p => Math.hypot(p.x - x, p.y - y) < 40)) continue; press.push({ x, y }); }
  while (press.length < PRESS) press.push({ x: press.length % 2 ? 16 : W - 16, y: R(.1, .8) * H });
  const pops = press.map((p, i) => ({ ...p, at: i < 11 ? 120 + i * 74 + R(-30, 30) : OPEN + ROLL + (i < 23 ? R(-30, 260) : R(260, 1000)) })); pops.forEach((p, i) => one.set([p.x, p.y, p.at / 1000, R(.7, 1.3)], i * 4));
  T.sfx('carpet', { open: OPEN * s, roll: ROLL * s, pan: T.panOf(me.x), to: T.panOf(foe.x), pops: pops.map(p => [p.at * s, T.panOf(p.x)]) });
  const ease = q => 1 - (1 - q) ** 2.4;      // how the roll runs
  full(c, 'carpet', CARPET, U, LIFE, t => ({ A: [x0, y0], B: [end.x, end.y], v: [ease(cl((t * 1000 - OPEN) / ROLL)), soft(t / .16) * (1 - soft((t * 1000 - LIFE + 520) / 480)), 78 * z, 58 * z], one }), 'under');
  for (let i = 0; i < 9; i++) later(c, OPEN + i * ROLL / 9, () => { const e = ease(i / 9); M.dust(x0 + ux * d * e, y0 + uy * d * e, 150 * k, { a: .35, life: 620 }); });
  await wait((OPEN + ROLL * .97) * s); if (!c.live()) return;
  c.hit(); T.quake(6, 320); M.dust(end.x, end.y, 280 * k, { a: .5 }); M.flash(foe.x, foe.y, foe.size * 3, '#ffe6b0', { life: 460 }); M.cast?.({ k: 'fan', x: foe.x, y: foe.y, w: foe.size * 4.6, life: 1300, c: '#ffd98a', c2: '#ff5a6a', a: .6, in: .04, out: .5 }); edge(c, '#fff4dc', .32, 420); M.leaves(foe.x, foe.y, 30, '#ffcf6b', { speed: [120, 560] }); M.sparks(end.x, end.y, 24, '#ffe2a0', { speed: [120, 620] });
  await wait(980 * s);
}

async function harpoon(c) {
  const { W, H, me, foe, k, T: s } = c, SHOT = 300, GAP = 170, PULL = GAP + SHOT + 130, GIVE = .62, U = unit(c), z = Math.max(.75, k), one = new Float32Array(8), two = new Float32Array(8), from = [-1, 1].map(q => ({ x: Math.max(16, Math.min(W - 16, me.x + q * 330 * k)), y: H + 24 })), to = [-1, 1].map(q => ({ x: foe.x - q * 52 * z, y: foe.y + 6 }));
  from.forEach((a, i) => { one.set([a.x, a.y, to[i].x, to[i].y], i * 4); two.set([i * GAP / 1000, (i * GAP + SHOT) / 1000, 0, 0], i * 4); });
  T.sfx('harpoon', { shot: SHOT * s, pan: T.panOf(foe.x) }); full(c, 'harpoon', CHAINS, U, PULL + 1450, t => ({ A: [me.x, me.y], B: [foe.x, foe.y], v: [t - PULL / 1000, GIVE, 0, 0], one, two }));
  from.forEach((a, i) => { const b = to[i], w = Math.atan2(b.y - a.y, b.x - a.x); later(c, i * GAP + 10, () => M.sparks(a.x, H - 8, 16, '#ffd27a', { way: w, wide: .7 })); later(c, i * GAP + SHOT, () => { M.sparks(b.x, b.y, 34, '#ffd27a', { way: w + Math.PI, wide: 2.2, speed: [200, 1050], c2: '#ff5a14' }); M.shards(b.x, b.y, 12, '#8a7768', '#231c1a', { speed: [120, 620], size: [5, 14] }); M.dust(b.x, b.y, 170 * k); T.quake(7, 220); }); });
  await wait(PULL * s); if (!c.live()) return;
  // The pull.
  c.hit(); T.quake(14, 520); edge(c, '#ffb54a', .4); const dx = me.x - foe.x, dy = me.y - foe.y, d = Math.hypot(dx, dy) || 1; c.foeEl?.animate({ translate: ['0 0', `${dx / d * 26}px ${dy / d * 26}px`, `${dx / d * 20}px ${dy / d * 20}px`, '0 0'], offset: [0, .2, .6, 1] }, 620 * s); M.dust(foe.x, foe.y, 440 * k);
  later(c, GIVE * 1000, () => from.forEach((a, i) => { const b = to[i]; for (let j = 0; j < 12; j++) { const q = j / 11; M.sparks(mix(a.x, b.x, q), mix(a.y, b.y, q), 4, '#ffcf7a', { speed: [40, 420], c2: '#ff5a14', life: [240, 700] }); if (j % 2) M.shards(mix(a.x, b.x, q), mix(a.y, b.y, q), 2, '#cbb99a', '#3f362e', { size: [5, 12], speed: [40, 300] }); } }));
  await wait((GIVE * 1000 + 70) * s); if (!c.live()) return;
  // The chains are gone, and the air rushes after them: everything loose on the table is dragged to the challenger.
  const t0 = performance.now(), PASS = 1080, far = Math.min(1, W / 900); T.sfx('drag', { ms: 480 * s, pan: T.panOf(foe.x), to: T.panOf(me.x) }); full(c, 'air', AIR, U, PASS, () => ({ A: [me.x, me.y - 30 * k], B: [foe.x, foe.y], v: [(performance.now() - t0) / 1000 / s, 0, 0, 0] })); T.quake(6, 520);
  for (let i = 0, n = Math.round(64 * far) + 14; i < n; i++) { const r = R(20, 300) * k, a = R(0, 6.3), o = { x: foe.x + Math.cos(a) * r * 1.3, y: foe.y + Math.sin(a) * r * .7 }, q = R(.4, .7), side = R(-150, 150) * k; M.cast?.({ k: 'spark', from: o, via: { x: mix(o.x, me.x, q) - dy / d * side, y: mix(o.y, me.y, q) + dx / d * side }, goal: { x: me.x + R(-70, 70) * k, y: me.y + R(-50, 30) * k }, face: 1, ease: 'in', w: R(12, 42) * z, h: R(1.5, 3.6), delay: R(0, 330) * s, life: R(330, 560) * s, c: pick(['#f3f6ff', '#d9cbb2', '#cfa56a']), c2: '#8f7c62', a: .85, in: .15, out: .2 }); }
  c.foeEl?.animate({ translate: ['0 0', `${dx / d * 17}px ${dy / d * 17}px`, `${dx / d * 9}px ${dy / d * 9}px`, '0 0'], rotate: ['0deg', '1.6deg', '-1deg', '0deg'], offset: [0, .3, .62, 1] }, 720 * s);
  later(c, 600, () => { M.dust(me.x, me.y - 20 * k, 420 * k); T.quake(9, 300); });
  await wait(800 * s);
}

async function lights(c) {
  const { W, H, me, foe, k, T: s } = c, LIFE = 2300, HIT = 900, U = unit(c), one = new Float32Array(8), two = new Float32Array([1, .80, .44, 1, 1, .26, .32, 1]), press = new Float32Array(PRESS * 4), mid = H * .45, lamp = [{ x: W * .03, y: -20 }, { x: W * .97, y: H + 20 }], AT = [60, 390], wide = [me, foe].map(p => (p.size || 120) * 1.12 + 34 * Math.max(.7, k));
  T.sfx('spotlights', { gap: 330 * s });
  for (let i = 0; i < PRESS; i++) { const side = i % 4, x = side === 0 ? R(0, .14) * W : side === 1 ? R(.86, 1) * W : R(.08, .92) * W, y = side === 2 ? R(.01, .09) * H : side === 3 ? R(.86, .97) * (c.floor || H) : R(.05, .85) * H; press.set([x, y, i < 8 ? .3 + i * .09 : HIT / 1000 + R(0, 1) ** 2 * 1.1, R(.5, 1.1)], i * 4); }
  // A lamp that is switched on stutters once before it stays.
  const flick = u => (u < 0 ? 0 : u < .03 ? 1.5 : u < .075 ? .12 : u < .11 ? 1 : u < .14 ? .5 : 1 + .7 * Math.exp(-(u - .14) * 9));
  full(c, 'lights', NIGHT, U, LIFE, t => {
    const on = soft(t / .12) * (1 - soft((t * 1000 - LIFE + 500) / 460)); lamp.forEach((p, i) => one.set([p.x, p.y, flick(t - AT[i] / 1000) * on, wide[i]], i * 4)); const sw = i => [Math.sin(t * 1.9 + i * 2) * 5, Math.cos(t * 1.5 + i) * 4];
    return { A: [me.x + sw(0)[0], me.y + sw(0)[1]], B: [foe.x + sw(1)[0], foe.y + sw(1)[1]], v: [on, t - HIT / 1000, mid, 0], one, two, press };
  }, 'under');
  [me, foe].forEach((p, i) => later(c, AT[i], () => { M.motes(p.x, p.y, 18, i ? '#ffb0ba' : '#ffe9b0', { dx: wide[i], dy: wide[i] * .7 }); T.quake(3, 160); }));
  await wait(HIT * s); if (!c.live()) return;
  const vs = put('<b>VS</b>', W / 2, mid, 420 * k, 220 * k, (LIFE - HIT) * s, 'versus'); anim(vs, { opacity: [0, 1, 1, 1, 0], transform: ['scale(3.4)', 'scale(.90)', 'scale(1)', 'scale(1.05)', 'scale(1.12)'], filter: ['brightness(4) blur(4px)', 'brightness(2.4)', 'brightness(1.1)', 'brightness(1)', 'brightness(1)'], offset: [0, .09, .17, .72, 1] }, (LIFE - HIT) * s, { easing: 'linear' });
  c.hit(); T.quake(13, 460); M.sparks(W / 2, mid, 60, '#ffd27a', { speed: [260, 1500], c2: '#ff3b57' }); M.cast?.({ k: 'flare', x: W / 2, y: mid, w: 1400 * k, h: 380 * k, life: 460, c: '#ffd98a', a: .7, in: 0, out: .9 });
  await wait(640 * s);
}
return { carpet, harpoon, lights, warm(id) { if (SRC[id]) kit.warm(id, SRC[id]); if (id === 'harpoon') kit.warm('air', AIR); } };
};
