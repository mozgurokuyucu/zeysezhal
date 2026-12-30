/* zeysezhal: mermaid tails and tops, drawn in code in the pack's style */
(() => {
'use strict';
const G = window.G, { Z } = G;

/* ---- mermaid tails and tops, drawn in the pack's style over the doll (600 x 900 layout).
   Fitted to the body pictures (all skins share one shape): chest x 245-355 at y 298-362, ribs x 257-342 at
   y 362, waist x 260-339 at y 385, hips x 231-368 at y 480. Below y 423 the legs are cut away (LEG_CUT),
   so a tail only has to cover the hips and can taper freely after that. ---- */
const INK = '#2b1d1d';
/* tail outline: [y, half width], a few pixels wider than the hips, then tapering to the fin */
const TAIL = [[425, 60], [445, 66], [470, 70], [500, 71], [530, 68], [565, 61], [605, 52], [645, 44], [690, 36], [730, 28], [758, 22]];
const FIN_Y = 772;
const tailHW = y => {
  if (y <= TAIL[0][0]) return TAIL[0][1];
  for (let i = 1; i < TAIL.length; i++) if (y <= TAIL[i][0]) { const [y0, w0] = TAIL[i - 1], [y1, w1] = TAIL[i]; return w0 + (w1 - w0) * (y - y0) / (y1 - y0); }
  return TAIL[TAIL.length - 1][1];
};
/* fins: the left half, from the top centre round to the bottom centre, relative to (300, FIN_Y); 'c' = sharp point */
const FINS = {
  classic: [[0, -10], [-24, -8], [-44, 16], [-72, 56], [-100, 104, 'c'], [-78, 98], [-54, 110], [-28, 98], [0, 88, 'c']],
  flowy: [[0, -10], [-24, -8], [-50, 20], [-86, 62], [-120, 112, 'c'], [-96, 102], [-72, 116], [-46, 102], [-22, 114], [0, 98, 'c']],
  ruffle: [[0, -10], [-24, -8], [-44, 16], [-70, 54], [-96, 102, 'c'], [-84, 96], [-78, 112, 'c'], [-64, 100], [-56, 116, 'c'], [-42, 102], [-32, 114, 'c'], [-18, 100], [0, 92, 'c']],
  split: [[0, -10], [-24, -8], [-46, 12], [-86, 38], [-118, 48, 'c'], [-90, 72], [-58, 88], [-24, 92], [0, 82, 'c']],
  fan: [[0, -10], [-22, -8], [-50, 12], [-84, 44], [-104, 80], [-100, 98, 'c'], [-88, 98], [-82, 112, 'c'], [-68, 106], [-60, 118, 'c'], [-46, 112], [-36, 122, 'c'], [-22, 114], [-12, 118, 'c'], [0, 110, 'c']],
  butterfly: [[0, -10], [-22, -8], [-54, 2], [-96, 16], [-124, 42], [-122, 76], [-98, 92], [-64, 90], [-32, 78], [0, 62, 'c']],
  ribbon: [[0, -10], [-18, -6], [-28, 22], [-40, 54], [-58, 82], [-84, 102], [-106, 112, 'c'], [-80, 100], [-58, 96], [-40, 98], [-22, 106], [-10, 114], [0, 102, 'c']],
  coral: [[0, -10], [-22, -8], [-40, 12], [-60, 40], [-78, 62, 'c'], [-70, 72], [-94, 86, 'c'], [-78, 92], [-98, 112, 'c'], [-72, 106], [-66, 118, 'c'], [-50, 104], [-38, 116, 'c'], [-26, 100], [-12, 112, 'c'], [0, 98, 'c']]
};
const MERMAIDS = [
  { id: 'classic', name: 'Emerald tail', fin: 'classic' },
  { id: 'flowy', name: 'Flowing fin', fin: 'flowy' },
  { id: 'ruffle', name: 'Frilly fin', fin: 'ruffle' },
  { id: 'split', name: 'Wide fin', fin: 'split', side: true },
  { id: 'fan', name: 'Fan fin', fin: 'fan' },
  { id: 'butterfly', name: 'Butterfly fin', fin: 'butterfly' },
  { id: 'ribbon', name: 'Swallow fin', fin: 'ribbon' },
  { id: 'coral', name: 'Coral fin', fin: 'coral' },
  { id: 'veil', name: 'Veil tail', fin: 'flowy', veil: true }
];
const MER_PATTERNS = [{ id: 'scales', name: 'Scales' }, { id: 'sparkle', name: 'Sparkle' }, { id: 'ombre', name: 'Ombre' }, { id: 'stripes', name: 'Stripes' }];
const MER_TOPS = [
  { id: 'shells', name: 'Seashell top' }, { id: 'scales', name: 'Scale bandeau' }, { id: 'pearls', name: 'Pearl top' },
  { id: 'star', name: 'Starfish bandeau' }, { id: 'wrap', name: 'Seaweed wrap' }, { id: 'coral', name: 'Coral one-shoulder' }, { id: 'crop', name: 'Scale crop top' }
];
const half = pts => pts.concat(pts.slice(1, -1).reverse().map(p => [600 - p[0], p[1], p[2]].filter(v => v !== undefined)));
const mirrorD = d => `<g transform="matrix(-1 0 0 1 600 0)">${d}</g>`;
/* the scales pattern, at any size */
const scalePat = (id, c, w) => Z.PAT.scales.make(id, c).replace('width="12" height="10"', `width="${w}" height="${w * 5 / 6}"`).replace(/a6,6 0 0,1 12,0/g, `a${w / 2},${w / 2} 0 0,1 ${w},0`).replace('M0,10', `M0,${w * 5 / 6}`).replace('M-6,5', `M${-w / 2},${w * 5 / 12}`).replace('M6,5', `M${w / 2},${w * 5 / 12}`);
const tailSVG = (m, pid) => {
  const c = m.c || '#0f9d6e', fin = Z.shade(c, 0.22), dk = Z.shade(c, -0.35), lt = Z.shade(c, 0.45);
  const T = MERMAIDS.find(x => x.id === m.id) || MERMAIDS[0], pat = (MER_PATTERNS.find(p => p.id === m.p) || MER_PATTERNS[0]).id;
  /* the body: a low curved waistline over the hips, down the outline, to the fin */
  const body = [[300, 424], [274, 421], [246, 410, 'c'], ...TAIL.map(([y, hw]) => [300 - hw, y]), [281, FIN_Y + 2], [300, FIN_Y + 4]];
  const f = FINS[T.fin].map(([dx, dy, k]) => [300 + dx, FIN_Y + dy, k].filter(v => v !== undefined));
  const bodyD = Z.path(half(body)), finD = Z.path(half(f));
  let rays = '';
  f.slice(3, -1).forEach((p, i) => { if (i % 2 === 0) rays += `M291,${FIN_Y + 10}L${(p[0] + (300 - p[0]) * 0.12).toFixed(1)},${(p[1] - 6).toFixed(1)}M309,${FIN_Y + 10}L${(600 - p[0] - (300 - p[0]) * 0.12).toFixed(1)},${(p[1] - 6).toFixed(1)}`; });
  /* small fins at the knees, or see-through veils */
  const at = y => 300 - tailHW(y) + 2;
  let extra = '';
  if (T.side) { const a = at(585), b = at(640); const one = `<path d="M${a},585 C${a - 30},590 ${a - 44},622 ${a - 36},658 C${a - 26},642 ${b - 12},634 ${b},640Z" fill="${fin}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`; extra = one + mirrorD(one); }
  if (T.veil) { const a = at(560), b = at(660); const one = `<path d="M${a},560 C${a - 34},572 ${a - 54},610 ${a - 50},690 C${a - 40},676 ${a - 30},690 ${a - 20},676 C${a - 12},664 ${b - 6},668 ${b},660Z" fill="${fin}" fill-opacity=".6" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><path d="M${a},570 L${a - 40},676 M${a + 2},590 L${a - 22},680 M${a + 4},612 L${a - 8},670" stroke="${Z.shade(fin, -0.3)}" stroke-width="1.4" opacity=".7"/>`; extra = one + mirrorD(one); }
  /* the pattern inside the body */
  let defs = scalePat(pid, dk, 18), fill = c, inside = '';
  if (pat === 'scales') inside = `<rect width="600" height="900" fill="url(#${pid})" opacity=".55"/>`;
  if (pat === 'sparkle') {
    const r = Z.rng(41); let s = '';
    for (let i = 0; i < 46; i++) { const y = 432 + r() * 330, x = 300 + (r() * 2 - 1) * tailHW(y) * 0.92, k = 2.5 + r() * 4.5; s += i % 3 ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(k / 2.2).toFixed(1)}"/>` : `<path d="${Z.star(x, y, k + 2, (k + 2) * 0.3, 4)}"/>`; }
    inside = `<rect width="600" height="900" fill="url(#${pid})" opacity=".35"/><g fill="#fffbe8" opacity=".9">${s}</g>`;
  }
  if (pat === 'ombre') {
    defs += `<linearGradient id="${pid}g" x1="0" y1="420" x2="0" y2="770" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${Z.shade(c, -0.15)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${Z.shade(c, 0.6)}"/></linearGradient>`;
    fill = `url(#${pid}g)`; inside = `<rect width="600" height="900" fill="url(#${pid})" opacity=".25"/>`;
  }
  if (pat === 'stripes') {
    let s = ''; for (let y = 452; y < 760; y += 34) s += `M200,${y} Q300,${y + 18} 400,${y}`;
    inside = `<rect width="600" height="900" fill="url(#${pid})" opacity=".22"/><path d="${s}" stroke="${dk}" stroke-width="10" fill="none" opacity=".5"/><path d="${s}" stroke="${lt}" stroke-width="2" fill="none" opacity=".5" transform="translate(0 -7)"/>`;
  }
  return `<svg viewBox="0 0 600 900" aria-hidden="true"><defs>${defs}<clipPath id="${pid}c"><path d="${bodyD}"/></clipPath><clipPath id="${pid}f"><path d="${finD}"/></clipPath></defs>
${extra}<path d="${finD}" fill="${fin}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="${rays}" stroke="${Z.shade(fin, -0.3)}" stroke-width="1.6" fill="none" opacity=".8" clip-path="url(#${pid}f)"/>
<path d="${bodyD}" fill="${fill}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
<g clip-path="url(#${pid}c)">${inside}<path d="M330,424 C352,520 338,650 308,780 L420,780 L420,424Z" fill="${dk}" opacity=".22"/><path d="M256,444 C246,530 262,650 290,770" stroke="${lt}" stroke-width="7" fill="none" opacity=".4" stroke-linecap="round"/>
<path d="M240,427 C262,438 284,441 300,441 C316,441 338,438 360,427" stroke="${INK}" stroke-width="1.8" fill="none" opacity=".55"/></g></svg>`;
};
/* a small round sample of each tail pattern, for the buttons */
const merPatSwatch = (p, c, pid) => {
  const dk = Z.shade(c, -0.35), lt = Z.shade(c, 0.45);
  let fill = c, inside = '', defs = scalePat(pid, dk, 12);
  if (p === 'scales') inside = `<rect width="40" height="40" fill="url(#${pid})" opacity=".6"/>`;
  if (p === 'sparkle') inside = `<rect width="40" height="40" fill="url(#${pid})" opacity=".35"/><g fill="#fffbe8"><path d="${Z.star(13, 14, 6, 1.8, 4)}"/><path d="${Z.star(27, 26, 5, 1.5, 4)}"/><circle cx="26" cy="11" r="1.6"/><circle cx="12" cy="29" r="1.4"/></g>`;
  if (p === 'ombre') { defs += `<linearGradient id="${pid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${Z.shade(c, -0.15)}"/><stop offset="1" stop-color="${Z.shade(c, 0.6)}"/></linearGradient>`; fill = `url(#${pid}g)`; }
  if (p === 'stripes') inside = `<path d="M0,9 Q20,15 40,9 M0,23 Q20,29 40,23 M0,37 Q20,43 40,37" stroke="${dk}" stroke-width="5" fill="none" opacity=".5"/><path d="M0,5 Q20,11 40,5 M0,19 Q20,25 40,19" stroke="${lt}" stroke-width="1.2" fill="none" opacity=".6"/>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs>${defs}</defs><rect width="40" height="40" fill="${fill}"/>${inside}</svg>`;
};
/* tops: every one covers the whole chest (x 245-355, y 298-364) and follows the ribs at the sides */
const BAND = 'M246,310 C251,300 263,295 276,295 C288,295 296,299 300,304 C304,299 312,295 324,295 C337,295 349,300 354,310 C356,330 354,347 344,364 C330,368 314,370 300,370 C286,370 270,368 256,364 C246,347 244,330 246,310Z';
const merTopSVG = (id, c, pid) => {
  const dk = Z.shade(c, -0.3), lt = Z.shade(c, 0.5), ol = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`;
  const pearls = (pts, r = 4.4) => pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#fffaf2" stroke="${INK}" stroke-width="1.3"/>`).join('');
  const along = (x0, y0, x1, y1, sag, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]; });
  const straps = (w = 4) => `<path d="M262,300 L285,265 M338,300 L315,265" stroke="${INK}" stroke-width="${w + 2}" stroke-linecap="round" fill="none"/><path d="M262,300 L285,265 M338,300 L315,265" stroke="${c}" stroke-width="${w - 1}" stroke-linecap="round" fill="none"/>`;
  const shine = `<path d="M258,312 C264,303 274,300 284,301" stroke="${lt}" stroke-width="4" fill="none" opacity=".6" stroke-linecap="round"/>`;
  let m = '';
  if (id === 'shells') {
    /* two scallop shells, one over each side of the chest, hinged at the bottom */
    const shell = cx => {
      let top = ''; const n = 6;
      for (let i = 0; i < n; i++) { const x0 = cx - 30 + 60 * i / n, x1 = cx - 30 + 60 * (i + 1) / n, y0 = 300 + ((x0 - cx) / 30) ** 2 * 9, y1 = 300 + ((x1 - cx) / 30) ** 2 * 9; top += ` Q${((x0 + x1) / 2).toFixed(1)},${(Math.min(y0, y1) - 7).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`; }
      let ribs = ''; for (let i = 1; i < n; i++) { const x = cx - 30 + 60 * i / n; ribs += `M${cx},366 L${x.toFixed(1)},${(300 + ((x - cx) / 30) ** 2 * 9 + 4).toFixed(1)}`; }
      return `<path d="M${cx - 9},368 C${cx - 22},360 ${cx - 31},346 ${cx - 31},328 L${cx - 30},309${top} L${cx + 31},328 C${cx + 31},346 ${cx + 22},360 ${cx + 9},368Z" fill="${c}" ${ol}/><path d="${ribs}" stroke="${dk}" stroke-width="1.6" fill="none"/><path d="M${cx - 10},372 L${cx - 8},364 L${cx + 8},364 L${cx + 10},372Z" fill="${dk}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${cx - 20},318 C${cx - 14},308 ${cx - 4},305 ${cx + 6},306" stroke="${lt}" stroke-width="3.4" fill="none" opacity=".7" stroke-linecap="round"/>`;
    };
    m = `${straps(4)}${shell(274)}${shell(326)}${pearls([[300, 332]], 5)}`;
  }
  if (id === 'scales') {
    m = `<defs>${scalePat(pid, dk, 14)}</defs><path d="${BAND}" fill="${c}" ${ol}/><path d="${BAND}" fill="url(#${pid})" opacity=".6"/>${shine}${pearls(along(250, 305, 296, 305, -9, 4).concat(along(304, 305, 350, 305, -9, 4)), 3.4)}`;
  }
  if (id === 'pearls') {
    /* pearl halter straps, and two strands draped on the tummy (they stay on the body) */
    const strap = pearls(along(262, 300, 286, 264, 0, 6), 3.4) + pearls(along(338, 300, 314, 264, 0, 6), 3.4);
    m = `<path d="${BAND}" fill="${c}" ${ol}/>${shine}${strap}${pearls(along(262, 366, 338, 366, 14, 10), 3.4)}${pearls(along(270, 368, 330, 368, 30, 10), 3.2)}`;
  }
  if (id === 'star') {
    m = `<defs><linearGradient id="${pid}g" x1="0" y1="295" x2="0" y2="370" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${lt}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>${straps(4)}<path d="${BAND}" fill="url(#${pid}g)" ${ol}/>${shine}`;
    const star = (x, y, R, rot) => `<path d="${Z.star(x, y, R, R * 0.45, 5, rot)}" fill="#ffad6b" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><g fill="#ffe2c4">${[0, 1, 2, 3, 4].map(i => { const a = (rot + i * 72) * Math.PI / 180; return `<circle cx="${(x + Math.cos(a) * R * 0.5).toFixed(1)}" cy="${(y + Math.sin(a) * R * 0.5).toFixed(1)}" r="1.6"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="2"/></g>`;
    m += star(300, 318, 17, -90) + star(262, 344, 9, -70) + star(340, 350, 7, -110);
  }
  if (id === 'wrap') {
    /* rows of overlapping seaweed leaves, and two wavy kelp straps */
    const leaf = (x, y, w, h, col) => `<path d="M${x},${y} C${x - w / 2},${y + h * 0.3} ${x - w * 0.35},${y + h * 0.8} ${x},${y + h} C${x + w * 0.35},${y + h * 0.8} ${x + w / 2},${y + h * 0.3} ${x},${y}Z" fill="${col}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M${x},${y + 3} L${x},${y + h - 5}" stroke="${dk}" stroke-width="1" opacity=".7"/>`;
    let leaves = '';
    for (let r = 3; r >= 0; r--) for (let i = 0; i < 9; i++) leaves += leaf(240 + i * 15 + (r % 2 ? 7.5 : 0), 286 + r * 21, 19, 32, (i + r) % 3 ? c : Z.shade(c, 0.2));
    const kelp = 'M262,302 C271,293 266,286 275,280 C283,275 278,270 285,265 M338,302 C329,293 334,286 325,280 C317,275 322,270 315,265';
    m = `<defs><clipPath id="${pid}c"><path d="${BAND}"/></clipPath></defs><path d="${kelp}" stroke="${INK}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="${kelp}" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/><path d="${BAND}" fill="${dk}"/><g clip-path="url(#${pid}c)">${leaves}</g><path d="${BAND}" fill="none" ${ol}/>`;
  }
  if (id === 'coral') {
    /* one strap over the right shoulder, with little coral branches */
    const band = 'M246,306 C262,299 290,297 320,298 L326,282 C332,277 343,277 349,282 C353,292 355,301 354,312 C356,330 354,347 344,364 C330,368 314,370 300,370 C286,370 270,368 256,364 C246,347 244,330 246,306Z';
    const cor = Z.shade('#ff6f61', 0.1), twig = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" stroke="${cor}" stroke-width="4" stroke-linecap="round" fill="none"><path d="M0,0 L0,-16 M0,-9 L-7,-15 M0,-12 L6,-19 M-7,-15 L-9,-20"/><g fill="${cor}" stroke="none"><circle cx="0" cy="-17" r="2.6"/><circle cx="6" cy="-20" r="2.4"/><circle cx="-9" cy="-21" r="2.4"/></g></g>`;
    m = `<defs>${scalePat(pid, dk, 12)}</defs><path d="${band}" fill="${c}" ${ol}/><path d="${band}" fill="url(#${pid})" opacity=".35"/>${shine}${twig(336, 288, 0.9, 6)}${twig(345, 296, 0.75, 32)}${twig(327, 300, 0.7, -24)}`;
  }
  if (id === 'crop') {
    /* a longer crop top with thin straps and a scalloped hem */
    let scal = ''; for (let i = 8; i > 0; i--) { const x1 = 259 + (i - 1) * 10.25, x0 = x1 + 10.25; scal += ` Q${((x0 + x1) / 2).toFixed(1)},388 ${x1.toFixed(1)},380`; }
    const d = `M246,310 C251,301 263,297 276,297 C288,297 296,301 300,306 C304,301 312,297 324,297 C337,297 349,301 354,310 C356,330 354,347 344,364 L341,380${scal} L256,364 C246,347 244,330 246,310Z`;
    m = `<defs>${scalePat(pid, dk, 14)}</defs><path d="M256,302 L268,270 M344,302 L332,270" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M256,302 L268,270 M344,302 L332,270" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="${d}" fill="${c}" ${ol}/><path d="${d}" fill="url(#${pid})" opacity=".55"/>${shine}`;
  }
  return `<svg viewBox="0 0 600 900" aria-hidden="true">${m}</svg>`;
};
/* the skin layer with the legs cut away, so a tail can taper freely */
const LEG_CUT = 'polygon(0 0, 100% 0, 100% 100%, 62.6% 100%, 62.6% 47%, 37.4% 47%, 37.4% 100%, 0 100%)';

Object.assign(G, { MERMAIDS, MER_TOPS, MER_PATTERNS, LEG_CUT, tailSVG, merTopSVG, merPatSwatch });
})();
