/* zeysezhal: the start of the hand-drawn game: the shared name space and small helpers */
(() => {
'use strict';
const Z = window.Z, ART = window.ART;
const $ = id => document.getElementById(id);
const esc = Z.esc;
const W = ART.w, H = ART.h, U = W / 400; /* U: one unit of the original 400-wide layout */
const C = ART.cats;
C.under.recolor = false; /* the basics are baked into the body pictures */
const MAX_DOLLS = 30;
const pick = a => a[Math.floor(Math.random() * a.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined; /* a saved id may be any word, even "constructor" */
const scene = (id, pfx) => (own(Z.SCENE_BY, id) || Z.SCENES[0]).draw(pfx);
let uid = 0;
const nid = p => `${p}${(++uid).toString(36)}`;

window.G = { Z, ART, C, W, H, U, MAX_DOLLS, $, esc, own, pick, clone, scene, nid };
})();
