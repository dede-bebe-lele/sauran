// Ыдыс-аяқ: тегіс (сплайн) профильді, қалыңдығы бар, мультяшный боялған. Хұм (сырсыз), құмыра, ақ фонда көк өрнекті тостаған (XVI ғ.).
import * as THREE from 'three';

export function smoothLathe(pts, seg = 48, n = 40) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  const P = c.getSpacedPoints(n).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  const g = new THREE.LatheGeometry(P, seg); g.computeVertexNormals(); return g;
}
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// Профильдер (x — радиус, y — биіктік). Сыртқы бет → ерін → ішкі бет: қалың, тұтас ыдыс.
export const KHUM = smoothLathe([[0, 0], [0.16, 0.01], [0.3, 0.2], [0.37, 0.48], [0.33, 0.74], [0.2, 0.9], [0.16, 0.96], [0.2, 1.02], [0.17, 1.04], [0.13, 0.98], [0.1, 0.9], [0, 0.88]]);
export const JUG = smoothLathe([[0, 0], [0.07, 0], [0.12, 0.08], [0.13, 0.18], [0.09, 0.28], [0.05, 0.34], [0.045, 0.4], [0.065, 0.44], [0.05, 0.45], [0.03, 0.41], [0, 0.4]], 36, 30);
export const BOWL = smoothLathe([[0, 0], [0.05, 0], [0.06, 0.012], [0.1, 0.04], [0.14, 0.085], [0.138, 0.097], [0.126, 0.09], [0.088, 0.05], [0.04, 0.03], [0, 0.028]], 40, 30);

let M;
export function potMats() {
  if (M) return M;
  const terr = tex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9a4f2c'); gr.addColorStop(0.5, '#c8774a'); gr.addColorStop(1, '#a85a34'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,40,20,.55)'; g.lineWidth = 3; for (const y of [0.32, 0.36]) { g.beginPath(); for (let x = 0; x <= w; x += 4) g.lineTo(x, h * (1 - y) + Math.sin(x / w * Math.PI * 12) * 4); g.stroke(); }
    g.strokeStyle = 'rgba(255,220,190,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.2); g.lineTo(w, h * 0.2); g.stroke();
  });
  const bw = tex(512, 256, (g, w, h) => {
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b5fb8'; g.strokeStyle = '#2b5fb8';
    // v: 0 — түбі (ішкі ортасы), 1 — ішкі түбі; ерін ~0.5 тұсында
    g.lineWidth = 6; for (const y of [0.44, 0.56]) { g.beginPath(); g.moveTo(0, h * (1 - y)); g.lineTo(w, h * (1 - y)); g.stroke(); }
    for (let i = 0; i < 12; i++) { const x = (i + 0.5) * w / 12; g.beginPath(); g.ellipse(x, h * 0.35, 10, 18, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, h * 0.65, 10, 18, 0, 0, 7); g.fill(); }
    g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * 0.92, 14, 0, 7); g.stroke();
  });
  M = {
    terracotta: new THREE.MeshPhysicalMaterial({ map: terr, roughness: 0.65, sheen: 0.4, sheenColor: new THREE.Color('#ffd0b0') }),
    jug: new THREE.MeshPhysicalMaterial({ map: terr, color: '#ffd9c4', roughness: 0.55 }),
    blueWhite: new THREE.MeshPhysicalMaterial({ map: bw, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    copper: new THREE.MeshPhysicalMaterial({ color: '#d0864a', metalness: 0.75, roughness: 0.28, clearcoat: 0.6 }),
  };
  return M;
}
