/* The name of the game and its signs, drawn after the original designs: the tall block letters of the card backs,
   the triangle with its three circles, and the open and the hidden eye. Shapes only, so they are sharp at every size. */
(function (root) {
'use strict';
// Letters 100 units high: [width, path].
const LETTERS = {
  T: [54, 'M0 0H54V16.500H37.500V100H16.500V16.500H0Z'], I: [21, 'M0 0H21V100H0Z'], N: [59, 'M0 0H26L40.500 55V0H59V100H37.500L18.500 38V100H0Z'], Y: [62, 'M0 0H22L31.500 40 41 0H62L42 62V100H21V62Z'],
  R: [57, 'M0 0H31C48 0 55 8 55 25V33C55 45 51 52 43 55 52 58 55 65 55 76V89C55 95 55.500 97 57 100H35.500C34.500 97 34 95 34 89V75C34 66 31 63 24 63H21V100H0ZM21 15.500V47.500H27C31.500 47.500 34 45.500 34 39V25C34 18.500 32 15.500 27.500 15.500Z'],
  C: [52, 'M52 37H32V26C32 18.500 30 15.500 26 15.500S20.500 18.500 20.500 26V74C20.500 81.500 22 84.500 26 84.500S32 81.500 32 74V61H52V73C52 91 43 101 26 101S0 91 0 73V27C0 9 9-1 26-1S52 9 52 27Z'],
  A: [61, 'M19 0H42L61 100H39.500L36.500 81H23.500L20.500 100H0ZM26 66H34L30 37Z'], D: [55, 'M0 0H30C47 0 55 9 55 27V73C55 91 47 100 30 100H0ZM21 15.500V84.500H28C32 84.500 34 81.500 34 75V25C34 18.500 32 15.500 28 15.500Z'],
  G: [52, 'M52 37H32V26C32 18.500 30 15.500 26 15.500S20.500 18.500 20.500 26V74C20.500 81.500 22 84.500 26 84.500S32 81.500 32 74V59.500H26V44.500H52V73C52 91 43 101 26 101S0 91 0 73V27C0 9 9-1 26-1S52 9 52 27Z'],
  M: [75, 'M0 0H28L37.500 63 47 0H75V100H55V31L45 100H29.500L18.500 31V100H0Z'], E: [46, 'M0 0H46V16.500H21V41.500H41V57.500H21V83.500H46V100H0Z'],
};
/* The letters of a text side by side: where each begins, and how wide it all is. */
function set(text, gap = 7) {
  let x = 0; const at = [];
  for (const c of text) { if (c === ' ') { x += 24; continue; } at.push([x, LETTERS[c][1]]); x += LETTERS[c][0] + gap; }
  return { at, w: x - gap };
}
const word = (text = 'TRINITY', cls = '') => { const s = set(text); return `<svg class="word ${cls}" viewBox="0 -1 ${s.w} 102" aria-hidden="true">${s.at.map(([x, d]) => `<path transform="translate(${x})" fill-rule="evenodd" d="${d}"/>`).join('')}</svg>`; };
/* The triangle with three circles. The numbers are shared with the pictures that carry it. */
const RINGS = [[44.500, 1.700], [40.500, .9], [32.500, 1.700]], ORBS = [[0, -33.700], [-32.600, 18.900], [32.600, 18.900]], TRI = 'M0-20.500 23.800 16.600H-23.800ZM-12.200 0H12.200';
const symbol = (cls = '', bold = 1) => `<svg class="sym ${cls}" viewBox="-47 -47 94 94" aria-hidden="true"><circle r="32.500" class="deep"/>${RINGS.filter((r, i) => bold === 1 || i !== 1).map(([r, w]) => `<circle r="${r}" stroke-width="${w * bold}"/>`).join('')}<path d="${TRI}" stroke-width="${3 * Math.sqrt(bold)}" stroke-linejoin="miter"/>${ORBS.map(([x, y]) => `<circle class="orb" cx="${x}" cy="${y}" r="11.400" stroke-width="${1.300 * bold}"/>`).join('')}</svg>`;
/* 24 by 24, like the other icons. */
const EYE = '<g fill="none" class="line" stroke-linecap="round" stroke-linejoin="round"><path stroke-width="1.700" d="M4 12.200C6.800 8.300 9.300 6.700 12.200 6.700S17.300 8.500 20 11.800C17.200 15.700 14.700 17.300 11.800 17.300S6.700 15.500 4 12.200Z"/><circle cx="12" cy="12" r="2.900" stroke-width="1.300"/><path stroke-width=".9" d="M13.500 6.800C17 7.500 19.500 10.800 23.300 9.300M10.500 17.200C7 16.500 4.500 13.200.7 14.700"/></g><circle cx="12" cy="12" r="1.200"/>';
const HIDDEN = '<g fill="none" class="line"><path stroke-width="1.900" d="M2.500 12.300C5.500 8.200 8.600 6.200 12 6.200S18.500 8.200 21.500 12.300C19.700 14.700 17.800 16.400 15.800 17.300"/><path stroke-width="3" d="M8.200 3.300 16.200 21"/><path stroke-width="1.100" d="m4.300 11.400 1.700 3.700M6.300 10.200l2.600 5.900M8.300 9.300l3.300 7.600"/></g><circle cx="12.400" cy="12.300" r="3.300"/>';
root.TrinityMark = { LETTERS, set, word, symbol, RINGS, ORBS, TRI, EYE, HIDDEN };
})(typeof self !== 'undefined' ? self : this);
