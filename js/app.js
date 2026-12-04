/* zeysezhal — game state and the wardrobe interface */
{
'use strict';
const Z = window.Z;
const $ = id => document.getElementById(id);
const KEY = 'zeysezhal.v1';
const MAX_DOLLS = 6;
const NOPAT = new Set(['glasses', 'earrings', 'necklace']);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const esc = Z.esc;
let uid = 0;
const nid = p => `${p}${++uid}`;

/* ---- the three starting dolls ---- */
const slots = (o = {}) => Object.fromEntries(Z.SLOTS.map(s => [s, Object.assign({ id: null }, o[s] || {})]));
const DEFAULTS = () => [
  { name: 'Zey', skin: '#f1c09e', eyes: '#8d7a3b', hair: { style: 'waves', color: '#3d2418', acc: '#ff5aa8' }, face: { expr: 'smile', lip: '#f06aa0', shadow: '#ff8cc6', blush: '#ff7aa8', freckles: false, mole: true }, scene: 'boutique', slots: slots({ dress: { id: 'sundress' }, shoes: { id: 'sneakers' }, earrings: { id: 'hoops' }, bag: { id: 'heartbag' } }) },
  { name: 'Sez', skin: '#f7c9a9', eyes: '#3a2418', hair: { style: 'afro', color: '#1f1a1c', acc: '#ffd23f' }, face: { expr: 'grin', lip: '#9c2a5a', shadow: '#e0b84f', blush: '#e0607a', freckles: false, mole: false }, scene: 'city', slots: slots({ top: { id: 'crop' }, bottom: { id: 'flares' }, shoes: { id: 'platforms' }, earrings: { id: 'stars' }, glasses: { id: 'heart' }, outer: { id: 'denimjacket', c: '#ff8cc6', p: 'solid' } }) },
  { name: 'Hal', skin: '#fde5d6', eyes: '#3f9b5a', hair: { style: 'bob', color: '#a33b20', acc: '#ff5aa8' }, face: { expr: 'smile', lip: '#d0516d', shadow: null, blush: '#ff9d7a', freckles: true, mole: false }, scene: 'garden', slots: slots({ top: { id: 'puff' }, bottom: { id: 'pleated', p: 'plaid', pc: '#e3263b', c: '#1f2e63' }, shoes: { id: 'maryjanes' }, legwear: { id: 'kneesocks' }, hat: { id: 'beret' }, extra: { id: 'puppy' } }) }
];
const NEW_NAMES = ['Lina', 'Mira', 'Ada', 'Nova', 'Ela', 'Defne', 'Ruby', 'Iris'];

let state;
let tab = 'dress';
const hist = [], fut = [];

const cur = () => state.dolls[state.cur];
const fixLook = lk => {
  lk.slots = Object.assign(slots(), lk.slots || {});
  if (lk.slots.extra.id && Z.ITEM_BY.wings[lk.slots.extra.id]) { lk.slots.wings = Object.assign({}, lk.slots.extra); lk.slots.extra = { id: null }; }
  lk.hair = Object.assign({ style: 'long', color: '#3d2418', acc: '#ff5aa8' }, lk.hair || {});
  lk.face = Object.assign({ expr: 'smile', lip: '#d0516d', shadow: null, blush: '#ff7aa8', freckles: false, mole: false }, lk.face || {});
  /* a skin colour from an older save that is no longer offered becomes the closest one on the list */
  const sk = String(lk.skin || '#f1c09e').toLowerCase();
  lk.skin = Z.SKIN.some(s => s[0] === sk) ? sk : Z.SKIN.reduce((a, s) => Math.abs(Z.lum(s[0]) - Z.lum(sk)) < Math.abs(Z.lum(a[0]) - Z.lum(sk)) ? s : a)[0];
  lk.eyes = lk.eyes || '#6b3e26'; lk.scene = Z.SCENE_BY[lk.scene] ? lk.scene : 'boutique';
  lk.name = String(lk.name || 'Doll').slice(0, 16);
  return lk;
};
const valid = s => s && Array.isArray(s.dolls) && s.dolls.length ? (s.dolls.forEach(fixLook), s.cur = Z.clamp(s.cur | 0, 0, s.dolls.length - 1), s.looks = Array.isArray(s.looks) ? s.looks : [], s) : null;
const load = () => { try { return valid(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: play on without saving */ } };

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

/* ---- drawing ---- */
const drawDoll = () => {
  const lk = cur();
  $('scene').innerHTML = Z.scene(lk.scene, 'sc');
  $('doll').innerHTML = Z.renderDoll(lk, 'dl');
  $('doll').setAttribute('aria-label', `${lk.name} is wearing ${describe(lk)}`);
};
const describe = lk => {
  const names = Z.SLOTS.map(s => lk.slots[s] && lk.slots[s].id && Z.ITEM_BY[s][lk.slots[s].id]).filter(Boolean).map(i => i.name.toLowerCase());
  return names.length ? names.join(', ') : 'her comfy basics';
};
const headSVG = (lk, id) => `<svg viewBox="84 18 132 132" aria-hidden="true">${Z.headOnly(lk, id)}</svg>`;
const drawDolls = () => {
  $('dolls').innerHTML = state.dolls.map((d, i) => `<button class="av" role="tab" data-doll="${i}" aria-selected="${i === state.cur}" aria-label="${esc(d.name)}">${headSVG(d, 'av' + i)}</button>`).join('') +
    (state.dolls.length < MAX_DOLLS ? `<button class="av add" id="adddoll" aria-label="Add a doll">+</button>` : '');
};
const tools = () => { $('undo').disabled = !hist.length; $('redo').disabled = !fut.length; };
const drawAll = () => { drawDoll(); drawDolls(); drawTabs(); drawPane(); tools(); };

/* sparkle burst where something changed */
const AT = { wings: 220, pjs: 300, tail: 500, top: 220, bottom: 380, dress: 320, outer: 240, shoes: 670, legwear: 520, hat: 40, glasses: 100, earrings: 120, necklace: 165, bag: 390, extra: 600, hair: 80, face: 110, skin: 300, scene: 300 };
const sparkle = (y = 300) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = Z.rng(Date.now() % 100000);
  let m = '';
  for (let i = 0; i < 7; i++) {
    const x = 150 + (r() - 0.5) * 170, yy = y + (r() - 0.5) * 120, s = 6 + r() * 8;
    m += `<path class="tw" style="animation-delay:${(i * 0.05).toFixed(2)}s" d="${Z.star(x, yy, s, s * 0.32, 4)}" fill="${i % 2 ? '#ffd23f' : '#ffffff'}" stroke="#e5307f" stroke-width="1"/>`;
  }
  $('sparkle').innerHTML = m;
};

/* ---- the tabs ---- */
const TABS = [
  { id: 'doll', label: 'Doll' }, { id: 'hair', label: 'Hair' }, { id: 'face', label: 'Face' },
  { id: 'dress', label: 'Dresses', slot: 'dress' }, { id: 'top', label: 'Tops', slot: 'top' }, { id: 'bottom', label: 'Bottoms', slot: 'bottom' },
  { id: 'mermaid', label: 'Mermaid', panels: [{ slot: 'tail', head: 'Tails', title: 'Tail colour' }, { slot: 'top', head: 'Mermaid tops', title: 'Top colour', filter: it => it.mermaid }] },
  { id: 'pjs', label: 'Pajamas', slot: 'pjs' },
  { id: 'outer', label: 'Jackets', slot: 'outer' }, { id: 'shoes', label: 'Shoes', slot: 'shoes' }, { id: 'legwear', label: 'Socks', slot: 'legwear' },
  { id: 'hat', label: 'Hats', slot: 'hat' },
  { id: 'jewelry', label: 'Jewelry', panels: [{ slot: 'earrings', head: 'Earrings', title: 'Earring colour' }, { slot: 'necklace', head: 'Necklaces', title: 'Necklace colour' }] },
  { id: 'glasses', label: 'Glasses', slot: 'glasses' }, { id: 'bag', label: 'Bags', slot: 'bag' },
  { id: 'wings', label: 'Wings', slot: 'wings' }, { id: 'extra', label: 'Pets', slot: 'extra' }, { id: 'scene', label: 'Scenes' }
];
const ICON_ITEM = { dress: 'ballgown', top: 'tee', bottom: 'jeans', mermaid: 'emerald', pjs: 'pjset', outer: 'blazer', shoes: 'pumps', legwear: 'stripes', hat: 'sunhat', glasses: 'heart', bag: 'handbag', wings: 'fairywings', extra: 'puppy', jewelry: 'hoops' };
const ICON_VB = { dress: '30 130 240 570', top: '64 140 172 180', bottom: '60 255 180 420', mermaid: '60 250 180 470', pjs: '40 130 220 520', outer: '46 140 208 220', shoes: '112 600 56 104', legwear: '96 380 108 320', hat: '70 10 160 92', glasses: '112 82 76 38', bag: '50 350 70 90', wings: '20 110 260 230', extra: '8 576 80 130', jewelry: '90 92 46 56' };
let tabIcons = null;
const drawTabs = () => {
  if (!tabIcons) {
    const base = fixLook(clone(DEFAULTS()[0]));
    tabIcons = {};
    TABS.forEach(t => {
      let inner = '', vb = '0 0 300 720';
      if (t.id === 'doll') { inner = Z.headOnly(base, 'ti-d'); vb = '86 30 128 128'; }
      else if (t.id === 'hair') { const lk = clone(base); lk.hair = { style: 'pony', color: '#e7c068', acc: '#ff5aa8' }; inner = Z.drawHairBack(lk, 'ti-h') + Z.drawHairFront(lk, 'ti-h2'); vb = '78 6 160 170'; }
      else if (t.id === 'face') { inner = Z.B.drawHead(base); vb = '116 80 68 62'; }
      else if (t.id === 'scene') { inner = Z.scene('beach', 'ti-s'); vb = '0 0 600 720'; }
      else { const slot = t.slot || t.panels[0].slot; inner = Z.thumb(base, slot, ICON_ITEM[t.id], 'ti-' + t.id).replace(Z.ghost(), ''); vb = ICON_VB[t.id]; }
      tabIcons[t.id] = `<svg viewBox="${vb}" preserveAspectRatio="xMidYMid ${t.id === 'scene' ? 'slice' : 'meet'}" aria-hidden="true">${inner}</svg>`;
    });
  }
  $('tabs').innerHTML = TABS.map(t => `<button class="tab" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-selected="${t.id === tab}">${tabIcons[t.id]}<span>${t.label}</span></button>`).join('');
};

/* ---- building blocks of the drawer ---- */
const swatches = (act, list, value, o = {}) => `<div class="row${o.wrap ? ' wrap' : ''}" role="group" aria-label="${esc(o.label || 'Colours')}">` +
  (o.none ? `<button class="sw none" data-act="${act}" data-v="" aria-pressed="${!value}" aria-label="None"></button>` : '') +
  list.map(([hex, name]) => `<button class="sw" style="--c:${hex}" data-act="${act}" data-v="${hex}" aria-pressed="${(value || '').toLowerCase() === hex}" aria-label="${esc(name)}" title="${esc(name)}"></button>`).join('') + '</div>';
const sec = (title, body, o = {}) => `<div class="sec${o.sticky ? ' sticky' : ''}">${title ? `<h3>${title}${o.small ? `<small>${o.small}</small>` : ''}</h3>` : ''}${body}</div>`;
const NONE_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="#e5307f" stroke-width="3"/><path d="M9.5 30.5l21-21" stroke="#e5307f" stroke-width="3"/></svg>';
const GROUP_ORDER = ['Skirts', 'Shorts', 'Trousers', 'Mermaid tops'];
const itemGrid = (lk, slot, filter) => {
  const sel = lk.slots[slot].id, vb = Z.VB[slot];
  const items = (Z.ITEMS[slot] || []).filter(it => !filter || filter(it));
  const tile = it => `<button class="tile" data-act="item" data-slot="${slot}" data-v="${it.id}" aria-pressed="${sel === it.id}"><svg viewBox="${it.vb || ITEM_VB[it.id] || vb}" aria-hidden="true">${Z.thumb(lk, slot, it.id, nid('t'))}</svg><span>${esc(it.name)}</span></button>`;
  const groups = [];
  items.forEach(it => { const name = filter ? '' : it.group || ''; let gr = groups.find(x => x.name === name); if (!gr) groups.push(gr = { name, list: [] }); gr.list.push(it); });
  const rank = n => n ? (GROUP_ORDER.indexOf(n) + 1 || 50) : 0;
  groups.sort((a, b) => rank(a.name) - rank(b.name));
  const none = `<button class="tile none" data-act="item" data-slot="${slot}" data-v="" aria-pressed="${!sel}">${NONE_SVG}<span>None</span></button>`;
  return groups.map((gr, i) => `${gr.name ? `<h3 class="gh">${esc(gr.name)}</h3>` : ''}<div class="grid">${i === 0 ? none : ''}${gr.list.map(tile).join('')}</div>`).join('');
};
const ITEM_VB = {
  umbrella: '20 290 130 410', balloon: '0 120 120 300', crossbody: '60 150 150 200', backpack: '60 150 180 200', icecream: '40 280 90 120', wand: '40 260 90 130', phone: '50 330 70 80', bouquet: '40 300 90 150', clutch: '40 330 90 80',
  puppy: '6 530 100 180', kitty: '6 530 100 180', bunnypet: '6 530 100 180', teddy: '170 600 120 120', fairywings: '0 100 300 320', angelwings: '0 100 300 300', butterfly: '0 100 300 320',
  veil: '40 20 220 520', witch: '62 -30 176 140', bunny: '62 -40 176 150', crown: '62 -10 176 120'
};
const paint = (lk, slot) => { const it = Z.ITEM_BY[slot][lk.slots[slot].id]; return it ? Z.slotPaint(lk, slot, it) : { c: lk.slots[slot].c, p: lk.slots[slot].p || 'solid', pc: lk.slots[slot].pc }; };
const patternTiles = (lk, slot) => {
  const { c, p, pc } = paint(lk, slot);
  return `<div class="grid">${Z.PATTERNS.map(pt => {
    const id = nid('pt');
    const defs = pt.make ? pt.make(id, pc || '#ffffff') : '';
    return `<button class="tile sq" data-act="pat" data-slot="${slot}" data-v="${pt.id}" aria-pressed="${p === pt.id}"><svg viewBox="0 0 40 40" aria-hidden="true"><defs>${defs}</defs><rect x="3" y="3" width="34" height="34" rx="9" fill="${c || '#fff'}" stroke="#3a143026"/>${defs ? `<rect x="3" y="3" width="34" height="34" rx="9" fill="url(#${id})"/>` : ''}</svg><span>${esc(pt.name)}</span></button>`;
  }).join('')}</div>`;
};
const slotPanel = (lk, slot, o = {}) => {
  const it = Z.ITEM_BY[slot][lk.slots[slot].id];
  const { c, pc } = paint(lk, slot);
  let h = sec(o.title || 'Colour', swatches('color', Z.COLORS, it ? c : lk.slots[slot].c, { label: 'Colour' }), { sticky: !o.title, small: it ? esc(it.name) : 'pick a style' });
  const grouped = !o.filter && (Z.ITEMS[slot] || []).every(i => i.group);
  h += sec(o.title || grouped ? '' : 'Styles', itemGrid(lk, slot, o.filter));
  if (it && !NOPAT.has(slot)) {
    h += sec('Print', patternTiles(lk, slot));
    h += sec('Print & trim colour', swatches('pcolor', Z.COLORS, pc, { wrap: true, label: 'Print colour' }));
  }
  return h.replace(/data-act="(color|pcolor)"/g, `data-act="$1" data-slot="${slot}"`);
};
const NOTES = {
  dress: 'Picking a dress swaps out tops, bottoms, pajamas and mermaid tails.',
  pjs: 'Pajamas swap out dresses, tops, bottoms and tails. Find a sleep cap in Hats and a sleep mask in Glasses.',
  top: 'Picking a top swaps out dresses and pajamas. Seashell and scale tops are at the end.',
  bottom: 'Picking a bottom swaps out dresses, pajamas and mermaid tails.'
};
const EXPR = [['smile', 'Smile'], ['grin', 'Big smile'], ['happy', 'Giggle'], ['wink', 'Wink'], ['pout', 'Pout'], ['wow', 'Wow'], ['calm', 'Calm']];

const drawPane = () => {
  const lk = cur(), p = $('pane'), keep = p.scrollTop;
  const t = TABS.find(x => x.id === tab) || TABS[0];
  let h = '';
  if (t.id === 'doll') {
    h += sec('Dolls', `<div class="dollcards">${state.dolls.map((d, i) => `<button class="dc" data-act="doll" data-v="${i}" aria-pressed="${i === state.cur}">${headSVG(d, 'dc' + i)}<span>${esc(d.name)}</span></button>`).join('')}${state.dolls.length < MAX_DOLLS ? `<button class="dc add" data-act="adddoll"><b>+</b><span>New doll</span></button>` : ''}</div>`);
    h += sec('', `<div class="field"><label for="doll-name">Name</label><input id="doll-name" maxlength="16" value="${esc(lk.name)}" autocomplete="off"></div>`);
    h += sec('Skin', swatches('skin', Z.SKIN, lk.skin, { wrap: true, label: 'Skin' }));
    h += sec('Eyes', swatches('eyes', Z.EYES, lk.eyes, { wrap: true, label: 'Eyes' }));
    h += sec('', `<div class="row wrap"><button class="chip" data-act="fresh">Start a fresh outfit</button>${state.dolls.length > 1 ? `<button class="chip danger" data-act="remove">Remove ${esc(lk.name)}</button>` : ''}</div><p class="note">Every doll keeps her own outfit. Your dolls and looks are saved on this device.</p>`);
  } else if (t.id === 'hair') {
    const st = Z.HAIR_BY[lk.hair.style];
    h += sec('Hair colour', swatches('hair.color', Z.HAIRC, lk.hair.color, { label: 'Hair colour' }), { sticky: true, small: st ? esc(st.name) : '' });
    h += sec('Styles', `<div class="grid">${Z.HAIR.map(hs => { const l2 = clone(lk); l2.hair.style = hs.id; const id = nid('h'); return `<button class="tile" data-act="hair.style" data-v="${hs.id}" aria-pressed="${lk.hair.style === hs.id}"><svg viewBox="${Z.VB.hair}" aria-hidden="true">${Z.headOnly(l2, id)}</svg><span>${esc(hs.name)}</span></button>`; }).join('')}</div>`);
    if (st && (st.acc || st.beads)) h += sec(st.beads ? 'Bead colour' : 'Hair tie colour', swatches('hair.acc', Z.COLORS, lk.hair.acc, { wrap: true, label: 'Hair accessory colour' }));
  } else if (t.id === 'face') {
    h += sec('Expression', `<div class="grid">${EXPR.map(([e, n]) => { const l2 = clone(lk); l2.face.expr = e; return `<button class="tile sq" data-act="face.expr" data-v="${e}" aria-pressed="${lk.face.expr === e}"><svg viewBox="${Z.VB.face}" aria-hidden="true">${Z.B.drawHead(l2)}</svg><span>${n}</span></button>`; }).join('')}</div>`);
    h += sec('Lips', swatches('face.lip', Z.LIPS, lk.face.lip, { wrap: true, label: 'Lip colour' }));
    h += sec('Eyeshadow', swatches('face.shadow', Z.SHADOWS, lk.face.shadow, { wrap: true, none: true, label: 'Eyeshadow' }));
    h += sec('Blush', swatches('face.blush', Z.BLUSH, lk.face.blush, { wrap: true, none: true, label: 'Blush' }));
    h += sec('Little details', `<div class="row wrap"><button class="chip" data-act="face.freckles" aria-pressed="${!!lk.face.freckles}">Freckles</button><button class="chip" data-act="face.mole" aria-pressed="${!!lk.face.mole}">Beauty mark</button></div>`);
  } else if (t.id === 'scene') {
    h += sec('Backdrops', `<div class="grid wide">${Z.SCENES.map(s => `<button class="tile backdrop" data-act="scene" data-v="${s.id}" aria-pressed="${lk.scene === s.id}"><svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Z.scene(s.id, nid('s'))}</svg><span>${esc(s.name)}</span></button>`).join('')}</div>`);
  } else if (t.panels) {
    t.panels.forEach(pn => { h += sec(pn.head, '') + slotPanel(lk, pn.slot, { title: pn.title, filter: pn.filter }); });
    if (t.id === 'mermaid') h += `<p class="note">A tail swaps out bottoms, dresses and pajamas, and hides shoes and socks. Try the Under the sea backdrop, the shell crown in Hats and the frilly wings in Wings.</p>`;
  } else {
    h += slotPanel(lk, t.slot);
    if (NOTES[t.slot]) h += `<p class="note">${NOTES[t.slot]}</p>`;
  }
  p.innerHTML = h;
  p.scrollTop = keep;
};

/* ---- actions ---- */
const CLEARS = { dress: ['top', 'bottom', 'pjs', 'tail'], pjs: ['top', 'bottom', 'dress', 'tail'], top: ['dress', 'pjs'], bottom: ['dress', 'pjs', 'tail'], tail: ['bottom', 'dress', 'pjs'] };
const setPath = (lk, path, v) => { const k = path.split('.'); let o = lk; while (k.length > 1) o = o[k.shift()]; o[k[0]] = v; };
const act = (a, el) => {
  const v = el.dataset.v, slot = el.dataset.slot;
  switch (a) {
    case 'item': change(lk => {
      const s = lk.slots[slot];
      s.id = v ? (s.id === v ? null : v) : null;
      if (s.id) (CLEARS[slot] || []).forEach(k => { lk.slots[k].id = null; });
    }, { at: AT[slot] }); break;
    case 'color': change(lk => { const s = lk.slots[slot]; const it = Z.ITEM_BY[slot][s.id]; if (it && !s.c) { const pt = Z.slotPaint(lk, slot, it); s.p = pt.p; s.pc = pt.pc; } s.c = v; }, { at: AT[slot] }); break;
    case 'pat': change(lk => { const s = lk.slots[slot]; const it = Z.ITEM_BY[slot][s.id]; if (it) { const pt = Z.slotPaint(lk, slot, it); s.c = pt.c; s.pc = pt.pc; } s.p = v; }, { at: AT[slot] }); break;
    case 'pcolor': change(lk => { const s = lk.slots[slot]; const it = Z.ITEM_BY[slot][s.id]; if (it) { const pt = Z.slotPaint(lk, slot, it); s.c = pt.c; s.p = pt.p === 'solid' && it.pc == null ? (Z.PATTERNS.some(x => x.id === s.p) ? s.p : 'solid') : pt.p; } s.pc = v; }, { at: AT[slot] }); break;
    case 'skin': case 'eyes': case 'hair.color': case 'hair.style': case 'hair.acc': case 'face.lip': case 'face.expr': case 'face.shadow': case 'face.blush':
      change(lk => setPath(lk, a, v || null), { at: AT[a.split('.')[0]] || 120, dolls: true }); break;
    case 'face.freckles': case 'face.mole': change(lk => setPath(lk, a, !lk.face[a.split('.')[1]]), { at: 110, dolls: true }); break;
    case 'scene': change(lk => { lk.scene = v; }, { spark: false }); break;
    case 'doll': switchDoll(+v); break;
    case 'adddoll': addDoll(); break;
    case 'fresh': change(lk => { lk.slots = slots(); }, { at: 300 }); break;
    case 'remove':
      if (el.dataset.sure) {
        hist.push(snap()); fut.length = 0;
        state.dolls.splice(state.cur, 1); state.cur = Math.max(0, state.cur - 1); save(); drawAll();
      } else { el.dataset.sure = '1'; el.textContent = `Tap again to remove ${cur().name}`; }
      break;
  }
};
const switchDoll = i => { if (i === state.cur || !state.dolls[i]) return; state.cur = i; save(); drawAll(); sparkle(300); };
const addDoll = () => {
  if (state.dolls.length >= MAX_DOLLS) return;
  hist.push(snap()); fut.length = 0;
  const used = new Set(state.dolls.map(d => d.name));
  const lk = fixLook({ name: NEW_NAMES.find(n => !used.has(n)) || 'Doll', skin: pick(Z.SKIN)[0], eyes: pick(Z.EYES)[0], hair: { style: pick(Z.HAIR).id, color: pick(Z.HAIRC)[0], acc: pick(Z.COLORS)[0] }, face: { expr: 'smile', lip: pick(Z.LIPS)[0], blush: '#ff7aa8' }, scene: pick(Z.SCENES).id });
  state.dolls.push(lk); state.cur = state.dolls.length - 1;
  surpriseOutfit(lk);
  save(); drawAll(); sparkle(300);
};
const surpriseOutfit = lk => {
  const s = slots();
  const col = () => pick(Z.COLORS)[0];
  const put = (slot, prob = 1) => {
    if (Math.random() > prob) return;
    const it = pick(Z.ITEMS[slot]);
    s[slot] = { id: it.id };
    if (Math.random() < 0.5) s[slot].c = col();
    if (!NOPAT.has(slot) && Math.random() < 0.22) { s[slot].c = s[slot].c || it.c; s[slot].p = pick(Z.PATTERNS.slice(1)).id; s[slot].pc = col(); }
  };
  const r = Math.random();
  if (r < 0.1) { put('tail'); s.top = { id: pick(Z.ITEMS.top.filter(i => i.mermaid)).id }; }
  else if (r < 0.18) put('pjs');
  else if (r < 0.55) put('dress');
  else { put('top'); put('bottom'); }
  put('shoes'); put('outer', 0.25); put('legwear', 0.25); put('hat', 0.32); put('earrings', 0.7); put('necklace', 0.4); put('glasses', 0.12); put('bag', 0.4); put('wings', 0.18); put('extra', 0.15);
  lk.slots = s;
  if (Math.random() < 0.5) lk.hair.style = pick(Z.HAIR).id;
  if (Math.random() < 0.25) lk.hair.color = pick(Z.HAIRC)[0];
  if (Math.random() < 0.5) lk.face.expr = pick(EXPR)[0];
  if (Math.random() < 0.6) lk.scene = pick(Z.SCENES).id;
};

/* ---- dialogs: saved looks and pictures ---- */
const modal = $('modal');
const openModal = (title, html) => {
  $('modal-title').textContent = title; $('mbody').innerHTML = html;
  if (modal.showModal) { if (!modal.open) modal.showModal(); } else modal.setAttribute('open', '');
};
const closeModal = () => { if (modal.close) modal.close(); else modal.removeAttribute('open'); };
const drawLooks = () => {
  const L = state.looks;
  openModal('Saved looks', `<div class="actions" style="margin-top:0"><button class="btn" data-act="savelook">Save ${esc(cur().name)}'s look</button></div>` +
    (L.length ? `<p class="note">Tap a look to dress ${esc(cur().name)} in it.</p><div class="lookgrid">${L.map((l, i) => `<div class="look"><button class="look" style="border:0;width:100%" data-act="wear" data-v="${i}" aria-label="Wear look ${i + 1}"><svg viewBox="0 0 600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Z.scene(l.look.scene, nid('ls'))}<g transform="translate(150,0)">${Z.renderDoll(fixLook(l.look), nid('lk'))}</g></svg></button><button class="del" data-act="dellook" data-v="${i}" aria-label="Delete look ${i + 1}">&times;</button></div>`).join('')}</div>`
      : `<p class="empty">No saved looks yet. Dress a doll up, then save the outfit here to wear it again later.</p>`));
};
const photo = async () => {
  openModal('Picture time', '<p class="empty">Developing your picture…</p>');
  const svg = Z.composite(cur(), 'ph', 1200, 1440);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const show = (src, isPng) => {
    $('mbody').innerHTML = `<img class="snap" src="${src}" alt="${esc(cur().name)} wearing ${esc(describe(cur()))}"><p class="note">Press and hold the picture (or right-click it) to save or share it.</p><div class="actions">${isPng ? `<a class="btn" id="dl" href="${src}" download="${esc(cur().name.toLowerCase())}-zeysezhal.png">Download</a>` : ''}<button class="btn alt" data-act="close">Done</button></div>`;
  };
  try {
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = bad; img.src = url; });
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1440;
    const ctx = cv.getContext('2d'); ctx.drawImage(img, 0, 0, 1200, 1440);
    ctx.font = '400 54px Shrikhand, Georgia, serif'; ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b81d63'; ctx.lineWidth = 10; ctx.textAlign = 'right';
    ctx.strokeText('zeysezhal', 1160, 1400); ctx.fillText('zeysezhal', 1160, 1400);
    show(cv.toDataURL('image/png'), true);
  } catch (e) { show(url, false); }
};

/* ---- wiring ---- */
const init = () => {
  $('gdefs').innerHTML = Z.GLOBAL_DEFS;
  drawAll();
  $('pane').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); });
  $('pane').addEventListener('change', e => {
    if (e.target.id === 'doll-name') { const v = e.target.value.trim().slice(0, 16); if (v && v !== cur().name) change(lk => { lk.name = v; }, { dolls: true, spark: false }); }
  });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab; $('pane').scrollTop = 0;
    document.querySelectorAll('.tab').forEach(x => x.setAttribute('aria-selected', x.dataset.tab === tab));
    drawPane();
    b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
  });
  $('tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex(t => t.id === tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    $('tab-' + n.id).click(); $('tab-' + n.id).focus();
  });
  $('dolls').addEventListener('click', e => { const b = e.target.closest('[data-doll]'); if (b) switchDoll(+b.dataset.doll); else if (e.target.closest('#adddoll')) addDoll(); });
  $('undo').addEventListener('click', () => restore(hist, fut));
  $('redo').addEventListener('click', () => restore(fut, hist));
  $('shuffle').addEventListener('click', () => change(surpriseOutfit, { at: 300, dolls: true }));
  $('looks').addEventListener('click', drawLooks);
  $('photo').addEventListener('click', photo);
  $('show').addEventListener('click', () => { $('app').classList.add('showing'); sparkle(200); $('exitshow').focus(); });
  $('exitshow').addEventListener('click', () => $('app').classList.remove('showing'));
  $('mclose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) return closeModal();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = +b.dataset.v;
    if (a === 'close') closeModal();
    if (a === 'savelook') { state.looks.unshift({ look: clone(cur()), t: Date.now() }); state.looks = state.looks.slice(0, 40); save(); drawLooks(); }
    if (a === 'dellook') { state.looks.splice(v, 1); save(); drawLooks(); }
    if (a === 'wear' && state.looks[v]) { const L = clone(state.looks[v].look); change(lk => { lk.slots = L.slots; lk.hair = L.hair; lk.face = L.face; lk.scene = L.scene; fixLook(lk); }, { dolls: true, at: 300 }); closeModal(); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('app').classList.contains('showing')) $('app').classList.remove('showing');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.closest('input')) { e.preventDefault(); e.shiftKey ? restore(fut, hist) : restore(hist, fut); }
  });
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => state); } catch (e) { /* not hosted with hot reload */ }
};

const start = data => {
  state = valid(clone(data && data.dolls ? data : {})) || load() || { dolls: DEFAULTS(), cur: 0, looks: [] };
  state.dolls.forEach(fixLook);
  save();
  init();
};
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
}
