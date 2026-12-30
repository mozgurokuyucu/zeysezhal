/* the colour buttons do something on every piece, and nobody's doll changes colour by itself */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { start, stop, play, visitor, saveOf, engine, KEY } = require('./lib.js');
before(start); after(stop);
const open = (p, tab) => p.evaluate(id => document.getElementById('tab-' + id).click(), tab);
const doll = async p => { const s = await saveOf(p); return s.dolls[s.cur]; };

test('rose, sunshine, mint, sky and violet look different from each other on every piece', async t => {
  /* a new black, white or grey piece fails here: give it "grey": true in assets/manifest.js, and it gets dyes */
  const p = await play(t), weak = await p.evaluate(async () => {
    const W = 80, H = 120, x = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true }), out = [];
    const jobs = Object.entries(ART.cats).filter(([cat, c]) => c.recolor !== false && cat !== 'hair' && cat !== 'bangs').flatMap(([cat, c]) => c.items.map(it => [cat, it]));
    const pics = await Promise.all(jobs.map(([, it]) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = it.src; })));
    jobs.forEach(([cat, it], n) => {
      x.clearRect(0, 0, W, H); x.drawImage(pics[n], 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H).data, px = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 90) px.push(d[i], d[i + 1], d[i + 2], 255);
      const five = G.tintsOf(it).filter(c => /rose|sun|mint|sky|violet/.test(c.id)).map(c => G.shiftPixels(Uint8ClampedArray.from(px), G.tintFor(it, c.id)));
      let sum = 0; for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) for (let k = 0; k < px.length; k++) sum += Math.abs(five[i][k] - five[j][k]);
      const mean = sum / (px.length * .75 * 10); if (!(mean >= 13)) out.push(`${cat}/${it.id} ${it.name}: ${mean.toFixed(1)}`);
    });
    return out;
  });
  assert.deepEqual(weak, []);
});
test('the buttons of these five colours can be told apart, too', () => {
  const G = engine().G, five = it => G.tintsOf(it).filter(c => /rose|sun|mint|sky|violet/.test(c.id)).map(c => [...G.shiftPixels(Uint8ClampedArray.from([1, 3, 5].map(i => parseInt(it.avg.slice(i, i + 2), 16)).concat(255)), G.tintFor(it, c.id))]);
  const near = it => { const l = five(it); return Math.min(...l.flatMap((a, i) => l.slice(0, i).map(b => Math.hypot(...a.map((v, k) => v - b[k]))))); };
  const pieces = Object.entries(G.C).filter(([cat, c]) => c.recolor !== false && cat !== 'hair' && cat !== 'bangs').flatMap(([cat, c]) => c.items.map(it => [`${cat}/${it.id} ${it.name}`, near(it)]));
  assert.ok(pieces.length > 250); assert.deepEqual(pieces.filter(([, d]) => !(d >= 22)), []);
});
test('a chosen colour goes along from a coloured piece to a black one and back', async t => {
  const p = await play(t); await open(p, 'bottom');
  await p.click('.tile[data-v="h55"]'); await p.click('.tint[data-v="rose"]'); assert.equal((await doll(p)).bottom.tint, 'rose');
  const seen = await p.evaluate(() => document.querySelector('.tile[data-v="c3"] img:last-child').style.filter);
  await p.click('.tile[data-v="c3"]'); assert.equal((await doll(p)).bottom.tint, 'n-rose');
  /* the tile had shown exactly what she wears now */
  assert.equal(await p.evaluate(() => document.querySelector('.tile[data-v="c3"] img:last-child').style.filter), seen); assert.match(seen, /sepia/);
  /* the ring around the chosen colour is drawn by the button, which must not be dyed itself */
  assert.deepEqual(await p.evaluate(() => { const b = document.querySelector('.tint[data-v="n-rose"]'); return [b.getAttribute('aria-pressed'), getComputedStyle(b).filter, getComputedStyle(b.firstChild).filter.includes('sepia')]; }), ['true', 'none', true]);
  await p.click('.tile[data-v="h55"]'); assert.equal((await doll(p)).bottom.tint, 'rose');
});
test('a black skirt saved with a plain colour shift stays as it was, and that colour has a button as long as she wears it', async t => {
  const G = engine().G, d = G.migrate({ version: 1, dolls: [{ name: 'Eski', bottom: { id: 'c3', tint: 'sky' } }] }).dolls[0];
  assert.equal(G.layers(d, 'x').find(l => l.src && l.src.includes('bottom/c3')).f, 'hue-rotate(180deg) saturate(1.3) brightness(1.1)');
  const c = await visitor(t, { init: ([k, s]) => { if (location.protocol === 'http:' && !localStorage.getItem(k)) localStorage.setItem(k, s); }, arg: [KEY, JSON.stringify({ version: 3, savedAt: 1, cur: 0, looks: [], favs: {}, dolls: [d] })] });
  const p = await c.play(); await open(p, 'bottom');
  assert.equal((await doll(p)).bottom.tint, 'sky');
  assert.deepEqual(await p.evaluate(() => [document.querySelector('.tint[aria-pressed="true"]').dataset.v, document.querySelector('.tile[data-v="c3"] img:last-child').style.filter]), ['sky', 'hue-rotate(180deg) saturate(1.3) brightness(1.1)']);
  assert.equal(await p.locator('.tint').count(), 8); await p.click('.tint[data-v="n-rose"]'); assert.equal(await p.locator('.tint').count(), 7);
  await p.click('#undo'); assert.equal(await p.getAttribute('.tint[aria-pressed="true"]', 'data-v'), 'sky');
  assert.deepEqual(c.errors, []);
});
test('surprise outfits only use colours the pieces come in', () => {
  const G = engine().G;
  for (let i = 0; i < 400; i++) {
    const lk = G.fixLook({ name: 'x' }); G.surpriseOutfit(lk);
    for (const cat of ['dress', 'top', 'bottom', 'shoes', 'jacket']) if (lk[cat].id) assert.ok(G.tintsOf(G.item(cat, lk[cat].id)).some(c => c.id === lk[cat].tint), `${cat} ${lk[cat].id} ${lk[cat].tint}`);
  }
});
