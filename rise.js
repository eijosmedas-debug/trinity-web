/* A new rank, right after the score of the game: the old border comes apart like a suit of armour, plate by plate, the metal is drawn
   into a ring of light around the portrait, and the new border is put together out of it and glows. ui.js starts it (FX.rise) with what
   home.js knows: photo, and for the old and the new rank a picture, the hole in it (ring), a name and a tone. */
window.TrinityRise = (T, kit) => {
const { M, wait, $ } = T, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); };

/* A: the middle, U: the radius of the ring. v: how far the metal has turned into light, time since the last plate, how hot the seams are, how much of it is there */
const FORGE = kit.FULL + `
uniform vec4 tone, old;
void main(){
  vec2 p = (spot() - A) / U; float r = length(p), a = atan(p.y, p.x), q = v.x, u = v.y, lr = log(r + .12); vec3 l = vec3(.030, .020, .014) * exp(-r * .28) + tone.rgb * .035 * exp(-r * .5), hot = vec3(1., .52, .16);
  // A dark hall with smoke in it.
  float mist = fbm(p * .7 + vec2(t * .05, -t * .08) + seed); l += mix(old.rgb, tone.rgb, smoothstep(.1, .9, max(q, step(0., u)))) * mist * mist * .10 * exp(-r * .35);
  // The seams get hot.
  float e = r - 1.; l += (hot * exp(-abs(e) * 7.) * .55 + vec3(1., .9, .7) * exp(-e * e * 900.) * .6) * v.z * (.6 + .7 * noise(dir(a) * 6. + t * 2.));
  // What it was made of runs round and round, faster and closer.
  float w = fbm(dir(a + 1.9 * lr + t * 2.6) * 2.4 + vec2(lr * 2.6 + t * 1.5, seed)), w2 = fbm(dir(a - 2.6 * lr + t * 4.2) * 5. - lr * 3.); float band = exp(-abs(e) * mix(1.1, 2.6, q));
  l += tone.rgb * (pow(w, 2.2) * 5.5 + pow(w2, 3.) * 7.) * band * q; l += mix(tone.rgb, vec3(1.), .55) * exp(-e * e * mix(60., 420., q)) * q * (.7 + .8 * w);
  float pull = pow(noise(vec2(a * 9.55, lr * 2.2 + t * 5.)) * noise(vec2(a * 22.3, lr * 3. + t * 7.)), 2.) * 5.; l += tone.rgb * pull * q * smoothstep(1., 1.4, r) * exp(-r * .5) * smoothstep(3.1, 2.7, abs(a));
  if (u >= 0.) {
    float k = exp(-u * 1.5), beat = .5 + .5 * sin(t * 2.1); l += tone.rgb * (exp(-abs(e) * 2.6) * (.50 + .13 * beat + 1.3 * k) + exp(-r * .8) * .16);
    float ray = pow(noise(dir(a + t * .07) * 6. + seed) * noise(dir(a - t * .05) * 15. - seed), 1.7) * 7.; l += mix(tone.rgb, vec3(1., .95, .85), .35) * ray * smoothstep(4.6 * (1. - exp(-u * 5.)), .7, r) * (.20 + 1.2 * k);
    for (int i = 0; i < 2; i++) { float z = u - float(i) * .16; if (z > 0.) { float d = r - 1. - 6.5 * (1. - exp(-z * 2.)); l += (vec3(1., .97, .9) * exp(-d * d * 260. / (1. + z * 6.)) * 1.3 + tone.rgb * exp(-abs(d) * 4.) * step(d, 0.) * .5) * exp(-z * 2.6); } }
    l += vec3(1., .97, .9) * exp(-u * 11.) * exp(-r * .8) * 1.1;
  }
  for (int i = 0; i < 2; i++) { vec2 g = p * (3. + float(i) * 2.) + vec2(sin(t * .3 + float(i)), t * (.3 + .2 * float(i))), c = floor(g), f = fract(g) - .5 - .6 * (vec2(hash(c + seed), hash(c + 5.)) - .5); float h = hash(c + 1.7); l += tone.rgb * step(.72, h) * exp(-dot(f, f) * 260.) * (.4 + .6 * sin(t * 3. + h * 50.)) * (.25 + .75 * max(q, step(0., u))); }
  l = 1. - exp(-l * 1.4); color = vec4(l * v.w, v.w);
}`;

/* The border cut into plates: the crest on top is one of its own, the rest are pieces of a ring, an inner one and an outer one. In the picture's own px. */
function cut(b) {
  const [x, y, d, w, h] = b.ring, r = d / 2, list = [], at = (a, q) => [x + Math.sin(a) * q, y - Math.cos(a) * q], arc = (a0, a1, r0, r1) => { const l = []; for (let i = 0; i <= 5; i++) l.push(at(a0 + (a1 - a0) * i / 5, r1)); for (let i = 5; i >= 0; i--) l.push(at(a0 + (a1 - a0) * i / 5, r0)); return l; };
  const add = (a0, a1, r0, r1, crest) => { const mid = (a0 + a1) / 2, c = at(mid, Math.min(r1, r * 1.22) * .5 + r0 * .5); list.push({ pts: arc(a0, a1, r0, r1), a: mid, c, crest }); }, far = Math.hypot(w, h) * .62, seam = r * 1.13;
  const outer = [.36, .84, 1.24, 1.92, 2.42, 2.92, 3.363, 3.863, 4.363, 5.043, 5.443, 5.923]; add(-.36, .36, r * .9, far, true); outer.forEach((a, i) => { if (i < outer.length - 1) add(a, outer[i + 1], seam, far); });
  for (let i = 0; i < 7; i++) add(.36 + i * (TAU - .72) / 7, .36 + (i + 1) * (TAU - .72) / 7, r * .9, seam + .4);
  return list.sort((p, q) => (p.crest ? 9 : p.a) - (q.crest ? 9 : q.a));
}
/* The plates of a border around the middle (cx, cy), the hole D px wide. */
function plates(stage, b, cx, cy, D) {
  const [x, y, d, w, h] = b.ring, k = D / d * 1.0, box = document.createElement('div'); box.className = 'rise-set'; box.style.cssText = `left:${cx - x * k}px;top:${cy - y * k}px;width:${w * k}px;height:${h * k}px`; stage.append(box);
  return { box, list: cut(b).map(p => {
    const e = document.createElement('i'), clip = `polygon(${p.pts.map(([a, c]) => `${(a / w * 100).toFixed(2)}% ${(c / h * 100).toFixed(2)}%`).join(',')})`; e.style.transformOrigin = `${p.c[0] * k}px ${p.c[1] * k}px`;
    e.innerHTML = [3, 2, 1, 0].map(z => `<img src="${b.src}" alt="" style="clip-path:${clip};transform:translateZ(${-z * 2.2}px)${z ? ';filter:brightness(.34)' : ''}">`).join(''); box.append(e);
    return { ...p, e, x: cx + (p.c[0] - x) * k, y: cy + (p.c[1] - y) * k, ux: Math.sin(p.a), uy: -Math.cos(p.a) };
  }) };
}
const seams = (list, b, k) => `<svg viewBox="0 0 ${b.ring[3]} ${b.ring[4]}">${list.map(p => `<path pathLength="1" d="M${p.pts.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}Z"/>`).join('')}</svg>`;

async function rise(o) {
  const W = innerWidth, H = innerHeight, tall = W < H, D = Math.min(H * .27, W * .40, 250), cx = W / 2, cy = H * (tall ? .38 : .40), U = D * .575, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = document.createElement('div'); let over = false, gone = false, t0 = performance.now(), jump = 0; stage.id = 'rise'; stage.setAttribute('role', 'dialog'); stage.setAttribute('aria-label', `New rank: ${o.to.name}`); stage.style.setProperty('--tone', o.to.tone);
  stage.innerHTML = `<div class="rise-face" style="left:${cx}px;top:${cy}px;width:${D * 1.03}px"><img src="${o.photo}" alt=""></div><div class="rise-text" style="top:${cy + D * .92}px"><small>New rank</small><h2>${o.to.name}</h2><p>${o.from.name}<b></b>${o.to.name}</p><button type="button" class="gold">Continue</button></div>`;
  document.body.append(stage); document.body.classList.add('theatre');
  const live = () => !gone, go = stage.querySelector('button'), text = stage.querySelector('.rise-text'), rgb = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 1.6), tone = [...rgb(o.to.tone), 1], old = [...rgb(o.from.tone), 1];
  await Promise.all([o.photo, o.from.src, o.to.src].map(s => { const i = new Image; i.src = s; return i.decode().catch(() => {}); }));
  const HOT = 700, POP = 1250, GAP = 62, AWAY = 2650, CALL = 3500, SET = 4650, STEP = 84, N = 19, LAST = SET + N * STEP + 260, c = { W, H, T: 1, live, lay: b => stage.prepend(b) };
  const end = async () => { if (gone) return; gone = true; go.disabled = true; await stage.animate({ opacity: [1, 0] }, { duration: still ? 0 : 380, fill: 'forwards' }).finished.catch(() => {}); stage.remove(); document.body.classList.remove('theatre'); M.clear?.(); };
  const finish = () => { if (over) return; over = true; text.classList.add('on'); setTimeout(() => go.focus({ preventScroll: true }), 60); };
  const done = new Promise(ok => { const key = e => { if (e.key === 'Escape' && over) leave(); }, leave = () => { removeEventListener('keydown', key); end().then(ok); }; go.onclick = leave; addEventListener('keydown', key); });
  t0 = performance.now(); const now = () => (performance.now() - t0) / 1000;
  if (still) { plates(stage, o.to, cx, cy, D); T.sfx('laurels', {}); finish(); return done; }
  const first = plates(stage, o.from, cx, cy, D), glow = document.createElement('div'); glow.className = 'rise-seams'; glow.style.cssText = `-webkit-mask-image:url(${new URL(o.from.src, location.href)});mask-image:url(${new URL(o.from.src, location.href)});-webkit-mask-size:100% 100%;mask-size:100% 100%`; glow.innerHTML = seams(first.list, o.from); first.box.append(glow);
  kit.full(c, 'forge', FORGE, U, 1e9, () => { const ms = now() * 1000; return { A: [cx, cy], v: [soft((ms - POP - 700) / 1500) * (1 - soft((ms - LAST + 200) / 500)), (ms - LAST) / 1000, soft((ms - HOT) / 500) * (1 - soft((ms - AWAY) / 500)), soft(ms / 420)], tone, old }; }, 'under');
  const pan = x => T.panOf(x); T.sfx('rise', { hot: HOT, pops: first.list.map((p, i) => [POP + i * GAP, pan(p.x)]), away: AWAY, call: CALL, sets: Array.from({ length: N }, (_, i) => SET + i * STEP), last: LAST });
  stage.animate({ opacity: [0, 1] }, 420); first.box.animate({ transform: ['scale(.7)', 'scale(1.04)', 'none'] }, { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' }); const face = stage.querySelector('.rise-face'); face.animate({ transform: ['translate(-50%,-50%) scale(.7)', 'translate(-50%,-50%) scale(1.04)', 'translate(-50%,-50%)'] }, { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' });
  const till = async ms => { const d = ms - now() * 1000; if (d > 0) await wait(d); return !gone; };
  // Light runs along every seam.
  if (!await till(HOT)) return done; glow.classList.add('on'); first.box.animate({ transform: ['none', 'translate(1.5px,-1px)', 'translate(-1.5px,1px)', 'none'] }, { duration: 90, iterations: 7 });
  // One plate after the other is let go.
  if (!await till(POP)) return done; glow.animate({ opacity: [1, 0] }, { duration: 900, delay: 300, fill: 'forwards' });
  first.list.forEach((p, i) => {
    const out = U * R(.26, .4), tilt = R(-34, 34), side = p.crest ? 0 : Math.sign(p.ux) || 1; p.near = `translate3d(${p.ux * out}px,${p.uy * out}px,${R(40, 120)}px) rotateY(${side * R(20, 48)}deg) rotateX(${tilt}deg) rotateZ(${R(-12, 12)}deg)`;
    p.e.animate({ transform: ['none', `translate3d(${p.ux * 7}px,${p.uy * 7}px,14px)`, p.near], filter: ['brightness(1)', 'brightness(2.6) sepia(.4)', 'brightness(1.15)'], offset: [0, .28, 1] }, { duration: 520, delay: i * GAP, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' });
    setTimeout(() => { if (gone) return; M.sparks(p.x, p.y, 9, '#ffd9a0', { way: Math.atan2(p.uy, p.ux), wide: 1.1, speed: [90, 520], c2: '#ff7a2a' }); M.cast?.({ k: 'smoke', x: p.x, y: p.y, vx: p.ux * 60, vy: p.uy * 60 - 20, drag: 2, w: U * .5, s0: .3, s1: 1.4, life: 700, c: '#c9b8a4', c2: '#3a2c22', a: .3, in: .05, out: .7 }); }, i * GAP + 60);
  });
  // They drift away, turn over, and go to pieces: the metal streams back as light.
  if (!await till(AWAY)) return done;
  first.list.forEach((p, i) => {
    const far = U * R(1.5, 2.5), a = p.a + R(.5, 1.1), x = Math.sin(a) * far, y = -Math.cos(a) * far, z = R(-200, 260);
    p.e.animate([{ transform: p.near, opacity: 1, filter: 'brightness(1.15)' }, { offset: .7, opacity: 1, filter: `brightness(2.2) drop-shadow(0 0 8px ${o.from.tone})` }, { transform: `translate3d(${x}px,${y}px,${z}px) rotateX(${R(-260, 260)}deg) rotateY(${R(-300, 300)}deg) rotateZ(${R(-120, 120)}deg) scale(.55)`, opacity: 0, filter: 'brightness(6)' }], { duration: 1050, delay: i * 22, easing: 'cubic-bezier(.45,0,.7,.6)', fill: 'forwards' });
    setTimeout(() => { if (gone) return; const X = cx + x, Y = cy + y; M.flash(X, Y, U * .55, o.from.tone, { life: 260 });
      for (let k = 0; k < 9; k++) { const b = a + R(1.2, 2.6); M.cast?.({ k: 'spark', from: { x: X + R(-14, 14), y: Y + R(-14, 14) }, via: { x: cx + Math.sin(b) * U * 1.7, y: cy - Math.cos(b) * U * 1.7 }, goal: { x: cx + Math.sin(b + .9) * U, y: cy - Math.cos(b + .9) * U }, face: 1, w: R(16, 40), h: 3, life: R(620, 1050), delay: R(0, 140), c: k % 3 ? o.to.tone : '#fff3d8', a: .95, in: .1, out: .2 }); } }, 900 + i * 22);
  });
  face.animate({ filter: ['brightness(1)', 'brightness(1.5)', 'brightness(1)'], transform: ['translate(-50%,-50%)', 'translate(-50%,-50%) scale(.965)', 'translate(-50%,-50%)'] }, { duration: 2300, easing: 'ease-in-out' });
  // The new one is called from every side, stands around the portrait in pieces, and is put together, with the crest last.
  if (!await till(CALL)) return done; first.box.style.pointerEvents = 'none'; const next = plates(stage, o.to, cx, cy, D); stage.append(text);
  next.list.forEach((p, i) => {
    const out = U * (p.crest ? .85 : R(.42, .62)), a = p.a - R(.8, 1.6), far = Math.max(W, H) * R(.5, .75), hover = `translate3d(${p.ux * out}px,${p.uy * out}px,${R(90, 200)}px) rotateY(${(Math.sign(p.ux) || 1) * R(24, 60)}deg) rotateX(${p.crest ? 38 : R(-40, 40)}deg) rotateZ(${R(-16, 16)}deg)`;
    p.e.animate([{ transform: `translate3d(${Math.sin(a) * far}px,${-Math.cos(a) * far}px,${R(100, 420)}px) rotateX(${R(-300, 300)}deg) rotateY(${R(-300, 300)}deg)`, opacity: 0 }, { offset: .2, opacity: 1 }, { transform: hover, opacity: 1 }], { duration: 1000, delay: i * 14, easing: 'cubic-bezier(.15,.7,.25,1)', fill: 'both' });
    const at = (p.crest ? LAST : SET + i * STEP) - CALL, dive = p.crest ? 250 : 170;
    setTimeout(() => { if (gone) return; p.e.animate([{ transform: hover, filter: `brightness(1.6) drop-shadow(0 0 7px ${o.to.tone})`, easing: 'cubic-bezier(.6,0,1,.7)' }, { offset: .62, transform: 'none', filter: 'brightness(3.4)' }, { offset: .75, transform: `translate3d(${p.ux * 3}px,${p.uy * 3}px,0)`, filter: 'brightness(1.8)' }, { transform: 'none', filter: 'brightness(1)' }], { duration: dive / .62, fill: 'forwards' }); }, at - dive);
    setTimeout(() => { if (gone) return; M.sparks(p.x, p.y, p.crest ? 46 : 12, '#fff0cc', { way: Math.atan2(p.uy, p.ux), wide: p.crest ? 3.2 : 1.3, speed: [120, p.crest ? 1200 : 620], c2: o.to.tone }); M.flash(p.x, p.y, U * (p.crest ? 2.6 : .6), o.to.tone, { life: p.crest ? 420 : 200 }); face.animate({ transform: ['translate(-50%,-50%)', `translate(calc(-50% - ${p.ux * 3}px),calc(-50% - ${p.uy * 3}px))`, 'translate(-50%,-50%)'] }, 140); }, at);
  });
  if (!await till(LAST)) return done; T.quake(12, 520); stage.animate({ transform: ['none', 'translate(5px,-4px)', 'translate(-4px,4px)', 'translate(2px,-1px)', 'none'] }, 420);
  M.cast?.({ k: 'ring', x: cx, y: cy, w: U * 9, s0: .12, s1: 1, pow: 3, life: 1000, c: o.to.tone, a: .9, in: 0, out: .8 }); M.spray?.(60, { k: 'spark', x: cx, y: cy, face: 1, size: [12, 34], h: 3, speed: [200, 1100], drag: 1.6, g: 240, life: [700, 1700], c: o.to.tone, a: .95, in: 0, out: .6 }); first.box.remove(); next.box.classList.add('lit');
  face.animate({ transform: ['translate(-50%,-50%)', 'translate(-50%,-50%) scale(1.05)', 'translate(-50%,-50%)'], filter: ['brightness(2.4)', 'brightness(1)'] }, { duration: 620, easing: 'ease-out' }); next.box.animate({ transform: ['none', 'scale(1.05)', 'none'] }, { duration: 620, easing: 'ease-out' });
  if (await till(LAST + 260)) finish();
  // As long as they look at it, light keeps coming off the new border.
  const embers = setInterval(() => { if (gone) return clearInterval(embers); if (document.hidden) return; for (let i = 0; i < 3; i++) { const a = R(0, TAU), x = cx + Math.sin(a) * U * 1.08, y = cy - Math.cos(a) * U * 1.08; M.cast?.({ k: 'spark', x, y, vx: Math.sin(a) * R(10, 50), vy: -Math.cos(a) * R(10, 50) - 30, w: R(4, 8), h: R(4, 8), life: R(900, 1900), c: Math.random() < .3 ? '#fff6e0' : o.to.tone, a: .9, in: .15, out: .6 }); } }, 130);
  return done;
}
return { rise, warm: () => kit.warm('forge', FORGE) };
};
