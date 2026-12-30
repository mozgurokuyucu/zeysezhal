/* zeysezhal: dolls from the classic (code-drawn) version, converted to the hand-drawn game */
(() => {
'use strict';
const G = window.G, { parse, ls, CLASSIC_KEY, validSave, Z, LOOK, ART, HAIR, clone, FP_DEFAULT, EYE_COLS, LIP_TINTS, C, blank, fixLook, DEFAULTS, remember, MAX_DOLLS, MAX_LOOKS, hist, fut, save, openModal, tx, fx, describeSave, esc } = G;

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
  const all = [...conv, ...G.state.dolls.filter(d => !isUntouchedDefault(d))];
  const extra = all.slice(MAX_DOLLS);
  G.state.dolls = all.slice(0, MAX_DOLLS); G.state.cur = 0;
  /* dolls that do not fit (MAX_DOLLS at most) are kept as saved looks, so nothing is lost */
  G.state.looks = [...extra.map(l => ({ look: l, t: Date.now() })), ...looks, ...G.state.looks].slice(0, MAX_LOOKS);
  G.state.importedClassic = true; G.state.classicAsked = true;
  hist.length = 0; fut.length = 0;
  save('After bringing back the classic dolls'); G.drawAll();
  return { dolls: conv.length, extra: extra.length, looks: looks.length };
};
const askClassic = () => {
  const c = classicSave();
  if (!c || G.state.importedClassic || G.state.classicAsked) return;
  openModal(tx('Your dolls are safe'), `<p style="margin-top:0">${fx('foundClassic', describeSave(c))}</p><p class="note">${tx('CLASSIC_ASK')}</p><div class="actions"><button class="btn" data-act="classic-in">${esc(tx('Bring them back'))}</button><button class="btn alt" data-act="classic-skip">${esc(tx('Not now'))}</button></div>`);
};

Object.assign(G, { classicSave, askClassic, bringBackClassic });
})();
