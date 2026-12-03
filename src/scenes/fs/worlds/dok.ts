// @ts-nocheck
// Мир «Как устроен плавучий док» (03.12): док ПД-50 (330 м) в разрезе по диаметральной плоскости (срез z=0) и авианосец.
// 1 ед. = 8 м. Док: x −20.6…20.6, понтон высотой 1.6 (8 отсеков), дальняя стенка z −4.2…−5.4 высотой 3.2 над палубой понтона.
// Всё движение — по ГЛОБАЛЬНОМУ времени озвучки (таблицы ниже): Y — высота палубы понтона, корабль заводят буксиры,
// док всплывает и поднимает корабль на опоры; в Мурманске гаснет свет, док уходит на дно (−5.6), кран падает на палубу.
// Устройство скопировано с ledokol (корпус по шпангоутам, вода на срезе колонками, гладь вне корпуса).
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1;
const DL = 20.6, PH = 1.6, WI = 4.2, WO = 5.4, WH = 3.2, FLOOR = -5.6, NB = 8, BW = (2 * DL) / NB;
const CX = 19.8, CZ = -4.85, CL = 6; // кран на конце дальней стенки
// ── таблица времени (секунды озвучки)
const hm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
export function Yof(t) {
  if (t < 19.6) { const u = Math.max(0, t + 0.6) / 20.2; return 0.5 - 2.5 * (1 - (1 - u) * (1 - u)); } // тонет с первого кадра, к 19.6 — плавно встал
  if (t < 25.4) return -2.0;
  if (t < 30.8) return -2.0 + 2.5 * hm((t - 25.4) / 5.4);
  if (t < 45.4) return 0.5;
  return 0.5 - 4.44 * hm((t - 45.4) / 6.0);
}
const tiltOf = (t) => -0.022 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 45.4) / 6.0)));
const shipXof = (t) => -40 + 40 * hm((t - 20.7) / 4.1);
const tugOf = (t) => shipXof(t) - 21.7 - 5 * hm((t - 24.8) / 3.5);
const flowOf = (t) => (t < 19.2 ? 1 - sm((t - 18) / 1.2) : t > 25.4 && t < 30.6 ? -sm((t - 25.4) / 0.6) * (1 - sm((t - 29.6) / 1)) : t > 46.2 ? sm((t - 46.2) / 0.8) * (1 - sm((t - 50.4) / 1)) : 0);
const litOf = (t) => 1 - sm((t - 44.6) / 0.35);
const fallOf = (t) => { const u = Math.min(1, Math.max(0, (t - 52.6) / 0.9)); return u * u; };
const lenOf = (t) => hm((t - 4.7) / 2.2) * (1 - hm((t - 13.2) / 0.6));
const shipYof = (t) => { const Y = Yof(t), on = Math.abs(shipXof(t)) < 0.5; const bob = t < 44 ? 0.025 * Math.sin(t * 0.8) : 0; return Math.max(bob, on ? Y + 0.27 + 1.3 + 0.02 : -9); };

const camO = (p, l, fov = 40) => ({pos: p, look: l, fov});
export const CAMS = {
  hook: camO([27, 5.5, 15], [6, -0.6, -2.6]),
  hook2: camO([24, 5, 13], [5, -0.9, -2.6]),
  wide: camO([34, 15, 32], [-3, -0.5, -3]),
  tanks: camO([9.5, 0.9, 8.5], [3.5, -1.3, -2.6]),
  walls: camO([27, 4.2, 18], [2, 0.2, -4]),
  entry: camO([30, 9, 22], [-8, 0, -3]),
  mid: camO([4, 4.6, 22], [-8, 1.6, -3]),
  stern: camO([-14, 2.2, 10.5], [-18.5, 1.3, -1.2]),
  mur: camO([42, 20, 50], [0, 1, -12]),
  low: camO([26, 4.4, 15], [6, 3.2, -3.2]),
  sink: camO([36, 10, 30], [2, -1, -3]),
  crane: camO([27, 4.2, 12.5], [16.5, 1.4, -4.4]),
  end: camO([40, 17, 40], [0, -0.5, -6]),
  end2: camO([43, 18.5, 44], [0, -0.5, -6]),
  cover: camO([26, 6.5, 16], [3, 1.6, -2.6]),
};
const Y_ = (t) => Yof(t);
export const T = {
  dock: (t) => [11, Y_(t) - 0.2, -1.5],
  tank: (t) => [-2.7, Y_(t) - 1.3, -2.6],
  valve: (t) => [4.0, Y_(t) - 1.25, -4.4],
  wall: (t) => [8, Y_(t) + WH, -4.8],
  blocks: (t) => [5.6, Y_(t) + 0.25, -0.5],
  ship: (t) => [shipXof(t) + 4, shipYof(t) + 2.6, -2.4],
  tug: (t) => [tugOf(t), 0.5, -1.2],
  props: (t) => [-17.3, shipYof(t) - 1.1, -0.9],
  crane: (t) => [CX - 1.6, Y_(t) + WH + 2.0, CZ],
  hole: [15.6, 2.6, -4.6],
  lamp: (t) => [6, Y_(t) + WH + 1.0, -4.8],
  len: (t) => [0, Y_(t) + WH + 0.9, -3.6],
};

export function build(scene, sky) {
  const Kt = makeKit(scene, {hullR: '#a8443a', hullB: '#5f6873', deckC: '#6d7178', fdeck: '#5b6068', sec: '#4a4448', secD: '#3a363c', dockW: '#6f7f8f', dockT: '#8d8f88', rust: '#8a6a58',
    tankW: '#3f8bbd', seabed: '#6c6b60', sed: '#857f72', basalt: '#4f5260', tundra: '#8f8a66', mtn: '#8a95aa', isl: '#7d8590', jet: '#8d96a0', block: '#a7774a', crane: '#e3a73a', tugR: '#c8483a', tugB: '#2f323c'});
  const {add, box, cyl, blob, cloud, fir, M} = Kt;
  const DS = {side: THREE.DoubleSide};
  if (scene.fog) { scene.fog.near = 75; scene.fog.far = 320; }

  // ── корпус по шпангоутам (как в ledokol): полусечение от киля (z=0) к палубе (z=0)
  const hullGeo = (x0, x1, kf, df, bf, dx = 0.5) => {
    const G = [[], [], []];
    const ring = (x) => { const k = kf(x), d = Math.max(df(x), k), b = bf(x), wl = Math.min(Math.max(0, k), d), bi = Math.min(k + Math.min(0.9, 0.35 * (d - k)), wl);
      return [[x, k, 0], [x, k, -0.55 * b], [x, bi, -b], [x, wl, -b], [x, d, -b], [x, d, 0]]; };
    const seg = [0, 0, 0, 1, 1], xs = []; for (let x = x0; x < x1 - 1e-6; x += dx) xs.push(x); xs.push(x1);
    for (let i = 0; i < xs.length - 1; i++) { const A = ring(xs[i]), B = ring(xs[i + 1]); for (let j = 0; j < 5; j++) G[seg[j]].push(A[j], B[j], B[j + 1], A[j], B[j + 1], A[j + 1]); }
    { const A = ring(x0); G[1].push(A[0], A[5], A[4], A[0], A[4], A[3], A[0], A[3], A[2], A[0], A[2], A[1]); }
    const pos = [], g = new THREE.BufferGeometry(); let off = 0;
    G.forEach((tri, mi) => { tri.forEach((p) => pos.push(...p)); g.addGroup(off, tri.length, mi); off += tri.length; });
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  };
  const polyXY = (pts, holes = []) => { const sh = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
    holes.forEach((h) => { const p = new THREE.Path(); h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); sh.holes.push(p); }); return sh; };

  // ── авианосец (локально: x вдоль, y=0 — ватерлиния, z ≤ 0 — половина)
  const XS = -19.2, XB = 19.3, KEEL = -1.3, HD = 2.25;
  const keel = (x) => (x < -15 ? KEEL + (-15 - x) * 0.2 : x > 13 ? KEEL + (x - 13) * (1.3 / 6.3) : KEEL);
  const beam = (x) => (x > 6 ? 2.4 * Math.sqrt(Math.max(0.01, 1 - ((x - 6) / 13.4) ** 2)) : x < -15 ? 2.4 - (-15 - x) * 0.08 : 2.4);
  const ship = new THREE.Group(); scene.add(ship);
  { const m = new THREE.Mesh(hullGeo(XS, XB, keel, () => HD, beam), [M('hullR', DS), M('hullB', DS), M('deckC', DS)]); m.castShadow = true; m.receiveShadow = true; ship.add(m); }
  // сечение корпуса на срезе: тёмная сталь, ангар — окно внутрь
  { const pts = []; for (let x = XS; x <= XB + 1e-6; x += 0.5) pts.push([x, keel(x)]); pts.push([XB, HD], [XS, HD]);
    add(new THREE.ShapeGeometry(polyXY(pts, [[[-13, 0.5], [9, 0.5], [9, 1.9], [-13, 1.9]]])), 'sec', 0, 0, -0.02, {parent: ship, cast: false, mat: DS}); }
  box(22, 1.4, 0.1, 'wall', -2, 1.2, -2.05, {parent: ship, cast: false, r: 0.01}); // задняя стена ангара
  box(22, 0.1, 2.0, 'deckC', -2, 0.47, -1.05, {parent: ship, cast: false, r: 0.01});
  box(22, 0.1, 2.0, 'secD', -2, 1.93, -1.05, {parent: ship, cast: false, r: 0.01});
  for (const x of [-12.5, 9]) box(0.12, 1.4, 2.0, 'secD', x - (x > 0 ? -0.06 : 0.06), 1.2, -1.05, {parent: ship, cast: false, r: 0.01});
  // самолёты: силуэт — фюзеляж, крыло-треугольник, киль
  const jet = (x, y, z, ry, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); ship.add(g);
    box(1.9, 0.2, 0.26, 'jet', 0, 0.12, 0, {parent: g, r: 0.08});
    add(new THREE.ExtrudeGeometry(polyXY([[-0.55, 0], [0.35, 0], [-0.55, 0.75]]), {depth: 0.04, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, 0.1, 0), 'jet', 0, 0, 0, {parent: g});
    add(new THREE.ExtrudeGeometry(polyXY([[-0.55, 0], [0.35, 0], [-0.55, -0.75]]), {depth: 0.04, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, 0.1, 0), 'jet', 0, 0, 0, {parent: g});
    box(0.35, 0.4, 0.05, 'jet', -0.75, 0.38, 0, {parent: g, r: 0.02}); box(0.3, 0.1, 0.18, 'glassDark', 0.55, 0.25, 0, {parent: g, r: 0.04}); };
  jet(-6, 0.52, -1.0, 0, 0.8); jet(3.5, 0.52, -1.0, 0, 0.8);
  // полётная палуба со свесом над стенкой дока и трамплин
  const FD = 2.55;
  add(new THREE.ExtrudeGeometry(polyXY([[-19.3, 0], [-19.3, 3.4], [-16.5, 5.1], [16, 5.1], [17, 2.2], [17, 0]]), {depth: FD - HD, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, HD, 0), 'fdeck', 0, 0, 0, {parent: ship});
  { const pts = [[17, HD], [19.45, HD], [19.45, 3.0]]; for (let x = 19.4; x >= 17 - 1e-6; x -= 0.3) pts.push([x, FD + 0.45 * ((x - 17) / 2.45) ** 2]);
    add(new THREE.ExtrudeGeometry(polyXY(pts), {depth: 2.2, bevelEnabled: false}).translate(0, 0, -2.2), 'fdeck', 0, 0, 0, {parent: ship}); }
  for (let x = -17; x < 9; x += 1.3) box(0.6, 0.02, 0.08, 'white', x, FD + 0.012, -2.9 - (x + 17) * 0.06, {parent: ship, cast: false, r: 0.005, rot: [0, 0.06, 0]});
  box(30, 0.02, 0.07, 'jarA', -2, FD + 0.012, -0.5, {parent: ship, cast: false, r: 0.005});
  for (const [x, z, r] of [[-16, -1.4, 0.1], [-13.6, -1.6, 0.1], [-11.2, -1.4, 0.1], [-8.6, -4.0, -0.5], [10, -3.6, 0.6]]) jet(x, FD, z, r, 1.0);
  // остров (надстройка) у дальнего борта
  box(5.4, 2.2, 1.0, 'isl', 3.6, FD + 1.1, -4.4, {parent: ship, r: 0.05}); box(3.2, 1.0, 0.9, 'isl', 3.8, FD + 2.7, -4.4, {parent: ship, r: 0.05});
  for (const y of [FD + 1.6, FD + 2.85]) box(y > 4.5 ? 3.0 : 5.0, 0.22, 0.06, 'glassDark', y > 4.5 ? 3.8 : 3.6, y, -3.88, {parent: ship, cast: false, r: 0.02});
  cyl(0.12, 0.2, 2.6, 'isl', 4.2, FD + 4.4, -4.4, {parent: ship, seg: 8}); box(1.4, 0.5, 0.12, 'metal', 4.2, FD + 5.2, -4.4, {parent: ship, r: 0.04});
  box(1.0, 0.7, 0.7, 'isl', 1.6, FD + 2.55, -4.4, {parent: ship, r: 0.05}); box(0.7, 0.4, 0.6, 'red', 6.0, FD + 2.4, -4.4, {parent: ship, r: 0.05});
  // винты и рули
  const props = [];
  for (const z of [-0.8, -1.8]) { cyl(0.08, 0.08, 4, 'metal', -15.6, -1.05, z, {parent: ship, seg: 8, rot: [0, 0, Math.PI / 2]});
    const p = new THREE.Group(); p.position.set(-17.4, -1.12, z); ship.add(p); for (let k = 0; k < 3; k++) add(new THREE.BoxGeometry(0.06, 0.74, 0.2), 'jarA', 0, 0.2 * Math.cos(k * 2.09), 0.2 * Math.sin(k * 2.09), {parent: p, rot: [k * 2.09, 0, 0.3]});
    cyl(0.12, 0.12, 0.3, 'metal', 0, 0, 0, {parent: p, seg: 8, rot: [0, 0, Math.PI / 2]}); props.push(p); }
  box(0.8, 0.9, 0.08, 'hullR', -18.5, -0.55, -1.3, {parent: ship, r: 0.02});

  // ── док (локально: y=0 — палуба понтона)
  const dock = new THREE.Group(); scene.add(dock);
  const D = (geo, role, x, y, z, o = {}) => add(geo, role, x, y, z, {...o, parent: dock});
  const dbox = (w, h, d, role, x, y, z, o = {}) => box(w, h, d, role, x, y, z, {...o, parent: o.parent ?? dock});
  dbox(2 * DL, 0.15, WO, 'sec', 0, -PH + 0.075, -WO / 2, {r: 0.01}); // днище
  dbox(2 * DL, 0.15, WO, 'dockT', 0, -0.075, -WO / 2, {r: 0.01}); // палуба понтона
  dbox(2 * DL, PH, 0.15, 'sec', 0, -PH / 2, -WO + 0.075, {r: 0.01}); // дальний борт понтона
  dbox(2 * DL - 0.3, PH - 0.3, 0.06, 'rust', 0, -PH / 2, -WO + 0.19, {cast: false, r: 0.01}); // внутренняя обшивка (ржавая)
  for (let i = 0; i <= NB; i++) dbox(0.14, PH - 0.02, WO - 0.02, i === 0 || i === NB ? 'sec' : 'secD', -DL + i * BW + (i === 0 ? 0.07 : i === NB ? -0.07 : 0), -PH / 2, -WO / 2 - 0.01, {r: 0.01});
  // дальняя стенка: внутренняя грань, верх, будки, тумбы, фонари, шкала осадки
  dbox(2 * DL, WH, WO - WI, 'dockW', 0, WH / 2, -(WI + WO) / 2, {r: 0.02});
  dbox(2 * DL, 0.06, WO - WI - 0.1, 'dockT', 0, WH + 0.03, -(WI + WO) / 2, {r: 0.01, cast: false});
  dbox(2 * DL, 0.16, 0.1, 'jarA', 0, WH + 0.14, -WI - 0.08, {r: 0.02}); // поручень-полоса
  for (let y = 0.25; y < WH - 0.1; y += 0.25) dbox(y % 1 < 0.1 ? 0.45 : 0.25, 0.04, 0.05, 'white', 18.6, y, -WI + 0.02, {cast: false, r: 0.01});
  for (const y of [0.9, 2.1]) dbox(2 * DL - 1, 0.1, 0.05, 'secD', 0, y, -WI + 0.02, {cast: false, r: 0.01});
  const lampMat = {emissive: 1, ei: 1.4, win: true};
  const lampMs = [];
  for (const [x, w] of [[-13, 3.2], [1, 2.4]]) { dbox(w, 0.9, 0.8, 'white', x, WH + 0.45, -4.85, {r: 0.04}); dbox(w + 0.2, 0.1, 1.0, 'red', x, WH + 0.95, -4.85, {r: 0.02});
    for (let k = 0; k < Math.floor(w / 0.6); k++) lampMs.push(dbox(0.32, 0.26, 0.04, 'glass', x - w / 2 + 0.4 + k * 0.6, WH + 0.5, -4.43, {cast: false, r: 0.01, mat: lampMat})); }
  for (let x = -18; x <= 14; x += 4) { cyl(0.07, 0.07, 1.3, 'dark', x, WH + 0.65, -4.5, {parent: dock, seg: 6}); lampMs.push(dbox(0.4, 0.14, 0.24, 'lamp', x, WH + 1.32, -4.42, {cast: false, r: 0.03, mat: lampMat})); }
  for (let x = -19; x <= 17; x += 3) cyl(0.12, 0.14, 0.22, 'dark', x + 1.5, WH + 0.11, -5.15, {parent: dock, seg: 8});
  for (const x of [-7, 9]) { dbox(1.2, 0.6, 0.7, 'jarA', x, WH + 0.3, -5.0, {r: 0.05}); cyl(0.12, 0.12, WH - 0.2, 'pipe', x + 0.8, WH / 2, -4.15, {parent: dock, seg: 8}); }
  // опоры (кильблоки): бетонное основание + деревянная подушка
  for (let x = -14.6; x <= 12.6; x += 1.4) { dbox(0.5, 0.17, 1.0, 'concrete', x, 0.085, -0.52, {r: 0.02}); dbox(0.5, 0.1, 1.0, 'block', x, 0.22, -0.52, {r: 0.02}); }
  // вода в отсеках (по уровню), струи у клапанов
  const tankMat = new THREE.MeshStandardMaterial({color: '#3f8bbd', transparent: true, opacity: 0.82, depthWrite: false, flatShading: true, roughness: 1});
  const jetMat = new THREE.MeshBasicMaterial({color: '#d6f0ff', transparent: true, opacity: 0.75, depthWrite: false});
  const tanks = [], jets = [];
  for (let i = 0; i < NB; i++) { const cx = -DL + (i + 0.5) * BW;
    const g = new THREE.BoxGeometry(BW - 0.18, 1, WO - 0.33).translate(0, 0.5, 0); const m = new THREE.Mesh(g, tankMat); m.position.set(cx, -PH + 0.19, -(WO - 0.33) / 2 - 0.02); m.renderOrder = 4; dock.add(m); tanks.push(m);
    cyl(0.22, 0.22, 0.12, 'jarA', cx, -1.22, -WO + 0.26, {parent: dock, seg: 10, rot: [Math.PI / 2, 0, 0]});
    const jg = new THREE.ConeGeometry(0.2, 1.4, 8, 1, true).translate(0, -0.7, 0).rotateX(-Math.PI / 2); const j = new THREE.Mesh(jg, jetMat); j.position.set(cx, -1.22, -WO + 0.3); j.renderOrder = 5; dock.add(j); jets.push(j); }
  // кран на конце дальней стенки (падает к −x, на свес палубы)
  const crane = new THREE.Group(); crane.position.set(CX, WH, CZ); dock.add(crane);
  { const K2 = {parent: crane}; dbox(0.9, 0.3, 0.9, 'dark', 0, 0.15, 0, K2);
    dbox(0.42, CL, 0.42, 'crane', 0, CL / 2, 0, K2);
    for (let y = 0.6; y < CL - 0.3; y += 0.6) dbox(0.46, 0.06, 0.46, 'dark', 0, y, 0, {...K2, cast: false, r: 0.01});
    dbox(0.7, 0.55, 0.6, 'crane', 0.05, CL + 0.25, 0, K2); dbox(0.06, 0.3, 0.5, 'glassDark', 0.42, CL + 0.3, 0, {...K2, cast: false, r: 0.01});
    dbox(4.2, 0.24, 0.3, 'crane', 2.3, CL + 0.62, 0, K2); dbox(0.6, 0.5, 0.5, 'concrete', -0.2, CL + 0.85, 0, K2);
    cyl(0.025, 0.025, 1.6, 'dark', 3.4, CL - 0.2, 0, {...K2, seg: 4}); dbox(0.3, 0.25, 0.3, 'jarA', 3.4, CL - 1.05, 0, K2); }
  // рулетка 330 м над стенкой
  const ym = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const rg = new THREE.Group(); rg.position.set(-DL, WH + 0.9, -3.6); dock.add(rg);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 0.1).translate(0.5, 0, 0), ym); rg.add(bar);
  const t0m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.1), ym); rg.add(t0m); const t1m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.1), ym); rg.add(t1m);
  // дыра в палубе от крана
  const hole = box(0.6, 0.02, 0.5, 'dark', 15.6, FD + 0.012, -4.6, {parent: ship, cast: false, r: 0.005});
  const holeRim = [0, 1, 2].map((k) => add(blob(0.12, 70 + k, 0.4), 'metal', 15.3 + k * 0.3, FD + 0.05, -4.3 - (k % 2) * 0.5, {parent: ship, cast: false}));

  // ── буксиры
  const tugs = [];
  for (const z of [-0.55, -1.85]) { const g = new THREE.Group(); scene.add(g);
    add(new THREE.ExtrudeGeometry(polyXY([[-1.5, -0.45], [1.0, -0.5], [1.6, 0], [1.0, 0.5], [-1.5, 0.45]]), {depth: 0.5, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, -0.3, 0), 'tugR', 0, 0, 0, {parent: g});
    box(3.0, 0.16, 0.92, 'tugB', 0, 0.26, 0, {parent: g, r: 0.03}); box(1.0, 0.55, 0.6, 'white', 0.2, 0.6, 0, {parent: g, r: 0.04}); box(0.06, 0.16, 0.5, 'glassDark', 0.71, 0.72, 0, {parent: g, cast: false, r: 0.01});
    cyl(0.12, 0.14, 0.5, 'red', -0.5, 0.65, 0, {parent: g, seg: 8}); cyl(0.2, 0.2, 0.9, 'tyre', 1.55, 0.05, 0, {parent: g, seg: 8});
    g.userData.z = z; tugs.push(g); }

  // ── дно, берег, горы
  const mask = (x, z) => sm(Math.max(Math.abs(x) - 21.5, -z - 6.5) / 4);
  const S = (x, z) => FLOOR + mask(x, z) * 0.8 * (vnoise(x * 0.08, 2, z * 0.08) - 0.5) + 14 * sm((-z - 70) / 60) * (0.75 + 0.25 * Math.sin(x * 0.04 + 1));
  { const g0 = new THREE.Group(); scene.add(g0); const K2 = {...Kt, add: (geo, role, x, y, z, o = {}) => add(geo, role, x, y, z, {...o, parent: g0})};
    cutFace(K2, ['sed', 'basalt'], (k, x) => S(x, 0) - [0, 1.0, 30][k], -110, 150, [], 0, 0.5);
    const grid = (zs, role) => { const xs = []; for (let x = -110; x <= 150 + 1e-6; x += 2) xs.push(x);
      const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]), zs[j]);
      for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals(); add(ng, role, 0, 0, 0, {cast: false, parent: g0}); };
    const za = [], zb = []; for (let z = 0; z >= -90 - 1e-6; z -= z > -12 ? 1 : 3) za.push(z); for (let z = -90; z >= -240 - 1e-6; z -= 5) zb.push(z);
    grid(za, 'seabed'); grid(zb, 'tundra');
    const r = rnd(3); for (let i = 0; i < 50; i++) { const x = lerp(-100, 140, r()), z = -8 - r() * 40; if (Math.abs(x) < 24 && z > -10) continue; add(blob(0.3 + r() * 0.5, 40 + i, 0.3), 'basalt', x, S(x, z) + 0.1, z, {parent: g0, cast: false}); }
    for (let i = 0; i < 90; i++) { const x = lerp(-100, 140, r()), z = -95 - r() * 90, h = S(x, z); if (h < 1.2) continue; fir(x, h - 0.2, z, 1.6 + r() * 1.2, true); }
    for (let i = 0; i < 40; i++) { const x = lerp(-100, 140, r()), z = -100 - r() * 100, h = S(x, z); if (h < 2) continue; add(blob(2 + r() * 2.5, 600 + i, 0.15, 1.2, 1.6, 0.18, 0.9, 0), 'snow', x, h + 0.05, z, {parent: g0, cast: false, rot: [0, r() * 3, 0]}); } }
  { const r = rnd(5); for (let i = 0; i < 18; i++) { const x = lerp(-240, 280, i / 17) + (r() - 0.5) * 16, h = 28 + r() * 22, rr = 30 + r() * 14, z = -270 - r() * 30;
      add(new THREE.ConeGeometry(rr, h, 6), 'mtn', x, h / 2 + 2, z, {cast: false, rot: [0, r() * 3, 0]}); add(new THREE.ConeGeometry(rr * 0.45, h * 0.45, 6), 'snow', x, h * 0.78 + 2.05, z, {cast: false, rot: [0, r() * 3, 0]}); } }

  // ── вода: гладь вне дока, гладь в бассейне дока (когда палуба под водой), срез колонками
  const wM = M('water', {water: 1, opacity: 0.92, smooth: true});
  const plane = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, Math.abs(z1 - z0)); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.renderOrder = 5; scene.add(m); return m; };
  plane(-300, -DL - 0.15, -0.02, -300); plane(DL + 0.15, 300, -0.02, -300); plane(-DL - 0.15, DL + 0.15, -WO - 0.15, -300);
  const basin = plane(-DL + 0.02, DL - 0.02, -0.03, -WI + 0.02), basinW = plane(-DL + 0.02, DL - 0.02, -WI + 0.02, -WO - 0.15);
  const WX0 = -95, WX1 = 95, WDX = 0.25, NC = Math.round((WX1 - WX0) / WDX);
  const cutMat = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4});
  const wPos = new Float32Array(NC * 36), wCol = new Float32Array(NC * 36);
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(wPos, 3)); wg.setAttribute('color', new THREE.BufferAttribute(wCol, 3));
  const wm = new THREE.Mesh(wg, cutMat); wm.renderOrder = 6; wm.frustumCulled = false; scene.add(wm);
  const ct = new THREE.Color('#8fd2ea'), cb = new THREE.Color('#123866'), cc = new THREE.Color();
  const clouds = [cloud(sky, -60, 30, -170, 5, 51), cloud(sky, -5, 34, -190, 5.5, 52), cloud(sky, 45, 28, -160, 4.2, 53), cloud(sky, 95, 32, -180, 5, 54)];

  const animate = (q) => {
    const t = q.t ?? 0, Y = Yof(t), tl = tiltOf(t), sx = shipXof(t), sy = shipYof(t);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.2 + 0.05 * i); });
    dock.position.set(0, Y, 0); dock.rotation.z = tl;
    ship.position.set(sx, sy, 0);
    props.forEach((p, i) => (p.rotation.x = t * 3 * (i ? 1 : -1)));
    tugs.forEach((g, i) => { g.position.set(tugOf(t) - i * 0.4, 0.02 * Math.sin(t * 1.3 + i), g.userData.z); g.rotation.y = i ? 0.05 : -0.04; });
    // отсеки: уровень воды по осадке дока
    const f0 = Math.min(1, Math.max(0, (0.5 - Y) / 2.5));
    tanks.forEach((m, i) => { const f = Math.min(1, Math.max(0.04, f0 * (0.93 + 0.07 * Math.sin(i * 1.7)) + (Y < -2.1 ? 0.1 : 0))); m.scale.y = f * (PH - 0.36); });
    const fl = flowOf(t);
    jets.forEach((j, i) => { const a = Math.abs(fl) * (0.85 + 0.15 * Math.sin(t * 9 + i * 2)); j.visible = a > 0.02; j.scale.set(0.6 + 0.4 * a, 0.6 + 0.4 * a, Math.max(0.01, a)); j.rotation.y = fl < 0 ? Math.PI : 0; j.position.z = fl < 0 ? -WO + 0.3 + 1.4 * a : -WO + 0.3; });
    // свет: гаснет при скачке напряжения
    const lit = litOf(t); new Set(lampMs.map((m) => m.material)).forEach((m) => (m.emissiveIntensity *= lit));
    // кран: падает на угол свеса палубы (x=16)
    dock.updateMatrixWorld(); const pv = new THREE.Vector3(0, 0, 0); crane.localToWorld(pv.set(0, 0, 0));
    const aStop = Math.atan2(pv.x - 16.05, sy + HD - 0.25 - pv.y);
    crane.rotation.z = fallOf(t) * (aStop - tl);
    const hv = fallOf(t) > 0.98; hole.visible = hv; holeRim.forEach((m) => (m.visible = hv));
    // рулетка
    const R = lenOf(t); rg.visible = R > 0.003; bar.scale.x = Math.max(0.001, 2 * DL * R); t1m.position.x = 2 * DL * R;
    // гладь в бассейне: когда палуба понтона под водой (и над стенками — когда они ушли)
    basin.visible = Y < -0.04; basinW.visible = Y + WH < -0.04;
    // вода на срезе: под понтоном, в бассейне над палубой (кроме корпуса), снаружи — от дна до глади (кроме корпуса)
    const keelW = (x) => { const lx = x - sx; return lx >= XS && lx <= XB ? sy + keel(lx) : 99; };
    const segs = (x) => { const top0 = Math.min(0, keelW(x)), b = S(x, 0);
      if (Math.abs(x) <= DL) { const yd = Y + x * Math.sin(tl); return [[b, Math.min(top0, yd - PH)], [yd, top0]]; }
      return [[b, top0], [0, 0]]; };
    for (let c = 0; c < NC; c++) { const xa = WX0 + c * WDX, xb = xa + WDX, A = segs(xa + 1e-4), B = segs(xb - 1e-4);
      for (let s = 0; s < 2; s++) { const o = c * 36 + s * 18; let [a0, a1] = A[s], [b0, b1] = B[s]; if (a1 < a0) a1 = a0; if (b1 < b0) b1 = b0;
        const V = [[xa, a0], [xb, b0], [xb, b1], [xa, a0], [xb, b1], [xa, a1]];
        V.forEach(([x, y], j) => { wPos[o + j * 3] = x; wPos[o + j * 3 + 1] = y; wPos[o + j * 3 + 2] = 0; cc.copy(cb).lerp(ct, Math.max(0, Math.min(1, 1 + y / 6)) ** 1.3); wCol[o + j * 3] = cc.r; wCol[o + j * 3 + 1] = cc.g; wCol[o + j * 3 + 2] = cc.b; }); } }
    wg.attributes.position.needsUpdate = true; wg.attributes.color.needsUpdate = true;
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
