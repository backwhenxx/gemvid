// @ts-nocheck
// Мир «Как устроен гидравлический таран» (05.12, ШТА?!): летняя долина утром (1 ед. = 1 м). Структура — как snegpushka.ts.
// Слева на склоне пруд, от него под землёй (срез z=0) идёт питающая труба вниз к тарану в ложбине (x=0).
// Таран в разрезе: корпус, ударный клапан (справа, сбрасывает воду), нагнетательный клапан, воздушный колпак.
// Тонкая труба от колпака идёт вверх по холму к дому с бочкой (x≈30, +11 м). Ручей уносит сброшенную воду. Воздушный шар — пасхалка.
// q: t, cut (0 крышка на месте → 1 разрез), ph (фаза цикла 0..1; нет — авто), rate (циклов в секунду), flow (точки в питающей трубе),
//    up (вода в тонкой трубе), balloon (0..1 подъём шара), spurt (множитель струи сброса).
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise, house, fence} from '../kit';

export const NEAR = 0.3;
const PX = -24, PZ = -9, PRAD = 6.5;
function S0(x, z) {
  const left = 4.2 * sm((-x - 5) / 14), right = 11 * sm((x - 7) / 20);
  const back = 3 * sm((-z - 25) / 30) * (0.6 + 0.4 * Math.sin(x * 0.08));
  const creek = z < -0.8 ? -0.55 * (1 - sm(Math.abs(x - 2.4 - 0.5 * Math.sin(z * 0.15)) / 1.4)) * sm((-z - 0.8) / 1.2) : 0;
  return left + right + back + creek + 0.12 * vnoise(x * 0.2, 1, z * 0.2) - 0.012 * Math.max(0, -z) * (1 - sm(Math.abs(x - 2.4) / 6));
}
const PL0 = S0(PX, PZ);
export function S(x, z) {
  const d = Math.hypot(x - PX, z - PZ), w = 1 - sm((d - PRAD) / 4);
  return lerp(S0(x, z), PL0, w) - 1.6 * (1 - sm((d - PRAD + 1.5) / 2));
}
const PL = PL0 - 0.35; // уровень пруда
const GY = 0.32, RY = GY + 0.42, BR = 0.3; // верх плиты, ось корпуса, радиус корпуса
const BX0 = -1.25, BX1 = 0.95, WX = 0.6, DX = -0.25, CR = 0.42, CY0 = RY + 0.5, CH = 1.5; // корпус, ударный клапан, нагнетательный, колпак
const P0 = -19, PR = 0.2; // питающая труба
const yP = (x) => S0(x, 0) - 1.0;
const HXh = 31, HZh = -8, HY = S(HXh, HZh); // дом
const TK = [27.5, S(27.5, -5.2), -5.2]; // бочка у дома
const COL = {soil: '#7a5a48', clay: '#c98e62', sand: '#e3c28a', rock: '#8a8fa6', pipeC: '#5f6670', pipeIn: '#3f86c8', body: '#6b7380', bodyIn: '#4a525e',
  valve: '#d0542f', valve2: '#2f9a6a', cham: '#7d8694', air: '#eef5fb', wtr: '#4d9ee6', pad: '#c9c3b6', thin: '#3c4450', balA: '#e8b23a', balB: '#c8483a',
  basket: '#8a5a32', tank: '#9a6440', grate: '#4a4f58'};
const LB = [0, 0.5, 1.5, 3.2, 30];
const LAYERS = ['soil', 'clay', 'sand', 'rock'];
const BAL0 = [18, 3, -78], BAL1 = [14, 23, -62];
export const T = {
  ram: [0, RY + 0.25, -0.1], waste: [WX, RY + 0.62, 0], deliv: [DX, CY0 - 0.05, 0], cham: [DX, CY0 + CH * 0.75, 0], air: [DX, CY0 + CH * 0.8, 0.02],
  drive: [-9, yP(-9) + 0.2, 0.05], pond: [PX + 3, PL, PZ + 3], body: [-0.5, RY, 0.02], house: [HXh, HY + 4.5, HZh], tank: [TK[0], TK[1] + 1.2, TK[2]],
  thin: [10, S(10, -3.6) + 0.15, -3.6], creek: [2.4, S0(2.4, -8) + 0.05, -8], balloon: [BAL1[0], BAL1[1] + 1, BAL1[2]], water: [DX, CY0 + 0.4, 0.02],
};
export const CAMS = {
  hook: {pos: [-2.4, 2.1, 5.6], look: [-0.1, 1.35, -0.3], fov: 40},
  over: {pos: [-3, 5, 16], look: [4, 2.5, -4], fov: 40},
  hook2: {pos: [-1.6, 1.85, 4.8], look: [0, 1.25, -0.3], fov: 40},
  pipe: {pos: [-6, 3.5, 11], look: [-11, 0.6, -3], fov: 40},
  low: {pos: [1.0, 3.4, 8.5], look: [1.4, 0.9, -5], fov: 40},
  ram: {pos: [-0.15, 1.55, 5.6], look: [-0.15, 1.3, 0], fov: 40},
  pond: {pos: [-12, 9, 14], look: [-18, 2.6, -6], fov: 40},
  drive: {pos: [-8, 1.4, 9.5], look: [-7, -0.3, 0], fov: 40},
  waste: {pos: [1.3, 1.35, 3.0], look: [0.45, 0.95, 0], fov: 40},
  hit: {pos: [-1.2, 1.5, 4.6], look: [-0.6, 0.95, 0], fov: 40},
  cham: {pos: [-0.3, 2.0, 4.2], look: [-0.25, 1.7, 0], fov: 40},
  up: {pos: [18, 15, 5], look: [29, 10.5, -8], fov: 40},
  house: {pos: [22, HY + 4.2, 9], look: [29, HY + 2, -6], fov: 40},
  cycle: {pos: [0.6, 1.9, 5.2], look: [0, 1.3, 0], fov: 40},
  sky: {pos: [-1.2, 1.5, 6.5], look: [3, 7.5, -30], fov: 40},
  wide: {pos: [2, 5, 24], look: [6, 3, -6], fov: 40},
  end: {pos: [-1.4, 2.0, 5.8], look: [0.1, 1.2, -0.2], fov: 40},
  cover: {pos: [-2.4, 2.1, 5.2], look: [0.2, 1.3, -0.3], fov: 40},
};

function halfCyl(r, L, n = 16, back = true, open = true) { return new THREE.CylinderGeometry(r, r, L, n, 1, open, back ? Math.PI / 2 : -Math.PI / 2, Math.PI); }
function halfDome(r, back = true) { return new THREE.SphereGeometry(r, 16, 6, back ? Math.PI : 0, Math.PI, 0, Math.PI / 2); }

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 420; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, tree, pipe} = K;

  // ── разрез: дыры под питающую трубу
  const holes = [];
  for (let x = P0 - 0.3; x < -1.9; x += 0.1) { const yc = x < -3 ? yP(x + 0.05) : lerp(yP(-3), RY, (x + 0.05 + 3) / (3 + BX0)); holes.push({x0: x, x1: x + 0.1, y0: yc - PR + 0.02, y1: yc + PR - 0.02}); }
  holes.push({x0: P0 - PR + 0.02, x1: P0 + PR - 0.02, y0: yP(P0), y1: S0(P0, 0) + 2});
  cutFace(K, LAYERS, (k, x) => S(x, 0) - LB[k] + (k ? 0.1 * Math.sin(x * 0.5 + k * 1.7) : 0), -70, 70, holes, 0, 0.1);
  ground(K, S, 'grass', -70, 70, -70, 0.9);
  hills(K, 'hillMid', -69.5, -110, (x, z) => S0(x, -70) + 10 * sm((-z - 70) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 2 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -108, -200, (x, z) => S0(x, -70) + 12 + 24 * sm((-z - 108) / 60) * (0.5 + 0.5 * Math.sin(x * 0.035 + 2.5)) + 4 * vnoise(x * 0.05, 3, z * 0.05), 6);
  { const r = rnd(4); for (let i = 0; i < 45; i++) { const x = lerp(-65, 65, r()), y = S0(x, 0) - lerp(1.2, 5, r()); if (x > P0 - 1.5 && x < 1.5 && Math.abs(y - yP(x)) < 0.8) continue; add(blob(0.1 + r() * 0.18, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false}); } }

  // ── питающая труба (задняя половина в срезе) + стояк у пруда
  const pipeInM = new THREE.MeshStandardMaterial({color: COL.pipeIn, roughness: 0.6, flatShading: true, side: THREE.BackSide});
  const seg = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    const o = add(halfCyl(PR, L + 0.02), 'pipeC', (A.x + B.x) / 2, (A.y + B.y) / 2, 0, {cast: false, mat: {side: THREE.DoubleSide}}); o.quaternion.copy(q);
    const i = add(halfCyl(PR - 0.035, L + 0.02), 'pipeIn', (A.x + B.x) / 2, (A.y + B.y) / 2, 0, {cast: false, material: pipeInM}); i.quaternion.copy(q); };
  const DP = [[P0, S0(P0, 0) + 0.02, 0]]; for (let x = P0; x < -3 - 1e-6; x += 0.5) DP.push([x, yP(x), 0]); DP.push([-3, yP(-3), 0], [BX0, RY, 0]);
  for (let i = 0; i < DP.length - 1; i++) seg(DP[i], DP[i + 1]);
  pipe([[P0, S0(P0, 0) - 0.02, 0], [P0, S(P0, -1.4) + 0.22, -1.4], [-21.2, PL - 0.2, -3.4]], 0.16, 'pipeC', {bend: 0.4});
  box(0.7, 0.5, 0.7, 'grate', -21.3, PL - 0.15, -3.6, {r: 0.04}); // водозабор с решёткой
  // пруд + камыш + мостки
  const water = add(new THREE.CircleGeometry(PRAD + 0.3, 40), 'water', PX, PL, PZ, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); water.renderOrder = 3;
  { const r = rnd(8); for (let i = 0; i < 30; i++) { const a = r() * Math.PI * 2, d = PRAD + 0.2 + r() * 0.8, x = PX + d * Math.cos(a), z = PZ + d * Math.sin(a); if (z > -4.5 && x > -23) continue;
    for (let j = 0; j < 3; j++) cyl(0.025, 0.035, 0.9 + r() * 0.6, 'leafDark', x + (r() - 0.5) * 0.4, S(x, z) + 0.45, z + (r() - 0.5) * 0.4, {seg: 5, rot: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]}); } }
  box(1.0, 0.1, 3.2, 'wood', PX - 3.5, PL + 0.35, PZ + 5.2, {r: 0.02, rot: [0, 0.5, 0]});
  for (const [dx, dz] of [[-0.4, -1.3], [0.4, -1.3], [-0.4, 1.3], [0.4, 1.3]]) { const c = Math.cos(0.5), s = Math.sin(0.5); cyl(0.06, 0.06, 1.2, 'woodDark', PX - 3.5 + dx * c + dz * s, PL - 0.2, PZ + 5.2 - dx * s + dz * c, {seg: 6}); }

  // ── плита, каменная обкладка ямы
  box(3.4, GY - 0.02, 1.8, 'pad', -0.15, (GY - 0.02) / 2, -0.9, {r: 0.04});
  for (const [x, z, w, d] of [[-0.15, -1.95, 3.6, 0.3], [1.7, -1.0, 0.3, 2.0]]) box(w, 0.55, d, 'stone', x, 0.27, z, {r: 0.08});
  box(0.5, 0.06, 1.2, 'pad', 1.95, GY - 0.12, -1.25, {r: 0.02, rot: [0, 0, -0.25]}); // лоток в ручей
  // опоры корпуса
  for (const x of [-0.85, 0.55]) box(0.22, RY - BR - GY + 0.02, 0.5, 'bodyIn', x, GY + (RY - BR - GY) / 2, -0.15, {r: 0.02});

  // ── таран: задние половины (в разрезе), передние — в группе lid
  const lid = new THREE.Group(); scene.add(lid);
  const hc = (r, L, x, y, rotZ, back, role, side, parent) => add(halfCyl(r, L, 20, back), role, x, y, 0, {parent, rot: [0, 0, rotZ], mat: {smooth: true, side}});
  for (const [back, parent] of [[true, scene], [false, lid]]) {
    hc(BR, BX1 - BX0, (BX0 + BX1) / 2, RY, -Math.PI / 2, back, 'body', THREE.FrontSide, parent); hc(BR - 0.04, BX1 - BX0, (BX0 + BX1) / 2, RY, -Math.PI / 2, back, 'bodyIn', THREE.BackSide, parent);
    hc(0.17, 0.42, WX, RY + 0.42, 0, back, 'body', THREE.FrontSide, parent); hc(0.14, 0.42, WX, RY + 0.42, 0, back, 'bodyIn', THREE.BackSide, parent); // горло ударного клапана
    hc(0.15, 0.3, DX, RY + 0.36, 0, back, 'body', THREE.FrontSide, parent); hc(0.12, 0.3, DX, RY + 0.36, 0, back, 'bodyIn', THREE.BackSide, parent); // горло к колпаку
    hc(CR, CH, DX, CY0 + CH / 2, 0, back, 'cham', THREE.FrontSide, parent); hc(CR - 0.04, CH, DX, CY0 + CH / 2, 0, back, 'bodyIn', THREE.BackSide, parent);
    add(halfDome(CR, back), 'cham', DX, CY0 + CH, 0, {parent, mat: {smooth: true}}); add(halfDome(CR - 0.04, back), 'bodyIn', DX, CY0 + CH, 0, {parent, mat: {smooth: true, side: THREE.BackSide}});
    // фланцы
    for (const [x, y, r, rz] of [[BX0 + 0.03, RY, BR + 0.06, -Math.PI / 2], [BX1 - 0.03, RY, BR + 0.06, -Math.PI / 2], [WX, RY + 0.62, 0.22, 0], [DX, CY0, CR + 0.05, 0]])
      add(new THREE.CylinderGeometry(r, r, 0.07, 20, 1, false, back ? Math.PI / 2 : -Math.PI / 2, Math.PI), 'thin', x, y, 0, {parent, rot: [0, 0, rz]});
  }
  // днище колпака и торцы корпуса (полудиски)
  // вода в разрезе: корпус и колпак (плоскость среза), воздух над водой
  const wplane = (w, h, x, y, role, o = {}) => { const m = add(new THREE.PlaneGeometry(w, h), role, x, y, 0.012, {cast: false, recv: false, mat: Object.assign({smooth: true}, o)}); return m; };
  const wBody = new THREE.MeshStandardMaterial({color: COL.wtr, roughness: 0.5, transparent: true, opacity: 0.92});
  const bodyW = add(new THREE.PlaneGeometry(BX1 - BX0 - 0.08, 2 * (BR - 0.05)), 'wtr', (BX0 + BX1) / 2, RY, 0.012, {cast: false, recv: false, material: wBody}); bodyW.renderOrder = 4;
  const neckW = add(new THREE.PlaneGeometry(0.24, 0.42), 'wtr', WX, RY + 0.4, 0.012, {cast: false, recv: false, material: wBody}); neckW.renderOrder = 4;
  const neck2W = add(new THREE.PlaneGeometry(0.22, 0.3), 'wtr', DX, RY + 0.36, 0.012, {cast: false, recv: false, material: wBody}); neck2W.renderOrder = 4;
  const airP = wplane(2 * (CR - 0.06), CH, DX, CY0 + CH / 2, 'air'); airP.renderOrder = 4; airP.position.z = 0.01;
  const airD = add(new THREE.CircleGeometry(CR - 0.06, 16, 0, Math.PI), 'air', DX, CY0 + CH - 0.001, 0.01, {cast: false, recv: false, mat: {smooth: true}}); airD.renderOrder = 4;
  const chW = new THREE.Mesh(new THREE.PlaneGeometry(2 * (CR - 0.06), 1), new THREE.MeshStandardMaterial({color: COL.wtr, roughness: 0.5})); chW.renderOrder = 5; chW.position.set(DX, CY0, 0.016); scene.add(chW);
  // пружина-штрихи воздуха (кольца), сжимаются вместе с воздухом
  const airRings = []; for (let i = 0; i < 4; i++) { const m = add(new THREE.TorusGeometry(CR - 0.12, 0.012, 4, 24, Math.PI), 'thin', DX, 0, 0.02, {cast: false, rot: [0, 0, Math.PI], mat: {smooth: true}}); m.rotation.set(-Math.PI / 2, 0, 0); airRings.push(m); }
  // клапаны: ударный (красный диск на штоке, вверху горла), нагнетательный (зелёная заслонка)
  const wv = new THREE.Group(); wv.position.set(WX, RY + 0.62, 0); scene.add(wv);
  cyl(0.15, 0.15, 0.05, 'valve', 0, 0, 0, {parent: wv, seg: 20}); cyl(0.022, 0.022, 0.5, 'metal', 0, 0.22, 0, {parent: wv, seg: 6}); cyl(0.07, 0.07, 0.05, 'valve', 0, 0.48, 0, {parent: wv, seg: 12});
  // скоба-ограничитель над клапаном
  for (const s of [-1, 1]) box(0.03, 0.5, 0.03, 'thin', WX + s * 0.2, RY + 0.9, -0.05, {r: 0.008});
  box(0.44, 0.03, 0.06, 'thin', WX, RY + 1.14, -0.05, {r: 0.008});
  const dv = new THREE.Group(); dv.position.set(DX, CY0 + 0.02, 0); scene.add(dv);
  cyl(0.16, 0.16, 0.04, 'valve2', 0, 0, 0, {parent: dv, seg: 20}); box(0.04, 0.08, 0.04, 'valve2', 0, 0.05, 0, {parent: dv, r: 0.01});
  // тонкая нагнетательная труба: из колпака назад и по холму к бочке у дома
  const UP = [[DX, CY0 + 0.15, -CR + 0.02], [DX, CY0 + 0.15, -0.8], [0.4, GY + 0.1, -2.3], [2.4, S0(2.4, -3.4) + 0.5, -3.4], [6, S(6, -3.6) + 0.08, -3.6], [14, S(14, -3.8) + 0.08, -3.8], [22, S(22, -4.6) + 0.08, -4.6], [26.6, TK[1] + 1.55, -5.0], [27.3, TK[1] + 1.55, -5.1]];
  const thin = pipe(UP, 0.08, 'thin', {bend: 0.6, n: 260}); const upCurve = thin.userData.curve;
  // мостик через ручей под трубой: две доски
  for (const dx of [-0.3, 0.3]) box(0.25, 0.06, 2.4, 'wood', 2.4 + dx, S0(1, -3.4) + 0.1, -3.4, {r: 0.02, rot: [0, Math.PI / 2, 0]});
  // ручей
  const creek = []; { const g = new THREE.PlaneGeometry(1.3, 64, 1, 64); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = -1.3 - (p.getZ(i) + 32); p.setZ(i, z); p.setX(i, p.getX(i) + 2.4 + 0.5 * Math.sin(z * 0.15)); p.setY(i, S0(2.4 + 0.5 * Math.sin(z * 0.15), z) + 0.4); }
    p.needsUpdate = true; g.computeVertexNormals(); const m = add(g, 'water', 0, 0, 0, {cast: false, mat: {water: true, opacity: 0.9, smooth: true, side: THREE.DoubleSide}}); m.renderOrder = 3; creek.push(m); }
  { const r = rnd(12); for (let i = 0; i < 26; i++) { const z = -2 - r() * 55, s = r() < 0.5 ? -1 : 1, x = 2.4 + 0.5 * Math.sin(z * 0.15) + s * (0.95 + r() * 0.3); add(blob(0.16 + r() * 0.16, 200 + i, 0.25, 1.3, 1.2, 0.6, 1), 'stone', x, S(x, z) + 0.05, z, {cast: false}); } }

  // ── дом на холме, бочка, забор, деревья
  { const g = new THREE.Group(); g.position.set(HXh, HY - 0.05, HZh); g.rotation.y = -0.35; scene.add(g); house(K, 0, -2.4, 2.4, {parent: g}); }
  cyl(0.62, 0.55, 1.2, 'tank', TK[0], TK[1] + 0.58, TK[2], {seg: 14}); for (const h of [0.2, 0.95]) add(new THREE.TorusGeometry(0.6, 0.03, 4, 18), 'thin', TK[0], TK[1] + h, TK[2], {rot: [Math.PI / 2, 0, 0], cast: false});
  add(new THREE.CircleGeometry(0.55, 16), 'water', TK[0], TK[1] + 1.12, TK[2], {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}});
  const trick = cyl(0.03, 0.03, 0.4, 'wtr', 27.45, TK[1] + 1.35, -5.12, {seg: 6, cast: false});
  fence(K, S, 24, 38, -2.5);
  { const r = rnd(9); let n = 0; for (let i = 0; i < 900 && n < 70; i++) { const x = lerp(-65, 65, r()), z = lerp(-6, -66, r());
      if (Math.abs(x - 2.4) < 3 && z > -40) continue; if (Math.hypot(x - PX, z - PZ) < 10) continue; if (x > 20 && x < 40 && z > -14) continue; if (x > -4 && x < 4 && z > -10) continue;
      if (x > -7 && x < 42 && z > -17) continue;
      tree(x, S(x, z) - 0.1, z, 2.2 + r() * 1.6, 1 + r() * 0.5, 300 + i); n++; } }
  for (const [x, z, h] of [[-12, -3.5, 2.8], [-30, -2.5, 3.0], [48, -10, 3.2]]) tree(x, S(x, z) - 0.1, z, h, 1.2, 500 + x);
  // мелочи: ведро у плиты, скамейка, кусты у тарана
  cyl(0.16, 0.12, 0.3, 'metal', -1.7, S(-1.7, -1.2) + 0.15, -1.2, {seg: 10}); add(new THREE.TorusGeometry(0.15, 0.012, 4, 14, Math.PI), 'thin', -1.7, S(-1.7, -1.2) + 0.3, -1.2, {cast: false});
  box(1.4, 0.08, 0.4, 'wood', 25.5, TK[1] + 0.45, -3.2, {r: 0.02}); for (const dx of [-0.55, 0.55]) box(0.08, 0.45, 0.35, 'woodDark', 25.5 + dx, TK[1] + 0.22, -3.2, {r: 0.02});
  const clouds = [cloud(sky, -30, 46, -120, 5, 51), cloud(sky, 25, 52, -130, 6, 52), cloud(sky, 70, 44, -110, 4, 53), cloud(sky, -70, 50, -125, 5, 54)];

  // ── воздушный шар (пасхалка Монгольфье): 8 долек двух цветов, корзина, стропы
  const bal = new THREE.Group(); scene.add(bal);
  { const prof = []; for (let i = 0; i <= 12; i++) { const a = i / 12, y = lerp(-3.2, 3.0, a), r = 3.0 * Math.sin(Math.PI * (0.12 + 0.88 * a)); prof.push(new THREE.Vector2(Math.max(0.05, r), y)); }
    for (let k = 0; k < 10; k++) add(new THREE.LatheGeometry(prof, 3, k / 10 * Math.PI * 2, Math.PI / 5), k % 2 ? 'balA' : 'balB', 0, 0, 0, {parent: bal, cast: false});
    box(0.9, 0.7, 0.9, 'basket', 0, -4.6, 0, {parent: bal, r: 0.06, cast: false});
    for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) { const A = new THREE.Vector3(x, -4.3, z), B = new THREE.Vector3(x * 2, -3.1, z * 2); const m = add(new THREE.CylinderGeometry(0.025, 0.025, A.distanceTo(B), 4), 'thin', 0, 0, 0, {parent: bal, cast: false}); m.position.copy(A.clone().add(B).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); } }

  // ── частицы: струя из ударного клапана, точки воды в питающей и в тонкой трубе
  const NS = 260, spr = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.02, 1), new THREE.MeshBasicMaterial({color: '#d6ecff'}), NS); spr.frustumCulled = false; spr.renderOrder = 7; scene.add(spr);
  const SP = []; { const r = rnd(41); for (let i = 0; i < NS; i++) SP.push({o: r(), a: r() * Math.PI * 2, v: lerp(0.8, 1.2, r()), s: lerp(0.7, 1.3, r())}); }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3();
  const dm = new THREE.MeshBasicMaterial({color: '#cfe9ff'});
  const drivePath = new THREE.CurvePath(); for (let i = 0; i < DP.length - 1; i++) drivePath.add(new THREE.LineCurve3(new THREE.Vector3(DP[i][0], DP[i][1], -0.09), new THREE.Vector3(DP[i + 1][0], DP[i + 1][1], -0.09)));
  const ND = 46, dDots = []; for (let i = 0; i < ND; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dm); d.renderOrder = 8; scene.add(d); dDots.push(d); }
  const NU = 45, uDots = []; for (let i = 0; i < NU; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), dm); scene.add(d); uDots.push(d); }
  const cBlue = new THREE.Color(COL.wtr), cPipe = new THREE.Color(COL.pipeIn), cHot = new THREE.Color('#e8742e');

  const animate = (q) => {
    const t = q.t ?? 0, cut = sm(q.cut ?? 1);
    lid.visible = cut < 0.995; const fly = Math.min(1, Math.max(0, (cut - 0.35) / 0.65)); lid.position.set(0, 1.2 * cut + 14 * fly * fly, 1.4 * cut + 2 * fly);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    // фаза цикла
    const PH = q.ph ?? t * (q.rate ?? 1), ph = (PH % 1 + 1) % 1, ncy = Math.floor(PH);
    const acc = ph < 0.55 ? sm(ph / 0.55) : 0; // скорость потока в трубе
    const shut = ph < 0.5 ? 0 : ph < 0.56 ? sm((ph - 0.5) / 0.06) : ph < 0.82 ? 1 : 1 - sm((ph - 0.82) / 0.12); // ударный клапан закрыт
    const press = ph < 0.55 ? 0 : ph < 0.58 ? sm((ph - 0.55) / 0.03) : 1 - sm((ph - 0.58) / 0.22);
    const dOpen = press > 0.25 ? sm((press - 0.25) / 0.3) : 0;
    wv.position.y = RY + 0.62 - 0.17 * (1 - shut) - 0.001;
    dv.position.y = CY0 + 0.02 + 0.13 * dOpen; dv.rotation.z = 0.35 * dOpen;
    const flash = 0.85 * sm((press - 0.2) / 0.45); pipeInM.color.copy(cPipe).lerp(cHot, flash); wBody.color.copy(cBlue).lerp(cHot, flash);
    // воздух сжимается: уровень воды в колпаке
    const lv = 0.5 + 0.2 * press;
    chW.scale.y = lv; chW.position.y = CY0 + lv / 2;
    const airTop = CY0 + CH, airH = airTop - (CY0 + lv);
    airRings.forEach((m, i) => { m.position.y = CY0 + lv + airH * (i + 1) / 5; });
    // струя сброса: пока клапан открыт
    const spurt = (1 - shut) * (0.25 + 0.75 * acc) * (q.spurt ?? 1);
    for (let i = 0; i < NS; i++) { const p = SP[i], u = ((p.o + t * 1.6 * p.v) % 1 + 1) % 1; const r = 0.12 + 0.75 * u * p.s, yy = RY + 0.64 + 0.5 * spurt * 4 * u * (1 - u) * p.v - 0.65 * u * u;
      V.set(WX + Math.cos(p.a) * r, Math.max(GY + 0.02, yy), Math.sin(p.a) * r * 0.8 - 0.2); Sc.setScalar(Math.max(0.001, sm(spurt * 3) * p.s * (1 - sm((u - 0.85) / 0.15)))); M4.compose(V, Q, Sc); spr.setMatrixAt(i, M4); }
    spr.instanceMatrix.needsUpdate = true; spr.visible = spurt > 0.01;
    // точки в питающей трубе: скорость = acc (при авто — накопление по времени)
    // путь точек — чистая функция от q (рендер идёт в нескольких вкладках): интеграл скорости по циклам
    const G = (x) => { const s = Math.min(x, 0.55) / 0.55; return 0.55 * (s * s * s - s * s * s * s / 2); };
    const dOff = 0.2 * (ncy * G(0.55) + G(ph));
    const fl = q.flow ?? 1;
    dDots.forEach((d, i) => { const u = ((i / ND + dOff) % 1 + 1) % 1; d.position.copy(drivePath.getPointAt(u)); d.visible = fl > 0.02; d.scale.setScalar(Math.max(0.01, sm(fl * 2))); });
    const up = q.up ?? 1;
    uDots.forEach((d, i) => { const u = ((i / NU + t * 0.03) % 1 + 1) % 1; d.position.copy(upCurve.getPointAt(u)); d.visible = up > 0.02 && u > 0.04; d.scale.setScalar(Math.max(0.01, sm(up * 2))); });
    trick.visible = up > 0.3; trick.scale.y = 0.6 + 0.4 * Math.sin(t * 9) ** 2;
    const b = sm(q.balloon ?? 0); bal.visible = b > 0.001; bal.position.set(lerp(BAL0[0], BAL1[0], b) + 0.3 * Math.sin(t * 0.4), lerp(BAL0[1], BAL1[1], b), lerp(BAL0[2], BAL1[2], b)); bal.rotation.y = t * 0.05;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
