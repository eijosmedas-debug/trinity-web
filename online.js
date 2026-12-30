/* The line between this browser and the party on the server (online/room.js). It is only open where the page says there is a
   server: <meta name="trinity-server" content="https://...">. Everywhere else TrinityOnline.on is false, and the game is as it always was.
   home.js draws the party, ui.js plays the games; both hang their own functions on this object. */
window.TrinityOnline = (() => {
'use strict';
const where = document.querySelector('meta[name="trinity-server"]')?.content.replace(/\/$/, ''), on = !!where && location.protocol !== 'file:' && 'WebSocket' in window;
const keep = { get(k) { try { return sessionStorage.getItem('trinity.' + k); } catch { return null; } }, set(k, v) { try { if (v) sessionStorage.setItem('trinity.' + k, v); else sessionStorage.removeItem('trinity.' + k); } catch { /* private window */ } } };
/* Who this window is, so that it finds its place again after the connection was lost or the page was loaded again. */
let key = keep.get('key'); if (!key) keep.set('key', key = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''));
let ws = null, tries = 0, wanted = null, again = 0;
let table = null;      // the game that is being played: {begin, queue, wake, mirror, active, dead, slow}
const api = {
  on, party: null, state: 'off',      // off, joining, on, lost
  me: () => ({}), onparty() {}, onbegin() {}, onsay() {}, onend() {},
  /* code: somebody else's party; without one it is a new one of your own. */
  join(code = '') {
    if (!on || ws) return; wanted = { code: String(code).trim().toUpperCase() }; api.state = 'joining'; tries = 0; dial(); api.onparty();
  },
  leave() { send({ t: 'leave' }); hang(); keep.set('party', ''); api.onparty(); },
  set(o) { send({ t: 'set', ...o }); }, kick(id) { send({ t: 'kick', id }); }, start(o) { send({ t: 'start', ...o }); }, staying(v) { if (api.party) send({ t: 'staying', on: v }); },
  dress() { if (api.state === 'on') send({ t: 'dress', ...api.me() }); },
  /* The table is left behind, and somebody else plays on for you. */
  home() { drop(); send({ t: 'home' }); },
  wish(id) { if (table) send({ t: 'wish', id }); },
  link: () => `${location.origin}${location.pathname}?party=${api.party?.code || ''}`,
  get lead() { return !api.party || api.party.lead === api.party.me; },
  get leader() { return api.party?.seats.find(s => s.id === api.party.lead)?.name || ''; },
  get table() { return table?.begin || null; },
  sit, run,
};
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };
function drop() { if (table) { table.dead = true; table.wake?.(); } table = null; }
function hang() { clearTimeout(again); const w = ws; ws = null; wanted = null; drop(); api.party = null; api.state = 'off'; if (w) { w.onclose = w.onmessage = null; w.close(); } }
function end(text) { hang(); keep.set('party', ''); api.onend(text); api.onparty(); }
function dial() {
  clearTimeout(again); const w = ws = new WebSocket(where.replace(/^http/, 'ws') + '/party' + (wanted.code ? '?code=' + encodeURIComponent(wanted.code) : ''));
  w.onopen = () => { send({ t: 'hello', key, code: wanted.code, ...api.me() }); };
  w.onmessage = e => { if (w === ws) got(JSON.parse(e.data)); };
  w.onclose = () => {
    if (w !== ws) return;
    if (!api.party) return ++tries < 3 ? again = setTimeout(dial, 800) : end('The party could not be reached. Try again in a moment.');
    if (api.state !== 'lost') { api.state = 'lost'; tries = 0; api.onsay('Connection lost. Trying to get back to your party.'); api.onparty(); }
    if (++tries > 60) return end('The connection to your party is gone.');
    again = setTimeout(dial, Math.min(4000, 400 * tries));
  };
}
function got(m) {
  switch (m.t) {
    case 'party': {
      const back = api.state === 'lost', first = !api.party; api.party = m; api.state = 'on'; tries = 0; wanted = { code: m.code }; keep.set('party', m.code);
      if (back) api.onsay('You are back.'); api.onparty(first); return;
    }
    case 'say': return api.onsay(m.text);
    case 'no': api.onparty(); return api.onsay(m.text, true);
    case 'refused': return end(m.text);
    case 'kicked': return end('You were removed from the party.');
    case 'elsewhere': return end('Your party is open in another window.');
    case 'ended': if (!table || table.ended) return; drop(); return api.onend('The game ended while your connection was gone. Your party is still there.');      // whoever has seen the result stays with it
    case 'broken': drop(); return api.onend('Something went wrong in this game, and it had to stop. Your party is still there.', true);
    case 'begin':
      if (m.resume && table?.mirror && !table.dead && table.begin.id === m.id && table.begin.round === m.round) { table.queue.length = 0; return; }      // the same game, after a short break
      drop(); table = { begin: m, queue: [], active: new Set() }; return api.onbegin(m);
    case 'e': case 'q': case 'x': case 'sync': if (table) { table.queue.push(m); table.wake?.(); }
  }
}

/* A copy of the game that stands on the server. */
function sit(Kind, players, options) {
  const m = new TrinityWire.Mirror(Kind, players, options), t = table; t.mirror = m;
  m.g.earlyDraw = () => { send({ t: 'early' }); return new Promise(r => { t.early = r; setTimeout(r, 4000); }); };
  return m.g;
}
/* Plays what comes in, one thing after the other. human: who answers; trade: two face-down cards on the screen change
   places; settle: draw the table as it is now; cancel: a question that nobody waits for any more. */
async function run(human, { emit, trade, settle, cancel }) {
  const t = table, m = t.mirror, g = m.g, live = () => t === table && !t.dead, me = g.players[0];
  const pause = ms => new Promise(r => setTimeout(r, ms)), unseen = async () => { while (!document.hidden) await pause(400); await pause(300); };      // a window behind others does not hold the game up
  const ask = x => {
    if (t.active.has(x.q)) return; t.active.add(x.q);
    const answer = v => { if (live() && t.active.has(x.q)) send({ t: 'a', q: x.q, v: m.close(v) }); };
    if (x.ask === 'race') return human.race(g, me, v => { if (!g.canOpen(me, v.cards, v.pile)) return false; answer(v); return true; });
    Promise.resolve(human[x.ask](g, me, ...m.open(x.a))).then(v => { answer(v); t.active.delete(x.q); }, e => { console.warn(e); answer(null); t.active.delete(x.q); });
  };
  while (live()) {
    const x = t.queue.shift();
    if (!x) { await new Promise(r => { t.wake = r; }); t.wake = null; continue; }
    if (x.t === 'x') { if (t.active.delete(x.q)) cancel(); continue; }
    m.take(x, trade);
    if (x.t === 'sync') { settle(); continue; }
    if (x.t === 'q') { ask(x); continue; }
    if (x.e === 'opened') t.active.clear(); if (x.e === 'over') t.ended = true;
    const d = m.open(x.d), done = Promise.resolve(emit(x.e, d)).catch(e => console.warn(e));
    await Promise.race([done, unseen(), ...(t.queue.length > 6 ? [pause(250)] : [])]);
    if (!live()) return;
    if (x.e === 'draw' && d.p === 0) { t.early?.(); t.early = null; }
    send({ t: 'ok', n: x.n });
  }
}
if (on) addEventListener('load', () => {
  const url = new URL(location.href), code = url.searchParams.get('party');
  if (code !== null) { url.searchParams.delete('party'); history.replaceState(null, '', url); }
  if (code || keep.get('party')) api.join(code || keep.get('party'));
});
return api;
})();
