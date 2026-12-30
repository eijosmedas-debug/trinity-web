/* Dashboard, profile page and loading screen. ui.js calls TrinityHome.open(), .load(players),
   .note(event, data) during a game and .result(ranking) after it. Everything the player earns is
   kept in this browser (localStorage), so nothing here is shared between devices. */
{
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('trinity.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('trinity.' + k, JSON.stringify(v)); } catch { /* private window */ } },
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => Math.round(n).toLocaleString('en-US');

/* ---------- what can be earned ---------- */
/* The heroes: eight from the start, one of them in gold after 100 wins, and Efficiency after 500. Masterwork, the picture they all come from, is for whoever has every achievement. In ruby and sapphire they are in wares.js. */
const PHOTOS = { king: 'King', rogue: 'Rogue', inventor: 'Inventor', knight: 'Knight', archer: 'Archer', laureate: 'Laureate', sage: 'Sage', warrior: 'Warrior' };
const RANKS = [['iron', 'Wood'], ['bronze', 'Bronze'], ['silver', 'Silver'], ['gold', 'Gold'], ['emerald', 'Emerald'], ['diamond', 'Diamond'], ['master', 'Elite'], ['grandmaster', 'High Elite'], ['champion', 'Conqueror']];      // the ids are the old names: they are in what players have saved and in the names of the pictures
const STEP = 50, TIER = STEP * 4;                     // rank points per division and per rank
const BANNERS = { first: 'Black', masquerade: 'Masquerade', roller: 'High Roller', duelist: 'Duelist', unbroken: 'Phoenix', airborne: 'Airborne', zero: 'Zero', brilliant: 'Brilliant', crown: 'Crown', tournament: 'Tournament', luck: 'Luck', prism: 'Prism', smoke: 'Smoke', lightning: 'Lightning', trinity: 'Trinity' };
const CHOICE = ['luck', 'prism', 'smoke', 'lightning'];      // one of these at level 20, 40, 60 and 80. The others are earned: how, goal, how far
const FLAGS = {
  first: ['Your first win', 1, () => P.wins], masquerade: ['Play 50 games', 50, () => P.games], roller: ['Win 10 games with six players', 10, () => P.crowd], duelist: ['Win 25 duels', 25, () => P.duelWins], unbroken: ['Win 5 in a row', 5, () => P.longest],
  airborne: ['Win 10 Airstrike games', 10, () => P.airWins], zero: ['Eliminate someone with four 0s, 5 times', 5, () => P.zeros], brilliant: ['Reach Diamond', 1, () => +(tier(P.best) >= 5)], crown: ['Reach Conqueror', 1, () => +(tier(P.best) >= 8)],
  tournament: ['Win a tournament', 1, () => P.tournament], trinity: ['Reach level 100', 100, () => level().n],
};
// Where the hole is in each picture: centre x, centre y, width, picture width, picture height.
const RING = { iron: [104.8, 130, 142, 210, 244], bronze: [105.9, 134.5, 148, 212, 246], silver: [105.9, 133, 149, 212, 246], gold: [106.4, 134.5, 149, 214, 250], emerald: [105, 135.5, 144, 210, 248], diamond: [102.9, 136, 141, 206, 246], master: [107, 134, 146, 214, 246], grandmaster: [116.4, 139.8, 151, 235.6, 255.8], champion: [126.8, 145.5, 177, 256, 278] };
const HOLE = [185, 370, 238, 370, 1110];      // every banner is made on the same pattern
const BOT_LOOK = { easy: ['iron', null], medium: ['silver', 'prism'], smart: ['diamond', 'lightning'], aggressive: ['grandmaster', 'smoke'], defensive: ['emerald', 'luck'] };
const BOT_FLAGS = [[null], ['first'], ['first', 'masquerade', 'duelist'], ['prism', 'luck', 'roller'], ['smoke', 'lightning', 'airborne'], ['brilliant', 'unbroken', 'zero'], ['brilliant', 'duelist', 'unbroken'], ['zero', 'crown', 'tournament'], ['crown', 'trinity', 'tournament']];

/* ---------- the player ---------- */
const W = TrinityWares, M = TrinityMark;
const P = Object.assign({
  name: 'Player', tag: 1000 + Math.floor(Math.random() * 9000), joined: new Date().getFullYear(),
  xp: 0, coins: 0, vision: 0, points: 0, best: 0, games: 0, wins: 0, streak: 0, longest: 0, places: 0, cards: 0, duels: 0, zeros: 0, sixes: 0, crowd: 0,
  photo: 'king', border: 'iron', banner: null, gold: null, suits: [], crowned: false, history: [], quests: {}, notes: [], unread: 0,
  effects: [], fx: {},                                       // effects from the store: owned, and which one each moment wears
  augs: {}, portraits: [], titles: [], title: null, tokens: ['origin'], token: null, bg: 'prism', boards: [], board: 'obsidian',
  sets: 0, duelWins: 0, airWins: 0, week: {}, won: [],                                       // for the weekly quests and the challenges; won: the steps that are paid
  pass: { season: W.PASS.season, xp: 0, got: [], boost: 0 }, stock: {}, bgs: [],              // the battle pass, packs still to open, card backgrounds from it
  lucky: 0, phantom: 0, underdog: 0, raised: 0, redeemed: 0, mercy: 0, notFirst: 0, sweeps: 0, cupWins: 0, tournament: 0, cup: null, field: {}, played: 0, gifts: 1, dry: 0,
}, store.get('profile', {}));
/* Falling Bridge has left the store: whoever had it has the Red Carpet. */
if (P.effects.includes('bridge')) P.effects = [...new Set(P.effects.map(e => e === 'bridge' ? 'carpet' : e))];
for (const [id, paid] of [['gate', 15000], ['voidfire', 3000], ['glass', 7000], ['cage', 7000], ['redcard', 3000], ['meteor', 7000], ['anvil', 3000], ['cannon', 7000], ['bats', 3000], ['storm', 15000], ['sword', 15000], ['arrows', 7000], ['lanterns', 7000], ['shards', 7000], ['drapes', 3000], ['silk', 3000]]) if (P.effects.includes(id)) { P.effects = P.effects.filter(e => e !== id); P.coins += paid; }      // no longer sold: the credits come back
/* Golden Rain, Twin Bolts and Scorched Earth come with the game now, and what came with it is for sale in their place: whoever had bought one has the other. */
if (P.augs['red-10']) { P.vision += W.VISION.craft.red + (P.augs['red-10'] - 1) * W.VISION.gives.red; delete P.augs['red-10']; }      // Gold Digger is a modifier now: what it costs to craft comes back, and the usual for spare ones
for (const [was, now, slot] of [['coins', 'bolts', 'win'], ['twin', 'wake', 'one'], ['scorch', 'whirl', 'next']]) { if (P.fx?.[slot] === was) P.fx = { ...P.fx, [slot]: null }; if (P.effects.includes(was)) P.effects = [...new Set(P.effects.map(e => e === was ? now : e))]; }
if (P.fx?.duel === 'bridge') P.fx = { ...P.fx, duel: 'carpet' };
/* The masked cast came and went. Whoever wore one of them gets the hero that stood there before. */
{ const back = { host: 'king', contessa: 'laureate', dealer: 'inventor', collector: 'sage', courier: 'rogue', initiate: 'sage', rabbit: 'archer', fox: 'archer', doctor: 'inventor', harlequin: 'rogue', swan: 'laureate', lion: 'warrior', stag: 'knight', reaper: 'knight', sovereign: 'king' }, was = back[String(P.photo).replace(/-color$/, '')]; if (was) P.photo = was;
  if (P.suit) P.suits = [...new Set([...P.suits, P.suit])]; delete P.suit; }
const save = () => { if (TrinityAccount.frozen) return; store.set('profile', P); TrinityAccount.changed(); };
save();
const needs = level => Math.round((1000 + (level - 1) * 391.3) / 100) * 100;     // XP from this level to the next: 1,000 at level 1, 10,000 at level 24
function level(xp = P.xp) { let n = 1; while (xp >= needs(n)) xp -= needs(n++); return { n, xp, of: needs(n) }; }
/* Ten green augments are free: two at each of the levels 2 to 6. A bonus for new players sees to it that
   those levels come within the first half hour at the table, whoever wins: after FAST minutes of play the
   XP is at least what level 6 takes, and on the way there in proportion. */
const GIFTS = [['Black Knight', 'Minimal Hand'], ['Immovable Object', 'First Strike'], ['Shell Game', 'Chain Reaction'], ['Snake Oil Salesman', 'Revenge'], ['Escape Artist', 'Moral Dilemma']].map(l => l.map(n => TrinityMayhem.AUGS.find(a => a.name === n).id));
const FAST = 22, LAST = GIFTS.length + 1, giftLevel = id => GIFTS.findIndex(l => l.includes(id)) + 2;
const goal = Array.from({ length: LAST - 1 }, (_, i) => needs(i + 1)).reduce((a, b) => a + b, 0);
const headStart = () => P.xp >= goal ? 0 : Math.round(goal * Math.min(1, P.played / 60000 / FAST));
/* Hands out what the levels so far have earned, and tells which. */
function gifts() {
  const got = [];
  while (P.gifts < Math.min(LAST, level().n)) for (const id of GIFTS[P.gifts++ - 1]) { P.augs[id] = (P.augs[id] || 0) + 1; got.push(id); }
  return got;
}
const tier = (points = P.points) => Math.min(RANKS.length - 1, Math.floor(points / TIER));
const division = (points = P.points) => tier(points) === RANKS.length - 1 ? '' : ['IV', 'III', 'II', 'I'][Math.floor(points % TIER / STEP)];
const rate = () => P.games ? (P.wins / P.games * 100).toFixed(1) + '%' : '–';

const plain = id => id.replace(/-(gold|ruby|sapphire)$/, ''), photoName = id => id === 'efficiency' ? 'Efficiency' : id === 'masterwork' ? 'Masterwork' : `${PHOTOS[plain(id)]}${id === plain(id) ? '' : `, ${W.EDITIONS[id.split('-')[1]] || 'Gold'}`}`;
const photoOpen = id => !!P.heroes || (/-(ruby|sapphire)$/.test(id) ? P.portraits.includes(id) : id === 'efficiency' ? P.wins >= 500 : id === 'masterwork' ? !!P.whole : id.endsWith('-gold') ? P.gold === id : true);
const borderOpen = id => !!P.borders || RANKS.findIndex(r => r[0] === id) <= tier(P.best);
const bannerOpen = id => P.suits.includes(id) || !!FLAGS[id] && FLAGS[id][2]() >= FLAGS[id][1];
const picks = () => Math.min(CHOICE.length, Math.floor(level().n / 20)) - P.suits.filter(id => CHOICE.includes(id)).length;      // how many banners are still to be chosen
const canPick = id => id.endsWith('-gold') ? !P.heroes && !P.gold && P.wins >= 100 : CHOICE.includes(id) && !P.suits.includes(id) && picks() > 0;

/* Achievements: what it says, picture, goal, how far, and how to get it if the name does not tell. */
const DEEDS = [
  ['First win', 'crown', 1, () => P.wins], ['Win 10 games', 'swords', 10, () => P.wins], ['Win 50 games', 'trophy', 50, () => P.wins], ['Win 100 games', 'laurel', 100, () => P.wins],
  ['Play 10 games', 'cards', 10, () => P.games], ['Play 100 games', 'cards', 100, () => P.games], ['Play 1,000 cards', 'cards', 1000, () => P.cards], ['Win 3 in a row', 'bars', 3, () => P.longest],
  ['Start a duel', 'swords', 1, () => P.duels], ['Eliminate someone with four 0s', 'swords', 1, () => P.zeros], ['No Mercy', 'swords', 1, () => P.mercy, 'In a duel, eliminate a player outside it with four 0s, and then win that duel'], ['Win with four 6s', 'crown', 1, () => P.sixes], ['Win against 5 opponents', 'people', 1, () => P.crowd],
  ['Bad Manners', 'halo', 1, () => P.redeemed, 'Eliminate a player, then bring them back with Death Grip'],
  ['Reach level 10', 'person', 10, () => level().n], ['Reach level 20', 'person', 20, () => level().n], ['Reach Gold', 'diamond', 3, () => tier(P.best)], ['Reach Diamond', 'diamond', 5, () => tier(P.best)],
];
const done = d => d[3]() >= d[2];
/* All of them: the Masterwork portrait. P.whole is 'new' until it has been shown, and it is kept if achievements are added later. */
const whole = () => { if (P.whole || !DEEDS.every(done)) return false; P.whole = 'new'; save(); return true; };
whole();

/* Titles you play for: name, how, goal, how far. The others come from the shop. */
const TITLES = [
  ['The Initiate', 'Complete your first 5 matches', 5, () => P.games], ["Fortune's Favourite", 'Win 10 matches with a 6 in your last turn', 10, () => P.lucky],
  ['The Phantom', 'Win 10 matches without having the fewest cards before your last turn', 10, () => P.phantom], ['Tactician', 'Win 25 matches', 25, () => P.wins],
  ['The Architect', 'Complete 50 matches', 50, () => P.games], ['Unbreakable', 'Win 10 matches in a row', 10, () => P.longest],
  ['The Conqueror', 'Reach 100 total victories', 100, () => P.wins], ['Mastermind', 'Win 25 tournament matches', 25, () => P.cupWins],
  ['The Gambler', 'Win 10 matches as the underdog: 6 or more cards behind the leader', 10, () => P.underdog], ['Ascendant', 'Reach the highest competitive rank', 1, () => +(tier(P.best) === RANKS.length - 1)],
  ['The Eternal', 'Play 500 matches', 500, () => P.games], ['Trinity Legend', 'Win a championship tournament', 1, () => P.tournament],
  ['Dominius', 'Eliminate all the other players yourself in one match, with three or more at the table', 1, () => P.sweeps],
  ['Not My First Time', 'In a match of four: duel an opponent, eliminate a player outside the duel with four 0s, and win with four 6s before the duel is over', 1, () => P.notFirst],
];
const titleOpen = t => P.titles.includes(t) || TITLES.some(d => d[0] === t && done(d));
const boardOpen = id => { const b = W.BOARDS[id]; return !b ? false : b.price ? P.boards.includes(id) : !b.open || b.open(P); };
const BGS = { prism: 'Prism', lightning: 'Lightning', smoke: 'Smoke', ember: 'Ember', luck: 'Luck', gilded: 'Gilded' }, bgOpen = id => id !== 'gilded' || P.bgs.includes(id);

const QUESTS = [['win', 'Win 3 matches', 3, 150], ['cards', 'Play 5 cards', 5, 50], ['match', 'Finish a match', 1, 50]];
function quests() {
  const d = new Date(), day = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  if (P.quests.day !== day) { P.quests = { day, win: 0, cards: 0, match: 0, paid: [] }; save(); }
  return QUESTS.map(([id, text, of, coins]) => ({ id, text, of, coins, at: Math.min(of, P.quests[id]), done: P.quests[id] >= of, paid: P.quests.paid.includes(id) }));
}
function weekly() {
  const week = W.weekOf();
  if (P.week.id !== week) { P.week = { id: week, paid: [] }; save(); }
  return W.weeklyFor(week).map(q => ({ ...q, ...(q.id === 'crowd' && tier() < 2 ? { text: 'Win against 2 opponents' } : {}), at: Math.min(q.of, Math.floor(P.week[q.id] || 0)), done: (P.week[q.id] || 0) >= q.of, paid: P.week.paid.includes(q.id) }));
}
/* Every challenge at the first step that is not paid yet, or at its last. */
const challenges = () => W.CHALLENGES.map(c => { const paid = c.goals.filter((_, i) => P.won.includes(c.id + i)).length, step = Math.min(2, paid), of = c.goals[step], at = c.at(P); return { ...c, step, all: paid === 3, of, now: Math.min(of, at), done: paid < 3 && at >= of, ...W.STEPS[step] }; });
/* All that waits to be claimed. */
const unpaid = () => [...quests().filter(q => q.done && !q.paid).map(q => ({ ...q, kind: 'day' })), ...weekly().filter(q => q.done && !q.paid).map(q => ({ ...q, kind: 'week' })), ...challenges().filter(c => c.done).map(c => ({ ...c, kind: 'won' }))];

/* ---------- pictures ---------- */
const SWORD = '<path d="m3 2 4 .8L17.300 13l1.400-1.400 1.500 1.500-2.200 2.200 3.500 3.500-1.700 1.700-3.500-3.500-2.200 2.200-1.500-1.500L14 16.300 3.800 6z"/>';
const LEAVES = [0, 1, 2, 3, 4, 5, 6].map(i => { const a = 118 + i * 21, r = a * Math.PI / 180, x = 12 + 8.600 * Math.cos(r), y = 12 + 8.600 * Math.sin(r); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="2.700" ry="1.200" transform="rotate(${a + 62} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('');
const ICON = {
  podium: '<path d="M9 8h6v13H9zM2 12h6v9H2zm14 2h6v7h-6zM12 1l1.300 2.200 2.500.500-1.700 1.900.3 2.400L12 7 9.600 8l.3-2.400-1.700-1.900 2.500-.5z"/>',
  home: '<path d="M12 3 2 12h3v9h5v-6h4v6h5v-9h3z"/>', cards: '<path d="m2 7 5-2-1 14-1.500.4zm20 0-5-2 1 14 1.500.4zM8 3h8v18H8zm4 4-2.500 5 2.500 5 2.500-5z" fill-rule="evenodd"/>',
  trophy: '<path d="M7 3h10v2h4v2c0 3-2 5-4.500 5.400A5 5 0 0 1 13.300 15v3H16v3H8v-3h2.700v-3a5 5 0 0 1-3.200-2.600C5 12 3 10 3 7V5h4zM5 7c0 1.600.8 2.800 2 3.200V7zm14 0h-2v3.200c1.200-.4 2-1.600 2-3.200z" fill-rule="evenodd"/>',
  arena: '<path d="M2 21V11C2 6 5 3 10 2V7H20L22 13V21H19V17.500A1.500 1.500 0 0 0 16 17.500V21H13.500V17.500A1.500 1.500 0 0 0 10.500 17.500V21H8V17.500A1.500 1.500 0 0 0 5 17.500V21ZM5 9V13H7V9A1 1 0 0 0 5 9ZM11 10V13H13V10ZM16 10V13H18V10Z" fill-rule="evenodd"/>',
  swords: '<path d="M2 2H6L13 9.500 10.500 12 2.500 5ZM22 2H18L4.500 16 3 14.500 1.500 16 4.500 19 2 21.500 3.500 23 6 20.500 9 23.500 10.500 22 9 20.500 21.500 6ZM15 13 13 15 18 20 16.500 21.500 18 23 20.500 20.500 22 23 23.500 21.500 21 19 23.500 16.500 22 15 20 17Z"/>',
  dagger: '<path d="M10.500 1H13.500V6H18V8.500H14.500V17L12 23 9.500 17V8.500H6V6H10.500Z"/>',
  again2: '<path d="M12 3A9 9 0 0 1 19 6.500L21.500 4V11H14.500L17 8.500A6 6 0 0 0 6.200 10.500H3.100A9 9 0 0 1 12 3ZM2.500 13H9.500L7 15.500A6 6 0 0 0 17.800 13.500H20.900A9 9 0 0 1 5 17.500L2.500 20Z"/>',
  halved: '<path d="M3 2H10V13H3ZM14 2H21V13H14ZM5.200 15H7.800V18H10L6.500 22.500 3 18H5.200ZM16.200 15H18.800V18H21L17.500 22.500 14 18H16.200Z"/>',
  flag: '<path d="M4 2h16v2h-1.500v18L12 18l-6.500 4V4H4zm8 4.500L9.500 11l2.500 4.500 2.500-4.500z" fill-rule="evenodd"/>',
  people: '<path d="M12 4a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7zM5.800 20c0-4 2.200-7.500 6.200-7.500s6.200 3.500 6.200 7.500zM5 6.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zm14 0a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM.8 18.500c0-3.500 1.700-5.500 4.200-5.500.8 0 1.500.2 2 .5-1.500 1.300-2.500 3-2.700 5zm22.400 0c0-3.500-1.700-5.500-4.200-5.500-.8 0-1.500.2-2 .5 1.500 1.300 2.500 3 2.700 5z"/>',
  cart: '<path d="M1 3h4l1 3h16l-3 9H8L4 5H1zm8 14a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm8 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
  person: '<path d="M12 3a4.500 4.500 0 1 1 0 9 4.500 4.500 0 0 1 0-9zM3 21c0-5 4-7.500 9-7.500s9 2.500 9 7.500z"/>',
  swords: SWORD + `<g transform="translate(24) scale(-1 1)">${SWORD}</g>`, mail: '<path d="M2 5h20v14H2zm2.500 2L12 13l7.500-6z" fill-rule="evenodd"/>',
  bell: '<path d="M12 2a1.500 1.500 0 0 1 1.500 1.700C16.500 4.500 18 7 18 10v5l2 3H4l2-3v-5c0-3 1.500-5.500 4.500-6.300A1.500 1.500 0 0 1 12 2zM9.800 19.500h4.400a2.200 2.200 0 0 1-4.400 0z"/>',
  gear: '<g fill="none" class="line"><circle cx="12" cy="12" r="6" stroke-width="3.500"/><circle cx="12" cy="12" r="9.200" stroke-width="3.400" stroke-dasharray="3.600 3.625"/></g>',
  clip: '<path d="M8 2h8v3h4v17H4V5h4zM6 7v13h12V7zm3.200 5.300 1.800 1.900 4-4 1.300 1.300-5.300 5.300-3.100-3.200z" fill-rule="evenodd"/>', crown: '<path d="M3 21h18v-2.500H3zm0-4.500L1.500 6.500l5.500 4L12 3l5 7.500 5.500-4L21 16.500z"/>',
  bars: '<path d="M3 13h4.500v8H3zm6.700-5h4.600v13H9.700zm6.800-5H21v18h-4.500z"/>', clock: '<g fill="none" class="line" stroke-width="2.200"><circle cx="12" cy="12" r="9"/><path d="M12 6.500V12l4 2.500"/></g>',
  frame: '<path d="M3 3h5l1-1h6l1 1h5v5l1 1v6l-1 1v5h-5l-1 1H9l-1-1H3v-5l-1-1V9l1-1zm3 3v12h12V6z" fill-rule="evenodd"/>', pencil: '<path d="M4 16 14.500 5.500l4 4L8 20H4zM16 4l2-2 4 4-2 2z"/>',
  diamond: '<path d="M12 1 19 12 12 23 5 12z" opacity=".55"/><path d="M12 1v22L8.500 12z"/><path d="M12 1l7 11-3.500 0z" opacity=".7"/>', lock: '<path d="M6 10V8a6 6 0 0 1 12 0v2h1.500v11h-15V10zm2.800 0h6.400V8a3.200 3.200 0 0 0-6.400 0z" fill-rule="evenodd"/>',
  laurel: `<g>${LEAVES}<g transform="translate(24) scale(-1 1)">${LEAVES}</g></g>`, play: '<path d="M7 4v16l13-8z"/>', check: '<path d="m4 12 5 6L20 5" fill="none" class="line" stroke-width="3.500"/>', back: '<path d="m15 4-8 8 8 8" fill="none" class="line" stroke-width="2.600"/>', next: '<path d="m9 4 8 8-8 8" fill="none" class="line" stroke-width="2.600"/>', plus: '<path d="M12 4v16M4 12h16" fill="none" class="line" stroke-width="3"/>',
  halo: '<path d="M12 1.500c4 0 7 1.100 7 2.700s-3 2.700-7 2.700-7-1.100-7-2.700 3-2.700 7-2.700zm0 1.700c-2.700 0-4.800.5-4.800 1s2.100 1 4.800 1 4.800-.5 4.800-1-2.100-1-4.800-1z" fill-rule="evenodd"/><path d="M12 8a2.900 2.900 0 1 1 0 5.800A2.900 2.900 0 0 1 12 8zM7.800 22c0-4 1.600-7 4.200-7s4.200 3 4.200 7zM6.300 20.500C3 19.500 1 16.500 1 11.500c3 .5 5.600 2.300 6.700 4.300-.8 1.300-1.200 2.900-1.400 4.700zm11.400 0c3.300-1 5.300-4 5.300-9-3 .5-5.600 2.300-6.700 4.300.8 1.300 1.200 2.900 1.400 4.700z"/>',
  pass: '<path d="m12 2 9 8v5l-9-8-9 8v-5zm0 7.500 9 8v5l-9-8-9 8v-5z"/>', eye: M.EYE, hidden: M.HIDDEN,
  bracket: '<path d="M2 4h7v6h5v7h8M2 20h7v-6" fill="none" class="line" stroke-width="2.400"/>',
  pack: '<path d="M5 2h14l-1 2.500 1 1V21l-1 1H6l-1-1V5.500l1-1zm2 5.500V20h10V7.500zM12 9l3.600 7.500H8.400zm0 3.200-1.400 2.900h2.800z" fill-rule="evenodd"/>',
  spark: '<path d="M10 3c.9 5.200 2.800 7.100 8 8-5.200.9-7.100 2.800-8 8-.9-5.200-2.800-7.100-8-8 5.200-.9 7.100-2.800 8-8zm8.500 12c.4 2.400 1.100 3.100 3.500 3.500-2.400.4-3.100 1.100-3.500 3.500-.4-2.400-1.100-3.100-3.500-3.500 2.400-.4 3.100-1.100 3.500-3.500zM19 2c.3 1.900.9 2.600 2.800 2.900-1.900.3-2.500.9-2.800 2.800-.3-1.900-.9-2.500-2.800-2.800C18.100 4.600 18.700 3.900 19 2z"/>',
  strike: '<path d="M4.500 1.500h2v3L8 6v7l-2.500 4L3 13V6l1.500-1.500zM11 6.500h2v3l1.500 1.500v7L12 22l-2.500-4v-7L11 9.500zM17.500 1.500h2v3L21 6v7l-2.500 4L16 13V6l1.500-1.500z"/>',
  star: '<path d="m12 5 2 4.700 5 .4-3.800 3.300 1.200 5L12 15.700l-4.400 2.700 1.200-5L5 10.100l5-.4z"/>',
};
const ico = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const pct = v => (v * 100).toFixed(2) + '%';
// A photo in its ranked border; the box is as big as the photo, the border reaches outside it.
function face(photo, border, size = '') {
  const [x, y, d, w, h] = RING[border] || RING.iron;
  return `<span class="face" style="${size}"><img class="ph" src="art/avatar-${photo}.webp" alt="">${border ? `<img class="bd" src="art/border-${border}.webp" alt="" style="width:${pct(w / d)};height:${pct(h / d)};left:${pct(.5 - x / d)};top:${pct(.5 - y / d)}">` : ''}</span>`;
}
function banner(id, photo, border) {
  const k = BANNERS[id] ? id : 'none', [x, y, d, w, h] = HOLE;
  return `<span class="bn ${k}" style="aspect-ratio:${w}/${h}">${k === 'none' ? '' : `<img class="cloth" src="art/banner-${k}.webp" alt="">`}${photo ? face(photo, border, `position:absolute;width:${pct(d / w * 1.02)};left:${pct((x - d * .51) / w)};top:${pct((y - d * .51) / h)}`) : ''}</span>`;
}
const gem = (points, cls = '') => `<span class="gem ${cls}"><img src="art/rank-${RANKS[tier(points)][0]}.webp" alt=""><b>${division(points)}</b></span>`;
const meter = (a, b) => `<i class="meter"><i style="width:${pct(Math.min(1, a / b))}"></i></i>`;

/* ---------- the pages ---------- */
let mode = store.get('mode', 'classic'), mayhem = store.get('mayhem', mode === 'mayhem');      // the game that Play starts, and whether it is played with augments
/* New players meet it step by step: the level that opens each mode, ARAM and the modifiers. In a party the leader's levels count, and a
   test game has everything. A choice that is still shut stays saved, but the base game is played instead. */
const OPENS = { airstrike: 2, royale: 5, domination: 10, arena: 21, colosseum: 22, betrayer: 23, reload: 24, armsrace: 25, doubledown: 26 }, ARAM_AT = 20, MODS_AT = 30;
const reached = n => level().n >= n, modeOpen = id => reached(OPENS[id] || 1);
/* What the levels after `was`, up to `now`, have opened. */
const opened = (was, now) => { const at = n => n > was && n <= now; return [...Object.keys(OPENS).filter(id => at(OPENS[id])).map(id => `Game mode unlocked: ${Trinity.MODES[id].name}`), ...(at(ARAM_AT) ? ['ARAM unlocked: everything random'] : []), ...(at(MODS_AT) ? ['Modifiers unlocked'] : [])]; };
if (!Trinity.MODES[mode] || !modeOpen(mode)) mode = 'classic';
/* Modifiers, on or off: a wheel at the start of each game decides how many there are (engine.js). In a party the leader's choice counts. */
let modsOn = store.get('modsOn', false) === true;
const modsActive = () => (Net.party && !Net.lead ? !!Net.party.mods : modsOn && reached(MODS_AT));
const setModsOn = on => { if (!reached(MODS_AT)) return; modsOn = on; store.set('modsOn', on); share(); draw(); };
/* ARAM draws a game mode for every game, never the base game, and not the same one twice in a row. rolled: the one of the game that is being played. */
let rolled = null;
const rollMode = n => { const all = Object.keys(Trinity.MODES).filter(id => id !== 'classic' && id !== rolled && (id !== 'arena' || n > 2)); return rolled = all[Math.floor(Math.random() * all.length)]; };
const modRows = (on, act) => `<div class="modrows">${Object.entries(Trinity.MODIFIERS).map(([id, m]) => `<button type="button" class="mode modi ${on.includes(id) ? 'on' : ''}" ${act}="${id}" aria-pressed="${on.includes(id)}"><img src="art/mod-${id}.webp" alt=""><span><b>${m.name}</b><small>${m.text}</small></span>${on.includes(id) ? ico('check') : ''}</button>`).join('')}</div>`;
function setMode(id) { if (!modeOpen(id)) return; mode = id; store.set('mode', id); share(); draw(); }
const share = () => { if (Net.party && Net.lead) Net.set({ mode, mayhem, aram, mods: modsActive() }); };      // the leader's choice counts for the party
/* A test from the main menu, for as long as the game is being made: up to three augments of your choice are active from the start.
   Nothing that happens in it is saved. trial: the one that is being played. trying: what is chosen in the window. */
let trial = null; const trying = { ids: [], n: 3, foes: false, mode: 'classic', mods: [], ...store.get('trying', {}) }; trying.ids = trying.ids.filter(id => TrinityMayhem.BY[id]); trying.mods = trying.mods.filter(id => Trinity.MODIFIERS[id]); if (!Trinity.MODES[trying.mode]) trying.mode = 'classic';
const TRY = 3, SEATS = ['Nova', 'Vega', 'Orion', 'Lyra', 'Atlas'];
function trialSheet() {
  const seg = (k, list) => `<div class="two try-row" role="group">${list.map(([v, t]) => `<button type="button" data-do="tryset:${k}=${v}" aria-pressed="${String(trying[k]) === String(v)}">${t}</button>`).join('')}</div>`, by = id => W.ALL.find(a => a.id === id), at = $('sheet').open ? $('sheet').scrollTop : 0;
  sheet('Test game', `<p class="two-text">Pick up to ${TRY} augments. You have them from the first turn, whether you own them or not. Nothing in a test is saved.</p>
  <div class="try-bar"><div class="try-mine">${Array.from({ length: TRY }, (_, i) => { const id = trying.ids[i]; return id ? `<button type="button" data-do="try:${id}" aria-label="Remove ${by(id).name}"><img src="art/aug-${id}.webp" alt=""></button>` : '<i></i>'; }).join('')}</div><button type="button" class="gold" data-go="trystart">Start the test</button></div>
  <h3 class="mods">Opponents</h3>${seg('n', [1, 2, 3, 4, 5].map(n => [n, n]))}<h3 class="mods">Their augments</h3>${seg('foes', [[false, 'None'], [true, 'Random']])}<h3 class="mods">Mode</h3><div class="try-modes">${seg('mode', Object.entries(Trinity.MODES).map(([id, m]) => [id, m.name]))}</div><h3 class="mods">Modifiers</h3>${modRows(trying.mods, 'data-trymod')}
  <h3 class="mods">Party, only to look at</h3><div class="two try-row" role="group">${[['0', 'Off'], ['1', '1 friend'], ['3', '3 friends'], ['5', 'Full'], ['2m', 'Not leader']].map(([v, t]) => `<button type="button" data-do="partyshow:${v}">${t}</button>`).join('')}</div>
  ${W.RARITY.map(r => `<h3 class="mods ${r}">${r[0].toUpperCase() + r.slice(1)}</h3><div class="try-all">${W.ALL.filter(a => a.rarity === r).map(a => `<button type="button" data-do="try:${a.id}" aria-pressed="${trying.ids.includes(a.id)}" title="${esc(TrinityMayhem.BY[a.id].text)}"><img src="art/aug-${a.id}.webp" alt="" loading="lazy"><span>${a.name}</span></button>`).join('')}</div>`).join('')}`);
  $('sheet').scrollTop = at;
}
let aram = store.get('aram', false) && reached(ARAM_AT);      // with augments, but three at random instead of one you choose
function setMayhem(on, all = false) { mayhem = on; aram = on && all && reached(ARAM_AT); store.set('mayhem', on); store.set('aram', aram); share(); draw(); }
const modifier = () => (!mayhem ? 'classic' : aram ? 'aram' : 'mayhem');
const PLAY = { classic: ['Classic', 'Trinity without augments.'], mayhem: ['Mayhem', TrinityMayhem.TEXT], aram: ['ARAM', TrinityMayhem.ARAM] };
/* "Mayhem, Airstrike", or nothing for the base game. (Older results say 'mayhem' as the mode.) */
/* The plate under Play: which mode, and whether augments are in it. The choice itself is made under Gamemodes. */
const SIGN = { classic: 'cards', airstrike: 'strike', royale: 'crown', domination: 'flag', arena: 'arena', colosseum: 'swords', betrayer: 'dagger', reload: 'again2', armsrace: 'strike', doubledown: 'halved' };
const nowPlaying = () => `<button class="nowon ${mayhem ? 'withaugs' : ''} ${aram ? 'all3' : ''}" data-go="modes" aria-label="You are playing ${aram ? 'a random game mode' : Trinity.MODES[mode].name}${modsActive() ? ', with modifiers' : ''}, ${aram ? 'with three random' : mayhem ? 'with' : 'without'} augments. Change"><span class="no-m">${ico(aram ? 'cards' : SIGN[mode] || 'cards')}<b>${aram ? 'Random mode' : Trinity.MODES[mode].name}</b></span><i class="no-d"></i><span class="no-a"><i class="gems"><u></u><u></u><u></u></i>${aram ? 'ARAM' : `${mayhem ? 'With' : 'Without'} augments`}${modsActive() ? ' + modifiers' : ''}</span></button>`;
const modeTitle = (id, aug) => [aug === 'aram' ? 'ARAM' : (aug || id === 'mayhem') && 'Mayhem', id !== 'classic' && Trinity.MODES[id]?.name].filter(Boolean).join(', ');
const twoWay = () => `<div class="two" role="group" aria-label="Augments">${Object.entries(PLAY).map(([id, [t]]) => `<button type="button" data-aug="${id}" aria-pressed="${id === modifier()}" ${id === 'aram' && !reached(ARAM_AT) && !aram ? `disabled aria-label="ARAM, unlocks at level ${ARAM_AT}"` : ''}>${t}${id === 'aram' && !reached(ARAM_AT) && !aram ? `<small>${ico('lock')}Level ${ARAM_AT}</small>` : ''}</button>`).join('')}</div>`;
let span = 'day';      // the quests on the dashboard: of the day or of the week
let page = 'home', tab = 'overview', slide = 0;
const NEWS = [
  { title: `Battle pass: ${W.PASS.name}`, art: '<img class="note" src="art/bill.webp" alt="">', act: 'pass' },
  { title: 'Tournaments are open', art: '<img class="tall" src="art/banner-tournament.webp" alt="">', act: 'tournament' },
  { title: 'Augment packs', art: '<img class="tall" src="art/shop-pack.webp" alt="">', act: 'shop' },
  { title: 'ARAM: everything random', art: '<img src="art/mode-random.webp" alt="">', act: 'modes' },
  { title: 'New mode: Airstrike', art: '<img src="art/books.webp" alt="">', act: 'modes' },
  { title: 'Ranked borders', art: '<img class="tall" src="art/border-champion.webp" alt="">', act: 'ranked' },
  { title: 'Earn your banner', art: '<img class="tall" src="art/banner-trinity.webp" alt="">', act: 'looks' },
];
const VC = `<i class="vc"><svg viewBox="0 0 24 24" aria-hidden="true">${M.EYE}</svg></i>`, CASH = '<i class="cash"></i>';
const cost = n => `<span class="cost">${VC}${num(n)}</span>`;      // a price in Vision coins
const top = () => `<div class="top"><button class="logo" data-go="home" aria-label="Trinity, home">${M.symbol('', 1.7)}${M.word()}</button><span class="rule"></span>
  <span class="money">${CASH}<b title="Credits">${num(P.coins)}</b><button data-go="shop" aria-label="Get credits">${ico('plus')}</button></span>
  <span class="money vision">${VC}<b title="Vision coins">${num(P.vision)}</b><button data-go="vision" aria-label="Get Vision coins">${ico('plus')}</button></span>
  ${TrinityAccount.on ? `<button class="mini acct-b ${TrinityAccount.signedIn ? 'in' : ''}" data-acct="home" aria-label="${TrinityAccount.signedIn ? 'Your account' : 'Sign in or create an account'}">${ico('person')}${TrinityAccount.signedIn ? '' : '<span>Sign in</span>'}</button>` : ''}<button class="mini" data-go="mail" aria-label="Mail">${ico('mail')}</button><button class="mini" data-go="notes" aria-label="Notifications">${ico('bell')}${P.unread ? `<em>${Math.min(P.unread, P.notes.length)}</em>` : ''}</button><button class="mini" data-go="setup" aria-label="Game settings">${ico('gear')}</button></div>`;
/* Short, for whoever sees it for the first time: the collection and the rank are in the profile, the leaderboard is with the tournament. */
const NAV = [['home', 'Home', 'home'], ['pass', 'Battle pass', 'pass'], ['friends', 'Friends', 'people'], ['packs', 'Packs', 'pack'], ['shop', 'Shop', 'cart']];
/* The tournament has a menu of its own, with Home still on top. */
const CUPNAV = [['home', 'Home', 'home'], ['tournament', 'Tournament', 'trophy'], ['bracket', 'Bracket', 'bracket'], ['cupgames', 'Your matches', 'swords'], ['leaders', 'Leaderboard', 'podium'], ['prizes', 'Prizes', 'crown'], ['cuprules', 'Rules', 'clip']];
const TABS = [['overview', 'Overview', 'person'], ['collection', 'Collection', 'cards'], ['stats', 'Rank & Stats', 'bars'], ['history', 'Match History', 'clock'], ['deeds', 'Achievements', 'trophy'], ['looks', 'Avatars & Frames', 'frame']];

const menu = on => (on !== 'home' && CUPNAV.some(x => x[0] === on) ? CUPNAV : NAV).map(([go, t, i]) => `<button class="tag n-${go} ${go === on ? 'on' : ''}" ${go === on ? 'aria-current="page"' : ''} data-go="${go}">${ico(i)}<span>${t}</span>${go === 'pass' && ready().length ? `<em aria-label="${ready().length} to claim">${ready().length}</em>` : go === 'packs' && waiting() ? `<em aria-label="${waiting()} to open">${waiting()}</em>` : ''}</button>`).join('') + (on !== 'home' && CUPNAV.some(x => x[0] === on) ? '' : `<button class="tag n-redeem" data-go="redeem">${ico('spark')}<span>Redeem code</span></button>`);      // on a phone it stands on the main menu instead

/* ---------- the party ----------
   Whoever you play with takes the place of the news, the quests and the rewards on the right. The leader picks the mode and starts.
   Open: free seats are filled when the leader presses Play. Locked: only the party plays. mates: everybody but you,
   {id, name, photo, border, rank, online, busy, sample}. lead: who leads, 0 for you. Friends come in through a server (online.js);
   where the page has none, Net.on is false and nobody can join. */
const Net = window.TrinityOnline;
const SEATED = 6;
const party = { on: false, open: true, ...store.get('party', {}), ...(Net.on && { on: false }), mates: [], lead: 0 };
const keepParty = () => store.set('party', { on: party.on, open: party.open });
const leads = () => !party.on || party.lead === 0, leader = () => (party.lead ? party.mates[party.lead - 1].name : P.name);
/* Shown from the Test window only, to see what a party looks like. They are nobody, and can not play. */
const sampleMates = n => SEATS.slice(0, n).map((name, i) => ({ name, photo: Object.keys(PHOTOS).filter(x => x !== plain(P.photo))[(i * 3) % 7], border: RANKS[(i * 2 + 1) % 9][0], rank: RANKS[(i * 2 + 1) % 9][1], sample: true }));
function drawParty() {
  if (Net.state === 'joining') return `<section class="party cut" aria-label="Your party"><h2>${ico('people')}<span>Party</span></h2><p class="p-say">Connecting to the party…</p><div class="p-foot"><button class="pill" data-do="partyleave:1">Cancel</button></div></section>`;
  const net = Net.party, away = net && Net.state === 'lost';
  const all = [{ name: net?.seats.find(s => s.id === net.me)?.name || P.name, photo: P.photo, border: P.border, rank: RANKS[tier()][1], me: true }, ...party.mates], boss = leads(), free = SEATED - all.length;
  const seat = (m, i) => `<div class="p-seat ${i === party.lead ? 'lead' : ''} ${m.online === false ? 'off' : ''}">${face(m.photo, m.border)}<b>${esc(m.name)}</b><small>${i === party.lead ? `${ico('crown')}Leader` : m.online === false ? 'Lost connection' : m.busy ? 'Playing' : m.rank}</small>${boss && !m.me ? `<button class="p-out" data-do="partyout:${i - 1}" aria-label="Remove ${esc(m.name)} from the party">✕</button>` : ''}</div>`;
  const none = `<button class="p-seat free" data-go="invite" aria-label="Invite a friend"><i>${ico(party.open ? 'plus' : 'lock')}</i><b>Invite</b><small>${party.open ? 'Open seat' : 'Locked seat'}</small></button>`;
  return `<section class="party cut" aria-label="Your party"><h2>${ico('people')}<span>${boss ? 'Your party' : `${esc(leader())}’s party`}</span><b>${all.length} / ${SEATED}</b></h2>
  <div class="p-seats">${all.map(seat).join('')}${none.repeat(free)}</div>
  <div class="two p-lock" role="group" aria-label="Who can play with you">${[[true, 'Open'], [false, 'Locked']].map(([v, t]) => `<button type="button" data-do="partylock:${v}" aria-pressed="${party.open === v}" ${boss ? '' : 'disabled'}>${v ? '' : ico('lock')}${t}</button>`).join('')}</div>
  <p class="p-say">${away ? 'Connection lost. Trying again…' : net?.playing ? 'Your party is in the middle of a game.' : !free ? 'The party is full. Only the six of you play.' : party.open ? `When ${boss ? 'you press Play' : 'the leader starts'}, free seats are filled with computer players.` : 'Only your party plays. Nobody is added.'}</p>
  <button class="p-game" data-go="modes"><span><small>${boss ? 'You choose for everyone' : `${esc(leader())} chooses for everyone`}</small><b>${aram ? 'ARAM, Random mode' : modeTitle(mode, modifier() === 'classic' ? false : modifier()) || Trinity.MODES[mode].name}</b></span>${boss ? ico('next') : ico('lock')}</button>
  <div class="p-foot"><button class="pill" data-go="quests">Quests${unpaid().length ? `<em>${unpaid().length}</em>` : ''}</button>${Net.on && !party.mates.length ? '<button class="pill" data-go="entercode">Enter code</button>' : ''}<button class="pill" data-do="partyleave:1">Leave party</button></div></section>`;
}
/* Why Play does not start now, or nothing. */
function partyStop() {
  if (!party.on) return false;
  if (!leads()) { soon('Waiting for the leader', `${esc(leader())} leads this party, and starts the game for everyone.`); return true; }
  if (party.mates.some(m => m.sample)) { soon('Only examples', 'The friends in this party are examples, to show what it looks like. They can not play. Choose “Off” under Party in the Test window to remove them.'); return true; }
  if (!party.open && !party.mates.length) { sheet('Your party is locked', '<p>You are the only one in it, and a locked party plays alone. Open it, and the free seats are filled when you start.</p><button class="gold" type="button" data-do="partyplay:1">Open it and play</button>'); return true; }
  if (!Net.party || !party.mates.length) return false;      // nobody else is here: a game as always
  if (Net.state === 'lost') soon('Connection lost', 'Trying to get back to your party. Wait a moment, or leave the party to play alone.');
  else if (Net.party.playing) soon('Still playing', 'Your party is in the middle of a game. You can start a new one when it is over.');
  else Net.start({ foes: TrinityHome.guests(), speed: +store.get('speed', '1') || 1 });
  return true;
}
/* The tournament and test games are for one. */
function aloneOnly() { if (!Net.party || !party.mates.length) return false; soon('You are in a party', 'This is for one player. Leave the party first.'); return true; }
/* ---------- the line to the server ---------- */
Net.me = () => ({ name: P.name, photo: P.photo, border: P.border, banner: P.banner || '', title: P.title || '', fx: P.fx || {}, rank: RANKS[tier()][1], augs: Object.keys(P.augs), staying: store.get('stay', false) === true, open: party.open, mode, mayhem, aram, mods: modsActive() });
Net.onparty = first => {
  const n = Net.party; party.on = !!n || Net.state === 'joining';
  if (n) {
    party.mates = n.seats.filter(s => s.id !== n.me).map(s => ({ ...s, rank: s.rank || '' })); party.lead = Net.lead ? 0 : 1 + party.mates.findIndex(s => s.id === n.lead); party.open = n.open;
    if (!Net.lead) { mode = Trinity.MODES[n.mode] ? n.mode : 'classic'; mayhem = n.mayhem; aram = n.aram; }      // the leader's choice. Your own is kept, and comes back when you leave
    if (first && $('sheet').open && $('sheet-body').querySelector('.code-in')) $('sheet').close();
  } else { Object.assign(party, { mates: [], lead: 0 }); ownMode(); }
  if (!$('home').hidden) draw();
  if ($('sheet').open && $('sheet-body').querySelector('.invite')) n ? GO.invite() : $('sheet').close();
};
const ownMode = () => { mode = store.get('mode', 'classic'); if (!Trinity.MODES[mode] || !modeOpen(mode)) mode = 'classic'; mayhem = store.get('mayhem', false); aram = store.get('aram', false) && reached(ARAM_AT); };
/* A line at the top for a moment, over everything, also over the table. */
let lineAt = 0;
Net.onsay = (text, strong) => {
  if (strong && !$('home').hidden) return soon('Party', esc(text));
  document.querySelector('.p-line')?.remove(); const e = document.createElement('div'); e.className = 'p-line'; e.setAttribute('role', 'status'); e.textContent = text; document.body.append(e);
  if (e.showPopover) { e.popover = 'manual'; e.showPopover(); }
  clearTimeout(lineAt); lineAt = setTimeout(() => e.remove(), 4200);
};
Net.onend = text => { TrinityHome.onquit(); if (!$('home').hidden) soon('Party', esc(text)); };
function drawHome() {
  const l = level(), q = span === 'week' ? weekly() : quests(), due = unpaid().length, n = NEWS[slide];
  return `<div class="page dash"><div class="land"></div>${top()}
  <button class="mecard cut" data-go="profile" aria-label="Your profile">${face(P.photo, P.border)}<span class="who"><b>${esc(P.name)}</b><span class="lvr">Lv. ${l.n}<i>${ico('diamond')}${RANKS[tier()][1]} ${division()}</i></span>${meter(l.xp, l.of)}<small>${num(l.xp)} / ${num(l.of)} XP</small></span></button>
  <nav class="side">${menu('home')}</nav>
  <button class="play" data-go="play" aria-label="Play"><img src="art/play.webp" alt=""></button>
  ${nowPlaying()}
  <button class="codebtn" data-go="redeem">${ico('spark')}<span>Redeem code</span></button>
  <div class="trio">${[['modes', 'Gamemodes', 'cards'], ['tournament', 'Tournament', 'trophy'], ['profile', 'Profile', 'person']].map(([go, t, i]) => `<button class="cut t-${go}" data-go="${go}">${ico(i)}<span>${t}</span></button>`).join('')}</div>
  <div class="right">${party.on ? drawParty() : `<section class="news cut">${n.art}<div><h2>${n.title}</h2><button class="pill" data-go="news">Learn more ${ico('next')}</button></div></section>
  <div class="dots">${NEWS.map((_, i) => `<button data-slide="${i}" class="${i === slide ? 'on' : ''}" aria-label="News ${i + 1}"></button>`).join('')}</div>
  <section class="quests cut"><h2><span class="spans" role="group" aria-label="Quests">${[['day', 'Daily'], ['week', 'Weekly']].map(([id, t]) => `<button data-do="span:${id}" aria-pressed="${id === span}">${t}</button>`).join('')}</span><button class="more" data-go="quests">All quests</button><b>${q.filter(x => x.done).length} / ${q.length}</b></h2>${q.map(x => `<div class="quest ${x.done ? 'done' : ''}"><i class="box">${x.done ? ico('check') : ''}</i><span>${x.text}${meter(x.at, x.of)}</span><small>${x.at} / ${x.of}</small></div>`).join('')}</section>
  <div class="prize ${due ? 'due' : ''}"><button class="cut" data-go="claim"><img src="art/chest.webp" alt=""><span><b>Rewards</b><small>${due ? 'Claim now' : 'Finish a quest'}</small></span>${ico('next')}</button>${due ? `<em>${due}</em>` : ''}</div>`}</div></div>`;
}

const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago'; };
const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
const through = h => h.cup && h.place <= (W.STAGES.find(s => s.name === h.cup)?.through ?? 1);      // second place is enough until the final
/* The mode first, so that it stays readable where the line is cut off: "Arms Race, ARAM". */
const playedAs = h => { const id = h.mode || 'classic', how = modeTitle('classic', h.mayhem || id === 'mayhem'), what = id !== 'classic' && Trinity.MODES[id]?.name; return [what, how, h.cup].filter(Boolean).join(', ') || 'Base game'; };
const rows = list => list.length ? `<div class="games">${list.map(h => `<div class="${h.place === 1 || through(h) ? 'won' : 'lost'}">${ico('swords')}<b>${h.place === 1 ? 'Victory' : through(h) ? 'Through' : 'Defeat'}</b><span class="g-m" title="${ago(h.t)}">${playedAs(h)}</span><span class="g-p">${nth(h.place)} of ${h.of}</span><small>${ago(h.t)}</small><i>${ico('diamond', 'blue')}${h.gain < 0 ? '−' + -h.gain : '+' + h.gain}</i></div>`).join('')}</div>` : '<p class="none">Your matches show up here after your first game.</p>';
const masterwork = () => { const n = DEEDS.filter(done).length, open = photoOpen('masterwork'), on = P.photo === 'masterwork'; return `<div class="whole ${open ? 'open' : ''}">${face('masterwork')}<div><b>Masterwork</b><p>${open ? P.whole ? 'You have completed every achievement. This portrait is yours to keep.' : 'This portrait is yours to keep.' : 'Complete every achievement to get this portrait.'}</p>${open ? on ? '<small>You are wearing it</small>' : '<button class="pill" data-photo="masterwork">Use it now</button>' : `${meter(n, DEEDS.length)}<small>${n} of ${DEEDS.length}</small>`}</div></div>`; };
const hex = d => `<div class="hex ${done(d) ? 'done' : ''}" title="${d[4] ? `${d[0]}: ${d[4]}` : d[0]}"><i>${ico(done(d) ? d[1] : 'lock')}</i><span>${d[4] ? `<b>${d[0]}</b><br>${d[4]}` : d[0]}</span><small>${num(Math.min(d[2], d[3]()))} / ${num(d[2])}</small></div>`;
const ladder = () => { const t = tier(); return `<p>${P.points >= TIER * 8 ? `${num(P.points)} rank points` : `${num(P.points)} rank points, ${num((Math.floor(P.points / STEP) + 1) * STEP - P.points)} to the next step`}. A win gives 24, last place costs 18. Eliminations and a win with four 6s give extra points, and you never drop below a rank you have reached.</p><div class="ladder">${RANKS.map(([id, name], i) => `<div class="${i === t ? 'on' : ''} ${i > tier(P.best) ? 'shut' : ''}">${face(P.photo, id)}<b>${name}</b><small>${num(i * TIER)}</small></div>`).join('')}</div>`; };
function drawTab() {
  const near = [...DEEDS].sort((a, b) => done(b) - done(a) || (P.games ? b[3]() / b[2] - a[3]() / a[2] : 0));
  if (tab === 'overview') return `<div class="three"><section class="cut"><h2>${ico('laurel')}Achievements<b>${DEEDS.filter(done).length} / ${DEEDS.length}</b></h2><div class="hexes">${near.slice(0, 3).map(hex).join('')}</div><button class="pill" data-tab="deeds">View all ${ico('next')}</button></section>
    <section class="cut"><h2>${ico('swords')}Recent matches</h2>${rows(P.history.slice(0, 4))}<button class="pill" data-tab="history">View history ${ico('next')}</button></section>
    <section class="cut"><h2>${ico('flag')}Banners</h2><div class="flags">${[...new Set([P.banner, ...Object.keys(BANNERS).filter(bannerOpen).reverse(), 'first', 'trinity', 'tournament'].filter(Boolean))].slice(0, 3).map(b => `<span class="${bannerOpen(b) ? '' : 'shut'}">${banner(b)}</span>`).join('')}</div><button class="pill" data-tab="looks">Choose banner ${ico('next')}</button></section></div>`;
  if (tab === 'stats') return `<section class="cut wide"><h2>${ico('diamond')}Rank<b>${RANKS[tier()][1]} ${division()}</b></h2>${ladder()}</section><section class="cut wide"><h2>${ico('bars')}Stats</h2><dl>${[['Games', num(P.games)], ['Wins', num(P.wins)], ['Win rate', rate()], ['Average place', P.games ? (P.places / P.games).toFixed(1) : '–'], ['Current streak', num(P.streak)], ['Longest streak', num(P.longest)], ['Cards played', num(P.cards)], ['Duels started', num(P.duels)], ['Rank points', num(P.points)], ['Duels won', num(P.duelWins)], ['Augments', `${Object.keys(P.augs).length} of ${W.ALL.length}`], ['Player since', P.joined]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>`;
  if (tab === 'history') return `<section class="cut wide"><h2>${ico('clock')}Match history</h2>${rows(P.history)}</section>`;
  if (tab === 'deeds') return `<section class="cut wide"><h2>${ico('trophy')}Achievements<b>${DEEDS.filter(done).length} / ${DEEDS.length}</b></h2>${masterwork()}<div class="hexes all">${DEEDS.map(hex).join('')}</div></section>`;
  const item = (kind, id, label, open, pic) => { const pick = !open && canPick(id), on = P[kind] === id, sale = !open && W.PORTRAITS.includes(id); return `<button data-${kind}="${id}" class="item ${kind} ${on ? 'on' : ''} ${open || pick ? '' : 'shut'}" aria-pressed="${on}" ${open || pick || sale ? '' : 'disabled'}>${pic}<span>${label}</span>${open ? '' : pick ? '<em>Choose</em>' : (sale ? cost(W.VISION.price.portrait) : '') + ico('lock', 'lk')}</button>`; };
  const shelf = (title, note, body) => `<h3>${title}<small>${note}</small></h3><div class="shelf">${body}</div>`, far = (now, of) => of > 1 ? `<br>${num(Math.min(of, now))} / ${num(of)}` : '', names = Object.entries(PHOTOS), next = 20 * (P.suits.filter(id => CHOICE.includes(id)).length + 1);
  return `<section class="cut wide looks"><h2>${ico('frame')}Avatars & Frames</h2>
    ${shelf('Profile photos', 'Free for everyone', names.map(([id, t]) => item('photo', id, t, true, face(id))).join(''))}
    ${shelf('Gold photos', P.heroes ? 'All of them are yours' : P.gold ? 'You chose yours' : P.wins >= 100 ? 'Choose one. It is final.' : `Choose one after 100 wins. ${P.wins} so far`, names.map(([id, t]) => item('photo', id + '-gold', t, photoOpen(id + '-gold'), face(id + '-gold'))).join(''))}
    ${shelf('Efficiency', `500 wins. ${Math.min(500, P.wins)} so far`, item('photo', 'efficiency', 'Efficiency', photoOpen('efficiency'), face('efficiency')))}
    ${shelf('Masterwork', P.whole ? 'You have every achievement' : `Complete all ${DEEDS.length} achievements. ${DEEDS.filter(done).length} so far`, item('photo', 'masterwork', 'Masterwork', photoOpen('masterwork'), face('masterwork')))}
    ${shelf('Ruby and Sapphire heroes', 'From the Premium Box, or for Vision coins', W.PORTRAITS.map(id => item('photo', id, PHOTOS[plain(id)], photoOpen(id), face(id))).join(''))}
    ${shelf('Ranked borders', 'Earned by climbing the ranks, and yours to keep', RANKS.map(([id, t]) => item('border', id, t, borderOpen(id), face(P.photo, id))).join(''))}
    ${shelf('Banners to choose', picks() > 0 ? 'Choose one now' : next <= 80 ? `One at each of the levels 20, 40, 60 and 80. You are level ${level().n}` : 'All four are yours', CHOICE.map(id => item('banner', id, `${BANNERS[id]}<small>${bannerOpen(id) ? 'Yours' : `Level ${next}`}</small>`, bannerOpen(id), banner(id))).join(''))}
    ${shelf('Banners to earn', `${Object.keys(FLAGS).filter(bannerOpen).length} of ${Object.keys(FLAGS).length}`, Object.entries(FLAGS).map(([id, [how, of, now]]) => item('banner', id, `${BANNERS[id]}<small>${bannerOpen(id) ? now() >= of ? 'Earned' : 'Yours' : how + far(now(), of)}</small>`, bannerOpen(id), banner(id))).join(''))}</section>`;
}
function drawProfile() {
  const l = level();
  return `<div class="page prof">${top()}
  <button class="back" data-go="home">${ico('back')}Profile</button>
  <nav class="side">${TABS.map(([id, t, i]) => `<button class="tag ${id === tab ? 'on' : ''}" data-tab="${id}">${ico(i)}<span>${t}</span></button>`).join('')}</nav>
  <div class="main">${tab === 'collection' ? collectionTab() : `<section class="card0"><div class="card-bg" style="background-image:url(art/bg-${P.bg}.webp)"></div><i class="orn"></i><i class="orn"></i><i class="orn"></i><i class="orn"></i>
    <button class="big-face" data-tab="looks" aria-label="Change photo and border">${face(P.photo, P.border)}</button>
    <div class="info"><h1><span id="nick">${esc(P.name)} <small>#${P.tag}</small></span><button class="edit" data-go="rename" aria-label="Change name">${ico('pencil')}</button></h1><p><button class="mytitle" data-do="coll:titles">${P.title ? esc(P.title) : 'Choose a title'}</button></p>
      <div class="lv"><b>Lv. ${l.n}</b><span>${meter(l.xp, l.of)}<small>${num(l.xp)} / ${num(l.of)} XP</small></span></div>
      <dl>${[['swords', 'Games', num(P.games)], ['laurel', 'Wins', num(P.wins)], ['trophy', 'Win Rate', rate()], ['diamond', 'Rank', RANKS[tier()][1]]].map(([i, a, b]) => `<div>${ico(i)}<dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
    <button class="rank" data-go="ranked" aria-label="Rank: ${RANKS[tier()][1]} ${division()}">${gem(P.points)}</button><button class="pill bgpick" data-go="backdrop">${ico('frame')}Background</button></section>
  <div class="tab">${drawTab()}</div>`}</div></div>`;
}
function draw() {
  const road = $('home').querySelector('.bp-road')?.scrollLeft || 0;
  const y = $('home').scrollTop, x = $('home').querySelector('.main')?.scrollTop || 0;
  $('home').innerHTML = PAGES[page]();
  $('home').scrollTop = y;
  const m = $('home').querySelector('.main'); if (m) m.scrollTop = x;
  const r = $('home').querySelector('.bp-road'); if (r) r.scrollLeft = road;
}
/* ---------- tournament ---------- */
const CUPRULES = () => `<ul class="rulelist"><li>32 players begin, four at each table. All matches are Classic, with the standard rules.</li><li>In the qualifiers and the playoffs the best two at your table go on. Third or fourth place ends your tournament.</li><li>The Grand Final has one winner.</li><li>You play the matches when you like. The other players are the computer, and they get better in every round.</li><li>Prizes in the final: ${W.PRIZES.map((p, i) => `${nth(i + 1)} place ${num(p)}`).join(', ')} credits.</li><li>The winner also earns the tournament banner, the title Trinity Legend and The Citadel playboard.</li><li>Tournament matches give XP and count in your statistics, but do not change your rank.</li></ul>`;
let match = false;                                      // the game being played counts in the tournament
const stageName = s => (/^(Playoffs|Grand)/.test(s.name) ? 'the ' : '') + s.name;
const cupText = () => { const c = P.cup; return !c ? 'Open for you' : c.state === 'in' ? W.STAGES[c.stage].name : c.state === 'won' ? 'Champion' : `Out in ${W.STAGES[c.stage].name}`; };
const hub = (on, body, cls = '') => `<div class="page hub ${cls}">${top()}<nav class="side">${menu(on)}</nav>${body}</div>`;
function drawTournament() {
  const c = P.cup, inn = c?.state === 'in';
  const row = (s, i) => { const place = c?.places[i], now = inn && c.stage === i; return `<div class="stage ${now ? 'now' : ''} ${place ? 'past' : ''}">${ico(i === 3 ? 'reveal' : 'swords')}<span><b>${s.name}</b><small>${place ? `You came ${nth(place)}` : now ? 'Your next match' : i === 3 ? 'The winner takes the title' : 'Best 2 of 4 go on'}</small></span><small>${s.left} left</small></div>`; };
  return hub('tournament', `<img class="scene" src="art/tour.webp" alt="Tournaments. Current tournament: Trinity Championship, season III">
  <dl class="facts"><div><dt>Prize pool</dt><dd><img class="bill" src="art/bill.webp" alt="">50,000 credits</dd></div><div><dt>Players</dt><dd>32</dd></div><div><dt>Your place</dt><dd>${cupText()}</dd></div></dl>
  <button class="enter" data-go="${inn ? 'cup' : 'register'}">${inn ? `Play ${stageName(W.STAGES[c.stage])}` : c ? 'Register again' : 'Register now'}</button>
  <div class="cup"><section class="cut"><h2>My tournaments</h2>${c ? `<div class="stage ${inn ? 'now' : 'past'}">${ico('trophy')}<span><b>Trinity Championship III</b><small>${inn ? 'Registered' : c.state === 'won' ? 'You won it' : cupText()}</small></span></div>` : '<p class="none">You are not registered yet.</p>'}</section>
    <section class="cut"><h2>Tournament schedule</h2>${W.STAGES.map(row).join('')}</section>
    <section class="cut prizes"><h2>Prizes</h2><div class="fan"><img src="art/bill-back.webp" alt=""><img src="art/bill-back.webp" alt=""><img src="art/bill.webp" alt=""></div><ol>${W.PRIZES.map((n, i) => `<li><b>${nth(i + 1)}</b>${num(n)}</li>`).join('')}</ol></section>
    <button class="cut rules" data-go="cuprules">${ico('trophy')}<span>Tournament rules</span>${ico('next')}</button></div>`, 'tour');
}

/* The pages behind it. What has not been played yet stays open: nobody knows who will sit there. */
const cupPage = (on, icon, title, side, body) => hub(on, `<div class="main"><section class="cut wide cupside"><h2>${ico(icon)}${title}<b>${side}</b></h2>${body}</section></div>`);
const cupGo = () => { const c = P.cup, inn = c?.state === 'in'; return `<button class="buy cupgo" data-go="${inn ? 'cup' : 'register'}">${inn ? `Play ${stageName(W.STAGES[c.stage])}` : c ? 'Register again' : 'Register now'}</button>`; };
function drawBracket() {
  const c = P.cup, there = i => !!c && (i < c.places.length || c.state === 'in' && i === c.stage);
  const table = (i, n) => {
    const mine = n === 0 && there(i), place = c?.places[i], who = ['You', ...W.RIVALS[i]];
    return mine ? `<div class="ctable mine ${place ? place <= W.STAGES[i].through ? 'through' : 'fell' : 'now'}"><b>${place ? `You came ${nth(place)}` : 'Your table'}</b>${who.map((w, k) => `<span${k ? '' : ' class="me"'}>${w}</span>`).join('')}</div>` : `<div class="ctable" aria-label="A table of four"><i></i><i></i><i></i><i></i></div>`;
  };
  return cupPage('bracket', 'bracket', 'Bracket', cupText(), `<p class="none">32 players, four at a table. The best two at every table go on.</p>
    <div class="bracket">${W.STAGES.map((s, i) => `<section><h3>${s.name}<small>${s.left} players</small></h3><div>${Array.from({ length: s.left / 4 }, (_, n) => table(i, n)).join('')}</div></section>`).join('')}</div>${cupGo()}`);
}
function drawCupGames() {
  const c = P.cup, inn = c?.state === 'in', old = P.history.filter(x => x.cup);
  const line = (s, i) => { const place = c?.places[i], now = inn && c.stage === i, seen = place || now; return `<div class="stage ${now ? 'now' : ''} ${place ? 'past' : ''}">${ico(i === 3 ? 'crown' : 'swords')}<span><b>${s.name}</b><small>${seen ? `Against ${W.RIVALS[i].join(', ')}` : 'Opponents not known yet'}</small></span><small>${place ? `You came ${nth(place)}` : now ? 'Next' : c && !inn ? 'Not reached' : 'Waiting'}</small></div>`; };
  return cupPage('cupgames', 'swords', 'Your matches', cupText(), `${c ? '' : '<p class="none">You are not registered yet.</p>'}${W.STAGES.map(line).join('')}${cupGo()}${old.length ? `<h3>Played before</h3>${rows(old)}` : ''}`);
}
const drawPrizes = () => cupPage('prizes', 'crown', 'Prizes', '50,000 credits', `<ol class="purses">${W.PRIZES.map((n, i) => `<li class="p${i + 1}"><b>${nth(i + 1)}</b><img src="art/${i ? 'credit' : 'bill'}.webp" alt=""><span>${num(n)}<small>credits</small></span></li>`).join('')}</ol>
  <h3>The winner also gets</h3><div class="spoil2"><figure>${banner('tournament')}<figcaption>Tournament banner</figcaption></figure><figure><img src="art/board-citadel.webp" alt=""><figcaption>The Citadel, playboard</figcaption></figure><figure><strong>Trinity Legend</strong><figcaption>Title</figcaption></figure></div>`);
const drawCupRules = () => cupPage('cuprules', 'clip', 'Tournament rules', '', CUPRULES());

/* ---------- leaderboard ---------- */
const tagOf = name => 1000 + [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7);
function standings() {
  const list = W.FIELD.map(([name, games, wins]) => { const f = P.field[name] || [0, 0]; games += f[0]; wins += f[1]; return { name, tag: tagOf(name), games, wins, xp: games * 650 + wins * 400 }; });
  list.push({ name: P.name, tag: P.tag, games: P.games, wins: P.wins, xp: P.xp, me: true });
  return list.sort((a, b) => b.wins - a.wins || a.games - b.games || !!b.me - !!a.me).map((x, i) => ({ ...x, at: i + 1, lv: level(x.xp).n }));
}
let everyone = false;
function drawLeaders() {
  const all = standings(), ten = everyone ? all : all.slice(0, 10), me = all.find(x => x.me);
  const line = x => `<tr class="${x.me ? 'me' : ''} p${x.at}"><td><b>${x.at}</b></td><th scope="row">${x.me ? esc(x.name) : `<button data-do="person:${esc(x.name)}">${esc(x.name)}</button>`} <small>#${x.tag}</small><i>${x.me ? 'You' : rankOf(TrinityRoster.person(x.name))}</i></th><td>${x.lv}</td><td>${num(x.wins)}</td><td>${num(x.games)}</td></tr>`;
  return hub('leaders', `<div class="main"><section class="cut wide leaders"><h2>${ico('podium')}Leaderboard<b>${everyone ? `All ${all.length}` : 'Top 10'}</b></h2>
    <table><thead><tr><th scope="col"><span class="sr">Place</span></th><th scope="col">Gamer tag</th><th scope="col">Level</th><th scope="col">Wins</th><th scope="col">Games</th></tr></thead><tbody>${ten.map(line).join('')}${!everyone && me.at > 10 ? '<tr class="gap"><td colspan="5"></td></tr>' + line(me) : ''}</tbody></table>
    <button class="pill more" data-do="everyone:">${everyone ? 'Show the top 10' : `Show all ${all.length} players`}</button>
    <p class="none">Click a name to see who they are. You are ranked against computer players until Trinity can be played online. Their games at your table count too.</p></section></div>`);
}

/* ---------- shop ---------- */
const inCash = n => `<span class="cost">${CASH}${num(n)}</span>`;      // a price in credits
function boardItem(id) {
  const b = W.BOARDS[id], open = boardOpen(id), on = P.board === id, how = open ? on ? 'On your table' : 'Use this board' : b.price ? `${num(b.price)} credits or ${cost(b.vision)}` : b.earn;
  return `<button class="board ${b.legend ? 'legend ' : ''}${on ? 'on' : ''} ${open ? '' : 'shut'}" data-do="board:${id}" aria-pressed="${on}"><img src="art/board-${id}.webp" alt=""><span>${b.name}${b.legend ? '<em>Legendary</em>' : ''}<small>${how}</small></span>${open ? '' : ico('lock', 'lk')}</button>`;
}
let wares = 'packs';      // the page of the shop: packs, or what Vision coins buy
/* Something Vision coins buy. kind: token, title or augment. */
const GOODS = {
  token: { list: W.SOLD_TOKENS, has: id => P.tokens.includes(id), name: id => `${W.TOKENS[id]} turn token`, short: id => W.TOKENS[id], pic: id => `<span class="pair">${tokenPic(id, 'back')}${tokenPic(id)}</span>`, add: id => { P.tokens.push(id); }, wear: id => DO.token(id), use: 'Use it now' },
  title: { list: W.SOLD_TITLES, has: id => P.titles.includes(id), name: id => id, short: id => id, pic: id => `<span class="tpic">${esc(id)}</span>`, add: id => { P.titles.push(id); }, wear: id => { P.title = id; save(); draw(); }, use: 'Wear it now' },
  portrait: { list: W.PORTRAITS, has: id => P.portraits.includes(id), name: photoName, short: id => PHOTOS[plain(id)], pic: id => face(id, P.border), add: id => { P.portraits.push(id); }, wear: id => { P.photo = id; save(); draw(); }, use: 'Use it now' },
};
const good = (kind, id) => { const g = GOODS[kind], own = g.has(id), n = W.VISION.price[kind]; return `<button class="good ${kind} ${own ? 'own' : P.vision >= n ? 'can' : ''}" data-do="vision:${kind}:${esc(id)}" ${own ? 'disabled' : ''} aria-label="${esc(g.name(id))}, ${own ? 'yours' : n + ' Vision coins'}">${g.pic(id)}${kind === 'title' ? '' : `<b>${esc(g.short(id))}</b>`}${own ? `<small>${ico('check')}Yours</small>` : cost(n)}</button>`; };
const visionShop = () => `<div class="purse"><span>${VC}<b>${num(P.vision)}</b> Vision coins</span><p>You get them for spare copies of your augments, and from weekly quests and challenges.</p><button class="pill" data-go="vision">To your augments</button></div>
    <h3>Playboards<small>For your table</small></h3><div class="boards">${Object.keys(W.BOARDS).filter(id => W.BOARDS[id].vision).map(boardItem).join('')}</div>
    ${[['token', 'Turn tokens', 'The coin in the middle of the table'], ['title', 'Titles', 'Shown on your profile'], ['portrait', 'Hero portraits', 'Ruby and Sapphire']].map(([k, t, note]) => `<h3>${t}<small>${note}. ${GOODS[k].list.filter(GOODS[k].has).length} of ${GOODS[k].list.length} are yours</small></h3><div class="goods-v ${k}">${GOODS[k].list.map(id => good(k, id)).join('')}</div>`).join('')}`;
/* The 3D packs and boxes, and the blast of a red card, are only fetched when someone looks at the shop. */
let shelf3d = null;
const load3D = () => shelf3d ||= ['open3d-art.js', 'open3d.js', 'atom.js'].reduce((p, src) => p.then(() => new Promise(done => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = done; document.head.append(s); })), Promise.resolve());
/* The way to the next certain red card: one step for every card from a pack or a box. */
const pityNote = n => n >= W.SURE - W.PER ? 'In your next pack' : `Within ${W.SURE - n} cards`;
const pity = (n, note = pityNote(n)) => `<div class="pity ${n >= W.SURE - W.PER ? 'near' : ''}" style="--at:${n / W.SURE}"><p><b>Red card guarantee</b><span>${note}</span><strong>${n} / ${W.SURE}</strong></p><div class="track" role="progressbar" aria-label="Red card guarantee" aria-valuemin="0" aria-valuemax="${W.SURE}" aria-valuenow="${n}"><i></i><em></em></div></div>`;
function pityTo(e, n, note = pityNote(n)) {
  if (!e?.isConnected) return;
  e.style.setProperty('--at', n / W.SURE); e.classList.toggle('near', n >= W.SURE - W.PER);
  e.querySelector('span').textContent = note; e.querySelector('strong').textContent = `${n} / ${W.SURE}`; e.querySelector('.track').setAttribute('aria-valuenow', n);
}
/* A red card: the bar flares up in red and empties. If it was the certain one, it fills up first. */
function pityRed(e, sure) {
  if (!e?.isConnected) return;
  const go = () => { if (!e.isConnected) return; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); pityTo(e, 0, 'Red card! Starting over'); };
  if (!sure) return go();
  pityTo(e, W.SURE, 'Red card!'); setTimeout(go, calm.matches ? 0 : 1000);
}
let pitySeen = null;      // what the bar in the shop last stood at, so it can move on from there
function drawShop() {
  const pages = `<div class="aisles" role="group" aria-label="Shop">${[['packs', 'Packs', 'Augments and playboards', 'pack'], ['effects', 'Effects', `${Object.keys(W.EFFECTS).length} animations`, 'spark'], ['vision', 'Vision coins', 'Tokens, titles and portraits', 'eye']].map(([id, t, more, pic]) => `<button data-do="wares:${id}" aria-pressed="${id === wares}">${ico(pic)}<span><b>${t}</b><small>${more}</small></span></button>`).join('')}</div>`;
  if (wares === 'vision') return hub('shop', `<div class="main">${pages}${visionShop()}</div>`);
  if (wares === 'effects') return hub('shop', `<div class="main">${pages}<h1 class="title">Effects</h1><p class="trial">Worn instead of the default animations, for what you do yourself. Click one to watch it first. The default of each kind stands first, and you can go back to it whenever you like.</p>${effectList()}</div>`);
  const from = pitySeen ?? P.dry; pitySeen = P.dry;
  if (from !== P.dry) setTimeout(() => pityTo($('home').querySelector('.pity'), P.dry), 350);
  if (!calm.matches) load3D();
  return hub('shop', `<div class="main">${pages}${waiting() ? `<div class="purse"><span><b>${waiting()}</b> to open</span><p>They are waiting on your Packs page.</p><button class="pill" data-go="packs">To your packs</button></div>` : ''}<h1 class="title">Buy packs</h1><p class="trial">Paid with credits, which you earn from daily quests, the battle pass and tournaments. You have ${num(P.coins)}.</p>
    ${pity(from)}
    <div class="wares">${W.PRODUCTS.map(p => `<section class="cut ware"><button class="wpic" data-do="buy:${p.id}" aria-label="Look at ${p.name}"><img src="art/shop-${p.id}.webp" alt=""></button><h2>${p.name}</h2><ul>${p.text.map(t => `<li>${t}</li>`).join('')}</ul><button class="buy ${P.coins < p.price ? 'short' : ''}" data-do="buy:${p.id}"><small>${p.id === 'box' ? '9 packs' : p.id === 'pack' ? '1 pack' : '1 box'}</small>${inCash(p.price)}</button></section>`).join('')}</div>
    <h3>Playboards<small>For your table. Bought with credits or Vision coins, or earned</small></h3><div class="boards">${Object.keys(W.BOARDS).map(boardItem).join('')}</div>
    <h3>Chances<small>In every pack</small></h3><p class="none">Four cards: ${W.RARITY.map(r => `${Math.round(W.CHANCE.any[r] * 100)}% ${r}`).join(', ')}. The guaranteed card: ${['blue', 'red'].map(r => `${Math.round(W.CHANCE.better[r] * 100)}% ${r}`).join(', ')}.</p><p class="none">Red card guarantee: at least 1 red card in every ${W.SURE} cards, from packs and boxes together. The count starts over when you get a red card by luck. The red card that always comes in a Premium Box counts as one of the 25, but does not start the count over.</p><p class="none">Premium Box: each animation and each surprise is ${W.RARITY.map(r => `${Math.round(W.LOOT.chance[r] * 100)}% ${RARE[r].toLowerCase()}`).join(', ')}. You never get one you own already. If you own them all, you get Vision coins instead.</p></div>`);
}

/* ---------- effects ---------- */
const wearing = slot => { const id = P.fx?.[slot]; return W.EFFECTS[id]?.slot === slot && P.effects.includes(id) ? id : null; };
const RARE = { green: 'Uncommon', blue: 'Rare', red: 'Legendary', ultimate: 'Ultimate' };
const bothPrices = id => { const c = W.effectPrice(id); return `<span class="cost">${CASH}${num(c.price)}</span>${cost(c.vision)}`; };
/* The default of every moment stands among the others, as std-duel and so on: free, and always yours. */
const RAREST = { ...RARE, standard: 'Default' }, stdOf = id => id.startsWith('std-') ? id.slice(4) : null, effectOf = id => { const s = stdOf(id); return s ? { name: W.SLOTS[s].base, slot: s, rarity: 'standard', text: W.SLOTS[s].text } : W.EFFECTS[id]; };
const hasEffect = id => !!stdOf(id) || P.effects.includes(id), isWorn = id => stdOf(id) ? !wearing(stdOf(id)) : wearing(W.EFFECTS[id].slot) === id, inSlot = slot => [`std-${slot}`, ...Object.keys(W.EFFECTS).filter(id => W.EFFECTS[id].slot === slot)];
const putOn = id => { P.fx = { ...P.fx, [effectOf(id).slot]: stdOf(id) ? null : id }; save(); };
const effectTile = id => { const x = effectOf(id), own = hasEffect(id), on = isWorn(id); return `<div class="fxc"><button class="fxt ${x.rarity} ${on ? 'on' : ''}" data-do="stage:${id}" aria-label="Watch ${x.name}, ${RAREST[x.rarity]}, ${on ? 'in use' : own ? 'yours' : 'in the shop'}"><img src="art/fx-${id}.webp" alt="" loading="lazy"><span><b>${x.name}</b><em>${RAREST[x.rarity]}</em><small>${on ? ico('check') + 'In use' : own ? stdOf(id) ? 'Always yours' : 'Yours' : bothPrices(id)}</small></span>${ico('play', 'pl')}</button>${own && !on ? `<button class="fxuse" data-do="puton:${id}" aria-label="Use ${x.name}">Use</button>` : ''}</div>`; };
const effectList = () => Object.entries(W.SLOTS).filter(([slot]) => inSlot(slot).length > 1).map(([slot, s]) => `<h3>${s.name}<small>${s.when}</small></h3><div class="fxs">${inSlot(slot).map(effectTile).join('')}</div>`).join('');
/* The stage: the effect is played on a small table of its own, with what it costs underneath. */
function theatre(id) {
  const all = Object.keys(W.SLOTS).flatMap(inSlot), back = document.activeElement, box = document.createElement('div'); let playing = 0;
  box.id = 'theatre'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.innerHTML = '<div class="stage" aria-hidden="true"></div>';
  const bar = document.createElement('div'); bar.id = 'theatre-bar'; bar.setAttribute('role', 'group');
  document.body.append(box, bar); document.body.classList.add('theatre'); $('home').inert = true;
  const play = async () => { const no = ++playing; bar.querySelector('[data-t=again]')?.classList.add('busy'); if (calm.matches) box.firstChild.innerHTML = `<img class="still" src="art/fx-${id}.webp" alt="">`; else await TrinityHome.onstage(stdOf(id) ? 'standard' : id, effectOf(id).slot, box.firstChild); if (no === playing) bar.querySelector('[data-t=again]')?.classList.remove('busy'); };
  const close = () => { playing++; TrinityHome.offstage(); box.remove(); bar.remove(); document.body.classList.remove('theatre'); $('home').inert = false; removeEventListener('keydown', keys, true); draw(); ($('home').querySelector(`[data-do="stage:${id}"]`) || back)?.focus?.({ preventScroll: true }); };
  const fill = news => {
    const x = effectOf(id), std = stdOf(id), own = hasEffect(id), on = isWorn(id), c = std ? null : W.effectPrice(id);
    bar.className = x.rarity; bar.setAttribute('aria-label', x.name);
    bar.innerHTML = `<div class="tb-t"><b>${x.name}</b><em>${RAREST[x.rarity]}</em><p aria-live="polite">${news || (calm.matches ? 'Your device asks for less motion, so here is a picture. Matches keep the calm version.' : std ? `${x.text} ${W.SLOTS[std].when}. It comes with the game.` : `${x.text} ${W.SLOTS[x.slot].when}, instead of ${W.SLOTS[x.slot].base}.`)}</p></div>
      <div class="tb-b"><button class="quiet arrow" data-t="prev" aria-label="Previous effect">‹</button><button class="quiet" data-t="again">Watch again</button><button class="quiet arrow" data-t="next" aria-label="Next effect">›</button>${own ? `<button class="gold" data-t="wear" ${std && on ? 'disabled' : ''}>${std ? on ? 'In use' : 'Use the default' : on ? 'Back to default' : 'Use it'}</button>` : `<button class="gold" data-t="coins" ${P.coins >= c.price ? '' : 'disabled'} aria-label="Buy for ${num(c.price)} credits">Buy <span class="cost">${CASH}${num(c.price)}</span></button><button class="gold" data-t="vision" ${P.vision >= c.vision ? '' : 'disabled'} aria-label="Buy for ${num(c.vision)} Vision coins">Buy ${cost(c.vision)}</button>`}<button class="quiet" data-t="close">Close</button></div>
      ${own ? '' : `<p class="tb-have">You have <span class="cost">${CASH}${num(P.coins)}</span>${cost(P.vision)}</p>`}`;
  };
  const ACT = {
    close, again: play,
    prev() { id = all[(all.indexOf(id) + all.length - 1) % all.length]; fill(); play(); }, next() { id = all[(all.indexOf(id) + 1) % all.length]; fill(); play(); },
    wear() { const s = effectOf(id).slot, on = isWorn(id); if (stdOf(id) && on) return; putOn(on || stdOf(id) ? `std-${s}` : id); fill(on || stdOf(id) ? `${W.SLOTS[s].base} is back.` : 'In use from your next match.'); },
    coins: () => buy('coins', W.effectPrice(id).price), vision: () => buy('vision', W.effectPrice(id).vision),
  };
  const buy = (purse, n) => { if (P[purse] < n || P.effects.includes(id)) return; P[purse] -= n; P.effects.push(id); P.fx = { ...P.fx, [W.EFFECTS[id].slot]: id }; save(); TrinitySound?.play('paid'); fill('It is yours, and in use from your next match.'); };
  const focus = t => (bar.querySelector(`[data-t=${t}]:not(:disabled)`) || bar.querySelector('[data-t=wear], [data-t=again]'))?.focus({ preventScroll: true });
  bar.addEventListener('click', e => { const t = e.target.closest('button')?.dataset.t; if (!t) return; ACT[t](); if (t !== 'close') focus(t); });
  const keys = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'ArrowLeft') { ACT.prev(); focus('prev'); } else if (e.key === 'ArrowRight') { ACT.next(); focus('next'); } else if (e.key === 'Tab') { const l = [...bar.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); } };
  addEventListener('keydown', keys, true); fill(); focus('again'); play();
}

/* ---------- collection ---------- */
let coll = 'augments';
const COLL = { augments: 'Augments', effects: 'Effects', tokens: 'Turn tokens', titles: 'Titles', boards: 'Playboards' };
const tokenPic = (id, side = '') => id ? `<i class="tk ${side}" style="background-image:url(art/token-${id}.webp)"></i>` : `<svg class="tk ${side}" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48" fill="#d9ae62"/><circle r="45" fill="#211d1c"/><g fill="${side ? '#ef6d72' : '#9bd15f'}" ${side ? 'transform="scale(-1 1)"' : ''}>${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M-22.600-22.600A32 32 0 0 1 17-27.100L20-33 32-18 13-14.500 14.300-20.300A24 24 0 0 0-17-17Z"/>`).join('')}</g></svg>`;
const titleItem = (name, how, open, at, sale) => `<button class="tt ${P.title === name ? 'on' : ''} ${open ? '' : 'shut'}" data-do="${sale && !open ? 'vision:title' : 'title'}:${esc(name)}" aria-pressed="${P.title === name}" ${open || sale ? '' : 'disabled'}><b>${esc(name)}</b><small>${how}</small>${at || ''}${open ? '' : ico('lock', 'lk')}</button>`;
function collBody() {
  if (coll === 'tokens') return `<h3>Turn tokens<small>The coin in the middle of the table. Green runs clockwise, red the other way. New ones come from the Premium Box and the battle pass, or cost Vision coins</small></h3><div class="shelf tokens">${[null, ...Object.keys(W.TOKENS)].map(id => { const open = !id || P.tokens.includes(id), on = P.token === id, pass = id === 'credit'; return `<button class="item token ${on ? 'on' : ''} ${open ? '' : 'shut'}" ${!open && pass ? 'data-go="pass"' : `data-do="${open ? 'token' : 'vision:token'}:${id || ''}"`} aria-pressed="${on}"><span class="pair">${tokenPic(id, 'back')}${tokenPic(id)}</span><span>${id ? W.TOKENS[id] : 'Standard'}</span>${open ? '' : (pass ? '<small>Battle pass</small>' : cost(W.VISION.price.token)) + ico('lock', 'lk')}</button>`; }).join('')}</div>`;
  if (coll === 'titles') return `<h3>Earned by playing<small>${TITLES.filter(done).length} of ${TITLES.length}</small></h3><div class="titles">${TITLES.map(d => titleItem(d[0], d[1], done(d), done(d) ? '' : `<span>${meter(d[3](), d[2])}${num(Math.min(d[2], d[3]()))} / ${num(d[2])}</span>`)).join('')}</div>
    <h3>From the battle pass<small>${W.PASS_TITLES.filter(t => P.titles.includes(t)).length} of ${W.PASS_TITLES.length}</small></h3><div class="titles">${W.PASS_TITLES.map(t => titleItem(t, P.titles.includes(t) ? 'Yours' : `Tier ${W.PASS.tiers.findIndex(x => x[1] === t) + 1}`, P.titles.includes(t), '')).join('')}</div>
    <h3>From the shop<small>${W.SOLD_TITLES.filter(t => P.titles.includes(t)).length} of ${W.SOLD_TITLES.length}</small></h3><div class="titles">${W.SOLD_TITLES.map(t => titleItem(t, P.titles.includes(t) ? 'Yours' : `Premium Box or ${cost(W.VISION.price.title)}`, P.titles.includes(t), '', true)).join('')}</div>`;
  if (coll === 'effects') return `<p class="none">${P.effects.length} of ${Object.keys(W.EFFECTS).length} effects are yours. The others are in the shop. You can go back to the default whenever you like.</p>${effectList()}`;
  if (coll === 'boards') return `<h3>Playboards<small>Your table wears the one you choose</small></h3><div class="boards">${Object.keys(W.BOARDS).map(boardItem).join('')}</div>`;
  return W.RARITY.map(r => { const list = W.ALL.filter(a => a.rarity === r); return `<h3 class="${r}">${r[0].toUpperCase() + r.slice(1)}<small>${list.filter(a => P.augs[a.id]).length} of ${list.length}</small></h3><div class="augs">${list.map(a => { const n = P.augs[a.id]; return n ? `<button class="aug" data-do="look:${a.id}" aria-label="${a.name}, ${n}"><img src="art/aug-${a.id}.webp" alt="" loading="lazy">${n > 1 ? `<em>${n}</em>` : ''}</button>` : `<button class="aug none-yet ${r} ${P.vision >= W.VISION.craft[r] ? 'can' : ''}" data-do="look:${a.id}" aria-label="${a.name}, not found yet. Crafting costs ${W.VISION.craft[r]} Vision coins"><b>${a.name}</b>${ico('hidden')}${giftLevel(a.id) > 1 && P.gifts < giftLevel(a.id) ? `<small>Free at level ${giftLevel(a.id)}</small>` : ''}${cost(W.VISION.craft[r])}</button>`; }).join('')}</div>`; }).join('');
}
/* Above the augments: what you have, and what your spare copies would give. */
function purse() {
  const s = W.spares(P.augs);
  return `<div class="purse"><span>${VC}<b>${num(P.vision)}</b> Vision coins</span><p>${s.n ? `You have ${s.n} spare ${s.n === 1 ? 'copy' : 'copies'}. Click a card to disenchant its copies, or a missing one to craft it.` : 'Copies you do not need can be disenchanted into Vision coins. Click a missing card to craft it.'}</p>${s.n ? `<button class="pill melt" data-do="melt:all">Disenchant all spares${cost(s.worth)}</button>` : ''}<button class="pill" data-do="wares:vision">Vision shop</button></div>`;
}
const collectionTab = () => `<div class="tab own"><div class="switch" role="group" aria-label="Collection">${Object.entries(COLL).map(([id, t]) => `<button data-do="coll:${id}" aria-pressed="${id === coll}">${t}</button>`).join('')}<button data-go="cards">Game cards</button></div>
  ${coll === 'augments' ? `<p class="none">${Object.keys(P.augs).length} of ${W.ALL.length} augments found. In Mayhem you choose only from these. In ARAM everyone gets any of them.${level().n < LAST ? ` You get two free green augments at each of the levels 2 to ${LAST}.` : ''}</p>${purse()}` : ''}${collBody()}</div>`;

/* ---------- packs waiting to be opened ---------- */
function drawPacks() {
  const have = Object.keys(PACKS).filter(k => P.stock[k]), what = { pack: '5 augments', box: '9 Augment Packs, 45 augments', premium: '10 augments, gifts and surprises' };
  return hub('packs', `<div class="main"><h1 class="title">Your packs</h1>${have.length ? `<p class="trial">${waiting() === 1 ? 'One is' : `${waiting()} are`} waiting to be opened.</p><div class="stock">${have.map(k => `<section class="cut">${P.stock[k] > 1 ? `<em>${P.stock[k]}</em>` : ''}<div class="pile">${Array.from({ length: Math.min(4, P.stock[k]) }, (_, i) => `<img src="art/shop-${k}.webp" alt="" style="--i:${i}">`).join('')}</div><h2>${PACKS[k]}${P.stock[k] > 1 ? `<b>${P.stock[k]} ×</b>` : ''}</h2><p>${what[k]}</p><button class="gold" data-do="unpack:${k}">Open one</button></section>`).join('')}</div>` : `<div class="nopacks">${ico('pack')}<p>There is nothing to open right now. Packs from your battle pass and from Premium Boxes wait for you here.</p><div class="row"><button class="pill" data-go="pass">Battle pass</button><button class="pill" data-go="shop">Shop</button></div></div>`}</div>`);
}

/* ---------- battle pass ---------- */
const PACKS = { pack: 'Augment Pack', box: 'Augment Box', premium: 'Premium Box' };
let chosen = 0, said = '';      // the tier that is shown large, and what claiming it gave
const passNow = () => W.passAt(P.pass.xp), had = n => P.pass.got.includes(n);
const ready = () => { const t = passNow().tier; return W.PASS.tiers.map((_, i) => i + 1).filter(n => n <= t && !had(n)); };
const waiting = () => Object.values(P.stock).reduce((a, b) => a + b, 0);
/* What you can wear: do you have it, is it on, and how to put it on and take it off. */
const WEAR = {
  token: { has: v => P.tokens.includes(v), on: v => P.token === v, put: v => { P.token = v; }, off: () => { P.token = null; }, add: v => P.tokens.push(v) },
  title: { has: v => P.titles.includes(v), on: v => P.title === v, put: v => { P.title = v; }, off: () => { P.title = null; }, add: v => P.titles.push(v) },
  portrait: { has: v => P.portraits.includes(v), on: v => P.photo === v, put: v => { P.photo = v; }, off: () => { P.photo = plain(P.photo); }, add: v => P.portraits.push(v) },
  bg: { has: v => P.bgs.includes(v), on: v => P.bg === v, put: v => { P.bg = v; }, off: () => { P.bg = 'prism'; }, add: v => P.bgs.push(v) },
  board: { has: v => P.boards.includes(v), on: v => P.board === v, put: v => { P.board = v; }, off: () => { P.board = 'obsidian'; }, add: v => P.boards.push(v) },
  effect: { has: v => P.effects.includes(v), on: v => isWorn(v), put: v => putOn(v), off: v => putOn(`std-${W.EFFECTS[v].slot}`), add: v => P.effects.push(v) },
};
const KIND = { pack: 'Pack', box: 'Box', premium: 'Box', credit: 'Credits', xp: 'XP boost', token: 'Turn token', title: 'Title', portrait: 'Hero portrait', bg: 'Profile background', board: 'Playboard', effect: 'Animation' };
const XPS = '<span class="xps"><svg viewBox="0 0 60 64" aria-hidden="true"><path d="M30 2 56 24V36L30 14 4 36V24ZM30 24 56 46V58L30 36 4 58V46Z"/></svg><b>XP</b></span>';
function reward(n) {
  const [k, v] = W.PASS.tiers[n - 1], own = `You have it already, so you get ${num(W.PASS.instead)} credits instead.`;
  const r = { pack: () => [PACKS.pack, '5 augments. You open it when you like.'], box: () => [PACKS.box, '9 Augment Packs, 45 augments.'], premium: () => [PACKS.premium, '10 augments, a hero portrait, a title, a turn token, 2 animations and 2 surprises.'],
    credit: () => [`${num(v)} credits`, 'For playboards in the shop.'], xp: () => ['XP boost', `50% more XP in your next ${v} matches.`],
    token: () => [`${W.TOKENS[v]} turn token`, v === 'credit' ? 'The credit coin itself in the middle of the table. Only from this battle pass.' : 'The coin in the middle of the table.'], title: () => [v, 'A title for your player card. Only from this battle pass.'],
    portrait: () => [photoName(v), 'A hero portrait for your profile and the table.'], bg: () => ['Gilded background', 'The citadel, engraved in gold, behind your portrait on your profile. Only from this battle pass.'], board: () => [W.BOARDS[v].name, 'A playboard in gold. The last reward, and only from this battle pass.'], effect: () => [W.EFFECTS[v].name, W.EFFECTS[v].text] }[k]();
  return { n, k, v, name: r[0], text: !had(n) && WEAR[k]?.has(v) ? own : r[1] };
}
function rewardPic({ k, v }, big) {
  if (PACKS[k]) return `<img class="rp ware-pic" src="art/shop-${k}.webp" alt="" loading="lazy">`;
  if (k === 'credit') return big ? `<span class="rp fan">${'<img src="art/bill-back.webp" alt="">'.repeat(v >= 500 ? 3 : 1)}<img src="art/bill.webp" alt=""><img class="coin1" src="art/credit.webp" alt=""></span>` : '<img class="rp note1" src="art/bill.webp" alt="" loading="lazy">';
  if (k === 'xp') return XPS;
  if (k === 'vision') return `<span class="rp seer">${VC}</span>`;
  if (k === 'effect') return `<img class="rp lootfx" src="art/fx-${v}.webp" alt="">`;
  if (k === 'token') return `<span class="rp pair">${tokenPic(v, 'back')}${tokenPic(v)}</span>`;
  if (k === 'title') return `<span class="rp tname">${ico('laurel')}${big ? `<b>${esc(v)}</b>` : ''}</span>`;
  if (k === 'portrait') return `<span class="rp hero">${face(v, big ? P.border : null)}</span>`;
  return `<img class="rp wide1" src="art/${k}-${v}.webp" alt="" loading="lazy">`;
}
/* What a piece of loot is, and its name. */
const lootText = ({ k, v }) => k === 'effect' ? [W.SLOTS[W.EFFECTS[v].slot].name, W.EFFECTS[v].name] : k === 'vision' ? ['Vision coins', num(v)] : k === 'credit' ? ['Credits', num(v)] : k === 'xp' ? ['XP boost', `${v} matches`] : k === 'pack' ? ['To open when you like', PACKS.pack] : k === 'token' ? ['Turn token', W.TOKENS[v]] : k === 'title' ? ['Title', v] : k === 'portrait' ? ['Hero portrait', photoName(v)] : ['Playboard', W.BOARDS[v].name];
const tileText = ({ k, v }) => k === 'credit' ? num(v) : k === 'xp' ? `${v} matches` : k === 'pack' ? 'Pack' : KIND[k];
function drawPass() {
  const at = passNow(), due = ready(), n = chosen ||= due[0] || Math.min(W.PASS.tiers.length, at.tier + (at.done ? 0 : 1)), r = reward(n), mine = had(n), open = n <= at.tier, wear = WEAR[r.k], on = mine && wear?.on(r.v), stock = waiting();
  const togo = (n - 1) * W.PASS.step - P.pass.xp;
  const act = !open ? `<p class="togo">${ico('lock')}${num(togo)} XP to go</p>` : !mine ? `<button class="claim" data-do="claim:${n}">Claim</button>`
    : wear ? `<button class="toggle" role="switch" aria-checked="${!!on}" data-do="wear:${n}"><i></i><span>${on ? 'In use' : 'Use it'}</span></button>` : PACKS[r.k] && P.stock[r.k] ? `<button class="claim" data-do="unpack:${r.k}">Open it</button>` : `<p class="togo">${ico('check')}Claimed</p>`;
  return hub('pass', `<div class="bp-back"></div><div class="bp">
  <div class="bp-head"><p class="season">Battle pass<i></i>Season ${W.PASS.season}</p><h1>${W.PASS.name}</h1><p class="motto">${W.PASS.line}</p></div>
  <section class="bp-at"><div class="bp-tier">${M.symbol('', 1)}<span><small>Tier</small><b>${at.tier}</b></span></div>
    <div class="bp-bar"><i class="meter"><i style="width:${pct(at.at / at.of)}"></i></i><small>${at.done ? 'You have reached the last tier' : `${num(at.at)} / ${num(at.of)} XP to tier ${at.tier + 1}`}</small></div>
    ${P.pass.boost ? `<p class="boost">${ico('pass')}50% more XP in your next ${P.pass.boost === 1 ? 'match' : P.pass.boost + ' matches'}</p>` : ''}
    <div class="bp-acts">${stock ? `<button class="pill" data-do="unpack:any">Open packs<b>${stock}</b></button>` : ''}<button class="pill" data-go="xp">How to earn XP</button><button class="pill" data-go="quests">Quests</button></div></section>
  <div class="bp-show" aria-live="polite"><svg class="sun" viewBox="-200 -200 400 400" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<path transform="rotate(${i * 10})" d="M0-${i % 3 ? 98 : 88}V-${i % 3 ? i % 3 === 1 ? 150 : 162 : 196}"/>`).join('')}<circle r="82"/><circle r="76"/></svg>${rewardPic(r, true)}</div>
  <section class="bp-info"><p class="season">Tier ${n}<i></i>${KIND[r.k]}</p><h2>${esc(r.name)}</h2><p>${said || r.text}</p><div class="bp-take">${act}${due.length ? `<button class="pill all" data-do="claim:all">Claim all<b>${due.length}</b></button>` : ''}</div></section>
  <div class="bp-road" tabindex="-1"><ol>${W.PASS.tiers.map((_, i) => { const x = reward(i + 1), ok = x.n <= at.tier, g = had(x.n), star = x.n % 10 === 0 || x.n === 1; return `<li class="${star ? 'star' : ''} ${ok ? 'open' : ''} ${g ? 'got' : ''} ${x.n === n ? 'on' : ''}" style="--at:${x.n < at.tier ? 1 : x.n === at.tier ? at.done ? 1 : (at.at / at.of).toFixed(3) : 0}"><b class="no">${x.n}</b><i class="way"></i><button data-do="tier:${x.n}" aria-pressed="${x.n === n}" aria-label="Tier ${x.n}: ${esc(x.name)}${g ? ', claimed' : ok ? ', ready to claim' : ''}">${rewardPic(x)}<span>${tileText(x)}</span>${g ? `<em class="ok">${ico('check')}</em>` : ok ? '<em>Claim</em>' : ''}</button></li>`; }).join('')}</ol></div></div>`, 'passpage');
}
/* Puts the chosen tier in the middle of the road. */
function roadTo(smooth) { const road = $('home').querySelector('.bp-road'), li = road?.querySelector('li.on'); if (li) road.scrollTo({ left: li.offsetLeft - (road.clientWidth - li.offsetWidth) / 2, behavior: smooth && !calm.matches ? 'smooth' : 'instant' }); }
/* Hands out one tier. Returns what it was. */
function claim(n) {
  if (n > passNow().tier || had(n)) return null;
  const r = reward(n), wear = WEAR[r.k]; let note = '';
  P.pass.got.push(n);
  if (r.k === 'credit') P.coins += r.v; else if (r.k === 'xp') P.pass.boost += r.v; else if (PACKS[r.k]) P.stock[r.k] = (P.stock[r.k] || 0) + 1;
  else if (wear.has(r.v)) { P.coins += W.PASS.instead; note = `You had this one, so you got ${num(W.PASS.instead)} credits.`; } else wear.add(r.v);
  save();
  return { ...r, note };
}

/* ---------- quests and challenges ---------- */
const pays = q => `<span class="pays">${q.xp ? `<span class="cost xp1">+${num(q.xp)} XP</span>` : ''}${q.vision ? cost(q.vision) : ''}${q.coins ? `<span class="cost">${CASH}${num(q.coins)}</span>` : ''}</span>`;
/* XP outside a match: for the level and for the battle pass alike. Returns what the levels brought. */
function earn(xp) {
  const was = level().n, tierWas = passNow().tier; P.xp += xp; P.pass.xp += xp;
  const news = [], l = level().n, t = passNow().tier; if (l > was) news.push(`Level ${l}`, ...opened(was, l));
  const free = gifts(); if (free.length) news.push(`Free augments: ${free.map(id => W.ALL.find(a => a.id === id).name).join(', ')}`);
  if (picks() > 0 && Math.floor(l / 20) > Math.floor(was / 20)) news.push('Choose a banner in your profile');
  if (t > tierWas) news.push(`Battle pass tier ${t}`);
  return news;
}
function drawQuests() {
  const line = q => `<div class="qline ${q.done ? 'done' : ''} ${q.paid ? 'paid' : ''}"><i class="box">${q.done ? ico('check') : ''}</i><span>${q.text}${meter(q.at, q.of)}</span><small>${num(q.at)} / ${num(q.of)}</small>${pays(q)}</div>`;
  const due = unpaid(), d = new Date(), left = 7 - (d.getDay() + 6) % 7;
  return hub('quests', `<div class="main questpage"><div class="qhead"><h1 class="title">Quests</h1>${due.length ? `<button class="claim" data-go="claim">Claim ${due.length === 1 ? 'your reward' : `all ${due.length} rewards`}</button>` : ''}</div>
  <div class="qtwo"><section class="cut"><h2>${ico('clip')}Today<b>New ones tomorrow</b></h2>${quests().map(line).join('')}</section><section class="cut"><h2>${ico('clock')}This week<b>${left === 1 ? 'Last day' : `${left} days left`}</b></h2>${weekly().map(line).join('')}</section></div>
  <h3>Challenges<small>Three steps each, over all you ever play. The XP counts for your level and the battle pass</small></h3>
  <div class="chal">${challenges().sort((a, b) => b.done - a.done || a.all - b.all).map(c => `<section class="cut ${c.done ? 'done' : ''} ${c.all ? 'all3' : ''}"><i class="cic">${ico(c.icon)}</i><div><h2>${c.name}<span class="pips3" aria-label="${c.all ? 3 : c.step} of 3 steps">${[0, 1, 2].map(i => `<i class="${c.all || i < c.step ? 'won' : ''}"></i>`).join('')}</span></h2><p>${c.text(c.of)}</p>${c.all ? `<p class="fin">${ico('check')}All three steps done</p>` : `<span class="cbar">${meter(c.now, c.of)}<small>${num(c.now)} / ${num(c.of)}</small></span>${pays(c)}`}</div></section>`).join('')}</div></div>`);
}
const PAGES = { pass: drawPass, quests: drawQuests, home: drawHome, profile: drawProfile, tournament: drawTournament, bracket: drawBracket, cupgames: drawCupGames, prizes: drawPrizes, cuprules: drawCupRules, leaders: drawLeaders, shop: drawShop, packs: drawPacks };

function show(to) { const own = to === 'collection'; page = own ? 'profile' : to; if (to === 'pass') { chosen = 0; said = ''; } if (own || to === 'profile') tab = own ? to : 'overview'; $('home').scrollTop = 0; draw(); if (!calm.matches) $('home').firstChild.animate([{ opacity: 0 }, { opacity: 1 }], 220); if (to === 'pass') roadTo(); }

/* ---------- small windows ---------- */
/* Sparks of light from one place to another, inside the window that is open: spare copies that melt into coins, and coins that become a card. */
function motes(a, z, n, colour, spread = 1) {
  if (calm.matches) return;
  const host = $('sheet');
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'), x = a.x + a.width * (.5 + (Math.random() - .5) * spread), y = a.y + a.height * (.5 + (Math.random() - .5) * spread), tx = z.x + z.width * (.5 + (Math.random() - .5) * (1 - spread)), ty = z.y + z.height * (.5 + (Math.random() - .5) * (1 - spread)), size = 3 + Math.random() * 7;
    e.className = 'mote'; e.style.cssText = `width:${size}px;height:${size}px;--g:${colour}`; host.append(e);
    const at = (px, py, s) => `translate(${px}px,${py}px) scale(${s})`;
    e.animate([{ transform: at(x, y, 0), opacity: 0 }, { transform: at(x + (Math.random() - .5) * 90, y - Math.random() * 60, 1), opacity: 1, offset: .35 }, { transform: at(tx, ty, .5), opacity: .9 }], { duration: 760 + Math.random() * 340, delay: i * 9, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' }).onfinish = () => e.remove();
  }
}
const GLOWS = { green: '#7dff9a', blue: '#7cc4ff', red: '#ff7a5e' };
/* The number in the window runs to what you have now. */
function runTo(from, delay = 0) {
  const b = $('sheet-body').querySelector('.have b'); if (!b) return;
  if (calm.matches) { b.textContent = num(P.vision); return; }
  const t0 = performance.now(), to = P.vision; b.textContent = num(from);
  (function tick() { const u = Math.max(0, Math.min(1, (performance.now() - t0 - delay) / 600)); b.textContent = num(from + (to - from) * u); if (u < 1 && b.isConnected) requestAnimationFrame(tick); })();
}
const have = () => `<p class="have">${VC}<b>${num(P.vision)}</b> Vision coins</p>`;
const missing = n => `You need ${num(n - P.vision)} more Vision coins. Spare augments, weekly quests and challenges give them.`;
function sheet(title, body) { $('sheet-title').textContent = title; $('sheet-body').innerHTML = body; if (!$('sheet').open) $('sheet').showModal(); $('sheet').scrollTop = 0; }
const soon = (title, text) => sheet(title, `<p>${text}</p>`);
/* The window under Gamemodes: how it is played, modifiers on or off, and below that the modes, or a look at the modifiers there are. */
let peek = 'modes';
function modesBody() {
  const tile = (img, name, text, more = '', cls = '') => `<${more ? 'button' : 'div'} class="mode ${cls}" ${more}><img src="art/${img}.webp" alt=""><span><b>${name}</b><small>${text}</small></span>${cls === 'on' ? ico('check') : ''}</${more ? 'button' : 'div'}>`;
  const list = peek === 'mods' ? Object.entries(Trinity.MODIFIERS).map(([id, m]) => tile('mod-' + id, m.name, m.text, '', 'modi')).join('')
    : aram ? tile('mode-back', 'Random game mode', 'Random augments. A new game mode is drawn for every game.', '', 'on')
    : Object.entries(Trinity.MODES).map(([id, m]) => !modeOpen(id) ? `<div class="mode shut" aria-disabled="true"><img src="art/mode-${id}.webp" alt=""><span><b>${m.name}</b><small>${m.text}</small></span><em>${ico('lock')}Level ${OPENS[id]}</em></div>` : tile(id === 'classic' ? 'mode-back' : 'mode-' + id, m.name, m.text, `data-mode="${id}" aria-pressed="${id === mode}"`, id === mode ? 'on' : '')).join('');
  return `${twoWay()}<p class="two-text">${PLAY[modifier()][1]}</p>
  ${Net.party && !Net.lead ? '' : `<button type="button" class="modswitch" role="switch" data-modson="${!modsOn}" aria-checked="${modsActive()}" ${reached(MODS_AT) ? '' : 'disabled'}><span><b>Modifiers</b><small>A wheel spins at the start of each game: 0 to 5 random modifiers.</small></span>${reached(MODS_AT) ? '<i></i>' : `<em>${ico('lock')}Level ${MODS_AT}</em>`}</button>`}
  <div class="peek" role="group" aria-label="What to show">${[['modes', 'Mode'], ['mods', 'Modifiers']].map(([id, t]) => `<button type="button" data-peek="${id}" aria-pressed="${id === peek}">${t}</button>`).join('')}</div>${list}`;
}
const GO = {
  home() { show('home'); }, pass() { show('pass'); }, quests() { show('quests'); },
  xp() { sheet('How to earn XP', `<ul class="rulelist"><li>Time at the table: ${W.XP.minute} XP a minute, for up to ${W.XP.most} minutes a match. If nothing happens for more than a minute, the rest of that wait does not count.</li><li>Your place: ${W.XP.beaten} XP for every player you finish ahead of, and ${W.XP.win} more for a win.</li><li>Winning with all four 6s: ${num(W.FEATS.sixes.xp)} XP and ${W.FEATS.sixes.points} rank points extra.</li><li>Eliminations: ${W.FEATS.felled.xp} XP and ${W.FEATS.felled.points} rank points for every player you eliminate yourself. Eliminate everyone at a table of three or more, and you get ${num(W.FEATS.all.xp)} XP and ${W.FEATS.all.points} rank points on top.</li><li>Mayhem: ${num(W.XP.set)} XP extra when you win two games and take the set.</li><li>Weekly quests and challenges give the most, up to ${num(W.STEPS[2].xp)} XP at once.</li><li>Death Grip: ${W.GRIP.xp} XP and ${W.GRIP.coins} credits for every player you bring back. If you eliminated them yourself, ${W.GRIP.points} rank points as well.</li><li>An XP boost from the battle pass adds 50% to a match.</li></ul><p>All XP counts for both your level and the battle pass. A new tier opens every ${num(W.PASS.step)} XP.</p>`); }, profile() { show('profile'); }, looks() { show('profile'); tab = 'looks'; draw(); },
  play() { if (partyStop()) return; match = false; trial = null; TrinityHome.onplay(); }, trial() { trialSheet(); },
  trystart() { if (aloneOnly()) return; store.set('trying', trying); match = false; trial = { ids: [...trying.ids], foes: trying.foes, mode: trying.mode, mods: [...trying.mods] }; $('sheet').close(); TrinityHome.onplay(SEATS.slice(0, trying.n).map(name => ({ name, level: 'medium' }))); }, setup() { TrinityHome.onsetup(); }, modes() { if (!leads()) return soon('The leader chooses', `${esc(leader())} picks the game mode for everyone in the party.`); if (!$('sheet').open) peek = 'modes'; sheet('Gamemodes', modesBody()); },
  collection() { show('collection'); }, packs() { show('packs'); }, vision() { DO.coll('augments'); }, cards() { TrinityHome.oncards(); }, tournament() { show('tournament'); }, leaders() { show('leaders'); },
  register() { P.cup = { stage: 0, state: 'in', places: [] }; save(); TrinitySound?.play('laurels'); draw(); },
  cup() { if (aloneOnly()) return; const s = W.STAGES[P.cup.stage]; match = true; trial = null; TrinityHome.onplay(s.foes.map((level, i) => ({ name: W.RIVALS[P.cup.stage][i], level }))); },
  backdrop() { sheet('Background', `<p>It lies behind your portrait on your profile.</p><div class="bgs">${Object.entries(BGS).map(([id, t]) => `<button type="button" data-do="bg:${id}" aria-pressed="${P.bg === id}" class="${P.bg === id ? 'on' : ''} ${bgOpen(id) ? '' : 'shut'}" aria-label="${t}${bgOpen(id) ? '' : ', from the battle pass'}"><img src="art/bg-${id}.webp" alt=""><span>${t}${bgOpen(id) ? '' : '<small>Battle pass</small>'}</span></button>`).join('')}</div>`); },
  bracket() { show('bracket'); }, cupgames() { show('cupgames'); }, prizes() { show('prizes'); }, cuprules() { show('cuprules'); }, friends() { if (Net.on) { if (!Net.party) Net.join(); } else { party.on = true; keepParty(); } show('home'); $('home').querySelector('.party').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); },
  invite() {
    if (Net.party) { const link = Net.link(), near = /^(localhost|127\.|\[::1\])/.test(location.host); return sheet('Invite a friend', `<div class="invite"><p>Send this link. Whoever opens it joins your party.</p><div class="i-row"><input id="i-link" readonly value="${esc(link)}" aria-label="Link to your party"><button class="gold" type="button" data-do="partycopy:1">Copy link</button></div><p>Or tell them the code. They press Friends, then Enter code.</p><output class="i-code" aria-label="Code">${esc(Net.party.code)}</output>${near ? '<p class="i-near">This is a test on this computer. The link works in other windows here, not on other computers yet.</p>' : ''}</div>`); }
    soon('Invite a friend', 'Soon you can send a friend a link here, and they join your party from their own computer or phone. Online play is not open yet, so nobody can join for now.'); },
  entercode() { sheet('Join a friend', '<form class="invite code-in"><p>Type the code of their party.</p><div class="i-row"><input id="i-code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Code" placeholder="ABCDE"><button class="gold" type="submit">Join</button></div></form>'); $('i-code').focus(); $('sheet-body').querySelector('form').onsubmit = e => { e.preventDefault(); const code = $('i-code').value.replace(/[^a-z0-9]/gi, '').toUpperCase(); if (code.length !== 5) return $('i-code').focus(); if (Net.party) Net.leave(); Net.join(code); $('sheet').close(); show('home'); }; }, shop() { show('shop'); }, mail() { soon('Mail', 'No messages.'); },
  redeem() { if (TrinityAccount.on) TrinityAccount.open('redeem'); else soon('Redeem a code', 'Codes are redeemed on trinitycardgame.no, where your account is.'); },
  notes() { P.unread = 0; save(); draw(); sheet('Notifications', P.notes.length ? `<ul class="notes">${P.notes.map(n => `<li><span>${esc(n.text)}</span><small>${ago(n.t)}</small></li>`).join('')}</ul>` : '<p>Nothing yet. What you earn is listed here.</p>'); },
  news() { const n = NEWS[slide]; n.act ? GO[n.act]() : soon(n.head, n.text); },
  ranked() { sheet('Ranked', ladder()); },
  claim() {
    const due = unpaid();
    if (!due.length) return;
    if (due.length) TrinitySound?.play('coins', {}, 600);
    const from = P.coins, sum = { xp: 0, vision: 0, coins: 0 };
    for (const q of due) { for (const k in sum) sum[k] += q[k] || 0; if (q.kind === 'won') P.won.push(q.id + q.step); else (q.kind === 'day' ? P.quests : P.week).paid.push(q.id); }
    P.coins += sum.coins; P.vision += sum.vision; const news = earn(sum.xp); news.forEach(tell); save(); draw();
    if (sum.xp || page !== 'home') {      // more than a few credits: shown in a window of its own
      sheet(due.length === 1 ? 'Reward' : `${due.length} rewards`, `<div class="spoils">${sum.xp ? `<div>${XPS}<b>+${num(sum.xp)}</b><small>XP</small></div>` : ''}${sum.vision ? `<div>${VC}<b>+${num(sum.vision)}</b><small>Vision coins</small></div>` : ''}${sum.coins ? `<div><img src="art/credit.webp" alt=""><b>+${num(sum.coins)}</b><small>Credits</small></div>` : ''}</div><ul class="rulelist">${due.map(q => `<li>${q.kind === 'won' ? `${q.name}: ${q.text(q.of)}` : q.text}</li>`).join('')}</ul>${news.length ? `<p class="mid"><b>${news.map(esc).join('. ')}.</b></p>` : ''}<div class="row mid"><button class="gold" type="button" id="sure">Done</button>${ready().length ? '<button class="quiet" type="button" data-go="pass">Battle pass</button>' : ''}</div>`);
      $('sure').onclick = () => $('sheet').close(); TrinitySound?.play('reveal'); return;
    }
    const b = $('home').querySelector('.money b'), t0 = performance.now();
    if (calm.matches) return;
    const c = $('home').querySelector('.prize').getBoundingClientRect(), z = b.getBoundingClientRect();
    for (let i = 0; i < 12; i++) { const e = document.createElement('i'); e.className = 'cash fly'; $('home').append(e); const x = c.x + c.width * (.1 + Math.random() * .3), y = c.y + c.height * Math.random(); e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + Math.random() * 80 - 40}px,${y - 50 - Math.random() * 50}px)`, opacity: 1, offset: .35 }, { transform: `translate(${z.x}px,${z.y}px) scale(.7)`, opacity: 1 }], { duration: 800, delay: i * 45, easing: 'ease-in-out', fill: 'both' }).onfinish = () => e.remove(); }
    (function tick(now) { const u = Math.min(1, Math.max(0, (now - t0 - 600) / 700)); b.textContent = num(from + (P.coins - from) * u); if (u < 1 && b.isConnected) requestAnimationFrame(tick); })(t0);
  },
  rename() {
    const n = $('nick'); if (n.querySelector('input')) return;
    n.innerHTML = `<input id="nick-in" maxlength="16" aria-label="Your name" value="${esc(P.name)}">`;
    const i = $('nick-in'); let gone = false;
    const end = keep => { if (gone) return; gone = true; if (keep && i.value.trim()) { P.name = i.value.trim(); save(); } draw(); };
    i.focus(); i.select(); i.addEventListener('keydown', e => { if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); }); i.addEventListener('blur', () => end(true));
  },
};
/* Two clicks on a reward of the battle pass claim it. The row slides along after the first one, so what counts is where you clicked. */
let tapped = null;
function twice(what, e) {
  const last = tapped, now = performance.now(), tier = what.startsWith('tier:') && e.detail ? what.slice(5) : null;
  if (last && now - last.at < 480 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 24 && tier) {
    if (!last.done) { last.done = true; last.at = now; DO.claim(last.tier); }
    return true;
  }
  tapped = tier && { tier, at: now, x: e.clientX, y: e.clientY, done: false };
  return false;
}
const DO = {
  person(name) { person(name); }, everyone() { everyone = !everyone; draw(); $('home').querySelector('.leaders .more')?.focus({ preventScroll: true }); },
  stage(id) { theatre(id); },
  try(id) { const l = trying.ids, i = l.indexOf(id); if (i >= 0) l.splice(i, 1); else if (l.length < TRY) l.push(id); else { TrinitySound?.play('no'); return; } trialSheet(); $('sheet-body').querySelector(`.try-all [data-do="try:${id}"]`)?.focus({ preventScroll: true }); },
  tryset(s) { const [k, v] = s.split('='); trying[k] = k === 'n' ? +v : k === 'foes' ? v === 'true' : v; trialSheet(); $('sheet-body').querySelector(`[data-do="tryset:${s}"]`)?.focus({ preventScroll: true }); },
  puton(id) { if (!hasEffect(id)) return; putOn(id); draw(); $('home').querySelector(`[data-do="stage:${id}"]`)?.focus({ preventScroll: true }); },
  span(id) { span = id; draw(); },
  partylock(v) { if (!leads()) return; party.open = v === 'true'; keepParty(); if (Net.party) Net.set({ open: party.open }); draw(); $('home').querySelector(`[data-do="partylock:${v}"]`)?.focus({ preventScroll: true }); },
  partyout(i) { if (Net.party) return Net.kick(party.mates[i]?.id); party.mates.splice(+i, 1); draw(); }, partycopy() { const e = $('i-link'), done = () => Net.onsay('Link copied'); e.select(); if (navigator.clipboard) navigator.clipboard.writeText(e.value).then(done, () => { document.execCommand('copy'); done(); }); else { document.execCommand('copy'); done(); } },
  partyleave() { if (Net.on) return Net.leave(); Object.assign(party, { on: false, open: true, mates: [], lead: 0 }); keepParty(); draw(); },
  partyplay() { party.open = true; keepParty(); if (Net.party) Net.set({ open: true }); $('sheet').close(); GO.play(); },
  partyshow(s) { const n = parseInt(s) || 0; Object.assign(party, { on: n > 0, mates: sampleMates(n), lead: s.endsWith('m') ? 1 : 0 }); $('sheet').close(); show('home'); },
  tier(n) { if (page !== 'pass') show('pass'); chosen = +n; said = ''; draw(); roadTo(true); if (!calm.matches) $('home').querySelector('.bp-show .rp, .bp-show .xps')?.animate([{ opacity: 0, transform: 'translateY(10px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }); },
  claim(n) {
    if (n === 'all') {
      const got = ready().map(claim).filter(Boolean); if (!got.length) return;
      chosen = got[got.length - 1].n; said = ''; draw(); roadTo(false); claimed(got);
      return;
    }
    const r = claim(+n); if (!r) return;
    chosen = r.n; said = r.note || (WEAR[r.k] ? 'It is yours. Switch it on to use it.' : r.k === 'xp' ? r.text : 'It is yours.'); draw(); roadTo(true);
    TrinitySound?.play(r.k === 'credit' ? 'coins' : 'reveal');
    const box = $('home').querySelector('.bp-show'); if (box) approved(box, 'Claimed');
    if (r.k === 'credit' && !calm.matches) { const b = $('home').querySelector('.money b'), c = box.getBoundingClientRect(), z = b.getBoundingClientRect(); for (let i = 0; i < 14; i++) { const e = document.createElement('i'); e.className = 'cash fly'; $('home').append(e); const x = c.x + c.width * (.3 + Math.random() * .4), y = c.y + c.height * (.3 + Math.random() * .4); e.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 0 }, { transform: `translate(${x + Math.random() * 120 - 60}px,${y - 60 - Math.random() * 60}px)`, opacity: 1, offset: .35 }, { transform: `translate(${z.x}px,${z.y}px) scale(.7)`, opacity: 1 }], { duration: 850, delay: i * 40, easing: 'ease-in-out', fill: 'both' }).onfinish = () => e.remove(); } }
    $('home').querySelector('.bp-info .toggle, .bp-info .claim')?.focus({ preventScroll: true });
  },
  /* The switch of something you wear: on, or back to the standard. */
  wear(n) { const r = reward(+n), w = WEAR[r.k]; if (!w?.has(r.v)) return; if (w.on(r.v)) w.off(r.v); else w.put(r.v); said = ''; save(); draw(); TrinityHome.ondress(); $('home').querySelector('.toggle')?.focus({ preventScroll: true }); },
  unpack(id) { if (id === 'any') id = Object.keys(PACKS).find(k => P.stock[k]); if (id && P.stock[id]) openBox(id, true); },
  coll(id) { coll = id; if (page === 'profile' && tab === 'collection') { draw(); scrollUp(); } else show('collection'); },
  bg(id) { if (!bgOpen(id)) { $('sheet').close(); return DO.tier(W.PASS.tiers.findIndex(t => t[0] === 'bg' && t[1] === id) + 1); } P.bg = id; save(); draw(); $('sheet').querySelectorAll('.bgs button').forEach(b => { const on = b.dataset.do === 'bg:' + id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }, title(t) { if (!titleOpen(t)) return; P.title = P.title === t ? null : t; save(); draw(); },
  token(id) { if (id && !P.tokens.includes(id)) return; P.token = id || null; save(); draw(); TrinityHome.ondress(); },
  wares(id) { wares = id; if (page === 'shop') { draw(); scrollUp(); } else show('shop'); },
  /* One augment: its spare copies can be disenchanted, and a missing one crafted. */
  look(id) {
    const a = W.ALL.find(x => x.id === id), r = a.rarity, n = P.augs[id] || 0, give = W.VISION.gives[r], price = W.VISION.craft[r], lv = giftLevel(id);
    const card = `<div class="cardbox ${r}"><img class="bigaug ${n ? '' : 'raw'}" src="art/aug-${id}.webp" alt="${a.name}, ${r} augment">${n > 1 ? `<em>${n}</em>` : ''}</div>`;
    sheet(a.name, card + have() + (n
      ? n > 1 ? `<p class="mid">You have ${n} copies. One always stays, and the others give ${give} Vision coins each.</p><div class="row mid"><button class="gold" type="button" id="melt1">Disenchant 1 ${cost(give)}</button>${n > 2 ? `<button class="quiet" type="button" id="melt2">Disenchant all ${n - 1} ${cost(give * (n - 1))}</button>` : ''}</div>` : `<p class="mid">You have 1 copy. Extra copies can be disenchanted for ${give} Vision coins each.</p>`
      : `<p class="mid">Not in your collection yet.${lv > 1 && P.gifts < lv ? ` You get it free at level ${lv}.` : ''} ${P.vision >= price ? '' : missing(price)}</p><div class="row mid"><button class="gold" type="button" id="craft" ${P.vision >= price ? '' : 'disabled'}>Craft it ${cost(price)}</button></div>`));
    const melt = k => {
      if ((P.augs[id] || 0) - k < 1) return;
      const from = P.vision; P.augs[id] -= k; P.vision += k * give; save(); draw();
      const old = $('sheet-body').querySelector('.bigaug').getBoundingClientRect(); this.look(id);
      const box = $('sheet-body').querySelector('.cardbox'), to = $('sheet-body').querySelector('.have .vc').getBoundingClientRect();
      TrinitySound?.play('smoke', { ms: 700 }); TrinitySound?.play('coins', {}, 700);
      if (!calm.matches) for (let i = 0; i < Math.min(k, 4); i++) { const g = document.createElement('img'); g.className = 'bigaug ghost'; g.src = `art/aug-${id}.webp`; g.alt = ''; box.append(g); g.animate({ transform: ['none', `translate(${(i % 2 ? -1 : 1) * (30 + i * 14)}px,-26px) rotate(${(i % 2 ? -1 : 1) * (4 + i * 2)}deg)`], filter: ['brightness(1)', 'brightness(2.4) saturate(.4)'], opacity: [1, 1, 0], maskPosition: ['0 100%', '0 0%'] }, { duration: 820, delay: i * 120, easing: 'ease-in', fill: 'both' }).onfinish = () => g.remove(); }
      motes(old, to, Math.min(110, 34 + 24 * k), GLOWS[r]); runTo(from, 650);
      ($('melt1') || $('sheet-close')).focus({ preventScroll: true });
    };
    if ($('melt1')) $('melt1').onclick = () => melt(1);
    if ($('melt2')) $('melt2').onclick = () => melt(n - 1);
    if ($('craft')) $('craft').onclick = () => {
      if (P.vision < price || P.augs[id]) return;
      const from = P.vision; P.vision -= price; P.augs[id] = 1; save(); draw();
      const a0 = $('sheet-body').querySelector('.have .vc').getBoundingClientRect(); this.look(id);
      const img = $('sheet-body').querySelector('.bigaug'), box = img.parentNode;
      TrinitySound?.play('smoke', { ms: 600 }); TrinitySound?.play(r === 'green' ? 'added' : 'reveal', {}, 820);
      motes(a0, img.getBoundingClientRect(), { green: 60, blue: 90, red: 140 }[r], GLOWS[r], .1); runTo(from);
      if (!calm.matches) { img.animate({ filter: ['grayscale(1) brightness(.45)', 'grayscale(1) brightness(.6)', 'grayscale(0) brightness(2.6)', 'none'], scale: ['.96', '.97', '1.05', '1'], offset: [0, .5, .68, 1] }, { duration: 1500, easing: 'ease-out' }); const w = document.createElement('i'); w.className = 'forge'; box.append(w); w.animate({ opacity: [0, 0, .9, 0], scale: ['.7', '.8', '1.05', '1.35'], offset: [0, .5, .66, 1] }, { duration: 1500 }).onfinish = () => w.remove(); }
      $('sheet-close').focus({ preventScroll: true });
    };
  },
  /* All spare copies at once. */
  melt() {
    const s = W.spares(P.augs); if (!s.n) return;
    const some = Object.keys(P.augs).filter(id => P.augs[id] > 1).sort((a, b) => W.RARITY.indexOf(W.rarityOf(b)) - W.RARITY.indexOf(W.rarityOf(a))).slice(0, 7);
    sheet('Disenchant all spares', `<div class="heap">${some.map((id, i) => `<img src="art/aug-${id}.webp" alt="" style="--i:${i - (some.length - 1) / 2}">`).join('')}</div>${have()}<ul class="sums">${W.RARITY.filter(r => s[r]).map(r => `<li class="${r}"><b>${s[r]} ${r}</b><span>${s[r]} × ${W.VISION.gives[r]}</span>${cost(s[r] * W.VISION.gives[r])}</li>`).join('')}</ul><p class="mid">You keep one copy of every augment.</p><div class="row mid"><button class="gold" type="button" id="sure">Disenchant ${s.n} ${s.n === 1 ? 'copy' : 'copies'} ${cost(s.worth)}</button></div>`);
    $('sure').onclick = () => {
      const now = W.spares(P.augs), from = P.vision, to = $('sheet-body').querySelector('.have .vc').getBoundingClientRect(); if (!now.n) return;
      for (const id in P.augs) if (P.augs[id] > 1) P.augs[id] = 1;
      P.vision += now.worth; save(); draw();
      $('sheet-body').querySelectorAll('.heap img').forEach((e, i) => { const r = W.rarityOf(some[i]); motes(e.getBoundingClientRect(), to, 26, GLOWS[r]); if (calm.matches) e.style.opacity = 0; else e.animate({ filter: ['brightness(1)', 'brightness(2.6) saturate(.4)'], opacity: [1, 1, 0], maskPosition: ['0 100%', '0 0%'] }, { duration: 760, delay: i * 70, easing: 'ease-in', fill: 'both' }); });
      TrinitySound?.play('smoke', { ms: 900 }); TrinitySound?.play('coins', {}, 750); runTo(from, 700);
      $('sure').innerHTML = 'Done'; $('sure').onclick = () => $('sheet').close();
    };
  },
  /* A token or title for Vision coins. */
  vision(what) {
    const k = what.indexOf(':'), kind = what.slice(0, k), id = what.slice(k + 1), g = GOODS[kind], n = W.VISION.price[kind]; if (!g.list.includes(id) || g.has(id)) return;
    sheet(g.name(id), `<div class="bought show ${kind}">${g.pic(id)}</div>${have()}<p class="mid">${P.vision >= n ? '' : missing(n)}</p><div class="row mid"><button class="gold" type="button" id="sure" ${P.vision >= n ? '' : 'disabled'}>Buy it ${cost(n)}</button></div>`);
    $('sure').onclick = () => { if (P.vision < n || g.has(id)) return; const from = P.vision; P.vision -= n; g.add(id); save(); TrinitySound?.play('paid'); draw(); runTo(from);
      $('sheet-body').querySelector('p.mid').textContent = 'It is yours.';
      const row = $('sheet-body').querySelector('.row'); row.innerHTML = `<button class="gold" type="button" id="wear">${g.use}</button><button class="quiet" type="button" id="sure">Done</button>`;
      approved($('sheet-body').querySelector('.bought')); $('wear').onclick = () => { g.wear(id); $('sheet').close(); }; $('sure').onclick = () => $('sheet').close(); $('wear').focus({ preventScroll: true });
    };
  },
  buy(id) { openBox(id); },
  board(id) {
    const b = W.BOARDS[id];
    if (boardOpen(id)) { P.board = id; save(); draw(); TrinityHome.ondress(); return; }
    if (!b.price) return sheet(b.name, `<img class="bigboard" src="art/board-${id}.webp" alt=""><p>${b.earn} to earn this board.</p>`);
    const rich = P.coins >= b.price, seer = P.vision >= b.vision;
    sheet(b.name, `<img class="bigboard" src="art/board-${id}.webp" alt="">${b.text ? `<p>${b.text}</p>` : ''}<p>Costs ${num(b.price)} credits or ${num(b.vision)} Vision coins. You have ${num(P.coins)} credits and ${num(P.vision)} Vision coins.${rich || seer ? '' : ' Daily quests, the battle pass and tournaments give credits. Spare augments, weekly quests and challenges give Vision coins.'}</p><div class="row"><button class="gold" type="button" id="sure" ${rich ? '' : 'disabled'}>Buy for <span class="cost">${CASH}${num(b.price)}</span></button><button class="gold" type="button" id="seer" ${seer ? '' : 'disabled'}>Buy for ${cost(b.vision)}</button></div>`);
    const buy = (purse, n) => () => { if (P[purse] < n || P.boards.includes(id)) return; P[purse] -= n; P.boards.push(id); P.board = id; save(); TrinitySound?.play('paid'); draw(); TrinityHome.ondress();
      $('sheet-body').innerHTML = `<div class="bought"><img class="bigboard" src="art/board-${id}.webp" alt=""></div><p>This board is yours, and it lies on your table now.</p><button class="gold" type="button" id="sure">Done</button>`;
      approved($('sheet-body').querySelector('.bought')); $('sure').onclick = () => $('sheet').close(); $('sure').focus({ preventScroll: true });
    };
    $('sure').onclick = buy('coins', b.price); $('seer').onclick = buy('vision', b.vision);
  },
};
const scrollUp = () => { $('home').scrollTop = 0; const m = $('home').querySelector('.main'); if (m) m.scrollTop = 0; };

/* Paid: a circle is drawn, the check mark is struck into it, and it leaves a new light behind. */
const PAID = 900;
function approved(host, word = 'Payment approved') {
  const e = document.createElement('div'); e.className = 'paidmark'; e.setAttribute('role', 'status');
  e.innerHTML = `<svg viewBox="-80 -80 160 160" aria-hidden="true"><g class="pm-rays">${Array.from({ length: 24 }, (_, i) => `<path transform="rotate(${i * 15})" d="M0-60V${i % 2 ? -68 : -76}"/>`).join('')}</g><circle class="pm-wave" r="54"/><circle class="pm-disc" r="50"/><circle class="pm-thin" r="44"/><circle class="pm-ring" r="50" pathLength="100" transform="rotate(-90)"/><path class="pm-check" d="M-22 2-6 18 24-16" pathLength="100"/></svg><span class="sr">${word}</span>`;
  host.append(e); setTimeout(() => e.remove(), 2050);
}

/* ---------- opening packs and boxes ---------- */
/* Everything is yours the moment you buy, so closing the window early loses nothing. */
function take(got) {
  const isNew = new Set();
  for (const p of got.packs) for (const id of p) { if (!P.augs[id]) isNew.add(id); P.augs[id] = (P.augs[id] || 0) + 1; }
  if (got.portrait) P.portraits.push(got.portrait);
  if (got.title) P.titles.push(got.title);
  if (got.token) P.tokens.push(got.token);
  for (const { k, v } of got.loot || []) if (k === 'credit') P.coins += v; else if (k === 'vision') P.vision += v; else if (k === 'xp') P.pass.boost += v; else if (k === 'pack') P.stock.pack = (P.stock.pack || 0) + v; else P[{ effect: 'effects', token: 'tokens', portrait: 'portraits', board: 'boards' }[k]].push(v);
  if (got.dry) P.dry = got.dry[got.dry.length - 1];
  save();
  return isNew;
}
const RAYS = `<svg class="rays" viewBox="-200 -200 400 400" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<path transform="rotate(${i * 15})" d="M0-46 ${i % 2 ? '3-120 0-196-3-120' : '1.600-90 0-140-1.600-90'}Z"/>`).join('')}<circle r="60"/><circle r="66"/></svg>`;
/* free: it came from the battle pass and is only opened. */
function openBox(id, free = false) {
  const p = W.PRODUCTS.find(x => x.id === id), seen = new Set();
  let got = null, isNew = null, pages = [], canvas = null, scene = null, atom = null, roared = -1e9;
  const box = $('open-box'), dlg = $('opening'), still = calm.matches, name = i => W.ALL.find(a => a.id === i).name;
  let at = -1, count = 0, gifts = 0, found = false;      // where the bar of the guarantee stands, and whether this pack has shown its red card
  const cardOf = c => { const r = c.split('-')[0], fresh = isNew.has(c) && !seen.has(c); seen.add(c); return `<button class="flip ${r}" aria-label="Face-down card" data-name="${name(c)}, ${r}${fresh ? ', new' : ''}"><i><img src="art/aug-${c}.webp" alt=""><b></b></i>${fresh ? '<em>New</em>' : ''}</button>`; };
  const extraOf = ([k, t]) => { const v = got[k], label = k === 'title' ? v : k === 'token' ? W.TOKENS[v] : photoName(v); return `<button class="flip gift" aria-label="Face-down gift" data-name="${t}: ${label}"><i><span>${k === 'portrait' ? face(v, null) : k === 'token' ? `<span class="pair">${tokenPic(v, 'back')}${tokenPic(v)}</span>` : ico('laurel')}<small>${t}</small><strong>${label}</strong></span><b></b></i></button>`; };
  const lootOf = x => { const [what, name] = lootText(x); return `<button class="flip gift loot ${x.r}" aria-label="Face-down gift" data-name="${what}: ${name}, ${RARE[x.r]}"><i><span>${rewardPic(x, x.k !== 'credit' && x.k !== 'portrait')}<small>${what}</small><strong>${name}</strong><em>${RARE[x.r]}</em></span><b></b></i></button>`; };
  /* What came with the cards, small, under them on the last page. */
  const gains = () => { const l = [...['portrait', 'title', 'token'].filter(k => got[k]).map(k => ({ k, v: got[k], r: 'gold' })), ...(got.loot || [])]; return l.length ? `<div class="gains">${l.map(x => { const [what, name] = lootText(x); return `<span class="${x.r}">${rewardPic(x, x.k !== 'credit' && x.k !== 'portrait')}<b>${name}</b><small>${what}${x.r === 'gold' ? '' : ', ' + RARE[x.r].toLowerCase()}</small></span>`; }).join('')}</div>` : ''; };
  const sum = () => { const all = got.packs.flat(), spare = all.length - isNew.size, n = r => all.filter(c => c.startsWith(r)).length; return `<div class="sum"><h2>${p.name}</h2><p>${W.RARITY.map(r => `<b class="${r}">${n(r)} ${r}</b>`).join(' ')}<span>${isNew.size} new for your collection</span>${spare ? `<span class="extra">${spare} spare ${spare === 1 ? 'copy' : 'copies'}, worth ${cost(all.reduce((s, c) => s + W.VISION.gives[W.rarityOf(c)], 0) - [...isNew].reduce((s, c) => s + W.VISION.gives[W.rarityOf(c)], 0))}</span>` : ''}</p><div class="sum-mid"><div class="all ${isFew(new Set(all).size)}">${[...new Set(all)].sort((a, b) => W.RARITY.indexOf(b.split('-')[0]) - W.RARITY.indexOf(a.split('-')[0])).map(c => { const k = all.filter(x => x === c).length; return `<span class="aug"><img src="art/aug-${c}.webp" alt="${name(c)}">${k > 1 ? `<em>${k}</em>` : ''}</span>`; }).join('')}</div>${gains()}</div></div>`; };
  const isFew = n => n < 6 ? 'few' : n < 11 ? 'some' : '';
  const bar = () => box.querySelector('.pity'), certain = i => got.dry[i] + got.packs[i].length >= W.SURE, here = id === 'premium' ? 'In this box' : 'In this pack';
  /* Opened all at once: the bar runs through the packs that were left. */
  const runOn = async e => {
    const rest = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
    await rest(350);
    for (let i = Math.max(0, at); i < got.packs.length && e.isConnected; i++) {
      if (i === at && found) continue;
      if (got.dry[i + 1]) { pityTo(e, got.dry[i + 1]); await rest(330); } else { const sure = certain(i); pityRed(e, sure); await rest(sure ? 1500 : 620); }
    }
    pityTo(e, P.dry);
  };
  const foot = html => `<div class="foot">${html}</div>`;
  const end = () => { box.innerHTML = sum() + foot((got.dry ? pity(count) : '') + '<button class="quiet" data-x="coll">Collection</button>' + (free && waiting() ? `<button class="quiet" data-x="done">Done</button><button class="gold" data-x="another">Open the next, ${waiting()} left</button>` : '<button class="gold" data-x="done">Done</button>')); box.querySelector('.gold').focus(); if (got.dry) runOn(bar()); };
  let boomed = -1e9;
  const turn = (b, d = 0, byHand) => {
    if (b.classList.contains('up')) return;
    b.classList.add('up'); b.setAttribute('aria-label', b.dataset.name);
    if (b.classList.contains('red')) boomed = performance.now() + d;
    if (b.classList.contains('red')) {      // the best there is: it goes off like an atom, and the hall goes wild
      setTimeout(() => {
        if (!b.isConnected) return;
        const now = performance.now(), crowd = now - roared > 2600; if (crowd) roared = now;
        TrinitySound?.play('ovation', { crowd });
        if (!still && window.TrinityAtom) (atom ||= TrinityAtom(dlg)).blast(b);
      }, d);
      if (!still) d += 140;
    } else {
      const r = b.classList.contains('gift') ? 'reveal' : b.classList.contains('blue') ? 'added' : 'cards';
      TrinitySound?.play(r, r === 'cards' ? { n: 1 } : {}, d);
    }
    if (d) b.style.setProperty('--d', d + 'ms');
    if (got.dry && pages[at].cards && !found) {
      // The first red card of a Premium Box comes with it: it counts like the others. A second one is luck.
      const gift = b.classList.contains('red') && gifts > 0 && gifts--, e = bar(), red = b.classList.contains('red') && !gift, sure = certain(at), n = red ? 0 : count = Math.min(W.SURE - 1, count + 1);
      if (red) { found = true; count = 0; }
      setTimeout(() => red ? pityRed(e, sure) : pityTo(e, n, sure ? here : gift ? 'This one comes with the box' : undefined), still ? 0 : d + 180);
    }
    /* The last card turned by hand: a moment to look at it, and on to the next page by itself. */
    if (byHand && !box.querySelector('.flip:not(.up)')) { const page = at; box.querySelector('[data-x=all]')?.remove(); setTimeout(() => { if (b.isConnected && at === page) lay(); }, still ? 1200 : Math.max(1500, boomed + 3600 - performance.now())); }
    else if (!box.querySelector('.flip:not(.up)')) { const a = box.querySelector('[data-x=all]'); if (a && id === 'pack') { const more = free && waiting(); a.insertAdjacentHTML('beforebegin', `<button class="quiet" data-x="coll">Collection</button>${more ? '<button class="quiet" data-x="done">Done</button>' : ''}`); a.dataset.x = more ? 'another' : 'done'; a.textContent = more ? `Open the next, ${more} left` : 'Done'; a.focus(); } else if (a) { a.dataset.x = 'next'; a.textContent = at < pages.length - 1 ? pages[at + 1].cards ? 'Next pack' : pages[at + 1].loot ? 'Open the surprises' : 'Open the gifts' : 'Continue'; a.focus(); } }
  };
  /* flying: the cards are still in the air (open3d.js), and only their places are wanted. */
  const lay = flying => {
    const pg = pages[++at];
    if (!pg) return end();
    found = false; if (got.dry) count = got.dry[at]; gifts = got.given || 0;
    const n = (pg.cards || pg.extras || pg.loot).length;
    box.innerHTML = `<p class="step">${pg.extras ? 'Gifts' : pg.loot ? 'Animations and surprises' : got.packs.length > 1 ? `Pack ${at + 1} of ${got.packs.length}` : p.name}</p><div class="spread ${n > 5 ? 'ten' : n === 4 ? 'four' : ''}">${pg.cards ? pg.cards.map(cardOf).join('') : pg.loot ? pg.loot.map(lootOf).join('') : pg.extras.map(extraOf).join('')}</div>` + foot(`${got.dry && pg.cards ? pity(count, certain(at) ? here : undefined) : ''}${got.packs.length > 1 ? '<button class="quiet" data-x="skip">Open all packs</button>' : ''}<button class="gold" data-x="all">Turn all</button>`);
    if (flying === true) return;
    TrinitySound?.play('cards', { n, gap: 70 });
    if (!still) { const c = { x: innerWidth / 2, y: innerHeight / 2 }; [...box.querySelectorAll('.flip')].forEach((b, i) => { const r = b.getBoundingClientRect(); b.animate([{ transform: `translate(${c.x - r.x - r.width / 2}px,${c.y - r.y - r.height / 2}px) scale(.3) rotate(${(i - n / 2) * 14}deg)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none' }], { duration: 620, delay: i * 70, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' }); }); }
    box.querySelector('.flip').focus({ preventScroll: true });
  };
  const buy = () => {
    if (got) return;
    if (free) { if (!P.stock[id]) return; P.stock[id]--; } else { if (P.coins < p.price) return; P.coins -= p.price; }
    got = W.open(id, { portraits: P.portraits, titles: P.titles, tokens: P.tokens, effects: P.effects, boards: P.boards, dry: P.dry }); isNew = take(got);
    const extras = [['portrait', 'Hero portrait'], ['title', 'Title'], ['token', 'Turn token']].filter(([k]) => id === 'premium' && got[k]);
    pages = [...got.packs.map(x => ({ cards: x })), ...(extras.length ? [{ extras }] : []), ...(got.loot ? [{ loot: got.loot }] : [])];
    if (free) { scene?.own(); dlg.classList.add('paid'); return burst(); }
    TrinitySound?.play('paid'); approved(dlg, 'Bought'); dlg.classList.add('paid'); scene?.own();
    box.querySelector('.step').innerHTML = `${p.name}<small>Purchased</small>`; const f = box.querySelector('.foot'); f.innerHTML = '';
    setTimeout(() => { if (!f.isConnected) return; f.innerHTML = '<button class="gold" data-x="open">Open</button>'; f.firstChild.focus(); if (!still) f.firstChild.animate({ opacity: [0, 1] }, 250); }, still ? 0 : PAID);
    if (!still) box.querySelector('.step small').animate([{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.8,.25,1)' });
  };
  /* In 3D: the pack is torn or the box opens, and the cards fly to the places where you turn them. */
  const open3d = async () => {
    const s = scene, play = (name, o, at) => TrinitySound?.play(name, o, at * 1000), first = pages[0].cards.length;
    box.className = 'flying'; lay(true);
    const where = [...box.querySelectorAll('.flip')].map(b => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width }; });
    if (id === 'pack') { play('rip', { ms: 650 }, .5); play('rip', { ms: 780, down: true }, 1.45); } else play('knocks', { creak: id === 'premium' }, .22);
    play('glory', {}, s.burst); play('cheer', {}, s.burst + .1); play('cards', { n: first, gap: s.gap * 1000 }, s.first); play('cards', { n: first, gap: 40 }, s.seconds - .7);
    setTimeout(() => { if (s === scene) dlg.classList.remove('paid'); if (s === scene && s.opening) $('open-flash').animate([{ opacity: 0 }, { opacity: .55, offset: .18 }, { opacity: 0 }], 900); }, s.burst * 1000);
    await s.open(where);
    if (s !== scene) return;
    box.className = ''; clear(); box.querySelector('.flip')?.focus({ preventScroll: true });
  };
  const clear = () => { scene?.stop(); scene = null; canvas?.remove(); canvas = null; };
  const burst = async () => {
    if (!got || box.className === 'flying') return;
    if (scene) return open3d();
    const pic = box.querySelector('.goods'), b = box.querySelector('.foot'); b.remove(); pic.disabled = true; dlg.classList.remove('paid');
    TrinitySound?.play('solar', { charge: 560, beam: 500 });
    if (!still) {
      box.querySelector('.rays').animate([{ opacity: 0, transform: 'scale(.3) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1) rotate(0)', offset: .62 }, { opacity: 0, transform: 'scale(2.200) rotate(8deg)' }], { duration: 1050, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'both' });
      await pic.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(.94)', filter: 'brightness(1.1)', offset: .25 }, { transform: 'scale(.97) rotate(-1.200deg)', offset: .4 }, { transform: 'scale(.98) rotate(1.200deg)', offset: .5 }, { transform: 'scale(1.040)', filter: 'brightness(2.400)', offset: .72, opacity: 1 }, { transform: 'scale(1.300)', filter: 'brightness(5)', opacity: 0 }], { duration: 960, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
    }
    if (dlg.open && box.contains(pic)) lay();
  };
  const show = () => {
    box.className = scene ? 'showing' : '';
    box.innerHTML = `<p class="step">${p.name}<small>${scene ? 'Drag to turn it' : p.text[0]}</small></p>${scene ? '' : `${RAYS}<button class="goods" aria-label="${p.name}"><img src="art/shop-${id}.webp" alt=""></button>`}` + foot(`<button class="quiet" data-x="done">${free ? 'Later' : 'Back to the shop'}</button><button class="gold" data-x="buy" ${free || P.coins >= p.price ? '' : 'disabled'}>${free ? 'Open' : `Buy for ${inCash(p.price)}`}</button>${free ? '' : `<p>${P.coins >= p.price ? `You have ${num(P.coins)} credits.` : `You have ${num(P.coins)} credits, ${num(p.price - P.coins)} short. Daily quests, the battle pass and tournaments give more.`}</p>`}`);
    if (!still && !scene) box.querySelector('.goods').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.25,1)' });
    (box.querySelector('.foot .gold:not(:disabled)') || box.querySelector('.foot button')).focus();
  };
  box.onclick = e => {
    if (box.className === 'flying') return scene?.skip();      // a click during the show goes straight to the cards
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('goods')) return got ? burst() : undefined;
    if (b.classList.contains('flip')) return turn(b, 0, true);
    ({ buy, open: burst, next: lay, skip: end, done() { dlg.close(); }, another() { dlg.close(); setTimeout(() => DO.unpack('any'), 60); }, coll() { dlg.close(); coll = 'augments'; show('collection'); }, all() { let d = 0; for (const f of box.querySelectorAll('.flip:not(.up)')) { turn(f, d); if (!still) d += f.classList.contains('red') ? 900 : 130; } } })[b.dataset.x]?.();
  };
  // Only the mouse, or the focus of someone who plays with the keys, may give away what a hidden card is.
  dlg.classList.remove('keys'); dlg.onkeydown = () => dlg.classList.add('keys'); dlg.onpointermove = dlg.onpointerdown = () => dlg.classList.remove('keys');
  let closed = false;
  dlg.onclose = () => { closed = true; clear(); atom?.clear(); dlg.classList.remove('paid'); dlg.querySelectorAll('.paidmark, #atom').forEach(e => e.remove()); box.className = box.textContent = ''; draw(); };
  if (!dlg.open) dlg.showModal();
  (async () => {
    if (!still) {
      await load3D(); if (closed) return;
      if (window.TrinityOpen3D && window.TrinityArt3D) {
        canvas = document.createElement('canvas'); canvas.id = 'open3d'; dlg.prepend(canvas);
        scene = TrinityOpen3D(canvas, id); if (!scene) clear();
      }
    }
    show();
    TrinitySound?.play('banner');
  })();
}

/* Everything that was claimed at once from the battle pass, on one screen, as after a pack. The same things are counted together. */
function claimed(got) {
  const dlg = $('opening'), box = $('open-box'), still = calm.matches, list = [];
  for (const r of got) { const same = ['credit', 'xp'].includes(r.k) || PACKS[r.k] ? list.find(x => x.k === r.k) : null; if (same) { same.n++; if (r.k === 'credit' || r.k === 'xp') same.v += r.v; } else list.push({ ...r, n: 1 }); }
  const rank = r => (r.k === 'board' || r.k === 'bg' ? 0 : ['token', 'effect'].includes(r.k) ? 1 : r.k === 'title' ? 2 : PACKS[r.k] ? 3 : r.k === 'credit' ? 4 : 5), instead = got.filter(r => r.note).length, packs = waiting();
  list.sort((a, b) => rank(a) - rank(b));
  const words = r => PACKS[r.k] ? [`${r.n > 1 ? r.n + ' × ' : ''}${PACKS[r.k]}`, 'To open when you like'] : r.k === 'credit' || r.k === 'xp' ? lootText(r).reverse() : [r.k === 'token' ? W.TOKENS[r.v] : r.name, r.note ? `You had it: ${num(W.PASS.instead)} credits instead` : KIND[r.k]];
  box.className = ''; box.innerHTML = `<div class="sum claimed"><h2>${got.length === 1 ? 'Reward' : `${got.length} rewards`} claimed</h2><p>${W.PASS.name}<span>${got.length === 1 ? `Tier ${got[0].n}` : `Tier ${got[0].n} to ${got[got.length - 1].n}`}</span>${instead ? `<span class="extra">${instead} you had already, paid in credits</span>` : ''}</p>${RAYS}<div class="sum-mid"><div class="gains ${list.length > 10 ? 'many' : ''}">${list.map(r => { const [name, what] = words(r); return `<span class="${rank(r) < 2 ? 'red' : rank(r) < 4 ? 'gold' : 'blue'}">${rewardPic(r, !['credit', 'title'].includes(r.k))}<b>${esc(name)}</b><small>${esc(what)}</small></span>`; }).join('')}</div></div></div><div class="foot">${packs ? `<button class="quiet" data-x="done">Done</button><button class="gold" data-x="open">Open ${packs === 1 ? 'the pack' : `the packs, ${packs} waiting`}</button>` : '<button class="gold" data-x="done">Done</button>'}</div>`;
  box.onclick = e => { const x = e.target.closest('button')?.dataset.x; if (!x) return; dlg.close(); if (x === 'open') setTimeout(() => DO.unpack('any'), 60); };
  dlg.classList.remove('keys', 'paid'); dlg.onkeydown = dlg.onpointermove = dlg.onpointerdown = null; dlg.onclose = () => { box.className = box.textContent = ''; draw(); roadTo(false); };
  if (!dlg.open) dlg.showModal(); box.querySelector('.gold').focus({ preventScroll: true });
  const S = TrinitySound, all = [...box.querySelectorAll('.gains > span')], gap = Math.min(120, 1300 / all.length); S?.play('glory', {}); S?.play('coins', {}, 300); S?.play('cards', { n: Math.min(all.length, 12), gap });
  if (still) return;
  $('open-flash').animate([{ opacity: 0 }, { opacity: .5, offset: .16 }, { opacity: 0 }], 800);
  box.querySelector('.rays').animate([{ opacity: 0, transform: 'scale(.3) rotate(-20deg)' }, { opacity: .8, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(1.9) rotate(10deg)' }], { duration: 1700, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'both' });
  // They come out of the middle, one after the other, and land in their places.
  const cx = innerWidth / 2, cy = innerHeight / 2;
  all.forEach((e, i) => { const r = e.getBoundingClientRect(); e.animate([{ transform: `translate(${cx - r.x - r.width / 2}px,${cy - r.y - r.height / 2}px) scale(.2) rotate(${(i % 2 ? 1 : -1) * 16}deg)`, opacity: 0, filter: 'brightness(4)' }, { opacity: 1, offset: .35 }, { transform: 'scale(1.06)', filter: 'brightness(1.7)', offset: .82 }, { transform: 'none', filter: 'none' }], { duration: 640, delay: 160 + i * gap, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' }); });
}

function press(e) {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.go) { if (b.closest('#sheet')) $('sheet').close(); GO[d.go](); }
  else if (d.do) { if (twice(d.do, e)) return; const k = d.do.indexOf(':'); DO[d.do.slice(0, k)](d.do.slice(k + 1)); }
  else if (d.tab) { tab = d.tab; draw(); $('home').querySelector('.main').scrollTop = 0; }
  else if (d.aug) { setMayhem(d.aug !== 'classic', d.aug === 'aram'); const s = b.closest('#sheet'); if (s) GO.modes(); (s || $('home')).querySelector(`[data-aug=${d.aug}]`)?.focus(); }
  else if (d.modson) { setModsOn(d.modson === 'true'); GO.modes(); $('sheet-body').querySelector('.modswitch')?.focus({ preventScroll: true }); }
  else if (d.peek) { peek = d.peek; const at = $('sheet').scrollTop; GO.modes(); $('sheet').scrollTop = at; $('sheet-body').querySelector(`[data-peek=${peek}]`)?.focus({ preventScroll: true }); }
  else if (d.trymod) { trying.mods = trying.mods.includes(d.trymod) ? trying.mods.filter(x => x !== d.trymod) : [...trying.mods, d.trymod]; trialSheet(); $('sheet-body').querySelector(`[data-trymod=${d.trymod}]`)?.focus({ preventScroll: true }); }
  else if (d.mode) { setMode(d.mode); if (b.closest('#sheet')) $('sheet').close(); $('home').querySelector('.nowon')?.focus({ preventScroll: true }); }
  else if (d.slide) { slide = +d.slide; draw(); }
  else for (const kind of ['photo', 'border', 'banner']) if (d[kind]) wear(kind, d[kind]);
}
function wear(kind, id) {
  if (kind === 'photo' && W.PORTRAITS.includes(id) && !photoOpen(id)) return DO.vision('portrait:' + id);
  if (kind === 'photo' && canPick(id)) {
    sheet('Choose this one?', `<div class="sure">${face(id, P.border)}<p>${photoName(id)}. You can only choose one, and it cannot be changed later.</p></div><button class="gold" type="button" id="sure">Choose it</button>`);
    $('sure').onclick = () => { P.gold = P.photo = id; save(); $('sheet').close(); draw(); };
    return;
  }
  if (kind === 'banner' && canPick(id)) return unfurl(id);
  if (!(kind === 'photo' ? photoOpen : kind === 'border' ? borderOpen : bannerOpen)(id)) return;
  P[kind] = kind === 'banner' && P.banner === id ? null : id; save(); draw();
}

/* ---------- what a game gives ---------- */
let risen = null;      // a new rank in the last game, until it has been shown
const TONE = { iron: '#c98a5a', bronze: '#ff9a3a', silver: '#dbe6f2', gold: '#ffc93a', emerald: '#3fe07a', diamond: '#45d8ee', master: '#b86bff', grandmaster: '#ff4f86', champion: '#ffd45a' }, rankArt = k => ({ src: `art/border-${RANKS[k][0]}.webp`, ring: RING[RANKS[k][0]], name: RANKS[k][1], tone: TONE[RANKS[k][0]] });
let counted = 0, run = {}, news_ = [], seated = [], clock = 0, seen = 0;      // clock: ms at this table, where no wait counts for more than a minute
function note(type, d, g) {
  if (trial) return;
  const now = performance.now();
  if (type === 'start' || !seen) { clock = 0; seen = now; } else { clock += Math.min(6e4, now - seen); seen = now; }
  if (type === 'start' || !run.deeds) { if (type === 'start') counted = 0; run = { deeds: DEEDS.filter(done), due: unpaid().map(q => q.kind + q.id + (q.step ?? '')) }; }
  if (type === 'turn' && d.p === 0 && g) {              // how this turn began, for the titles
    const mine = g.players[0].hand.length, least = Math.min(...g.players.slice(1).filter(p => p.status === 'active').map(p => p.hand.length));
    run.six = false; run.led ||= run.leads; run.leads = mine < least; if (mine >= least + 6) run.behind = true;
  }
  if (type === 'play' && d.p === 0 && d.cards.some(c => c.n === 6)) run.six = true;
  if (type === 'play' && d.p === 0) counted += d.cards.length;
  if (type === 'duelStart' && d.a === 0) P.duels++;
  // No Mercy: in one duel, four 0s for somebody outside it, and then the other duellist falls as well.
  if (type === 'duelStart') run.duel = d.a === 0 ? { foe: d.b } : d.b === 0 ? { foe: d.a } : null;
  if (type === 'duelWon' && run.duel) run.duel.over = true;
  if (type === 'turn' && run.duel?.over) run.duel = null;
  if (type === 'bonus' && d.p === 0 && d.kind === 'sixes' && run.duel) run.duel.sixes = true;
  if (type === 'eliminate' && run.duel) { if (d.p === 0) run.duel = null; else if (d.p === run.duel.foe) {      // the last of four sees the results in 2nd place
    if (run.duel.zeros) P.mercy++;
    if (run.duel.zeros && run.duel.sixes && g.players.length === 4 && g.alive().length === 1 && g.finished.length === 1) P.notFirst++;
    run.duel = null;
  } else if (d.zeros && d.felled === 0) run.duel.zeros = true; }
  if (type === 'duelWon' && d.p === 0) { weekly(); P.duelWins++; P.week.duel = (P.week.duel || 0) + 1; }
  if (type === 'revive' && d.by === 0) {              // Death Grip. The rewards are paid with those for the match
    const { xp, coins, points } = W.GRIP; P.raised++; run.raised = (run.raised || 0) + 1; if (d.own) { P.redeemed++; run.redeemed = (run.redeemed || 0) + 1; }
    news_.push({ icon: 'halo', head: d.own ? 'Eliminated and brought back' : 'Player brought back', text: `+${xp} XP, +${coins} credits${d.own ? `, +${points} rank points` : ''}` });
  }
  if (type === 'bonus' && d.p === 0) { if (d.kind === 'zeros') P.zeros++; if (d.kind === 'sixes') { P.sixes++; run.exodia = true; news_.push({ icon: 'crown', head: 'All four 6s', text: feat('sixes') }); } }
  // Somebody is out, and it was your doing. Whoever is brought back and falls again does not count twice.
  if (type === 'eliminate' && d.p !== 0 && d.felled === 0 && !(run.felled ||= []).includes(d.p)) { run.felled.push(d.p); news_.push({ icon: 'swords', head: 'Player eliminated', text: feat('felled') }); }
  if (['revive', 'bonus', 'duelStart', 'eliminate'].includes(type)) for (const x of DEEDS) if (done(x) && !run.deeds.includes(x) && !(run.told ||= []).includes(x)) { run.told.push(x); news_.push({ icon: x[1], head: 'Achievement', text: x[0], deed: true }); }
}
const feat = kind => `+${num(W.FEATS[kind].xp)} XP${match ? '' : `, +${W.FEATS[kind].points} rank points`}`;
/* What there is to tell at the table right now, and then it is told. */
const fresh = () => news_.splice(0).map(x => ({ ...x, icon: ico(x.icon) }));
const tell = text => { P.notes.unshift({ text, t: Date.now() }); P.notes.length = Math.min(30, P.notes.length); P.unread++; };
/* set: this win was the second, and with it the Mayhem set is won. */
function result(ranking, set = false) {
  if (trial) return { trial: true, xp: '0', bonus: 0, points: 0, coins: 0, extra: 0, detail: '', news: [], augs: [], cup: false };
  const of = ranking.length, place = ranking.find(r => r.p === 0).place, won = place === 1, before = { level: level().n, tier: tier(P.best), deeds: run.deeds || DEEDS.filter(done) }, news = [], hadPicks = picks(), hadLooks = [...Object.keys(FLAGS).filter(bannerOpen).map(id => 'b-' + id)], xpWas = P.xp, had = TITLES.filter(done), hadBoards = Object.keys(W.BOARDS).filter(boardOpen), dueWas = run.due || unpaid().map(q => q.kind + q.id + (q.step ?? '')), raised = run.raised || 0, felled = (run.felled || []).length, coins = raised * W.GRIP.coins;
  let prizeWon = 0;
  quests(); weekly();
  const boost = P.pass.boost > 0, gives = W.matchXP({ ms: clock, of, place, set, boost, raised, felled, sixes: !!run.exodia, ranked: !match }), xp = gives.total, extra = gives.points + (run.redeemed || 0) * W.GRIP.points, passWas = passNow(), old = P.points, gain = match ? 0 : Math.round(24 - 42 * (place - 1) / (of - 1));
  const floor = headStart(), bonus = Math.max(0, floor - P.xp - xp);
  P.coins += coins;
  P.points = Math.max(tier() * TIER, P.points + gain + extra); P.best = Math.max(P.best, P.points); P.xp += xp + bonus; P.pass.xp += xp; if (boost) P.pass.boost--;
  const mayhemOn = window.TrinityHome.mayhem, air = window.TrinityHome.mode === 'airstrike', add = (k, n) => { P.week[k] = (P.week[k] || 0) + n; };
  add('match', 1); add('cards', counted); add('beat', of - place); add('min', Math.min(W.XP.most, clock / 6e4)); if (won) add('win', 1); if (won && of >= (before.tier < 2 ? 3 : 5)) add('crowd', 1);      // below Silver nobody meets more than 2
  if (air) add('air', 1); if (set) { add('set', 1); P.sets++; } if (won && air) P.airWins++;
  if (felled >= W.FEATS.all.least && felled === of - 1) P.sweeps++;
  P.games++; P.places += place; P.cards += counted; P.quests.cards += counted; P.quests.match++;
  if (won) { P.wins++; P.quests.win++; P.streak++; P.longest = Math.max(P.longest, P.streak); if (of === 6) P.crowd++; if (run.six) P.lucky++; if (!run.led) P.phantom++; if (run.behind) P.underdog++; } else P.streak = 0;
  P.history.unshift({ place, of, t: Date.now(), gain: P.points - old, ...(match && P.cup?.state === 'in' ? { cup: W.STAGES[P.cup.stage].name } : {}), mode: window.TrinityHome.mode, mayhem: window.TrinityHome.aram ? 'aram' : window.TrinityHome.mayhem }); P.history.length = Math.min(30, P.history.length);
  for (const r of ranking) if (r.p !== 0 && seated[r.p]) { const f = P.field[seated[r.p]] ||= [0, 0]; f[0]++; if (r.place === 1) f[1]++; }
  let cup = null;      // a tournament match: what it means, and what comes next
  if (match && P.cup?.state === 'in') {
    const c = P.cup, s = W.STAGES[c.stage]; c.places.push(place);
    if (won) P.cupWins++;
    if (c.stage === W.STAGES.length - 1) { const prize = W.PRIZES[place - 1] || 0; P.coins += prize; prizeWon = prize; if (won) { c.state = 'won'; P.tournament++; news.push('You won the Trinity Championship'); } else c.state = 'out'; if (prize) news.push(`${num(prize)} credits in prize money`); }
    else if (place <= s.through) { c.stage++; news.push(`You are through to ${W.STAGES[c.stage].name}`); }
    else { c.state = 'out'; news.push(`Out of the tournament in ${s.name}`); }
    const next = c.state === 'in' && W.STAGES[c.stage];
    cup = next ? { head: `You are through to ${stageName(next)}`, text: `${next.left} players left`, go: `Play ${stageName(next)}` } : c.state === 'won' ? { head: 'You won the Trinity Championship', text: 'You are the champion', won: true } : { head: 'Your tournament ends here', text: c.stage === W.STAGES.length - 1 ? `You came ${nth(place)} in the Grand Final` : `The best two at the table went on from ${s.name}`, out: true };
  }
  const l = level().n, t = tier(P.best), pass = passNow();
  if (pass.tier > passWas.tier) news.push(`Battle pass tier ${pass.tier}`);
  if (l > before.level) news.push(`Level ${l}`, ...opened(before.level, l));
  const free = gifts();
  if (free.length) { news.push(`${free.length} free augments for your collection`); tell(`Free augments: ${free.map(id => W.ALL.find(a => a.id === id).name).join(', ')}`); }
  if (t > before.tier) risen = { from: before.tier, to: t };
  if (t > before.tier) { const last = RANKS[before.tier][0]; news.push(`${RANKS[t][1]} rank and border`); if (P.border === last) P.border = RANKS[t][0]; }
  if (won && P.wins === 100) news.push('Choose a gold photo in your profile');
  if (won && P.wins === 500) news.push('Portrait: Efficiency');
  for (const id of Object.keys(FLAGS)) if (bannerOpen(id) && !hadLooks.includes('b-' + id)) { news.push(`Banner: ${BANNERS[id]}`); P.banner ??= id; }
  if (picks() > hadPicks) news.push('A new banner: you choose it in the main menu');
  for (const c of challenges()) if (c.done && !dueWas.includes('won' + c.id + c.step)) news.push(`Challenge done: ${c.name}`);
  for (const q of weekly()) if (q.done && !q.paid && !dueWas.includes('week' + q.id)) news.push(`Weekly quest done: ${q.text}`);
  for (const d of DEEDS) if (done(d) && !before.deeds.includes(d)) news.push('Achievement: ' + d[0]);
  if (whole()) news.unshift('Every achievement completed. New portrait: Masterwork');
  for (const d of TITLES) if (done(d) && !had.includes(d)) { news.push('Title: ' + d[0]); P.title ??= d[0]; }
  for (const b of Object.keys(W.BOARDS)) if (boardOpen(b) && !hadBoards.includes(b)) news.push('Playboard: ' + W.BOARDS[b].name);
  news.forEach(tell); counted = 0; clock = 0; save();
  const claims = ready().length;
  const gain2 = `<dl class="gx">${gives.parts.map(([t, x, p]) => `<div><dt>${t}</dt><dd>+${num(x)} XP${p ? `<small>+${p} points</small>` : ''}</dd></div>`).join('')}</dl><div class="gpass"><span>Battle pass<b>Tier ${pass.tier}</b></span><i><i style="--from:${pass.tier > passWas.tier ? 0 : (passWas.at / passWas.of).toFixed(3)};--to:${(pass.at / pass.of).toFixed(3)}"></i></i>${claims ? `<small>${claims} ${claims === 1 ? 'reward' : 'rewards'} to claim</small>` : pass.done ? '' : `<small>${num(pass.of - pass.at)} XP to tier ${pass.tier + 1}</small>`}</div>${prizeWon ? `<div class="gbill"><img src="art/bill.webp" alt=""><b>${num(prizeWon)} credits</b></div>` : ''}`;
  return { bars: bars({ xp0: xpWas, xp1: P.xp, p0: old, p1: P.points }), detail: gain2, xp: num(xp), bonus: bonus && num(bonus), augs: free, points: P.points - old, news: cup ? news.filter(t => !/^(You are through to|Out of the tournament|You won the Trinity Championship)/.test(t)) : news, cup, coins, extra };
}

/* The end score: where the points go into the rank, and the XP into the level. */
const rankAt = p => { const t = tier(p), top = t === RANKS.length - 1; return { t, top, q: top ? 1 : (p - t * TIER) / TIER, name: `${RANKS[t][1]} ${division(p)}`.trim(), left: top ? `${num(p)} points` : `${num(Math.round(p - t * TIER))} / ${TIER}` }; };
function bars({ xp0, xp1, p0, p1 }) {
  const r = rankAt(p0), l = level(xp0), d = p1 - p0;
  return `<div class="gbars" data-v="${[xp0, xp1, p0, p1].join()}" style="--tone:${TONE[RANKS[r.t][0]]}"><div class="gb rk"><img src="art/rank-${RANKS[r.t][0]}.webp" alt=""><p><b>${r.name}</b><span class="plus">${d < 0 ? '−' + num(-d) : '+' + num(d)}<i> rank points</i></span><small>${r.left}</small></p><i class="trk" role="progressbar" aria-label="Rank points" style="--q:${r.q}"><i></i><u></u><u></u><u></u></i></div><div class="gb xpb"><strong><small>Level</small><b>${l.n}</b></strong><p><b>Experience</b><span class="plus">+${num(xp1 - xp0)} XP</span><small>${num(l.xp)} / ${num(l.of)}</small></p><i class="trk" role="progressbar" aria-label="XP" style="--q:${l.xp / l.of}"><i></i></i></div></div>`;
}
/* First the points run into the rank, then the XP into the level. Light flies from the number to the end of the bar. */
async function fill(host) {
  const e = host?.querySelector('.gbars'); if (!e) return; const [xp0, xp1, p0, p1] = e.dataset.v.split(',').map(Number), rk = e.querySelector('.rk'), lv = e.querySelector('.xpb'), S = TrinitySound, live = () => e.isConnected && $('end').open;
  const showRank = p => { const r = rankAt(p), img = rk.querySelector('img'), src = `art/rank-${RANKS[r.t][0]}.webp`; rk.querySelector('.trk').style.setProperty('--q', r.q); rk.querySelector('p b').textContent = r.name; rk.querySelector('p small').textContent = r.left; if (img.getAttribute('src') !== src) { img.src = src; e.style.setProperty('--tone', TONE[RANKS[r.t][0]]); return true; } return false; };
  const showXP = x => { const l = level(x), b = lv.querySelector('strong b'), up = b.textContent !== String(l.n); lv.querySelector('.trk').style.setProperty('--q', l.xp / l.of); lv.querySelector('p small').textContent = `${num(l.xp)} / ${num(l.of)}`; b.textContent = l.n; return up; };
  if (calm.matches) { showRank(p1); showXP(xp1); return; }
  const flash = b => { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up'); };
  const run = async (box, a, b, put, ms, down) => {
    if (a === b || !live()) return; const plus = box.querySelector('.plus'), trk = box.querySelector('.trk'); plus.animate({ transform: ['scale(1)', 'scale(1.35)', 'scale(1)'] }, 380); S?.play('tally', { ms, down });
    if (!down) for (let i = 0; i < 16; i++) setTimeout(() => { if (!live()) return; const s = plus.getBoundingClientRect(), t = trk.getBoundingClientRect(), h = box.getBoundingClientRect(), q = +trk.style.getPropertyValue('--q'), o = document.createElement('s'), x0 = s.x - h.x + s.width * Math.random(), y0 = s.y - h.y + s.height / 2, x1 = t.x - h.x + t.width * q, y1 = t.y - h.y + t.height / 2; box.append(o);
      o.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)`, opacity: 0 }, { transform: `translate(${(x0 * 2 + x1) / 3 + 20 - 40 * Math.random()}px,${y0 - 16 - 14 * Math.random()}px) scale(1.2)`, opacity: 1, offset: .4 }, { transform: `translate(${x1}px,${y1}px) scale(.6)`, opacity: 1 }], { duration: 430, easing: 'ease-in' }).finished.catch(() => {}).then(() => o.remove()); }, i * ms / 17);
    await new Promise(end => { const t0 = performance.now(); requestAnimationFrame(function step(n) { if (!live()) { put(b); return end(); } const u = Math.max(0, Math.min(1, (n - t0 - 260) / ms)), v = a + (b - a) * (1 - (1 - u) ** 2); if (put(u < 1 ? Math.floor(v) : b) && u > 0) { flash(box); S?.play(box === rk ? 'reveal' : 'added'); } u < 1 ? requestAnimationFrame(step) : end(); }); });
    trk.animate({ filter: ['brightness(1.8)', 'brightness(1)'] }, 420);
  };
  await new Promise(r => setTimeout(r, 480)); rk.classList.toggle('down', p1 < p0); await run(rk, p0, p1, showRank, 1050, p1 < p0); await run(lv, xp0, xp1, showXP, 1250); if (e.isConnected) { showRank(p1); showXP(xp1); }
}

/* ---------- a new banner ---------- */
/* Hung cloth on a canvas: it unrolls, sways and catches the light. s.open: how far it is unrolled. */
function hang(img, s) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), PAD = 44, W0 = 370, H0 = 1110; c.width = W0 + PAD * 2; c.height = H0 + 60; const STEP = 5;
  s.canvas = c; s.draw = t => {
    g.clearRect(0, 0, c.width, c.height); const end = H0 * s.open; if (end < 2) return;
    for (let y = 0; y < end; y += STEP) { const q = y / H0, a = q * 4.6 - t * 1.5 + s.ph, dx = Math.sin(a) * 15 * q ** 1.3 * (.35 + .65 * s.open), slope = Math.cos(a) * q ** .8; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.drawImage(img, 0, y, W0, STEP + 1, PAD + dx, 20 + y, W0, STEP + 1); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = slope > 0 ? Math.max(0, slope - .25) * .22 : -slope * .4; g.fillStyle = slope > 0 ? '#fff0c8' : '#000'; g.fillRect(PAD + dx - 1, 20 + y, W0 + 2, STEP); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (s.open < .995) { const h = 12 + 34 * (1 - s.open), y = 20 + end - h * .4, k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, '#1a0f07'); k.addColorStop(.3, '#f4cd84'); k.addColorStop(.5, '#a8702a'); k.addColorStop(1, '#120a05'); g.fillStyle = k; g.beginPath(); g.roundRect(PAD - 6, y, W0 + 12, h, h / 2); g.fill(); }
  };
  return s;
}
/* At level 20, 40, 60 and 80 you choose one of the four banners, and at level 100 the Trinity banner comes. Shown on the way back to the main menu. */
async function unfurl(wish) {
  const dlg = $('opening'), box = $('open-box'), still = calm.matches, last = !picks() && !P.crowned && bannerOpen('trinity'), ids = last ? ['trinity'] : CHOICE.filter(id => !P.suits.includes(id)), nr = P.suits.filter(id => CHOICE.includes(id)).length + 1; if (!last && picks() < 1 || dlg.open) return;
  const border = RING[P.border] ? P.border : 'iron', load = src => { const i = new Image(); i.src = src; return i.decode().then(() => i, () => i); }, [who, rim, ...cloths] = await Promise.all([`art/avatar-${P.photo}.webp`, `art/border-${border}.webp`, ...ids.map(id => `art/banner-${id}.webp`)].map(load)); if (dlg.open) return;
  const list = ids.map((id, i) => { const c = document.createElement('canvas'), g = c.getContext('2d'), [x, y, d] = HOLE, [bx, by, bd, bw, bh] = RING[border], k = d * 1.02 / bd; c.width = 370; c.height = 1110; g.drawImage(cloths[i], 0, 0); g.drawImage(who, x - d * .51, y - d * .51, d * 1.02, d * 1.02); g.drawImage(rim, x - bx * k, y - by * k, bw * k, bh * k); return hang(c, { id, open: still ? 1 : 0, to: 1, ph: i * 1.3 }); });
  let on = null, taken = false; box.className = 'gala'; box.innerHTML = `<div class="ga"><header><small>Level ${last ? 100 : nr * 20}</small><h2>${last ? 'The Trinity banner' : 'You have earned a new banner'}</h2><p>${last ? 'For those who have come all the way.' : ids.length === 1 ? 'The last of the four.' : `Choose one.${nr < 4 ? ` The next one comes at level ${nr * 20 + 20}.` : ''}`}</p></header>${RAYS}<div class="rod"></div><div class="ga-row n${ids.length}" role="group" aria-label="Banners">${ids.map(id => `<button data-pick="${id}" aria-pressed="false" aria-label="${BANNERS[id]} banner"><span>${BANNERS[id]}</span></button>`).join('')}</div></div><div class="foot"><button class="gold" data-x="take" ${ids.length > 1 ? 'disabled' : ''}>${ids.length > 1 ? 'Choose a banner' : 'Take it'}</button></div>`;
  const btn = [...box.querySelectorAll('[data-pick]')], go = box.querySelector('.foot .gold'); btn.forEach((b, i) => b.prepend(list[i].canvas));
  const pick = id => { if (taken) return; on = id; btn.forEach(b => { const me = b.dataset.pick === id; b.classList.toggle('on', me); b.classList.toggle('off', !me); b.setAttribute('aria-pressed', me); }); go.disabled = false; go.textContent = `Take the ${BANNERS[id]} banner`; };
  const take = () => { if (!on || taken) return; taken = true; const mine = btn.find(b => b.dataset.pick === on); if (last) P.crowned = true; else P.suits.push(on); P.banner = on; save();
    list.forEach(s => { s.to = s.id === on ? 1 : 0; }); btn.forEach(b => { b.disabled = true; b.classList.toggle('gone', b !== mine); }); mine.classList.add('won'); box.classList.add('taken'); const r = mine.getBoundingClientRect(), dx = innerWidth / 2 - r.x - r.width / 2, z = r.width < 150 ? Math.max(1.04, Math.min(1.8, innerWidth * .42 / r.width)) : 1.04; mine.style.transformOrigin = '50% 0';
    TrinitySound?.play('glory', {}); TrinitySound?.play('banner', {}, 160); box.querySelector('h2').textContent = `${BANNERS[on]} is yours`; box.querySelector('header p').textContent = 'You are wearing it now. You can change it on your profile.'; const more = picks() > 0; go.textContent = more ? 'Choose the next one' : 'Continue'; go.dataset.x = more ? 'more' : 'done'; go.focus({ preventScroll: true });
    if (still) return void (mine.style.transform = `translateX(${dx}px) scale(${z})`); mine.animate([{ transform: 'none' }, { transform: `translateX(${dx}px) scale(${z * 1.03})`, offset: .7 }, { transform: `translateX(${dx}px) scale(${z})` }], { duration: 900, delay: 180, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }); $('open-flash').animate([{ opacity: 0 }, { opacity: .45, offset: .2 }, { opacity: 0 }], 900);
    box.querySelector('.rays').animate([{ opacity: 0, transform: 'scale(.3) rotate(-20deg)' }, { opacity: .9, transform: 'scale(1.1)', offset: .5 }, { opacity: .55, transform: 'scale(1.3) rotate(8deg)' }], { duration: 1500, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'both' }); };
  box.onclick = e => { const b = e.target.closest('button'), x = b?.dataset.x; if (b?.dataset.pick) return pick(b.dataset.pick); if (x === 'take') take(); else if (x === 'more') { dlg.close(); setTimeout(unfurl, 80); } else if (x === 'done') dlg.close(); };
  dlg.classList.remove('keys', 'paid'); dlg.onkeydown = dlg.onpointermove = dlg.onpointerdown = null; let live = true; dlg.onclose = () => { live = false; box.className = box.textContent = ''; draw(); };
  dlg.showModal(); if (ids.length === 1) pick(ids[0]); else if (ids.includes(wish)) pick(wish); btn[Math.max(0, ids.indexOf(wish))].focus({ preventScroll: true });
  if (still) return list.forEach(s => s.draw(0));
  box.querySelector('header').animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.3,1)' }); TrinitySound?.play('reveal'); list.forEach((s, i) => TrinitySound?.play('banner', { pan: ids.length > 1 ? (i / (ids.length - 1) * 2 - 1) * .6 : 0 }, 380 + i * 190));
  const t0 = performance.now(); let was = t0; requestAnimationFrame(function step(n) { if (!live) return; const dt = Math.min(.05, (n - was) / 1000); was = n; list.forEach((s, i) => { if (n - t0 > 380 + i * 190) s.open += (s.to - s.open) * (1 - Math.exp(-dt * (s.to ? 4.2 : 7))); if (s.to && s.open > .997) s.open = 1; s.draw(n / 1000); }); requestAnimationFrame(step); });
}

/* ---------- to the loading screen ---------- */
/* The loading screen grows out of triangles, from the bottom row to the top. */
async function triangles(img) {
  const W = innerWidth, H = innerHeight, c = document.createElement('canvas'), dpr = Math.min(1.5, devicePixelRatio), g = c.getContext('2d');
  c.id = 'tri'; c.width = W * dpr; c.height = H * dpr;
  document.body.append(c);
  const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k, ix = (W - iw) / 2, iy = (H - ih) * .2;
  const side = Math.max(64, Math.min(120, W / 13)), high = side * .866, list = [];
  for (let r = 0; r * high < H; r++) for (let i = -1; i * side / 2 < W + side; i++) {
    const up = (i + r) % 2 === 0, x = i * side / 2, b = H - r * high, y = up ? b - high / 3 : b - high * 2 / 3;
    list.push({ x, y, r: side / 1.732, a: up ? -Math.PI / 2 : Math.PI / 2, at: (1 - y / H) * 820 + Math.random() * 190 });
  }
  TrinitySound?.play('triangles', { ms: 1010 });
  const LAST = 820 + 190 + 420, corner = (t, s, n) => [t.x + Math.cos(t.a + n * 2.0944) * t.r * s, t.y + Math.sin(t.a + n * 2.0944) * t.r * s];
  const trace = (t, s) => { for (let n = 0; n < 3; n++) g[n ? 'lineTo' : 'moveTo'](...corner(t, s, n)); g.closePath(); };
  await new Promise(end => { let t0; requestAnimationFrame(function frame(now) {
    t0 ??= now;
    const t = now - t0;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    const edge = [];
    for (const v of list) {
      const u = Math.min(1, (t - v.at) / 420); if (u <= 0) continue;
      const e = 1 - (1 - u) ** 3;
      g.globalAlpha = Math.min(1, u * 2.5); g.fillStyle = '#000'; g.beginPath(); trace(v, e * 1.03); g.fill();
      if (u < 1) edge.push([v, e, 1 - u]);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.drawImage(img, ix, iy, iw, ih); g.globalCompositeOperation = 'source-over';
    for (const [v, e, o] of edge) { g.beginPath(); trace(v, e); g.fillStyle = `rgba(255,190,90,${o * .2})`; g.fill(); g.strokeStyle = `rgba(255,214,140,${o})`; g.lineWidth = 1.6; g.stroke(); }
    t < LAST ? requestAnimationFrame(frame) : end();
  }); });
  return c;
}
/* Everybody keeps their own hero. If somebody at the table looks just like it, they wear another colour of it. */
const wears = (who, t, spare, used = new Set()) => { let id = who?.photo || spare; if (PHOTOS[id] && t > 1) id += '-gold'; const hero = plain(id); return [id, hero + '-ruby', hero + '-sapphire', hero + '-gold', hero].find(x => !used.has(x)) || id; };
const BOT_DIV = ['IV', 'III', 'II', 'I'], rankOf = who => `${RANKS[who.tier][1]} ${who.tier < 8 ? BOT_DIV[who.div] : ''}`.trim();
/* The profile of another member. */
function person(name) {
  const who = TrinityRoster.person(name), x = standings().find(x => x.name === name && !x.me); if (!who || !x) return;
  const met = P.field[name] || [0, 0], s = TrinityRoster.STYLE[who.style], flags = BOT_FLAGS[who.tier];
  sheet(name, `<div class="person"><div class="p-bn">${banner(flags[name.length % flags.length], wears(who, who.tier), RANKS[who.tier][0])}</div><div><p class="p-rank">${gem((who.tier * 4 + (who.tier < 8 ? who.div : 0)) * STEP)}<b>${rankOf(who)}</b><small>#${x.tag} · Level ${x.lv}</small></p><p class="p-about">${esc(who.about)}</p><p><b>${s.name}.</b> ${s.text}</p></div></div>
    <dl class="p-nums">${[['Leaderboard', nth(x.at)], ['Games', num(x.games)], ['Wins', num(x.wins)], ['Win rate', Math.round(100 * x.wins / Math.max(1, x.games)) + '%'], ['Met you', met[0] ? `${num(met[0])} ${met[0] === 1 ? 'time' : 'times'}` : 'Not yet'], ['Won against you', num(met[1])]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`);
}
/* The animations of the others: from Silver up they have some from the store. Two of them there, one more or fewer, and another one with every rank. Always the
   same ones for the same member, and everybody at a table of friends sees the same. The very best may own an Ultimate one. */
const SHOWN = Object.keys(W.SLOTS).filter(s => s !== 'next' && Object.values(W.EFFECTS).some(x => x.slot === s));
function showsOf(name, t) {
  if (!(t >= 2)) return {};
  let h = 2166136261; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => { h = h + 0x6D2B79F5 | 0; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }, any = l => l.splice(Math.floor(rnd() * l.length), 1)[0];
  const n = Math.max(1, t + Math.floor(rnd() * 3) - 1), left = [...SHOWN], fx = {};
  for (let i = 0; i < n && left.length; i++) { const s = any(left); fx[s] = any(Object.keys(W.EFFECTS).filter(id => W.EFFECTS[id].slot === s && (t >= 7 || W.EFFECTS[id].rarity !== 'ultimate'))); }
  return fx;
}
/* Hero, border and banner of everyone at the table. */
let looks = [];
function dressAll(players) {
  const used = new Set([P.photo]), rest = Object.keys(PHOTOS);
  // Everyone wears their own, and nobody the same as somebody else at the table.
  looks = players.map((p, i) => {
    if (i === 0) return { name: P.name, title: P.title || '', banner: P.banner, photo: P.photo, border: P.border };
    if (p.look) return { name: p.name, title: p.look.title || '', photo: PHOTOS[p.look.photo] || /^[a-z0-9-]+$/i.test(p.look.photo) ? p.look.photo : 'king', border: RANKS.some(r => r[0] === p.look.border) ? p.look.border : 'iron', banner: p.look.banner || 'first', rank: p.look.rank };
    const who = TrinityRoster.person(p.name), t = p.who?.tier, own = who || p.who, photo = wears(own, t ?? 3, rest[(i * 3 + P.games) % rest.length], used); used.add(photo);
    const flags = BOT_FLAGS[t ?? 0]; return { name: p.name, title: own?.title || '', photo, rank: t === undefined ? '' : rankOf(p.who), border: t === undefined ? BOT_LOOK[p.level][0] : RANKS[t][0], banner: t === undefined ? BOT_LOOK[p.level][1] : flags[p.name.length % flags.length] };
  });
  looks.forEach((l, i) => { if (i) l.fx = players[i].look ? players[i].look.fx || {} : showsOf(l.name, RANKS.findIndex(r => r[0] === l.border)); });
  return looks;
}
/* The same looks at the table as on the loading screen before it. */
function heroes(players) {
  if (looks.length !== players.length || players.some((p, i) => i && looks[i].name !== p.name)) dressAll(players);
  return looks.map(l => ({ html: face(l.photo, l.border), title: l.title, rank: l.rank || RANKS.find(r => r[0] === l.border)?.[1] || '' }));
}
async function load(players, enter) {      // enter: how the screen comes in, instead of the triangles
  seated = players.map(p => (p.person ? '' : p.name));      // no list of whom you met among friends
  const box = $('loading'), look = dressAll(players);
  const n = look.length, W = innerWidth, H = innerHeight, tall = W < 760, scale = Math.max(W / 1305, H / 765), logo = (H - 765 * scale) * .2 + 268 * scale;
  const cols = tall && n > 3 ? Math.ceil(n / 2) : n, lines = Math.ceil(n / cols), room = H - logo - 40, gap = tall ? 12 : Math.min(40, W * .025);
  const w = Math.min(tall ? 124 : 168, (W - 32 - gap * (cols - 1)) / cols, (room / lines - 12) / 3.1);
  box.innerHTML = `<img class="view" src="art/loading.webp" alt=""><div class="team" style="top:${logo}px;--w:${w}px;gap:${tall ? 6 : 10}px ${gap}px;grid-template-columns:repeat(${cols},${w}px)">${look.map((l, i) => `<figure>${banner(l.banner, l.photo, l.border)}<figcaption><b>${esc(l.name)}</b>${l.title ? `<small>${esc(l.title)}</small>` : ''}</figcaption></figure>`).join('')}</div><i class="line"><i></i></i>`;
  const view = box.querySelector('.view'), figs = [...box.querySelectorAll('figure')], line = box.querySelector('.line i');
  await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  figs.forEach(f => { f.style.visibility = 'hidden'; }); line.parentNode.style.visibility = 'hidden';
  if (calm.matches) { box.hidden = false; box.animate([{ opacity: 0 }, { opacity: 1 }], 400); await wait(400); }
  else if (enter) { box.style.visibility = 'hidden'; box.hidden = false; await enter(box); box.style.visibility = ''; }
  else { const c = await triangles(view); box.hidden = false; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); c.remove(); }
  const time = store.get('load', 6000), begin = performance.now();
  // The table's pictures are fetched meanwhile, so nothing is missing when the cards are dealt.
  for (const s of Trinity.SUITS) for (let i = 0; i < 12; i++) new Image().src = `cards/${s}-${i}.jpg`;
  figs.forEach((f, i) => { f.style.visibility = ''; if (!calm.matches) f.animate([{ transform: 'translateY(-26px) scaleY(.2)', opacity: 0 }, { transform: 'translateY(4px) scaleY(1.03)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 120 + i * 160, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }); });
  line.parentNode.style.visibility = '';
  if (time > 1500) TrinitySound?.play('loading', { ms: time });
  figs.forEach((f, i) => { const r = f.getBoundingClientRect(); TrinitySound?.play('banner', { pan: ((r.x + r.width / 2) / W * 2 - 1) * .7 }, 120 + i * 160); });
  line.animate([{ width: 0 }, { width: '100%' }], { duration: time, easing: 'cubic-bezier(.3,.1,.5,1)' });
  return ms => wait(begin + time - ms - performance.now());       // waits until `ms` before the end
}

/* The colours of the loading screen in 48 by 28 squares, for the sand it turns into. */
const TONES = '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000000000000000000000000000110100000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000110110000000000000000000000000000000000000110000000000000000000000000111000000000000000000000100110000000000000000000000000000000000000000000000642642000000000000000000000000000000000110000000000000100000000000111111000000000000000000100000000000000000000000000000000000000000000000000000531531100000000000000000000000000000000000000000000110110000111111000000000000000000000000000000000000000000000000000000000000000000000110221221432321321321111000000000000111111100000000000100211110111111100000000000111110000000000000110100000110000100100000100000000000000000000000210421431431110110100000000000000000000000000000000100111211321211111110000100211110100000100110111111111111110000100100000000000000000000000000100321321321321110000000000000000000000000000000000110111211322432321211211211211110111111211321321321211111100100110110100000000000000000110000000000100210000000000000000000000000000000000000000211321532743964843532422422311311422632743954743632321110110110110110000000000111111110000000000000000100000000000000000000000000000000000000100211422743b75742b75a64843632321321853a64a75532a64843532321321321211100000000111111110000000000000000000100000000000000100000000000000000000000111321632c85a74731643a74b74843321421853543322211631b74853632421321111110000100111111111100100100000000000000100000000110110110000100000000100111321632b63da6952841420321742321110000100321644221421421742853422321321211110110111111111111110100100100110110110100110110110110111111100111211532843c84b85742631421210111211211110000110211544332110210110211421742742532321221211211111111110110110110110110110111111111111211211211211211432742853521210210111221322765864321100000310432654544211111110100110211421532642532321211211111111110110110110110110111110111211211321321422532632321110110110110111433a97643211111110000000320a75b97643432322211211221221321853532321211211111111111111111111111111111211211211321422532853753321110110210111222543976a87864643110000000100110311421864b86864643532322221111110111211211211111111111111110111111111111111211211321321532753532211111110321322643975853764865421100000000100310421532431742864853643322111100000100111111111111111111111111111111111111111211211221321321321221321211221433543654321322765221100000000000000000210321766211210532643322321111111111111111111111111111111111111111211111111111211211211211211322533533533322322211211443443221110100000000000000100111665222110211211211422322221111111111111111111110110111110110110211111111111211211211211322322432322322332222333766554332211000000000000210211432654443211111110100110110111111111111111111111111111111111111111111111111111111111111111110110111111322433544876987865431210000000000000210221211754865432221111110000000110111111111111111111111111111111111111111111111111111111111110000000000111222654654644543321100000000000000000000000110311754854643322211110000000100111111111111111111110110111211111110111111111111111110000000000111111222654543111211110000000000000000000000000100211321221532532322211111000000111111111111110110110110110110000111111111111111111110000000111222333332322221110210000000000000000000000000000000100211210211532632422211111211111111111111110111111111000000111110111111111111111111111111222332322211110211321100000000000000000000000000000000000000100110110321532432432322221111111100110111110110000110100110111111111111111211322433654432321111211210100100000000000000000000100110110100000000000000210110110211532322321111111110000110111110000110100111211211211211422532753864432321321321210000000000000000000000000000000100110110100000000000000100100100000110110111111111111111211111000000110110211422632421532532532421221211100000000000000000000000000000000';
function tones(W, H) {
  const k = Math.max(W / 1305, H / 765), x0 = (W - 1305 * k) / 2, y0 = (H - 765 * k) * .2;
  return (x, y) => { const i = Math.min(47, Math.max(0, Math.floor((x - x0) / k / 1305 * 48))), j = Math.min(27, Math.max(0, Math.floor((y - y0) / k / 765 * 28))); return '#' + TONES.substr((j * 48 + i) * 3, 3); };
}

/* The loading screen as a small picture. If the browser will not let us read the real image back
   (a page opened straight from the disk), the colours above do. */
function picture(W, H) {
  const make = () => { const c = document.createElement('canvas'); c.width = Math.ceil(W / 2); c.height = Math.ceil(H / 2); return c; };
  const tone = tones(W, H), low = document.createElement('canvas'), base = make(), g = base.getContext('2d'), lx = low.getContext('2d');
  low.width = 64; low.height = Math.max(8, Math.round(64 * H / W));
  for (let y = 0; y < low.height; y++) for (let x = 0; x < 64; x++) { lx.fillStyle = tone((x + .5) / 64 * W, (y + .5) / low.height * H); lx.fillRect(x, y, 1, 1); }
  g.imageSmoothingQuality = 'high';
  g.drawImage(low, 0, 0, base.width, base.height);
  const team = [...$('loading').querySelectorAll('figure')].map(e => [e, e.getBoundingClientRect()]);
  for (const [, r] of team) { const f = g.createLinearGradient(0, r.top / 2, 0, r.bottom / 2); f.addColorStop(0, '#8a5a22'); f.addColorStop(.3, '#2a180c'); f.addColorStop(1, '#5a3614'); g.fillStyle = f; g.fillRect(r.left / 2, r.top / 2, r.width / 2, r.height / 2); }
  const full = make(), c = full.getContext('2d');
  c.drawImage(base, 0, 0);
  try {
    const put = (e, fx, fy) => {        // like object-fit: cover
      const r = e.getBoundingClientRect(), k = Math.max(r.width / e.naturalWidth, r.height / e.naturalHeight), w = e.naturalWidth * k, h = e.naturalHeight * k;
      c.save(); c.beginPath(); c.rect(r.left / 2, r.top / 2, r.width / 2, r.height / 2); c.clip();
      c.drawImage(e, (r.left + (r.width - w) * fx) / 2, (r.top + (r.height - h) * fy) / 2, w / 2, h / 2); c.restore();
    };
    for (const e of $('loading').querySelectorAll('img')) if (e.complete && e.naturalWidth) put(e, .5, e.classList.contains('view') ? .2 : .5);
    c.getImageData(0, 0, 1, 1);
    return full;
  } catch { return base; }
}

/* Time at the table counts for the head start, until it is used up. Whoever had the levels already gets theirs now. */
setInterval(() => { if (P.played < FAST * 6e4 && !document.hidden && document.body.classList.contains('playing') && $('home').hidden && $('loading').hidden) { P.played += 5000; save(); } }, 5000);
{ const g = window.TrinityGift; if (g && !(P.given || []).includes(g.id)) { P.given = [...(P.given || []), g.id]; P.vision += g.vision; tell(`A gift for you: ${num(g.vision)} Vision coins`); save(); } }
{ const l = gifts(); if (l.length) { tell(`${l.length} free augments for your level: ${l.map(id => W.ALL.find(a => a.id === id).name).join(', ')}`); save(); } }

/* The Masterwork, shown once in the main menu when it has been won. */
function unveil() {
  if (P.whole !== 'new' || $('home').hidden || document.querySelector('dialog[open]')) return;
  P.whole = 'seen'; save();
  sheet('Every achievement completed', `<div class="unveil">${face('masterwork', P.border)}<b>Masterwork</b><p>This portrait is only for players who have completed all ${DEEDS.length} achievements. You find it under Avatars & Frames.</p><button class="gold" type="button" id="wear-it">Use it now</button></div>`);
  $('wear-it').onclick = () => { $('sheet').close(); wear('photo', 'masterwork'); };
}

window.TrinityHome = {
  open(first) { const real = !trial; if (real) setTimeout(unveil, first ? 700 : 1100); window.TrinitySound?.music?.('lobby'); page = match ? 'tournament' : 'home'; match = false; trial = null; $('home').hidden = false; document.body.classList.add('at-home'); draw(); if (!first && !calm.matches) $('home').animate([{ opacity: 0 }, { opacity: 1 }], 350); if (!first && real && (picks() > 0 || !P.crowned && bannerOpen('trinity'))) setTimeout(() => { if (!$('home').hidden && !$('sheet').open) unfurl(); }, 520); },
  close() { $('home').hidden = true; $('loading').hidden = true; $('loading').textContent = ''; document.body.classList.remove('at-home'); },
  get inCup() { return match && P.cup?.state === 'in' && (W.STAGES[P.cup.stage].left <= 8 ? 'late' : 'cup'); }, refresh: () => { if (!$('home').hidden) draw(); }, nextCup: () => { if (P.cup?.state === 'in') GO.cup(); }, load, heroes, fill: () => fill($('end')), tier: () => tier(), rank: () => Math.min(8, P.points / TIER), person, picture, note, fresh, result, player: P,
  risen() { const r = risen; risen = null; return r && { photo: `art/avatar-${P.photo}.webp`, from: rankArt(r.from), to: rankArt(r.to) }; }, rankArt,
  partyStop, leads, sat() { match = false; trial = null; }, guests: () => [], onquit() {}, onplay() {}, onsetup() {}, oncards() {}, ondress() {}, async onstage() {}, offstage() {},
  worn: (slot, i = 0) => { if (!i) return wearing(slot); const id = looks[i]?.fx?.[slot]; return W.EFFECTS[id]?.slot === slot ? id : null; }, tokenArt: () => tokenPic(P.token), ghost: () => face('knight', 'silver'),
  augments: () => Object.keys(P.augs), get trial() { return trial; }, get mode() { return Net.table ? Net.table.mode : match ? 'classic' : trial ? trial.mode : mayhem && aram ? rolled || 'classic' : mode; }, get picked() { return mode; }, get drawsMode() { return !Net.table && !match && !trial && mayhem && aram; }, rollMode, get mods() { return trial && !Net.table && !match ? trial.mods : []; }, get modsOn() { return modsActive(); }, setModsOn, modeOpen, opensAt: id => OPENS[id] || 1, get aramAt() { return reached(ARAM_AT) ? 0 : ARAM_AT; }, get modsAt() { return reached(MODS_AT) ? 0 : MODS_AT; }, get rollMods() { return !Net.table && !match && !trial && modsActive(); }, get mayhem() { return Net.table ? Net.table.mayhem : !!trial || !match && mayhem; }, get aram() { return Net.table ? Net.table.aram : !trial && !match && mayhem && aram; }, setMayhem, modeTitle, get cup() { return match; }, setMode(id) { match = false; trial = null; setMode(id); },
};
/* What a code gives. Each code counts once in a profile, also when the server is asked again. Returns what to show, or nothing. */
function gift(id, list) {
  P.codes ||= []; if (P.codes.includes(id)) return ''; P.codes.push(id); const got = [], add = (to, v) => { if (!P[to].includes(v)) P[to].push(v); };
  for (const [k, v] of list) {
    if (k === 'heroes') { P.heroes = true; for (const x of W.PORTRAITS) add('portraits', x); got.push('Every hero portrait'); }
    else if (k === 'banners') { for (const x of Object.keys(BANNERS)) add('suits', x); P.crowned = true; got.push('Every banner'); }
    else if (k === 'borders') { P.borders = true; got.push('The border of every rank, up to Conqueror'); }
    else if (k === 'credit') { P.coins += v; got.push(`${num(v)} credits`); } else if (k === 'vision') { P.vision += v; got.push(`${num(v)} Vision coins`); } else if (k === 'pack') { P.stock.pack = (P.stock.pack || 0) + v; got.push(`${v} ${v === 1 ? PACKS.pack : 'packs'}`); }
    else if (k === 'title') { add('titles', v); got.push(`The title ${v}`); } else if (k === 'token') { add('tokens', v); got.push(`${W.TOKENS[v]} turn token`); } else if (k === 'portrait') { add('portraits', v); got.push(photoName(v)); } else if (k === 'effect' && W.EFFECTS[v]) { add('effects', v); got.push(W.EFFECTS[v].name); }
  }
  tell(`Code redeemed: ${got.join(', ')}`); save(); TrinitySound?.play('paid');
  const all = list.some(x => x[0] === 'heroes'), flags = list.some(x => x[0] === 'banners'), rims = list.some(x => x[0] === 'borders');
  return `<p>${got.map(esc).join('<br>')}</p>${all ? `<div class="gotheroes">${[...Object.keys(PHOTOS).flatMap(h => ['-gold', '-ruby', '-sapphire'].map(e => h + e)), 'efficiency', 'masterwork'].map(x => face(x)).join('')}</div><button class="gold" type="button" data-go="looks">Choose your portrait</button>` : ''}${flags ? `<div class="gotflags">${Object.keys(BANNERS).map(x => `<figure>${banner(x)}<figcaption>${BANNERS[x]}</figcaption></figure>`).join('')}</div>${all ? '' : '<button class="gold" type="button" data-go="looks">Choose your banner</button>'}` : ''}${rims ? `<div class="gotheroes rims">${RANKS.map(r => face(P.photo, r[0])).join('')}</div>${all || flags ? '' : '<button class="gold" type="button" data-go="looks">Choose your border</button>'}` : ''}`;
}
TrinityAccount.ui = { gift, sheet, redraw: () => { if (!$('home').hidden) draw(); }, idle: () => !$('home').hidden && !$('sheet').open && !$('opening').open };
$('home').addEventListener('click', press);
$('sheet').addEventListener('click', e => { if (e.target === $('sheet')) $('sheet').close(); else press(e); });
$('opening').addEventListener('cancel', e => { if ($('open-box').querySelector('.goods:disabled, [data-x=take]')) e.preventDefault(); });
$('sheet-close').addEventListener('click', () => $('sheet').close());
$('b-home').innerHTML = M.word();
}
