// @ts-nocheck
// Мир «Как устроен патерностер» (05.12), основа — lift.ts. Дом в Нью-Йорке, срез z=0 по середине фасада.
// Две шахты рядом: слева кабины едут вверх, справа вниз. Кабины без дверей висят на двух цепях-петлях,
// прикреплённых в разных точках (верх-лево и низ-право), поэтому кабина всегда стоит ровно и наверху
// просто переезжает вбок. Наверху — машинное отделение с колёсами-звёздочками, внизу — приямок с нижними колёсами.
// Красная кабина (№0) везёт цветок и чемодан — по ним видно, что она не переворачивается.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 1.0;
export function S(x, z) { return 0; }
const LAYERS = ['soil', 'clay', 'rock', 'deep'];
const BND = [(x) => 0, (x) => -0.6 - 0.1 * Math.sin(x * 0.7), (x) => -3.4 + 0.3 * Math.sin(x * 0.3), (x) => -6.5 + 0.4 * Math.sin(x * 0.2), () => -30];
const FL = 3.2, G0 = 0.4, NF = 6, ROOF = G0 + NF * FL; // 19.6
const R = 0.65, YB = -1.6, YT = ROOF + 0.6, H = YT - YB; // петля кабин
const L = 2 * H + 2 * Math.PI * R, NC = 16, P = L / NC, V = 0.4; // длина петли, кабин, шаг, м/с
const ZC = -1.0, CH = 2.2; // центр кабины по z, высота точки верхней цепи
const Z1 = -1.74, Z2 = -1.96, OX = 0.3; // цепь верхняя (смещена влево), цепь нижняя (вправо)
export const path = (s) => {
  s = ((s % L) + L) % L;
  if (s < H) return [-R, YB + s, 0];
  s -= H; if (s < Math.PI * R) { const a = Math.PI - s / R; return [R * Math.cos(a), YT + R * Math.sin(a), 0]; }
  s -= Math.PI * R; if (s < H) return [R, YT - s, 0];
  s -= H; const a = -s / R; return [R * Math.cos(a), YB + R * Math.sin(a), 0];
};
export const T = {
  up: [-R, 9.6, -0.7], dn: [R, 9.0, -0.7], cab: [-R, 8.4, -0.9], last: [-1.0, G0 + 5 * FL + 0.05, -0.2], wheel: [-OX, YT + CH + R, Z1], wheelB: [OX, YB - R + 0.1, Z2],
  chain: [-R - OX, 13.0, Z1], arc: [0, YT + CH + R + 0.2, -1.0], roof: [0, ROOF + 0.6, -0.2], landing: [-1.0, G0 + 2 * FL + 0.05, -0.2],
  motor: [1.75, ROOF + 1.4, -2.0], pit: [0, -2.5, -1.0], city: [-14, 26, -10], plant: [0, YT + 1.0, -1.2],
};
export const CAMS = {
  hook: {pos: [0.9, 8.1, 5.8], look: [0, 7.9, -1.0], fov: 40},
  hook2: {pos: [0.6, 8.6, 4.9], look: [0, 8.3, -1.0], fov: 40},
  floor: {pos: [1.4, 10.4, 9.5], look: [0, 9.8, -1.0], fov: 40},
  wide: {pos: [3.2, 11.2, 38], look: [0, 11, -1.0], fov: 40},
  mid: {pos: [2.0, 16.6, 13], look: [0, 17.6, -1.0], fov: 40},
  top: {pos: [1.3, 22.2, 7.2], look: [0, 21.6, -1.2], fov: 40},
  top2: {pos: [0.7, 22.0, 4.6], look: [0, 21.7, -1.0], fov: 40},
  top3: {pos: [0.9, 20.4, 5.4], look: [0.4, 19.9, -1.0], fov: 40},
  pit: {pos: [1.1, 0.2, 6.2], look: [0, -1.3, -1.0], fov: 40},
  street: {pos: [7, 6, 44], look: [0, 13, -3], fov: 40},
  end: {pos: [7, 14, 54], look: [0, 12, -2], fov: 40},
  cover: {pos: [1.5, 11.0, 13.5], look: [0, 10.4, -1.0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {soil: '#6e4e3a', clay: '#b9805a', rock: '#7f8597', deep: '#6d6775', pave: '#bdb6aa', asphalt: '#66686e', brickR: '#a65a43', brickB: '#c98e62', brickC: '#d7b48a', trim: '#efe6d6',
    concreteC: '#b9b3a8', shaftC: '#e8dfcc', plasterC: '#d9cdb4', cabC: '#9a6a3c', cabIn: '#e7cf9c', cabF: '#4a3a2e', cabR: '#b8463a', brass: '#c9a24a', ironC: '#2f3238', chainC: '#54595f', sheaveC: '#6f7884', motorC: '#5f8a76',
    leafC: '#4f8f4a', potC: '#b8643e', caseC: '#3f5f8a', taxi: '#f2c230', tankW: '#8a5a3a', tankH: '#3a3d44', bldA: '#c9b49a', bldB: '#b8c2cc', bldC: '#d9c7a8', bldD: '#a8735e'});
  const {add, box, cyl, blob, tree, cloud} = K;
  // земля: срез с приямком и мостовая
  cutFace(K, LAYERS, (k, x) => BND[k](x), -90, 90, [{x0: -2.2, x1: 2.2, y0: -3.0, y1: 0.01}], 0, 0.5);
  for (const [x0, x1, z0] of [[-90, -8, 0], [8, 90, 0], [-8, 8, -14.2]]) { const g = new THREE.PlaneGeometry(x1 - x0, 90 + z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 - 90) / 2); K.add(g, 'pave', 0, 0, 0, {cast: false}); }
  { const r = rnd(3); for (let i = 0; i < 30; i++) { const x = lerp(-80, 80, r()), y = lerp(-7, -1.0, r()), rr = 0.2 + r() * 0.35; if (Math.abs(x) < 4) continue; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  // приямок
  box(4.6, 0.3, 2.9, 'concreteC', 0, -2.95, -1.25, {r: 0.02}); box(4.6, 3.2, 0.25, 'concreteC', 0, -1.4, -2.8, {r: 0.02});
  for (const s of [-1, 1]) box(0.3, 3.2, 2.9, 'concreteC', s * 2.15, -1.4, -1.25, {r: 0.02});
  for (const s of [-1, 1]) { box(4, 0.12, 90, 'asphalt', s * 11, 0.06, -45, {r: 0.02, cast: false}); for (let z = -2; z > -88; z -= 3) box(0.16, 0.03, 1.4, 'white', s * 11, 0.135, z, {cast: false}); }

  // ── дом: два кирпичных крыла, посередине срез с площадками и шахтами
  const winM = {emissive: 1, win: 1, ei: 0.75};
  const facade = (x0, x1, h, role, seed, fire) => {
    const w = x1 - x0, cx = (x0 + x1) / 2;
    box(w, h, 14, role, cx, h / 2, -7, {r: 0.04});
    box(w + 0.3, 0.5, 0.5, 'trim', cx, h - 0.1, 0.05, {r: 0.05}); box(w + 0.1, 0.25, 0.35, 'trim', cx, 3.4, 0.05, {r: 0.04});
    const cols = Math.max(1, Math.floor((w - 0.8) / 1.6));
    for (let f = 0; f * FL + G0 + 2.6 < h - 0.6; f++) for (let c = 0; c < cols; c++) {
      const x = x0 + (w - (cols - 1) * 1.6) / 2 + c * 1.6, y = G0 + f * FL + 1.6;
      if (f === 0) { box(1.3, 2.2, 0.3, 'glass', x, G0 + 1.3, 0, {r: 0.02, cast: false, mat: winM}); continue; }
      box(1.15, 1.75, 0.24, 'trim', x, y, 0.0, {r: 0.02, cast: false}); box(0.9, 1.5, 0.3, 'glass', x, y, 0.0, {r: 0.02, cast: false, mat: hash3(seed, f, c) > 0.35 ? winM : {}});
      box(1.3, 0.14, 0.42, 'trim', x, y - 0.95, 0.05, {r: 0.02, cast: false});
    }
    if (fire) for (let f = 1; f * FL + G0 + 2 < h; f++) {
      const y = G0 + f * FL; box(w - 1.0, 0.1, 1.1, 'ironC', cx, y, 0.6, {r: 0.01});
      box(w - 1.0, 0.07, 0.07, 'ironC', cx, y + 0.95, 1.12, {r: 0.01}); for (const dx of [-1, 1]) box(0.07, 0.95, 0.07, 'ironC', cx + dx * (w - 1.04) / 2, y + 0.48, 1.12, {r: 0.01});
      if (f > 1) { const LL = Math.hypot(FL, w - 2.2), m = box(LL, 0.1, 0.5, 'ironC', cx, y - FL / 2, 0.42, {r: 0.01}); m.rotation.z = (f % 2 ? 1 : -1) * Math.atan2(FL, w - 2.2); }
    }
  };
  facade(-8, -2.2, ROOF, 'brickR', 1, false); facade(2.2, 8, ROOF, 'brickR', 2, true);
  box(4.4, ROOF, 11.6, 'brickR', 0, ROOF / 2, -8.4, {r: 0.04});
  // стены вокруг шахт (штукатурка), задняя стена
  for (const s of [-1, 1]) box(0.75, ROOF + 2.7, 2.3, 'plasterC', s * 1.825, (ROOF - 2.7) / 2, -1.45, {r: 0.01});
  box(2.95, ROOF + 2.7, 0.18, 'shaftC', 0, (ROOF - 2.7) / 2, -2.5, {r: 0.01});
  // площадки этажей, перемычки над проёмами, стойка между шахтами
  for (let f = 0; f < NF; f++) {
    const y = G0 + f * FL;
    box(4.4, 0.3, 0.36, 'concreteC', 0, y - 0.15, -0.18, {r: 0.01, cast: false});
    box(4.36, 0.05, 0.34, 'cabF', 0, y + 0.02, -0.18, {r: 0.005, cast: false});
    box(3.0, 0.55, 0.12, 'plasterC', 0, y + 2.62, -0.3, {r: 0.01});
    box(0.12, 2.36, 0.12, 'plasterC', 0, y + 1.2, -0.3, {r: 0.01});
    box(0.5, 0.26, 0.04, 'white', 0, y + 2.62, -0.215, {r: 0.01, cast: false}); // табличка этажа
    box(0.14, 0.08, 0.06, 'glass', -1.25, y + 2.2, -0.25, {cast: false, mat: winM}); // лампочки у проёмов
    box(0.14, 0.08, 0.06, 'glass', 1.25, y + 2.2, -0.25, {cast: false, mat: winM});
  }
  // крыша с проёмом над шахтами
  box(6.9, 0.5, 14.4, 'trim', -4.85, ROOF + 0.25, -7, {r: 0.04}); box(6.9, 0.5, 14.4, 'trim', 4.85, ROOF + 0.25, -7, {r: 0.04});
  box(2.8, 0.5, 11.9, 'trim', 0, ROOF + 0.25, -8.25, {r: 0.04});
  // машинное отделение (открыто спереди)
  for (const s of [-1, 1]) box(0.25, 4.6, 2.9, 'brickC', s * 2.6, ROOF + 2.8, -1.35, {r: 0.02});
  box(5.45, 4.6, 0.25, 'brickC', 0, ROOF + 2.8, -2.9, {r: 0.02}); box(5.9, 0.3, 3.2, 'trim', 0, ROOF + 5.25, -1.35, {r: 0.03});
  box(0.4, 0.06, 0.25, 'glass', 0, ROOF + 5.07, -1.6, {cast: false, mat: winM});
  box(0.9, 0.08, 0.06, 'trim', -1.6, ROOF + 4.0, -2.75, {r: 0.01}); box(0.8, 1.0, 0.06, 'glass', -1.6, ROOF + 3.45, -2.76, {cast: false}); box(0.9, 0.08, 0.1, 'trim', -1.6, ROOF + 2.9, -2.73, {r: 0.01});
  box(0.6, 1.5, 0.35, 'sheaveC', -2.1, ROOF + 1.25, -2.55, {r: 0.03}); box(0.08, 0.08, 0.04, 'glass', -2.0, ROOF + 1.75, -2.36, {cast: false, mat: winM});
  box(0.9, 0.7, 0.6, 'motorC', 1.75, ROOF + 0.85, -2.2, {r: 0.06}); cyl(0.3, 0.3, 0.7, 'motorC', 1.75, ROOF + 1.25, -2.2, {seg: 14, rot: [Math.PI / 2, 0, 0]});
  { const ax = -OX, ay = YT + CH, mx = 1.75, my = ROOF + 1.25, LL = Math.hypot(ax - mx, ay - my), m = box(LL, 0.08, 0.06, 'cabF', (ax + mx) / 2, (ay + my) / 2, -2.6, {r: 0.01}); m.rotation.z = Math.atan2(ay - my, ax - mx); }
  // бак для воды на крыше
  const waterTank = (x, y, z, s) => { for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.16 * s, 2.0 * s, 0.16 * s, 'ironC', x + dx * 1.0 * s, y + 1.0 * s, z + dz * 1.0 * s, {r: 0.01});
    box(2.6 * s, 0.14 * s, 2.6 * s, 'ironC', x, y + 2.05 * s, z, {r: 0.01}); cyl(1.4 * s, 1.45 * s, 3.0 * s, 'tankW', x, y + 3.6 * s, z, {seg: 14});
    for (let k = 0; k < 4; k++) cyl(1.47 * s, 1.47 * s, 0.08 * s, 'tankH', x, y + (2.4 + k * 0.8) * s, z, {seg: 14, cast: false});
    add(new THREE.ConeGeometry(1.6 * s, 1.2 * s, 14), 'tankW', x, y + 5.7 * s, z, {}); };
  waterTank(5, ROOF + 0.5, -7, 1);

  // ── соседи и город до горизонта
  const blk = (x, z, w, d, h, role, seed) => { box(w, h, d, role, x, h / 2, z, {r: 0.05}); box(w + 0.3, 0.35, d + 0.3, 'trim', x, h + 0.1, z, {r: 0.04});
    const fl = Math.floor((h - 1.2) / FL), cols = Math.max(1, Math.floor((w - 0.6) / 1.6));
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) if (hash3(seed, f, c) > 0.15) box(0.95, 1.5, 0.3, 'glass', x - (cols - 1) * 0.8 + c * 1.6, 1.8 + f * FL, z + d / 2, {r: 0.02, cast: false, mat: hash3(seed, c, f) > 0.4 ? winM : {}}); };
  blk(-21.5, -7, 15, 14, 22.6, 'bldD', 11); blk(21.5, -7, 15, 14, 19.4, 'brickB', 12);
  waterTank(-18, 22.8, -8, 0.85); waterTank(24, 19.6, -9, 0.8);
  blk(-38, -7, 16, 14, 35, 'bldB', 13); blk(38, -7, 16, 14, 28, 'bldC', 14);
  { const r = rnd(21); let n = 0; for (let i = 0; i < 900 && n < 70; i++) {
    const x = lerp(-110, 110, r()), z = lerp(-24, -110, r()), w = 9 + r() * 8, d = 9 + r() * 6, h = 18 + r() * (z < -60 ? 90 : 45);
    if (Math.abs(Math.abs(x) - 11) < 2.2 + w / 2) continue;
    blk(x, z, w, d, h, ['bldA', 'bldB', 'bldC', 'bldD', 'brickB'][n % 5], 40 + n); if (h < 40 && r() > 0.5) waterTank(x + w * 0.2, h + 0.2, z, 0.8); n++; } }
  hills(K, 'hillFar', -110, -200, (x, z) => 2 + 10 * sm((-z - 110) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  const car = (x, z, role, ry) => { const c = new THREE.Group(); c.position.set(x, 0.12, z); c.rotation.y = ry; scene.add(c); box(2.0, 0.6, 1.0, role, 0, 0.45, 0, {parent: c, r: 0.12}); box(1.1, 0.45, 0.92, 'glassDark', -0.1, 0.95, 0, {parent: c, r: 0.08}); if (role === 'taxi') box(0.4, 0.15, 0.2, 'white', -0.1, 1.25, 0, {parent: c, r: 0.04}); for (const dx of [-0.65, 0.65]) for (const dz of [-0.5, 0.5]) cyl(0.25, 0.25, 0.16, 'dark', dx, 0.25, dz, {parent: c, rot: [Math.PI / 2, 0, 0], seg: 10}); };
  car(9.7, -4.5, 'taxi', Math.PI / 2); car(9.7, -10, 'taxi', Math.PI / 2); car(12.3, -7.5, 'blue', -Math.PI / 2); car(-9.7, -6, 'taxi', Math.PI / 2); car(-12.3, -13, 'red', -Math.PI / 2); car(-9.7, -18, 'taxi', Math.PI / 2);
  for (const [x, z, s] of [[8.6, -3.2, 21], [-8.6, -3.4, 22], [8.6, -15, 23], [-8.6, -12, 24], [13.6, -3.4, 25], [-13.6, -4, 26]]) tree(x, 0, z, 1.6, 0.5, s);
  for (const x of [-8.8, 8.8]) { cyl(0.07, 0.09, 4.2, 'ironC', x, 2.1, -1.0, {seg: 6}); box(0.5, 0.25, 0.3, 'ironC', x, 4.3, -1.0, {r: 0.03}); }

  // ── колёса-звёздочки (верх и низ, для каждой цепи)
  const wheel = (x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    cyl(R + 0.04, R + 0.04, 0.08, 'sheaveC', 0, 0, 0, {parent: g, seg: 16, rot: [Math.PI / 2, 0, 0]});
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, m = box(0.12, 0.16, 0.07, 'sheaveC', Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), 0, {parent: g, r: 0.01, cast: false}); m.rotation.z = a; }
    for (let i = 0; i < 3; i++) { const m = box(R * 1.8, 0.1, 0.06, 'ironC', 0, 0, 0.06, {parent: g, r: 0.01, cast: false}); m.rotation.z = i * Math.PI / 3; }
    cyl(0.1, 0.1, Math.abs(-2.9 - z) + 0.1, 'ironC', 0, 0, (-2.9 - z) / 2, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]});
    return g; };
  const wheels = [wheel(-OX, YT + CH, Z1), wheel(OX, YT, Z2), wheel(-OX, YB + CH, Z1), wheel(OX, YB, Z2)];

  // ── цепи: звенья вдоль двух петель (InstancedMesh)
  const NL = 210, linkG = new THREE.BoxGeometry(0.2, 0.09, 0.07);
  const chains = [[-OX, CH, Z1], [OX, 0, Z2]].map(([dx, dy, z]) => { const m = new THREE.InstancedMesh(linkG, K.M('chainC'), NL); m.userData = {dx, dy, z}; m.frustumCulled = false; scene.add(m); return m; });
  const dummy = new THREE.Object3D();

  // ── кабины
  const cabs = [];
  for (let i = 0; i < NC; i++) {
    const g = new THREE.Group(); scene.add(g); const red = i === 0, outer = red ? 'cabR' : 'cabC';
    box(1.0, 0.08, 1.16, 'cabF', 0, 0.04, ZC, {parent: g, r: 0.01});
    for (const s of [-1, 1]) box(0.05, 2.22, 1.2, outer, s * 0.475, 1.13, ZC, {parent: g, r: 0.01});
    box(0.9, 2.2, 0.05, 'cabIn', 0, 1.12, ZC - 0.57, {parent: g, cast: false});
    box(1.0, 0.1, 1.16, outer, 0, 2.27, ZC, {parent: g, r: 0.01});
    box(1.0, 0.12, 0.08, outer, 0, 2.16, ZC + 0.58, {parent: g, r: 0.01});
    box(0.28, 0.04, 0.2, 'glass', 0, 2.19, ZC, {parent: g, cast: false, mat: winM});
    for (const s of [-1, 1]) box(0.04, 0.7, 0.04, 'brass', s * 0.41, 1.25, ZC + 0.42, {parent: g, r: 0.01, cast: false});
    box(1.0, 0.32, 0.03, 'cabF', 0, -0.14, ZC + 0.56, {parent: g, cast: false}); // фартук
    box(0.12, 0.12, 0.2, 'ironC', -OX, CH, Z1 + 0.04, {parent: g, r: 0.01}); // крепление к верхней цепи
    box(0.12, 0.12, 0.42, 'ironC', OX, 0.04, Z2 + 0.15, {parent: g, r: 0.01}); // к нижней цепи
    if (red) { cyl(0.13, 0.1, 0.26, 'potC', 0.22, 0.21, ZC - 0.3, {parent: g, seg: 10}); cyl(0.02, 0.02, 0.3, 'leafC', 0.22, 0.45, ZC - 0.3, {parent: g, seg: 5});
      g.add(add(blob(0.27, 7, 0.25, 1.0, 1.25, 1.0, 0.5), 'leafC', 0.22, 0.78, ZC - 0.3, {}));
      box(0.42, 0.52, 0.18, 'caseC', -0.2, 0.34, ZC - 0.38, {parent: g, r: 0.04}); box(0.16, 0.05, 0.04, 'cabF', -0.2, 0.63, ZC - 0.38, {parent: g, r: 0.01}); }
    cabs.push(g);
  }

  const clouds = [cloud(sky, -30, 60, -90, 4.5, 51), cloud(sky, 20, 66, -100, 5, 52), cloud(sky, 50, 56, -80, 3.5, 53), cloud(sky, -60, 64, -110, 5, 54)];
  const chM = K.M('chainC'), chBase = chM.color.clone(), Y = new THREE.Color('#ffd23a');
  // q: ph — положение красной кабины на петле в момент t=0 (м), hlC 0..1 — подсветка цепей
  const animate = (q) => {
    const t = q.t, run = (q.ph ?? 0) + V * t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    cabs.forEach((g, i) => { const p = path(run - i * P); g.position.set(p[0], p[1], 0); });
    for (const m of chains) { const {dx, dy, z} = m.userData;
      for (let k = 0; k < NL; k++) { const s = V * t + k * L / NL, a = path(s), b = path(s + 0.05);
        dummy.position.set(a[0] + dx, a[1] + dy, z); dummy.rotation.set(0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); }
      m.instanceMatrix.needsUpdate = true; }
    wheels.forEach((w) => (w.rotation.z = -V * t / R));
    chM.color.copy(chBase).lerp(Y, sm(q.hlC ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
