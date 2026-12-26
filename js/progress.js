// Levels, unlocks, daily streak and the end-of-deal score sheet.
import { POINTS, PAR_MOVES } from './engine.js';
import { T } from './i18n.js';

export const TOP_LEVEL = 52;
export const MULTIPLIER = { 1: 1, 2: 1.5, 4: 2 };
export const SUIT_LEVEL = { 1: 1, 2: 5, 4: 12 };

// Names are in i18n.js, in the same order. Every suit has four tables and five
// card backs, so the collection shows one suit at a time.
export const TABLES = [
  ['#1F6249', '#10362A', 1], ['#6B2432', '#3D111B', 4], ['#234A6B', '#11283C', 8], ['#4A3A2E', '#271C15', 11],
  ['#7A4145', '#3F1E21', 14], ['#8A4630', '#472213', 17], ['#4B2A4F', '#28142B', 21], ['#8C1C36', '#480C1A', 24],
  ['#1C6468', '#0D3538', 27], ['#2A4596', '#14224D', 30], ['#45525E', '#232B33', 34], ['#573C82', '#2C1D45', 37],
  ['#4F5B2A', '#282F13', 40], ['#17453B', '#0A2620', 43], ['#70486A', '#3A2136', 47], ['#1B2436', '#0C111C', 50],
].map(([felt, rail, level]) => ({ felt, rail, level }));
export const BACKS = [
  ['#9A1F2E', 1], ['#1F4E7A', 3], ['#A8641A', 7], ['#2B2B33', 10], ['#3B2A55', 13, 'web'],
  ['#A3324F', 16, 'hearts'], ['#C2553F', 18, 'scales'], ['#5E2750', 20, 'dots'], ['#B8482A', 23, 'sunset'], ['#4A1226', 26, 'rose'],
  ['#234A6B', 29, 'harlequin'], ['#1B6A7D', 31, 'waves'], ['#0F7A55', 33, 'emerald'], ['#1C2550', 36, 'night'], ['#54206E', 39, 'crown'],
  ['#2F6B34', 42, 'clover'], ['#1D4A3A', 44, 'forest'], ['#B9791B', 46, 'honeycomb'], ['#14233B', 49, 'aurora'], ['#10362A', 52, 'harp'],
].map(([color, level, art]) => ({ color, level, art }));

// Levels run through the deck: spades, hearts, diamonds, then clubs.
export const LEVEL_SUITS = ['s', 'h', 'd', 'c'];
export const levelRank = (level) => ((level - 1) % 13) + 1;
export const levelSuit = (level) => Math.floor((level - 1) / 13);

// What reaching a level gives: { table }, { back }, { suits } or, for the rest, an extra hint.
export function rewardAt(level) {
  const table = TABLES.findIndex((x) => x.level === level), back = BACKS.findIndex((x) => x.level === level);
  const suits = [1, 2, 4].find((n) => SUIT_LEVEL[n] === level);
  if (suits) return { suits };
  if (table >= 0) return { table };
  if (back >= 0) return { back };
  return { hint: true };
}
export function rewardName(level) {
  const { t } = T, r = rewardAt(level);
  return r.suits ? t.suitReward[r.suits] : r.hint ? t.gainHints(1) : 'table' in r ? t.tableReward(r.table) : t.backReward(r.back);
}

export const fmt = (x) => x.toLocaleString(T.t.locale).replace('-', '\u2212');
export const suitsText = (n) => T.t.suitCount(n);
// Points to leave a level. The climb is steep through the spades and gentle after that.
export const need = (level) => (level <= 13 ? 2500 + 500 * level : 9000 + 100 * (level - 13));

// Calendar day as a whole number, in the player's own time zone.
export const dayNumber = (d) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const dailySeed = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

export const newPlayer = () => ({ level: 1, xp: 0, bank: 3, streak: 0, lastDaily: null, table: 0, back: 0 });

// The streak that still counts today: it lapses once a whole day is missed.
export const currentStreak = (p, today) => (p.lastDaily !== null && p.lastDaily >= today - 1 ? p.streak : 0);
export const dailyWon = (p, today) => p.lastDaily !== null && p.lastDaily >= today;
export const streakPoints = (days) => POINTS.streak * Math.min(days, 7);

// Statistics, from the day they were first kept. A deal counts when it ends.
export const newStats = (day, dailyBest = 0) => ({
  since: day, streak: 0, bestStreak: 0, dailyWins: 0, dailyBest, cheats: 0, cleanWins: 0, hints: 0, undos: 0,
  runs: 0, turned: 0, moves: 0, points: 0, time: 0, by: { 1: newTally(), 2: newTally(), 4: newTally() },
});
const newTally = () => ({ played: 0, won: 0, best: null, moves: null, time: null });
const pickBest = (f, ...list) => { const known = list.filter((x) => x !== null); return known.length ? f(...known) : null; };

// before and after are the player around finish(). time is in seconds, or null when it isn't known.
export function record(stats, g, mode, won, { points, time, before, after }) {
  const s = { ...stats, by: { ...stats.by } }, k = { ...s.by[mode.suits] };
  s.by[mode.suits] = k;
  k.played++;
  k.best = pickBest(Math.max, k.best, points);
  s.streak = won ? s.streak + 1 : 0;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  if (won) {
    k.won++;
    k.moves = pickBest(Math.min, k.moves, g.moves);
    k.time = pickBest(Math.min, k.time, time);
    if (!g.cheats) s.cleanWins++;
    if (after.lastDaily !== before.lastDaily) s.dailyWins++;
    s.dailyBest = Math.max(s.dailyBest, after.streak);
  }
  s.cheats += g.cheats || 0;
  s.hints += g.used || 0;
  s.undos += g.undos;
  s.runs += g.done.length;
  s.turned += g.n.turned || 0;
  s.moves += g.moves;
  s.points += points;
  s.time += time || 0;
  return s;
}
export function allSuits(stats) {
  const list = Object.values(stats.by), of = (key) => list.map((k) => k[key]), sum = (key) => of(key).reduce((a, b) => a + b, 0);
  return { played: sum('played'), won: sum('won'), best: pickBest(Math.max, ...of('best')), moves: pickBest(Math.min, ...of('moves')), time: pickBest(Math.min, ...of('time')) };
}
// 754 seconds is 12:34.
export function clock(seconds) {
  const s = Math.round(seconds), two = (n) => String(n).padStart(2, '0'), h = Math.floor(s / 3600);
  return `${h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`;
}

// Close a deal: returns the updated player and everything the result page shows.
// mode is { suits, daily, day }, where day is the date the daily was dealt.
export function finish(player, g, mode, won) {
  const p = { ...player }, { t } = T;
  const rows = ['run', 'turned', 'clean', 'empty', 'pair']
    .filter((kind) => g.n[kind])
    .map((kind) => [t.sheet[kind], `${g.n[kind]} \u00d7 ${POINTS[kind]}`, fmt(g.n[kind] * POINTS[kind])]);
  const saved = won ? Math.max(0, PAR_MOVES - g.moves) : 0;
  if (saved) rows.push([t.sheetSaved(PAR_MOVES), `${saved} \u00d7 ${POINTS.saved}`, fmt(saved * POINTS.saved)]);
  const fees = g.fees || 0, undone = g.base - g.pts - fees;
  if (undone) rows.push([t.undo, String(g.undos), fmt(-undone)]);
  if (fees) rows.push([t.sheetCheats, String(g.cheats), fmt(-fees)]);
  if (!rows.length) rows.push([t.sheetNothing, '', '0']);

  // A debt from cheating ends with the deal, so earlier points are never lost.
  const score = g.pts + saved * POINTS.saved, sub = Math.max(0, score);
  if (score < 0) rows.push([t.sheetDebt, '', '+' + fmt(-score)]);
  const mult = won ? MULTIPLIER[mode.suits] : 1;
  let total = Math.round(sub * mult);
  if (mult > 1) rows.push([suitsText(mode.suits), `${fmt(sub)} \u00d7 ${fmt(mult)}`, fmt(total)]);

  let hints = 0;
  if (won && mode.daily && !dailyWon(p, mode.day)) {
    p.streak = currentStreak(p, mode.day) + 1;
    p.lastDaily = mode.day;
    total += streakPoints(p.streak);
    rows.push([t.dailyStreak, t.day(p.streak), '+' + streakPoints(p.streak)]);
    hints++;
  }

  const gains = [];
  p.xp += total;
  while (p.level < TOP_LEVEL && p.xp >= need(p.level)) {
    p.xp -= need(p.level);
    p.level++;
    const r = rewardAt(p.level);
    hints += r.hint ? 2 : 1;
    if ('table' in r) gains.push({ text: t.gainTable(r.table), color: TABLES[r.table].felt, use: 'table', index: r.table });
    if ('back' in r) gains.push({ text: t.gainBack(r.back), color: BACKS[r.back].color, use: 'back', index: r.back });
    if (r.suits) gains.push({ text: t.gainSuits(r.suits), color: '#FDFDFA', badge: String(r.suits) });
  }
  p.bank = g.hints + hints;
  if (hints) gains.push({ text: t.gainHints(hints), color: '#E9BE55', badge: '+' + hints, round: true });

  return { player: p, result: { won, rows, points: total, total: fmt(total), from: player.level, up: p.level > player.level, gains } };
}
