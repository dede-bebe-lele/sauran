// Сауран, XV–XVI ғғ.: орталық алаң (жұма мешіті, хана, медресе), көше, қақпа, қорған, кәріз, бау, қала сыртындағы ауыл.
// Масштаб 1 = 1 м. Өлшемдер — data/evidence.json (дереккөздерімен).
import React, { Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import './arch.jsx';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sparkles, Html, SoftShadows, Sky, PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, SMAA, N8AO, HueSaturation, TiltShift2 } from '@react-three/postprocessing';
import { ToonEffect } from '../fx/Toon.js';
import { ViewCtx, Part, InstPart, useMats, usePartMat, Dome, Minaret, Pishtaq, CourtyardBuilding, triplanar, phTex, clayTint, dirtTint } from './arch.jsx';
import { groundTex, steppeTex, strataTex, leafTex, singleLeafTex, faceTexture, mudTex, tiled, rng, earthTex, pavingTex, cobbleTex2 } from './tex.js';
import { Yurt, WagonYurt } from './Yurt.jsx';
import { HeroModel, useHeroRig, animateHero } from './Hero.jsx';
import { Houses, HOUSE_DOORS, HOUSE_LIST, GARDENS, LAYOUT, toWorld, SHOWCASE, TREE_SPOTS, SMOKE_SPOTS, LOTS } from './Houses.jsx';
import { InstancedTrees } from './Trees.jsx';
import { Critter, CuteHerd } from './Animals.jsx';
import { People } from './People.jsx';
import { CozyPeople, CozyStall, CozyCamel, StallField } from './Cozy.jsx';
import { TALKERS } from '../dialogs.js';
import { Shops, MosqueWell, Caravan } from './Props.jsx';
import { Gazelles, Dog, Eagle, Smoke, Clouds } from './Life.jsx';
import { Estates } from './Estates.jsx';
import { Roads } from './Roads.jsx';
import { Finds } from './Finds.jsx';
import { Room, ROOMS } from './Rooms.jsx';
import { Karatau, SpringGrass, Tamarisks, Marsh, Fields, Herd, Horses, Camels, Chigir } from './Landscape.jsx';
import { KarizSystem, waterMaterial, canalSamples, inWater } from './Water.jsx';
import { GrassCarpet, livingGroundMaterial } from './Grass.jsx';

// ---------- жоспар ----------
export const PLAN = {
  // Смагулов 2016, рис. 2: Регистан — батысында (−z), солтүстік жақта мешіт (СБ бұрыш) пен хана (проспект жанында),
  // медресе — проспектінің арғы бетінде, ханамен порталдары бір осьте қарама-қарсы («қош»).
  square: { x: -22, z: 0, w: 50, d: 100 },                 // ~100×50 м, ұзын осі көшеге көлденең; проспект алаңға кіреді (S16, 94; рис. 1)
  khanaka: { x: 34, z: -30, w: 51, d: 40, cw: 11.5, cd: 14.8, h: 7.5, face: 0 },        // 51×40 м (S16, 102); портал → көше (+z)
  mosque: { x: 34, z: -88, w: 31, d: 34, cw: 15.3, cd: 17.8, h: 7, face: -Math.PI / 2 }, // 31×34 м (S16, 99); кіреберіс → алаң (−x), михраб → батыс
  madrasa: { x: 24, z: 26, w: 31.5, d: 28, cw: 11.7, cd: 8.5, h: 8, face: Math.PI },      // 31,5×28 м (S16, 110); портал → хана (−z)
  gate: { x: 210, z: 0 },
};
const WALL = { cx: -190, cz: 0, a: 400, b: 275, t0: -0.40, t1: 0.325 }; // арал: тек солтүстік-шығыс сегменті (қақпамен)
const wallPt = (t) => [WALL.cx + WALL.a * Math.cos(t), WALL.cz + WALL.b * Math.sin(t)];

// ---------- соқтығысулар (қабырғадан өтпеу) ----------
const colliders = []; // {x,z,hw,hd,rot,key}
// кеңістіктік тор (8 м ұяшық): соқтығысу тексерісі мыңдаған қорап емес, тек жақындарын қарайды
const GRID = new Map(), CELL = 8; const ck = (i, j) => i * 100003 + j;
function addBox(x, z, hw, hd, rot = 0, key) {
  const c = { x, z, hw, hd, rot, key }; colliders.push(c); const r = Math.hypot(hw, hd) + 1.2;
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) { const k = ck(i, j); if (!GRID.has(k)) GRID.set(k, []); GRID.get(k).push(c); }
}
export function blocked(px, pz, r = 0.45, openDoors = new Set()) {
  const list = GRID.get(ck(Math.floor(px / CELL), Math.floor(pz / CELL))); if (!list) return false;
  for (const c of list) {
    if (c.key && openDoors.has(c.key)) continue;
    const cs = Math.cos(c.rot), sn = Math.sin(c.rot), dx = px - c.x, dz = pz - c.z;
    const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
    const qx = Math.max(Math.abs(lx) - c.hw, 0), qz = Math.max(Math.abs(lz) - c.hd, 0);
    if (qx * qx + qz * qz < r * r) return true;
  }
  return false;
}
function courtColliders(P, key) {
  const { x, z, w, d, cw, cd, face } = P; const tx = (w - cw) / 2, tz = (d - cd) / 2;
  const rot = face; const cs = Math.cos(rot), sn = Math.sin(rot);
  const put = (lx, lz, hw, hd, k) => addBox(x + lx * cs + lz * sn, z - lx * sn + lz * cs, hw, hd, rot, k);
  // алдыңғы (+z жергілікті) блок портал жерінде ашық — есік ашылса өтуге болады
  const gap = 3;
  put(-(gap / 2 + (w / 2 - gap / 2) / 2), d / 2 - tz / 2, (w / 2 - gap / 2) / 2, tz / 2);
  put(gap / 2 + (w / 2 - gap / 2) / 2, d / 2 - tz / 2, (w / 2 - gap / 2) / 2, tz / 2);
  put(0, d / 2 - tz / 2, gap / 2, tz / 2, key);
  put(0, -(d / 2 - tz / 2), w / 2, tz / 2);
  put(-(w / 2 - tx / 2), 0, tx / 2, cd / 2); put(w / 2 - tx / 2, 0, tx / 2, cd / 2);
}

// ---------- диорама негізі ----------
const BASE = { x0: -84, x1: 332, z0: -118, z1: 98 }; // «арал» — қаланың жүрегі мен қақпа сырты
function DioramaBase() {
  const W = BASE.x1 - BASE.x0, D = BASE.z1 - BASE.z0, cx = (BASE.x0 + BASE.x1) / 2, cz = (BASE.z0 + BASE.z1) / 2;
  const shape = useMemo(() => { const s = new THREE.Shape(); const r = 52; s.moveTo(-W / 2 + r, -D / 2); s.lineTo(W / 2 - r, -D / 2); s.quadraticCurveTo(W / 2, -D / 2, W / 2, -D / 2 + r); s.lineTo(W / 2, D / 2 - r); s.quadraticCurveTo(W / 2, D / 2, W / 2 - r, D / 2); s.lineTo(-W / 2 + r, D / 2); s.quadraticCurveTo(-W / 2, D / 2, -W / 2, D / 2 - r); s.lineTo(-W / 2, -D / 2 + r); s.quadraticCurveTo(-W / 2, -D / 2, -W / 2 + r, -D / 2); return s; }, []);
  const sides = useMemo(() => new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 24 }), [shape]);
  const strata = useMemo(() => { const t = strataTex().clone(); t.repeat.set(0.02, 1 / 14); t.needsUpdate = true; return t; }, []);
  // қабат текстурасы бүйірге дұрыс түсуі үшін UV-ді әлемдік координатадан қайта есептейміз
  useMemo(() => { const p = sides.attributes.position, uv = sides.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + p.getY(i)) * 0.02, p.getZ(i) / 14); uv.needsUpdate = true; }, [sides]);
  const city = groundTex(); const groundMat = useMemo(() => livingGroundMaterial(), []);
  return (
    <group>
      <mesh geometry={sides} rotation={[Math.PI / 2, 0, 0]} position={[cx, 0, cz]} receiveShadow><meshStandardMaterial map={strata} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0.01, cz]} receiveShadow name="ground" material={groundMat}><shapeGeometry args={[shape]} /></mesh>
      <Frame shape={shape} cx={cx} cz={cz} W={W} D={D} />
      {/* қала ішіндегі топырақ (қорғанның ішкі жағы) */}
      <CityFloor tex={city} />
    </group>
  );
}
function Frame({ shape, cx, cz, W, D }) {
  // диорама жиегі: жаңғақ ағашынан жиектеме (шартты көрсету элементі)
  const geo = useMemo(() => {
    const k = 1.03; const outer = new THREE.Shape(); const r = 20, w = W * k, d = D * k + 6;
    outer.moveTo(-w / 2 + r, -d / 2); outer.lineTo(w / 2 - r, -d / 2); outer.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r); outer.lineTo(w / 2, d / 2 - r); outer.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2); outer.lineTo(-w / 2 + r, d / 2); outer.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r); outer.lineTo(-w / 2, -d / 2 + r); outer.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    outer.holes.push(new THREE.Path(shape.getPoints(64)));
    return new THREE.ExtrudeGeometry(outer, { depth: 15.5, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 3, curveSegments: 32 });
  }, [shape]);
  return <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[cx, -15, cz]} castShadow receiveShadow><meshStandardMaterial color="#4a2c19" roughness={0.45} /></mesh>;
}
function CityFloor({ tex }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape(); const n = 64;
    for (let i = 0; i <= n; i++) { const t = WALL.t0 + (WALL.t1 - WALL.t0) * (i / n); const [x, z] = wallPt(t); i ? s.lineTo(x, -z) : s.moveTo(x, -z); }
    s.lineTo(BASE.x0 + 2, -(BASE.z1 - 2)); s.lineTo(BASE.x0 + 2, -(BASE.z0 + 2)); s.closePath();
    return new THREE.ShapeGeometry(s, 64);
  }, []);
  const mat = useMemo(() => triplanar(new THREE.MeshStandardMaterial({ map: phTex('dirt_floor_diff_1k'), color: dirtTint('#d2b285'), roughness: 1, emissive: '#3a2410', emissiveIntensity: 0.12 }), 7), []); // Poly Haven dirt_floor (CC0)
  return <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow name="ground" material={mat} />;
}

// ---------- қорған қабырғасы, мұнаралар, қақпа ----------
function CityWall({ mats, gateOpen }) {
  const segs = useMemo(() => {
    const out = []; const n = 22;
    for (let i = 0; i < n; i++) {
      const t0 = WALL.t0 + (WALL.t1 - WALL.t0) * (i / n), t1 = WALL.t0 + (WALL.t1 - WALL.t0) * ((i + 1) / n);
      const [x0, z0] = wallPt(t0), [x1, z1] = wallPt(t1);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0), rot = -Math.atan2(z1 - z0, x1 - x0);
      if (Math.abs(mz) < 9) continue; // қақпа орны
      out.push({ mx, mz, len, rot, i });
    }
    return out;
  }, []);
  const profile = useMemo(() => { // трапеция: стилобат + қабырға
    // төменгі ≈3,6 м — бүгін сақталған биіктіктің төменгі шегі (3–6 м, R04; B09; AS) → «қазба»; жоғарғы бөлік — болжам
    const lo = new THREE.Shape(); lo.moveTo(-5, 0); lo.lineTo(5, 0); lo.lineTo(4.2, 2.5); lo.lineTo(2.2, 2.5); lo.lineTo(2.0, 3.6); lo.lineTo(-2.0, 3.6); lo.lineTo(-2.2, 2.5); lo.lineTo(-4.2, 2.5); lo.closePath();
    const hi = new THREE.Shape(); hi.moveTo(-2.0, 3.6); hi.lineTo(2.0, 3.6); hi.lineTo(1.6, 8); hi.lineTo(-1.6, 8); hi.closePath(); return { lo, hi };
  }, []);
  useMemo(() => { segs.forEach((s) => addBox(s.mx, s.mz, s.len / 2 + 0.5, 4.5, s.rot)); }, [segs]);
  const merlonGeo = useMemo(() => new RoundedBoxGeometry(1.2, 1, 3, 2, 0.14), []);
  const merlonMats = useMemo(() => { const out = []; const g = new THREE.Matrix4(), l = new THREE.Matrix4(); segs.forEach((s) => { g.makeRotationY(s.rot).setPosition(s.mx, 0, s.mz); for (let k = 0; k < Math.floor(s.len / 2.2); k++) { l.makeTranslation(-s.len / 2 + 1.1 + k * 2.2, 8.5, 0); out.push(new THREE.Matrix4().multiplyMatrices(g, l)); } }); return out; }, [segs]);
  return (
    <group>
      {segs.map((s) => (
        <group key={s.i} position={[s.mx, 0, s.mz]} rotation={[0, s.rot, 0]}>
          <Part id="wall" info="city_wall" status="excavated" material={mats.mud} rotation={[0, Math.PI / 2, 0]} position={[-s.len / 2 - 0.3, 0, 0]}>
            <extrudeGeometry args={[profile.lo, { depth: s.len + 0.6, bevelEnabled: false }]} />
          </Part>
          <Part id="wall" info="wall_height" status="hypothesis" material={mats.mud} rotation={[0, Math.PI / 2, 0]} position={[-s.len / 2 - 0.3, 0, 0]}>
            <extrudeGeometry args={[profile.hi, { depth: s.len + 0.6, bevelEnabled: false }]} />
          </Part>
        </group>
      ))}
      {/* бойницалы жоғарғы жиек — болжам; барлығы бір InstancedMesh (бұрын әрқайсысы жеке тор еді) */}
      <InstPart id="wall" info="battlement" status="hypothesis" material={mats.mud} geometry={merlonGeo} matrices={merlonMats} />
      {[-0.3, -0.16, 0.16, 0.3].map((t) => { const [x, z] = wallPt(t); return <Tower key={t} x={x} z={z} mats={mats} />; })}
      <Gate mats={mats} open={gateOpen} />
      <Moat mats={mats} />
    </group>
  );
}
const towerDetail = (() => {
  const r = 5.2, merl = [], slits = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const g = new RoundedBoxGeometry(1.0, 0.9, 0.7, 2, 0.25); g.rotateY(-a); g.translate(Math.cos(a) * r * 0.78, 11.4, Math.sin(a) * r * 0.78); merl.push(g); }
  for (let i = 0; i < 8; i++) for (const y of [3.2, 7.4]) { const a = (i / 8) * Math.PI * 2 + 0.2; const g = new THREE.PlaneGeometry(0.28, 1.2); g.rotateY(Math.PI / 2 - a); g.translate(Math.cos(a) * (y < 5 ? r * 0.97 : r * 0.9) + 0.0, y, Math.sin(a) * (y < 5 ? r * 0.97 : r * 0.9)); slits.push(g); }
  const strip = (l) => l.map((g) => { const n = g.index ? g.toNonIndexed() : g; Object.keys(n.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); }); return n; });
  return { merl: mergeGeometries(strip(merl)), slits: mergeGeometries(strip(slits)) };
})();
const slitMat = new THREE.MeshBasicMaterial({ color: '#2a1a10', side: THREE.DoubleSide });
function Tower({ x, z, mats, r = 5.2 }) {
  useMemo(() => addBox(x, z, r, r), []);
  return (
    <group position={[x, 0, z]}>
      <Part id="wall" info="tower" status="excavated" material={mats.mud} position={[0, 1.8, 0]}><cylinderGeometry args={[r * 0.94, r, 3.6, 40]} /></Part>
      <Part id="wall" info="wall_height" status="hypothesis" material={mats.mud} position={[0, 6.3, 0]}><cylinderGeometry args={[r * 0.85, r * 0.94, 5.4, 40]} /></Part>
      <Part id="wall" info="tower" status="hypothesis" material={mats.mud} position={[0, 9.1, 0]} rotation={[Math.PI / 2, 0, 0]} edges={false}><torusGeometry args={[r * 0.86, 0.22, 10, 40]} /></Part>
      <Part id="wall" info="tower" status="hypothesis" material={mats.mud} position={[0, 10, 0]}><cylinderGeometry args={[r * 0.8, r * 0.85, 2, 40]} /></Part>
      <Part id="wall" info="tower" status="hypothesis" material={mats.mud} geometry={towerDetail.merl} edges={false} />
      <mesh geometry={towerDetail.slits} material={slitMat} />
      <Part id="wall" info="tower" status="hypothesis" material={mats.plaster} position={[0, 11.0, 0]} edges={false}><sphereGeometry args={[r * 0.62, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></Part>
    </group>
  );
}
// СШ қақпасы: екі мұнара арасындағы ~20 м дәліз, өткел 5–6 м
// Солтүстік қақпа (R05g, R06g, B09): дәліз 20–25 × 5 м; кеш кезеңде өткел күйдірілген кірпіш діңгектермен 2,75 м-ге дейін тарылған;
// ерте кезеңде өзен малтатасымен төселген; 16 м ішкерірек — екінші (ішкі) қақпа; сырты күйдірілген кірпішпен қапталған. Жапқыштар — болжам.
function GateLeaves({ x, pw, open, mats, studs }) {
  const L = useRef(), R = useRef();
  useFrame(() => { const a = open ? 1.35 : 0; if (L.current) { L.current.rotation.y = THREE.MathUtils.lerp(L.current.rotation.y, -a, 0.04); R.current.rotation.y = -L.current.rotation.y; } });
  const leaf = (sd) => (
    <>
      {[0, 1, 2, 3].map((k) => <Part key={k} id="gate" info="gate_leaf" status="hypothesis" material={mats.wood} position={[0.08, 2.6 + (k % 2) * 0.05, -sd * (pw / 4) * (0.25 + k * 0.5) / 1]} edges={false}><softBoxGeometry args={[0.16, 5.2, pw / 8 - 0.03]} /></Part>)}
      {[1.0, 2.6, 4.2].map((y) => <mesh key={y} position={[0.18, y, -sd * pw / 4]} material={mats.dark}><boxGeometry args={[0.05, 0.16, pw / 2 - 0.1]} /></mesh>)}
      {studs && [1.0, 2.6, 4.2].flatMap((y) => [0.2, 0.5, 0.8].map((t) => <mesh key={y + '_' + t} position={[0.22, y, -sd * pw / 2 * t]} material={mats.dark}><sphereGeometry args={[0.05, 8, 6]} /></mesh>))}
    </>
  );
  return (
    <group position={[x, 0, 0]}>
      <group position={[0, 0, -pw / 2]} ref={L}>{leaf(-1)}</group>
      <group position={[0, 0, pw / 2]} ref={R}>{leaf(1)}</group>
    </group>
  );
}
function Gate({ mats, open }) {
  const { x, z } = PLAN.gate; const L = 22, gw = 5.0, pw = 2.75;
  useMemo(() => {
    addBox(x - 2, -gw / 2 - 3, L / 2, 3); addBox(x - 2, gw / 2 + 3, L / 2, 3);
    addBox(x + 8, 0, 0.3, pw / 2, 0, 'gate'); addBox(x - 8, 0, 0.3, pw / 2, 0, 'gate');
    for (const gx of [x + 8, x - 8]) for (const sd of [-1, 1]) addBox(gx, sd * (pw / 2 + (gw - pw) / 4), 0.6, (gw - pw) / 4);
    for (const sd of [-1, 1]) addBox(x + 6, sd * (gw / 2 + 4.5), 5, 5);
  }, []);
  return (
    <group position={[x - 2, 0, z]}>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          {/* дәліз қабырғалары 5,5–8 м сақталған (R05g): төменгі 5,5 м — қазба, жоғары — болжам */}
          <Part id="gate" info="gate_corridor" status="excavated" material={mats.mud} position={[0, 2.75, sd * (gw / 2 + 3)]}><softBoxGeometry args={[L, 5.5, 6]} /></Part>
          <Part id="gate" info="wall_height" status="hypothesis" material={mats.mud} position={[0, 7.25, sd * (gw / 2 + 3)]}><softBoxGeometry args={[L, 3.5, 6]} /></Part>
          <Part id="gate" info="gate_tower" status="excavated" material={mats.mud} position={[8, 2.75, sd * (gw / 2 + 4.5)]}><cylinderGeometry args={[4.5, 4.9, 5.5, 36]} /></Part>
          <Part id="gate" info="wall_height" status="hypothesis" material={mats.mud} position={[8, 7.8, sd * (gw / 2 + 4.5)]}><cylinderGeometry args={[4.2, 4.5, 4.6, 36]} /></Part>
          {/* сыртқы қаптама: күйдірілген кірпіш, өткелден төмен — сатылы (R06g) */}
          {[0, 1, 2].map((k) => <Part key={k} id="gate" info="gate_facing" status="excavated" material={mats.brick} position={[8, 0.35 + k * 0.5, sd * (gw / 2 + 4.5)]} edges={false}><cylinderGeometry args={[5.05 - k * 0.08, 5.15 - k * 0.08, 0.5, 36]} /></Part>)}
          {/* мұнара: екі қабатты, күмбезді (B09) — пішіні болжам */}
          <Part id="gate" info="gate_tower" status="hypothesis" material={mats.mud} position={[8, 11.2, sd * (gw / 2 + 4.5)]}><cylinderGeometry args={[4.0, 4.2, 1.2, 36]} /></Part>
          <Part id="gate" info="gate_tower" status="hypothesis" material={mats.mud} position={[8, 11.8, sd * (gw / 2 + 4.5)]}><sphereGeometry args={[3.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></Part>
          {[0, 1, 2, 3, 4, 5].map((k) => { const a = (k / 6) * Math.PI * 2; return <mesh key={k} position={[8 + Math.cos(a) * 4.25, 8.4, sd * (gw / 2 + 4.5) + Math.sin(a) * 4.25]} rotation={[0, -a, 0]} material={mats.dark}><boxGeometry args={[0.12, 0.9, 0.28]} /></mesh>; })}
          {/* кірпіш діңгектер — өткелді 2,75 м-ге тарылтады (сыртқы және ішкі қақпа) */}
          {[8, -8].map((gx) => <Part key={gx} id="gate" info="gate_post" status="excavated" material={mats.brick} position={[gx, 1.6, sd * (pw / 2 + (gw - pw) / 4)]} edges={false}><softBoxGeometry args={[1.2, 3.2, (gw - pw) / 2 + 0.02]} /></Part>)}
        </group>
      ))}
      <Part id="gate" info="gate_corridor" status="hypothesis" material={mats.mud} position={[0, 8.2, 0]}><softBoxGeometry args={[L, 1.6, gw]} /></Part>
      {/* ерте өткел: өзен малтатасы, ені 3,4 м (R06g) */}
      <Part id="gate" info="gate_paving" status="excavated" material={mats.cobble} position={[0, 0.06, 0]} edges={false}><boxGeometry args={[L + 2, 0.1, 3.4]} /></Part>
      <GateLeaves x={10} pw={pw} open={open} mats={mats} studs />
      <GateLeaves x={-6} pw={pw} open={open} mats={mats} />
    </group>
  );
}
function Moat({ mats }) {
  // ор: ені 15–20 м, тереңдігі 3–5 м (AS; B09; Рұзбихан с. 140: «қазақтарды өткізбейтін ор»). Жер тегіс болғандықтан —
  // ортасы күңгірт жолақ + екі жағында аласа үйінді; қақпа алдында — қазбада табылған кірпіш көпір (ені 3,85 м; R06g).
  const parts = useMemo(() => {
    const mk = (ta, tb) => { const pts = []; const n = 40; for (let i = 0; i <= n; i++) { const t = ta + (tb - ta) * (i / n); pts.push(new THREE.Vector2(WALL.cx + (WALL.a + 16) * Math.cos(t), WALL.cz + (WALL.b + 16) * Math.sin(t))); } return pts; };
    const tg = Math.asin(4 / (WALL.b + 16));
    return [mk(WALL.t0, -tg), mk(tg, WALL.t1)].map((pts) => {
      const pos = [], col = [], idx = []; const W = 8;
      pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; const tx = q.x - o.x, tz = q.y - o.y, L = Math.hypot(tx, tz); const nx = -tz / L, nz = tx / L;
        [-1, -0.55, 0, 0.55, 1].forEach((k) => { pos.push(p.x + nx * W * k, Math.abs(k) > 0.9 ? 0.35 : 0.04, p.y + nz * W * k); const c = Math.abs(k) > 0.9 ? 0.95 : Math.abs(k) > 0.5 ? 0.78 : 0.6; col.push(c, c * 0.93, c * 0.82); });
        if (i) { const a0 = (i - 1) * 5, a1 = i * 5; for (let k = 0; k < 4; k++) idx.push(a0 + k, a1 + k, a0 + k + 1, a0 + k + 1, a1 + k, a1 + k + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
    });
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b39a74', vertexColors: true, roughness: 1, side: THREE.DoubleSide }), []);
  const [bx] = [WALL.cx + (WALL.a + 16)];
  return (
    <group>
      {parts.map((g, i) => <Part key={i} id="wall" info="moat" status="excavated" material={m} geometry={g} edges={false} />)}
      <Part id="gate" info="bridge" status="excavated" material={mats.brick} position={[bx, 0.12, 0]} edges={false}><softBoxGeometry args={[16.5, 0.24, 3.85]} /></Part>
      {[-1, 1].map((sd) => <Part key={sd} id="gate" info="bridge" status="hypothesis" material={mats.brick} position={[bx, 0.45, sd * 1.95]} edges={false}><softBoxGeometry args={[16.5, 0.5, 0.25]} /></Part>)}
    </group>
  );
}
function Torch({ position }) {
  const fl = useRef();
  useFrame(({ clock }) => { if (fl.current) fl.current.intensity = 6 + Math.sin(clock.elapsedTime * 13) * 1.2 + Math.sin(clock.elapsedTime * 7.3) * 0.8; });
  return (
    <group position={position}>
      <mesh castShadow><cylinderGeometry args={[0.06, 0.08, 0.8, 8]} /><meshStandardMaterial color="#3a2414" /></mesh>
      <mesh position={[0, 0.5, 0]}><coneGeometry args={[0.16, 0.45, 12]} /><meshStandardMaterial color="#ffd27a" emissive="#ff8a2a" emissiveIntensity={5} toneMapped={false} /></mesh>
      <pointLight ref={fl} position={[0, 0.7, 0]} distance={14} color="#ff9b45" intensity={6} />
      <Sparkles count={8} scale={[0.4, 1.2, 0.4]} position={[0, 1, 0]} size={4} speed={1.2} color="#ffb060" />
    </group>
  );
}

// ---------- ғимараттар ----------
function Mosque({ mats, open }) {
  const P = PLAN.mosque;
  useMemo(() => courtColliders(P, 'mosque'), []);
  // михраб бөлігі 31×12 м, 5 неф 2 қатар (S16, 98–99); күмбездер: орталық Ø6 м + 8 × Ø3 м — Смагуловтың реконструкция нұсқасы (рис. 5) → болжам
  return (
    <group position={[P.x, 0, P.z]} rotation={[0, P.face, 0]}>
      <CourtyardBuilding id="mosque" w={P.w} d={P.d} h={P.h} cw={P.cw} cd={P.cd} mats={mats} />
      <Dome id="mosque" info="mosque_dome_main" mats={mats} position={[-P.w / 2 + 6, P.h, 0]} r={3} drumH={1.4} status="hypothesis" ribs={16} tiled />
      {[-12, -8, 8, 12].flatMap((z) => [[-P.w / 2 + 3.5, z], [-P.w / 2 + 8.5, z]]).map(([x, z], i) => <Dome key={i} id="mosque" info="mosque_dome_small" mats={mats} position={[x, P.h, z]} r={1.5} drumH={0.6} status="hypothesis" />)}
      <Pishtaq id="mosque" mats={mats} position={[0, 0, P.d / 2]} W={7.2} H={P.h + 3} archW={3.6} archH={P.h} open={open} fragment="rightPylon" />{/* портал 7,2 м, айван 3,6 м (S16, с. 96) */}
    </group>
  );
}
function Khanaka({ mats, open }) {
  const P = PLAN.khanaka;
  useMemo(() => courtColliders(P, 'khanaka'), []);
  return (
    <group position={[P.x, 0, P.z]} rotation={[0, P.face, 0]}>
      <CourtyardBuilding id="khanaka" w={P.w} d={P.d} h={P.h} cw={P.cw} cd={P.cd} mats={mats} />
      <Dome id="khanaka" mats={mats} position={[0, P.h, -P.d / 2 + 6]} r={4} drumH={1.6} status="hypothesis" ribs={12} tiled />
      <Pishtaq id="khanaka" mats={mats} position={[0, 0, P.d / 2]} W={13} H={P.h + 1.2} archW={7} archH={P.h - 1} open={open} />{/* «не высокий портал с широким айваном» (S16, с. 103) */}
    </group>
  );
}
function Madrasa({ mats, open }) {
  const P = PLAN.madrasa;
  useMemo(() => courtColliders(P, 'madrasa'), []);
  return (
    <group position={[P.x, 0, P.z]} rotation={[0, P.face, 0]}>
      <CourtyardBuilding id="madrasa" w={P.w} d={P.d} h={P.h} cw={P.cw} cd={P.cd} mats={mats} />
      <Pishtaq id="madrasa" mats={mats} position={[0, 0, P.d / 2]} W={11} H={P.h + 5} archW={2.5} archH={P.h + 1.5} open={open} />{/* айван 2,5 × 2,25 м; высокая арка — «можно предполагать» (S16, с. 111) */}
      {/* екі мұнара (негізі ~3,3 м); биіктігі — болжам; Уасыфи «тербелетін мұнаралар» деп жазған */}
      <Minaret id="madrasa" mats={mats} position={[-7.2, 0, P.d / 2 + 0.2]} baseR={1.65} height={15} status="text" />
      <Minaret id="madrasa" mats={mats} position={[7.2, 0, P.d / 2 + 0.2]} baseR={1.65} height={15} status="text" />
      {/* цоколь 1,2 м, баспалдақ 3,3×4,5 м, екі жағында 12×7 м алаңдар (S16, 111) */}
      <Part id="madrasa" info="madrasa_stairs" status="excavated" material={mats.brick} position={[0, 0.6, P.d / 2 + 2.25]}><softBoxGeometry args={[3.3, 1.2, 4.5]} /></Part>
      {[-1, 1].map((sd) => <Part key={sd} id="madrasa" status="excavated" material={mats.brick} position={[sd * 9.5, 0.5, P.d / 2 + 3.5]}><softBoxGeometry args={[12, 1, 7]} /></Part>)}
    </group>
  );
}

// Тұрғын үйлер: ауласы бар шикі кірпіш үйлер (жазық төбе, сәкі, тандыр — болжам)
// ---------- кәріз, бау, су ----------
const waterMat = new THREE.MeshStandardMaterial({ color: '#3fb6c4', emissive: '#2aa7c0', emissiveIntensity: 0.6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.9 });
function Kariz() {
  // шахталар ~12–15 м сайын, диаметрі ~5 м үйінді
  const shafts = useMemo(() => Array.from({ length: 9 }, (_, i) => [245 + i * 0.4 * 13, -95 + i * 13]), []);
  const flow = useRef();
  useFrame(({ clock }) => { if (flow.current) flow.current.material.emissiveIntensity = 0.55 + Math.sin(clock.elapsedTime * 2) * 0.15; });
  return (
    <group>
      {shafts.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Part id="kariz" info="kariz_shaft" status="excavated" material={new THREE.MeshStandardMaterial({ color: '#b39468', roughness: 1 })} position={[0, 0.5, 0]}><torusGeometry args={[2.2, 1.0, 10, 24]} /></Part>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}><circleGeometry args={[1.2, 24]} /><primitive object={waterMat} attach="material" /></mesh>
        </group>
      ))}
      {/* кәріз аузынан бауға арық */}
      <mesh ref={flow} position={[272, 0.08, 18]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat}><planeGeometry args={[1.6, 40]} /></mesh>
    </group>
  );
}
function Charbagh() {
  const trees = useMemo(() => { const out = []; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) out.push([258 + i * 9, 45 + k * 9, (i * 7 + k * 3) % 5]); return out; }, []);
  return (
    <group>
      <mesh position={[272, 0.1, 58]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat}><planeGeometry args={[1.4, 40]} /></mesh>
      <mesh position={[272, 0.1, 58]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={waterMat}><planeGeometry args={[1.4, 40]} /></mesh>
      <mesh position={[272, 0.12, 58]} rotation={[-Math.PI / 2, 0, 0]} material={waterMat}><circleGeometry args={[3, 32]} /></mesh>
      {trees.map(([x, z, s], i) => <Tree key={i} position={[x, 0, z]} seed={i * 97 + 5} kind={s < 2 ? 'poplar' : 'elm'} />)}
    </group>
  );
}

// ---------- ағаштар (билборд жапырақтар) ----------
function billboard(shader) {
  shader.vertexShader = 'attribute vec2 corner;\n' + shader.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );\n mvPosition.xy += corner * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));\n gl_Position = projectionMatrix * mvPosition;');
}
const leafMats = {};
function leafMat(color) { if (!leafMats[color]) { const m = new THREE.MeshStandardMaterial({ map: leafTex(), vertexColors: true, alphaTest: 0.45, color, side: THREE.DoubleSide, roughness: 0.9, emissive: new THREE.Color(color), emissiveIntensity: 0.08 }); m.onBeforeCompile = billboard; m.customProgramCacheKey = () => 'bb'; leafMats[color] = m; } return leafMats[color]; }
let leafDepthM; function leafDepth() { if (!leafDepthM) { leafDepthM = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: leafTex(), alphaTest: 0.45 }); leafDepthM.onBeforeCompile = billboard; leafDepthM.customProgramCacheKey = () => 'bbd'; } return leafDepthM; }
function canopy(seed, R, h, cards) {
  const r = rng(seed); const pos = [], nor = [], uv = [], col = [], corner = [], idx = []; let v = 0;
  for (let k = 0; k < cards; k++) {
    const dir = new THREE.Vector3(r() - .5, (r() - .5) * h, r() - .5).normalize(); const depth = Math.pow(r(), 0.6);
    const p = dir.clone().multiply(new THREE.Vector3(R, R * h, R)).multiplyScalar(0.4 + depth * 0.6);
    const n = p.clone().normalize().lerp(new THREE.Vector3(0, 1, 0), 0.25).normalize();
    const s = 0.55 + r() * 0.4, rot = r() * 6.28, cs = Math.cos(rot), sn = Math.sin(rot); const ao = THREE.MathUtils.clamp(0.45 + depth * 0.45 + (p.y / (R * h)) * 0.25, 0.35, 1.1);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push((a + 1) / 2, (b + 1) / 2); col.push(ao, ao, ao * .96); corner.push((a * cs - b * sn) * s, (a * sn + b * cs) * s); }
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(corner, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R * h * 2); return g;
}
function Tree({ position, seed, kind, scale = 1 }) {
  const cfg = kind === 'poplar' ? { R: 1.6, h: 3.2, trunk: 3, cards: 150, color: '#e9b23e' } : { R: 2.5, h: 0.9, trunk: 1.5, cards: 190, color: '#a9c46a' };
  const geo = useMemo(() => canopy(seed, cfg.R, cfg.h, cfg.cards), [seed]);
  const geo2 = useMemo(() => canopy(seed + 7, cfg.R * 0.62, cfg.h, 80), [seed]);
  const r = useMemo(() => rng(seed), [seed]); const br = useMemo(() => Array.from({ length: 4 }, (_, i) => ({ a: i * 1.57 + r() * 0.8, t: 0.55 + r() * 0.35, l: 1.1 + r() * 0.6 })), [seed]);
  const sway = useRef(); const ph = (seed % 100) / 10;
  useFrame(({ clock }) => { if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + ph) * 0.02; });
  const top = cfg.trunk + cfg.R * cfg.h * 0.55;
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, cfg.trunk / 2, 0]} material={barkMat}><cylinderGeometry args={[0.14, 0.26, cfg.trunk, 9]} /></mesh>
      <mesh position={[0, 0.12, 0]} material={barkMat}><coneGeometry args={[0.42, 0.3, 9]} /></mesh>
      {br.map((b, i) => <group key={i} position={[0, cfg.trunk * 0.85, 0]} rotation={[0, b.a, b.t]}><mesh castShadow position={[0, b.l / 2, 0]} material={barkMat}><cylinderGeometry args={[0.05, 0.11, b.l, 6]} /></mesh></group>)}
      <group ref={sway} position={[0, top, 0]}>
        <mesh geometry={geo} material={leafMat(cfg.color)} customDepthMaterial={leafDepth()} castShadow frustumCulled={false} />
        <mesh geometry={geo2} position={[0, -cfg.R * 0.5, 0]} material={leafMat('#93b25a')} customDepthMaterial={leafDepth()} castShadow frustumCulled={false} />
      </group>
    </group>
  );
}
const barkMat = new THREE.MeshStandardMaterial({ color: '#5c4030', roughness: 1 });

// Құлаған жапырақтар — шынайы жапырақ пішіні (бау маңында ғана)
function FallingLeaves({ center = [272, 0, 58] }) {
  const ref = useRef(); const n = 60;
  const data = useMemo(() => { const r = rng(3); return Array.from({ length: n }, () => ({ x: (r() - .5) * 40, y: r() * 12, z: (r() - .5) * 40, s: .4 + r() * .6, ph: r() * 6 })); }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => { const c = new THREE.Color(); data.forEach((d, i) => ref.current.setColorAt(i, c.set(i % 3 ? '#e2a034' : '#c9582a'))); ref.current.instanceColor.needsUpdate = true; }, []);
  useFrame(({ clock }, dt) => {
    data.forEach((d, i) => { d.y -= dt * 0.8 * d.s; if (d.y < 0.05) d.y = 12; const t = clock.elapsedTime * 0.9 + d.ph; m.compose(new THREE.Vector3(center[0] + d.x + Math.sin(t) * 1.2, d.y, center[2] + d.z + Math.cos(t * .7)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t) * 1.2, t * .5, Math.cos(t) * .8)), new THREE.Vector3(1, 1, 1)); ref.current.setMatrixAt(i, m); });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[null, null, n]}><planeGeometry args={[0.35, 0.35]} /><meshStandardMaterial map={singleLeafTex()} alphaTest={0.4} side={THREE.DoubleSide} /></instancedMesh>;
}

// ---------- кейіпкер: шәкірт (салынған көз, жыпылықтайды) ----------
function Student({ target, keys, camRef, onPos, openDoors, tele }) {
  const rig = useHeroRig();
  const START = { madrasa: [24, 0, 4], mosque: [10, 0, -88], gate: [195, 0, 0], aul: [256, 0, -7], kariz: [290, 0, -40], chigir: [256, 0, 36], houses: [120, 0, 30] }[new URLSearchParams(location.search).get('at')] || ((q) => q && q.includes(',') ? [+q.split(',')[0], 0, +q.split(',')[1]] : null)(new URLSearchParams(location.search).get('at')) || [238, 0, 0];
  const pos = useRef(new THREE.Vector3(...START));
  const lastTele = useRef(null); const dirV = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.05);
    const ref = rig.root; if (!ref.current) return;
    const p = pos.current; const k = keys.current; const dir = new THREE.Vector3(); let moving = false;
    if (tele && tele !== lastTele.current) { lastTele.current = tele; p.set(tele[0], 0, tele[2]); target.current = null; if (tele[0] > 205) orbit.yaw = 1.57; }
    if (k.w || k.a || k.s || k.d) {
      const fwd = new THREE.Vector3(); camRef.current.getWorldDirection(fwd); fwd.y = 0; fwd.normalize(); const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
      if (k.w) dir.add(fwd); if (k.s) dir.sub(fwd); if (k.d) dir.add(right); if (k.a) dir.sub(right); target.current = null;
    } else if (target.current) { dir.subVectors(target.current, p); dir.y = 0; if (dir.length() < 0.3) target.current = null; }
    if (dir.lengthSq() > 1e-4) {
      dir.normalize(); const wet = inWater(p.x, p.z); const sp = (k.shift ? 13 : 6) * (wet ? 0.5 : 1) * dt; const nx = p.x + dir.x * sp, nz = p.z + dir.z * sp;
      const inB = nx > BASE.x0 + 10 && nx < BASE.x1 - 10 && nz > BASE.z0 + 10 && nz < BASE.z1 - 10;
      if (inB && !blocked(nx, nz, 0.4, openDoors.current)) { p.x = nx; p.z = nz; moving = true; }
      else if (inB && !blocked(nx, p.z, 0.4, openDoors.current)) { p.x = nx; moving = true; }
      else if (inB && !blocked(p.x, nz, 0.4, openDoors.current)) { p.z = nz; moving = true; }
      else target.current = null;
      const yaw = Math.atan2(dir.x, dir.z); let d = yaw - ref.current.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); ref.current.rotation.y += d * Math.min(1, dt * 12);
      dirV.copy(dir);
    }
    ref.current.position.copy(p);
    animateHero(rig, dt, clock.elapsedTime, moving, !!k.shift, p, dirV, inWater(p.x, p.z));
    onPos(p);
  });
  return <HeroModel rig={rig} />;
}

const orbit = { yaw: 0.78, pitch: 0.5, dist: 9 }; if (typeof window !== 'undefined') window.__orbit = orbit;
if (typeof window !== 'undefined' && !window.__orbitBound) {
  window.__orbitBound = true; let drag = null;
  window.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS' && (e.button === 2 || (window.__mode === 'inside' && e.button === 0))) drag = [e.clientX, e.clientY]; });
  window.addEventListener('pointermove', (e) => { if (!drag) return; orbit.yaw -= (e.clientX - drag[0]) * 0.006; orbit.pitch = Math.min(1.3, Math.max(-0.5, orbit.pitch + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; });
  window.addEventListener('pointerup', () => (drag = null));
  window.addEventListener('contextmenu', (e) => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
  window.addEventListener('wheel', (e) => { if (e.target.tagName === 'CANVAS') orbit.dist = Math.min(80, Math.max(window.__mode === 'inside' ? 0.6 : 3.5, orbit.dist * (1 + e.deltaY * 0.001))); }, { passive: true });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyQ') orbit.yaw += 0.12; if (e.code === 'KeyR') orbit.yaw -= 0.12; });
}
const ray = new THREE.Raycaster();
function CameraRig({ mode, player, camRef, focus, room }) {
  const { camera, scene, gl } = useThree();
  useEffect(() => { camRef.current = camera; window.__cam = camera; window.__gl = gl; window.__scene = scene; }, [camera]);
  useEffect(() => { window.__mode = mode; }, [mode]);
  useEffect(() => { camera.fov = mode === 'inside' ? (ROOMS[room]?.inside ? 68 : 40) : 34; camera.updateProjectionMatrix();
    if (mode === 'inside') { const R = ROOMS[room]; orbit.pitch = R?.inside ? 0.22 : (R?.pitch ?? 0.55); orbit.yaw = R?.inside ? 0 : (R?.yaw ?? 0.5); orbit.dist = R?.dist || 8; } else if (mode === 'walk') { orbit.pitch = 0.42; orbit.dist = 10; if (player.current && player.current.x > 205) { orbit.yaw = 1.57; orbit.pitch = 0.26; orbit.dist = 14; } } }, [mode]); // қала сыртынан бастағанда — қақпаға қарап
  const tmp = useMemo(() => new THREE.Vector3(), []); const look = useMemo(() => new THREE.Vector3(80, 0, 0), []);
  useFrame(({ clock }, dt) => {
    if (mode === 'opening') {
      // кіріспе: бұлттардан қалаға баяу түсу (13 с)
      if (camRef.op == null) camRef.op = clock.elapsedTime;
      const k = Math.min(1, (clock.elapsedTime - camRef.op) / 13); const e = 1 - Math.pow(1 - k, 3);
      tmp.set(THREE.MathUtils.lerp(420, 300, e), THREE.MathUtils.lerp(300, 120, e), THREE.MathUtils.lerp(-360, -190, e));
      camera.position.copy(tmp); look.set(110, 0, -10); camera.lookAt(look);
    } else if (mode === 'overview') {
      const t = clock.elapsedTime * 0.03;
      tmp.set(124 + Math.sin(t + 0.9) * 250, 150, -10 + Math.cos(t + 0.9) * 250); camera.position.lerp(tmp, 1 - Math.pow(0.08, dt)); look.lerp(new THREE.Vector3(124, 0, -10), 0.05); camera.lookAt(look);
    } else if (mode === 'map') {
      tmp.set(82, 500, 30); camera.position.lerp(tmp, 1 - Math.pow(0.02, dt)); look.lerp(new THREE.Vector3(82, 0, -8), 1 - Math.pow(0.02, dt)); camera.lookAt(look);
    } else if (mode === 'inside') {
      // бөлме: «қуыршақ үйі» көрінісі — тышқанмен айналдыру (сол/оң батырма), дөңгелекпен жақындату
      const R = ROOMS[room] || ROOMS.house; const [tx, ty, tz] = R.target;
      const dist = Math.min(R.dist * 1.6, Math.max(R.inside ? 0.6 : R.dist * 0.45, orbit.dist));
      const pit = R.inside ? Math.max(-0.5, Math.min(0.6, orbit.pitch)) : Math.max(0.05, Math.min(1.3, orbit.pitch));
      if (R.inside) { // киіз үй: ортада тұрып, жан-жаққа қарау
        tmp.set(tx, ty + 0.15, tz); camera.position.lerp(tmp, 1 - Math.pow(0.001, dt));
        look.set(tx - Math.sin(orbit.yaw) * 3, ty + 0.15 - Math.sin(pit) * 3, tz - Math.cos(orbit.yaw) * 3); camera.lookAt(look);
      } else {
        const hd = Math.cos(pit) * dist; tmp.set(tx + Math.sin(orbit.yaw) * hd, ty + Math.sin(pit) * dist, tz + Math.cos(orbit.yaw) * hd);
        camera.position.lerp(tmp, 1 - Math.pow(0.0005, dt)); look.set(tx, ty, tz); camera.lookAt(look);
      }
    } else if (focus) {
      tmp.set(focus[0] + (focus[3] ?? 22), focus[1] + (focus[4] ?? 20), focus[2] + (focus[5] ?? 28)); camera.position.lerp(tmp, 1 - Math.pow(0.02, dt)); look.lerp(new THREE.Vector3(focus[0], 4, focus[2]), 1 - Math.pow(0.02, dt)); camera.lookAt(look);
    } else {
      const p = player.current; let dist = orbit.dist; const pw = Math.max(0.15, orbit.pitch);
      // камера қабырғаға кірмесін: жоспардағы коллайдерлер бойынша (жылдам, сәулесіз)
      for (let d = dist; d > 1.4; d -= 0.4) { const hdx = Math.cos(pw) * d; const cx = p.x + Math.sin(orbit.yaw) * hdx, cz = p.z + Math.cos(orbit.yaw) * hdx, cy = 1.3 + Math.sin(pw) * d; if (cy > 13 || !blocked(cx, cz, 0.6)) { dist = d; break; } dist = d; }
      const hd = Math.cos(pw) * dist; tmp.set(p.x + Math.sin(orbit.yaw) * hd, p.y + 1.3 + Math.sin(pw) * dist, p.z + Math.cos(orbit.yaw) * hd); camera.position.lerp(tmp, 1 - Math.pow(0.0004, dt)); look.lerp(new THREE.Vector3(p.x, p.y + 1.3, p.z), 1 - Math.pow(0.00005, dt)); camera.lookAt(look);
    }
  });
  return null;
}

const TAMARISKS = (() => { const r = rng(91), out = []; let g = 0; while (out.length < 26 && g++ < 2000) { const x = 222 + r() * 95, z = -112 + r() * 224; if (Math.hypot(x - 262, z + 12) < 14 || Math.hypot(x - 262, z - 46) < 14 || Math.abs(z) < 8) continue; out.push([x, z, 0.8 + r() * 0.6]); } return out; })();
// Қала ішіндегі ағаштар: Рұзбихан «әр түрлі әдемі ағаштар» дейді (с. 140), бірақ түрі белгісіз → аз және болжам ретінде
function CityTrees() {
  // бақтардағы ағаштар + кей аулада бір ағаш (түрі белгісіз → болжам)
  const spots = useMemo(() => {
    const r = rng(23), out = [];
    GARDENS.forEach(([x, z]) => { for (let k = 0; k < 4; k++) out.push([x + (r() - .5) * 8, z + (r() - .5) * 7, 0.8 + r() * 0.35, r() * 6]); });
    TREE_SPOTS.forEach(([x, z]) => out.push([x, z, 0.6 + r() * 0.15, r() * 6])); // кей ауладағы ағаш (түрі белгісіз → болжам)
    [[4, 14], [62, 14]].forEach(([x, z]) => out.push([x, z, 0.9, r() * 6]));
    out.forEach(([x, z]) => addBox(x, z, 0.35, 0.35));
    return out;
  }, []);
  return <InstancedTrees spots={spots} />;
}
const BUILDINGS = [
  { id: 'gate', pos: [PLAN.gate.x - 6, 0, 0], label: 'Солтүстік қақпа' },
  { id: 'madrasa', pos: [PLAN.madrasa.x, 0, PLAN.madrasa.z - PLAN.madrasa.d / 2 - 6], label: 'Медресе' },
  { id: 'khanaka', pos: [PLAN.khanaka.x, 0, PLAN.khanaka.z + PLAN.khanaka.d / 2 + 4], label: 'Хана' },
  { id: 'mosque', pos: [PLAN.mosque.x - PLAN.mosque.d / 2 - 4, 0, PLAN.mosque.z], label: 'Жұма мешіті' },
  { id: 'kariz', pos: [298, 0, -70], label: 'Кәріз', r: 12 },
  { id: 'houses', pos: [120, 0, 22], label: 'Тұрғын үйлер' },
  { id: 'aul', pos: [262, 0, -12], label: 'Ауыл', r: 9 },
];

// жүретін/тұратын адамдар: [түрі, x0, z0, x1, z1, жылдамдық, фаза]
const WALKERS = [
  ['rich', -40, 3, 190, 3, 1.1, 0.1], ['poor', 190, -3, -30, -3, 1.0, 0.4], ['rich', 60, 5, 180, 5, 0.9, 0.7], ['poor', -20, -5, 150, -5, 1.2, 0.2],
  ['poor', 90, 2, 200, 2, 1.0, 0.55], ['rich', 0, -4, 120, -4, 0.8, 0.9],
  ['rich', -30, 28, -10, -32, 0.7, 0.3], ['poor', -40, -22, -5, 18, 0.8, 0.6], ['poor', -24, -38, -24, 36, 0.9, 0.15], ['rich', -24, 32, -24, -36, 0.75, 0.65], ['kazakh', -22, 18, -26, -32, 0.6, 0.35], ['poor', -28.5, 13, -28.5, 13, 0, 0.2, Math.PI / 2], ['rich', -19.5, -17, -19.5, -17, 0, 0.6, -Math.PI / 2], ['rich', -20, -2, -20, -2, 0, 0.1, 0.5], ['poor', -18.6, -3, -18.6, -3, 0, 0.4, -2.6],
  ['rich', 17, -6.4, 17, -6.4, 0, 0.2, Math.PI], ['poor', 49, -6.4, 49, -6.4, 0, 0.6, Math.PI], ['rich', 20.5, -5.6, 20.5, -5.6, 0, 0.8, Math.PI + 0.3],
  ['poor', 21, 8.5, 21, 8.5, 0, 0.3, 0.4], ['rich', 22.3, 9.7, 22.3, 9.7, 0, 0.5, -2.6],
  ['kazakh', 250, -2, 266, -2, 0.7, 0.2], ['kazakh', 258, -20, 258, -20, 0, 0.4, 1.2], ['kazakh', 259.4, -21, 259.4, -21, 0, 0.7, -2.0], ['kazakh', 270, -4, 282, -30, 0.6, 0.5],
  ['poor', 236, -3, 236, -3, 0, 0.3, -1.57], ['kazakh', 284, -40, 296, -24, 0.5, 0.1],
].map(([kind, x0, z0, x1, z1, speed, phase, face]) => ({ kind, x0, z0, x1, z1, speed, phase, face }));
Object.values(TALKERS).forEach((t) => addBox(t.at[0], t.at[1], 0.3, 0.3));
const SMOKE = [[262, 4.6, -12], [276, 3.8, -26], ...SMOKE_SPOTS.map(([x, z]) => [x, 1.0, z])];
const GRASS_EXCLUDE = [[208, 0, 14], [222, 0, 10], [244, 66, 15], [238, -84, 14], [262, -12, 7.5], [276, -26, 6.5], [286, 10, 5], [262, 46, 9], [285, 95, 16], [262, -92, 15], [252, -60, 15], [300, 52, 15], ...canalSamples()];
function Scene({ state, api }) {
  const mats = useMats();
  // барлық шейдерлерді алдын ала жинау: әйтпесе әлсіз компьютерде үйлер «көрінбей» тұрады (тек көлеңкесі)
  const { gl: GL, scene: SC, camera: CAM } = useThree();
  useEffect(() => { let done = false; const fin = () => { if (!done) { done = true; api.ready && api.ready(); } };
    const t = setTimeout(() => { (GL.compileAsync ? GL.compileAsync(SC, CAM) : Promise.resolve(GL.compile(SC, CAM))).then(() => setTimeout(fin, 400)).catch(fin); }, 500);
    const fb = setTimeout(fin, 30000); return () => { clearTimeout(t); clearTimeout(fb); }; }, []);
  const target = useRef(null), keys = useRef({}), camRef = useRef(), player = useRef(new THREE.Vector3(232, 0, 4));
  const openDoors = useRef(new Set());
  useEffect(() => { openDoors.current = new Set(state.open); }, [state.open]);
  useEffect(() => {
    const map = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift' };
    const dn = (e) => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; const k = map[e.code]; if (k) keys.current[k] = true; if (e.code === 'KeyE') api.interact(); };
    const up = (e) => { const k = map[e.code]; if (k) keys.current[k] = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, [api]);
  const lastNear = useRef(null);
  const onPos = (p) => {
    player.current.copy(p); window.__p = p;
    const talk = Object.entries(TALKERS).find(([, t]) => Math.hypot(t.at[0] - p.x, t.at[1] - p.z) < 2.6);
    const door = HOUSE_DOORS.find(([x, z]) => Math.hypot(x - p.x, z - p.z) < 2.6);
    const near = talk ? { id: 'talk:' + talk[0] } : door ? { id: 'house' } : BUILDINGS.find((b) => Math.hypot(b.pos[0] - p.x, b.pos[2] - p.z) < (b.r || 10));
    const id = near ? near.id : null; if (id !== lastNear.current) { lastNear.current = id; api.setNear(id); }
  };
  const inside = state.mode === 'inside';
  const Q = QUALITY[state.quality ?? 1];
  const toon = useMemo(() => new ToonEffect({ outline: 1 }), []);
  const lay = state.layer ? (state.stage ?? 2) : 3; // «білім қабаттары»: 0 бүгін · 1 қазылған · 2 + жазба · 3 толық
  return (
    <>
      <ViewCtx.Provider value={{ layer: state.layer, stage: state.stage ?? 2, hide: !!state.layerHide, built: (id) => state.built(id), inspect: api.inspect, selected: state.selected, hovered: state.hovered, hover: api.hover }}>
      {inside && <Room kind={state.room} mats={mats} lang={state.lang} />}
      <group visible={!inside}>
      <Sky sunPosition={[-160, 14, 110]} turbidity={6} rayleigh={2.2} mieCoefficient={0.005} mieDirectionalG={0.88} />
      {!inside && <fog attach="fog" args={[state.mode === 'map' ? '#f1d2ae' : '#f2c79b', state.mode === 'map' ? 480 : 240, state.mode === 'map' ? 1000 : 720]} />}
      <hemisphereLight args={['#e6eeff', '#9a8060', 1.05]} />
      <directionalLight position={[140, 40, -90]} intensity={0.45} color="#a9c0ff" />
      <Sun player={player} mode={state.mode} size={Q.shadow} />
        <DioramaBase />
        {/* todayH — «Бүгін» қабатында сақталған биіктік: қабырға 3–6 м (R04; B09; AS); мешіт 9–10 қатар кірпіш ≈0,8 м; хана залдары 0,2–0,5 м; медресе цоколі ≈1 м (S16, с. 96, 104, 110) */}
        <group userData={{ todayH: 4.2 }}><CityWall mats={mats} gateOpen={state.open.includes('gate')} /></group>
        <group userData={{ todayH: 0.8 }}><Mosque mats={mats} open={state.open.includes('mosque') ? 1 : 0} /></group>
        <group userData={{ todayH: 0.5 }}><Khanaka mats={mats} open={state.open.includes('khanaka') ? 1 : 0} /></group>
        <group userData={{ todayH: 1.0 }}><Madrasa mats={mats} open={state.open.includes('madrasa') ? 1 : 0} /></group>
        <TodayClip on={lay === 0} />
        {lay === 0 && <Mounds />}
        <Houses mats={mats} addBox={addBox} />
        <KarizSystem mats={mats} xray={state.xray} lang={state.lang} />
      <Karatau />
      <SpringGrass inside={insideWall} blocked={blocked} area={[BASE.x0 + 6, BASE.x1 - 6, BASE.z0 + 6, BASE.z1 - 6]} count={6000} />
      {state.mode !== 'map' && <GrassCarpet key={Q.grass} N={Q.grass} player={player} exclude={GRASS_EXCLUDE} />}
      <Tamarisks spots={TAMARISKS} />
      <Fields plots={[[262, -92, 34, 30, 0.1], [252, -60, 28, 26, 0.05], [300, 52, 30, 34, -0.05]]} />
      <Chigir position={[262, 0, 46]} />
      {lay >= 3 && <>
      <CuteHerd center={[290, 0, -32]} n={16} />
      {[[300, -12, 1.2], [305, -4, 2.6], [296, -1, 0.3]].map(([x, z, r], i) => <Critter key={'h' + i} kind="horse" position={[x, 0, z]} rotation={r} seed={i * 5 + 2} />)}
      {[[228, 18, -1.4], [234, 21, -1.9], [240, 23, -1.2]].map(([x, z, r], i) => <Critter key={'c' + i} kind="camel" position={[x, 0, z]} rotation={r} seed={i * 3 + 9} graze={i !== 1} />)}
      <CozyPeople walkers={Q.people ? WALKERS.filter((w, i) => w.speed === 0 || i < Q.people) : WALKERS} />
      <Shops />
      <Bazaar mats={mats} />
      <MosqueWell mats={mats} />
      <Caravan />
      </>}
      {lay >= 2 && <CityTrees />}
      <Gazelles spots={[[300, 28], [305, 34], [296, 36], [228, -60], [232, -66]]} />
      <Dog player={player} />
      <Eagle />
      {lay >= 3 && <Smoke sources={SMOKE} />}
      {state.mode !== 'map' && <Clouds />}
      <Estates mats={mats} addBox={addBox} />
      {lay >= 1 && <Finds found={state.found || []} player={player} onCollect={api.collect} />}
      <Street />
      <Roads />
      <Aul yurtStage={state.yurtStage} yurtOpen={state.yurtStage >= 9} />
      <group onPointerDown={(e) => { if (state.mode === 'walk' && e.object.name === 'ground') { e.stopPropagation(); target.current = e.point.clone(); } }}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[110, 0.05, 0]} name="ground" visible={false}><planeGeometry args={[420, 240]} /></mesh>
      </group>
      {(state.mode === 'walk' || state.mode === 'map') && <Student target={target} keys={keys} camRef={camRef} onPos={onPos} openDoors={openDoors} tele={state.tele} />}
      {(state.mode === 'map' || state.mode === 'story') && <Trenches lang={state.lang} />}
      {state.mode !== 'story' && state.mode !== 'overview' && state.mode !== 'opening' && <FactMarkers player={player} api={api} labels={state.labels} mode={state.mode} />}
      <PlayerMotes player={player} />
      <Sparkles count={220} scale={[400, 14, 240]} position={[110, 5, 0]} size={5} speed={0.2} color="#ffe2a0" opacity={0.85} />
      </group>
      </ViewCtx.Provider>
      <CameraRig mode={state.mode} player={player} camRef={camRef} focus={state.focus} room={state.room} />
      {!location.search.includes('nofx') && <EffectComposer key={'q' + (state.quality ?? 1)} multisampling={Q.msaa} enableNormalPass={false}>
        {[
          Q.ao && <N8AO key="ao" aoRadius={2.4} intensity={2.0} distanceFalloff={1.1} color="#4a2c18" halfRes quality="performance" />,
          !Q.msaa && <SMAA key="smaa" />,
          Q.bloom && <Bloom key="bloom" intensity={0.85} luminanceThreshold={0.72} luminanceSmoothing={0.35} radius={0.75} mipmapBlur />,
          <primitive key="toon" object={toon} />,
          <HueSaturation key="hs" saturation={0.04} />,
          Q.tilt && <TiltShift2 key="tilt" blur={inside ? 0.04 : 0.08} />,
          <Vignette key="vig" offset={0.28} darkness={0.5} />,
        ].filter(Boolean)}
      </EffectComposer>}
    </>
  );
}

// кейіпкердің айналасында ұшып жүретін жылы жарқыл (атмосфера үшін)
function PlayerMotes({ player }) {
  const g = useRef(); useFrame(() => { if (g.current) g.current.position.lerp(player.current, 0.05); });
  return <group ref={g}><Sparkles count={90} scale={[26, 5, 26]} position={[0, 2.2, 0]} size={7} speed={0.35} color="#ffe6a8" opacity={0.9} noise={1.5} /></group>;
}
// Дерек нүктелері: жылтыраған шар — бас → сол нысанның барлық дәлелдері (карточка)
const FACT_SPOTS = [['bazaar', -24, 22], ['gate', 214, -9], ['wall', 196, -44], ['khanaka', 34, -6], ['madrasa', 24, 9], ['mosque', 12, -96], ['houses', 120, 12], ['kariz', 300, -64], ['aul', 255, -2], ['nature', 270, 80]];
// Қазба орындары (карта мен кіріспеде): бұл жерлер қазылған — қалғаны (кварталдар торы) — болжам
const TRENCHES = [
  { at: [34, -88], kk: '1-қазба · Жұма мешіт · 2005–2007', ru: 'Раскоп 1 · Жума-мечеть · 2005–2007', en: 'Trench 1 · Friday mosque · 2005–2007', src: 'S16; R05a' },
  { at: [34, -30], kk: '3-қазба · хана, кейін кархана · 2004–2010', ru: 'Раскоп 3 · ханака, затем кархана · 2004–2010', en: 'Trench 3 · khanaka, later karkhana · 2004–2010', src: 'S16' },
  { at: [24, 26], kk: 'Медресе · 2006', ru: 'Медресе · 2006', en: 'Madrasa · 2006', src: 'R06md' },
  { at: [6, 40], h: 27, kk: '4-қазба · тұрғын үйлер · 2009 (медресенің маңы)', ru: 'Раскоп 4 · жилые дома · 2009 (у медресе)', en: 'Trench 4 · houses · 2009 (near the madrasa)', src: 'R09p' },
  { at: [212, 0], kk: 'СШ қақпа · 2005–2006', ru: 'СВ ворота · 2005–2006', en: 'NE gate · 2005–2006', src: 'R05g; R06g' },
];
const OUTLINE = new THREE.MeshBasicMaterial({ color: '#34a853', transparent: true, opacity: 0.85, depthWrite: false });
function Outline({ x, z, w, d }) { // қазылған ғимараттың контуры (жерде, жасыл)
  return [[0, -d / 2, w, 0.6], [0, d / 2, w, 0.6], [-w / 2, 0, 0.6, d], [w / 2, 0, 0.6, d]].map(([a, b, sw, sd], k) => <mesh key={k} position={[x + a, 0.4, z + b]} material={OUTLINE}><boxGeometry args={[sw, 0.5, sd]} /></mesh>);
}
// «Бүгін»: қазылған ғимараттар сақталған биіктікке дейін қиылады (жергілікті clipping), қалғаны жасырылады
const clipCache = new Map();
function TodayClip({ on }) {
  const { scene, gl } = useThree(); const acc = useRef(1);
  useEffect(() => { gl.localClippingEnabled = true; }, [gl]);
  useFrame((_, dt) => {
    acc.current += dt; if (acc.current < 0.25) return; acc.current = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
      let p = o, h = null; while (p) { if (p.userData && p.userData.todayH != null) { h = p.userData.todayH; break; } p = p.parent; }
      if (h == null) return; const m = o.material;
      if (on) {
        if (m.userData.__clipH === h || !m.visible) return; const base = m.userData.__orig || m; const key = base.uuid + ':' + h;
        let c = clipCache.get(key);
        if (!c) { c = base.clone(); c.onBeforeCompile = base.onBeforeCompile; c.customProgramCacheKey = base.customProgramCacheKey; c.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), h)]; c.clipShadows = true; c.side = THREE.DoubleSide; c.userData = { __clipH: h, __orig: base }; clipCache.set(key, c); }
        o.material = c;
      } else if (m.userData.__orig) o.material = m.userData.__orig;
    });
  });
  return null;
}
// «Бүгін»: кварталдар — төбешіктер, көшелер — олардың арасындағы ойыстар (S16, с. 94). Төбешік биіктігі шартты.
function Mounds() {
  // бір біріккен жер бедері: әр учаскеге гаусс төбешігі, көршілері қосылып, көшелер ойыс болып қалады
  const geo = useMemo(() => {
    const r = rng(77); const parts = [];
    LOTS.forEach((L) => {
      const cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2, hx = (L.x1 - L.x0) * 0.62, hz = (L.z1 - L.z0) * 0.62;
      const h = L.kind === 'garden' || L.kind === 'guzar' ? 0.3 + r() * 0.2 : 0.8 + r() * 0.8;
      const g = new THREE.PlaneGeometry(2, 2, 12, 12).rotateX(-Math.PI / 2); const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) { const u = p.getX(k), v = p.getZ(k); const e = Math.exp(-2.2 * (u * u + v * v)); p.setXYZ(k, cx + u * hx, -0.08 + h * e + (r() - 0.5) * 0.05 * e, cz + v * hz); }
      g.computeVertexNormals(); parts.push(g);
    });
    const m = mergeGeometries(parts); m.computeVertexNormals(); return m;
  }, []);
  const mat = useMemo(() => triplanar(new THREE.MeshStandardMaterial({ map: phTex('dirt_floor_diff_1k'), color: dirtTint('#d8bb92'), roughness: 1, emissive: '#3a2410', emissiveIntensity: 0.1 }), 7), []);
  return <mesh geometry={geo} material={mat} receiveShadow castShadow />;
}
function Trenches({ lang }) {
  const outlines = [PLAN.mosque, PLAN.khanaka, PLAN.madrasa].map((b, i) => <Outline key={'o' + i} x={b.x} z={b.z} w={b.w + 2} d={b.d + 2} />);
  // өлшенген жол: СВ қақпа → Регистан жиегі ≈200 м (S16, с. 94; R06m) — картада пунктир
  const RT = { ru: 'Ворота → Регистан ≈ 200 м', kk: 'Қақпа → Регистан ≈ 200 м', en: 'Gate → Registan ≈ 200 m' };
  const dash = []; for (let x = PLAN.square.x + PLAN.square.w / 2; x < PLAN.gate.x - 4; x += 8) dash.push(x);
  const route = (
    <group key="route">
      {dash.map((x) => <mesh key={x} position={[x + 2.5, 0.35, 0]}><boxGeometry args={[5, 0.2, 1.1]} /><meshBasicMaterial color="#c2612c" /></mesh>)}
      <Html position={[(PLAN.square.x + PLAN.square.w / 2 + PLAN.gate.x) / 2, 4, 0]} center zIndexRange={[5, 0]}><div className="trench-pin route"><b>↔ {RT[lang] || RT.ru}</b><small>S16, с. 94; R06m</small></div></Html>
    </group>
  );
  return [route, ...outlines, ...TRENCHES.map((t, i) => (
    <group key={i} position={[t.at[0], 0, t.at[1]]}>
      <mesh position={[0, (t.h || 18) / 2, 0]}><cylinderGeometry args={[0.35, 0.35, t.h || 18, 8]} /><meshBasicMaterial color="#34a853" transparent opacity={0.75} /></mesh>
      <Html position={[0, (t.h || 18) + 1, 0]} center zIndexRange={[5, 0]}><div className="trench-pin"><b>⛏ {t[lang] || t.ru}</b><small>{t.src}</small></div></Html>
    </group>
  ))];
}
function FactMarkers({ player, api, labels, mode }) {
  const refs = useRef([]); const [near, setNear] = React.useState(null);
  // белгі: қалқып тұрған «дерек тақтасы» (пергамент + «i»), жерде жұмсақ жарық шеңбер
  const card = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 0.35, roughness: 0.6 }), []);
  const ink = useMemo(() => new THREE.MeshStandardMaterial({ color: '#7a3f1f', roughness: 0.5 }), []);
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.35, depthWrite: false }), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; let best = null, bd = 18;
    FACT_SPOTS.forEach(([id, x, z], i) => { const g = refs.current[i]; if (g) { g.position.y = 2.2 + Math.sin(t * 1.6 + i) * 0.12; g.rotation.y = Math.atan2(window.__cam ? window.__cam.position.x - x : 0, window.__cam ? window.__cam.position.z - z : 1); } const d = Math.hypot(player.current.x - x, player.current.z - z); if (d < bd) { bd = d; best = id; } });
    if (best !== near) setNear(best);
  });
  return FACT_SPOTS.map(([id, x, z], i) => (
    <group key={id} position={[x, 0, z]}>
      <group ref={(el) => (refs.current[i] = el)} onClick={(e) => { e.stopPropagation(); api.inspect(null, id); }} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
        <mesh material={card}><softBoxGeometry args={[0.62, 0.78, 0.1]} /></mesh>
        <mesh material={ink} position={[0, 0.2, 0.06]}><sphereGeometry args={[0.07, 14, 10]} /></mesh>
        <mesh material={ink} position={[0, -0.1, 0.06]}><capsuleGeometry args={[0.05, 0.26, 4, 10]} /></mesh>
        {near === id && mode !== 'map' && <Html position={[0, 0.7, 0]} center><div className="fact-pin" onClick={() => api.inspect(null, id)}>✦ {labels?.[id] || id}</div></Html>}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} material={glow}><ringGeometry args={[0.7, 1.1, 32]} /></mesh>
    </group>
  ));
}

// Сапа: 2 — әдемі, 1 — қалыпты, 0 — жылдам
export const QUALITY = [
  { dpr: 0.75, msaa: 0, ao: false, grass: 12000, shadow: 1024, tilt: false, bloom: false, people: 10 },
  { dpr: 1.0, msaa: 0, ao: true, grass: 34000, shadow: 2048, tilt: false, bloom: true },
  { dpr: 1.5, msaa: 4, ao: true, grass: 52000, shadow: 2048, tilt: true, bloom: true },
];
// Күн: кейіпкермен бірге жүретін көлеңке камерасы (жақын көлеңкелер анық әрі жұмсақ, алыс заттар есептелмейді → жылдам)
function Sun({ player, mode, size = 2048 }) {
  const ref = useRef(); const { gl } = useThree(); const wasWide = useRef(null); const tgt = useMemo(() => new THREE.Object3D(), []);
  const OFF = useMemo(() => new THREE.Vector3(-160, 48, 110).normalize().multiplyScalar(120), []);
  useEffect(() => { if (ref.current) ref.current.target = tgt; }, []);
  useEffect(() => { const l = ref.current; if (l && l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; } }, [size]);
  useFrame(() => {
    const l = ref.current; if (!l) return; const wide = mode === 'map' || mode === 'overview' || mode === 'opening';
    // кең көріністе көлеңке бір рет есептеледі (статикалық) → карта лагсыз
    if (wasWide.current !== wide) { wasWide.current = wide; gl.shadowMap.autoUpdate = !wide; gl.shadowMap.needsUpdate = true; }
    const c = wide ? new THREE.Vector3(110, 0, 0) : player.current;
    tgt.position.set(Math.round(c.x / 2) * 2, 0, Math.round(c.z / 2) * 2); tgt.updateMatrixWorld();
    l.position.copy(tgt.position).add(OFF);
    const e = wide ? 230 : 55, cam = l.shadow.camera;
    if (cam.right !== e) { cam.left = -e; cam.right = e; cam.top = e; cam.bottom = -e; cam.updateProjectionMatrix(); }
  });
  return <directionalLight ref={ref} intensity={3.9} color="#ffe2c2" castShadow shadow-mapSize={[size, size]} shadow-camera-far={400} shadow-bias={-0.0004} shadow-normalBias={0.04} shadow-radius={4} />;
}



// ---------- дала шөбі мен бұталар (жусан тәрізді) ----------
function insideWall(x, z) { const dx = (x - WALL.cx) / WALL.a, dz = (z - WALL.cz) / WALL.b; return dx * dx + dz * dz < 1; }
function SteppeGrass() {
  const ref = useRef(); const count = 14000;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.12, 0.7, 1, 3); g.translate(0, 0.35, 0);
    const p = g.attributes.position, c = [];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 0.7; p.setX(i, p.getX(i) * (1 - y * 0.9)); p.setZ(i, y * y * 0.12); const k = 0.55 + y * 0.6; c.push(k, k, k); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
  }, []);
  useLayoutEffect(() => {
    const r = rng(77), m = new THREE.Matrix4(), c = new THREE.Color(); let i = 0, guard = 0;
    while (i < count && guard++ < count * 6) {
      const x = BASE.x0 + 6 + r() * (BASE.x1 - BASE.x0 - 12), z = BASE.z0 + 6 + r() * (BASE.z1 - BASE.z0 - 12);
      const inside = insideWall(x, z);
      if (inside && r() < 0.88) continue; // қала ішінде шөп сирек
      if (blocked(x, z, 0.3)) continue;
      if (Math.abs(z) < 7 && x > 40 && x < 215) continue; // көше
      const s = 0.6 + r() * 1.2;
      // шоқ-шоқ болып өседі
      for (let k = 0; k < 5 && i < count; k++) {
        m.compose(new THREE.Vector3(x + (r() - .5) * 0.6, 0, z + (r() - .5) * 0.6), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), new THREE.Vector3(s, s * (0.6 + r() * 0.7), s));
        ref.current.setMatrixAt(i, m); ref.current.setColorAt(i, c.set(['#b9a55c', '#a7a25a', '#c8b273', '#8f9550', '#d2bf84'][Math.floor(r() * 5)])); i++;
      }
    }
    ref.current.count = i; ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[geo, null, count]} receiveShadow><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={1} /></instancedMesh>;
}
function Shrubs() {
  // жусан/жыңғыл тәрізді сұр-жасыл бұталар: билборд жапырақтармен
  const list = useMemo(() => { const r = rng(88), out = []; let g = 0; while (out.length < 70 && g++ < 2000) { const x = BASE.x0 + 8 + r() * (BASE.x1 - BASE.x0 - 16), z = BASE.z0 + 8 + r() * (BASE.z1 - BASE.z0 - 16); if (insideWall(x, z) || blocked(x, z, 2)) continue; out.push([x, z, Math.floor(r() * 1e6), 0.5 + r() * 0.6]); } return out; }, []);
  return list.map(([x, z, sd, sc], i) => <Bush key={i} position={[x, 0, z]} seed={sd} scale={sc} />);
}
function Bush({ position, seed, scale }) {
  const geo = useMemo(() => canopy(seed, 1.3, 0.55, 60), [seed]);
  return <group position={position} scale={scale}><mesh geometry={geo} position={[0, 0.7, 0]} material={leafMat(seed % 2 ? '#9aa36b' : '#b0a774')} customDepthMaterial={leafDepth()} castShadow frustumCulled={false} /></group>;
}

// ---------- көше, ағаштар, базар, тұрғындар ----------
function Street() {
  // көше: тапталған жер (ені 10 м дейін, алаң маңында 16–18 м — S16, 94; R09). Алаң кірпішпен төселген болған (S16, 94; R07e).
  const geo = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-60, -8.5); s.lineTo(60, -8.5); s.lineTo(80, -5); s.lineTo(205, -5); s.lineTo(205, 5); s.lineTo(80, 5); s.lineTo(60, 8.5); s.lineTo(-60, 8.5); s.closePath(); return new THREE.ShapeGeometry(s); }, []);
  const sq = useMemo(() => new THREE.PlaneGeometry(PLAN.square.w, PLAN.square.d), []);
  const street = useMemo(() => { const m = triplanar(new THREE.MeshStandardMaterial({ map: earthTex(), color: '#e8d2ae', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }), 7); return m; }, []);
  const paving = useMemo(() => triplanar(new THREE.MeshStandardMaterial({ map: pavingTex(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 }), 2), []);
  const cobble = useMemo(() => triplanar(new THREE.MeshStandardMaterial({ map: cobbleTex2(), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3 }), 3), []);
  return (
    <group>
      <mesh geometry={sq} rotation={[-Math.PI / 2, 0, 0]} position={[PLAN.square.x, 0.07, PLAN.square.z]} material={paving} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PLAN.gate.x - 2, 0.08, 0]} material={cobble} receiveShadow><planeGeometry args={[24, 5.4]} /></mesh>
    </group>
  );
}
function StreetTrees() {
  const list = useMemo(() => {
    const r = rng(23), out = [];
    for (let x = 64; x < 196; x += 11 + r() * 6) for (const sd of [-1, 1]) if (r() < 0.55) out.push([x, sd * (10.5 + r() * 1.5), r() < 0.35 ? 'poplar' : 'elm', Math.floor(r() * 1e6)]);
    [[4, 14], [4, -14], [-40, 14], [-44, -12], [62, 14]].forEach(([x, z]) => out.push([x, z, 'elm', Math.floor(r() * 1e6)]));
    [[218, 14], [222, -16], [232, 22], [236, -24]].forEach(([x, z]) => out.push([x, z, 'poplar', Math.floor(r() * 1e6)]));
    out.forEach(([x, z]) => addBox(x, z, 0.4, 0.4));
    return out;
  }, []);
  return list.map(([x, z, k, sd], i) => <Tree key={i} position={[x, 0, z]} seed={sd} kind={k} />);
}
function Bazaar({ mats }) {
  // Регистан алаңындағы базар — БОЛЖАМ: алаң қазбамен дәлелденген (≈100×50 м, кірпіш төселген, S16), сауда орындарының орны — жоқ.
  // Екі қатар сөре алаң ортасынан «базар көшесін» құрайды; батыс жиегінде — жүк артқан түйелер.
  const stalls = useMemo(() => { const r = rng(31), out = []; for (const [x, rot] of [[-31, Math.PI / 2], [-17, -Math.PI / 2]]) for (let z = -44; z <= 44; z += 4.6) { if (Math.abs(z) < 11) continue; /* проспект алаң арқылы өтеді */ out.push([x + (r() - 0.5) * 0.8, z + (r() - 0.5) * 1.2, rot + (r() - 0.5) * 0.12]); } out.forEach(([x, z, rot]) => addBox(x, z, 1.4, 1.0, rot)); return out; }, []);
  const { ev } = usePartMat({ id: 'bazaar', info: 'bazaar', status: 'hypothesis', material: null });
  return (
    <group {...ev}>
      <StallField items={stalls} />
      {[[-42, -30, 0.2], [-43.5, -24, 0.1], [-41, 30, -0.2]].map(([x, z, r], i) => <CozyCamel key={'c' + i} position={[x, 0, z]} rotation={r} cargo phase={i} />)}
    </group>
  );
}
// Тұрғындар: қарапайым қуыршақ-фигуралар, баяу жүреді
function Townsfolk() {
  const people = useMemo(() => { const r = rng(41); const cols = ['#7a3b2b', '#3d5f7a', '#6b6b3a', '#8a6a3a', '#e8dcc6']; return Array.from({ length: 14 }, (_, i) => ({ x: 60 + r() * 140, z: (r() - 0.5) * 10, sp: 0.6 + r() * 0.8, ph: r() * 6, c: cols[i % cols.length], hat: r() < 0.6 })); }, []);
  const refs = useRef([]);
  useFrame(({ clock }) => { const t = clock.elapsedTime; people.forEach((p, i) => { const g = refs.current[i]; if (!g) return; const x = 60 + ((p.x - 60 + t * p.sp * (i % 2 ? 1 : -1)) % 140 + 140) % 140; g.position.set(x, Math.abs(Math.sin(t * 6 + p.ph)) * 0.05, p.z); g.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; }); });
  return people.map((p, i) => (
    <group key={i} ref={(el) => (refs.current[i] = el)}>
      <mesh position={[0, 0.75, 0]} castShadow><capsuleGeometry args={[0.28, 0.6, 8, 16]} /><meshStandardMaterial color={p.c} roughness={0.8} /></mesh>
      <mesh position={[0, 1.55, 0]} castShadow><sphereGeometry args={[0.3, 20, 16]} /><meshStandardMaterial color="#e9c8a6" roughness={0.7} /></mesh>
      {p.hat && <mesh position={[0, 1.78, 0]} castShadow><sphereGeometry args={[0.31, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#f1ead8" /></mesh>}
    </group>
  ));
}

function Aul({ yurtStage, yurtOpen }) {
  // 1509: қазақтар Сауран қабырғасының түбінде (Рұзбихан, с. 140); арбадағы үйлер (с. 94, 128)
  useMemo(() => { addBox(262, -12, 3.6, 3.6); addBox(276, -26, 3.2, 3.2); addBox(286, 10, 2.2, 2.2); }, []);
  return (
    <group>
      <group position={[262, 0, -12]}>
        <Yurt rotation={[0, -1.9, 0]} scale={1.15} stage={yurtStage} open={yurtOpen ? 1 : 0} />
        {yurtStage === 0 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><ringGeometry args={[3.2, 3.6, 48]} /><meshBasicMaterial color="#ffe08a" transparent opacity={0.7} /></mesh>}
      </group>
      <Yurt position={[276, 0, -26]} rotation={[0, -2.3, 0]} scale={0.95} />
      <WagonYurt position={[286, 0, 10]} rotation={[0, 0.6, 0]} />
    </group>
  );
}

export default function City({ state, api, onMiss }) {
  return (
    <div className="world">
      <Canvas onPointerMissed={() => onMiss && onMiss()} shadows dpr={QUALITY[state.quality ?? 1].dpr} performance={{ min: 0.5 }} camera={{ position: [320, 175, 210], fov: 34, near: 0.5, far: 2000 }} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0, antialias: false }}>
        {state.autoQ && <PerformanceMonitor bounds={() => [40, 58]} flipflops={4} onDecline={() => api.quality(-1)} onIncline={() => api.quality(+1)} />}
        <Suspense fallback={null}><Scene state={state} api={api} /></Suspense>
      </Canvas>
    </div>
  );
}
export { BUILDINGS };
