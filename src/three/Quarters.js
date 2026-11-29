// Тұрғын кварталдар — тығыз, «тұтас кварталдық құрылыс»: үйлер бір-біріне жабысқан, ортақ қабырғалы,
// проспектіден тар көшелер мен тұйық көшелер кетеді (S16, с. 94: «көптеген ұсақ көшелер мен тұйықтар»; B09; S08).
// Үй жоспары — 4-қазба (R09p, 2009): бөлмелер 5,8×3,6 және 3,6×2,8 м, қабырға 0,8 м, бөлмелер өткелмен жалғасқан, аулада тандыр.
// Көшелердің нақты сызбасы (проспектіден басқа) жарияланбаған → көше торы — типологияға негізделген БОЛЖАМ.
// Бұл файл тек деректер шығарады (учаскелер, көшелер); 3D — Houses.jsx.

const inWall = (x, z, m) => { const dx = (x + 190) / (400 - m), dz = z / (275 - m); return dx * dx + dz * dz < 1; };
// қоғамдық ғимараттар мен алаң — бос (жоспар City.jsx PLAN бойынша)
export const FREE = [
  [-50, -53, 6, 53],     // Регистан алаңы (≈100×50), проспект ортасынан өтеді (S16, 94)
  [5, -54, 63, -6],      // хана
  [14, -108, 56, -68],   // мешіт
  [4, 8, 44, 44],        // медресе
  [188, -16, 232, 16],   // қақпа алды, ішкі қақпа (шағын алаң)
];
const hitsFree = (x0, z0, x1, z1, pad = 0.5) => FREE.some(([a, b, c, d]) => x1 > a - pad && x0 < c + pad && z1 > b - pad && z0 < d + pad);
// АРАЛ: тек қаланың жүрегі — Регистан ансамблі мен қақпа арасындағы проспектінің екі жағындағы кварталдар
export const ISLAND = { x0: -76, x1: 204, z0: -106, z1: 88, zmax: 106 };
const inIsland = (x0, z0, x1, z1) => x0 >= ISLAND.x0 && x1 <= ISLAND.x1 && z0 >= ISLAND.z0 && z1 <= ISLAND.z1;
const allIn = (x0, z0, x1, z1) => inIsland(x0, z0, x1, z1) && [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].every(([x, z]) => inWall(x, z, 10));

export function buildQuarters(seed = 11) {
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const R = (a, b) => a + (b - a) * r();
  const lots = [], lanes = [];
  // үлгі аула (Blender) — нақты орны, айналасы бос емес: блок соған қарай салынады
  const SHOW = { x0: 107.4 - 6, x1: 107.4 + 6, z0: 36.2 - 5.5, z1: 36.2 + 5.5, door: 'zmin', showcase: true };
  for (const side of [1, -1]) {
    let x = -88;
    while (x < 205) {
      const bw = R(32, 46); const bx0 = x + 1.6, bx1 = Math.min(205, x + bw) - 1.6; // көлденең көше ені 3,2 м
      const xm = (bx0 + bx1) / 2;
      const zA = (xm < 62 ? 9.6 : 6.4); // проспект жиегі (Регистан маңында кеңірек — S16)
      let zW = zA; while (inWall(bx0, side * (zW + 1), 10) && inWall(bx1, side * (zW + 1), 10) && zW < 200) zW += 1;
      if (zW - zA > 9 && bx1 - bx0 > 14) {
        // көлденең көше (блоктың шығыс жиегі)
        lanes.push([x + bw, side * (zA - 1), x + bw, side * (zW + 2), 3.2]);
        // тұйық көше — блок ортасынан ішке
        const ax = xm + R(-3, 3), deep = zA + (zW - zA) * R(0.55, 0.85);
        const bend = R(-2.5, 2.5); lanes.push([ax, side * (zA - 1), ax, side * (zA + (deep - zA) * 0.5), 2.4]); lanes.push([ax, side * (zA + (deep - zA) * 0.5), ax + bend, side * deep, 2.4]);
        for (const half of [0, 1]) {
          const hx0 = half ? ax + 1.2 : bx0, hx1 = half ? bx1 : ax - 1.2; const hw = hx1 - hx0; if (hw < 7) continue;
          let z = zA;
          while (z < zW - 7) {
            const dRow = Math.min(R(8.5, 12.5), zW - z); const row0 = z, row1 = z + dRow; z = row1;
            const n = hw > 17 ? 2 : 1; const cut = n === 2 ? hx0 + hw * R(0.42, 0.58) : hx1;
            const cells = n === 2 ? [[hx0, cut], [cut, hx1]] : [[hx0, hx1]];
            cells.forEach(([cx0, cx1], k) => {
              const z0w = side > 0 ? row0 : -row1, z1w = side > 0 ? row1 : -row0;
              if (hitsFree(cx0, z0w, cx1, z1w) || !allIn(cx0, z0w, cx1, z1w)) return;
              if (cx1 > SHOW.x0 - 0.5 && cx0 < SHOW.x1 + 0.5 && z1w > SHOW.z0 - 0.5 && z0w < SHOW.z1 + 0.5) return;
              // есік қай жаққа: бірінші қатар — проспектке, қалғандары — тұйық көшеге, ал тұйықтан алыс ұяшық — көлденең көшеге
              // half 0 — тұйықтың батысы (тұйық +x жақта), half 1 — шығысы
              let door;
              if (row0 === zA) door = side > 0 ? 'zmin' : 'zmax';
              else if (n === 1) door = half ? 'xmin' : 'xmax';
              else { const nearAlley = (half === 0 && k === 1) || (half === 1 && k === 0); door = nearAlley ? (half ? 'xmin' : 'xmax') : (half ? 'xmax' : 'xmin'); }
              const k2 = r(), outer = Math.min(Math.abs(z0w), Math.abs(z1w)) > 50; const kind = outer ? (k2 < 0.6 ? 'garden' : k2 < 0.7 ? 'workshop' : k2 < 0.74 ? 'guzar' : 'house') : (k2 < 0.18 ? 'garden' : k2 < 0.31 ? 'workshop' : k2 < 0.37 ? 'guzar' : 'house');
              lots.push({ x0: cx0, x1: cx1, z0: z0w, z1: z1w, door, kind, seed: Math.floor(r() * 1e9) });
            });
          }
        }
      }
      x += bw;
    }
  }
  lots.push(SHOW);
  // аралдан тыс көшелерді алып тастау, ұзындарын аралға дейін қысқарту
  const cl = (z) => Math.max(ISLAND.z0 - 2, Math.min(ISLAND.z1 + 2, z));
  const lanesIn = lanes.filter(([x0, , x1]) => Math.min(x0, x1) >= ISLAND.x0 - 2 && Math.max(x0, x1) <= ISLAND.x1 + 2).map(([x0, z0, x1, z1, w]) => [x0, cl(z0), x1, cl(z1), w]).filter(([, z0, , z1]) => Math.abs(z1 - z0) > 2);
  return { lots, lanes: lanesIn };
}

// Учаскенің ішкі жоспары (жергілікті жүйе): u — алдыңғы жиек бойы, v — алдыңғы жиектен ішке.
export function lotFrame(L) {
  const W = (L.door === 'zmin' || L.door === 'zmax') ? L.x1 - L.x0 : L.z1 - L.z0;
  const D = (L.door === 'zmin' || L.door === 'zmax') ? L.z1 - L.z0 : L.x1 - L.x0;
  const cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2;
  const F = { zmin: { o: [cx, L.z0], U: [1, 0], V: [0, 1] }, zmax: { o: [cx, L.z1], U: [-1, 0], V: [0, -1] }, xmin: { o: [L.x0, cz], U: [0, -1], V: [1, 0] }, xmax: { o: [L.x1, cz], U: [0, 1], V: [-1, 0] } }[L.door];
  const toW = (u, v) => [F.o[0] + F.U[0] * u + F.V[0] * v, F.o[1] + F.U[1] * u + F.V[1] * v];
  const rotU = Math.atan2(-F.U[1], F.U[0]); // three.js: rotation.y, жергілікті x → U
  return { W, D, toW, rotU, U: F.U, V: F.V };
}
// Бөлмелер мен аула заттарының жоспары
export function lotPlan(L) {
  let s = L.seed || 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const R = (a, b) => a + (b - a) * r();
  const { W, D } = lotFrame(L); const T = 0.8;
  const rooms = []; const inner = W - 1.0;
  // A бөлме: 5,8×3,6 (±10%) — артқы қабырға бойында
  let a = Math.min(5.8 * R(0.9, 1.1), inner - 2 * T), b = Math.min(3.6 * R(0.9, 1.1), D * 0.45 - 2 * T);
  if (a < 3.2 || b < 2.4) { a = Math.max(3.2, inner - 2 * T); b = 2.6; }
  const Aw = a + 2 * T, Ad = b + 2 * T; const hA = R(2.9, 3.4);
  const auA = Math.max(-W / 2 + 0.5 + Aw / 2, Math.min(W / 2 - 0.5 - Aw / 2, R(-1, 1) * (W - Aw) / 2));
  // Аула жоспарының түрлері (болжам; Отырар аналогиясы — үйлер 30–250 м², B09; бөлме өлшемдері — R09p):
  // 0 «артқы қатар» (A артқы қабырға бойында, B жанында) · 1 «бүйір үй» (A бүйір қабырға бойында, есігі аулаға)
  // 2 «Г» (A + қысқа бүйір қанат) · 3 «алдыңғы бөлме» (A + көше жақта дәліз)
  const tpl = r(); const tp = tpl < 0.3 ? 0 : tpl < 0.55 ? 1 : tpl < 0.8 ? 2 : 3;
  if (tp === 1 && W >= Ad + 4.2) {
    const su = r() < 0.5 ? -1 : 1; const len = Math.min(Aw, D - 1.6);
    rooms.push({ u: su * (W / 2 - 0.5 - Ad / 2), v: D - 0.5 - len / 2, w: Ad, d: len, h: hA, main: true, side: true, door: true });
  } else {
    rooms.push({ u: auA, v: D - 0.5 - Ad / 2, w: Aw, d: Ad, h: hA, main: true });
    const Bw = 3.6 * R(0.9, 1.1) + 2 * T, Bd = 2.8 * R(0.9, 1.1) + 2 * T; const hB = hA - R(0.1, 0.45);
    const right = auA + Aw / 2 - T + Bw / 2, left = auA - Aw / 2 + T - Bw / 2;
    if (right + Bw / 2 < W / 2 - 0.4) rooms.push({ u: right, v: D - 0.5 - Bd / 2, w: Bw, d: Bd, h: hB });
    else if (left - Bw / 2 > -W / 2 + 0.4) rooms.push({ u: left, v: D - 0.5 - Bd / 2, w: Bw, d: Bd, h: hB });
    else if (tp === 2 || tp === 1) {
      // Г: бүйір қанат аулаға қарай (ұзындығы — бар орынға қарай)
      const len = Math.min(Bw, D - Ad - 2.0); if (len >= 3.4) { const su = auA > 0 ? -1 : 1; rooms.push({ u: su * (W / 2 - 0.5 - Bd / 2), v: D - 0.5 - Ad - len / 2 + T, w: Bd, d: len, h: hB, side: true, door: true }); }
    }
  }
  const yardFront = 0.6, yardBack = D - 0.5 - Ad - 0.4;
  const gateU = R(-W / 2 + 1.6, W / 2 - 1.6), gateW = R(1.3, 1.8);
  // алдыңғы бөлме (дәліз) — қақпаның екінші жағында, көшеге қарай
  if ((tp === 3 ? r() < 0.9 : r() < 0.12) && D - Ad > 6.6) { const fw = R(2.8, 3.4) + 2 * T, fd = R(2.4, 2.8) + 2 * T; const fu = gateU > 0 ? -W / 2 + 0.5 + fw / 2 : W / 2 - 0.5 - fw / 2; const fv = 0.5 + fd / 2; const clash = rooms.some((Q) => Math.abs(Q.u - fu) < (Q.w + fw) / 2 + 0.2 && Math.abs(Q.v - fv) < (Q.d + fd) / 2 + 0.2); if (!clash && Math.abs(fu - gateU) > fw / 2 + gateW / 2 + 0.3) rooms.push({ u: fu, v: 0.5 + fd / 2, w: fw, d: fd, h: R(2.5, 2.8), side: true, front: true }); }
  const props = [];
  const spot = (pad = 0.9) => [R(-W / 2 + 0.5 + pad, W / 2 - 0.5 - pad), R(yardFront + pad, Math.max(yardFront + pad + 0.1, yardBack - pad))];
  if (yardBack - yardFront > 2.2) {
    if (r() < 0.38) props.push({ t: 'tandyr', at: spot(0.8) });
    if (r() < 0.45) props.push({ t: 'khum', at: spot(0.6), n: 1 + Math.floor(r() * 3) });
    if (r() < 0.22) props.push({ t: 'sufa', at: spot(1.3) });
    if (r() < 0.2) props.push({ t: 'awning', at: spot(1.6) });
    if (r() < 0.14) props.push({ t: 'tree', at: spot(1.2) });
    if (r() < 0.2) props.push({ t: 'logs', at: spot(0.8) });
  }
  const ladder = r() < 0.25; const parapet = r() < 0.55; const vent = r() < 0.45; const hay = r() < 0.22; const tint = Math.floor(r() * 3); const yardH = R(1.9, 2.4); // vent — шатырдағы түтін тесігі (ошақ — R09p); hay — шатырдағы қамыс/шөп (болжам)
  if (L.kind === 'garden') {
    // бақ: Рұзбихан «қалада әр түрлі әдемі ағаштар» дейді (с. 140) — түрі белгісіз; аласа қоршау, ағаштар, арық, күзетші бөлмесі
    const trees = []; for (let k = 0; k < 4 + Math.floor(r() * 3); k++) trees.push({ t: 'tree', at: [R(-W / 2 + 1.6, W / 2 - 1.6), R(1.8, D - 1.8)] });
    return { W, D, rooms: [], gateU, gateW, props: [...trees, { t: 'aryk', at: [0, 1] }], ladder: false, parapet, tint, yardH: 1.3, kind: 'garden' };
  }
  if (L.kind === 'guzar') {
    // шағын маҳалла алаңы (гузар): аласа қоршау, ағаш, сөре, арық — кварталдың ортақ орны (болжам)
    return { W, D, rooms: [], gateU: 0, gateW: W - 0.2, props: [{ t: 'tree', at: [R(-W / 4, W / 4), D * 0.55] }, { t: 'tree', at: [R(-W / 3, W / 3), D * 0.8] }, { t: 'sufa', at: [R(-W / 4, W / 4), D * 0.35] }, { t: 'aryk', at: [0, 1] }], ladder: false, parapet, tint, yardH: 0.9, kind: 'guzar' };
  }
  if (L.kind === 'workshop') {
    // шеберхана ауласы: кархана үлгісімен (3-қазба, XVI ғ.) — пеш/ошақ, шлак үйіндісі, отын, шатыр (болжам)
    const wp = [{ t: 'kiln', at: spot(1.2) }, { t: 'slag', at: spot(0.9) }, { t: 'logs', at: spot(0.8) }, { t: 'awning', at: spot(1.6) }];
    return { W, D, rooms: rooms.slice(0, 1), gateU, gateW, props: wp, ladder: false, parapet, tint, yardH, kind: 'workshop' };
  }
  const free = (p) => !rooms.some((Q) => Math.abs(p.at[0] - Q.u) < Q.w / 2 + 0.8 && Math.abs(p.at[1] - Q.v) < Q.d / 2 + 0.8); // зат бөлменің ішіне түспесін
  return { W, D, rooms, gateU, gateW, props: props.filter(free), ladder, parapet, tint, yardH, vent, hay, kind: 'house' };
}
