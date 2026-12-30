/* zeysezhal: saving: two copies, backups, files and codes */
(() => {
'use strict';
const G = window.G, { MAX_DOLLS, esc, clone, SAVE_KEY, BACKUP_KEY, OLD_KEYS, SAVE_VERSION, MAX_BACKUPS, BACKUP_EVERY, MAX_LOOKS, cleanFavs, parse, validSave, migrate } = G;

const hist = [], fut = [];
const cur = () => G.state.dolls[G.state.cur];
const ls = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
};
/* a tiny IndexedDB key/value store; every call gives up quietly if the browser blocks it */
const idb = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, bad) => {
    try { const r = indexedDB.open('zeysezhal', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); } catch (e) { bad(e); }
  }));
  const timed = (p, ms = 1500) => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad(new Error('timeout')), ms))]);
  return {
    get: (k, ms) => timed(open().then(db => new Promise((ok, bad) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => bad(q.error); })), ms),
    set: (k, v) => timed(open().then(db => new Promise((ok, bad) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = t.onabort = () => bad(t.error); })))
  };
})();
/* the second copy has a name of its own for each version of the save, so a tab still running an older game cannot write over it */
const COPIES = [...Array.from({ length: SAVE_VERSION - 2 }, (_, i) => 'save' + (SAVE_VERSION - i)), 'save'];
const snapshotData = () => ({ format: 'zeysezhal-save', version: SAVE_VERSION, savedAt: Date.now(), dolls: G.state.dolls, cur: G.state.cur, looks: G.state.looks, favs: G.state.favs || {}, importedClassic: !!G.state.importedClassic, classicAsked: !!G.state.classicAsked });
let lastBackupAt = 0;
const readBackups = () => { const b = parse(ls.get(BACKUP_KEY)); return Array.isArray(b) ? b.filter(x => x && validSave(x.data)) : []; };
const sameDolls = (a, b) => JSON.stringify([a.dolls, a.looks]) === JSON.stringify([b.dolls, b.looks]);
const addBackup = (reason, data) => {
  data = clone(data || snapshotData());
  const list = readBackups();
  if (list[0] && sameDolls(list[0].data, data)) { lastBackupAt = Date.now(); return; }
  list.unshift({ t: Date.now(), reason, data });
  list.length = Math.min(list.length, MAX_BACKUPS);
  while (list.length && !ls.set(BACKUP_KEY, JSON.stringify(list))) list.pop(); /* storage full: drop the oldest and try again */
  idb.set('backups', list).catch(() => {});
  lastBackupAt = Date.now();
};
/* whether the last save really reached this device, and when that last happened */
const saved = { ok: true, at: 0 };
let lastRaw = null; /* the save in localStorage as this tab last wrote or read it */
const OLDER_KEY = 'zeysezhal.older'; /* what an older version of the game wrote last */
let olderRaw = null; /* the same, until it is noted: only after this version's save is in place, as another tab may look at both */
const writeSave = json => {
  let ok = ls.set(SAVE_KEY, json);
  /* storage full: the dolls as they are now matter more than the oldest versions */
  for (const list = readBackups(); !ok && list.length;) { list.pop(); ls.set(BACKUP_KEY, JSON.stringify(list)); ok = ls.set(SAVE_KEY, json); }
  if (ok) lastRaw = json;
  if (ok && olderRaw) { ls.set(OLDER_KEY, olderRaw); olderRaw = null; }
  return ok;
};
/* every change is written at once, to both places; one of them is enough to call it saved */
const save = reason => {
  const data = snapshotData(), json = JSON.stringify(data), there = ls.get(SAVE_KEY);
  /* pull() keeps tabs in step; if another tab was still quicker, its dolls go to the history instead of being lost */
  if (there && there !== lastRaw) { const other = parse(there); if (validSave(other) && !sameDolls(migrate(other), data)) addBackup('Saved in another tab', other); }
  const done = ok => { saved.ok = ok; if (ok) saved.at = Math.max(saved.at, data.savedAt); G.showSaved(ok); };
  const mirror = idb.set(COPIES[0], JSON.parse(json)).then(() => true, () => false);
  if (writeSave(json)) done(true); else mirror.then(done);
  if (reason || Date.now() - lastBackupAt > BACKUP_EVERY) addBackup(reason || 'Automatic', data);
};
/* A tab that was open before an update still runs the older game. It knows nothing of other tabs, and when it is closed it
   writes its dolls over everything. So the save of an older version never takes the place of this one's. Only what changed
   over there since we last looked comes along: a doll that is still the same here is replaced, any other one joins, and
   nothing is taken away. */
const isOlder = s => (s.version | 0) < SAVE_VERSION;
const bringAlong = (mine, raw) => {
  const key = x => JSON.stringify(x), before = parse(ls.get(OLDER_KEY)) || (readBackups().find(b => b.reason === 'Before the update') || {}).data;
  olderRaw = key(raw);
  if (!validSave(before)) { addBackup('Saved in another tab', raw); return mine; } /* nothing to compare with */
  const next = migrate(mine), theirs = migrate(raw), here = next.dolls.map(key), now = theirs.dolls.map(key);
  let had = migrate(before);
  /* an older page opened after the update started with the dolls from here */
  if (now.some(k => here.includes(k) && !had.dolls.some(d => key(d) === k))) had = migrate(mine);
  const was = had.dolls.map(key), gone = had.dolls.filter((d, i) => !now.includes(was[i]));
  theirs.dolls.forEach((d, i) => {
    if (was.includes(now[i]) || here.includes(now[i])) return;
    const g = gone.findIndex(x => x.name === d.name), at = g < 0 ? -1 : here.indexOf(key(gone.splice(g, 1)[0]));
    if (at >= 0) { next.dolls[at] = d; here[at] = now[i]; }
    else if (next.dolls.length < MAX_DOLLS) next.dolls.push(d);
    else next.looks.push({ look: d, t: Date.now() });
  });
  const known = new Set([...had.looks, ...next.looks].map(l => key(l.look)));
  next.looks = [...next.looks, ...theirs.looks.filter(l => !known.has(key(l.look)))].slice(0, MAX_LOOKS);
  next.importedClassic = !!(next.importedClassic || theirs.importedClassic); next.classicAsked = !!(next.classicAsked || theirs.classicAsked);
  return next;
};
/* Another tab or window saved: take over its dolls, so that the next tap here builds on them instead of putting this
   tab's older ones back. Undo starts over, because its steps belong to the older dolls. */
const pull = () => {
  const raw = ls.get(SAVE_KEY);
  if (!raw || raw === lastRaw) return false;
  const s = parse(raw);
  if (!validSave(s)) return false;
  const older = isOlder(s), next = older ? bringAlong(G.state, s) : migrate(s), news = !sameDolls(next, G.state);
  if (news) { hist.length = 0; fut.length = 0; G.undoData = null; }
  lastRaw = raw; G.state = next;
  if (older) save(); /* this version's save goes back in its place */
  return news || !older;
};
/* the newest valid copy wins: localStorage, IndexedDB, the older hand-drawn save, then backups. If a tab with an older game
   wrote last, this version's own copy still goes first. */
const loadSave = async () => {
  const found = [];
  lastRaw = ls.get(SAVE_KEY);
  const main = parse(lastRaw); if (validSave(main)) found.push({ raw: main, src: 'main' });
  /* with nothing in the first place, the copy is all there is: give a slow phone more time to find it */
  const wait = found.length ? 1500 : 6000;
  for (const d of await Promise.all(COPIES.map(k => idb.get(k, wait).catch(() => null)))) if (validSave(d)) found.push({ raw: d, src: 'idb' });
  if (!found.length) OLD_KEYS.forEach(k => { const o = parse(ls.get(k)); if (validSave(o)) found.push({ raw: o, src: 'old' }); });
  if (!found.length) {
    let b = readBackups()[0];
    if (!b) { try { const ib = await idb.get('backups'); if (Array.isArray(ib)) b = ib.find(x => x && validSave(x.data)); } catch (e) { /* blocked */ } }
    if (b) found.push({ raw: b.data, src: 'backup' });
  }
  if (!found.length) return null;
  found.sort((a, b) => (b.raw.savedAt || 0) - (a.raw.savedAt || 0));
  const best = found[0], own = found.find(f => !isOlder(f.raw));
  if (!isOlder(best.raw)) return best;
  if (own) return { raw: bringAlong(migrate(own.raw), best.raw), src: own.src };
  olderRaw = JSON.stringify(best.raw);
  return best;
};
/* one step for undo: the dolls, and the saved look this step deleted or brought back, if any */
const snap = extra => JSON.stringify({ dolls: G.state.dolls, cur: G.state.cur, ...extra });
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const backupCode = () => 'ZEYSEZHAL-SAVE ' + JSON.stringify(snapshotData());
/* a file or code, checked and cleaned; null if it is not a save */
const readCode = txt => {
  txt = String(txt || '').trim();
  const i = txt.indexOf('{'), s = i >= 0 ? parse(txt.slice(i)) : null;
  return validSave(s) ? migrate(s) : null;
};
G.undoData = null; /* the dolls as they were before the last open, restore or classic import */
/* what stays when other dolls are opened: the classic-dolls answers, and the favourites of both */
const keepMine = raw => ({
  importedClassic: !!(G.state.importedClassic || raw.importedClassic), classicAsked: !!(G.state.classicAsked || raw.classicAsked),
  favs: cleanFavs(Object.fromEntries([...new Set([...Object.keys(G.state.favs || {}), ...Object.keys(raw.favs || {})])].map(c => [c, [...((G.state.favs || {})[c] || []), ...((raw.favs || {})[c] || [])]])))
});
const remember = reason => { G.undoData = clone(snapshotData()); addBackup(reason, G.undoData); };
/* adds the file's dolls next to the ones here, skipping exact copies; dolls past the limit become saved looks */
const addDolls = raw => {
  const s = migrate(raw), key = x => JSON.stringify(x);
  const have = new Set(G.state.dolls.map(key)), haveLooks = new Set(G.state.looks.map(l => key(l.look)));
  const fresh = s.dolls.filter(d => !have.has(key(d)));
  const take = fresh.slice(0, Math.max(0, MAX_DOLLS - G.state.dolls.length));
  const over = fresh.slice(take.length).filter(d => !haveLooks.has(key(d))).map(d => ({ look: d, t: Date.now() }));
  const looks = s.looks.filter(l => !haveLooks.has(key(l.look)));
  const room = Math.max(0, MAX_LOOKS - G.state.looks.length);
  const overIn = over.slice(0, room), looksIn = looks.slice(0, room - overIn.length);
  const r = { n: take.length, names: take.map(d => esc(d.name)).join(', '), extra: overIn.length, looks: looksIn.length };
  if (!r.n && !r.extra && !r.looks) return r;
  remember('Before adding dolls from a file');
  hist.push(snap()); fut.length = 0;
  if (take.length) G.state.cur = G.state.dolls.length;
  G.state.dolls.push(...take); G.state.looks.push(...overIn, ...looksIn);
  G.state.favs = keepMine(s).favs;
  save('After adding dolls'); G.drawAll(); G.showCurrentAvatar();
  return r;
};
const copyText = async (txt, el) => {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) { if (el) { el.hidden = false; el.value = txt; el.focus(); el.select(); } return false; }
};
const downloadText = (txt, name) => {
  try {
    const url = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  } catch (e) { return false; }
};
/* the file holds the same text as a backup code, so it can also be opened as a code. On phones it goes to the
   share sheet (Files, Drive, a message to yourself); elsewhere it downloads. */
const saveFile = async () => {
  const txt = backupCode(), name = `zeysezhal-${localDate()}.txt`;
  try {
    const file = new File([txt], name, { type: 'text/plain' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'zeysezhal' }); return 'ok'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  return downloadText(txt, name) ? 'ok' : 'fail';
};
const readFile = file => new Promise(ok => { const rd = new FileReader(); rd.onload = () => ok(String(rd.result || '')); rd.onerror = () => ok(''); rd.readAsText(file); });

Object.assign(G, {
  cur, hist, fut, snap, ls, saved, save, pull, loadSave, addBackup, readBackups, remember, keepMine,
  readCode, readFile, saveFile, copyText, backupCode, addDolls
});
})();
