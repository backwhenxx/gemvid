// @ts-nocheck
// Мир «Как устроен архимедов винт» (09.12, Хм, интересно!): летняя долина (1 ед. = 1 м). Структура — как taran.ts.
// Река внизу слева (вдоль z, пересекает срез z=0), открытый бетонный жёлоб под 30° поднимается к верхнему пруду справа.
// В жёлобе винт: вал + одна спираль; между витками — карманы воды (одна геометрия, сдвигается вдоль оси).
// q: t, rev (обороты винта; растёт → карманы едут вверх, убывает → вниз, режим ГЭС), fill (0..1 вода в карманах),
//    junk (0..1 мусор в карманах), gen (0..1 генератор: искры-лампа на столбе), spill (струя сверху 0..1), down (1 — вода стекает в реку).
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise, house, fence} from '../kit';

export const NEAR = 0.3;
const AL = Math.PI / 6, CA = Math.cos(AL), SA = Math.sin(AL);
const ZA = -2.3, AX = -0.6, AY = -0.75, L = 12.2, R = 0.95, RS = 0.24, P = 1.6; // ось: начало, длина, радиус, вал, шаг
const axY = (x) => AY + (x - AX) * SA / CA;
const BX = AX + L * CA, BY = AY + L * SA; // верхний конец
const WU = BY - 1.25; // уровень верхнего пруда
const RX0 = -9, RX1 = 0.9; // русло реки
const PX = 17, PZ = -8, PRAD = 6;
const TR = 43.3; // момент разворота винта (с от начала ролика, по паузам озвучки)
const COL = {soil: '#7a5a48', clay: '#c98e62', sand: '#e3c28a', rock: '#8a8fa6', conc: '#b9b4aa', concD: '#8f8a80', blade: '#c2552e', shaft: '#5f6670',
  wtr: '#4d9ee6', motor: '#2f7a5a', thin: '#3c4450', junk: '#6b5a3e', rag: '#9aa0a8', lamp: '#ffd36a', roofR: '#a8483a'};
const LB = [0, 0.5, 1.5, 3.2, 30];
const LAYERS = ['soil', 'clay', 'sand', 'rock'];
function S0(x, z) {
  const bank = 0.55 + 0.1 * vnoise(x * 0.2, 1, z * 0.2);
  const river = -1.6 * (sm((x - RX0) / 1.6) * (1 - sm((x - RX1 + 1.4) / 1.6)));
  const slope = (WU + 0.55 - bank) * sm((x - 2.5) / 9);
  const back = 3 * sm((-z - 30) / 30) * (0.6 + 0.4 * Math.sin(x * 0.08)) * (x < RX0 - 2 || x > RX1 + 2 ? 1 : 0.3);
  return bank + river + slope + back;
}
const PL0 = S0(PX, PZ);
export function S(x, z) {
  let h = S0(x, z);
  const d = Math.hypot(x - PX, z - PZ), w = 1 - sm((d - PRAD) / 4);
  h = lerp(h, PL0, w) - 1.4 * (1 - sm((d - PRAD + 1.5) / 2));
  // выемка под жёлоб: не выше кромки
  const dz = Math.abs(z - ZA), inX = sm((x - AX + 0.5) / 0.8) * (1 - sm((x - BX - 1.2) / 0.8));
  const cap = axY(Math.min(Math.max(x, AX), BX + 1)) - lerp(1.8, 0.5, sm((dz - R - 0.25) / 0.3));
  if (inX > 0) h = lerp(h, Math.min(h, cap), inX * (1 - sm((dz - R - 0.5) / 2.5)));
  if (x > BX - 0.5 && x < PX - PRAD + 2) h = lerp(h, Math.min(h, BY - 1.1), 1 - sm((dz - 1.4) / 1.5)); // выемка под лоток
  return h;
}
const PL = PL0 - 0.35; // реальный уровень верхнего пруда
const LOC = (u, yy = 0, zz = 0) => [AX + u * CA - yy * SA, AY + u * SA + yy * CA, ZA + zz];
export const T = {
  screw: LOC(6, 0.8), low: LOC(1.6, 0.2), top: LOC(L - 0.6, 0.8), pocket: LOC(5.2, -0.5), blade: LOC(4.4, 0.9), river: [-4, 0, -3],
  pond: [PX - 3, PL, PZ + 3], motor: [BX + 0.3, BY + 0.6, ZA - 1.9], angle: LOC(1.2, -0.9, 1.0), trough: LOC(7.5, -0.2, 1.1), pole: [BX + 2.15, S(BX + 1.8, ZA + 2.0) + 3.65, ZA + 2.0],
};
const C = (u, yy, zz) => LOC(u, yy, zz);
export const CAMS = {
  hook: {pos: [2.8, 9.8, 6.0], look: [5.0, 2.0, -2.3], fov: 40},
  hook2: {pos: [2.2, 8.6, 5.4], look: [4.4, 1.7, -2.3], fov: 40},
  wide: {pos: [3, 11, 22], look: [5, 2.5, -4], fov: 40},
  side: {pos: [4.6, 7.0, 11.5], look: [4.6, 2.2, -2.3], fov: 40},
  low: {pos: [-1.0, 4.6, 5.0], look: [1.0, 0.0, -2.3], fov: 40},
  pocket: {pos: [3.2, 7.4, 2.2], look: [4.2, 1.8, -2.3], fov: 40},
  pocket2: {pos: [5.0, 8.4, 2.8], look: [6.0, 2.6, -2.3], fov: 40},
  angle: {pos: [4.6, 3.0, 14], look: [4.6, 2.3, -2.3], fov: 40},
  top: {pos: [8.6, 11, 4.5], look: [10.2, 4.9, -2.3], fov: 40},
  pond: {pos: [6.0, 12.5, 9.0], look: [12.5, 4.5, -5], fov: 40},
  junk: {pos: [5.6, 8.6, 2.0], look: [6.4, 3.0, -2.3], fov: 40},
  gen: {pos: [7.8, 8.8, 9.5], look: [10.8, 6.4, -1.2], fov: 40},
  down: {pos: [0.6, 6.0, 5.5], look: [1.8, 0.6, -2.3], fov: 40},
  end: {pos: [1.5, 10, 13], look: [5.0, 2.5, -2.3], fov: 40},
  cover: {pos: [2.6, 9.4, 6.2], look: [5.0, 2.1, -2.3], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 420; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -50; c.right = 50; c.top = 50; c.bottom = -50; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, tree} = K;

  // ── срез, земля, холмы
  cutFace(K, LAYERS, (k, x) => S(x, 0) - LB[k] + (k ? 0.1 * Math.sin(x * 0.5 + k * 1.7) : 0), -70, 70, [], 0, 0.1);
  ground(K, S, 'grass', -70, 70, -70, 0.6);
  hills(K, 'hillMid', -69.5, -110, (x, z) => S0(x, -70) + 10 * sm((-z - 70) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 2 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -108, -200, (x, z) => S0(x, -70) + 12 + 24 * sm((-z - 108) / 60) * (0.5 + 0.5 * Math.sin(x * 0.035 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);
  { const r = rnd(4); for (let i = 0; i < 40; i++) { const x = lerp(-65, 65, r()), y = S0(x, 0) - lerp(1.2, 5, r()); add(blob(0.1 + r() * 0.18, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false}); } }

  // ── река: гладь + срез воды на z=0
  const riv = add(new THREE.PlaneGeometry(RX1 - RX0 + 0.6, 70), 'water', (RX0 + RX1) / 2, 0, -35, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); riv.renderOrder = 3;
  { const sh = new THREE.Shape(); sh.moveTo(RX0 - 0.3, 0); for (let x = RX0 - 0.3; x <= RX1 + 0.3; x += 0.2) sh.lineTo(x, Math.min(-0.03, S(x, 0) + 0.02)); sh.lineTo(RX1 + 0.3, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({color: '#3f7fbf', roughness: 0.5, transparent: true, opacity: 0.85})); m.position.z = 0.012; m.renderOrder = 4; scene.add(m); }
  { const r = rnd(12); for (let i = 0; i < 22; i++) { const z = -3 - r() * 55, s = r() < 0.5 ? RX0 - 0.4 : RX1 + 0.6, x = s + (r() - 0.5) * 0.6; if (Math.abs(z - ZA) < 3) continue; add(blob(0.18 + r() * 0.16, 200 + i, 0.25, 1.3, 1.2, 0.6, 1), 'stone', x, S(x, z) + 0.05, z, {cast: false}); } }
  // камыш у реки
  { const r = rnd(8); for (let i = 0; i < 26; i++) { const x = RX0 - 0.8 - r() * 1.2, z = -2 - r() * 30; for (let j = 0; j < 3; j++) cyl(0.025, 0.035, 0.9 + r() * 0.6, 'leafDark', x + (r() - 0.5) * 0.4, S(x, z) + 0.45, z + (r() - 0.5) * 0.4, {seg: 5, rot: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]}); } }

  // ── бетонный жёлоб в системе оси (группа повёрнута на 30°)
  const ax = new THREE.Group(); ax.position.set(AX, AY, ZA); ax.rotation.z = AL; scene.add(ax);
  const TL0 = -0.4, TL1 = L + 0.3, TLen = TL1 - TL0;
  add(new THREE.CylinderGeometry(R + 0.06, R + 0.06, TLen, 28, 1, true, 0.33, Math.PI - 0.33 + 0.02), 'conc', TL0 + TLen / 2, 0, 0, {parent: ax, rot: [0, 0, -Math.PI / 2], mat: {smooth: true, side: THREE.DoubleSide}}); // нижняя половина
  box(TLen, 1.6, 0.42, 'conc', TL0 + TLen / 2, -0.8 - 0.02, -(R + 0.06 + 0.21), {parent: ax, r: 0.04}); // задний бортик, верх = уровень оси
  box(TLen, 1.3, 0.42, 'conc', TL0 + TLen / 2, -0.32 - 0.65, R + 0.06 + 0.21 - 0.1, {parent: ax, r: 0.04}); // передний бортик ниже — видно карманы
  box(TLen, 0.5, 2 * R + 0.6, 'concD', TL0 + TLen / 2, -R - 0.06 - 0.3, 0, {parent: ax, r: 0.04}); // днище под лотком
  // поручень вдоль заднего борта
  for (let u = 0.8; u < L; u += 2.2) cyl(0.035, 0.035, 1.0, 'thin', u, 0.5, -(R + 0.38), {parent: ax, seg: 6, rot: [0, 0, -AL]});
  add(new THREE.CylinderGeometry(0.035, 0.035, L - 1.0, 6), 'thin', L / 2, 0.95, -(R + 0.38), {parent: ax, rot: [0, 0, -Math.PI / 2]});

  // ── винт: вал + спираль (одна лента), крутится вокруг оси x группы
  const rot = new THREE.Group(); ax.add(rot);
  cyl(RS, RS, L + 0.6, 'shaft', L / 2, 0, 0, {parent: rot, seg: 16, rot: [0, 0, -Math.PI / 2], mat: {smooth: true}});
  { const pos = [], idx = [], N = Math.round(L / P * 40), u0 = 0.15, u1 = L - 0.15;
    for (let i = 0; i <= N; i++) { const u = lerp(u0, u1, i / N), th = -2 * Math.PI * u / P; for (const r of [RS - 0.02, R - 0.05]) pos.push(u, r * Math.cos(th), r * Math.sin(th)); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, 'blade', 0, 0, 0, {parent: rot, mat: {side: THREE.DoubleSide}});
    // кромка спирали (толщина) — трубка по наружному краю
    const pts = []; for (let i = 0; i <= N; i++) { const u = lerp(u0, u1, i / N), th = -2 * Math.PI * u / P; pts.push(new THREE.Vector3(u, (R - 0.05) * Math.cos(th), (R - 0.05) * Math.sin(th))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.04, 5), 'blade', 0, 0, 0, {parent: rot, mat: {smooth: true}}); }
  // подшипники на концах
  for (const u of [-0.2, L + 0.15]) cyl(0.34, 0.34, 0.3, 'thin', u, 0, 0, {parent: ax, seg: 14, rot: [0, 0, -Math.PI / 2]});

  // ── карман воды: одна геометрия в локальной системе (от нижнего витка u_b)
  const D = 0.47, Rw = R - 0.07, SMX = D / SA - 0.05;
  const pocketGeo = (() => { const NS = 12, M = 14, pos = [], idx = [];
    const ring = (s) => { const c = -Rw + (D - s * SA) / CA, b = Math.acos(Math.min(1, Math.max(-1, -c / Rw))); const out = [];
      for (let j = 0; j <= M; j++) { const g = lerp(-b, b, j / M); out.push([s + (g * P / (2 * Math.PI)) * 0.85, -Rw * Math.cos(g), Rw * Math.sin(g)]); } return out; };
    const rings = []; for (let i = 0; i <= NS; i++) rings.push(ring(SMX * i / NS));
    rings.forEach((rg) => rg.forEach((p) => pos.push(...p)));
    const id = (i, j) => i * (M + 1) + j;
    for (let i = 0; i < NS; i++) { for (let j = 0; j < M; j++) idx.push(id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1));
      idx.push(id(i, 0), id(i, M), id(i + 1, 0), id(i, M), id(i + 1, M), id(i + 1, 0)); } // верхняя грань (хорда)
    for (let j = 1; j < M; j++) idx.push(id(0, 0), id(0, j + 1), id(0, j));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const wMat = new THREE.MeshStandardMaterial({color: COL.wtr, roughness: 0.35, transparent: true, opacity: 0.9, side: THREE.DoubleSide, flatShading: true});
  const NPK = Math.ceil(L / P) + 1, pockets = [];
  const r9 = rnd(91);
  for (let k = 0; k < NPK; k++) { const m = new THREE.Mesh(pocketGeo, wMat); m.renderOrder = 5; ax.add(m);
    const jk = []; for (let i = 0; i < 4; i++) { const b = add(blob(0.1 + r9() * 0.07, 700 + k * 9 + i, 0.3, 1.3, 1.6, 0.5, 1), i % 2 ? 'junk' : 'rag', 0.25 + r9() * 0.6, -Rw + 0.5, (r9() - 0.5) * 0.7, {parent: m, cast: false}); jk.push(b); }
    pockets.push({m, jk}); }

  // ── верх: лоток-сброс к пруду, редуктор и мотор
  const top = LOC(L, 0, 0);
  const FLY = BY - 0.9, FL0 = BX + 0.35, FL1 = PX - PRAD + 1; // уровень лотка
  box(FL1 - FL0, 0.9, 2.6, 'conc', (FL0 + FL1) / 2, FLY - 0.45 - 0.1, ZA, {r: 0.04});
  for (const s of [-1, 1]) box(FL1 - FL0, 0.7, 0.3, 'conc', (FL0 + FL1) / 2, FLY + 0.25, ZA + s * 1.15, {r: 0.04});
  const flume = add(new THREE.PlaneGeometry(FL1 - FL0 - 0.1, 2.0), 'water', (FL0 + FL1) / 2, FLY + 0.12, ZA, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); flume.renderOrder = 3;
  // опора под верхним подшипником + редуктор + мотор
  box(1.2, BY - S(BX + 0.6, ZA) + 0.2, 1.6, 'concD', BX + 0.55, (BY + S(BX + 0.6, ZA)) / 2 - 0.3, ZA - 2.0, {r: 0.04});
  const gbx = new THREE.Group(); gbx.position.set(BX + 0.3, BY + 0.05, ZA - 1.9); scene.add(gbx);
  box(0.9, 0.8, 0.9, 'motor', 0, 0.4, 0, {parent: gbx, r: 0.06}); cyl(0.3, 0.3, 0.9, 'motor', 0, 0.45, -0.9, {parent: gbx, seg: 14, rot: [Math.PI / 2, 0, 0]});
  for (let i = 0; i < 6; i++) box(0.04, 0.5, 0.92, 'thin', -0.3 + i * 0.12, 0.45, -0.9, {parent: gbx, r: 0.01, rot: [0, 0, 0]});
  // маховик-муфта на валу: видно вращение
  const fly = new THREE.Group(); fly.position.set(...LOC(L + 0.45, 0, 0)); fly.rotation.z = AL; scene.add(fly);
  const flyIn = new THREE.Group(); fly.add(flyIn);
  cyl(0.5, 0.5, 0.14, 'thin', 0, 0, 0, {parent: flyIn, seg: 18, rot: [0, 0, -Math.PI / 2]});
  for (let i = 0; i < 4; i++) box(0.16, 0.9, 0.12, 'blade', 0.02, 0, 0, {parent: flyIn, r: 0.02, rot: [i * Math.PI / 4, 0, 0]});
  // будка насосной станции
  { const g = new THREE.Group(); g.position.set(BX + 3.5, S(BX + 3.5, ZA - 6) - 0.05, ZA - 6); g.rotation.y = 0.2; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g}); }
  // столб с проводом и лампой (генератор)
  const poleX = BX + 1.8, poleZ = ZA + 2.0, poleY = S(poleX, poleZ);
  cyl(0.09, 0.11, 4.2, 'woodDark', poleX, poleY + 2.1, poleZ, {seg: 7}); box(1.0, 0.08, 0.08, 'woodDark', poleX, poleY + 3.9, poleZ, {r: 0.01});
  const lamp = cyl(0.16, 0.16, 0.22, 'lamp', poleX + 0.35, poleY + 3.65, poleZ, {seg: 10, cast: false, mat: {smooth: true}});
  const lampMat = lamp.material; const lampOff = new THREE.Color('#6a6250'), lampOn = new THREE.Color(COL.lamp);
  K.pipe && K.pipe([[BX + 0.3, BY + 0.8, ZA - 2.3], [BX + 2.5, BY + 2.8, ZA - 2.0], [poleX - 0.4, poleY + 3.8, poleZ]], 0.025, 'thin', {bend: 0.5});
  // пруд наверху
  const water = add(new THREE.CircleGeometry(PRAD + 0.3, 40), 'water', PX, PL, PZ, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); water.renderOrder = 3;
  { const r = rnd(18); for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = PRAD + 0.3 + r() * 0.8, x = PX + d * Math.cos(a), z = PZ + d * Math.sin(a); if (Math.abs(z - ZA) < 2 && x < PX) continue;
    for (let j = 0; j < 3; j++) cyl(0.025, 0.035, 0.9 + r() * 0.6, 'leafDark', x + (r() - 0.5) * 0.4, S(x, z) + 0.45, z + (r() - 0.5) * 0.4, {seg: 5, rot: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]}); } }
  fence(K, S, -30, -14, -6);
  { const r = rnd(9); let n = 0; for (let i = 0; i < 900 && n < 70; i++) { const x = lerp(-65, 65, r()), z = lerp(-8, -66, r());
      if (x > RX0 - 3 && x < RX1 + 2) continue; if (Math.hypot(x - PX, z - PZ) < 9) continue; if (x > -1 && x < 18 && z > -12) continue;
      tree(x, S(x, z) - 0.1, z, 2.2 + r() * 1.6, 1 + r() * 0.5, 300 + i); n++; } }
  for (const [x, z, h] of [[-14, -3.5, 2.8], [-24, -2.5, 3.0], [26, -3, 3.2]]) tree(x, S(x, z) - 0.1, z, h, 1.2, 500 + x);
  // лодка у берега, бочки у будки
  { const g = new THREE.Group(); g.position.set(-6.5, 0.05, -9); g.rotation.y = 0.4; scene.add(g); box(2.6, 0.35, 0.9, 'wood', 0, 0, 0, {parent: g, r: 0.12}); box(0.2, 0.06, 0.8, 'woodDark', 0.3, 0.2, 0, {parent: g, r: 0.02}); }
  for (const [dx, dz] of [[0, 0], [0.7, 0.2]]) cyl(0.3, 0.3, 0.85, 'roofR', BX + 1.5 + dx, S(BX + 1.5, ZA - 3.8) + 0.42, ZA - 3.8 + dz, {seg: 12});
  const clouds = [cloud(sky, -30, 46, -120, 5, 51), cloud(sky, 25, 52, -130, 6, 52), cloud(sky, 70, 44, -110, 4, 53), cloud(sky, -70, 50, -125, 5, 54)];

  // ── струя: сверху в лоток (насос) или из лотка в винт (ГЭС); внизу — сброс в реку
  const NS = 160, spr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshBasicMaterial({color: '#d6ecff'}), NS); spr.frustumCulled = false; spr.renderOrder = 7; scene.add(spr);
  const SP = []; { const r = rnd(41); for (let i = 0; i < NS; i++) SP.push({o: r(), a: (r() - 0.5) * 1.6, v: lerp(0.8, 1.2, r()), s: lerp(0.7, 1.3, r())}); }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const TOPP = LOC(L - 0.2, -0.3, 0), BOT = LOC(0.4, -0.3, 0);

  const animate = (q) => {
    const t = q.t ?? 0, fill = q.fill ?? 1, junk = q.junk ?? 0, gen = sm(q.gen ?? 0), spill = q.spill ?? 1;
    // обороты — чистая функция времени ролика: до TR вверх, плавный разворот за 2 с, потом вниз (режим ГЭС)
    const xw = (t - TR) / 2, I = xw <= 0 ? 0 : xw < 1 ? 2 * (xw ** 3 - xw ** 4 / 2) : 1 + (t - TR - 2);
    const rev = q.rev ?? 0.35 * (t - 2 * I);
    const upA = 1 - sm((t - TR) / 1.2), dnA = sm((t - TR - 1) / 1.5), down = dnA;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    rot.rotation.x = 2 * Math.PI * rev; flyIn.rotation.x = 2 * Math.PI * rev;
    const fr = ((0.5 + rev) % 1 + 1) % 1, ub0 = P * fr;
    pockets.forEach((p, k) => { const ub = ub0 + (k - 1) * P; const u = ub + SMX * 0.5;
      const a = sm((u - lerp(1.2, 0.2, down)) / 0.9) * (1 - sm((u - (L - 1.3)) / 0.7)) * sm(fill);
      p.m.visible = a > 0.01 && ub > -0.2 && ub < L; p.m.position.set(ub, 0, 0); p.m.scale.set(1, 1, 1); p.m.scale.y = 1; p.m.position.y = -(1 - a) * 0.6;
      p.m.scale.setScalar(Math.max(0.01, 0.4 + 0.6 * a));
      p.jk.forEach((b, i) => { b.visible = junk > 0.05 + i * 0.2; }); });
    // струя
    for (let i = 0; i < NS; i++) { const p = SP[i], u = ((p.o + t * 1.4 * p.v) % 1 + 1) % 1; let x, y, z;
      const isDn = i % 2 === 1, amp = isDn ? dnA : upA;
      if (!isDn) { x = TOPP[0] + 0.3 + u * 1.2; y = TOPP[1] - 0.2 - 2.2 * u * u; z = ZA + p.a * 0.8; y = Math.max(FLY + 0.12, y); }
      else { x = BOT[0] - 0.2 - u * 0.9; y = BOT[1] + 0.1 - 1.6 * u * u; z = ZA + p.a * 0.8; y = Math.max(0.02, y); }
      V.set(x, y, z); Sc.setScalar(Math.max(0.001, sm(spill * fill * amp * 3) * p.s * (1 - sm((u - 0.85) / 0.15)))); M4.compose(V, Q, Sc); spr.setMatrixAt(i, M4); }
    spr.instanceMatrix.needsUpdate = true; spr.visible = spill * fill > 0.01;
    if (lampMat && lampMat.color) { lampMat.color.copy(lampOff).lerp(lampOn, gen); if (lampMat.emissive) { lampMat.emissive.copy(lampOn); lampMat.emissiveIntensity = 0.9 * gen; } }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
