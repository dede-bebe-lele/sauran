// Киіз үй: кереге → уық → шаңырақ → есік → туырлық/үзік → тұндық. stage бойынша құрастыру көрінеді.
import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { rng } from './tex.js';

function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
let feltT, ornT, doorT;
const felt = () => feltT || (feltT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#efe4cc'; g.fillRect(0, 0, w, h); const r = rng(8); for (let i = 0; i < 3500; i++) { g.fillStyle = r() < .5 ? 'rgba(170,150,115,.10)' : 'rgba(255,255,250,.16)'; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 4, 0, 7); g.fill(); } for (let x = 0; x < w; x += 128) { g.strokeStyle = 'rgba(150,120,80,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, [3, 1]));
// Бау-басқұр: қызыл-көк «қошқар мүйіз»
const orn = () => ornT || (ornT = canvasTex(512, 64, (g, w, h) => { g.fillStyle = '#9e2326'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2d27a'; g.lineWidth = 5; g.lineCap = 'round'; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 32, 56); g.lineTo(x + 32, 30); g.bezierCurveTo(x + 32, 10, x + 8, 10, x + 10, 28); g.bezierCurveTo(x + 12, 38, x + 22, 36, x + 22, 28); g.moveTo(x + 32, 30); g.bezierCurveTo(x + 32, 10, x + 56, 10, x + 54, 28); g.bezierCurveTo(x + 52, 38, x + 42, 36, x + 42, 28); g.stroke(); } g.fillStyle = '#1f3a6b'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); }, [8, 1]));
// Есік: ою салынған екі жармалы ағаш есік
const doorTex = () => doorT || (doorT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#b46a2c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f1cf7a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.strokeRect(36, 60, w - 72, h / 2 - 80); g.strokeRect(36, h / 2 + 20, w - 72, h / 2 - 80); g.lineWidth = 4; for (const cy of [h / 4 + 10, (3 * h) / 4 - 10]) { g.beginPath(); g.moveTo(w / 2, cy + 40); g.lineTo(w / 2, cy); g.bezierCurveTo(w / 2, cy - 30, w / 2 - 40, cy - 30, w / 2 - 38, cy); g.moveTo(w / 2, cy); g.bezierCurveTo(w / 2, cy - 30, w / 2 + 40, cy - 30, w / 2 + 38, cy); g.stroke(); } }));

const wood = new THREE.MeshStandardMaterial({ color: '#c47a3a', roughness: 0.65 });
const woodDark = new THREE.MeshStandardMaterial({ color: '#8a4f24', roughness: 0.7 });

// Кереге: айқасқан ағаш таяқтар (instanced)
function Kerege({ R, H }) {
  const ref = useRef(); const n = 96;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); let i = 0;
    for (let k = 0; k < n / 2; k++) for (const sgn of [-1, 1]) {
      const a = (k / (n / 2)) * Math.PI * 2; const x = Math.cos(a) * R, z = Math.sin(a) * R;
      q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, sgn * 0.62, 'YXZ'));
      m.compose(new THREE.Vector3(x, H / 2, z), q, new THREE.Vector3(1, 1, 1)); ref.current.setMatrixAt(i++, m);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  }, [R, H]);
  return <instancedMesh ref={ref} args={[null, wood, n]} castShadow><boxGeometry args={[0.035, H * 1.22, 0.035]} /></instancedMesh>;
}
// Уық: керегеден шаңыраққа иілген таяқтар
function Uyks({ R, H, rS, hS, count = 64 }) {
  const ref = useRef();
  const geo = useMemo(() => { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(R, H, 0), new THREE.Vector3(R * 0.82, H + 0.15, 0), new THREE.Vector3(rS, hS, 0)); return new THREE.TubeGeometry(curve, 12, 0.025, 5, false); }, [R, H, rS, hS]);
  useLayoutEffect(() => { const m = new THREE.Matrix4(); for (let i = 0; i < count; i++) { m.makeRotationY((i / count) * Math.PI * 2); ref.current.setMatrixAt(i, m); } ref.current.instanceMatrix.needsUpdate = true; }, [count]);
  return <instancedMesh ref={ref} args={[geo, wood, count]} castShadow />;
}
function Shanyrak({ rS, hS }) {
  return (
    <group position={[0, hS, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={woodDark}><torusGeometry args={[rS, 0.07, 10, 40]} /></mesh>
      {/* күлдіреуіш (айқасқан доғалар) */}
      {[0, Math.PI / 2].map((ry) => [-0.22, 0.22].map((o) => (
        <mesh key={ry + '' + o} rotation={[0, ry, 0]} position={[0, 0, 0]} castShadow material={woodDark}>
          <tubeGeometry args={[new THREE.QuadraticBezierCurve3(new THREE.Vector3(-rS, 0, o), new THREE.Vector3(0, 0.45, o), new THREE.Vector3(rS, 0, o)), 16, 0.03, 6, false]} />
        </mesh>
      )))}
    </group>
  );
}

// Муканов 1981, с. 39–41: 1 есік жақтауы → 2 кереге → 3 бақанмен шаңырақ → 4 уықтар → 5 басқұр → 6 шым ши + есік → 7 туырлық + белдеу → 8 үзік → 9 түндік
export const YURT_STEPS = [
  { k: 'door', kk: 'Есік жақтауы', ru: 'Дверная рама' },
  { k: 'kerege', kk: 'Кереге', ru: 'Решётчатые стены (қанаты)' },
  { k: 'shanyrak', kk: 'Шаңырақ (бақанмен)', ru: 'Шаңырақ на шесте-бақане' },
  { k: 'uyk', kk: 'Уықтар', ru: 'Купольные жерди' },
  { k: 'baskur', kk: 'Басқұр', ru: 'Тканая лента-стяжка' },
  { k: 'shym', kk: 'Шым ши және есік', ru: 'Циновка шым ши и дверь' },
  { k: 'tuyrlyk', kk: 'Туырлық', ru: 'Войлок стен + белдеу' },
  { k: 'uzik', kk: 'Үзік', ru: 'Войлок купола' },
  { k: 'tundik', kk: 'Түндік', ru: 'Войлок дымового отверстия' },
];
// Жаңа бөлік пайда болғанда жұмсақ «түсу» анимациясы
function Appear({ on, children, from = 1.2 }) {
  const g = useRef(); const t = useRef(on ? 1 : 0);
  useFrame((_, dt) => { const target = on ? 1 : 0; t.current += (target - t.current) * Math.min(1, dt * 4); const k = t.current; if (g.current) { g.current.visible = k > 0.02; g.current.scale.setScalar(0.6 + 0.4 * k); g.current.position.y = (1 - k) * from; } });
  return <group ref={g}>{children}</group>;
}
let shymT;
const shym = () => shymT || (shymT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#d8c48e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = x % 6 ? 'rgba(150,120,60,.35)' : 'rgba(255,240,200,.3)'; g.fillRect(x, 0, 1.5, h); } g.strokeStyle = '#9e2326'; g.lineWidth = 3; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 16, 10); g.lineTo(x + 32, h / 2); g.lineTo(x + 16, h - 10); g.closePath(); g.stroke(); } }, [10, 1]));

export function Yurt({ position, rotation, scale = 1, stage = 9, open = 0 }) {
  const R = 3.1, H = 1.45, rS = 0.75, hS = 3.2;
  const wall = useMemo(() => new THREE.LatheGeometry([[R + 0.03, 0], [R + 0.06, 0.05], [R + 0.07, H], [R + 0.02, H + 0.08]].map(([x, y]) => new THREE.Vector2(x, y)), 64), []);
  const roof = useMemo(() => new THREE.LatheGeometry([[R + 0.12, H + 0.04], [R * 0.86, H + 0.48], [R * 0.6, H + 1.05], [rS + 0.12, hS - 0.05], [rS + 0.06, hS + 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 64), []);
  const feltMat = useMemo(() => new THREE.MeshStandardMaterial({ map: felt(), roughness: 1, side: THREE.DoubleSide }), []);
  const ornMat = useMemo(() => new THREE.MeshStandardMaterial({ map: orn(), roughness: 0.8 }), []);
  const shymMat = useMemo(() => new THREE.MeshStandardMaterial({ map: shym(), roughness: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.95 }), []);
  const doorMat = useMemo(() => new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.6 }), []);
  const dL = useRef(), dR = useRef();
  useFrame(() => { if (dL.current) { dL.current.rotation.y = THREE.MathUtils.lerp(dL.current.rotation.y, open * 1.4, 0.06); dR.current.rotation.y = -dL.current.rotation.y; } });
  const doorW = 1.0, doorH = 1.45;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Appear on={stage >= 1}>
        <group position={[0, 0, R + 0.08]}>
          <mesh position={[0, doorH + 0.06, 0]} material={woodDark} castShadow><boxGeometry args={[doorW + 0.2, 0.12, 0.12]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * (doorW / 2 + 0.05), doorH / 2, 0]} material={woodDark} castShadow><boxGeometry args={[0.1, doorH, 0.12]} /></mesh>)}
        </group>
      </Appear>
      <Appear on={stage >= 2} from={0.4}><Kerege R={R} H={H} /></Appear>
      <Appear on={stage >= 3} from={2}>
        <Shanyrak rS={rS} hS={hS} />
        {stage === 3 && <mesh position={[0.3, hS / 2, 0]} rotation={[0, 0, 0.08]} material={wood} castShadow><cylinderGeometry args={[0.04, 0.05, hS, 8]} /></mesh>}
      </Appear>
      <Appear on={stage >= 4} from={0.6}><Uyks R={R} H={H} rS={rS} hS={hS} /></Appear>
      <Appear on={stage >= 5} from={0.2}><mesh position={[0, H + 0.08, 0]} material={ornMat}><cylinderGeometry args={[R + 0.02, R + 0.02, 0.16, 64, 1, true]} /></mesh></Appear>
      <Appear on={stage >= 6} from={0.3}>
        <mesh position={[0, H / 2, 0]} material={shymMat}><cylinderGeometry args={[R + 0.05, R + 0.05, H, 64, 1, true]} /></mesh>
        <group position={[0, 0, R + 0.1]}>
          <group position={[-doorW / 2, 0, 0.02]} ref={dL}><mesh position={[doorW / 4, doorH / 2, 0]} material={doorMat} castShadow><boxGeometry args={[doorW / 2, doorH, 0.06]} /></mesh></group>
          <group position={[doorW / 2, 0, 0.02]} ref={dR}><mesh position={[-doorW / 4, doorH / 2, 0]} material={doorMat} castShadow><boxGeometry args={[doorW / 2, doorH, 0.06]} /></mesh></group>
          <pointLight position={[0, 1, -1.2]} intensity={open ? 5 : 0} distance={7} color="#ffb060" />
        </group>
      </Appear>
      <Appear on={stage >= 7} from={0.5}>
        <mesh geometry={wall} material={feltMat} castShadow receiveShadow />
        <mesh position={[0, H * 0.72, 0]} material={ornMat}><cylinderGeometry args={[R + 0.09, R + 0.09, 0.26, 64, 1, true]} /></mesh>
        {[0.35, 1.05].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R + 0.09, 0.018, 6, 64]} /><meshStandardMaterial color="#5a3a24" /></mesh>)}
      </Appear>
      <Appear on={stage >= 8} from={1.2}><mesh geometry={roof} material={feltMat} castShadow receiveShadow /></Appear>
      <Appear on={stage >= 9} from={1.5}><mesh position={[0, hS + 0.05, 0.2]} rotation={[-0.35, 0, 0]} material={feltMat} castShadow><circleGeometry args={[rS + 0.25, 32]} /></mesh></Appear>
      {stage >= 7 && <pointLight position={[0, 1.2, 0]} intensity={2.2} distance={5} color="#ffa24a" />}
      {stage >= 9 && <YurtInterior />}
    </group>
  );
}

// Арба үстіндегі үй (Рұзбихан, с. 94, 128): үлкен дөңгелекті арбадағы күмбезді киіз үй
export function WagonYurt({ position, rotation }) {
  const feltMat = useMemo(() => new THREE.MeshStandardMaterial({ map: felt(), roughness: 1 }), []);
  const ornMat = useMemo(() => new THREE.MeshStandardMaterial({ map: orn(), roughness: 0.8 }), []);
  const dome = useMemo(() => new THREE.LatheGeometry([[1.6, 0], [1.62, 0.8], [1.4, 1.3], [0.9, 1.75], [0.35, 1.95], [0, 1.98]].map(([x, y]) => new THREE.Vector2(x, y)), 48), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.05, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[3.6, 0.18, 2.6]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0.95, s * 1.4]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh material={woodDark} castShadow><torusGeometry args={[0.9, 0.08, 8, 24]} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} rotation={[0, 0, (k / 6) * Math.PI]} material={woodDark}><boxGeometry args={[1.8, 0.06, 0.06]} /></mesh>)}
        </group>
      ))}
      <mesh position={[2.8, 0.75, 0]} rotation={[0, 0, -0.25]} material={wood} castShadow><boxGeometry args={[2.2, 0.1, 0.1]} /></mesh>
      <group position={[0, 1.14, 0]}>
        <mesh geometry={dome} material={feltMat} castShadow receiveShadow />
        <mesh position={[0, 0.55, 0]} material={ornMat}><cylinderGeometry args={[1.63, 1.63, 0.2, 48, 1, true]} /></mesh>
        <mesh position={[1.62, 0.45, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.45, 0.35]} /><meshStandardMaterial color="#8a5a32" /></mesh>
      </group>
    </group>
  );
}

// Киіз үйдің іші: сырмақ, сандық, ошақ, тұскиіз (жалпы этнографиялық бейне — болжам ретінде белгіленеді)
let syrT, tusT;
const syrmaq = () => syrT || (syrT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#7a1f1f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f0d9a0'; g.lineWidth = 10; g.strokeRect(20, 20, w - 40, h - 40); g.fillStyle = '#1f3a6b'; for (let y = 90; y < h - 60; y += 110) for (let x = 90; x < w - 60; x += 110) { g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.moveTo(0, 0); g.bezierCurveTo(30, -10, 40, -40, 12, -44); g.bezierCurveTo(0, -46, -2, -30, 8, -28); } g.strokeStyle = '#f0d9a0'; g.lineWidth = 6; g.stroke(); g.restore(); } }));
const tuskiz = () => tusT || (tusT = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#20345e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8c56a'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); for (let x = 70; x < w; x += 120) { g.beginPath(); g.moveTo(x, h - 50); g.lineTo(x, 110); g.bezierCurveTo(x, 50, x - 50, 50, x - 46, 100); g.moveTo(x, 110); g.bezierCurveTo(x, 50, x + 50, 50, x + 46, 100); g.stroke(); } }));
export function YurtInterior() {
  const fire = useRef();
  useFrame(({ clock }) => { if (fire.current) fire.current.intensity = 5 + Math.sin(clock.elapsedTime * 11) * 1.2 + Math.sin(clock.elapsedTime * 6.3); });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><circleGeometry args={[3.05, 48]} /><meshStandardMaterial map={syrmaq()} roughness={1} /></mesh>
      <mesh position={[0, 0.6, -2.95]} rotation={[0, 0, 0]}><planeGeometry args={[2.4, 1.1]} /><meshStandardMaterial map={tuskiz()} side={THREE.DoubleSide} /></mesh>
      {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 0.35, -2.35]} castShadow><boxGeometry args={[0.9, 0.6, 0.55]} /><meshStandardMaterial color="#8a3d22" roughness={0.6} /></mesh>)}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.12, 0]}><torusGeometry args={[0.32, 0.08, 8, 20]} rotation={[Math.PI / 2, 0, 0]} /><meshStandardMaterial color="#3a2a20" /></mesh>
        <mesh position={[0, 0.3, 0]}><coneGeometry args={[0.18, 0.45, 12]} /><meshStandardMaterial color="#ffcf6a" emissive="#ff7a20" emissiveIntensity={5} toneMapped={false} /></mesh>
        <pointLight ref={fire} position={[0, 0.6, 0]} distance={7} color="#ff9a40" intensity={5} />
      </group>
    </group>
  );
}
