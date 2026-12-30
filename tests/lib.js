/* shared by the tests: a small web server for the game, and a browser page with the game open */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { chromium, devices } = require('playwright');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const KEY = 'zeysezhal.save';

let server, browser;
/* the game lives in a folder, as it does on GitHub Pages; other folders are not its own */
const HOME = '/zeysezhal/';
/* net.down: no answer at all; net.slow: milliseconds before each answer; net.change[file]: { body(old), headers, wait } for one file */
const net = { down: false, slow: 0, change: {} };
const start = async () => {
  server = http.createServer((q, r) => {
    if (net.down) return q.destroy();
    const at = decodeURIComponent(new URL(q.url, 'http://x').pathname), name = at.slice(HOME.length) || 'index.html', f = path.join(ROOT, name), other = net.change[name] || {};
    fs.readFile(f, (e, d) => setTimeout(() => {
      if (e || !at.startsWith(HOME) || !f.startsWith(ROOT)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/html', ...other.headers }); r.end(other.body ? other.body(d) : d);
    }, other.wait || net.slow).unref());
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  browser = await chromium.launch();
};
const stop = async () => { await browser.close(); server.closeAllConnections(); await new Promise(ok => server.close(ok)); };
const url = (file = '') => `http://127.0.0.1:${server.address().port}${HOME}${file}`;

const PHONE = { viewport: { width: 390, height: 664 }, locale: 'tr-TR', serviceWorkers: 'block' };
/* a browser window of its own (own storage) */
const visitor = async (t, { init, arg, ...o } = {}) => {
  const c = await browser.newContext({ ...PHONE, ...o }); t.after(() => c.close()); c.setDefaultTimeout(6000);
  if (init) await c.addInitScript(init, arg);
  c.errors = []; c.on('weberror', e => c.errors.push(String(e.error())));
  c.play = async (at = url()) => { const p = await c.newPage(); await p.goto(at); await p.waitForSelector('#doll img'); await p.evaluate(() => document.fonts.ready.then(() => {})); return p; };
  return c;
};
const play = async (t, o) => (await visitor(t, o)).play();
const saveOf = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const namesOf = async p => (await saveOf(p)).dolls.map(d => d.name);
/* put a code into Save & load, as if it was pasted there */
const paste = (p, save) => p.evaluate(txt => {
  document.getElementById('savebtn').click();
  document.querySelector('#mbody details.more').open = true;
  const box = document.getElementById('bk-in'); box.value = txt; box.dispatchEvent(new Event('input', { bubbles: true }));
}, 'ZEYSEZHAL-SAVE ' + JSON.stringify(save));

/* the game's files without a browser, for checks on the catalogue, the texts and the save format */
const scriptsOf = page => [...fs.readFileSync(path.join(ROOT, page), 'utf8').matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
const engine = () => {
  const none = () => {}, el = { addEventListener: none };
  const w = { console, navigator: { language: 'en', languages: ['en'] }, document: { getElementById: () => el, addEventListener: none }, addEventListener: none, setTimeout, clearTimeout, URL };
  w.window = w; vm.createContext(w);
  scriptsOf('index.html').filter(f => !/\/(game)\.js$/.test(f)).forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w, { filename: f }));
  return w;
};
module.exports = { ROOT, KEY, net, devices, start, stop, url, visitor, play, saveOf, namesOf, paste, engine, scriptsOf };
