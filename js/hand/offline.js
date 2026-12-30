/* zeysezhal: has sw.js keep a copy of the game, so it opens without a connection too */
(() => {
'use strict';
const G = window.G, { ART, C, FP } = G;

/* every picture the game can show */
const allPictures = () => {
  const parts = Object.values(FP).filter(Array.isArray).flat(), sets = C.under.items.map(u => u.id);
  return ['assets/ghost.webp', FP.whites, ...parts.map(p => p.src),
    ...Object.entries(C).filter(([cat]) => cat !== 'under').flatMap(([, c]) => c.items.flatMap(i => [i.src, i.back])), ...C.under.items.map(i => i.src),
    ...ART.skins.flatMap(s => [s.src, `assets/arms/${s.id}.webp`, `assets/arms/${s.id}_hand.webp`, ...sets.flatMap(u => [`assets/body/${s.id}_${u}.webp`, `assets/body/${s.id}_${u}_b.webp`])])
  ].filter(Boolean);
};
/* On the maker's own computer there is no copy, so a changed drawing shows at once. "?offline" behind the address turns
   it on, and opening the game without it turns it off again. */
const makersOwn = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !new URLSearchParams(location.search).has('offline');
/* A first visit keeps what it has already loaded. Whoever comes back, or has the game on the Home Screen, gets every
   picture (about 5 MB), unless the phone is set to save data. */
const keepOffline = async returning => {
  if (!('serviceWorker' in navigator) || !/^http/.test(location.protocol)) return;
  try {
    const workers = navigator.serviceWorker;
    if (makersOwn()) {
      const old = await workers.getRegistration();
      if (old && old.active && old.active.scriptURL === new URL('sw.js', document.baseURI).href) await old.unregister();
      return;
    }
    await workers.register('sw.js');
    const sw = (await workers.ready).active;
    const atHome = matchMedia('(display-mode: standalone)').matches || navigator.standalone, saver = navigator.connection && navigator.connection.saveData;
    const all = (returning || atHome) && !saver;
    await new Promise(ok => setTimeout(ok, 1500)); /* the first picture of the doll goes first */
    sw.postMessage({ get: [...new Set((all ? allPictures() : [...document.images].map(i => i.src)).map(u => new URL(u, document.baseURI).href))] });
  } catch (e) { /* the game works without a copy too */ }
};
Object.assign(G, { keepOffline, allPictures });
})();
