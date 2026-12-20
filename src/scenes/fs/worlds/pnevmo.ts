// @ts-nocheck
// Мир «Пневматическое метро Бича» (20.12, «ШТА?!»): Нью-Йорк, 1870. 1 ед. = 1 м, срез z=0 («аквариум»).
// Бродвей идёт вдоль x (срез режет улицу по середине), дома — за тротуаром (z < −13), фасадом к камере.
// Под улицей: слева станция в подвале (x −31.5…−15.8: паровая машина, вентилятор «Торнадо», платформа, рояль, фонтан, люстры),
// дальше кирпичная труба вдоль x (ось y=YT, z=ZT) до x=21.5; в 1912 торцевая стенка рушится — за ней новый бетонный тоннель.
// q: t, mail (почтовые трубы 0..1), dig (труба прорыта 0..1, щит на фронте), car (вагон 0 станция … 1 конец), air (−1 тянет … +1 дует),
//    fan (скорость вентилятора 0..1), dark (станция закрыта 0..1), brk (стенка пробита 0..1), nw (новое метро 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const YT = -5.5, RT = 1.35, ZT = -1.75;              // труба
const X0 = -15.8, X1 = 21.5, XN = 32;                // начало трубы, торец, конец нового тоннеля
const SX0 = -31.5;                                    // левый край станции
const CAR0 = -13.4, CAR1 = 18.2;                      // вагон (центр)
const YR = YT - RT + 0.28;                            // уровень рельсов
const LV = [null, -1.0, -3.2, -10.5, -40];
const LAYERS = ['fillA', 'sandA', 'clayA', 'rockA'];
const bound = (k, x) => (k === 0 ? 0 : LV[k] + 0.14 * Math.sin(x * 0.5 + k * 2));
const COL = {fillA: '#8d6b4c', sandA: '#cfae78', clayA: '#a5876a', rockA: '#8d8474', cav: '#8f735a', cobble: '#8c8478', walk: '#b7ada0',
  brickA: '#b4553f', brickB: '#a24a38', brickC: '#c06a4c', iron: '#efe9dc', cornice: '#e8dcc4', tubeB: '#b8634a', tubeIn: '#c97a5c',
  carR: '#7a2430', carG: '#d8a93c', rail: '#6c6f78', fanG: '#2f5a4c', fanB: '#c9b27a', engine: '#3b4452', brass: '#d6a548',
  plaster: '#efe2c8', panel: '#6f8f7c', fresco: '#c98f6a', floor: '#d9cbb0', piano: '#1f1c22', water: '#5ab4f0', fish: '#f08a2a',
  lampW: '#ffd98a', concreteN: '#bdb8ae', dirt: '#7a5c42', airW: '#f4fbff', steel: '#59606c', spire: '#9c8f80', mail: '#7d8794'};
export const T = {
  car: [CAR0, YT + 0.6, ZT + 1.0], fan: [-28.6, YT + 1.2, -1.2], mail: [4, -1.65, -0.5], broadway: [-6, 0.2, -6], depth: [-6, YT, -1],
  piano: [-23.6, -5.4, -4.4], fountain: [-19.6, -6.0, -3.6], chand: [-21.5, -3.4, -3.2], station: [-21, -4.2, -3], shield: [0.2, YT + 1.1, ZT + 1.4],
  wall: [X1 - 0.3, YT, -1.2], newt: [26, YT, -1.5], engine: [-30.4, -5.4, -2.2], devlin: [-24, 9, -13.2], spire: [44, 60, -110],
};
export const CAMS = {
  city: {pos: [-20, 5, 30], look: [-22, 8.5, -14], fov: 44},
  depth: {pos: [-15, -0.2, 21], look: [-17, -2.2, -2], fov: 44},
  mail: {pos: [-3, -1.0, 10], look: [-3.5, -2.4, -1], fov: 42},
  dig0: {pos: [-11, -2.6, 14], look: [-11.5, -3.3, -2], fov: 42},
  dig1: {pos: [1.5, -2.6, 14], look: [1, -3.3, -2], fov: 42},
  dig2: {pos: [17, -2.6, 14], look: [17.5, -3.3, -2], fov: 42},
  cover: {pos: [7.0, -3.4, 8.8], look: [2.2, -5.3, -1.75], fov: 42},
  fan: {pos: [-26.2, -3.2, 10.5], look: [-28.0, -3.9, -2], fov: 42},
  ride0: {pos: [-14.6, -2.4, 14.5], look: [-13.4, -3.1, -2], fov: 42},
  ride1: {pos: [17.0, -2.4, 14.5], look: [18.2, -3.1, -2], fov: 42},
  hall: {pos: [-20.5, -3.6, 10], look: [-21, -4.3, -3], fov: 42},
  hall2: {pos: [-22.5, -4.0, 7.5], look: [-22.5, -4.6, -3], fov: 42},
  dark: {pos: [-15, -1.2, 24], look: [-14, -2.6, -2], fov: 44},
  brk: {pos: [22.5, -3.0, 14], look: [23.5, -3.8, -3], fov: 42},
  brk2: {pos: [24, -3.4, 11], look: [25, -4.1, -3], fov: 42},
};
export const ORBITS = {
  hook: {c: [2, YT + 0.1, ZT], r: [12, 7.5], h: [3.2, 0.9], a: [-48, 22], fov: 42},
  mid: {c: [-28.6, YT + 0.6, -1.5], r: [11, 7], h: [3.0, 0.8], a: [38, -18], fov: 42},
  fin: {c: [2, YT + 0.1, ZT], r: [7.5, 12], h: [0.9, 3.2], a: [22, -48], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 150; scene.fog.far = 480; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -50; c.right = 50; c.top = 50; c.bottom = -50; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, smoke} = K;
  const DS = THREE.DoubleSide;

  // ── разрез земли с тремя «окнами»: станция, труба (+ новый тоннель), почтовые трубы
  const HOLES = [{x0: SX0, x1: X0, y0: -7.6, y1: -2.6}, {x0: X0, x1: XN, y0: -7.6, y1: -3.6}, {x0: X0, x1: X1, y0: -2.25, y1: -1.15}];
  cutFace(K, LAYERS, bound, -140, 140, HOLES, 0, 0.25);
  { const r = rnd(5); for (let i = 0; i < 40; i++) { const x = lerp(-60, 60, r()), y = lerp(-14, -1.4, r());
    if (HOLES.some((h) => x > h.x0 - 0.8 && x < h.x1 + 0.8 && y > h.y0 - 0.8 && y < h.y1 + 0.8)) continue;
    add(blob(0.16 + r() * 0.24, i, 0.25, 1.3, 1.3, 0.8, 0.5), y < -9.5 ? 'steel' : 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); } }
  // полости за окнами: задние стенки, потолки и полы из грунта
  const slab = (w, h, d, role, x, y, z) => box(w, h, d, role, x, y, z, {r: 0.01, cast: false});
  slab(XN - X0, 4.2, 0.3, 'cav', (X0 + XN) / 2, -5.6, -3.55); slab(XN - X0, 0.3, 3.45, 'cav', (X0 + XN) / 2, -3.45, -1.78); slab(XN - X0, 0.3, 3.45, 'dirt', (X0 + XN) / 2, -7.75, -1.78);
  slab(X1 - X0, 1.4, 0.3, 'cav', (X0 + X1) / 2, -1.7, -1.95); slab(X1 - X0, 0.2, 1.85, 'cav', (X0 + X1) / 2, -1.05, -0.98); slab(X1 - X0, 0.2, 1.85, 'cav', (X0 + X1) / 2, -2.35, -0.98);
  slab(0.3, 1.4, 1.85, 'cav', X1 + 0.15, -1.7, -0.98); slab(0.3, 4.2, 3.45, 'cav', XN + 0.15, -5.6, -1.78);
  // «заплатки» среза: закрывают ещё не прорытое (двигаются в animate)
  const patchM = K.M('clayA', {smooth: true}), patchS = K.M('sandA', {smooth: true});
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1, 4.0), patchM); patch.position.set(0, -5.6, 0); scene.add(patch);
  const patchMail = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.1), patchS); patchMail.position.set(0, -1.7, 0); scene.add(patchMail);

  // ── поверхность: мостовая, тротуар, дома фасадом к камере
  box(280, 0.3, 9.95, 'cobble', 0, -0.15, -5.025, {r: 0.01, cast: false});
  box(280, 0.42, 3, 'walk', 0, -0.06, -11.5, {r: 0.02, cast: false});
  box(280, 0.3, 220, 'cobble', 0, -0.16, -123, {r: 0.01, cast: false});
  for (let x = -138; x < 140; x += 1.4) box(0.06, 0.04, 9.8, 'fillA', x, 0.01, -5, {r: 0.01, cast: false});
  const WIN = [], winM = K.M('glass', {emissive: 1, win: 1, ei: 0.6});
  const building = (x0, x1, z0, fl, fh, role, seed, iron = false) => {
    const W = x1 - x0, H = fl * fh, D = 14, cx = (x0 + x1) / 2;
    box(W, H, D, role, cx, H / 2, z0 - D / 2, {r: 0.05});
    box(W + 0.4, 0.4, D + 0.3, 'cornice', cx, H + 0.2, z0 - D / 2, {r: 0.04});
    for (let f = 1; f < fl; f++) box(W, 0.18, 0.2, iron ? 'cornice' : 'cornice', cx, f * fh, z0 + 0.06, {r: 0.02, cast: false});
    const n = Math.max(2, Math.floor(W / (iron ? 2.0 : 2.6)));
    for (let f = 0; f < fl; f++) for (let k = 0; k < n; k++) { const x = x0 + (k + 0.5) * W / n, y = f * fh + (f === 0 ? 1.7 : fh * 0.5);
      WIN.push([x, y, z0 + 0.06, iron ? 1.4 : 1.0, f === 0 ? 2.6 : 1.7]); if (iron) box(0.22, fh - 0.3, 0.22, 'iron', x0 + k * W / n, f * fh + fh / 2, z0 + 0.12, {r: 0.04, cast: false}); }
    // бак для воды на крыше — примета Нью-Йорка
    if (seed % 2 === 0) { const tx = cx + (hash3(seed, 1, 1) - 0.5) * W * 0.4; cyl(1.3, 1.3, 2.2, 'barrel', tx, H + 2.6, z0 - 6, {seg: 10});
      add(new THREE.ConeGeometry(1.45, 0.9, 10), 'roof', tx, H + 4.15, z0 - 6); for (const s of [-1, 1]) cyl(0.08, 0.08, 1.6, 'dark', tx + s * 0.9, H + 0.8, z0 - 6, {seg: 4}); }
  };
  building(SX0 - 2.5, -13.5, -13, 5, 4.2, 'iron', 1, true);   // магазин Девлина — чугунный белый фасад
  { const r = rnd(9); let x = -13; while (x < 90) { const w = 9 + Math.floor(r() * 4) * 2; building(x + 0.3, x + w, -13, 4 + Math.floor(r() * 3), 3.8, ['brickA', 'brickB', 'brickC'][Math.floor(r() * 3)], 10 + Math.floor(x)); x += w + 0.3; }
    x = SX0 - 2.8; while (x > -90) { const w = 9 + Math.floor(r() * 4) * 2; building(x - w, x - 0.3, -13, 4 + Math.floor(r() * 3), 3.8, ['brickA', 'brickB', 'brickC'][Math.floor(r() * 3)], 40 + Math.floor(-x)); x -= w + 0.3; } }
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), winM, WIN.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    WIN.forEach((w, i) => { s.set(w[3], w[4], 0.08); p.set(w[0], w[1], w[2]); m4.compose(p, q, s); im.setMatrixAt(i, m4); }); im.frustumCulled = false; im.castShadow = false; scene.add(im); }
  // дальние кварталы и шпиль церкви Троицы
  { const r = rnd(21); for (let i = 0; i < 90; i++) { const x = lerp(-140, 140, r()), z = lerp(-40, -170, r()), h = 10 + r() * 14;
    box(8 + r() * 6, h, 8 + r() * 6, ['brickA', 'brickB', 'cornice', 'brickC'][i % 4], x, h / 2, z, {r: 0.05, cast: false}); } }
  const sp = new THREE.Group(); sp.position.set(44, 0, -110); scene.add(sp);
  box(9, 30, 9, 'spire', 0, 15, 0, {parent: sp, r: 0.05}); box(7, 10, 7, 'spire', 0, 35, 0, {parent: sp, r: 0.05});
  add(new THREE.ConeGeometry(4.6, 40, 8), 'spire', 0, 60, 0, {parent: sp, rot: [0, Math.PI / 8, 0]});
  // фонари и столбы телеграфа на тротуаре, бочки, тачка
  const lamps = []; for (let x = -60; x < 60; x += 9) { cyl(0.08, 0.1, 3.6, 'dark', x, 1.8, -10.6, {seg: 6}); lamps.push(add(new THREE.SphereGeometry(0.22, 10, 8), 'lampW', x, 3.75, -10.6, {cast: false, mat: {emissive: 1, ei: 0.9}})); }
  for (let x = -55; x < 60; x += 18) { cyl(0.12, 0.14, 9, 'woodDark', x + 4, 4.5, -11.6, {seg: 6}); for (const y of [7.6, 8.4]) box(2.4, 0.12, 0.12, 'woodDark', x + 4, y, -11.6, {r: 0.02}); }
  { const r = rnd(3); for (let i = 0; i < 8; i++) cyl(0.32, 0.32, 0.9, 'barrel', lerp(-50, 50, r()), 0.6, -12.2, {seg: 10}); }

  // ── станция: пол, потолок, стены с фресками, платформа, рояль, фонтан с рыбками, люстры
  const SC = (SX0 + X0) / 2, SW = X0 - SX0;
  slab(SW, 0.3, 6, 'floor', SC, -7.75, -3.05); slab(SW, 0.3, 6, 'plaster', SC, -2.45, -3.05); slab(SW, 5.0, 0.3, 'plaster', SC, -5.1, -6.15); slab(0.3, 5, 6, 'plaster', SX0 - 0.15, -5.1, -3.05);
  slab(0.3, 5, 2.7, 'plaster', X0 + 0.15, -5.1, -4.8); slab(0.3, 1.0, 3.5, 'plaster', X0 + 0.15, -3.1, -1.8);
  for (let x = SX0 + 4.5; x < X0 - 1; x += 3.2) { box(2.4, 1.6, 0.08, 'fresco', x, -4.4, -5.96, {r: 0.01, cast: false}); box(2.7, 1.9, 0.05, 'brass', x, -4.4, -5.98, {r: 0.01, cast: false}); }
  box(SW - 6, 0.6, 3.0, 'panel', SC + 3, -7.3, -4.5, {r: 0.03});                                   // платформа
  const PY = -7.0;
  // рояль
  { const g = new THREE.Group(); g.position.set(-23.6, PY, -4.4); scene.add(g);
    box(1.5, 0.35, 1.0, 'piano', 0, 0.85, 0, {parent: g, r: 0.04}); box(0.5, 0.3, 0.7, 'piano', 0.9, 0.85, -0.12, {parent: g, r: 0.08});
    for (const [x, z] of [[-0.6, 0.4], [0.6, 0.4], [0.2, -0.4]]) cyl(0.05, 0.05, 0.7, 'piano', x, 0.35, z, {parent: g, seg: 6});
    box(1.3, 0.05, 0.22, 'white', -0.05, 1.05, 0.42, {parent: g, r: 0.01}); box(1.4, 0.5, 0.04, 'piano', 0, 1.3, -0.45, {parent: g, r: 0.01, rot: [-0.5, 0, 0]}); }
  // фонтан
  const FX = -19.4, FZ = -4.4;
  cyl(0.95, 1.05, 0.45, 'stone', FX, PY + 0.22, FZ, {seg: 16}); cyl(0.12, 0.16, 1.0, 'stone', FX, PY + 0.7, FZ, {seg: 8}); cyl(0.42, 0.3, 0.12, 'stone', FX, PY + 1.25, FZ, {seg: 12});
  const fwM = K.M('water', {water: 1, opacity: 0.8, smooth: true});
  { const m = add(new THREE.CircleGeometry(0.86, 18), 'water', FX, PY + 0.4, FZ, {material: fwM, cast: false, rot: [-Math.PI / 2, 0, 0]}); m.renderOrder = 5; }
  const fish = []; for (let i = 0; i < 5; i++) fish.push(box(0.16, 0.06, 0.07, 'fish', FX, PY + 0.36, FZ, {r: 0.02, cast: false}));
  const jetD = []; for (let i = 0; i < 14; i++) jetD.push(add(new THREE.IcosahedronGeometry(0.04, 0), 'water', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.3}}));
  // люстры
  const chM = K.M('lampW', {emissive: 1, ei: 1.3}).clone(), chands = [];
  for (const x of [-25.6, -21.5, -17.6]) { cyl(0.02, 0.02, 0.5, 'brass', x, -2.85, -3.2, {seg: 4}); cyl(0.5, 0.2, 0.18, 'brass', x, -3.15, -3.2, {seg: 10});
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; chands.push(add(new THREE.SphereGeometry(0.09, 8, 6), 'lampW', x + Math.cos(a) * 0.48, -3.02, -3.2 + Math.sin(a) * 0.48, {material: chM, cast: false})); } }
  // пути через станцию и в трубе
  for (const dz of [-0.55, 0.55]) box(XN - SX0 - 4, 0.1, 0.1, 'rail', (SX0 + 4 + XN) / 2 - 0.2, YR, ZT + dz, {r: 0.01});
  for (let x = SX0 + 4; x < XN; x += 1.1) box(0.26, 0.08, 1.6, 'woodDark', x, YR - 0.09, ZT, {r: 0.01, cast: false});

  // ── вентилятор «Торнадо» и паровая машина (левый конец станции)
  const fanG = new THREE.Group(); fanG.position.set(-28.6, YT + 0.2, -2.0); scene.add(fanG);
  { const ring = new THREE.TorusGeometry(1.75, 0.28, 8, 24); add(ring, 'fanG', 0, 0, 0.55, {parent: fanG});
    add(new THREE.CylinderGeometry(1.75, 1.75, 1.0, 24, 1, true), 'fanG', 0, 0, 0, {parent: fanG, rot: [Math.PI / 2, 0, 0], mat: {side: DS}});
    add(new THREE.CircleGeometry(1.75, 24), 'engine', 0, 0, -0.5, {parent: fanG});
    box(1.6, 0.5, 1.2, 'fanG', 0, -1.95, 0, {parent: fanG, r: 0.05});
    box(1.4, 1.4, 1.2, 'fanG', 2.0, -0.2, 0, {parent: fanG, r: 0.06}); }              // раструб к путям
  const imp = new THREE.Group(); imp.position.set(0, 0, 0.15); fanG.add(imp);
  for (let k = 0; k < 8; k++) { const b = box(1.5, 0.28, 0.06, 'fanB', 0, 0, 0, {parent: imp, r: 0.02}); b.geometry.translate(0.78, 0, 0); b.rotation.z = k / 8 * Math.PI * 2; b.rotation.x = 0.35; }
  cyl(0.3, 0.3, 0.3, 'brass', 0, 0, 0.1, {parent: imp, rot: [Math.PI / 2, 0, 0], seg: 12});
  // паровая машина: котёл, маховик, шатун, труба наверх с дымом
  cyl(0.8, 0.8, 2.2, 'engine', -30.4, -6.5, -4.4, {rot: [Math.PI / 2, 0, 0], seg: 14});
  const fly = new THREE.Group(); fly.position.set(-30.3, -5.3, -0.7); scene.add(fly);
  add(new THREE.TorusGeometry(0.85, 0.12, 6, 20), 'engine', 0, 0, 0, {parent: fly}); for (let k = 0; k < 4; k++) box(1.6, 0.1, 0.08, 'engine', 0, 0, 0, {parent: fly, r: 0.02, rot: [0, 0, k * Math.PI / 4]});
  cyl(0.18, 0.18, 0.2, 'brass', 0, 0, 0, {parent: fly, rot: [Math.PI / 2, 0, 0], seg: 10});
  const rod = box(1.5, 0.1, 0.1, 'brass', -29.6, -5.3, -0.55, {r: 0.02});
  cyl(0.28, 0.28, 3.9, 'engine', -30.9, -4.6, -5.2, {seg: 10});
  cyl(0.34, 0.34, 3.2, 'dark', -30.9, 1.6, -11.0, {seg: 10});
  const steam = smoke(-30.9, 3.3, -11.0, 7, 1.1);

  // ── почтовые трубы (растут вдоль x)
  const mailG = new THREE.Group(); mailG.position.set(X0, -1.72, 0); scene.add(mailG);
  for (const [dy, dz] of [[0.18, -0.55], [-0.2, -1.25]]) add(new THREE.CylinderGeometry(0.22, 0.22, X1 - X0, 12).translate(0, (X1 - X0) / 2, 0), 'mail', 0, dy, dz, {parent: mailG, rot: [0, 0, -Math.PI / 2], mat: {smooth: true, rough: 0.5}});

  // ── кирпичная труба (растёт вдоль x от X0), щит на фронте
  const tubeG = new THREE.Group(); tubeG.position.set(X0, YT, ZT); scene.add(tubeG);
  { const L = X1 - X0, g = new THREE.CylinderGeometry(RT, RT, L, 28, 1, true, 0.42 * Math.PI, 1.16 * Math.PI); g.translate(0, L / 2, 0); g.rotateZ(-Math.PI / 2);
    add(g, 'tubeIn', 0, 0, 0, {parent: tubeG, mat: {side: DS}});
    const g2 = new THREE.CylinderGeometry(RT + 0.3, RT + 0.3, L, 28, 1, true, 0.42 * Math.PI, 1.16 * Math.PI); g2.translate(0, L / 2, 0); g2.rotateZ(-Math.PI / 2);
    add(g2, 'tubeB', 0, 0, 0, {parent: tubeG, mat: {side: DS}});
    // торцы стенки трубы на срезе (кирпичная кромка) — кольца-рёбра
  }
  const shield = new THREE.Group(); scene.add(shield);
  add(new THREE.CylinderGeometry(RT + 0.35, RT + 0.35, 1.3, 24, 1, true, 0.42 * Math.PI, 1.16 * Math.PI).rotateZ(-Math.PI / 2), 'steel', 0, 0, 0, {parent: shield, mat: {side: DS}});
  for (let k = 0; k < 5; k++) box(0.2, 2.6, 0.12, 'steel', 0.6, 0, -0.9 + k * 0.1 - 0.2, {parent: shield, r: 0.02, rot: [k * 0.6, 0, 0]});
  const shLamp = add(new THREE.SphereGeometry(0.16, 8, 6), 'lampW', -0.9, 0.9, 0.6, {parent: shield, cast: false, mat: {emissive: 1, ei: 1.5}});
  const spoil = []; { const r = rnd(44); for (let i = 0; i < 9; i++) spoil.push(add(blob(0.45 + r() * 0.3, 70 + i, 0.3, 1.3, 1.3, 0.6, 1), 'dirt', 0, 0, 0, {cast: false, rot: [0, r() * 3, 0]})); }
  // торцевая стенка (рушится в 1912) и новый бетонный тоннель за ней
  const endW = []; { const r = rnd(7); for (let iy = 0; iy < 9; iy++) for (let iz = 0; iz < 5; iz++) { const y = YT - RT + 0.15 + iy * 0.32, z = ZT - 1.1 + iz * 0.5;
    if (Math.hypot(y - YT, z - ZT) > RT + 0.25 || z > ZT + 0.9) continue; const b = box(0.3, 0.28, 0.46, ['brickA', 'brickB', 'brickC'][(iy + iz) % 3], X1 - 0.15, y, z, {r: 0.02});
    b.userData = {y0: y, z0: z, s: r(), d: Math.hypot(y - YT, z - ZT)}; endW.push(b); } }
  const newG = new THREE.Group(); scene.add(newG);
  slab(XN - X1 - 0.3, 0.3, 3.3, 'concreteN', (X1 + XN) / 2 + 0.15, YT - 1.95, -1.75); slab(XN - X1 - 0.3, 3.8, 0.3, 'concreteN', (X1 + XN) / 2 + 0.15, YT, -3.25);
  const nLM = K.M('lampW', {emissive: 1, ei: 1.6}).clone(), nLamps = [];
  for (let x = X1 + 2; x < XN; x += 3) nLamps.push(add(new THREE.SphereGeometry(0.14, 8, 6), 'lampW', x, YT + 1.4, -3.0, {material: nLM, cast: false}));
  for (const dz of [-0.55, 0.55]) box(XN - X1 - 0.6, 0.1, 0.1, 'steel', (X1 + XN) / 2, YT - 1.72, -1.75 + dz, {r: 0.01, parent: newG});
  for (let x = X1 + 1.6; x < XN - 0.5; x += 1.8) { box(0.22, 3.4, 0.22, 'steel', x, YT - 0.1, -2.7, {r: 0.02, parent: newG}); box(1.8, 0.2, 0.25, 'steel', x, YT + 1.6, -2.7, {r: 0.02, parent: newG}); }

  // ── вагон
  const car = new THREE.Group(); car.position.set(CAR0, YT - 0.05, ZT); scene.add(car);
  { const L = 5.0, R = 1.0;
    add(new THREE.CylinderGeometry(R, R, L, 22).rotateZ(Math.PI / 2), 'carR', 0, 0, 0, {parent: car, mat: {smooth: true, rough: 0.6}});
    add(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.22, 22).rotateZ(Math.PI / 2), 'carG', -L / 2 + 0.25, 0, 0, {parent: car, mat: {smooth: true}});
    add(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.22, 22).rotateZ(Math.PI / 2), 'carG', L / 2 - 0.25, 0, 0, {parent: car, mat: {smooth: true}});
    box(L - 0.9, 0.07, 0.04, 'carG', 0, -0.32, R - 0.03, {parent: car, r: 0.01, cast: false});
    for (let k = 0; k < 5; k++) box(0.62, 0.42, 0.06, 'glass', -1.6 + k * 0.8, 0.22, R - 0.1, {parent: car, r: 0.03, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}});
    for (const x of [-1.6, 1.6]) for (const dz of [-0.55, 0.55]) cyl(0.26, 0.26, 0.12, 'engine', x, -R + 0.05, dz, {parent: car, rot: [Math.PI / 2, 0, 0], seg: 12});
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(R * 0.98, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-s * Math.PI / 2).scale(0.35, 1, 1), 'carR', s * L / 2, 0, 0, {parent: car, mat: {smooth: true, rough: 0.6}}); }
  // стрелки воздуха (конусы), едут вдоль трубы
  const airM = new THREE.MeshBasicMaterial({color: COL.airW, transparent: true, opacity: 0.75, depthWrite: false, fog: false});
  const arrows = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 6).rotateZ(-Math.PI / 2), airM); m.renderOrder = 9; m.userData.noLine = true; scene.add(m); arrows.push(m); }

  const clouds = [cloud(sky, -60, 72, -220, 7, 1), cloud(sky, 20, 82, -240, 8, 2), cloud(sky, 90, 68, -220, 6, 3), cloud(sky, -120, 76, -200, 6, 4)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    // почта
    const ml = sm(q.mail ?? 1); mailG.scale.set(1, Math.max(0.001, ml), 1); mailG.visible = ml > 0.004;
    const xm = X0 + (X1 - X0) * ml; patchMail.scale.x = Math.max(0.001, X1 - xm); patchMail.position.x = (xm + X1) / 2; patchMail.visible = X1 - xm > 0.02;
    // прокладка трубы
    const dg = q.dig ?? 1, brk = sm(q.brk ?? 0), xf = X0 + (X1 - X0) * dg;
    tubeG.scale.x = Math.max(0.001, dg); tubeG.visible = dg > 0.004;
    const xp = dg < 0.999 ? xf + 0.6 : X1 + (XN - X1) * brk;
    patch.scale.x = Math.max(0.001, XN - xp); patch.position.x = (xp + XN) / 2; patch.visible = XN - xp > 0.02;
    shield.position.set(xf + 0.2, YT, ZT); shield.visible = dg > 0.01 && dg < 0.995; shLamp.visible = shield.visible;
    spoil.forEach((m, i) => { const xs = X0 + 1 + i * 1.1; const k = dg < 0.995 ? sm((xf - xs) / 2) * sm((xs - (xf - 12)) / 2) : 0;
      m.position.set(xs, YR + 0.1, ZT + 0.2 - (i % 2) * 0.4); m.scale.setScalar(Math.max(0.001, k)); m.visible = k > 0.02; });
    // торцевая стенка рушится, новый тоннель
    endW.forEach((b) => { const u = b.userData, k = sm(brk * 1.6 - u.s * 0.6 - (1 - u.d / RT) * 0.2); b.position.set(X1 - 0.15 + k * (0.5 + u.s), u.y0 - k * (u.y0 - (YR + 0.1 + u.s * 0.2)), u.z0 + k * 0.4 * (u.s - 0.5)); b.rotation.set(k * u.s * 2, k * u.s, k * 1.3); });
    newG.visible = brk > 0.02; const nw = sm(q.nw ?? 0); nLM.emissiveIntensity = 1.8 * nw; nLamps.forEach((m) => { m.visible = nw > 0.02; });
    // вентилятор и паровая машина
    const fn = q.fan ?? 0, air = q.air ?? 0;
    imp.rotation.z = -t * 9 * fn * (air < 0 ? -1 : 1); fly.rotation.z = -t * 4 * fn; rod.position.x = -29.6 + 0.35 * Math.cos(t * 4 * fn);
    steam(t, fn > 0.05 ? 1 : 0);
    // вагон
    const cx = lerp(CAR0, CAR1, q.car ?? 0); car.position.x = cx; car.visible = (q.cv ?? 1) > 0.5; car.rotation.x = 0.004 * Math.sin(t * 13) * Math.abs(air);
    // стрелки воздуха: от раструба (−26.4) до хвоста вагона; air>0 — к вагону, air<0 — к вентилятору
    const xb = cx - 2.9, xa = Math.max(-26.2, xb - 13), n = arrows.length, A = Math.abs(air);
    arrows.forEach((m, i) => { const u = ((i / n + t * 0.55 * (air >= 0 ? 1 : -1)) % 1 + 1) % 1, x = lerp(xa, Math.max(xa + 0.1, xb), u);
      m.position.set(x, YT + 0.1 + (hash3(i, 1, 2) - 0.5) * 1.3, ZT + 1.15 + (hash3(i, 3, 1) - 0.5) * 0.2); m.rotation.y = air < 0 ? Math.PI : 0;
      const k = sm(u * 6) * sm((1 - u) * 6); m.scale.setScalar(Math.max(0.001, k)); m.visible = car.visible && A > 0.05 && xb > xa + 0.5 && hash3(i, 9, 9) < 0.35 + 0.65 * A; });
    airM.opacity = 0.75 * Math.min(1, A * 1.5);
    // станция: свет, фонтан, рыбки
    const dk = sm(q.dark ?? 0);
    chM.emissiveIntensity = 1.4 * (1 - dk); chands.forEach((m, i) => { m.visible = dk < 0.15 + 0.85 * hash3(i, 2, 7); });
    fish.forEach((m, i) => { const a = t * (0.5 + 0.12 * i) + i * 1.3, r = 0.3 + 0.08 * i; m.position.set(FX + Math.cos(a) * r, PY + 0.36, FZ + Math.sin(a) * r); m.rotation.y = -a; m.visible = dk < 0.5; });
    jetD.forEach((m, i) => { const ph = hash3(i, 4, 4), u = ((t * 0.7 + ph) % 1 + 1) % 1, a = ph * 30; const rr = 0.05 + 0.35 * u;
      m.position.set(FX + Math.cos(a) * rr, PY + 1.35 + 0.5 * 4 * u * (1 - u) - 0.3 * u, FZ + Math.sin(a) * rr); m.visible = dk < 0.5; });
    lamps.forEach((m) => { m.visible = true; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
