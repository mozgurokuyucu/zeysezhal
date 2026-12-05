/* zeysezhal: dresses the hand-drawn DOLL-pack doll by stacking image layers */
{
'use strict';
const Z = window.Z, ART = window.ART;
const $ = id => document.getElementById(id);
const esc = Z.esc;
const KEY = 'zeysezhal.pack.v1';
const W = ART.w, H = ART.h, U = W / 400; /* U: one unit of the original 400-wide layout */
const C = ART.cats;
C.under.recolor = false; /* the basics are baked into the body pictures */
const MAX_DOLLS = 6;
const pick = a => a[Math.floor(Math.random() * a.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const scene = (id, pfx) => (Z.SCENE_BY[id] || Z.SCENES[0]).draw(pfx);
let uid = 0;
const nid = p => `${p}${(++uid).toString(36)}`;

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

/* ---- mermaid tails and tops, drawn in the pack's style over the doll (600 x 900 layout) ---- */
const INK = '#2b1d1d';
const TAIL = [[418, 75], [470, 78], [520, 71], [580, 58], [640, 46], [700, 36], [742, 28], [766, 24]];
const FINS = {
  classic: [[0, -8], [-30, -6], [-50, 20], [-78, 60], [-104, 112, 'c'], [-80, 104], [-56, 116], [-30, 104], [0, 92, 'c']],
  flowy: [[0, -8], [-30, -6], [-56, 24], [-92, 66], [-128, 124, 'c'], [-100, 112], [-74, 128], [-46, 112], [-22, 124], [0, 106, 'c']],
  ruffle: [[0, -8], [-30, -6], [-50, 20], [-76, 58], [-100, 108, 'c'], [-88, 102], [-82, 118, 'c'], [-68, 106], [-60, 122, 'c'], [-46, 108], [-36, 120, 'c'], [-22, 106], [0, 96, 'c']],
  split: [[0, -8], [-30, -6], [-52, 16], [-92, 42], [-124, 52, 'c'], [-96, 76], [-62, 92], [-26, 96], [0, 86, 'c']]
};
const MERMAIDS = [
  { id: 'classic', name: 'Emerald tail', fin: 'classic' },
  { id: 'flowy', name: 'Flowing fin', fin: 'flowy' },
  { id: 'ruffle', name: 'Frilly fin', fin: 'ruffle' },
  { id: 'split', name: 'Wide fin', fin: 'split', side: true }
];
const MER_TOPS = [{ id: 'shells', name: 'Seashell top' }, { id: 'scales', name: 'Scale bandeau' }, { id: 'pearls', name: 'Pearl top' }];
const half = pts => pts.concat(pts.slice(1, -1).reverse().map(p => [600 - p[0], p[1], p[2]].filter(v => v !== undefined)));
const tailSVG = (m, pid) => {
  const c = m.c || '#0f9d6e', fin = Z.shade(c, 0.22), dk = Z.shade(c, -0.35), lt = Z.shade(c, 0.45);
  const body = [[300, 414], ...TAIL.map(([y, hw]) => [300 - hw, y]), [300 - 30, 790], [300, 796]];
  const f = FINS[(MERMAIDS.find(x => x.id === m.id) || MERMAIDS[0]).fin].map(([dx, dy, k]) => [300 + dx, 760 + dy, k].filter(v => v !== undefined));
  const bodyD = Z.path(half(body)), finD = Z.path(half(f));
  let rays = '';
  f.slice(3, -1).forEach((p, i) => { if (i % 2 === 0) rays += `M${291},${770}L${(p[0] + (300 - p[0]) * 0.12).toFixed(1)},${(p[1] - 6).toFixed(1)}M${309},${770}L${(600 - p[0] - (300 - p[0]) * 0.12).toFixed(1)},${(p[1] - 6).toFixed(1)}`; });
  const pat = Z.PAT.scales.make(pid, dk).replace('width="12" height="10"', 'width="18" height="15"').replace(/a6,6 0 0,1 12,0/g, 'a9,9 0 0,1 18,0').replace('M0,10', 'M0,15').replace('M-6,5', 'M-9,7.5').replace('M6,5', 'M9,7.5');
  const side = (MERMAIDS.find(x => x.id === m.id) || {}).side ? `<path d="M231,548 C200,556 186,594 196,628 C210,606 222,596 236,592Z" fill="${fin}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M369,548 C400,556 414,594 404,628 C390,606 378,596 364,592Z" fill="${fin}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` : '';
  return `<svg viewBox="0 0 600 900" aria-hidden="true"><defs>${pat}<clipPath id="${pid}c"><path d="${bodyD}"/></clipPath></defs>
${side}<path d="${finD}" fill="${fin}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="${rays}" stroke="${Z.shade(fin, -0.3)}" stroke-width="1.6" fill="none" opacity=".8"/>
<path d="${bodyD}" fill="${c}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
<g clip-path="url(#${pid}c)"><rect width="600" height="900" fill="url(#${pid})" opacity=".55"/><path d="M332,420 C350,520 338,640 312,790 L380,790 L380,420Z" fill="${dk}" opacity=".25"/><path d="M262,430 C252,520 262,640 288,780" stroke="${lt}" stroke-width="7" fill="none" opacity=".45" stroke-linecap="round"/></g>
<path d="M226,420 Q262,436 300,432 Q338,436 374,420" fill="none" stroke="${INK}" stroke-width="2.2"/></svg>`;
};
const merTopSVG = (id, c, pid) => {
  const dk = Z.shade(c, -0.3), lt = Z.shade(c, 0.5);
  const shell = (cx, cy, rot) => `<g transform="rotate(${rot} ${cx} ${cy})"><path d="M${cx - 28},${cy + 6} Q${cx},${cy - 38} ${cx + 28},${cy + 6} L${cx + 6},${cy + 24} L${cx - 6},${cy + 24}Z" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${cx},${cy + 22}L${cx - 18},${cy - 6}M${cx},${cy + 22}L${cx - 7},${cy - 14}M${cx},${cy + 22}L${cx + 7},${cy - 14}M${cx},${cy + 22}L${cx + 18},${cy - 6}" stroke="${dk}" stroke-width="1.6" fill="none"/><path d="M${cx - 16},${cy - 4} Q${cx - 6},${cy - 20} ${cx + 6},${cy - 18}" stroke="${lt}" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
  const pearls = (pts, r = 4.4) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf2" stroke="${INK}" stroke-width="1.4"/>`).join('');
  let m = '';
  if (id === 'shells') m = `<path d="M262,330 L286,262 M338,330 L314,262" stroke="${INK}" stroke-width="4" fill="none"/><path d="M262,330 L286,262 M338,330 L314,262" stroke="${c}" stroke-width="2" fill="none"/>${shell(272, 340, -8)}${shell(328, 340, 8)}${pearls([[300, 346]], 5)}`;
  if (id === 'scales') {
    const pat = Z.PAT.scales.make(pid, dk).replace('width="12" height="10"', 'width="15" height="12.5"').replace(/a6,6 0 0,1 12,0/g, 'a7.5,7.5 0 0,1 15,0').replace('M0,10', 'M0,12.5').replace('M-6,5', 'M-7.5,6.25').replace('M6,5', 'M7.5,6.25');
    const band = 'M242,322 Q270,304 300,322 Q330,304 358,322 L356,372 Q300,382 244,372Z';
    m = `<defs>${pat}</defs><path d="${band}" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="${band}" fill="url(#${pid})" opacity=".6"/>${pearls([[250, 318], [264, 312], [278, 312], [292, 318], [308, 318], [322, 312], [336, 312], [350, 318]], 3.6)}`;
  }
  if (id === 'pearls') {
    const band = 'M244,322 Q272,306 300,320 Q328,306 356,322 L354,366 Q300,374 246,366Z';
    let strands = '';
    for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([246 + 108 * t, 372 + k * 14 + Math.sin(t * Math.PI) * (16 + k * 10)]); } strands += pearls(pts, 3.4); }
    m = `<path d="${band}" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M262,326 L286,262 M338,326 L314,262" stroke="${INK}" stroke-width="3.4"/>${strands}`;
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
  acc: { ids: [] }, head: { id: null }, wings: blank(), tail: blank(), ears: blank(), under: { id: 'bra', tint: '' },
  mer: { id: null, c: '#0f9d6e', top: null, tc: '#ffd1e6' },
  face: { expr: 'smile', eyes: '#6b3e26', lip: '#f06aa0', shadow: null, blush: '#ff7aa8', freckles: false, mole: false }, scene: 'boutique',
  fp: clone(FP_DEFAULT)
}, o);
const DEFAULTS = () => [
  LOOK({ name: 'Zey', skin: 'b', hair: { id: '8', tint: 'dark' }, dress: { id: 'c5', tint: '' }, shoes: { id: 'c1', tint: '' }, acc: { ids: ['c6', 'c7'] }, face: { expr: 'smile', eyes: '#8d7a3b', lip: '#f06aa0', shadow: '#ff8cc6', blush: '#ff7aa8', mole: true }, scene: 'boutique',
    fp: { on: true, eyes: '1', pupil: '2', eye: 'hazel', lash: '6', brow: '2', nose: '1', mouth: '4', lip: 'pink', decor: ['1', '4'], ears: '1' } }),
  LOOK({ name: 'Sez', skin: 'q', hair: { id: '7', tint: 'black' }, top: { id: 'f19', tint: '' }, bottom: { id: 'c5', tint: '' }, shoes: { id: 'c4', tint: '' }, acc: { ids: ['c3', 'c4'] }, face: { expr: 'grin', eyes: '#3a2418', lip: '#d0516d', shadow: '#e0b84f', blush: '#e0607a' }, scene: 'city',
    fp: { on: true, eyes: '1', pupil: '4', eye: 'brown', lash: '1', brow: '5', nose: '3', mouth: '2', lip: 'berry', decor: ['2'], ears: '1' } }),
  LOOK({ name: 'Hal', skin: 'a', hair: { id: '1', tint: 'auburn' }, bangs: { id: '5' }, dress: { id: 'c10', tint: '' }, socks: { id: 'f5', tint: '' }, shoes: { id: 'c2', tint: '' }, face: { expr: 'smile', eyes: '#3f9b5a', lip: '#d0516d', shadow: null, blush: '#ff9d7a', freckles: true }, scene: 'garden',
    fp: { on: true, eyes: '1', pupil: '1', eye: 'green', lash: '3', brow: '7', nose: '2', mouth: '5', lip: '', decor: ['7', '1'], ears: '1' } })
];
const NEW_NAMES = ['Lina', 'Mira', 'Ada', 'Nova', 'Ela', 'Defne', 'Ruby', 'Iris'];
const fixLook = lk => {
  const d = LOOK({});
  Object.keys(d).forEach(k => { if (lk[k] == null) lk[k] = clone(d[k]); else if (typeof d[k] === 'object' && !Array.isArray(d[k])) lk[k] = Object.assign(clone(d[k]), lk[k]); });
  if (!ART.skins.some(s => s.id === lk.skin)) lk.skin = 'b';
  if (!C.under.items.some(i => i.id === lk.under.id)) lk.under = { id: 'bra', tint: '' };
  if (!C.hair.items.some(i => i.id === lk.hair.id)) lk.hair.id = '6';
  if (!Z.SCENE_BY[lk.scene]) lk.scene = 'boutique';
  lk.name = String(lk.name || 'Doll').slice(0, 16);
  return lk;
};
let state;
const hist = [], fut = [];
let tab = 'dress';
const cur = () => state.dolls[state.cur];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ } };
const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.dolls) && s.dolls.length) { s.dolls.forEach(fixLook); s.cur = Z.clamp(s.cur | 0, 0, s.dolls.length - 1); s.looks = Array.isArray(s.looks) ? s.looks : []; return s; } } catch (e) { /* ignore */ } return null; };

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
  add('hair', lk.hair, 'back', HAIR);
  /* the body pictures have the basics baked in, so the doll is never drawn without them;
     under a mermaid top (an instant drawing) the version with only the bottom half is used */
  const skin = ART.skins.find(s => s.id === lk.skin) || ART.skins[0];
  const merTop = lk.mer.top && !lk.dress.id;
  L.push({ src: `assets/body/${skin.id}_${lk.under.id}${merTop ? '_b' : ''}.webp`, clip: mer ? LEG_CUT : '' });
  if (!mer) { add('socks', lk.socks); add('shoes', lk.shoes); }
  if (lk.dress.id) add('dress', lk.dress);
  else { if (mer) L.push({ svg: tailSVG(lk.mer, pid + 't') }); else add('bottom', lk.bottom); add('top', lk.top); }
  if (lk.mer.top && !lk.dress.id) L.push({ svg: merTopSVG(lk.mer.top, lk.mer.tc, pid + 'm') });
  add('jacket', lk.jacket);
  (lk.acc.ids || []).forEach(id => { const it = item('acc', id); if (it) L.push({ src: it.src }); });
  if (lk.fp.on) { const ear = fpFind('ears', lk.fp.ears); if (ear) L.push({ src: ear.src }); fpLayers(lk, L); }
  else L.push({ svg: faceMarkup(lk) });
  add('hair', lk.hair, 'src', HAIR);
  const fringe = item('bangs', lk.bangs.id);
  if (fringe) L.push({ src: fringe.src, f: tintF(HAIR, lk.hair.tint) });
  add('head', lk.head); add('ears', lk.ears);
  return L;
};
const layerHTML = L => L.map(l => l.svg ? l.svg : `<img src="${l.src}" alt="" decoding="async" style="${l.f ? `filter:${l.f};` : ''}${l.clip ? `clip-path:${l.clip};` : ''}">`).join('');

/* a crop of a layer stack (thumbnails, avatars, saved looks), positioned with percentages */
const cropStyle = ([x, y, w, h]) => `width:${(W / w * 100).toFixed(2)}%;height:${(H / h * 100).toFixed(2)}%;left:${(-x / w * 100).toFixed(2)}%;top:${(-y / h * 100).toFixed(2)}%`;
const cropBox = (inner, crop) => `<div class="th" style="aspect-ratio:${crop[2]}/${crop[3]}"><div class="stack" style="position:absolute;${cropStyle(crop)}">${inner}</div></div>`;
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
  $('doll').setAttribute('aria-label', `${lk.name}, dressed up`);
};
const drawDolls = () => {
  $('dolls').innerHTML = state.dolls.map((d, i) => `<button class="av" role="tab" data-doll="${i}" aria-selected="${i === state.cur}" aria-label="${esc(d.name)}">${headPic(d, 'av' + i)}</button>`).join('') +
    (state.dolls.length < MAX_DOLLS ? '<button class="av add" id="adddoll" aria-label="Add a doll">+</button>' : '');
};
const tools = () => { $('undo').disabled = !hist.length; $('redo').disabled = !fut.length; };
const sparkle = (y = 450) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = Z.rng(Date.now() % 100000);
  let m = '';
  for (let i = 0; i < 7; i++) { const x = 300 + (r() - 0.5) * 300, yy = y + (r() - 0.5) * 200, s = 10 + r() * 12; m += `<path class="tw" style="animation-delay:${(i * 0.05).toFixed(2)}s" d="${Z.star(x, yy, s, s * 0.32, 4)}" fill="${i % 2 ? '#ffd23f' : '#ffffff'}" stroke="#e5307f" stroke-width="1.4"/>`; }
  $('sparkle').innerHTML = m;
};
const AT = { top: 330, bottom: 560, dress: 450, jacket: 350, shoes: 820, socks: 700, acc: 300, head: 140, wings: 340, tail: 600, ears: 120, under: 380, hair: 160, face: 170, mer: 600, skin: 450 };

/* ---- changes, undo, redo ---- */
const snap = () => JSON.stringify({ dolls: state.dolls, cur: state.cur });
const change = (fn, o = {}) => {
  hist.push(snap()); if (hist.length > 80) hist.shift(); fut.length = 0;
  fn(cur());
  save(); drawDoll(); if (o.pane !== false) drawPane(); if (o.dolls) drawDolls();
  if (o.spark !== false) sparkle(o.at);
  tools();
};
const restore = (from, to) => {
  if (!from.length) return;
  to.push(snap());
  const s = JSON.parse(from.pop());
  state.dolls = s.dolls.map(fixLook); state.cur = s.cur;
  save(); drawAll();
};

/* ---- the drawer ---- */
const TABS = [
  { id: 'skin', label: 'Doll' }, { id: 'hair', label: 'Hair', cat: 'hair' }, { id: 'face', label: 'Face' },
  { id: 'dress', label: 'Dresses', cat: 'dress' }, { id: 'top', label: 'Tops', cat: 'top' }, { id: 'bottom', label: 'Bottoms', cat: 'bottom' },
  { id: 'mer', label: 'Mermaid' }, { id: 'jacket', label: 'Jackets', cat: 'jacket' }, { id: 'shoes', label: 'Shoes', cat: 'shoes' },
  { id: 'socks', label: 'Socks', cat: 'socks' }, { id: 'acc', label: 'Jewelry', cat: 'acc', multi: true }, { id: 'head', label: 'Head', cat: 'head' },
  { id: 'wings', label: 'Wings', cat: 'wings' }, { id: 'tail', label: 'Tails', cat: 'tail' }, { id: 'ears', label: 'Ears', cat: 'ears' },
  { id: 'under', label: 'Basics', cat: 'under' }, { id: 'scene', label: 'Scenes' }
];
const NONE_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="#e5307f" stroke-width="3"/><path d="M9.5 30.5l21-21" stroke="#e5307f" stroke-width="3"/></svg>';
const sec = (title, body, o = {}) => `<div class="sec${o.sticky ? ' sticky' : ''}">${title ? `<h3>${title}${o.small ? `<small>${esc(o.small)}</small>` : ''}</h3>` : ''}${body}</div>`;
const swatch = (act, k, list, value, o = {}) => `<div class="row${o.wrap ? ' wrap' : ''}" role="group" aria-label="${esc(o.label || 'Colours')}">${o.none ? `<button class="sw none" data-act="${act}" data-k="${k}" data-v="" aria-pressed="${!value}" aria-label="None"></button>` : ''}${list.map(([c, n]) => `<button class="sw" style="--c:${c}" data-act="${act}" data-k="${k}" data-v="${c}" aria-pressed="${(value || '').toLowerCase() === c}" aria-label="${esc(n)}" title="${esc(n)}"></button>`).join('')}</div>`;
const tintRow = (key, list, current, avg) => `<div class="row" role="group" aria-label="Colour">${list.map(t => `<button class="tint" data-act="tint" data-k="${key}" data-v="${t.id}" aria-pressed="${(current || '') === t.id}" aria-label="${esc(t.name)}" title="${esc(t.name)}" style="background:${avg};${t.f ? `filter:${t.f}` : ''}"></button>`).join('')}</div>`;
const MER_CROP = [140 * U, 260 * U, 120 * U, 340 * U];
const merThumb = (lk, id) => { const l2 = clone(lk); l2.mer.id = id; l2.mer.top = null; l2.dress.id = null; return cropBox(`<img class="g" src="assets/ghost.webp" alt="" style="clip-path:${LEG_CUT}">${tailSVG(l2.mer, nid('mt'))}`, MER_CROP); };
const merTopThumb = (lk, id) => cropBox(`<img class="g" src="assets/ghost.webp" alt="">${merTopSVG(id, lk.mer.tc, nid('mp'))}`, [150 * U, 150 * U, 100 * U, 120 * U]);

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
  $('tabs').innerHTML = TABS.map(t => `<button class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${t.id === tab}">${tabIcons[t.id]}<span>${t.label}</span></button>`).join('');
};
const grid = (cat, key, o = {}) => {
  const c = C[cat], lk = cur(), st = lk[key];
  const sel = id => o.multi ? (st.ids || []).includes(id) : st.id === id;
  const tiles = c.items.map(it => `<button class="tile" data-act="${o.multi ? 'multi' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="${it.id}" aria-pressed="${sel(it.id)}">${thumb(it.src, c.crop, o.multi ? '' : o.hair ? tintF(HAIR, lk.hair.tint) : tintF(TINTS, st.tint), true, it.back)}<span>${esc(it.name)}</span></button>`).join('');
  const none = c.optional !== false ? `<button class="tile none" data-act="${o.multi ? 'clear' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="" aria-pressed="${o.multi ? !(st.ids || []).length : !st.id}">${NONE_SVG}<span>None</span></button>` : '';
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
  const none = o.none ? `<button class="tile none" data-act="${multi ? 'fpclear' : 'fp'}" data-k="${field}" data-v="" aria-pressed="${multi ? !lk.fp.decor.length : !lk.fp[field]}">${NONE_SVG}<span>None</span></button>` : '';
  return `<div class="grid">${none}${items.map(it => `<button class="tile sq" data-act="${multi ? 'fpmulti' : 'fp'}" data-k="${field}" data-v="${it.id}" aria-pressed="${sel(it.id)}">${fpTile(lk, field, it.id, key === 'ears' ? EAR_TILE : FACE_TILE)}<span>${esc(it.name)}</span></button>`).join('')}</div>`;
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
    h += sec('Dolls', `<div class="dollcards">${state.dolls.map((d, i) => `<button class="dc" data-act="doll" data-v="${i}" aria-pressed="${i === state.cur}">${headPic(d, 'dc' + i)}<span>${esc(d.name)}</span></button>`).join('')}${state.dolls.length < MAX_DOLLS ? '<button class="dc add" data-act="adddoll"><b>+</b><span>New doll</span></button>' : ''}</div>`);
    h += sec('', `<div class="field"><label for="doll-name">Name</label><input id="doll-name" maxlength="16" value="${esc(lk.name)}" autocomplete="off"></div>`);
    h += sec('Skin', `<div class="row wrap">${ART.skins.map(s => `<button class="sw" style="--c:${s.avg}" data-act="skin" data-v="${s.id}" aria-pressed="${lk.skin === s.id}" aria-label="${esc(s.name)}" title="${esc(s.name)}"></button>`).join('')}</div>`);
    h += sec('', `<div class="row wrap"><button class="chip" data-act="fresh">Start a fresh outfit</button>${state.dolls.length > 1 ? `<button class="chip danger" data-act="remove">Remove ${esc(lk.name)}</button>` : ''}</div><p class="note">Every doll keeps her own outfit. Your dolls and looks are saved on this device.</p><p class="credit">Doll, clothes and face art: DOLL packs by Maelle Marylloup (maellemarylloup.itch.io). Mermaid tails, backdrops and the game face: zeysezhal. Prefer the old look? <a href="classic.html">Play the classic drawings</a>.</p>`);
  } else if (t.id === 'hair') {
    h += sec('Hair colour', tintRow('hair', HAIR, lk.hair.tint, '#8b6a4c'), { sticky: true });
    h += sec('Styles', grid('hair', 'hair', { hair: true }));
    h += sec('Fringe', grid('bangs', 'bangs', { hair: true }));
  } else if (t.id === 'face') {
    h += sec('Face', `<div class="row wrap"><button class="chip" data-act="fpon" data-v="1" aria-pressed="${!!lk.fp.on}">Hand-drawn face</button><button class="chip" data-act="fpon" data-v="" aria-pressed="${!lk.fp.on}">Game face</button></div>`);
    if (lk.fp.on) {
      h += sec('Eye colour', `<div class="row" role="group" aria-label="Eye colour">${EYE_COLS.map(e => `<button class="sw" style="--c:${e.hex}" data-act="fpeye" data-v="${e.id}" aria-pressed="${lk.fp.eye === e.id}" aria-label="${esc(e.name)}" title="${esc(e.name)}"></button>`).join('')}</div>`, { sticky: true });
      h += sec('Eyes', fpGrid(lk, 'eyes'));
      h += sec('Pupils', fpGrid(lk, 'pupil'));
      h += sec('Lashes', fpGrid(lk, 'lash', { none: true }));
      h += sec('Eyebrows', fpGrid(lk, 'brow'));
      h += sec('Nose', fpGrid(lk, 'nose'));
      h += sec('Lip colour', `<div class="row" role="group" aria-label="Lip colour">${LIP_TINTS.map(t2 => `<button class="tint" data-act="fplip" data-v="${t2.id}" aria-pressed="${(lk.fp.lip || '') === t2.id}" aria-label="${esc(t2.name)}" title="${esc(t2.name)}" style="background:#c8505e;${t2.f ? `filter:${t2.f}` : ''}"></button>`).join('')}</div>`);
      h += sec('Mouth', fpGrid(lk, 'mouth'));
      h += sec('Cheeks', fpGrid(lk, 'decor', { none: true }), { small: 'pick as many as you like' });
      h += sec('Ears', fpGrid(lk, 'ears', { none: true }));
    } else {
    h += sec('Expression', `<div class="grid">${EXPR.map(([e, n]) => `<button class="tile sq" data-act="face" data-k="expr" data-v="${e}" aria-pressed="${lk.face.expr === e}"><svg viewBox="114 78 72 66" aria-hidden="true">${Z.B.drawHead({ skin: (ART.skins.find(s => s.id === lk.skin) || ART.skins[0]).avg, eyes: lk.face.eyes, hair: { color: '#5a3b26' }, face: Object.assign({}, lk.face, { expr: e }) })}</svg><span>${n}</span></button>`).join('')}</div>`);
    h += sec('Eyes', swatch('face', 'eyes', Z.EYES, lk.face.eyes, { wrap: true, label: 'Eye colour' }));
    h += sec('Lips', swatch('face', 'lip', Z.LIPS, lk.face.lip, { wrap: true, label: 'Lip colour' }));
    h += sec('Eyeshadow', swatch('face', 'shadow', Z.SHADOWS, lk.face.shadow, { wrap: true, none: true, label: 'Eyeshadow' }));
    h += sec('Blush', swatch('face', 'blush', Z.BLUSH, lk.face.blush, { wrap: true, none: true, label: 'Blush' }));
    h += sec('Little details', `<div class="row wrap"><button class="chip" data-act="facet" data-k="freckles" aria-pressed="${!!lk.face.freckles}">Freckles</button><button class="chip" data-act="facet" data-k="mole" aria-pressed="${!!lk.face.mole}">Beauty mark</button></div>`);
    }
  } else if (t.id === 'mer') {
    h += sec('Tail colour', swatch('mer', 'c', MER_COLORS, lk.mer.c, { label: 'Tail colour' }), { sticky: true, small: lk.mer.id ? (MERMAIDS.find(m => m.id === lk.mer.id) || {}).name : 'pick a tail' });
    h += sec('Tails', `<div class="grid"><button class="tile none" data-act="merid" data-v="" aria-pressed="${!lk.mer.id}">${NONE_SVG}<span>None</span></button>${MERMAIDS.map(m => `<button class="tile" data-act="merid" data-v="${m.id}" aria-pressed="${lk.mer.id === m.id}">${merThumb(lk, m.id)}<span>${esc(m.name)}</span></button>`).join('')}</div>`);
    h += sec('Mermaid tops', `<div class="grid"><button class="tile none" data-act="mertop" data-v="" aria-pressed="${!lk.mer.top}">${NONE_SVG}<span>None</span></button>${MER_TOPS.map(m => `<button class="tile" data-act="mertop" data-v="${m.id}" aria-pressed="${lk.mer.top === m.id}">${merTopThumb(lk, m.id)}<span>${esc(m.name)}</span></button>`).join('')}</div>`);
    h += sec('Top colour', swatch('mer', 'tc', Z.COLORS, lk.mer.tc, { wrap: true, label: 'Top colour' }));
    h += '<p class="note">A tail swaps out the bottom and dress, and hides shoes and socks. Try the Under the sea backdrop.</p>';
  } else if (t.id === 'scene') {
    h += sec('Backdrops', `<div class="grid wide">${Z.SCENES.map((s, i) => `<button class="tile backdrop" data-act="scene" data-v="${s.id}" aria-pressed="${lk.scene === s.id}"><svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene(s.id, 'ts' + i)}</svg><span>${esc(s.name)}</span></button>`).join('')}</div>`);
  } else if (t.multi) {
    h += sec('', grid(t.cat, t.id, { multi: true }));
  } else {
    const st = lk[t.id], it = item(t.cat, st.id);
    if (C[t.cat].recolor !== false) h += sec('Colour', tintRow(t.id, TINTS, st.tint, it ? it.avg : '#d9a0b8'), { sticky: true, small: it ? it.name : 'pick a style' });
    h += sec(C[t.cat].recolor !== false ? 'Styles' : '', grid(t.cat, t.id));
  }
  if (NOTES[t.id]) h += `<p class="note">${NOTES[t.id]}</p>`;
  p.innerHTML = h;
  p.scrollTop = keep;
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
  if (a === 'fresh') change(lk => { const f = LOOK({}); ['top', 'bottom', 'dress', 'jacket', 'shoes', 'socks', 'acc', 'head', 'wings', 'tail', 'ears', 'mer'].forEach(s => { lk[s] = f[s]; }); });
  if (a === 'remove') {
    if (el.dataset.sure) { hist.push(snap()); fut.length = 0; state.dolls.splice(state.cur, 1); state.cur = Math.max(0, state.cur - 1); save(); drawAll(); }
    else { el.dataset.sure = '1'; el.textContent = `Tap again to remove ${cur().name}`; }
  }
};
const switchDoll = i => { if (i === state.cur || !state.dolls[i]) return; state.cur = i; save(); drawAll(); sparkle(); };
const surpriseOutfit = lk => {
  const r = cat => pick(C[cat].items).id, tint = () => Math.random() < 0.5 ? '' : pick(TINTS).id;
  const roll = Math.random();
  lk.mer = Object.assign(lk.mer, { id: null, top: null });
  if (roll < 0.1) { lk.dress = blank(); lk.top = blank(); lk.bottom = blank(); lk.mer.id = pick(MERMAIDS).id; lk.mer.top = pick(MER_TOPS).id; lk.mer.c = Math.random() < 0.6 ? '#0f9d6e' : pick(MER_COLORS)[0]; }
  else if (roll < 0.5) { lk.dress = { id: r('dress'), tint: tint() }; lk.top = blank(); lk.bottom = blank(); }
  else { lk.dress = blank(); lk.top = { id: r('top'), tint: tint() }; lk.bottom = { id: r('bottom'), tint: tint() }; }
  lk.shoes = { id: r('shoes'), tint: tint() };
  lk.jacket = Math.random() < 0.28 ? { id: r('jacket'), tint: tint() } : blank();
  lk.socks = Math.random() < 0.28 ? { id: r('socks'), tint: '' } : blank();
  if (Math.random() < 0.5) lk.hair = { id: r('hair'), tint: pick(HAIR).id };
  lk.bangs = { id: Math.random() < 0.35 ? r('bangs') : null };
  lk.acc.ids = Math.random() < 0.7 ? [r('acc')] : [];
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
  const used = new Set(state.dolls.map(d => d.name));
  const lk = LOOK({ name: NEW_NAMES.find(n => !used.has(n)) || 'Doll', skin: pick(ART.skins).id, hair: { id: pick(C.hair.items).id, tint: pick(HAIR).id }, face: { expr: 'smile', eyes: pick(Z.EYES)[0], lip: pick(Z.LIPS)[0], shadow: null, blush: '#ff7aa8' },
    fp: { on: true, eyes: '1', pupil: String(1 + Math.floor(Math.random() * 5)), eye: pick(EYE_COLS).id, lash: pick(FP.lashes).id, brow: pick(FP.brows).id, nose: pick(FP.nose).id, mouth: pick(FP.mouth.slice(0, 6)).id, lip: pick(LIP_TINTS).id, decor: [pick(['1', '2', '3'])], ears: '1' } });
  surpriseOutfit(lk);
  state.dolls.push(lk); state.cur = state.dolls.length - 1;
  save(); drawAll(); sparkle();
};

/* ---- saved looks and pictures ---- */
const modal = $('modal');
const openModal = (title, html) => { $('modal-title').textContent = title; $('mbody').innerHTML = html; if (modal.showModal) { if (!modal.open) modal.showModal(); } else modal.setAttribute('open', ''); };
const closeModal = () => { if (modal.close) modal.close(); else modal.removeAttribute('open'); };
const lookPic = (lk, pid) => `<div class="lookpic"><svg class="bg" viewBox="0 0 600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${scene(lk.scene, pid + 's')}</svg>${cropBox(layerHTML(layers(lk, pid)), [80 * U, 40 * U, 240 * U, 288 * U]).replace('class="th"', 'class="th" style="position:absolute;inset:0;border-radius:0"').replace(/style="aspect-ratio:[^"]*"/, '')}</div>`;
const drawLooks = () => {
  const Ls = state.looks;
  openModal('Saved looks', `<div class="actions" style="margin-top:0"><button class="btn" data-act="savelook">Save ${esc(cur().name)}'s look</button></div>` +
    (Ls.length ? `<p class="note">Tap a look to dress ${esc(cur().name)} in it.</p><div class="lookgrid">${Ls.map((l, i) => `<div class="look"><button class="look" style="border:0;width:100%;padding:0" data-act="wear" data-v="${i}" aria-label="Wear look ${i + 1}">${lookPic(fixLook(clone(l.look)), nid('lk'))}</button><button class="del" data-act="dellook" data-v="${i}" aria-label="Delete look ${i + 1}">&times;</button></div>`).join('')}</div>`
      : '<p class="empty">No saved looks yet. Dress a doll up, then save the outfit here to wear it again later.</p>'));
};
const loadImg = src => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const photo = async () => {
  openModal('Picture time', '<p class="empty">Developing your picture…</p>');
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
    $('mbody').innerHTML = `<img class="snap" src="${src}" alt="${esc(lk.name)} dressed up"><p class="note">Press and hold the picture (or right-click it) to save or share it.</p><div class="actions"><a class="btn" href="${src}" download="${esc(lk.name.toLowerCase())}-zeysezhal.png">Download</a><button class="btn alt" data-act="close">Done</button></div>`;
  } catch (e) {
    $('mbody').innerHTML = '<p class="empty">Sorry, the picture could not be made on this device.</p><div class="actions"><button class="btn alt" data-act="close">Done</button></div>';
  }
};

/* ---- wiring ---- */
const start = data => {
  state = (data && Array.isArray(data.dolls) && data.dolls.length) ? clone(data) : (load() || { dolls: DEFAULTS(), cur: 0, looks: [] });
  state.dolls.forEach(fixLook); state.looks = state.looks || [];
  save();
  drawAll();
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
  $('looks').addEventListener('click', drawLooks);
  $('photo').addEventListener('click', photo);
  $('show').addEventListener('click', () => { $('app').classList.add('showing'); sparkle(300); $('exitshow').focus(); });
  $('exitshow').addEventListener('click', () => $('app').classList.remove('showing'));
  $('mclose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) return closeModal();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = +b.dataset.v;
    if (a === 'close') closeModal();
    if (a === 'savelook') { state.looks.unshift({ look: clone(cur()), t: Date.now() }); state.looks = state.looks.slice(0, 40); save(); drawLooks(); }
    if (a === 'dellook') { state.looks.splice(v, 1); save(); drawLooks(); }
    if (a === 'wear' && state.looks[v]) { const L = clone(state.looks[v].look); change(lk => { const name = lk.name; Object.assign(lk, L, { name }); fixLook(lk); }, { dolls: true }); closeModal(); }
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
