/* the photo must look like the screen, in every browser */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { ROOT, start, stop, visitor, play } = require('./lib.js');
before(start); after(stop);
const LOOKS = {
  'colour shifts': { name: 'Foto', skin: 'b', hair: { id: '8', tint: 'pink' }, bangs: { id: '5' }, dress: { id: 'c1', tint: 'rose' }, jacket: { id: 'c1', tint: 'violet' }, fp: { eye: 'violet', lip: 'berry' }, scene: 'garden' },
  'dyes and a deep skin': { name: 'Foto', skin: 'g', hair: { id: '7', tint: 'black' }, top: { id: 'h14', tint: 'n-sun' }, bottom: { id: 'h9', tint: 'n-sky' }, shoes: { id: 'f7', tint: 'n-mint' }, bag: { id: 'h9', tint: 'n-pastel' }, fp: { on: true, eyes: '2', ears: '6' }, scene: 'beach' }
};

for (const [what, LOOK] of Object.entries(LOOKS)) test(`${what} are the same as on screen without canvas filters (Safari)`, async t => {
  const p = await play(t, { viewport: { width: 900, height: 900 }, init: s => { delete CanvasRenderingContext2D.prototype.filter; localStorage.setItem('zeysezhal.save', s); }, arg: JSON.stringify({ dolls: [LOOK], cur: 0 }) });
  await p.click('#photo'); await p.waitForSelector('.snap');
  const photo = await p.getAttribute('.snap', 'src');
  /* the browser's own drawing of the same layers, at the photo's size */
  await p.setViewportSize({ width: 1200, height: 1440 });
  await p.evaluate(() => { const lk = G.cur(); document.body.innerHTML = `<div style="position:relative;width:1200px;height:1440px;overflow:hidden"><svg viewBox="0 0 600 720" style="position:absolute;inset:0;width:100%;height:100%"><defs>${Z.GLOBAL_DEFS}</defs>${G.scene(lk.scene, 'zz')}</svg><div class="dollbox" style="max-width:none">${G.layerHTML(G.layers(lk, 'zd'))}</div></div>`; return Promise.all([...document.images].map(i => i.decode())); });
  const screen = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  const diff = await p.evaluate(async srcs => {
    const px = await Promise.all(srcs.map(async s => { const im = new Image(); im.src = s; await im.decode(); const c = document.createElement('canvas'); c.width = 1200; c.height = 1300; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, 1200, 1300).data; }));
    let s = 0; for (let i = 0; i < px[0].length; i++) s += Math.abs(px[0][i] - px[1][i]); return s / px[0].length;
  }, [photo, screen]);
  assert.ok(diff < 1, `mean difference ${diff}`);
});
test('opened from a folder, the picture is shown for a screenshot', async t => {
  const c = await visitor(t), p = await c.play('file://' + path.join(ROOT, 'index.html'));
  await p.click('#photo'); await p.waitForSelector('.snapbox .dollbox img'); assert.match(await p.textContent('#mbody .note'), /ekran görüntüsü/);
});
test('a photo that is ready late does not write into another window', async t => {
  const p = await play(t);
  await p.evaluate(() => { document.getElementById('photo').click(); document.getElementById('mclose').click(); document.getElementById('looks').click(); });
  await p.waitForTimeout(1200); assert.equal(await p.locator('.snap').count(), 0); assert.match(await p.textContent('#modal-title'), /kombin/i);
});
