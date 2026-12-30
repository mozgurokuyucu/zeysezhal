/* every picture the game can ask for exists, and every text has a Turkish version */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { ROOT, engine, scriptsOf } = require('./lib.js');
const w = engine(), TR = w.ZI18N.tr;
const [ART, FACE, SCENES] = [w.ART, w.FACE, w.Z.SCENES.map(s => s.name)].map(x => JSON.parse(JSON.stringify(x)));
const there = f => fs.existsSync(path.join(ROOT, f));
const items = Object.entries(ART.cats).flatMap(([cat, c]) => c.items.map(it => ({ cat, ...it })));
const faceParts = Object.values(FACE).filter(Array.isArray).flat();

test('every picture in the catalogue exists', () => {
  const files = [...items.flatMap(i => [i.src, i.back]), ...faceParts.map(f => f.src), FACE.whites, ...ART.skins.map(s => s.src), 'assets/ghost.webp'].filter(Boolean);
  assert.deepEqual(files.filter(f => !there(f)), []);
  assert.ok(files.length > 400);
});
test('every skin has the body with every set of basics, the arms and the hand', () => {
  const need = ART.skins.flatMap(s => [...ART.cats.under.items.flatMap(u => [`body/${s.id}_${u.id}`, `body/${s.id}_${u.id}_b`]), `arms/${s.id}`, `arms/${s.id}_hand`]).map(f => `assets/${f}.webp`);
  assert.deepEqual(need.filter(f => !there(f)), []);
});
test('ids are unique, and everything in a section with kinds has one of them', () => {
  for (const [cat, c] of Object.entries(ART.cats)) {
    assert.equal(new Set(c.items.map(i => i.id)).size, c.items.length, cat);
    if (c.kinds) for (const k of c.kinds) assert.ok(c.items.some(i => i.kind === k.id), `${cat}: nothing is ${k.id}`);
    assert.deepEqual(c.items.filter(i => c.kinds ? !c.kinds.some(k => k.id === i.kind) : i.kind).map(i => i.id), [], cat);
  }
});
test('no item id has disappeared since the game went online', () => {
  /* a doll remembers ids; a renamed one needs an entry in ALIASES (js/hand/dolls.js) */
  const known = JSON.parse(fs.readFileSync(path.join(__dirname, 'known-ids.json'), 'utf8'));
  for (const [cat, ids] of Object.entries(known)) {
    const now = cat === 'skins' ? ART.skins : ART.cats[cat].items;
    assert.deepEqual(ids.filter(id => !now.some(i => i.id === id)), [], cat);
  }
});
test('every text has a Turkish version', () => {
  const code = fs.readdirSync(path.join(ROOT, 'js/hand')).map(f => fs.readFileSync(path.join(ROOT, 'js/hand', f), 'utf8')).join('\n');
  const all = re => [...code.matchAll(re)].map(m => m[1].replace(/\\'/g, "'"));
  const texts = [...items.map(i => i.name), ...faceParts.map(f => f.name), ...ART.skins.map(s => s.name), ...Object.values(ART.cats).flatMap(c => (c.kinds || []).map(k => k.name)), ...SCENES,
    ...all(/\btx\('((?:[^'\\]|\\.)+)'\)/g), ...all(/\bsec\('([^']+)'/g), ...all(/\b(?:name|label|small): '([^']+)'/g)];
  const missing = texts.filter(s => s && TR.t[s] == null && TR.t[s.replace(/ \d+$/, ' #')] == null && !['zeysezhal', 'Zey', 'Sez', 'Hal'].includes(s));
  assert.deepEqual([...new Set(missing)], []);
  assert.deepEqual([...new Set(all(/\bfx\('(\w+)'/g))].filter(k => !TR.f[k]), []);
});
test('the pages load only files that exist', () => {
  for (const page of ['index.html', 'classic.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    const files = [...scriptsOf(page), ...[...html.matchAll(/<link [^>]*href="([^"?]+)/g)].map(m => m[1]).filter(f => !f.startsWith('https:'))];
    assert.deepEqual(files.filter(f => !there(f)), [], page); assert.ok(files.length > 5);
  }
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), preview = /property="og:image" content="https:\/\/[^/]+\/zeysezhal\/([^"]+)"/.exec(read('index.html'))[1];
  const more = [preview, ...JSON.parse(read('manifest.webmanifest')).icons.map(i => i.src), ...[...read('fonts/fonts.css').matchAll(/url\(([^)]+)\)/g)].map(m => `fonts/${m[1]}`)];
  assert.deepEqual(more.filter(f => !there(f)), []); assert.ok(more.length > 8);
});
