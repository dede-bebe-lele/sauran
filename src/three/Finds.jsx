// «Археологтың олжалары»: әлемге жасырылған 10 нақты табылған зат. Жақындасаң — жинайсың, күнделікке түседі.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { BOWL, JUG } from './pottery.js';

export const FINDS = [
  { id: 'coins', bid: 'mosque', at: [31, -91], color: '#c0773f', shape: 'coins' },
  { id: 'bowl', bid: 'houses', at: [30, -6.6], color: '#2f63b8', shape: 'bowl' },
  { id: 'karkhana', bid: 'khanaka', at: [59, -7.5], color: '#9c5a38', shape: 'cup' },
  { id: 'tile_frag', bid: 'khanaka', at: [38, -8.8], color: '#2a8fa8', shape: 'tile' },
  { id: 'earring', bid: 'houses', at: [150, 3.4], color: '#d9b45a', shape: 'ring' },
  { id: 'kulpytas', bid: 'estate', at: [238, 80], color: '#9a9488', shape: 'stone' },
  { id: 'stamp_plaster', bid: 'estate', at: [234, -96], color: '#efe5d2', shape: 'tile' },
  { id: 'mudbrick', bid: 'houses', at: [121, 5.0], color: '#c9a77c', shape: 'brick' },
  { id: 'khum', bid: 'houses', at: [96, -5.0], color: '#c27c52', shape: 'jar' },
  { id: 'gate_pivot', bid: 'gate', at: [212.5, 1.0], color: '#9a9488', shape: 'stone' },
];
const GEO = {
  coins: new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), bowl: BOWL,
  cup: new THREE.CylinderGeometry(0.06, 0.04, 0.1, 12), tile: new THREE.BoxGeometry(0.28, 0.04, 0.2), asyk: new THREE.IcosahedronGeometry(0.07, 1), stone: new THREE.BoxGeometry(0.22, 0.32, 0.1),
  brick: new THREE.BoxGeometry(0.32, 0.07, 0.2), jar: JUG, ring: new THREE.TorusGeometry(0.07, 0.015, 8, 24, Math.PI * 1.6),
};
// Табылған жерді белгілеу — археологтардың шурфы сияқты: аршылған шаршы, қазықтар мен жіп, зат жарты көміліп жатыр.
const soil = new THREE.MeshStandardMaterial({ color: '#7a573a', roughness: 1 });
const peg = new THREE.MeshStandardMaterial({ color: '#8f6440', roughness: 0.8 });
const cord = new THREE.MeshBasicMaterial({ color: '#f4ead2' });
const ring = new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.35, toneMapped: false, depthWrite: false });
const PEG = new THREE.CylinderGeometry(0.025, 0.03, 0.4, 6); const CORD = new THREE.BoxGeometry(1.3, 0.012, 0.012);
export function Finds({ found, player, onCollect }) {
  const refs = useRef({}); const mats = useMemo(() => Object.fromEntries(FINDS.map((f) => [f.id, new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.5, emissive: f.color, emissiveIntensity: 0.15 })])), []);
  const busy = useRef(new Set());
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; const p = player.current;
    FINDS.forEach((f, i) => {
      const g = refs.current[f.id]; if (!g || found.includes(f.id)) return;
      mats[f.id].emissiveIntensity = 0.12 + (Math.sin(t * 2.2 + i) * 0.5 + 0.5) * 0.35; // жұмсақ жылтыр — «бірдеңе жатыр»
      g.scale.setScalar(1 + Math.sin(t * 1.6 + i) * 0.04);
      if (!busy.current.has(f.id) && Math.hypot(p.x - f.at[0], p.z - f.at[1]) < 1.9) { busy.current.add(f.id); onCollect(f.id); }
    });
  });
  return FINDS.filter((f) => !found.includes(f.id)).map((f, i) => (
    <group key={f.id} position={[f.at[0], 0, f.at[1]]} rotation={[0, (i * 0.7) % 1.5, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.075, 0]} material={soil} receiveShadow><planeGeometry args={[1.3, 1.3]} /></mesh>
      {[[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]].map(([x, z], k) => <mesh key={k} geometry={PEG} material={peg} position={[x, 0.2, z]} castShadow />)}
      {[[0, -0.65, 0], [0, 0.65, 0], [-0.65, 0, Math.PI / 2], [0.65, 0, Math.PI / 2]].map(([x, z, r], k) => <mesh key={'c' + k} geometry={CORD} material={cord} position={[x, 0.3, z]} rotation={[0, r, 0]} />)}
      <group ref={(el) => (refs.current[f.id] = el)}><mesh geometry={GEO[f.shape]} material={mats[f.id]} scale={1.5} position={[0.1, 0.04, -0.05]} rotation={[0.25, 0.6, 0.15]} castShadow /></group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.085, 0]} material={ring}><ringGeometry args={[0.95, 1.1, 32]} /></mesh>
    </group>
  ));
}
