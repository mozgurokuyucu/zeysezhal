/* zeysezhal: turns a look into picture layers, thumbnails and little portraits */
(() => {
'use strict';
const G = window.G, { FP, EYE_COLS, BROW_F, tintF, LIP_TINTS, C, HAIR, ART, W, H, U, Z, TINTS, LEG_CUT, tailSVG, merTopSVG, scene, fixLook, clone, esc, tx } = G;

const fpFind = (k, id) => FP[k].find(x => x.id === id);
/* stand-ins at draw time only (the saved choice is kept): a missing skin is drawn as "Fair" */
const skinOf = lk => ART.skins.find(s => s.id === lk.skin) || ART.skins[1];
const earLayer = lk => { const ear = fpFind('ears', lk.fp.ears); return ear ? [{ src: ear.src, f: skinOf(lk).f }] : []; };
const fpLayers = (lk, L) => {
  const f = lk.fp, ec = EYE_COLS.find(e => e.id === f.eye) || EYE_COLS[0];
  (f.decor || []).forEach(id => { const d = fpFind('decor', id); if (d) L.push({ src: d.src }); });
  const open = f.eyes === '1' || f.eyes === '4';
  if (open) { L.push({ src: FP.whites }); const p = fpFind('pupils', `${f.pupil}${ec.v}`); if (p) L.push({ src: p.src, f: ec.f }); }
  const e = fpFind('eyes', f.eyes); if (e) L.push({ src: e.src, f: skinOf(lk).f }); /* closed eyes have a lid of skin */
  const l = open && f.lash && fpFind('lashes', f.lash); if (l) L.push({ src: l.src });
  const b = fpFind('brows', f.brow); if (b) L.push({ src: b.src, f: BROW_F[lk.hair.tint] == null ? '' : BROW_F[lk.hair.tint] });
  const n = fpFind('nose', f.nose); if (n) L.push({ src: n.src });
  const m = fpFind('mouth', f.mouth); if (m) L.push({ src: m.src, f: tintF(LIP_TINTS, f.lip) });
};

/* ---- the layer stack for one look: list of {src, f, clip} images or {svg} markup ---- */
const item = (cat, id) => id && C[cat] && C[cat].items.find(i => i.id === id);
const faceMarkup = lk => {
  const hairTint = HAIR.find(t => t.id === lk.hair.tint) || HAIR[0];
  const f = { skin: skinOf(lk).avg, eyes: lk.face.eyes, hair: { color: hairTint.brow }, face: lk.face };
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g transform="translate(${199.75 * U} ${137.2 * U}) scale(${0.7 * U}) translate(-150 -96)">${Z.B.face(f)}</g></svg>`;
};
const layers = (lk, pid) => {
  const L = [];
  const add = (cat, st, part = 'src', list = TINTS) => { const it = item(cat, st.id); if (it && it[part]) L.push({ src: it[part], f: tintF(list, st.tint) }); };
  const mer = lk.mer.id && !lk.dress.id;
  add('wings', lk.wings); if (!mer) add('tail', lk.tail);
  if (lk.dress.id) add('dress', lk.dress, 'back');
  add('jacket', lk.jacket, 'back');
  /* a missing hairstyle or basics set gets a stand-in too */
  const hairIt = item('hair', lk.hair.id) || item('hair', '6');
  if (hairIt.back) L.push({ src: hairIt.back, f: tintF(HAIR, lk.hair.tint) });
  /* the body pictures have the basics baked in, so the doll is never drawn without them;
     under a mermaid top (an instant drawing) the version with only the bottom half is used */
  const skin = skinOf(lk);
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
  if (lk.fp.on) { L.push(...earLayer(lk)); fpLayers(lk, L); }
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
const lookPic = (lk, pid) => `<div class="lookpic"><svg class="bg" viewBox="0 0 600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${scene(lk.scene, pid + 's')}</svg>${cropBox(layerHTML(layers(lk, pid)), [80 * U, 40 * U, 240 * U, 288 * U]).replace('class="th"', 'class="th" style="position:absolute;inset:0;border-radius:0"').replace(/style="aspect-ratio:[^"]*"/, '')}</div>`;
/* little round faces: big with names in the preview, small and overlapping in the history */
const faces = (dolls, max, pfx, small) => `<div class="faces${small ? ' small' : ''}">${dolls.slice(0, max).map((d, i) => `<span class="face">${headPic(fixLook(clone(d)), pfx + i)}${small ? '' : `<b>${esc(String(d.name || tx('Doll')))}</b>`}</span>`).join('')}${dolls.length > max && !small ? `<span class="more">+${dolls.length - max}</span>` : ''}</div>`;

Object.assign(G, { layers, cropBox, thumb, headPic, skinOf, earLayer, fpLayers, layerHTML, item, lookPic, faces });
})();
