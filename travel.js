/* From the score of one game to the start of the next: Scorched Earth, which comes with the game, what can be worn instead
   of it from the store (The Whirl is in ui.js), and the page that turns when a match in Mayhem is over. effects.js gives them out as the slot 'next'.

   What each gets (c): W, H: the screen. k: smaller on a phone. T: how slow the game runs. box: a layer over everything,
   to draw in. lay(): puts the new table underneath; call it while the screen is covered. live(): still wanted?
   smash(canvas): breaks a picture of the screen like glass and lays the new table underneath by itself. */
window.TrinityTravel = T => {
const { M, wait, sfx } = T, R = (a, b) => a + Math.random() * (b - a), mix = (a, b, q) => a + (b - a) * q, cl = q => Math.max(0, Math.min(1, q)), soft = q => { q = cl(q); return q * q * (3 - 2 * q); };
const veil = () => window.TrinityVeil;
/* Calls f(time in ms since the start) on every frame for ms. */
const run = (c, ms, f) => new Promise(done => { const t0 = performance.now(); requestAnimationFrame(function go(now) { if (!c.live()) return done(); const t = Math.max(0, now - t0); f(Math.min(t, ms)); if (t < ms) requestAnimationFrame(go); else done(); }); });
const sheet = c => { const e = document.createElement('canvas'), d = Math.min(1.5, devicePixelRatio || 1); e.width = c.W * d; e.height = c.H * d; const x = e.getContext('2d'); x.scale(d, d); c.box.append(e); return x; };
const settle = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
/* The sign of the game, drawn in one colour. */
const mark = (x, cx, cy, r, tone) => { const m = T.mark?.(); if (!m) return; x.save(); x.translate(cx, cy); x.scale(r / 47, r / 47); x.strokeStyle = x.fillStyle = tone; for (const [q, w] of m.RINGS) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, q, 0, 7); x.stroke(); } x.lineWidth = 3; x.stroke(new Path2D(m.TRI)); for (const [a, b] of m.ORBS) { x.beginPath(); x.arc(a, b, 11.4, 0, 7); x.fill(); } x.restore(); };
const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i, () => null); };

/* A whirlpool starts in the middle, a wave washes over the screen, and the weight of the deep sea cracks it like glass. */
const TIDE = `
  uniform float pool, wave, deep, calm;
  float foam(vec3 p){ return noise(p) * .54 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 3.) * .18; }
  float net(vec2 p, float t){ float a = foam(vec3(p, t)), b = foam(vec3(p * 1.7 + 9., t * 1.3)); return pow(1. - abs(a - b) * 2.4, 9.); }
  void main(){
    vec2 q = vec2(gl_FragCoord.x / k, size.y - gl_FragCoord.y / k), p = q - size * .5; float unit = min(size.x, size.y), d = length(p) + .5, a = atan(p.y, p.x), v = q.y / size.y;
    // the whirlpool
    float x = d / max(pool, 1.) + (foam(vec3(cos(a) * 2., sin(a) * 2., time * 1.4)) - .5) * .22, spin = a + 4.2 * log(x + .12) + time * 3.4;
    float arms = foam(vec3(cos(spin) * 2.4, sin(spin) * 2.4, log(x + .1) * 2.6 - time * .6)), streak = pow(1. - abs(2. * foam(vec3(cos(spin) * 5.5, sin(spin) * 5.5, x * 2.)) - 1.), 6.);
    vec3 pc = mix(vec3(.004, .05, .09), vec3(.03, .34, .42), smoothstep(.05, .95, x) * (.5 + .7 * arms)); pc += vec3(.75, .95, .95) * streak * (.25 + .75 * smoothstep(.15, .9, x)) * .8 + vec3(.9, 1., 1.) * smoothstep(.62, .86, arms) * .55; pc *= smoothstep(-.05, .34, x);
    float lip = exp(-pow((x - .97) * 11., 2.)), pa = 1. - smoothstep(.96, 1.04, x); pc += vec3(.85, .98, 1.) * lip * (.5 + .7 * arms);
    // the wave, from the left, with a crest that curls over
    float rag = sin(q.y * .0085 + time * 1.7) * 52. + (foam(vec3(q.y * .012, time * .9, 2.)) - .5) * 190. + (foam(vec3(q * .035, time * 2.)) - .5) * 60., s = wave * (size.x + 420.) - 210. + rag - q.x, wa = smoothstep(0., 7., s);
    float crest = smoothstep(0., 16., s) * (1. - smoothstep(30., 190., s)), curl = foam(vec3(s * .02 - time * 1.2, q.y * .013, time));
    // under water: light from above, and its net on everything
    float net1 = net(q * .0062 + vec2(time * .05, 0.), time * .42), ray = pow(foam(vec3((q.x + q.y * .42) * .006, time * .16, 5.)), 2.2) * (1. - v) * 1.5;
    vec3 sea = mix(vec3(.07, .50, .60), vec3(.006, .085, .19), pow(v, .72)); sea = mix(sea, sea * .72, deep); sea += vec3(.45, .95, .9) * net1 * (.32 * (1. - v) + .07) + vec3(.55, .95, .95) * ray * .55;
    sea *= 1. - .4 * smoothstep(.35, .95, d / length(size) * 2.);
    vec3 wc = sea + vec3(.16, .52, .52) * crest * .8 + vec3(.92, 1., 1.) * crest * smoothstep(.42, .7, curl) * 1.1 + vec3(1.) * exp(-pow((s - 6.) / 9., 2.)) * .8;
    vec3 c = mix(pc * max(pa, lip), wc, wa); float alpha = max(max(pa, lip * .9) * (1. - wa), wa);
    gl_FragColor = vec4(min(c, vec3(1.)) , 1.) * vec4(vec3(mix(1., 1., alpha)), alpha);
  }`;
async function maelstrom(c) {
  const g = veil()?.screen(c.W, c.H, TIDE), { T: s, W, H, k } = c; if (!g) return;
  const POOL = 1500 * s, WAVE = 1150 * s, DEEP = 1250 * s, unit = Math.min(W, H), t0 = performance.now();
  c.box.append(g.canvas); const x = sheet(c);
  sfx('tide', { pool: POOL, wave: WAVE }); sfx('pressure', { ms: DEEP }, POOL + WAVE);
  if (c.old) c.old.animate({ transform: ['none', 'rotate(-4deg) scale(.98)', 'rotate(16deg) scale(.82)'], offset: [0, .4, 1] }, { duration: POOL + WAVE * .5, easing: 'ease-in' });
  const beads = Array.from({ length: 70 }, () => ({ x: R(0, W), y: R(0, H * 1.4), r: R(1.5, 9) * k, v: R(60, 210), p: R(0, 6) })); let last = 0;
  const paint = (pool, wave, deep) => {
    const t = (performance.now() - t0) / 1000, dt = Math.min(.05, t - last); last = t; g.draw({ time: t, pool, wave, deep, calm: 0 });
    x.clearRect(0, 0, W, H); if (wave < .55) return;
    x.globalAlpha = cl((wave - .55) * 3);
    for (const b of beads) { b.y -= b.v * dt; if (b.y < -20) { b.y = H + 20; b.x = R(0, W); } const bx = b.x + Math.sin(t * 2 + b.p) * 7; x.beginPath(); x.arc(bx, b.y, b.r, 0, 7); x.fillStyle = '#bff3f522'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#dffcff99'; x.stroke(); x.beginPath(); x.arc(bx - b.r * .35, b.y - b.r * .35, b.r * .22, 0, 7); x.fillStyle = '#fff'; x.fill(); }
    x.globalAlpha = 1;
  };
  await run(c, POOL, t => { const q = t / POOL; paint(unit * (.05 + .46 * q ** 1.4), 0, 0); });
  await run(c, WAVE, t => { const q = t / WAVE; paint(unit * (.51 + .2 * q), q * q * (1.35 - .35 * q), 0); });
  await run(c, DEEP, t => paint(unit * .7, 1.2, t / DEEP));
  if (!c.live()) return g.free();
  // The glass gives way: what is on the screen now becomes one picture.
  const all = document.createElement('canvas'), y = all.getContext('2d'); all.width = W; all.height = H; y.drawImage(g.canvas, 0, 0, W, H); y.drawImage(x.canvas, 0, 0, W, H);
  if (c.live()) await c.smash(all, () => { g.free(); c.box.style.visibility = 'hidden'; });
}

/* The screen catches fire from the middle, and what is left of it crumbles away over the next table. */
async function scorch(c) {
  const g = veil()?.blaze(c.W, c.H), { T: s, W, H } = c, BURN = 1900 * s, REST = 260 * s, FALL = 1500 * s, far = Math.hypot(W, H) * .5 + 330, from = [W / 2, H * .52]; if (!g) return;
  c.box.append(g.canvas); sfx('torch', { ms: BURN }); const x = sheet(c), bits = [];
  const paint = (t, front, open) => {
    g.draw({ time: t / 1000, front, open, bare: 0, from }); x.clearRect(0, 0, W, H); const r = open > 0 ? open : front;
    if (r < far && r > 0) for (let i = 0; i < 4; i++) { const a = R(0, 6.3); bits.push({ x: from[0] + Math.cos(a) * r, y: from[1] + Math.sin(a) * r, vx: R(-70, 70), vy: R(-240, -40), z: R(1, open > 0 ? 7 : 3.5), a: R(0, 6), w: R(-6, 6), t: 0, l: R(.6, 1.5), ash: open > 0 && i > 1 }); }
    for (const b of bits) { b.t += .016; if (b.t > b.l) continue; b.x += b.vx * .016; b.y += b.vy * .016; b.a += b.w * .016; x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.globalAlpha = 1 - b.t / b.l; x.fillStyle = b.ash ? '#2a2220' : b.t < b.l * .5 ? '#ffd27a' : '#ff6a1f'; x.fillRect(-b.z, -b.z * .5, b.z * 2, b.z); x.restore(); }
  };
  await run(c, BURN, t => { const q = t / BURN; paint(t, -60 + (far + 60) * q * (.5 + .5 * q), -1); }); if (!c.live()) return g.free();
  c.lay(); await settle(); await run(c, REST, t => paint(BURN + t, far * 1.3, -1)); sfx('sand', { ms: FALL * .8 });
  await run(c, FALL, t => { const q = t / FALL; paint(BURN + REST + t, far * 1.3, -80 + (far + 90) * q * (.45 + .55 * q)); }); g.free();
}

/* A whole deck flies in and covers the screen, card by card, and is swept away again. */
async function deck(c) {
  const back = await picture('cards/back.jpg'), { T: s, W, H } = c; if (!back) return;
  const x = sheet(c), h = Math.max(120, Math.min(190, H * .23)), w = h * .64, cols = Math.ceil(W / (w * .82)) + 1, rows = Math.ceil(H / (h * .84)) + 1, IN = 620 * s, SPREAD = 900 * s, OUT = 700 * s, list = [], dx = (W + w * .2) / (cols - 1), dy = (H + h * .1) / (rows - 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = i * dx - w * .1, py = j * dy - h * .05, a = Math.atan2(py - H / 2, px - W / 2), d = Math.hypot(px - W / 2, py - H / 2) / Math.hypot(W, H) * 2; list.push({ x: px + R(-5, 5), y: py + R(-5, 5), r: R(-.1, .1), a: a + 1.9, d, at: (((a + Math.PI) / 6.2832 + d * .9) % 1), spin: R(-3, 3) }); }
  // A stamp with the shadow in it, so that a hundred cards stay cheap.
  const p = 1.5, st = document.createElement('canvas'), y = st.getContext('2d'); st.width = (w + 24) * p; st.height = (h + 24) * p; y.scale(p, p); y.shadowColor = '#000a'; y.shadowBlur = 9 * p; y.shadowOffsetY = 3 * p; y.beginPath(); y.roundRect(12, 9, w, h, 7); y.fillStyle = '#1a1510'; y.fill(); y.shadowColor = '#0000'; y.save(); y.clip(); y.drawImage(back, 12, 9, w, h); y.restore(); y.lineWidth = 1.5; y.strokeStyle = '#c99a55'; y.stroke();
  const card = (px, py, r, z, flip = 1) => { x.save(); x.translate(px, py); x.rotate(r); x.scale(z * flip, z); x.drawImage(st, -w / 2 - 12, -h / 2 - 9, w + 24, h + 24); x.restore(); }, far = Math.hypot(W, H) * .75;
  list.sort((a, b) => a.at - b.at); sfx('riffle', { ms: SPREAD + IN, n: 30 });
  await run(c, SPREAD + IN, t => { x.clearRect(0, 0, W, H); for (const o of list) { const q = (t - o.at * SPREAD) / IN; if (q <= 0) continue; const e = 1 - (1 - cl(q)) ** 3, l = 1 - e; card(o.x + Math.cos(o.a) * far * l, o.y + Math.sin(o.a) * far * l - Math.sin(e * Math.PI) * 40, o.r + o.spin * l * 2, 1 + .5 * l); } });
  if (!c.live()) return; c.lay(); await settle(); await wait(180 * s); sfx('riffle', { ms: SPREAD + OUT, n: 26 });
  list.sort((a, b) => b.d - a.d);
  await run(c, SPREAD + OUT, t => { x.clearRect(0, 0, W, H); for (const o of list) { const q = cl((t - o.d * SPREAD) / OUT), e = q * q, a = Math.atan2(o.y - H / 2, o.x - W / 2) - .9 * q; if (q >= 1) continue; card(o.x + Math.cos(a) * far * e, o.y + Math.sin(a) * far * e - Math.sin(q * Math.PI) * 60, o.r + o.spin * e * 2, 1 + .45 * e, Math.cos(q * Math.PI * 2)); } });
}

/* The page turns: the screen as it is folds over along a slanted line, and enter lies underneath. The new page is on top of the
   old one all the time, cut along the fold; the back of the old page is drawn over both. */
async function page(c, next) {
  const { T: s, W, H } = c, x = sheet(c), TURN = 1500 * s, art = document.createElement('canvas'), y = art.getContext('2d'); art.width = W; art.height = H;
  // The back of the page: old paper with a gold frame.
  { const g = y.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#d9c394'); g.addColorStop(.5, '#cbb07b'); g.addColorStop(1, '#b7985f'); y.fillStyle = g; y.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { y.globalAlpha = R(.02, .09); y.fillStyle = Math.random() < .5 ? '#5a3c17' : '#fff2cf'; const z = R(1, 26); y.fillRect(R(0, W), R(0, H), z, R(.5, 1.6)); }
    y.globalAlpha = 1; y.strokeStyle = '#7a5420'; for (const [o, l] of [[22, 3], [32, 1]]) { y.lineWidth = l; const a = o, r = W - o, t = o, b = H - o, q = 30; y.beginPath(); [[a + q, t], [r - q, t], [r - q, t + q / 2], [r - q / 2, t + q / 2], [r - q / 2, t + q], [r, t + q], [r, b - q], [r - q / 2, b - q], [r - q / 2, b - q / 2], [r - q, b - q / 2], [r - q, b], [a + q, b], [a + q, b - q / 2], [a + q / 2, b - q / 2], [a + q / 2, b - q], [a, b - q], [a, t + q], [a + q / 2, t + q], [a + q / 2, t + q / 2], [a + q, t + q / 2]].forEach(p => y.lineTo(...p)); y.closePath(); y.stroke(); }
    y.globalAlpha = .55; mark(y, W / 2, H / 2, Math.min(W, H) * .18, '#7a5420'); y.globalAlpha = 1; }
  sfx('page', { ms: TURN }); next.style.visibility = '';
  const cut = (pts, n, d, keep) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], u = (a[0] * n[0] + a[1] * n[1] - d) * keep, v = (b[0] * n[0] + b[1] * n[1] - d) * keep; if (u >= 0) o.push(a); if (u * v < 0) { const q = u / (u - v); o.push([mix(a[0], b[0], q), mix(a[1], b[1], q)]); } } return o; }, rect = [[0, 0], [W, 0], [W, H], [0, H]], way = p => { x.beginPath(); p.forEach(q => x.lineTo(...q)); x.closePath(); };
  await run(c, TURN, t => {
    const q = t / TURN, e = q < .5 ? 2 * q * q : 1 - (1 - q) ** 2 * 2, a = mix(.62, .05, soft(q * 1.15)), n = [Math.cos(a), Math.sin(a)], full = W * n[0] + H * n[1], d = mix(full + 2, -W * .02, e), new_ = cut(rect, n, d, 1);
    next.style.clipPath = new_.length ? `polygon(${new_.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',')})` : 'polygon(0 0)';
    x.clearRect(0, 0, W, H); if (new_.length < 3) return;
    const flip = p => { const k = 2 * (p[0] * n[0] + p[1] * n[1] - d); return [p[0] - k * n[0], p[1] - k * n[1]]; }, wide = full - d, band = Math.min(wide, 230 * c.k + W * .05), grad = (from, to, stops) => { const g = x.createLinearGradient(n[0] * from, n[1] * from, n[0] * to, n[1] * to); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; };
    // shadow of the fold on the new page
    way(new_); x.fillStyle = grad(d, d + band * .75, [[0, '#000b'], [.35, '#0005'], [1, '#0000']]); x.fill();
    const flap = new_.map(flip); x.save(); x.shadowColor = '#000c'; x.shadowBlur = 46; x.shadowOffsetX = -10; way(flap); x.fillStyle = '#b7985f'; x.fill(); x.restore();
    x.save(); way(flap); x.clip(); { const [nx, ny] = n; x.transform(1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * d * nx, 2 * d * ny); x.drawImage(art, 0, 0); } x.restore();
    way(flap); x.fillStyle = grad(d, d - band, [[0, '#2b1a08cc'], [.08, '#5a3c1788'], [.24, '#fff6da66'], [.42, '#fff2cf22'], [.7, '#3a240a33'], [1, '#0000']]); x.fill();
  });
  next.style.clipPath = ''; x.canvas.remove();
}
/* Lets the graphics card get ready in the background for the one that is worn. */
const ready = id => { const v = veil(); return v?.ready ? ({ shark: () => v.ready(TIDE), standard: () => v.ready() })[id || 'standard']?.() : null; };
return { ready, slot: { shark: maelstrom, standard: scorch, deck }, page };
};
