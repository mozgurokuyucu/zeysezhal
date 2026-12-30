/* zeysezhal: what a doll is: the starting dolls, filling in and upgrading saved ones, surprise outfits */
(() => {
'use strict';
const G = window.G, { Z, C, MAX_DOLLS, own, pick, clone, TINTS, tintOn, MERMAIDS, MER_TOPS, MER_COLORS, MER_PATTERNS, HAIR } = G;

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
   3. One save with a version number; older saves are upgraded step by step (UPGRADES), never thrown away.
   4. The save is written twice (localStorage and IndexedDB); the newer copy wins when loading.
   5. Rolling automatic backups, plus one before every update, restore or removal.
   6. Backup codes and files move dolls to another phone, browser or link.
   7. Open in two tabs, each takes over what the other one saved (pull in save.js).
   8. A tab still running the game from before an update cannot put its older dolls back (bringAlong in save.js). */
const SAVE_KEY = 'zeysezhal.save', BACKUP_KEY = 'zeysezhal.backups', CLASSIC_KEY = 'zeysezhal.v1';
const OLD_KEYS = ['zeysezhal.pack.v1'];
const SAVE_VERSION = 3, MAX_BACKUPS = 15, BACKUP_EVERY = 5 * 60 * 1000, MAX_LOOKS = 100;
const FILE_SAVED_KEY = 'zeysezhal.filesaved'; /* when a copy was last saved to a file */
const ALIASES = {}; /* e.g. ALIASES.dress = { oldId: 'newId' } when a picture is renamed */
const applyAliases = lk => Object.entries(ALIASES).forEach(([slot, map]) => { const st = lk[slot], to = st && st.id && own(map, st.id); if (to) st.id = to; });
/* what to change in a save of version n so that it fits version n + 1. So far nothing needs converting:
   2 only added the version number, 3 only added favourites, which start empty */
const UPGRADES = {}; /* e.g. UPGRADES[3] = s => { ... } */

/* Files and codes also come from other people, and their values end up in the drawings. So only the kinds of value the
   game itself writes get through: ids, colours, yes/no and lists of ids. An id the game does not know is kept. */
const isPart = v => !!v && typeof v === 'object' && !Array.isArray(v);
const isId = v => typeof v === 'string' && /^[\w-]{0,40}$/.test(v);
const isColour = v => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v);
const cleanValue = (v, def) => v === null || typeof v === 'boolean' || isId(v) || isColour(v) ? v : Array.isArray(v) ? v.filter(isId) : def;
const cleanPart = (v, def) => {
  const out = clone(def);
  if (isPart(v)) Object.keys(v).forEach(k => { const c = cleanValue(v[k], own(def, k)); if (c !== undefined) out[k] = c; });
  return out;
};
const fixLook = lk => {
  const d = LOOK({});
  Object.keys({ ...d, ...lk }).forEach(k => {
    const def = own(d, k);
    if (k === 'name') return;
    if (isPart(def) || (def === undefined && isPart(lk[k]))) { lk[k] = cleanPart(lk[k], def || {}); return; }
    const c = lk[k] == null ? def : cleanValue(lk[k], def);
    if (c === undefined) delete lk[k]; else lk[k] = c;
  });
  if (!Array.isArray(lk.acc.ids)) lk.acc.ids = [];
  if (!Array.isArray(lk.fp.decor)) lk.fp.decor = [];
  lk.name = String(isPart(lk.name) || !lk.name ? 'Doll' : lk.name).slice(0, 16);
  const colour = (part, k, fallback) => { if (!isColour(lk[part][k]) && !(lk[part][k] === null && fallback === null)) lk[part][k] = fallback; };
  colour('mer', 'c', d.mer.c); colour('mer', 'tc', d.mer.tc);
  colour('face', 'eyes', d.face.eyes); colour('face', 'lip', d.face.lip); colour('face', 'shadow', null); colour('face', 'blush', null);
  applyAliases(lk);
  return lk;
};
const cleanFavs = f => Object.fromEntries(Object.keys(C).filter(cat => isPart(f) && Array.isArray(f[cat])).map(cat => [cat, [...new Set(f[cat].filter(isId))]]));
const parse = txt => { try { return JSON.parse(txt); } catch (e) { return null; } };
const validSave = s => isPart(s) && Array.isArray(s.dolls) && s.dolls.length > 0 && s.dolls.every(isPart);
/* any save, old or new, turned into the shape this version of the game works with */
const migrate = raw => {
  const s = clone(raw);
  for (let v = Z.clamp(s.version | 0, 1, SAVE_VERSION); v < SAVE_VERSION; v++) if (UPGRADES[v]) UPGRADES[v](s);
  const dolls = s.dolls.map(fixLook);
  const looks = (Array.isArray(s.looks) ? s.looks : []).filter(l => l && isPart(l.look)).map(l => ({ look: fixLook(l.look), t: +l.t || 0 }));
  looks.unshift(...dolls.splice(MAX_DOLLS).map(look => ({ look, t: Date.now() }))); /* more dolls than fit: only a hand-made code has them */
  return {
    format: 'zeysezhal-save', version: SAVE_VERSION, savedAt: +s.savedAt || 0,
    dolls, cur: Z.clamp(s.cur | 0, 0, dolls.length - 1), looks: looks.slice(0, MAX_LOOKS), favs: cleanFavs(s.favs),
    importedClassic: !!s.importedClassic, classicAsked: !!s.classicAsked
  };
};
const EXPR = [['smile', 'Smile'], ['grin', 'Big smile'], ['happy', 'Giggle'], ['wink', 'Wink'], ['pout', 'Pout'], ['wow', 'Wow'], ['calm', 'Calm']];
const surpriseOutfit = lk => {
  const r = cat => pick(C[cat].items).id;
  /* a piece in some colour; black, white and grey go with everything, so they are left as they are more often */
  const wear = cat => { const it = pick(C[cat].items); return { id: it.id, tint: Math.random() < (it.grey ? 0.25 : 0.5) ? tintOn(it, pick(TINTS).id) : '' }; };
  const roll = Math.random();
  lk.mer = Object.assign(lk.mer, { id: null, top: null });
  if (roll < 0.1) { lk.dress = blank(); lk.top = blank(); lk.bottom = blank(); lk.mer.id = pick(MERMAIDS).id; lk.mer.top = pick(MER_TOPS).id; lk.mer.c = Math.random() < 0.6 ? '#0f9d6e' : pick(MER_COLORS)[0]; lk.mer.p = Math.random() < 0.5 ? 'scales' : pick(MER_PATTERNS).id; }
  else if (roll < 0.5) { lk.dress = wear('dress'); lk.top = blank(); lk.bottom = blank(); }
  else { lk.dress = blank(); lk.top = wear('top'); lk.bottom = wear('bottom'); }
  lk.shoes = wear('shoes');
  lk.jacket = Math.random() < 0.28 ? wear('jacket') : blank();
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

Object.assign(G, {
  FP, FP_DEFAULT, EXPR, NEW_NAMES, LOOK, DEFAULTS, blank, surpriseOutfit,
  SAVE_KEY, BACKUP_KEY, CLASSIC_KEY, OLD_KEYS, FILE_SAVED_KEY, SAVE_VERSION, MAX_BACKUPS, BACKUP_EVERY, MAX_LOOKS,
  fixLook, cleanFavs, parse, validSave, migrate
});
})();
