/* zeysezhal: saving: two copies, backups, files and codes */
(() => {
'use strict';
const G = window.G, { SAVE_VERSION, parse, BACKUP_KEY, validSave, clone, MAX_BACKUPS, SAVE_KEY, BACKUP_EVERY, OLD_KEYS, migrate, MAX_DOLLS, MAX_LOOKS, esc } = G;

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
  const timed = p => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad(new Error('timeout')), 1500))]);
  return {
    get: k => timed(open().then(db => new Promise((ok, bad) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => bad(q.error); }))),
    set: (k, v) => timed(open().then(db => new Promise((ok, bad) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = ok; tx.onerror = () => bad(tx.error); })))
  };
})();
const snapshotData = () => ({ format: 'zeysezhal-save', version: SAVE_VERSION, savedAt: Date.now(), dolls: G.state.dolls, cur: G.state.cur, looks: G.state.looks, importedClassic: !!G.state.importedClassic, classicAsked: !!G.state.classicAsked });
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
G.lastSavedAt = 0;
const save = reason => {
  const data = snapshotData();
  if (ls.set(SAVE_KEY, JSON.stringify(data))) G.lastSavedAt = data.savedAt;
  idb.set('save', data).then(() => { G.lastSavedAt = Math.max(G.lastSavedAt, data.savedAt); }).catch(() => {});
  if (reason || Date.now() - lastBackupAt > BACKUP_EVERY) addBackup(reason || 'Automatic', data);
};
/* the newest valid copy wins: localStorage, IndexedDB, the older hand-drawn save, then backups */
const loadSave = async () => {
  const found = [];
  const main = parse(ls.get(SAVE_KEY)); if (validSave(main)) found.push({ raw: main, src: 'main' });
  try { const d = await idb.get('save'); if (validSave(d)) found.push({ raw: d, src: 'idb' }); } catch (e) { /* blocked */ }
  if (!found.length) OLD_KEYS.forEach(k => { const o = parse(ls.get(k)); if (validSave(o)) found.push({ raw: o, src: 'old' }); });
  if (!found.length) {
    let b = readBackups()[0];
    if (!b) { try { const ib = await idb.get('backups'); if (Array.isArray(ib)) b = ib.find(x => x && validSave(x.data)); } catch (e) { /* blocked */ } }
    if (b) found.push({ raw: b.data, src: 'backup' });
  }
  if (!found.length) return null;
  found.sort((a, b) => (b.raw.savedAt || 0) - (a.raw.savedAt || 0));
  return found[0];
};
const snap = () => JSON.stringify({ dolls: G.state.dolls, cur: G.state.cur });
const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const backupCode = () => 'ZEYSEZHAL-SAVE ' + JSON.stringify(snapshotData());
const readCode = txt => { txt = String(txt || '').trim(); const i = txt.indexOf('{'); const s = i >= 0 ? parse(txt.slice(i)) : null; return validSave(s) ? s : null; };
G.undoData = null; /* the dolls as they were before the last open, restore or classic import */
const keepFlags = raw => ({ importedClassic: !!(G.state.importedClassic || raw.importedClassic), classicAsked: !!(G.state.classicAsked || raw.classicAsked) });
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

Object.assign(G, { cur, save, readCode, readFile, ls, readBackups, remember, hist, fut, snap, addBackup, keepFlags, loadSave, saveFile, copyText, backupCode, addDolls });
})();
