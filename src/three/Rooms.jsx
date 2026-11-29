// Ішкі көріністер («бөлмелер»): есік алдында E → қала жасырылады, бөлменің жылы, жұмсақ көрінісі ашылады.
// Әр зат басылады → дереккөзі бар карточка (parts.json). Мәртебе: қазба / жазба / болжам — дәлел қабатында түспен.
// Дереккөздер: S16 (Смағұлов 2016, с. 96–112), R09p (2009), R04 (2004), Акишев 1975 (Отырар аналогиясы), Рұзбихан 1976, Мұқанов 1981, Шагирбаев 2021.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Part, archShape, usePartMat } from './arch.jsx';
import { useGLTF, Html } from '@react-three/drei';
import { Yurt, YurtInterior } from './Yurt.jsx';
import { KHUM, BOWL, JUG, potMats } from './pottery.js';

const RB = (w, h, d, r = 0.06, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const P = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color('#fff1e0'), ...o });
const PM = potMats();
const mat = {
  wood: M('#8a5f3a'), woodDark: M('#5e3d24'), reed: M('#c9ad72', { roughness: 1 }), clay: PM.terracotta, clayDark: M('#9c5a38'),
  glazeW: PM.blueWhite, glazeB: new THREE.MeshPhysicalMaterial({ color: '#2f63b8', roughness: 0.25, clearcoat: 1 }),
  feltR: P('#a8432f'), feltC: P('#eadfc6'), feltB: P('#2f4f7a'), quilt: P('#b9503b'), soot: M('#2a1d16', { roughness: 1 }), ember: new THREE.MeshStandardMaterial({ color: '#ffb05a', emissive: '#ff6a1a', emissiveIntensity: 3, toneMapped: false }),
  copper: new THREE.MeshStandardMaterial({ color: '#c0773f', metalness: 0.8, roughness: 0.35 }), paper: M('#efe3c4', { roughness: 0.9 }), ink: M('#3a2a20'), leather: M('#6e4426', { roughness: 0.6 }),
  bone: M('#efe6d2', { roughness: 0.6 }), string: M('#d8c8a0'), fur: P('#6b4a30'),
};
const khumGeo = KHUM;
const bowlGeo = BOWL;
const jugGeo = JUG;

function Fire({ position = [0, 0, 0], scale = 1, light = 3 }) {
  const l = useRef(), f = useRef();
  useFrame(({ clock }) => { const t = clock.elapsedTime; if (l.current) l.current.intensity = light * (1 + Math.sin(t * 11) * 0.12 + Math.sin(t * 6.3) * 0.1); if (f.current) f.current.scale.y = 1 + Math.sin(t * 9) * 0.12; });
  return (
    <group position={position} scale={scale}>
      <mesh ref={f} position={[0, 0.12, 0]} material={mat.ember}><coneGeometry args={[0.12, 0.3, 10]} /></mesh>
      <mesh position={[0, 0.03, 0]} material={mat.ember}><sphereGeometry args={[0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <pointLight ref={l} position={[0, 0.5, 0]} color="#ff9a4a" intensity={light} distance={6} decay={1.6} />
    </group>
  );
}
// Жарық сәулесі (есіктен түскен күн) — жұмсақ, жылы
function Shaft({ position, rotation, size = [1.1, 4] }) {
  const m = useMemo(() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,214,150,0.0)'); gr.addColorStop(0.3, 'rgba(255,214,150,0.13)'); gr.addColorStop(1, 'rgba(255,214,150,0.0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); }, []);
  return <mesh position={position} rotation={rotation} material={m}><planeGeometry args={size} /></mesh>;
}
// Ауадағы шаң-жарық бөлшектері (бөлме ішінде)
function Motes({ box = [5, 3, 4], n = 60 }) {
  const ref = useRef(); const d = useMemo(() => Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 6]), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => { if (!ref.current) return; const t = clock.elapsedTime * 0.15; d.forEach(([x, y, z, p], i) => { m4.makeTranslation((x - 0.5) * box[0] + Math.sin(t + p) * 0.2, ((y + t * 0.1) % 1) * box[1] + 0.2, (z - 0.5) * box[2] + Math.cos(t * 0.7 + p) * 0.2); ref.current.setMatrixAt(i, m4); }); ref.current.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[null, null, n]}><sphereGeometry args={[0.012, 6, 4]} /><meshBasicMaterial color="#ffe2a8" transparent opacity={0.8} toneMapped={false} /></instancedMesh>;
}
// бөлме қабырғасы: алдыңғы қабырға жоқ (қуыршақ үйі сияқты кесік) — камера сыртынан көреді
function Shell({ w, d, h, mats, wallInfo, id, floor = 'paving', floorInfo, front = false }) {
  return (
    <group>
      <Part id={id} info={floorInfo} status="excavated" material={mats[floor]} position={[0, -0.1, 0]} geometry={RB(w + 1.2, 0.2, d + 1.2, 0.08)} edges={false} />
      <Part id={id} info={wallInfo} status="excavated" material={mats.mud} position={[0, h / 2, -d / 2 - 0.3]} geometry={RB(w + 1.2, h, 0.6, 0.12)} edges={false} />
      <Part id={id} info={wallInfo} status="excavated" material={mats.mud} position={[-w / 2 - 0.3, h / 2, 0]} geometry={RB(0.6, h, d, 0.12)} edges={false} />
      <Part id={id} info={wallInfo} status="excavated" material={mats.mud} position={[w / 2 + 0.3, h * 0.35, 0]} geometry={RB(0.6, h * 0.7, d, 0.12)} edges={false} />
      {front && <Part id={id} info={wallInfo} status="excavated" material={mats.mud} position={[-w / 2 + 0.8, 0.35, d / 2 + 0.3]} geometry={RB(1.6, 0.7, 0.6, 0.12)} edges={false} />}
    </group>
  );
}
function Beams({ w, d, h, n, center = false }) {
  const xs = Array.from({ length: n }, (_, k) => -w / 2 + 0.25 + k * (w - 0.5) / (n - 1));
  return (
    <group>
      {xs.map((x) => <Part key={x} id="houses" info="house_roof" status="excavated" material={mat.wood} position={[x, h, 0]} rotation={[Math.PI / 2, 0, 0]} edges={false}><cylinderGeometry args={[0.08, 0.09, d + 0.6, 10]} /></Part>)}
      <Part id="houses" info="house_roof" status="excavated" material={mat.reed} position={[0, h + 0.1, -d / 2 + 0.35]} geometry={RB(w + 0.6, 0.06, 0.9, 0.02)} edges={false} />
      {center && <Part id="houses" info="h_post" status="hypothesis" material={mat.wood} position={[0, h / 2, 0]} edges={false}><cylinderGeometry args={[0.11, 0.13, h, 12]} /></Part>}
    </group>
  );
}
function Niches({ xs, z, y = 1.4 }) {
  return xs.map((x) => <group key={x} position={[x, y, z]}>
    <Part id="houses" info="niche" status="excavated" material={mat.soot} position={[0, 0, 0.02]} edges={false}><planeGeometry args={[0.6, 0.8]} /></Part>
    <mesh position={[0, 0.4, 0.03]} rotation={[0, 0, 0]} material={mat.soot}><circleGeometry args={[0.3, 20, 0, Math.PI]} /></mesh>
  </group>);
}

// ---------- 1) Тұрғын үй бөлмесі 5,8 × 3,6 м ----------
function HouseRoom({ mats }) {
  const w = 5.8, d = 3.6, h = 3.0;
  return (
    <group>
      <Shell w={w} d={d} h={h} mats={mats} id="houses" wallInfo="house_wall" floorInfo="house_floor" front />
      <Beams w={w} d={d} h={h} n={9} center />
      <Niches xs={[-1.6, 0.2]} z={-d / 2 + 0.01} />
      {/* сәкі 0,35 м + текемет + жастық */}
      <Part id="houses" info="sufa" status="excavated" material={mats.plaster} position={[0.4, 0.18, -d / 2 + 0.85]} geometry={RB(w - 1.4, 0.36, 1.7, 0.08)} edges={false} />
      <Part id="houses" info="h_felt" status="hypothesis" material={mat.feltR} position={[0.4, 0.38, -d / 2 + 0.85]} geometry={RB(w - 1.8, 0.05, 1.4, 0.02)} edges={false} />
      {[-0.6, 0.6, 1.8].map((x, i) => <Part key={x} id="houses" info="h_felt" status="hypothesis" material={i % 2 ? mat.feltC : mat.feltB} position={[x, 0.52, -d / 2 + 0.25]} geometry={RB(0.9, 0.24, 0.3, 0.1)} edges={false} />)}
      {/* сандал: жылыту шұңқыры үстіндегі аласа үстел + көрпе */}
      <group position={[0.8, 0.4, -d / 2 + 1.1]}>
        <Part id="houses" info="sandal" status="excavated" material={mat.quilt} position={[0, 0.16, 0]} geometry={RB(1.0, 0.06, 1.0, 0.03)} edges={false} />
        <Part id="houses" info="sandal" status="excavated" material={mat.quilt} position={[0, 0.0, 0]} geometry={RB(1.25, 0.3, 1.25, 0.12)} edges={false} />
        <mesh position={[0, 0.24, 0]} geometry={bowlGeo} material={mat.glazeW} scale={1.4} />
      </group>
      {/* бұрыштағы камин, гипс сәндігі */}
      <group position={[-w / 2 + 0.25, 0, d / 2 - 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <Part id="houses" info="fireplace" status="excavated" material={mats.ganch} position={[0, 0.8, -0.05]} geometry={RB(1.3, 1.6, 0.4, 0.08)} edges={false} />
        <mesh position={[0, 0.45, 0.16]} material={mat.soot}><planeGeometry args={[0.62, 0.62]} /></mesh>
        <mesh position={[0, 0.76, 0.16]} material={mat.soot}><circleGeometry args={[0.31, 20, 0, Math.PI]} /></mesh>
        {[0.25, 0.42, 0.59].map((y) => <mesh key={y} position={[0, 1.15 + y * 0.5, 0.16]} material={mats.ganch}><torusGeometry args={[0.18 + y * 0.2, 0.025, 6, 24, Math.PI]} /></mesh>)}
        <Fire position={[0, 0.15, 0.05]} light={3.5} />
      </group>
      {/* кіреберістегі ташнау 105×105 */}
      <group position={[-w / 2 + 1.3, 0.01, d / 2 - 0.7]}>
        <Part id="houses" info="tashnau" status="excavated" material={mats.brick} geometry={RB(1.05, 0.06, 1.05, 0.02)} edges={false} />
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.07, 16]} /><meshBasicMaterial color="#120c08" /></mesh>
        <mesh position={[0.3, 0.04, 0.25]} geometry={jugGeo} material={mat.clay} />
      </group>
      {/* хумдар, ыдыс-аяқ */}
      {[[w / 2 - 0.55, d / 2 - 0.55, 1.1], [w / 2 - 0.5, -d / 2 + 2.2, 0.85]].map(([x, z, s], i) => <Part key={i} id="houses" info="khum" status="hypothesis" material={mat.clay} geometry={khumGeo} position={[x, 0, z]} scale={s} edges={false} />)}
      <group position={[-1.6, 1.12, -d / 2 + 0.16]}>
        <Part id="houses" info="bowl" status="excavated" material={mat.glazeW} geometry={bowlGeo} scale={1.2} edges={false} />
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.glazeB}><ringGeometry args={[0.06, 0.1, 24]} /></mesh>
      </group>
      <Shaft position={[w / 2 - 0.2, 1.4, 0.4]} rotation={[0, Math.PI / 2, -0.6]} size={[1.0, 4]} />
      <Motes box={[w, h, d]} />
    </group>
  );
}

// ---------- 2) Медресе хұжрасы 3,20 × 2,75 м + кіреберіс тауашасы 1,4 м ----------
function Hujra({ mats }) {
  const w = 3.2, d = 2.75, h = 3.2;
  const vault = useMemo(() => { const g = new THREE.CylinderGeometry(w / 2, w / 2, d * 0.5, 24, 1, true, -Math.PI / 2, Math.PI); g.rotateX(-Math.PI / 2); g.translate(0, 0, -d * 0.25); return g; }, []);
  const ganch2 = useMemo(() => { const m = mats.ganch.clone(); m.side = THREE.DoubleSide; return m; }, [mats]);
  return (
    <group>
      <Shell w={w} d={d} h={h - 1.2} mats={mats} id="madrasa" wallInfo="madrasa_walls" floorInfo="house_floor" />
      <Part id="madrasa" info="hujra_vault" status="hypothesis" material={ganch2} geometry={vault} position={[0, h - 1.2, 0]} edges={false} />
      {/* кіреберіс тауашасы, екі жағында сәкі */}
      {[-1, 1].map((s) => <Part key={s} id="madrasa" info="sufa" status="excavated" material={mats.plaster} position={[s * 0.75, 0.2, d / 2 + 0.7]} geometry={RB(0.6, 0.4, 1.3, 0.06)} edges={false} />)}
      <Part id="madrasa" info="hujra" status="excavated" material={mats.paving} position={[0, -0.1, d / 2 + 0.7]} geometry={RB(2.1, 0.2, 1.4, 0.05)} edges={false} />
      {/* ташнау 1,05 × 1,05, бұрыштық камин, тауашалар */}
      <group position={[0.9, 0.01, d / 2 - 0.6]}><Part id="madrasa" info="tashnau" status="excavated" material={mats.brick} geometry={RB(1.05, 0.06, 1.05, 0.02)} edges={false} /><mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.07, 16]} /><meshBasicMaterial color="#120c08" /></mesh></group>
      <group position={[-w / 2 + 0.35, 0, -d / 2 + 0.35]} rotation={[0, Math.PI / 4, 0]}>
        <Part id="madrasa" info="fireplace" status="excavated" material={mats.ganch} position={[0, 0.7, 0]} geometry={RB(0.9, 1.4, 0.3, 0.06)} edges={false} />
        <mesh position={[0, 0.4, 0.16]} material={mat.soot}><planeGeometry args={[0.45, 0.5]} /></mesh>
        <Fire position={[0, 0.12, 0.12]} scale={0.7} light={2.5} />
      </group>
      <Niches xs={[0.4]} z={-d / 2 + 0.01} y={1.3} />
      {/* шәкірт заттары — болжам: төсек, рахле үстінде кітап, май шам */}
      <Part id="madrasa" info="student_things" status="hypothesis" material={mat.feltC} position={[0.2, 0.06, -d / 2 + 0.7]} geometry={RB(2.0, 0.1, 0.9, 0.05)} edges={false} />
      <group position={[0.7, 0.06, 0.1]}>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.08, 0.15, 0]} rotation={[0, 0, s * 0.6]} material={mat.wood}><boxGeometry args={[0.02, 0.36, 0.26]} /></mesh>)}
        <Part id="madrasa" info="student_things" status="hypothesis" material={mat.paper} position={[0, 0.3, 0]} rotation={[0, 0, 0]} geometry={RB(0.34, 0.03, 0.24, 0.01)} edges={false} />
      </group>
      <group position={[0.4, 1.32, -d / 2 + 0.14]}><mesh material={mat.clay}><cylinderGeometry args={[0.06, 0.04, 0.05, 14]} /></mesh><pointLight position={[0, 0.15, 0.1]} color="#ffb060" intensity={0.8} distance={3} /><mesh position={[0.07, 0.06, 0]} material={mat.ember}><sphereGeometry args={[0.018, 8, 6]} /></mesh></group>
      <Shaft position={[0, 1.4, d / 2 + 0.9]} rotation={[0.7, 0, 0]} size={[1.0, 3.6]} />
      <Motes box={[w, 2.6, d]} n={40} />
    </group>
  );
}

// ---------- 3) Жұма мешітінің михраб бөлігі 31 × 12 м: 5 неф × 2 қатар, тіректер 1,15 м, аралық 2,75 м ----------
function MosqueHall({ mats }) {
  const W = 31 * 0.5, D = 12 * 0.5, H = 2.5; // көрініс үшін 1:2 масштаб (бүкіл зал камераға сыйсын)
  const pillars = []; for (const u of [-1.6, 1.6]) for (let k = -2; k <= 2; k++) if (k !== 0) pillars.push([k * 2.9, u]);
  const arch = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 2.0); s.lineTo(-1.5, 2.0); s.closePath(); s.holes.push(archShape(2.2, 1.9)); return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }); }, []);
  const dome = (r) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const ganch2 = useMemo(() => { const m = mats.ganch.clone(); m.side = THREE.DoubleSide; return m; }, [mats]);
  return (
    <group>
      <Part id="mosque" info="house_floor" status="excavated" material={mats.paving} position={[0, -0.1, 0]} geometry={RB(W + 1, 0.2, D + 1, 0.08)} edges={false} />
      <Part id="mosque" info="mosque_walls" status="excavated" material={mats.brick} position={[0, H / 2, -D / 2 - 0.3]} geometry={RB(W + 1, H, 0.6, 0.1)} edges={false} />
      {[-1, 1].map((s) => <Part key={s} id="mosque" info="mosque_walls" status="excavated" material={mats.brick} position={[s * (W / 2 + 0.2), H / 2, 0]} geometry={RB(0.6, H, D, 0.1)} edges={false} />)}
      {/* михраб: 1,5 × 1,2 м тауаша (қазба ізі) */}
      <group position={[0, 0, -D / 2 + 0.02]}>
        <Part id="mosque" info="mihrab" status="excavated" material={mats.tileX} position={[0, 1.3, 0]} geometry={RB(2.2, 2.6, 0.12, 0.04)} edges={false} />
        <mesh position={[0, 0.9, 0.07]} material={mat.soot}><shapeGeometry args={[archShape(0.75, 1.6)]} /></mesh>
      </group>
      {/* тіректер мен аркалар */}
      {pillars.map(([x, z], i) => <Part key={i} id="mosque" info="pillar" status="excavated" material={mats.brick} position={[x, 1.2, z]} geometry={RB(0.58, 2.4, 0.58, 0.06)} edges={false} />)}
      {[-1.6, 1.6].map((z) => [-2, -1, 0, 1].map((k) => <Part key={z + '_' + k} id="mosque" info="pillar" status="hypothesis" material={mats.brick} geometry={arch} position={[k * 2.9 + 1.45, 1.2, z - 0.25]} scale={[0.92, 0.6, 1]} edges={false} />))}
      {/* күмбездер: ортадағы Ø6 м, айналасы 3 м (кесік: тек жартысы) */}
      <Part id="mosque" info="mosque_dome_main" status="hypothesis" material={ganch2} geometry={dome(1.6)} position={[0, 2.55, -1.6]} scale={[1, 0.85, 1]} edges={false} />
      <Part id="mosque" info="mosque_walls" status="hypothesis" material={mats.brick} position={[0, 2.48, -D / 4 - 0.4]} geometry={RB(W + 1, 0.16, D / 2 + 0.2, 0.05)} edges={false} />
      {[-2, -1, 1, 2].map((k) => <Part key={k} id="mosque" info="mosque_dome_small" status="hypothesis" material={ganch2} geometry={dome(0.85)} position={[k * 2.9, 2.55, -1.6]} edges={false} />)}
      {/* еден астындағы қазына: 12 түйін мыс теңге (XVI ғ.) */}
      <group position={[3.6, 0.02, 1.4]}>
        <Part id="mosque" info="coins" status="excavated" material={mat.soot} geometry={RB(0.9, 0.04, 0.6, 0.02)} edges={false} />
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-0.3 + (i % 4) * 0.2, 0.05, -0.15 + Math.floor(i / 4) * 0.15]} material={mat.copper}><cylinderGeometry args={[0.04, 0.04, 0.03, 12]} /></mesh>)}
      </group>
      {/* кілем — болжам */}
      <Part id="mosque" info="h_felt" status="hypothesis" material={mat.feltR} position={[0, 0.01, -1.2]} geometry={RB(2.6, 0.02, 1.6, 0.01)} edges={false} />
      <Shaft position={[-3, 1.5, 1.5]} rotation={[0.5, 0.4, 0]} size={[1.6, 5]} />
      <Shaft position={[3, 1.5, 1.5]} rotation={[0.5, -0.4, 0]} size={[1.6, 5]} />
      <Motes box={[W, H, D]} n={80} />
    </group>
  );
}

// ---------- 4) Ханака: сегіз қырлы күмбезді зал №25 (6,15 м), жазу (п.30) + XVI ғ. қарахана (балқыту ошақтары) ----------
function KhanakaHall({ mats }) {
  const r = 3.05, H = 3.0;
  const oct = useMemo(() => Array.from({ length: 8 }, (_, i) => i * Math.PI / 4 + Math.PI / 8), []);
  const ganch2 = useMemo(() => { const m = mats.ganch.clone(); m.side = THREE.DoubleSide; return m; }, [mats]);
  const graffiti = useMemo(() => { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#efe5d2'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#6b5440'; g.lineWidth = 2;
    for (let l = 0; l < 8; l++) { g.beginPath(); let x = 30; g.moveTo(x, 30 + l * 14); while (x < 300) { x += 6 + Math.random() * 10; g.lineTo(x, 30 + l * 14 + (Math.random() - .5) * 4); } g.stroke(); }
    g.font = '18px serif'; g.fillStyle = '#6b5440'; g.fillText('٨١٠', 310, 60);
    g.beginPath(); g.moveTo(340, 220); g.lineTo(340, 150); g.quadraticCurveTo(370, 110, 400, 150); g.lineTo(400, 220); g.stroke();
    g.beginPath(); g.moveTo(440, 220); g.lineTo(440, 170); for (let k = 0; k < 4; k++) { g.moveTo(440, 190 - k * 8); g.lineTo(425 - k * 2, 175 - k * 8); g.moveTo(440, 190 - k * 8); g.lineTo(455 + k * 2, 175 - k * 8); } g.stroke();
    g.beginPath(); g.ellipse(120, 200, 30, 12, 0, 0, 7); g.moveTo(95, 205); g.lineTo(90, 230); g.moveTo(145, 205); g.lineTo(150, 230); g.moveTo(150, 195); g.lineTo(165, 175); g.moveTo(120, 188); g.lineTo(120, 165); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); }, []);
  return (
    <group>
      <Part id="khanaka" info="house_floor" status="excavated" material={mats.paving} position={[0, -0.1, 0]} geometry={RB(7.4, 0.2, 7.4, 0.08)} edges={false} />
      {oct.map((a, i) => (i === 0 || i === 1 || i === 7) ? null : <Part key={i} id="khanaka" info="octagon_hall" status="excavated" material={mats.mud} position={[Math.sin(a) * (r + 0.35), H / 2, Math.cos(a) * (r + 0.35)]} rotation={[0, a, 0]} geometry={RB(2.55, H, 0.7, 0.1)} edges={false} />)}
      {/* тромптар («қарлығаш құйрығы») + күмбез (кесік) */}
      <Part id="khanaka" info="octagon_hall" status="hypothesis" material={ganch2} position={[0, H, 0]} edges={false}><sphereGeometry args={[r + 0.3, 40, 18, Math.PI, Math.PI, 0, Math.PI / 2]} /></Part>
      {/* сылақтағы жазу: 8 жол, «810» күні, граффити — портал, ағаш, атты адам */}
      <Part id="khanaka" info="inscription" status="excavated" material={graffiti} position={[Math.sin(oct[6]) * (r - 0.02), 1.5, Math.cos(oct[6]) * (r - 0.02)]} rotation={[0, oct[6] + Math.PI, 0]} edges={false}><planeGeometry args={[2.0, 1.0]} /></Part>
      {/* қарахана (XVI ғ.): мыс/қола/темір балқыту ошақтары, тигельдер Ø6–7 см */}
      {[[-1.2, -0.6], [-0.2, -1.4], [0.9, -0.9]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Part id="khanaka" info="karkhana" status="excavated" material={mat.clayDark} geometry={RB(0.7, 0.3, 0.7, 0.12)} position={[0, 0.15, 0]} edges={false} />
          <mesh position={[0, 0.31, 0]} material={mat.ember}><cylinderGeometry args={[0.18, 0.18, 0.02, 16]} /></mesh>
          {[0, 1, 2].map((k) => <Part key={k} id="khanaka" info="karkhana" status="excavated" material={mat.clay} position={[-0.15 + k * 0.15, 0.37, 0.05]} edges={false}><cylinderGeometry args={[0.035, 0.025, 0.08, 10]} /></Part>)}
          {i === 1 && <Fire position={[0, 0.3, 0]} scale={0.5} light={2.2} />}
        </group>
      ))}
      <Part id="khanaka" info="karkhana" status="hypothesis" material={mat.leather} position={[0.2, 0.15, 0.3]} geometry={RB(0.6, 0.18, 0.35, 0.08)} edges={false} />
      <Shaft position={[2.2, 1.6, 1.6]} rotation={[0, -0.8, -0.5]} size={[1.2, 4.2]} />
      <Motes box={[6, H, 6]} />
    </group>
  );
}

// ---------- 5) Киіз үй іші: Мұқанов 1981 + Рұзбихан 1976 (оюлы киіздер, тахта, аспаптар) ----------
const dombyraGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.16, 0, 0.17, 0.26, 0.05, 0.34); s.lineTo(-0.05, 0.34); s.bezierCurveTo(-0.17, 0.26, -0.16, 0, 0, 0); return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3 }); })();
function Dombyra({ position, rotation }) {
  return (
    <group position={position} rotation={rotation}>
      <Part id="aul" info="dombyra" status="hypothesis" material={mat.wood} geometry={dombyraGeo} edges={false} />
      <Part id="aul" info="dombyra" status="hypothesis" material={mat.woodDark} position={[0, 0.66, 0.05]} geometry={RB(0.05, 0.66, 0.035, 0.012)} edges={false} />
      {[-0.008, 0.008].map((x) => <mesh key={x} position={[x, 0.55, 0.11]} material={mat.string}><boxGeometry args={[0.003, 0.9, 0.003]} /></mesh>)}
    </group>
  );
}
function Kobyz({ position, rotation }) {
  return (
    <group position={position} rotation={rotation}>
      <Part id="aul" info="kobyz" status="hypothesis" material={mat.woodDark} position={[0, 0.2, 0]} edges={false}><sphereGeometry args={[0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} /></Part>
      <mesh position={[0, 0.17, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={mat.leather}><circleGeometry args={[0.11, 20]} /></mesh>
      <Part id="aul" info="kobyz" status="hypothesis" material={mat.woodDark} position={[0, 0.5, -0.03]} rotation={[-0.2, 0, 0]} geometry={RB(0.06, 0.4, 0.05, 0.02)} edges={false} />
    </group>
  );
}
function Asyks({ position }) {
  const g = useMemo(() => RB(0.05, 0.035, 0.04, 0.014), []);
  return (
    <group position={position}>
      {Array.from({ length: 9 }, (_, i) => <Part key={i} id="aul" info="asyk" status="excavated" material={mat.bone} geometry={g} position={[(i % 3) * 0.09 - 0.09, 0.02, Math.floor(i / 3) * 0.09 - 0.09]} rotation={[0, i * 0.7, (i % 2) * 1.57]} edges={false} />)}
      <Part id="aul" info="asyk" status="excavated" material={mat.feltR} position={[0.25, 0.03, 0]} geometry={RB(0.07, 0.05, 0.055, 0.018)} edges={false} />
    </group>
  );
}
function YurtRoom() {
  return (
    <group>
      <Yurt stage={9} open={1} />
      <YurtInterior />
      {/* тахта (Рұзбихан: «тахты»), үстінде оюлы киіз + жастықтар */}
      <Part id="aul" info="takhta" status="text" material={mat.wood} position={[0, 0.17, -1.7]} geometry={RB(2.6, 0.32, 1.1, 0.06)} edges={false} />
      <Part id="aul" info="felt_pattern" status="text" material={mat.feltR} position={[0, 0.35, -1.7]} geometry={RB(2.4, 0.05, 1.0, 0.02)} edges={false} />
      {[-0.8, 0, 0.8].map((x, i) => <Part key={x} id="aul" info="felt_pattern" status="text" material={i === 1 ? mat.feltB : mat.feltC} position={[x, 0.5, -2.05]} geometry={RB(0.6, 0.28, 0.24, 0.1)} edges={false} />)}
      {/* аспаптар: шаң / уд (Рұзбихан еске алады), домбыра мен қобыз — болжам (XVI ғ. тікелей дерек жоқ) */}
      <Dombyra position={[1.75, 0.95, -1.95]} rotation={[0.15, -0.5, 0.2]} />
      <Kobyz position={[-1.9, 0.06, -1.5]} rotation={[0, 0.6, 0]} />
      <group position={[2.2, 0.06, -0.8]}>
        <Part id="aul" info="drum" status="text" material={mat.wood} position={[0, 0.14, 0]} edges={false}><cylinderGeometry args={[0.22, 0.18, 0.26, 24]} /></Part>
        <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat.leather}><circleGeometry args={[0.22, 24]} /></mesh>
      </group>
      {/* бұлғын/тиін тон (Рұзбихан, с. 94) — керегеде ілулі */}
      <Part id="aul" info="fur_coat" status="text" material={mat.fur} position={[-2.35, 1.2, -0.6]} rotation={[0, 1.2, 0]} geometry={RB(0.7, 1.0, 0.12, 0.06)} edges={false} />
      {/* асықтар (қой асықтары қазбада табылған; ойын — этнография) */}
      <Asyks position={[0.9, 0.06, 0.7]} />
      {/* қазан ошақ үстінде — болжам */}
      <Part id="aul" info="kazan" status="hypothesis" material={mat.soot} position={[0, 0.42, 0]} edges={false}><sphereGeometry args={[0.32, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></Part>
      <Motes box={[5, 2.5, 5]} n={50} />
    </group>
  );
}

// Хана 25-залы XVI ғ. — кархана (металл балқыту шеберханасы, 3-қазба): blender/karkhana.py, sources/KARKHANA_NOTES.md.
// Сегіз қырлы зал, 9 ошақ, тигельдер, шлак, айуан (S16, с. 102–106; R08k). Күмбез бен айуан төбесі ішін көру үшін жасырылады.
const HUJ = { kk: 'Көрші хұжралар (сұлба)', ru: 'Соседние худжры (схема)', en: 'Adjoining hujras (schematic)' };
function KarkhanaHall({ lang }) {
  const { scene } = useGLTF('models/cozy/karkhana.glb');
  // әр топтың өз карточкасы мен мәртебесі: қабырға/еден, ошақ, тигель+шлак (қазба); көрік; басқа құралдар (болжам)
  const GROUPS = [['walls', /plaster|floor|brick/], ['hearth', /ember|ash|soot|clay|charcoal/], ['crucible', /crucible|slag/], ['bellows', /leather/], ['tools', /.*/]];
  const pick = (n) => GROUPS.find(([, re]) => re.test(n))[0];
  const make = (key) => { const o = scene.clone(true); o.traverse((m) => { if (!m.isMesh) return; const n = (m.name + ' ' + (m.material?.name || '')).toLowerCase(); const hide = /m_dome|m_roof|m_ground/.test(n); m.visible = !hide && pick(n) === key; m.castShadow = true; m.receiveShadow = true; if (/ember/.test(n)) { m.material = m.material.clone(); m.material.emissive = new THREE.Color('#ff7a2a'); m.material.toneMapped = false; m.userData.ember = true; } }); return o; };
  const objs = useMemo(() => Object.fromEntries(GROUPS.map(([k]) => [k, make(k)])), [scene]);
  const embers = useMemo(() => { const l = []; objs.hearth.traverse((m) => m.userData?.ember && l.push(m)); return l; }, [objs]);
  useFrame(({ clock }) => embers.forEach((m, i) => { m.material.emissiveIntensity = 2.2 + Math.sin(clock.elapsedTime * 3 + i) * 0.6 + Math.sin(clock.elapsedTime * 7.3 + i * 2) * 0.3; }));
  const hujraEv = usePartMat({ id: 'khanaka', info: 'karkhana', status: 'excavated', material: null }).ev;
  const ev = {
    walls: usePartMat({ id: 'khanaka', info: 'karkhana', status: 'excavated', material: null }).ev,
    hearth: usePartMat({ id: 'khanaka', info: 'karkhana_hearth', status: 'excavated', material: null }).ev,
    crucible: usePartMat({ id: 'khanaka', info: 'karkhana_crucible', status: 'excavated', material: null }).ev,
    bellows: usePartMat({ id: 'khanaka', info: 'karkhana_bellows', status: 'hypothesis', material: null }).ev,
    tools: usePartMat({ id: 'khanaka', info: 'karkhana_tools', status: 'hypothesis', material: null }).ev,
  };
  return (
    <group>
      {GROUPS.map(([k]) => <group key={k} {...ev[k]}><primitive object={objs[k]} /></group>)}
      {/* 25-зал жалғыз тұрмаған: шығыс пен оңтүстік қабырғаларына хұжралар жабысқан (S16, рис. 6) — сұлба ретінде */}
      <group {...hujraEv}>
        {[[6.4, -2.6, 3.4, 3.6], [-2.6, 6.4, 3.6, 3.4]].map(([x, z, w, d], i) => <mesh key={i} position={[x, 1.4, z]}><boxGeometry args={[w, 2.8, d]} /><meshStandardMaterial color="#8fd19e" transparent opacity={0.28} depthWrite={false} /></mesh>)}
        <Html position={[6.4, 3.4, -2.6]} center><div className="trench-pin"><b>{HUJ[lang] || HUJ.ru}</b><small>S16, рис. 6</small></div></Html>
      </group>
      <ambientLight intensity={0.55} color="#ffe2c0" />
      <pointLight position={[0, 2.2, 0]} intensity={14} distance={9} color="#ff9a4a" />
      <pointLight position={[2.5, 3.5, 2.5]} intensity={6} distance={10} color="#ffd9a8" />
    </group>
  );
}
useGLTF.preload('models/cozy/karkhana.glb');
export const ROOMS = {
  house: { C: HouseRoom, target: [0, 1.0, 0], dist: 8.5, inside: false },
  madrasa: { C: Hujra, target: [0, 1.1, 0.4], dist: 6.5, inside: false },
  mosque: { C: MosqueHall, target: [0, 1.4, 0], dist: 13, inside: false },
  khanaka: { C: KarkhanaHall, target: [0, 0.6, 0], dist: 11, inside: false, pitch: 1.05, yaw: 0.75 },
  aul: { C: YurtRoom, target: [0, 1.15, 1.9], dist: 1.6, inside: true },
};
export function Room({ kind, mats, lang }) {
  const { scene } = useThree();
  React.useEffect(() => { const prev = scene.background; scene.background = new THREE.Color('#3a2a20'); return () => { scene.background = prev; }; }, [kind]);
  const R = ROOMS[kind]; if (!R) return null; const C = R.C;
  return (
    <group>
      <hemisphereLight args={['#ffe2c0', '#3a2a20', 0.9]} />
      <directionalLight position={[6, 7, 6]} intensity={1.8} color="#ffcf9a" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0005} shadow-radius={6} />
      <C mats={mats} lang={lang} />
    </group>
  );
}
