/* zeysezhal — the doll: body geometry, skin, face. Coordinates live in a 300 x 720 box, centre x = 150. */
(() => {
'use strict';
const Z = window.Z, B = Z.B = {};
const L = hw => 150 - hw;
B.L = L;
const SKIN_SH = { shadow: '#b8475f' };
B.SKIN_SH = SKIN_SH;

/* torso half-width at height y, and a boxier version for loose garments */
B.tHW = y => Z.keys([[178, 47], [188, 45.5], [200, 39.5], [213, 41.5], [232, 36.5], [265, 26], [295, 35], [322, 43], [342, 42.5]], y);
B.boxHW = y => Z.keys([[188, 45.5], [215, 43], [265, 40], [322, 44]], y);
/* shoulder line: y at a given half-width */
B.sY = hw => Z.keys([[8, 150], [16, 155.5], [22, 159.5], [30, 163.5], [38, 167.5], [44, 171.5], [47.5, 177], [48, 184]], hw);
/* left leg: centre x and half-width at height y */
B.legC = y => Z.keys([[320, 127.5], [486, 131], [630, 136]], y);
B.legHW = y => Z.keys([[320, 23.6], [345, 22.8], [360, 21.6], [420, 17.4], [472, 12.8], [492, 12.8], [528, 14.6], [560, 12.6], [596, 9.2], [628, 6.6]], y);

/* left arm: polyline shoulder > elbow > wrist > fingertips, measured in px along its length */
const AP = [[106, 184], [93, 272], [86, 350], [84.6, 388]];
const SL = [], CU = [0];
for (let i = 0; i < 3; i++) { SL.push(Math.hypot(AP[i + 1][0] - AP[i][0], AP[i + 1][1] - AP[i][1])); CU.push(CU[i] + SL[i]); }
const DIR = SL.map((l, i) => [(AP[i + 1][0] - AP[i][0]) / l, (AP[i + 1][1] - AP[i][1]) / l]);
B.ELBOW = CU[1]; B.WRIST = CU[2]; B.ARM = CU[3];
B.armAt = u => {
  const i = u < CU[1] ? 0 : u < CU[2] ? 1 : 2;
  const t = (u - CU[i]) / SL[i];
  const x = AP[i][0] + (AP[i + 1][0] - AP[i][0]) * t, y = AP[i][1] + (AP[i + 1][1] - AP[i][1]) * t;
  let tx = DIR[i][0], ty = DIR[i][1];
  for (let j = 1; j <= 2; j++) {
    const dd = u - CU[j];
    if (Math.abs(dd) < 16) {
      const w = 0.5 * (1 - Math.abs(dd) / 16), o = dd < 0 ? DIR[j] : DIR[j - 1];
      tx = tx * (1 - w) + o[0] * w; ty = ty * (1 - w) + o[1] * w;
    }
  }
  const n = Math.hypot(tx, ty); tx /= n; ty /= n;
  return { x, y, tx, ty, nx: -ty, ny: tx };
};
B.armHW = u => Z.keys([[0, 13], [25, 12], [75, 9.6], [95, 10.2], [130, 8.5], [166, 6.4], [175, 7.2], [188, 8], [198, 6.8], [205, 3.8]], u);

/* a tube following the left arm from u0 to u1, half-width hw(u) */
B.tube = (u0, u1, hw, o = {}) => {
  const N = Math.max(2, Math.ceil((u1 - u0) / 11)), out = [], inn = [];
  for (let i = 0; i <= N; i++) {
    const u = u0 + (u1 - u0) * i / N, a = B.armAt(u), h = hw(u);
    out.push([a.x + a.nx * h, a.y + a.ny * h]);
    inn.push([a.x - a.nx * h, a.y - a.ny * h]);
  }
  const pts = [...out];
  const a1 = B.armAt(u1), h1 = hw(u1);
  if (o.round) {
    for (let k = 1; k < 6; k++) {
      const g = k / 6 * Math.PI;
      pts.push([a1.x + a1.nx * h1 * Math.cos(g) + a1.tx * h1 * Math.sin(g) * o.round, a1.y + a1.ny * h1 * Math.cos(g) + a1.ty * h1 * Math.sin(g) * o.round]);
    }
  } else {
    pts[pts.length - 1] = [...pts[pts.length - 1].slice(0, 2), 'c'];
    inn[N] = [inn[N][0], inn[N][1], 'c'];
  }
  pts.push(...inn.reverse());
  if (o.cap !== false) {
    const a0 = B.armAt(u0), h0 = hw(u0);
    for (let k = 1; k < 6; k++) {
      const g = k / 6 * Math.PI;
      pts.push([a0.x - a0.nx * h0 * Math.cos(g) - a0.tx * h0 * Math.sin(g) * 0.9, a0.y - a0.ny * h0 * Math.cos(g) - a0.ty * h0 * Math.sin(g) * 0.9]);
    }
  } else {
    pts[0] = [pts[0][0], pts[0][1], 'c'];
    const l = pts.length - 1; pts[l] = [pts[l][0], pts[l][1], 'c'];
  }
  return pts;
};

/* left foot outline from outer ankle round the toe to inner ankle; o grows it for shoes */
const FOOT = [[-6, 0], [-7.6, 16], [-8.4, 34], [-7.8, 50], [-5.2, 60], [-1.2, 65.5], [2.8, 63], [6.2, 53], [7.6, 37], [7.2, 18], [6, 0]];
B.foot = (o = 0, from = 0) => {
  const cx = B.legC(628);
  return FOOT.filter(p => p[1] >= from || p[1] === 0).map(([dx, dy]) => [cx - 2.5 * dy / 65 + Math.sign(dx) * (Math.abs(dx) + o), 628 + dy * (1 + o / 70)]);
};
/* left leg tube (y0..y1), half-width fn; optional foot with offset */
B.legTube = (y0, y1, hw, o = {}) => {
  const ys = [];
  for (let y = y0; y < y1; y += 12) ys.push(y);
  ys.push(y1);
  const out = ys.map(y => [B.legC(y) - hw(y), y]);
  const inn = ys.map(y => [Math.min(o.clampIn || 999, B.legC(y) + hw(y)), y]).reverse();
  if (o.top !== 'round') { out[0].push('c'); inn[inn.length - 1].push('c'); }
  let mid;
  if (o.foot != null) mid = B.foot(o.foot).slice(1, -1);
  else { out[out.length - 1].push('c'); inn[0].push('c'); mid = []; }
  return [...out, ...mid, ...inn];
};
B.legSkin = () => B.legTube(316, 628, B.legHW, { foot: 0 });

B.torsoSkin = Z.mirror([[150, 122], [139, 122, 'c'], [139, 149], [132, 158], [120, 164], [108, 170], [102, 178], [103, 190], [108, 203], [108.5, 214], [113.5, 232], [124, 265], [115, 295], [107, 322], [107, 336], [114, 346], [130, 353], [150, 356]]);
B.headPts = Z.mirror([[150, 49.5], [132, 52], [120, 61], [114.5, 77], [113.8, 96], [115.8, 113], [121, 125.5], [130, 134.5], [140, 140.5], [150, 142.5]]);
const EAR = [[117, 95], [110.5, 92.5], [107.2, 100], [108.6, 109.5], [113.5, 116.5], [117.5, 114]];

B.thumb = () => {
  const a = B.armAt(183), h = B.armHW(183);
  const cx = a.x - a.nx * (h - 0.5), cy = a.y - a.ny * (h - 0.5);
  const ang = Math.atan2(a.ty, a.tx) * 180 / Math.PI - 90 - 12;
  return `M${cx - 2.6},${cy}a2.6,6.4 0 1,0 5.2,0a2.6,6.4 0 1,0 -5.2,0Z" transform="rotate(${ang.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`;
};

B.drawBody = lk => {
  const s = lk.skin, ol = Z.shade(s, -0.42), dk = Z.shade(s, -0.3);
  const arm = B.tube(0, B.ARM + 1, B.armHW, { round: 1 });
  const leg = B.legSkin();
  const shapes = [Z.path(arm), Z.path(Z.flip(arm)), Z.path(leg), Z.path(Z.flip(leg)), Z.path(B.torsoSkin)];
  let m = Z.solid(shapes, s, ol, SKIN_SH);
  const th = B.thumb();
  m += `<path d="${th}" fill="${s}" stroke="${ol}" stroke-width="1"/>` + Z.flipD(`<path d="${th}" fill="${s}" stroke="${ol}" stroke-width="1"/>`);
  m += `<g fill="none" stroke="${dk}" stroke-width="1.1" stroke-linecap="round" opacity=".55">
<path d="M126,171 Q135,167.5 143.5,171.5"/><path d="M174,171 Q165,167.5 156.5,171.5"/>
<path d="M126,479 q5,3 10,0"/><path d="M174,479 q-5,3 -10,0"/><path d="M150,281 q-1.6,2.4 0,4.6"/></g>
<path d="M139,136 Q150,154 161,136 L161,147 Q150,160 139,147Z" fill="${dk}" opacity=".3"/>`;
  return m;
};
B.redrawHand = (lk, id) => {
  const s = lk.skin, ol = Z.shade(s, -0.42);
  const a = B.armAt(172), big = 60;
  const clip = Z.poly([[a.x + a.nx * big, a.y + a.ny * big], [a.x - a.nx * big, a.y - a.ny * big], [a.x - a.nx * big + a.tx * big, a.y - a.ny * big + a.ty * big], [a.x + a.nx * big + a.tx * big, a.y + a.ny * big + a.ty * big]]);
  const th = B.thumb();
  return `<clipPath id="${id}-hc"><path d="${clip}"/></clipPath><g clip-path="url(#${id}-hc)">${Z.solid([Z.path(B.tube(160, B.ARM + 1, B.armHW, { round: 1, cap: false }))], s, ol, SKIN_SH)}<path d="${th}" fill="${s}" stroke="${ol}" stroke-width="1"/></g>`;
};

/* lower arms drawn again over a wide skirt so the hands hang in front of it */
B.redrawArms = (lk, id, u0 = 70) => {
  const s = lk.skin, ol = Z.shade(s, -0.42);
  const a = B.armAt(u0), big = 90;
  const clip = Z.poly([[a.x + a.nx * big, a.y + a.ny * big], [a.x - a.nx * big, a.y - a.ny * big], [a.x - a.nx * big + a.tx * big * 3, a.y - a.ny * big + a.ty * big * 3], [a.x + a.nx * big + a.tx * big * 3, a.y + a.ny * big + a.ty * big * 3]]);
  const th = B.thumb();
  const one = k => `<clipPath id="${id}-ac${k}"><path d="${clip}"/></clipPath><g clip-path="url(#${id}-ac${k})">${Z.solid([Z.path(B.tube(u0 - 12, B.ARM + 1, B.armHW, { round: 1, cap: false }))], s, ol, SKIN_SH)}<path d="${th}" fill="${s}" stroke="${ol}" stroke-width="1"/></g>`;
  return one('l') + Z.flipD(one('r'));
};

B.underwear = lk => {
  const c = '#fbe9f1', ol = Z.shade(c, -0.35);
  const top = Z.mirror([[150, 207], [139, 201], [127, 200], [L(B.tHW(201) + 0.8), 201, 'c'], [L(B.tHW(221) + 0.8), 221, 'c'], [150, 223]]);
  const bot = Z.mirror([[150, 309], [L(B.tHW(309) + 0.8), 309, 'c'], [L(43.6), 326, 'c'], [124, 343], [140, 354], [150, 357]]);
  return Z.solid([Z.path(top), Z.path(bot)], c, ol, { sw: 2 }) + `<path d="M146,212 l4,3 l4,-3 l-4,-2.4z" fill="#ff8cc6"/>`;
};

/* the head with face; expressions: smile, grin, pout, wink, wow, happy, calm */
B.drawHead = lk => {
  const s = lk.skin, ol = Z.shade(s, -0.42), dk = Z.shade(s, -0.3);
  const ear = Z.path(EAR);
  let m = Z.solid([ear, Z.path(Z.flip(EAR)), Z.path(B.headPts)], s, ol, SKIN_SH);
  m += `<g fill="none" stroke="${dk}" stroke-width="1" opacity=".6"><path d="M114,99 q-3,3 0,8"/><path d="M186,99 q3,3 0,8"/></g>`;
  return m + B.face(lk);
};

B.face = lk => {
  const F = lk.face || {}, ex = F.expr || 'smile', s = lk.skin;
  const skd = Z.shade(s, -0.32), eye = lk.eyes || '#6b3e26';
  const brow = Z.shade(lk.hair && lk.hair.color || '#3d2418', Z.lum(lk.hair && lk.hair.color || '#000') > 0.6 ? -0.35 : -0.12);
  const lash = '#2a1420';
  const lip = F.lip || '#d0516d', lipD = Z.shade(lip, -0.35), lipL = Z.shade(lip, 0.35);
  const up = ex === 'wow' ? -3 : 0;
  let m = '';
  /* blush & freckles */
  if (F.blush) { const b = `<g fill="${F.blush}">${[[10, 6, 0.08], [8, 4.8, 0.1], [6, 3.6, 0.12], [3.8, 2.3, 0.14]].map(([rx, ry, o]) => `<ellipse cx="127" cy="116.5" rx="${rx}" ry="${ry}" opacity="${o}"/>`).join('')}<path d="M122,114.5 l1.6,1.6 M125,113.8 l1.6,1.6" stroke="#fff" stroke-width=".8" opacity=".55" stroke-linecap="round"/></g>`; m += b + Z.flipD(b); }
  if (F.freckles) m += `<g fill="${Z.shade(s, -0.35)}" opacity=".55">${[[124, 111], [128, 114], [132, 111.5], [126, 117], [131, 116], [176, 111], [172, 114], [168, 111.5], [174, 117], [169, 116], [142, 112], [158, 112]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r=".75"/>`).join('')}</g>`;
  if (F.mole) m += `<circle cx="161.5" cy="123.5" r="1" fill="${Z.shade(s, -0.55)}"/>`;
  /* eyes */
  /* an open eye: soft shadow, crease, white with lid shadow, layered iris, tapered lash line */
  const open = (sh) => `${sh ? `<path d="M124.6,99.8 Q136,85 147.8,98.4 Q136,92.8 124.6,99.8Z" fill="${sh}" opacity=".45"/><path d="M125.6,99.6 Q136,89.6 146.8,98.6 Q136,94.6 125.6,99.6Z" fill="${sh}" opacity=".5"/>` : ''}
<path d="M127.2,95.6 Q136,87.8 145.6,94.8" fill="none" stroke="${skd}" stroke-width="1" opacity=".55"/>
<path d="M126.4,100.8 Q136.2,92.2 145.8,99.4 Q136.6,107 126.4,100.8Z" fill="#fff"/>
<circle cx="136.4" cy="100.2" r="5.3" fill="${eye}"/>
<path d="M131.4,101.4 a5.1,5.1 0 0,0 10,0 a5.6,3.4 0 0,1 -10,0Z" fill="${Z.shade(eye, 0.45)}" opacity=".75"/>
<path d="M131.2,99.2 a5.3,5.3 0 0,1 10.4,0 Q136.4,96.8 131.2,99.2Z" fill="${Z.shade(eye, -0.45)}" opacity=".7"/>
<circle cx="136.4" cy="100.2" r="5.3" fill="none" stroke="${Z.shade(eye, -0.5)}" stroke-width=".9"/>
<circle cx="136.4" cy="100.4" r="2.3" fill="#1d0f17"/>
<circle cx="138.6" cy="98.1" r="1.7" fill="#fff"/><circle cx="134.4" cy="102.4" r=".8" fill="#fff"/><circle cx="139.4" cy="102" r=".45" fill="#fff" opacity=".8"/>
<path d="M126.8,101.6 Q136.2,93.6 145.6,99.6 Q136.2,95.4 127.4,102.4Z" fill="${skd}" opacity=".18"/>
<path d="M125.4,101.4 Q135.6,90.2 146.6,98.6 Q136,92.6 126.6,102.2Z" fill="${lash}"/>
<path d="M125.6,101.2 L121,97.4 L126.8,99.8Z" fill="${lash}"/>
<path d="M127.6,98.8 q-2.6,-1.4 -4.2,-4 M130,96.6 q-2,-1.8 -2.8,-4.6 M132.8,95.2 q-1.2,-2 -1.4,-4.8 M135.8,94.4 q-.4,-2.2 0,-4.4" fill="none" stroke="${lash}" stroke-width="1.1" stroke-linecap="round"/>
<path d="M128.8,103.2 Q136.6,107.4 144.6,102" fill="none" stroke="${skd}" stroke-width=".9" opacity=".7"/>
<path d="M130,104.4 l-1.4,1.8 M132.6,105.4 l-.9,2" fill="none" stroke="${lash}" stroke-width=".8" stroke-linecap="round" opacity=".8"/>`;
  const shut = (sh) => `${sh ? `<path d="M125.2,99.5 Q136,88 147.2,98.4 Q136,95 125.2,99.5Z" fill="${sh}" opacity=".7"/>` : ''}
<path d="M126.5,99.2 Q136,105.2 145.6,99" fill="none" stroke="${lash}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M128.2,101 l-3.2,2 M130.8,102.6 l-2,2.8" fill="none" stroke="${lash}" stroke-width="1.2" stroke-linecap="round"/>`;
  const leftEye = ex === 'happy' ? shut(F.shadow) : open(F.shadow);
  const rightEye = (ex === 'happy' || ex === 'wink') ? shut(F.shadow) : open(F.shadow);
  m += `<g>${leftEye}</g>` + Z.flipD(rightEye);
  /* brows */
  const bw = `<path d="M125.8,${89.6 + up} Q133.6,${81.6 + up} 144.8,${85.8 + up} Q134,${84.4 + up} 126.6,${91 + up}Z" fill="${brow}"/>`;
  m += bw + Z.flipD(bw);
  /* nose: a soft side shadow, the tip, and a highlight on the bridge */
  m += `<path d="M150.6,104 Q152.8,112 151.4,117" fill="none" stroke="${skd}" stroke-width="2.2" stroke-linecap="round" opacity=".14"/><path d="M146.6,118.4 Q150,120.4 153.4,118.4" fill="none" stroke="${skd}" stroke-width="1.2" stroke-linecap="round" opacity=".6"/><path d="M151.2,112.6 Q152.6,116.2 150.4,117.6" fill="none" stroke="${skd}" stroke-width="1" stroke-linecap="round" opacity=".55"/><ellipse cx="149.2" cy="113" rx="1.3" ry="3.4" fill="#fff" opacity=".28"/>`;
  /* mouth */
  const hi = `<ellipse cx="152" cy="130.8" rx="2.6" ry="1" fill="#fff" opacity=".45"/>`;
  if (ex === 'grin' || ex === 'happy') {
    m += `<path d="M140.5,126.4 Q150,128.8 159.5,126.4 Q156.4,137.6 150,137.6 Q143.6,137.6 140.5,126.4Z" fill="#7a2338" stroke="${lip}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M142.6,127.6 Q150,129.6 157.4,127.6 L156.5,130.2 Q150,131.6 143.5,130.2Z" fill="#fff"/><path d="M145.5,134.6 Q150,132.4 154.5,134.6 Q150,136.6 145.5,134.6Z" fill="#ff8aa6"/>`;
  } else if (ex === 'wow') {
    m += `<ellipse cx="150" cy="130.5" rx="3.8" ry="4.6" fill="#7a2338" stroke="${lip}" stroke-width="2.4"/>`;
  } else if (ex === 'pout') {
    m += `<path d="M144,127.6 Q147,125 150,126.4 Q153,125 156,127.6 Q150,129 144,127.6Z" fill="${lip}"/><path d="M144.4,127.8 Q150,129 155.6,127.8 Q153.6,133.6 150,133.8 Q146.4,133.6 144.4,127.8Z" fill="${lipL}"/><path d="M144.2,127.7 Q150,129.2 155.8,127.7" fill="none" stroke="${lipD}" stroke-width=".9"/>${hi}`;
  } else {
    const smile = ex !== 'calm';
    m += `<path d="M141.2,127.4 Q145.4,124.6 150,126.1 Q154.6,124.6 158.8,127.4 Q150,129.3 141.2,127.4Z" fill="${lip}"/>
<path d="M141.6,127.6 Q150,129.6 158.4,127.6 Q155,134 150,134.2 Q145,134 141.6,127.6Z" fill="${Z.mix(lip, lipL, 0.35)}"/>
<path d="M141.2,127.5 Q150,129.6 158.8,127.5" fill="none" stroke="${lipD}" stroke-width=".9"/>${hi}`;
    if (smile) m += `<path d="M140.2,126 q.6,1.8 1.8,1.6 M159.8,126 q-.6,1.8 -1.8,1.6" fill="none" stroke="${lipD}" stroke-width="1" stroke-linecap="round"/>`;
  }
  return m;
};
})();
