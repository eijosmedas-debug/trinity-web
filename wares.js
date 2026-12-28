/* What can be collected: augments, turn tokens, titles, hero portraits and playboards, what the
   products in the shop contain, and the stages of the tournament. No page or browser needed here,
   so tools/test-wares.js can check it. */
(function (root) {
'use strict';

const RARITY = ['green', 'blue', 'red'];
const AUGMENTS = {
  green: ['Moral Dilemma', 'Acceleration', 'Asymmetric Trade', 'Black Knight', 'Chain Reaction', 'Dead Mans Hand', 'EMP Burst', 'Escape Artist', 'First Strike', 'Gambit', 'Minimal Hand', 'Mulligan', 'Revenge', 'Saboteur', 'Second Phase', 'Shell Game', 'Simon Says', 'Immovable Object', 'Snake Oil Salesman'],
  blue: ['Circular Economy', 'Cloning Device', 'Fear of Missing Out', 'Gambit Pro', 'Leverage', 'Lottery Winner', 'Malware', 'One-time Rewind', 'Power Switch', 'Public Transport', 'Quick Draw', 'Risk Management', 'Robin Hood', 'Tax Deduction', 'Calculated Move', 'Roulette', 'Timeloop', 'Void Reactor', 'Interest', 'Extended Mag'],
  red: ['Capitalist', 'Challenger', 'Conqueror', 'Consumer Loan', 'Death Grip', 'Exit Plan', 'Exodia Prep', 'First Aid Kit', 'Gambit High Roller', 'Game Changer', 'Gold Digger', 'Lucky Wheel', 'Momentum', 'No Hablo Ingles', 'Online Guru', 'Phantom Hands', 'Safe Browsing', 'Tour Guide', 'Visionary', 'High Stakes'],
};
const ALL = RARITY.flatMap(r => AUGMENTS[r].map((name, i) => ({ id: `${r}-${i}`, rarity: r, name })));

// Set A of the turn tokens has a gold rim, set B a plain one.
const TOKENS = { origin: 'Origin', blade: 'Blade', segment: 'Segment', triad: 'Triad', runic: 'Runic', gear: 'Gear', chevron: 'Chevron', elemental: 'Elemental', compass: 'Compass', circuit: 'Circuit', crystal: 'Crystal', infinity: 'Infinity', flow: 'Flow', cog: 'Clockwork', orbit: 'Orbit', flame: 'Wildfire', relay: 'Serpent', shard: 'Laurel', sweep: 'Sweep', split: 'Split', credit: 'Credit' };
const SOLD_TOKENS = Object.keys(TOKENS).filter(id => id !== 'credit');      // that one only comes from the battle pass
const HEROES = ['king', 'rogue', 'inventor', 'knight', 'archer', 'laureate', 'sage', 'warrior'];
const EDITIONS = { ruby: 'Ruby', sapphire: 'Sapphire' };
const PORTRAITS = Object.keys(EDITIONS).flatMap(e => HEROES.map(h => `${h}-${e}`));
const SOLD_TITLES = ['Necrosis', 'Champion', 'Master of Trinity', 'High Roller', 'The Collector', 'Night Sovereign', 'The Gilded', 'Kingmaker'];

/* Chances for a card without a guarantee, and for the one that is blue or better. */
const CHANCE = { any: { green: .72, blue: .23, red: .05 }, better: { blue: .85, red: .15 } };
/* The guarantee: at least one red card in every 25. The count (dry) is the number of cards since the last
   pack or box with a red one: up by 5 a pack and 10 a Premium Box, and it starts over when red turns up.
   The red card that always lies in a Premium Box is no luck: it counts as a card, but starts nothing over. */
const SURE = 25, PER = 5;
/* price: in credits, the only way to pay until a payment provider is connected. kr: kept for that day, and shown nowhere. */
const PRODUCTS = [
  { id: 'pack', name: 'Augment Pack', price: 500, kr: 9, packs: 1, text: ['5 augments', '1 is blue or better, guaranteed'] },
  { id: 'box', name: 'Augment Box', price: 3900, kr: 69, packs: 9, text: ['9 Augment Packs, 45 augments', '1 in every pack is blue or better, guaranteed'] },
  { id: 'premium', name: 'Premium Box', price: 7000, kr: 129, packs: 0, text: ['10 augments: 1 red and 3 blue guaranteed', '1 hero portrait, 1 title and 1 turn token', '2 animations', '2 surprises from the whole store'] },
];
/* The loot of a Premium Box: animations and surprises, each with these chances. instead: Vision coins, when you own every one of that rarity. */
const LOOT = { chance: { green: .77, blue: .2, red: .03 }, animations: 2, surprises: 2, instead: { green: 75, blue: 175, red: 400 } };
/* What a surprise can be: [kind, one of these]. Things you own are left out. */
const FINDS = {
  green: [['credit', [500, 800, 1000]], ['vision', [50, 75]], ['xp', [3]]],
  blue: [['credit', [3000]], ['vision', [300]], ['pack', [1]], ['token', SOLD_TOKENS], ['portrait', PORTRAITS], ['board', ['amethyst', 'ember', 'autumn']]],
  red: [['credit', [20000]], ['vision', [1500]], ['board', ['realm']]],
};

const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
function roll(chance, rnd) {
  let x = rnd();
  for (const r of RARITY) if (chance[r] && (x -= chance[r]) < 0) return r;
  return Object.keys(chance)[0];
}
/* One card per rarity in the list, never the same card twice. */
function deal(rarities, rnd) {
  const got = [];
  for (const r of rarities) got.push(pick(ALL.filter(a => a.rarity === r && !got.includes(a)), rnd));
  return got.map(a => a.id).sort((a, b) => RARITY.indexOf(a.split('-')[0]) - RARITY.indexOf(b.split('-')[0]));
}
function pack(rnd = Math.random, dry = 0) {
  const r = [roll(CHANCE.better, rnd), ...Array.from({ length: PER - 1 }, () => roll(CHANCE.any, rnd))];
  if (dry + PER >= SURE && !r.includes('red')) r[PER - 1] = 'red';      // not the first card: that one is blue or better already
  return deal(r, rnd);
}
/* Things already owned are left out until there is nothing new to give: then it is null. */
const fresh = (list, owned, rnd) => pick(list.filter(x => !owned.includes(x)), rnd) ?? null;
function open(id, owned = {}, rnd = Math.random) {
  const p = PRODUCTS.find(x => x.id === id);
  if (p.packs) {
    const packs = [], dry = [owned.dry || 0];      // the count before the first pack, and after each of them
    for (let i = 0; i < p.packs; i++) { packs.push(pack(rnd, dry[i])); dry.push(packs[i].some(c => c.startsWith('red')) ? 0 : dry[i] + PER); }
    return { packs, dry };
  }
  const luck = Array.from({ length: 6 }, () => roll(CHANCE.any, rnd)), was = owned.dry || 0, now = was + 4 + luck.length;
  if (now >= SURE && !luck.includes('red')) luck[5] = 'red';
  const got = { portrait: fresh(PORTRAITS, owned.portraits || [], rnd), title: fresh(SOLD_TITLES, owned.titles || [], rnd), token: fresh(SOLD_TOKENS, owned.tokens || [], rnd) };
  return {
    packs: [deal(['red', 'blue', 'blue', 'blue', ...luck], rnd)], given: 1, dry: [was, luck.includes('red') ? 0 : now],      // given: red cards that come with it
    ...got, loot: loot(owned, got, rnd),
  };
}
/* [{ k: kind, v: which one or how many, r: rarity }], the animations first. */
function loot(owned, got, rnd) {
  const all = [], mine = { effect: [...(owned.effects || [])], token: [...(owned.tokens || []), got.token], portrait: [...(owned.portraits || []), got.portrait], board: [...(owned.boards || [])] };
  const add = (r, finds) => {
    const open = finds.map(([k, l]) => [k, l.filter(v => !mine[k]?.includes(v))]).filter(([, l]) => l.length), f = open.length ? pick(open, rnd) : null, x = f ? { k: f[0], v: pick(f[1], rnd), r } : { k: 'vision', v: LOOT.instead[r], r };
    mine[x.k]?.push(x.v); all.push(x); return x.k;
  };
  for (let i = 0; i < LOOT.animations; i++) { const r = roll(LOOT.chance, rnd); add(r, [['effect', Object.keys(EFFECTS).filter(id => EFFECTS[id].rarity === r)]]); }
  let was = null; for (let i = 0; i < LOOT.surprises; i++) { const r = roll(LOOT.chance, rnd); was = add(r, FINDS[r].filter(([k]) => k !== was)); }      // two different kinds
  return all;
}

/* 32 players at tables of 4. The best two at your table go on, and the final has one winner. */
const STAGES = [
  { name: 'Qualifier #1', left: 32, foes: ['easy', 'medium', 'medium'], through: 2 },
  { name: 'Qualifier #2', left: 16, foes: ['medium', 'defensive', 'smart'], through: 2 },
  { name: 'Playoffs', left: 8, foes: ['smart', 'aggressive', 'medium'], through: 2 },
  { name: 'Grand Final', left: 4, foes: ['smart', 'aggressive', 'smart'], through: 1 },
];
const RIVALS = [['Cassian', 'Mirelle', 'Dorian'], ['Isolde', 'Magnus', 'Selene'], ['Viktor', 'Freya', 'Lucian'], ['Octavia', 'Ragnar', 'Seraphine']];     // who sits at each stage
/* Computer players on the leaderboard: name, games and wins before they met you. Games at your
   table are added to these as they are played. */
const FIELD = [['Seraphine', 412, 143], ['Aurelia', 399, 135], ['Zephyr', 376, 121], ['Ragnar', 388, 121], ['Evander', 402, 118], ['Halvard', 368, 116], ['Morwenna', 367, 115], ['Celeste', 360, 109], ['Octavia', 341, 104], ['Ophelia', 336, 103], ['Valeria', 326, 96], ['Leif', 312, 93], ['Anton', 322, 92], ['Konrad', 300, 87], ['Thalia', 305, 86], ['Lucian', 296, 83], ['Raphael', 281, 74], ['Darius', 275, 73], ['Freya', 270, 71], ['Sigrid', 262, 70], ['Anouk', 249, 66], ['Matteo', 240, 62], ['Colette', 244, 62], ['Viktor', 233, 58], ['August', 214, 52], ['Percival', 211, 51], ['Callum', 196, 49], ['Selene', 198, 47], ['Ingrid', 188, 45], ['Yara', 176, 41], ['Delphine', 183, 41], ['Magnus', 171, 38], ['Vesper', 155, 33], ['Emeric', 150, 32], ['Isolde', 142, 30], ['Kaia', 139, 29], ['Idris', 140, 29], ['Rowan', 133, 28], ['Sabine', 125, 26], ['Leopold', 131, 26], ['Dorian', 118, 22], ['Imani', 100, 19], ['Marlowe', 104, 19], ['Beatrix', 92, 17], ['Mirelle', 95, 17], ['Astrid', 94, 16], ['Felix', 83, 15], ['Zadie', 82, 14], ['Soren', 80, 13], ['Cassian', 74, 12], ['Esme', 59, 10], ['Ines', 68, 10], ['Linnea', 68, 10], ['Corvin', 55, 9], ['Lyra', 61, 9], ['Bastien', 52, 8], ['Nikolai', 57, 8], ['Orion', 48, 7], ['Jasper', 51, 6], ['Hugo', 33, 5], ['Sunniva', 37, 5], ['Noor', 41, 5], ['Atlas', 35, 4], ['Maeve', 37, 4], ['Vega', 26, 3], ['Tobias', 28, 3], ['Caspian', 29, 3], ['Rafe', 31, 3], ['Tilda', 15, 2], ['Wren', 17, 2], ['Odette', 19, 2], ['Nova', 14, 1], ['Juno', 16, 1], ['Pip', 8, 0], ['Silas', 9, 0], ['Oskar', 15, 0]];
/* Playboards: free, for credits or Vision coins, or earned. */
const BOARDS = {
  obsidian: { name: 'Obsidian Hall' },
  grove: { name: 'Emerald Grove', earn: 'Win 10 games', open: p => p.wins >= 10 },
  amethyst: { name: 'Violet Ruins', price: 5000, vision: 800 },
  ember: { name: 'Ember Rift', price: 10000, vision: 1200 },
  autumn: { name: 'Autumn Court', price: 15000, vision: 1600 },
  realm: { name: 'The Kingdom', price: 25000, vision: 2400, legend: true, text: 'Your own walled land in front of you, with rivers, mountains and forest all around. Win a duel, and a wall rises around the portrait you conquered. Take 1st place, and the whole map burns.' },
  citadel: { name: 'The Citadel', earn: 'Win a tournament', open: p => p.tournament > 0 },
  gilded: { name: 'Gilded Hall', earn: 'Reach tier 50 of the battle pass', open: p => p.boards.includes('gilded') },
};
/* Effects: animations worn instead of the standard ones. slot: which moment they take over, for what you do yourself.
   Drawn in effects.js. The rarer, the bigger the show; the price goes by the rarity. */
const SLOTS = {
  duel: { name: 'Duel start', base: 'Shattered Rift', text: 'The table cracks like glass, all the way from you to them, and frost covers everyone else.', when: 'When you challenge somebody with two 11s' },
  finish: { name: 'Duel win', base: 'The Gunshot', text: 'You draw a revolver, and one shot settles it.', when: 'When you have won a duel' },
  win: { name: 'Victory', base: 'Golden Rain', text: 'Credits burst out of your hand, rain over the whole table and come home to you.', when: 'When you empty your hand first' },
  eight: { name: 'Skip with an 8', base: 'The Seal', text: 'A red seal lands on them, and is crossed out.', when: 'On everyone your 8 skips' },
  seven: { name: 'Draw 2 with a 7', base: 'Plain Blow', text: 'The bill grows with every 7, and hits harder each time.', when: 'On whoever must answer your 7' },
  six: { name: 'Play again with a 6', base: 'Golden Circle', text: 'A golden arrow draws a circle around the middle of the table.', when: 'When a 6 lets you play again' },
  five: { name: 'Discard with a 5', base: 'Red Fire', text: 'The card burns up, and rises from its embers on the discard pile.', when: 'On the cards you discard with a 5' },
  revive: { name: 'Death Grip', base: 'Holy Light', text: 'A pillar of light and a pair of wings lift them up.', when: 'On the player you bring back with Death Grip' },
  next: { name: 'Next game', base: 'Scorched Earth', text: 'The screen burns away, and the ashes fall off the next table.', when: 'On the way from the score to the next game' },
  four: { name: 'Colour with a 4', base: 'Plain Colour', text: 'The colour spreads like a drop in a pond.', when: 'Over the whole table, in the colour you choose' },
  zero: { name: 'Eliminate with four 0s', base: 'The Verdict', text: 'A seal burns under their hand, four blades strike as one, and the blow tears their cards apart.', when: 'On whoever you eliminate with all four 0s' },
  one: { name: 'Swap piles with a 1', base: 'Twin Bolts', text: 'Two yellow bolts leap to the new pile and strike it at random. If the piles swap back, they strike back.', when: 'Between the play piles when you play a 1' },
  ten: { name: 'Reverse with a 10', base: 'Coin Toss', text: 'The token is tossed, turns over and rolls to rest.', when: 'Around the turn token when you play a 10' },
};
const EFFECTS = {
  carpet: { name: 'Red Carpet', slot: 'duel', rarity: 'red', text: 'Rolled out from you to them, with Broadway lights along both sides and the press in the distance.' },
  shadow: { name: 'Umbral Gale', slot: 'duel', rarity: 'ultimate', text: 'A bolt of shadow, and then a wind of it that blows between you, with smoke filling the room, until the duel is over.' },
  harpoon: { name: 'Harpoon Chains', slot: 'duel', rarity: 'red', text: 'Two chains drag them into the duel, and when they let go, the air of the whole table is dragged after them.' },
  lights: { name: 'Fight Night', slot: 'duel', rarity: 'green', text: 'Lights out, two spotlights and the bell.' },
  laser: { name: 'Laser Beam', slot: 'finish', rarity: 'red', text: 'Locks on, charges up and blasts their hand away.' },
  hole: { name: 'Black Hole', slot: 'finish', rarity: 'red', text: 'Light itself bends around it. It draws their cards out long and thin, swallows them one by one, and collapses.' },
  sword: { name: 'Skyfall', slot: 'finish', rarity: 'red', text: 'A great sword hangs over them. It is stabbed through their cards into the earth, driven in deeper, and tears the ground open.' },
  overload: { name: 'Overload', slot: 'finish', rarity: 'red', text: 'Strike after strike of lightning from your hand, until their cards are ash and a ring of smoke rolls out from them.' },
  arrows: { name: 'Rain of Arrows', slot: 'finish', rarity: 'blue', text: 'The sky fills with arrows. Wave after wave stays stuck in the table and their cards, until the last one tears them apart.' },
  disco: { name: 'Disco Inferno', slot: 'win', rarity: 'red', text: 'A mirror ball, sound waves and a groove of its own.' },
  fireworks: { name: 'Fireworks', slot: 'win', rarity: 'blue', text: 'Rockets over the whole table.' },
  lanterns: { name: 'Night of Lanterns', slot: 'win', rarity: 'blue', text: 'Paper lanterns rise into a quiet sky.' },
  bolts: { name: 'Golden Lightning', slot: 'win', rarity: 'green', text: 'Three bolts strike your name and draw the winner’s box.' },
  cannon: { name: 'Cannonball', slot: 'seven', rarity: 'blue', text: 'The bill arrives by cannon.' },
  bats: { name: 'Swarm of Bats', slot: 'seven', rarity: 'green', text: 'They fly from your hand to theirs.' },
  fork: { name: 'Forked Lightning', slot: 'six', rarity: 'blue', text: 'Leaps from your hand and strikes your 6 on the pile, on a new side every time.' },
  ghost: { name: 'Ghost Fire', slot: 'five', rarity: 'green', text: 'A cold flame, the colour of the sea.' },
  dust: { name: 'Turned to Dust', slot: 'five', rarity: 'blue', text: 'The card crumbles, and the wind takes it.' },
  shards: { name: 'Shattered', slot: 'five', rarity: 'blue', text: 'Cracks, and breaks into pieces.' },
  abyss: { name: 'The Void', slot: 'five', rarity: 'red', text: 'A hole opens and swallows the card.' },
  storm: { name: 'Violet Storm', slot: 'revive', rarity: 'red', text: 'Purple lightning strikes them, and they come back in a blast.' },
  shark: { name: 'Maelstrom', slot: 'next', rarity: 'red', text: 'A whirlpool, a great wave, and the deep sea cracks the glass.' },
  whirl: { name: 'The Whirl', slot: 'next', rarity: 'blue', text: 'A portal drags the whole table in, and then breaks like glass.' },
  deck: { name: 'Full Deck', slot: 'next', rarity: 'blue', text: 'A whole deck covers the screen, card by card.' },
  drapes: { name: 'Grand Curtain', slot: 'next', rarity: 'green', text: 'Heavy red velvet closes, and opens on the next act.' },
  realms: { name: 'The Four Realms', slot: 'four', rarity: 'red', text: 'Every colour has a world of its own: embers, crystal, thunder and a clover grove.' },
  aurora: { name: 'Northern Lights', slot: 'four', rarity: 'blue', text: 'Curtains of light over the whole table, in your colour.' },
  silk: { name: 'Royal Silk', slot: 'four', rarity: 'green', text: 'Heavy silk in slow folds.' },
  hall: { name: 'The Grand Hall', slot: 'four', rarity: 'green', text: 'Art deco fans, inlaid in the floor.' },
  rewind: { name: 'Borrowed Time', slot: 'zero', rarity: 'red', text: 'They are turned back in time: cards fade in and out of their hand, faster and faster, until it blows up.' },
  wake: { name: 'The Wake', slot: 'one', rarity: 'blue', text: 'A wake runs through the water from one pile to the other.' },
  clock: { name: 'Turning Tide', slot: 'ten', rarity: 'blue', text: 'Two arrows sweep round the token: red against the clock, green with it.' },
};
const EFFECT_PRICE = { green: { price: 3000, vision: 300 }, blue: { price: 7000, vision: 700 }, red: { price: 15000, vision: 1500 }, ultimate: { price: 30000, vision: 3000 } };      // Ultimate: only from the shop, never in a box
const effectPrice = id => EFFECT_PRICE[EFFECTS[id].rarity];
/* Vision coins: what a spare copy of an augment gives, what a missing one costs to craft, and what else they buy.
   With these numbers the first red card can be crafted after about 22 packs and the collection is complete after about
   64 (without crafting: about 160). One copy of every augment always stays. */
const VISION = { gives: { green: 10, blue: 30, red: 120 }, craft: { green: 80, blue: 240, red: 1200 }, price: { token: 250, title: 300, portrait: 500 } };
const rarityOf = id => id.split('-')[0];
/* The spare copies in a collection {id: copies}: how many of each colour, all together, and what they are worth. */
function spares(augs) {
  const s = { green: 0, blue: 0, red: 0, n: 0, worth: 0 };
  for (const [id, k] of Object.entries(augs)) if (k > 1) { s[rarityOf(id)] += k - 1; s.n += k - 1; s.worth += (k - 1) * VISION.gives[rarityOf(id)]; }
  return s;
}
const PRIZES = [30000, 12000, 4000, 4000];      // of a pool of 50,000 credits

/* What a match gives, for the level and for the battle pass: the time at the table and the place you come in. Time in
   which nothing happens for more than a minute is not counted (home.js). A set is won with two games won in Mayhem. */
const XP = { minute: 50, most: 30, beaten: 150, win: 400, set: 1000, boost: .5 };
/* Death Grip: for every player you bring back, XP and credits. If you were the one who eliminated them, rank points as well
   (a win gives 24). */
const GRIP = { xp: 100, coins: 25, points: 10 };
/* What you do to the others, on top of your place: for every player you eliminate yourself (each counts once a game), for
   winning with all four 6s, and for eliminating everybody at the table yourself, when there are at least two of them. */
const FEATS = { felled: { xp: 100, points: 5 }, sixes: { xp: 500, points: 15 }, all: { xp: 1000, points: 30, least: 2 } };
/* The parts of a match, [what, XP, rank points]. ranked: whether points are given at all. */
function matchXP({ ms = 0, of, place, set = false, boost = false, raised = 0, felled = 0, sixes = false, ranked = true }) {
  const min = Math.min(XP.most, ms / 60000), parts = [], add = (what, xp, points = 0) => { xp = Math.round(xp / 10) * 10; if (xp > 0) parts.push([what, xp, ranked ? points : 0]); };
  add(`${Math.max(1, Math.round(min))} min at the table`, min * XP.minute);
  add(`${of - place} ${of - place === 1 ? 'player' : 'players'} beaten`, (of - place) * XP.beaten);
  if (place === 1) add('Victory', XP.win);
  if (sixes) add('All four 6s', FEATS.sixes.xp, FEATS.sixes.points);
  if (felled) add(`${felled} ${felled === 1 ? 'player' : 'players'} eliminated`, felled * FEATS.felled.xp, felled * FEATS.felled.points);
  if (felled >= FEATS.all.least && felled === of - 1) add('You eliminated everyone', FEATS.all.xp, FEATS.all.points);
  if (set) add('Mayhem set won', XP.set);
  if (raised) add(`${raised} ${raised === 1 ? 'player' : 'players'} brought back`, raised * GRIP.xp);
  if (boost) add('XP boost', parts.reduce((s, x) => s + x[1], 0) * XP.boost);
  return { parts, total: parts.reduce((s, x) => s + x[1], 0), points: parts.reduce((s, x) => s + x[2], 0) };
}
/* The battle pass. Tier 1 is open from the start, and every STEP of XP opens the next. A reward is a kind and what it is:
   packs and boxes to open, credits, a number of matches with an XP boost, or something to wear, which can be switched on and off. */
const TIERS = [
  ['pack'], ['credit', 200], ['xp', 3], ['credit', 200], ['title', 'Wayfarer'], ['pack'], ['credit', 300], ['token', 'blade'], ['pack'], ['token', 'credit'],
  ['credit', 300], ['pack'], ['xp', 3], ['credit', 300], ['portrait', 'knight-ruby'], ['pack'], ['credit', 300], ['token', 'runic'], ['pack'], ['bg', 'gilded'],
  ['credit', 400], ['pack'], ['xp', 4], ['credit', 400], ['title', 'Keeper of the Gate'], ['pack'], ['credit', 400], ['token', 'compass'], ['pack'], ['premium'],
  ['credit', 500], ['pack'], ['xp', 5], ['credit', 500], ['portrait', 'sage-sapphire'], ['pack'], ['credit', 500], ['token', 'infinity'], ['pack'], ['box'],
  ['credit', 600], ['pack'], ['xp', 5], ['credit', 600], ['title', 'Lord of the Citadel'], ['pack'], ['credit', 800], ['pack'], ['credit', 1000], ['board', 'gilded'],
];
const PASS = { season: 1, name: 'The Gilded Road', line: 'Fifty steps to the citadel.', step: 1500, tiers: TIERS, instead: 500 };      // instead: credits for something you have already
const PASS_TITLES = TIERS.filter(t => t[0] === 'title').map(t => t[1]);
/* How far some XP takes you: the tier you are on, and the way to the next. */
function passAt(xp) { const top = TIERS.length, tier = Math.min(top, 1 + Math.floor(xp / PASS.step)); return { tier, at: tier === top ? PASS.step : xp % PASS.step, of: PASS.step, done: tier === top }; }

/* Quests of the week: three out of these, others every week. key: what is counted. They give XP and a few Vision coins. */
const WEEKLY = [
  { id: 'win', text: 'Win 5 matches', of: 5, xp: 1500, vision: 30 }, { id: 'cards', text: 'Play 150 cards', of: 150, xp: 1000, vision: 20 }, { id: 'set', text: 'Win 2 Mayhem sets', of: 2, xp: 1500, vision: 40 },
  { id: 'match', text: 'Finish 12 matches', of: 12, xp: 1200, vision: 25 }, { id: 'duel', text: 'Win 3 duels', of: 3, xp: 1200, vision: 30 }, { id: 'air', text: 'Finish 4 Airstrike matches', of: 4, xp: 1000, vision: 25 },
  { id: 'beat', text: 'Finish ahead of 20 players', of: 20, xp: 1200, vision: 25 }, { id: 'min', text: 'Play for 60 minutes', of: 60, xp: 1000, vision: 20 }, { id: 'crowd', text: 'Win against 4 or more opponents', of: 1, xp: 1200, vision: 30 },
];
/* The number of the week, which begins on a Monday. */
const weekOf = (d = new Date()) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7);
const weeklyFor = week => [0, 1, 2].map(k => WEEKLY[(week % 3 + k * 3) % WEEKLY.length]);
/* Challenges run over all you ever play. Each has three steps, and every step pays once. at(p): how far the player is. */
const STEPS = [{ xp: 1000, vision: 40 }, { xp: 3000, vision: 100 }, { xp: 8000, vision: 250 }];
const CHALLENGES = [
  { id: 'veteran', name: 'Veteran', icon: 'cards', text: n => `Finish ${n} matches`, goals: [25, 100, 300], at: p => p.games },
  { id: 'victor', name: 'Victor', icon: 'crown', text: n => `Win ${n} matches`, goals: [10, 40, 120], at: p => p.wins },
  { id: 'sets', name: 'Master of Mayhem', icon: 'laurel', text: n => `Win ${n} Mayhem sets`, goals: [3, 15, 50], at: p => p.sets },
  { id: 'duelist', name: 'Duelist', icon: 'swords', text: n => `Win ${n} duels`, goals: [5, 25, 100], at: p => p.duelWins },
  { id: 'streak', name: 'Untouchable', icon: 'bars', text: n => `Win ${n} matches in a row`, goals: [3, 5, 8], at: p => p.longest },
  { id: 'storm', name: 'Stormbringer', icon: 'flag', text: n => `Win ${n} Airstrike matches`, goals: [3, 15, 50], at: p => p.airWins },
  { id: 'crowd', name: 'Against the Many', icon: 'people', text: n => `Win ${n} matches against 5 opponents`, goals: [2, 10, 30], at: p => p.crowd },
  { id: 'comeback', name: 'Comeback', icon: 'pass', text: n => `Win ${n} matches after being 6 or more cards behind`, goals: [2, 8, 20], at: p => p.underdog },
  { id: 'hand', name: 'Card Shark', icon: 'cards', text: n => `Play ${n.toLocaleString('en-US')} cards`, goals: [500, 2500, 10000], at: p => p.cards },
  { id: 'cup', name: 'Contender', icon: 'trophy', text: n => `Win ${n} tournament matches`, goals: [3, 10, 25], at: p => p.cupWins },
  { id: 'collector', name: 'Collector', icon: 'eye', text: n => `Find ${n} different augments`, goals: [20, 40, 59], at: p => Object.keys(p.augs).length },
];

const api = { GRIP, FEATS, SLOTS, EFFECTS, effectPrice, RARITY, AUGMENTS, ALL, TOKENS, SOLD_TOKENS, XP, matchXP, PASS, PASS_TITLES, passAt, WEEKLY, weekOf, weeklyFor, CHALLENGES, STEPS, HEROES, EDITIONS, PORTRAITS, SOLD_TITLES, CHANCE, LOOT, SURE, PER, PRODUCTS, STAGES, RIVALS, FIELD, BOARDS, PRIZES, VISION, rarityOf, spares, open };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.TrinityWares = api;
})(typeof self !== 'undefined' ? self : this);
