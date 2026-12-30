/* The names of the game modes, each in lettering of its own. Every alphabet holds only the letters its name needs.
   Shapes only, so they are sharp at every size. Letters are 100 units high. */
(function (root) {
'use strict';
let nth = 0;
/* Letters side by side: [x, letter, place in the word]. */
function row(font, text, gap, space = 34) {
  let x = 0; const at = [];
  [...text].forEach((c, i) => { if (c === ' ') { x += space - gap; return; } at.push([x, font[c], i]); x += font[c][0] + gap; });
  return { at, w: x - gap };
}
const svg = (cls, x, y, w, h, inner) => `<svg class="ti ${cls}" viewBox="${x} ${y} ${w} ${h}" style="--r:${(w / h).toFixed(3)}" aria-hidden="true">${inner}</svg>`;
const fade = (id, stops, more = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${more}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;

/* Base game: tall art deco lines with a dark line down the middle. */
const DECO = {
  B: [58, 'M9 8V92H27C45 92 50 83 50 69S43 47 27 47H9M9 8H25C40 8 44 15 44 27S39 47 25 47'], A: [60, 'M8 100V36C8 16 17 8 30 8S52 16 52 36V100M8 64H52'],
  S: [58, 'M50 30C50 14 41 8 29 8S8 15 8 28C8 52 50 46 50 71C50 86 42 92 29 92S7 86 7 69'], E: [50, 'M50 8H9V92H50M9 64H42'],
  G: [60, 'M52 32C51 15 43 8 31 8C14 8 8 21 8 50S14 92 31 92C46 92 52 83 52 60H31'], M: [76, 'M8 100V8H14L38 60 62 8H68V100'],
};
function classic() {
  const r = row(DECO, 'BASE GAME', 13), id = 'ti' + ++nth, d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" d="${p}"/>`).join('');
  return svg('ti-base', -2, -2, r.w + 4, 104, `<defs>${fade(id, [[0, '#fff0c4'], [.5, '#eab65c'], [1, '#a86a22']], `gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"`)}</defs><g fill="none" stroke-miterlimit="6"><g stroke="url(#${id})" stroke-width="16">${d}</g><g stroke="#1d130a" stroke-width="3.4">${d}</g></g>`);
}

/* Airstrike: slanted jet lettering, cut by the speed, and a missile for an I. */
const JET = {
  A: [66, 'M22 0H46L66 100H45L41 79H25L21 100H0ZM28 61H38.500L33.500 32Z'], I: [21, 'M0 0H21V100H0Z'], R: [64, 'M0 0H46L62 16V44L52 56 64 100H42L32 61H21V100H0ZM21 19V43H36L41 38V24L36 19Z'],
  S: [62, 'M16 0H62V19H26L21 24V35L26 40H48L62 54V84L46 100H0V81H36L41 76V65L36 60H14L0 46V16Z'], T: [64, 'M0 0H64V20H42.500V100H21.500V20H0Z'], K: [66, 'M0 0H21V40L42 0H66L42 47 67 100H43L27 64 21 74V100H0Z'],
  E: [56, 'M0 0H56V19H21V40H49V58H21V81H56V100H0Z'], O: [62, 'M16 0H46L62 16V84L46 100H16L0 84V16ZM21 24V76L26 81H36L41 76V24L36 19H26Z'], M: [84, 'M0 0H24L42 44 60 0H84V100H63V42L49 78H35L21 42V100H0Z'],
  U: [62, 'M0 0H21V76L26 81H36L41 76V0H62V84L46 100H16L0 84Z'], G: [62, 'M16 0H46L62 16V34H41V24L36 19H26L21 24V76L26 81H36L41 76V64H31V46H62V84L46 100H16L0 84V16Z'], '!': [31, 'M15.500-20C24-8 26 4 26 18V66L35 88V100L22 90H9L-4 100V88L5 66V18C5 4 7-8 15.500-20Z'],
};
function airstrike() {
  const r = row(JET, 'AIRSTR!KE', 8), id = 'ti' + ++nth, shot = r.at.find(a => a[2] === 6)[0] + 15.5;
  const d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${p}"/>`).join('');
  return svg('ti-air', -44, -24, r.w + 72, 146, `<defs>${fade(id, [[0, '#fff3cf'], [.34, '#ffb52e'], [.68, '#ff5a1c'], [1, '#c3121f']], 'gradientUnits="userSpaceOnUse" x1="0" y1="-12" x2="0" y2="102"')}<mask id="${id}m"><path fill="#fff" d="M-90-60H${r.w + 90}V170H-90Z"/><path fill="#000" d="M-60 47H${r.w * .3}L-60 53ZM-60 27H${r.w * .13}L-60 31.500ZM-60 70H${r.w * .18}L-60 75Z"/></mask></defs>
    <g transform="skewX(-13) translate(12)"><path fill="#ff7a24" d="M-52 26H-10V32H-38ZM-34 46H-6V54H-24ZM-46 70H-14V76H-34Z"/><g stroke="#2a0705" stroke-width="9" stroke-linejoin="round" fill="#2a0705">${d}</g><g fill="url(#${id})" mask="url(#${id}m)">${d}</g>
    <circle cx="${shot}" cy="22" r="5.500" fill="#7b1210"/><path class="burn" fill="#ffd35e" d="M${shot - 8} 93H${shot + 8}L${shot} 119Z"/></g>`);
}

/* Battle Royale: engraved court lettering with thick and thin lines, and the crown on the O. */
const foot = (x, w = 18, y0 = 0, y1 = 100) => `M${x - 8} ${y0}H${x + w + 8}C${x + w + 1} ${y0 + 4} ${x + w} ${y0 + 8} ${x + w} ${y0 + 15}V${y1 - 15}C${x + w} ${y1 - 8} ${x + w + 1} ${y1 - 4} ${x + w + 8} ${y1}H${x - 8}C${x - 1} ${y1 - 4} ${x} ${y1 - 8} ${x} ${y1 - 15}V${y0 + 15}C${x} ${y0 + 8} ${x - 1} ${y0 + 4} ${x - 8} ${y0}Z`;
const COURT = {
  B: [66, foot(8), 'M20 0H36C53 0 60 10 60 24 60 36 54 44 44 47 58 50 66 59 66 73 66 90 56 100 37 100H20V93H32C42 93 46 86 46 73S42 51 31 51H22V44H30C39 44 42 37 42 25S39 7 30 7H20Z'],
  A: [78, 'M37-3H43L69 86C71 93 73 97 80 100H43C49 97 50 93 48 86L43 68H22L18 82C16 91 18 97 26 100H-2C5 97 8 91 11 82ZM24 61H41L33 31Z'],
  T: [72, foot(27), 'M2 0H70L73 28C67 13 60 8 48 8H24C12 8 5 13-1 28Z'], L: [60, foot(8), 'M20 92H36C48 92 54 86 60 70L57 100H20Z'],
  E: [62, foot(8), 'M20 0H56L58 24C52 12 46 8 36 8H20ZM22 45H32C38 45 41 42 43 34V64C41 56 38 53 32 53H22ZM20 92H36C48 92 55 87 61 72L58 100H20Z'],
  R: [74, foot(8), 'M20 0H37C55 0 63 11 63 27 63 41 57 49 46 53L62 84C66 92 70 97 78 100H54C50 98 48 95 46 90L29 55H22V47H30C40 47 44 40 44 27S40 7 30 7H20Z'],
  O: [68, 'M34 26C54 26 68 41 68 63S54 101 34 101 0 86 0 63 14 26 34 26ZM34 33C24 33 19 44 19 63S24 94 34 94 49 83 49 63 44 33 34 33Z'],
  Y: [76, 'M-3 0H34C27 3 26 7 29 13L45 46 58 15C62 7 60 3 52 0H79C72 3 69 7 65 14L48 53V85C48 92 49 96 56 100H22C29 96 30 92 30 85V55L9 14C6 7 3 3-3 0Z'],
};
const CROWN = 'M9 20 2-5 19 6 34-16 49 6 66-5 59 20Z';
function royale() {
  const r = row(COURT, 'BATTLE ROYALE', 9, 40), id = 'ti' + ++nth, o = r.at.find(a => a[2] === 8)[0];
  const d = r.at.map(([x, [, ...p]]) => `<g transform="translate(${x})">${p.map(q => `<path fill-rule="evenodd" d="${q}"/>`).join('')}</g>`).join('');
  return svg('ti-royal', -14, -24, r.w + 28, 134, `<defs>${fade(id, [[0, '#fffbe6'], [.42, '#ffd774'], [.56, '#c4862a'], [1, '#ffe19a']], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"')}</defs>
    <g fill="#5d0d1a" stroke="#5d0d1a" stroke-width="10" stroke-linejoin="round">${d}<path transform="translate(${o})" d="${CROWN}"/></g><g fill="url(#${id})">${d}</g><g transform="translate(${o})"><path fill="#ff4058" d="${CROWN}"/><path fill="#ffe9ad" d="M9 14.500H59V20H9Z"/><circle cx="2" cy="-7" r="4" fill="#ffe9ad"/><circle cx="34" cy="-17" r="4.500" fill="#ffe9ad"/><circle cx="66" cy="-7" r="4" fill="#ffe9ad"/></g>`);
}

/* Domination: heavy blocks cut in two, like the hand that is, with a flag planted for the first I. */
const BLOCK = {
  D: [72, 'M0 0H50L72 22V78L50 100H0ZM24 23V77H40L48 69V31L40 23Z'], O: [74, 'M22 0H52L74 22V78L52 100H22L0 78V22ZM32 23 24 31V69L32 77H42L50 69V31L42 23Z'],
  M: [92, 'M0 0H26L46 42 66 0H92V100H68V46L53 78H39L24 46V100H0Z'], N: [76, 'M0 0H25L52 54V0H76V100H51L24 46V100H0Z'], A: [76, 'M24 0H52L76 100H51L47.500 83H28.500L25 100H0ZM32.500 64H43.500L38 36Z'],
  T: [72, 'M0 0H72V23H48V100H24V23H0Z'], I: [24, 'M0 0H24V100H0Z'], '!': [24, 'M3-30H15V0H24V100H0V0H3Z'],
  B: [70, 'M0 0H50L68 16V38L57 49 70 61V84L52 100H0ZM24 22V40H40L45 36V26L40 22ZM24 60V78H42L47 74V64L42 60Z'], K: [76, 'M0 0H24V38L48 0H76L46 47 76 100H48L24 60V100H0Z'], R: [74, 'M0 0H50L70 18V46L54 60 74 100H47L30 63H24V100H0ZM24 22V42H40L46 37V27L40 22Z'],
  G: [72, 'M22 0H52L72 20V34H48V30L41 23H32L24 31V69L32 77H42L48 71V63H36V44H72V80L52 100H22L0 78V22Z'], W: [108, 'M0 0H24L34 60 44 14H64L74 60 84 0H108L88 100H64L54 54 44 100H20Z'],
};
function domination() {
  const r = row(BLOCK, 'DOM!NATION', 8), id = 'ti' + ++nth, f = r.at.find(a => a[2] === 3)[0], W = r.w + 30;
  const d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${p}"/>`).join(''), flag = `M${f + 15}-29C${f + 32}-37 ${f + 44}-20 ${f + 64}-29L${f + 56}-17 ${f + 64}-6C${f + 44} 2 ${f + 32}-14 ${f + 15}-6Z`;
  return svg('ti-dom', -7, -38, r.w + 18, 147, `<defs>${fade(id, [[0, '#ffffff'], [.5, '#d9b6ff'], [1, '#a45cff']], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="58"')}${fade(id + 'b', [[0, '#8a3df0'], [1, '#45138f']], 'gradientUnits="userSpaceOnUse" x1="0" y1="48" x2="0" y2="100"')}
    <clipPath id="${id}u"><path d="M-20-60H${W}V44L-20 57Z"/></clipPath><clipPath id="${id}l"><path d="M-20 63.500 ${W} 50.500V130H-20Z"/></clipPath></defs>
    <g fill="#1a0836" stroke="#1a0836" stroke-width="9" stroke-linejoin="round">${d}<path d="${flag}"/></g><g fill="url(#${id})" clip-path="url(#${id}u)">${d}</g><g fill="url(#${id}b)" clip-path="url(#${id}l)"><g transform="translate(4)">${d}</g></g><path class="flag" fill="#ff5fae" d="${flag}"/>`);
}

/* Arena: the heavy blocks as sunlit stone, on a row of arches. */
BLOCK.E = [62, 'M0 0H62V22H24V39H54V60H24V78H62V100H0Z'];
function arena() {
  const r = row(BLOCK, 'ARENA', 9), id = 'ti' + ++nth, d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${p}"/>`).join(''), n = Math.round(r.w / 26), s = r.w / n;
  const arches = Array.from({ length: n }, (_, k) => { const x = k * s + s * .24, w = s * .52; return `M${x.toFixed(1)} 124V${(110 + w / 2).toFixed(1)}A${(w / 2).toFixed(1)} ${(w / 2).toFixed(1)} 0 0 1 ${(x + w).toFixed(1)} ${(110 + w / 2).toFixed(1)}V124Z`; }).join('');
  return svg('ti-arena', -8, -8, r.w + 16, 140, `<defs>${fade(id, [[0, '#fff3d2'], [.5, '#e8bd72'], [1, '#a8683a']], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="124"')}</defs>
    <g fill="#4a160c" stroke="#4a160c" stroke-width="12" stroke-linejoin="round">${d}<path d="M0 106H${r.w}V124H0Z"/></g><g fill="url(#${id})">${d}<path fill-rule="evenodd" d="M0 105H${r.w}V124H0Z${arches}"/></g>`);
}

/* The newer modes, and the modifiers in gold: the same heavy blocks, each in its own metal. */
Object.assign(BLOCK, { C: [70, 'M22 0H50L70 20V34H47V30L40 23H32L24 31V69L32 77H40L47 70V64H70V80L50 100H22L0 78V22Z'], L: [60, 'M0 0H24V77H60V100H0Z'], S: [68, 'M20 0H66V22H30L24 27V33L30 39H50L68 56V82L50 100H2V78H38L44 73V67L38 61H18L0 44V18Z'],
  U: [74, 'M0 0H24V69L32 77H42L50 69V0H74V78L52 100H22L0 78Z'], Y: [76, 'M0 0H26L38 34 50 0H76L50 62V100H26V62Z'], H: [74, 'M0 0H24V38H50V0H74V100H50V62H24V100H0Z'] });
function block(cls, text, stops, edge) {
  const r = row(BLOCK, text, 8), id = 'ti' + ++nth, d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${p}"/>`).join('');
  return svg(cls, -8, -8, r.w + 16, 118, `<defs>${fade(id, stops, 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"')}</defs><g fill="${edge}" stroke="${edge}" stroke-width="12" stroke-linejoin="round">${d}</g><g fill="url(#${id})">${d}</g>`);
}
const colosseum = () => block('ti-blk', 'COLOSSEUM', [[0, '#fff0d8'], [.5, '#e0793c'], [1, '#8c2414']], '#2e0b06'), betrayer = () => block('ti-blk', 'BETRAYER', [[0, '#ffd9dc'], [.5, '#e2334a'], [1, '#6d0a24']], '#26040d');
const reload = () => block('ti-blk', 'RELOAD', [[0, '#eafff4'], [.5, '#4fd6a0'], [1, '#13705a']], '#04231c'), armsrace = () => block('ti-blk', 'ARMS RACE', [[0, '#fbffd6'], [.5, '#c6d23c'], [1, '#5f7414']], '#1c2206'), doubledown = () => block('ti-blk', 'DOUBLE DOWN', [[0, '#e6f6ff'], [.5, '#4fa6f2'], [1, '#1c3f9c']], '#06122e');
const gold = name => block('ti-mod', name.toUpperCase(), [[0, '#fff6cf'], [.45, '#f6c64c'], [.55, '#c98a22'], [1, '#ffe08a']], '#241503');

/* Banking War: the heavy blocks struck in gold, on green, with the edge of a coin. */
function banking() {
  const r = row(BLOCK, 'BANKING WAR', 8), id = 'ti' + ++nth;
  const d = r.at.map(([x, [, p]]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${p}"/>`).join('');
  return svg('ti-bank', -8, -8, r.w + 16, 122, `<defs>${fade(id, [[0, '#fff8cf'], [.45, '#ffd05a'], [.55, '#d8962a'], [1, '#ffdf8a']], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100"')}</defs>
    <g fill="#0b5a34" stroke="#0b5a34" stroke-width="13" stroke-linejoin="round"><g transform="translate(0 6)">${d}</g></g><g fill="none" stroke="#5fe39a" stroke-width="3" stroke-dasharray="3 7" transform="translate(0 100) scale(1 1)"><path d="M0 9.500H${r.w}"/></g><g fill="url(#${id})">${d}</g>`);
}

/* Mayhem: fat, bouncing letters in the colours of the three kinds of augments. Every letter is on its own, so it can hop. */
const FUN = { M: [84, 'M12 90 18 14 42 60 66 14 72 90'], A: [76, 'M10 90 38 12 66 90M22 65H54'], Y: [72, 'M10 12 36 52 62 12M36 52V90'], H: [70, 'M12 12V90M58 12V90M12 52H58'], E: [64, 'M54 13H13V89H56M13 51H46'] };
const TONES = [['#5fe07a', '#1f8f43', '#d8ffdc'], ['#55b4ff', '#1b62c4', '#dcf1ff'], ['#ff5f5a', '#b3161f', '#ffe0da']], TILT = [-9, 6, -5, 8, -7, 5], DROP = [4, -5, 5, -4, 3, -3];
function mayhem() {
  return `<span class="ti-may" aria-hidden="true">${[...'MAYHEM'].map((c, i) => {
    const [w, p] = FUN[c], [a, b, hi] = TONES[i % 3], id = 'ti' + ++nth;
    return `<i style="--i:${i};--tilt:${TILT[i]}deg;--drop:${DROP[i]}%"><svg viewBox="-12 -12 ${w + 24} 126" style="--r:${((w + 24) / 126).toFixed(3)}"><defs>${fade(id, [[0, a], [1, b]], 'gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="100"')}</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path stroke="#0f0a0c" stroke-width="43" d="${p}" transform="translate(0 4)"/><path stroke="#fff4dc" stroke-width="36" d="${p}"/><path stroke="url(#${id})" stroke-width="26" d="${p}"/><path stroke="${hi}" stroke-width="5" d="${p}" transform="translate(-5 -5)" opacity=".85"/></g></svg></i>`;
  }).join('')}<b></b><b></b><b></b></span>`;
}

/* ARAM: the letters of Mayhem on the drums of a slot machine. */
FUN.R = [74, 'M12 90V13H36C62 13 62 53 36 53H12M35 53 62 90'];
function aram() {
  return `<span class="ti-may ti-slot" aria-hidden="true">${[...'ARAM'].map((c, i) => {
    const [w, p] = FUN[c], [a, b, hi] = [...TONES, ['#ffd86a', '#c07a1a', '#fff6d6']][i], id = 'ti' + ++nth, x = (w - 96) / 2;
    return `<i style="--i:${i}"><svg viewBox="${x - 5} -20 106 142" style="--r:${(106 / 142).toFixed(3)}"><defs>${fade(id, [[0, a], [1, b]], 'gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="100"')}${fade(id + 'd', [[0, '#050304'], [.3, '#3a2417'], [.5, '#5a3a22'], [.7, '#3a2417'], [1, '#050304']])}${fade(id + 'g', [[0, '#ffe9ae'], [.5, '#b9782c'], [1, '#ffd98a']])}</defs><rect x="${x}" y="-15" width="96" height="132" rx="15" fill="url(#${id}d)" stroke="url(#${id}g)" stroke-width="8"/><g class="face" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(${w * .11} 6) scale(.78 .86)"><path stroke="#0f0a0c" stroke-width="36" d="${p}"/><path stroke="url(#${id})" stroke-width="24" d="${p}"/><path stroke="${hi}" stroke-width="5" d="${p}" transform="translate(-4 -4)" opacity=".85"/></g></g></svg></i>`;
  }).join('')}</span>`;
}

/* All Random: the letters of Mayhem, thrown like dice. */
Object.assign(FUN, { L: [60, 'M14 12V88H54'], N: [74, 'M12 90V14L62 88V12'], D: [74, 'M13 13V89H30C72 89 72 13 30 13Z'], O: [78, 'M39 12C3 12 3 90 39 90S75 12 39 12Z'] });
function random() {
  const r = row(FUN, 'ALL RANDOM', 24, 52), id = 'ti' + ++nth;
  return svg('ti-rnd', -22, -24, r.w + 44, 152, `<defs>${TONES.map(([a, b], k) => fade(id + k, [[0, a], [1, b]], 'gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="100"')).join('')}</defs><g fill="none" stroke-linecap="round" stroke-linejoin="round">${r.at.map(([x, [w, p], i]) => `<g transform="translate(${x} ${DROP[i % 6]}) rotate(${TILT[i % 6]} ${w / 2} 50)"><path stroke="#0f0a0c" stroke-width="43" d="${p}" transform="translate(0 4)"/><path stroke="#fff4dc" stroke-width="36" d="${p}"/><path stroke="url(#${id}${(i * 2 + 1) % 3})" stroke-width="26" d="${p}"/></g>`).join('')}</g>`);
}

const DRAW = { classic, airstrike, royale, domination, arena, colosseum, betrayer, reload, armsrace, doubledown, mayhem, aram, banking, random };
/* What is being played: the mode, Mayhem, or both. */
const title = (mode, augs) => [augs === 'aram' ? 'aram' : augs && 'mayhem', (mode !== 'classic' || !augs) && mode].filter(m => DRAW[m]).map(m => DRAW[m]()).join('');
/* With Tour Guide: the name, a dash and the mode it brought. Below that every game mode that is on, the one of the table first. */
const tour = (mode, augs, added, name) => `<span class="tn-row">${title('classic', augs)}${added.map(id => `<span class="tn-add"><i class="tn-dash"></i>${DRAW[id]()}</span>`).join('')}</span><span class="tn-on">${[...(mode === 'classic' ? [] : [mode]), ...added].map(id => `<span><img src="art/mode-${id}.webp" alt="">${name(id)}</span>`).join('')}</span>`;
root.TrinityTitles = { title, tour, gold, DRAW };
})(typeof self !== 'undefined' ? self : this);
