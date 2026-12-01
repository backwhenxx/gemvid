// @ts-nocheck
// Мир «Кошачий глаз» (01.12): загородная дорога в Англии ночью, срез z=0 по осевой линии. На осевой — катафот Шоу в разрезе:
// чугунный корпус в асфальте, резиновая подушка с линзами на «ножках»-пружинах, резиновые веки над линзами, дождевая вода на дне.
// Колесо машины (центр z=−0.95, колесо z≈−0.11) проезжает по катафоту и вдавливает подушку. Дальше по осевой — ещё катафоты
// (светящийся пунктир), обочина, каменная ограда, поля с живыми изгородями, ферма с окнами, холмы, луна. 1 ед. = 1 м.
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, hills, house} from '../kit';

export const NEAR = 0.3;
const HX = 0.22, HZ = 0.135, HB = -0.14, IB = -0.115, PX = 0.13, PZ = 0.11, PT = 0.055, PB = -0.06, DROP = 0.045, LANE = -3.6;
const B = [() => 0.004, () => -0.1, (x) => -0.26 + 0.01 * Math.sin(x * 3.1), (x) => -0.5 + 0.02 * Math.sin(x * 1.3 + 1), (x) => -1.1 + 0.05 * Math.sin(x * 0.6 + 2), () => -40];
const LAYERS = ['asph', 'gravel', 'sand', 'soil', 'clay'];

export const T = {
  stud: [0, 0.06, -0.05], lens: [-0.155, 0.03, -0.055], lensR: [0.155, 0.03, -0.055], housing: [0.21, -0.1, 0], pad: [0, 0.0, 0], lid: [-0.165, 0.058, -0.05],
  water: [0.09, -0.1, 0], spring: [0.07, -0.09, 0], asph: [-0.5, -0.05, 0], wheel: [0.0, 0.4, -0.1], road: [3, 0.0, -1.8], studs: [9, 0.03, -0.05],
};
export const CAMS = {
  hook: {pos: [-0.6, 0.18, 0.8], look: [0.05, 0.02, -0.2], fov: 40},
  hook2: {pos: [-1.5, 0.55, 1.7], look: [0.6, 0.05, -0.6], fov: 40},
  road: {pos: [-2.4, 0.7, 1.0], look: [5, 0.0, -1.0], fov: 40},
  beam: {pos: [1.0, 0.32, 0.25], look: [-5, 0.1, -1.0], fov: 40},
  rain: {pos: [-1.6, 0.6, 2.2], look: [1.5, 0.05, -1.0], fov: 40},
  dive: {pos: [-0.3, 0.2, 1.3], look: [0, -0.04, -0.05], fov: 40},
  cut: {pos: [0.05, 0.03, 1.2], look: [0, -0.03, -0.03], fov: 40},
  cutL: {pos: [-0.2, 0.04, 0.52], look: [-0.15, 0.01, -0.04], fov: 40},
  water: {pos: [0.2, -0.02, 0.8], look: [0.06, -0.07, -0.03], fov: 40},
  cut2: {pos: [-0.04, 0.06, 1.1], look: [0, -0.02, -0.03], fov: 40},
  press: {pos: [-0.05, 0.16, 1.4], look: [0, 0.07, -0.05], fov: 40},
  final: {pos: [-1.5, 0.45, 0.35], look: [6, 0.05, -0.6], fov: 40},
  cover: {pos: [-0.45, 0.13, 0.95], look: [0, -0.02, -0.04], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {asph: '#686b74', asphTop: '#3c3f46', gravel: '#b4afa4', sand: '#ecd29a', soil: '#8f6d52', clay: '#cf8d5e', iron: '#56616c', ironCut: '#dde5ee',
    rubber: '#34363c', rubberCut: '#3d4048', rubberIn: '#5e636e', lidC: '#a0643c', paint: '#efeadf', grass: '#5f8f4a', grass2: '#6f9a52', hedge: '#3f6b3a', wallStone: '#a9a39a', carBody: '#b8433a', car2: '#3f6f9a', lensC: '#fff2c4', dirt: '#6b5434', drop: '#8fc6ee', moon: '#f4ecd0'});
  const {add, box, cyl, blob, tree, cloud} = K;
  const X0 = -200, X1 = 200;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, [{x0: -HX, x1: HX, y0: HB - 0.001, y1: 0.03}], 0, 0.5);
  // мелкие камни в основании дороги
  { const r = rnd(5); for (let i = 0; i < 120; i++) { const x = lerp(-3, 3, r()), y = lerp(-0.48, -0.12, r()), rr = 0.008 + r() * 0.012; if (Math.abs(x) < HX + 0.04) continue; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5, 0), i % 3 ? 'gravel' : 'stone', x, y, 0, {cast: false}); } }

  // ── дорога: асфальт вокруг корпуса (дырка под катафот), разметка, обочина, поля
  const plane = (x0, x1, z0, z1, y, role, o = {}) => { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); return add(g, role, (x0 + x1) / 2, y, (z0 + z1) / 2, {cast: false, ...o}); };
  const roadM = new THREE.MeshStandardMaterial({color: '#3c3f46', flatShading: true, roughness: 1});
  const rp = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, roadM); m.position.set((x0 + x1) / 2, 0.004, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };
  rp(X0, -HX, 0, LANE); rp(HX, X1, 0, LANE); rp(-HX, HX, -HZ, LANE);
  const paintM = new THREE.MeshStandardMaterial({color: '#efeadf', flatShading: true, roughness: 1});
  const cPaint = new THREE.Color('#efeadf'), cRoad = new THREE.Color('#3c3f46'), cRoadW = new THREE.Color('#2c3038');
  for (let x = -198; x < 198; x += 9) if (Math.abs(x + 4.5) > 1.6) { const g = new THREE.BoxGeometry(3, 0.006, 0.1); const m = new THREE.Mesh(g, paintM); m.position.set(x + 4.5 - 1.5, 0.007, -0.2); scene.add(m); }
  { const g = new THREE.BoxGeometry(396, 0.006, 0.1); const m = new THREE.Mesh(g, paintM); m.position.set(0, 0.007, LANE + 0.2); scene.add(m); }
  plane(-200, 200, LANE, -6.2, -0.02, 'grass');
  plane(-300, 300, -6.6, -320, -0.05, 'grass2');
  // каменная ограда вдоль дороги
  { const r = rnd(9); for (let x = -60; x < 60; x += 0.42) for (let k = 0; k < 3; k++) { const s = 0.17 + r() * 0.07; add(blob(s, (x * 7 + k) | 0, 0.3, 1.3, 1.35, 0.75, 0.9, 0), 'wallStone', x + r() * 0.15, 0.1 + k * 0.24, -6.4 + (r() - 0.5) * 0.08, {cast: k === 0, rot: [0, r() * 3, 0]}); }
    box(120, 0.12, 0.5, 'wallStone', 0, 0.78, -6.4, {r: 0.05, cast: false}); }
  // живые изгороди между полями и деревья
  for (const z of [-28, -55, -90]) box(260, 1.4, 1.2, 'hedge', 0, 0.62, z, {r: 0.4, cast: false});
  for (const x of [-70, -50, -30, 10]) box(1.2, 1.4, 22, 'hedge', x, 0.62, -17.5, {r: 0.4, cast: false});
  for (const [x, z, h] of [[-22, -12, 7], [6, -27, 8], [24, -14, 6.5], [-44, -27, 8], [38, -29, 9], [62, -54, 9], [-12, -54, 8], [16, -9, 5.5]]) tree(x, -0.05, z, h, h * 0.36, 70 + x);
  // ферма с горящими окнами
  const farm = new THREE.Group(); scene.add(farm); farm.position.set(30, -0.05, -40); farm.scale.setScalar(1.1);
  house(K, 0, -4, 4, {parent: farm, w: 7});
  hills(K, 'hillMid', -110, -200, (x, z) => 6 + 6 * Math.sin(x * 0.03 + 1) + 4 * Math.sin(x * 0.07), 6);
  hills(K, 'hillFar', -210, -300, (x, z) => 14 + 10 * Math.sin(x * 0.02 + 2), 8);
  // луна и облака
  add(new THREE.SphereGeometry(7, 16, 12), 'moon', -60, 70, -250, {cast: false, mat: {emissive: 1, ei: 1.2}});
  const clouds = [cloud(sky, -30, 40, -150, 4, 51), cloud(sky, 20, 46, -170, 5, 52), cloud(sky, 70, 38, -160, 3.5, 53)];
  // дорожный знак у обочины
  cyl(0.04, 0.04, 2.2, 'metal', 7, 1.1, -4.1, {seg: 6}); add(new THREE.CircleGeometry(0.4, 16), 'red', 7, 2.15, -4.07, {cast: false}); add(new THREE.CircleGeometry(0.31, 16), 'white', 7, 2.15, -4.06, {cast: false});

  // ── катафот в разрезе (половина z∈[−HZ, 0])
  const ironCast = {cast: false};
  box(2 * HX, IB - HB, HZ, 'iron', 0, (HB + IB) / 2, -HZ / 2, {r: 0.004, ...ironCast}); // дно
  box(2 * HX, 0.03 - HB, HZ - PZ - 0.003, 'iron', 0, (HB + 0.03) / 2 - 0.0, -(HZ + PZ + 0.003) / 2, {r: 0.004, ...ironCast}); // задняя стенка
  for (const s of [-1, 1]) {
    box(0.025, 0.02 - HB, HZ, 'iron', s * (HX - 0.0125), (HB + 0.02) / 2, -HZ / 2, {r: 0.004, ...ironCast}); // торцы
    const ramp = box(0.05, 0.022, HZ, 'iron', s * (HX + 0.012), 0.017, -HZ / 2, {r: 0.006, ...ironCast}); ramp.rotation.z = -s * 0.32; // скосы-«брови»
  }
  // срезанные грани корпуса — светлее (видно, что это разрез металла)
  { const m = K.M('ironCut'); const fr = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); const me = new THREE.Mesh(g, m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.0015); scene.add(me); };
    fr(-HX, HX, HB, IB); fr(-HX, -HX + 0.025, IB, 0.02); fr(HX - 0.025, HX, IB, 0.02); }
  // подушка, линзы, веки, пружины
  const pad = new THREE.Group(); scene.add(pad);
  box(2 * PX, PT - PB, PZ, 'rubber', 0, (PT + PB) / 2, -PZ / 2, {r: 0.012, parent: pad, cast: false});
  { const g = new THREE.PlaneGeometry(2 * PX - 0.012, PT - PB - 0.012); add(g, 'rubberCut', 0, (PT + PB) / 2, 0.0012, {parent: pad, cast: false}); }
  { const g = new THREE.PlaneGeometry(2 * PX - 0.05, PT - PB - 0.05); add(g, 'rubberIn', 0, (PT + PB) / 2 - 0.004, 0.0018, {parent: pad, cast: false}); }
  box(0.12, 0.02, PZ - 0.01, 'rubber', 0, PT + 0.004, -PZ / 2 - 0.002, {r: 0.008, parent: pad, cast: false}); // горбик сверху
  const lensM = new THREE.MeshStandardMaterial({color: '#fff2c4', emissive: new THREE.Color('#ffd98a'), emissiveIntensity: 0, roughness: 0.35, flatShading: true});
  const dirtM = new THREE.MeshStandardMaterial({color: '#6b5434', flatShading: true, roughness: 1, transparent: true, opacity: 1});
  const lids = [], dirts = [];
  for (const s of [-1, 1]) {
    // гнездо линзы и две линзы (передняя видна в срезе)
    box(0.03, 0.05, 0.1, 'rubber', s * (PX + 0.008), PT - 0.03, -0.055, {r: 0.01, parent: pad, cast: false});
    for (const z of [-0.03, -0.08]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8), lensM); l.position.set(s * (PX + 0.017), PT - 0.028, z); pad.add(l);
      for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(blob(0.007 + 0.002 * k, k + (s > 0 ? 10 : 0) + z * 100, 0.3, 1.3, 0.5, 1, 1, 0), dirtM); d.position.set(s * (PX + 0.04), PT - 0.022 - k * 0.008, z + (k - 1) * 0.008); pad.add(d); dirts.push(d); } }
    // веко: резиновый козырёк над линзой; при нажатии его кромка скатывается вниз по лицу линзы
    box(0.05, 0.01, PZ - 0.012, 'lidC', s * (PX + 0.025), PT + 0.003, -PZ / 2, {r: 0.004, parent: pad, cast: false});
    const lid = new THREE.Group(); lid.position.set(s * 0.179, PT + 0.004, 0); pad.add(lid);
    box(0.007, 1, PZ - 0.012, 'lidC', 0, -0.5, -PZ / 2, {r: 0.003, parent: lid, cast: false});
    lid.userData.s = s; lids.push(lid);
  }
  const springs = []; for (const x of [-0.075, 0.075]) springs.push(cyl(0.018, 0.018, 1, 'rubber', x, 0, -0.06, {seg: 10, cast: false}));
  // вода на дне корпуса
  const wM = new THREE.MeshStandardMaterial({color: '#4aa6f0', transparent: true, opacity: 0.8, roughness: 0.2, depthWrite: false});
  const water = new THREE.Mesh(new THREE.BoxGeometry(2 * HX - 0.054, 1, HZ - 0.03), wM); water.renderOrder = 6; scene.add(water);
  const dGeo = new THREE.IcosahedronGeometry(0.004, 0), dM = K.M('drop', {emissive: 1, ei: 0.25});
  const drops = []; for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(dGeo, dM); m.visible = false; scene.add(m); drops.push(m); }

  // ── ещё катафоты по осевой (простые: брови + подушка + светящиеся линзы)
  const far = []; for (let k = -12; k <= 12; k++) { if (k === 0) continue; const x = k * 9; const g = new THREE.Group(); g.position.set(x, 0, 0); scene.add(g);
    box(2 * HX, 0.022, HZ, 'iron', 0, 0.012, -HZ / 2, {r: 0.006, parent: g, cast: false}); box(2 * PX, 0.05, PZ, 'rubber', 0, 0.035, -PZ / 2, {r: 0.01, parent: g, cast: false});
    for (const s of [-1, 1]) for (const z of [-0.03, -0.08]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), lensM); l.position.set(s * (PX + 0.01), 0.04, z); g.add(l); }
    far.push(g); }
  // ореолы линз на дальних катафотах (видны как пунктир огней)
  const haloM = new THREE.SpriteMaterial({color: '#ffe3a0', transparent: true, opacity: 0, depthWrite: false});
  const halos = []; for (const g of far) { const sp = new THREE.Sprite(haloM); sp.position.set(-PX - 0.01, 0.045, -0.055); sp.scale.setScalar(0.22); g.add(sp); halos.push(sp); }
  const haloNear = new THREE.Sprite(haloM); haloNear.scale.setScalar(0.07); scene.add(haloNear);

  // ── машина (едет к +x, правое колесо идёт по осевой)
  const mkCar = (role) => { const car = new THREE.Group(); scene.add(car); const body = new THREE.Group(); car.add(body);
    box(3.9, 0.6, 1.72, role, 0, 0.62, 0, {parent: body, r: 0.16}); box(2.1, 0.55, 1.56, role, -0.25, 1.15, 0, {parent: body, r: 0.16});
    for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.17, s * 0.785, {parent: body, r: 0.02, cast: false});
    box(0.04, 0.38, 1.4, 'glassDark', 0.82, 1.17, 0, {parent: body, r: 0.02, cast: false, rot: [0, 0, 0.5]});
    for (const s of [-1, 1]) box(0.08, 0.14, 0.32, 'lamp', 1.93, 0.72, s * 0.6, {parent: body, r: 0.03, cast: false, mat: {emissive: 1, ei: 1.6}});
    for (const s of [-1, 1]) box(0.06, 0.1, 0.26, 'red', -1.94, 0.78, s * 0.62, {parent: body, r: 0.02, cast: false, mat: {emissive: 1, ei: 1.2}});
    box(0.1, 0.16, 1.6, 'metal', 1.98, 0.42, 0, {parent: body, r: 0.04});
    const wheels = []; for (const wx of [-1.25, 1.25]) for (const wz of [-0.84, 0.84]) { const w = new THREE.Group(); w.position.set(wx, 0.33, wz); car.add(w);
      cyl(0.33, 0.33, 0.2, 'tyre', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 16}); cyl(0.17, 0.17, 0.21, 'metal', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 10}); wheels.push(w); }
    // фары: прожектор вперёд по дороге
    const bm = new THREE.SpotLight('#ffe2a8', 0, 45, 0.42, 0.55, 1.2); bm.position.set(2.0, 0.7, 0); bm.target.position.set(14, 0, 0.3); car.add(bm, bm.target);
    car.userData = {wheels, bm}; car.position.set(-400, 0, -0.95); return car; };
  const cars = [mkCar('carBody'), mkCar('car2')];
  // отражённый луч: от линзы к водителю
  const rayM = new THREE.MeshBasicMaterial({color: '#ffe3a0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending});
  const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 1, 8, 1, true), rayM); ray.renderOrder = 9; scene.add(ray);
  // дождь
  const rainM = new THREE.MeshBasicMaterial({color: '#b8c8de', transparent: true, opacity: 0.5, depthWrite: false});
  const rain = []; { const r = rnd(41); const g = new THREE.BoxGeometry(0.006, 0.22, 0.006); for (let i = 0; i < 320; i++) { const m = new THREE.Mesh(g, rainM); m.userData.p = [lerp(-4, 6, r()), r(), lerp(-0.2, -5, r())]; m.rotation.z = 0.12; m.renderOrder = 9; m.visible = false; scene.add(m); rain.push(m); } }
  // круги от капель в луже на асфальте
  const ripM = new THREE.MeshBasicMaterial({color: '#9fb4cc', transparent: true, opacity: 0, depthWrite: false});
  const rips = []; { const r = rnd(43); for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 16), ripM.clone()); m.rotation.x = -Math.PI / 2; m.userData.p = [lerp(-2.5, 4, r()), lerp(-0.4, -3.2, r()), r()]; m.renderOrder = 7; scene.add(m); rips.push(m); } }

  const R = 0.33, wv = new THREE.Vector3();
  // расписание машин по общему времени ролика t (с): отрезки из ключей [t, x, v], между ключами — кубика Эрмита (скорость без рывков)
  const SCHED = [
    [[[0, -4.5, 2.0], [4.2, 4.0, 2.4], [24, 62, 3.4]], [[24, -22, 3.0], [30.5, -1.25, 0], [34.5, -1.25, 0], [39, 1.25, 0], [40.5, 1.25, 0], [49, 24, 4.5]], [[49.5, -25, 6], [64, 62, 6]]],
    [[[11, -26, 3], [38, 55, 3]], [[40, -22, 3.4], [64, 59.6, 3.4]]],
  ];
  const herm = (k, t) => { for (let i = 0; i < k.length - 1; i++) { const [t0, x0, v0] = k[i], [t1, x1, v1] = k[i + 1]; if (t >= t0 && t <= t1) { const T = t1 - t0, u = (t - t0) / T, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * x0 + (u3 - 2 * u2 + u) * T * v0 + (-2 * u3 + 3 * u2) * x1 + (u3 - u2) * T * v1; } } return null; };
  const carX = (ci, t) => { for (const seg of SCHED[ci]) { const x = herm(seg, t); if (x !== null) return x; } return -400; };
  // q: car, car2 — x центра машин; glow 0..1 — линзы светятся (в свете фар); beam 0..1 — конусы фар; ray 0..1 — отражённый луч к водителю;
  // press 0..1 — ручное вдавливание (плюс к колесу); dirt 0..1 — грязь на линзах; water 0..1 — вода на дне; rain 0..1; wet 0..1 — мокрая дорога
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.05 * i); });
    // машины и вдавливание от колеса
    let pr = 0;
    [q.car ?? carX(0, t), q.car2 ?? carX(1, t)].forEach((cx, ci) => { const car = cars[ci]; car.position.x = cx; car.visible = cx > -150 && cx < 150;
      car.userData.wheels.forEach((w) => { w.rotation.z = -cx / R; }); car.userData.bm.intensity = 9 * (q.beam ?? 1);
      for (const wx of [-1.25, 1.25]) { const xw = cx + wx, d = Math.max(0, Math.abs(xw) - PX); if (d < R) { const allow = R - Math.sqrt(R * R - d * d); pr = Math.max(pr, (PT + 0.004 - allow) / DROP); } } });
    pr = Math.min(1, Math.max(pr, q.press ?? 0, 0));
    const py = -DROP * pr; pad.position.y = py;
    lids.forEach((l) => { l.scale.y = 0.004 + 0.056 * sm(pr * 1.25); });
    springs.forEach((m) => { const top = PB + py - 0.002, h = top - IB; m.scale.y = Math.max(0.001, h); m.position.y = IB + h / 2; });
    // грязь
    const dr = q.dirt ?? 0; dirts.forEach((d, i) => { const k = sm(dr * 3 - (i % 3) * 0.6); d.visible = k > 0.02; d.scale.setScalar(Math.max(0.001, k)); });
    // свечение линз
    const gl = (q.glow ?? 0) * (1 - 0.75 * dr); lensM.emissiveIntensity = 1.6 * gl * (1 - 0.8 * pr);
    haloM.opacity = 0.85 * (q.glow ?? 0) * (q.halo ?? 1); halos.forEach((h, i) => { h.visible = (q.glow ?? 0) > 0.02; });
    haloNear.position.set(-0.178, PT - 0.028 + py, -0.03); haloNear.visible = (q.glow ?? 0) > 0.02 && (q.halo ?? 1) > 0.02 && pr < 0.6;
    // вода и брызги (подушка ныряет в воду)
    const wl = q.water ?? 0, wh = Math.max(0.001, 0.04 * wl); water.visible = wl > 0.02; water.scale.y = wh; water.position.set(0, IB + 0.001 + wh / 2, -(HZ - 0.03) / 2 + 0.0025);
    drops.forEach((m, i) => { const s = i % 2 ? 1 : -1, u = ((t * 1.6 + i / drops.length) % 1 + 1) % 1, a = i * 1.9;
      m.position.set(s * (0.16 + 0.02 * Math.sin(a)), IB + 0.04 * wl + u * (PT - 0.02 + py - IB - 0.04 * wl), -0.02 - 0.06 * ((i * 0.37) % 1)); m.visible = wl > 0.3 && pr > 0.35; });
    // отражённый луч: от ближней линзы к глазам водителя первой машины
    const ro = q.ray ?? 0; ray.visible = ro > 0.02; if (ray.visible) { const a = new THREE.Vector3(-PX - 0.03, PT - 0.028 + py, -0.03), b = new THREE.Vector3((q.car2 ?? carX(1, t)) + 0.3, 1.2, -1.3);
      const L = a.distanceTo(b), u = sm(ro); const e = a.clone().lerp(b, u); ray.scale.set(1, Math.max(0.001, L * u), 1); ray.position.copy(a).lerp(e, 0.5); wv.subVectors(b, a).normalize(); ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wv); rayM.opacity = 0.5 * ro; }
    // дождь, мокрая дорога, разметка тонет
    const rn = q.rain ?? 0, wt = q.wet ?? 0;
    rain.forEach((m, i) => { const [x, ph, z] = m.userData.p, y = 3 - (((ph * 3 + t * 7) % 3 + 3) % 3); m.position.set(x + (3 - y) * 0.12, y, z); m.visible = i / rain.length < rn && y > 0.05; });
    rips.forEach((m, i) => { const [x, z, ph] = m.userData.p, u = ((t * 1.3 + ph) % 1 + 1) % 1; m.position.set(x, 0.012, z); m.scale.setScalar(0.01 + 0.07 * u); m.material.opacity = 0.5 * (1 - u) * rn; m.visible = rn > 0.05; });
    roadM.color.copy(cRoad).lerp(cRoadW, wt); roadM.roughness = 1 - 0.7 * wt; paintM.color.copy(cPaint).lerp(cRoadW, 0.85 * (q.sink ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
