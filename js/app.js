import * as E from './engine.js';
import * as P from './progress.js';
import { createTable } from './table.js';
import { icon, suit, backArt, RANKS, cardName } from './art.js';

const SAVE_KEY = 'spiderharp.v1';
const UNDO_LIMIT = 200;
const RANK_NAMES = ['ace', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'jack', 'queen', 'king'];

const stage = document.getElementById('stage');
const screen = document.getElementById('screen');
const dialog = document.getElementById('dialog');

const S = {
  // saved
  player: P.newPlayer(), pick: 1, live: false, game: null, past: [], mode: { suits: 1, daily: false }, hint: null, hintPaid: false,
  // this visit only
  screen: 'home', sel: null, msg: '', asking: null, result: null, next: null,
};
const SAVED = ['player', 'pick', 'live', 'game', 'past', 'mode', 'hint', 'hintPaid'];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!saved || !saved.player || (saved.live && !saved.game)) return;
    for (const key of SAVED) if (key in saved) S[key] = saved[key];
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
  set({ game, mode: m, live: true, past: [], sel: null, hint: null, hintPaid: false, msg: '', asking: null, result: null, next: null, screen: 'table' }, 'deal');
}
function finish(won, next) {
  if (!S.live) return;
  const { player, result } = P.finish(S.player, S.game, S.mode, won);
  set({
    player, result, live: false, game: null, past: [], hint: null, hintPaid: false, sel: null, msg: '', asking: null, screen: 'result',
    next: next || (S.mode.daily && !won ? { daily: true } : mode(S.mode.suits)),
  });
}
function go(game, anim = 'move') {
  const { awards, ...before } = S.game;
  set({ game, past: [...S.past, before].slice(-UNDO_LIMIT), sel: null, hint: null, hintPaid: false, msg: '' }, anim);
}
const showHint = (h) => go(h.stock ? E.dealRow(S.game) : E.move(S.game, h.from, h.i, h.to));

const play = {
  // Tap a card to pick it up, then a column to put it down. i is null for an empty column.
  tap(c, i) {
    const { game: g, sel } = S;
    if (sel && sel.c !== c && E.legal(g, sel.c, sel.i, c)) return go(E.move(g, sel.c, sel.i, c));
    if (sel && sel.c === c) return set({ sel: null, msg: '' });
    if (i === null || i < g.down[c]) return sel ? set({ sel: null, msg: '' }) : undefined;
    if (i < E.head(g, c)) return set({ sel: null, hint: null, msg: 'Only cards of one suit in order move together.' });
    set({ sel: { c, i }, hint: null, msg: 'Now tap the column to move to.' });
  },
  drop(c, i, to) {
    if (to !== null && E.legal(S.game, c, i, to)) return go(E.move(S.game, c, i, to));
    set({ sel: null, msg: to === null ? '' : 'That card needs to go on one rank higher.' }, 'move');
  },
  hint() {
    const g = S.game;
    if (S.hint || E.isWon(g)) return;
    const h = E.findHint(g);
    if (!h) return set({ msg: 'No good move found, so no hint was used. Try Undo or a new deal.' });
    if (S.hintPaid) return set({ hint: h, sel: null, msg: '' });
    if (g.hints < 1) return set({ msg: 'No hints left. Every second run you complete earns one.' });
    set({ game: { ...g, hints: g.hints - 1 }, hint: h, hintPaid: true, sel: null, msg: '' });
  },
  doHint() { if (S.hint) showHint(S.hint); },
  undo() {
    if (!S.past.length) return set({ msg: 'Nothing to undo.' });
    set({
      game: E.undo(S.game, S.past[S.past.length - 1]), past: S.past.slice(0, -1),
      sel: null, hint: null, hintPaid: false, msg: `Move undone. Undo costs ${E.POINTS.undo} points.`,
    }, 'move');
  },
  row() {
    const g = S.game;
    if (!g.stock.length) return set({ msg: 'No rows left to deal.' });
    if (!E.canDealRow(g)) return set({ msg: 'Fill the empty column before you deal.' });
    go(E.dealRow(g), 'row');
  },
  cancel() { if (S.sel || S.hint) set({ sel: null, hint: null, msg: '' }); },
};

const actions = {
  home: () => set({ screen: 'home', sel: null }),
  table: () => set({ screen: 'table' }),
  points: () => set({ screen: 'points' }),
  collection: () => set({ screen: 'collection' }),
  pick: (n) => { if (S.player.level >= P.SUIT_LEVEL[n]) set({ pick: +n }); },
  deal: () => ask(mode(S.pick)),
  daily: () => (dailyLive() ? set({ screen: 'table' }) : ask({ daily: true })),
  newDeal: () => ask(mode(S.mode.suits)),
  useTable: (i) => { if (S.player.level >= P.TABLES[i].level) set({ player: { ...S.player, table: +i } }); },
  useBack: (i) => { if (S.player.level >= P.BACKS[i].level) set({ player: { ...S.player, back: +i } }); },
  end: () => finish(false, S.asking),
  keep: () => set({ asking: null, screen: 'table' }),
  score: () => finish(true),
  again: () => begin(S.next),
  undo: play.undo, hint: play.hint, doHint: play.doHint, row: play.row,
};

const dailyLive = () => S.live && S.mode.daily && S.mode.day === today();

/* ---------- pages ---------- */

const btn = (act, cls, label, arg = '') => `<button class="${cls}" data-act="${act}" data-arg="${arg}">${label}</button>`;
const pageHead = (title) => `<header class="page-head"><button class="square" data-act="home" aria-label="Back to home">${icon('back', 22)}</button><h1>${title}</h1></header>`;
const levelPct = () => (S.player.level >= P.TOP_LEVEL ? 100 : Math.round((S.player.xp / P.need(S.player.level)) * 100));
const levelGoal = () => (S.player.level >= P.TOP_LEVEL ? 'points at the top level' : `of ${P.fmt(P.need(S.player.level))} points to level ${S.player.level + 1}`);

const MODES = [[1, 's', 'Points as scored'], [2, 'sh', '1.5 times the points'], [4, 'shdc', 'Double points']];

function homePage() {
  const { player: p, live, game: g } = S;
  const modes = MODES.map(([n, suits, note]) => {
    const lock = p.level < P.SUIT_LEVEL[n], on = !lock && S.pick === n;
    return `<button class="mode" data-act="pick" data-arg="${n}" aria-pressed="${on}" aria-disabled="${lock}">
      <span class="suits">${[...suits].map((s) => suit(s, n === 4 ? 26 : 34, on ? undefined : '#FDFDFA')).join('')}</span>
      <b>${P.suitsText(n)}</b><span>${lock ? 'Opens at level ' + P.SUIT_LEVEL[n] : note}</span></button>`;
  }).join('');
  const levels = RANKS.map((r, i) => {
    const near = i === p.level - 1 || i === p.level;
    const face = i < p.level ? `<div class="face serif">${r}${suit('s', 30)}</div>` : `<div class="backdrop"><span class="serif">${r}</span></div>`;
    return `<li class="${near ? 'near' : ''} ${i === p.level - 1 ? 'now' : ''}">${face}<span>${P.REWARDS[i]}</span></li>`;
  }).join('');
  return `<header class="home-head wrap"><h1>SpiderHarp</h1><nav>
      <span class="count"><span class="coin">${live ? g.hints : p.bank}</span>hints</span>
      ${btn('points', 'btn line small', 'How points work')}${btn('collection', 'btn line small', 'Collection')}</nav></header>
    <div class="home-body wrap"><section class="play">
      ${live ? `<button class="continue" data-act="table"><span class="serif">Continue game</span><span>${S.mode.daily ? 'Daily deal, ' : ''}${P.suitsText(S.mode.suits)}, ${g.done.length} of 8 runs<br>${P.fmt(g.pts)} points</span></button>` : ''}
      <h2>Start a new deal</h2><div class="modes">${modes}</div>
      ${btn('deal', 'btn deal', 'Deal ' + P.suitsText(S.pick))}</section>
      ${dailyCard()}</div>
    <footer class="track"><div class="wrap"><div class="line"><span><b>Level ${p.level}</b>, ${RANK_NAMES[p.level - 1]} of spades</span>
      <span><b>${P.fmt(p.xp)}</b> ${levelGoal()}</span></div><ol class="levels" style="margin:0;padding:0">${levels}</ol></div></footer>`;
}

function dailyCard() {
  const now = new Date(), day = today();
  const won = P.dailyWon(S.player, day), streak = P.currentStreak(S.player, day);
  const before = Math.min(streak - (won ? 1 : 0), 4);
  const days = Array.from({ length: 7 }, (_, i) => {
    const k = i - before, d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k);
    const on = k < 0 || (k === 0 && won);
    return `<div class="${on ? 'on' : ''} ${k === 0 ? 'today' : ''}"><i>${on ? icon('check', 20, 3) : ''}</i>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</div>`;
  }).join('');
  const text = won ? "Today's deal is won. Come back tomorrow to keep your streak going."
    : `${streak ? `Win today to make it ${streak + 1} days in a row.` : 'Win today to start a streak.'} That adds <b>${P.streakPoints(streak + 1)} points</b> and <b>1 hint</b>.`;
  return `<section class="daily"><div class="date"><span class="serif">${now.getDate()}</span><div><h2 class="title">Daily deal</h2>
    ${now.toLocaleDateString('en-GB', { weekday: 'long' })}, ${now.toLocaleDateString('en-GB', { month: 'long' })}</div></div>
    <div class="days">${days}</div><p>${text}</p>
    ${won ? '' : btn('daily', 'btn red', dailyLive() ? 'Continue daily deal' : 'Play daily deal')}</section>`;
}

function resultPage() {
  const { result: r, player: p, next } = S;
  const upcoming = p.level < P.TOP_LEVEL && !r.gains.length
    ? [{ text: `Next: ${P.REWARDS[p.level].toLowerCase()} at level ${p.level + 1}`, color: '#FDFDFA', badge: RANKS[p.level] }] : [];
  const gains = [...r.gains, ...upcoming].map((k) => {
    const use = k.use && (S.player[k.use] === k.index ? 'In use' : 'Use it');
    return `<div class="gain"><i class="${k.round ? 'round' : ''}" style="background:${k.color}">${k.badge || ''}</i><span>${k.text}</span>
      ${use ? btn(k.use === 'table' ? 'useTable' : 'useBack', '', use, k.index) : ''}</div>`;
  }).join('');
  return `<div class="result wrap"><section class="sheet"><h1>${r.won ? 'You won the deal' : 'Deal ended'}</h1>
      <table class="score-table"><thead><tr><th scope="col">Score</th><th scope="col">Count</th><th scope="col">Points</th></tr></thead>
      <tbody>${r.rows.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>
      <div class="total"><span>Total</span><span class="serif">${r.total}</span></div></section>
    <section class="outcome"><div class="level-cards serif" aria-hidden="true">
      ${r.up ? `<div class="old">${RANKS[r.from - 1]}${suit('s', 26)}</div>` : ''}<div class="new">${RANKS[p.level - 1]}${suit('s', 68)}</div></div>
      <div class="reach"><h2 class="title">${r.up ? 'You reached level' : 'Level'} ${p.level}</h2>
        <div class="bar"><i style="width:${levelPct()}%"></i></div><div>${P.fmt(p.xp)} ${levelGoal()}</div></div>
      <div class="gains">${gains}</div>
      <div class="next">${btn('home', 'btn line', 'Home')}${btn('again', 'btn gold', next.daily ? 'Play daily deal' : 'Deal ' + P.suitsText(next.suits))}</div></section></div>`;
}

function collectionPage() {
  const { player: p } = S;
  const cards = [1, 3, 2, 4].flatMap((n, c) => Array.from({ length: n }, (_, i) => `<i style="left:${18 + c * 56}px;top:${18 + i * 18}px"></i>`)).join('');
  const item = (x, i, act, on, art) => {
    const lock = p.level < x.level;
    return `<button class="item" data-act="${act}" data-arg="${i}" aria-pressed="${on}" aria-disabled="${lock}">${art}
      <span class="name">${lock ? icon('lock', 20) : on ? icon('check', 20, 3) : ''}${x.name}${lock ? ', level ' + x.level : ''}</span></button>`;
  };
  return `${pageHead('Collection')}<div class="page collection wrap"><h2 class="title">Tables</h2>
    <div class="tables">${P.TABLES.map((t, i) => item(t, i, 'useTable', p.table === i, `<div class="swatch" style="background:${t.felt}"><div>${cards}</div></div>`)).join('')}</div>
    <h2 class="title">Card backs</h2>
    <div class="backs">${P.BACKS.map((b, i) => item(b, i, 'useBack', p.back === i, `<div class="back" style='background-color:${b.color};background-image:${backArt(b)}'></div>`)).join('')}</div></div>`;
}

function pointsPage() {
  const N = E.POINTS;
  const table = (rows) => `<table><thead><tr><th scope="col">Bonus</th><th scope="col">How you earn it</th><th scope="col">Points</th></tr></thead><tbody>
    ${rows.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>`;
  const earn = [['3', 'You start with three.'], ['+1', 'For every second run you complete.'], ['+1', 'For each new level.'], ['+1', 'For winning the daily deal.']];
  return `${pageHead('How points work')}<div class="page points wrap"><section class="sheet">
      <div><h2 class="title">While you play</h2>${table([
        ['Card turned', 'Uncover a face-down card.', '+' + N.turned],
        ['Empty column', 'Clear a column for the first time.', '+' + N.empty],
        ['Run complete', 'Build king to ace in one suit.', '+' + N.run],
        ['Clean run', 'Finish a run with no undo since the last one.', '+' + N.clean],
        ['Quick pair', `Finish two runs within ${E.PAIR_MOVES} moves.`, '+' + N.pair],
        ['Undo', 'Take back a move.', '\u2212' + N.undo]])}</div>
      <div><h2 class="title">When you win</h2>${table([
        ['Moves saved', `For every move under ${E.PAR_MOVES}.`, '+' + N.saved],
        ['Daily streak', 'For each day in a row, up to 7 days.', '+' + N.streak]])}</div></section>
    <aside><section><h2 class="title">Harder deals pay more</h2>
      ${MODES.map(([n, suits]) => `<div class="pay"><span>${[...suits].map((s) => suit(s, 24, '#FDFDFA')).join('')}${P.suitsText(n)}</span><span class="serif">\u00d7 ${P.MULTIPLIER[n]}</span></div>`).join('')}
      <p>This counts when you win. If you end a deal early, you keep the points you scored.</p></section>
      <section class="earn"><h2 class="title">Earning hints</h2><ul>${earn.map(([n, t]) => `<li><span class="coin">${n}</span>${t}</li>`).join('')}</ul>
      <p>You can hold up to ${E.MAX_HINTS}. If there is no good move to show, your hint is not used.</p></section></aside></div>`;
}

const PAGES = { home: homePage, result: resultPage, collection: collectionPage, points: pointsPage };

/* ---------- drawing ---------- */

const table = createTable({ screen, play });
let shown = null, asked = null, beforeDialog = null;

function hintText(h) {
  if (h.stock) return 'Deal a new row.';
  const { game: g } = S, target = g.cols[h.to];
  return `Move the ${cardName(g, g.cols[h.from][h.i])}` + (target.length ? ` onto the ${cardName(g, target[target.length - 1])}.` : ' to the empty column.');
}

function render(anim) {
  const { player: p } = S, t = P.TABLES[p.table], b = P.BACKS[p.back];
  const css = document.documentElement.style;
  css.setProperty('--felt', t.felt); css.setProperty('--rail', t.rail);
  css.setProperty('--back', b.color); css.setProperty('--back-art', backArt(b));
  document.querySelector('meta[name=theme-color]').content = t.rail;

  if (S.screen === 'table') {
    if (shown !== 'table') table.mount();
    table.update({
      game: S.game, sel: S.sel, hint: S.hint, hintText: S.hint && hintText(S.hint), msg: S.msg,
      level: p.level, levelPct: levelPct(),
    }, anim || (shown === 'table' ? 'settle' : null));
  } else {
    // Redrawing replaces the buttons, so put focus back where it was.
    const held = screen.contains(document.activeElement) ? document.activeElement.dataset : null;
    if (shown === 'table') table.unmount();
    screen.innerHTML = PAGES[S.screen]();
    if (held && shown === S.screen) screen.querySelector(`[data-act="${held.act}"][data-arg="${held.arg}"]`)?.focus();
  }
  shown = S.screen;

  if (S.asking !== asked) {
    asked = S.asking;
    screen.inert = !!asked;
    if (asked) {
      beforeDialog = document.activeElement;
      dialog.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="ask-title"><div><h2 class="title" id="ask-title">End this deal?</h2>
        <p>You keep the <b>${P.fmt(S.game.pts)} points</b> you scored. The suit multiplier and win bonuses only count when you win.</p>
        <div class="next">${btn('end', 'btn outline', 'End deal')}${btn('keep', 'btn red', 'Keep playing')}</div></div></div>`;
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
  else if (key === 'escape') play.cancel();
});
// The date may have changed while the tablet was asleep.
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.screen === 'home') render(); });

load();
fit();
new ResizeObserver(fit).observe(document.getElementById('viewport'));
render();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
