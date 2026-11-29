// Сауранға арналған холст-текстуралар: шикі кірпіш, күйдірілген кірпіш, кашин (тақтайша), топырақ қабаттары.
import * as THREE from 'three';

export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const cache = {};
function make(key, w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  if (cache[key]) return cache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return (cache[key] = t);
}
export function tiled(tex, rx, ry) { const t = tex.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t; }

// Шикі кірпіш/пахса сылағы: охра, жұмсақ дақтар, сызаттар
export const mudTex = () => make('mud', 512, 512, (g, w, h) => {
  g.fillStyle = '#c9a47a'; g.fillRect(0, 0, w, h); const r = rng(1);
  for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h, s = 6 + r() * 40; g.fillStyle = r() < .5 ? 'rgba(150,110,70,.10)' : 'rgba(235,205,160,.12)'; g.beginPath(); g.ellipse(x, y, s, s * .6, r() * 3, 0, 7); g.fill(); }
  for (let y = 0; y < h; y += 32) { g.strokeStyle = 'rgba(120,85,50,.10)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y + r() * 3); g.lineTo(w, y + r() * 3); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(90,60,35,.18)'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 30; y += r() * 20; g.lineTo(x, y); } g.stroke(); }
});

// Күйдірілген шаршы кірпіш (25×25×5 см) — қоғамдық ғимараттар
export const brickTex = () => make('brick', 512, 512, (g, w, h) => {
  g.fillStyle = '#d8c3a0'; g.fillRect(0, 0, w, h); const r = rng(2);
  const bw = 64, bh = 16;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) {
    const c = 175 + Math.floor(r() * 40); g.fillStyle = `rgb(${c},${c - 30},${c - 70})`;
    g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
  }
});

// Кашин тақтайша — 2004 жылғы олжалар бойынша (R04): глазурленген трапециялар (табаны 18, үсті 9 см) және алтыбұрыштар (10 см);
// түстері — көк, көгілдір, ақ, қоңыр, жасыл. Өрнек: ортада алтыбұрыш, айналасында 6 трапеция («гүл»), арасы — ақ ганч.
export const tileTex = () => make('tile', 512, 512, (g, w, h) => {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h);
  const r = rng(9); const R = 46; const dx = R * Math.sqrt(3), dy = R * 1.5;
  const COL = { dk: ['#1d4f8a', '#22579a', '#1a4880'], lt: ['#2f9fc0', '#38a9c6', '#2894b4'], wh: ['#f4efe2', '#ece4d0'], br: ['#7a4a2a', '#8a5532'], gr: ['#3f8a5a', '#4a9663'] };
  const pick = (a) => a[Math.floor(r() * a.length)];
  const poly = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  for (let row = -1; row < h / dy + 1; row++) for (let col = -1; col < w / dx + 1; col++) {
    const cx = col * dx + (row % 2 ? dx / 2 : 0), cy = row * dy; const ri = R * 0.48, gap = 3;
    const hex = (rad) => Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 6 + (k * Math.PI) / 3; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; });
    const O = hex(R - gap), I = hex(ri + gap);
    for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; const accent = r() < 0.08 ? pick(r() < 0.5 ? COL.br : COL.gr) : pick(k % 2 ? COL.dk : COL.lt); poly([O[k], O[k2], I[k2], I[k]].map(([x, y], q) => { const mx = (O[k][0] + O[k2][0] + I[k][0] + I[k2][0]) / 4, my = (O[k][1] + O[k2][1] + I[k][1] + I[k2][1]) / 4; return [x + (mx - x) * 0.08, y + (my - y) * 0.08]; }), accent); }
    poly(hex(ri), r() < 0.7 ? pick(COL.wh) : pick(COL.lt));
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(cx - ri * 0.3, cy - ri * 0.35, ri * 0.25, 0, 7); g.fill(); // глазурь жылтыры
  }
}, { repeat: [1, 1] });

// Эпиграфикалық белдеу (жазуға ұқсас, бірақ мағынасыз — тек өрнек ретінде)
export const bandTex = () => make('band', 1024, 128, (g, w, h) => {
  g.fillStyle = '#163f72'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#f2ead0'; g.lineWidth = 7; g.lineCap = 'round'; const r = rng(4);
  for (let x = 20; x < w; x += 26) { const t = 30 + r() * 60; g.beginPath(); g.moveTo(x, h - 28); g.lineTo(x, h - 28 - t); if (r() < .4) { g.moveTo(x, h - 28); g.quadraticCurveTo(x + 14, h - 14, x + 26, h - 28); } g.stroke(); }
  g.fillStyle = '#2aa7b8'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
});

// Шаң басқан топырақ (қала ішіндегі жер)
export const groundTex = () => make('ground', 1024, 1024, (g, w, h) => {
  g.fillStyle = '#cdb38a'; g.fillRect(0, 0, w, h); const r = rng(5);
  for (let i = 0; i < 1600; i++) { const x = r() * w, y = r() * h, s = 10 + r() * 60; g.fillStyle = r() < .5 ? 'rgba(160,125,85,.10)' : 'rgba(240,220,180,.12)'; g.beginPath(); g.ellipse(x, y, s, s * .7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < .5 ? 'rgba(110,85,60,.35)' : 'rgba(245,235,210,.4)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
}, { repeat: [8, 8] });

// Дала шөбі (қала сыртында): қуаң, сарғыш-жасыл
export const steppeTex = () => make('steppe', 1024, 1024, (g, w, h) => {
  g.fillStyle = '#b7ad6c'; g.fillRect(0, 0, w, h); const r = rng(6);
  for (let i = 0; i < 1200; i++) { const x = r() * w, y = r() * h, s = 15 + r() * 70; g.fillStyle = r() < .5 ? 'rgba(130,140,70,.14)' : 'rgba(210,190,120,.14)'; g.beginPath(); g.ellipse(x, y, s, s * .7, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 12000; i++) { const x = r() * w, y = r() * h, l = 3 + r() * 6; g.strokeStyle = r() < .5 ? 'rgba(110,120,55,.4)' : 'rgba(220,200,130,.35)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - l); g.stroke(); }
}, { repeat: [10, 10] });

// Диорама негізі: мәдени қабаттардың кесіндісі
export const strataTex = () => make('strata', 256, 512, (g, w, h) => {
  const layers = [['#b9a07a', 40], ['#8c6a47', 70], ['#a88a62', 50], ['#6f5238', 80], ['#9b7b56', 60], ['#5c4430', 110], ['#7a6046', 102]];
  let y = 0; const r = rng(7);
  for (const [c, hh] of layers) { g.fillStyle = c; g.fillRect(0, y, w, hh); for (let i = 0; i < 120; i++) { g.fillStyle = r() < .5 ? 'rgba(255,240,210,.12)' : 'rgba(40,25,15,.15)'; g.fillRect(r() * w, y + r() * hh, 2 + r() * 6, 1 + r() * 2); } y += hh; }
  // керамика сынықтары мен күл қабаты
  for (let i = 0; i < 30; i++) { g.fillStyle = r() < .5 ? '#c45a35' : '#2b8c9a'; g.fillRect(r() * w, 60 + r() * 380, 6 + r() * 8, 2 + r() * 3); }
}, { repeat: [12, 1] });

// Ағаш (есік)
export const woodTex = () => make('wood', 256, 512, (g, w, h) => {
  g.fillStyle = '#7a4a28'; g.fillRect(0, 0, w, h); const r = rng(8);
  for (let i = 0; i < 90; i++) { const x = r() * w; g.strokeStyle = `rgba(40,20,10,${.1 + r() * .2})`; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 8, h * .3, x - 8, h * .6, x + 4, h); g.stroke(); }
  g.strokeStyle = 'rgba(30,15,5,.5)'; g.lineWidth = 6; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = '#3a2a1c'; for (let y = 60; y < h; y += 120) for (let x = 20; x < w; x += 40) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
});

// Жапырақ шоғы (тісті) — ағаштар үшін
function leafPath(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i <= 60; i++) { const t = (i / 60) * Math.PI * 2; const r = s * (0.62 + 0.38 * Math.pow(Math.abs(Math.cos(t * 2.5)), 0.7)) * (1 + 0.07 * Math.sin(t * 22)); const px = Math.sin(t) * r, py = -Math.cos(t) * r * 0.95; i ? g.lineTo(px, py) : g.moveTo(px, py); }
  g.closePath(); g.restore();
}
export const leafTex = () => make('leaf', 256, 256, (g, w, h) => {
  const r = rng(7); g.clearRect(0, 0, w, h);
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < [26, 30, 22][pass]; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 92 * (pass === 0 ? .8 : 1), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 16 + r() * 14;
    const base = [120, 175, 230][pass] + Math.floor(r() * 25);
    leafPath(g, x, y, s, r() * 6.28);
    const gr = g.createRadialGradient(x - s * .3, y - s * .4, 1, x, y, s * 1.1); gr.addColorStop(0, `rgb(${base + 20},${base + 20},${base + 20})`); gr.addColorStop(1, `rgb(${base - 40},${base - 40},${base - 40})`);
    g.fillStyle = gr; g.fill();
  }
}, { srgb: true });

// Жеке жапырақ (құлап жатқан) — шынайы пішін
export const singleLeafTex = () => make('leaf1', 64, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h); leafPath(g, 32, 34, 26, 0);
  const gr = g.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#bdbdbd'); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(80,60,40,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 60); g.lineTo(32, 12); g.stroke();
});

// Кейіпкердің беті: салынған көз, қызарған бет — канваста
export function faceTexture(blink = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 256);
  const eye = (x) => {
    const hh = 34 * (1 - blink) + 3;
    g.fillStyle = '#2a1d16'; g.beginPath(); g.ellipse(x, 118, 22, hh, 0, 0, 7); g.fill();
    if (blink < .6) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + 8, 104, 7, 9 * (1 - blink), 0, 0, 7); g.fill(); g.beginPath(); g.arc(x - 8, 132, 3.5, 0, 7); g.fill(); }
  };
  eye(176); eye(336);
  for (const x of [120, 392]) { const gr = g.createRadialGradient(x, 170, 2, x, 170, 46); gr.addColorStop(0, 'rgba(240,120,110,.65)'); gr.addColorStop(1, 'rgba(240,120,110,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, 170, 50, 34, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#6b3428'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.arc(256, 160, 18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// Шикі кірпіш қалауы (40×8 см) + саз сылақ дақтары — трипланар үшін (512px = 3,2 м)
const mudBrickTexOld = () => make('mudbrick', 512, 512, (g, w, h) => {
  g.fillStyle = '#a88d6d'; g.fillRect(0, 0, w, h); const r = rng(31);
  const bw = 51, bh = 12;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) {
    const c = 186 + Math.floor(r() * 26); g.fillStyle = `rgb(${c},${c - 24},${c - 56})`;
    g.beginPath(); g.roundRect(x + 1.5, y + 1.5, bw - 3, bh - 3, 2); g.fill();
    if (r() < .3) { g.fillStyle = 'rgba(90,60,35,.18)'; g.fillRect(x + 4 + r() * 30, y + 3, 10 + r() * 14, 4); }
  }
  // саз сылақ: үлкен жұмсақ дақтар
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 40 + r() * 90; const gr = g.createRadialGradient(x, y, 2, x, y, s); gr.addColorStop(0, 'rgba(206,186,156,.8)'); gr.addColorStop(1, 'rgba(206,186,156,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  for (let i = 0; i < 1800; i++) { g.fillStyle = r() < .5 ? 'rgba(80,55,30,.25)' : 'rgba(255,240,215,.25)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
});
// Күйдірілген шаршы кірпіш (25×25×5 см) — бүйір беті 25×5, 512px = 2 м
const bakedBrickTexOld = () => make('baked', 512, 512, (g, w, h) => {
  g.fillStyle = '#cfc0a2'; g.fillRect(0, 0, w, h); const r = rng(32);
  const bw = 64, bh = 16;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) {
    const c = 196 + Math.floor(r() * 34), tint = r(); g.fillStyle = `rgb(${c},${c - 44 - tint * 14},${c - 92 - tint * 20})`;
    g.beginPath(); g.roundRect(x + 2, y + 2, bw - 4, bh - 4, 2); g.fill();
    g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(x + 3, y + 3, bw - 8, 3);
    g.fillStyle = 'rgba(60,35,20,.16)'; g.fillRect(x + 3, y + bh - 6, bw - 8, 2);
  }
});
// Кірпіш төсеме (алаң): 25×25 см шаршы, 512px = 2 м
const pavingTexOld = () => make('paving', 512, 512, (g, w, h) => {
  g.fillStyle = '#b9a07a'; g.fillRect(0, 0, w, h); const r = rng(33); const b = 64;
  for (let y = 0; y < h; y += b) for (let x = 0; x < w; x += b) { const c = 186 + Math.floor(r() * 36); g.fillStyle = `rgb(${c},${c - 40},${c - 86})`; g.beginPath(); g.roundRect(x + 3, y + 3, b - 6, b - 6, 5); g.fill(); if (r() < .15) { g.strokeStyle = 'rgba(70,45,25,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 8 + r() * 20, y + 6); g.lineTo(x + 20 + r() * 30, y + b - 8); g.stroke(); } }
  for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(90,70,40,.2)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
});
// Өзен тасы (қақпа өткелі)
const cobbleTex2Old = () => make('cobble2', 512, 512, (g, w, h) => {
  g.fillStyle = '#7d6a55'; g.fillRect(0, 0, w, h); const r = rng(34);
  for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * h, s = 9 + r() * 12, c = 150 + Math.floor(r() * 60); const gr = g.createRadialGradient(x - s * .3, y - s * .3, 1, x, y, s); gr.addColorStop(0, `rgb(${c + 30},${c + 22},${c + 10})`); gr.addColorStop(1, `rgb(${c - 40},${c - 46},${c - 56})`); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, s, s * .75, r() * 3, 0, 7); g.fill(); }
});
// Тапталған жер (көше): кесек, ұсақ тас, із
const earthTexOld = () => make('earth', 1024, 1024, (g, w, h) => {
  g.fillStyle = '#c8ac80'; g.fillRect(0, 0, w, h); const r = rng(35);
  for (let i = 0; i < 1400; i++) { const x = r() * w, y = r() * h, s = 8 + r() * 46; g.fillStyle = r() < .5 ? 'rgba(150,115,75,.13)' : 'rgba(236,214,170,.16)'; g.beginPath(); g.ellipse(x, y, s, s * .6, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 3.2, c = 120 + Math.floor(r() * 90); g.fillStyle = `rgba(${c},${c - 12},${c - 30},.75)`; g.beginPath(); g.ellipse(x, y, s, s * .8, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 10; i++) { const x = r() * w; g.strokeStyle = 'rgba(120,90,60,.12)'; g.lineWidth = 10; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 40, h * .3, x - 40, h * .7, x + 10, h); g.stroke(); }
}, { repeat: [1, 1] });
// Су толқыны (normal map)
export const rippleTex = () => { const t = make('ripple', 256, 256, (g, w, h) => {
  const img = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = Math.sin(x * 0.09 + Math.sin(y * 0.05) * 2) * 0.5 + Math.sin((x + y) * 0.13) * 0.3; const ny = Math.cos(y * 0.08 + Math.sin(x * 0.04) * 2) * 0.5 + Math.cos((x - y) * 0.11) * 0.3; const i = (y * w + x) * 4; img.data[i] = 128 + nx * 60; img.data[i + 1] = 128 + ny * 60; img.data[i + 2] = 255; img.data[i + 3] = 255; } g.putImageData(img, 0, 0);
}, { srgb: false }); return t; };

// ================= «Қолмен салынған» (painterly) нұсқалар — уютты ойындар стилінде =================
// Әр элемент шетке жақын болса, қарсы жақта да салынады → тігіссіз қайталанады.
function wrapped(w, h, x, y, s, fn) { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const X = x + dx, Y = y + dy; if (X + s < 0 || X - s > w || Y + s < 0 || Y - s > h) continue; fn(X, Y); } }
function blob(g, x, y, s, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
// жұмсақ көлемді тас/кірпіш: жоғарғы жиегі ашық, асты күңгірт, шеті дөңгелек
function soft(g, x, y, w, h, rad, rgb, k = 1) {
  const [R, G, B] = rgb; const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, `rgb(${Math.min(255, R + 26 * k)},${Math.min(255, G + 24 * k)},${Math.min(255, B + 20 * k)})`); gr.addColorStop(0.55, `rgb(${R},${G},${B})`); gr.addColorStop(1, `rgb(${R - 30 * k},${G - 32 * k},${B - 30 * k})`);
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill();
  g.strokeStyle = `rgba(255,248,230,${0.35 * k})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + rad, y + 1.2); g.lineTo(x + w - rad, y + 1.2); g.stroke();
}
export const earthTex = () => make('earthP', 1024, 1024, (g, w, h) => {
  g.fillStyle = '#d4b88e'; g.fillRect(0, 0, w, h); const r = rng(135);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, s = 80 + r() * 180; wrapped(w, h, x, y, s, (X, Y) => blob(g, X, Y, s, r() < 0.5 ? 'rgba(196,156,112,A)' : 'rgba(240,222,186,A)', 0.2)); }
  // сирек, жұмсақ, жылы түсті малтатастар (мультяшный)
  for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * h, s = 2.2 + r() * 3.2, c = 196 + Math.floor(r() * 30); wrapped(w, h, x, y, s + 3, (X, Y) => {
    g.fillStyle = 'rgba(140,100,60,.16)'; g.beginPath(); g.ellipse(X + 0.8, Y + 1.2, s, s * 0.7, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(X - s * 0.3, Y - s * 0.35, 0.5, X, Y, s); gr.addColorStop(0, `rgb(${c + 30},${c + 22},${c + 6})`); gr.addColorStop(1, `rgb(${c - 22},${c - 34},${c - 52})`); g.fillStyle = gr; g.beginPath(); g.ellipse(X, Y, s, s * 0.72, r() * 3, 0, 7); g.fill(); }); }
  for (let i = 0; i < 700; i++) { g.fillStyle = r() < 0.5 ? 'rgba(150,115,75,.12)' : 'rgba(250,236,205,.16)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
}, { repeat: [1, 1] });
export const mudBrickTex = () => make('mudbrickP', 512, 512, (g, w, h) => {
  g.fillStyle = '#9c8061'; g.fillRect(0, 0, w, h); const r = rng(131); const bw = 51.2, bh = 12.8;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) { const c = 196 + Math.floor(r() * 22); soft(g, x + 1.4, y + 1.4, bw - 2.8, bh - 2.8, 3, [c, c - 26, c - 60], 0.8); }
  // саз сылақ: жұмсақ үлкен дақтар (кірпіштің бір бөлігін жабады)
  for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, s = 50 + r() * 90; wrapped(w, h, x, y, s, (X, Y) => blob(g, X, Y, s, 'rgba(214,192,160,A)', 0.75)); }
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < .5 ? 'rgba(90,65,40,.18)' : 'rgba(255,245,220,.2)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
});
export const bakedBrickTex = () => make('bakedP', 512, 512, (g, w, h) => {
  g.fillStyle = '#a8977a'; g.fillRect(0, 0, w, h); const r = rng(132); const bw = 64, bh = 16;
  for (let y = 0, row = 0; y < h; y += bh, row++) for (let x = (row % 2) * bw / 2 - bw; x < w; x += bw) { const c = 206 + Math.floor(r() * 26); soft(g, x + 1.6, y + 1.6, bw - 3.2, bh - 3.2, 3.5, [c, c - 30, c - 64]); }
  for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, s = 40 + r() * 70; wrapped(w, h, x, y, s, (X, Y) => blob(g, X, Y, s, 'rgba(120,90,60,A)', 0.12)); }
});
export const pavingTex = () => make('pavingP', 512, 512, (g, w, h) => {
  // тозған күйдірілген кірпіш төсеме (S16): буын жіңішке, түсі кірпішке жақын; кірпіш реңкі әртүрлі, шаң дақтары үлкен
  g.fillStyle = '#b39572'; g.fillRect(0, 0, w, h); const r = rng(133); const b = 64;
  for (let y = 0; y < h; y += b) for (let x = 0; x < w; x += b) { const c = 186 + Math.floor(r() * 44); const k = r() < 0.06 ? 0.82 : 1; soft(g, x + 1.5, y + 1.5, b - 3, b - 3, 9, [Math.round(c * k), Math.round((c - 30) * k), Math.round((c - 66) * k)]); }
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, s = 60 + r() * 120; wrapped(w, h, x, y, s, (X, Y) => blob(g, X, Y, s, r() < 0.5 ? 'rgba(214,190,150,A)' : 'rgba(120,92,62,A)', 0.22)); }
});
export const cobbleTex2 = () => make('cobbleP', 512, 512, (g, w, h) => {
  g.fillStyle = '#6e5e4c'; g.fillRect(0, 0, w, h); const r = rng(134);
  for (let y = 0, row = 0; y < h - 1; y += 25.6, row++) for (let x = (row % 2) * 14.22 - 28.44; x < w; x += 28.44) { const s = 11 + r() * 2.5, c = 160 + Math.floor(r() * 50), X = x + (r() - .5) * 4, Y = y + 12.8 + (r() - .5) * 3;
    g.fillStyle = 'rgba(40,30,20,.35)'; g.beginPath(); g.ellipse(X + 1.5, Y + 2, s, s * 0.8, 0, 0, 7); g.fill();
    const gr = g.createRadialGradient(X - s * .35, Y - s * .4, 1, X, Y, s); gr.addColorStop(0, `rgb(${c + 50},${c + 44},${c + 34})`); gr.addColorStop(1, `rgb(${c - 26},${c - 32},${c - 42})`); g.fillStyle = gr; g.beginPath(); g.ellipse(X, Y, s, s * 0.8, 0, 0, 7); g.fill(); }
});
