/* zeysezhal — hairstyles. Each style gives back pieces (behind the body) and front pieces (over the face edge). */
(() => {
'use strict';
const Z = window.Z;

/* back hair: from crown centre, round the left side, down to the ends */
const back = (len, w = 52, o = {}) => {
  const pts = [[150, 36], [131, 38], [114, 46.5], [103, 60.5], [98, 80]];
  const fl = o.flare || 0, wv = o.wave || 0;
  for (let y = 100; y < len - 12; y += 15) {
    const t = (y - 100) / (len - 100);
    pts.push([150 - (w + fl * t) + (wv ? wv * Math.sin((y - 100) / 13) : 0), y]);
  }
  const wb = w + fl;
  if (o.tips === false) pts.push([150 - wb + 3, len - 4], [150 - wb * 0.6, len], [150, len + 1]);
  else pts.push([150 - wb + 2, len, 'c'], [150 - wb * 0.75, len - 9], [150 - wb * 0.52, len + 3, 'c'], [150 - wb * 0.3, len - 7], [150 - wb * 0.12, len + 1, 'c'], [150, len - 4]);
  return Z.path(Z.mirror(pts));
};
/* a front lock (left side): crown, down the side of the face, back up the hairline to the part */
const lock = (len, o = {}) => {
  const wv = o.wave || 0, out = o.out || 99.5, inn = o.inn || 117.5;
  const pts = [[150, o.pt || 43, 'c'], [133, 41.5], [117, 47.5], [106, 59.5], [100.8, 77]];
  for (let y = 95; y < len - 14; y += 14) {
    const k = Z.clamp((y - 95) / 70, 0, 1);
    pts.push([out - 2 * k + (wv ? wv * Math.sin((y - 95) / 12) : 0) - (o.flip && y > len - 40 ? (y - len + 40) * 0.35 : 0), y]);
  }
  pts.push([(out + inn) / 2 - 2 - (o.flip ? 12 : 0), len, 'c']);
  for (let y = len - 15; y >= 112; y -= 14) {
    const x = y < 140 ? inn : y < 178 ? inn + (y - 140) * 0.13 : inn + 5;
    pts.push([x + (wv ? wv * 0.8 * Math.sin((y - 95) / 12 + 0.6) : 0), y]);
  }
  if (o.curtain) pts.push([116.6, 100], [117, 91], [120, 84], [128, 79.5], [138, 75], [146, 68], [150, 62, 'c']);
  else pts.push([116.6, 100], [117.4, 88], [122.6, 74], [133.6, 63.4], [150, o.pb || 57, 'c']);
  return pts;
};
const pair = pts => [Z.path(pts), Z.path(Z.flip(pts))];
/* full piece with blunt fringe */
const bangs = (len, o = {}) => {
  const l = lock(len, o);
  const cut = l.findIndex(p => p[0] === 116.6);
  const half = [[150, 38], ...l.slice(1, cut), [116.6, 100], [117.2, 90, 'c'], [121.5, 87.4], [127, 89.6, 'c'], [133, 86.6], [139, 89.8, 'c'], [145, 86.8], [150, 89.4, 'c']];
  return Z.path(Z.mirror(half));
};
/* sleek pulled-back cap, sides end above the ear */
const sleek = (pt = 40) => pair([[150, pt, 'c'], [133, 40], [117, 46.5], [106, 58.5], [100.8, 76], [100.4, 94], [103.4, 106, 'c'], [109.6, 104], [115.4, 97], [117.4, 87], [123, 73.4], [134, 63.4], [150, 58.5, 'c']]);
/* curls drawn as clusters of circles */
const circles = list => list.map(([x, y, r]) => Z.circ(x, y, r));
const curlCloud = (len, w) => {
  const out = [];
  for (let y = 44; y <= len; y += 15) {
    const ww = y < 90 ? Z.lerp(30, w, (y - 44) / 46) : w + (y - 90) * 0.04;
    const n = Math.max(2, Math.round(ww * 2 / 15));
    for (let i = 0; i <= n; i++) out.push([150 - ww + i * (ww * 2 / n), y + (i % 2) * 4, 12 + (i % 3)]);
  }
  return circles(out);
};
const braidSegs = (path, w = 10.5, step = 13) => {
  const segs = [];
  for (let i = 0; i < path.length - 1; i++) {
    const [x0, y0] = path[i], [x1, y1] = path[i + 1], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      segs.push([x, y, Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI - 90]);
    }
  }
  return segs.map(([x, y, a], i) => ({ x, y, a: a + (i % 2 ? 28 : -28), w: w * (1 - i / segs.length * 0.35) }));
};
const bun = (cx, cy, r) => Z.circ(cx, cy, r);
const swirl = (cx, cy, r) => `M${cx - r * 0.6},${cy}a${r * 0.6},${r * 0.6} 0 1,1 ${r * 0.6},${r * 0.6}M${cx - r * 0.2},${cy - r * 0.55}a${r * 0.7},${r * 0.7} 0 0,1 ${r * 0.75},${r * 0.35}`;

Z.HAIR = [
  { id: 'long', name: 'Long & sleek', back: () => [back(318, 52)], front: () => pair(lock(248)) },
  { id: 'waves', name: 'Beach waves', back: () => [back(305, 55, { wave: 4 })], front: () => pair(lock(242, { wave: 3.6 })) },
  { id: 'bangs', name: 'Long with fringe', back: () => [back(312, 52)], front: () => [bangs(238)] },
  { id: 'curtain', name: 'Curtain bangs', back: () => [back(300, 53, { wave: 2 })], front: () => pair(lock(232, { curtain: true, wave: 2 })) },
  { id: 'bob', name: 'Bob', back: () => [back(150, 46, { tips: false, flare: 3 })], front: () => [bangs(150, { inn: 119 })] },
  { id: 'lob', name: 'Flipped lob', back: () => [back(184, 50, { flare: 8, tips: false })], front: () => pair(lock(180, { flip: true })) },
  {
    id: 'pixie', name: 'Pixie', back: () => [back(122, 46, { tips: false })], front: () => [Z.path([[150, 35], [170, 36.5], [187, 44], [198.5, 59], [202, 78], [201.6, 98], [197, 112, 'c'], [190.6, 104], [187.4, 90], [181, 79], [170, 73.6], [158, 72.4], [146, 75.6], [135, 81.6], [126, 90.2], [120, 99.6], [116.8, 112, 'c'], [109.6, 108], [102.6, 96], [100, 78], [104, 60], [115, 47], [131, 38.4]])],
    lines: 'M190,48 Q160,52 126,92 M182,62 Q150,64 122,104 M196,74 Q190,90 194,106'
  },
  {
    id: 'pony', name: 'High ponytail',
    back: () => [back(112, 47, { tips: false }), Z.path([[146, 33], [163, 21], [185, 23], [201, 40], [209, 70], [213, 112], [215, 162], [211, 210], [201, 252, 'c'], [196, 216], [192.6, 170], [188.6, 126], [182.6, 90], [172, 62], [158, 44]])],
    front: () => sleek(41), acc: c => `<ellipse cx="156" cy="32" rx="12" ry="7.5" fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.6"/><path d="M147,30 q9,-4 18,1" fill="none" stroke="${Z.shade(c, 0.4)}" stroke-width="1.3"/>`
  },
  {
    id: 'pigtails', name: 'Pigtails', back: () => [back(112, 47, { tips: false })],
    front: () => [...sleek(41), ...pair([[106, 80], [94, 76], [82.6, 88], [76.6, 112], [76, 152], [80, 196], [88.6, 232, 'c'], [95.6, 204], [100.6, 164], [103.6, 122], [107.6, 96]])],
    acc: c => `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.4"><circle cx="105" cy="83" r="6.5"/><circle cx="195" cy="83" r="6.5"/></g><g fill="#fff" opacity=".6"><circle cx="103" cy="81" r="1.6"/><circle cx="193" cy="81" r="1.6"/></g>`
  },
  {
    id: 'bun', name: 'Ballerina bun', back: () => [back(112, 47, { tips: false }), bun(150, 27, 22)], front: () => sleek(41),
    lines: swirl(150, 27, 20), acc: c => `<path d="M135,45.5 Q150,51 165,45.5 L164,50.5 Q150,56 136,50.5Z" fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.4"/>`
  },
  {
    id: 'spacebuns', name: 'Space buns', back: () => [back(112, 47, { tips: false }), bun(115, 40, 18), bun(185, 40, 18)], front: () => sleek(41),
    lines: swirl(115, 40, 16) + swirl(185, 40, 16), acc: c => `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.3"><path d="M120,57 l6,-10 l4,3z"/><path d="M180,57 l-6,-10 l-4,3z"/></g>`
  },
  {
    id: 'halfup', name: 'Half-up bow', back: () => [back(306, 53, { wave: 1.5 })], front: () => pair(lock(238, { wave: 1.5 })),
    acc: c => `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.5" stroke-linejoin="round"><path d="M150,40 C136,26 120,30 124,44 C126,52 140,48 150,42Z"/><path d="M150,40 C164,26 180,30 176,44 C174,52 160,48 150,42Z"/><circle cx="150" cy="41" r="5"/></g>`
  },
  {
    id: 'braid', name: 'Side braid', back: () => [back(150, 47, { tips: false })], front: () => sleek(41),
    braids: () => [braidSegs([[184, 118], [191, 170], [195, 230], [193, 290]])], acc: c => `<circle cx="193" cy="296" r="5.5" fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.3"/>`
  },
  {
    id: 'twinbraids', name: 'Twin braids', back: () => [back(140, 47, { tips: false })], front: () => sleek(41),
    braids: () => [braidSegs([[116, 116], [110, 170], [108, 230], [110, 286]], 9.5, 12), braidSegs([[184, 116], [190, 170], [192, 230], [190, 286]], 9.5, 12)],
    acc: c => `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.3"><circle cx="110" cy="290" r="5"/><circle cx="190" cy="290" r="5"/></g>`
  },
  {
    id: 'afro', name: 'Cloud curls', back: () => [circles([[150, 40, 30], [118, 50, 26], [182, 50, 26], [96, 74, 25], [204, 74, 25], [86, 104, 24], [214, 104, 24], [90, 134, 22], [210, 134, 22], [106, 152, 18], [194, 152, 18], [132, 26, 18], [168, 26, 18]]).join('')],
    front: () => [`M101,112 C94,82 108,46 150,42 C192,46 206,82 199,112 A7,7 0 0 0 191,101 A7.5,7.5 0 0 0 183,88 A8,8 0 0 0 169,79 A9,9 0 0 0 150,74 A9,9 0 0 0 131,79 A8,8 0 0 0 117,88 A7.5,7.5 0 0 0 109,101 A7,7 0 0 0 101,112Z`],
    curly: true
  },
  { id: 'curls', name: 'Long ringlets', back: () => curlCloud(300, 50), front: () => [...pair([[150, 43, 'c'], [133, 41.5], [117, 47.5], [106, 59.5], [101, 77], [104, 90, 'c'], [116.8, 96], [118, 86], [123, 73], [134, 63], [150, 57, 'c']]), ...circles([[106, 98, 10], [105, 116, 10.5], [107, 135, 10], [109, 154, 10.5], [110, 173, 10], [111, 192, 10], [113, 210, 9.5], [194, 98, 10], [195, 116, 10.5], [193, 135, 10], [191, 154, 10.5], [190, 173, 10], [189, 192, 10], [187, 210, 9.5]])], curly: true },
  { id: 'boxbraids', name: 'Box braids', back: () => [back(336, 55, { tips: false })], front: () => pair(lock(276)), texture: 'braids', beads: true },
  {
    id: 'sidesweep', name: 'Side-swept waves', back: () => [back(296, 54, { wave: 3.5 })],
    front: () => [Z.path(Z.flip(lock(262, { wave: 4 }))), Z.path([[134, 41], [116, 47], [105, 59], [100.6, 77], [100.4, 96], [103.6, 110, 'c'], [109.6, 106], [115, 98], [118, 86], [126, 80], [138, 82], [152, 80], [166, 72], [178, 62], [182, 50], [168, 42], [150, 39.5]])],
    lines: 'M140,46 Q118,60 112,100 M160,45 Q136,58 122,84'
  },
  { id: 'short', name: 'Crop curls', back: () => [circles([[150, 42, 22], [124, 50, 20], [176, 50, 20], [106, 70, 17], [194, 70, 17], [101, 94, 14], [199, 94, 14]]).join('')], front: () => [circles([[128, 56, 12], [142, 51, 12], [158, 51, 12], [172, 56, 12], [116, 68, 11], [184, 68, 11], [108, 84, 10], [192, 84, 10]]).join('')], curly: true }
];
Z.HAIR_BY = Object.fromEntries(Z.HAIR.map(h => [h.id, h]));

const hairSolid = (ds, hc, id, key, o = {}) => {
  const ol = Z.shade(hc, -0.45), st = Z.lum(hc) < 0.18 ? Z.shade(hc, 0.22) : Z.shade(hc, -0.22), hl = Z.shade(hc, 0.45);
  const clipId = `${id}-h${key}`;
  const p = ds.map(d => `<path d="${d}"/>`).join('');
  let m = `<clipPath id="${clipId}">${p}</clipPath>`;
  m += Z.solid(ds, hc, ol, { sw: 2.6 }) + `<g fill="url(#zg-hairv)">${p}</g>`;
  let tex = '';
  if (o.curly) {
    const r = Z.rng(7); for (let i = 0; i < 70; i++) { const x = 70 + r() * 160, y = 15 + r() * (key === 'b' ? 300 : 200); tex += `M${x.toFixed(1)},${y.toFixed(1)}a4,4 0 1,1 4,4`; }
    tex = `<path d="${tex}" fill="none" stroke="${st}" stroke-width="1.2" opacity=".7"/>`;
  } else if (o.texture === 'braids') {
    let d = ''; for (let x = 90; x <= 210; x += 7) for (let y = 40; y < 340; y += 7) d += `M${x - 2.6},${y}l2.6,2.6l2.6,-2.6`;
    tex = `<path d="${d}" fill="none" stroke="${st}" stroke-width=".9" opacity=".75"/>`;
  } else {
    /* strands flow from the parting; dark strands give depth, light ones catch the light */
    let d = '', dl = '';
    const part = o.part || [150, 44];
    for (let k = 0; k < 16; k++) {
      const side = k % 2 ? 1 : -1, j = Math.floor(k / 2), w = (k * 7) % 5;
      const ex = 150 + side * (12 + j * 6.5 + w), ey = 96 + j * 30;
      const c = `M${part[0] + side * (k % 3)},${part[1]}Q${150 + side * (40 + j * 3.5)},${58 + j * 5} ${ex + side * 30},${ey}`;
      if (k % 3 === 2) dl += c; else d += c;
    }
    if (key === 'b') for (let x = -6; x <= 6; x++) d += `M${150 + x * 5},40Q${150 + x * 10},150 ${150 + x * 9.5 + (x % 2) * 3},340`;
    tex = `<path d="${d}" fill="none" stroke="${st}" stroke-width="1" opacity=".55"/><path d="${dl}" fill="none" stroke="${hl}" stroke-width=".9" opacity=".45"/>`;
    if (o.lines) tex += `<path d="${o.lines}" fill="none" stroke="${st}" stroke-width="1.2" opacity=".7"/>`;
    if (key === 'f') tex += `<path d="M110,78 Q122,52 150,47 Q178,52 190,78" fill="none" stroke="${hl}" stroke-width="7" opacity=".26" stroke-linecap="round"/><path d="M116,70 Q128,54 146,51 M156,51 Q172,54 184,70" fill="none" stroke="#fff" stroke-width="1.6" opacity=".5" stroke-linecap="round"/>`;
    if (key === 'b') tex += `<path d="M96,132 Q150,112 204,132" fill="none" stroke="${hl}" stroke-width="9" opacity=".18" stroke-linecap="round"/>`;
  }
  return m + `<g clip-path="url(#${clipId})">${tex}</g>`;
};

Z.drawHairBack = (lk, id) => {
  const st = Z.HAIR_BY[lk.hair.style] || Z.HAIR[0];
  return hairSolid(st.back(), Z.shade(lk.hair.color, -0.14), id, 'b', { curly: st.curly, texture: st.texture, lines: st.id === 'bun' || st.id === 'spacebuns' ? st.lines : null });
};
Z.drawHairFront = (lk, id) => {
  const st = Z.HAIR_BY[lk.hair.style] || Z.HAIR[0], hc = lk.hair.color;
  let m = hairSolid(st.front(), hc, id, 'f', { curly: st.curly, texture: st.texture, lines: st.id === 'bun' || st.id === 'spacebuns' ? null : st.lines, part: st.id === 'sidesweep' ? [134, 42] : st.id === 'pixie' ? [190, 46] : null });
  if (!st.curly && !['pixie', 'sidesweep', 'bangs', 'bob'].includes(st.id)) m += `<path d="M150,${st.id === 'pony' || st.id === 'bun' || st.id === 'spacebuns' || st.id === 'pigtails' || st.id === 'braid' || st.id === 'twinbraids' ? 41 : 43}L150,57.5" stroke="${Z.shade(hc, -0.45)}" stroke-width="1.4"/>`;
  if (st.braids) {
    const ol = Z.shade(hc, -0.45), hl = Z.shade(hc, 0.3);
    st.braids().forEach(b => b.forEach(s => {
      m += `<ellipse cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" rx="${(s.w * 0.62).toFixed(1)}" ry="${(s.w * 0.95).toFixed(1)}" transform="rotate(${s.a.toFixed(1)} ${s.x.toFixed(1)} ${s.y.toFixed(1)})" fill="${hc}" stroke="${ol}" stroke-width="1.8"/>`;
      m += `<ellipse cx="${(s.x - 1.5).toFixed(1)}" cy="${(s.y - 2).toFixed(1)}" rx="${(s.w * 0.22).toFixed(1)}" ry="${(s.w * 0.5).toFixed(1)}" transform="rotate(${s.a.toFixed(1)} ${s.x.toFixed(1)} ${s.y.toFixed(1)})" fill="${hl}" opacity=".35"/>`;
    }));
  }
  if (st.beads) { const c = lk.hair.acc || '#ffd23f'; m += `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1">${[104, 110, 116].map(x => `<circle cx="${x}" cy="${268 + (x % 4)}" r="3.2"/>`).join('')}${[184, 190, 196].map(x => `<circle cx="${x}" cy="${268 + (x % 4)}" r="3.2"/>`).join('')}</g>`; }
  if (st.acc) m += st.acc(lk.hair.acc || '#ff5aa8');
  return m;
};
})();
