/* Trinity table. Every card is one element for the whole game: when the rules engine moves a
   card, layout() gives it a new position and CSS slides it there, so nothing pops in or out. */
{
const { Game, SUITS, SUIT_NAME } = Trinity;
const { Bot, LEVELS, company } = TrinityBots;
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('trinity.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('trinity.' + k, JSON.stringify(v)); } catch { /* private window */ } },
};

const SUIT_PATH = {
  prism: 'M12 1 22 17 12 22 2 17Z',
  lightning: 'M14 1 4 14h6l-2 9L20 9h-7l3-8Z',
  luck: 'M12 11C6 11 5 3 9 3c2 0 3 2 3 4 0-2 1-4 3-4 4 0 3 8-3 8Zm0 1c6 0 7 8 3 8-2 0-3-2-3-4 0 2-1 4-3 4-4 0-3-8 3-8Zm-1-.5c0 6-8 7-8 3 0-2 2-3 4-3-2 0-4-1-4-3 0-4 8-3 8 3Zm2 0c0-6 8-7 8-3 0 2-2 3-4 3 2 0 4 1 4 3 0 4-8 3-8-3Z',
  smoke: 'M8 22C2 16 11 13 7 5c6 5 1 10 1 17Zm5 0c-5-8 5-12 0-20 8 7 1 13 0 20Zm5-1c-4-6 3-8 0-14 6 5 2 9 0 14Z',
};
const suitIcon = s => `<svg class="suit" viewBox="0 0 24 24" aria-hidden="true"><path d="${SUIT_PATH[s]}"/></svg>`;

const KEY = '<svg class="key" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7.500 6a6 6 0 1 0 5.700 8H15v3h3v-3h1.500v2.500H23V10H13.200A6 6 0 0 0 7.500 6Zm0 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z"/></svg>';
const CAPTION = ['Discard an enemy card', 'Swap play pile', 'Swap hands', 'Pick up discard pile', 'Choose a colour', 'Discard from your hand',
  'Draw 1, play again', 'Next draws 2', 'Skip next', 'New hand of 8', 'Reverse', 'Pair of same suit: duel'];
const HELP = [
  'Discard a random card from an enemy hand. Enemies with 3 cards or fewer get theirs replaced. All four suits in one turn: eliminate a player.',
  'Swap play piles. The other pile becomes the active one.',
  'Swap hands with an enemy, once for each 2 played.',
  'Pick up the whole discard pile.',
  'Play on anything and choose the colour. Two 4s lock the colour until your next turn. Can not be your final card.',
  'Discard a card of your choice from your own hand.',
  'Draw a card, then play again. All four suits in one turn: you win.',
  'Next player draws 2, or answers with a 7 and passes on 2 more.',
  'Skip the next player. One against one, also in a duel, you play again instead. Several 8s skip one player each, and never yourself.',
  'Play on anything. Discard your hand and draw 8 new cards. Two 9s: an enemy does it instead. The next player can play any card on it.',
  'Reverse the play direction.',
  'Two 11s of the same suit: duel an enemy for three rounds. Most cards at the end is eliminated. If tied, three more rounds, and both draw up to 3 cards.',
];
/* Airstrike changes the 3. */
const striking = () => !!(game || Trinity.MODES[TrinityHome.mode]).rules.strike;
const ruled = () => (game || Trinity.MODES[TrinityHome.mode]).rules, royal = () => !!ruled().royale, standing = () => !!game?.standing, lives = () => royal() || standing(), halves = () => !!(game?.halving ? game.halving() : ruled().halves);
/* What the cards do differently in Battle Royale and Domination. */
const helpText = n => (twist(n) && !(n === 2 && halves()) ? twist(n).help : n === 3 && striking() ? 'The next player takes the whole discard pile, or answers with a 3 and sends it on.'
  : n === 2 && halves() ? 'Swap hands with an enemy, once for each 2 played. You take their whole hand, keep half of yours (rounded up), and choose the cards you give away.'
  : !royal() ? HELP[n] : { 0: HELP[0].replace('All four suits in one turn', 'Four 0s in one turn, in any colours'), 2: HELP[2] + ' If it was your last card you take their hand, and they draw a card.', 6: HELP[6].replace('All four suits in one turn', 'Four 6s in one turn, in any colours'), 11: HELP[11].replace('Two 11s of the same suit', 'Any two 11s') + ' The winner takes the cards.' }[n] || HELP[n]);
/* What the cards do in the other modes, on the card itself, in the guide and in the tip. */
const TWIST = {
  betrayer: { n: 0, cap: 'Discard an enemy card', help: 'Discard a random card from an enemy hand. Nobody gets new cards for it: take their last card and they are eliminated. All four suits in one turn: eliminate a player.', tip: k => (k === 1 ? 'Discard 1 card from an enemy. Their last one eliminates them' : `Discard ${k} cards from enemies. A last card eliminates`) },
  reload: { n: 2, cap: 'Discard hand, take theirs', help: 'Discard your hand and take the hand of an enemy, once for each 2 played. They draw 8 new cards.', tip: k => (k === 1 ? 'Discard your hand and take an enemy’s. They draw 8' : `Discard your hand and take an enemy’s, ${k} times`) },
  arms: { n: 7, cap: 'Next discards 2', help: 'Next player discards 2, or answers with a 7 and passes on 2 more. With no card left after it they are eliminated.', tip: k => `Next player discards ${2 * k}, unless they have a 7` },
  double: { n: 2, cap: 'Swap, discard half of yours', help: 'Swap hands with an enemy, once for each 2 played. Half of the hand you give away is discarded first, rounded down, and you choose which cards.', tip: k => (k === 1 ? 'Swap hands with an enemy, and discard half of the hand you give' : `Swap hands ${k} times, and discard half of the hand you give each time`) },
};
const twist = n => { const r = ruled(); return Object.keys(TWIST).map(k => (r[k] && TWIST[k].n === n ? TWIST[k] : null)).find(Boolean); };
const AFRESH = 'The duel starts over: 3 turns each, and you get the last one';
/* The final duel of the Colosseum: nothing is replaced, and no cards is the end. */
const ARENA_TIP = {
  0: k => `Discard ${k === 1 ? '1 card' : `${k} cards`} from enemies. No new cards for it: a last card eliminates`,
  2: k => (k === 1 ? 'Swap hands with an enemy. Whoever is left without cards is eliminated' : `Swap hands ${k} times. Whoever is left without cards is eliminated`),
  3: () => (game.loose ? `Take the ${plural(game.loose, 'card')} discarded since the final duel began` : 'Nothing was discarded since the final duel began'),
  9: k => (game.dry() ? k === 1 ? 'Discard your hand. There is nothing to draw, so you are out' : `${k < 4 ? 'An enemy discards their hand' : `${Math.floor(k / 2)} hands are discarded`} and cannot draw: eliminated` : null),
};
const arenaTip = (n, k) => (standing() && ARENA_TIP[n] ? ARENA_TIP[n](k) : null);
const caption = n => (standing() && n === 9 && game.dry() ? 'Discard hand, draw nothing' : standing() && n === 3 && !striking() ? 'Take new discards' : twist(n) && !(n === 2 && halves()) ? twist(n).cap : n === 3 && striking() ? 'Next takes discard pile' : n === 2 && halves() ? 'Swap, keep half of yours' : n === 11 && game?.has(game.players[0], 'stakes') ? 'Pair of 11s: lowest card is out' : n === 11 && royal() ? 'Any pair: duel' : n === 8 && game?.single ? (game.opponents(0).some(p => game.unskippable(p)) ? 'No new turn' : 'New turn for you') : CAPTION[n]);
const owing = () => (act ? act.owes : game.strike ? game.discard.length : game.penalty(game.players[owes ?? 0]));      // cards on their way to whoever has to answer
/* Where `k` 8s take the turn: round among the others, never counting on yourself. */
function skips(k) {
  const n = game.toCome(game.players[0]).length; if (!n) return 'Nobody else has a turn left to skip';
  const next = game.nextFrom(0, 1 + k % n), stop = Array.from({ length: Math.min(k, n) }, (_, i) => game.nextFrom(0, i + 1)).find(i => game.unskippable(game.players[i]));
  if (stop !== undefined) return `${nameOf(stop)} cannot be skipped and is next${k < game.players[0].hand.filter(c => c.n === 8).length ? '. Your other 8s stay in your hand' : ''}`;
  return k % n === 0 ? 'Skip everyone: your turn again' : k > n ? `Skip everyone, then go on: ${nameOf(next)} is next` : k === 1 ? 'Skip the next player' : `Skip the next ${k} players`;
}
/* What a stack of `k` cards of number `n` will do, in plain words. */
function effectText(n, k, quad) {
  const other = MX.effect(n, k, quad); if (other) return other;
  if (n === 8 && game.opponents(0).some(p => game.unskippable(p)) && (game.single || game.opponents(0).length === 1)) return `${nameOf(game.opponents(0).find(p => game.unskippable(p)).i)} cannot be skipped: your turn does not come back`;
  if (n === 8 && game.opponents(0).length && game.single) return k > 1 ? 'Your turn starts again. Play your 8s one at a time to start it again for each' : 'Your turn starts again: draw and play';
  if (n === 8 && game.opponents(0).length === 1) return 'Play again';
  if (royal() && n === 0 && quad) return 'Four 0s: eliminate a player and take their cards!';
  if (royal() && n === 6 && quad) return 'Four 6s: you win!';
  if (royal() && n === 11 && k > 1) return game.duel && !game.duel.final ? AFRESH : 'Duel an enemy. The winner takes the cards';
  if (!quad && !(n === 3 && striking()) && arenaTip(n, k)) return arenaTip(n, k);
  if (twist(n) && !quad && !(n === 2 && halves())) return twist(n).tip(k);
  if (halves() && n === 2) return (k === 1 ? 'Swap hands with an enemy' : `Swap hands ${k} times`) + ', and keep half of your own';
  if (n === 11 && k > 1 && game.duel && !game.duel.final) return `If two share a suit: ${AFRESH[0].toLowerCase()}${AFRESH.slice(1)}`;
  const t = (one, many) => (k === 1 ? one : many);
  return [
    quad ? 'All four 0s: eliminate a player!' : t('Discard 1 card from an enemy', `Discard ${k} cards from enemies`),
    k % 2 ? 'Swap to the other play pile' : 'Swap piles and back again: no change',
    t('Swap hands with an enemy', `Swap hands ${k} times`),
    !striking() ? 'Pick up the discard pile' : game.discard.length ? `Next player takes the discard pile (${game.discard.length}), unless they have a 3` : 'The discard pile is empty: nothing happens',
    t('Choose the colour', 'Choose the colour and lock it until your next turn'),
    t('Discard 1 more card from your hand', `Discard ${k} more cards from your hand`),
    quad ? 'All four 6s: you win!' : t('Draw 1, then play again', `Draw ${k}, then play again`),
    `Next player draws ${2 * k}, unless they have a 7`,
    game.opponents(0).length ? skips(k) : 'Skip the next player',
    t('Discard your hand and draw 8 new cards', 'An enemy discards their hand and draws 8'),
    k % 2 ? 'Reverse direction' : 'Reverse twice: no change',
    t('Nothing happens with a single 11', game.duel ? 'If two share a suit: duel an enemy while the final duel waits' : 'If two share a suit: duel an enemy'),
  ][n];
}

const CIRCLED = i => String(i + 1);

let act = null;             // a default animation is playing on the stage in the store (see perform)
let game = null, speed = 1, sel = [], sortBy = store.get('sort', 'number');
let shownDir = 1;            // the side of the turn token that is up
let owes = null;            // who the growing 7 penalty is waiting for
let crowned = false;         // the crown has just been shown, so the win needs no second title
const burning = new Set();   // cards on fire stay where they are until they rise again
const veiled = new Set();    // cards of a pile in play that lie face down in it, after Highway
const iced = new Set();      // players frozen while two others duel
let burnNext = [];           // cards clicked for a 5 while the one before is still burning
let moreToBurn = false;      // your next card for a 5 can be picked while this one burns
let aloft = new Set();       // your own cards that are shown large over the table for now, not in your hand (mayhem-ui.js)
let swapping = null;         // places of the opponents whose hands lie in the middle while you choose who to swap with
let handWhy = 'swap';        // what the hand you click is for: 'swap', or 'redraw' for two 9s
let zeroing = false;         // picking enemy cards for a 0: their hands are shown large
let tint = null;             // suit chosen with a 4: colours the table until the next play
let bound = false;           // two 4s: chains and padlock are on the table
let waiting = null;          // {kind, resolve, ...} while the game waits for the human
let newest = new Set();      // cards you just drew
let shown = false;           // are the human's cards face up yet?
let flying = new Map();      // card id -> true while it should be drawn on top
const els = new Map();       // card id -> element
const me = () => game.players[0];
const nameOf = i => (i === 0 ? 'You' : game.players[i]?.name ?? '');
const verb = (i, you, they) => (i === 0 ? you : they);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* Mayhem's own part of the table (mayhem-ui.js), and what it may use of this file. */
let boxesNow = [];
const MX = TrinityMayhemUI({ safeText: s => safeText(s),
  $, wait, calm, sfx: (...a) => sfx(...a), M: window.TrinityMagic || new Proxy({}, { get: () => () => {}, set: () => true }), say: (...a) => say(...a), big: (...a) => big(...a), animate: (...a) => animate(...a), move: (...a) => move(...a),
  wish: id => TrinityOnline.wish(id), paused: () => paused(), clockText: s => clockText(s), planExit: () => planExit(), layout: () => layout(), metrics: () => metrics(), skips, get handTop() { return fan.top; }, offered: () => !$('pass-up').hidden, blur: () => eye(null), landed() { if (dropped?.spot === 'aside') dropped = null; }, courting: () => !!drag?.on && !refusal('aside', heldCards()), handSpot: i => handSpot(i), need: (...a) => need(...a), choices: (...a) => choices(...a), answer: v => answer(v), effect: (...a) => effect(...a), tip: t => tip(t), takeBack: () => takeBack(),
  nameOf, verb, plural: (...a) => plural(...a), ordinal: n => ordinal(n), cardName: c => cardName(c), canHover: matchMedia('(hover: hover)'),
  get game() { return game; }, get speed() { return speed; }, get large() { return large; }, get waiting() { return waiting; }, get sel() { return sel; }, set sel(v) { sel = v; }, set zeroing(v) { zeroing = v; }, set newest(v) { newest = v; }, get boxes() { return boxesNow; }, get aloft() { return aloft; }, get heroes() { return heroes; }, el: id => els.get(id), caption: n => caption(n),
  lift() { shown = starters = true; layout(); }, mend: () => mendIsle(), wreck: d => wreck(d), raise: (...a) => raise(...a), aimAt: (...a) => aimAt(...a), revived(i) { if (i === 0) shown = true; if (game.champion === i) game.champion = null; if (isle) { isle.pads = game.alive().map(p => p.i); isle.dirty = true; } },
});

/* ---------- drawing the table ---------- */
function makeCards() {
  $('cards').textContent = '';
  els.clear();
  for (const c of Trinity.makeDeck()) {
    const b = document.createElement('button');
    b.className = 'card down';
    b.type = 'button';
    b.tabIndex = -1;
    b.dataset.id = c.id;
    b.innerHTML = `<i><img src="cards/${c.s}-${c.n}.jpg" alt="" draggable="false"><b></b></i><em></em><span>${caption(c.n)}</span>`;
    b.style.setProperty('--g', Trinity.isWild(c) ? 'var(--wild)' : `var(--${c.s})`);
    // Presses on your own cards are read from the hand as a whole (see grab); this is for the keyboard and all other cards.
    b.addEventListener('click', e => { if (!e.detail || !(mineHas(c.id) || performance.now() - handledAt < 350)) clickCard(c.id); });
    b.addEventListener('mouseenter', () => { if (!mineHas(c.id)) pointAt(c.id); });
    b.addEventListener('mouseleave', () => { if (hover === c.id && !mineHas(c.id)) pointAt(null); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { aim = null; pointAt(c.id); } });
    b.addEventListener('blur', () => { if (hover === c.id && !aim) pointAt(null); });
    els.set(c.id, b);
    $('cards').append(b);
  }
}
let hover = null, aim = null;      // the card pointed at, and where the mouse or finger is
/* Once a card is picked, the others of its number gather beside it, and the hand holds still: it
   no longer opens under the pointer, so the next card is where you aim. {n, anchor, x}, or null. */
let gather = null, pressX = null;
let nudge = 0;                     // how far the open hand is shifted to stay under the pointer
function pointAt(id) {
  if (drag?.on || hover === id) return;
  const was = hover;
  hover = id;
  nudge = 0;
  if (wave.on && wave.whole && fan.looks.has(id) && fan.looks.has(was)) { wear(was); wear(id); }      // only these two change; the others glide along
  else layout();
  if (!refusing()) tip();
}
/* Your hand as laid out: the part of each card you can see, which is also what you point at.
   It is worked out from where the cards belong, not from where they are on their way to, so
   the card that opens is always the one that is picked up or clicked. */
let fan = { cards: [], top: 0 };
function pickAt(x, y) {
  if (!game || !shown || y > innerHeight - $('bar').offsetHeight) return null;
  if (wave.on) return waveAt(x, y);
  const front = fan.cards.filter(c => c.row === fan.rows - 1), frontTop = front.length ? front[0].top : 0;
  // The gathered cards catch what lands near them.
  const kin = fan.cards.filter(c => c.kin);
  if (kin.length) {
    const last = kin[kin.length - 1], reach = fan.reach;
    if (x >= kin[0].l - reach && x < last.r + reach && y >= Math.min(...kin.map(c => c.t)) - 34 && (last.row === fan.rows - 1 || y < frontTop)) return (kin.find(c => x < c.r) || last).id;
  }
  const open = fan.cards.find(c => c.open);
  if (open && x >= open.l && x < open.r && y >= open.t && (open.row === fan.rows - 1 || y < frontTop)) return open.id;
  const within = row => fan.cards.filter(c => c.row === row && y >= c.t - 8);
  const at = list => list.find((c, i) => x >= c.l - (i ? 0 : 12) && x < c.r + (i === list.length - 1 ? 12 : 0));
  return (at(within(fan.rows - 1)) || (fan.rows > 1 && at(within(0))) || {}).id || null;
}
/* ---------- moving along the hand ----------
   While the pointer is over your hand the cards are not sent from place to place one by one. They follow it as
   one wave: the card under it stands up, and between two cards both stand up halfway. How firmly the wave holds on
   to one card depends on the speed. A slow pointer is a strong magnet: the card stays until you are well on your way
   to the next one. A fast one hardly pulls, so the wave runs through the hand like a riffle.
   layout() says where every card belongs with card k open (fan.geo); ride() moves them, once per frame. */
const wave = { on: false, whole: false, row: 0, k: 0, off: 0, mag: 1, cards: new Map(), raf: 0, last: 0 };
const mouse = { x: 0, y: 0, t: 0, v: 0, vx: 0 };      // where the pointer is and how fast, in pixels per millisecond
const mix = (a, b, q) => a + (b - a) * q, soft = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
function feel(e) {
  const t = e.timeStamp, dt = Math.min(120, t - mouse.t), dx = e.clientX - mouse.x, dy = e.clientY - mouse.y;
  if (dt > 0) { const w = 1 - Math.exp(-dt / 38), far = dt >= 120; mouse.v += ((far ? 0 : Math.hypot(dx, dy) / dt) - mouse.v) * w; mouse.vx += ((far ? 0 : dx / dt) - mouse.vx) * w; }
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = t;
}
/* What you see is what you point at: a card is hit where it lies on the screen now, with card k open, and not where it would lie in a closed
   hand. When the pointer goes on to the next card, the hand shifts a little (wave.off) so that the cards ahead of it stay where they were
   aimed at, and the open card always keeps the pointer over it. */
const settle = (S, k, off, x) => { const g = fan.geo, most = g.w * .5; return Math.max(x - S.l[k] - g.big + 6, Math.min(x - S.l[k] - 6, Math.max(-most, Math.min(most, off)))); };
function goTo(R, to, x) {
  const g = fan.geo, n = R.ids.length, was = g.spread(n, wave.k), up = to > wave.k, most = g.w * .5;
  while (up && to < n - 1 && x > g.spread(n, to).l[to] + g.big + most) to++;      // a fast pointer: the hand keeps up with it
  while (!up && to > 0 && x < g.spread(n, to).l[to] - most) to--;
  const S = g.spread(n, to), mark = up ? Math.min(n - 1, to + 1) : to;
  wave.off = settle(S, to, was.l[mark] + wave.off - S.l[mark], x); wave.k = to;
}
/* The card that has the pointer, or null outside the hand. */
function waveAt(x, y) {
  const g = fan.geo;
  for (let r = g.rows.length - 1; r >= 0; r--) {
    const R = g.rows[r], n = R.ids.length, mine = r === wave.row;
    if (!n) continue;
    const k = mine ? Math.min(wave.k, n - 1) : -1, S = g.spread(n, k), o = mine ? wave.off : 0, open = mine && x >= S.l[k] + o && x < S.l[k] + o + g.big;
    if (x < S.l[0] + o - 12 || x >= S.l[n - 1] + o + (k === n - 1 ? g.big : g.w) + 12 || y < R.floor - g.h * (open ? g.grow : 1) - 8) continue;
    let j = 0; while (j < n - 1 && x >= S.l[j + 1] + o) j++;
    if (!mine) { wave.row = r; wave.k = j; wave.off = settle(g.spread(n, j), j, 0, x); }
    else if (!open && x >= S.l[k] + o + g.big) goTo(R, Math.max(j, Math.min(n - 1, k + 1)), x);
    else if (!open && x < S.l[k] + o) goTo(R, Math.min(j, Math.max(0, k - 1)), x);
    else wave.k = k;
    return R.ids[wave.k];
  }
  return null;
}
function wear(id) {
  const l = fan.looks.get(id), e = els.get(id), open = id === hover;
  if (!l) return;
  e.className = 'card ' + (open ? l.on : l.off); e.style.zIndex = open ? 300 : l.z; e.querySelector('span').style.width = open ? '90%' : l.span;
}
const put = (e, c, g) => { e.style.transform = `translate(${(c.x - g.w / 2).toFixed(2)}px, ${(c.y - g.h / 2).toFixed(2)}px) rotate(${c.r.toFixed(2)}deg) scale(${c.s.toFixed(4)})`; };
function wake() { if (wave.on && !wave.raf) { wave.last = performance.now(); wave.raf = requestAnimationFrame(ride); } }
function ride(now) {
  wave.raf = 0;
  if (!wave.on || !game || !aim) return;
  const dt = Math.max(1, Math.min(40, now - wave.last)); wave.last = now;
  if (performance.now() - mouse.t > 45) { const f = Math.exp(-dt / 55); mouse.v *= f; mouse.vx *= f; }
  const fast = soft((mouse.v - .22) / 1.1), hold = 1 - fast;
  wave.mag += (hold - wave.mag) * (1 - Math.exp(-dt / (hold > wave.mag ? 140 : 45)));
  const id = pickAt(aim.x, aim.y);
  if (id && id !== hover) { pointAt(id); eye(id); }
  if (!wave.on) return;
  const g = fan.geo, len = g.rows[wave.row].ids.length, L = g.spread(len, wave.k).l[wave.k] + wave.off, z = Math.max(12, Math.min(g.big / 2, g.pace)), nigh = q => Math.max(0, Math.min(1, 1 - q / z));
  // Close to the edge of the open card the next one begins to stand up, the more the faster you go.
  const f = Math.max(0, Math.min(len - 1, wave.k + .5 * (nigh(L + g.big - aim.x) - nigh(aim.x - L)) * (1 - .92 * wave.mag))), spring = 1 / mix(45, 24, fast), fade = Math.exp(-spring * dt);
  let moving = Math.abs(hold - wave.mag) > .004 || mouse.v > .01;
  const step = (c, key, to) => {      // a spring without overshoot
    const d = c[key] - to, v = c['v' + key], q = (v + spring * d) * dt;
    c['v' + key] = (v - spring * q) * fade; c[key] = to + (d + q) * fade;
  };
  g.rows.forEach((R, r) => {
    const n = R.ids.length, mine = r === wave.row, lo = mine ? Math.max(0, Math.min(n - 1, Math.floor(f))) : -1, hi = Math.min(n - 1, lo + 1), q = mine ? f - lo : 0, A = g.spread(n, lo), B = mine ? g.spread(n, hi) : A;
    R.ids.forEach((cid, j) => {
      const c = wave.cards.get(cid); if (!c) return;
      const open = !mine ? 0 : j === lo ? (hi === lo ? 1 : 1 - q) : j === hi ? q : 0, size = 1 + (g.grow - 1) * open, crest = mine ? Math.exp(-(((j - f) / 1.2) ** 2)) : 0;
      const x = (mine ? wave.off : 0) + mix(A.l[j], B.l[j], q) + (g.w + (g.big - g.w) * open) / 2, y = g.floors.get(cid) - g.h * size / 2 - crest * g.h * .045, r = Math.max(-5, Math.min(5, mouse.vx * 3.4)) * crest * fast;
      step(c, 'x', x); step(c, 'y', y); step(c, 's', size); step(c, 'r', r);
      if (Math.abs(c.x - x) + Math.abs(c.y - y) > .15 || Math.abs(c.s - size) > .0008 || Math.abs(c.r - r) > .03) moving = true;
      put(els.get(cid), c, g);
    });
  });
  if (moving) wave.raf = requestAnimationFrame(ride);
}
/* The cards lying in the hand now belong to the wave, starting from where they are on the screen. */
function board(ids, m) {
  const fresh = ids.filter(id => !wave.cards.has(id)).map(id => [id, new DOMMatrix(getComputedStyle(els.get(id)).transform)]);
  for (const id of wave.cards.keys()) if (!ids.includes(id)) wave.cards.delete(id);
  for (const [id, t] of fresh) { const c = { x: t.e + m.w / 2, y: t.f + m.h / 2, s: Math.hypot(t.a, t.b), r: Math.atan2(t.b, t.a) * 180 / Math.PI, vx: 0, vy: 0, vs: 0, vr: 0 }; wave.cards.set(id, c); put(els.get(id), c, m); }
}

/* ---------- a closer look ----------
   Hold the mouse still over a card in your hand or on a pile, and a copy of it grows out of it to the middle of the
   table. Not while you move fast, hold a card, or have something to choose in the middle, and it makes way as
   soon as something happens. On a touch screen: keep your finger on a card of your hand. */
const look = { id: null, on: false, timer: 0, mute: null };
function eye(id, quick) {
  if (id !== look.mute) look.mute = null;
  const swift = mouse.v > .4;
  if (id === look.id && !(swift && id)) return;
  clearTimeout(look.timer);
  look.id = id;
  if (!id || mouse.v > 1) shut();
  if (id && !look.mute) look.timer = setTimeout(show, look.on || quick ? 130 : 380);
}
const showable = () => large && game && !game.dead && !game.over && shown && !starting && game.active !== null && !drag?.on && !pull && !stray && !holding && !swapping && !zeroing && $('draft').hidden && $('home').hidden && !($('ask').hidden === false && !$('ask').classList.contains('lean')) && !document.querySelector('dialog[open]') && !document.body.classList.contains('theatre');
function show() {
  const c = look.id && Trinity.isWild && allCards().find(x => x.id === look.id), e = c && els.get(c.id);
  if (!c || !showable() || e.classList.contains('down')) return;
  const box = $('closeup'), m = metrics(), low = fan.top - (canHover.matches ? m.h * .3 : 0) - 12, h = Math.min(low - 58, 540, m.W * .86 / .64), y = Math.max(58 + h / 2, Math.min(m.cy, low - h / 2)), r = e.getBoundingClientRect(), was = look.on;
  if (h < 150) return;
  box.firstChild.src = `cards/${c.s}-${c.n}.jpg`; box.style.cssText = `left:${m.W / 2}px;top:${y}px;height:${h}px;--g:${Trinity.isWild(c) ? 'var(--wild)' : `var(--${c.s})`}`;
  look.on = true; box.hidden = false; box.getAnimations().forEach(a => a.cancel());
  if (calm.matches) return;
  if (was) box.animate({ transform: ['scale(.97)', 'none'], opacity: [.6, 1] }, { duration: 140, easing: 'ease-out' });
  else box.animate({ transform: [`translate(${r.left + r.width / 2 - m.W / 2}px,${r.top + r.height / 2 - y}px) scale(${Math.max(r.width, r.height) / h})`, 'none'], opacity: [.3, 1, 1] }, { duration: 260, easing: 'cubic-bezier(.2,.8,.25,1)' });
}
const allCards = () => [...me().hand, ...game.piles.flatMap(p => p.cards), ...(me().phantom ? [me().phantom] : [])];
function shut() {
  clearTimeout(look.timer);
  if (!look.on) return;
  look.on = false; const box = $('closeup');
  if (calm.matches) { box.hidden = true; return; }
  box.animate({ opacity: [1, 0], transform: ['none', 'scale(.96)'] }, { duration: 130, fill: 'forwards' }).onfinish = () => { if (!look.on) box.hidden = true; };
}
/* Something happens on the table, or a card is pressed: out of the way, until the mouse goes to another card. */
function clearView() { if (look.id) look.mute = look.id; shut(); }
/* The face-up card on a pile under the mouse. */
function onPile(e) { const id = e.target.closest?.('.card:not(.down, .mine)')?.dataset.id; return id && game && (game.piles.some(p => p.cards.some(c => c.id === id)) || me().phantom?.id === id) ? id : null; }

const canHover = matchMedia('(hover: hover)');
const mineHas = id => game && me().hand.some(c => c.id === id);

function sortedHand() {
  const wild = c => (Trinity.isWild(c) ? 4 : SUITS.indexOf(c.s));
  return [...me().hand].sort((a, b) => sortBy === 'number'
    ? a.n - b.n || SUITS.indexOf(a.s) - SUITS.indexOf(b.s)
    : wild(a) - wild(b) || a.n - b.n || SUITS.indexOf(a.s) - SUITS.indexOf(b.s));
}

/* Width and height a pile takes up; the discard pile lies on its side. */
const pileSize = (m, k) => k === 'draw' ? [m.sw, m.sh] : k === 'discard' ? [m.ph, m.pw] : [m.pw, m.ph];
/* Where the padlock hangs while a colour is locked: just above the turn token, clear of the draw pile. */
function lockSpot(m) {
  const size = m.phone ? 38 : Math.min(58, m.pw * .62);
  return { x: m.W / 2, y: m.cy - m.ts / 2 - size / 2 + 2, size };
}
/* Sizes that follow the window. */
function metrics() {
  if (act) return act.m;
  const W = innerWidth, H = innerHeight, phone = W < 760;
  const bar = $('bar').offsetHeight || 60;
  const h = Math.max(96, Math.min(phone ? 132 : 210, (H - bar) * (phone ? 0.2 : 0.265)));
  const w = h * 0.64;
  // The two piles in play lie left and right of the turn token on one line. The discard pile is above it, turned
  // sideways like the pile that is out of play, and the draw pile below it.
  const low = !phone && H < 680, gap = phone ? 13 : low ? 13 : 18, up = !game || seatSpots({ W, H, phone }).some(s => s.x > W * .2 && s.x < W * .8);
  const fold = phone ? (game && game.players.length > 4 ? 46 : 54) : Math.max(62, Math.min(100, H * .115));      // height of an opponent's cards
  const T = up ? (phone ? 54 + 84 : W < 1180 ? 54 + 44 : 8 + 44) + fold + 22 + (phone ? 12 : 22) + MX.room({ phone }) : 66, B = H - bar - 8 - h * (phone ? 1.42 : 1) - (phone ? 54 : 46) - MX.below({ phone });
  const full = Math.min(h * (phone ? 1.05 : .92), W / (phone ? 4.6 : 6.4) / .64), ts = Math.max(46, Math.min(full * .64 * (phone ? 1.02 : 1.16), (B - T) * .23));
  const room = B - T - ts - 2 * gap;
  let sh = room / 1.755; if (sh * 1.18 > full) sh = Math.min(full, room - .64 * full);
  sh = Math.max(phone ? 66 : 62, sh);
  const ph = Math.min(full, sh * 1.18), pw = ph * .64, all = pw + ts + 2 * gap + sh;       // cards on the piles
  const high = Math.max(T, (T + B - all) / 2), cy = high + pw + gap + ts / 2;
  return { W, H, phone, bar, h, w, ph, pw, roof: up ? T - (phone ? 28 : 38) : 8, sh, sw: sh * .64, fold, cy, over: ts / 2 + gap + pw / 2, under: ts / 2 + gap + sh / 2, col: ts / 2 + ph / 2 + (phone ? 8 : 26), ts, high, low: high + all };
}

/* While you pick a card for a 0, the hands you can pick from come to the middle, each in its own part of
   the table: the cards lie over each other, as large as fits, and the number of them stands beside the name. The plan is
   made once and holds until you are done, so that nothing changes size between two picks. */
let plan = null;
function pickPlan(m, foes, seats) {
  const key = [m.W, m.H, !!swapping, foes.map(p => p.i)].join('|');
  if (plan?.key === key) return plan;
  const wide = m.W >= 1180, sides = wide && seats.some(s => s.side), tops = seats.some(s => !s.side), top = fan.top || m.H - m.bar - m.h - 8;
  const x0 = sides ? 198 : 8, y0 = (tops ? m.phone ? 134 : wide ? 104 : 150 : 62), wd = m.W - 2 * x0, ht = top - (m.phone ? 84 : 96) - y0, TAG = 27;
  const order = [...foes].sort((a, b) => seats[a.i - 1].x - seats[b.i - 1].x), most = Math.max(1, ...foes.map(p => p.hand.length), swapping ? me().hand.length - 1 : 0), n = Math.max(1, order.length), least = w => Math.max(14, w * .2);      // least: what must show of a card to hit it
  let best = null;
  for (let C = n; C >= 1; C--) {
    const R = Math.ceil(n / C), cw = wd / C, ch = ht / R - TAG;
    if (swapping && cw < 112 && C > 1) continue;      // room for the name and the number of cards
    for (let h = Math.min(m.phone ? 128 : 190, m.H * .24); h >= 40; h -= 2) {
      const w = h * .64, cols = 1 + Math.floor((cw - 14 - w) / least(w)), rows = Math.ceil(most / Math.max(1, cols));
      if (h > 42 && (cw - 14 < w || h * (1 + (rows - 1) * .5) + 7 > ch)) continue;
      const worth = h * (1 - .1 * Math.min(4, rows - 1));      // rather a little smaller than in many rows
      if (!best || worth > best.worth + 1) best = { worth, C, R, cw, ch, h, w, cols: Math.max(2, cols) };
    }
  }
  return plan = { key, most, ...best, x0, y0, TAG, end: y0 + ht, cell: new Map(order.map((p, i) => { const r = Math.floor(i / best.C), inRow = Math.min(best.C, n - r * best.C); return [p.i, { x: x0 + wd * ((i % best.C) + .5) / inRow, y: y0 + (ht / best.R) * r + TAG }]; })) };
}
/* Where each opponent sits. Seat 1 is clockwise from you, which is on your left. */
function seatSpots(m) {
  const n = game.players.length - 1;
  if (m.W < 1180) return Array.from({ length: n }, (_, k) => ({ x: m.W * (k + 0.5) / n, y: 54 }));
  const L = { x: 114, y: m.H * 0.36, side: true }, R = { x: m.W - 114, y: m.H * 0.36, side: true };
  const at = f => ({ x: m.W * f, y: 8 });
  return { 1: [at(.5)], 2: [L, R], 3: [L, at(.5), R], 4: [L, at(.36), at(.64), R], 5: [L, at(.28), at(.485), at(.69), R] }[n];
}

function layout() {
  if (!game || act) return;
  // The ice belongs to those who sit a duel out. In Arena one duel follows straight on another, so whoever is in the new one thaws.
  if (!game.duel || game.duel.final || game.over) iced.clear(); else { iced.delete(game.duel.a); iced.delete(game.duel.b); }
  const m = metrics(), root = document.documentElement.style;
  root.setProperty('--w', m.w + 'px');
  root.setProperty('--h', m.h + 'px');
  const cx = m.W / 2;
  const pos = {
    pile0: { x: cx - m.col, y: m.cy }, draw: { x: cx, y: m.cy + m.under },
    discard: { x: cx, y: m.cy - m.over }, pile1: { x: cx + m.col, y: m.cy },
  };
  // Every card makes its pile a little higher; `y` is the top card.
  const rise = n => Math.min(m.phone ? 9 : 12, (m.phone ? 1.1 : 1.5) * Math.sqrt(Math.max(0, n - 1)));
  const heaps = { draw: game.draw, pile0: game.piles[0]?.cards || [], pile1: game.piles[1]?.cards || [], discard: game.discard };
  for (const k in heaps) { pos[k].up = rise(heaps[k].length); pos[k].y -= pos[k].up; }
  const level = (k, i) => pos[k].up * (1 - i / Math.max(1, heaps[k].length - 1));      // how far card i lies below the top
  // Only cards whose edge shows are drawn.
  const seen = (k, i) => i >= heaps[k].length - 2 || Math.floor(level(k, i) / 1.6) !== Math.floor(level(k, i + 1) / 1.6) || flying.has(heaps[k][i].id);
  const placed = new Set();
  const place = (c, x, y, scale, rot, z, up, cls = '') => {
    placed.add(c.id);
    if (burning.has(c.id) || stray?.on && stray.id === c.id) return;
    const e = els.get(c.id), held = cls.includes('drag');
    if (!held && !cls.includes(' live')) e.style.transform = `translate(${x - m.w / 2}px, ${y - m.h / 2}px) rotate(${rot}deg) scale(${scale})`;
    e.style.zIndex = held ? 900 - drag.ids.indexOf(c.id) : flying.has(c.id) ? 500 + z : z;
    e.className = 'card' + (up ? '' : ' down') + (cls ? ' ' + cls : '');
    const own = cls.includes('mine') || cls.includes('pickable');
    e.tabIndex = own ? 0 : -1;
    if (up && [3, 8, 9].includes(c.n)) e.querySelector(':scope > span').textContent = caption(c.n);      // other words in a duel
    e.setAttribute('aria-label', up ? `${Trinity.isWild(c) ? 'Wild' : SUIT_NAME[c.s]} ${c.n}, ${caption(c.n)}` : 'Face-down card');
    if (own) e.removeAttribute('aria-hidden'); else e.setAttribute('aria-hidden', 'true');
  };
  const ps = m.ph / m.h;

  const resting = waiting?.kind === 'rest', mayDraw = early() || resting ? early() || game.mayDraw() : waiting?.kind === 'turn' && (!game.drewThisTurn || game.due), source = game.strike && !resting ? 'discard' : 'draw', both = mayDraw && (resting ? !game.strike : !game.due) && game.has(me(), 'visionary');
  for (const k of ['draw', 'discard']) heaps[k].forEach((c, i) => {
    place(c, pos[k].x, pos[k].y + level(k, i), k === 'draw' ? m.sh / m.h : ps, k === 'draw' ? 0 : 90, i + 1, false, !seen(k, i) ? 'buried' : mayDraw && (k === source || both) && i === heaps[k].length - 1 ? 'drawable' : '');
  });
  for (const id of veiled) if (!game.piles.some(p => p.cards.some(c => c.id === id))) veiled.delete(id);
  game.piles.forEach((pile, k) => {
    const off = game.active !== null && game.active !== k;
    pile.cards.forEach((c, i) => {
      const d = pile.cards.length - 1 - i;
      const jitter = i === 0 ? 0 : ((c.id.charCodeAt(1) * 7 + c.n * 13 + i * 5) % 9) - 4;
      place(c, pos['pile' + k].x + (d ? jitter * .5 : 0), pos['pile' + k].y + level('pile' + k, i), ps, (off ? 90 : 0) + (d ? jitter * .8 : 0), i + 1, starters && !veiled.has(c.id),
        (!seen('pile' + k, i) ? 'buried' : off ? 'dim' : ''));
    });
    const s = $('spot-pile' + k);
    s.classList.toggle('live', game.active === k);
    s.classList.toggle('turned', off);
    const num = s.querySelector('.count'), was = num.textContent; num.classList.toggle('zero', !pile.cards.length);
    num.innerHTML = plural(pile.cards.length, 'card').replace(/ .*/, '<i>$&</i>');
    if (was && was !== num.textContent && !calm.matches) num.animate({ scale: [1.35, 1] }, 260);
    s.style.setProperty('--c', pile.color && !veiled.has(game.top(pile)?.id) ? `var(--${pile.color})` : 'var(--tan)');
  });

  // Opponent hands
  const seats = seatSpots(m), boxes = [], foes = swapping ? game.players.filter(p => p.i && swapping.includes(p.i)) : zeroing ? game.opponents(0).filter(p => p.hand.length) : [], stage = foes.length ? pickPlan(m, foes, seats) : plan = null, tags = [];
  game.players.slice(1).forEach((p, k) => {
    const s = seats[k], n = p.hand.length, side = !!s.side, large = !!stage?.cell.has(p.i) && (n > 0 || !!swapping), flat = !m.phone && !side;      // flat: the hero beside the cards, name and count on one line
    const fold = m.fold, os = fold / m.h, cell = side ? 228 : flat && m.W >= 1180 ? (seats.length > 4 ? m.W * .205 : 400) : m.W / seats.length;
    const slim = flat && cell < 270, hero = flat ? (slim ? 66 : 92) : 0;      // room for the hero with its border
    const step = Math.min(fold * 0.42, n > 1 ? Math.max(20, cell - hero - fold * .64 - 18) / (n - 1) : 0);
    const seat = $('seat' + p.i);
    const fw = fold * .64;
    const broad = Math.max(flat ? slim ? 96 : 150 : 0, fw + step * Math.max(0, n - 1)), turn = s.x > m.W * .6 ? 1 : -1;      // the hero sits on the outer side
    const mid = s.x - turn * hero / 2;
    seat.style.left = mid + 'px';
    seat.style.top = s.y + 'px';
    seat.classList.toggle('flat', flat); seat.classList.toggle('slim', slim); seat.classList.toggle('side', side); seat.classList.toggle('many', m.phone && seats.length > 4);
    if (flat) seat.style.setProperty('--hx', turn * (broad + hero) / 2 + 'px');
    const y = s.y + (m.phone ? game.active !== null && game.turnsLeft(p.i) !== null ? 102 : 88 : flat ? 44 : 78) + fold / 2 + 6;
    if (large) {
      const q = stage.cell.get(p.i), rows = Math.max(1, Math.ceil(n / stage.cols)), per = Math.max(1, Math.ceil(n / rows)), lap = k => (k > 1 ? Math.min(stage.h * .52, (stage.ch - stage.h) / (k - 1)) : 0), dx = per > 1 ? Math.min(stage.w * .36, (stage.cw - 14 - stage.w) / (per - 1)) : 0, dy = lap(rows);
      const deep = swapping ? Math.ceil(stage.most / stage.cols) : rows, y0 = q.y + Math.max(0, (stage.ch - stage.h - lap(deep) * (deep - 1)) * .3), can = waiting?.kind === 'zero' && waiting.options.includes(p);
      if (swapping) {      // the whole hand is one button
        const w = Math.min(stage.cw - 4, Math.max(m.phone ? 104 : 168, (per - 1) * dx + stage.w + 26)), ask = waiting?.kind === 'target' && waiting.options.includes(p), over = handWhy === 'swap' && n > game.limitOf(me()), rival = game.duel && !game.duel.final && !m.phone && game.opponents(0)[0] === p;
        tags.push(`<button type="button" class="zone${waiting?.kind === 'target' && !ask ? ' no' : ''}" data-p="${p.i}" ${ask ? '' : 'disabled'} style="left:${q.x}px;top:${y0 - 31}px;width:${w}px;height:${n ? 31 + stage.h + dy * (rows - 1) + 10 : 31 + Math.min((stage.ch - 60) / 1.5, m.phone ? 62 : 104) * 1.5 + 44}px" aria-label="${handWhy === 'swap' ? 'Swap with' : 'New hand for'} ${p.name}, ${plural(n, 'card')}${rival ? ', in the duel' : ''}"><span>${p.name}${n ? ` <b class="${over ? 'over' : ''}">${n}</b>${rival ? '<small>in the duel</small>' : ''}` : ''}</span>${n ? '' : `<i class="bare" style="--f:${Math.min((stage.ch - 60) / 1.5, m.phone ? 62 : 104)}px">${heroes[p.i].html}</i><strong>Zero cards</strong>`}</button>`);
      } else tags.push(`<span style="left:${q.x}px;top:${y0 - 31}px">${p.name} <b>${n}</b></span>`);
      p.hand.forEach((c, i) => {
        const r = Math.floor(i / per), inRow = Math.min(per, n - r * per);
        place(c, q.x + (i % per - (inRow - 1) / 2) * dx, y0 + stage.h / 2 + r * dy, stage.h / m.h, 0, 200 + i, false, 'spread' + (can ? ' pickable' + (hover === c.id ? ' hot' : '') : ''));
        if (can) els.get(c.id).setAttribute('aria-label', `${p.name}, face-down card ${i + 1} of ${n}`);
      });
    } else p.hand.forEach((c, i) => {
      const t = i - (n - 1) / 2;
      place(c, mid + t * step, y + Math.min(10, t * t * 0.35), os, t * Math.min(3, 26 / Math.max(1, n)), 40 + i, false);
    });
    const wide = Math.max(m.phone ? 70 : 96, broad + hero) + 16, head = side ? s.y - 102 : s.y;
    boxes[p.i] = { x: s.x, y: (head + y + fold / 2) / 2 + 6, w: wide, h: y + fold / 2 - head + 12 };
    seat.classList.toggle('frozen', iced.has(p.i));
    seat.classList.toggle('keeper', bound && !!game.lock && game.lock.by === p.i);
    count(seat, p.status === 'active' ? n - (stream.size ? p.hand.filter(c => stream.has(c.id)).length : 0) : '');
    seat.querySelector('small').textContent = p.status === 'finished' ? `Finished ${ordinal(game.finished.indexOf(p) + 1)}`
      : p.status === 'eliminated' ? 'Eliminated' : '';      // the rank is on the border, and in the words over the hero
    seat.classList.toggle('turn', game.turn === p.i && !game.over);
    seat.classList.toggle('duel', !!game.duel && p.status === 'active' && (!!game.duel.final || game.duel.a === p.i || game.duel.b === p.i));
    seat.classList.toggle('gone', p.status !== 'active');
    turnsAt(p.i, m);
    const can = waiting && waiting.kind === 'target' && waiting.options.includes(p);
    seat.classList.toggle('pick', !!can);
    seat.disabled = !can;
  });

  // Your hand, in one or two rows. The cards lie tight, showing number, suit and colour line. The one
  // pointed at grows, and the others make way to both sides, those beside it the most.
  // Until someone has opened the game they lie side by side, so you can take in your hand.
  const hand = sortedHand().filter(c => !dropped?.ids.includes(c.id) && !aloft.has(c.id)), icons = MX.icons(m), reserve = Math.max(116, icons.w + 134), roomy1 = !m.phone && m.W - 2 * reserve >= m.w * 4.4, wide = Math.min(m.W - (m.phone ? 14 : roomy1 ? 2 * reserve : 24), 1240);      // reserve: what lies beside the hand, on both sides
  const opening = shown && game.active === null, tight = canHover.matches && !opening, grow = m.phone ? 1.3 : 1.24, bigW = m.w * grow;
  const rows = hand.length > 1 && (wide - m.w * (tight ? 2.2 : 1)) / (hand.length - 1) < m.w * (tight ? 0.2 : 0.27) ? 2 : 1;
  const per = Math.ceil(hand.length / rows);
  const step = Math.min(tight ? m.w * 0.36 : m.w + 8, per > 1 ? (wide - m.w) / (per - 1) : 0);
  const first = holding ? hand.find(c => c.n === holding.cards[0].n) : waiting?.kind === 'more' ? waiting.options[0] : waiting?.kind !== 'discard' && hand.find(c => c.id === sel[0]);
  if (!shown || !first) gather = null;
  else if (gather?.n !== first.n || !hand.some(c => c.id === gather.anchor)) gather = drag?.on ? null : { n: first.n, anchor: first.id, x: pressX };
  const kin = gather ? hand.filter(c => c.n === gather.n) : [], still = kin.length > 1;
  const at = shown && !drag?.on && !still ? hand.findIndex(c => c.id === hover) : -1;
  /* Left edges and visible widths of a row of n cards with card k open (-1: none). */
  const riding = at >= 0 && !!aim && !calm.matches;      // the pointer is over the hand: ride() moves the cards
  const laid = new Map();
  const spread = (n, k) => {
    const known = laid.get(n + '|' + k); if (known) return known;
    const s = Array.from({ length: n }, (_, j) => (k < 0 ? step : Math.max(step, m.w * ([0, 0.64, 0.52, 0.44][Math.abs(j - k)] || 0))));
    s[n - 1] = m.w;
    if (k >= 0) {
      s[k] = bigW + 6;
      const fixed = s[k] + (k < n - 1 ? m.w : 0), rest = s.reduce((a, b) => a + b, 0) - fixed;
      if (rest + fixed > wide && rest > 0) for (let j = 0; j < n - 1; j++) if (j !== k) s[j] *= Math.max(0, wide - fixed) / rest;
    }
    const width = s.reduce((a, b) => a + b, 0), l = [], x0 = (m.W - width) / 2;
    s.reduce((x, w, j) => { l[j] = x; return x + w; }, x0);
    let out = 0;
    if (k >= 0) {        // it opens where it lies, as far as there is room; out: how far the row then reaches to the left
      const d = Math.max((m.W - wide) / 2 - l[0], Math.min((m.W + wide) / 2 - l[n - 1] - s[n - 1], spread(n, -1).l[k] + m.w * .45 - l[k] - bigW / 2));
      out = spread(n, -1).l[0] - l[0] - d;
      if (riding) for (let j = 0; j < n; j++) l[j] += d;
    }
    const done = { l, s, width, out }; laid.set(n + '|' + k, done);
    return done;
  };
  const half = Math.min(wide / 2, (m.w + step * (per - 1)) / 2 + (canHover.matches && !m.phone ? Math.max(m.w * .32, ...Array.from({ length: per }, (_, k) => spread(per, k).out)) + 6 : 0)), beside = !m.phone && m.W / 2 - half > 112;      // half: with a card open
  const rowsOf = rows === 2 ? [hand.slice(0, per), hand.slice(per)] : [hand];
  let home = -1;
  if (still) {
    home = rowsOf.findIndex(l => l.some(c => c.id === gather.anchor));
    const i = rowsOf[home].slice(0, rowsOf[home].findIndex(c => c.id === gather.anchor)).filter(c => c.n !== gather.n).length;
    rowsOf.forEach((l, k) => { rowsOf[k] = l.filter(c => c.n !== gather.n); });
    rowsOf[home].splice(i, 0, ...kin);
  }
  let reach = 0;
  /* A row with the gathered cards: they lie wide, the picked one under the pointer, and the rest share what is left on both sides. */
  const gathered = list => {
    const n = list.length, k = kin.length, nl = list.indexOf(kin[0]), nr = n - nl - k, a = kin.findIndex(c => c.id === gather.anchor);
    const right = (m.W + wide) / 2, left = beside ? m.W / 2 - half : (m.W - wide) / 2, least = Math.min(step, m.w * .2), tail = nr ? (nr - 1) * least + m.w + 6 : 0;
    const ks = Math.max(m.w * .3, Math.min(m.w + 6, (right - left - nl * least - tail - m.w) / (k - 1))), gw = (k - 1) * ks + m.w + (nr ? 6 : 0);
    let x = m.W / 2 - (nl * step + gw + (nr ? (nr - 1) * step + m.w : 0)) / 2 + nl * step;
    if (gather.x !== null) x = Math.max(gather.x - a * ks - Math.min(ks, m.w) + 14, Math.min(gather.x - a * ks - 14, x));
    x = Math.max(left + nl * least, Math.min(right - gw - tail, x));
    const ls = nl ? Math.min(step, (x - left) / nl) : 0, rs = nr > 1 ? Math.min(step, (right - x - gw - m.w) / (nr - 1)) : 0;
    reach = Math.max(10, Math.min(26, (nl && nr ? Math.min(ls, rs || m.w) : ls || rs || m.w) * .5));
    const l = [], s = [];
    for (let j = 0; j < n; j++) {
      if (j < nl) { l[j] = x - (nl - j) * ls; s[j] = ls; }
      else if (j < nl + k) { l[j] = x + (j - nl) * ks; s[j] = j === nl + k - 1 ? m.w : ks; }
      else { l[j] = x + gw + (j - nl - k) * rs; s[j] = j === n - 1 ? m.w : rs; }
    }
    return { l, s, ks };
  };
  const base = m.H - m.bar - 8, lines = rowsOf.map((list, r) => {
    if (r === home) return { ...gathered(list), n: list.length, open: -1, floor: base - (rows - 1 - r) * m.h * 0.42 };
    const n = list.length, k = at - r * per, mine = at >= 0 && k >= 0 && k < n ? k : -1, line = { ...spread(n, mine) };
    if (mine >= 0 && aim && !riding) {        // keep the open card under the pointer, so that it never slips away from it
      const lo = aim.x - line.l[k] - bigW + 8, hi = aim.x - line.l[k] - 8;
      nudge = Math.max(lo, Math.min(hi, nudge));
      line.l = line.l.map(x => x + nudge);
    }
    return { ...line, n, open: mine, floor: base - (rows - 1 - r) * m.h * 0.42 };
  });
  fan = { cards: [], rows, reach, top: fan.top, looks: new Map(), geo: { w: m.w, h: m.h, grow, big: bigW, spread, pace: step, floors: new Map(), rows: rowsOf.map((l, r) => ({ ids: l.map(c => c.id), floor: base - (rows - 1 - r) * m.h * .42 })) } };
  const playable = playableNow(), answering = waiting?.kind === 'turn' && game.due, stuck = waiting?.kind === 'turn' && !game.due && !playable.size && !!me().hand.length, choosing = !!holding || waiting?.kind === 'more' || resting || waiting?.kind === 'turn' && !game.due;
  root.setProperty('--cap', Math.max(0, Math.min(m.w * .9, step - m.w * 0.05 - 5)) + 'px');
  // Let go on a pile: wait there until the game takes them. Those you may still take back lie a little apart.
  if (dropped) me().hand.filter(c => dropped.ids.includes(c.id)).forEach(c => {
    const aside = dropped.spot === 'aside', to = aside ? MX.nest(m) || pos.draw : pos[dropped.spot], k = dropped.ids.indexOf(c.id), n = dropped.ids.length;
    if (dropped.held && stage) {      // the hands lie over the pile: small beside the question instead
      const h = m.phone ? 74 : 88; place(c, m.W / 2 - (m.phone ? 0 : 236) + (k - (n - 1) / 2) * h * .3, m.H - m.bar - m.h * (1 + (rows - 1) * .42) - 8 - (m.phone ? 44 : 48), h / m.h, (k - (n - 1) / 2) * 5, 700 + k, true, 'held'); return;
    }
    place(c, to.x + (dropped.held ? (k - (n - 1) / 2) * m.pw * .3 : 0), to.y - (dropped.held ? 10 : 0), aside ? (to.h || m.h) / m.h : ps * (dropped.held ? 1.06 : 1), dropped.held ? (k - (n - 1) / 2) * 5 : 0, 700 + (dropped.held ? k : -k), true, dropped.held ? 'held' : '');
  });
  if (riding) {
    const lying = hand.filter(c => { const l = els.get(c.id).classList; return l.contains('mine') && !l.contains('drag') && !flying.has(c.id) && !burning.has(c.id); }).map(c => c.id);
    wave.whole = lying.length === hand.length;
    board(lying, m);
    const r = rowsOf.findIndex(l => l.some(c => c.id === hover)); const k = rowsOf[r].findIndex(c => c.id === hover);
    if (!wave.on || wave.row !== r || wave.k !== k) wave.off = settle(spread(rowsOf[r].length, k), k, 0, aim.x);
    wave.row = r; wave.k = k;
    if (!wave.on) { wave.on = true; wave.mag = 1 - soft((mouse.v - .22) / 1.1); }
  } else { wave.on = false; wave.cards.clear(); }
  const ripe = quads();
  rowsOf.flat().forEach((c, i) => {
    const held = drag?.on && drag.ids.includes(c.id), r = rowsOf[0].includes(c) ? 0 : 1, j = r ? i - rowsOf[0].length : i, line = lines[r], near = still && c.n === gather.n;
    const open = still ? !drag?.on && hover === c.id : line.open === j, roomy = near && line.ks >= m.w * .9;
    const on = sel.indexOf(c.id), last = j === line.n - 1, size = open && !near ? grow : 1, floor = line.floor - (on >= 0 ? 26 : near ? 12 : 0);
    fan.cards.push({ id: c.id, row: r, open: open && !still, kin: near, l: line.l[j], r: line.l[j] + line.s[j], t: floor - m.h * size, top: line.floor - m.h });
    const was = els.get(c.id).classList, settled = was.contains('mine') && !was.contains('drag') && !flying.has(c.id);
    const looks = open => ['mine', wave.cards.has(c.id) && 'live', near && 'kin', settled && 'quick', held && 'drag', open && 'open', newest.has(c.id) && 'new', (on >= 0 || held) && 'sel', playable.has(c.id) && 'can', ripe.has(c.n) && 'quadful',
      answering && (playable.has(c.id) || on >= 0 ? 'seven' : 'idle'), choosing && !playable.has(c.id) && on < 0 && !held && !open && 'cannot',
      shown && !held && !flying.has(c.id) && (step >= 74 || (last && m.w > 80) || open && !near || roomy && m.w > 80) && 'cap'].filter(Boolean).join(' ');
    if (riding) { fan.geo.floors.set(c.id, floor); fan.looks.set(c.id, { on: looks(true), off: looks(false), z: 100 + i, span: last ? '90%' : '' }); }
    place(c, line.l[j] + m.w * size / 2, floor - m.h * size / 2, size, 0, (near ? 320 : 100) + i, shown, looks(open));
    const e = els.get(c.id);
    e.querySelector('em').textContent = on >= 0 && sel.length > 1 ? CIRCLED(on) : '✓';
    e.querySelector('span').style.width = last || open || roomy ? '90%' : '';
    if (open && !near && !held && !flying.has(c.id)) e.style.zIndex = 300;
  });
  if (riding) wake();
  const handTop = m.H - m.bar - m.h - 8 - (rows - 1) * m.h * 0.42;
  document.body.classList.toggle('picking', !!stage);
  { const e = $('pick-tags'), html = tags.join(''); if (e.dataset.t !== html) { e.dataset.t = html; e.innerHTML = html; } }
  const clear = canHover.matches ? m.h * (grow - 1) : 0;      // room for the open card
  const near = beside && m.W / 2 - half >= icons.w + 126, youX = beside ? m.W / 2 - half - 58 : MX.on() && m.W >= 1180 ? 290 : 62;      // near: your augments fit between the edge and your count
  MX.trays(m, boxes, handTop, { ...icons, right: near ? m.W / 2 + half + 120 : m.W - youX - 58 - icons.w, low: near ? 0 : m.H - handTop + clear + 10, near }); MX.lasting();
  MX.asides(place, m, boxes, handTop, beside && half);
  for (const [id, e] of els) if (!placed.has(id)) e.classList.add('buried');

  // Center
  for (const [k, p] of Object.entries(pos)) {
    const e = $('spot-' + k);
    e.style.cssText += `;left:${p.x}px;top:${p.y}px;width:${pileSize(m, k)[0]}px;height:${pileSize(m, k)[1]}px;--up:${p.up.toFixed(1)}px`;
  }
  $('n-draw').textContent = game.draw.filter(c => !burning.has(c.id)).length;
  $('n-discard').textContent = game.discard.length;
  { const e = document.querySelector('#mod-names [data-mod=digger] small'), t = e && game.digger >= 0 && game.active !== null && !game.over && game.digging() ? game.digger ? `with ${nameOf(game.digger)}` : 'with you' : ''; if (e && e.textContent !== t) e.textContent = t; }
  $('token').style.cssText = `left:${cx}px;top:${m.cy}px;width:${m.ts}px;height:${m.ts}px`;
  $('center').classList.toggle('tight', !m.phone && m.ph < 150);
  drawBoard(m, pos);
  $('token').setAttribute('aria-label', 'Play direction: ' + (shownDir < 0 ? 'counter-clockwise' : 'clockwise'));
  $('drew').textContent = waiting?.kind === 'race' ? early() ? 'Click to draw 1' : me().early ? `You drew ${plural(me().early, 'card')} this turn` : '' : game.over || game.turn !== 0 ? '' : game.drewThisTurn ? `You drew ${plural(game.drawn || 1, 'card')} this turn` : mayDraw && (resting || !game.strike) ? game.pending && !resting ? `Click to draw ${owing()}` : full() ? 'One more eliminates you' : 'Click to draw 1' : '';
  const top = m.H - m.bar - m.h - 8 - (rows - 1) * m.h * 0.42;       // upper edge of your hand
  fan.top = top;
  const across = m.w + step * (per - 1);
  // You: how many cards you hold, whose turn it is and the key, beside your hand or above it where there is no room.
  const you = $('seat0'), my = me(), high = m.phone && answering ? 52 : 0;
  count(you, my.status === 'active' ? hand.length - (stream.size ? hand.filter(c => stream.has(c.id)).length : 0) : '');
  you.querySelector('small').textContent = my.status === 'finished' ? `Finished ${ordinal(game.finished.indexOf(my) + 1)}`
    : my.status === 'eliminated' ? 'Eliminated' : game.turn === 0 && !game.over && game.active !== null ? 'Your turn' : hand.length === 1 ? 'card' : 'cards';
  turnsAt(0, m);
  // On a phone a second row of cards reaches up to the message: then the count sits right on top of the cards.
  const twoRows = m.phone && rows > 1;
  you.style.left = (!m.phone ? youX : m.phone ? game.due && owes === 0 ? m.W - 5 - you.offsetWidth / 2 : 23 + you.offsetWidth / 2 : 62) + 'px';      // on a phone the penalty takes the left side
  { const e = $('tally'), x = m.W - youX - 44; e.style.left = m.phone ? 'auto' : Math.min(x, m.W - 300) + 'px'; e.style.top = (m.phone ? top - 40 - high : x > m.W - 300 && !beside ? top - 64 : base - m.h / 2 - 30) + 'px'; }
  you.style.top = (beside ? base - m.h / 2 - 36 : top - (m.phone ? 38 : 78) - high) + 'px';
  you.classList.toggle('turn', game.turn === 0 && !game.over && game.active !== null);
  you.classList.toggle('duel', !!game.duel && my.status === 'active' && (!!game.duel.final || game.duel.a === 0 || game.duel.b === 0));
  you.classList.toggle('gone', my.status !== 'active');
  you.classList.toggle('keeper', bound && !!game.lock && game.lock.by === 0);
  boxesNow = boxes;
  boxes[0] = { x: m.W / 2, y: (top + m.H - m.bar) / 2, w: Math.min(m.W - 6, across + 26), h: m.H - m.bar - top + 12 };
  spots = [{ ...boxes[0], w: Math.min(m.W - 6, beside ? 2 * half + 220 : boxes[0].w) }, ...boxes.slice(1)];
  game.players.forEach(p => coverInIce(p.i, iced.has(p.i) && boxes[p.i]));
  for (const p of game.players) $('seat' + p.i).classList.toggle('champion', game.champion === p.i);
  $('pay').hidden = !answering || fatal();
  // Always there when you may pass. It lights up when nothing in your hand can be played.
  $('pass-up').hidden = !resting && !(waiting?.kind === 'turn' && !game.due); $('pass-up').classList.toggle('offer', stuck || resting); $('pass-up').children[1].textContent = resting ? 'End turn' : 'Pass';
  document.body.classList.toggle('answering', answering);
  if (answering) $('pay').textContent = game.strike ? `Take the discard pile (${owing()}) and play` : owing() ? game.rules.arms ? `Discard ${owing()} and play` : `Draw the penalty (${owing()}) and play` : 'Nothing to draw: play on';
  $('pay').style.top = top - 52 - clear - (m.phone && MX.on() ? MX.below(m) + 34 : 0) + 'px';
  you.classList.toggle('away', m.phone && MX.on() && answering);
  // Right above the count of your cards, so that it never hides one.
  $('pass-up').style.left = (m.phone ? 6 + 54 : youX) + 'px';
  $('pass-up').style.top = parseFloat(you.style.top) - 50 + 'px';
  if (m.phone && !stuck && !resting && parseFloat(you.style.top) - 50 < m.cy + m.ph / 2 + 35) $('pass-up').hidden = true;      // on a short phone it would lie on the colour: the one in the bar is enough
  document.body.classList.toggle('stuck', (answering && twoRows) && top - 50 - high < m.low + (m.phone ? 24 : 6) + 36);      // no room for the message as well
  const pen = $('penalty'), due = game.due && owes !== null;
  pen.classList.toggle('on', due); if (due) pen.classList.toggle('strike', !!game.strike);
  if (due) {
    const s = owes === 0 ? null : handSpot(owes), size = Math.min(m.phone ? 88 : 136, (m.phone ? 50 : 78) + owing() * 5);
    const x = s ? s.x : m.W / 2 - (m.phone ? 152 : 200), y = s ? s.y + (m.phone ? 26 : 38) + size / 2 : top - 34 - clear;
    pen.style.cssText = `left:${Math.max(size / 2 + 4, x)}px;top:${y}px;--s:${size}px`;
  }
  if (bound && !game.lock) bound = false, tint = null;      // the player who locked it has left
  if (tint) $('tint').style.setProperty('--c', `var(--${tint})`); else if (floor) clearFloor(800);
  document.body.classList.toggle('tinted', !!tint);
  document.body.classList.toggle('bound', bound);
  $('bind').style.cssText = `top:${m.cy}px;--a:${Math.atan2(m.H * 0.45, m.W / 2)}rad`;
  const rest = lockSpot(m);
  $('padlock').style.cssText = `left:${rest.x}px;top:${rest.y}px;width:${rest.size}px;height:${rest.size}px`;
  const col = game.active !== null && !veiled.has(game.top()?.id) && (game.pile().color || game.lock?.color), box = $('color');
  // Beside the pile in play, on its outer side; on a phone right under it.
  const live = pos['pile' + (game.active ?? 0)];
  box.className = game.active === null ? '' : m.phone ? 'c-below' : game.active ? 'c-right' : 'c-left';
  box.style.left = (m.phone ? live.x : live.x + (game.active ? 1 : -1) * (m.ph / 2 + 34)) + 'px';
  box.style.top = m.cy + (m.phone ? m.ph / 2 + 21 : 4) + 'px';
  box.style.setProperty('--c', col ? `var(--${col})` : 'var(--ink)');
  let text = game.active === null || veiled.has(game.top()?.id) ? '' : col ? suitIcon(col) + SUIT_NAME[col] + (game.lock && game.lock.color === col ? ' locked' : '') : 'Any card';
  // How far a 6 or 0 has come towards all four suits this turn.
  const topN = game.active === null ? null : (holding ? holding.cards[0] : game.top(game.pile())).n, far = n => game.turnSuits?.[n]?.size || 0;
  // It stays while 8s keep the turn going, also with another card on top.
  const chased = topN === 6 || topN === 0 ? topN : topN === null || !(far(6) || far(0)) ? null : far(0) > far(6) ? 0 : 6, sought = chased === null ? new Set() : game.suitsWith(chased, holding && topN === chased ? holding.cards : []);
  box.classList.toggle('quad', !!sought.size);
  $('spot-draw').classList.toggle('hush', m.phone && m.sh < 95 && !!sought.size && game.active === 1);      // no room for both labels
  if (sought.size) {
    const more = Math.max(0, game.quad(game.players[game.turn]) - sought.size);
    const had = royal() ? [...sought].map(id => id.split('-')[0]).slice(0, 4) : null;      // any suit counts: the ones played, and empty places
    text = `<span class="four">${(had ? [0, 1, 2, 3].map(i => [had[i] || SUITS[i], i < had.length]) : SUITS.map(s => [s, sought.has(s)])).map(([s, on]) => `<i class="${on ? 'has' : ''}" style="--s:var(--${s})">${had && !on ? `<b>${chased}</b>` : suitIcon(s)}</i>`).join('')}</span><small aria-label="${sought.size} of 4 ${had ? 'cards' : 'colours'} played">${topN === chased ? '' : chased + 's: '}${more ? `${more} more to ${chased ? 'win' : 'eliminate'}` : 'All four!'}</small>`;
  }
  if (box.dataset.t !== text) { box.dataset.t = text; box.innerHTML = text; }
  if (m.phone && game.active !== null) {        // clear of the draw pile in the middle
    const half = box.offsetWidth / 2, edge = m.sw / 2 + 8 + half;
    box.style.left = (game.active ? Math.min(m.W - half - 3, Math.max(live.x, cx + edge)) : Math.max(half + 3, Math.min(live.x, cx - edge))) + 'px';
  }
  const close = m.phone && m.low + 58 > top - 38, slot = close && !$('pass-up').hidden ? m.W - 124 : close && !MX.on() ? m.W - you.offsetWidth - 16 : 0;      // next to your count when both share a line
  $('say').style.left = slot ? m.W - 6 - slot / 2 + 'px' : ''; $('say').style.maxWidth = slot ? slot + 'px' : ''; delete $('say').dataset.aside;
  const sayTop = Math.min(m.low + (m.phone ? 20 : 10), close ? top - (MX.on() ? MX.below(m) + 66 : 34) : 1e4); $('say').classList.toggle('close', close); $('say').style.top = sayTop + 'px'; sayAt = { m, top: sayTop, hand: top - (MX.on() && m.phone ? MX.below(m) : 0) }; placeSay();
  const wheel = $('ask').classList.contains('wheel'), ws = wheelSize(m);
  $('ask').style.cssText = wheel ? `top:${m.cy}px;width:${ws}px;height:${ws}px` : `top:${$('ask').classList.contains('lean') ? m.low + (m.phone ? 20 : 6) : m.phone ? Math.max(172, m.cy - $('ask').offsetHeight / 2) : m.low + 6}px`;
  if ($('ask').moved && !wheel && !$('ask').classList.contains('lean') && !$('ask').hidden) $('ask').style.top = askTop(parseFloat($('ask').style.top), m) + 'px';
  if (waiting?.kind === 'cards' || waiting?.slow) $('ask').style.top = Math.max(50, top - clear - (m.phone ? 46 : 8) - $('ask').offsetHeight) + 'px';      // clear of the cards you mark
  const rl = game.roundsLeft(), yours = !game.duel || !game.duel.final && game.duel.a !== 0 && game.duel.b !== 0 ? null : game.turnsLeft(0), waits = game.paused ? game.turnsLeft(0) !== null && yours === null ? game.turnsLeft(0) : game.paused.left?.get(0) ?? game.paused.rounds : 0;
  $('rounds').textContent = rl === null || game.over ? '' : `${game.duel.final ? 'Final duel' : 'Duel'}: ${yours === null ? `${plural(rl, 'round')} left` : yours === 1 && game.turn === 0 && !game.duel.fresh ? 'your last turn' : `${m.phone ? '' : 'you have '}${yours ? plural(yours, 'turn') : 'no turns'} left`}${game.paused ? m.phone ? ` (final: ${waits})` : `. In the final duel after it: ${waits}` : ''}`;
  magazine();
  buttons();
  markSpots();
}

/* The turns left of everyone in a duel, at their name: one light each, and the one being used blinks. A frozen player shows what waits for them in the final duel. */
function turnsAt(i, m) {
  const e = $('seat' + i).querySelector('.turns'), n = game.active === null ? null : game.turnsLeft(i), now = game.turn === i && !game.duel?.fresh, was = e.dataset.n;
  const brief = i > 0 && (m.phone || $('seat' + i).classList.contains('flat')), key = n === null ? '' : `${n}|${now}|${brief}`;
  if (e.dataset.k === key) return;
  e.dataset.k = key; e.dataset.n = n ?? ''; e.hidden = n === null;
  if (n === null) { e.textContent = ''; return; }
  e.classList.toggle('last', n === 1); e.classList.toggle('none', !n); e.classList.toggle('now', now && n > 0);
  e.innerHTML = `<span>${'<i></i>'.repeat(Math.min(n, 6))}</span>${n === 1 && now ? 'Last turn' : brief ? n ? plural(n, 'turn') : 'Done' : n ? `${plural(n, 'turn')} left` : 'No turns left'}`;
  if (was && was !== e.dataset.n && !calm.matches) e.animate({ scale: [1.3, 1] }, 320);
}

/* The rounds of a duel are cartridges above the discard pile. When a round is over, after the last player in it has played,
   one is fired and its empty case falls. layout() only fires them; load: new ones may be put in, once the duel has struck. */
const ammo = { g: null, key: '', fired: -1e9 };
function magazine(load) {
  const g = game, box = $('ammo'), m = metrics(), d = g.duel, n = d && !g.over ? Math.max(0, g.roundsLeft()) : 0, key = d && !g.over ? d.final ? 'final' : 'duel' : '', T = Math.max(.6, speed);
  if (ammo.g !== g) { ammo.g = g; ammo.key = ''; box.textContent = ''; }
  const list = [...box.querySelectorAll('i:not(.gone)')], h = Math.round(Math.min(m.phone ? 30 : 42, m.high - m.roof - 8));
  box.hidden = false; box.style.cssText = `left:${m.W / 2}px;top:${m.high - 7 - h / 2}px;--h:${h}px`;
  const drop = e => { e.classList.add('gone'); if (calm.matches) return e.remove(); animate(e, { opacity: [1, 0] }, 260); setTimeout(() => e.remove(), 250); };
  const fire = e => {
    ammo.fired = performance.now(); sfx('spent');
    e.classList.add('gone');
    if (calm.matches) return e.remove();
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, side = Math.random() < .5 ? -1 : 1;
    M.flash(x, r.top, h * 1.7, '#ffdf9a', { a: .9 });
    e.innerHTML = CARTRIDGE(true);
    e.firstChild.animate({ transform: ['none', `translate(${side * h * .3}px,${-h * .5}px) rotate(${side * 130}deg)`, `translate(${side * h * 1.1}px,${h * 1.9}px) rotate(${side * 420}deg)`], opacity: [1, 1, 0], offset: [0, .35, 1] }, { duration: 760 * T, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => e.remove(), 750 * T);
  };
  if (ammo.key && key !== ammo.key) { list.length === 1 && !key ? fire(list.pop()) : list.splice(0).forEach(drop); ammo.key = ''; }
  if (load && key) ammo.key = key;
  if (ammo.key) {
    while (list.length > n) fire(list.pop());
    for (let k = 0; load && list.length < n; k++) {
      const e = document.createElement('i'); e.innerHTML = CARTRIDGE(false); box.append(e); list.push(e);
      sfx('bullet', {}, k * 150 * T);
      if (!calm.matches) e.firstChild.animate({ transform: [`translateY(${-h * .9}px) scale(1.5)`, 'translateY(4px) scale(.96)', 'none'], opacity: [0, 1, 1], offset: [0, .7, 1] }, { duration: 300 * T, delay: k * 150 * T, easing: 'ease-in', fill: 'backwards' });
    }
  }
  const step = Math.min(h * .72, m.sh * 1.3 / Math.max(1, list.length));
  list.forEach((e, k) => e.style.setProperty('--x', ((k - (list.length - 1) / 2) * step).toFixed(1) + 'px'));
  const text = list.length ? `${d?.final ? 'Final duel' : 'Duel'}: ${plural(list.length, 'round')} left` : '';
  if (box.getAttribute('aria-label') !== text) box.setAttribute('aria-label', text);
}
let starters = false;       // starter cards are turned up with the hands

/* How many cards someone holds and, where there is a limit, how close they are to it. */
function count(seat, n) {
  const e = seat.querySelector('.n'), max = game.limitOf(game.players[+seat.id.slice(4)]), limit = n !== '' && max < Infinity, text = n + (limit ? '/' + max : '');
  if (e.dataset.t === text) return;
  e.dataset.t = text; e.textContent = n;
  if (limit) { const of = document.createElement('i'); of.textContent = '/' + max; e.append(of); }
  e.classList.toggle('near', limit && n >= max - 3);
}
let heroes = [];             // each player's portrait in the border of their rank
function makeSeats() {
  $('seats').innerHTML = `<div class="seat" id="seat0"><div><strong>You</strong>${KEY}<span class="worn"></span></div><small></small><span class="n"></span><em class="turns" hidden></em></div>`;
  const looks = heroes = TrinityHome.heroes(game.players.map(p => ({ name: p.name, level: p.agent.level, who: p.agent.who })));
  $('seat0').querySelector('.worn').textContent = looks[0].title || '';
  for (const p of game.players.slice(1)) {
    const b = document.createElement('button');
    b.className = 'seat'; b.id = 'seat' + p.i; b.type = 'button'; b.disabled = true;
    b.innerHTML = `<i class="hero" title="${looks[p.i].rank}${p.agent.person ? '" data-none="' : TrinityRoster.person(p.name) ? `, ${TrinityRoster.STYLE[TrinityRoster.person(p.name).style].name}` : ''}. Click for their profile">${looks[p.i].html}</i><div><strong></strong>${KEY}<span class="worn"></span></div><small></small><span class="n"></span><em class="turns" hidden></em>`;
    b.querySelector('strong').textContent = p.name; b.querySelector('.worn').textContent = looks[p.i].title || '';
    b.addEventListener('click', () => { if (waiting?.kind === 'target' && waiting.options.includes(p)) answer(p); });
    $('seats').append(b);
  }
}

/* Let given cards fly on top, one after another. */
const sfx = (name, options, delay) => window.TrinitySound?.play(name, options, delay);
const panOf = x => (x / innerWidth * 2 - 1) * .75;
const panTo = p => panOf(handSpot(p).x);
async function move(cards, { each = 80, hold = 480, flight = 0, quiet = false } = {}) {      // flight: time in the air, when not the usual
  const gapMs = Math.min(each, 700 / Math.max(1, cards.length)) * speed;
  const parts = cards.flatMap(c => [els.get(c.id), els.get(c.id).firstChild]);
  if (flight) for (const e of parts) { e.style.transitionDuration = flight * speed + 'ms'; e.style.transitionTimingFunction = 'cubic-bezier(.2,.6,.5,1)'; }
  cards.forEach((c, i) => { flying.set(c.id, 1); els.get(c.id).style.transitionDelay = i * gapMs + 'ms'; els.get(c.id).firstChild.style.transitionDelay = i * gapMs + 'ms'; });
  const lead = !quiet && cards.length && els.get(cards[0].id), from = lead && lead.getBoundingClientRect();
  layout();
  if (lead) sfx('cards', { n: cards.length, gap: gapMs, ms: 580 * Math.min(1.2, speed), pan: panOf(from.x + from.width / 2), to: panOf(new DOMMatrix(lead.style.transform).e + from.width / 2) });
  if (!quiet && cards.length) { const air = 580 * Math.min(1.2, speed); cards.forEach((c, i) => arc(els.get(c.id), air, i * gapMs)); trails(cards, cards.length * gapMs + air); }
  await wait(cards.length * gapMs + hold * speed);
  cards.forEach(c => { flying.delete(c.id); els.get(c.id).style.transitionDelay = ''; els.get(c.id).firstChild.style.transitionDelay = ''; });
  if (flight) for (const e of parts) e.style.transitionDuration = e.style.transitionTimingFunction = '';
  layout();
}

/* ---------- weight and light ---------- */
/* magic.js paints the light; `M` is that layer, or nothing at all where it cannot run. */
const M = window.TrinityMagic || new Proxy({}, { get: () => () => {}, set: () => true });
M.slow = () => Math.max(.6, speed);
M.still = () => calm.matches;
const GOLD = '#ffcf6b', TONE = { prism: '#ff9a3a', lightning: '#59c2ff', luck: '#4fe07a', smoke: '#ff5a86' };
const toneOf = c => (Trinity.isWild(c) ? GOLD : TONE[c.s]);
/* A jolt that dies away, as when something heavy lands. */
function quake(power, ms = 380) {
  if (calm.matches) return;
  const n = 12, k = innerWidth < 760 ? .6 : 1;
  floorOf().animate(Array.from({ length: n + 1 }, (_, i) => { const f = (1 - i / n) ** 2 * power * k * (i ? 1 : 0), s = i % 2 ? 1 : -1; return { translate: `${(s * f * between(.5, 1)).toFixed(1)}px ${(-s * f * between(.4, 1)).toFixed(1)}px`, rotate: (s * f * .018).toFixed(3) + 'deg' }; }), { duration: ms * M.slow() || ms });
}
/* Light that follows cards for as long as they fly. Face-down cards do not give away their suit. */
function trails(cards, ms, tone = () => '#ffe2ae') {
  if (calm.matches) return;
  const g = game, list = cards.slice(0, 48).map(c => ({ e: els.get(c.id), c: tone(c), at: null })), end = performance.now() + ms;
  requestAnimationFrame(function step(now) {
    if (g !== game) return;
    for (const l of list) {
      const r = l.e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      if (l.at && Math.hypot(x - l.at.x, y - l.at.y) < 400) M.trail(l.at.x, l.at.y, x, y, Math.min(r.width, r.height) * .6, l.c);
      l.at = { x, y };
    }
    if (now < end) requestAnimationFrame(step);
  });
}
/* Cards on their way rise towards you and come down again. */
const arc = (e, ms, delay = 0, high = 1.16) => { if (!calm.matches) e.firstChild.animate({ scale: [1, high, 1], translate: ['0 0', '0 -12px', '0 0'] }, { duration: ms, delay, easing: 'ease-in-out' }); };
const centre = id => { if (act) return act.at[id]; const s = $('spot-' + id).style; return { x: parseFloat(s.left), y: parseFloat(s.top) - (parseFloat(s.getPropertyValue('--up')) || 0) }; };

/* A card is played. Every number moves in its own way: a few are slammed down, the others glide
   over the table, turn over in the air, spin like a thrown card, or float down like a feather. */
const MOVES = ['slam', 'glide', 'spin', 'glide', 'flip', 'float', 'flip', 'slam', 'glide', 'float', 'spin', 'slam'];
async function throwDown(cards) {
  if (calm.matches) return move(cards, { each: 160, hold: 520 });
  const g = game, m = metrics(), T = M.slow() || Math.max(.6, speed), GAP = 190 * T, UP = 440 * T, DOWN = 170 * T, k = game.active ?? game.piles.findIndex(p => p.cards.includes(cards[0]));
  const parts = cards.map(c => { const e = els.get(c.id), from = getComputedStyle(e).transform; e.style.transition = 'none'; e.firstChild.style.transitionDuration = UP + 'ms'; flying.set(c.id, 1); return { c, e, from }; });
  layout();
  const to = centre('pile' + k), ps = m.ph / m.h, first = new DOMMatrix(parts[0].from), x0 = first.e + m.w / 2, y0 = first.f + m.h / 2, far = Math.hypot(x0 - to.x, y0 - to.y), near = far < m.ph;
  const up = near ? UP * .55 : UP, how = MOVES[cards[0].n], slam = how === 'slam';
  sfx('throw', { n: cards.length, gap: GAP, ms: up + DOWN, pan: panOf(x0), to: panOf(to.x) });
  if (!near) trails(cards, (cards.length - 1) * GAP + up + DOWN, toneOf);
  await Promise.all(parts.map(async ({ c, e, from }, i) => {
    const at = e.style.transform, last = i === cards.length - 1, x = to.x + (x0 - to.x) * .1, y = to.y + (y0 - to.y) * .1 - m.ph * .2, high = `translate(${x - m.w / 2}px, ${y - m.h / 2}px) rotate(${near ? 0 : (x0 < to.x ? 1 : -1) * between(3, 8)}deg) scale(${ps * (near ? 1.28 : 1.5)})`;
    const over = { duration: up + DOWN, delay: i * GAP, fill: 'backwards' }, side = x0 < to.x ? 1 : -1;
    if (slam) e.animate([{ transform: from, easing: 'cubic-bezier(.25,.75,.35,1)' }, { transform: high, offset: up * .86 / (up + DOWN) }, { transform: high, offset: up / (up + DOWN), easing: 'cubic-bezier(.7,0,1,.7)' }, { transform: at }], over);
    else {
      e.animate({ transform: [from, at] }, { ...over, easing: how === 'float' ? 'cubic-bezier(.35,.1,.25,1)' : 'cubic-bezier(.3,.6,.2,1)' });
      const turn = { glide: { rotate: [`${near ? 0 : -9 * side}deg`, '0deg'], scale: [1, 1.06, 1] }, spin: { rotate: ['0deg', `${360 * side}deg`], scale: [1, 1.14, 1] }, flip: { rotate: ['y 0deg', `y ${360 * side}deg`], scale: [1, 1.2, 1] }, float: { rotate: ['0deg', '-9deg', '7deg', '-3deg', '0deg'], scale: [1, 1.16, 1.14, 1.06, 1] } }[how];
      e.firstChild.animate(turn, { ...over, easing: how === 'float' ? 'ease-in-out' : 'cubic-bezier(.35,.3,.25,1)' });
    }
    await wait(i * GAP + up + DOWN);
    if (g !== game) return;
    if (last) M.lay(c.n, to.x, to.y, m.ph, toneOf(c), cards.length); else M.land(to.x, to.y, m.ph);
    if (!slam) return;
    e.firstChild.animate({ scale: ['1.07 .95', '.985 1.015', '1'] }, 190 * T);
    quake(last ? 1.5 + 2 * cards.length : 2, 260);
  }));
  if (g !== game) return;
  await wait(360 * T);      // a moment to see the flourish
  for (const { c, e } of parts) { flying.delete(c.id); e.style.transition = e.firstChild.style.transitionDuration = ''; }
  layout();
}

/* The announcer: a title that slams into place. tone: gold, red or blue. */
let bigNo = 0;
async function big(text, ms = 700, tone = 'gold', plain = false) {      // plain: only fades in and out
  const e = $('big'), no = ++bigNo, T = M.slow() || 1;
  e.textContent = text; e.dataset.tone = tone;
  e.classList.add('on');
  e.style.fontSize = ''; if (e.offsetWidth > innerWidth * .94) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * innerWidth * .94 / e.offsetWidth + 'px';      // long words on a narrow screen
  if (!calm.matches && !plain) {
    e.animate({ transform: ['translate(-50%,-50%) scale(2.3)', 'translate(-50%,-50%) scale(.95)', 'translate(-50%,-50%) scale(1.02)', 'translate(-50%,-50%) scale(1)'], letterSpacing: ['.24em', '.03em', '.05em', '.04em'], offset: [0, .5, .75, 1] }, { duration: 380, easing: 'cubic-bezier(.3,0,.3,1)' });
    setTimeout(() => { const c = { gold: GOLD, red: '#ff4358', blue: '#6fcbff', violet: '#b45aff' }[tone], y = innerHeight * .42, w = Math.min(innerWidth, 900); M.cast?.({ k: 'fan', x: innerWidth / 2, y, w: w * .95, life: 1100, c, c2: GOLD, a: .5, in: .05, out: .5 }); M.flash(innerWidth / 2, y, w, c, { h: w * .34, a: .4 }); }, 180);
  }
  await wait(ms);
  if (no === bigNo) e.classList.remove('on');
}

/* ---------- messages ---------- */
function say(text, log = true) {
  $('say').textContent = text; if (text) placeSay();
  if (!log || !text) return;
  $('log-list').prepend(entry(text));
}
/* A short message stands between the draw pile and your cards. One that would lie over your cards goes to the left of the draw pile
   instead, where nothing is: as near as it gets without covering anything. On a phone there is no room beside it, so there it grows upwards. */
let sayAt = null;      // where layout() wants it: {m, top: of the message, hand: of your cards}
function placeSay() {
  const e = $('say'); if (!sayAt || !e.textContent) return; const { m, top, hand } = sayAt;
  e.classList.remove('aside'); e.style.top = top + 'px'; if (e.dataset.aside) { delete e.dataset.aside; e.style.left = e.style.maxWidth = ''; }
  const h = e.offsetHeight; if (top + h <= hand + 3) return;
  if (m.phone) { e.style.top = Math.max(58, hand - h - 6) + 'px'; return; }
  const right = m.W / 2 - m.sw / 2 - 24, wide = Math.min(340, right - (m.W >= 1180 ? 236 : 10)); if (wide < 190) return;
  e.dataset.aside = 1; e.classList.add('aside'); e.style.maxWidth = wide + 'px'; const w = e.offsetWidth, H = e.offsetHeight;
  const taken = [...document.querySelectorAll('#seat0, #pass-up, #color, #spot-pile0, #spot-discard, #trays .tray, .seat.side, #penalty.on, #fates li')].filter(x => !x.hidden).map(x => x.getBoundingClientRect()).filter(r => r.width && r.height); let best = null;
  for (let y = hand - H - 10; y > 60; y -= 8) for (let x = right - w; x >= 8; x -= 12) {
    let cost = (right - w - x) + (hand - H - 10 - y) * 1.2; if (best && cost >= best.cost) break;
    for (const r of taken) { const a = Math.min(x + w + 6, r.right) - Math.max(x - 6, r.left), b = Math.min(y + H + 6, r.bottom) - Math.max(y - 6, r.top); if (a > 0 && b > 0) cost += 60 + a * b * .5; }
    if (!best || cost < best.cost) best = { x, y, cost };
  }
  e.style.left = best.x + 'px'; e.style.top = best.y + 'px';
}
/* One line of the log: who it is about in front, every card as its number and suit, and every augment with its sign. The cards come from
   what is happening (nowOn), and only those that everyone has seen, or that are yours. */
let nowOn = null;
const SEEN = { play: d => d.cards, turned: d => [d.card], roulette: d => d.cards, draw: d => d.p === 0 && d.cards, discard: d => d.p === 0 && d.cards, pickup: d => d.p === 0 && d.cards, eliminate: d => d.p === 0 && d.cards, aidKit: d => d.p === 0 && d.cards, loanOver: d => d.p === 0 && d.cards, stakes: d => d.shown.map(x => x.card), give: d => (d.from === 0 || d.to === 0) && d.cards };
const chip = c => `<i class="lc ${Trinity.isWild(c) ? 'wild' : ''}" style="--c:var(--${c.s})" role="img" aria-label="${cardName(c)}"><b>${c.n}</b>${suitIcon(c.s)}</i>`;
const NAMES = Object.fromEntries(Object.entries(SUIT_NAME).map(([s, n]) => [n, s])), AUG = new Map(TrinityMayhem.AUGS.map(a => [a.name, a.id])), safeText = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), forRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function entry(text) {
  const li = document.createElement('li'), g = game, who = new Map(g ? g.players.map((p, i) => [i ? p.name : 'You', i]) : []), once = new Set(); let first = null, shown = false;
  const say_ = nowOn?.type === 'roulette' && !/\d/.test(text) ? null : nowOn, cards = say_ && !say_.told && SEEN[say_.type]?.(say_.data) || [];
  const names = [...who.keys()].slice(1).map(forRegex), words = new RegExp(`(\\d+ × \\d+)|\\b(${Object.keys(NAMES).join('|')}) (\\d+)\\b|\\b(${Object.keys(NAMES).join('|')})\\b|(${[...AUG.keys()].sort((a, b) => b.length - a.length).map(forRegex).join('|')})|(?<![\\w])(${['You', 'you', ...names].join('|')})(?![\\w])`, 'g');
  const all = () => { shown = true; return `<span class="lcs">${cards.map(chip).join('')}</span>`; };
  let html = '', at = 0, quoted = false;      // quoted: from here it is what an augment says, and "you" is whoever has it
  for (const q of text.matchAll(words)) {
    const [t, many, s, n, suit, aug, name] = q; let put = safeText(t);
    if (many) { if (cards.length && !shown) put = all(); }
    else if (s) { if (cards.length && !shown) put = all(); else put = chip({ s: NAMES[s], n: +n }); }
    else if (suit) put = `<span class="ls" style="--c:var(--${NAMES[suit]})">${suitIcon(NAMES[suit])}${suit}</span>`;
    else if (aug) { const id = AUG.get(aug); put = once.has(aug) ? put : `<span class="la ${id.split('-')[0]}"><i class="mx ico ${id.split('-')[0]}" style="background-image:url(art/aug-${id}.webp);--s:22px"></i>${put}</span>`; once.add(aug); if (/ uses? $/.test(text.slice(0, q.index))) quoted = true; }
    else if (quoted) { /* just a word */ }
    else { const i = who.get(t === 'you' ? 'You' : t); if (first === null) { first = i; put = `<b>${put}</b>`; } else if (i !== first && !once.has(i)) { once.add(i); put = `<span class="lw">${heroes[i]?.html || ''}<b>${put}</b></span>`; } }
    html += safeText(text.slice(at, q.index)) + put; at = q.index + t.length; if ((many || s) && text[at] === '.') at++;
  }
  html += safeText(text.slice(at)); if (cards.length && !shown && cards.length <= 24) html += ' ' + all(); if (cards.length && say_) say_.told = true;
  li.className = first === null ? 'sys' : first === 0 ? 'me' : ''; li.innerHTML = `<span class="lf">${first === null ? '' : heroes[first]?.html || ''}</span><p>${html}</p>`; return li;
}
/* Something you do several times in a row (swaps, cards to discard): which one this is, and what is still to come. One marker for
   each; they are used up one by one, and the last one looks different from the start. The moment you have chosen, it moves on
   to the next one, so you always know whether there is another before you decide. */
const tally = {
  now: null, off: 0,
  show(what, n, total) {
    const old = this.now; clearTimeout(this.off); if (total < 2 || n > total) return total < 2 && this.hide();
    if (old && old.what === what && old.n === n && old.total === total && !old.done) return;
    this.now = { what, n, total, done: false }; const e = $('tally'), last = n === total, left = total - n, many = what === 'swap' ? 'swap' : what === 'burn' || what === 'zero' ? 'discard' : what === 'redraw' ? 'new hand' : 'choice';
    if (!old || old.total !== total || old.what !== what) e.innerHTML = '<b></b><div>' + Array.from({ length: total }, (_, i) => `<i class="${i === total - 1 ? 'end' : ''}"></i>`).join('') + '</div><small></small>';
    e.querySelector('b').textContent = last ? `Final ${many}` : `${ordinal(n)} ${many}`; e.querySelector('small').textContent = last ? 'Nothing after this one' : `${left} more after this one`;
    e.classList.toggle('last', last); e.classList.toggle('many', total > 6); [...e.querySelectorAll('i')].forEach((x, i) => { x.classList.toggle('gone', i < n - 1); x.classList.toggle('now', i === n - 1); });
    const fresh = e.hidden; e.hidden = false; layout(); if (!calm.matches) { e.querySelector('b').animate({ scale: ['1.5', '1'], opacity: [0, 1] }, { duration: last ? 420 : 280, easing: 'cubic-bezier(.2,1.3,.4,1)' }); if (fresh) e.animate({ opacity: [0, 1] }, 200); }
    if (old && last) sfx('reveal');
  },
  /* The one that was shown has been chosen. */
  used(n = this.now?.n) {
    const t = this.now; if (!t || t.done || n < t.n) return; if (n < t.total) this.show(t.what, n + 1, t.total);
    else { t.done = true; [...$('tally').querySelectorAll('i')].forEach(x => { x.classList.add('gone'); x.classList.remove('now'); }); }
    clearTimeout(this.off); this.off = setTimeout(() => this.hide(), t.n >= t.total && t.done ? 900 : 9000);
  },
  hide() { clearTimeout(this.off); this.now = null; $('tally').hidden = true; },
};
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const cardName = c => (Trinity.isWild(c) ? '' : SUIT_NAME[c.s] + ' ') + c.n;

function tip(bad) {
  const t = $('tip');
  t.className = bad ? 'bad' : '';
  if (bad) { t.textContent = bad; sfx('no'); return; }
  const picked = sel.map(id => me().hand.find(c => c.id === id)).filter(Boolean);
  const list = !shown ? [] : picked.length ? picked : hover && shown && mineHas(hover) ? [me().hand.find(c => c.id === hover)] : [];
  if (list.length && waiting?.kind !== 'discard' && waiting?.kind !== 'cards') {
    const n = list[0].n, same = list.every(c => c.n === n);
    if (!same && me().guru) { t.textContent = game.canPlay(me(), list) ? `Online Guru: a run of ${list.length}, without effects.` : game.why; return; }
    if (!same) { t.textContent = 'Cards played together must have the same number.'; return; }
    if (me().guru && game.active !== null && game.quiet(me(), list) === 'run') { t.textContent = `Online Guru: your last ${list.length > 1 ? 'cards do' : 'card does'} nothing, so you win.`; return; }
    const pile = game.active === null ? game.piles.find(p => game.top(p).n === n) : game.pile();
    const fresh = pile && pile.fresh && pile.cards.length === 1 && game.top(pile).n === n;
    const suits = game.suitsWith(n, list);
    const k = list.length + (fresh ? 1 : 0);
    t.innerHTML = `<b>${list.length > 1 ? list.length + ' × ' : ''}${n}</b> ${effectText(n, k, (n === 0 || n === 6) && suits.size >= game.quad(me()))}${fresh ? ' (fresh card counts as one more)' : ''}`;
    return;
  }
  if (holding) {
    const n = holding.cards[0].n, it = holding.cards.length > 1 ? 'them' : 'it';
    t.textContent = `Nobody else sees your ${n}${it === 'them' ? 's' : ''} yet. ${{ color: 'Pick a colour', target: swapping ? handWhy === 'swap' ? 'Click the hand to swap with' : 'Click the hand to throw away' : 'Pick an opponent', zero: 'Click a face-down card' }[waiting.kind]}, or take ${it} back.${playableNow().size ? ` Click another ${n} to add it.` : ''}`;
    return;
  }
  if (!waiting) { t.textContent = game && game.active !== null && !game.over && me().status === 'active' && game.turn !== 0 ? `${nameOf(game.turn)} is playing.` : ''; return; }
  t.textContent = {
    race: starts() ? `${game.racers().length > 1 ? 'Go! Play any card, on either pile, before the others with First Strike do.' : 'You start. Play any card, on either pile.'}${early() ? ' You can draw a card first.' : ''}` : 'Go! Play a card with the same number as either pile.',
    turn: game.due && fatal() ? `${answers() ? `Play a ${game.strike ? 3 : 7} to send ${game.strike ? 'the discard pile' : 'the penalty'} on` : 'Use an augment'}. ${game.pending && game.rules.arms ? 'Discarding' : 'Taking'} ${plural(owing(), 'card')} would eliminate you.` : game.strike ? `Play a 3 to send it on, or take the discard pile (${owing()}) and then play.` : game.pending ? `${me().hand.some(c => game.canPlay(me(), [c])) ? `Play a 7 to pass on ${game.pending + 2}, or draw` : 'Use an augment, or draw'} ${plural(owing(), 'card')} and then play.` : playableNow().size
      ? innerWidth < 760 ? 'Your turn. Drag a card to the pile, or double-tap it. Equal numbers can go together.' : 'Your turn. Drag a card towards the pile, or double-click it. Pick several with the same number to play them together.' : game.drewThisTurn ? 'Nothing fits. Pass the turn.' : full() ? 'Nothing fits. One more card eliminates you, so pass.' : 'Nothing fits. Draw a card or pass.',
    rest: `${game.loans?.some(l => l.by === 0) ? 'Your hand is laid aside.' : 'You have played.'} ${[game.mayDraw() && !full() && 'Draw a card', game.mayUse(me()) && 'use an augment'].filter(Boolean).join(' or ').replace(/^u/, 'U')}, or end your turn.`,
    discard: `Click a card in your hand, or pull it up a little, to discard it${waiting.left > 1 ? `: ${waiting.left} to go` : ''}.`,
    cards: waiting.text, ask: waiting.text,
    zero: waiting.why ? 'Click a face-down card to take it.' : `Click a face-down card to discard it${waiting.left > 1 ? `: ${waiting.left} to go` : ''}.`,
    more: waiting.slow ? `Click another ${waiting.n} to play it too. You discard when you are done.` : `Click another ${waiting.n} to add it, or No to play what you have.`,
    target: swapping ? $('ask').querySelector('p')?.textContent + '.' : 'Pick an opponent.', color: 'Pick a colour.',
  }[waiting.kind] || '';
}

/* ---------- the human ---------- */
function playableNow() {
  if (!waiting || !game) return new Set();
  if (holding) return new Set(me().hand.filter(c => c.n === holding.cards[0].n && !holding.cards.includes(c) && game.canPlay(me(), [...holding.cards, c])).map(c => c.id));
  if (waiting.kind === 'turn') return new Set(me().hand.filter(c => game.canPlay(me(), [c]) || sameAsSelected(c)).map(c => c.id));
  if (waiting.kind === 'race') return waiting.hint ? new Set(me().hand.filter(c => game.piles.some((_, i) => game.canOpen(me(), [c], i))).map(c => c.id)) : new Set();
  if (waiting.kind === 'discard') return new Set(me().hand.map(c => c.id));
  if (waiting.kind === 'cards') return new Set(waiting.from.map(c => c.id));
  if (waiting.kind === 'more') return new Set(waiting.options.map(c => c.id));
  return new Set();
}
/* Once a card is picked, others of that number light up if they can join it. */
function sameAsSelected(c) {
  if (!sel.length || sel.includes(c.id)) return false;
  const cards = sel.map(id => me().hand.find(x => x.id === id)).filter(Boolean);
  if (me().guru && cards.some(x => x.n !== c.n)) { const all = new Set([...cards, c].map(x => x.n)); return Math.max(...all) - Math.min(...all) === all.size - 1; }
  return cards.length > 0 && cards[0].n === c.n && game.canPlay(me(), [...cards, c]);
}
/* Add a card to the selection, or start a new one if the number differs. */
function select(id) {
  const card = me().hand.find(c => c.id === id);
  if (waiting?.kind === 'discard') sel = [...sel, id].slice(-waiting.count);
  else if (waiting?.kind === 'cards') sel = [...sel, id].slice(-waiting.max);
  else if (me().guru && sel.length) sel = [...sel, id];
  else sel = sel.length && me().hand.find(c => c.id === sel[0])?.n === card.n ? [...sel, id] : [id];
}
function clickCard(id) {
  if (!game) return;
  if (!mineHas(id)) {
    if (waiting?.kind === 'zero') {
      const card = waiting.options.flatMap(p => p.hand).find(c => c.id === id);
      if (card) answer(card);
      return;
    }
    if ((game.strike && waiting?.kind !== 'rest' ? game.discard : game.draw).some(c => c.id === id)) return drawOne();
    if ((waiting?.kind === 'rest' ? !game.strike : !game.due) && game.has(me(), 'visionary') && game.discard.some(c => c.id === id)) return drawOne('discard');
    const k = game.piles.findIndex(p => p.cards.some(c => c.id === id));
    if (k >= 0 && sel.length) tryPlay(k);
    return;
  }
  if (!shown) return;
  if (holding) {
    const c = me().hand.find(x => x.id === id), n = holding.cards[0].n;
    if (holding.cards.includes(c)) return takeBack();
    if (c.n !== n || !game.canPlay(me(), [...holding.cards, c])) return tip(c.n === n ? game.why : `Only another ${n} can join. Take the ${n} back to play something else.`);
    return layOpen([...holding.cards, c]);
  }
  if (!waiting && moreToBurn) { if (!burnNext.includes(id)) burnNext.push(id); return; }
  if (waiting?.kind === 'discard') { sel = []; return answer([me().hand.find(c => c.id === id)]); }
  if (waiting?.kind === 'cards') {
    const card = waiting.from.find(c => c.id === id);
    if (!card) return tip('Choose among the cards that are lit.');
    if (waiting.one) return answer([card]);
  }
  if (waiting?.kind === 'more') {
    const card = waiting.options.find(c => c.id === id);
    if (!card) return tip(`Only another ${waiting.n} can join.`);
    if (lastStand([card])) return tip(lastTip([card], 'Click'));
    sel = [];
    return answer([card]);
  }
  sfx('pick', { off: sel.includes(id) });
  if (sel.includes(id)) sel = sel.filter(x => x !== id);
  else select(id);
  waiting?.refresh?.();
  layout();
  tip();
}
function answer(value) {
  const w = waiting;
  if (!w) return;
  waiting = null;
  leftAsk(); $('ask').hidden = true;
  w.resolve(value);
}
/* Battle Royale: your last card would put you out. The first try only warns you. */
let warned = '';
function lastStand(cards) {
  const n = cards[0].n, left = me().hand.length - cards.length, key = cards.map(c => c.id).sort().join() + game.moves;
  // Your last 2s, with only one player to swap with: there and straight back leaves you with nothing.
  const back = n === 2 && (cards.length + (waiting.kind === 'more' ? holding?.cards.length || 0 : 0)) % 2 === 0 && game.opponents(0).length === 1;
  if (!lives() || standing() && game.opponents(0).length === 1 && (n === 0 && game.opponents(0)[0].hand.length <= cards.length || n === 9 && cards.length > 1 && game.dry()) || left > (n === 5 ? cards.length + (waiting.kind === 'more' ? waiting.count : 0) : 0) || (standing() && game.dry() ? n === 6 && game.suitsWith(6, cards).size >= game.quad(me()) : [6, 9].includes(n)) || n === 2 && !back || n === 3 && game.loose && !game.rules.strike || n === 0 && game.suitsWith(0, cards).size >= game.quad(me()) || !game.canPlay(me(), cards) || warned === key) return false;
  warned = key; sfx('no'); return true;
}
const lastTip = (cards, again) => (cards[0].n === 2 ? `These swap your hands and swap them straight back, so you end up with no cards and are out. ${again} them again if you mean it.` : `That empties your hand, and ${royal() ? 'in Battle Royale' : 'now'} you are out without cards. ${again} ${cards.length > 1 ? 'them' : 'it'} again if you mean it.`);
function tryPlay(pileIndex) {
  const cards = sel.map(id => me().hand.find(c => c.id === id)).filter(Boolean);
  if (!waiting || !cards.length) return;
  if (waiting.kind === 'discard') {
    if (cards.length !== waiting.count) return;
    sel = [];
    answer(cards);
    return true;
  }
  if (waiting.kind === 'race') {
    const near = i => { const t = game.piles[i]; return cards.some(c => c.n === game.top(t).n) ? 2 : cards.some(c => c.s === t.color) ? 1 : 0; };
    const options = pileIndex === undefined ? near(1) > near(0) ? [1, 0] : [0, 1] : [pileIndex];
    const k = options.find(i => game.canOpen(me(), cards, i));
    if (k === undefined) return tip('The opening card must have the same number as the pile.');
    sel = [];
    return waiting.claim({ cards, pile: k });
  }
  if (waiting.kind === 'more') {
    if (lastStand(cards)) return tip(lastTip(cards, 'Add'));
    const no = refusal('pile' + (pileIndex ?? game.active), cards);
    if (no) return tip(no);
    sel = [];
    answer(cards);
    return true;
  }
  if (waiting.kind !== 'turn') return;
  if (lastStand(cards)) return tip(lastTip(cards, 'Play'));
  const no = pileIndex === undefined ? !game.canPlay(me(), cards) && game.why : refusal('pile' + pileIndex, cards);
  if (no) return tip(no);
  sel = [];
  if (game.choice(me(), cards)) return layOpen(cards);
  answer({ type: 'play', cards });
  return true;
}
/* ---------- dragging ----------
   Selected cards hang on to the pointer: the first follows closely, the rest trail behind it.
   Let go on a pile that takes them and they are played; anywhere else they fly back. */
let drag = null;             // {ids, on, x, y, ...} from pressing a card until it is let go
$('pick-tags').addEventListener('click', e => {
  const b = e.target.closest('.zone'), p = b && game?.players[b.dataset.p];
  if (p && waiting?.kind === 'target' && waiting.options.includes(p)) answer(p);
});
/* The question while the hands lie in the middle: how many cards you give away for one of them. */
function swapAsk({ left, total, options }, held = 0) {
  swapping = [...new Set([...options, ...game.opponents(0).filter(p => p.hand.length)])].map(p => p.i); handWhy = 'swap';
  const n = me().hand.length - held, bare = left === 1 && !halves() && !lives() && options.find(p => game.empty(p));      // taking an empty hand back is the win
  choices((bare ? `Swap with ${bare.name} again to win, or click another hand` : halves() && n > 1 ? `Click the hand you want. You keep ${Math.ceil(n / 2)} of your ${n} cards and choose the ${Math.floor(n / 2)} you give` : n ? `Click a hand to swap your ${plural(n, 'card')} for it` : 'You have no cards left. Click the hand you take'), []);
  tally.show('swap', total - left + 1, total);
  $('ask').classList.add('lean');
}
/* Two 9s: the same hands in the middle, and the one you click is thrown away for a new one. Not when somebody can be brought back, who has no hand to show. */
const handsFor = c => (c.reason === 'redraw' || c.reason === 'sabotage' && c.options.some(p => p.i)) && c.options.every(p => p.status === 'active' && p.hand.length);
function renewAsk({ left, total, options }) {
  const self = options.find(p => !p.i);      // Saboteur can hit yourself as well
  swapping = options.filter(p => p.i).map(p => p.i); handWhy = 'redraw';
  choices(self ? 'Who discards their hand and draws 8 new cards? Click a hand, or pick yourself' : 'Click the hand to throw away. That player draws 8 new cards', self ? [{ value: self, label: `Myself (${plural(self.hand.length, 'card')})` }] : []);
  tally.show('redraw', total - left + 1, total);
  $('ask').classList.add('lean');
}
/* Cards that ask for a colour or an opponent lie on the pile for you alone until you have chosen:
   {turn, cards}. Your answer is kept in `picks` until the game asks for it. */
let holding = null, picks = null, pull = null;
function layOpen(cards) {
  const turn = holding ? holding.turn : waiting, c = game.choice(me(), cards), again = !!holding;
  zeroing = false; swapping = null;
  holding = { turn, cards };
  dropped = { ids: cards.map(x => x.id), spot: 'pile' + game.active, held: true };
  const done = value => {
    picks = c && { kind: c.kind, value };
    holding = null; dropped.held = false; waiting = null; leftAsk(); $('ask').hidden = true; tally.used();
    tip();
    turn.resolve({ type: 'play', cards, settled: true });
  };
  if (!c) { done(); return true; }
  if (again) sfx('added'); else sfx('pick');
  if (c.total > 1) tally.show(c.kind === 'zero' ? 'zero' : c.reason, 1, c.total); else tally.hide();
  if (c.kind === 'color') colourWheel(wheelText(c.locks));
  else if (c.kind === 'target' && c.reason === 'swap') swapAsk(c, cards.length);
  else if (c.kind === 'target' && handsFor(c)) renewAsk(c);
  else if (c.kind === 'target') choices(targetText(c), targetList(c.options));
  else { zeroing = true; choices('Click a card to discard', []); $('ask').classList.add('lean'); }
  const back = document.createElement('button');
  back.type = 'button'; back.className = 'undo'; back.textContent = 'Take back';
  back.addEventListener('click', takeBack);
  $('ask').append(back);
  waiting = { kind: c.kind, options: c.options, left: c.left, resolve: done };
  layout();
  tip();
  return true;
}
function takeBack() {
  if (!holding) return;
  const { turn, cards } = holding, g = game;
  holding = dropped = pull = null; zeroing = false; swapping = null; sel = []; tally.hide();
  waiting = turn;
  $('ask').hidden = true;
  for (const c of cards) flying.set(c.id, 1);
  sfx('back');
  layout();
  tip();
  setTimeout(() => { if (g === game) { for (const c of cards) flying.delete(c.id); layout(); } }, 480);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && holding && !document.querySelector('dialog[open]')) takeBack(); });
let dropped = null;          // {ids, spot} cards let go on a pile, until the game has moved them
let handledAt = -1e9;        // when a press on your hand was dealt with, so the click that follows it is not a second one
let lastTap = { id: null, at: -1e9, x: 0, y: 0 };
let refusedAt = -1e9;
const refusing = () => performance.now() - refusedAt < 2500;    // keep the reason readable

/* Why these cards can not go on that pile, or '' if they can. */
function refusal(spot, cards) {
  const kind = waiting?.kind;
  if (spot === 'aside') return kind === 'turn' || kind === 'rest' ? MX.refuses(cards) : 'Only on your own turn.';
  if (spot === 'discard') {
    if (kind !== 'discard') return 'You can only discard here after playing a 5.';
    return cards.length === waiting.count ? '' : `Pick ${plural(waiting.count, 'card')} to discard.`;
  }
  const k = +spot.slice(4);
  if (kind === 'discard') return 'Drop these on the discard pile.';
  if (kind === 'cards') return 'Click the cards instead.';
  if (kind === 'race') return game.canOpen(me(), cards, k) ? '' : 'The opening card must have the same number as the pile.';
  if (kind === 'more') return k !== game.active || !cards.every(c => waiting.options.includes(c)) ? `Only another ${waiting.n} can join, on the same pile.` : '';
  if (kind === 'rest') return 'Nothing more can be played this turn. End your turn when you are ready.';
  if (kind !== 'turn') return 'It is not your turn yet.';
  if (k !== game.active) return 'That pile is turned away. Play on the glowing pile.';
  return game.canPlay(me(), cards) ? '' : game.why;
}
const heldCards = () => drag.ids.map(id => me().hand.find(c => c.id === id)).filter(Boolean);

const TWICE = 600;      // ms between the presses of a double click
const near = () => Math.max(12, Math.min(24, (fan.geo?.pace || 40) * .6));      // and px: a hand is never quite still, but the next card is another card
function grab(e, id) {
  if (drag || !game || !shown || dropped && !dropped.held || e.button || !e.isPrimary || !mineHas(id)) return;
  // The second press of two at the same place means the first card, also when it has moved on in the meantime.
  const again = e.timeStamp - lastTap.at < TWICE && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < near() && mineHas(lastTap.id) ? lastTap.id : null;
  if (again) id = again;
  drag = { id, ids: [id], on: false, pointer: e.pointerId, time: e.timeStamp, again, px: e.clientX, py: e.clientY, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, from: e.clientY, touch: e.pointerType !== 'mouse', before: sel };
  if (drag.touch) { feel(e); mouse.v = 0; aim = { x: drag.x, y: drag.y }; pointAt(id); eye(null); eye(id); } else clearView();
}
/* A press that did not become a drag: pick the card, or play it when pressed twice. */
/* In the opening race a card that is picked and fits is played by the next press on it, however long that takes. */
function ready(id, d) {
  const cards = sel.map(x => me().hand.find(c => c.id === x)).filter(Boolean);
  return waiting?.kind === 'race' && d.before.includes(id) && sel.includes(id) && game.piles.some((_, i) => game.canOpen(me(), cards, i));
}
function tap(id, d) {      // d: the press, by its own time: the table can be busy when it is dealt with
  const now = performance.now(), twice = lastTap.id === id && d.time - lastTap.at < TWICE && (waiting?.kind === 'turn' || waiting?.kind === 'race') || ready(id, d);
  lastTap = { id: twice ? null : id, at: d.time, x: d.px, y: d.py };
  if (!twice) return clickCard(id);
  if (!sel.includes(id)) select(id);
  if (!tryPlay()) { refusedAt = now; layout(); }
}
/* A 5: a short pull out of the hand is enough, and the card burns where it is held. */
function burnHeld() {
  const card = heldCards()[0];
  drag = null;
  handledAt = performance.now();
  if (!card) return layout();
  sel = [];
  if (waiting?.kind === 'discard') return answer([card]);
  burnNext.push(card.id);      // the one before is still burning
  layout();
}
const burningNow = () => waiting?.kind === 'discard' || (!waiting && moreToBurn);
function lift() {
  const m = metrics();
  if (!mineHas(drag.id)) { drag = null; return; }
  if (!sel.includes(drag.id)) select(drag.id);
  drag.ids = [drag.id, ...sel.filter(x => x !== drag.id && mineHas(x))];
  drag.on = true;
  drag.at = new Map();
  for (const id of drag.ids) {       // start from where each card is on screen right now
    const t = new DOMMatrix(getComputedStyle(els.get(id)).transform);
    drag.at.set(id, { x: t.e + m.w / 2, y: t.f + m.h / 2, rot: 0, s: Math.hypot(t.a, t.b) });
  }
  const lead = drag.at.get(drag.id);
  drag.dx = lead.x - drag.x0;
  drag.dy = lead.y - drag.y0 - (drag.touch ? m.h * 0.35 : 0);      // keep it visible above a finger
  hover = null; eye(null);
  refusedAt = -1e9;
  try { els.get(drag.id).setPointerCapture(drag.pointer); } catch { /* pointer already gone */ }
  layout();
  tip();
  drag.ox = lead.x - drag.x - drag.dx; drag.oy = lead.y - drag.y - drag.dy; drag.grip = 0;
  drag.last = performance.now();
  requestAnimationFrame(follow);
}
/* The card under the pointer lies exactly where the pointer is, in every frame: nothing may trail behind there. Only what is not the
   pointer's own movement is softened: the step out of the hand (ox, oy), the pull of a pile (grip), the size and the lean.
   Cards held together with it follow close behind the first. */
function follow(now) {
  if (!drag?.on) return;
  drag.ids = drag.ids.filter(mineHas);              // an enemy may swap or take a held card
  if (!drag.ids.length) { drag = null; layout(); return; }
  const m = metrics(), dt = Math.min(50, Math.max(0, now - drag.last));
  drag.last = now;
  const spot = spotUnder(m), aside = spot === 'aside' && MX.nest(m), small = aside ? aside.h / m.h : spot ? m.ph / m.h : 1, at = aside || spot && { x: parseFloat($('spot-' + spot).style.left), y: parseFloat($('spot-' + spot).style.top) };
  if (spot !== drag.spot) { drag.spot = spot; markSpots(); }
  const near = ms => (calm.matches ? 1 : 1 - Math.exp(-dt / ms)), px = drag.x + drag.dx, py = drag.y + drag.dy;
  drag.ox *= 1 - near(45); drag.oy *= 1 - near(45);
  drag.grip += ((calm.matches || !at ? 0 : drag.pull) - drag.grip) * near(60);
  if (at) { const q = drag.to ??= { x: at.x, y: at.y }, e = drag.grip < .05 ? 1 : near(60); q.x += (at.x - q.x) * e; q.y += (at.y - q.y) * e; }
  const to = drag.to || { x: px, y: py }, lx = px + (to.x - px) * drag.grip + drag.ox, ly = py + (to.y - py) * drag.grip + drag.oy;
  drag.ids.forEach((id, i) => {
    const a = drag.at.get(id), ease = i ? near(18 + 16 * i) : 1, vx = (lx + i * m.w * 0.24 * a.s - a.x) * ease;
    a.x += vx;
    a.y += (ly + i * m.h * 0.05 * a.s - a.y) * ease;
    const lean = calm.matches ? 0 : Math.max(-16, Math.min(16, vx / Math.max(4, dt) * 9));
    a.rot += (lean + i * 4 - a.rot) * Math.min(1, dt / 110);
    a.s += (small - a.s) * near(80);
    els.get(id).style.transform = `translate(${a.x - m.w / 2}px, ${a.y - m.h / 2}px) rotate(${a.rot}deg) scale(${a.s})`;
  });
  requestAnimationFrame(follow);
}
/* The pile that has hold of the cards: one that takes them pulls from far around, the others only
   when you are right above them. The nearer, the harder it pulls. */
function spotUnder(m) {
  const cards = heldCards(), secret = waiting?.kind === 'race' && !waiting.hint;
  let best = null, least = 1;
  drag.pull = 0;
  for (const k of ['pile0', 'pile1', 'discard']) {
    const s = $('spot-' + k).style, sx = parseFloat(s.left), sy = parseFloat(s.top), takes = secret ? k !== 'discard' : !refusal(k, cards);
    const flat = k === 'discard', rx = takes ? m.pw * 1.75 : (flat ? m.ph : m.pw) * .72, up = (flat ? m.pw : m.ph) * (takes ? 1.35 : 0.68), down = takes ? Math.max(m.ph * .68, Math.min(up, fan.top - sy - 6)) : up;
    for (const [x, y] of [[drag.x, drag.y], [drag.x + drag.dx, drag.y + drag.dy]]) {
      const far = Math.max(Math.abs(x - sx) / rx, Math.abs(y - sy) / (y > sy ? down : up));
      if (far < least) { least = far; best = k; drag.pull = takes ? Math.min(.9, .35 + (1 - far) * 1.2) : 0; }
    }
  }
  // The Phantom Hands augment takes a card as well.
  const q = cards.length && MX.nest(m);
  if (q) for (const [x, y] of [[drag.x, drag.y], [drag.x + drag.dx, drag.y + drag.dy]]) {
    const takes = !refusal('aside', cards), far = Math.max(Math.abs(x - q.x) / (q.w / 2 + (takes ? 34 : 4)), Math.abs(y - q.mid) / (q.tall / 2 + (takes ? 26 : 2)));
    if (far < least) { least = far; best = 'aside'; drag.pull = takes ? Math.min(.85, .3 + (1 - far) * 1.2) : 0; }
  }
  return best;
}
/* Show where the held cards may go. During the opening race that is yours to spot. */
function markSpots() {
  const cards = drag?.on ? heldCards() : [], secret = waiting?.kind === 'race' && !waiting.hint;
  for (const k of ['pile0', 'pile1', 'discard']) {
    const c = $('spot-' + k).classList, over = !!cards.length && drag.spot === k, no = cards.length ? refusal(k, cards) : 'none';
    c.toggle('takes', !no && !secret);
    c.toggle('over', over && (!no || secret));
    c.toggle('denies', over && !!no && !secret);
  }
  $('asides').classList.toggle('over', !!cards.length && drag.spot === 'aside' && !refusal('aside', cards));
}
function letGo(play) {
  const d = drag, still = play && Math.max(d.far || 0, Math.hypot(d.x - d.px, d.y - d.py)) < 24;      // a press where the hand slipped a little
  if (d.on && still && !burningNow()) { sel = d.before.filter(mineHas); drag = null; handledAt = performance.now(); return tap(d.id, d); }
  const cards = d.on ? heldCards() : [];
  const peeked = d.touch && look.on;      // held to look at it, not to pick it
  if (d.touch) eye(null);
  if (!d.on) {
    drag = null;
    handledAt = performance.now();
    const id = peeked ? null : d.again && still ? d.again : d.touch && (d.far || 0) > near() ? hover : d.id;
    if (d.touch) { hover = aim = null; }
    pressX = d.x;
    if (play && id && mineHas(id)) tap(id, d); else layout();
    pressX = null;
    return;
  }
  if (play && cards.length && burningNow() && d.from - d.y > 16) return burnHeld();
  const spot = play ? spotUnder(metrics()) : null, no = spot && cards.length ? refusal(spot, cards) : '';
  const discarding = waiting?.kind === 'discard';
  handledAt = performance.now();
  drag = null;
  if (spot === 'aside' && cards.length && !no) {
    sel = [];
    dropped = { ids: [cards[0].id], spot };
    layout(); sfx('added');
    return MX.use(MX.BY.phantom.id, cards[0]);
  }
  if (spot && cards.length && !no) {
    sel = cards.map(c => c.id);
    dropped = { ids: sel, spot };
    layout();
    if (tryPlay(spot === 'discard' ? undefined : +spot.slice(4))) return;
    dropped = null;
  }
  // Back to the hand, on top of everything on the way.
  if (!discarding) sel = d.before.filter(mineHas);
  for (const c of cards) flying.set(c.id, 1);
  layout();
  if (cards.length && !no) sfx('back');
  if (no) {
    tip(no);
    refusedAt = performance.now();
    const s = spot === 'aside' ? $('asides') : $('spot-' + spot);
    s.classList.remove('no'); void s.offsetWidth; s.classList.add('no');
  } else tip();
  const g = game;
  setTimeout(() => { if (g === game) { for (const c of cards) flying.delete(c.id); layout(); } }, 480);
}
$('table').addEventListener('pointerdown', e => {
  handledAt = -1e9;
  if (e.pointerType !== 'mouse' && e.isPrimary && onPile(e)) { feel(e); mouse.v = 0; eye(null); eye(onPile(e), true); }      // a finger on a pile
  const lying = holding && !e.button && e.isPrimary && e.target.closest?.('.card.held');
  if (lying) { pull = { id: lying.dataset.id, pointer: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }; return; }
  const lone = me()?.phantom, mine = lone && !drag && !e.button && e.isPrimary && e.target.closest?.(`.card[data-id="${lone.id}"]`);
  if (mine) { stray = { id: lone.id, e: mine, pointer: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' }; return; }
  // Just after "Go" the cards are still on their way to their places: then the one you see under the pointer counts, not the one that will lie there.
  const seen = performance.now() - turnedAt < 1000 && e.target.closest?.('.card')?.dataset.id, id = seen && mineHas(seen) ? seen : pickAt(e.clientX, e.clientY);
  if (id) grab(e, id);
});
let turnedAt = -1e9;      // when your hand was turned over at the start
/* ---------- the card under Phantom Hands ----------
   It can be dragged back into your hand. {id, on, pointer, x, y, ...} from pressing it until it is let go. */
let stray = null;
function strayOut() {
  const s = stray, m = metrics(), t = new DOMMatrix(getComputedStyle(s.e).transform);
  s.on = true; s.cx = t.e + m.w / 2; s.cy = t.f + m.h / 2; s.s = Math.hypot(t.a, t.b); s.rot = 0;
  s.dx = s.cx - s.x0; s.dy = s.cy - s.y0 - (s.touch ? m.h * .35 : 0);
  s.e.className = 'card mine drag'; s.e.style.zIndex = 900;
  try { s.e.setPointerCapture(s.pointer); } catch { /* pointer already gone */ }
  s.ox = s.cx - s.x - s.dx; s.oy = s.cy - s.y - s.dy;
  sfx('pick'); tip(); s.last = performance.now(); requestAnimationFrame(strayFollow);
}
/* Is it over your hand? The augment itself can lie right beside that. */
function strayHome(s) {
  const m = metrics(), q = MX.nest(m), wide = Math.max((boxesNow[0]?.w || 0) / 2 + 60, m.phone ? 0 : 170);
  return s.y > fan.top - 60 && Math.abs(s.x - m.W / 2) < wide && !(q && Math.abs(s.x - q.x) < q.w * .7 && Math.abs(s.y - q.mid) < q.tall / 2 + 10);
}
function strayFollow(now) {
  const s = stray; if (!s?.on) return;
  if (me()?.phantom?.id !== s.id) { stray = null; return layout(); }      // it is no longer there
  const m = metrics(), dt = Math.min(50, Math.max(0, now - s.last)), ease = calm.matches ? 1 : 1 - Math.exp(-dt / 70), left = calm.matches ? 0 : Math.exp(-dt / 45);
  s.last = now; s.ox *= left; s.oy *= left;
  const vx = s.x + s.dx + s.ox - s.cx; s.cx += vx; s.cy = s.y + s.dy + s.oy; s.s += ((strayHome(s) ? 1 : .72) - s.s) * ease;
  s.rot += ((calm.matches ? 0 : Math.max(-14, Math.min(14, vx / Math.max(4, dt) * 8))) - s.rot) * Math.min(1, dt / 110);
  s.e.style.transform = `translate(${s.cx - m.w / 2}px, ${s.cy - m.h / 2}px) rotate(${s.rot}deg) scale(${s.s})`;
  requestAnimationFrame(strayFollow);
}
function strayDown(put) {
  const s = stray; stray = null; handledAt = performance.now();
  if (!s?.on) { if (put) { tip('Drag it into your hand to take it back.'); refusedAt = performance.now(); } return; }
  const home = put && strayHome(s), id = MX.BY.phantom.id, no = home && (['turn', 'rest'].includes(waiting?.kind) ? !MX.usable(id) && game.whyNot : 'Only on your own turn.');
  flying.set(s.id, 1); const g = game; setTimeout(() => { if (g === game) { flying.delete(s.id); layout(); } }, 480);
  if (home && !no) return MX.use(id);
  layout(); sfx('back');
  if (no) { tip(no); refusedAt = performance.now(); }
}
addEventListener('pointermove', e => {
  if (!stray || e.pointerId !== stray.pointer) return;
  stray.x = e.clientX; stray.y = e.clientY;
  if (stray.on) { if (e.pointerType === 'mouse' && !e.buttons) strayDown(false); } else if (Math.hypot(stray.x - stray.x0, stray.y - stray.y0) > 7) strayOut();
});
addEventListener('pointerup', e => { if (stray && e.pointerId === stray.pointer) { stray.x = e.clientX; stray.y = e.clientY; strayDown(true); } });
addEventListener('pointercancel', e => { if (stray && e.pointerId === stray.pointer) strayDown(false); });
addEventListener('pointermove', e => {
  feel(e);
  // Pull a card that is not played yet back off the pile.
  if (pull && e.pointerId === pull.pointer && Math.hypot(e.clientX - pull.x, e.clientY - pull.y) > 7) {
    const q = pull, ids = holding ? holding.cards.map(c => c.id) : [];
    takeBack();
    if (!ids.length) return;
    sel = ids;
    drag = { id: q.id, ids: [q.id], on: false, pointer: q.pointer, x0: q.x, y0: q.y, x: e.clientX, y: e.clientY, from: q.y, touch: q.touch, before: [] };
    return lift();
  }
  if (!drag && e.pointerType === 'mouse') {
    const id = e.target.closest?.('#table') ? pickAt(e.clientX, e.clientY) : null;
    aim = { x: e.clientX, y: e.clientY };
    if (id) pointAt(id); else if (hover && game && mineHas(hover)) pointAt(null);
    wake();
    if (game) eye(id || onPile(e));
  }
  if (!drag || e.pointerId !== drag.pointer) return;
  if (drag.on && e.pointerType === 'mouse' && !e.buttons) return letGo(false);      // released outside the window
  drag.x = e.clientX; drag.y = e.clientY; drag.far = Math.max(drag.far || 0, Math.hypot(drag.x - drag.px, drag.y - drag.py));
  if (drag.on) { if (burningNow() && drag.from - drag.y > 40) burnHeld(); return; }
  if (holding && !drag.touch) return;      // a click adds a card to those lying on the pile
  const dx = drag.x - drag.x0, dy = drag.y0 - drag.y;
  if (!drag.touch) { if (Math.hypot(dx, dy) > 5) lift(); return; }
  // A finger slides along the hand to look through the cards, and up to take one out.
  if (dy > 24 && dy > Math.abs(dx) * .8 || drag.y < fan.top - 40) {
    if (hover && mineHas(hover)) drag.id = hover;
    drag.x0 = drag.x; drag.y0 = drag.y;
    if (holding) return;
    return lift();
  }
  if (dy < 0) { drag.y0 = drag.y; }
  aim = { x: drag.x, y: Math.max(drag.y, fan.top + 2) };
  const id = pickAt(aim.x, aim.y); wake(); if (id) eye(id);
  if (id && id !== hover) { pointAt(id); drag.x0 = drag.x; drag.y0 = drag.y; drag.from = drag.y; }
});
document.documentElement.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse' ) { if (hover) pointAt(null); eye(null); } });
addEventListener('pointerup', e => { if (pull && e.pointerId === pull.pointer) { pull = null; takeBack(); } if (drag && e.pointerId === drag.pointer) { drag.x = e.clientX; drag.y = e.clientY; drag.end = e.timeStamp; letGo(true); } });
for (const x of ['pointerup', 'pointercancel']) addEventListener(x, e => { if (e.pointerType !== 'mouse' && !drag) eye(null); });
addEventListener('pointercancel', e => { pull = null; if (drag && e.pointerId === drag.pointer) letGo(false); });

/* Taking the cards that are owed would eliminate you: nothing on the screen offers that. While you hold a card that sends them on, you
   can not take them by mistake either. With only an augment to use, the button in the bar stays, as you may not want to use it. */
/* First Strike: you start with any card, and may draw the card of the round before it. */
const starts = () => waiting?.kind === 'race' && !!game.has?.(me(), 'first'), early = () => waiting?.kind === 'race' && game.mayEarly(me());
const fatal = () => game.pending && game.rules.arms ? owing() >= me().hand.length : me().hand.length + owing() > game.limitOf(me());
const answers = () => game.due && me().hand.some(c => game.canPlay(me(), [c]));
const full = () => me().hand.length >= game.limitOf(me());      // one more card and you are out
function drawOne(from) {
  if (early()) {
    const race = waiting, g = game; waiting = null; sel = []; layout(); tip();
    return g.earlyDraw(me()).then(() => { if (game !== g || g.active !== null) return; waiting = race; layout(); tip(); });
  }
  if (waiting?.kind === 'rest' ? !game.mayDraw() : waiting?.kind !== 'turn' || (game.drewThisTurn && !game.due)) return;
  if (waiting.kind === 'turn' && answers() && fatal()) { tip(`That would eliminate you. Play your ${game.strike ? 3 : 7}.`); refusedAt = performance.now(); return; }
  sel = [];
  answer({ type: 'draw', from });
}
function buttons() {
  const turn = waiting?.kind === 'turn', rest = waiting?.kind === 'rest';
  $('b-draw').textContent = turn && game.due ? `${game.strike ? 'Take' : 'Draw'} ${owing()}` : 'Draw 1';
  $('b-draw').disabled = early() ? false : rest ? !game.mayDraw() : !turn || (game.drewThisTurn && !game.due) || answers() && fatal();
  $('b-pass').disabled = !rest && (!turn || game.due); $('b-pass').textContent = rest ? 'End turn' : 'Pass';
  $('b-play').textContent = sel.length > 1 ? `Play ${sel.length}` : 'Play';
  $('b-play').disabled = !((turn || waiting?.kind === 'race') && sel.length);
  $('b-sort').textContent = (innerWidth <= 760 ? 'By ' : 'Sort by ') + (sortBy === 'number' ? 'suit' : 'number');
}
const need = (kind, extra = {}) => new Promise(resolve => {
  waiting = { kind, resolve, ...extra };
  sel = sel.filter(id => me().hand.some(c => c.id === id));
  layout();
  tip();
});
/* One question can follow straight on another. A click that was meant for the first must not answer the second: that one stands in another
   place (askTop), and its buttons take no clicks for a moment. */
let lastAsk = null, askReady = 0;
function leftAsk() { if (!$('ask').hidden && $('ask-options').childElementCount) { const r = $('ask').getBoundingClientRect(); lastAsk = { top: r.top, bottom: r.bottom, at: performance.now() }; } }
const askTop = (top, m) => { const h = $('ask').offsetHeight, l = $('ask').moved; if (!l || top > l.bottom + 6 || top + h < l.top - 6) return top; const up = l.top - h - 16; return up >= 50 ? up : Math.min(l.bottom + 16, m.H - m.bar - h - 6); };
function choices(text, list) {
  leftAsk();
  const soon = !!lastAsk && performance.now() - lastAsk.at < 2500 && list.length > 0;
  $('ask').moved = soon ? lastAsk : null; askReady = soon ? performance.now() + 600 : 0;
  $('ask').classList.toggle('fresh', soon); if (soon) setTimeout(() => $('ask').classList.remove('fresh'), 600);
  $('ask').querySelectorAll('.time, .undo').forEach(x => x.remove());
  $('ask').classList.remove('wheel', 'lean');
  $('ask-text').textContent = text;
  $('ask-options').textContent = '';
  for (const o of list) {
    const b = document.createElement('button');
    b.type = 'button';
    if (o.suit) { b.className = 'suit-b'; b.style.setProperty('--c', `var(--${o.suit})`); b.innerHTML = suitIcon(o.suit); }
    b.append(o.label);
    b.addEventListener('click', () => { if (performance.now() >= askReady) answer(o.value); });
    $('ask-options').append(b);
  }
  $('say').textContent = '';
  $('ask').hidden = false;
}
/* The diamond of suits from the top of the 4 card. */
const DIAMOND = { prism: [0, -31], smoke: [-31, 0], luck: [31, 0], lightning: [0, 31] };
const wheelSize = m => Math.max(190, Math.min(m.phone ? 230 : 330, 2 * (m.H - m.bar - m.h - 8 - m.cy - 42)));      // its text stays clear of your hand
/* A 4 you play: that diamond, large in the middle of the table, is the choice itself. */
function colourWheel(text) {
  choices(text, SUITS.map(s => ({ value: s, suit: s, label: '' })));
  [...$('ask-options').children].forEach((b, i) => {
    const s = SUITS[i], [x, y] = DIAMOND[s], name = on => () => { $('ask-text').textContent = on ? SUIT_NAME[s] : text; };
    b.className = 'suit-t';
    b.setAttribute('aria-label', SUIT_NAME[s]);
    b.style.left = (75 + x) / 1.5 + '%';
    b.style.top = (75 + y) / 1.5 + '%';
    for (const e of ['mouseenter', 'focus']) b.addEventListener(e, name(true));
    for (const e of ['mouseleave', 'blur']) b.addEventListener(e, name(false));
  });
  $('ask').classList.add('wheel');
  if (!calm.matches) animate($('ask-options'), { opacity: [0, 1, 1], scale: [0.5, 1.06, 1] }, 280 * Math.max(0.6, speed));
}
const wheelText = locks => (locks ? 'Choose the colour to lock' : 'Choose a colour');
const targetText = ({ reason, left, total }) => ({ discard: 'Who loses a card?', eliminate: 'Who do you eliminate?', swap: 'Swap hands with who?', duel: 'Who do you duel?', redraw: standing() && game.dry() ? 'Who loses their whole hand?' : 'Who gets a new hand of 8?', ...MX.REASON })[reason];
const targetList = options => { const d = game.duel, foe = d && !d.final && options.length > 1 ? game.opponents(0)[0] : null; return options.map(o => ({ value: o, label: `${o.i ? o.name : 'Myself'} (${o.status === 'active' ? plural(o.hand.length, 'card') + (o === foe ? ', in the duel' : '') : 'bring back'})` })); };
/* The answer given before the cards were shown, if it still holds. */
function picked(kind, ok) { const v = picks?.kind === kind && ok(picks.value) ? picks.value : null; picks = null; return v; }
/* Off: your turn ends when you have played. On: it stays open while you can still draw or use an augment, until you
   press End turn. A setting, off to begin with. */
let staying = store.get('stay', false) === true;
/* Cards and augments grow to the middle of the table under the mouse. A setting, on to begin with. */
let large = store.get('large', true) !== false;
function setLarge(on) {
  large = on; store.set('large', on); eye(null); MX.unshow();
  for (const e of document.querySelectorAll('[data-large]')) e.checked = on;
}
/* How fast cards move, also in the middle of a game. */
function setPace(v) {
  speed = +v; store.set('speed', String(v)); $('s-speed').value = v; paintPace();
  document.documentElement.style.setProperty('--t', 0.58 * Math.min(1.2, speed) + 's');
}
const paintPace = () => { for (const e of document.querySelectorAll('[name=pace]')) e.checked = e.value === $('s-speed').value; };
function setStaying(on, keep = true) {
  staying = on; TrinityOnline.staying(on); if (keep) store.set('stay', on);
  for (const e of document.querySelectorAll('[data-stay]')) e.checked = on;
  if (!on && waiting?.kind === 'rest') passNow();
}
/* Exit Plan is used after you have played, so the End turn button comes on with it. Only for as long as you hold it: after that
   your own setting counts again. Whoever switches it off meanwhile is left alone. */
let exitPlan = false;
function planExit() {
  const own = !!game?.players[0].augs?.some(a => a.id === MX.BY.exit.id); if (own === exitPlan) return false;
  exitPlan = own; const on = own || store.get('stay', false) === true; if (on === staying) return false;
  setStaying(on, false); return own;
}
/* What can still change a chain of 7s or 3s that is coming at you, besides a card: only these are worth stopping for. If taking the
   cards would put you out, anything you can use may save you. */
const COUNTER = ['rewind', 'power', 'safe'];
function canCounter() {
  const p = me(), left = (p.augs || []).filter(a => game.canUse?.(p, a.id)); if (!left.length) return false; if (fatal()) return true;
  const does = k => COUNTER.includes(k) || k === 'risk' && !!game.strike;
  return left.some(a => does(a.key) || a.key === 'calculated' && p.augs.some(x => x.max && x.left < x.max && does(x.key)) || ['knight', 'circular', 'exit'].includes(a.key) && p.hand.some(c => c.n === (game.strike ? 3 : 7)));
}
const human = {
  race(g, p, claim) {
    clock.fresh();
    waiting = { kind: 'race', claim }; waiting.hint = starts();
    const mine = waiting;
    setTimeout(() => { if (waiting === mine) { mine.hint = true; layout(); } }, 5000);
    layout();
    tip();
  },
  async turn(g, p) {
    picks = null; if (dropped?.spot === 'aside') dropped = null; planExit();
    const plays = p.hand.some(c => g.canPlay(p, [c]));
    // Nothing to answer a chain with, or nothing left to do at all: it goes on by itself.
    if (g.due && !plays && !canCounter()) return { type: 'draw' };
    if (!g.due && !plays && g.drewThisTurn && !p.guru && !g.mayUse?.(p)) { say('Nothing left to play: your turn ends.', false); layout(); await wait(900 * Math.max(.7, speed)); return { type: 'pass' }; }
    return need('turn');
  },
  /* You have played, but can still draw or use an augment: the turn is over when you say so. */
  staying: () => staying,
  rest: () => { sel = []; if (dropped?.spot === 'aside') dropped = null; return need('rest'); },
  /* You just played a number and hold more of it: a few seconds to add them. */
  more(g, p, { n, options, ms, count, quiet }) {
    // 5s: as many as you like, one by one, and only then the discards. The clock of your turn runs, not a short one.
    if (!ms) { sfx('more'); choices(`Play another ${n}${quiet ? '' : ' before you discard'}?`, [{ value: null, label: quiet ? 'No' : `Discard ${Math.min(count, p.hand.length)} now` }]); return need('more', { n, options, count, slow: true }); }
    choices(`Add another ${n}?`, [{ value: null, label: 'No' }]);
    const left = document.createElement('i');
    left.className = 'time';
    $('ask').append(left);
    animate(left, { width: ['100%', '0%'] }, ms, { easing: 'linear' });
    sfx('more');
    const done = need('more', { n, options }), mine = waiting;
    let grace = 8;                                    // a card on its way to the pile still counts
    setTimeout(function end() {
      if (waiting !== mine) return;
      if (drag?.on && grace--) return setTimeout(end, 250);
      sel = [];
      answer(null);
      layout();
      tip();
    }, ms);
    return done;
  },
  /* A 5: one click sends the card to the discard pile. */
  oneByOne: true,
  discard(g, p, count, { left, total }) {
    sel = [];
    moreToBurn = left > 1;
    if (left === total) burnNext = [];
    tally.show('burn', total - left + 1, total);
    const next = burnNext.map(id => p.hand.find(c => c.id === id)).find(Boolean);
    burnNext = burnNext.filter(id => id !== next?.id);
    if (next) { tally.used(); return [next]; }
    say('Click a card to discard.', false);
    return need('discard', { count, left }).then(c => { tally.used(); return c; });
  },
  /* A 0: choose the very card, unseen. Every click goes to the discard pile straight away. */
  async pick(g, p, { left, total, options, why }) {
    if (why === 'trade') { zeroing = true; say('Click a face-down card to take it.', false); const card = await need('zero', { options, left, why }); zeroing = false; return card; }
    const first = picked('zero', c => options.some(o => o.hand.includes(c)));
    zeroing = !first || left > 1;
    if (first) return first;
    tally.show('zero', total - left + 1, total); say('Click a card to discard.', false);
    const card = await need('zero', { options, left }); tally.used();
    if (left === 1) zeroing = false;
    return card;
  },
  async target(g, p, { reason, left, total, options, cancel }) {
    const first = !cancel && picked('target', o => options.includes(o));
    if (first) return first;
    if (reason === 'swap' || handsFor({ reason, options })) {
      (reason === 'swap' ? swapAsk : renewAsk)({ left, total, options });
      if (cancel) MX.never();
      const t = need('target', { options }); layout();
      const who = await t; if (!who) { swapping = null; tally.hide(); layout(); } else tally.used();
      return who;
    }
    tally.show(reason === 'discard' ? 'zero' : reason, total - left + 1, total); choices(targetText({ reason, left, total }), targetList(options));
    if (cancel) MX.never(reason === 'robin' ? 'The discard pile' : undefined);
    return need('target', { options }).then(x => { if (x) tally.used(); else tally.hide(); return x; });
  },
  /* Domination: which half goes to the other player. The hands in the middle make room for yours meanwhile. */
  async give(g, p, n, { to, waste }) {
    const was = swapping; swapping = null; layout();
    const got = await human.cards(g, p, { why: 'give', min: n, max: n, from: [...p.hand], to, waste });
    swapping = was; return got;
  },
  color(g, p, { locks, cancel }) {
    const first = !cancel && picked('color', s => SUITS.includes(s));
    if (first) return first;
    colourWheel(wheelText(locks));
    if (cancel) MX.never();
    return need('color');
  },
};

Object.assign(human, MX.agent);

/* ---------- the clock ----------
   1 minute 20 for your turn, which also covers what the turn asks of you. It stands still while cards move, while a window is
   open and while the page is out of sight. A question late in the turn always gets SPARE. When time is up you pass, without
   the card of the round; only a penalty that is due is still taken; a question is answered for you. Questions during somebody else's turn have ASK_MS each. */
const TURN_MS = 80000, ASK_MS = 30000, SPARE = 10000;
const clockText = s => (s < 60 ? s : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
const paused = () => !TrinityOnline.table && (document.hidden || !!document.querySelector('dialog[open]') || !!openedBox());      // with others at the table nobody can stop the clock
const clock = (() => {
  const box = $('clock'), stand = new Bot('medium'), any = l => l[Math.floor(Math.random() * l.length)], jobs = [];
  let left = TURN_MS, full = TURN_MS, late = false, was = 0, last = 0;
  const fill = box.querySelector('i'), num = box.querySelector('b');
  /* What the stand-in answers. */
  const reply = async (name, [g, p, q, r]) => {
    if (name === 'pick') return any(q.options.flatMap(o => o.hand));
    if (name === 'handOut') return { card: any(q.cards), to: any(q.options) };
    return stand[name](g, p, q, r);
  };
  async function over(job) {
    const w = waiting, g = game; job.over = true; late = job.own && job.name !== 'more'; sel = [];
    if (w.kind === 'race') {                            // nobody else could begin: your first card that fits does
      const pile = [0, 1].find(i => me().hand.some(c => g.canOpen(me(), [c], i)));
      return w.claim({ cards: [me().hand.find(c => g.canOpen(me(), [c], pile))], pile });
    }
    say('Time is up.', false);
    if (holding) {                                      // the card lies there already: only its question is answered
      const o = w.options;
      return answer(w.kind === 'color' ? await stand.color(g, me(), {}) : w.kind === 'zero' ? any(o.flatMap(x => x.hand)) : any(o.filter(x => x.i).length ? o.filter(x => x.i) : o));
    }
    if (job.name === 'rest' || job.name === 'turn' && !g.due) return answer({ type: 'pass' });
    if (job.name === 'turn') return answer({ type: 'draw' });      // the penalty of the 7s or 3s
    if (job.name === 'more') { answer(null); return layout(); }
    const v = await reply(job.name, job.args);
    if (g === game && waiting === w) { answer(v); layout(); }
  }
  setInterval(() => {
    const n = performance.now(), d = Math.min(250, n - was), race = waiting?.kind === 'race' && game && me().hand.some(c => [0, 1].some(i => game.canOpen(me(), [c], i))) && waiting; was = n;
    const job = race ? race.job ||= { g: game, own: true } : jobs.at(-1);
    const on = !!job && job.g === game && !job.over && !!waiting && (waiting.kind !== 'more' || !!waiting.slow);
    box.classList.toggle('on', on && (!race || !!race.hint)); if (!on) return;
    if (!paused()) left -= d;
    const s = Math.max(0, Math.ceil(left / 1000));
    fill.style.transform = `scaleX(${Math.max(0, left / full)})`; num.textContent = clockText(s); box.classList.toggle('low', s <= 10);
    if (s !== last && s && s <= 5 && !paused()) sfx('tick', { last: s === 1 }); last = s;
    if (left <= 0 && !(drag?.on && left > -1500)) over(job);
  }, 100);
  for (const name of ['turn', 'rest', 'more', 'discard', 'pick', 'target', 'color', 'cards', 'ask', 'react', 'order', 'handOut']) {
    const f = human[name];
    human[name] = async (...args) => {
      const g = args[0], own = g.turn === 0, job = { name, args, g, own };
      if (own) { full = TURN_MS; left = late ? 500 : Math.max(left, SPARE); } else { full = left = ASK_MS; late = false; }
      jobs.push(job);
      try { return await f.apply(human, args); } finally { jobs.splice(jobs.indexOf(job), 1); }
    };
  }
  return { fresh() { left = full = TURN_MS; late = false; }, clear() { jobs.length = 0; this.fresh(); } };
})();

/* ---------- card effects ---------- */
/* The middle of a player's cards on screen. */
function handSpot(i) {
  if (act) return act.spots[i];
  const m = metrics();
  if (i === 0) return { x: m.W / 2, y: m.H - m.bar - m.h / 2 - 8, size: Math.min(150, m.h * 0.8) };
  const r = $('seat' + i).getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.bottom + m.fold / 2 + 4, size: m.fold * 1.45 };
}
/* A dark or painted backdrop: over the table, but under the light. */
function backdrop(cls, ms, html = '') { const e = effect(html, ms); e.className = cls; $('under').append(e); return e; }
/* Put a drawing on the effects layer for a while. */
function effect(html, ms, place) {
  const e = document.createElement('div');
  e.innerHTML = html;
  if (place) e.style.cssText = `left:${place.x}px;top:${place.y}px;width:${place.size}px;height:${place.size}px`;
  $('fx').append(e);
  setTimeout(() => e.remove(), ms);
  return e;
}
const animate = (e, frames, ms, more = {}) => e.animate(frames, { duration: ms, fill: 'both', easing: 'ease-out', ...more });

/* What you have bought in the store plays instead of the standard animation, for what you do yourself (effects.js). The others have some as well (home.js). */
let fxVol = 1;
const stageOf = () => document.querySelector('#theatre .stage');
const FX = TrinityEffects({ get base() { return STAGED; }, smash: (...a) => smash(...a), mark: () => TrinityMark, $, wait, M, copy: e => plainCopy(e), panOf, speed: () => speed, token: () => TrinityHome.tokenArt(), ghost: () => TrinityHome.ghost(), sfx: (name, o, d) => sfx(name, { ...o, vol: (o?.vol || 1) * fxVol }, d), duck: ms => TrinitySound?.duck?.(ms),
  quake(power, ms = 380) { const e = stageOf(); if (!e) return quake(power, ms); if (!calm.matches) e.animate({ translate: Array.from({ length: 9 }, (_, i) => (i % 8 ? `${(Math.random() - .5) * power * 1.6 * (1 - i / 9)}px ${(Math.random() - .5) * power * 1.6 * (1 - i / 9)}px` : '0 0')) }, { duration: ms, easing: 'linear' }); } });
const worn = (slot, p) => (p >= 0 && !act && !calm.matches && TrinityHome.worn(slot, p)) || null;
const actors = (from, to) => { const m = metrics(), g = game; return { W: m.W, H: m.H, k: m.phone ? .62 : 1, T: Math.max(.6, speed), me: handSpot(from), foe: handSpot(to), foeEl: $('seat' + to), live: () => g === game && !g.dead, hit() {} }; };
TrinityHome.onstage = (id, slot, stage) => { unstage(); return FX.show(id, slot, stage); };
TrinityHome.offstage = () => { unstage(); FX.stop(); };
/* What comes with the game, on the stage in the store. The very same functions as at the table play there: for as
   long as `act` is set they find the hands and the piles on the stage, and a game that only looks like one. */
function unstage() { if (!act) return; for (const id of act.ids) els.delete(id); act.plates.forEach(e => e.remove()); if (game === act.game) game = null; act = null; }
async function perform(c, stage, q, play) {
  unstage();
  const phone = c.W < 760, ids = [], deal = (list, i) => list.map((e, n) => { const id = `stage${i}-${n}`; els.set(id, e); ids.push(id); return { id }; }), plate = (name, at, wide) => { const e = document.createElement('div'); e.className = 'splate'; e.textContent = name; e.style.cssText = `left:${Math.max(phone ? 30 : 44, at.x - wide)}px;top:${at.y}px`; stage.append(e); return e; };
  const g = { dead: false, rules: {}, dir: -1, duel: null, over: false, draw: [], discard: [], players: [q.mine, q.theirs].map((l, i) => ({ i, name: i ? 'Vega' : 'You', status: 'active', hand: deal(l, i) })), opponents: () => [], alive: () => g.players };
  act = { game: g, ids, stage, spots: [c.me, c.foe], plates: [plate('You', c.me, q.h * 1.15 + (phone ? 34 : 62)), plate('Vega', c.foe, q.fh * 1.15 + (phone ? 34 : 62))], at: { draw: q.stock, discard: q.heap }, owes: 2,
    m: { W: c.W, H: c.H, phone, bar: c.H - c.floor, h: q.h, w: q.h * .64, ph: q.ph, pw: q.pw, fold: q.fh, cy: q.cy, ts: q.tw } };
  game = g;
  try { await play(g, act); } finally { if (game === g) unstage(); }
}
const seatOf = i => (act ? act.plates[i] : $('seat' + i)), floorOf = () => (act ? act.stage : $('table'));
const STAGED = {
  duel: (c, stage, q) => perform(c, stage, q, async () => { await rift(0, 1); await wait(1100 * c.T); }),
  finish: (c, stage, q) => perform(c, stage, q, async g => {
    for (const e of q.theirs) e.classList.add('loose');      // so that a card can be knocked out of its place
    await gunshot(0, 1); if (g !== game) return;
    const hit = shotDown, cards = g.players[1].hand.splice(0); shotDown = null;
    await dissolve(1, cards, () => {}, hit); for (const e of q.theirs) e.style.opacity = 0;
    if (g === game) await wait(500 * c.T);
  }),
  bolts: (c, stage, q) => perform(c, stage, q, async g => { for (const e of q.mine) animate(e, { opacity: [1, 0], translate: ['0 0', '0 -60px'] }, 300 * c.T); await wait(320 * c.T); if (g !== game) return; await triumph(0, 'bolts'); await wait(500 * c.T); }),
  eight: (c, stage, q) => perform(c, stage, q, async () => { skipSign(1); await wait(1500 * c.T); }),
  // Two 7s, one after the other: the number grows, and so does the blow.
  seven: (c, stage, q) => perform(c, stage, q, async g => {
    const pen = $('penalty').cloneNode(true); pen.className = 'on'; act.pen = pen; act.plates.push(pen); $('fx').append(pen);
    for (const n of [2, 4]) { act.owes = n; const size = Math.min(act.m.phone ? 88 : 136, (act.m.phone ? 50 : 78) + n * 5); pen.style.cssText = `left:${c.foe.x}px;top:${c.foe.y + (act.m.phone ? 26 : 38) + size / 2}px;--s:${size}px`; sfx('penalty', { n }); raisePenalty(); await wait(1150 * c.T); if (g !== game) return; }
    animate(pen, { opacity: [1, 0] }, 260 * c.T); await wait(280 * c.T);
  }),
  six: (c, stage, q) => perform(c, stage, q, async () => { againCircle(); await wait(1500 * c.T); }),
  ten: (c, stage, q) => perform(c, stage, q, async () => {
    const was = [coinAngle, shownDir], old = stage.querySelector('.stoken'), token = $('token').cloneNode(true); coinAngle = 0; token.firstChild.style.transform = 'perspective(500px) rotateY(0deg)';
    token.style.cssText = `left:${c.W / 2}px;top:${q.cy}px;width:${q.tw}px;height:${q.tw}px`; old.replaceWith(token); act.token = token;
    try { await wait(250 * c.T); if (act?.token === token) spinCoin(1); } finally { [coinAngle, shownDir] = was; }
    await wait(2000 * c.T);
  }),
};
/* The colour alone, as it floods the table; and The Whirl between two games, on the stage. */
FX.four.standard = e => { e.classList.add('plain'); return () => {}; };
FX.next.whirl = async c => {
  const whirl = TrinityVeil.portal(c.W, c.H); if (!whirl) return c.lay();
  c.box.append(whirl.canvas);
  const { picture, drift } = await swirl(whirl, c.box, c.old, { W: c.W, H: c.H, phone: c.W < 760, cy: c.floor * .5 }, c.T, c.live), end = () => { drift.forEach(d => d.cancel()); whirl.free(); };
  if (!c.live()) return end();
  await c.smash(picture, () => { c.box.textContent = ''; end(); });
};
/* Death Grip: somebody is back. A violet storm brings them, or what you have bought in the store;
   and the cards that come next come the same way (bestow). */
let lifted = null;
async function raise(p, by, stop) {
  const g = game, s = Math.max(.6, speed), el = $('seat' + p); lifted = null;
  layout();
  const still = el.animate({ filter: ['grayscale(1) brightness(.65)', 'grayscale(1) brightness(.65)'], opacity: [.55, .55] }, { duration: 6e4 });
  try {
    const how = await FX.revive[worn('revive', by) || 'standard']({ ...actors(by, p), foeEl: el, rise(tone) { still.cancel(); FX.stand(el, s, tone); } });
    if (g !== game || g.dead || !how) return;
    lifted = { p, how, stop }; big(p === 0 ? 'You are back' : `${nameOf(p)} is back`, 1000, how.tone);
  } finally { still.cancel(); }
}
async function bestow(p, cards) {
  const g = game, { how, stop } = lifted, parts = cards.flatMap(c => [els.get(c.id), els.get(c.id).firstChild]); lifted = null;
  settleStack(cards);
  for (const e of parts) e.style.transition = 'none';
  layout();
  await FX.gift(how, cards.map(c => { const e = els.get(c.id), r = e.getBoundingClientRect(); return { e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }), Math.max(.6, speed));
  for (const e of parts) e.style.transition = '';
  if (stop && g === game && !g.dead) await big('Game on', 850, how.tone);
}
/* Something earned, told at the table: a small card at the edge that goes away by itself. */
function laurel({ icon, head, text, deed }, i = 0) {
  const e = document.createElement('div'); e.className = 'laurel' + (deed ? ' deed' : ''); e.innerHTML = `<i>${icon}</i><p><b></b><span></span></p>`;
  e.querySelector('b').textContent = head; e.querySelector('span').textContent = text; $('laurels').append(e);
  if (deed) sfx('added', {}, 250);
  if (!calm.matches) e.animate({ opacity: [0, 1], transform: ['translateY(-14px) scale(.94)', 'none'] }, { duration: 320, delay: i * 180, fill: 'backwards', easing: 'ease-out' });
  setTimeout(async () => { if (!calm.matches) await e.animate({ opacity: [1, 0], transform: ['none', 'translateY(-10px)'] }, { duration: 300, fill: 'forwards' }).finished.catch(() => {}); e.remove(); }, 4400 + i * 500);
}
/* The end of a duel, with an effect of the winner's own instead of the gunshot. */
async function finisher(id, p, cards, duel) {
  const g = game, T = Math.max(.6, speed), strike = TrinitySound?.finale?.({ next: () => afterShot(game) }), lead = strike ? strike.hit : 1100 * T, t0 = performance.now();
  duel.knocked.forEach(a => { try { a.commitStyles(); } catch { /* not on screen */ } });
  const own = hold(cards), box = own.length ? boxOf(own.map(o => o.e)) : boxOf([$('seat' + p)]);
  duel.knocked.forEach(a => a.cancel());
  fxVol = strike ? .62 : 1;
  const c = { ...actors(duel.by, p), own, box, x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, wide: Math.max(60, box.r - box.l), lead,
    async blow() { await wait(Math.max(0, lead * .7 - (performance.now() - t0))); await wait(Math.max(0, strike ? Math.min(lead * .3 + 500, strike.left()) : lead - (performance.now() - t0))); },      // by the sound itself: it may have started late
    hit() { duel.things.forEach((e, i) => animate(e, { opacity: [1, 0] }, i ? 700 * T : 90 * T)); $('seat' + p).animate({ filter: ['brightness(2.2)', 'brightness(1)'] }, 320 * T); } };
  try { await FX.finish[id](c); } finally { fxVol = 1; }
  if (g !== game) return;
  duel.things.forEach(e => e.remove());
  for (const { e } of own) { e.firstChild.style.translate = e.firstChild.style.rotate = ''; e.style.visibility = 'hidden'; }
  release(own);
}

/* Two 11s: a rift of bent glass tears from the challenger to the challenged player. You look
   straight through it, distorted as by a lens. It lands with an impact frame, and frost
   bursts out from there over everyone who is not in the duel. */
async function rift(from, to) {
  const a = handSpot(from), b = handSpot(to), m = metrics(), T = Math.max(0.6, speed), g = game;
  sfx('rift', { ms: 240 * T, pan: panOf(a.x), to: panOf(b.x) }); sfx('impact', { pan: panOf(b.x) }, 240 * T); sfx('frost', { pan: panOf(b.x) }, 430 * T);
  // Between two opponents it bends over the table instead of hiding along the edge.
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, pull = from && to ? 0.8 : 0;
  const c = { x: mid.x + (m.W / 2 - mid.x) * pull, y: mid.y + (m.cy * 1.2 - mid.y) * pull };
  const at = t => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * c.x + t * t * b.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * c.y + t * t * b.y });
  const n = Math.max(9, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / (m.phone ? 38 : 50)));
  const wide = m.phone ? 25 : 44, rnd = (lo, hi) => lo + Math.random() * (hi - lo), f = v => v.toFixed(1);
  const steps = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01));
    const len = Math.hypot(q.x - o.x, q.y - o.y) || 1, nx = -(q.y - o.y) / len, ny = (q.x - o.x) / len;
    const zig = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * rnd(0.15, 0.6) * wide, w = i === 0 || i === n ? 0 : wide * (0.35 + 0.85 * t) * rnd(0.75, 1.15);
    const x = p.x + nx * zig, y = p.y + ny * zig, l = [x + nx * w, y + ny * w], r = [x - nx * w, y - ny * w];
    let crack = '';
    if (i && i < n && i % 2) {
      const s = i % 4 === 1 ? 1 : -1, reach = rnd(0.9, 2) * wide, slip = rnd(-0.7, 0.7) * reach, base = [x + nx * s * w * .8, y + ny * s * w * .8];
      crack = `M${f(base[0] - ny * 9)} ${f(base[1] + nx * 9)}L${f(base[0] + nx * s * reach - ny * slip)} ${f(base[1] + ny * s * reach + nx * slip)}L${f(base[0] + ny * 9)} ${f(base[1] - nx * 9)}Z`;
    }
    if (i === n) for (let k = 0; k < 9; k++) {        // a star of cracks where it hits
      const t = (k + rnd(-.3, .3)) / 9 * Math.PI * 2, h = rnd(.12, .3), far = wide * rnd(1.3, 3), near = wide * .25;
      crack += `M${f(b.x + Math.cos(t - h) * near)} ${f(b.y + Math.sin(t - h) * near)}L${f(b.x + Math.cos(t) * far)} ${f(b.y + Math.sin(t) * far)}L${f(b.x + Math.cos(t + h) * near)} ${f(b.y + Math.sin(t + h) * near)}Z`;
    }
    steps.push({ l, r, nx, ny, crack, m: [x, y] });
  }
  const shape = k => { const s = steps.slice(0, k + 1), xy = v => f(v[0]) + ' ' + f(v[1]); return 'M' + [...s.map(v => xy(v.l)), ...s.map(v => xy(v.r)).reverse()].join('L') + 'Z' + s.map(v => v.crack).join(''); };

  // The lens: a picture whose red and green say how far to bend the view sideways and up or down.
  const map = document.createElement('canvas'), ctx = map.getContext('2d');
  map.width = Math.ceil(m.W / 2); map.height = Math.ceil(m.H / 2);
  ctx.fillStyle = 'rgb(128,128,128)'; ctx.fillRect(0, 0, map.width, map.height);
  ctx.scale(0.5, 0.5);
  for (let k = 0; k < n; k++) {
    const u = steps[k], v = steps[k + 1], L = [(u.l[0] + v.l[0]) / 2, (u.l[1] + v.l[1]) / 2], R = [(u.r[0] + v.r[0]) / 2, (u.r[1] + v.r[1]) / 2];
    // Each shard also shifts what is behind it a little its own way, as broken glass does.
    const sx = rnd(-.4, .4), sy = rnd(-.4, .4), byte = v => Math.round(128 + 127 * Math.max(-1, Math.min(1, v)));
    const bend = ctx.createLinearGradient(...L, ...R), tone = s => `rgb(${byte(s * u.nx * .75 + sx)},${byte(s * u.ny * .75 + sy)},128)`;
    bend.addColorStop(0, tone(-1)); bend.addColorStop(.5, tone(0)); bend.addColorStop(1, tone(1));
    ctx.fillStyle = bend;
    ctx.beginPath(); ctx.moveTo(...u.l); ctx.lineTo(...v.l); ctx.lineTo(...v.r); ctx.lineTo(...u.r); ctx.fill();
  }
  const life = 2300 * T;
  const e = effect(`<svg width="0" height="0"><filter id="lens" filterUnits="userSpaceOnUse" x="0" y="0" width="${m.W}" height="${m.H}" color-interpolation-filters="sRGB"><feImage href="${map.toDataURL()}" x="0" y="0" width="${m.W}" height="${m.H}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="130" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
    <div class="lens" style="width:${m.W}px;height:${m.H}px"></div>
    <svg class="rift" width="${m.W}" height="${m.H}"><g class="shards"></g><path class="red"/><path class="cyan"/><path class="rim"/></svg>`, life);
  const lens = e.querySelector('.lens'), rims = e.querySelectorAll('.rift > path'), shards = e.querySelector('.shards'), power = e.querySelector('feDisplacementMap');
  const cut = k => { const d = shape(k); lens.style.clipPath = `path("${d}")`; for (const r of rims) r.setAttribute('d', d); };
  const pt = v => f(v[0]) + ' ' + f(v[1]);
  const shard = k => { const u = steps[k - 1], v = steps[k], one = p => `<path d="M${pt(p[0])}L${pt(p[1])}L${pt(p[2])}Z" opacity="${rnd(.03, .3).toFixed(2)}"/>`;
    return one([u.l, v.l, v.m]) + one([u.l, u.m, v.m]) + one([u.r, v.r, v.m]) + one([u.r, u.m, v.m]); };
  const glass = steps.map((_, k) => k ? shard(k) : '');
  if (calm.matches) { cut(n); shards.innerHTML = glass.join(''); freeze(from, to, b, m, 0); await wait(800 * T); return; }
  for (let k = 1; k <= n; k++) { cut(k); shards.insertAdjacentHTML('beforeend', glass[k]); await wait(240 * T / n); }
  if (g !== game) return;

  // Impact: two hard frames, a jolt towards the player who was hit, then the frost.
  const spikes = inner => { let d = ''; const far = Math.hypot(m.W, m.H); for (let k = 0; k < 54; k++) { const t = (k + rnd(-.3, .3)) / 54 * Math.PI * 2, h = rnd(.008, .05), s = inner * rnd(.9, 2.3); d += `M${f(b.x + Math.cos(t) * s)} ${f(b.y + Math.sin(t) * s)}L${f(b.x + Math.cos(t - h) * far)} ${f(b.y + Math.sin(t - h) * far)}L${f(b.x + Math.cos(t + h) * far)} ${f(b.y + Math.sin(t + h) * far)}Z`; } return d; };
  const frameOf = cls => `<svg class="impact ${cls}" width="${m.W}" height="${m.H}"><path d="${spikes(m.phone ? 60 : 105)}"/></svg>`;
  power.setAttribute('scale', 240);
  M.blow(b.x, b.y, m.phone ? 170 : 270, '#7fd0ff', { n: 90, smoke: 6 }); M.shards(b.x, b.y, 34, '#e9f7ff', '#4f8fbe'); M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 900, c: '#58b8ff', a: .8, in: 0, out: .9 });
  for (let i = 0; i < steps.length - 3; i += 3) { const u = steps[i].m, v = steps[Math.min(steps.length - 1, i + 4)].m; M.cast?.({ k: 'bolt', x: (u[0] + v[0]) / 2, y: (u[1] + v[1]) / 2, w: Math.hypot(v[0] - u[0], v[1] - u[1]) * 1.15, h: wide * 2.6, rot: Math.atan2(v[1] - u[1], v[0] - u[0]), life: between(700, 1500), delay: between(0, 160), c: '#7fd0ff', in: 0, out: .3 }); }
  floorOf().animate({ translate: ['0 0', '-16px 11px', '14px -12px', '-11px -8px', '8px 7px', '-4px 3px', '0 0'], scale: [1, 1.05, 1.04, 1.03, 1.02, 1.01, 1] }, { duration: 620 * T, easing: 'ease-out' });
  effect(frameOf('negative'), 95 * T);
  await wait(95 * T);
  effect(frameOf('dark'), 95 * T);
  await wait(95 * T);
  if (g !== game) return;
  freeze(from, to, b, m, T);
  const begin = performance.now();
  (function settle(now) { const q = Math.min(1, Math.max(0, (now - begin) / (500 * T))); power.setAttribute('scale', 240 - 110 * q * (2 - q)); if (q < 1) requestAnimationFrame(settle); })(begin);
  animate(e, { opacity: [1, 0] }, 500 * T, { delay: 1150 * T, easing: 'ease-in' });
  await wait(620 * T);
}

/* The frost wave, and ice on every player it passes. They thaw when the duel is over. */
function freeze(from, to, b, m, T) {
  const g = game, R = Math.hypot(Math.max(b.x, m.W - b.x), Math.max(b.y, m.H - b.y)) * 1.05, ms = 950 * T;
  const others = g.players.filter(p => p.status === 'active' && p.i !== from && p.i !== to);
  if (T) {
    for (const [delay, a, c] of [[0, 1, '#d5f3ff'], [130, .7, '#8fdcff'], [280, .45, '#5fb8f0']]) M.cast?.({ k: 'ring', x: b.x, y: b.y, w: R * 2.25, s0: 0, s1: 1, pow: 1.7, life: ms / T, delay, c, a, in: 0, out: .45 });
    M.spray(26, { k: 'smoke', x: b.x, y: b.y, size: [150, 330], speed: [250, 1250], drag: 1.6, s0: .4, s1: 1.5, life: [900, 1700], c: '#e4f6ff', c2: '#5f93b5', a: .4, in: .1, out: .6 });
    M.spray(44, { k: 'shard', x: b.x, y: b.y, size: [6, 20], speed: [250, 1500], drag: 1.2, spin: 8, life: [600, 1300], c: '#f2fbff', c2: '#6fb2d8', in: 0, out: .4 });
    for (let k = 0; k < 16; k++) {
      const t = Math.random() * Math.PI * 2, far = R * (0.25 + Math.random() * 0.75), size = 9 + Math.random() * 20;
      const s = effect(FLAKE, ms * 1.5, { x: b.x, y: b.y, size });
      s.animate({ transform: ['translate(0,0) rotate(0deg)', `translate(${Math.cos(t) * far}px,${Math.sin(t) * far}px) rotate(${Math.random() * 500 - 250}deg)`], opacity: [1, 0] }, { duration: ms * (0.8 + Math.random() * 0.6), easing: 'cubic-bezier(.1,.6,.4,1)', fill: 'both' });
    }
  }
  for (const p of others) {
    const s = handSpot(p.i), reach = Math.hypot(s.x - b.x, s.y - b.y) / R;
    setTimeout(() => { if (g === game && g.duel && !g.duel.final && p.i !== g.duel.a && p.i !== g.duel.b) { iced.add(p.i); layout(); } }, ms * reach * 0.8);
  }
}
const FLAKE = `<svg class="flake" viewBox="-12 -12 24 24"><path d="${[0, 60, 120].map(a => { const p = (r, t) => { const q = (a + t) * Math.PI / 180; return (r * Math.cos(q)).toFixed(1) + ' ' + (r * Math.sin(q)).toFixed(1); }; return `M${p(-11, 0)}L${p(11, 0)}M${p(10, 24)}L${p(6, 0)}L${p(10, -24)}M${p(-10, 24)}L${p(-6, 0)}L${p(-10, -24)}`; }).join('')}"/></svg>`;

/* A block of ice around a player: jagged outline, facets, and icicles underneath. */
function coverInIce(i, box) {
  let e = $('ice' + i);
  if (!box) {
    if (!e) return;
    sfx('thaw', { pan: panOf(parseFloat(e.style.left)) });
    e.id = '';
    { const w = parseFloat(e.style.width), h = parseFloat(e.style.height), x = parseFloat(e.style.left), y = parseFloat(e.style.top); M.shards(x, y, 30, '#f2fbff', '#6fb2d8', { dx: w * .45, dy: h * .45, speed: [90, 520] }); M.spray(6, { k: 'smoke', x, y, dx: w * .4, dy: h * .3, size: [80, 160], speed: [20, 90], up: 40, s1: 1.4, life: [600, 1100], c: '#e4f6ff', c2: '#6f9db8', a: .35 }); }
    animate(e, { opacity: [1, 0], translate: ['-50% -50%', '-50% calc(-50% + 26px)'], filter: ['blur(0)', 'blur(3px)'] }, 600);
    setTimeout(() => e.remove(), 620);
    return;
  }
  const { x, y, w, h } = box, key = Math.round(w) + 'x' + Math.round(h);
  if (!e) {
    e = document.createElement('div');
    e.id = 'ice' + i;
    e.className = i ? 'ice' : 'ice own';
    sfx('freeze', { pan: panOf(x) });
    $('frost').append(e);
    M.flash(x, y, Math.max(w, h) * 1.5, '#bfeaff', { life: 420 });  M.shards(x, y, 14, '#f2fbff', '#6fb2d8', { dx: w * .45, dy: h * .4, speed: [60, 380] });
    if (!calm.matches) animate(e, { opacity: [0, 1, 1], scale: [1.18, 0.98, 1], filter: ['brightness(3)', 'brightness(1.6)', 'brightness(1)'] }, 420);
  }
  e.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
  if (e.dataset.key === key) return;
  e.dataset.key = key;
  let r = i * 77 + 13;
  const rnd = (a, b) => { r = (r * 9301 + 49297) % 233280; return a + r / 233280 * (b - a); }, P = (a, b) => a.toFixed(1) + ' ' + b.toFixed(1);
  const edge = [], nx = Math.max(4, Math.round(w / 34)), ny = Math.max(3, Math.round(h / 34));
  for (let k = 0; k < nx; k++) edge.push([w * k / nx + rnd(-4, 8), rnd(-7, 6)]);
  for (let k = 0; k < ny; k++) edge.push([w + rnd(-6, 7), h * k / ny + rnd(-4, 8)]);
  for (let k = 0; k < nx; k++) edge.push([w - w * k / nx + rnd(-8, 4), h + rnd(-5, 5)]);
  for (let k = 0; k < ny; k++) edge.push([rnd(-7, 6), h - h * k / ny + rnd(-8, 4)]);
  const facets = edge.map((p, k) => { const q = edge[(k + 1) % edge.length], deep = rnd(12, 30), to = [p[0] + Math.sign(w / 2 - p[0]) * Math.min(deep, w * .3), p[1] + Math.sign(h / 2 - p[1]) * Math.min(deep, h * .3)]; return `<path d="M${P(...p)}L${P(...q)}L${P(...to)}Z" opacity="${rnd(.25, .85).toFixed(2)}"/>`; }).join('');
  let drops = '';
  if (i) for (let k = 0; k < nx * 1.4; k++) { const cx = rnd(6, w - 6), t = rnd(3, 6); drops += `<path class="drop" d="M${P(cx - t, h - 3)}L${P(cx + t, h - 3)}L${P(cx + rnd(-1, 1), h + rnd(10, 30))}Z"/>`; }
  const cracks = Array.from({ length: 5 }, () => { let a = rnd(.1, .9) * w, b = rnd(.1, .9) * h, d = 'M' + P(a, b); for (let k = 0; k < 3; k++) d += 'L' + P(a += rnd(-22, 22), b += rnd(-20, 20)); return d; }).join('');
  e.innerHTML = `<svg viewBox="0 0 ${w} ${h}">${drops}<path class="block" d="M${edge.map(p => P(...p)).join('L')}Z"/><g class="facets">${facets}</g><path class="cracks" d="${cracks}"/></svg>`;
}

let thrownLast = { n: 0, count: 0, laid: 0, chained: false };         // what was played last, how many of those cards are the player's own, and whether the starter card counted with it
/* Where the lightning from the store comes from, and the 6 it strikes (effects.js): the card on top of the pile in play. */
function landings(p) {
  const m = metrics(), s = handSpot(p), pile = game.pile(), top = pile.cards.at(-1), e = top && els.get(top.id), r = e?.getBoundingClientRect(), at = $('spot-pile' + game.active).style;
  return { from: { x: s.x, y: p === 0 ? fan.top - 4 : s.y }, card: r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : { x: parseFloat(at.left), y: parseFloat(at.top), w: m.pw, h: m.ph }, el: () => e?.firstChild };
}
/* 6, and 8 in a duel: a circle closes around the middle of the table. */
function againCircle() {
  const m = metrics(), T = Math.max(0.6, speed), size = Math.min(m.phone ? 190 : 270, m.W * 0.5);
  const e = effect('<svg class="again" viewBox="-50 -50 100 100"><circle class="disc" r="46"/><circle class="ring" r="39" pathLength="1" transform="rotate(-90)"/><path d="M-1-50 16-39-1-28Z"/></svg><p>Play again</p>', 1200 * T, { x: m.W / 2, y: m.cy, size });
  sfx('again', { ms: 620 * T });
  M.aura(m.W / 2, m.cy, size * 1.62, GOLD, { life: 1150, a: .7 }); M.cast?.({ k: 'fan', x: m.W / 2, y: m.cy, w: size * 2.3, life: 1150, c: GOLD, c2: '#a9702c', a: .8, in: .05, out: .35 }); setTimeout(() => M.leaves(m.W / 2, m.cy, 14, GOLD, { speed: [160, 520] }), 610 * T);
  animate(e, { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.72, 1] }, 1150 * T);
  if (calm.matches) return;
  animate(e, { scale: [0.7, 1, 1, 1.18], offset: [0, 0.2, 0.72, 1] }, 1150 * T);
  animate(e.querySelector('.ring'), { strokeDashoffset: [1, 0.07] }, 620 * T, { easing: 'cubic-bezier(.4,0,.2,1)' });
  animate(e.querySelector('path'), { transform: ['rotate(0deg)', 'rotate(335deg)'] }, 620 * T, { easing: 'cubic-bezier(.4,0,.2,1)' });
}

/* 8: a crossed-out circle lands on the player who is skipped. */
function skipSign(i, nth = 0) {      // nth: how many were skipped before this one
  const T = Math.max(0.6, speed), e = effect('<svg class="skip" viewBox="-50 -50 100 100"><defs><linearGradient id="stop" gradientUnits="userSpaceOnUse" x1="0" y1="-45" x2="0" y2="45"><stop offset="0" stop-color="#ff9a92"/><stop offset=".5" stop-color="#ff2f4a"/><stop offset="1" stop-color="#8e0f24"/></linearGradient></defs><circle class="disc" r="41"/><circle class="thin" r="46"/><circle class="thin" r="34.500"/><circle class="ring" r="40"/><path class="bar" pathLength="1" d="M-28-28 28 28"/></svg>', 1250 * T, handSpot(i));
  sfx('skip', { pan: panTo(i), ms: 230 * T, nth });
  animate(e, { opacity: [0, 1, 1, 0], offset: [0, 0.12, 0.78, 1] }, 1200 * T);
  if (calm.matches) return;
  animate(e, { scale: [1.9, 0.92, 1, 1], offset: [0, 0.16, 0.26, 1] }, 1200 * T);
  animate(e.querySelector('.bar'), { strokeDashoffset: [1, 0] }, 220 * T, { delay: 230 * T });
  const at = handSpot(i), g = game;
  setTimeout(() => { if (g !== game) return; M.flash(at.x, at.y, at.size * 1.8, '#ff3b4e', { a: .5 }); M.land(at.x, at.y, at.size); M.cast?.({ k: 'diamond', x: at.x, y: at.y, w: at.size * 2.1, s0: 1.3, s1: 1, life: 800, c: '#ff5a66', c2: GOLD, in: 0, out: .5 }); quake(4 + 1.5 * Math.min(4, nth), 260); }, 190 * T);
  setTimeout(() => { if (g === game) M.cast?.({ k: 'spark', x: at.x, y: at.y, w: at.size * 1.7, h: at.size * .3, rot: Math.PI / 4, life: 260, c: '#ffd0c8', c2: '#ff2f4a', in: 0, out: .8 }); }, 400 * T);
}

/* The colour spreads over the table like a drop landing in a pond: its edge is a wave, one
   ring runs ahead of it and smaller ones follow. */
function ripple(suit, m, T) {
  const x = m.W / 2, y = m.cy, R = Math.hypot(x, Math.max(y, m.H - y)) * 1.06;
  if (calm.matches) { animate($('tint'), { opacity: [0, 1] }, 500, { fill: 'none' }); return; }
  const spread = { easing: 'cubic-bezier(.35,.4,.6,1)' };
  animate($('tint'), { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, 1600 * T, { ...spread, fill: 'none' });
  M.wave(x, y, R, TONE[suit]);
}

/* 7: the number grows with every 7 in the chain, and hits harder each time. */
function raisePenalty() {
  const pen = act ? act.pen : $('penalty'), n = owing(), k = Math.min(6, n / 2), cards = Math.min(n, 12);
  pen.querySelector('b').textContent = '+' + n;
  pen.querySelector('span').innerHTML = Array.from({ length: cards }, (_, i) => `<i style="rotate:${((i - (cards - 1) / 2) * Math.min(16, 110 / cards)).toFixed(1)}deg"></i>`).join('');
  if (calm.matches) return;
  const T = Math.max(0.6, speed), a = 5 + 5 * k;
  pen.animate({ scale: [1, 1.35 + 0.16 * k, 0.92, 1], rotate: ['0deg', -a + 'deg', a * 0.6 + 'deg', '0deg'] }, { duration: 520 * T, easing: 'ease-out' });
  const x = parseFloat(pen.style.left), y = parseFloat(pen.style.top), size = pen.offsetWidth || 80, g = game;
  setTimeout(() => { if (g !== game) return; M.blow(x, y, size * (.75 + .14 * k), '#ff3b52', { n: 14 + 9 * k, cracks: 0, wave: !game.strike }); quake(2 + 2.4 * k, 340); if (k > 2) M.cast?.({ k: 'edge', x: innerWidth / 2, y: innerHeight / 2, w: innerWidth, h: innerHeight, life: 700, c: '#ff1f3a', a: .13 * k, in: 0, out: .9 }); }, 150 * T);
}

/* 10: the turn token is tossed and turns over once (or not at all, when two 10s cancel each other out), lands leaning on its rim, and then rolls
   round on that rim like a coin that has not fallen flat yet: the lower it leans, the faster it
   goes round, until it lies still. It rolls the way play now goes. Nobody waits for it: the game
   goes on at once, and another 10 picks the coin up from wherever it is. */
let coinAngle = 0, tossed = 0;
function spinCoin(times) {
  const token = act ? act.token : $('token'), coin = token.firstChild, shade = token.querySelector('.shade'), T = Math.max(0.6, speed), nth = ++tossed;
  const from = coinAngle, turn = times % 2 ? 180 : 0, end = from + turn;
  coinAngle = end % 360;
  shownDir = game.dir;
  sfx('coin', { toss: 440 * T, roll: 800 * T });
  { const m = metrics(), x = m.W / 2, y = m.cy, w = token.clientWidth, c = game.dir > 0 ? '#9be36a' : '#ff6f78', g = game; M.flash(x, y, w * 1.7, GOLD, { a: .6 }); M.cast?.({ k: 'fan', x, y, w: w * 2.6, life: 900, c, c2: GOLD, a: .8, in: .05, out: .45 }); setTimeout(() => { if (g !== game) return; M.land(x, y, w * 1.1);  M.sparks(x, y + w * .2, 20, GOLD, { speed: [120, 560] }); quake(3, 200); }, 440 * T); }
  if (!calm.matches) {
    const R = token.clientWidth / 2, rad = Math.PI / 180, lean = 52, toss = 440 * T, roll = 800 * T, way = game.dir > 0 ? -1 : 1, f = v => v.toFixed(3);
    const pose = (z, phi, tilt, spin, y) => `perspective(500px) translateZ(${f(z)}px) rotate3d(${f(Math.sin(phi))}, ${f(Math.cos(phi))}, 0, ${f(-tilt)}deg) rotateZ(${f(spin)}deg) rotateY(${f(y)}deg)`;
    const below = (z, phi, tilt) => `translate(${f(z * .22)}px, ${f(z * .42)}px) rotate(${f(-phi)}rad) scale(${f(Math.max(.12, Math.abs(Math.cos(tilt * rad))) * (1 + z / 500))}, ${f(1 + z / 500)})`;
    const move = [], dark = [], up = R * Math.sin(lean * rad), whole = toss + roll;

    // The toss: up, over once, and down on the rim.
    for (let i = 0; i <= 30; i++) {
      const u = i / 30, z = up * u + 190 * 4 * u * (1 - u), y = (turn - lean) * u;
      move.push({ offset: u * toss / whole, transform: pose(z, 0, 0, 0, from + y) });
      dark.push({ offset: u * toss / whole, transform: below(z, 0, y), opacity: .55 * Math.min(1, u * 5) * (1 - z / 420) });
    }
    // The roll: worked out step by step first, so that the token ends up the right way round.
    const steps = 60, path = [];
    let phi = 0, spin = 0;
    for (let i = 1; i <= steps; i++) {
      const tilt = lean * (1 - i / steps) ** .8, rate = Math.min(7.5, 2.1 / Math.sqrt(Math.max(.02, Math.sin(tilt * rad) / Math.sin(lean * rad))));      // rounds a second
      const d = rate * 2 * Math.PI * roll / T / 1000 / steps;
      phi += d; spin += d * (1 - Math.cos(tilt * rad));
      path.push({ tilt, phi, spin });
    }
    path.forEach((p, i) => {
      const offset = Math.min(1, (toss + roll * (i + 1) / steps) / whole), z = R * Math.sin(p.tilt * rad);
      move.push({ offset, transform: pose(z, p.phi * way, p.tilt, -way * 360 * p.spin / spin, end) });
      dark.push({ offset, transform: below(z, p.phi * way, p.tilt), opacity: .55 * Math.min(1, p.tilt / 9) });
    });
    const old = [coin, shade].map(e => e.getAnimations());
    if (old[0].length) {        // still rolling from the last 10: go on from there
      const a = getComputedStyle(coin).transform, b = getComputedStyle(shade), c = b.transform, o = +b.opacity;
      move.splice(0, 4, { offset: 0, transform: a });
      dark.splice(0, 4, { offset: 0, transform: c, opacity: o });
      old.flat().forEach(x => x.cancel());
    }
    token.classList.add('rolling');
    coin.animate(move, whole).onfinish = () => { if (nth === tossed) token.classList.remove('rolling'); };
    shade.animate(dark, whole);
  }
  coin.style.transform = `perspective(500px) rotateY(${coinAngle}deg)`;
}

/* 5: the card burns away from the bottom up, its embers drift to the discard pile, and
   there the card rises from them again. */
const glow = (r, g, b) => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = 64;
  const f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, `rgba(${r},${g},${b},1)`); f.addColorStop(.35, `rgba(${r},${g},${b},.55)`); f.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = f; x.fillRect(0, 0, 64, 64);
  return c;
};
async function burn(cards, fire_ = FX.five.standard) {      // fire_: the colours of the fire
  if (calm.matches) sfx('scorch', { ms: 600 });
  if (calm.matches) return move(cards, { each: 90 });
  if (fire_.run) return vanish(cards, fire_);
  const g = game, m = metrics(), T = Math.max(0.6, speed);
  const BURN = 640 * T, DRIFT = 400 * T, RISE = 430 * T, GAP = 90 * T, to = centre('discard');
  const jobs = cards.map((c, i) => {
    const e = els.get(c.id);
    e.style.transform = getComputedStyle(e).transform;       // hold it exactly where it is
    e.style.transition = e.firstChild.style.transition = 'none';
    e.style.pointerEvents = 'none';
    burning.add(c.id);
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2;
    sfx('scorch', { ms: BURN, pan: panOf(x) }, i * GAP); sfx('revive', { ms: RISE, pan: panOf(to.x) }, i * GAP + BURN + DRIFT * .8);
    e.style.maskImage = 'linear-gradient(#000 47%, #0000 53%)';
    e.style.maskSize = '100% 220%';
    e.animate({ maskPosition: ['0 0%', '0 100%'], filter: ['brightness(1)', fire_.filter, 'brightness(.5)'] }, { duration: BURN, delay: i * GAP, fill: 'both' });
    M.flash(x, r.bottom, r.width * 2.4, fire_.flash, { delay: i * GAP / T, life: 420 });
    return { c, e, r, x, start: i * GAP, drift: false, lit: 0 };
  });
  buttons();
  const t0 = performance.now(), total = (cards.length - 1) * GAP + BURN + DRIFT * .8 + RISE;
  requestAnimationFrame(function frame(now) {
    if (g !== game) return;
    for (const j of jobs) {
      const q = (now - t0 - j.start) / BURN, z = (now - t0 - j.start - BURN - DRIFT * .8) / RISE;
      if (now - j.lit > 26) {
        j.lit = now;
        if (q > 0 && q < 1) FX.flames(fire_, j.x, j.r.bottom - q * j.r.height, j.r.width, j.r.height * .62);
        if (z > 0 && z < 1) FX.flames(fire_, to.x, to.y + m.pw / 2 - z * m.pw, m.ph, m.pw * .55, true);
      }
      if (q > .75 && !j.drift) {        // what is left drifts to the discard pile as embers
        j.drift = true;
        for (let k = 0; k < 44; k++) {
          const from = { x: between(j.r.left, j.r.right), y: between(j.r.top, j.r.bottom) }, goal = { x: to.x + between(-.4, .4) * m.ph, y: to.y + between(-.2, .5) * m.pw }, via = { x: (from.x + goal.x) / 2 + between(-110, 110), y: Math.min(from.y, goal.y) - between(20, 160) };
          M.cast?.({ k: k % 3 ? 'spark' : 'glow', from, via, goal, face: 1, w: k % 3 ? between(16, 34) : between(8, 16), h: k % 3 ? between(4, 7) : undefined, life: 400 * between(.8, 1.35), c: fire_.spark, c2: fire_.ember, in: .1, out: .2 });
        }
      }
    }
    if (now - t0 < total) requestAnimationFrame(frame);
  });
  // Each card moves unseen to the discard pile once it has burnt away, and is unveiled there.
  await Promise.all(jobs.map(async j => {
    await wait(j.start + BURN + DRIFT * .8);
    if (g !== game) return;
    burning.delete(j.c.id);
    layout();
    const mine = j.e.getAnimations().filter(a => a.effect?.getKeyframes().some(f => f.maskPosition)), side = Object.assign(j.e.style, { maskImage: 'linear-gradient(90deg, #0000 47%, #000 53%)', maskSize: '220% 100%' }),      // the card lies on its side here
      rise = j.e.animate({ maskPosition: ['0% 0', '100% 0'], filter: ['brightness(3.2) sepia(.6)', 'brightness(1)'] }, { duration: RISE, fill: 'both' });
    M.flash(to.x, to.y, m.ph * 2.2, fire_.flash, { life: 500 }); M.aura(to.x, to.y, m.ph * 1.9, fire_.flash, { life: 900 });
    await wait(RISE + 40);
    if (g !== game) return;
    for (const a of [...mine, rise]) a.cancel();
    M.cast?.({ k: 'frame', x: to.x, y: to.y, w: m.ph + 16, h: m.pw + 16, s1: 1.12, life: 800, c: '#ffc35c', in: 0, out: .5 }); M.motes(to.x, to.y, 16, '#ffcf70', { dx: m.ph / 2, dy: m.pw / 2 }); M.land(to.x, to.y, m.ph * .8);
    j.e.style.maskImage = j.e.style.maskSize = j.e.style.pointerEvents = '';
    j.e.style.transition = j.e.firstChild.style.transition = '';
  }));
  if (g === game) layout();
}

/* The same with an effect from the store that does not burn (vanish.js): it paints the cards itself until they lie there. */
async function vanish(cards, how) {
  const g = game, m = metrics(), T = Math.max(.6, speed), pile = centre('discard');
  const list = cards.map((c, i) => {
    const e = els.get(c.id), t = new DOMMatrix(getComputedStyle(e).transform), s = Math.hypot(t.a, t.b);
    e.style.transform = getComputedStyle(e).transform; e.style.transition = e.firstChild.style.transition = 'none'; e.style.pointerEvents = 'none'; e.style.opacity = 0;
    burning.add(c.id);
    return { pic: e.querySelector('img'), at: i * 100 * T, from: { x: t.e + m.w / 2, y: t.f + m.h / 2, w: m.w * s, h: m.h * s, rot: Math.atan2(t.b, t.a) * 180 / Math.PI }, to: { x: pile.x, y: pile.y, w: m.pw, h: m.ph, rot: 90 }, done() {
      e.style.opacity = e.style.pointerEvents = ''; if (g !== game) return;
      burning.delete(c.id); layout(); void e.offsetWidth; e.style.transition = e.firstChild.style.transition = '';
      M.land(pile.x, pile.y, m.ph * .8); sfx('place', { vol: .7, pan: panOf(pile.x) });
    } };
  });
  buttons();
  await how.run(list, () => g === game && !g.dead);
  if (g === game) layout();
}

/* 9: the whole hand goes up in smoke, from the bottom of the cards to the top. Then the cards
   drop onto the discard pile one by one, while the new hand is already being dealt. */
const stacking = new Map();      // cards still on their way to the discard pile, with what puts them down at once
const settleStack = (cards = [...stacking.keys()].map(id => ({ id }))) => { for (const c of cards) stacking.get(c.id)?.(); };
let puffs = null;
async function smoke(cards) {
  if (calm.matches) sfx('smoke', { ms: 700 });
  if (calm.matches) return move(cards, { each: 40 });
  const g = game, m = metrics(), T = Math.max(0.6, speed), rnd = between;
  const FADE = 760 * T, GAP = Math.min(28, 260 / cards.length) * T, DROP = 230 * T, EACH = Math.min(85, 760 / cards.length) * T;
  const jobs = cards.map((c, i) => {
    const e = els.get(c.id);
    e.style.transform = getComputedStyle(e).transform;
    e.style.transition = e.firstChild.style.transition = 'none';
    e.style.pointerEvents = 'none';
    burning.add(c.id);
    const r = e.getBoundingClientRect();
    e.style.maskImage = 'linear-gradient(#000 40%, #0000 61%)';
    e.style.maskSize = '100% 260%';
    const fade = e.animate({ maskPosition: ['0 0%', '0 100%'] }, { duration: FADE, delay: i * GAP, fill: 'both' });
    stacking.set(c.id, () => {
      stacking.delete(c.id);
      burning.delete(c.id);
      flying.delete(c.id);
      fade.cancel();
      e.style.maskImage = e.style.maskSize = e.style.pointerEvents = e.style.transition = e.firstChild.style.transition = '';
    });
    return { c, e, r, start: i * GAP };
  });
  buttons();
  const total = (cards.length - 1) * GAP + FADE, t0 = performance.now(), share = Math.min(1, 9 / cards.length), pile = panOf(parseFloat($('spot-discard').style.left));
  sfx('smoke', { ms: total, pan: panOf(jobs[0].r.x + jobs[0].r.width / 2) }); sfx('stack', { n: cards.length, gap: EACH, pan: pile }, total * .94 + DROP);
  let last = t0;
  const heart = { x: rnd(0, 0) + jobs.reduce((a, j) => a + j.r.x + j.r.width / 2, 0) / jobs.length, y: jobs[0].r.y + jobs[0].r.height / 2 };
  M.aura(heart.x, heart.y, jobs[0].r.height * 2.4, '#e8d2a4', { life: 1100, a: .7 });
  requestAnimationFrame(function frame(now) {
    if (g !== game) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    for (const { r, start } of jobs) {
      const q = (now - t0 - start) / FADE, y = 1.31 - 1.6 * q;      // height at which the card is just turning to smoke
      if (q < 0 || y < -.1 || y > 1.05) continue;
      for (let k = Math.floor(30 * share * dt + Math.random()); k > 0; k--)
        M.cast?.({ k: 'smoke', x: rnd(r.left, r.right), y: r.top + r.height * (y + rnd(-.1, .06)), vx: rnd(-34, 34), vy: rnd(-1.1, -.35) * r.height, drag: .9, w: Math.max(r.width, 40) * rnd(.9, 1.5), s0: .45, s1: 1.7, life: rnd(700, 1300), c: '#d3c4e2', c2: '#2a1c38', a: .62, spin: rnd(-.8, .8), in: .14, out: .6 });
      if (Math.random() < 16 * share * dt) M.cast?.({ k: 'glow', x: rnd(r.left, r.right), y: r.top + r.height * y, w: rnd(6, 13), vx: rnd(-30, 30), vy: rnd(-130, -40), life: rnd(500, 1100), c: '#c79bff', in: .1, out: .6 });
    }
    if (now - t0 < total) requestAnimationFrame(frame);
  });
  await wait(total * .94);
  if (g !== game) return;
  // The rest runs on its own, so that the new cards can come in meanwhile.
  jobs.forEach(({ c, e }, i) => setTimeout(() => {
    if (g !== game || !stacking.has(c.id)) return;
    const down = stacking.get(c.id);
    burning.delete(c.id);
    flying.set(c.id, 1);
    e.style.maskImage = e.style.maskSize = '';
    layout();
    const at = e.style.transform, tilt = rnd(-26, 26);
    e.animate({ transform: [`translate(${rnd(-50, 50)}px, ${-m.ph * 1.15}px) ${at} rotate(${tilt}deg) scale(1.25)`, at], opacity: [0, 1, 1], offset: [0, .35, 1] }, { duration: DROP, easing: 'cubic-bezier(.5,0,.9,.6)' });
    setTimeout(() => {
      if (g !== game || !stacking.has(c.id)) return;
      down();
      layout();
      $('spot-discard').animate({ scale: [1.07, 1] }, 130 * T);
      const at = centre('discard'); M.land(at.x, at.y, m.ph * .8); if (i === jobs.length - 1) M.cast?.({ k: 'sheen', x: at.x, y: at.y, w: m.ph, h: m.pw, life: 620, c: GOLD, in: 0, out: .1 });
    }, DROP);
  }, i * EACH));
}
/* Battle Royale: whoever is eliminated drops everything. The cards burst out of the hand and fall all around them, lie there for a
   moment, are lifted off the table, and are then pulled over to the player who did it, faster and faster. */
async function plunder(p, loot, zeros, duelled, cut) {
  const g = game, m = metrics(), T = Math.max(.6, speed), k = m.phone ? .62 : 1, d = shotDown; shotDown = null;
  if (duelled) d.knocked.forEach(a => { try { a.commitStyles(); } catch { /* not on screen */ } });
  const own = hold(loot.cards); if (duelled) d.knocked.forEach(a => a.cancel());
  for (const { c } of own) stream.add(c.id);
  // The blow falls on the portrait, not on the cards.
  if (duelled) await dissolve(p, [], d.wheel ? cut : () => null, { ...d, knocked: [] }); else if (zeros) await verdict(p, [], () => null, loot.to); else await cut();
  if (g !== game) return;
  const n = own.length, box = { l: Math.min(...own.map(o => o.r.left)), r: Math.max(...own.map(o => o.r.right)), t: Math.min(...own.map(o => o.r.top)), b: Math.max(...own.map(o => o.r.bottom)) }, sx = (box.l + box.r) / 2, sy = (box.t + box.b) / 2;
  const small = m.fold / m.h, lie = p === 0 ? .62 : Math.min(1, small * 1.22), seat = $('seat' + p).getBoundingClientRect(), home = p === 0 ? { x: m.W / 2, y: sy - m.h * .5 } : { x: seat.left + seat.width / 2, y: (seat.top + sy) / 2 + 10 }, z = handSpot(loot.to);
  const cw = m.w * lie, ch = m.h * lie, wide = Math.max(130 * k, Math.sqrt(n) * cw * 1.05), high = Math.max(90 * k, Math.sqrt(n) * ch * .52), GOLDEN = 2.39996;
  const FALL = 620 * T, SPREAD = Math.min(26, 420 / n) * T, REST = 420 * T, LIFT = 520 * T, GAP = Math.min(80, 1100 / n) * T, PULL = 620 * T, G0 = FALL + SPREAD * (n - 1), G1 = G0 + REST, G2 = G1 + LIFT, tone = '#ffd27a';
  const fly = own.map(({ c, e, r }, i) => {
    const a = i * GOLDEN + between(-.35, .35), q = Math.sqrt((i + .6) / n), cx = Math.max(cw * .6, Math.min(m.W - cw * .6, home.x + Math.cos(a) * wide * q)), cy = Math.max(ch * .55, Math.min(m.H - m.bar - ch * .5, home.y + Math.sin(a) * high * q));
    e.classList.remove('sel'); e.style.transition = e.firstChild.style.transition = 'none'; e.style.zIndex = 600 + i;
    return { c, e, i, x0: r.left + r.width / 2, y0: r.top + r.height / 2, s0: p === 0 ? 1 : small, x: cx, y: cy, r0: between(-14, 14), r: between(-80, 80) + (i % 2 ? 180 : 0), up: between(70, 190) * k, turns: (i % 2 ? 1 : -1) * 360, lift: between(26, 58) * k, seed: between(0, 6), px: null, landed: false, down: p !== 0, done: false };
  }).sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y));      // the nearest is pulled over first
  fly.forEach((f, j) => { f.go = G2 + j * GAP; });
  sfx('loot', { fall: FALL, spread: SPREAD * n, rest: REST, lift: LIFT, pull: PULL + GAP * (n - 1), n, pan: panOf(home.x), to: panOf(z.x) });
  M.blow(sx, sy, 110 * k, tone, { n: 16 + n, cracks: 0 }); quake(6, 300);
  const t0 = performance.now(); let lifted = false, shown = 0;
  await new Promise(done => requestAnimationFrame(function run(now) {
    if (g !== game) return done();
    const time = now - t0; let left = 0, came = false;
    if (!lifted && time > G1) {
      lifted = true;
      M.cast?.({ k: 'ring', x: home.x, y: home.y, w: wide * 2.6, h: high * 2.8, life: 700, c: tone, a: .6, in: .1, out: .8 }); M.cast?.({ k: 'glow', x: home.x, y: home.y, w: wide * 2.8, h: high * 3, life: (LIFT + GAP * n) / T + 300, c: tone, a: .5, in: .3, out: .5 });
      M.cast?.({ k: 'glow', x: z.x, y: z.y, w: 300 * k, life: (LIFT + PULL + GAP * n) / T, c: tone, a: .55, in: .5, out: .2 });
    }
    for (const f of fly) {
      if (f.done) continue; left++;
      const t = time - f.i * SPREAD; let x, y, r, s, tip = 0;
      if (t < FALL) {
        const u = Math.max(0, t / FALL), h = 4 * u * (1 - u); x = mix(f.x0, f.x, u); y = mix(f.y0, f.y, u) - f.up * h; r = mix(f.r0, f.r + f.turns * 0, u) + f.turns * (1 - (1 - u) ** 2) - f.turns; s = mix(f.s0, lie, u) * (1 + .28 * h); tip = Math.sin(u * Math.PI * 2) * 50 * (1 - u);
      } else if (time < G1) {
        if (!f.landed) { f.landed = true; M.cast?.({ k: 'smoke', x: f.x, y: f.y + ch * .3, w: 50 * k, vy: -14, life: 520, s1: 1.7, c: '#c9b79a', c2: '#3b3228', a: .28 }); if (f.i % 2) M.sparks(f.x, f.y, 2, GOLD, { speed: [30, 140] }); }
        const u = Math.min(1, (t - FALL) / (170 * T)), h = Math.sin(u * Math.PI) * (1 - u * .4); x = f.x; y = f.y - 9 * k * h; r = f.r; s = lie * (1 + .03 * h);
      } else {
        const u = Math.min(1, (time - G1) / LIFT), e = 1 - (1 - u) ** 3, w = time / 170 + f.seed; let bx = f.x + Math.cos(w) * 3 * e * k, by = f.y - f.lift * e + Math.sin(w * 1.1) * 4 * e * k; r = f.r + Math.sin(w * .9) * 7 * e; s = lie * (1 + .16 * e); tip = Math.sin(w) * 16 * e;
        if (!f.turned && !f.down && u > .3) { f.turned = f.down = true; f.e.className = 'card down'; f.e.style.zIndex = 600 + f.i; }
        const v = (time - f.go) / PULL;
        if (v >= 1) { f.done = true; left--; came = true; stream.delete(f.c.id); burning.delete(f.c.id); flying.set(f.c.id, 1); f.e.firstChild.style.translate = f.e.firstChild.style.rotate = ''; continue; }
        if (v > -.22 && v <= 0) { const q = 1 + v / .22, a = Math.atan2(z.y - by, z.x - bx); bx -= Math.cos(a) * 16 * k * Math.sin(q * Math.PI / 2); by -= Math.sin(a) * 16 * k * Math.sin(q * Math.PI / 2); f.back = [bx, by]; }      // it holds back for a moment
        if (v > 0) { const q = v * v * (1.9 * v - .9 * v * v), [fx, fy] = f.back || [bx, by], a = Math.atan2(z.y - fy, z.x - fx), bow = Math.sin(q * Math.PI) * 60 * k * (f.i % 2 ? 1 : -1); bx = mix(fx, z.x, q) - Math.sin(a) * bow; by = mix(fy, z.y, q) + Math.cos(a) * bow; const aim = a * 180 / Math.PI + 90; let near = aim - r; near -= Math.round(near / 180) * 180; r += near * soft(Math.min(1, v * 1.8)) * (loot.to === 0 ? 1 - soft((v - .7) / .3) : 1); s = mix(s, loot.to === 0 ? .92 : small, q); tip *= 1 - v; }
        x = bx; y = by;
        if (v > 0) { if (f.px !== null) M.trail(f.px, f.py, x, y, m.w * s * 1.5, tone, .09); if (Math.random() < .3) M.sparks(x, y, 1, tone, { speed: [20, 140] }); f.px = x; f.py = y; }
      }
      f.e.style.transform = `translate(${(x - m.w / 2).toFixed(1)}px,${(y - m.h / 2).toFixed(1)}px) rotate(${r.toFixed(1)}deg) scale(${s.toFixed(3)})`; f.e.firstChild.style.rotate = `1 0 0 ${tip.toFixed(1)}deg`;
    }
    if (came && (now - shown > 60 || !left)) { shown = now; layout(); for (const f of fly) if (f.done && !f.home) { f.home = true; void f.e.offsetWidth; f.e.style.transition = f.e.firstChild.style.transition = f.e.style.pointerEvents = ''; layout(); } M.sparks(z.x, z.y, 6, tone, { speed: [80, 340] }); }
    if (left) requestAnimationFrame(run); else done();
  }));
  for (const f of fly) { stream.delete(f.c.id); burning.delete(f.c.id); }
  if (g !== game) return;
  M.flash(z.x, z.y, 260 * k, tone, { a: .6 }); if (loot.to) $('seat' + loot.to).animate({ scale: [1.12, 1], filter: ['brightness(1.9)', 'brightness(1)'] }, 420 * T);
  await wait(420 * T);
  for (const f of fly) flying.delete(f.c.id);
  layout();
}
/* More cards than a player may hold. They do not fly over one by one: they leave the pile they come from as a river, exactly
   as many as there are, and wind their way across the table into the hand, which swells until it bursts (blowUp). */
const stream = new Set();         // on their way in the river: not counted in the hand yet
let flooded = null;               // the player it ran to
const overfull = p => game.players[p].hand.length > game.limitOf(game.players[p]);
async function river(p, cards, from) {
  const g = game, m = metrics(), T = Math.max(.6, speed), n = cards.length, k = m.phone ? .6 : 1, a = centre(from), z = handSpot(p), dx = z.x - a.x, dy = z.y - a.y, far = Math.hypot(dx, dy) || 1, nx = -dy / far, ny = dx / far;
  const TRAVEL = (1150 + far * .5) * T, GAP = Math.min(105 * T, 1700 * T / n), ALL = TRAVEL + GAP * (n - 1), end = p === 0 ? .86 : m.fold / m.h, start = (from === 'draw' ? m.sh : m.ph) / m.h;
  // Its bed winds like a real river: to one side, across, to the other side and into the hand. It stays on the table.
  const wide = Math.max(120 * k, Math.min(m.W * .16, far * .5)), turn = nx * (m.W / 2 - a.x) + ny * (m.H / 2 - a.y) >= 0 ? 1 : -1, edge = 60 * k, bed = [];
  const soften = (v, lo, hi) => { const c = (lo + hi) / 2, h = (hi - lo) / 2; return c + h * Math.tanh((v - c) / h * .95) / Math.tanh(.95); };      // eases off towards the edge of the table
  for (let i = 0; i <= 160; i++) {
    const q = i / 160, along = q - Math.sin(q * 4 * Math.PI) * .035, off = Math.sin(q * 2 * Math.PI) * Math.sin(q * Math.PI) ** .5 * wide * turn * (1 - .25 * q), x = a.x + dx * along + nx * off, y = a.y + dy * along + ny * off, w = Math.sin(q * Math.PI);
    bed.push([mix(x, soften(x, edge, m.W - edge), w), mix(y, soften(y, 60, m.H - m.bar - edge), w)]);
  }
  let long = 0; const sum = bed.map((b, i) => (long += i ? Math.hypot(b[0] - bed[i - 1][0], b[1] - bed[i - 1][1]) : 0));
  let seen = 0; const flow = s => { s *= long; if (sum[seen] > s) seen = 0; while (seen < sum.length - 2 && sum[seen + 1] < s) seen++; const q = (s - sum[seen]) / Math.max(.01, sum[seen + 1] - sum[seen]), b = bed[seen], c = bed[seen + 1]; return [mix(b[0], c[0], q), mix(b[1], c[1], q), Math.atan2(c[1] - b[1], c[0] - b[0])]; };
  const WATER = '#7cc8ff', drops = cards.map((c, i) => ({ c, e: els.get(c.id), t: i * GAP, i, done: false, x: null, r: from === 'draw' ? 0 : 90 }));
  for (const d of drops) { stream.add(d.c.id); burning.add(d.c.id); d.e.style.transition = d.e.firstChild.style.transition = 'none'; }
  layout();
  sfx('river', { ms: ALL, n, pan: panOf(a.x), to: panOf(z.x) });
  M.flash(a.x, a.y, m.ph * 1.5, WATER, { a: .5 });
  M.cast?.({ k: 'glow', x: z.x, y: z.y, w: 340 * k, life: ALL / T, c: WATER, a: .5, in: .7, out: .1 });
  const t0 = performance.now(); let shown = 0;
  await new Promise(done => requestAnimationFrame(function run(now) {
    if (g !== game) return done();
    let left = 0, came = false; const time = now - t0;
    for (const d of drops) {
      if (d.done) continue;
      left++;
      const u0 = (time - d.t) / TRAVEL; if (u0 < 0) continue;
      if (u0 >= 1) { d.done = true; left--; came = true; stream.delete(d.c.id); burning.delete(d.c.id); flying.set(d.c.id, 1); d.e.firstChild.style.rotate = ''; continue; }
      const u = u0 < .18 ? u0 * u0 / .36 * 1.1 : .099 + (u0 - .18) * (1 - .099) / .82, [x, y, way] = flow(u), calm1 = Math.sin(Math.PI * Math.min(1, u * 1.05)), roll = time / 210 - d.i * .62;
      // Every card rides the same waves a little later than the one in front of it.
      const sway = Math.sin(roll) * 13 * k * calm1, px = x - Math.sin(way) * sway, py = y + Math.cos(way) * sway, size = mix(start, end, u) * (1 + .13 * Math.sin(roll + 1.1) * calm1), lies = way * 180 / Math.PI + 90, r = from === 'draw' ? 0 : 90;
      let near = lies - r; near -= Math.round(near / 180) * 180;      // the shorter way round: the backs look the same both ways
      if (d.last === undefined) d.last = near; while (near - d.last > 90) near -= 180; while (near - d.last < -90) near += 180; d.last = near;
      const settle = u > .86 ? 1 - (u - .86) / .14 : 1, spin = (r + near * soft(u / .14)) * (p === 0 ? settle : 1) + Math.sin(roll * .8) * 7 * calm1;
      if (d.x === null) d.e.className = 'card down';
      d.e.style.zIndex = 640 + n - d.i; d.e.style.transform = `translate(${(px - m.w / 2).toFixed(1)}px,${(py - m.h / 2).toFixed(1)}px) rotate(${spin.toFixed(1)}deg) scale(${size.toFixed(3)})`;
      d.e.firstChild.style.rotate = `1 0 0 ${(Math.cos(roll) * 24 * calm1).toFixed(1)}deg`;
      if (d.x !== null) { if (d.i % 2 === 0) M.trail(d.x, d.y, px, py, m.w * size * 1.7, WATER, .07); if (Math.random() < .3 * k) M.sparks(px + between(-1, 1) * m.w * .4, py + between(-1, 1) * m.w * .4, 1, Math.random() < .5 ? '#e6f6ff' : GOLD, { speed: [20, 130] }); }
      d.x = px; d.y = py;
    }
    if (came && (now - shown > 60 || !left)) { shown = now; layout(); for (const d of drops) if (d.done && !d.back) { d.back = true; void d.e.offsetWidth; d.e.style.transition = d.e.firstChild.style.transition = ''; layout(); } M.sparks(z.x, z.y, 5, WATER, { speed: [80, 340] }); }
    if (left) requestAnimationFrame(run); else done();
  }));
  for (const d of drops) { stream.delete(d.c.id); burning.delete(d.c.id); }
  if (g !== game) return;
  M.wake?.(z.x - 150 * k, z.y, z.x + 150 * k, z.y, 120 * k, 1100); flooded = p;
  await wait(420 * T);
  for (const d of drops) flying.delete(d.c.id);
  layout();
}
/* The hand is too full: it overheats, faster when a river has just run into it, and ends in an explosion. What is left of it
   drifts under the draw pile as smoke. */
async function blowUp(p, cards, text) {
  const g = game, m = metrics(), T = Math.max(.6, speed), own = hold(cards), R = own.length ? own.map(o => o.r) : [$('seat' + p).getBoundingClientRect()], k = m.phone ? .66 : 1;
  const l = Math.min(...R.map(r => r.left)), r = Math.max(...R.map(r => r.right)), x = (l + r) / 2, y = (Math.min(...R.map(r => r.top)) + Math.max(...R.map(r => r.bottom))) / 2;
  const wide = r - l, size = (p === 0 ? 260 : 190) * k, side = panOf(x);
  // Too hot to hold: the cards tremble harder and harder, with light growing between them.
  const HEAT = (flooded === p ? 620 : 1050) * T; flooded = null;
  sfx('overheat', { ms: HEAT, pan: side });
  M.cast?.({ k: 'glow', x, y, w: Math.max(wide * 1.5, size * 1.6), h: size * 1.5, s0: .5, s1: 1.1, life: HEAT / T, c: '#ff7a2a', a: .85, in: .85, out: .05 });
  own.forEach(({ e }, i) => { const n = 14; e.firstChild.animate({ translate: Array.from({ length: n + 1 }, (_, j) => `${(between(-1, 1) * 6 * (j / n) ** 1.6 * k).toFixed(1)}px ${(between(-1, 1) * 6 * (j / n) ** 1.6 * k).toFixed(1)}px`) }, { duration: HEAT, fill: 'forwards' }); e.animate({ filter: ['brightness(1)', 'brightness(1.15) sepia(.4)', 'brightness(1.9) sepia(1) saturate(3) hue-rotate(-18deg)'] }, { duration: HEAT, easing: 'ease-in', fill: 'forwards' }); });
  for (let i = 0; i < 9; i++) setTimeout(() => { if (g !== game) return; const a = l + Math.random() * wide; M.sparks(a, y + between(-.2, .2) * size * .5, 5, '#ffb45e', { speed: [80, 380], c2: '#ff3b1a' }); M.cast?.({ k: 'smoke', x: a, y, w: 40 * k, vy: -70, life: 700, s1: 1.6, c: '#a88f88', c2: '#2a1a1c', a: .4 }); }, HEAT * Math.sqrt((i + 1) / 10));
  await wait(HEAT);
  if (g !== game) return;

  // The explosion: a white heart, rolling fire, and black smoke after it.
  sfx('explosion', { pan: side }); sfx('out', {}, 740 * T);
  const flash = effect('<i></i>', 380 * T); flash.className = 'glory';
  flash.style.background = `radial-gradient(circle at ${x}px ${y}px, #fff, #ffd98a 16%, #ff7a1f88 42%, #0000 72%)`;
  animate(flash, { opacity: [1, 0] }, 360 * T);
  M.blow(x, y, size * 1.15, '#ff8a2a', { n: 90, cracks: 0 }); quake(20, 800);
  M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 900, c: '#ff6a1f', a: .4, in: 0, out: .9 });
  M.cast?.({ k: 'rays', x, y, w: size * 4.4, life: 700, c: '#ffd98a', c2: '#ff6a1f', a: .8, in: 0, out: .8 });
  for (let i = 0; i < 30; i++) { const a = between(0, 6.28), v = between(60, 520) * k; M.cast?.({ k: 'smoke', add: 1, x: x + Math.cos(a) * size * .12, y: y + Math.sin(a) * size * .1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 40, drag: 3.4, w: size * between(.6, 1.05), s0: .35, s1: 1.3, life: between(650, 1150), c: '#ffb24a', c2: '#d8400e', a: 1, in: .02, out: .75, spin: between(-1.5, 1.5) }); }
  for (let i = 0; i < 20; i++) { const a = between(0, 6.28), v = between(40, 330) * k; M.cast?.({ k: 'smoke', x: x + Math.cos(a) * size * .2, y: y + Math.sin(a) * size * .16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - 60, drag: 2.2, w: size * between(.5, 1), s0: .5, s1: 1.6, life: between(1100, 1900), delay: between(260, 520), c: '#7d6a66', c2: '#120a0e', a: .6, in: .12, out: .6, spin: between(-.7, .7) }); }
  M.shards(x, y, 30, '#8a6232', '#1a100a');
  const bits = document.createElement('section'); bits.className = 'half';
  own.forEach(({ e, r }) => {
    const c = plainCopy(e), base = e.style.transform, a = Math.atan2(r.top + r.height / 2 - y + between(-40, 40), r.left + r.width / 2 - x + between(-50, 50)), d = between(190, 460) * k;
    bits.append(c);
    c.animate({ transform: [base, `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .8 + (y > m.H / 2 ? -120 : 90) * k}px) ${base} rotate(${between(-1, 1) * 420}deg) scale(.5)`], opacity: [1, 1, 0], filter: ['brightness(4) sepia(1)', 'brightness(1.2) sepia(.6)', 'brightness(.15)'] }, { duration: between(620, 980) * T, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'both' });
  });
  $('fx').append(bits);
  for (const { e } of own) e.style.visibility = 'hidden';
  $('seat' + p).animate({ translate: ['0 0', `${between(-12, 12)}px ${y > m.H / 2 ? 14 : -14}px`, '0 0'], filter: ['brightness(3)', 'brightness(1)'] }, 420 * T);
  // The rest of the hand goes to the bottom of the draw pile.
  const goal = centre('draw'), smoke = swarm();
  for (let n = 0; n < Math.min(34, own.length * 3); n++) { const a = between(0, 6.28), d = between(30, 170) * k, at = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d }; smoke.parts.push({ from: at, via: { x: at.x + (goal.x - at.x) * .3 + between(-50, 50), y: Math.min(at.y, goal.y) - between(10, 90) }, goal: { x: goal.x + between(-.35, .35) * m.pw, y: goal.y + m.ph * .5 }, life: -between(.45, .9) * T, max: between(.75, 1.1) * T, size: between(30, 60) * k, alpha: .34 }); }
  const said = wait(720 * T).then(() => g === game && text());
  layout();
  await wait(2000 * T);
  if (g !== game) return;
  bits.remove(); smoke.end(); release(own);
  await said;
}
/* Eliminated: the cards turn to smoke, from the bottom to the top, and it drifts into the draw pile.
   duel: what the shot left behind at the end of a duel (see gunshot). Then this only clears the table after it. */
async function dissolve(p, cards, cut, duel) {
  { const own = duel && worn('finish', duel.by); if (own) return finisher(own, p, cards, duel); }
  const g = game, m = metrics(), T = Math.max(0.6, speed), rnd = between, FADE = 800 * T, GAP = Math.min(30, 240 / Math.max(1, cards.length)) * T;
  // Hold the cards where they are, although they already belong to the draw pile.
  duel?.knocked.forEach(a => { try { a.commitStyles(); } catch { /* not on screen */ } });      // they stay as the bullet left them
  const own = hold(cards), seat = seatOf(p), box = own.length ? boxOf(own.map(o => o.e)) : boxOf([seat]), x = (box.l + box.r) / 2, y = (box.t + box.b) / 2, wide = box.r - box.l;
  duel?.knocked.forEach(a => a.cancel());
  const copies = document.createElement('section'); copies.className = 'half'; copies.append(...own.map(({ e }) => plainCopy(e))); $('fx').append(copies);
  for (const { e } of own) e.style.visibility = 'hidden';
  duel?.things.forEach((e, i) => animate(e, { opacity: [1, 0] }, i ? 700 * T : 260 * T));      // the hole, and later the cartridges
  sfx('smoke', { ms: FADE + 300 * T, pan: panTo(p) }); sfx('out', duel ? { vol: .6 } : {}, 40 * T);
  if (duel) { if (!act && !duel.wheel) TrinitySound?.music?.(afterShot(g) || 'rest'); }
  else {
    quake(6, 320); seat.animate({ filter: ['brightness(2.2)', 'brightness(1)'] }, 320 * T);
    M.flash(x, y, wide * 1.6, '#ff5a4a', { life: 300 }); M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 700, c: '#ff1f3a', a: p === 0 ? .8 : .4, in: 0, out: .9 });
  }

  const to = centre('draw'), total = Math.max(0, cards.length - 1) * GAP + FADE, share = Math.min(1, 9 / Math.max(1, cards.length)), t0 = performance.now(), text = cut();
  let last = t0, done = false;
  layout();
  [...copies.children].forEach((k, i) => {
    k.style.maskImage = 'linear-gradient(#000 40%, #0000 61%)'; k.style.maskSize = '100% 260%';
    k.animate({ maskPosition: ['0 0%', '0 100%'] }, { duration: FADE, delay: i * GAP, fill: 'both' });
  });
  requestAnimationFrame(function frame(now) {
    if (g !== game || done) return;
    const dt = Math.min(.05, Math.max(0, now - last) / 1000);
    last = now;
    own.forEach(({ r }, i) => {
      const q = (now - t0 - i * GAP) / FADE, h = 1.31 - 1.6 * q;
      if (!(q >= 0) || h < -.1 || h > 1.05) return;
      for (let k = Math.floor(34 * share * dt + Math.random()); k > 0; k--) {
        const from = { x: rnd(r.left, r.right), y: r.top + r.height * (h + rnd(-.1, .06)) };
        M.cast?.({ k: 'smoke', from, via: { x: from.x + (to.x - from.x) * rnd(.1, .4) + rnd(-50, 50), y: Math.min(from.y, to.y) - rnd(30, 150) }, goal: { x: to.x + rnd(-.3, .3) * m.pw, y: to.y + rnd(-.3, .3) * m.ph }, w: Math.max(r.width, 40) * rnd(.9, 1.5), s0: .5, s1: 1.2, life: rnd(850, 1350), c: '#c9a9b4', c2: '#2b0f1a', a: .55, spin: rnd(-1, 1), in: .15, out: .3 });
      }
    });
    requestAnimationFrame(frame);
  });
  await wait(own.length ? total + 620 * T : 300 * T);
  if (g !== game) return;
  done = true; copies.remove();
  duel?.things.forEach(e => e.remove());
  if (duel) for (const { e } of own) e.firstChild.style.translate = e.firstChild.style.rotate = '';
  release(own);
  await text;
}
/* The numbers, 0 and 6, that you hold enough of for the bonus: every suit in the classic rules, any four in Battle Royale, one fewer with Exodia Prep. */
function quads() {
  const p = me(), got = new Set(); if (!p || p.status !== 'active') return got;
  for (const n of [0, 6]) {
    const list = p.hand.filter(c => c.n === n), need = game.quad(p), mine = game.turn === p.i; if (!list.length || mine && (game.turnSuits?.[n]?.size || 0) >= need) continue;
    if ((mine ? game.suitsWith(n, list) : new Set(list.map(c => game.key(c)))).size >= need) got.add(n);
  }
  return got;
}
/* ---------- the two four-suit bonuses ---------- */
/* A cloud of specks. A speck flies free, or along a curve when it has a goal; `kind` is light or puff. */
function swarm() {
  const parts = { push(v) {
    const light = v.light, life = v.max * 1000, delay = Math.max(0, -(v.life || 0) * 1000), way = v.goal ? { from: v.from, via: v.via, goal: v.goal } : { x: v.x, y: v.y, vx: v.vx || 0, vy: v.vy || 0, drag: v.drag || 0, fall: v.fall || 0 };
    if (light) M.cast?.({ raw: 1, k: 'spark', ...way, face: 1, w: v.goal ? v.size * 3 : v.size * .55, h: v.goal ? v.size * .5 : undefined, stretch: v.goal ? 0 : .055, life, delay, c: v.c || GOLD, c2: '#ff7a1f', in: 0, out: .5 });
    else M.cast?.({ raw: 1, k: 'smoke', ...way, w: v.size * 1.7, s0: .6, s1: 1 + (v.grow || .3), life, delay, c: v.c || '#b9a9bf', c2: v.c2 || '#1d1220', a: (v.alpha || .3) * 1.7, in: .12, out: .6, spin: between(-1, 1) });
  } };
  return { parts, end() {} };
}
const between = (a, b) => a + Math.random() * (b - a);
const smooth = q => (q = Math.max(0, Math.min(1, q)), q * q * (3 - 2 * q));

/* All four 6s. The player gathers light until a sun stands over their cards, a solar beam
   breaks out of it across the table, and then the sun bursts: golden waves roll out from that
   player over everything. What is left is a crown in the middle: Exodia Win. */
const CROWN = '<svg viewBox="-110 -92 220 160"><defs><linearGradient id="crown" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".35" stop-color="#ffd76a"/><stop offset=".7" stop-color="#e09a2b"/><stop offset="1" stop-color="#9a5a14"/></linearGradient><linearGradient id="band" x2="0" y2="1"><stop offset="0" stop-color="#fff1bd"/><stop offset=".5" stop-color="#e8a838"/><stop offset="1" stop-color="#8a4d10"/></linearGradient></defs><path fill="#7a4310" d="M-74 30Q0 6 74 30L70 44Q0 20-70 44Z"/><path fill="url(#crown)" stroke="#7a4310" stroke-width="2.500" stroke-linejoin="round" d="M-78 40-100-36-52 0-34-62-14-6 0-80 14-6 34-62 52 0 100-36 78 40Q0 62-78 40Z"/><path fill="#fff8dc" opacity=".55" d="M-74 32-93-24-50 8-34-46-12 2 0-62 4 2-6 10-30 2-48 18-78-4-66 36Z"/><path fill="url(#band)" stroke="#7a4310" stroke-width="2.500" d="M-80 38Q0 62 80 38L77 58Q0 82-77 58Z" transform="translate(0-6)"/><g stroke="#7a4310" stroke-width="2"><circle cx="-100" cy="-40" r="8" fill="#ffe9a8"/><circle cx="-34" cy="-68" r="8" fill="#ffe9a8"/><circle cx="34" cy="-68" r="8" fill="#ffe9a8"/><circle cx="100" cy="-40" r="8" fill="#ffe9a8"/><path fill="#fff3c4" d="M0-104 11-90 0-74-11-90Z"/><path fill="#ff9a3d" d="M-52 41-43 49-52 58-61 50Z"/><path fill="#58c8ff" d="M-18 47-8 56-18 65-28 56Z"/><path fill="#5fe07c" d="M18 47 28 56 18 65 8 56Z"/><path fill="#ff5a6a" d="M52 41 61 50 52 58 43 49Z"/></g></svg>';
/* The holy wave: it breaks out of the winner's hand and runs over the whole table, pillars of light rise where it
   passes, and behind it the ground is left cracked and full of light. One beat later a second wave follows, and no more
   than that: two pulses (the user's wish). Then the light rests. It lies under the
   cards, on the table itself, until the next game; if the others play on, it calms down and goes out by itself. */
let holy = null;
function calmGround(ms = 0) { const e = holy; holy = null; if (!e) return; if (!ms) return e.remove(); animate(e, { opacity: [getComputedStyle(e).opacity, 0] }, ms); setTimeout(() => e.remove(), ms); }
function holyWave(src, m, T, far, WAVE) {
  const g = game, k = m.phone ? .62 : 1, e = document.createElement('div'), f = v => v.toFixed(1), reach = q => far * (1 - (1 - q) ** 1.9), BEAT = 1500 * T; calmGround();
  // Cracks from the winner's hand to the edges, each with a few arms.
  let main = '', arms = '';
  const crack = (x, y, a, long, step, wild) => { let d = `M${f(x)} ${f(y)}`; for (let gone = 0; gone < long; gone += step) { const v = a + between(-wild, wild), l = step * between(.7, 1.3); x += Math.cos(v) * l; y += Math.sin(v) * l; d += `L${f(x)} ${f(y)}`; if (wild < .7 && x > -40 && x < m.W + 40 && y > -40 && y < m.H + 40 && Math.random() < .42) arms += crack(x, y, a + (Math.random() < .5 ? 1 : -1) * between(.5, 1.1), between(60, 190) * k, 26 * k, .75); } return d; };
  for (let i = 0, n = m.phone ? 13 : 19; i < n; i++) main += crack(src.x, src.y, (i + between(-.3, .3)) / n * Math.PI * 2, far, 58 * k, .42);
  const line = (d, w, c, a) => `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${a}"/>`;
  e.id = 'holy'; e.setAttribute('aria-hidden', 'true'); e.style.cssText = `--x:${f(src.x)}px;--y:${f(src.y)}px;--beat:${BEAT}ms;--far:${f(far * 2)}px`;
  e.innerHTML = `<div class="lit"></div><svg width="${m.W}" height="${m.H}">${line(main, 17 * k, '#ff9a2e', .16)}${line(main, 8 * k, '#ffc85a', .3)}${line(main, 2.4, '#fff6d6', .95)}${line(arms, 7 * k, '#ffb545', .2)}${line(arms, 1.5, '#ffe9b0', .85)}</svg><b></b>`;
  $('waves').before(e); holy = e;      // under the isle's sky, when the ground breaks away
  e.animate({ clipPath: Array.from({ length: 13 }, (_, i) => `circle(${f(reach(i / 12))}px at ${f(src.x)}px ${f(src.y)}px)`) }, { duration: WAVE, fill: 'both', easing: 'linear' });
  // The front itself: white and gold, with a pattern of fans behind it.
  const life = WAVE / T; for (const [w, c, a, late] of [[2.3, '#ffffff', 1, 0], [2.24, '#ffe9ad', .9, 60], [2.1, GOLD, .7, 170]]) M.cast?.({ k: 'ring', x: src.x, y: src.y, w: far * w, s0: 0, s1: 1, pow: 1.9, life: life + 80, delay: late, c, a, in: 0, out: .3 });
  M.cast?.({ k: 'scales', x: src.x, y: src.y, w: far * 2.1, life: 2300, c: '#fff0c0', c2: GOLD, a: .5, in: 0, out: .4 });
  // Pillars of light where the front has got to, and white feathers of light in the air above it.
  for (const q of [.16, .32, .5, .7]) { const r = reach(q), n = Math.round((m.phone ? 7 : 11) * (.7 + q)); for (let i = 0; i < n; i++) { const a = (i + between(-.35, .35)) / n * Math.PI * 2, x = src.x + Math.cos(a) * r, y = src.y + Math.sin(a) * r; if (x < -20 || x > m.W + 20 || y < 0 || y > m.H + 60) continue; const up = between(190, 380) * k, late = q * life + between(0, 90);
    M.cast?.({ k: 'beam', x, y: y - up / 2, w: up, h: between(46, 96) * k, rot: -Math.PI / 2, delay: late, life: between(620, 980), c: '#fff6da', c2: '#ffb53a', a: .62, in: 0, out: .5 }); M.cast?.({ k: 'glow', x, y, w: 170 * k, h: 64 * k, delay: late, life: 800, c: '#ffd98a', a: .8, in: 0, out: .7 });
    for (let j = 0; j < 2; j++) M.cast?.({ k: 'leaf', x: x + between(-30, 30), y, vx: between(-30, 30), vy: -between(120, 420) * k, drag: .9, w: between(7, 13), life: between(900, 1900), delay: late, spin: between(-3, 3), c: '#fffaf0', c2: '#e6b95a', in: .1, out: .5 }); } }
  sfx('heartbeat', { every: BEAT, n: 1 }, BEAT);
  const over = () => g !== game || g.dead; (function watch() { setTimeout(() => { if (holy !== e || over()) return; if (g.over || g.ranking?.length >= g.players.length) return; calmGround(2600); }, 9000 * T); })();
}
async function exodia(p) {
  const g = game, m = metrics(), T = Math.max(0.6, speed), src = handSpot(p), calmly = calm.matches;
  const show = async () => {
    crownSong(g); sfx('crown', { chant: true });
    const scene = effect(`<s></s><u>${CROWN}</u><b>${g.finished.length ? 'Exodia' : 'Exodia Win'}</b>${g.finished.length ? `<em>${ordinal(g.finished.length + 1)} place</em>` : ''}`, 2500 * T + 600);      // somebody was first already: this wins what is left of the game
    scene.className = 'exodia';
    const night = backdrop('night', 2500 * T + 600);
    animate(night, { opacity: [0, calmly ? 1 : .5] }, 260 * T); animate(night, { opacity: [calmly ? 1 : .5, 0] }, 300 * T, { delay: 2250 * T, fill: 'forwards' });      // the ground shines through it
    const [rays, crown, text] = scene.children, kind = calmly ? 1 : 0;
    if (kind) animate(scene, { opacity: [0, 1] }, 200);
    else {
      animate(rays, { opacity: [0, 1], scale: [.2, 1] }, 600 * T);
      rays.animate({ rotate: ['0deg', '120deg'] }, 9000);
      animate(crown, { opacity: [0, 1, 1, 1], translate: ['0 -160px', '0 14px', '0 -8px', '0 0'], scale: ['1.5', '1.08 .9', '.97 1.05', '1'] }, 620 * T, { easing: 'ease-in-out' });
      animate(text, { opacity: [0, 1, 1], scale: [2.4, .94, 1], letterSpacing: ['.3em', '.02em', '.02em'] }, 420 * T, { delay: 330 * T, easing: 'cubic-bezier(.3,0,.2,1)' });
    }
    $('say').textContent = '';
    await wait(2250 * T);
    animate(scene, { opacity: [1, 0] }, 300 * T);
    await wait(260 * T);
  };
  if (calmly) return show();

  const CHARGE = 750 * T, BEAM = 850 * T, far = Math.hypot(m.W, m.H) * 1.08, k = m.phone ? .62 : 1, WAVE = 1000 * T;
  const way = Math.atan2(m.cy - src.y, m.W / 2 - src.x), burst = CHARGE + BEAM, ux = Math.cos(way), uy = Math.sin(way);
  sfx('solar', { charge: CHARGE, beam: BEAM, chant: true }); sfx('glory', { gap: 170 * T, chant: true }, burst);
  const dark = backdrop('dusk', burst + 500 * T);
  animate(dark, { opacity: [0, 1] }, CHARGE * .8);
  // A sun gathers over the player's cards.
  const all = 1600;
  M.cast?.({ k: 'fan', x: src.x, y: src.y, w: 760 * k, life: all, c: GOLD, c2: '#ffe9b4', in: .05, out: .2 });
  M.cast?.({ k: 'glow', x: src.x, y: src.y, w: 620 * k, s0: .15, s1: 1, pow: 1.4, life: all, c: '#ffb53a', in: .1, out: .06 }); M.cast?.({ k: 'glow', x: src.x, y: src.y, w: 240 * k, s0: .2, s1: 1.25, pow: 1.2, life: all, c: '#fff2c4', in: .1, out: .06 });
  M.cast?.({ k: 'rays', x: src.x, y: src.y, w: 1500 * k, s0: .3, s1: 1, pow: 1.4, life: all, c: '#ffd98a', c2: '#ff8a1f', in: .15, out: .08 }); M.cast?.({ k: 'flare', x: src.x, y: src.y, w: 1300 * k, h: 460 * k, s0: .3, s1: 1, life: all, c: '#ffe2a0', in: .3, out: .1 });
  $('table').animate({ translate: Array.from({ length: 13 }, (_, i) => i === 12 ? '0 0' : `${between(-1, 1) * i * .35}px ${between(-1, 1) * i * .35}px`) }, CHARGE);
  await wait(CHARGE);
  if (g !== game) return;
  // The beam breaks out across the table.
  M.flash(src.x, src.y, 900 * k, '#fff0c0', { life: 240 }); 
  for (const [w, c, c2, a] of [[560, '#ff9a2e', '#ff4a0a', .55], [330, '#ffd06a', '#ff8a1f', 1], [130, '#fffbe6', '#ffe08a', 1]]) M.cast?.({ k: 'beam', x: src.x + ux * far / 2, y: src.y + uy * far / 2, w: far, h: w * k, rot: way, life: 960, c, c2, a, in: 0, out: .05 });
  for (let n = 0; n < 90; n++) { const d = between(0, far * .8), s = n % 2 ? 1 : -1, v = between(80, 520); M.cast?.({ k: 'spark', x: src.x + ux * d - uy * 50 * k * s, y: src.y + uy * d + ux * 50 * k * s, vx: ux * 420 - uy * v * s, vy: uy * 420 + ux * v * s, w: between(4, 9), face: 1, stretch: .06, drag: 1.6, delay: between(40, 800), life: between(260, 620), c: '#ffe08a', c2: '#ff7a1f' }); }
  $('table').animate({ translate: Array.from({ length: 21 }, (_, i) => i === 20 ? '0 0' : `${between(-5, 5)}px ${between(-5, 5)}px`) }, BEAM);
  await wait(BEAM);
  if (g !== game) return;

  // The sun bursts: golden waves roll over everything.
  const white = effect('<i></i>', 520 * T);
  white.className = 'glory';
  white.style.background = `radial-gradient(circle at ${src.x}px ${src.y}px, #fff, #ffe7a0 45%, #ffc04a)`;
  animate(white, { opacity: [.85, 0] }, 480 * T);
  animate(dark, { opacity: [1, 0] }, 480 * T);
  quake(16, 800);
  holyWave(src, m, T, far, WAVE);
  M.blow(src.x, src.y, 260 * k, GOLD, { n: 90, cracks: 0, wave: false });
  M.spray(90, { k: 'spark', x: src.x, y: src.y, size: [5, 13], speed: [500, 2400], stretch: .07, face: 1, drag: 1.3, life: [600, 1500], cs: ['#ffe9ad', GOLD, '#ff8f2e'] });
  M.motes(m.W / 2, m.cy, 60, '#ffd98a', { dx: m.W * .5, dy: m.H * .4, delay: [200, 900] });
  // Everything on the table is lifted as the wave passes under it.
  for (const e of [...els.values(), ...document.querySelectorAll('.seat'), $('token')]) {
    if (e.classList.contains('buried')) continue;
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2 - src.x, y = r.top + r.height / 2 - src.y, d = Math.hypot(x, y) || 1, part = e.classList.contains('card') ? e.firstChild : e;
    part.animate({ translate: ['0 0', `${x / d * 20 * k}px ${y / d * 20 * k}px`, '0 0'], }, { duration: 420 * T, delay: WAVE * (1 - (1 - Math.min(1, d / far)) ** .526), easing: 'ease-out' });
    e.animate({ filter: ['brightness(1)', 'brightness(1.8) sepia(.4)', 'brightness(1)'] }, { duration: 420 * T, delay: WAVE * (1 - (1 - Math.min(1, d / far)) ** .526) });     // on the outside: a filter on the card itself would show its face
  }
  await wait(WAVE * .42);
  if (g !== game) return;
  const shown = show();
  setTimeout(() => {
    if (g !== game) return;
    M.blow(m.W / 2, m.H * .36, 190 * k, GOLD, { cracks: 0, n: 60, wave: false }); quake(9, 420); M.cast?.({ k: 'rays', x: m.W / 2, y: m.H * .36, w: 1500 * k, s0: .3, pow: 4, life: 2000, c: '#ffd98a', c2: '#ff8a2e', a: .8, in: .04, out: .25 });
  }, 330 * T);
  await wait(WAVE + 340 * T);
  await shown;
}

/* ---------- somebody is first to empty their hand ---------- */
/* The winner calls down the lightning: three yellow bolts strike their name, each harder than the
   last. Then it leaps to the middle of the table and draws the winner's box, line by line. */
const howFirst = (g, p) => royal() ? g.lastOne ? p === 0 ? 'You are the last one standing' : `${nameOf(p)} is the last one standing` : p === 0 ? 'You are the first to win' : `${nameOf(p)} is the first to win` : p === 0 ? 'You emptied your hand first' : `${nameOf(p)} emptied their hand first`;
async function triumph(p, how) {
  const g = game, m = metrics(), T = Math.max(.6, speed), k = M.small() || 1, YELLOW = '#ffd21a';
  const w = Math.round(Math.min(600, m.W * .86)), h = Math.round(m.phone ? 170 : 210), x = m.W / 2, y = m.H * .4, step = 16;
  const own = null, wish = how || worn('win', p) || 'coins'; if (!calm.matches && wish !== 'bolts') return revel(p, wish);
  const scene = effect('', 8000 * T), night = backdrop('night', 8000 * T), seat = seatOf(p), s = seat.getBoundingClientRect(), sx = s.left + s.width / 2, sy = s.top + s.height / 2, v = sy > y ? 1 : -1;      // v: the box is reached from below or above
  scene.className = 'champ';
  const half = d => `M0 ${v * h / 2}H${d * (w / 2 - step)}V${v * (h / 2 - step)}H${d * w / 2}V${-v * (h / 2 - step)}H${d * (w / 2 - step)}V${-v * h / 2}H0`;
  const inner = `M${-w / 2 + step + 9} ${-h / 2 + 9}H${w / 2 - step - 9}V${-h / 2 + step + 9}H${w / 2 - 9}V${h / 2 - step - 9}H${w / 2 - step - 9}V${h / 2 - 9}H${-w / 2 + step + 9}V${h / 2 - step - 9}H${-w / 2 + 9}V${-h / 2 + step + 9}H${-w / 2 + step + 9}Z`;
  scene.innerHTML = `<div style="left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px"><svg viewBox="${-w / 2} ${-h / 2} ${w} ${h}"><path class="fill" d="${half(-1)}${half(1).replace(/^M/, 'L')}"/><path class="line" pathLength="1" d="${half(-1)}"/><path class="line" pathLength="1" d="${half(1)}"/><path class="thin" d="${inner}"/>${[-1, 1].map(d => `<path class="gem" d="M${d * w / 2} -17 ${d * w / 2 + 11} 0 ${d * w / 2} 17 ${d * w / 2 - 11} 0Z"/>`).join('')}</svg><p><b>Winner</b><span></span></p></div>`;
  scene.querySelector('span').textContent = howFirst(g, p);
  const box = scene.firstChild, text = box.querySelector('p'), dim = [box.querySelector('.fill'), box.querySelector('.thin'), ...box.querySelectorAll('.gem'), text], lines = box.querySelectorAll('.line');
  $('say').textContent = '';
  if (calm.matches) { crownSong(g); sfx('laurels', { song: decided === g && !isle }); animate(scene, { opacity: [0, 1] }, 200); await wait(2600 * T); scene.remove(); night.remove(); g.champion = p; if (g === game) layout(); return; }
  const bolt = (ax, ay, bx, by, thick = 130, o = {}) => { const d = Math.hypot(bx - ax, by - ay); M.cast?.({ k: 'bolt', x: (ax + bx) / 2, y: (ay + by) / 2, w: d * 1.03, h: Math.min(thick * k, d * .9), rot: Math.atan2(by - ay, bx - ax), life: 190, c: YELLOW, in: 0, out: .35, ...o }); };
  const later = (f, ms) => setTimeout(() => { if (g === game && !g.dead) f(); }, ms * T);
  for (const e of dim) e.style.opacity = 0;
  for (const e of lines) e.style.strokeDashoffset = 1;
  animate(night, { opacity: [0, 1] }, 500 * T);

  // The sky answers.
  const STRIKE = [260, 760, 1220], SURGE = 1620, FORM = 700;
  STRIKE.forEach((at, n) => {
    sfx('thunder', { hard: n / 2, pan: panOf(sx) }, at * T);
    later(() => {
      const high = -30, from = sx + between(-150, 150) * k;
      for (let i = 0; i <= n + 1; i++) bolt(from + between(-24, 24), high, sx + between(-14, 14), sy, 150 + 60 * n, { delay: i * 75, life: 210 });
      for (let i = 0; i < 2 + n; i++) { const q = between(.25, .7), a = from + (sx - from) * q, b = high + (sy - high) * q; bolt(a, b, a + between(-190, 190) * k, b + between(50, 170) * k, 70, { delay: between(20, 130), a: .75, life: 140 }); }      // side branches
      M.flash(sx, sy, (230 + 80 * n) * k, YELLOW, { life: 420 }); M.sparks(sx, sy, 14 + 8 * n, '#ffe98a', { speed: [140, 620], c2: YELLOW });
      M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 420, c: YELLOW, a: .16 + .1 * n, in: 0, out: .9 });
      seat.animate({ filter: ['brightness(2.6)', 'brightness(1.2)', 'brightness(1)'], scale: [1.12 + .05 * n, 1] }, { duration: 420 * T, easing: 'ease-out' });
      quake(3 + 2.5 * n, 320);
    }, at);
  });
  // It keeps crackling around the name until it leaps.
  for (let at = 340; at < SURGE; at += 90) later(() => { const a = between(0, 6.28), r = between(34, 74) * k; bolt(sx + Math.cos(a) * r, sy + Math.sin(a) * r * .7, sx + Math.cos(a + 1.7) * r, sy + Math.sin(a + 1.7) * r * .7, 60, { life: 130, a: .8 }); }, at);
  await wait(SURGE * T);
  if (g !== game) return;

  // To the middle, and around the box from both sides.
  sfx('surge', { ms: FORM * T, pan: panOf(sx) });
  const bx = x, by = y + v * h / 2;
  for (let i = 0; i < 4; i++) bolt(sx, sy, bx, by, 210, { delay: i * 70, life: 200 });
  M.flash(sx, sy, 420 * k, YELLOW); M.flash(bx, by, 260 * k, '#fff1b0', { life: 400, delay: 60 });
  const way = q => { const long = [w / 2, h, w / 2], all = w + h; let d = q * all; if (d < long[0]) return [d, v * h / 2]; d -= long[0]; if (d < h) return [w / 2, v * (h / 2 - d)]; return [w / 2 - (d - h), -v * h / 2]; };
  const N = 14;
  for (const e of lines) animate(e, { strokeDashoffset: [1, 0] }, FORM * T, { easing: 'linear', delay: 90 * T });
  for (let i = 0; i < N && !own; i++) for (const d of [-1, 1]) { const [ax, ay] = way(i / N), [cx, cy] = way((i + 1) / N); bolt(x + d * ax, y + ay, x + d * cx, y + cy, 74, { delay: 90 + i * FORM / N, life: 330 }); later(() => M.sparks(x + d * cx, y + cy, 2, '#ffe98a', { speed: [60, 320], c2: YELLOW }), 90 + (i + 1) * FORM / N); }
  await wait((FORM + 110) * T);
  if (g !== game) return;

  // The box stands, and the trumpets sound.
  crownSong(g);
  sfx('laurels', { song: decided === g && !isle });
  M.flash(x, y, w * 1.1, '#ffe07a', { h: h * 1.9, life: 480 }); quake(5, 300);
  M.cast?.({ k: 'fan', x, y, w: w * 2.1, life: 3000, c: GOLD, c2: '#a9702c', a: .55, in: .03, out: .25 });
  animate(dim[0], { opacity: [0, 1] }, 260 * T); animate(dim[1], { opacity: [0, .8] }, 420 * T, { delay: 120 * T });
  for (const e of box.querySelectorAll('.gem')) animate(e, { opacity: [0, 1], scale: ['.2', '1.25', '1'] }, 420 * T, { delay: 160 * T });
  animate(text, { opacity: [0, 1, 1], transform: ['scale(1.35)', 'scale(.98)', 'scale(1)'], filter: ['brightness(3)', 'brightness(1.4)', 'brightness(1)'] }, 460 * T, { easing: 'cubic-bezier(.3,0,.2,1)' });
  M.leaves(x, y - h * .4, 34, GOLD, { dx: w * .45, speed: [40, 260], up: 90, life: [1400, 2600] });
  for (let i = 0; i < 9; i++) later(() => { const d = between(-1, 1) < 0 ? -1 : 1, q = between(0, .86), [ax, ay] = way(q), [cx, cy] = way(q + .13); bolt(x + d * ax, y + ay, x + d * cx, y + cy, 54, { life: 150, a: .8 }); }, 420 + i * 210);      // the last of it runs along the edges
  await wait(2700 * T);
  if (g !== game) return;

  // Home to the winner.
  g.champion = p;
  animate(night, { opacity: [1, 0] }, 520 * T);
  animate(box, { opacity: [1, 1, 0], transform: ['none', 'scale(1.03)', `translate(${sx - x}px, ${s.top + 8 - y}px) scale(.08)`], offset: [0, .25, 1] }, 560 * T, { easing: 'cubic-bezier(.6,0,.9,.6)' });
  await wait(560 * T);
  scene.remove(); night.remove();
  if (g !== game) return;
  layout();
  M.flash(sx, s.top + 8, 170 * k, '#fff3cf'); M.cast?.({ k: 'diamond', x: sx, y: s.top + 8, w: 240 * k, life: 1000, c: GOLD, c2: '#a9702c', in: 0, out: .5 }); M.leaves(sx, s.top + 8, 12);
  await wait(240 * T);
}

/* Golden Rain, which comes with the game, and the others you can buy happen on the table itself, all over it, and nothing goes dark. The word stands
   where the winner's cards were, and turns into the crown. */
async function revel(p, own) {
  const g = game, m = metrics(), T = Math.max(.6, speed), k = M.small() || 1, a = actors(p, 0), left = g.players[p].hand.length, w = m.phone ? 250 : 360, h = m.phone ? 84 : 112, seat = seatOf(p).getBoundingClientRect(), sx = seat.left + seat.width / 2, token = $('token'), t = token.getBoundingClientRect(); let x = p ? m.W / 2 : a.me.x, y = p ? m.H * .4 : a.me.y - (left ? m.h / 2 + h / 2 + (m.phone ? 60 : 54) : 0);      // somebody else's stands in the middle, where there is room
  $('say').textContent = '';
  const jump = [...floorOf().querySelectorAll('.card')].filter(e => e.style.visibility !== 'hidden').slice(-60).map(e => e.firstElementChild).filter(Boolean);
  const at = await FX.win[own]({ ...a, floor: m.H - m.bar, sx: a.me.x, sy: a.me.y, x, y, w, h, token: { x: t.left + t.width / 2, y: t.top + t.height / 2, w: m.ts }, spots: ['pile0', 'pile1', 'draw', 'discard'].map(centre), seats: g.players.filter(q => q.i !== p).map(q => handSpot(q.i)), beat: z => FX.hop(jump, z, T), coin: ms => token.animate({ opacity: [0, 0] }, ms) });      // some say where the word stands, and it bursts out there
  if (g !== game) return; if (at) ({ x, y } = at);
  crownSong(g); if (own !== 'disco') sfx('laurels', { song: decided === g && !isle });
  const sign = effect('<b>Winner</b><span></span>', 8000 * T); sign.className = 'fxp stagewin'; sign.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; sign.lastChild.textContent = howFirst(g, p);
  M.flash(x, y, w * 1.1, '#ffe07a', { h: h * 1.9, life: 480 }); M.leaves(x, y - h * .4, 22, GOLD, { dx: w * .45, speed: [40, 260], up: 90, life: [1400, 2600] }); quake(4, 260);
  if (at) animate(sign, { opacity: [0, 1, 1, 1], transform: ['scale(.08)', 'scale(1.16)', 'scale(.98)', 'none'], filter: ['brightness(6) blur(6px)', 'brightness(3.4) blur(0)', 'brightness(1.4)', 'brightness(1)'], offset: [0, .3, .6, 1] }, 720 * T, { easing: 'cubic-bezier(.2,.7,.3,1)' });
  else animate(sign, { opacity: [0, 1, 1], transform: ['scale(1.5)', 'scale(.97)', 'none'], filter: ['brightness(3)', 'brightness(1.3)', 'brightness(1)'] }, 420 * T, { easing: 'cubic-bezier(.3,0,.2,1)' });
  await wait(2700 * T); if (g !== game) return;
  g.champion = p; animate(sign, { opacity: [1, 1, 0], transform: ['none', 'scale(1.04)', `translate(${sx - x}px,${seat.top + 8 - y}px) scale(.1)`], offset: [0, .25, 1] }, 520 * T, { easing: 'cubic-bezier(.6,0,.9,.6)' });
  await wait(520 * T); sign.remove(); if (g !== game) return;
  layout(); M.flash(sx, seat.top + 8, 170 * k, '#fff3cf'); M.cast?.({ k: 'diamond', x: sx, y: seat.top + 8, w: 240 * k, life: 1000, c: GOLD, c2: '#a9702c', in: 0, out: .5 }); M.leaves(sx, seat.top + 8, 12); await wait(200 * T);
}

/* ---------- the music of the moment ---------- */
/* The final duel has its own track, also while two of its players fight a duel inside it: then it waits. */
const baseTune = g => (g.duel?.final || g.paused ? 'final' : 'table');
let decided = null;      // the game that cannot turn around any more
/* The song of the ending: when everyone else has fallen and the winner stands there. No ground to fall from: when the winner is shown. */
const song = g => { if (g === game && TrinitySound?.tune) TrinitySound.music('victory'); };
const crownSong = g => { if (decided === g && !isle) song(g); };
function score(g, type, data) {
  const S = TrinitySound, now = S?.tune;
  if (!S?.music) return;
  if (type === 'finalStart') S.rewind();
  if (now === 'victory') { if (type === 'turn' && !g.over) S.music(baseTune(g)); return; }      // saved by an augment after all: on with the game
  if (now && !(now === 'rest' && (S.falling || type === 'eliminate' && duelLost(data.p))) && (decided === g && type !== 'turn' || g.lastMove(type, data))) { decided = g; if (now === 'rest') S.music(isle ? 'final' : 'victory'); return; }      // the music of the match plays on until the winner is shown
  if (decided === g && type === 'turn' && !g.over) decided = null;
  if (now === 'duel' || now === 'rest') {
    const on = g.duel && !g.duel.final && !(type === 'finish' && [g.duel.a, g.duel.b].includes(data.p));
    if (!on && type !== 'duelWon' && !S.falling && !(type === 'eliminate' && duelLost(data.p))) S.music(baseTune(g));      // the duel is over
  } else if ((now === 'table' || now === 'final') && !g.over) S.music(baseTune(g));
}
/* After the blow: whoever lost a duel leaves the game, so the final duel comes next, unless only one is left: then the game is over. */
const afterShot = g => (g.over || g.alive().length < 2 ? isle ? 'final' : 'victory' : baseTune(g) === 'final' ? 'final' : null);

/* ---------- a duel is won ---------- */
/* It is settled at the table: the winner draws a revolver beside their hand and fires at the loser,
   tips the cartridges out of it onto the table, and only then the words appear. The great blow in the music
   falls on the shot. The loser's cards stay where the bullet left them until they go up in smoke (dissolve).
   Whoever wears an effect for this from the store does not draw: the effect takes the place of the shot (finisher). */
const REVOLVER = `<svg viewBox="-70 -60 200 140"><defs>
  <linearGradient id="barrel" x2="0" y2="1"><stop offset="0" stop-color="#8d8791"/><stop offset=".22" stop-color="#d9d3d6"/><stop offset=".45" stop-color="#57515c"/><stop offset="1" stop-color="#1d1922"/></linearGradient>
  <linearGradient id="brass" x2="0" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset=".45" stop-color="#dfa24a"/><stop offset="1" stop-color="#70430f"/></linearGradient>
  <linearGradient id="stock" x2="1" y2="1"><stop offset="0" stop-color="#5a2a24"/><stop offset="1" stop-color="#210d12"/></linearGradient></defs>
  <g class="hammer"><path fill="url(#barrel)" stroke="#120d14" stroke-width="1.500" stroke-linejoin="round" d="M-16-12-22-29-33-35-31-39-17-35-7-15Z"/></g>
  <path fill="url(#barrel)" stroke="#120d14" stroke-width="2" d="M38-29H121V-9H38Z"/><path fill="url(#barrel)" stroke="#120d14" stroke-width="1.500" d="M40-9H92V-2H40Z"/><path fill="url(#brass)" d="M109-36 118-29H104ZM121-31H126V-7H121Z"/><path stroke="url(#brass)" stroke-width="1.800" d="M44-19H102" fill="none"/><path fill="url(#brass)" d="M102-19 107-23 112-19 107-15Z"/>
  <g class="drum"><path fill="url(#barrel)" stroke="#120d14" stroke-width="2" stroke-linejoin="round" d="M2-27 6-32H35L39-27V3L35 8H6L2 3Z"/><path stroke="#17121a" stroke-width="4" stroke-linecap="round" d="M12-22H33M12-12H33M12-2H33"/><path stroke="url(#brass)" stroke-width="1.500" fill="none" d="M7-31V7"/></g>
  <path fill="url(#barrel)" stroke="#120d14" stroke-width="2" stroke-linejoin="round" d="M-18-14-10-33H44V-27H-1V7H46V13H-12L-24 2Z"/>
  <path fill="none" stroke="url(#barrel)" stroke-width="4" d="M0 13C0 31 27 32 29 13"/><path fill="none" stroke="url(#brass)" stroke-width="3.500" stroke-linecap="round" d="M14 13Q11 20 16 25"/>
  <path fill="url(#stock)" stroke="#120d14" stroke-width="2" stroke-linejoin="round" d="M-24 0-9 13C-14 26-20 37-24 58L-29 67-54 61-57 52C-52 34-46 18-38 6Z"/><path fill="none" stroke="url(#brass)" stroke-width="1.800" d="M-25 9C-36 24-43 38-47 54L-31 58C-27 40-22 28-17 16Z"/><path fill="url(#brass)" d="M-33 26-26 35-35 45-42 36Z"/><path fill="url(#brass)" stroke="#120d14" d="M-57 52-29 58-27 67-54 62Z"/>
</svg>`;
const CARTRIDGE = spent => `<svg viewBox="-7 -16 14 32"><defs><linearGradient id="shell"><stop offset="0" stop-color="#8a5718"/><stop offset=".35" stop-color="#ffe6a0"/><stop offset="1" stop-color="#9a601c"/></linearGradient></defs><path fill="url(#shell)" stroke="#3b1c08" d="M-5-5H5V12H-5ZM-6 12H6V15H-6Z"/>${spent ? '<path fill="#1a0f0a" d="M-4-6H4V-3H-4Z"/>' : '<path fill="#c0673a" stroke="#3b1c08" d="M-5-5C-5-11-2-15 0-15 2-15 5-11 5-5Z"/>'}<path fill="#fff6d8" opacity=".7" d="M-3.500-3H-2V11H-3.500Z"/></svg>`;
const HOLE = '<svg viewBox="-20 -20 40 40"><path fill="none" stroke="#f3dcae" stroke-width="1.200" d="M5-4 13-10 15-16M6 2 16 4M3 6 7 15M-4 5-12 12M-6-1-17-3M-3-6-8-15"/><circle r="6.500" fill="#0a0508" stroke="#8a6a44" stroke-width="1.500"/></svg>';
let lastDraw = {};           // who drew last, and what for: an elimination by the card limit says so
let shotDown = null;         // the loser of the duel that was just won, until their cards are gone. wheel: it was Roulette, not a duel
const duelLost = p => shotDown?.p === p && !shotDown.wheel;
const boxOf = list => { const R = list.map(e => e.getBoundingClientRect()); return { l: Math.min(...R.map(r => r.left)), r: Math.max(...R.map(r => r.right)), t: Math.min(...R.map(r => r.top)), b: Math.max(...R.map(r => r.bottom)) }; };
const handBox = p => boxOf(game.players[p].hand.length ? game.players[p].hand.map(c => els.get(c.id)) : [seatOf(p)]);
/* A bullet arrives: the cards are knocked out of line, and there is a hole in the middle of them until they are gone. foe: where the hand lies. */
function struck(loser, { x, y, foe, k, T, ux, uy, by, wheel }) {
  const m = metrics(), a = Math.atan2(uy, ux), hit = game.players[loser].hand.map(c => els.get(c.id)), knocked = [];
  M.flash(x, y, 150 * k, '#ffb07a', { life: 220 }); M.sparks(x, y, 26, '#ffd9a0', { way: a + Math.PI, wide: 1.1, speed: [160, 820], c2: '#ff3b2a' }); M.shards(x, y, 16, '#cdb88f', '#2b2620', { way: a, wide: 1.6, size: [5, 15] });
  M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: 480, c: '#ff1f3a', a: loser === 0 ? .55 : .18, in: 0, out: .9 });
  for (const e of hit) { const r = e.getBoundingClientRect(), off = (r.left + r.width / 2 - x) / Math.max(40, (foe.r - foe.l) / 2), push = between(7, 15) * k * (1.3 - Math.abs(off) * .6); knocked.push(e.firstChild.animate({ translate: ['0 0', `${(ux * push * 1.7 + off * 8).toFixed(1)}px ${(uy * push * 1.7).toFixed(1)}px`, `${(ux * push + off * 5).toFixed(1)}px ${(uy * push).toFixed(1)}px`], rotate: ['0deg', (off * 12 + between(-5, 5)).toFixed(1) + 'deg', (off * 7 + between(-4, 4)).toFixed(1) + 'deg'] }, { duration: 340 * T, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'forwards' })); }
  seatOf(loser).animate({ translate: ['0 0', `${ux * 9}px ${uy * 9}px`, '0 0'], filter: ['brightness(2)', 'brightness(1)'] }, 340 * T);
  const hole = effect(HOLE, 9000 * T, { x: x + ux * 9 * k, y: y + uy * 9 * k, size: m.phone ? 26 : loser === 0 ? 46 : 34 }); hole.className = 'hole-in';
  shotDown = { p: loser, by, wheel, knocked, things: [hole] };
}
/* Roulette: a light from the token finds whoever had the last turn, and a shot falls (aim.js). miss: nothing can touch them. */
async function aimAt(p, miss) {
  const g = game, m = metrics(), T = Math.max(.6, speed), k = m.phone ? .62 : 1;
  if (calm.matches || !FX.aim) { sfx('aimed', { lock: 0, shot: 250 }); return wait(700); }
  const all = () => (p === 0 ? handBox(0) : boxOf([seatOf(p), ...g.players[p].hand.map(c => els.get(c.id))])), mid = b => ({ x: (b.l + b.r) / 2, y: (b.t + b.b) / 2 }), r = $('token').getBoundingClientRect(), at = r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: m.W / 2, y: m.cy }, to = mid(all());
  await FX.aim.roulette({ ...actors(p, p), at, to, miss, pool() { const b = all(); return { ...mid(b), w: Math.max(60 * k, (b.r - b.l) * .6), h: Math.max(60 * k, (b.b - b.t) * .8) }; }, hit(ux, uy) {
    if (!miss) { const foe = handBox(p); struck(p, { ...mid(foe), foe, k, T, ux, uy, wheel: true }); return quake(9, 340); }
    M.sparks(to.x, to.y, 34, '#fff0c4', { way: Math.atan2(-uy, -ux), wide: 2.2, speed: [260, 1100], c2: '#ffb545' }); M.flash(to.x, to.y, 200 * k, '#ffe2a0', { life: 260 }); M.cast?.({ k: 'ring', x: to.x, y: to.y, w: 300 * k, s0: .3, s1: 1, pow: 3, life: 520, c: '#ffe2a0', a: .8, in: 0, out: .8 });
  } });
}
async function gunshot(p, loser) {
  const g = game, m = metrics(), T = Math.max(.6, speed), tuneNext = () => (shotDown || g !== game ? null : afterShot(g)), words = () => act ? wait(300 * T) : big(`${nameOf(p)} ${verb(p, 'win', 'wins')} the duel`, 1300);
  $('say').textContent = '';
  if (!act) TrinitySound?.music?.('rest');                    // the duel's music sinks away before the blow
  if (calm.matches) { sfx('gunshot', { cock: 0, shot: 200, open: 700, drop: 900 }); TrinitySound?.finale?.({ lead: 200, next: tuneNext }); shotDown = { p: loser, knocked: [], things: [] }; return words(); }
  if (worn('finish', p)) { shotDown = { p: loser, by: p, knocked: [], things: [] }; return words(); }
  const mine = handBox(p), foe = handBox(loser), tx = (foe.l + foe.r) / 2, ty = (foe.t + foe.b) / 2, L = m.phone ? 104 : p === 0 ? 184 : 150, k = L / 184;
  // Right beside the hand, on the side of the middle of the table; next to the fan there may be no room.
  const mid = (mine.l + mine.r) / 2, side = p === 0 || mid <= m.W / 2 ? 1 : -1, edge = side > 0 ? mine.r : mine.l, fits = !m.phone && (side > 0 ? edge + 210 * k < m.W : edge - 210 * k > 0) && (p === 0 || g.players.length < 5);
  const x = fits ? edge + side * 105 * k : Math.max(L * .62, Math.min(m.W - L * .62, p === 0 ? L * .62 : mid + side * 30)), y = fits ? (mine.t + mine.b) / 2 - 24 * k : p === 0 ? mine.t - 92 * k : mine.b + 48 * k, floor = Math.min(y + 78 * k, m.H - m.bar - 20);
  const flip = tx < x ? -1 : 1, aim = Math.atan2(ty - y, tx - x) * 180 / Math.PI, s = L / 200, turn = (a, v = flip) => `rotate(${a.toFixed(1)}deg) scale(1,${v})`;
  const at = (a, px, py) => { const q = a * Math.PI / 180; py *= flip; return { x: x + (px * Math.cos(q) - py * Math.sin(q)) * s, y: y + (px * Math.sin(q) + py * Math.cos(q)) * s }; };
  const COCK = 480 * T, SHOT = 860 * T, HIT = SHOT + 80 * T, OPEN = 1420 * T, DROP = 1840 * T, WORDS = 2500 * T;
  if (!act) TrinitySound?.finale?.({ lead: SHOT, next: tuneNext }); sfx('gunshot', { cock: COCK, shot: SHOT, open: OPEN, drop: DROP, pan: panOf(x), to: panOf(tx) });
  const later = (ms, f) => setTimeout(() => { if (g === game) f(); }, ms), hx = Math.max(mine.l, Math.min(mine.r, x)) - x, hy = Math.max(mine.t, Math.min(mine.b, y)) - y;
  const gun = effect(REVOLVER, 6000 * T, { x, y, size: 1 }), body = gun.firstChild, hammer = gun.querySelector('.hammer'), drumPart = gun.querySelector('.drum');
  gun.className = 'gun'; gun.style.setProperty('--l', L + 'px');
  animate(gun, { opacity: [0, 1, 1], translate: [`${hx}px ${hy}px`, '0 0', '0 0'], offset: [0, .7, 1] }, 420 * T);
  animate(body, { transform: [turn(aim + 70 * flip), turn(aim - 5 * flip), turn(aim)] }, 440 * T);
  animate(hammer, { transform: ['none', 'rotate(-34deg)'] }, 130 * T, { delay: COCK, easing: 'ease-in-out' });

  later(SHOT, () => {
    const mu = at(aim, 126, -19), a = aim * Math.PI / 180, far = Math.hypot(tx - mu.x, ty - mu.y), ux = Math.cos(a), uy = Math.sin(a);
    animate(hammer, { transform: ['rotate(-34deg)', 'none'] }, 40 * T);
    animate(body, { transform: [turn(aim), turn(aim - 24 * flip), turn(aim + 3 * flip), turn(aim)], offset: [0, .2, .7, 1] }, 420 * T);
    animate(gun, { translate: ['0 0', `${(-ux * 20 * k).toFixed(1)}px ${(-uy * 20 * k).toFixed(1)}px`, '0 0'], offset: [0, .2, 1] }, 420 * T);
    M.flash(mu.x, mu.y, 190 * k, '#ffd28a', { life: 190 }); M.cast?.({ k: 'flare', x: mu.x, y: mu.y, w: 300 * k, h: 110 * k, rot: a, life: 190, c: '#fff0c8', in: 0, out: .9 });
    M.sparks(mu.x, mu.y, 22, '#ffcf7a', { way: a, wide: .5, speed: [300, 1100], c2: '#ff6a1f' });
    M.cast?.({ k: 'beam', x: (mu.x + tx) / 2, y: (mu.y + ty) / 2, w: far, h: 13 * k, rot: a, life: 230, c: '#fff3d0', c2: '#ffae4a', a: .9, in: 0, out: .8 });
    for (let i = 0; i < 9; i++) M.cast?.({ k: 'smoke', x: mu.x + ux * i * 5, y: mu.y + uy * i * 5, vx: ux * between(20, 150), vy: uy * between(20, 150) - 26, drag: 2, w: between(26, 54) * k, s0: .4, s1: 1.9, life: between(700, 1500), c: '#d8cfd2', c2: '#4b4048', a: .4, in: .05, out: .7, spin: between(-1, 1) });
    quake(5, 240);
  });
  later(HIT, () => {
    const a = aim * Math.PI / 180;
    struck(loser, { x: tx, y: ty, foe, k, T, ux: Math.cos(a), uy: Math.sin(a), by: p });
    quake(7, 300);
  });
  // Muzzle up, the drum swings out, and everything in it falls on the table.
  const up = [-90, 270, -450].reduce((b, v) => Math.abs(v - aim) < Math.abs(b - aim) ? v : b);
  later(OPEN, () => { animate(body, { transform: [turn(aim), turn(up + 9 * flip), turn(up)] }, 340 * T, { easing: 'ease-in-out' }); animate(drumPart, { transform: ['none', 'translate(-3px, 25px)'] }, 170 * T, { delay: 230 * T, easing: 'cubic-bezier(.3,0,.2,1.4)' }); });
  later(DROP, () => {
    animate(gun, { translate: ['0 0', `0 ${-13 * k}px`, `0 ${7 * k}px`, '0 0'], offset: [0, .35, .6, 1] }, 300 * T);
    const from = at(up, 4, 13);
    for (let i = 0; i < 6; i++) {
      const e = effect(CARTRIDGE(i === 2), 9000 * T, { x: from.x, y: from.y, size: 1 }), gx = (i - 2.5) * 19 * k + between(-6, 6) * k, gy = floor - from.y + between(-9, 13) * k, s1 = between(-1, 1) * 200, end = between(-1, 1) * 80 + 90, roll = Math.sign(gx) * between(5, 15) * k;
      e.className = 'cartridge'; e.style.setProperty('--l', 11 * Math.max(.72, k) + 'px');
      const f = (px, py, a) => `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) rotate(${a.toFixed(0)}deg)`, H = 26 * k;
      e.animate([{ transform: f((i % 3 - 1) * 5 * k, 0, 180), opacity: 0, easing: 'cubic-bezier(.5,0,.9,.6)' }, { offset: .06, opacity: 1, transform: f((i % 3 - 1) * 5 * k, 3, 180), easing: 'cubic-bezier(.5,0,.9,.6)' }, { offset: .36, transform: f(gx * .5, gy, 180 + s1 * .3), easing: 'cubic-bezier(.1,.5,.5,1)' }, { offset: .5, transform: f(gx * .7, gy - H, 180 + s1 * .7), easing: 'cubic-bezier(.5,0,.9,.6)' }, { offset: .64, transform: f(gx * .86, gy, 180 + s1), easing: 'cubic-bezier(.1,.5,.5,1)' }, { offset: .71, transform: f(gx * .93, gy - H * .3, 180 + s1 * 1.05), easing: 'ease-in' }, { offset: .78, transform: f(gx, gy, 180 + end), easing: 'ease-out' }, { transform: f(gx + roll, gy, 180 + end + roll * 3) }], { duration: 900 * T, delay: i * 48 * T, fill: 'both' });
      shotDown?.things.push(e);
    }
  });
  await wait(WORDS);
  if (g !== game) return;
  animate(gun, { opacity: [1, 0], translate: ['0 0', `${hx * .6}px ${hy * .6}px`] }, 380 * T, { delay: 350 * T, easing: 'ease-in' });
  await words();
  gun.remove();
}
/* All four 0s: the verdict falls on whoever was chosen (zero.js), or what the one who played them has bought instead. */
async function verdict(p, cards, text, by) {
  const g = game, T = Math.max(.6, speed), own = hold(cards), box = boxOf(own.length ? own.map(o => o.e) : [$('seat' + p)]); let said = null;
  const c = { ...actors(by ?? 0, p), own, box, x: (box.l + box.r) / 2, y: (box.t + box.b) / 2, wide: Math.max(60, box.r - box.l), cy: metrics().cy, goal: centre('draw'), open: p === 0, face: o => (p === 0 ? `cards/${o.c.s}-${o.c.n}.jpg` : 'cards/back.jpg'), pieces: () => FX.pieces(c),
    size: own.length ? (() => { const e = own[0].e, m = new DOMMatrix(getComputedStyle(e).transform), z = Math.hypot(m.a, m.b) || 1; return { w: e.offsetWidth * z, h: e.offsetHeight * z }; })() : null,
    boom() { for (const { e } of own) e.style.visibility = 'hidden'; sfx('out', {}, 350 * T); said = wait(480 * T).then(() => (g === game ? text() : null)); layout(); } };
  await FX.zero[worn('zero', by) || 'standard'](c);
  if (g !== game) return;
  release(own);
  await said;
}
/* A hand is lost, but its owner is saved (First Aid Kit): the same blow as for anyone who is out, without the words. */
async function wreck({ p, cards, zeros, burst, dry, felled }) {
  const d = shotDown?.p === p ? shotDown : null, none = () => null; shotDown = null;
  if (calm.matches || dry || !cards.length) { layout(); if (d) TrinitySound?.music?.(afterShot(game) || 'rest'); return; }
  await (d ? dissolve(p, cards, none, d) : burst ? blowUp(p, cards, none) : zeros ? verdict(p, cards, none, felled) : dissolve(p, cards, none));
}
/* Keep cards where they are on screen, although the game has already moved them on. */
function hold(cards) {
  return cards.map(c => {
    const e = els.get(c.id);
    e.style.transform = getComputedStyle(e).transform;
    e.style.transition = e.firstChild.style.transition = 'none';
    e.style.pointerEvents = 'none';
    burning.add(c.id);
    return { c, e, r: e.getBoundingClientRect() };
  });
}
/* ... and let them turn up in the draw pile. */
function release(own) {
  for (const { c } of own) burning.delete(c.id);
  layout();
  for (const { e } of own) { void e.offsetWidth; e.style.visibility = e.style.pointerEvents = e.style.transition = e.firstChild.style.transition = ''; }
  const top = own.length && game.draw.at(-1);
  if (top) els.get(top.id).firstChild.animate({ scale: [1.09, 1] }, 260 * Math.max(0.6, speed));
}
function plainCopy(e) { const k = e.cloneNode(true); k.classList.remove('can', 'sel', 'open', 'drag', 'pickable'); k.tabIndex = -1; return k; }

/* The new hand: fired off the draw pile one card after another, with a flash and a kick each time. */
async function volley(p, cards) {
  if (calm.matches) return move(cards, { each: 60 });
  settleStack(cards);      // the pile may have been turned over: a card just thrown away can come straight back
  const g = game, m = metrics(), each = Math.min(62, 700 / cards.length), spot = $('spot-draw').style, a = { x: parseFloat(spot.left), y: parseFloat(spot.top) }, b = handSpot(p);
  const far = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / far, uy = (b.y - a.y) / far, turn = Math.atan2(uy, ux);
  sfx('shots', { n: cards.length, gap: each * speed, ms: 190 * speed, pan: panOf(a.x), to: panOf(b.x) });
  cards.forEach((c, i) => setTimeout(() => {
    if (g !== game) return;
    const mx = a.x + ux * m.pw * .55, my = a.y + uy * m.ph * .45;
    M.flash(mx, my, m.pw * 2.4, '#ffc060', { life: 130 }); M.cast?.({ k: 'flare', x: mx, y: my, w: m.pw * 3.2, h: m.pw * 1.4, rot: turn, life: 140, c: '#ffe2a0', in: 0, out: .9 }); M.sparks(mx, my, 7, '#ffd27a', { way: turn, wide: .7, speed: [500, 1500], life: [120, 320] });
    M.cast?.({ k: 'spark', from: { x: a.x, y: a.y }, goal: { x: b.x, y: b.y }, face: 1, w: m.pw * 3.4, h: m.pw * .5, life: 190, c: '#ffe6a8', c2: '#ff8f2e', in: 0, out: .15 });
    setTimeout(() => { if (g !== game) return; const n = i - (cards.length - 1) / 2, lx = b.x + n * (p ? 9 : m.w * .3); M.flash(lx, b.y, m.pw * 1.5, '#ffd98a', { life: 200, a: .7 }); M.sparks(lx, b.y, 5, '#ffe2a0', { way: turn, wide: 2.4, speed: [90, 420] }); if (p === 0) quake(2, 90); }, 190 * speed);
    const next = game.draw.at(-1);
    if (next) els.get(next.id).animate({ translate: [`${-ux * 9}px ${-uy * 9}px`, '0 0'] }, 60);
  }, i * each * speed));
  await move(cards, { each, flight: 190, hold: 260, quiet: true });
}

/* The padlock from the 4 card. */
const PADLOCK = '<svg class="lock" viewBox="-50 -50 100 100"><path class="shackle" d="M-18 2V-18A18 18 0 0 1 18-18V2"/><rect x="-31" y="-7" width="62" height="51" rx="15"/><path class="hole" d="M0 9a7 7 0 0 1 3.500 13L5 33H-5L-3.500 22A7 7 0 0 1 0 9Z"/></svg>';
/* 4: the diamond of suits from the card opens in the middle, the chosen square grows and its
   colour floods the table. Two 4s: chains shoot across and a padlock snaps shut. */
let floor = null;      // the design from the store that lies on the table in the colour chosen
function clearFloor(ms = 0) { const f = floor; floor = null; if (f) setTimeout(() => { f.end(); f.e.remove(); }, ms); }
async function chooseSuit(suit, locks, picked, by) {      // picked: you chose on the diamond itself, so it is already open
  const m = metrics(), T = Math.max(0.6, speed), size = wheelSize(m), g = game, intro = picked ? 0 : 420 * T;
  const tiles = Object.entries(DIAMOND).map(([s, at]) => [s, ...at]).sort((a, b) => (a[0] === suit) - (b[0] === suit));
  const e = effect(`<svg class="suits${picked && !canHover.matches ? ' toned' : ''}" viewBox="-75 -75 150 150">${tiles.map(([s, x, y]) =>
    `<g transform="translate(${x} ${y})"><g class="${s === suit ? picked ? 'yes lit' : 'yes' : 'no'}" style="--c:var(--${s})"><path class="tile" d="M0-29 29 0 0 29-29 0Z"/><path class="mark" transform="scale(1.2) translate(-12 -12)" d="${SUIT_PATH[s]}"/></g></g>`).join('')}</svg>`,
    intro + 1080 * T, { x: m.W / 2, y: m.cy, size });
  const still = calm.matches;
  if (!picked) {
    sfx('wheel');
    animate(e, { opacity: [0, 1] }, 175 * T);
    if (!still) animate(e, { scale: [0.5, 1.06, 1] }, 290 * T);
    await wait(intro);
  }
  e.animate({ opacity: [1, 1, 0], offset: [0, 0.72, 1] }, { duration: 1040 * T, fill: 'forwards' });
  const yes = e.querySelector('.yes');
  yes.classList.add('lit');
  animate(yes, { transform: ['scale(1)', 'scale(1.85)', 'scale(1.7)'] }, still ? 1 : 380 * T);
  for (const x of e.querySelectorAll('.no')) animate(x, { transform: ['scale(1)', 'scale(.82)'], opacity: [1, 0.45] }, still ? 1 : 300 * T);
  if (g !== game) return;
  tint = suit; clearFloor();
  const design = worn('four', by);
  if (design) { const e = document.createElement('div'); $('tint').append(e); floor = { e, end: FX.four[design](e, { W: m.W, H: m.H, x: m.W / 2, y: m.cy, suit }) }; }
  layout();
  sfx('signal', { suit, ...(locks ? { chains: 850 * T, shut: 1410 * T } : {}) });
  ripple(suit, m, T);
  await wait((locks ? 850 : 700) * T);
  if (!locks || g !== game) return;

  bound = true;
  sfx('chains', { ms: 520 * T }); sfx('clank', {}, 560 * T);
  document.body.classList.add('locking');         // the hanging padlock waits for this one to arrive
  layout();
  const big = m.phone ? 150 : 210, to = lockSpot(m);
  const l = effect(PADLOCK, 1700 * T, { x: m.W / 2, y: m.cy, size: big });
  if (!still) {
    animate(l, { opacity: [0, 1], scale: [1.7, 1] }, 260 * T);
    animate(l.querySelector('.shackle'), { transform: ['translate(0,-15px)', 'translate(0,-17px)', 'translate(0,0)'], offset: [0, 0.75, 1] }, 560 * T, { easing: 'ease-in' });
  }
  await wait(560 * T);
  M.blow(m.W / 2, m.cy, big * 1.05, TONE[suit], { n: 20, cracks: 0, wave: false }); quake(9, 360);
  await wait(420 * T);
  if (!still) l.animate({ transform: ['none', `translate(${to.x - m.W / 2}px, ${to.y - m.cy}px) scale(${to.size / big})`] }, { duration: 340 * T, fill: 'forwards', easing: 'ease-in-out' });
  await wait(350 * T);
  M.cast?.({ k: 'diamond', x: to.x, y: to.y, w: to.size * 2.6, life: 760, c: GOLD, c2: '#a9702c', in: 0, out: .5 }); M.sparks(to.x, to.y, 12, GOLD, { speed: [60, 300] });
  document.body.classList.remove('locking');
  l.remove();
}

/* ---------- the final duel: a floating isle ---------- */
/* The table is a crust of rock plates over an abyss. The outer ones break off when the final duel
   starts, more go with every round, and at the end the ground falls from under the players. The
   canvas paints everything that is NOT table; what is left of the isle is a hole in it. */
let isle = null, spots = [];      // spots: the area each player takes up, from layout()
const chance = (a, b, c = 0) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const boxGap = (p, b) => Math.hypot(Math.max(0, Math.abs(p.x - b.x) - b.w / 2), Math.max(0, Math.abs(p.y - b.y) - b.h / 2));
const lineGap = (p, a, b, half) => {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.max(0, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) - half);
};
const rgbOf = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function raiseIsle() {
  const canvas = document.createElement('canvas');
  canvas.id = 'abyss';
  $('waves').after(canvas);
  isle = { canvas, ctx: canvas.getContext('2d'), breaks: 0, pads: [], plates: [], rocks: [], dust: [], fallen: [], last: 0 };
  document.body.classList.add('adrift');
  shapeIsle();
  const me = isle;
  requestAnimationFrame(function frame(now) {
    if (isle !== me) return;
    if (me.dirty || !calm.matches && (me.plates.length || me.dust.length || now - me.last > 32)) drawIsle(now);
    requestAnimationFrame(frame);
  });
}
/* The final duel is called off: the pieces come back, from the middle outwards, until the table is whole. */
async function mendIsle() {
  const me = isle, T = Math.max(.6, speed);
  if (!me) return;
  if (!calm.matches) {
    weigh();
    me.plates = []; me.rocks = [];
    const gone = me.cells.filter(c => !c.seen).sort((a, b) => a.home - b.home), steps = 18;
    sfx('gather');
    rumble(3, 900 * T);
    for (let i = 0; i < steps; i++) {
      for (const c of gone.slice(Math.floor(gone.length * i / steps), Math.floor(gone.length * (i + 1) / steps))) c.on = c.seen = true;
      me.dirty = true;
      await wait(55 * T);
      if (isle !== me) return;
    }
    await animate(me.canvas, { opacity: [1, 0] }, 300).finished.catch(() => {});
  }
  if (isle === me) sinkIsle();
}
function sinkIsle() {
  if (isle) isle.canvas.remove();
  isle = null;
  document.body.classList.remove('adrift', 'finale');
}
/* Cut the table into plates: six-sided cells with crooked, shared corners. */
function shapeIsle() {
  const m = metrics(), s = m.phone ? 25 : 41, w = s * Math.sqrt(3), k = Math.min(1.5, devicePixelRatio || 1);
  Object.assign(isle, { m, s, k, cells: [], edges: new Map(), plates: [], dust: [], rocks: [], dirty: true });
  isle.canvas.width = m.W * k; isle.canvas.height = m.H * k;
  const corner = (x, y) => {
    const a = Math.round(x / (w / 2)), b = Math.round(y / (s / 2));
    return { key: a + '_' + b, x: x + (chance(a, b, 1) - .5) * s * .62, y: y + (chance(a, b, 2) - .5) * s * .62 };
  };
  for (let r = -1; r * 1.5 * s < m.H + 2 * s; r++) for (let q = -1; q * w < m.W + 2 * s; q++) {
    const x = w * (q + (r & 1) / 2), y = 1.5 * s * r, c = { x, y, on: true, seen: true, luck: chance(q, r), pts: [], near: [] };
    for (let i = 0; i < 6; i++) { const a = (60 * i - 30) * Math.PI / 180; c.pts.push(corner(x + s * Math.cos(a), y + s * Math.sin(a))); }
    c.pts.forEach((p, i) => {
      const n = c.pts[(i + 1) % 6], key = p.key < n.key ? p.key + '|' + n.key : n.key + '|' + p.key, e = isle.edges.get(key);
      if (e) { e.cells.push(c); c.near.push(e.cells[0]); e.cells[0].near.push(c); } else isle.edges.set(key, { a: p, b: n, cells: [c] });
    });
    isle.cells.push(c);
  }
  // The abyss itself: deep blue with a few stars. Mist drifts over it in drawIsle.
  const deep = isle.deep = document.createElement('canvas'), x = deep.getContext('2d');
  deep.width = isle.canvas.width; deep.height = isle.canvas.height;
  x.scale(k, k);
  const g = x.createRadialGradient(m.W / 2, m.H * .55, 0, m.W / 2, m.H * .55, Math.hypot(m.W, m.H) * .6);
  g.addColorStop(0, '#02040b'); g.addColorStop(.55, '#0a1428'); g.addColorStop(1, '#16294a');
  x.fillStyle = g; x.fillRect(0, 0, m.W, m.H);
  for (let i = 0; i < 90; i++) { x.globalAlpha = .15 + .6 * chance(i, 5); x.fillStyle = '#dcebff'; const z = .6 + 1.3 * chance(i, 9); x.fillRect(chance(i, 1) * m.W, chance(i, 3) * m.H, z, z); }
  isle.cliff = document.createElement('canvas');
  isle.cliff.width = deep.width; isle.cliff.height = deep.height;
}
/* A resized window gets a new crust with just as much of it missing. */
function reshapeIsle() {
  if (!isle) return;
  const { breaks, fallen } = isle;
  shapeIsle();
  for (let i = 0; i < breaks; i++) drop(loosePlates(i), { at: 0 });
  weigh();
  for (const p of fallen) drop(isle.cells.filter(c => c.on && c.owner === p), { at: 0 });
}
/* How far each plate lies from ground that has to stay: under the piles, under the players still
   in, and the bridges between them. Each remembers whose ground it is nearest to. */
function weigh() {
  const m = isle.m, at = id => ({ x: parseFloat($(id).style.left), y: parseFloat($(id).style.top) }), a = at('spot-draw'), b = at('spot-discard');
  const core = isle.core = { x: (a.x + b.x) / 2, y: (m.high + m.low) / 2 + 6, w: 2 * m.col + m.ph + 44, h: m.low - m.high + 44 };
  const pads = isle.pads.filter(i => spots[i]).map(i => {
    const s = spots[i], to = { x: Math.max(core.x - core.w / 2 + 30, Math.min(core.x + core.w / 2 - 30, s.x)), y: core.y };
    return { i, box: s, to };
  });
  for (const c of isle.cells) {
    c.d = boxGap(c, core);
    c.owner = null;
    let own = Infinity;
    for (const p of pads) {
      const d = Math.min(boxGap(c, p.box), lineGap(c, p.box, p.to, m.phone ? 26 : 44));
      if (d < own) { own = d; if (c.d > 0) c.owner = p.i; }
    }
    c.home = Math.min(c.d, own);
  }
}
function loosePlates(turn) {
  weigh();
  const { m, s } = isle, loose = new Set(isle.cells.filter(c => c.on && c.home > s * .35)), far = c => c.home * (.72 + .56 * c.luck);
  const inside = c => Math.min(c.x, m.W - c.x, c.y - 24, m.H - m.bar - c.y);       // from the edge of what you can see
  const take = new Set(turn ? [] : [...loose].filter(c => inside(c) < s * (.9 + .7 * c.luck)));       // first of all the whole rim
  const left = loose.size - take.size, goal = take.size + Math.max(3, Math.ceil(left * (turn ? .42 : .15)));
  // After that always the outermost plate with a free edge, so that no holes open in solid ground.
  while (take.size < goal) {
    let best = null;
    for (const c of loose) if (!take.has(c) && (!best || far(c) > far(best)) && (inside(c) < 0 || c.near.some(n => !n.on || take.has(n)))) best = c;
    if (!best) break;
    take.add(best);
  }
  return [...take];
}
/* Let plates go. Whatever is no longer joined to the middle goes with them. */
function drop(cells, { at = performance.now(), whole = null } = {}) {
  const take = new Set(cells), T = Math.max(0.6, speed), rnd = (a, b) => a + Math.random() * (b - a);
  for (const c of take) c.on = false;
  const held = new Set(isle.cells.filter(c => c.on && boxGap(c, isle.core) === 0)), queue = [...held];
  while (queue.length) for (const n of queue.pop().near) if (n.on && !held.has(n)) { held.add(n); queue.push(n); }
  for (const c of isle.cells) if (c.on && !held.has(c)) { c.on = false; take.add(c); }
  if (!at || calm.matches) { for (const c of take) c.seen = false; isle.dirty = true; return; }
  if (whole) { isle.plates.push({ cells: [...take], ...whole, open: false }); return; }
  const order = [...take].sort((a, b) => b.home - a.home), most = order[0]?.home || 1, left = new Set(order);
  for (const first of order) {
    if (!left.delete(first)) continue;
    const group = [first], size = 1 + Math.floor(Math.random() * 5);
    for (let i = 0; i < group.length && group.length < size; i++) for (const n of group[i].near) if (group.length < size && left.delete(n)) group.push(n);
    const x = group.reduce((t, c) => t + c.x, 0) / group.length, y = group.reduce((t, c) => t + c.y, 0) / group.length;
    isle.plates.push({ cells: group, x, y, at: at + (260 + (1 - first.home / most) * 620 + rnd(0, 380)) * T, life: rnd(1150, 1900) * T, spin: rnd(-1.1, 1.1), open: false });
    if (isle.rocks.length < 16 && Math.random() < .3) isle.rocks.push({ x: x + rnd(-20, 20), y: y + rnd(-10, 30), r: rnd(.12, .3) * isle.s, turn: rnd(0, 6), from: at + 1500 * T });
  }
}
/* Where something standing on a falling plate is: shared by the rock and by the cards on it. */
const plunge = (q, spin) => ({ s: 1 - .9 * Math.pow(q, 1.35), down: isle.m.H * .13 * q * q, turn: spin * q * q, fade: q < .62 ? 1 : 1 - (q - .62) / .38 });

function feltAt(x, y) {
  const css = n => rgbOf(getComputedStyle(document.documentElement).getPropertyValue(n).trim()), { W, H } = isle.m, q = r => Math.min(1, Math.hypot((x - W / 2) / (W * r[0]), (y - H * .42) / (H * r[1])));
  if (!tint) return blend(css('--felt'), css('--felt-deep'), q([.75, .6]));
  const c = css('--' + tint), dark = [28, 12, 24];
  return blend(blend(dark, c, .52), blend(dark, c, .24), q([.8, .7]));
}
const trace = (path, c) => { c.pts.forEach((p, i) => (i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y))); path.closePath(); };

function drawIsle(now) {
  const { ctx, m, k, s } = isle, dt = Math.min(.05, (now - isle.last) / 1000), rnd = (a, b) => a + Math.random() * (b - a);
  isle.last = now;
  puffs = puffs || [glow(226, 220, 232), glow(168, 158, 176), glow(112, 102, 120)];
  isle.fog = isle.fog || glow(120, 160, 215);
  for (const p of isle.plates) if (!p.open && now >= p.at) {
    p.open = isle.dirty = true;
    for (const c of p.cells) c.seen = false;
    p.tone = `rgb(${feltAt(p.x, p.y)})`;
    p.shape = new Path2D();
    for (const c of p.cells) trace(p.shape, c);
    for (let i = 0; i < Math.min(16, 3 + p.cells.length * 2); i++) { const c = p.cells[i % p.cells.length]; isle.dust.push({ x: c.x + rnd(-s, s), y: c.y + rnd(-s, s), vx: rnd(-26, 26), vy: rnd(-40, 22), life: 0, max: rnd(.6, 1.3), size: s * rnd(.7, 1.6) }); }
  }
  isle.plates = isle.plates.filter(p => now < p.at + p.life);
  if (isle.dirty) {
    isle.dirty = false;
    isle.ground = new Path2D();
    isle.rim = new Path2D();
    for (const c of isle.cells) if (c.seen) trace(isle.ground, c);
    for (const e of isle.edges.values()) if (e.cells.length === 2 && e.cells[0].seen !== e.cells[1].seen) { isle.rim.moveTo(e.a.x, e.a.y); isle.rim.lineTo(e.b.x, e.b.y); }
    // The rock under the isle, seen below its edges.
    const x = isle.cliff.getContext('2d'), deep = m.phone ? 26 : 44, steps = 9;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, isle.cliff.width, isle.cliff.height);
    for (let i = steps; i > 0; i--) {
      x.setTransform(k, 0, 0, k, (i % 2 ? .8 : -.8) * k, i / steps * deep * k);
      x.fillStyle = `rgb(${blend([134, 96, 92], [18, 14, 32], Math.pow(i / steps, .7))})`;
      x.fill(isle.ground);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(isle.deep, 0, 0);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const t = calm.matches ? 0 : now / 1000;
  for (let i = 0; i < 7; i++) {
    const size = Math.max(m.W, m.H) * (.45 + .3 * chance(i, 21)), span = m.W + size;
    ctx.globalAlpha = .1 + .08 * Math.sin(t * .35 + i * 2);
    ctx.drawImage(isle.fog, ((chance(i, 22) * span + t * (9 + 9 * chance(i, 23))) % span) - size, m.H * chance(i, 24) - size / 2 + Math.sin(t * .2 + i) * 20, size, size * .7);
  }
  ctx.globalAlpha = 1;
  for (const r of isle.rocks) {
    if (now < r.from) continue;
    const y = r.y + Math.sin(t * .9 + r.turn) * 6, a = r.turn + t * .12;
    ctx.globalAlpha = Math.min(1, (now - r.from) / 900);
    for (const [o, tone] of [[r.r * .5, '#2a2030'], [0, '#5d4350']]) {
      ctx.fillStyle = tone;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const v = a + i * Math.PI / 3, z = r.r * (.75 + .5 * chance(i, r.r)); ctx.lineTo(r.x + Math.cos(v) * z, y + o + Math.sin(v) * z * .8); }
      ctx.fill();
    }
  }
  for (const p of isle.plates) {
    if (!p.open) continue;
    const f = plunge((now - p.at) / p.life, p.spin);
    ctx.save();
    ctx.globalAlpha = f.fade;
    ctx.translate(p.x, p.y + f.down);
    ctx.rotate(f.turn);
    ctx.scale(f.s, f.s);
    ctx.translate(-p.x, -p.y);
    ctx.lineWidth = 1;
    for (const [o, tone] of [[s * .5, '#1d1626'], [s * .3, '#493441'], [s * .14, '#7d5a57'], [0, p.tone]]) {
      ctx.save(); ctx.translate(0, o); ctx.fillStyle = ctx.strokeStyle = tone; ctx.fill(p.shape); ctx.stroke(p.shape); ctx.restore();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(isle.cliff, 0, 0);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = 1.4;
  ctx.fill(isle.ground);
  ctx.stroke(isle.ground);
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f9dcaea0'; ctx.lineWidth = 2;
  ctx.stroke(isle.rim);
  // Plates about to go: cracks run around them and widen.
  for (const p of isle.plates) {
    if (p.open || now < p.at - 520) continue;
    const q = 1 - (p.at - now) / 520, mine = new Set(p.cells);
    ctx.beginPath();
    for (const c of p.cells) c.pts.forEach((a, i) => {
      const b = c.pts[(i + 1) % 6], e = isle.edges.get(a.key < b.key ? a.key + '|' + b.key : b.key + '|' + a.key);
      if (e.cells.every(x => mine.has(x))) return;
      ctx.moveTo(a.x + rnd(-1, 1) * q, a.y + rnd(-1, 1) * q); ctx.lineTo(b.x + rnd(-1, 1) * q, b.y + rnd(-1, 1) * q);
    });
    ctx.strokeStyle = `rgba(6,8,18,${.35 + .65 * q})`; ctx.lineWidth = .5 + 3.5 * q;
    ctx.stroke();
  }
  for (let i = isle.dust.length - 1; i >= 0; i--) {
    const d = isle.dust[i];
    d.life += dt;
    const q = d.life / d.max;
    if (q >= 1) { isle.dust.splice(i, 1); continue; }
    d.x += d.vx * dt; d.y += d.vy * dt;
    const z = d.size * (1 + q);
    ctx.globalAlpha = .3 * (1 - q);
    ctx.drawImage(puffs[1], d.x - z / 2, d.y - z / 2, z, z);
  }
  ctx.globalAlpha = 1;
}

const rumble = (power, ms) => { if (!calm.matches) $('table').animate({ translate: Array.from({ length: 9 }, (_, i) => (i % 8 ? `${(Math.random() - .5) * power * 2}px ${(Math.random() - .5) * power * 2}px` : '0 0')) }, ms); };
/* The start of a final duel, and every round of it that is used up. */
function crumble() {
  if (!isle) raiseIsle();
  isle.pads = game.alive().map(p => p.i);
  sfx('crumble', { big: !isle.breaks });
  drop(loosePlates(isle.breaks));
  rumble(isle.breaks++ ? 4 : 8, 900 * Math.max(0.6, speed));
}
/* The ground under a player gives way, with their name and cards on it. */
function plummet(i) {
  const T = Math.max(0.6, speed), s = spots[i], hold = 520 * T, life = 1350 * T, spin = (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .3);
  const things = [...game.players[i].hand.map(c => els.get(c.id)), $('seat' + i)];
  sfx('fall', { ms: life, hold, pan: panOf(s.x) });
  rumble(5, hold);
  drop(isle.cells.filter(c => c.on && c.owner === i), { whole: { x: s.x, y: s.y, at: performance.now() + hold, life, spin } });
  isle.fallen.push(i);
  for (const e of things) {
    if (calm.matches) { animate(e, { opacity: [1, 0] }, 400); continue; }
    const r = e.getBoundingClientRect(), at = getComputedStyle(e).transform.replace('none', ''), x = r.x + r.width / 2 - s.x, y = r.y + r.height / 2 - s.y;
    const steps = Array.from({ length: 13 }, (_, n) => {
      const f = plunge(n / 12, spin), cos = Math.cos(f.turn), sin = Math.sin(f.turn);
      return { transform: `translate(${(x * cos - y * sin) * f.s - x}px, ${(x * sin + y * cos) * f.s - y + f.down}px) ${at} rotate(${f.turn}rad) scale(${f.s})`, opacity: f.fade };
    });
    e.animate(steps, { duration: life, delay: hold, fill: 'both' });
  }
}
/* The end: the players fall in order, last place first. Whoever won the game stays on the isle. If
   somebody had already won before the final duel, its winner falls too, as the last one. */
async function finale(ranking) {
  const g = game, m = metrics(), T = Math.max(0.6, speed), on = ranking.filter(r => isle.pads.includes(r.p));
  const places = [...new Set(on.map(r => r.place))].sort((a, b) => b - a);
  document.body.classList.add('finale');
  for (const c of [...g.draw, ...g.discard, ...g.piles.flatMap(p => p.cards)]) animate(els.get(c.id), { opacity: [1, 0] }, 500 * T);
  await wait(650 * T);
  if (g !== game) return;
  weigh();
  const title = (cls, top, name, ms) => {
    const e = effect(`<div class="${cls}"><b>${top}</b><span>${name}</span></div>`, ms, { x: m.W / 2, y: m.cy, size: Math.min(m.W, 640) });
    if (!calm.matches) animate(e, { scale: [.5, 1.12, 1], opacity: [0, 1, 1] }, 420 * T);
    return e;
  };
  for (const place of places) {
    const who = on.filter(r => r.place === place);
    if (place === 1) {
      say(`${who.map(r => nameOf(r.p)).join(' and ')} ${who.length > 1 ? 'win' : verb(who[0].p, 'win', 'wins')} the game.`);
      song(g);
      sfx('winner');
      title('winner', 'Winner', who.map(r => nameOf(r.p)).join(' & '), 1e8);
      { const k = m.phone ? .66 : 1; setTimeout(() => { if (g === game) { M.blow(m.W / 2, m.cy, 260 * k, GOLD, { n: 80, cracks: 0, wave: false }); quake(10, 520); } }, 210 * T); M.cast?.({ k: 'rays', x: m.W / 2, y: m.cy, w: 1900 * k, s0: .3, pow: 4, life: 5200, c: '#ffd98a', c2: '#ff8a2e', a: .85, in: .05, out: .2 }); M.cast?.({ k: 'glow', x: m.W / 2, y: m.cy, w: 1100 * k, life: 5200, c: '#ff9a2e', a: .5, in: .05, out: .2 }); M.motes(m.W / 2, m.cy + 100, 50, GOLD, { dx: m.W * .4, dy: 160, delay: [0, 3000] }); }
      confetti();
      await wait(3600 * T);
      return;
    }
    say(`${who.map(r => nameOf(r.p)).join(' and ')} ${who.length > 1 ? 'fall' : verb(who[0].p, 'fall', 'falls')}: ${ordinal(place)} place.`);
    const e = title('placing', ordinal(place), who.map(r => nameOf(r.p)).join(' & '), 1900 * T);
    for (const r of who) plummet(r.p);
    await wait(1600 * T);
    if (g !== game) return;
    animate(e, { opacity: [1, 0] }, 250 * T);
    await wait(300 * T);
    if (g !== game) return;
  }
  song(g);      // the winner had left the ground before
  await wait(500 * T);
}
function confetti() {
  const m = metrics(), g = game;
  for (const [ms, s] of [[0, -1], [30, 1], [700, -1], [900, 1], [1700, -1], [1800, 1]]) { sfx('pop', { pan: s * .8 }, ms); setTimeout(() => { if (g !== game) return; const x = s < 0 ? 0 : m.W, y = m.H * .78; M.flash(x, y, 240, '#fff0c8'); M.sparks(x, y, 18, GOLD, { way: s < 0 ? -1 : -2.14, wide: .9, speed: [300, 1100] }); M.confetti(x, y, m.phone ? 60 : 90, s < 0 ? -1.02 : -2.12, Math.min(1.15, m.H / 800)); }, ms); }
}

const names = list => { const n = list.map(nameOf); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]; };

/* ---------- what the engine reports, turned into motion ---------- */
const on = {
  async start() { layout(); await curtain; curtain = null; await wait(300); },
  modeRoll, modWheel,
  async deal() {
    const order = [];
    for (let r = 0; r < 10; r++) for (const p of game.players) if (p.hand[r]) order.push(p.hand[r]);
    await move(order, { each: 45, hold: 450 });
  },
  async starters() { await move(game.piles.map(p => p.cards[0]), { each: 150 }); if (shown) { say('', false); } },
  async countdown() {
    const strikers = game.has(game.racers()[0], 'first') ? game.racers() : null, mine = strikers?.some(p => p.i === 0), list = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];      // several have First Strike: only they race
    say(strikers ? `${list(strikers.map(p => nameOf(p.i)))} have First Strike. ${mine ? 'The first of you' : 'The first of them'} to play a card starts.` : innerWidth < 760 ? 'Get ready. Match the number on a pile.' : 'Get ready. First to play a matching number on either pile starts.', false);
    for (const n of ['2', '1']) { sfx('count'); await big(n, 850, 'gold', true); await wait(150); }
    shown = starters = true; turnedAt = performance.now();
    layout();
    sfx('go');
    big('Go!', 500, 'gold', true);
    say('', false);
  },
  async noOpening() { say('Nobody holds a matching number. New starter cards.'); await wait(1300 * speed); },
  async opened({ p }) { sfx('first', { me: p === 0 }); waiting = null; sel = []; if (p !== 0) dropped = null; if (game.racers().length > 1) say(`${nameOf(p)} ${verb(p, 'win', 'wins')} the race and ${verb(p, 'start', 'starts')}.`); layout(); },
  async turn({ p }) {
    tally.hide();
    lifted = null;
    zeroing = false;
    if (p !== 0) newest = new Set();
    if (game.due) owes = p;
    if (p === 0) sfx('turn');
    layout(); magazine(true);
    tip();
    if (game.duel && !game.duel.final && performance.now() - ammo.fired < 90) { const n = game.turnsLeft(p); say(n === 1 ? `Last turn for ${p === 0 ? 'you' : nameOf(p)}.` : `${nameOf(p)} ${verb(p, 'have', 'has')} ${plural(n, 'turn')} left.`); await wait(520 * speed); }      // a round is over
    if (p === 0 && game.duel && !game.duel.fresh && game.turnsLeft(0) === 1) { const g = game; await big('Your last turn', 900, 'red'); if (g !== game) return; }
    if (game.due) await wait(650 * speed);        // time to see what is coming
  },
  async again({ p }) {
    say(p === 0 ? 'Play again.' : `${nameOf(p)} plays again.`, false);
    layout();
    tip();
    const own = thrownLast.n === 6 && worn('six', p);
    if (own) { const m = metrics(); FX.six[own]({ ...actors(p, 0), ...landings(p), W: m.W, H: m.H, count: thrownLast.laid }); } else againCircle();
    await wait((p === 0 ? 450 : 950) * speed);      // you may already pick your next card
  },
  async play({ p, cards, count, chained, extra, quiet }) {
    const n = cards[0].n, many = cards.length > 1 ? `${cards.length} × ${n}` : cardName(cards[0]);
    if (extra) sfx('added');
    thrownLast = { n, count, laid: cards.length + (extra ? thrownLast.laid : 0), chained: chained || !!extra && thrownLast.chained };
    say(extra ? `${nameOf(p)} ${verb(p, 'add', 'adds')} ${many}: ${count} together.` : `${nameOf(p)} ${verb(p, 'play', 'plays')} ${many}.${chained ? ` Fresh card: counts as ${count}.` : ''}`);
    if (quiet === 'off' && game.nofx && !extra) say(`No effect: ${game.nofx.by === 0 ? 'your' : nameOf(game.nofx.by) + '’s'} Power Switch has turned card effects off.`);
    dropped = null;
    if (!game.lock) tint = null;
    await throwDown(cards);
    if (quiet === 'off') MX.cross(cards);
  },
  async draw({ p, cards, why }) {
    if (!cards.length) return;
    lastDraw = { p, why };
    if (p === 0 && why === 'dilemma') return MX.showDrawn(cards);
    if (why === 'refill') zeroing = zeroing && waiting?.kind === 'zero';
    const n = plural(cards.length, 'card');
    if (why === 'penalty') say(`${nameOf(p)} ${verb(p, 'draw', 'draws')} ${n} from the 7s.`);
    else if (why === 'tie') say(`Tied: ${nameOf(p) === 'You' ? 'you draw' : nameOf(p) + ' draws'} up to 3 cards.`);
    else if (why === 'refill') say(`${nameOf(p)} ${verb(p, 'get', 'gets')} ${n} back.`);
    else if (why === 'choice') say(`${nameOf(p)} ${verb(p, 'draw', 'draws')} a card.`);
    else if (why === 'nine') say(`${nameOf(p)} ${verb(p, 'draw', 'draws')} a new hand of ${cards.length}.`);
    else if (MX.WHY[why]) say(`${nameOf(p)} ${verb(p, 'draw', 'draws')} ${n} ${MX.WHY[why]}.`);
    if (p === 0) newest = new Set(why === 'nine' ? [] : cards.map(c => c.id));
    if (overfull(p) && !calm.matches) return river(p, cards, 'draw');
    await (why === 'nine' ? lifted?.p === p && !calm.matches ? bestow(p, cards) : volley(p, cards) : move(cards, { each: 90 }));
  },
  async discard({ p, cards, why }) {
    if (!cards.length) return;
    say(why === 'zero' ? `${nameOf(p)} ${verb(p, 'lose', 'loses')} ${plural(cards.length, 'card')}.`
      : why === 'nine' ? `${nameOf(p)} ${verb(p, 'discard your', 'discards their')} whole hand.`
      : why === 'letter' ? `Complaint Letter: ${nameOf(p)} ${verb(p, 'discard', 'discards')} ${cards.length > 1 ? plural(cards.length, '10') : 'a 10'}.`
      : why === 'leech' ? `Leecher: ${nameOf(p)} ${verb(p, 'lose', 'loses')} ${plural(cards.length, 'card')} and ${verb(p, 'draw', 'draws')} one.`
      : `${nameOf(p)} ${verb(p, 'discard', 'discards')} ${plural(cards.length, 'card')}.`);
    dropped = null;
    tip();
    if (why === 'five') {
      const own = worn('five', p), done = burn(cards, own ? FX.five[own] : undefined);
      return p === 0 && moreToBurn ? wait(220 * speed) : done;
    }
    if (why === 'nine') return smoke(cards);
    if (why === 'zero') for (const c of cards) { const q = els.get(c.id).getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; M.flash(x, y, q.height * 1.9, '#ff4a5e', { life: 300 }); M.cast?.({ k: 'slash', x, y: y - q.height * .3, w: q.height * 1.7, h: q.height * 1.7, rot: between(-.7, .7), life: 330, c: '#ffe0d8', c2: '#ff2f4a', in: 0, out: .3 }); M.sparks(x, y, 12, '#ff9a8a', { speed: [120, 560], c2: '#ff1f3a' }); quake(3, 160); }
    if (why === 'zero' && zeroing) { move(cards, { each: 0 }); return wait(140 * speed); }      // the next pick need not wait
    await move(cards, { each: 90 });
  },
  async endTurn() { layout(); tip(); },
  async pass({ p }) { sfx('pass'); say(`${nameOf(p)} ${verb(p, 'pass', 'passes')}.`); await wait(350 * speed); },
  /* Airstrike: a 3 has sent the discard pile to the next player. */
  async strike({ p, cards }) {
    owes = game.opponents(p).length === 1 ? game.opponents(p)[0].i : game.nextFrom(p);
    say(`${nameOf(owes)} must answer with a 3 or take the discard pile: ${plural(cards, 'card')}.`);
    layout();
    sfx('penalty', { n: cards });
    if (!calm.matches) { const m = metrics(), a = centre('discard'), h = handSpot(owes); M.arrows(a.x, a.y, h.x, h.y, m.ph * .3, '#ff6a5c', { a: .8 }); }
    raisePenalty();
    await wait(800 * speed);
  },
  async strikeEmpty() { say('The discard pile is empty, so the 3 does nothing.'); await wait(700 * speed); },
  async pickup({ p, cards, by }) {
    settleStack();
    say(cards.length ? `${nameOf(p)} ${by === undefined ? verb(p, 'pick', 'picks') + ' up' : verb(p, 'take', 'takes')} the discard pile: ${plural(cards.length, 'card')}.` : 'The discard pile is empty.');
    if (cards.length) { sfx('gather'); const m = metrics(), at = centre('discard'); const h = handSpot(p); M.arrows(at.x, at.y, h.x, h.y, m.ph * .3, GOLD, { a: .7 }); }
    if (overfull(p) && !calm.matches) return river(p, cards, 'discard');
    await move(cards, { each: 60 });
  },
  /* 1: two bolts leap to the pile that wakes up. With The Wake from the store, a wake runs through the water to it. */
  /* Highway: the pile in play and the discard pile pass each other, both face down, and then the new top card is slowly turned. The others stay as they are. */
  async highway({ p }) {
    const g = game, pile = g.pile().cards, top = g.top(), slow = calm.matches ? 0 : 1100 * Math.max(.6, speed);
    settleStack();
    say(`Highway: the pile in play and the discard pile change places.`);
    for (const c of pile) veiled.add(c.id);
    await move([...g.discard.slice(-4), ...pile.slice(-4)], { each: 0, hold: 950, flight: 850 });
    if (g !== game) return;
    await wait(200 * speed);
    const face = els.get(top.id).firstChild;
    face.style.transitionDuration = slow + 'ms'; face.style.transitionTimingFunction = 'ease-in-out';
    sfx('reveal'); veiled.delete(top.id); layout();
    await wait(slow + 80);
    face.style.transitionDuration = face.style.transitionTimingFunction = '';
    if (g !== game) return;
    say(`${Trinity.isWild(top) ? 'Wild' : SUIT_NAME[top.s]} ${top.n} is turned up, and ${p === 0 ? 'you play' : `${nameOf(p)} plays`} again.`);
    tip(); await wait(300 * speed);
  },
  async swapPiles({ times }) {
    const m = metrics(), g = game, T = Math.max(.6, speed), SWEEP = 950 * T, on = g.active, sweeps = times % 2 ? [[1 - on, on]] : [[on, 1 - on], [1 - on, on]];
    say(times % 2 ? 'The play piles swap.' : 'The play piles swap and swap back.');
    const own = worn('one', g.turn) === 'wake' ? null : 'standard'; if (!own || calm.matches) sfx('water', { ms: SWEEP, n: sweeps.length, pan: panOf(centre('pile' + sweeps[0][0]).x), to: panOf(centre('pile' + sweeps[0][1]).x) });
    if (calm.matches) { layout(); return wait(600 * speed); }
    const rising = times % 2 ? g.piles[on].cards.slice(-4).map(c => els.get(c.id)) : [];
    for (const e of rising) e.style.transitionDelay = (own ? 130 * T : SWEEP * .62) + 'ms';      // it turns when the wake gets there
    layout();
    if (own) {
      const lies = sweeps.length === 2, where = (i, n) => ({ ...centre('pile' + i), w: n && lies ? m.ph : m.pw, h: n && lies ? m.pw : m.ph }), order = sweeps[0], ms = FX.one[own]({ ...actors(0, 0), W: m.W, H: m.H, hops: sweeps.length, piles: order.map(where), rock(n, i, [dx, dy]) { const d = Math.hypot(dx, dy) || 1; for (const c of g.piles[order[n]].cards.slice(-4)) els.get(c.id).firstChild.animate({ translate: ['0 0', `${dx / d * 8}px ${dy / d * 8}px`, '0 0'], filter: ['brightness(2.6)', 'brightness(1.4)', 'brightness(1)'], offset: [0, .3, 1] }, { duration: 300 * T, easing: 'ease-out' }); } });
      await wait((ms + 260) * T);
      for (const e of rising) e.style.transitionDelay = '';
      return;
    }
    sweeps.forEach(([from, to], n) => {
      const a = centre('pile' + from), b = centre('pile' + to);
      M.wake(a.x, a.y, b.x, b.y, m.ph * 1.3, 2100, { delay: n * 950 });
      for (const [k, at] of [[from, .04], [to, .85]]) g.piles[k].cards.slice(-4).forEach(c => els.get(c.id).firstChild.animate({ translate: ['0 0', '0 -7px', '0 5px', '0 -2px', '0 0'], rotate: ['0deg', '-1.6deg', '1.2deg', '-.5deg', '0deg'] }, { duration: 900 * T, delay: (n + at) * SWEEP, easing: 'ease-in-out' }));      // the piles rock on it
    });
    await wait(sweeps.length * SWEEP + 420 * T);
    for (const e of rising) e.style.transitionDelay = '';
  },
  /* Colosseum: two cards off the draw pile, at the start of every turn. */
  async burn({ cards }) { say(`Colosseum: ${plural(cards.length, 'card')} from the draw pile ${cards.length > 1 ? 'are' : 'is'} discarded.`); settleStack(); await move(cards, { each: 90, hold: 320 }); },
  async ranOut() { sfx('tie'); say('The draw pile is empty. Everyone goes into the final duel, and the cards in your hand are your life.'); layout(); await wait(1200 * speed); },
  async dry({ p }) { say(`The draw pile is empty, so there is no new hand for ${p === 0 ? 'you' : nameOf(p)}.`); layout(); await wait(800 * speed); },
  async lootPile() { say('Loot: 8 cards go to the discard pile.'); await move(game.discard, { each: 60 }); },
  async overpaid({ p, n }) { say(`${nameOf(p)} ${verb(p, 'have', 'has')} to discard ${n}, and ${verb(p, 'have', 'has')} no card left after it.`); layout(); await wait(1000 * speed); },
  async swapHands({ p, target, left, total, reload }) {
    if (p === 0 && total > 1) { tally.show('swap', Math.max(total - left, tally.now?.n || 1), total); tally.used(total - left); }      // also when there was nobody to choose between
    say(reload ? `${nameOf(p)} ${verb(p, 'take', 'takes')} ${target === 0 ? 'your hand' : `the hand of ${nameOf(target)}`}.` : `${nameOf(p)} ${verb(p, 'swap', 'swaps')} hands with ${target === 0 ? 'you' : nameOf(target)}.`);
    sfx('trade');
    { const lies = i => { const q = swapping && plan?.cell.get(i); return q ? { x: q.x, y: q.y + plan.h * .8 } : handSpot(i); }, a = lies(p), b = lies(target), s = M.small?.() || 1, d = Math.hypot(b.x - a.x, b.y - a.y) || 1, ox = -(b.y - a.y) / d * 46 * s, oy = (b.x - a.x) / d * 46 * s; M.arrows(a.x + ox, a.y + oy, b.x + ox, b.y + oy, 40 * s, GOLD, { life: 1250 }); M.arrows(b.x - ox, b.y - oy, a.x - ox, a.y - oy, 40 * s, '#e8d2a4', { life: 1250 }); setTimeout(() => { for (const at of [a, b]) { M.aura(at.x, at.y, 300 * s, GOLD, { life: 700 }); M.leaves(at.x, at.y, 9); } }, 620 * speed); }
    if (!left) swapping = null;      // with more 2s to use the hands stay where they are
    await move([...game.players[p].hand, ...game.players[target].hand], { each: 30, hold: 650 });
  },
  async color({ p, color, locked }) {
    say(`${nameOf(p)} ${locked ? verb(p, 'lock', 'locks') + ' the colour on' : verb(p, 'choose', 'chooses')} ${SUIT_NAME[color]}.`);
    layout();
    tip();
    const g = game;
    if (locked && !calm.matches) setTimeout(() => { if (g === game && g.lock?.by === p) FX.breeze?.draught({ ...actors(0, p), live: () => g === game && !g.over, holds: () => g.lock?.by === p && g.lock.color === color, spots: () => { const m = metrics(); return [{ x: m.W / 2, y: m.cy }, handSpot(p)]; } }, TONE[color]).catch(() => {}); }, (p === 0 ? 800 : 1220) * Math.max(.6, speed));
    await chooseSuit(color, locked, p === 0, p);
  },
  async lockHolds() {
    sfx('rattle');
    say('The colour is locked, so it does not change.');
    if (!calm.matches) animate($('padlock'), { rotate: ['0deg', '-16deg', '14deg', '-9deg', '0deg'] }, 420);
    await wait(700 * speed); },
  async unlock() { sfx('unlock'); say('The colour lock ends.'); bound = false; tint = null; layout(); },
  async chain({ p, pending }) {
    owes = game.opponents(p).length === 1 ? game.opponents(p)[0].i : game.nextFrom(p);
    pending = owing();
    say(`${nameOf(owes)} must answer with a 7 or ${game.rules.arms ? 'discard' : 'draw'} ${pending}.`);
    layout();
    { const own = worn('seven', p), g = game; if (own) { await FX.seven[own](actors(p, owes)); if (g !== game) return; } }
    sfx('penalty', { n: pending });
    raisePenalty();
    await wait(800 * speed);
  },
  async skip({ p, who }) {
    const g = game, own = worn('eight', p);
    for (const [k, i] of who.entries()) {      // one after the other, each with a blow of its own
      say(`${nameOf(i)} ${verb(i, 'are', 'is')} skipped${game.duel?.final && who.indexOf(i) === k ? `, and that costs ${i === 0 ? 'you' : 'them'} a turn` : ''}.`);
      if (own) FX.eight[own]({ ...actors(p, i), nth: k }); else skipSign(i, k);
      await wait((k < who.length - 1 ? 850 : 950) * speed);
      if (g !== game) return;
    }
  },
  async reverse({ times }) {
    const odd = times % 2, starter = thrownLast.n === 10 && thrownLast.chained;
    say(starter && times > 1 ? `The starter 10 counts too, so that makes ${times}: ${odd ? 'direction reversed' : 'same direction'}.` : odd ? 'Play direction reversed.' : `${times} × 10 cancel each other out: same direction.`);
    spinCoin(times); { const own = worn('ten', game.turn); if (own) { const m = metrics(); FX.ten[own]({ ...actors(0, 0), back: !odd, dir: game.dir, x: m.W / 2, y: m.cy, w: $('token').clientWidth }); } } layout(); await wait(150 * speed); },
  async reshuffle({ empty, under, discard }) { sfx('shuffle'); settleStack(); say(empty ? `The draw pile ran out. ${!under ? 'The discard pile is' : `The cards under both play piles${discard ? ' and the discard pile' : ''} are`} shuffled into a new one.` : 'The discard pile is shuffled back into the draw pile.'); layout(); await wait(600 * speed); },
  async bonus({ p, kind, target }) {
    layout(); tip();
    if (kind === 'zeros') return say(`${royal() ? 'Four 0s' : 'All four 0s'}! ${nameOf(p)} ${verb(p, 'eliminate', 'eliminates')} ${target === 0 ? 'you' : nameOf(target)}.`);
    say(`All four 6s! ${nameOf(p)} ${game.finished.length ? `${verb(p, 'take', 'takes')} ${ordinal(game.finished.length + 1)} place` : verb(p, 'win', 'wins')}.`);
    crowned = true;
    await exodia(p);
  },
  async outWaiting({ p }) { if (lives()) { say(`${nameOf(p)} ${verb(p, 'have', 'has')} no cards left, and ${verb(p, 'are', 'is')} out unless the 7s come back around.`); return wait(900 * speed); } say(`${nameOf(p)} ${verb(p, 'are', 'is')} out of cards, unless the ${game.strike ? 3 : 7}s come back around.`); await wait(900 * speed); },
  async duelStart({ a, b }) {
    say(`${nameOf(a)} ${verb(a, 'challenge', 'challenges')} ${b === 0 ? 'you' : nameOf(b)} to a duel. ${nameOf(b)} ${verb(b, 'start', 'starts')}, with ${plural(game.turnsLeft(b), 'turn')} each.${game.paused ? ` The final duel waits with ${plural(game.paused.rounds, 'round')} left.` : ''}`);
    layout();
    tip();
    // The duel's own music takes over when the rift reaches the opponent.
    const g = game, own = worn('duel', a), strikes = () => { if (g === game && g.duel && !g.duel.final) TrinitySound?.music?.('duel'); };
    if (own) await FX.duel[own]({ ...actors(a, b), spots: () => [handSpot(a), handSpot(b)], hit() { strikes(); if (g.players.some(p => p.status === 'active' && p.i !== a && p.i !== b)) { sfx('frost', { pan: panTo(b) }); freeze(a, b, handSpot(b), metrics(), Math.max(.6, speed)); } } });
    else { setTimeout(strikes, 240 * Math.max(.6, speed)); await rift(a, b); }
    if (g !== game) return;
    sfx('duel');
    magazine(true);
    await big('Duel', 1100, 'blue');
  },
  /* Another pair of 11s: the duel strikes once more, just as it began. */
  async duelExtend({ p, target, rounds }) {
    say(`Two more 11s: the duel starts over with ${rounds} turns each. ${nameOf(target)} ${verb(target, 'are', 'is')} next, and ${nameOf(p) === 'You' ? 'you' : nameOf(p)} ${verb(p, 'get', 'gets')} the last turn.`);
    layout(); tip();
    const g = game, own = worn('duel', p), T = Math.max(.6, speed), a0 = p;
    if (own) await FX.duel[own]({ ...actors(p, target), spots: () => [handSpot(a0), handSpot(p === a0 ? target : p)], hit() { sfx('frost', { pan: panTo(target) }); } }); else await rift(p, target);
    if (g !== game) return;
    sfx('duel');
    magazine(true);
    if (!calm.matches) animate($('rounds'), { scale: [1, 1.5, 1] }, 700 * T, { easing: 'ease-out' });
    await big(`Back to ${rounds} turns`, 1300, 'blue');
  },
  /* Accountability: p slips out of the duel and is frozen like everybody who sits it out, and the target thaws and takes over. */
  async accountability({ p, target, by }) {
    const g = game, n = g.turnsLeft(target);
    say(`${nameOf(p)} ${verb(p, 'leave', 'leaves')} the duel, and ${target === 0 ? 'you' : nameOf(target)} ${verb(target, 'take', 'takes')} over ${n ? `with ${plural(n, 'turn')} left` : 'with no turns left'}.`);
    iced.delete(target); layout(); tip();
    await rift(p, target);
    if (g !== game) return;
    iced.delete(target); iced.delete(by); iced.add(p);
    layout(); sfx('duel'); magazine(true);
    await big('Accountability', 1200, 'red');
  },
  async duelWon({ p, loser }) {
    say(`${nameOf(p)} ${verb(p, 'win', 'wins')} the duel.`);
    layout();                                        // the others thaw
    await gunshot(p, loser);
    if (p === 0) rampart(loser);
  },
  async duelTie() { sfx('tie'); say('The duel is tied: three more rounds.'); layout(); magazine(true); await wait(1000 * speed); },
  async round({ left, reversed, lost = [] }) {
    layout();
    crumble();
    if (!left) return;
    sfx('round', { n: left });
    say(reversed ? `Reversed after most had played, so that round is over: ${names(lost)} ${lost.length === 1 ? verb(lost[0], 'lose', 'loses') : 'lose'} a turn.` : `${plural(left, 'round')} left.`);
    await wait((reversed ? 2000 : 500) * speed);
  },
  async eliminate({ p, cards, zeros, burst, dry, loot, felled }) {
    const wheeled = burst && lastDraw.p === p && lastDraw.why === 'wheel';
    say(loot ? `${nameOf(p)} ${verb(p, 'are', 'is')} eliminated, and ${loot.to ? nameOf(loot.to) : 'you'} ${verb(loot.to, 'take', 'takes')} ${plural(loot.cards.length, 'card')}.` : dry ? `${nameOf(p)} ${verb(p, 'have', 'has')} no cards left and ${verb(p, 'are', 'is')} out${game.resume !== null && game.resume !== p ? `, so ${game.resume === 0 ? 'you' : nameOf(game.resume)} ${verb(game.resume, 'win', 'wins')} the duel` : ''}.` : burst ? `${wheeled ? 'Four more from the Lucky Wheel: ' : ''}${nameOf(p)} ${verb(p, 'hold', 'holds')} ${cards.length} cards, more than ${game.limitOf(game.players[p])}: eliminated.` : `${nameOf(p)} ${verb(p, 'are', 'is')} eliminated.`);
    const duelled = shotDown?.p === p;
    const cut = () => big(dry ? `${nameOf(p)} ran out of cards` : burst ? `${wheeled ? 'Lucky Wheel' : nameOf(p)}: ${cards.length} cards, only ${game.limitOf(game.players[p])} allowed` : p === 0 || zeros ? 'Eliminated' : `${nameOf(p)} is out`, burst ? 1900 : dry ? 1500 : 1200, 'red');
    if (dry && !calm.matches) { layout(); sfx('out'); quake(6, 320); const s = $('seat' + p).getBoundingClientRect(); M.blow(s.left + s.width / 2, s.top + s.height / 2, 90, '#ff4a4a', { n: 18, cracks: 0 }); return cut(); }
    if (loot && !calm.matches) return plunder(p, loot, zeros, duelled, cut);
    if (calm.matches) { layout(); shotDown = null; if (duelled) TrinitySound?.music?.(afterShot(game) || 'rest'); else await cut(); } else if (duelled) { const d = shotDown; shotDown = null; await dissolve(p, cards, d.wheel ? cut : () => null, d); } else if (burst) await blowUp(p, cards, cut); else await (zeros ? verdict(p, cards, cut, felled) : dissolve(p, cards, cut));
  },
  async finish({ p, place, last }) { game.lastOne = !!last; say(last ? `${nameOf(p)} ${verb(p, 'are', 'is')} the last one standing.` : `${nameOf(p)} ${verb(p, 'finish', 'finishes')} ${ordinal(place)}.`); layout(); if (p === 0 && place === 1) torch(crowned ? 0 : 3400); if (crowned) { crowned = false; crownSong(game); if (place === 1) game.champion = p; return layout(); } if (place === 1) return triumph(p); sfx('place', { won: true }); await big(p === 0 && place === 1 ? 'You win!' : `${nameOf(p)}: ${ordinal(place)}`, 1300); },
  async finalStart({ rounds, standing: last }) { say(last ? `Final duel: whoever runs out of cards is eliminated, and the last one with cards wins. If more than one is left after ${rounds} turns each, most cards wins.` : `Final duel: everyone still in has ${rounds} turns. Fewest cards wins it.`); sfx('final'); layout(); magazine(true); crumble(); quake(9, 600); await big(last ? 'Last one standing' : 'Final duel', 1300, 'red'); },
  /* The countdown is over, and some hold equally many cards: they go on, and the others leave. */
  async finalTie({ who, cards }) {
    const all = who.length === game.alive().length;
    sfx('tie');
    say(`${names(who)} are tied with ${plural(cards, 'card')} each. They play three new rounds${all ? '' : ', and the others are done'}.`);
    layout(); magazine(true);
    await big('Tied', 1300, 'red');
  },
  /* A player left, or the duel inside it is over: the countdown runs on from where it was. again: a new countdown after a tie. */
  async finalResume({ rounds, duel, again }) {
    if (isle) { isle.pads = game.alive().map(p => p.i); isle.dirty = true; }
    if (duel) sfx('round', { n: rounds });
    say(again ? `${names(game.alive().map(p => p.i))} play ${plural(rounds, 'new round')}.` : `The final duel goes on: ${plural(rounds, 'round')} left.`);
    layout(); magazine(true);
    await (duel ? big(again ? plural(rounds, 'new round') : `${plural(rounds, 'round')} left`, 900, 'red') : wait(700 * speed));
  },
  async over({ ranking }) {
    const g = game;
    layout(); tip();
    await wait(600);
    FX.ready?.(worn('next', 0));
    if (ranking.some(r => r.p === 0 && r.place === 1)) torch();
    if (isle) await finale(ranking); else song(g);
    if (g !== game || g?.dead) return;
    const mine = ranking.find(r => r.p === 0);
    $('end-title').textContent = mine.place === 1 ? 'You win!' : `You came ${ordinal(mine.place)}`;
    $('end-title').classList.toggle('won', mine.place === 1);
    const how = r => r.stood && !(r.status === 'finished' && !r.led) ? r.status === 'eliminated' ? 'Eliminated' : ranking.every(x => x === r || x.status !== 'active') ? 'Last one standing' : r.led ? 'Most cards' : plural(r.cards, 'card') + ' left' : royal() ? r.status === 'eliminated' ? 'Eliminated' : r.status !== 'finished' ? ranking.every(x => x === r || x.status !== 'active') ? 'Last one standing' : plural(r.cards, 'card') + ' left' : r.led ? 'Fewest cards' : game.lastOne ? 'Last one standing' : 'Won before the final duel'
      : r.status === 'finished' ? r.led ? 'Fewest cards' : `Emptied ${r.p === 0 ? 'your' : 'their'} hand` : r.status === 'eliminated' ? 'Eliminated' : plural(r.cards, 'card') + ' left';
    const set = MX.on() && MX.over(ranking), won = (scored(ranking, !!set?.done), TrinityHome.result(ranking, !!set?.mine)), placed = set ? set.order : ranking;
    const rows = placed.map(r => ({ p: r.p, me: r.p === 0, name: nameOf(r.p), face: heroes[r.p]?.html || '', note: set ? `${ordinal(r.place)} this game: ${how(r).replace(/^[A-Z]/, c => c.toLowerCase())}` : how(r), won: set ? set.wins(r.p) > 0 : r.place === 1, out: set ? false : r.status === 'eliminated', wins: set ? set.pips(r.p, r.place === 1) : '', had: set ? set.had(r.p) : '',
      extra: won.extra && r.p === 0 ? `<em class="extra" title="Extra rank points, for eliminations, four 6s or Death Grip">+${won.extra} points</em>` : '' }));
    // The groups: who has won a game of this match, and who has not. In a single game: who was eliminated, if they all come last.
    const cut = rows.findIndex(r => (set ? !r.won : r.out)), groups = cut > 0 && rows.slice(cut).every(r => (set ? !r.won : r.out)) ? set ? [{ before: rows[0].p, text: 'With wins' }, { before: rows[cut].p, text: 'No wins yet' }] : [{ before: rows[cut].p, text: 'Eliminated' }] : [];
    $('end-gain').innerHTML = won.trial ? '<p>A test game. Nothing is saved.</p>' : `${won.bars}${won.bonus || won.coins ? `<p>${[won.bonus && `${won.bonus} XP of this is a bonus for new players`, won.coins && `+${won.coins} credits`].filter(Boolean).join(', ')}</p>` : ''}${won.detail}${won.augs.length ? `<div class="end-augs">${won.augs.map(id => `<button type="button" class="flip green" data-id="${id}" aria-label="${TrinityMayhem.BY[id].name}: ${TrinityMayhem.BY[id].text}"><i><img src="art/aug-${id}.webp" alt=""><b></b></i></button>`).join('')}</div>` : ''}${won.news.length ? `<ul>${won.news.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}`;
    // One gold button says what comes next. In a tournament that is the next match, or the way back when it is over.
    const cup = won.cup, go = $('end-go'), back = $('end-home');
    go.textContent = cup ? cup.go || 'To the tournament' : set ? set.again : 'New game'; go.value = cup ? cup.go ? 'cup' : 'home' : 'again';
    back.textContent = cup ? 'To the tournament' : 'Dashboard'; back.hidden = !!cup && !cup.go;
    $('end-cup').hidden = !cup; $('end-cup').className = cup?.out ? 'out' : ''; if (cup) $('end-cup').innerHTML = `<b>${cup.head}</b><span>${cup.text}</span>`;
    if (set) { $('end-title').textContent = set.title; $('end-title').classList.toggle('won', set.done ? set.mine : mine.place === 1); matchDone = set.done; if (set.note) $('end-gain').insertAdjacentHTML('afterbegin', `<p class="mx-note">${set.note}</p>`); }
    const net = TrinityOnline.table; go.hidden = !!net && !TrinityOnline.lead; if (net) { back.textContent = 'Back to the party'; if (go.hidden) $('end-gain').insertAdjacentHTML('afterbegin', '<p class="mx-note"></p>'), $('end-gain').firstChild.textContent = `${TrinityOnline.leader} decides about the next game.`; }
    $('end').returnValue = '';
    const flips = [...$('end-gain').querySelectorAll('.flip')]; flips.forEach(b => b.addEventListener('click', () => MX.zoom(b.dataset.id, $('end'))));
    $('end-log').replaceChildren(...[...$('log-list').children].map(e => e.cloneNode(true))); $('end-log').parentElement.scrollTop = 0;
    $('end').showModal(); $('end').scrollTop = 0;      // the places first, also when the list is long
    // They fight for their places, and then the points come in.
    const fight = TrinityBoard.show($('end-list'), rows, set?.from, { calm: calm.matches, groups, landed: () => sfx('place', { won: mine.place === 1 }) });
    if (calm.matches) sfx('place', { won: mine.place === 1 });
    $('end-list').querySelectorAll('.end-had button').forEach(b => b.addEventListener('click', () => MX.zoom(b.dataset.id, $('end'))));
    fight.then(() => { if (g !== game || !$('end').open) return; TrinityHome.fill(); flips.forEach((b, i) => setTimeout(() => { b.classList.add('up'); if ($('end').open) sfx('added'); }, calm.matches ? 0 : 900 + i * 450)); });
  },
};

Object.assign(on, MX.handlers);

/* ---------- from the start screen to the table ---------- */
/* The first time a browser draws a big scene it needs a moment, and that would be a stutter in the
   middle of it. So the big scenes are drawn once, too faint to see, during the loading screen. */
function rehearse() {
  if (calm.matches || document.body.classList.contains('playing')) return;
  const m = metrics(), box = document.createElement('div'); box.id = 'rehearsal';
  box.innerHTML = `<div class="night"></div><div class="gun" style="--l:180px;left:40%;top:40%">${REVOLVER}</div><div class="champ"><div style="left:20%;top:20%;width:500px;height:200px"><p><b>Winner</b><span>You</span></p></div></div>`;
  document.body.append(box);
  for (const e of box.querySelectorAll('u, .gun svg')) e.animate({ transform: ['scale(1)', 'scale(1.04)'], filter: ['brightness(2)', 'brightness(1)'] }, 500);
  setTimeout(() => box.remove(), 520);
  FX.five[worn('five', 0)]?.warm?.();
  for (const slot of ['duel', 'finish', 'win', 'eight', 'seven', 'revive']) if (worn(slot, 0)) FX.warm(slot, worn(slot, 0)); FX.warm('win', 'standard'); if (TrinityHome.mayhem) FX.warm('revive', 'standard'); FX.breeze?.warm(); if (worn('duel', 0) === 'shadow') FX.wind?.warm();
  FX.zeroWarm?.('verdict'); if (TrinityHome.mayhem) FX.aim?.warm(); if (worn('zero', 0)) FX.zeroWarm?.(worn('zero', 0));
  // What the others wear, one thing at a time.
  const theirs = new Set(); for (let i = 1; i <= lineup().length; i++) for (const slot of ['duel', 'finish', 'win', 'zero', 'five', 'four']) { const id = worn(slot, i); if (id) theirs.add(slot + ' ' + id); }
  [...theirs].forEach((x, i) => setTimeout(() => { const [slot, id] = x.split(' '); if (slot === 'five') FX.five[id]?.warm?.(); else if (slot === 'four') FX.paint?.(id); else FX.warm(slot, id); if (id === 'shadow') FX.wind?.warm(); }, 300 + i * 200));
}
setTimeout(() => M.warm(), 600);      // so that the first effect does not have to wait for it
/* A bullet hits the screen: it cracks like glass around the middle, and then the pieces blow
   away as fine sand from the middle outwards, with the table underneath. The game waits for
   `curtain` before it deals. */
let curtain = null, matchDone = false;      // matchDone: somebody has won the match in Mayhem, so the next one starts from the portraits
function shatter(dialog, picture) {
  const W = innerWidth, H = innerHeight, x0 = W / 2, y0 = H / 2, far = Math.hypot(x0, y0) + 30, small = W < 760;
  const rnd = (a, b) => a + Math.random() * (b - a), f = v => v.toFixed(1), box = dialog.getBoundingClientRect();
  const veil = document.createElement('div');
  veil.id = 'shatter';
  veil.setAttribute('aria-hidden', 'true');
  veil.inert = true;

  // The screen as it looks now, to be cut into pieces.
  const pane = document.createElement('div'), copy = dialog.cloneNode(true);
  pane.className = 'pane';
  copy.setAttribute('open', '');
  copy.style.cssText = `position:absolute;margin:0;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;max-width:none;max-height:none;overflow:hidden`;
  pane.append(copy);

  // The web of cracks: rays from the hole, crossed by broken rings.
  const rays = small ? 10 : 13, rings = [.035, .13, .3, .58, 1.1].map(r => r * far);
  const angle = Array.from({ length: rays }, (_, i) => (i + rnd(-.28, .28)) / rays * Math.PI * 2);
  const knot = angle.map(a => rings.map((r, k) => { const z = r * (k === rings.length - 1 ? 1.25 : rnd(.78, 1.25)), v = a + rnd(-.05, .05); return [x0 + Math.cos(v) * z, y0 + Math.sin(v) * z]; }));
  const pieces = document.createElement('div');
  pieces.className = 'pieces';
  const cut = points => {
    // Only as big as the piece itself: fifty layers the size of the screen would make the crack stutter.
    const xs = points.map(q => q[0]), ys = points.map(q => q[1]), l = Math.max(-12, Math.floor(Math.min(...xs))), t0 = Math.max(-12, Math.floor(Math.min(...ys)));
    const w = Math.min(W + 12, Math.ceil(Math.max(...xs))) - l, h = Math.min(H + 12, Math.ceil(Math.max(...ys))) - t0;
    if (w <= 0 || h <= 0) return null;
    const onDialog = l < box.right + 16 && l + w > box.left && t0 < box.bottom + 16 && t0 + h > box.top;
    const s = document.createElement('div'), p = pane.cloneNode(onDialog), tint = document.createElement('i'), cx = points.reduce((t, q) => t + q[0], 0) / points.length, cy = points.reduce((t, q) => t + q[1], 0) / points.length;
    s.className = 'shard';
    s.style.cssText = `left:${l}px;top:${t0}px;width:${w}px;height:${h}px;transform-origin:${f(cx - l)}px ${f(cy - t0)}px;clip-path:polygon(${points.map(q => f(q[0] - l) + 'px ' + f(q[1] - t0) + 'px').join(',')})`;
    p.style.cssText = `left:${-l}px;top:${-t0}px;width:${W}px;height:${H}px`;
    tint.className = 'tint';
    tint.style.background = Math.random() < .5 ? '#000' : '#fff';
    s.append(p, tint);
    pieces.append(s);
    return { e: s, tint, cx, cy };
  };
  const shards = [];
  for (let i = 0; i < rays; i++) {
    const a = knot[i], b = knot[(i + 1) % rays];
    for (let k = 0; k < rings.length - 1; k++) { const s = cut([a[k], a[k + 1], b[k + 1], b[k]]); if (s) shards.push(s); }
  }
  const lines = [];
  angle.forEach((_, i) => lines.push({ from: 0, d: 'M' + [[x0, y0], ...knot[i]].map(q => f(q[0]) + ' ' + f(q[1])).join('L') }));
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < rays; i++) { const a = knot[i][k], b = knot[(i + 1) % rays][k]; lines.push({ from: k + 1, d: `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}` }); }
  for (let i = 0; i < rays * 2; i++) { const a = rnd(0, 6.3), r = rnd(.05, .4) * far, z = rnd(.03, .12) * far, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r, b = a + rnd(-1.2, 1.2); lines.push({ from: 3, thin: true, d: `M${f(x)} ${f(y)}L${f(x + Math.cos(b) * z)} ${f(y + Math.sin(b) * z)}` }); }
  const web = document.createElement('div');
  web.className = 'web';
  const drawn = lines.map(l => `<path pathLength="1" class="${l.thin ? 'thin' : ''}" d="${l.d}"/>`).join('');
  web.innerHTML = `<svg width="${W}" height="${H}"><g class="under" transform="translate(1.5 1.5)">${drawn}</g>${drawn}<path class="hole" d="M${knot.map(k => f(k[0][0]) + ' ' + f(k[0][1])).join('L')}Z"/></svg>`;
  web.hidden = true;
  const glass = document.createElement('div'), canvas = document.createElement('canvas');
  glass.className = 'glass';
  const dust = calm.matches ? null : TrinityVeil.sand(canvas, picture, W, H, x0, y0, far + 60);
  pieces.style.visibility = 'hidden';      // whole at first; the pieces take over on impact
  glass.append(pane, pieces, web);
  const flash = document.createElement('i');
  flash.className = 'bang';
  veil.append(glass, canvas, flash);
  document.body.append(veil);

  // lay: puts the new table underneath. That takes a moment, so it happens while the cracked glass hangs still.
  return async lay => {
    const T = Math.max(.7, speed);
    if (calm.matches) { sfx('sand', { ms: 500 }); lay(); animate(veil, { opacity: [1, 0] }, 400); await wait(420); veil.remove(); return; }
    // Draw all the pieces once while the screen still looks whole, so that the crack itself runs smoothly.
    pieces.style.visibility = '';
    await new Promise(ready => {
      const from = performance.now();
      let last = from, calmFrames = 0;
      requestAnimationFrame(function look() {
        const now = performance.now();
        calmFrames = now - last < 28 ? calmFrames + 1 : 0;
        last = now;
        if (calmFrames >= 5 || now - from > 450) ready(); else requestAnimationFrame(look);
      });
    });
    sfx('glass');
    pane.style.visibility = 'hidden';
    web.hidden = false;
    web.querySelectorAll('svg path:not(.hole)').forEach((p, i) => { const l = lines[i % lines.length]; animate(p, { strokeDashoffset: [1, 0] }, (l.from ? 90 : 150) * T, { delay: l.from * 32 * T }); });
    animate(flash, { opacity: [1, 0] }, 260 * T);
    glass.animate({ translate: ['0 0', '9px -7px', '-8px 6px', '5px 4px', '-3px -2px', '0 0'] }, 300 * T);
    for (const s of shards) {
      const dx = s.cx - x0, dy = s.cy - y0, d = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - d / far), push = 2 + 9 * near * near;
      const rest = `translate(${f(dx / d * push + rnd(-2, 2))}px, ${f(dy / d * push + rnd(-2, 2))}px) rotate(${rnd(-1.6, 1.6).toFixed(2)}deg) scale(${rnd(.985, 1.03).toFixed(3)})`;
      animate(s.e, { transform: ['none', rest] }, 110 * T, { delay: d / far * 130 * T });
      animate(s.tint, { opacity: [0, s.tint.style.background === 'rgb(0, 0, 0)' ? rnd(0, .3) : rnd(0, .06)] }, 110 * T, { delay: d / far * 130 * T });
    }
    await wait(330 * T);
    lay();
    glass.style.maskImage = glass.style.webkitMaskImage = `radial-gradient(circle at ${x0}px ${y0}px, #0000 0px, #000 0px)`;
    await wait(100);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await wait(300 * T);

    // The wind: everything inside a growing circle has turned to sand.
    sfx('sand', { ms: 1400 * T });
    const begin = performance.now(), blow = 1400 * T, end = blow + (dust ? dust.last * 1000 : 0);
    await new Promise(done => requestAnimationFrame(function frame(now) {
      const t = Math.max(0, now - begin), q = Math.min(1, t / blow), r = q * (.35 + .65 * q) * (far + 60);
      if (q < 1) glass.style.maskImage = glass.style.webkitMaskImage = `radial-gradient(circle at ${x0}px ${y0}px, #0000 ${f(Math.max(0, r - 60))}px, #000 ${f(r + 24)}px)`;
      else glass.style.visibility = 'hidden';
      if (dust) dust.draw(t / 1000, blow / 1000);
      if (t < end && veil.isConnected) requestAnimationFrame(frame); else done();
    }));
    dust?.free();
    veil.remove();
  };
}

/* The others have something to say now and then, each in their own way (roster.js): short, never two at once, and never over a choice you are making. */
let talking = store.get('talk', true) !== false, spokeAt = 0;
const lately = new Map();
function chat(type, d, g) {
  if (!talking || g !== game || g.dead || document.hidden) return;
  const alive = g.players.filter(p => p.status === 'active');
  let i = null, what = '', odds = .5;
  if (type === 'duelStart' && d.a) { i = d.a; what = 'duel'; odds = .8; }
  else if (type === 'draw' && d.p && d.cards.length >= 4 && (d.why === 'seven' || d.why === 'penalty' || d.why === 'chain')) { i = d.p; what = 'hit'; odds = .7; }
  else if (type === 'eliminate' && d.p) { i = d.p; what = 'out'; odds = .8; }
  else if ((type === 'finish' || type === 'duelWon') && d.p) { i = d.p; what = 'won'; odds = .9; }
  else if (type === 'play' && d.p && alive.length > 1 && !g.rules.royale && [1, 2].includes(g.players[d.p].hand.length)) { i = d.p; what = 'low'; odds = .35; }
  if (i === null || Math.random() > odds || Date.now() - spokeAt < 9000 || swapping || zeroing || holding || waiting?.kind === 'target') return;
  if (g.players[i].agent.person) return;      // they speak for themselves
  const who = TrinityRoster.person(g.players[i].name), lines = who && TrinityRoster.STYLE[who.style].say[what]; if (!lines) return;
  const n = lately.has(who.name + what) ? 1 - lately.get(who.name + what) : Math.round(Math.random()); lately.set(who.name + what, n);
  spokeAt = Date.now(); speak(i, lines[n]);
}
function speak(i, text) {
  document.querySelectorAll('.talk').forEach(e => e.remove());
  const b = boxesNow[i], m = metrics(); if (!b || act) return;
  const e = document.createElement('div'), side = !m.phone && m.W >= 1180 && Math.abs(b.x - m.W / 2) > m.W * .36, left = b.x < m.W / 2;
  e.className = 'talk' + (side ? left ? ' to-left' : ' to-right' : ''); e.textContent = text; e.setAttribute('aria-hidden', 'true'); $('table').append(e);
  const w = e.offsetWidth, x = side ? left ? b.x + b.w / 2 + 10 : b.x - b.w / 2 - 10 - w : Math.max(6, Math.min(m.W - w - 6, b.x - w / 2));
  e.style.left = x + 'px'; e.style.top = (side ? b.y - b.h / 2 + 30 : b.y + b.h / 2 + 6) + 'px'; e.style.setProperty('--tip', Math.max(14, Math.min(w - 14, b.x - x)) + 'px');
  if (!calm.matches) e.animate([{ opacity: 0, scale: '.7' }, { opacity: 1, scale: '1.04', offset: .7 }, { opacity: 1, scale: '1' }], { duration: 240, easing: 'ease-out' });
  setTimeout(() => { if (calm.matches) return e.remove(); e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.then(() => e.remove(), () => e.remove()); }, 2600);
}
/* Who is that? A click on somebody's portrait at the table shows their profile. The seat itself is only a button while you choose somebody. */
$('seats').addEventListener('pointerup', e => { const s = e.target.closest?.('.seat'), i = s && +s.id.slice(4); if (!i || !s.disabled || !e.target.closest('.hero') || waiting && ['target', 'zero'].includes(waiting.kind) || drag?.on || game.players[i].agent.person) return; TrinityHome.person(game.players[i].name); });

/* ---------- setup ---------- */
/* 'rank': members from about your own rank, who play as well as that rank does. The others are always as strong as it says. */
/* How many you meet follows from your rank, and a rank once reached is never lost. Below Silver: always 2. Silver: 2 or 4, as likely.
   From Gold on: 5, a full table, in a quarter of the games, and otherwise 2 or 4. From Silver on you may also choose them yourself.
   A whole match in Mayhem is played with the same ones. */
const novice = () => TrinityHome.tier() < 2;
const howMany = (tier, rnd = Math.random) => (tier < 2 ? 2 : tier > 2 && rnd() < .25 ? 5 : rnd() < .5 ? 4 : 2);
let anyone = store.get('random-foes', true) !== false;
let foes = store.get('foes', ['rank', 'rank']).filter(l => l === 'rank' || LEVELS[l]);
if (!foes.length) foes = ['rank'];
if (!store.get('ranked-foes', false)) { foes = foes.map(() => 'rank'); store.set('ranked-foes', true); store.set('foes', foes); }      // the skill used to be chosen by hand
function drawFoes() {
  const own = !anyone && !novice(), said = TrinityHome.tier();
  $('s-random').checked = !own; $('s-random').disabled = novice(); $('foes').hidden = $('b-add').hidden = !own;
  $('foes-text').textContent = said < 2 ? '2 players from about your own rank. From Silver on you can meet 4, and from Gold on 5. Then you can also choose your opponents here.' : `${said === 2 ? '2 or 4 players, as likely as each other' : '5 players in one game out of four, otherwise 2 or 4'}, from about your own rank and different ones every game. A Mayhem match is played with the same ones all the way.`; $('foes').textContent = '';
  foes.forEach((level, i) => {
    const row = document.createElement('div');
    row.className = 'foe';
    row.innerHTML = `<label for="foe${i}">Opponent ${i + 1}</label><select id="foe${i}"><option value="rank"${level === 'rank' ? ' selected' : ''}>From your rank</option>${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}"${k === level ? ' selected' : ''}>${l.label}</option>`).join('')}</select><button type="button" class="quiet" aria-label="Remove opponent ${i + 1}">✕</button>`;
    row.querySelector('select').addEventListener('change', e => { foes[i] = e.target.value; cast = null; });
    const x = row.querySelector('button');
    x.disabled = foes.length === 1;
    x.addEventListener('click', () => { foes.splice(i, 1); cast = null; drawFoes(); });
    $('foes').append(row);
  });
  $('b-add').disabled = foes.length >= 5;
}
const STAY = new Set(['play', 'chain', 'swapHands', 'block', 'spark', 'eliminate', 'aug']);      // what can happen between choosing hands to swap with
let table = null;                                    // who sits at a tournament table; otherwise the players from the setup
let cast = null, met = [];                            // who came: the same ones for a whole match in Mayhem, otherwise somebody new
const lineup = () => { if (table) return table; if (!cast) { cast = company(anyone || novice() ? Array(howMany(TrinityHome.tier())).fill('rank') : foes, TrinityHome.rank(), met); met = cast.map(f => f.name); } return cast; };
function newGame() {
  tally.hide();
  store.set('foes', foes); store.set('speed', $('s-speed').value);
  const net = TrinityOnline.table;      // a game with others: it stands on the server, and this is a copy of it
  speed = net ? net.speed : +$('s-speed').value;
  document.documentElement.style.setProperty('--t', 0.58 * Math.min(1.2, speed) + 's');
  if (game) game.dead = true;
  waiting = drag = stray = dropped = holding = picks = pull = null; sel = []; hover = null; newest = new Set(); shown = starters = false; flying = new Map();
  document.body.classList.remove('leaving'); calmGround(); sinkIsle(); stacking.clear(); iced.clear(); veiled.clear(); $('frost').textContent = ''; aloft.clear(); stream.clear(); flooded = null; ashes = false; $('board').classList.remove('burnt'); shotDown = null; swapping = null; zeroing = bound = moreToBurn = false; shownDir = 1; plan = null; owes = shotDown = null; burning.clear(); crowned = false; coinAngle = 0; tossed++; $('token').classList.remove('rolling'); $('token').firstChild.style.transform = ''; $('token').getAnimations({ subtree: true }).forEach(a => a.cancel()); tint = null; $('ask').hidden = true; $('laurels').textContent = $('fx').textContent = $('under').textContent = ''; lifted = null; M.clear(); $('table').getAnimations().forEach(a => a.cancel()); document.body.classList.remove('locking'); $('log-list').textContent = ''; $('big').classList.remove('on');
  say('', false);
  const drawn = net ? net.drawn : TrinityHome.drawsMode; if (drawn && !net) TrinityHome.rollMode(lineup().length + 1);      // ARAM: another one every game
  const mode = TrinityHome.mode; let hush = drawn;      // hush: not shown yet
  const mayhem = TrinityHome.mayhem, Kind = mayhem ? TrinityMayhem.Mayhem : Game; if (!mayhem) MX.reset();
  /* The name top left. What Tour Guide brings comes after a dash, and then every mode that is on stands below. */
  const entitle = () => {
    if (hush) { $('mode-name').innerHTML = TrinityTitles.title('classic', 'aram'); $('mode-name').setAttribute('aria-label', 'ARAM'); $('mode-name').classList.remove('open'); return; }
    const e = $('mode-name'), augs = TrinityHome.aram ? 'aram' : mayhem, added = (g.modes || []).filter(m => m.tour).map(m => m.id), nameOfMode = id => (Trinity.MODES[id] || TrinityMayhem.EXTRAS[id]).name;
    e.innerHTML = added.length ? TrinityTitles.tour(mode, augs, added, nameOfMode) : TrinityTitles.title(mode, augs); e.classList.toggle('toured', added.length > 0);
    e.setAttribute('aria-label', [TrinityHome.modeTitle(mode, augs) || nameOfMode(mode), ...added.map(nameOfMode)].join(', ') + '. Show what it does');
    const all = [...(mode === 'classic' && added.length ? [] : [mode]), ...added], info = id => Trinity.MODES[id] || TrinityMayhem.EXTRAS[id];      // the card and the rules of every mode that is on, under the name
    e.insertAdjacentHTML('beforeend', `<div class="mode-info">${all.map(id => `<figure>${id === 'classic' ? '' : `<img src="art/mode-${id}.webp" alt="">`}<figcaption><b>${info(id).name}</b>${info(id).text}</figcaption></figure>`).join('')}</div>`);
  };
  const at = [{ name: 'You', agent: human, human: true }, ...lineup().map(f => ({ name: f.name, agent: net ? f : new Bot(f.level, f.who) }))], how = {
    rules: { ...Trinity.MODES[mode].rules, mods: [...TrinityHome.mods] }, rolledMode: drawn ? mode : null, rollMods: TrinityHome.rollMods, ...(mayhem ? MX.begin(lineup().length + 1) : {}),
    // A game that was replaced simply never gets an answer again.
    emit: async (type, data) => {
      if (!g.dead) TrinityHome.note(type, data, g);
      if (!g.dead) score(g, type, data);
      if (!g.dead && swapping && !STAY.has(type)) swapping = null;
      if (!g.dead && shotDown && type !== 'duelWon' && type !== 'eliminate' && type !== 'aidKit') { shotDown.knocked.forEach(a => a.cancel()); shotDown.things.forEach(e => e.remove()); shotDown = null; }      // the loser was saved
      if (!g.dead && type !== 'turn') clearView();
      if (!g.dead) await MX.before(type);
      if (!g.dead) nowOn = { type, data };
      if (!g.dead && (type === 'turn' || type === 'again')) clock.fresh();
      if (!g.dead) chat(type, data, g);
      if (!g.dead) await on[type](data);
      if (!g.dead && type === 'modeRoll') hush = false;
      if (!g.dead && (type === 'modeRoll' || type === 'mode' && data.by == null)) { entitle(); if (!calm.matches) $('mode-name').animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); }
      if (!g.dead && FX.wind?.on && type !== 'duelWon' && !(g.duel && !g.duel.final)) await FX.wind.end(1700 * Math.max(.6, speed));      // the duel is over, and the winner has had their moment
      if (!g.dead) TrinityHome.fresh().forEach(laurel);
      if (g.dead) await new Promise(() => {});
    },
    sleep: async (n, kind) => { await wait(kind === 'race' ? n : n * 750 * speed); if (g.dead) await new Promise(() => {}); },
  }, g = net ? TrinityOnline.sit(Kind, at, how) : new Kind(at, how);
  game = g; g.mode = mode; clock.clear();
  nameMods(g.rules.mods);
  entitle(); $('mode-name').hidden = false; $('mode-name').classList.toggle('stacked', lineup().length > 3);
  paintPace();
  document.body.classList.add('playing');
  TrinitySound?.deal?.(TrinityHome.inCup); TrinitySound?.music?.('table');
  M.warm();
  makeCards();
  makeSeats();
  if (net?.resume) { shown = starters = true; curtain = null; if (!scores.length) try { scores = JSON.parse(sessionStorage.getItem('trinity.scores')) || []; } catch { /* then without */ } }
  layout();
  if (net) TrinityOnline.run(human, { emit: how.emit, trade: swapBacks, settle: rejoin, cancel }); else g.run();
}
/* Playing with others: two face-down cards change places without anybody seeing it, because one of them turned out to be the other. */
function swapBacks(a, b) {
  const x = els.get(a), y = els.get(b), parts = [x, x.firstChild, y, y.firstChild]; parts.forEach(e => { e.style.transition = 'none'; });
  [x.style.transform, y.style.transform] = [y.style.transform, x.style.transform]; [x.style.zIndex, y.style.zIndex] = [y.style.zIndex, x.style.zIndex]; [x.className, y.className] = [y.className, x.className];
  void x.offsetWidth; parts.forEach(e => { e.style.transition = ''; });
}
/* The modifiers of this game, top right. */
function nameMods(ids) { const e = $('mod-names'), on = Trinity.MODIFIERS; e.hidden = !ids.length; e.innerHTML = ids.map(id => `<button type="button" data-mod="${id}" aria-label="${on[id].name}: ${on[id].text}">${TrinityTitles.gold(on[id].name)}<small></small><img src="art/mod-${id}.webp" alt=""></button>`).join(''); }
/* ---------- before the first card ----------
   What chance decides for this game, over the whole table: the mode in ARAM, and how many modifiers there are. A click goes faster. */
function stageUp(html) {
  const g = game, box = document.createElement('div'), T = Math.max(.6, speed); let skip; const hurry = new Promise(r => { skip = r; });
  box.id = 'chance'; box.setAttribute('role', 'status'); box.innerHTML = html; box.onclick = () => skip(); document.body.append(box); if (!calm.matches) animate(box, { opacity: [0, 1] }, 260);
  return { box, T, live: () => g === game && !g.dead, pause: ms => Promise.race([wait(ms * T), hurry]), hurry, async close() { if (!calm.matches) await Promise.race([animate(box, { opacity: [1, 0] }, 260).finished.catch(() => {}), wait(400)]); box.remove(); } };
}
async function modeRoll({ id }) {
  const m = Trinity.MODES[id], S = stageUp(`<h2>Random game mode</h2><div class="ch-row"><div class="flip gamemode"><i><img src="art/mode-${id}.webp" alt="${m.name}"><b></b></i></div></div><p><b>&nbsp;</b><span></span></p>`), c = S.box.querySelector('.flip');
  try {
    if (!calm.matches) { sfx('cards', { n: 1 }); animate(c, { transform: ['translateY(46vh) rotate(9deg)', 'none'], opacity: [0, 1] }, 460 * S.T, { easing: 'cubic-bezier(.2,.8,.25,1)' }); }
    await S.pause(1050); if (!S.live()) return;
    c.classList.add('up'); sfx('reveal'); S.box.querySelector('p').innerHTML = `<b>${m.name}</b><span>${m.text}</span>`; S.box.classList.add('told');
    await S.pause(3200);
  } finally { if (S.live()) await S.close(); else S.box.remove(); }
}
const SLICE = ['#5a1720', '#a8752a'];
/* A wheel with a field for every number. It stops on n, and that many modifiers are turned up. */
async function modWheel({ n, most, mods }) {
  const N = most + 1, a = 360 / N, pt = (r, d) => { const q = (d - 90) * Math.PI / 180; return `${(r * Math.cos(q)).toFixed(2)} ${(r * Math.sin(q)).toFixed(2)}`; };
  const disc = Array.from({ length: N }, (_, i) => `<path d="M0 0L${pt(92, (i - .5) * a)}A92 92 0 0 1 ${pt(92, (i + .5) * a)}Z" fill="${N % 2 && i === N - 1 ? '#2c4a5e' : SLICE[i % 2]}" stroke="#f0c878" stroke-width="1.500"/><text transform="rotate(${(i * a).toFixed(2)}) translate(0 -58)" text-anchor="middle" dominant-baseline="central">${i}</text>`).join('');
  const S = stageUp(`<h2>Modifiers</h2><div class="ch-wheel"><svg viewBox="-104 -108 208 212" aria-hidden="true"><circle r="99" fill="#1a110a" stroke="#d9a24e" stroke-width="5"/><g class="disc">${disc}</g><circle r="17" fill="#1a110a" stroke="#f0c878" stroke-width="3"/><path d="M-11 -106H11L0 -82Z" fill="#ffe9b4" stroke="#1a110a" stroke-width="2.500"/></svg></div><p><b>&nbsp;</b><span></span></p>`), g = S.box.querySelector('.disc'), wheel = S.box.querySelector('.ch-wheel'), tell = (b, t = '') => { S.box.querySelector('p').innerHTML = `<b>${b}</b><span>${t}</span>`; };
  try {
    const stop = 360 * 5 - n * a + between(-.32, .32) * a, SPIN = 2900;
    g.style.transform = `rotate(${stop}deg)`;
    if (!calm.matches) {
      animate(wheel, { scale: [.6, 1.04, 1], opacity: [0, 1, 1] }, 420 * S.T, { easing: 'ease-out' }); sfx('ratchet', { n: 30, d: SPIN * S.T / 1000 });
      const run = g.animate({ transform: ['rotate(0deg)', `rotate(${stop}deg)`] }, { duration: SPIN * S.T, easing: 'cubic-bezier(.12,.6,.12,1)' }); await S.pause(SPIN + 80); run.finish();
    }
    if (!S.live()) return;
    tell(n ? plural(n, 'modifier') : 'No modifiers this game'); sfx(n ? 'reveal' : 'tie'); if (!calm.matches) animate(wheel, { scale: [1, 1.06, 1] }, 320);
    await S.pause(n ? 850 : 1500); if (!S.live() || !n) return;
    wheel.outerHTML = `<div class="ch-row" style="--n:${n}">${mods.map(id => `<div class="flip gamemode"><i><img src="art/mod-${id}.webp" alt="${Trinity.MODIFIERS[id].name}: ${Trinity.MODIFIERS[id].text}"><b></b></i></div>`).join('')}</div>`;
    const cards = [...S.box.querySelectorAll('.flip')];
    if (!calm.matches) cards.forEach((c, i) => animate(c, { transform: ['translateY(40vh) rotate(8deg)', 'none'], opacity: [0, 1] }, 420 * S.T, { delay: i * 90 * S.T, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.25,1)' }));
    await S.pause(520 + n * 90);
    for (const c of cards) { if (!S.live()) return; c.classList.add('up'); sfx('cards', { n: 1 }); await S.pause(230); }
    nameMods(mods); say(`Modifiers: ${mods.map(id => Trinity.MODIFIERS[id].name).join(', ')}.`);
    await S.pause(1700 + n * 650);
  } finally { if (S.live()) { nameMods(mods); await S.close(); layout(); } else S.box.remove(); }
}
/* The name of the mode, top left: point at it, or click it, to see the card and what the mode does. A click elsewhere closes it. */
{ const e = $('mode-name'), show = on => { e.classList.toggle('open', on); e.setAttribute('aria-expanded', on); };
  e.addEventListener('click', () => show(!e.classList.contains('open') && !!e.querySelector('.mode-info')));
  e.addEventListener('keydown', v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); e.click(); } else if (v.key === 'Escape') show(false); });
  addEventListener('pointerdown', v => { if (!e.contains(v.target)) show(false); }, true); }
/* Back at the table after the connection was lost. */
function rejoin() { shown = starters = true; bound = !!game.lock; flying.clear(); burning.clear(); sel = []; layout(); tip(); }
function cancel() { const w = waiting; if (!w) return; sel = []; swapping = null; zeroing = false; holding = null; tally.hide(); $('ask').hidden = true; if (w.kind === 'race') waiting = null; else answer(null); layout(); tip(); }
function openSetup() { drawFoes(); for (const o of $('s-mode').options) { const shut = !TrinityHome.modeOpen(o.value); o.disabled = shut; o.textContent = Trinity.MODES[o.value].name + (shut ? ` (level ${TrinityHome.opensAt(o.value)})` : ''); }      // what the levels have not opened yet
  { const q = $('setup-form').querySelector('[value=aram]'), n = TrinityHome.aramAt, k = TrinityHome.modsAt; q.disabled = !!n; q.nextElementSibling.textContent = n ? `ARAM (level ${n})` : 'ARAM'; $('s-mod').disabled = !!k; $('s-modline').querySelector('b').textContent = k ? `Modifiers (level ${k})` : 'Modifiers'; }
  $('s-mode').value = TrinityHome.picked; $('setup-form').elements['s-aug'].value = TrinityHome.aram ? 'aram' : TrinityHome.mayhem ? 'mayhem' : 'classic'; modeText(); $('setup').returnValue = ''; $('setup').showModal(); }

/* The playboard: a picture under everything, and gold lines that follow the piles. The lines are
   drawn again only when something has moved. */
let drawnBoard = '';
function drawBoard(m, pos) {
  const key = [m.W, m.H, m.ph, m.sh, m.cy, m.col].map(Math.round).join();
  if (drawnBoard === key) return;
  drawnBoard = key;
  const { W, pw, ph, cy } = m, cx = W / 2, low = m.H - m.bar, f = v => v.toFixed(1), line = (...p) => p.map(([x, y], i) => (i ? 'L' : 'M') + f(x) + ' ' + f(y)).join('');
  const gem = (x, y, a, b = a) => line([x, y - b], [x + a, y], [x, y + b], [x - a, y]) + 'Z';
  // A frame with stepped corners, like the rim of the cards.
  const frame = (x, y, w, h, c) => { const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2; return line([l + c, t], [r - c, t], [r - c, t + c / 2], [r - c / 2, t + c / 2], [r - c / 2, t + c], [r, t + c], [r, b - c], [r - c / 2, b - c], [r - c / 2, b - c / 2], [r - c, b - c / 2], [r - c, b], [l + c, b], [l + c, b - c / 2], [l + c / 2, b - c / 2], [l + c / 2, b - c], [l, b - c], [l, t + c], [l + c / 2, t + c], [l + c / 2, t + c / 2], [l + c, t + c / 2]) + 'Z'; };
  let fine = '', bold = '', fill = '';
  // A place for each pile.
  for (const k of ['draw', 'discard', 'pile0', 'pile1']) {
    const x = pos[k].x, y = pos[k].y + pos[k].up, [w, h] = pileSize(m, k);
    bold += frame(x, y, w + 9, h + 9, 7);
  }
  // The rim of the table with fanned corners.
  const rim = 9, c = m.phone ? 26 : 54;
  let edge = frame(cx, (rim + low - 4) / 2, W - 2 * rim, low - rim - 4, m.phone ? 14 : 26);
  for (const sx of [0, 1]) for (const sy of [0, 1]) for (let i = 1; i < 4; i++) { const q = c * (.55 + i * .32), X = sx ? W - rim : rim, Y = sy ? low - 4 : rim, a = sx ? -1 : 1, b = sy ? -1 : 1; edge += line([X, Y + b * q], [X + a * q, Y]); }
  const word = (k, t) => `<text x="${f(pos[k].x)}" y="${f(pos[k].y + pos[k].up + ph * .04)}" font-size="${f(pw * .22)}">${t}</text>`;
  $('board').innerHTML = `<svg width="${W}" height="${m.H}"><circle class="bold" cx="${cx}" cy="${f(cy)}" r="${f(m.ts / 2 + 5)}"/><path class="edge" d="${edge}"/><path class="fine" d="${fine}"/><path class="bold" d="${bold}"/><path class="gems" d="${fill}"/>${word('pile0', 'PLAY')}${word('pile1', 'PLAY')}${word('draw', 'DRAW')}${word('discard', 'DISCARD')}</svg>`;
}
/* The Kingdom, a legendary playboard. When you win a duel, a wall rises around the portrait of whoever you beat, stone by
   stone from the gate at the bottom up to the tower at the back. When you take 1st place, the whole map is put to the torch. */
const kingdom = () => document.documentElement.dataset.board === 'realm';
function rampart(p) {
  const hero = document.querySelector('#seat' + p + ' .hero');
  if (!kingdom() || !hero || hero.querySelector('.rampart')) return;
  const g = game, T = Math.max(.6, speed), BUILD = 2300 * T, parts = ['back', 'front'].map(q => { const e = document.createElement('b'); e.className = 'rampart ' + q; hero.append(e); return e; });
  $('seat' + p).classList.add('conquered');
  if (calm.matches) return;
  const set = q => parts.forEach(e => e.style.setProperty('--q', q.toFixed(3))), r = hero.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = r.width * .64, k = r.width / 70, t0 = performance.now(); let laid = 0;
  set(0); sfx('rampart', { ms: BUILD, pan: panOf(x) });
  requestAnimationFrame(function build(now) {
    if (g !== game || !parts[0].isConnected) return;
    const q = Math.min(1, (now - t0) / BUILD), up = Math.floor(q * 14) / 14 + Math.min(1, q * 14 % 1 * 2.2) / 14; set(Math.min(1, up));
    if (q * 14 >= laid) { laid++; for (const s of [-1, 1]) { const a = Math.PI / 2 + s * Math.PI * Math.min(1, q), px = x + Math.cos(a) * R, py = y + Math.sin(a) * R + 4 * k; M.sparks(px, py, 3, '#ffd9a0', { speed: [30, 150] }); for (let i = 0; i < 2; i++) M.cast?.({ k: 'smoke', x: px + between(-6, 6) * k, y: py + 8 * k, vx: Math.cos(a) * between(10, 44), vy: between(-26, 4), drag: 2, w: between(24, 44) * k, s0: .4, s1: 1.7, life: between(500, 900), c: '#cdb897', c2: '#4d4236', a: .5 }); } }
    if (q < 1) return requestAnimationFrame(build);
    hero.animate({ scale: [1, 1.12, 1] }, { duration: 360 * T, easing: 'ease-out' }); M.flash(x, y, r.width * 2.3, GOLD, { a: .55 }); M.sparks(x, y - R, 14, GOLD, { speed: [60, 320] });
  });
}
let ashes = false;                // the map has burnt down
function torch(after = 0) {
  if (!kingdom() || ashes) return;
  ashes = true;
  const g = game, T = Math.max(.6, speed), done = () => { $('board').classList.add('burnt'); };
  setTimeout(() => {
    if (g !== game || !ashes) return;
    const m = metrics(), fire = calm.matches ? null : TrinityVeil.blaze(m.W, m.H), pic = new Image(); pic.src = 'art/board-realm-burnt.webp';
    if (!fire) return done();
    pic.decode().catch(() => {}).then(() => {
      if (g !== game) return fire.free();
      // The burnt land lies in a layer of its own, uncovered as far as the fire has come.
      const land = document.createElement('div'), from = [m.W * .5, m.H * .8], far = Math.hypot(m.W * .5, m.H * .9) + 260, BURN = 4200 * T, t0 = performance.now(); let last = 0;
      land.className = 'ashes'; $('board').prepend(land, fire.canvas);
      sfx('torch', { ms: BURN });
      M.cast?.({ k: 'edge', x: m.W / 2, y: m.H / 2, w: m.W, h: m.H, life: BURN / T, c: '#ff5a1a', a: .4, in: .25, out: .6 });
      requestAnimationFrame(function burn(now) {
        if (g !== game || !land.isConnected) { fire.free(); land.remove(); fire.canvas.remove(); return; }
        const q = (now - t0) / BURN, r = far * (q * (.45 + .55 * q)) * 1.25;
        fire.draw({ time: now / 1000 % 600, front: r, open: -1, bare: 1, from });
        land.style.maskImage = land.style.webkitMaskImage = `radial-gradient(${r.toFixed(0)}px ${(r / 1.12).toFixed(0)}px at ${from[0]}px ${from[1]}px, #000 calc(100% - 95px), #0000 calc(100% + 60px))`;
        if (now - last > 40) { last = now; for (let i = 0; i < 3; i++) { const a = between(-Math.PI, 0) + between(-.3, .3), px = from[0] + Math.cos(a) * r, py = from[1] + Math.sin(a) * r / 1.12; if (px > 0 && px < m.W && py > 0 && py < m.H) { M.cast?.({ k: 'spark', x: px, y: py, w: between(3, 7), vx: between(-60, 60), vy: between(-260, -70), drag: .8, life: between(700, 1700), c: '#ffb04a', c2: '#ff3a10' }); if (!i) M.cast?.({ k: 'smoke', x: px, y: py, vx: between(-20, 20), vy: between(-90, -30), w: between(90, 190), s0: .5, s1: 1.7, life: between(900, 1700), c: '#5a4a44', c2: '#120c0c', a: .3 }); } } }
        if (q < 1.12) return requestAnimationFrame(burn);
        done(); land.remove(); fire.canvas.remove(); fire.free();
      });
    });
  }, after * T);
}
/* What the player has chosen to wear: the board and the turn token. */
function dress() {
  const P = TrinityHome.player, t = P.token && TrinityWares.TOKENS[P.token] ? P.token : '';
  document.documentElement.dataset.board = TrinityWares.BOARDS[P.board] ? P.board : 'obsidian';
  if (kingdom() && !calm.matches) setTimeout(() => TrinityVeil.ready(), 2500); setTimeout(() => FX.paint?.(worn('four', 0)), 1500); setTimeout(() => FX.ready(worn('next', 0)), 5500);
  if (kingdom()) for (const n of ['board-realm-burnt', 'rampart-back', 'rampart-front']) new Image().src = `art/${n}.webp`;      // ready before they are needed
  $('token').classList.toggle('worn', !!t);
  for (const [k, x] of [['.heads', 0], ['.tails', 100]]) { const e = $('token').querySelector('.pic' + k); e.style.backgroundImage = t ? `url(art/token-${t}.webp)` : ''; e.style.backgroundPosition = x + '% 0'; }
}

$('padlock').innerHTML = PADLOCK;
const ARROWS = [0, 120, 240].map(a => `<path transform="rotate(${a})" d="M-22.6-22.6A32 32 0 0 1 17-27.1L20-33 32-18 13-14.500 14.300-20.300A24 24 0 0 0-17-17Z"/>`).join('');
const face = cls => `<svg class="${cls}" viewBox="-50 -50 100 100"><circle r="48" class="t-rim"/><circle r="45" class="t-face"/><g class="arrows">${ARROWS}</g><g class="t-mark"><path d="M0-11 11 8-11 8Z"/><circle cy="-11" r="5"/><circle cx="11" cy="8" r="5"/><circle cx="-11" cy="8" r="5"/></g></svg>`;
// Green clockwise on one side, red counter-clockwise on the other, and a thick gold edge between.
$('token').firstChild.innerHTML = [-3, -2, -1, 0, 1, 2, 3].map(z => `<i style="transform:translateZ(${z}px)"></i>`).join('') + face('heads') + face('tails') + '<div class="pic heads"></div><div class="pic tails"></div>';
$('token').insertAdjacentHTML('beforeend', '<div class="shade"></div>');
for (const e of $('token').querySelectorAll('.heads')) e.style.transform = 'translateZ(3.500px)';
for (const e of $('token').querySelectorAll('.tails')) e.style.transform = 'rotateY(180deg) translateZ(3.500px)';
dress();
$('pay').addEventListener('click', drawOne);
function openHelp() {
  const mode = Trinity.MODES[game ? game.mode : TrinityHome.mode];
  $('help-mode').hidden = mode === Trinity.MODES.classic; { const mods = (game ? game.rules.mods : TrinityHome.mods).map(id => Trinity.MODIFIERS[id]), l = [...(mode === Trinity.MODES.classic ? [] : [mode]), ...mods]; $('help-mode').hidden = !l.length; $('help-mode').textContent = l.map(x => `${x.name}: ${x.text}`).join(' '); }
  $('help-list').innerHTML = HELP.map((_, n) => `<div><img src="cards/${SUITS[n % 4]}-${n}.jpg" alt="${n}"><p>${helpText(n)}</p></div>`).join('');
  $('help').showModal(); $('help').scrollTop = 0;
}
$('s-mode').innerHTML = Object.entries(Trinity.MODES).map(([id, m]) => `<option value="${id}">${m.name}</option>`).join('');
const modifier = () => $('setup-form').elements['s-aug'].value, setAugs = () => TrinityHome.setMayhem(modifier() !== 'classic', modifier() === 'aram');
$('s-mod').addEventListener('change', e => { TrinityHome.setModsOn(e.target.checked); sfx('pick'); });
const modeText = () => { const chance = modifier() === 'aram'; $('s-mod').checked = TrinityHome.modsOn; $('s-modebox').hidden = chance; $('setup-aim').textContent = `${!chance && $('s-mode').value === 'royale' ? 'Never play your last card, and win the final duel.' : 'Be the first to empty your hand.'} Match the colour or the number, and stack equal numbers to stack their effect.`; $('mode-text').textContent = chance ? 'Random game mode, random augments. A new mode is drawn for every game.' : Trinity.MODES[$('s-mode').value].text; $('aug-text').textContent = { mayhem: TrinityMayhem.TEXT, aram: TrinityMayhem.ARAM }[modifier()] || 'Trinity without augments.'; };
$('setup-form').addEventListener('change', modeText);
$('s-speed').value = store.get('speed', '1');
for (const e of document.querySelectorAll('[data-large]')) { e.checked = large; e.addEventListener('change', () => { setLarge(e.checked); sfx('pick'); }); }
for (const e of document.querySelectorAll('[name=pace]')) e.addEventListener('change', () => { setPace(e.value); sfx('pick'); });
for (const e of document.querySelectorAll('[data-stay]')) { e.checked = staying; e.addEventListener('change', () => { setStaying(e.checked); sfx('pick'); }); }
$('b-sort').addEventListener('click', () => { sortBy = sortBy === 'number' ? 'suit' : 'number'; store.set('sort', sortBy); if (game) layout(); });
$('b-draw').addEventListener('click', drawOne);
const passNow = () => { if (waiting?.kind === 'rest' || waiting?.kind === 'turn' && !game.due) { sel = []; answer({ type: 'pass' }); } };
for (const b of ['b-pass', 'pass-up']) $(b).addEventListener('click', passNow);
$('b-play').addEventListener('click', () => tryPlay());
$('b-help').addEventListener('click', () => { openBox(null); openHelp(); });
const showLog = on => { $('log').hidden = !on; $('b-log').setAttribute('aria-pressed', on); };
$('b-log').addEventListener('click', () => { showLog($('log').hidden); openBox(null); });
$('log-close').addEventListener('click', () => { showLog(false); $('b-set').focus(); });
$('s-random').addEventListener('change', e => { anyone = e.target.checked; store.set('random-foes', anyone); cast = null; drawFoes(); sfx('pick'); });
for (const e of document.querySelectorAll('[data-talk]')) { e.checked = talking; e.addEventListener('change', () => { talking = e.checked; store.set('talk', talking); for (const x of document.querySelectorAll('[data-talk]')) x.checked = talking; sfx('pick'); }); }
$('b-add').addEventListener('click', () => { foes.push('rank'); cast = null; drawFoes(); });
/* Start: the loading screen, six seconds, then it shatters and the table is laid underneath. */
let starting = false;
async function launch(seats, enter) {
  if (starting) return;
  if (!document.body.classList.contains('playing')) { scores = []; keepScores(); }      // a new evening at a new table
  table = Array.isArray(seats) ? seats : null;
  MX.reset();
  starting = true;
  TrinitySound?.hush(); if (['lobby', 'victory'].includes(TrinitySound?.tune)) TrinitySound.music(null);
  store.set('foes', foes); store.set('speed', $('s-speed').value);
  speed = +$('s-speed').value;
  if (game) game.dead = true;                       // the old table stands still from here
  if ($('setup').open) $('setup').close();
  $('shatter')?.remove();
  setTimeout(rehearse, 2200);
  const until = await TrinityHome.load([{ name: 'You' }, ...lineup()], enter);
  await until(320);
  const breaking = shatter($('loading'), TrinityHome.picture(innerWidth, innerHeight));
  TrinityHome.close();
  await arrive(breaking);
  starting = false;
}
/* The screen breaks and the next game is laid underneath. */
async function arrive(breaking) {
  let clear, laid = false;
  const lay = () => { if (!laid) { laid = true; curtain = new Promise(r => { clear = r; }); newGame(); } };
  await breaking(lay).catch(() => { $('shatter')?.remove(); lay(); });
  clear();
}
/* From the end of one game to the next. With The Whirl from the store a portal opens over the broken isle and drags its
   splinters in. Then we fall into it ourselves, and at the bottom the whirl breaks like glass. */
const anew = () => launch(table, leaf);
async function depart() {
  if (starting) return;
  if (matchDone) { matchDone = false; return anew(); }
  { const own = worn('next', 0); if (own !== 'whirl' && !calm.matches) return journey(own || 'standard'); }
  TrinitySound?.hush();
  const W = innerWidth, H = innerHeight, whirl = calm.matches ? null : TrinityVeil.portal(W, H);
  if (!whirl) return newGame();
  starting = true;
  if (game) game.dead = true;
  speed = +$('s-speed').value;
  const m = metrics(), T = Math.max(.7, speed), table = $('table'), gate = document.createElement('div');
  gate.id = 'gate';
  gate.append(whirl.canvas);
  document.body.append(gate);
  document.body.classList.add('leaving');
  for (const e of [...$('fx').children, ...$('under').children]) animate(e, { opacity: [1, 0] }, 400 * T);
  const { picture, drift } = await swirl(whirl, gate, table, m, T);
  // Its last picture becomes the glass.
  const pane = document.createElement('div'), rule = document.createElement('style'), url = picture.toDataURL('image/jpeg', .9), ready = new Image();
  ready.src = url;
  await ready.decode().catch(() => {});
  rule.textContent = `.still { background: #0d0907 url(${url}) center/100% 100%; }`;
  document.head.append(rule);
  pane.className = 'still';
  document.body.append(pane);
  const breaking = shatter(pane, picture);
  pane.remove(); gate.remove(); whirl.free();
  drift.forEach(d => d.cancel());
  table.style.transformOrigin = '';
  await arrive(breaking);
  rule.remove();
  starting = false;
}
/* The portal opens over the table, drags its splinters in, and we fall after them. Gives back the last picture of it. */
async function swirl(whirl, gate, table, m, T, live = () => true) {
  const { W, H } = m, x = W / 2, y = m.cy, far = Math.hypot(W, H), OPEN = 900 * T, FALL = 950 * T, DEEP = 650 * T, k = m.phone ? .65 : 1, s = { radius: 1, fall: 0, time: 0, heart: .02 };
  sfx('portal', { open: OPEN, fall: FALL, deep: DEEP });
  // The isle trembles, and then rushes past as we fall towards the light.
  table.style.transformOrigin = `${x}px ${y}px`;
  const drift = [table.animate({ translate: Array.from({ length: 19 }, (_, i) => i === 18 ? '0 0' : `${between(-1, 1) * i * .4}px ${between(-1, 1) * i * .4}px`) }, OPEN),
    animate(table, { transform: ['none', 'rotate(-3deg) scale(1.05)', 'rotate(34deg) scale(3.4)'], offset: [0, .48, 1] }, OPEN + FALL, { easing: 'ease-in' })];
  // Splinters of the isle spiral into the portal.
  const bits = document.createElement('canvas'), ctx = bits.getContext('2d'), rocks = [], felt = getComputedStyle(document.documentElement).getPropertyValue('--felt').trim() || '#2b261d';
  bits.width = W; bits.height = H;
  gate.append(bits);
  for (let i = 0; i < (m.phone ? 60 : 110); i++) {
    const a = between(0, 6.3), size = between(5, i % 6 ? 15 : 30) * k, n = 3 + i % 3;
    rocks.push({ a, d: between(.3, .62) * far * between(.8, 1.1), at: between(0, .62) * (OPEN + FALL * .5), ms: between(520, 900) * T, size, spin: between(-6, 6), tone: i % 3 ? felt : ['#6d4a34', '#8a6a4c', '#c79b62'][i % 9 / 3 | 0], shape: Array.from({ length: n }, (_, j) => { const b = (j + between(-.25, .25)) / n * 6.283, r = between(.65, 1.1); return [Math.cos(b) * r, Math.sin(b) * r]; }) });
  }
  const t0 = performance.now(), small = Math.min(W, H) * (m.phone ? .30 : .24);
  let last = t0;
  await new Promise(done => requestAnimationFrame(function frame(now) {
    const t = Math.max(0, now - t0), dt = Math.min(.05, Math.max(0, now - last) / 1000), a = Math.min(1, t / OPEN), b = Math.min(1, Math.max(0, (t - OPEN) / FALL)), c = Math.min(1, Math.max(0, (t - OPEN - FALL) / DEEP));
    last = now;
    const pop = 1 - (1 - a) ** 3 * Math.cos(a * 7);                    // springs open
    s.radius = Math.max(1, small * pop * (far * 1.1 / small) ** (b * b * (1.6 - .6 * b)));
    s.time = t / 1000; s.fall += dt * (.9 + 3.6 * b + 2.6 * c);
    s.heart = .035 + .03 * a + .07 * b + .16 * c * c;
    whirl.draw(x + (W / 2 - x) * b, y + (H / 2 - y) * b, s);          // ends up in the middle of the screen, where it will crack
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const r of rocks) {
      const q = (t - r.at) / r.ms;
      if (q <= 0 || q >= 1) continue;
      const d = r.d * (1 - q * q), v = r.a + 2.6 * q * q, z = r.size * (1 - .85 * q * q), px = x + Math.cos(v) * d, py = y + Math.sin(v) * d, w = r.a + r.spin * q;
      ctx.setTransform(Math.cos(w) * z, Math.sin(w) * z, -Math.sin(w) * z, Math.cos(w) * z, px, py);
      ctx.globalAlpha = Math.min(1, q * 5) * Math.min(1, (1 - q) * 6);
      ctx.fillStyle = r.tone;
      ctx.beginPath(); r.shape.forEach(([i, j]) => ctx.lineTo(i, j)); ctx.fill();
      ctx.fillStyle = '#ffd98a55';                                     // lit by the portal
      ctx.beginPath(); r.shape.slice(0, 2).forEach(([i, j]) => ctx.lineTo(i, j)); ctx.lineTo(0, 0); ctx.fill();
    }
    if (c < 1 && live()) requestAnimationFrame(frame); else done();
  }));
  const picture = document.createElement('canvas');
  picture.width = whirl.canvas.width; picture.height = whirl.canvas.height;
  picture.getContext('2d').drawImage(whirl.canvas, 0, 0);
  return { picture, drift };
}
/* The end of a match in Mayhem: the page turns, and on the next one stand the portraits of everybody who plays. */
async function leaf(next) {
  const m = metrics(), box = document.createElement('div'); box.id = 'gate'; box.style.zIndex = 62; document.body.append(box);
  try { await FX.page({ W: innerWidth, H: innerHeight, k: m.phone ? .62 : 1, T: Math.max(.7, speed), box, live: () => true }, next); } catch (e) { console.warn(e); } finally { box.remove(); next.style.clipPath = ''; }
}
/* To the next game: Scorched Earth, or what you have bought in the store. */
async function journey(id) {
  starting = true; speed = +$('s-speed').value; if (game) game.dead = true;
  const W = innerWidth, H = innerHeight, box = document.createElement('div'), old = $('table'); let clear = () => {}, laid = false;
  box.id = 'gate'; document.body.append(box); document.body.classList.add('leaving');
  for (const e of [...$('fx').children, ...$('under').children]) animate(e, { opacity: [1, 0] }, 400);
  await Promise.race([FX.ready(id), wait(3000)]);
  const lay = () => { if (!laid) { laid = true; old.getAnimations().forEach(a => a.cancel()); curtain = new Promise(r => { clear = r; }); newGame(); } };
  try { await FX.next[id]({ W, H, k: W < 760 ? .62 : 1, T: Math.max(.7, speed), box, old, fresh: old, live: () => true, lay, smash: (pic, gone) => smash(pic, lay, gone) }); } catch (e) { console.warn(e); $('shatter')?.remove(); }
  lay(); box.remove(); clear(); starting = false;
}
/* What is on the screen now breaks like glass, with the next table underneath. gone(): the real thing may be taken away. */
async function smash(picture, lay, gone) {
  const url = picture.toDataURL('image/jpeg', .9), ready = new Image(), pane = document.createElement('div'), rule = document.createElement('style');
  ready.src = url; await ready.decode().catch(() => {});
  rule.textContent = `.still { background: #0d0907 url(${url}) center/100% 100%; }`; document.head.append(rule); pane.className = 'still'; document.body.append(pane);
  const breaking = shatter(pane, picture); pane.remove(); gone?.();
  await breaking(lay).catch(() => { $('shatter')?.remove(); }); lay(); rule.remove();
}
/* Pressing beside the settings closes them, and what was chosen is kept. The press has to start and end outside, so that a slider can be dragged past the edge. */
{
  const d = $('setup'), beside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  let began = false;
  d.addEventListener('pointerdown', e => { began = beside(e); });
  d.addEventListener('click', e => { if (began && beside(e)) d.close(); began = false; });
  d.addEventListener('close', () => { if (!document.body.classList.contains('playing') && d.returnValue !== 'start') { TrinityHome.setMode($('s-mode').value); setAugs(); } });
}
$('setup-form').addEventListener('submit', e => { if (e.submitter?.value === 'start') { e.preventDefault(); if (!TrinityHome.leads()) { $('setup').close(); return TrinityHome.partyStop(); } TrinityHome.setMode($('s-mode').value); setAugs(); if (TrinityHome.partyStop()) return $('setup').close(); launch(); } });
let ending = null;      // what happens after the results, while it does
$('end').addEventListener('close', () => { ending = afterwards().finally(() => { ending = null; }); });
async function afterwards() { const v = $('end').returnValue, up = TrinityHome.risen(), net = TrinityOnline.table; if (up && FX.rise) { clearStage(); await FX.rise(up); } if (!MX.on() || matchDone) cast = null; if (net && v === 'again') { say('Dealing the next game.', false); TrinityOnline.start({ again: true, foes: guests(), speed: +$('s-speed').value }); } else if (v === 'next') return; else if (v === 'again') depart(); else { goHome(); if (v === 'cup') TrinityHome.nextCup(); } }
/* A new rank has the screen to itself: the winner's name and what was said go first. */
function clearStage() { $('say').textContent = ''; document.querySelectorAll('.talk').forEach(e => e.remove()); for (const e of $('fx').querySelectorAll('.winner, .placing, .champ')) { e.classList.remove('winner', 'placing', 'champ'); e.remove(); } }
function goHome() { if (TrinityOnline.table) TrinityOnline.home(); table = null; tally.hide(); openBox(null); showLog(false); TrinitySound?.hush(); TrinitySound?.music?.(null); if (game) game.dead = true; game = null; cast = null; MX.reset(); document.body.classList.remove('playing'); eye(null); TrinityHome.open(); }
const running = () => game && !game.dead && !game.ranking?.length;
// Sound: a click for every button, the switch in the header and the slider in the setup.
const BIG = '.gold, .play, .enter, .buy, .claim, .toggle, #b-play, #b-start';
addEventListener('click', e => { const b = e.target.closest?.('button:not(.card), select, summary'); if (b) { sfx('click', { big: b.matches(BIG) }); hushed = performance.now() + 450; } }, true);
/* A soft sound when the mouse comes over something to press. Not for fingers, and not again on the way across one button. */
let over = null, overAt = 0, hushed = 0;      // hushed: just after a click, when a new page can turn up under the mouse
addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const b = e.target.closest?.('button:not(.card, :disabled), select, summary');
  if (b === over || b && over && !over.isConnected && (b.dataset.go || b.dataset.do || b.textContent) === (over.dataset.go || over.dataset.do || over.textContent)) { over = b; return; }      // the page was drawn anew under a mouse that stood still
  over = b; if (!b || e.buttons || performance.now() < hushed || performance.now() - overAt < 45) return;
  overAt = performance.now(); sfx('hover');
}, { passive: true });
const drawSound = () => {
  const S = TrinitySound, off = S.muted || !(S.volume || S.musicVolume);
  $('b-sound').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4.500v-15L7 9Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="${off ? 'M16 9l5 6M21 9l-5 6' : 'M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11'}"/></svg>`;
  for (const s of document.querySelectorAll('[data-sound]')) {
    const v = Math.round((s.dataset.sound === 'music' ? S.musicVolume : S.volume) * 100);
    s.value = v; s.nextElementSibling.textContent = v + '%';
  }
  for (const box of document.querySelectorAll('.sound')) box.classList.toggle('mute', S.muted);
  $('b-mute').textContent = S.muted ? 'Unmute' : 'Mute all';
  $('no-music').hidden = !(Object.values(S.tracks).some(t => t.gone) && Object.values(S.tracks).every(t => !t.el));
};
/* The small windows at the top right, one at a time: the score, the sound and the settings. */
/* The score: how everybody has done in the games since you sat down at this table. scores: [{mode, over: this game ended a match, rows: [{name, place, face}]}],
   kept for this window only, so that it is still there when you find your way back to a party. */
let scores = [];
const keepScores = () => { try { sessionStorage.setItem('trinity.scores', JSON.stringify(scores.slice(-30))); } catch { /* private window */ } };
function scored(ranking, over) {
  scores.push({ mode: TrinityHome.modeTitle(game.mode, TrinityHome.aram ? 'aram' : TrinityHome.mayhem) || 'Base game', over, rows: ranking.map(r => ({ name: nameOf(r.p), place: r.place, face: heroes[r.p]?.html || '' })).sort((a, b) => a.place - b.place) }); keepScores();
}
function drawScore() {
  const g = game, now = g ? g.players.map(p => nameOf(p.i)) : [], same = s => s.rows.length === now.length && s.rows.every(r => now.includes(r.name)), esc = safeText, cell = p => `<td class="${p ? 'p' + p : ''}">${p || '–'}</td>`;
  let first = scores.length; while (first > 0 && same(scores[first - 1])) first--;
  const mine = scores.slice(first), before = scores.slice(0, first), most = innerWidth < 760 ? 4 : 7, shown = mine.slice(-most), set = MX.on() && MX.match;
  const people = now.map((name, i) => { const got = mine.map(s => s.rows.find(r => r.name === name).place); return { i, name, wins: got.filter(p => p === 1).length, sum: got.reduce((a, b) => a + b, 0), last: shown.map(s => s.rows.find(r => r.name === name).place), pips: set ? set.wins[i] : 0 }; }).sort((a, b) => b.pips - a.pips || b.wins - a.wins || a.sum - b.sum || a.i - b.i);
  const best = Math.max(0, ...people.map(p => set ? p.pips : p.wins)), at = mine.length - shown.length;
  const won = scores.filter(s => s.rows[0]?.name === 'You').length;
  $('score-body').innerHTML = (scores.length ? `<p class="sc-note">You have won ${won} of ${plural(scores.length, 'game')} at this table.</p>` : '') + (set ? `<p class="sc-note">First to ${TrinityMayhem.WINS} wins takes the match${set.done ? '. This one is decided' : ''}.</p>` : '')
    + (mine.length || set ? `<table><thead><tr><th scope="col">Player</th>${shown.map((s, k) => `<th scope="col" title="${esc(s.mode)}">${at + k + 1}${s.over ? '<i title="A match ended here"></i>' : ''}</th>`).join('')}<th scope="col">${set ? 'Match' : 'Wins'}</th></tr></thead><tbody>${people.map(p => `<tr class="${p.i ? '' : 'me'}"><th scope="row"><span class="sc-face">${heroes[p.i]?.html || ''}</span><span>${esc(p.name)}</span>${best && (set ? p.pips : p.wins) === best ? '<em>Leads</em>' : ''}</th>${p.last.map(cell).join('')}<td class="sc-w">${set ? `<span class="pips" aria-label="${plural(p.pips, 'win')}">${Array.from({ length: Math.max(TrinityMayhem.WINS, p.pips) }, (_, k) => `<i class="${k < p.pips ? 'won' : ''}"></i>`).join('')}</span>` : p.wins}</td></tr>`).join('')}</tbody></table>${mine.length ? `<p class="sc-foot">The numbers are the places in each game. Latest: ${esc(mine.at(-1).mode)}, won by ${esc(mine.at(-1).rows[0].name === 'You' ? 'you' : mine.at(-1).rows[0].name)}.</p>` : '<p class="sc-foot">The first game is being played.</p>'}` : '')
    + (before.length ? `<h3>${mine.length || set ? 'Before that, with others' : 'Previous games'}</h3><ol class="sc-old">${before.map((s, k) => ({ s, k })).reverse().slice(0, 12).map(({ s, k }) => `<li><b>Game ${k + 1}</b><small>${esc(s.mode)}</small><p>${s.rows.map(r => `<span class="${r.name === 'You' ? 'me' : ''} ${r.place === 1 ? 'p1' : ''}"><i>${r.place}</i>${esc(r.name)}</span>`).join('')}</p></li>`).join('')}</ol>` : '')
    || '<p class="sc-foot">No game is finished yet. When one is, you see here who won and which place everybody took.</p>';
}
const BOXES = { 'score-box': 'b-score', 'sound-box': 'b-sound', 'set-box': 'b-set' }, openedBox = () => Object.keys(BOXES).find(id => !$(id).hidden);
function openBox(id) {
  if (id) { eye(null); MX.unshow(); drawSound(); if (id === 'score-box') drawScore(); }
  for (const [box, b] of Object.entries(BOXES)) { $(box).hidden = box !== id; $(b).setAttribute('aria-expanded', box === id); }
}
for (const [box, b] of Object.entries(BOXES)) $(b).addEventListener('click', () => openBox($(box).hidden ? box : null));
/* A press outside only closes the window: it does not also play the card or press the button that lies there. */
let closing = false;
addEventListener('pointerdown', e => { closing = false; const box = openedBox(); if (box && !e.target.closest?.(`#${box}, #b-score, #b-sound, #b-set`)) { openBox(null); closing = true; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener('click', e => { if (closing && e.detail) { e.stopImmediatePropagation(); e.preventDefault(); } closing = false; }, true);
addEventListener('keydown', e => { const box = e.key === 'Escape' && openedBox(); if (box) { e.stopImmediatePropagation(); openBox(null); $(BOXES[box]).focus(); } }, true);
$('b-mute').addEventListener('click', () => { const S = TrinitySound; S.set(S.volume, !S.muted); drawSound(); if (!S.muted) sfx('turn'); });
for (const s of document.querySelectorAll('[data-sound]')) {      // moving a slider also turns the sound back on
  s.addEventListener('input', () => { const S = TrinitySound, v = s.value / 100; if (s.dataset.sound === 'music') S.set(S.volume, false, v); else S.set(v, false); drawSound(); });
  if (s.dataset.sound === 'effects') s.addEventListener('change', () => sfx('cards', { n: 3, gap: 90 }));
}
drawSound();
for (const b of ['b-home', 'b-leave']) $(b).addEventListener('click', () => { if (starting) return; openBox(null); if (running()) { $('leave-text').textContent = TrinityOnline.table ? 'A computer player takes over your hand, and it will not count in your profile. You stay in the party.' : 'It will not count in your profile.'; $('leave').returnValue = ''; $('leave').showModal(); } else goHome(); });
$('leave').addEventListener('close', () => { if ($('leave').returnValue === 'go') goHome(); });
TrinityHome.onplay = launch;
/* ---------- with others ---------- */
/* The computer players that fill an open party: as many as your rank would meet, and at least one. */
function guests() {
  const people = TrinityOnline.party?.seats.filter(s => s.online).length || 1, room = 6 - people, k = Math.min(room, Math.max(1, 1 + howMany(TrinityHome.tier()) - people)); if (room < 1) return [];
  return company(anyone || novice() ? Array(k).fill('rank') : foes.slice(0, room), TrinityHome.rank(), met).map(f => ({ name: f.name, level: f.level }));
}
TrinityHome.guests = guests;
TrinityOnline.onbegin = async b => {
  const now = () => TrinityOnline.table === b, seats = b.seats.slice(1).map(s => { const who = !s.person && TrinityRoster.person(s.name); return { name: s.name, level: s.level, person: !!s.person, look: s.person ? s : null, who: who ? s.level === 'rank' ? who : { ...who, tier: undefined } : undefined }; });
  if ($('end').open) { $('end').returnValue = 'next'; $('end').close('next'); await wait(0); }
  while (starting || ending) await wait(100);
  if (!now()) return;
  for (const d of document.querySelectorAll('dialog[open]')) if (d !== $('end')) d.close();
  TrinityHome.sat(b); table = seats;
  if (b.resume) { TrinitySound?.music?.(null); await TrinityHome.load([{ name: 'You' }, ...seats], null, true); if (game) game.dead = true; TrinityHome.close(); MX.reset(); newGame(); }
  else if (document.body.classList.contains('playing') && game && !MX.fresh()) depart(); else launch(seats);
};
TrinityHome.onquit = () => { if (document.body.classList.contains('playing')) { for (const d of document.querySelectorAll('dialog[open]')) d.close('stay'); goHome(); } };
TrinityHome.onsetup = openSetup;
TrinityHome.oncards = openHelp;
TrinityHome.ondress = dress;
addEventListener('resize', () => { layout(); reshapeIsle(); });
TrinityHome.open(true);
}
