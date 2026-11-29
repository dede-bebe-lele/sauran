// Ағаштар: жұмсақ «бұлт» тәждер (бірнеше дөңгелек топ), барлығы инстанс → 2 draw call.
// Түрі белгісіз: Рұзбихан «әр түрлі әдемі ағаштар» дейді (с. 140) → «болжам» мәртебесі.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { mergeList } from './Houses.jsx';
import { InstPart, usePartMat } from './arch.jsx';

function rng(s) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function crownGeo(seed) {
  const r = rng(seed); const parts = [];
  const clumps = [[0, 0, 0, 1.55], [0.95, -0.35, 0.3, 1.05], [-0.9, -0.3, -0.25, 1.1], [0.2, -0.3, -1.0, 1.0], [-0.25, -0.25, 0.95, 1.0], [0.1, 0.75, 0.05, 1.0]];
  clumps.forEach(([x, y, z, s]) => {
    const g = new THREE.IcosahedronGeometry(s, 2); const p = g.attributes.position; const col = [];
    for (let i = 0; i < p.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = v.clone().normalize();
      const bump = 1 + 0.09 * Math.sin(n.x * 7 + seed) * Math.sin(n.y * 6) * Math.sin(n.z * 8 + 1);
      v.multiplyScalar(bump); p.setXYZ(i, v.x + x, v.y * 0.9 + y, v.z + z);
      // жоғарғы жағы ашық, асты күңгірт (жұмсақ көлеңке)
      const k = 0.62 + 0.38 * THREE.MathUtils.smoothstep(n.y, -0.8, 0.9) + (r() - 0.5) * 0.04; col.push(k, k, k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); parts.push(g);
  });
  return mergeList(parts, ['position', 'normal', 'color']);
}
const crownMats = {};
function crownMat(color) { return crownMats[color] || (crownMats[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.92, vertexColors: true })); }
const bark = new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 1 });

// Blender ағаштары (tree1..3.glb): әр нұсқа × әр материал = бір InstancedMesh
import { useGLTF } from '@react-three/drei';
['tree1', 'tree2', 'tree3'].forEach((n) => useGLTF.preload('models/cozy/' + n + '.glb'));
function useTreeParts(name) {
  const { scene } = useGLTF('models/cozy/' + name + '.glb');
  return useMemo(() => { const out = []; scene.updateMatrixWorld(true); scene.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const m = o.material; m.vertexColors = !!g.attributes.color; out.push({ g, m }); } }); return out; }, [scene]);
}
function TreeVariant({ parts, spots, id, info }) {
  const { ev } = usePartMat({ id, info, material: null });
  const mats = useMemo(() => spots.map(([x, z, s = 1, ry = 0]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s * 0.95, s * 0.95, s * 0.95))), [spots]);
  return <group {...ev}>{parts.map((p, i) => <TInst key={i} geo={p.g} mat={p.m} mats={mats} />)}</group>;
}
function TInst({ geo, mat, mats }) {
  const ref = React.useRef();
  React.useLayoutEffect(() => { mats.forEach((m, i) => ref.current.setMatrixAt(i, m)); ref.current.instanceMatrix.needsUpdate = true; ref.current.computeBoundingSphere(); }, [mats]);
  return <instancedMesh ref={ref} args={[geo, mat, mats.length]} castShadow receiveShadow />;
}
export function InstancedTrees({ spots, id = 'nature', info = 'tree' }) {
  const P = [useTreeParts('tree1'), useTreeParts('tree2'), useTreeParts('tree3')];
  const groups = useMemo(() => [0, 1, 2].map((v) => spots.filter((_, i) => i % 3 === v)), [spots]);
  return <group>{groups.map((sp, v) => sp.length ? <TreeVariant key={v} parts={P[v]} spots={sp} id={id} info={info} /> : null)}</group>;
}
