// Кейіпкер: ақ «винил» қуыршақ (пайдаланушының референсі бойынша) — үлкен дөңгелек бас, нүкте көздер,
// кішкентай күлкі, жұмсақ дене, аяқ киім. Бастағы шағын ақ сәлде — қала тұрғындарының киімі (тақия үстінен сәлде; Пугаченкова 1952).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { CozyHero } from './Cozy.jsx';

function useHeroMats() {
  return useMemo(() => ({
    vinyl: new THREE.MeshPhysicalMaterial({ color: '#f1c39c', roughness: 0.55, clearcoat: 0.2, sheen: 0.5, sheenColor: new THREE.Color('#ffd9c0') }),
    robe: new THREE.MeshPhysicalMaterial({ color: '#2f6db5', roughness: 0.8, sheen: 1, sheenColor: new THREE.Color('#9cc6ff') }),
    trim: new THREE.MeshStandardMaterial({ color: '#f2b63c', roughness: 0.5, metalness: 0.2 }),
    pants: new THREE.MeshStandardMaterial({ color: '#4b3a2c', roughness: 0.9 }),
    hair: new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 0.6 }),
    cap: new THREE.MeshPhysicalMaterial({ color: '#1f7a55', roughness: 0.7, sheen: 1, sheenColor: new THREE.Color('#7fe0b0') }),
    gold: new THREE.MeshStandardMaterial({ color: '#f2c14e', metalness: 0.5, roughness: 0.35, emissive: '#7a5a10', emissiveIntensity: 0.25 }),
    shoe: new THREE.MeshPhysicalMaterial({ color: '#7a4a2a', roughness: 0.45, clearcoat: 0.4 }),
    sole: new THREE.MeshStandardMaterial({ color: '#3a2418', roughness: 0.7 }),
    cloth: new THREE.MeshPhysicalMaterial({ color: '#fbf7ef', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffffff') }),
    eye: new THREE.MeshStandardMaterial({ color: '#1b1512', roughness: 0.25 }),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    mouth: new THREE.MeshStandardMaterial({ color: '#5a3a30', roughness: 0.6 }),
    blush: new THREE.MeshBasicMaterial({ color: '#ffc9b8', transparent: true, opacity: 0.35, depthWrite: false }),
  }), []);
}

function Leg({ side, m, hip, knee }) {
  return (
    <group ref={hip} position={[side * 0.085, 0.36, 0]}>
      <mesh position={[0, -0.09, 0]} castShadow material={m.pants}><capsuleGeometry args={[0.068, 0.1, 10, 20]} /></mesh>
      <group ref={knee} position={[0, -0.19, 0]}>
        <mesh position={[0, -0.04, 0]} castShadow material={m.pants}><capsuleGeometry args={[0.062, 0.06, 10, 20]} /></mesh>
        <group position={[0, -0.12, 0.02]}>
          <mesh castShadow material={m.shoe} scale={[1, 0.72, 1.35]}><sphereGeometry args={[0.078, 24, 16]} /></mesh>
          <mesh position={[0, -0.045, 0.005]} material={m.sole} scale={[1, 0.25, 1.3]}><sphereGeometry args={[0.08, 20, 10]} /></mesh>
        </group>
      </group>
    </group>
  );
}
function Arm({ side, m, shoulder, elbow }) {
  return (
    <group ref={shoulder} position={[side * 0.15, 0.6, 0]} rotation={[0, 0, side * 0.12]}>
      <mesh position={[0, -0.07, 0]} castShadow material={m.robe}><capsuleGeometry args={[0.052, 0.08, 10, 18]} /></mesh>
      <group ref={elbow} position={[0, -0.14, 0]}>
        <mesh position={[0, -0.04, 0]} castShadow material={m.robe}><capsuleGeometry args={[0.048, 0.06, 10, 18]} /></mesh>
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.trim}><torusGeometry args={[0.048, 0.01, 6, 16]} /></mesh>
        <mesh position={[0, -0.11, 0.005]} castShadow material={m.vinyl}><sphereGeometry args={[0.05, 18, 14]} /></mesh>
      </group>
    </group>
  );
}
function Head({ m, blink }) {
  return (
    <group position={[0, 0.9, 0]}>
      <mesh castShadow material={m.vinyl} scale={[1, 0.95, 0.96]}><sphereGeometry args={[0.26, 48, 36]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.255, -0.01, 0]} material={m.vinyl} scale={[0.45, 0.8, 0.7]}><sphereGeometry args={[0.06, 16, 12]} /></mesh>)}
      <mesh position={[0, 0.02, -0.02]} rotation={[-0.75, 0, 0]} material={m.hair} scale={[1.04, 0.98, 1.03]}><sphereGeometry args={[0.262, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
      <mesh position={[0, -0.06, -0.12]} material={m.hair} scale={[1.0, 0.9, 0.75]}><sphereGeometry args={[0.24, 32, 16]} /></mesh>
      {[-0.09, 0, 0.09].map((x, i) => <mesh key={'fr' + i} position={[x, 0.155, 0.19]} rotation={[0.9, 0, x * 2]} material={m.hair} scale={[1, 0.6, 0.6]}><sphereGeometry args={[0.07, 16, 10]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={'b' + s} position={[s * 0.082, 0.05, 0.236]} rotation={[0, 0, Math.PI / 2 + s * 0.15]} material={m.hair}><capsuleGeometry args={[0.008, 0.03, 4, 8]} /></mesh>)}
      <group ref={blink} position={[0, -0.02, 0]}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.082, -0.01, 0.232]}>
            <mesh material={m.eye} scale={[1, 1.25, 0.5]}><sphereGeometry args={[0.032, 20, 14]} /></mesh>
            <mesh position={[0.01, 0.014, 0.014]} material={m.glint}><sphereGeometry args={[0.009, 10, 8]} /></mesh>
            <mesh position={[-0.008, -0.01, 0.015]} material={m.glint}><sphereGeometry args={[0.004, 8, 6]} /></mesh>
          </group>
        ))}
      </group>
      <mesh position={[0, -0.075, 0.236]} rotation={[0.15, 0, Math.PI]} material={m.mouth}><torusGeometry args={[0.018, 0.0045, 6, 16, Math.PI]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.12, -0.06, 0.205]} rotation={[0, s * 0.5, 0]} material={m.blush}><circleGeometry args={[0.03, 16]} /></mesh>)}
      {/* тақия (тюбетейка): жасыл барқыт, алтын кесте; шәкірттер тақия киген (Пугаченкова 1952) */}
      <group position={[0, 0.17, -0.03]} rotation={[-0.22, 0, 0]}>
        <mesh material={m.cap} castShadow><sphereGeometry args={[0.225, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42]} /></mesh>
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}><torusGeometry args={[0.218, 0.018, 10, 48]} /></mesh>
        {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.17, 0.16, Math.cos(a) * 0.17]} material={m.gold}><sphereGeometry args={[0.018, 10, 8]} /></mesh>; })}
        <mesh position={[0, 0.225, 0]} material={m.gold}><sphereGeometry args={[0.022, 10, 8]} /></mesh>
      </group>
    </group>
  );
}

function Dust({ emit }) {
  const N = 28; const ref = useRef([]);
  const parts = useMemo(() => Array.from({ length: N }, () => ({ life: 0, water: false, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0 })), []);
  const puff = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, []);
  const mats = useMemo(() => parts.map(() => new THREE.SpriteMaterial({ map: puff, color: '#c9b08a', transparent: true, opacity: 0, depthWrite: false, toneMapped: true })), []);
  const acc = useRef(0), k = useRef(0);
  useFrame((_, dt) => {
    const e = emit.current;
    if (e.on) { acc.current += dt; const step = e.water ? 0.03 : 0.05; while (acc.current > step) { acc.current -= step; const q = parts[k.current++ % N]; q.life = 1; q.water = e.water; q.p.copy(e.at).add(new THREE.Vector3((Math.random() - .5) * 0.25, 0.08, (Math.random() - .5) * 0.25)); q.v.set((Math.random() - .5) * 0.8 - e.dir.x * 0.6, (e.water ? 1.6 : 0.5) + Math.random() * 0.5, (Math.random() - .5) * 0.8 - e.dir.z * 0.6); q.s = 0.06 + Math.random() * 0.05; } }
    parts.forEach((q, i) => {
      const mesh = ref.current[i]; if (!mesh) return;
      if (q.life <= 0) { mesh.visible = false; return; }
      q.life -= dt * (q.water ? 1.8 : 1.3); q.p.addScaledVector(q.v, dt); if (q.water) q.v.y -= dt * 5; q.v.multiplyScalar(1 - dt * 2);
      mesh.visible = true; mesh.position.copy(q.p); mesh.scale.setScalar(q.s * (q.water ? 1.4 : 2.4) * (1 + (1 - q.life) * (q.water ? 0.6 : 2.6)));
      mats[i].color.set(q.water ? '#d8f2fb' : '#c9b08a'); mats[i].opacity = Math.max(0, q.life) * (q.water ? 0.7 : 0.28);
    });
  });
  return parts.map((_, i) => <sprite key={i} ref={(el) => (ref.current[i] = el)} material={mats[i]} visible={false} />);
}

// суда тұрғанда/жүргенде айналасына толқын шеңберлері тарайды
function Ripples({ emit }) {
  const N = 5; const refs = useRef([]); const st = useMemo(() => Array.from({ length: N }, () => ({ life: 0, x: 0, z: 0 })), []);
  const mats = useMemo(() => st.map(() => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), []);
  const geo = useMemo(() => new THREE.RingGeometry(0.85, 1, 40), []); const acc = useRef(0), k = useRef(0);
  useFrame((_, dt) => {
    const e = emit.current;
    if (e.wet) { acc.current += dt; if (acc.current > 0.45) { acc.current = 0; const q = st[k.current++ % N]; q.life = 1; q.x = e.at.x; q.z = e.at.z; } }
    st.forEach((q, i) => { const m = refs.current[i]; if (!m) return; if (q.life <= 0) { m.visible = false; return; } q.life -= dt * 0.8; m.visible = true; m.position.set(q.x, 0.15, q.z); m.scale.setScalar(0.3 + (1 - q.life) * 1.4); mats[i].opacity = q.life * 0.55; });
  });
  return st.map((_, i) => <mesh key={i} ref={(el) => (refs.current[i] = el)} geometry={geo} material={mats[i]} rotation={[-Math.PI / 2, 0, 0]} visible={false} />);
}

export function HeroModel({ rig }) {
  const r = rig;
  return (
    <>
      <group ref={r.root}>
        <CozyHero state={r.anim} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><circleGeometry args={[0.36, 28]} /><meshBasicMaterial color="#2a1a0a" transparent opacity={0.18} depthWrite={false} /></mesh>
      </group>
      <Dust emit={r.dust} />
      <Ripples emit={r.dust} />
    </>
  );
}

export function useHeroRig() {
  const R = () => React.createRef();
  return useMemo(() => ({ anim: { current: { moving: false, running: false, inWater: false } }, root: R(), body: R(), torso: R(), head: R(), blink: R(), hips: [R(), R()], knees: [R(), R()], shoulders: [R(), R()], elbows: [R(), R()], dust: { current: { on: false, water: false, at: new THREE.Vector3(), dir: new THREE.Vector3() } }, phase: { current: 0 }, blinkT: { current: 2 }, amt: { current: 0 } }), []);
}

export function animateHero(r, dt, time, moving, running, worldPos, dir, inWater = false) {
  r.anim.current.moving = moving; r.anim.current.running = running; r.anim.current.inWater = inWater;
  const d = r.dust.current; d.on = moving && (running || inWater); d.water = inWater; d.wet = inWater; d.at.copy(worldPos); d.dir.copy(dir);
}
