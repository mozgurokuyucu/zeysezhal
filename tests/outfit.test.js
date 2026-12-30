/* what can be worn together, and how the doll is drawn */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start, stop, play, saveOf, visitor, engine } = require('./lib.js');
before(start); after(stop);
const wear = (p, tab, sel) => p.evaluate(([id, s]) => { document.getElementById('tab-' + id).click(); document.querySelector('#pane ' + s).click(); }, [tab, sel]);
const doll = async p => { const s = await saveOf(p); return s.dolls[s.cur]; };

test('a mermaid top and a normal top take each other off, and undo brings the other one back', async t => {
  const p = await play(t);
  await wear(p, 'top', '[data-act="item"][data-v="c1"]'); await wear(p, 'mer', '[data-act="mertop"][data-v="shells"]');
  assert.deepEqual([(await doll(p)).top.id, (await doll(p)).mer.top], [null, 'shells']);
  await p.click('#undo'); assert.deepEqual([(await doll(p)).top.id, (await doll(p)).mer.top], ['c1', null]);
  await p.click('#redo'); await wear(p, 'top', '[data-act="item"][data-v="c2"]');
  assert.deepEqual([(await doll(p)).top.id, (await doll(p)).mer.top], ['c2', null]);
});
test('a doll saved with both tops keeps both', () => {
  const G = engine().G, d = G.migrate({ version: 1, dolls: [{ name: 'Eski', top: { id: 'c1' }, mer: { id: 'classic', top: 'shells' } }] }).dolls[0];
  assert.deepEqual([d.top.id, d.mer.top], ['c1', 'shells']);
});
test('every skin draws with its own body, ears and eyelids', () => {
  const w = engine(), G = w.G;
  for (const s of w.ART.skins) {
    const L = G.layers(G.fixLook({ skin: s.id, bag: { id: 'h1' }, bottom: { id: 'h1' }, fp: { on: true, eyes: '2', ears: '3' } }), 'x');
    assert.equal(L.filter(l => l.src && l.src.startsWith(`assets/body/${s.id}_`)).length, 1);
    assert.equal(L.filter(l => l.src && l.src.startsWith(`assets/arms/${s.id}`)).length, 2);
    for (const part of ['face/ears/', 'face/eyes/']) assert.equal(L.find(l => l.src && l.src.includes(part)).f, s.f);
  }
});
test('the Save button keeps its warning when the language changes', async t => {
  const c = await visitor(t, { init: () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); IDBFactory.prototype.open = () => { throw new Error('blocked'); }; } });
  const p = await c.play(); await p.waitForSelector('#savebtn.unsaved');
  await p.click('#lang'); assert.equal(await p.getAttribute('#savebtn', 'aria-label'), 'Save & load: your dolls are not being saved');
  await p.click('#lang'); assert.match(await p.getAttribute('#savebtn', 'aria-label'), /kaydedilmiyor/);
});
