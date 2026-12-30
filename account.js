/* Your account: e-mail and password, so that your progress follows you to another device. Only where the page has a server
   (<meta name="trinity-server">). The game itself always plays from what is kept in this browser (home.js); this file sends
   that to the server when it changes, and fetches it when another device has been further. */
window.TrinityAccount = (() => {
'use strict';
const base = document.querySelector('meta[name="trinity-server"]')?.content.replace(/\/$/, ''), on = !!base && location.protocol !== 'file:';
const get = k => { try { return JSON.parse(localStorage.getItem('trinity.' + k)); } catch { return null; } }, set = (k, v) => { try { if (v === null) localStorage.removeItem('trinity.' + k); else localStorage.setItem('trinity.' + k, JSON.stringify(v)); } catch { /* private window */ } };
let me = on ? get('account') : null, late = 0, busy = false, state = '';      // me: {key, email, rev, dirty}
let ui = { sheet() {}, redraw() {}, idle: () => true, gift: () => '' };
const keep = () => set('account', me), esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
async function call(what, body = {}, more = {}) {
  let r; try { r = await fetch(`${base}/api/${what}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(me && { authorization: 'Bearer ' + me.key }) }, body: JSON.stringify(body), ...more }); } catch { return { status: 0, error: 'The server could not be reached. Check your connection and try again.' }; }
  const b = await r.json().catch(() => ({ error: 'The server gave no answer. Try again in a moment.' })); return { status: r.status, ...b };
}
/* What comes from the account takes the place of what is here. The page starts anew, so that everything is drawn from it. */
function adopt(data, rev) { me.rev = rev; me.dirty = false; keep(); frozen = true; set('profile', data); location.reload(); }
let frozen = false;      // the page is about to load again: nothing more is written
const farther = (a, b) => (a?.xp || 0) !== (b?.xp || 0) ? (a?.xp || 0) > (b?.xp || 0) : (a?.games || 0) > (b?.games || 0);
function changed() { if (!me || frozen) return; me.dirty = true; keep(); clearTimeout(late); late = setTimeout(push, 2500); }
async function push(more) {
  if (!me || !me.dirty || busy || frozen) return; busy = true; clearTimeout(late); me.dirty = false; const mine = get('profile'), key = me.key, r = await call('save', { data: mine, rev: me.rev }, more); busy = false;
  if (!me || me.key !== key) return;
  if (r.status === 200) { me.rev = r.rev; state = ''; keep(); if (me.dirty) changed(); return; }
  if (r.status === 401) return out('You are signed out on this device. Your progress is still in your account: sign in again to go on with it.');
  if (r.status === 409) { if (r.data && !farther(get('profile'), r.data)) { waiting = r; return meet(); } me.rev = r.rev; me.dirty = true; keep(); return push(); }
  me.dirty = true; keep(); state = 'offline'; late = setTimeout(push, 30000);
}
/* Another device has been further. Taken over as soon as nobody is in the middle of a game. */
let waiting = null;
function meet() { if (!waiting || !me) return; if (!ui.idle()) return void setTimeout(meet, 3000); const w = waiting; waiting = null; if (!farther(get('profile'), w.data)) adopt(w.data, w.rev); else { me.rev = w.rev; me.dirty = true; push(); } }
async function look() {
  if (!me || busy || frozen) return; const r = await call('me'); if (!me) return;
  if (r.status === 401) return out('You are signed out on this device. Your progress is still in your account: sign in again to go on with it.');
  if (r.status !== 200) return;
  if (r.rev > me.rev && r.data) { if (me.dirty && farther(get('profile'), r.data)) { me.rev = r.rev; keep(); push(); } else { waiting = r; meet(); } } else if (me.dirty) push();
}
function out(text) { me = null; keep0(); ui.redraw(); if (text) ui.sheet('Signed out', `<p>${text}</p><button class="gold" type="button" data-acct="login">Sign in</button>`); }
const keep0 = () => set('account', null);
function enter(r) { me = { key: r.key, email: r.email, rev: r.rev, dirty: false }; keep(); state = ''; }

/* ---------- the windows ---------- */
const field = (id, label, type, auto, more = '') => `<label for="a-${id}">${label}</label><input id="a-${id}" name="${id}" type="${type}" autocomplete="${auto}" required ${more}>`;
const NEW = 'minlength="8" maxlength="200"', PASS = 'At least 8 characters';
const FORMS = {
  signup: { title: 'Create account', text: 'Your progress is saved to your account, and you can go on with it on any device. What you have already is kept.', body: () => field('email', 'E-mail', 'email', 'username') + field('password', `Password <small>${PASS}</small>`, 'password', 'new-password', NEW), go: 'Create account', foot: '<button type="button" data-acct="login">I have an account</button><button type="button" data-acct="privacy">What is stored</button>',
    async send(v) { const r = await call('signup', { ...v, data: get('profile') }); if (r.status === 200) { enter(r); done('Your account is ready', `You are signed in as <b>${esc(r.email)}</b>. From now on your progress saves by itself.`); } return r; } },
  login: { title: 'Sign in', text: '', body: () => field('email', 'E-mail', 'email', 'username') + field('password', 'Password', 'password', 'current-password', 'maxlength="200"'), go: 'Sign in', foot: '<button type="button" data-acct="signup">Create account</button><button type="button" data-acct="forgot">Forgot password?</button>',
    async send(v) { const r = await call('login', v); if (r.status === 200) welcome(r); return r; } },
  forgot: { title: 'Forgot password', text: 'Write your address, and we send you a link to choose a new one. It works for an hour.', body: () => field('email', 'E-mail', 'email', 'username'), go: 'Send the link', foot: '<button type="button" data-acct="login">Back</button>',
    async send(v) { const r = await call('forgot', v); if (r.status === 200) done('Look in your inbox', 'If there is an account with that address, a link is on its way. It can take a minute, and may land in the spam folder.'); return r; } },
  reset: { title: 'Choose a new password', text: 'You are signed out everywhere else.', body: () => field('password', `New password <small>${PASS}</small>`, 'password', 'new-password', NEW), go: 'Save and sign in', foot: '',
    async send(v) { const r = await call('reset', { ...v, token }); if (r.status === 200) { token = null; welcome(r); } return r; } },
  password: { title: 'Change password', text: '', body: () => field('password', 'Password now', 'password', 'current-password') + field('next', `New password <small>${PASS}</small>`, 'password', 'new-password', NEW), go: 'Change password', foot: '<button type="button" data-acct="home">Back</button>',
    async send(v) { const r = await call('password', v); if (r.status === 200) done('Password changed', 'You are signed out on all other devices.'); return r; } },
  delete: { title: 'Delete account', text: 'Your address, your password and the progress saved in your account are deleted for good. What is in this browser stays, and you can go on playing here without an account.', body: () => field('password', 'Password', 'password', 'current-password'), go: 'Delete my account', cls: 'risky', foot: '<button type="button" data-acct="home">Keep it</button>',
    async send(v) { const r = await call('delete', v); if (r.status === 200) { me = null; keep0(); ui.redraw(); done('Your account is deleted', 'Nothing of it is left on the server.'); } return r; } },
};
FORMS.redeem = { title: 'Redeem a code', text: 'Type the code you were given. What is in it goes to your account.', body: () => `<label for="a-code">Code</label><input id="a-code" name="code" type="text" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required>`, go: 'Redeem', foot: '',
  async send(v) { const r = await call('redeem', v); if (r.status === 200) { const got = ui.gift(r.id, r.gift); push(); ui.redraw(); ui.sheet(got ? 'Code redeemed' : 'Redeemed already', got || '<p>You have had what is in this code before. It is in your collection.</p>'); } return r; } };
let token = null;
const done = (title, text) => { ui.redraw(); ui.sheet(title, `<p>${text}</p>`); };
/* Signed in to an account from before. Its progress is the one that counts; what a guest had here is put aside. */
function welcome(r) {
  const mine = get('profile'); enter(r);
  if (r.data) { if (mine) set('profile.guest', mine); return adopt(r.data, r.rev); }
  me.dirty = true; keep(); push(); done('You are signed in', 'The progress from this device is now in your account.');
}
function form(id) {
  const f = FORMS[id];
  ui.sheet(f.title, `<form class="acct">${f.text ? `<p>${f.text}</p>` : ''}${f.body()}<p class="a-say" role="alert" hidden></p><button class="gold ${f.cls || ''}" type="submit">${f.go}</button>${f.foot ? `<div class="a-foot">${f.foot}</div>` : ''}</form>`);
  const e = document.querySelector('#sheet-body form.acct'), b = e.querySelector('[type=submit]'), say = e.querySelector('.a-say');
  e.addEventListener('submit', async x => {
    x.preventDefault(); if (b.disabled) return; b.disabled = true; b.textContent = 'One moment…'; say.hidden = true;
    const r = await f.send(Object.fromEntries(new FormData(e))); if (!e.isConnected) return; b.disabled = false; b.textContent = f.go; if (r.status !== 200) { say.textContent = r.error; say.hidden = false; }
  });
  e.querySelector('input').focus();
}
const PRIVACY = `<p>An account is up to you: the whole game can be played without one, and then your progress stays in this browser.</p><ul class="rulelist"><li><b>What is stored:</b> your e-mail address, a scrambled form of your password that can not be turned back, and your game profile (name, level, rank, collection and match history) and which codes you have redeemed.</li><li><b>What for:</b> to sign you in, to keep your progress, and to send you a link when you forget your password. No advertising, and nothing is sold or shared.</li><li><b>Where:</b> with Cloudflare, who run the server. The link for a new password is sent through Resend. Your internet address is kept for a short while to stop people from guessing passwords.</li><li><b>In a party</b> the others see your name, portrait, banner, title and rank, never your address.</li><li><b>How long:</b> until you delete the account. You do that yourself on this page, and it takes effect at once.</li></ul>`;
function open(what = 'home') {
  if (what === 'privacy') return ui.sheet('What is stored', PRIVACY + `<div class="acct"><div class="a-foot"><button type="button" data-acct="${me ? 'home' : 'signup'}">Back</button></div></div>`);
  if (what === 'logout') return leave();
  if (what === 'redeem' && !me) return ui.sheet('Redeem a code', '<div class="acct"><p>Codes belong to an account, so that nobody else can use yours and nothing gets lost. Create one or sign in, and then come back here.</p><button class="gold" type="button" data-acct="signup">Create account</button><div class="a-foot"><button type="button" data-acct="login">I have an account</button></div></div>');
  if (what !== 'home' || !me) return form(FORMS[what] ? what : 'signup');
  ui.sheet('Your account', `<div class="acct"><p>Signed in as <b>${esc(me.email)}</b>.<br>${state === 'offline' ? 'The server can not be reached right now. Your progress is safe in this browser, and is sent as soon as it can be.' : 'Your progress saves by itself.'}</p><button class="gold" type="button" data-acct="logout">Sign out</button><div class="a-foot"><button type="button" data-acct="password">Change password</button><button type="button" data-acct="privacy">What is stored</button><button type="button" data-acct="delete">Delete account</button></div></div>`);
}
/* The progress goes to the account first. After that this browser starts from the beginning, so that the next one here does not play with yours. */
async function leave() {
  while (busy) await new Promise(r => setTimeout(r, 100)); await push(); if (!me) return;
  if (me.dirty) return ui.sheet('Not signed out yet', '<p>The server can not be reached, and your latest progress is not in your account yet. Try again in a moment, so that nothing is lost.</p>');
  await call('logout'); me = null; keep0(); frozen = true; set('profile', null); location.reload();
}
if (on) {
  document.addEventListener('click', e => { const b = e.target.closest('[data-acct]'); if (b) open(b.dataset.acct); });
  addEventListener('pagehide', () => { if (me?.dirty) { const body = JSON.stringify(get('profile')); if (body.length < 60000) push({ keepalive: true }); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  addEventListener('storage', e => { if (e.key === 'trinity.account') { me = get('account'); ui.redraw(); } });
  addEventListener('load', () => {
    const t = /^#reset=([0-9a-f]{64})$/.exec(location.hash); if (t) { token = t[1]; history.replaceState(null, '', location.pathname + location.search); setTimeout(() => form('reset'), 400); }
    look();
  });
}
return { on, open, changed, get frozen() { return frozen; }, get signedIn() { return !!me; }, get email() { return me?.email || ''; }, set ui(v) { ui = v; } };
})();
