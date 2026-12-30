// The card table. All 104 cards stay in the page and glide between places.
import * as E from './engine.js';
import { fmt } from './progress.js';
import { cardFace, cardName, icon, isRed, levelFace, suit } from './art.js';
import { T } from './i18n.js';

const TOP = 20;            // space above the columns
const EDGE = 32;           // screen pixels kept free at each side, clear of the system's back swipe
const DRAG_START = 9;      // how far a finger moves before a tap becomes a drag
const RUN_CARD = 50, RUN_HEIGHT = 72;

export function createTable({ screen, play }) {
  let size = { W: 1180, H: 820, port: false, zoom: 1 };
  let view = null;                       // latest data from update()
  let el = null;                         // page elements while mounted
  let cards = [];                        // { node, x, y, key } by card number
  let dealt = null;                      // which game the card faces were drawn for
  let geo = null;                        // column geometry
  let drag = null, skipClick = false;
  let cursor = { c: 0, i: 0 };           // card the arrow keys are on
  let settleTimer = 0;

  function mount() {
    screen.innerHTML = `<header class="table-head"><div class="left"><button class="square" data-act="home" aria-label="${T.t.leave}">${icon('back', 22)}</button>
        <div class="lvl-card serif"></div><div class="lvl"><span></span><div class="bar"><i></i></div></div></div>
        <div class="score"><span class="serif"></span>${T.t.points}</div>
        <div class="right"><b class="time" role="timer" aria-label="${T.t.time}"></b><span><b class="moves"></b> ${T.t.moves}</span><button class="btn line small" data-act="newDeal">${T.t.newDeal}</button></div></header>
      <div class="dock"><div class="left"><button class="btn line" data-act="undo">${icon('undo', 24)}${T.t.undo}</button>
        <button class="btn line cheat" data-act="cheat"><span class="serif">${fmt(-E.CHEAT_COST)}</span>${T.t.cheat}</button></div><div class="runs" role="img"></div>
        <div class="right"><button class="stock" data-act="row"><span class="pile"></span><span>${T.t.dealRow}</span></button>
        <button class="btn gold" data-act="hint">${T.t.hint}<span class="coin"></span></button></div></div>
      <div class="board"></div>
      <div class="notice" aria-live="polite"></div>
      <div class="win" aria-live="polite"></div>`;
    const q = (s) => screen.querySelector(s);
    el = {
      board: q('.board'), notice: q('.notice'), win: q('.win'), runs: q('.runs'), stock: q('.stock'), pile: q('.pile'), hints: q('.dock .coin'), cheat: q('.cheat'),
      pts: q('.score .serif'), moves: q('.moves'), time: q('.time'), lvlCard: q('.lvl-card'), lvl: q('.lvl span'), lvlBar: q('.lvl i'), slots: [],
    };
    for (let c = 0; c < 10; c++) {
      const b = document.createElement('button');
      b.className = 'slot'; b.tabIndex = -1; b.dataset.c = c;
      el.board.append(b); el.slots.push(b);
    }
    cards = Array.from({ length: 104 }, (_, id) => {
      const node = document.createElement('button');
      node.className = 'card away'; node.dataset.id = id; node.tabIndex = -1;
      el.board.append(node);
      return { node, x: 0, y: 0, key: '' };
    });
    dealt = null;
    el.board.addEventListener('click', onClick);
    el.board.addEventListener('pointerdown', onDown);
    el.board.addEventListener('pointermove', onMove);
    el.board.addEventListener('pointerup', (e) => onUp(e, true));
    el.board.addEventListener('pointercancel', (e) => onUp(e, false));
    el.board.addEventListener('keydown', onKey);
    el.board.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function unmount() { clearTimeout(settleTimer); el = null; view = null; drag = null; cards = []; }

  function measure() {
    const { W, port } = size, h = el.board.clientHeight;
    const pad = port ? 18 : 24, gap = port ? 6 : 12;
    const edge = Math.ceil(EDGE / size.zoom), inner = port ? 8 : 12;
    const cw = Math.min(Math.floor((W - (edge + inner) * 2 - gap * 9) / 10), port ? 104 : 116), ch = Math.round(cw * 1.42);
    geo = { cw, ch, step: cw + gap, left: Math.round((W - cw * 10 - gap * 9) / 2), room: h - TOP - 8 };
    screen.style.setProperty('--cw', cw + 'px');
    screen.style.setProperty('--ch', ch + 'px');
    screen.style.setProperty('--pad', pad + 'px');
    screen.style.setProperty('--edge', edge + 'px');
  }
  const colX = (c) => geo.left + c * geo.step;

  // Top edge of every card in a column, squeezed when the column is long.
  function colY(col, down) {
    let dn = size.port ? 20 : 14, up = size.port ? 46 : 35;
    const spread = down * dn + Math.max(0, col.length - down - 1) * up;
    if (spread + geo.ch > geo.room) {
      const k = Math.max(0.35, (geo.room - geo.ch) / spread);
      dn *= k; up *= k;
    }
    return col.map((_, i) => Math.round(TOP + Math.min(i, down) * dn + Math.max(0, i - down) * up));
  }

  // Where an element sits, in board coordinates.
  function spot(node) {
    const a = node.getBoundingClientRect(), b = el.board.getBoundingClientRect();
    return { x: (a.left - b.left) / size.zoom, y: (a.top - b.top) / size.zoom, w: a.width / size.zoom };
  }

  function update(next, anim) {
    view = next;
    const { game: g, hint, msg } = view, won = E.isWon(g);
    if (!geo) measure();
    el.pts.textContent = fmt(g.pts);
    el.moves.textContent = g.moves;
    setTime(view.time);
    el.hints.textContent = g.hints;
    el.cheat.setAttribute('aria-pressed', !!view.cheating);
    el.lvl.textContent = T.t.level(view.level);
    el.lvlBar.style.width = view.levelPct + '%';
    el.lvlCard.innerHTML = levelFace(view.level, 16);

    el.runs.setAttribute('aria-label', T.t.runsDone(g.done.length));
    el.runs.innerHTML = Array.from({ length: 8 }, (_, i) => {
      if (!g.done[i]) return '<div class="run"></div>';
      const s = E.suitOf(g, g.done[i][0]);
      return `<div class="run on serif" style="color:${isRed(s) ? 'var(--card-red)' : 'var(--ink)'}">K${suit(s, 20)}</div>`;
    }).join('');
    const rows = g.stock.length / 10;
    el.stock.setAttribute('aria-label', T.t.rowsLeft(rows));
    el.stock.classList.toggle('target', !!hint?.stock);
    el.pile.style.width = RUN_CARD + Math.max(0, rows - 1) * 9 + 'px';
    el.pile.innerHTML = Array.from({ length: rows }, (_, i) => `<i class="backdrop" style="left:${i * 9}px"></i>`).join('');

    // Drawn once, so it doesn't pop up again on every update.
    if (won !== !!el.win.firstChild) el.win.innerHTML = won ? `<h2 class="serif">${T.t.youWon}</h2><button class="btn gold" data-act="score">${T.t.seeScore}</button>` : '';

    if (won) el.notice.textContent = '';
    else if (hint) el.notice.innerHTML = `<div class="hint"><span><b>${view.hintText}</b> ${T.t.why[hint.why]}</span><button data-act="doHint">${T.t.makeMove}</button></div>`;
    else if (view.cheating || view.stuck) {
      const cost = fmt(E.CHEAT_COST);
      el.notice.innerHTML = `<div class="hint"><span>${msg ? T.t.msg[msg] : view.cheating ? T.t.cheatHow(cost) : `<b>${T.t.stuck}</b> ${T.t.stuckHow}`}</span>
        <button data-act="cheat">${view.cheating ? T.t.cheatStop : T.t.cheatFor(cost)}</button></div>`;
    } else if (!msg && g.awards?.length) {
      el.notice.innerHTML = awardChips(g.awards);
    } else el.notice.textContent = T.t.msg[msg || view.start];

    drawCards(anim);
  }

  // Empty when the clock isn't shown.
  function setTime(text) {
    if (el.time.textContent !== text) el.time.textContent = text;
  }

  // One chip per kind of bonus, so several turned cards still fit on the line.
  function awardChips(awards) {
    return [...new Set(awards)].map((kind, i) => {
      const n = awards.filter((a) => a === kind).length;
      const points = kind === 'cheat' ? fmt(-E.CHEAT_COST * n) : '+' + (E.POINTS[kind] || 1) * n;
      return `<div class="chip" style="animation-delay:${i * 60}ms"><span class="serif">${points}</span>${T.t.bonus[kind]}</div>`;
    }).join('');
  }

  function place(card, { x, y, scale = 1, z, away = false, delay = 0, anim }) {
    const { node } = card;
    const moved = card.x !== x || card.y !== y;
    card.x = x; card.y = y; card.z = z;
    node.classList.toggle('anim', anim);
    node.classList.toggle('away', away);
    // Cards leaving the table stay visible until they arrive.
    node.style.transitionDelay = !delay ? '' : away ? `${delay}ms, ${delay + 320}ms` : `${delay}ms`;
    node.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    node.style.zIndex = moved && anim ? 200 + z : z;
  }

  function drawCards(anim) {
    const { game: g, sel, hint } = view;
    const order = g.cols.flat().concat(g.stock, g.done.flat());
    const pile = spot(el.pile);
    const stockAt = { x: pile.x, y: pile.y, scale: RUN_CARD / geo.cw };

    // A different deal: draw the faces, and start the cards from the stock.
    const same = dealt && dealt.suits === g.suits && anim !== 'deal';
    if (!same) {
      for (const id of order) {
        cards[id].node.innerHTML = cardFace(g, id);
        cards[id].node.classList.remove('up', 'flip');
        cards[id].node.classList.add(isRed(E.suitOf(g, id)) ? 'red' : 'black');
        cards[id].node.classList.remove(isRed(E.suitOf(g, id)) ? 'black' : 'red');
        place(cards[id], { ...stockAt, z: 0, away: true, anim: false });
      }
      dealt = { suits: g.suits };
      if (anim === 'deal') void el.board.offsetWidth;
    }

    const glide = !!anim && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let longest = 0;
    g.cols.forEach((col, c) => {
      const ys = colY(col, g.down[c]);
      col.forEach((id, i) => {
        const card = cards[id], { classList } = card.node;
        const up = i >= g.down[c], last = i === col.length - 1;
        const source = hint && !hint.stock && hint.from === c && i >= hint.i;
        const picked = sel && sel.c === c && i >= sel.i;
        const delay = !glide ? 0 : anim === 'deal' ? (i * 10 + c) * 14 : anim === 'row' && last && classList.contains('away') ? c * 40 : 0;
        longest = Math.max(longest, delay);
        if (up && !classList.contains('up') && glide && anim === 'move') {
          classList.add('flip');
          setTimeout(() => classList.remove('flip'), 300);
        }
        classList.toggle('up', up);
        classList.toggle('last', last);
        classList.toggle('sel', !!picked);
        classList.toggle('lit', !!(source || (hint && !hint.stock && hint.to === c && last)));
        classList.remove('held');
        card.c = c; card.i = i;
        card.node.setAttribute('aria-hidden', !up);
        card.node.setAttribute('aria-label', up ? T.t.inColumn(cardName(g, id), c + 1) : '');
        card.node.setAttribute('aria-pressed', !!picked);
        place(card, { x: colX(c), y: ys[i] - (source || picked ? 6 : 0), z: i + 1, delay, anim: glide });
      });
      el.slots[c].style.transform = `translate(${colX(c)}px, ${TOP}px)`;
      el.slots[c].classList.toggle('target', !!hint && hint.to === c && !col.length);
      el.slots[c].setAttribute('aria-label', T.t.emptyColumn(c + 1));
      el.slots[c].setAttribute('aria-hidden', col.length > 0);
    });
    g.stock.forEach((id) => park(cards[id], { ...stockAt, z: 0, anim: glide }));
    g.done.forEach((run, k) => {
      const slot = spot(el.runs.children[k]);
      run.forEach((id, i) => {
        const was = cards[id].node.classList.contains('away');
        park(cards[id], { x: slot.x, y: slot.y, scale: slot.w / geo.cw, z: i + 1, delay: was ? 0 : (12 - i) * 22, anim: glide && !was });
      });
    });

    clearTimeout(settleTimer);
    if (glide) settleTimer = setTimeout(() => cards.forEach((card) => { if (!drag) card.node.style.zIndex = card.z; }), longest + 260 + 12 * 22);
    moveCursor(cursor.c, cursor.i, false);
  }
  function park(card, at) {
    card.c = -1;
    card.node.classList.remove('sel', 'lit', 'held');
    card.node.setAttribute('aria-hidden', true);
    card.node.tabIndex = -1;
    place(card, { ...at, away: true });
  }

  /* ---------- touch and mouse ---------- */

  const cardAt = (target) => { const n = target.closest?.('.card'); return n ? cards[n.dataset.id] : null; };

  function onClick(e) {
    if (skipClick) { skipClick = false; return; }
    const card = cardAt(e.target), slot = e.target.closest('.slot');
    if (card && card.c >= 0) { cursor = { c: card.c, i: card.i }; play.tap(card.c, card.i); }
    else if (slot) play.tap(+slot.dataset.c, null);
  }
  function onDown(e) {
    skipClick = false;
    if (drag || !e.isPrimary || e.button !== 0) return;
    const card = cardAt(e.target);
    if (!card || card.c < 0 || card.i < E.head(view.game, card.c)) return;
    drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, c: card.c, i: card.i, on: false, dx: 0 };
    try { card.node.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pointer) return;
    const dx = (e.clientX - drag.x) / size.zoom, dy = (e.clientY - drag.y) / size.zoom;
    if (!drag.on && Math.abs(dx) + Math.abs(dy) < DRAG_START) return;
    const col = view.game.cols[drag.c];
    if (!drag.on) {
      drag.on = true;
      cards.forEach(({ node }) => node.classList.remove('sel', 'lit'));
      if (drag.i > 0) cards[col[drag.i - 1]].node.classList.add('last');
    }
    drag.dx = dx;
    col.slice(drag.i).forEach((id, k) => {
      const card = cards[id], { node } = card;
      node.classList.remove('anim');
      node.classList.add('held');
      node.style.transitionDelay = '';
      node.style.zIndex = 500 + k;
      node.style.transform = `translate(${card.x + dx}px, ${card.y + dy}px)`;
    });
  }
  function onUp(e, dropped) {
    if (!drag || e.pointerId !== drag.pointer) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    skipClick = true;
    setTimeout(() => { skipClick = false; }, 60);
    // Remember where the cards were let go, so they glide from there.
    view.game.cols[d.c].slice(d.i).forEach((id) => { cards[id].x = NaN; });
    play.drop(d.c, d.i, dropped ? dropColumn(d) : null);
  }
  // Nearest column first; if the card overlaps two, prefer the one it fits on.
  function dropColumn(d) {
    const x = colX(d.c) + d.dx;
    const near = Array.from({ length: 10 }, (_, c) => c).sort((a, b) => Math.abs(colX(a) - x) - Math.abs(colX(b) - x));
    if (near[0] === d.c) return null;
    if (view.cheating) return near[0];
    return near.find((c) => Math.abs(colX(c) - x) < geo.cw && E.legal(view.game, d.c, d.i, c)) ?? near[0];
  }

  /* ---------- keyboard ---------- */

  // One card at a time can be reached with Tab; arrows move between them.
  function moveCursor(c, i, focus = true) {
    const { cols, down } = view.game;
    const old = el.board.querySelector('[tabindex="0"]');
    const had = old && old === document.activeElement;
    const col = cols[c];
    i = Math.max(down[c], Math.min(i, col.length - 1));
    cursor = { c, i };
    const node = col.length ? cards[col[i]].node : el.slots[c];
    if (old && old !== node) old.tabIndex = -1;
    node.tabIndex = 0;
    if (focus || had) node.focus({ preventScroll: true });
  }
  function onKey(e) {
    const { cols } = view.game, { c, i } = cursor;
    if (e.key === 'ArrowLeft') moveCursor((c + 9) % 10, Infinity);
    else if (e.key === 'ArrowRight') moveCursor((c + 1) % 10, Infinity);
    else if (e.key === 'ArrowUp') moveCursor(c, i - 1);
    else if (e.key === 'ArrowDown') moveCursor(c, Math.min(i + 1, cols[c].length - 1));
    else return;
    e.preventDefault();
  }

  function resize(next) {
    size = next;
    geo = null;
    if (!el) return;
    drag = null;
    measure();
    if (view) drawCards(null);
  }

  return { mount, unmount, update, resize, setTime };
}
