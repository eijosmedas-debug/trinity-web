/* Trinity rules engine.
   Knows nothing about the screen: it asks an "agent" per player for decisions and
   reports every change through emit(), which the UI awaits to play animations.
   The same file runs in the browser and in Node (see tools/test-rules.js). */
(function (root) {
'use strict';

const SUITS = ['prism', 'lightning', 'luck', 'smoke'];
const SUIT_NAME = { prism: 'Prism', lightning: 'Lightning', luck: 'Luck', smoke: 'Smoke' };
const HAND = 8, FEW = 10;      // cards dealt to each player; when the play piles give no more than this, the discard pile goes back too

/* Interpretations of rules that can be read two ways. Change them here. */
const DEFAULT_RULES = {
  duelRounds: 3,             // of a duel between two, and of the final duel
  duelTieHand: 3,            // a tie starts another duelRounds, those who tied drawing up to this many
  freshCountsForQuad: false, // may the starter card complete "all four suits" of 0 or 6?
  maxHand: Infinity,         // more cards than this eliminates you
  royale: false,             // whoever plays their last card is out, whoever eliminates you gets your cards, and suits do not matter for combinations
  halves: false,             // a 2: you keep half of your own hand, rounded up, and choose what you give away
  finite: false,             // the draw pile is never made up again: when it is empty the final duel starts
  gladiator: false,          // Colosseum: once the final duel is on, or nothing is left to draw, cards are your life (see standing)
  burn: false,               // two cards from the draw pile are discarded at the start of every turn
  betrayer: false,           // a 0 replaces no cards, and whoever loses their last one to it is eliminated
  reload: false,             // a 2: discard your hand and take somebody else's, and they draw eight
  arms: false,               // a 7 makes the next player discard two; whoever can not keep a card is eliminated
  double: false,             // half of the hand you give away in a swap is discarded, rounded down
  mods: [],                  // the modifiers that are on (MODIFIERS)
  arena: false,              // one duel after another: the opener picks the first opponent, every winner the next, and there is no final duel
  strike: false,             // a 3 sends the discard pile to the next player, who may answer with a 3
};

/* The games you can choose between: the base game, and what the others change. Each of them can be played
   as Classic or as Mayhem, with augments (mayhem.js). */
const MODES = {
  classic: { name: 'Base game', text: 'The standard rules.', rules: {} },
  airstrike: { name: 'Airstrike', text: 'Hold at most 15 cards: the 16th eliminates you, also when you get them in a swap. A 3 now makes the next player pick up the discard pile, unless they answer with a 3. 3s can be chained.', rules: { strike: true, maxHand: 15 } },
  royale: { name: 'Battle Royale', text: 'Never run out: play your last card and you are out. When a player is out or wins, the others fight the final duel: the fewest cards win it, or the last one standing. Unique suit combinations are no longer required: four 6s win, four 0s eliminate, and any two 11s start a duel. Eliminate a player and you take their cards.', rules: { royale: true } },
  domination: { name: 'Domination', text: 'When you swap hands with a 2, you keep half of your own hand, rounded up. You choose which cards to give away, and you take the whole hand of the other player.', rules: { halves: true } },
  arena: { name: 'Arena', text: 'One duel after another. Whoever plays the first cards then duels anyone they like. After three rounds the one with most cards is eliminated, and the winner duels someone new, until one player is left. Empty your hand and you win on the spot: your opponent is out, and the next player picks a duel. There is no final duel.', rules: { arena: true } },
  colosseum: { name: 'Colosseum', text: 'At the start of every turn the next two cards of the draw pile are discarded, and the pile is not made up again. Until the final duel it plays like the base game. When the pile is empty everyone goes into the final duel, and there cards are your life: whoever has none left is eliminated, whoever took the last one. The last player with cards in hand wins. If more than one is left after three turns each, most cards wins.', rules: { burn: true, finite: true, gladiator: true } },
  betrayer: { name: 'Betrayer', text: 'A 0 no longer gives new cards to players with three cards or fewer. Take the last card of an opponent and they are eliminated.', rules: { betrayer: true } },
  reload: { name: 'Reload', text: 'A 2: discard your hand and take the hand of an opponent, who draws eight new cards. The draw pile is not made up again: when it is empty, everyone goes into the final duel.', rules: { reload: true, finite: true } },
  armsrace: { name: 'Arms Race', text: 'A 7 makes the next player discard two cards instead of drawing them, or answer with a 7 and pass on two more. Whoever has no card left after it is eliminated.', rules: { arms: true } },
  doubledown: { name: 'Double Down', text: 'When you swap hands, you discard half of the hand you give away, rounded down, and choose which cards.', rules: { double: true } },
};

/* Switched on beside any game mode, as many as you like, with augments or without. */
const MODIFIERS = {
  leecher: { name: 'Leecher', text: 'At the start of your turn you discard two random cards and draw one.' },
  minimal: { name: 'Minimal Hand', text: 'All players start with 4 cards.' },
  loot: { name: 'Loot', text: 'The game starts with 8 cards in the discard pile.' },
  hoarder: { name: 'Hoarder', text: 'Players can draw two cards per round.' },
  digger: { name: 'Gold Digger', text: 'A curse wanders backwards around the table. Whose turn starts with it draws three. It rests in duels, and with two players left.' },
};

const isWild = c => c.n === 4 || c.n === 9;

function makeDeck() {
  const deck = [];
  for (let copy = 0; copy < 2; copy++)
    for (const s of SUITS)
      for (let n = 0; n < 12; n++) deck.push({ id: `${s}-${n}-${copy}`, s, n });
  return deck;
}

class Game {
  /* players: [{name, agent, human}]  options: {rules, emit, sleep, random} */
  constructor(players, options = {}) {
    this.rules = { ...DEFAULT_RULES, ...options.rules };
    this.emit = options.emit || (async () => {});
    this.sleep = options.sleep || (async () => {});
    this.random = options.random || Math.random;
    this.rolledMode = options.rolledMode || null;      // ARAM: the mode was drawn for this game, and is shown before anything else
    this.rollMods = !!options.rollMods;                 // a wheel decides how many modifiers this game has, and which ones is chance
    this.players = players.map((p, i) => ({
      i, name: p.name, agent: p.agent, human: !!p.human, hand: [], status: 'active',
    }));
    this.draw = this.shuffle(options.deck || makeDeck());
    this.discard = [];
    this.piles = [0, 1].map(() => ({ cards: [], color: null, fresh: true }));
    this.active = null;       // null until the opening race is won
    this.dir = 1;             // 1 = clockwise
    this.turn = -1;
    this.pending = 0;         // cards waiting in a 7 chain
    this.strike = null;       // {by}: the discard pile is on its way, sent by the last 3
    this.lock = null;         // {by, color}
    // Between two: {a: challenger, b: challenged, turnsLeft, last, next: who plays after somebody handed over their place}.
    // Final duel, everyone still in: {final, rounds, played: who had a turn this round, fresh, flipped}
    this.duel = null;
    this.paused = null;       // the final duel, while two of its players fight a duel of their own
    this.kept = false;        // the turn came straight back by skipping everyone
    this.resume = null;       // winner of a duel that just ended: play goes on from there
    this.out = [];            // empty hands waiting for a 7 chain to settle
    this.finished = [];       // order of finishing
    this.eliminated = [];     // order of elimination
    this.past = new Set();    // who was out already when a final duel was called off (Death Grip)
    this.sorting = false;     // the final duel is tied, and those who did not tie are leaving
    this.stuck = {};          // public knowledge: colours a player recently could not follow
    this.over = false;
    this.moves = 0;
    this.digger = -1;         // who the Gold Digger is with
    this.topUp = false;       // there has been a tie: from here the draw pile is made up again after all, or nobody could draw up
    this.sent = null;         // who played the last 7
    this.cuts = 0;            // how often a final duel ended in a tie
  }

  /* ---------- what a mode with augments can change (see mayhem.js) ---------- */
  has() { return false; }                             // does this player own a working augment?
  mayUse() { return false; }                          // is there an augment they could use now?
  async useAug() { return false; }
  async setup() {}                                    // before the cards are dealt
  handSize() { return this.mod('minimal') ? 4 : HAND; }
  size(p) { return p.hand.length; }                   // what counts at the end
  empty(p) { return !p.hand.length; }                 // nothing left: they win, or are out
  async chainOver() {}                                // their turn has begun, and a chain that was coming at them is settled
  swapped() {}                                        // two players have changed hands
  limitOf() { return this.rules.maxHand; }
  drawLimit() { return this.mod('hoarder') ? 2 : 1; }
  penalty() { return this.pending; }                  // what this player draws from the 7s
  quad() { return 4; }                                // suits needed for the bonus of 0 and 6
  targets(i) { return this.opponents(i); }            // who can be picked for an effect
  racers() { return this.players; }
  pairOf(p, all) { return all.some((c, i) => all.some((d, j) => j > i && (this.rules.royale || c.s === d.s))); }
  halving() { return this.rules.halves; }
  key(c) { return this.rules.royale ? c.id : c.s; }   // what makes a 0 or a 6 count for the bonus: its suit, or just being another card
  quiet() { return false; }                           // these cards do nothing but lie there
  twin() { return false; }                            // this card counts twice
  async refreshTurn() {}
  async turnBegins(p) { await this.dig(p); }
  isSafe() { return false; }
  forced(p, n) { return n; }                          // cards they are made to draw
  async spark() {}
  lastPlay() { return true; }                         // playing the whole hand now means going out
  async pulse() {}                                    // augments that work at any time
  async opened(p) { this.digger = p.i; await this.dig(p); }
  async wrapUp() {}                                   // after each play
  async turnEnds() { this.wander(); return false; }                  // true: the turn stays where it is
  async maySkip(p, who) { return who.length; }
  async wasSkipped() {}
  async chained() {}                                  // a 7 or 3 was answered with another
  async blocks() { return false; }
  async duelBegun() {}
  async staked() { return false; }                    // something else happens instead of a duel
  standIns() { return []; }                           // who could take this player's place in the duel between two that is on

  /* ---------- modifiers, and modes with an end to the draw pile ---------- */
  mod(id) { return this.rules.mods.includes(id); }
  /* Nothing left to draw, and nothing will be. */
  dry() { return this.rules.finite && !this.topUp && !this.draw.length; }
  /* Colosseum, from the final duel on: an empty hand is the end and not the win, nothing is replaced, and most cards are best. Whoever
     takes somebody's last card, with a 0, two 9s or a last 2, has eliminated them. sands: the final duel has begun. */
  get standing() { return !!this.rules.gladiator && (!!this.sands || this.dry()); }
  /* Cards are lives: Battle Royale from the start, Colosseum in the end. */
  get lives() { return !!this.rules.royale || this.standing; }
  /* What a 3 picks up. In the Colosseum final only what was discarded since it began: the whole pile would settle it with one card. */
  get loose() { return this.standing ? Math.max(0, this.discard.length - (this.buried ?? Infinity)) : this.discard.length; }
  worth(p) { return this.standing ? -this.size(p) : this.size(p); }
  async fell(t, p) { if (!this.over && this.standing && t !== p && t.status === 'active' && this.empty(t)) await this.eliminate(t, { dry: true, felled: p.i }); }
  prev(i) { this.dir *= -1; const k = this.nextFrom(i); this.dir *= -1; return k; }
  digging() { return this.mod('digger') && this.alive().length > 2 && !(this.duel && !this.duel.final); }
  wander() { if (this.digging() && this.digger >= 0) this.digger = this.prev(this.digger); }
  async dig(p) {
    if (this.digger !== p.i || !this.digging() || p.status !== 'active' || this.isSafe(p)) return;
    await this.emit('digger', { p: p.i });
    const n = this.forced(p, 3);
    if (n < 3) await this.spark(p, 'escape');
    if (n) await this.drawCards(p, n, 'digger');
  }
  /* What the game itself does at the start of a turn, before anybody's augments. */
  async roundBegins(p) {
    if (this.rules.burn && this.draw.length) {
      const cards = this.take(Math.min(2, this.draw.length));
      if (this.standing) { this.discard.unshift(...cards); this.buried = (this.buried || 0) + cards.length; } else this.discard.push(...cards);      // these are not for a 3 either
      await this.emit('burn', { p: p.i, cards });
    }
    if (this.mod('leecher') && p.hand.length && !this.dry()) {
      await this.toDiscard(p, this.shuffle([...p.hand]).slice(0, 2), 'leech');
      await this.drawCards(p, 1, 'leech');
    }
  }

  /* ---------- helpers ---------- */
  shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  /* A chain of 7s or 3s that somebody still has to answer. */
  get due() { return this.pending > 0 || !!this.strike; }
  alive() { return this.players.filter(p => p.status === 'active'); }
  pile() { return this.piles[this.active]; }
  top(pile = this.pile()) { return pile.cards[pile.cards.length - 1]; }
  opponents(i) {
    if (this.duel && !this.duel.final) return [this.players[i === this.duel.a ? this.duel.b : this.duel.a]];
    return this.alive().filter(p => p.i !== i);
  }
  /* A 2 reaches everyone who holds cards, also those who sit out a duel between two. Nobody can swap with an
     empty hand, except to take back their own: `given` are those they swapped with in the same play. So two 2s as
     your last cards win, if you swap with somebody and straight back. */
  swappable(i, given = []) { return this.alive().filter(p => p.i !== i && (!this.empty(p) || given.includes(p))); }
  /* The four 0s reach everyone who holds cards as well, not only the other one in a duel between two. */
  victims(p) { const near = this.targets(p.i); return this.alive().filter(x => x !== p && (!this.empty(x) || near.includes(x))); }
  /* The next player from here. In the final duel whoever has no turns left is passed over, as long as somebody else has one. */
  nextFrom(i, steps = 1) {
    const n = this.players.length, d = this.duel, left = d?.final && this.ledger(d), up = left && this.alive().some(p => p.i !== i && left.get(p.i) > 0);
    let at = i;
    while (steps > 0) {
      let guard = 0;
      do { at = (at + this.dir + n) % n; } while ((this.players[at].status !== 'active' || up && !(left.get(at) > 0)) && ++guard <= n);
      steps--;
    }
    return at;
  }
  /* The final duel keeps its own count for every player: three turns each, and nobody gets more, whichever way the turn goes round.
     rounds: the most that anybody has left; played: those who have fewer than that. */
  ledger(d) {
    if (!d.left || d.sync !== d.rounds) { d.left = new Map(this.alive().map(p => [p.i, d.rounds - (d.played.has(p.i) ? 1 : 0)])); d.sync = d.rounds; }
    for (const p of this.alive()) if (!d.left.has(p.i)) d.left.set(p.i, d.rounds);      // somebody who was brought back
    return d.left;
  }
  turnUsed(d, i) { const left = this.ledger(d); left.set(i, Math.max(0, (left.get(i) ?? 0) - 1)); d.played.add(i); }
  /* How many turns a player has left in the duel that is on, the one they are in the middle of included. null: they are not in one. */
  turnsLeft(i) {
    const d = this.duel;
    if (!d || this.over || this.players[i].status !== 'active') return null;
    if (d.final) return this.ledger(d).get(i) ?? null;
    if (i !== d.a && i !== d.b) return this.paused ? this.ledger(this.paused).get(i) ?? null : null;
    const n = d.turnsLeft - (this.turnEnded ? 1 : 0), next = this.turnEnded ? d.next ?? (this.turn === d.a ? d.b : d.a) : this.turn;
    return Math.max(0, i === next ? Math.ceil(n / 2) : Math.floor(n / 2));
  }
  roundsLeft() {
    if (!this.duel) return null;
    return this.duel.final ? this.duel.rounds : Math.ceil((this.duel.turnsLeft - (this.turnEnded ? 1 : 0)) / 2);   // the turn that starts it is not a duel turn
  }

  /* An empty draw pile takes in every play-pile card below the top ones. Only when that gives FEW cards or less does the discard
     pile go back as well. Tells what went in, or nothing when there was nothing. */
  refill() {
    if (this.rules.finite && !this.topUp) return null;
    const cards = this.piles.flatMap(p => p.cards.splice(0, Math.max(0, p.cards.length - 1))), under = cards.length, air = this.strike || this.held?.strike;      // in Airstrike the discard pile can be in the air
    const back = under <= FEW && !air ? this.discard.splice(0) : [];
    this.draw.push(...cards, ...back);
    if (!this.draw.length) return null;
    this.shuffle(this.draw);
    return { empty: true, under, discard: back.length };
  }
  take(count) {
    const got = [];
    while (got.length < count) {
      if (!this.draw.length) { const how = this.refill(); if (!how) break; this.reshuffled = how; }
      got.push(this.draw.pop());
    }
    return got;
  }
  /* Between plays: a new draw pile is made at once, not only when somebody draws. */
  async recycle() {
    if (this.draw.length || this.strike || this.held?.strike) return;
    const how = this.refill();
    if (how) await this.emit('reshuffle', how);
  }
  async tellShuffled() { const how = this.reshuffled; if (!how) return; this.reshuffled = false; await this.emit('reshuffle', how); }
  async drawCards(p, count, why) {
    const cards = this.take(count);
    p.hand.push(...cards);
    await this.tellShuffled();
    await this.emit('draw', { p: p.i, cards, why });
    await this.checkLimit(p);
    return cards;
  }
  /* One card too many. by: whoever sent them, with a 3. felled: whose doing it is in any other way. */
  async checkLimit(p, by, felled = by) {
    if (p.status === 'active' && this.alive().length > 1 && p.hand.length > this.limitOf(p)) await this.eliminate(p, { burst: true, by, felled });
  }
  async toDiscard(p, cards, why) {
    for (const c of cards) p.hand.splice(p.hand.indexOf(c), 1);
    this.discard.push(...cards);
    await this.emit('discard', { p: p.i, cards, why });
  }

  /* ---------- what may be played ---------- */
  /* Can this card start a play on the active pile? */
  fits(card) {
    const pile = this.pile(), top = this.top(pile);
    if (this.due) {
      if (card.n !== (this.strike ? 3 : 7)) return false;
      return !this.lock || card.s === this.lock.color;
    }
    if (isWild(card)) return true;
    if (this.lock) return (pile.color === null || pile.color === this.lock.color) && card.s === this.lock.color;
    return pile.color === null || card.s === pile.color || card.n === top.n;
  }
  /* Returns the cards in a legal playing order, or null with this.why set. */
  arrange(p, cards) {
    const no = why => { this.why = why; return null; };
    if (!cards.length) return no('Pick a card first.');
    if (cards.some(c => !p.hand.includes(c))) return no('That card is not in your hand.');
    if (cards.some(c => c.n !== cards[0].n)) return no('Cards played together must have the same number.');
    if (cards[0].n === 4 && cards.length === p.hand.length && this.lastPlay(p)) return no('A 4 can not be your final card.');
    if (this.lock && !isWild(cards[0]) && cards.some(c => c.s !== this.lock.color))
      return no(`The colour is locked on ${SUIT_NAME[this.lock.color]}: only that colour, 4s and 9s.`);
    const first = cards.findIndex(c => this.fits(c));
    if (first < 0) return no(this.strike ? 'Answer with a 3, or take the discard pile.' : this.pending ? 'Answer with a 7, or draw the penalty.' : 'That does not match the colour or the number.');
    return [cards[first], ...cards.filter((_, i) => i !== first)];
  }
  canPlay(p, cards) { return !!this.arrange(p, cards); }
  playable(p) { return p.hand.filter(c => this.canPlay(p, [c])); }
  /* Opening race: number match only, on either pile. */
  canOpen(p, cards, pileIndex) {
    const t = this.top(this.piles[pileIndex]);
    return cards.length > 0 && cards.every(c => p.hand.includes(c) && c.n === t.n);
  }
  canOpenAny(p) { return p.hand.some(c => this.piles.some(x => this.top(x).n === c.n)); }

  /* A silent copy as player p could imagine it: every card p can not see is dealt out
     again at random, so looking ahead with it never reveals anything. */
  fork(p, agent) {
    const g = Object.create(Object.getPrototypeOf(this));
    Object.assign(g, this, { emit: async () => {}, sleep: async () => {} });
    g.players = this.players.map(x => ({ ...x, agent, hand: [...x.hand] }));
    const same = x => g.players[x.i];
    g.out = this.out.map(same); g.finished = this.finished.map(same); g.eliminated = this.eliminated.map(same);
    g.piles = this.piles.map(x => ({ ...x, cards: [...x.cards] }));
    g.lock = this.lock && { ...this.lock };
    g.duel = this.duel && { ...this.duel };
    const own = d => { d.played = new Set(d.played); if (d.left) d.left = new Map(d.left); return d; };
    if (g.duel && g.duel.final) own(g.duel);
    g.paused = this.paused && own({ ...this.paused });
    g.stuck = { ...this.stuck };
    g.turnSuits = {};
    for (const n in this.turnSuits) g.turnSuits[n] = new Set(this.turnSuits[n]);
    const others = g.players.filter(x => x.i !== p.i);
    const unseen = g.shuffle([...this.draw, ...this.discard, ...others.flatMap(x => x.hand)]);
    for (const x of others) x.hand = unseen.splice(0, x.hand.length);
    g.discard = unseen.splice(0, this.discard.length);
    g.draw = unseen;
    this.forkMore?.(g, p);
    return g;
  }

  /* ---------- game flow ---------- */
  async run() {
    await this.emit('start', {});
    if (this.rolledMode) await this.emit('modeRoll', { id: this.rolledMode });
    if (this.rollMods) await this.spinMods();
    await this.setup();
    for (let r = 0, most = Math.max(...this.players.map(p => this.handSize(p))); r < most; r++)
      for (const p of this.players) if (r < this.handSize(p)) p.hand.push(...this.take(1));
    await this.emit('deal', {});
    if (this.mod('loot')) { this.discard.push(...this.take(8)); await this.emit('lootPile', {}); }
    await this.flipStarters();
    await this.opening();
    while (!this.over) await this.takeTurn();
    this.rank();
    await this.emit('over', { ranking: this.ranking });
    return this.ranking;
  }
  /* Before the augments are handed out: 0 to 5 modifiers, all different. Gold Digger needs three players, so between two there are four to draw from. */
  async spinMods() {
    const pool = Object.keys(MODIFIERS).filter(id => id !== 'digger' || this.players.length > 2), most = pool.length, n = Math.min(most, Math.floor(this.random() * (most + 1)));
    this.rules.mods = this.shuffle([...pool]).slice(0, n);
    await this.emit('modWheel', { n, most, mods: [...this.rules.mods] });
  }
  async flipStarters() {
    for (const pile of this.piles) {
      const c = this.take(1)[0];
      pile.cards = [c];
      pile.color = isWild(c) ? null : c.s;
      pile.fresh = true;
    }
    await this.emit('starters', {});
  }
  async opening() {
    const racers = this.racers();
    if (racers.length > 1) await this.emit('countdown', {}); else await this.emit('firstStrike', { p: racers[0].i });
    while (!racers.some(p => this.canOpenAny(p))) {
      await this.emit('noOpening', {});
      for (const pile of this.piles) this.draw.unshift(...pile.cards.splice(0));
      await this.flipStarters();
    }
    const win = await new Promise(resolve => {
      let done = false;
      const claim = (p, move) => {
        if (done || !move || !this.canOpen(p, move.cards, move.pile)) return false;
        done = true;
        resolve({ p, ...move });
        return true;
      };
      for (const p of racers) p.agent.race(this, p, move => claim(p, move), () => done);
    });
    await this.early;             // a card on its way to somebody's hand lands first
    this.active = win.pile;
    this.turn = win.p.i;
    this.startTurnState();
    this.drawn = win.p.early || 0; this.drewThisTurn = this.drawn >= this.drawLimit(win.p);      // the card of the round, if it was drawn already
    await this.emit('opened', { p: win.p.i, pile: win.pile });
    await this.play(win.p, win.cards, true);
    if (!this.over) await this.opened(win.p);
    if (!this.over) await this.afterPlay(win.p);
  }

  /* The card of the round, before the opening play: only for those who start without a race (First Strike). */
  mayEarly() { return false; }
  earlyDraw(p) {
    return this.early = Promise.resolve(this.early).then(async () => { if (this.active == null && this.mayEarly(p)) { p.early = (p.early || 0) + 1; await this.drawCards(p, 1, 'choice'); } });
  }

  startTurnState() {
    this.drewThisTurn = false;    // no more cards to draw this turn
    this.drawn = 0;
    this.laid = 0;
    this.again = false;
    this.encore = 0;              // extra plays
    this.skip = 0;
    this.turnEnded = false;
    this.resting = false;         // they have played, and the turn is still open
    this.replays = 0;
    this.turnSuits = {};      // suits played per number this turn, for the four-suit bonuses
  }

  async takeTurn() {
    const p = this.players[this.turn], suits = this.kept && this.turnSuits;
    this.startTurnState();
    if (suits) this.turnSuits = suits;      // everyone else was skipped: it was their turn all along
    this.kept = false;
    if (++this.moves > 5000) { this.over = true; return; }
    if (this.lock && this.lock.by === p.i) { this.lock = null; await this.emit('unlock', {}); }
    await this.refreshTurn(p);
    if (this.over) return;
    if (p.status !== 'active') return this.endTurn(p);      // Safe Browsing stopped the chain that kept them in, so they have won before their turn
    await this.recycle();
    await this.emit('turn', { p: p.i });
    await this.roundBegins(p);
    await this.turnBegins(p);
    if (this.over) return;
    if (p.status !== 'active' || this.turnEnded) return this.endTurn(p);

    // A chain of 7s or 3s is settled before anything else.
    while (this.due) {
      let move = null;
      if (p.hand.some(c => this.canPlay(p, [c])) || this.mayUse(p)) {
        move = await p.agent.turn(this, p);
        await this.pulse();
        if (move.type === 'aug') {
          if (!await this.useAug(p, move.id)) continue;
          if (this.over) return;
          if (p.status !== 'active' || this.turnEnded) return this.endTurn(p);
          continue;
        }
        const order = move.type === 'play' && this.arrange(p, move.cards);
        if (order) { await this.play(p, order); return this.afterPlay(p); }
      }
      await this.takePenalty(p);      // drawing never costs the turn: they play on afterwards
      if (this.over) return;
      // The 7 may have won a duel, which knocks this player out, or it was one card too many.
      if (p.status !== 'active') return this.endTurn(p);
      break;
    }
    await this.chainOver(p);
    if (this.over) return;
    if (p.status !== 'active' || this.turnEnded) return this.endTurn(p);
    await this.act(p);
  }

  /* Free part of a turn: draw at most once, then play or pass. */
  async act(p) {
    while (!this.over) {
      await this.recycle();
      const move = await p.agent.turn(this, p);
      await this.pulse();
      if (move.type === 'aug') {
        await this.useAug(p, move.id);
        if (this.over) return;
        if (p.status !== 'active' || this.turnEnded) return this.endTurn(p);
        continue;
      }
      if (move.type === 'draw' && !this.drewThisTurn) {
        this.drewThisTurn = ++this.drawn >= this.drawLimit(p);
        this.noteStuck(p);
        await this.drawCards(p, 1, 'choice', move.from);
        if (p.status !== 'active') return this.endTurn(p);
        continue;
      }
      const order = move.type === 'play' && this.arrange(p, move.cards);
      if (order) { await this.play(p, order, false, move.settled); return this.afterPlay(p); }
      this.noteStuck(p);
      await this.emit('pass', { p: p.i });
      return this.endTurn(p);
    }
  }
  noteStuck(p) { if (this.pile().color) this.stuck[p.i] = { color: this.pile().color, at: this.moves }; }

  async afterPlay(p) {
    if (this.over) return;
    await this.wrapUp(p);
    if (this.over) return;
    if (!this.turnEnded && p.status === 'active' && !this.again && !this.encore) await this.stay(p);
    if (this.over) return;
    if (this.turnEnded || p.status !== 'active') return this.endTurn(p);
    // The limit only matters when almost every card is in hand and the same 6s keep coming back.
    if ((this.again || this.encore) && p.hand.length && ++this.replays <= 24) {
      if (this.again) this.again = false; else this.encore--;
      await this.emit('again', { p: p.i });
      return this.act(p);
    }
    return this.endTurn(p);
  }

  /* After a play the turn stays open while there is something left to do: draw the card of the round, if that has
     not been done, or use an augment. The player ends it, if they want it that way (staying). Computer players do all of that before they play. */
  mayDraw() { return !this.drewThisTurn && !this.dry() && !(this.strike && !this.draw.length); }
  /* One against one in a duel, also in the final duel: an 8 gives a new turn. With more left in the final duel it skips, as always. */
  get single() { return this.rules.arena || !!this.duel && (!this.duel.final || this.alive().length <= 2); }
  /* Everyone else is skipped, once or more: the turn comes straight back, as a new one. */
  unskippable() { return false; }
  /* Everybody else who still gets a turn: in the final duel some may have used theirs up. */
  toCome(p) { const left = this.duel?.final && this.ledger(this.duel); return this.alive().filter(x => x !== p && (!left || left.get(x.i) > 0)); }
  comesBack(p) { const others = this.toCome(p); return !this.single && others.length > 0 && this.skip > 0 && this.skip % others.length === 0 && !others.some(x => this.unskippable(x)); }
  canStay(p) { return !!p.agent.rest && p.agent.staying?.() !== false && p.hand.length > 0 && !this.comesBack(p) && (this.mayDraw() && p.hand.length < this.limitOf(p) || this.mayUse(p)); }
  async stay(p) {
    this.resting = true;
    while (!this.over && p.status === 'active' && !this.turnEnded && !this.encore && this.canStay(p)) {
      const move = await p.agent.rest(this, p);
      await this.pulse();
      if (move.type === 'aug') { await this.useAug(p, move.id); continue; }
      if (move.type === 'draw' && this.mayDraw()) {
        this.drewThisTurn = ++this.drawn >= this.drawLimit(p);
        await this.drawCards(p, 1, 'choice', move.from);
        continue;
      }
      await this.emit('endTurn', { p: p.i });
      break;
    }
    this.resting = false;
  }

  async takePenalty(p, turnIsOver = false) {
    if (this.strike) {
      const { by } = this.strike, cards = this.discard.splice(0);
      this.strike = null;
      p.hand.push(...cards);
      await this.emit('pickup', { p: p.i, cards, by });
      await this.checkLimit(p, by);
    } else {
      const n = this.penalty(p);
      this.pending = 0;
      if (this.rules.arms) {      // Arms Race: they lose cards instead
        if (n && n >= p.hand.length) { await this.emit('overpaid', { p: p.i, n }); await this.eliminate(p, { felled: this.sent }); }
        else if (n) await this.card5(p, n);
      } else if (n) await this.drawCards(p, n, 'penalty');
    }
    // Anyone who went out on the chain is now safe.
    await this.settleOut(p, turnIsOver);
  }

  async endTurn(p) {
    if (this.over || await this.turnEnds(p)) return;
    if (this.rules.gladiator && this.dry() && !this.sands && !this.buried) this.buried = this.discard.length;      // the pile ran out in a duel
    if (this.dry() && !this.duel && !this.rules.arena) { await this.emit('ranOut', {}); await this.startFinal(true); if (this.over) return; }
    const d = this.duel;
    if (!d || d.final) return this.moveOn(p);
    d.turnsLeft--;
    d.last = p.i;
    const next = d.next ?? (p.i === d.a ? d.b : d.a);
    d.next = null;
    if (d.turnsLeft > 0) {
      this.turn = next;
      this.turnEnded = false;
      return;
    }
    if (this.due) {         // a 7 on the very last duel turn still has to be paid
      await this.takePenalty(this.players[next], true);
      if (this.over) return;
      if (this.duel !== d) return this.moveOn(p);
    }
    const a = this.players[d.a], b = this.players[d.b];
    if (this.size(a) === this.size(b) && !(d.keep && d.tied)) {      // with cards for a life a second tie goes against the challenger
      d.tied = true;
      d.turnsLeft = 2 * this.rules.duelRounds;
      this.turn = d.b; this.turnEnded = false;
      return this.tie([b, a]);
    }
    this.duel = null;
    const loser = d.keep ? this.size(a) > this.size(b) ? b : a : this.size(a) > this.size(b) ? a : b;
    this.lastFoe = loser.i;
    this.resume = this.victor = loser === a ? b.i : a.i;
    await this.emit('duelWon', { p: this.resume, loser: this.resume === a.i ? b.i : a.i });
    await this.eliminate(loser, { felled: this.victor });
    this.victor = null;
    if (!this.over) return this.moveOn(p);
  }
  async tie(players) {
    if (this.standing) return this.emit('duelTie', {});
    this.topUp = true;
    await this.emit('duelTie', {});
    await this.drawUp(players);
  }
  async drawUp(players) {
    for (const x of players) {
      const short = this.rules.duelTieHand - x.hand.length;
      if (short > 0) await this.drawCards(x, short, 'tie');
    }
  }
  /* Pass the turn to the next player, past anyone skipped. Skips go round among the others only: they never count on the player
     themselves. So with two opponents two 8s bring the turn straight back, and a third goes on past them, with the first one again. */
  async moveOn(p) {
    // After a duel the turn goes to whoever sits after its winner.
    if (this.resume !== null) { p = this.players[this.resume]; this.resume = null; }
    if (this.rules.arena && !this.duel) return this.bout(p);
    if (this.duel) { await this.countRound(p); if (this.over) return; }
    const around = this.toCome(p).map((x, k) => this.nextFrom(p.i, k + 1)), n = around.length;      // the others, in the order of play
    let who = n ? Array.from({ length: this.skip }, (_, k) => around[k % n]) : [];
    if (who.length) who = who.slice(0, await this.maySkip(p, who));
    if (who.length) await this.emit('skip', { p: p.i, who });
    this.kept = who.length > 0 && who.length % n === 0 && p.status === 'active';
    this.turn = this.kept || !n ? p.i : around[who.length % n];
    if (who.length) await this.wasSkipped(p, who);
    // In the final duel a skipped turn was that player's turn of the round.
    if (who.length && this.duel?.final && !this.over) { for (const i of new Set(who)) this.turnUsed(this.duel, i); await this.endRound(p, false); }
    if (!this.over && (this.players[this.turn].status !== 'active' || this.duel?.final && !this.ledger(this.duel).get(this.turn))) { this.turn = this.nextFrom(this.turn); this.kept = false; }
  }

  /* Arena: p, who opened the game or won the last duel, duels somebody new. If they have left the game, the next player does. The one who
     was just beaten can only be picked again when nobody else is left, which takes an augment that kept them in. Nobody can refuse. */
  async bout(p) {
    this.checkOver();
    if (this.over) return;
    if (p.status !== 'active') p = this.players[this.nextFrom(p.i)];
    this.turn = p.i; this.kept = false;
    const others = this.opponents(p.i), can = this.targets(p.i), some = can.length ? can : others, fresh = some.filter(x => x.i !== this.lastFoe);
    const t = await this.pickTarget(p, 'duel', 1, 1, fresh.length ? fresh : some);
    this.lastFoe = null;
    this.duel = { a: p.i, b: t.i, turnsLeft: 2 * this.rules.duelRounds, last: p.i, next: null };
    this.turn = t.i; this.turnEnded = false;
    await this.emit('duelStart', { a: p.i, b: t.i });
    await this.duelBegun(p, t);
  }

  /* ---------- the final duel ---------- */
  /* Somebody won or was eliminated: everyone else has three rounds, starting with the next
     player. While it runs nothing adds rounds: the countdown only goes down. More players may
     leave, and a duel fought inside the final duel only pauses it. When it is over and some hold
     equally many cards, those play three new rounds (settleFinal). */
  async startFinal(turnIsOver) {
    const alive = this.alive();      // Battle Royale between two: the one who is left has won. Out of a final duel they come first in any case.
    if (this.rules.royale && !this.over && !this.sorting && alive.length === 1 && !this.finished.length && !this.duel?.final && !this.paused) { this.duel = null; return this.finish(alive[0], true); }
    this.checkOver();
    if (this.over || this.sorting) return;
    if (this.rules.arena) {      // the next duel starts when this turn is over (moveOn)
      if (this.duel && ![this.duel.a, this.duel.b].every(i => this.players[i].status === 'active')) this.duel = null;
      return;
    }
    if (this.paused) {
      if (this.resume === null) return;      // a player outside that duel left: the two fight on
      this.duel = this.paused;
      this.paused = null;
      this.duel.back = true;
      return this.emit('finalResume', { rounds: this.duel.rounds, duel: true });
    }
    if (this.duel && this.duel.final) return this.emit('finalResume', { rounds: this.duel.rounds, duel: false });
    if (this.duel && [this.duel.a, this.duel.b].every(i => this.players[i].status === 'active')) return;      // a player outside a duel left, say to the four 0s: the two fight on, and the final duel comes after that
    this.duel = { final: true, rounds: this.rules.duelRounds, played: new Set(), flipped: false, fresh: turnIsOver || this.turnEnded };
    this.sands = true;
    if (this.standing) this.buried = this.discard.length;
    await this.emit('finalStart', { rounds: this.rules.duelRounds, standing: this.standing });
  }
  /* Whoever ends their turn has one less. When the direction is reversed after more than half of the players had their turn of
     the round, that round is used up: it costs those who were still to come theirs. */
  async countRound(p) {
    const d = this.duel, flipped = d.flipped;
    d.flipped = false;
    if (d.fresh) { d.fresh = false; return; }        // the turn that started the final duel
    if (d.back) d.back = false;                      // back from a duel: its turns do not count
    else this.turnUsed(d, p.i);
    await this.endRound(p, flipped);
  }
  async endRound(p, flipped) {
    const d = this.duel;
    const alive = this.alive(), left = this.ledger(d), had = alive.filter(x => left.get(x.i) < d.rounds).length;
    const all = had === alive.length, lost = !all && flipped && alive.length > 2 && had * 2 > alive.length ? alive.filter(x => left.get(x.i) === d.rounds).map(x => x.i) : [];
    for (const i of lost) left.set(i, d.rounds - 1);
    const most = Math.max(...alive.map(x => left.get(x.i)));
    d.played = new Set(alive.filter(x => left.get(x.i) < most).map(x => x.i));
    if (most >= d.rounds) return;
    d.rounds = d.sync = most;
    await this.emit('round', { left: d.rounds, reversed: !all, lost });
    if (d.rounds > 0) return;
    if (this.due) {         // a 7 on the very last turn still has to be paid
      await this.takePenalty(this.players[this.nextFrom(p.i)], true);
    }
    if (!this.over) await this.settleFinal();
  }
  /* The countdown is over: fewest cards places highest. Players with equally many go on for three new
     rounds, from at least three cards each. Whoever holds fewer than they do has finished ahead of them,
     and everyone who holds more is eliminated. With several ties, the one for the best place goes on. */
  async settleFinal() {
    const left = this.alive().sort((a, b) => this.worth(a) - this.worth(b)), sizes = left.map(p => this.size(p)), same = sizes.find((n, i) => n === sizes[i + 1]);
    if (same === undefined || this.standing && this.cuts) { this.over = true; return; }      // cards for a life: a second tie is shared
    const way = this.standing ? -1 : 1, tied = left.filter((p, i) => sizes[i] === same), ahead = left.filter((p, i) => way * sizes[i] < way * same), behind = left.filter((p, i) => way * sizes[i] > way * same).reverse(), cut = ++this.cuts;
    for (const p of behind) p.cut = `${cut}/${this.size(p)}`;        // equal hands among them leave together, and share a place
    for (const p of ahead) p.led = true;
    Object.assign(this.duel, { rounds: this.rules.duelRounds, played: new Set(), left: null, flipped: false, fresh: false });
    await this.emit('finalTie', { who: tied.map(p => p.i), cards: same });
    this.sorting = true;
    for (const p of ahead) await this.finish(p, true);
    for (const p of behind) await this.eliminate(p);
    this.sorting = false;
    this.checkOver();
    if (this.over) return;
    if (!this.standing) { this.topUp = true; await this.drawUp(tied); }
    await this.emit('finalResume', { rounds: this.duel.rounds, duel: true, again: true });
  }

  /* ---------- playing cards ---------- */
  /* The starter card, if it counts along with cards of this number. */
  joined(n) {
    const pile = this.pile(), t = pile.fresh && pile.cards.length === 1 ? this.top(pile) : null;
    return t && t.n === n ? t : null;
  }
  /* The suits of a number played this turn, with these cards added. */
  suitsWith(n, cards = []) {
    const suits = new Set([...(this.turnSuits?.[n] || []), ...cards.map(c => this.key(c))]), t = cards.length && this.rules.freshCountsForQuad && this.joined(n);
    if (t) suits.add(this.key(t));
    return suits;
  }
  /* What the player will be asked first if they play these cards, or null. A person answers it
     before the cards are shown to anyone, and may take them back until then. */
  choice(p, cards) {
    if (this.quiet(p, cards)) return null;
    const n = cards[0].n, t = this.joined(n), all = [...(t ? [t] : []), ...cards, ...(this.twin(p, cards) ? cards : [])], count = all.length;
    const target = (reason, total, options = this.targets(p.i)) => (options.length > 1 ? { kind: 'target', reason, left: total, total, options } : null);
    if (n === 0) {
      if (this.suitsWith(0, cards).size >= this.quad(p)) return target('eliminate', 1, this.victims(p));
      if (this.has(p, 'zeroSelf')) return null;
      const options = this.targets(p.i).filter(x => x.hand.length);
      return options.length ? { kind: 'zero', left: count, total: count, options } : null;
    }
    if (n === 2) return target('swap', count, this.swappable(p.i));
    if (n === 4) return this.lock ? null : { kind: 'color', locks: count >= 2 };
    if (n === 9) return count > 1 ? target('redraw', Math.floor(count / 2), this.renewable(p)) : null;
    if (n === 11 && !(this.duel && !this.duel.final) && p.hand.length > cards.length && !this.has(p, 'stakes') && this.pairOf(p, all)) return target('duel', 1);
    if (n === 11 && this.duel && !this.duel.final && p.hand.length > cards.length && this.pairOf(p, all)) { const subs = this.standIns(p); return subs.length ? target('accountability', 1, [...subs, ...this.opponents(p.i)]) : null; }
    return null;
  }
  /* settled: the player had time to add more of the number already. */
  async play(p, cards, opening = false, settled = false) {
    const quiet = this.quiet(p, cards), pile = this.pile(), n = cards[0].n, chained = quiet ? null : this.joined(n), twin = this.twin(p, cards, true), answer = this.due;
    pile.fresh = false;
    const plus = (chained ? 1 : 0) + (twin ? 1 : 0), count = cards.length + plus;
    this.lay(p, cards);
    if (chained && this.rules.freshCountsForQuad) this.turnSuits[n].add(this.key(chained));
    await this.emit('play', { p: p.i, cards: [...cards], count, chained: !!chained, opening, quiet });
    // Whoever holds more of that number gets a moment to add them, as if played together. The 7s
    // count at once, and the moment ends when the next player answers.
    if (n === 7 && !quiet) await this.card7(p, count);
    if (quiet === 'run') settled = true;
    for (let extra; (extra = !settled && await this.more(p, n, opening, cards.length + plus, quiet));) {
      cards = [...cards, ...extra];
      this.lay(p, extra);
      await this.emit('play', { p: p.i, cards: extra, count: cards.length + plus, chained: false, opening, extra: true, quiet });
      if (n === 7 && !quiet) await this.card7(p, extra.length);
    }
    if (n !== 7 && !quiet) await this['card' + n](p, cards.length + plus, cards, chained);
    if (answer && !quiet && !this.over) await this.chained(p);
    if (!this.over) await this.settleOut(p, true);
  }
  /* Move cards from a hand to the play pile. */
  lay(p, cards) {
    const pile = this.pile(), last = cards[cards.length - 1], suits = this.turnSuits[last.n] = this.turnSuits[last.n] || new Set();
    for (const c of cards) { p.hand.splice(p.hand.indexOf(c), 1); suits.add(this.key(c)); }
    pile.cards.push(...cards);
    this.laid += cards.length;
    if (last.n === 9) pile.color = null;                // a 9 is every colour: anything can be played on it
    else if (!isWild(last)) pile.color = last.s;
  }
  /* Ask whether they add cards of the same number. Not for 3 and 6, which work on the player
     themselves, except as the opening card. All 5s come before the first discard, and nobody is hurried: ms is 0. Nor for an 8 in a duel: each one is a new turn of its own. */
  async more(p, n, opening, count = 1, quiet = false) {
    if (n === 8 && (this.duel || this.single)) return null;
    if (!p.agent.more || (!opening && ((n === 3 && !this.rules.strike) || n === 6))) return null;
    const options = p.hand.filter(c => c.n === n && (!this.lock || isWild(c) || c.s === this.lock.color));
    const room = n === 4 && this.lastPlay(p) ? p.hand.length - 1 : p.hand.length;      // a 4 can not be the final card
    if (!options.length || !room) return null;
    const ms = n === 5 ? 0 : opening ? 4000 : n === 7 ? 2400 + this.random() * 1200 : 3000;
    const extra = [...new Set(await p.agent.more(this, p, { n, options, ms, count, quiet }) || [])].filter(c => options.includes(c)).slice(0, room);
    return extra.length ? extra : null;
  }
  async pickTarget(p, reason, left, total, list = this.targets(p.i)) {
    if (!list.length) return null;
    if (list.length === 1) return list[0];
    const t = await p.agent.target(this, p, { reason, left, total, options: list });
    return list.includes(t) ? t : list[0];
  }

  async card0(p, count) {
    if (this.turnSuits[0].size >= this.quad(p)) {
      const t = await this.pickTarget(p, 'eliminate', 1, 1, this.victims(p));
      if (t && !await this.blocks(t, p, 'eliminate')) { await this.emit('bonus', { p: p.i, kind: 'zeros', target: t.i }); await this.eliminate(t, { zeros: true, felled: p.i }); }
      return;
    }
    // One card per 0, each discarded as soon as it is picked. A card taken from a hand of 3 or
    // fewer comes back once, when all are picked, so a 0 can never empty a hand; if it runs
    // empty on the way it is refilled at once and whatever is left over still costs a card.
    if (this.has(p, 'zeroSelf')) return this.card5(p, count);
    const owed = new Map(), immune = new Set();
    for (let left = count; left > 0; left--) {
      const options = this.targets(p.i).filter(x => x.hand.length && !immune.has(x));
      if (!options.length) break;
      let card = p.agent.pick && await p.agent.pick(this, p, { left, total: count, options });
      let t = options.find(x => x.hand.includes(card));
      if (!t) {
        t = await this.pickTarget(p, 'discard', left, count, options);
        card = t.hand[Math.floor(this.random() * t.hand.length)];
      }
      if (await this.blocks(t, p, 'zero')) { if (this.nofx) break; immune.add(t); continue; }
      if (this.rules.betrayer || this.standing) {
        await this.lose(t, card, p);
        if (!t.hand.length && this.empty(t) && t.status === 'active') await this.eliminate(t, { felled: p.i });
        if (this.over || p.status !== 'active') return;
        continue;
      }
      const o = owed.get(t) || { cards: 0, refilled: false };
      owed.set(t, o);
      if (t.hand.length <= 3) o.cards++;
      await this.lose(t, card, p);
      if (!t.hand.length) { await this.drawCards(t, o.cards, 'refill'); o.cards = 0; o.refilled = true; }
    }
    for (const [t, o] of owed) if (o.cards && !o.refilled) await this.drawCards(t, o.cards, 'refill');
  }

  /* A 0 takes this card. */
  async lose(t, card) { return this.toDiscard(t, [card], 'zero'); }

  async card1(p, count) {
    if (count % 2) this.active = 1 - this.active;
    await this.emit('swapPiles', { times: count });
  }

  async card2(p, count) {
    const given = [];
    for (let k = 0; k < count; k++) {
      const t = await this.pickTarget(p, 'swap', count - k, count, this.swappable(p.i, this.rules.reload ? [] : given));
      if (!t) return;
      if (await this.blocks(t, p, 'swap')) { if (this.nofx) return; continue; }
      given.push(t);
      if (this.rules.reload) await this.reload(p, t, count - k - 1, count); else await this.trade(p, t, count - k - 1, count);
      await this.fell(t, p); if (this.over) return;
      if (p.status !== 'active') return;
    }
  }
  /* Reload: their hand for yours, which is discarded, and eight new cards for them. With an empty draw pile there is nothing to give them, so nothing happens. */
  async reload(p, t, left = 0, total = 1) {
    if (this.dry() && !this.standing) return this.emit('dry', { p: p.i });
    if (p.hand.length) await this.toDiscard(p, [...p.hand], 'nine');
    const got = t.hand; t.hand = []; p.hand = [...p.hand, ...got];
    this.swapped(p, t, true);
    p.agent.gave?.(t.i, []); t.agent.gave?.(p.i, got);
    await this.emit('swapHands', { p: p.i, target: t.i, left, total, reload: true });
    if (!this.dry()) await this.drawCards(t, HAND, 'nine');
    await this.checkLimit(p);
  }
  /* left: how many swaps are still to come. */
  async trade(p, t, left = 0, total = 1) {
    if ((this.halving() || this.rules.double) && p.hand.length > 1) return this.half(p, t, left, total);
    const from = [p.hand, t.hand];
    [p.hand, t.hand] = [t.hand, this.shuffle(p.hand)];     // so nobody can follow a card they gave away
    this.swapped(p, t);
    p.agent.gave?.(t.i, from[0]); t.agent.gave?.(p.i, from[1]);
    await this.emit('swapHands', { p: p.i, target: t.i, left, total });
    await this.tradeLimits(p, t);
  }
  /* Domination: they choose what to give away, and keep the rest on top of the hand they take. A single card
     goes as it is: keeping it would leave the other player with an empty hand. */
  async half(p, t, left, total) {
    const waste = !this.halving(), n = waste ? Math.ceil(p.hand.length / 2) : Math.floor(p.hand.length / 2), pick = p.agent.give && await p.agent.give(this, p, n, { to: t.i, left, waste });      // waste: Double Down, the rest is discarded instead of kept
    const given = [...new Set(pick || [])].filter(c => p.hand.includes(c)).slice(0, n);
    if (given.length < n) given.push(...this.shuffle(p.hand.filter(c => !given.includes(c))).slice(0, n - given.length));
    const kept = p.hand.filter(c => !given.includes(c));
    if (waste) { await this.toDiscard(p, kept, 'half'); kept.length = 0; }
    p.agent.gave?.(t.i, given); t.agent.gave?.(p.i, t.hand);      // both know which cards the other one has now
    [p.hand, t.hand] = [[...t.hand, ...kept], this.shuffle(given)];
    this.swapped(p, t, !waste);
    await this.emit('swapHands', { p: p.i, target: t.i, kept: kept.length, left, total });
    await this.tradeLimits(p, t);
  }
  /* A swapped hand can be more than its new owner may hold (Capitalist in Airstrike): that eliminates them at once. */
  async tradeLimits(p, t) { await this.checkLimit(t, undefined, p.i); await this.checkLimit(p); }

  async card3(p) {
    if (this.rules.strike) {               // the next player gets the pile, or sends it on with a 3
      if (!this.discard.length) return this.emit('strikeEmpty', { p: p.i });
      this.strike = { by: p.i };
      return this.emit('strike', { p: p.i, cards: this.discard.length });
    }
    const cards = this.discard.splice(this.discard.length - this.loose);
    p.hand.push(...cards);
    await this.emit('pickup', { p: p.i, cards });
  }

  async card4(p, count) {
    if (this.lock) { await this.emit('lockHolds', {}); return; }
    let color = await p.agent.color(this, p, { locks: count >= 2 });
    if (!SUITS.includes(color)) color = SUITS[0];
    this.pile().color = color;
    if (count >= 2) this.lock = { by: p.i, color };
    await this.emit('color', { p: p.i, color, locked: count >= 2 });
  }

  async card5(p, count) {
    const k = Math.min(count, p.hand.length);
    if (!k) return;
    if (p.agent.oneByOne && k < p.hand.length) {       // each card goes the moment it is chosen
      for (let left = k; left > 0; left--) {
        const [card] = await p.agent.discard(this, p, 1, { left, total: k }) || [];
        await this.toDiscard(p, [p.hand.includes(card) ? card : p.hand[0]], 'five');
      }
      return;
    }
    let cards = k === p.hand.length ? [...p.hand] : await p.agent.discard(this, p, k);
    cards = [...new Set(cards || [])].filter(c => p.hand.includes(c)).slice(0, k);
    for (const c of p.hand) if (cards.length < k && !cards.includes(c)) cards.push(c);
    await this.toDiscard(p, cards, 'five');
  }

  async card6(p, count) {
    if (this.turnSuits[6].size >= this.quad(p)) {
      await this.emit('bonus', { p: p.i, kind: 'sixes' });
      await this.finish(p, true);
      return;
    }
    if (!this.has(p, 'noDraw')) await this.drawCards(p, count, 'six');
    this.again = true;
  }

  async card7(p, count) {
    this.pending += 2 * count; this.sent = p.i;
    await this.emit('chain', { p: p.i, pending: this.pending });
  }

  async card8(p, count) {
    // One against one in a duel nobody is skipped: your own turn starts afresh, so the card of the round can be drawn again.
    if (this.single) { this.again = true; this.drewThisTurn = false; this.drawn = 0; }
    else this.skip += count;
  }

  /* Two 9s reach every other player, also those who sit out a duel between two. */
  renewable(p) { return this.alive().filter(x => x !== p); }
  async card9(p, count) {
    const renew = async t => {
      if (this.dry() && !this.standing) return this.emit('dry', { p: t.i });      // no new hand to be had, so the old one stays
      await this.toDiscard(t, [...t.hand], 'nine');
      if (!this.dry()) await this.drawCards(t, HAND, 'nine');
      await this.fell(t, p);
    };
    if (count === 1) return renew(p);
    const pairs = Math.floor(count / 2);
    for (let k = 0; k < pairs; k++) {
      const t = await this.pickTarget(p, 'redraw', pairs - k, pairs, this.renewable(p));
      if (t) await renew(t);
      if (this.over) return;
    }
  }

  async card10(p, count) {
    if (count % 2) {
      this.dir *= -1;
      if (this.duel && this.duel.final) this.duel.flipped = !this.duel.flipped;
    }
    await this.emit('reverse', { times: count });
  }

  async card11(p, count, cards, chained) {
    const all = chained ? [chained, ...cards] : [...cards];
    if (all.length < count) all.push(cards[0]);        // a card that counts twice
    if (!this.pairOf(p, all) || !p.hand.length) return;
    if (this.duel && !this.duel.final) {
      if (await this.handedOver(p)) return;
      // A pair of 11s inside a duel adds nothing: it starts over, as if p had just begun it. The other one is next, and p gets the last turn.
      const t = this.opponents(p.i)[0], rounds = this.rules.duelRounds;
      Object.assign(this.duel, { a: p.i, b: t.i, turnsLeft: 2 * rounds + 1, last: p.i, next: null, keep: this.standing });
      this.turnEnded = true;
      await this.emit('duelExtend', { p: p.i, target: t.i, rounds });
      return;
    }
    if (await this.staked(p)) return;
    const t = await this.pickTarget(p, 'duel', 1, 1);
    if (!t || await this.blocks(t, p, 'duel')) return;
    // In the final duel its countdown stops here. This turn was the challenger's turn of the round.
    this.paused = this.duel;
    if (this.paused) this.turnUsed(this.paused, p.i);
    this.duel = { a: p.i, b: t.i, turnsLeft: 2 * this.rules.duelRounds + 1, last: p.i, keep: this.standing };
    this.turnEnded = true;    // the +1 above is this turn ending; the challenged player starts
    await this.emit('duelStart', { a: p.i, b: t.i });
    await this.duelBegun(p, t);
  }

  /* Somebody else takes p's place in the duel between two, with the turns p had left after this one. So on p's last turn they get none: if
     that was the last turn of the duel, the hands are compared at once. Picking the other duellist starts the duel over, as a pair always does. */
  async handedOver(p) {
    const subs = this.standIns(p), d = this.duel, foe = this.opponents(p.i)[0];
    if (!subs.length) return false;
    const t = await this.pickTarget(p, 'accountability', 1, 1, [...subs, foe]);
    if (t === foe) return false;
    await this.tookOver(p);
    if (await this.blocks(t, p, 'accountability')) return true;
    d[d.a === p.i ? 'a' : 'b'] = t.i;
    d.next = foe.i;
    this.turnEnded = true;
    await this.emit('accountability', { p: p.i, target: t.i, by: foe.i });
    return true;
  }
  async tookOver() {}

  /* ---------- leaving the game ---------- */
  /* Find empty hands. While a chain is open they wait, because it may come back. In Battle Royale only your own last card
     puts you out: whoever is left with nothing by somebody else, as after a swap with a 2, draws a card at once. */
  async settleOut(current, turnIsOver) {
    if (this.rules.royale) for (const p of this.alive()) for (let k = 0; k < 12 && p !== current && this.empty(p) && p.status === 'active' && !this.out.includes(p); k++) await this.drawCards(p, 1, 'refill');      // more than once when it is a 10 that Complaint Letter throws away
    this.out = this.out.filter(p => p.status === 'active' && this.empty(p));
    const order = this.standing ? [...this.players.filter(p => p !== current), current] : [current, ...this.players.filter(p => p !== current)];      // the one who strikes the last blow outlives it
    for (const p of order)
      if (p.status === 'active' && this.empty(p) && !this.out.includes(p) && (p === current || !this.rules.royale)) {
        this.out.push(p);
        if (this.due) await this.emit('outWaiting', { p: p.i });
      }
    if (this.due) return;
    for (const p of this.out.splice(0)) if (!this.over && p.status === 'active') await (this.rules.royale || this.standing ? this.eliminate(p, { dry: true, ...(this.standing && p !== current && { felled: current.i }) }) : this.finish(p, turnIsOver));
  }
  /* Battle Royale: whoever eliminated a player takes their cards, as many as they may hold. Gives their number, or null. */
  loot(p, cards, felled) {
    const by = this.rules.royale && felled != null && felled !== p.i ? this.players[felled] : null;
    if (!by || by.status !== 'active' || !cards.length) return null;
    const got = cards.splice(0, this.alive().length < 2 ? cards.length : Math.max(0, this.limitOf(by) - by.hand.length));      // the last one standing has won, and no limit counts any more
    by.hand.push(...got);
    return got.length ? { to: by.i, cards: got } : null;
  }

  async finish(p, turnIsOver) {
    p.status = 'finished'; p.held = p.hand.length;
    this.finished.push(p);
    this.dropLock(p);
    const cards = p.hand.splice(0);       // only the four 6s can win with cards in hand
    if (cards.length) if (this.standing) this.discard.push(...cards); else { this.draw.unshift(...cards); this.shuffle(this.draw); }
    await this.emit('finish', { p: p.i, place: this.finished.length, last: this.rules.royale && !this.alive().length });
    const d = this.duel;
    if (d && (d.a === p.i || d.b === p.i)) {          // the other duellist is out as well
      this.duel = null;
      this.resume = p.i;
      this.turnEnded = true;
      return this.eliminate(this.players[d.a === p.i ? d.b : d.a], { felled: p.i });
    }
    await this.startFinal(turnIsOver);
  }
  /* zeros: by all four 0s. burst: by too many cards, sent there by player `by` if it was a 3.
     felled: the player who did it, if somebody did. It is remembered, for Death Grip. */
  async eliminate(p, { zeros = false, burst = false, dry = false, by, felled } = {}) {
    const d = this.duel;
    if (d && (d.a === p.i || d.b === p.i)) this.resume = d.a === p.i ? d.b : d.a;
    p.status = 'eliminated'; p.felled = felled ?? null;
    this.eliminated.push(p);
    this.dropLock(p);
    this.out = this.out.filter(x => x !== p);
    const all = p.hand.splice(0), cards = [...all], loot = this.loot(p, cards, felled);
    if (this.standing) this.discard.push(...cards);
    else if (burst) this.draw.unshift(...this.shuffle([...cards]));      // to the bottom of the draw pile
    else { this.draw.push(...cards); this.shuffle(this.draw); }
    await this.emit('eliminate', { p: p.i, cards: all, zeros, burst, dry, by, felled: p.felled, loot });
    await this.startFinal(true);
  }
  dropLock(p) { if (this.lock && this.lock.by === p.i) this.lock = null; }
  checkOver() { if (this.alive().length <= 1) this.over = true; }
  /* Asked at an event: is the game decided by now? Only true when nothing that is still to come can change it,
     so a last card is recognised the moment it is thrown, wherever that is certain. For the music. */
  lastMove(type, data = {}) {
    if (this.over || type === 'over') return true;
    const alive = this.alive(), royale = this.rules.royale, d = this.duel, few = p => alive.filter(x => x !== p).length - (d && !d.final && (d.a === p.i || d.b === p.i) ? 1 : 0) <= 1;      // a duellist who leaves takes the other along
    if (type === 'eliminate') return alive.length <= 1;
    if (type === 'finish') return few(this.players[data.p]);
    if (this.standing) return false;      // seen soon enough
    if (type === 'draw' || type === 'pickup') return !royale && !this.due && this.sure(type) && this.out.some(p => p.status === 'active' && !p.hand.length && few(p));      // out on a chain, and nobody sent it back
    if (!['play', 'pass', 'endTurn'].includes(type)) return false;
    const p = this.players[data.p], n = type === 'play' ? data.cards[0].n : -1, count = data.count || 0, act = n >= 0 && !data.quiet, four = act && this.turnSuits[n]?.size >= this.quad(p);
    if (!this.sure(type, p) || this.due && n !== 7 && type === 'play') return false;
    if (four && n === 6) return few(p);
    if (four && n === 0) return alive.length === 2;
    if (royale && n >= 0 && (!p.hand.length || n === 5 && p.hand.length <= count)) return false;      // that puts them out, which is seen soon enough
    if (n >= 0 && !p.hand.length) return few(p) && (!act || ![2, 3, 4, 6, 7, 9].includes(n) || n === 9 && count > 1 || n === 3 && !this.discard.length);
    if (act && n === 5 && p.hand.length <= count) return few(p);      // the 5s burn everything they hold
    // The last turn of the final duel: it ends here unless two hold equally many cards.
    if (type === 'play' ? this.canStay(p) : type === 'endTurn' && (this.skip || this.strike)) return false;
    if (!d?.final || d.rounds !== 1 || d.fresh || !p.hand.length || this.due || this.again || p.hand.some(c => c.n === n)) return false;
    const played = new Set(d.played), sizes = new Map(alive.map(x => [x, this.size(x)])), mine = sizes.get(p);
    if (!d.back) played.add(p.i);
    if (act && n === 8 && !this.single) for (let k = 1, i; k <= count && (i = this.nextFrom(p.i, k)) !== p.i && !this.unskippable(this.players[i]); k++) played.add(i);
    const had = alive.filter(x => played.has(x.i)).length, flipped = !!d.flipped !== (act && n === 10 && count % 2 === 1);
    if (had !== alive.length && !(flipped && alive.length > 2 && had * 2 > alive.length)) return false;
    if (act) {
      if (n === 0 && this.rules.betrayer || n === 2 && (this.rules.reload || this.rules.double) || [6, 7].includes(n) || n === 8 && this.single || n === 11 && count > 1 || n === 9 && count > 1 || n === 3 && this.rules.strike) return false;
      if (n === 0) { const t = alive.find(x => x !== p); if (alive.length > 2 || count > 1) return false; if (t.hand.length > 3) sizes.set(t, sizes.get(t) - 1); }
      if (n === 3) sizes.set(p, mine + this.discard.length);
      if (n === 5) sizes.set(p, mine - count);
      if (n === 9) sizes.set(p, mine - p.hand.length + HAND);
    }
    return new Set(sizes.values()).size === alive.length;
  }
  /* Augments can still turn it around, so Mayhem has its own idea of what is certain. */
  sure() { return true; }

  /* Finishers first, then hand size, then the eliminated (last one out ranks highest).
     Equal hands share a place. */
  rank() {
    const left = this.alive().sort((a, b) => this.worth(a) - this.worth(b));
    const list = [...this.finished, ...left, ...[...this.eliminated].reverse()];
    this.ranking = [];
    list.forEach((p, i) => {
      const prev = list[i - 1];
      const tie = prev && (p.status === 'active' && prev.status === 'active' && this.size(prev) === this.size(p) || p.status === 'eliminated' && !!p.cut && p.cut === prev.cut);
      this.ranking.push({ p: p.i, name: p.name, status: p.status, cards: this.rules.royale && p.status === 'finished' ? p.held || 0 : this.size(p), led: p.status === 'finished' && !!p.led, stood: this.standing, place: tie ? this.ranking[i - 1].place : i + 1 });
    });
  }
}

const api = { Game, SUITS, SUIT_NAME, HAND, DEFAULT_RULES, MODES, MODIFIERS, isWild, makeDeck };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.Trinity = api;
})(typeof self !== 'undefined' ? self : this);
