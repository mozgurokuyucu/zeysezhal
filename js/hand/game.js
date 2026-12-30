/* zeysezhal: the game itself: drawing the stage, changes with undo, buttons, starting up */
(() => {
'use strict';
const G = window.G, {
  Z, ART, C, MAX_DOLLS, $, esc, pick, clone, scene, tx, fx, LANG_KEY, HAIR, EYE_COLS, LIP_TINTS,
  FP, LOOK, DEFAULTS, NEW_NAMES, SAVE_KEY, SAVE_VERSION, FILE_SAVED_KEY, fixLook, validSave, migrate, surpriseOutfit, tintOn, item,
  cur, hist, fut, snap, ls, saved, save, pull, loadSave, addBackup, readBackups, remember, keepMine, readCode, saveFile, copyText, backupCode, addDolls,
  layers, layerHTML, headPic, photo, TABS, drawTabs, drawPane, toggleFav,
  modal, closeModal, redrawModal, toast, drawLooks, saveLook, describeSave, ago, needsHome, openFile, drawPreview, drawSaveHub, drawHistory,
  askClassic, bringBackClassic, keepOffline
} = G;

let started = false;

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
  $('doll').setAttribute('aria-label', fx('dressedUp', lk.name));
};
/* the avatars along the top: with many dolls, only the ones whose picture changed are redrawn */
const avPics = new WeakMap();
const drawDolls = () => {
  const box = $('dolls'), btns = [...box.querySelectorAll('[data-doll]')];
  btns.slice(G.state.dolls.length).forEach(b => b.remove());
  G.state.dolls.forEach((d, i) => {
    let b = btns[i];
    if (!b) { b = document.createElement('button'); b.className = 'av'; b.setAttribute('role', 'tab'); b.dataset.doll = i; box.appendChild(b); }
    const pic = headPic(d, 'av' + i);
    if (avPics.get(b) !== pic) { b.innerHTML = pic; avPics.set(b, pic); }
    b.setAttribute('aria-selected', i === G.state.cur); b.setAttribute('aria-label', d.name); b.title = d.name;
  });
  $('adddoll').hidden = G.state.dolls.length >= MAX_DOLLS;
};
const showCurrentAvatar = () => { const b = $('dolls').querySelector('[aria-selected="true"]'); if (b) b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); };
const tools = () => { $('undo').disabled = !hist.length; $('redo').disabled = !fut.length; };
const sparkle = (y = 450) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = Z.rng(Date.now() % 100000);
  let m = '';
  for (let i = 0; i < 7; i++) { const x = 300 + (r() - 0.5) * 300, yy = y + (r() - 0.5) * 200, s = 10 + r() * 12; m += `<path class="tw" style="animation-delay:${(i * 0.05).toFixed(2)}s" d="${Z.star(x, yy, s, s * 0.32, 4)}" fill="${i % 2 ? '#ffd23f' : '#ffffff'}" stroke="#e5307f" stroke-width="1.4"/>`; }
  $('sparkle').innerHTML = m;
};
const AT = { top: 330, bottom: 560, dress: 450, jacket: 350, shoes: 820, socks: 700, acc: 300, bag: 520, head: 140, wings: 340, tail: 600, ears: 120, under: 380, hair: 160, face: 170, mer: 600, skin: 450 };

/* ---- changes, undo, redo ---- */
const change = (fn, o = {}) => {
  hist.push(snap()); if (hist.length > 80) hist.shift(); fut.length = 0;
  fn(cur());
  save(); drawDoll(); if (o.pane !== false) drawPane(); if (o.dolls) drawDolls();
  if (o.spark !== false) sparkle(o.at);
  tools();
};
const restore = (from, to) => {
  if (!from.length) return;
  const s = JSON.parse(from.pop()), looks = G.state.looks;
  to.push(snap(s.look ? { look: s.look, at: s.at, gone: !s.gone } : {}));
  G.state.dolls = s.dolls.map(fixLook); G.state.cur = s.cur;
  if (s.look && s.gone) looks.splice(Math.min(s.at, looks.length), 0, s.look); /* a deleted look comes back to its place */
  else if (s.look) { const i = looks.findIndex(l => JSON.stringify(l) === JSON.stringify(s.look)); if (i >= 0) looks.splice(i, 1); }
  save(); drawAll();
};
const deleteLook = i => {
  const look = G.state.looks[i]; if (!look) return;
  addBackup('Before deleting a saved look');
  hist.push(snap({ look, at: i, gone: true })); fut.length = 0;
  G.state.looks.splice(i, 1);
  save(); tools();
};
/* the Save button ticks green each time the game has saved itself, and keeps a red mark for as long as it cannot */
let savedTimer = 0, warned = false;
const nameSave = () => { const b = $('savebtn'), label = tx(saved.ok ? 'Save & load' : 'Save & load: your dolls are not being saved'); b.setAttribute('aria-label', label); b.title = label; };
const showSaved = ok => {
  const b = $('savebtn');
  b.classList.toggle('unsaved', !ok); nameSave();
  if (ok && started) { b.classList.add('saved'); clearTimeout(savedTimer); savedTimer = setTimeout(() => b.classList.remove('saved'), 1300); }
  if (!ok) b.classList.remove('saved');
  if (!ok && !warned) { warned = true; toast(tx('NOT_SAVED'), tx('What can I do?'), () => drawSaveHub(), 0); }
};
/* the same game may be open in another tab: whatever it saved is taken over here */
const sync = () => { if (G.state && pull()) { drawAll(); redrawModal(); } };
const drawAll = () => { drawDoll(); drawDolls(); drawTabs(); drawPane(); tools(); };

/* ---- actions ---- */
const act = (a, el) => {
  const k = el.dataset.k, v = el.dataset.v;
  if (a === 'item') change(lk => {
    const st = lk[k];
    st.id = v ? (st.id === v && C[el.dataset.cat].optional !== false ? null : v) : null;
    if (st.id && k !== 'hair' && 'tint' in st) st.tint = tintOn(item(el.dataset.cat, st.id), st.tint);
    if (st.id && k === 'dress') { lk.top.id = null; lk.bottom.id = null; lk.mer.id = null; lk.mer.top = null; }
    if (st.id && k === 'top') { lk.dress.id = null; lk.mer.top = null; }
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
  if (a === 'mertop') change(lk => { lk.mer.top = v || null; if (v) { lk.dress.id = null; lk.top.id = null; } }, { at: 340 });
  if (a === 'mer') change(lk => { lk.mer[k] = v; }, { at: k === 'c' ? AT.mer : 340 });
  if (a === 'filter') { G.filter[k] = v; drawPane(); $('pane').scrollTop = 0; }
  if (a === 'fav') {
    toggleFav(k, v); drawPane();
    /* taken off the list of favourites: the piece is gone from the drawer, so the keyboard goes on from its start */
    if (!el.isConnected) ($('pane').querySelector('.fav') || $('pane').querySelector('.chips [aria-pressed="true"]')).focus({ preventScroll: true });
  }
  if (a === 'scene') change(lk => { lk.scene = v; }, { spark: false });
  if (a === 'doll') switchDoll(+v);
  if (a === 'adddoll') addDoll();
  if (a === 'backups') drawSaveHub();
  if (a === 'lang') setLang(v);
  /* backup reasons are stored in English and translated when shown (reasonText) */
  if (a === 'fresh') addBackup(`Before a fresh outfit for ${cur().name}`);
  if (a === 'fresh') change(lk => { const f = LOOK({}); ['top', 'bottom', 'dress', 'jacket', 'shoes', 'socks', 'acc', 'bag', 'head', 'wings', 'tail', 'ears', 'mer'].forEach(s => { lk[s] = f[s]; }); });
  if (a === 'remove') {
    if (el.dataset.sure) { addBackup(`Before removing ${cur().name}`); hist.push(snap()); fut.length = 0; G.state.dolls.splice(G.state.cur, 1); G.state.cur = Math.max(0, G.state.cur - 1); save(); drawAll(); }
    else { el.dataset.sure = '1'; el.textContent = fx('removeAsk', cur().name); }
  }
};
const switchDoll = i => { if (i === G.state.cur || !G.state.dolls[i]) return; G.state.cur = i; save(); drawAll(); sparkle(); showCurrentAvatar(); };
const addDoll = () => {
  if (G.state.dolls.length >= MAX_DOLLS) return;
  hist.push(snap()); fut.length = 0;
  const lk = LOOK({ name: newName(), skin: pick(ART.skins).id, hair: { id: pick(C.hair.items).id, tint: pick(HAIR).id }, face: { expr: 'smile', eyes: pick(Z.EYES)[0], lip: pick(Z.LIPS)[0], shadow: null, blush: '#ff7aa8' },
    fp: { on: true, eyes: '1', pupil: String(1 + Math.floor(Math.random() * 5)), eye: pick(EYE_COLS).id, lash: pick(FP.lashes).id, brow: pick(FP.brows).id, nose: pick(FP.nose).id, mouth: pick(FP.mouth.slice(0, 6)).id, lip: pick(LIP_TINTS).id, decor: [pick(['1', '2', '3'])], ears: '1' } });
  surpriseOutfit(lk);
  G.state.dolls.push(fixLook(lk)); G.state.cur = G.state.dolls.length - 1;
  save(); drawAll(); sparkle(); showCurrentAvatar();
};
/* a name no other doll has: the list first, then "Doll 2", "Doll 3" ... */
const newName = () => {
  const used = new Set(G.state.dolls.map(d => d.name));
  const n = NEW_NAMES.find(x => !used.has(x));
  if (n) return n;
  for (let i = 2; ; i++) { const s = tx(`Doll ${i}`); if (!used.has(s)) return s; }
};
/* on phones the wardrobe can be pulled up over a part of the stage: by dragging its handle, or with a tap on it */
const nameGrab = () => { const l = tx($('app').classList.contains('tall') ? 'Make the wardrobe smaller' : 'Make the wardrobe bigger'); $('grab').setAttribute('aria-label', l); $('grab').title = l; };
const pullUp = tall => { $('app').classList.toggle('tall', tall); nameGrab(); };
const drawer = () => {
  const app = $('app'), grab = $('grab'), closet = grab.parentNode;
  let from = null, moved = false;
  const end = e => {
    if (!from) return;
    const up = from.y - e.clientY, tall = app.classList.contains('tall');
    from = null; app.classList.remove('dragging'); app.style.removeProperty('--drawer');
    if (moved && e.type === 'pointerup') pullUp(tall ? up > -40 : up > 40);
  };
  grab.addEventListener('pointerdown', e => { from = { y: e.clientY, h: closet.offsetHeight + parseFloat(getComputedStyle(closet).marginTop) }; moved = false; grab.setPointerCapture(e.pointerId); });
  grab.addEventListener('pointermove', e => {
    if (!from || (!moved && Math.abs(e.clientY - from.y) < 6)) return;
    moved = true; app.classList.add('dragging');
    app.style.setProperty('--drawer', `${Z.clamp(from.h + from.y - e.clientY, app.offsetHeight * .3, app.offsetHeight * .8)}px`);
  });
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  grab.addEventListener('click', () => { if (!moved) pullUp(!app.classList.contains('tall')); moved = false; });
};
/* switching language redraws every piece of text */
const STATIC_TEXT = [['undo', 'Undo', 'Undo'], ['redo', 'Redo', 'Redo'], ['savebtn', 'Save & load', 'Save'], ['shuffle', 'Surprise outfit', 'Surprise'], ['looks', 'Saved looks', 'Looks'], ['photo', 'Take a picture', 'Photo'], ['show', 'Runway show', 'Show']];
const applyLang = () => {
  document.documentElement.lang = G.lang;
  STATIC_TEXT.forEach(([id, label, short]) => { const b = $(id); b.setAttribute('aria-label', tx(label)); b.title = tx(label); b.querySelector('span').textContent = tx(short); });
  nameSave();
  $('exitshow').textContent = tx('Back to the closet');
  $('dolls').setAttribute('aria-label', tx('Your dolls'));
  $('adddoll').setAttribute('aria-label', tx('Add a doll')); $('adddoll').title = tx('Add a doll');
  nameGrab();
  document.querySelector('.closet').setAttribute('aria-label', tx('Wardrobe'));
  $('tabs').setAttribute('aria-label', tx('Wardrobe sections'));
  $('mclose').setAttribute('aria-label', tx('Close'));
  $('langcode').textContent = G.lang === 'tr' ? 'TR' : 'EN';
  const l = G.lang === 'tr' ? 'Dil: Türkçe. English için dokun.' : 'Language: English. Tap for Türkçe.';
  $('lang').setAttribute('aria-label', l); $('lang').title = l;
};
const setLang = l => {
  if (l === G.lang || !(l === 'en' || (window.ZI18N && window.ZI18N[l]))) return;
  G.lang = l;
  ls.set(LANG_KEY, l);
  applyLang(); drawAll();
};
const lookToDoll = i => {
  const l = G.state.looks[i]; if (!l || G.state.dolls.length >= MAX_DOLLS) return;
  hist.push(snap()); fut.length = 0;
  const lk = fixLook(clone(l.look));
  if (G.state.dolls.some(d => d.name === lk.name)) lk.name = newName();
  G.state.dolls.push(lk); G.state.cur = G.state.dolls.length - 1;
  save(); drawAll(); sparkle(); showCurrentAvatar(); closeModal();
};
const useSave = (raw, reason) => {
  remember(reason);
  G.state = Object.assign(migrate(raw), keepMine(raw));
  hist.length = 0; fut.length = 0;
  save('After restoring'); drawAll(); showCurrentAvatar();
};
const undoLast = () => {
  if (!G.undoData) return;
  const back = G.undoData; G.undoData = null;
  addBackup('Before undoing');
  G.state = Object.assign(migrate(back), keepMine(back));
  hist.length = 0; fut.length = 0;
  save('After undoing'); drawAll(); showCurrentAvatar();
};

/* on iPhone, players who came back are told now and then how to keep their dolls (the full steps are in Save & load) */
const HOME_KEY = 'zeysezhal.homehint', HOME_EVERY = 14 * 86400 * 1000;
const suggestHome = () => {
  if (!returning || !saved.ok || !needsHome() || Date.now() - (+ls.get(HOME_KEY) || 0) < HOME_EVERY) return;
  ls.set(HOME_KEY, String(Date.now()));
  toast(tx('HOME_HINT'), tx('Show me how'), () => drawSaveHub(), 0);
};

/* ---- wiring ---- */
let returning = false; /* this device already had dolls when the game opened */
const start = async data => {
  if (validSave(data)) G.state = migrate(data);
  else {
    const got = await loadSave();
    if (got) {
      returning = true;
      G.state = migrate(got.raw);
      /* keep an untouched copy of anything that came from an older save before upgrading it */
      if (got.src !== 'main' && got.src !== 'idb' || (got.raw.version || 1) < SAVE_VERSION) addBackup(got.src === 'backup' ? 'Recovered from a backup' : 'Before the update', got.raw);
    } else G.state = migrate({ dolls: DEFAULTS(), version: SAVE_VERSION });
  }
  pull(); /* another tab may have saved while this one was loading */
  save();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* not supported */ }
  addEventListener('storage', e => { if (e.key === SAVE_KEY) sync(); });
  addEventListener('pageshow', sync); addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  applyLang();
  drawAll();
  showCurrentAvatar();
  started = true;
  askClassic();
  suggestHome();
  keepOffline(returning);
  $('lang').addEventListener('click', () => setLang(G.lang === 'tr' ? 'en' : 'tr'));
  $('pane').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act, b); });
  $('pane').addEventListener('change', e => { if (e.target.id === 'doll-name') { const v = e.target.value.trim().slice(0, 16); if (v && v !== cur().name) change(lk => { lk.name = v; }, { dolls: true, spark: false }); } });
  $('tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    G.tab = b.dataset.tab; $('pane').scrollTop = 0;
    drawTabs(); drawPane();
    b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  });
  $('tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = TABS.findIndex(t => t.id === G.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    $('tab-' + n.id).click(); $('tab-' + n.id).focus();
  });
  $('dolls').addEventListener('click', e => { const b = e.target.closest('[data-doll]'); if (b) switchDoll(+b.dataset.doll); });
  $('adddoll').addEventListener('click', addDoll);
  drawer();
  $('undo').addEventListener('click', () => restore(hist, fut));
  $('redo').addEventListener('click', () => restore(fut, hist));
  $('shuffle').addEventListener('click', () => change(surpriseOutfit, { dolls: true }));
  $('looks').addEventListener('click', () => drawLooks());
  $('savebtn').addEventListener('click', () => drawSaveHub());
  $('photo').addEventListener('click', photo);
  $('show').addEventListener('click', () => { $('app').classList.add('showing'); sparkle(300); $('exitshow').focus(); });
  $('exitshow').addEventListener('click', () => $('app').classList.remove('showing'));
  $('mclose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => {
    if (e.target === modal) return closeModal();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, v = +b.dataset.v;
    if (a === 'close') closeModal();
    if (a === 'open-backups') drawSaveHub();
    if (a === 'savelook') saveLook();
    if (a === 'lookdoll') lookToDoll(v);
    if (a === 'dellook') { deleteLook(v); drawLooks({ justDeleted: true }); }
    if (a === 'undolook') { restore(hist, fut); drawLooks(); }
    if (a === 'bk-save') saveFile().then(r => {
      if (r === 'ok') { ls.set(FILE_SAVED_KEY, String(Date.now())); drawSaveHub({ msg: esc(tx('FILE_SAVED')) }); }
      if (r === 'fail') { drawSaveHub({ code: true }); copyText(backupCode(), $('bk-out')); }
    });
    if (a === 'bk-copy') copyText(backupCode(), $('bk-out')).then(ok => { if (ok) b.textContent = tx('Copied! Keep it somewhere safe'); });
    if (a === 'imp-add' && G.pending) { const r = addDolls(G.pending); G.pending = null; drawSaveHub({ msg: fx('addedDolls', r.n, r.names, r.extra, r.looks, MAX_DOLLS), undo: !!(r.n || r.extra || r.looks) }); }
    if (a === 'imp-replace' && G.pending) { const raw = G.pending; G.pending = null; useSave(raw, 'Before replacing dolls from a file'); drawSaveHub({ msg: fx('restored', describeSave(raw)), undo: true }); }
    if (a === 'imp-cancel') { G.pending = null; drawSaveHub(); }
    if (a === 'bk-undo') { undoLast(); drawSaveHub({ msg: esc(tx('UNDONE')) }); }
    if (a === 'bk-auto') { const bk = readBackups()[v]; if (bk) { useSave(bk.data, 'Before restoring an automatic backup'); drawSaveHub({ msg: fx('restoredFrom', esc(ago(bk.t))), undo: true }); } }
    if (a === 'classic-in') bringBackClassic().then(r => { if (r) drawSaveHub({ msg: fx('welcomeBack', r.dolls, r.extra, MAX_DOLLS), undo: true }); });
    if (a === 'classic-skip') { G.state.classicAsked = true; save(); closeModal(); }
    if (a === 'wear' && G.state.looks[v]) { const L = clone(G.state.looks[v].look); change(lk => { const name = lk.name; Object.assign(lk, L, { name }); fixLook(lk); }, { dolls: true }); closeModal(); }
  });
  modal.addEventListener('change', e => { if (e.target.id === 'bk-filein' && e.target.files[0]) openFile(e.target.files[0]); });
  /* a pasted code opens at once; there is no button to press */
  modal.addEventListener('input', e => {
    if (e.target.id !== 'bk-in') return;
    const raw = readCode(e.target.value);
    if (raw) drawPreview(raw);
    else if (e.target.value.trim().length > 30) { e.target.setCustomValidity(tx('BAD_FILE')); e.target.reportValidity(); }
    else e.target.setCustomValidity('');
  });
  modal.addEventListener('toggle', e => { if (e.target.id === 'bk-history' && e.target.open) drawHistory(); }, true);
  /* a save file dropped anywhere on the game, or a code pasted anywhere, opens too */
  addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
  addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) { e.preventDefault(); openFile(f); } });
  document.addEventListener('paste', e => {
    if (e.target.closest && e.target.closest('input, textarea')) return;
    const txt = e.clipboardData && e.clipboardData.getData('text');
    const raw = txt && txt.includes('ZEYSEZHAL-SAVE') ? readCode(txt) : null;
    if (raw) { e.preventDefault(); drawPreview(raw); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('app').classList.contains('showing')) $('app').classList.remove('showing');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.closest('input, textarea')) { e.preventDefault(); e.shiftKey ? restore(fut, hist) : restore(hist, fut); }
  });
  try { if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => G.state); } catch (e) { /* not hosted with hot reload */ }
};
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});

Object.assign(G, { drawAll, showCurrentAvatar, showSaved });
})();
