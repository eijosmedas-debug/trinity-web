/* The sound of the four colours: each suit is a power of its own, heavy and cinematic, when a 4 floods the table.
   They are too rich to be made while the picture moves, so each is built once, in the background, into a finished
   recording (ready, get), with a large room of its own, and only played back after that (sound.js).
     lightning: space tears open. A vacuum, a hum that overloads in pulses, arcs, cold open fifths.
     luck:      time runs backwards. Swells that grow until they are cut off, fine wheels turning, old roots creaking.
     smoke:     fire under the ground. Smoke that rolls out low, a slow heavy heartbeat, one dark chord like a furnace that opens.
     prism:     raw power. A sonic blast, a wall of overtones that opens like a shutter, and light that splits into five.
   LEAD: seconds in the recording before the blow. */
window.TrinityStones = (() => {
const RATE = 44100, LEAD = .1, LONG = 5.2, R = (a, b) => a + Math.random() * (b - a), few = matchMedia('(pointer: coarse)').matches;

/* ---------- raw material, made once ---------- */
const stuff = { room: [] };
/* A dark room as large as a cathedral: the deep tones stay for five seconds, the bright ones are gone after one. */
function hisses() {
  if (stuff.noise) return;
  const n = RATE * 4, noise = new Float32Array(n), brown = new Float32Array(n); let b = 0;
  for (let i = 0; i < n; i++) { noise[i] = Math.random() * 2 - 1; b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; brown[i] = b * 3.5; }
  Object.assign(stuff, { noise, brown });
}
const walls = c => stuff.room[c] ||= (() => {
    const len = Math.floor(RATE * 5), d = new Float32Array(len), pre = Math.floor(RATE * (.024 + c * .003)); let a = 0, z = 0;
    let low = 1, mid = 1, high = 1; const kl = Math.exp(-6.9 / (5.2 * RATE)), km = Math.exp(-6.9 / (3.4 * RATE)), kh = Math.exp(-6.9 / (1.3 * RATE));
    for (let i = pre; i < len; i++) {
      const w = Math.random() * 2 - 1, q = Math.min(1, (i - pre) / (RATE * .045)); a += (w - a) * .035; z += (w - z) * .3;
      d[i] = (a * 2.6 * low + (z - a) * .8 * mid + (w - z) * .22 * high) * q * Math.min(1, (len - i) / (RATE * .4)); low *= kl; mid *= km; high *= kh;
    }
    return d;
  })();
const material = () => { hisses(); walls(0); walls(1); return stuff; };
/* Small snaps in a row at a given pace, each a hair different: an arc of current, wood that slips and sticks, a wheel.
   at: a list of [second, loudness, length in ms] */
function snaps(at, d, soft = 0) {
  const v = new Float32Array(Math.ceil(d * RATE));
  for (const [s, loud, ms] of at) { const from = Math.floor(s * RATE), size = ms / 1000 * RATE; let y = 0; for (let i = 0; i < size * 6 && from + i < v.length; i++) { const w = (Math.random() * 2 - 1) * Math.exp(-i / size); y += (w - y) * (1 - soft); v[from + i] += y * loud; } }
  return v;
}

/* ---------- the table everything is mixed on ---------- */
function desk(x, out) {
  const m = material(), keep = (d, two) => { const b = x.createBuffer(two ? 2 : 1, (two ? d[0] : d).length, RATE); two ? d.forEach((q, c) => b.copyToChannel(q, c)) : b.copyToChannel(d, 0); return b; };
  const gain = v => { const g = x.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7, g = 0) => { const e = x.createBiquadFilter(); e.type = type; e.frequency.value = f; e.Q.value = q; e.gain.value = g; return e; }, chain = (...e) => { e.reduce((a, b) => (a.connect(b), b)); return e[0]; };
  const heat = k => { const w = x.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = Math.tanh((i / 1024 - 1) * k) / Math.tanh(k); w.curve = c; w.oversample = '4x'; return w; };
  const mix = gain(1), send = gain(1), hall = x.createConvolver(), press = x.createDynamicsCompressor(); hall.buffer = keep(m.room, true);
  press.threshold.value = -20; press.ratio.value = 2.6; press.knee.value = 18; press.attack.value = .012; press.release.value = .3;
  chain(send, filter('highpass', 150), hall, gain(.95), mix); chain(mix, filter('highpass', 26), filter('lowshelf', 105, .7, 2), filter('peaking', 2900, .8, -2.5), filter('highshelf', 7800, .7, -3), press, heat(1.15), out);
  const noise = keep(m.noise), brown = keep(m.brown);
  /* Every layer has a fader of its own. */
  let dry = mix, wet = send; const fader = db => { dry = gain(10 ** (db / 20)); wet = gain(10 ** (db / 20)); dry.connect(mix); wet.connect(send); };
  /* A place in the picture for a sound. pan: one place, or a list it moves through. */
  const spot = (t, d, { g = 1, pan = 0, room = .3 } = {}) => { const v = gain(g), p = x.createStereoPanner(), l = [].concat(pan); if (l.length > 1) p.pan.setValueCurveAtTime(Float32Array.from(l), t, d); else p.pan.value = l[0]; v.connect(p); p.connect(dry); if (room) chain(p, gain(room), wet); return v; };
  const hiss = (t, d, kind = noise) => { const s = x.createBufferSource(); s.buffer = kind; s.loop = true; s.start(t, Math.random() * 3.5); s.stop(t + d + .05); return s; };
  /* a: the rise, then it falls away. Falls: how much is lost over d, in the way things that ring fall. */
  const fall = (param, t, a, d, g) => { param.setValueAtTime(0, t); param.linearRampToValueAtTime(g, t + a); param.setTargetAtTime(0, t + a, d / 5); };
  /* The other way round: it grows and grows, and is cut off. */
  const grow = (param, t, d, g) => { param.setValueAtTime(g * .004, t); param.exponentialRampToValueAtTime(g, t + d); param.linearRampToValueAtTime(0, t + d + .022); };
  const ride = (param, t, d, l) => { param.setValueAtTime(l[0], t); l.slice(1).forEach((v, i) => param.exponentialRampToValueAtTime(v, t + d * (i + 1) / (l.length - 1))); };
  const api = {
    x, fader, gain, filter, chain, heat, spot, hiss, fall, grow, ride, noise, brown, keep,
    /* The pressure wave: what you feel. Its overtones carry it on small speakers. */
    sub(t, { from = 92, to = 33, d = 1.6, g = .8, warm = 1.8, a = .004 }) { const o = x.createOscillator(), v = gain(0), p = spot(t, d, { g, room: .12 }); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + Math.min(.5, d * .4)); fall(v.gain, t, a, d, 1); chain(o, v, heat(warm), filter('lowpass', 420, .5), p); o.start(t); o.stop(t + d * 1.8); },
    /* Air pushed out of the way: one soft, broad blow, never a crack. */
    blow(t, { g = .7, d = .9, f = [1500, 90], room = .7 }) { for (const [k, side] of [[1, -.35], [.82, .35]]) { const v = gain(0), l = filter('lowpass', f[0], .5); ride(l.frequency, t, d * .7, [f[0] * k, f[1]]); fall(v.gain, t, .006, d, 1); chain(hiss(t, d * 2, brown), l, v, heat(1.6), spot(t, d, { g: g * .7, pan: side, room })); } },
    /* Glass, metal or light, rubbed until it sings: noise through very narrow gates, so it lives and never sounds like a tone generator.
       f: the notes. glide: how the pitch moves. back: it grows and is cut off. */
    sing(t, { f, q = 110, a = .2, d = 3, g = .3, tilt = .5, glide, room = .9, wide = .9, back, gap = 0 }) {
      f.forEach((hz, i) => {
        const s = t + i * gap, z = Math.min(q, hz * .3), e = filter('bandpass', hz, z), e2 = filter('bandpass', hz * R(.9985, 1.0015), z), v = gain(0), long = d * (1 - .5 * i / f.length), k = g * Math.sqrt(z / hz) * 1.9 * (i + 1) ** -tilt;      // deep notes answer at once
        if (glide) for (const b of [e, e2]) ride(b.frequency, s, back ? a : long * .8, glide.map(z => hz * z));
        if (back) grow(v.gain, s, a, k * 1.6); else fall(v.gain, s, a * R(.8, 1.2), long, k);
        chain(hiss(s, back ? a : a + long * 1.7), e, e2, gain(3.4), v, spot(s, back ? a : a + long, { pan: f.length > 1 ? ((i * 2.399) % 2 - 1) * wide : 0, room }));
      });
    },
    /* Something huge moving past: air through a tube that changes its length. */
    pass(t, { d = 1.5, peak = .4, f = [120, 900, 160], g = .5, pan = 0, tube = [.009, .0016, .012], keep: fb = .72, q = .9, room = .5 }) {
      const v = gain(0), l = x.createDelay(.05), back = gain(fb), e = filter('bandpass', f[0], q), sum = gain(.6), src = hiss(t, d); ride(e.frequency, t, d, f); ride(l.delayTime, t, d, tube);
      const c = new Float32Array(96); for (let i = 0; i < 96; i++) { const z = i / 95; c[i] = z < peak ? (z / peak) ** 2.6 : (1 - (z - peak) / (1 - peak)) ** 1.9; } v.gain.setValueCurveAtTime(c, t, d);
      src.connect(sum); src.connect(l); l.connect(filterBack()); l.connect(sum); chain(sum, e, v, spot(t, d, { g, pan, room }));
      function filterBack() { const lp = filter('lowpass', 3800, .4); chain(lp, back, l); return lp; }
    },
    play(t, data, { g = .5, pan = 0, room = .6, through = [], rate = 1 }) { const s = x.createBufferSource(); s.buffer = keep(data); s.playbackRate.value = rate; chain(s, ...through, spot(t, data.length / RATE, { g, pan, room })); s.start(t); },
    /* Many overtones over one deep note, seen through a shutter that opens and closes. */
    wall(t, { f, n = 26, a = .03, d = 2.2, g = .4, open = [300, 4200, 500], q = .8, drift = 5, room = .5, warm = 2.2 }) {
      for (const [side, cents] of few ? [[0, 0]] : [[-.55, -drift], [.55, drift]]) {
        const v = gain(0), l = filter('lowpass', open[0], q), sum = gain(.16); ride(l.frequency, t, d * .75, open); fall(v.gain, t, a, d, 1);
        for (let k = 1; k <= n; k++) { if (f * k > 9000) break; const o = x.createOscillator(), h = gain(k ** -.72 * R(.6, 1)); o.frequency.value = f * k * (1 + R(-.0011, .0011)); o.detune.value = cents; o.connect(h); h.connect(sum); o.start(t + R(0, .004)); o.stop(t + a + d * 1.7); }
        chain(sum, l, v, heat(warm), spot(t, d, { g, pan: side, room }));
      }
    },
  };
  return api;
}

/* ---------- the four powers ---------- */
/* h: when the blow lands. b: two 4s. Every layer has a name, so each can be listened to on its own. */
const POWER = {
  lightning: (s, h) => ({
    sub() { s.sub(h, { from: 88, to: 36, d: 1.9, g: .8 }); for (const [k, g] of [[.27, .5], [.47, .34], [.61, .22]]) s.sub(h + k, { from: 74, to: 44, d: .5, g: g }); },
    blow() { s.blow(h, { g: .62, d: .85, f: [2400, 110] }); },
    vacuum() { s.pass(h - .1, { d: 1.9, peak: .16, f: [2600, 420, 130, 210], tube: [.0012, .006, .014, .009], g: .95, pan: [-.5, .5, 0], keep: .82 }); s.pass(h + .22, { d: 1.7, peak: .38, f: [180, 1300, 300], tube: [.012, .0021, .0075], g: .5, pan: [.8, -.8], keep: .8 }); },
    // The hum: it swells in pulses that come closer together, as if more goes in than it can hold.
    hum() { const v = s.gain(0), t = h + .02, l = s.filter('lowpass', 900, 1.2); v.gain.setValueAtTime(0, t); for (const [k, g] of [[0, 1], [.27, .8], [.47, .66], [.61, .5], [.71, .42]]) { v.gain.linearRampToValueAtTime(g, t + k + .03); v.gain.exponentialRampToValueAtTime(g * .16, t + k + .19 - k * .12); } v.gain.exponentialRampToValueAtTime(.0004, t + 1.9); s.ride(l.frequency, t, 1.6, [2200, 700, 240]);
      const sum = s.gain(.3); for (const k of [1, 2, 3, 4, 5, 6, 8, 10, 12, 15]) for (const c of [-4, 5]) { const o = s.x.createOscillator(), e = s.gain(k ** -.55); o.frequency.value = 55 * k; o.detune.value = c; s.chain(o, e, sum); o.start(t); o.stop(t + 2); } s.chain(sum, l, v, s.heat(2.6), s.spot(t, 2, { g: .42, room: .45 })); },
    // Arcs: a hundred snaps a second, that flare up and break off, somewhere out in the room.
    arcs() { for (const [k, d, p, g] of [[0, .3, 0, 1], [.27, .2, -.7, .8], [.47, .16, .7, .65], [.66, .5, -.3, .45], [1.25, .16, .6, .22]]) { const l = []; let z = 0; while (z < d) { l.push([z, (1 - z / d) ** 1.4 * R(.3, 1), R(.25, 1.1)]); z += R(.0055, .0125) * (Math.random() < .12 ? 3 : 1); } s.play(h + k, snaps(l, d + .05, .25), { g: 1.25 * g, pan: p, room: .95, through: [s.filter('highpass', 700), s.filter('peaking', 2300, 1.2, 7), s.filter('lowpass', 6800, .5)] }); } },
    cold() { s.sing(h + .03, { f: [110, 165, 220, 330, 494, 659, 988, 1318, 1976, 2960], a: .34, d: 3.4, g: .52, glide: [.985, 1, 1], q: 130, tilt: .1 }); },
    after() { s.sing(h + .5, { f: [1318, 1976, 2637, 3951], a: .7, d: 2.6, g: .15, q: 220, tilt: .2, room: 1.4 }); },
  }),
  luck: (s, h) => ({
    sub() { s.sub(h, { from: 80, to: 36.7, d: 2, g: .8 }); },
    blow() { s.blow(h, { g: .55, d: .9, f: [1300, 80] }); },
    // Back through time: the same bell again and again, each before it was struck, closer and closer.
    rewind() { [[.0, .42, 1], [.46, .3, .75], [.8, .22, .56], [1.05, .16, .4]].forEach(([k, d, g], i) => { s.sing(h + k + .04, { f: [293.7, 440, 659.3, 830.6, 1174.7, 1661].map(z => z * [1, 1, 1.5, 2][i]), back: true, a: d, g: .62 * g, q: 70, tilt: .35, wide: .8, room: 1.1, glide: [.94, 1] }); s.pass(h + k, { d: d + .06, peak: .94, f: [240, 1700], tube: [.011, .0018], g: .5 * g, pan: i % 2 ? [.7, -.4] : [-.7, .4], keep: .7 }); }); },
    // Fine wheels: they race, slow down, and stand still.
    wheels() { const l = [], r = []; let z = .02, k = 0; while (z < 1.9) { (k % 2 ? l : r).push([z, .9 * (1 - z / 2.2) * (k % 4 ? .55 : 1), k % 2 ? .8 : 1.5]); z += .034 + .15 * (z / 1.9) ** 2.2; k++; } for (const [q, p, f] of [[l, -.55, 1050], [r, .55, 760]]) s.play(h, snaps(q, 2.1, .3), { g: 1.7, pan: p, room: 1.2, through: [s.filter('bandpass', f, 5), s.filter('peaking', f * 2.43, 9, 12), s.filter('lowpass', 4200, .5)] }); },
    // The roots: old wood that slips and holds, deep in the ground.
    roots() { for (const [k, d, p, f] of [[.0, .62, -.5, 1], [.34, .55, .5, .82], [.74, .8, 0, .66]]) { const l = []; let z = 0; while (z < d) { l.push([z, Math.sin(Math.PI * z / d) * R(.6, 1), 2.4]); z += 1 / (R(30, 38) + 46 * Math.sin(Math.PI * z / d)) / f; } const data = snaps(l, d + .1, .72), body = s.gain(1); for (const [hz, q, g] of [[118, 9, 1.4], [205, 12, 1.2], [342, 14, .8], [610, 12, .42]]) { const e = s.filter('bandpass', hz * f, q); s.play(h + k, data, { g: 3.6 * g, pan: p, room: .55, through: [e] }); } } },
    age() { s.sing(h + .05, { f: [73.4, 146.8, 220, 293.7, 440, 659.3, 830.6, 1318.5, 1760], a: .5, d: 3.6, g: .56, q: 120, glide: [.97, 1, 1.003], tilt: 0 }); },
    after() { s.sing(h + 1.15, { f: [1174.7, 1661, 2349, 3322], a: .5, d: 2.4, g: .14, q: 200, tilt: .2, room: 1.4 }); },
  }),
  /* Everything here stays low and stands still in pitch: no whistling air, no notes that slide. */
  smoke: (s, h) => ({
    sub() { s.sub(h, { from: 84, to: 36.7, d: 2.2, g: .85, a: .006 }); },
    blow() { s.blow(h, { g: .7, d: 1.2, f: [1100, 75] }); },
    // The heart of the fire: two slow, heavy beats after the blow.
    heart() { for (const [k, g] of [[.62, 1], [.84, .62], [1.62, .5], [1.84, .3]]) { s.sub(h + k, { from: 70, to: 41, d: .5, g: g * .8, a: .01, warm: 2.4 }); s.blow(h + k, { g: .3 * g, d: .3, f: [420, 80], room: .5 }); } },
    // Smoke rolls out over the table, thick and slow, from the middle to both sides.
    roll() { for (const [k, d, p, f, g] of [[0, 2.4, [0, -.55, -.9], [240, 520, 300, 130], 1], [.12, 2.6, [0, .6, .9], [200, 430, 340, 120], .9], [.7, 2.4, [-.5, .5], [150, 330, 140], .8]]) { const v = s.gain(0), l = s.filter('lowpass', f[0], .6), c = new Float32Array(160); s.ride(l.frequency, h + k, d, f); for (let i = 0; i < 160; i++) { const y = i / 159; c[i] = Math.sin(Math.PI * y ** .5) ** 1.4 * (.76 + .24 * Math.sin(y * 17 + k * 9)); } v.gain.setValueCurveAtTime(c, h + k, d); s.chain(s.hiss(h + k, d, s.brown), s.filter('highpass', 70), l, v, s.heat(1.8), s.spot(h + k, d, { g, pan: p, room: .6 })); } },
    // Coals that crack, deep in the smoke.
    coals() { for (const [p, f] of [[-.5, 420], [.5, 560]]) { const l = []; for (let i = 0; i < 34; i++) l.push([.03 + Math.random() ** 1.5 * 2.1, R(.15, 1) ** 2, R(3, 9)]); s.play(h, snaps(l, 2.4, .55), { g: 2.4, pan: p, room: .7, through: [s.filter('bandpass', f, .8), s.filter('lowpass', 1300, .5)] }); } },
    // One dark, wide chord, that opens like a furnace door and closes again.
    furnace() { s.wall(h + .01, { f: 73.4, n: 16, a: .06, d: 2.6, g: .4, open: [300, 1300, 600, 180], drift: 5, warm: 2.2 }); s.wall(h + .05, { f: 110, n: 9, a: .16, d: 2.4, g: .2, open: [200, 640, 180], drift: 4 }); },
    deep() { s.sing(h + .03, { f: [73.4, 110, 146.8, 220, 293.7, 349.2, 440], a: .3, d: 3.8, g: .6, q: 110, tilt: .3 }); },
  }),
  prism: (s, h) => ({
    sub() { s.sub(h, { from: 112, to: 36.7, d: 2, g: .88, warm: 2.4 }); },
    blow() { s.blow(h, { g: .8, d: .8, f: [3600, 100] }); },
    // The blast: from high above hearing's middle down through the floor in a tenth of a second.
    blast() { for (const [p, z] of few ? [[0, 1]] : [[-.4, 1], [.4, 1.012]]) { const o = s.x.createOscillator(), m = s.x.createOscillator(), e = s.gain(0), v = s.gain(0); o.frequency.setValueAtTime(2600 * z, h); o.frequency.exponentialRampToValueAtTime(130 * z, h + .13); o.frequency.exponentialRampToValueAtTime(55, h + .6); m.frequency.setValueAtTime(610, h); m.frequency.exponentialRampToValueAtTime(37, h + .5); e.gain.setValueAtTime(1500, h); e.gain.exponentialRampToValueAtTime(18, h + .5); m.connect(e); e.connect(o.frequency); s.fall(v.gain, h, .003, .75, 1); s.chain(o, v, s.heat(2), s.filter('lowpass', 5200, .5), s.spot(h, 1, { g: .3, pan: p, room: .8 })); for (const w of [o, m]) { w.start(h); w.stop(h + 1.2); } } },
    power() { s.wall(h, { f: 73.4, n: 40, a: .018, d: 2.1, g: .42, open: [6400, 1100, 3400, 420], q: 1.6, drift: 6, warm: 2.6 }); s.wall(h + .02, { f: 110, n: 20, a: .05, d: 1.8, g: .2, open: [900, 2600, 300], drift: 8 }); },
    // Three rings of pressure go out after it.
    rings() { [[.2, .8], [.42, .55], [.68, .36]].forEach(([k, g], i) => { s.pass(h + k - .05, { d: .62, peak: .2, f: [1900 - i * 300, 420, 130], tube: [.0017, .0052, .012], g: .85 * g, pan: [0, i % 2 ? .8 : -.8], keep: .8 }); s.sub(h + k, { from: 84, to: 46, d: .36, g: .42 * g }); }); },
    // Light through glass: one note becomes five, from the left to the right.
    split() { [[1174.7, -.9], [1468.3, -.45], [1762, 0], [2202.6, .45], [2643, .9]].forEach(([f], i) => s.sing(h + .06 + i * .085, { f: [f, f * 1.5, f * 2.01], a: .012, d: 2.5, g: .3 - i * .02, q: 260, tilt: .8, wide: .95, room: 1.2 })); },
    glow() { s.sing(h + .04, { f: [73.4, 146.8, 220, 293.7, 440, 587.3, 740, 880, 1174.7, 1480], a: .18, d: 3.4, g: .55, q: 110, tilt: .05 }); },
  }),
  /* The four suits open in the middle, before one is chosen: something wakes up. */
  wheel: (s, h) => ({
    air() { s.pass(h - .08, { d: 1, peak: .34, f: [140, 760, 220], tube: [.011, .003, .009], g: .5, pan: [-.4, .4], keep: .75 }); },
    sub() { s.sub(h, { from: 58, to: 41, d: .8, g: .34, a: .05 }); },
    wake() { s.sing(h, { f: [146.8, 220, 329.6, 440, 659.3, 987.8, 1480], a: .2, d: 1.7, g: .36, q: 130, room: 1.2 }); },
  }),
};
function build(x, out, t, suit, only) {      // t: when the recording starts
  const s = desk(x, out), h = t + LEAD, l = POWER[suit](s, h);
  for (const [n, f] of Object.entries(l)) if (!only || only === n) { s.fader(FADER[suit][n]); f(); } return Object.keys(l);
}

/* The faders, in dB, set by measuring every layer on its own: the blow is felt, but the voice of the stone is what you hear. */
const FADER = {
  lightning: { sub: -11, blow: -4, vacuum: -1, hum: -7, arcs: 5, cold: 14, after: 16 },
  luck: { sub: -11, blow: -4, rewind: 7, wheels: 12, roots: 3, age: 11, after: 16 },
  smoke: { sub: -11, blow: -4, heart: -7, roll: -10, coals: 3, furnace: 2, deep: 13 },
  prism: { sub: -11, blow: -5, blast: -4, power: -2, rings: -6, split: 17, glow: 12 },
  wheel: { sub: -16, air: 0, wake: 12 },
};

/* ---------- the recordings ---------- */
const made = {};
/* All of them as loud as each other to the ear: by the loudest 0.4 seconds, without what only a subwoofer can play. */
const LOUD = { suit: .165, wheel: .05 };
function level(b, goal) {
  const L = b.getChannelData(0), Q = b.getChannelData(1), w = Math.floor(RATE * .4), step = w >> 2; let a = 0, c = 0, sum = [], z = 0, peak = 0;
  for (let i = 0; i < L.length; i++) { a += (L[i] - a) * .012; c += (Q[i] - c) * .012; z += (L[i] - a * .75) ** 2 + (Q[i] - c * .75) ** 2; peak = Math.max(peak, Math.abs(L[i]), Math.abs(Q[i])); if (i % step === step - 1) { sum.push(z); z = 0; } }
  let top = 0; for (let i = 3; i < sum.length; i++) top = Math.max(top, sum[i] + sum[i - 1] + sum[i - 2] + sum[i - 3]);
  const k = Math.min(goal / Math.sqrt(top / w / 2 + 1e-12), .97 / peak), end = L.length - RATE * .5; for (const d of [L, Q]) for (let i = 0; i < d.length; i++) d[i] *= i > end ? k * (d.length - i) / (RATE * .5) : k;
  return b;
}
async function make(suit, only) {
  const x = new OfflineAudioContext(2, Math.ceil(RATE * (suit === 'wheel' ? 3 : LONG)), RATE); build(x, x.destination, 0, suit, only);
  const b = await x.startRendering(); return only ? b : level(b, LOUD[suit === 'wheel' ? suit : 'suit']);
}
const get = suit => (made[suit] ||= { work: null, buffer: null });
function one(suit) { const m = get(suit); return m.work ||= make(suit).then(b => m.buffer = b, e => { console.warn('stones', suit, e); m.work = null; }); }
/* Make them all, one after another, whenever there is nothing else to do. */
let going = null;
const calm = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 60));
const ready = () => going ||= (async () => { for (const f of [hisses, () => walls(0), () => walls(1)]) { await calm(); f(); } for (const s of ['wheel', 'lightning', 'luck', 'smoke', 'prism']) { await calm(); await one(s); } })();
return { ready, get: suit => get(suit).buffer, one, make, LEAD, layers: suit => Object.keys(POWER[suit]({}, 0)) };
})();
