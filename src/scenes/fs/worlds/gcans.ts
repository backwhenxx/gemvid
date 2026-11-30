// @ts-nocheck
// Мир «Как устроен подземный собор G-Cans» (01.12, копия metroglub): разрез под рисовыми полями Касукабэ.
// 1 ед. = 4 м по вертикали; по горизонтали тоннель сжат. Слева направо: речка → водослив → шахта A (70 м) → тоннель на 50 м →
// шахта B → шахта C → зал-«собор» (под футбольным полем, на 22 м, колонны в 4 ряда) → насосная (4 турбины, как у самолёта) → выпуск в реку Эдо.
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, house, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1;
const dip = (x, c, w, d) => -d * sm(1 - Math.abs(x - c) / w);
export function S(x, z) {
  return dip(x, -27, 2.6, 1.9) + dip(x, 48, 6, 2.6) + 0.04 * Math.sin(x * 0.9 + z * 0.6) * sm((-z - 1.5) / 3) + 1.2 * sm((-z - 22) / 14);
}
const BOT = -40;
const B = [
  (x) => S(x, 0),
  (x) => Math.min(S(x, 0) - 0.35, -0.35),
  (x) => -2.2 - 0.15 * Math.sin(x * 0.7),
  (x) => -5.5 + 0.4 * Math.sin(x * 0.35 + 1),
  (x) => -11.0 + 0.5 * Math.sin(x * 0.28 + 2),
  (x) => -16.5 + 0.6 * Math.sin(x * 0.22),
  (x) => -22.0 + 0.7 * Math.sin(x * 0.2 + 1),
  () => BOT,
];
const LAYERS = ['grass', 'soil', 'clay', 'sandstone', 'aquiferL', 'marl', 'granite'];
// геометрия
const SH = [-20, -7, 6];            // центры шахт A, B, C
const SR = 3, SB = -17.5, ST = -0.3; // радиус, дно (70 м), верх под крышкой
const TY = -13.5, TR = 1.25;        // тоннель: центр (≈50 м), радиус (10 м)
const HX0 = 9, HX1 = 30, HY0 = -10, HY1 = -5.5, HZ = -12; // зал
const PX0 = 30, PX1 = 39, PY0 = -10, PY1 = -3.5;         // насосная
const RX = 36.2; // выпуск
export const T = {
  river: [-27, -1.0, -3], weir: [-24.2, -1.6, -0.6], shaftA: [-20, -9, -2.5], tunnel: [-12.5, TY, -0.8], shaftC: [6, -11, -2.5],
  hall: [19.4, -7.6, -6], col: [15.1, -8.4, -1.6], field: [20, 0.4, -6], pump: [33.45, -6.3, -1.4], stack: [33.45, 6.4, -6.4], edo: [48, -1.2, -4], floor: [14, -10.6, 0.05],
};
export const CAMS = {
  hook: {pos: [13.2, -7.9, 4.2], look: [21, -7.8, -9], fov: 50},
  hook2: {pos: [16.4, -7.75, 3.0], look: [23.5, -7.9, -9], fov: 50},
  top: {pos: [20, 7.5, 24], look: [20, -3.6, -4], fov: 40},
  river: {pos: [-22.5, -2.5, 27], look: [-22, -6.5, 0], fov: 40},
  shaftA: {pos: [-19, -9.5, 21], look: [-19, -10.5, 0], fov: 40},
  tunnel: {pos: [-5.5, -11.5, 18], look: [-4.5, -13, 0], fov: 40},
  shaftC: {pos: [11.5, -8.5, 22], look: [12, -9.5, 0], fov: 40},
  hall: {pos: [17, -7.6, 9], look: [20.5, -8.1, -6], fov: 46},
  cols: {pos: [21.5, -9, 6.5], look: [21.5, -9.4, -4], fov: 50},
  pumps: {pos: [34.5, -6.4, 13], look: [34.5, -7.2, -2.5], fov: 42},
  outlet: {pos: [44, 2.4, 21], look: [44, -1.5, -3], fov: 40},
  final: {pos: [15, 10, 46], look: [15, -3.5, -4], fov: 40},
  cover: {pos: [14.2, -8.0, 5.0], look: [21, -7.8, -9], fov: 48},
};

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#8fb862', soil: '#6e5040', clay: '#c98a5c', sandstone: '#e2c08a', aquiferL: '#b8c7c2', marl: '#b8a58a', granite: '#9a98a6',
    conc: '#cfc8bc', concD: '#a9a296', concDark: '#7d776e', col: '#d9d2c4', field: '#6fae4e', line: '#f6f3ea', rice: '#9cc35a', rice2: '#c8c25a', dike: '#8a6a4e',
    jet: '#b9c0c8', jetD: '#5d6470', pumpB: '#3f7fb8', yellow: '#f2c230', waterL: '#5aa8d8', bA: '#c9c2b6', bB: '#9fa6b2', bD: '#b9c4cc', fuji: '#8d9cb8', fujiSnow: '#f4f6fa'});
  const {add, box, cyl, blob, tree, cloud, smoke, M} = K;
  const X0 = -44, X1 = 56, Z0 = -34;
  const holes = [
    {x0: -25.4, x1: -22.9, y0: -2.7, y1: -1.1},              // водослив → шахта A
    ...SH.map((c) => ({x0: c - SR, x1: c + SR, y0: SB, y1: ST})),
    {x0: X0, x1: HX0, y0: TY - TR, y1: TY + TR},            // тоннель
    {x0: HX0, x1: HX1, y0: HY0, y1: HY1},                   // зал
    {x0: PX0, x1: PX1, y0: PY0, y1: PY1},                   // насосная
    {x0: PX1, x1: PX1 + 1.2, y0: -5, y1: ST},               // напорная труба
    {x0: PX1 + 1.2, x1: 42.4, y0: -1.7, y1: -0.45},         // выпуск
  ];
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, holes);
  ground(K, S, 'grass', X0, X1, Z0);
  hills(K, 'hillMid', -33.5, -70, (x, z) => S(x, -34) - 0.3 + 5 * sm((-z - 34) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -66, -150, (x, z) => 2 + 9 * sm((-z - 66) / 50) * (0.55 + 0.45 * Math.sin(x * 0.045 + 2.5)) + 1.4 * vnoise(x * 0.08, 3, z * 0.08), 5);
  // Фудзи вдали (слева) и Токио у горизонта (справа)
  add(new THREE.ConeGeometry(34, 26, 14, 1, true), 'fuji', -70, 12, -175, {cast: false, recv: false});
  add(new THREE.ConeGeometry(10.6, 8.2, 14, 1, true), 'fujiSnow', -70, 21.2, -174.6, {cast: false, recv: false});
  { const r = rnd(77); for (let i = 0; i < 22; i++) { const x = 30 + i * 3.4 + r() * 1.5, h = 4 + r() * 10 + (i === 9 ? 18 : 0); box(2 + r() * 1.5, h, 2 + r() * 1.5, ['bA', 'bB', 'bD'][i % 3], x, 8 + h / 2, -128 - r() * 10, {cast: false, recv: false}); } }

  const back = (role) => M(role, {side: THREE.BackSide});
  const dark = new THREE.MeshBasicMaterial({color: '#3d3430'});
  // шахты: задняя полуцилиндрическая стенка, дно, крышка с будкой
  SH.forEach((c, i) => {
    const h = ST - SB;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(SR, SR, h, 16, 1, true, Math.PI / 2, Math.PI), back('concD')); w.position.set(c, SB + h / 2, 0); scene.add(w);
    const f = new THREE.Mesh(new THREE.CircleGeometry(SR, 16, 0, Math.PI), M('concDark')); f.rotation.x = -Math.PI / 2; f.position.set(c, SB + 0.02, 0); scene.add(f);
    // пояса-кольца на стенке
    for (let y = SB + 3; y < ST - 1; y += 3.5) { const g = new THREE.Mesh(new THREE.CylinderGeometry(SR - 0.06, SR - 0.06, 0.18, 16, 1, true, Math.PI / 2, Math.PI), back('concDark')); g.position.set(c, y, 0); scene.add(g); }
    box(2 * SR + 0.8, 0.7, SR + 0.6, 'conc', c, ST + 0.35, -(SR + 0.6) / 2 - 0.08, {r: 0.04});
    box(3.2, 2.0, 2.4, 'wall', c, ST + 0.73 + 1.0, -2.4, {r: 0.05}); box(3.5, 0.18, 2.7, 'roof', c, ST + 2.8, -2.4, {r: 0.04});
    box(1.0, 1.3, 0.08, 'glassDark', c - 0.6, ST + 1.5, -1.16, {r: 0.02, cast: false});
  });
  // тоннель: полуцилиндры между шахтами
  for (const [a, b] of [[X0, SH[0] - SR + 0.05], [SH[0] + SR - 0.05, SH[1] - SR + 0.05], [SH[1] + SR - 0.05, SH[2] - SR + 0.05], [SH[2] + SR - 0.05, HX0]]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(TR, TR, b - a, 14, 1, true, Math.PI / 2, Math.PI), back('concD')); m.rotation.z = Math.PI / 2; m.position.set((a + b) / 2, TY, 0); scene.add(m);
  }
  // водослив и выпуск — коробочные ходы
  const duct = (x0, x1, y0, y1, d) => { const g = new THREE.Group(); scene.add(g);
    box(x1 - x0, 0.1, d, 'concDark', (x0 + x1) / 2, y0 + 0.05, -d / 2 - 0.08, {parent: g, cast: false}); box(x1 - x0, y1 - y0, 0.1, 'concD', (x0 + x1) / 2, (y0 + y1) / 2, -d - 0.08, {parent: g, cast: false});
    box(x1 - x0, 0.1, d, 'concD', (x0 + x1) / 2, y1 - 0.05, -d / 2 - 0.08, {parent: g, cast: false}); };
  duct(-25.4, -22.9, -2.7, -1.1, 2.4); duct(PX1 + 1.2, 42.4, -1.7, -0.45, 2.0);
  // гребень водослива
  box(0.5, 1.0, 2.3, 'conc', -25.2, -2.2, -1.3, {r: 0.03});

  // ── зал-«собор»
  box(HX1 - HX0, 0.2, -HZ - 0.1, 'concD', (HX0 + HX1) / 2, HY0 - 0.1, HZ / 2 - 0.05, {cast: false});
  box(HX1 - HX0, 0.2, -HZ - 0.1, 'concDark', (HX0 + HX1) / 2, HY1 + 0.1, HZ / 2 - 0.05, {cast: false});
  box(HX1 - HX0, HY1 - HY0, 0.2, 'conc', (HX0 + HX1) / 2, (HY0 + HY1) / 2, HZ - 0.1, {cast: false});
  box(0.2, HY1 - HY0, -HZ - 0.1, 'conc', HX1 - 0.1, (HY0 + HY1) / 2, HZ / 2 - 0.05, {cast: false});
  // стенка со стороны шахты C — с тёмным проёмом
  box(0.2, HY1 - HY0, -HZ - 3.4, 'conc', HX0 + 0.1, (HY0 + HY1) / 2, HZ + (-HZ - 3.4) / 2, {cast: false});
  box(0.2, 1.0, 3.3, 'conc', HX0 + 0.1, HY1 - 0.5, -1.75, {cast: false});
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, HY1 - HY0 - 1.0), dark); m.rotation.y = Math.PI / 2; m.position.set(HX0 + 0.22, HY0 + (HY1 - HY0 - 1.0) / 2, -1.7); scene.add(m); }
  const COLX = [], COLZ = [-1.9, -4.7, -7.5, -10.3];
  for (let i = 0; i < 7; i++) COLX.push(HX0 + 2.6 + i * 2.95);
  const colH = HY1 - HY0 - 0.02;
  for (const z of COLZ) for (const x of COLX) {
    box(0.55, colH, 1.6, 'col', x, (HY0 + HY1) / 2, z, {r: 0.05});
    box(0.75, 0.18, 1.8, 'concD', x, HY1 - 0.09 - 0.02, z, {r: 0.03, cast: false});
  }
  // лампы под потолком
  for (const z of [-3.3, -6.1, -8.9]) for (let i = 0; i < 6; i++) box(0.45, 0.06, 0.18, 'lamp', COLX[i] + 1.47, HY1 - 0.06, z, {r: 0.02, cast: false, mat: {emissive: 1, ei: 1.3}});

  // ── насосная: 4 турбины (воздухозаборник с лопатками смотрит на зрителя) + синие насосы
  box(PX1 - PX0, 0.2, 8.9, 'concD', (PX0 + PX1) / 2, PY0 - 0.1, -4.55, {cast: false});
  box(PX1 - PX0, PY1 - PY0, 0.2, 'conc', (PX0 + PX1) / 2, (PY0 + PY1) / 2, -9.1, {cast: false});
  box(PX1 - PX0, 0.2, 8.9, 'concDark', (PX0 + PX1) / 2, PY1 + 0.1, -4.55, {cast: false});
  box(0.2, PY1 - PY0, 8.9, 'conc', PX1 - 0.1, (PY0 + PY1) / 2, -4.55, {cast: false});
  box(0.2, PY1 - PY0, 8.9, 'conc', PX0 + 0.1, (PY0 + PY1) / 2, -4.55, {cast: false});
  const fans = [];
  [[31.3, -2.6], [33.45, -2.6], [35.6, -2.6], [37.75, -2.6]].forEach(([x, z], i) => {
    cyl(0.85, 0.85, 2.2, 'pumpB', x, PY0 + 1.13, z - 0.6, {seg: 14});
    const g = new THREE.Group(); g.position.set(x, PY0 + 3.7, z); scene.add(g);
    cyl(0.95, 0.75, 2.6, 'jet', 0, 0, -0.1, {parent: g, seg: 16, rot: [Math.PI / 2, 0, 0], open: true});
    cyl(0.62, 0.45, 2.7, 'jetD', 0, 0, -0.15, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]});
    const fan = new THREE.Group(); fan.position.z = 1.12; g.add(fan);
    add(new THREE.ConeGeometry(0.26, 0.5, 12), 'metal', 0, 0, 0.12, {parent: fan, rot: [Math.PI / 2, 0, 0], cast: false});
    for (let k = 0; k < 12; k++) { const b = box(0.13, 0.78, 0.04, 'jetD', 0, 0, 0, {parent: fan, r: 0.01, cast: false}); b.geometry = b.geometry.clone(); b.geometry.translate(0, 0.45, 0); b.rotation.set(0, 0.5, k * Math.PI / 6); }
    fans.push(fan);
    box(0.5, 1.6, 0.5, 'concD', x, PY0 + 2.6, z - 0.6, {r: 0.04});
  });
  // напорная труба и выпуск
  cyl(0.45, 0.45, 4.8, 'pumpB', PX1 + 0.6, -2.6, -0.9, {seg: 12});
  // здание насосной на поверхности, выхлопные трубы турбин
  { const y = S(34.5, -4.5); box(9.5, 4.2, 5.5, 'wall', 34.5, y + 2.1, -5.2, {r: 0.05}); box(9.9, 0.25, 5.9, 'roof', 34.5, y + 4.3, -5.2, {r: 0.04});
    for (let i = 0; i < 4; i++) box(1.2, 1.2, 0.08, 'glassDark', 31.3 + i * 2.15, y + 2.6, -2.42, {r: 0.02, cast: false});
    for (let i = 0; i < 4; i++) cyl(0.32, 0.36, 2.2, 'metal', 31.3 + i * 2.15, y + 5.4, -6.4, {seg: 10}); }
  const stackSmoke = [0, 1, 2, 3].map((i) => smoke(31.3 + i * 2.15, S(34.5, -4.5) + 6.6, -6.4, 5, 0.7));

  // ── поверхность: футбольное поле над залом, рисовые поля, дома, деревья
  { const y = 0.2; box(16, 0.3, 10.4, 'field', 20, y, -6.6, {r: 0.02, cast: false});
    const L = (w, d, x, z) => box(w, 0.06, d, 'line', x, y + 0.17, z, {r: 0.01, cast: false});
    L(16 - 0.6, 0.18, 20, -1.7); L(16 - 0.6, 0.18, 20, -11.5); L(0.18, 9.8, 12.3, -6.6); L(0.18, 9.8, 27.7, -6.6); L(0.18, 9.8, 20, -6.6);
    for (const x of [12.45, 27.55]) { box(0.12, 0.9, 0.12, 'line', x, y + 0.6, -5.6, {cast: false}); box(0.12, 0.9, 0.12, 'line', x, y + 0.6, -7.6, {cast: false}); box(0.12, 0.12, 2.12, 'line', x, y + 1.05, -6.6, {cast: false}); } }
  { const r = rnd(31);
    const free = (x, z) => !((x > 10 && x < 30 && z > -13) || (x > 27 && x < 42 && z > -10) || SH.some((c) => Math.abs(x - c) < 4.5 && z > -5) || (x > -30 && x < -23.5) || (x > 40));
    for (let gx = -42; gx < 40; gx += 4.4) for (let gz = -2; gz > -30; gz -= 3.6) {
      const x = gx + 2.2, z = gz - 1.8; if (!free(x, z) || r() < 0.12) continue;
      box(4.0, 0.3, 3.2, r() < 0.5 ? 'rice' : 'rice2', x, S(x, z) + 0.18, z, {r: 0.03, cast: false});
    } }
  for (const [x, z, w] of [[-36, -6, 4.2], [-13.5, -24, 4.6], [-1, -7, 4.4], [24, -18, 4.6], [-31, -19, 4.4], [8, -21, 4.2]]) { const g = new THREE.Group(); g.position.set(0, S(x, z) + 0.05, 0); scene.add(g); house(K, x, z - 1.5, z + 1.5, {parent: g, w}); }
  for (const [x, z] of [[-33, -2.6], [-14.5, -3.2], [-1.5, -3], [10.5, -14], [29, -13], [-40, -12], [3, -15], [16, -15], [-22, -13], [40.5, -13], [55, -14]]) tree(x, S(x, z) - 0.05, z, 1.5, 0.7, Math.round(x * 7 + 99));
  const clouds = [cloud(sky, -8, 16, -26, 1.8, 51), cloud(sky, 12, 22, -34, 2.1, 52), cloud(sky, 26, 13, -20, 1.2, 53), cloud(sky, -18, 20, -40, 2.4, 54), cloud(sky, 38, 30, -38, 2.0, 55)];

  // ── вода
  const W = (op, ro) => { const m = mat0(op); return (g) => { const me = new THREE.Mesh(g, m); me.renderOrder = ro; scene.add(me); return me; }; };
  function mat0(op) { const m = new THREE.MeshStandardMaterial({color: '#4f9fd8', roughness: 0.35, flatShading: false, transparent: true, opacity: op, depthWrite: false}); m.emissive = new THREE.Color('#2a6fa8'); m.emissiveIntensity = 0.25; return m; }
  const unit = () => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0.5, 0.5, -0.5); return g; };
  const vol = (x0, x1, z1, op = 0.78, ro = 6) => { const m = W(op, ro)(unit()); m.position.set(x0, 0, -0.02); m.scale.set(x1 - x0, 0.01, z1 - 0.02); return m; };
  const river = vol(-29.6, -24.4, 34, 0.82);
  const edo = vol(42.2, 54, 34, 0.82);
  const weirW = vol(-25.3, -23.0, 2.3, 0.8, 7);
  const shW = SH.map((c) => vol(c - SR + 0.02, c + SR - 0.02, 2 * SR, 0.72));
  const tunW = vol(X0, HX0, 2 * TR, 0.8, 7);
  const hallW = vol(HX0 + 0.2, HX1 - 0.2, -HZ - 0.15, 0.62, 6);
  const outW = vol(PX1 + 1.2, 42.6, 1.9, 0.82, 7);
  // водопад в шахте A и пена
  const fallM = mat0(0.85); const fall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fallM); fall.renderOrder = 8; scene.add(fall);
  const foamM = new THREE.MeshBasicMaterial({color: '#f4f8fb', transparent: true, opacity: 0.9, depthWrite: false});
  const foam = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), foamM); m.renderOrder = 9; scene.add(m); foam.push(m); }
  // белые штрихи течения в тоннеле и выпуске
  const strM = new THREE.MeshBasicMaterial({color: '#e8f4fb', transparent: true, opacity: 0.85, depthWrite: false});
  const streaks = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.02), strM); m.renderOrder = 9; scene.add(m); streaks.push(m); }
  // струи насосов в Эдо
  const jets = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), foamM); m.renderOrder = 9; scene.add(m); jets.push(m); }
  // стрелки: грунтовая вода давит снизу (синие), вес колонн вниз (жёлтые)
  const arrows = [];
  { const sh = new THREE.Shape(); sh.moveTo(-0.22, 0); sh.lineTo(0.22, 0); sh.lineTo(0.22, 0.7); sh.lineTo(0.5, 0.7); sh.lineTo(0, 1.3); sh.lineTo(-0.5, 0.7); sh.lineTo(-0.22, 0.7); sh.closePath(); const g = new THREE.ShapeGeometry(sh);
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#3f8fe0', transparent: true, opacity: 0, depthWrite: false})); m.position.set(13 + i * 4.6, -12.8, 0.06); m.renderOrder = 8; scene.add(m); arrows.push(m); }
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#f2a23a', transparent: true, opacity: 0, depthWrite: false})); m.rotation.z = Math.PI; m.position.set(COLX[1 + i * 2], -6.4, 0.06); m.renderOrder = 8; scene.add(m); arrows.push(m); } }
  // дождь
  const rainM = new THREE.MeshBasicMaterial({color: '#c6d6e8', transparent: true, opacity: 0.6, depthWrite: false});
  const rain = []; { const r = rnd(41); const g = new THREE.BoxGeometry(0.04, 0.6, 0.04); for (let i = 0; i < 260; i++) { const m = new THREE.Mesh(g, rainM); m.userData.p = [lerp(-34, 50, r()), r(), lerp(-1.5, -16, r())]; m.rotation.z = 0.15; m.renderOrder = 9; scene.add(m); rain.push(m); } }

  const setV = (m, y0, y1) => { const h = y1 - y0; m.visible = h > 0.03; m.position.y = y0; m.scale.y = Math.max(0.01, h); };
  // q: riv 0..1 — уровень речки (паводок); fall 0..1 — вода идёт в шахту A; flow 0..1 — фронт воды в тоннеле; fill 0..1 — зал заполнен;
  //    pump 0..1 — турбины и насосы; push 0..1 — стрелки сил; rain 0..1; t — секунды
  const animate = (q) => {
    const t = q.t ?? 0, riv = q.riv ?? 0, fl = q.fall ?? 0, fw = q.flow ?? 0, fill = q.fill ?? 0, pu = q.pump ?? 0, ps = q.push ?? 0, wg = q.wgt ?? 0, rn = q.rain ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.18 + 0.05 * i) * (1 + 2 * rn); });
    const rl = lerp(-1.55, -0.55, sm(riv)); setV(river, -1.95, rl);
    const ov = sm((riv - 0.55) / 0.45) * fl; setV(weirW, -2.65, -2.65 + 1.0 * ov);
    // фронт воды в тоннеле
    const xf = lerp(SH[0] - SR, HX0, sm(fw));
    const tl = fw > 0.001 ? TY + 0.75 : TY - TR;
    setV(tunW, TY - TR + 0.05, tl); tunW.scale.x = Math.max(0.01, xf - X0); tunW.visible = fw > 0.005 || fill > 0.005;
    // шахты: A — по мере потока, B и C — когда фронт дошёл, C поднимается с залом
    const lvA = SB + 0.05 + (TY + 0.75 - SB) * sm(fl * 2 + fw * 2), lvB = SB + 0.05 + (TY + 0.75 - SB) * sm((xf - (SH[1] - SR)) / (2 * SR)), lvC0 = SB + 0.05 + (TY + 0.75 - SB) * sm((xf - (SH[2] - SR)) / (2 * SR));
    const hl = lerp(HY0 + 0.02, HY1 - 0.9, sm(fill));
    setV(shW[0], SB + 0.05, Math.max(SB + 0.05, fl > 0.01 || fw > 0.01 ? lvA : SB + 0.05));
    setV(shW[1], SB + 0.05, fw > 0.01 ? lvB : SB + 0.05);
    setV(shW[2], SB + 0.05, Math.max(fw > 0.01 ? lvC0 : SB + 0.05, fill > 0.01 ? Math.max(hl, TY + 0.75) : SB));
    setV(hallW, HY0 + 0.02, hl); hallW.visible = fill > 0.005;
    // водопад
    const fon = ov > 0.02; fall.visible = fon; const fy0 = -2.65, fy1 = Math.max(lvA, SB + 0.3); fall.scale.set(1.1 * ov + 0.01, fy0 - fy1, 1); fall.position.set(-22.3, (fy0 + fy1) / 2, -0.7);
    foam.forEach((m, i) => { const u = ((t * 0.7 + i / foam.length) % 1); m.visible = fon; m.position.set(-22.3 + Math.sin(i * 2.3) * 1.1 * u, fy1 + 0.15 + u * 0.5, -0.9 - (i % 3) * 0.4); m.scale.setScalar((0.4 + u) * ov); m.material.opacity = 0.9; });
    // штрихи: в тоннеле до фронта
    streaks.forEach((m, i) => { const u = ((t * 0.18 + i / streaks.length) % 1); const x = lerp(-40, HX0 - 0.5, u); const y = TY - 0.8 + ((i * 7) % 5) * 0.32; m.visible = fw > 0.01 && x < xf - 0.6 && x > X0 + 1 && !SH.some((c) => Math.abs(x - c) < SR + 0.3); m.position.set(x, y, -0.06); });
    // насосы
    fans.forEach((f) => { f.rotation.z = -t * 9 * sm(pu); });
    stackSmoke.forEach((fn, i) => fn(t + i * 0.7, sm(pu)));
    setV(outW, -1.65, -1.65 + 1.0 * sm(pu)); outW.visible = pu > 0.02;
    jets.forEach((m, i) => { const u = ((t * 0.9 + i / jets.length) % 1); m.visible = pu > 0.05; m.position.set(42.4 + u * 3.6, -0.9 + 1.3 * Math.sin(Math.PI * u) * 0.6 - u * 0.4, -0.6 - (i % 4) * 0.5); m.scale.setScalar((0.6 + u * 1.1) * sm(pu)); });
    setV(edo, -2.55, -1.25 + 0.25 * sm(pu));
    // стрелки
    arrows.forEach((m, i) => { const up = i < 4, k = up ? ps : wg; const u = ((t * 0.45 + i * 0.27) % 1); m.material.opacity = 0.85 * sm(k) * Math.sin(Math.PI * u); m.visible = k > 0.02;
      if (up) m.position.y = -13.2 + u * 1.6; else m.position.y = -6.6 - u * 1.2 + 1.3; });
    // дождь — только над землёй
    rain.forEach((m, i) => { const [x, ph, z] = m.userData.p, y = 10 - (((ph * 10 + t * 9) % 10 + 10) % 10); m.position.set(x + (10 - y) * 0.15, y, z); m.visible = i / rain.length < rn && y > S(x, z) + 0.3; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
