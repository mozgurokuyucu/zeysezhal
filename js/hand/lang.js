/* zeysezhal: language: English, or Turkish from js/i18n.js */
(() => {
'use strict';
const G = window.G;

/* ---- language: English, or Turkish from js/i18n.js. Turkish phones start in Turkish; the choice is remembered.
   Text is written in English below and passed through tx(); sentences with names or numbers use fx(). ---- */
const LANG_KEY = 'zeysezhal.lang';
const EN = { /* the longer English texts, by key */
  DOLL_NOTE: 'Every doll keeps her own outfit. Your dolls and looks save themselves on this device, with automatic backups. Use Save &amp; load to keep a copy for good or move dolls to another phone.',
  CREDIT: 'Doll, clothes and face art: DOLL packs by Maelle Marylloup (maellemarylloup.itch.io). All bags and many tops, skirts and shorts: the hale1 picture sheets. Mermaid tails, backdrops and the game face: zeysezhal. Prefer the old look? <a href="classic.html">Play the classic drawings</a>.',
  MER_NOTE: 'A tail swaps out the bottom and dress, and hides shoes and socks. A mermaid top swaps out the top and dress. Try the Under the sea backdrop.',
  AUTO_TITLE: 'Your dolls are saved on this device',
  KEEP_NOTE: 'Save a file to keep your dolls safe for good, or to open them on another phone or computer.',
  FILE_SAVED: 'File saved! Keep it somewhere safe, like your Files app, Google Drive or a message to yourself.',
  OPEN_NOTE: 'Open a zeysezhal file. Its dolls are added to yours, so none of yours are lost.',
  CODE_NOTE: 'A code holds the same dolls as a file, written as text. Send it to yourself in a message, then paste it here on the other phone or computer.',
  HISTORY_NOTE: 'The game keeps your last versions. Bring one back if something went wrong; your dolls as they are now are kept too.',
  REPLACE_NOTE: '"Replace my dolls" puts these in place of the dolls you have now. Yours stay in Go back in time.',
  UNDONE: 'Undone. Your dolls are back as they were.',
  BAD_FILE: 'That is not a zeysezhal save. Try another file or code.',
  NOT_SAVED: 'This browser is not letting the game save your dolls.',
  NOT_SAVED_TITLE: 'Your dolls are not saved on this device',
  NOT_SAVED_NOTE: 'This browser is not letting the game keep anything. A private window or blocked site data can cause this. Save your dolls to a file before you close the game.',
  HOME_HINT: 'A browser on iPhone may delete your dolls if you do not play for 7 days. A game on the Home Screen keeps them.',
  HOME_TITLE: 'On iPhone and iPad, add the game to your Home Screen',
  HOME_NOTE: 'The browser may delete your dolls if you do not play for 7 days. A game opened from the Home Screen keeps them, and opens without a connection too. It starts out empty, so take your dolls along:',
  HOME_1: 'Save your dolls to a file with the button below.',
  HOME_2: 'Tap Share in the browser, then Add to Home Screen.',
  HOME_3: 'Open the game from the Home Screen, come to this window there and tap Open a file.',
  NO_FAVS: 'No favourites here yet. Tap the heart on a piece you love.',
  CLASSIC_ASK: 'Bring them into the new hand-drawn game? Their hair, face and outfits are matched to the closest new pieces. They also stay in the classic game.'
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const EN_F = {
  dressedUp: n => `${n}, dressed up`,
  removeBtn: n => `Remove ${n}`,
  removeAsk: n => `Tap again to remove ${n}`,
  bkFresh: n => `Before a fresh outfit for ${n}`,
  bkRemove: n => `Before removing ${n}`,
  saveLook: n => `Save ${n}'s look`,
  tapLook: n => `Tap a look to dress ${n} in it, or + to make it a new doll.`,
  tapLookFull: n => `Tap a look to dress ${n} in it.`,
  wearLook: i => `Wear look ${i}`,
  deleteLook: i => `Delete look ${i}`,
  lookToDoll: i => `Make a new doll with look ${i}`,
  saveDesc: (count, names, looks) => `${plural(count, 'doll')} (${names})${looks ? ` and ${plural(looks, 'saved look')}` : ''}`,
  countOnly: (d, l) => `${plural(d, 'doll')}${l ? `, ${plural(l, 'look')}` : ''}`,
  autoSub: (a, home) => `They save themselves after every change${home ? '' : ', so there is nothing you need to do'}. Last saved ${a}.`,
  lastCopy: a => `Last copy saved ${a}.`,
  fileHas: d => `In this file: ${d}.`,
  savedOn: t => `Saved on ${t}.`,
  addedDolls: (n, names, extra, looks, max) => {
    if (!n && !extra && !looks) return 'You already have all of these dolls.';
    const parts = [];
    if (n) parts.push(`${plural(n, 'doll')} (${names})`);
    if (looks) parts.push(plural(looks, 'saved look'));
    return `${parts.length ? `Added ${parts.join(' and ')}.` : ''}${extra ? ` ${extra} more doll${extra === 1 ? ' is' : 's are'} kept in Saved looks, because ${max} dolls fit at once.` : ''}`.trim();
  },
  restored: d => `Opened ${d}.`,
  restoredFrom: t => `Brought back the version from ${t}.`,
  welcomeBack: (n, extra, max) => `Welcome back! ${n} doll${n === 1 ? ' is' : 's are'} here again${extra ? `; ${extra} more ${extra === 1 ? 'is' : 'are'} kept in Saved looks, because ${max} dolls fit at once` : ''}.`,
  foundClassic: d => `We found your dolls from the earlier version of zeysezhal: <b>${d}</b>.`,
  dollCount: (n, max) => `${n} of ${max}`,
  favourite: n => `Favourite: ${n}`
};
G.lang = (() => {
  try { const s = localStorage.getItem(LANG_KEY); if (s === 'tr' || s === 'en') return s; } catch (e) { /* storage blocked */ }
  return [...(navigator.languages || []), navigator.language || ''].some(l => /^tr\b/i.test(l)) ? 'tr' : 'en';
})();
const DICT = () => (G.lang !== 'en' && window.ZI18N && window.ZI18N[G.lang]) || null;
const tx = s => {
  if (s == null || s === '') return s;
  const d = DICT();
  if (d) {
    if (d.t[s] != null) return d.t[s];
    const m = /^(.+) (\d+)$/.exec(s); /* numbered parts: "Lashes 3" */
    if (m && d.t[m[1] + ' #'] != null) return `${d.t[m[1] + ' #']} ${m[2]}`;
  }
  return EN[s] != null ? EN[s] : s;
};
const fx = (k, ...a) => { const d = DICT(); return (d && d.f[k] ? d.f[k] : EN_F[k])(...a); };

Object.assign(G, { tx, fx, LANG_KEY });
})();
