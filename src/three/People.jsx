// Тұрғындар (кейіпкер стилінде, «қуыршақ» пропорциясы). Киім — дереккөз бойынша:
// қала тұрғыны: жама + фараджи (жеңі ұзын шекпен иыққа жамылады), тақия үстінен ұшы салбыраған сәлде, етік (Пугаченкова 1952; Уасыфи);
// кедей: тізеге дейінгі шапан; қазақтар: бұлғын/тиін тон (Рұзбихан, с. 94). Бойы: ер 164–171 см (Ходжайов 1987).
// Әйелдер киімі бойынша деректер біздің жинақта жоқ → көрсетпедік.
import React, { useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { build } from './Animals.jsx';
import { usePartMat } from './arch.jsx';

const S = (r, d = 2) => new THREE.IcosahedronGeometry(r, d);
const C = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14);
const L = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const skin = '#e6b892', eye = '#1a120d';
function face(y) { return [...[-1, 1].map((s) => [S(0.032, 2), eye, [s * 0.078, y, 0.228], [0, 0, 0], [1, 1.2, 0.55]]), ...[-1, 1].map((s) => [S(0.009, 1), '#ffffff', [s * 0.078 + 0.01, y + 0.014, 0.245]]), [new THREE.TorusGeometry(0.022, 0.006, 6, 14, Math.PI), '#7a3a2a', [0, y - 0.07, 0.232], [0.2, 0, Math.PI]], [S(0.034, 1), '#f5a99a', [0.13, y - 0.05, 0.19], [0, 0, 0], [1, 0.7, 0.5]], [S(0.034, 1), '#f5a99a', [-0.13, y - 0.05, 0.19], [0, 0, 0], [1, 0.7, 0.5]]]; }
function personGeo(kind) {
  const H = 1.0; // head center
  const parts = [[S(0.25, 3), skin, [0, H, 0], [0, 0, 0], [1, 0.95, 0.96]], ...face(H - 0.02)];
  if (kind === 'rich') {
    parts.push([L([[0, 0.12], [0.2, 0.12], [0.27, 0.3], [0.21, 0.72], [0.12, 0.8], [0, 0.8]]), '#3e5f8c'], // жама
      [L([[0.2, 0.24], [0.29, 0.28], [0.25, 0.74], [0.14, 0.82]]), '#7a2f28'], // фараджи (иыққа жамылған)
      [C(0.035, 0.05), '#d9b25e', [0, 0.52, 0], [Math.PI / 2, 0, 0], [6, 1, 5.2]], // белбеу
      [new THREE.TorusGeometry(0.2, 0.08, 10, 24), '#f6f1e6', [0, H + 0.16, 0], [Math.PI / 2, 0, 0], [1, 1, 0.7]], [S(0.17, 2), '#efe7d6', [0, H + 0.21, 0], [0, 0, 0], [1, 0.6, 1]], [C(0.035, 0.22), '#f6f1e6', [0.08, H - 0.02, -0.2], [0.3, 0, 0.2]],
      );
  } else if (kind === 'poor') {
    parts.push([L([[0, 0.3], [0.2, 0.3], [0.24, 0.4], [0.2, 0.74], [0.11, 0.8], [0, 0.8]]), '#a8865c'],
      [C(0.035, 0.05), '#6b4a2f', [0, 0.52, 0], [Math.PI / 2, 0, 0], [6, 1, 5.2]],
      [new THREE.TorusGeometry(0.19, 0.07, 10, 24), '#e3d6bb', [0, H + 0.16, 0], [Math.PI / 2, 0, 0], [1, 1, 0.7]], [S(0.16, 2), '#8a5a3a', [0, H + 0.2, 0], [0, 0, 0], [1, 0.55, 1]]);
  } else { // kazakh: тон
    parts.push([L([[0, 0.1], [0.23, 0.1], [0.3, 0.3], [0.24, 0.72], [0.14, 0.8], [0, 0.8]]), '#9a6238'],
      [new THREE.TorusGeometry(0.16, 0.075, 12, 28), '#f0dcb8', [0, 0.8, 0], [Math.PI / 2, 0, 0]], // жүн жаға
      [L([[0.23, 0.1], [0.31, 0.12], [0.3, 0.2], [0.24, 0.18]]), '#f0dcb8'], // етек жиегі
      [C(0.035, 0.05), '#b8402f', [0, 0.5, 0], [Math.PI / 2, 0, 0], [6.6, 1, 5.8]],
      [L([[0, 0.2], [0.1, 0.19], [0.17, 0.1], [0.2, 0.0]], 24), '#c0392b', [0, H + 0.17, -0.02]], [new THREE.TorusGeometry(0.2, 0.06, 12, 28), '#f0dcb8', [0, H + 0.17, -0.02], [Math.PI / 2, 0, 0]], [S(0.035, 1), '#f2b63c', [0, H + 0.38, -0.02]], // бөрік (болжам)
      );
  }
  const robe = kind === 'rich' ? '#3e5f8c' : kind === 'poor' ? '#a8865c' : '#9a6238';
  const arm = build([[C(0.058, 0.24), robe, [0, -0.15, 0]], [S(0.055, 2), skin, [0, -0.33, 0.01]]]);
  const leg = build([[C(0.065, 0.16), kind === 'poor' ? '#d8cbb0' : '#3a2a20', [0, -0.12, 0]], [S(0.075, 2), '#2a1c14', [0, -0.27, 0.03], [0, 0, 0], [1, 0.7, 1.35]]]);
  return { body: build(parts.filter((p) => !p.isLeg)), arm, leg };
}
const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.8, sheen: 0.6, sheenColor: new THREE.Color('#fff2e0') });
const SH = new THREE.CircleGeometry(0.32, 16).rotateX(-Math.PI / 2);
const shMat = new THREE.MeshBasicMaterial({ color: '#2a1a0a', transparent: true, opacity: 0.2, depthWrite: false });

// walkers: [kind, x0, z0, x1, z1, speed, phase]; speed 0 → тұрады (сөйлесіп тұр)
export function People({ walkers }) {
  const kinds = ['rich', 'poor', 'kazakh'];
  const geos = useMemo(() => Object.fromEntries(kinds.map((k) => [k, personGeo(k)])), []);
  const groups = useMemo(() => kinds.map((k) => walkers.map((w, i) => ({ ...w, i })).filter((w) => w.kind === k)), [walkers]);
  const refs = useRef(kinds.map(() => ({ body: null, al: null, ar: null, ll: null, lr: null }))), sh = useRef();
  const { ev } = usePartMat({ id: 'houses', info: 'people', material: mat });
  const P = useMemo(() => new THREE.Matrix4(), []), J = useMemo(() => new THREE.Matrix4(), []), O = useMemo(() => new THREE.Matrix4(), []), q = useMemo(() => new THREE.Quaternion(), []), e = useMemo(() => new THREE.Euler(), []), v = useMemo(() => new THREE.Vector3(), []), sc = useMemo(() => new THREE.Vector3(1.3, 1.3, 1.3), []), one = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; let si = 0;
    groups.forEach((list, gi) => { const R = refs.current[gi]; if (!R.body) return; list.forEach((w, j) => {
      let x = w.x0, z = w.z0, yaw = w.face || 0, bob = 0, sway = 0, swing = 0;
      if (w.speed) { const L = Math.hypot(w.x1 - w.x0, w.z1 - w.z0); const s = ((t * w.speed + w.phase * L) % (2 * L)); const k = s < L ? s / L : 2 - s / L; x = w.x0 + (w.x1 - w.x0) * k; z = w.z0 + (w.z1 - w.z0) * k; const dir = s < L ? 1 : -1; yaw = Math.atan2((w.x1 - w.x0) * dir, (w.z1 - w.z0) * dir); const ph = t * 7 + w.phase * 9; bob = Math.abs(Math.sin(ph)) * 0.04; sway = Math.sin(ph) * 0.04; swing = Math.sin(ph) * 0.55; }
      else { sway = Math.sin(t * 1.3 + w.phase * 5) * 0.03; yaw += Math.sin(t * 0.4 + w.phase * 3) * 0.3; swing = Math.sin(t * 1.1 + w.phase * 4) * 0.12; }
      P.compose(v.set(x, bob, z), q.setFromEuler(e.set(0, yaw, sway)), sc); R.body.setMatrixAt(j, P);
      const joint = (im, px, py, rx, rz) => { J.compose(v.set(px, py, 0), q.setFromEuler(e.set(rx, 0, rz)), one); O.multiplyMatrices(P, J); im.setMatrixAt(j, O); };
      joint(R.al, -0.25, 0.74, -swing, -0.18); joint(R.ar, 0.25, 0.74, swing, 0.18);
      joint(R.ll, -0.09, 0.3, swing * 0.8, 0); joint(R.lr, 0.09, 0.3, -swing * 0.8, 0);
      sh.current?.setMatrixAt(si++, P.compose(v.set(x, 0.03, z), q.identity(), sc));
    }); ['body', 'al', 'ar', 'll', 'lr'].forEach((k) => (R[k].instanceMatrix.needsUpdate = true)); });
    if (sh.current) sh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group {...ev}>
      {groups.map((list, gi) => list.length ? (
        <group key={gi}>
          <instancedMesh ref={(el) => (refs.current[gi].body = el)} args={[geos[kinds[gi]].body, mat, list.length]} castShadow frustumCulled={false} />
          <instancedMesh ref={(el) => (refs.current[gi].al = el)} args={[geos[kinds[gi]].arm, mat, list.length]} castShadow frustumCulled={false} />
          <instancedMesh ref={(el) => (refs.current[gi].ar = el)} args={[geos[kinds[gi]].arm, mat, list.length]} castShadow frustumCulled={false} />
          <instancedMesh ref={(el) => (refs.current[gi].ll = el)} args={[geos[kinds[gi]].leg, mat, list.length]} castShadow frustumCulled={false} />
          <instancedMesh ref={(el) => (refs.current[gi].lr = el)} args={[geos[kinds[gi]].leg, mat, list.length]} castShadow frustumCulled={false} />
        </group>) : null)}
      <instancedMesh ref={sh} args={[SH, shMat, walkers.length]} frustumCulled={false} />
    </group>
  );
}
