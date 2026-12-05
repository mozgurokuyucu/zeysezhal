/* zeysezhal — puts a look together into SVG markup: the whole doll, single-item thumbnails, scenes */
(() => {
'use strict';
const Z = window.Z, B = Z.B;
/* the head, hair and everything worn on the head are drawn 10% larger, scaled from the chin, for a doll-like look */
Z.HEAD_T = 'translate(150 140) scale(1.1) translate(-150 -140)';
Z.SLOTS = ['top', 'bottom', 'dress', 'pjs', 'tail', 'outer', 'shoes', 'legwear', 'hat', 'glasses', 'earrings', 'necklace', 'bag', 'wings', 'extra'];
Z.ITEM_BY = {};
Z.SLOTS.forEach(s => { Z.ITEM_BY[s] = Object.fromEntries((Z.ITEMS[s] || []).map(i => [i.id, i])); });

/* the paint for one slot: colour, print colour, print id */
Z.slotPaint = (lk, slot, it) => {
  const s = (lk.slots && lk.slots[slot]) || {};
  const c = s.c || it.c || '#ffffff';
  const p = s.p != null ? s.p : (s.c ? 'solid' : it.p || 'solid');
  const pc = s.pc || (s.c ? null : it.pc) || it.pc || (Z.lum(c) > 0.72 ? '#ff3d9a' : '#ffffff');
  return { c, p, pc };
};
const ctxFor = (lk, id, slot, it) => {
  const { c, p, pc } = Z.slotPaint(lk, slot, it);
  const patId = `${id}-p-${slot}`;
  const defs = p !== 'solid' && Z.PAT[p] && Z.PAT[p].make ? Z.PAT[p].make(patId, pc) : '';
  const g = {
    lk, id, c, c2: pc, item: it, pat: defs ? patId : null,
    fab(ds, o = {}) {
      const list = ds.map(d => Array.isArray(d) ? Z.path(d) : d);
      const col = o.color || g.c;
      return Z.solid(list, col, Z.outline(col), { pat: o.noPat ? null : g.pat, op: o.op, shade: !o.noShade });
    },
    det(d, w = 1.1) { return Z.line(d, Z.detail(g.c), w, 'opacity=".75"'); }
  };
  return { g, defs };
};

Z.renderDoll = (lk, id = 'd', o = {}) => {
  const S = lk.slots || {};
  const has = slot => S[slot] && S[slot].id && Z.ITEM_BY[slot][S[slot].id];
  const defs = new Set();
  const part = (slot, fn = 'draw') => {
    const it = has(slot);
    if (!it || !it[fn]) return '';
    const { g, defs: d } = ctxFor(lk, id, slot, it);
    if (d) defs.add(d);
    try { return it[fn](g) || ''; } catch (e) { console.warn('draw failed', slot, it.id, e); return ''; }
  };
  /* a dress or pajama set is the whole outfit; a mermaid tail replaces bottoms, legwear and shoes */
  const full = has('dress') ? 'dress' : has('pjs') ? 'pjs' : null, fullIt = full && has(full);
  const tail = full ? null : has('tail'), bottom = full || tail ? null : has('bottom'), shoes = tail ? null : has('shoes');
  const shoesLate = shoes && shoes.tall && bottom && bottom.tuck;
  let m = o.noShadow ? '' : `<ellipse cx="150" cy="699" rx="58" ry="7" fill="#2a0f1f" opacity=".18"/>`;
  m += part('wings', 'back') + part('extra', 'back') + `<g transform="${Z.HEAD_T}">${part('hat', 'back')}</g>` + part('bag', 'back') + part('outer', 'back') + (full ? part(full, 'back') : part('top', 'back'));
  m += `<g transform="${Z.HEAD_T}">${Z.drawHairBack(lk, id)}</g>`;
  m += B.drawBody(lk) + B.underwear(lk);
  if (!tail) m += part('legwear');
  if (shoes && !shoesLate) m += part('shoes');
  if (full) { m += part(full); if (fullIt.armsOver) m += B.redrawArms(lk, id); }
  else {
    if (tail) m += part('tail');
    else { m += part('bottom'); if (bottom && bottom.armsOver) m += B.redrawArms(lk, id); }
    if (shoesLate) m += part('shoes');
    m += part('top');
  }
  m += part('necklace') + part('outer') + part('bag');
  const bag = has('bag');
  if (bag && bag.hand) m += B.redrawHand(lk, id);
  m += `<g transform="${Z.HEAD_T}">${B.drawHead(lk) + part('glasses') + Z.drawHairFront(lk, id) + part('earrings') + part('hat')}</g>` + part('extra', 'front') + part('extra');
  return `<defs>${[...defs].join('')}</defs>${m}`;
};

/* light mannequin behind single-item thumbnails */
let ghostCache = '';
Z.ghost = () => {
  if (ghostCache) return ghostCache;
  const arm = B.tube(0, B.ARM + 1, B.armHW, { round: 1 }), leg = B.legSkin();
  ghostCache = Z.solid([Z.path(arm), Z.path(Z.flip(arm)), Z.path(leg), Z.path(Z.flip(leg)), Z.path(B.torsoSkin), Z.path(B.headPts)], '#f6e6ee', '#ecd2df', { shade: false, sw: 2 });
  return ghostCache;
};
Z.VB = {
  top: '62 134 176 200', bottom: '46 250 208 460', dress: '16 128 268 584', outer: '38 128 224 430', shoes: '94 560 112 152',
  legwear: '80 290 140 420', hat: '62 -28 176 140', glasses: '104 76 92 46', earrings: '90 84 120 74', necklace: '110 132 80 72',
  bag: '20 290 132 196', extra: '0 120 300 600', wings: '0 60 300 330', pjs: '16 128 268 584', tail: '40 250 220 470', hair: '36 -6 228 300', face: '114 78 72 66'
};
Z.thumb = (lk, slot, itemId, id) => {
  const it = Z.ITEM_BY[slot][itemId];
  if (!it) return '';
  const tl = Object.assign({}, lk, { slots: { [slot]: Object.assign({}, (lk.slots || {})[slot], { id: itemId }) } });
  const { g, defs } = ctxFor(tl, id, slot, it);
  let m = '';
  try {
    if (it.back) m += it.back(g);
    m += Z.ghost();
    if (it.draw) m += it.draw(g);
    if (it.front) m += it.front(g);
  } catch (e) { console.warn('thumb failed', slot, itemId, e); }
  return `<defs>${defs}</defs>${m}`;
};
Z.headOnly = (lk, id) => `<g transform="${Z.HEAD_T}">${Z.drawHairBack(lk, id)}</g>` + Z.solid([Z.path(B.torsoSkin)], lk.skin, Z.shade(lk.skin, -0.42), B.SKIN_SH) + `<g transform="${Z.HEAD_T}">${B.drawHead(lk) + Z.drawHairFront(lk, id)}</g>`;
Z.scene = (sceneId, id) => (Z.SCENE_BY[sceneId] || Z.SCENES[0]).draw(id);
/* one standalone SVG document of scene + doll, for pictures and saved looks */
Z.composite = (lk, id = 'snap', w = 600, h = 720) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 720" width="${w}" height="${h}"><defs>${Z.GLOBAL_DEFS}</defs>${Z.scene(lk.scene, id + 's')}<g transform="translate(150,0)">${Z.renderDoll(lk, id)}</g></svg>`;
})();
