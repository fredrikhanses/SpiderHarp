// Spider rules and scoring. Pure functions: every move returns a new game.
//
// A card is an integer 0-103: eight sets of thirteen, so rank and suit follow
// from the number. In each column the first `down[c]` cards are face down.

export const POINTS = { turned: 5, empty: 25, run: 100, clean: 50, pair: 75, undo: 5, saved: 2, streak: 50 };
export const PAR_MOVES = 150;
export const PAIR_MOVES = 12;
export const CHEAT_STEP = 200;  // the first cheat in a deal costs this, the second twice as much, and so on

const SUITS = { 1: ['s'], 2: ['s', 'h'], 4: ['s', 'h', 'd', 'c'] };

export const rankOf = (card) => (card % 13) + 1;
export const suitOf = (g, card) => SUITS[g.suits][Math.floor(card / 13) % g.suits];

function random(seed) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function deal(seed, suits, hints = 3) {
  const rnd = random(seed);
  const deck = Array.from({ length: 104 }, (_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const cols = [];
  for (let c = 0; c < 10; c++) cols.push(deck.splice(0, c < 4 ? 6 : 5));
  return {
    suits, cols, down: cols.map((col) => col.length - 1), stock: deck, done: [],
    pts: 0, base: 0, moves: 0, undos: 0, cheats: 0, fees: 0, hints, used: 0,
    undone: false,  // an undo or a cheat was used since the last completed run
    last: null,     // move number of the last completed run
    paid: 0,        // hints already paid out for completed runs
    n: {},          // how many times each bonus was earned
    cleared: [],    // columns that already paid the empty-column bonus
    awards: [],     // what the latest move earned
  };
}

export const isWon = (g) => g.done.length === 8;

// Index of the topmost card that can be picked up from a column.
export function head(g, c) {
  const col = g.cols[c];
  let i = col.length - 1;
  while (i > g.down[c] && suitOf(g, col[i - 1]) === suitOf(g, col[i]) && rankOf(col[i - 1]) === rankOf(col[i]) + 1) i--;
  return i;
}

export function legal(g, from, i, to) {
  if (from === to || i < 0 || i >= g.cols[from].length || i < head(g, from)) return false;
  const target = g.cols[to];
  return !target.length || rankOf(target[target.length - 1]) === rankOf(g.cols[from][i]) + 1;
}

// Undos stop at zero points. Cheats can leave a debt to earn back.
// Games saved before cheats existed have no fees.
// Where a tapped card goes by itself: the longest run of its suit, then any card
// one rank higher, then an empty column. Ties go to the nearest. Null if nowhere.
export function bestPlace(g, from, i) {
  let best = null;
  g.cols.forEach((col, to) => {
    if (!legal(g, from, i, to) || (!col.length && i === 0)) return;
    const join = col.length && suitOf(g, col[col.length - 1]) === suitOf(g, g.cols[from][i]);
    const value = (join ? 100 * (1 + col.length - head(g, to)) : col.length ? 50 : 20) - Math.abs(to - from);
    if (!best || value > best.value) best = { value, to };
  });
  return best && best.to;
}

const tally = (g) => { g.pts = Math.max(0, g.base - POINTS.undo * g.undos) - (g.fees || 0); };

function award(g, kind) {
  g.base += POINTS[kind];
  g.n[kind] = (g.n[kind] || 0) + 1;
  tally(g);
  g.awards.push(kind);
}

function settle(g, c) {
  const size = g.cols[c].length;
  if (!size) {
    if (!g.cleared.includes(c)) { g.cleared.push(c); award(g, 'empty'); }
  } else if (g.down[c] === size) {
    g.down[c]--;
    award(g, 'turned');
  }
}

function collectRun(g, c) {
  const col = g.cols[c];
  const k = col.length - 13;
  if (k < 0 || head(g, c) > k || rankOf(col[k]) !== 13) return;
  g.done.push(col.splice(k, 13));
  award(g, 'run');
  if (!g.undone) award(g, 'clean');
  g.undone = false;
  if (g.last !== null && g.moves - g.last <= PAIR_MOVES) award(g, 'pair');
  g.last = g.moves;
  const due = Math.floor(g.done.length / 2);
  if (due > g.paid) {
    g.paid = due;
    g.hints++;
    g.awards.push('hint');
  }
  settle(g, c);
}

const copy = (g) => JSON.parse(JSON.stringify(g));

export function move(g0, from, i, to) {
  const g = copy(g0);
  g.awards = [];
  g.moves++;
  g.cols[to].push(...g.cols[from].splice(i));
  settle(g, from);
  collectRun(g, to);
  return g;
}

// Out of rows, and no order of moves leads anywhere. An undo may still save the game.
export const isStuck = (g) => {
  if (isWon(g) || g.stock.length) return false;
  const { moves, sure } = findPlan(g);
  return sure && !moves.length;
};
export const cheatCost = (g) => CHEAT_STEP * ((g.cheats || 0) + 1);
// A cheat takes any cards that could be picked up to any other column.
export const canCheat = (g, from, i, to) => from !== to && i >= head(g, from) && i < g.cols[from].length;

export function cheat(g0, from, i, to) {
  const g = copy(g0);
  g.fees = (g.fees || 0) + cheatCost(g);
  g.cheats = (g.cheats || 0) + 1;
  g.undone = true;
  g.awards = ['cheat'];
  g.moves++;
  g.cols[to].push(...g.cols[from].splice(i));
  tally(g);
  settle(g, from);
  return g;
}

// A row can be dealt at any time, even onto empty columns.
export const canDealRow = (g) => g.stock.length > 0;

export function dealRow(g0) {
  const g = copy(g0);
  g.awards = [];
  g.moves++;
  g.stock.splice(0, 10).forEach((card, c) => g.cols[c].push(card));
  g.cols.forEach((_, c) => collectRun(g, c));
  return g;
}

// Going back never refunds hints or cheats, and never lets a run pay its hint twice.
export function undo(g, previous) {
  const p = copy(previous);
  p.undos = g.undos + 1;
  p.hints = g.hints;
  p.used = g.used;
  p.cheats = g.cheats;
  p.fees = g.fees;
  p.paid = g.paid;
  p.undone = true;
  p.awards = [];
  tally(p);
  return p;
}

// Best move by simple priorities, `{ stock: true }` to deal a row, or null.
// `why` names a reason in i18n.js.
export function findHint(g) {
  let best = null;
  g.cols.forEach((col, from) => {
    if (!col.length) return;
    const i = head(g, from);
    const card = col[i];
    const turns = i > 0 && i === g.down[from];
    const empties = i === 0;
    const stacked = i > 0 && !turns && rankOf(col[i - 1]) === rankOf(card) + 1;
    g.cols.forEach((target, to) => {
      if (!legal(g, from, i, to)) return;
      const onto = target.length ? target[target.length - 1] : null;
      const join = onto !== null && suitOf(g, onto) === suitOf(g, card);
      if (onto === null && empties) return;
      if (!join && stacked) return;
      if (onto === null && !g.stock.length && !turns) return;
      const full = join && rankOf(col[col.length - 1]) === 1 && rankOf(target[head(g, to)]) === 13;
      const value = (join ? 100 + (col.length - i) : onto !== null ? 20 : 2) + (turns ? 40 : 0) + (empties ? 30 : 0) + (full ? 100 : 0);
      const why = full ? 'completes' : turns ? 'turns' : empties ? 'clears' : join ? 'builds' : 'frees';
      if (!best || value > best.value) best = { value, from, i, to, why };
    });
  });
  return best || (canDealRow(g) ? { stock: true, why: 'row' } : null);
}

// The moves to suggest, in order. When no single move is good, look for several
// that together turn a card, complete a run or join more cards of one suit.
// `sure` is false if the search gave up, so there may still be a way.
const SEARCH_LIMIT = 3000; // positions
const plans = new WeakMap();
export function findPlan(g) {
  if (!plans.has(g)) {
    const h = isWon(g) ? null : findHint(g);
    let plan = { moves: h ? [h] : [], sure: true };
    if (!h && !isWon(g)) {
      // Moving whole sequences is quick to search. Splitting them takes far longer.
      plan = search(g, false);
      if (!plan.moves.length) plan = search(g, true);
    }
    plans.set(g, plan);
  }
  return plans.get(g);
}
function search(g, split) {
  const name = (col) => col.map((card) => rankOf(card) + suitOf(g, card)).join();
  const start = { cols: g.cols, down: g.down, names: g.cols.map(name), joins: 0, back: null, move: null };
  // The order of the columns makes no difference.
  const key = (names) => [...names].sort().join('|');
  const seen = new Set([key(start.names)]), queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const at = queue[q], { cols, down } = at;
    const gap = cols.findIndex((col) => !col.length);
    for (let from = 0; from < 10; from++) {
      const col = cols[from], first = head(at.g ??= { suits: g.suits, cols, down }, from);
      for (let i = first; i < (split ? col.length : Math.min(first + 1, col.length)); i++) {
        for (let to = 0; to < 10; to++) {
          if (!legal(at.g, from, i, to)) continue;
          const target = cols[to];
          if (!target.length && (i === 0 || to !== gap)) continue;
          const join = target.length > 0 && suitOf(g, target[target.length - 1]) === suitOf(g, col[i]);
          const joins = at.joins + (join ? 1 : 0) - (i > first ? 1 : 0);
          const turns = i > 0 && i === down[from];
          const full = join && rankOf(col[col.length - 1]) === 1 && rankOf(target[head(at.g, to)]) === 13;
          const next = { back: at, move: { from, i, to, why: full ? 'completes' : turns ? 'turns' : join ? 'builds' : 'leads' }, joins };
          if (turns || full || joins > 0) {
            const moves = [];
            for (let n = next; n.move; n = n.back) moves.unshift(n.move);
            return { moves, sure: true };
          }
          next.cols = cols.slice(); next.names = at.names.slice(); next.down = down;
          next.cols[from] = col.slice(0, i); next.cols[to] = target.concat(col.slice(i));
          next.names[from] = name(next.cols[from]); next.names[to] = name(next.cols[to]);
          const k = key(next.names);
          if (seen.has(k)) continue;
          if (seen.size >= SEARCH_LIMIT) return { moves: [], sure: false };
          seen.add(k); queue.push(next);
        }
      }
    }
  }
  return { moves: [], sure: true };
}
