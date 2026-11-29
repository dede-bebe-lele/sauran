// Холстта салынатын текстуралар: файлсыз, жылдам, стильге сай.
import * as THREE from 'three';

function canvas(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const once = (f) => { let v; return () => v || (v = f()); };

// Тісті жапырақ (5 бөлікті, үйеңкі тәрізді) — сұр реңкті, түсін материал береді
function leafPath(g, x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const lobe = 0.62 + 0.38 * Math.pow(Math.abs(Math.cos(t * 2.5)), 0.7);
    const teeth = 1 + 0.07 * Math.sin(t * 22);
    const r = s * lobe * teeth;
    const px = Math.sin(t) * r, py = -Math.cos(t) * r * 0.95;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.restore();
}
export const leafTexture = once(() => canvas(256, 256, (g, w, h) => {
  const r = rng(7); g.clearRect(0, 0, w, h);
  // ішкі қараңғы қабат, сосын жарық жапырақтар — көлем сезімі
  for (let pass = 0; pass < 3; pass++) {
    const n = [26, 30, 22][pass];
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 92 * (pass === 0 ? 0.8 : 1);
      const x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 16 + r() * 14;
      const base = [120, 175, 230][pass] + Math.floor(r() * 25);
      leafPath(g, x, y, s, r() * Math.PI * 2);
      const gr = g.createRadialGradient(x - s * .3, y - s * .4, 1, x, y, s * 1.1);
      gr.addColorStop(0, `rgb(${base + 20},${base + 20},${base + 20})`); gr.addColorStop(1, `rgb(${base - 40},${base - 40},${base - 40})`);
      g.fillStyle = gr; g.fill();
      g.strokeStyle = `rgba(60,60,60,${pass === 2 ? .25 : .15})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y + s * .3); g.lineTo(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .5); g.stroke();
    }
  }
}));

// Шөп: кескіндемелік дақтар, гүл нүктелері
export const grassTexture = once(() => {
  const tx = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7d9443'; g.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 900; i++) { // ірі дақтар
      const x = r() * w, y = r() * h, s = 20 + r() * 70; const k = r();
      g.fillStyle = k < .4 ? 'rgba(88,116,46,.18)' : k < .75 ? 'rgba(150,165,78,.16)' : 'rgba(176,160,82,.12)';
      g.beginPath(); g.ellipse(x, y, s, s * .7, r() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 14000; i++) { // шөп сызықтары
      const x = r() * w, y = r() * h, l = 4 + r() * 7; const k = r();
      g.strokeStyle = k < .5 ? 'rgba(70,98,38,.45)' : 'rgba(160,178,90,.35)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - l); g.stroke();
    }
    for (let i = 0; i < 260; i++) { // ұсақ гүлдер
      const x = r() * w, y = r() * h; g.fillStyle = ['#f3e7c4', '#e9b84a', '#d8613a'][Math.floor(r() * 3)];
      g.beginPath(); g.arc(x, y, 1.6 + r() * 1.4, 0, Math.PI * 2); g.fill();
    }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(5, 5); return tx;
});

// Соқпақ: жиегі жұмсақ, ұсақ тастар
export const pathTexture = once(() => {
  const tx = canvas(256, 1024, (g, w, h) => {
    const r = rng(21);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(206,182,136,0)'); gr.addColorStop(0.18, 'rgba(206,182,136,1)'); gr.addColorStop(0.82, 'rgba(206,182,136,1)'); gr.addColorStop(1, 'rgba(206,182,136,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const x = 40 + r() * (w - 80), y = r() * h; g.fillStyle = r() < .5 ? 'rgba(150,120,84,.35)' : 'rgba(235,220,190,.45)'; g.beginPath(); g.arc(x, y, 1 + r() * 2.4, 0, Math.PI * 2); g.fill(); }
  });
  tx.wrapS = THREE.ClampToEdgeWrapping; tx.wrapT = THREE.RepeatWrapping; return tx;
});

// Тас төсеме (алаң)
export const cobbleTexture = once(() => {
  const tx = canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5e4d3e'; g.fillRect(0, 0, w, h);
    const r = rng(3);
    for (let ring = 0; ring < 18; ring++) {
      const rad = 30 + ring * 27, n = Math.floor(rad * 0.3);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ring * 0.3, x = 512 + Math.cos(a) * rad, y = 512 + Math.sin(a) * rad;
        const c = 150 + Math.floor(r() * 45);
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = `rgb(${c},${c - 12},${c - 26})`; g.beginPath(); g.roundRect(-11, -10, 22, 20, 6); g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(-9, -9, 16, 7, 4); g.fill();
        g.restore();
      }
    }
  });
  return tx;
});

// Қайың діңі
export const birchTexture = once(() => {
  const tx = canvas(64, 256, (g, w, h) => {
    g.fillStyle = '#efeae0'; g.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(40,35,30,' + (0.5 + r() * 0.4) + ')'; g.fillRect(r() * w * .7, r() * h, 6 + r() * 26, 1 + r() * 4); }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx;
});

// Киіз: жұмсақ дақты ақ
export const feltTexture = once(() => {
  const tx = canvas(512, 256, (g, w, h) => {
    g.fillStyle = '#efe6d2'; g.fillRect(0, 0, w, h); const r = rng(8);
    for (let i = 0; i < 3000; i++) { g.fillStyle = r() < .5 ? 'rgba(180,165,135,.10)' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx;
});

// Киіз үй ою-өрнегі: «қошқар мүйіз» жолағы
export const ornamentTexture = once(() => {
  const tx = canvas(512, 64, (g, w, h) => {
    g.fillStyle = '#a3262a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2d27a'; g.lineWidth = 5; g.lineCap = 'round';
    for (let x = 0; x < w; x += 64) {
      g.beginPath(); g.moveTo(x + 32, 56); g.lineTo(x + 32, 30);
      g.bezierCurveTo(x + 32, 10, x + 8, 10, x + 10, 28); g.bezierCurveTo(x + 12, 38, x + 22, 36, x + 22, 28);
      g.moveTo(x + 32, 30); g.bezierCurveTo(x + 32, 10, x + 56, 10, x + 54, 28); g.bezierCurveTo(x + 52, 38, x + 42, 36, x + 42, 28);
      g.stroke();
    }
    g.fillStyle = '#1f3a6b'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
  });
  tx.wrapS = THREE.RepeatWrapping; return tx;
});

export const wallpaperTexture = once(() => {
  const tx = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#c9b48f'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(120,85,50,.25)'; g.lineWidth = 3;
    for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) {
      g.beginPath(); g.moveTo(x + 32, y + 10); g.quadraticCurveTo(x + 50, y + 32, x + 32, y + 54); g.quadraticCurveTo(x + 14, y + 32, x + 32, y + 10); g.stroke();
    }
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(4, 2); return tx;
});

export const woodTexture = once(() => {
  const tx = canvas(512, 512, (g, w, h) => {
    g.fillStyle = '#8a5a34'; g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 160; i++) { const y = r() * h; g.strokeStyle = `rgba(${60 + r() * 40},${35 + r() * 20},20,${0.15 + r() * 0.2})`; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.02 + i) * 4); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 2, h);
  });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx;
});

export function signTexture(text, sub, arabic) {
  return canvas(512, 200, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8a5a32'); gr.addColorStop(1, '#6a4224');
    g.fillStyle = gr; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 18); g.fill();
    g.strokeStyle = 'rgba(40,22,10,.5)'; g.lineWidth = 6; g.stroke();
    const r = rng(text.length); g.strokeStyle = 'rgba(40,22,10,.18)'; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const y = 20 + r() * (h - 40); g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y + (r() - .5) * 6); g.stroke(); }
    g.fillStyle = '#f7e9c8'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (arabic) { g.font = '52px "Geeza Pro", "Damascus", serif'; g.fillText(arabic, w / 2, 58); }
    g.font = `bold ${arabic ? 52 : 64}px "PT Serif", Georgia, serif`; g.fillText(text, w / 2, arabic ? 120 : (sub ? 80 : 100));
    if (sub) { g.font = '30px "PT Serif", Georgia, serif'; g.fillStyle = '#ecd6a6'; g.fillText(sub, w / 2, arabic ? 168 : 140); }
  });
}
