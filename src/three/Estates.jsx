// Қала маңындағы қоныстар (усадьба): ≈350 қоныс 1,4–1,6 км радиуста, үй + қоршалған бақ 0,5–1 га — бақтар, жүзімдіктер (B09).
// Үй — 2004 ж. қазылған 7,7 × 7,6 м үй (R04): қабырға ≈1,1 м, тауашалар, сәкі, екі ошақ, қамыс төбе.
// Наурыз: жүзім әлі жапырақсыз — сөреде жалаңаш сабақтар.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Part, usePartMat } from './arch.jsx';
import { CozyGarden } from './Cozy.jsx';
import { InstancedTrees } from './Trees.jsx';

const RB = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 2, r);
const wood = new THREE.MeshStandardMaterial({ color: '#7a5434', roughness: 0.9 });
const vine = new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 1 });
const dark = new THREE.MeshBasicMaterial({ color: '#1e130c' });

function Estate({ x, z, w, d, rot = 0, mats, addBox }) {
  const cs = Math.cos(rot), sn = Math.sin(rot); const T = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
  useMemo(() => {
    const seg = (x0, z0, x1, z1) => { const [ax, az] = T(x0, z0), [bx, bz] = T(x1, z1); addBox((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) / 2, 0.4, -Math.atan2(bz - az, bx - ax)); };
    seg(-w / 2, -d / 2, w / 2, -d / 2); seg(-w / 2, -d / 2, -w / 2, d / 2); seg(w / 2, -d / 2, w / 2, d / 2); seg(-w / 2, d / 2, -1.5, d / 2); seg(1.5, d / 2, w / 2, d / 2);
    const [hx, hz] = T(-w / 2 + 5.5, -d / 2 + 5.5); addBox(hx, hz, 3.9, 3.9, rot);
  }, []);
  const trees = useMemo(() => { const out = []; for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const [tx, tz] = T(2 + i * 4, -d / 2 + 4 + k * 4.5); out.push([tx, tz, 0.7 + ((i + k) % 3) * 0.08, i + k]); } return out; }, []);
  const { ev: gardenEv } = usePartMat({ id: 'estate', info: 'vineyard', status: 'text', material: null });
  return (
    <group>
      <group position={[x, 0, z]} rotation={[0, rot, 0]}>
        {/* пахса қоршау, қақпасы оңтүстікте */}
        {[[0, -d / 2, w, 0.7], [-w / 2, 0, 0.7, d], [w / 2, 0, 0.7, d], [-(w / 4 + 0.75), d / 2, w / 2 - 1.5, 0.7], [w / 4 + 0.75, d / 2, w / 2 - 1.5, 0.7]].map(([px, pz, sw, sd], i) => <Part key={i} id="estate" info="estate_wall" status="hypothesis" material={mats.mudDark} position={[px, 0.8, pz]} geometry={RB(sw, 1.6, sd, 0.25)} edges={false} />)}
        {/* үй 7,7 × 7,6 м (R04) */}
        <group position={[-w / 2 + 5.5, 0, -d / 2 + 5.5]}>
          <Part id="estate" info="estate_house" status="excavated" material={mats.mud} position={[0, 1.6, 0]} geometry={RB(7.7, 3.2, 7.6, 0.2)} edges={false} />
          <Part id="estate" info="estate_house" status="hypothesis" material={mats.plaster} position={[0, 3.35, 0]} geometry={RB(8.0, 0.3, 7.9, 0.12)} edges={false} />
          <mesh position={[3.87, 1.0, 0]} rotation={[0, Math.PI / 2, 0]} material={dark}><planeGeometry args={[1.0, 1.9]} /></mesh>
          {[-1.8, 1.8].map((zz) => <mesh key={zz} position={[3.87, 1.6, zz]} rotation={[0, Math.PI / 2, 0]} material={dark}><planeGeometry args={[0.7, 0.62]} /></mesh>)}
        </group>
        {/* бақ: жалаңаш жүзім сөрелері, жүйектер, арық (blender/garden.py; B09 — түрлері белгісіз) */}
        <group {...gardenEv}><CozyGarden position={[w / 2 - 6.6, 0, d / 2 - 5.6]} /></group>
      </group>
      <InstancedTrees spots={trees} color="#9bbb5e" />
    </group>
  );
}
export function Estates({ mats, addBox }) {
  const list = [[244, 66, 24, 20, 0.05], [238, -84, 24, 20, -0.08]];
  return list.map(([x, z, w, d, r], i) => <Estate key={i} x={x} z={z} w={w} d={d} rot={r} mats={mats} addBox={addBox} />);
}
