/* The effects from the store: animations a player can wear instead of the standard ones, for the start of
   a duel, the end of one, a won game and some of the cards. What there is to buy stands in wares.js; here
   they are drawn, with light from magic.js. They only need to know where things are, so the same code runs
   at the table (ui.js) and on the little stage in the store.

   What every effect gets (c):  me, foe: where the two hands are {x, y, size}. live(): still wanted?
   hit(): to be called when it strikes. T: how slow the game runs. k: smaller on a phone. W, H: the screen.
   finish: own [{e, r}] the cards of the loser, box round them, lead: ms until the blow, blow(): waits for it.
   win: sx, sy the winner; x, y, w, h: the box that comes up when the promise is kept.
   revive: foe is the one who comes back. rise(tone): now they stand up. Gives back how their cards should come (see gift). */
window.TrinityEffects = T => {
const { M, wait, $ } = T, GOLD = '#ffcf6b', TAU = Math.PI * 2;
const R = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], mix = (a, b, q) => a + (b - a) * q;
const anim = (e, frames, ms, more = {}) => e.animate(frames, { duration: ms, fill: 'both', easing: 'ease-out', ...more });
/* A drawing on the table, w by h around x, y, for a while. */
function put(html, x, y, w, h, ms, cls = '', layer = 'fx') {
  const e = document.createElement('div'); e.className = 'fxp ' + cls; e.innerHTML = html;
  e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  $(layer).append(e); setTimeout(() => e.remove(), ms); return e;
}
const later = (c, ms, f) => setTimeout(() => { if (c.live()) f(); }, ms * c.T);
const every = (c, ms, f) => { const t0 = performance.now(); (function go(now) { if (!c.live()) return; const q = (now - t0) / (ms * c.T); if (q >= 1) return; f(Math.max(0, q)); requestAnimationFrame(go); })(t0); };
const edge = (c, col, a = .5, life = 700) => M.cast?.({ k: 'edge', x: c.W / 2, y: c.H / 2, w: c.W, h: c.H, life, c: col, a, in: 0, out: .9 });
/* The loser's cards, each on a sheet of its own so that it can go its own way. The real ones are hidden. */
function pieces(c) {
  const list = c.own.map(({ e, r }) => { const s = document.createElement('section'), cx = r.left + r.width / 2, cy = r.top + r.height / 2; s.className = 'half'; s.append(T.copy(e)); s.style.transformOrigin = `${cx}px ${cy}px`; $('fx').append(s); return { s, r, cx, cy }; });
  for (const { e } of c.own) e.style.visibility = 'hidden';
  setTimeout(() => list.forEach(p => p.s.remove()), 5000 * c.T);
  return list;
}

/* ---------- a duel begins ---------- */

const duel = {};      // starts.js, see below: and the shadow of gale.js

/* ---------- a duel is won ---------- */
/* A bolt from a to b that bows out to one side. */
const leap = (a, b, bow) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; const bones = Array.from({ length: 9 }, (_, j) => { const q = j / 8, o = Math.sin(q * Math.PI) * bow * d + (j && j < 8 ? R(-.05, .05) * d : 0); return [a[0] + (b[0] - a[0]) * q + nx * o, a[1] + (b[1] - a[1]) * q + ny * o]; }); return { b, bones, twigs: branch(bones, d) }; };
const finish = {
  /* The winner lets go of everything: strike after strike into their cards, faster and faster, until three at once burn them to ash. A ring of smoke rolls out slowly from what is left. */
  async overload(c) {
    const { me, x, y, k, T: s, lead } = c, from = { x: me.x, y: me.y - 30 * k }, ms = lead / s, BLUE = '#58a6ff', WHITE = '#eef7ff', VIOLET = '#8a5cff';
    const plan = []; { let at = 0, gap = 165; for (let i = 0; i < 13; i++) { plan.push(at); at += gap; gap = Math.max(58, gap * .85); } at += 130; plan.push(at, at + 22, at + 44); } const last = plan[13];
    T.sfx('overload', { charge: lead, strikes: plan.slice(0, 13).map(v => (v + RUNS) * s), last: (last + RUNS) * s, pan: T.panOf(from.x), to: T.panOf(x), charging: true });
    // It gathers around the winner's hand.
    M.cast?.({ k: 'glow', x: from.x, y: from.y, w: 420 * k, s0: .1, s1: 1, pow: 1, life: ms, c: BLUE, a: .8, in: .1, out: .03 });
    every(c, ms * .96, q => { if (Math.random() < .16 + q * .4) { const t = R(0, TAU), r = R(60, 150) * k * (.5 + q); M.cast?.({ k: 'bolt', x: from.x + Math.cos(t) * r * .6, y: from.y + Math.sin(t) * r * .45, w: r, h: 60 * k, rot: t, life: 110, c: pick([BLUE, WHITE, VIOLET]), in: 0, out: .4 }); } if (Math.random() < q * .5) M.sparks(from.x + R(-70, 70) * k, from.y + R(-20, 20) * k, 1, WHITE, { speed: [60, 340], c2: BLUE }); });
    await c.blow(); if (!c.live()) return;
    c.hit(); T.sfx('overload', { strikes: plan.slice(0, 13).map(v => (v + RUNS) * s), last: (last + RUNS) * s, pan: T.panOf(from.x), to: T.panOf(x) });
    const list = pieces(c), aims = []; let was = -1;
    const spot = () => { if (!list.length) return [x + R(-.4, .4) * c.wide, y + R(-24, 24) * k, null]; let i; do i = Math.floor(R(0, list.length)); while (list.length > 1 && i === was); was = i; const p = list[i]; return [p.cx + R(-16, 16) * k, p.cy + R(-30, 30) * k, p]; };
    const bolts = plan.map((at, i) => { const [bx, by, p] = i >= 13 ? [x + (i - 14) * c.wide * .3, y, null] : spot(); aims[i] = p; return { ...leap([from.x + R(-46, 46) * k, from.y + R(-10, 10) * k], [bx, by], (i % 2 ? -1 : 1) * R(.04, .2)), at: at * s, i }; });
    bolted({ ...c, tone: BLUE, core: WHITE }, bolts, b => {
      const [bx, by] = b.b, end = b.i >= 13, p = aims[b.i];
      M.flash(bx, by, (end ? 520 : 270) * k, BLUE, { life: end ? 520 : 300 }); M.flash(bx, by, 100 * k, WHITE, { life: 170 }); M.sparks(bx, by, end ? 26 : 14, WHITE, { speed: [140, end ? 1100 : 720], c2: b.i % 3 ? BLUE : VIOLET });
      M.cast?.({ k: 'cracks', x: bx, y: by, w: 130 * k, life: 520, c: BLUE, c2: '#1a2440', a: .8, in: 0, out: .7 }); M.flash(from.x, from.y, 170 * k, BLUE, { life: 160, a: .6 }); if (b.i === 14 || b.i % 3 === 0 && !end) edge(c, end ? VIOLET : BLUE, end ? .5 : .16, end ? 800 : 240);
      T.quake(end ? 12 : 3 + b.i * .3, end ? 600 : 130);
      // The current jumps on from card to card, and all of them shake in it.
      for (let i = 0; i < 2; i++) { const t = R(-.5, .5) + (i ? Math.PI : 0), r = R(70, 150) * k; M.cast?.({ k: 'bolt', x: bx + Math.cos(t) * r / 2, y: by + Math.sin(t) * r / 2, w: r, h: 54 * k, rot: t, life: 130, c: WHITE, in: 0, out: .4 }); }
      const burnt = 1 - .055 * b.i;
      for (const q of list) if (!end) q.s.animate({ translate: ['0 0', `${R(-7, 7) * k}px ${R(-6, 6) * k}px`, `${R(-5, 5) * k}px ${R(-4, 4) * k}px`, '0 0'], rotate: ['0deg', `${R(-4, 4)}deg`, '0deg'], filter: q === p ? ['brightness(4) saturate(.2)', 'invert(1) hue-rotate(180deg) brightness(1.5)', `brightness(${burnt}) saturate(${burnt})`] : ['brightness(1.8)', `brightness(${burnt}) saturate(${burnt})`] }, { duration: 150 * s, fill: 'forwards' });
    });
    every(c, last, () => { if (Math.random() < .45) { const t = R(-.6, .6), w = R(60, 170) * k; M.cast?.({ k: 'bolt', x: x + R(-.5, .5) * c.wide, y: y + R(-50, 50) * k, w, h: 46 * k, rot: t, life: 100, c: pick([BLUE, WHITE, VIOLET]), in: 0, out: .4 }); } });
    await wait((last + RUNS + 30) * s); if (!c.live()) return;
    M.shock(x, y, 640 * k, BLUE); M.cast?.({ k: 'flare', x, y, w: 1100 * k, h: 380 * k, life: 700, c: BLUE, in: 0, out: .5 });
    list.forEach((q, i) => anim(q.s, { filter: ['brightness(8) saturate(0)', 'brightness(.22) saturate(.2)', 'brightness(.08) saturate(0)', 'brightness(.05) saturate(0) blur(5px)'], transform: ['none', `translate(${R(-6, 6)}px,${R(-6, 6)}px)`, `translate(${R(-8, 8)}px,4px) rotate(${R(-5, 5)}deg)`, `translate(${R(-24, 24)}px,${R(16, 40)}px) scale(.88) rotate(${R(-16, 16)}deg)`], opacity: [1, 1, .95, 0], offset: [0, .16, .5, 1] }, (980 + i * 30) * s, { easing: 'linear' }));
    // The ring of smoke. It takes its time, and thins out as it widens.
    const N = c.W < 760 ? 34 : 52; for (let i = 0; i < N; i++) { const t = i / N * TAU + R(-.07, .07), v = R(118, 150) * k, r = R(20, 44) * k; M.cast?.({ k: 'smoke', x: x + Math.cos(t) * r, y: y + Math.sin(t) * r, vx: Math.cos(t) * v, vy: Math.sin(t) * v, w: R(110, 170) * k, s0: .45, s1: 1.55, delay: 90 + R(0, 120), life: R(2700, 3300), c: pick(['#8d97b8', '#7b83a6', '#9ba6c4']), c2: '#131522', a: .5, in: .1, out: .62, spin: R(-.5, .5) }); }
    M.cast?.({ k: 'ring', x, y, w: 900 * k, s0: .06, s1: 1, pow: 1.3, life: 2600, c: '#7fa8e8', a: .22, in: .1, out: .7 });
    M.spray(10, { k: 'smoke', x, y, dx: c.wide * .4, dy: 20 * k, size: [70, 150], speed: [8, 50], up: 40, s1: 1.6, life: [1200, 2200], c: '#6d7590', c2: '#0c0d16', a: .55, in: .1, out: .6 }); M.motes(x, y, 26, '#9fcbff', { dx: c.wide * .5, dy: 40 * k });
    for (const at of [260, 520, 900, 1300]) later(c, at, () => { const t = R(0, TAU), r = R(50, 110) * k; M.cast?.({ k: 'bolt', x: x + R(-.4, .4) * c.wide, y: y + R(-20, 20) * k, w: r, h: 40 * k, rot: t, life: 120, c: BLUE, a: .7, in: 0, out: .4 }); });      // it still crackles
    await wait(1600 * s);
  },
};

/* ---------- the game is won ---------- */
const win = {};      // glory.js, see below

/* ---------- single cards ---------- */
const eight = {}, seven = {};      // filled by tricks.js, below
/* The colours of the fire that burns the cards a 5 discards: hot and cool, the edge, the sparks. */
const five = {
  standard: { hot: '#ffb03a', cool: '#d92a06', born: '#fff0a8', borncool: '#ff9a1f', line: '#ffcf70', spark: '#ffd27a', ember: '#ff5a14', flash: '#ff9a2e', filter: 'brightness(1.7) sepia(.5) saturate(2)' },
  ghost: { a: .5, hot: '#1fd08a', cool: '#04606e', born: '#7af0d0', borncool: '#0f9c96', line: '#35d8b8', spark: '#c8fff2', ember: '#19c8b0', flash: '#38e6d0', filter: 'brightness(1.8) sepia(1) hue-rotate(110deg) saturate(2)' },
};
/* Fire along a line: tongues of flame, a white-hot edge and embers. born: something rises from it. */
function flames(f, x, y, w, h, born) {
  M.cast?.({ k: 'flame', x: x + R(-.42, .42) * w, y: y - h * .3, w: w * R(.55, .95), h: h * R(.6, 1.05), vy: -40, life: R(240, 430), c: born ? f.born : f.hot, c2: born ? f.borncool : f.cool, a: f.a || .9, s0: .7, s1: 1.1, in: .2, out: .5 });
  M.cast?.({ k: 'glow', x: x + R(-.4, .4) * w, y, w: w * .7, h: h * .2, life: 150, c: f.line, a: f.a || .6, in: 0, out: .8 });
  if (Math.random() < .8) M.cast?.({ k: 'spark', x: x + R(-.5, .5) * w, y, w: R(3, 7), vx: R(-90, 90), vy: R(-420, -140), face: 1, stretch: .05, drag: 1.2, life: R(350, 900), c: f.spark, c2: f.ember });
  if (!born && Math.random() < .28) M.cast?.({ k: 'smoke', x: x + R(-.4, .4) * w, y: y - h * .5, w: w * R(.7, 1.1), vy: R(-130, -60), life: R(600, 1000), c: '#6d5a63', c2: '#17090f', a: .42, s0: .5, s1: 1.3, in: .2, out: .6 });
}
/* ---------- 10: the other way round ----------
   Two arrows sweep round the token, one half circle each. Counter-clockwise they are red: up on the right, down on the left.
   Clockwise they are green and run the other way. dir: the way it goes from now on, back: two 10s, there and back again. */
const ten = {
  clock(c) {
    const { x, y, w, T: s, dir = -1, back, k } = c, turns = back ? [-dir, dir] : [dir], MS = (back ? 620 : 820) * s, FADE = 420 * s, r = w * 1.02, span = 1.36, size = Math.round(w * 4.2), box = put('', x, y, size, size, MS * turns.length + FADE + 200, 'swing'), e = document.createElement('canvas'), q = Math.min(2, devicePixelRatio || 1), g = e.getContext('2d');
    e.width = e.height = size * q; e.style.cssText = 'display:block;width:100%;height:100%'; box.append(e); T.sfx('sweep', { ms: MS, turns });
    const ease = v => (v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2), landed = turns.map(() => false), t0 = performance.now();
    // One arrow on its half circle. mid: which side, a0 and a1: from its tail to its head.
    const arrow = (mid, way, from, to, light, grow, tone) => {
      const N = 40, wide = r * .135, at = (v, R) => [Math.cos(v) * R, Math.sin(v) * R], A = mid + way * (from * 2 - 1) * span, B = mid + way * (to * 2 - 1) * span, tip = .3 * way, near = r * grow; if (Math.abs(B - A) < .02) return;
      const shape = extra => { g.beginPath(); for (let i = 0; i <= N; i++) { const v = A + (B - A) * i / N, h = wide * (i / N) ** .75 + extra; g.lineTo(...at(v, near + h)); } g.lineTo(...at(B, near + wide * 2.5 + extra * 1.6)); g.lineTo(...at(B + tip + way * extra / r, near)); g.lineTo(...at(B, near - wide * 2.5 - extra * 1.6)); for (let i = N; i >= 0; i--) { const v = A + (B - A) * i / N, h = wide * (i / N) ** .75 + extra; g.lineTo(...at(v, near - h)); } g.closePath(); };
      const [ax, ay] = at(A, near), [bx, by] = at(B + tip, near), f = g.createLinearGradient(ax, ay, bx, by); f.addColorStop(0, tone[2] + '00'); f.addColorStop(.35, tone[2]); f.addColorStop(.75, tone[0]); f.addColorStop(1, tone[1]);
      g.globalAlpha = light * .8; g.shadowColor = '#000'; g.shadowBlur = 12 * q; g.fillStyle = '#0a0506'; shape(2.6); g.fill(); g.shadowColor = tone[0]; g.shadowBlur = 24 * q * k; g.globalAlpha = light; g.fillStyle = f; shape(0); g.fill(); g.shadowBlur = 0;
      g.lineWidth = 1.2; g.strokeStyle = tone[1]; g.globalAlpha = light * .75; g.stroke(); g.beginPath(); g.arc(0, 0, near, Math.min(A + (B - A) * .3, B), Math.max(A + (B - A) * .3, B)); g.lineWidth = wide * .3; g.strokeStyle = '#fff'; g.globalAlpha = light * .4; g.stroke();
    };
    requestAnimationFrame(function step(now) {
      if (!c.live() || !box.isConnected) return box.remove();
      const t = now - t0; g.setTransform(q, 0, 0, q, size * q / 2, size * q / 2); g.clearRect(-size / 2, -size / 2, size, size);
      turns.forEach((way, i) => {
        const v = (t - i * MS) / MS, last = i === turns.length - 1, over = last ? (t - (i + 1) * MS) / FADE : (v - .86) / .14; if (v < 0 || over >= 1) return;
        const go = ease(clampq(v / .74)), light = Math.min(1, v * 7) * (1 - Math.max(0, over)) ** 1.5, tail = clampq((v - .5) / .5) * .45, tone = way > 0 ? ['#25d06a', '#e2ffe9', '#0c7a3a'] : ['#ff2f3a', '#ffe3dc', '#8f0d1c'], grow = 1 + .1 * Math.max(0, last ? over : 0) + .06 * Math.sin(Math.min(1, v / .74) * Math.PI);
        for (const mid of [0, Math.PI]) arrow(mid, way, tail, go, light, grow, tone);
        if (go < 1) for (const mid of [0, Math.PI]) { const b = mid + way * (go * 2 - 1) * span; if (Math.random() < .7) M.cast?.({ k: 'spark', x: x + Math.cos(b) * r, y: y + Math.sin(b) * r, vx: Math.sin(b) * way * 190 + R(-60, 60), vy: -Math.cos(b) * way * 190 + R(-60, 60), w: R(10, 20) * k, h: 3.5, face: 1, drag: 2, life: R(260, 520), c: tone[1], c2: tone[0] }); }
        if (!landed[i] && v > .7) { landed[i] = true; M.flash(x, y, w * 2.6, tone[0], { life: 420, a: .7 }); for (const mid of [0, Math.PI]) { const b = mid + way * (span + .2); M.flash(x + Math.cos(b) * r, y + Math.sin(b) * r, 90 * k, tone[1], { life: 260 }); M.sparks(x + Math.cos(b) * r, y + Math.sin(b) * r, 12, tone[1], { speed: [80, 460], c2: tone[0] }); } M.cast?.({ k: 'ring', x, y, w: w * 5, s0: .35, s1: 1, pow: 3, life: 560, c: tone[0], a: .6, in: 0, out: .7 }); }
      });
      requestAnimationFrame(step);
    });
  },
};
const clampq = v => Math.max(0, Math.min(1, v));

/* ---------- 6: play again ----------
   Lightning leaps from whoever played it and strikes the 6 on the play pile, `card`: one strike for each 6, and every time on another side of the card. To a side that
   faces away it bends around the card first. Several 6s together strike right after each other, like rapid lightning. */
/* A crooked line from a to b: every piece is bent in the middle, n times over. */
function crooked(a, b, n, rough) {
  let line = [a, b];
  for (let k = 0; k < n; k++) line = line.flatMap((q, i) => { const e = line[i + 1]; if (!e) return [q]; const dx = e[0] - q[0], dy = e[1] - q[1], o = R(-rough, rough), f = R(.38, .62); return [q, [q[0] + dx * f - dy * o, q[1] + dy * f + dx * o]]; });
  return line;
}
let sides = [], struckLast = -1;
/* The way to a point on the edge of the card: straight, or around a corner of it when that side faces away. Eight pieces of equal length. */
function wayTo(from, card, side, k) {
  const [nx, ny] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side], hw = card.w / 2, hh = card.h / 2, slide = R(-.3, .3), b = [card.x + nx * hw + (nx ? 0 : slide * card.w), card.y + ny * hh + (ny ? 0 : slide * card.h)];
  const a = [from.x + R(-16, 16) * k, from.y], dx = a[0] - card.x, dy = a[1] - card.y, d = Math.hypot(dx, dy) || 1, faces = (dx * nx + dy * ny) / d, out = R(52, 78) * k, path = [a];
  if (faces < .45) {
    if (faces < -.45) { const q = (nx ? dy : dx) || R(-1, 1), way = Math.abs(q) / d > .12 ? Math.sign(q) : Math.random() < .5 ? -1 : 1; path.push(nx ? [card.x - nx * hw * .4, card.y + way * (hh + out)] : [card.x + way * (hw + out), card.y - ny * hh * .4]); }
    path.push([b[0] + nx * out, b[1] + ny * out]);
  }
  path.push(b);
  const len = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), all = len.reduce((s, v) => s + v, 0), bones = [];
  for (let i = 0; i <= 8; i++) { let left = all * i / 8, j = 0; while (j < len.length - 1 && left > len[j]) left -= len[j++]; const q = Math.min(1, left / len[j]), o = i && i < 8 ? Math.min(all * .05, 34 * k) * (i > 5 ? .35 : 1) : 0; bones.push([path[j][0] + (path[j + 1][0] - path[j][0]) * q + R(-o, o), path[j][1] + (path[j + 1][1] - path[j][1]) * q + R(-o, o)]); }
  return { b, bones, d: all, n: [nx, ny] };
}
const YELLOW = '#ffd21a', RUNS = 110, ENDS = 520;      // ms on its way, and in all
/* Draws bolts of lightning. A bolt: {bones, twigs, b: where it strikes, at: ms to wait}. struck(b) is called when it gets there. */
function bolted(c, bolts, struck) {
  const { k, T: s, W, H } = c, RUN = RUNS * s, END = ENDS * s, tone = c.tone || YELLOW, core = c.core || '#fffbe2';
  for (const b of bolts) Object.assign(b, { hit: false, drawn: -1, line: null, side: null });
  const box = put('', 0, 0, W, H, END + Math.max(...bolts.map(b => b.at)) + 200, 'fork'), e = document.createElement('canvas'), q = Math.min(1.5, devicePixelRatio || 1), x = e.getContext('2d');
  e.width = W * q; e.height = H * q; e.style.cssText = `width:${W}px;height:${H}px`; box.style.cssText = 'inset:0;translate:none'; box.append(e);
  const fine = bones => bones.flatMap((s, i) => bones[i + 1] ? crooked(s, bones[i + 1], 3, .19).slice(0, -1) : [s]);
  const draw = (line, upTo, wide, light) => {
    const n = Math.max(2, Math.ceil(line.length * upTo));
    x.beginPath(); x.moveTo(...line[0]); for (let i = 1; i < n && i < line.length; i++) x.lineTo(...line[i]);
    for (const [w, a, ink] of [[44, .08, tone], [20, .2, tone], [9, .7, tone], [3.6, 1, core]]) { x.lineWidth = w * wide * k; x.globalAlpha = a * light; x.strokeStyle = ink; x.stroke(); }
  };
  const t0 = performance.now();
  requestAnimationFrame(function step(now) {
    if (!c.live() || !box.isConnected) return box.remove();
    x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; x.lineCap = x.lineJoin = 'round';
    let alive = false;
    for (const b of bolts) {
      const t = now - t0 - b.at; if (t < END) alive = true; if (t < 0 || t >= END) continue;
      const beat = Math.min(Math.floor(t / (42 * s)), Math.ceil(RUN / (42 * s))); if (beat !== b.drawn) { b.drawn = beat; b.line = fine(b.bones); b.side = b.twigs.map(w => fine(w.bones)); }      // restless on its way, still once it has struck
      const grown = Math.min(1, t / RUN), z = (t - RUN) / (END - RUN);
      // It feels its way there, strikes once, and fades.
      const light = z < 0 ? .7 : Math.max(0, 1 - z) ** 1.7, wide = z < 0 ? .5 : 1.25 - .65 * Math.min(1, Math.max(0, z));
      draw(b.line, grown, wide, light);
      b.twigs.forEach((w, i) => { const u = (grown - w.j / 8) * 3; if (u > 0) draw(b.side[i], Math.min(1, u), wide * .42, light * .8); });
      if (!b.hit && grown === 1) {
        b.hit = true; struck(b);
      }
    }
    if (alive) requestAnimationFrame(step); else box.remove();
  });
}
/* Twigs that branch off a bolt on its way. */
const branch = (bones, d) => [1, 2, 3, 4, 5, 6].filter(() => Math.random() < .72).map(j => { const w = Math.atan2(bones[j + 1][1] - bones[j][1], bones[j + 1][0] - bones[j][0]) + (Math.random() < .5 ? -1 : 1) * R(.4, 1.05), z = d * R(.1, .24); return { j, bones: crooked(bones[j], [bones[j][0] + Math.cos(w) * z, bones[j][1] + Math.sin(w) * z], 2, .2) }; });
function fork(c) {
  const { from, card, el, count = 1, k, T: s, W, H } = c, RUN = RUNS * s, GAP = 85 * s;
  const bolts = Array.from({ length: Math.min(8, count) }, (_, n) => {
    if (!sides.length) sides = [0, 1, 2, 3];      // by chance, but all four sides come before one comes back, and never the same one twice in a row
    const free = sides.filter(i => i !== struckLast), i = struckLast = free[Math.floor(Math.random() * free.length)]; sides = sides.filter(x => x !== i);
    const { b, bones, d, n: out } = wayTo(from, card, i, k), twigs = branch(bones, d);
    return { i, b, out, bones, twigs, at: n * GAP };
  });
  bolts.forEach(b => T.sfx('fork', { ms: RUN, pan: T.panOf(from.x), to: T.panOf(b.b[0]), vol: count > 3 ? .62 : count > 1 ? .8 : 1 }, b.at));
  M.flash(from.x, from.y, 210 * k, YELLOW, { life: 260, a: .7 });
  bolted(c, bolts, b => {
    const [hx, hy] = b.b;
    M.flash(hx, hy, 330 * k, YELLOW, { life: 380 }); M.flash(hx, hy, 120 * k, '#fffbe2', { life: 200 });
    M.sparks(hx, hy, 26, '#ffe98a', { speed: [140, 760], c2: YELLOW }); M.cast?.({ k: 'cracks', x: hx, y: hy, w: 170 * k, life: 620, c: YELLOW, c2: '#a9702c', a: .8, in: 0, out: .7 });
    M.cast?.({ k: 'edge', x: W / 2, y: H / 2, w: W, h: H, life: 300, c: YELLOW, a: .13, in: 0, out: .9 });
    for (const [sx, sy] of b.bones.slice(1, -1)) M.sparks(sx, sy, 3, '#ffe98a', { speed: [40, 260], c2: YELLOW });
    // The card takes the blow: it is pushed away from that side, and the current runs around its edge.
    M.cast?.({ k: 'frame', x: card.x, y: card.y, w: card.w + 10, h: card.h + 10, s1: 1.1, life: 460, c: YELLOW, in: 0, out: .6 });
    el?.()?.animate({ translate: ['0 0', `${-b.out[0] * 9 * k}px ${-b.out[1] * 9 * k}px`, '0 0'], filter: ['brightness(2.6)', 'brightness(1.5)', 'brightness(1)'], offset: [0, .3, 1] }, { duration: 320 * s, easing: 'ease-out' });
    T.quake(4.5, 260);
  });
}
const six = { fork };

/* ---------- 1: the play piles swap ----------
   `piles`: [the pile it goes from, the one it goes to] as {x, y, w, h}, `hops`: how many times it goes over, there and back. rock(n, i): pile n takes blow i. */
const HOP = 620;
const one = {
  wake(c) {
    const { piles, hops, T: s, k } = c; T.sfx('water', { ms: 950 * s, n: hops, pan: T.panOf(piles[0].x), to: T.panOf(piles[1].x) });
    for (let h = 0; h < hops; h++) { const a = piles[h % 2], b = piles[(h + 1) % 2]; M.wake?.(a.x, a.y, b.x, b.y, Math.max(b.w, b.h) * 1.3, 2100, { delay: h * 950 }); }
    return 950 * hops;
  },
  /* Two yellow bolts leap from the play pile to the other one and strike it in two places, by chance. If the piles swap back, they strike back. */
  standard(c) {
    const { piles, hops, T: s, k } = c, all = [];
    for (let h = 0; h < hops; h++) {
      const a = piles[h % 2], b = piles[(h + 1) % 2]; let was = null;
      for (let i = 0; i < 2; i++) {
        let p; do p = [R(-.42, .42), R(-.42, .42)]; while (was && Math.hypot(p[0] - was[0], p[1] - was[1]) < .42); was = p;
        const side = Math.sign(b.x - a.x) || 1, from = [a.x + side * a.w * R(.05, .4), a.y + a.h * R(-.4, .4)], to = [b.x + p[0] * b.w, b.y + p[1] * b.h], d = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, bow = (i ? -1 : 1) * R(.1, .24) * d, nx = -(to[1] - from[1]) / d, ny = (to[0] - from[0]) / d;
        const bones = Array.from({ length: 9 }, (_, j) => { const q = j / 8, o = Math.sin(q * Math.PI) * bow + (j && j < 8 ? R(-.055, .055) * d : 0); return [from[0] + (to[0] - from[0]) * q + nx * o, from[1] + (to[1] - from[1]) * q + ny * o]; });
        all.push({ b: to, bones, twigs: branch(bones, d), at: (h * HOP + i * 190) * s, a: from, h, i, pile: b, to: (h + 1) % 2 });
      }
    }
    for (const b of all) { T.sfx('fork', { ms: RUNS * s, pan: T.panOf(b.a[0]), to: T.panOf(b.b[0]), vol: .85 }, b.at); setTimeout(() => { if (c.live()) M.flash(b.a[0], b.a[1], 150 * k, YELLOW, { life: 240, a: .7 }); }, b.at); }
    bolted(c, all, b => {
      const [x, y] = b.b, q = b.pile; M.flash(x, y, 300 * k, YELLOW, { life: 360 }); M.flash(x, y, 110 * k, '#fffbe2', { life: 200 }); M.sparks(x, y, 24, '#ffe98a', { speed: [140, 740], c2: YELLOW });
      M.cast?.({ k: 'cracks', x, y, w: 150 * k, life: 640, c: YELLOW, c2: '#a9702c', a: .85, in: 0, out: .7 }); M.cast?.({ k: 'frame', x: q.x, y: q.y, w: q.w + 10, h: q.h + 10, s1: 1.1, life: 460, c: YELLOW, in: 0, out: .6 }); M.cast?.({ k: 'edge', x: c.W / 2, y: c.H / 2, w: c.W, h: c.H, life: 280, c: YELLOW, a: .1, in: 0, out: .9 });
      c.rock?.(b.to, b.i, [x - b.a[0], y - b.a[1]]); T.quake(4, 220);
    });
    return HOP * hops + 160;
  },
};

/* ---------- somebody comes back (Death Grip) ---------- */
/* What rises from the ground: the seal in it, a pair of wings and a halo, all of light. */
const SEAL = (() => { const tick = Array.from({ length: 36 }, (_, i) => `<path transform="rotate(${i * 10})" d="M0-${i % 3 ? 88 : 82}V-94"/>`).join(''), at = [0, 120, 240].map(a => [58 * Math.sin(a * Math.PI / 180), -58 * Math.cos(a * Math.PI / 180)]); return `<svg viewBox="-104 -104 208 208"><g stroke="#ffe9a8" stroke-width="2.200"><circle r="98" stroke-width="3.500"/><circle r="78"/><circle r="36"/>${tick}<path stroke-width="3" d="M${at.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}Z"/>${at.map(q => `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="13" fill="#ffdc8c" fill-opacity=".45"/>`).join('')}</g></svg>`; })();
const WINGS = (() => {
  const feather = (a, l, w, o) => `<path transform="rotate(${a})" opacity="${o}" d="M0 0C${l * .25} ${-w} ${l * .8} ${-w} ${l} ${w * .2}C${l * .85} ${w * .7} ${l * .3} ${w * .7} 0 0Z"/>`;
  let f = ''; for (let i = 0; i < 10; i++) f += feather(-66 + i * 10.500, 150 - Math.abs(i - 2) * 9.500, 12, .62); for (let i = 0; i < 8; i++) f += feather(-58 + i * 11, 100 - i * 4.500, 11, .8); for (let i = 0; i < 6; i++) f += feather(-50 + i * 13, 58 - i * 2, 10, 1);
  const wing = side => `<g transform="scale(${side} 1) translate(20 8)"><g class="wing">${f}</g></g>`;
  return `<svg viewBox="-180 -150 360 230"><defs><linearGradient id="fx-wing"><stop offset="0" stop-color="#fffdf2"/><stop offset=".55" stop-color="#ffeec0"/><stop offset="1" stop-color="#ffc75a" stop-opacity=".35"/></linearGradient></defs><g fill="url(#fx-wing)" stroke="#fff8dc" stroke-width=".8" stroke-opacity=".7">${wing(1)}${wing(-1)}</g></svg>`;
})();
const HALO = '<svg viewBox="-60 -24 120 48"><ellipse rx="50" ry="15" stroke="#ffb93a" stroke-width="9" opacity=".55"/><ellipse rx="50" ry="15" stroke="#fff6d2" stroke-width="4.500"/></svg>';
/* A forked bolt of lightning over the whole screen, from one point to another. */
function zap(c, x0, y0, x1, y1, tone, k = 1) {
  const jag = (a, b, rough, n) => { let l = [a, b]; for (let i = 0; i < n; i++, rough /= 1.9) l = l.flatMap((q, j) => { const z = l[j + 1]; if (!z) return [q]; const dx = z[0] - q[0], dy = z[1] - q[1], d = Math.hypot(dx, dy) || 1, o = R(-rough, rough); return [q, [(q[0] + z[0]) / 2 - dy / d * o, (q[1] + z[1]) / 2 + dx / d * o]]; }); return l; };
  const far = Math.hypot(x1 - x0, y1 - y0), main = jag([x0, y0], [x1, y1], far * .13, 5), way = l => 'M' + l.map(q => q[0].toFixed(0) + ' ' + q[1].toFixed(0)).join('L'), a = Math.atan2(y1 - y0, x1 - x0);
  const side = [.25, .42, .58, .74].map((q, i) => { const s = main[Math.floor(q * (main.length - 1))], b = a + (i % 2 ? 1 : -1) * R(.45, .95), l = far * R(.14, .3); return way(jag(s, [s[0] + Math.cos(b) * l, s[1] + Math.sin(b) * l], l * .16, 3)); }), all = way(main), rest = side.join('');
  const e = put(`<svg viewBox="0 0 ${c.W} ${c.H}" stroke-linejoin="round" stroke-linecap="round"><g stroke="${tone}"><path d="${all}" stroke-width="${26 * k}" opacity=".16"/><path d="${all}" stroke-width="${12 * k}" opacity=".4"/><path d="${rest}" stroke-width="${7 * k}" opacity=".35"/></g><path d="${rest}" stroke="#ecd0ff" stroke-width="${2 * k}"/><path d="${all}" stroke="#fff" stroke-width="${4.500 * k}"/></svg>`, c.W / 2, c.H / 2, c.W, c.H, 340 * c.T, 'zap');
  anim(e, { opacity: [1, .25, 1, .8, 0], offset: [0, .14, .24, .5, 1] }, 330 * c.T, { easing: 'linear' });
}
const revive = {
  /* Holy Light. Violet Storm (tricks.js) is the standard one now: this only stands in where that can not be loaded. Light breaks out of the ground, grows into a pillar, and lifts the player up on wings. */
  async standard(c) {
    const { foe, k, T: s } = c, x = foe.x, y = foe.y, z = foe.size, base = Math.min(y + z * .72, c.H - 6), RISE = 760, up = base + 60;
    T.sfx('holy', { rise: RISE * s, pan: T.panOf(x) });
    const dusk = put('', c.W / 2, c.H / 2, c.W, c.H, 3300 * s, 'dusk', 'under'); dusk.style.setProperty('--x', x + 'px'); dusk.style.setProperty('--y', y + 'px'); anim(dusk, { opacity: [0, 1, 1, 0], offset: [0, .16, .66, 1] }, 3280 * s);
    const seal = put(SEAL, x, base, z * 2.7, z * 2.7, 3100 * s, 'seal'); anim(seal, { opacity: [0, 1, 1, 0], transform: ['perspective(620px) rotateX(74deg) rotate(-70deg) scale(.2)', 'perspective(620px) rotateX(74deg) rotate(-10deg) scale(1)', 'perspective(620px) rotateX(74deg) rotate(25deg) scale(1)', 'perspective(620px) rotateX(74deg) rotate(45deg) scale(1.120)'], offset: [0, .2, .74, 1] }, 3080 * s, { easing: 'linear' });
    const shaft = (dx, tilt, w, at, life, a, c1 = '#fff0c0', c2 = '#ffb53a') => { const r = -Math.PI / 2 + tilt; M.cast?.({ k: 'beam', x: x + dx + Math.cos(r) * up / 2, y: base + Math.sin(r) * up / 2, w: up, h: w, rot: r, delay: at, life, c: c1, c2, a, in: 0, out: .4 }); };
    M.cast?.({ k: 'cracks', x, y: base, w: z * 2.8, h: z * 1.1, life: 2300, c: '#ffd36a', a: .9, out: .4 }); M.cast?.({ k: 'glow', x, y: base, w: z * 4, h: z * 1.3, life: 2900, c: '#ffc24a', a: .75, in: .2, out: .4 }); M.dust(x, base, z * 2.2, { h: z * .8, a: .35 });
    [[-.62, -.15], [.5, .12], [-.3, -.06], [.72, .19], [.2, .04]].forEach(([dx, tilt], i) => shaft(dx * z, tilt, z * .6, 90 + i * 120, 1500 - i * 60, .34, '#ffe2a0', '#ff9f2e'));
    const motes = q => { for (let i = 0; i < 2; i++) M.cast?.({ k: i ? 'glow' : 'leaf', x: x + R(-.95, .95) * z, y: base + R(-6, 6), vx: R(-14, 14), vy: -R(150, 520), drag: .5, w: i ? R(5, 15) : R(6, 11), life: R(700, 1500), spin: R(-3, 3), c: i ? '#ffeab0' : '#fff6dc', c2: '#d9a03a', a: .5 + .5 * q, in: .15, out: .5 }); };
    every(c, 2300, motes); T.quake(3, RISE * s);
    await wait(RISE * s); if (!c.live()) return;
    c.rise('#ffe9a8'); T.quake(8, 520); M.flash(x, base, z * 5, '#ffe7a0', { h: z * 2.2, life: 620 }); shaft(0, 0, z * 3.1, 0, 2000, .34, '#ffd070', '#ff9a2a'); shaft(0, 0, z * 1.350, 0, 1700, .6, '#fff0c0', '#ffc044');
    M.cast?.({ k: 'ring', x, y: base, w: z * 5.6, h: z * 1.9, s0: .1, life: 900, c: '#ffe09a', a: .9, in: 0, out: .7 }); M.cast?.({ k: 'rays', x, y, w: z * 5, life: 2100, c: '#ffe7ac', c2: '#ffae3a', a: .5, in: .1, out: .5 }); M.leaves(x, y, 26, '#fff2c8', { c2: '#e0aa48', speed: [80, 420] });
    const wings = put(WINGS, x, y - z * .1, z * 3.7, z * 2.36, 1900 * s, 'wings'); anim(wings, { opacity: [0, 1, 1, 0], translate: ['-50% -34%', '-50% -52%', '-50% -54%', '-50% -72%'], offset: [0, .2, .66, 1] }, 1880 * s);
    for (const w of wings.querySelectorAll('.wing')) anim(w, { transform: ['rotate(62deg) scale(.25,.5)', 'rotate(-9deg) scale(1.080,1.050)', 'rotate(3deg) scale(1)', 'rotate(-4deg) scale(1.030)', 'rotate(10deg) scale(.9)'], offset: [0, .26, .4, .68, 1] }, 1880 * s, { easing: 'ease-in-out' });
    const halo = put(HALO, x, Math.max(z * .3, y - z * .66), z * 1.05, z * .42, 1900 * s, 'halo'); anim(halo, { opacity: [0, 0, 1, 1, 0], transform: ['translateY(-60px) scale(2)', 'translateY(-50px) scale(1.800)', 'none', 'translateY(-5px)', 'translateY(-16px)'], offset: [0, .1, .34, .8, 1] }, 1880 * s);
    await wait(420 * s);
    return { tone: 'gold', each: 95, fly: 560, glow: '#ffe7a4', from: () => [0, z * .9, .55, 0], ease: 'cubic-bezier(.2,.7,.3,1)', land(q) { M.cast?.({ k: 'glow', x: q.x, y: q.y, w: z * 1.1, life: 420, c: '#ffe9ac', a: .8, in: 0, out: .9 }); M.motes(q.x, q.y, 4, '#fff0c4'); } };
  },
  // Death Grip is in tricks.js
};
/* Up from the ground, grey no longer. */
function stand(e, s, tone) { e.animate({ transform: ['translateY(16px)', 'translateY(-12px)', 'translateY(0)'], offset: [0, .35, 1] }, { duration: 900 * s, easing: 'ease-out', composite: 'add' }); e.animate({ filter: ['grayscale(1) brightness(.6)', `brightness(2.600) drop-shadow(0 0 18px ${tone})`, 'brightness(1)'], opacity: [.55, 1, 1], offset: [0, .35, 1] }, { duration: 900 * s, easing: 'ease-out' }); }
/* The cards come to whoever was brought back. how: what the effect above gave back; list: [{e, x, y}] the
   cards, already where they belong, and where their middles are. from and over: how far from there [x, y, size, turn]. */
async function gift(how, list, s) {
  T.sfx('cards', { n: list.length, gap: how.each * s, ms: how.fly * .7 * s, pan: T.panOf(list[0].x), to: T.panOf(list[0].x) });
  list.forEach((q, i) => {
    const home = getComputedStyle(q.e).transform, at = ([x, y, k, deg]) => `translate(${x}px,${y}px) ${home === 'none' ? '' : home} rotate(${deg}deg) scale(${k})`, a = how.from(q, i), b = how.over?.(q, i), hot = `brightness(5) drop-shadow(0 0 16px ${how.glow})`;
    q.e.animate([{ transform: at(a), opacity: 0, filter: hot }, { opacity: 1, filter: hot, offset: .25 }, ...(b ? [{ transform: at(b), filter: `brightness(1.800) drop-shadow(0 0 12px ${how.glow})`, offset: .62 }] : []), { transform: at([0, 0, 1, 0]), opacity: 1, filter: 'brightness(1)' }], { duration: how.fly * s, delay: i * how.each * s, fill: 'backwards', easing: how.ease });
    setTimeout(() => { if (q.e.isConnected) how.land(q); }, (i * how.each + how.fly * .72) * s);
  });
  await wait((list.length * how.each + how.fly + 60) * s);
}

const travel = window.TrinityTravel ? window.TrinityTravel(T) : { slot: {} }, next = travel.slot;      // from the score to the next game: travel.js
const colour = window.TrinityColour ? window.TrinityColour(T) : { slot: {} }, four = colour.slot;      // on the table after a 4: colour.js
const vanish = window.TrinityVanish ? window.TrinityVanish(T) : { slot: {} }; Object.assign(five, vanish.slot);      // the card is destroyed in other ways than fire: vanish.js
const wind = window.TrinityGale ? window.TrinityGale(T) : null; if (wind) duel.shadow = wind.shadow;      // the Ultimate duel start, and the wind that stays: gale.js
const breeze = window.TrinityGale ? window.TrinityGale(T) : null;      // a second one, as a colour can be locked while the first blows
const undone = window.TrinityZero ? window.TrinityZero(T) : { slot: {} }, zero = undone.slot;      // eliminated by four 0s: zero.js
const heavy = { ...(window.TrinityRuin && undone.kit && window.TrinityRuin(T, undone.kit)) }, ruin = heavy.warm, blows = { ...(window.TrinityBlows && undone.kit && window.TrinityBlows(T, undone.kit)) }, hit = blows.warm; Object.assign(heavy, blows);
for (const id in heavy) if (id !== 'warm') finish[id] = c => { const z = { cy: c.H * .47, ...c, pieces: () => pieces(c) }; return heavy[id](z); };      // the other duel wins, with the same tools: ruin.js and blows.js
const { warm: glory, ...glories } = (window.TrinityGlory && undone.kit && window.TrinityGlory(T, { ...undone.kit, edge })) || {}; Object.assign(win, glories, { standard: glories.coins });
const { warm: begin_, ...starts } = (window.TrinityStarts && undone.kit && window.TrinityStarts(T, { ...undone.kit, edge, put })) || {}; Object.assign(duel, starts);
const { warm: trick, ...tricks } = (window.TrinityTricks && undone.kit && window.TrinityTricks(T, [undone.kit, window.TrinityZero(T).kit].map(kit => ({ ...kit, edge, bolted, leap })))) || {}; Object.assign(eight, tricks.eight); Object.assign(seven, tricks.seven); Object.assign(revive, tricks.revive); if (revive.storm) revive.standard = revive.storm; Object.assign(next, tricks.next); if (window.TrinityWaste && undone.kit) Object.assign(five, window.TrinityWaste(T, undone.kit.HEAD).slot);      // what an 8, a 7 and Death Grip do: tricks.js
const warm = (slot, id) => (/eight|seven|revive/.test(slot) ? trick?.(slot === 'revive' ? 'storm' : id) : slot === 'win' ? id !== 'bolts' && glory?.(id === 'standard' ? 'coins' : id) : slot === 'duel' ? begin_?.(id) : slot === 'zero' ? undone.warm?.(id === 'standard' || !id ? 'verdict' : id) : slot === 'finish' ? (blows[id] ? hit : heavy[id] && ruin)?.(id) : null);
const ALL = { duel, finish, win, eight, seven, six, five, ten, revive, next, four, zero, one };

/* ---------- the stage in the store ---------- */
/* Plays one effect on a table of its own: two hands, the piles and the token. Resolves when it is over. */
/* The cards on the table jump to the beat, or because something goes off. No filter here: it would flatten a card that lies face down, and show its face. */
const hop = (list, z, s) => list.forEach((e, i) => e.animate({ scale: ['1', `${1 + .075 * z}`, '1'], translate: ['0 0', `0 ${-7 * z}px`, '0 0'], offset: [0, .3, 1] }, { duration: 300 * s, delay: (i % 7) * 9, easing: 'ease-out' }));
let showing = 0;
async function show(id, slot, stage) {
  const no = ++showing, W = innerWidth, H = innerHeight, phone = W < 760, k = phone ? .62 : 1, s = Math.max(.6, T.speed()), low = parseFloat(getComputedStyle(stage).getPropertyValue('--low')) || 110, live = () => no === showing && stage.isConnected;
  const h = phone ? 104 : Math.min(150, H * .19), fh = phone ? 76 : Math.min(104, H * .135), mine = { x: W / 2, y: H - low - h * .58, size: Math.min(150, h * .8) }, tw = phone ? 50 : 70, slack = mine.y - h / 2 - fh - (phone ? 50 : 26) - (h * .72 * 1.64 + tw + (phone ? 44 : 58)), foe = { x: W / 2, y: (phone ? 50 : 26) + fh / 2 + Math.max(0, Math.min(70, slack * .6)), size: fh * 1.45 };
  // The piles as they lie at the table: the discard pile above the token, the draw pile below it, and one play pile on either side.
  const top = foe.y + fh / 2, room = mine.y - h / 2 - top, gap = phone ? 9 : 12, ph = Math.min(h * .72, (room - tw - 2 * gap - (phone ? 26 : 34)) / 1.64), pw = ph * .64, cy = top + (room - (pw + tw + ph + 2 * gap)) / 2 + pw + gap + tw / 2, col = tw / 2 + ph / 2 + (phone ? 10 : 24), heap = { x: W / 2, y: cy - tw / 2 - gap - pw / 2 }, stock = { x: W / 2, y: cy + tw / 2 + gap + ph / 2 }, live0 = { x: W / 2 - col, y: cy };
  for (const q of ['fx', 'under']) $(q).textContent = ''; M.clear?.();
  const card = (src, x, y, ch, rot, cls = '') => `<div class="sc ${cls}" style="width:${ch * .64}px;height:${ch}px;transform:translate(${x - ch * .32}px,${y - ch / 2}px) rotate(${rot}deg)"><img src="cards/${src}.jpg" alt=""></div>`;
  const five_ = slot === 'five', hand = ['prism-7', 'lightning-2', five_ ? 'smoke-5' : 'luck-8', five_ ? 'smoke-1' : 'smoke-5', 'prism-10'], lies = { five: 'smoke-9', six: id === 'standard' ? 'prism-6' : 'prism-8', ten: 'luck-10', eight: 'luck-8', duel: 'prism-11', one: 'lightning-1', zero: 'smoke-0' }[slot] || 'luck-7';
  stage.innerHTML = hand.map((q, i) => card(q, mine.x + (i - 2) * h * .4, mine.y + Math.abs(i - 2) ** 1.6 * 4, h, (i - 2) * 4, 'mine')).join('') + Array.from({ length: 5 }, (_, i) => card('back', foe.x + (i - 2) * fh * .4, foe.y - Math.abs(i - 2) ** 1.6 * 3, fh, (2 - i) * 4, 'theirs')).join('')
    + card(lies, live0.x, cy, ph, 0).replace('<div', '<div data-pile="0"') + card('smoke-3', W / 2 + col, cy, ph, 90).replace('<div', '<div data-pile="1"') + card('lightning-9', heap.x, heap.y, ph, 90) + card('back', stock.x, stock.y, ph, 0) + `<span class="slabel" style="left:${heap.x + ph / 2 + 10}px;top:${heap.y}px">Discard</span><span class="slabel" style="left:${stock.x + pw / 2 + 10}px;top:${stock.y}px">Draw</span>` + `<div class="stoken" style="left:${W / 2}px;top:${cy}px;width:${tw}px;height:${tw}px">${T.token()}</div>`;
  let ghost = null;      // whoever is brought back: still out, and without cards
  if (slot === 'revive') { const d = fh * .82; for (const e of stage.querySelectorAll('.theirs')) e.style.opacity = 0; stage.insertAdjacentHTML('beforeend', `<div class="ghost" style="left:${foe.x - fh * 1.72}px;top:${foe.y}px;width:${d}px;height:${d}px">${T.ghost()}</div>`); ghost = stage.lastChild; }
  if (slot === 'five') five[id].warm?.();
  await wait(260); if (!live()) return;
  const all = q => [...stage.querySelectorAll('.sc.' + q)], c = { W, H, k, T: s, me: mine, foe, live, floor: H - low, hit() {}, foeEl: null }, run = ALL[slot][id], places = { cy, tw, ph, pw, h, fh, heap, stock };
  const staged = T.base?.[id === 'standard' ? slot : id];
  if (staged) await staged(c, stage, { mine: all('mine'), theirs: all('theirs'), ...places });      // what comes with the game: ui.js
  else if (slot === 'next') {
    const old = stage.cloneNode(true), box = document.createElement('div'); let laid = false; old.className = 'stage sold'; old.style.zIndex = 2; old.insertAdjacentHTML('beforeend', '<div class="sscore"><b>You win!</b><p><i>1</i>You</p><p><i>2</i>Vega</p><p><i>3</i>Orion</p><u>Next game</u></div>'); stage.append(old);
    box.id = 'gate'; document.body.append(box); await Promise.all([wait(700 * s), Promise.race([travel.ready(id), wait(4000)])]);
    const lay = () => { if (!laid) { laid = true; old.remove(); } };
    try { if (live()) await run({ ...c, box, old, fresh: stage, lay, smash: (pic, gone) => T.smash(pic, lay, gone) }); } finally { lay(); box.remove(); }
    if (live()) await wait(500 * s);
  }
  else if (slot === 'four') {
    const suits = Object.keys(colour.LIGHT), R = Math.hypot(W, H) * .75; if (id !== 'standard') await Promise.race([colour.ready(id), wait(5000)]);
    let last = null, first = true; for (const suit of suits) {
      if (!live()) break;
      const e = document.createElement('div'), [r, g, b] = colour.LIGHT[suit].map(v => Math.round(v * 255)); e.className = 'floor'; e.style.color = `rgb(${r},${g},${b})`; stage.prepend(e); if (last) last.e.after(e);
      const end = run(e, { W, H, x: W / 2, y: cy, suit }), was = last; last = { e, end }; T.sfx('signal', { suit }); M.wave?.(W / 2, cy, R, "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join(""));
      anim(e, { clipPath: [`circle(0px at ${W / 2}px ${cy}px)`, `circle(${R}px at ${W / 2}px ${cy}px)`] }, 1500 * s, { easing: 'cubic-bezier(.35,.4,.6,1)' });
      await wait(1550 * s); if (was) { was.end(); was.e.remove(); } await wait((id === 'realms' ? 2300 : first ? 1700 : 900) * s); first = false;
    }
    if (last && live()) { anim(last.e, { opacity: [1, 0] }, 600 * s); await wait(580 * s); } if (last) { last.end(); last.e.remove(); }
  }
  else if (slot === 'duel') { warm(slot, id); await run({ ...c, lay: box => stage.prepend(box) }); if (!live()) return; if (wind?.on) { await wait(4200 * s); if (live()) await wind.end(1900 * s); } else await wait(900 * s); }
  else if (slot === 'finish') {
    warm(slot, id);
    const own = all('theirs').map(e => ({ e, r: e.getBoundingClientRect() })), box = { l: Math.min(...own.map(o => o.r.left)), r: Math.max(...own.map(o => o.r.right)), t: Math.min(...own.map(o => o.r.top)), b: Math.max(...own.map(o => o.r.bottom)) }, lead = 1150 * s, t0 = performance.now();
    await run({ ...c, own, box, x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, wide: box.r - box.l, lead, blow: () => wait(Math.max(0, lead - (performance.now() - t0))) }); await wait(500 * s);
  } else if (slot === 'zero') {
    const own = all('theirs').map(e => ({ e, r: e.getBoundingClientRect() })), box = { l: Math.min(...own.map(o => o.r.left)), r: Math.max(...own.map(o => o.r.right)), t: Math.min(...own.map(o => o.r.top)), b: Math.max(...own.map(o => o.r.bottom)) }, z = { ...c, own, box, x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, wide: box.r - box.l, goal: stock, cy, size: { w: fh * .64, h: fh }, face: o => o.e.querySelector('img').src, boom() { T.sfx('out', {}, 300 * s); } };
    z.pieces = () => pieces(z); undone.warm?.(id === 'standard' ? 'verdict' : id); await run(z); await wait(500 * s);
  } else if (slot === 'one') {      // a single 1, and then two together: there and back again
    const [a, b] = [stage.querySelector('[data-pile="0"]'), stage.querySelector('[data-pile="1"]')], at = [{ ...live0, w: pw, h: ph }, { x: W / 2 + col, y: cy, w: ph, h: pw }], turn = (e, p, rot, late) => anim(e, { transform: [getComputedStyle(e).transform, `translate(${p.x - pw / 2}px,${p.y - ph / 2}px) rotate(${rot}deg)`] }, 420 * s, { delay: late, easing: 'cubic-bezier(.3,.6,.2,1)' });
    let up = 0; for (const hops of [1, 2]) {
      if (!live()) return; const piles = up ? [at[1], at[0]] : [at[0], at[1]], els = up ? [b, a] : [a, b], late = id === 'wake' ? 560 : 130, seen = p => ({ x: p.x, y: p.y, w: pw, h: ph });
      const ms = run({ ...c, piles: piles.map((p, i) => (i && hops === 2 ? { x: p.x, y: p.y, w: ph, h: pw } : seen(p))), hops, rock(n, i, [dx, dy]) { const d = Math.hypot(dx, dy) || 1; els[n].firstChild.animate({ translate: ['0 0', `${dx / d * 8 * k}px ${dy / d * 8 * k}px`, '0 0'], filter: ['brightness(2.6)', 'brightness(1.4)', 'brightness(1)'], offset: [0, .3, 1] }, { duration: 300 * s, easing: 'ease-out' }); } });
      if (hops % 2) { turn(els[0], up ? at[1] : at[0], 90, late * s); turn(els[1], up ? at[0] : at[1], 0, late * s); up = 1 - up; }
      await wait((ms + 900) * s);
    }
  } else if (slot === 'win') {
    for (const e of all('mine')) anim(e, { opacity: [1, 0], translate: ['0 0', '0 -60px'] }, 300 * s);
    warm(slot, id); const w = phone ? 250 : 360, bh = phone ? 84 : 112, coin = stage.querySelector('.stoken'), jump = [...stage.querySelectorAll('.sc img')];
    const word = await run({ ...c, sx: mine.x, sy: mine.y, x: mine.x, y: mine.y, w, h: bh, token: { x: W / 2, y: cy, w: tw }, spots: [live0, { x: W / 2 + col, y: cy }, stock, heap], seats: [foe], beat: z => hop(jump, z, s), coin: ms => coin.animate({ opacity: [0, 0] }, ms) }); if (!live()) return;
    const t = put('<b>Winner</b><span>You emptied your hand first</span>', word?.x ?? mine.x, word?.y ?? mine.y, w, bh, 4600 * s, 'stagewin'); anim(t, { opacity: [0, 1, 1], transform: ['scale(1.500)', 'scale(.97)', 'none'] }, 420 * s); M.flash(word?.x ?? mine.x, word?.y ?? mine.y, w * 1.1, '#ffe07a', { h: bh * 1.9, life: 480 });
    await wait(3700 * s); if (!live()) return; anim(t, { opacity: [1, 0] }, 400 * s); await wait(900 * s);
  } else if (slot === 'six') {      // two 6s on their own, then two together: that is every side of the card
    const y = mine.y - h * .5; let z = 5;
    for (const suits of [['prism'], ['lightning'], ['luck', 'smoke']]) {
      let last;
      suits.forEach((q, i) => {
        stage.insertAdjacentHTML('beforeend', card(q + '-6', live0.x, cy, ph, 0)); const e = last = stage.lastChild; e.style.zIndex = z++;
        anim(e, { transform: [`translate(${mine.x - ph * .32}px,${mine.y - ph / 2}px) rotate(${6 - i * 9}deg) scale(${h / ph})`, e.style.transform], opacity: [0, 1, 1], offset: [0, .15, 1] }, 420 * s, { delay: i * 130 * s, fill: 'backwards', easing: 'cubic-bezier(.3,.6,.2,1)' });
      });
      T.sfx('cards', { n: suits.length }); await wait((420 + (suits.length - 1) * 130) * s); if (!live()) return; T.sfx('place', {}); M.land?.(live0.x, cy, ph * .8); await wait(170 * s); if (!live()) return;
      run({ ...c, from: { x: mine.x, y }, card: { x: live0.x, y: cy, w: pw, h: ph }, el: () => last.firstChild, count: suits.length }); await wait(900 * s); if (!live()) return;
    }
  } else if (slot === 'eight') { run(c); await wait(1500 * s); }
  else if (slot === 'seven') { await run(c); await wait(900 * s); }
  else if (slot === 'revive') {
    const how = await run({ ...c, foeEl: ghost, rise(tone) { ghost.classList.add('risen'); stand(ghost, s, tone); } }); if (!live()) return;
    const own = all('theirs'); own.forEach(e => { e.style.opacity = ''; });
    await gift(how, own.map(e => { const r = e.getBoundingClientRect(); return { e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), s); await wait(1100 * s);
  }
  else if (slot === 'ten') for (const dir of [-1, 1]) { run({ ...c, x: W / 2, y: cy, w: tw, dir }); T.sfx('coin', { toss: 300 * s, roll: 700 * s }); anim(stage.querySelector('.stoken').firstElementChild, { transform: ['perspective(400px) rotateY(0)', 'perspective(400px) rotateY(540deg)'] }, 1000 * s, { easing: 'ease-in-out' }); await wait(1700 * s); if (!live()) return; }
  else if (slot === 'five') {
    // First the 5 is played, and then the card you discard with it is destroyed.
    const e = all('mine')[3], r = e.getBoundingClientRect(), BURN = 800, RISE = 430, played = all('mine')[2], z = ph / h; played.style.zIndex = 4; T.sfx('cards', { n: 1 });
    anim(played, { transform: [played.style.transform, `translate(${live0.x - h * .32}px,${cy - h / 2}px) rotate(0deg) scale(${z})`] }, 380 * s, { easing: 'cubic-bezier(.3,.1,.3,1)' }); await wait(400 * s); if (!live()) return; T.sfx('place', {}); M.land?.(live0.x, cy, ph * .8); await wait(380 * s); if (!live()) return;
    e.style.zIndex = 5; anim(e, { translate: ['0 0', `0 ${-h * .32}px`] }, 260 * s); await wait(420 * s); if (!live()) return; const up = h * .32, laid = () => { e.style.cssText = `width:${pw}px;height:${ph}px;transform:translate(${heap.x - pw / 2}px,${heap.y - ph / 2}px) rotate(90deg);z-index:6`; };
    if (run.run) {      // it comes back on the discard pile
      e.style.opacity = 0; e.getAnimations().forEach(a => a.cancel());
      await run.run([{ pic: e.querySelector('img'), from: { x: r.left + r.width / 2, y: r.top + r.height / 2 - up, w: h * .64, h, rot: 4 }, to: { x: heap.x, y: heap.y, w: pw, h: ph, rot: 90 }, done() {
        laid(); M.motes?.(heap.x, heap.y, 12, '#ffcf70', { dx: ph / 2, dy: pw / 2 });
      } }], live);
      return void await wait(700 * s);
    }
    T.sfx('scorch', { ms: BURN * s }); e.style.maskImage = 'linear-gradient(#000 47%, #0000 53%)'; e.style.maskSize = '100% 220%'; anim(e, { maskPosition: ['0 0%', '0 100%'], filter: ['brightness(1)', run.filter, 'brightness(.5)'] }, BURN * s, { easing: 'linear' });
    M.flash(r.left + r.width / 2, r.bottom - up, r.width * 2.4, run.flash, { life: 420 }); every(c, BURN, q => { flames(run, r.left + r.width / 2, r.bottom - up - q * r.height, r.width, r.height * .62); });
    await wait((BURN + 60) * s); if (!live()) return;
    // The embers find each other again on the discard pile.
    for (let i = 0; i < 26; i++) M.cast?.({ k: 'spark', from: { x: r.left + R(0, r.width), y: r.top - up + R(0, r.height) }, via: { x: r.left + R(-60, 160), y: heap.y + R(-30, 60) }, goal: { x: heap.x + R(-.4, .4) * ph, y: heap.y + R(-.4, .4) * pw }, face: 1, w: R(12, 26), h: R(3, 6), life: R(300, 480), c: run.spark, c2: run.ember, in: .1, out: .2 });
    await wait(320 * s); if (!live()) return;
    e.getAnimations().forEach(a => a.cancel()); e.style.maskImage = e.style.maskSize = ''; laid(); T.sfx('revive', { ms: RISE * s }); anim(e, { clipPath: ['inset(0 0 0 100%)', 'inset(0 0 0 0)'], filter: [run.filter, 'brightness(1)'] }, RISE * s, { easing: 'linear' }); every(c, RISE, q => flames(run, heap.x, heap.y + pw / 2 - q * pw, ph, pw * .55, true));
    await wait(1300 * s);
  }
}
function stop() { showing++; wind?.stop(); breeze?.stop(); for (const q of ['gate', 'shatter']) $(q)?.remove(); for (const q of ['fx', 'under']) $(q).textContent = ''; M.clear?.(); }
const aim = window.TrinityAim && undone.kit ? window.TrinityAim(T, undone.kit) : null;      // Roulette: aim.js
const ascend = window.TrinityRise && undone.kit ? window.TrinityRise(T, undone.kit) : null;      // a new rank: rise.js
return { ...ALL, aim, rise: ascend?.rise, pieces, zeroWarm: undone.warm, hop, warm, wind, breeze, page: travel.page, ready: travel.ready, paint: colour.ready, flames, gift, stand, show, stop, busy: () => showing };
};
