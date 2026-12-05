// @ts-nocheck
// Мир «Как устроена ГАЭС» (05.12, «Энциклопедия!»): гора с верхним озером, внизу долина с нижним озером (1 ед. = 10 м).
// Срез z=0 через гору: тоннель от верхнего озера → вертикальная шахта → нижний тоннель → машинный зал у подножия
// (подвал вскрыт: 6 спиральных камер на общей трубе, над ними 6 генераторов в зале без передней стены).
// Вода точками: dn — вниз (генерация), up — вверх (насос). lv 0..1 — верхнее озеро поднимается на 3 ед., нижнее опускается.
// f1/f2 — моменты (с от начала ролика) разворота роторов: генерация → насос → генерация, bat — батарейка-табло (0..1), loss — пятая ячейка гаснет.
// Структура как snegpushka.ts.
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise, house} from '../kit';

export const NEAR = 1;
const XU = -32, ZU = -16, XL = 15, ZL = -24; // верхнее и нижнее озеро
const M = (x) => 42 * sm((2 - x) / 22);
function S0(x, z) {
  const flat = sm((x - 2) / 1.5) * (1 - sm((x - 19) / 1.5)) * (1 - sm((-z - 9) / 2)); // площадка машинного зала
  return lerp(1 + M(x) + 0.7 * (vnoise(x * 0.09, 1, z * 0.09) - 0.5) * 2 + 1.2 * sm((-z - 40) / 20) * Math.sin(x * 0.05), 0.9, flat);
}
export function S(x, z) {
  const du = Math.hypot(x - XU, z - ZU), dl = Math.hypot(x - XL, z - ZL);
  let y = S0(x, z);
  y = lerp(y, 40, 1 - sm((du - 10) / 3)) + 5.5 * Math.exp(-(((du - 12.5) / 2.2) ** 2));
  y = lerp(y, -3, 1 - sm((dl - 9) / 3));
  return y;
}
const PR = 1.0;
// путь воды в срезе (x, y): верхний тоннель → шахта → нижний тоннель → вход в зал
const PATH = [[-30, 36], [-15, 31.5], [-13, 29.5], [-13, -2], [-11, -4], [2, -4], [4.6, -2]];
const HX0 = 4.6, HX1 = 17.4, FL = -3.1, CEIL = 0.95, UZ = -1.3, PY = -2.0; // подвал: x, пол, потолок; ряд агрегатов z, труба y
const UX = [6.2, 8.2, 10.2, 12.2, 14.2, 16.2];
const BX = 32, BZ = -2.5; // батарейка-табло
const COL = {pipeC: '#7b828e', pipeIn: '#3f86c8', gen: '#d8643a', genTop: '#f2c14e', hall: '#e9dfcf', hallRoof: '#8a6a5a', crane: '#f2b33c',
  spiral: '#6f7c8c', batBody: '#3d4452', cellOn: '#6cc04a', cellOff: '#c8483a', dam: '#b9b2a4'};
const LB = [0, 0.4, 2.2, 5, 8, 12, 90];
const HB = [99, 99, 99, 27, 15, -1, -90]; // горизонтальные пласты внутри горы
const LAYERS = ['grass', 'soil', 'clay', 'sand', 'rock', 'deep'];
export const T = {
  up: [XU + 3, 43.5, ZU + 4], low: [XL + 2, 0.3, ZL - 2], tun: [-23, 34, 0.1], shaft: [-13, 14, 0.1], low2: [-3, -4, 0.1],
  gen: [10.2, 2.4, -1.3], unit: [8.2, -1.9, -1.3], hall: [11, 6.2, -3], town: [44, 2.5, -14], bat: [BX, 6.5, BZ], intake: [-27, 48, -8],
  out: [12.3, 0.6, -13.8], plateau: [-34, 44, -2],
};

export const CAMS = {
  hook: {pos: [11.5, 1.2, 9], look: [11, -0.4, -1.5], fov: 40},
  hall: {pos: [12, 4, 22], look: [9, 0.5, -3], fov: 40},
  wide: {pos: [10, 74, 120], look: [-8, 20, -14], fov: 40},
  sect: {pos: [-6, 22, 118], look: [-6, 18, 0], fov: 40},
  base: {pos: [-5, 1, 24], look: [-8, -1.5, -1], fov: 40},
  shaft: {pos: [-11, 33, 28], look: [-17, 31, -2], fov: 40},
  upper: {pos: [-14, 72, 28], look: [-30, 42, -14], fov: 40},
  night: {pos: [55, 14, 40], look: [30, 6, -14], fov: 40},
  gen: {pos: [10.5, 3.2, 12], look: [10.5, 0.2, -1.3], fov: 40},
  lake: {pos: [26, 9, 2], look: [13, 0, -16], fov: 40},
  town: {pos: [58, 9, 22], look: [42, 3, -14], fov: 40},
  bat: {pos: [41, 8, 15], look: [32, 5, -2.5], fov: 40},
  end: {pos: [6, 84, 100], look: [-9, 18, -16], fov: 40},
  end2: {pos: [5, 78, 92], look: [-9, 17, -16], fov: 40},
  cover: {pos: [5, 78, 92], look: [-9, 17, -16], fov: 40},
};

function halfCyl(r, L, n = 14, back = true) { return new THREE.CylinderGeometry(r, r, L, n, 1, true, back ? Math.PI / 2 : -Math.PI / 2, Math.PI); }

export function build(scene, sky) {
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, fir, tree} = K;
  // ── дыры в срезе: по колонкам вдоль пути + подвал
  const samples = [];
  for (let i = 0; i < PATH.length - 1; i++) { const [a, b] = [PATH[i], PATH[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1); for (let j = 0; j <= n; j++) samples.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); }
  const holes = [];
  for (let x = -31; x < HX0 + 0.5; x += 0.1) { const ys = samples.filter((p) => Math.abs(p[0] - (x + 0.05)) < PR - 0.02 + 0.05).map((p) => p[1]); if (!ys.length) continue;
    holes.push({x0: x, x1: x + 0.1, y0: Math.min(...ys) - PR + 0.04, y1: Math.max(...ys) + PR - 0.04}); }
  holes.push({x0: HX0, x1: HX1, y0: FL, y1: CEIL});
  cutFace(K, LAYERS, (k, x) => Math.min(S(x, 0) - LB[k], HB[k] + 1.2 * Math.sin(x * 0.07 + k * 1.3)) + (k ? 0.25 * Math.sin(x * 0.3 + k * 1.7) : 0), -90, 90, holes, 0, 0.1);
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 460; }
  ground(K, S, 'grass', -90, 90, -75, 1.2);
  hills(K, 'hillMid', -74.5, -120, (x, z) => S0(x, -75) + 8 * sm((-z - 75) / 25) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 2 * vnoise(x * 0.08, 0, z * 0.08), 3);
  hills(K, 'hillFar', -118, -220, (x, z) => S0(x, -75) + 10 + 30 * sm((-z - 118) / 60) * (0.5 + 0.5 * Math.sin(x * 0.03 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);
  { const r = rnd(4); for (let i = 0; i < 70; i++) { const x = lerp(-85, 85, r()), y = S(x, 0) - lerp(1.5, 14, r());
    if (samples.some((p) => Math.hypot(p[0] - x, p[1] - y) < 2.2)) continue; if (x > HX0 - 1.5 && x < HX1 + 1.5 && y > FL - 1.5) continue;
    add(blob(0.25 + r() * 0.45, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.06, {cast: false}); } }

  // ── трубы в срезе: задняя половина + синяя внутренность
  const seg = (a, b, z = 0) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const o = add(halfCyl(PR, L + 0.02), 'pipeC', (A.x + B.x) / 2, (A.y + B.y) / 2, z, {cast: false, mat: {side: THREE.DoubleSide}}); o.quaternion.copy(q);
    const i = add(halfCyl(PR - 0.08, L + 0.02), 'pipeIn', (A.x + B.x) / 2, (A.y + B.y) / 2, z, {cast: false, mat: {side: THREE.BackSide}}); i.quaternion.copy(q); };
  for (let i = 0; i < PATH.length - 1; i++) seg([...PATH[i], 0], [...PATH[i + 1], 0]);
  for (const p of PATH.slice(1, -1)) { add(new THREE.SphereGeometry(PR, 14, 8, 0, Math.PI * 2, 0, Math.PI), 'pipeC', p[0], p[1], 0, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {side: THREE.BackSide}}).scale.set(0.999, 0.999, 0.999); }
  // торец у верхнего озера
  cyl(PR + 0.05, PR + 0.05, 0.3, 'concrete', PATH[0][0] - 0.1, PATH[0][1], -0.2, {rot: [0, 0, Math.PI / 2], seg: 14, cast: false});

  // ── подвал машинного зала: облицовка, пол, общая труба (вскрыта), 6 спиральных камер
  box(HX1 - HX0, 0.25, 2.8, 'concrete', (HX0 + HX1) / 2, FL - 0.125, -1.4, {r: 0.02, cast: false});
  box(HX1 - HX0, CEIL - FL, 0.25, 'concrete', (HX0 + HX1) / 2, (CEIL + FL) / 2, -2.85, {r: 0.02, cast: false});
  for (const x of [HX0 - 0.13, HX1 + 0.13]) box(0.25, CEIL - FL + 0.25, 2.95, 'concrete', x, (CEIL + FL) / 2 - 0.12, -1.47, {r: 0.02, cast: false});
  { const L = HX1 - HX0 - 0.6, o = add(halfCyl(0.55, L), 'pipeC', (HX0 + HX1) / 2, PY, UZ, {rot: [0, 0, Math.PI / 2], cast: false, mat: {side: THREE.DoubleSide}});
    add(halfCyl(0.49, L), 'pipeIn', (HX0 + HX1) / 2, PY, UZ, {rot: [0, 0, Math.PI / 2], cast: false, mat: {side: THREE.BackSide}}); }
  const rotors = [];
  for (const x of UX) {
    add(new THREE.TorusGeometry(0.62, 0.26, 8, 20), 'spiral', x, PY + 0.75, UZ, {rot: [Math.PI / 2, 0, 0]});
    cyl(0.12, 0.12, CEIL - PY - 0.6, 'metal', x, (CEIL + PY + 0.75) / 2, UZ, {seg: 8});
    const r = new THREE.Group(); r.position.set(x, PY + 0.75, UZ); scene.add(r);
    for (let i = 0; i < 5; i++) box(0.62, 0.1, 0.18, 'genTop', 0.31 * Math.cos(i * 1.2566), 0, 0.31 * Math.sin(i * 1.2566), {parent: r, rot: [0, -i * 1.2566, 0.5], r: 0.02});
    rotors.push(r);
  }
  // ── зал: плита-пол, задняя и боковые стены, крыша, кран, генераторы
  const HZ = -7;
  box(HX1 - HX0 + 0.6, 0.35, -HZ + 0.03, 'concrete', (HX0 + HX1) / 2, CEIL + 0.175, HZ / 2 + 0.015, {r: 0.03});
  box(HX1 - HX0 + 0.6, 5.2, 0.4, 'hall', (HX0 + HX1) / 2, CEIL + 2.9, HZ, {r: 0.04});
  for (const x of [HX0 - 0.1, HX1 + 0.1]) box(0.4, 5.2, -HZ, 'hall', x, CEIL + 2.9, HZ / 2, {r: 0.04});
  box(HX1 - HX0 + 1.4, 0.4, -HZ + 0.6, 'hallRoof', (HX0 + HX1) / 2, CEIL + 5.7, HZ / 2 - 0.1, {r: 0.05});
  for (const x of [HX0 + 0.25, HX1 - 0.25]) box(0.2, 0.3, -HZ - 0.6, 'crane', x, CEIL + 4.4, HZ / 2, {r: 0.02});
  box(0.35, 0.35, -HZ - 0.8, 'crane', 9.4, CEIL + 4.65, HZ / 2, {r: 0.03});
  // окна на задней стене (светятся ночью)
  for (let i = 0; i < 6; i++) box(1.1, 0.7, 0.06, 'glass', HX0 + 1.3 + i * 2.05, CEIL + 4.0, HZ + 0.23, {mat: {emissive: 1, win: 1, ei: 0.9}, cast: false});
  const tops = [];
  for (const x of UX) {
    cyl(0.78, 0.86, 1.0, 'gen', x, CEIL + 0.85, UZ, {seg: 16});
    const g = new THREE.Group(); g.position.set(x, CEIL + 1.42, UZ); scene.add(g);
    cyl(0.6, 0.6, 0.14, 'genTop', 0, 0, 0, {parent: g, seg: 16}); box(1.0, 0.06, 0.16, 'batBody', 0, 0.09, 0, {parent: g, r: 0.02});
    tops.push(g);
  }
  // снаружи: трансформаторы, дорожка к залу
  for (let i = 0; i < 3; i++) box(1.0, 1.1, 1.0, 'casing', HX0 + 3 + i * 3.2, 1.45, HZ - 1.5, {r: 0.05});
  // выход в нижнее озеро: портал и бурун
  box(3.2, 1.6, 0.5, 'concrete', T.out[0], 0.2, T.out[2] + 0.2, {r: 0.05, rot: [0, -0.25, 0]});
  const foam = []; { const r = rnd(12); for (let i = 0; i < 12; i++) foam.push({m: add(blob(0.45 + r() * 0.3, 90 + i, 0.2, 1.4, 1.3, 0.45, 1.1), 'white', 0, 0, 0, {cast: false}), a: r() * 6.28, d: 0.6 + r() * 2.0, o: r()}); }

  // ── верхнее озеро: вода, водозаборная башня с мостиком
  const upW = add(new THREE.CircleGeometry(11.6, 56), 'water', XU, 42, ZU, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); upW.renderOrder = 3;
  const lowW = add(new THREE.CircleGeometry(12, 48), 'water', XL, 0.3, ZL, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); lowW.renderOrder = 3;
  cyl(1.1, 1.3, 8.4, 'concrete', T.intake[0], 39.7 + 4.2, T.intake[2], {seg: 14});
  box(2.6, 1.2, 2.6, 'hall', T.intake[0], 48.6, T.intake[2], {r: 0.05}); box(3.0, 0.25, 3.0, 'hallRoof', T.intake[0], 49.3, T.intake[2], {r: 0.04});
  { const x0 = T.intake[0], z0 = T.intake[2], x1 = XU + 0.53 * 12.9, z1 = ZU + 0.85 * 12.9; const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
    box(L, 0.25, 0.8, 'concrete', (x0 + x1) / 2, 48.1, (z0 + z1) / 2, {r: 0.03, rot: [0, -a, 0]}); }
  // гребень плотины по кругу — светлая полоса камня
  { const r = rnd(5); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, d = 12.6; const x = XU + d * Math.cos(a), z = ZU + d * Math.sin(a); if (z > -1.2) continue;
    add(blob(0.7 + r() * 0.3, 30 + i, 0.2, 1.3, 1.4, 0.5, 1.0), 'dam', x, S(x, z) - 0.15, z, {cast: false}); } }

  // ── батарейка-табло на ногах в долине
  const bat = new THREE.Group(); bat.position.set(BX, S(BX, BZ), BZ); scene.add(bat);
  for (const s of [-1, 1]) cyl(0.12, 0.15, 4, 'metal', s * 2.2, 2, 0, {parent: bat, seg: 8});
  box(6.2, 2.6, 0.4, 'batBody', 0, 5.2, 0, {parent: bat, r: 0.15}); box(0.4, 1.0, 0.36, 'batBody', 3.3, 5.2, 0, {parent: bat, r: 0.08});
  const cells = []; for (let i = 0; i < 5; i++) cells.push(box(1.0, 2.0, 0.2, 'cellOn', -2.3 + i * 1.15, 5.2, 0.15, {parent: bat, r: 0.06, cast: false, mat: {emissive: 1, ei: 0.25}}));
  const offM = K.M('cellOff', {emissive: 1, ei: 0.25}), onM = cells[0].material;

  // ── городок за нижним озером, лес, облака
  { const r = rnd(21); const spots = [[40, -6], [44, -9], [48, -5], [41, -14], [46, -16], [51, -11], [43, -22], [49, -24], [54, -18], [38, -28], [52, -30], [56, -7]];
    spots.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, S(x, z) + 0.02, z); g.scale.setScalar(0.32); g.rotation.y = (r() - 0.5) * 0.6; scene.add(g); house(K, 0, -2.2, 2.2, {parent: g}); }); }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 3000 && n < 260; i++) { const x = lerp(-85, 85, r()), z = lerp(-1.5, -72, r());
    if (Math.hypot(x - XU, z - ZU) < 15) continue; if (Math.hypot(x - XL, z - ZL) < 13) continue; if (x > HX0 - 3 && x < HX1 + 3 && z > HZ - 4) continue;
    if (x > 36 && x < 58 && z > -32) continue; if (Math.abs(x - BX) < 5 && Math.abs(z - BZ) < 3) continue; if (Math.abs(x - T.intake[0] - 3) < 6 && z > -10 && x > -26) continue;
    const y = S(x, z); if (r() < 0.45) fir(x, y - 0.05, z, 0.7 + r() * 0.5); else tree(x, y - 0.05, z, 0.9 + r() * 0.5, 0.55 + r() * 0.25, 100 + i); n++; } }
  const clouds = [cloud(sky, -40, 72, -150, 7, 51), cloud(sky, 25, 80, -170, 8, 52), cloud(sky, 70, 66, -140, 6, 53), cloud(sky, -5, 62, -120, 5, 54)];
  // фонари у зала
  for (const x of [HX0 - 1.2, HX1 + 1.2]) { cyl(0.06, 0.08, 3, 'metal', x, 1 + 1.5, 0.6, {seg: 6}); box(0.5, 0.18, 0.3, 'lamp', x, 4.05, 0.6, {mat: {emissive: 1, ei: 1, win: 1}, cast: false});
    const pl = new THREE.PointLight(0xffe2a8, 1, 14, 1.8); pl.userData.base = 6; pl.position.set(x, 3.6, 1.2); scene.add(pl); K.lamps.push(pl); }

  // ── вода точками: путь (срез z=-0.45 → подвал z=UZ-0.25)
  const P3 = PATH.map(([x, y]) => [x, y, -0.45]); P3.push([HX0 + 0.3, PY, UZ - 0.2], [HX1 - 0.3, PY, UZ - 0.2]);
  const flowPath = new THREE.CurvePath(); for (let i = 0; i < P3.length - 1; i++) flowPath.add(new THREE.LineCurve3(new THREE.Vector3(...P3[i]), new THREE.Vector3(...P3[i + 1])));
  const ND = 110, dm = new THREE.MeshBasicMaterial({color: '#cdeaff'});
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), dm, ND); dots.frustumCulled = false; dots.renderOrder = 8; scene.add(dots);
  const LEN = flowPath.getLength(); const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();

  const animate = (q) => {
    const t = q.t ?? 0, lv = q.lv ?? 0, dn = q.dn ?? 0, up = q.up ?? 0, f1 = q.f1 ?? 1e9, f2 = q.f2 ?? 1e9;
    // угол роторов = интеграл скорости: +3 рад/с (генерация), плавный разворот у f1 → −3 (насос), у f2 обратно
    let ang = 0; { const v = (x) => 3 * (1 - 2 * sm((x - f1 + 0.8) / 1.6) + 2 * sm((x - f2 + 0.8) / 1.6)); const n = Math.ceil(Math.max(0, t) / 0.04); for (let i = 0; i < n; i++) { const x = (i + 0.5) * t / n; ang += v(x) * t / n; } }
    upW.position.y = 42 + 3 * lv; lowW.position.y = 0.3 - 1.2 * lv;
    rotors.forEach((r, i) => { r.rotation.y = ang + i * 0.7; }); tops.forEach((g, i) => { g.rotation.y = ang + i * 0.7; });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    // точки: вниз (dn) или вверх (up), скорость ~9 ед/с вдоль пути
    const w = Math.max(dn, up), dir = dn >= up ? 1 : -1;
    for (let i = 0; i < ND; i++) { const u = ((i / ND + dir * t * 9 / LEN) % 1 + 1) % 1; V.copy(flowPath.getPointAt(u)); Sc.setScalar(Math.max(0.001, sm(w * 1.5)));
      M4.compose(V, Q, Sc); dots.setMatrixAt(i, M4); }
    dots.instanceMatrix.needsUpdate = true; dots.visible = w > 0.01;
    // бурун на выходе в нижнее озеро (dn) / воронка (up)
    foam.forEach((f, i) => { const u = ((f.o + t * 0.6) % 1 + 1) % 1, d = dn >= up ? f.d * (0.3 + u) : f.d * (1.3 - u);
      f.m.position.set(T.out[0] + 0.8 + d * Math.cos(f.a), lowW.position.y + 0.08, T.out[2] - 2.4 + d * Math.sin(f.a)); f.m.scale.setScalar(Math.max(0.001, sm(w * 1.5) * (1 - u) * 1.1)); f.m.visible = w > 0.01; });
    // батарейка
    const b = sm(q.bat ?? 0); bat.visible = b > 0.01; bat.scale.set(Math.max(0.01, b), Math.max(0.01, b), Math.max(0.01, b));
    const loss = q.loss ?? 0; cells[4].material = loss > 0.5 ? offM : onM; cells[4].scale.y = Math.max(0.01, 1 - 0.0 * loss);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
