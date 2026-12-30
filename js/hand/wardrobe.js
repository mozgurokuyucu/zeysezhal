/* zeysezhal: the wardrobe drawer: tabs, tiles and colours */
(() => {
'use strict';
const G = window.G, { esc, own, tx, clone, save, cropBox, LEG_CUT, tailSVG, nid, merTopSVG, fixLook, DEFAULTS, C, thumb, tintF, tintsOn, tintOn, tintFor, HAIR, headPic, scene, $, cur, ART, skinOf, earLayer, fpLayers, layerHTML, FP, MAX_DOLLS, fx, EYE_COLS, LIP_TINTS, EXPR, Z, MER_COLORS, MERMAIDS, MER_PATTERNS, merPatSwatch, MER_TOPS, item } = G;

G.tab = 'dress';
G.filter = {}; /* what a section shows: section -> 'fav' or a kind; nothing: everything */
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
const sec = (title, body, o = {}) => `<div class="sec${o.sticky ? ' sticky' : ''}${o.tight ? ' tight' : ''}">${title ? `<h3>${esc(tx(title))}${o.small ? `<small>${esc(tx(o.small))}</small>` : ''}</h3>` : ''}${body}</div>`;
const swatch = (act, k, list, value, o = {}) => `<div class="row${o.wrap ? ' wrap' : ''}" role="group" aria-label="${esc(tx(o.label || 'Colours'))}">${o.none ? `<button class="sw none" data-act="${act}" data-k="${k}" data-v="" aria-pressed="${!value}" aria-label="${esc(tx('None'))}"></button>` : ''}${list.map(([c, n]) => `<button class="sw" style="--c:${c}" data-act="${act}" data-k="${k}" data-v="${c}" aria-pressed="${(value || '').toLowerCase() === c}" aria-label="${esc(tx(n))}" title="${esc(tx(n))}"></button>`).join('')}</div>`;
/* the colour sits inside the button, so the filter does not change the ring around the chosen one */
const tints = (act, key, label, list, current, avg) => `<div class="row" role="group" aria-label="${esc(tx(label))}">${list.map(t => `<button class="tint" data-act="${act}" data-k="${key}" data-v="${t.id}" aria-pressed="${(current || '') === t.id}" aria-label="${esc(tx(t.name))}" title="${esc(tx(t.name))}"><i style="background:${avg};${t.f ? `filter:${t.f}` : ''}"></i></button>`).join('')}</div>`;
const tintRow = (key, list, current, avg) => tints('tint', key, 'Colour', list, current, avg);
const MER_CROP = [150, 560, 300, 340];
const merThumb = (lk, id) => { const l2 = clone(lk); l2.mer.id = id; l2.mer.top = null; l2.dress.id = null; return cropBox(`<img class="g" src="assets/ghost.webp" alt="" style="clip-path:${LEG_CUT}">${tailSVG(l2.mer, nid('mt'))}`, MER_CROP); };
const merTopThumb = (lk, id) => cropBox(`<img class="g" src="assets/ghost.webp" alt="">${merTopSVG(id, lk.mer.tc, nid('mp'))}`, [215, 245, 170, 150]);

/* small jewellery is shown from close by: a piece can have a crop of its own, or one for its kind */
const cropOf = (c, it) => it.crop || ((c.kinds || []).find(k => k.id === it.kind) || {}).crop || c.crop;

/* the pictures on the tabs: the third piece of a section, unless another one says more at that size */
const ICON = { acc: { id: 'c4' }, head: { id: 'f19', crop: [242, 118, 116, 100] }, shoes: { crop: [225, 690, 150, 150] }, hair: { crop: [195, 100, 210, 210] }, socks: { crop: [225, 660, 150, 190] } };
let tabIcons = null;
const drawTabs = () => {
  if (!tabIcons) {
    const base = fixLook(DEFAULTS()[0]);
    tabIcons = {};
    TABS.forEach(t => {
      let icon;
      if (t.cat) { const c = C[t.cat], o = ICON[t.cat] || {}, it = c.items.find(i => i.id === o.id) || c.items[Math.min(2, c.items.length - 1)]; icon = thumb(it.src, o.crop || cropOf(c, it), t.cat === 'hair' ? tintF(HAIR, 'blonde') : '', false, t.cat === 'hair' ? it.back : null); }
      else if (t.id === 'skin') icon = headPic(base, 'ti');
      else if (t.id === 'face') icon = fpTile(base, 'mouth', base.fp.mouth);
      else if (t.id === 'mer') icon = cropBox(tailSVG({ id: 'classic', c: '#0f9d6e' }, 'tim'), MER_CROP);
      else icon = `<svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${scene('beach', 'tis')}</svg>`;
      tabIcons[t.id] = icon;
    });
  }
  update($('tabs'), TABS.map(t => `<button class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-controls="pane" aria-selected="${t.id === G.tab}" tabindex="${t.id === G.tab ? 0 : -1}">${tabIcons[t.id]}<span>${esc(tx(t.label))}</span></button>`).join(''));
};
/* ---- narrowing a section down: by kind (skirts, shorts ...) and to the favourites, where there is much to look through ---- */
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
const filtered = cat => C[cat].items.length > 9;
const favs = cat => own(G.state.favs, cat) || [];
const chips = cat => {
  const now = G.filter[cat] || '', kinds = C[cat].kinds || [], likes = esc(tx('Favourites'));
  const chip = (v, label, o = '') => `<button class="chip" data-act="filter" data-k="${cat}" data-v="${v}" aria-pressed="${now === v}"${o}>${label}</button>`;
  /* where there are kinds too, the heart goes without its word, so more of them fit on a phone */
  return `<div class="row chips" role="group" aria-label="${esc(tx('Show only'))}">${chip('', esc(tx('All')))}${chip('fav', HEART + (kinds.length ? '' : likes), ` aria-label="${likes}" title="${likes}"`)}${kinds.map(k => chip(k.id, esc(tx(k.name)))).join('')}</div>`;
};
const toggleFav = (cat, id) => { const f = favs(cat); G.state.favs[cat] = f.includes(id) ? f.filter(x => x !== id) : [...f, id]; save(); };
const grid = (cat, key, o = {}) => {
  const c = C[cat], lk = cur(), st = lk[key], hearts = o.filter, liked = favs(cat), only = hearts ? G.filter[cat] : '';
  const sel = id => o.multi ? (st.ids || []).includes(id) : st.id === id;
  /* a tile shows the piece as she would wear it; what she has on is never changed by itself, so it is shown as it is */
  const colour = it => o.hair ? tintF(HAIR, lk.hair.tint) : c.recolor === false ? '' : tintFor(it, it.id === st.id ? st.tint : tintOn(it, st.tint));
  const list = c.items.filter(it => !only || (only === 'fav' ? liked.includes(it.id) : it.kind === only));
  const tiles = list.map(it => `<div class="cell" data-key="${it.id}"><button class="tile" data-act="${o.multi ? 'multi' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="${it.id}" aria-pressed="${sel(it.id)}">${thumb(it.src, cropOf(c, it), colour(it), true, it.back)}<span>${esc(tx(it.name))}</span></button>${hearts ? `<button class="fav" data-act="fav" data-k="${cat}" data-v="${it.id}" aria-pressed="${liked.includes(it.id)}" aria-label="${esc(fx('favourite', tx(it.name)))}">${HEART}</button>` : ''}</div>`).join('');
  if (only === 'fav' && !list.length) return `<p class="empty">${esc(tx('NO_FAVS'))}</p>`;
  const none = c.optional !== false ? `<button class="tile none" data-act="${o.multi ? 'clear' : 'item'}" data-k="${key}" data-cat="${cat}" data-v="" aria-pressed="${o.multi ? !(st.ids || []).length : !st.id}">${NONE_SVG}<span>${esc(tx('None'))}</span></button>` : '';
  return `<div class="grid">${none}${tiles}</div>`;
};
/* face part tiles: the doll's own face with one part swapped */
const FACE_TILE = [236, 134, 128, 136], EAR_TILE = [196, 150, 208, 110];
const fpTile = (lk, field, value, crop = FACE_TILE) => {
  const l2 = clone(lk);
  if (field === 'decor') { if (!l2.fp.decor.includes(value)) l2.fp.decor.push(value); } else l2.fp[field] = value;
  const L = [{ src: skinOf(l2).src }, ...earLayer(l2)];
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
  top: 'Picking a top swaps out the dress and mermaid top.', bottom: 'Picking a bottom swaps out the dress and mermaid tail.',
  under: 'Basics always stay on under the clothes.', acc: 'Pick as many as you like.'
};
/* brings the drawer up to date without building it anew, so the keyboard focus, the scroll positions and the loaded
   pictures all stay as they are. Pieces of clothing carry a data-key, so each one is only ever compared with itself. */
const keyOf = n => n.dataset && n.dataset.key;
const patch = (a, b) => {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) { a.setAttribute(name, value); if (name === 'value') a.value = value; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  patchInside(a, b);
};
const patchInside = (a, b) => {
  const now = [...b.childNodes], keys = new Set(now.map(keyOf).filter(Boolean));
  [...a.childNodes].forEach(o => { if (keyOf(o) && !keys.has(keyOf(o))) o.remove(); });
  let o = a.firstChild;
  now.forEach(n => {
    if (!o || o.nodeName !== n.nodeName || keyOf(o) !== keyOf(n)) { a.insertBefore(n, o); return; }
    if (!o.isEqualNode(n)) patch(o, n);
    o = o.nextSibling;
  });
  while (o) { const next = o.nextSibling; o.remove(); o = next; }
};
const update = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; patchInside(el, document.importNode(t.content, true)); };

let shown = ''; /* the section the drawer was last drawn for */
const drawPane = () => {
  const lk = cur(), p = $('pane'), t = TABS.find(x => x.id === G.tab);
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
      h += sec('Lip colour', tints('fplip', 'lip', 'Lip colour', LIP_TINTS, lk.fp.lip, '#c8505e'));
      h += sec('Mouth', fpGrid(lk, 'mouth'));
      h += sec('Cheeks', fpGrid(lk, 'decor', { none: true }), { small: 'pick as many as you like' });
      h += sec('Ears', fpGrid(lk, 'ears', { none: true }));
    } else {
    h += sec('Expression', `<div class="grid">${EXPR.map(([e, n]) => `<button class="tile sq" data-act="face" data-k="expr" data-v="${e}" aria-pressed="${lk.face.expr === e}"><svg viewBox="114 78 72 66" aria-hidden="true">${Z.B.drawHead({ skin: skinOf(lk).avg, eyes: lk.face.eyes, hair: { color: '#5a3b26' }, face: Object.assign({}, lk.face, { expr: e }) })}</svg><span>${esc(tx(n))}</span></button>`).join('')}</div>`);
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
    h += sec('', chips(t.cat), { sticky: true, tight: true }) + sec('', grid(t.cat, t.id, { multi: true, filter: true }));
  } else {
    const st = lk[t.id], it = item(t.cat, st.id), dyed = C[t.cat].recolor !== false, filter = filtered(t.cat), colours = tintsOn(it, it ? st.tint : ''), now = it ? st.tint : tintOn(it, st.tint);
    if (dyed || filter) h += sec(dyed ? 'Colour' : '', `${dyed ? tintRow(t.id, colours.map(x => ({ ...x, f: tintFor(it, x.id) })), colours.some(x => x.id === now) ? now : '', it ? it.avg : '#d9a0b8') : ''}${filter ? chips(t.cat) : ''}`, { sticky: true, tight: filter, small: it ? it.name : 'pick a style' });
    h += sec(dyed && !filter ? 'Styles' : '', grid(t.cat, t.id, { filter }));
  }
  if (NOTES[t.id]) h += `<p class="note">${esc(tx(NOTES[t.id]))}</p>`;
  if (shown === t.id) update(p, h); else p.innerHTML = h;
  shown = t.id;
  p.setAttribute('aria-labelledby', `tab-${t.id}`);
  /* what scrolls sideways (many dolls, colours, kinds) shows the part with the chosen one */
  p.querySelectorAll('.dollcards.many, .row:not(.wrap)').forEach(row => {
    const c = row.querySelector('[aria-pressed="true"]'); if (!c) return;
    const at = c.getBoundingClientRect(), box = row.getBoundingClientRect();
    if (at.left < box.left || at.right > box.right) row.scrollLeft += at.left - box.left - (box.width - at.width) / 2;
  });
};

Object.assign(G, { drawPane, drawTabs, toggleFav, TABS });
})();
