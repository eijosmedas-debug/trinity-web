/* A red augment is turned: light is drawn into the card, it goes off like an atom, and the wave rolls
   out over the whole page while the electrons race around the card, behind it and in front of it.
   const a = TrinityAtom(dialog); a.blast(card); a.clear(); a.BOOM is when it goes off, in ms. */
window.TrinityAtom = host => {
'use strict';
const cv = document.createElement('canvas'), c = cv.getContext('2d'), BOOM = 500, LIFE = 3.1, TAU = Math.PI * 2;
cv.id = 'atom'; host.append(cv);
const R = (a, b) => a + Math.random() * (b - a), clamp = v => Math.max(0, Math.min(1, v)), seg = (t, a, b) => clamp((t - a) / (b - a)), out = k => 1 - (1 - k) ** 3, soft = k => k * k * (3 - 2 * k);
let live = [], W = 0, H = 0, running = false;

const round = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const ball = (x, y, r, stops, a) => { if (a <= 0 || r <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [at, col] of stops) g.addColorStop(at, col); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
/* A wave seen from the front: bright at the edge, with a long red wake inside it. */
const wave = (r, thick, a) => { if (a <= 0 || r <= 1) return; const k = Math.max(0, 1 - thick / r); ball(0, 0, r, [[0, '#ff2a1a00'], [k, '#ff2a1a00'], [k + (1 - k) * .55, '#ff3a2055'], [k + (1 - k) * .86, '#ff8a4acc'], [k + (1 - k) * .95, '#fff3dcff'], [1, '#ff9a5a00']], a); };

function draw(b, t) {
  const box = b.el.getBoundingClientRect(), face = b.el.firstElementChild.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2, size = Math.hypot(box.width, box.height) / 2, u = t - BOOM / 1000, far = Math.hypot(W, H) * .62;
  const behind = f => { c.save(); c.beginPath(); c.rect(0, 0, W, H); c.roundRect(face.x, face.y, face.width, face.height, box.width * .055); c.clip('evenodd'); c.translate(x, y); f(); c.restore(); };
  const before = f => { c.save(); c.translate(x, y); f(); c.restore(); };
  if (u < 0) {                                            // drawn in
    const k = t / (BOOM / 1000);
    behind(() => {
      ball(0, 0, size * (2.1 - .7 * k), [[0, '#ffd0a0'], [.35, '#ff4a30aa'], [1, '#ff1a1000']], soft(k) * .85);
      c.lineCap = 'round';
      for (const p of b.dust) { const q = seg(k, p.wait, p.wait + .5); if (q <= 0 || q >= 1) continue; const r = size * p.far * (1 - q * q) + size * .3, a = p.a + q * 1.1, r2 = r + size * .28 * q; c.globalAlpha = Math.sin(Math.PI * q) * .9; c.strokeStyle = p.gold ? '#ffd9a0' : '#ff5a40'; c.lineWidth = p.w; c.beginPath(); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a - .12) * r2, Math.sin(a - .12) * r2); c.stroke(); }
    });
    return;
  }
  const fade = 1 - seg(u, 1.7, 2.5), flash = Math.exp(-u * 5);
  c.globalAlpha = flash * .30; c.fillStyle = '#ff6a40'; c.fillRect(0, 0, W, H);
  behind(() => {
    ball(0, 0, size * (1.5 + 2.4 * out(seg(u, 0, .7))), [[0, '#fffaf0'], [.25, '#ffd9a0ee'], [.5, '#ff5a30aa'], [1, '#ff1a1000']], Math.exp(-u * 2.6));
    ball(0, 0, size * 2, [[0, '#ff6a40'], [.4, '#ff302088'], [1, '#ff1a1000']], .8 * soft(seg(u, .1, .5)) * fade);
    for (const [wait, speed, a] of [[0, 1.5, 1], [.22, 1.9, .55]]) { const k = seg(u, wait, wait + speed), e = 1 - (1 - k) ** 2.2; wave(size * .7 + (far - size * .7) * e, size * (.5 + 1.1 * e), k ? a * (1 - k) ** 1.4 : 0); }
    c.lineCap = 'round';
    for (const p of b.sparks) { const k = u / p.life; if (k >= 1) continue; const r = size * .55 + p.v * size * (1 - Math.exp(-u * 3.2)), l = p.v * size * .16 * Math.exp(-u * 2.4) + 2; c.globalAlpha = (1 - k) ** 1.3; c.strokeStyle = p.gold ? '#ffe2ac' : '#ff6a48'; c.lineWidth = p.w; const X = Math.cos(p.a), Y = Math.sin(p.a), g = 60 * u * u; c.beginPath(); c.moveTo(X * r, Y * r + g); c.lineTo(X * (r + l), Y * (r + l) + g); c.stroke(); }
  });
  /* The flat ring of the blast lies around the card: its far half behind, its near half in front. */
  const k = seg(u, 0, 1.25), e = 1 - (1 - k) ** 2.4, flat = size * (.6 + 4.6 * e);
  if (k < 1) for (const near of [false, true]) (near ? before : behind)(() => {
    c.rotate(-.16); c.scale(1, .24);
    for (const [w, col, a] of [[30, '#ff3a20', .22], [13, '#ff8a4a', .5], [4, '#fff0d8', .95]]) { c.globalAlpha = a * (1 - k) ** 1.2; c.strokeStyle = col; c.lineWidth = w * (1 + e); c.beginPath(); c.arc(0, 0, flat, near ? 0 : Math.PI, near ? Math.PI : TAU); c.stroke(); }
  });
  /* Three orbits, each with an electron and its trail. At the end they fly apart. */
  const grow = seg(u, .02, .5), wide = size * (1.28 * (1 + 1.9 * (grow - 1) ** 3 + .9 * (grow - 1) ** 2) + 1.5 * seg(u, 1.6, 2.5) ** 2), thin = wide * .36, seen = soft(seg(u, 0, .2)) * fade;
  if (seen > 0) for (let i = 0; i < 3; i++) {
    const tilt = i * Math.PI / 3 + .52 + u * .10, head = i * 2.1 + 9.5 * u - .9 * u * u, N = 30;
    const at = a => { const X = Math.cos(a) * wide, Y = Math.sin(a) * thin; return [X * Math.cos(tilt) - Y * Math.sin(tilt), X * Math.sin(tilt) + Y * Math.cos(tilt)]; };
    for (const near of [false, true]) (near ? before : behind)(() => {
      c.save(); c.rotate(tilt); c.globalAlpha = seen * .30; c.strokeStyle = '#ffb080'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(0, 0, wide, thin, 0, near ? 0 : Math.PI, near ? Math.PI : TAU); c.stroke(); c.restore();
      c.lineCap = 'round';
      for (let j = 0; j < N; j++) { const a = head - j * .055; if (Math.sin(a) > 0 !== near) continue; const q = 1 - j / N, [x1, y1] = at(a), [x2, y2] = at(a - .06); c.globalAlpha = seen * q * q; c.strokeStyle = j < 7 ? '#fff0d8' : '#ff6a40'; c.lineWidth = 1 + 5 * q; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
      if (Math.sin(head) > 0 === near) { const [X, Y] = at(head); ball(X, Y, size * .15, [[0, '#ffffff'], [.25, '#ffe6c0'], [.5, '#ff5a3088'], [1, '#ff1a1000']], seen); }
    });
  }
}
function frame(now) {
  live = live.filter(b => b.el.isConnected && now - b.t0 < LIFE * 1000);
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  if (!live.length) { running = false; return; }
  const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(host.clientWidth * k), h = Math.round(host.clientHeight * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  W = w / k; H = h / k; c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'lighter';
  for (const b of live) draw(b, Math.max(0, now - b.t0) / 1000);
  requestAnimationFrame(frame);
}
return {
  BOOM,
  blast(el) {
    live.push({ el, t0: performance.now(),
      dust: Array.from({ length: 46 }, () => ({ a: R(0, TAU), far: R(1.3, 2.6), wait: R(0, .5), w: R(1, 2.6), gold: Math.random() < .35 })),
      sparks: Array.from({ length: 110 }, () => ({ a: R(0, TAU), v: R(.8, 4.6), life: R(.6, 1.7), w: R(1, 3.2), gold: Math.random() < .45 })) });
    // The card swells with the blast, and the cards around it are pushed aside for a moment.
    el.animate({ scale: ['1', '.93', '1.17', '1.05', '1'], zIndex: [3, 3, 3, 3, 3], offset: [0, .2, .29, .62, 1], easing: ['ease-in', 'ease-out', 'ease-in-out', 'ease-in-out', 'linear'] }, 2400);
    const a = el.getBoundingClientRect();
    for (const o of el.parentElement.children) if (o !== el) {
      const b = o.getBoundingClientRect(), x = b.x + b.width / 2 - a.x - a.width / 2, y = b.y + b.height / 2 - a.y - a.height / 2, d = Math.hypot(x, y) || 1, far = 42 * Math.exp(-d / (a.width * 3)) / d;
      o.animate({ translate: ['0 0', `${x * far}px ${y * far}px`, '0 0'], rotate: ['0deg', `${x > 0 ? 2.5 : -2.5}deg`, '0deg'], offset: [0, .22, 1], easing: ['cubic-bezier(.1,.8,.3,1)', 'cubic-bezier(.4,0,.2,1)', 'linear'] }, { duration: 950, delay: BOOM + d * .22 });
    }
    if (!running) { running = true; requestAnimationFrame(frame); }
  },
  clear() { live = []; },
};
};
