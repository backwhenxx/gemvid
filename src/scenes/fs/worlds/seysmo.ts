// @ts-nocheck
// Мир «Как устроена сейсмоизоляция» (05.12), основа — paternoster.ts. Терминал аэропорта (Сабиха Гёкчен, Стамбул)
// стоит на маятниковых опорах: внизу вогнутая чаша (в фундаменте), сверху колонна с ползуном.
// Срез z=0 проходит через передний ряд опор (они разрезаны пополам — виден профиль чаши).
// Землетрясение: двигается вся «земля» (группа earth: слои, фундамент, чаши, улица, соседний дом, деревья),
// здание (группа bld) почти стоит. q.quake 0..1 — сила толчков, q.off — остаточный сдвиг здания (м), q.hl — подсветка опор.
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
export function S(x, z) { return 0; }
const LAYERS = ['soil', 'clay', 'rock', 'deep'];
const BND = [(x) => 0, (x) => -0.9 - 0.15 * Math.sin(x * 0.17), (x) => -7.5 + 0.6 * Math.sin(x * 0.07), (x) => -14 + 0.8 * Math.sin(x * 0.05), () => -45];
const HW = 31.6, WI = 32.25, WO = 32.75; // полуширина плиты здания, стена рва внутр./наруж.
const YR = -4.7, YP = -3.6, RD = 1.0, RB = 2.2, H0 = 0.08, HR = 0.32, HG = 0.34, PH = 0.26; // фундамент, верх тумбы, чаша, зазор до плиты
const YC = YP + HG + 0.22; // низ колонны (верх опорной плиты)
const XS = [-27, -21, -15, -9, -3, 3, 9, 15, 21, 27], ZS = [0, -6, -12];
const GH = 14; // высота фасада
export const shake = (t, quake) => 0.3 * quake * (0.75 * Math.sin(t * 6.9) + 0.25 * Math.sin(t * 14.3 + 1.3));
export const T = {
  bld: [10, 9, 0.3], wall: [24, 6, 0.3], roof: [0, GH + 1.6, -20], under: [21, -2, 0], iso: [27, YP + 0.2, 0], dish: [27.75, YP + 0.25, 0.05],
  slider: [27, YP + 0.2, 0.05], col: [27, -1.6, 0.05], moat: [(HW + WI) / 2, -0.6, 0], home: [47.5, 12, -0.8], ground: [40, -2.5, 0], found: [24, YR - 0.2, 0],
  tower: [62, 34, -40], city: [0, 20, -120],
};
export const CAMS = {
  hook: {pos: [36, 7, 60], look: [36, 5, -4], fov: 40},
  hook2: {pos: [34, 6, 50], look: [34, 4.5, -4], fov: 40},
  wide: {pos: [55, 58, 95], look: [2, 2, -18], fov: 40},
  wide2: {pos: [40, 46, 80], look: [6, 1, -14], fov: 40},
  under: {pos: [26.5, -1.6, 21], look: [26.5, -2.6, -3], fov: 40},
  under2: {pos: [25.5, -2.0, 17], look: [25.5, -2.8, -3], fov: 40},
  macro: {pos: [27, -2.6, 5.4], look: [27, -3.15, 0], fov: 40},
  macro2: {pos: [27.2, -2.75, 4.6], look: [27.1, -3.2, 0], fov: 40},
  moat: {pos: [33.6, 1.2, 9.5], look: [32.4, -1.4, -1.5], fov: 40},
  end: {pos: [60, 62, 110], look: [0, 4, -18], fov: 40},
  cover: {pos: [33, 3, 34], look: [30, 1.5, -4], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {soil: '#7a5a40', clay: '#c08a5c', rock: '#8a8f9e', deep: '#6f6878', pave: '#c9c2b4', asphalt: '#5f6168', concreteC: '#bdb7ac', raftC: '#a9a397',
    steel: '#8d97a3', steelCut: '#c8d0d8', slideC: '#d89a3a', plate: '#6f7a86', glassT: '#7fa6bf', mull: '#e9e4da', roofC: '#efe9dd', roofS: '#9fb7c6', capC: '#d6d0c4',
    brickR: '#b06a4c', trim: '#efe6d6', bldA: '#d9c7a8', bldB: '#c4ccd2', bldC: '#e0cfb0', bldD: '#b98a6a', towerC: '#e6e1d6', taxi: '#f2c230', blue: '#4f74a8', red: '#b84a3a', ironC: '#3a3d44', planeC: '#f2f2f0'});
  const {add, box, cyl, blob, tree, cloud} = K;
  const earth = new THREE.Group(); scene.add(earth);
  const bld = new THREE.Group(); scene.add(bld);
  const n0 = scene.children.length;

  // ── земля: срез с котлованом, мостовая, фундаментная плита, стены рва, тумбы
  cutFace(K, LAYERS, (k, x) => BND[k](x), -95, 95, [{x0: -WO, x1: WO, y0: YR - 0.6, y1: 0.01}], 0, 0.5);
  for (const [x0, x1, z0, z1] of [[-95, -WO, 0, -100], [WO, 95, 0, -100], [-WO, WO, -46, -100]]) { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); K.add(g, 'pave', 0, 0, 0, {cast: false}); }
  { const r = rnd(5); for (let i = 0; i < 40; i++) { const x = lerp(-90, 90, r()), y = lerp(-13, -1.6, r()), rr = 0.25 + r() * 0.5; if (Math.abs(x) < WO + 1.2) continue; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }
  box(2 * WO, 0.6, 46, 'raftC', 0, YR - 0.3, -23, {r: 0.02});
  for (const s of [-1, 1]) box(WO - WI, -YR + 0.05, 46, 'concreteC', s * (WI + WO) / 2, YR / 2 + 0.02, -23, {r: 0.02});
  box(2 * WI, -YR, 0.5, 'concreteC', 0, YR / 2, -45.75, {r: 0.02});
  // ров сверху закрыт решёткой с щелью: просто тёмная полоса-отбойник у стены
  for (const s of [-1, 1]) box(0.5, 0.18, 46, 'ironC', s * (WI + 0.25), 0.1, -23, {r: 0.02, cast: false});
  // подъездная дорога сбоку от терминала (x 34..40) и разметка
  box(6, 0.06, 90, 'asphalt', 37, 0.03, -46, {r: 0.01, cast: false}); for (let z = -3; z > -88; z -= 4) box(0.18, 0.03, 1.8, 'white', 37, 0.075, z, {cast: false});
  // ── тумбы и чаши (вогнутые, радиус кривизны RB)
  const prof = [[0.001, 0], [RD, 0], [RD, HR], [RD - 0.06, HR]];
  for (let i = 8; i >= 0; i--) { const r = (RD - 0.06) * i / 8; prof.push([Math.max(0.001, r), H0 + r * r / (2 * RB)]); }
  const dishG = (half) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20, half ? Math.PI / 2 : 0, half ? Math.PI : Math.PI * 2);
  const dishCap = () => { const sh = new THREE.Shape(); sh.moveTo(-RD, 0); sh.lineTo(RD, 0); sh.lineTo(RD, HR); sh.lineTo(RD - 0.06, HR);
    for (let i = 16; i >= -16; i--) { const r = (RD - 0.06) * i / 16; sh.lineTo(r, H0 + r * r / (2 * RB)); } sh.lineTo(-RD + 0.06, HR); sh.lineTo(-RD, HR); sh.lineTo(-RD, 0); return new THREE.ShapeGeometry(sh); };
  const dishes = [], sliders = [];
  for (const z of ZS) for (const x of XS) {
    const half = z === 0;
    box(2.4, YP - YR, half ? 1.2 : 2.4, 'concreteC', x, (YP + YR) / 2, half ? -0.6 : z, {r: 0.03});
    dishes.push(add(dishG(half), 'steel', x, YP, z, {mat: {}}));
    if (half) add(dishCap(), 'steelCut', x, YP, 0.004, {cast: false});
  }
  // ── кусты/деревья, фонари, машины, соседний дом (обычный, качается), башня
  for (const [x, z, s] of [[57, -3, 31], [-38, -3, 32], [62, -16, 33], [-50, -4, 34], [72, -4, 35], [-64, -6, 36], [45, -30, 37], [-46, -32, 38], [-40, -20, 39]]) tree(x, 0, z, 2.2, 0.8, s);
  for (let z = -16; z >= -76; z -= 15) { cyl(0.09, 0.12, 6, 'ironC', 40.6, 3, z, {seg: 6}); box(1.2, 0.18, 0.35, 'ironC', 40.1, 6.0, z, {r: 0.03, rot: [0, Math.PI / 2, 0]}); }
  const car = (x, z, role, ry) => { const c = new THREE.Group(); c.position.set(x, 0.16, z); c.rotation.y = ry; earth.add(c); box(4.2, 1.1, 1.9, role, 0, 0.8, 0, {parent: c, r: 0.2}); box(2.3, 0.8, 1.75, 'glassDark', -0.2, 1.65, 0, {parent: c, r: 0.15}); for (const dx of [-1.35, 1.35]) for (const dz of [-0.9, 0.9]) cyl(0.42, 0.42, 0.3, 'dark', dx, 0.42, dz, {parent: c, rot: [Math.PI / 2, 0, 0], seg: 10}); };
  car(35.6, -20, 'taxi', Math.PI / 2); car(35.6, -27, 'taxi', Math.PI / 2); car(38.4, -34, 'blue', -Math.PI / 2); car(35.6, -44, 'red', Math.PI / 2); car(38.4, -52, 'taxi', -Math.PI / 2);
  const home = new THREE.Group(); home.position.set(47.5, 0, -7); earth.add(home);
  { const w = 12, d = 12, h = 18; box(w, h, d, 'bldD', 0, h / 2, 0, {parent: home, r: 0.05}); box(w + 0.4, 0.4, d + 0.4, 'trim', 0, h + 0.1, 0, {parent: home, r: 0.04});
    for (let f = 0; f < 5; f++) for (let c = 0; c < 4; c++) { const x = -4.5 + c * 3, y = 2 + f * 3.3; box(1.5, 1.9, 0.3, 'trim', x, y, d / 2 + 0.05, {parent: home, r: 0.02, cast: false}); box(1.2, 1.6, 0.3, 'glass', x, y, d / 2 + 0.12, {parent: home, r: 0.02, cast: false, mat: hash3(f, c, 3) > 0.4 ? {emissive: 1, win: 1, ei: 0.6} : {}}); }
    box(2.2, 2.6, 0.4, 'dark', 0, 1.3, d / 2 + 0.1, {parent: home, r: 0.03}); }
  { const tw = new THREE.Group(); tw.position.set(62, 0, -40); earth.add(tw); cyl(1.6, 2.4, 30, 'towerC', 0, 15, 0, {parent: tw, seg: 12}); cyl(4.2, 3.2, 1.0, 'towerC', 0, 30.5, 0, {parent: tw, seg: 12});
    cyl(4.0, 4.0, 3.2, 'glassT', 0, 32.6, 0, {parent: tw, seg: 12}); cyl(4.6, 4.2, 0.6, 'towerC', 0, 34.5, 0, {parent: tw, seg: 12}); cyl(0.1, 0.1, 3, 'ironC', 0, 36.2, 0, {parent: tw, seg: 6}); }
  // город на холмах
  const blk = (x, z, w, d, h, role) => { box(w, h, d, role, x, h / 2, z, {r: 0.05}); box(w + 0.3, 0.35, d + 0.3, 'trim', x, h + 0.1, z, {r: 0.04}); };
  { const r = rnd(9); let n = 0; for (let i = 0; i < 600 && n < 45; i++) { const x = lerp(-140, 140, r()), z = lerp(-60, -130, r()), w = 9 + r() * 8, d = 9 + r() * 6, h = 8 + r() * 22;
    if (Math.abs(x) < 40 && z > -60) continue; if (Math.abs(x - 62) < 12 && z > -55) continue; blk(x, z, w, d, h, ['bldA', 'bldB', 'bldC', 'bldD'][n % 4]); n++; } }
  // всё, что добавлено после n0, — земля
  scene.children.slice(n0).forEach((m) => earth.attach(m));
  hills(K, 'hillFar', -130, -230, (x, z) => 2 + 16 * sm((-z - 130) / 70) * (0.55 + 0.45 * Math.sin(x * 0.03 + 1.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 7);
  const clouds = [cloud(sky, -40, 70, -120, 6, 51), cloud(sky, 30, 78, -140, 7, 52), cloud(sky, 70, 64, -110, 5, 53), cloud(sky, -80, 72, -150, 6, 54)];
  // самолёт вдали
  const plane = new THREE.Group(); scene.add(plane);
  cyl(0.9, 0.9, 12, 'planeC', 0, 0, 0, {parent: plane, seg: 10, rot: [0, 0, Math.PI / 2]}); add(new THREE.ConeGeometry(0.9, 2.2, 10), 'planeC', 7.1, 0, 0, {parent: plane, rot: [0, 0, -Math.PI / 2]});
  add(new THREE.ConeGeometry(0.9, 3, 10), 'planeC', -7.5, 0.3, 0, {parent: plane, rot: [0, 0, Math.PI / 2]}); box(3, 0.25, 15, 'planeC', 0.5, -0.2, 0, {parent: plane, r: 0.08});
  box(1.6, 0.2, 5.5, 'planeC', -7.6, 0.4, 0, {parent: plane, r: 0.06}); box(2.0, 3.0, 0.25, 'red', -7.8, 1.8, 0, {parent: plane, r: 0.06});

  // ── здание (группа bld): колонны с опорными плитами и ползунами, плита пола, стеклянный фасад, крыша
  const add2 = (o) => Object.assign({parent: bld}, o);
  for (const z of ZS) for (const x of XS) {
    const half = z === 0;
    box(1.9, 0.2, half ? 0.95 : 1.9, 'plate', x, YP + HG + 0.1, half ? -0.475 : z, add2({r: 0.02}));
    box(1.0, -0.6 - YC, half ? 0.5 : 1.0, 'concreteC', x, (YC - 0.6) / 2, half ? -0.25 : z, add2({r: 0.02}));
    const sg = new THREE.Group(); sg.position.set(x, YP + HG, z); bld.add(sg);
    const sl = add(new THREE.CylinderGeometry(0.34, 0.3, PH - 0.02, 16, 1, false, half ? Math.PI / 2 : 0, half ? Math.PI : Math.PI * 2), 'slideC', 0, -PH / 2, 0, {parent: sg});
    if (half) box(0.66, PH - 0.02, 0.02, 'slideC', 0, -PH / 2, 0.012, {parent: sg, r: 0.005, cast: false});
    sliders.push(sg);
  }
  box(2 * HW, 0.6, 44, 'raftC', 0, -0.3, -22, add2({r: 0.02}));
  box(2 * HW + 0.1, 0.12, 44, 'pave', 0, 0.06, -22, add2({r: 0.01, cast: false}));
  // фасад: стекло + стойки, верхняя полоса, торцы
  box(2 * HW - 1, GH - 0.4, 0.3, 'glassT', 0, GH / 2 + 0.1, -0.8, add2({r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.25}}));
  for (let x = -HW + 0.5; x <= HW - 0.4; x += 3.6) box(0.35, GH - 0.3, 0.55, 'mull', x, GH / 2 + 0.15, -0.55, add2({r: 0.03}));
  for (const y of [4.8, 9.4]) box(2 * HW - 1, 0.3, 0.5, 'mull', 0, y, -0.5, add2({r: 0.03, cast: false}));
  box(2 * HW, GH, 42, 'capC', 0, GH / 2 + 0.1, -22.2, add2({r: 0.05}));
  box(2 * HW + 5, 1.2, 48, 'roofC', 0, GH + 0.7, -22.5, add2({r: 0.1}));
  box(2 * HW + 5.2, 0.4, 0.4, 'mull', 0, GH + 0.2, 1.55, add2({r: 0.06, cast: false}));
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) box(5, 1.1, 5, 'roofS', -27 + i * 9, GH + 1.75, -40 + j * 10, add2({r: 0.15}));

  const hlM = K.M('slideC'), hlBase = hlM.color.clone(), Y = new THREE.Color('#ffd23a');
  const stM = K.M('steel'), stBase = stM.color.clone(), Y2 = new THREE.Color('#e8c25a');
  const pl0 = new THREE.Vector3(-260, 62, -180);
  const animate = (q) => {
    const t = q.t, qk = q.quake ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    plane.position.set(pl0.x + t * 9, pl0.y + t * 0.6, pl0.z);
    const ex = shake(t, qk);
    const bx = 0.05 * qk * Math.sin(t * 1.9) + (q.off ?? 0);
    const d = bx - ex, lift = d * d / (2 * RB);
    earth.position.x = ex;
    home.rotation.z = -0.012 * qk * Math.sin(t * 6.9 - 0.6);
    bld.position.set(bx, lift, 0);
    sliders.forEach((g) => { g.rotation.z = Math.asin(Math.max(-0.4, Math.min(0.4, -d / RB))); });
    hlM.color.copy(hlBase).lerp(Y, sm(q.hl ?? 0));
    stM.color.copy(stBase).lerp(Y2, 0.5 * sm(q.hld ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
