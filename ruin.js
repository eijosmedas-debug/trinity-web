/* Two ways of winning a duel, from the store, both painted by the graphics card with the tools of zero.js (the kit):
   sword: a great sword hangs over the loser, is drawn back, and is stabbed through their cards into the earth. It is driven in
          once more, deeper, and the ground tears open around it.
   hole:  a black hole with everything that belongs to it: light that bends around it, a disc of glowing gas, and cards that are
          drawn out long and thin before they go over the edge. Then it collapses.
   effects.js gives them out in the slot 'finish'. What they get (c) is told there. Time 0 in the pictures is the blow. */
window.TrinityRuin = (T, kit) => {
const { M, wait } = T, { HEAD, FULL, paint, full, unitOf, dusk, drift, shatter, edge, anim } = kit, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)];

/* A: where it strikes. B: which way it leans on the screen. v: time since the blow, how near it is (0 to 1), how steep it stands,
   when it is driven in deeper. It is seen in perspective: the hilt is nearer to us than the point. */
const SWORD = FULL + `
const vec3 SKY = vec3(1., .66, .24), GOLD = vec3(1., .74, .36), WHITE = vec3(1., .96, .88); const float LONG = 2.35, Z = 1.78, HIGH = 6.2;
/* The sword along x, the point in 0. rgb: light, a: how much it covers. */
vec4 sword(vec2 q, float glow){
  float x = q.x, y = q.y * (1. - .05 * x), ay = abs(y), px = .75 / U * scr.y / res.y; vec3 l = vec3(0.); float cover = 0.;
  // The blade: two bevels, a groove down the middle, and letters that burn in it.
  float w = .205 * (1. - .2 * smoothstep(.3, 1.5, x)) * pow(clamp(x / .56, 0., 1.), .72), d = max(ay - w, max(-x, x - 1.56)), in_ = smoothstep(px, -px, d);
  if (d < .3) {
    float grain = fbm(vec2(x * 2.4 + seed, y * 34.)), bevel = smoothstep(w * .42, w * .5, ay), rim = smoothstep(w * .82, w, ay), lit = y < 0. ? 1. : .34, sky = .5 + .5 * sin(x * 2.6 - y * 5. + 1.);
    vec3 steel = mix(mix(vec3(.10, .13, .18), vec3(.44, .52, .62), .35 + .4 * sky), mix(vec3(.13, .16, .22), vec3(.86, .93, 1.), lit * (.55 + .45 * sky)), bevel) * (.72 + .5 * grain) + vec3(.9, .96, 1.) * rim * (.25 + .6 * lit);
    float groove = smoothstep(.026, .018, ay) * step(.16, x) * step(x, 1.45); steel = mix(steel, vec3(.035, .05, .08), groove * .85);
    float c = x * 8.5, v = fract(c), h = hash(vec2(floor(c), 4. + seed)); float mark = step(.2, v) * step(v, .8) * step(.3, x) * step(x, 1.36) * smoothstep(.02, .014, abs(ay - .004)) * (step(abs(v - .5 - (h - .5) * .4), .09) + step(abs(ay - .009 * h), .0035) + step(abs((v - .5) * (h > .5 ? 1. : -1.) - y * 16.), .1));
    steel += (SKY * 1.6 + .4) * min(mark, 1.) * (.35 + glow * 1.6) + SKY * groove * glow * .5; l += steel * in_ + SKY * exp(-max(d, 0.) * 13.) * (.1 + .5 * glow) * (1. - in_) * step(-.05, x); cover = in_;
  }
  // The guard sweeps up to both sides, then the grip, and a stone in the pommel.
  { float gy = abs(q.y), bend = 1.56 - .17 * gy * gy * 4., g = max(abs(q.x - bend) - mix(.075, .034, clamp(gy / .5, 0., 1.)), gy - .52), knob = length(q - vec2(1.56 - .17, sign(q.y) * .52)) - .058; g = min(g, knob); g = min(g, (abs(q.x - 1.56) + gy * .8) - .15);
    float gi = smoothstep(px, -px, g), sh = clamp(.55 - g * 9. - q.y * .55 + (1.56 - q.x) * 1.4, 0., 1.5); vec3 au = mix(vec3(.16, .07, .02), GOLD, sh * .8) + vec3(1., .9, .7) * smoothstep(-.02, -.004, g) * .34 * (q.y < 0. ? 1.2 : .4); l = mix(l, au, gi); cover = max(cover, gi);
    float gem = length((q - vec2(1.56, 0.)) / vec2(.06, .045)) - 1.; l = mix(l, SKY * (.5 + glow) + pow(max(0., 1. - length(q - vec2(1.545, -.014)) * 26.), 2.), smoothstep(.1, -.1, gem) * gi); }
  { float hx = q.x - 1.64, h = max(abs(q.y) - .046 * (1. + .22 * sin(hx * 9. + .4)), max(-hx, hx - .5)), hi = smoothstep(px, -px, h), wrap = abs(fract(hx * 13. + q.y * 7.) - .5) * 2.; l = mix(l, mix(vec3(.12, .06, .06), vec3(.62, .34, .25), smoothstep(.15, .9, wrap)) * (1.35 - abs(q.y + .012) * 19.) + GOLD * .8 * smoothstep(.16, .03, wrap), hi); cover = max(cover, hi);
    vec2 pq = q - vec2(2.22, 0.); float pm = length(pq) - .092, pi_ = smoothstep(px, -px, pm); vec3 au = mix(vec3(.2, .09, .03), GOLD, clamp(.6 - pq.y * 6. - pq.x * 2., 0., 1.2)); float st = length(pq) - .05; au = mix(au, SKY * (.45 + glow * .9) + pow(max(0., 1. - length(pq + vec2(.012, .016)) * 30.), 2.), smoothstep(px, -px, st)); l = mix(l, au, pi_); cover = max(cover, pi_); }
  return vec4(l, cover);
}
/* Cracks that run out over the ground, jagged and thin at the end. x: open, y: the light out of them. */
vec2 torn(vec2 g, float grow){
  float r = length(g), a = atan(g.y, g.x) / 6.28318 + .5; vec2 o = vec2(0.);
  for (int k = 0; k < 2; k++) { float N = k == 0 ? 8. : 13., n = floor(a * N); for (int j = -1; j <= 1; j++) {
    float i = n + float(j), id = mod(i, N) + float(k) * 31., h = hash(vec2(id, seed)), len = (k == 0 ? 2.1 + 2.1 * h : .9 + 1.1 * h) * grow; if (r > len) continue;
    float jag = ((noise(vec2(r * 3.6 + h * 40., id)) - .5) * .62 + (noise(vec2(r * 13., id + 9.)) - .5) * .17) * min(r * 1.4, 1.), d = abs((a - (i + .2 + .6 * h) / N) * 6.28318 * r + jag), w = (k == 0 ? .075 : .042) * (1. - r / len) + .004;
    o.x = max(o.x, smoothstep(w, w * .45, d)); o.y += exp(-d * 8.) * (1. - r / len) * (k == 0 ? .8 : .4); } }
  return o;
}
/* Slabs of rock that are pushed up around the blade: those behind it first, and those in front of it afterwards. */
void slabs(inout vec3 l, inout float cover, vec2 p, float u, float again, float stay, float front){
  for (int i = 0; i < 9; i++) {
    float f = float(i), h = hash(vec2(f, seed + 3.)), h2 = hash(vec2(f + 20., seed)), a = (f + h * .8) / 9. * 6.28318; if (sin(a) * front < 0.) continue;
    float e = max(0., u - h * .03), e2 = max(0., u - again - h2 * .04), up = .45 * (1. - exp(-e * 20.) * cos(e * 26.)) + .62 * (1. - exp(-e2 * 17.) * cos(e2 * 24.)) * step(.0001, e2); vec2 at = vec2(cos(a) * (.50 + .34 * h2), .05 + sin(a) * (.50 + .34 * h2) * .6), d = normalize(vec2(cos(a) * (.7 + .5 * h), -1. + .3 * sin(a))), q = p - at;
    float x = dot(q, d), y = dot(q, vec2(-d.y, d.x)), high = (.27 + .30 * h) * up; if (high < .01) continue; float s = x / high, w = (.20 + .13 * h2) * (1. - .30 * clamp(s, 0., 1.)) + (step(.5, noise(vec2(x * 11., f * 7. + sign(y) * 3.))) - .5) * .035, top = high + y * (h - .5) * 1.1 + (step(.5, noise(vec2(y * 13., f))) - .5) * .05, m = smoothstep(.012, -.012, max(abs(y) - w, max(-x - .05, x - top))) * stay; if (m <= 0.) continue;
    float face = smoothstep(-.02, .02, y + (h - .5) * .10 + (noise(vec2(x * 9., f)) - .5) * .05), grain = fbm(q * 9. + f * 5.); vec3 c = mix(vec3(.34, .285, .24), vec3(.095, .08, .075), face) * (.5 + .95 * grain) * (.65 + .5 * s); c = mix(c, vec3(.52, .44, .365) * (.6 + .7 * grain), smoothstep(top - .075, top - .06, x)); c += vec3(.8, .66, .5) * smoothstep(.022, 0., abs(abs(y) - w + .012)) * (1. - face) * .3 + SKY * exp(-max(x, 0.) * 7.) * (1.5 * exp(-u * 1.1) + .1);
    l = mix(l, c, m); cover = max(cover, m); }
}
void main(){
  vec2 p = (spot() - A) / U; float u = v.x, near = v.y, steep = v.z, again = v.w, u2 = u - again; vec3 l = vec3(0.); float cover = 0., stay = 1. - ease(1.45, 2., u);
  vec2 g = vec2(p.x, (p.y - .05) / .6); float r = length(g), a = atan(g.y, g.x);
  // How far the point is from the ground, along the blade: it hangs there, is drawn back, comes down, and is driven in.
  float off = 2.15 + .05 * sin(t * 31.) * near + .95 * ease(-.40, -.13, u); if (u > -.105) off = mix(3.1, -.46, pow(clamp((u + .105) / .105, 0., 1.), 1.7)); if (u >= 0.) off = -.46 - .07 * (1. - exp(-u * 40.)) - .40 * ease(0., .045, u2);
  float shape = ease(-.80, -.42, u), slam = ease(-.105, 0., u);
  if (u < .02) {
    // Where it will land: the ground glows, a mark closes in, and dust is pressed away.
    float on = ease(.05, .4, near) * (1. - ease(-.02, .02, u)), z = mix(2.5, .92, pow(near, 1.6)), e1 = r - z, e2 = r - z * .86, turn1 = a + t * .7; l += SKY * (exp(-e1 * e1 * 1500.) * 1.1 + exp(-e2 * e2 * 2600.) * step(.22, abs(fract(turn1 / 6.28318 * 6.) - .5)) * .9 + exp(-abs(e1) * 9.) * .16 + exp(-r * r * 1.5) * (.10 + .55 * near * near)) * on * (.55 + .45 * near);
    float tick = step(abs(fract(turn1 / 6.28318 * 3.) - .5), .012) * smoothstep(z * 1.32, z * 1.28, r) * smoothstep(z * 1.02, z * 1.05, r); l += SKY * tick * on * 1.4;
    float sh = exp(-dot(g, g) / mix(1.7, .16, slam)) * shape * .8; cover = max(cover, sh); l *= 1. - sh * .55; vec2 c0 = torn(g, .34 * ease(.45, 1., near)); l = l * (1. - c0.x * .8) + SKY * (c0.x * .9 + c0.y * .3) * near; cover = max(cover, c0.x * .8);
  }
  if (u >= 0.) {
    broken(l, cover, p, u, SKY, 1.25, 1.12);
    float grow = .56 * (1. - exp(-u * 24.)) + .50 * (1. - exp(-max(u2, 0.) * 20.)), fresh = exp(-u * 2.2) + .9 * exp(-max(u2, 0.) * 3.) * step(0., u2); vec2 c = torn(g, grow); float gap = c.x * stay, fade = exp(-r * .35); l *= 1. - gap * .92; cover = max(cover, gap * .96); l += mix(SKY, WHITE, clamp(fresh * .5, 0., .8)) * gap * (.35 + 1.7 * fresh) * fade + SKY * c.y * (.10 + .75 * fresh) * stay * fade;
    if (u2 > 0.) { float RR = 4.6 * (1. - exp(-u2 * 3.4)), w1 = fbm(dir(a) * 3.1 + seed), e = r - RR * (.96 + .07 * w1), f = exp(-u2 * 3.); l += (WHITE * exp(-e * e * 700. / (1. + u2 * 10.)) * 1.5 + SKY * exp(-abs(e) * 3.6) * step(e, 0.) * (.12 + .5 * w1)) * f; float wall = exp(-abs(e + .18) * 4.) * smoothstep(.3, .75, fbm(vec2(a * 5. + seed, r * 2.4 - u2 * 6.))) * f * .75; cover = max(cover, wall * .8); l = l * (1. - wall * .5) + vec3(.36, .30, .25) * wall; }
    slabs(l, cover, p, u, again, stay, -1.);
  }
  // The sword.
  if (u > -.80) {
    float q0 = max(u2, 0.), shake = u >= 0. ? .045 * sin(u * 74.) * exp(-u * 8.) + .055 * sin(q0 * 66.) * exp(-q0 * 5.5) : 0.; vec2 e = turn(shake) * normalize(B), n = vec2(-e.y, e.x); float X = dot(p, e), Y = dot(p, n), cs = cos(steep), sn = sin(steep), s = X * HIGH / max(.05, sn * HIGH + X * cs), big = HIGH / max(.12, HIGH - s * cs); vec2 q = vec2(s - off, Y / big) / Z; if (e.y > 0.) q.y = -q.y;
    float glow = u < 0. ? .45 + .8 * near * near : .25 + 1.5 * exp(-u * 4.) + 1.1 * exp(-q0 * 3.) * step(0., u2), gone = ease(1.35, 1.95, u), burn = fbm(q * vec2(3.2, 5.) + seed) * .75 + (q.x / LONG) * .25, left = gone > 0. ? smoothstep(gone * 1.2 - .1, gone * 1.2, burn + .001) : 1.;
    // Before it falls it is made of light, from the point upwards.
    float form = smoothstep(0., .25, shape * 1.3 - .05 - q.x / LONG * .55 - .2 * fbm(q * 6.)), rim = form * (1. - form) * 4.; float ground = u < 0. ? 1. : smoothstep(-.035, .03, s - .10 * (noise(vec2(q.y * 26., seed)) - .35)), ember = gone > 0. ? smoothstep(.1, 0., burn - gone * 1.2 + .06) * left : 0.;
    // It tears the air on its way down, and the light runs up along it when it strikes.
    float fast = u < 0. ? slam : max(exp(-u * 9.), .8 * exp(-q0 * 9.) * step(0., u2)), wide = Y / big, up = step(0., s); l += (WHITE * exp(-pow(wide / .07, 2.)) * .9 + SKY * exp(-pow(wide / .46, 2.)) * (.2 + 1.1 * pow(noise(vec2(wide * 34., s * .7 + t * 26.)), 2.))) * fast * up * smoothstep(7., 0., s);
    vec4 k = sword(q, glow + gone * 1.4); k.rgb += SKY * (ember * 2.4 + rim * 1.6) * k.a; if (u < 0.) k.rgb = mix(k.rgb, SKY * 1.7 * k.a, .55 * (1. - shape)); k *= left * ground * form; l = l * (1. - k.a) + k.rgb; cover = max(cover, k.a);
  }
  if (u >= 0.) {
    float mouth = exp(-dot(g, g) * 9.); l += SKY * mouth * (2.2 * exp(-u * 3.) + .22 * stay); slabs(l, cover, p, u, again, stay, 1.);
    float low = smoothstep(1.5, .2, r) * smoothstep(.36, .78, fbm(g * 2.3 + vec2(seed, u * 1.1))) * (exp(-u * 1.5) * .8); l = mix(l, vec3(.30, .255, .215), low); cover = max(cover, low);
    l += WHITE * exp(-u * 24.) * exp(-r * .42) * 2.6 + SKY * exp(-max(u2, 0.) * 15.) * step(0., u2) * exp(-r * r * .35) * 1.7;
  }
  // Lines of speed towards the place, for as long as the blow lasts.
  { float f = max(slam * step(u, 0.), max(exp(-u * 11.) * step(0., u), exp(-max(u2, 0.) * 11.) * step(0., u2) * .7)), k = length(p), b = atan(p.y, p.x); if (f > .02) l += mix(SKY, WHITE, .6) * pow(noise(dir(b) * 26. + floor(t * 24.) * 3.7), 7.) * smoothstep(1.3, 4.5, k) * f * 1.6; }
  l = 1. - exp(-l * 1.3); color = vec4(l, clamp(cover, 0., 1.));
}`;

/* Every ray of light is followed on its way past the hole, and picks up what it meets of the disc. ang: how big it is.
   pulse: how much it has just swallowed. boom: time since it collapsed. */
const HOLE = HEAD + `
vec4 disc(vec2 q, float r){
  float a = atan(q.y, q.x), in_ = smoothstep(2.55, 3.1, r), out_ = smoothstep(8.6, 4.2, r), w = 5.2 / pow(r, 1.5) * t * 2.1; mat2 m = turn(-w); vec2 v = m * q / r;
  float n = fbm(v * 3.1 + vec2(r * .9, seed)), f = pow(1. - abs(2. * noise(vec2(r * 5.2 + n * 2.2, dot(v, vec2(1.7, 1.1)) + seed)) - 1.), 2.2), d = in_ * out_ * (.22 + 1.1 * n * n + .55 * f);
  float hot = pow(clamp(3.1 / r, 0., 1.), 1.35); vec3 c = mix(vec3(.34, .08, .72), vec3(1., .36, .10), smoothstep(.36, .72, hot)); c = mix(c, vec3(1., .88, .68), smoothstep(.66, 1., hot)); return vec4(c * (.5 + 2.7 * hot * hot) * (1. + pulse * .9), d);
}
void main(){
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * S; p.y = -p.y; vec3 l = vec3(0.); float cover = 0., r0 = length(p), a0 = atan(p.y, p.x), size = ang * .30, off = hand(p);
  if (size > .002) {
    vec2 q = turn(-.30) * p / size; float b = length(q);
    // Out here only what it draws in: long threads that wind up around it.
    { float lr = log(b * .3 + .05), spin = t * .9; vec2 s = vec2(cos(a0 + lr * 1.9 + spin), sin(a0 + lr * 1.9 + spin)); float n1 = fbm(s * 2.4 + vec2(lr * 1.1 + t * 1.3, seed)), th = pow(1. - abs(2. * noise(s * 5.2 + vec2(n1 * 1.7, lr * .7 + t * 1.6)) - 1.), 7.); float z = smoothstep(3.2, .6, r0) * smoothstep(2.2, 6., b); l += (mix(vec3(.42, .20, 1.), vec3(1., .5, .22), smoothstep(1.6, .4, r0)) * th * (.3 + n1) * .85 + vec3(.24, .12, .6) * pow(n1, 2.) * .4) * z * min(1., ang) * (.65 + pulse); }
    float dark = exp(-pow(b / 5.4, 2.)) * .72 * min(1., ang); cover = max(cover, dark);
    if (b < 11.) {
      float tilt = .235, cs = cos(tilt), sn = sin(tilt); vec3 pos = vec3(q.x, -q.y * cs + 14. * sn, 14. * cs + q.y * sn), dir_ = vec3(0., -sn, -cs), col = vec3(0.); float left = 1.; vec3 hh = cross(pos, dir_); float h2 = dot(hh, hh);
      pos += dir_ * 6.;
      for (int i = 0; i < 52; i++) {
        float r = length(pos); if (r < 1.02) { left = 0.; break; } if (r > 12. && dot(pos, dir_) > 0.) break; float dt = clamp((r - .7) * .2, .06, 1.1); dir_ += -1.5 * h2 * pos / pow(r, 5.) * dt; vec3 was = pos; pos += dir_ * dt;
        if (was.y * pos.y < 0.) { float f = was.y / (was.y - pos.y); vec3 at = mix(was, pos, f); float rr = length(at.xz); if (rr > 2.4 && rr < 8.8) { vec4 d = disc(at.xz, rr); float beam = 1. + .62 * at.x / rr * inversesqrt(rr * .38); d.rgb *= beam * beam * beam; float k = clamp(d.a, 0., 1.) * .93; col += d.rgb * k * left; left *= 1. - k * .72; if (left < .02) break; } }
      }
      float held = 1. - left; l = l * mix(1., left, smoothstep(11., 6., b)) + col * 1.12; cover = max(cover, smoothstep(11., 8., b) * held * .97);
      float e = b - 2.6; l += (vec3(1., .90, .76) * exp(-e * e * 90.) * .55 + vec3(1., .55, .3) * exp(-abs(e) * 2.6) * .10) * (1. + pulse * 1.6);
    }
  }
  float u = boom;
  // It falls in on itself: one point, two beams, and a wave through space.
  if (u > -.16) { float f = u < 0. ? smoothstep(-.16, 0., u) : exp(-u * 6.); vec2 j = turn(-.30) * p; l += (vec3(1., .95, 1.) * exp(-abs(j.x) * (46. - 30. * f)) + vec3(.58, .36, 1.) * exp(-abs(j.x) * 8.) * .5) * exp(-abs(j.y) * .75) * f * 1.5; l += vec3(1., .96, 1.) * exp(-r0 * r0 * 40.) * f * 2.; }
  if (u >= 0.) {
    for (int i = 0; i < 3; i++) { float v = u - float(i) * .1; if (v > 0.) { float RR = 3.4 * (1. - exp(-v * 3.6)), e = r0 - RR * (.985 + .03 * fbm(dir(a0) * 2.6 + seed + float(i) * 5.)); l += (mix(vec3(.72, .56, 1.), vec3(1., .9, .8), float(i == 0)) * exp(-e * e * 1100. / (1. + v * 9.)) + vec3(.42, .2, 1.) * exp(-abs(e) * 7.) * step(e, 0.) * .35) * exp(-v * 3.4) * (i == 0 ? 1.2 : .6); } }
    vec4 b = blast(p, u + .05, vec3(1., .86, .74), vec3(.50, .22, 1.), vec3(.075, .055, .125)); l = l * (1. - b.a * .8) + b.rgb; cover = max(cover, b.a * .9); l += vec3(.86, .76, 1.) * exp(-u * 17.) * exp(-r0 * r0 * .7) * 2.4;
  }
  l = 1. - exp(-l * 1.25); l *= smoothstep(S, S * .8, r0); cover *= smoothstep(S, S * .8, r0); color = vec4(l, max(cover, 0.));
}`;

/* ---------- the sword ---------- */
async function sword(c) {
  const { x, y, T: s, k, lead } = c, u = unitOf(c), P = T.panOf(x), AGAIN = .19, t0 = performance.now(); let hit = 0;
  T.sfx('skyfall', { lead, pan: P }); dusk(c, lead / s + 2100, '#070302');
  // With room over it, it comes straight down. At the top of the screen there is none: there it comes from above the table, past us.
  const room = y > u * 2.75, side = x > c.W * .55 ? -1 : 1, w = room ? .17 : 2.62, lean = [side * Math.sin(w), -Math.cos(w)], steep = room ? 1.30 : .86;
  const now = () => { const n = performance.now(); return hit ? (n - hit) / 1000 / s : Math.min((n - t0 - lead) / 1000 / s, -.004); };
  const list = c.pieces(), art = full(c, 'sword', SWORD, u, lead / s + 2700, () => ({ A: [x, y], B: lean, v: [now(), Math.min(1, (performance.now() - t0) / lead), steep, AGAIN] })); art?.lift();
  // The cards are pressed against the table and shake, harder and harder.
  list.forEach((p, i) => anim(p.s, { transform: ['none', ...Array.from({ length: 11 }, (_, j) => { const q = ((j + 1) / 11) ** 2; return `translate(${R(-5, 5) * q}px,${R(-4, 4) * q}px) rotate(${R(-4, 4) * q}deg) scale(${1 - .07 * q})`; })], filter: ['brightness(1)', 'brightness(.62)'] }, lead * .98, { easing: 'linear' }));
  for (const [at, q] of [[.45, 2], [.68, 3], [.84, 5]]) setTimeout(() => { if (c.live() && !hit) T.quake(q, lead * .16); }, lead * at);
  await c.blow(); if (!c.live()) return;
  hit = performance.now(); c.gone = true; c.hit(); T.sfx('skyfall', { hit: true, again: AGAIN * 1000 * s, pan: P }); shatter(c, list); T.quake(30, 420); edge(c, '#ffe2a8', .6, 500);
  const small = c.W < 760; M.shards(x, y, small ? 30 : 46, '#8b7460', '#1b1512', { dx: u * .5, dy: u * .25, size: [6, 24], speed: [260, 1500] }); M.sparks(x, y, small ? 30 : 48, '#fff2d0', { speed: [300, 1800], c2: '#ff7a1e', life: [240, 720] }); M.dust(x, y, u * 2.4); drift(c, u, 0);
  // Once more, with all its weight.
  await wait(AGAIN * 1000 * s); if (!c.live()) return;
  T.quake(36, 760); edge(c, '#ff9a3a', .6, 900); M.shards(x, y, small ? 34 : 60, '#7a6552', '#15100e', { dx: u * .8, dy: u * .4, size: [9, 38], speed: [220, 1300] }); M.sparks(x, y, small ? 30 : 50, '#ffd48a', { speed: [260, 1500], c2: '#ff4a10', life: [320, 1000] }); M.dust(x, y, u * 3.6);
  M.spray(small ? 8 : 14, { k: 'smoke', x, y, dx: u * 1.3, size: [90, 210], speed: [40, 220], up: 60, s1: 1.7, life: [900, 1700], c: '#a08a74', c2: '#1a1310', a: .42, in: .08, out: .6 });
  await wait(1360 * s); T.sfx('skyfall', { fade: true, pan: P }); if (!c.live()) return; M.motes(x + lean[0] * u, y + lean[1] * u, 40, '#ffd48a', { dx: u * .5, dy: u * .8, life: [700, 1500], up: 60 });
  await wait(520 * s);
}

/* ---------- the black hole ---------- */
async function hole(c) {
  const { x, y, T: s, k, lead } = c, u = unitOf(c), P = T.panOf(x), n = c.own.length; let size = 0, want = 0, eat = 0, end = 0, was = performance.now();
  T.sfx('blackhole', { grow: lead, pan: P }); dusk(c, lead / s + 2100, '#04020a');
  const t0 = was, art = paint(c, 'hole', HOLE, u, lead / s + 3300, () => { const now = performance.now(), dt = Math.min(.1, (now - was) / 1000 / s); was = now; const q = Math.min(1, (now - t0) / lead); want = end ? 0 : q * q * (3 - 2 * q); size += (want - size) * (end ? 1 - Math.exp(-dt * 26) : 1 - Math.exp(-dt * 14)); eat *= Math.exp(-dt * 6); return { ang: size * (1 + eat * .16), pulse: Math.min(1.4, eat), boom: end ? (now - end) / 1000 / s : -9 }; });
  const list = c.pieces(); art?.lift(); edge(c, '#2a0f66', .5);
  // First it only bends them.
  const lean = p => { const a = Math.atan2(y - p.cy, x - p.cx) * 180 / Math.PI; return { a, d: Math.hypot(x - p.cx, y - p.cy) }; }, long = (p, q, turn, sx, sy) => { const { a, d } = lean(p), w = (a + turn) * Math.PI / 180, r = d * (1 - q) * (1 + .9 * Math.sin(Math.PI * q)); return `translate(${(x - p.cx - Math.cos(w) * r).toFixed(1)}px,${(y - p.cy - Math.sin(w) * r * (turn ? .7 : 1)).toFixed(1)}px) rotate(${(a + turn * 1.25).toFixed(1)}deg) scale(${sx},${sy}) rotate(${(-a).toFixed(1)}deg)`; };
  const bent = list.map(p => long(p, .12, 0, 1.07, .95)); list.forEach((p, i) => anim(p.s, { transform: ['none', bent[i]], filter: ['brightness(1)', 'brightness(.72) saturate(1.2)'] }, lead * .62, { delay: lead * .38, easing: 'ease-in' }));
  await c.blow(); if (!c.live()) return;
  c.hit(); T.quake(7, 900); const GAP = Math.min(105, 760 / Math.max(1, n)) * s, FALL = 620 * s, order = list.map((p, i) => ({ p, i, d: lean(p).d })).sort((a, b) => a.d - b.d);
  // Then they are drawn out long and thin on their way round it, and go over the edge one by one.
  order.forEach(({ p, i }, j) => {
    const spin = 200 + R(-20, 40), f = q => long(p, q, spin * q * q, 1 + 1.25 * q * (1 - q * .72), Math.max(.03, 1 - 1.02 * q)); anim(p.s, { transform: [bent[i], ...[.18, .36, .54, .72, .88].map(f), `translate(${x - p.cx}px,${y - p.cy}px) scale(.02)`], filter: ['brightness(.72) saturate(1.2)', 'brightness(1.3) sepia(.4) saturate(1.8)', 'brightness(2.6) sepia(.7) saturate(2.4) hue-rotate(-12deg)'], opacity: [1, 1, 1, 1, 1, .9, 0] }, FALL, { delay: j * GAP, easing: 'cubic-bezier(.45,.05,.85,.6)' });
    setTimeout(() => { if (!c.live()) return; eat += .75; T.quake(3 + j * .5, 140); M.sparks(x, y, 7, '#ffd9a8', { speed: [160, 760], c2: '#8a4aff', life: [220, 520] }); }, j * GAP + FALL * .9);
  });
  await wait(FALL + Math.max(0, n - 1) * GAP + 130 * s); if (!c.live()) return;
  // Nothing is left to hold it open.
  end = performance.now() + 190 * s; T.sfx('collapse', { pan: P }); await wait(190 * s); if (!c.live()) return;
  c.gone = true; T.quake(16, 620); edge(c, '#8a4aff', .6, 900); M.sparks(x, y, 60, '#efe2ff', { speed: [300, 1700], c2: '#8a4aff', life: [300, 1000] }); drift(c, u, n ? 34 : 0, '#e2ccff', '#6a2ae0'); T.sfx('out', { vol: .5 });
  await wait(900 * s);
}
return { sword, hole, warm(id) { kit.warm(id, { sword: SWORD, hole: HOLE }[id]); } };
};
