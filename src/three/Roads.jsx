// Жолдар: проспект (ені ~10 м, алаң маңында 16–18 м — S16, 94) + кварталдар арасындағы тар көшелер (B09: «көп тар көшелер мен тұйықтар»).
// Мультяшный: жиегі жұмсақ (мөлдір өтпе), ортасы ашық тапталған топырақ, арба іздері, ұсақ тастар.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { LANES } from './Houses.jsx';

function strips(list) {
  // list: [x0, z0, x1, z1, width, ruts]
  const pos = [], uv = [], rut = [], len = [], idx = []; let v = 0;
  list.forEach(([x0, z0, x1, z1, W, R = 0]) => {
    const L = Math.hypot(x1 - x0, z1 - z0); const ux = (x1 - x0) / L, uz = (z1 - z0) / L; const nx = -uz * W / 2, nz = ux * W / 2;
    const ext = W * 0.35; const ax = x0 - ux * ext, az = z0 - uz * ext, bx = x1 + ux * ext, bz = z1 + uz * ext;
    pos.push(ax + nx, 0, az + nz, ax - nx, 0, az - nz, bx + nx, 0, bz + nz, bx - nx, 0, bz - nz);
    const l = L + 2 * ext; uv.push(0, 0, 0, 1, l, 0, l, 1); rut.push(R, R, R, R); len.push(l, l, l, l);
    // ұштарында да жұмсақ: u бойынша 0..l, шейдерде шеттен өшеді
    idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); v += 4;
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aRut', new THREE.Float32BufferAttribute(rut, 1)); g.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx); return g;
}
function roadMat(color, y) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 - y, polygonOffsetUnits: -2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aRut; attribute float aLen; varying float vRut; varying float vLen; varying vec2 vRuv; varying vec3 vRw;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vRut = aRut; vRuv = uv; vLen = aLen;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vRw = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying float vRut; varying float vLen; varying vec2 vRuv; varying vec3 vRw;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
    ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float wob = (vn(vRw.xz * 0.45) - 0.5) * 0.22;
        float edge = smoothstep(0.02, 0.2, vRuv.y + wob) * smoothstep(0.98, 0.8, vRuv.y - wob) * smoothstep(0.0, 2.5, vRuv.x) * smoothstep(vLen, vLen - 2.5, vRuv.x);
        // жиегінде сәл қоюлау «бордюр» сызығы — жол анық көрінеді
        float rim = smoothstep(0.12, 0.2, vRuv.y + wob) * smoothstep(0.3, 0.2, vRuv.y + wob) + smoothstep(0.88, 0.8, vRuv.y - wob) * smoothstep(0.7, 0.8, vRuv.y - wob);
        vec3 c = diffuseColor.rgb * (0.92 + 0.16 * vn(vRw.xz * 0.6));
        // арба іздері
        float r1 = smoothstep(0.05, 0.0, abs(vRuv.y - 0.36)) + smoothstep(0.05, 0.0, abs(vRuv.y - 0.64));
        c *= 1.0 - r1 * vRut * 0.22;
        // ұсақ тастар
        vec2 cell = floor(vRw.xz * 2.2); vec2 f = fract(vRw.xz * 2.2) - 0.5; float st = step(0.86, h21(cell)) * smoothstep(0.22, 0.12, length(f + (vec2(h21(cell + 3.1), h21(cell + 7.7)) - 0.5) * 0.4));
        c = mix(c, vec3(0.74, 0.62, 0.47), st * 0.45);
        c *= 1.0 - rim * 0.12; diffuseColor.rgb = c; diffuseColor.a *= edge;`);
  };
  m.customProgramCacheKey = () => 'road';
  return m;
}
export function Roads() {
  const { main, lanes } = useMemo(() => {
    // қабырға бойындағы ішкі көше (интервалум) — қабырғаның ішкі жағымен (болжам; кварталдар қабырғаға тікелей жабыспайды)
    const ring = []; for (let t = -0.40; t < 0.32; t += 0.04) { const P = (u) => [-190 + 393 * Math.cos(u), 268 * Math.sin(u)]; const [a0, b0] = P(t), [a1, b1] = P(Math.min(0.325, t + 0.04)); if (Math.abs(b0) > 106 || Math.abs(b1) > 106) continue; ring.push([a0, b0, a1, b1, 4.2, 0.3]); }
    const main = strips([[-58, 0, 62, 0, 17, 0.6], [62, 0, 206, 0, 10.5, 1], ...ring]);
    const L = LANES.map(([x0, z0, x1, z1, w]) => [x0, z0, x1, z1, w, 0]); // кварталдар арасындағы тар көшелер мен тұйықтар (Quarters.js)
    return { main, lanes: strips(L) };
  }, []);
  const mMain = useMemo(() => roadMat('#e9cfa3', 0), []), mLane = useMemo(() => roadMat('#e2c699', 1), []);
  return (
    <group>
      <mesh geometry={lanes} material={mLane} position={[0, 0.045, 0]} receiveShadow renderOrder={1} />
      <mesh geometry={main} material={mMain} position={[0, 0.05, 0]} receiveShadow renderOrder={2} />
    </group>
  );
}
