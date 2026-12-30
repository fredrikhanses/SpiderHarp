import * as E from './engine.js';
import * as P from './progress.js';
import { createTable } from './table.js';
import { icon, suit, RANKS, cardName, suitColor, levelFace } from './art.js';
import { backArt } from './backs.js';
import { T, LANGUAGES, LANGUAGE_NAMES, setLanguage, deviceLanguage } from './i18n.js';

const SAVE_KEY = 'spiderharp.v1';
const UNDO_LIMIT = 200;
const DOUBLE_TAP = 300;      // milliseconds in which a second tap doesn't move another card

const stage = document.getElementById('stage');
const screen = document.getElementById('screen');
const dialog = document.getElementById('dialog');

const S = {
  // saved (lang stays null until the player picks a language)
  lang: null, quick: false, clock: false, four: false, stats: null,
  player: P.newPlayer(), pick: 1, live: false, game: null, past: [], mode: { suits: 1, daily: false }, hint: null, hintPaid: false,
  plan: null, // the moves a hint is the first of, while the player follows them
  time: null, // seconds spent on this deal, null for deals started before this was kept
  // this visit only
  screen: 'home', suit: null, sel: null, cheat: false, msg: '', asking: null, result: null, next: null,
};
const SAVED = ['lang', 'quick', 'clock', 'four', 'stats', 'time', 'plan', 'player', 'pick', 'live', 'game', 'past', 'mode', 'hint', 'hintPaid'];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || !saved.player || (saved.live && !saved.game)) return;
    for (const key of SAVED) if (key in saved) S[key] = saved[key];
    // Older saves kept the reason as English text. The hint is paid for, so asking again is free.
    if (S.hint && !(S.hint.why in LANGUAGES.en.why)) S.hint = null;
  } catch { /* unreadable or blocked storage: start fresh */ }
}
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(Object.fromEntries(SAVED.map((key) => [key, S[key]]))));
  } catch { /* storage full or blocked: the game still plays */ }
}
function set(changes, anim) {
  Object.assign(S, changes);
  if (SAVED.some((key) => key in changes)) save();
  render(anim);
}

const today = () => P.dayNumber(new Date());

/* ---------- playing ---------- */

const mode = (suits) => ({ suits, daily: false });
const dailyMode = () => ({ suits: S.player.level >= P.SUIT_LEVEL[2] ? 2 : 1, daily: true, day: today() });

function ask(next) {
  if (S.live && S.game.moves > 0) return set({ asking: next });
  begin(next);
}
function begin(next) {
  const m = next.daily ? dailyMode() : next;
  const seed = m.daily ? P.dailySeed(new Date()) : Math.floor(Math.random() * 1e9);
  const game = E.deal(seed, m.suits, S.live ? S.game.hints : S.player.bank);
  lastMove = performance.now();
  set({ game, mode: m, live: true, time: 0, past: [], sel: null, cheat: false, plan: null, hint: null, hintPaid: false, msg: '', asking: null, result: null, next: null, screen: 'table' }, 'deal');
}
function finish(won, next) {
  if (!S.live) return;
  const time = spent();
  const { player, result } = P.finish(S.player, S.game, S.mode, won);
  const stats = P.record(S.stats, S.game, S.mode, won, { points: result.points, time, before: S.player, after: player });
  set({
    player, result: { ...result, time }, stats, live: false, game: null, past: [], plan: null, hint: null, hintPaid: false, sel: null, cheat: false, msg: '', asking: null, screen: 'result',
    next: next || (S.mode.daily && !won ? { daily: true } : mode(S.mode.suits)),
  });
}
function go(game, anim = 'move', plan = null) {
  const { awards, ...before } = S.game;
  set({ game, time: spent(), past: [...S.past, before].slice(-UNDO_LIMIT), sel: null, cheat: false, plan, hint: null, hintPaid: false, msg: '' }, anim);
}
const showHint = (h) => (h.stock ? go(E.dealRow(S.game), 'move') : put(h.from, h.i, h.to));

// While cheating any column will do. A move the rules allow is still free.
const canPut = (c, i, to) => E.legal(S.game, c, i, to) || (S.cheat && E.canCheat(S.game, c, i, to));
const put = (c, i, to) => {
  const step = S.plan?.[0], follows = step && step.from === c && step.i === i && step.to === to;
  go((E.legal(S.game, c, i, to) ? E.move : E.cheat)(S.game, c, i, to), 'move', follows ? S.plan.slice(1) : null);
};
// When to suggest cheating. The search for moves can give up early, so a hint that finds nothing counts too.
const suggestCheat = () => E.isStuck(S.game) || S.msg === 'noMove';

// Time runs while the table is on screen and the deal isn't won. Without a move it stops after five
// minutes, for a tablet left on the table.
const LONGEST_THINK = 300;
let lastMove = null; // when S.time was last brought up to date, null while the clock is stopped
function elapsed() {
  if (S.time === null || lastMove === null || E.isWon(S.game)) return S.time;
  return S.time + Math.min((performance.now() - lastMove) / 1000, LONGEST_THINK);
}
function spent() {
  const time = elapsed();
  if (lastMove !== null) lastMove = performance.now();
  return time;
}
function pause() {
  if (lastMove === null) return;
  S.time = spent();
  lastMove = null;
  save();
}
function resume() {
  if (S.screen === 'table' && !document.hidden) lastMove ??= performance.now();
}
const clockText = () => (S.clock && S.time !== null ? P.clock(elapsed()) : '');

let lastQuick = 0;

const play = {
  // Tap a card to pick it up, then a column to put it down. i is null for an empty column.
  tap(c, i) {
    const { game: g, sel } = S;
    if (sel && sel.c !== c && canPut(sel.c, sel.i, c)) return put(sel.c, sel.i, c);
    if (sel && sel.c === c) return set({ sel: null, msg: '' });
    if (i === null || i < g.down[c]) return sel ? set({ sel: null, msg: '' }) : undefined;
    if (i < E.head(g, c)) return set({ sel: null, hint: null, msg: 'sequence' });
    if (S.quick && !S.cheat) return play.quick(c, i);
    set({ sel: { c, i }, hint: null, msg: 'target' });
  },
  // One-tap moves: the card finds its own place, the hinted one if a hint is showing.
  quick(c, i) {
    if (performance.now() - lastQuick < DOUBLE_TAP) return;
    const { game: g, hint: h } = S;
    const to = h && h.from === c && h.i === i ? h.to : E.bestPlace(g, c, i);
    if (to === null) return set({ hint: null, msg: 'noPlace' });
    lastQuick = performance.now();
    put(c, i, to);
  },
  drop(c, i, to) {
    if (to !== null && canPut(c, i, to)) return put(c, i, to);
    set({ sel: null, msg: to === null ? '' : 'rank' }, 'move');
  },
  hint() {
    const g = S.game;
    if (S.hint || E.isWon(g)) return;
    const plan = S.plan?.length ? S.plan : E.findPlan(g).moves, h = plan[0];
    if (!h) return set({ msg: 'noMove' });
    if (S.hintPaid) return set({ hint: h, plan, sel: null, cheat: false, msg: '' });
    if (g.hints < 1) return set({ msg: 'noHints' });
    set({ game: { ...g, hints: g.hints - 1, used: (g.used || 0) + 1 }, hint: h, plan, hintPaid: true, sel: null, cheat: false, msg: '' });
  },
  doHint() { if (S.hint) showHint(S.hint); },
  undo() {
    if (!S.past.length) return set({ msg: 'noUndo' });
    set({
      game: E.undo(S.game, S.past[S.past.length - 1]), past: S.past.slice(0, -1), time: spent(),
      sel: null, cheat: false, plan: null, hint: null, hintPaid: false, msg: 'undone',
    }, 'move');
  },
  row() {
    const g = S.game;
    if (!E.canDealRow(g)) return set({ msg: 'noRows' });
    go(E.dealRow(g), 'row');
  },
  // Turns cheating on or off. It is paid for when the cards land.
  cheat() {
    if (S.cheat) return set({ cheat: false, sel: null, msg: '' });
    if (!E.isWon(S.game)) set({ cheat: true, hint: null, msg: S.sel ? 'target' : '' });
  },
  cancel() { if (S.sel || S.hint || S.cheat) set({ sel: null, cheat: false, hint: null, msg: '' }); },
};

const actions = {
  home: () => { pause(); set({ screen: 'home', suit: null, sel: null, cheat: false }); },
  table: () => set({ screen: 'table' }),
  points: () => set({ screen: 'points' }),
  stats: () => set({ screen: 'stats' }),
  settings: () => set({ screen: 'settings' }),
  collection: () => set({ screen: 'collection', suit: null }),
  suit: (i) => set({ suit: +i }),
  pick: (n) => { if (S.player.level >= P.SUIT_LEVEL[n]) set({ pick: +n }); },
  deal: () => ask(mode(S.pick)),
  daily: () => (dailyLive() ? set({ screen: 'table' }) : ask({ daily: true })),
  newDeal: () => ask(mode(S.mode.suits)),
  useTable: (i) => { if (S.player.level >= P.TABLES[i].level) set({ player: { ...S.player, table: +i } }); },
  useBack: (i) => { if (S.player.level >= P.BACKS[i].level) set({ player: { ...S.player, back: +i } }); },
  quick: () => set({ quick: !S.quick }),
  clock: () => set({ clock: !S.clock }),
  four: () => set({ four: !S.four }),
  lang: (lang) => { setLanguage(lang); set({ lang }); },
  end: () => finish(false, S.asking),
  keep: () => set(S.asking.reset ? { asking: null } : { asking: null, screen: 'table' }),
  askReset: () => set({ asking: { reset: true } }),
  reset: () => set({ asking: null, stats: freshStats() }),
  score: () => finish(true),
  again: () => begin(S.next),
  undo: play.undo, hint: play.hint, doHint: play.doHint, row: play.row, cheat: play.cheat,
};

// A daily streak that is still going is part of the player's progress, so it stays.
const freshStats = () => P.newStats(today(), P.currentStreak(S.player, today()));
const dailyLive = () => S.live && S.mode.daily && S.mode.day === today();

/* ---------- pages ---------- */

const btn = (act, cls, label, arg = '') => `<button class="${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
// Shows its icon in portrait, where the word doesn't fit.
const compact = (act, art, label) => `<button class="btn line small compact" data-act="${act}" data-arg="" aria-label="${label}">${icon(art, 24)}<span>${label}</span></button>`;
const pageHead = (title, extra = '') => `<header class="page-head"><button class="square" data-act="home" aria-label="${T.t.backHome}">${icon('back', 22)}</button><h1>${title}</h1>${extra}</header>`;
const levelPct = () => (S.player.level >= P.TOP_LEVEL ? 100 : Math.min(100, Math.round((S.player.xp / P.need(S.player.level)) * 100)));
const levelGoal = () => (S.player.level >= P.TOP_LEVEL ? T.t.goalTop : T.t.goal(P.fmt(P.need(S.player.level)), S.player.level + 1));

// One suit of levels is on show at a time: the player's own, until they pick another.
const shownSuit = () => S.suit ?? P.levelSuit(S.player.level);
const suitTabs = () => `<div class="suit-tabs" role="group" aria-label="${T.t.chooseSuit}">${P.LEVEL_SUITS.map((s, i) => {
  const on = i === shownSuit();
  return `<button data-act="suit" data-arg="${i}" aria-pressed="${on}" aria-label="${T.t.levelsIn(T.t.suits[s], i * 13 + 1, i * 13 + 13)}">${suit(s, 24, on ? undefined : '#FDFDFA')}</button>`;
}).join('')}</div>`;

const MODES = [[1, 's'], [2, 'sh'], [4, 'shdc']];

function homePage() {
  const { player: p, live, game: g } = S, { t } = T;
  const modes = MODES.map(([n, suits]) => {
    const lock = p.level < P.SUIT_LEVEL[n], on = S.pick === n;
    return `<button class="mode" data-act="pick" data-arg="${n}" aria-pressed="${on}" aria-disabled="${lock}">
      <span class="suits">${[...suits].map((s) => suit(s, n === 4 ? 28 : 34)).join('')}</span>
      <b>${P.suitsText(n)}</b>${lock ? `<span>${t.opensAt(P.SUIT_LEVEL[n])}</span>` : ''}${on ? `<i>${icon('check', 18, 3)}</i>` : ''}</button>`;
  }).join('');
  const levels = RANKS.map((r, i) => {
    const level = shownSuit() * 13 + i + 1, near = level === p.level || level === p.level + 1;
    const face = level <= p.level ? `<div class="face serif">${levelFace(level, 30)}</div>` : `<div class="backdrop"><span class="serif">${r}</span></div>`;
    return `<li class="${near ? 'near' : ''} ${level === p.level ? 'now' : ''}">${face}<span>${P.rewardName(level)}</span></li>`;
  }).join('');
  const langs = Object.keys(LANGUAGES).map((l) => `<button data-act="lang" data-arg="${l}" lang="${l}" aria-label="${LANGUAGE_NAMES[l]}" aria-pressed="${l === T.lang}">${l.toUpperCase()}</button>`).join('');
  return `<header class="home-head wrap"><h1>${t.name}</h1><nav>
      <span class="langs" role="group" aria-label="${t.language}">${langs}</span>
      <span class="count"><span class="coin">${live ? g.hints : p.bank}</span>${t.hints}</span>
      ${btn('points', 'btn line small', t.pointsLink)}
      ${compact('stats', 'chart', t.stats)}${btn('collection', 'btn line small', t.collection)}${compact('settings', 'cog', t.settings)}</nav></header>
    <section class="track"><div class="wrap"><div class="line"><span><b>${t.level(p.level)}</b>, ${t.levelCard(P.levelRank(p.level), t.suits[P.LEVEL_SUITS[P.levelSuit(p.level)]])}</span>${suitTabs()}
      <span><b>${P.fmt(p.xp)}</b> ${levelGoal()}</span></div><ol class="levels" style="margin:0;padding:0">${levels}</ol></div></section>
    <div class="home-body wrap"><section class="play">
      ${live ? `<button class="continue" data-act="table"><span class="serif">${t.continueGame}</span><span>${S.mode.daily ? t.dailyPrefix : ''}${P.suitsText(S.mode.suits)}, ${t.runsOf(g.done.length)}<br>${t.pointCount(P.fmt(g.pts))}</span></button>` : ''}
      <div class="new-deal"><h2 class="title">${t.startNew}</h2><div class="modes">${modes}</div>
        <div class="go"><p><b class="serif">\u00d7 ${P.fmt(P.MULTIPLIER[S.pick])}</b> ${t.points}</p>${btn('deal', 'btn gold', icon('play', 22) + t.dealSuits(P.suitsText(S.pick)))}</div></div></section>
      ${dailyCard()}</div>`;
}

function dailyCard() {
  const now = new Date(), day = today(), { t } = T;
  const date = (d, part) => { const s = d.toLocaleDateString(t.dateLocale, part); return s[0].toUpperCase() + s.slice(1); };
  const won = P.dailyWon(S.player, day), streak = P.currentStreak(S.player, day);
  const before = Math.min(streak - (won ? 1 : 0), 4);
  const days = Array.from({ length: 7 }, (_, i) => {
    const k = i - before, d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
    const on = k < 0 || (k === 0 && won);
    return `<div class="${on ? 'on' : ''} ${k === 0 ? 'today' : ''}"><i>${on ? icon('check', 20, 3) : ''}</i>${date(d, { weekday: 'short' })}</div>`;
  }).join('');
  const text = won ? t.dailyDone
    : `${streak ? t.dailyNext(streak + 1) : t.dailyFirst} ${t.dailyReward(P.streakPoints(streak + 1))}`;
  return `<section class="daily"><div class="date"><span class="serif">${now.getDate()}</span><div><h2 class="title">${t.daily}</h2>
    ${date(now, { weekday: 'long' })}, ${now.toLocaleDateString(t.dateLocale, { month: 'long' })}</div></div>
    <div class="days">${days}</div><p>${text}</p>
    ${won ? '' : btn('daily', 'btn red', dailyLive() ? t.continueDaily : t.playDaily)}</section>`;
}

function resultPage() {
  const { result: r, player: p, next } = S, { t } = T;
  const upcoming = p.level < P.TOP_LEVEL && !r.gains.length
    ? [{ text: t.next(P.rewardName(p.level + 1).toLowerCase(), p.level + 1), color: '#FDFDFA', badge: RANKS[P.levelRank(p.level + 1) - 1], ink: suitColor(P.LEVEL_SUITS[P.levelSuit(p.level + 1)]) }] : [];
  // Several levels at once can earn more than fits; the rest wait in the collection.
  const more = r.gains.length > 4 ? r.gains.length - 3 : 0;
  const list = more ? [...r.gains.slice(-3), { text: t.moreGains(more), color: '#FDFDFA', badge: '+' + more }] : [...r.gains, ...upcoming];
  const gains = list.map((k) => {
    const use = k.use && (S.player[k.use] === k.index ? t.inUse : t.use);
    return `<div class="gain"><i class="${k.round ? 'round' : ''}" style="background:${k.color}${k.ink ? `;color:${k.ink}` : ''}">${k.badge || ''}</i><span>${k.text}</span>
      ${use ? btn(k.use === 'table' ? 'useTable' : 'useBack', '', use, k.index) : ''}</div>`;
  }).join('');
  return `<div class="result wrap"><section class="sheet"><div class="ending"><h1>${r.won ? t.won : t.ended}</h1>${r.time === null ? '' : `<span>${t.time} <b>${P.clock(r.time)}</b></span>`}</div>
      <table class="score-table"><thead><tr><th scope="col">${t.colScore}</th><th scope="col">${t.colCount}</th><th scope="col">${t.colPoints}</th></tr></thead>
      <tbody>${r.rows.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>
      <div class="total"><span>${t.total}</span><span class="serif">${r.total}</span></div></section>
    <section class="outcome"><div class="level-cards serif" aria-hidden="true">
      ${r.up ? `<div class="old">${levelFace(r.from, 26)}</div>` : ''}<div class="new">${levelFace(p.level, 68)}</div></div>
      <div class="reach"><h2 class="title">${r.up ? t.reached(p.level) : t.level(p.level)}</h2>
        <div class="bar"><i style="width:${levelPct()}%"></i></div><div>${P.fmt(p.xp)} ${levelGoal()}</div></div>
      <div class="gains">${gains}</div>
      <div class="next">${btn('home', 'btn line', t.home)}${btn('again', 'btn gold', next.daily ? t.playDaily : t.dealSuits(P.suitsText(next.suits)))}</div></section></div>`;
}

function collectionPage() {
  const { player: p } = S, { t } = T;
  const cards = [1, 3, 2, 4].flatMap((n, c) => Array.from({ length: n }, (_, i) => `<i style="left:${18 + c * 56}px;top:${18 + i * 18}px"></i>`)).join('');
  // Four tables and five backs belong to each suit.
  const from = (list, size) => list.map((x, i) => [x, i]).slice(shownSuit() * size, (shownSuit() + 1) * size);
  const item = (x, name, i, act, on, art) => {
    const lock = p.level < x.level;
    return `<button class="item" data-act="${act}" data-arg="${i}" aria-pressed="${on}" aria-disabled="${lock}">${art}
      <span class="name">${lock ? icon('lock', 20) : on ? icon('check', 20, 3) : ''}<span>${lock ? t.locked(name, x.level) : name}</span></span></button>`;
  };
  return `${pageHead(t.collection, suitTabs())}<div class="page collection wrap"><h2 class="title">${t.tables}</h2>
    <div class="tables">${from(P.TABLES, 4).map(([x, i]) => item(x, t.tableNames[i], i, 'useTable', p.table === i, `<div class="swatch" style="background:${x.felt}"><div>${cards}</div></div>`)).join('')}</div>
    <h2 class="title">${t.backs}</h2>
    <div class="backs">${from(P.BACKS, 5).map(([b, i]) => item(b, t.backNames[i], i, 'useBack', p.back === i, `<div class="back" style='background-color:${b.color};background-image:${backArt(b)}'></div>`)).join('')}</div></div>`;
}

function pointsPage() {
  const N = E.POINTS, { t } = T;
  const table = (rows) => `<table><thead><tr><th scope="col">${t.colBonus}</th><th scope="col">${t.colHow}</th><th scope="col">${t.colPoints}</th></tr></thead><tbody>
    ${rows.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>`;
  const earn = t.earn.map((text, i) => [i ? '+1' : '3', text]);
  return `${pageHead(t.pointsPage)}<div class="page points wrap"><section class="sheet">
      <div><h2 class="title">${t.whilePlaying}</h2>${table([
        [t.bonus.turned, t.how.turned, '+' + N.turned],
        [t.bonus.empty, t.how.empty, '+' + N.empty],
        [t.bonus.run, t.how.run, '+' + N.run],
        [t.bonus.clean, t.how.clean, '+' + N.clean],
        [t.bonus.pair, t.how.pair(E.PAIR_MOVES), '+' + N.pair],
        [t.undo, t.how.undo, '\u2212' + N.undo],
        [t.cheat, t.how.cheat, '\u2212' + E.CHEAT_COST]])}</div>
      <div><h2 class="title">${t.whenWinning}</h2>${table([
        [t.movesSaved, t.how.saved(E.PAR_MOVES), '+' + N.saved],
        [t.dailyStreak, t.how.streak, '+' + N.streak]])}</div></section>
    <aside><section><h2 class="title">${t.harder}</h2>
      ${MODES.map(([n, suits]) => `<div class="pay"><span>${[...suits].map((s) => suit(s, 24, '#FDFDFA')).join('')}${P.suitsText(n)}</span><span class="serif">\u00d7 ${P.fmt(P.MULTIPLIER[n])}</span></div>`).join('')}</section>
      <section class="earn"><h2 class="title">${t.earning}</h2><ul>${earn.map(([n, text]) => `<li><span class="coin">${n}</span>${text}</li>`).join('')}</ul></section></aside></div>`;
}

function statsPage() {
  const { stats: s } = S, { t } = T, none = '\u2013';
  const cols = [P.allSuits(s), s.by[1], s.by[2], s.by[4]];
  const row = (name, value) => `<tr><th scope="row">${name}</th>${cols.map((k) => `<td>${value(k) ?? none}</td>`).join('')}</tr>`;
  const num = (x) => (x === null ? null : P.fmt(x));
  const streak = (name, now, best) => `<div class="streak"><span class="serif">${P.fmt(now)}</span><b>${name}</b>${t.bestIs(P.fmt(best))}</div>`;
  const list = [
    [t.dailyWins, s.dailyWins], [t.cleanWins, s.cleanWins], [t.sheetCheats, s.cheats], [t.hintsUsed, s.hints], [t.undosUsed, s.undos], [t.sheet.run, s.runs],
    [t.sheet.turned, s.turned], [t.movesMade, s.moves], [t.pointsScored, s.points],
  ].map(([name, n]) => [name, P.fmt(n)]).concat([[t.timePlayed, t.duration(Math.floor(s.time / 3600), Math.floor(s.time / 60) % 60)]]);
  return `${pageHead(t.stats, btn('askReset', 'btn line small', t.reset))}<div class="page stats wrap"><section class="sheet"><h2 class="title">${t.deals}</h2>
      <table><thead><tr><td></td>${[t.all, ...[1, 2, 4].map(P.suitsText)].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>
      ${row(t.played, (k) => P.fmt(k.played))}${row(t.wins, (k) => P.fmt(k.won))}${row(t.losses, (k) => P.fmt(k.played - k.won))}
      ${row(t.winRate, (k) => (k.played ? t.percent(Math.round((k.won / k.played) * 100)) : null))}${row(t.bestScore, (k) => num(k.best))}
      ${row(t.fewestMoves, (k) => num(k.moves))}${row(t.fastestWin, (k) => (k.time === null ? null : P.clock(k.time)))}</tbody></table></section>
    <aside><section class="streaks"><h2 class="title">${t.streaks}</h2><div>${streak(t.winStreak, s.streak, s.bestStreak)}
      ${streak(t.dailyStreak, P.currentStreak(S.player, today()), s.dailyBest)}</div></section>
      <section class="earn"><h2 class="title">${t.along}</h2><div class="facts">${list.map(([name, n]) => `<div class="fact"><span>${name}</span><b>${n}</b></div>`).join('')}</div></section></aside></div>`;
}

function settingsPage() {
  const { t } = T;
  const setting = (act, name, about, extra = '') => `<button class="setting" role="switch" data-act="${act}" data-arg="" aria-checked="${S[act]}" aria-label="${name}" aria-describedby="about-${act}">
    <span><b>${name}</b><span id="about-${act}">${about}</span></span>${extra}<i></i></button>`;
  return `${pageHead(t.settings)}<div class="page wrap"><div class="settings">${setting('clock', t.showTime, t.aboutTime)}${setting('quick', t.quick, t.aboutQuick)}
    ${setting('four', t.fourColors, t.aboutFour, `<span class="sample">${['s', 'h', 'c', 'd'].map((s) => suit(s, 30)).join('')}</span>`)}</div></div>`;
}

const PAGES = { home: homePage, result: resultPage, collection: collectionPage, points: pointsPage, stats: statsPage, settings: settingsPage };

/* ---------- drawing ---------- */

const table = createTable({ screen, play });
let shown = null, asked = null, beforeDialog = null;

function hintText(h) {
  if (h.stock) return T.t.hintRow;
  const { game: g } = S, target = g.cols[h.to];
  const card = cardName(g, g.cols[h.from][h.i]);
  return target.length ? T.t.hintOnto(card, cardName(g, target[target.length - 1])) : T.t.hintEmpty(card);
}

// The browser tab, and the name and icon label used when adding to a home screen.
function nameApp() {
  document.documentElement.lang = T.lang;
  document.title = T.t.name;
  document.querySelector('meta[name=apple-mobile-web-app-title]').content = T.t.name;
  document.querySelector('link[rel=manifest]').href = T.t.manifest;
}

function render(anim) {
  const { player: p } = S, t = P.TABLES[p.table], b = P.BACKS[p.back];
  if (document.documentElement.lang !== T.lang || document.title !== T.t.name) nameApp();
  const css = document.documentElement.style;
  css.setProperty('--felt', t.felt); css.setProperty('--rail', t.rail);
  css.setProperty('--back', b.color); css.setProperty('--back-art', backArt(b));
  document.querySelector('meta[name=theme-color]').content = t.rail;
  document.documentElement.classList.toggle('four-colors', S.four);

  if (S.screen === 'table') {
    if (shown !== 'table') { table.mount(); lastMove = performance.now(); }
    table.update({
      game: S.game, sel: S.sel, hint: S.hint, hintText: S.hint && hintText(S.hint), msg: S.msg,
      start: S.quick ? 'startQuick' : 'start', cheating: S.cheat, stuck: suggestCheat(),
      level: p.level, levelPct: levelPct(), time: clockText(),
    }, anim || (shown === 'table' ? 'settle' : null));
  } else {
    // Redrawing replaces the buttons, so put focus back where it was.
    const held = screen.contains(document.activeElement) ? document.activeElement.dataset : null;
    if (shown === 'table') { table.unmount(); lastMove = null; }
    screen.innerHTML = PAGES[S.screen]();
    if (held && shown === S.screen) screen.querySelector(`[data-act="${held.act}"][data-arg="${held.arg}"]`)?.focus();
  }
  shown = S.screen;

  if (S.asking !== asked) {
    asked = S.asking;
    screen.inert = !!asked;
    if (asked) {
      beforeDialog = document.activeElement;
      const { t } = T;
      const [title, text, act, yes, no] = asked.reset ? [t.resetTitle, t.resetText, 'reset', t.resetYes, t.resetNo]
        : [t.askTitle, t.askText(P.fmt(Math.max(0, S.game.pts))), 'end', t.endDeal, t.keepPlaying];
      dialog.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ask-title"><div><h2 class="title" id="ask-title">${title}</h2>
        <p>${text}</p>
        <div class="next">${btn(act, 'btn outline', yes)}${btn('keep', 'btn red', no)}</div></div></div>`;
      dialog.querySelector('[data-act=keep]').focus();
    } else {
      dialog.innerHTML = '';
      if (beforeDialog?.isConnected) beforeDialog.focus();
    }
  }
}

// Fill the window with a stage at least as large as the design, whatever the tablet's shape.
function fit() {
  const { clientWidth: vw, clientHeight: vh } = document.getElementById('viewport');
  if (!vw || !vh) return;
  const port = vh > vw;
  const zoom = Math.min(vw / (port ? 820 : 1180), vh / (port ? 1180 : 820));
  const W = vw / zoom, H = vh / zoom;
  stage.style.cssText = `width:${W}px;height:${H}px;transform:scale(${zoom})`;
  stage.classList.toggle('port', port);
  table.resize({ W, H, port, zoom });
}

stage.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b) actions[b.dataset.act](b.dataset.arg);
});
addEventListener('keydown', (e) => {
  if (S.asking) { if (e.key === 'Escape') actions.keep(); return; }
  if (S.screen !== 'table') { if (e.key === 'Escape') actions.home(); return; }
  if (e.altKey) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) { if (key === 'z' && !e.shiftKey) { e.preventDefault(); play.undo(); } return; }
  if (key === 'u') play.undo();
  else if (key === 'h') play.hint();
  else if (key === 'd') play.row();
  else if (key === 'c') play.cheat();
  else if (key === 'escape') play.cancel();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return pause();
  resume();
  // The date may have changed while the tablet was asleep.
  if (S.screen === 'home') render();
});
addEventListener('pagehide', pause);
addEventListener('pageshow', resume);
setInterval(() => { if (S.clock && S.screen === 'table') table.setTime(clockText()); }, 250);

load();
// Players from before statistics keep the daily streak they have.
S.stats ??= freshStats();
setLanguage(S.lang || deviceLanguage());
fit();
new ResizeObserver(fit).observe(document.getElementById('viewport'));
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
