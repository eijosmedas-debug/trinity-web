/* Trinity bots. They only use what a real player could see: their own hand, how many
   cards everyone holds, the piles, and which colours others recently could not follow. */
(function (root) {
'use strict';
const T = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Trinity;
const { SUITS, isWild } = T;
const { ROSTER, STYLE } = typeof module !== 'undefined' && module.exports ? require('./roster.js') : root.TrinityRoster;      // the other members, and how they like to play

/* shed: value of getting rid of a card    attack: weight of hurting others
   multi: how readily cards are stacked    suit/number: preference for the kind of match
   noise: randomness                       duel: appetite for duels
   react: seconds needed in the opening race   dull: how often a turn is played without a plan
   ahead: tries its moves out first, rollouts times and for at most ms */
const LEVELS = {
  easy:       { label: 'Easy',       shed: 4,  attack: 0.2, multi: 0.25, suit: 8, number: 0, noise: 16, duel: 0,   react: [3.5, 6.5], dull: 1 },
  medium:     { label: 'Medium',     shed: 9,  attack: 0.8, multi: 1,    suit: 0, number: 5, noise: 6,  duel: 0.6, react: [2.4, 4.5] },
  smart:      { label: 'Smart',      shed: 10, attack: 1,   multi: 1,    suit: 0, number: 0, noise: 0.5, duel: 1,  react: [1.6, 3.2], smart: true, ahead: true },
  aggressive: { label: 'Aggressive', shed: 8,  attack: 2,   multi: 1,    suit: 0, number: 2, noise: 2,  duel: 2,   react: [1.6, 3.4], smart: true },
  defensive:  { label: 'Defensive',  shed: 13, attack: 0.5, multi: 1,    suit: 0, number: 0, noise: 1,  duel: -3,  react: [2, 3.8],   smart: true },
};

/* One step for every rank, from Wood to Conqueror: how well the others at your table play when they come from your own rank. */
const SKILL = [
  { dull: 1,    shed: 4,  attack: .2,  multi: .25, suit: 8, number: 0, noise: 16,  duel: 0,  react: [3.6, 6.8] },
  { dull: .75,  shed: 5,  attack: .3,  multi: .4,  suit: 5, number: 1, noise: 13,  duel: .2, react: [3.2, 6] },
  { dull: .48,  shed: 7,  attack: .5,  multi: .7,  suit: 2, number: 3, noise: 10,   duel: .4, react: [2.8, 5.2] },
  { dull: .25,  shed: 8,  attack: .7,  multi: 1,   suit: 0, number: 4, noise: 7,   duel: .6, react: [2.4, 4.5] },
  { dull: .08,  shed: 9,  attack: .9,  multi: 1,   suit: 0, number: 2, noise: 4,   duel: .8, react: [2.1, 4], smart: true },
  { dull: 0,    shed: 10, attack: 1,   multi: 1,   suit: 0, number: 0, noise: 1.5, duel: 1,  react: [1.9, 3.6], smart: true },
  { dull: 0,    shed: 10, attack: 1,   multi: 1,   suit: 0, number: 0, noise: 1,   duel: 1,  react: [1.7, 3.3], smart: true, ahead: true, rollouts: 200, ms: 400 },
  { dull: 0,    shed: 10, attack: 1.1, multi: 1,   suit: 0, number: 0, noise: .5,  duel: 1,  react: [1.5, 3], smart: true, ahead: true, rollouts: 420, ms: 600 },
  { dull: 0,    shed: 10, attack: 1.2, multi: 1,   suit: 0, number: 0, noise: .2,  duel: 1.2, react: [1.3, 2.7], smart: true, ahead: true, rollouts: 1000, ms: 900 },
];
/* div: the division, 0 to 3. Each one is a quarter of the way to the next rank. */
function between(tier, div) {
  const t = Math.max(0, Math.min(8, tier)), a = SKILL[t], b = SKILL[t + 1], q = div / 4; if (!b || !q) return a;
  const mix = (x, y) => x + (y - x) * q, k = { ...a };
  for (const n in a) if (typeof a[n] === 'number' && typeof b[n] === 'number') k[n] = mix(a[n], b[n]);
  k.react = a.react.map((x, i) => mix(x, b.react[i]));
  return k;
}
const skill = (tier, style = 'sly', div = 0) => { const k = between(tier, div), s = STYLE[style]; return { ...k, pace: s.pace, taste: s.taste, attack: k.attack * s.attack, duel: tier < 2 ? k.duel : k.duel + s.duel }; };
/* Who sits down with somebody of this rank: members of about the same one, somebody new most times. levels: one for each seat, 'rank' or one of LEVELS. */
const HOME = { easy: 0, medium: 2, defensive: 4, smart: 5, aggressive: 7 };
function company(levels, tier, not = [], rnd = Math.random) {
  const used = new Set();
  return levels.map(level => {
    const t = HOME[level] ?? tier, hero = b => b.photo.split('-')[0], who = ROSTER.filter(b => !used.has(b)).map(b => [Math.abs(b.tier + (level === 'rank' ? b.div / 4 : 0) - t) + rnd() * 1.8 + (not.includes(b.name) ? 1 : 0) + ([...used].some(u => hero(u) === hero(b)) ? .5 : 0), b]).sort((a, b) => a[0] - b[0])[0][1]; used.add(who);
    return level === 'rank' ? { name: who.name, level, who } : { name: who.name, level, who: { ...who, tier: undefined } };
  });
}

const count = (cards, f) => cards.reduce((n, c) => n + (f(c) ? 1 : 0), 0);

class Bot {
  /* who: a member of the roster, who plays as well as their rank. */
  constructor(level, who) { this.memory = new Map(); this.level = level; this.who = who; this.k = level === 'rank' ? skill(who.tier, who.style, who.div) : LEVELS[level]; this.easy = this.k.dull >= 1; }

  /* ---------- memory ---------- */
  /* After a swap you know the cards you gave away, for as long as they are still there. */
  gave(to, cards) { for (const c of cards) this.memory.set(c.id, to); }
  known(f) { return f.hand.filter(c => this.memory?.get(c.id) === f.i); }
  /* Two cards you know, with different numbers: they need at least two turns, and you see it coming. */
  held(f) { return new Set(this.known(f).map(c => c.n)).size >= 2; }
  knows(f) { return this.known(f).length > 0; }

  /* ---------- opening race ---------- */
  race(game, p, claim) {
    const options = [];
    game.piles.forEach((pile, i) => {
      const same = p.hand.filter(c => c.n === game.top(pile).n), free = same.length ? [] : p.hand.filter(c => game.canOpen(p, [c], i)), many = c => free.filter(x => x.n === c.n), any = free.reduce((a, c) => !a || many(c).length > many(a).length ? c : a, null), cards = any ? many(any) : same;
      if (cards.length) options.push({ pile: i, cards: this.k.multi >= 1 ? cards : [cards[0]] });
    });
    if (!options.length) return;
    options.sort((a, b) => b.cards.length - a.cards.length);
    const [lo, hi] = this.k.react;
    game.sleep((lo + game.random() * (hi - lo)) * 1000 * (1 + ((this.k.pace || 1) - 1) * .3), 'race').then(() => claim(options[0]));
  }

  /* ---------- a turn ---------- */
  async turn(game, p) {
    // The first move of a turn comes after anything from no time at all to a second and a half, as it does with people. (What the best ones need to look ahead is part of it.)
    if (this.began !== game.moves) { this.began = game.moves; await game.sleep(Math.max(0, game.random() * 1500 - (this.k.ahead ? this.k.ms || 450 : 0)), 'race'); } else await game.sleep(this.k.pace || 1, 'think');
    if (this.k.dull > 0 && this.k.dull < 1) this.easy = game.random() < this.k.dull;
    const aug = game.mayUse(p) && this.augment(game, p);
    if (aug) return { type: 'aug', id: aug };
    if (game.due && !p.hand.some(c => game.canPlay(p, [c]))) return { type: 'draw' };
    // Arms Race: having to discard is a present, as long as a card is left.
    if (game.pending && game.rules.arms && p.hand.length > game.penalty(p) && (!game.lives || game.duel && !game.standing)) return { type: 'draw' };
    // Battle Royale: cards are lives, so a few 7s are a present, except in a duel.
    if (game.pending && game.lives && !game.rules.arms && (!game.duel || game.standing) && p.hand.length + game.penalty(p) <= Math.min(this.easy ? 12 : Infinity, game.limitOf(p)) && (this.easy || game.random() < .92)) return { type: 'draw' };
    if (game.due) {
      const n = game.strike ? 3 : 7, sevens = p.hand.filter(c => game.canPlay(p, [c]));
      const deadly = game.pending && game.rules.arms || p.hand.length + (game.strike ? game.discard.length : game.penalty(p)) > game.limitOf(p);
      if (this.easy && !deadly && game.random() < 0.35) return { type: 'draw' };
      const all = game.arrange(p, p.hand.filter(c => c.n === n && (!game.lock || c.s === game.lock.color)));
      // Stacking every 7 pays off when attacking; otherwise keep one for the way back.
      let move = all && (this.k.attack >= 1 || all.length === p.hand.length) ? all : [sevens[0]];
      if (game.lives && move.length >= p.hand.length) { if (p.hand.length < 2) return { type: 'draw' }; move = [sevens[0]]; }      // never their last card
      return { type: 'play', cards: move };
    }
    if (p.guru) { const run = this.longRun(game, p); if (run.length > 1) return { type: 'play', cards: run }; }
    // Nobody is in a hurry in Battle Royale: the card of the round first, and then see.
    if (!this.easy && (!game.duel || game.standing) && game.mayDraw() && p.hand.length < game.limitOf(p) && game.lives && game.random() < .9) return { type: 'draw' };
    if (this.spinning(game, p) && p.wheel >= 4) return this.lastSpins(game, p);
    if (this.spinning(game, p) && p.wheel < 4 && p.hand.length + 5 > game.limitOf(p)) return this.makeRoom(game, p);
    if (this.k.ahead) return this.lookAhead(game, p);
    const best = this.best(game, p), full = p.hand.length >= game.limitOf(p);      // one more card would be the end
    if (full) return best && best.score > -1000 ? { type: 'play', cards: best.cards } : { type: 'pass' };
    // Drawing costs a card, so a play only has to be better than that.
    if (best && best.score > (game.drewThisTurn ? 0 : game.halving?.() && !this.easy && game.opponents(p.i).every(f => this.held(f)) ? -1 : -6))      // Domination: more cards are welcome while you know what the others hold
      return { type: 'play', cards: best.cards };
    return { type: game.drewThisTurn ? 'pass' : 'draw' };
  }

  candidates(game, p) {
    const seen = new Set(), list = [];
    for (let n = 0; n < 12; n++) {
      const group = p.hand.filter(c => c.n === n && (!game.lock || isWild(c) || c.s === game.lock.color));
      const firsts = group.filter(c => game.fits(c));
      for (const f of firsts) {
        const rest = group.filter(c => c !== f);
        for (let size = 0; size <= rest.length; size++) {
          for (const last of size ? rest : [f]) {
            const mid = rest.filter(c => c !== last).slice(0, Math.max(0, size - 1));
            const cards = size ? [f, ...mid, last] : [f];
            const key = cards.map(c => c.s).sort().join() + n + '|' + (isWild(f) ? '' : last.s);
            if (seen.has(key)) continue;
            seen.add(key);
            if (game.canPlay(p, cards)) list.push(cards);
          }
        }
      }
    }
    return list;
  }

  /* ---------- Lucky Wheel ---------- */
  /* Four more cards on each of four turns, and the fifth has to end with 7 or fewer. The plan: get rid of what you can, and
     keep what makes a big hand small. On the fifth turn swap the hand away with a 2, or on the turn before throw it away with a 9:
     that leaves 8, and then one card is enough, and a 5 or a big pair more than enough. 4s go on any colour. */
  spinning(game, p) { return !!p.wheel && !this.easy && !game.due && !game.emp; }
  /* How many cards are left after this play, as far as anybody can tell. */
  sizeAfter(game, p, cards) {
    const n = cards[0].n, pile = game.pile(), m = p.hand.length - cards.length, eff = cards.length + (pile.fresh && pile.cards.length === 1 && game.top(pile).n === n ? 1 : 0);
    if (!m && n !== 9 && n !== 2 && n !== 6) return 0;
    if (n === 2) { const list = game.swappable(p.i); if (!list.length) return m; const x = this.swapPlan(game, p, m, list, eff); return x.out ? 99 : x.mine; }
    if (n === 3 && !game.rules.strike) return m + game.discard.length;
    if (n === 5) return Math.max(0, m - eff);
    if (n === 6) return new Set([...cards.map(c => c.s), ...(game.turnSuits[6] || [])]).size >= game.quad(p) ? 0 : m + (game.has(p, 'noDraw') ? 0 : game.has(p, 'extmag') ? 2 * eff : eff);
    if (n === 9 && eff === 1) return 8;
    return m;
  }
  /* The smallest hand one play can leave next turn, from these cards. The colour is not known yet, so 4s and 9s count as sure and the rest nearly so. */
  smallestNext(game, p, cards) {
    const by = {}; for (const c of cards) by[c.n] = (by[c.n] || 0) + 1;
    const others = game.alive().filter(f => f !== p).map(f => f.hand.length).filter(x => x > 0), h = cards.length; let best = h;
    for (const n in by) best = Math.min(best, +n === 2 && others.length && by[n] % 2 ? Math.min(...others) : +n === 5 ? h - 2 * by[n] : +n === 6 || +n === 9 ? h : h - by[n]);
    return best;
  }
  lastSpins(game, p) {
    const max = game.limitOf(p), last = p.wheel >= 5, rate = cards => {
      const n = cards[0].n, after = this.sizeAfter(game, p, cards); if (after > max) return -9999;
      if (!after && game.lastPlay(p)) return 5000;
      if (last) return after <= 7 ? 3000 - after : (n === 6 ? 40 : 0) - after;
      const left = p.hand.filter(c => !cards.includes(c)), next = n === 2 && after !== left.length || n === 9 && after === 8 ? after - 1 : this.smallestNext(game, p, left);      // a hand you have not seen: one card of it goes for sure
      return next <= 7 ? 1000 - 10 * next - after : -next;
    };
    const list = this.candidates(game, p).map(cards => ({ cards, score: rate(cards) + game.random() * .5 })).sort((a, b) => b.score - a.score), best = list[0], good = best && best.score > 500;
    if (good) return { type: 'play', cards: best.cards };
    if (last && p.hand.length <= 7) return { type: 'pass' };      // small enough as it is
    if (!game.drewThisTurn && p.hand.length < max) return { type: 'draw' };      // the card of the round may be the one that saves them
    return best && best.score > -5000 ? { type: 'play', cards: best.cards } : { type: game.drewThisTurn || p.hand.length >= max ? 'pass' : 'draw' };
  }
  /* With a card limit (Airstrike), the next four must fit: 11 cards at most at the end of this turn. */
  makeRoom(game, p) {
    const max = game.limitOf(p), list = this.candidates(game, p).map(cards => ({ cards, after: this.sizeAfter(game, p, cards) })).filter(o => o.after <= max).sort((a, b) => a.after - b.after || this.likes(b.cards) - this.likes(a.cards));
    if (list.length && list[0].after + 4 <= max) return { type: 'play', cards: list[0].cards };
    if (p.hand.length + 4 <= max) return { type: 'pass' };
    if (!game.drewThisTurn && p.hand.length < max) return { type: 'draw' };
    return list.length ? { type: 'play', cards: list[0].cards } : { type: 'pass' };
  }
  /* Before that: out with whatever does not help later. */
  forLater(game, p, cards) {
    if (!this.spinning(game, p) || p.wheel >= 4) return 0;
    const n = cards[0].n, left = p.hand.filter(c => c.n === n).length - cards.length;
    return (n === 2 || n === 9) && !left ? -15 : 8 * cards.length;
  }

  /* A nudge towards the cards they enjoy playing. */
  likes(cards) { return this.k.taste?.[cards[0].n] || 0; }

  best(game, p) {
    let best = null;
    for (const cards of this.candidates(game, p)) {
      const score = this.score(game, p, cards) + this.likes(cards) + this.forLater(game, p, cards) + (game.random() - 0.5) * 2 * this.k.noise;
      if (!best || score > best.score) best = { cards, score };
    }
    return best;
  }

  /* Play the most promising moves to the end many times over and keep the one that wins most.
     game.think = {rollouts, ms} caps the work; short pauses keep the screen smooth. */
  async lookAhead(game, p) {
    const { rollouts = this.k.rollouts || 200, ms = this.k.ms || 450, pause = true } = game.think || {};
    const options = this.candidates(game, p)
      .map(cards => ({ move: { type: 'play', cards }, guess: this.score(game, p, cards), like: this.likes(cards) }))
      .sort((a, b) => b.guess - a.guess);
    if (options.length && options[0].guess > 5000) return options[0].move;    // wins on the spot
    options.splice(6);
    options.push({ move: { type: game.drewThisTurn || p.hand.length >= game.limitOf(p) ? 'pass' : 'draw' }, guess: -6 });
    if (options.length === 1) return options[0].move;
    for (const o of options) o.sum = o.n = 0;
    const value = o => (o.n ? o.sum / o.n : 0) + Math.max(-40, Math.min(40, o.guess)) * 0.001 + (o.like || 0) * .002;
    const begin = Date.now();
    let slice = begin;
    // The time goes to the moves that look best: twice on the way, the weaker half is dropped.
    let race = options.slice();
    for (let r = 0; r < rollouts && Date.now() - begin < ms; r++) {
      if (race.length > 2 && rollouts >= 60 && (r === Math.floor(rollouts * .3) || r === Math.floor(rollouts * .62))) race = race.sort((a, b) => value(b) - value(a)).slice(0, Math.max(2, Math.ceil(race.length / 2)));
      const o = race[r % race.length];
      o.sum += await this.rollout(game, p, o.move);
      o.n++;
      if (pause && Date.now() - slice > 8) { await new Promise(f => setTimeout(f, 0)); slice = Date.now(); }
    }
    return race.reduce((a, b) => (value(b) > value(a) ? b : a)).move;
  }
  async rollout(game, p, move) {
    const g = game.fork(p, ROLLOUT);
    for (const f of game.opponents(p.i)) for (const c of this.known(f)) {      // the cards it knows are where it knows them to be
      const mine = g.players[f.i].hand; if (mine.includes(c)) continue;
      const at = [g.draw, g.discard, ...g.players.filter(x => x.i !== p.i).map(x => x.hand)].find(l => l.includes(c)), k = mine.findIndex(x => !this.known(f).includes(x)); if (at && k >= 0) { at[at.indexOf(c)] = mine[k]; mine[k] = c; }
    }
    const stop = g.moves + 14 * g.players.length;
    let first = move;
    g.players[p.i].agent = { __proto__: ROLLOUT, turn: async (a, b) => { const m = first; first = null; return m || ROLLOUT.turn(a, b); } };
    await g.act(g.players[p.i]);
    while (!g.over && g.moves < stop) await g.takeTurn();
    g.rank();
    const place = g.ranking.find(x => x.p === p.i).place;
    return place === 1 ? 1 : 0.35 * (g.players.length - place) / g.players.length;
  }

  /* Many pairs: play efficiently. Few pairs: churn the hand and hunt for combos. */
  style(p) {
    const by = {};
    for (const c of p.hand) by[c.n] = (by[c.n] || 0) + 1;
    const paired = Object.values(by).filter(v => v > 1).reduce((a, b) => a + b, 0);
    return paired >= p.hand.length / 2 ? 'combo' : 'cycle';
  }

  score(game, p, cards) {
    if (game.standing) return this.stand(game, p, cards);
    if (game.lives) return this.survive(game, p, cards);
    const k = this.k, n = cards[0].n, pile = game.pile(), top = game.top(pile);
    const fresh = pile.fresh && pile.cards.length === 1 && top.n === n;
    const eff = cards.length + (fresh ? 1 : 0);
    const left = p.hand.filter(c => !cards.includes(c));
    const m = left.length;
    const foes = game.opponents(p.i);
    const next = foes.length === 1 ? foes[0] : game.players[game.nextFrom(p.i)];
    const wall = foes.some(f => game.unskippable(f));      // somebody who cannot be skipped
    const threat = Math.max(0, 6 - next.hand.length);     // how close the next player is to winning
    const small = Math.min(...foes.map(f => f.hand.length + (game.halving?.() && !this.easy && this.held(f) ? 2 : 0)));      // two cards you know: they are not about to win
    const mode = k.smart ? this.style(p) : 'combo';
    const suitsOf = num => new Set(p.hand.filter(c => c.n === num).map(c => c.s)).size;
    const color = isWild(cards[0]) ? pile.color : cards[cards.length - 1].s;
    const late = !!game.duel;    // hand size is what counts now
    const rare = game.halving?.();      // in Domination hands change too often to collect four of a kind

    let s = cards.length * k.shed;
    if (cards.length > 1) s += (k.multi - 0.5) * 6 * (cards.length - 1) - (k.multi < 1 ? k.shed * (cards.length - 1) : 0);
    if (cards[0].s === pile.color && !isWild(cards[0])) s += k.suit;
    if (n === top.n) s += k.number;
    if (k.smart) s += count(left, c => c.s === color) * 1.2;   // stay playable next turn

    // Somebody waits for their loan to pay off: give them cards, or at least make them wait longer.
    if (!this.easy && foes.some(f => this.runner(game, f))) {
      const near = this.runner(game, next);
      s += n === 7 ? (near ? 90 : 0) : n === 3 && game.rules.strike ? (near && game.discard.length ? 90 : 0) : n === 2 ? 70 : n === 9 && eff > 1 ? 80 : near && (n === 8 || n === 10 && eff % 2 && foes.length > 1) ? 25 : 0;
    }
    const out = game.lastPlay(p) ? 10000 : 60;      // an empty hand wins, unless more cards are on their way
    if (game.quiet(p, cards)) return m ? s : out;
    const wins = () => out, max = game.limitOf(p);
    // What so many cards do to the next player: a burden, or the end of them.
    const burden = extra => (next.hand.length + extra > max ? (foes.length === 1 ? 200 : 40) * k.attack : 0);
    switch (n) {
      case 0: {
        if (new Set([...cards.map(c => c.s), ...(game.turnSuits[0] || [])]).size >= game.quad(p)) return s + 400;
        if (!m) return wins();
        if (game.has(p, 'zeroSelf')) { if (m <= eff) return wins(); s += eff * k.shed; break; }
        if (game.rules.betrayer) { s += small <= eff ? 80 : small <= 3 ? 6 * eff : -4 * eff; break; }      // the last card of somebody is worth the most
        const best = Math.max(...foes.map(f => f.hand.length > 3 ? 1 : 0));
        s += best ? -eff * 6 * (1 - Math.min(1, k.attack)) + (small <= 5 ? 5 * k.attack * eff : 1) : 0;
        if (k.smart && !rare && mode === 'cycle' && suitsOf(0) >= 3) s -= 14;
        break;
      }
      case 1: {
        if (!m) return wins();
        if (eff >= 3 && game.discard.length && game.has(p, 'highway')) { s += 12; break; }      // another play
        if (eff % 2) {
          const other = game.piles[1 - game.active], t = game.top(other);
          const fit = (col, num) => count(left, c => isWild(c) || !col || c.s === col || c.n === num);
          s += (fit(other.color, t.n) - fit(color, 1)) * (k.smart ? 1.5 : 0.5);
        }
        s -= 2;
        break;
      }
      case 2: {
        const plan = this.swapPlan(game, p, m, game.swappable(p.i), eff);
        if (plan.out) return -9999;                        // more cards than this bot may hold
        s += plan.kills * (plan.kills >= foes.length ? 500 : 60);
        if (plan.mine === 0) return wins();
        if (plan.gift) s -= this.easy ? 30 : 5000;
        if (game.halving?.() && m > 1 && !this.easy) {
          // Domination turns on the 2s. The first one tells you what they hold; the later ones hand over your worst cards, most of all to somebody who is about to win.
          const first = !foes.some(f => this.knows(f)), bad = left.filter(c => [1, 10, 11, 3, 4].includes(c.n)).length;
          s += (m - plan.mine) * 4 + Math.min(bad, Math.floor(m / 2)) + (first ? 16 : 0) + (small <= 4 ? Math.max(0, Math.floor(m / 2) - small + 1) * 12 * k.attack + (small <= 2 ? 25 : 0) : 0);
          break;
        }
        if (game.halving?.() && m > 1) { s += (m - plan.mine) * (this.easy ? 1 : 4) + (small <= 4 ? Math.max(0, Math.floor(m / 2) - small + 1) * 12 * k.attack + (small <= 2 ? 25 : 0) : 0); break; }      // a leader with a bad hand is worth some cards
        s += (m - plan.mine) * (this.easy ? 1 : 9);
        break;
      }
      case 3: {
        const d = game.discard.length;
        if (game.rules.strike) { if (!m && !d) return wins(); s += d * (1 + threat * .5) * k.attack + (d ? burden(d) : 0); break; }
        if (!m && !d) return wins();
        const hunting = k.smart && !rare && mode === 'cycle' && !late && small > 4 && (suitsOf(0) >= 3 || suitsOf(6) >= 3);
        s -= d * (hunting ? 1 : this.easy ? 2 : 9);
        break;
      }
      case 4: {
        if (m <= 3) s += 8;                                // never get stuck holding a last 4
        else if (k.smart) s -= 5;                          // otherwise it is a useful wild
        if (eff >= 2 && !game.lock) s += 5 * k.attack + threat * 2;
        if (k.smart) s += Math.max(...SUITS.map(x => count(left, c => c.s === x && !isWild(c)))) * 1.5;
        break;
      }
      case 5: {
        if (m <= eff) return wins();
        s += eff * k.shed;
        if (k.smart && mode === 'combo' && !late && m > 4) s -= 12 * eff;   // save it for the finish
        break;
      }
      case 6: {
        const all = new Set([...cards.map(c => c.s), ...(game.turnSuits[6] || [])]).size;
        if (all >= game.quad(p)) return wins();
        if (game.has(p, 'noDraw')) { s += 16; break; }
        const draws = game.has(p, 'extmag') ? 2 * eff : eff;
        if (m + draws > max) return -9999;
        s += -draws * k.shed * 0.6 + 6;
        s += count(left, c => c.s === color || isWild(c)) ? 6 : 0;
        if (k.smart && !rare && suitsOf(6) >= 3 && small > 2) s -= 16;
        break;
      }
      case 7:
        if (game.rules.arms) { s += next.hand.length <= game.penalty(next) + 2 * eff ? 60 * Math.max(.5, k.attack) : -3 * eff; break; }
        s += eff * (4 + threat * 2) * k.attack + burden(game.pending + 2 * eff);
        break;
      case 8:
        if (!m) return wins();
        if (wall && (game.single || foes.length === 1)) { if (!this.easy) s += 6 * (cards.length - 1) - 9 * count(left, c => c.n === 8); break; }      // the turn does not come back: all of them now, or one a turn
        s += (game.single || eff % foes.length === 0 && !wall ? 9 : 2 + threat) * Math.max(0.4, k.attack);
        break;
      case 9: {
        if (eff >= 2) {
          if (!m) return wins();
          s += Math.max(0, 8 - small) * 4 * k.attack - (small > 7 ? 8 : 0);
        } else {
          s += (m - 8) * (this.easy ? 2 : 9);
          if (k.smart && mode === 'cycle' && m >= 6) s += 6;
        }
        break;
      }
      case 10: {
        if (!m) return wins();
        if (foes.length > 1 && eff % 2) {
          game.dir *= -1;
          const after = game.players[game.nextFrom(p.i)].hand.length;
          game.dir *= -1;
          s += (after - next.hand.length) * 1.5 * k.attack;
          // Reversing late in a round of the final duel uses it up: good for whoever leads.
          const d = game.duel, had = d ? game.alive().filter(x => x.i === p.i || d.played.has(x.i)).length : 0;
          if (k.smart && had * 2 > foes.length + 1 && had <= foes.length) s += (small - m) * 2;
        }
        s -= 1;
        break;
      }
      case 11: {
        if (!m) return wins();
        const all = fresh ? [top, ...cards] : cards;
        const pair = all.some((c, i) => all.some((d, j) => j > i && c.s === d.s));
        if (pair) {
          if (game.duel && !game.duel.final) s += this.slip(game, p, m, small);   // more time only helps whoever is behind
          else if (game.has(p, 'stakes')) s += this.gamble(p, foes, m, small);
          else {
            const edge = Math.max(...foes.map(f => f.hand.length)) - m;
            s += k.duel * (edge * 8 - 4);
          }
        }
        break;
      }
    }
    if (!m) return wins() - (n === 7 ? 10 : 0);
    return s;
  }

  /* Battle Royale: whoever plays their last card is out. So hold on to enough of them, keep the parts of a combination
     together, and in a duel, also the final one, get below the others, but never to nothing. */
  survive(game, p, cards) {
    const k = this.k, n = cards[0].n, pile = game.pile(), top = game.top(pile), eff = cards.length + (pile.fresh && pile.cards.length === 1 && top.n === n ? 1 : 0), left = p.hand.filter(c => !cards.includes(c)), m = left.length;
    const foes = game.opponents(p.i), big = Math.max(...foes.map(f => f.hand.length)), small = Math.min(...foes.map(f => f.hand.length)), duel = !!game.duel, easy = this.easy, OUT = -9999;
    const same = num => count(p.hand, c => c.n === num), color = isWild(cards[0]) ? null : cards[cards.length - 1].s, had = num => game.turnSuits?.[num]?.size || 0;
    if (game.quiet(p, cards)) return m ? -4 * cards.length : OUT;
    if (n === 6 && had(6) + cards.length >= game.quad(p)) return 10000;
    if (n === 0 && had(0) + cards.length >= game.quad(p)) return m || foes.length === 1 ? 600 + 5 * big : OUT;
    if (n === 2 && !easy) {
      const take = duel ? small : big;
      if (!m) return eff % 2 && take ? (duel ? 1 - take : take) * 7 - 3 : OUT;      // your last card for their whole hand: they draw one
      return duel ? (m - take) * 7 : (take - m) * 7 * (eff % 2 || foes.length > 1 ? 1 : 0) - 3;
    }
    if (!m) return n === 6 ? 10 : n === 3 && game.discard.length && !game.rules.strike ? 12 : n === 9 && eff === 1 ? 30 : OUT;
    // In a duel fewer cards win; otherwise many cards are a good thing, and few mean waiting to lose.
    let s = duel ? cards.length * (m >= 2 || small <= 1 ? 9 : -12) : cards.length * (easy ? (m >= 8 ? 6 : m >= 6 ? 3 : m >= 4 ? 0 : m >= 2 ? -7 : -25) : m >= 13 ? 5 : m >= 10 ? 2 : m >= 7 ? -2 : m >= 4 ? -7 : m >= 2 ? -14 : -30);
    s += count(left, c => !color || c.s === color || isWild(c)) * .6;
    switch (n) {
      case 0: if (game.rules.betrayer) { s += small <= eff ? 60 : 3 * eff; break; } s += duel ? 6 * eff : small > 3 ? 5 * k.attack * eff : 0; if (!easy && same(0) >= 2 && !duel) s -= 9 * same(0); break;
      case 1: case 10: s += n === 1 && eff >= 3 && game.discard.length && game.has(p, 'highway') ? 12 : 1; break;
      case 3: { const d = game.discard.length; if (!game.rules.strike) s += duel ? -9 * d : Math.min(d, 12) * 5; else s -= duel ? 0 : d * .5; break; }
      case 4: s += eff >= 2 && !game.lock ? 5 * k.attack : -3; break;
      case 5: s += duel ? Math.min(eff, m - 1) * 9 - (m <= eff ? -OUT : 0) : m <= eff ? OUT : -7 * eff; break;
      case 6: if (!easy && !duel) s += same(6) >= 2 && had(6) + same(6) < game.quad(p) ? -8 : 7; { const more = game.has(p, 'extmag') && !game.has(p, 'noDraw'), draws = more ? 2 * eff : eff; if (more && m + draws > game.limitOf(p)) return OUT; s += duel ? -5 * draws : 5 * draws; } break;
      case 7: if (game.rules.arms) { s += small <= game.pending + 2 * eff ? 40 : 2 * eff; break; } s += duel ? 9 * eff * k.attack : -5 * eff; break;
      case 8: s += (game.single || duel && eff % foes.length === 0) && !foes.some(f => game.unskippable(f)) ? 9 : 1; break;
      case 9: if (eff === 1) s += duel ? (m - 8) * 8 : (8 - m) * 6; else s += duel ? (8 - small) * 6 : (big - 8) * 4 * k.attack; break;
      case 11: if (game.has(p, 'stakes') && !(game.duel && !game.duel.final) && game.pairOf(p, eff > cards.length ? [top, ...cards] : cards)) s += duel ? this.gamble(p, foes, m, small) : (small - m) * 4 - 4; else if (game.pairOf(p, eff > cards.length ? [top, ...cards] : cards)) s += duel ? this.slip(game, p, m, small) : (big - m) * 9 + 10 * k.attack + (k.duel < 0 ? -25 : 4); else s -= easy ? 0 : 10; break;
    }
    return s;
  }

  /* The final duel of the Colosseum: whoever has no cards left is out, the last one with cards wins, and after three turns most cards. So
     nothing is played for nothing: a card has to cost the others more than it costs you, or finish somebody. -6 is what passing is worth. */
  stand(game, p, cards) {
    const k = this.k, n = cards[0].n, pile = game.pile(), top = game.top(pile), eff = cards.length + (pile.fresh && pile.cards.length === 1 && top.n === n ? 1 : 0), m = p.hand.length - cards.length, OUT = -9999, KILL = 90;
    const foes = game.opponents(p.i), sizes = foes.map(f => f.hand.length), big = Math.max(...sizes), small = Math.min(...sizes), last = foes.length === 1, none = game.dry(), had = num => game.turnSuits?.[num]?.size || 0;
    if (game.quiet(p, cards)) return m ? -7 * cards.length : OUT;
    if (n === 6 && had(6) + cards.length >= game.quad(p)) return 10000;
    if (n === 0 && had(0) + cards.length >= game.quad(p)) return last ? 10000 : m ? 300 + 5 * big : OUT;
    const killed = n === 0 ? small <= eff : n === 9 && eff > 1 && none, over = killed && last;      // the last one of the others gone: that wins it, also with your last card
    if (over) return 9000;
    if (n === 2) return eff % 2 ? (big - m) * 8 - 6 * cards.length + (m ? 0 : last ? 9000 : KILL) : m ? -7 * cards.length : OUT;
    if (n === 3 && !game.rules.strike) return game.loose ? game.loose * 7 - 7 : m ? -7 : OUT;
    if (n === 9 && eff === 1) return none ? OUT : (8 - m) * 7 - 7;
    if (!m) return OUT;
    const behind = p.hand.length <= big, s = -7 * cards.length;
    switch (n) {
      case 0: return s + (killed ? KILL : (behind ? 7.5 : 6) * eff * Math.max(.7, k.attack));
      case 5: return m <= eff ? OUT : s - 7 * eff;
      case 6: return s + (none ? 0 : 7 * eff);
      case 7: return s + (game.rules.arms ? (small <= game.pending + 2 * eff ? KILL : 12 * eff) : none ? 0 : -9 * eff);
      case 9: return s + (none ? KILL : (big - 8) * 6);
      case 11: return game.pairOf(p, eff > cards.length ? [top, ...cards] : cards) && !(game.duel && !game.duel.final) ? s + (m - small) * 9 + (behind ? 6 : 0) : s;
    }
    return s;
  }

  /* Best outcome of `times` hand swaps: own hand size, whether somebody is handed the win, how many get
     more cards than they may hold (kills), and whether that happens to the bot itself (out). */
  swapPlan(game, p, mine, options, times) {
    let best = null;
    const max = game.limitOf(p), caps = options.map(f => game.limitOf(f));
    const walk = (me, others, left, first, kills = 0) => {
      const out = me > max;
      if (!left || out || others.every(x => x === null)) {
        const gift = me > 0 && others.some(x => x === 0);
        const value = me * 10 + (gift ? 1000 : 0) + (out ? 5000 : 0) - kills * 600 - (first !== null && this.runner(game, options[first]) ? 500 : 0);
        if (!best || value < best.value) best = { mine: me, gift, value, first, kills, out };
        return;
      }
      others.forEach((x, i) => {
        if (x === null) return;         // eliminated by an earlier swap
        const o = others.slice();       // an empty hand here is the bot's own, and it may take that back
        const gave = game.halving?.() && me > 1 ? Math.floor(me / 2) : me, kill = gave > caps[i]; o[i] = kill ? null : gave;
        walk(x + me - gave, o, left - 1, first === null ? i : first, kills + kill);
      });
    };
    walk(mine, options.map(f => this.load(game, f)), Math.min(times, 4 - (times % 2 ? 1 : 0)), null);
    return best;
  }

  /* A pair of 11s in a duel: more time only helps whoever is behind. With Accountability it is the way out, best when the duel looks lost. */
  slip(game, p, m, small) { return game.standIns(p).length && !(game.has(p, 'conqueror') && m < small) ? Math.max(6, (m - small + 1) * 12) : (m - small) * 4; }

  /* ---------- follow-up choices ---------- */
  async target(game, p, req) {
    await game.sleep(0.5, 'think');
    if (req.reason === 'sabotage') {      // eight new cards for whoever that hurts the most, or for themselves when that helps more
      if (p.wheel >= 4 && p.hand.length > 8 && !this.easy && req.options.includes(p)) return p;      // Lucky Wheel: eight is almost there
      const foes = req.options.filter(f => f !== p), n = p.hand.length, up = game.lives ? -1 : 1, gain = f => (8 - f.hand.length) * up, t = foes.length && foes.reduce((a, b) => (gain(b) > gain(a) ? b : a));
      return t && !(req.options.includes(p) && !this.easy && (n - 8) * up > gain(t) + 1) ? t : req.options.includes(p) ? p : null;
    }
    if (['give', 'robin'].includes(req.reason)) return req.options.reduce((a, b) => (b.hand.length < a.hand.length ? b : a));
    const o = req.options, size = f => f.hand.length;
    const pick = f => o.reduce((a, b) => (f(b) > f(a) ? b : a));
    if (this.easy) return o[Math.floor(game.random() * o.length)];
    if (req.reason === 'discard' && game.rules.betrayer) return pick(f => -size(f));
    if (req.reason === 'eliminate' && game.duel && !game.duel.final) { const foe = o.find(f => f.i === game.duel.a || f.i === game.duel.b); if (foe) return foe; }      // that wins the duel at once
    if (req.reason === 'redraw' && game.duel && !game.duel.final) {      // the other one in the duel, unless that is well in hand and somebody outside is about to win
      const foe = o.find(f => f.i === game.duel.a || f.i === game.duel.b), out = o.filter(f => f !== foe && f.status === 'active').sort((a, b) => size(a) - size(b))[0];
      if (foe) return out && size(out) <= 2 && size(foe) >= p.hand.length + 4 && !game.lives ? out : foe;
    }
    if (req.reason === 'accountability') {      // out of the duel, unless winning it is worth more; whoever holds more of the two that are left is the one to go, so make that the most dangerous one
      const foe = game.opponents(p.i)[0], subs = o.filter(f => f !== foe), falls = f => Math.max(size(f), size(foe));
      if (game.has(p, 'conqueror') && p.hand.length < size(foe)) return foe;
      return subs.reduce((a, b) => (falls(b) < falls(a) ? b : a));
    }
    if (game.standing && ['swap', 'duel', 'eliminate', 'redraw', 'discard'].includes(req.reason)) { const on = f => (f.status === 'active' ? 100 : 0); return pick(f => on(f) + (['duel', 'discard'].includes(req.reason) ? -size(f) : size(f))); }
    if (game.lives && ['swap', 'duel', 'eliminate', 'redraw'].includes(req.reason)) return pick(f => (f.status === 'active' ? 100 : 0) + (game.duel && ['swap', 'redraw'].includes(req.reason) || game.duel?.final && req.reason === 'eliminate' ? -size(f) : size(f)));      // in a duel small hands lead
    switch (req.reason) {
      case 'swap': return o[this.swapPlan(game, p, p.hand.length, o, req.left).first];
      case 'duel': return this.k.attack > 1.5 ? pick(f => (size(f) > p.hand.length ? 100 - size(f) : size(f))) : pick(size);
      case 'eliminate': return pick(f => -size(f));
      case 'redraw': {      // who leads the final duel does not call it off by bringing somebody back (Death Grip)
        const on = o.filter(f => f.status === 'active'), lead = game.duel?.final && on.length && game.alive().every(f => f === p || size(f) > p.hand.length);
        return (lead ? on : o).reduce((a, b) => (size(b) < size(a) ? b : a));
      }
      default: return pick(f => (size(f) > 3 ? 100 : 0) - size(f));   // zeros do nothing at 3 or fewer
    }
  }

  async color(game, p, { locks }) {
    await game.sleep(0.5, 'think');
    if (this.easy) return SUITS[Math.floor(game.random() * 4)];
    const foes = game.opponents(p.i), next = foes.length === 1 ? foes[0].i : game.nextFrom(p.i);
    const weak = this.k.smart && game.stuck[next];
    const value = s => count(p.hand, c => c.s === s && !isWild(c)) * 2
      + (weak && weak.color === s && game.moves - weak.at < 12 ? (locks ? 3 : 1.5) * this.k.attack : 0)
      + game.random() * 0.5;
    return SUITS.map(s => [value(s), s]).sort((a, b) => b[0] - a[0])[0][1];
  }

  async discard(game, p, k) {
    await game.sleep(0.5, 'think');
    if (this.easy) return game.shuffle([...p.hand]).slice(0, k);
    return this.worst(game, p, p.hand).slice(0, k);
  }
  /* Domination: what goes to the other player. Cards that do little, and never two of a kind if it can be helped. */
  async give(game, p, n) {
    await game.sleep(1.1, 'think');
    if (this.easy) return game.shuffle([...p.hand]).slice(0, n);
    const worth = c => ({ 1: 0, 10: 0, 11: 1, 3: 1.5, 2: 5, 0: 5, 5: 6, 6: 6, 7: 6, 8: 6, 9: 8, 4: 7 }[c.n] ?? 4) + 3 * (count(p.hand, d => d.n === c.n) - 1), list = [...p.hand].sort((a, b) => worth(a) - worth(b)), out = [];
    for (const once of [true, false]) for (const c of list) if (out.length < n && !out.includes(c) && !(once && out.some(d => d.n === c.n))) out.push(c);
    return out;
  }
  /* The cards that are hardest to win with come first. */
  worst(game, p, from) {
    const pairs = c => count(p.hand, d => d.n === c.n) - 1;
    const color = game.pile().color;
    // Throw away what is hardest to win with: 4s late, then lonely off-colour cards.
    const junk = c => (c.n === 4 && p.hand.length <= 4 ? 20 : 0) + ({ 3: game.rules.strike ? 0 : 4, 1: 3, 10: 3, 11: 2, 2: game.halving?.() ? -8 : 2 }[c.n] || 0)
      - pairs(c) * 3 - (c.s === color ? 2 : 0) - (isWild(c) && p.hand.length > 4 ? 4 : 0) - ([7, 8, 6, 5].includes(c.n) ? 3 : 0);
    return [...from].sort((a, b) => junk(b) - junk(a));
  }

  /* ---------- Mayhem: augments ---------- */
  /* Which of the offered augments to keep. */
  async choose(game, p, offer) {
    await game.sleep(1 + game.random() * 2.5, 'think');
    if (this.easy) return offer[Math.floor(game.random() * offer.length)].id;
    const value = o => { const a = game.fresh(o.id); return (a.key === 'wheel' && game.rules.maxHand < Infinity ? -20 : WORTH[a.key] ?? 5) + (this.level === 'aggressive' && FIERCE.includes(a.key) ? 3 : 0) + (this.level === 'defensive' && CAREFUL.includes(a.key) ? 3 : 0) + game.random() * 2; };
    return offer.map(o => [value(o), o.id]).sort((a, b) => b[0] - a[0])[0][1];
  }
  async mode(game, p, list) { await game.sleep(1, 'think'); return list[Math.floor(game.random() * list.length)]; }

  /* An augment worth using right now, or null. */
  augment(game, p) {
    if (p.mute === game.moves || this.easy && game.random() < .5) return null;
    const h = p.hand.length, foes = game.opponents(p.i), low = Math.min(...foes.map(f => f.hand.length)), due = game.due, late = !!game.duel || low <= 3;
    const plays = game.playable(p), stuck = !due && !plays.length, dry = stuck && game.drewThisTurn, pay = game.strike ? game.discard.length : game.penalty(p), caught = due && !plays.length;
    const suits = SUITS.map(s => count(p.hand, c => c.s === s && !isWild(c))), spent = p.augs.filter(a => a.max && a.left < a.max && a.key !== 'calculated').length, shot = !due && p.augs.some(a => a.key === 'roulette' && !a.left);
    const other = () => { game.active = 1 - game.active; const n = p.hand.filter(c => game.fits(c)).length; game.active = 1 - game.active; return n; };
    const risk = () => { let at = p.i, hits = 0; const d = game.duel && !game.duel.final && game.duel; for (let k = 1; k < 12; k++) { at = d ? (at === d.a ? d.b : d.a) : game.nextFrom(at); if (at === p.i) hits++; } return (hits + 1) / 12; }, gamble = () => risk() < .5 || risk() === .5 && foes.every(f => f.hand.length < h);      // nobody knows the number yet, and a 0 hits yourself
    const plan = () => this.swapPlan(game, p, h, game.swappable(p.i), 3);
    // Battle Royale: only what brings cards, saves you, or ends somebody else.
    const royal = { dilemma: () => h < 9, rewind: () => caught && !!game.duel && pay >= 3, safe: () => h <= 2, trade: () => h > 2, knight: () => false, leverage: () => h <= 5, capitalist: () => h <= 9, saboteur: () => Math.max(...foes.map(f => f.hand.length)) >= 11, exit: () => !due && stuck && other() > 0, malware: () => stuck && !dry, circular: () => dry, roulette: () => !due && gamble(), calculated: () => spent > 1 || shot, loan: () => dry && this.borrows(game, p), allstar: () => (p.reserve ? p.reserve.length > h + 1 : h <= 4) };
    const want = game.lives ? royal : {
      rewind: () => caught && pay >= 3, loan: () => dry && this.borrows(game, p), power: () => caught && pay >= 4, risk: () => game.strike && caught && pay >= 4,
      phantom: () => !p.phantom && (h > 1 || !due), safe: () => h <= 3 && foes.length > 0,
      tax: () => h >= 6 || h <= 3 || late, voidr: () => h <= 4 || late, dilemma: () => low <= 2, trade: () => low <= 2 || h <= 2 && stuck,
      saboteur: () => low <= 3, leverage: () => h >= 12, bus: () => { if (due) return false; const x = plan(); return x && !x.out && !x.gift && (x.kills > 0 || x.mine <= h - 3); },
      mulligan: () => !due && this.spare(game, p).length > 1, knight: () => !due && (stuck && Math.max(...suits) > 1 || low <= 2 && Math.max(...suits) > 0 && !game.lock),
      malware: () => stuck && !dry, circular: () => dry, deadman: () => dry && h > 2, exit: () => !due && (h <= 5 || stuck) && other() > (stuck ? 0 : 1),
      roulette: () => !due && gamble(), timeloop: () => !due && !stuck && (h <= 4 || late), guru: () => !due && (this.longRun(game, p, true).length > 2 || h === 1 && [2, 3, 9].includes(p.hand[0].n) && !game.lives && game.lastPlay(p) && game.fits(p.hand[0])),
      clone: () => { if (due || stuck) return false; const b = this.best(game, p); return b && b.cards.length === 1 && [7, 5, 0].includes(b.cards[0].n) && h > 2; },
      calculated: () => spent > 1 || shot || spent && late,
      allstar: () => (p.reserve ? p.reserve.length < h - 1 && !due : h >= 11 || h >= 9 && late),
    };
    if (this.spinning(game, p) && p.wheel >= 4 && h > 7) Object.assign(want, { bus: () => { const x = plan(); return x && !x.out && x.mine <= 8; }, leverage: () => h > 8, saboteur: () => h > 8, dilemma: () => false, loan: () => !due });      // Lucky Wheel: whatever makes this hand small
    for (const a of p.augs) if (want[a.key] && game.canUse(p, a.id) && want[a.key]()) return a.id;
    return null;
  }
  /* Consumer Loan, best after the play of the turn: no cards at the moment a duel is counted, or a gamble that nobody interferes. */
  borrows(game, p) {
    const d = game.duel, h = p.hand.length, foes = game.opponents(p.i);
    if (d && (d.final ? d.rounds <= 1 && !d.fresh : d.turnsLeft === 1)) return true;
    if (game.lives || !foes.length) return false;
    return this.easy ? game.random() < .15 : h > 1 && (foes.length <= 2 || h >= 7 || foes.some(f => f.hand.length <= 3)) && game.random() < .6;
  }
  queued(game, p) {
    const a = game.ready(p, 'loan');
    return a && !game.again && !game.encore && game.canUse(p, a.id) && this.borrows(game, p) ? a.id : null;
  }
  /* High Stakes: everybody is equally likely to be out. Worth it for whoever is behind, and not for whoever is about to win. */
  gamble(p, foes, m, small) { return (m - small) * 5 + (foes.length - 2) * 3 - (m <= 2 ? 14 : 2) + (this.k.attack - 1) * 6; }
  /* Somebody whose hand lies aside, and who wins on their next turn unless they get cards. */
  runner(game, f) { return !!game.loans?.some(l => l.by === f.i && l.at === f.i) && !f.hand.length && !game.lives; }
  load(game, f) { return f.hand.length + (game.loansAt?.(f.i).length || 0); }
  /* "Whenever": an EMP when somebody with augments is about to win, or when a Consumer Loan or a Lucky Wheel is about to win it for them. */
  whenever(game, p) {
    const a = game.ready(p, 'emp');
    if (!a || this.easy && game.random() < .8 || game.random() > .2) return null;
    const threat = game.opponents(p.i).some(f => f.hand.length < Math.min(3, p.hand.length) && f.augs.some(x => !x.max || x.left));
    const own = game.loans.some(l => l.by === p.i) || p.wheel > 0 || p.safe, running = !own && (game.loans.some(l => l.by !== p.i && l.at === l.by) || game.opponents(p.i).some(f => f.wheel >= 4 && f.hand.length < 9));
    return (threat && !own || running) && game.canUse(p, a.id, true) ? a.id : null;
  }
  /* The longest run of numbers that may be played with Online Guru. */
  longRun(game, p, before) {
    const by = []; for (const c of p.hand) (by[c.n] ||= []).push(c);
    let best = [];
    for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12 && by[a] && by[b]; b++) { let run = by.slice(a, b + 1).flat(); if (run.length >= p.hand.length && (game.lives || !game.lastPlay(p))) run = run.slice(0, -1); if (run.every(c => c.n === run[0].n)) continue; if (run.length > best.length && (before ? game.run_(run) : game.arrange(p, run))) best = run; }
    return best;
  }
  spare(game, p) { return this.worst(game, p, p.hand).filter(c => !isWild(c) && c.s !== game.pile().color && count(p.hand, d => d.n === c.n) === 1); }
  async cards(game, p, { why, min, from }) {
    await game.sleep(0.6, 'think');
    if (why === 'mulligan') return this.spare(game, p);
    const list = this.worst(game, p, from);
    if (why !== 'keep') return list.slice(0, min);
    list.sort((a, b) => (b.n === 4) - (a.n === 4));      // a 4 can not be the last card
    return list.slice(-min);
  }
  async ask(game, p, { what, n }) {
    await game.sleep(0.5, 'think');
    if (what === 'bank') return n < p.hand.length ? 'swap' : 'keep';
    return 'discard';
  }
  async react(game, p, { by, what }) {
    await game.sleep(0.4, 'think');
    const h = p.hand.length, his = game.players[by].hand.length;
    if (game.lives) return what === 'eliminate' || what === 'stakes' || what === 'duel' && h >= his || what === 'accountability' && h >= game.opponents(by)[0].hand.length || what === 'swap' && his < h - 1 || what === 'redraw' && h > 9;
    return what === 'eliminate' || what === 'stakes' || what === 'duel' && h >= his || what === 'accountability' && h >= game.opponents(by)[0].hand.length || what === 'swap' && his > h + 1 || what === 'redraw' && h < 7 || what === 'skip' && h <= 2;
  }
  async order(game, p, cards) {
    await game.sleep(0.8, 'think');
    const mine = game.turn === p.i && !game.drewThisTurn && !game.due, fit = c => (game.fits(c) ? 1 : 0);
    return [...cards].sort((a, b) => (mine ? fit(b) - fit(a) : 0));
  }
}

/* How much an augment is worth to a computer player; the others count 5. */
const WORTH = { tax: 9, momentum: 8, fomo: 9, phantom: 9, minimal: 9, voidr: 8, noDraw: 7, timeloop: 7, safe: 7, saboteur: 7, exit: 7, exodia: 7, zeroSelf: 7, aid: 7, stakes: 6, accountability: 5, letter: 7, highway: 4, cloak: 6, allstar: 6, escape: 6, first: 6, rewind: 6, roulette: 6, gambit1: 6, gambit2: 8, gambit3: 9, quick: 6,
  capitalist: 0, wheel: -6, interest: 2, extmag: 3, lottery: 5, risk: 3, malware: 3, snake: 3, shell: 4, calculated: 4, circular: 4, emp: 5, visionary: 4, guide: 5 };
const FIERCE = ['saboteur', 'double', 'challenger', 'conqueror', 'stakes', 'accountability', 'roulette', 'dilemma', 'simon', 'interest'], CAREFUL = ['escape', 'rewind', 'safe', 'aid', 'immovable', 'nohablo', 'power', 'loan', 'cloak'];

const ROLLOUT = new Bot('medium');      // plays for everybody at once, so it remembers nothing
ROLLOUT.memory = null; ROLLOUT.gave = null;

const api = { Bot, LEVELS, ROSTER, skill, company };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.TrinityBots = api;
})(typeof self !== 'undefined' ? self : this);
