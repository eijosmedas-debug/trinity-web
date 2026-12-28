/* What becomes of a card you discard with a 5, from the store: it is destroyed in your hand, and turns up on the
   discard pile the same way. effects.js gives these out in the slot 'five', beside the colours of the fire.

   run(list, live): plays it for every card in the list, together. A card: {pic: its picture, from and to: {x, y, w, h, rot},
   middle, size and turn in degrees, at: ms to wait first, done(): it lies there now}. Everything is painted on one canvas. */
window.TrinityVanish = T => {
const { M } = T, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), mix = (a, b, q) => a + (b - a) * q, clamp = q => Math.max(0, Math.min(1, q));
const soft = q => q * q * (3 - 2 * q), out = q => 1 - (1 - q) ** 3, into = q => q * q * q, back = q => 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2, rad = Math.PI / 180;
/* The card as a picture of its own, w by h, with round corners. ash: how much of a colour lies over it. */
function sheet(pic, w, h, q, ash) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(w * q)); c.height = Math.max(1, Math.round(h * q));
  x.beginPath(); x.roundRect(0, 0, c.width, c.height, c.width * .07); x.clip(); x.drawImage(pic, 0, 0, c.width, c.height);
  if (ash) { x.globalAlpha = ash[1]; x.fillStyle = ash[0]; x.fillRect(0, 0, c.width, c.height); }
  return c;
}
/* From a spot on the card (-.5 to .5 both ways) to a spot on the screen. */
const spot = (a, u, v) => { const X = u * a.w, Y = v * a.h, c = Math.cos(a.rot * rad), s = Math.sin(a.rot * rad); return [a.x + X * c - Y * s, a.y + X * s + Y * c]; };
const whole = (x, a, pic, q, alpha = 1) => { x.save(); x.globalAlpha = alpha; x.translate(a.x, a.y); x.rotate(a.rot * rad); x.drawImage(pic, -a.w / 2, -a.h / 2, a.w, a.h); x.restore(); };

/* ---------- pieces ----------
   Cracks run through the card, it holds for a moment, and breaks. On the pile the pieces find each other again. */
/* The part of a shape on one side of the line through p with normal n. */
const cut = (shape, [px, py], [nx, ny]) => shape.flatMap((a, i) => { const b = shape[(i + 1) % shape.length], da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny, l = da >= 0 ? [a] : []; if (da >= 0 !== db >= 0) { const f = da / (da - db); l.push([mix(a[0], b[0], f), mix(a[1], b[1], f)]); } return l; });
const shards = { ms: 1620, sound: 'shards', make(o, k) {
  const { from, to } = o, pic = sheet(o.pic, from.w, from.h, o.q), w = from.w, h = from.h, hit = [R(-.16, .16) * w, R(-.2, .1) * h], card = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], seen = {}, seeds = [], once = (id, f) => { if (!seen[id]) { seen[id] = 1; f(); } };
  // Small pieces near the blow, larger ones further out: every seed keeps the ground that is nearest to it.
  for (let r = 0, i = 0; i < 26; i++) { const a = i * 2.4 + R(-.35, .35); r = Math.sqrt(i / 26) ** 1.25 * h * .62; const s = [hit[0] + Math.cos(a) * r * .72, hit[1] + Math.sin(a) * r]; if (Math.abs(s[0]) < w * .52 && Math.abs(s[1]) < h * .52) seeds.push(s); }
  for (const s of [[-.4, -.42], [.4, -.42], [-.4, .42], [.4, .42]]) seeds.push([s[0] * w + R(-8, 8), s[1] * h + R(-8, 8)]);
  const list = seeds.map(s => {
    let shape = card; for (const z of seeds) if (z !== s && shape.length) shape = cut(shape, [(s[0] + z[0]) / 2, (s[1] + z[1]) / 2], [s[0] - z[0], s[1] - z[1]]);
    if (shape.length < 3) return null;
    const c = shape.reduce((p, q) => [p[0] + q[0] / shape.length, p[1] + q[1] / shape.length], [0, 0]), dx = c[0] - hit[0], dy = c[1] - hit[1], d = Math.hypot(dx, dy) || 1, push = (R(90, 210) * (1.25 - .5 * d / h)) * k, path = new Path2D(), size = to.w / w;
    shape.forEach((p, i) => path[i ? 'lineTo' : 'moveTo'](p[0] - c[0], p[1] - c[1])); path.closePath();
    const [ax, ay] = spot(from, c[0] / w, c[1] / h), [bx, by] = spot(to, c[0] / w, c[1] / h), t = from.rot * rad, vx = (dx * Math.cos(t) - dy * Math.sin(t)) / d, vy = (dx * Math.sin(t) + dy * Math.cos(t)) / d;
    return { c, path, a: [ax, ay], b: [bx, by], d: d / h, vx: vx * push + R(-26, 26) * k, vy: vy * push - R(20, 90) * k, spin: R(-2.6, 2.6), flip: R(2.5, 7), tilt: R(0, TAU), late: R(0, .1), size };
  }).filter(Boolean).sort((p, q) => q.d - p.d);
  const BREAK = .24, HOME = .56, END = .94;
  const cracks = (x, upTo, light, big) => { for (const s of list) { const f = clamp((upTo - s.d) * 3); if (f <= 0) continue; x.save(); x.translate(s.c[0], s.c[1]); x.globalCompositeOperation = 'lighter'; for (const [lw, a, tone] of big) { x.globalAlpha = a * f * light; x.lineWidth = lw; x.strokeStyle = tone; x.stroke(s.path); } x.restore(); } };
  return { under() {}, over(x, q, t) {
    if (q < BREAK) {
      const f = q / BREAK, shake = f > .12 ? 1.2 + 3.2 * f * f : 0; x.save(); x.translate(from.x + R(-shake, shake), from.y + R(-shake, shake)); x.rotate(from.rot * rad); x.drawImage(pic, -w / 2, -h / 2, w, h);
      cracks(x, .12 + out(f) * 1.05, .55 + .45 * f, [[4, .2, '#ffb54a'], [.9, .9, '#fff8e6']]); x.restore();
      once('blow', () => { const [X, Y] = spot(from, hit[0] / w, hit[1] / h); M.flash(X, Y, w * 1.5, '#ffe0a0', { life: 260 }); M.sparks(X, Y, 14, '#ffe9bd', { speed: [80, 420], c2: '#d08a30' }); T.quake(2.5, 160); });
      return;
    }
    once('break', () => { M.flash(from.x, from.y, h * 1.9, '#ffd690', { life: 300 }); M.shards(from.x, from.y, 34, '#f6dfae', '#6b4a22', { dx: w * .4, dy: h * .4, speed: [90, 640] }); M.cast?.({ k: 'ring', x: from.x, y: from.y, w: h * 2.1, s0: .3, s1: 1, life: 420, c: '#ffd27a', a: .7, in: 0, out: .8 }); T.quake(6, 300); });
    const s1 = (q - BREAK) * 4.2;
    for (const s of list) {
      const e = soft(clamp((q - HOME - s.late) / (END - HOME - .1))), fly = out(clamp((q - BREAK) / .3)), X = mix(s.a[0] + s.vx * fly, s.b[0], e), Y = mix(s.a[1] + s.vy * fly + 60 * k * s1 * s1 * (1 - e) * .55, s.b[1], e) - Math.sin(Math.PI * e) * 46 * k, turn = mix(from.rot * rad + s.spin * fly * 1.25, to.rot * rad, e), wave = fly * (1 - e), z = mix(1, s.size, e) * (1 + .14 * wave), f = Math.cos(s.flip * fly * (1 - e));
      x.save(); x.translate(X, Y); x.rotate(turn); x.rotate(s.tilt); x.scale(1, Math.abs(f) < .06 ? .06 : Math.abs(f)); x.rotate(-s.tilt); x.scale(z, z);
      x.save(); x.shadowColor = '#000a'; x.shadowBlur = 7 * wave; x.shadowOffsetY = 10 * wave; x.fillStyle = '#171310'; x.fill(s.path); x.restore();
      x.save(); x.translate(1.5 * wave, 3.4 * wave); x.fillStyle = '#b98a45'; x.globalAlpha = wave; x.fill(s.path); x.restore();      // how thick it is
      x.save(); x.clip(s.path); if (f > 0) x.drawImage(pic, -s.c[0] - w / 2, -s.c[1] - h / 2, w, h); else { x.fillStyle = '#4a3820'; x.fill(s.path); } { const at = (s1 * 1.1 + s.late * 9 + (s.c[0] / w + .5)) % 1.6 - .3, gl = x.createLinearGradient(-w * .5, -h * .3, w * .5, h * .3); for (const [o, col] of [[at - .16, '#fff0'], [at, '#fffbeecc'], [at + .05, '#ffffff'], [at + .09, '#ffe2a866'], [at + .22, '#fff0']]) gl.addColorStop(clamp(o), col); x.globalAlpha = wave * .85; x.fillStyle = gl; x.fill(s.path); }      // the light runs over it as it turns
      x.globalAlpha = .4 * wave * (1 - Math.abs(f)); x.fillStyle = '#fff0c8'; x.fill(s.path); x.restore();
      x.globalAlpha = Math.min(1, .35 + wave); x.lineWidth = 1; x.strokeStyle = '#fff2d6'; if (q < END) x.stroke(s.path);
      x.restore();
    }
    if (q >= END) { once('home', () => { M.flash(to.x, to.y, to.h * 1.7, '#ffe0a0', { life: 340 }); M.sparks(to.x, to.y, 18, '#ffe9bd', { speed: [60, 380], c2: '#d08a30' }); T.quake(2.5, 150); }); x.save(); x.translate(to.x, to.y); x.rotate(to.rot * rad); x.scale(to.w / w, to.h / h); cracks(x, 9, 1 - (q - END) / (1 - END), [[6, .35, '#ffb54a'], [2, 1, '#fff6dd']]); x.restore(); }
  } };
} };

async function run(kind, cards, live) {
  const W = innerWidth, H = innerHeight, k = W < 760 ? .62 : 1, s = Math.max(.6, T.speed()), box = document.createElement('div'), c = document.createElement('canvas'), q = Math.min(cards.length > 2 ? 1 : 1.5, devicePixelRatio || 1), x = c.getContext('2d');
  c.width = W * q; c.height = H * q; c.style.cssText = `position:absolute;inset:0;width:${W}px;height:${H}px`; box.className = 'vanish'; box.style.cssText = 'inset:0;translate:none'; box.append(c); T.$('fx').append(box);
  const ms = kind.ms * s, jobs = cards.map(o => ({ o, at: o.at || 0, over: false, art: kind.make({ ...o, q }, k, cards.length) }));
  for (const j of jobs) T.sfx(kind.sound, { ms, pan: T.panOf(j.o.from.x), to: T.panOf(j.o.to.x), vol: 1 / Math.sqrt(cards.length) }, j.at);
  const t0 = performance.now();
  await new Promise(end => { (function step() {
    if (!live()) { box.remove(); return end(); }
    const t = performance.now() - t0; x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, W, H);
    for (const layer of ['under', 'over']) for (const j of jobs) { const p = (t - j.at) / ms; if (p >= 1) { if (!j.over) { j.over = true; j.o.done(); } } else j.art[layer](x, Math.max(0, p), t); }
    if (jobs.every(j => j.over)) { box.remove(); return end(); }
    requestAnimationFrame(step);
  })(); });
}
/* Drawn once out of sight, so that the first card does not have to wait while the browser gets ready for these shapes. */
function warm(id) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), pic = sheet(c, 90, 140, 1), a = { x: 120, y: 120, w: 90, h: 140, rot: 3 }; c.width = c.height = 260; c.style.cssText = 'position:absolute;left:0;top:0;opacity:.01;pointer-events:none';
  T.$('fx').append(c); { x.save(); x.shadowColor = '#000a'; x.shadowBlur = 6; x.fill(new Path2D('M10 10 60 20 30 70Z')); x.restore(); whole(x, a, pic, 1, .8); }
  setTimeout(() => c.remove(), 300);
}
const slot = {}; for (const [id, kind] of Object.entries({ shards })) slot[id] = { run: (cards, live) => run(kind, cards, live), warm: () => warm(id) };
return { slot };
};
