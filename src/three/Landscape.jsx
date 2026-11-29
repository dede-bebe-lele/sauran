// Ландшафт оазиса, наурыз 1509 (Рұзбихан, с. 140): жазық дала, солтүстік-шығыста Қаратау,
// жыңғыл (с. 74–75), маусымдық батпақ (Sala & Deom 2008 §2.1–2.2), егістік (§5.1), кәріз + ашық арық + шығыр (§3–4; Уасыфи).
import { CozyCamel } from './Cozy.jsx';
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations, Clone } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import { rng, leafTex } from './tex.js';
import { Part, usePartMat } from './arch.jsx';
import { Critter } from './Animals.jsx';
import { waterMaterial, ensureEdge } from './Water.jsx';

// ---------- Қаратау (көкжиекте, солтүстік-шығыс) ----------
export function Karatau() {
  const geo = useMemo(() => {
    const r = rng(12); const W = 1400, segs = 220; const pts = [];
    for (let i = 0; i <= segs; i++) { const x = -W / 2 + (i / segs) * W; const h = 55 + 35 * Math.sin(i * 0.05) + 25 * Math.sin(i * 0.13 + 1) + 14 * Math.sin(i * 0.37 + 2) + r() * 6; pts.push([x, h]); }
    const s = new THREE.Shape(); s.moveTo(-W / 2, 0); pts.forEach(([x, h]) => s.lineTo(x, h)); s.lineTo(W / 2, 0); s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  const geo2 = useMemo(() => geo.clone().scale(1.2, 0.65, 1), [geo]);
  return (
    <group>
      <mesh geometry={geo} position={[620, -20, -260]} rotation={[0, -Math.PI / 2 + 0.55, 0]}><meshBasicMaterial color="#b9a7c7" fog={false} transparent opacity={0.85} /></mesh>
      <mesh geometry={geo2} position={[560, -20, -160]} rotation={[0, -Math.PI / 2 + 0.55, 0]}><meshBasicMaterial color="#c9b6bf" fog={false} transparent opacity={0.9} /></mesh>
    </group>
  );
}

// ---------- көктемгі дала шөбі: иілген жұмсақ жапырақтар ----------
export function SpringGrass({ inside, blocked, area, count = 16000 }) {
  const ref = useRef();
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.06, 0.42, 1, 5); g.translate(0, 0.21, 0);
    const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.42; p.setX(i, p.getX(i) * (1 - y * 0.92)); p.setZ(i, y * y * 0.16); const k = 0.45 + y * 0.75; c.push(k, k, k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }, []);
  useLayoutEffect(() => {
    const r = rng(77), m = new THREE.Matrix4(), c = new THREE.Color(); let i = 0, guard = 0;
    const [x0, x1, z0, z1] = area;
    while (i < count && guard++ < count * 8) {
      const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (inside(x, z) && r() < 0.93) continue;
      if (blocked(x, z, 0.3)) continue;
      // наурыздағы жас шөп: жасыл басым, арасында былтырғы сарғыш шөп
      const tuft = 4 + Math.floor(r() * 6), s = 0.6 + r() * 0.9, old = r() < 0.3;
      for (let k = 0; k < tuft && i < count; k++) {
        m.compose(new THREE.Vector3(x + (r() - .5) * 0.35, 0, z + (r() - .5) * 0.35), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .6, r() * 6.28, (r() - .5) * .6)), new THREE.Vector3(s, s * (0.5 + r() * 0.8), s));
        ref.current.setMatrixAt(i, m);
        ref.current.setColorAt(i, c.set(old ? ['#c8b47a', '#b9a46a'][k % 2] : ['#8fae4c', '#9fbb58', '#7d9c42', '#a9c062'][Math.floor(r() * 4)])); i++;
      }
    }
    ref.current.count = i; ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[geo, null, count]} receiveShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={1} /></instancedMesh>;
}

// ---------- жыңғыл (тамариск): «қызыл алтын бұтақтар» (Рұзбихан, с. 74–75) ----------
function billboard(shader) {
  shader.vertexShader = 'attribute vec2 corner;\n' + shader.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\n mvPosition.xy += corner * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));\n gl_Position = projectionMatrix * mvPosition;');
}
let tamMat, tamDepth;
function tamariskGeo(seed) {
  const r = rng(seed); const pos = [], nor = [], uv = [], col = [], corner = [], idx = []; let v = 0;
  for (let b = 0; b < 7; b++) { // бірнеше түзу «сыпырғы» бұтақ
    const a = r() * 6.28, lean = 0.25 + r() * 0.35; const len = 1.6 + r() * 1.2;
    for (let k = 0; k < 16; k++) {
      const t = 0.35 + (k / 16) * 0.65; const p = new THREE.Vector3(Math.cos(a) * Math.sin(lean) * len * t + (r() - .5) * .25, Math.cos(lean) * len * t, Math.sin(a) * Math.sin(lean) * len * t + (r() - .5) * .25);
      const s = 0.22 + r() * 0.2, rot = r() * 6.28, cs = Math.cos(rot), sn = Math.sin(rot); const ao = 0.6 + t * 0.5;
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(p.x, p.y, p.z); const nl = Math.hypot(p.x, 1, p.z); nor.push(p.x / nl, 1 / nl, p.z / nl); uv.push((x + 1) / 2, (y + 1) / 2); col.push(ao, ao, ao); corner.push((x * cs - y * sn) * s, (x * sn + y * cs) * s * 1.6); }
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 4);
  return g;
}
function Clickable({ id, info, children }) {
  const { ev } = usePartMat({ id, info, material: null });
  return <group {...ev}>{children}</group>;
}
export function Tamarisks({ spots }) {
  tamMat = tamMat || (() => { const m = new THREE.MeshStandardMaterial({ map: leafTex(), vertexColors: true, alphaTest: 0.45, color: '#d8a44a', emissive: '#a8622a', emissiveIntensity: 0.15, side: THREE.DoubleSide, roughness: 0.9 }); m.onBeforeCompile = billboard; m.customProgramCacheKey = () => 'tam'; return m; })();
  tamDepth = tamDepth || (() => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(), alphaTest: 0.45 }); m.onBeforeCompile = billboard; m.customProgramCacheKey = () => 'tamd'; return m; })();
  const geos = useMemo(() => [11, 22, 33, 44].map(tamariskGeo), []);
  return <Clickable id="nature" info="tamarisk">{spots.map(([x, z, s], i) => (
    <group key={i} position={[x, 0, z]} scale={s}>
      {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.5 + k * 0.2, 0]}><cylinderGeometry args={[0.03, 0.05, 1 + k * 0.4, 5]} /><meshStandardMaterial color="#7a3a2a" /></mesh>)}
      <mesh geometry={geos[i % 4]} material={tamMat} customDepthMaterial={tamDepth} castShadow frustumCulled={false} />
    </group>
  ))}</Clickable>;
}

const MARSH_GEO = ensureEdge(new THREE.CircleGeometry(1, 48)), BASIN_GEO = ensureEdge(new THREE.CircleGeometry(1, 40));
// ---------- маусымдық батпақ + қамыс (оңтүстік) ----------
export function Marsh({ center = [-40, 0, 105], w = 120, d = 26 }) {
  const reeds = useRef(); const n = 2600;
  const geo = useMemo(() => { const g = new THREE.CylinderGeometry(0.012, 0.02, 1.8, 3); g.translate(0, 0.9, 0); return g; }, []);
  useLayoutEffect(() => { const r = rng(5), m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < n; i++) { const a = r() * 6.28, rr = Math.sqrt(r()); const x = center[0] + Math.cos(a) * rr * w / 2, z = center[2] + Math.sin(a) * rr * d / 2; if (rr < 0.55 && r() < 0.8) { m.makeScale(0, 0, 0); } else m.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .3, 0, (r() - .5) * .3)), new THREE.Vector3(1, 0.6 + r() * 0.8, 1)); reeds.current.setMatrixAt(i, m); reeds.current.setColorAt(i, c.set(r() < .5 ? '#c9b27a' : '#a8a265')); } reeds.current.instanceMatrix.needsUpdate = true; }, []);
  const water = useRef();
  return (
    <group>
      <Clickable id="nature" info="marsh"><mesh ref={water} position={[center[0], 0.06, center[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[w / 2 * 0.62, d / 2 * 0.62, 1]} material={waterMaterial()} geometry={MARSH_GEO} /></Clickable>
      <Clickable id="nature" info="reeds"><instancedMesh ref={reeds} args={[geo, null, n]} castShadow><meshStandardMaterial vertexColors roughness={0.9} /></instancedMesh></Clickable>
    </group>
  );
}

// ---------- егістік: ~1 га, биік жиектер, 5+5 жал (S&D 2008 §5.1) ----------
// Егістік: биік қорғанмен қоршалған, 5+5 жал (S&D 2008 §5.1); дақыл түрі белгісіз → жалпы жасыл өскін (болжам)
const shootGeo = (() => { const g = new THREE.PlaneGeometry(0.035, 0.32, 1, 3); g.translate(0, 0.16, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.32; p.setX(i, p.getX(i) * (1 - y * 0.8)); p.setZ(i, y * y * 0.06); } g.computeVertexNormals(); return g; })();
function Shoots({ w, d, ridges, seed }) {
  const ref = useRef(); const n = ridges * 900;
  useLayoutEffect(() => {
    const r = rng(seed), m = new THREE.Matrix4(), c = new THREE.Color(); let i = 0;
    for (let k = 0; k < ridges; k++) { const x0 = -w / 2 + (k + 0.5) * (w / ridges); for (let j = 0; j < 900; j++) {
      const z = (r() - 0.5) * (d - 3.2), x = x0 + (r() - 0.5) * (w / ridges) * 0.42; const sc = 0.7 + r() * 0.6;
      m.compose(new THREE.Vector3(x, 0.95, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), new THREE.Vector3(sc, sc, sc));
      ref.current.setMatrixAt(i, m); ref.current.setColorAt(i, c.setHSL(0.24 + r() * 0.05, 0.55, 0.36 + r() * 0.12)); i++;
    } }
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[shootGeo, null, n]} receiveShadow><meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} /></instancedMesh>;
}
export function Fields({ plots }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#a07f5a', roughness: 1 }), []);
  const ridgeGeo = useMemo(() => { const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); return g; }, []);
  return plots.map(([x, z, w, d, rot], i) => { const R = 10;
    return (
      <group key={i} position={[x, 0, z]} rotation={[0, rot, 0]}>
        {[[-w / 2, 0, 1.6, d + 1.6], [w / 2, 0, 1.6, d + 1.6], [0, -d / 2, w, 1.6], [0, d / 2, w, 1.6]].map(([bx, bz, bw, bd], k) => <Part key={k} id="kariz" info="field" status="excavated" material={mat} position={[bx, 0.55, bz]}><boxGeometry args={[bw, 1.1, bd]} /></Part>)}
        {Array.from({ length: R }, (_, k) => <Part key={k} id="kariz" info="field" status="excavated" material={mat} geometry={ridgeGeo} position={[-w / 2 + (k + 0.5) * (w / R), 0, 0]} scale={[w / R * 0.42, 0.95, d - 2.6]} edges={false} />)}
        <Shoots w={w} d={d} ridges={R} seed={i * 13 + 5} />
      </group>
    );
  });
}

// ---------- жануарлар (GLB, анимациясымен) ----------
function Animal({ url, position, rotation = 0, scale = 1, clip, wander = 0, speed = 0.6, seed = 1 }) {
  const { scene, animations } = useGLTF(url);
  const obj = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const g = useRef(); const { actions } = useAnimations(animations, g);
  useLayoutEffect(() => { obj.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = matte(m.material, url); } }); }, [obj]);
  useLayoutEffect(() => { const name = Object.keys(actions).find((k) => k.endsWith(clip)) || Object.keys(actions)[0]; const a = name && actions[name]; if (a) { a.reset().play(); a.time = (seed % 10) * 0.37; } }, [actions, clip]);
  const ph = (seed % 100) / 10;
  useFrame(({ clock }) => { if (!wander || !g.current) return; const t = clock.elapsedTime * speed * 0.1 + ph; g.current.position.set(position[0] + Math.cos(t) * wander, position[1], position[2] + Math.sin(t) * wander); g.current.rotation.y = -t; });
  return <group ref={g} position={position} rotation={[0, rotation, 0]} scale={scale}><primitive object={obj} /></group>;
}


// Жануарлар: жылтыр емес, жүнді (күңгірт + sheen); материалдар бір рет жасалады
const matteCache = new Map();
export function matte(mat, url = '') {
  const key = (mat.uuid || '') + url; if (matteCache.has(key)) return matteCache.get(key);
  const wool = url.includes('sheep') || url.includes('camel');
  const m = new THREE.MeshPhysicalMaterial({ color: mat.color, map: mat.map || null, roughness: 1, metalness: 0, sheen: wool ? 1 : 0.5, sheenRoughness: 0.8, sheenColor: new THREE.Color(wool ? '#fff6e6' : '#d9b48a') });
  matteCache.set(key, m); return m;
}
// Модель өлшемін нақты биіктікке келтіру
function useFit(url, height) { const { scene } = useGLTF(url); return useMemo(() => { const b = new THREE.Box3().setFromObject(scene); return height / (b.max.y - b.min.y); }, [scene, height]); }
export function Herd({ center, n = 14, seed = 3 }) {
  const s = useFit('models/sheep.glb', 0.85); const r = rng(seed);
  const pts = useMemo(() => Array.from({ length: n }, () => [center[0] + (r() - .5) * 14, 0, center[2] + (r() - .5) * 10, r() * 6.28]), []);
  return pts.map(([x, y, z, ry], i) => <Animal key={i} url="models/sheep.glb" position={[x, y, z]} rotation={ry} scale={s} clip="Idle" seed={i} />);
}
export function Horses({ spots }) {
  const s = useFit('models/horse.glb', 1.5);
  return spots.map(([x, z, ry, clip], i) => <Animal key={i} url="models/horse.glb" position={[x, 0, z]} rotation={ry} scale={s} clip={clip || 'Eating'} seed={i * 3} />);
}
// Түйе — екі өркешті (бактриан): Отырар мен Күлтөбе сүйектері (Шагирбаев 2021)
export function Camels({ spots }) {
  return spots.map(([x, z, ry], i) => <CozyCamel key={i} position={[x, 0, z]} rotation={ry} cargo={false} phase={i * 0.7} />);
}

// ---------- шығыр (чигирь): өгіз айналдырады (Уасыфи, цит. S&D 2008, прим. 1); сопақ бассейн 9×12 м (§4.2) ----------
export function Chigir({ position }) {
  const wheel = useRef(), ox = useRef();
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7a5030', roughness: 0.8 }), []);
  useFrame(({ clock }) => { const t = clock.elapsedTime * 0.35; if (wheel.current) wheel.current.rotation.x = t * 2.2; if (ox.current) { ox.current.position.set(Math.cos(t) * 4.2, 0, Math.sin(t) * 4.2); ox.current.rotation.y = -t; } });
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 9]} scale={[6, 4.5, 1]} material={waterMaterial()} geometry={BASIN_GEO} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 9]} scale={[6.6, 5.1, 1]}><ringGeometry args={[0.9, 1, 48]} /><meshStandardMaterial color="#9b7b55" roughness={1} /></mesh>
      <mesh position={[0, 1.1, 0]} material={wood} castShadow><cylinderGeometry args={[0.12, 0.14, 2.2, 8]} /></mesh>
      <mesh position={[2.1, 1.9, 0]} rotation={[0, 0, Math.PI / 2]} material={wood} castShadow><cylinderGeometry args={[0.06, 0.06, 4.4, 6]} /></mesh>
      <group ref={wheel} position={[0, 1.6, 5]}>
        <mesh rotation={[0, Math.PI / 2, 0]} material={wood} castShadow><torusGeometry args={[1.6, 0.08, 6, 24]} /></mesh>
        {Array.from({ length: 12 }, (_, k) => <mesh key={k} rotation={[(k / 12) * Math.PI * 2, 0, 0]} position={[0, 0, 0]} material={wood}><boxGeometry args={[0.06, 3.2, 0.06]} /></mesh>)}
        {Array.from({ length: 12 }, (_, k) => { const a = (k / 12) * Math.PI * 2; return <mesh key={'p' + k} position={[0.2, Math.cos(a) * 1.6, Math.sin(a) * 1.6]}><cylinderGeometry args={[0.12, 0.09, 0.3, 8]} /><meshStandardMaterial color="#b06a3a" /></mesh>; })}
      </group>
      <group ref={ox}><group rotation={[0, Math.PI, 0]}><Critter kind="ox" walk graze={false} seed={7} /></group></group>
    </group>
  );
}
