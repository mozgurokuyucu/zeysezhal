/* zeysezhal: dresses the hand-drawn DOLL-pack doll by stacking image layers */
{
'use strict';
const Z = window.Z, ART = window.ART;
const $ = id => document.getElementById(id);
const esc = Z.esc;
const W = ART.w, H = ART.h, U = W / 400; /* U: one unit of the original 400-wide layout */
const C = ART.cats;
C.under.recolor = false; /* the basics are baked into the body pictures */
const MAX_DOLLS = 30;
const pick = a => a[Math.floor(Math.random() * a.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const scene = (id, pfx) => (Z.SCENE_BY[id] || Z.SCENES[0]).draw(pfx);
let uid = 0;
const nid = p => `${p}${(++uid).toString(36)}`;

/* ---- language: English, or Turkish from js/i18n.js. Turkish phones start in Turkish; the choice is remembered.
   Text is written in English below and passed through tx(); sentences with names or numbers use fx(). ---- */
const LANG_KEY = 'zeysezhal.lang';
const EN = { /* the longer English texts, by key */
  DOLL_NOTE: 'Every doll keeps her own outfit. Your dolls and looks save themselves on this device, with automatic backups. Use Save &amp; load to keep a copy for good or move dolls to another phone.',
  CREDIT: 'Doll, clothes and face art: DOLL packs by Maelle Marylloup (maellemarylloup.itch.io). Mermaid tails, backdrops and the game face: zeysezhal. Prefer the old look? <a href="classic.html">Play the classic drawings</a>.',
  MER_NOTE: 'A tail swaps out the bottom and dress, and hides shoes and socks. Try the Under the sea backdrop.',
  AUTO_TITLE: 'Your dolls are saved on this device',
  KEEP_NOTE: 'Save a file to keep your dolls safe for good, or to open them on another phone or computer.',
  FILE_SAVED: 'File saved! Keep it somewhere safe, like your Files app, Google Drive or a message to yourself.',
  OPEN_NOTE: 'Open a zeysezhal file. Its dolls are added to yours, so none of yours are lost.',
  CODE_NOTE: 'A code holds the same dolls as a file, written as text. Send it to yourself in a message, then paste it here on the other phone or computer.',
  HISTORY_NOTE: 'The game keeps your last versions. Bring one back if something went wrong; your dolls as they are now are kept too.',
  REPLACE_NOTE: '"Replace my dolls" puts these in place of the dolls you have now. Yours stay in Go back in time.',
  UNDONE: 'Undone. Your dolls are back as they were.',
  BAD_FILE: 'That is not a zeysezhal save. Try another file or code.',
  CLASSIC_ASK: 'Bring them into the new hand-drawn game? Their hair, face and outfits are matched to the closest new pieces. They also stay in the classic game.'
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const EN_F = {
  dressedUp: n => `${n}, dressed up`,
  removeBtn: n => `Remove ${n}`,
  removeAsk: n => `Tap again to remove ${n}`,
  bkFresh: n => `Before a fresh outfit for ${n}`,
  bkRemove: n => `Before removing ${n}`,
  saveLook: n => `Save ${n}'s look`,
  tapLook: n => `Tap a look to dress ${n} in it, or + to make it a new doll.`,
  tapLookFull: n => `Tap a look to dress ${n} in it.`,
  wearLook: i => `Wear look ${i}`,
  deleteLook: i => `Delete look ${i}`,
  lookToDoll: i => `Make a new doll with look ${i}`,
  saveDesc: (count, names, looks) => `${plural(count, 'doll')} (${names})${looks ? ` and ${plural(looks, 'saved look')}` : ''}`,
  countOnly: (d, l) => `${plural(d, 'doll')}${l ? `, ${plural(l, 'look')}` : ''}`,
  autoSub: a => `They save themselves after every change, so there is nothing you need to do. Last saved ${a}.`,
  lastCopy: a => `Last copy saved ${a}.`,
  fileHas: d => `In this file: ${d}.`,
  savedOn: t => `Saved on ${t}.`,
  addedDolls: (n, names, extra, looks, max) => {
    if (!n && !extra && !looks) return 'You already have all of these dolls.';
    const parts = [];
    if (n) parts.push(`${plural(n, 'doll')} (${names})`);
    if (looks) parts.push(plural(looks, 'saved look'));
    return `${parts.length ? `Added ${parts.join(' and ')}.` : ''}${extra ? ` ${extra} more doll${extra === 1 ? ' is' : 's are'} kept in Saved looks, because ${max} dolls fit at once.` : ''}`.trim();
  },
  restored: d => `Opened ${d}.`,
  restoredFrom: t => `Brought back the version from ${t}.`,
  welcomeBack: (n, extra, max) => `Welcome back! ${n} doll${n === 1 ? ' is' : 's are'} here again${extra ? `; ${extra} more ${extra === 1 ? 'is' : 'are'} kept in Saved looks, because ${max} dolls fit at once` : ''}.`,
  foundClassic: d => `We found your dolls from the earlier version of zeysezhal: <b>${d}</b>.`,
  dollCount: (n, max) => `${n} of ${max}`
};
let lang = (() => {
  try { const s = localStorage.getItem(LANG_KEY); if (s === 'tr' || s === 'en') return s; } catch (e) { /* storage blocked */ }
  return [...(navigator.languages || []), navigator.language || ''].some(l => /^tr\b/i.test(l)) ? 'tr' : 'en';
})();
const DICT = () => (lang !== 'en' && window.ZI18N && window.ZI18N[lang]) || null;
const tx = s => {
  if (s == null || s === '') return s;
  const d = DICT();
  if (d) {
    if (d.t[s] != null) return d.t[s];
    const m = /^(.+) (\d+)$/.exec(s); /* numbered parts: "Lashes 3" */
    if (m && d.t[m[1] + ' #'] != null) return `${d.t[m[1] + ' #']} ${m[2]}`;
  }
  return EN[s] != null ? EN[s] : s;
};
const fx = (k, ...a) => { const d = DICT(); return (d && d.f[k] ? d.f[k] : EN_F[k])(...a); };

/* colour shifts: the free packs come in one colour, so clothes are tinted with CSS filters */
const TINTS = [
  { id: '', name: 'Original', f: '' },
  { id: 'rose', name: 'Rose', f: 'hue-rotate(320deg) saturate(1.3)' },
  { id: 'sun', name: 'Sunshine', f: 'hue-rotate(40deg) saturate(1.6) brightness(1.1)' },
  { id: 'mint', name: 'Mint', f: 'hue-rotate(110deg) saturate(1.2) brightness(1.1)' },
  { id: 'sky', name: 'Sky', f: 'hue-rotate(180deg) saturate(1.3) brightness(1.1)' },
  { id: 'violet', name: 'Violet', f: 'hue-rotate(250deg) saturate(1.4)' },
  { id: 'dark', name: 'Dark', f: 'brightness(.55) saturate(1.1)' },
  { id: 'pastel', name: 'Pastel', f: 'brightness(1.3) saturate(.6)' }
];
const HAIR = [
  { id: '', name: 'Brown', f: '', brow: '#5a3b26' },
  { id: 'dark', name: 'Dark brown', f: 'brightness(.62) saturate(1.1)', brow: '#3d2418' },
  { id: 'black', name: 'Black', f: 'brightness(.32) saturate(.5)', brow: '#1f1a1c' },
  { id: 'blonde', name: 'Blonde', f: 'sepia(.3) saturate(1.15) hue-rotate(8deg) brightness(1.8)', brow: '#a8803f' },
  { id: 'platinum', name: 'Platinum', f: 'saturate(.3) brightness(1.9)', brow: '#b9a98a' },
  { id: 'auburn', name: 'Auburn', f: 'sepia(.4) saturate(2.6) hue-rotate(-18deg)', brow: '#7a2e18' },
  { id: 'copper', name: 'Copper', f: 'saturate(2.2) hue-rotate(-8deg) brightness(1.25)', brow: '#9a4a24' },
  { id: 'pink', name: 'Pink', f: 'hue-rotate(300deg) saturate(1.8) brightness(1.5)', brow: '#b0577e' },
  { id: 'lavender', name: 'Lavender', f: 'hue-rotate(225deg) saturate(1.4) brightness(1.55)', brow: '#7d68b0' },
  { id: 'blue', name: 'Blue', f: 'hue-rotate(175deg) saturate(1.8) brightness(1.2)', brow: '#3b5f9a' }
];
const tintF = (list, id) => (list.find(t => t.id === id) || list[0]).f;

/* hand-drawn face parts (DOLL face elements pack) */
const FP = window.FACE;
const EYE_COLS = [
  { id: 'blue', name: 'Blue', v: 'b', f: '', hex: '#3f86d8' }, { id: 'green', name: 'Green', v: 'a', f: '', hex: '#3f9b5a' },
  { id: 'amber', name: 'Amber', v: 'c', f: '', hex: '#e08a2b' }, { id: 'brown', name: 'Brown', v: 'c', f: 'brightness(.5) saturate(1.2)', hex: '#6b3e26' },
  { id: 'hazel', name: 'Hazel', v: 'a', f: 'hue-rotate(-50deg) brightness(.8)', hex: '#8d7a3b' }, { id: 'violet', name: 'Violet', v: 'b', f: 'hue-rotate(55deg)', hex: '#8a5ad8' },
  { id: 'pink', name: 'Pink', v: 'b', f: 'hue-rotate(110deg) saturate(1.3)', hex: '#e2459b' }, { id: 'grey', name: 'Grey', v: 'b', f: 'saturate(.15) brightness(1.1)', hex: '#7d8ca3' }
];
const LIP_TINTS = [
  { id: '', name: 'Natural', f: '' }, { id: 'pink', name: 'Pink', f: 'hue-rotate(-18deg) saturate(1.3) brightness(1.15)' },
  { id: 'coral', name: 'Coral', f: 'hue-rotate(18deg) saturate(1.4) brightness(1.1)' }, { id: 'berry', name: 'Berry', f: 'hue-rotate(-38deg) brightness(.82) saturate(1.2)' },
  { id: 'plum', name: 'Plum', f: 'hue-rotate(-70deg) brightness(.7)' }, { id: 'nude', name: 'Nude', f: 'saturate(.45) brightness(1.18)' }
];
/* eyebrows are drawn black; tint them towards the hair colour */
const BROW_F = { '': 'invert(.3) sepia(1) saturate(1.4) brightness(.8)', dark: 'invert(.12) sepia(1) saturate(1.2) brightness(.7)', black: '', blonde: 'invert(.55) sepia(1) saturate(1.3)', platinum: 'invert(.65) sepia(.6) saturate(.8)', auburn: 'invert(.42) sepia(1) saturate(2.6) hue-rotate(-22deg)', copper: 'invert(.48) sepia(1) saturate(2.4) hue-rotate(-12deg)', pink: 'invert(.6) sepia(1) saturate(3) hue-rotate(285deg)', lavender: 'invert(.6) sepia(1) saturate(2) hue-rotate(215deg)', blue: 'invert(.5) sepia(1) saturate(3) hue-rotate(170deg)' };
const FP_DEFAULT = { on: true, eyes: '1', pupil: '3', eye: 'blue', lash: '2', brow: '2', nose: '1', mouth: '2', lip: '', decor: ['1'], ears: '1' };
const fpFind = (k, id) => FP[k].find(x => x.id === id);
const fpLayers = (lk, L) => {
  const f = lk.fp, ec = EYE_COLS.find(e => e.id === f.eye) || EYE_COLS[0];
  (f.decor || []).forEach(id => { const d = fpFind('decor', id); if (d) L.push({ src: d.src }); });
  const open = f.eyes === '1' || f.eyes === '4';
  if (open) { L.push({ src: FP.whites }); const p = fpFind('pupils', `${f.pupil}${ec.v}`); if (p) L.push({ src: p.src, f: ec.f }); }
  const e = fpFind('eyes', f.eyes); if (e) L.push({ src: e.src });
  const l = open && f.lash && fpFind('lashes', f.lash); if (l) L.push({ src: l.src });
  const b = fpFind('brows', f.brow); if (b) L.push({ src: b.src, f: BROW_F[lk.hair.tint] == null ? '' : BROW_F[lk.hair.tint] });
  const n = fpFind('nose', f.nose); if (n) L.push({ src: n.src });
  const m = fpFind('mouth', f.mouth); if (m) L.push({ src: m.src, f: tintF(LIP_TINTS, f.lip) });
};
const MER_COLORS = [['#0f9d6e', 'Emerald'], ['#0b6e4f', 'Deep emerald'], ['#13a8a8', 'Teal'], ['#2f6fe0', 'Blue'], ['#8a4fff', 'Violet'], ['#ff3d9a', 'Hot pink'], ['#ff8cc6', 'Pink'], ['#e0b84f', 'Gold'], ['#ff6f61', 'Coral'], ['#c9b3ff', 'Lavender'], ['#22202a', 'Midnight'], ['#c7cbd6', 'Pearl']];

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

/* ---- the three starting dolls ---- */
const blank = () => ({ id: null, tint: '' });
const LOOK = o => Object.assign({
  name: 'Doll', skin: 'b', hair: { id: '6', tint: '' }, bangs: { id: null },
  top: blank(), bottom: blank(), dress: blank(), jacket: blank(), shoes: blank(), socks: blank(),
  acc: { ids: [] }, bag: blank(), head: { id: null }, wings: blank(), tail: blank(), ears: blank(), under: { id: 'bra', tint: '' },
  mer: { id: null, c: '#0f9d6e', top: null, tc: '#ffd1e6', p: 'scales' },
  face: { expr: 'smile', eyes: '#6b3e26', lip: '#f06aa0', shadow: null, blush: '#ff7aa8', freckles: false, mole: false }, scene: 'boutique',
  fp: clone(FP_DEFAULT)
}, o);
const DEFAULTS = () => [
  LOOK({ name: 'Zey', skin: 'b', hair: { id: '8', tint: 'dark' }, dress: { id: 'c5', tint: '' }, shoes: { id: 'c1', tint: '' }, acc: { ids: ['c5', 'c6'] }, face: { expr: 'smile', eyes: '#8d7a3b', lip: '#f06aa0', shadow: '#ff8cc6', blush: '#ff7aa8', mole: true }, scene: 'boutique',
    fp: { on: true, eyes: '1', pupil: '2', eye: 'hazel', lash: '6', brow: '2', nose: '1', mouth: '4', lip: 'pink', decor: ['1', '4'], ears: '1' } }),
  LOOK({ name: 'Sez', skin: 'q', hair: { id: '7', tint: 'black' }, top: { id: 'f19', tint: '' }, bottom: { id: 'c5', tint: '' }, shoes: { id: 'c4', tint: '' }, acc: { ids: ['c3', 'c4'] }, face: { expr: 'grin', eyes: '#3a2418', lip: '#d0516d', shadow: '#e0b84f', blush: '#e0607a' }, scene: 'city',
    fp: { on: true, eyes: '1', pupil: '4', eye: 'brown', lash: '1', brow: '5', nose: '3', mouth: '2', lip: 'berry', decor: ['2'], ears: '1' } }),
  LOOK({ name: 'Hal', skin: 'a', hair: { id: '1', tint: 'auburn' }, bangs: { id: '5' }, dress: { id: 'c10', tint: '' }, socks: { id: 'f5', tint: '' }, shoes: { id: 'c2', tint: '' }, face: { expr: 'smile', eyes: '#3f9b5a', lip: '#d0516d', shadow: null, blush: '#ff9d7a', freckles: true }, scene: 'garden',
    fp: { on: true, eyes: '1', pupil: '1', eye: 'green', lash: '3', brow: '7', nose: '2', mouth: '5', lip: '', decor: ['7', '1'], ears: '1' } })
];
const NEW_NAMES = ['Lina', 'Mira', 'Ada', 'Nova', 'Ela', 'Defne', 'Ruby', 'Iris', 'Elif', 'Zeynep', 'Luna', 'Asya', 'Maya', 'Duru', 'Stella', 'Nil',
  'Ece', 'Rosa', 'Selin', 'Lara', 'Mina', 'Bella', 'Ayla', 'Cleo', 'Deniz', 'Lila', 'Nehir', 'Aria', 'Su', 'Gaia', 'Yaz', 'Ceren'];
/* ---- saving that survives updates ----
   1. Saved choices are never overwritten: fixLook only fills in what is missing. If a picture is
      renamed or removed, the doll keeps the old choice and the drawing skips it or stands in.
   2. Item ids are permanent. If a picture must get a new id, add the old one to ALIASES.
   3. One save with a version number; older saves are upgraded step by step, never thrown away.
   4. The save is written twice (localStorage and IndexedDB); the newer copy wins when loading.
   5. Rolling automatic backups, plus one before every update, restore or removal.
   6. Backup codes and files move dolls to another phone, browser or link. */
const SAVE_KEY = 'zeysezhal.save', BACKUP_KEY = 'zeysezhal.backups', CLASSIC_KEY = 'zeysezhal.v1';
const OLD_KEYS = ['zeysezhal.pack.v1'];
const SAVE_VERSION = 2, MAX_BACKUPS = 15, BACKUP_EVERY = 5 * 60 * 1000, MAX_LOOKS = 100;
const FILE_SAVED_KEY = 'zeysezhal.filesaved'; /* when a copy was last saved to a file */
const ALIASES = {}; /* e.g. ALIASES.dress = { oldId: 'newId' } when a picture is renamed */
const applyAliases = lk => Object.entries(ALIASES).forEach(([slot, map]) => { const st = lk[slot]; if (st && st.id && map[st.id]) st.id = map[st.id]; });
const fixLook = lk => {
  const d = LOOK({});
  Object.keys(d).forEach(k => {
    if (lk[k] == null) lk[k] = clone(d[k]);
    else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && typeof lk[k] === 'object') lk[k] = Object.assign(clone(d[k]), lk[k]);
  });
  if (!Array.isArray(lk.acc.ids)) lk.acc.ids = [];
  if (!Array.isArray(lk.fp.decor)) lk.fp.decor = [];
  lk.name = String(lk.name || 'Doll').slice(0, 16);
  /* colours go straight into the drawings, so anything that is not a colour (say, from a pasted code) is reset */
  const colour = (o, k, fallback) => { if (o[k] == null && fallback === null) return; if (!/^#[0-9a-f]{3,8}$/i.test(String(o[k]))) o[k] = fallback; };
  colour(lk.mer, 'c', d.mer.c); colour(lk.mer, 'tc', d.mer.tc);
  colour(lk.face, 'eyes', d.face.eyes); colour(lk.face, 'lip', d.face.lip); colour(lk.face, 'shadow', null); colour(lk.face, 'blush', null);
  applyAliases(lk);
  return lk;
};
let state;
const hist = [], fut = [];
let tab = 'dress';
const cur = () => state.dolls[state.cur];
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
};
const parse = txt => { try { return JSON.parse(txt); } catch (e) { return null; } };
const validSave = s => !!s && typeof s === 'object' && Array.isArray(s.dolls) && s.dolls.length > 0 && s.dolls.every(d => d && typeof d === 'object');
const migrate = raw => {
  const s = clone(raw);
  let v = s.version || 1;
  while (v < SAVE_VERSION) {
    if (v === 1) { s.format = 'zeysezhal-save'; } /* v1: the first hand-drawn save, same shape without a version */
    v++;
  }
  s.version = SAVE_VERSION;
  s.looks = (Array.isArray(s.looks) ? s.looks : []).filter(l => l && l.look && typeof l.look === 'object');
  s.dolls.forEach(fixLook); s.looks.forEach(l => fixLook(l.look));
  s.cur = Z.clamp(s.cur | 0, 0, s.dolls.length - 1);
  return s;
};
/* a tiny IndexedDB key/value store; every call gives up quietly if the browser blocks it */
const idb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, bad) => {
    try { const r = indexedDB.open('zeysezhal', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); } catch (e) { bad(e); }
  }));
  const timed = p => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad(new Error('timeout')), 1500))]);
  return {
    get: k => timed(open().then(db => new Promise((ok, bad) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => bad(q.error); }))),
    set: (k, v) => timed(open().then(db => new Promise((ok, bad) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = ok; tx.onerror = () => bad(tx.error); })))
  };
})();
const snapshotData = () => ({ format: 'zeysezhal-save', version: SAVE_VERSION, savedAt: Date.now(), dolls: state.dolls, cur: state.cur, looks: state.looks, importedClassic: !!state.importedClassic, classicAsked: !!state.classicAsked });
let lastBackupAt = 0;
const readBackups = () => { const b = parse(ls.get(BACKUP_KEY)); return Array.isArray(b) ? b.filter(x => x && validSave(x.data)) : []; };
const sameDolls = (a, b) => JSON.stringify([a.dolls, a.looks]) === JSON.stringify([b.dolls, b.looks]);
const addBackup = (reason, data) => {
  data = clone(data || snapshotData());
  const list = readBackups();
  if (list[0] && sameDolls(list[0].data, data)) { lastBackupAt = Date.now(); return; }
  list.unshift({ t: Date.now(), reason, data });
  list.length = Math.min(list.length, MAX_BACKUPS);
  while (list.length && !ls.set(BACKUP_KEY, JSON.stringify(list))) list.pop(); /* storage full: drop the oldest and try again */
  idb.set('backups', list).catch(() => {});
  lastBackupAt = Date.now();
};
let lastSavedAt = 0;
const save = reason => {
  const data = snapshotData();
  if (ls.set(SAVE_KEY, JSON.stringify(data))) lastSavedAt = data.savedAt;
  idb.set('save', data).then(() => { lastSavedAt = Math.max(lastSavedAt, data.savedAt); }).catch(() => {});
  if (reason || Date.now() - lastBackupAt > BACKUP_EVERY) addBackup(reason || 'Automatic', data);
};
/* the newest valid copy wins: localStorage, IndexedDB, the older hand-drawn save, then backups */
const loadSave = async () => {
  const found = [];
  const main = parse(ls.get(SAVE_KEY)); if (validSave(main)) found.push({ raw: main, src: 'main' });
  try { const d = await idb.get('save'); if (validSave(d)) found.push({ raw: d, src: 'idb' }); } catch (e) { /* blocked */ }
  if (!found.length) OLD_KEYS.forEach(k => { const o = parse(ls.get(k)); if (validSave(o)) found.push({ raw: o, src: 'old' }); });
  if (!found.length) {
    let b = readBackups()[0];
    if (!b) { try { const ib = await idb.get('backups'); if (Array.isArray(ib)) b = ib.find(x => x && validSave(x.data)); } catch (e) { /* blocked */ } }
    if (b) found.push({ raw: b.data, src: 'backup' });
  }
  if (!found.length) return null;
  found.sort((a, b) => (b.raw.savedAt || 0) - (a.raw.savedAt || 0));
  return found[0];
};

/* ---- the layer stack for one look: list of {src, f, clip} images or {svg} markup ---- */
const item = (cat, id) => id && C[cat] && C[cat].items.find(i => i.id === id);
const faceMarkup = lk => {
  const hairTint = HAIR.find(t => t.id === lk.hair.tint) || HAIR[0];
  const skin = (ART.skins.find(s => s.id === lk.skin) || ART.skins[0]).avg;
  const f = { skin, eyes: lk.face.eyes, hair: { color: hairTint.brow }, face: lk.face };
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g transform="translate(${199.75 * U} ${137.2 * U}) scale(${0.7 * U}) translate(-150 -96)">${Z.B.face(f)}</g></svg>`;
};
const layers = (lk, pid) => {
  const L = [];
  const add = (cat, st, part = 'src', list = TINTS) => { const it = item(cat, st.id); if (it && it[part]) L.push({ src: it[part], f: tintF(list, st.tint) }); };
  const mer = lk.mer.id && !lk.dress.id;
  add('wings', lk.wings); if (!mer) add('tail', lk.tail);
  if (lk.dress.id) add('dress', lk.dress, 'back');
  add('jacket', lk.jacket, 'back');
  /* stand-ins at draw time only (the saved choice is kept): a missing hairstyle, skin or basics set */
  const hairIt = item('hair', lk.hair.id) || item('hair', '6');
  if (hairIt.back) L.push({ src: hairIt.back, f: tintF(HAIR, lk.hair.tint) });
  /* the body pictures have the basics baked in, so the doll is never drawn without them;
     under a mermaid top (an instant drawing) the version with only the bottom half is used */
  const skin = ART.skins.find(s => s.id === lk.skin) || ART.skins[1];
  const underId = C.under.items.some(i => i.id === lk.under.id) ? lk.under.id : 'bra';
  const merTop = lk.mer.top && !lk.dress.id;
  L.push({ src: `assets/body/${skin.id}_${underId}${merTop ? '_b' : ''}.webp`, clip: mer ? LEG_CUT : '' });
  if (!mer) { add('socks', lk.socks); add('shoes', lk.shoes); }
  if (lk.dress.id) add('dress', lk.dress);
  else {
    if (mer) L.push({ svg: tailSVG(lk.mer, pid + 't') });
    else {
      add('bottom', lk.bottom);
      /* the full ruffled skirts reach past the hands, so the forearms and hands go back on top (under any top or jacket) */
      const b = item('bottom', lk.bottom.id); if (b && b.arms) L.push({ src: `assets/arms/${skin.id}.webp` });
    }
    add('top', lk.top);
  }
  if (lk.mer.top && !lk.dress.id) L.push({ svg: merTopSVG(lk.mer.top, lk.mer.tc, pid + 'm') });
  add('jacket', lk.jacket);
  /* a bag hangs from her right hand: the hand is drawn again over the handle so she holds it */
  if (item('bag', lk.bag.id)) { add('bag', lk.bag); L.push({ src: `assets/arms/${skin.id}_hand.webp` }); }
  (lk.acc.ids || []).forEach(id => { const it = item('acc', id); if (it) L.push({ src: it.src }); });
  if (lk.fp.on) { const ear = fpFind('ears', lk.fp.ears); if (ear) L.push({ src: ear.src }); fpLayers(lk, L); }
  else L.push({ svg: faceMarkup(lk) });
  L.push({ src: hairIt.src, f: tintF(HAIR, lk.hair.tint) });
  const fringe = item('bangs', lk.bangs.id);
  if (fringe) L.push({ src: fringe.src, f: tintF(HAIR, lk.hair.tint) });
  add('head', lk.head); add('ears', lk.ears);
  return L;
};
const layerHTML = L => L.map(l => l.svg ? l.svg : `<img src="${l.src}" alt="" decoding="async" style="${l.f ? `filter:${l.f};` : ''}${l.clip ? `clip-path:${l.clip};` : ''}">`).join('');

/* a crop of a layer stack (thumbnails, avatars, saved looks), positioned with percentages */
const cropStyle = ([x, y, w, h]) => `width:${(W / w * 100).toFixed(2)}%;height:${(H / h * 100).toFixed(2)}%;left:${(-x / w * 100).toFixed(2)}%;top:${(-y / h * 100).toFixed(2)}%`;
/* the .fit box keeps the crop's true shape inside whatever box it lands in (tiles are about square), so nothing is squashed */
const cropBox = (inner, crop) => `<div class="th" style="aspect-ratio:${crop[2]}/${crop[3]}"><div class="fit" style="--r:${(crop[2] / crop[3]).toFixed(4)}"><div class="stack" style="position:absolute;${cropStyle(crop)}">${inner}</div></div></div>`;
const thumb = (src, crop, f = '', ghost = true, back = null) => {
  const one = s => `<img src="${s}" alt="" style="${f ? `filter:${f}` : ''}" loading="lazy">`;
  return cropBox(`${back ? one(back) : ''}${ghost ? '<img class="g" src="assets/ghost.webp" alt="">' : ''}${src ? one(src) : ''}`, crop);
};
const FACE_CROP = [130 * U, 70 * U, 140 * U, 140 * U];
const headPic = (lk, pid) => cropBox(layerHTML(layers(lk, pid)), FACE_CROP);

/* ---- drawing ---- */
/* the new outfit is built off-screen and swapped in only once every picture has loaded,
   so the doll never shows half-dressed while a slow phone is still downloading */
let drawSeq = 0;
const ready = im => im.decode ? im.decode().catch(() => {}) : new Promise(r => { if (im.complete) r(); else im.onload = im.onerror = r; });
const drawDoll = () => {
  const lk = cur(), seq = ++drawSeq;
  const tmp = document.createElement('div');
  tmp.innerHTML = layerHTML(layers(lk, 'dl'));
  Promise.all([...tmp.querySelectorAll('img')].map(ready)).then(() => {
    if (seq !== drawSeq) return;
    $('doll').replaceChildren(...tmp.childNodes);
  });
  $('scene').innerHTML = scene(lk.scene, 'sc');
  $('doll').setAttribute('aria-label', fx('dressedUp', lk.name));
};
/* the avatars along the top: with many dolls, only the ones whose picture changed are redrawn */
const avPics = new WeakMap();
const drawDolls = () => {
  const box = $('dolls'), btns = [...box.querySelectorAll('[data-doll]')];
  btns.slice(state.dolls.length).forEach(b => b.remove());
  let add = $('adddoll');
  state.dolls.forEach((d, i) => {
    let b = btns[i];
    if (!b) { b = document.createElement('button'); b.className = 'av'; b.setAttribute('role', 'tab'); b.dataset.doll = i; box.insertBefore(b, add); }
    const pic = headPic(d, 'av' + i);
    if (avPics.get(b) !== pic) { b.innerHTML = pic; avPics.set(b, pic); }
    b.setAttribute('aria-selected', i === state.cur); b.setAttribute('aria-label', d.name); b.title = d.name;
  });
  if (state.dolls.length < MAX_DOLLS) {
    if (!add) { add = document.createElement('button'); add.className = 'av add'; add.id = 'adddoll'; add.textContent = '+'; box.appendChild(add); }
    add.setAttribute('aria-label', tx('Add a doll')); add.title = tx('Add a doll');
  } else if (add) add.remove();
};
const showCurrentAvatar = () => { const b = $('dolls').querySelector('[aria-selected="true"]'); if (b) b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); };
const tools = () => { $('undo').disabled = !hist.length; $('redo').disabled = !fut.length; };
const sparkle = (y = 450) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = Z.rng(Date.now() % 100000);
  let m = '';
  for (let i = 0; i < 7; i++) { const x = 300 + (r() - 0.5) * 300, yy = y + (r() - 0.5) * 200, s = 10 + r() * 12; m += `<path class="tw" style="animation-delay:${(i * 0.05).toFixed(2)}s" d="${Z.star(x, yy, s, s * 0.32, 4)}" fill="${i % 2 ? '#ffd23f' : '#ffffff'}" stroke="#e5307f" stroke-width="1.4"/>`; }
  $('sparkle').innerHTML = m;
};
const AT = { top: 330, bottom: 560, dress: 450, jacket: 350, shoes: 820, socks: 700, acc: 300, bag: 520, head: 140, wings: 340, tail: 600, ears: 120, under: 380, hair: 160, face: 170, mer: 600, skin: 450 };

/* ---- changes, undo, redo ---- */
const snap = () => JSON.stringify({ dolls: state.dolls, cur: state.cur });
const change = (fn, o = {}) => {
  hist.push(snap()); if (hist.length > 80) hist.shift(); fut.length = 0;
  fn(cur());
  save(); flashSaved(); drawDoll(); if (o.pane !== false) drawPane(); if (o.dolls) drawDolls();
  if (o.spark !== false) sparkle(o.at);
  tools();
};
const restore = (from, to) => {
  if (!from.length) return;
  to.push(snap());
  const s = JSON.parse(from.pop());
  state.dolls = s.dolls.map(fixLook); state.cur = s.cur;
  save(); flashSaved(); drawAll();
};
/* a little green tick on the Save button each time the game saves itself */
let savedTimer = 0;
const flashSaved = () => {
  const b = $('savebtn'); if (!b) return;
  b.classList.add('saved'); clearTimeout(savedTimer);
  savedTimer = setTimeout(() => b.classList.remove('saved'), 1300);
};

/* ---- the drawer ---- */
const TABS = [
  { id: 'skin', label: 'Doll' }, { id: 'hair', label: 'Hair', cat: 'hair' }, { id: 'face', label: 'Face' },
  { id: 'dress', label: 'Dresses', cat: 'dress' }, { id: 'top', label: 'Tops', cat: 'top' }, { id: 'bottom', label: 'Bottoms', cat: 'bottom' },
  { id: 'mer', label: 'Mermaid' }, { id: 'jacket', label: 'Jackets', cat: 'jacket' }, { id: 'shoes', label: 'Shoes', cat: 'shoes' },
  { id: 'socks', label: 'Socks', cat: 'socks' }, { id: 'bag', label: 'Bags', cat: 'bag' }, { id: 'acc', label: 'Jewelry', cat: 'acc', multi: true }, { id: 'head', label: 'Head', cat: 'head' },
  { id: 'wings', label: 'Wings', cat: 'wings' }, { id: 'tail', label: 'Tails', cat: 'tail' }, { id: 'ears', label: 'Ears', cat: 'ears' },
  { id: 'under', label: 'Basics', cat: 'under' }, { id: 'scene', label: 'Scenes' }
];
const NONE_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="#e5307f" stroke-width="3"/><path d="M9.5 30.5l21-21" stroke="#e5307f" stroke-width="3"/></svg>';
const sec = (title, body, o = {}) => `<div class="sec${o.sticky ? ' sticky' : ''}">${title ? `<h3>${esc(tx(title))}${o.small ? `<small>${esc(tx(o.small))}</small>` : ''}</h3>` : ''}${body}</div>`;
const swatch = (act, k, list, value, o = {}) => `<div class="row${o.wrap ? ' wrap' : ''}" role="group" aria-label="${esc(tx(o.label || 'Colours'))}">${o.none ? `<button class="sw none" data-act="${act}" data-k="${k}" data-v="" aria-pressed="${!value}" aria-label="${esc(tx('None'))}"></button>` : ''}${list.map(([c, n]) => `<button class="sw" style="--c:${c}" data-act="${act}" data-k="${k}" data-v="${c}" aria-pressed="${(value || '').toLowerCase() === c}" aria-label="${esc(tx(n))}" title="${esc(tx(n))}"></button>`).join('')}</div>`;
const tintRow = (key, list, current, avg) => `<div class="row" role="group" aria-label="${esc(tx('Colour'))}">${list.map(t => `<button class="tint" data-act="tint" data-k="${key}" data-v="${t.id}" aria-pressed="${(current || '') === t.id}" aria-label="${esc(tx(t.name))}" title="${esc(tx(t.name))}" style="background:${avg};${t.f ? `filter:${t.f}` : ''}"></button>`).join('')}</div>`;
const MER_CROP = [150, 560, 300, 340];
const merThumb = (lk, id) => { const l2 = clone(lk); l2.mer.id = id; l2.mer.top = null; l2.dress.id = null; return cropBox(`<img class="g" src="assets/ghost.webp" alt="" style="clip-path:${LEG_CUT}">${tailSVG(l2.mer, nid('mt'))}`, MER_CROP); };
const merTopThumb = (lk, id) => cropBox(`<img class="g" src="assets/ghost.webp" alt="">${merTopSVG(id, lk.mer.tc, nid('mp'))}`, [215, 245, 170, 150]);

let tabIcons = null;
const drawTabs = () => {
  if (!tabIcons) {
    const base = fixLook(DEFAULTS()[0]);
    tabIcons = {};
    TABS.forEach(t => {
      let icon;
      if (t.cat) { const c = C[t.cat], it = c.items[Math.min(2, c.items.length - 1)]; icon = thumb(it.src, c.crop, t.cat === 'hair' ? tintF(HAIR, 'blonde') : '', false, t.cat === 'hair' ? it.back : null); }
      else if (t.id === 'skin') icon = headPic(base, 'ti');
      else if (t.id === 'face') icon = fpTile(base, 'mouth', base.fp.mouth);
      else if (t.id === 'mer') icon = cropBox(tailSVG({ id: 'classic', c: '#0f9d6e' }, 'tim'), MER_CROP);
      else icon = `<svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene('beach', 'tis')}</svg>`;
      tabIcons[t.id] = icon;
    });
  }
  $('tabs').innerHTML = TABS.map(t => `<button class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${t.id === tab}">${tabIcons[t.id]}<span>${esc(tx(t.label))}</span></button>`).join('');
};
const grid = (cat, key, o = {}) => {
  const c = C[cat], lk = cur(), st = lk[key];
  const sel = id => o.multi ? (st.ids || []).includes(id) : st.id === id;
  const tiles = c.items.map(it => `<button class="tile" data-act="${o.multi ? 'multi' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="${it.id}" aria-pressed="${sel(it.id)}">${thumb(it.src, c.crop, o.multi ? '' : o.hair ? tintF(HAIR, lk.hair.tint) : tintF(TINTS, st.tint), true, it.back)}<span>${esc(tx(it.name))}</span></button>`).join('');
  const none = c.optional !== false ? `<button class="tile none" data-act="${o.multi ? 'clear' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="" aria-pressed="${o.multi ? !(st.ids || []).length : !st.id}">${NONE_SVG}<span>${esc(tx('None'))}</span></button>` : '';
  return `<div class="grid">${none}${tiles}</div>`;
};
/* face part tiles: the doll's own face with one part swapped */
const FACE_TILE = [236, 134, 128, 136], EAR_TILE = [196, 150, 208, 110];
const fpTile = (lk, field, value, crop = FACE_TILE) => {
  const l2 = clone(lk);
  if (field === 'decor') { if (!l2.fp.decor.includes(value)) l2.fp.decor.push(value); } else l2.fp[field] = value;
  const skin = ART.skins.find(s => s.id === l2.skin) || ART.skins[0];
  const L = [{ src: skin.src }];
  const ear = fpFind('ears', l2.fp.ears); if (ear) L.push({ src: ear.src });
  fpLayers(l2, L);
  return cropBox(layerHTML(L), crop);
};
const FP_KEYS = { eyes: ['eyes', 'eyes'], pupil: [null, 'pupil'], lash: ['lashes', 'lash'], brow: ['brows', 'brow'], nose: ['nose', 'nose'], mouth: ['mouth', 'mouth'], decor: ['decor', 'decor'], ears: ['ears', 'ears'] };
const fpGrid = (lk, key, o = {}) => {
  const [list, field] = FP_KEYS[key], multi = key === 'decor';
  const items = list ? FP[list] : [1, 2, 3, 4, 5].map(i => ({ id: String(i), name: `Style ${i}` }));
  const sel = id => multi ? lk.fp.decor.includes(id) : lk.fp[field] === id;
  const none = o.none ? `<button class="tile none" data-act="${multi ? 'fpclear' : 'fp'}" data-k="${field}" data-v="" aria-pressed="${multi ? !lk.fp.decor.length : !lk.fp[field]}">${NONE_SVG}<span>${esc(tx('None'))}</span></button>` : '';
  return `<div class="grid">${none}${items.map(it => `<button class="tile sq" data-act="${multi ? 'fpmulti' : 'fp'}" data-k="${field}" data-v="${it.id}" aria-pressed="${sel(it.id)}">${fpTile(lk, field, it.id, key === 'ears' ? EAR_TILE : FACE_TILE)}<span>${esc(tx(it.name))}</span></button>`).join('')}</div>`;
};
const EXPR = [['smile', 'Smile'], ['grin', 'Big smile'], ['happy', 'Giggle'], ['wink', 'Wink'], ['pout', 'Pout'], ['wow', 'Wow'], ['calm', 'Calm']];
const NOTES = {
  dress: 'Picking a dress swaps out the top, bottom and mermaid tail.',
  top: 'Picking a top swaps out the dress.', bottom: 'Picking a bottom swaps out the dress and mermaid tail.',
  under: 'Basics always stay on under the clothes.', acc: 'Pick as many as you like.'
};
const drawPane = () => {
  const lk = cur(), p = $('pane'), keep = p.scrollTop, t = TABS.find(x => x.id === tab);
  let h = '';
  if (t.id === 'skin') {
    const n = state.dolls.length;
    h += sec('Dolls', `<div class="dollcards${n > 5 ? ' many' : ''}">${state.dolls.map((d, i) => `<button class="dc" data-act="doll" data-v="${i}" aria-pressed="${i === state.cur}">${headPic(d, 'dc' + i)}<span>${esc(d.name)}</span></button>`).join('')}${n < MAX_DOLLS ? `<button class="dc add" data-act="adddoll"><b>+</b><span>${esc(tx('New doll'))}</span></button>` : ''}</div>`, { small: n > 3 ? fx('dollCount', n, MAX_DOLLS) : '' });
    h += sec('', `<div class="field"><label for="doll-name">${esc(tx('Name'))}</label><input id="doll-name" maxlength="16" value="${esc(lk.name)}" autocomplete="off"></div>`);
    h += sec('Skin', `<div class="row wrap">${ART.skins.map(s => `<button class="sw" style="--c:${s.avg}" data-act="skin" data-v="${s.id}" aria-pressed="${lk.skin === s.id}" aria-label="${esc(tx(s.name))}" title="${esc(tx(s.name))}"></button>`).join('')}</div>`);
    /* named in both languages, so it can be found from either */
    h += sec(lang === 'tr' ? 'Dil · Language' : 'Language · Dil', `<div class="row wrap" role="group" aria-label="${esc(tx('Language'))}"><button class="chip" data-act="lang" data-v="tr" lang="tr" aria-pressed="${lang === 'tr'}">Türkçe</button><button class="chip" data-act="lang" data-v="en" lang="en" aria-pressed="${lang === 'en'}">English</button></div>`);
    h += sec('', `<div class="row wrap"><button class="chip" data-act="backups">${esc(tx('Save & load'))}</button><button class="chip" data-act="fresh">${esc(tx('Start a fresh outfit'))}</button>${n > 1 ? `<button class="chip danger" data-act="remove">${esc(fx('removeBtn', lk.name))}</button>` : ''}</div><p class="note">${tx('DOLL_NOTE')}</p><p class="credit">${tx('CREDIT')}</p>`);
  } else if (t.id === 'hair') {
    h += sec('Hair colour', tintRow('hair', HAIR, lk.hair.tint, '#8b6a4c'), { sticky: true });
    h += sec('Styles', grid('hair', 'hair', { hair: true }));
    h += sec('Fringe', grid('bangs', 'bangs', { hair: true }));
  } else if (t.id === 'face') {
    h += sec('Face', `<div class="row wrap"><button class="chip" data-act="fpon" data-v="1" aria-pressed="${!!lk.fp.on}">${esc(tx('Hand-drawn face'))}</button><button class="chip" data-act="fpon" data-v="" aria-pressed="${!lk.fp.on}">${esc(tx('Game face'))}</button></div>`);
    if (lk.fp.on) {
      h += sec('Eye colour', `<div class="row" role="group" aria-label="${esc(tx('Eye colour'))}">${EYE_COLS.map(e => `<button class="sw" style="--c:${e.hex}" data-act="fpeye" data-v="${e.id}" aria-pressed="${lk.fp.eye === e.id}" aria-label="${esc(tx(e.name))}" title="${esc(tx(e.name))}"></button>`).join('')}</div>`, { sticky: true });
      h += sec('Eyes', fpGrid(lk, 'eyes'));
      h += sec('Pupils', fpGrid(lk, 'pupil'));
      h += sec('Lashes', fpGrid(lk, 'lash', { none: true }));
      h += sec('Eyebrows', fpGrid(lk, 'brow'));
      h += sec('Nose', fpGrid(lk, 'nose'));
      h += sec('Lip colour', `<div class="row" role="group" aria-label="${esc(tx('Lip colour'))}">${LIP_TINTS.map(t2 => `<button class="tint" data-act="fplip" data-v="${t2.id}" aria-pressed="${(lk.fp.lip || '') === t2.id}" aria-label="${esc(tx(t2.name))}" title="${esc(tx(t2.name))}" style="background:#c8505e;${t2.f ? `filter:${t2.f}` : ''}"></button>`).join('')}</div>`);
      h += sec('Mouth', fpGrid(lk, 'mouth'));
      h += sec('Cheeks', fpGrid(lk, 'decor', { none: true }), { small: 'pick as many as you like' });
      h += sec('Ears', fpGrid(lk, 'ears', { none: true }));
    } else {
    h += sec('Expression', `<div class="grid">${EXPR.map(([e, n]) => `<button class="tile sq" data-act="face" data-k="expr" data-v="${e}" aria-pressed="${lk.face.expr === e}"><svg viewBox="114 78 72 66" aria-hidden="true">${Z.B.drawHead({ skin: (ART.skins.find(s => s.id === lk.skin) || ART.skins[0]).avg, eyes: lk.face.eyes, hair: { color: '#5a3b26' }, face: Object.assign({}, lk.face, { expr: e }) })}</svg><span>${esc(tx(n))}</span></button>`).join('')}</div>`);
    h += sec('Eyes', swatch('face', 'eyes', Z.EYES, lk.face.eyes, { wrap: true, label: 'Eye colour' }));
    h += sec('Lips', swatch('face', 'lip', Z.LIPS, lk.face.lip, { wrap: true, label: 'Lip colour' }));
    h += sec('Eyeshadow', swatch('face', 'shadow', Z.SHADOWS, lk.face.shadow, { wrap: true, none: true, label: 'Eyeshadow' }));
    h += sec('Blush', swatch('face', 'blush', Z.BLUSH, lk.face.blush, { wrap: true, none: true, label: 'Blush' }));
    h += sec('Little details', `<div class="row wrap"><button class="chip" data-act="facet" data-k="freckles" aria-pressed="${!!lk.face.freckles}">${esc(tx('Freckles'))}</button><button class="chip" data-act="facet" data-k="mole" aria-pressed="${!!lk.face.mole}">${esc(tx('Beauty mark'))}</button></div>`);
    }
  } else if (t.id === 'mer') {
    h += sec('Tail colour', swatch('mer', 'c', MER_COLORS, lk.mer.c, { label: 'Tail colour' }), { sticky: true, small: lk.mer.id ? (MERMAIDS.find(m => m.id === lk.mer.id) || {}).name : 'pick a tail' });
    h += sec('Tails', `<div class="grid"><button class="tile none" data-act="merid" data-v="" aria-pressed="${!lk.mer.id}">${NONE_SVG}<span>${esc(tx('None'))}</span></button>${MERMAIDS.map(m => `<button class="tile" data-act="merid" data-v="${m.id}" aria-pressed="${lk.mer.id === m.id}">${merThumb(lk, m.id)}<span>${esc(tx(m.name))}</span></button>`).join('')}</div>`);
    h += sec('Pattern', `<div class="row wrap" role="group" aria-label="${esc(tx('Pattern'))}">${MER_PATTERNS.map(pt => `<button class="chip pat" data-act="mer" data-k="p" data-v="${pt.id}" aria-pressed="${(lk.mer.p || 'scales') === pt.id}">${merPatSwatch(pt.id, lk.mer.c, nid('ps'))}${esc(tx(pt.name))}</button>`).join('')}</div>`);
    h += sec('Mermaid tops', `<div class="grid"><button class="tile none" data-act="mertop" data-v="" aria-pressed="${!lk.mer.top}">${NONE_SVG}<span>${esc(tx('None'))}</span></button>${MER_TOPS.map(m => `<button class="tile" data-act="mertop" data-v="${m.id}" aria-pressed="${lk.mer.top === m.id}">${merTopThumb(lk, m.id)}<span>${esc(tx(m.name))}</span></button>`).join('')}</div>`);
    h += sec('Top colour', swatch('mer', 'tc', Z.COLORS, lk.mer.tc, { wrap: true, label: 'Top colour' }));
    h += `<p class="note">${tx('MER_NOTE')}</p>`;
  } else if (t.id === 'scene') {
    h += sec('Backdrops', `<div class="grid wide">${Z.SCENES.map((s, i) => `<button class="tile backdrop" data-act="scene" data-v="${s.id}" aria-pressed="${lk.scene === s.id}"><svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene(s.id, 'ts' + i)}</svg><span>${esc(tx(s.name))}</span></button>`).join('')}</div>`);
  } else if (t.multi) {
    h += sec('', grid(t.cat, t.id, { multi: true }));
  } else {
    const st = lk[t.id], it = item(t.cat, st.id);
    if (C[t.cat].recolor !== false) h += sec('Colour', tintRow(t.id, TINTS, st.tint, it ? it.avg : '#d9a0b8'), { sticky: true, small: it ? it.name : 'pick a style' });
    h += sec(C[t.cat].recolor !== false ? 'Styles' : '', grid(t.cat, t.id));
  }
  if (NOTES[t.id]) h += `<p class="note">${esc(tx(NOTES[t.id]))}</p>`;
  const oldRow = p.querySelector('.dollcards'), keepX = oldRow ? oldRow.scrollLeft : 0;
  p.innerHTML = h;
  p.scrollTop = keep;
  /* many dolls: the cards scroll sideways; keep the place and show the current doll */
  const row = p.querySelector('.dollcards.many');
  if (row) {
    row.scrollLeft = keepX;
    const c = row.querySelector('[aria-pressed="true"]');
    if (c && (c.offsetLeft < row.scrollLeft || c.offsetLeft + c.offsetWidth > row.scrollLeft + row.clientWidth)) row.scrollLeft = c.offsetLeft - 8;
  }
};
const drawAll = () => { drawDoll(); drawDolls(); drawTabs(); drawPane(); tools(); };

/* ---- actions ---- */
const act = (a, el) => {
  const k = el.dataset.k, v = el.dataset.v;
  if (a === 'item') change(lk => {
    const st = lk[k];
    st.id = v ? (st.id === v && C[el.dataset.cat].optional !== false ? null : v) : null;
    if (st.id && k === 'dress') { lk.top.id = null; lk.bottom.id = null; lk.mer.id = null; lk.mer.top = null; }
    if (st.id && k === 'top') lk.dress.id = null;
    if (st.id && k === 'bottom') { lk.dress.id = null; lk.mer.id = null; }
  }, { at: AT[k], dolls: k === 'hair' || k === 'bangs' });
  if (a === 'multi') change(lk => { const ids = lk[k].ids; const i = ids.indexOf(v); if (i >= 0) ids.splice(i, 1); else ids.push(v); }, { at: AT.acc });
  if (a === 'clear') change(lk => { lk[k].ids = []; }, { spark: false });
  if (a === 'tint') change(lk => { lk[k].tint = v; }, { at: AT[k], dolls: k === 'hair' });
  if (a === 'skin') change(lk => { lk.skin = v; }, { at: AT.skin, dolls: true });
  if (a === 'face') change(lk => { lk.face[k] = v || null; }, { at: AT.face, dolls: true });
  if (a === 'facet') change(lk => { lk.face[k] = !lk.face[k]; }, { at: AT.face, dolls: true });
  if (a === 'fpon') change(lk => { lk.fp.on = !!v; }, { at: AT.face, dolls: true });
  if (a === 'fp') change(lk => { lk.fp[k] = v || null; }, { at: AT.face, dolls: true });
  if (a === 'fpmulti') change(lk => { const d = lk.fp.decor; const i = d.indexOf(v); if (i >= 0) d.splice(i, 1); else d.push(v); }, { at: AT.face, dolls: true });
  if (a === 'fpclear') change(lk => { lk.fp.decor = []; }, { spark: false, dolls: true });
  if (a === 'fpeye') change(lk => { lk.fp.eye = v; }, { at: AT.face, dolls: true });
  if (a === 'fplip') change(lk => { lk.fp.lip = v; }, { at: AT.face, dolls: true });
  if (a === 'merid') change(lk => { lk.mer.id = v || null; if (v) { lk.dress.id = null; lk.bottom.id = null; } }, { at: AT.mer });
  if (a === 'mertop') change(lk => { lk.mer.top = v || null; if (v) lk.dress.id = null; }, { at: 340 });
  if (a === 'mer') change(lk => { lk.mer[k] = v; }, { at: k === 'c' ? AT.mer : 340 });
  if (a === 'scene') change(lk => { lk.scene = v; }, { spark: false });
  if (a === 'doll') switchDoll(+v);
  if (a === 'adddoll') addDoll();
  if (a === 'backups') drawSaveHub();
  if (a === 'lang') setLang(v);
  /* backup reasons are stored in English and translated when shown (reasonText) */
  if (a === 'fresh') addBackup(`Before a fresh outfit for ${cur().name}`);
  if (a === 'fresh') change(lk => { const f = LOOK({}); ['top', 'bottom', 'dress', 'jacket', 'shoes', 'socks', 'acc', 'bag', 'head', 'wings', 'tail', 'ears', 'mer'].forEach(s => { lk[s] = f[s]; }); });
  if (a === 'remove') {
    if (el.dataset.sure) { addBackup(`Before removing ${cur().name}`); hist.push(snap()); fut.length = 0; state.dolls.splice(state.cur, 1); state.cur = Math.max(0, state.cur - 1); save(); drawAll(); }
    else { el.dataset.sure = '1'; el.textContent = fx('removeAsk', cur().name); }
  }
};
const switchDoll = i => { if (i === state.cur || !state.dolls[i]) return; state.cur = i; save(); drawAll(); sparkle(); showCurrentAvatar(); };
const surpriseOutfit = lk => {
  const r = cat => pick(C[cat].items).id, tint = () => Math.random() < 0.5 ? '' : pick(TINTS).id;
  const roll = Math.random();
  lk.mer = Object.assign(lk.mer, { id: null, top: null });
  if (roll < 0.1) { lk.dress = blank(); lk.top = blank(); lk.bottom = blank(); lk.mer.id = pick(MERMAIDS).id; lk.mer.top = pick(MER_TOPS).id; lk.mer.c = Math.random() < 0.6 ? '#0f9d6e' : pick(MER_COLORS)[0]; lk.mer.p = Math.random() < 0.5 ? 'scales' : pick(MER_PATTERNS).id; }
  else if (roll < 0.5) { lk.dress = { id: r('dress'), tint: tint() }; lk.top = blank(); lk.bottom = blank(); }
  else { lk.dress = blank(); lk.top = { id: r('top'), tint: tint() }; lk.bottom = { id: r('bottom'), tint: tint() }; }
  lk.shoes = { id: r('shoes'), tint: tint() };
  lk.jacket = Math.random() < 0.28 ? { id: r('jacket'), tint: tint() } : blank();
  lk.socks = Math.random() < 0.28 ? { id: r('socks'), tint: '' } : blank();
  if (Math.random() < 0.5) lk.hair = { id: r('hair'), tint: pick(HAIR).id };
  lk.bangs = { id: Math.random() < 0.35 ? r('bangs') : null };
  lk.acc.ids = Math.random() < 0.7 ? [r('acc')] : [];
  lk.bag = Math.random() < 0.3 ? { id: r('bag'), tint: '' } : blank();
  lk.head = { id: Math.random() < 0.2 ? r('head') : null };
  lk.wings = Math.random() < 0.15 ? { id: r('wings'), tint: '' } : blank();
  lk.ears = Math.random() < 0.1 ? { id: r('ears'), tint: '' } : blank();
  lk.tail = lk.ears.id && Math.random() < 0.6 ? { id: r('tail'), tint: '' } : blank();
  if (Math.random() < 0.5) lk.face.expr = pick(EXPR)[0];
  if (Math.random() < 0.4) lk.fp.mouth = pick(FP.mouth).id;
  if (Math.random() < 0.25) lk.fp.decor = Math.random() < 0.6 ? [pick(FP.decor).id] : [];
  if (Math.random() < 0.6) lk.scene = pick(Z.SCENES).id;
};
const addDoll = () => {
  if (state.dolls.length >= MAX_DOLLS) return;
  hist.push(snap()); fut.length = 0;
  const lk = LOOK({ name: newName(), skin: pick(ART.skins).id, hair: { id: pick(C.hair.items).id, tint: pick(HAIR).id }, face: { expr: 'smile', eyes: pick(Z.EYES)[0], lip: pick(Z.LIPS)[0], shadow: null, blush: '#ff7aa8' },
    fp: { on: true, eyes: '1', pupil: String(1 + Math.floor(Math.random() * 5)), eye: pick(EYE_COLS).id, lash: pick(FP.lashes).id, brow: pick(FP.brows).id, nose: pick(FP.nose).id, mouth: pick(FP.mouth.slice(0, 6)).id, lip: pick(LIP_TINTS).id, decor: [pick(['1', '2', '3'])], ears: '1' } });
  surpriseOutfit(lk);
  state.dolls.push(lk); state.cur = state.dolls.length - 1;
  save(); drawAll(); sparkle(); showCurrentAvatar();
};
/* a name no other doll has: the list first, then "Doll 2", "Doll 3" ... */
const newName = () => {
  const used = new Set(state.dolls.map(d => d.name));
  const n = NEW_NAMES.find(x => !used.has(x));
  if (n) return n;
  for (let i = 2; ; i++) { const s = tx(`Doll ${i}`); if (!used.has(s)) return s; }
};
/* switching language redraws every piece of text */
const STATIC_TEXT = [['undo', 'Undo', 'Undo'], ['redo', 'Redo', 'Redo'], ['savebtn', 'Save & load', 'Save'], ['shuffle', 'Surprise outfit', 'Surprise'], ['looks', 'Saved looks', 'Looks'], ['photo', 'Take a picture', 'Photo'], ['show', 'Runway show', 'Show']];
const applyLang = () => {
  document.documentElement.lang = lang;
  STATIC_TEXT.forEach(([id, label, short]) => { const b = $(id); b.setAttribute('aria-label', tx(label)); b.title = tx(label); b.querySelector('span').textContent = tx(short); });
  $('exitshow').textContent = tx('Back to the closet');
  $('dolls').setAttribute('aria-label', tx('Your dolls'));
  document.querySelector('.closet').setAttribute('aria-label', tx('Wardrobe'));
  $('tabs').setAttribute('aria-label', tx('Wardrobe sections'));
  $('mclose').setAttribute('aria-label', tx('Close'));
  $('langcode').textContent = lang === 'tr' ? 'TR' : 'EN';
  const l = lang === 'tr' ? 'Dil: Türkçe. English için dokun.' : 'Language: English. Tap for Türkçe.';
  $('lang').setAttribute('aria-label', l); $('lang').title = l;
};
const setLang = l => {
  if (l === lang || !(l === 'en' || (window.ZI18N && window.ZI18N[l]))) return;
  lang = l;
  ls.set(LANG_KEY, l);
  applyLang(); drawAll();
};

/* ---- saved looks and pictures ---- */
const modal = $('modal');
const openModal = (title, html) => { $('modal-title').textContent = title; $('mbody').innerHTML = html; if (modal.showModal) { if (!modal.open) modal.showModal(); } else modal.setAttribute('open', ''); };
const closeModal = () => { if (modal.close) modal.close(); else modal.removeAttribute('open'); };
const lookPic = (lk, pid) => `<div class="lookpic"><svg class="bg" viewBox="0 0 600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${scene(lk.scene, pid + 's')}</svg>${cropBox(layerHTML(layers(lk, pid)), [80 * U, 40 * U, 240 * U, 288 * U]).replace('class="th"', 'class="th" style="position:absolute;inset:0;border-radius:0"').replace(/style="aspect-ratio:[^"]*"/, '')}</div>`;
/* tap a look to wear it; + makes a new doll from it; the newest look is marked right after saving */
const drawLooks = (justSaved = false) => {
  const Ls = state.looks, room = state.dolls.length < MAX_DOLLS;
  openModal(tx('Saved looks'), `<div class="actions" style="margin-top:0"><button class="btn${justSaved ? ' done' : ''}" data-act="savelook">${esc(justSaved ? tx('Saved!') : fx('saveLook', cur().name))}</button></div>` +
    (Ls.length ? `<p class="note">${esc(fx(room ? 'tapLook' : 'tapLookFull', cur().name))}</p><div class="lookgrid">${Ls.map((l, i) => `<div class="look${justSaved && i === 0 ? ' fresh' : ''}"><button class="look" style="border:0;width:100%;padding:0" data-act="wear" data-v="${i}" aria-label="${esc(fx('wearLook', i + 1))}">${lookPic(fixLook(clone(l.look)), nid('lk'))}</button><button class="del" data-act="dellook" data-v="${i}" aria-label="${esc(fx('deleteLook', i + 1))}">&times;</button>${room ? `<button class="mk" data-act="lookdoll" data-v="${i}" aria-label="${esc(fx('lookToDoll', i + 1))}" title="${esc(tx('New doll with this look'))}">+</button>` : ''}</div>`).join('')}</div>`
      : `<p class="empty">${esc(tx('No saved looks yet. Dress a doll up, then save the outfit here to wear it again later.'))}</p>`) + `<div class="actions"><button class="btn alt" data-act="open-backups">${esc(tx('Save & load'))}</button></div>`);
};
const saveLook = () => { state.looks.unshift({ look: clone(cur()), t: Date.now() }); state.looks = state.looks.slice(0, MAX_LOOKS); save(); flashSaved(); drawLooks(true); };
const lookToDoll = i => {
  const l = state.looks[i]; if (!l || state.dolls.length >= MAX_DOLLS) return;
  hist.push(snap()); fut.length = 0;
  const lk = fixLook(clone(l.look));
  if (state.dolls.some(d => d.name === lk.name)) lk.name = newName();
  state.dolls.push(lk); state.cur = state.dolls.length - 1;
  save(); flashSaved(); drawAll(); sparkle(); showCurrentAvatar(); closeModal();
};
const loadImg = src => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const photo = async () => {
  openModal(tx('Picture time'), `<p class="empty">${esc(tx('Developing your picture…'))}</p>`);
  const lk = cur(), S = 2, PW = 600 * S, PH = 720 * S;
  try {
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    const ctx = cv.getContext('2d');
    ctx.drawImage(await loadImg(svgURL(`<svg viewBox="0 0 600 720" width="${PW}" height="${PH}"><defs>${Z.GLOBAL_DEFS}</defs>${scene(lk.scene, 'ph')}</svg>`)), 0, 0, PW, PH);
    /* the doll box matches the stage: 106% of the height, bottom-aligned, centred */
    const dh = PH * 1.06, dw = dh * W / H, dx = (PW - dw) / 2, dy = PH - dh;
    for (const l of layers(lk, 'ph')) {
      if (l.svg) { ctx.drawImage(await loadImg(svgURL(l.svg.replace('<svg ', `<svg width="${W * 2}" height="${H * 2}" `))), dx, dy, dw, dh); continue; }
      const im = await loadImg(l.src);
      ctx.save();
      if (l.clip) { ctx.beginPath(); ctx.rect(dx, dy, dw, dh * 0.47); ctx.rect(dx, dy, dw * 0.374, dh); ctx.rect(dx + dw * 0.626, dy, dw * 0.374, dh); ctx.clip(); }
      ctx.filter = l.f || 'none';
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    }
    ctx.font = '400 54px Shrikhand, Georgia, serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b81d63'; ctx.lineWidth = 10; ctx.textAlign = 'right';
    ctx.strokeText('zeysezhal', PW - 40, PH - 40); ctx.fillText('zeysezhal', PW - 40, PH - 40);
    const src = cv.toDataURL('image/png');
    $('mbody').innerHTML = `<img class="snap" src="${src}" alt="${esc(fx('dressedUp', lk.name))}"><p class="note">${esc(tx('Press and hold the picture (or right-click it) to save or share it.'))}</p><div class="actions"><a class="btn" href="${src}" download="${esc(lk.name.toLowerCase())}-zeysezhal.png">${esc(tx('Download'))}</a><button class="btn alt" data-act="close">${esc(tx('Done'))}</button></div>`;
  } catch (e) {
    $('mbody').innerHTML = `<p class="empty">${esc(tx('Sorry, the picture could not be made on this device.'))}</p><div class="actions"><button class="btn alt" data-act="close">${esc(tx('Done'))}</button></div>`;
  }
};

/* ---- backups: automatic list, backup codes and files ---- */
const fmtTime = t => { try { return new Date(t).toLocaleString(lang === 'tr' ? 'tr-TR' : [], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(t).toLocaleString(); } };
const reasonText = r => {
  r = r || 'Automatic';
  let m = /^Before a fresh outfit for (.+)$/.exec(r); if (m) return fx('bkFresh', m[1]);
  m = /^Before removing (.+)$/.exec(r); if (m) return fx('bkRemove', m[1]);
  return tx(r);
};
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const backupCode = () => 'ZEYSEZHAL-SAVE ' + JSON.stringify(snapshotData());
const readCode = txt => { txt = String(txt || '').trim(); const i = txt.indexOf('{'); const s = i >= 0 ? parse(txt.slice(i)) : null; return validSave(s) ? s : null; };
const describeSave = s => fx('saveDesc', s.dolls.length, s.dolls.map(d => esc(String(d.name || tx('Doll')))).join(', '), (s.looks || []).length);
/* ---- save & load ----
   Dolls save themselves; this screen only has to answer three things: "is it saved?" (yes, here),
   "keep a copy / move to another phone" (one button: a file, shared or downloaded) and
   "open dolls" (a file, a dropped file or a pasted code: the dolls are shown first, then ADDED to
   the ones here, never silently replacing them). Every open, restore and import can be undone. */
const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 45) return tx('just now');
  try {
    const rtf = new Intl.RelativeTimeFormat(lang === 'tr' ? 'tr' : 'en', { numeric: 'auto' });
    if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
    if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
    if (s < 7 * 86400) return rtf.format(-Math.round(s / 86400), 'day');
  } catch (e) { /* no relative times in this browser */ }
  return fmtTime(t);
};
let undoData = null; /* the dolls as they were before the last open, restore or classic import */
const keepFlags = raw => ({ importedClassic: !!(state.importedClassic || raw.importedClassic), classicAsked: !!(state.classicAsked || raw.classicAsked) });
const remember = reason => { undoData = clone(snapshotData()); addBackup(reason, undoData); };
const useSave = (raw, reason) => {
  remember(reason);
  state = Object.assign(migrate(raw), keepFlags(raw));
  hist.length = 0; fut.length = 0;
  save('After restoring'); drawAll(); showCurrentAvatar();
};
const undoLast = () => {
  if (!undoData) return;
  const back = undoData; undoData = null;
  addBackup('Before undoing');
  state = Object.assign(migrate(back), keepFlags(back));
  hist.length = 0; fut.length = 0;
  save('After undoing'); drawAll(); showCurrentAvatar();
};
/* adds the file's dolls next to the ones here, skipping exact copies; dolls past the limit become saved looks */
const addDolls = raw => {
  const s = migrate(raw), key = x => JSON.stringify(x);
  const have = new Set(state.dolls.map(key)), haveLooks = new Set(state.looks.map(l => key(l.look)));
  const fresh = s.dolls.filter(d => !have.has(key(d)));
  const take = fresh.slice(0, Math.max(0, MAX_DOLLS - state.dolls.length));
  const over = fresh.slice(take.length).filter(d => !haveLooks.has(key(d))).map(d => ({ look: d, t: Date.now() }));
  const looks = s.looks.filter(l => !haveLooks.has(key(l.look)));
  const room = Math.max(0, MAX_LOOKS - state.looks.length);
  const overIn = over.slice(0, room), looksIn = looks.slice(0, room - overIn.length);
  const r = { n: take.length, names: take.map(d => esc(d.name)).join(', '), extra: overIn.length, looks: looksIn.length };
  if (!r.n && !r.extra && !r.looks) return r;
  remember('Before adding dolls from a file');
  hist.push(snap()); fut.length = 0;
  if (take.length) state.cur = state.dolls.length;
  state.dolls.push(...take); state.looks.push(...overIn, ...looksIn);
  save('After adding dolls'); drawAll(); showCurrentAvatar();
  return r;
};
const copyText = async (txt, el) => {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) { if (el) { el.hidden = false; el.value = txt; el.focus(); el.select(); } return false; }
};
const downloadText = (txt, name) => {
  try {
    const url = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (e) { return false; }
};
/* the file holds the same text as a backup code, so it can also be opened as a code. On phones it goes to the
   share sheet (Files, Drive, a message to yourself); elsewhere it downloads. */
const saveFile = async () => {
  const txt = backupCode(), name = `zeysezhal-${localDate()}.txt`;
  try {
    const file = new File([txt], name, { type: 'text/plain' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'zeysezhal' }); return 'ok'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  return downloadText(txt, name) ? 'ok' : 'fail';
};
const readFile = file => new Promise(ok => { const rd = new FileReader(); rd.onload = () => ok(String(rd.result || '')); rd.onerror = () => ok(''); rd.readAsText(file); });
const openFile = async file => {
  const raw = file && file.size < 5e6 ? readCode(await readFile(file)) : null;
  if (raw) drawPreview(raw); else drawSaveHub({ bad: true });
};
/* little round faces: big with names in the preview, small and overlapping in the history */
const faces = (dolls, max, pfx, small) => `<div class="faces${small ? ' small' : ''}">${dolls.slice(0, max).map((d, i) => `<span class="face">${headPic(fixLook(clone(d)), pfx + i)}${small ? '' : `<b>${esc(String(d.name || tx('Doll')))}</b>`}</span>`).join('')}${dolls.length > max && !small ? `<span class="more">+${dolls.length - max}</span>` : ''}</div>`;
let pending = null;
const drawPreview = raw => {
  pending = raw;
  const t = s => esc(tx(s));
  openModal(tx('Open dolls'), `<div class="bk"><p class="note" style="margin-top:0">${fx('fileHas', describeSave(raw))}${raw.savedAt ? ' ' + esc(fx('savedOn', fmtTime(raw.savedAt))) : ''}</p>
${faces(raw.dolls, 12, nid('pv'))}
<div class="actions"><button class="btn" data-act="imp-add">${t('Add to my dolls')}</button><button class="btn alt" data-act="imp-replace">${t('Replace my dolls')}</button></div>
<p class="note small">${t('REPLACE_NOTE')}</p>
<div class="actions"><button class="chip" data-act="imp-cancel">${t('Cancel')}</button></div></div>`);
};
const classicBlock = c => `<h3>${esc(tx('Dolls from the classic version'))}</h3><p class="note">${describeSave(c)}. ${esc(tx(state.importedClassic ? 'They were brought back already; you can bring them back again.' : 'Bring them into this game; their outfits are matched to the closest hand-drawn clothes.'))}</p><div class="actions"><button class="btn alt" data-act="classic-in">${esc(tx('Bring them back'))}</button></div>`;
const drawSaveHub = (o = {}) => {
  const t = s => esc(tx(s)), c = classicSave(), fileAt = +ls.get(FILE_SAVED_KEY) || 0;
  const msg = o.msg ? `<p class="ok">${o.msg}${o.undo && undoData ? ` <button class="chip" data-act="bk-undo">${t('Undo')}</button>` : ''}</p>` : o.bad ? `<p class="bad">${t('BAD_FILE')}</p>` : '';
  openModal(tx('Save & load'), `<div class="bk">${msg}
<div class="savedbox"><i aria-hidden="true">✓</i><span><b>${t('AUTO_TITLE')}</b><small>${esc(fx('autoSub', ago(lastSavedAt || Date.now())))}</small></span></div>
<h3>${t('Keep a copy')}</h3>
<p class="note">${t('KEEP_NOTE')}</p>
<div class="actions"><button class="btn" data-act="bk-save">${t('Save to a file')}</button></div>
<p class="note small">${fileAt ? esc(fx('lastCopy', ago(fileAt))) : t('No copy saved yet.')}</p>
<h3>${t('Open dolls')}</h3>
<p class="note">${t('OPEN_NOTE')}${matchMedia('(pointer: coarse)').matches ? '' : ' ' + t('You can also drop the file here.')}</p>
<div class="actions"><label class="btn" for="bk-filein">${t('Open a file')}</label><input type="file" id="bk-filein" accept=".txt,.json,text/plain,application/json" hidden></div>
<details class="more"${o.code ? ' open' : ''}><summary>${t('Use a code instead')}</summary>
<p class="note">${t('CODE_NOTE')}</p>
<div class="actions"><button class="btn alt" data-act="bk-copy">${t('Copy my code')}</button></div>
<textarea id="bk-out" readonly hidden aria-label="${t('Copy my code')}"></textarea>
<textarea id="bk-in" placeholder="${t('Paste a code here')}" aria-label="${t('Code to open')}"></textarea>
</details>
${c && !state.importedClassic ? classicBlock(c) : ''}
<details class="more" id="bk-history"><summary>${t('Go back in time')}</summary><p class="note">${t('HISTORY_NOTE')}</p><div id="bk-list"></div>${c && state.importedClassic ? classicBlock(c) : ''}</details>
</div>`);
};
/* the history is drawn only when opened: each version shows its first faces */
const drawHistory = () => {
  const box = $('bk-list'); if (!box || box.dataset.done) return;
  box.dataset.done = '1';
  const list = readBackups();
  box.innerHTML = list.length ? list.map((b, i) => `<div class="bkrow" title="${describeSave(b.data)}">${faces(b.data.dolls, 3, 'hb' + i + '_', true)}<span><b>${esc(ago(b.t))}</b><small>${esc(reasonText(b.reason))} · ${esc(fx('countOnly', b.data.dolls.length, (b.data.looks || []).length))}</small></span><button class="chip" data-act="bk-auto" data-v="${i}">${esc(tx('Bring back'))}</button></div>`).join('') : `<p class="note">${esc(tx('None yet. They appear as you play.'))}</p>`;
};

/* ---- dolls from the classic (code-drawn) version, converted to the hand-drawn game ---- */
const classicSave = () => { const s = parse(ls.get(CLASSIC_KEY)); return validSave(s) ? s : null; };
const loadScript = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
const classicCatalog = async () => { if (!Z.ITEMS) { try { await loadScript('js/clothes.js?v=4'); await loadScript('js/accessories.js?v=4'); } catch (e) { /* matched by colour alone */ } } return Z.ITEMS || null; };
const rgb = h => { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, ch => ch + ch); const n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const dist = (a, b) => { const x = rgb(a), y = rgb(b); return 0.3 * (x[0] - y[0]) ** 2 + 0.59 * (x[1] - y[1]) ** 2 + 0.11 * (x[2] - y[2]) ** 2; };
const nearest = (list, hex, get) => list.reduce((best, it) => dist(get(it), hex) < dist(get(best), hex) ? it : best);
const HAIR_MAP = { long: '8', waves: '6', bangs: '8', curtain: '6', bob: '1', lob: '4', pixie: '3', pony: '10', pigtails: '9', bun: '5', spacebuns: '5', halfup: '6', braid: '9', twinbraids: '9', afro: '7', curls: '7', boxbraids: '8', sidesweep: '4', short: '3' };
const HAIR_HEX = { '': '#8b6a4c', dark: '#5a4030', black: '#2a2224', blonde: '#e7c87a', platinum: '#efe6d0', auburn: '#a8502c', copper: '#d0703a', pink: '#f0a0c8', lavender: '#c0a8f0', blue: '#6a9ae0' };
const LIP_HEX = { '': '#c8505e', pink: '#f06aa0', coral: '#ff6f61', berry: '#9c2a5a', plum: '#6d2d6b', nude: '#d98f84' };
const CLASSIC_CATS = { top: 'top', bottom: 'bottom', dress: 'dress', pjs: 'dress', outer: 'jacket', shoes: 'shoes', legwear: 'socks', bag: 'bag' };
const convertClassic = (c, ITEMS) => {
  const S = c.slots || {}, f = c.face || {}, hr = c.hair || {};
  const lk = LOOK({ name: c.name || 'Doll' });
  lk.skin = nearest(ART.skins, c.skin || '#f1c09e', s => s.avg).id;
  lk.hair = { id: HAIR_MAP[hr.style] || '6', tint: nearest(HAIR.map(h => h.id), hr.color || '#3d2418', id => HAIR_HEX[id]) };
  if (hr.style === 'bangs' || hr.style === 'bob') lk.bangs = { id: '5' };
  lk.face = Object.assign(lk.face, f, { eyes: c.eyes || lk.face.eyes });
  lk.fp = Object.assign(clone(FP_DEFAULT), {
    eye: nearest(EYE_COLS, c.eyes || '#6b3e26', e => e.hex).id,
    lip: nearest(LIP_TINTS.map(t => t.id), f.lip || '#d0516d', id => LIP_HEX[id]),
    eyes: f.expr === 'wink' ? '4' : f.expr === 'happy' ? '2' : '1',
    mouth: { grin: '4', happy: '4', pout: '6', wow: '7', calm: '1' }[f.expr] || '2',
    decor: [...(f.blush ? ['1'] : []), ...(f.freckles ? ['7'] : [])]
  });
  lk.scene = Z.SCENE_BY[c.scene] ? c.scene : 'boutique';
  const colourOf = slot => {
    const s = S[slot]; if (!s || !s.id) return null;
    const it = ITEMS && ITEMS[slot] && ITEMS[slot].find(i => i.id === s.id);
    if (it && it.mermaid) return null;
    return s.c || (it && it.c) || '#d9a0b8';
  };
  Object.entries(CLASSIC_CATS).forEach(([slot, cat]) => { const col = colourOf(slot); if (col && !lk[cat].id) lk[cat] = { id: nearest(C[cat].items, col, i => i.avg).id, tint: '' }; });
  if (lk.dress.id) { lk.top = blank(); lk.bottom = blank(); }
  if (S.tail && S.tail.id) { lk.mer = { id: 'classic', c: S.tail.c || '#0f9d6e', top: null, tc: '#ffd1e6', p: 'scales' }; lk.bottom = blank(); lk.dress = blank(); }
  const topIt = S.top && S.top.id && ITEMS && ITEMS.top && ITEMS.top.find(i => i.id === S.top.id);
  if (topIt && topIt.mermaid) { lk.mer.top = S.top.id === 'scaletop' ? 'scales' : S.top.id === 'pearltop' ? 'pearls' : 'shells'; lk.mer.tc = S.top.c || topIt.c; }
  const acc = [];
  if (S.earrings && S.earrings.id) acc.push(S.earrings.id === 'pearls' ? 'c5' : 'c3');
  if (S.necklace && S.necklace.id) acc.push(S.necklace.id === 'pearls' ? 'c6' : 'c8');
  lk.acc = { ids: acc };
  const hat = S.hat && S.hat.id;
  lk.head = { id: hat === 'tiara' ? 'f18' : (hat === 'crown' || hat === 'shellcrown') ? 'f19' : (S.glasses && S.glasses.id) ? 'f15' : null };
  const w = (S.wings && S.wings.id) || (S.extra && ['fairywings', 'angelwings', 'butterfly'].includes(S.extra.id) ? S.extra.id : null);
  if (w) lk.wings = { id: w === 'butterfly' ? 'w2' : w === 'angelwings' ? 'w3' : 'w1', tint: '' };
  lk.fromClassic = true;
  return fixLook(lk);
};
const isUntouchedDefault = d => DEFAULTS().some(x => x.name === d.name && JSON.stringify(fixLook(clone(x))) === JSON.stringify(d));
const bringBackClassic = async () => {
  const c = classicSave(); if (!c) return null;
  remember('Before bringing back the classic dolls');
  const ITEMS = await classicCatalog();
  const conv = c.dolls.map(d => convertClassic(d, ITEMS));
  const looks = (Array.isArray(c.looks) ? c.looks : []).filter(l => l && l.look).map(l => ({ look: convertClassic(l.look, ITEMS), t: l.t || Date.now() }));
  const all = [...conv, ...state.dolls.filter(d => !isUntouchedDefault(d))];
  const extra = all.slice(MAX_DOLLS);
  state.dolls = all.slice(0, MAX_DOLLS); state.cur = 0;
  /* dolls that do not fit (MAX_DOLLS at most) are kept as saved looks, so nothing is lost */
  state.looks = [...extra.map(l => ({ look: l, t: Date.now() })), ...looks, ...state.looks].slice(0, MAX_LOOKS);
  state.importedClassic = true; state.classicAsked = true;
  hist.length = 0; fut.length = 0;
  save('After bringing back the classic dolls'); drawAll();
  return { dolls: conv.length, extra: extra.length, looks: looks.length };
};
const askClassic = () => {
  const c = classicSave();
  if (!c || state.importedClassic || state.classicAsked) return;
  openModal(tx('Your dolls are safe'), `<p style="margin-top:0">${fx('foundClassic', describeSave(c))}</p><p class="note">${tx('CLASSIC_ASK')}</p><div class="actions"><button class="btn" data-act="classic-in">${esc(tx('Bring them back'))}</button><button class="btn alt" data-act="classic-skip">${esc(tx('Not now'))}</button></div>`);
};

/* ---- wiring ---- */
const start = async data => {
  if (validSave(data)) state = migrate(data);
  else {
    const got = await loadSave();
    if (got) {
      state = migrate(got.raw);
      /* keep an untouched copy of anything that came from an older save before upgrading it */
      if (got.src !== 'main' && got.src !== 'idb' || (got.raw.version || 1) < SAVE_VERSION) addBackup(got.src === 'backup' ? 'Recovered from a backup' : 'Before the update', got.raw);
    } else state = { dolls: DEFAULTS(), cur: 0, looks: [] };
  }
  state.looks = state.looks || [];
  save();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not supported */ }
  addEventListener('pagehide', () => save());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); });
  applyLang();
  drawAll();
  showCurrentAvatar();
  askClassic();
  $('lang').addEventListener('click', () => setLang(lang === 'tr' ? 'en' : 'tr'));
  $('pane').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); });
  $('pane').addEventListener('change', e => { if (e.target.id === 'doll-name') { const v = e.target.value.trim().slice(0, 16); if (v && v !== cur().name) change(lk => { lk.name = v; }, { dolls: true, spark: false }); } });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab; $('pane').scrollTop = 0;
    document.querySelectorAll('.tab').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === tab));
    drawPane(); b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  });
  $('tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex(t => t.id === tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    $('tab-' + n.id).click(); $('tab-' + n.id).focus();
  });
  $('dolls').addEventListener('click', e => { const b = e.target.closest('[data-doll]'); if (b) switchDoll(+b.dataset.doll); else if (e.target.closest('#adddoll')) addDoll(); });
  $('undo').addEventListener('click', () => restore(hist, fut));
  $('redo').addEventListener('click', () => restore(fut, hist));
  $('shuffle').addEventListener('click', () => change(surpriseOutfit, { dolls: true }));
  $('looks').addEventListener('click', () => drawLooks());
  $('savebtn').addEventListener('click', () => drawSaveHub());
  $('photo').addEventListener('click', photo);
  $('show').addEventListener('click', () => { $('app').classList.add('showing'); sparkle(300); $('exitshow').focus(); });
  $('exitshow').addEventListener('click', () => $('app').classList.remove('showing'));
  $('mclose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) return closeModal();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = +b.dataset.v;
    if (a === 'close') closeModal();
    if (a === 'open-backups') drawSaveHub();
    if (a === 'savelook') saveLook();
    if (a === 'lookdoll') lookToDoll(v);
    if (a === 'dellook') { addBackup('Before deleting a saved look'); state.looks.splice(v, 1); save(); drawLooks(); }
    if (a === 'bk-save') saveFile().then(r => {
      if (r === 'ok') { ls.set(FILE_SAVED_KEY, String(Date.now())); drawSaveHub({ msg: esc(tx('FILE_SAVED')) }); }
      if (r === 'fail') { drawSaveHub({ code: true }); copyText(backupCode(), $('bk-out')); }
    });
    if (a === 'bk-copy') copyText(backupCode(), $('bk-out')).then(ok => { if (ok) b.textContent = tx('Copied! Keep it somewhere safe'); });
    if (a === 'imp-add' && pending) { const r = addDolls(pending); pending = null; drawSaveHub({ msg: fx('addedDolls', r.n, r.names, r.extra, r.looks, MAX_DOLLS), undo: !!(r.n || r.extra || r.looks) }); }
    if (a === 'imp-replace' && pending) { const raw = pending; pending = null; useSave(raw, 'Before replacing dolls from a file'); drawSaveHub({ msg: fx('restored', describeSave(raw)), undo: true }); }
    if (a === 'imp-cancel') { pending = null; drawSaveHub(); }
    if (a === 'bk-undo') { undoLast(); drawSaveHub({ msg: esc(tx('UNDONE')) }); }
    if (a === 'bk-auto') { const bk = readBackups()[v]; if (bk) { useSave(bk.data, 'Before restoring an automatic backup'); drawSaveHub({ msg: fx('restoredFrom', esc(ago(bk.t))), undo: true }); } }
    if (a === 'classic-in') bringBackClassic().then(r => { if (r) drawSaveHub({ msg: fx('welcomeBack', r.dolls, r.extra, MAX_DOLLS), undo: true }); });
    if (a === 'classic-skip') { state.classicAsked = true; save(); closeModal(); }
    if (a === 'wear' && state.looks[v]) { const L = clone(state.looks[v].look); change(lk => { const name = lk.name; Object.assign(lk, L, { name }); fixLook(lk); }, { dolls: true }); closeModal(); }
  });
  modal.addEventListener('change', e => { if (e.target.id === 'bk-filein' && e.target.files[0]) openFile(e.target.files[0]); });
  /* a pasted code opens at once; there is no button to press */
  modal.addEventListener('input', e => {
    if (e.target.id !== 'bk-in') return;
    const raw = readCode(e.target.value);
    if (raw) drawPreview(raw);
    else if (e.target.value.trim().length > 30) { e.target.setCustomValidity(tx('BAD_FILE')); e.target.reportValidity(); }
    else e.target.setCustomValidity('');
  });
  modal.addEventListener('toggle', e => { if (e.target.id === 'bk-history' && e.target.open) drawHistory(); }, true);
  /* a save file dropped anywhere on the game, or a code pasted anywhere, opens too */
  addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) { e.preventDefault(); openFile(f); } });
  document.addEventListener('paste', e => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const txt = e.clipboardData && e.clipboardData.getData('text');
    const raw = txt && txt.includes('ZEYSEZHAL-SAVE') ? readCode(txt) : null;
    if (raw) { e.preventDefault(); drawPreview(raw); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('app').classList.contains('showing')) $('app').classList.remove('showing');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.closest('input')) { e.preventDefault(); e.shiftKey ? restore(fut, hist) : restore(hist, fut); }
  });
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => state); } catch (e) { /* not hosted with hot reload */ }
};
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
