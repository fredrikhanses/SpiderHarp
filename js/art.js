// Suit shapes, icons and card backs.
import { rankOf, suitOf } from './engine.js';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUIT_PATHS = {
  s: 'M12 2C9 7 3 10 3 14.5a4.5 4.5 0 0 0 7.8 3.1C10.6 19.6 9.8 21 8.5 22h7c-1.3-1-2.1-2.4-2.3-4.4A4.5 4.5 0 0 0 21 14.5C21 10 15 7 12 2z',
  h: 'M12 21C7 16.5 3 13 3 8.5A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 9 2.5C21 13 17 16.5 12 21z',
  d: 'M12 2c2 4 4.5 7 7.5 10-3 3-5.5 6-7.5 10-2-4-4.5-7-7.5-10C7.5 9 10 6 12 2z',
  c: 'M12 2a4.3 4.3 0 0 0-3.6 6.7A4.3 4.3 0 1 0 10.9 16c-.2 2.6-1 4.5-2.4 6h7c-1.4-1.5-2.2-3.4-2.4-6a4.3 4.3 0 1 0 2.5-7.3A4.3 4.3 0 0 0 12 2z',
};
const HATS = {
  11: 'M4 19c0-8 3-13 8-13 1-2 3-3 5-3-1 2-1 3-1 4 3 2 4 6 4 12z',
  12: 'M3 19L2 8l5 4 5-8 5 8 5-4-1 11z',
  13: 'M3 20V8l4 4V5h3v5h1V2h2v8h1V5h3v7l4-4v12z',
};
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>',
};
const SUIT_NAMES = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };

export const isRed = (s) => s === 'h' || s === 'd';
export const cardName = (g, card) => `${{ 1: 'ace', 11: 'jack', 12: 'queen', 13: 'king' }[rankOf(card)] || rankOf(card)} of ${SUIT_NAMES[suitOf(g, card)]}`;

export const icon = (name, size, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
export const suit = (s, size, color = isRed(s) ? '#B51F2F' : '#1A211E') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="${color}" d="${SUIT_PATHS[s]}"/></svg>`;

/* Pip positions as fractions of the card. */
const TOP = 0.35, END = 0.86, MID = (TOP + END) / 2, THIRD = (END - TOP) / 3, L = 0.27, R = 0.73, M = 0.5;
const corners = [[L, TOP], [R, TOP], [L, END], [R, END]];
const sides = [[L, MID], [R, MID]];
const eight = [...corners, [L, TOP + THIRD], [R, TOP + THIRD], [L, END - THIRD], [R, END - THIRD]];
const PIPS = {
  1: [[M, MID]], 2: [[M, TOP], [M, END]], 3: [[M, TOP], [M, MID], [M, END]], 4: corners, 5: [...corners, [M, MID]], 6: [...corners, ...sides],
  7: [...corners, ...sides, [M, (TOP + MID) / 2]], 8: [...corners, ...sides, [M, (TOP + MID) / 2], [M, (END + MID) / 2]],
  9: [...eight, [M, MID]], 10: [...eight, [M, TOP + THIRD / 2], [M, END - THIRD / 2]],
};

export function cardFace(g, card) {
  const r = rankOf(card), path = `<path fill="currentColor" d="${SUIT_PATHS[suitOf(g, card)]}"/>`;
  const middle = r > 10
    ? `<span class="court serif"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${HATS[r]}"/></svg>${RANKS[r - 1]}</span>`
    : PIPS[r].map(([x, y]) => `<svg class="pip${r === 1 ? ' ace' : ''}${y > MID + 0.01 ? ' turned' : ''}" viewBox="0 0 24 24" aria-hidden="true" style="left:${x * 100}%;top:${y * 100}%">${path}</svg>`).join('');
  return `<span class="front"><span class="index serif">${RANKS[r - 1]}<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg></span>${middle}</span><span class="rear backdrop"></span>`;
}

/* Card backs: a lattice, or a spider's web for the last one. */
const LATTICE = [45, -45].map((a) => `repeating-linear-gradient(${a}deg, rgba(255,255,255,.28) 0 1.5px, transparent 1.5px 9px)`).join(', ');
function web() {
  const at = (i, r) => { const a = (i * Math.PI) / 6; return `${(50 + r * Math.cos(a)).toFixed(1)} ${(70 + r * Math.sin(a)).toFixed(1)}`; };
  let d = '';
  for (let i = 0; i < 12; i++) d += `M50 70L${at(i, 90)}`;
  for (const r of [14, 28, 43, 59]) {
    d += `M${at(0, r)}`;
    for (let i = 0; i < 12; i++) d += `Q${at(i + 0.5, r * 0.84)} ${at(i + 1, r)}`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 140" fill="none" stroke="#E9DDF5"><path d="${d}"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
const WEB = web();
export const backArt = (back) => (back.web ? WEB : LATTICE);
