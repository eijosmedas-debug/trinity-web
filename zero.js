/* Eliminated by all four 0s. Two scenes, both painted by the graphics card (one square, one small program each):
   verdict: what comes with the game. A seal burns itself in under the hand, four blades take aim and strike as one, and that
            very blow is the explosion: it tears the cards to pieces.
   rewind:  from the store. The loser is turned back in time: a great dial runs backwards behind the hand, which grows and
            shrinks faster and faster as cards fade in and out of it, until time breaks.
   effects.js gives these out in the slot 'zero'. What they get (c): own [{c, e, r}] the cards of the loser, box round them,
   x, y the middle, wide, me and foe, goal: where the cards go, boom(): called when it goes off. Without WebGL 2 only the
   light from magic.js is seen. */
window.TrinityZero = T => {
const { M, wait, $ } = T, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), clamp = q => Math.max(0, Math.min(1, q));
const anim = (e, frames, ms, more = {}) => e.animate(frames, { duration: ms, fill: 'both', easing: 'ease-out', ...more });

const HEAD = `#version 300 es
precision highp float;
uniform vec2 res, ax, box; uniform float t, S, seed, ang, pulse, boom; out vec4 color;
float hash(vec2 a){ vec3 q = fract(vec3(a.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 a){ vec2 i = floor(a), f = fract(a); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 a){ float s = 0., g = .5; for(int i = 0; i < 4; i++){ s += g * noise(a); a = mat2(1.6, 1.2, -1.2, 1.6) * a + 3.1; g *= .5; } return s; }
mat2 turn(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float line(float d, float w){ d = d / w; return exp(-d * d); }
float ease(float a, float b, float x){ return smoothstep(a, b, x); }
vec2 dir(float a){ return vec2(cos(a), sin(a)); }
/* Fire that cools down to smoke, lit from its own heart. */
vec4 blast(vec2 p, float u, vec3 hot, vec3 tone, vec3 ash){
  float r = length(p), R = .2 + 1.95 * (1. - exp(-u * 4.6)); vec2 v = p / R, o = v * 1.5 + seed; float w1 = fbm(o + vec2(0., u * .5)); vec2 m = v * 2.5 + w1 * 1.7 + vec2(seed, u * .8);
  float w2 = fbm(m), in_ = fbm(m - p / max(r, .001) * .17), d = 1. - length(v) + (w2 - .5) * 1.5, k = smoothstep(-.05, .85, d) * (1. - ease(.34, 1.25, u + (.5 - w2) * .8));
  float grain = fbm(m * 2.3 - in_ * 2.), heat = exp(-u * 2.7) * (.1 + 2.1 * w2 * (.55 + .9 * grain)) * smoothstep(-.1, 1., d) * 1.55; vec3 fire = tone * smoothstep(.08, .8, heat) * 1.35 + hot * pow(smoothstep(.55, 1.7, heat), 1.4) * 1.7;
  vec3 smoke = ash * mix(.25, 2.3, clamp(.45 + (w2 - in_) * 4.6, 0., 1.)) + tone * .22 * exp(-u * 1.7) * clamp(w2 * 1.6 - .3, 0., 1.);
  return vec4((smoke + fire) * k, k);
}
/* The ground in pieces: long shards that point at the middle. x: how near an edge is, y: which piece, z: how far out. */
vec3 plates(vec2 g){
  float r = length(g), a = atan(g.y, g.x) / 6.28318, N = 13.; vec2 v = vec2(a * N, log(r + .09) * 2.5 + seed), i = floor(v), f = fract(v); float d1 = 9., d2 = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), c = i + o; c.x = mod(c.x, N); vec2 h = vec2(hash(c + seed), hash(c + 9.7 + seed)); float d = length(o + .12 + h * .76 - f); if (d < d1) { d2 = d1; d1 = d; id = h.x * 7. + h.y; } else if (d < d2) d2 = d; }
  return vec3((d2 - d1) * (r + .09) * .34, id, r);
}
/* The ground breaks open around the middle, light comes out of it, and a wave runs over the table. hot: how much. big: how far it goes. */
void broken(inout vec3 l, inout float cover, vec2 p, float u, vec3 glow, float hot, float big){
  vec2 g = vec2(p.x, (p.y - .05) / .6) / big; float r = length(g), a = atan(g.y, g.x), stay = 1. - ease(1.35, 2., u); vec3 c = plates(g); float reach = 2.15 * (1. - exp(-u * 13.)), here = smoothstep(reach, reach - .35, r + (fract(c.y * 3.7) - .5) * .7), h1 = fract(c.y * 5.31), h2 = fract(c.y * 9.17), wide = mix(.05, .008, smoothstep(.1, 1.9, r)) * (.6 + h1 * .8), gap = smoothstep(wide, wide * .35, c.x), lip = smoothstep(wide * 2.6, wide, c.x) - gap;
  float solid = smoothstep(1.35, .35, r + (h2 - .5) * .75), tone = .32 + .68 * h1, slope = dot(normalize(vec2(h1 - .5, h2 - .5) + .001), normalize(g + .001)); vec3 rock = mix(vec3(.052, .044, .042), vec3(.24, .20, .175), tone * (.55 + .5 * slope)) * (.62 + .75 * fbm(g * 7. + h1 * 9.));
  float show = here * solid * .9 * stay; l = mix(l, rock * (1. + exp(-u * 5.) * .5), show); cover = max(cover, show); l += mix(vec3(.95, .86, .74), glow, min(hot, 1.) * .5) * lip * here * (.32 + .3 * slope) * stay * smoothstep(2.1, .5, r) * .85;
  float deep = gap * here * stay * smoothstep(2.2, 1.1, r); l *= 1. - deep; cover = max(cover, deep * .96); l += mix(glow, vec3(1.), .25 * exp(-u * 3.)) * gap * here * exp(-r * .95) * (exp(-u * 1.3) * 1.7 + .16 * stay) * hot; float pit = exp(-r * r * 26.) * stay; l = mix(l, glow * hot * .7 * exp(-u * 1.2), pit); cover = max(cover, pit);
  for (int i = 0; i < 2; i++) { float v = u - float(i) * .13; if (v > 0.) { float RR = 3.5 * (1. - exp(-v * 3.3)), w1 = fbm(vec2(cos(a), sin(a)) * 3.4 + seed + float(i) * 7.), dd = r * big - RR * (.97 + .05 * w1), f = exp(-v * 3.) * (i == 0 ? 1. : .5); l += mix(vec3(1., .97, .92), glow, .3 * min(hot, 1.)) * (exp(-dd * dd * 1500. / (1. + v * 12.)) * 1.4 + exp(-abs(dd) * 5.5) * step(dd, 0.) * (.12 + .5 * w1)) * f; float wall = exp(-abs(dd + .12) * 6.) * smoothstep(.3, .8, fbm(vec2(a * 6. + seed, r * 3. - v * 5.))) * f * .55; cover = max(cover, wall * .7); l = l * (1. - wall * .4) + vec3(.34, .30, .27) * wall; } }
}
float hand(vec2 p){ vec2 q = abs(p) - box; return smoothstep(-.12, .16, max(q.x, q.y)); }      // 0 on the cards, 1 beside them
`;
/* For pictures that cover the whole screen: A and B are places on it, in px, and U is the unit. v: whatever changes on the way. */
const FULL = HEAD.replace('out vec4 color;', 'out vec4 color; uniform vec2 scr, A, B; uniform vec4 v; uniform float U;') + `
vec2 spot(){ return vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res * scr; }
`;
/* ---------- the verdict ---------- */
const HIT = 1.2, BOOM = 1.24;      // the blades fly in, and touch the cards
const VERDICT = HEAD + `
const float B = ${BOOM.toFixed(3)}; const vec3 RED = vec3(1., .07, .14), ROSE = vec3(1., .42, .38), PLUM = vec3(.085, .02, .05);
float lean(int i){ return i == 0 ? -1.12 : i == 1 ? 1.12 : i == 2 ? -.4 : .4; }
/* A blade along x, the point in 0. Gives its light, and how much of it covers what is behind. */
vec4 blade(vec2 q, float side, float heat){
  const float L = 1.62; float x = q.x / L; q.y -= side * .075 * sin(clamp(x, 0., 1.) * 3.14);
  float w = x < .72 ? .118 * pow(smoothstep(-.02, .6, x), .85) * (1. - .22 * smoothstep(.45, .72, x)) : mix(.036, .012, (x - .72) / .28);
  float fin = smoothstep(.655, .725, x) * smoothstep(.775, .725, x); w += .16 * fin * fin;
  float d = max(abs(q.y) - w, max(-q.x, q.x - L)), px = 1.6 * S / res.x, in_ = smoothstep(px, -px, d), f = q.y * side > 0. ? 1. : 0.;
  float grain = fbm(vec2(q.x * 2.2 + seed, q.y * 26.)), bevel = smoothstep(w, w * .25, abs(q.y));
  vec3 steel = mix(vec3(.075, .03, .055), vec3(.56, .43, .47), f * (.42 + .58 * smoothstep(.75, 0., x)) * (.55 + .6 * grain)); steel += vec3(.95, .8, .8) * pow(1. - bevel, 3.) * .5 * f;
  float vein = line(q.y, .012 + .008 * grain) * smoothstep(.05, .2, x) * smoothstep(.72, .5, x), run = .45 + .55 * sin(x * 13. - t * 17.);
  vec3 l = steel * in_ + (RED * 1.7 + vec3(.8, .5, .4) * run) * vein * in_ * (.7 + heat);
  l += mix(RED, vec3(1., .86, .8), .35 + .5 * heat) * exp(-abs(d) * 64.) * (.75 + heat) * step(-.02, q.x) + RED * exp(-max(d, 0.) * 9.) * (.17 + .3 * heat) * (1. - in_);
  return vec4(l, in_ * .97);
}
void main(){
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * S; p.y = -p.y;
  float r = length(p), a = atan(p.y, p.x), u = t - B, off = hand(p); vec3 l = vec3(0); float cover = 0.;
  float ts = ${HIT.toFixed(3)}, charge = ease(.75, ts, t), strikes = exp(-max(0., u) * 9.) * step(0., u) * 1.6, blown = 1. - exp(-max(u, 0.) * 6.);
  // The seal lies flat on the table.
  { float open = 1. - pow(1. - clamp(t / .62, 0., 1.), 4.), z = open * (1. + .75 * blown), on = ease(0., .3, t) * exp(-max(u, 0.) * 7.); vec2 g = vec2(p.x, (p.y - .1) / .56) / max(z, .01) / 1.72; float q = length(g), b = atan(g.y, g.x), s = 0.;
    if (q < 1.5 && on > 0.) {
      s += line(q - 1., .011) * 1.2 + line(q - .955, .005) * .7 + line(q - 1.2, .006) * .8 + line(q - .7, .006) * .5;
      float n = 34., c = (b + t * .34) / 6.28318 * n, id = floor(c), v = fract(c), h = hash(vec2(mod(id, n), 3. + seed));      // letters nobody can read
      float gl = step(.16, v) * step(v, .84) * (step(abs(v - .5 - (h - .5) * .5), .045) + step(abs(q - 1.05 - h * .1), .0055) + step(abs((q - 1.1) * 7. - (v - .5) * (h > .5 ? 1. : -1.)), .055)) * step(1.035, q) * step(q, 1.165); s += min(gl, 1.) * .75;
      for (int k = 0; k < 2; k++) { vec2 m = turn(t * (k == 0 ? -.5 : .38) + float(k) * 1.047) * g; float e = 1e3; for (int j = 0; j < 3; j++) { float w = float(j) * 2.0944; e = min(e, .35 - abs(dot(m, vec2(cos(w), sin(w)))) + (dot(m, vec2(cos(w), sin(w))) < 0. ? 9. : 0.)); } float tri = 1e3; { float mx = -9.; for (int j = 0; j < 3; j++) { float w = float(j) * 2.0944; mx = max(mx, dot(m, vec2(cos(w), sin(w)))); } tri = mx - .35; } s += line(tri, .0075) * .55; }
      for (int k = 0; k < 4; k++) { float w = .785 + float(k) * 1.5708 - t * .2; vec2 o = turn(-w) * g - vec2(1.2, 0.); o = turn(w) * o; float e = (length(o / vec2(.075, .115)) - 1.) * .09; s = mix(s, 0., smoothstep(.02, -.01, e)); s += line(e, .012) * 1.5 + line(e, .05) * .35; }      // the four 0s
      float burn = .55 + .75 * fbm(g * 5. + vec2(0, t * 1.4)); l += (RED * 1.15 + vec3(.55, .32, .2) * s) * s * burn * on * (.5 + .5 * ease(.3, 1.1, t) + charge * .7 + strikes) * mix(.13, 1., off);
      float pool = exp(-q * q * 2.1); l += RED * pool * .2 * on * (.6 + strikes) * mix(.5, 1., off); cover = max(cover, .5 * smoothstep(1.35, .5, q) * on * off);
    } }
  // Four blades, one blow. What is left of them burns up in it.
  if (t > .3 && u < .22) for (int i = 0; i < 4; i++) {
    float w = lean(i) + atan(ax.y, ax.x), s0 = .34 + float(i) * .07, born = ease(s0, s0 + .34, t), go = clamp((t - ts) / (B - ts), 0., 1.), gone = ease(.0, .2, u); vec2 e = vec2(cos(w), sin(w)), q = vec2(dot(p, e), dot(p, vec2(-e.y, e.x)));
    float D = mix(2.35, 1.12, 1. - pow(1. - born, 3.)) + .42 * ease(.82, ts, t) * (1. - go) + .03 * sin(t * 5. + float(i) * 2.); D = mix(D, -.2, go * go);
    float heat = .4 * charge + step(ts, t) * .7 + gone * 1.6;
    if (go < 1. || gone < 1.) { vec2 b = vec2(q.x - D, q.y) / (1. - .5 * gone * gone); vec4 k = blade(b, i == 0 || i == 2 ? 1. : -1., heat); float torn = smoothstep(gone * 1.25 - .12, gone * 1.25, fbm(b * 5. + float(i) * 7.)), show = born * mix(torn, 1., step(gone, 0.)); l = mix(l, k.rgb, k.a * show) + k.rgb * (1. - k.a) * show; cover = max(cover, k.a * show); }
    // The cut it leaves in the air.
    float past = u; if (past > 0.) { float long_ = q.x + .15, side = abs(q.y) / (.012 + .05 * exp(-past * 16.) + .004 * long_ * long_), cut = exp(-side * side) * smoothstep(2.9, .2, long_) * smoothstep(-2.6, -.4, long_), f = exp(-past * 6.5); l += (vec3(1., .8, .74) * f + RED * .8 * f) * cut * 1.5; float back = max(0., -q.x), cone = exp(-pow(q.y / (.03 + back * .2), 2.)) * step(q.x, 0.) * exp(-back * 1.1) * exp(-past * 10.) * (.3 + noise(vec2(q.y * 34., back * 3. - past * 26.)) * 1.4); l += ROSE * cone * .9; }
  }
  // It goes off as they touch, already wide open.
  if (u >= 0.) {
    float RR = 3.3 * (1. - exp(-u * 4.2)), n = fbm(vec2(cos(a), sin(a)) * 2.6 + seed), e = r - RR * (.98 + .035 * n), fade = exp(-u * 3.6);
    l += (vec3(1., .85, .8) * exp(-e * e * 900. / (1. + u * 7.)) * (.4 + n) + RED * exp(-abs(e) * 7.) * step(e, 0.) * .7) * fade;
    float ray = pow(noise(dir(a) * 9.5 + seed) * noise(dir(a) * 23. - seed), 2.1) * 9.; l += mix(RED, vec3(1., .8, .68), exp(-r * 1.4)) * ray * smoothstep(RR * 1.05 + .1, 0., r) * exp(-u * 5.2);
    vec4 b = blast(p, u + .07, vec3(1., .74, .5), vec3(1., .13, .12), vec3(.15, .07, .085)); l = l * (1. - b.a * .8) + b.rgb; cover = max(cover, b.a * .94);
    float o = (length(p / vec2(.74, 1.08) + (vec2(noise(p * 4. + u * 2.), noise(p * 4. + 7. + u * 2.)) - .5) * (.05 + .3 * u)) - 1.) * .8, left = 1. - ease(.25, 1.05, u + noise(p * 5. + seed) * .4 - .2); l += (vec3(1., .78, .68) * line(o, .016) + RED * line(o, .075) * .8) * left * ease(.03, .16, u);      // a 0 stays burnt into the air
    l += vec3(1., .62, .52) * exp(-u * 19.) * exp(-r * r * .8) * 2.4;
  }
  l = 1. - exp(-l * 1.25); l *= smoothstep(S, S * .8, r); cover *= smoothstep(S, S * .8, r); color = vec4(l, max(cover, 0.));
}`;
/* ---------- the rewind ---------- */
const REWIND = HEAD + `
const vec3 SEA = vec3(.16, .92, .86), SAND = vec3(1., .80, .42);
/* The dial at distance r and angle a: lines of light. */
vec3 dial(float r, float a){
  float s = line(r - 1.62, .010) * 1.1 + line(r - 1.70, .005) * .6 + line(r - 1.30, .006) * .7, m = a + ang * .12, c = m / 6.28318 * 60., v = abs(fract(c) - .5), five = step(mod(floor(c), 5.), .5); vec3 l = SAND * s;
  l += mix(SEA * .7, SAND * 1.3, five) * smoothstep(five > .5 ? .2 : .09, 0., .5 - v < .0 ? 1. : abs(fract(c + .5) - .5) ) * step(mix(1.5, 1.42, five), r) * step(r, 1.585);
  float g = a - ang * .3, tooth = 1.06 + .038 * smoothstep(-.35, .35, sin(g * 26.)); l += SEA * line(r - tooth, .009) * .8 + SEA * line(r - .93, .005) * .5;
  float h = a + ang * .55, tooth2 = 1.94 + .05 * smoothstep(-.35, .35, sin(h * 40.)); l += SEA * line(r - tooth2, .010) * .35;
  return l;
}
float back(float a){ return mod(a, 6.28318); }
void main(){
  vec2 p = (gl_FragCoord.xy / res * 2. - 1.) * S; p.y = -p.y;
  float r = length(p), a = atan(p.y, p.x), u = t - boom, off = hand(p), on = ease(0., .4, t); vec3 l = vec3(0); float cover = 0.;
  if (u < 0.) {
    float open = 1. - pow(1. - clamp(t / .5, 0., 1.), 3.), z = open * (1. + .035 * pulse) * (1. - .35 * ease(-.16, 0., u)), q = r / max(z, .01), rush = ease(.2, boom, t);
    cover = .62 * smoothstep(2.1, .9, q) * on; l += vec3(.012, .06, .07) * smoothstep(2.1, .5, q) * on;
    l += dial(q, a) * on * (.8 + pulse * .9) * (.75 + .5 * fbm(p * 3. + t));
    // The hands run backwards, and drag their light after them.
    float d1 = back(a + ang), d2 = back(a + ang * .37 + 2.); float swept = exp(-d1 * mix(2.6, .75, rush)); l += SEA * swept * smoothstep(1.62, .3, q) * smoothstep(1.66, 1.6, q) * (.32 + .5 * rush);
    float w1 = min(d1, 6.28318 - d1) * q, w2 = min(d2, 6.28318 - d2) * q; l += (vec3(1., .97, .86) * line(w1, .017) + SAND * line(w1, .06) * .5) * smoothstep(1.52, 1.46, q) + (SAND * 1.1 * line(w2, .026)) * smoothstep(1.0, .95, q);
    // Streams of time wind inwards.
    vec2 sp = dir(a + log(max(r, .05)) * 2.75 - ang * .4); float f = pow(noise(sp * 3.4 + r * .8), 3.) * noise(sp * 9. + r * 2. + t * 2.); l += mix(SEA, SAND, noise(sp * 1.7 + 3.)) * f * smoothstep(S * .92, 1.8, r) * smoothstep(1.4, 2.1, r) * (1.1 + 2.2 * rush) * on;
    float rg = mix(2.5, .5, 1. - pulse); l += SEA * line(r - rg, .05) * pulse * .5;
    l *= mix(.2, 1., off); cover *= mix(.35, 1., off);
    float end = ease(-.2, 0., u); l += (vec3(.9, 1., .98) * exp(-r * r * mix(60., 7., end)) + SEA * exp(-r * 2.4)) * end * 1.5 + vec3(.8, 1., .96) * exp(-abs(p.y) * 55.) * exp(-abs(p.x) * 1.1) * end * end;
  } else {
    float cell = floor((a + 3.14159) / 6.28318 * 22. + .6 * noise(dir(a) * 3. + seed)), h = hash(vec2(cell, seed)), ring = floor(r * 2.2 - u * 3.), h2 = hash(vec2(cell, ring)), go = (1. - exp(-u * 3.4));      // the dial flies apart in pieces
    l += dial(r - go * (.55 + 1.6 * h), a + (h - .5) * go * 1.1) * exp(-u * 2.1) * 2.1 * step(.12, h2);
    float RR = 3.3 * (1. - exp(-u * 4.4)), n = fbm(vec2(cos(a), sin(a)) * 2.6 + seed), e = r - RR * (.98 + .035 * n); l += (vec3(.86, 1., .97) * exp(-e * e * 900. / (1. + u * 7.)) * (.4 + n) + SEA * exp(-abs(e) * 7.) * step(e, 0.) * .55) * exp(-u * 3.6);
    float ray = pow(noise(dir(a) * 9.5 + seed) * noise(dir(a) * 23. - seed), 2.1) * 9.; l += mix(SEA, vec3(1., .93, .72), exp(-r * 1.2)) * ray * smoothstep(RR * 1.05 + .1, 0., r) * exp(-u * 5.);
    vec4 b = blast(p, u, vec3(1., .88, .6), vec3(.12, .78, .74), vec3(.055, .125, .13)); l = l * (1. - b.a * .7) + b.rgb; cover = max(cover, b.a * .92);
    l += vec3(.62, 1., .94) * exp(-u * 18.) * exp(-r * r * .8) * 2.4;
  }
  l = 1. - exp(-l * 1.25); l *= smoothstep(S, S * .8, r); cover *= smoothstep(S, S * .8, r); color = vec4(l, max(cover, 0.));
}`;

/* One canvas for both, kept from game to game: a program is only built once. */
let gl = null, canvas = null; const built = {};
function begin() {
  if (gl) return !gl.isContextLost();
  canvas = document.createElement('canvas'); gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  canvas.addEventListener('webglcontextlost', () => { gl = null; for (const k in built) delete built[k]; });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return true;
}
function program(name, src) {
  if (built[name]) return built[name];
  const p = gl.createProgram(), add = (type, s) => { const o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; };
  add(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 at; void main(){ gl_Position = vec4(at, 0., 1.); }'); const f = add(gl.FRAGMENT_SHADER, src); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('zero', name, gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p)); return built[name] = null; }
  const u = {}; for (const k of ['res', 'ax', 'box', 't', 'S', 'seed', 'ang', 'pulse', 'boom']) u[k] = gl.getUniformLocation(p, k);
  return built[name] = { p, u };
}
const SPAN = 3.4;      // from the middle to the edge of the picture, in units
/* Built during the loading screen, so that nothing has to wait in the middle of a game. */
function warm(id = 'verdict', src = id === 'rewind' ? REWIND : VERDICT) { try { if (begin()) program(id, src); } catch { /* then without */ } }
/* Puts the picture on the table. unit: how many px one unit is. more(t): what changes on the way. way: another direction for ax than to the middle. */
function paint(c, name, src, unit, ms, more = () => ({}), way) {
  if (!begin()) return null; const P = program(name, src); if (!P) return null;
  const size = Math.round(unit * SPAN * 2), box = document.createElement('div'), seed = R(0, 40), t0 = performance.now(); let q = Math.min(1.25, devicePixelRatio || 1, 1300 / size), n = 0, last = t0, slow = 0;
  const away = { x: c.W / 2 - c.x, y: (c.cy ?? c.H * .47) - c.y }, far = Math.hypot(away.x, away.y) || 1;      // the blades come from the table, not from outside the screen
  const fit = () => { canvas.width = canvas.height = Math.round(size * q); }; fit(); canvas.style.cssText = 'display:block;width:100%;height:100%';
  box.className = 'fxp'; box.style.cssText = `left:${c.x}px;top:${c.y}px;width:${size}px;height:${size}px`; box.append(canvas); $('fx').append(box);
  requestAnimationFrame(function step(now) {
    const t = (now - t0) / 1000 / c.T; if (!c.live() || canvas.parentNode !== box || t * 1000 > ms || !gl) return box.remove();
    if (++n > 4 && n < 60 && now - last > 26 && ++slow === 6 && q > .5) { q *= .62; slow = 0; fit(); } last = now;      // a slow machine paints fewer points
    const v = { ang: 0, pulse: 0, boom: 9, ...more(t) }; gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.p);
    gl.uniform2f(P.u.res, canvas.width, canvas.height); gl.uniform2f(P.u.ax, way ? way.x : away.x / far, way ? way.y : away.y / far); gl.uniform2f(P.u.box, c.gone ? 0 : (c.box.r - c.box.l) / 2 / unit, c.gone ? 0 : (c.box.b - c.box.t) / 2 / unit);
    gl.uniform1f(P.u.t, Math.max(0, t)); gl.uniform1f(P.u.S, SPAN); gl.uniform1f(P.u.seed, seed); gl.uniform1f(P.u.ang, v.ang); gl.uniform1f(P.u.pulse, v.pulse); gl.uniform1f(P.u.boom, v.boom); gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(step);
  });
  return { box, lift() { $('fx').append(box); } };
}
/* The same over the whole screen. more(t) gives A, B, v and lists of vec4. layer: which part of the page it lies in. */
function full(c, name, src, unit, ms, more, layer = 'fx') {
  if (!begin()) return null; const P = program(name, src); if (!P) return null;
  const box = document.createElement('div'), seed = R(0, 40), t0 = performance.now(), at = {}; let q = Math.min(1, 1500 / c.W), n = 0, last = t0, slow = 0; const place = k => (at[k] ??= gl.getUniformLocation(P.p, k));
  const fit = () => { canvas.width = Math.round(c.W * q); canvas.height = Math.round(c.H * q); }; fit(); canvas.style.cssText = 'display:block;width:100%;height:100%';
  box.className = 'fxp'; box.style.cssText = `left:${c.W / 2}px;top:${c.H / 2}px;width:${c.W}px;height:${c.H}px`; box.append(canvas); if (c.lay && layer === 'under') c.lay(box); else $(layer).append(box);
  requestAnimationFrame(function step(now) {
    const t = Math.max(0, (now - t0) / 1000 / c.T); if (!c.live() || canvas.parentNode !== box || t * 1000 > ms || !gl) return box.remove();
    if (++n > 4 && n < 60 && now - last > 26 && ++slow === 6 && q > .4) { q *= .62; slow = 0; fit(); } last = now;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(P.p); gl.uniform2f(P.u.res, canvas.width, canvas.height); gl.uniform2f(place('scr'), c.W, c.H); gl.uniform1f(place('U'), unit); gl.uniform1f(P.u.t, t); gl.uniform1f(P.u.seed, seed); gl.uniform1f(P.u.S, SPAN);
    const o = more(t); for (const k in o) { const p = o[k]; if (p instanceof Float32Array) gl.uniform4fv(place(k), p); else if (p.length === 2) gl.uniform2f(place(k), p[0], p[1]); else gl.uniform4f(place(k), p[0], p[1], p[2], p[3]); }
    gl.drawArrays(gl.TRIANGLES, 0, 3); requestAnimationFrame(step);
  });
  return { box, lift() { $(layer).append(box); }, remove() { box.remove(); } };
}
const unitOf = c => Math.min(c.W / 5.4, Math.max(c.W < 760 ? 58 : 84, Math.min(c.W < 760 ? 96 : 150, Math.max((c.box.b - c.box.t) * .95, c.wide * .42))));
/* The room goes dark around them. */
function dusk(c, ms, tone) { const e = document.createElement('div'); e.className = 'fxp'; e.style.cssText = `left:${c.W / 2}px;top:${c.H / 2}px;width:${c.W}px;height:${c.H}px;background:radial-gradient(circle at ${c.x}px ${c.y}px,${tone}18 0,${tone}7c 42%,${tone}a6)`; $('under').append(e); anim(e, { opacity: [0, 1, 1, 0], offset: [0, .16, .66, 1] }, ms * c.T); setTimeout(() => e.remove(), ms * c.T); }
/* What is left of the cards drifts to the pile they go to. */
function drift(c, u, n, a, b) {
  if (!c.goal) return; const k = c.k;
  for (let i = 0; i < n; i++) { const w = R(0, TAU), d = R(.1, 1.1) * u, from = { x: c.x + Math.cos(w) * d, y: c.y + Math.sin(w) * d * .7 }; M.cast?.({ k: 'spark', from, via: { x: from.x + Math.cos(w) * R(40, 170) * k, y: from.y + Math.sin(w) * R(30, 130) * k }, goal: { x: c.goal.x + R(-18, 18), y: c.goal.y + R(-24, 24) }, face: 1, w: R(9, 24) * k, h: R(2.5, 5), delay: R(60, 420), life: R(620, 1000), c: a, c2: b, in: .1, out: .2 }); }
}
/* The cards are torn along the blades: every piece of card breaks in four and is thrown out, burning at first and then dark. */
function shatter(c, list) {
  const cuts = ['0 0,58% 0,40% 46%,0 60%', '58% 0,100% 0,100% 42%,40% 46%', '100% 42%,100% 100%,52% 100%,40% 46%', '0 60%,40% 46%,52% 100%,0 100%'], each = list.length > 9 ? 2 : 4, out = [];
  for (const { s, r, cx, cy } of list) {
    for (let i = 0; i < each; i++) {
      const e = document.createElement('div'), sheet = document.createElement('section'), fx = each === 4 ? [-.22, .26, .24, -.24][i] : 0, fy = each === 4 ? [-.26, -.28, .24, .28][i] : i ? .27 : -.27;
      e.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform-origin:${50 + fx * 100}% ${50 + fy * 100}%;clip-path:polygon(${each === 4 ? cuts[i] : i ? '0 60%,100% 34%,100% 100%,0 100%' : '0 0,100% 0,100% 34%,0 60%'})`;
      sheet.className = 'half'; sheet.style.cssText = `inset:auto;left:${-r.left}px;top:${-r.top}px;width:${c.W}px;height:${c.H}px`; sheet.append(...[...s.childNodes].map(n => n.cloneNode(true)));
      e.append(sheet); $('fx').append(e); setTimeout(() => e.remove(), 1000 * c.T); out.push({ e, px: cx + fx * r.width, py: cy + fy * r.height });
    }
    s.remove();
  }
  for (const { e, px, py } of out) {
    const w = Math.atan2(py - c.y, px - c.x) + R(-.45, .45), d = R(130, 430) * c.k, dx = Math.cos(w) * d, dy = Math.sin(w) * d * .8, a = R(-420, 420);
    anim(e, { transform: ['none', `translate(${dx * .72}px,${dy * .72}px) rotate(${a * .6}deg) scale(.96)`, `translate(${dx}px,${dy + 40 * c.k}px) rotate(${a}deg) scale(.7)`], filter: ['brightness(3.2) sepia(.6) saturate(3)', 'brightness(.9) sepia(.4) saturate(1.6)', 'brightness(.2)'], opacity: [1, 1, 0], offset: [0, .42, 1] }, R(620, 980) * c.T, { easing: 'cubic-bezier(.08,.7,.35,1)' });
  }
}
const edge = (c, col, a, life = 800) => M.cast?.({ k: 'edge', x: c.W / 2, y: c.H / 2, w: c.W, h: c.H, life, c: col, a, in: 0, out: .9 });

async function standard(c) {
  const { x, y, T: s, k } = c, u = unitOf(c), P = T.panOf(x), ms = v => v * 1000 * s;
  T.sfx('verdict', { hit: ms(BOOM), pan: P }); dusk(c, 2300, '#0a0206');
  const list = c.pieces(); paint(c, 'verdict', VERDICT, u, 2600, () => ({}));
  // They feel it coming.
  await wait(ms(.8)); if (!c.live()) return;
  for (const p of list) anim(p.s, { translate: ['0 0', '-1.5px 1px', '1.5px -1px', '-2px -1px', '2px 1px', '0 0'], filter: ['brightness(1)', 'brightness(.72) saturate(.7)'] }, ms(BOOM - .8), { easing: 'linear' });
  await wait(ms(BOOM - .8)); if (!c.live()) return;
  // The blow and the explosion are one and the same.
  c.gone = true; c.boom?.(); shatter(c, list); T.quake(17, 600); edge(c, '#ff1730', .6);
  M.shards(x, y, 30, '#8a3a48', '#14060b', { speed: [220, 1300] }); M.sparks(x, y, 60, '#ffb59c', { speed: [260, 1700], c2: '#ff1c33', life: [300, 1000] }); drift(c, u, list.length ? 34 : 0, '#ff8a78', '#a00a24');
  await wait(1150 * s);
}

/* ---------- turned back in time ---------- */
async function rewind(c) {
  const { x, y, T: s, k } = c, u = unitOf(c), P = T.panOf(x), n0 = Math.max(1, Math.min(14, c.own.length || 5));
  // How many cards there are at every step, and how long it lasts: faster and faster.
  const plan = []; { let gap = 215, n = n0, up = n0 < 8; const wave = [3, -2, 5, -6, 7, -4, 5, -8, 9, -6, 4, -7, 8, -9, 6, -5]; for (const d of wave) { n = Math.max(1, Math.min(14, n + (up ? d : -d))); plan.push({ n, gap }); gap = Math.max(62, gap * .86); } plan.push({ n: 1, gap: 90 }); }
  const START = 330; let at = START; for (const p of plan) { p.at = at; at += p.gap; } const END = at + 150, BANG = END / 1000;
  T.sfx('unwind', { ticks: plan.map(p => p.at * s), end: END * s, pan: P }); dusk(c, END + 950, '#010a0c');
  let ang = 0, last = 0, hit = -9; const art = paint(c, 'rewind', REWIND, u, END + 1400, t => { const d = Math.max(0, t - last); last = t; ang += d * (2 + 24 * clamp(t / BANG) ** 2.2); return { ang, pulse: Math.exp(-(t - hit) * 7) * (t > hit ? 1 : 0), boom: BANG }; });
  // The hand is laid out anew at every step. Cards that come and go are only there as a glimpse.
  const first = c.own[0], z = c.size || (first ? { w: Math.min(first.r.width, first.r.height * .66), h: first.r.height } : { w: 62 * k, h: 97 * k }), flip = c.y < c.H * .4 ? -1 : 1, room = Math.min(c.W - 24, Math.max(c.wide * 1.35, z.w * 5));
  const layer = document.createElement('section'); layer.className = 'half unwound'; $('fx').append(layer); for (const { e } of c.own) e.style.visibility = 'hidden';
  const known = c.own.map(o => c.face(o)), some = () => (c.open ? `cards/${['prism', 'lightning', 'luck', 'smoke'][Math.floor(R(0, 4))]}-${Math.floor(R(0, 12))}.jpg` : 'cards/back.jpg'), hand = [];
  const mid = Math.max(room / 2 + 8, Math.min(c.W - room / 2 - 8, x)), place = (i, n) => { const o = i - (n - 1) / 2, step = Math.min(z.w * .62, (room - z.w) / Math.max(1, n - 1)); return `translate(${(mid + o * step - z.w / 2).toFixed(1)}px,${(y - z.h / 2 + flip * Math.abs(o) ** 1.6 * Math.min(2, 14 / n)).toFixed(1)}px) rotate(${(flip * o * Math.min(4, 26 / n)).toFixed(2)}deg)`; };
  const make = src => { const e = document.createElement('div'); e.innerHTML = `<img src="${src}" alt="">`; e.style.cssText = `width:${z.w}px;height:${z.h}px`; layer.append(e); return e; };
  for (let i = 0; i < n0; i++) { const e = make(known[i] || some()); e.style.transform = place(i, n0); hand.push(e); }
  const lay = (n, ms) => {
    while (hand.length < n) { const spot = Math.floor(R(0, hand.length + 1)), e = make(some()); e.style.transform = place(spot, n); hand.splice(spot, 0, e); anim(e.firstChild, { opacity: [0, 1], translate: [`0 ${flip * -46 * k}px`, '0 0'], scale: ['1.25', '1'], filter: ['brightness(3) blur(3px)', 'brightness(1)'] }, ms); }
    while (hand.length > n) { const [e] = hand.splice(Math.floor(R(0, hand.length)), 1); anim(e.firstChild, { opacity: [1, 0], translate: ['0 0', `0 ${flip * 40 * k}px`], scale: ['1', '.86'], filter: ['brightness(1)', 'brightness(2.6) blur(3px)'] }, ms * 1.1).onfinish = () => e.remove(); }
    hand.forEach((e, i) => { const was = getComputedStyle(e).transform, to = place(i, n); e.style.transform = to; e.style.zIndex = i; e.animate({ transform: [was, to] }, { duration: ms * .8, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
    // What the hand looked like a moment ago hangs in the air.
    if (ms > 50) { const g = document.createElement('section'); g.className = 'echo'; g.append(...hand.map(e => e.cloneNode(true))); layer.prepend(g); anim(g, { opacity: [.5, 0], translate: ['0 0', `${R(-16, 16) * k}px 0`] }, 330 * s).onfinish = () => g.remove(); }
  };
  const t0 = performance.now(), until = v => wait(Math.max(0, v * s - (performance.now() - t0)));
  await until(START); if (!c.live()) return layer.remove();
  for (const [i, p] of plan.entries()) { hit = (performance.now() - t0) / 1000 / s; lay(p.n, p.gap * s); if (i > 5) T.quake(1 + i * .22, 90); await until(p.at + p.gap); if (!c.live()) return layer.remove(); }
  // One last card trembles, and then time breaks.
  for (const e of hand) anim(e.firstChild, { translate: ['0 0', '-3px 1px', '3px -2px', '-2px 2px', '0 0'], filter: ['brightness(1)', 'brightness(1.6)', 'brightness(5) saturate(.2)'], scale: ['1', '1.12'] }, 150 * s, { easing: 'linear' });
  art?.lift(); await until(END); if (!c.live()) return layer.remove();
  c.gone = true; c.boom?.(); T.quake(15, 560); edge(c, '#2fe6d4', .5); M.shards(x, y, 30, '#e8d3a0', '#1a4a4c', { speed: [180, 1150] }); M.sparks(x, y, 54, '#fff0c4', { speed: [220, 1500], c2: '#2fe0cf', life: [300, 1000] }); drift(c, u, c.own.length ? 34 : 0, '#d9fff6', '#1fa89c');
  layer.textContent = ''; const bits = Array.from({ length: 11 }, () => make(some())); bits.forEach((e, i) => { const w = i / bits.length * TAU + R(-.25, .25), d = R(150, 380) * k; e.style.transform = `translate(${x - z.w / 2}px,${y - z.h / 2}px)`; anim(e.firstChild, { translate: ['0 0', `${Math.cos(w) * d}px ${Math.sin(w) * d}px`], rotate: ['0deg', `${R(-300, 300)}deg`], scale: ['.7', '.3'], opacity: [.95, .8, 0], filter: ['brightness(4) saturate(.3)', 'brightness(1.2) saturate(.6)', 'brightness(.7)'] }, R(520, 800) * s, { easing: 'cubic-bezier(.1,.7,.4,1)' }); });
  await wait(1150 * s); layer.remove();
}
return { slot: { standard, rewind }, warm, kit: { HEAD, FULL, paint, full, unitOf, dusk, drift, shatter, edge, anim, warm } };
};
