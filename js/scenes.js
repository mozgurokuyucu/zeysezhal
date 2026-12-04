/* zeysezhal — backdrops, drawn in a 600 x 720 box; the doll stands centred with feet near y 695 */
(() => {
'use strict';
const Z = window.Z;
const grad = (id, a, b, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const dots = (seed, n, x0, y0, w, h, r, c, op = 1) => { const R = Z.rng(seed); let m = ''; for (let i = 0; i < n; i++) m += `<circle cx="${(x0 + R() * w).toFixed(0)}" cy="${(y0 + R() * h).toFixed(0)}" r="${(r * (0.5 + R())).toFixed(1)}" fill="${c}" opacity="${op}"/>`; return m; };
const flower = (x, y, r, c) => [0, 72, 144, 216, 288].map(a => `<circle cx="${(x + Math.cos(a * Math.PI / 180) * r).toFixed(1)}" cy="${(y + Math.sin(a * Math.PI / 180) * r).toFixed(1)}" r="${r * 0.85}" fill="${c}"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.6}" fill="#ffd23f"/>`;

Z.SCENES = [
  {
    id: 'boutique', name: 'Boutique', draw: id => `<defs>${grad(id + 'w', '#ffc2dc', '#ff9cc8')}${grad(id + 'f', '#e9a77e', '#c97e57')}<pattern id="${id}s" patternUnits="userSpaceOnUse" width="40" height="40"><rect width="20" height="40" fill="#fff" opacity=".16"/></pattern></defs>
<rect width="600" height="720" fill="url(#${id}w)"/><rect width="600" height="600" fill="url(#${id}s)"/>
<path d="M210,600 L210,170 Q300,70 390,170 L390,600Z" fill="#fff4f9" stroke="#e0b84f" stroke-width="10"/><path d="M226,600 L226,178 Q300,96 374,178 L374,600Z" fill="#dff3ff" opacity=".7"/><path d="M250,250 L300,180 M260,300 L340,190" stroke="#fff" stroke-width="10" opacity=".7"/>
<g stroke="#b8860b" stroke-width="6"><path d="M20,140 L180,140 M40,140 L40,600 M160,140 L160,600"/><path d="M420,140 L580,140 M440,140 L440,600 M560,140 L560,600"/></g>
${[[50, '#ff3d9a'], [80, '#fff27a'], [110, '#8fd3ff'], [140, '#c9b3ff'], [450, '#2fbf71'], [480, '#ff6f61'], [510, '#ffffff'], [540, '#22202a']].map(([x, c]) => `<path d="M${x},140 q0,-12 8,-12" stroke="#888" stroke-width="2" fill="none"/><path d="M${x - 14},${156} L${x},146 L${x + 14},156 L${x + 12},${248} L${x - 12},${248}Z" fill="${c}" stroke="#0002" stroke-width="2"/>`).join('')}
<rect y="600" width="600" height="120" fill="url(#${id}f)"/><path d="M0,600 L600,600" stroke="#fff" stroke-width="6" opacity=".4"/><ellipse cx="300" cy="690" rx="200" ry="26" fill="#ff5aa8" opacity=".55"/><ellipse cx="300" cy="690" rx="170" ry="18" fill="#ff8cc6" opacity=".6"/>`
  },
  {
    id: 'bedroom', name: 'Bedroom', draw: id => `<defs>${grad(id + 'w', '#d8c8ff', '#bfa8f5')}${grad(id + 'k', '#7fc8ff', '#c9ecff')}</defs>
<rect width="600" height="720" fill="url(#${id}w)"/>${dots(4, 40, 0, 0, 600, 560, 3, '#fff', .5)}
<rect x="380" y="110" width="170" height="200" rx="80" fill="url(#${id}k)" stroke="#fff" stroke-width="12"/><path d="M465,110 L465,310 M380,210 L550,210" stroke="#fff" stroke-width="8"/><circle cx="420" cy="160" r="16" fill="#fff8c8"/>
<path d="M30,470 L230,470 L230,600 L30,600Z" fill="#ff8cc6"/><rect x="20" y="420" width="40" height="190" rx="10" fill="#fff"/><path d="M40,470 Q130,440 230,470 L230,520 L40,520Z" fill="#fff"/><path d="${Z.heart(110, 470, 22)}" fill="#ff3d9a"/>
<path d="M500,600 L500,470 M480,470 L520,470 L510,420 L490,420Z" stroke="#e0b84f" stroke-width="6" fill="#fff27a"/>
<rect y="600" width="600" height="120" fill="#f3d9c4"/><path d="M0,600 L600,600" stroke="#fff" stroke-width="5"/><ellipse cx="300" cy="690" rx="190" ry="24" fill="#9ff0d8"/>`
  },
  {
    id: 'beach', name: 'Beach', draw: id => `<defs>${grad(id + 's', '#5ec8ff', '#c6f0ff')}${grad(id + 'o', '#13a8c8', '#5fd6e5')}</defs>
<rect width="600" height="720" fill="url(#${id}s)"/><circle cx="470" cy="120" r="50" fill="#ffe14d"/><circle cx="470" cy="120" r="70" fill="#ffe14d" opacity=".25"/>
<path d="M60,120 q20,-16 40,0 q20,-16 40,0 M240,80 q14,-12 28,0 q14,-12 28,0" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
<rect y="420" width="600" height="160" fill="url(#${id}o)"/><path d="M0,450 q30,-10 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>
<path d="M0,560 Q300,520 600,560 L600,720 L0,720Z" fill="#ffe0a8"/><path d="M0,570 Q300,536 600,570" stroke="#fff" stroke-width="8" fill="none" opacity=".7"/>
<path d="M70,640 Q60,450 110,330" stroke="#8a5a3b" stroke-width="16" fill="none"/><g fill="#2fbf71"><path d="M110,330 Q40,300 10,360 Q60,320 110,330Z"/><path d="M110,330 Q160,280 230,320 Q160,310 110,330Z"/><path d="M110,330 Q90,250 30,250 Q90,280 110,330Z"/><path d="M110,330 Q170,240 200,250 Q140,270 110,330Z"/></g>
${dots(9, 12, 380, 600, 200, 100, 4, '#f3c88a')}<path d="M460,640 l20,-30 l20,30z" fill="#ff6f61"/>`
  },
  {
    id: 'city', name: 'City lights', draw: id => {
      const R = Z.rng(21); let b = '';
      for (let x = -10; x < 610; x += 58) { const h = 220 + R() * 260, w = 50; b += `<rect x="${x}" y="${600 - h}" width="${w}" height="${h}" fill="${R() > 0.5 ? '#3b2a6e' : '#4a3a86'}"/>`; for (let y = 620 - h; y < 590; y += 26) for (let k = 0; k < 3; k++) if (R() > 0.35) b += `<rect x="${x + 7 + k * 14}" y="${y}" width="8" height="12" fill="#ffd86b" opacity="${(0.5 + R() * 0.5).toFixed(2)}"/>`; }
      return `<defs>${grad(id + 's', '#ff7eb6', '#ffb36b')}</defs><rect width="600" height="720" fill="url(#${id}s)"/><circle cx="120" cy="120" r="40" fill="#fff4d6" opacity=".9"/>${b}<rect y="600" width="600" height="120" fill="#7a6a8a"/><rect y="600" width="600" height="14" fill="#a99ab8"/><path d="M0,680 L600,680" stroke="#fff" stroke-width="5" stroke-dasharray="40 30" opacity=".5"/>`;
    }
  },
  {
    id: 'garden', name: 'Garden', draw: id => `<defs>${grad(id + 's', '#9fe2ff', '#e6fbff')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
<path d="M0,400 Q60,330 120,380 Q180,320 250,370 Q320,310 380,370 Q450,320 510,375 Q560,330 600,370 L600,600 L0,600Z" fill="#3fa85a"/><path d="M0,460 Q80,410 160,450 Q240,400 320,450 Q400,410 480,450 Q540,420 600,450 L600,600 L0,600Z" fill="#5fc46a"/>
${(() => { const R = Z.rng(3); let m = ''; for (let i = 0; i < 40; i++) m += flower(R() * 600, 430 + R() * 150, 5 + R() * 5, ['#ff8cc6', '#ffffff', '#fff27a', '#c9b3ff', '#ff6f61'][i % 5]); return m; })()}
<rect y="600" width="600" height="120" fill="#7ad67a"/><path d="M200,720 Q260,640 300,620 Q340,640 400,720Z" fill="#e8d3a8"/>
<g fill="#ff8cc6"><path d="M90,180 q-16,-14 -4,-22 q8,-4 10,12 q2,-16 10,-12 q12,8 -4,22z"/></g><g fill="#ffe14d"><path d="M500,220 q-12,-10 -3,-16 q6,-3 8,9 q1,-12 8,-9 q9,6 -3,16z"/></g>`
  },
  {
    id: 'runway', name: 'Runway', draw: id => `<defs>${grad(id + 'b', '#2a1440', '#4a1d5e')}<linearGradient id="${id}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<rect width="600" height="720" fill="url(#${id}b)"/><path d="M120,0 L40,640 L240,640Z" fill="url(#${id}l)"/><path d="M480,0 L360,640 L560,640Z" fill="url(#${id}l)"/><path d="M300,0 L200,640 L400,640Z" fill="url(#${id}l)" opacity=".7"/>
${dots(14, 50, 0, 0, 600, 520, 2.2, '#fff', .8)}<g fill="#ff3d9a">${[60, 150, 240, 330, 420, 510].map(x => `<circle cx="${x + 15}" cy="560" r="16"/>`).join('')}</g><g fill="#8a4fff">${[20, 110, 200, 290, 380, 470, 560].map(x => `<circle cx="${x + 10}" cy="580" r="18"/>`).join('')}</g>
<path d="M200,600 L400,600 L480,720 L120,720Z" fill="#ff5aa8"/><path d="M200,600 L400,600 L480,720 L120,720Z" fill="none" stroke="#ffe14d" stroke-width="4" stroke-dasharray="2 14"/>`
  },
  {
    id: 'night', name: 'Starry night', draw: id => `<defs>${grad(id + 's', '#0f1a4a', '#3a2a7a')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
${(() => { const R = Z.rng(8); let m = ''; for (let i = 0; i < 40; i++) m += `<path d="${Z.star(R() * 600, R() * 480, 3 + R() * 4, 1.2 + R())}" fill="#fff6c8" opacity="${(0.5 + R() * 0.5).toFixed(2)}"/>`; return m; })()}
<circle cx="460" cy="130" r="54" fill="#fff6c8"/><circle cx="482" cy="116" r="50" fill="#1c2560"/>
<path d="M0,560 Q150,470 300,540 Q450,480 600,540 L600,720 L0,720Z" fill="#2a3f7a"/><path d="M0,620 Q200,560 400,610 Q520,580 600,600 L600,720 L0,720Z" fill="#1d2d5e"/>`
  },
  {
    id: 'snow', name: 'Winter', draw: id => `<defs>${grad(id + 's', '#a8d8ff', '#eef8ff')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
${[[60, 520, 1], [150, 470, 1.3], [470, 480, 1.2], [550, 530, 0.9]].map(([x, y, s]) => `<path d="M${x},${y - 200 * s} L${x - 60 * s},${y} L${x + 60 * s},${y}Z" fill="#2f8f6a"/><path d="M${x},${y - 200 * s} L${x - 30 * s},${y - 120 * s} L${x + 30 * s},${y - 120 * s}Z" fill="#fff" opacity=".85"/>`).join('')}
<path d="M0,560 Q300,500 600,560 L600,720 L0,720Z" fill="#fff"/>${dots(31, 70, 0, 0, 600, 700, 3.2, '#fff', .9)}`
  },
  {
    id: 'party', name: 'Party', draw: id => `<defs>${grad(id + 's', '#ff5aa8', '#8a4fff')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
<path d="M0,40 Q150,110 300,40 Q450,110 600,40" stroke="#fff" stroke-width="3" fill="none"/>${[40, 100, 160, 220, 280, 340, 400, 460, 520].map((x, i) => `<path d="M${x},${50 + Math.sin(x / 95) * 30} l18,0 l-9,26z" fill="${['#ffe14d', '#13a8a8', '#fff', '#ff6f61'][i % 4]}"/>`).join('')}
<circle cx="300" cy="140" r="40" fill="#d9dbe8"/>${dots(2, 30, 266, 104, 68, 72, 4, '#fff', .8)}<path d="M300,60 L300,100" stroke="#fff" stroke-width="3"/>
${(() => { const R = Z.rng(12); let m = ''; for (let i = 0; i < 60; i++) m += `<rect x="${(R() * 600).toFixed(0)}" y="${(R() * 560).toFixed(0)}" width="6" height="12" rx="2" transform="rotate(${(R() * 180).toFixed(0)} ${(R() * 600).toFixed(0)} ${(R() * 560).toFixed(0)})" fill="${['#ffe14d', '#13a8a8', '#fff', '#ff6f61', '#9ff0d8'][i % 5]}"/>`; return m; })()}
${[[60, 300, '#ffe14d'], [110, 260, '#13a8a8'], [500, 280, '#fff'], [550, 320, '#ff6f61']].map(([x, y, c]) => `<path d="M${x},${y + 40} Q${x + 10},${y + 120} ${x},${y + 200}" stroke="#fff" stroke-width="1.5" fill="none"/><ellipse cx="${x}" cy="${y}" rx="28" ry="36" fill="${c}"/>`).join('')}
<rect y="600" width="600" height="120" fill="#3a1d5e"/><ellipse cx="300" cy="690" rx="220" ry="26" fill="#ffe14d" opacity=".25"/>`
  },
  {
    id: 'sunset', name: 'Rooftop sunset', draw: id => `<defs>${grad(id + 's', '#ff6f61', '#ffd27a')}</defs><rect width="600" height="720" fill="url(#${id}s)"/><circle cx="300" cy="420" r="110" fill="#fff0a8" opacity=".9"/>
<path d="M0,470 L40,470 L40,400 L90,400 L90,450 L140,450 L140,380 L200,380 L200,470 L400,470 L400,360 L450,360 L450,430 L520,430 L520,390 L600,390 L600,560 L0,560Z" fill="#8a3a6b" opacity=".85"/>
<path d="M0,120 Q300,190 600,120" stroke="#3a1d3e" stroke-width="2" fill="none"/>${Array.from({ length: 14 }, (_, i) => { const x = 20 + i * 42, y = 120 + Math.sin(i / 13 * Math.PI) * 35; return `<circle cx="${x}" cy="${y + 8}" r="6" fill="#fff6b8"/><circle cx="${x}" cy="${y + 8}" r="14" fill="#fff6b8" opacity=".25"/>`; }).join('')}
<rect y="560" width="600" height="160" fill="#c96a5a"/><path d="M0,560 L600,560" stroke="#3a1d3e" stroke-width="6"/>${[0, 60, 120, 480, 540, 600].map(x => `<path d="M${x},500 L${x},560" stroke="#3a1d3e" stroke-width="5"/>`).join('')}<path d="M0,500 L150,500 M450,500 L600,500" stroke="#3a1d3e" stroke-width="6"/>`
  },
  {
    id: 'sea', name: 'Under the sea', draw: id => `<defs>${grad(id + 's', '#1fb5d6', '#0d4f8a')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
<path d="M100,0 L40,500 L180,500Z M450,0 L380,500 L540,500Z" fill="#fff" opacity=".08"/>${(() => { const R = Z.rng(17); let m = ''; for (let i = 0; i < 26; i++) { const x = R() * 600, y = R() * 600, r = 3 + R() * 8; m += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".6"/>`; } return m; })()}
${[40, 90, 520, 570].map((x, i) => `<path d="M${x},720 Q${x - 30},620 ${x},540 Q${x + 30},460 ${x},380" stroke="${i % 2 ? '#2fbf71' : '#7ad67a'}" stroke-width="14" fill="none" stroke-linecap="round"/>`).join('')}
<path d="M0,620 Q300,580 600,620 L600,720 L0,720Z" fill="#ffd8a0"/><g fill="#ff6f61"><path d="M150,660 l10,-30 l10,30 M170,650 l14,-20"/></g><path d="M440,670 a16,16 0 1,1 32,0z" fill="#ff8cc6"/><g><path d="M470,200 q30,-20 60,0 q-30,20 -60,0z M530,200 l16,-12 l0,24z" fill="#ffe14d"/><circle cx="484" cy="198" r="2.4" fill="#222"/></g>`
  },
  {
    id: 'candy', name: 'Candy land', draw: id => `<defs>${grad(id + 's', '#ffd6ec', '#d6f5ff')}</defs><rect width="600" height="720" fill="url(#${id}s)"/>
${[[80, 140, 50], [300, 90, 40], [500, 160, 56]].map(([x, y, r]) => `<g fill="#fff"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r}" cy="${y + 10}" r="${r * 0.7}"/><circle cx="${x - r}" cy="${y + 10}" r="${r * 0.7}"/></g>`).join('')}
<path d="M0,520 Q150,420 300,500 Q450,420 600,500 L600,720 L0,720Z" fill="#ffb3d9"/><path d="M0,580 Q200,520 400,570 Q520,540 600,560 L600,720 L0,720Z" fill="#c9f0a0"/>
${[[70, 470, '#ff3d9a'], [530, 460, '#13a8a8']].map(([x, y, c]) => `<path d="M${x},${y} L${x},${y + 160}" stroke="#fff" stroke-width="8"/><circle cx="${x}" cy="${y}" r="40" fill="${c}"/><path d="M${x - 30},${y} a30,30 0 0,1 30,-30 a22,22 0 0,1 22,22 a14,14 0 0,1 -14,14 a6,6 0 0,1 -6,-6" stroke="#fff" stroke-width="6" fill="none"/>`).join('')}
${[[170, 610], [430, 620]].map(([x, y]) => `<path d="M${x - 20},${y} L${x + 20},${y} L${x},${y + 50}Z" fill="#e8b46a"/><circle cx="${x}" cy="${y - 6}" r="22" fill="#fff27a"/><circle cx="${x}" cy="${y - 24}" r="6" fill="#e3263b"/>`).join('')}`
  },
  { id: 'studio', name: 'Pink studio', draw: id => `<defs><radialGradient id="${id}g" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffc2dc"/></radialGradient></defs><rect width="600" height="720" fill="url(#${id}g)"/><ellipse cx="300" cy="690" rx="200" ry="24" fill="#ff8cc6" opacity=".35"/>` },
  { id: 'mint', name: 'Mint studio', draw: id => `<defs><radialGradient id="${id}g" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#a8ecd6"/></radialGradient></defs><rect width="600" height="720" fill="url(#${id}g)"/><ellipse cx="300" cy="690" rx="200" ry="24" fill="#13a8a8" opacity=".25"/>` }
];
Z.SCENE_BY = Object.fromEntries(Z.SCENES.map(s => [s.id, s]));
})();
