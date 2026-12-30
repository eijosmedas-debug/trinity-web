/* Every sound in the game, made on the spot with the Web Audio API: there are no sound files.
   The palette is a fantasy one: war drums, low horns, a choir, struck bronze, steel, stone, fire
   and ice in a large dark hall, and paper, leather and felt for the cards. Nothing beeps: every
   pitch comes from something that is struck, blown, sung or bowed.
   TrinitySound.play(name, options, delay in ms). Options that many sounds take: pan (-1 left to
   1 right), to (where it ends), ms (how long the thing on screen takes), n (how many). */
(() => {
const KEY = 'trinity.sound', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
let volume = saved.volume ?? .7, tunes = saved.music ?? volume, muted = !!saved.muted, A = null;
const R = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOne = a => a[Math.floor(Math.random() * a.length)];

/* ---------- the room ---------- */
/* A dry and an echoing input. Behind them a hall with stone walls, a warm tone and a soft limiter. */
function stage(ctx, level) {
  const rate = ctx.sampleRate, master = ctx.createGain(), limit = ctx.createDynamicsCompressor(), hall = ctx.createConvolver(), wet = ctx.createGain(), warm = ctx.createBiquadFilter(), dark = ctx.createBiquadFilter();
  master.gain.value = level;
  limit.threshold.value = -11; limit.knee.value = 12; limit.ratio.value = 5; limit.attack.value = .004; limit.release.value = .22;
  warm.type = 'lowshelf'; warm.frequency.value = 160; warm.gain.value = 1;
  dark.type = 'highshelf'; dark.frequency.value = 6200; dark.gain.value = -4;
  const deep = ctx.createBiquadFilter(); deep.type = 'highpass'; deep.frequency.value = 42; deep.Q.value = .6;      // nothing below what a speaker can move
  // The hall: a few early reflections, then a tail that loses its brightness as it dies away.
  const len = Math.floor(rate * 3.1), echo = ctx.createBuffer(2, len, rate), pre = Math.floor(rate * .021);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    let low = 0, lower = 0;
    for (let i = pre; i < len; i++) {
      const q = (i - pre) / (len - pre), open = .5 * (1 - q) ** 2.4 + .035;
      low += ((Math.random() * 2 - 1) - low) * open; lower += (low - lower) * .012;
      d[i] = (low - lower * .7) * (1 - q) ** 2 * Math.exp(-3.6 * q) * Math.min(1, (i - pre) / (rate * .03)) * (1 + 2.2 * q);
    }
    for (const [ms, g] of [[23, .5], [31, .42], [43, .36], [59, .3], [71, .22], [97, .17]]) d[Math.floor((ms + c * 3.7) * rate / 1000)] += g * (c ? -1 : 1);
  }
  hall.buffer = echo; wet.gain.value = .6;
  wet.connect(hall); hall.connect(warm); warm.connect(deep); deep.connect(dark); dark.connect(limit); limit.connect(master); master.connect(ctx.destination);
  const noise = {}, size = rate * 3;
  for (const kind of ['white', 'pink', 'brown', 'slow']) {
    const b = noise[kind] = ctx.createBuffer(1, size, rate), d = b.getChannelData(0);
    let a = 0, z = 0, y = 0, from = 0, to = 0, step = Math.floor(rate / 14);
    for (let i = 0; i < size; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * .7;
      else if (kind === 'pink') { a = .997 * a + w * .03; z = .963 * z + w * .075; y = .57 * y + w * .30; d[i] = (a * 2.2 + z * 1.6 + y + w * .12) * .75; }
      else if (kind === 'brown') { a = (a + .02 * w) / 1.02; d[i] = a * 3.4; }
      else { if (i % step === 0) { from = to; to = w; } const q = i % step / step; d[i] = from + (to - from) * q * q * (3 - 2 * q); }      // wind, flames: moves by itself, never in a rhythm
    }
  }
  const bend = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) bend[i] = Math.tanh((i / 512 - 1) * 2.6) / Math.tanh(2.6);
  const s = { ctx, master, wet, noise, bend, bus: null };
  s.fresh = () => { s.bus = ctx.createGain(); s.bus.connect(warm); s.send = ctx.createGain(); s.send.connect(wet); s.pure = ctx.createGain(); s.pure.connect(limit); };      // pure: finished recordings, with a room of their own
  s.fresh();
  return s;
}

/* ---------- building blocks ---------- */
/* Follow a list of values over a time, evenly spread. */
function ride(param, list, t, d) {
  const v = [].concat(list);
  param.setValueAtTime(Math.max(.0001, v[0]), t);
  v.slice(1).forEach((x, i) => param.exponentialRampToValueAtTime(Math.max(.0001, x), t + d * (i + 1) / (v.length - 1)));
}
/* Loudness, place and echo for one voice. Either a: rise, hold, d: fall in seconds, or swell: it
   rises and falls like a breath over d seconds, loudest at that share of it. drive: rough and heavy. */
function voice(S, t, { a = .005, hold = 0, d = .2, g = .2, pan = 0, to, echo = 0, swell, drive }) {
  const amp = S.ctx.createGain(), side = S.ctx.createStereoPanner(), end = swell === undefined ? t + a + hold + d : t + d;
  if (swell !== undefined) {
    const c = new Float32Array(48);
    for (let i = 0; i < 48; i++) { const x = i / 47; c[i] = g * (x < swell ? Math.sin(Math.PI / 2 * x / swell) ** 2.2 : Math.cos(Math.PI / 2 * (x - swell) / (1 - swell)) ** 2); }
    amp.gain.setValueAtTime(0, t); amp.gain.setValueCurveAtTime(c, t, d);
  } else {
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(g, t + a);
    if (hold) amp.gain.setValueAtTime(g, t + a + hold);
    amp.gain.exponentialRampToValueAtTime(.0003, end);
  }
  side.pan.setValueAtTime(clamp(pan, -1, 1), t);
  if (to !== undefined) side.pan.linearRampToValueAtTime(clamp(to, -1, 1), end);
  if (drive) { const w = S.ctx.createWaveShaper(); w.curve = S.bend; amp.connect(w); w.connect(side); } else amp.connect(side);
  side.connect(S.bus);
  if (echo) { const e = S.ctx.createGain(); e.gain.value = echo; side.connect(e); e.connect(S.send); }
  return { amp, end };
}
/* Let a value wander on its own. */
function wander(S, param, depth, speed, t, end) { const n = S.ctx.createBufferSource(), g = S.ctx.createGain(); n.buffer = S.noise.slow; n.loop = true; n.playbackRate.value = speed; g.gain.value = depth; n.connect(g); g.connect(param); n.start(t, Math.random() * 2); n.stop(end + .02); }
/* A slow sway in pitch, shared by the players of one note. */
function shared(S, hz, depth, t, end) { const o = S.ctx.createOscillator(), g = S.ctx.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(depth, t + .5); o.connect(g); o.start(t); o.stop(end + .02); return g; }
/* Filtered noise: air, smoke, fire, stone. gusts: [how fast, how much] the strength wanders. */
function air(S, t, o) {
  const { amp, end } = voice(S, t, o), src = S.ctx.createBufferSource(), f = S.ctx.createBiquadFilter();
  src.buffer = S.noise[o.kind || 'pink']; src.loop = true; src.playbackRate.value = o.rate || R(.94, 1.06);
  f.type = o.type || 'bandpass'; f.Q.value = o.q ?? .8;
  ride(f.frequency, o.f, t, end - t);
  if (o.roam) wander(S, f.frequency, o.roam[1], o.roam[0], t, end);
  let last = f;
  if (o.gusts) { const m = S.ctx.createGain(); m.gain.value = 1; wander(S, m.gain, o.gusts[1], o.gusts[0], t, end); f.connect(m); last = m; }
  src.connect(f); last.connect(amp);
  src.start(t, Math.random() * 2); src.stop(end + .02);
}
/* Things that ring when struck. Each has its own set of tones: [how high, how strong, how long]. */
const MADE_OF = {
  bronze: [[.5, .45, 1.5], [1, 1, 1], [1.19, .6, .85], [1.5, .42, .7], [2, .5, .6], [2.74, .3, .42], [3.76, .18, .28], [5.1, .09, .16]],
  crystal: [[1, 1, 1], [1.004, .6, 1.1], [2.32, .4, .6], [4.25, .16, .36], [6.63, .07, .2]],
  steel: [[1, .55, 1], [1.41, .5, .95], [2.09, .6, .8], [2.56, .5, .72], [3.39, .42, .6], [4.08, .3, .5], [5.17, .24, .36], [6.3, .15, .28]],
  iron: [[1, 1, 1], [1.52, .8, .7], [2.43, .7, .5], [3.61, .5, .34], [5.2, .3, .2], [7.1, .2, .12]],
  coin: [[1, .6, 1], [1.63, .5, .8], [2.35, .4, .6], [3.4, .25, .4]],
  skin: [[1, 1, 1], [1.59, .55, .55], [2.14, .36, .42], [2.65, .22, .3], [2.92, .14, .24]],
  wood: [[1, 1, 1], [2.57, .4, .45], [4.6, .2, .26]],
  stone: [[1, 1, 1], [1.83, .7, .75], [2.41, .55, .55], [3.2, .4, .4]],
};
function strike(S, t, what, { f, d = .5, g = .2, a = .002, pan = 0, echo = .3, bend = 1, drive }) {
  const longest = d * Math.max(...MADE_OF[what].map(m => m[2])), all = voice(S, t, { a: .0005, hold: longest, d: .03, g: 1, pan, echo, drive }).amp;
  for (const [up, loud, long] of MADE_OF[what]) {
    if (f * up > 13000) continue;
    const amp = S.ctx.createGain(), end = t + a + d * long, w = S.ctx.createOscillator(), p = f * up * R(.994, 1.006);
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(g * loud * .6, t + a); amp.gain.exponentialRampToValueAtTime(.0002, end); amp.connect(all);
    w.frequency.setValueAtTime(p * bend, t);
    if (bend !== 1) w.frequency.exponentialRampToValueAtTime(p, t + .06);
    w.connect(amp); w.start(t); w.stop(end + .02);
  }
}
/* Many players on one note. from: a list of pitches it slides through. */
function section(S, t, { f, spread = [-13, -5, 4, 12], low = [300, 1400, 600], q = .5, vib = 3, ...o }) {
  const { amp, end } = voice(S, t, o), lp = S.ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = q; ride(lp.frequency, low, t, end - t); lp.connect(amp);
  const sway = vib ? shared(S, R(4.6, 5.6), vib, t, end) : null;
  for (const c of spread) { const w = S.ctx.createOscillator(); w.type = 'sawtooth'; w.detune.value = c + R(-2, 2); ride(w.frequency, f, t, end - t); sway?.connect(w.detune); w.connect(lp); w.start(t + R(0, .012)); w.stop(end + .02); }
}
/* A shot, how it rolls off into the distance, and the bullet that arrives. */
function pistol(S, s, pan = 0, to = 0) {
  air(S, s, { kind: 'white', type: 'lowpass', f: [11000, 2400, 500], a: .0006, d: .22, g: 1.1, pan, echo: .9, drive: true }); air(S, s, { f: [1900, 620], q: .5, a: .001, d: .34, g: .9, pan, echo: 1, drive: true }); slam(S, s, { g: .8, f: 58, d: .7, pan, echo: .9 });
  air(S, s + .12, { kind: 'brown', type: 'lowpass', f: [700, 260, 120], a: .05, d: 1.5, g: .6, pan: pan * .4, echo: .9 });                       // rolls off into the distance
  strike(S, s + .08, 'wood', { f: 150, d: .16, g: .5, pan: to, echo: .4 }); grit(S, s + .08, { n: 60, d: .26, g: .5, f: 2400, len: 2, early: 2, pan: to, echo: .3 });
}
const horn = (S, t, f, { g = .2, d = .9, hold = .3, a = .09, bright = 1, echo = .6, pan = 0 } = {}) => {
  section(S, t, { f: [f * .985, f, f, f], spread: [-6, 0, 7], low: [180, 900 * bright, 620 * bright, 260], a, hold, d, g: g * .5, echo, pan, vib: 2 });
  if (!lite) section(S, t, { f: f / 2, spread: [-4, 4], low: [140, 420, 200], a: a * 1.3, hold, d, g: g * .45, echo: echo * .6, pan, vib: 1 });
  air(S, t, { f: f * 3, q: 1.4, a: a * .6, hold, d: d * .5, g: g * .12, pan, echo });                       // breath
};
const bowed = (S, t, notes, { g = .12, a = .5, hold = .4, d = 1.2, low = [260, 1300, 420], echo = .6 } = {}) => notes.forEach((f, i) => section(S, t, { f, low, a, hold, d, g: g / Math.sqrt(notes.length), echo, pan: (i / Math.max(1, notes.length - 1) - .5) * .9, vib: 6 }));
/* A choir: voices shaped by the mouth. ah is open, oh is round, oo is far away and dark. */
const lite = matchMedia('(pointer: coarse)').matches;      // phones: fewer players on each note
const VOWEL = { ah: [[700, 1], [1120, .55], [2500, .22]], oh: [[460, 1], [800, .5], [2400, .1]], oo: [[310, 1], [760, .28], [2200, .05]] };
function choir(S, t, notes, { say = 'ah', g = .2, a = .5, hold = .5, d = 1.4, echo = .9, swell } = {}) {
  notes.forEach((f, i) => {
    const { amp, end } = voice(S, t, { a, hold, d, g: g * 1.7 / Math.sqrt(notes.length), echo, swell, pan: notes.length > 1 ? (i / (notes.length - 1) - .5) * 1.1 : 0 }), mouths = VOWEL[say].slice(0, lite ? 2 : 3).map(([p, k]) => { const b = S.ctx.createBiquadFilter(), v = S.ctx.createGain(); b.type = 'bandpass'; b.frequency.value = p; b.Q.value = 4.5; v.gain.value = k; b.connect(v); v.connect(amp); return b; }), sway = [shared(S, R(4.4, 5.1), R(9, 14), t, end), shared(S, R(5.2, 5.9), R(10, 17), t, end)];
    (lite ? [-9, 9] : [-14, 0, 12]).forEach((c, k) => { const w = S.ctx.createOscillator(); w.type = 'sawtooth'; ride(w.frequency, f, t, end - t); w.detune.value = c + R(-3, 3); sway[k % 2].connect(w.detune); for (const b of mouths) w.connect(b); w.start(t + R(0, .03)); w.stop(end + .02); });
  });
}
/* A string of tiny cracks: fire, ice, stone, paper. len: how long each is, in ms. */
function grit(S, t, { n = 40, d = .8, g = .3, f = 3000, type = 'bandpass', q = .7, pan = 0, to, echo = 0, len = 3, early = 1, drive }) {
  const rate = S.ctx.sampleRate, b = S.ctx.createBuffer(1, Math.ceil(rate * (d + .08)), rate), v = b.getChannelData(0);
  for (let k = 0; k < n; k++) {
    const at = Math.floor(Math.random() ** early * d * rate), size = R(.35, 1.7) * len / 1000 * rate, loud = R(.2, 1) ** 1.8;
    for (let i = 0; i < size * 5 && at + i < v.length; i++) v[at + i] += (Math.random() * 2 - 1) * loud * Math.exp(-i / size);
  }
  const src = S.ctx.createBufferSource(), fl = S.ctx.createBiquadFilter(), { amp } = voice(S, t, { a: .001, hold: d, d: .07, g, pan, to, echo, drive });
  src.buffer = b; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  src.connect(fl); fl.connect(amp); src.start(t);
}

/* ---------- made from those ---------- */
/* A war drum: the skin, the air pushed out of it, and the beater. */
const drum = (S, t, { f = 62, g = .6, d = .55, pan = 0, echo = .45, hard = 1 } = {}) => {
  strike(S, t, 'skin', { f, d, g: g * .6, bend: 1.5, pan, echo });
  air(S, t, { type: 'lowpass', f: [900 * hard, 130], a: .002, d: d * .32, g: g * .75, pan, echo });
  strike(S, t, 'skin', { f: f * 2.7, d: d * .5, g: g * .6, bend: 1.35, pan, echo, drive: true });
  air(S, t, { f: [420 * hard, 230], q: .8, a: .002, d: d * .4, g: g * .8, pan, echo });
  air(S, t, { f: 1500 * hard, q: .6, a: .001, d: .022, g: g * .3 * hard, pan, echo: echo * .6 });
};
/* A heavy blow with the ground giving way under it. */
const slam = (S, t, { g = .8, f = 46, d = 1.1, pan = 0, echo = .6 } = {}) => {
  strike(S, t, 'skin', { f, d, g: g * .7, bend: 2.1, pan, echo: echo * .5, drive: true });
  strike(S, t, 'skin', { f: f * 3.1, d: d * .4, g: g * .5, bend: 1.6, pan, echo, drive: true });
  air(S, t, { f: [700, 260], q: .6, a: .002, d: d * .5, g: g * .7, pan, echo, drive: true });
  air(S, t, { kind: 'brown', type: 'lowpass', f: [1600, 120], a: .003, d: d * .8, g: g * .95, pan, echo, drive: true });
  air(S, t, { type: 'lowpass', f: [5200, 500], a: .001, d: .09, g: g * .5, pan, echo });
};
/* Something moving through air: a body, an edge and a little breath, not quite together. */
const whoosh = (S, t, { d = .34, g = .3, f = 1, pan = 0, to = pan, echo = .18, peak = .5, heavy = .6 } = {}) => {
  air(S, t, { f: [190 * f, 520 * f, 230 * f], q: .7, d: d * 1.1, swell: peak, g: g * heavy * 1.5, pan, to, echo });
  air(S, t + d * .04, { f: [480 * f, 1350 * f, 520 * f], q: 1.1, d, swell: peak, g, pan, to, echo });
  air(S, t + d * .08, { f: [1900 * f, 3600 * f, 2100 * f], q: .7, d: d * .85, swell: peak, g: g * .3, pan, to, echo });
};
/* A card: it slides, and comes down flat on felt. */
const slide = (S, t, { d = .2, g = .2, f = 1, pan = 0, to = pan } = {}) => {
  grit(S, t, { n: 46, d, g: g * .5, f: 2300 * f, q: .6, len: .7, pan, to });
  air(S, t, { f: [700 * f, 1700 * f, 900 * f], q: .7, d: d * 1.15, swell: .55, g: g * .9, pan, to, echo: .06 });
};
const lay = (S, t, { g = .3, f = 1, pan = 0, echo = .08 } = {}) => {
  air(S, t, { type: 'lowpass', f: [1500 * f, 260], a: .001, d: .05, g, pan, echo });
  air(S, t, { f: 2100 * f, q: .8, a: .001, d: .016, g: g * .35, pan });
  strike(S, t, 'wood', { f: 118 * f, d: .1, g: g * .8, pan, echo });
};
/* Light in the air: soft glassy grains that bloom instead of ticking, from one old scale. */
const GLINT = [587.3, 698.5, 784, 880, 1046.5, 1174.7, 1396.9, 1568, 1760, 2093];
const glimmer = (S, t, { n = 14, d = 1, g = .03, up = 1, echo = 1, pan = 0 } = {}) => {
  for (let k = 0; k < n; k++) { const at = t + Math.random() * d, long = R(.25, .7), w = S.ctx.createOscillator(), { amp, end } = voice(S, at, { d: long, swell: .22, g: g * R(.4, 1), pan: clamp(pan + R(-.8, .8), -1, 1), echo }); w.frequency.value = pickOne(GLINT) * up * R(.996, 1.004); w.connect(amp); w.start(at); w.stop(end + .02); }
  air(S, t, { kind: 'white', type: 'highpass', f: [4200, 6400], d: d + .3, swell: .4, g: g * .9, echo, pan });
};
/* Backwards, as if drawn in: it grows until it is cut off. */
const inhale = (S, t, { d = .5, g = .3, f = 1, pan = 0, echo = .4 } = {}) => {
  air(S, t, { f: [260 * f, 1500 * f], q: .9, a: d * .96, d: .05, g, pan, echo });
  air(S, t, { type: 'highpass', f: [2600 * f, 4800 * f], a: d * .96, d: .05, g: g * .22, pan, echo });
};
/* A machine's voice: one tone shaking another so fast that it growls and tears. ratio and index: how rough. */
const growl = (S, t, { f, ratio = 1.5, index = [5, 1], drive = true, ...o }) => {
  const { amp, end } = voice(S, t, { a: .003, drive, ...o }), low = S.ctx.createOscillator(), mod = S.ctx.createOscillator(), dep = S.ctx.createGain(), lp = S.ctx.createBiquadFilter(), fs = [].concat(f, Array.isArray(f) && f.length > 1 ? [] : f), at = q => { const x = q * (fs.length - 1), i = Math.min(fs.length - 2, Math.floor(x)); return fs[i] + (fs[i + 1] - fs[i]) * (x - i); };
  ride(low.frequency, fs, t, end - t); ride(mod.frequency, fs.map(x => x * ratio), t, end - t); ride(dep.gain, index.map((k, i) => k * at(i / (index.length - 1)) * ratio), t, end - t);
  lp.type = 'lowpass'; lp.frequency.value = 7200; mod.connect(dep); dep.connect(low.frequency); low.connect(lp); lp.connect(amp);
  for (const w of [low, mod]) { w.start(t); w.stop(end + .02); }
};
const rocks = (S, t, { n = 60, d = 1, g = .7, pan = 0, early = 1.5 } = {}) => {
  grit(S, t, { n, d, g, f: 330, q: .5, len: 13, early, pan, echo: .4, drive: true });
  grit(S, t, { n: n * .8, d, g: g * .5, f: 1000, q: .6, len: 5, early, pan, echo: .3 });
  for (let i = 0; i < n / 12; i++) strike(S, t + Math.random() ** early * d, 'stone', { f: R(110, 330), d: R(.07, .2), g: g * R(.1, .26), pan: clamp(pan + R(-.5, .5), -1, 1), echo: .4 });
};
const D1 = 36.7, D2 = 73.4, A2 = 110, C3 = 130.8, D3 = 146.8, F3 = 174.6, G3 = 196, A3 = 220, Bb3 = 233.1, C4 = 261.6, D4 = 293.7, F4 = 349.2, Fs4 = 370, A4 = 440, D5 = 587.3;

/* A finished recording from stones.js. blow: when it lands. If it is not made yet, it starts as soon as it is, as long as that is still in time.
   yields: [when, how loud from then on, how quickly], for what has to be heard after it. */
const stone = (S, blow, suit, yields = []) => {
  const T = window.TrinityStones; if (!T) return;
  const go = b => {
    const at = Math.max(blow - T.LEAD, S.ctx.currentTime), late = at - (blow - T.LEAD); if (!b || late > .7) return;
    const s = S.ctx.createBufferSource(), g = S.ctx.createGain(); s.buffer = b; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + .012 + late * .05);
    for (const [when, loud, how] of yields) g.gain.setTargetAtTime(loud, Math.max(when, at + .1), how);
    s.connect(g); g.connect(S.pure); s.start(at, b === ready ? late : 0);
  };
  const ready = T.get(suit); if (ready) go(ready); else T.one(suit)?.then(() => go(T.get(suit)));
};

/* ---------- the sounds ---------- */
const SOUNDS = {
  /* cards */
  cards(S, t, { n = 1, gap = 70, ms = 400, pan = 0, to = 0 }) {
    const step = gap / 1000, fly = clamp(ms / 1000, .12, .5), g = clamp(.4 + step * 7, .45, 1);
    for (let i = 0, k = Math.max(1, Math.round(.045 / Math.max(.001, step))); i < n; i += step ? k : 1) {
      const at = t + i * step, f = R(.86, 1.12);
      slide(S, at, { d: fly * .8, g: .24 * g, f, pan, to });
      whoosh(S, at, { d: fly * .95, g: .13 * g, f: f * .9, pan, to, echo: .12 });
      lay(S, at + fly * .86, { g: .34 * g, f: R(.88, 1.1), pan: to });
      if (!step) break;
    }
  },
  pick(S, t, { pan = 0, off }) { slide(S, t, { d: .07, g: .16, f: off ? .8 : 1.15, pan }); strike(S, t, 'wood', { f: off ? 150 : 190, d: .05, g: .09, pan, echo: .05 }); },
  lift(S, t, { pan = 0 }) { slide(S, t, { d: .13, g: .2, pan }); },
  back(S, t, { pan = 0 }) { slide(S, t, { d: .2, g: .18, f: .85, pan }); lay(S, t + .18, { g: .16, pan }); },
  /* The last seconds of your turn. */
  tick(S, t, { last }) { strike(S, t, 'wood', { f: last ? 880 : 620, d: .07, g: .26, echo: .05 }); },
  no(S, t) { for (const k of [0, .115]) { strike(S, t + k, 'wood', { f: k ? 92 : 104, d: .11, g: .3, echo: .1 }); air(S, t + k, { type: 'lowpass', f: [700, 180], a: .002, d: .06, g: .24 }); } },
  shuffle(S, t) { for (const k of [0, .34]) grit(S, t + k, { n: 60, d: .3, g: .4, f: 1900, q: .6, len: 1.6, pan: k ? .25 : -.25, to: 0 }); slide(S, t + .66, { d: .2, g: .3, f: .8 }); lay(S, t + .84, { g: .45, f: .8 }); },

  /* A card thrown on the table: it cuts the air, and lands with weight. More cards, more weight. */
  throw(S, t, { n = 1, gap = 130, ms = 385, pan = 0, to = 0 }) {
    for (let i = 0; i < Math.min(n, 6); i++) { const at = t + i * gap / 1000, hit = at + ms / 1000, k = 1 + i * .16; slide(S, at, { d: .12, g: .18, pan }); whoosh(S, at + ms / 1000 * .35, { d: ms / 1000 * .72, g: .3, f: .85, peak: .8, pan, to, heavy: 1 }); lay(S, hit, { g: .7 * k, f: .8, pan: to, echo: .25 }); drum(S, hit, { f: 74 - i * 4, g: .34 * k, d: .32, pan: to, echo: .35 }); grit(S, hit, { n: 8, d: .05, g: .3, f: 1300, len: 3, pan: to }); }
  },
  /* First to empty their hand: the crest lands, and a fanfare opens over it. */
/* Lightning close by: the air tears, it cracks, and the thunder rolls away. hard: 0 to 1. */
  thunder(S, t, { hard = .5, pan = 0 }) {
    const g = .6 + .4 * hard;
    air(S, t, { kind: 'white', type: 'highpass', f: [2600, 7200, 3000], a: .0008, d: .09, g: 1.1 * g, pan, echo: .5, drive: true });
    grit(S, t, { n: 90 + 60 * hard, d: .26 + .14 * hard, g: 1 * g, f: 3100, q: .5, len: 1.4, early: 2, pan, echo: .5, drive: true });
    grit(S, t + .03, { n: 36, d: .5 + .3 * hard, g: .9 * g, f: 900, q: .5, len: 7, early: 1.7, pan, echo: .6, drive: true });
    slam(S, t + .012, { g: .85 * g, f: 44 - 6 * hard, d: 1 + .6 * hard, pan: pan * .5, echo: .8 });
    air(S, t + .06, { kind: 'brown', type: 'lowpass', f: [420, 170, 90], a: .05, hold: .3, d: 1.2 + hard, g: 1.3 * g, gusts: [7, .8], pan: pan * .4, echo: .7, drive: true });
  },
  /* The plug is pulled: a heavy switch, and everything that hummed runs down. */
  poweroff(S, t, { ms = 700 }) {
    const d = ms / 1000;
    strike(S, t, 'iron', { f: 150, d: .16, g: .4, echo: .3 }); slam(S, t + .02, { g: .5, f: 46, d: .7, echo: .6 });
    air(S, t + .05, { f: [900, 260, 60], q: 5, a: .02, hold: d * .3, d: d * 1.1, g: .7, echo: .3, drive: true }); air(S, t + .05, { type: 'lowpass', f: [420, 140, 45], a: .02, hold: d * .3, d: d * 1.3, g: .9, drive: true });
    grit(S, t + d * .1, { n: 26, d: d * .5, g: .3, f: 3000, q: .6, len: 1.2, echo: .3 });
  },
  /* It leaps across the table and runs around a frame: a dense, uneven crackle. */
  surge(S, t, { ms = 700, pan = 0 }) {
    const d = ms / 1000;
    this.thunder(S, t, { hard: .8, pan });
    grit(S, t, { n: 420 * d, d: d + .15, g: .75, f: 3600, q: .6, len: .9, pan, to: 0, echo: .4, drive: true });
    air(S, t, { f: [900, 2300, 1500], q: 1.6, a: .03, hold: d * .8, d: .2, g: .42, gusts: [22, 1], pan, to: 0, echo: .4, drive: true });
    air(S, t, { f: [150, 210, 330], q: 2.4, a: .05, hold: d * .85, d: .12, g: .55, gusts: [18, .9], pan, to: 0, drive: true });
  },
  /* Trumpets: three short calls and a long bright chord. */
  trumpet(S, t) {
    const play = (at, f, { hold = .06, d = .12, g = .2, pan = 0 } = {}) => {
      section(S, at, { f: [f * .97, f, f, f], spread: lite ? [0] : [-4, 4], low: [1100, 8200, 5800, 2000], q: 1.6, a: .022, hold, d, g: g * .62, echo: .7, pan, vib: hold > .3 ? 5 : 0 });
      section(S, at, { f: [f * .985, f, f, f], spread: [0], low: [400, 1700, 1300, 500], a: .03, hold, d, g: g * .22, echo: .5, pan, vib: 0 });
      air(S, at, { f: f * 4, q: 1.2, a: .008, d: .05, g: g * .14, pan, echo: .4 });
    };
    const G4 = 392;
    [0, .17, .34].forEach((k, i) => { play(t + k, D4, { g: .2 + .02 * i, pan: -.3 }); play(t + k, A3, { g: .15, pan: .3 }); });
    play(t + .52, G4, { hold: .15, d: .16, g: .22, pan: -.3 }); play(t + .52, D4, { hold: .15, d: .16, g: .17, pan: .3 });
    const e = t + .82; [[D4, .18, .5], [Fs4, .17, .2], [A4, .21, -.2], [D5, .19, -.5]].forEach(([f, g, pan]) => play(e, f, { hold: 1.05, d: .95, g, pan }));
    horn(S, e, D3, { g: .2, a: .05, hold: .9, d: 1.1, bright: 1.2 }); drum(S, t, { f: 60, g: .5, d: .6 }); drum(S, e, { f: 54, g: .85, d: 1.1 }); strike(S, e, 'bronze', { f: D3, d: 2.6, g: .1, echo: 1 });
    for (let i = 0; i < 5; i++) drum(S, t + .5 + i * .064, { f: 74, g: .14 + .05 * i, d: .2 });
  },
  /* Somebody wins. A whole orchestra on three chords, each a step higher than the last: a great blow under every one, deep brass and
     strings, a choir on the last, cymbals and bells over it, in a large hall. song: the song of the victory begins right now, and has
     a key of its own: then only the blows, the cymbals and the air. */
  laurels(S, t, { song = false }) {
    const crash = (at, g, d) => { air(S, at, { type: 'highpass', f: [9500, 6200, 4200], a: .002, d, g: g * .5, echo: .9 }); air(S, at, { f: [5200, 3400], q: .5, a: .004, d: d * .7, g: g * .42, echo: .9, pan: -.25 }); air(S, at, { f: [3600, 2300], q: .7, a: .01, d: d * .85, g: g * .26, echo: 1, pan: .3 }); };
    const boom = (at, g) => { slam(S, at, { g, f: 36, d: 1.7, echo: .9 }); drum(S, at, { f: 73.4, g: g * .62, d: 1.2, pan: -.2, echo: .9 }); drum(S, at + .012, { f: 49, g: g * .7, d: 1.4, pan: .2, echo: .8 }); };
    const LAST = 1.24;
    if (song) { boom(t, 1); crash(t, .9, 2.6); strike(S, t, 'bronze', { f: 73.4, d: 4, g: .13, a: .004, echo: 1 }); inhale(S, t + .5, { d: .7, g: .4, f: .9 }); boom(t + LAST, .8); crash(t + LAST, .7, 3); return; }
    // Each note is played by several: a dark body that opens as they lean into it, the shine on top a little later, and the breath.
    const brass = (at, f, { hold, d, g, pan = 0, shine = 1 }) => {
      section(S, at, { f: [f * .988, f, f, f], spread: lite ? [-7, 6] : [-11, 0, 10], low: [260, 1500 * shine, 1150 * shine, 300], q: .35, a: .055, hold, d, g: g * .60, echo: .85, pan, vib: 2 });
      if (shine > .7) section(S, at + .012, { f: [f * .992, f, f, f], spread: lite ? [0] : [-9, 8], low: [500, 4300 * shine, 2700 * shine, 500], q: .3, a: .09, hold: hold * .85, d: d * .7, g: g * .20, echo: .9, pan: pan * .6, vib: 4 }); air(S, at, { f: f * 3, q: 1, a: .03, d: .14, g: g * .10, pan, echo: .6 });
    };
    const chord = (at, bass, notes, o) => { for (const f of bass) brass(at, f, { ...o, g: o.g * 1.15, shine: .62 }); notes.forEach((f, i) => brass(at + i * .004, f, { ...o, pan: (i / (notes.length - 1) - .5) * 1.1 })); };
    const Bb = 116.54, C = 130.81, D = 146.83;
    boom(t, .85); crash(t, .55, 1.5); chord(t, [Bb / 2, Bb], [Bb * 1.5, Bb * 2, D * 2, Bb * 3], { hold: .34, d: .42, g: .115 }); bowed(S, t, [Bb, D * 2, Bb * 3], { a: .06, hold: .4, d: .5, g: .16, low: [500, 2600, 900], echo: .9 });
    boom(t + .62, .7); chord(t + .62, [C / 2, C], [C * 1.5, C * 2, 329.6, C * 3], { hold: .32, d: .40, g: .12 }); bowed(S, t + .62, [C, 329.6, C * 3], { a: .06, hold: .4, d: .5, g: .17, low: [600, 3000, 1000], echo: .9 });
    for (let i = 0; i < 9; i++) drum(S, t + .74 + i * .055, { f: 73.4, g: .10 + .045 * i, d: .26, pan: i % 2 ? .15 : -.15, echo: .7 }); inhale(S, t + .72, { d: .5, g: .45, f: 1 });
    const e = t + LAST; boom(e, 1.15); crash(e, 1, 3.4); strike(S, e, 'bronze', { f: D / 2, d: 4.4, g: .15, a: .004, echo: 1 });
    chord(e, [D / 2, D], [D * 1.5, D * 2, Fs4, A4, D5], { hold: 1.15, d: 1.7, g: .118, shine: 1.12 }); bowed(S, e, [D, D4, A4, D5], { a: .1, hold: 1.3, d: 1.9, g: .24, low: [700, 3900, 900], echo: 1 }); choir(S, e, [D, D4, A4], { say: 'ah', g: .24, a: .16, hold: 1.2, d: 2, echo: 1 });
    [[D5, 0], [Fs4 * 2, .16], [A4 * 2, .32], [D5 * 2, .5]].forEach(([f, k], i) => strike(S, e + k, 'bronze', { f, d: 2.6, g: .045, a: .003, pan: i % 2 ? .4 : -.4, echo: 1 })); glimmer(S, e + .1, { n: 20, d: 1.6, g: .014 });
  },
  /* A duel is won: the hammer, the shot, the hit, and the cartridges falling on the table. */
  gunshot(S, t, { cock = 480, shot = 860, open = 1420, drop = 1840, pan = 0, to = 0 }) {
    const c = t + cock / 1000, s = t + shot / 1000, o = t + open / 1000, f = t + drop / 1000;
    slide(S, t, { d: .3, g: .22, f: .8, pan });
    const click = (at, k = 1) => { strike(S, at, 'iron', { f: 980 * k, d: .07, g: .22, pan, echo: .3 }); air(S, at, { f: 3000 * k, q: 1, a: .001, d: .02, g: .4, pan, echo: .2 }); };
    click(c, .8); click(c + .1, 1.15);
    pistol(S, s, pan, to);
    whoosh(S, o, { d: .3, g: .18, pan }); click(o + .24, .7); for (let i = 0; i < 6; i++) click(o + .29 + i * .022, 1.3 + i * .03);
    for (let i = 0; i < 6; i++) { const at = f + i * .048, n = R(2300, 3500), e = .9; for (const [k, g] of [[.36, 1], [.64, .55], [.78, .32], [.84, .16]]) { strike(S, at + k * e + R(-.012, .012), 'coin', { f: n * R(.98, 1.02), d: .26 * (.5 + g / 2), g: .13 * g, pan: clamp(pan + R(-.15, .15), -1, 1), echo: .5 }); strike(S, at + k * e, 'wood', { f: 300, d: .04, g: .12 * g, pan }); } }
  },
  /* Roulette: the lights go out, the lamp in the middle comes on, a heart beats faster and the ball ticks round while the light closes in; then nothing at all, and the shot. */
  aimed(S, t, { lock = 2050, shot = 2520, pan = 0, to = 0, miss }) {
    const c = t + lock / 1000, s = t + shot / 1000, whole = lock / 1000;
    if (lock > 600) {
      strike(S, t, 'iron', { f: 96, d: .5, g: .4, echo: .9 }); slam(S, t, { g: .5, f: 44, d: .8, echo: .9 }); air(S, t, { f: [2600, 700], a: .001, d: .06, g: .5, echo: .6 });                                   // the main switch
      strike(S, t + .33, 'steel', { f: 940, d: .12, g: .09, pan, echo: .7 }); air(S, t + .33, { f: 4200, q: 1, a: .001, d: .03, g: .4, pan, echo: .6 }); section(S, t + .33, { f: [98, 98, 98], spread: [-3, 4], low: [900, 700, 500], a: .02, hold: whole - .6, d: .2, g: .02, pan, vib: 0, echo: .3 });      // the lamp hums
      section(S, t + .2, { f: [36.7, 38.9, 46.2], spread: [-9, 0, 8], low: [120, 420, 1300], a: whole * .7, hold: whole * .2, d: .14, g: .24, echo: .4, vib: 1 }); section(S, t + .7, { f: [220, 233, 277], spread: [-14, 11], low: [300, 900, 2600], a: whole * .55, hold: whole * .08, d: .12, g: .05, echo: .7, vib: 5 });
      for (let at = t + .45, gap = .56; at < c - .05; at += gap, gap = Math.max(.24, gap * .84)) { const q = (at - t) / whole; drum(S, at, { f: 52, g: .3 + .4 * q, d: .2, echo: .3 }); drum(S, at + gap * .3, { f: 46, g: .18 + .26 * q, d: .16, echo: .3 }); }
      for (let at = t + .5, n = 0; at < c - .03; n++) { const q = (at - t) / whole; strike(S, at, 'wood', { f: 1250 + (n % 2) * 180, d: .025, g: .10 + .08 * q, pan: Math.sin(n * .9) * .7 * (1 - q) + to * q, echo: .25 }); at += .065 + .11 * q * q; }
      strike(S, c, 'iron', { f: 860, d: .08, g: .26, pan: to, echo: .6 }); air(S, c, { f: 3000, q: 1, a: .001, d: .025, g: .42, pan: to, echo: .5 });                                                       // cocked
    }
    pistol(S, s, pan, to); if (miss) { strike(S, s + .06, 'steel', { f: 1480, d: 1.1, g: .16, pan: to, echo: .8 }); air(S, s + .08, { f: [5200, 1500], q: 5, a: .004, d: .42, g: .5, pan: to, echo: .8 }); }
  },
  /* The magazine of Roulette comes to the table, and a round clicks out of it. */
  magazine(S, t) { slide(S, t, { d: .3, g: .16, f: .9 }); strike(S, t + .34, 'iron', { f: 420, d: .1, g: .22, echo: .3 }); strike(S, t + .35, 'wood', { f: 160, d: .1, g: .3, echo: .2 }); air(S, t + .34, { f: 2200, q: 1, a: .001, d: .03, g: .34, echo: .2 }); },
  unclip(S, t) {
    strike(S, t, 'iron', { f: 1380 * R(.97, 1.03), d: .06, g: .22, echo: .25 }); air(S, t, { f: 3600, q: 1.2, a: .001, d: .018, g: .46, echo: .2 });
    strike(S, t + .055, 'iron', { f: 880, d: .07, g: .17, echo: .25 }); air(S, t + .055, { f: 2500, q: 1.2, a: .001, d: .022, g: .34, echo: .2 }); strike(S, t + .06, 'steel', { f: 2100, d: .16, g: .022, echo: .4 });
  },
  /* One of the last three rounds of Roulette: a dark alarm that rolls out over the table, as often as waves run. */
  alarm(S, t, { left = 3 }) {
    for (let i = 0; i < 5 - left; i++) { const c = t + .05 + i * .19, g = 1 - i * .16; drum(S, c, { f: 47, g: .62 * g, d: .55, echo: .7 }); section(S, c, { f: [116.5, 110, 98], spread: [-9, 0, 8], low: [900, 420, 160], a: .008, hold: .05, d: .5, g: .13 * g, echo: .8, vib: 0 }); strike(S, c, 'iron', { f: 233 + (3 - left) * 26, d: .5, g: .07 * g, echo: .8 }); }
  },
  /* Points run into a bar: small bells, higher and higher, or lower when they are lost. */
  tally(S, t, { ms = 1100, down = false }) { const n = 15; for (let i = 0; i < n; i++) { const q = i / (n - 1), k = t + .26 + ms / 1000 * (1 - Math.sqrt(1 - q * .96)); strike(S, k, down ? 'iron' : 'bronze', { f: down ? 330 * 2 ** (-q) : 440 * 2 ** (Math.round(q * 14) / 7), d: down ? .16 : .3, g: down ? .15 : .08, a: .002, pan: -.3 + .6 * q, echo: .35 }); } },
  /* A new rank: the seams heat up, plate after plate is unlocked, the metal is drawn into a whirl, and the new armour is hammered together. All in ms from now. */
  rise(S, t, { hot = 700, pops = [], away = 2650, call = 3500, sets = [], last = 6500 }) {
    const at = ms => t + ms / 1000, E = at(last), whirl = (last - away) / 1000;
    slam(S, t, { g: .3, f: 46, d: .8, echo: .8 }); section(S, t, { f: [73.4, 73.4, 77.8], spread: [-8, 0, 7], low: [180, 520, 300], a: .5, hold: (away - 900) / 1000, d: .9, g: .13, echo: .7, vib: 2 });
    air(S, at(hot), { f: [900, 5200, 3000], q: 1.1, a: .4, hold: .1, d: .5, g: .22, echo: .5 }); grit(S, at(hot), { n: 60, d: .6, g: .3, f: 3600, len: 2, echo: .3 });
    pops.forEach(([ms, pan], i) => { const c = at(ms); strike(S, c, 'steel', { f: 520 + (i % 5) * 74, d: .22, g: .13, pan, echo: .5 }); strike(S, c, 'iron', { f: 190 + (i % 4) * 26, d: .16, g: .26, pan, echo: .4 }); air(S, c + .012, { f: [4200, 1300], q: .8, a: .002, d: .16, g: .24, pan, echo: .4 }); });
    whoosh(S, at(away), { d: 1, g: .4, f: .7 }); air(S, at(away + 500), { f: [260, 700, 1900, 3400], q: 1.2, a: whirl * .8, hold: .05, d: .25, g: .34, gusts: [9, .4], echo: .4 });
    section(S, at(away + 400), { f: [73.4, 110, 146.8], spread: [-10, 0, 9], low: [140, 500, 2600], a: whirl * .85, hold: .05, d: .2, g: .2, echo: .5, vib: 3 }); whoosh(S, at(call), { d: 1, g: .36, f: 1.2 });
    sets.forEach((ms, i) => { const c = at(ms), q = i / Math.max(1, sets.length - 1), pan = Math.sin(q * 6.28) * .6; strike(S, c, 'iron', { f: 150 + 90 * q, d: .24, g: .28 + .1 * q, pan, echo: .4 }); strike(S, c, 'steel', { f: [587, 659, 740, 880][i % 4] * (1 + Math.floor(i / 8) * .5), d: .4, g: .055 + .03 * q, pan, echo: .7 }); if (i % 2 === 0) drum(S, c, { f: 60 + 20 * q, g: .3 + .25 * q, d: .24, echo: .3 }); });
    slam(S, E, { g: 1.1, f: 38, d: 1.7, echo: .9 }); strike(S, E, 'bronze', { f: 73.4, d: 4.2, g: .16, a: .003, echo: 1 }); air(S, E, { type: 'highpass', f: [9000, 5200], a: .002, d: 2.2, g: .3, echo: .9 });
    for (const f of [146.8, 220, 293.7, 370, 587.3]) section(S, E, { f: [f * .99, f, f], spread: [-9, 0, 9], low: [300, 3400, 700], a: .04, hold: .9, d: 1.7, g: .085, echo: .9, vib: 3 });
    [[587.3, .1], [740, .24], [880, .38], [1174.7, .54]].forEach(([f, k], i) => strike(S, E + k, 'bronze', { f: f * 2, d: 2.2, g: .05, a: .002, pan: i % 2 ? .4 : -.4, echo: 1 })); glimmer(S, E + .1, { n: 24, d: 1.8, g: .016 });
  },
  /* The rounds of a duel: a cartridge clicks into its place, and one is fired, a small shot, and its case drops. */
  /* A wheel of fortune: the clicks come slower and slower. */
  ratchet(S, t, { n = 12, d = .8 }) { for (let i = 0; i < n; i++) { const at = t + d * (1 - Math.sqrt(1 - ((i + 1) / n) ** 2 * .98)) ; strike(S, at, 'wood', { f: 620 - i * 14, d: .05, g: .12 + .12 * i / n, echo: .12 }); air(S, at, { f: 3000, q: 1, a: .001, d: .02, g: .16, echo: .1 }); } strike(S, t + d + .04, 'bronze', { f: 520, d: .7, g: .1, echo: .5 }); },
  bullet(S, t) { strike(S, t + .2, 'iron', { f: 1150, d: .08, g: .2, echo: .3 }); air(S, t + .2, { f: 3200, q: 1, a: .001, d: .025, g: .34, echo: .2 }); strike(S, t + .23, 'wood', { f: 190, d: .06, g: .2, echo: .1 }); },
  spent(S, t) {
    air(S, t, { kind: 'white', type: 'lowpass', f: [8000, 1700, 420], a: .0006, d: .16, g: .5, echo: .7, drive: true }); drum(S, t, { f: 74, g: .4, d: .3 });
    for (const [k, g] of [[.5, 1], [.68, .5], [.78, .28]]) strike(S, t + k, 'coin', { f: 2850 * R(.98, 1.02), d: .24, g: .11 * g, echo: .5 });
  },

  /* the opening and turns */
  count(S, t) { drum(S, t, { f: 66, g: .55, d: .6 }); strike(S, t, 'bronze', { f: D3, d: 1, g: .03, echo: .8 }); },
  go(S, t) { drum(S, t, { f: 58, g: .7, d: .7 }); drum(S, t + .11, { f: 82, g: .4, d: .4 }); horn(S, t + .02, D3, { g: .2, a: .05, hold: .18, d: .6 }); strike(S, t, 'steel', { f: 610, d: .9, g: .035, echo: .8 }); },
  first(S, t, { me }) { whoosh(S, t, { d: .4, g: .2, f: .8 }); if (me) { strike(S, t + .1, 'bronze', { f: D4, d: 1.5, g: .09, a: .006, echo: .8 }); } else drum(S, t + .1, { f: 74, g: .3, d: .4 }); },
  turn(S, t) { strike(S, t, 'bronze', { f: A3, d: 1.5, g: .075, a: .008, echo: .8 }); strike(S, t + .02, 'crystal', { f: 880, d: 1, g: .018, a: .012, echo: 1 }); air(S, t, { f: [500, 1100, 600], d: .5, swell: .35, g: .05, echo: .6 }); },
  pass(S, t) { air(S, t, { f: [520, 300], q: .7, d: .26, swell: .3, g: .22, echo: .1 }); strike(S, t + .06, 'wood', { f: 98, d: .1, g: .2, echo: .1 }); },
  more(S, t) { strike(S, t, 'crystal', { f: D5, d: .9, g: .05, a: .02, echo: .9 }); strike(S, t, 'bronze', { f: D4, d: .8, g: .035, a: .01, echo: .7 }); },
  added(S, t) { strike(S, t, 'bronze', { f: A3, d: .9, g: .07, a: .004, echo: .7 }); strike(S, t + .03, 'crystal', { f: 880, d: .9, g: .035, a: .012, echo: .9 }); drum(S, t, { f: 88, g: .22, d: .25 }); },

  /* 1 and 2: something large changes places */
  /* A hand drawn through still water: a soft rush, the wake lapping after it, and a few drops. */
  water(S, t, { ms = 950, n = 1, pan = 0, to = 0 }) {
    const d = ms / 1000;
    for (let k = 0; k < n; k++) {
      const s = t + k * d, a = k % 2 ? to : pan, b = k % 2 ? pan : to;
      air(S, s, { f: [340, 820, 520], q: .9, d: d * 1.25, swell: .45, g: .55, gusts: [9, .45], roam: [6, 170], pan: a, to: b, echo: .35 });
      air(S, s + .05, { type: 'highpass', f: [2300, 3600, 2600], d: d * 1.2, swell: .5, g: .13, gusts: [16, .8], pan: a, to: b, echo: .3 });
      air(S, s + d * .55, { f: [420, 260, 340, 220], q: 1.1, d: 1.5, swell: .3, g: .34, gusts: [4, .8], pan: b * .6, echo: .5 });      // lapping
      for (let i = 0; i < 15; i++) { const q = Math.random(), at = s + .06 + q * d * 1.35, f = R(330, 900), w = S.ctx.createOscillator(), { amp, end } = voice(S, at, { a: .006, d: R(.05, .13), g: R(.02, .07), pan: a + (b - a) * Math.min(1, q * 1.3) + R(-.15, .15), echo: .5 }); w.frequency.setValueAtTime(f, at); w.frequency.exponentialRampToValueAtTime(f * R(1.5, 2.3), end); w.connect(amp); w.start(at); w.stop(end + .02); }
    }
  },
  trade(S, t) {
    whoosh(S, t, { d: .75, g: .4, f: .6, pan: -.8, to: .8, heavy: 1.1, echo: .4 }); whoosh(S, t + .1, { d: .75, g: .36, f: .85, pan: .8, to: -.8, heavy: 1, echo: .4 });
    strike(S, t + .55, 'bronze', { f: D3, d: 1.4, g: .1, a: .01, echo: .8 }); glimmer(S, t + .4, { n: 8, d: .6, g: .018 });
  },
  /* 3 */
  gather(S, t) { grit(S, t, { n: 90, d: .42, g: .4, f: 1700, q: .6, len: 1.8, pan: .7, to: 0 }); inhale(S, t, { d: .42, g: .26, f: .7, pan: .3 }); lay(S, t + .43, { g: .36, f: .85 }); },
  /* 4: the colour goes out like a pulse of power, each suit a stone of its own (stones.js) */
  /* The slot machine: the arm is pulled, three drums run, and each of them falls into place with a blow and a bell. stops: ms from now. tones: how rare each one is, 0 to 2. */
  reels(S, t, { stops = [1500, 2100, 2850], tones = [0, 0, 0] }) {
    strike(S, t, 'iron', { f: 190, d: .22, g: .22, echo: .2 }); strike(S, t + .07, 'steel', { f: 620, d: .12, g: .08, echo: .2 }); drum(S, t + .02, { f: 82, g: .34, d: .2, echo: .2 });
    stops.forEach((ms, r) => {
      const c = t + ms / 1000, pan = (r - 1) * .42, V = 14.5; let at = t + .1, gap = .1;
      air(S, t + .04, { f: [240, 620, 560, 260], q: .9, a: .25, hold: ms / 1000 - .72, d: .5, g: .10, gusts: [15, .35], pan, echo: .12 }); section(S, t + .04, { f: [46, 92, 88, 52].map(f => f * (1 + r * .02)), spread: [-7, 6], low: [180, 460, 420, 160], a: .25, hold: ms / 1000 - .72, d: .45, g: .045, pan, echo: .1, vib: 0 });
      // The clatter of the drum is drawn into one buffer: a hundred small sounds one by one are too much for an ordinary computer.
      const rate = S.ctx.sampleRate, b = S.ctx.createBuffer(1, Math.ceil((ms / 1000 + .1) * rate), rate), L = b.getChannelData(0), t1 = at;
      while (at < c - .02) {
        const left = c - at, near = left < .42, f = R(1500, 1720) + r * 160, from = Math.floor((at - t1) * rate), n = Math.floor(.045 * rate); let was = 0;
        for (let q = 0; q < n && from + q < L.length; q++) { const u = q / rate, x = Math.random() * 2 - 1, high = x - was; was = x; L[from + q] += (near ? .05 : .025) * Math.exp(-u * 105) * (Math.sin(6.283 * f * u) + .6 * Math.sin(6.283 * f * 2.09 * u) + .4 * Math.sin(6.283 * f * 3.39 * u)) + (near ? .05 : .026) * Math.exp(-u * 260) * high; }
        gap = Math.max(1 / V, near ? 1 / V + (.42 - left) * .34 : 1 / V, .1 - (at - t) * .16); at += gap;
      }
      const w = S.ctx.createBufferSource(); w.buffer = b; w.connect(voice(S, t1, { a: .001, hold: ms / 1000, d: .05, g: 1, pan, echo: .08 }).amp); w.start(t1);
      // It falls into place.
      const n = tones[r], base = [587.3, 740, 880][r]; slam(S, c, { g: .36 + .1 * n, f: 58, d: .42, pan, echo: .25 }); strike(S, c, 'iron', { f: 168 + r * 14, d: .34, g: .24, pan, echo: .25 }); lay(S, c, { g: .3, f: 1.05, pan });
      for (const [f, g, k] of [[base, .085, 0], [base * 1.5, .05, .012], ...(n > 0 ? [[base * 2, .05, .07]] : []), ...(n > 1 ? [[base * 2.52, .05, .14], [base * 3, .045, .21]] : [])]) strike(S, c + k, 'bronze', { f, d: 1.1 + n * .5, g, a: .002, pan, echo: .7 }); if (n > 1) { drum(S, c, { f: 49, g: .7, d: .8, echo: .7 }); glimmer(S, c + .05, { n: 18, d: .9, g: .018, pan }); }
    });
    const e = t + stops[2] / 1000 + .1; [587.3, 740, 880, 1174.7].forEach((f, i) => strike(S, e + i * .075, 'bronze', { f, d: 1.5, g: .055, a: .002, pan: (i - 1.5) * .25, echo: .9 }));
  },
  wheel(S, t) { stone(S, t + .1, 'wheel'); },
  /* two 4s: the power is heard once. It gives way when the chains come, chains ms from now, and lies far behind when the lock shuts, shut ms from now. */
  signal(S, t, { suit = 'luck', chains, shut }) { stone(S, t, suit, chains ? [[t + chains / 1000, .34, .16], [t + shut / 1000 - .12, .1, .07]] : []); },
  /* Heavy links, dragged in from both sides until they are tight. No hall around them: they are right in front of you. */
  chains(S, t, { ms = 520 }) {
    const d = ms / 1000;
    air(S, t, { f: [180, 420, 260], q: .8, d: d * 1.05, swell: .7, g: .45, pan: -.6, to: .6, gusts: [3, .5] });
    for (let i = 0; i < 13; i++) { const u = i / 13, pan = (i % 2 ? 1 : -1) * (1 - u) * .8, f = R(170, 240) + 150 * u; strike(S, t + u * d * .92 + R(0, .014), 'iron', { f, d: R(.05, .1), g: R(.1, .19), pan, echo: 0 }); }
    grit(S, t, { n: 80, d: d * .95, g: .5, f: 950, q: .6, len: 4, pan: -.4, to: .4, drive: true });
  },
  /* The lock: the shackle runs down over its teeth, half a ton of iron falls shut, and the bolt is driven home. Dry and close, so that it is one blow and nothing comes after it. */
  clank(S, t) {
    [.2, .15, .105, .065].forEach((k, i) => { if (t - k < S.ctx.currentTime) return; strike(S, t - k, 'iron', { f: 560 - i * 70, d: .035, g: .1 + i * .035, echo: 0 }); air(S, t - k, { f: 2100, q: 1.2, a: .001, d: .014, g: .2 + i * .06 }); });
    strike(S, t, 'skin', { f: 40, d: .95, g: .95, bend: 2.3, echo: 0, drive: true }); strike(S, t, 'skin', { f: 88, d: .4, g: .7, bend: 1.7, echo: 0, drive: true });      // the weight
    air(S, t, { kind: 'brown', type: 'lowpass', f: [2000, 110], a: .002, d: .45, g: 1.15, drive: true });
    strike(S, t, 'iron', { f: 69, d: 1.15, g: .5, echo: .1, drive: true }); strike(S, t, 'iron', { f: 113, d: .62, g: .44, echo: .1, drive: true }); strike(S, t, 'steel', { f: 187, d: .3, g: .17, echo: 0 });      // the iron
    strike(S, t, 'stone', { f: 98, d: .2, g: .5, echo: 0, drive: true }); air(S, t, { f: 2600, q: .6, a: .0008, d: .03, g: .8 }); air(S, t, { f: 760, q: .7, a: .001, d: .07, g: .7, drive: true });
    const b = t + .155; strike(S, b, 'iron', { f: 176, d: .17, g: .42, echo: 0, drive: true }); strike(S, b, 'skin', { f: 71, d: .22, g: .55, bend: 1.5, echo: 0, drive: true }); air(S, b, { f: 1500, q: .8, a: .001, d: .028, g: .6 });      // the bolt
    strike(S, t + .29, 'iron', { f: 610, d: .05, g: .1, echo: 0 }); air(S, t + .29, { f: 2900, q: 1.4, a: .001, d: .012, g: .16 });
  },
  unlock(S, t) { strike(S, t, 'iron', { f: 330, d: .12, g: .2 }); strike(S, t + .1, 'iron', { f: 190, d: .35, g: .24, echo: .6 }); for (let i = 0; i < 8; i++) strike(S, t + .16 + i * .045, 'iron', { f: R(330, 640), d: R(.06, .14), g: .1 * (1 - i / 11), echo: .3 }); air(S, t + .14, { f: [700, 280], d: .5, swell: .2, g: .2, echo: .3 }); },
  rattle(S, t) { for (let i = 0; i < 7; i++) strike(S, t + i * .06 + R(0, .015), 'iron', { f: R(260, 520), d: .1, g: R(.09, .17), pan: i % 2 ? .25 : -.25, echo: .35 }); strike(S, t, 'iron', { f: 128, d: .3, g: .2, echo: .5 }); },
  /* 5 */
  /* A 5 without fire: the void, dust, and pieces (vanish.js). The moments are those of the picture. */
  maw(S, t, { ms = 2050, pan = 0, to = 0 }) {
    const d = ms / 1000;
    slam(S, t + .02, { g: .5, f: 40, d: .9, pan, echo: .7 }); air(S, t, { kind: 'brown', type: 'lowpass', f: [90, 260, 700], a: .1, hold: d * .22, d: d * .16, g: 1, gusts: [9, .6], pan, echo: .5, drive: true });
    inhale(S, t + d * .1, { d: d * .38, g: .5, f: .7, pan }); section(S, t, { f: [D2, D2 * 1.03, D3 * .98], low: [120, 700, 200], a: d * .3, d: d * .25, g: .12, echo: .8, vib: 5, pan });
    slam(S, t + d * .49, { g: .8, f: 52, d: .5, pan, echo: .6 }); air(S, t + d * .49, { type: 'lowpass', f: [2600, 300], a: .002, d: .16, g: .7, pan, echo: .6 });      // it snaps shut
    air(S, t + d * .52, { type: 'lowpass', f: [200, 900, 400], a: d * .1, hold: d * .1, d: d * .2, g: .45, gusts: [8, .5], pan: to, echo: .6 }); slam(S, t + d * .95, { g: .45, f: 60, d: .4, pan: to, echo: .5 });
  },
  ashes(S, t, { ms = 2250, pan = 0, to = 0 }) {
    const d = ms / 1000;
    grit(S, t + .04, { n: 260, d: d * .42, g: .5, f: 3400, q: .5, len: .7, pan, to, echo: .3 }); grit(S, t + .02, { n: 40, d: d * .3, g: .5, f: 1100, q: .6, len: 2, pan, echo: .3 });
    air(S, t, { f: [500, 1500, 700], q: .5, d: d * .95, swell: .4, g: .7, gusts: [2.2, .5], pan, to, echo: .5 });
    grit(S, t + d * .5, { n: 200, d: d * .45, g: .36, f: 4600, q: .6, len: .5, pan: to, echo: .4 }); glimmer(S, t + d * .8, { n: 6, d: .4, g: .018, pan: to });
  },
  shards(S, t, { ms = 2150, pan = 0, to = 0 }) {
    const d = ms / 1000, b = t + d * .24, h = t + d * .94;
    strike(S, t, 'stone', { f: 210, d: .12, g: .42, pan, echo: .4, drive: true }); grit(S, t + .02, { n: 26, d: d * .22, g: .7, f: 2300, q: .7, len: 2, pan, echo: .3, drive: true });      // cracks run
    slam(S, b, { g: .75, f: 62, d: .45, pan, echo: .5 }); air(S, b, { f: [3200, 1300], q: .4, a: .001, d: .16, g: .75, pan, echo: .5, drive: true }); grit(S, b, { n: 34, d: .5, g: .8, f: 2000, q: .5, len: 3.6, early: 2, pan, echo: .5 });
    for (let i = 0; i < 9; i++) strike(S, b + R(0, 1) ** 2 * .7, 'crystal', { f: R(700, 2100), d: R(.1, .35), g: R(.02, .05), pan: pan + R(-.4, .4), echo: .5 });
    air(S, t + d * .56, { f: [400, 1500], q: .7, a: d * .3, d: .08, g: .45, pan, to, echo: .4 }); for (let i = 0; i < 7; i++) strike(S, h - R(0, .3) ** 1.2 * d * .5, 'stone', { f: R(260, 520), d: .06, g: .14, pan: to, echo: .3 });      // and home
    strike(S, h, 'bronze', { f: D4, d: .9, g: .12, pan: to, echo: .7 }); strike(S, h, 'stone', { f: 150, d: .14, g: .4, pan: to, echo: .4 });
  },
  scorch(S, t, { ms = 850, pan = 0 }) {
    const d = ms / 1000;
    air(S, t, { type: 'lowpass', f: [180, 1900, 500], d: .5, swell: .22, g: .85, pan, echo: .4, drive: true });                    // it catches
    strike(S, t + .05, 'skin', { f: 52, d: .4, g: .4, bend: 1.8, pan });
    air(S, t + .06, { kind: 'brown', type: 'lowpass', f: [700, 520, 240], a: .12, hold: d * .55, d: d * .7, g: .95, gusts: [1.6, .6], pan, echo: .25, drive: true });
    air(S, t + .06, { f: [1500, 2300, 1100], q: .5, a: .1, hold: d * .4, d: d * .7, g: .15, gusts: [2.4, .7], pan, echo: .2 });
    grit(S, t + .06, { n: 46, d: d * 1.15, g: .7, f: 1700, q: .5, len: 2.6, pan, echo: .25 }); grit(S, t + .1, { n: 9, d: d * 1.1, g: .8, f: 620, q: .6, len: 7, pan, echo: .3 });
  },
  revive(S, t, { ms = 560, pan = 0 }) {      // drawn back together, and born again
    const d = ms / 1000;
    inhale(S, t, { d: d * .92, g: .34, f: .8, pan }); air(S, t, { type: 'lowpass', f: [200, 1400], a: d * .85, d: .2, g: .4, gusts: [2, .5], pan, echo: .4 });
    strike(S, t + d * .92, 'bronze', { f: D3, d: 2, g: .15, a: .005, pan, echo: 1 }); drum(S, t + d * .92, { f: 60, g: .42, d: .5, pan }); glimmer(S, t + d * .8, { n: 13, d: .8, g: .026, pan });
  },
  /* 6: lightning feels its way across the table and strikes. Sharper and shorter than the thunder of a victory. */
  fork(S, t, { ms = 150, pan = 0, to = 0 }) {
    const d = ms / 1000, h = t + d;
    grit(S, t, { n: 46, d: d + .05, g: .5, f: 4200, q: .7, len: .8, pan, to, echo: .3, drive: true });
    air(S, h, { kind: 'white', type: 'highpass', f: [2900, 7600, 3400], a: .0008, d: .07, g: .75, pan: to, echo: .5, drive: true });
    grit(S, h, { n: 80, d: .3, g: .7, f: 3000, q: .5, len: 1.4, early: 2, pan: to, echo: .5, drive: true });
    slam(S, h + .01, { g: .55, f: 48, d: .7, pan: to * .5, echo: .6 });
    air(S, h + .05, { kind: 'brown', type: 'lowpass', f: [400, 170, 95], a: .04, hold: .1, d: .75, g: .7, gusts: [8, .8], pan: to * .4, echo: .6, drive: true });
  },
  /* 8 in a duel: a rune draws itself in a ring */
  again(S, t, { ms = 620 }) {
    const d = ms / 1000;
    whoosh(S, t, { d: d * .6, g: .24, f: .8, pan: -.8, to: .8, echo: .4 }); whoosh(S, t + d * .45, { d: d * .6, g: .24, f: 1, pan: .8, to: -.8, echo: .4 });
    section(S, t, { f: [D3, D3 * 1.004], low: [200, 1500, 500], a: d * .9, d: .5, g: .1, echo: .7, vib: 8 });
    strike(S, t + d * .97, 'bronze', { f: D4, d: 1.6, g: .11, a: .004, echo: .9 }); glimmer(S, t + d * .9, { n: 7, d: .4, g: .02 });
  },
  /* 7: each one in the chain weighs more */
  penalty(S, t, { n = 2 }) {
    const k = clamp(n / 2, 1, 6), root = D2 * 2 ** ([0, 1, 3, 5, 6, 8][Math.ceil(k) - 1] / 12);
    drum(S, t, { f: 60 - 2 * k, g: .5 + .06 * k, d: .6 + .07 * k }); drum(S, t + .16, { f: 54 - 2 * k, g: .6 + .06 * k, d: .7 + .08 * k });
    horn(S, t + .15, root * 2, { g: .17 + .025 * k, a: .06, hold: .2 + .04 * k, d: .7, bright: .8 + .12 * k }); if (k > 1) horn(S, t + .15, root * 3, { g: .1 + .02 * k, a: .07, hold: .2, d: .7 });
    if (k > 1) rocks(S, t + .16, { n: 12 * k, d: .5, g: .16 * k });
  },
  /* on the way to the next game */
  tide(S, t, { pool = 1500, wave = 1150 }) {
    const a = pool / 1000, b = wave / 1000;
    air(S, t, { f: [170, 420, 760], q: .8, d: a * 1.3, swell: .8, g: .7, gusts: [7, .6], roam: [4, 140], echo: .4 }); air(S, t, { kind: 'brown', type: 'lowpass', f: [90, 260], d: a * 1.3, swell: .8, g: .8, echo: .3 }); for (let i = 0; i < 9; i++) air(S, t + i * a / 9, { f: [500 - i * 20, 900], q: 5, d: .26, swell: .4, g: .1 + i * .012, pan: Math.sin(i * 1.7) * .8, echo: .4 });
    air(S, t + a * .8, { f: [200, 1100, 2400, 500], q: .5, d: b * 1.5, swell: .5, g: 1, pan: -.8, to: .8, echo: .5, drive: true }); air(S, t + a * .85, { kind: 'white', type: 'highpass', f: [1800, 4200, 1600], d: b * 1.5, swell: .55, g: .3, gusts: [18, .5], pan: -.8, to: .8, echo: .5 }); slam(S, t + a + b * .55, { g: .7, f: 44, d: 1.3 });
    air(S, t + a + b, { kind: 'brown', type: 'lowpass', f: [420, 200, 240], d: 3, swell: .3, g: .7, gusts: [1.2, .5], echo: .6 }); for (let i = 0; i < 26; i++) { const s = t + a + b + Math.random() * 2.4, f = R(260, 720), w = S.ctx.createOscillator(), { amp, end } = voice(S, s, { a: .006, d: R(.06, .14), g: R(.03, .08), pan: R(-.8, .8), echo: .5 }); w.frequency.setValueAtTime(f, s); w.frequency.exponentialRampToValueAtTime(f * 1.9, s + .1); w.connect(amp); w.start(s); w.stop(end + .02); }
  },
  /* Deep under water: the glass groans, ticks, and gives way. */
  pressure(S, t, { ms = 1250 }) {
    const d = ms / 1000; air(S, t, { kind: 'brown', type: 'lowpass', f: [90, 160, 320], d: d * 1.1, swell: .9, g: .9, gusts: [3, .4], echo: .5, drive: true });
    for (const [q, f] of [[.22, 96], [.52, 118], [.76, 142]]) { strike(S, t + d * q, 'stone', { f, d: .3, g: .22, echo: .8, bend: 1.3 }); strike(S, t + d * q + .03, 'crystal', { f: f * 11, d: .22, g: .05, echo: .7 }); }
    grit(S, t + d * .5, { n: 34, d: d * .5, g: .5, f: 2600, q: .8, len: 1.6, echo: .4 }); slam(S, t + d, { g: .7, f: 48, d: .8 });
  },
  riffle(S, t, { ms = 1500, n = 30 }) { const d = ms / 1000; for (let i = 0; i < n; i++) { const s = t + (i / n) * d * .9 + R(0, .015), p = Math.sin(i * .9) * .7; slide(S, s, { d: .12, g: .16, f: R(.85, 1.2), pan: p }); lay(S, s + .07, { g: .2, f: R(.85, 1.15), pan: p }); } whoosh(S, t, { d, g: .3, f: .8, pan: -.5, to: .5, heavy: 1 }); },
  drapes(S, t, { ms = 1150, open }) {
    const d = ms / 1000; air(S, t, { kind: 'brown', type: 'lowpass', f: [300, 900, 260], d: d * 1.1, swell: open ? .35 : .65, g: .9, gusts: [5, .4], echo: .3 }); air(S, t, { f: [500, 1300, 600], q: .6, d: d * 1.05, swell: open ? .3 : .6, g: .34, gusts: [9, .5], pan: open ? 0 : -.6, to: open ? .6 : 0, echo: .3 }); grit(S, t, { n: 60, d: d * .9, g: .16, f: 2600, len: 1.2, echo: .2 });
    for (let i = 0; i < 9; i++) strike(S, t + (i / 9) ** .8 * d * .9, 'iron', { f: R(900, 1400), d: .07, g: .035, pan: R(-.6, .6), echo: .5 }); if (!open) { drum(S, t + d, { f: 54, g: .6, d: .7 }); horn(S, t + d + .06, D3, { g: .2, d: .8, hold: .2 }); horn(S, t + d + .06, F3 * 1.0595, { g: .13, d: .8, hold: .2 }); horn(S, t + d + .06, A3, { g: .13, d: .8, hold: .2 }); }
  },
  page(S, t, { ms = 1500 }) { const d = ms / 1000; air(S, t, { f: [700, 1900, 900], q: .6, d: d * .95, swell: .45, g: .5, gusts: [12, .5], pan: .7, to: -.6, echo: .25 }); air(S, t, { type: 'highpass', f: [2400, 4600, 2600], d: d * .9, swell: .4, g: .16, gusts: [21, .7], pan: .7, to: -.6, echo: .2 }); grit(S, t, { n: 120, d: d * .85, g: .34, f: 3100, q: .5, len: 1.1, pan: .7, to: -.6, echo: .15 }); lay(S, t + d * .93, { g: .8, f: .5, pan: -.4, echo: .3 }); air(S, t + d * .9, { type: 'lowpass', f: [700, 150], a: .01, d: .3, g: .5, pan: -.4, echo: .3 }); },
  /* Battle Royale: the cards of a player who is out fall all around, are lifted, and fly to whoever did it */
  loot(S, t, { fall = 620, spread = 200, rest = 420, lift = 520, pull = 1300, n = 8, pan = 0, to = 0 }) {
    const a = fall / 1000, b = spread / 1000, c = (rest + spread) / 1000 + a, d = lift / 1000, e = pull / 1000, few = Math.min(14, n);
    whoosh(S, t, { d: a * .8, g: .4, f: .8, pan, echo: .3 }); for (let i = 0; i < few; i++) { const s = t + a * .92 + i / few * b + R(0, .03), p = pan + R(-.25, .25); lay(S, s, { g: .5, f: R(.7, 1.05), pan: p, echo: .3 }); if (i % 3 === 0) slide(S, s, { d: .14, g: .2, f: R(.8, 1.1), pan: p }); }
    growl(S, t + c, { f: [50, 74, 110], d: d * 1.5, g: .3, ratio: 2, index: [1, 3, 5], a: d * .8, pan, echo: .5 }); air(S, t + c, { f: [260, 900, 1500], q: 1.4, d: d * 1.5, swell: .8, g: .3, gusts: [14, .5], pan, echo: .5 }); glimmer(S, t + c, { n: 10, d: d * 1.4, g: .02 });
    air(S, t + c + d, { f: [400, 1100, 2600], q: .8, d: e, swell: .75, g: .55, gusts: [11, .4], pan, to, echo: .4 }); for (let i = 0; i < few; i++) { const s = t + c + d + .5 * (e / (few + 4)) * 4 + i / few * (e - .4) + .2; slide(S, s - .12, { d: .14, g: .24, f: R(1, 1.4), pan: to * .6 }); lay(S, s, { g: .42, f: .9 + i / few * .5, pan: to }); strike(S, s, 'wood', { f: 220 * 2 ** (i / few), d: .12, g: .09, pan: to, echo: .4 }); }
    drum(S, t + c + d + e + .05, { f: 58, g: .55, d: .6, pan: to });
  },
  /* The Kingdom: stones are set one on another, up to the last tower; and the map goes up in flames */
  rampart(S, t, { ms = 2300, pan = 0 }) {
    const d = ms / 1000;
    for (let i = 0; i < 14; i++) { const s = t + i / 14 * d + R(0, .02), p = pan + (i % 2 ? .22 : -.22); strike(S, s, 'stone', { f: 150 + i * 9 + R(-12, 12), d: .16, g: .34, pan: p, echo: .4, drive: true }); grit(S, Math.max(t, s - .02), { n: 16, d: .1, g: .3, f: 900, len: 4, pan: p, echo: .2 }); air(S, s, { type: 'lowpass', f: [900, 160], a: .002, d: .12, g: .34, pan: p, echo: .3 }); }
    drum(S, t + d, { f: 56, g: .8, d: .9, pan }); horn(S, t + d + .02, D3, { g: .22, d: .9, hold: .25, pan }); horn(S, t + d + .02, A3, { g: .14, d: .9, hold: .25, pan });
  },
  torch(S, t, { ms = 4200 }) {
    const d = ms / 1000;
    whoosh(S, t, { d: .7, g: .6, f: .6, heavy: 1.3, echo: .4 }); slam(S, t + .12, { g: .4, f: 44, d: 1 });
    air(S, t, { kind: 'brown', type: 'lowpass', f: [120, 420, 520, 180], d: d * 1.25, swell: .6, g: 1, gusts: [6, .5], echo: .4 }); air(S, t, { f: [300, 760, 900, 380], q: .7, d: d * 1.2, swell: .6, g: .6, gusts: [9, .6], roam: [3, 200], pan: -.4, to: .4, echo: .3, drive: true });
    air(S, t, { kind: 'white', type: 'highpass', f: [2600, 3800, 2400], d: d * 1.1, swell: .55, g: .1, gusts: [17, .8], echo: .2 }); for (const p of [-.6, 0, .6]) grit(S, t, { n: 150, d, g: .5, f: 2100 + p * 700, q: .5, len: 1.7, pan: p, echo: .25 });
    for (let i = 0; i < 5; i++) rocks(S, t + d * (.3 + .15 * i), { n: 18, d: .5, g: .3, pan: R(-.7, .7) });
  },
  /* a river of cards: water that swells, and the soft patter of every card in it */
  river(S, t, { ms = 2400, n = 12, pan = 0, to = 0 }) {
    const d = ms / 1000;
    air(S, t, { f: [260, 700, 980, 620], q: .8, d, swell: .72, g: .6, gusts: [7, .4], roam: [5, 190], pan, to, echo: .4 });
    air(S, t + .05, { type: 'highpass', f: [2100, 3300, 2700], d, swell: .7, g: .14, gusts: [13, .7], pan, to, echo: .35 });
    air(S, t, { kind: 'brown', type: 'lowpass', f: [90, 210, 150], d: d * 1.05, swell: .8, g: .55, gusts: [4, .4], pan, to, echo: .4 });
    for (let i = 0; i < n; i++) { const q = i / Math.max(1, n - 1); grit(S, t + d * (.05 + .85 * q) + Math.random() * .03, { n: 9, d: .07, g: .22, f: 1900 + Math.random() * 900, len: 2, pan: pan + (to - pan) * q }); }
  },
  /* the cards heat up until they burst */
  overheat(S, t, { ms = 1050, pan = 0 }) {
    const d = ms / 1000;
    inhale(S, t, { d, g: .4, f: .8, pan, echo: .5 }); grit(S, t, { n: 110, d, g: .3, f: 2300, len: 2, early: .55, pan, echo: .2 });
    section(S, t, { f: [D2, D2 * 1.06, D2 * 1.5], spread: [-20, -6, 8, 19], low: [120, 700, 2400], q: 2, a: d * .95, d: .06, g: .16, echo: .5, vib: 20, pan });
    for (let i = 0; i < 6; i++) drum(S, t + d * (1 - (1 - i / 6) ** 1.6), { f: 50 + i * 3, g: .2 + .05 * i, d: .25, pan });
  },
  explosion(S, t, { pan = 0 }) {
    slam(S, t, { g: 1, f: 36, d: 1.9, pan: pan * .5, echo: .9 }); slam(S, t + .09, { g: .7, f: 52, d: 1.2, pan, echo: .7 });
    air(S, t, { kind: 'white', type: 'lowpass', f: [9000, 1800, 300], a: .001, d: .5, g: .8, pan, echo: .6, drive: true });
    air(S, t + .05, { kind: 'brown', type: 'lowpass', f: [900, 260, 90], a: .03, hold: .5, d: 2, g: 1.2, gusts: [8, .7], pan: pan * .4, echo: .8, drive: true });
    rocks(S, t + .12, { n: 70, d: 1.4, g: .5, pan });
  },
  /* 8: a seal is stamped down */
  skip(S, t, { pan = 0, ms = 230, nth = 0 }) {
    const at = t + ms / 1000;
    slam(S, t + .17, { g: .34 + .07 * Math.min(4, nth), f: 58 - 3 * Math.min(4, nth), d: .5, pan, echo: .5 });      // each one in a row lands harder
    whoosh(S, t, { d: .3, g: .34, f: .6, pan, heavy: 1.1, peak: .75 }); strike(S, t + .17, 'stone', { f: 104, d: .3, g: .42, pan, echo: .5 }); drum(S, t + .17, { f: 60, g: .5, d: .45, pan });
    whoosh(S, at - .04, { d: .24, g: .3, f: 1.1, pan, echo: .3 }); strike(S, at + .1, 'iron', { f: 175, d: .5, g: .16, pan, echo: .7 });
  },
  /* 9: the smoke, and the new cards driven into the hand */
  smoke(S, t, { ms = 1000, pan = 0 }) {
    const d = ms / 1000;
    air(S, t, { type: 'lowpass', f: [240, 1500, 300], d: d * 1.4, swell: .3, g: 1, pan, echo: .6, gusts: [1.2, .3] });
    for (const [f, k] of [[420, 0], [760, .08]]) air(S, t + k, { f: [f, f * 1.5, f * .7], q: 3, d: d * 1.3, swell: .35, g: .42, pan, echo: .8, roam: [1.3, f * .25] });      // it sighs
    strike(S, t, 'skin', { f: 48, d: .5, g: .3, bend: 1.6, pan });
  },
  shots(S, t, { n = 8, gap = 62, ms = 190, pan = 0, to = 0 }) {
    for (let i = 0; i < n; i++) {
      const at = t + i * gap / 1000, hit = at + ms / 1000, f = .86 + Math.min(i, 12) * .03 + R(-.03, .03);
      air(S, at, { f: [900, 2500, 1100], q: .7, d: ms / 1000 * 1.05, swell: .75, g: .34, pan, to, echo: .08 }); strike(S, at, 'skin', { f: 96 * f, d: .1, g: .3, bend: 1.6, pan, echo: .1 });
      lay(S, hit, { g: .5, f, pan: to, echo: .14 }); grit(S, hit, { n: 4, d: .02, g: .3, f: 2400, len: 1.6, pan: to });
    }
    const end = t + ((n - 1) * gap + ms) / 1000;
    drum(S, end + .02, { f: 70, g: .42, d: .5, pan: to }); strike(S, end + .02, 'bronze', { f: D3, d: 1.2, g: .06, a: .006, pan: to, echo: .9 });
  },
  stack(S, t, { n = 8, gap = 85, pan = 0 }) { for (let i = 0; i < n; i++) lay(S, t + i * gap / 1000, { g: .42, f: R(.76, .92), pan }); },
  /* 10: a heavy coin */
  coin(S, t, { toss = 440, roll = 800 }) {
    const a = toss / 1000, b = roll / 1000;
    strike(S, t, 'coin', { f: 1180, d: .8, g: .16, echo: .5 }); whoosh(S, t, { d: a * 1.05, g: .2, f: .9 }); strike(S, t + a, 'wood', { f: 128, d: .14, g: .4 }); strike(S, t + a, 'coin', { f: 940, d: .2, g: .2, echo: .3 });
    for (let i = 1, at = 0, gap = b * .15; at < b * .95 && i < 40; i++) { at += gap; gap = Math.max(.02, gap * .86); const k = 1 - at / b * .6; strike(S, t + a + at, 'coin', { f: 860 + R(-25, 25), d: .06, g: .1 * k, pan: Math.sin(i) * .2, echo: .15 }); lay(S, t + a + at, { g: .13 * k, f: .9 }); }
    strike(S, t + a + b, 'wood', { f: 104, d: .12, g: .26 }); strike(S, t + a + b, 'coin', { f: 700, d: .18, g: .08 });
  },

  /* the duel */
  rift(S, t, { ms = 240, pan = 0, to = 0 }) {
    const d = ms / 1000;
    air(S, t, { kind: 'brown', type: 'lowpass', f: [110, 340, 140], a: d * .7, hold: .6, d: 1.7, g: 1.2, gusts: [2, .5], echo: .5, drive: true });      // the ground shakes
    section(S, t, { f: [D1, D1 * .94], spread: [-20, 0, 18], low: [90, 260, 90], a: .1, hold: .6, d: 1.4, g: .4, vib: 0 });
    air(S, t, { f: [260, 1900], q: 1.1, a: d * .9, d: .2, g: .6, pan, to, echo: .5, drive: true });                                                           // it tears
    rocks(S, t, { n: 110, d: d + 1.1, g: .95, pan: to * .5 }); grit(S, t, { n: 16, d: d, g: 1, f: 850, q: .5, len: 11, echo: .5, pan, to, drive: true });
  },
  impact(S, t, { pan = 0 }) {
    slam(S, t, { g: 1.1, f: 40, d: 1.7, pan, echo: .9 }); strike(S, t, 'stone', { f: 74, d: .6, g: .5, pan, echo: .8, drive: true }); strike(S, t, 'bronze', { f: D2, d: 2.4, g: .22, pan, echo: 1 });
    rocks(S, t + .05, { n: 80, d: 1.3, g: .75, pan, early: 2 });
  },
  frost(S, t, { pan = 0 }) {
    air(S, t, { type: 'lowpass', f: [2600, 420], a: .008, d: .5, g: .95, pan, echo: .6 }); strike(S, t, 'skin', { f: 66, d: .4, g: .35, bend: 1.7, pan });      // poof
    air(S, t + .03, { f: [900, 3300, 1500], q: .5, d: 1.7, swell: .2, g: .42, pan, to: 0, echo: .8, gusts: [1.4, .4] }); air(S, t + .05, { kind: 'white', type: 'highpass', f: [4800, 6800, 5200], d: 1.6, swell: .2, g: .07, echo: .8 });
    grit(S, t + .08, { n: 60, d: 1.1, g: .42, f: 3300, q: .5, len: 1.6, echo: .6, early: 1.4 }); for (let i = 0; i < 9; i++) strike(S, t + .05 + R(0, .9), 'crystal', { f: R(900, 2300), d: R(.4, 1), g: R(.018, .04), pan: R(-.8, .8), echo: 1 });
  },
  freeze(S, t, { pan = 0 }) { grit(S, t, { n: 24, d: .4, g: .7, f: 1700, q: .5, len: 4, pan, echo: .5, early: 1.6 }); grit(S, t, { n: 30, d: .5, g: .4, f: 3800, q: .5, len: 1.4, pan, echo: .5 }); strike(S, t + .05, 'crystal', { f: R(700, 900), d: .9, g: .06, a: .01, pan, echo: .9 }); strike(S, t, 'stone', { f: 150, d: .14, g: .22, pan }); },
  thaw(S, t, { pan = 0 }) { grit(S, t, { n: 20, d: .5, g: .6, f: 1500, q: .5, len: 4, pan, echo: .4, early: 1.6 }); air(S, t, { f: [1400, 500], q: .6, d: .9, swell: .2, g: .24, pan, echo: .5 }); for (let i = 0; i < 4; i++) strike(S, t + R(.05, .5), 'crystal', { f: R(800, 1700), d: .35, g: .035, pan, echo: .8 }); },
  duel(S, t) { drum(S, t, { f: 56, g: .85, d: .9 }); drum(S, t + .2, { f: 70, g: .5, d: .5 }); drum(S, t + .36, { f: 52, g: .9, d: 1 }); horn(S, t + .02, D3, { g: .28, hold: .6, d: 1.1 }); horn(S, t + .06, A3, { g: .18, hold: .55, d: 1.1 }); for (const [k, p] of [[0, -.5], [.05, .5]]) strike(S, t + .36 + k, 'steel', { f: p < 0 ? 520 : 640, d: 1.4, g: .06, pan: p, echo: .9 }); },
  tie(S, t) { for (const [k, f, g] of [[0, 70, .5], [.19, 70, .5], [.38, 54, .8]]) drum(S, t + k, { f, g, d: .6 }); horn(S, t + .38, C3, { g: .2, hold: .25, d: .9 }); },
  round(S, t, { n = 1 }) { for (let i = 0; i < clamp(n, 1, 3); i++) drum(S, t + i * .23, { f: 60, g: .62, d: .7 }); if (n === 1) strike(S, t, 'bronze', { f: D2, d: 2.2, g: .14, echo: .9 }); },

  /* the four 0s: the verdict. hit: ms from now, when the blades land and it goes off */
  verdict(S, t, { hit = 1240, pan = 0 }) {
    const h = hit / 1000, c = t + h;
    section(S, t, { f: [D2 / 2, D2, 78], spread: [-22, -8, 9, 25], low: [90, 1100, 300], q: 1.4, a: h * .92, hold: .03, d: .3, g: .3, echo: .8, vib: 9 }); air(S, t, { f: [160, 420, 900], q: 1.1, d: h * 1.05, swell: .9, g: .42, gusts: [6, .5], pan, echo: .8 });
    for (let i = 0; i < 4; i++) { const at = t + .36 + i * .075, side = i % 2 ? .55 : -.55; air(S, at, { f: [1500, 3400, 2300], q: 3, d: .42, swell: .25, g: .16, pan: side, echo: .9 }); strike(S, at + .06, 'steel', { f: [1180, 1320, 1480, 1660][i], d: 1.1, g: .028, a: .05, pan: side, echo: 1 }); }
    inhale(S, c - .3, { d: .27, g: .55, f: 1.05, pan, echo: .5 });
    // Steel and thunder in the same moment.
    for (let i = 0; i < 4; i++) { const side = pan + (i % 2 ? .3 : -.3); air(S, c - .045, { f: [5200, 1400], q: .8, a: .004, d: .09, g: .3, pan: side, echo: .3 }); strike(S, c, 'steel', { f: 420 + i * 95, d: .6, g: .05, pan: side, echo: .8 }); }
    slam(S, c, { g: 1.3, f: 36, d: 2.1, pan, echo: 1 }); air(S, c, { type: 'lowpass', f: [6200, 220], a: .001, d: 1, g: 1, pan, echo: .9, drive: true }); air(S, c + .04, { kind: 'brown', type: 'lowpass', f: [420, 90], a: .02, hold: .15, d: 1.5, g: .9, pan, echo: .7 }); grit(S, c, { n: 80, d: 1.1, g: .5, f: 1500, q: .5, len: 4, early: 2.6, pan, echo: .6 });
  },
  /* turned back in time. ticks: ms from now, one for every step of the hand */
  unwind(S, t, { ticks = [], end = 2300, pan = 0 }) {
    const d = end / 1000, c = t + d;
    section(S, t, { f: [D3, A3], spread: [-14, -5, 6, 15], low: [260, 2600], a: d * .95, d: .06, g: .15, echo: .7, vib: 16 }); air(S, t, { f: [500, 1400, 4200], q: 1.6, d: d * 1.02, swell: .96, g: .4, gusts: [9, .55], pan, echo: .7 });
    ticks.forEach((ms, i) => { const at = t + ms / 1000, q = i / ticks.length; strike(S, at, i % 2 ? 'wood' : 'steel', { f: (i % 2 ? 620 : 1150) * (1 + q * .5), d: .05, g: .13, pan: pan + (i % 2 ? .2 : -.2), echo: .4 }); air(S, at, { f: [2600 + q * 1800, 900], q: 1.4, d: .13, swell: .8, g: .3, pan: pan + (i % 2 ? .3 : -.3), echo: .4 }); });
    inhale(S, c - .34, { d: .33, g: .8, f: 1.1, pan, echo: .8 });
    slam(S, c, { g: 1.15, f: 40, d: 1.8, pan, echo: 1 }); air(S, c, { type: 'lowpass', f: [6800, 260], a: .001, d: .9, g: .9, pan, echo: .9, drive: true }); grit(S, c, { n: 90, d: 1.2, g: .6, f: 3300, q: .5, len: 2, early: 2.2, pan, echo: .7 }); for (let i = 0; i < 12; i++) strike(S, c + R(0, 1) ** 2 * .8, 'crystal', { f: R(700, 2300), d: R(.2, .6), g: R(.02, .05), pan: R(-.8, .8), echo: .8 }); strike(S, c, 'bronze', { f: D2, d: 2.8, g: .24, echo: 1 });
  },
  /* the 10 from the store: two arrows sweep round the token. turns: which way each time, -1 is counter-clockwise */
  /* a duel won by lightning. charge: ms it gathers. strikes, last: ms from now */
  overload(S, t, { charge = 0, charging, strikes = [], last = 0, pan = 0, to = 0 }) {
    if (charging) { const d = charge / 1000; grit(S, t, { n: 70, d, g: .32, f: 4600, q: .8, len: .7, early: .5, pan, echo: .3, drive: true }); section(S, t, { f: [D2, 110], spread: [-9, -3, 4, 10], low: [140, 2400], a: d * .94, d: .1, g: .17, echo: .5, vib: 26 }); air(S, t, { f: [700, 2600, 5200], q: 1.5, d, swell: .95, g: .2, gusts: [24, .7], pan, echo: .4 }); return; }
    strikes.forEach((ms, i) => { const at = t + ms / 1000, side = to + R(-.25, .25); air(S, at, { kind: 'white', type: 'highpass', f: [2600, 7200, 3200], a: .0008, d: .06, g: .55, pan: side, echo: .4, drive: true }); grit(S, at - .05, { n: 34, d: .2, g: .42, f: 3000 + i * 90, q: .5, len: 1.2, early: 2, pan: side, echo: .4, drive: true }); drum(S, at, { f: 54 + (i % 3) * 5, g: .42, d: .3, pan: side }); });
    const c = t + last / 1000; section(S, t, { f: [98, 103.8], spread: [-12, 0, 11], low: [500, 2600], a: .1, d: .15, hold: last / 1000 - .1, g: .1, echo: .4, vib: 30 });
    slam(S, c, { g: 1.1, f: 38, d: 1.9, pan: to, echo: 1 }); air(S, c, { type: 'lowpass', f: [7600, 260], a: .0008, d: .7, g: 1, pan: to, echo: .9, drive: true }); grit(S, c, { n: 90, d: 1.3, g: .6, f: 2800, q: .5, len: 1.6, early: 2.6, pan: to, echo: .6, drive: true }); air(S, c + .15, { kind: 'brown', type: 'lowpass', f: [360, 120], a: .3, hold: .3, d: 2.4, g: .5, pan: to, echo: .7 });
  },
  sweep(S, t, { ms = 620, turns = [1] }) {
    turns.forEach((dir, i) => { const at = t + i * ms / 1000, d = ms / 1000, up = dir > 0; for (const s of [-1, 1]) whoosh(S, at + (s > 0 ? .03 : 0), { d: d * .95, g: .34, f: up ? 1.15 : .85, pan: s * .7, to: -s * .7, echo: .4, peak: .6 }); strike(S, at + d * .72, 'steel', { f: up ? 880 : 520, d: .9, g: .06, echo: .8 }); drum(S, at + d * .72, { f: up ? 72 : 58, g: .5, d: .4 }); });
  },
  /* a colour is locked: air streams to whoever did it */
  draught(S, t, { ms = 2600, pan = 0, to = 0 }) {
    const d = ms / 1000; whoosh(S, t, { d: .55, g: .3, f: .9, pan, to, echo: .4 }); air(S, t + .1, { f: [420, 900, 520], q: 1.3, d, swell: .25, g: .26, gusts: [3, .6], roam: [.9, 160], pan, to, echo: .6 }); air(S, t + .15, { kind: 'brown', type: 'lowpass', f: [240, 340, 160], d, swell: .25, g: .3, pan, to, echo: .4 });
  },
  /* the Ultimate duel start: it gathers, shoots over, and a wind stays behind */
  gale(S, t, { charge = 420, fly = 300, pan = 0, to = 0 }) {
    const a = charge / 1000, h = t + a, c = h + fly / 1000;
    inhale(S, t, { d: a, g: .7, f: .7, pan, echo: .7 }); section(S, t, { f: [55, 58.3, 82], spread: [-20, -7, 8, 22], low: [90, 620], a: a * .95, d: .15, g: .3, echo: .7, vib: 14 });
    slam(S, h, { g: .55, f: 60, d: .5, pan }); air(S, h, { type: 'lowpass', f: [900, 3800, 700], a: .01, d: fly / 1000 * 1.3, g: .95, pan, to, echo: .6, drive: true }); grit(S, h, { n: 40, d: fly / 1000, g: .4, f: 2200, q: .7, len: 1.2, pan, to, echo: .5, drive: true });
    slam(S, c, { g: 1.1, f: 38, d: 1.8, pan: to, echo: 1 }); air(S, c, { type: 'lowpass', f: [3600, 180], a: .001, d: .9, g: .9, pan: to, echo: .9, drive: true }); section(S, c, { f: [D2, 77.8, 110], spread: [-16, -6, 7, 18], low: [600, 180], a: .02, hold: .2, d: 1.5, g: .22, echo: .9, vib: 8 });
    air(S, c + .05, { f: [240, 480, 300], q: 1.2, d: 5.5, swell: .3, g: .34, gusts: [2.4, .7], roam: [.7, 120], pan, to, echo: .7 }); air(S, c + .3, { kind: 'brown', type: 'lowpass', f: [170, 240, 130], d: 5.5, swell: .3, g: .42, gusts: [1.6, .6], echo: .5 });
  },
  blast(S, t, { swell = 170, pan = 0 }) {
    const c = t + swell / 1000;
    inhale(S, t, { d: swell / 1000, g: .6, f: .9, pan }); slam(S, c, { g: 1.1, f: 42, d: 1.5, pan, echo: .9 }); air(S, c, { type: 'lowpass', f: [4200, 260], a: .002, d: .7, g: .9, pan, echo: .7, drive: true });
    grit(S, c, { n: 60, d: .9, g: .8, f: 900, q: .5, len: 5, early: 2.2, pan, echo: .5 }); choir(S, c, [D2, A2, D3], { say: 'ah', a: .02, hold: .1, d: 1.4, g: .26 });
  },
  out(S, t) { strike(S, t, 'bronze', { f: D2, d: 3, g: .3, a: .004, echo: 1 }); drum(S, t, { f: 46, g: .7, d: 1 }); horn(S, t + .06, F3, { g: .2, a: .1, hold: .25, d: .5 }); horn(S, t + .62, D3, { g: .24, a: .1, hold: .5, d: 1.3 }); },
  /* four 6s */
  solar(S, t, { charge = 750, beam = 850, chant }) {
    const a = charge / 1000, b = beam / 1000, c = t + a;
    section(S, t, { f: [D2, D3, A3], low: [160, 2400], a: a * .95, d: .12, g: .17, echo: .6 }); section(S, t, { f: [A2, A3, D4 * 1.5], low: [160, 2200], a: a * .95, d: .12, g: .12, echo: .6 }); inhale(S, t, { d: a, g: .5, f: .8 }); if (chant) choir(S, t, [D3, A3, D4], { say: 'ah', a: a * .9, d: .25, g: .24 }); glimmer(S, t, { n: 16, d: a, g: .03 });
    slam(S, c, { g: .9, f: 46, d: .9 });
    air(S, c, { f: [700, 1500, 800], q: .4, a: .03, hold: b * .8, d: .4, g: .95, gusts: [3, .4], echo: .5, drive: true }); air(S, c, { kind: 'brown', type: 'lowpass', f: 190, a: .04, hold: b * .85, d: .5, g: 1.1, drive: true });
    if (chant) choir(S, c, [D3, A3, D4, Fs4, A4], { say: 'ah', a: .05, hold: b * .8, d: .5, g: .5 }); section(S, c, { f: D2, spread: [-18, -7, 6, 17], low: [900, 1500, 700], a: .04, hold: b * .8, d: .4, g: .24, echo: .5 });
  },
  glory(S, t, { gap = 170, chant }) {
    slam(S, t, { g: 1.2, f: 38, d: 2.1, echo: 1 }); strike(S, t, 'bronze', { f: D2, d: 3, g: .24, echo: 1 });
    for (let i = 0; i < 3; i++) air(S, t + i * gap / 1000, { f: [240, 1300, 360], q: .5, d: 1.5, swell: .25, g: .7 - i * .15, echo: .8 });
    if (chant) choir(S, t, [D3, A3, D4, Fs4, A4], { say: 'ah', a: .04, hold: .5, d: 1.7, g: .42 }); glimmer(S, t + .1, { n: 26, d: 1.5, g: .032 });
  },
  /* The ground after the holy wave: two soft blows from below, over and over, each round weaker. */
  heartbeat(S, t, { every = 1500, n = 4 }) { for (let i = 0; i < n; i++) { const s = t + i * every / 1000, g = 1 - i / n * .6; for (const [k, v] of [[0, 1], [.24, .7]]) { drum(S, s + k, { f: 44, g: .5 * v * g, d: .55, echo: .7 }); air(S, s + k, { kind: 'brown', type: 'lowpass', f: [240, 90], a: .02, d: .5, g: .5 * v * g, echo: .6 }); } glimmer(S, s + .05, { n: 6, d: .8, g: .012 * g }); } },
  /* ---- the effects from the store (effects.js) ---- */
  carpet(S, t, { open = 180, roll = 760, pan = 0, to = 0, pops = [] }) {
    const o = t + open / 1000, d = roll / 1000, c = o + d;
    air(S, o, { kind: 'brown', type: 'lowpass', f: [260, 620, 340], a: d * .2, hold: d * .5, d: d * .4, g: .9, gusts: [13, .6], pan, to, echo: .4 }); air(S, o, { f: [900, 1700, 1100], q: .8, a: d * .25, hold: d * .4, d: d * .4, g: .26, gusts: [17, .7], pan, to, echo: .3 });      // velvet over the floor
    drum(S, c, { f: 66, g: .7, d: .5, pan: to }); lay(S, c, { g: .6, f: .7, pan: to });
    for (const [ms, p] of pops) { const s = t + ms / 1000; strike(S, s, 'wood', { f: R(1500, 2100), d: .03, g: .08, pan: p, echo: .2 }); strike(S, s + .042, 'wood', { f: R(1100, 1500), d: .03, g: .06, pan: p, echo: .2 }); air(S, s + .012, { type: 'highpass', f: [6200, 3600], a: .002, d: .09, g: .13, pan: p, echo: .35 }); }      // shutter and flash
    for (const p of [-.6, .6]) air(S, t, { f: [420, 760, 560], q: 1.3, a: .5, hold: d + .5, d: .9, g: .13, roam: [3.1, 160], gusts: [6, .5], pan: p, echo: .9 });      // the crowd behind the ropes
    [[0, [D3, A3, D4]], [.17, [D3, A3, D4]], [.34, [G3, D4, Fs4, A4]]].forEach(([k, l], i) => l.forEach(f => horn(S, c + k, f, { g: i > 1 ? .1 : .07, d: i > 1 ? 1.1 : .22, hold: i > 1 ? .35 : .05, a: .02, pan: to * .5 }))); glimmer(S, c + .36, { n: 16, d: 1, g: .022, pan: to });
  },
  meteor(S, t, { fall = 720, pan = 0, to = 0 }) {
    const d = fall / 1000, c = t + d;
    air(S, t, { f: [260, 700, 1700], q: .7, a: d * .95, d: .1, g: 1, gusts: [16, .6], pan, to, echo: .4, drive: true }); air(S, t, { kind: 'brown', type: 'lowpass', f: [120, 600], a: d * .95, d: .1, g: 1, pan, to, echo: .4 }); grit(S, t, { n: 70, d, g: .4, f: 1900, len: 4, early: .5, pan, to });
    slam(S, c, { g: 1.3, f: 34, d: 2.3, pan: to, echo: 1 }); slam(S, c + .08, { g: .8, f: 55, d: 1.4, pan: to, echo: .8 }); rocks(S, c + .05, { n: 80, d: 1.5, g: .7, pan: to }); air(S, c + .1, { f: [500, 900, 300], q: .5, d: 1.8, swell: .15, g: .6, gusts: [13, .7], pan: to, echo: .5 });
  },
  harpoon(S, t, { shot = 300, pan = 0 }) {
    const d = shot / 1000;
    for (const [k, q] of [[0, .3], [.17, -.3]]) { const s = t + k; drum(S, s, { f: 84, g: .5, d: .3 }); whoosh(S, s, { d, g: .5, f: 1.2, to: pan + q, peak: .8 }); for (let i = 0; i < 11; i++) strike(S, s + i * d / 11, 'iron', { f: R(620, 980), d: .07, g: .1, pan: pan * i / 11, echo: .3 }); strike(S, s + d, 'steel', { f: 260, d: .8, g: .28, pan: pan + q, echo: .6 }); slam(S, s + d, { g: .5, f: 60, d: .5, pan }); }
    const c = t + .17 + d + .13; strike(S, c, 'iron', { f: 118, d: 1.6, g: .4, bend: 1.3, pan, echo: .8 }); slam(S, c, { g: .9, f: 42, d: 1.1, pan }); for (let i = 0; i < 8; i++) strike(S, c + R(.02, .4), 'iron', { f: R(320, 700), d: .16, g: .12, pan: R(-.4, .4), echo: .4 }); grit(S, c + .6, { n: 30, d: .4, g: .4, f: 2100, len: 4, echo: .4 });
  },
  /* the air of the whole table is dragged from one side to the other */
  drag(S, t, { ms = 480, pan = 0, to = 0 }) {
    const d = ms / 1000; inhale(S, t, { d: d * .9, g: .8, f: .8, pan }); whoosh(S, t, { d: d + .12, g: 1, f: .9, pan, to, peak: .72, heavy: 1, echo: .4 }); whoosh(S, t + .07, { d: d + .1, g: .55, f: 2.1, pan, to, peak: .8, echo: .5 });
    air(S, t, { f: [380, 1500, 620], q: 1.1, a: d * .8, hold: .04, d: .55, g: .7, gusts: [11, .5], pan, to, echo: .5 }); air(S, t + .04, { f: [1500, 3400], q: 7, a: d * .85, d: .4, g: .2, roam: [5, 420], pan, to, echo: .7 }); drum(S, t + d + .1, { f: 52, g: .7, d: .6, pan: to, echo: .5 }); air(S, t + d + .1, { kind: 'brown', type: 'lowpass', f: [900, 160], a: .01, d: .7, g: .7, pan: to, echo: .6 });
  },
  spotlights(S, t, { gap = 330 }) {
    for (const k of [.06, .06 + gap / 1000]) { strike(S, t + k, 'iron', { f: 210, d: .3, g: .34, echo: .9 }); drum(S, t + k, { f: 88, g: .5, d: .25, echo: .9 }); air(S, t + k + .02, { type: 'highpass', f: [5200, 3800], d: .5, a: .01, g: .06, echo: .6 }); }
    const c = t + .9; for (const k of [0, .17, .34]) { strike(S, c + k, 'steel', { f: 640, d: 2.2, g: .19, a: .001, echo: .8 }); strike(S, c + k, 'bronze', { f: 640, d: 1.6, g: .1, echo: .8 }); }      // the bell
    slam(S, c, { g: .8, f: 46, d: 1, echo: .9 }); air(S, c, { f: [500, 1100, 600], q: .5, d: 2, swell: .3, g: .26, gusts: [2, .5], echo: .9 });
  },
  laser(S, t, { charge = 1150, pan = 0, to = 0 }) {
    const d = charge / 1000, c = t + d;
    section(S, t, { f: [D2, D3, D4], spread: [-9, 0, 9], low: [180, 3400], q: 4, a: d * .97, d: .05, g: .2, echo: .4, vib: 14, pan }); section(S, t, { f: [A3, A4 * 2], spread: [-6, 6], low: [500, 5200], q: 3, a: d * .97, d: .04, g: .07, echo: .5, pan }); inhale(S, t, { d, g: .6, f: 1.4, pan });
    slam(S, c, { g: 1, f: 44, d: 1.2, pan: to, echo: .7 }); section(S, c, { f: [58, 55, 52], spread: [-28, -11, 0, 12, 29], low: [2600, 3600, 900], q: 2.5, a: .01, hold: .78, d: .4, g: .42, echo: .4, vib: 40, pan, to }); section(S, c, { f: [D5 * 2, D5 * 1.9], spread: [-20, 18], low: [6000, 3000], a: .01, hold: .72, d: .3, g: .05, echo: .5, vib: 60, to });
    air(S, c, { f: [2400, 3800, 1500], q: .5, a: .01, hold: .75, d: .35, g: .6, gusts: [28, .5], pan, to, echo: .5, drive: true }); grit(S, c, { n: 160, d: 1.05, g: .5, f: 3600, len: 1.6, pan: to, echo: .3 });
  },
  /* a sword stabbed into the earth. lead: ms until it strikes; hit: now it does; again: ms until it is driven in deeper; fade: it goes up in light */
  skyfall(S, t, { lead = 1100, hit, again = 190, fade, pan = 0 }) {
    if (fade) { glimmer(S, t, { n: 16, d: .8, g: .03, pan }); air(S, t, { f: [1800, 5200], q: 1.4, d: .8, swell: .3, g: .16, pan, echo: .8 }); return; }
    if (!hit) {
      const d = lead / 1000, on = Math.max(0, d - .72); section(S, t, { f: [46, 69], spread: [-16, -5, 7, 18], low: [110, 1500], a: d * .95, d: .05, g: .34, echo: .5, vib: 16 }); air(S, t, { kind: 'brown', type: 'lowpass', f: [90, 380], a: d * .95, d: .06, g: .7, pan, echo: .3 }); rocks(S, t + d * .45, { n: 16, d: d * .5, g: .2, pan });
      strike(S, t + on, 'steel', { f: 784, d: 1.1, g: .12, a: .12, pan, echo: 1 }); air(S, t + on, { f: [3000, 7200], q: 3, a: .3, d: .25, g: .22, pan, echo: .7 }); inhale(S, t + d - .42, { d: .30, g: .8, f: .8, pan }); whoosh(S, t + d - .16, { d: .18, g: 1.1, f: 1.7, pan, peak: .92, heavy: 1, echo: .2 }); return;
    }
    const c = t + again / 1000;
    strike(S, t, 'steel', { f: 330, d: 1.5, g: .34, pan, echo: .7 }); strike(S, t, 'iron', { f: 172, d: .9, g: .42, pan, echo: .5 }); slam(S, t, { g: 1.35, f: 40, d: 1, pan, echo: .5 }); air(S, t, { type: 'lowpass', f: [7600, 500], a: .001, d: .32, g: 1, pan, echo: .5, drive: true }); rocks(S, t + .02, { n: 34, d: .5, g: .6, pan });
    slam(S, c, { g: 1.5, f: 29, d: 2.8, pan, echo: 1 }); strike(S, c, 'iron', { f: 118, d: 1.9, g: .42, pan, echo: .8 }); strike(S, c + .01, 'steel', { f: 294, d: 3, g: .2, pan, echo: 1 }); air(S, c, { type: 'lowpass', f: [5200, 150], a: .002, d: 1.2, g: 1, pan, echo: .9, drive: true }); rocks(S, c + .03, { n: 96, d: 1.9, g: .75, pan }); air(S, c + .06, { kind: 'brown', type: 'lowpass', f: [420, 90], a: .05, d: 1.9, g: .7, pan, echo: .7 });
  },
  /* the black hole falls in on itself */
  collapse(S, t, { pan = 0 }) { const c = t + .19; inhale(S, t, { d: .18, g: .9, f: 1.3, pan }); slam(S, c, { g: 1.3, f: 30, d: 2.6, pan, echo: 1 }); air(S, c, { type: 'lowpass', f: [7200, 160], a: .001, d: 1.2, g: 1, pan, echo: 1, drive: true }); section(S, c, { f: [D2, 110, 164.8], spread: [-18, -6, 7, 19], low: [3200, 240], a: .004, d: 1.9, g: .22, echo: 1, vib: 9 }); strike(S, c, 'bronze', { f: D2, d: 3.2, g: .26, a: .003, pan, echo: 1 }); glimmer(S, c + .06, { n: 14, d: .9, g: .024, pan }); },
  blackhole(S, t, { grow = 1150, pan = 0 }) {
    const d = grow / 1000, c = t + d;
    section(S, t, { f: [46, 39], spread: [-22, -8, 9, 24], low: [120, 460, 260], q: 4, a: d * .9, hold: .5, d: .35, g: .5, echo: .7, vib: 9, pan }); air(S, t, { f: [1800, 700, 240], q: 2.5, a: d * .95, hold: .45, d: .25, g: .7, roam: [2.4, 260], gusts: [3, .6], pan, echo: 1 });
    for (let i = 0; i < 6; i++) whoosh(S, c + i * .07, { d: .36, g: .36, f: 1.5 - i * .16, pan: pan + R(-.4, .4), to: pan, peak: .85, echo: .5 });
    
  },
  /* shots: [ms, how loud, pan] of everything that lands; rain: for how long the air is full of them; volley: a whole wave lands now; last: ms until the heavy one */
  arrows(S, t, { shots = [], rain = 1000, volley, last, pan = 0 }) {
    const each = Math.max(1, shots.length / 44), hit = (at, g, p) => { strike(S, at, 'wood', { f: R(150, 270), d: .13, g, pan: p, echo: .3 }); lay(S, at, { g: g * .8, pan: p }); }, heavy = (at, g) => { slam(S, at, { g, f: 46, d: 1.1, pan, echo: .6 }); for (let i = 0; i < 9; i++) hit(at + R(0, .05), .42, pan + R(-.35, .35)); };
    for (let i = 0; i < shots.length; i += each) { const [ms, g, p] = shots[Math.floor(i)], at = t + ms / 1000; hit(at, g, p); if (Math.floor(i / each) % 3 === 0) { whoosh(S, Math.max(t, at - .2), { d: .21, g: g * .7, f: 2.2, pan: p + R(-.4, .4), to: p, peak: .85, heavy: .3 }); air(S, at + .01, { f: [240, 180], q: 9, a: .003, d: .24, g: g * .4, gusts: [30, .8], pan: p }); } }
    const d = rain / 1000; air(S, t, { f: volley ? [2600, 3200, 1500] : [900, 1700, 3100], q: .7, a: volley ? .03 : d * .9, hold: volley ? d * .6 : 0, d: volley ? d * .4 : .1, g: .55, gusts: [23, .6], pan, echo: .3 }); air(S, t, { f: [1300, 2400], q: 7, a: volley ? .05 : d * .8, d: volley ? d * .8 : d * .2, g: .2, gusts: [13, .7], roam: [5, 700], echo: .6 });
    if (volley) heavy(t, .9); else for (const q of [0, .09, .2]) strike(S, t + q, 'wood', { f: 88, d: .16, g: .26, bend: 1.6, pan: -pan, echo: .7 });      // the bows, far away
    if (last) { inhale(S, t + last / 1000 - .3, { d: .24, g: .6, f: 1.1, pan }); whoosh(S, t + last / 1000 - .2, { d: .22, g: .9, f: 1.6, pan, peak: .9, heavy: .8 }); heavy(t + last / 1000, 1.25); }
  },
  anvil(S, t, { lead = 1150, drop = 430, pan = 0 }) {
    const c = t + lead / 1000, d = Math.min(.95, lead / 1000), w = S.ctx.createOscillator(), { amp, end } = voice(S, c - d, { a: d * .92, d: .03, g: .11, pan, echo: .4 }); w.type = 'triangle'; w.frequency.setValueAtTime(1650, c - d); w.frequency.exponentialRampToValueAtTime(430, c); w.connect(amp); w.start(c - d); w.stop(end + .02);      // the whistle of something falling
    slam(S, c, { g: 1, f: 42, d: 1.2, pan, echo: .6 }); strike(S, c, 'steel', { f: 520, d: 2.4, g: .34, pan, echo: .8 }); strike(S, c + .01, 'iron', { f: 236, d: 1.7, g: .36, pan, echo: .7 }); lay(S, c, { g: .6, f: .7, pan }); strike(S, c + .3, 'steel', { f: 530, d: .9, g: .1, pan, echo: .6 }); for (let i = 0; i < 6; i++) strike(S, c + .35 + i * .09, 'crystal', { f: pickOne(GLINT), d: .3, g: .025, pan: pan + R(-.4, .4), echo: .7 });
  },
  rocket(S, t, { ms = 620, pan = 0, to = 0 }) { const d = ms / 1000; air(S, t, { f: [700, 1900, 3200], q: 1.6, a: d * .3, d: d * .7, g: .24, gusts: [22, .5], pan, to, echo: .5 }); air(S, t, { f: [2300, 3400], q: 14, a: d * .5, d: d * .45, g: .13, roam: [6, 200], pan, to, echo: .6 }); },
  firework(S, t, { pan = 0, big = 1, crackle }) {
    slam(S, t, { g: .5 * big, f: 58 / big, d: 1.1, pan, echo: 1 }); drum(S, t, { f: 74, g: .5 * big, d: .5, pan, echo: .9 }); air(S, t + .04, { kind: 'brown', type: 'lowpass', f: [700, 180], a: .03, d: 1.6, g: .5 * big, pan, echo: 1 });
    air(S, t + .05, { type: 'highpass', f: [2600, 4200, 3000], a: .05, d: .9, g: .1, pan, echo: .8 }); if (crackle) grit(S, t + .55, { n: 80, d: .9, g: .4 * big, f: 3400, len: 1.5, early: .9, pan, echo: .7 });
  },
  /* Eleven beats of a dance hall, at 120 to the minute. */
  disco(S, t) {
    const B = .5, t0 = t + .5, root = [A2 / 2, A2 / 2, F3 / 4, G3 / 4]; inhale(S, t, { d: .5, g: .5, f: 1.2 }); air(S, t, { f: [600, 5000], q: 3, a: .47, d: .03, g: .25, echo: .4 });
    const chords = [[A3, C4, 329.6, A4], [A3, C4, 329.6, A4], [F3, A3, C4, F4], [G3, 246.9, D4, 392]];
    for (let i = 0; i < 9; i++) {
      const at = t0 + i * B, bar = Math.min(3, Math.floor(i / 2) % 4), f = root[bar];
      drum(S, at, { f: 54, g: .72, d: .3, echo: .08, hard: 1.3 }); if (i % 2) { air(S, at, { f: [1900, 1500], q: .7, a: .001, d: .16, g: .5, echo: .35 }); strike(S, at, 'skin', { f: 190, d: .13, g: .2, echo: .2 }); }
      air(S, at + B / 2, { kind: 'white', type: 'highpass', f: [7600, 6600], a: .001, d: .15, g: .26, echo: .1 }); for (const k of [.25, .75]) air(S, at + B * k, { kind: 'white', type: 'highpass', f: 8800, a: .001, d: .03, g: .13 });
      for (let j = 0; j < 4; j++) section(S, at + j * B / 4, { f: f * (j % 2 ? 2 : 1), spread: [-5, 6], low: [1100, 260], q: 4, vib: 0, a: .004, hold: .04, d: .07, g: .34, echo: .03 });      // octaves in the bass
      if (i % 2 === 0) for (const k of [.5, .75, 1.5]) chords[bar].forEach((n, z) => section(S, at + B * k, { f: n * 2, spread: [-9, 0, 8], low: [3800, 1700], vib: 0, a: .008, hold: .05, d: .13, g: .085, echo: .35, pan: z * .4 - .6 }));
    }
    const end = t0 + 9 * B; drum(S, end, { f: 50, g: .9, d: .9, echo: .7 }); chords[0].forEach((n, z) => section(S, end, { f: n * 2, spread: [-9, 0, 8], low: [4200, 900], a: .01, hold: .2, d: 1.1, g: .1, echo: .7, pan: z * .4 - .6 })); glimmer(S, end, { n: 16, d: .9, g: .026 });
  },
  clink(S, t, { pan = 0 }) { strike(S, t, 'coin', { f: R(1500, 3100), d: R(.1, .26), g: .22, pan, echo: .35 }); },
  coinrain(S, t, { ms = 3600 }) {
    const d = ms / 1000; for (let i = 0; i < 70; i++) { const at = t + .35 + (i < 12 ? R(0, .5) : R(.3, d)); strike(S, at, 'coin', { f: R(1300, 3200), d: R(.1, .32), g: R(.03, .1), pan: R(-.8, .8), echo: .4 }); }
    grit(S, t + .5, { n: 260, d, g: .34, f: 3000, len: 1.6, echo: .3 }); glimmer(S, t, { n: 30, d, g: .024 }); [[0, D4], [.12, Fs4], [.24, A4], [.4, D5]].forEach(([k, f]) => strike(S, t + k, 'bronze', { f, d: 1.4, g: .1, a: .004, echo: .8 })); drum(S, t, { f: 60, g: .5, d: .6 });
  },
  lanterns(S, t, { ms = 4200 }) {
    const d = ms / 1000; air(S, t, { f: [300, 620, 380], q: .6, d: d * 1.1, swell: .35, g: .2, gusts: [.7, .5], echo: .9 });
    [[0, D4], [.45, A4], [.9, Fs4], [1.35, D5], [2, A4], [2.5, D5 * 1.125], [3.1, D5], [3.7, A4]].forEach(([k, f], i) => { if (k < d) { strike(S, t + k, 'crystal', { f, d: 2, g: .075, a: .01, pan: (i % 2 ? .4 : -.4), echo: 1 }); strike(S, t + k, 'bronze', { f: f / 2, d: 2.2, g: .035, a: .012, echo: 1 }); } });
    bowed(S, t, [D3, A3, D4, Fs4], { a: d * .4, hold: d * .2, d: d * .5, g: .13 }); glimmer(S, t + .4, { n: 20, d, g: .015 });
  },
  cage(S, t, { pan = 0, nth = 0 }) {
    whoosh(S, t, { d: .25, g: .4, f: .7, pan, peak: .85 }); const c = t + .235; slam(S, c, { g: .5 + .06 * Math.min(4, nth), f: 56, d: .6, pan }); strike(S, c, 'iron', { f: 146, d: 1.3, g: .34, pan, echo: .7 }); strike(S, c + .005, 'steel', { f: 330, d: .9, g: .16, pan, echo: .6 }); strike(S, c + .09, 'iron', { f: 158, d: .5, g: .16, pan, echo: .5 });
    for (const k of [.4, .47, .54]) strike(S, c + k, 'iron', { f: R(380, 460), d: .14, g: .12, pan, echo: .4 });
  },
  whistle(S, t, { pan = 0, nth = 0 }) {
    whoosh(S, t, { d: .3, g: .3, f: 1.4, pan }); for (const [k, long] of [[.24, .1], [.4, .42]]) for (const f of [2350, 2480]) { const w = S.ctx.createOscillator(), l = S.ctx.createOscillator(), a = S.ctx.createGain(), { amp, end } = voice(S, t + k, { a: .012, hold: long, d: .05, g: .06, pan, echo: .5 }); w.frequency.value = f + nth * 60; l.frequency.value = 34; a.gain.value = 90; l.connect(a); a.connect(w.frequency); w.connect(amp); w.start(t + k); l.start(t + k); w.stop(end + .02); l.stop(end + .02); }
    air(S, t + .24, { type: 'highpass', f: 3000, a: .02, hold: .5, d: .1, g: .06, pan, echo: .3 }); drum(S, t + .3, { f: 72, g: .4, d: .35, pan });
  },
  cannon(S, t, { fly = 460, pan = 0, to = 0 }) {
    const c = t + fly / 1000; slam(S, t, { g: 1, f: 44, d: 1.4, pan, echo: .9 }); drum(S, t, { f: 62, g: .8, d: .6, pan }); air(S, t + .05, { f: [900, 500, 240], q: .8, a: fly / 1000 * .8, d: .1, g: .5, pan, to, echo: .4 });
    slam(S, c, { g: .9, f: 38, d: 1.5, pan: to, echo: .8 }); rocks(S, c + .02, { n: 40, d: .8, g: .5, pan: to }); strike(S, c, 'iron', { f: 92, d: .9, g: .24, pan: to, echo: .6 });
  },
  bats(S, t, { ms = 760, pan = 0, to = 0 }) {
    const d = ms / 1000; air(S, t, { f: [380, 760, 420], q: .8, d: d * 1.5, swell: .5, g: .9, gusts: [24, .9], pan, to, echo: .3 }); for (let i = 0; i < 26; i++) air(S, t + R(0, d), { f: [700, 420], q: .8, a: .006, d: .05, g: .3, pan: pan + (to - pan) * R(0, 1), echo: .2 });
    for (let i = 0; i < 12; i++) { const at = t + R(.03, d), w = S.ctx.createOscillator(), { amp, end } = voice(S, at, { a: .004, d: .05, g: .035, pan: R(-.5, .5), echo: .6 }); w.type = 'triangle'; w.frequency.setValueAtTime(R(3400, 5200), at); w.frequency.exponentialRampToValueAtTime(R(2100, 2900), at + .05); w.connect(amp); w.start(at); w.stop(end + .02); }
    drum(S, t + d, { f: 52, g: .55, d: .6, pan: to });
  },
  /* Death Grip. The ground opens and light climbs out of it, then the whole pillar stands (after rise). */
  holy(S, t, { rise = 760, pan = 0 }) {
    const d = rise / 1000, c = t + d;
    rocks(S, t, { n: 18, d: .6, g: .22, pan }); air(S, t, { kind: 'brown', type: 'lowpass', f: [120, 420], a: d * .9, d: .3, g: .7, pan, echo: .5 }); inhale(S, t, { d, g: .32, f: .9, pan, echo: .8 });
    section(S, t, { f: [D3, D3], low: [200, 2200, 900], a: d, hold: .7, d: 1.2, g: .13, echo: .8, pan }); section(S, t + d * .3, { f: [A3, A3], low: [240, 2600, 900], a: d * .7, hold: .7, d: 1.3, g: .11, echo: .8, pan });
    choir(S, t + d * .35, [D3, A3, D4, Fs4], { say: 'oh', a: d * .65, hold: .75, d: 1.5, g: .34 });
    strike(S, c, 'bronze', { f: D3, d: 3, g: .2, a: .004, pan, echo: 1 }); drum(S, c, { f: 55, g: .55, d: .9, pan }); [D4, Fs4, A4, D5, Fs4 * 2, A4 * 2].forEach((f, i) => strike(S, c + .05 + i * .085, 'crystal', { f, d: 1.5, g: .07, pan: pan + (i - 2.5) * .12, echo: .9 })); glimmer(S, c, { n: 24, d: 1.4, g: .03, pan });
  },
  /* Lightning at each of the times in at, the air is drawn in, and it all goes off again at blast. */
  violet(S, t, { at = [0], blast = 1300, pan = 0 }) {
    const c = t + blast / 1000, first = at[0] / 1000, last = at.at(-1) / 1000;
    at.forEach((ms, i) => this.thunder(S, t + ms / 1000, { hard: .25 + .12 * i, pan: clamp(pan + (i % 2 ? .3 : -.3), -1, 1) }));
    section(S, t + first, { f: [D1, D1 * 1.5, D2 * 1.5], spread: [-24, -9, 8, 22], low: [140, 500, 2400], q: 3, a: (blast / 1000 - first) * .95, d: .06, g: .3, echo: .5, vib: 22, pan });
    grit(S, t + first, { n: 150, d: blast / 1000 - first, g: .4, f: 3800, q: .6, len: .9, early: .6, pan, echo: .4, drive: true }); inhale(S, t + last, { d: blast / 1000 - last, g: .75, f: 1.2, pan });
    slam(S, c, { g: 1.25, f: 36, d: 2.2, pan, echo: 1 }); this.thunder(S, c, { hard: 1, pan }); section(S, c, { f: [D3, D2, D1], spread: [-26, -10, 11, 25], low: [3600, 900, 200], q: 2, a: .008, hold: .2, d: .9, g: .34, echo: .7, pan }); glimmer(S, c + .1, { n: 14, d: .9, g: .026, up: .75, pan });
  },
  /* Something is turned over or yours now: an augment, a reward. Short, and without voices, as it is heard all the time. */
  reveal(S, t) {
    whoosh(S, t, { d: .3, g: .2, f: 1.1, echo: .4 }); drum(S, t + .07, { f: 72, g: .34, d: .4 });
    strike(S, t + .08, 'bronze', { f: A3, d: 1.2, g: .11, a: .004, echo: .8 }); strike(S, t + .1, 'crystal', { f: 1180, d: .8, g: .03, a: .006, echo: 1 }); glimmer(S, t + .1, { n: 9, d: .55, g: .022 });
  },
  crown(S, t, { chant }) {
    drum(S, t, { f: 60, g: .6, d: .6 }); horn(S, t, A3, { g: .22, a: .05, hold: .14, d: .3 }); horn(S, t + .02, D3, { g: .2, a: .05, hold: .14, d: .3 });
    const c = t + .44;
    slam(S, c, { g: .7, f: 48, d: 1.3, echo: .8 }); drum(S, c, { f: 55, g: .8, d: 1 }); [[D3, .24], [Fs4 / 2, .15], [A3, .2], [D4, .22]].forEach(([f, g], i) => horn(S, c + i * .012, f, { g, a: .07, hold: .9, d: 1.6, bright: 1.35, pan: i * .25 - .37 }));
    if (chant) choir(S, c, [D3, A3, D4, Fs4, A4, D5], { say: 'ah', a: .16, hold: .8, d: 1.9, g: .42 }); strike(S, c, 'bronze', { f: D3, d: 3, g: .16, echo: 1 }); glimmer(S, c + .1, { n: 24, d: 1.6, g: .03 });
  },

  /* the final duel and the end */
  final(S, t) { strike(S, t, 'bronze', { f: 62, d: 4, g: .5, a: .006, echo: 1 }); slam(S, t, { g: .7, f: 40, d: 1.4 }); horn(S, t + .08, D3, { g: .26, a: .16, hold: .7, d: 1.4 }); horn(S, t + .1, D2 * 1.5, { g: .26, a: .18, hold: .7, d: 1.4 }); choir(S, t + .1, [D2, A2, D3, F3], { say: 'oh', a: .4, hold: .6, d: 1.6, g: .34 }); for (const [k, f, g] of [[.6, 58, .5], [.75, 58, .55], [.9, 50, .85]]) drum(S, t + k, { f, g, d: .8 }); },
  crumble(S, t, { big }) { const k = big ? 1 : .7, d = big ? 1.9 : 1.2; air(S, t, { kind: 'brown', type: 'lowpass', f: [160, 300, 110], a: .1, hold: d * .4, d, g: 1.2 * k, gusts: [2, .5], echo: .5, drive: true }); rocks(S, t, { n: 110 * k, d, g: .95 * k }); strike(S, t, 'stone', { f: 62, d: .5, g: .4 * k, echo: .7, drive: true }); },
  fall(S, t, { ms = 1350, hold = 520, pan = 0 }) {
    const at = t + hold / 1000, d = ms / 1000;
    SOUNDS.crumble(S, t, {}); air(S, at, { f: [900, 700, 160], q: .8, d: d * 1.25, swell: .4, g: .75, gusts: [1.6, .4], pan, to: 0, echo: .8 });
    slam(S, at + d * .97, { g: .55, f: 36, d: 1.4, echo: 1 });
  },
  winner(S, t) {
    [[0, [Bb3 / 2, F3, Bb3, D4]], [.62, [C3, G3, C4, C4 * 1.26]], [1.24, [D3, A3, D4, Fs4]]].forEach(([k, chord], i) => {
      const last = i === 2, at = t + k;
      drum(S, at, { f: last ? 50 : 58, g: last ? .95 : .65, d: last ? 1.2 : .7 }); chord.forEach((f, j) => horn(S, at + j * .01, f, { g: .2, a: .06, hold: last ? 1.1 : .32, d: last ? 1.8 : .4, bright: 1.3, pan: j * .3 - .45 })); choir(S, at, chord.map(f => f * (last ? 1 : 1)), { say: 'ah', a: .12, hold: last ? 1 : .3, d: last ? 2 : .5, g: last ? .42 : .3 });
    });
    for (let i = 0; i < 7; i++) drum(S, t + .8 + i * .062, { f: 62, g: .16 + i * .04, d: .25 }); slam(S, t + 1.24, { g: .7, f: 44, d: 1.4 }); strike(S, t + 1.24, 'bronze', { f: D3, d: 3, g: .16, echo: 1 }); glimmer(S, t + 1.3, { n: 24, d: 1.8, g: .028 });
  },
  pop(S, t, { pan = 0 }) { drum(S, t, { f: 78, g: .55, d: .35, pan }); air(S, t, { type: 'lowpass', f: [3000, 500], a: .002, d: .16, g: .5, pan, echo: .5 }); grit(S, t + .06, { n: 50, d: 1.1, g: .28, f: 2300, q: .5, len: 1.6, pan, early: 1.3, echo: .3 }); },
  /* The scoreboard: somebody charges at whoever stands above them, and the blow. */
  lunge(S, t, { hard = .4 }) { whoosh(S, t, { d: .16 + .12 * hard, g: .16 + .16 * hard, f: .7 }); },
  clash(S, t, { hard = .4, pan = 0 }) {
    slam(S, t, { g: .3 + .4 * hard, f: 62 - 16 * hard, d: .3 + .4 * hard, pan, echo: .4 }); strike(S, t, 'steel', { f: R(480, 640), d: .3 + .5 * hard, g: .12 + .12 * hard, pan, echo: .5 }); strike(S, t + .008, 'iron', { f: R(210, 260), d: .2 + .3 * hard, g: .14 + .14 * hard, pan, echo: .4 });
    grit(S, t, { n: 10 + 26 * hard, d: .14 + .3 * hard, g: .3 + .3 * hard, f: 2600, q: .6, len: 1.4, pan, echo: .3 }); if (hard > .8) drum(S, t + .012, { f: 52, g: .5, d: .5, pan });
  },
  place(S, t, { won }) { if (won) { bowed(S, t, [D3, A3, D4, Fs4], { a: .25, hold: .4, d: 1.4, g: .2 }); strike(S, t + .2, 'bronze', { f: D4, d: 2, g: .08, a: .006, echo: .9 }); } else { bowed(S, t, [D2, A2, D3, F3], { a: .35, hold: .4, d: 1.6, g: .24, low: [200, 800, 260] }); strike(S, t, 'bronze', { f: D2, d: 2.4, g: .12, a: .01, echo: 1 }); } },

  /* between the screens */
  glass(S, t) {
    slam(S, t, { g: .6, f: 62, d: .5 }); air(S, t, { f: [3400, 1500], q: .4, a: .001, d: .22, g: .95, echo: .5, drive: true });
    grit(S, t, { n: 30, d: .28, g: .95, f: 1800, q: .5, len: 4.5, early: 2, echo: .5 }); grit(S, t + .05, { n: 90, d: 1.3, g: .5, f: 4000, q: .5, len: 1.7, early: 2, echo: .5 });
    for (let i = 0; i < 16; i++) strike(S, t + R(0, 1) ** 2 * .9, 'crystal', { f: R(850, 2700), d: R(.12, .5), g: R(.02, .055), pan: R(-.9, .9), echo: .6 });
  },
  sand(S, t, { ms = 1400 }) {
    const d = ms / 1000;
    air(S, t, { f: [260, 1000, 380], q: .5, d: d * 1.6, swell: .42, g: .95, gusts: [1.3, .5], echo: .5 }); air(S, t, { f: [1900, 3300, 2100], q: .5, d: d * 1.55, swell: .45, g: .36, gusts: [2, .55], pan: -.35, to: .35, echo: .3 });
    grit(S, t, { n: 700, d: d * 1.5, g: .16, f: 3600, q: .5, len: .6 });
  },
  portal(S, t, { open = 900, fall = 950, deep = 650 }) {
    const a = open / 1000, b = fall / 1000, c = deep / 1000, all = a + b + c;
    slam(S, t, { g: .65, f: 44, d: 1.1, echo: .9 }); inhale(S, t, { d: .3, g: .3, f: .6 });
    section(S, t, { f: [D1, D1, D1 * 1.5], spread: [-22, -8, 7, 21], low: [110, 420, 1500], q: 1.4, a: .3, hold: all - .5, d: .16, g: .15, echo: .6, vib: 14 });
    for (const [f, p] of [[330, -.6], [620, .6], [1150, 0]]) air(S, t, { f: [f, f * 1.3, f * 2.6], q: 2.2, a: .35, hold: all - .5, d: .12, g: .62, roam: [1.8, f * .45], gusts: [2.2, .5], pan: p, to: -p, echo: .7 });
    inhale(S, t + a, { d: b + c, g: .62, f: 1.1, echo: .6 }); section(S, t + a, { f: [D2, D3, D4], low: [200, 2600], a: (b + c) * .95, d: .06, g: .13, echo: .6 });
    glimmer(S, t + .1, { n: 26, d: all - .3, g: .03 });
  },
  triangles(S, t, { ms = 1010 }) {
    const d = ms / 1000;
    for (let i = 0; i < 13; i++) { const at = t + i / 13 * d, pan = R(-.7, .7); strike(S, at, 'stone', { f: 120 + i * 13 + R(-8, 8), d: .1, g: .16, pan, echo: .4 }); air(S, at, { f: R(1100, 2000), q: .8, a: .002, d: .05, g: .16, pan, echo: .3 }); }
    air(S, t, { f: [160, 1200], q: .6, a: d * .95, d: .5, g: .5, echo: .5 }); drum(S, t + d, { f: 52, g: .6, d: .9 });
  },
  loading(S, t, { ms = 5600 }) {
    const d = ms / 1000;
    bowed(S, t, [D1 * 2, A2], { a: d * .3, hold: d * .35, d: d * .4, g: .24, low: [140, 420, 160] });
    air(S, t, { f: [260, 520, 300], q: .7, a: d * .3, hold: d * .35, d: d * .35, g: .3, gusts: [.5, .6], roam: [.4, 120], echo: .5 }); for (const k of [.22, .47, .72]) { drum(S, t + d * k, { f: 48, g: .4, d: 1, echo: 1 }); drum(S, t + d * k + .24, { f: 48, g: .25, d: .8, echo: 1 }); }
  },
  banner(S, t, { pan = 0 }) { for (let i = 0; i < 4; i++) air(S, t + i * .075, { f: [300 + i * 60, 800, 320], q: .7, d: .15, swell: .4, g: .5, pan, echo: .3 }); lay(S, t + .4, { g: .55, f: .7, pan, echo: .3 }); drum(S, t + .4, { f: 66, g: .4, d: .4, pan }); strike(S, t + .4, 'iron', { f: 240, d: .25, g: .07, pan, echo: .5 }); },
  /* Paid: a coin or two on the counter, the stamp comes down, and two clear bells say yes. */
  paid(S, t) {
    for (const [k, f] of [[0, 1250], [.07, 1510], [.16, 1120]]) strike(S, t + k, 'coin', { f, d: .22, g: .08, pan: k * 3 - .2, echo: .3 });
    whoosh(S, t + .08, { d: .34, g: .12, f: .9, peak: .8, pan: -.2, to: .1 });
    const c = t + .43;
    drum(S, c, { f: 84, g: .34, d: .28, echo: .25 }); strike(S, c, 'wood', { f: 150, d: .12, g: .30, echo: .15 });
    for (const [k, f, g] of [[0, A4, .13], [.13, D5, .17]]) { strike(S, c + k, 'bronze', { f, d: 1.5, g, a: .003, echo: .7, pan: k ? .15 : -.15 }); strike(S, c + k, 'crystal', { f: f * 2, d: 1, g: g * .28, a: .006, echo: .9 }); }
    horn(S, c + .13, D3, { g: .07, a: .05, hold: .15, d: .7 }); horn(S, c + .13, A3, { g: .06, a: .05, hold: .15, d: .7 }); glimmer(S, c + .16, { n: 9, d: .7, g: .018 });
  },
  /* A red card. The hall holds its breath, the blast, and then everybody is on their feet. */
  ovation(S, t, { crowd = true }) {
    const people = lite ? 6 : 11, c = t + .5, throat = () => pickOne([R(140, 210), R(210, 320), R(320, 470)]);
    inhale(S, t, { d: .48, g: .42, f: .8 }); section(S, t, { f: [D2, D3], low: [140, 1700], a: .45, d: .06, g: .14, echo: .4 });
    slam(S, c, { g: 1.15, f: 38, d: 2.2, echo: .9 }); air(S, c, { kind: 'brown', type: 'lowpass', f: [900, 90], a: .01, hold: .2, d: 2.4, g: .7, echo: .5, drive: true });
    for (let i = 0; i < 2; i++) air(S, c + i * .24, { f: [300, 1500, 280], q: .5, d: 1.7, swell: .18, g: .5 - i * .18, pan: i ? .5 : -.5, to: i ? -.4 : .4, echo: .7 });
    strike(S, c, 'bronze', { f: D2, d: 3.4, g: .22, echo: 1 }); glimmer(S, c + .15, { n: 22, d: 1.8, g: .026 });
    [[D3, .22], [A3, .2], [D4, .2], [Fs4, .17]].forEach(([f, g], i) => horn(S, c + .10 + i * .012, f, { g, a: .06, hold: 1, d: 1.5, bright: 1.3, pan: i * .25 - .37 }));
    if (!crowd) return;
    for (let i = 0; i < people; i++) {
      const f = throat(), pan = R(-.9, .9), from = c + R(.05, .4);
      choir(S, from, [[f * .8, f * 1.45, f * 1.3, f * .85]], { say: pickOne(['ah', 'ah', 'oh']), a: R(.08, .22), hold: R(.7, 1.6), d: R(.8, 1.4), g: .092, echo: .8 });
      if (i % 2) choir(S, c + R(1.5, 2.5), [[f, f * 1.35, f * .9]], { say: 'ah', a: .07, hold: R(.2, .5), d: R(.4, .8), g: .075, echo: .8 });      // shouts from here and there
      if (i % 3 === 0) air(S, from, { f: [f * 3, f * 5.5, f * 3.6], q: 3, d: R(1.2, 2.2), swell: .25, g: .10, gusts: [9, .5], pan, echo: .6 });
    }
    for (const [f, p] of [[560, -.55], [980, .55], [1750, 0], [2900, .2]]) air(S, c + .05, { f: [f * .8, f * 1.2, f], q: 1, d: 4.9, swell: .17, g: f > 2000 ? .22 : .50, gusts: [5, .45], pan: p, echo: .7 });
    for (const [f, p] of [[1350, -.4], [1900, .4]]) grit(S, c + .3, { n: 760, d: 4.4, g: .32, f, q: .5, len: 2.3, early: 1.3, pan: p, echo: .5 });      // clapping
    for (const k of [1.9, 2.33, 2.76]) drum(S, c + k, { f: 56, g: .34, d: .5 });      // stamping
  },
  /* A button is pressed: a dry knock, and right after it a small bright bell that says it was heard. big: the ones that matter. */
  click(S, t, { big } = {}) {
    strike(S, t, 'wood', { f: 210, d: .045, g: .28, echo: .06 }); air(S, t, { f: 1500, q: .8, a: .001, d: .014, g: .2 });
    strike(S, t + .028, 'crystal', { f: big ? 784 : 1175, d: big ? .34 : .2, g: big ? .05 : .034, a: .004, echo: .3 });
    if (big) { strike(S, t + .095, 'crystal', { f: 1175, d: .46, g: .05, a: .004, echo: .4 }); strike(S, t, 'wood', { f: 118, d: .08, g: .16, echo: .1 }); }
  },
  /* The mouse comes over a button: hardly more than a breath. */
  hover(S, t) { air(S, t, { f: 2600, q: 1.2, a: .004, d: .03, g: .05 }); strike(S, t, 'crystal', { f: R(1540, 1600), d: .07, g: .009, a: .005, echo: .1 }); },
  /* down: straight down the middle of a pack, slow at first and then all at once. */
  rip(S, t, { ms = 820, down }) {
    const d = ms / 1000;
    if (down) {
      grit(S, t, { n: 520 * d, d, g: .62, f: 1900, q: .5, len: 1.7, early: .6, echo: .15 }); grit(S, t, { n: 240 * d, d, g: .6, f: 750, q: .6, len: 4, early: .55, echo: .15 });
      air(S, t, { f: [700, 1500, 3000], q: .7, d: d * 1.15, swell: .86, g: .5, gusts: [12, .7] }); inhale(S, t, { d, g: .26, f: .7 });
      return;
    }
    grit(S, t, { n: 420 * d, d, g: .55, f: 2600, q: .5, len: 1.3, early: .9, pan: -.4, to: .4 }); grit(S, t, { n: 160 * d, d, g: .5, f: 900, q: .6, len: 3, early: .9, pan: -.4, to: .4 });
    air(S, t, { f: [1300, 2600, 3400], q: .7, d: d * 1.1, swell: .8, g: .42, gusts: [9, .7], pan: -.4, to: .4 }); inhale(S, t, { d, g: .22, f: .9 });
  },
  knocks(S, t, { creak }) {
    [0, .3, .6].forEach((k, i) => { drum(S, t + k, { f: 70, g: .4 + i * .14, d: .4 }); strike(S, t + k, 'wood', { f: 96, d: .16, g: .3 + i * .08 }); grit(S, t + k, { n: 14, d: .16, g: .22, f: 1500, len: 3 }); });
    if (creak) { strike(S, t + .74, 'iron', { f: 430, d: .4, g: .2, echo: .5 }); section(S, t + .84, { f: [74, 118, 92, 150], spread: [-20, 9], low: [500, 1500, 700], q: 5, a: .06, hold: .3, d: .25, g: .10, vib: 40, echo: .4 }); }
    else grit(S, t + .6, { n: 60, d: .4, g: .4, f: 1200, len: 3, early: 1.4 });
  },
  /* A hall full of people: a roar, and then "hey! hey! hey!". */
  cheer(S, t) {
    const people = lite ? 5 : 9, throat = () => pickOne([R(150, 215), R(230, 330), R(320, 440)]);
    for (let i = 0; i < people; i++) { const f = throat(); choir(S, t + R(0, .28), [[f * .85, f * 1.28, f * 1.12, f * .8]], { say: pickOne(['ah', 'ah', 'oh']), a: R(.08, .2), hold: R(.35, .8), d: R(.6, 1.1), g: .055, echo: .8 }); }
    for (const [f, p] of [[620, -.5], [1050, .5], [1900, 0]]) air(S, t, { f: [f * .8, f * 1.15, f * .9], q: 1.1, d: 3.4, swell: .2, g: .34, gusts: [4, .45], pan: p, echo: .7 });
    grit(S, t + .15, { n: 620, d: 2.9, g: .20, f: 1500, q: .5, len: 2.4, early: 1.15, echo: .5 });       // clapping
    for (const k of [1.25, 1.68, 2.11]) { drum(S, t + k, { f: 58, g: .42, d: .5 }); for (let i = 0; i < people - 2; i++) { const f = throat(); choir(S, t + k + R(0, .045), [[f, f * 1.22, f * .9]], { say: 'ah', a: .025, hold: .07, d: .2, g: .06, echo: .7 }); } }
  },
  coins(S, t) { for (let i = 0; i < 11; i++) strike(S, t + R(0, .42), 'coin', { f: R(900, 1700), d: R(.08, .28), g: R(.05, .13), pan: R(-.4, .4), echo: .35 }); grit(S, t, { n: 26, d: .45, g: .34, f: 2300, len: 2, echo: .2 }); lay(S, t, { g: .35, f: .8 }); },
};

/* How loud each one is next to the others, set by measuring them. */
const TRIM = { holy: 1.15, violet: .88, disco: 1.5, rocket: 2, whistle: 1.5, firework: 1.3, coinrain: 1.5, hover: 4.6, paid: 1.7, rip: 1.8, knocks: 1.25, cheer: 1.65, river: 1.2, overheat: 1.3, explosion: 1.2, click: 2.19, pick: 1.75, lift: 1.28, back: 1.32, pass: 1.05, more: 2.4, turn: 2.34, no: 1.77, added: 1.74, reveal: 1.25, first: 1.6, rattle: 1.68, coins: 1.82, freeze: 1.24, thaw: 1.13, count: 0.81, wheel: 1, cards: 1.29, shuffle: 1.87, gather: 1.56, stack: 2.11, unlock: 1.32, coin: 1.56, banner: 0.88, pop: 1.79, loading: 0.6, place: 0.69, throw: 0.77, water: 1.06, again: 1.7, chains: 1.51, go: 1.01, tie: 0.69, round: 0.63, trade: 0.84, signal: 1.2, clank: 1.34, revive: 1.07, skip: 1.45, shots: 1.28, penalty: 0.95, triangles: 1.07, frost: 1.18, scorch: 0.55, smoke: 0.84, duel: 0.92, out: 1.29, crumble: 1.26, glass: 1.96, sand: 0.73, portal: 1.19, fall: 1.6, final: 1.26, thunder: 1.3, surge: 0.91, trumpet: 1.67, gunshot: 1.35, blast: 1.46, solar: 0.9, glory: 1.55, crown: 1.52, winner: 1.37, rift: 1.84, impact: 2.25 };
function perform(S, name, t, o) {
  const own = { ...S, bus: S.ctx.createGain(), send: S.ctx.createGain(), pure: S.ctx.createGain() }, k = (TRIM[name] || 1) * (o.vol || 1);
  own.bus.gain.value = own.send.gain.value = own.pure.gain.value = k;
  own.bus.connect(S.bus); own.send.connect(S.send); own.pure.connect(S.pure);
  SOUNDS[name](own, t, o);
}

/* ---------- playing them ---------- */
const level = (v = volume) => muted ? 0 : v ** 1.5 * 1.15;
function wake() {
  if (!A) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A = stage(new C({ latencyHint: 'interactive' }), level()); } catch { return; } setTimeout(() => window.TrinityStones?.ready(), 1200); }
  if (A.ctx.state === 'suspended') A.ctx.resume().catch(() => {});
}
// Browsers keep a page silent until somebody touches it.
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (A && document.hidden) A.ctx.suspend(); else if (A) wake(); });
/* Music: one track in the main menu, one at the table, one for the final duel, one from the last card to the scoreboard, and another that takes over during a duel. All start
   over when they end, have a volume of their own next to that of the effects, and rest while the page
   is hidden. The tracks of the table and of the final duel wait where they were; the others start from the top every time.
   skip: seconds of silence at the end that are left out when the track repeats.
   from: where the track really begins, after the silence. end: where it starts over, in seconds, after a short fade. */
const TRACKS = {      // how loud, and how many ms to fade in and out
  lobby: { file: 'music/echoes-of-the-past.mp3', under: .45, rise: 1800, fall: 1400, fresh: true, skip: 3.3 },
  table: { file: 'music/fields-of-glass.mp3', under: .58, rise: 2000, fall: 450 },
  duel: { file: 'music/shell-of-what-was.mp3', under: .72, rise: 180, fall: 1300, fresh: true },
  final: { file: 'music/riven.mp3', under: .95, rise: 900, fall: 900, from: 1.9, end: 470 },
  victory: { file: 'music/victory.mp3', under: .5, rise: 260, fall: 1400, fresh: true, from: 1, end: 96.4 },
};
/* The music of the table: one of these, drawn at the start of every game, and it repeats until that game is over. */
const TABLE = [
  TRACKS.table,
];
/* A match of the tournament has music of its own. cross: seconds in which the end of the track runs into its beginning. soft: how much of
   that the beginning takes to come up; without it, it starts at full strength. */
const CUP = {
};
/* From the playoffs on, with 8 players left or fewer, the stakes are high. */
const LATE = {
};
const BASE = { duel: TRACKS.duel, final: TRACKS.final };
/* The tracks of a new game. cup: 'cup' for a match of the tournament, 'late' for one of the last rounds. */
function deal(cup = false) {
  const list = TABLE.filter(t => !t.gone), own = k => (cup === 'late' ? [LATE[k], CUP[k]] : cup ? [CUP[k]] : []).find(t => t && !t.gone), was = TRACKS[tune], next = { table: own('table') || list[Math.floor(Math.random() * list.length)] || TRACKS.table, duel: own('duel') || BASE.duel, final: own('final') || BASE.final };
  for (const k in next) if (TRACKS[k] !== next[k]) { const old = TRACKS[k]; hold(old); old.swell = 0; TRACKS[k] = next[k]; }
  TRACKS.table.top = true; TRACKS.final.top ||= !!cup;
  if (tune === 'table' || was && TRACKS[tune] !== was) { const now = tune; tune = null; music(now); }      // a new game straight after another
}
/* A track that is not there: another one takes its place, or silence. */
function missing(t) {
  hold(t); t.el = t.twin = null; t.gone = true;
  const k = Object.keys(TRACKS).find(x => TRACKS[x] === t); if (!k) return;
  const next = k === 'table' ? TABLE.find(x => !x.gone) : BASE[k]; if (!next || next.gone) return;
  TRACKS[k] = next; next.top = true;
  if (tune) ready(next);
  if (tune === k) { tune = null; music(k); }
}
const hold = t => { t.el?.pause(); t.twin?.pause(); };
/* The track runs into itself: a second player starts it from the top while the first one goes silent. */
function cross(t, e) {
  if (t.el !== e || e.paused || t.next) return;
  const left = e.duration - e.currentTime - t.cross; if (!(left < .7)) return;
  t.next = setTimeout(() => {
    t.next = 0; if (t.el !== e || e.paused) return;
    const b = t.twin || player(t), began = performance.now(), ms = t.cross * 1000; b.currentTime = 0; t.twin = e; t.el = b; t.in = t.soft ? 0 : 1; t.out = 1; mix();
    b.play().catch(() => { if (t.el === b) { t.el = e; t.twin = b; t.in = 1; mix(); } });      // not allowed: the first one repeats by itself
    const run = setInterval(() => { const q = Math.min(1, (performance.now() - began) / ms); if (t.el === b) { t.in = t.soft ? Math.sin(q * Math.PI / 2) : 1; t.out = Math.cos(q * Math.PI / 2); } if (q >= 1 || t.el !== b) { clearInterval(run); if (t.el === b) e.pause(); } mix(); }, 25);
  }, Math.max(0, left * 1000));
}
/* The end of a duel: the shot falls on its first great blow, `hit` seconds in. It is an effect, so it follows that volume. */
const STING = { file: 'music/winters-wrath.mp3', hit: 1.35, under: .8, back: 1.3 };      // back: the music returns this long after the blow
let tune = null, fading = 0, due = 0;
function readySting() {
  if (STING.el || STING.gone) return;
  STING.el = new Audio(STING.file); STING.el.preload = 'auto';
  STING.el.addEventListener('error', () => { STING.el = null; STING.gone = true; });
}
/* Returns how to ask when the blow falls (ms from now), or null in a copy without the file.
   lead: ms until the blow should fall, if that is sooner than in the file: then it starts further in.
   next: asked after the blow which music may return: 'table', 'final', or nothing yet. */
function finale({ next = () => null, lead = STING.hit * 1000 } = {}) {
  readySting();
  const e = STING.el, t0 = performance.now(), back = () => { due = 0; const n = tune === 'rest' && next(); if (n) music(n); };
  if (!e) { back(); return null; }
  const hit = Math.min(STING.hit, lead / 1000), from = STING.hit - hit;
  mix(); e.currentTime = from; e.play().catch(() => {});
  clearTimeout(due); due = setTimeout(back, (hit + STING.back) * 1000);
  return { hit: hit * 1000, left: () => (e.paused || e.currentTime <= from ? hit * 1000 - (performance.now() - t0) : (STING.hit - e.currentTime) * 1000) };
}
function mix() { for (const t of Object.values(TRACKS)) if (t.el) { const v = level(tunes) * t.under * t.swell * (t.dip ?? 1); t.el.volume = clamp(v * (t.in ?? 1), 0, 1); t.el.muted = muted || !tunes; if (t.twin) { t.twin.volume = clamp(v * (t.out ?? 0), 0, 1); t.twin.muted = t.el.muted; } } if (STING.el) { STING.el.volume = clamp(level() * STING.under, 0, 1); STING.el.muted = muted || !volume; } }
function ready(t) {
  if (t.el || t.gone) return;
  t.el = player(t); t.swell = 0;
  if (t.skip) t.el.addEventListener('timeupdate', () => { if (t.el?.duration - t.el?.currentTime < t.skip) t.el.currentTime = .5; });
  if (t.end) t.el.addEventListener('timeupdate', () => { if (!t.turning && t.el?.currentTime > t.end - 1.6) startOver(t); });
}
function player(t) {
  const e = new Audio(t.file); e.loop = true; e.preload = 'auto';
  e.addEventListener('playing', fade);      // the browser may hold the music back until the first click: it fades in from there
  if (t.cross) e.addEventListener('timeupdate', () => cross(t, e));
  e.addEventListener('error', () => missing(t));
  return e;
}
function startOver(t) {
  t.turning = setInterval(() => {
    const left = t.el ? t.end - t.el.currentTime : 0;
    if (left <= 0 || left > 2) { clearInterval(t.turning); t.turning = 0; t.dip = 1; if (t.el && left <= 0) t.el.currentTime = t.from || 0; } else t.dip = Math.min(1, left / 1.2);
    mix();
  }, 30);
}
const resume = () => { const e = TRACKS[tune]?.el; if (e?.paused && !document.hidden) e.play().catch(() => {}); };      // if the browser says no, the next click starts it
/* The next time the final duel's track is asked for, it starts from the top. */
function rewind() { TRACKS.final.top = true; }
/* 'lobby', 'table', 'final', 'victory', 'duel', 'rest' (silence around the end of a duel) or null. */
function music(name) {
  if (TRACKS[name]?.gone && (name === 'final' || name === 'victory')) name = 'table';
  if (name === tune) return;
  if (name) for (const [k, t] of Object.entries(TRACKS)) if ((k === 'lobby') === (name === 'lobby')) ready(t);
  if (name === 'duel') readySting();
  if ((!tune || tune === 'lobby') && name && name !== 'lobby' && TRACKS.table.el) TRACKS.table.el.currentTime = 0;
  tune = name;
  const t = TRACKS[name];
  if (t?.el && (t.fresh || t.top)) { t.twin?.pause(); t.in = 1; t.el.currentTime = t.from || 0; t.swell = 0; t.top = false; }
  mix(); resume(); fade();
}
function fade() {
  clearInterval(fading);
  let last = performance.now();
  fading = setInterval(() => {
    const now = performance.now(), d = now - last; last = now;
    let busy = false;
    for (const [k, t] of Object.entries(TRACKS)) if (t.el) {
      const goal = k === tune ? 1 : 0;
      if (goal && t.el.paused) continue;
      t.swell = goal ? Math.min(1, t.swell + d / t.rise) : Math.max(0, t.swell - d / (tune === 'rest' ? 1900 : tune === 'victory' ? 700 : tune === 'final' && k === 'table' ? 1600 : t.fall));
      if (t.swell !== goal) busy = true; else if (!goal) hold(t);
    }
    mix();
    if (!busy) clearInterval(fading);
  }, 30);
}
for (const e of ['pointerup', 'keydown']) addEventListener(e, resume, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) Object.values(TRACKS).forEach(hold); else resume(); });
const heard = [];
window.TrinitySound = {
  play(name, o = {}, delay = 0) {
    if (window.trinityHeard) window.trinityHeard.push([name, Math.round(performance.now() + delay)]);
    if (!A || muted || A.ctx.state !== 'running') return;
    const now = A.ctx.currentTime;
    while (heard.length && heard[0][1] < now - 1) heard.shift();
    if (heard.filter(h => h[0] === name && Math.abs(h[1] - now - delay / 1000) < .02).length) return;      // the same sound twice at once is only louder
    heard.push([name, now + delay / 1000]);
    try { perform(A, name, now + .004 + Math.max(0, delay) / 1000, o); } catch (e) { console.warn('sound', name, e); }
  },
  /* Another tune takes over for a while: the music steps back. */
  duck(ms) { const t = TRACKS[tune]; if (!t || t.turning) return; clearTimeout(t.ducked); t.dip = .06; mix(); t.ducked = setTimeout(() => { t.dip = 1; mix(); }, ms); },
  music, deal, finale, rewind, sting: STING, get falling() { return tune === 'rest' && !!due; }, get tune() { return tune; }, tracks: TRACKS,
  /* Everything still sounding or planned fades away: the game it belonged to is gone. */
  hush(ms = 250) {
    STING.el?.pause(); clearTimeout(due); due = 0;
    if (!A) return;
    for (const g of [A.bus, A.send, A.pure]) { g.gain.setTargetAtTime(0, A.ctx.currentTime, ms / 4000); setTimeout(() => g.disconnect(), ms * 2); }
    A.fresh();
  },
  get muted() { return muted; }, get state() { return A?.ctx.state; }, get volume() { return volume; }, get musicVolume() { return tunes; },
  /* v: the effects. m: the music. */
  set(v, off = muted, m = tunes) {
    volume = clamp(v, 0, 1); tunes = clamp(m, 0, 1); muted = off; mix();
    try { localStorage.setItem(KEY, JSON.stringify({ volume, music: tunes, muted })); } catch {}
    if (A) A.master.gain.setTargetAtTime(level(), A.ctx.currentTime, .03);
  },
  /* For testing: one sound into a buffer. */
  async render(name, o = {}, seconds = 5, at = .01) { if (window.TrinityStones) await TrinityStones.ready(); const c = new OfflineAudioContext(2, 44100 * seconds, 44100), S = stage(c, level() || .67); perform(S, name, at, o); return c.startRendering(); },
  names: Object.keys(SOUNDS),
};
})();
