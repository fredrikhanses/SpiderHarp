// Levels, unlocks, daily streak and the end-of-deal score sheet.
import { POINTS, MAX_HINTS, PAR_MOVES } from './engine.js';

export const TOP_LEVEL = 13;
export const MULTIPLIER = { 1: 1, 2: 1.5, 4: 2 };
export const SUIT_LEVEL = { 1: 1, 2: 5, 4: 12 };
export const BONUS_NAMES = { turned: 'Card turned', empty: 'Empty column', run: 'Run complete', clean: 'Clean run', pair: 'Quick pair', hint: 'Hint' };

export const TABLES = [
  { name: 'Green', felt: '#1F6249', rail: '#10362A', level: 1 },
  { name: 'Burgundy', felt: '#6B2432', rail: '#3D111B', level: 4 },
  { name: 'Blue', felt: '#234A6B', rail: '#11283C', level: 8 },
  { name: 'Walnut', felt: '#4A3A2E', rail: '#271C15', level: 11 },
];
export const BACKS = [
  { name: 'Red', color: '#9A1F2E', level: 1 },
  { name: 'Navy', color: '#1F4E7A', level: 3 },
  { name: 'Amber', color: '#A8641A', level: 7 },
  { name: 'Black', color: '#2B2B33', level: 10 },
  { name: 'Web', color: '#3B2A55', level: 13, web: true },
];
export const REWARDS = ['One suit', 'Extra hint', 'Navy back', 'Burgundy table', 'Two suits', 'Extra hint', 'Amber back',
  'Blue table', 'Extra hint', 'Black back', 'Walnut table', 'Four suits', 'Web back'];
const EXTRA_HINT_LEVELS = [2, 6, 9];

export const fmt = (x) => x.toLocaleString('en-US').replace('-', '\u2212');
export const suitsText = (n) => (n === 1 ? '1 suit' : n + ' suits');
export const need = (level) => 2500 + 500 * level;

// Calendar day as a whole number, in the player's own time zone.
export const dayNumber = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const dailySeed = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export const newPlayer = () => ({ level: 1, xp: 0, bank: 3, streak: 0, lastDaily: null, table: 0, back: 0 });

// The streak that still counts today: it lapses once a whole day is missed.
export const currentStreak = (p, today) => (p.lastDaily !== null && p.lastDaily >= today - 1 ? p.streak : 0);
export const dailyWon = (p, today) => p.lastDaily !== null && p.lastDaily >= today;
export const streakPoints = (days) => POINTS.streak * Math.min(days, 7);

// Close a deal: returns the updated player and everything the result page shows.
// mode is { suits, daily, day }, where day is the date the daily was dealt.
export function finish(player, g, mode, won) {
  const p = { ...player };
  const rows = [['Runs completed', 'run'], ['Cards turned', 'turned'], ['Clean runs, no undo', 'clean'], ['Empty columns', 'empty'], ['Quick pairs', 'pair']]
    .filter(([, kind]) => g.n[kind])
    .map(([label, kind]) => [label, `${g.n[kind]} \u00d7 ${POINTS[kind]}`, fmt(g.n[kind] * POINTS[kind])]);
  const saved = won ? Math.max(0, PAR_MOVES - g.moves) : 0;
  if (saved) rows.push([`Moves under ${PAR_MOVES}`, `${saved} \u00d7 ${POINTS.saved}`, fmt(saved * POINTS.saved)]);
  if (g.base > g.pts) rows.push(['Undo', String(g.undos), fmt(g.pts - g.base)]);
  if (!rows.length) rows.push(['Nothing scored yet', '', '0']);

  const sub = g.pts + saved * POINTS.saved;
  const mult = won ? MULTIPLIER[mode.suits] : 1;
  let total = Math.round(sub * mult);
  if (mult > 1) rows.push([suitsText(mode.suits), `${fmt(sub)} \u00d7 ${mult}`, fmt(total)]);

  let hints = 0;
  if (won && mode.daily && !dailyWon(p, mode.day)) {
    p.streak = currentStreak(p, mode.day) + 1;
    p.lastDaily = mode.day;
    total += streakPoints(p.streak);
    rows.push(['Daily streak', `Day ${p.streak}`, '+' + streakPoints(p.streak)]);
    hints++;
  }

  const gains = [];
  p.xp += total;
  while (p.level < TOP_LEVEL && p.xp >= need(p.level)) {
    p.xp -= need(p.level);
    p.level++;
    hints += EXTRA_HINT_LEVELS.includes(p.level) ? 2 : 1;
    TABLES.forEach((t, i) => { if (t.level === p.level) gains.push({ text: `${t.name} table unlocked`, color: t.felt, use: 'table', index: i }); });
    BACKS.forEach((b, i) => { if (b.level === p.level) gains.push({ text: `${b.name} card back unlocked`, color: b.color, use: 'back', index: i }); });
    [2, 4].forEach((n) => { if (SUIT_LEVEL[n] === p.level) gains.push({ text: `${n}-suit deals unlocked`, color: '#FDFDFA', badge: String(n) }); });
  }
  p.bank = Math.min(MAX_HINTS, g.hints + hints);
  const got = p.bank - g.hints;
  if (got) gains.push({ text: got === 1 ? 'Extra hint' : 'Extra hints', color: '#E9BE55', badge: '+' + got, round: true });

  return { player: p, result: { won, rows, total: fmt(total), from: player.level, up: p.level > player.level, gains } };
}
