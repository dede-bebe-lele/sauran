// Blender-де жасалған модельдер (public/models/cozy/*.glb): кейіпкер, тұрғындар, үй.
import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import { usePartMat, clayTint } from './arch.jsx';

const BASE = 'models/cozy/';
['person3_hero', 'person3_rich', 'person3_poor', 'person3_kazakh', 'house2', 'courtyard'].forEach((n) => useGLTF.preload(BASE + n + '.glb'));
function prep(scene) { scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = !!o.isSkinnedMesh ? false : true; /* тек анимациялы (skinned) торлар үшін өшіреміз — қалғаны экраннан тыс болса салынбайды */ if (o.material) { o.material.vertexColors = !!o.geometry.attributes.color; o.material.needsUpdate = true; } } }); return scene; }

// Кейіпкер: state.current = { moving, running } — анимация араласады
export function CozyHero({ state, scale = 0.9 }) {
  const { scene, animations } = useGLTF(BASE + 'person3_hero.glb');
  const obj = useMemo(() => prep(SkeletonUtils.clone(scene)), [scene]);
  const g = useRef(); const { actions } = useAnimations(animations, g); const cur = useRef(null);
  useEffect(() => { actions.Idle?.play(); cur.current = 'Idle'; }, [actions]);
  useFrame(() => {
    const s = state.current; const want = s.moving ? (s.running ? 'Run' : 'Walk') : 'Idle';
    if (want !== cur.current && actions[want]) { actions[want].reset().fadeIn(0.18).play(); actions[cur.current]?.fadeOut(0.18); cur.current = want; }
    if (actions[want]) actions[want].timeScale = s.inWater ? 0.6 : 1;
  });
  return <group ref={g} scale={scale}><primitive object={obj} /></group>;
}

// Тұрғын: GLB көшірмесі + өз анимациясы; жүріс жолымен қозғалады
function Townsperson({ kind, w }) {
  const { scene, animations } = useGLTF(BASE + 'person3_' + kind + '.glb');
  const obj = useMemo(() => prep(SkeletonUtils.clone(scene)), [scene]);
  const g = useRef(); const { actions } = useAnimations(animations, g);
  useEffect(() => { const a = actions[w.speed ? 'Walk' : (w.talk ? 'Talk' : 'Idle')]; if (a) { a.play(); a.time = (w.phase || 0) * 3; } }, [actions]);
  useFrame(({ clock }) => {
    if (!g.current) return; const t = clock.elapsedTime;
    if (w.speed) { const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0); const s = (t * w.speed + w.phase * L) % (2 * L); const k = s < L ? s / L : 2 - s / L; const dir = s < L ? 1 : -1;
      g.current.position.set(w.x0 + (w.x1 - w.x0) * k, 0, w.z0 + (w.z1 - w.z0) * k); g.current.rotation.y = Math.atan2((w.x1 - w.x0) * dir, (w.z1 - w.z0) * dir); }
    else { g.current.position.set(w.x0, 0, w.z0); g.current.rotation.y = (w.face || 0) + Math.sin(t * 0.4 + w.phase * 3) * 0.25; }
  });
  return <group ref={g} scale={0.92}><primitive object={obj} /></group>;
}
export function CozyPeople({ walkers }) {
  const { ev } = usePartMat({ id: 'houses', info: 'people', material: null });
  return <group {...ev}>{walkers.map((w, i) => <Townsperson key={i} kind={w.kind} w={{ ...w, talk: !w.speed && i % 3 === 0 }} />)}</group>;
}

// Үй: GLB-дегі әр материал → бір InstancedMesh (барлық үй бір draw call-мен); жиналған топтар (чанк) — көрінбейтіндері қиылады
export function CozyHouses({ list, mats }) {
  const { scene } = useGLTF(BASE + 'house2.glb');
  const parts = useMemo(() => {
    const out = []; scene.updateMatrixWorld(true);
    scene.traverse((o) => { if (!o.isMesh) return; const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); const name = o.material?.name || ''; out.push({ geo, name, mat: o.material }); });
    return out;
  }, [scene]);
  const pick = (p) => (p.name === 'plaster' ? mats.plasterPH : p.name === 'plaster_yard' ? mats.plasterYard : p.name === 'roof' ? mats.plasterRoof : p.mat);
  const chunks = useMemo(() => { const C = {}; list.forEach((h, i) => { const k = Math.floor((h.x + 100) / 45) + '_' + Math.floor((h.z + 120) / 45); (C[k] = C[k] || []).push(h); }); return Object.values(C); }, [list]);
  return (
    <group>
      {chunks.map((hs, ci) => <HouseChunk key={ci} hs={hs} parts={parts} pick={pick} />)}
    </group>
  );
}
function HouseChunk({ hs, parts, pick }) {
  const mats4 = useMemo(() => hs.map((h) => new THREE.Matrix4().compose(new THREE.Vector3(h.x, 0, h.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, h.rot, 0)), new THREE.Vector3(1, 1, 1))), [hs]);
  const { ev } = usePartMat({ id: 'houses', info: 'house_wall', material: null });
  return (
    <group {...ev}>
      {parts.map((p, i) => <Inst key={i} geo={p.geo} mat={pick(p)} mats4={mats4} />)}
    </group>
  );
}
function Inst({ geo, mat, mats4 }) {
  const ref = useRef();
  useEffect(() => { mats4.forEach((m, i) => ref.current.setMatrixAt(i, m)); ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); }, [mats4]);
  return <instancedMesh ref={ref} args={[geo, mat, mats4.length]} castShadow receiveShadow />;
}

// Үлгі аула (blender/courtyard.py → courtyard.glb, meshopt + webp): бір үйдің орнына тұрады.
// Сылақ/жер текстурасының өз түсі «бейтараптандырылады» (tint / текстураның орташа түсі), өлшемі Blender-дегідей (1 UV = 1 м).
const CY_MATS = { plaster: ['#efcc9a', 0.4], plaster_yard: ['#dcb582', 0.4], roof: ['#e3c494', 0.35] }; // көрші үйлердегідей реңк
export function Courtyard({ h }) {
  const { scene } = useGLTF(BASE + 'courtyard.glb');
  const obj = useMemo(() => {
    const root = scene.clone(true); const cache = {};
    root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material?.name || '';
      if (n === 'ground') { o.visible = false; return; } // қаланың өз жері бар
      o.castShadow = true; o.receiveShadow = true;
      const spec = CY_MATS[n];
      if (spec) {
        if (!cache[n]) {
          const m = o.material.clone(); m.color.copy(clayTint(spec[0])); m.emissive = new THREE.Color('#3a2410'); m.emissiveIntensity = 0.25;
          for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) { m[k] = m[k].clone(); m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; m[k].repeat.set(spec[1], spec[1]); m[k].needsUpdate = true; }
          m.vertexColors = !!o.geometry.attributes.color; m.needsUpdate = true; cache[n] = m;
        }
        o.material = cache[n];
      }
    });
    return root;
  }, [scene]);
  const { ev } = usePartMat({ id: 'houses', info: 'house_wall', material: null });
  return <group {...ev} position={[h.x, 0, h.z]} rotation={[0, h.rot, 0]}><primitive object={obj} /></group>;
}

// Түйе (blender/camel.py): екі өркешті бактриан, Idle/Walk. cargo=false — жүксіз (жайылымда).
useGLTF.preload(BASE + 'camel.glb'); useGLTF.preload(BASE + 'stall.glb');
export function CozyCamel({ position, rotation = 0, cargo = true, walk = false, phase = 0 }) {
  const { scene, animations } = useGLTF(BASE + 'camel.glb');
  const obj = useMemo(() => { const o = prep(SkeletonUtils.clone(scene)); o.traverse((m) => { if (!m.isMesh) return; const n = (m.name + ' ' + (m.material?.name || '')).toLowerCase(); if (/cargo|blanket/.test(n)) m.visible = cargo; }); return o; }, [scene, cargo]);
  const g = useRef(); const { actions } = useAnimations(animations, g);
  useEffect(() => { const a = actions[walk ? 'Walk' : 'Idle'] || actions.Idle; if (a) { a.play(); a.time = phase * 1.7; } }, [actions]);
  return <group ref={g} position={position} rotation={[0, rotation, 0]}><primitive object={obj} /></group>;
}
// Базар сөресі (blender/stall.py): ағаш сөре + қамыс шатыр + тауарлар. Еркін тұрған сөрелер — болжам (S16: дүкендер қасбет тауашаларында).
// Көп сөре — бір draw call әр материалға (InstancedMesh): 38 сөре × 11 тор → 11 тор
export function StallField({ items }) {
  const { scene } = useGLTF(BASE + 'stall.glb');
  const parts = useMemo(() => { const root = prep(scene.clone(true)); root.updateMatrixWorld(true); const out = []; root.traverse((o) => { if (o.isMesh) out.push({ geo: o.geometry, mat: o.material, m: o.matrixWorld.clone() }); }); return out; }, [scene]);
  const refs = useRef([]);
  React.useLayoutEffect(() => {
    const base = new THREE.Matrix4(), m4 = new THREE.Matrix4();
    parts.forEach((p, k) => { const im = refs.current[k]; if (!im) return; items.forEach(([x, z, r], i) => { base.makeRotationY(r).setPosition(x, 0, z); m4.multiplyMatrices(base, p.m); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); });
  }, [parts, items]);
  return <group>{parts.map((p, k) => <instancedMesh key={k} ref={(el) => (refs.current[k] = el)} args={[p.geo, p.mat, items.length]} castShadow receiveShadow />)}</group>;
}
export function CozyStall({ position, rotation = 0 }) {
  const { scene } = useGLTF(BASE + 'stall.glb');
  const obj = useMemo(() => prep(scene.clone(true)), [scene]);
  return <group position={position} rotation={[0, rotation, 0]}><primitive object={obj} /></group>;
}
// Қала сыртындағы қоныс бағы (blender/garden.py, B09): наурыз — жүзім жалаңаш, жаңа жыртылған жүйектер, арық. 12 × 10 м.
useGLTF.preload(BASE + 'garden.glb');
export function CozyGarden({ position, rotation = 0 }) {
  const { scene } = useGLTF(BASE + 'garden.glb');
  const obj = useMemo(() => prep(scene.clone(true)), [scene]);
  return <group position={position} rotation={[0, rotation, 0]}><primitive object={obj} /></group>;
}
