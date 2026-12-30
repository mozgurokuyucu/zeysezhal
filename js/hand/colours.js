/* zeysezhal: the colours: shifts for clothes and hair, eyes, lips and mermaid tails */
(() => {
'use strict';
const G = window.G;

/* colour shifts: the free packs come in one colour, so clothes are tinted with CSS filters */
const tintF = (list, id) => (list.find(t => t.id === id) || list[0]).f;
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
/* Black, white, grey and very pale pieces have hardly any colour that a shift could turn. They are dyed instead: made as
   light as the dye asks for, browned all over, and turned from brown to the colour. The catalogue marks them "grey".
   "n-" keeps the two apart, so a doll saved with a plain shift on a black skirt still wears it in black. */
const DYES = [
  { id: 'n-rose', name: 'Rose', light: 110, f: 'sepia(1) saturate(2.81) hue-rotate(-74deg)' },
  { id: 'n-sun', name: 'Sunshine', light: 158, f: 'sepia(1) saturate(2.42) hue-rotate(2deg)' },
  { id: 'n-mint', name: 'Mint', light: 138, f: 'sepia(1) saturate(1.66) hue-rotate(105deg)' },
  { id: 'n-sky', name: 'Sky', light: 125, f: 'sepia(1) saturate(2.41) hue-rotate(172deg)' },
  { id: 'n-violet', name: 'Violet', light: 113, f: 'sepia(1) saturate(2.45) hue-rotate(-138deg)' },
  { id: 'n-pastel', name: 'Pastel', light: 185, f: '' }
];
const lumOf = hex => [.2126, .7152, .0722].reduce((s, w, i) => s + w * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16), 0);
/* from one average lightness to another; very dark pieces are also lifted as a whole, or their shading would turn to blotches */
const lighten = (from, to) => { const a = Math.min(to / Math.max(from, 1), 3), b = a + (to - a * from) / 127.5; return `${b - a > .01 ? `contrast(${(a / b).toFixed(3)}) ` : ''}brightness(${b.toFixed(3)})`; };
const dye = (d, avg) => `${lighten(lumOf(avg), d.light)} ${d.f}`.trim();
/* the colours a piece comes in: the five dyes, and a light or a dark version, whichever it is not already */
const tintsOf = it => it && it.grey ? [TINTS[0], ...DYES.slice(0, 5), lumOf(it.avg) > 100 ? TINTS.find(t => t.id === 'dark') : DYES[5]] : TINTS;
/* the same for the piece she wears, and its colour too if that is one from before these dyes: it is kept, so it gets a button */
const tintsOn = (it, worn) => { const l = tintsOf(it), old = !l.some(t => t.id === worn) && TINTS.find(t => t.id === worn); return old ? [...l, old] : l; };
/* what a chosen colour becomes on another piece: rose stays rose, as a shift or as a dye */
const tintOn = (it, id) => [id, `n-${id}`, String(id).replace(/^n-/, '')].find(x => tintsOf(it).some(t => t.id === x)) || '';
/* the CSS filter that gives a piece its colour */
const tintFor = (it, id) => { const d = it && it.grey && DYES.find(x => x.id === id); return d ? dye(d, it.avg) : tintF(TINTS, id); };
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
const MER_COLORS = [['#0f9d6e', 'Emerald'], ['#0b6e4f', 'Deep emerald'], ['#13a8a8', 'Teal'], ['#2f6fe0', 'Blue'], ['#8a4fff', 'Violet'], ['#ff3d9a', 'Hot pink'], ['#ff8cc6', 'Pink'], ['#e0b84f', 'Gold'], ['#ff6f61', 'Coral'], ['#c9b3ff', 'Lavender'], ['#22202a', 'Midnight'], ['#c7cbd6', 'Pearl']];

/* ---- the same shifts, worked out pixel by pixel ----
   Pictures on screen use CSS filters. A photo is painted on a canvas, and Safari has no filters there, so the photo
   uses this instead, in every browser. The numbers are the ones the CSS filter standard gives for each function. */
const MATRIX = {
  brightness: b => [b, 0, 0, 0, b, 0, 0, 0, b, 0],
  contrast: c => [c, 0, 0, 0, c, 0, 0, 0, c, 127.5 * (1 - c)],
  invert: v => [1 - 2 * v, 0, 0, 0, 1 - 2 * v, 0, 0, 0, 1 - 2 * v, 255 * v],
  saturate: s => [.213 + .787 * s, .715 - .715 * s, .072 - .072 * s, .213 - .213 * s, .715 + .285 * s, .072 - .072 * s, .213 - .213 * s, .715 - .715 * s, .072 + .928 * s, 0],
  sepia: v => { const k = 1 - v; return [.393 + .607 * k, .769 - .769 * k, .189 - .189 * k, .349 - .349 * k, .686 + .314 * k, .168 - .168 * k, .272 - .272 * k, .534 - .534 * k, .131 + .869 * k, 0]; },
  'hue-rotate': deg => {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, .213 - c * .213 + s * .143, .715 + c * .285 + s * .14, .072 - c * .072 - s * .283,
      .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0];
  }
};
const filterSteps = f => [...String(f || '').matchAll(/([a-z-]+)\((-?[\d.]+)/g)].map(m => MATRIX[m[1]](+m[2]));
const clamp8 = v => v < 0 ? 0 : v > 255 ? 255 : v;
/* p: RGBA bytes, changed in place */
const shiftPixels = (p, f) => {
  const steps = filterSteps(f);
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    let r = p[i], g = p[i + 1], b = p[i + 2];
    for (const m of steps) {
      const R = m[0] * r + m[1] * g + m[2] * b + m[9], G2 = m[3] * r + m[4] * g + m[5] * b + m[9], B = m[6] * r + m[7] * g + m[8] * b + m[9];
      r = clamp8(R); g = clamp8(G2); b = clamp8(B);
    }
    p[i] = r; p[i + 1] = g; p[i + 2] = b;
  }
  return p;
};

Object.assign(G, { TINTS, tintsOf, tintsOn, tintOn, tintFor, HAIR, EYE_COLS, LIP_TINTS, BROW_F, MER_COLORS, tintF, shiftPixels });
})();
