// Тұрғын кварталдар: тығыз, бір-біріне жабысқан үйлер (Quarters.js — жоспар; мұнда — 3D).
// Үй — 4-қазба (R09p, 2009): бөлмелер 5,8×3,6 және 3,6×2,8 м, қабырға 0,8 м, аулада тандыр; төбе — ағаш арқалық + қамыс + саз (S16).
// Әр үй өзінше: бөлме саны/өлшемі/биіктігі, қақпа орны, аула заттары әртүрлі. Өнімділік: ~90 м «чанк» × материал → бір торға біріктіріледі.
// Үйдің ішіне кіру — бөлек «бөлме» көрінісі (Rooms.jsx), есік алдында E.
import React, { useMemo, useContext } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { usePartMat, clayTint, phTex, triplanar, ViewCtx, stageMat } from './arch.jsx';
import { Courtyard } from './Cozy.jsx';
import { KHUM, potMats } from './pottery.js';
import { buildQuarters, lotFrame, lotPlan } from './Quarters.js';

const T = 0.8; // қабырға 0,8 м (R09p, 2009)
function wallSegs(x0, z0, x1, z1, gap) {
  const L = Math.hypot(x1 - x0, z1 - z0); const ux = (x1 - x0) / L, uz = (z1 - z0) / L;
  if (!gap) return [[x0, z0, x1, z1]];
  const g0 = L / 2 + gap[0] - gap[1] / 2, g1 = L / 2 + gap[0] + gap[1] / 2;
  return [[x0, z0, x0 + ux * g0, z0 + uz * g0], [x0 + ux * g1, z0 + uz * g1, x1, z1]];
}
// үлгі аула (Blender courtyard.glb) жоспары — Courtyard пен оның коллайдерлері үшін
export function houseLayout(w = 12, d = 11) {
  const back = -d / 2;
  const A = { x0: -w / 2, x1: -w / 2 + 5.8 + 2 * T, z0: back, z1: back + 3.6 + 2 * T, door: [0.6, 1.1] };
  const B = { x0: A.x1 - T, x1: A.x1 - T + 3.6 + 2 * T, z0: back, z1: back + 2.8 + 2 * T, door: [0, 1.0] };
  const yard = [
    ...wallSegs(B.x1, back + 0.25, w / 2, back + 0.25),
    ...wallSegs(w / 2 - 0.25, back, w / 2 - 0.25, d / 2),
    ...wallSegs(-w / 2 + 0.25, A.z1, -w / 2 + 0.25, d / 2),
    ...wallSegs(-w / 2, d / 2 - 0.25, w / 2, d / 2 - 0.25, [1.5, 1.8]),
  ];
  return { A, B, yard, w, d };
}
const norm = (g, keep) => { const n = g.index ? g.toNonIndexed() : g; Object.keys(n.attributes).forEach((a) => { if (!keep.includes(a)) n.deleteAttribute(a); }); return n; };
export const mergeList = (l, keep = ['position', 'normal', 'uv']) => mergeGeometries(l.map((g) => norm(g, keep)));

// ---------- жоспар ----------
const Q = buildQuarters();
export const LOTS = Q.lots; export const LANES = Q.lanes;
export const LAYOUT = houseLayout();
export const HOUSE_LIST = LOTS.map((L) => ({ x: (L.x0 + L.x1) / 2, z: (L.z0 + L.z1) / 2, rot: L.showcase ? Math.PI : lotFrame(L).rotU }));
export const SHOWCASE = LOTS.findIndex((L) => L.showcase);
export const GARDENS = [];
export const toWorld = (h, lx, lz) => { const cs = Math.cos(h.rot), sn = Math.sin(h.rot); return [h.x + lx * cs + lz * sn, h.z - lx * sn + lz * cs]; };
const PLANS = LOTS.map((L) => (L.showcase ? null : lotPlan(L)));
// есік алдындағы нүктелер (E — ішке кіру), ағаштар, түтін
export const HOUSE_DOORS = LOTS.map((L, i) => {
  if (L.showcase) { const R = LAYOUT.A; return toWorld(HOUSE_LIST[i], (R.x0 + R.x1) / 2 + R.door[0], R.z1 + 1.0); }
  const P = PLANS[i], F = lotFrame(L), A = P.rooms[0]; return A ? F.toW(A.u, A.v - A.d / 2 - 1.0) : null;
}).filter(Boolean);
export const TREE_SPOTS = []; export const SMOKE_SPOTS = [];
LOTS.forEach((L, i) => { const P = PLANS[i]; if (!P) return; const F = lotFrame(L); P.props.forEach((p) => { if (p.t === 'tree') TREE_SPOTS.push(F.toW(p.at[0], p.at[1])); if (p.t === 'tandyr' && i % 4 === 0) SMOKE_SPOTS.push(F.toW(p.at[0], p.at[1])); }); });

// ---------- геометрия ----------
const RB = new Map();
const rbox = (w, h, d, seg = 1, r = 0.12) => { const k = [w, h, d].map((v) => v.toFixed(2)).join('_') + seg + r; if (!RB.has(k)) RB.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.max(0.01, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)))); return RB.get(k); };
const BEAM = new THREE.CylinderGeometry(0.07, 0.085, 0.5, 7).rotateX(Math.PI / 2);
const POST = new THREE.CylinderGeometry(0.06, 0.07, 2.4, 7);
const LOG = new THREE.CylinderGeometry(0.07, 0.08, 1.1, 7).rotateZ(Math.PI / 2);
const RAIL = new THREE.CylinderGeometry(0.04, 0.045, 3.6, 6);
const RUNG = new THREE.CylinderGeometry(0.028, 0.028, 0.5, 5).rotateZ(Math.PI / 2);
const KILN = new THREE.SphereGeometry(0.75, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); // пеш күмбезі (болжам; кархана үлгісі)
const KILN_MOUTH = new THREE.CircleGeometry(0.22, 12).rotateY(Math.PI);
const EMBER = new THREE.SphereGeometry(0.12, 8, 6);
const SLAG = new THREE.DodecahedronGeometry(0.45, 0);
const ARYK = new THREE.PlaneGeometry(1, 0.45).rotateX(-Math.PI / 2);
const DOOR = new THREE.PlaneGeometry(1, 2.0).rotateY(Math.PI); const WIN = new THREE.PlaneGeometry(0.55, 0.55).rotateY(Math.PI);
const TANDYR = new THREE.LatheGeometry([[0, 0], [0.31, 0], [0.31, 0.08], [0.27, 0.45], [0.18, 0.55], [0.12, 0.57], [0.11, 0.53]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
const M4 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), V3 = new THREE.Vector3(), SC = new THREE.Vector3();
function buildChunk(idx) {
  const B = { w0: [], w1: [], w2: [], yard: [], roof: [], wood: [], dark: [], reed: [], clay: [], rug: [], water: [], slag: [], ember: [] };
  for (const i of idx) {
    const L = LOTS[i], P = PLANS[i]; const F = lotFrame(L); const [ox, oz] = F.toW(0, 0);
    const base = new THREE.Matrix4().compose(V3.set(ox, 0, oz), QT.setFromEuler(EU.set(0, F.rotU, 0)), SC.set(1, 1, 1));
    const put = (list, geo, u, y, v, ry = 0, sx = 1, sy = 1, sz = 1) => { M2.compose(V3.set(u, y, v), QT.setFromEuler(EU.set(0, ry, 0)), SC.set(sx, sy, sz)); M4.multiplyMatrices(base, M2); const g = geo.clone(); g.applyMatrix4(M4); list.push(g); };
    const { W, D } = P; const wl = B['w' + P.tint];
    // аула қоршауы: көршілермен жабысады (әр учаске өз жиегінің ішінде 0,5 м қалыңдықпен)
    const yh = P.yardH, g0 = P.gateU - P.gateW / 2, g1 = P.gateU + P.gateW / 2;
    if (g0 + W / 2 > 0.3) put(B.yard, rbox(g0 + W / 2, yh, 0.5), (-W / 2 + g0) / 2, yh / 2, 0.25);
    if (W / 2 - g1 > 0.3) put(B.yard, rbox(W / 2 - g1, yh, 0.5), (g1 + W / 2) / 2, yh / 2, 0.25);
    put(B.yard, rbox(W, yh, 0.5), 0, yh / 2, D - 0.25);
    put(B.yard, rbox(0.5, yh, D - 1.0), -W / 2 + 0.25, yh / 2, D / 2); put(B.yard, rbox(0.5, yh, D - 1.0), W / 2 - 0.25, yh / 2, D / 2);
    if (P.gateW < 2.5) put(B.wood, rbox(P.gateW * 0.55, yh - 0.25, 0.07, 1, 0.02), P.gateU + P.gateW * 0.3, (yh - 0.25) / 2, 0.55, -1.1); // жартылай ашық қақпа жапқышы
    // бөлмелер
    P.rooms.forEach((R, k) => {
      put(wl, rbox(R.w, R.h, R.d, 2, 0.2), R.u, R.h / 2, R.v);
      put(B.roof, rbox(R.w + 0.3, 0.28, R.d + 0.3, 1, 0.1), R.u, R.h + 0.12, R.v);
      if (P.parapet) { put(B.roof, rbox(R.w + 0.3, 0.28, 0.26, 1, 0.08), R.u, R.h + 0.38, R.v - R.d / 2); put(B.roof, rbox(R.w + 0.3, 0.28, 0.26, 1, 0.08), R.u, R.h + 0.38, R.v + R.d / 2); put(B.roof, rbox(0.26, 0.28, R.d, 1, 0.08), R.u - R.w / 2, R.h + 0.38, R.v); put(B.roof, rbox(0.26, 0.28, R.d, 1, 0.08), R.u + R.w / 2, R.h + 0.38, R.v); }
      if (R.side && R.door) { // бүйір бөлме: есігі аула жаққа (ішкі бүйір қасбетте)
        const su = Math.sign(R.u) || 1, u0 = R.u - su * R.w / 2, dv = R.v + (R.main ? 0.5 : 0);
        put(B.dark, DOOR, u0 - su * 0.02, 1.0, dv, su * Math.PI / 2, R.main ? 1.05 : 0.9, 1, 1); put(B.wood, rbox(0.9, 0.16, (R.main ? 1.05 : 0.9) + 0.36, 1, 0.03), u0, 2.08, dv);
        const nb = Math.max(3, Math.floor(R.d / 0.62)); for (let b = 0; b < nb; b++) put(B.wood, BEAM, u0 - su * 0.12, R.h - 0.12, R.v - R.d / 2 + 0.35 + b * (R.d - 0.7) / (nb - 1), Math.PI / 2);
      }
      if (R.side) return; // бүйір/алдыңғы бөлме — алдыңғы қасбеті ауламен емес
      const v0 = R.v - R.d / 2; const n = Math.max(3, Math.floor(R.w / 0.62));
      for (let b = 0; b < n; b++) put(B.wood, BEAM, R.u - R.w / 2 + 0.35 + b * (R.w - 0.7) / (n - 1), R.h - 0.12, v0 - 0.12);
      const du = R.u + (R.main ? 0.6 : 0) * (k % 2 ? -1 : 1); const dw = R.main ? 1.05 : 0.9;
      put(B.dark, DOOR, du, 1.0, v0 - 0.02, 0, dw, 1, 1);
      put(B.wood, rbox(dw + 0.36, 0.16, 0.9, 1, 0.03), du, 2.08, v0);
      if (R.main && R.w > 5.5) put(B.dark, WIN, du + (du > R.u ? -2.0 : 2.0), R.h - 1.35, v0 - 0.02);
    });
    if (P.vent && P.rooms[0]) { const A = P.rooms[0]; put(B.roof, rbox(0.8, 0.4, 0.8, 1, 0.08), A.u + A.w * 0.18, A.h + 0.42, A.v); put(B.dark, rbox(0.5, 0.05, 0.5, 1, 0.02), A.u + A.w * 0.18, A.h + 0.63, A.v); }
    if (P.hay && P.rooms[1]) { const C = P.rooms[1]; put(B.reed, rbox(Math.min(2.2, C.w - 0.8), 0.55, Math.min(1.4, C.d - 0.8), 3, 0.25), C.u, C.h + 0.5, C.v); }
    if (P.ladder) { const A = P.rooms[0], lu = A.u + A.w / 2 - 0.7, lv = A.v - A.d / 2 - 0.7; for (const s of [-0.24, 0.24]) put(B.wood, RAIL, lu + s, 1.75, lv + 0.35); for (let k = 0; k < 7; k++) put(B.wood, RUNG, lu, 0.35 + k * 0.48, lv + 0.6 - k * 0.07); }
    // аула заттары
    P.props.forEach((p) => {
      const [u, v] = p.at;
      if (p.t === 'tandyr') put(B.yard, TANDYR, u, 0, v);
      if (p.t === 'khum') for (let k = 0; k < p.n; k++) { const s = 0.55 + ((i + k) % 3) * 0.12; put(B.clay, KHUM, u + k * 0.55, 0, v + (k % 2) * 0.4, k, s, s, s); }
      if (p.t === 'sufa') { put(B.yard, rbox(2.2, 0.36, 1.4, 1, 0.08), u, 0.18, v); put(B.rug, rbox(1.9, 0.04, 1.15, 1, 0.02), u, 0.38, v); }
      if (p.t === 'awning') { for (const [a, b] of [[-1.1, -0.8], [1.1, -0.8], [-1.1, 0.8], [1.1, 0.8]]) put(B.wood, POST, u + a, 1.2, v + b); put(B.reed, rbox(2.6, 0.06, 2.0, 1, 0.02), u, 2.42, v); }
      if (p.t === 'logs') for (let a = 0; a < 2; a++) for (let b = 0; b < 3 - a; b++) put(B.wood, LOG, u, 0.08 + a * 0.14, v + b * 0.16 + a * 0.08);
      if (p.t === 'kiln') { put(B.yard, KILN, u, 0, v); put(B.dark, KILN_MOUTH, u, 0.32, v - 0.62); put(B.ember, EMBER, u, 0.12, v - 0.5); }
      if (p.t === 'slag') [[0, 0, 0.7], [0.5, 0.2, 0.45], [-0.35, 0.3, 0.4], [0.15, -0.4, 0.35], [-0.2, -0.25, 0.3]].forEach(([a, b, k], j) => put(B.slag, SLAG, u + a, 0.04, v + b, (i + j) * 0.9, k, k * 0.5, k)); // қож үйіндісі (кархана қазбасындағыдай)
      if (p.t === 'aryk') put(B.water, ARYK, 0, 0.06, 1.0, 0, W - 1.6, 1, 1);
    });
  }
  const out = {}; for (const [k, l] of Object.entries(B)) if (l.length) { out[k] = mergeList(l); l.forEach((g) => g.dispose()); }
  return out;
}

const woodMat = new THREE.MeshStandardMaterial({ color: '#8f6440', roughness: 0.8 });
const darkMat = new THREE.MeshBasicMaterial({ color: '#2a1a10', side: THREE.DoubleSide });
const reedMat = new THREE.MeshStandardMaterial({ color: '#c9ab76', roughness: 1 });
const rugMat = new THREE.MeshPhysicalMaterial({ color: '#a8322a', roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#ffd9c0') });
const clayMat = potMats().terracotta;
const waterMat = new THREE.MeshStandardMaterial({ color: '#5fb7c9', roughness: 0.15, metalness: 0.1, emissive: '#2a8aa0', emissiveIntensity: 0.2 });
const slagMat = new THREE.MeshStandardMaterial({ color: '#6b5a4c', roughness: 0.85, metalness: 0.05, flatShading: true });
const emberMat = new THREE.MeshStandardMaterial({ color: '#ff7a2a', emissive: '#ff5a14', emissiveIntensity: 2.5, toneMapped: false });

export function Houses({ mats, addBox }) {
  const { ev } = usePartMat({ id: 'houses', info: 'quarter_layout', status: 'hypothesis', material: null }); // орналасуы — болжам; бөлме өлшемі — R09p
  const wallMats = useMemo(() => [mats.plasterPH, triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#e6c08c'), roughness: 0.94, emissive: '#3a2410', emissiveIntensity: 0.22 }), 2.6), triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#d9b07c'), roughness: 0.95, emissive: '#3a2410', emissiveIntensity: 0.2 }), 2.6)], [mats]);
  // ~90 м чанктар
  const chunks = useMemo(() => {
    const C = new Map(); LOTS.forEach((L, i) => { if (L.showcase) return; const k = Math.floor(((L.x0 + L.x1) / 2 + 100) / 90) + '_' + Math.floor(((L.z0 + L.z1) / 2 + 220) / 90); if (!C.has(k)) C.set(k, []); C.get(k).push(i); });
    return [...C.values()].map(buildChunk);
  }, []);
  useMemo(() => {
    LOTS.forEach((L, i) => {
      if (L.showcase) { const h = HOUSE_LIST[i]; for (const R of [LAYOUT.A, LAYOUT.B]) { const [cx, cz] = toWorld(h, (R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2); addBox(cx, cz, (R.x1 - R.x0) / 2, (R.z1 - R.z0) / 2, h.rot); } LAYOUT.yard.forEach(([x0, z0, x1, z1]) => { const [ax, az] = toWorld(h, x0, z0), [bx, bz] = toWorld(h, x1, z1); const Lg = Math.hypot(bx - ax, bz - az); if (Lg < 0.05) return; addBox((ax + bx) / 2, (az + bz) / 2, Lg / 2, 0.3, -Math.atan2(bz - az, bx - ax)); }); return; }
      const P = PLANS[i], F = lotFrame(L); const box = (u, v, hu, hv) => { const [x, z] = F.toW(u, v); addBox(x, z, hu, hv, F.rotU); };
      P.rooms.forEach((R) => box(R.u, R.v, R.w / 2, R.d / 2));
      const g0 = P.gateU - P.gateW / 2, g1 = P.gateU + P.gateW / 2, W = P.W, D = P.D;
      box((-W / 2 + g0) / 2, 0.25, (g0 + W / 2) / 2, 0.25); box((g1 + W / 2) / 2, 0.25, (W / 2 - g1) / 2, 0.25);
      box(0, D - 0.25, W / 2, 0.25); box(-W / 2 + 0.25, D / 2, 0.25, D / 2); box(W / 2 - 0.25, D / 2, 0.25, D / 2);
    });
  }, []);
  const M0 = { w0: wallMats[0], w1: wallMats[1], w2: wallMats[2], yard: mats.plasterYard, roof: mats.plasterRoof, wood: woodMat, dark: darkMat, reed: reedMat, clay: clayMat, rug: rugMat, water: waterMat, slag: slagMat, ember: emberMat };
  // кварталдар — болжам: «білім қабаттары» сырғытпасында 0 — жасырылады (орнына төбешіктер), 1–2 — елес, 3 — көк реңк
  const { layer, stage = 2, hide = false } = useContext(ViewCtx); const M = Object.fromEntries(Object.entries(M0).map(([k, m]) => [k, stageMat(layer, stage, 'hypothesis', m, hide)[0]]));
  return (
    <group {...ev}>
      {chunks.map((c, ci) => <group key={ci}>{Object.entries(c).map(([k, g]) => <mesh key={k} geometry={g} material={M[k]} castShadow={k !== 'dark'} receiveShadow />)}</group>)}
      <group visible={!layer || stage >= 3}><Courtyard h={HOUSE_LIST[SHOWCASE]} /></group>
    </group>
  );
}
