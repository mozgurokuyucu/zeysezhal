/* zeysezhal: what a doll is: the starting dolls, filling in and upgrading saved ones, surprise outfits */
(() => {
'use strict';
const G = window.G, { clone, Z, pick, C, TINTS, MERMAIDS, MER_TOPS, MER_COLORS, MER_PATTERNS, HAIR } = G;

const FP = window.FACE;
const FP_DEFAULT = { on: true, eyes: '1', pupil: '3', eye: 'blue', lash: '2', brow: '2', nose: '1', mouth: '2', lip: '', decor: ['1'], ears: '1' };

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
const EXPR = [['smile', 'Smile'], ['grin', 'Big smile'], ['happy', 'Giggle'], ['wink', 'Wink'], ['pout', 'Pout'], ['wow', 'Wow'], ['calm', 'Calm']];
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

Object.assign(G, { SAVE_VERSION, parse, BACKUP_KEY, validSave, MAX_BACKUPS, SAVE_KEY, BACKUP_EVERY, OLD_KEYS, migrate, MAX_LOOKS, FP, fixLook, DEFAULTS, EXPR, FILE_SAVED_KEY, CLASSIC_KEY, LOOK, FP_DEFAULT, blank, surpriseOutfit, NEW_NAMES });
})();
