/* zeysezhal: the Photo button: one picture of the doll and her backdrop */
(() => {
'use strict';
const G = window.G, { Z, W, H, $, esc, scene, tx, fx, cur, layers, layerHTML, shiftPixels, openModal, modalShows } = G;

const loadImg = src => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
/* a layer in its shifted colours */
const shifted = (im, f) => {
  const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
  const d = c.getImageData(0, 0, cv.width, cv.height);
  shiftPixels(d.data, f); c.putImageData(d, 0, 0);
  return cv;
};
const paint = async lk => {
  const S = 2, PW = 600 * S, PH = 720 * S, cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
  const ctx = cv.getContext('2d'), L = layers(lk, 'ph');
  const [back, ...pics] = await Promise.all([
    loadImg(svgURL(`<svg viewBox="0 0 600 720" width="${PW}" height="${PH}"><defs>${Z.GLOBAL_DEFS}</defs>${scene(lk.scene, 'ph')}</svg>`)),
    ...L.map(l => loadImg(l.svg ? svgURL(l.svg.replace('<svg ', `<svg width="${W * 2}" height="${H * 2}" `)) : l.src)),
    document.fonts ? document.fonts.load('400 54px Shrikhand').catch(() => {}) : null
  ]);
  ctx.drawImage(back, 0, 0, PW, PH);
  /* the doll box matches the stage: 106% of the height, bottom-aligned, centred */
  const dh = PH * 1.06, dw = dh * W / H, dx = (PW - dw) / 2, dy = PH - dh;
  L.forEach((l, i) => {
    ctx.save();
    if (l.clip) { ctx.beginPath(); ctx.rect(dx, dy, dw, dh * 0.47); ctx.rect(dx, dy, dw * 0.374, dh); ctx.rect(dx + dw * 0.626, dy, dw * 0.374, dh); ctx.clip(); }
    ctx.drawImage(l.f ? shifted(pics[i], l.f) : pics[i], dx, dy, dw, dh);
    ctx.restore();
  });
  ctx.font = '400 54px Shrikhand, Georgia, serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b81d63'; ctx.lineWidth = 10; ctx.textAlign = 'right';
  ctx.strokeText('zeysezhal', PW - 40, PH - 40); ctx.fillText('zeysezhal', PW - 40, PH - 40);
  return cv.toDataURL('image/png');
};
const photo = async () => {
  const win = openModal(tx('Picture time'), `<p class="empty">${esc(tx('Developing your picture…'))}</p>`);
  const lk = cur(), done = `<button class="btn alt" data-act="close">${esc(tx('Done'))}</button>`;
  let html;
  try {
    const src = await paint(lk);
    html = `<img class="snap" src="${src}" alt="${esc(fx('dressedUp', lk.name))}"><p class="note">${esc(tx('Press and hold the picture (or right-click it) to save or share it.'))}</p><div class="actions"><a class="btn" href="${src}" download="${esc(lk.name.toLowerCase())}-zeysezhal.png">${esc(tx('Download'))}</a>${done}</div>`;
  } catch (e) {
    /* opened straight from a folder, a browser does not let the game read its own pictures, so there can be no
       picture file; the same picture is shown on the page for a screenshot */
    html = `<div class="snapbox" role="img" aria-label="${esc(fx('dressedUp', lk.name))}"><svg viewBox="0 0 600 720" aria-hidden="true">${scene(lk.scene, 'ps')}</svg><div class="dollbox">${layerHTML(layers(lk, 'pd'))}</div><b aria-hidden="true">zeysezhal</b></div><p class="note">${esc(tx('No picture file could be made here. Take a screenshot to keep this picture.'))}</p><div class="actions">${done}</div>`;
  }
  if (modalShows(win)) $('mbody').innerHTML = html;
};

Object.assign(G, { photo });
})();
