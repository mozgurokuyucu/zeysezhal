/* zeysezhal: the wardrobe drawer: tabs, tiles and colours */
(() => {
'use strict';
const G = window.G, { esc, tx, clone, cropBox, LEG_CUT, tailSVG, nid, merTopSVG, fixLook, DEFAULTS, C, thumb, tintF, HAIR, headPic, scene, $, cur, TINTS, ART, fpFind, fpLayers, layerHTML, FP, MAX_DOLLS, fx, EYE_COLS, LIP_TINTS, EXPR, Z, MER_COLORS, MERMAIDS, MER_PATTERNS, merPatSwatch, MER_TOPS, item } = G;

G.tab = 'dress';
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
  $('tabs').innerHTML = TABS.map(t => `<button class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${t.id === G.tab}">${tabIcons[t.id]}<span>${esc(tx(t.label))}</span></button>`).join('');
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
const NOTES = {
  dress: 'Picking a dress swaps out the top, bottom and mermaid tail.',
  top: 'Picking a top swaps out the dress.', bottom: 'Picking a bottom swaps out the dress and mermaid tail.',
  under: 'Basics always stay on under the clothes.', acc: 'Pick as many as you like.'
};
const drawPane = () => {
  const lk = cur(), p = $('pane'), keep = p.scrollTop, t = TABS.find(x => x.id === G.tab);
  let h = '';
  if (t.id === 'skin') {
    const n = G.state.dolls.length;
    h += sec('Dolls', `<div class="dollcards${n > 5 ? ' many' : ''}">${G.state.dolls.map((d, i) => `<button class="dc" data-act="doll" data-v="${i}" aria-pressed="${i === G.state.cur}">${headPic(d, 'dc' + i)}<span>${esc(d.name)}</span></button>`).join('')}${n < MAX_DOLLS ? `<button class="dc add" data-act="adddoll"><b>+</b><span>${esc(tx('New doll'))}</span></button>` : ''}</div>`, { small: n > 3 ? fx('dollCount', n, MAX_DOLLS) : '' });
    h += sec('', `<div class="field"><label for="doll-name">${esc(tx('Name'))}</label><input id="doll-name" maxlength="16" value="${esc(lk.name)}" autocomplete="off"></div>`);
    h += sec('Skin', `<div class="row wrap">${ART.skins.map(s => `<button class="sw" style="--c:${s.avg}" data-act="skin" data-v="${s.id}" aria-pressed="${lk.skin === s.id}" aria-label="${esc(tx(s.name))}" title="${esc(tx(s.name))}"></button>`).join('')}</div>`);
    /* named in both languages, so it can be found from either */
    h += sec(G.lang === 'tr' ? 'Dil · Language' : 'Language · Dil', `<div class="row wrap" role="group" aria-label="${esc(tx('Language'))}"><button class="chip" data-act="lang" data-v="tr" lang="tr" aria-pressed="${G.lang === 'tr'}">Türkçe</button><button class="chip" data-act="lang" data-v="en" lang="en" aria-pressed="${G.lang === 'en'}">English</button></div>`);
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

Object.assign(G, { drawPane, drawTabs, TABS });
})();
