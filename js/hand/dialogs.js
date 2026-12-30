/* zeysezhal: the pop-up windows: saved looks, save & load, history */
(() => {
'use strict';
const G = window.G, { MAX_DOLLS, $, esc, clone, nid, tx, fx, cur, fixLook, lookPic, faces, ls, saved, save, readCode, readFile, readBackups, MAX_LOOKS, FILE_SAVED_KEY } = G;

const modal = $('modal');
let again = null; /* draws the open window anew, when the dolls changed in another tab */
let winNo = 0; /* which window is open, for work that ends after it may have been closed */
const openModal = (title, html, redraw = null) => { again = redraw; $('modal-title').textContent = title; $('mbody').innerHTML = html; if (modal.showModal) { if (!modal.open) modal.showModal(); } else modal.setAttribute('open', ''); return ++winNo; };
const modalShows = n => modal.open && n === winNo;
const closeModal = () => { if (modal.close) modal.close(); else modal.removeAttribute('open'); };
const redrawModal = () => { if (modal.open && again) again(); };
/* a short message over the game, with one thing to do about it */
let toastTimer = 0;
const toast = (text, label, fn, stay = 12000) => {
  const box = $('toast');
  box.innerHTML = `<span>${esc(text)}</span><button class="chip">${esc(label)}</button><button class="x" aria-label="${esc(tx('Close'))}">&times;</button>`;
  const hide = () => { clearTimeout(toastTimer); box.hidden = true; box.innerHTML = ''; };
  box.querySelector('.chip').onclick = () => { hide(); fn(); };
  box.querySelector('.x').onclick = hide;
  box.hidden = false;
  clearTimeout(toastTimer); if (stay) toastTimer = setTimeout(hide, stay);
};

/* ---- saved looks ---- */
/* tap a look to wear it; + makes a new doll from it; the newest look is marked right after saving */
const drawLooks = ({ justSaved = false, justDeleted = false } = {}) => {
  const Ls = G.state.looks, room = G.state.dolls.length < MAX_DOLLS;
  openModal(tx('Saved looks'), `${justDeleted ? `<p class="ok">${esc(tx('Look deleted.'))} <button class="chip" data-act="undolook">${esc(tx('Undo'))}</button></p>` : ''}<div class="actions" style="margin-top:0"><button class="btn${justSaved ? ' done' : ''}" data-act="savelook">${esc(justSaved ? tx('Saved!') : fx('saveLook', cur().name))}</button></div>` +
    (Ls.length ? `<p class="note">${esc(fx(room ? 'tapLook' : 'tapLookFull', cur().name))}</p><div class="lookgrid">${Ls.map((l, i) => `<div class="look${justSaved && i === 0 ? ' fresh' : ''}"><button class="look" style="border:0;width:100%;padding:0" data-act="wear" data-v="${i}" aria-label="${esc(fx('wearLook', i + 1))}">${lookPic(fixLook(clone(l.look)), nid('lk'))}</button><button class="del" data-act="dellook" data-v="${i}" aria-label="${esc(fx('deleteLook', i + 1))}">&times;</button>${room ? `<button class="mk" data-act="lookdoll" data-v="${i}" aria-label="${esc(fx('lookToDoll', i + 1))}" title="${esc(tx('New doll with this look'))}">+</button>` : ''}</div>`).join('')}</div>`
      : `<p class="empty">${esc(tx('No saved looks yet. Dress a doll up, then save the outfit here to wear it again later.'))}</p>`) + `<div class="actions"><button class="btn alt" data-act="open-backups">${esc(tx('Save & load'))}</button></div>`, drawLooks);
  const back = $('mbody').querySelector('[data-act="undolook"]'); if (back) back.focus();
};
const saveLook = () => { G.state.looks.unshift({ look: clone(cur()), t: Date.now() }); G.state.looks = G.state.looks.slice(0, MAX_LOOKS); save(); drawLooks({ justSaved: true }); };

/* ---- backups: automatic list, backup codes and files ---- */
const fmtTime = t => { try { return new Date(t).toLocaleString(G.lang === 'tr' ? 'tr-TR' : [], { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return new Date(t).toLocaleString(); } };
const reasonText = r => {
  r = r || 'Automatic';
  let m = /^Before a fresh outfit for (.+)$/.exec(r); if (m) return fx('bkFresh', m[1]);
  m = /^Before removing (.+)$/.exec(r); if (m) return fx('bkRemove', m[1]);
  return tx(r);
};
const describeSave = s => fx('saveDesc', s.dolls.length, s.dolls.map(d => esc(String(d.name || tx('Doll')))).join(', '), Array.isArray(s.looks) ? s.looks.length : 0);
/* ---- save & load ----
   Dolls save themselves; this screen only has to answer three things: "is it saved?" (yes, here),
   "keep a copy / move to another phone" (one button: a file, shared or downloaded) and
   "open dolls" (a file, a dropped file or a pasted code: the dolls are shown first, then ADDED to
   the ones here, never silently replacing them). Every open, restore and import can be undone. */
/* On iPhone and iPad a browser may delete what a site keeps after 7 days without a visit; a game opened from the
   Home Screen keeps it, but has a memory of its own, so the dolls have to be taken along in a file. */
const needsHome = () => (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
  !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
const ago = t => {
  const s = (Date.now() - t) / 1000;
  if (s < 45) return tx('just now');
  try {
    const rtf = new Intl.RelativeTimeFormat(G.lang === 'tr' ? 'tr' : 'en', { numeric: 'auto' });
    if (s < 3600) return rtf.format(-Math.round(s / 60), 'minute');
    if (s < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
    if (s < 7 * 86400) return rtf.format(-Math.round(s / 86400), 'day');
  } catch (e) { /* no relative times in this browser */ }
  return fmtTime(t);
};
const openFile = async file => {
  const raw = file && file.size < 5e6 ? readCode(await readFile(file)) : null;
  if (raw) drawPreview(raw); else drawSaveHub({ bad: true });
};
G.pending = null;
const drawPreview = raw => {
  G.pending = raw;
  const t = s => esc(tx(s));
  openModal(tx('Open dolls'), `<div class="bk"><p class="note" style="margin-top:0">${fx('fileHas', describeSave(raw))}${raw.savedAt ? ' ' + esc(fx('savedOn', fmtTime(raw.savedAt))) : ''}</p>
${faces(raw.dolls, 12, nid('pv'))}
<div class="actions"><button class="btn" data-act="imp-add">${t('Add to my dolls')}</button><button class="btn alt" data-act="imp-replace">${t('Replace my dolls')}</button></div>
<p class="note small">${t('REPLACE_NOTE')}</p>
<div class="actions"><button class="chip" data-act="imp-cancel">${t('Cancel')}</button></div></div>`);
};
const classicBlock = c => `<h3>${esc(tx('Dolls from the classic version'))}</h3><p class="note">${describeSave(c)}. ${esc(tx(G.state.importedClassic ? 'They were brought back already; you can bring them back again.' : 'Bring them into this game; their outfits are matched to the closest hand-drawn clothes.'))}</p><div class="actions"><button class="btn alt" data-act="classic-in">${esc(tx('Bring them back'))}</button></div>`;
const drawSaveHub = (o = {}) => {
  const t = s => esc(tx(s)), c = G.classicSave(), fileAt = +ls.get(FILE_SAVED_KEY) || 0;
  const msg = o.msg ? `<p class="ok">${o.msg}${o.undo && G.undoData ? ` <button class="chip" data-act="bk-undo">${t('Undo')}</button>` : ''}</p>` : o.bad ? `<p class="bad">${t('BAD_FILE')}</p>` : '';
  const home = needsHome();
  const box = saved.ok
    ? `<div class="savedbox"><i aria-hidden="true">✓</i><span><b>${t('AUTO_TITLE')}</b><small>${esc(fx('autoSub', ago(saved.at || Date.now()), home))}</small></span></div>`
    : `<div class="savedbox no"><i aria-hidden="true">!</i><span><b>${t('NOT_SAVED_TITLE')}</b><small>${t('NOT_SAVED_NOTE')}</small></span></div>`;
  openModal(tx('Save & load'), `<div class="bk">${msg}
${box}
${home && saved.ok ? `<div class="home"><b>${t('HOME_TITLE')}</b><p>${t('HOME_NOTE')}</p><ol><li>${t('HOME_1')}</li><li>${t('HOME_2')}</li><li>${t('HOME_3')}</li></ol></div>` : ''}
<h3>${t('Keep a copy')}</h3>
<p class="note">${t('KEEP_NOTE')}</p>
<div class="actions"><button class="btn" data-act="bk-save">${t('Save to a file')}</button></div>
<p class="note small">${fileAt ? esc(fx('lastCopy', ago(fileAt))) : t('No copy saved yet.')}</p>
<h3>${t('Open dolls')}</h3>
<p class="note">${t('OPEN_NOTE')}${matchMedia('(pointer: coarse)').matches ? '' : ' ' + t('You can also drop the file here.')}</p>
<div class="actions"><label class="btn" for="bk-filein">${t('Open a file')}</label><input type="file" id="bk-filein" accept=".txt,.json,text/plain,application/json" hidden></div>
<details class="more"${o.code ? ' open' : ''}><summary>${t('Use a code instead')}</summary>
<p class="note">${t('CODE_NOTE')}</p>
<div class="actions"><button class="btn alt" data-act="bk-copy">${t('Copy my code')}</button></div>
<textarea id="bk-out" readonly hidden aria-label="${t('Copy my code')}"></textarea>
<textarea id="bk-in" placeholder="${t('Paste a code here')}" aria-label="${t('Code to open')}"></textarea>
</details>
${c && !G.state.importedClassic ? classicBlock(c) : ''}
<details class="more" id="bk-history"><summary>${t('Go back in time')}</summary><p class="note">${t('HISTORY_NOTE')}</p><div id="bk-list"></div>${c && G.state.importedClassic ? classicBlock(c) : ''}</details>
</div>`, drawSaveHub);
};
/* the history is drawn only when opened: each version shows its first faces */
const drawHistory = () => {
  const box = $('bk-list'); if (!box || box.dataset.done) return;
  box.dataset.done = '1';
  const list = readBackups();
  box.innerHTML = list.length ? list.map((b, i) => `<div class="bkrow" title="${describeSave(b.data)}">${faces(b.data.dolls, 3, 'hb' + i + '_', true)}<span><b>${esc(ago(b.t))}</b><small>${esc(reasonText(b.reason))} · ${esc(fx('countOnly', b.data.dolls.length, (b.data.looks || []).length))}</small></span><button class="chip" data-act="bk-auto" data-v="${i}">${esc(tx('Bring back'))}</button></div>`).join('') : `<p class="note">${esc(tx('None yet. They appear as you play.'))}</p>`;
};

Object.assign(G, { modal, openModal, modalShows, closeModal, redrawModal, toast, drawLooks, saveLook, describeSave, ago, needsHome, openFile, drawPreview, drawSaveHub, drawHistory });
})();
