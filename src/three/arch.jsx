// Орта Азия сәулетінің процедуралық жиынтығы + «дәлел мәртебесі» бойынша бояу.
// Масштаб: 1 бірлік = 1 метр.
import React, { createContext, useContext, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, extend } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Жұмсақ қырлы қорап (уютты, «ойыншық» көрініс): радиус өлшемге қарай
export class SoftBoxGeometry extends RoundedBoxGeometry { constructor(w = 1, h = 1, d = 1) { super(w, h, d, 2, Math.min(0.35, Math.min(w, h, d) * 0.14)); } }
extend({ SoftBoxGeometry });
import { Edges } from '@react-three/drei';
import { mudTex, brickTex, tileTex, bandTex, woodTex, tiled, mudBrickTex, bakedBrickTex, pavingTex, cobbleTex2, earthTex } from './tex.js';

// ---------- мәртебе ----------
// excavated — қазба/өлшеу бар; text — тек жазба дерек; hypothesis — болжам
export const STATUS = {
  excavated: { kk: 'Қазбамен дәлелденген', ru: 'Раскопано, есть обмеры', color: '#3f7a4a' },
  text: { kk: 'Жазба дерек бойынша', ru: 'Известно по письменным источникам', color: '#b5832c' },
  hypothesis: { kk: 'Болжам', ru: 'Гипотеза', color: '#5b8fc9' },
};
export const ViewCtx = createContext({ layer: false, stage: 2, built: () => true, inspect: null, selected: null, hovered: null, hover: null });

const ghostMat = new THREE.MeshStandardMaterial({ color: '#6fa2f7', transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.4, emissive: '#3f78e0', emissiveIntensity: 0.55 });
const textMatCache = new Map();
// «Білім қабаттары» сырғытпасы: 0 бүгін (тек қазылғаны, қирандымен) · 1 қазылған · 2 + жазба дерек · 3 + болжам
export const hiddenMat = new THREE.MeshBasicMaterial({ visible: false });
const hyCache = new Map();
function hypify(m) { if (!m || m.type !== 'MeshStandardMaterial' || m.transparent || m.userData?.sh) return m; if (hyCache.has(m)) return hyCache.get(m); const t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.color = new THREE.Color(m.color).multiply(new THREE.Color(0.62, 0.78, 1.32)); t.emissive = new THREE.Color('#2b4f8a'); t.emissiveIntensity = 0.16; hyCache.set(m, t); return t; }
// Бір геометрияны биіктік бойынша екі мәртебеге бөлу: төмені (қазылған іргетас) / жоғары (болжам) — әлемдік y жазықтығымен қию
const _clipC = new Map();
export function clipMat(m, below, h = 1.2) {
  const k = m.uuid + (below ? 'b' : 'a') + h; if (_clipC.has(k)) return _clipC.get(k);
  const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey;
  c.clippingPlanes = [below ? new THREE.Plane(new THREE.Vector3(0, -1, 0), h) : new THREE.Plane(new THREE.Vector3(0, 1, 0), -h)]; c.clipShadows = true;
  _clipC.set(k, c); return c;
}
export function stageMat(layer, stage, status, material, hide = false) {
  // қайтарады: [материал, елес па]; hide — сырғытпада жоқ қабаттар елес емес, мүлде жасырылады (қала «жиналады»)
  const gone = hide ? hiddenMat : ghostMat;
  if (!layer) return [material, false];
  if (stage === 0) return status === 'excavated' ? [material, false] : [hiddenMat, true];
  if (stage === 1 && status !== 'excavated') return [gone, true];
  if (stage <= 2 && status === 'hypothesis') return [gone, true];
  if (status === 'hypothesis') return [hypify(material), false];
  if (status === 'text') return [textify(material), false];
  return [exify(material), false];
}
const exCache = new Map();
function exify(m) { if (exCache.has(m)) return exCache.get(m); const t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.color = new THREE.Color(m.color).lerp(new THREE.Color('#5fc46f'), 0.38); t.emissive = new THREE.Color('#1f6b2c'); t.emissiveIntensity = 0.18; exCache.set(m, t); return t; }
function textify(m) {
  if (textMatCache.has(m)) return textMatCache.get(m);
  const t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.transparent = true; t.opacity = 0.78; t.depthWrite = true; t.color = new THREE.Color(m.color).lerp(new THREE.Color('#ffb02e'), 0.5); t.emissive = new THREE.Color('#8a5200'); t.emissiveIntensity = 0.2;
  textMatCache.set(m, t); return t;
}

// Бөлшек: мәртебеге қарай материалды ауыстырады; «салынбаған» болса — елес
const selMat = new THREE.MeshStandardMaterial({ color: '#ffd77a', emissive: '#ffb03a', emissiveIntensity: 0.6, roughness: 0.6 });
const hiCache = new Map();
function hilite(m) { if (hiCache.has(m)) return hiCache.get(m); const h = m.clone(); h.onBeforeCompile = m.onBeforeCompile; h.customProgramCacheKey = m.customProgramCacheKey; h.emissive = new THREE.Color('#ffb347'); h.emissiveIntensity = 0.28; hiCache.set(m, h); return h; }
// Бірдей логика инстанс-торлар үшін (көп үй бір draw call)
export function usePartMat({ status = 'excavated', id, info, material }) {
  const { layer, stage = 2, hide = false, built, inspect, selected, hovered, hover } = useContext(ViewCtx);
  let mat = material, ghost = false;
  if (!material) { /* тек басуға арналған топ (материалсыз) */ }
  else if (!built(id)) { mat = ghostMat; ghost = true; }
  else [mat, ghost] = stageMat(layer, stage, status, material, hide);
  if (mat && !ghost && id && hovered === id) mat = hilite(mat);
  if (mat && info && selected === info) mat = selMat;
  const clickable = !!(id && inspect);
  const ev = clickable ? {
    onClick: (e) => { e.stopPropagation(); inspect(info || null, id); },
    onPointerOver: (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; hover && hover(id); },
    onPointerOut: () => { document.body.style.cursor = ''; hover && hover(null); },
  } : {};
  return { mat, ghost, ev };
}
// Инстанс-бөлшек: geometry (жергілікті, біріктірілген) × matrices
export function InstPart({ geometry, matrices, colors, status, id, info, material, castShadow = true, instRef }) {
  const { mat, ghost, ev } = usePartMat({ status, id, info, material });
  const ref = useRef();
  React.useLayoutEffect(() => { matrices.forEach((m, i) => ref.current.setMatrixAt(i, m)); ref.current.instanceMatrix.needsUpdate = true; if (colors) { const c = new THREE.Color(); colors.forEach((col, i) => ref.current.setColorAt(i, c.set(col))); ref.current.instanceColor.needsUpdate = true; } ref.current.computeBoundingSphere(); if (instRef) instRef.current = ref.current; }, [matrices]);
  return <instancedMesh ref={ref} args={[geometry, mat, matrices.length]} material={mat} castShadow={!ghost && castShadow} receiveShadow={!ghost} {...ev} />;
}

export function Part({ status = 'excavated', id, info, material, children, edges = true, ...props }) {
  const { layer, stage = 2, hide = false, built, inspect, selected, hovered, hover } = useContext(ViewCtx);
  const isBuilt = built(id);
  let mat = material, ghost = false;
  if (!isBuilt) { mat = ghostMat; ghost = true; }
  else [mat, ghost] = stageMat(layer, stage, status, material, hide);
  if (!ghost && id && hovered === id) mat = hilite(mat);
  if (info && selected === info) mat = selMat;
  const clickable = !!(id && inspect);
  const onClick = clickable ? (e) => { e.stopPropagation(); inspect(info || null, id); } : undefined;
  const ev = clickable ? {
    onPointerOver: (e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; hover && hover(id); },
    onPointerOut: () => { document.body.style.cursor = ''; hover && hover(null); },
  } : {};
  return (
    <mesh material={mat} castShadow={!ghost} receiveShadow={!ghost} onClick={onClick} {...ev} {...props}>
      {children}
      {ghost && edges && <Edges color="#cfe6ff" threshold={20} />}
    </mesh>
  );
}

// ---------- трипланар: текстура әлемдік координатпен — кірпіш кез келген бетте шын өлшемде ----------
export function triplanar(mat, metersPerTile) {
  const k = 1 / metersPerTile;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTri = { value: k };
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = 'uniform float uTri; varying vec3 vWP; varying vec3 vWN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 bw = pow(abs(normalize(vWN)), vec3(6.0)); bw /= (bw.x + bw.y + bw.z);
      vec4 tX = texture2D(map, vWP.zy * uTri); vec4 tY = texture2D(map, vWP.xz * uTri); vec4 tZ = texture2D(map, vWP.xy * uTri);
      diffuseColor *= tX * bw.x + tY * bw.y + tZ * bw.z;`);
  };
  mat.customProgramCacheKey = () => 'tri' + metersPerTile;
  return mat;
}

// ---------- материалдар ----------
const _ph = {};
// Poly Haven clay_plaster (CC0) — қою қоңыр; өз түсін «бейтараптандырып», қажет реңкті береміз (tint / орташа түс, сызықтық)
export const CLAY_MEAN = [0.171, 0.101, 0.041];
export const DIRT_MEAN = [0.477, 0.265, 0.127]; // dirt_floor
export function dirtTint(hex) { const c = new THREE.Color(hex); return new THREE.Color(c.r / DIRT_MEAN[0], c.g / DIRT_MEAN[1], c.b / DIRT_MEAN[2]); }
export function clayTint(hex) { const c = new THREE.Color(hex); return new THREE.Color(c.r / CLAY_MEAN[0], c.g / CLAY_MEAN[1], c.b / CLAY_MEAN[2]); }
export function phTex(name) { if (_ph[name]) return _ph[name]; const t = new THREE.TextureLoader().load('tex/ph/' + name + '.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return (_ph[name] = t); }
export function useMats() {
  return useMemo(() => ({
    // қала қабырғасы, мұнаралар: саман/пахса + сылақ (Poly Haven clay_plaster, CC0)
    mud: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#f3d4a8'), roughness: 0.95, emissive: '#3a2410', emissiveIntensity: 0.2 }), 3.0),
    mudDark: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#dcb98c'), roughness: 0.95, emissive: '#3a2410', emissiveIntensity: 0.18 }), 3.0),
    brick: triplanar(new THREE.MeshStandardMaterial({ map: bakedBrickTex(), color: '#ffffff', roughness: 0.85 }), 2),
    paving: triplanar(new THREE.MeshStandardMaterial({ map: pavingTex(), color: '#ffffff', roughness: 0.9 }), 2),
    cobble: triplanar(new THREE.MeshStandardMaterial({ map: cobbleTex2(), color: '#ffffff', roughness: 0.9 }), 3),
    // жер: Poly Haven brown_mud_dry (CC0), реңкі бейтараптандырылған
    earth: triplanar(new THREE.MeshStandardMaterial({ map: phTex('dirt_floor_diff_1k'), color: dirtTint('#d6b68a'), roughness: 1, emissive: '#3a2410', emissiveIntensity: 0.12 }), 6),
    tile: new THREE.MeshStandardMaterial({ map: tiled(tileTex(), 2, 4), roughness: 0.35, metalness: 0.05 }),
    tileX: new THREE.MeshStandardMaterial({ map: tiled(tileTex(), 0.22, 0.22), roughness: 0.35, metalness: 0.05 }),
    tileDome: new THREE.MeshStandardMaterial({ color: '#2aa0b5', roughness: 0.3 }),
    band: new THREE.MeshStandardMaterial({ map: tiled(bandTex(), 1, 1), roughness: 0.35 }),
    // ганч/саз сылақ (шатырлар, аула едені): біртекті ақ емес — clay_plaster текстурасы ашық реңкпен
    ganch: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#eadcc0'), roughness: 0.93, emissive: '#3a2410', emissiveIntensity: 0.18 }), 3.2),
    wood: new THREE.MeshStandardMaterial({ map: tiled(woodTex(), 1, 1), roughness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ color: '#2a1d14', roughness: 1 }),
    plaster: new THREE.MeshStandardMaterial({ color: '#e7d2b0', roughness: 0.95 }),
    // Poly Haven (CC0): plastered_wall_02 — үй қабырғаларының сылағы (жылы реңкпен)
    plasterPH: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#efcc9a'), roughness: 0.92, emissive: '#3a2410', emissiveIntensity: 0.25 }), 2.6),
    plasterYard: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#dcb582'), roughness: 0.95, emissive: '#3a2410', emissiveIntensity: 0.22 }), 2.6),
    plasterRoof: triplanar(new THREE.MeshStandardMaterial({ map: phTex('clay_plaster_diff_1k'), color: clayTint('#e3c494'), roughness: 0.95, emissive: '#3a2410', emissiveIntensity: 0.25 }), 3.5),
  }), []);
}

// ---------- геометрия көмекшілері ----------
// Үшкір арка (екі орталықты) — Shape
export function archShape(w, h, rise = 0.55) {
  const s = new THREE.Shape(); const r = w * 0.8, sh = h - w * rise;
  s.moveTo(-w / 2, 0); s.lineTo(-w / 2, sh);
  s.absarc(-w / 2 + r, sh, r, Math.PI, Math.PI - Math.acos((r - w / 2) / r) + 0.0001, true);
  s.absarc(w / 2 - r, sh, r, Math.acos((r - w / 2) / r), 0, true);
  s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0);
  return s;
}
// Тікбұрышты жақтаудағы арка-тесік (пештақ беті)
export function portalGeometry(W, H, aw, ah, depth) {
  const outer = new THREE.Shape(); outer.moveTo(-W / 2, 0); outer.lineTo(W / 2, 0); outer.lineTo(W / 2, H); outer.lineTo(-W / 2, H); outer.closePath();
  outer.holes.push(new THREE.Path(archShape(aw, ah).getPoints(48)));
  const g = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 48 });
  return g;
}
export function domeGeometry(r, segs = 40, ribs = 0) {
  const g = new THREE.SphereGeometry(r, segs, Math.floor(segs / 2), 0, Math.PI * 2, 0, Math.PI / 2);
  if (ribs) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i); const a = Math.atan2(z, x); const k = 1 + 0.035 * Math.cos(a * ribs) * (y / r); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); }
  return g;
}

// ---------- құрамдас бөліктер ----------
// Күмбез барабанмен
export function Dome({ position, r, drumH = 1, status = 'hypothesis', id, mats, tiled: isTile = false, ribs = 0, info = 'dome' }) {
  const geo = useMemo(() => domeGeometry(r, 48, ribs), [r, ribs]);
  return (
    <group position={position}>
      <Part id={id} info="drum" status="hypothesis" material={mats.brick} position={[0, drumH / 2, 0]}><cylinderGeometry args={[r * 1.02, r * 1.05, drumH, 32]} /></Part>
      <Part id={id} info={info} status={status} material={isTile ? mats.tileDome : mats.brick} geometry={geo} position={[0, drumH, 0]} />
    </group>
  );
}

// Мұнара (минарет): конус тәрізді діңгек, кашин белдеулер, шам
export function Minaret({ position, baseR, height, id, status = 'hypothesis', mats }) {
  return (
    <group position={position}>
      <Part id={id} info="minaret_base" status="excavated" material={mats.brick} position={[0, 1.2, 0]}><cylinderGeometry args={[baseR * 1.05, baseR * 1.1, 2.4, 24]} /></Part>
      <Part id={id} info="minaret_shaft" status={status} material={mats.brick} position={[0, 2.4 + (height - 2.4) / 2, 0]}><cylinderGeometry args={[baseR * 0.7, baseR, height - 2.4, 24]} /></Part>
      {[0.35, 0.6, 0.85].map((k) => <Part key={k} id={id} status={status} material={mats.tile} position={[0, height * k, 0]}><cylinderGeometry args={[baseR * (1 - k * 0.32) + 0.04, baseR * (1 - k * 0.32) + 0.04, 0.7, 24]} /></Part>)}
      <Part id={id} status={status} material={mats.tileDome} position={[0, height + 0.6, 0]}><sphereGeometry args={[baseR * 0.72, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></Part>
    </group>
  );
}

// Пештақ (порталь): арка, кашин қаптама, жазу белдеуі, екі жармалы ағаш есік (ашылады)
export function Pishtaq({ position, rotation = [0, 0, 0], W, H, depth = 1.2, archW, archH, id, status = 'excavated', topStatus = 'hypothesis', mats, open = 0, fragment = 'base' }) {
  const frame = useMemo(() => portalGeometry(W, H, archW, archH, depth), [W, H, archW, archH, depth]);
  const niche = useMemo(() => new THREE.ShapeGeometry(archShape(archW * 0.98, archH * 0.98), 32), [archW, archH]);
  const doorL = useRef(), doorR = useRef();
  useFrame(() => {
    if (doorL.current) { doorL.current.rotation.y = THREE.MathUtils.lerp(doorL.current.rotation.y, open * 1.45, 0.06); doorR.current.rotation.y = -doorL.current.rotation.y; }
  });
  const dw = Math.min(archW * 0.6, 2.4), dh = Math.min(archH * 0.45, 3.6);
  return (
    <group position={position} rotation={rotation}>
      {/* Сақталған фрагмент әр порталға бөлек (S16):
          base — жоспар мен төменгі қатарлар қазылған (≈1,2 м-ге дейін), жоғарысы — болжам (хана: с. 102–103; медресе: с. 110–111);
          rightPylon — мешіт: «От входного портала сохранилось лишь основание правого пилона шириной 1,8 м… выступает… на 2,2 м» (с. 96) */}
      {fragment === 'base' ? <>
        <Part id={id} info={id === 'khanaka' ? 'portal_khanaka' : 'portal_base'} status={status} material={clipMat(mats.tileX, true)} geometry={frame} position={[0, 0, 0]} />
        <Part id={id} info="portal_top" status={topStatus} material={clipMat(mats.tileX, false)} geometry={frame} position={[0, 0, 0]} edges={false} />
      </> : <>
        <Part id={id} info="portal_top" status={topStatus} material={mats.tileX} geometry={frame} position={[0, 0, 0]} />
        <Part id={id} info="portal_pylon" status={status} material={mats.brick || mats.tileX} position={[archW / 2 + (W - archW) / 4, 0.4, 1.1]}><softBoxGeometry args={[(W - archW) / 2, 0.8, 2.2]} /></Part>
      </>}
      <Part id={id} status={topStatus} material={mats.band} position={[0, H - 0.6, depth + 0.01]}><planeGeometry args={[W * 0.92, 0.9]} /></Part>
      {/* тереңдетілген арка ішкі қабырғасы */}
      <Part id={id} status={topStatus} material={mats.ganch} geometry={niche} position={[0, 0, -1.6]} />
      <Part id={id} status={topStatus} material={mats.ganch} position={[-archW / 2, archH / 2, -0.8]}><softBoxGeometry args={[0.1, archH, 1.6]} /></Part>
      <Part id={id} status={topStatus} material={mats.ganch} position={[archW / 2, archH / 2, -0.8]}><softBoxGeometry args={[0.1, archH, 1.6]} /></Part>
      {/* есік */}
      <group position={[-dw / 2, 0, -1.55]} ref={doorL}><Part id={id} info="door_wood" status="hypothesis" material={mats.wood} position={[dw / 4, dh / 2, 0]}><softBoxGeometry args={[dw / 2, dh, 0.12]} /></Part></group>
      <group position={[dw / 2, 0, -1.55]} ref={doorR}><Part id={id} info="door_wood" status="hypothesis" material={mats.wood} position={[-dw / 4, dh / 2, 0]}><softBoxGeometry args={[dw / 2, dh, 0.12]} /></Part></group>
    </group>
  );
}

// Ауласы бар ғимарат (мешіт / хана / медресе): сыртқы қабырға сақинасы, ішкі аулада худжра арка-тауашалары
// Қасбет бөлшектері (болжам): соқыр аркалар, көк тақтайша белдеу, дөңгелек тістер, бұрыштағы гүлдаста-мұнарашалар
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const clean = (g) => { const n = g.index ? g.toNonIndexed() : g; Object.keys(n.attributes).forEach((a) => { if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); }); return n; };
function place(list, geo, x, y, z, ry = 0) { const g = geo.clone(); g.applyMatrix4(_m4.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s)); list.push(clean(g)); }
const facadeDark = new THREE.MeshStandardMaterial({ color: '#7a5638', roughness: 1 });
function Facade({ w, d, h, id, mats }) {
  const G = useMemo(() => {
    const arches = [], band = [], merl = [], tur = [], domes = [];
    const arch = new THREE.ShapeGeometry(archShape(1.7, Math.min(3.4, h * 0.55)), 12);
    const sides = [[0, -d / 2 - 0.03, Math.PI, w], [0, d / 2 + 0.03, 0, w], [-w / 2 - 0.03, 0, -Math.PI / 2, d], [w / 2 + 0.03, 0, Math.PI / 2, d]];
    sides.forEach(([x, z, ry, len]) => {
      const n = Math.max(2, Math.floor((len - 6) / 3.2)); const ux = Math.cos(ry), uz = -Math.sin(ry);
      for (let i = 0; i < n; i++) { const t = -len / 2 + 3 + (i + 0.5) * ((len - 6) / n); if (Math.abs(t) < 4) continue; place(arches, arch, x + ux * t, 0.9, z + uz * t, ry); }
      place(band, new THREE.BoxGeometry(len, 0.42, 0.06), x, h - 0.55, z, ry);
      const m = Math.floor(len / 1.5); for (let i = 0; i < m; i++) { const t = -len / 2 + (i + 0.5) * (len / m); place(merl, new RoundedBoxGeometry(0.75, 0.55, 0.45, 2, 0.18), x + ux * t - Math.sin(ry) * 0.0, h + 0.5, z + uz * t, ry); }
    });
    for (const [cx, cz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) { place(tur, new THREE.CylinderGeometry(0.75, 0.9, h + 1.6, 18), cx, (h + 1.6) / 2, cz); place(tur, new THREE.CylinderGeometry(0.85, 0.85, 0.25, 18), cx, h + 1.7, cz); place(domes, new THREE.SphereGeometry(0.62, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cx, h + 1.82, cz); }
    const M = (l) => mergeGeometries(l);
    return { arches: M(arches), band: M(band), merl: M(merl), tur: M(tur), domes: M(domes) };
  }, [w, d, h]);
  return (
    <group>
      <Part id={id} status="hypothesis" material={facadeDark} geometry={G.arches} edges={false} />
      <Part id={id} status="hypothesis" material={mats.band} geometry={G.band} edges={false} />
      <Part id={id} status="hypothesis" material={mats.brick} geometry={G.merl} edges={false} />
      <Part id={id} status="hypothesis" material={mats.brick} geometry={G.tur} edges={false} />
      <Part id={id} status="hypothesis" material={mats.tileDome} geometry={G.domes} edges={false} />
    </group>
  );
}

export function CourtyardBuilding({ w, d, h, cw, cd, id, mats, wallStatus = 'excavated', heightStatus = 'hypothesis', material, niches = true }) {
  const mat = material || mats.brick;
  const tx = (w - cw) / 2, tz = (d - cd) / 2;
  const blocks = [
    [0, -(d / 2 - tz / 2), w, tz], [0, d / 2 - tz / 2, w, tz],
    [-(w / 2 - tx / 2), 0, tx, cd], [w / 2 - tx / 2, 0, tx, cd],
  ];
  const nicheGeo = useMemo(() => new THREE.ShapeGeometry(archShape(1.8, 3.0), 16), []);
  return (
    <group>
      {blocks.map(([x, z, bw, bd], i) => (
        <group key={i}>
          <Part id={id} info={id + '_walls'} status={wallStatus} material={mat} position={[x, 0.6, z]}><softBoxGeometry args={[bw, 1.2, bd]} /></Part>
          <Part id={id} info="wall_height" status={heightStatus} material={mat} position={[x, 1.2 + (h - 1.2) / 2, z]}><softBoxGeometry args={[bw, h - 1.2, bd]} /></Part>
          <Part id={id} status={heightStatus} material={mats.ganch} position={[x, h + 0.12, z]}><softBoxGeometry args={[bw + 0.2, 0.24, bd + 0.2]} /></Part>
        </group>
      ))}
      {/* аула ішіндегі худжра тауашалары */}
      {niches && [[0, -cd / 2 + 0.02, 0, cw], [0, cd / 2 - 0.02, Math.PI, cw], [-cw / 2 + 0.02, 0, Math.PI / 2, cd], [cw / 2 - 0.02, 0, -Math.PI / 2, cd]].map(([x, z, ry, len], k) => (
        <group key={k} position={[x, 0, z]} rotation={[0, ry, 0]}>
          {(() => { const n = Math.max(1, Math.floor(len / 2.6)); return Array.from({ length: n }, (_, i) => (
            <Part key={i} id={id} status="excavated" material={mats.dark} geometry={nicheGeo} position={[-len / 2 + (i + 0.5) * (len / n), 0.1, 0.01]} edges={false} />
          )); })()}
        </group>
      ))}
      <Facade w={w} d={d} h={h} id={id} mats={mats} />
      {/* аула едені — ганч */}
      <Part id={id} info={id + '_court'} status="excavated" material={mats.ganch} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} edges={false}><planeGeometry args={[cw, cd]} /></Part>
    </group>
  );
}
