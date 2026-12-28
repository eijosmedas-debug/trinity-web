/* The scoreboard after a game. Everybody starts where they stood, and then they fight: whoever did better rams their way up past
   the ones above them, the winner last. A click goes straight to the end.
   TrinityBoard.show(list, rows, from, o): rows in their final order, [{p, me, face, name, note, won, out, wins, extra, had}].
   from: the players in the order they stood before. o.calm: no motion. Gives a promise for when it is over. */
window.TrinityBoard = (() => {
'use strict';
const wait = ms => new Promise(r => setTimeout(r, ms)), R = (a, b) => a + Math.random() * (b - a), sfx = (n, o) => window.TrinitySound?.play(n, o);
const CROWN = '<svg class="sb-crown" viewBox="0 0 48 34" aria-hidden="true"><path d="M4 30h40l3-21-12 8L24 2 13 17 1 9z"/><path class="band" d="M4 30h40v3H4z"/><circle cx="24" cy="22" r="3"/><circle cx="12" cy="23" r="2"/><circle cx="36" cy="23" r="2"/></svg>';
/* The first game has nothing to start from: the winner comes from the very bottom, and the others stand in pairs the wrong way round. */
function mixed(to) { const r = to.slice(1); for (let i = 0; i + 1 < r.length; i += 2) [r[i], r[i + 1]] = [r[i + 1], r[i]]; return [...r, to[0]]; }
/* Sparks, waves and embers over the whole dialog. */
function sparks(host) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1); c.className = 'sb-fx'; c.width = innerWidth * k; c.height = innerHeight * k; host.append(c); let live = [], on = false, t0 = 0;
  const draw = now => {
    const dt = Math.min(.04, (now - t0) / 1000); t0 = now; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.globalCompositeOperation = 'lighter'; live = live.filter(p => (p.t += dt) < p.life);
    for (const p of live) {
      if (p.t < 0) continue; const u = p.t / p.life;
      if (p.ring) { const r = p.ring * (1 - (1 - u) ** 3); g.globalAlpha = .75 * (1 - u) ** 1.5; g.strokeStyle = p.c; g.lineWidth = 1 + 4 * (1 - u); g.beginPath(); g.ellipse(p.x, p.y, r, r * .42, 0, 0, 7); g.stroke(); continue; }
      if (p.glow) { const s = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.glow); s.addColorStop(0, p.c); s.addColorStop(1, '#0000'); g.globalAlpha = (1 - u) ** 2; g.fillStyle = s; g.fillRect(p.x - p.glow, p.y - p.glow, p.glow * 2, p.glow * 2); continue; }
      p.vy += p.g * dt; p.vx *= 1 - 1.6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, 2.2 * (1 - u)); g.strokeStyle = p.c; g.lineWidth = p.w * (1 - .6 * u); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * p.len, p.y - p.vy * p.len); g.stroke();
    }
    if (live.length) requestAnimationFrame(draw); else { on = false; g.clearRect(0, 0, innerWidth, innerHeight); }
  };
  const add = l => { live.push(...l); if (!on) { on = true; t0 = performance.now(); requestAnimationFrame(draw); } }, tone = gold => ['#fff4d0', '#ffd27a', '#ffab3d', gold ? '#ffe9a8' : '#ff6a3a'][Math.random() * 4 | 0];
  return {
    off() { live = []; c.remove(); },
    hit(x, y, n, hard) { add([{ glow: 60 + 60 * hard, x, y, c: '#ffd9a0cc', t: 0, life: .22 }, ...Array.from({ length: n }, () => { const a = R(-Math.PI, 0) + (Math.random() < .3 ? Math.PI : 0), v = R(120, 520) * (.7 + .6 * hard); return { x: x + R(-8, 8), y, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * .7, g: 900, w: R(1, 2.6), len: .03, c: tone(), t: 0, life: R(.25, .7) }; })]); },
    crown(r, small) { const x = r.left + r.width / 2, y = r.top + r.height / 2; add([{ glow: r.width * .55, x, y, c: '#ffcf7a99', t: 0, life: .7 }, ...[0, .1, .2].map(d => ({ ring: r.width * (small ? .6 : .85), x, y, c: '#ffd98a', t: -d, life: .9 })), ...Array.from({ length: small ? 40 : 110 }, () => { const s = Math.random() < .5 ? -1 : 1, q = Math.random(); return { x: r.left + r.width * q, y: r.top + (Math.random() < .5 ? 0 : r.height), vx: s * R(20, 340), vy: R(-430, -60), g: 420, w: R(1, 3), len: .022, c: tone(true), t: -R(0, .12), life: R(.6, 1.6) }; })]); },
    embers(r) { add(Array.from({ length: 34 }, () => ({ x: r.left + r.width * Math.random(), y: r.bottom + R(-6, 6), vx: R(-14, 14), vy: R(-90, -30), g: -10, w: R(.8, 1.8), len: .05, c: tone(true), t: -R(0, 1.6), life: R(.9, 2) }))); },
  };
}
function rowOf(r) {
  const li = document.createElement('li'); li.className = `sb${r.me ? ' me' : ''}${r.won ? ' won' : ''}${r.out ? ' out' : ''}`; li.dataset.p = r.p;
  li.innerHTML = `<b class="sb-no"></b><i class="sb-face">${r.face}</i><p class="sb-who"><strong></strong><small></small></p><span class="sb-end">${r.extra || ''}${r.wins || ''}</span>${r.had || ''}`;
  li.querySelector('strong').textContent = r.name; li.querySelector('small').textContent = r.note; return li;
}
const label = text => { const li = document.createElement('li'); li.className = 'sb-group'; li.innerHTML = `<span>${text}</span>`; return li; };
let run = 0;
async function show(list, rows, from, o = {}) {
  const me = ++run, host = list.closest('dialog'), li = new Map(rows.map(r => [r.p, rowOf(r)])), to = rows.map(r => r.p), number = () => [...list.querySelectorAll('.sb')].forEach((e, i) => { e.firstChild.textContent = i + 1; });
  host.querySelectorAll('.sb-fx').forEach(e => e.remove()); list.className = 'sb-list'; let skip = !!o.calm;
  const start = from && from.length === to.length && to.every(p => from.includes(p)) ? from : mixed(to), first = li.get(to[0]);
  list.replaceChildren(...(skip ? to : start).map(p => li.get(p))); number();
  /* Everybody in place, the best one crowned, and the groups named. */
  const settle = () => {
    list.replaceChildren(...to.map(p => li.get(p))); number(); list.classList.add('done'); first.classList.add('first'); first.querySelector('.sb-face').insertAdjacentHTML('beforeend', CROWN);
    (o.groups || []).forEach(g => { const e = li.get(g.before); if (e) e.before(label(g.text)); });
  };
  if (skip) return settle();
  const fx = sparks(host), jump = () => { skip = true; }, gone = () => me !== run || !host.open, move = (e, f, ms, x = {}) => e.animate(f, { duration: ms, easing: 'ease-out', ...x }); list.addEventListener('pointerdown', jump);
  await fight(list, start.map(p => ({ e: li.get(p), rank: to.indexOf(p) })), fx, () => skip || gone());
  list.removeEventListener('pointerdown', jump); if (gone()) return fx.off();
  /* From wherever everybody is right now they glide to their places, and the winner lands. */
  const was = new Map([...li].map(([p, e]) => [p, e.getBoundingClientRect().top])); li.forEach(e => { e.style.transform = ''; e.classList.remove('up', 'hurt'); }); settle();
  for (const [p, e] of li) { const by = was.get(p) - e.getBoundingClientRect().top; if (e !== first && Math.abs(by) > 1) move(e, { transform: [`translateY(${by}px)`, 'none'] }, 380, { easing: 'cubic-bezier(.22,.9,.3,1)' }); }
  const r = first.getBoundingClientRect(), seen = r.bottom > 0 && r.top < innerHeight; o.landed?.(); if (seen) { fx.crown(r, !first.classList.contains('me')); setTimeout(() => !gone() && fx.embers(first.getBoundingClientRect()), 260); }
  move(first, { transform: [`translateY(${was.get(to[0]) - r.top}px) scale(1.05)`, 'scale(.992)', 'none'], filter: ['brightness(1.8)', 'brightness(1.1)', 'none'] }, 420, { easing: 'cubic-bezier(.22,.9,.3,1)' }); move(first.querySelector('.sb-crown'), { transform: ['translateY(-60px) rotate(-20deg) scale(1.8)', 'translateY(2px) rotate(-8deg) scale(.96)', 'none'], opacity: [0, 1, 1] }, 420, { easing: 'cubic-bezier(.5,0,.8,.7)' });
  list.querySelectorAll('.sb-group').forEach(e => move(e, { opacity: [0, 1] }, 380));
  const pip = first.querySelector('.pips i.new'); if (pip) move(pip, { transform: ['scale(7)', 'scale(.8)', 'none'], opacity: [0, 1, 1], filter: ['brightness(3)', 'brightness(2.4)', 'none'] }, 520, { delay: 200, fill: 'backwards' }).finished.then(() => { if (gone()) return; const q = pip.getBoundingClientRect(); sfx('added'); fx.hit(q.left + q.width / 2, q.top + q.height / 2, 26, .5); }, () => {});
  await wait(420); setTimeout(() => { if (me === run) fx.off(); }, 5000);
}
/* One movement from beginning to end. The rows lie where they stood; everybody who did better than somebody above them sweeps up past all of
   those at once, the winner last, and the next one starts while the one before is still on the way. Whoever is passed is knocked aside and springs into the row below. */
function fight(list, rows, fx, stop) {
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0, box = list.getBoundingClientRect(), wide = box.width;
  rows.forEach((r, i) => Object.assign(r, { h: r.e.offsetHeight, y0: r.e.offsetTop, y: r.e.offsetTop, vy: 0, x: i % 2 ? 46 : -46, vx: 0, a: 0, va: 0, seen: 0 }));
  const top = rows[0].y0, order = [...rows], best = [...rows].sort((a, b) => a.rank - b.rank), slot = k => { let y = top; for (let i = 0; i < k; i++) y += order[i].h + gap; return y; };
  // Who has to climb, and when: the worst first.
  const after = r => { const i = order.indexOf(r); return order.slice(0, i).filter(o => o.rank > r.rank).length; };
  const climbs = [...best].reverse().map(r => ({ r, n: 0 })), LEAD = 190; let at = LEAD, next = 0, now = null; const active = new Set();
  const easy = u => (u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2);
  return new Promise(done => {
    let t = 0, last = 0;
    const frame = stamp => {
      const dt = Math.min(1 / 30, last ? (stamp - last) / 1000 : 1 / 60); last = stamp; t += dt * 1000;
      if (stop()) return done();
      // The next one sets off.
      while (next < climbs.length && t >= at) {
        const r = climbs[next++].r, n = after(r), win = r.rank === 0;
        if (n) { r.go = { t, y: r.y, ms: 250 + 62 * n + (win ? 60 : 0), n }; active.add(r); r.e.classList.add('up'); sfx('lunge', { hard: win ? 1 : .35 }); at = t + r.go.ms * (climbs[next]?.r.rank === 0 ? .72 : .5); if (win) now = r; }
        else if (win) {      // on top already: whoever is next has a go at it, and is thrown back
          const s = best[1]; if (s) { s.vy = -760; sfx('lunge', { hard: .5 }); s.bump = t + 70; }
          now = r; r.held = t + 260;
        }
      }
      const boost = rows.length > 1 && best[1].bump && t >= best[1].bump ? best[1] : null;
      if (boost) { boost.bump = 0; const w = best[0]; w.vx += 260; w.va += 40; boost.vx -= 320; hit(w, boost, .9); }
      for (const r of [...active]) {
        const u = Math.min(1, (t - r.go.t) / r.go.ms), i = order.indexOf(r); let goal = top; for (let k = 0; k < i; k++) if (order[k].rank < r.rank) goal += order[k].h + gap;
        r.go.to = r.go.to === undefined ? goal : r.go.to + (goal - r.go.to) * (1 - Math.exp(-14 * dt));      // somebody better came past: the place moves down softly
        const y = r.go.y + (r.go.to - r.go.y) * easy(u); r.vy = (y - r.y) / dt; r.y = y;
        for (let k = order.indexOf(r); k > 0 && order[k - 1].rank > r.rank; k--) {      // past the middle of the row above: that one gives way
          const o = order[k - 1]; if (r.y > slot(k - 1) + o.h * .55) break;
          order[k - 1] = r; order[k] = o; number(); const hard = r.rank === 0 ? (k === 1 ? 1 : .6) : .35, side = r.go.n++ % 2 ? 1 : -1;
          o.vx += side * (190 + 200 * hard); o.va += side * (20 + 26 * hard); o.vy += 260 * hard; o.lit = 1; hit(r, o, hard);
        }
        if (u >= 1) { active.delete(r); r.e.classList.remove('up'); }
      }
      let calm = !active.size && next >= climbs.length;
      rows.forEach((r, i) => {
        if (!active.has(r)) { const g = slot(order.indexOf(r)); r.vy += ((g - r.y) * 320 - r.vy * 30) * dt; r.y += r.vy * dt; }
        r.vx += (-r.x * 260 - r.vx * 24) * dt; r.x += r.vx * dt; r.va += (-r.a * 260 - r.va * 20) * dt; r.a += r.va * dt; r.seen = Math.min(1, r.seen + dt * 6); r.lit = Math.max(0, (r.lit || 0) - dt * 4.5);
        const up = active.has(r) ? Math.sin(Math.PI * Math.min(1, (t - r.go.t) / r.go.ms)) : 0;
        r.e.style.transform = `translate3d(${r.x.toFixed(2)}px,${(r.y - r.y0).toFixed(2)}px,0) rotate(${r.a.toFixed(3)}deg) scale(${(1 + .022 * up).toFixed(4)})`; r.e.style.opacity = r.seen < 1 ? r.seen : ''; r.e.style.filter = r.lit > .02 ? `brightness(${(1 + r.lit).toFixed(2)})` : ''; r.e.classList.toggle('hurt', r.lit > .3);
      });
      // Once the winner is there, the landing takes over from where everybody is.
      if (calm && (!now || !now.held || t > now.held)) { rows.forEach(r => { r.e.style.opacity = r.e.style.filter = ''; }); return done(); }
      requestAnimationFrame(frame);
    };
    const number = () => order.forEach((r, i) => { r.e.firstChild.textContent = i + 1; });
    const hit = (r, o, hard) => { const v = list.getBoundingClientRect(), base = v.top - list.offsetTop, y = base + Math.min(r.y + r.h, o.y + o.h) - 6; sfx('clash', { hard: hard * .8, pan: R(-.3, .3) }); for (const q of [R(.1, .3), R(.6, .88)]) fx.hit(v.left + wide * q, y, 10 + 18 * hard, hard * .8); };
    requestAnimationFrame(frame);
  });
}
return { show };
})();
