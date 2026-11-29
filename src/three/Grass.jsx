// «Тірі» жер: дала үстіндегі түс дақтары (жас көк шөп / былтырғы сарғыш шөп / дымқыл топырақ)
// + кейіпкердің айналасындағы тығыз шөп кілемі (GPU-да, кейіпкермен бірге «жылжиды»).
// Наурыз 1509: көктемгі жас шөп, арасында өткен жылдың құрғақ шөбі (Рұзбихан, NATURE_NOTES).
import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
// сыртқы дала түсі (қала ішінде — топырақ)
vec3 steppeCol(vec2 w){
  float big = fbm(w * 0.018), mid = fbm(w * 0.09 + 7.0), fine = vn(w * 0.9);
  vec3 green = vec3(0.50, 0.66, 0.26), lush = vec3(0.34, 0.56, 0.20), dry = vec3(0.78, 0.70, 0.42), soil = vec3(0.58, 0.45, 0.30);
  vec3 c = mix(green, lush, smoothstep(0.45, 0.75, mid));
  c = mix(c, dry, smoothstep(0.52, 0.72, big) * 0.75);
  c = mix(c, soil, smoothstep(0.66, 0.8, fbm(w * 0.05 + 31.0)) * 0.6);
  return c * (0.72 + fine * 0.16);
}
`;
export const GROUND_GLSL = NOISE;

export function livingGroundMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vWG;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWG = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vWG;\n' + NOISE + sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= steppeCol(vWG.xz);');
  };
  m.customProgramCacheKey = () => 'living-ground';
  return m;
}

// Шөп кілемі: R радиуста N жапырақ; әрқайсысы кейіпкер позициясына қарай «оралады» (mod)
// Шөп маскасы: диорама аймағы бойынша (x -100…320, z -120…120), 0,5 м/пиксель; ақ = шөп бар
function grassMask(exclude) {
  const W = 840, H = 480, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000';
  const px = (x) => (x + 100) * 2, pz = (z) => (z + 120) * 2;
  // қала іші (эллипс қабырға)
  g.beginPath(); g.ellipse(px(-190), pz(0), 400 * 2, 275 * 2, 0, 0, Math.PI * 2); g.fill();
  exclude.forEach(([x, z, r]) => { g.beginPath(); g.arc(px(x), pz(z), r * 2, 0, Math.PI * 2); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}

export function GrassCarpet({ player, R = 28, N = 34000, exclude = [] }) {
  const mat = useRef();
  const geo = useMemo(() => {
    const blade = new THREE.BufferGeometry();
    // 3 сегментті үшкір жапырақ
    const P = [], H = [];
    const seg = 4; for (let i = 0; i <= seg; i++) { const y = i / seg, w = 0.07 * (1 - y * 0.8); P.push(-w, y, 0, w, y, 0); H.push(y, y); }
    const idx = []; for (let i = 0; i < seg; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 1));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
    const off = new Float32Array(N * 4); let s = 12345; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < N; i++) { off[i * 4] = (r() * 2 - 1) * R; off[i * 4 + 1] = (r() * 2 - 1) * R; off[i * 4 + 2] = r(); off[i * 4 + 3] = r() * 6.283; }
    g.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = N;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    return g;
  }, [N, R]);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uP = { value: new THREE.Vector3() }; sh.uniforms.uT = { value: 0 }; sh.uniforms.uR = { value: R }; sh.uniforms.uMask = { value: grassMask(exclude) };
      m.userData.sh = sh;
      sh.vertexShader = `attribute vec4 aOff; attribute float aH; uniform sampler2D uMask; uniform vec3 uP; uniform float uT; uniform float uR; varying float vH; varying vec3 vGC;\n${NOISE}\n` +
        sh.vertexShader.replace('#include <begin_vertex>', `
          vec2 rel = mod(aOff.xy - uP.xz + uR, 2.0 * uR) - uR;
          vec3 wp = vec3(uP.x + rel.x, 0.0, uP.z + rel.y);
          float d = length(rel) / uR;
          // қала ішінде шөп жоқ (тек сирек), арна/үйлер маңында да жоқ
          float sc = smoothstep(0.3, 0.7, texture2D(uMask, vec2((wp.x + 100.0) / 420.0, (wp.z + 120.0) / 240.0)).r);
          float pch = fbm(wp.xz * 0.09 + 7.0);
          sc *= smoothstep(1.0, 0.55, d) * (0.55 + pch * 0.9) * (0.7 + aOff.z * 0.6);
          float ang = aOff.w;
          vec3 pos = position; pos.y *= 0.27 * sc; pos.x *= sc > 0.0 ? 1.0 : 0.0;
          // жел: биіктік квадратына пропорционал иілу
          float wind = sin(uT * 1.1 + wp.x * 0.12 + wp.z * 0.08) * 0.45 + sin(uT * 1.9 + wp.x * 0.3) * 0.08;
          float bend = aH * aH;
          vec3 transformed = vec3(cos(ang) * pos.x, pos.y, sin(ang) * pos.x);
          transformed.x += (wind * 0.22 + (aOff.z - 0.5) * 0.25) * bend;
          transformed.z += (wind * 0.12 + 0.08) * bend;
          // кейіпкер шөпті басады
          vec2 tp = wp.xz - uP.xz; float pl = length(tp);
          transformed.xz += normalize(tp + 1e-4) * smoothstep(0.9, 0.0, pl) * 0.3 * bend;
          transformed.y *= 1.0 - smoothstep(0.7, 0.0, pl) * 0.5;
          transformed += wp;
          vH = aH;
          vec3 dry = vec3(0.86, 0.80, 0.46), green = vec3(0.46, 0.74, 0.24), lush = vec3(0.26, 0.58, 0.18);
          vGC = mix(mix(green, lush, smoothstep(0.45, 0.75, pch)), dry, smoothstep(0.56, 0.76, fbm(wp.xz * 0.018)) * 0.45);
          vGC *= 0.85 + aOff.z * 0.3;`)
          .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
      sh.fragmentShader = 'varying float vH; varying vec3 vGC;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb = vGC * mix(0.55, 1.18, vH) + vec3(0.10, 0.09, 0.0) * smoothstep(0.7, 1.0, vH);`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
    };
    m.customProgramCacheKey = () => 'grass-carpet';
    return m;
  }, [R]);
  useFrame(({ clock }) => {
    const sh = material.userData.sh; if (!sh) return;
    sh.uniforms.uT.value = clock.elapsedTime;
    if (player.current) sh.uniforms.uP.value.copy(player.current);
  });
  return <mesh geometry={geo} material={material} frustumCulled={false} receiveShadow />;
}
