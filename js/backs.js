// Pictures for the card backs, drawn as SVG in the shape of a card.
import { SUIT_PATHS } from './art.js';

const W = 100, H = 140;
const LIGHT = 'rgba(255,255,255,.4)', GOLD = '#F3D584';
const n = (x) => +x.toFixed(1);
const at = (cx, cy, r, turn) => `${n(cx + r * Math.cos(turn * 2 * Math.PI))} ${n(cy + r * Math.sin(turn * 2 * Math.PI))}`;
const times = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');

const picture = (body) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${body}</svg>`)}")`;
const lines = (d, color = LIGHT, width = 1.2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, color, place = '') => `<path d="${d}" fill="${color}" transform="${place}"/>`;
const tiles = (w, h, body) => `<defs><pattern id="p" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern></defs><rect width="${W}" height="${H}" fill="url(#p)"/>`;
const frame = (color) => `<rect x="6" y="6" width="88" height="128" rx="5" fill="none" stroke="${color}" stroke-width="1.5"/>`;
const suitTiles = (s, color) => tiles(20, 28, shape(SUIT_PATHS[s], color, 'translate(3.4 .4) scale(.55)') + [[-6.6, 14.4], [13.4, 14.4]].map(([x, y]) => shape(SUIT_PATHS[s], color, `translate(${x} ${y}) scale(.55)`)).join(''));
const star = (x, y, r, color = '#FFF') => shape(`M0 ${-r}Q0 0 ${r} 0Q0 0 0 ${r}Q0 0 ${-r} 0Q0 0 0 ${-r}`, color, `translate(${x} ${y})`);

const LATTICE = [45, -45].map((a) => `repeating-linear-gradient(${a}deg, rgba(255,255,255,.28) 0 1.5px, transparent 1.5px 9px)`).join(', ');

const PICTURES = {
  web() {
    let d = times(12, (i) => `M50 70L${at(50, 70, 90, i / 12)}`);
    for (const r of [14, 28, 43, 59]) d += `M${at(50, 70, r, 0)}` + times(12, (i) => `Q${at(50, 70, r * 0.84, (i + 0.5) / 12)} ${at(50, 70, r, (i + 1) / 12)}`);
    return lines(d, '#E9DDF5', 1);
  },
  hearts: () => suitTiles('h', '#F2B8C4'),
  scales: () => tiles(20, 20, lines('M-10 0a10 10 0 0 0 20 0a10 10 0 0 0 20 0M0 10a10 10 0 0 0 20 0M-10 20a10 10 0 0 0 20 0a10 10 0 0 0 20 0M-20 10a10 10 0 0 0 20 0M20 10a10 10 0 0 0 20 0', '#FFD9C7')),
  dots: () => tiles(16, 16, '<circle cx="4" cy="4" r="2.6" fill="#E3B5DA"/><circle cx="12" cy="12" r="1.4" fill="#E3B5DA"/>'),
  sunset() {
    const rays = times(12, (i) => `M50 84L${at(50, 84, 120, 0.5 + (i + 0.2) / 24)}L${at(50, 84, 120, 0.5 + (i + 0.8) / 24)}Z`);
    return shape(rays, 'rgba(255,214,130,.35)') + '<path d="M26 84a24 24 0 0 1 48 0Z" fill="#FFD682"/>'
      + `<rect y="84" width="${W}" height="56" fill="#5B1F33"/>` + lines('M24 93h52M32 102h36M20 111h60M38 120h24M28 129h44', '#FFD682', 2);
  },
  rose() {
    const ring = (cx, cy, count, r, size, color) => times(count, (i) => { const [x, y] = at(cx, cy, r, i / count).split(' '); return `<circle cx="${x}" cy="${y}" r="${size}" fill="${color}" stroke="#7A1530" stroke-width="1"/>`; });
    const leaf = (turn) => shape('M0 0Q10 -10 24 0Q10 10 0 0', '#4F8A5B', `translate(50 70) rotate(${turn}) translate(28 0)`);
    return frame('#F2B8C4') + [30, 90, 150, 210, 270, 330].map(leaf).join('') + ring(50, 70, 8, 20, 12, '#D9486A') + ring(50, 70, 6, 12, 9, '#E4698A') + ring(50, 70, 5, 5, 6, '#F09AB0')
      + '<circle cx="50" cy="70" r="3" fill="#7A1530"/>' + [[16, 18], [84, 18], [16, 122], [84, 122]].map(([x, y]) => ring(x, y, 5, 3, 3, '#E4698A')).join('');
  },
  harlequin: () => tiles(20, 28, shape('M10 0L20 14L10 28L0 14Z', '#E3C56B') + shape('M10 8L14.3 14L10 20L5.7 14Z', '#8C2F39')),
  waves: () => tiles(20, 14, lines('M0 4Q5 -2 10 4T20 4', '#BFE6EA', 1.6) + lines('M0 11Q5 5 10 11T20 11', 'rgba(191,230,234,.5)', 1.6)),
  emerald() {
    const cut = (k) => { const x = 40 * k, y = 58 * k, c = 16 * k; return [[-x + c, -y], [x - c, -y], [x, -y + c], [x, y - c], [x - c, y], [-x + c, y], [-x, y - c], [-x, -y + c]].map(([a, b]) => `${n(50 + a)} ${n(70 + b)}`); };
    const [outer, inner] = [cut(1), cut(0.45)];
    return times(8, (i) => shape(`M${outer[i]}L${outer[(i + 1) % 8]}L${inner[(i + 1) % 8]}L${inner[i]}Z`, `rgba(255,255,255,${[0.42, 0.3, 0.12, 0.05, 0.08, 0.16, 0.24, 0.36][i]})`))
      + [1, 0.82, 0.64, 0.45].map((k) => lines(`M${cut(k).join('L')}Z`, '#CFF3DF')).join('');
  },
  night() {
    const stars = [[18, 20, 5], [44, 34, 3], [78, 62, 6], [24, 70, 4], [56, 88, 5], [84, 104, 4], [16, 112, 6], [42, 124, 4], [64, 56, 3], [36, 52, 2.5], [70, 128, 3], [12, 44, 2.5], [90, 84, 2.5], [38, 98, 2.5]];
    return shape('M72 14a17 17 0 1 0 14 26a14 14 0 1 1 -14 -26Z', GOLD) + stars.map((s) => star(...s)).join('');
  },
  crown() {
    const d = 'M-26 18L-30 -14L-14 0L0 -24L14 0L30 -14L26 18Z';
    return tiles(14, 14, lines('M7 2L12 7L7 12L2 7Z', 'rgba(243,213,132,.28)', 1)) + '<rect x="10" y="30" width="80" height="80" rx="40" fill="#3A1250"/>'
      + `<circle cx="50" cy="70" r="40" fill="none" stroke="${GOLD}" stroke-width="2"/>` + shape(d, GOLD, 'translate(50 68)') + shape('M-26 22H26V28H-26Z', GOLD, 'translate(50 68)')
      + [[20, 53], [50, 43], [80, 53]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${GOLD}"/>`).join('') + [[38, 80], [50, 78], [62, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#B51F2F"/>`).join('') + frame(GOLD);
  },
  clover: () => suitTiles('c', '#BFE0A8'),
  forest: () => tiles(20, 30, [[10, 0], [0, 15], [20, 15]].map(([x, y]) => shape('M0 1L6 8H-6ZM0 5L7.5 13H-7.500ZM-1 13H1V15H-1Z', '#A9CDB0', `translate(${x} ${y})`)).join('')),
  honeycomb: () => tiles(13.86, 24, lines('M6.93 -1V4L0 8V16L6.93 20V25M6.93 4L13.86 8V16L6.93 20', '#FFE3A0', 1.6)),
  aurora() {
    const band = (x, color) => `<path d="M${x} 6Q${x + 16} 34 ${x + 2} 62T${x + 8} 112L${x + 24} 104Q${x + 14} 80 ${x + 24} 56T${x + 18} 0Z" fill="${color}"/>`;
    return '<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#7DF0B4" stop-opacity="0"/><stop offset=".6" stop-color="#7DF0B4" stop-opacity=".8"/><stop offset="1" stop-color="#8E7BE8" stop-opacity=".1"/></linearGradient></defs>'
      + [[14, 14, 2], [50, 10, 2.5], [88, 22, 2], [94, 58, 2], [6, 60, 2]].map((s) => star(...s)).join('') + [-4, 24, 50, 74].map((x) => band(x, 'url(#a)')).join('')
      + shape('M0 118L18 104L34 116L56 98L78 114L100 102V140H0Z', '#0A1420');
  },
  harp() {
    const neck = [[28, 34], [40, 14], [54, 50], [78, 36]];
    const curve = (t, k) => (1 - t) ** 3 * neck[0][k] + 3 * (1 - t) ** 2 * t * neck[1][k] + 3 * (1 - t) * t * t * neck[2][k] + t ** 3 * neck[3][k];
    const strings = times(9, (i) => { const t = (i + 1) / 10, x = curve(t, 0); return `M${n(x)} ${n(curve(t, 1))}V${n(112 - ((x - 28) * 76) / 50)}`; });
    return PICTURES.web().replace('#E9DDF5', 'rgba(243,213,132,.22)') + lines(strings, '#FFF', 1) + lines('M28 34V112L78 36', GOLD, 5) + lines('M28 34C40 14 54 50 78 36', GOLD, 5)
      + lines('M20 114H46', GOLD, 5) + `<circle cx="28" cy="31" r="5" fill="${GOLD}"/><circle cx="80" cy="35" r="4.5" fill="${GOLD}"/>` + frame(GOLD);
  },
};

const drawn = {};
export function backArt({ art }) {
  if (!art) return LATTICE;
  return (drawn[art] ??= picture(PICTURES[art]()));
}
