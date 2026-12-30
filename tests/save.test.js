/* dolls must never get lost, and the game must not say "saved" when it is not */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { KEY, devices, start, stop, url, visitor, play, saveOf, namesOf, paste, engine } = require('./lib.js');
before(start); after(stop);
const NO_LS = () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });

test('two tabs: leaving the older tab keeps what the newer one saved', async t => {
  const c = await visitor(t), a = await c.play(), b = await c.play();
  await b.click('#adddoll'); await b.click('#looks'); await b.click('[data-act="savelook"]');
  await a.goto('about:blank');
  const s = await saveOf(b); assert.equal(s.dolls.length, 4); assert.equal(s.looks.length, 1); assert.deepEqual(c.errors, []);
});
test('two tabs: changes made in turn in both are all kept', async t => {
  const c = await visitor(t), a = await c.play(), b = await c.play();
  await b.click('#adddoll'); await a.waitForFunction(() => document.querySelectorAll('#dolls [data-doll]').length === 4);
  await a.click('#adddoll'); await b.waitForFunction(() => document.querySelectorAll('#dolls [data-doll]').length === 5);
  assert.equal(new Set(await namesOf(a)).size, 5);
});
test('a save this tab has not seen goes to the history instead of being overwritten', async t => {
  const p = await play(t);
  /* written from the same tab, so there is no storage event: like a tab that was asleep */
  await p.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.dolls[0].name = 'Uzak'; s.savedAt++; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await p.click('#shuffle');
  assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('zeysezhal.backups')).some(b => b.data.dolls[0].name === 'Uzak')));
});
test('undo in one tab does not bring back dolls from before the other tab changed them', async t => {
  const c = await visitor(t), a = await c.play(), b = await c.play();
  await a.click('#shuffle'); await b.waitForFunction(() => document.getElementById('undo').disabled);
  await b.click('#adddoll'); await a.waitForFunction(() => document.querySelectorAll('#dolls [data-doll]').length === 4);
  assert.ok(await a.isDisabled('#undo')); assert.equal((await namesOf(a)).length, 4);
});
test('a code cannot run anything, whatever is in it', async t => {
  const p = await play(t), s = await saveOf(p), bad = n => `"><img src=x onerror="window.ran=${n}">`;
  await paste(p, { ...s, looks: { length: bad(1) } }); await p.waitForSelector('[data-act="imp-add"]');
  const d = s.dolls[0];
  await paste(p, { ...s, savedAt: bad(2), dolls: [{ ...d, name: bad(3), skin: bad(4), scene: bad(5), hair: { id: bad(6), tint: bad(7) }, mer: { id: bad(8), c: bad(9), top: bad(10), tc: bad(11), p: bad(12) },
    face: { expr: bad(13), eyes: bad(14) }, fp: { on: false, decor: [bad(15)], ears: bad(16) }, acc: { ids: [bad(17)] }, top: bad(18), under: { id: bad(19) } }], looks: [{ look: { name: bad(20) }, t: bad(21) }], favs: { top: [bad(22)] } });
  await p.waitForSelector('[data-act="imp-replace"]'); await p.click('[data-act="imp-replace"]');
  for (const tab of ['skin', 'hair', 'face', 'mer', 'top', 'scene']) await p.evaluate(id => document.getElementById('tab-' + id).click(), tab);
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => window.ran), undefined);
});
test('odd values in a save never lock the game', async t => {
  const G = engine().G;
  for (const v of ['constructor', '__proto__', 'toString', 7, true, [], {}, '', null]) {
    const parts = ['skin', 'hair', 'bangs', 'top', 'dress', 'acc', 'head', 'mer', 'face', 'fp', 'under', 'scene', 'name', 'bag'];
    parts.forEach(k => { const s = G.migrate({ dolls: [{ [k]: v }, { [k]: { id: v, ids: v, tint: v, on: true, decor: v, ears: v } }], cur: v, version: v, looks: v, favs: v }); s.dolls.forEach(d => { assert.equal(typeof G.layerHTML(G.layers(d, 'x')), 'string'); G.scene(d.scene, 'y'); }); });
  }
  const p = await play(t), s = await saveOf(p); s.dolls[0].scene = 'constructor'; s.dolls[0].hair.tint = 'toString';
  await paste(p, s); await p.click('[data-act="imp-replace"]'); await p.reload(); await p.waitForSelector('#doll img');
  assert.ok(await p.locator('.tab').count() > 10);
});
test('saving impossible: no tick, a warning, and the file is offered', async t => {
  const p = await play(t, { init: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); IDBFactory.prototype.open = () => { throw new Error('blocked'); }; } });
  await p.click('#shuffle'); await p.waitForSelector('#savebtn.unsaved');
  assert.ok(!await p.evaluate(() => document.getElementById('savebtn').classList.contains('saved')));
  await p.click('#toast .chip'); assert.match(await p.textContent('.savedbox.no'), /kayıtlı değil/);
});
test('only the second copy works: it counts as saved and the dolls come back', async t => {
  const c = await visitor(t, { init: NO_LS }), p = await c.play();
  await p.click('#adddoll'); await p.waitForSelector('#savebtn.saved'); await p.waitForTimeout(150);
  await p.reload(); await p.waitForSelector('#doll img'); assert.equal(await p.locator('#dolls [data-doll]').count(), 4);
});
test('storage full: the oldest versions make room for the dolls', async t => {
  const p = await play(t);
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('zeysezhal.save'));
    localStorage.setItem('zeysezhal.backups', JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ t: i, reason: 'Automatic', data: { ...s, savedAt: i, looks: [{ look: { ...s.dolls[0], name: 'B' + i }, t: i }] } }))));
    let n = 1 << 20; let fill = ''; while (n > 8) { try { localStorage.setItem('x', fill + 'x'.repeat(n)); fill += 'x'.repeat(n); } catch (e) { n >>= 1; } }
  });
  await p.click('#adddoll'); await p.click('#adddoll'); await p.waitForTimeout(100);
  assert.equal((await namesOf(p)).length, 5); assert.ok(!await p.evaluate(() => document.getElementById('savebtn').classList.contains('unsaved')));
});
test('a save from before this version opens unchanged, and an untouched copy is kept', async t => {
  const old = { format: 'zeysezhal-save', version: 2, savedAt: 5, cur: 1, looks: [{ look: { name: 'Eski', top: { id: 'c8', tint: 'rose' }, mer: { top: 'shells' } }, t: 3 }],
    dolls: [{ name: 'Bir', skin: 'zz', bottom: { id: 'gone9', tint: 'rose' }, fromClassic: true }, { name: 'İki', top: { id: 'c8', tint: 'mint' }, scene: 'nowhere' }] };
  const p = await play(t, { init: s => { if (!localStorage.getItem('zeysezhal.save')) localStorage.setItem('zeysezhal.save', s); }, arg: JSON.stringify(old) });
  const s = await saveOf(p);
  assert.equal(s.dolls[0].skin, 'zz'); assert.deepEqual(s.dolls[0].bottom, { id: 'gone9', tint: 'rose' }); assert.equal(s.dolls[0].fromClassic, true);
  assert.deepEqual(s.dolls[1].top, { id: 'c8', tint: 'mint' }); assert.equal(s.dolls[1].scene, 'nowhere'); assert.equal(s.cur, 1);
  assert.equal(s.looks[0].look.mer.top, 'shells'); assert.equal(s.looks[0].t, 3);
  const b = await p.evaluate(() => JSON.parse(localStorage.getItem('zeysezhal.backups')));
  assert.deepEqual(b.find(x => x.reason === 'Before the update').data, old);
});
/* Someone had the game open before the update, in a tab that is still there. That tab writes what it has whenever something
   changes and when it is closed, to both places, and never looks at what is there. */
const OLD = () => ({ format: 'zeysezhal-save', version: 2, savedAt: 5, cur: 0, looks: [], dolls: [{ name: 'Bir', top: { id: 'c8', tint: 'rose' } }, { name: 'İki', dress: { id: 'c5', tint: '' } }, { name: 'Üç' }] });
const updated = async t => {
  const c = await visitor(t, { init: s => { try { if (!localStorage.getItem('zeysezhal.save')) localStorage.setItem('zeysezhal.save', s); } catch (e) { /* an empty page */ } }, arg: JSON.stringify(OLD()) }), p = await c.play(), old = await c.newPage(); await old.goto(url('icon.svg'));
  const write = s => old.evaluate(([k, s]) => new Promise(ok => {
    localStorage.setItem(k, JSON.stringify(s)); const r = indexedDB.open('zeysezhal', 1);
    r.onsuccess = () => { const w = r.result.transaction('kv', 'readwrite'); w.objectStore('kv').put(s, 'save'); w.oncomplete = () => { r.result.close(); ok(); }; };
  }), [KEY, { ...s, version: 2, savedAt: Date.now() }]);
  return { c, p, write };
};
const backInPlace = p => p.waitForFunction(k => JSON.parse(localStorage.getItem(k)).version === 3, KEY);
test('a tab from before an update cannot take away the dolls made since', async t => {
  const { c, p, write } = await updated(t);
  await p.click('#adddoll'); await p.click('#looks'); await p.click('[data-act="savelook"]'); await p.click('#mclose'); await p.click('#tab-top'); await p.click('.tile [data-act="fav"], [data-act="fav"]');
  const had = await saveOf(p); assert.equal(had.dolls.length, 4); assert.ok(Object.keys(had.favs).length);
  const all = s => [s.dolls, s.looks, s.favs];
  await write(OLD()); await backInPlace(p); assert.deepEqual(all(await saveOf(p)), all(had)); assert.ok(await p.isEnabled('#undo'));
  /* and with the game closed */
  await p.close(); await write(OLD()); const q = await c.play(); assert.deepEqual(all(await saveOf(q)), all(had)); assert.deepEqual(c.errors, []);
});
test('what was changed in a tab from before an update comes along', async t => {
  const { c, p, write } = await updated(t), s = OLD(), too = await c.play(); await p.click('#adddoll'); const mine = (await namesOf(p))[3];
  for (const x of [p, too]) await x.evaluate(() => { window.wrote = []; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { window.wrote.push(k); set.call(this, k, v); }; });
  for (const id of ['c1', 'c2', 'c3']) { s.dolls[1].dress.id = id; await write(s); await backInPlace(p); }
  s.dolls.push({ name: 'Dört' }); s.looks.push({ look: { name: 'Kombin' }, t: 9 }); await write(s); await backInPlace(p);
  const now = await saveOf(p); assert.deepEqual(now.dolls.map(d => d.name), ['Bir', 'İki', 'Üç', mine, 'Dört']); assert.equal(now.dolls[1].dress.id, 'c3'); assert.equal(now.looks.length, 1);
  for (const x of [p, too]) {
    await x.waitForFunction(() => document.querySelectorAll('#dolls [data-doll]').length === 5);
    /* what the older tab wrote is noted after the save: a second tab that saw the note first would think it had nothing to add */
    const wrote = await x.evaluate(() => window.wrote.filter(k => /save$|older$/.test(k))); wrote.forEach((k, i) => { if (/older$/.test(k)) assert.match(wrote[i - 1] || '', /save$/); });
  }
  /* the same doll changed in both: both stay */
  await p.click('#dolls [data-doll="0"]'); await p.click('#shuffle'); const here = (await saveOf(p)).dolls[0];
  await p.close(); s.dolls[0].top.id = 'c9'; await write(s); const q = await c.play(), end = await saveOf(q);
  assert.deepEqual(end.dolls.map(d => d.name), ['Bir', 'İki', 'Üç', mine, 'Dört', 'Bir']); assert.deepEqual(end.dolls[0], here); assert.equal(end.dolls[5].top.id, 'c9'); assert.deepEqual(c.errors, []);
});
test('an older page opened later starts with the dolls from here, and no doll ends up twice', async t => {
  const { c, p, write } = await updated(t); await p.click('#shuffle'); await p.click('#adddoll'); const s = await saveOf(p); await p.close();
  delete s.favs; s.dolls[0].dress = { id: 'c3', tint: '' }; s.dolls[0].top = { id: null, tint: '' }; await write(s);
  const end = await saveOf(await c.play()); assert.equal(end.dolls.length, 4); assert.equal(end.dolls[0].dress.id, 'c3');
});
test('opening the game again changes nothing about a doll, whatever was tapped', async t => {
  const p = await play(t); await p.click('#adddoll');
  const odd = await p.evaluate(() => {
    const { G } = window, out = [], check = what => { const m = G.migrate(G.state); if (JSON.stringify([m.dolls, m.looks]) !== JSON.stringify([G.state.dolls, G.state.looks])) out.push(what); };
    const el = id => document.getElementById(id); check('a new doll'); el('looks').click(); document.querySelector('[data-act="savelook"]').click(); el('mclose').click(); check('a saved look');
    for (const tab of [...document.querySelectorAll('#tabs .tab')].map(x => x.id)) {
      el(tab).click(); const kinds = [...new Set([...document.querySelectorAll('#pane [data-act]')].map(b => b.dataset.act))];
      for (const act of kinds) for (const i of [0, 2, 5]) { const b = document.querySelectorAll(`#pane [data-act="${act}"]`)[i]; if (b) { b.click(); check(`${tab} ${act} ${i}`); } }
    }
    for (let i = 0; i < 25; i++) { el('shuffle').click(); check('surprise'); }
    return [...new Set(out)];
  });
  assert.deepEqual(odd, []);
});
test('a deleted look comes back, from the window and with the main Undo', async t => {
  const p = await play(t), count = async () => (await saveOf(p)).looks.length;
  await p.click('#looks'); await p.click('[data-act="savelook"]'); await p.click('[data-act="savelook"]');
  await p.click('[data-act="dellook"]'); assert.equal(await count(), 1);
  await p.click('[data-act="undolook"]'); assert.equal(await count(), 2);
  await p.click('[data-act="dellook"]'); await p.click('#mclose'); await p.click('#undo'); assert.equal(await count(), 2);
  await p.click('#redo'); assert.equal(await count(), 1);
});
test('Ctrl+Z inside the code box is about the text there, not about the dolls', async t => {
  const p = await play(t); await p.click('#adddoll'); const many = (await namesOf(p)).length;
  await p.click('#savebtn'); await p.click('#mbody details.more summary'); await p.click('#bk-in'); await p.keyboard.type('abc');
  await p.keyboard.press('Control+z'); assert.equal((await namesOf(p)).length, many);
  await p.click('#mclose'); await p.keyboard.press('Control+z'); assert.equal((await namesOf(p)).length, many - 1);
});
test('a file takes the dolls to another device', async t => {
  const p = await play(t); await p.click('#adddoll'); await p.click('#savebtn');
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="bk-save"]')]), txt = fs.readFileSync(await d.path(), 'utf8');
  const q = await play(t); await q.click('#savebtn');
  await q.setInputFiles('#bk-filein', { name: 'z.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await q.click('[data-act="imp-add"]');
  const names = await namesOf(q); (await namesOf(p)).forEach(n => assert.ok(names.includes(n), n));
});
test('iPhone: returning players are told how to keep their dolls, except on the Home Screen', async t => {
  const phone = { ...devices['iPhone 13'], locale: 'tr-TR' };
  const p = await play(t, phone); assert.ok(await p.isHidden('#toast'));
  await p.reload(); await p.waitForSelector('#toast .chip'); await p.click('#toast .chip'); assert.match(await p.textContent('.home'), /Ana Ekran/);
  const q = await play(t, { ...phone, init: () => { navigator.__defineGetter__('standalone', () => true); } });
  await q.reload(); await q.waitForSelector('#doll img'); await q.waitForTimeout(100); assert.ok(await q.isHidden('#toast'));
});
