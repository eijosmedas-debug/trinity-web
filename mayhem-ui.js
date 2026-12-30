/* Mayhem at the table: choosing and revealing augments, the augment cards beside every player, what happens when
   one is used, and the questions they ask. ui.js lends the table (T) and calls the pieces returned here. */
window.TrinityMayhemUI = T => {
'use strict';
const { $, wait, sfx, M, say, big, animate, move, layout, handSpot, need, choices, answer, nameOf, verb, plural, calm, tip } = T;
const { Mayhem, BY, GAMBIT, EXTRAS, WINS, champion } = TrinityMayhem;
const GLOW = { green: '#5fd06c', blue: '#58b0ff', red: '#ff4d45' }, pic = id => `art/aug-${id}.webp`, rarity = id => id.split('-')[0];
const on = () => T.game instanceof Mayhem, pace = () => Math.max(.6, T.speed), whose = i => (i === 0 ? 'your' : nameOf(i) + '’s'), whom = i => (i === 0 ? 'you' : nameOf(i));
const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };

/* ---------- the match ---------- */
let match = null, wished = null, open = null;
/* Called for every new game: the next one of this match, or the first of a new one. */
function begin(n) {
  const net = TrinityOnline.table?.match;      // with others the match is kept on the server
  if (net) { match = { ...net, wins: [...net.wins], augs: [], round: net.round - 1, done: false, aram: TrinityHome.aram }; }
  else   if (!match || match.done || match.wins.length !== n || match.aram !== TrinityHome.aram) match = { wins: Array(n).fill(0), augs: Array.from({ length: n }, () => []), round: 0, drawn: false, aram: TrinityHome.aram };
  match.round++;
  wished = stage = dealing = null; hideCard(); putDown(); $('draft').hidden = true; $('trays').textContent = '';
  const own = TrinityHome.augments();
  if (TrinityHome.trial) return { trial: TrinityHome.trial };
  if (match.aram) return { aram: true };      // three new ones every game
  return { augs: match.augs, drawn: match.drawn, pool: i => (i === 0 ? own : null) };
}
function reset() { match = stage = dealing = null; hideCard(); putDown(); $('draft').hidden = true; $('trays').textContent = $('fates').textContent = ''; document.body.classList.remove('emped', 'nopower'); }
/* The next game starts from the portraits, not from this table. */
const fresh = () => !!TrinityOnline.table?.match && TrinityOnline.table.match.round === 1;
function over(ranking) {
  const g = T.game;
  match.drawn = g.modes.some(m => m.id === 'random' && !m.undo);
  match.augs = g.takeHome();
  const from = match.board; for (const r of ranking) if (r.place === 1) match.wins[r.p]++;
  // On the scoreboard those with the most wins stand on top, and equal ones as they came in this game.
  const order = [...ranking].sort((a, b) => match.wins[b.p] - match.wins[a.p] || a.place - b.place); match.board = order.map(r => r.p);
  const best = champion(match.wins), mine = ranking.find(r => r.p === 0).place;
  match.done = best >= 0;
  return {
    mine: best === 0,
    title: match.done ? best === 0 ? 'You win the match!' : `${nameOf(best)} wins the match` : mine === 1 ? 'You win this game!' : `You came ${T.ordinal(mine)}`,
    again: match.done ? 'New match' : 'Next game', done: match.done, from, order, wins: i => match.wins[i], pips: (i, fresh) => pips(i, fresh),
    had: i => { const ids = [...new Set(g.players[i].augs.map(a => a.id))]; return ids.length ? `<div class="end-had" aria-label="Augments">${ids.map(id => `<button type="button" class="mx ico ${rarity(id)}" data-id="${id}" title="${BY[id].name}" aria-label="${BY[id].name}" style="background-image:url(${pic(id)});--s:34px;width:34px;height:34px"><em></em></button>`).join('')}</div>` : ''; },
    note: match.done ? '' : TrinityHome.trial ? 'A test: the same augments again.' : match.aram ? 'Three new random augments for everyone.' : 'Everyone keeps their augments and chooses another.',
  };
}
const pips = (i, fresh) => `<span class="pips" aria-label="${plural(match.wins[i], 'win')}">${Array.from({ length: Math.max(WINS, match.wins[i]) }, (_, k) => `<i class="${k < match.wins[i] ? 'won' : ''}${fresh && k === match.wins[i] - 1 ? ' new' : ''}"></i>`).join('')}</span>`;

/* Which game mode is being played, above the augments whenever they are chosen, handed out or shown. */
const modeTag = () => { const id = T.game.mode || TrinityHome.mode, m = Trinity.MODES[id] || Trinity.MODES.classic; return `<div class="mx-mode"><img src="${id === 'classic' ? 'art/mode-back.webp' : `art/mode-${id}.webp`}" alt=""><small>Game mode</small><b>${m.name}</b></div>`; };
/* ---------- choosing ---------- */
/* Large cards to pick one from, face down until they are dealt. items: [{id, src, name, tag, glow}] */
function buildPick(title, text, items, below = '') {
  const box = $('draft');
  box.onclick = null; box.className = 'choose'; box.hidden = false;
  box.innerHTML = `<header><h2>${title}</h2><p>${text}</p></header><div class="mx-row" style="--n:${items.length}">${items.map(o => `<button class="flip ${o.glow || 'gift'}" data-id="${o.id}" aria-label="Face-down card"><i><img src="${o.src}" alt=""><b></b></i>${o.tag ? `<em>${o.tag}</em>` : ''}</button><p class="mx-text"><b>${o.name}</b>${o.text || ''}${o.tag ? ` <i>${o.tag}.</i>` : ''}</p>`).join('')}</div>${below}<div class="mx-felt"></div>`;
  return [...box.querySelectorAll('.mx-row .flip')];
}
function turnUp(card, name) { card.classList.add('up'); card.setAttribute('aria-label', name); sfx('cards', { n: 1 }); }
/* Resolves with the place in the list of the card they click. On a phone its text beside it works as well. */
function awaitPick(items, timed) {
  const cards = [...$('draft').querySelectorAll('.mx-row .flip')];
  let over = false;
  return new Promise(done => { const takes = []; cards.forEach((c, i) => {
    const take = () => { if (over || !c.classList.contains('up')) return; over = true; c.classList.add('on'); sfx('reveal'); setTimeout(() => done(i), calm.matches ? 0 : 280); };
    c.addEventListener('click', take); c.nextElementSibling.addEventListener('click', take); takes[i] = take;
  }); if (timed) countDown(cards, () => over, () => takes[Math.floor(Math.random() * takes.length)]()); });
}
/* 2 minutes, from the moment that all cards lie open. Then one of them is taken at random. */
const PICK_MS = 120000;
function countDown(cards, over, end) {
  const bar = el('div', 'mx-clock', `<span><i></i></span><b>${T.clockText(PICK_MS / 1000)}</b>`), fill = bar.querySelector('i'), num = bar.lastChild;
  $('draft').querySelector('header').append(bar);
  let left = PICK_MS, was = performance.now(), last = 0;
  const beat = setInterval(() => {
    const n = performance.now(), d = Math.min(250, n - was); was = n;
    if (over() || !bar.isConnected || $('draft').hidden) { clearInterval(beat); bar.classList.add('done'); return; }
    if (!T.paused() && cards.every(c => c.classList.contains('up'))) left -= d;
    const s = Math.max(0, Math.ceil(left / 1000));
    fill.style.transform = `scaleX(${Math.max(0, left / PICK_MS)})`; num.textContent = T.clockText(s); bar.classList.toggle('low', s <= 10);
    if (s !== last && s && s <= 5 && !T.paused()) sfx('tick', { last: s === 1 }); last = s;
    if (left <= 0) { clearInterval(beat); bar.classList.add('done'); document.querySelector('.mx-zoom')?.remove(); end(); }
  }, 100);
}
async function pickOne(title, text, items) {
  const cards = buildPick(title, text, items);
  cards.forEach((c, i) => {
    if (!calm.matches) c.animate({ transform: ['translateY(40vh) rotate(8deg)', 'none'], opacity: [0, 1] }, { duration: 480, delay: i * 110, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
    setTimeout(() => turnUp(c, items[i].name), calm.matches ? 0 : 560 + i * 170);
  });
  return items[await awaitPick(items, true)].id;
}

/* The augments of this game on the table: three are dealt to everyone from a pile of their own. The chosen one
   goes face down in front of its owner, the others back to the pile, and when all have chosen they are turned.
   stage.seats[i] = {small: cards still to choose from, card: the chosen one, cell: the cards at the end}. */
let stage = null;
const W0 = 330, H0 = 512;
const fan3 = (k, n) => k - (n - 1) / 2;
/* Where things lie. small: an opponent's cards while they choose. big: the chosen card, large enough to read. */
function places() {
  const g = T.game, m = T.metrics(), foes = g.players.length - 1, at = i => handSpot(i);
  const pile = { x: m.W / 2, y: m.cy, w: m.phone ? 62 : 92 };
  const small = (i, k, n) => { const s = at(i), w = m.fold * W0 / H0; return { x: s.x + fan3(k, n) * w * .62, y: s.y - m.fold * .22, w, r: fan3(k, n) * 7 }; };
  const row = ring(m, foes, at);
  if (m.phone) {        // rows of three, you alone at the bottom
    const per = Math.min(3, foes), rows = Math.ceil(foes / per), w = Math.min(m.W * .28, ((m.H - 250) / (rows + 1) - 28) * W0 / H0), h = w * H0 / W0, step = h + 28;
    const big = i => { if (!i) return { x: m.W / 2, y: m.H - 40 - h / 2, w }; const k = i - 1, r = Math.floor(k / per), n = Math.min(per, foes - r * per); return { x: m.W * ((k % per) + .5) / n, y: 62 + r * step + h / 2, w }; };
    return { pile, small, big, ...row, mid: (62 + rows * step + m.H - 40 - h) / 2 };
  }
  const h = Math.min(m.H * .295, 270, (m.W / Math.max(3, foes)) * .8 * H0 / W0), w = h * W0 / H0;
  const big = i => { if (!i) return { x: m.W / 2, y: m.H - 46 - h / 2, w }; const s = at(i); return { x: Math.max(w / 2 + 14, Math.min(m.W - w / 2 - 14, s.x)), y: s.y - m.fold / 2 - 4 + h / 2, w }; };
  return { pile, small, big, ...row, mid: (Math.max(...g.players.slice(1).map(p => (at(p.i).x > m.W * .25 && at(p.i).x < m.W * .75 ? big(p.i).y + h / 2 + 26 : 60))) + m.H - 46 - h) / 2 };
}
/* When all have chosen: each card lies between its owner and the turn token, close to the token. Yours below it, those of
   the players along the top above it, and at both sides the players who sit there. out: a name on that side of the card. */
function ring(m, foes, at) {
  const cx = m.W / 2, cy = m.cy, tag = m.phone ? 21 : 25, off = m.ts / 2 + (m.phone ? 8 : 12), all = Array.from({ length: foes }, (_, k) => ({ i: k + 1, ...at(k + 1) }));
  const side = s => !m.phone && m.W >= 1180 && (s.x < m.W * .2 || s.x > m.W * .8), sides = all.filter(side), tops = all.filter(s => !side(s)).sort((a, b) => a.x - b.x);
  const spots = [], per = m.phone && tops.length > 3 ? Math.ceil(tops.length / 2) : tops.length, rows = Math.ceil(tops.length / Math.max(1, per)), head = m.phone ? 50 : 48, gap = m.phone ? 8 : 16;
  // As large as the space above the token, the space below it and the row itself allow.
  const up = tops.length ? (cy - off - head) / rows - tag - 6 : 1e4, down = m.H - cy - off - tag - 14, wideTop = (m.W - 16) / Math.max(1, per) - gap, sideW = sides.length ? (m.W / 2 - 24 - (tops.length ? per * gap / 2 : off)) / (per / 2 + 1) : 1e4;
  const w = Math.min(250, up * W0 / H0, down * W0 / H0, wideTop, sideW), h = w * H0 / W0, mine = Math.min(250, down * W0 / H0, m.phone ? w * 1.5 : w), step = Math.max(w + gap, tops.length > 1 ? Math.min(w * 1.9, (tops[1].x - tops[0].x) * .62) : 0, 0), lane = Math.min(step, (m.W - 16 - w) / Math.max(1, per - 1));
  spots[0] = { x: cx, y: cy + off + mine * H0 / W0 / 2, w: mine, out: 1 };
  tops.forEach((s, k) => { const r = Math.floor(k / per), n = Math.min(per, tops.length - r * per); spots[s.i] = { x: cx + fan3(k % per, n) * lane, y: cy - off - h / 2 - (rows - 1 - r) * (h + tag + 6), w, out: -1 }; });
  const inner = Math.max(tops.length ? (Math.min(per, tops.length) - 1) * lane / 2 + w * 1.5 + gap : 0, off + w / 2 + 20, mine / 2 + w / 2 + gap);
  sides.forEach(s => { const far = Math.max(inner, Math.min(cx - w / 2 - 12, (cx - Math.min(s.x, m.W - s.x)) * .5)); spots[s.i] = { x: s.x < cx ? cx - far : cx + far, y: cy, w, out: 1 }; });
  return { show: i => spots[i], slot: Math.max(w, tops.length > 1 ? lane : w * 1.6) };
}
const named = b => `left:${b.x}px;top:${b.y + b.out * b.w * H0 / W0 / 2 + (b.out > 0 ? 5 : -(T.metrics().phone ? 20 : 24))}px`;
/* Puts a card somewhere; it glides there from where it was. */
function glide(e, to, ms = 520, delay = 0) {
  const a = e.dataset.set && e.getBoundingClientRect(), w = e.offsetWidth;
  e.dataset.set = 1; e.style.left = to.x + 'px'; e.style.top = to.y + 'px'; e.style.setProperty('--cw', to.w + 'px'); e.style.rotate = (to.r || 0) + 'deg';
  if (!a || !ms || calm.matches) return;
  e.animate({ transform: [`translate(${a.left + a.width / 2 - to.x}px,${a.top + a.height / 2 - to.y}px) scale(${w / to.w})`, 'none'] }, { duration: ms, delay, easing: 'cubic-bezier(.3,.75,.25,1)', fill: 'backwards' });
}
const back = (cls = 'gift') => { const b = el('button', 'flip ' + cls, '<i><img alt=""><b></b></i>'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-label', 'Face-down augment'); return b; };
/* From the pile to where this card belongs in the page. */
function fromPile(c, pile, delay) {
  const r = c.getBoundingClientRect();
  c.animate({ transform: [`translate(${pile.x - r.left - r.width / 2}px,${pile.y - r.top - r.height / 2}px) scale(${pile.w / r.width}) rotate(-6deg)`, 'none'] }, { duration: 480, delay, easing: 'cubic-bezier(.3,.75,.25,1)', fill: 'backwards' });
}
async function offers() {
  const g = T.game, me = g.players[0], drawn = match.drawn;
  layout(); if (g.aram) return machine();
  const items = me.offer.map(o => ({ id: o.id, src: pic(o.id), name: BY[o.id].name, text: BY[o.id].text, glow: rarity(o.id), tag: o.loan ? 'On loan' : '' }));
  const loan = me.offer.some(o => o.loan), mine = buildPick(drawn ? 'Drawn at random' : 'Choose an augment', drawn ? 'All Random Mayhem: this time nobody chooses.' : `Game ${match.round}. The first to win ${WINS} games takes the match.${loan ? ' You have no more augments of your own to choose from, so these are on loan.' : ''}`, items, mineRow());
  $('draft').querySelector('header').insertAdjacentHTML('afterbegin', modeTag());
  const box = $('draft'), felt = box.querySelector('.mx-felt'), P = places(), beat = calm.matches ? 0 : 85 * pace(); setStage(g, box, felt, P, me);
  let k = 0;
  for (let r = 0; r < Math.max(...g.players.map(p => p.offer.length)); r++) for (const p of g.players) if (r < p.offer.length) {
    const wait0 = calm.matches ? 0 : 480 + k * beat;
    if (p.i) dealFoe(p, r, P, wait0);
    else if (!calm.matches) fromPile(mine[r], P.pile, wait0);
    if (!calm.matches) setTimeout(() => { if (g === T.game) sfx('cards', { n: 1 }); }, wait0);
    k++;
  }
  await wait(calm.matches ? 100 : 480 + k * beat + 480);
  if (drawn || g !== T.game) return;
  box.classList.add('dealt');
  for (const [i, c] of mine.entries()) { turnUp(c, items[i].name); await wait(calm.matches ? 0 : 260 * pace()); }
}
/* The pile that they come from, and the page around it. */
function setStage(g, box, felt, P, me) {
  const m = T.metrics();
  stage = { g, felt, seats: g.players.map(() => ({ small: [], card: null, cell: [] })), table: false, pile: el('div', 'mx-pile', '<b></b>'.repeat(5)) };
  stage.pile.style.cssText = `left:${P.pile.x}px;top:${P.pile.y}px;--cw:${P.pile.w}px`;
  felt.append(stage.pile);
  // The title comes below the cards of whoever sits along the top.
  const top = Math.max(0, ...g.players.slice(1).map(p => handSpot(p.i)).filter(s => m.phone || s.x > m.W * .2 && s.x < m.W * .8).map(s => s.y + m.fold * .36));
  box.style.setProperty('--top', (innerHeight < 700 ? 58 : Math.max(58, top + 12)) + 'px'); box.style.setProperty('--own', me.augs.length ? '78px' : '0px');
  if (!calm.matches) { animate(box, { opacity: [0, 1] }, 260); animate(stage.pile, { transform: ['translateY(-60px) rotate(-14deg)', 'none'], opacity: [0, 1] }, 420, { delay: 120 }); }
}
const dealFoe = (p, r, P, delay) => { const c = back('green'); stage.felt.append(c); c.classList.add('foe'); stage.seats[p.i].small.push(c); glide(c, { ...P.pile }, 0); glide(c, P.small(p.i, r, p.offer.length), 420, delay); };

/* ---------- ARAM ----------
   Nobody chooses: a slot machine decides. Three drums run, and stop one after the other from the left. Every drum is a canvas on
   which the cards lie round a cylinder; the card itself takes over when it stands still. */
const SPIN = [1500, 2100, 2850], EASE = .55;      // ms until each drum stands still; the last seconds of each are a brake that goes a little too far and comes back
const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i, () => null); };
/* A card with its coloured rim, and the same card as it looks when it rushes by. */
function drumCard(img, id) {
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, tone = GLOW[rarity(id)], [a, x] = make(330, 512), [b, y] = make(110, 170);
  x.drawImage(img, 0, 0, 330, 512); x.lineWidth = 12; x.strokeStyle = tone; x.strokeRect(6, 6, 318, 500);
  y.filter = 'brightness(1.75) saturate(1.5)'; for (let i = 0; i < 11; i++) { y.globalAlpha = 1 / (i + 1); y.drawImage(a, 0, (i / 10 - .5) * 44, 110, 170); }
  y.filter = 'none'; y.globalAlpha = .26; y.globalCompositeOperation = 'lighter'; y.fillStyle = tone; y.fillRect(0, 0, 110, 170);
  return [a, b];
}
async function machine() {
  const g = T.game, me = g.players[0], box = $('draft'), k = pace(), P = places(), ids = me.offer.map(o => o.id), still = calm.matches;
  box.onclick = null; box.className = 'choose aram'; box.hidden = false;
  box.innerHTML = `<header>${modeTag()}<h2>All random</h2><p>Game ${match.round}. The first to win ${WINS} games takes the match.</p></header><div class="slots"><div class="drums">${ids.map(id => `<div class="drum ${rarity(id)}"><div class="pane"><canvas></canvas></div><button type="button" class="flip ${rarity(id)}" data-id="${id}" tabindex="-1" aria-label="A drum that is still running"><i><img src="${pic(id)}" alt=""><b></b></i></button><p><b>${BY[id].name}</b></p></div>`).join('')}</div><i class="lever"><b></b></i></div><div class="mx-felt"></div>`;
  setStage(g, box, box.querySelector('.mx-felt'), P, me);
  const drums = [...box.querySelectorAll('.drum')], slots = box.querySelector('.slots'), show = i => { const c = drums[i].querySelector('.flip'); drums[i].classList.add('stop'); c.classList.add('up'); c.setAttribute('aria-label', `${BY[ids[i]].name}. ${BY[ids[i]].text}`); return c; };
  g.players.forEach(p => { if (p.i) p.offer.forEach((_, r) => dealFoe(p, r, P, still ? 0 : 300 + r * 90 + p.i * 70)); });
  if (still) { ids.forEach((_, i) => show(i)); await wait(1200); return; }
  animate(slots, { transform: ['translateY(70px) scale(.9)', 'translateY(-6px) scale(1.01)', 'none'], opacity: [0, 1, 1] }, 460, { easing: 'cubic-bezier(.2,.8,.3,1)' }); sfx('cards', { n: 3 });
  const all = TrinityMayhem.AUGS.map(a => a.id).filter(id => !ids.includes(id)).sort(() => Math.random() - .5).slice(0, 11), pics = await Promise.race([Promise.all([...ids, ...all].map(id => load(pic(id)).then(i => i && drumCard(i, id)))), wait(1600).then(() => null)]);
  if (g !== T.game) return;
  await wait(260); if (g !== T.game) return;
  const pool = pics && pics.slice(3).filter(Boolean), mine = pics && pics.slice(0, 3);
  if (!pool?.length || mine.some(x => !x)) { ids.forEach((_, i) => show(i)); sfx('reveal'); await wait(1300 * k); return; }      // the pictures did not come
  sfx('reels', { stops: SPIN, tones: ids.map(id => ['green', 'blue', 'red'].indexOf(rarity(id))) }); slots.classList.add('run');
  const views = drums.map((d, r) => {
    const c = d.querySelector('canvas'), q = Math.min(2, devicePixelRatio || 1), b = c.parentNode.getBoundingClientRect(), end = SPIN[r] / 1000, K = end - EASE - .125 + EASE / 4.2, D = Math.round(14.5 * K);
    c.width = b.width * q; c.height = b.height * q; return { x: c.getContext('2d'), W: c.width, H: c.height, h: b.width * q * 512 / 330 * .985, end, D, V: D / K };
  });
  const at = (v, t) => { if (t <= 0) return 0; if (t < .25) return v.V * t * t * 2; const t0 = v.end - EASE; if (t < t0) return v.V * (t - .125); const q = Math.min(1, (t - t0) / EASE) - 1; return v.V * (t0 - .125) + v.V * EASE / 4.2 * (1 + 2.2 * q ** 3 + 1.2 * q * q); };
  const paint = (v, r, t) => {
    const { x, W, H, h, D } = v, pos = at(v, t), fast = Math.min(1, Math.max(0, (Math.abs(at(v, t + .016) - pos) / .016 - 3) / 8)), R = H / 2 / Math.sin(1.12), step = h * 1.07, N = 44, dim = t > v.end ? Math.max(.3, 1 - (t - v.end) * 3.4) : 1;
    x.globalAlpha = 1; x.fillStyle = '#0b0705'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < N; i++) {
      const y0 = (i / N - .5) * H, y1 = ((i + 1) / N - .5) * H, s0 = R * Math.asin(y0 / R), s1 = R * Math.asin(y1 / R), n = Math.round(pos - (s0 + s1) / 2 / step), v0 = s0 - (pos - n) * step + h / 2, a = Math.max(0, v0), b = Math.min(h, v0 + s1 - s0); if (b <= a) continue;
      const [img, blur] = n === D ? mine[r] : pool[(((n * 4 + r * 3) % pool.length) + pool.length) % pool.length], w = W * (.93 + .07 * Math.cos((s0 + s1) / 2 / R)), dy = y0 + H / 2, dh = y1 - y0 + .8;
      { x.globalAlpha = 1; x.drawImage(img, 0, a / h * 512, 330, (b - a) / h * 512, (W - w) / 2, dy, w, dh); }
      if (fast > 0) { x.globalAlpha = fast * .72; x.drawImage(blur, 0, a / h * 170, 110, (b - a) / h * 170, (W - w) / 2, dy, w, dh); }
    }
    x.globalAlpha = 1; const l = x.createLinearGradient(0, 0, 0, H); for (const [o, c] of [[0, '#050202f5'], [.12, '#0502029a'], [.3, '#05020210'], [.5, '#fff1d016'], [.7, '#05020210'], [.88, '#0502029a'], [1, '#050202f5']]) l.addColorStop(o, c); x.fillStyle = l; x.fillRect(0, 0, W, H);
    if (dim < 1) { x.fillStyle = `rgba(6,3,2,${1 - dim})`; x.fillRect(0, 0, W, H); }
  };
  const t0 = performance.now(), done = [false, false, false];
  await new Promise(over => requestAnimationFrame(function step(now) {
    if (g !== T.game || !slots.isConnected) return over();
    const t = Math.max(0, now - t0) / 1000;
    views.forEach((v, r) => {
      if (t < v.end + .45) paint(v, r, t);
      if (!done[r] && t >= v.end - .1) {
        done[r] = true; const c = show(r), red = rarity(ids[r]) === 'red';
        animate(c, { opacity: [0, 1, 1], scale: [.96, red ? 1.2 : 1.12, 1], filter: ['brightness(3)', 'brightness(1.5)', 'brightness(1)'] }, red ? 620 : 460, { easing: 'cubic-bezier(.2,.8,.3,1)' });
        animate(slots, { translate: ['0 0', `0 ${red ? 9 : 5}px`, '0 -2px', '0 0'] }, 240); if (red) { slots.classList.add('hot'); setTimeout(() => slots.classList.remove('hot'), 700); } drums[r + 1]?.classList.add('last');
      }
    });
    if (t < views[2].end + .5) requestAnimationFrame(step); else over();
  }));
  if (g !== T.game) return;
  slots.classList.remove('run'); slots.classList.add('won'); await wait(1150 * k);
}
/* Where the three cards of every player lie in the middle: as large and as far apart as there is room for. You, those at the sides and
   those along the top each have a size and a spacing of their own, and the sides may lie a little lower to keep clear of the top. */
let trioKept = {};
function trio(i, P) {
  const n = T.game.players.length, W = innerWidth, H2 = H0 / W0, key = [n, W, innerHeight].join();
  if (trioKept.key !== key) {
    const mine = P.show(0), kind = p => !p ? 0 : Math.abs(P.show(p).y - mine.y) < mine.w * H2 * .9 && Math.abs(P.show(p).x - W / 2) > P.show(p).w * .9 ? 1 : 2;
    const place = (p, f, z, low) => {
      const b = P.show(p), k = kind(p), w = Math.min(b.w * z, k === 2 ? (P.slot - 6) / (1 + 2 * f) : 1e4), half = w * (.5 + f), y = b.y + low * w * H2;
      return { p, w, f, half, y, x: Math.max(half + 12, Math.min(W - half - 12, k !== 1 ? b.x : b.x < W / 2 ? Math.min(b.x, half + W * .03) : Math.max(b.x, W - half - W * .03))), ok: w > b.w * (k === 2 ? .5 : .62) && half * 2 < W - 16 && y + w * H2 / 2 < innerHeight - 26 };
    };
    const free = (a, b) => Math.abs(a.x - b.x) > a.half + b.half + (kind(a.p) === 2 && kind(b.p) === 2 ? 4 : 12) || Math.abs(a.y - b.y) > (a.w + b.w) * H2 / 2 + 24;
    const ways = (k, fs, zs, lows, worth) => { const who = Array.from({ length: n }, (_, p) => p).filter(p => kind(p) === k); if (!who.length) return [{ v: 0, l: [] }]; const out = []; for (const f of fs) for (const z of zs) for (const low of lows) { const l = who.map(p => place(p, f, z, low)); if (l.every((a, q) => a.ok && l.every((b, r) => r <= q || free(a, b)))) out.push({ v: worth(f, z, low), l }); } return out.sort((a, b) => b.v - a.v); };
    const F = [1.05, .94, .8, .66, .52, .42], Z = [1, .9, .8, .7], worth = s => (f, z, low) => s * (Math.min(f, 1) * 1.5 + z * 1.2 - low * .3), all = (a, b) => a.l.every(x => b.l.every(y => free(x, y)));
    const A = ways(0, F, Z, [0], worth(1.3)), B = ways(1, F, Z, [0, .12, .24, .36], worth(1)), C = ways(2, [...F, .34], Z, [0], worth(1)); let best = null, v = -1;
    for (const a of A) { if (a.v + (B[0]?.v || 0) + (C[0]?.v || 0) <= v) break; for (const b of B) { if (a.v + b.v + (C[0]?.v || 0) <= v) break; if (!all(a, b)) continue; const c = C.find(c => all(a, c) && all(b, c)); if (c && a.v + b.v + c.v > v) { v = a.v + b.v + c.v; best = [...a.l, ...b.l, ...c.l]; } } }
    trioKept = { key, list: (best || Array.from({ length: n }, (_, p) => place(p, .45, .9, 0))).sort((a, b) => a.p - b.p) };
  }
  const s = trioKept.list[i]; return [-1, 0, 1].map(j => ({ x: s.x + j * s.w * s.f, y: s.y, w: s.w }));
}
async function trios(ids, show) {
  const g = T.game, box = $('draft'), k = pace(), P = places(), old = box.querySelector('.slots'), rects = [...box.querySelectorAll('.drum .flip')].map(c => c.getBoundingClientRect());
  box.className = 'reveal aram'; stage.shown = true; box.querySelector('header')?.remove(); stage.pile.remove(); box.insertAdjacentHTML('beforeend', modeTag());
  for (const c of old.querySelectorAll('.flip')) c.style.visibility = 'hidden';
  if (calm.matches) old.remove(); else { animate(old, { opacity: [1, 0], transform: ['none', 'translateY(46px) scale(.94)'] }, 340, { fill: 'forwards' }); setTimeout(() => old.remove(), 340); }
  for (const p of g.players) {
    const S = stage.seats[p.i], to = trio(p.i, P);
    S.cell = ids[p.i].map((id, j) => {
      const c = (p.i && S.small[j]) || stage.felt.appendChild(back()); show(c, id);
      if (!p.i) { c.firstChild.style.transition = 'none'; c.classList.add('up'); c.setAttribute('aria-label', `You: ${BY[id].name}`); glide(c, { x: rects[j].left + rects[j].width / 2, y: rects[j].top + rects[j].height / 2, w: rects[j].width }, 0); }
      glide(c, to[j], 560, j * 45); return c;
    });
    S.small = []; const b = { ...P.show(p.i), ...to[1] }; S.label = el('span', 'mx-who', p.i === 0 ? 'You' : p.name); S.label.style.cssText = named(b); stage.felt.append(S.label);
  }
  sfx('cards', { n: 3 }); await wait(calm.matches ? 100 : 720);
  for (const p of g.players) for (const [j, c] of stage.seats[p.i].cell.entries()) {
    if (!p.i) continue; c.classList.add('up'); c.setAttribute('aria-label', `${nameOf(p.i)}: ${BY[ids[p.i][j]].name}`); sfx(rarity(ids[p.i][j]) === 'red' ? 'reveal' : 'added'); await wait((j < 2 ? 105 : 240) * k);
  }
  await wait(SHOWN * .9);      // three times as much to read
}
/* Yours is chosen: face down on the table with it. Those of the others that lie ready grow to the same size. */
async function settle(k) {
  const g = T.game, box = $('draft'), P = places(), cards = [...box.querySelectorAll('.mx-row .flip')], S = stage.seats[0];
  cards.forEach(c => c.classList.remove('up', 'on'));
  await wait(calm.matches ? 0 : 420);
  if (g !== T.game) return;
  const rects = cards.map(c => c.getBoundingClientRect());
  cards.forEach((c, i) => {
    const e = back(i === k ? rarity(c.dataset.id) : 'green'), r = rects[i];
    stage.felt.append(e); glide(e, { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }, 0);
    if (i === k) { S.card = e; glide(e, P.big(0), 620); } else toPile(e, P);
  });
  box.className = 'choose placed'; box.querySelector('h2').textContent = 'Waiting for the others'; box.querySelector('header p').textContent = '';
  box.style.setProperty('--mid', P.mid + 'px');
  stage.table = true;
  sfx('cards', { n: 2 });
  g.players.forEach(p => { if (p.i && stage.seats[p.i].card) toTable(p.i, P); });
  await wait(calm.matches ? 0 : 620);
}
function toPile(e, P) { glide(e, { ...P.pile }, 460); setTimeout(() => e.remove(), calm.matches ? 0 : 450); }
function toTable(i, P = places(), ms = 520) { glide(stage.seats[i].card, P.big(i), ms); }
function chosen({ p }) {
  if (!stage) return;
  const S = stage?.seats[p];
  if (!p || !S || S.card) return;
  const P = places(), k = Math.floor(Math.random() * S.small.length);      // which of the three it was is their secret
  S.card = S.small[k];
  S.small.forEach((c, i) => { if (i !== k) toPile(c, P); });
  S.small = [];
  if (stage.table) toTable(p, P); else glide(S.card, { ...P.small(p, 0, 1), r: 0 }, 420);
  sfx('cards', { n: 1 });
}
const mineRow = () => { const a = T.game.players[0].augs; return a.length ? `<p class="mx-mine"><span>You already have</span>${a.map(x => `<img src="${pic(x.id)}" class="${rarity(x.id)}" alt="${BY[x.id].name}" title="${BY[x.id].name}">`).join('')}</p>` : ''; };

/* All have chosen: the cards come to the middle, turn, and lie there for two seconds. Then each goes to its owner. */
const SHOWN = 2000;
async function reveal({ chosen, gained }) {
  if (!stage) { $('draft').hidden = true; return layout(); }
  const g = T.game, box = $('draft');
  const show = (c, id) => { c.className = 'flip ' + rarity(id); c.dataset.id = id; c.querySelector('img').src = pic(id); c.tabIndex = 0; };
  box.onclick = e => { const b = e.target.closest('.flip.up'); if (b) zoom(b.dataset.id); };
  await (g.aram ? trios(gained, show) : turnAll(chosen, gained, show));
  await wait(SHOWN);
  while (g === T.game && document.querySelector('.mx-zoom')) await wait(150);      // someone is reading one up close
  if (g !== T.game) return;
  T.planExit();
  await bringHome(g, box);
}
async function turnAll(chosen, gained, show) {
  const g = T.game, box = $('draft'), k = pace(), P = places();
  box.className = 'reveal'; stage.shown = true;
  box.innerHTML = '';
  box.append(stage.felt); stage.pile.remove(); box.insertAdjacentHTML('beforeend', modeTag());
  for (const p of g.players) {
    const S = stage.seats[p.i], c = S.card ||= stage.felt.appendChild(back());
    show(c, chosen[p.i]); S.cell = [c]; glide(c, P.show(p.i), 460);
    S.label = el('span', 'mx-who', p.i === 0 ? 'You' : p.name); S.label.style.cssText = named(P.show(p.i)); stage.felt.append(S.label);
  }
  await wait(calm.matches ? 100 : 560);
  for (const p of g.players) {
    const c = stage.seats[p.i].card;
    c.classList.add('up'); c.setAttribute('aria-label', `${nameOf(p.i)}: ${BY[chosen[p.i]].name}`);
    sfx(rarity(chosen[p.i]) === 'red' ? 'reveal' : 'added');
    await wait(130 * k);
  }
  if (gained.some(x => x.length)) {       // a Gambit turns into other augments
    await wait(1000 * k);
    for (const [i, got] of gained.entries()) if (got.length) {
      const S = stage.seats[i], b = P.show(i), n = got.length, w = n > 1 ? Math.min(b.w * .86, (P.slot - 6) / (1 + (n - 1) * .45)) : b.w, step = n > 1 ? w * .45 : 0, W = innerWidth;
      const x = Math.max(w / 2 + step * (n - 1) / 2 + 8, Math.min(W - w / 2 - step * (n - 1) / 2 - 8, b.x));
      S.card.remove();
      S.cell = got.map((id, j) => { const c = back(); stage.felt.append(c); show(c, id); glide(c, { ...b }, 0); glide(c, { x: x + (j - (n - 1) / 2) * step, y: b.y, w }, 380); return c; });
      sfx('portal', { open: 300, fall: 200, deep: 200 });
      await wait(400);
      for (const [j, c] of S.cell.entries()) { c.classList.add('up'); c.setAttribute('aria-label', `${nameOf(i)}: ${BY[got[j]].name}`); sfx('reveal'); await wait(260 * k); }
    }
  }
}
/* Every card finds its place beside its owner. */
async function bringHome(g, box) {
  hideCard(); box.onclick = null;
  layout();
  const fresh = g.players.flatMap(p => stage.seats[p.i].cell.map(c => tile(p.i, c.dataset.id))).filter(Boolean);
  for (const t of calm.matches ? [] : fresh) t.style.visibility = 'hidden';
  if (!calm.matches) {
    for (const p of g.players) for (const c of stage.seats[p.i].cell) {
      const z = tile(p.i, c.dataset.id)?.getBoundingClientRect();
      if (z) glide(c, { x: z.left + z.width / 2, y: z.top + z.height / 2, w: z.width }, 620);
    }
    box.classList.add('leaving'); sfx('cards', { n: 3 });
    await wait(630);
  }
  for (const t of fresh) t.style.visibility = '';
  box.hidden = true; box.textContent = ''; stage = null;
}
/* The window changed its size meanwhile. */
addEventListener('resize', () => {
  if (!stage || stage.g !== T.game || $('draft').hidden) return;
  const P = places(), at = i => (stage.shown ? P.show(i) : P.big(i));
  stage.pile.style.cssText = `left:${P.pile.x}px;top:${P.pile.y}px;--cw:${P.pile.w}px`; $('draft').style.setProperty('--mid', P.mid + 'px');
  stage.seats.forEach((S, i) => {
    S.small.forEach((c, k) => glide(c, P.small(i, k, S.small.length), 0));
    if (S.card && !S.cell.length) glide(S.card, stage.table ? at(i) : { ...P.small(i, 0, 1), r: 0 }, 0);
    if (stage.g.aram && stage.shown) { const to = trio(i, P); S.cell.forEach((c, k) => glide(c, to[k], 0)); if (S.label) S.label.style.cssText = named({ ...P.show(i), ...to[1] }); return; }
    const b = at(i), n = S.cell.length; S.cell.forEach((c, k) => glide(c, { ...b, x: b.x + (k - (n - 1) / 2) * b.w * .4 }, 0));
    if (S.label) S.label.style.cssText = named(b);
  });
});

/* ---------- Moral Dilemma ----------
   Your three cards lie in the middle of the table, and everything around them stays in sight: your hand, and what the others
   hold. First you click the one you keep. Then you give the other two away: drag them onto an opponent, one at a time or both
   at once, or click one card or both and then the opponent.
   dealing = {cards: still to give away, at: card id -> its element, picked: ids, queue: the rest of a gift of two} while it is open. */
let dealing = null;
const cardPic = c => `cards/${c.s}-${c.n}.jpg`;
async function showDrawn(cards) {
  const g = T.game, m = T.metrics(), q = $('spot-draw').getBoundingClientRect();
  for (const c of cards) T.aloft.add(c.id);
  layout();
  const list = buildPick('Moral Dilemma', 'Click the card you want to keep', cards.map(c => ({ id: c.id, src: cardPic(c), name: T.cardName(c), text: T.caption(c.n) })));
  dealing = { cards, at: new Map(), picked: new Set(), queue: null };
  const D = dealing, box = $('draft'); box.classList.add('dilemma'); midTable(); steps(1);
  list.forEach((e, i) => {
    e.style.setProperty('--g', Trinity.isWild(cards[i]) ? '#ffcf6b' : `var(--${cards[i].s})`); D.at.set(cards[i].id, e);
    if (!calm.matches) { fromPile(e, { x: q.left + q.width / 2, y: q.top + q.height / 2, w: m.phone ? 60 : 84 }, 120 + i * 130); setTimeout(() => { if (g === T.game) sfx('cards', { n: 1 }); }, 120 + i * 130); }
  });
  if (!calm.matches) animate(box, { opacity: [0, 1] }, 260);
  await wait(calm.matches ? 0 : 900);
  for (const [i, e] of list.entries()) { if (g !== T.game) return; turnUp(e, T.cardName(cards[i])); await wait(calm.matches ? 0 : 190 * pace()); }
}
/* The cards lie where the piles are, between the opponents and your own hand. */
function midTable() {
  const box = $('draft'), m = T.metrics(), a = [...document.querySelectorAll('#center .spot')].map(e => e.getBoundingClientRect()).filter(r => r.width), top = Math.min(...a.map(r => r.top)), end = Math.max(...a.map(r => r.bottom));
  box.style.setProperty('--mid', (a.length ? (top + end) / 2 : m.H * .47) + 'px');
}
/* Which of the two steps it is. */
function steps(n) {
  const h = $('draft').querySelector('header'); h.querySelector('.dl-steps')?.remove();
  h.querySelector('h2').insertAdjacentHTML('afterend', `<ol class="dl-steps">${['Keep one', 'Give two away'].map((s, k) => `<li class="${k + 1 === n ? 'now' : k + 1 < n ? 'done' : ''}"${k + 1 === n ? ' aria-current="step"' : ''}><b>${k + 1 < n ? '✓' : k + 1}</b>${s}</li>`).join('')}</ol>`);
}
/* Each opponent, with hero, name and hand, is one place to give to. It lies over them on the table itself. */
function aroundFoes() {
  const pad = T.metrics().phone ? 3 : 7;
  for (const b of $('draft').querySelectorAll('.dl-foe')) {
    const i = +b.dataset.p, seat = $('seat' + i), R = [seat, seat.querySelector('.hero'), ...T.game.players[i].hand.map(c => T.el(c.id))].filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width);
    const x = Math.max(3, Math.min(...R.map(r => r.left)) - pad), y = Math.max(3, Math.min(...R.map(r => r.top)) - pad), e = Math.min(innerWidth - 3, Math.max(...R.map(r => r.right)) + pad), f = Math.max(...R.map(r => r.bottom)) + pad;
    b.style.cssText = `left:${x}px;top:${y}px;width:${e - x}px;height:${f - y}px`;
  }
}
addEventListener('resize', () => { if (dealing) setTimeout(() => { if (dealing) { midTable(); aroundFoes(); } }, 60); });
function keepOne(from) {
  const D = dealing, w = need('ask', { text: 'Step 1 of 2: click the card you want to keep.' });
  awaitPick(from).then(i => { if (dealing === D && D) answer([from[i]]); });
  return w;
}
/* The first time: the kept card flies to your hand, and the others make room for the players. */
function openHands(cards, options) {
  const box = $('draft'), D = dealing, was = new Map([...D.at].map(([id, e]) => [id, e.getBoundingClientRect()])), kept = [...D.at.keys()].filter(id => !cards.some(c => c.id === id));
  box.className = 'choose dilemma deal';
  box.innerHTML = `<header><h2>Moral Dilemma</h2><p></p></header><div class="dl-foes">${options.map(p => `<button type="button" class="dl-foe" data-p="${p.i}"><span></span></button>`).join('')}</div><div class="dl-cards"></div><div class="mx-felt"></div>`;
  steps(2); midTable(); aroundFoes();
  const row = box.querySelector('.dl-cards');
  for (const c of cards) {
    const e = D.at.get(c.id) || buildCard(c); D.at.set(c.id, e);
    e.className = 'flip gift up dl-card'; e.setAttribute('aria-label', `${T.cardName(c)}, ${T.caption(c.n)}`); row.append(e);
    hold(e, c);
  }
  box.querySelectorAll('.dl-foe').forEach(b => b.addEventListener('click', () => { const l = D.cards.length === 1 ? D.cards : D.cards.filter(x => D.picked.has(x.id)); if (l.length) hand(l, +b.dataset.p); else if (D.cards.length) { hint('First click one card or both, and then the player.'); sfx('no'); } }));
  options.forEach(p => tally(p.i));
  if (!calm.matches) {
    for (const c of cards) { const a = was.get(c.id), e = D.at.get(c.id), b = e.getBoundingClientRect(); if (a?.width) e.animate({ transform: [`translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})`, 'none'] }, { duration: 560, easing: 'cubic-bezier(.3,.75,.25,1)' }); }
    box.querySelectorAll('.dl-foe').forEach((b, i) => animate(b, { opacity: [0, 1] }, 380, { delay: 120 + i * 70 }));
  }
  for (const id of kept) { T.aloft.delete(id); const a = was.get(id), e = D.at.get(id); D.at.delete(id); toHand(id, a, e); }
}
function buildCard(c) { const e = el('button', 'flip gift up', `<i><img src="${cardPic(c)}" alt=""><b></b></i>`); e.type = 'button'; return e; }
/* From the middle to the place the card has in your hand. */
function toHand(id, a, e) {
  const real = T.el(id), m = T.metrics(); layout();
  if (calm.matches || !a?.width || !real) return;
  const t = new DOMMatrix(real.style.transform), s = Math.hypot(t.a, t.b), f = $('draft').querySelector('.mx-felt');
  e.className = 'flip gift up'; f.append(e); delete e.dataset.set;
  real.style.visibility = 'hidden'; glide(e, { x: a.left + a.width / 2, y: a.top + a.height / 2, w: a.width }, 0); glide(e, { x: t.e + m.w / 2, y: t.f + m.h / 2, w: m.w * s }, 520);
  sfx('cards', { n: 1 });
  setTimeout(() => { real.style.visibility = ''; e.remove(); }, 520);
}
const hint = t => { const e = $('draft').querySelector('header p'); if (e) e.textContent = t; };
/* For who cannot see the table. */
function tally(i) {
  const b = $('draft').querySelector(`.dl-foe[data-p="${i}"]`), p = T.game.players[i];
  if (b) b.setAttribute('aria-label', `Give to ${p.name}, who has ${plural(p.hand.length, 'card')}`);
}
/* What can be done now, in words, and on the players themselves once a card is chosen. */
function guide() {
  const D = dealing, n = D.cards.length, k = D.picked.size, both = n > 1 && k > 1;
  hint(n < 2 ? 'Now the last one: drag it onto a player, or click the player' : both ? 'Now click the player who gets both, or drag them there' : k ? 'Now click the player who gets it, or add the other card' : 'Drag them onto a player, or click them and then a player');
  $('draft').classList.toggle('ready', n < 2 || k > 0);
  for (const s of $('draft').querySelectorAll('.dl-foe > span')) s.textContent = both ? 'Give both' : 'Give here';
}
function handOut(g, p, { cards, options }) {
  if (!dealing) { dealing = { cards, at: new Map(), picked: new Set(), queue: null }; for (const c of cards) T.aloft.add(c.id); $('draft').hidden = false; $('draft').onclick = null; layout(); }
  const D = dealing, box = $('draft'), first = !box.classList.contains('deal') || box.hidden, q = D.queue; D.queue = null;
  D.cards = cards; D.picked.clear();
  if (q && cards.includes(q.card) && options.includes(q.to)) return Promise.resolve(q);      // the second card of a gift of two
  if (first) openHands(cards, options); else aroundFoes();
  box.querySelectorAll('.dl-foe').forEach(b => { b.disabled = !options.some(o => o.i === +b.dataset.p); });
  box.querySelectorAll('.dl-card.on').forEach(e => e.classList.remove('on'));
  guide();
  return need('ask', { text: cards.length > 1 ? 'Step 2 of 2: give these two cards away.' : 'Step 2 of 2: give the last card away.' });
}
function hand(list, i) {
  const D = dealing, to = T.game.players[i]; list = list.filter(c => D?.cards.includes(c));
  if (!list.length || !T.waiting) return;
  D.cards = D.cards.filter(x => !list.includes(x)); D.picked.clear(); mark(); $('draft').classList.remove('ready');
  D.queue = list[1] ? { card: list[1], to } : null;
  answer({ card: list[0], to });
}
/* The player under the card that is being dragged: the nearest within reach of the pointer. */
function under(x, y) {
  let best = null, least = 34;
  for (const b of $('draft').querySelectorAll('.dl-foe:not(:disabled)')) { const r = b.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)); if (d < least) { least = d; best = b; } }
  return best;
}
const mark = b => $('draft').querySelectorAll('.dl-foe').forEach(x => x.classList.toggle('over', x === b));
function hold(e, c) {
  let d = null, moved = -1e9;
  e.onpointerdown = v => { if (v.button || !v.isPrimary || !dealing?.cards.includes(c) || !T.waiting) return; d = { x: v.clientX, y: v.clientY, on: false }; };
  e.onpointermove = v => {
    if (!d || !v.isPrimary) return;
    const dx = v.clientX - d.x, dy = v.clientY - d.y;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 6) return;
      d.on = true; try { e.setPointerCapture(v.pointerId); } catch { /* pointer already gone */ }
      // Two chosen cards go together, the other one just behind this one.
      const D = dealing, mine = e.getBoundingClientRect();
      d.list = D.picked.has(c.id) ? [c, ...D.cards.filter(x => x !== c && D.picked.has(x.id))] : [c];
      d.els = d.list.map(x => { const o = D.at.get(x.id), z = o.getBoundingClientRect(); o.classList.add('drag'); return { o, dx: mine.left - z.left, dy: mine.top - z.top }; });
      $('draft').classList.add('ready'); for (const s of $('draft').querySelectorAll('.dl-foe > span')) s.textContent = d.list.length > 1 ? 'Give both' : 'Give here';
      sfx('pick');
    }
    const lift = v.pointerType === 'mouse' ? 0 : -e.offsetHeight * .35, b = under(v.clientX, v.clientY), turn = Math.max(-7, Math.min(7, dx * .03));
    if (b !== d.over) { d.over = b; mark(b); if (b) sfx('added'); }
    d.els.forEach(({ o, dx: ox, dy: oy }, k) => { o.style.transform = `translate(${dx + ox + k * e.offsetWidth * .3}px,${dy + oy + lift}px) rotate(${turn + k * 7}deg) scale(${b ? .62 : .9})`; o.style.zIndex = k ? 8 : 9; });
  };
  const up = (v, play) => {
    if (!d) return;
    const was = d; d = null;
    if (!was.on) return;
    moved = performance.now(); for (const { o } of was.els) { o.classList.remove('drag'); o.style.zIndex = ''; }
    const b = play && under(v.clientX, v.clientY); mark();
    if (b && T.waiting) return hand(was.list, +b.dataset.p);
    sfx('back'); if (dealing) guide();
    for (const { o } of was.els) { const from = o.style.transform; o.style.transform = ''; if (!calm.matches) o.animate({ transform: [from, 'none'] }, { duration: 280, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
  };
  e.onpointerup = v => up(v, true); e.onpointercancel = v => up(v, false);
  e.onclick = () => {
    const D = dealing; if (performance.now() - moved < 300 || !D?.cards.includes(c) || !T.waiting) return;
    if (!D.picked.delete(c.id)) D.picked.add(c.id);
    e.classList.toggle('on', D.picked.has(c.id)); e.setAttribute('aria-pressed', D.picked.has(c.id)); sfx('pick'); guide();
  };
}
/* It turns over and slides in among their cards. */
async function given(to, c) {
  const e = dealing.at.get(c.id), box = $('draft'), z = box.querySelector(`.dl-foe[data-p="${to}"]`), a = e?.getBoundingClientRect(); dealing.at.delete(c.id); T.aloft.delete(c.id);
  if (e && z && !calm.matches) {
    const mates = T.game.players[to].hand.filter(x => x !== c).map(x => T.el(x.id)).filter(Boolean).map(x => x.getBoundingClientRect()), h = mates[mates.length - 1] || z.getBoundingClientRect(), ghost = buildCard(c), real = T.el(c.id);
    e.style.visibility = 'hidden'; if (real) real.style.visibility = 'hidden';
    box.querySelector('.mx-felt').append(ghost); glide(ghost, { x: a.left + a.width / 2, y: a.top + a.height / 2, w: a.width }, 0);
    ghost.getBoundingClientRect(); ghost.classList.remove('up'); glide(ghost, { x: h.left + h.width / 2, y: h.top + h.height / 2, w: Math.min(h.width, T.metrics().w * .8) }, 420);
    move([c], { each: 0, quiet: true }); await wait(420);
    if (real) real.style.visibility = ''; ghost.remove();
  } else move([c], { each: 0, quiet: true });
  sfx('cards', { n: 1 }); tally(to);
  const b = box.querySelector(`.dl-foe[data-p="${to}"]`); if (b && !calm.matches) b.animate({ backgroundColor: ['#ffd98f55', '#ffd98f00'] }, 420);
  if (e) { const left = [...box.querySelectorAll('.dl-card')].filter(x => x !== e), r = left.map(x => x.getBoundingClientRect()); e.remove(); if (!calm.matches) left.forEach((x, i) => x.animate({ translate: [`${r[i].left - x.getBoundingClientRect().left}px 0`, '0 0'] }, 260)); }
}
async function endDealing(soon) {
  if (!dealing) return;
  hint(''); tip(); const g = T.game, box = $('draft'); dealing = null; T.aloft.clear();
  await wait(calm.matches ? 200 : soon ? 100 : 650);
  if (g !== T.game) return;
  if (!calm.matches) { box.animate({ opacity: [1, 0] }, { duration: 260, fill: 'forwards' }); await wait(250); box.getAnimations().forEach(a => a.cancel()); }
  if (g !== T.game) return;
  box.hidden = true; box.textContent = ''; box.className = ''; layout(); tip();
}
/* Anything else that happens needs the table back first. */
const before = type => dealing && !['aug', 'draw', 'reshuffle', 'give', 'dilemma'].includes(type) ? endDealing(true) : null;

/* ---------- one card, large ---------- */
function zoom(id, into = document.body) { hideCard(); const e = el('button', 'mx-zoom', `<img src="${pic(id)}" alt="${BY[id] ? BY[id].name + ': ' + BY[id].text : ''}">`); e.type = 'button'; e.addEventListener('click', () => e.remove()); into.append(e); }
function hideCard() { open = null; $('augcard').hidden = true; document.querySelector('.mx-zoom')?.remove(); }
/* The card, large in the middle of the table. The mouse over a tile shows it as long as it stays there; a click keeps it,
   with a button when it is yours. */
let soon = 0;
function peek(p, id) { clearTimeout(soon); T.blur(); soon = setTimeout(() => { if (!open?.pinned && !held?.on && tile(p, id)?.matches(':hover')) showCard(p, id); }, open ? 60 : 130); }
/* With "Enlarge in the middle" off: right beside the tile, where there is room. Yours opens above it, those of the
   others next to their row, so that the piles stay in view. t: the tile, r: the whole row. */
function beside(t, r, mine, w, h, m) {
  const x = t.left + t.width / 2, y = t.top + t.height / 2, up = [x, t.top - 12 - h / 2], down = [x, t.bottom + 12 + h / 2], left = [r.left - 12 - w / 2, y], right = [r.right + 12 + w / 2, y], top = 54, end = m.H - m.bar - 6;
  const fits = q => (q === up || q === down ? q[1] - h / 2 >= top && q[1] + h / 2 <= end : q[0] - w / 2 >= 6 && q[0] + w / 2 <= m.W - 6);
  const high = y > m.H / 2 ? [up, down] : [down, up], wide = x > m.W * .3 ? [left, right] : [right, left], all = mine ? [...high, ...wide] : [...wide, ...high], [a, b] = all.find(fits) || high[0];
  return [Math.max(w / 2 + 6, Math.min(m.W - w / 2 - 6, a)), Math.max(top + h / 2, Math.min(end - h / 2, b))];
}
function showCard(p, id, pinned) {
  const g = T.game, mine = p === 0, x = g.players[p].augs.find(a => a.id === id), box = $('augcard'), a = BY[id];
  if (!x) return hideCard();
  const grown = open?.p === p && open.id === id;
  clearTimeout(soon); T.blur();
  open = { p, id, pinned };
  const can = mine && usable(id), why = can ? '' : mine ? g.whyNot : '';
  const w = g.players[p], state = x.key === 'wheel' ? w.wheel ? turnsOf(toCome(w), g.turn === p) : w.spun ? 'The wheel has stopped' : `Starts by itself on ${mine ? 'your' : 'their'} first turn` : x.key === 'allstar' && w.reserve ? `${plural(w.reserve.length, 'card')} put down` : x.max ? x.left ? `${x.left} of ${x.max} left this game` : 'Used. Back in the next game' : 'No limit';
  box.innerHTML = `<img src="${pic(id)}" alt="${a.name}: ${a.text}"><p>${g.emp ? 'Disabled for now' : state}</p>${!pinned ? mine && a.when !== 'none' && id !== BY.aid.id ? `<small>${can ? T.canHover.matches ? 'Click to use it, or drag it to the middle' : '' : why || ''}</small>` : '' : mine && a.when !== 'none' && id !== BY.aid.id ? `<button type="button" class="gold" ${can ? '' : 'disabled'}>${g.players[0].phantom && a.key === 'phantom' ? 'Take the card back' : g.players[0].reserve && a.key === 'allstar' ? 'Switch back' : 'Use'}</button><small>${can ? a.key === 'phantom' ? g.players[0].phantom ? 'Or drag the card into your hand' : 'Or drag a card here' : 'Or drag it to the middle' : why || ''}</small>` : ''}`;
  box.querySelector('button')?.addEventListener('click', () => use(id));
  box.classList.toggle('kept', !!pinned); box.className = `${pinned ? 'kept ' : ''}${rarity(id)}`; box.hidden = false;
  const m = T.metrics(), t = tile(p, id)?.getBoundingClientRect(), low = Math.min(m.H - m.bar - 8, T.handTop - (m.phone ? 6 : 14)), rest = box.offsetHeight - box.firstChild.offsetHeight;
  const h = T.large ? Math.max(170, Math.min(low - 54 - rest, 500, (m.W * .84 - 24) * H0 / W0)) : Math.max(180, Math.min(290, m.H * .34));
  box.style.setProperty('--ih', h + 'px');
  const [cx, y] = T.large || !t ? [m.W / 2, Math.max(54 + (h + rest) / 2, Math.min(m.cy, low - (h + rest) / 2))] : beside(t, tile(p, id).closest('.tray').getBoundingClientRect(), mine, box.offsetWidth, box.offsetHeight, m);
  box.style.left = cx + 'px'; box.style.top = y + 'px';
  if (t && !calm.matches && !grown) { box.getAnimations().forEach(a => a.cancel()); box.animate({ transform: [`translate(-50%,-50%) translate(${t.left + t.width / 2 - cx}px,${t.top + t.height / 2 - y}px) scale(${t.height / (h + rest)})`, 'translate(-50%,-50%)'], opacity: [.2, 1, 1] }, { duration: 240, easing: 'cubic-bezier(.2,.8,.25,1)' }); }
}
addEventListener('pointerdown', e => { if (open && !e.target.closest?.('#augcard, .mx')) hideCard(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') hideCard(); });

/* ---------- using them ---------- */
let aimed = null;        // the card that was dropped on Phantom Hands, so nobody has to ask which one
/* Now, or as soon as the game gets to it: during your own turn, or at any time for the "whenever" ones. */
function usable(id) { const g = T.game; return T.waiting?.kind === 'race' || !g ? false : g.canUse(g.players[0], id) || g.canUse(g.players[0], id, true); }
function use(id, card = null) {
  const g = T.game;
  if (!usable(id)) return tip(g.whyNot);
  hideCard();
  T.takeBack();
  aimed = card;
  if (['turn', 'rest'].includes(T.waiting?.kind)) { T.sel = []; return answer({ type: 'aug', id }); }
  wished = id; T.wish(id);
  say(`${BY[id].name} comes in a moment.`, false);
}
/* ---------- pulling one to the middle ----------
   Your own augment can be pulled out like a card. Let go over the table and it is used; let go beside
   your hand and it lies down again. */
let held = null;         // {id, tile, pointer, x0, y0, x, y, on, ...} from pressing a tile until it is let go
let thrown = null;       // let go over the table: present() takes it on from where it is
let pulledAt = -1e9;     // the click that follows a pull is not a click
function seize(e, id, b) {
  if (held || e.button || !e.isPrimary || !T.game) return;
  held = { id, tile: b, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', on: false };
}
function pullOut() {
  const h = held, m = T.metrics(), r = h.tile.getBoundingClientRect(), high = Math.min(m.H * .34, m.phone ? 190 : 260);
  h.on = true; hideCard(); settle1(thrown); thrown = null;
  h.e = el('div', 'mx-held ' + rarity(h.id)); h.e.style.cssText = `background-image:url(${pic(h.id)});width:${high * W0 / H0}px;height:${high}px`;
  h.ring = el('div', 'mx-ring ' + rarity(h.id)); { const d = Math.min(m.W * .8, m.ph * 3.4); h.ring.style.cssText = `left:${m.W / 2}px;top:${m.cy}px;width:${d}px;height:${d}px`; }
  document.body.append(h.ring, h.e);
  h.high = high; h.line = Math.min(r.top - (m.phone ? 34 : 56), T.handTop - (m.phone ? 34 : 6)); h.small = r.height / high;
  h.dy = h.touch ? -high * .42 : 0;                    // keep it visible above a finger
  h.cx = r.left + r.width / 2; h.cy = r.top + r.height / 2; h.rot = 0; h.s = h.small; h.ox = h.cx - h.x; h.oy = h.cy - h.y - h.dy;      // how far it still is from the pointer: gone in a moment
  h.tile.classList.add('lifted');
  try { h.tile.setPointerCapture(h.pointer); } catch { /* pointer already gone */ }
  sfx('pick'); tip();
  h.last = performance.now(); requestAnimationFrame(carry);
}
const putAt = h => { h.e.style.transform = `translate(${h.cx}px,${h.cy}px) translate(-50%,-50%) rotate(${h.rot}deg) scale(${h.s})`; };
function carry(now) {
  const h = held; if (!h?.on) return;
  if (!h.tile.isConnected) return putDown();           // it is no longer yours
  const dt = Math.min(50, Math.max(0, now - h.last)), ease = calm.matches ? 1 : 1 - Math.exp(-dt / 85), left = calm.matches ? 0 : Math.exp(-dt / 55), over = atTable(h), can = usable(h.id);
  h.last = now;
  h.ox *= left; h.oy *= left;
  const vx = h.x + h.ox - h.cx; h.cx += vx; h.cy = h.y + h.dy + h.oy;
  h.rot += ((calm.matches ? 0 : Math.max(-14, Math.min(14, vx / Math.max(4, dt) * 8))) - h.rot) * Math.min(1, dt / 110);
  h.s += ((over ? can ? 1.06 : .9 : Math.min(1, h.small * 1.5)) - h.s) * ease;
  if (over && !h.over && can) sfx('added');
  h.over = over;
  h.e.classList.toggle('ready', over && can); h.e.classList.toggle('no', !can);
  h.ring.classList.toggle('on', can); h.ring.classList.toggle('over', over && can);
  putAt(h); requestAnimationFrame(carry);
}
/* Out over the table, or right in the middle where the tiles lie at that height themselves (a big hand). */
function atTable(h) { const m = T.metrics(); return h.y < h.line || Math.hypot(h.x - m.W / 2, h.y - m.cy) < Math.min(m.W * .8, m.ph * 3.4) * .36 && Math.hypot(h.x - h.x0, h.y - h.y0) > 60; }
/* Back to its tile. */
function settle1(h, ms = 260) {
  if (!h?.e) return;
  const e = h.e, t = tile(0, h.id) || h.tile, r = t.getBoundingClientRect(), done = () => { e.remove(); if (held?.id !== h.id) t.classList.remove('lifted'); };
  h.e = null; h.ring?.remove();
  if (!ms || calm.matches || !t.isConnected) return done();
  e.classList.remove('ready');
  e.animate({ transform: [e.style.transform, `translate(${r.left + r.width / 2}px,${r.top + r.height / 2}px) translate(-50%,-50%) scale(${r.height / h.high})`] }, { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
  setTimeout(done, ms);
}
function putDown() { settle1(held, 0); settle1(thrown, 0); held = thrown = null; }
function release(play) {
  const h = held; held = null;
  if (!h?.on) return;
  pulledAt = performance.now();
  const over = play && atTable(h) && h.tile.isConnected, can = usable(h.id), g = T.game;
  if (!over || !can) {
    if (over) { tip(T.waiting?.kind === 'race' ? 'Not until the first card is on the table.' : g.whyNot); h.e.classList.add('no'); }
    sfx('back'); return settle1(h);
  }
  h.ring.classList.add('go'); setTimeout(() => h.ring.remove(), 350);
  thrown = h; use(h.id);
  // Something has to be chosen first, or it is not its time yet: it waits in its place.
  setTimeout(() => { if (thrown === h) { thrown = null; settle1(h); } }, 180);
}
addEventListener('pointermove', e => {
  if (!held || e.pointerId !== held.pointer) return;
  held.x = e.clientX; held.y = e.clientY;
  if (held.on) { e.stopImmediatePropagation(); if (e.pointerType === 'mouse' && !e.buttons) release(false); }
  else if (Math.hypot(held.x - held.x0, held.y - held.y0) > 7) pullOut();
}, true);
addEventListener('pointerup', e => { if (held && e.pointerId === held.pointer) { held.x = e.clientX; held.y = e.clientY; release(true); } }, true);
addEventListener('pointercancel', e => { if (held && e.pointerId === held.pointer) release(false); }, true);
const agent = {
  async choose(g, p, offer) {
    if (!stage) { const id = match.drawn ? offer[0].id : await pickOne('Choose an augment', `Game ${match.round}. The first to win ${WINS} games takes the match.`, offer.map(o => ({ id: o.id, src: pic(o.id), name: BY[o.id].name, text: BY[o.id].text, glow: rarity(o.id), tag: o.loan ? 'On loan' : '' }))); $('draft').hidden = true; return id; }      // back after the connection was lost
    const k = match.drawn ? 0 : await awaitPick(offer.map(o => ({ src: pic(o.id), name: BY[o.id].name })), true);
    await settle(k);
    return offer[k].id;
  },
  async mode(g, p, list) { const id = await pickOne('Choose a game mode', 'Your Tour Guide: it lasts this whole game.', list.map(id => ({ id, src: `art/mode-${id}.webp`, name: EXTRAS[id].name, text: EXTRAS[id].text, glow: 'gift gamemode' }))); $('draft').hidden = true; return id; },
  whenever(g, p) { if (!wished || !g.canUse(p, wished, true)) return null; const id = wished; wished = null; return id; },
  queued(g, p) { if (!wished || !g.canUse(p, wished)) return null; const id = wished; wished = null; return id; },
  /* Cards from your own hand. One is enough: a click. More: mark them and confirm. */
  handOut,
  async cards(g, p, { why, min, max, from, cancel, to, waste }) {
    if (why === 'keep' && dealing) return keepOne(from);
    if (why === 'phantom' && from.includes(aimed)) return [aimed];
    T.sel = [];
    const one = min === 1 && max === 1, n = min === max ? min : 0;
    const text = { give: `Mark the ${plural(min, 'card')} you give to ${nameOf(to)}. ${waste ? 'The rest is discarded' : 'You keep the rest'}`, keep: one ? 'Click the card you keep' : `Mark the ${n} cards you keep`, trade: 'Click the card you give away', snake: 'Click the card you lose', momentum: 'Momentum: click a card to discard', phantom: 'Click the card to lay face down', mulligan: 'Mark the cards to swap for new ones', discard: one ? 'Click a card to discard' : `Mark ${n} cards to discard` }[why];
    choices(text, []);
    $('ask').classList.add('lean');
    if (!one) { const b = el('button', 'gold mx-ok'); b.type = 'button'; b.addEventListener('click', () => { const l = T.sel.map(id => from.find(c => c.id === id)); T.sel = []; answer(l); }); $('ask-options').append(b); }
    if (cancel) never();
    const done = need('cards', { min, max, from, why, one, text: text + '.', refresh() { const b = $('ask').querySelector('.mx-ok'); if (!b) return; const k = T.sel.length; b.textContent = why === 'give' ? `Give ${k} of ${n}` : why === 'keep' ? `Keep ${k} of ${n}` : `Discard ${k}${n ? ' of ' + n : ''}`; b.disabled = k < Math.max(1, min) || k > max; } });
    T.waiting.refresh();
    const got = await done;
    T.sel = [];
    return got;
  },
  ask(g, p, { what, options, n }) {
    const h = plural(p.hand.length, 'card'), Q = {
      bank: ['Swap your hand for the cards aside?', { swap: `Take the ${plural(n, 'card')}`, keep: `Keep your ${h}` }],
      interest: ['Interest: discard your hand first?', { discard: 'Discard, draw 8', keep: 'Draw 8' }],
    }[what];
    choices(Q[0], options.map(o => ({ value: o, label: Q[1][o] })));
    if (what === 'interest') [...$('ask-options').children].forEach((b, i) => { if (options[i]) b.classList.add(options[i] === 'keep' ? 'go' : 'stop'); });
    return need('ask', { text: Q[0].replace(/([^?])$/, '$1.') });
  },
  react(g, p, { by, what, own = ['rewind'] }) {
    const w = { zero: 'takes a card from your hand', swap: 'swaps hands with you', duel: 'challenges you to a duel', accountability: 'sends you into a duel instead', stakes: 'plays High Stakes: everybody shows a card, and the lowest number is eliminated', redraw: 'gives you a new hand', skip: 'skips you', eliminate: 'eliminates you' }[what];
    const names = own.map(k => BY[k].name).join(' or '), two = own.length > 1;
    choices(`${nameOf(by)} ${w}. Use ${names}?${own.includes('power') ? ` ${two ? 'Power Switch turns' : 'It turns'} all card effects off until your next turn.` : ''}`, [...own.map(k => ({ value: k, label: two ? BY[k].name : k === 'power' ? 'Switch it off' : 'Ignore it' })), { value: false, label: 'Let it happen' }]);
    sfx('more');
    return need('ask', { text: `Use ${names}, or save it.` });
  },
  /* Malware: click the cards in the order they should be drawn, and one again to take its number back. */
  order(g, p, cards) {
    choices(`Click them in the order they will be drawn. Click one again to unpick it`, []);
    const row = el('div', 'mx-peek'), got = [], done = el('button', 'go', 'Put them back in this order'), all = []; done.type = 'button'; done.disabled = true;
    const show = () => { for (const [c, b] of all) { const k = got.indexOf(c) + 1; b.lastChild.textContent = k || ''; b.classList.toggle('on', k > 0); b.setAttribute('aria-pressed', k > 0); } done.disabled = got.length < cards.length; };
    for (const c of cards) {
      const b = el('button', '', `<img src="cards/${c.s}-${c.n}.jpg" alt="${T.cardName(c)}"><em></em>`); b.type = 'button'; all.push([c, b]);
      b.addEventListener('click', () => { const k = got.indexOf(c); if (k < 0) got.push(c); else got.splice(k, 1); sfx('pick', { off: k >= 0 }); show(); });
      row.append(b);
    }
    done.addEventListener('click', () => { if (got.length === cards.length) answer([...got]); });
    $('ask-options').append(row, done);
    never('Leave them');
    return need('ask', { text: 'Malware: number 1 is drawn first.' });
  },
};
function never(label = 'Never mind') { const b = el('button', 'undo'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { T.sel = []; answer(null); }); $('ask').append(b); }

/* ---------- tiles and labels on the table ---------- */
const tile = (p, id) => $('trays').querySelector(`[data-p="${p}"] [data-id="${id}"]`);
/* Heights of the augment cards on the table: yours, those of players along the top, and those at the sides. */
const sizes = m => m.phone ? { me: Math.round(Math.max(44, Math.min(62, 62 - (780 - innerHeight) * .22))), top: T.game.players.length > 5 ? 32 : 38, side: 0 } : { me: Math.max(46, Math.min(58, innerHeight * .072)), top: innerHeight < 680 ? 56 : Math.min(92, innerHeight * .108), side: Math.min(112, innerHeight * .135) };
/* How much height the tiles under the opponents along the top need. */
function room(m) {
  if (!on() || !T.game.players[0].augs.length) return 0;
  return sizes(m).top + 9 + (m.phone ? Math.min(2, Math.ceil(news().length / 2)) * 23 : 0);
}
/* On a phone yours stand above your hand, where the count of your cards is. */
const below = m => (on() && m.phone && T.game.players[0].augs.length ? sizes(m).me - 34 : 0);
/* Yours are whole cards in a row left of your hand, larger than those of the others where there is room, and overlapping where there
   is not. s, h: one card. step: from one to the next. w: all of them. */
function icons(m) {
  const a = on() ? T.game.players[0].augs : [], k = a.length, gap = m.phone ? 5 : 8, lone = a.some(x => x.key === 'phantom'), q = W0 / H0;      // above that one lies a card
  if (!k) return { k, s: 0, h: 0, gap, step: 0, lone, w: 0 };
  const z = sizes(m), wide = m.phone ? m.W - 176 : m.W * .178, least = m.phone ? z.me : m.W >= 1180 ? z.side : z.top, most = m.phone ? z.me : Math.min(170, m.H * .15, lone ? m.h * .52 : 1e4);
  const h = Math.min(most, Math.max(Math.min(least, most), (wide - (k - 1) * gap) / k / q)), s = Math.round(h * q), step = k > 1 ? Math.min(s + gap, (wide - s) / (k - 1)) : 0;
  return { k, s, h: Math.round(h), gap, step, lone, w: Math.round(s + (k - 1) * step) };
}
let mineAt = null;      // where they are, as layout() last said
function trays(m, boxes, top, own) {
  if (!on()) return;
  if (own) mineAt = own; own ||= mineAt;
  const g = T.game, s = sizes(m), box = $('trays');
  boxes ||= T.boxes;
  for (const p of g.players) {
    let t = box.querySelector(`[data-p="${p.i}"]`);
    if (!t) { t = el('div', 'tray'); t.dataset.p = p.i; box.append(t); }
    const q = boxes?.[p.i], atSide = p.i && q && !m.phone && m.W >= 1180 && (q.x < m.W * .2 || q.x > m.W * .8), h = p.i ? atSide ? s.side : s.top : s.me, w = Math.round(h * W0 / H0), k = p.augs.length;
    // One row. Where it gets narrow they overlap; yours move above the hand before that hides too much.
    const cell = m.phone ? m.W / (g.players.length - 1) - 8 : atSide ? 214 : m.W >= 1180 ? g.players.length > 5 ? m.W * .19 : 300 : m.W / (g.players.length - 1) - 20;
    const mine = !p.i, wide = mine ? own.s : w, tall = mine ? own.h : Math.round(h), gap = m.phone ? 4 : 6;
    const step = mine ? own.step : k > 1 ? Math.max(9, Math.min(wide + gap, (cell - wide) / (k - 1))) : 0;
    const key = [wide, step.toFixed(1), ...p.augs.map(a => a.id)].join();
    if (t.dataset.key !== key) {
      t.dataset.key = key; t.textContent = '';
      for (const a of p.augs) {
        const b = el('button', 'mx ' + rarity(a.id), '<em></em>'); b.type = 'button'; b.dataset.id = a.id;
        b.style.cssText = `background-image:url(${pic(a.id)});width:${wide}px;height:${tall}px` + (t.firstChild ? `;margin-left:${(step - wide).toFixed(1)}px` : '');
        b.setAttribute('aria-label', `${nameOf(p.i)}: ${BY[a.id].name}. ${BY[a.id].text}`);
        b.addEventListener('mouseenter', () => { if (T.canHover.matches && !open?.pinned && !held?.on) peek(p.i, a.id); });
        b.addEventListener('mouseleave', () => { clearTimeout(soon); if (open && !open.pinned) hideCard(); });
        if (p.i === 0) b.addEventListener('pointerdown', e => seize(e, a.id, b));
        b.addEventListener('click', () => { if (performance.now() - pulledAt < 350) return; if (open?.pinned && open.id === a.id && open.p === p.i) hideCard(); else showCard(p.i, a.id, true); });
        b.addEventListener('dblclick', () => { if (p.i === 0 && performance.now() - pulledAt > 350 && BY[a.id].when !== 'none') use(a.id); });
        t.append(b);
      }
    }
    for (const a of p.augs) {
      const b = t.querySelector(`[data-id="${a.id}"]`), spent = !!a.max && !a.left && !(a.key === 'allstar' && p.reserve), live = p.i === 0 && usable(a.id) && ['turn', 'rest'].includes(T.waiting?.kind) && BY[a.id].when !== 'none';
      b.classList.toggle('spent', spent); b.classList.toggle('off', !!g.emp || p.status !== 'active'); b.classList.toggle('can', live);
      b.classList.toggle('armed', !p.i && wished === a.id || a.key === 'clone' && !!p.clone || a.key === 'wheel' && !!p.wheel || a.key === 'guru' && !!p.guru || a.key === 'phantom' && !!p.phantom || a.key === 'safe' && p.safe === true || a.key === 'cloak' && p.safe === 'cloak' || a.key === 'allstar' && !!p.reserve || a.key === 'timeloop' && !!p.extra || a.key === 'loan' && T.game.loans.some(l => l.by === p.i));
      b.firstChild.textContent = a.max > 1 && a.left ? a.left : '';
    }
    if (p.i && q) { t.style.cssText = `left:${q.x}px;top:${q.y + q.h / 2 - 3}px`; }
    else if (!p.i && top !== undefined) {
      // Left of your count, or above the hand where that needs the whole width. On a phone in line with your count.
      const low = own.near ? m.bar + 8 : own.low;
      t.style.cssText = m.phone ? `right:6px;bottom:${m.H - top + 6}px` : `right:${own.right}px;bottom:${low}px`;
    }
    const pip = $('seat' + p.i)?.querySelector('.pips'), now = pips(p.i);
    if (pip) { if (pip.outerHTML !== now) pip.outerHTML = now; } else $('seat' + p.i)?.querySelector('div')?.insertAdjacentHTML('beforeend', now);
  }
  $('augs-label')?.remove();
  fates(m); magShown(); wheelsShown();
  if (open && !open.pinned && !tile(open.p, open.id)?.matches(':hover')) hideCard();
}
/* ---------- Roulette: the magazine ---------- */
/* The magazine of a rifle lies between whoever used Roulette and the pile that is played on, with one round for every turn that is
   left. You see right through it: the spring pushes the rest up when a round leaves. y in the drawing: 0 at the lips, 165 at the floor.
   Several can count down at once, each in its own magazine: id of the countdown -> {g, by, e, busy, key}. */
const mags = new Map();
const bend = y => ({ x: -22 * (y / 165) ** 1.7, a: Math.atan(-22 * 1.7 / 165 * (y / 165) ** .7) * -180 / Math.PI }), seatIn = (y, off = 0) => { const q = bend(y); return `translate(${(q.x + off).toFixed(1)}px,${y.toFixed(1)}px) rotate(${q.a.toFixed(1)}deg)`; };
const MAGAZINE = (() => {
  const Y = Array.from({ length: 12 }, (_, i) => i * 15), side = w => Y.map(y => `${(bend(y).x + w).toFixed(1)} ${y}`), body = `M${side(-29).join('L')}L${side(29).reverse().join('L')}Z`, line = w => `<path d="M${side(w).slice(1).join('L')}"/>`;
  return `<svg viewBox="-66 -24 112 208"><defs><linearGradient id="mag-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4c17"/><stop offset=".3" stop-color="#ffe39a"/><stop offset=".55" stop-color="#d69a3c"/><stop offset="1" stop-color="#5c360d"/></linearGradient><linearGradient id="mag-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d2f16"/><stop offset=".32" stop-color="#ffb48a"/><stop offset=".6" stop-color="#b9592e"/><stop offset="1" stop-color="#4b1c0b"/></linearGradient><linearGradient id="mag-s"><stop offset="0" stop-color="#4b453d"/><stop offset=".16" stop-color="#2a2622"/><stop offset=".8" stop-color="#1a1714"/><stop offset="1" stop-color="#3a352f"/></linearGradient></defs>
  <path d="${body}" fill="#0d0b09" fill-opacity=".86"/><g class="spring"><path d="M-17 0L17 9L-17 18L17 27L-17 36L17 45L-17 54L17 63L-17 72L17 81L-17 90L17 100" vector-effect="non-scaling-stroke"/></g><g class="stack"></g><g class="follower"><path d="M-25-5H24V3L18 8H-19L-25 3Z"/></g>
  <path class="shell" d="${body}"/><g class="ribs">${line(-24)}${line(24)}${[52, 82, 112, 142].map(y => { const q = bend(y); return `<path d="M-29 0H-16M16 0H29" transform="translate(${q.x.toFixed(1)} ${y}) rotate(${q.a.toFixed(1)})"/>`; }).join('')}</g><path class="lips" d="M-29 6V-9Q-28-14-21-13L-15-11M29 6V-9Q28-14 21-13L15-11"/><path class="lips" d="M29 34h5v13h-5"/><path class="foot" d="M-34-3H33Q36-3 36 1V7Q36 11 32 11H-33Q-37 11-37 7V1Q-37-3-34-3Z" transform="translate(${bend(165).x} 167) rotate(${bend(165).a.toFixed(1)})"/></svg><b></b><u></u><u></u><u></u>`;
})();
const ROUND = '<g class="round"><path fill="url(#mag-b)" d="M-7-5.6H22V-4.6H23.500V-5.800H26V5.800H23.500V4.600H22V5.600H-7L-11 3.300H-14V-3.300H-11Z"/><path fill="url(#mag-c)" d="M-14-3.300Q-22-3-27 0Q-22 3-14 3.300Z"/></g>', TOP = 5, PITCH = 13.2;
function magPlace(mag) {
  const m = T.metrics(), key = [m.W, m.H, T.game.active, !!T.game.duel].join(), e = mag.e, H = m.phone ? 84 : 138; if (mag.key === key) return; mag.at = null; mag.key = key;
  const at = mag.at = { ...nook(mag.by, H * .56, H, e), H }; e.style.cssText = `left:${at.x}px;top:${at.y}px;--h:${H}px`;
}
/* Between that player's hand and the pile, at the nearest place where it covers nothing. */
function nook(by, W, H, self, near = .5) {
  const m = T.metrics(), g = T.game, box = e => e.getBoundingClientRect(), pile = box($('spot-pile' + (g.active ?? 0))), a = { x: pile.left + pile.width / 2, y: pile.top + pile.height / 2 }, h = T.handSpot(by), from = by ? h : { x: h.x, y: T.handTop || h.y - m.h / 2 }, ideal = { x: a.x + (from.x - a.x) * near, y: a.y + (from.y - a.y) * near };
  const taken = [...document.querySelectorAll('#center .spot, #center .spot-label, #center .count, #token, #color, #seats > *, #trays > *, #fates li, #cards .card, #ammo i, .fwheel')].filter(e => e !== self).map(box).filter(r => r.width && r.height); taken.push({ left: m.W / 2 - (m.phone ? 150 : 200), right: m.W / 2 + (m.phone ? 150 : 200), top: box($('say')).top || -99, bottom: box($('say')).bottom || -99 }, { left: 0, right: m.W, top: -99, bottom: m.phone ? 34 : 40 }, { left: 0, right: m.W, top: m.H - m.bar - 4, bottom: m.H + 99 });
  // The magazines by where they are going, not by where they are on their way.
  const now = [m.W, m.H, g.active, !!g.duel].join(); for (const o of mags.values()) if (o.at && o.e !== self && o.key === now) taken.push({ left: o.at.x - o.at.H * .28, right: o.at.x + o.at.H * .28, top: o.at.y - o.at.H / 2, bottom: o.at.y + o.at.H / 2 });
  // Beside each pile the colour is told, and what is being collected: on a phone right below it.
  for (const k of [0, 1]) { const r = box($('spot-pile' + k)); taken.push(m.phone ? { left: r.left - 26, right: r.right + 26, top: r.bottom, bottom: r.bottom + 34 } : { left: k ? r.right : r.left - 150, right: k ? r.right + 150 : r.left, top: r.top + r.height / 2 - 24, bottom: r.top + r.height / 2 + 36 }); }
  let best = null; const bw = W / 2 + 4, bh = H / 2 + 4;
  for (let x = bw + 2; x < m.W - bw; x += 10) for (let y = bh; y < m.H - m.bar - bh; y += 10) {
    let cost = Math.hypot(x - ideal.x, y - ideal.y); if (cost > (best?.cost ?? 1e9)) continue;
    for (const r of taken) { const w = Math.min(x + bw, r.right) - Math.max(x - bw, r.left), v = Math.min(y + bh, r.bottom) - Math.max(y - bh, r.top); if (w > 0 && v > 0) cost += 40 + w * v * .5; }
    if (cost < (best?.cost ?? 1e9)) best = { x, y, cost };
  }
  return best;
}
/* Every round in its place: the first right under the lips, then what carries them, and the spring down to the floor. */
function magLie(mag) {
  const e = mag.e, list = [...e.querySelectorAll('.round:not(.gone)')], end = list.length ? TOP + (list.length - 1) * PITCH + 11 : 7;
  list.forEach((r, k) => { r.style.transform = seatIn(TOP + k * PITCH, k % 2 ? 2 : -2); });
  e.querySelector('.follower').style.transform = seatIn(end + 1); e.querySelector('.spring').style.transform = `translate(${bend(end + 8).x.toFixed(1)}px,${end + 8}px) skewX(${(Math.atan((bend(165).x - bend(end + 8).x) / Math.max(1, 157 - end)) * 180 / Math.PI).toFixed(1)}deg) scaleY(${Math.max(.02, (156 - end) / 100).toFixed(3)})`;
  const n = list.length, b = e.querySelector('b'); if (b.textContent !== String(n)) { b.textContent = n; if (!calm.matches && n) animate(b, { transform: ['scale(1.7)', 'none'] }, 240); } e.dataset.left = n > 0 && n < 4 && !mag.busy ? n : ''; e.setAttribute('aria-label', `Roulette: ${plural(n, 'turn')} left`);
}
function magNew(id, by, busy) { const e = document.createElement('div'), mag = { g: T.game, by, e, busy }; e.className = 'mag'; e.setAttribute('role', 'img'); e.innerHTML = MAGAZINE; $('mags').append(e); mags.set(id, mag); return mag; }
function magOut(id, by) {
  const mag = magNew(id, by, true), e = mag.e; magPlace(mag); magLie(mag); sfx('magazine');
  if (!calm.matches) { const h = T.handSpot(by), r = e.getBoundingClientRect(); animate(e, { transform: [`translate(${h.x - r.left - r.width / 2}px,${h.y - r.top - r.height / 2}px) rotate(-70deg) scale(.6)`, 'translate(0,-8px) rotate(6deg) scale(1.08)', 'none'], opacity: [0, 1, 1], offset: [0, .75, 1] }, 460 * pace()); }
}
async function magLoad(id, n) {
  const g = T.game, me = mags.get(id), e = me?.e; if (!me) return; const gap = Math.min(150, 1100 / n) * pace();
  for (let i = 0; i < n; i++) {
    // Pressed down from above, onto the ones that are in already.
    e.querySelector('.stack').insertAdjacentHTML('afterbegin', ROUND); const r = e.querySelector('.round'); magLie(me); sfx('bullet');
    if (!calm.matches) { r.animate({ transform: ['translate(-30px,-34px) rotate(-24deg)', 'translate(-14px,-6px) rotate(-8deg)', seatIn(TOP, -2)], opacity: [0, 1, 1] }, { duration: Math.min(210, gap * 1.3), easing: 'ease-in' }); animate(e, { translate: ['0 0', '0 3px', '0 0'] }, 110); }
    await wait(calm.matches ? 0 : gap); if (g !== T.game || mags.get(id) !== me) return;
  }
  await wait(260 * pace()); setTimeout(() => { me.busy = false; if (mags.get(id) === me && T.game === g) layout(); }, 60);
}
/* A turn is over: the round on top jumps out with a click. */
async function magPop(id, left) {
  const mag = mags.get(id); if (!mag) return; const e = mag.e, all = [...e.querySelectorAll('.round:not(.gone)')];
  for (const r of all.slice(0, Math.max(0, all.length - left))) {
    r.classList.add('gone'); sfx('unclip'); if (calm.matches) { r.remove(); continue; }
    r.animate({ transform: [seatIn(TOP, -2), 'translate(-16px,-7px) rotate(-6deg)', 'translate(-44px,-40px) rotate(-150deg)', 'translate(-74px,70px) rotate(-430deg)'], opacity: [1, 1, 1, 0], offset: [0, .16, .46, 1], easing: 'ease-out' }, { duration: 720 * pace(), fill: 'forwards' }); setTimeout(() => r.remove(), 700 * pace());
    const q = e.getBoundingClientRect(); M.sparks?.(q.left + q.width * .45, q.top + q.height * .06, 6, '#ffd98a', { speed: [60, 260] }); animate(e, { rotate: ['0deg', '4deg', '-1.5deg', '0deg'] }, 260);
  }
  magLie(mag); if (left && left < 4) magAlarm(left, e); await wait((left ? left < 4 ? 520 : 240 : 620) * pace());
}
/* The last three rounds: red waves run from the magazine over the whole table, and more of them the nearer it gets. */
function magAlarm(left, e) {
  sfx('alarm', { left }); if (calm.matches) return; const m = T.metrics(), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .42, k = m.phone ? .55 : 1, n = 5 - left;
  for (let i = 0; i < n; i++) M.cast?.({ k: 'ring', x, y, w: (1500 - left * 260) * k, s0: .03, s1: 1, pow: 2, delay: i * 190, life: 1150, c: '#ff2a1f', a: .95, in: 0, out: .75 });
  M.flash?.(x, y, 300 * k, '#ff3b2a', { life: 420 }); M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 1200, c: '#ff1f1a', a: .62 - left * .1, in: .1, out: .7 });
}
function magAway(id) { const e = mags.get(id)?.e; mags.delete(id); if (!e) return; if (calm.matches) return e.remove(); animate(e, { opacity: [1, 0], scale: [1, .9] }, 260).onfinish = () => e.remove(); }
/* With every layout: put away once Roulette is over, and moved along if the table is another one. */
function magShown() {
  const g = T.game, list = g.bombs || [];
  for (const [id, mag] of [...mags]) if (mag.g !== g || !mag.busy && !list.some(b => b.id === id)) magAway(id);
  for (const b of list) if (!mags.has(b.id)) { const mag = magNew(b.id, b.by); mag.e.querySelector('.stack').innerHTML = ROUND.repeat(b.left); magLie(mag); }
  for (const mag of mags.values()) { magPlace(mag); mag.e.classList.toggle('off', !!g.emp); }
}
/* ---------- Lucky Wheel: the wheel that counts down ---------- */
/* It lies by whoever has it, with a lit pocket for every turn they still have to come: the one being played is not counted, so what you
   read while you wait is what is left. When their turn starts it comes to the middle for everyone to see, turns, and that pocket goes out. */
const LUCKY = (() => {
  const at = (r, d) => [r * Math.sin(d * Math.PI / 180), -r * Math.cos(d * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
  return `<svg viewBox="-64 -70 128 136"><defs><linearGradient id="lw-g" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".4" stop-color="#d8a044"/><stop offset=".7" stop-color="#8b5a1c"/><stop offset="1" stop-color="#f3cf85"/></linearGradient><radialGradient id="lw-r"><stop offset=".3" stop-color="#ff5b45"/><stop offset="1" stop-color="#8e1410"/></radialGradient></defs><circle r="60" fill="#14100c" stroke="url(#lw-g)" stroke-width="5"/>
  <g class="disc">${[0, 1, 2, 3, 4].map(k => `<g class="pocket"><path d="M${at(24, k * 72 - 36)}L${at(54, k * 72 - 36)}A54 54 0 0 1 ${at(54, k * 72 + 36)}L${at(24, k * 72 + 36)}A24 24 0 0 0 ${at(24, k * 72 - 36)}Z"/><path class="gem" d="M0-47L6-39L0-31L-6-39Z" transform="rotate(${k * 72})"/></g>`).join('')}${Array.from({ length: 10 }, (_, k) => `<circle class="peg" r="2.300" cx="0" cy="-56" transform="rotate(${k * 36})"/>`).join('')}</g>
  <circle r="24" fill="#0d0a08" stroke="url(#lw-g)" stroke-width="3"/><path class="pointer" d="M-8-69H8L0-49Z"/></svg><b></b>`;
})();
const wheels = () => [...document.querySelectorAll('.fwheel:not(.shown)')], wheelOf = p => wheels().find(e => +e.dataset.p === p), turnsOf = (left, now) => (!left ? 'Last turn' : now ? `${left} more after this` : plural(left, 'turn') + ' left'), toCome = p => 5 - Math.min(5, p.wheel);
/* As it lies when so many turns are left, without anything moving. */
function wheelAt(e, left, turn = -(5 - left) * 72 + (left > 4 ? 36 : 72)) {
  e.dataset.left = left; e.querySelector('b').textContent = left; const t = e.querySelector('span'); if (t) t.textContent = turnsOf(left); e.querySelectorAll('.pocket').forEach((q, k) => q.classList.toggle('out', k < 5 - left));
  e.querySelector('.disc').style.transform = `rotate(${turn}deg)`; e.setAttribute('aria-label', `Lucky Wheel: ${turnsOf(left)}`);
}
function wheelNew(p, left) {
  const e = document.createElement('div'); e.className = 'fwheel'; e.dataset.p = p; e.g = T.game; e.setAttribute('role', 'img'); e.innerHTML = LUCKY + '<i><em></em><span></span></i><u></u><u></u>'; $('mags').after(e); wheelAt(e, left); wheelPlace(e); return e;
}
function wheelPlace(e) {
  const m = T.metrics(), key = [m.W, m.H, T.game.active, !!T.game.duel].join(), H = m.phone ? 66 : 108; if (e.key === key) return; e.key = key;
  const p = +e.dataset.p, at = nook(p, H, H * 1.34, e, m.phone ? .5 : .8); e.style.cssText = `left:${at.x}px;top:${at.y}px;--h:${H}px`; e.querySelector('em').textContent = nameOf(p);
}
/* With every layout: one for each player whose wheel is running. */
function wheelsShown() {
  const g = T.game;
  for (const e of wheels()) if (e.g !== g) e.remove(); else if (!e.busy && !g.players[e.dataset.p].wheel) { e.className = 'fwheel shown'; if (calm.matches) e.remove(); else animate(e, { opacity: [1, 0], scale: [1, .9] }, 260).onfinish = () => e.remove(); }
  for (const p of g.players) if (p.wheel && p.status === 'active') { const e = wheelOf(p.i) || wheelNew(p.i, toCome(p)); wheelPlace(e); if (!e.busy) e.querySelector('span').textContent = turnsOf(toCome(p), g.turn === p.i); e.classList.toggle('off', !!g.emp); }
}
/* To the middle and back. left: the turns that are left now; won: it stops for good. */
async function wheelTurn(p, left, won) {
  const g = T.game, e = wheelOf(p) || wheelNew(p, Math.min(5, left + 1)), k = pace(), over = won !== undefined; e.busy = true;
  if (calm.matches) { if (!over) wheelAt(e, left); await wait(900 * k); e.busy = false; return; }
  const m = T.metrics(), h = Math.min(m.H * .4, m.phone ? 230 : 320), r = e.getBoundingClientRect(), x = m.W / 2, told = $('say').getBoundingClientRect(), low = told.height && told.top > m.H * .4 ? told.top - h * .41 - 54 : m.H, y = Math.max(h * .67 + 6, Math.min(m.H * .42, low)), was = +e.dataset.left, spin = (over ? 1500 : 1000) * k, far = `translate(${r.left + r.width / 2 - x}px,${r.top + r.height / 2 - y}px) scale(${r.width / h})`;
  const shell = T.effect(`<div class="fwheel shown" style="left:${x}px;top:${y}px;--h:${h}px">${LUCKY}<i></i></div>`, spin + 2600 * k + 400), big_ = shell.firstChild, label = big_.querySelector('i'), disc = big_.querySelector('.disc');
  wheelAt(big_, was); if (over) { big_.querySelector('b').textContent = ''; big_.querySelectorAll('.pocket').forEach(q => q.classList.remove('out')); } label.textContent = nameOf(p); e.style.visibility = 'hidden';
  animate(big_, { transform: [far, 'scale(1.05)', 'none'], offset: [0, .8, 1] }, 340 * k, { easing: 'cubic-bezier(.2,.7,.3,1)' }); await wait(340 * k); if (g !== T.game) return;
  const from = parseFloat(disc.style.transform.slice(7)), to = over ? from - 1080 - 36 : left > 4 ? from - 720 : -(4 - left) * 72 - 720; sfx('ratchet', { n: over ? 22 : 12, d: spin / 1000 });
  disc.animate({ transform: [`rotate(${from}deg)`, `rotate(${to}deg)`] }, { duration: spin, easing: 'cubic-bezier(.15,.55,.25,1)', fill: 'forwards' }); await wait(spin); if (g !== T.game) return;
  if (over) { big_.classList.add(won ? 'won' : 'lost'); for (const w of [big_, e]) w.querySelector('b').textContent = won ? '★' : '✕'; big_.querySelectorAll('.pocket').forEach(q => q.classList.toggle('out', !won)); M.flash(x, y, h * 1.6, won ? '#ffd27a' : '#ff3a2c', { a: .7 }); M.sparks(x, y, 40, won ? '#ffd98a' : '#ff5a3d'); }
  else {
    wheelAt(big_, left, to); wheelAt(e, left); label.textContent = `${nameOf(p)}: ${turnsOf(left, true).toLowerCase()}`; animate(big_.querySelector('b'), { transform: ['scale(1.9)', 'none'] }, 260 * k);
    if (left < 2) magAlarm(left + 1, big_); else { sfx('unclip'); M.flash(x, y - h * .4, h * .7, '#ffb060', { a: .5 }); }
  }
  await wait((left < 2 ? 1250 : 850) * k); if (g !== T.game) return;
  animate(big_, over ? { transform: ['none', 'scale(1.12)'], opacity: [1, 0] } : { transform: ['none', far] }, 280 * k, { easing: 'ease-in' }); await wait(270 * k); shell.remove(); e.style.visibility = ''; e.busy = false;
}
/* 1: “4 turns left”, 2: “2 and 7 turns left” */
const shots = l => { const n = l.map(b => b.left).sort((a, b) => a - b); return n.length < 2 ? `${plural(n[0], 'turn')} left` : `${n.slice(0, -1).join(', ')} and ${n.at(-1)} turns left`; };
/* What is going on at the table: labels at both sides of the piles, or in a row above them on a phone. */
function news() {
  const g = T.game, list = [], until = by => (by == null ? '' : by === 0 ? ' until your turn' : ` until ${nameOf(by)}’s turn`);
  if (g.active !== null || g.modes.length) {
    if (g.bombs.length && innerWidth >= 760) list.push(['red', `Roulette: ${shots(g.bombs)}`]);
    if (g.emp) list.push(['blue', 'Augments off' + until(g.emp.by)]);
    if (g.nofx) list.push(['blue', 'Card effects off' + until(g.nofx.by)]);
    for (const q of g.modes) list.push(['gold', EXTRAS[q.id].name + until(q.by)]);
    for (const p of g.players) if (p.status === 'active') {
      if (p.wheel && innerWidth >= 760) list.push(['red', `Lucky Wheel: ${nameOf(p.i)}, ${turnsOf(toCome(p), g.turn === p.i).toLowerCase()}`]);
      if (p.safe) list.push(['green', `${nameOf(p.i)} ${verb(p.i, 'are', 'is')} safe`]);
      if (p.extra) list.push(['green', `Another turn for ${whom(p.i)}`]);
    }
  }
  return list;
}
function fates(m) {
  const list = news(), half = m.phone ? list.length : Math.ceil(list.length / 2), html = [list.slice(0, half), list.slice(half)].map((l, k) => `<ul class="${k ? 'r' : 'l'}">${l.map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ul>`).join(''), e = $('fates');
  if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; }
  const out = m.col + m.ph / 2 + 22;
  e.style.cssText = `left:${m.W / 2}px;top:${m.phone ? m.high - 4 - Math.min(2, Math.ceil(list.length / 2)) * 23 : m.high}px;--gap:${2 * out}px;--wide:${m.phone ? m.W - 8 : Math.max(150, Math.min(290, m.W / 2 - out - 20))}px`;
}
/* ---------- what lasts ----------
   EMP Burst and Power Switch can be seen on the table for as long as they count. EMP: a wave goes out from the middle again and
   again, and now and then electricity leaps over the table and out of the dead augments. Power Switch: the table goes grey, as
   if somebody had pulled the plug, and every card that is played is crossed out with the seal of the 8, because it does nothing.
   All of it follows the game itself, so it is there after a reload as well, and gone the moment the game says so. */
const DUD = '<svg class="dud" viewBox="-50 -50 100 100" aria-hidden="true"><circle class="disc" r="41"/><circle class="ring" r="40"/><circle class="thin" r="46"/><circle class="thin" r="34.500"/><path class="bar" pathLength="1" d="M-28-28 28 28"/></svg>';
let storm = 0, beat = 0;
function lasting() {
  const g = T.game, live = on() && !g.over && !g.dead, emp = live && !!g.emp, off = live && !!g.nofx, b = document.body, was = b.classList.contains('nopower');
  b.classList.toggle('emped', emp); b.classList.toggle('nopower', off);
  if (off !== was && !calm.matches) (off ? shutDown : comeOn)();
  for (const e of document.querySelectorAll('#cards .dud')) { const id = e.parentElement.dataset.id; if (!off || !g.piles.some(p => p.cards.some(c => c.id === id))) { if (!off && !calm.matches) animate(e, { opacity: [1, 0], scale: [1, 1.5] }, 420).finished.then(() => e.remove(), () => e.remove()); else e.remove(); } }
  if (emp && !storm && !calm.matches) { beat = 0; storm = setInterval(crackle, 260); } else if (!emp && storm) { clearInterval(storm); storm = 0; }
}
/* The light goes: it flickers, and what is left of it runs together into a line and is gone, like an old television. */
function shutDown() {
  const e = $('dark'), m = T.metrics(), k = pace(); sfx('poweroff', { ms: 700 * k });
  animate(e, { opacity: [0, 1, .15, .9, .3, 1, 1], offset: [0, .1, .2, .34, .46, .6, 1], easing: 'steps(1, end)' }, 720 * k, { easing: 'linear', fill: 'none' });
  const line = el('div', 'tvline'); $('fx').append(line); animate(line, { transform: ['scale(1, 60)', 'scale(1, 1)', 'scale(.75, .7)', 'scale(0, .5)'], opacity: [0, .95, 1, 0], offset: [0, .42, .7, 1] }, 620 * k, { easing: 'ease-in' }).finished.then(() => line.remove(), () => line.remove());
  M.flash(m.W / 2, m.cy, 260, '#dfe8f2', { life: 420, a: .5, delay: 380 });
}
function comeOn() { animate($('dark'), { opacity: [1, .2, .9, 0], offset: [0, .25, .5, 1], easing: 'steps(1, end)' }, 560 * pace(), { easing: 'linear', fill: 'none' }); }
const EMP = '#58b8ff', PALE = '#d9f1ff', rnd = (a, b) => a + Math.random() * (b - a);
/* A leap of electricity from a to b, in a few crooked steps. */
function arc(ax, ay, bx, by, thick = 34) {
  const n = 3, d = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / (d || 1), ny = (bx - ax) / (d || 1); let x = ax, y = ay;
  for (let i = 1; i <= n; i++) { const o = i < n ? rnd(-.16, .16) * d : 0, X = ax + (bx - ax) * i / n + nx * o, Y = ay + (by - ay) * i / n + ny * o; for (const [c, a, h] of [[EMP, .9, thick], [PALE, .8, thick * .6]]) M.cast?.({ k: 'bolt', x: (x + X) / 2, y: (y + Y) / 2, w: Math.hypot(X - x, Y - y) * 1.12, h, rot: Math.atan2(Y - y, X - x), life: 230, delay: (i - 1) * 28, c, a, in: 0, out: .5 }); x = X; y = Y; }
  M.sparks(bx, by, 7, PALE, { speed: [60, 380], c2: EMP }); M.flash(bx, by, 84, EMP, { life: 240, a: .6 });
}
function crackle() {
  const g = T.game; if (!on() || !g.emp || g.dead || !document.body.classList.contains('playing')) { clearInterval(storm); storm = 0; return; }
  if (document.hidden || !$('draft').hidden || document.querySelector('dialog[open]')) return;
  const m = T.metrics(), k = m.phone ? .62 : 1;
  if (beat++ % 13 === 0) {      // the wave, every three seconds or so
    const wide = Math.max(m.W, m.H) * 1.25;
    M.shock(m.W / 2, m.cy, wide, EMP, { life: 1500, a: .5 }); M.shock(m.W / 2, m.cy, wide * .8, PALE, { life: 1500, delay: 130, a: .22 }); M.cast?.({ k: 'glow', x: m.W / 2, y: m.cy, w: 300 * k, s0: .5, s1: 1.5, life: 620, c: EMP, a: .4, in: .1, out: .7 }); M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 1300, c: EMP, a: .4, in: .45, out: .5 });
  } else if (Math.random() < .28) {
    const dead = Math.random() < .5 && [...document.querySelectorAll('.tray .mx')].filter(e => e.offsetWidth), t = dead?.length ? dead[Math.floor(Math.random() * dead.length)].getBoundingClientRect() : null;
    if (t) { const x = t.left + t.width / 2, y = t.top + t.height / 2; arc(x - rnd(20, 44) * k, y + rnd(-34, 34) * k, x + rnd(20, 44) * k, y + rnd(-34, 34) * k, 24 * k); }
    else { const w = rnd(0, Math.PI * 2), r = rnd(110, 230) * k, x = rnd(.16, .84) * m.W, y = m.cy + rnd(-.24, .24) * m.H; arc(x, y, x + Math.cos(w) * r, y + Math.sin(w) * r * .7, 36 * k); }
  }
}
/* A card that was played while the effects are off. */
function cross(cards) {
  const e = T.el(cards.at(-1).id); if (!e || !T.game.nofx) return; for (const c of cards) T.el(c.id)?.querySelector('.dud')?.remove();
  e.insertAdjacentHTML('beforeend', DUD); if (calm.matches) return; const s = e.lastElementChild, k = pace(), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  sfx('skip', { ms: 230 * k }); animate(s, { scale: [2.1, .9, 1], opacity: [0, 1, 1], offset: [0, .6, 1] }, 340 * k); animate(s.querySelector('.bar'), { strokeDashoffset: [1, 0] }, 200 * k, { delay: 220 * k });
  setTimeout(() => { M.flash(x, y, 190, '#ff3b4e', { a: .45 }); M.land(x, y, 110); }, 200 * k);
}
/* Where your card under Phantom Hands lies: right above that augment. x, y, w, h: the card; mid, tall: card and augment
   together, which is where you can drop one. Worked out from where the tray is going, not from where it is on its way. */
function nest(m = T.metrics()) {
  const t = on() && T.game?.players[0].augs.length ? tile(0, BY.phantom.id) : null, tray = t?.parentElement;
  if (!t || T.game.players[0].status !== 'active') return null;
  const w = t.offsetWidth, x = m.W - parseFloat(tray.style.right) - tray.offsetWidth + t.offsetLeft + w / 2, low = m.H - parseFloat(tray.style.bottom), h = m.phone ? 50 : Math.min(88, m.h - tray.offsetHeight - 9), y = low - tray.offsetHeight - 9 - h / 2;
  return { x, y, w: h * .64, h, mid: (low + y - h / 2) / 2, tall: low - y + h / 2 };
}
/* Why these cards can not go there, or ''. */
function refuses(cards) {
  if (T.game.players[0].phantom) return 'One card lies there already. Take that one back first.';
  if (cards.length !== 1) return 'Only one card can lie there.';
  return usable(BY.phantom.id) ? '' : T.game.whyNot;
}
/* Cards that lie beside a hand: loans, cards aside in Banking War, and the phantom. */
function asides(place, m, boxes, top, beside) {
  if (!on()) return;
  const labels = [];
  for (const p of T.game.players) {
    const q = boxes[p.i], groups = [['reserve', p.reserve], ['loan', T.game.loansAt(p.i)], ['bank', p.bank], ['phantom', p.i && p.phantom ? [p.phantom] : null]].filter(x => x[1]?.length);
    groups.forEach(([what, cards], k) => {
      if (p.i) { const fold = m.fold, x = q.x + (k - (groups.length - 1) / 2) * fold * .9, y = q.y + q.h / 2 - fold * .34; cards.forEach((c, i) => place(c, x + i * 1.500, y - i * 1.500, fold * .72 / m.h, 90, 90 + k * 40 + i, false)); return; }
      const h = m.phone ? 50 : 92, gap = h * .64 + (m.phone ? 14 : 26), x = m.phone ? 26 + k * gap : beside ? m.W / 2 + beside + 50 + k * gap : m.W - 60 - k * gap, y = m.phone ? top - 66 - h / 2 - (T.offered() ? 44 : 0) : beside ? m.H - m.bar - m.h / 2 - 18 : top - 62;
      cards.forEach((c, i) => place(c, x + i * 2, y - i * 2, h / m.h, 0, 60 + k * 40 + i, false));
      labels.push(`<span style="left:${x}px;top:${y + h / 2 + 3}px">${{ loan: 'Loan', bank: 'Aside', reserve: 'Put down' }[what]}${cards.length > 1 ? ' ' + cards.length : ''}</span>`);
    });
  }
  const q = nest(m), lone = T.game.players[0].phantom;
  if (q && lone) place(lone, q.x, q.y, q.h / m.h, 0, 90, true, 'phantom');
  else if (q && T.courting()) labels.push(`<i style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px"></i>`);
  const html = labels.join(''), e = $('asides');
  if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; }
}

/* ---------- what happens, shown ---------- */
/* The card itself comes to the middle, so that everybody sees what was used. */
async function present(src, p, glow, hold) {
  const from = p === 0 && thrown && src === pic(thrown.id) ? thrown : null;      // from your hand, where you let go of it
  if (from) thrown = null;
  const g = T.game, m = T.metrics(), k = pace(), h = Math.min(m.H * .5, m.phone ? 320 : 430), a = p == null ? { x: m.W / 2, y: -h } : (() => { const t = tile(p, src.match(/aug-(.+)\.webp/)?.[1])?.getBoundingClientRect(); return t ? { x: t.left + t.width / 2, y: t.top + t.height / 2 } : handSpot(p); })(), x = m.W / 2, y = m.H * .42;
  const e = T.effect(`<img class="mx-shown" src="${src}" alt="" style="left:${x}px;top:${y}px;height:${h}px;--g:${glow}">`, (hold + 900) * k + 200), i = e.firstChild;
  if (from) { from.e.remove(); from.e = null; from.tile.classList.remove('lifted'); }
  if (calm.matches) { await wait(hold * k); e.remove(); return; }
  const away = `translate(-50%,-50%) translate(${a.x - x}px,${a.y - y}px) scale(.1)`;
  i.animate({ transform: [from ? `translate(-50%,-50%) translate(${from.cx - x}px,${from.cy - y}px) rotate(${from.rot}deg) scale(${from.s * from.high / h})` : away, 'translate(-50%,-50%) scale(1.06)', 'translate(-50%,-50%)'], opacity: [from ? 1 : .4, 1, 1], offset: [0, .8, 1] }, { duration: 380 * k, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
  sfx('reveal');
  setTimeout(() => { if (g !== T.game) return; M.flash(x, y, h * 1.5, glow, { a: .55 }); M.sparks(x, y, 26, glow); }, 300 * k);
  await wait((380 + hold) * k);
  i.animate({ transform: ['translate(-50%,-50%)', away], opacity: [1, 0] }, { duration: 300 * k, easing: 'ease-in', fill: 'forwards' });
  await wait(180 * k);
}
/* A card is taken from the draw pile, comes to the middle face down, is turned, and goes to the discard pile. */
async function fromDraw(card, text, glow, hold) {
  const g = T.game, m = T.metrics(), k = pace(), h = Math.min(m.H * .42, m.phone ? 250 : 330), w = h * .64, x = m.W / 2, y = m.H * .4, real = document.querySelector(`.card[data-id="${card.id}"]`);
  const spot = id => { const r = $(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.max(r.width, r.height) }; }, a = spot('spot-draw'), z = spot('spot-discard');
  const e = T.effect(`<div class="flip gift mx-turned" style="left:${x}px;top:${y}px;--cw:${w}px;--g:${glow}"><i><img src="cards/${card.s}-${card.n}.jpg" alt="${T.cardName(card)}"><b></b></i></div><b class="mx-count" style="left:${x}px;top:${y - h / 2 - 14}px;--g:${glow}">${text}</b>`, (hold + 2600) * k + 900), f = e.firstChild, label = e.lastChild;
  label.style.opacity = 0;
  real.style.visibility = 'hidden';        // the card itself moves along unseen
  layout();
  const there = (q, r) => `translate(${q.x - x}px,${q.y - y}px) rotate(${r}deg) scale(${q.h / h})`;
  sfx('cards', { n: 1 });
  if (!calm.matches) { animate(f, { transform: [there(a, 0), 'translateY(-18px) scale(1.04)', 'none'], offset: [0, .82, 1] }, 620 * k, { easing: 'cubic-bezier(.3,.7,.3,1)' }); await wait(980 * k); }
  f.classList.add('up'); sfx(glow === '#ff4d45' ? 'duel' : 'reveal');
  await wait(calm.matches ? 0 : 330);
  label.style.opacity = 1;
  if (!calm.matches) { animate(label, { transform: ['translateX(-50%) scale(1.5)', 'translateX(-50%)'], opacity: [0, 1] }, 260); if (g === T.game) { M.flash(x, y, h * 1.5, glow, { a: .55 }); M.sparks(x, y, 26, glow); } }
  await wait(hold * k + (calm.matches ? 400 : 0));
  if (!calm.matches) { label.style.opacity = 0; label.getAnimations().forEach(q => q.cancel()); f.classList.remove('up'); animate(f, { transform: ['none', there(z, 90)] }, 480 * k, { easing: 'cubic-bezier(.5,0,.3,1)' }); await wait(480 * k); }
  e.remove(); real.style.visibility = '';
}
async function stakeCards(shown, low, told) {
  const g = T.game, m = T.metrics(), k = pace(), still = calm.matches, cols = m.phone ? Math.min(3, shown.length === 4 ? 2 : shown.length) : shown.length, lines = Math.ceil(shown.length / cols), gap = m.phone ? 12 : 22;
  const h = Math.min(lines > 1 ? m.H * (m.phone ? .162 : .24) : m.H * .4, m.phone ? 190 : 270, ((m.W - 30) / cols - gap) / .64), w = h * .64, step = h + 46, y0 = m.H * (m.phone && lines > 1 ? .388 : .42) - (lines - 1) * step / 2 + 12;
  const spot = id => { const r = $(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: Math.max(r.width, r.height) }; }, a = spot('spot-draw'), z = spot('spot-discard');
  const at = shown.map((_, i) => { const row = Math.floor(i / cols), inRow = Math.min(cols, shown.length - row * cols); return { x: m.W / 2 + (i % cols - (inRow - 1) / 2) * (w + gap), y: y0 + row * step }; });
  const real = shown.map(s => document.querySelector(`.card[data-id="${s.card.id}"]`)); for (const r of real) if (r) r.style.visibility = 'hidden';
  layout();
  const e = T.effect(`<div class="stakes">${shown.map(({ p, card }, i) => `<div class="flip gift mx-turned" style="left:${at[i].x}px;top:${at[i].y}px;--cw:${w}px;--g:#a6763a"><i><img src="cards/${card.s}-${card.n}.jpg" alt="${T.cardName(card)}"><b></b></i></div><b class="st-who" style="left:${at[i].x}px;top:${at[i].y - h / 2 - 6}px;max-width:${w + gap - 4}px">${T.safeText(nameOf(p))}</b>`).join('')}</div>`, (shown.length * 420 + 5200) * k + 1500), box = e.firstChild, cards = [...box.querySelectorAll('.flip')], who = [...box.querySelectorAll('.st-who')];
  const from = (q, i, r) => `translate(${q.x - at[i].x}px,${q.y - at[i].y}px) rotate(${r}deg) scale(${q.h / h})`;
  if (!still) { cards.forEach((c, i) => { animate(c, { transform: [from(a, i, 0), 'translateY(-10px) scale(1.03)', 'none'], offset: [0, .85, 1] }, 520 * k, { delay: i * 90 * k, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.3,1)' }); animate(who[i], { opacity: [0, 1] }, 240 * k, { delay: (i * 90 + 380) * k, fill: 'backwards' }); }); sfx('cards', { n: shown.length }); await wait((640 + shown.length * 90) * k); }
  for (let i = 0; i < cards.length; i++) { if (g !== T.game) return e.remove(); cards[i].classList.add('up'); sfx('reveal'); if (!still) await wait((i === cards.length - 1 ? 520 : 340) * k); }
  if (still) await wait(500 * k);
  const out = low.length === 1; told(); sfx(out ? 'duel' : 'tie');
  shown.forEach(({ p }, i) => { const hit = low.includes(p); for (const x of [cards[i], who[i]]) x.classList.add(hit ? 'low' : 'fine'); if (hit && !still && g === T.game) { M.flash(at[i].x, at[i].y, h * 1.4, '#ff4d45', { a: .55 }); if (out) M.sparks(at[i].x, at[i].y, 30, '#ff4d45'); animate(cards[i], { transform: ['none', 'scale(1.10)', 'scale(1.05)'] }, 320, { fill: 'forwards' }); } });
  await wait((out ? 1500 : 1200) * k + (still ? 500 : 0));
  if (!still) { who.forEach(x => animate(x, { opacity: [1, 0] }, 160, { fill: 'forwards' })); cards.forEach((c, i) => { c.classList.remove('up', 'low', 'fine'); animate(c, { transform: ['none', from(z, i, 90)] }, 420 * k, { delay: i * 40 * k, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' }); }); await wait((420 + shown.length * 40) * k); }
  e.remove(); for (const r of real) if (r) r.style.visibility = '';
}
/* One that works by itself: its tile lights up with its name. */
async function glint(p, id, text = BY[id].name) {
  const t = tile(p, id), r = t?.getBoundingClientRect(), k = pace(), at = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : handSpot(p), c = GLOW[rarity(id)];
  sfx('added');
  const e = text && T.effect(`<b class="mx-name" style="left:${Math.max(80, Math.min(innerWidth - 80, at.x))}px;top:${p === 0 ? at.y - 44 : at.y + 34}px;--g:${c}">${text}</b>`, 1300 * k);
  if (!calm.matches) { t?.animate({ scale: [1, 1.55, 1], filter: ['brightness(1)', 'brightness(2)', 'brightness(1)'] }, 520 * k); M.flash(at.x, at.y, 120, c); if (e) animate(e.firstChild, { opacity: [0, 1, 1, 0], translate: ['0 8px', '0 0', '0 0', '0 -6px'], offset: [0, .15, .8, 1] }, 1250 * k); }
  await wait(480 * k);
}
/* One that goes off by itself: in the middle of the screen, for everyone to see, with a glint where it lies. */
async function flare(p, id) { glint(p, id, ''); await present(pic(id), p, GLOW[rarity(id)], 800); layout(); }
const handlers = {
  /* A test from the main menu: everything lies there from the start. */
  async trial() { $('draft').hidden = true; layout(); sfx('added'); await wait(300); },
  offers,
  async chosen(d) { chosen(d); },
  reveal,
  async mode({ id, by }) { layout(); say(`Game mode: ${EXTRAS[id].name}${by == null ? '' : by === 0 ? ', until your next turn' : `, until ${nameOf(by)}’s next turn`}. ${EXTRAS[id].text}`); await present(`art/mode-${id}.webp`, by, '#ff9a3a', 1700); layout(); },
  async modeOver({ id }) { say(`${EXTRAS[id].name} is over.`); layout(); await wait(500 * pace()); },
  async aug({ p, id }) { say(`${nameOf(p)} ${verb(p, 'use', 'uses')} ${BY[id].name}. ${BY[id].text}`); layout(); await present(pic(id), p, GLOW[rarity(id)], p === 0 ? 450 : 1250); layout(); },
  async spark({ p, id }) { say(`${nameOf(p)}: ${BY[id].name}.`); layout(); await flare(p, id); },
  async block({ p, id }) { say({ safe: `Nothing can touch ${whom(p)}.`, cloak: `Nobody can see ${whom(p)}.`, immovable: `${nameOf(p)} cannot be skipped.`, roulette: `The shot misses ${whom(p)}.` }[BY[id].key]); layout(); await flare(p, id); },
  async dilemma() { await endDealing(); },
  async give({ from, to, cards, why }) { if (dealing && from === 0) return given(to, cards[0]); say(`${nameOf(to)} ${verb(to, 'get', 'gets')} ${plural(cards.length, 'card')} from ${whom(from)}.`); await move(cards, { each: 60 }); },
  async exchange({ p, target, cards }) { say(`${nameOf(p)} ${verb(p, 'swap', 'swaps')} a card with ${whom(target)}.`); T.zeroing = false; if (p === 0) T.newest = new Set([cards[1].id]); if (target === 0) T.newest = new Set([cards[0].id]); await move(cards, { each: 120 }); },
  async aside({ what, p, by, n }) {
    if (what === 'loan' && T.game.rules.royale) { say(`${nameOf(p)} ${verb(p, 'hold', 'holds')} no cards until ${verb(p, 'your', 'their')} next turn, and ${verb(p, 'are', 'is')} out if it stays that way.`); sfx('cards', { n: 3 }); layout(); return wait(900 * pace()); }
    say({ reserve: `${nameOf(p)} ${verb(p, 'put', 'puts')} down ${plural(n || 0, 'card')}.`, reserveBack: `${nameOf(p)} ${verb(p, 'switch', 'switches')} back to the hand ${verb(p, 'you', 'they')} put down.`, bank: 'Everyone has four cards aside.', swap: `${nameOf(p)} ${verb(p, 'take', 'takes')} the cards aside.`, loan: `${nameOf(p)} ${verb(p, 'hold', 'holds')} no cards until ${verb(p, 'your', 'their')} next turn, and ${verb(p, 'win', 'wins')} if it stays that way.`, loanIn: `${nameOf(p)} ${verb(p, 'get', 'gets')} ${by === p ? verb(p, 'your', 'their') + ' ' : 'the '}${plural(n || 0, 'card')} from the loan back.`, phantom: `${nameOf(p)} ${verb(p, 'lay', 'lays')} a card face down.`, phantomBack: `${nameOf(p)} ${verb(p, 'take', 'takes')} the card back.` }[what]);
    if (what === 'loanIn') await flare(p, BY.loan.id);
    sfx('cards', { n: 2 });
    if (p === 0) { aimed = null; T.landed(); }
    layout(); await wait(600 * pace());
  },
  async loanOver({ p }) { say(`${nameOf(p)} still ${verb(p, 'hold', 'holds')} no cards${T.game.rules.royale ? `, and ${verb(p, 'are', 'is')} out` : ': the loan pays off'}.`); layout(); await flare(p, BY.loan.id); },
  async digger({ p }) { say(`The Gold Digger is with ${whom(p)}.`); layout(); sfx('penalty', { n: 3 }); await present('art/mod-digger.webp', p, '#ffcf5a', 420); },
  async wheel({ p, round }) {
    const left = 5 - Math.min(5, round); if (!wheelOf(p)) wheelNew(p, left + 1);
    say(left ? `Lucky Wheel: ${nameOf(p)} ${verb(p, 'draw', 'draws')} four, and ${verb(p, 'have', 'has')} ${plural(left, 'more turn')} after this one.` : `Lucky Wheel: the last turn. ${nameOf(p)} ${verb(p, 'win', 'wins')} by ending it with 7 cards or fewer.`);
    layout(); if (round === 1) await flare(p, BY.wheel.id); await wheelTurn(p, left); layout();
  },
  async wheelEnd({ p, won }) {
    say(`Lucky Wheel: ${nameOf(p)} ${verb(p, 'end', 'ends')} the last turn with ${plural(T.game.players[p].hand.length, 'card')}.`);
    if (wheelOf(p)) await wheelTurn(p, 0, won);
    say(won ? `The wheel stops: ${nameOf(p)} ${verb(p, 'win', 'wins')}!` : `The wheel stops: ${nameOf(p)} ${verb(p, 'hold', 'holds')} ${plural(T.game.players[p].hand.length, 'card')}, and only 7 are allowed.`); layout(); await big(won ? 'Jackpot' : `Lucky Wheel: ${T.game.players[p].hand.length} cards, only 7 allowed`, won ? 900 : 2000, won ? 'gold' : 'red'); },
  /* The number of turns comes from the draw pile, for everyone to see. */
  async roulette({ p, left, cards, id, guarded }) {
    magOut(id, p); say('Roulette: the next card decides how many turns are left.');
    for (const c of cards) {
      if (c.n) setTimeout(() => say(`Roulette: ${plural(left, 'turn')} left, and whoever starts the last one is eliminated.`), 1150 * pace());
      await fromDraw(c, c.n ? `${plural(left, 'turn')} left` : 'A 0: no turns left', '#ff4d45', 1100);
    }
    layout(); if (left) return magLoad(id, left); magAway(id); if (!cards.length) return;
    say(`Roulette: a 0. The shot hits ${p === 0 ? 'you' : nameOf(p)}${guarded ? ', but nothing can touch ' + (p === 0 ? 'you' : 'them') : ''}.`); await T.aimAt(p, guarded);      // straight at whoever used it
  },
  async tick({ id, left, p, guarded, gone }) { layout(); await magPop(id, left); if (left) { say(`Roulette: ${shots(T.game.bombs)}.`); return wait(left < 3 ? 260 : 60); } magAway(id); if (gone) return; say(`Roulette: the last turn is ${p === 0 ? 'yours' : nameOf(p) + '’s'}.`); await T.aimAt(p, guarded); },
  async turned({ p, card, half }) {
    say('Lottery: a card is turned.');
    setTimeout(() => say(card.n ? `Lottery: ${T.cardName(card)}, so ${whom(p)} ${verb(p, 'draw', 'draws')} ${half ? `${half} now, ${verb(p, 'play', 'plays')} again, and then ${verb(p, 'draw', 'draws')} ${card.n - half}` : card.n}.` : `Lottery: a 0! ${nameOf(p)} ${verb(p, 'have', 'has')} no cards left.`), 1150 * pace());
    await fromDraw(card, card.n ? `${verb(p, 'You draw', nameOf(p) + ' draws')} ${half ? `${half}, then ${card.n - half}` : card.n}` : 'Nothing to draw!', '#ffcf6b', half ? 1300 : 1000);
  },
  /* High Stakes: a card for everybody, turned one after the other, and the lowest is marked. */
  async stakes({ shown, low, round }) {
    const one = low.length === 1, n = shown[0] && Math.min(...shown.map(s => s.card.n)), names = low.map(i => (i === 0 ? 'you' : nameOf(i))), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0], cap = list[0].toUpperCase() + list.slice(1);
    say(round > 1 ? 'High Stakes: those who tied draw again.' : 'High Stakes: everybody shows a card.');
    const text = one ? `High Stakes: ${cap} ${verb(low[0], 'show', 'shows')} the lowest number: ${n}.` : `High Stakes: ${cap} tie on ${n} and draw again.`;
    await stakeCards(shown, low, () => say(text)); layout();
  },
  async revive({ p, by, stop }) {
    say(`${nameOf(p)} ${verb(p, 'are', 'is')} back in the game!${stop ? ' The final duel stops, and the game goes on as normal.' : ''}`); T.revived(p);
    if (!calm.matches) return void await Promise.all([stop && T.mend(), T.raise(p, by, stop)]);
    sfx('violet', { at: [0], blast: 300 }); layout(); await Promise.all([stop && T.mend(), big(p === 0 ? 'You are back' : `${nameOf(p)} is back`, 1000)]); if (stop) await big('Game on', 900);
  },
  async emp({ p }) { sfx('surge', { ms: 500, vol: .7 }); say(`All augments are disabled until ${whose(p)} next turn.`); layout(); const m = T.metrics(); sfx('thunder'); if (!calm.matches) { M.blow?.(m.W / 2, m.cy, 260, '#6fcbff', { n: 80 }); M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 900, c: '#58b8ff', a: .8, in: 0, out: .9 }); } await wait(650 * pace()); },
  async empOver() { say('The augments work again.'); layout(); sfx('unlock'); await wait(350 * pace()); },
  async power({ p }) { say(`Card effects are off until ${whose(p)} next turn.`); layout(); const m = T.metrics(); if (!calm.matches) M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 900, c: '#8d97a5', a: .7, in: 0, out: .9 }); await wait(600 * pace()); },
  async powerOver() { say('Card effects are back on.'); layout(); sfx('unlock'); await wait(350 * pace()); },
  async chainOff({ p }) { say(`${nameOf(p)} ${verb(p, 'ignore', 'ignores')} it.`); layout(); await wait(400 * pace()); },
  async newPile() { say('The pile in play goes to the discard pile, and a new card is turned up.'); sfx('shuffle'); layout(); await wait(750 * pace()); },
  async refreshed({ p }) { say(`${nameOf(p)} ${verb(p, 'get', 'gets')} back every use of ${verb(p, 'your', 'their')} other augments.`); layout(); for (const t of $('trays').querySelectorAll(`[data-p="${p}"] .mx:not(.spent)`)) if (!calm.matches) t.animate({ rotate: ['0deg', '360deg'], filter: ['brightness(2)', 'brightness(1)'] }, 600); await wait(650 * pace()); },
  async rearranged({ p }) { say(`${nameOf(p)} ${verb(p, 'have', 'has')} looked at the draw pile.`); layout(); await wait(300 * pace()); },
  /* The hand is lost exactly as it would be otherwise; then the kit is shown (aug), and four new cards come. */
  async aidKit(d) { say(`${nameOf(d.p)} ${verb(d.p, 'lose', 'loses')} every card, but ${verb(d.p, 'have', 'has')} First Aid Kit.`); await T.wreck(d); layout(); await wait(200 * pace()); },
  async safe({ p }) { say(`Nothing can touch ${whom(p)} until ${whose(p)} next turn.`); layout(); await wait(300 * pace()); },
  async extraTurn({ p }) { say(`${nameOf(p)} ${verb(p, 'take', 'takes')} another turn.`); layout(); await glint(p, BY.timeloop.id, 'Second turn'); },
  async firstStrike({ p }) { say(`First Strike: ${nameOf(p)} ${verb(p, 'start', 'starts')}.`); T.lift(); await glint(p, BY.first.id); sfx('go'); },
};
const WHY = { leech: 'from the Leecher', digger: 'from the Gold Digger', wheel: 'from the Lucky Wheel', quick: 'from Quick Draw', simon: 'because Simon says', dilemma: 'and must give two away', shell: 'to choose from', mulligan: 'instead', leverage: 'to hold eight', capital: 'from Capitalist', aid: 'from the First Aid Kit' };
const REASON = { give: 'Who gets this card?', sabotage: 'Who discards their hand and draws 8 new cards?', robin: 'Robin Hood: who gets that card?', accountability: 'Who takes your place? Pick your opponent to start over' };

/* What a stack of cards will do, where your augments change it; or nothing. */
function effect(n, k, quad) {
  if (!on()) return '';
  const g = T.game, p = g.players[0], h = key => g.has(p, key);
  if (g.nofx) return 'Card effects are off: only gets rid of the card';
  if (quad) return '';
  if (n === 0 && h('zeroSelf')) return `Discard ${plural(k, 'more card')} from your own hand`;
  if (n === 1 && k > 2 && h('highway') && g.discard.length) return 'Swap this pile with the discard pile, and play again';
  if (n === 6 && h('noDraw')) return 'Play again, without drawing';
  if (n === 6 && h('extmag')) return `Draw ${2 * k} cards, then play again`;
  if (n === 8 && h('simon') && !g.single) return k === 1 ? 'Skip the next player, who draws a card' : k > g.opponents(0).length ? `${T.skips(k)}. A card for each skip` : `Skip the next ${k} players, who draw a card each`;
  if (n === 9 && k === 1 && h('lottery') && h('quick')) return 'Discard your hand and turn a card. Draw half of its number, play again, draw the rest';
  if (n === 9 && h('lottery')) return `${k > 1 ? 'An enemy discards their' : 'Discard your'} hand, turn a card, and draw as many as its number`;
  if (n === 9 && k === 1 && h('quick')) return 'Discard your hand, draw 4, play again, draw 4';
  if (n === 9 && k > 1 && h('interest')) return 'An enemy keeps their hand and draws 8 more';
  if (n === 9 && h('interest')) return 'Draw 8 new cards. You choose whether to discard your hand first';
  if (n === 11 && k > 1 && h('stakes') && !(g.duel && !g.duel.final)) return 'Everybody shows a card. The lowest number is eliminated';
  if (n === 11 && k > 1 && g.standIns(p).length) return `${h('challenger') || g.rules.royale ? '' : 'If two share a suit: '}${h('challenger') || g.rules.royale ? 'Someone' : 'someone'} else takes your place in the duel`;
  if (n === 11 && k > 1 && h('challenger') && !(g.duel && !g.duel.final)) return 'Duel an enemy, and keep only three cards';
  return '';
}
return { unshow: hideCard, nest, refuses, usable, use, showDrawn, before, on, begin, reset, fresh, over, agent, handlers, lasting, cross, zoom, room, below, icons, trays, asides, effect, never, WHY, REASON, BY, get match() { return match; } };
};
