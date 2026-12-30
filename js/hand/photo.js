/* zeysezhal: the Photo button: one picture of the doll and her backdrop */
(() => {
'use strict';
const G = window.G, { tx, esc, cur, Z, scene, W, H, layers, $, fx } = G;

const loadImg = src => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = src; });
const svgURL = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
const photo = async () => {
  G.openModal(tx('Picture time'), `<p class="empty">${esc(tx('Developing your picture…'))}</p>`);
  const lk = cur(), S = 2, PW = 600 * S, PH = 720 * S;
  try {
    const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH;
    const ctx = cv.getContext('2d');
    ctx.drawImage(await loadImg(svgURL(`<svg viewBox="0 0 600 720" width="${PW}" height="${PH}"><defs>${Z.GLOBAL_DEFS}</defs>${scene(lk.scene, 'ph')}</svg>`)), 0, 0, PW, PH);
    /* the doll box matches the stage: 106% of the height, bottom-aligned, centred */
    const dh = PH * 1.06, dw = dh * W / H, dx = (PW - dw) / 2, dy = PH - dh;
    for (const l of layers(lk, 'ph')) {
      if (l.svg) { ctx.drawImage(await loadImg(svgURL(l.svg.replace('<svg ', `<svg width="${W * 2}" height="${H * 2}" `))), dx, dy, dw, dh); continue; }
      const im = await loadImg(l.src);
      ctx.save();
      if (l.clip) { ctx.beginPath(); ctx.rect(dx, dy, dw, dh * 0.47); ctx.rect(dx, dy, dw * 0.374, dh); ctx.rect(dx + dw * 0.626, dy, dw * 0.374, dh); ctx.clip(); }
      ctx.filter = l.f || 'none';
      ctx.drawImage(im, dx, dy, dw, dh);
      ctx.restore();
    }
    ctx.font = '400 54px Shrikhand, Georgia, serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b81d63'; ctx.lineWidth = 10; ctx.textAlign = 'right';
    ctx.strokeText('zeysezhal', PW - 40, PH - 40); ctx.fillText('zeysezhal', PW - 40, PH - 40);
    const src = cv.toDataURL('image/png');
    $('mbody').innerHTML = `<img class="snap" src="${src}" alt="${esc(fx('dressedUp', lk.name))}"><p class="note">${esc(tx('Press and hold the picture (or right-click it) to save or share it.'))}</p><div class="actions"><a class="btn" href="${src}" download="${esc(lk.name.toLowerCase())}-zeysezhal.png">${esc(tx('Download'))}</a><button class="btn alt" data-act="close">${esc(tx('Done'))}</button></div>`;
  } catch (e) {
    $('mbody').innerHTML = `<p class="empty">${esc(tx('Sorry, the picture could not be made on this device.'))}</p><div class="actions"><button class="btn alt" data-act="close">${esc(tx('Done'))}</button></div>`;
  }
};

Object.assign(G, { photo });
})();
