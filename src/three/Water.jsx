// Су: кәріз құдықтары (~15 м сайын) + қатар жүретін ашық арық (Sala & Deom 2008 §3–4) → шығыр бассейні → егістік арықтары.
import React, { useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Part } from './arch.jsx';
import { rippleTex } from './tex.js';

let wm;
export function waterMaterial() {
  if (wm) return wm;
  const n = rippleTex(); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.set(0.25, 0.25);
  wm = new THREE.MeshPhysicalMaterial({ color: '#5fc9d8', roughness: 0.05, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, normalMap: n, normalScale: new THREE.Vector2(0.4, 0.4), transparent: true, opacity: 0.88, emissive: '#2aa8bd', emissiveIntensity: 0.35, sheen: 0.6, sheenColor: new THREE.Color('#e6fbff') });
  // UV әлемдік координатпен — су үздіксіз ағады
  wm.onBeforeCompile = (sh) => {
    sh.uniforms.uT = { value: 0 }; wm.userData.sh = sh;
    sh.vertexShader = 'attribute float edge; varying float vEdge; varying vec3 vWPw;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWPw = (modelMatrix * vec4(transformed,1.0)).xyz; vEdge = edge;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vWPw; varying float vEdge;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `
        vec2 wuv = vWPw.xz * 0.25;
        vec3 n1 = texture2D(normalMap, wuv + vec2(uT * 0.06, uT * 0.03)).xyz * 2.0 - 1.0;
        vec3 n2 = texture2D(normalMap, wuv * 1.7 - vec2(uT * 0.04, -uT * 0.05)).xyz * 2.0 - 1.0;
        vec3 mapN = normalize(vec3((n1.xy + n2.xy) * normalScale, 1.0));
        normal = normalize(tbn * mapN);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float glint = pow(max(0.0, sin(vWPw.x * 1.3 + uT * 2.1) * sin(vWPw.z * 1.1 - uT * 1.7)), 28.0);
        totalEmissiveRadiance += vec3(1.0, 0.92, 0.75) * glint * 0.45;
        float foam = (1.0 - smoothstep(0.0, 0.3, vEdge)) * (0.55 + 0.45 * sin(vWPw.x * 2.0 + vWPw.z * 1.3 + uT * 2.5));
        totalEmissiveRadiance += vec3(0.85, 0.97, 1.0) * foam * 0.35;`);
  };
  wm.customProgramCacheKey = () => 'water';
  return wm;
}
export function ensureEdge(g) { if (!g.getAttribute('edge')) g.setAttribute('edge', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return g; }
export function useWaterClock() { useFrame((_, dt) => { if (wm?.userData.sh) wm.userData.sh.uniforms.uT.value += dt; }); }

// Арна: су жолағы + екі жақ топырақ жиегі
function Channel({ pts, width = 1.6, mats, info = 'canal' }) {
  const { water, banks } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const N = Math.max(20, Math.floor(curve.getLength() / 1.5)); const P = curve.getSpacedPoints(N);
    const wpos = [], widx = [], bpos = [], bidx = [], wedge = [];
    P.forEach((p, i) => {
      const t = curve.getTangentAt(i / N); const sd = new THREE.Vector3(-t.z, 0, t.x).normalize();
      const w = width / 2 * (1 + 0.08 * Math.sin(i * 0.7));
      wpos.push(p.x + sd.x * w, 0.12, p.z + sd.z * w, p.x, 0.1, p.z, p.x - sd.x * w, 0.12, p.z - sd.z * w); wedge.push(0, 1, 0);
      // жиек: ішкі жиек → үстіңгі өркеш → сыртқы жер
      for (const s of [1, -1]) { const a = w, b = w + 0.5, c = w + 1.4; bpos.push(p.x + sd.x * a * s, 0.05, p.z + sd.z * a * s, p.x + sd.x * b * s, 0.42, p.z + sd.z * b * s, p.x + sd.x * c * s, 0.02, p.z + sd.z * c * s); }
      if (i) { const k = (i - 1) * 3; widx.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); const q = (i - 1) * 6; for (const o of [0, 3]) { const t = [q + o, q + o + 6, q + o + 1, q + o + 1, q + o + 6, q + o + 7, q + o + 1, q + o + 7, q + o + 2, q + o + 2, q + o + 7, q + o + 8]; if (o === 0) for (let j = 0; j < t.length; j += 3) [t[j + 1], t[j + 2]] = [t[j + 2], t[j + 1]]; bidx.push(...t); } }
    });
    const water = new THREE.BufferGeometry(); water.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3)); water.setAttribute('edge', new THREE.Float32BufferAttribute(wedge, 1)); water.setIndex(widx); water.computeVertexNormals();
    const uv = []; for (let i = 0; i < wpos.length / 3; i++) uv.push(wpos[i * 3] * 0.25, wpos[i * 3 + 2] * 0.25); water.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); water.computeTangents?.();
    const banks = new THREE.BufferGeometry(); banks.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3)); banks.setIndex(bidx); banks.computeVertexNormals();
    return { water, banks };
  }, [pts, width]);
  return (
    <group>
      <Part id="kariz" info={info} status="excavated" material={mats.earth} geometry={banks} edges={false} />
      <mesh geometry={water} material={waterMaterial()} receiveShadow />
    </group>
  );
}

const shaftMat = new THREE.MeshStandardMaterial({ color: '#b39468', roughness: 1 });
const moundGeo = new THREE.LatheGeometry([[0.5, -0.4], [0.55, 0.25], [0.9, 0.55], [1.5, 0.6], [2.4, 0.35], [3.2, 0.08], [3.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
export const CANALS = [
  [[298, -102], [298, -80], [297, -46], [292, -20], [284, 4], [272, 26], [266, 44]],
  [[268, 62], [282, 64], [296, 60], [300, 50]],
  [[296, -60], [288, -72], [276, -86], [264, -90]],
];
// Кейіпкер суға кірді ме? (арналар, шығыр бассейні, батпақ)
let _ws;
export function inWater(x, z) {
  if (!_ws) _ws = CANALS.flatMap((pts, i) => { const c = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, 0, b))); const n = Math.ceil(c.getLength() / 0.8); return c.getSpacedPoints(n).map((v) => [v.x, v.z, (i ? 1.1 : 1.8) / 2 + 0.15]); });
  for (const [a, b, r] of _ws) if ((a - x) ** 2 + (b - z) ** 2 < r * r) return true;
  const bx = (x - 262) / 6, bz = (z - 55) / 4.5; if (bx * bx + bz * bz < 1) return true; // шығыр бассейні
  const mx = (x - 285) / 17.4, mz = (z - 95) / 9.3; if (mx * mx + mz * mz < 1) return true; // батпақ
  return false;
}
export const canalSamples = () => CANALS.flatMap((pts) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))); const n = Math.ceil(c.getLength() / 4); return c.getSpacedPoints(n).map((v) => [v.x, v.z, 2.6]); });
const XR = {
  kk: { t: 'Кәріз қалай жұмыс істеген', l1: '1-қабат: жартылай су өткізбейтін саз', l2: 'Малтатас қабаттары — табиғи «құбырлар»', l3: '2-қабат: су жиналатын қабат (жер астынан 5–15 м)', w: 'Құдық 3–4 м: су өздігінен көтеріледі', c: 'Ашық арық: су егістікке ағады', n: 'Sala & Deom: туннель емес, «байланысқан ыдыстар». Смағұлов: галереялар болған. Ғалымдар дауласады' },
  ru: { t: 'Как работал кяриз', l1: 'Слой 1: полуводоупорная глина', l2: 'Прослои гальки — природные «трубы»', l3: 'Слой 2: водоносный горизонт (5–15 м под землёй)', w: 'Колодец 3–4 м: вода поднимается сама', c: 'Открытый канал: вода идёт к полям', n: 'Sala & Deom: не туннель, а «сообщающиеся сосуды». Смагулов: галереи были. Учёные спорят' },
  en: { t: 'How the karez worked', l1: 'Layer 1: semi-impermeable clay', l2: 'Pebble lenses — natural "pipes"', l3: 'Layer 2: water-bearing aquifer (5–15 m below)', w: 'Well 3–4 m: water rises by itself', c: 'Open canal: water flows to the fields', n: 'Sala & Deom: not a tunnel but "connected vessels". Smagulov: galleries existed. Scholars disagree' },
};
function KarizXray({ lang = 'ru', shafts }) {
  const t = XR[lang] || XR.ru; const z0 = -112, z1 = -34, L = z1 - z0, zc = (z0 + z1) / 2, X = 304;
  const m = (c, o = 0.55) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, side: THREE.DoubleSide });
  const mats = useMemo(() => ({ clay: m('#b08a5c', 0.7), peb: m('#cdbb95', 0.85), aq: m('#3f8fb0', 0.65), well: m('#2a1d14', 0.9), wat: m('#7fe0f0', 0.95), flow: m('#c8f6ff', 1) }), []);
  const dots = useRef(); const N = 90; const m4 = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => { if (!dots.current) return; const tt = clock.elapsedTime; for (let i = 0; i < N; i++) { const lane = i % 3; const f = ((i / N) + tt * 0.04 * (1 + lane * 0.3)) % 1; const y = lane === 0 ? -6.5 : lane === 1 ? -3.4 : -2.2; m4.makeTranslation(X, y + Math.sin(f * 40) * 0.08, z0 + f * L); dots.current.setMatrixAt(i, m4); } dots.current.instanceMatrix.needsUpdate = true; });
  const lab = (pos, txt, col = '#1d1d1f') => <Html position={pos} center style={{ pointerEvents: 'none' }}><div style={{ background: 'rgba(255,255,255,.88)', color: col, padding: '5px 10px', borderRadius: 10, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', boxShadow: '0 4px 14px rgba(0,0,0,.15)' }}>{txt}</div></Html>;
  return (
    <group renderOrder={10}>
      <mesh position={[X, -1.4, zc]} rotation={[0, Math.PI / 2, 0]} material={mats.clay} renderOrder={10}><planeGeometry args={[L, 2.8]} /></mesh>
      {[-2.2, -3.4].map((y) => <mesh key={y} position={[X, y, zc]} rotation={[0, Math.PI / 2, 0]} material={mats.peb} renderOrder={11}><planeGeometry args={[L, 0.45]} /></mesh>)}
      <mesh position={[X, -7.5, zc]} rotation={[0, Math.PI / 2, 0]} material={mats.aq} renderOrder={10}><planeGeometry args={[L, 6]} /></mesh>
      {shafts.map(([x, z], i) => <group key={i} position={[X, 0, z]}>
        <mesh position={[0, -1.9, 0]} material={mats.well} renderOrder={12}><boxGeometry args={[0.2, 3.8, 1.0]} /></mesh>
        <mesh position={[0, -2.6 + Math.sin(i) * 0.1, 0]} material={mats.wat} renderOrder={13}><boxGeometry args={[0.22, 2.4, 0.8]} /></mesh>
      </group>)}
      <instancedMesh ref={dots} args={[null, null, N]} renderOrder={14} material={mats.flow}><sphereGeometry args={[0.16, 8, 6]} /></instancedMesh>
      {lab([X, 5.6, zc], t.t, '#0a6cff')}
      {lab([X, -1.0, z0 + 26], t.l1)}{lab([X, -2.8, z0 + 50], t.l2)}{lab([X, -7.5, z0 + 32], t.l3)}
      {lab([X, 1.6, -82], t.w)}{lab([X - 6, 1.2, -30], t.c)}{lab([X, -10.4, zc], t.n, '#b3261e')}
    </group>
  );
}
export function KarizSystem({ mats, xray, lang }) {
  useWaterClock();
  // кәріз құдықтары: x≈304, z -112…-40, ~15 м сайын
  const shafts = useMemo(() => Array.from({ length: 6 }, (_, i) => [304, -112 + i * 15]), []);
  return (
    <group>
      {shafts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Part id="kariz" info="kariz_shaft" status="excavated" material={mats.earth} geometry={moundGeo} />
          {i % 5 === 0 && <Part id="kariz" info="kariz_shaft" status="excavated" material={mats.brick} position={[0, 0.55, 0]}><cylinderGeometry args={[0.62, 0.62, 0.6, 16, 1, true]} /></Part>}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 0]}><circleGeometry args={[0.52, 20]} /><meshBasicMaterial color="#0d0f0e" /></mesh>
        </group>
      ))}
      {/* қатар жүретін ашық арық → шығыр бассейніне */}
      {CANALS.map((pts, i) => <Channel key={i} mats={mats} width={i ? 1.1 : 1.8} pts={pts} />)}
      {xray && <KarizXray lang={lang} shafts={shafts} />}
    </group>
  );
}
