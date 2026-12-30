/* finding pieces: kinds, favourites, the drawer that can be pulled up, and use without a mouse */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start, stop, play, saveOf, engine } = require('./lib.js');
before(start); after(stop);
const C = JSON.parse(JSON.stringify(engine().ART.cats));
const open = (p, tab) => p.evaluate(id => document.getElementById('tab-' + id).click(), tab);
const shown = p => p.locator('#pane .tile:not(.none)').evaluateAll(a => a.map(t => t.dataset.v));
/* the drawer has stopped moving */
const still = p => p.evaluate(async () => { await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))); await Promise.all(document.getElementById('app').getAnimations().map(a => a.finished.catch(() => {}))); });
const only = (p, v) => p.click(`[data-act="filter"][data-v="${v}"]`);

test('each kind shows its own pieces, and all of them together make up the section', async t => {
  const p = await play(t);
  for (const cat of ['top', 'bottom', 'acc']) {
    await open(p, cat); const all = await shown(p); assert.equal(all.length, C[cat].items.length);
    const found = [];
    for (const k of C[cat].kinds) { await only(p, k.id); const now = await shown(p); assert.deepEqual(now, C[cat].items.filter(i => i.kind === k.id).map(i => i.id)); found.push(...now); }
    assert.deepEqual(found.sort(), [...all].sort());
  }
});
test('favourites are listed, saved, and not touched by undo', async t => {
  const p = await play(t); await open(p, 'bottom');
  await p.click('[data-act="filter"][data-v="fav"]'); assert.match(await p.textContent('#pane .empty'), /favorin yok/); assert.equal((await shown(p)).length, 0);
  await only(p, ''); await p.click('.fav[data-v="h9"]'); await p.click('.tile[data-v="h9"]'); await p.click('.fav[data-v="c2"]'); await p.click('#undo');
  assert.deepEqual((await saveOf(p)).favs.bottom, ['h9', 'c2']);
  await p.reload(); await p.waitForSelector('#doll img'); await open(p, 'bottom'); await only(p, 'fav');
  assert.deepEqual(await shown(p), ['c2', 'h9']);
  /* taken off the list while standing in it: the piece goes, and the keyboard is still somewhere in the drawer */
  await p.focus('.fav[data-v="c2"]'); await p.keyboard.press('Enter');
  assert.deepEqual(await shown(p), ['h9']); assert.equal(await p.evaluate(() => document.activeElement.dataset.v), 'h9');
});
test('choosing a piece keeps the focus, the scroll position and the loaded pictures', async t => {
  const p = await play(t); await open(p, 'bottom');
  await p.locator('.tile[data-v="h40"]').scrollIntoViewIfNeeded(); await p.focus('.tile[data-v="h40"]');
  const at = await p.evaluate(() => { document.querySelector('.tile[data-v="h40"] img').mine = true; return document.getElementById('pane').scrollTop; });
  await p.keyboard.press('Enter');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.dataset.v, document.activeElement.getAttribute('aria-pressed'), document.querySelector('.tile[data-v="h40"] img').mine, document.getElementById('pane').scrollTop]), ['h40', 'true', true, at]);
});
test('a small phone shows whole pieces under the filters, and more with the drawer pulled up', async t => {
  const p = await play(t); await open(p, 'bottom');
  const whole = () => p.evaluate(() => { const b = document.getElementById('pane').getBoundingClientRect(); return [...document.querySelectorAll('#pane .tile')].filter(x => { const r = x.getBoundingClientRect(); return r.top >= b.top && r.bottom <= b.bottom; }).length; });
  const free = () => p.evaluate(() => { const top = document.querySelector('.closet').getBoundingClientRect().top; return [...document.querySelectorAll('.tool')].every(x => x.getBoundingClientRect().bottom <= top); });
  assert.ok(await whole() >= 4); assert.ok(await free());
  await p.click('#grab'); await still(p);
  assert.ok(await whole() >= 8); assert.ok(await free()); assert.equal(await p.getAttribute('#grab', 'aria-label'), 'Gardırobu küçült');
});
test('the drawer follows a drag and springs back after a short one', async t => {
  const p = await play(t), box = await p.locator('#grab').boundingBox(), x = box.x + box.width / 2, y = box.y + 8;
  const height = () => p.evaluate(() => document.querySelector('.closet').offsetHeight), low = await height();
  const drag = async (from, by, up = true) => { await p.mouse.move(x, from); await p.mouse.down(); await p.mouse.move(x, from + by / 2); await p.mouse.move(x, from + by); if (up) { await p.mouse.up(); await still(p); } };
  await drag(y, -60, false); assert.ok(Math.abs(await height() - low - 60) <= 2); await p.mouse.move(x, y - 20); await p.mouse.up(); await still(p);
  assert.equal(await height(), low);
  await drag(y, -90); const tall = await height(); assert.ok(tall > low + 60);
  const b2 = await p.locator('#grab').boundingBox(); await drag(b2.y + 8, 90); assert.equal(await height(), low);
});
test('tabs work with the arrow keys and name the drawer', async t => {
  const p = await play(t); await p.focus('#tab-dress'); await p.keyboard.press('ArrowRight');
  assert.deepEqual(await p.evaluate(() => [document.activeElement.id, document.getElementById('pane').getAttribute('aria-labelledby'), document.querySelectorAll('#tabs [tabindex="0"]').length]), ['tab-top', 'tab-top', 1]);
});
test('the button for a new doll is in sight on the smallest phone, also with many dolls', async t => {
  const p = await play(t, { viewport: { width: 320, height: 568 } });
  for (let i = 0; i < 6; i++) { const b = await p.locator('#adddoll').boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= 320); await p.click('#adddoll'); }
  assert.equal(await p.locator('#dolls [data-doll]').count(), 9);
});
