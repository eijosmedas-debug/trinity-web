/* Playing together: one game runs in the room (online/room.js), and everybody at the table gets their own view of it.
   In that view you always sit in seat 0, and a card you may not see is disguised as some other card you can not see
   either: what is sent to your computer never tells what the others hold, or what comes next in the draw pile.
   The room packs (View), the browser unpacks into a copy of the game that can answer questions but never moves by itself (Mirror). */
(function (root) {
'use strict';
const node = typeof module !== 'undefined' && module.exports, T = node ? require('./engine.js') : root.Trinity;

/* Numbers under these names are places at the table, and turned so that you are 0. */
const SEAT = new Set(['p', 'i', 'by', 'at', 'target', 'felled', 'loser', 'a', 'b', 'from', 'to', 'turn', 'resume', 'victor', 'digger', 'sent', 'next', 'lastFoe']);
const SEATS = new Set(['who', 'lost', 'low', 'played']);        // lists of places
const PER_SEAT = new Set(['chosen', 'gained']);                 // lists with something for each place, in order
/* What stays in the room: how it works inside, and what nobody is told. */
const PRIVATE = new Set(['emit', 'sleep', 'random', 'players', 'shuffle', 'base', 'pool', 'trial', 'early', 'stuck', 'past', 'why', 'whyNot', 'stale', 'dead', 'tries', 'shots']);
const PRIVATE_P = new Set(['agent', 'name', 'i', 'offer', 'chosen', 'hand', 'mute', 'human']);
const SHOWN = new Set(['play', 'roulette', 'turned', 'stakes']);      // these turn the cards up for everyone

class View {
  constructor(game, seat, random = Math.random) {
    this.g = game; this.seat = seat; this.n = game.players.length; this.random = random; this.sent = new Map(); this.mixed = []; this.swaps = [];
    this.byId = new Map(game.draw.map(c => [c.id, c]));
    const ids = this.mix([...this.byId.keys()]);
    this.as = new Map([...this.byId.keys()].map((id, i) => [id, ids[i]])); this.is = new Map([...this.as].map(([a, b]) => [b, a]));      // real -> disguise, and back
  }
  mix(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  turn(i) { return i < 0 || i >= this.n ? i : (i - this.seat + this.n) % this.n; }
  back(i) { return (i + this.seat) % this.n; }
  /* This card may be seen now: it drops its disguise, and the card that was disguised as it takes over the other one. */
  truth(c) {
    const d = this.as.get(c.id); if (d === c.id) return;
    const other = this.is.get(c.id);
    this.as.set(c.id, c.id); this.is.set(c.id, c.id); this.as.set(other, d); this.is.set(d, other);
    this.swaps.push([d, c.id]);
  }
  /* What lies open for this player. */
  *seen() {
    const g = this.g, me = g.players[this.seat];
    yield* me.hand;
    for (const p of g.piles) yield* p.cards;
    if (me.phantom) yield me.phantom;
    if (me.reserve) yield* me.reserve;
    for (const l of g.loans || []) if (l.by === this.seat && l.at === this.seat) yield* l.cards;
  }
  /* The game shuffled these: whatever was known about where they are is gone. */
  shuffled(list) { this.mixed.push([...list]); }
  unknow(open) {
    const seen = new Set([...this.seen(), ...open]), late = [];
    for (const list of this.mixed) {
      const hidden = list.filter(c => !seen.has(c)), d = this.mix(hidden.map(c => this.as.get(c.id)));
      hidden.forEach((c, i) => { this.as.set(c.id, d[i]); this.is.set(d[i], c.id); });
      const wait = list.filter(c => open.includes(c)); if (wait.length) late.push(list);      // shown at this very moment: the next time
    }
    this.mixed = late;
  }
  /* ---------- packing ---------- */
  pack(v, key) {
    if (v === undefined || typeof v === 'function') return undefined;
    if (v === null || typeof v === 'boolean' || typeof v === 'string') return v;
    if (typeof v === 'number') return v === Infinity ? { $: 'inf' } : SEAT.has(key) ? this.turn(v) : v;
    if (v.id && v.s && this.byId.has(v.id)) return { $: 'c', id: this.as.get(v.id) };
    if (this.g.players[v.i] === v) return { $: 'p', i: this.turn(v.i) };
    if (Array.isArray(v)) {
      if (SEATS.has(key)) return v.map(i => this.turn(i));
      if (PER_SEAT.has(key) && v.length === this.n) return v.map((_, i) => this.pack(v[this.back(i)]) ?? null);
      return v.map(x => this.pack(x, key) ?? null);
    }
    if (v instanceof Set) return { $: 's', v: [...v].map(x => (SEATS.has(key) ? this.turn(x) : this.pack(x))) };
    if (v instanceof Map) return { $: 'm', v: [...v].map(([k, x]) => [this.turn(k), x]) };      // the only one: turns left in the final duel, by place
    const o = {}; for (const k in v) { const x = k === 'undo' ? !!v[k] : this.pack(v[k], k); if (x !== undefined) o[k] = x; }
    return o;
  }
  duel(d) { if (!d) return null; const o = this.pack(d); if ('last' in o) o.last = this.turn(d.last); return o; }
  /* Everything that has changed since the last time. open: cards that are shown right now without lying open. */
  state(open = []) {
    const g = this.g, now = new Map();
    for (const c of this.seen()) this.truth(c);
    for (const c of open) this.truth(c);
    this.unknow(open);
    for (const k of Object.keys(g)) if (!PRIVATE.has(k)) now.set(k, k === 'duel' || k === 'paused' ? this.duel(g[k]) : this.pack(g[k], k));
    for (let i = 0; i < this.n; i++) {
      const p = g.players[this.back(i)], own = !i;
      now.set(`${i}.hand`, p.hand.map(c => this.as.get(c.id)));
      if (p.offer) now.set(`${i}.offer`, own ? this.pack(p.offer) : p.offer.map(() => ({ id: '' })));
      for (const k of Object.keys(p)) if (!PRIVATE_P.has(k)) now.set(`${i}.${k}`, this.pack(p[k], k));
    }
    const out = {}; for (const [k, v] of now) { if (v === undefined) continue; const j = JSON.stringify(v); if (this.sent.get(k) !== j) { this.sent.set(k, j); out[k] = v; } }
    const gone = [...this.sent.keys()].filter(k => !now.has(k)); for (const k of gone) this.sent.delete(k);
    const sw = this.swaps; this.swaps = [];
    return { s: out, ...(gone.length && { gone }), ...(sw.length && { sw }) };
  }
  event(type, data = {}) {
    const own = data.p === this.seat || data.target === this.seat && type === 'exchange', open = [];
    if (SHOWN.has(type) || own) { if (data.cards && Array.isArray(data.cards) && type !== 'exchange') open.push(...data.cards); if (data.card) open.push(data.card); for (const s of data.shown || []) open.push(s.card); }
    const st = this.state(open);
    return { e: type, d: this.pack(data), ...st };
  }
  /* A question for this player: the cards in it are theirs to see. */
  ask(name, args) {
    const open = name === 'order' ? args[0] : [], st = this.state(open);
    return { ask: name, a: args.map(a => this.pack(a)), ...st };
  }
  all() { const was = [...this.sent.keys()]; this.sent.clear(); const st = this.state(), gone = was.filter(k => !this.sent.has(k)); delete st.sw; return { ...st, ...(gone.length && { gone }) }; }
  /* What a browser answers. Anything may come in: only what it can mean is let through. */
  read(v, deep = 0) {
    if (v === null || v === undefined || deep > 4) return null;
    if (typeof v === 'string') return v.slice(0, 40);
    if (typeof v !== 'object') return v;
    if (v.$ === 'c') return this.byId.get(this.is.get(String(v.id))) || null;
    if (v.$ === 'p') return Number.isInteger(v.i) && v.i >= 0 && v.i < this.n ? this.g.players[this.back(v.i)] : null;
    if (Array.isArray(v)) return v.slice(0, 100).map(x => this.read(x, deep + 1)).filter(x => x !== null);
    const o = {}; for (const k of ['type', 'cards', 'card', 'to', 'id', 'from', 'settled', 'pile']) if (Object.hasOwn(v, k)) o[k] = this.read(v[k], deep + 1);
    return o;
  }
}

/* The copy in the browser. Kind: Game or Mayhem. It knows the rules, so it can say what may be played. */
class Mirror {
  constructor(Kind, players, options) {
    this.cards = new Map(T.makeDeck().map(c => [c.id, c]));
    this.g = new Kind(players, { ...options, deck: [...this.cards.values()] });
  }
  open(v) {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(x => this.open(x));
    switch (v.$) {
      case 'c': return this.cards.get(v.id);
      case 'p': return this.g.players[v.i];
      case 'inf': return Infinity;
      case 's': return new Set(v.v.map(x => this.open(x)));
      case 'm': return new Map(v.v);
    }
    const o = {}; for (const k in v) o[k] = k === 'undo' ? v[k] ? () => {} : null : this.open(v[k]);
    return o;
  }
  /* m: a message with a state in it. trade(a, b): the two face-down cards on the screen change places. */
  take(m, trade = () => {}) {
    for (const [a, b] of m.sw || []) trade(a, b);
    const at = k => { const x = /^(\d)\.(.+)$/.exec(k); return x ? [this.g.players[x[1]], x[2]] : [this.g, k]; };
    for (const k of m.gone || []) { const [o, n] = at(k); delete o[n]; }
    for (const k in m.s || {}) { const [o, n] = at(k); o[n] = n === 'hand' ? m.s[k].map(id => this.cards.get(id)) : this.open(m.s[k]); }
  }
  close(v) {
    if (v === undefined) return null;
    if (v === null || typeof v !== 'object') return v;
    if (v.id && this.cards.get(v.id) === v) return { $: 'c', id: v.id };
    if (this.g.players[v.i] === v) return { $: 'p', i: v.i };
    if (Array.isArray(v)) return v.map(x => this.close(x));
    const o = {}; for (const k in v) if (typeof v[k] !== 'function') o[k] = this.close(v[k]);
    return o;
  }
}

const api = { View, Mirror, SEAT, SEATS, PER_SEAT };
if (node) module.exports = api; else root.TrinityWire = api;
})(typeof self !== 'undefined' ? self : this);
