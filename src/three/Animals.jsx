// Сүйкімді, жүнді жануарлар (кейіпкермен бір стильде). Түрлері — археозоология бойынша:
// қой > ірі қара > жылқы; екі өркешті түйе 2–3% (Шагирбаев 2021; Отырар — Макарова 1974). Шығырды өгіз айналдырады (Уасыфи; S&D 2008).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { mergeList } from './Houses.jsx';
import { usePartMat } from './arch.jsx';

function rng(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
// түсті бөлшектерді бір геометрияға жинау (vertex colors) → бір жануар = 1–2 draw call
export function build(parts) {
  return mergeList(parts.map(([geo, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1]]) => {
    const g = geo.clone(); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const c = new THREE.Color(color); const n = g.attributes.position.count; const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = 0.92 + 0.08 * Math.sin(i * 1.7); col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
  }), ['position', 'normal', 'color']);
}
const S = (r, d = 2) => new THREE.IcosahedronGeometry(r, d);
const C = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
// жүн: бір-біріне жабысқан дөңгелек «бұлттар»
function woolPuffs(rx, ry, rz, n, seed, color) { const r = rng(seed); const out = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1); const p = [Math.sin(b) * Math.cos(a) * rx, Math.cos(b) * ry * 0.9, Math.sin(b) * Math.sin(a) * rz]; if (p[1] < -ry * 0.55) continue; out.push([S(0.17 + r() * 0.06, 2), color, p]); } return out; }

const fluffy = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 1, sheenRoughness: 0.7, sheenColor: new THREE.Color('#fff8ec') });
const smooth = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.75, sheen: 0.5, sheenColor: new THREE.Color('#ffe9d0') });

const GEO = {};
function sheepGeo() {
  if (GEO.sheep) return GEO.sheep;
  const wool = '#f6efe2', face = '#3a2c24';
  const body = build([[S(0.42, 3), wool, [0, 0.62, 0], [0, 0, 0], [1, 0.85, 1.25]], ...woolPuffs(0.4, 0.36, 0.5, 26, 3, wool).map(([g, c, [x, y, z]]) => [g, c, [x, y + 0.64, z]]),
    ...[[-0.15, 0.2], [0.15, 0.2], [-0.15, -0.25], [0.15, -0.25]].map(([x, z]) => [C(0.055, 0.28), face, [x, 0.22, z]])]);
  const head = build([[S(0.17, 3), face, [0, 0, 0.06], [0, 0, 0], [0.9, 1, 1.15]], [S(0.15, 2), wool, [0, 0.1, -0.02]],
    ...[-1, 1].map((s) => [S(0.07, 2), face, [s * 0.16, 0.02, 0], [0, 0, s * 0.5], [1.4, 0.55, 0.8]]),
    ...[-1, 1].map((s) => [S(0.022, 2), '#ffffff', [s * 0.07, 0.04, 0.2]])]);
  return (GEO.sheep = { body, head, headPos: [0, 0.78, 0.55] });
}
function horseGeo() {
  if (GEO.horse) return GEO.horse;
  const coat = '#9a6a43', dark = '#4a3022', hoof = '#2a1d16';
  const body = build([[C(0.36, 0.9), coat, [0, 1.15, 0], [Math.PI / 2, 0, 0], [1, 1, 0.95]],
    ...[[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]].map(([x, z]) => [C(0.08, 0.7), coat, [x, 0.5, z]]),
    ...[[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]].map(([x, z]) => [S(0.09, 2), hoof, [x, 0.08, z], [0, 0, 0], [1, 0.6, 1.2]]),
    [C(0.07, 0.5), dark, [0, 1.05, -0.78], [0.5, 0, 0]], ...[0, 1, 2].map((k) => [S(0.1, 2), dark, [0, 1.0 - k * 0.15, -0.8 - k * 0.04]])]);
  const head = build([[C(0.15, 0.5), coat, [0, 0.25, 0.1], [-0.6, 0, 0]], [S(0.2, 3), coat, [0, 0.42, 0.32], [0, 0, 0], [0.9, 0.85, 1.4]],
    ...[-1, 1].map((s) => [new THREE.ConeGeometry(0.05, 0.16, 8), coat, [s * 0.08, 0.66, 0.2]]),
    ...[0, 1, 2, 3].map((k) => [S(0.08, 2), dark, [0, 0.55 - k * 0.12, 0.05 - k * 0.06]]),
    ...[-1, 1].map((s) => [S(0.03, 2), '#120c08', [s * 0.13, 0.48, 0.42]])]);
  return (GEO.horse = { body, head, headPos: [0, 1.25, 0.6] });
}
function camelGeo() {
  if (GEO.camel) return GEO.camel;
  const fur = '#d2a66e', light = '#e6c597', dark = '#8c6440', hoof = '#4a3424';
  // иілген мойын: денеден алға-жоғары
  const neckCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.55, 0.62), new THREE.Vector3(0, 1.45, 0.95), new THREE.Vector3(0, 1.7, 1.18), new THREE.Vector3(0, 2.02, 1.22)]);
  const neck = new THREE.TubeGeometry(neckCurve, 24, 0.13, 14, false);
  const leg = (x, z) => [[C(0.1, 0.4), fur, [x, 0.95, z]], [S(0.12, 2), light, [x, 0.66, z]], [C(0.085, 0.38), fur, [x, 0.38, z]], [S(0.13, 2), hoof, [x, 0.07, z + 0.02], [0, 0, 0], [1.1, 0.45, 1.3]]];
  const body = build([[S(0.5, 3), fur, [0, 1.45, 0], [0, 0, 0], [0.82, 0.72, 1.35]], [S(0.34, 3), light, [0, 1.3, 0], [0, 0, 0], [0.8, 0.5, 1.2]],
    // екі өркеш — жүнді
    [S(0.3, 4), light, [0, 1.86, 0.3], [0, 0, 0], [0.85, 1.05, 0.9]], [S(0.3, 4), light, [0, 1.86, -0.32], [0, 0, 0], [0.85, 1.05, 0.9]],
    [neck, fur],
    // мойын астындағы қалың жүн (бактриан)
    [C(0.15, 0.3), light, [0, 1.52, 1.02], [0.5, 0, 0], [0.95, 1, 0.8]],
    ...leg(-0.2, 0.42), ...leg(0.2, 0.42), ...leg(-0.2, -0.42), ...leg(0.2, -0.42),
    [C(0.035, 0.35), dark, [0, 1.35, -0.72], [0.5, 0, 0]], [S(0.06, 2), dark, [0, 1.15, -0.84]]]);
  const head = build([[S(0.17, 3), fur, [0, 0.04, 0.1], [0, 0, 0], [0.85, 0.85, 1.45]], [S(0.1, 2), light, [0, -0.04, 0.3], [0, 0, 0], [1, 0.75, 0.9]],
    [S(0.12, 3), light, [0, 0.15, 0.02], [0, 0, 0], [1, 0.6, 1]],
    ...[-1, 1].map((s) => [S(0.05, 3), fur, [s * 0.13, 0.13, -0.02], [0, 0, s * 0.5], [0.6, 1.2, 0.5]]),
    ...[-1, 1].map((s) => [S(0.04, 3), '#120c08', [s * 0.1, 0.09, 0.2], [0, 0, 0], [1, 1.2, 0.6]]), ...[-1, 1].map((s) => [S(0.013, 2), '#ffffff', [s * 0.1 + 0.012, 0.11, 0.225]]),
    ...[-1, 1].map((s) => [S(0.03, 2), '#f2a8a0', [s * 0.13, 0.02, 0.17], [0, 0, 0], [1, 0.6, 0.4]]),
    ...[-1, 1].map((s) => [S(0.018, 1), dark, [s * 0.04, -0.03, 0.39]])]);
  return (GEO.camel = { body, head, headPos: [0, 2.02, 1.22] });
}
function oxGeo() {
  if (GEO.ox) return GEO.ox;
  const coat = '#7d5a40', light = '#e9dcc6';
  const body = build([[C(0.46, 0.8), coat, [0, 1.0, 0], [Math.PI / 2, 0, 0], [1.05, 1, 1]], [S(0.28, 2), light, [0, 0.75, 0.2], [0, 0, 0], [1, 0.5, 1.2]],
    ...[[-0.24, 0.4], [0.24, 0.4], [-0.24, -0.4], [0.24, -0.4]].map(([x, z]) => [C(0.1, 0.5), coat, [x, 0.38, z]]),
    [C(0.04, 0.5), coat, [0, 0.9, -0.75], [0.3, 0, 0]]]);
  const head = build([[S(0.26, 3), coat, [0, 0, 0.12], [0, 0, 0], [0.95, 0.9, 1.15]], [S(0.15, 2), light, [0, -0.08, 0.33], [0, 0, 0], [1.1, 0.8, 0.8]],
    ...[-1, 1].map((s) => [new THREE.ConeGeometry(0.05, 0.3, 8), light, [s * 0.24, 0.16, 0.05], [0, 0, -s * 1.1]]),
    ...[-1, 1].map((s) => [S(0.028, 2), '#120c08', [s * 0.13, 0.07, 0.33]])]);
  return (GEO.ox = { body, head, headPos: [0, 1.05, 0.7] });
}
const KIND = { sheep: [sheepGeo, fluffy, 'sheep'], horse: [horseGeo, smooth, 'horse'], camel: [camelGeo, fluffy, 'camel'], ox: [oxGeo, smooth, 'ox'] };

// Бір жануар: дене + бас (бас жеке қозғалады: жайылады/қарайды)
export function Critter({ kind = 'sheep', position = [0, 0, 0], rotation = 0, scale = 1, seed = 1, wander = 0, graze = true, walk = false }) {
  const [gf, mat, info] = KIND[kind]; const G = useMemo(() => gf(), []);
  const g = useRef(), h = useRef(), b = useRef(); const ph = (seed * 1.7) % 6.28;
  const { ev } = usePartMat({ id: 'nature', info, material: mat });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + ph;
    if (h.current) { const eat = graze ? Math.max(0, Math.sin(t * 0.35)) : 0; h.current.rotation.x = eat * 0.9 + Math.sin(t * 2.3) * 0.03; h.current.rotation.y = Math.sin(t * 0.5) * 0.25 * (1 - eat); }
    if (b.current) b.current.position.y = walk ? Math.abs(Math.sin(t * 6)) * 0.04 : Math.sin(t * 1.6) * 0.008;
    if (wander && g.current) { const a = t * 0.05; g.current.position.set(position[0] + Math.cos(a) * wander, 0, position[2] + Math.sin(a) * wander); g.current.rotation.y = -a; }
  });
  return (
    <group ref={g} position={position} rotation={[0, rotation, 0]} scale={scale} {...ev}>
      <group ref={b}>
        <mesh geometry={G.body} material={mat} castShadow receiveShadow />
        <group ref={h} position={G.headPos}><mesh geometry={G.head} material={mat} castShadow /></group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} scale={[1, kind === 'sheep' ? 1.3 : 1.8, 1]}><circleGeometry args={[kind === 'sheep' ? 0.45 : 0.7, 20]} /><meshBasicMaterial color="#2a1a0a" transparent opacity={0.18} depthWrite={false} /></mesh>
    </group>
  );
}
export function CuteHerd({ center, n = 14, seed = 3 }) {
  const pts = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [center[0] + (r() - .5) * 16, 0, center[2] + (r() - .5) * 12, r() * 6.28, 0.85 + r() * 0.3]); }, []);
  return pts.map(([x, y, z, ry, s], i) => <Critter key={i} kind="sheep" position={[x, y, z]} rotation={ry} scale={s} seed={i + 1} />);
}
