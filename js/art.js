// Suit shapes, icons and card faces.
import { rankOf, suitOf } from './engine.js';
import { T } from './i18n.js';
import { LEVEL_SUITS, levelRank, levelSuit } from './progress.js';

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUIT_PATHS = {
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
  chart: '<path d="M5 20v-7M12 20V4M19 20V9"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  cog: '<circle cx="12" cy="12" r="3.2"/><path d="M10.1 5.3L10.3 2.3L13.7 2.3L13.9 5.3L15.5 5.9L17.7 4.0L20.0 6.3L18.1 8.5L18.7 10.1L21.7 10.3L21.7 13.7L18.7 13.9L18.1 15.5L20.0 17.7L17.7 20.0L15.5 18.1L13.9 18.7L13.7 21.7L10.3 21.7L10.1 18.7L8.5 18.1L6.3 20.0L4.0 17.7L5.9 15.5L5.3 13.9L2.3 13.7L2.3 10.3L5.3 10.1L5.9 8.5L4.0 6.3L6.3 4.0L8.5 5.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11h-3"/>',
};

// The colors are in the style sheet, where a setting can change them.
export const suitColor = (s) => `var(--suit-${s})`;
export const cardName = (g, card) => T.t.card(rankOf(card), T.t.suits[suitOf(g, card)]);

export const icon = (name, size, width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
export const suit = (s, size, color = suitColor(s)) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path style="fill:${color}" d="${SUIT_PATHS[s]}"/></svg>`;

// The playing card that stands for a level: its rank over its suit.
export function levelFace(level, size) {
  const s = LEVEL_SUITS[levelSuit(level)];
  return `<span style="color:${suitColor(s)}">${RANKS[levelRank(level) - 1]}</span>${suit(s, size)}`;
}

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
