/* makes the pictures in icons/ out of icon.svg and the game itself:  node tools/icons.js
   icon-180       iPhone and iPad (square, they round it themselves)
   icon-192, 512  Android and computers
   maskable-512   Android, which cuts it to any shape: the drawing stays inside the middle
   preview.jpg    the picture a chat shows next to the link */
const fs = require('node:fs'), path = require('node:path'), { chromium } = require('playwright');
const { ROOT, start, stop, url } = require('../tests/lib.js');
const OUT = path.join(ROOT, 'icons'), svg = fs.readFileSync(path.join(ROOT, 'icon.svg'), 'utf8');
const drawing = svg.replace(/^[\s\S]*?<rect[^>]*>/, '').replace('</svg>', '');
const square = (size, scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}"><rect width="512" height="512" fill="#e5307f"/><g transform="translate(256 262) scale(${scale}) translate(-256 -262)">${drawing}</g></svg>`;

(async () => {
  await start();
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (file, html, w, h, o = {}) => { await p.setViewportSize({ width: w, height: h }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`); await p.screenshot({ path: path.join(OUT, file), ...o }); };
  await shot('icon-180.png', square(180, 1), 180, 180);
  await shot('maskable-512.png', square(512, .8), 512, 512);
  for (const n of [192, 512]) await shot(`icon-${n}.png`, svg.replace('<svg ', `<svg width="${n}" height="${n}" `), n, n, { omitBackground: true });

  await p.setViewportSize({ width: 1200, height: 630 });
  await p.goto(url()); await p.waitForSelector('#doll img');
  await p.evaluate(async () => {
    const face = o => ({ on: true, eyes: '1', lash: '1', nose: '3', ears: '1', ...o });
    const dolls = [
      { name: 'a', skin: 'h', hair: { id: '7', tint: 'black' }, dress: { id: 'c3', tint: 'n-sun' }, acc: { ids: ['c3', 'c4'] }, fp: face({ pupil: '4', eye: 'brown', brow: '5', mouth: '2', lip: 'berry', decor: ['2'] }) },
      { name: 'b', skin: 'q', hair: { id: '8', tint: 'auburn' }, dress: { id: 'c5' }, acc: { ids: ['c5', 'c6'] }, head: { id: 'f18' }, fp: face({ pupil: '1', eye: 'green', brow: '1', mouth: '1', lip: 'pink', decor: ['1', '4'] }) },
      { name: 'c', skin: 'e', hair: { id: '6', tint: 'dark' }, top: { id: 'c5', tint: 'n-mint' }, bottom: { id: 'c1' }, acc: { ids: ['c8'] }, fp: face({ pupil: '2', eye: 'hazel', brow: '2', mouth: '5', lip: 'coral', decor: ['1'] }) }
    ].map(d => G.fixLook(d));
    const doll = (d, i) => `<div style="position:absolute;top:${i === 1 ? -100 : -84}px;left:${[-136, 213, 562][i]}px;width:774px;height:1161px;z-index:${i === 1 ? 2 : 1};filter:drop-shadow(0 6px 14px #3a143055)"><div class="stack" style="position:absolute;inset:0">${G.layerHTML(G.layers(d, 'pv' + i))}</div></div>`;
    document.body.innerHTML = `<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at 50% 42%, #ffd7e8 0 330px, #ffb3d3 331px 520px, #ff8cc6 521px)">${dolls.map(doll).join('')}
      <div style="position:absolute;z-index:3;inset:auto 0 0;height:190px;background:linear-gradient(#e5307f00, #e5307f 62%)"></div>
      <div style="position:absolute;z-index:4;inset:auto 0 26px;text-align:center;font:400 118px/1 Shrikhand;color:#fff;text-shadow:0 5px 0 #b81d63">zeysezhal</div></div>`;
    await document.fonts.load('400 118px Shrikhand'); await Promise.all([...document.images].map(i => { i.decoding = 'sync'; return i.decode(); }));
  });
  await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(OUT, 'preview.jpg'), type: 'jpeg', quality: 86 });
  await b.close(); await stop();
})();
