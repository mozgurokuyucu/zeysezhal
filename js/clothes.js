/* zeysezhal — garment builders and the clothing catalogue (tops, bottoms, dresses, jackets) */
(() => {
'use strict';
const Z = window.Z, B = Z.B, L = B.L;
const T = Z.T = {};

/* neckline: left-half points from the centre to the neck side */
T.neck = (type, n, depth, e) => {
  const sy = B.sY(n) - e;
  if (type === 'v') return [[150, depth, 'c'], [L(n), sy, 'c']];
  if (type === 'square') return [[150, depth], [L(n), depth, 'c'], [L(n), sy, 'c']];
  if (type === 'turtle') return [[150, 146.5], [L(7), 145.4], [L(13.4), 141, 'c'], [L(13.8), 150], [L(n), sy, 'c']];
  const pts = [];
  for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; pts.push([150 - n * Math.sin(a), sy + (depth - sy) * Math.cos(a)]); }
  pts[4].push('c');
  return pts;
};
/* hem: from the left corner to the centre */
T.hem = (xL, y, type = 'straight', amp = 5, curve = 0) => {
  const w = 150 - xL, pts = [[xL, y, 'c']];
  const cy = t => y + curve * Math.sin(t * Math.PI / 2);
  if (type === 'straight') { if (curve) pts.push([xL + w * 0.5, cy(0.5)]); pts.push([150, y + curve, curve ? undefined : 'c']); return pts.map(p => p[2] ? p : [p[0], p[1]]); }
  const step = type === 'zigzag' ? 15 : type === 'fringe' ? 5 : 10.5;
  const n = Math.max(2, Math.round(w / step));
  for (let i = 1; i <= n; i++) {
    const tm = (i - 0.5) / n, t = i / n;
    if (type === 'fringe') { pts.push([xL + w * tm, cy(tm) + (i % 2 ? amp : amp * 0.4), 'c']); pts.push([xL + w * t, cy(t), 'c']); continue; }
    pts.push([xL + w * tm, cy(tm) + amp, type === 'zigzag' ? 'c' : undefined].filter(v => v !== undefined));
    pts.push([xL + w * t, cy(t), type === 'wave' ? undefined : 'c'].filter(v => v !== undefined));
  }
  return pts;
};
/* bodice / top body */
T.torsoHalf = o => {
  const e = o.e ?? 2, hem = o.hem, loose = o.loose || 0, flare = o.flare || 0, fy = o.flareY || 262;
  const hwAt = y => Z.lerp(B.tHW(y), B.boxHW(y), loose) + e + (flare && y > fy ? flare * Math.pow(Z.clamp((y - fy) / (hem - fy), 0, 1), 1.2) : 0);
  let pts = [], side;
  const top = o.top || 'shoulder';
  if (top === 'strapless') {
    const ty = o.ty || 203;
    if (o.sweet) pts.push([150, ty + 7, 'c'], [142, ty - 1.5], [133, ty - 4], [122, ty - 1.5]);
    else pts.push([150, ty + 1], [130, ty]);
    pts.push([L(hwAt(ty)), ty, 'c']); side = ty;
  } else if (top === 'off') {
    const ty = o.ty || 189; pts.push([150, ty + 2], [124, ty], [L(48 + e), ty - 1, 'c']); side = ty + 6;
  } else if (top === 'halter') {
    pts.push([150, o.depth || 152], [L(7.5), 147.5, 'c'], [L(12.5), 149.5, 'c'], [L(25), 175], [L(34), 192], [L(hwAt(202)), 202, 'c']); side = 204;
  } else if (top === 'strap') {
    pts.push(...T.neck(o.neck || 'round', o.n || 18, o.depth || 190, e));
    const s = o.strap || 30;
    pts.push([L(s), B.sY(s) - e + 0.5, 'c'], [L(s + 3), B.sY(s) + 9], [L(36.5), 191], [L(hwAt(201)), 201, 'c']); side = 206;
  } else {
    pts.push(...T.neck(o.neck || 'round', o.n || 16, o.depth || 170, e));
    pts.push([L(30), B.sY(30) - e], [L(41), B.sY(41) - e], [L(47.5 + e * 0.6), 178.5], [L(hwAt(190)), 190]); side = 196;
  }
  for (let y = Math.ceil(side / 10) * 10; y < hem - 4; y += 10) pts.push([L(hwAt(y)), y]);
  pts.push(...T.hem(L(hwAt(hem)), hem, o.hemType, o.amp, o.curve));
  return pts;
};
T.torso = o => Z.mirror(T.torsoHalf(o));
T.hwAt = (o, y) => Z.lerp(B.tHW(y), B.boxHW(y), o.loose || 0) + (o.e ?? 2);

/* sleeves for both arms; u1 = length along the arm (wrist ≈ 167) */
T.sleeves = (u1, o = {}) => {
  const e = o.e ?? 3, puff = o.puff || 0, flare = o.flare || 0, fs = o.fs ?? u1 * 0.4, u0 = o.u0 || 0;
  const hw = u => B.armHW(u) + e + (puff ? puff * Math.sin(Math.PI * Z.clamp((u - u0) / (u1 - u0), 0, 1)) * (u < u1 * 0.8 ? 1 : 0.75) : 0) + (flare && u > fs ? flare * Math.pow((u - fs) / (u1 - fs), 1.6) : 0);
  const l = B.tube(u0, u1, hw, { cap: !u0 });
  return [Z.path(l), Z.path(Z.flip(l))];
};
T.cuffs = (u1, w = 7, e = 3.6) => {
  const l = B.tube(u1 - w, u1, u => B.armHW(u) + e, { cap: false });
  return [Z.path(l), Z.path(Z.flip(l))];
};
/* skirt from waist wY to hem; hw = hem half-width; kind a | pencil | full | mermaid */
T.skirt = o => {
  const wY = o.wY || 262, hem = o.hem, e = o.e ?? 2, kind = o.kind || 'a';
  const fit = y => (y <= 322 ? B.tHW(y) : 43) + e;
  const wHW = B.tHW(wY) + e;
  const hw = y => {
    const t = Z.clamp((y - wY) / (hem - wY), 0, 1);
    if (kind === 'pencil') return y < 322 ? fit(y) : Z.lerp(43 + e, o.hw, Z.clamp((y - 322) / (hem - 322), 0, 1));
    if (kind === 'full') return Math.max(fit(y), wHW + (o.hw - wHW) * (1 - Math.pow(1 - t, o.pow || 2.2)));
    if (kind === 'mermaid') { const k = o.knee || 470; if (y < 322) return fit(y); if (y < k) return Z.lerp(43 + e, 31 + e, (y - 322) / (k - 322)); return Z.lerp(31 + e, o.hw, Math.pow((y - k) / (hem - k), 1.8)); }
    return Math.max(fit(y), Z.lerp(wHW, o.hw, t));
  };
  const pts = [[150, wY], [L(wHW), wY, 'c']];
  for (let y = wY + 10; y < hem - 6; y += 10) pts.push([L(hw(y)), y]);
  pts.push(...T.hem(L(o.hw), hem, o.hemType, o.amp, o.curve));
  return Z.mirror(pts);
};
/* fabric folds: a crease line with a soft shadow on one side and a light edge on the other */
T.folds = (wY, hem, wHW, hHW, n = 3, c) => {
  let d = '';
  const fold = (dx, i, s) => { const k = i / (n + 1); return `M${150 + s * wHW * k * 0.8 + dx * 0.4},${wY + 24}Q${150 + s * (wHW + (hHW - wHW) * 0.5) * k + dx},${(wY + hem) / 2} ${150 + s * hHW * k * 0.9 + dx * 1.4},${hem - 6}`; };
  let sh = '', lt = '';
  for (let i = 1; i <= n; i++) for (const s of [-1, 1]) { d += fold(0, i, s); sh += fold(3, i, s); lt += fold(-2, i, s); }
  return Z.line(sh, '#3c1652', 6, 'opacity=".08"') + Z.line(lt, '#ffffff', 1.4, 'opacity=".35"') + Z.line(d, c, 1.2, 'opacity=".55"');
};
/* trousers: fit skinny | straight | wide | flare | jogger */
T.pants = o => {
  const wY = o.wY || 266, hem = o.hem, e = o.e ?? 1.8, fit = o.fit || 'skinny', k = o.knee || 480;
  const base = y => B.legHW(Math.min(y, 628)) + e;
  const lhw = y => {
    if (fit === 'straight') return Math.max(base(y), o.hw || 15);
    if (fit === 'wide') return Math.max(base(y), Z.lerp(base(360), o.hw, Z.clamp((y - 360) / (hem - 360), 0, 1)));
    if (fit === 'flare') return y < k ? base(y) : base(y) + (o.hw - base(hem)) * Math.pow((y - k) / (hem - k), 1.5);
    if (fit === 'jogger') return Math.max(base(y), Z.lerp(17, o.hw || 9, Z.clamp((y - 380) / (hem - 380), 0, 1)));
    return base(y);
  };
  const pts = [[150, wY], [L(B.tHW(wY) + e), wY, 'c']];
  for (let y = wY + 10; y < 330; y += 10) pts.push([L(B.tHW(y) + e), y]);
  for (let y = 340; y < hem - 6; y += 14) pts.push([B.legC(y) - lhw(y), y]);
  pts.push([B.legC(hem) - lhw(hem), hem, 'c'], [Math.min(149.4, B.legC(hem) + lhw(hem)), hem, 'c']);
  for (let y = hem - 14; y > 366; y -= 14) pts.push([Math.min(149.4, B.legC(y) + lhw(y)), y]);
  pts.push([149.4, 364], [150, 359, 'c']);
  return Z.mirror(pts);
};
T.band = (y0, y1, e = 2.4) => Z.path(Z.mirror([[150, y0], [L(B.tHW(y0) + e), y0, 'c'], [L(B.tHW(y1) + e), y1, 'c'], [150, y1]]));
/* open jacket panel (left), mirrored for the right */
T.jacket = o => {
  const e = o.e ?? 5, hem = o.hem, loose = o.loose ?? 0.6, flare = o.flare || 0, op = o.open ?? 6, vY = o.vY || 250;
  const hwAt = y => Z.lerp(B.tHW(y), B.boxHW(y), loose) + e + (flare && y > 262 ? flare * Math.pow((y - 262) / (hem - 262), 1.3) : 0);
  const pts = [[L(12), B.sY(12) - e * 0.5, 'c'], [L(30), B.sY(30) - e], [L(41), B.sY(41) - e], [L(47.5 + e * 0.6), 178.5], [L(hwAt(190)), 190]];
  for (let y = 200; y < hem - 4; y += 10) pts.push([L(hwAt(y)), y]);
  const hx = L(hwAt(hem));
  if (o.round) pts.push([hx, hem - 4], [Z.lerp(hx, L(op + 4), 0.5), hem + 1], [L(op + 2), hem - 6], [L(op), hem - 16, 'c']);
  else pts.push([hx, hem, 'c'], [L(op), hem + (o.hemCurve || 0), 'c']);
  pts.push([L(op), vY, o.vSoft ? undefined : 'c'].filter(Boolean), [L(o.neckOpen ?? 10), B.sY(o.neckOpen ?? 10) + 3, 'c']);
  return [Z.path(pts), Z.path(Z.flip(pts))];
};

/* ---- catalogue ---- */
const lapels = (g, vY, w = 22, notch = true) => {
  const l = notch
    ? [[L(10), 156, 'c'], [L(w - 2), 170, 'c'], [L(w + 2), 186, 'c'], [L(w - 6), 190, 'c'], [L(g.op || 6) - 2, vY, 'c'], [L(9), 170]]
    : [[L(10), 156, 'c'], [L(w + 4), 172, 'c'], [L(g.op || 6) - 2, vY, 'c'], [L(9), 170]];
  return [Z.path(l), Z.path(Z.flip(l))];
};
const buttons = (x, ys, c, r = 2.4) => ys.map(y => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${Z.outline(c)}" stroke-width=".9"/>`).join('');
const bow = (cx, cy, s, c) => `<g fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.3" stroke-linejoin="round"><path d="M${cx},${cy}C${cx - s * 1.3},${cy - s * 1.1} ${cx - s * 1.8},${cy + s * 0.2} ${cx - s * 1.5},${cy + s * 0.7}C${cx - s * 1.2},${cy + s} ${cx - s * 0.4},${cy + s * 0.4} ${cx},${cy}Z"/><path d="M${cx},${cy}C${cx + s * 1.3},${cy - s * 1.1} ${cx + s * 1.8},${cy + s * 0.2} ${cx + s * 1.5},${cy + s * 0.7}C${cx + s * 1.2},${cy + s} ${cx + s * 0.4},${cy + s * 0.4} ${cx},${cy}Z"/><path d="M${cx - 1},${cy + 1}l${-s * 0.5},${s * 1.6}l${s * 0.45},${-s * 0.2}z M${cx + 1},${cy + 1}l${s * 0.5},${s * 1.6}l${-s * 0.45},${-s * 0.2}z"/><circle cx="${cx}" cy="${cy}" r="${s * 0.35}"/></g>`;
T.bow = bow; T.buttons = buttons;
const ruffleBand = (y0, y1, x0 = 88) => Z.path(Z.mirror([[150, y0], [x0 + 8, y0 - 1], [x0, y0 + 4, 'c'], ...T.hem(x0 - 1, y1, 'scallop', 4.5, 1).slice(1)]));
const ribs = (y0, y1, hw, c, step = 4) => { let d = ''; for (let x = -hw; x <= hw; x += step) d += `M${150 + x},${y0}L${150 + x},${y1}`; return Z.line(d, c, 0.9, 'opacity=".5"'); };
const knitHem = (y0, y1, e, c) => { let d = ''; const hw = B.boxHW(y1) + e; for (let x = -hw + 2; x < hw; x += 4) d += `M${150 + x},${y0 + 1}L${150 + x},${y1 - 1}`; return Z.line(d, c, 0.9, 'opacity=".55"'); };
const tutu = (g, wY, hem, hw, layers = 3) => {
  let m = '';
  for (let i = 0; i < layers; i++) {
    const c = Z.shade(g.c, i * 0.14);
    m += g.fab([T.skirt({ wY, hem: hem - i * 10, hw: hw - i * 6, kind: 'full', hemType: 'scallop', amp: 4, pow: 3 })], { color: c, op: i ? 0.9 : 1, noPat: i < layers - 1 });
  }
  return m;
};
const tiers = (g, wY, ys, hws) => {
  let m = '';
  for (let i = ys.length - 1; i >= 0; i--) m += g.fab([T.skirt({ wY, hem: ys[i], hw: hws[i], kind: 'a', hemType: 'scallop', amp: 3.5 })]);
  for (let i = 0; i < ys.length - 1; i++) m += g.det(`M${L(hws[i] - 2)},${ys[i] - 2}Q150,${ys[i] + 3} ${150 + hws[i] - 2},${ys[i] - 2}`, 0.9);
  return m;
};
const COLLAR = [[150, 171, 'c'], [L(9), 153, 'c'], [L(16), 152], [L(25), 170, 'c'], [L(5), 176]];
const collar = () => [Z.path(COLLAR), Z.path(Z.flip(COLLAR))];
const pocketsJ = (g, y = 268) => g.det(`M118,${y}h18v14q-9,5 -18,0z M164,${y}h18v14q-9,5 -18,0z`, 1.1);

Z.ITEMS = {};
const add = (slot, list) => { Z.ITEMS[slot] = list; list.forEach(i => { i.slot = slot; }); };

add('top', [
  { id: 'tee', name: 'T-shirt', c: '#ffffff', draw: g => g.fab([...T.sleeves(50), T.torso({ neck: 'round', n: 15, depth: 168, hem: 302, e: 3, loose: 0.5 })]) + g.det('M138,161 Q150,174 162,161', 1) },
  { id: 'crop', name: 'Crop tee', c: '#fff27a', draw: g => g.fab([...T.sleeves(46), T.torso({ neck: 'round', n: 15, depth: 168, hem: 240, e: 3, loose: 0.3 })]) + g.det('M138,161 Q150,174 162,161', 1) },
  { id: 'tank', name: 'Tank top', c: '#ff8cc6', draw: g => g.fab([T.torso({ top: 'strap', neck: 'round', n: 17, depth: 188, strap: 31, hem: 298, e: 1.8 })]) },
  { id: 'cami', name: 'Lace cami', c: '#ffd1e6', draw: g => g.fab([T.torso({ top: 'strapless', ty: 204, sweet: true, hem: 290, e: 2.2, hemType: 'scallop', amp: 2.5 })]) + Z.line('M121,202 L127,158 M179,202 L173,158', Z.outline(g.c), 3.2) + Z.line('M121,202 L127,158 M179,202 L173,158', g.c, 1.8) + Z.line('M110,206 Q120,199 130,202 Q140,198 150,210 Q160,198 170,202 Q180,199 190,206', g.c2, 2.2, 'stroke-dasharray="2 2"') },
  { id: 'tube', name: 'Tube top', c: '#ff3d9a', draw: g => g.fab([T.torso({ top: 'strapless', ty: 202, hem: 246, e: 1.6 })]) + ribs(206, 244, 38, Z.detail(g.c), 5) },
  { id: 'offshoulder', name: 'Off-shoulder', c: '#ffffff', draw: g => g.fab([...T.sleeves(56, { u0: 14, e: 4, puff: 4 }), T.torso({ top: 'off', ty: 190, hem: 286, e: 3, loose: 0.4 })]) + g.fab([ruffleBand(182, 201)]) },
  { id: 'puff', name: 'Puff blouse', c: '#9ff0d8', draw: g => g.fab([...T.sleeves(60, { e: 3, puff: 9 }), T.torso({ neck: 'square', n: 20, depth: 190, hem: 274, e: 2.5 })]) + g.fab(T.cuffs(60, 6, 4.5)) + g.det('M118,232 Q150,236 182,232 M120,240 Q150,244 180,240 M122,248 Q150,252 178,248', 0.9) },
  {
    id: 'shirt', name: 'Button-up', c: '#8fd3ff', draw: g => g.fab([...T.sleeves(166, { e: 3.5, puff: 1.5 }), T.torso({ neck: 'v', n: 12, depth: 180, hem: 306, curve: 7, e: 3.5, loose: 0.6 })]) + g.fab(T.cuffs(166, 10, 4.6)) + g.fab(collar()) + g.det('M150,180 L150,310', 1) + buttons(150, [194, 220, 246, 272, 296], g.c2 === g.c ? '#fff' : g.c2, 2)
  },
  { id: 'turtle', name: 'Turtleneck', c: '#22202a', draw: g => g.fab([...T.sleeves(166, { e: 2.2 }), T.torso({ neck: 'turtle', n: 18, hem: 300, e: 2.2 })]) + ribs(143, 156, 12, Z.detail(g.c), 3) + g.det('M137,156 Q150,160 163,156', 1) },
  {
    id: 'hoodie', name: 'Hoodie', c: '#c9b3ff', back: g => g.fab([Z.path(Z.mirror([[150, 64], [126, 66], [107, 84], [100, 122], [104, 160], [116, 176], [150, 170]]))], { noPat: true }),
    draw: g => g.fab([...T.sleeves(160, { e: 5, puff: 2 }), T.torso({ neck: 'round', n: 16, depth: 168, hem: 300, e: 5, loose: 0.9 })]) + g.fab([...T.cuffs(166, 10, 4), T.band(298, 312, 5)]) + g.fab([Z.path([[133, 155], [124, 160], [128, 178], [150, 196], [172, 178], [176, 160], [167, 155], [160, 170], [150, 178], [140, 170]])]) + g.det('M146,182 l-3,40 M154,182 l3,40 M124,262 h52 l8,30 h-68z', 1.2) + `<circle cx="143" cy="223" r="1.8" fill="#fff"/><circle cx="157" cy="223" r="1.8" fill="#fff"/>`
  },
  { id: 'halter', name: 'Halter top', c: '#ff6f61', draw: g => g.fab([T.torso({ top: 'halter', depth: 150, hem: 256, e: 1.8 })]) + g.det('M150,152 L150,200', 0.9) },
  { id: 'flutter', name: 'Ruffle top', c: '#ffb38a', draw: g => g.fab([T.skirt({ wY: 258, hem: 292, hw: 50, kind: 'a', hemType: 'scallop', amp: 4, e: 2.5 })]) + g.fab([...T.sleeves(44, { e: 3, flare: 9, fs: 8 }), T.torso({ neck: 'v', n: 14, depth: 200, hem: 264, e: 2.5 })]) },
  { id: 'corset', name: 'Corset top', c: '#6d2d6b', draw: g => g.fab([T.torso({ top: 'strapless', ty: 203, sweet: true, hem: 288, curve: 9, e: 1.2 })]) + g.det('M128,212 Q125,250 130,290 M172,212 Q175,250 170,290 M140,212 L141,295 M160,212 L159,295', 1) + Z.line('M146,214 L154,224 M154,214 L146,224 M146,230 L154,240 M154,230 L146,240 M146,246 L154,256 M154,246 L146,256 M146,262 L154,272 M154,262 L146,272', g.c2, 1.4) },
  { id: 'sports', name: 'Sporty crop', c: '#13a8a8', draw: g => g.fab([T.torso({ top: 'strap', neck: 'round', n: 14, depth: 184, strap: 26, hem: 236, e: 1.2 })]) + g.fab([T.band(226, 238, 1.6)], { color: g.c2 }) },
  { id: 'peplum', name: 'Peplum top', c: '#e3263b', draw: g => g.fab([T.skirt({ wY: 260, hem: 300, hw: 56, kind: 'full', hemType: 'wave', amp: 3, e: 2 })]) + g.fab([T.torso({ top: 'strap', neck: 'square', n: 18, depth: 188, strap: 30, hem: 266, e: 1.8 })]) + g.det('M120,302 q6,-14 4,-34 M150,304 L150,268 M180,302 q-6,-14 -4,-34', 1) },
  { id: 'wrap', name: 'Wrap top', c: '#d6247a', draw: g => g.fab([...T.sleeves(166, { e: 3 }), T.torso({ neck: 'v', n: 13, depth: 222, hem: 278, e: 2.5 })]) + g.det('M150,222 L124,272', 1.2) + bow(122, 266, 6, g.c) },
  { id: 'sweater', name: 'Cosy sweater', c: '#f6ecd9', draw: g => g.fab([...T.sleeves(170, { e: 5, puff: 2.5 }), T.torso({ neck: 'round', n: 15, depth: 166, hem: 300, e: 5, loose: 1 })]) + g.fab([...T.cuffs(170, 12, 4.2), T.band(296, 312, 5.5)]) + knitHem(298, 310, 5.5, Z.detail(g.c)) + g.det('M138,160 Q150,174 162,160 M136,200 q6,10 0,20 q-6,10 0,20 q6,10 0,20 M164,200 q-6,10 0,20 q6,10 0,20 q-6,10 0,20', 1.1) },
  { id: 'sailor', name: 'Sailor top', c: '#ffffff', draw: g => g.fab([...T.sleeves(48), T.torso({ neck: 'v', n: 14, depth: 206, hem: 298, e: 3, loose: 0.6 })]) + g.fab([Z.path([[150, 206, 'c'], [L(14), 157, 'c'], [L(36), 168, 'c'], [L(34), 192, 'c']]), Z.path(Z.flip([[150, 206, 'c'], [L(14), 157, 'c'], [L(36), 168, 'c'], [L(34), 192, 'c']]))], { color: '#1f2e63', noPat: true }) + Z.line('M119,172 L119,190 L146,205 M181,172 L181,190 L154,205', '#fff', 1.6) + bow(150, 208, 6, g.c2 === g.c ? '#e3263b' : g.c2) },
  { id: 'bowblouse', name: 'Bow blouse', c: '#ffd1e6', draw: g => g.fab([...T.sleeves(166, { e: 4, puff: 6 }), T.torso({ neck: 'round', n: 14, depth: 160, hem: 288, e: 3, loose: 0.5 })]) + g.fab(T.cuffs(166, 9, 4.6)) + bow(150, 166, 9, g.c) + Z.line('M146,170 l-6,34 M154,170 l6,34', Z.outline(g.c), 4) + Z.line('M146,170 l-6,34 M154,170 l6,34', g.c, 2.6) },
  { id: 'vest', name: 'Knit vest', c: '#e8b923', draw: g => g.fab([T.torso({ top: 'strap', neck: 'v', n: 13, depth: 214, strap: 34, hem: 300, e: 3, loose: 0.5 })]) + knitHem(290, 300, 3.5, Z.detail(g.c)) + g.det('M137,158 L150,206 L163,158', 1) }
]);

add('bottom', [
  { id: 'mini', name: 'Mini skirt', c: '#22202a', draw: g => g.fab([T.skirt({ hem: 356, hw: 55 })]) + g.fab([T.band(262, 270, 2.4)]) },
  { id: 'pleated', name: 'Pleated skirt', c: '#1f2e63', draw: g => g.fab([T.skirt({ hem: 392, hw: 64, hemType: 'zigzag', amp: 2.5 })]) + T.folds(270, 392, 28, 64, 2, Z.detail(g.c)) + g.fab([T.band(262, 270, 2.4)]) + g.det('M132,272 L121,388 M141,272 L136,390 M150,272 L150,392 M159,272 L164,390 M168,272 L179,388 M124,272 L106,386 M176,272 L194,386', 1.1) },
  { id: 'tutu', name: 'Tutu', c: '#ffd1e6', draw: g => tutu(g, 262, 360, 80) + T.folds(266, 360, 30, 78, 3, Z.detail(g.c)) + g.fab([T.band(260, 270, 2.4)]) },
  { id: 'pencil', name: 'Pencil skirt', c: '#d6247a', draw: g => g.fab([T.skirt({ hem: 472, hw: 33, kind: 'pencil' })]) + g.fab([T.band(262, 270, 2.4)]) + g.det('M162,446 L162,472', 1.2) },
  { id: 'aline', name: 'Midi skirt', c: '#e8b923', draw: g => g.fab([T.skirt({ hem: 500, hw: 70, hemType: 'wave', amp: 3 })]) + g.fab([T.band(262, 270, 2.4)]) + T.folds(262, 500, 28, 70, 3, Z.detail(g.c)) },
  { id: 'maxi', name: 'Maxi skirt', c: '#13a8a8', draw: g => g.fab([T.skirt({ hem: 656, hw: 82, hemType: 'wave', amp: 4 })]) + T.folds(262, 656, 28, 82, 4, Z.detail(g.c)) },
  { id: 'mermaidskirt', name: 'Mermaid skirt', c: '#2f6fe0', draw: g => g.fab([T.skirt({ hem: 674, hw: 80, kind: 'mermaid', hemType: 'wave', amp: 5 })]) + g.det('M128,482 Q120,560 98,668 M172,482 Q180,560 202,668 M150,486 L150,672', 1.1) },
  { id: 'tiered', name: 'Tiered skirt', c: '#ff6f61', draw: g => tiers(g, 262, [330, 386, 444], [52, 63, 75]) },
  { id: 'jeans', name: 'Skinny jeans', c: '#4a6fa5', p: 'denim', pc: '#a7c4e8', full: true, tuck: true, draw: g => g.fab([T.pants({ hem: 624, fit: 'skinny' })]) + g.fab([T.band(264, 274, 2.3)]) + g.det('M150,274 L150,330 M150,330 q-6,0 -8,-10 M118,280 q10,12 18,4 M182,280 q-10,12 -18,4', 1.2) + Z.line('M120,286 q8,10 14,4', '#e0b84f', 1, 'stroke-dasharray="2 2"') + `<circle cx="150" cy="269" r="2.2" fill="#e0b84f"/>` },
  { id: 'flares', name: 'Flared jeans', c: '#a7c4e8', p: 'denim', pc: '#4a6fa5', full: true, draw: g => g.fab([T.pants({ hem: 646, fit: 'flare', hw: 26, knee: 470 })]) + g.fab([T.band(264, 274, 2.3)]) + g.det('M150,274 L150,330 M118,280 q10,12 18,4 M182,280 q-10,12 -18,4', 1.2) + `<circle cx="150" cy="269" r="2.2" fill="#e0b84f"/>` },
  { id: 'wide', name: 'Wide trousers', c: '#f6ecd9', full: true, draw: g => g.fab([T.pants({ hem: 652, fit: 'wide', hw: 30, e: 3 })]) + g.fab([T.band(262, 274, 3)]) + g.det('M128,300 L124,650 M172,300 L176,650 M150,276 L150,330', 1) + buttons(150, [268], g.c2 === g.c ? '#e0b84f' : g.c2, 2.2) },
  { id: 'denimshorts', name: 'Denim shorts', c: '#a7c4e8', p: 'denim', pc: '#4a6fa5', draw: g => g.fab([Z.path(T.pants({ hem: 372, fit: 'straight', hw: 23, e: 2.4 }))]) + g.fab([T.band(264, 274, 2.4)]) + g.det('M150,274 L150,330 M118,282 q10,12 18,4 M182,282 q-10,12 -18,4', 1.2) + Z.line('M105,373 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 M195,373 l-3,4 l-3,-4 l-3,4 l-3,-4 l-3,4 l-3,-4 l-3,4 l-3,-4 l-3,4 l-3,-4 l-3,4 l-3,-4 l-3,4', '#ffffff', 1.1) },
  { id: 'shorts', name: 'Tailored shorts', c: '#ff8cc6', draw: g => g.fab([Z.path(T.pants({ hem: 380, fit: 'straight', hw: 24, e: 2.6 }))]) + g.fab([T.band(262, 274, 2.6)]) + g.det('M150,276 L150,330 M104,368 L148,368 M152,368 L196,368', 1.2) + buttons(150, [268], g.c2 === g.c ? '#fff' : g.c2, 2.2) },
  { id: 'leggings', name: 'Leggings', c: '#22202a', full: true, tuck: true, draw: g => g.fab([Z.path(T.pants({ hem: 622, fit: 'skinny', e: 0.9, wY: 262 }))]) + g.det('M112,268 Q150,274 188,268', 1) },
  { id: 'cargo', name: 'Cargo pants', c: '#7d8b3a', full: true, draw: g => g.fab([Z.path(T.pants({ hem: 628, fit: 'straight', hw: 18, e: 3 }))]) + g.fab([T.band(264, 276, 3)]) + g.fab([Z.path([[104, 400, 'c'], [124, 400, 'c'], [124, 432, 'c'], [104, 432, 'c']]), Z.path([[176, 400, 'c'], [196, 400, 'c'], [196, 432, 'c'], [176, 432, 'c']])]) + g.det('M104,408 h20 M176,408 h20 M150,278 L150,330', 1.1) },
  { id: 'joggers', name: 'Joggers', c: '#a9a6b2', full: true, draw: g => g.fab([Z.path(T.pants({ hem: 618, fit: 'jogger', hw: 10, e: 3 }))]) + g.fab([T.band(262, 276, 3)]) + g.det('M146,276 l-3,18 M154,276 l3,18 M120,604 L140,604 M160,604 L180,604', 1.1) + Z.line('M104,290 L106,610 M196,290 L194,610', g.c2 === g.c ? '#fff' : g.c2, 2.4) },
  { id: 'capri', name: 'Capri pants', c: '#ffffff', full: false, tuck: true, draw: g => g.fab([Z.path(T.pants({ hem: 560, fit: 'skinny', e: 2 }))]) + g.fab([T.band(264, 274, 2.4)]) + g.det('M150,274 L150,330', 1.1) },
  { id: 'denimskirt', name: 'Denim mini', c: '#4a6fa5', p: 'denim', pc: '#a7c4e8', draw: g => g.fab([T.skirt({ hem: 357, hw: 53, hemType: 'fringe', amp: 2.5 })]) + g.fab([T.band(262, 272, 2.4)]) + g.det('M150,272 L150,348', 1.1) + buttons(150, [282, 298, 314, 330], '#e0b84f', 2) }
]);
['tutu', 'tiered', 'pleated'].forEach(k => { Z.ITEMS.bottom.find(i => i.id === k).armsOver = true; });
Z.ITEMS.bottom.forEach(i => { if (i.id === 'mini' || i.id === 'pleated' || i.id === 'tutu' || i.id === 'pencil' || i.id === 'aline' || i.id === 'tiered' || i.id === 'denimskirt') i.skirt = true; });

const onePiece = (left, right) => left.concat(right.slice(1, -1).reverse().map(Z.mx));
add('dress', [
  { id: 'sundress', name: 'Sundress', c: '#fff27a', p: 'flowers', pc: '#ff8cc6', draw: g => g.fab([T.skirt({ hem: 444, hw: 72, hemType: 'wave', amp: 3 })]) + g.fab([T.torso({ top: 'strap', neck: 'square', n: 19, depth: 196, strap: 29, hem: 268, e: 1.8 })]) + T.folds(262, 444, 28, 72, 3, Z.detail(g.c)) },
  { id: 'ballgown', name: 'Ball gown', c: '#c9b3ff', p: 'sparkle', pc: '#ffffff', draw: g => g.fab([T.skirt({ wY: 264, hem: 694, hw: 124, kind: 'full', hemType: 'scallop', amp: 6, pow: 2.6 })]) + T.folds(264, 694, 30, 124, 5, Z.detail(g.c)) + g.fab([T.torso({ top: 'strapless', ty: 203, sweet: true, hem: 268, curve: 10, e: 1.4 })]) },
  { id: 'mermaid', name: 'Mermaid gown', c: '#13a8a8', p: 'sparkle', pc: '#9ff0d8', draw: g => g.fab([T.skirt({ wY: 294, hem: 698, hw: 96, kind: 'mermaid', knee: 474, hemType: 'wave', amp: 5 })]) + g.det('M126,488 Q116,580 86,690 M174,488 Q184,580 214,690 M150,490 L150,696 M118,520 Q150,530 182,520', 1.1) + g.fab([T.torso({ top: 'strapless', ty: 204, hem: 300, e: 1.2 })]) },
  { id: 'slip', name: 'Slip dress', c: '#e0b84f', draw: g => g.fab([T.skirt({ hem: 506, hw: 50, hemType: 'straight', curve: 4 })]) + g.fab([T.torso({ top: 'strapless', ty: 206, sweet: true, hem: 270, e: 2 })]) + Z.line('M122,204 L127,158 M178,204 L173,158', Z.outline(g.c), 3) + Z.line('M122,204 L127,158 M178,204 L173,158', g.c, 1.6) + T.folds(266, 506, 26, 50, 2, Z.detail(g.c)) },
  { id: 'party', name: 'Party dress', c: '#ff3d9a', draw: g => tutu(g, 264, 372, 82) + g.fab([T.torso({ top: 'strapless', ty: 203, sweet: true, hem: 270, e: 1.4 })]) + bow(150, 268, 7, g.c2 === g.c ? '#ffffff' : g.c2) },
  { id: 'wrapdress', name: 'Wrap dress', c: '#e3263b', p: 'dots', pc: '#ffffff', draw: g => g.fab([T.skirt({ hem: 480, hw: 64, hemType: 'straight', curve: 6 })]) + T.folds(262, 480, 28, 64, 2, Z.detail(g.c)) + g.fab([...T.sleeves(42, { e: 3, flare: 8, fs: 6 }), T.torso({ neck: 'v', n: 13, depth: 224, hem: 270, e: 2.5 })]) + g.det('M150,224 L124,268 M124,268 Q140,380 120,482', 1.2) + bow(122, 266, 6, g.c) },
  { id: 'shirtdress', name: 'Shirt dress', c: '#8fd3ff', p: 'stripes', pc: '#ffffff', draw: g => g.fab([T.skirt({ hem: 432, hw: 60 })]) + g.fab([...T.sleeves(52, { e: 3 }), T.torso({ neck: 'v', n: 12, depth: 180, hem: 270, e: 3 })]) + g.fab(collar()) + g.fab([T.band(260, 272, 3.2)], { color: '#8a5a3b', noPat: true }) + buttons(150, [194, 220, 246, 290, 320, 350, 380], '#fff', 2) },
  { id: 'babydoll', name: 'Babydoll', c: '#ffd1e6', p: 'hearts', pc: '#ff3d9a', draw: g => g.fab([T.skirt({ wY: 230, hem: 382, hw: 74, kind: 'full', hemType: 'scallop', amp: 4, pow: 1.6, e: 3 })]) + T.folds(236, 382, 30, 74, 3, Z.detail(g.c)) + g.fab([...T.sleeves(52, { e: 3, puff: 8 }), T.torso({ neck: 'square', n: 20, depth: 190, hem: 236, e: 2 })]) + bow(150, 234, 7, g.c2 === g.c ? '#ff3d9a' : g.c2) },
  { id: 'princess', name: 'Princess gown', c: '#8fd3ff', p: 'sparkle', pc: '#ffffff', draw: g => g.fab([T.skirt({ wY: 266, hem: 696, hw: 128, kind: 'full', pow: 2.4, hemType: 'wave', amp: 4 })], { color: g.c2 === g.c ? Z.shade(g.c, 0.5) : g.c2, noPat: true }) + g.fab([Z.path(Z.mirror([[150, 264], [L(28), 264, 'c'], [L(60), 400], [L(96), 560], [L(126), 694, 'c'], [L(110), 700], [L(90), 690], [L(70), 694], [L(46), 690], [L(36), 600], [L(26), 480], [L(14), 360], [150, 276, 'c']]))]) + g.fab([...T.sleeves(52, { u0: 14, e: 4, puff: 9 }), T.torso({ top: 'off', ty: 190, hem: 272, curve: 10, e: 1.6 })]) + g.fab([ruffleBand(183, 200, 90)]) },
  { id: 'bodycon', name: 'Bodycon', c: '#22202a', p: 'sparkle', pc: '#e0b84f', draw: g => g.fab([T.skirt({ wY: 294, hem: 392, hw: 35, kind: 'pencil', e: 1.4 }), ...T.sleeves(166, { e: 1.6 }), T.torso({ neck: 'round', n: 14, depth: 164, hem: 300, e: 1.4 })]) },
  { id: 'tieredmaxi', name: 'Boho maxi', c: '#ffb38a', p: 'flowers', pc: '#ffffff', draw: g => tiers(g, 262, [380, 520, 662], [62, 78, 94]) + g.fab([T.torso({ top: 'strapless', ty: 206, hem: 268, e: 2 })]) + Z.line('M124,206 L127,158 M176,206 L173,158', Z.outline(g.c), 2.6) + Z.line('M124,206 L127,158 M176,206 L173,158', g.c, 1.4) },
  { id: 'haltermaxi', name: 'Halter maxi', c: '#2fbf71', draw: g => g.fab([T.skirt({ hem: 664, hw: 76, hemType: 'wave', amp: 3 })]) + g.fab([T.torso({ top: 'halter', depth: 150, hem: 268, e: 1.8 })]) + T.folds(262, 664, 28, 76, 4, Z.detail(g.c)) + g.fab([T.band(258, 268, 2.2)], { color: g.c2 === g.c ? '#e0b84f' : g.c2, noPat: true }) },
  {
    id: 'oneshoulder', name: 'One-shoulder', c: '#ff6f61', draw: g => {
      const e = 1.6, sk = T.skirt({ hem: 424, hw: 58, hemType: 'straight', curve: 3 });
      const hw = y => B.tHW(y) + e;
      const left = [[150, 186], [L(18), 172], [L(30), B.sY(30) - e], [L(41), B.sY(41) - e], [L(47.5), 178.5], [L(hw(190)), 190]];
      for (let y = 200; y < 266; y += 10) left.push([L(hw(y)), y]);
      left.push([L(hw(268)), 268, 'c'], [150, 268]);
      const right = [[150, 186], [L(16), 196], [L(30), 202], [L(hw(206)), 206, 'c']];
      for (let y = 216; y < 266; y += 10) right.push([L(hw(y)), y]);
      right.push([L(hw(268)), 268, 'c'], [150, 268]);
      return g.fab([sk]) + g.fab([Z.path(onePiece(left, right))]) + g.fab([Z.path([[100, 176], [112, 166], [124, 170], [118, 186], [104, 194], [96, 188]])]) + g.det('M104,178 q8,4 14,0 M100,186 q8,2 14,-2', 1) + T.folds(262, 424, 26, 58, 2, Z.detail(g.c));
    }
  },
  { id: 'pinafore', name: 'Pinafore', c: '#e3263b', p: 'gingham', pc: '#ffffff', draw: g => Z.solid([...T.sleeves(48), Z.path(T.torso({ neck: 'round', n: 15, depth: 166, hem: 280, e: 3 }))], '#ffffff', '#c9b8c4') + g.fab([T.skirt({ hem: 404, hw: 62 })]) + g.fab([Z.path([[128, 210, 'c'], [172, 210, 'c'], [174, 270, 'c'], [126, 270, 'c']])]) + Z.line('M131,212 L124,165 M169,212 L176,165', Z.outline(g.c), 6) + Z.line('M131,212 L124,165 M169,212 L176,165', g.c, 4) + buttons(130, [216], '#fff', 2.2) + buttons(170, [216], '#fff', 2.2) },
  { id: 'jumpsuit', name: 'Jumpsuit', c: '#1f2e63', full: true, draw: g => g.fab([Z.path(T.pants({ wY: 262, hem: 654, fit: 'wide', hw: 31, e: 3 }))]) + g.fab([T.torso({ top: 'strap', neck: 'v', n: 16, depth: 214, strap: 30, hem: 270, e: 2.4 })]) + g.fab([T.band(258, 270, 3)], { color: g.c2 === g.c ? '#e0b84f' : g.c2, noPat: true }) + g.det('M128,300 L124,650 M172,300 L176,650', 1) },
  { id: 'romper', name: 'Romper', c: '#9ff0d8', p: 'gingham', pc: '#13a8a8', draw: g => g.fab([Z.path(T.pants({ wY: 262, hem: 372, fit: 'straight', hw: 24, e: 2.6 }))]) + g.fab([...T.sleeves(50, { e: 3, puff: 7 }), T.torso({ neck: 'square', n: 19, depth: 192, hem: 270, e: 2.4 })]) + bow(150, 266, 6, g.c2 === g.c ? '#ffffff' : g.c2) },
  { id: 'fairy', name: 'Fairy dress', c: '#9ff0d8', p: 'sparkle', pc: '#ffffff', draw: g => g.fab([T.skirt({ hem: 430, hw: 78, hemType: 'zigzag', amp: 26 })], { color: Z.shade(g.c, -0.15) }) + g.fab([T.skirt({ hem: 398, hw: 70, hemType: 'zigzag', amp: 22 })]) + g.fab([T.torso({ top: 'strapless', ty: 204, sweet: true, hem: 270, curve: 8, e: 1.4 })]) },
  { id: 'sweaterdress', name: 'Sweater dress', c: '#d9b48f', p: 'knit', pc: '#8a5a3b', draw: g => g.fab([T.skirt({ wY: 294, hem: 430, hw: 40, kind: 'pencil', e: 3 }), ...T.sleeves(170, { e: 4, puff: 2 }), T.torso({ neck: 'turtle', n: 18, hem: 300, e: 3 })]) + g.fab(T.cuffs(170, 12, 4.2)) + ribs(143, 156, 12, Z.detail(g.c), 3) + knitHem(418, 430, 3, Z.detail(g.c)) },
  { id: 'tennis', name: 'Tennis dress', c: '#ffffff', draw: g => g.fab([T.skirt({ hem: 362, hw: 60, hemType: 'zigzag', amp: 2.5 })]) + g.fab([...T.sleeves(40, { e: 2.6 }), T.torso({ neck: 'v', n: 12, depth: 186, hem: 270, e: 2.4 })]) + g.fab(collar()) + g.det('M128,272 L118,360 M139,272 L134,362 M150,272 L150,362 M161,272 L166,362 M172,272 L182,360', 1.1) + Z.line('M102,356 L198,356', g.c2 === g.c ? '#2fbf71' : g.c2, 2.4) }
]);

['ballgown', 'princess', 'party', 'babydoll', 'fairy', 'tieredmaxi'].forEach(k => { Z.ITEMS.dress.find(i => i.id === k).armsOver = true; });

add('outer', [
  { id: 'denimjacket', name: 'Denim jacket', c: '#4a6fa5', p: 'denim', pc: '#a7c4e8', draw: g => { g.op = 9; return g.fab([...T.sleeves(166, { e: 5 }), ...T.jacket({ hem: 300, e: 5, open: 9, vY: 200 })]) + g.fab(T.cuffs(166, 10, 5.6)) + g.fab([T.band(290, 302, 5.5)]) + g.fab(lapels(g, 200, 20, false)) + g.det('M112,214 h22 v10 h-22z M166,214 h22 v10 h-22z', 1.1) + Z.line('M113,226 v24 M187,226 v24', '#e0b84f', 1, 'stroke-dasharray="2 2"') + buttons(137, [230, 256, 282], '#c7cbd6', 2) + buttons(163, [230, 256, 282], '#c7cbd6', 2); } },
  { id: 'biker', name: 'Biker jacket', c: '#22202a', draw: g => { g.op = 7; return g.fab([...T.sleeves(166, { e: 4 }), ...T.jacket({ hem: 290, e: 4, open: 7, vY: 236 })]) + g.fab(lapels(g, 236, 30)) + g.fab([T.band(282, 292, 4.4)]) + Z.line('M140,190 L142,282 M120,250 l12,-4 M168,246 l12,4', '#c7cbd6', 1.4) + buttons(118, [204], '#c7cbd6', 1.6) + buttons(182, [204], '#c7cbd6', 1.6); } },
  { id: 'blazer', name: 'Blazer', c: '#ff3d9a', draw: g => { g.op = 4; return g.fab([...T.sleeves(166, { e: 4.2 }), ...T.jacket({ hem: 338, e: 4.2, open: 4, vY: 262, loose: 0.3, hemCurve: 6 })]) + g.fab(lapels(g, 262, 24)) + buttons(144, [270], g.c2 === g.c ? '#e0b84f' : g.c2, 2.6) + g.det('M112,300 h18 M170,300 h18', 1.6); } },
  { id: 'cardigan', name: 'Cardigan', c: '#ffd1e6', p: 'knit', pc: '#ff8cc6', draw: g => { g.op = 3; return g.fab([...T.sleeves(168, { e: 4.5, puff: 2 }), ...T.jacket({ hem: 318, e: 4.5, open: 3, vY: 232 })]) + g.fab([...T.cuffs(168, 10, 4.6), T.band(306, 320, 5.2)]) + knitHem(308, 318, 5.2, Z.detail(g.c)) + buttons(146, [240, 262, 284, 306], '#fff', 2.2); } },
  { id: 'trench', name: 'Trench coat', c: '#d9b48f', draw: g => { g.op = 8; return g.fab([...T.sleeves(166, { e: 5 }), ...T.jacket({ hem: 492, e: 5, open: 8, vY: 238, flare: 18, loose: 0.4 })]) + g.fab(lapels(g, 238, 30)) + g.fab([T.band(262, 274, 6.5)]) + buttons(128, [246, 276, 306], '#6b3e26', 2.4) + buttons(172, [246, 276, 306], '#6b3e26', 2.4) + g.det('M124,268 l-6,30 M128,268 l2,28', 1.4) + `<rect x="130" y="262" width="10" height="12" fill="none" stroke="#6b3e26" stroke-width="1.6"/>`; } },
  { id: 'puffer', name: 'Puffer jacket', c: '#ff8a1f', draw: g => { g.op = 10; return g.fab([...T.sleeves(168, { e: 8, puff: 3 }), ...T.jacket({ hem: 304, e: 10, open: 10, vY: 160, loose: 1 })]) + g.fab([Z.path(Z.mirror([[150, 160], [L(12), 158, 'c'], [L(16), 140, 'c'], [L(26), 146], [L(30), 166, 'c'], [150, 172]]))]) + g.det('M95,210 Q115,214 140,210 M160,210 Q185,214 205,210 M95,240 Q115,244 140,240 M160,240 Q185,244 205,240 M95,270 Q115,274 140,270 M160,270 Q185,274 205,270 M78,230 q12,4 24,0 M198,230 q12,4 24,0 M74,280 q12,4 24,0 M202,280 q12,4 24,0', 1.3) + Z.line('M150,172 L150,302', '#c7cbd6', 1.6); } },
  { id: 'bolero', name: 'Bolero', c: '#ffffff', draw: g => { g.op = 18; return g.fab([...T.sleeves(130, { e: 3.5, flare: 4 }), ...T.jacket({ hem: 222, e: 3, open: 18, vY: 200, round: true })]); } },
  { id: 'longcoat', name: 'Long coat', c: '#e3263b', draw: g => { g.op = 5; return g.fab([...T.sleeves(166, { e: 5 }), ...T.jacket({ hem: 540, e: 5, open: 5, vY: 220, flare: 20, loose: 0.4 })]) + g.fab(lapels(g, 220, 26, false)) + buttons(142, [232, 266, 300], '#22202a', 2.6) + g.det('M112,330 h16 M172,330 h16', 1.6); } },
  { id: 'furcoat', name: 'Faux fur coat', c: '#f6ecd9', draw: g => { g.op = 8; return g.fab([...T.sleeves(160, { e: 9, puff: 3, flare: 3 }), ...T.jacket({ hem: 410, e: 9, open: 8, vY: 196, loose: 1, flare: 8 })]) + g.det(Array.from({ length: 64 }, (_, i) => { const r = Z.rng(i * 7 + 3); const y = 196 + r() * 200, hw = Z.lerp(B.tHW(y), B.boxHW(y), 1) + 5, side = i % 2 ? 1 : -1, x = 150 + side * (12 + r() * (hw - 16)); return `M${x.toFixed(0)},${y.toFixed(0)}q3,-4 6,0`; }).join(''), 1.2); } },
  { id: 'kimono', name: 'Kimono', c: '#ff8cc6', p: 'flowers', pc: '#ffffff', draw: g => { g.op = 14; return g.fab([...T.sleeves(140, { e: 4, flare: 26, fs: 40 }), ...T.jacket({ hem: 470, e: 4, open: 14, vY: 230, loose: 0.8 })]) + Z.line('M136,156 L136,470 M164,156 L164,470', g.c2 === g.c ? '#e3263b' : g.c2, 5); } },
  { id: 'varsity', name: 'Varsity jacket', c: '#1f2e63', pc: '#ffffff', draw: g => { g.op = 4; const s2 = g.c2 === g.c ? '#ffffff' : g.c2; return g.fab([...T.sleeves(166, { e: 5 })], { color: s2, noPat: true }) + g.fab(T.jacket({ hem: 300, e: 5, open: 4, vY: 168 })) + g.fab([...T.cuffs(166, 10, 5.6), T.band(290, 304, 5.5)], { color: g.c, noPat: true }) + Z.line('M100,296 h40 M160,296 h40', s2, 2) + buttons(144, [196, 222, 248, 274], s2, 2.4); } },
  { id: 'cape', name: 'Cape', c: '#6d2d6b', draw: g => g.fab([Z.path(Z.mirror([[150, 158], [L(14), 156, 'c'], [L(32), 162], [L(50), 176], [L(64), 230], [L(78), 340], [L(88), 470, 'c'], [L(60), 476], [L(30), 470], [L(8), 466, 'c'], [L(6), 180, 'c'], [150, 172]]))]) + g.det('M120,180 Q100,320 92,466 M180,180 Q200,320 208,466', 1.1) + `<circle cx="150" cy="166" r="5" fill="#e0b84f" stroke="#8a6a1f" stroke-width="1.2"/>` },
  { id: 'ziphoodie', name: 'Zip hoodie', c: '#2fbf71', back: g => g.fab([Z.path(Z.mirror([[150, 64], [126, 66], [107, 84], [100, 122], [104, 160], [116, 176], [150, 170]]))], { noPat: true }), draw: g => { g.op = 2; return g.fab([...T.sleeves(162, { e: 5, puff: 2 }), ...T.jacket({ hem: 300, e: 5, open: 2, vY: 170 })]) + g.fab([...T.cuffs(166, 10, 4.6), T.band(298, 312, 5.5)]) + g.fab([Z.path([[133, 155], [124, 160], [128, 178], [150, 186], [172, 178], [176, 160], [167, 155], [160, 168], [150, 172], [140, 168]])]) + Z.line('M150,172 L150,310', '#c7cbd6', 1.6) + g.det('M118,262 q12,2 22,10 M182,262 q-12,2 -22,10', 1.2); } }
]);
/* ---- more skirts and shorts, grouped in the Bottoms tab ---- */
const bothD = d => d + Z.flipD(d);
const more = (slot, list) => list.forEach(i => { i.slot = slot; Z.ITEMS[slot].push(i); });
const SKIRT_IDS = ['mini', 'pleated', 'tutu', 'pencil', 'aline', 'maxi', 'mermaidskirt', 'tiered', 'denimskirt'];
Z.ITEMS.bottom.forEach(i => { i.group = SKIRT_IDS.includes(i.id) ? 'Skirts' : ['denimshorts', 'shorts'].includes(i.id) ? 'Shorts' : 'Trousers'; });
const shortsBase = (hem, hw, e = 2.6, wY = 266) => Z.path(T.pants({ wY, hem, fit: 'straight', hw, e }));
const lace = (x0, x1, y, c, w = 1.4) => { let d = `M${x0},${y}`; for (let x = x0; x < x1 - 2; x += 5) d += ' q2.5,4 5,0'; return Z.line(d, c, w); };
const legFrill = (y, hw) => {
  const cx = B.legC(y), w = hw + 4, x0 = cx - w, x1 = Math.min(150, cx + w), n = 10, pts = [[x0, y - 2, 'c'], [x1, y - 2, 'c']];
  for (let i = 1; i <= n; i++) { const x = x1 - (x1 - x0) * i / n; pts.push(i % 2 ? [x, y + 11] : [x, y + 7, 'c']); }
  return [Z.path(pts), Z.path(Z.flip(pts))];
};
T.pearls = (pts, r = 2.4) => pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="#fffaf2" stroke="#cdb9a8" stroke-width=".8"/><circle cx="${(x - r * 0.35).toFixed(1)}" cy="${(y - r * 0.35).toFixed(1)}" r="${(r * 0.3).toFixed(1)}" fill="#fff"/>`).join('');
T.shell = (cx, cy, s, c, rot = 0) => `<g transform="rotate(${rot} ${cx} ${cy})"><path d="M${cx - s},${cy} Q${cx},${cy - s * 1.5} ${cx + s},${cy} L${cx + s * 0.25},${cy + s * 0.9} L${cx - s * 0.25},${cy + s * 0.9}Z" fill="${c}" stroke="${Z.outline(c)}" stroke-width="1.2" stroke-linejoin="round"/>${Z.line([-0.6, -0.2, 0.2, 0.6].map(k => `M${cx},${(cy + s * 0.82).toFixed(1)} L${(cx + k * s).toFixed(1)},${(cy - s * 0.7 * (1 - k * k)).toFixed(1)}`).join(''), Z.outline(c), 0.9, 'opacity=".7"')}</g>`;

more('bottom', [
  { id: 'skater', name: 'Skater skirt', group: 'Skirts', c: '#8a4fff', skirt: true, armsOver: true, draw: g => g.fab([T.skirt({ hem: 372, hw: 74, kind: 'full', pow: 1.7, hemType: 'wave', amp: 3 })]) + g.fab([T.band(262, 272, 2.4)]) + T.folds(270, 372, 28, 74, 3, Z.detail(g.c)) },
  { id: 'bubble', name: 'Bubble skirt', group: 'Skirts', c: '#ff8cc6', skirt: true, armsOver: true, draw: g => g.fab([Z.path(Z.mirror([[150, 262], [L(B.tHW(262) + 2.4), 262, 'c'], [L(44), 288], [L(60), 316], [L(66), 342], [L(62), 362], [L(50), 374], [L(30), 379], [150, 380]]))]) + g.fab([T.band(262, 272, 2.4)]) + g.det('M104,366 q4,-8 2,-16 M124,376 q2,-8 0,-16 M150,380 L150,364 M176,376 q-2,-8 0,-16 M196,366 q-4,-8 -2,-16', 1.1) },
  { id: 'wrapskirt', name: 'Wrap skirt', group: 'Skirts', c: '#e8b923', skirt: true, draw: g => g.fab([T.skirt({ hem: 436, hw: 60, curve: 4 })]) + g.fab([T.band(262, 272, 2.4)]) + g.det('M176,272 Q170,360 128,438', 1.4) + T.bow(176, 276, 6, g.c) },
  { id: 'highlow', name: 'High-low skirt', group: 'Skirts', c: '#13a8a8', skirt: true, draw: g => g.fab([T.skirt({ hem: 590, hw: 84, hemType: 'wave', amp: 4 })], { color: Z.shade(g.c, -0.18) }) + g.fab([T.skirt({ hem: 412, hw: 68, curve: -36 })]) + g.fab([T.band(262, 272, 2.4)]) + T.folds(272, 372, 28, 58, 2, Z.detail(g.c)) },
  { id: 'tullemidi', name: 'Tulle midi', group: 'Skirts', c: '#ffd1e6', skirt: true, draw: g => [0, 1, 2].map(i => g.fab([T.skirt({ hem: 506 - i * 14, hw: 76 - i * 6, hemType: 'wave', amp: 3 })], { color: Z.shade(g.c, i * 0.12), op: 0.82, noPat: i < 2 })).join('') + g.fab([T.band(262, 272, 2.4)], { noPat: true }) },
  { id: 'rufflemini', name: 'Ruffle mini', group: 'Skirts', c: '#fff27a', skirt: true, draw: g => g.fab([T.skirt({ hem: 362, hw: 62, hemType: 'scallop', amp: 4 })]) + g.fab([T.skirt({ hem: 338, hw: 52, hemType: 'scallop', amp: 3.5 })]) + g.fab([T.band(262, 272, 2.4)]) },
  { id: 'kilt', name: 'Tartan kilt', group: 'Skirts', c: '#e3263b', p: 'plaid', pc: '#1f2e63', skirt: true, draw: g => g.fab([T.skirt({ hem: 398, hw: 64, hemType: 'zigzag', amp: 2.5 })]) + g.fab([T.band(262, 272, 2.4)]) + g.det('M133,274 L123,394 M150,274 L150,398 M167,274 L177,394', 1) + Z.line('M184,300 L190,352', '#e0b84f', 2.2) + '<circle cx="184" cy="300" r="2.8" fill="#e0b84f" stroke="#a8862f"/>' },
  { id: 'sparklemini', name: 'Sparkle mini', group: 'Skirts', c: '#e0b84f', p: 'sparkle', pc: '#ffffff', skirt: true, draw: g => g.fab([T.skirt({ hem: 356, hw: 55 })]) + g.fab([T.band(262, 270, 2.4)]) },
  { id: 'bike', name: 'Bike shorts', group: 'Shorts', c: '#22202a', pc: '#ff3d9a', tuck: true, draw: g => g.fab([Z.path(T.pants({ hem: 414, fit: 'skinny', e: 1, wY: 262 }))]) + g.fab([T.band(262, 272, 1.6)]) + bothD(Z.line('M116,296 L114,410', g.c2 === g.c ? '#ff3d9a' : g.c2, 2.2)) },
  { id: 'paperbag', name: 'Paperbag shorts', group: 'Shorts', c: '#d9b48f', draw: g => g.fab([shortsBase(378, 24, 3, 258)]) + g.fab([Z.path(Z.mirror([[150, 247], [142, 250.5], [134, 246], [126, 250.5], [L(B.tHW(248) + 4), 247, 'c'], [L(B.tHW(258) + 3.4), 258, 'c'], [150, 258]])), T.band(257, 267, 3.4)]) + g.det('M150,268 L150,330 M104,366 L148,366 M152,366 L196,366', 1.1) + T.bow(138, 262, 6, g.c) },
  { id: 'ruffleshorts', name: 'Ruffle shorts', group: 'Shorts', c: '#ffd1e6', draw: g => g.fab([shortsBase(364, 24)]) + g.fab(legFrill(362, 24)) + g.fab([T.band(264, 274, 2.6)]) },
  { id: 'running', name: 'Running shorts', group: 'Shorts', c: '#2f6fe0', pc: '#ffffff', draw: g => g.fab([shortsBase(362, 24)]) + g.fab([T.band(264, 274, 2.6)]) + bothD(Z.line('M105,359 L149,359', g.c2 === g.c ? '#ffffff' : g.c2, 2.6) + g.det('M106,342 L109,358', 1.2)) + g.det('M146,274 l-3,16 M154,274 l3,16', 1.1) },
  { id: 'bermuda', name: 'Bermuda shorts', group: 'Shorts', c: '#8fd3ff', draw: g => g.fab([shortsBase(452, 19.5, 2.8)]) + g.fab([T.band(264, 276, 2.8)]) + g.det('M150,276 L150,330 M118,284 q10,12 18,4 M182,284 q-10,12 -18,4 M111,438 L148,438 M152,438 L189,438', 1.1) + T.buttons(150, [270], '#ffffff', 2.2) },
  { id: 'cargoshorts', name: 'Cargo shorts', group: 'Shorts', c: '#7d8b3a', draw: g => g.fab([shortsBase(402, 23, 3)]) + g.fab([T.band(264, 276, 3)]) + g.fab([Z.path([[106, 352, 'c'], [124, 352, 'c'], [124, 382, 'c'], [106, 382, 'c']]), Z.path([[194, 352, 'c'], [176, 352, 'c'], [176, 382, 'c'], [194, 382, 'c']])]) + g.det('M106,360 h18 M176,360 h18 M150,278 L150,330', 1.1) }
]);

/* ---- pajamas: whole sets, like dresses ---- */
const pjPants = (hem = 640, hw = 18, e = 3.4) => Z.path(T.pants({ wY: 266, hem, fit: 'straight', hw, e }));
const pipe = (g, d, w = 2) => Z.line(d, g.c2 === g.c ? '#ffffff' : g.c2, w);
const pjShirt = g => g.fab([...T.sleeves(164, { e: 4 }), T.torso({ neck: 'v', n: 12, depth: 186, hem: 314, e: 4, loose: 0.8, curve: 4 })]) + g.fab(T.cuffs(164, 8, 5)) + g.fab(collar());
const pjPocket = () => [Z.path([[160, 228, 'c'], [178, 228, 'c'], [178, 248, 'c'], [160, 248, 'c']])];
const HOOD = Z.path(Z.mirror([[150, 30], [120, 33], [98, 54], [88, 98], [92, 148], [108, 174], [150, 170]]));
const HOOD_RIM = Z.path([[133, 155], [124, 160], [128, 178], [150, 190], [172, 178], [176, 160], [167, 155], [160, 170], [150, 176], [140, 170]]);
const onesie = g => {
  const cuff = [[B.legC(618) - 16.4, 616, 'c'], [149.4, 616, 'c'], [149.4, 632, 'c'], [B.legC(632) - 16.4, 632, 'c']];
  const belly = g.c2 === g.c ? '#ffffff' : g.c2;
  return g.fab([Z.path(T.pants({ wY: 262, hem: 630, fit: 'straight', hw: 16, e: 3.6 }))]) + g.fab([...T.sleeves(164, { e: 4.2 }), T.torso({ neck: 'round', n: 16, depth: 162, hem: 300, e: 4, loose: 0.6 })]) +
    g.fab([...T.cuffs(164, 9, 5), Z.path(cuff), Z.path(Z.flip(cuff))], { noPat: true }) + `<ellipse cx="150" cy="252" rx="21" ry="30" fill="${belly}" opacity=".9"/>` + g.fab([HOOD_RIM]) + Z.line('M150,176 L150,330', '#c7cbd6', 1.6);
};
const earPair = d => d + Z.flipD(d);
add('pjs', [
  { id: 'pjset', name: 'Button pajamas', c: '#c9b3ff', p: 'stars', pc: '#ffffff', draw: g => g.fab([pjPants()]) + bothD(pipe(g, 'M118,636 L149,636')) + pjShirt(g) + pipe(g, 'M150,186 L150,317') + T.buttons(150, [204, 232, 260, 288], '#ffffff', 2.2) + g.fab(pjPocket()) + pipe(g, 'M160,229 L178,229', 1.6) },
  { id: 'pjshorts', name: 'Shorty pajamas', c: '#ff8cc6', p: 'hearts', pc: '#ffffff', draw: g => g.fab([Z.path(T.pants({ hem: 370, fit: 'straight', hw: 25, e: 3 }))]) + bothD(pipe(g, 'M104,367 L149,367')) + g.fab([...T.sleeves(46, { e: 3.4 }), T.torso({ neck: 'round', n: 15, depth: 168, hem: 300, e: 3.4, loose: 0.7 })]) + pipe(g, 'M138,161 Q150,174 162,161') + T.bow(150, 174, 4, '#ffffff') },
  { id: 'satin', name: 'Satin set', c: '#f3dcc6', pc: '#ffffff', draw: g => { const lc = g.c2 === g.c ? '#ffffff' : g.c2; return g.fab([Z.path(T.pants({ hem: 368, fit: 'straight', hw: 25, e: 3 }))]) + bothD(lace(104, 149, 368, lc)) + g.fab([T.torso({ top: 'strapless', ty: 205, sweet: true, hem: 290, e: 2.6 })]) + Z.line('M122,204 L127,158 M178,204 L173,158', Z.outline(g.c), 3) + Z.line('M122,204 L127,158 M178,204 L173,158', g.c, 1.6) + lace(112, 188, 206, lc) + '<path d="M128,226 Q134,262 130,286" stroke="#fff" stroke-width="4" fill="none" opacity=".3" stroke-linecap="round"/>'; } },
  { id: 'flannel', name: 'Flannel pajamas', c: '#e3263b', p: 'plaid', pc: '#1f2e63', draw: g => g.fab([pjPants(640, 18.5)]) + pjShirt(g) + g.det('M150,186 L150,317', 1.2) + T.buttons(150, [204, 232, 260, 288], '#ffffff', 2.2) + g.fab(pjPocket()) },
  { id: 'nightgown', name: 'Nightgown', c: '#ffffff', p: 'minidots', pc: '#ff8cc6', draw: g => g.fab([T.skirt({ wY: 230, hem: 612, hw: 76, kind: 'full', pow: 1.3, hemType: 'scallop', amp: 4, e: 3 })]) + T.folds(236, 612, 30, 76, 3, Z.detail(g.c)) + g.fab([...T.sleeves(54, { e: 3, puff: 8 }), T.torso({ neck: 'square', n: 20, depth: 192, hem: 236, e: 2.2 })]) + lace(131, 169, 192, g.c2 === g.c ? '#ff8cc6' : g.c2, 1.2) + T.bow(150, 234, 6, g.c2 === g.c ? '#ff8cc6' : g.c2) },
  { id: 'sleepshirt', name: 'Sleep shirt', c: '#8fd3ff', pc: '#ffe14d', draw: g => { const c2 = g.c2 === g.c ? '#ffe14d' : g.c2; return g.fab([...T.sleeves(66, { e: 6 }), T.torso({ neck: 'round', n: 16, depth: 168, hem: 380, e: 7, loose: 1, curve: 6 })]) + g.det('M137,161 Q150,176 163,161', 1.1) + `<path d="M146,212 a20,20 0 1,0 20,26 a15,15 0 1,1 -20,-26Z" fill="${c2}" stroke="${Z.outline(c2)}" stroke-width="1"/><path d="${Z.star(170, 214, 5, 2.2)}" fill="${c2}"/><path d="${Z.star(130, 248, 4, 1.8)}" fill="${c2}"/><path d="${Z.star(174, 252, 3.4, 1.5)}" fill="${c2}"/>`; } },
  { id: 'robe', name: 'Cosy robe', c: '#f6ecd9', pc: '#ff8cc6', draw: g => { g.op = 10; const s2 = g.c2 === g.c ? '#ff8cc6' : g.c2; return Z.solid([Z.path(T.skirt({ hem: 430, hw: 50 })), Z.path(T.torso({ top: 'strapless', ty: 205, sweet: true, hem: 270, e: 2 }))], s2, Z.outline(s2)) + g.fab([...T.sleeves(166, { e: 6, puff: 2 }), ...T.jacket({ hem: 476, e: 8, open: 10, vY: 236, loose: 1 })]) + g.fab(T.cuffs(166, 12, 6.5)) + g.fab(lapels(g, 236, 24, false)) + g.fab([T.band(260, 272, 20), Z.path([[136, 270, 'c'], [144, 270, 'c'], [140, 330, 'c'], [131, 328, 'c']]), Z.path([[140, 270, 'c'], [148, 272, 'c'], [156, 326, 'c'], [147, 330, 'c']])]); } },
  { id: 'bunnyonesie', name: 'Bunny onesie', c: '#ffd1e6', pc: '#ffffff', vb: '16 -40 268 720', back: g => g.fab([HOOD], { noPat: true }) + earPair(`<path d="M126,44 C112,8 116,-32 128,-32 C140,-32 142,8 136,42Z" fill="${g.c}" stroke="${Z.outline(g.c)}" stroke-width="2"/><path d="M128,36 C120,10 122,-20 128,-20 C134,-20 135,10 132,36Z" fill="#ffb3d1"/>`), draw: onesie },
  { id: 'kittyonesie', name: 'Kitty onesie', c: '#ffb38a', pc: '#ffffff', vb: '16 -10 268 690', back: g => Z.line('M180,330 C218,334 240,300 228,256 C224,242 234,232 242,242', Z.outline(g.c), 10) + Z.line('M180,330 C218,334 240,300 228,256 C224,242 234,232 242,242', g.c, 7) + g.fab([HOOD], { noPat: true }) + earPair(`<path d="M106,66 L100,16 L140,40Z" fill="${g.c}" stroke="${Z.outline(g.c)}" stroke-width="2" stroke-linejoin="round"/><path d="M110,54 L107,30 L128,42Z" fill="#ffb3d1"/>`), draw: onesie },
  { id: 'unicornonesie', name: 'Unicorn onesie', c: '#ffffff', pc: '#ffd1e6', vb: '16 -30 268 710', back: g => g.fab([HOOD], { noPat: true }) + ['#ff8cc6', '#c9b3ff', '#8fd3ff', '#9ff0d8', '#fff27a'].map((col, i) => `<circle cx="${[198, 207, 212, 211, 205][i]}" cy="${48 + i * 24}" r="11" fill="${col}" stroke="${Z.outline(col)}" stroke-width="1.4"/>`).join('') + earPair(`<path d="M110,60 L104,30 L128,44Z" fill="${g.c}" stroke="${Z.outline(g.c)}" stroke-width="2" stroke-linejoin="round"/><path d="M112,52 L109,36 L122,45Z" fill="#ffb3d1"/>`) + '<path d="M143,38 L150,-16 L157,38Z" fill="#ffd23f" stroke="#b8860b" stroke-width="1.8" stroke-linejoin="round"/>' + Z.line('M145,26 L155,22 M146,12 L154,8 M147,0 L153,-3', '#b8860b', 1.2), draw: onesie }
]);

/* ---- mermaid tails: they replace the legs and feet ---- */
const tailBody = (o = {}) => { const e = 2, wY = 262, nar = o.narrow || 23.5; return Z.mirror([[150, wY], [L(B.tHW(wY) + e), wY, 'c'], [L(B.tHW(290) + e + 1), 290], [L(45.5), 322], [L(44), 360], [L(40.5), 410], [L(35.5), 460], [L(33), 510], [L(30.5), 560], [L(26.5), 600], [L(nar), 624], [L(nar - 6), 636], [150, 640]]); };
const FINS = {
  classic: [[150, 612], [L(18), 616], [L(28), 640], [L(46), 674], [L(62), 706, 'c'], [L(46), 703], [L(32), 708], [L(18), 699], [150, 688, 'c']],
  flowy: [[150, 612], [L(18), 616], [L(32), 642], [L(58), 680], [L(82), 714, 'c'], [L(64), 707], [L(50), 716], [L(34), 707], [L(18), 714], [150, 697, 'c']],
  split: [[150, 612], [L(18), 616], [L(30), 640], [L(56), 662], [L(78), 670, 'c'], [L(60), 688], [L(38), 700], [L(16), 702], [150, 690, 'c']],
  ruffle: [[150, 612], [L(18), 616], [L(30), 640], [L(48), 672], [L(64), 704, 'c'], [L(56), 700], [L(52), 710, 'c'], [L(44), 702], [L(38), 712, 'c'], [L(30), 702], [L(22), 710, 'c'], [L(14), 700], [150, 692, 'c']]
};
const finRays = (k, c) => bothD(Z.line(FINS[k].slice(3, -1).filter((p, i) => i % 2 === 0).map(p => `M${L(9)},632 L${(p[0] + (150 - p[0]) * 0.1).toFixed(1)},${(p[1] - 5).toFixed(1)}`).join(''), c, 1.1, 'opacity=".7"'));
const tail = (g, fin, o = {}) => {
  const fc = o.finColor || Z.shade(g.c, 0.18), body = Z.path(tailBody(o));
  let m = g.fab([Z.path(Z.mirror(FINS[fin]))], { color: fc, noPat: true }) + finRays(fin, Z.detail(fc)) + g.fab([body]);
  if (o.ombre) m += `<defs><linearGradient id="${g.id}-om" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="640"><stop offset="0" stop-color="${g.c2}" stop-opacity="0"/><stop offset="1" stop-color="${g.c2}" stop-opacity=".95"/></linearGradient></defs><path d="${body}" fill="url(#${g.id}-om)"/>`;
  return m + '<path d="M134,300 Q127,450 139,610" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".2"/>';
};
const kneeFin = c => bothD(`<path d="M${L(37)},430 C${L(54)},436 ${L(64)},462 ${L(58)},488 C${L(50)},474 ${L(42)},468 ${L(35)},466Z" fill="${c}" opacity=".92" stroke="${Z.outline(c)}" stroke-width="1.4"/>` + Z.line(`M${L(38)},440 L${L(56)},470 M${L(37)},452 L${L(52)},478`, Z.outline(c), 0.9, 'opacity=".6"'));
const shellBelt = () => [[118, 273, '#ffb3d1', -22], [134, 279, '#ffffff', -9], [150, 281, '#ff8cc6', 0], [166, 279, '#ffffff', 9], [182, 273, '#ffb3d1', 22]].map(([x, y, c, r]) => T.shell(x, y, 7.5, c, r)).join('') + T.pearls([[126, 282], [142, 286], [158, 286], [174, 282]], 2.6);
add('tail', [
  { id: 'emerald', name: 'Emerald tail', c: '#0f9d6e', p: 'scales', pc: '#5fe0a8', draw: g => tail(g, 'classic') },
  { id: 'flowytail', name: 'Flowing fin', c: '#0b6e4f', p: 'scales', pc: '#3fd69a', draw: g => tail(g, 'flowy', { finColor: Z.shade(g.c, 0.35) }) },
  { id: 'glittertail', name: 'Glitter tail', c: '#0f9d6e', p: 'sparkle', pc: '#c9f0a0', draw: g => tail(g, 'ruffle') },
  { id: 'ombretail', name: 'Ombré tail', c: '#0f9d6e', p: 'scales', pc: '#13a8a8', draw: g => tail(g, 'classic', { ombre: true, finColor: Z.shade(g.c2, 0.2) }) },
  { id: 'shelltail', name: 'Shell belt tail', c: '#0f9d6e', p: 'scales', pc: '#9ff0d8', draw: g => tail(g, 'classic') + shellBelt() },
  { id: 'tropical', name: 'Frilly fins', c: '#0f9d6e', p: 'scales', pc: '#ffe14d', draw: g => { const c2 = g.c2 === g.c ? '#ffe14d' : g.c2; return kneeFin(c2) + tail(g, 'split', { finColor: Z.mix(g.c, c2, 0.55) }); } },
  { id: 'starrytail', name: 'Starry tail', c: '#1f2e63', p: 'stars', pc: '#ffe14d', draw: g => tail(g, 'flowy', { finColor: '#8a4fff' }) },
  { id: 'rainbowtail', name: 'Rainbow tail', c: '#ffffff', p: 'rainbow', draw: g => tail(g, 'ruffle', { finColor: '#c9b3ff' }) }
]);
more('top', [
  { id: 'seashells', name: 'Seashell top', group: 'Mermaid tops', mermaid: true, c: '#ffd1e6', draw: g => g.fab([T.torso({ top: 'strapless', ty: 201, hem: 226, e: 1.6 })]) + Z.line('M128,204 L140,152 M172,204 L160,152', Z.outline(g.c), 2.4) + Z.line('M128,204 L140,152 M172,204 L160,152', g.c, 1.2) + T.shell(133, 212, 14, Z.shade(g.c, -0.12), -10) + T.shell(167, 212, 14, Z.shade(g.c, -0.12), 10) + T.pearls([[150, 214]], 3) },
  { id: 'scaletop', name: 'Scale bandeau', group: 'Mermaid tops', mermaid: true, c: '#0f9d6e', p: 'scales', pc: '#5fe0a8', draw: g => g.fab([T.torso({ top: 'strapless', ty: 202, sweet: true, hem: 238, e: 1.4 })]) + T.pearls([[116, 205], [124, 202], [132, 200], [140, 203], [146, 207], [154, 207], [160, 203], [168, 200], [176, 202], [184, 205]], 2.2) },
  { id: 'starfishtop', name: 'Starfish top', group: 'Mermaid tops', mermaid: true, c: '#ff8a1f', draw: g => g.fab([T.torso({ top: 'strapless', ty: 202, hem: 226, e: 1.6 })], { color: Z.shade(g.c, 0.45) }) + bothD(`<path d="${Z.star(134, 213, 15, 7)}" fill="${g.c}" stroke="${Z.outline(g.c)}" stroke-width="1.4" stroke-linejoin="round"/><g fill="${Z.shade(g.c, 0.5)}"><circle cx="134" cy="213" r="1.6"/><circle cx="134" cy="205" r="1"/><circle cx="141" cy="211" r="1"/><circle cx="127" cy="211" r="1"/></g>`) },
  { id: 'pearltop', name: 'Pearl top', group: 'Mermaid tops', mermaid: true, c: '#f6ecd9', draw: g => { let m = g.fab([T.torso({ top: 'halter', depth: 150, hem: 232, e: 1.6 })]); [0, 1].forEach(k => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Z.lerp(118 - k * 4, 182 + k * 4, t), 234 + k * 9 + Math.sin(t * Math.PI) * (10 + k * 8)]); } m += T.pearls(pts, 2.2); }); return m; } }
]);
})();
