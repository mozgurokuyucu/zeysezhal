/* zeysezhal — shared helpers: colour maths, smooth paths, palettes, prints */
(() => {
'use strict';
const Z = window.Z = {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const f = n => Math.round(n * 10) / 10;
Z.clamp = clamp;
Z.lerp = (a, b, t) => a + (b - a) * t;

/* piecewise-linear lookup: keys = [[x, y], ...] sorted by x */
Z.keys = (k, x) => {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (x <= k[i][0]) {
      const [x0, y0] = k[i - 1], [x1, y1] = k[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return k[k.length - 1][1];
};

/* colours */
const h2r = h => {
  h = String(h).replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  const n = parseInt(h, 16) || 0;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
};
const r2h = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
Z.mix = (a, b, t) => { const A = h2r(a), C = h2r(b); return r2h(A.map((v, i) => v + (C[i] - v) * t)); };
Z.shade = (c, t) => t < 0 ? Z.mix(c, '#2a0f1f', -t) : Z.mix(c, '#ffffff', t);
Z.lum = c => { const [r, g, b] = h2r(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
Z.outline = c => Z.lum(c) < 0.16 ? Z.mix(c, '#000000', 0.5) : Z.shade(c, -0.42);
Z.detail = c => Z.lum(c) < 0.2 ? Z.shade(c, 0.28) : Z.shade(c, -0.28);

/* Catmull-Rom smooth path. A point [x, y, 'c'] is a sharp corner. */
Z.path = (pts, closed = true) => {
  const n = pts.length;
  if (n < 2) return '';
  const P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const a = p1[2] === 'c' ? [p1[0], p1[1]] : [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const b = p2[2] === 'c' ? [p2[0], p2[1]] : [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${f(a[0])},${f(a[1])} ${f(b[0])},${f(b[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
};
Z.poly = (pts, closed = true) => 'M' + pts.map(p => f(p[0]) + ',' + f(p[1])).join('L') + (closed ? 'Z' : '');
Z.mx = p => p.length > 2 ? [300 - p[0], p[1], p[2]] : [300 - p[0], p[1]];
Z.flip = pts => pts.map(Z.mx);
/* half runs from a centre point (x=150) round the left side to another centre point */
Z.mirror = half => half.concat(half.slice(1, -1).reverse().map(Z.mx));
Z.flipD = d => `<g transform="matrix(-1 0 0 1 300 0)">${d}</g>`;
Z.ell = (cx, cy, rx, ry) => `M${f(cx - rx)},${f(cy)}a${f(rx)},${f(ry)} 0 1,0 ${f(rx * 2)},0a${f(rx)},${f(ry)} 0 1,0 ${f(-rx * 2)},0Z`;
Z.circ = (cx, cy, r) => Z.ell(cx, cy, r, r);
Z.star = (cx, cy, R, r, n = 5, rot = -90) => {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (rot + i * 180 / n) * Math.PI / 180, rr = i % 2 ? r : R;
    p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return Z.poly(p);
};
Z.heart = (cx, cy, s) => `M${f(cx)},${f(cy + s * 0.9)}C${f(cx - s * 1.3)},${f(cy + s * 0.1)} ${f(cx - s * 1.1)},${f(cy - s * 0.95)} ${f(cx - s * 0.5)},${f(cy - s * 0.95)}C${f(cx - s * 0.2)},${f(cy - s * 0.95)} ${f(cx)},${f(cy - s * 0.7)} ${f(cx)},${f(cy - s * 0.5)}C${f(cx)},${f(cy - s * 0.7)} ${f(cx + s * 0.2)},${f(cy - s * 0.95)} ${f(cx + s * 0.5)},${f(cy - s * 0.95)}C${f(cx + s * 1.1)},${f(cy - s * 0.95)} ${f(cx + s * 1.3)},${f(cy + s * 0.1)} ${f(cx)},${f(cy + s * 0.9)}Z`;
Z.rng = seed => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = s * 16807 % 2147483647) / 2147483647; };
Z.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* two-pass fill: outline only on the outside of a group of overlapping shapes */
/* Each piece also gets cel shading with light from the top left: a shadow band on the
   lower-right edge and a thin highlight on the upper-left edge. Both are masks made from
   the shape minus a shifted copy of itself, so they follow any outline. */
let celId = 0;
Z.solid = (ds, fill, ol, o = {}) => {
  const p = ds.filter(Boolean).map(d => `<path d="${d}"/>`).join('');
  if (!p) return '';
  const op = o.op != null ? ` opacity="${o.op}"` : '';
  let m = `<g${op}><g fill="${fill}" stroke="${ol}" stroke-width="${o.sw || 3}" stroke-linejoin="round">${p}</g><g fill="${fill}">${p}</g>`;
  if (o.pat) m += `<g fill="url(#${o.pat})">${p}</g>`;
  if (o.shade !== false) {
    const id = `cel${(++celId).toString(36)}`, d = o.cel || 5.5, dark = Z.lum(fill) < 0.2;
    m += `<mask id="${id}s"><g fill="#fff">${p}</g><g fill="#000" transform="translate(${-d} ${-d * 0.75})">${p}</g></mask>` +
      `<mask id="${id}h"><g fill="#fff">${p}</g><g fill="#000" transform="translate(${d * 0.45} ${d * 0.4})">${p}</g></mask>` +
      `<g mask="url(#${id}s)" fill="${o.shadow || '#3c1652'}" opacity="${dark ? 0.45 : 0.3}">${p}</g>` +
      `<g mask="url(#${id}h)" fill="#ffffff" opacity="${dark ? 0.16 : 0.32}">${p}</g>` +
      `<g fill="url(#zg-shade)">${p}</g>`;
  }
  return m + '</g>';
};
Z.line = (d, c, w = 1.2, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

/* palettes: [hex, name] */
Z.COLORS = [
  ['#ffffff', 'White'], ['#f6ecd9', 'Cream'], ['#ffd1e6', 'Baby pink'], ['#ff8cc6', 'Pink'], ['#ff3d9a', 'Hot pink'],
  ['#d6247a', 'Raspberry'], ['#e3263b', 'Red'], ['#ff6f61', 'Coral'], ['#ffb38a', 'Peach'], ['#ff8a1f', 'Orange'],
  ['#e8b923', 'Mustard'], ['#fff27a', 'Lemon'], ['#c9f0a0', 'Lime'], ['#2fbf71', 'Green'], ['#0f9d6e', 'Emerald'], ['#0b6e4f', 'Deep emerald'], ['#7d8b3a', 'Olive'],
  ['#9ff0d8', 'Mint'], ['#13a8a8', 'Teal'], ['#8fd3ff', 'Sky'], ['#2f6fe0', 'Blue'], ['#1f2e63', 'Navy'],
  ['#c9b3ff', 'Lavender'], ['#8a4fff', 'Violet'], ['#6d2d6b', 'Plum'], ['#8a5a3b', 'Brown'], ['#d9b48f', 'Tan'],
  ['#a9a6b2', 'Grey'], ['#4a4652', 'Charcoal'], ['#22202a', 'Black'], ['#e0b84f', 'Gold'], ['#c7cbd6', 'Silver'],
  ['#4a6fa5', 'Denim'], ['#a7c4e8', 'Light denim']
];
Z.SKIN = [
  ['#fff0e6', 'Ivory'], ['#fde5d6', 'Porcelain'], ['#fbdccf', 'Rosy'], ['#f9d3b8', 'Fair'],
  ['#f7c9a9', 'Peach'], ['#f1c09e', 'Light'], ['#ecc19a', 'Light olive'], ['#e7b48e', 'Warm beige']
];
Z.HAIRC = [
  ['#1f1a1c', 'Black'], ['#3d2418', 'Dark brown'], ['#6b3e26', 'Brown'], ['#8c4a2f', 'Chestnut'], ['#a33b20', 'Auburn'],
  ['#c8602f', 'Copper'], ['#e0915c', 'Strawberry'], ['#c99a55', 'Honey'], ['#e7c068', 'Golden'], ['#f2e3b8', 'Platinum'],
  ['#d4d4dc', 'Silver'], ['#ff8cc6', 'Pink'], ['#d6309a', 'Magenta'], ['#b79cff', 'Lavender'], ['#4f8ef7', 'Blue'],
  ['#5fd6b5', 'Mint'], ['#ff7a3d', 'Tangerine']
];
Z.EYES = [
  ['#6b3e26', 'Brown'], ['#3a2418', 'Dark brown'], ['#8d7a3b', 'Hazel'], ['#3f9b5a', 'Green'], ['#3f86d8', 'Blue'],
  ['#7d8ca3', 'Grey'], ['#8a5ad8', 'Violet'], ['#c98a2b', 'Amber'], ['#13a8a8', 'Teal'], ['#e2459b', 'Pink']
];
Z.LIPS = [
  ['#d98f84', 'Nude'], ['#f06aa0', 'Pink'], ['#d0516d', 'Rose'], ['#d11f35', 'Red'], ['#ff6f61', 'Coral'],
  ['#9c2a5a', 'Berry'], ['#6d2d6b', 'Plum'], ['#f3a27f', 'Peach'], ['#b5654f', 'Mocha'], ['#ff3d9a', 'Hot pink']
];
Z.SHADOWS = [
  ['#ff8cc6', 'Pink'], ['#b79cff', 'Lilac'], ['#6fa8ff', 'Blue'], ['#e0b84f', 'Gold'], ['#b07a4f', 'Bronze'],
  ['#5fd6b5', 'Mint'], ['#5a4660', 'Smoky'], ['#ff8a5c', 'Sunset']
];
Z.BLUSH = [['#ff7aa8', 'Rosy'], ['#ff9d7a', 'Peachy'], ['#e0607a', 'Berry']];

/* prints: make(id, colour) returns an SVG <pattern> drawn in that colour over the base fabric */
const P = (id, w, h, body, x = '') => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}" ${x}>${body}</pattern>`;
Z.PATTERNS = [
  { id: 'solid', name: 'Plain' },
  { id: 'stripes', name: 'Stripes', make: (id, c) => P(id, 10, 10, `<rect width="4.5" height="10" fill="${c}"/>`) },
  { id: 'breton', name: 'Sailor stripes', make: (id, c) => P(id, 10, 9, `<rect width="10" height="3.6" fill="${c}"/>`) },
  { id: 'dots', name: 'Polka dots', make: (id, c) => P(id, 14, 14, `<circle cx="3.5" cy="3.5" r="2.6" fill="${c}"/><circle cx="10.5" cy="10.5" r="2.6" fill="${c}"/>`) },
  { id: 'minidots', name: 'Tiny dots', make: (id, c) => P(id, 7, 7, `<circle cx="2" cy="2" r="1.1" fill="${c}"/><circle cx="5.5" cy="5.5" r="1.1" fill="${c}"/>`) },
  { id: 'gingham', name: 'Gingham', make: (id, c) => P(id, 10, 10, `<rect width="5" height="10" fill="${c}" opacity=".45"/><rect width="10" height="5" fill="${c}" opacity=".45"/>`) },
  { id: 'plaid', name: 'Plaid', make: (id, c) => P(id, 18, 18, `<rect width="6" height="18" fill="${c}" opacity=".32"/><rect width="18" height="6" fill="${c}" opacity=".32"/><rect x="11" width="1.3" height="18" fill="${c}" opacity=".8"/><rect y="11" width="18" height="1.3" fill="${c}" opacity=".8"/>`) },
  { id: 'check', name: 'Checks', make: (id, c) => P(id, 12, 12, `<rect width="6" height="6" fill="${c}"/><rect x="6" y="6" width="6" height="6" fill="${c}"/>`) },
  { id: 'hearts', name: 'Hearts', make: (id, c) => P(id, 14, 14, `<path d="${Z.heart(4, 4, 2.6)}" fill="${c}"/><path d="${Z.heart(11, 11, 2.6)}" fill="${c}"/>`) },
  { id: 'stars', name: 'Stars', make: (id, c) => P(id, 16, 16, `<path d="${Z.star(4.5, 4.5, 3.6, 1.5)}" fill="${c}"/><path d="${Z.star(12, 12.5, 3, 1.25)}" fill="${c}"/>`) },
  { id: 'flowers', name: 'Flowers', make: (id, c) => P(id, 18, 18, `<g fill="${c}">${[0, 72, 144, 216, 288].map(a => `<circle cx="${f(5 + Math.cos(a * Math.PI / 180) * 2.4)}" cy="${f(5 + Math.sin(a * Math.PI / 180) * 2.4)}" r="1.8"/>`).join('')}${[0, 72, 144, 216, 288].map(a => `<circle cx="${f(13.5 + Math.cos(a * Math.PI / 180) * 2)}" cy="${f(13 + Math.sin(a * Math.PI / 180) * 2)}" r="1.5"/>`).join('')}</g><circle cx="5" cy="5" r="1.2" fill="#ffe14d"/><circle cx="13.5" cy="13" r="1" fill="#ffe14d"/>`) },
  { id: 'leopard', name: 'Leopard', make: (id, c) => P(id, 20, 20, `<g fill="none" stroke="${c}" stroke-width="1.5" stroke-linecap="round"><path d="M3,4 q3,-2 5,1 M4,9 q-1,2 1,3"/><path d="M13,12 q3,-2 5,1 M14,17 q-1,2 1,3"/><path d="M14,2 q2,1 1,4"/><path d="M4,15 q2,0 3,3"/></g><g fill="${c}" opacity=".45"><circle cx="6" cy="7" r="1.6"/><circle cx="16" cy="15" r="1.6"/></g>`) },
  { id: 'zigzag', name: 'Zigzag', make: (id, c) => P(id, 12, 10, `<path d="M0,6 L3,2 L6,6 L9,2 L12,6" fill="none" stroke="${c}" stroke-width="1.8"/>`) },
  { id: 'sparkle', name: 'Glitter', make: (id, c) => P(id, 16, 16, `<g fill="${c}"><path d="M4,1 L5,4 L8,5 L5,6 L4,9 L3,6 L0,5 L3,4Z"/><circle cx="12" cy="4" r=".9"/><circle cx="10" cy="12" r="1.2"/><path d="M13.5,9 L14,11 L16,11.5 L14,12 L13.5,14 L13,12 L11,11.5 L13,11Z" opacity=".8"/><circle cx="3" cy="13" r=".7"/></g>`) },
  { id: 'scales', name: 'Scales', make: (id, c) => P(id, 12, 10, `<path d="M0,10 a6,6 0 0,1 12,0 M-6,5 a6,6 0 0,1 12,0 M6,5 a6,6 0 0,1 12,0" fill="none" stroke="${c}" stroke-width="1.2"/>`) },
  { id: 'denim', name: 'Denim', make: (id, c) => P(id, 6, 6, `<path d="M0,6 L6,0 M-1,1 L1,-1 M5,7 L7,5" stroke="${c}" stroke-width=".9" opacity=".55"/>`) },
  { id: 'knit', name: 'Knit', make: (id, c) => P(id, 8, 8, `<path d="M0,1 L4,5 L8,1 M0,5 L4,9 L8,5" fill="none" stroke="${c}" stroke-width="1" opacity=".7"/>`) },
  { id: 'rainbow', name: 'Rainbow', make: id => P(id, 10, 42, ['#ff5a7a', '#ff9a3d', '#ffe14d', '#5fd68a', '#4fa8ff', '#9a7aff'].map((c, i) => `<rect y="${i * 7}" width="10" height="7" fill="${c}" opacity=".85"/>`).join('')) },
  { id: 'cherries', name: 'Cherries', make: (id, c) => P(id, 18, 18, `<path d="M6,3 q1,4 -1.5,7 M6,3 q2,4 3,6" fill="none" stroke="#3f8f3a" stroke-width=".8"/><circle cx="4.5" cy="11" r="2" fill="${c}"/><circle cx="9" cy="10" r="2" fill="${c}"/><path d="M15,12 q1,3 -1,5" fill="none" stroke="#3f8f3a" stroke-width=".7"/><circle cx="13.5" cy="17.5" r="1.6" fill="${c}"/>`) }
];
Z.PAT = Object.fromEntries(Z.PATTERNS.map(p => [p.id, p]));

/* gradients used by every drawing; inserted once in the page and into snapshots */
Z.GLOBAL_DEFS = `
<linearGradient id="zg-shade" x1="0" x2="1" y1="0" y2="0">
<stop offset="0" stop-color="#2a0f1f" stop-opacity=".08"/><stop offset=".22" stop-color="#2a0f1f" stop-opacity="0"/>
<stop offset=".38" stop-color="#fff" stop-opacity=".14"/><stop offset=".62" stop-color="#2a0f1f" stop-opacity="0"/>
<stop offset="1" stop-color="#2a0f1f" stop-opacity=".16"/></linearGradient>
<linearGradient id="zg-gloss" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="zg-hairv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#2a0f1f" stop-opacity="0"/><stop offset="1" stop-color="#2a0f1f" stop-opacity=".2"/></linearGradient>
<radialGradient id="zg-glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
})();
