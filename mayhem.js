/* Mayhem: any of the game modes with augments. Before every game each player is offered three from their
   collection and keeps one; first to win two games takes the match. Runs in Node as well.
   Where a card text can be read in more than one way, the reading used here is noted beside it. */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports;
const T = node ? require('./engine.js') : root.Trinity;
const { Game, SUITS, HAND } = T;

/* uses: times per game (0 = no limit). when: turn = on your turn, any = "whenever", react = asked when it
   matters (and on your turn against a 7 or 3), none = works by itself. key: what the rules ask for with has(). */
const A = (rarity, list) => list.map((a, i) => a && (([key, name, uses, when, text]) => ({ id: `${rarity}-${i}`, rarity, key, name, uses, when, text }))(a)).filter(Boolean);
const AUGS = [
  ...A('green', [
    ['dilemma', 'Moral Dilemma', 2, 'turn', 'Draw three cards. Keep one and give away the other two.'],
    ['noDraw', 'Acceleration', 0, 'none', 'Your 6s do not make you draw.'],
    ['trade', 'Asymmetric Trade', 1, 'turn', 'Swap one card with an opponent. You pick theirs blind.'],
    ['knight', 'Black Knight', 1, 'turn', 'Choose a colour and lock it until your next turn.'],
    ['double', 'Chain Reaction', 0, 'none', 'When you answer a chain, it doubles for the next player.'],
    ['deadman', 'Dead Mans Hand', 1, 'turn', 'Discard your hand and draw as many new cards.'],
    ['emp', 'EMP Burst', 1, 'any', 'End every augment that is running, and disable all augments until your next turn.'],
    ['escape', 'Escape Artist', 0, 'none', 'Forced to draw? Draw half, rounded down.'],
    ['first', 'First Strike', 0, 'none', 'You have priority to start the game. If others have it too, the first of you to play a card starts. Your first play can be any number, and you can draw a card before it.'],
    ['gambit1', 'Gambit', 0, 'none', 'Turns into one random augment.'],
    ['minimal', 'Minimal Hand', 0, 'none', 'Start with 5 cards.'],
    ['mulligan', 'Mulligan', 1, 'turn', 'On your first turn: swap any of your cards for new ones.'],
    ['revenge', 'Revenge', 0, 'none', 'When you answer a chain, the direction is reversed.'],
    ['saboteur', 'Saboteur', 1, 'turn', 'Force one player to discard their hand and draw 8 new cards. That can also be yourself.'],
    ['zeroSelf', 'Second Phase', 0, 'none', 'Your 0s discard from your own hand instead.'],
    ['shell', 'Shell Game', 0, 'none', 'Down to one card: draw two and choose which one to keep.'],
    ['simon', 'Simon Says', 0, 'none', 'Whoever you skip with an 8 draws a card.'],
    ['immovable', 'Immovable Object', 0, 'none', 'You cannot be skipped.'],
    ['snake', 'Snake Oil Salesman', 0, 'none', 'When a 0 hits you, you choose the card.'],
  ]),
  ...A('blue', [
    ['circular', 'Circular Economy', 1, 'turn', 'Discard the pile in play and turn up a new card.'],
    ['clone', 'Cloning Device', 1, 'turn', 'The next single card you play counts twice.'],
    ['fomo', 'Fear of Missing Out', 0, 'none', 'When an enemy reaches one card, you discard all but one.'],
    ['gambit2', 'Gambit Pro', 0, 'none', 'Turns into two random augments.'],
    ['leverage', 'Leverage', 1, 'turn', 'Discard or draw until you hold eight cards.'],
    ['lottery', 'Lottery Winner', 0, 'none', 'Your 9s: discard the hand, turn a card, and draw as many as its number.'],
    ['malware', 'Malware', 2, 'any', 'Look at the top 3 cards of the draw pile and rearrange them.'],
    ['rewind', 'One-time Rewind', 1, 'react', 'Ignore a card effect thrown at you.'],
    ['power', 'Power Switch', 1, 'turn', 'Disable all card effects until your next turn, active ones too. Also when one is thrown at you.'],
    ['bus', 'Public Transport', 1, 'turn', 'Swap hands three times.'],
    ['quick', 'Quick Draw', 0, 'none', 'Your single 9: discard your hand, draw 4, play again, draw 4.'],
    ['risk', 'Risk Management', 1, 'any', 'Shuffle the discard pile into the draw pile.'],
    ['robin', 'Robin Hood', 0, 'none', 'Cards your 0s take can be given to someone else.'],
    ['tax', 'Tax Deduction', 1, 'turn', 'Discard half of your hand, rounded down.'],
    ['calculated', 'Calculated Move', 1, 'turn', 'Your other augments get all their uses back.'],
    ['roulette', 'Roulette', 1, 'turn', 'Turn a card from the draw pile. Its number counts down each time a player starts a turn, and whoever starts the last one is eliminated. A 0 eliminates you at once. Skipped players do not count. It goes on when whoever used it has left, and several can run at once.'],
    ['timeloop', 'Timeloop', 1, 'turn', 'Take two turns in a row.'],
    ['voidr', 'Void Reactor', 1, 'turn', 'Discard one card from your hand.'],
    ['interest', 'Interest', 0, 'none', 'Your 9s: the hand need not be discarded.'],
    ['extmag', 'Extended Mag', 0, 'none', 'Your 6s make you draw another card: 2 instead of 1.'],
    ['letter', 'Complaint Letter', 0, 'none', 'You never hold a 10: any that comes into your hand is discarded at once, however you got it. If that was your last card, your hand is empty.'],
    ['highway', 'Highway', 0, 'none', 'When playing three 1s, swap the play pile for the discard pile, then play again.'],
    ['allstar', 'Trinity All Star', 1, 'any', 'Put down your hand and draw eight new cards. You can switch back whenever you like, but that discards the cards you hold then.'],
    ['cloak', 'Cloaking Device', 0, 'none', 'Your 9s also hide you: you cannot be interacted with until it is your turn again.'],
  ]),
  ...A('red', [
    ['capitalist', 'Capitalist', 2, 'turn', 'Start with 10 cards and a limit of 25. Twice per game: draw 5 cards.'],
    ['challenger', 'Challenger', 0, 'none', 'Any two 11s start a duel, and then you keep only three cards.'],
    ['conqueror', 'Conqueror', 0, 'none', 'Win a duel and you win the game.'],
    ['loan', 'Consumer Loan', 1, 'turn', 'Lay your whole hand aside and end your turn. You hold no cards until your next turn: if that is still so then, you win (in Battle Royale you are out). If not, your cards come back.'],
    ['grip', 'Death Grip', 0, 'none', 'Your pair of 9s can bring back a player who is out. That stops the final duel.'],
    ['exit', 'Exit Plan', 2, 'turn', 'Swap the play pile and get one more play this turn.'],
    ['exodia', 'Exodia Prep', 0, 'none', 'Three suits are enough for the bonus of 0 and 6.'],
    ['aid', 'First Aid Kit', 1, 'react', 'Eliminated? Get a new hand of 4 instead.'],
    ['gambit3', 'Gambit High Roller', 0, 'none', 'Turns into three random augments.'],
    ['changer', 'Game Changer', 0, 'none', 'Three 11s start a random game mode until your next turn.'],
    null,      // red-10 was Gold Digger, which is a modifier now (engine.js). Its number is not used again.
    ['wheel', 'Lucky Wheel', 0, 'none', 'Starts by itself on your first turn: draw 4 on each of 4 turns. End the fifth with 7 cards or fewer and you win. If not, you are eliminated.'],
    ['momentum', 'Momentum', 0, 'none', 'Three cards played in a turn: discard a fourth.'],
    ['nohablo', 'No Hablo Ingles', 0, 'none', 'Nobody can swap hands with you.'],
    ['guru', 'Online Guru', 1, 'turn', 'Play a run of numbers going up or down, in any suits and with duplicates. They have no effect. A final 2, 3 or 9 has no effect either.'],
    ['phantom', 'Phantom Hands', 0, 'turn', 'Lay a card face down in front of you, or take it back. You can win without it.'],
    ['safe', 'Safe Browsing', 1, 'turn', 'Nothing can touch you until your next turn.'],
    ['guide', 'Tour Guide', 0, 'none', 'Choose one of three game modes for each game. Choose between four augments.'],
    ['visionary', 'Visionary', 0, 'none', 'Draw up to three cards a turn, from the draw pile or the discard pile.'],
    // New ones go at the end of their list: the place is the number in their id, which players have saved.
    ['stakes', 'High Stakes', 0, 'none', 'Instead of starting a duel, everybody shows a card from the draw pile. The lowest number is eliminated, and that can be you. If several are lowest, they draw again.'],
    ['accountability', 'Accountability', 0, 'none', 'In a duel, two 11s of the same suit let you leave it: choose who takes your place and your remaining turns.'],
  ]),
];
const BY = {}; for (const a of AUGS) BY[a.id] = BY[a.key] = a;
const GAMBIT = { gambit1: 1, gambit2: 2, gambit3: 3 };

/* The game modes Tour Guide and Game Changer can bring. Arena is only for whole
   games, so Game Changer does not bring it. Team Deathmatch changes who plays against whom or what winning means, so they need games of their own. */
const EXTRAS = {
  airstrike: { name: 'Airstrike', text: 'Hold at most 15 cards. A 3 now makes the next player pick up the discard pile. 3s can be chained.' },
  random: { name: 'All Random Mayhem', text: 'Everyone gets new random augments, as many as they had.' },
  banking: { name: 'Banking War', text: 'Everyone has 4 cards aside. A 1 can swap them for your hand, two 1s replace them all.' },
  domination: { name: 'Domination', text: 'When you swap hands, you keep half of the hand you give away, and choose which.' },
  colosseum: { name: 'Colosseum', text: 'Two cards from the draw pile are discarded at the start of every turn. When it is empty, the final duel starts. There, whoever has no cards left is eliminated, and the last one with cards wins.' },
  betrayer: { name: 'Betrayer', text: 'A 0 replaces no cards. Take an opponent\u2019s last card and they are eliminated.' },
  reload: { name: 'Reload', text: 'A 2: discard your hand, take an opponent\u2019s, and they draw eight. When the draw pile is empty, the final duel starts.' },
  armsrace: { name: 'Arms Race', text: 'A 7 makes the next player discard two cards. Whoever has none left is eliminated.' },
  doubledown: { name: 'Double Down', text: 'When you swap hands, discard half of the hand you give away.' },
  arena: { name: 'Arena', need: 3, text: 'Whoever plays the first cards duels anyone they like. The winner of a duel duels someone new, until one player is left.' },
};
const WINS = 2, TWOS = ['domination', 'reload', 'doubledown'];      // what a 2, or a swap, does: one of them at a time

class Mayhem extends Game {
  /* options.augs: [[ids kept so far]] per player. options.pool(i): ids to be offered from, or nothing for all.
     options.drawn: this time the augments are drawn at random instead of chosen.
     options.aram: nobody chooses at all, everyone gets three at random.
     options.trial: {ids, foes}: a test. You have these, and the others nothing, or as many at random. */
  constructor(players, options = {}) {
    super(players, options);
    this.base = this.rules;
    this.pool = options.pool || (() => null);
    this.drawnAugs = !!options.drawn; this.aram = !!options.aram; this.trial = options.trial || null;
    this.players.forEach((p, i) => { p.augs = (options.augs?.[i] || []).map(id => this.fresh(id)); p.turns = 0; p.last = null; });
    this.modes = [];          // {id, by, tour, undo}: by = until that player's next turn
    this.emp = this.nofx = this.held = null; this.bombs = []; this.loans = [];
  }
  fresh(id) { const a = BY[id]; return { id: a.id, key: a.key, max: a.uses, left: a.uses }; }
  own(p, key) { return p.augs?.find(a => a.key === key); }
  /* No last card is certain (lastMove) while a mode runs, or an augment is ready that gives another turn or saves someone. */
  sure(type, p) {
    return !this.modes.length && !this.quick && !this.loans.length && !this.players.some(x => x.extra || x.immune || x.status === 'active' && (x !== p && this.has(x, 'fomo') || ['aid', 'grip', 'timeloop', 'letter'].some(k => this.ready(x, k)))) && !(p && ['quick', 'exit', 'guide', 'momentum', 'highway'].some(k => this.ready(p, k)));
  }
  has(p, key) { return !this.emp && !!this.own(p, key); }
  ready(p, key) { const a = !this.emp && this.own(p, key); return a && (!a.max || a.left > 0) ? a : null; }
  isSafe(p) { return !!p.safe && !this.emp || !!p.immune; }
  shieldOf(p) { return BY[p.safe === 'cloak' ? 'cloak' : 'safe'].id; }      // what keeps them safe: Safe Browsing, or a 9 with Cloaking Device
  modeOn(id) { return this.modes.some(m => m.id === id); }
  /* Extra game modes that can start now, with n players. */
  extras(n) { return Object.keys(EXTRAS).filter(id => !this.modeOn(id) && !(EXTRAS[id].need > n) && !(id === 'airstrike' && this.base.strike) && !(T.MODES[id] && Object.keys(T.MODES[id].rules).every(k => this.base[k] && k !== 'maxHand' || k === 'maxHand')) && !(TWOS.includes(id) && (this.base.halves || this.base.reload || this.base.double || this.modes.some(m => TWOS.includes(m.id))))); }

  /* ---------- before the cards are dealt ---------- */
  legal() { return true; }
  shot(list, n) { return this.shuffle([...list]).slice(0, n); }
  offer(p) {
    const mine = p.augs.map(a => a.id), free = AUGS.map(a => a.id).filter(id => !mine.includes(id) && this.legal(id));
    if (this.drawnAugs) return [{ id: this.shot(free, 1)[0] }];
    const n = this.own(p, 'guide') ? 4 : 3, pool = this.pool(p.i);
    if (!pool) {          // computer players: mostly green, seldom red
      const got = [];
      while (got.length < n) {
        const x = this.random(), r = x < .55 ? 'green' : x < .87 ? 'blue' : 'red', list = free.filter(id => id.startsWith(r) && !got.includes(id));
        got.push((list.length ? this.shot(list, 1) : this.shot(free.filter(id => !got.includes(id)), 1))[0]);
      }
      return got.map(id => ({ id }));
    }
    const got = this.shot(pool.filter(id => free.includes(id)), n).map(id => ({ id }));
    if (got.length) return got;      // only what they own, also when that is fewer than three
    // Nothing of their own left to choose: borrow green ones for this match.
    const rest = this.shuffle(free.filter(id => !pool.includes(id))).sort((a, b) => !b.startsWith('red') - !a.startsWith('red') || !b.startsWith('blue') - !a.startsWith('blue'));
    while (got.length < n && rest.length) got.push({ id: rest.shift(), loan: true });
    return got;
  }
  async setup() {
    if (this.trial) await this.setupTrial(); else if (this.aram) await this.setupRandom(); else await this.setupChosen();
    for (const p of this.players) if (this.has(p, 'guide')) {
      const list = this.shot(this.extras(this.players.length), 3);
      if (!list.length) break;
      await this.spark(p, 'guide');
      const id = await p.agent.mode(this, p, list);
      await this.startMode(list.includes(id) ? id : list[0]);
    }
  }
  async setupTrial() {
    const { ids, foes } = this.trial, plain = AUGS.filter(a => !GAMBIT[a.key] && this.legal(a.id)).map(a => a.id), mine = ids.filter(id => !GAMBIT[BY[id].key]);
    for (const id of ids) if (GAMBIT[BY[id].key]) mine.push(...this.shot(plain.filter(x => !mine.includes(x) && !ids.includes(x)), GAMBIT[BY[id].key]));
    this.players.forEach((p, i) => { p.augs = (i ? foes ? this.shot(plain, Math.max(1, ids.length)) : [] : mine).map(id => this.fresh(id)); });
    await this.emit('trial', {});
  }
  /* ARAM: three for everyone, out of all there are. The Gambits stay out, as they only turn into other ones. */
  async setupRandom() {
    const free = AUGS.filter(a => !GAMBIT[a.key] && this.legal(a.id)).map(a => a.id);
    for (const p of this.players) p.offer = this.shot(free, 3).map(id => ({ id }));
    await this.emit('offers', {});
    for (const p of this.players) p.augs = p.offer.map(o => this.fresh(o.id));
    await this.emit('reveal', { chosen: [], gained: this.players.map(p => p.offer.map(o => o.id)) });
  }
  async setupChosen() {
    for (const p of this.players) p.offer = this.offer(p);
    await this.emit('offers', {});
    const chosen = await Promise.all(this.players.map(async p => {
      let id = await p.agent.choose(this, p, p.offer);
      if (!p.offer.some(o => o.id === id)) id = p.offer[0].id;
      p.chosen = id;
      await this.emit('chosen', { p: p.i });
      return id;
    }));
    const gained = this.players.map((p, i) => {
      const n = GAMBIT[BY[chosen[i]].key], mine = [chosen[i], ...p.augs.map(a => a.id)];
      const got = n ? this.shot(AUGS.filter(a => !GAMBIT[a.key] && !mine.includes(a.id) && this.legal(a.id)).map(a => a.id), n) : [];
      p.augs.push(...(n ? got : [chosen[i]]).map(id => this.fresh(id)));
      return got;
    });
    await this.emit('reveal', { chosen, gained });
  }
  handSize(p) { return this.own(p, 'minimal') ? Math.min(5, super.handSize(p)) : this.own(p, 'capitalist') ? 10 : super.handSize(p); }

  /* ---------- game modes on top ---------- */
  async startMode(id, by = null) {
    if (this.modeOn(id)) return;
    const m = { id, by, tour: by === null };      // tour: for the whole game, from Tour Guide
    this.modes.push(m);
    this.setRules();
    if (id === 'random') {
      const old = this.players.map(p => p.augs);
      if (by !== null) m.undo = () => this.players.forEach((p, i) => { p.augs = old[i]; });
      for (const p of this.players) p.augs = this.shot(AUGS.filter(a => !GAMBIT[a.key] && a.key !== 'guide' && this.legal(a.id)).map(a => a.id), p.augs.length).map(x => this.fresh(x));
    }
    await this.emit('mode', { id, by });
    if (id === 'random') await this.orphans();
    if (id === 'banking') await this.newBanks();
  }
  /* Trinity All Star: the hand that was put down comes back, and the cards held meanwhile are discarded. Also when the augment goes away. */
  async swapBack(p) {
    if (p.hand.length) await this.toDiscard(p, [...p.hand], 'nine');
    const n = p.reserve.length;
    p.hand.push(...p.reserve); p.reserve = null;
    await this.emit('aside', { what: 'reserveBack', p: p.i, n });
    await this.checkLimit(p);
  }
  async orphans() { for (const p of this.alive()) if (p.reserve && !this.own(p, 'allstar')) await this.swapBack(p); }
  async endMode(m) {
    this.modes.splice(this.modes.indexOf(m), 1);
    this.setRules();
    if (m.undo) { m.undo(); await this.orphans(); }
    if (m.id === 'airstrike') this.strike = null;
    if (m.id === 'banking') for (const p of this.players) if (p.bank) { this.draw.unshift(...p.bank); p.bank = null; }
    await this.emit('modeOver', { id: m.id });
  }
  setRules() {
    const on = id => this.modeOn(id);
    const more = this.modes.filter(m => m.id !== 'domination').map(m => T.MODES[m.id]?.rules || {});
    this.rules = Object.assign({}, this.base, ...more, { maxHand: Math.min(this.base.maxHand, on('airstrike') ? 15 : Infinity) });
  }
  async newBanks() {
    for (const p of this.players) if (p.bank) this.discard.push(...p.bank.splice(0));
    for (const p of this.alive()) p.bank = this.take(4);
    this.reshuffled = false;
    await this.emit('aside', { what: 'bank' });
  }
  limitOf(p) { const max = this.rules.maxHand; return max < Infinity && this.has(p, 'capitalist') ? 25 : max; }

  /* ---------- the opening ---------- */
  racers() { const f = this.players.filter(p => this.has(p, 'first')); return f.length ? f : this.players; }
  /* First Strike has no race to win: the first play can be any number, on either pile, and the card of the round can be drawn before it. */
  canOpen(p, cards, k) { return super.canOpen(p, cards, k) || this.has(p, 'first') && cards.length > 0 && cards.every(c => p.hand.includes(c) && c.n === cards[0].n); }
  mayEarly(p) { return this.has(p, 'first') && (p.early || 0) < this.drawLimit(p) && p.hand.length < this.limitOf(p); }
  canOpenAny(p) { return p.hand.some(c => this.piles.some((_, k) => this.canOpen(p, [c], k))); }
  async opened(p) {
    await super.opened(p);
    await this.spin(p);      // the opening card is their first turn
  }
  /* Lucky Wheel: it starts by itself on your first turn and runs once per game. */
  async spin(p) {
    if (p.status !== 'active' || !this.has(p, 'wheel') || !p.wheel && p.spun) return;
    p.spun = true; p.wheel = (p.wheel || 0) + 1;
    await this.emit('wheel', { p: p.i, round: p.wheel });
    if (p.wheel < 5) await this.drawCards(p, 4, 'wheel');
  }

  /* ---------- a turn ---------- */
  startTurnState() { this.back = !!this.kept; super.startTurnState(); this.quick = this.rest = 0; this.moment = false; this.tries = 0; }
  async refreshTurn(p) {
    p.turns++;
    const shield = this.shieldOf(p);
    if (this.emp?.by === p.i) { this.emp = null; await this.emit('empOver', {}); }
    if (this.nofx?.by === p.i) { this.nofx = null; await this.emit('powerOver', {}); }
    for (const m of [...this.modes]) if (m.by === p.i) await this.endMode(m);
    this.guarded = !!p.safe && !this.emp;
    if (p.safe) {
      p.safe = false;
      if (this.due && !this.emp) { await this.fizzle(() => this.emit('block', { p: p.i, id: shield })); await this.settleOut(p, false); }
    }
  }
  async turnBegins(p) {
    await this.sweep();      // the augments may work again since the last turn
    await this.tick(p, this.guarded);
    if (this.over || p.status !== 'active') return;
    await this.pulse();
    await this.dig(p);
    await this.spin(p);
    if (p.hand.length) await this.payLoan(p);      // with their own cards back they can answer a chain
    await this.settleOut(p, false);
  }
  async pulse() {
    for (const p of this.alive()) for (let id; !this.over && (id = p.agent.whenever?.(this, p));) if (!await this.useAug(p, id, true)) break;
  }
  /* Complaint Letter: a 10 that comes into this hand goes straight to the discard pile, before anything else is counted: also before the hand limit. */
  async shed(p) {
    const tens = p.status === 'active' && this.has(p, 'letter') ? p.hand.filter(c => c.n === 10) : [];
    if (!tens.length) return;
    await this.spark(p, 'letter');
    await this.toDiscard(p, tens, 'letter');
  }
  async sweep() { for (const p of this.alive()) if (!this.over) await this.shed(p); }
  async checkLimit(p, ...rest) { await this.shed(p); return super.checkLimit(p, ...rest); }
  async card3(p) { await super.card3(p); await this.shed(p); }
  /* The 10s that were dealt go before the race. Nobody starts with an empty hand. */
  async opening() {
    await this.sweep();
    for (const p of this.players) for (let k = 0; k < 12 && !p.hand.length; k++) await this.drawCards(p, 1, 'refill');
    return super.opening();
  }
  drawLimit(p) { return this.has(p, 'visionary') ? 3 : super.drawLimit(p); }
  forced(p, n) { return this.has(p, 'escape') ? Math.floor(n / 2) : n; }
  penalty(p) { return this.forced(p, this.pending); }
  quad(p) { return this.has(p, 'exodia') ? 3 : 4; }

  /* from: 'discard' with Visionary. */
  async drawCards(p, count, why, from) {
    const cards = from === 'discard' && this.has(p, 'visionary') && this.discard.length && !this.strike ? [this.discard.pop()] : this.take(count);
    p.hand.push(...cards);
    await this.tellShuffled();
    await this.emit('draw', { p: p.i, cards, why });
    await this.checkLimit(p);
    return cards;
  }
  /* Consumer Loan. The cards laid aside belong to a hand, and that hand counts as empty meanwhile: `by` laid them aside, `at` holds that
     hand now, which is somebody else after a swap. On the next turn of `by` it ends. Nobody goes out in the meantime. */
  loansAt(i) { return this.loans.flatMap(l => (l.at === i ? l.cards : [])); }
  dropLoans(i) { const c = this.loansAt(i); this.loans = this.loans.filter(l => l.at !== i); return c; }
  empty(p) { return !p.hand.length && !this.loans.some(l => l.at === p.i); }
  swapped(p, t, half) { for (const l of this.loans) if (l.at === t.i) l.at = p.i; else if (l.at === p.i && !half) l.at = t.i; }
  async chainOver(p) { await this.payLoan(p); }
  async payLoan(p) {
    const l = this.loans.find(x => x.by === p.i);
    if (!l || p.status !== 'active') return;
    if (l.at !== p.i || p.hand.length) { await this.repay(l); return this.over || this.settleOut(p, false); }
    await this.emit('loanOver', { p: p.i, cards: [...l.cards] });
    if (this.rules.royale || this.standing) await this.eliminate(p, { dry: true }); else await this.finish(p, false);
  }
  async repay(l) {
    const x = this.players[l.at];
    this.loans = this.loans.filter(o => o !== l);
    x.hand.push(...l.cards);
    await this.emit('aside', { what: 'loanIn', p: x.i, by: l.by, n: l.cards.length });
    await this.checkLimit(x);
  }
  async wrapUp(p) {
    if (this.quick && --this.quick === 0 && p.status === 'active') await this.drawCards(p, this.rest, 'quick');
    if (this.laid >= 3 && !this.moment && p.status === 'active' && p.hand.length && this.has(p, 'momentum')) {
      this.moment = true;
      await this.spark(p, 'momentum');
      await this.toDiscard(p, await this.pickCards(p, { why: 'momentum', min: 1 }), 'five');
      await this.settleOut(p, true);
    }
    await this.watch();
    for (let id; !this.over && p.status === 'active' && !this.turnEnded && (id = p.agent.queued?.(this, p));) if (!await this.useAug(p, id)) break;
  }
  /* Shell Game and Fear of Missing Out: somebody has just come down to one card. */
  async watch() {
    for (let k = 0; k < 12 && !this.over; k++) {
      const p = this.alive().find(x => x.hand.length === 1 && x.last !== 1);
      for (const x of this.players) x.last = x === p || x.last === 1 && x.hand.length === 1 ? 1 : x.hand.length === 1 ? 0 : x.hand.length;
      if (!p) return;
      if (this.has(p, 'shell')) {
        await this.spark(p, 'shell');
        await this.drawCards(p, 2, 'shell');
        if (p.status === 'active' && p.hand.length > 1) {
          const keep = await this.pickCards(p, { why: 'keep', min: 1 });
          await this.toDiscard(p, p.hand.filter(c => !keep.includes(c)), 'choice');
        }
      }
      for (const q of this.alive()) if (q !== p && q.hand.length > 1 && this.has(q, 'fomo')) {
        await this.spark(q, 'fomo');
        const keep = await this.pickCards(q, { why: 'keep', min: 1 });
        await this.toDiscard(q, q.hand.filter(c => !keep.includes(c)), 'choice');
      }
    }
  }

  async turnEnds(p) {
    if (this.quick) { this.quick = 0; if (p.status === 'active') await this.drawCards(p, this.rest, 'quick'); }
    if (p.status === 'active' && p.wheel >= 5 && this.has(p, 'wheel')) {
      p.wheel = 0;
      await this.emit('wheelEnd', { p: p.i, won: p.hand.length <= 7 });
      if (p.hand.length <= 7) await this.finish(p, true); else await this.eliminate(p);
      if (this.over) return true;
    }
    this.wander();
    if (this.held) { const h = this.held; this.held = null; this.pending += h.pending; this.strike ||= h.strike; this.skip += h.skip; }
    if (p.extra && p.status === 'active' && p.hand.length && !this.turnEnded) {
      // What this turn sent on waits for the next player until the second one is over.
      p.extra = false;
      this.held = { pending: this.pending, strike: this.strike, skip: this.skip };
      this.pending = this.skip = 0; this.strike = null;
      this.turn = p.i; this.kept = false;
      await this.emit('extraTurn', { p: p.i });
      return true;
    }
    return false;
  }
  /* Roulette: one more turn begins, and it is this player's. The last one is over before they can do anything. The turn it was used in
     does not count, and neither does a skip: not for whoever is skipped, and not when skipping everyone brings the turn straight back. guarded: Safe Browsing has kept them safe until now. */
  async tick(p, guarded = false) {
    if (!this.bombs.length || this.emp || this.back) return;
    guarded ||= this.isSafe(p);
    // Every countdown runs by itself, whoever started it may be gone. Two can end on the same turn: whoever is out already is not hit again.
    const over = this.bombs.filter(b => !--b.left); this.bombs = this.bombs.filter(b => b.left > 0);
    for (const b of this.bombs) await this.emit('tick', { id: b.id, left: b.left, p: p.i, guarded });
    for (const b of over) {
      const gone = this.over || p.status !== 'active';
      await this.emit('tick', { id: b.id, left: 0, p: p.i, guarded, gone });
      if (gone) continue;
      if (guarded) await this.emit('block', { p: p.i, id: BY.roulette.id }); else await this.eliminate(p);
    }
  }

  /* ---------- skipping ---------- */
  unskippable(t) { return this.has(t, 'immovable'); }
  /* One against one in a duel an 8 starts your turn again because the others are skipped. Somebody there who cannot be skipped gets their turn:
     all your 8s at once leave your hand, but one at a time you are stopped after the first. */
  async card8(p, count) {
    const t = this.single && this.opponents(p.i).find(x => this.unskippable(x));      // in a duel only the other duellist counts, not those who sit it out
    if (!t) return super.card8(p, count);
    await this.emit('block', { p: t.i, id: BY.immovable.id });
  }
  async maySkip(p, who) {
    for (const [k, i] of who.entries()) {
      const t = this.players[i];
      if (this.has(t, 'immovable')) { await this.emit('block', { p: t.i, id: BY.immovable.id }); return k; }
      if (await this.blocks(t, p, 'skip')) return this.nofx ? 0 : k;
    }
    return who.length;
  }
  async wasSkipped(p, who) {
    for (const i of who) {
      const t = this.players[i];
      if (t !== p && t.status === 'active' && this.has(p, 'simon')) await this.simon(p, t);
      if (this.over) return;
    }
  }
  async simon(p, t, n = 1) {
    await this.spark(p, 'simon');
    n = this.forced(t, n);
    if (n) await this.drawCards(t, n, 'simon');
  }

  /* ---------- what cards do ---------- */
  /* Online Guru: a run does nothing, and neither do your very last cards if they would keep you from winning: a 2, a 3 or a 9. */
  quiet(p, cards) { return p.guru && (cards.some(c => c.n !== cards[0].n) || !this.due && !this.rules.royale && [2, 3, 9].includes(cards[0].n) && cards.length === p.hand.length + (p.hand.includes(cards[0]) ? 0 : cards.length) && this.lastPlay(p)) ? 'run' : this.nofx ? 'off' : false; }
  twin(p, cards, use) {
    if (!p.clone || cards.length !== 1 || this.nofx) return false;
    if (use) p.clone = false;
    return true;
  }
  /* A run of numbers for Online Guru: one step at a time, in the direction it starts, with as many of each number as you like. */
  run_(cards) {
    if (cards.length < 2) return null;
    const s = [...cards].sort((a, b) => a.n - b.n);
    if (!s.every((c, i) => !i || c.n - s[i - 1].n < 2) || s[0].n === s[s.length - 1].n) return null;
    // It starts at whichever end fits: by colour, by number, or one step from the top card.
    const top = this.top().n, near = c => this.fits(c) || Math.abs(c.n - top) === 1;
    for (const end of [s, [...s].reverse()]) { const first = end.find(c => c.n === end[0].n && near(c)); if (first) return [first, ...end.filter(c => c !== first)]; }
    return null;
  }
  arrange(p, cards) {
    if (p.guru && cards.length > 1 && cards.every(c => p.hand.includes(c)) && cards.some(c => c.n !== cards[0].n)) {
      if (this.due) { this.why = 'Settle the penalty first.'; return null; }
      const run = this.run_(cards);
      if (!run) this.why = 'A run goes one number at a time, from a card that fits or is one step from the top card.';
      return run;
    }
    return super.arrange(p, cards);
  }
  async play(p, cards, opening, settled) {
    const run = this.quiet(p, cards) === 'run';
    await super.play(p, cards, opening, settled);
    if (run) p.guru = false;
  }
  targets(i) { return this.opponents(i).filter(p => !this.isSafe(p)); }
  victims(p) { return super.victims(p).filter(x => !this.isSafe(x)); }
  swappable(i, given) { return super.swappable(i, given).filter(p => !this.has(p, 'nohablo') && !this.isSafe(p)); }
  pairOf(p, all) { return this.has(p, 'challenger') ? all.length > 1 : super.pairOf(p, all); }
  async chained(p) {
    if (!this.due) return;
    if (this.has(p, 'revenge')) {
      await this.spark(p, 'revenge');
      this.dir *= -1;
      if (this.duel?.final) this.duel.flipped = !this.duel.flipped;
      await this.emit('reverse', { times: 1 });
    }
    if (this.has(p, 'double') && this.pending) { await this.spark(p, 'double'); this.pending *= 2; }
    if (this.pending) await this.emit('chain', { p: p.i, pending: this.pending });
  }
  /* Does this player stop what is coming? One-time Rewind ignores it. Power Switch turns every card effect off from here on, so whoever
     asks this in a loop has to look at nofx: the rest of the cards do nothing either. */
  async blocks(t, p, what) {
    if (this.isSafe(t)) { await this.emit('block', { p: t.i, id: this.shieldOf(t) }); return true; }
    const own = ['rewind', 'power'].filter(k => this.ready(t, k) && !(k === 'power' && this.nofx)); if (!own.length) return false;
    const got = await t.agent.react(this, t, { by: p.i, what, own }), key = got === true ? own[0] : own.includes(got) ? got : null;
    if (!key) return false;
    if (key === 'power') await this.use_power(t, () => this.spend(t, key)); else await this.spend(t, key);
    return true;
  }
  /* Snake Oil: whoever is hit chooses the card. Robin Hood: it can go to someone else. */
  async lose(t, card, p) {
    if (this.has(t, 'snake')) { await this.spark(t, 'snake'); [card] = await this.pickCards(t, { why: 'snake', min: 1 }); }
    const others = this.has(p, 'robin') ? this.targets(p.i).filter(x => x !== t) : [];
    const to = others.length ? await p.agent.target(this, p, { reason: 'robin', left: 1, total: 1, options: others, cancel: true }) : null;
    if (!others.includes(to)) return super.lose(t, card, p);
    await this.spark(p, 'robin');
    await this.give(t, to, [card], p);
  }
  async give(from, to, cards, whose = from) {      // whose: who decided it
    for (const c of cards) from.hand.splice(from.hand.indexOf(c), 1);
    to.hand.push(...cards);
    await this.emit('give', { from: from.i, to: to.i, cards });
    await this.checkLimit(to, undefined, whose.i);
  }
  /* The ones that work by themselves show themselves when they do. */
  async card0(p, ...rest) {
    const suits = this.turnSuits[0].size;
    if (suits >= this.quad(p)) { if (suits < 4) await this.spark(p, 'exodia'); } else if (this.has(p, 'zeroSelf') && p.hand.length) await this.spark(p, 'zeroSelf');
    return super.card0(p, ...rest);
  }
  /* Extended Mag: two cards for each 6. With Acceleration too, there is no draw to add to. */
  async card6(p, count) {
    const suits = this.turnSuits[6].size;
    if (suits >= this.quad(p)) { if (suits < 4) await this.spark(p, 'exodia'); } else if (this.has(p, 'noDraw')) await this.spark(p, 'noDraw'); else if (this.has(p, 'extmag')) { await this.spark(p, 'extmag'); count *= 2; }
    return super.card6(p, count);
  }
  /* A 2 with nobody to swap with but someone who can not be swapped with. */
  async card2(p, ...rest) {
    const no = !this.swappable(p.i).length && super.swappable(p.i).find(x => this.has(x, 'nohablo'));
    if (no) await this.spark(no, 'nohablo');
    return super.card2(p, ...rest);
  }
  async takePenalty(p, ...rest) {
    if (this.pending && this.has(p, 'escape')) await this.spark(p, 'escape');
    return super.takePenalty(p, ...rest);
  }
  /* Highway: three 1s or more. Instead of going to the other pile, the one in play and the discard pile change places, both in the order they lie
     in, and the player goes on from the card that is now on top. It counts as a new pile, as with Circular Economy, so a colour lock is gone. */
  async card1(p, count) {
    if (count >= 3 && p.hand.length && this.discard.length && !this.held?.strike && this.has(p, 'highway')) {
      await this.spark(p, 'highway');
      const pile = this.pile();
      [pile.cards, this.discard] = [this.discard, pile.cards];
      const top = this.top(pile);
      pile.color = T.isWild(top) ? null : top.s; pile.fresh = true;
      this.lock = null;
      this.again = true;
      await this.emit('highway', { p: p.i });
      if (this.modeOn('banking')) await this.newBanks();
      return;
    }
    await super.card1(p, count);
    if (!this.modeOn('banking') || !p.hand.length) return;
    if (count > 1) return this.newBanks();
    if (!p.bank?.length || await p.agent.ask(this, p, { what: 'bank', options: ['swap', 'keep'], n: p.bank.length }) !== 'swap') return;
    [p.hand, p.bank] = [p.bank, p.hand];
    await this.emit('aside', { what: 'swap', p: p.i });
    await this.checkLimit(p);
  }
  halving() { return super.halving() || this.modeOn('domination'); }
  renewable(p) { return [...super.renewable(p).filter(x => !this.isSafe(x)), ...(this.has(p, 'grip') ? this.players.filter(x => x.status !== 'active' && !x.immune) : [])]; }
  async card9(p, count) {
    await this.nines(p, count);
    if (this.over || p.status !== 'active' || !this.has(p, 'cloak')) return;
    await this.spark(p, 'cloak');
    p.safe = 'cloak';
    await this.emit('safe', { p: p.i });
  }
  async nines(p, count) {
    if (count === 1) return this.renew(p, p);
    const pairs = Math.floor(count / 2);
    for (let k = 0; k < pairs; k++) {
      const t = await this.pickTarget(p, 'redraw', pairs - k, pairs, this.renewable(p));
      if (t) { await this.renew(t, p); await this.fell(t, p); }
      if (this.nofx || this.over) break;
    }
  }
  /* A new hand by a 9 from player p. Interest: the old one stays (for yourself you may choose). */
  async renew(t, p) {
    if (this.dry() && (!this.standing || t.status !== 'active')) return this.emit('dry', { p: t.i });
    const own = t === p;
    if (!own && t.status === 'active' && await this.blocks(t, p, 'redraw')) return;
    if (t.status !== 'active') await this.revive(t, p);
    const quick = own && this.has(p, 'quick'), lottery = this.has(p, 'lottery');
    const keep = this.has(p, 'interest') && t.hand.length > 0 && (!own || await p.agent.ask(this, p, { what: 'interest', options: ['discard', 'keep'], n: t.hand.length }) === 'keep');
    if (keep) await this.spark(p, 'interest');
    for (const key of ['lottery', 'quick']) if (key === 'quick' ? quick : lottery) await this.spark(p, key);
    if (!keep) await this.toDiscard(t, [...t.hand], 'nine');
    let n = HAND;
    if (lottery) {
      const [card] = this.take(1);
      this.reshuffled = false;
      if (!card) return;
      this.discard.push(card); n = card.n;
      await this.emit('turned', { p: t.i, card, half: quick && n > 1 ? Math.ceil(n / 2) : 0 });
    }
    if (this.dry()) return;      // Colosseum: nothing comes in its place
    if (!quick) { if (n) await this.drawCards(t, n, 'nine'); return; }
    // Quick Draw: half of the cards now (the bigger half), another play, and then the rest. With Lottery Winner that is half of the number on
    // its card, otherwise of eight. Cards still to come from a 9 before this one are drawn now.
    const now = Math.ceil(n / 2), late = this.quick ? this.rest : 0; this.quick = this.rest = 0;
    if (now) await this.drawCards(t, now, 'nine');
    if (late && t.status === 'active') await this.drawCards(t, late, 'quick');
    if (t.status !== 'active' || !t.hand.length) return;      // a 0 leaves nothing to play
    this.again = true; this.rest = n - now;
    if (this.rest) this.quick = 2;      // nothing more to come: then an empty hand is the end, as always
  }
  async revive(t, p) {
    this.finished = this.finished.filter(x => x !== t);
    this.eliminated = this.eliminated.filter(x => x !== t);
    const own = t.felled === p.i;      // the very player who eliminated them
    t.status = 'active'; t.last = null; t.led = false; t.cut = t.felled = null;
    await this.spark(p, 'grip');
    // Back at the table: the final duel is called off, and the game goes on as normal. The next player who leaves starts a new one.
    const stop = !!(this.duel?.final || this.paused);
    if (this.duel?.final) this.duel = null;
    this.paused = null; this.sands = false;
    this.past = new Set([...this.finished, ...this.eliminated].map(x => x.i));
    await this.emit('revive', { p: t.i, by: p.i, stop, own });
  }
  async card11(p, count, cards, chained) {
    if (count >= 3 && this.has(p, 'changer') && p.hand.length) {
      const list = this.extras(this.alive().length).filter(id => id !== 'arena');
      if (list.length) { await this.spark(p, 'changer'); await this.startMode(this.shot(list, 1)[0], p.i); }
    }
    await super.card11(p, count, cards, chained);
  }
  /* High Stakes: instead of a duel everybody still in shows a card, and the lowest number is out. Those who tie for lowest show another.
     The cards go to the discard pile and never into a hand. Who is safe, or ignores it with One-time Rewind, shows none. With Power Switch nobody does. */
  async staked(p) {
    if (!this.has(p, 'stakes')) return false;
    await this.spark(p, 'stakes');
    this.turnEnded = true;      // like the start of a duel
    let low = [];
    for (let k = 0; k < this.players.length; k++) { const x = this.players[(p.i + k) % this.players.length]; if (x.status === 'active' && (x === p || !await this.blocks(x, p, 'stakes'))) low.push(x); if (this.nofx) return true; }
    if (low.length < 2) return true;
    for (let round = 1; low.length > 1 && round < 50; round++) {
      const shown = [];
      for (const x of low) { const [card] = this.take(1); if (card) shown.push({ p: x.i, card }); }
      const least = Math.min(...shown.map(s => s.card.n));
      this.discard.push(...shown.map(s => s.card));
      await this.tellShuffled();
      if (shown.length < low.length) return true;      // not enough cards for everybody: nobody is out
      low = shown.filter(s => s.card.n === least).map(s => this.players[s.p]);
      await this.emit('stakes', { p: p.i, shown, low: low.map(x => x.i), round });
    }
    if (low.length === 1) await this.eliminate(low[0], { felled: p.i });
    if (!this.over && p.status === 'active') await this.duelBegun(p);
    return true;
  }
  /* Accountability: only in a duel between two that is already on, and never in the final duel. Whoever is safe can not be sent in. */
  standIns(p) { return this.duel && !this.duel.final && this.has(p, 'accountability') ? this.alive().filter(x => x.i !== this.duel.a && x.i !== this.duel.b && !this.isSafe(x)) : []; }
  async tookOver(p) { await this.spark(p, 'accountability'); }
  async duelBegun(p) {
    if (!this.has(p, 'challenger') || p.hand.length <= 3) return;
    await this.spark(p, 'challenger');
    const keep = await this.pickCards(p, { why: 'keep', min: 3 });
    await this.toDiscard(p, p.hand.filter(c => !keep.includes(c)), 'choice');
  }

  /* ---------- leaving the game ---------- */
  aside(p) { const c = [...this.dropLoans(p.i), ...(p.bank || []), ...(p.phantom ? [p.phantom] : []), ...(p.reserve || [])]; p.bank = p.phantom = p.reserve = null; return c; }
  /* Between the two halves of a Quick Draw an empty hand is not the end: more cards are on their way. */
  lastPlay(p) { return !(this.quick && this.players[this.turn] === p) && !this.loansAt(p.i).length; }
  async settleOut(current, turnIsOver) {
    const q = this.players[this.turn];
    if (this.quick && q.status === 'active' && !q.hand.length) { this.quick = 0; await this.drawCards(q, this.rest, 'quick'); }
    await this.sweep();
    return super.settleOut(current, turnIsOver);
  }
  clear(p) { Object.assign(p, { safe: false, clone: false, guru: false, extra: false, wheel: 0 }); this.draw.unshift(...this.aside(p)); }
  dropLock(p) {
    super.dropLock(p);
    if (this.emp?.by === p.i) this.emp = null;
    if (this.nofx?.by === p.i) this.nofx = null;
    for (const m of [...this.modes]) if (m.by === p.i) { m.by = null; this.stale = [...(this.stale || []), m]; }
  }
  async tidy() {
    for (const l of [...this.loans]) if (!this.over && this.loans.includes(l) && this.players[l.by].status !== 'active') await this.repay(l);      // whoever laid them aside has left: nobody's turn to wait for
    for (const m of (this.stale || []).splice(0)) if (this.modes.includes(m)) await this.endMode(m);
  }
  async finish(p, turnIsOver) { this.clear(p); await super.finish(p, turnIsOver); await this.tidy(); }
  /* First Aid Kit: a new hand of 4 instead. Saved in the middle of a duel (four 0s, too many cards, their own last card), they fight on
     with the rounds that are left; only a duel that is already lost is over all the same. */
  async eliminate(p, o = {}) {
    if (p.status !== 'active') return;
    const d = this.duel, inDuel = d && !d.final && (d.a === p.i || d.b === p.i);
    const w = inDuel ? this.players[d.a === p.i ? d.b : d.a] : this.victor != null ? this.players[this.victor] : null;
    this.victor = null;
    if (this.ready(p, 'aid')) {
      const old = [...p.hand.splice(0), ...this.dropLoans(p.i), ...(p.reserve || [])]; p.reserve = null;
      this.draw.unshift(...old);
      this.shuffle(this.draw);
      p.last = p.cut = null;
      await this.emit('aidKit', { p: p.i, cards: old, zeros: !!o.zeros, burst: !!o.burst, dry: !!o.dry, felled: o.felled });
      await this.spend(p, 'aid');
      await this.drawCards(p, 4, 'aid');
      if (inDuel) return this.tidy();
      await this.conquer(w);
      if (this.paused || [...this.finished, ...this.eliminated].some(x => !this.past.has(x.i))) await this.startFinal(true);
      return this.tidy();
    }
    if (inDuel) this.resume = w.i;
    this.clear(p);
    p.status = 'eliminated'; p.felled = o.felled ?? null;
    this.eliminated.push(p);
    this.dropLock(p);
    this.out = this.out.filter(x => x !== p);
    const all = p.hand.splice(0), cards = [...all], loot = this.loot(p, cards, o.felled);
    if (this.standing) this.discard.push(...cards); else if (o.burst) this.draw.unshift(...this.shuffle([...cards])); else { this.draw.push(...cards); this.shuffle(this.draw); }
    await this.emit('eliminate', { p: p.i, cards: all, zeros: !!o.zeros, burst: !!o.burst, dry: !!o.dry, by: o.by, felled: p.felled, loot });
    await this.conquer(w);
    await this.startFinal(true);
    await this.tidy();
  }
  /* Conqueror: whoever wins a duel is first, and nothing can reach them any more. */
  async conquer(w) {
    if (!w || w.status !== 'active' || !this.has(w, 'conqueror')) return;
    await this.spark(w, 'conqueror');
    this.clear(w);
    w.immune = true; w.status = 'finished';
    this.finished.splice(this.finished.filter(x => x.immune).length, 0, w);
    this.dropLock(w);
    this.out = this.out.filter(x => x !== w);
    this.draw.unshift(...w.hand.splice(0)); this.shuffle(this.draw);
    await this.emit('finish', { p: w.i, place: this.finished.indexOf(w) + 1 });
  }
  async startFinal(turnIsOver) { if (this.duel && !this.duel.final && this.players[this.duel.a].status !== 'active' && this.players[this.duel.b].status !== 'active') this.duel = null; return super.startFinal(turnIsOver); }

  /* ---------- using an augment ---------- */
  spark(p, key) { return this.emit('spark', { p: p.i, id: BY[key].id }); }
  async spend(p, key) { const a = this.own(p, key); if (a.max) a.left--; await this.emit('aug', { p: p.i, id: a.id }); }
  /* Can they use it at this moment? Leaves the reason in this.whyNot. */
  canUse(p, id, any = false) {
    const no = why => { this.whyNot = why; return false; }, a = BY[id], mine = p.augs?.find(x => x.id === a.id), h = p.hand.length;
    if (!mine || p.status !== 'active' || this.over) return no('You are out of this game.');
    if (a.when === 'none') return no('This one works by itself.');
    if (this.emp) return no('All augments are disabled for now.');
    if (a.max !== 0 && mine.max && !mine.left && !(a.key === 'allstar' && p.reserve)) return no('Used up until the next game.');
    if (this.active === null) return no('The game has not started yet.');
    if (a.when !== 'any' && (any || this.turn !== p.i)) return no(a.key === 'power' ? 'On your own turn, and you will be asked when something hits you.' : 'On your own turn.');
    switch (a.key) {
      case 'aid': return no('It works by itself when you are eliminated.');
      case 'rewind': return this.due && !this.resting || no('You will be asked when something hits you. On your turn it stops a chain of 7s or 3s.');
      case 'trade': return !!h && this.targets(p.i).some(x => x.hand.length) || no('Nobody to swap with.');
      case 'deadman': return !!h && !this.dry() || no(h ? 'The draw pile is empty.' : 'You hold no cards.');
      case 'voidr': return !!h || no('You hold no cards.');
      case 'allstar': return !!p.reserve || (this.turn !== p.i ? no('Put your hand down on your own turn. After that you can switch back whenever you like.') : !h ? no('You hold no cards.') : !this.dry() || no('The draw pile is empty.'));
      case 'mulligan': return p.turns <= 1 && !!h || no('Only on your first turn.');
      case 'saboteur': return this.dry() ? no('The draw pile is empty.') : p.hand.length > 0 || this.targets(p.i).length > 0 || no('Nobody can be picked now.');
      case 'dilemma': return this.targets(p.i).length > 0 || no('Nobody can be picked now.');
      case 'circular': return this.draw.length > 0 || no('The draw pile is empty.');
      case 'clone': return !p.clone || no('Ready: play a single card.');
      case 'leverage': return h !== HAND || no('You already hold eight cards.');
      case 'malware': return this.draw.length > 1 || no('The draw pile is too small.');
      case 'bus': return this.swappable(p.i).length > 0 || no('Nobody to swap with.');
      case 'risk': return this.discard.length > 0 || no('The discard pile is empty.');
      case 'tax': return h > 1 || no('You need at least two cards.');
      case 'calculated': return p.augs.some(x => x !== mine && x.max && x.left < x.max) || no('None of your other augments has been used.');
      case 'roulette': return this.draw.length + this.discard.length > 0 || no('There are no cards to draw.');
      case 'timeloop': return !p.extra || no('You already have another turn coming.');
      case 'exit': return !this.turnEnded || no('Nothing can be played any more this turn.');
      case 'loan': return this.loans.some(l => l.by === p.i) ? no('Your hand is laid aside already.') : !h ? no('You hold no cards.') : this.due && !this.laid ? no('Settle the chain first.') : !this.comesBack(p) || no('Everybody is skipped, so nobody could stop you.');
      case 'guru': return this.turnEnded ? no('Nothing can be played any more this turn.') : !p.guru || no('Ready: play a run of numbers.');
      case 'phantom': return !!p.phantom || h > 0 || no('You hold no cards.');
      case 'safe': return !p.safe || no('You are already safe.');
    }
    return true;
  }
  mayUse(p) { return !!p.augs?.some(a => this.canUse(p, a.id)); }
  /* Returns false when nothing came of it. Using one never costs the turn. */
  async useAug(p, id, any = false) {
    if (!this.canUse(p, id, any) || !p.human && ++this.tries > 12) { if (this.tries > 12) p.mute = this.moves; return false; }
    const key = BY[id].key;
    if (await this['use_' + key](p, () => this.spend(p, key)) === false) return false;
    if (!this.over && this.turn === p.i && !this.turnEnded && !this.laid && p.status === 'active' && p.hand.length) await this.payLoan(p);
    if (!this.over) await this.settleOut(p, true);
    if (!this.over) await this.watch();
    return true;
  }
  /* Choose cards from the hand (or `from`). why: keep = these stay. cancel: null means never mind. */
  async pickCards(p, { why, min = 1, max = min, from = p.hand, cancel = false }) {
    min = Math.min(min, from.length); max = Math.min(max, from.length);
    if (from.length === min && !cancel) return [...from];
    const got = await p.agent.cards(this, p, { why, min, max, from, cancel });
    if (!got && cancel) return null;
    const list = [...new Set(got || [])].filter(c => from.includes(c)).slice(0, max);
    for (const c of from) if (list.length < min && !list.includes(c)) list.push(c);
    return list;
  }
  /* Choose an opponent; null when they change their mind. */
  async aim(p, reason, list, cancel = true, left = 1, total = 1) {
    if (list.length < 2) return list[0] || null;
    const t = await p.agent.target(this, p, { reason, left, total, options: list, cancel });
    return list.includes(t) ? t : cancel ? null : list[0];
  }

  async use_dilemma(p, spend) {
    await spend();
    const drawn = (await this.drawCards(p, 3, 'dilemma')).filter(c => p.hand.includes(c));
    if (p.status !== 'active') return;
    const keep = await this.pickCards(p, { why: 'keep', min: 1, from: drawn }), rest = drawn.filter(c => !keep.includes(c)), total = rest.length;
    while (rest.length) {
      const options = this.targets(p.i);
      if (!options.length) break;
      let c = rest[0], t;
      if (p.agent.handOut) {               // whoever deals them out by hand also chooses the order
        const got = await p.agent.handOut(this, p, { cards: [...rest], options });
        if (rest.includes(got?.card)) c = got.card;
        t = options.includes(got?.to) ? got.to : options[0];
      } else t = await this.aim(p, 'give', options, false, rest.length, total);
      rest.splice(rest.indexOf(c), 1);
      if (t && p.hand.includes(c)) await this.give(p, t, [c]);
      if (this.over || p.status !== 'active') return;
    }
    await this.emit('dilemma', { p: p.i });
  }
  async use_trade(p, spend) {
    const mine = await this.pickCards(p, { why: 'trade', min: 1, cancel: true });
    if (!mine) return false;
    const options = this.targets(p.i).filter(x => x.hand.length);
    let card = await p.agent.pick?.(this, p, { left: 1, total: 1, options, why: 'trade' }), t = options.find(x => x.hand.includes(card));
    if (!t) { t = options.reduce((a, b) => (b.hand.length < a.hand.length ? b : a)); card = t.hand[Math.floor(this.random() * t.hand.length)]; }
    await spend();
    p.hand.splice(p.hand.indexOf(mine[0]), 1, card);
    t.hand.splice(t.hand.indexOf(card), 1, mine[0]);
    await this.emit('exchange', { p: p.i, target: t.i, cards: [mine[0], card] });
  }
  async use_knight(p, spend) {
    const color = await p.agent.color(this, p, { locks: true, cancel: true });
    if (!SUITS.includes(color)) return false;
    await spend();
    this.pile().color = color;
    this.lock = { by: p.i, color, aug: true };
    await this.emit('color', { p: p.i, color, locked: true });
  }
  async use_deadman(p, spend) {
    await spend();
    const n = p.hand.length;
    await this.toDiscard(p, [...p.hand], 'nine');
    await this.drawCards(p, n, 'nine');
  }
  async use_emp(p, spend) { await spend(); this.emp = { by: p.i }; await this.emit('emp', { p: p.i }); await this.quench(); }
  /* What other augments have set going ends for good, whoever used them: it does not come back when the augments work again. Cards that
     were laid aside go back to the hand they belong to. Conqueror has already won, and an All Random game by Tour Guide has already dealt. */
  async quench() {
    for (const x of this.players) Object.assign(x, { wheel: 0, safe: false, clone: false, guru: false, extra: false });
    this.bombs = [];
    if (this.nofx) { this.nofx = null; await this.emit('powerOver', {}); }
    if (this.lock?.aug) { this.lock = null; await this.emit('unlock', {}); }
    for (const m of [...this.modes]) if (!this.over && this.modes.includes(m) && (m.id !== 'random' || m.undo)) await this.endMode(m);
    for (const l of [...this.loans]) if (!this.over && this.loans.includes(l)) await this.repay(l);
    for (const x of this.alive()) if (!this.over && x.reserve) await this.swapBack(x);
    for (const x of this.alive()) if (!this.over && x.phantom && x.status === 'active') { x.hand.push(x.phantom); x.phantom = null; await this.emit('aside', { what: 'phantomBack', p: x.i }); await this.checkLimit(x); }
  }
  async use_mulligan(p, spend) {
    const cards = await this.pickCards(p, { why: 'mulligan', min: 0, max: p.hand.length, cancel: true });
    if (!cards?.length) return false;
    await spend();
    await this.toDiscard(p, cards, 'choice');
    await this.drawCards(p, cards.length, 'mulligan');
  }
  async use_saboteur(p, spend) {
    // Any one player, yourself too. Asked even when nobody else can be picked, so you never hit yourself by accident.
    const options = [...this.targets(p.i), ...(p.hand.length ? [p] : [])], t = await p.agent.target(this, p, { reason: 'sabotage', left: 1, total: 1, options, cancel: true });
    if (!options.includes(t)) return false;
    await spend();
    await this.toDiscard(t, [...t.hand], 'nine');
    await this.drawCards(t, HAND, 'nine');
  }
  async use_circular(p, spend) {
    await spend();
    const pile = this.pile();
    this.discard.push(...pile.cards.splice(0));
    const [c] = this.take(1);
    pile.cards = [c]; pile.color = T.isWild(c) ? null : c.s; pile.fresh = true;
    if (this.lock) { this.lock = null; }
    this.reshuffled = false;
    await this.emit('newPile', { p: p.i });
  }
  async use_clone(p, spend) { await spend(); p.clone = true; }
  async use_leverage(p, spend) {
    const over = p.hand.length - HAND;
    const cards = over > 0 ? await this.pickCards(p, { why: 'discard', min: over, cancel: true }) : [];
    if (!cards) return false;
    await spend();
    if (over > 0) await this.toDiscard(p, cards, 'choice'); else await this.drawCards(p, -over, 'leverage');
  }
  async use_malware(p, spend) {
    const top = this.draw.slice(-3).reverse();                 // the first one is drawn first
    await spend();
    const order = await p.agent.order(this, p, top);
    if (order && new Set(order).size === top.length && order.every(c => top.includes(c))) this.draw.splice(-top.length, top.length, ...[...order].reverse());
    await this.emit('rearranged', { p: p.i });
  }
  /* Somebody ignores what a 7 or an Airstrike 3 sent at them. A discard pile on its way goes back into the draw pile. */
  async fizzle(tell) {
    const pile = this.strike ? this.discard.splice(0) : [];
    this.pending = 0; this.strike = null;
    this.draw.push(...pile);
    if (pile.length) this.shuffle(this.draw);
    await tell();
    if (pile.length) await this.emit('reshuffle', { empty: false });
  }
  async use_rewind(p, spend) { await spend(); await this.fizzle(() => this.emit('chainOff', { p: p.i })); }
  async use_power(p, spend) {
    await spend();
    this.nofx = { by: p.i };
    this.lock = null; this.skip = 0;
    await this.fizzle(() => this.emit('power', { p: p.i }));
  }
  async use_bus(p, spend) {
    for (let k = 3; k > 0; k--) {
      const t = await this.aim(p, 'swap', this.swappable(p.i), k === 3, k, 3);
      if (!t) return k === 3 ? false : undefined;
      if (k === 3) await spend();
      await this.trade(p, t, k - 1, 3);
      if (p.status !== 'active') return;
    }
  }
  async use_risk(p, spend) {
    await spend();
    this.draw.push(...this.discard.splice(0));
    this.shuffle(this.draw);
    if (this.strike) this.strike = null;                       // nothing left to send
    await this.emit('reshuffle', { empty: false });
  }
  async use_tax(p, spend) {
    const cards = await this.pickCards(p, { why: 'discard', min: Math.floor(p.hand.length / 2), cancel: true });
    if (!cards) return false;
    await spend();
    await this.toDiscard(p, cards, 'choice');
  }
  async use_calculated(p, spend) {
    await spend();
    for (const a of p.augs) if (a.key !== 'calculated' && a.max && a.left < a.max) a.left = a.max;
    await this.emit('refreshed', { p: p.i });
  }
  /* A card from the draw pile decides how many turns are left. A 0 leaves none: it hits whoever used it, there and then. */
  async use_roulette(p, spend) {
    await spend();
    const cards = this.take(1), left = cards[0]?.n || 0, guarded = this.isSafe(p);
    this.discard.push(...cards);
    await this.tellShuffled();
    const id = this.shots = (this.shots || 0) + 1;
    await this.emit('roulette', { p: p.i, left, cards, id, guarded });
    if (left) this.bombs.push({ id, left, by: p.i });
    else if (!cards.length) return;
    else if (guarded) await this.emit('block', { p: p.i, id: BY.roulette.id }); else await this.eliminate(p);
  }
  async use_timeloop(p, spend) { await spend(); p.extra = true; }
  async use_voidr(p, spend) {
    const cards = await this.pickCards(p, { why: 'discard', min: 1, cancel: true });
    if (!cards) return false;
    await spend();
    await this.toDiscard(p, cards, 'five');
  }
  async use_capitalist(p, spend) { await spend(); await this.drawCards(p, 5, 'capital'); }
  async use_loan(p, spend) {
    await spend();
    const cards = p.hand.splice(0);
    this.loans.push({ by: p.i, at: p.i, cards });
    this.turnEnded = true;
    await this.emit('aside', { what: 'loan', p: p.i, n: cards.length });
    await this.linger(p);
  }
  /* The hand is laid aside and nothing can be played any more. While the card of the round, or an augment with uses left, is
     still there, a person ends the turn themselves, whatever their setting says. Computer players have done all that before. */
  async linger(p) {
    const more = () => p.status === 'active' && !this.over && this.loans.some(l => l.by === p.i) && (this.mayDraw() && p.hand.length < this.limitOf(p) || p.augs.some(a => a.max && this.canUse(p, a.id)));
    if (!p.agent.rest) return;
    const was = this.resting; this.resting = true;
    while (more()) {
      const move = await p.agent.rest(this, p);
      await this.pulse();
      if (move.type === 'aug') { await this.useAug(p, move.id); continue; }
      if (move.type !== 'draw' || !this.mayDraw()) { await this.emit('endTurn', { p: p.i }); break; }
      this.drewThisTurn = ++this.drawn >= this.drawLimit(p);
      await this.drawCards(p, 1, 'choice', move.from);
    }
    this.resting = was;
  }
  async use_exit(p, spend) { await spend(); this.encore++; this.active = 1 - this.active; await this.emit('swapPiles', { times: 1 }); }
  async use_guru(p, spend) { await spend(); p.guru = true; }
  async use_phantom(p, spend) {
    if (p.phantom) { p.hand.push(p.phantom); p.phantom = null; await this.emit('aside', { what: 'phantomBack', p: p.i }); return this.checkLimit(p); }
    const cards = await this.pickCards(p, { why: 'phantom', min: 1, cancel: p.hand.length > 1 });      // with a single card there is nothing to choose: laying it empties the hand, and that wins
    if (!cards) return false;
    await spend();
    p.hand.splice(p.hand.indexOf(cards[0]), 1);
    p.phantom = cards[0];
    await this.emit('aside', { what: 'phantom', p: p.i });
  }
  async use_allstar(p, spend) {
    if (p.reserve) return this.swapBack(p);
    await spend();
    p.reserve = p.hand.splice(0);
    await this.emit('aside', { what: 'reserve', p: p.i, n: p.reserve.length });
    await this.drawCards(p, HAND, 'nine');
  }
  async use_safe(p, spend) { await spend(); p.safe = true; await this.emit('safe', { p: p.i }); }

  /* ---------- for looking ahead, and for checks ---------- */
  forkMore(g, p) {
    g.loans = [];
    g.players.forEach((x, i) => {
      const o = this.players[i];
      x.augs = o.augs.map(a => ({ ...a })); x.bank = o.bank && [...o.bank];
      // Cards nobody can see are swapped for others nobody can see.
      const hide = c => { if (!g.draw.length) return c; const k = Math.floor(this.random() * g.draw.length), d = g.draw[k]; g.draw[k] = c; return d; };
      for (const l of this.loans) if (l.at === i) g.loans.push({ ...l, cards: i === p.i && l.by === p.i ? [...l.cards] : l.cards.map(hide) });
      if (x.bank) x.bank = x.bank.map(hide);
      if (x.reserve && i !== p.i) x.reserve = x.reserve.map(hide);
      if (x.phantom && i !== p.i) x.phantom = hide(x.phantom);
    });
    g.modes = this.modes.map(m => ({ ...m, undo: null })); g.stale = [];
    for (const k of ['emp', 'nofx', 'held']) g[k] = this[k] && { ...this[k] };
    g.bombs = this.bombs.map(b => ({ ...b }));
  }
  /* Which augments everybody takes along to the next game. */
  takeHome() { for (const m of this.modes) m.undo?.(); return this.players.map(p => p.augs.map(a => a.id)); }
  everyCard() { return [...this.draw, ...this.discard, ...this.piles.flatMap(p => p.cards), ...this.players.flatMap(p => [...p.hand, ...(p.bank || []), ...(p.phantom ? [p.phantom] : []), ...(p.reserve || [])]), ...this.loans.flatMap(l => l.cards)]; }
}

/* Who has won the match? Equal hands share first place and both count it, so it takes two wins and
   more of them than anybody else. */
function champion(wins) { const top = Math.max(...wins); return top >= WINS && wins.filter(w => w === top).length === 1 ? wins.indexOf(top) : -1; }

const TEXT = 'Choose an augment before every game and keep them all. The first to win two games takes the match.';
const ARAM = 'Everything is random: a new game mode and three new augments for everyone, every game. The first to win two games takes the match.';
const api = { Mayhem, TEXT, ARAM, AUGS, BY, GAMBIT, EXTRAS, WINS, champion };
if (node) module.exports = api;
else root.TrinityMayhem = api;
})(typeof self !== 'undefined' ? self : this);
