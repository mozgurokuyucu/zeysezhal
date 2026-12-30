/* dolls must never get lost, and the game must not say "saved" when it is not */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs');
const { KEY, devices, start, stop, visitor, play, saveOf, namesOf, paste, engine } = require('./lib.js');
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
