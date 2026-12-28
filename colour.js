/* The table after a 4: designs from the store that lie in the colour chosen, for as long as it counts. effects.js gives
   them out as the slot 'four'. Each is a fragment program that moves slowly and stays dark enough to read the cards on.
   In every program: q is the place on the table in pixels, p the same around the turn token with the short side as 1. */
window.TrinityColour = T => {
const LIGHT = { prism: [1, .52, .13], lightning: [.36, .74, 1], luck: [.24, .82, .38], smoke: [1, .24, .44] };
const START = `uniform vec2 mid; uniform vec3 tone; uniform float born;
  float foam(vec3 p){ return noise(p) * .54 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .18; }
  float h1(float a){ return hash(vec3(a, a * 1.7 + 3., 5.)); } float h2(vec2 a){ return hash(vec3(a, 11.)); }
  vec3 paint(vec2 q, vec2 p, float r);
  void main(){ vec2 q = vec2(gl_FragCoord.x / k, size.y - gl_FragCoord.y / k); float unit = min(size.x, size.y); vec2 p = (q - mid) / unit; vec3 c = paint(q, p, length(p));
    vec2 v = q / size - .5; c *= 1. - .55 * smoothstep(.18, .62, dot(v, v) * 1.5); gl_FragColor = vec4(min(c, vec3(1.)), 1.); }`;
const PROGRAMS = {
  silk: `float rise(vec2 p){ float a = foam(vec3(p * 1.25, time * .05)), w = p.x * 7.5 + p.y * 5.2 + a * 11. + time * .16, v = p.x * 3.4 - p.y * 7.6 + a * 9. - time * .11; return (sin(w) + .38 * sin(w * 2. + 1.3)) * .55 + (sin(v) + .3 * sin(v * 2. + .6)) * .42; }
    vec3 paint(vec2 q, vec2 p, float r){ float h = rise(p), e = .012; vec2 n = vec2(rise(p + vec2(e, 0.)) - h, rise(p + vec2(0., e)) - h) / e; float l = dot(normalize(vec3(-n * .11, 1.)), normalize(vec3(-.5, -.62, .6))), sheen = pow(max(0., l), 26.);
      float thread = .94 + .06 * sin(q.x * 2.2 + q.y * 2.2); return tone * (.035 + .30 * max(0., l) * max(0., l) + .035 * h) * thread + mix(tone, vec3(1.), .5) * sheen * .34; }`,
  hall: `vec3 paint(vec2 q, vec2 p, float r){ vec2 g = p * 4.6; float row = floor(g.y * 4.), d = 2., a = 0.; vec2 id = vec2(0.);
      for (int i = 2; i >= -1; i--) { float y = row + float(i), off = .5 * mod(y, 2.); vec2 c = vec2(floor(g.x - off + .5) + off, y * .25); float e = length(g - c) / .5; if (e < 1. && d > 1.) { d = e; a = atan(g.x - c.x, c.y - g.y); id = vec2(c.x, y); } }
      float px = 9.2 / min(size.x, size.y) / 1., glow = foam(vec3(id * .35, time * .22)), wave = pow(.5 + .5 * sin(length(id * vec2(1., .25)) * 1.5 - time * 1.1), 5.);
      float line = 0.; for (int i = 1; i < 5; i++) { float at = .22 + float(i) * .185; line = max(line, (1. - smoothstep(px * .7, px * 2.2, abs(d - at))) * (i == 4 ? 1. : .55)); }
      float ray = (1. - smoothstep(.0, px * 2.4 / max(d, .2), abs(fract(a * 3.5 / 3.14159 * 2. + .5) - .5) * .45)) * step(.40, d) * step(d, .77) * .6;
      vec3 gold = mix(vec3(1., .78, .42), tone, .25); return tone * (.07 + .13 * glow + .15 * wave) * (1.25 - .75 * d) + gold * max(line, ray) * (.20 + .22 * glow + .5 * wave); }`,
  aurora: `vec3 paint(vec2 q, vec2 p, float r){ vec2 s = q / size; float unit = min(size.x, size.y); vec3 c = mix(vec3(.012, .016, .045), tone * .07, s.y * .8);
      vec2 g = q / 26.; float h = h2(floor(g)); vec2 at = vec2(h1(h * 91.), h1(h * 47.)) - .5; float star = step(.80, h) * exp(-dot(fract(g) - .5 - at * .7, fract(g) - .5 - at * .7) * 190.) * (.5 + .5 * sin(time * (1. + h * 3.) + h * 60.)); c += vec3(.85, .92, 1.) * star * .8;
      vec3 side = mix(tone.brg, vec3(.55, .35, 1.), .45);
      for (int i = 0; i < 4; i++) { float f = float(i), x = q.x / unit * (1. + f * .13) + f * 3.7, sway = foam(vec3(x * .75, time * .07 + f, f)) - .5, base = .40 + f * .165 + sway * .52 + .05 * sin(x * 3.1 + time * .24 + f), up = base - s.y; float fold = foam(vec3(x * 2.4 + sway * 5., f * 7., time * .16)), ray = .45 + .75 * noise(vec3((x + sway * 1.1) * 34., f * 3., time * .5));
        float body = smoothstep(-.012, .02, up) * exp(-max(up, 0.) * (4.2 + 3. * fold)) * ray * smoothstep(.2, .75, fold + .12); c += (mix(tone, side, clamp(up * 2.7, 0., 1.)) + vec3(.25) * exp(-abs(up) * 60.)) * body * (.60 - f * .07); }
      return c; }`,
  // Four Realms: one of its own for every colour.
  'realms-smoke': `vec3 paint(vec2 q, vec2 p, float r){ vec2 w = p * 1.6 + vec2(0., time * .10); float a = foam(vec3(w * 1.2, time * .08)), b = foam(vec3(w * 1.4 + a * 2.4 + vec2(3., 1.), time * .10)), d = foam(vec3(w * 1.7 + b * 3. - vec2(time * .03, 0.), 4. + time * .07));
      float curl = smoothstep(.28, .75, d), vein = pow(1. - abs(2. * foam(vec3(p * 2.6 + b * 1.4, 9.)) - 1.), 9.), heat = smoothstep(.45, 1.15, r + .25 * a) * (.5 + .5 * sin(time * .7 + a * 9.));
      vec3 c = mix(vec3(.030, .010, .018), tone * vec3(.40, .5, .62), curl * curl * (.5 + .5 * b)) + vec3(.16, .10, .13) * smoothstep(.55, .85, b) * curl; c += vec3(1., .33, .10) * vein * (.10 + .55 * heat) * (1.1 - curl * .6);
      for (int i = 0; i < 3; i++) { float f = float(i), z = 60. + f * 34.; vec2 g = (q + vec2(sin(q.y * .012 + time * .7 + f) * 22., time * (46. + f * 26.))) / z, id = floor(g); float h = h2(id + f * 50.); vec2 o = fract(g) - .5 - (vec2(h1(h * 31.), h1(h * 77.)) - .5) * .7; float on = step(.72, h) * (.35 + .65 * sin(time * (2. + h * 5.) + h * 40.) * .5 + .3); c += vec3(1., .5, .22) * exp(-dot(o, o) * z * z / 5.5) * on * 1.1 + tone * exp(-dot(o, o) * z * z / 90.) * on * .16; }
      return c; }`,
  'realms-prism': `vec3 hue(float h){ return clamp(abs(fract(h + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.); }
    vec4 facet(vec2 p, float z, float w){ p *= z; vec2 s = vec2(p.x - p.y * .57735, p.y * 1.1547), i = floor(s), f = fract(s); float up = step(1., f.x + f.y); vec3 b = up > .5 ? vec3(1. - f.x, 1. - f.y, f.x + f.y - 1.) : vec3(f, 1. - f.x - f.y); vec2 id = i + up * .5; float edge = min(b.x, min(b.y, b.z)); return vec4(h2(id + w), edge, h2(id + w + 17.), dot(b, vec3(.2, .6, 1.))); }
    vec3 paint(vec2 q, vec2 p, float r){ vec2 bend = p + (foam(vec3(p * 1.5, 2.)) - .5) * .12; vec4 f = facet(bend, 5.2, 0.), g = facet(bend * mat2(.8, .6, -.6, .8) + 3., 2.1, 40.); float a = atan(p.y, p.x), lit = pow(.5 + .5 * sin(f.x * 40. + time * (.35 + f.z * .5)), 3.), big = pow(.5 + .5 * sin(g.x * 30. + time * .3), 2.);
      vec3 c = tone * (.05 + .16 * f.w * f.z + .12 * big * g.w) + mix(tone, vec3(1., .86, .6), .5) * lit * .16 * f.w; c += vec3(1., .8, .5) * (1. - smoothstep(.0, .035, f.y)) * (.10 + .35 * lit) + vec3(1., .7, .35) * (1. - smoothstep(0., .022, g.y)) * .22;
      float slip = (f.x - .5) * .16 + (g.x - .5) * .22, fan = a + slip + time * .045;
      for (int i = 0; i < 3; i++) { float at = float(i) * 2.0944 + .52, d = mod(fan - at + 3.14159, 6.28318) - 3.14159, wide = .30; float in_ = smoothstep(wide, wide * .75, abs(d)); c += hue(.03 + (d / wide * .5 + .5) * .74) * in_ * (.10 + .20 * f.z) * smoothstep(.10, .34, r) * exp(-r * .55); }
      return c + vec3(1., .85, .6) * exp(-r * 7.) * .22; }`,
  'realms-lightning': `float bolt(vec2 p, float seed, float grow){ float x = (h1(seed) - .5) * 2.2, y = p.y + .62, bend = (noise(vec3(y * 3.2, seed * 7., 0.)) - .5) * .62 + (noise(vec3(y * 11., seed * 9., 2.)) - .5) * .16 + (noise(vec3(y * 34., seed * 5., 4.)) - .5) * .045, d = abs(p.x - x - bend); float glow = (.0030 / (d + .0016) + .020 / (d + .05) * .55) * step(y, grow * 1.9);
      float y0 = .25 + h1(seed + 3.) * .35, way = h1(seed + 5.) > .5 ? 1. : -1., b2 = (noise(vec3(y0 * 3.2, seed * 7., 0.)) - .5) * .62 + x + way * (y - y0) * .75 + (noise(vec3(y * 14., seed, 8.)) - .5) * .13, e = abs(p.x - b2); glow += .0016 / (e + .0016) * step(y0, y) * smoothstep(y0 + .55, y0, y) * step(y, grow * 1.9); return glow; }
    vec3 paint(vec2 q, vec2 p, float r){ vec2 w = p * vec2(1.3, 1.9) + vec2(time * .05, 0.); float a = foam(vec3(w * 1.3, time * .05)), b = foam(vec3(w * 1.8 + a * 2.1, 3. + time * .06)), c1 = smoothstep(.25, .8, b); vec3 c = mix(vec3(.008, .014, .035), vec3(.085, .135, .22), c1 * (.35 + .65 * a)), l = vec3(.62, .82, 1.);
      for (int i = 0; i < 3; i++) { float f = float(i), span = 2.3 + f * .9, t = time / span + f * .37, no = floor(t), u = fract(t) * span, seed = no * 3.1 + f * 17.; float on = u < .55 ? (u < .07 ? 1. : step(.12, u) * exp(-(u - .12) * 7.) * (.7 + .3 * sin(u * 90.))) : 0.; if (on > .01) { c += mix(tone, vec3(1.), .62) * min(bolt(p, seed, min(1., u / .06)), 1.6) * on * .75; float x = (h1(seed) - .5) * 2.2; c += l * c1 * a * on * .55 * exp(-abs(p.x - x) * 1.5); } }
      float rain = pow(noise(vec3(q.x * .33 + q.y * .06, q.y * .012 - time * 5.5, 6.)), 9.); return c + l * rain * .22 + tone * pow(1. - abs(2. * foam(vec3(p * 3.1 + a, time * .25)) - 1.), 16.) * .22; }`,
  'realms-luck': `float leaf(vec2 p){ float d = 9., a = atan(p.y, p.x); a = mod(a, 1.5708) - .7854; p = length(p) * vec2(cos(a), abs(sin(a))); vec2 h = p - vec2(.46, .0); d = length(vec2(h.x * .92, h.y - .20)) - .245; d = min(d, max(p.y - p.x * .72, p.x - .5)); return d; }
    vec3 paint(vec2 q, vec2 p, float r){ float a = foam(vec3(p * 2.2, 1.)), b = foam(vec3(p * 5. + a * 2., 4.)); vec3 c = mix(vec3(.010, .030, .014), vec3(.035, .115, .045), a * b * 2.1); float shaft = pow(foam(vec3((p.x + p.y * .5) * 2.6, time * .07, 3.)), 3.) * (1.1 - q.y / size.y); c += vec3(.55, .9, .35) * shaft * .34;
      float far = born * .55 - .05, twist = a * 1.6 + r * 1.3, an = atan(p.y, p.x) + (twist - 1.2) * .55, root = 0.; for (int i = 0; i < 2; i++) { float f = float(i), n = 7. + f * 6., s = an / 6.28318 * n + f * .4 + (noise(vec3(p * (5. + f * 6.), f + 2.)) - .5) * (.9 + f * .5), d = abs(fract(s) - .5) / n * 6.28318 * r, w = (.017 - f * .006) * smoothstep(1.7, .1, r) + .002; root = max(root, (1. - smoothstep(w * .5, w, d)) * (1. - f * .3)); }
      root *= smoothstep(.09, .16, r) * smoothstep(far, far - .16, r); float pulse = pow(.5 + .5 * sin(r * 9. - time * 1.5), 6.); c = mix(c, vec3(.085, .058, .030) * (.7 + b), root * .85) + tone * root * (.10 + .42 * pulse); c += vec3(.7, 1., .5) * exp(-pow((r - far) * 14., 2.)) * root * .8;
      for (int i = 0; i < 2; i++) { float f = float(i), z = 4.2 + f * 2.7; vec2 g = p * z + f * 3.3, id = floor(g); float h = h2(id + f * 20.), grown = clamp((far - length((id + .5 - f * 3.3) / z)) * 3.2, 0., 1.); if (h > .52 && grown > 0.) { float t = h * 20. + sin(time * .5 + h * 30.) * .12, big = (.30 + .16 * h1(h * 9.)) * grown * (1.6 - .6 * grown); vec2 o = (fract(g) - .5 - (vec2(h1(h * 3.), h1(h * 5.)) - .5) * .25) / big; o = mat2(cos(t), -sin(t), sin(t), cos(t)) * o; float d = leaf(o), in_ = 1. - smoothstep(-.02, .03, d); vec3 l = mix(vec3(.03, .16, .06), tone * .5, .35 + .65 * h1(h * 13.)) * (.55 + .7 * smoothstep(.1, .75, length(o))) ; l += vec3(.6, 1., .55) * (1. - smoothstep(.0, .05, abs(d + .055))) * .16; c = mix(c, l * (.75 - f * .28), in_ * .95); c += tone * exp(-max(d, 0.) * 9.) * (1. - in_) * .035; } }
      for (int i = 0; i < 2; i++) { float f = float(i), z = 92. + f * 40.; vec2 g = (q + vec2(sin(time * .5 + q.y * .01) * 16., -time * (6. + f * 5.) + cos(time * .4) * 12.)) / z, id = floor(g); float h = h2(id + f * 70.); vec2 o = fract(g) - .5 - (vec2(h1(h * 31.), h1(h * 77.)) - .5) * .6; float on = step(.62, h) * pow(.5 + .5 * sin(time * (1. + h * 1.6) + h * 50.), 3.); c += vec3(.95, 1., .55) * (exp(-dot(o, o) * z * z / 5.) + .28 * exp(-dot(o, o) * z * z / 120.)) * on; }
      return c; }`,
};
const of = (id, suit) => (id === 'realms' ? 'realms-' + suit : id), FINE = { hall: 1.4, 'realms-prism': 1.2, 'realms-luck': 1.2 };
/* Puts the design into box and keeps it moving. Gives a function that takes it away again. */
function lay(id, box, { W, H, x, y, suit }) {
  const key = of(id, suit), g = window.TrinityVeil?.screen(W, H, START + PROGRAMS[key], null, Math.min(FINE[key] || .85, devicePixelRatio || 1) * (W * H > 2.4e6 ? .75 : 1)); if (!g) return () => {};
  const t0 = performance.now(), seed = Math.random() * 300 + 20; let on = true, last = -99; box.append(g.canvas); g.canvas.className = 'design';
  requestAnimationFrame(function go(now) { if (!on || !g.canvas.isConnected) { on = false; return g.free(); } if (now - last > 30) { last = now; const born = Math.max(0, now - t0) / 1000; g.draw({ time: seed + born, born, mid: [x, y], tone: LIGHT[suit] }); } requestAnimationFrame(go); });
  return () => { on = false; g.canvas.remove(); };
}
/* All that may be needed, one after another, so that the graphics card is ready when the 4 comes. */
async function ready(id, suits = Object.keys(LIGHT)) { for (const key of new Set(id ? suits.map(s => of(id, s)) : [])) await window.TrinityVeil?.ready(START + PROGRAMS[key]); }
const slot = {}; for (const id of ['silk', 'hall', 'aurora', 'realms']) slot[id] = (box, o) => lay(id, box, o);
return { slot, ready, LIGHT };
};
