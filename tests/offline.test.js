/* the game opens without a connection, and a new version still reaches everyone */
const { test, before, after } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ROOT, net, start, stop, url, visitor, namesOf } = require('./lib.js');
before(start); after(stop);
const CACHE = 'zeysezhal-1', HERE = 'index.html?offline';
const calm = () => Object.assign(net, { down: false, slow: 0, change: {} });
const guest = (t, o) => { t.after(calm); return visitor(t, { serviceWorkers: 'allow', ...o }); };
/* asks again and again (waitForFunction does not wait for an answer that takes a moment) */
const until = async (p, fn, arg) => { for (const end = Date.now() + 15000; ;) { if (await p.evaluate(fn, arg)) return; if (Date.now() > end) throw new Error(`waited in vain: ${fn}`); await p.waitForTimeout(80); } };
/* waits until the copy holds what is on the page, or every picture of the game */
const copied = (p, all) => until(p, async ([name, every]) => {
  const had = new Set((await (await caches.open(name)).keys()).map(q => q.url)), want = every ? G.allPictures().map(u => new URL(u, document.baseURI).href) : [...document.images].map(i => i.src);
  return [...had].some(u => u.endsWith('/index.html')) && want.every(u => had.has(u));
}, [CACHE, all]);
const allDrawn = p => p.evaluate(async () => { await document.fonts.ready; return [...document.querySelectorAll('#doll img, #dolls img')].every(i => i.naturalWidth > 0) && document.fonts.check('800 16px Nunito', 'ğ') && document.fonts.check('30px Shrikhand'); });

test('after a single visit the game opens without a connection, with the same dolls', async t => {
  const c = await guest(t), p = await c.play(url(HERE)); await p.click('#adddoll'); await copied(p);
  const names = await namesOf(p); net.down = true;
  await p.reload(); await p.waitForSelector('#doll img'); await p.waitForTimeout(300);
  assert.deepEqual(await namesOf(p), names); assert.ok(await allDrawn(p)); assert.deepEqual(c.errors, []);
});
test('the copy is complete, whichever of the two pages is put away first', async t => {
  for (const last of ['js/hand/lang.js', 'js/clothes.js']) {
    net.change[last] = { wait: 900 };
    const c = await guest(t), p = await c.play(url(HERE)); await copied(p);
    const gone = await p.evaluate(async n => { const k = await caches.open(n), out = []; for (const page of ['index.html', 'classic.html']) { const html = await (await k.match(new URL(page, document.baseURI).href)).text(); for (const [, f] of html.matchAll(/(?:src|href)="([^":#]+\.(?:js|css)\?[^"]*)"/g)) if (!await k.match(new URL(f, document.baseURI).href)) out.push(`${page}: ${f}`); } return out; }, CACHE);
    assert.deepEqual(gone, []); calm();
  }
});
test('whoever comes back can use the whole wardrobe without a connection', async t => {
  const c = await guest(t), first = await c.play(url(HERE)); await copied(first); await first.close();
  const p = await c.play(url(HERE)); await copied(p, true); net.down = true;
  const lost = await p.evaluate(async () => { const out = []; for (const u of G.allPictures()) { const r = await fetch(u).catch(() => null); if (!r || !r.ok) out.push(u); } return [G.allPictures().length, out]; });
  assert.ok(lost[0] > 450); assert.equal(lost[1].length, 0, `missing: ${lost[1].slice(0, 5)}`);
});
test('a new version is there at the next visit, and the older scripts are cleared away', async t => {
  const c = await guest(t), p = await c.play(url(HERE)); await copied(p);
  net.change['index.html'] = { body: d => String(d).replace(/lang\.js\?v=\d+/, 'lang.js?v=999').replace('<h1 class="logo">zeysezhal', '<h1 class="logo">yeni') };
  await p.reload(); await p.waitForSelector('#doll img'); assert.equal(await p.textContent('.logo'), 'yeni');
  const langs = () => p.evaluate(async n => (await (await caches.open(n)).keys()).map(q => q.url).filter(u => /lang\.js/.test(u)).map(u => u.split('?')[1]), CACHE);
  await until(p, async n => (await (await caches.open(n)).keys()).filter(q => /lang\.js/.test(q.url)).length === 1, CACHE);
  assert.deepEqual(await langs(), ['v=999']);
  net.down = true; await p.reload(); await p.waitForSelector('#doll img'); assert.equal(await p.textContent('.logo'), 'yeni'); assert.deepEqual(c.errors, []);
});
test('a network that hardly answers does not keep anybody waiting', async t => {
  const c = await guest(t), p = await c.play(url(HERE)); await copied(p); c.setDefaultTimeout(20000);
  net.slow = 30000; const t0 = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.waitForSelector('#doll img');
  assert.ok(Date.now() - t0 < 15000, `${Date.now() - t0} ms`);
});
test('a changed drawing arrives, a day later at most', async t => {
  const c = await guest(t), p = await c.play(url(HERE)), pic = 'assets/ghost.webp', other = fs.readFileSync(path.join(ROOT, 'assets/body/a_bra.webp')); await copied(p);
  net.change[pic] = { body: () => other };
  const size = () => p.evaluate(async ([n, f]) => (await (await (await caches.open(n)).match(new URL(f, document.baseURI).href)).arrayBuffer()).byteLength, [CACHE, pic]);
  const old = await size(); await p.reload(); await p.waitForSelector('#doll img'); await p.waitForTimeout(300); assert.equal(await size(), old); /* looked up today */
  await p.evaluate(async ([n, f]) => { const k = await caches.open(n), u = new URL(f, document.baseURI).href, r = await k.match(u); await k.put(u, new Response(await r.blob(), { headers: { date: new Date(Date.now() - 2 * 864e5).toUTCString() } })); }, [CACHE, pic]);
  await p.evaluate(u => fetch(u), pic); await until(p, async ([n, f, len]) => (await (await (await caches.open(n)).match(new URL(f, document.baseURI).href)).arrayBuffer()).byteLength === len, [CACHE, pic, other.length]);
});
test('copies of other games at the same address are left alone', async t => {
  const c = await guest(t), p = await c.newPage(); await p.goto(url('icons/icon-192.png'));
  await p.evaluate(async () => { await caches.open('another-game'); await caches.open('zeysezhal-0'); }); await p.close();
  const q = await c.play(url(HERE)); await copied(q); assert.deepEqual((await q.evaluate(() => caches.keys())).sort(), ['another-game', CACHE]);
});
test("on the maker's own computer there is no copy unless asked for", async t => {
  const c = await guest(t), p = await c.play(), many = () => p.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length);
  await p.waitForTimeout(500); assert.equal(await many(), 0);
  const q = await c.play(url(HERE)); await copied(q); assert.equal(await many(), 1); await q.close();
  await p.reload(); await p.waitForSelector('#doll img'); await until(p, async () => !(await navigator.serviceWorker.getRegistrations()).length);
});
