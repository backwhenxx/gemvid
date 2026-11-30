// @ts-nocheck
// Мир «Гидрант Нью-Йорка» (01.12): срез z=0 по тротуару. Гидрант на краю среза: над землёй целый, под землёй — «сухой» ствол
// в разрезе, внизу клапан на магистрали (1,5 м), шток от гайки до клапана, дренаж в щебень. За гидрантом — улица, такси,
// кирпичные дома с пожарными лестницами, дальше — силуэт Манхэттена на земле до горизонта.
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, hash3} from '../kit';

export const NEAR = 0.6;
const CURB = -1.0, ROAD = -0.15, FAR = -9.6; // край тротуара, уровень дороги, дальний бордюр
const BR = 0.15, BOT = -1.5, VY = -1.49, MAINY = -2.02, MR = 0.3; // ствол: радиус, низ; клапан; магистраль
const B = [() => 0, () => -0.15, (x) => -0.55 + 0.02 * Math.sin(x * 2.3), (x) => -1.25 + 0.04 * Math.sin(x * 1.1 + 1), (x) => -3.3 + 0.12 * Math.sin(x * 0.5 + 2), () => -6];
const LAYERS = ['concrete', 'gravel', 'sand', 'soil', 'clay'];

export const T = {
  hydrant: [0, 0.62, 0.13], nozzle: [0.27, 0.44, 0], main: [-1.6, MAINY + 0.1, MR], valve: [0, VY - 0.02, 0.13], stem: [0, -0.75, 0.03],
  nut: [0, 0.9, 0], drain: [0.42, -1.52, 0.08], frost: [-1.3, -1.0, 0.05], flange: [0.1, 0.05, 0.16], barrel: [0, -0.9, 0.0],
  street: [-2, 0.2, -5], h2: [0.5, 0.75, -10.1], cap: [0.32, 0.45, 0.05], house: [-3, 6, -11.5], stub: [0, 0.06, 0.15],
};
export const CAMS = {
  hook: {pos: [1.0, 1.0, 6.6], look: [0.85, 0.2, 0], fov: 40},
  dry: {pos: [0.7, -0.1, 3.9], look: [0.05, -0.4, 0], fov: 40},
  main: {pos: [0.6, -1.15, 3.6], look: [0, -1.7, 0], fov: 40},
  frost: {pos: [0.4, -0.5, 5.6], look: [0, -0.95, 0], fov: 40},
  frost2: {pos: [0.25, -0.55, 4.5], look: [0, -0.75, 0], fov: 40},
  valve: {pos: [0.75, -1.15, 2.1], look: [0, -1.5, 0], fov: 40},
  nut: {pos: [0.9, 1.55, 2.0], look: [0, 0.8, 0], fov: 40},
  rise: {pos: [1.25, -0.25, 3.7], look: [0.05, -0.6, 0], fov: 40},
  drain: {pos: [1.0, -1.15, 2.4], look: [0.22, -1.52, 0], fov: 40},
  street: {pos: [-1.2, 1.7, 6.2], look: [-3.0, 0.35, -1.6], fov: 40},
  crash: {pos: [1.3, 1.1, 4.8], look: [-0.3, 0.3, -0.5], fov: 40},
  broken: {pos: [0.9, -0.05, 4.4], look: [0.3, -0.4, 0], fov: 40},
  summer: {pos: [2.0, 1.0, 4.6], look: [0.6, 0.4, -0.3], fov: 40},
  across: {pos: [2.8, 1.6, 0.5], look: [0.8, 0.5, -9.4], fov: 40},
  across2: {pos: [2.3, 1.2, -4.2], look: [0.6, 0.55, -9.6], fov: 40},
  final: {pos: [3.8, 3.0, 11.5], look: [0, 1.6, -6], fov: 40},
  cover: {pos: [2.5, 0.9, 3.7], look: [0.55, -0.25, 0], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {concrete: '#cfcac0', gravel: '#9a968e', sand: '#e8cf98', soil: '#8a6a50', clay: '#c98a5c', hyd: '#c8372d', hydDark: '#9e2a22',
    taxi: '#f2c230', nybrick: '#a8553f', brown: '#7e4a3a', iron: '#4f565e', main: '#5a6f86', drop: '#3f95dd', walk: '#c9c4ba', curb: '#b3aea4', lane: '#f2c230', sign: '#2f7a4a'});
  const {add, box, cyl, blob, pipe, tree, cloud} = K;
  const X0 = -30, X1 = 30;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, [{x0: -BR, x1: BR, y0: BOT - 0.24, y1: 0.02}], 0, 0.05);
  // камни в срезе (мимо ствола и дренажа)
  { const r = rnd(5);
    for (let i = 0; i < 160; i++) { const x = lerp(-12, 12, r()), y = lerp(-0.52, -0.18, r()), rr = 0.025 + r() * 0.03; if (Math.abs(x) < 0.3) continue; add(blob(rr, i, 0.25, 1.3, 1.2, 0.8, 0.5, 0), i % 3 ? 'gravel' : 'stone', x, y, 0, {cast: false}); }
    for (let i = 0; i < 40; i++) { const x = lerp(-12, 12, r()), y = lerp(-3.0, -1.4, r()), rr = 0.06 + r() * 0.08; if (Math.abs(x) < 0.9 || Math.abs(y - MAINY) < 0.42) continue; add(blob(rr, i + 300, 0.25, 1.3, 1.25, 0.8, 0.5, 0), 'stone', x, y, 0, {cast: false, rot: [0, 0, r() * 3]}); }
    for (let i = 0; i < 30; i++) { const x = lerp(-12, 12, r()), y = lerp(-5.6, -3.6, r()), rr = 0.12 + r() * 0.15; add(blob(rr, i + 500, 0.25, 1.3, 1.25, 0.8, 0.5), 'stone', x, y, 0, {cast: false, rot: [0, 0, r() * 3]}); } }
  // дренажная подушка из щебня справа от низа ствола
  { const r = rnd(11); for (let i = 0; i < 46; i++) { const x = lerp(0.17, 0.62, r()), y = lerp(-1.72, -1.28, r()), rr = 0.03 + r() * 0.025; add(blob(rr, i + 700, 0.25, 1.3, 1.2, 0.85, 0.55, 0), i % 4 ? 'gravel' : 'pebble', x, y, 0.0, {cast: false}); } }

  // ── поверхности: тротуар у среза, бордюр, дорога, дальний тротуар, земля до горизонта
  const plane = (x0, x1, z0, z1, y, role) => { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); return add(g, role, (x0 + x1) / 2, y, (z0 + z1) / 2, {cast: false}); };
  const walkMat = new THREE.MeshStandardMaterial({color: '#c9c4ba', flatShading: true, roughness: 1});
  { const g = new THREE.PlaneGeometry(X1 - X0, -CURB); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, walkMat); m.position.set(0, 0, CURB / 2); m.receiveShadow = true; scene.add(m); }
  box(X1 - X0, 0.17, 0.2, 'curb', 0, -0.075, CURB + 0.1 - 0.001, {r: 0.03, cast: false});
  const roadG = new THREE.PlaneGeometry(X1 - X0 + 40, CURB - FAR); roadG.rotateX(-Math.PI / 2); const roadM = new THREE.MeshStandardMaterial({color: '#5d6170', flatShading: true, roughness: 1});
  { const m = new THREE.Mesh(roadG, roadM); m.position.set(0, ROAD, (CURB + FAR) / 2); m.receiveShadow = true; scene.add(m); }
  for (const dz of [-0.09, 0.09]) box(70, 0.03, 0.1, 'lane', 0, ROAD + 0.02, (CURB + FAR) / 2 + dz, {r: 0.01, cast: false});
  for (let x = -34; x < 34; x += 4) for (const zz of [-3.2, -7.4]) box(2, 0.03, 0.12, 'white', x, ROAD + 0.02, zz, {r: 0.01, cast: false});
  box(70, 0.17, 0.2, 'curb', 0, -0.075, FAR - 0.1, {r: 0.03, cast: false});
  plane(-35, 35, FAR - 0.2, -13.5, 0, 'walk');
  plane(-300, 300, -13.4, -320, -0.3, 'concrete');
  // люк на дороге и решётка у бордюра
  cyl(0.38, 0.38, 0.03, 'iron', 2.6, ROAD + 0.015, -4.6, {seg: 16, cast: false});
  box(0.8, 0.03, 0.4, 'iron', -4.5, ROAD + 0.015, CURB - 0.3, {r: 0.01, cast: false});

  // ── гидрант: неподвижный низ (ствол в разрезе, нижний фланец) и верх, который может отломиться
  const halfCyl = (r, h, role, x, y, z, seg = 16) => cyl(r, r, h, role, x, y, z, {open: true, ts: Math.PI / 2, tl: Math.PI, seg, mat: {side: THREE.DoubleSide}});
  halfCyl(BR, -BOT, 'hydDark', 0, BOT / 2, 0);
  halfCyl(BR, 0.22, 'iron', 0, BOT - 0.11, 0); // «башмак» над магистралью
  for (const s of [-1, 1]) box(0.03, -BOT + 0.22, 0.03, 'iron', s * (BR + 0.005), (BOT - 0.22) / 2, 0.012, {r: 0.005, cast: false});
  cyl(0.19, 0.19, 0.035, 'hydDark', 0, 0.018, 0, {seg: 16}); // нижний фланец
  const bolts = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; bolts.push(cyl(0.018, 0.018, 0.05, 'iron', Math.cos(a) * 0.165, 0.045, Math.sin(a) * 0.165, {seg: 6})); }
  // магистраль вдоль улицы и тройник к стволу
  const mainPipe = pipe([[X0, MAINY, 0], [X1, MAINY, 0]], MR, 'main', {});
  cyl(0.17, 0.17, 0.14, 'main', 0, MAINY + MR + 0.02, -0.05, {seg: 12});
  for (const x of [-6, 6]) cyl(MR + 0.04, MR + 0.04, 0.12, 'iron', x, MAINY, 0, {rot: [0, 0, Math.PI / 2], seg: 14}); // муфты
  // клапан: резиновая тарелка + шток
  const valve = new THREE.Group(); scene.add(valve);
  cyl(0.13, 0.12, 0.05, 'dark', 0, 0, 0, {parent: valve, seg: 14});
  cyl(0.06, 0.06, 0.04, 'iron', 0, 0.045, 0, {parent: valve, seg: 8});
  const stemLow = box(0.036, 1, 0.036, 'metal', 0, 0, 0, {r: 0.008, cast: false});
  // седло клапана (кольцо в срезе)
  for (const s of [-1, 1]) box(0.035, 0.03, 0.04, 'metal', s * 0.125, VY + 0.03, 0.0, {r: 0.005, cast: false});

  const top = new THREE.Group(); scene.add(top); // пивот у земли справа (опрокидывается к +x)
  const PIV = [0.2, 0.0, 0];
  top.position.set(...PIV);
  const o = (x, y, z) => [x - PIV[0], y - PIV[1], z - PIV[2]];
  { const at = (role, g, x, y, z, opt = {}) => add(g, role, ...o(x, y, z), {parent: top, ...opt});
    at('hyd', new THREE.CylinderGeometry(0.19, 0.19, 0.035, 16), 0, 0.072, 0); // верхний фланец
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; at('iron', new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), Math.cos(a) * 0.165, 0.1, Math.sin(a) * 0.165); }
    at('hyd', new THREE.CylinderGeometry(0.13, 0.14, 0.56, 16), 0, 0.37, 0);
    at('hyd', new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), 0, 0.66, 0);
    at('hyd', new THREE.CylinderGeometry(0.1, 0.15, 0.12, 16), 0, 0.745, 0);
    at('hyd', new THREE.SphereGeometry(0.1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.8, 0);
    // боковые патрубки с крышками и передний большой
    for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.048, 0.052, 0.13, 12); g.rotateZ(Math.PI / 2); at('hyd', g, s * 0.18, 0.44, 0);
      const c = new THREE.CylinderGeometry(0.058, 0.058, 0.05, 6); c.rotateZ(Math.PI / 2); at('metal', c, s * 0.26, 0.44, 0); }
    { const g = new THREE.CylinderGeometry(0.07, 0.075, 0.12, 12); g.rotateX(Math.PI / 2); at('hyd', g, 0, 0.42, 0.17);
      const c = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 6); c.rotateX(Math.PI / 2); at('metal', c, 0, 0.42, 0.24); }
    // цепочки крышек — тонкие дуги
    for (const s of [-1, 1]) at('iron', new THREE.TorusGeometry(0.06, 0.006, 4, 10, Math.PI), s * 0.2, 0.37, 0.07, {cast: false}); }
  const nut = new THREE.Group(); nut.position.set(...o(0, 0.9, 0)); top.add(nut);
  cyl(0.045, 0.045, 0.07, 'metal', 0, 0, 0, {parent: nut, seg: 5});
  // насадка-разбрызгиватель на правом патрубке
  const capS = new THREE.Group(); capS.position.set(...o(0.29, 0.44, 0)); top.add(capS);
  { const g = new THREE.CylinderGeometry(0.05, 0.075, 0.08, 12); g.rotateZ(-Math.PI / 2); add(g, 'metal', 0.02, 0, 0, {parent: capS}); add(new THREE.BoxGeometry(0.02, 0.1, 0.16), 'dark', 0.065, 0.02, 0, {parent: capS}); }
  // второй гидрант через улицу (целый): копия верха, патрубок смотрит на дорогу (+z)
  const X2 = 0.5, Z2 = -10.1;
  const g2 = new THREE.Group(); g2.position.set(X2, 0, Z2); g2.rotation.y = -Math.PI / 2; scene.add(g2);
  const capIdx = top.children.indexOf(capS);
  const h2 = top.clone(); h2.position.set(...PIV); g2.add(h2); const cap2 = h2.children[capIdx];
  cyl(0.19, 0.19, 0.035, 'hydDark', 0, 0.018, 0, {seg: 16, parent: g2});
  // обломки при ударе
  const chips = []; for (let i = 0; i < 8; i++) chips.push(add(blob(0.025 + 0.01 * (i % 3), i + 900, 0.3, 1.3, 1.2, 0.8, 0.6, 0), i % 2 ? 'hyd' : 'concrete', 0, 0, 0, {cast: false}));

  // ── вода: в стволе (задняя полуцилиндрическая стенка + передняя плоскость), лёд
  const wMat = new THREE.MeshStandardMaterial({color: '#3f95dd', transparent: true, opacity: 0.82, roughness: 0.3, depthWrite: false, side: THREE.DoubleSide});
  const wBody = new THREE.Mesh(new THREE.CylinderGeometry(BR - 0.012, BR - 0.012, 1, 16, 1, true, Math.PI / 2, Math.PI), wMat); wBody.renderOrder = 5; scene.add(wBody);
  const wFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * BR - 0.03, 1), wMat); wFront.position.z = 0.012; wFront.renderOrder = 5; scene.add(wFront);
  const cWater = new THREE.Color('#3f95dd'), cIce = new THREE.Color('#d6ecf7');
  const iceB = []; { const r = rnd(21); for (let i = 0; i < 9; i++) iceB.push(add(blob(0.05 + r() * 0.03, i + 950, 0.35, 1.4, 1.0, 1.3, 0.8, 0), 'ice', (i % 2 ? 1 : -1) * (BR + 0.01), lerp(-0.9, -0.12, i / 8), 0.02, {cast: false})); }
  // промерзание: белёсая плёнка на срезе сверху вниз и пунктир границы
  const frostM = new THREE.MeshBasicMaterial({color: '#eef6ff', transparent: true, opacity: 0.38, depthWrite: false});
  const frostP = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, 1), frostM); frostP.position.z = 0.03; frostP.renderOrder = 4; scene.add(frostP);
  const fl = new THREE.Group(); scene.add(fl); const fdash = [];
  for (let x = -10; x < 10; x += 0.5) if (Math.abs(x + 0.15) > 0.3) fdash.push(box(0.3, 0.045, 0.04, 'cold', x + 0.15, 0, 0.05, {r: 0.01, cast: false, parent: fl}));

  // ── бусины воды: магистраль (вдоль x), подъём по стволу, струя, веер насадки, дренаж
  const dGeo = new THREE.IcosahedronGeometry(0.035, 0), dMat = K.M('drop');
  const beads = (n, s = 1) => { const L = []; for (let i = 0; i < n; i++) { const m = add(dGeo, 'drop', 0, 0, 0, {material: dMat, cast: false}); m.scale.setScalar(s); m.visible = false; L.push(m); } return L; };
  const mainB = beads(90, 1.3), jet2B = beads(70, 1.6), fan2B = beads(60, 0.9), splash2 = beads(16, 1.2), riseB = beads(16, 1.0), jetB = beads(70, 1.6), fanB = beads(60, 0.8), drainB = beads(10, 1.0), splash = beads(16, 1.2);

  // ── такси (едет по полосе у бордюра и бьёт гидрант)
  const car = new THREE.Group(); scene.add(car); const body = new THREE.Group(); car.add(body);
  box(3.9, 0.6, 1.72, 'taxi', 0, 0.62, 0, {parent: body, r: 0.16});
  box(2.1, 0.55, 1.56, 'taxi', -0.25, 1.15, 0, {parent: body, r: 0.16});
  for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.17, s * 0.785, {parent: body, r: 0.02, cast: false});
  box(0.04, 0.38, 1.4, 'glassDark', 0.82, 1.17, 0, {parent: body, r: 0.02, cast: false, rot: [0, 0, 0.5]});
  box(0.5, 0.16, 0.24, 'white', -0.25, 1.5, 0, {parent: body, r: 0.04});
  for (const s of [-1, 1]) box(0.08, 0.12, 0.3, 'lamp', 1.93, 0.7, s * 0.6, {parent: body, r: 0.03, cast: false, mat: {emissive: 1, ei: 0.6}});
  box(0.1, 0.16, 1.6, 'metal', 1.98, 0.42, 0, {parent: body, r: 0.04}); // бампер
  const wheels = [];
  for (const wx of [-1.25, 1.25]) for (const wz of [-0.78, 0.78]) { const w = new THREE.Group(); w.position.set(wx, 0.34, wz); car.add(w);
    cyl(0.34, 0.34, 0.22, 'tyre', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 14}); cyl(0.17, 0.17, 0.24, 'metal', 0, 0, 0, {parent: w, rot: [Math.PI / 2, 0, 0], seg: 10}); wheels.push(w); }
  // припаркованные такси и машины у дальнего бордюра
  const parked = (x, role) => { const c = new THREE.Group(); c.position.set(x, ROAD, FAR + 1.1); scene.add(c); c.rotation.y = Math.PI;
    box(3.9, 0.6, 1.72, role, 0, 0.62, 0, {parent: c, r: 0.16}); box(2.1, 0.55, 1.56, role, -0.25, 1.15, 0, {parent: c, r: 0.16});
    for (const s of [-1, 1]) box(1.8, 0.4, 0.04, 'glassDark', -0.25, 1.17, s * 0.785, {parent: c, r: 0.02, cast: false});
    for (const wx of [-1.25, 1.25]) for (const wz of [-0.78, 0.78]) cyl(0.34, 0.34, 0.22, 'tyre', wx, 0.34, wz, {parent: c, rot: [Math.PI / 2, 0, 0], seg: 12}); };
  parked(-9, 'taxi'); parked(-3.5, 'carBody'); parked(5.5, 'taxi'); parked(12, 'red');

  // ── дома: кирпичные «браунстоуны» с пожарными лестницами, за ними высотки до горизонта
  const building = (x0, x1, z0, z1, fl, role, o2 = {}) => {
    const W = x1 - x0, D = z1 - z0, H = fl * 3.2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    box(W, H, D, role, cx, H / 2, cz, {r: 0.05});
    box(W + 0.4, 0.45, D + 0.4, o2.trim ?? 'stone', cx, H + 0.1, cz, {r: 0.05});
    const nc = Math.max(2, Math.round(W / 2.1));
    for (let f = 0; f < fl; f++) { const y = f * 3.2 + 1.8;
      for (let c = 0; c < nc; c++) { if (f === 0 && c === 0) continue; box(1.0, 1.55, 0.2, 'glass', x0 + (c + 0.5) * W / nc, y, z1 + 0.06, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}});
        box(1.25, 0.14, 0.32, o2.trim ?? 'stone', x0 + (c + 0.5) * W / nc, y - 0.88, z1 + 0.1, {r: 0.02, cast: false}); }
      if (o2.esc && f > 0) { const ex = x0 + W * 0.62; box(W * 0.5, 0.08, 1.0, 'iron', ex, f * 3.2 + 0.1, z1 + 0.6, {r: 0.01, cast: false}); box(W * 0.5, 0.05, 0.05, 'iron', ex, f * 3.2 + 1.0, z1 + 1.08, {r: 0.01, cast: false});
        for (let k = 0; k < 5; k++) box(0.04, 0.9, 0.04, 'iron', ex - W * 0.25 + k * W * 0.125, f * 3.2 + 0.55, z1 + 1.08, {r: 0.005, cast: false});
        const st = box(2.6, 0.07, 0.45, 'iron', ex, f * 3.2 - 1.5, z1 + 0.75, {r: 0.01, cast: false}); st.rotation.z = (f % 2 ? 1 : -1) * 0.85; } }
    box(1.4, 2.4, 0.2, 'door', x0 + W / (2 * nc), 1.2, z1 + 0.06, {r: 0.02});
    box(2.2, 0.25, 1.2, o2.trim ?? 'stone', x0 + W / (2 * nc), 0.12, z1 + 0.6, {r: 0.03}); // крыльцо
  };
  const row = [[-26, -18.5, 5, 'nybrick'], [-18.4, -11, 6, 'brown'], [-10.9, -3.5, 5, 'nybrick'], [-3.4, 4, 6, 'brown'], [4.1, 11.5, 5, 'nybrick'], [11.6, 19, 6, 'brown'], [19.1, 27, 5, 'nybrick']];
  row.forEach(([a, b, f, role], i) => building(a, b, -21, -13.6, f, role, {esc: true, trim: i % 2 ? 'white' : 'stone'}));
  // водяные баки на крышах (как в Нью-Йорке)
  for (const [x, f] of [[-14.5, 6], [8, 5], [22.5, 5]]) { const y = f * 3.2 + 0.3; for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) box(0.12, 1.6, 0.12, 'iron', x + dx, y + 0.8, -17 + dz, {r: 0.02});
    cyl(1.1, 1.1, 2.0, 'wood', x, y + 2.6, -17, {seg: 14}); add(new THREE.ConeGeometry(1.25, 0.8, 14), 'woodDark', x, y + 4.0, -17); }
  // далёкий Манхэттен: высотки с окнами-полосами на земле, дымка у горизонта даёт look
  { const r = rnd(77); for (let i = 0; i < 46; i++) { const x = lerp(-150, 150, r()), z = lerp(-70, -230, r()), w = 8 + r() * 10, h = 30 + r() * 90 * (1 - Math.abs(x) / 220);
      const role = ['concrete', 'stone', 'walk', 'casing'][i % 4]; box(w, h, w, role, x, h / 2 - 0.3, z, {r: 0.1, cast: false});
      for (let y = 4; y < h - 3; y += 4) box(w + 0.2, 1.2, w + 0.2, 'glassDark', x, y, z, {r: 0.05, cast: false}); }
    // шпиль-ориентир
    box(14, 120, 14, 'stone', 18, 59.7, -160, {cast: false}); box(9, 30, 9, 'stone', 18, 134, -160, {cast: false}); cyl(0.6, 2.2, 26, 'metal', 18, 162, -160, {cast: false}); }

  // ── уличные мелочи: фонари, деревья в лунках, урна, знак
  const lamp = (x, z) => { cyl(0.06, 0.09, 4.2, 'iron', x, 2.1, z, {seg: 8}); box(0.9, 0.08, 0.08, 'iron', x + 0.4, 4.15, z, {r: 0.02});
    const l = box(0.4, 0.14, 0.24, 'lamp', x + 0.8, 4.05, z, {r: 0.04, mat: {emissive: 1, ei: 1}}); void l; };
  lamp(-5.5, -0.55); lamp(7.5, -0.55); lamp(-12, FAR - 1.0); lamp(10, FAR - 1.0);
  for (const x of [-15, -6.5, 2.5, 13.5]) { box(1.1, 0.06, 1.1, 'soil', x, 0.03, FAR - 1.1, {r: 0.01, cast: false}); tree(x, 0.02, FAR - 1.1, 2.6, 0.95, 31 + x * 3); }
  cyl(0.24, 0.21, 0.75, 'sign', -2.2, 0.38, -0.45, {seg: 12}); cyl(0.26, 0.26, 0.05, 'iron', -2.2, 0.78, -0.45, {seg: 12});
  { cyl(0.035, 0.035, 3.0, 'iron', 3.2, 1.5, -0.6, {seg: 6}); box(1.0, 0.24, 0.04, 'sign', 3.55, 2.8, -0.6, {r: 0.02}); box(0.04, 0.24, 1.0, 'sign', 3.2, 2.5, -0.95, {r: 0.02}); }
  const clouds = [cloud(sky, -14, 26, -60, 2.6, 51), cloud(sky, 12, 32, -70, 3.0, 52), cloud(sky, 30, 24, -55, 2.2, 53), cloud(sky, -32, 30, -66, 2.4, 54)];

  // ── снег
  const flakes = []; { const fg = new THREE.IcosahedronGeometry(0.03, 0), fm = K.M('white', {emissive: 1, ei: 0.35}); const r = rnd(41);
    for (let i = 0; i < 150; i++) { const m = new THREE.Mesh(fg, fm); m.userData.p = [lerp(-5, 5, r()), r(), lerp(-6, 2.5, r()), r() * 6.28]; m.visible = false; scene.add(m); flakes.push(m); } }
  const cWalk = new THREE.Color('#c9c4ba'), cSnow = new THREE.Color('#eef2f8'), cRoad = new THREE.Color('#5d6170'), cRoadS = new THREE.Color('#8a90a0');

  // q: lvl — уровень воды в стволе (−1.49 … 0); open 0..1 — клапан открыт (шток вниз, гайка крутится); jet 0..1 — струя из патрубка;
  // cap 0..1 — насадка и веер; drain 0..1 — дренаж течёт; flow 0..1 — бусины в магистрали; frost — глубина промерзания (м), 0 — нет;
  // ice 0..1 — вода в стволе стала льдом (гипотетически); winter 0..1 — снег; car — x такси (центр), carZ; brk 0..1 — верх отломан
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.05 * i); });
    const op = q.open ?? 0, brk = q.brk ?? 0;
    // клапан и шток
    const vy = VY - 0.12 * op; valve.position.set(0, vy, 0);
    const sTop = brk > 0.02 ? 0.0 : 0.85; stemLow.scale.y = sTop - vy - 0.03; stemLow.position.y = (sTop + vy + 0.03) / 2;
    nut.rotation.y = -op * 9;
    // вода в стволе
    const L = Math.min(0, q.lvl ?? BOT), h = Math.max(0.002, L - VY - 0.03); const show = L > VY + 0.04;
    wBody.visible = wFront.visible = show; wBody.scale.y = h; wFront.scale.y = h; wBody.position.y = wFront.position.y = VY + 0.03 + h / 2;
    const ic = q.ice ?? 0; wMat.color.copy(cWater).lerp(cIce, ic); wMat.opacity = lerp(0.82, 0.95, ic);
    iceB.forEach((m, i) => { const s = sm((ic - i * 0.06) / 0.4); m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.02; });
    // промерзание
    const fr = q.frost ?? 0; frostP.visible = fl.visible = fr > 0.02; frostP.scale.y = Math.max(0.001, fr); frostP.position.y = -fr / 2; fl.position.y = -fr;
    fdash.forEach((d, i) => { d.visible = fr > 0.02; });
    const w = q.winter ?? 0; walkMat.color.copy(cWalk).lerp(cSnow, w); roadM.color.copy(cRoad).lerp(cRoadS, w * 0.6);
    flakes.forEach((m, i) => { const [x0, ph, z, a] = m.userData.p, y = 4 - (((ph * 4.5 + t * 0.5) % 4.5 + 4.5) % 4.5), x = x0 + 0.2 * Math.sin(t * 0.7 + a); m.position.set(x, y, z); m.visible = i / flakes.length < w && y > (z > CURB ? 0.03 : ROAD + 0.03); });
    // магистраль: всегда под давлением
    const fw = q.flow ?? 1, mc = mainPipe.userData.curve;
    mainB.forEach((m, i) => { const u = ((t * 0.012 + i / mainB.length) % 1 + 1) % 1, p = mc.getPointAt(u); m.position.set(p.x, p.y + 0.12 * Math.sin(i * 2.7), MR + 0.02); m.visible = fw > 0.02 && i / mainB.length < fw * 1.05 && Math.abs(p.x) < 14; });
    // подъём по стволу при открытом клапане
    riseB.forEach((m, i) => { const u = ((t * 0.9 + i / riseB.length) % 1 + 1) % 1, y = VY + u * (Math.min(L, -0.05) - VY); m.position.set(0.07 * Math.sin(i * 2.1), y, 0.04); m.visible = op > 0.3 && brk < 0.02 && show && y < L - 0.03; });
    // струя из правого патрубка (без насадки)
    const je = (q.jet ?? 0) * (brk > 0.02 ? 0 : 1);
    jetB.forEach((m, i) => { const u = ((t * 1.3 + i / jetB.length) % 1 + 1) % 1, sp = 0.05 * Math.sin(i * 5.3);
      m.position.set(0.3 + u * 2.2 * (0.6 + 0.4 * je), 0.44 + 0.55 * u - 0.95 * u * u * (2 - je), sp + 0.04 * Math.sin(i * 1.7)); m.visible = je > 0.03 && i / jetB.length < je * 1.1 && m.position.y > 0.03; });
    splash.forEach((m, i) => { const u = ((t * 1.7 + i / splash.length) % 1 + 1) % 1, a = i * 2.4; m.position.set(0.3 + 2.2 * (0.6 + 0.4 * je) + Math.cos(a) * 0.35 * u, 0.03 + 0.4 * u - 0.6 * u * u, Math.sin(a) * 0.35 * u - 0.2); m.visible = je > 0.4 && i / splash.length < je; });
    // насадка и веер
    const cp = q.cap ?? 0; capS.visible = cp > 0.02; capS.scale.setScalar(Math.max(0.001, sm(cp * 1.5)));
    fanB.forEach((m, i) => { const u = ((t * 1.1 + i / fanB.length) % 1 + 1) % 1, a = (i % 9) / 8 - 0.5, b = ((i * 7) % 5) / 4;
      m.position.set(0.36 + u * (0.7 + 0.5 * b) * Math.cos(a * 1.4), 0.46 + u * (0.9 + 0.3 * b) - 1.3 * u * u, u * 1.3 * Math.sin(a * 1.4)); m.visible = cp > 0.5 && (q.spray ?? 0) > 0.02 && i / fanB.length < (q.spray ?? 0) * 1.05 && m.position.y > 0.03; });
    // второй гидрант: струя / насадка к дороге (+z)
    const j2 = q.jet2 ?? 0, c2 = q.cap2 ?? 0, sp2 = q.spray2 ?? 0; cap2.visible = c2 > 0.02; cap2.scale.setScalar(Math.max(0.001, sm(c2 * 1.5)));
    jet2B.forEach((m, i) => { const u = ((t * 1.3 + i / jet2B.length) % 1 + 1) % 1; m.position.set(X2 + 0.05 * Math.sin(i * 5.3), 0.44 + 0.55 * u - 0.95 * u * u * (2 - j2), Z2 + 0.3 + u * 2.6 * (0.6 + 0.4 * j2)); m.visible = j2 > 0.03 && i / jet2B.length < j2 * 1.1 && m.position.y > ROAD + 0.03; });
    splash2.forEach((m, i) => { const u = ((t * 1.7 + i / splash2.length) % 1 + 1) % 1, a = i * 2.4; m.position.set(X2 + Math.sin(a) * 0.4 * u, ROAD + 0.03 + 0.4 * u - 0.6 * u * u, Z2 + 0.3 + 2.6 * (0.6 + 0.4 * j2) + Math.cos(a) * 0.4 * u); m.visible = j2 > 0.4 && i / splash2.length < j2 && m.position.y > ROAD + 0.02; });
    fan2B.forEach((m, i) => { const u = ((t * 1.1 + i / fan2B.length) % 1 + 1) % 1, a = (i % 9) / 8 - 0.5, b = ((i * 7) % 5) / 4;
      m.position.set(X2 + u * 1.3 * Math.sin(a * 1.4), 0.46 + u * (0.9 + 0.3 * b) - 1.3 * u * u, Z2 + 0.36 + u * (0.7 + 0.5 * b) * Math.cos(a * 1.4)); m.visible = c2 > 0.5 && sp2 > 0.02 && i / fan2B.length < sp2 * 1.05 && m.position.y > 0.03; });
    // дренаж: из дырки у дна ствола в щебень
    const dr = q.drain ?? 0;
    drainB.forEach((m, i) => { const u = ((t * 0.8 + i / drainB.length) % 1 + 1) % 1; m.position.set(BR + 0.02 + u * 0.4, VY + 0.04 - u * 0.12 - 0.08 * u * u, 0.05); m.visible = dr > 0.05 && i / drainB.length < dr; });
    // такси
    const cx = q.car ?? -40, cz = q.carZ ?? -2.3; car.position.set(cx, ROAD + Math.max(0, sm((cz + 1.45) / 0.35)) * 0.12, cz); car.visible = cx > -30 && cx < 30;
    car.rotation.y = q.carYaw ?? 0; wheels.forEach((wh) => { wh.rotation.z = -cx / 0.34; });
    body.rotation.x = -0.04 * sm((cz + 1.45) / 0.35);
    // отлом верха: опрокидывается вправо, отскок
    const fall = sm(brk / 0.7), bounce = brk > 0.7 ? 0.05 * Math.sin((brk - 0.7) / 0.3 * Math.PI) : 0;
    top.rotation.z = -(1.45 * fall - bounce); top.position.set(PIV[0] + 0.25 * fall, PIV[1] + 0.02 * fall, PIV[2] + 0.04 * fall);
    chips.forEach((m, i) => { const u = sm(brk / 0.6), a = i * 0.8 - 2.8; m.position.set(0.15 + Math.cos(a) * 0.5 * u + 0.4 * u, 0.1 + 0.5 * u - 0.55 * u * u * 1.6 + 0.02, Math.sin(a) * 0.4 * u); if (m.position.y < 0.025) m.position.y = 0.025; m.visible = brk > 0.03; m.rotation.set(u * 4 + i, i, u * 3); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
