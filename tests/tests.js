import * as E from '../js/engine.js';
import * as P from '../js/progress.js';
import { LANGUAGES, setLanguage } from '../js/i18n.js';

const log = document.getElementById('log');
let failed = 0, passed = 0;
function test(name, fn) {
  const li = document.createElement('li');
  try { fn(); passed++; li.textContent = 'ok: ' + name; } catch (e) { failed++; li.className = 'bad'; li.textContent = `FAILED: ${name}: ${e.message}`; }
  log.append(li);
}
function eq(got, want, what = 'value') {
  if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what} is ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`);
}
const S = (r, set = 0) => set * 2 * 13 + r - 1;        // spade of rank r in a 2-suit game
const H = (r, set = 0) => (set * 2 + 1) * 13 + r - 1;  // heart of rank r in a 2-suit game
function game(cols, extra = {}) {
  const g = { ...E.deal(1, 2), stock: [], ...extra };
  g.cols = Array.from({ length: 10 }, (_, c) => cols[c] || [S(2, 3)]);
  g.down = Array.from({ length: 10 }, (_, c) => extra.down?.[c] || 0);
  return g;
}
const run = (from, to, make = S) => Array.from({ length: from - to + 1 }, (_, k) => make(from - k));
// A finished game with 1,000 points in 128 moves.
const won = (over = {}) => ({ ...E.deal(1, 2), base: 1000, pts: 1000, moves: 128, n: { run: 8, turned: 40 }, hints: 3, ...over });

test('a deal has 54 cards on the table and 50 in the stock', () => {
  for (const suits of [1, 2, 4]) {
    const g = E.deal(7, suits);
    eq(g.cols.map((c) => c.length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
    eq(g.down.map((d, c) => g.cols[c].length - d), Array(10).fill(1), 'face-up cards');
    eq(new Set([...g.cols.flat(), ...g.stock]).size, 104, 'different cards');
    eq(new Set(g.stock.concat(g.cols.flat()).map((c) => E.suitOf(g, c))).size, suits, 'suits');
  }
});
test('the same seed gives the same deal', () => eq(E.deal(20261222, 2), E.deal(20261222, 2)));
test('a card goes on any suit one rank higher, or an empty column', () => {
  const g = game([[S(7)], [H(8)], [S(9)], []]);
  eq([E.legal(g, 0, 0, 1), E.legal(g, 0, 0, 2), E.legal(g, 0, 0, 3), E.legal(g, 0, 0, 0)], [true, false, true, false]);
});
test('only one-suit sequences move together', () => {
  const g = game([[H(8), S(7), S(6)], [H(9)], [S(8)]]);
  eq(E.head(g, 0), 1);
  eq([E.legal(g, 0, 0, 1), E.legal(g, 0, 1, 2)], [false, true]);
});
test('a move turns the next card and clears columns once', () => {
  let g = game([[H(3), S(7)], [H(8)], [H(4)], []], { down: [1] });
  g = E.move(g, 0, 1, 1);
  eq([g.awards, g.pts, g.down[0]], [['turned'], 5, 0]);
  g = E.move(g, 0, 0, 2);
  eq([g.awards, g.pts], [['empty'], 30]);
  g = E.move(g, 1, 1, 0);
  g = E.move(g, 0, 0, 1);
  eq([g.awards, g.pts], [[], 30], 'second clear');
});
test('king to ace leaves the table, with clean and quick bonuses', () => {
  let g = game([[...run(13, 2)], [S(1)], [...run(13, 2, H)], [H(1)]]);
  g = E.move(g, 1, 0, 0);
  eq([g.awards, g.done.length, g.cols[0].length], [['empty', 'run', 'clean', 'empty'], 1, 0]);
  g = E.move(g, 3, 0, 2);
  eq(g.awards, ['empty', 'run', 'clean', 'pair', 'hint', 'empty']);
  eq([g.pts, g.hints], [475, 4]);
});
test('a mixed-suit king to ace stays', () => {
  const g = E.move(game([[...run(13, 2)], [H(1)]]), 1, 0, 0);
  eq([g.done.length, g.cols[0].length], [0, 13]);
});
test('undo costs 5, spoils the clean run and never pays a hint twice', () => {
  const first = game([[...run(13, 2)], [S(1)], [...run(13, 2, H)], [H(1)]]);
  const a = E.move(first, 1, 0, 0), b = E.move(a, 3, 0, 2);
  const back = E.undo(b, a);
  eq([back.pts, back.hints, back.undos], [195, 4, 1]);
  const again = E.move(back, 3, 0, 2);
  eq([again.awards, again.hints, again.pts], [['empty', 'run', 'pair', 'empty'], 4, 420]);
});
test('points never drop below zero', () => { const g = game([[S(7)], [S(8)]]); eq(E.undo(E.move(g, 0, 0, 1), g).pts, 0); });
test('hints have no upper limit', () => {
  const g = game([[...run(13, 2)], [S(1)]], { hints: 9, done: [[H(1)]] });
  eq(E.move(g, 1, 0, 0).hints, 10);
  eq(P.finish({ ...P.newPlayer(), level: 14, xp: 9099 }, won({ hints: 40 }), { suits: 1 }, false).player.bank, 42);
});
test('rows can be dealt onto empty columns until the stock runs out', () => {
  const g = E.deal(3, 2);
  eq(E.dealRow(g).stock.length, 40);
  const gap = game([[], [S(9)]], { stock: [H(5), ...Array(9).fill(S(3, 2))] });
  const after = E.dealRow(gap);
  eq([after.cols[0], after.down[0], E.head(after, 0), after.stock.length], [[H(5)], 0, 0, 0]);
  eq([E.canDealRow(gap), E.canDealRow(after)], [true, false]);
  eq(E.findHint(game([[], [S(9)]], { stock: gap.stock })) !== null, true, 'a hint with an empty column');
});
test('a tapped card goes to the best place', () => {
  const cols = [[H(3), S(7)], [H(8)], [S(8)], [S(9, 1), S(8, 1)], []];
  const at = (list, c = 0, i = 1) => E.bestPlace(game(list), c, i);
  eq(at(cols), 3, 'longest run of the suit');
  eq(at(cols.slice(0, 3).concat([[S(2)], []])), 2, 'same suit before nearer');
  eq(at([cols[0], [S(2)], [H(8)], [H(8, 1)], []]), 2, 'nearest of two');
  eq(at([cols[0], [S(2)], [S(2)], []]), 3, 'empty column last');
  eq([at([cols[0]]), at([[S(7)], []], 0, 0)], [null, null], 'nowhere, or only from empty to empty');
});
test('stuck means no rows and no good moves', () => {
  const stuck = game([[S(7)], [H(7)]]);
  stuck.cols = stuck.cols.map((_, c) => [S(7, c % 4)]);
  eq([E.isStuck(stuck), E.isStuck({ ...stuck, stock: Array(10).fill(S(3)) }), E.isStuck({ ...stuck, done: Array(8).fill([]) })], [true, false, false]);
  eq(E.isStuck(game([[S(7)], [S(8)]])), false, 'with a good move');
});
test('empty columns that still help are not a dead end', () => {
  // A real game: seven runs done, six empty columns, two hidden cards left.
  const g = { ...E.deal(1, 1), stock: [], done: Array(7).fill([]), down: [0, 2, 0, 0, 0, 0, 0, 0, 0, 0],
    cols: [[], [11, 2, 6, 0, 1], [], [5, 4, 3], [12], [10, 9, 8, 7], [], [], [], []] };
  eq([E.findHint(g), E.isStuck(g)], [null, false]);
  let at = g, n = 0;
  while (!E.isWon(at)) {
    const { moves } = E.findPlan(at);
    if (!moves.length || ++n > 40) throw new Error('hints stop after ' + n);
    for (const m of moves) { if (!E.legal(at, m.from, m.i, m.to)) throw new Error('illegal step'); at = E.move(at, m.from, m.i, m.to); }
  }
});
test('an empty column that leads nowhere is a dead end', () => {
  const g = game([[], ...Array(9).fill([H(3), S(7), S(7, 1), S(7, 2)])], { down: [0, ...Array(9).fill(1)] });
  eq([E.isStuck(g), E.findPlan(g)], [true, { moves: [], sure: true }]);
});
test('a cheat breaks the rank rule, costs more each time and can leave a debt', () => {
  const g = game([[H(3), S(7)], [H(2)], [H(12), S(5), S(4)]], { down: [1, 0, 1] });
  eq([E.legal(g, 0, 1, 1), E.canCheat(g, 0, 1, 1), E.canCheat(g, 0, 0, 1), E.canCheat(g, 0, 1, 0)], [false, true, false, false]);
  const a = E.cheat(g, 0, 1, 1);
  eq([a.cols[1], a.down[0], a.awards, a.pts, a.undone, E.cheatCost(a)], [[H(2), S(7)], 0, ['cheat', 'turned'], -195, true, 400]);
  const b = E.cheat(a, 2, 1, 1);
  eq([b.cols[1].length, b.pts, b.fees], [4, -590, 600]);
  const back = E.undo(b, a);
  eq([back.pts, back.cheats, back.fees], [-600, 2, 600], 'after an undo');
});
test('games saved before cheats can cheat', () => {
  const { cheats, fees, ...old } = game([[S(7)], [H(2)]], { base: 300, pts: 300 });
  const g = E.cheat(old, 0, 0, 1);
  eq([g.pts, g.cheats, E.undo(E.move(old, 0, 0, 1), old).pts], [125, 1, 295]);
  eq(P.finish(P.newPlayer(), old, { suits: 1 }, false).result.total, '300');
});
test('cheats are on the score sheet, and a debt never costs earlier points', () => {
  const rows = (g, win) => { const { player, result } = P.finish({ ...P.newPlayer(), xp: 700 }, g, { suits: 2, daily: true, day: 9 }, win); return [result.rows.slice(-3).map((r) => r[2]), result.total, player.xp, player.streak]; };
  eq(rows(won({ pts: 390, fees: 600, cheats: 2, undos: 2, moves: 200 }), false), [['200', '\u221210', '\u2212600'], '390', 1090, 0]);
  eq(rows(won({ base: 100, pts: -500, fees: 600, cheats: 2, moves: 200, n: { run: 1 } }), false), [['100', '\u2212600', '+500'], '0', 700, 0]);
  eq(rows(won({ pts: 400, fees: 600, cheats: 2, moves: 200 }), true), [['\u2212600', '600', '+50'], '650', 1350, 1], 'a cheated daily win');
});
test('hints are always playable and playing them always ends', () => {
  for (let seed = 1; seed <= 150; seed++) {
    let g = E.deal(seed, [1, 2, 4][seed % 3]), h, n = 0;
    while (!E.isWon(g) && (h = E.findHint(g))) {
      if (!h.stock && !E.legal(g, h.from, h.i, h.to)) throw new Error('illegal hint in deal ' + seed);
      g = h.stock ? E.dealRow(g) : E.move(g, h.from, h.i, h.to);
      if (new Set([...g.cols.flat(), ...g.stock, ...g.done.flat()]).size !== 104) throw new Error('lost a card in deal ' + seed);
      if (g.down.some((d, c) => d && d >= g.cols[c].length)) throw new Error('covered column in deal ' + seed);
      if (++n > 1000) throw new Error('endless hints in deal ' + seed);
    }
  }
});

test('a win adds saved moves, then the suit multiplier', () => {
  const { result } = P.finish(P.newPlayer(), won(), { suits: 2 }, true);
  eq(result.total, '1,566');
});
test('ending early keeps the plain points', () => {
  const { result, player } = P.finish(P.newPlayer(), won(), { suits: 4 }, false);
  eq([result.total, player.xp, player.level], ['1,000', 1000, 1]);
});
test('levels unlock rewards and hints', () => {
  const { player, result } = P.finish({ ...P.newPlayer(), level: 3, xp: 3900 }, won(), { suits: 1 }, true);
  eq([player.level, player.xp, player.bank], [4, 944, 4]);
  eq(result.gains.map((x) => x.text), ['Burgundy table unlocked', 'Extra hint']);
});
test('the top level keeps counting', () => {
  const { player } = P.finish({ ...P.newPlayer(), level: 52, xp: 99999 }, won(), { suits: 1 }, false);
  eq([player.level, player.xp], [52, 100999]);
});
test('every level has a reward and every reward has a level', () => {
  const got = Array.from({ length: P.TOP_LEVEL }, (_, i) => P.rewardAt(i + 1));
  // The green table and red back come with level 1, alongside one-suit deals.
  eq(got.filter((r) => 'table' in r).length, P.TABLES.length - 1, 'tables');
  eq(got.filter((r) => 'back' in r).length, P.BACKS.length - 1, 'card backs');
  eq(got.map((r, i) => (r.hint ? i + 1 : 0)).filter(Boolean), [2, 6, 9, 15, 19, 22, 25, 28, 32, 35, 38, 41, 45, 48, 51], 'hint levels');
  [P.TABLES, P.BACKS].forEach((list, k) => list.forEach((x, i) => eq(P.levelSuit(x.level), Math.floor(i / (4 + k)), 'suit of a reward')));
  for (const t of Object.values(LANGUAGES)) {
    eq([t.tableNames.length, t.backNames.length], [P.TABLES.length, P.BACKS.length], 'names');
    eq([P.TABLES.every((_, i) => t.tableReward(i)), P.BACKS.every((_, i) => t.backReward(i))], [true, true], 'reward names');
  }
});
test('a level 13 player from before carries on into the hearts', () => {
  const { player, result } = P.finish({ ...P.newPlayer(), level: 13, xp: 20000 }, won(), { suits: 1 }, false);
  eq([player.level, player.xp], [15, 2900]);
  eq([P.levelRank(15), P.LEVEL_SUITS[P.levelSuit(15)]], [2, 'h']);
  eq(result.gains.map((x) => x.text), ['Rosewood table unlocked', 'Extra hints']);
});
test('the daily streak grows, pays once a day and lapses', () => {
  const day = 20000, daily = (d) => ({ suits: 1, daily: true, day: d });
  const p1 = P.finish(P.newPlayer(), won(), daily(day), true).player;
  eq([p1.streak, p1.xp, p1.bank], [1, 1094, 4]);
  eq(P.finish(p1, won(), daily(day), true).player.xp, 1094 + 1044, 'second win that day');
  const p2 = P.finish(p1, won(), daily(day + 1), true).player;
  eq([p2.streak, P.currentStreak(p2, day + 2), P.currentStreak(p2, day + 3)], [2, 2, 0]);
  eq(P.finish(p2, won(), daily(day + 5), true).player.streak, 1, 'after a gap');
  eq(P.finish(p2, won(), daily(day + 2), false).player.streak, 2, 'after giving up');
});
test('day numbers follow the calendar', () => {
  eq(P.dayNumber(new Date(2027, 0, 1, 0, 5)) - P.dayNumber(new Date(2026, 11, 31, 23, 55)), 1);
  eq(P.dailySeed(new Date(2026, 11, 22)), 20261222);
});

test('statistics count wins, losses, streaks and records', () => {
  const play = (s, g, mode, win, time, player = P.newPlayer()) => {
    const { player: after, result } = P.finish(player, g, mode, win);
    return [P.record(s, g, mode, win, { points: result.points, time, before: player, after }), after];
  };
  const zero = P.newStats(9, 3), daily = { suits: 1, daily: true, day: 9 };
  let [s, p] = play(zero, won({ done: Array(8).fill([]), undos: 1, used: 2 }), daily, true, 700);
  eq([s.streak, s.dailyWins, s.dailyBest, s.cleanWins, s.runs, s.turned, s.undos, s.hints, s.time], [1, 1, 3, 1, 8, 40, 1, 2, 700]);
  eq(s.by[1], { played: 1, won: 1, best: 1094, moves: 128, time: 700 });
  [s] = play(s, won({ cheats: 2, fees: 600, pts: 400, moves: 100 }), daily, true, null, p);
  eq([s.streak, s.dailyWins, s.cheats, s.cleanWins, s.by[1].moves, s.by[1].time, s.by[1].best], [2, 1, 2, 1, 100, 700, 1094], 'second win');
  [s] = play(s, won({ moves: 20 }), { suits: 4 }, false, 65);
  eq([s.streak, s.bestStreak, s.time], [0, 2, 765], 'after a loss');
  eq(s.by[4], { played: 1, won: 0, best: 1000, moves: null, time: null });
  eq(P.allSuits(s), { played: 3, won: 2, best: 1094, moves: 100, time: 700 });
  eq([P.allSuits(zero).best, zero.by[1].played], [null, 0], 'untouched');
  eq([754, 59.7, 3725].map(P.clock), ['12:34', '1:00', '1:02:05']);
});
test('undoing keeps count of the hints used', () => { const g = game([[S(7)], [S(8)]]); eq(E.undo({ ...E.move(g, 0, 0, 1), used: 2 }, g).used, 2); });

test('Swedish has every text that English has', () => {
  const shape = (x) => (typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x);
  eq(shape(LANGUAGES.sv), shape(LANGUAGES.en), 'Swedish');
});
test('the score sheet follows the language', () => {
  setLanguage('sv');
  try {
    const { result } = P.finish(P.newPlayer(), won(), { suits: 2 }, true);
    eq([result.rows[0][0], result.rows.at(-1), result.total.replace(/\s/g, ' ')], ['Klara sviter', ['2 färger', result.rows.at(-1)[1], result.total], '1 566']);
    eq(result.rows.at(-1)[1].endsWith('\u00d7 1,5'), true, 'Swedish decimal comma');
  } finally { setLanguage('en'); }
});

const line = failed ? `${failed} failed, ${passed} passed` : `All ${passed} tests passed`;
document.getElementById('summary').textContent = document.title = line;
