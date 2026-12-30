/* zeysezhal without a connection: keeps a copy of the game in the browser.
   - Pages, scripts and styles come from the network whenever it answers, so a change to the game reaches everyone at once.
     The copy is only used when the network does not answer, or not within a few seconds.
   - Pictures and fonts come from the copy. Each one is looked up again at most once a day, so new drawings arrive too.
   Dolls are not kept here: js/hand/save.js looks after them. */
const CACHE = 'zeysezhal-1', PAGES = ['index.html', 'classic.html'], WAIT = 4000, DAY = 864e5;
const FONTS = ['nunito-latin', 'nunito-latin-ext', 'shrikhand-latin', 'shrikhand-latin-ext'].map(f => `fonts/${f}.woff2`);
const at = file => new URL(file, registration.scope).href;
const pageKey = url => { const u = new URL(url); u.search = u.hash = ''; return u.href === registration.scope ? at('index.html') : u.href; };

/* the scripts, styles and icons a page asks for */
const partsOf = html => [...html.matchAll(/(?:src|href)="([^":#]+\.(?:js|css|svg|png|webmanifest)(?:\?[^"]*)?)"/g)].map(m => at(m[1]));
/* a page is only put away once everything it asks for is there, so the copy always fits together */
const putAway = async (key, res) => {
  const c = await caches.open(CACHE), html = await res.clone().text();
  await Promise.all(partsOf(html).map(async u => { if (await c.match(u)) return; const r = await fetch(u); if (!r.ok) throw new Error(u); await c.put(u, r); }));
  await c.put(key, res);
  /* scripts and styles that no page asks for any more: the ones with an older number behind them */
  const used = new Set();
  for (const p of PAGES) { const r = await c.match(at(p)); if (r) partsOf(await r.text()).forEach(u => used.add(u)); }
  for (const q of await c.keys()) if (/\.(js|css)(\?|$)/.test(q.url) && !used.has(q.url)) await c.delete(q);
};
/* one page after the other: clearing up after one must not take away what the next one has just fetched */
let line = Promise.resolve();
const keepPage = (key, res) => { const job = line.then(() => putAway(key, res)); line = job.catch(() => {}); return job; };
const keepFile = async (key, res) => (await caches.open(CACHE)).put(key, res);

/* when a page had to come from the copy, its scripts and styles do too for a moment: no second wait, and never an old page with new scripts */
let copyUntil = 0;
const networkFirst = (e, key, keep) => {
  const page = keep === keepPage, fromCopy = had => { if (page) copyUntil = Date.now() + 20000; return had; };
  const net = fetch(e.request), copy = net.then(r => r.clone());
  e.waitUntil(copy.then(r => r.ok ? keep(key, r) : null).catch(() => {}));
  e.respondWith((async () => {
    const had = await (await caches.open(CACHE)).match(key);
    if (!had) return net;
    if (!page && Date.now() < copyUntil) return had;
    return Promise.race([net.then(r => r.ok ? r : fromCopy(had), () => fromCopy(had)), new Promise(ok => setTimeout(ok, WAIT)).then(() => fromCopy(had))]);
  })());
};
const copyFirst = e => e.respondWith((async () => {
  const c = await caches.open(CACHE), url = e.request.url, had = await c.match(url);
  if (!had) { const r = await fetch(e.request); if (r.ok) e.waitUntil(c.put(url, r.clone()).catch(() => {})); return r; }
  if (!(Date.now() - Date.parse(had.headers.get('date')) < DAY)) e.waitUntil(fetch(url, { cache: 'no-cache' }).then(r => r.ok ? c.put(url, r) : null).catch(() => {}));
  return had;
})());

addEventListener('install', e => { skipWaiting(); e.waitUntil((async () => {
  await (await caches.open(CACHE)).addAll([...FONTS, 'assets/ghost.webp'].map(at));
  const [game, ...others] = PAGES.map(async p => { const r = await fetch(at(p)); if (!r.ok) throw new Error(p); await keepPage(at(p), r); });
  await game; await Promise.allSettled(others);
})()); });
/* other games of the same owner live at the same address, so only our own old copies are removed */
addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('zeysezhal-') && k !== CACHE) await caches.delete(k);
  await clients.claim();
})()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(registration.scope)) return;
  if (e.request.mode === 'navigate') networkFirst(e, pageKey(u), keepPage);
  else if (/\.(webp|png|jpg|svg|woff2)$/.test(u.pathname)) copyFirst(e);
  else if (/\.(js|css|webmanifest)$/.test(u.pathname)) networkFirst(e, u.href, keepFile);
});
/* js/hand/offline.js sends the pictures the copy should have; the ones already there are skipped */
addEventListener('message', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), had = new Set((await c.keys()).map(q => q.url));
  const todo = ((e.data && e.data.get) || []).filter(u => String(u).startsWith(registration.scope) && !had.has(u));
  const work = async () => { for (let u; (u = todo.shift());) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (x) { return; } } };
  await Promise.all([work(), work(), work(), work()]);
})()));
