// Ұсақ бөлшектер (дереккөзі бар): хана қасбетіндегі дүкендер (S16, 103), мешіт ауласындағы құдық (S16, 100),
// қақпа алдындағы түйе керуені (Рұзбихан, 84, 116–117).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Part } from './arch.jsx';
import { Critter } from './Animals.jsx';
import { mergeList } from './Houses.jsx';
import { CozyCamel, CozyStall, StallField } from './Cozy.jsx';
import { usePartMat } from './arch.jsx';

const RB = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, r);
const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const M = { wood: m('#7a5434'), cloth: [m('#b8452f'), m('#d9a640'), m('#3f6e8c'), m('#e8dcc0')], clay: m('#c27c52', { roughness: 0.7 }), glazeW: new THREE.MeshPhysicalMaterial({ color: '#f1eee6', roughness: 0.25, clearcoat: 1 }), glazeB: new THREE.MeshPhysicalMaterial({ color: '#2f63b8', roughness: 0.25, clearcoat: 1 }), copper: new THREE.MeshStandardMaterial({ color: '#c0773f', metalness: 0.8, roughness: 0.35 }), dark: new THREE.MeshBasicMaterial({ color: '#16100b' }), bale: new THREE.MeshPhysicalMaterial({ color: '#c9b48a', roughness: 1, sheen: 1 }), rope: m('#6b4a2f') };
import { BOWL as bowl, JUG as jug, KHUM, potMats } from './pottery.js';
const PM = potMats();
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// жолақты мата (шатыр) — шеті «тісті»
const STRIPES = [['#e9573f', '#fff1d6'], ['#3f8fc9', '#fff1d6'], ['#f2b63c', '#fff4de'], ['#5aa469', '#fff1d6']];
const awningMats = STRIPES.map(([a, b]) => new THREE.MeshPhysicalMaterial({ map: canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 8, 0, w / 8, h); } }), roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }));
const plankMat = new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#a8703f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { const y = i * h / 5; const gr = g.createLinearGradient(0, y, 0, y + h / 5); gr.addColorStop(0, '#c48a52'); gr.addColorStop(1, '#93612f'); g.fillStyle = gr; g.fillRect(0, y + 2, w, h / 5 - 4); } g.strokeStyle = 'rgba(80,45,20,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); } }) });
const clothMats = ['#fff1d6', '#f7e1b5', '#e6eef7', '#f3d9d0'].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.95, sheen: 1 }));
const poleMat = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.7 });
// салбыраған шатыр: ортасы иілген, алдыңғы шеті тісті
const awningGeo = (() => { const g = new THREE.PlaneGeometry(2.7, 1.7, 24, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -Math.cos((x / 2.7) * Math.PI) * 0.05 - (1 - (y + 0.85) / 1.7) * 0.15 * Math.cos((x / 2.7) * Math.PI)); if (y < -0.8) p.setY(i, y - 0.08 * Math.abs(Math.sin(x * 9))); } g.computeVertexNormals(); return g; })();

function Stall({ x, z, kind }) {
  const items = kind % 2 === 0
    ? [[-0.75, 0, 'b'], [-0.45, 0.15, 'b'], [-0.15, -0.05, 'b'], [0.2, 0.1, 'b'], [0.55, -0.05, 'b'], [0.8, 0.12, 'j']]
    : [[-0.7, 0, 'c'], [-0.35, 0.1, 'j'], [0.0, -0.05, 'c'], [0.35, 0.1, 'j'], [0.72, 0, 'c']];
  return (
    <group position={[x, 0, z]}>
      <Part id="khanaka" info="shops" status="hypothesis" material={plankMat} position={[0, 0.42, 0]} geometry={RB(2.2, 0.84, 0.9, 0.08)} edges={false} />
      <Part id="khanaka" info="shops" status="hypothesis" material={clothMats[kind % 4]} position={[0, 0.86, 0]} geometry={RB(2.3, 0.06, 1.0, 0.03)} edges={false} />
      <mesh position={[0, 0.7, 0.49]} material={clothMats[kind % 4]}><boxGeometry args={[2.3, 0.3, 0.02]} /></mesh>
      {items.map(([dx, dz, t], i) => <mesh key={i} geometry={t === 'j' ? jug : bowl} material={t === 'b' ? PM.blueWhite : t === 'c' ? PM.copper : PM.jug} position={[dx, 0.89, dz]} scale={t === 'j' ? 1.1 : 1.5} castShadow />)}
      {kind % 2 === 0 && <mesh geometry={bowl} material={PM.blueWhite} position={[-0.3, 1.0, 0.05]} scale={1.3} rotation={[0.15, 0, 0]} />}
      <mesh geometry={KHUM} material={PM.terracotta} position={[1.45, 0, 0.2]} scale={0.7} castShadow />
      {/* шатыр мен бағаналар */}
      <mesh geometry={awningGeo} material={awningMats[kind % 4]} position={[0, 2.25, 0.45]} rotation={[-1.2, 0, 0]} castShadow />
      {[-1.25, 1.25].map((dx) => <group key={dx} position={[dx, 0, 1.05]}><mesh position={[0, 1.15, 0]} material={poleMat} castShadow><cylinderGeometry args={[0.06, 0.07, 2.3, 12]} /></mesh><mesh position={[0, 2.32, 0]} material={poleMat}><sphereGeometry args={[0.09, 12, 10]} /></mesh></group>)}
    </group>
  );
}
export function Shops() {
  const xs = [13, 17.5, 22, 46, 50.5, 55];
  const { ev } = usePartMat({ id: 'khanaka', info: 'shops', status: 'hypothesis', material: null });
  return <group {...ev}><StallField items={xs.map((x) => [x, -8.2, Math.PI])} /></group>;
}
export function MosqueWell({ position = [36, 0, -86], mats }) {
  return (
    <group position={position}>
      <Part id="mosque" info="well" status="excavated" material={mats.brick} edges={false}><cylinderGeometry args={[0.75, 0.82, 0.7, 24]} /></Part>
      <mesh position={[0, 0.36, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.dark}><circleGeometry args={[0.45, 24]} /></mesh>
      <Part id="mosque" info="well" status="hypothesis" material={mats.brick} position={[0, 0.06, 0]} geometry={RB(2.4, 0.12, 2.4, 0.05)} edges={false} />
      <mesh geometry={jug} material={PM.jug} position={[0.95, 0.12, 0.4]} scale={1.3} castShadow />
    </group>
  );
}
// жүк: екі жақта жұмсақ, жолақты тең (қапшық) + арқан
const sackTex = canvasTex(128, 64, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#f3e3c3' : (i % 4 ? '#3f6e8c' : '#c0503a'); g.fillRect(0, i * h / 6, w, h / 6); } });
const sackMat = new THREE.MeshPhysicalMaterial({ map: sackTex, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#fff2dc') });
const ropeMat = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.9 });
const sack = new THREE.CapsuleGeometry(0.26, 0.5, 8, 16).rotateX(Math.PI / 2);
function Packs({ x, z, r }) {
  return (
    <group position={[x, 0, z]} rotation={[0, r, 0]}>
      {[-1, 1].map((sd) => <Part key={sd} id="nature" info="caravan" status="text" material={sackMat} geometry={sack} position={[sd * 0.52, 1.62, 0]} rotation={[0, 0, sd * 0.25]} edges={false} />)}
      <mesh position={[0, 2.02, 0]} material={ropeMat}><boxGeometry args={[1.25, 0.05, 0.18]} /></mesh>
    </group>
  );
}
export function Caravan() {
  const { ev } = usePartMat({ id: 'nature', info: 'caravan', status: 'text', material: null });
  const camels = [[240, -4, -1.57], [245, -4.4, -1.6], [250, -4.2, -1.5], [255, -4.6, -1.55]];
  return (
    <group {...ev}>
      {camels.map(([x, z, r], i) => <CozyCamel key={i} position={[x, 0, z]} rotation={r} cargo phase={i} />)}
    </group>
  );
}
