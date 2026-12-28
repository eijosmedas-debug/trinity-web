/* The cage and the red card for an 8 are drawn here, but are not for sale at the moment (wares.js).
   What single cards do when a player wears something from the store: an 8 shuts a cage over whoever is skipped or shows them the
   red card, a 7 sends the bill by cannon or with a swarm of bats, and Death Grip brings a player back in a violet storm. Painted
   over the table by the graphics card with the tools of zero.js (the kit). Several can be skipped shortly after each other, so
   there are two sets of tools, and every other one gets its own. effects.js gives these out, and tells what they get (c). */
window.TrinityTricks = (T, kits) => {
const { M, wait } = T, { FULL, edge, bolted, leap } = kits[0], TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), mix = (a, b, q) => a + (b - a) * q, cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); };
const later = (c, ms, f) => setTimeout(() => { if (c.live()) f(); }, ms * c.T), unit = c => (c.W < 760 ? 92 : 130);

/* ---------- the cage ---------- */
/* A real one: every ray is followed until it meets the iron. B: whoever is caught. v: how high it hangs, time since it landed, how it leans, how far it has burnt away */
const CAGE3 = FULL + `
float tor(vec3 p, float R0, float r){ return length(vec2(length(p.xz) - R0, p.y)) - r; }
float boxy(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cage(vec3 p){
  float r = length(p.xz), a = atan(p.z, p.x), n = 14., w = 6.28318 / n, da = (fract(a / w) - .5) * w, tang = r * sin(da), up = max(0., p.y - 1.12), wall = up > 0. ? (length(vec2(r, up * 1.42)) - 1.) * .8 : r - 1.; float bars = length(vec2(wall, tang)) - .042; bars = max(bars, max(-p.y, r < .16 ? .2 - r : -1.));
  float d = min(bars, min(tor(p - vec3(0., .05, 0.), 1.02, .085), min(tor(p - vec3(0., .60, 0.), 1.01, .05), tor(p - vec3(0., 1.12, 0.), 1.01, .065)))); vec3 t0 = p - vec3(0., 1.80, 0.); d = min(d, length(t0 * vec3(1., 1.6, 1.)) - .19); d = min(d, length(vec2(length(t0.xy - vec2(0., .22)) - .13, t0.z)) - .036);
  vec3 k = p - vec3(0., .58, 1.08); d = min(d, boxy(k, vec3(.17, .19, .07), .03)); d = min(d, max(length(vec2(length(k.xy - vec2(0., .19)) - .11, k.z)) - .028, .19 - k.y)); return d;
}
void main(){
  vec2 P = spot(), p = (P - B) / U; float u = v.y; vec3 l = vec3(0.); float cover = 0.; if (abs(p.x) > 3.6 || p.y > 3.2 || p.y < -3.6 - v.x) { color = vec4(0.); return; } const vec3 GOLD = vec3(1., .70, .32); vec2 g = vec2(p.x, (p.y - .62) / .5);
  { float z = 1. + v.x * .3, sh = exp(-dot(g, g) / (z * z * 1.5)) * .62 / (1. + v.x * .5) * (1. - v.w); cover = sh; }
  if (u > 0.) { vec2 q = vec2(p.x, (p.y - .62) * 1.15); broken(l, cover, q * 1.05, u * 1.35 + .02, GOLD, .55, .72); vec2 e = g; float r = length(e) - 1.02; l += GOLD * exp(-r * r * 60.) * exp(-u * 3.4) * .8; }
  if (abs(p.x) < 1.5 && v.w < 1.) {
    float A0 = .50, ca = cos(A0), sa = sin(A0); vec3 rd = vec3(0., -sa, -ca), up = vec3(0., ca, -sa), ro = vec3(p.x, 0., 0.) + up * (-(p.y - .62)) - rd * 4.; ro.y -= v.x; float s1 = sin(v.z), c1 = cos(v.z); mat3 m = mat3(c1, s1, 0., -s1, c1, 0., 0., 0., 1.); ro = m * ro; vec3 dd = m * rd; float yaw = .22 + v.x * .5, cy = cos(yaw), sy = sin(yaw); mat3 y = mat3(cy, 0., sy, 0., 1., 0., -sy, 0., cy); ro = y * ro; dd = y * dd;
    float far = 1.6, d = 1.; bool hit = false; for (int i = 0; i < 64; i++) { d = cage(ro + dd * far); if (d < .0035) { hit = true; break; } far += d * .82; if (far > 7.) break; }
    if (hit) { vec3 at = ro + dd * far; vec2 e = vec2(.003, 0.); vec3 N = normalize(vec3(cage(at + e.xyy) - cage(at - e.xyy), cage(at + e.yxy) - cage(at - e.yxy), cage(at + e.yyx) - cage(at - e.yyx))), sun = normalize(y * m * vec3(-.5, .75, .55)), H = normalize(sun - dd); float back = smoothstep(.25, -.5, at.z), gr = fbm(vec2(atan(at.z, at.x) * 7., at.y * 5.) + seed), dif = max(0., dot(N, sun)), sp = pow(max(0., dot(N, H)), 40.), rim = pow(1. - max(0., dot(N, -dd)), 3.);
      bool lock = at.z > 1.0 && abs(at.x) < .2 && at.y > .35 && at.y < .9; vec3 base = lock ? vec3(.62, .40, .14) : mix(vec3(.12, .095, .085), vec3(.34, .25, .17), gr); vec3 c = base * (.28 + 1.35 * dif) * (.75 + .5 * gr) + (lock ? vec3(1., .85, .5) : vec3(1., .84, .62)) * sp * .9 + vec3(.9, .55, .25) * rim * .30; if (lock) { vec2 k = at.xy - vec2(0., .56); float hole = min(length(k) - .042, max(abs(k.x) - .018, abs(k.y + .05) - .06)); c *= smoothstep(-.005, .01, hole); }
      c *= mix(1., .42, back); c += GOLD * exp(-u * 7.) * step(0., u) * exp(-at.y * 2.) * .7; float bn = fbm(vec2(at.x * 3. + at.z * 2., at.y * 3.) + seed), left = v.w > 0. ? smoothstep(v.w * 1.2 - .06, v.w * 1.2, bn + .1) : 1.; c += GOLD * smoothstep(.12, 0., bn + .1 - v.w * 1.2) * step(.001, v.w) * 2.6; l = l * (1. - left) + c * 1.5 * left; cover = max(cover * (1. - left), left); }
  }
  if (v.x > .02) { float a = pow(noise(vec2(p.x * 9., p.y * .6 + t * 12.)), 4.) * smoothstep(1.2, .7, abs(p.x)) * smoothstep(.2, -1.6, p.y); l += vec3(1., .88, .7) * a * .5; }
  if (u > 0. && u < 1.1) { vec4 b = blast(vec2(p.x * .85, (p.y - .72) * 1.9), u * 1.1 + .05, vec3(1., .88, .7), vec3(.26, .20, .14), vec3(.21, .18, .15)); float low = smoothstep(-.3, .55, p.y) * .75; l = l * (1. - b.a * .7 * low) + b.rgb * low; cover = max(cover, b.a * .8 * low); }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;

/* ---------- the red card ---------- */
/* v: the turn about its own axis, how large it is, time since it stopped, how far it has gone. one[0]: its place x, y, its lean */
const CARD3 = FULL + `
uniform vec4 one[1];
float round4(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 P = spot(), p = (P - one[0].xy) / U; vec3 l = vec3(0.); float cover = 0., u = v.z, on = 1. - v.w; const vec3 RED = vec3(1., .07, .13); vec2 b0 = (P - B) / U; float far = length(b0); if (far > 4.6 && length(p) > 2.) { color = vec4(0.); return; }
  if (u > 0.) { float a = atan(b0.y, b0.x), ray = pow(noise(dir(a) * 7. + seed + u * .4) * noise(dir(a) * 19. - seed), 1.7) * 7.; l += (RED * ray * smoothstep(3.6 * (1. - exp(-u * 7.)), .1, far) * .75 + mix(RED, vec3(1.), .5) * exp(-u * 11.) * exp(-far * far * .7) * 1.7 + RED * exp(-far * far * .8) * .22) * exp(-u * 1.5) * on; for (int i = 0; i < 2; i++) { float q = u - float(i) * .15; if (q > 0.) { float e = far - 3.4 * (1. - exp(-q * 4.2)); l += (vec3(1., .8, .78) * exp(-e * e * 500.) + RED * exp(-abs(e) * 5.) * step(e, 0.) * .35) * exp(-q * 4.) * (i == 0 ? 1. : .5); } } cover = .34 * exp(-far * far * .22) * on * exp(-u * .6); }
  { vec2 s = p - vec2(.14, .22); float sh = exp(-pow(max(0., round4(turn(-one[0].z) * s, vec2(.62 * abs(cos(v.x)) + .02, .9) * v.y, .1)) * 5., 2.)) * .55 * on; cover = max(cover, sh); l *= 1. - sh; }
  // A slab with round corners, met by a ray that comes straight from above, with some perspective.
  vec2 q = turn(-one[0].z) * p / v.y; float c = cos(v.x), s = sin(v.x); vec3 ro = vec3(0., 0., 5.), rd = normalize(vec3(q, -5.)); mat3 m = mat3(c, 0., s, 0., 1., 0., -s, 0., c); ro = m * ro; rd = m * rd; float best = 9., th = .035; vec3 col = vec3(0.); float al = 0.;
  float side = rd.z < 0. ? 1. : -1., k = (th * side - ro.z) / rd.z; vec2 h = (ro + rd * k).xy; float px = 2. / U * scr.x / res.x / max(.12, abs(c)), D = round4(h, vec2(.62, .9), .09), D2 = round4((ro + rd * ((-th * side - ro.z) / rd.z)).xy, vec2(.62, .9), .09); float edge_ = smoothstep(px, -px, min(D2, round4((ro + rd * (-ro.z / rd.z)).xy, vec2(.62, .9), .09))), face = smoothstep(px, -px, D);
  { h.x *= side; float ring = abs(length(h) - .36) - .055, bar = max(abs(dot(h, normalize(vec2(1., 1.)))) - .05, length(h) - .34), sign_ = min(ring, bar), frame = abs(round4(h, vec2(.62, .9), .09) + .085) - .012, e = .006; vec3 N = vec3(0., 0., 1.); float em = smoothstep(.02, -.02, sign_); vec2 gr = vec2(min(abs(length(h + vec2(e, 0.)) - .36) - .055, max(abs(dot(h + vec2(e, 0.), vec2(.7071))) - .05, length(h + vec2(e, 0.)) - .34)) - sign_, min(abs(length(h + vec2(0., e)) - .36) - .055, max(abs(dot(h + vec2(0., e), vec2(.7071))) - .05, length(h + vec2(0., e)) - .34)) - sign_) / e; N.xy += gr * exp(-pow(sign_ / .022, 2.)) * .8 * vec2(side, 1.); N = normalize(N); vec3 W = vec3(N.x * c * side - N.z * s * -side, N.y, N.z * c * side + N.x * s); W = normalize(vec3(N.x * c - side * s * -1. * N.z, N.y, abs(c) * N.z));
    vec3 Lg = normalize(vec3(-.45, -.6, .7)); float df = max(0., dot(W, Lg)), sp = pow(max(0., dot(W, normalize(Lg + vec3(0., 0., 1.)))), 28.); vec3 cc = mix(vec3(.42, .0, .03), vec3(.98, .06, .11), .35 + .5 * h.y * -.6 + .35 * df) * (.86 + .14 * noise(h * 90.)); cc = mix(cc, vec3(1., .93, .88) * (.55 + .5 * df), em); cc = mix(cc, vec3(1., .74, .66), smoothstep(.01, -.004, frame) * .75); cc += vec3(1., .8, .75) * sp * .6; float sheen = exp(-pow((h.x + h.y * .45 - 2.6 * (u - .18) * 2. + 1.1) * 5., 2.)) * step(0., u); cc += vec3(1., .86, .8) * sheen * .75 * (.4 + em * .6); cc += RED * exp(-max(u, 0.) * 6.) * step(0., u) * .6; col = mix(vec3(.30, .01, .03) + vec3(1., .4, .35) * .25, cc, face); al = max(face, edge_); }
  float bn = fbm(h * 3. + seed), left = v.w > 0. ? smoothstep(v.w * 1.2 - .06, v.w * 1.2, bn + .1) : 1.; col += vec3(1., .4, .2) * smoothstep(.12, 0., bn + .1 - v.w * 1.2) * step(.001, v.w) * 2.; al *= left; l = mix(l, col * 1.35, al); cover = max(cover, al);
  l = 1. - exp(-l * 1.35); color = vec4(l, cover);
}`;

/* ---------- the cannon ---------- */
/* one[0]: the ball x, y, its radius in px, how high it flies in px. v: time since the shot, time since it struck */
const GUN = FULL + `
uniform vec4 one[1], two[1];
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float cover = 0., w = v.x, u = v.y; const vec3 FIRE = vec3(1., .38, .08), HOT = vec3(1., .84, .5); vec2 dr = normalize(B - A);
  // Fire and smoke out of the muzzle.
  if (w < 1.5) { vec2 p = (P - A) / U; float x = dot(p, dr), y = dot(p, vec2(-dr.y, dr.x)), f = exp(-w * 9.); float tong = fbm(vec2(x * 1.6 - w * 14., y * 3.) + seed), cone = smoothstep(.25 + x * .42, 0., abs(y) + (tong - .5) * .5) * smoothstep(2.6 * (1. - exp(-w * 16.)), .0, x) * step(-.1, x); l += (FIRE * cone * 2.2 + HOT * cone * cone * 2.) * f + HOT * exp(-dot(p, p) * 3.) * f * 2.4; vec4 b = blast(p * 1.25 - dr * .55 * (1. - exp(-w * 4.)), w * 1.0 + .08, HOT, FIRE * .8, vec3(.25, .22, .21)); l = l * (1. - b.a * .8) + b.rgb * .9; cover = max(cover, b.a * .85); }
  if (u < 0.) {
    vec2 c = one[0].xy; float R0 = one[0].z, hi = one[0].w; vec2 ground = c + vec2(0., hi), s = (P - ground - vec2(hi * .12, 0.)) / R0; float sh = exp(-dot(s * vec2(1., 1.7), s * vec2(1., 1.7)) * .8 / (1. + hi / U * .3)) * .6; cover = max(cover, sh); l *= 1. - sh * .7;
    // The trail: smoke along the way it came, and sparks from the fuse.
    vec2 back = two[0].xy, d = P - c; float x = dot(d, back) / R0, y = dot(d, vec2(-back.y, back.x)) / R0; float wid = .75 + x * .09, n = fbm(vec2(x * .5 - t * 7., y * .8) + seed), tr = smoothstep(wid, wid * .2, abs(y) + (n - .5) * 1.1) * smoothstep(11., 0., x) * step(0., x); vec3 sm = mix(FIRE * 1.6 + HOT * .4, vec3(.24, .20, .20), smoothstep(.3, 3.2, x + n * 1.5)); l = mix(l, sm, tr * .75); cover = max(cover, tr * .62); l += FIRE * exp(-abs(y) * 1.4) * smoothstep(6., 0., x) * smoothstep(-2.2, 1., x) * .35;
    float r = length(d) / R0, px = 1.6 / R0 * scr.x / res.x; if (r < 1. + px) { vec3 N = vec3(d / R0, sqrt(max(0., 1. - r * r))), Lg = normalize(vec3(-.45, -.65, .6)); float spin = t * 11.; vec3 m = vec3(N.x, N.y * cos(spin) - N.z * sin(spin), N.y * sin(spin) + N.z * cos(spin)); float gr = fbm(m.xy * 4. + m.z * 3. + seed), pit = smoothstep(.62, .74, noise(m.xy * 7. + m.z * 5.)), df = max(0., dot(N, Lg)), sp = pow(max(0., dot(N, normalize(Lg + vec3(0., 0., 1.)))), 38.); float seam = smoothstep(.05, .02, abs(m.y)); vec3 c1 = mix(vec3(.045, .045, .055), vec3(.30, .30, .34), df * (.6 + .6 * gr)) * (1. - pit * .35) * (1. - seam * .4) + vec3(1., .95, .88) * sp * .8 + FIRE * pow(1. - N.z, 2.4) * (.5 + .8 * max(0., dot(N.xy, back))) * 1.1; float in_ = smoothstep(1. + px, 1. - px, r); l = mix(l, c1 * 1.4, in_); cover = max(cover, in_); }
  } else {
    vec2 p = (P - B) / U * 1.12; if (length(p) < 4.2) { broken(l, cover, p, u, FIRE, 1.15, .95); vec4 b = blast(vec2(p.x, p.y * 1.1 + u * .15), u + .05, HOT, FIRE, vec3(.13, .115, .115)); l = l * (1. - b.a * .92) + b.rgb * 1.1; cover = max(cover, b.a * .95); float r = length(p), k = atan(p.y, p.x), ray = pow(noise(dir(k) * 8. + seed) * noise(dir(k) * 21. - seed), 2.) * 8.; l += mix(FIRE, HOT, exp(-r)) * ray * smoothstep(3. * (1. - exp(-u * 7.)), 0., r) * exp(-u * 5.) + HOT * exp(-u * 16.) * exp(-r * r * .6) * 2.2; float out_ = smoothstep(4.2, 3.4, r); l *= out_; cover *= out_; }
  }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;

/* ---------- the bats ---------- */
/* one: x, y, half the span in px, how they lean. two: where the wings are (-1 to 1), how much of it is there. v: how far the smoke has come (0 to 1), how much of it, time since they arrived */
const FLOCK = 26, WINGS = FULL + `
uniform vec4 one[${FLOCK}], two[${FLOCK}];
void main(){
  vec2 P = spot(); vec3 l = vec3(0.); float cover = 0.; const vec3 VIO = vec3(.62, .30, 1.), DEEP = vec3(.10, .035, .17);
  // The smoke they fly in.
  { vec2 d = B - A; float L = length(d); d /= L; vec2 q = P - A; float x = dot(q, d) / L, y = dot(q, vec2(-d.y, d.x)) / U, head = v.x * 1.15; float w = .5 + .75 * sin(clamp(x, 0., 1.) * 3.14159), n = fbm(vec2(x * L / U * .7 - t * 2.4, y * 1.1) + seed), n2 = fbm(vec2(x * L / U * 1.6 - t * 3.4, y * 2.3 + n * 2.) + seed); float s = smoothstep(w, w * .1, abs(y + (n - .5) * 1.5)) * smoothstep(head, head - .3, x) * smoothstep(-.1, .1, x) * smoothstep(head - 1.05, head - .35, x) * v.y; l += (DEEP * 1.1 * n2 + VIO * pow(n2, 3.) * 1.15) * s; cover = max(cover, s * n2 * 1.2); }
  if (v.z > 0.) { vec2 p = (P - B) / U; float r = length(p); if (r < 4.) { vec4 b = blast(p * 1.2, v.z * .8 + .1, vec3(.92, .74, 1.), VIO * .9, vec3(.115, .05, .17)); l = l * (1. - b.a * .8) + b.rgb * .95; cover = max(cover, b.a * .85); float e = r - 3. * (1. - exp(-v.z * 4.6)); l += (vec3(.9, .8, 1.) * exp(-e * e * 420.) + VIO * exp(-abs(e) * 5.) * step(e, 0.) * .3) * exp(-v.z * 4.4) * smoothstep(4., 3.2, r); } }
  for (int i = 0; i < ${FLOCK}; i++) {
    vec4 o = one[i], w = two[i]; if (w.y <= 0.) continue; vec2 p = turn(-o.w) * (P - o.xy) / o.z; if (abs(p.x) > 1.25 || abs(p.y) > .95) continue; float X = abs(p.x), flap = w.x, fold = .80 + .20 * cos(flap * 1.4), px = 1.8 / o.z * scr.x / res.x; X /= fold; float lift = flap * (.42 * X * X + .10 * sin(X * 3.14)); float y = p.y + lift;
    // The wing: an arched front edge with a claw, and a back edge in scallops between the fingers.
    float top = -.20 * sin(clamp(X * 1.12, 0., 1.) * 3.14159 * .82) - .05 + .16 * smoothstep(.62, 1., X), sc = abs(fract(X * 3. + .02) - .5) * 2., bot = mix(.34, -.02, pow(clamp(X, 0., 1.), 1.5)) - .13 * (1. - sc * sc) * smoothstep(.0, .2, X); float wing = max(max(top - y, y - bot), X - 1.); wing = min(wing, length(vec2(X - .40, y + .25)) - .035);
    float body = length(vec2(p.x * 1.65, (p.y - .03) * .82)) - .145, headd = length(p - vec2(0., -.17)) - .088, ear = max(abs(abs(p.x) - .052) - .034 * smoothstep(-.35, -.19, p.y), max(-.35 - p.y, p.y + .19)); body = min(body, min(headd, ear)); float aw = smoothstep(px, -px, wing), ab = smoothstep(px, -px, body), al = max(aw, ab) * w.y; if (al <= 0.) { continue; }
    float rib = smoothstep(.035, .0, abs(fract(X * 3. + .02 + y * .35) - .5)) , lit = .5 - .5 * flap; vec3 c = mix(DEEP * .42, vec3(.21, .085, .34), smoothstep(.30, -.25, y) * (.35 + .65 * lit)) * (.7 + .6 * noise(p * 14. + float(i))); c = mix(c, c * 2.2 + VIO * .07, rib * .7); c += vec3(.85, .62, 1.) * smoothstep(.045, .0, abs(y - top)) * .65; c += VIO * smoothstep(.05, .0, abs(wing)) * .30; vec3 bc = mix(vec3(.05, .02, .08), vec3(.30, .16, .40), smoothstep(.12, -.10, body * 3. + p.x * 1.5 + p.y)); c = mix(c, bc, ab); vec2 ey = vec2(abs(p.x) - .036, p.y + .18); c += vec3(1., .16, .22) * exp(-dot(ey, ey) * 5200.) * 3.4; l = l * (1. - al) + c * 1.35 * al; cover = max(cover * (1. - al), al); cover = max(cover, al);
  }
  l = 1. - exp(-l * 1.35); color = vec4(l, cover);
}`;

/* ---------- the storm ---------- */
/* B: whoever comes back. v: how far it is charged (0 to 1), time since the blast, how much of it is there, time since the last strike */
const STORM = FULL + `
void main(){
  vec2 P = spot(), p = (P - B) / U; float r = length(p), a = atan(p.y, p.x), q = v.x, u = v.y, on = v.z; vec3 l = vec3(0.); float cover = 0.; const vec3 VIO = vec3(.66, .30, 1.), DEEP = vec3(.10, .03, .20), PALE = vec3(.90, .78, 1.); float zap = exp(-max(v.w, 0.) * 9.);
  // Clouds that turn around them, darker and faster, and light up from inside with every strike.
  { float R1 = length(vec2(p.x, p.y / .72)), lr = log(R1 + .35), arm = a + lr * 1.5 + t * (.55 + q * 1.1); vec2 s = vec2(cos(arm), sin(arm)) * (1.1 + lr * .9); float n = fbm(s * 1.9 + seed), n2 = fbm(s * 4.1 + n * 1.7 - t * .25), eye = smoothstep(.55, 1.55, R1), out_ = smoothstep(4.0, 1.4, R1); float c = eye * out_ * smoothstep(.22, .72, n * .62 + n2 * .5) * on * (u < 0. ? 1. : exp(-u * 2.6)); if (u > 0.) c *= smoothstep(.0, .5, abs(R1 - 7. * u) ); vec3 cl = mix(DEEP * .30, vec3(.15, .075, .25), smoothstep(.40, .95, n2)) + VIO * pow(clamp(n2 * .82, 0., 1.), 7.) * (.35 + .3 * q) + PALE * zap * pow(clamp(n * .8, 0., 1.), 3.) * .75 * exp(-R1 * .45); l += cl * c; cover = max(cover, c * .88); cover = max(cover, on * .42 * smoothstep(9., 1., R1) * (u < 0. ? 1. : exp(-u * 2.))); }
  if (u < 0.) {      // it all gathers in them
    float R0 = .12 + .42 * q * q, lr = log(r + .06); vec2 s = dir(a + lr * 1.9 + t * 4.); float th = pow(1. - abs(2. * noise(s * 5.5 + vec2(lr * 1.6 + t * 6., seed)) - 1.), 8.) * smoothstep(2.6, .4, r) * smoothstep(.1, .5, r); l += (mix(VIO, PALE, smoothstep(1.6, .2, r)) * th * 1.4 + PALE * exp(-pow(r / R0, 2.) * 2.6) * 1.5 + VIO * exp(-r / R0 * 1.0) * .75) * q * on; float e = r - R0 * (1.5 + .2 * sin(t * 47.)); l += PALE * exp(-e * e * 900.) * q * .6;
    float wv = r - mix(3.4, .3, fract(t * 1.6)); l += VIO * exp(-wv * wv * 60.) * smoothstep(3.4, 1., r) * q * .4;
  } else {
    broken(l, cover, p * .95, u, VIO, 1.1, 1.05); vec4 b = blast(vec2(p.x, p.y * 1.05 + u * .2) * .82, u * .85 + .05, vec3(.96, .88, 1.), VIO, vec3(.10, .055, .15)); l = l * (1. - b.a * .9) + b.rgb * 1.05; cover = max(cover, b.a * .9); float ray = pow(noise(dir(a) * 7. + seed) * noise(dir(a) * 19. - seed + u * .3), 1.8) * 8.; l += mix(VIO, PALE, exp(-r * .7)) * ray * smoothstep(6. * (1. - exp(-u * 6.)), 0., r) * exp(-u * 3.) * 1.1 + PALE * exp(-u * 13.) * exp(-r * r * .25) * 2.6;
    // What is left runs over the ground as thin lightning.
    float w = fbm(vec2(a * 2.2 + seed, t * 2.)), web = pow(1. - abs(2. * noise(vec2(a * 5. + w * 3., r * 2.4 - t * 3.)) - 1.), 16.) * smoothstep(3.6, .6, r) * exp(-u * 2.); l += PALE * web * 1.3;
  }
  l = 1. - exp(-l * 1.3); color = vec4(l, cover);
}`;
/* ---------- the grand curtain ---------- */
/* Velvet: the light lies along the edge of every fold and not on top of it. v: how far it is closed (0 to 1), how fast it moves, how far the top piece hangs down, how bright the lamp on it is */
const VELVET = FULL + `
float fold(float s, float y, float F){ return s * F * 6.28318 + .55 * sin(y * 1.1 + s * 9. + seed) + 1.3 * (fbm(vec2(s * F * .55 + seed, y * .32)) - .45) + .35 * sin(y * 2.7 - s * 14.); }
vec3 cloth(vec2 n2, float ao, float light, vec2 grain){
  vec3 n = normalize(vec3(n2, 1.)), Lg = normalize(vec3(-.35, -.55, .75)); float df = max(0., dot(n, Lg)), rim = pow(1. - n.z, 1.7), nap = .82 + .36 * noise(grain); vec3 c = vec3(.30, .006, .020) * (.22 + 1.25 * df) * light + vec3(.95, .10, .13) * rim * (.25 + .85 * max(0., dot(n, normalize(vec3(-.8, -.2, .3))))) * light * .9 + vec3(.9, .28, .10) * max(0., dot(n, normalize(vec3(.2, .9, .35)))) * .10; return c * mix(.16, 1., ao) * nap;
}
vec3 gold(vec2 n2, float ao, float light, float k){ vec3 n = normalize(vec3(n2, 1.)), Lg = normalize(vec3(-.35, -.55, .75)); float df = max(0., dot(n, Lg)), sp = pow(max(0., dot(n, normalize(Lg + vec3(0., 0., 1.)))), 14.); return (vec3(.52, .30, .08) * (.25 + 1.1 * df) + vec3(1., .82, .46) * sp * .85) * mix(.22, 1., ao) * (.45 + .8 * k) * light; }
void main(){
  vec2 P = spot(); float W = scr.x, H = scr.y, right = step(W * .5, P.x), X = right > .5 ? W - P.x : P.x, Y = P.y / U, F = floor(W * .5 / (U * .50)) + 3.; vec3 l = vec3(0.); float cover = 0., yy = P.y / H;
  float bunch = 1. - v.x, w = W * (mix(-.02, .507, v.x) - v.y * .055 * yy * yy + .012 * bunch * v.x * sin(yy * 9. + t * 5.)) + (right > .5 ? -.0 : 10.) ; vec2 lamp = (P - vec2(W * .5, H * .46)) / (min(W, H) * .62); float light = .50 + v.w * 1.05 * exp(-dot(lamp, lamp) * 1.5);
  if (w > 2.) {
    float s = X / w, hem = H - U * .10 - U * .05 * cos(fold(s, Y, F));
    if (s < 1. && P.y < hem) {
      float a = fold(s + yy * v.y * .02, Y, F), e = .004, amp = 1.15 + 1.9 * bunch * bunch, dA = (fold(s + e, Y, F) - a) / (e * F * 6.28318), dY = fold(s, Y + .02, F) - a, sl = sin(a) * amp + .28 * sin(a * 2. + 1.) , dir_ = right > .5 ? -1. : 1.; vec2 n2 = vec2(sl * dA * dir_, sin(a) * dY * 4.); float ao = smoothstep(-1.15, .55, cos(a)) ; vec2 gr = vec2(s * F * 26., P.y * .16); float up = (H - P.y) / U - .10; vec3 c = cloth(n2, ao, light, gr);
      if (up < .62) { float k = up < .30 ? (.35 + .85 * pow(abs(sin(s * F * 34.)), .7)) * (.55 + .45 * smoothstep(0., .2, up)) : up < .335 || up > .585 ? .15 : .62 + .38 * step(.5, fract(s * F * 2.5 + (up > .46 ? 1. : -1.) * (up - .46) * 5.)); c = gold(n2 * .7, ao, light, k); if (abs(up - .69) < .03) c *= .5; }
      else if (abs(up - .74) < .022) c = gold(n2 * .7, ao, light, .8);
      float ed = (w - X) / U; if (ed < .15) { float k = .5 + .5 * sin(P.y / U * 38. + ed * 34.); c = gold(vec2((.075 - ed) * 13. * dir_, cos(P.y / U * 38. + ed * 34.) * .6), .9, light, k); } else if (ed < .32) c *= smoothstep(.10, .32, ed);
      c *= 1. - .45 * smoothstep(.55, 1., yy) * (1. - v.w * .4); c += vec3(.9, .40, .12) * pow(yy, 7.) * .10 * ao; l = c * 2.3; cover = 1.;
    } else { float sd = max(X - w, 0.) / U; cover = .62 * exp(-sd * sd * 5.) * smoothstep(0., .12, v.x); if (s < 1.) cover = .5; }
  }
  // The piece across the top hangs in bows between tassels.
  if (v.z > 0.) {
    float n = max(3., floor(W / (U * 2.6))), x = P.x / W * n, i = floor(x), f = fract(x), y = P.y / U + (1. - v.z) * 1.8, sag = 4. * f * (1. - f), low = .62 + .62 * sag, k = y / low;
    if (k < 1.) { float a = k * 21. + sag * 2.2 + 1.2 * (noise(vec2(x * 3., k * 4.)) - .5), sw = (f - .5) * 2.; vec2 n2 = vec2(sw * .9 * k, sin(a) * 1.35); vec3 c = cloth(n2, smoothstep(-1.2, .5, cos(a)), light * 1.12, vec2(x * 90., y * 34.)); float up = low - y; if (up < .15) c = gold(n2 * .5, .9, light * 1.1, .3 + .9 * pow(abs(sin(x * 95. / n * 3.)), .7)); else if (up < .19) c = gold(vec2(0., (.17 - up) * 40.), 1., light * 1.1, .7); l = c * 2.3; cover = 1.; }
    else { float sh = (y - low); if (sh < .5 && cover > 0.) l *= mix(.35, 1., smoothstep(0., .5, sh)); }
    { float dx = (fract(x + .5) - .5) * W / n / U, ty = y - .40; if (ty > -.1 && ty < .80) { float r = ty < .14 ? .11 * sqrt(max(0., 1. - pow((ty - .04) / .11, 2.))) : ty < .20 ? .05 : .055 + .085 * smoothstep(.2, .7, ty); if (abs(dx) < r) { float st = ty > .2 ? .4 + .8 * pow(abs(sin(dx * 90.)), .7) : .8; l = gold(vec2(dx / r * 1.3, ty < .14 ? (ty - .04) * 9. : 0.), .95, light * 1.25, st) * 2.3; cover = 1.; } } }
  }
  { vec2 q = P / U * 1.3 + vec2(t * .10, -t * .16), c = floor(q), f = fract(q) - .5; float h = hash(c); f -= (vec2(h, fract(h * 13.)) - .5) * .7; l += vec3(1., .74, .42) * exp(-dot(f, f) * 900.) * step(.62, h) * (.5 + .5 * sin(t * 2. + h * 30.)) * v.w * exp(-dot(lamp, lamp) * 1.6) * .8 * cover; }
  l = 1. - exp(-l * 1.35); color = vec4(l * cover, cover);
}`;
/* Closes over the game, and opens on the next. */
async function drapes(c) {
  const { T: s, W, H } = c, CLOSE = 1150, OPEN = 1350, U = W < 760 ? 78 : 112, state = { from: 0, to: 1, ms: CLOSE, t0: performance.now(), lamp: 0 }; let was = 0, then = performance.now();
  const box = kits[0].full({ W, H, T: s, live: c.live, lay: e => c.box.append(e) }, 'drapes', VELVET, U, 14000, () => {
    const now = performance.now(), q = cl((now - state.t0) / state.ms / s), e = state.to ? q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2 : q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2, x = mix(state.from, state.to, e), speed = (x - was) / Math.max(8, now - then) * 1000; state.sway = mix(state.sway || 0, speed, .12); was = x; then = now; state.lamp = mix(state.lamp, state.to && x > .9 ? 1 : .12, .06);
    return { A: [W / 2, H / 2], B: [W / 2, H / 2], v: [x, state.sway, soft(x * 1.6), state.lamp] };
  }, 'under');
  if (!box) { c.lay(); return; }
  const seal = document.createElement('canvas'), y = seal.getContext('2d'), m = T.mark?.(); seal.className = 'drape-seal'; seal.width = seal.height = 440;
  if (m) { y.translate(220, 220); y.scale(214 / 47, 214 / 47); const g = y.createLinearGradient(-20, -47, 20, 47); g.addColorStop(0, '#fff3cc'); g.addColorStop(.45, '#eebb5c'); g.addColorStop(.55, '#a56a24'); g.addColorStop(1, '#ffdf96'); y.strokeStyle = y.fillStyle = g; for (const [q, w] of m.RINGS) { y.lineWidth = w; y.beginPath(); y.arc(0, 0, q, 0, 7); y.stroke(); } y.lineWidth = 3; y.stroke(new Path2D(m.TRI)); for (const [a, b] of m.ORBS) { y.beginPath(); y.arc(a, b, 11.4, 0, 7); y.fill(); } }
  T.sfx('drapes', { ms: CLOSE * s }); await wait(CLOSE * s); if (!c.live()) return box.remove();
  c.box.append(seal); seal.animate({ opacity: [0, 1], scale: [.7, 1.05, 1], filter: ['brightness(3)', 'brightness(1.2)', 'brightness(1)'] }, { duration: 460 * s, fill: 'both', easing: 'ease-out' }); c.lay(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); await wait(780 * s); if (!c.live()) return box.remove();
  seal.animate({ opacity: [1, 0], scale: [1, 1.25] }, { duration: 300 * s, fill: 'both' }); T.sfx('drapes', { ms: OPEN * s, open: true }); Object.assign(state, { from: 1, to: 0, ms: OPEN, t0: performance.now() }); await wait((OPEN + 60) * s); box.remove(); seal.remove();
}
const SRC = { drapes: VELVET, cage: CAGE3, redcard: CARD3, cannon: GUN, bats: WINGS, storm: STORM };

function cage(c) {
  const { foe, k, T: s, nth = 0 } = c, kit = kits[nth % 2], U = foe.size * .76, FALL = 240, STAY = 1120, z = Math.max(.7, k), low = foe.y + U * .62; let hit = false;
  T.sfx('cage', { pan: T.panOf(foe.x), nth }); const lean = R(.05, .10) * (Math.random() < .5 ? 1 : -1);
  kit.full(c, 'cage', CAGE3, U, 1650, t => { const u = t - FALL / 1000, q = cl(t * 1000 / FALL), up = u < 0 ? 5.2 * (1 - q * q) : .20 * Math.abs(Math.sin(u * 15)) * Math.exp(-u * 11), shake = u > .38 && u < .62 ? Math.sin(u * 95) * .028 : 0; return { A: [c.me.x, c.me.y], B: [foe.x, foe.y], v: [up, u, (u < 0 ? lean * (1 - q) : lean * .5 * Math.exp(-u * 9) * Math.sin(u * 30)) + shake, cl((t * 1000 - STAY) / 460)] }; });
  later(c, FALL - 5, () => { T.quake(8 + nth, 320); M.dust(foe.x, low, U * 3.4); for (const q of [-.9, .9]) M.sparks(foe.x + q * U, low, 16, '#ffd27a', { speed: [120, 820], c2: '#ff7a2a' }); M.shards(foe.x, low, 14, '#8a7768', '#231c1a', { dx: U, speed: [90, 560], size: [4, 13] }); c.foeEl?.animate({ translate: ['0 0', '0 5px', '0 0'] }, 220 * s); });
  later(c, STAY + 60, () => M.motes(foe.x, foe.y, 18, '#ffc27a', { dx: U, dy: U * .9, up: 70 }));
}

function redcard(c) {
  const { me, foe, k, T: s, nth = 0 } = c, kit = kits[nth % 2], U = foe.size * .78, FLY = 300, STAY = 1100, one = new Float32Array(4), from = { x: mix(foe.x, me.x, .55) + R(-60, 60) * k, y: mix(foe.y, me.y, .55) };
  T.sfx('whistle', { pan: T.panOf(foe.x), nth });
  kit.full(c, 'redcard', CARD3, U, 1600, t => {
    const q = cl(t * 1000 / FLY), e = 1 - (1 - q) ** 2.2, u = t - FLY / 1000, over = u > 0 ? Math.exp(-u * 9) * Math.cos(u * 22) : 0; one.set([mix(from.x, foe.x, e), mix(from.y, foe.y, e) - Math.sin(q * Math.PI) * 60 * k, u < 0 ? mix(-2.4, .13, e) : .12 + over * .10, 0]);
    return { A: [me.x, me.y], B: [foe.x, foe.y], v: [u < 0 ? (1 - e) * TAU * 1.5 + .0001 : over * .55 + Math.sin(t * 2.6) * .10, mix(.35, 1, e) * (1 + (u > 0 ? .16 * Math.exp(-u * 10) : .22 * q)), u, cl((t * 1000 - STAY) / 420)], one };
  });
  later(c, FLY, () => { T.quake(5 + nth, 220); M.sparks(foe.x, foe.y, 24, '#ffb0a8', { speed: [160, 900], c2: '#ff1a34' }); edge(c, '#ff1a34', .28, 420); c.foeEl?.animate({ filter: ['brightness(2.2) saturate(1.6)', 'brightness(1)'] }, 260 * s); }); later(c, STAY + 40, () => M.motes(foe.x, foe.y, 14, '#ff8a7a', { dx: U * .6, dy: U * .8, up: 80 }));
}

async function cannon(c) {
  const { me, foe, k, T: s } = c, FLY = 460, U = unit(c), a = { x: me.x, y: me.y - 60 * k }, far = Math.hypot(foe.x - a.x, foe.y - a.y), lift = Math.min(170, far * .32), rad = 34 * Math.max(.72, k), one = new Float32Array(4), two = new Float32Array(4); let hit = 0; const t0 = performance.now(), rot = Math.atan2(foe.y - a.y, foe.x - a.x);
  T.sfx('cannon', { fly: FLY * s, pan: T.panOf(a.x), to: T.panOf(foe.x) }); M.sparks(a.x, a.y, 26, '#ffd28a', { way: rot, wide: .8, speed: [300, 1500], c2: '#ff5a14' }); T.quake(8, 260);
  kits[0].full(c, 'cannon', GUN, U, FLY + 2100, t => { const q = cl(t * 1000 / FLY), h = lift * 4 * q * (1 - q), x = mix(a.x, foe.x, q), y = mix(a.y, foe.y, q), vy = (foe.y - a.y) - lift * 4 * (1 - 2 * q), vx = foe.x - a.x, L = Math.hypot(vx, vy) || 1; one.set([x, y - h, rad * (1 + .75 * 4 * q * (1 - q)), h]); two.set([-vx / L, -vy / L, 0, 0]); return { A: [a.x, a.y], B: [foe.x, foe.y], v: [t, t - FLY / 1000, 0, 0], one, two }; });
  await wait(FLY * s); if (!c.live()) return;
  T.quake(14, 460); edge(c, '#ff7a2a', .4, 500); M.shards(foe.x, foe.y, 28, '#6a6e7c', '#15151c', { speed: [200, 1150], size: [5, 18] }); M.sparks(foe.x, foe.y, 44, '#ffd68a', { speed: [240, 1400], c2: '#ff4a0a', life: [300, 1000] }); M.dust(foe.x, foe.y, U * 2.6); c.foeEl?.animate({ translate: ['0 0', `${Math.cos(rot) * 12}px ${Math.sin(rot) * 12}px`, '0 0'] }, 300 * s);
}

async function bats(c) {
  const { me, foe, k, T: s } = c, FLY = 760, U = unit(c), N = c.W < 760 ? 17 : FLOCK, one = new Float32Array(FLOCK * 4), two = new Float32Array(FLOCK * 4), z = Math.max(.68, k);
  T.sfx('bats', { ms: FLY * s, pan: T.panOf(me.x), to: T.panOf(foe.x) });
  const list = Array.from({ length: N }, (_, i) => { const a = { x: me.x + R(-90, 90) * k, y: me.y - R(20, 90) * k }, b = { x: foe.x + R(-60, 60) * k, y: foe.y + R(-34, 34) * k }; return { a, b, v: { x: (a.x + b.x) / 2 + R(-1, 1) * 420 * k, y: (a.y + b.y) / 2 + R(-230, 190) * k }, at: i / N * .26 + R(0, .03), w: (i % 5 === 0 ? R(50, 66) : R(24, 44)) * z, z1: R(1.2, 1.9), f: R(30, 44), p: R(0, 6), wob: R(5, 13) }; }).sort((p, q) => p.z1 * p.w - q.z1 * q.w);
  kits[0].full(c, 'bats', WINGS, U, FLY + 1700, t => {
    list.forEach((o, i) => { const u = (t - o.at) / (FLY / 1000 - .02), q = cl(u), e = q * (.55 + .45 * q), r = 1 - e, x = r * r * o.a.x + 2 * e * r * o.v.x + e * e * o.b.x, y = r * r * o.a.y + 2 * e * r * o.v.y + e * e * o.b.y + Math.sin(t * 9 + o.p) * o.wob, dx = 2 * r * (o.v.x - o.a.x) + 2 * e * (o.b.x - o.v.x), high = Math.sin(e * Math.PI); one.set([x, y, o.w * mix(.62, o.z1, high), Math.max(-.6, Math.min(.6, dx / 900)) + Math.sin(t * 7 + o.p) * .1], i * 4); two.set([Math.sin(t * o.f + o.p), u <= 0 || u >= 1 ? 0 : Math.min(1, u * 7, (1 - u) * 9), 0, 0], i * 4); });
    return { A: [me.x, me.y - 40 * k], B: [foe.x, foe.y], v: [Math.min(2.1, t / (FLY / 1000)), soft(t / .1) * (1 - soft((t - 1.2) / .6)), t - FLY / 1000 - .02, 0], one, two };
  });
  await wait((FLY + 60) * s); if (!c.live()) return;
  M.sparks(foe.x, foe.y, 20, '#e2c4ff', { speed: [120, 720], c2: '#7a2aff' }); T.quake(8, 280); edge(c, '#7a3aff', .3, 420);
}

/* Purple lightning from all sides loads them up, the air goes still, and then it all comes out of them again. */
async function storm(c) {
  const { foe, k, T: s } = c, x = foe.x, y = foe.y, z = foe.size, at = [60, 380, 640, 850, 1010], CALM = 1130, BLAST = 1480, P1 = '#b45aff', P2 = '#7a2aff', high = y < c.H * .45, U = Math.max(unit(c) * .9, z * .72), t0 = performance.now(), RUN = 110; let last = -9;
  T.sfx('violet', { at: at.map(v => v * s), blast: BLAST * s, pan: T.panOf(x) });
  kits[0].full(c, 'storm', STORM, U, BLAST + 1900, t => ({ A: [c.W / 2, c.H / 2], B: [x, y], v: [t * 1000 > CALM ? 1 + .25 * soft((t * 1000 - CALM) / (BLAST - CALM)) : .75 * soft(t * 1000 / CALM) + .1, t - BLAST / 1000, soft(t / .25), t - last] }), 'under');
  const bolts = at.flatMap((ms, i) => { const side = i % 2 ? 1 : -1, x0 = i === 4 ? x + R(-20, 20) : x + side * c.W * (high ? R(.2, .42) : R(.06, .24)), one = { ...leap([x0, -20], [x + R(-.3, .3) * z, y + R(-.25, .2) * z], side * R(.03, .12)), at: Math.max(0, ms - RUN) * s, i }; return i > 1 ? [one, { ...leap([x - side * c.W * R(.15, .4), high ? c.H * R(.4, .7) : -20], [x + R(-.2, .2) * z, y + R(-.2, .2) * z], -side * R(.04, .16)), at: Math.max(0, ms - RUN + 30) * s, i, small: true }] : [one]; });
  bolted({ ...c, k: k * 1.15, tone: P1, core: '#f6eaff' }, bolts, b => {
    const [bx, by] = b.b, i = b.i; last = (performance.now() - t0) / 1000 / s; M.sparks(bx, by, 14 + i * 3, '#e6c4ff', { c2: P2, speed: [200, 1000] }); if (b.small) return;
    M.flash(bx, by, z * (2 + i * .3), '#c98aff', { life: 260, a: .8 }); edge(c, P2, .26 + i * .07, 300); T.quake(4 + i * 1.5, 240); c.foeEl?.animate({ filter: ['brightness(2.4) saturate(1.5)', 'brightness(1)'] }, 200 * s);
  });
  await wait(CALM * s); if (!c.live()) return;
  for (let i = 0; i < 60; i++) { const a = R(0, TAU), r = z * R(1.4, 3.2); M.cast?.({ k: 'spark', from: { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r }, via: { x: x + Math.cos(a + .9) * r * .6, y: y + Math.sin(a + .9) * r * .6 }, goal: { x, y }, face: 1, ease: 'in', w: R(20, 50) * k, h: R(3, 7), life: R(200, 340), c: '#e6c4ff', c2: P2, in: .2, out: .1 }); }
  await wait((BLAST - CALM) * s); if (!c.live()) return;
  c.rise('#d49bff'); T.quake(18, 760); edge(c, P1, .8, 900); M.shards(x, y, 30, '#d9a6ff', '#4a1a90', { speed: [260, 1400] }); M.sparks(x, y, 80, '#f0dcff', { speed: [300, 1800], c2: P2, life: [350, 1100] }); M.dust(x, y, U * 2.4); for (let i = 0; i < 16; i++) later(c, R(80, 1000), () => M.motes(x + R(-1.4, 1.4) * U, y + R(-.7, .6) * U, 2, '#c98aff', { up: 90, life: [600, 1500] }));
  bolted({ ...c, k: k * .8, tone: P1, core: '#f6eaff' }, Array.from({ length: 7 }, (_, i) => { const a = i / 7 * TAU + R(-.3, .3), r = U * R(2.2, 3.8); return { ...leap([x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r * .8], R(-.12, .12)), at: i * 14 * s, i }; }), () => {});
  await wait(90 * s);
  return { tone: 'violet', each: 26, fly: 430, glow: '#cf8cff', from: (q, i) => [x - q.x, y - q.y, .15, (i % 2 ? 1 : -1) * R(200, 420)], over: q => [(q.x - x) * .16, (q.y - y) * .3 - z * .16, 1.140, R(-9, 9)], ease: 'cubic-bezier(.15,.8,.3,1)', land(q) { M.flash(q.x, q.y, z * .9, '#c98aff', { life: 240, a: .7 }); M.sparks(q.x, q.y, 4, '#e6c4ff', { c2: P2, speed: [80, 420] }); } };
}
return { eight: { cage, redcard }, seven: { cannon, bats }, revive: { storm }, next: { drapes }, warm(id) { if (!SRC[id]) return; kits[0].warm(id, SRC[id]); if (id === 'cage' || id === 'redcard') kits[1].warm(id, SRC[id]); } };
};
