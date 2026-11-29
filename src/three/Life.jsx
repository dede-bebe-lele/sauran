// Тірі әлем: киіктер (жейрен) жыңғыл арасында (Рұзбихан, с. 75, 140), ауылдағы ит (археозоология: ит сүйектері),
// аспанда қалықтаған бүркіт (Рұзбихан хан аңшылығындағы «бүркіт тұқымын» сипаттайды), түтін (тандыр, түндік), бұлттар.
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { build } from './Animals.jsx';
import { usePartMat } from './arch.jsx';

const S = (r, d = 2) => new THREE.IcosahedronGeometry(r, d);
const C = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
const soft = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.85, sheen: 0.8, sheenColor: new THREE.Color('#fff4e6') });
let G = {};
function gazelleGeo() {
  if (G.gaz) return G.gaz; const fur = '#d9a86a', white = '#fbf3e6', dark = '#3a2a20';
  const body = build([[C(0.2, 0.5), fur, [0, 0.72, 0], [Math.PI / 2, 0, 0]], [S(0.17, 2), white, [0, 0.62, 0], [0, 0, 0], [1.05, 0.6, 1.9]],
    ...[[-0.1, 0.24], [0.1, 0.24], [-0.1, -0.24], [0.1, -0.24]].map(([x, z]) => [C(0.03, 0.55), fur, [x, 0.3, z]]), [S(0.06, 1), white, [0, 0.78, -0.42]]]);
  const head = build([[C(0.07, 0.3), fur, [0, 0.12, 0.04], [-0.4, 0, 0]], [S(0.11, 2), fur, [0, 0.3, 0.12], [0, 0, 0], [0.85, 0.9, 1.3]], [S(0.05, 1), white, [0, 0.27, 0.24]],
    ...[-1, 1].map((s) => [C(0.015, 0.22), dark, [s * 0.05, 0.48, 0.06], [-0.4, 0, s * 0.15]]), ...[-1, 1].map((s) => [S(0.045, 1), fur, [s * 0.1, 0.4, 0.06], [0, 0, s * 0.6], [1.4, 0.6, 0.8]]),
    ...[-1, 1].map((s) => [S(0.022, 1), dark, [s * 0.065, 0.33, 0.2]])]);
  return (G.gaz = { body, head, hp: [0, 0.82, 0.36] });
}
function dogGeo() {
  if (G.dog) return G.dog; const fur = '#c99a62', white = '#f6eddc', dark = '#3a2a20';
  const body = build([[C(0.17, 0.36), fur, [0, 0.42, 0], [Math.PI / 2, 0, 0]], [S(0.13, 2), white, [0, 0.38, 0.16], [0, 0, 0], [1, 0.8, 1.2]],
    ...[[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]].map(([x, z]) => [C(0.045, 0.22), fur, [x, 0.16, z]]), ...[[-0.09, 0.17], [0.09, 0.17], [-0.09, -0.17], [0.09, -0.17]].map(([x, z]) => [S(0.05, 1), white, [x, 0.03, z + 0.02]])]);
  const head = build([[S(0.15, 3), fur, [0, 0, 0]], [S(0.08, 2), white, [0, -0.04, 0.12], [0, 0, 0], [1, 0.8, 1.1]], [S(0.03, 1), dark, [0, -0.01, 0.21]],
    ...[-1, 1].map((s) => [S(0.06, 2), dark, [s * 0.12, 0.1, -0.02], [0, 0, s * 0.4], [0.7, 1.3, 0.5]]), ...[-1, 1].map((s) => [S(0.022, 1), dark, [s * 0.06, 0.04, 0.13]])]);
  const tail = build([[C(0.035, 0.18), fur, [0, 0.1, 0], [0, 0, 0]], [S(0.045, 1), white, [0, 0.22, 0]]]);
  return (G.dog = { body, head, tail });
}

export function Gazelles({ spots }) {
  const g = useMemo(() => gazelleGeo(), []); const refs = useRef([]), heads = useRef([]);
  const { ev } = usePartMat({ id: 'nature', info: 'gazelle', material: soft });
  const st = useMemo(() => spots.map(([x, z], i) => ({ x, z, ox: x, oz: z, a: i * 1.7, t: 0, mode: 0 })), []);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    st.forEach((s, i) => {
      const r = refs.current[i]; if (!r) return;
      s.t -= dt; if (s.t <= 0) { s.mode = Math.random() < 0.45 ? 1 : 0; s.t = 2 + Math.random() * 4; if (s.mode) s.a += (Math.random() - 0.5) * 2; }
      if (s.mode) { const nx = s.x + Math.sin(s.a) * dt * 2.2, nz = s.z + Math.cos(s.a) * dt * 2.2; if (Math.hypot(nx - s.ox, nz - s.oz) < 14) { s.x = nx; s.z = nz; } else s.a += Math.PI * 0.6; }
      r.position.set(s.x, s.mode ? Math.abs(Math.sin(t * 9 + i)) * 0.08 : 0, s.z); r.rotation.y = s.a;
      if (heads.current[i]) heads.current[i].rotation.x = s.mode ? 0 : Math.max(0, Math.sin(t * 0.5 + i)) * 1.0;
    });
  });
  return st.map((_, i) => (
    <group key={i} ref={(el) => (refs.current[i] = el)} {...ev}>
      <mesh geometry={g.body} material={soft} castShadow />
      <group ref={(el) => (heads.current[i] = el)} position={g.hp}><mesh geometry={g.head} material={soft} castShadow /></group>
    </group>
  ));
}

// Ит: ауыл маңында жүреді, кейіпкер жақындаса — соңынан ереді, құйрығын бұлғайды
export function Dog({ home = [256, -16], player }) {
  const g = useMemo(() => dogGeo(), []); const r = useRef(), h = useRef(), tl = useRef(); const s = useMemo(() => ({ x: home[0], z: home[1], a: 0 }), []);
  const { ev } = usePartMat({ id: 'nature', info: 'dog', material: soft });
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime; const p = player.current; const dHome = Math.hypot(p.x - home[0], p.z - home[1]);
    let tx = home[0] + Math.sin(t * 0.2) * 4, tz = home[1] + Math.cos(t * 0.2) * 4;
    if (dHome < 35) { tx = p.x - 1.4; tz = p.z - 1.4; }
    const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz); const moving = d > 1.2;
    if (moving) { const sp = Math.min(d, 1) * (d > 6 ? 9 : 4.5) * dt; s.x += dx / d * sp; s.z += dz / d * sp; let da = Math.atan2(dx, dz) - s.a; da = Math.atan2(Math.sin(da), Math.cos(da)); s.a += da * Math.min(1, dt * 8); }
    if (!r.current) return; r.current.position.set(s.x, moving ? Math.abs(Math.sin(t * 14)) * 0.06 : 0, s.z); r.current.rotation.y = s.a;
    if (tl.current) tl.current.rotation.z = Math.sin(t * (moving ? 16 : 9)) * 0.6;
    if (h.current) h.current.rotation.x = moving ? 0 : Math.sin(t * 1.3) * 0.1 - 0.1;
  });
  return (
    <group ref={r} {...ev}>
      <mesh geometry={g.body} material={soft} castShadow />
      <group ref={h} position={[0, 0.58, 0.28]}><mesh geometry={g.head} material={soft} castShadow /></group>
      <group ref={tl} position={[0, 0.5, -0.28]} rotation={[-0.6, 0, 0]}><mesh geometry={g.tail} material={soft} /></group>
    </group>
  );
}

// Бүркіт: биікте шеңбер жасап қалықтайды, қанатын анда-санда қағады
export function Eagle({ center = [270, 0, -20] }) {
  const r = useRef(), wl = useRef(), wr = useRef();
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a3d28', roughness: 0.9 }), []);
  const wing = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.6, 0.25, 1.3, 0.05); s.lineTo(1.2, -0.15); s.quadraticCurveTo(0.6, -0.25, 0, -0.3); s.closePath(); return new THREE.ShapeGeometry(s); }, []);
  useFrame(({ clock }) => { const t = clock.elapsedTime * 0.18; if (!r.current) return; r.current.position.set(center[0] + Math.cos(t) * 40, 34 + Math.sin(t * 2) * 3, center[2] + Math.sin(t) * 40); r.current.rotation.set(0, -t, 0.25); const f = Math.sin(clock.elapsedTime * 7) * (Math.sin(clock.elapsedTime * 0.5) > 0.6 ? 0.5 : 0.06); if (wl.current) { wl.current.rotation.z = f; wr.current.rotation.z = -f; } });
  return (
    <group ref={r}>
      <mesh material={mat} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.18, 0.7, 4, 8]} /></mesh>
      <group ref={wl}><mesh geometry={wing} material={mat} rotation={[Math.PI / 2, 0, 0]} position={[0.1, 0, 0.1]} /></group>
      <group ref={wr} scale={[-1, 1, 1]}><mesh geometry={wing} material={mat} rotation={[Math.PI / 2, 0, 0]} position={[0.1, 0, 0.1]} /></group>
    </group>
  );
}

// Түтін: жұмсақ, баяу көтерілетін бұлттар (Points — бір draw call)
export function Smoke({ sources }) {
  const N = sources.length * 10; const ref = useRef();
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }, []);
  const { geo, mat, seeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); geo.setAttribute('aLife', new THREE.Float32BufferAttribute(new Float32Array(N), 1));
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTex: { value: tex } },
      vertexShader: 'attribute float aLife; varying float vL; void main(){ vL = aLife; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = (60.0 + aLife * 260.0) / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uTex; varying float vL; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vec3(0.94, 0.92, 0.9), t.a * 0.42 * (1.0 - vL) * smoothstep(0.0, 0.12, vL)); }' });
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    return { geo, mat, seeds: Array.from({ length: N }, (_, i) => Math.random()) };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime; const P = geo.attributes.position, A = geo.attributes.aLife;
    for (let i = 0; i < N; i++) { const s = sources[Math.floor(i / 10)]; const l = ((t * 0.12 + seeds[i]) % 1); P.setXYZ(i, s[0] + Math.sin(l * 4 + seeds[i] * 9) * 0.5 + l * 2.2, s[1] + l * 7, s[2] + l * 1.2); A.setX(i, l); }
    P.needsUpdate = true; A.needsUpdate = true;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}

// Бұлттар: жұмсақ, жалпақ асты, баяу жылжиды
export function Clouds({ n = 9 }) {
  const geo = useMemo(() => { const parts = []; const r = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647); const rr = r(11);
    for (let k = 0; k < 7; k++) { const g = new THREE.IcosahedronGeometry(4 + rr() * 4, 2); g.translate((rr() - 0.5) * 16, rr() * 2, (rr() - 0.5) * 7); parts.push(g); }
    const m = parts.map((g) => g.toNonIndexed()); const merged = new THREE.BufferGeometry(); const pos = [], nor = []; m.forEach((g) => { pos.push(...g.attributes.position.array); g.computeVertexNormals(); nor.push(...g.attributes.normal.array); });
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); merged.scale(1, 0.55, 1); return merged; }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff6ee', roughness: 1, emissive: '#ffd9c0', emissiveIntensity: 0.25, transparent: true, opacity: 0.92 }), []);
  const ref = useRef(); const data = useMemo(() => Array.from({ length: n }, (_, i) => [(i / n) * 700 - 250, 70 + (i % 3) * 12, ((i * 53) % 260) - 130, 0.7 + (i % 4) * 0.2]), []);
  useFrame(({ clock }) => { if (!ref.current) return; ref.current.children.forEach((c, i) => { const d = data[i]; c.position.x = ((d[0] + clock.elapsedTime * 1.2 + 300) % 760) - 330; }); });
  return <group ref={ref}>{data.map(([x, y, z, s], i) => <mesh key={i} geometry={geo} material={mat} position={[x, y, z]} scale={s} />)}</group>;
}
