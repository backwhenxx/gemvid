// @ts-nocheck
// Мир «Топ-5 самых высоких колёс обозрения» (04.12): берег в ряд (1 ед. = 4 м), колёса на суше у воды (WZ), море спереди (+z), слева направо 5 → 1.
// Вэйфан/Байланхэ 145 (кольцо без спиц на мосту, кабины едут по неподвижному кольцу), Наньчан 160 (классика, подвесные кабинки, закрыто),
// Сингапур 165 (на крыше 3-этажного терминала, Марина-Бэй-Сэндс), Лас-Вегас 167,6 (казино, пустыня), Дубай 250 (двойной обод, Бурдж-Халифа).
// Структура как fontany.ts. q: k5..k1 — лента высоты 0..1; st4 — глоб. время остановки Наньчана; s1a/s1b — Дубай встал/поехал (глоб. время, с).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const WZ = -4;
export function S(x, z) { return 0.35 + 0.05 * Math.sin(x * 0.4 + z * 0.3) + 1.6 * sm((-z - 12) / 16) + 0.8 * sm((-z - 24) / 20) * vnoise(x * 0.08, 0, z * 0.08); }
const SHORE = (z) => 0.35 - 2.8 * sm(z / 7);
// x, z, R обода, cy центр, H полная высота, кабины: n, размер, вынос
export const WH = [
  {key: 'k5', x: -104, z: 10, R: 14, cy: 19.55, H: 36.25, n: 36, cs: 0.8, co: 2.0, type: 'ring', w: 0.05},
  {key: 'k4', x: -60, z: WZ, R: 18.6, cy: 20.4, H: 40, n: 60, cs: 0.55, co: -1.3, type: 'classic', w: 0.06},
  {key: 'k3', x: -16, z: WZ, R: 15.6, cy: 23.15, H: 41.25, n: 28, cs: 0.9, co: 1.7, type: 'caps', w: 0.07},
  {key: 'k2', x: 30, z: WZ, R: 18, cy: 21.4, H: 41.9, n: 28, cs: 0.95, co: 1.7, type: 'caps', w: 0.065},
  {key: 'k1', x: 92, z: WZ, R: 26.5, cy: 33.8, H: 62.5, n: 48, cs: 1.1, co: 1.7, type: 'dbl', w: 0.075},
];
const tp = (w) => [w.x, w.H - 0.5, w.z];
export const T = {k5: tp(WH[0]), k4: tp(WH[1]), k3: tp(WH[2]), k2: tp(WH[3]), k1: tp(WH[4]),
  bridge: [-104, 2.2, 22], ring5: [-104 - 14 * 0.7, 19.55 + 14 * 0.7, 10], cab4: [-60, 20.4 - 19.9, WZ + 1], closed: [-60, 2.2, WZ + 4],
  term: [-16, 2.6, WZ + 6], sands: [-16, 45, -60], cab3: [-16 + 17.3, 23.15, WZ],
  casino: [42, 9, -26], cab2: [30 + 19.7, 21.4, WZ], hub1: [92, 33.8, WZ + 2], cab1: [92, 33.8 - 28.2, WZ], burj: [118, 100, -190], legs1: [80, 12, WZ]};
// CAMS: только числа — их читает scripts/camcheck.py
export const CAMS = {
  hook: {pos: [106, 9, 42], look: [92, 22, -4], fov: 42},
  hook2: {pos: [106, 30, 108], look: [92, 33, -4], fov: 40},
  k5: {pos: [-93, 18, 84], look: [-104, 18, 8], fov: 40},
  k4: {pos: [-49, 18, 66], look: [-60, 20, -4], fov: 40},
  k3: {pos: [-5, 19, 68], look: [-16, 20, -4], fov: 40},
  k3b: {pos: [-4, 8, 30], look: [-16, 6, -4], fov: 40},
  k2: {pos: [42, 19, 70], look: [30, 21, -4], fov: 40},
  k1: {pos: [106, 30, 108], look: [92, 33, -4], fov: 40},
  k1b: {pos: [60, 26, 120], look: [70, 34, -4], fov: 40},
  row: {pos: [78, 28, 150], look: [60, 32, 0], fov: 42},
  wide: {pos: [70, 34, 185], look: [48, 34, 0], fov: 42},
  cover: {pos: [112, 26, 112], look: [86, 36, -4], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {seabed: '#5f8a94', sand: '#ecd9a8', grass: '#9cbf6a', desert: '#e0b47e', redrock: '#b8683e', port: '#c9c2b4',
    steel: '#eef0f2', steel2: '#c6ccd4', hub: '#8d96a3', cabW: '#f4f5f6', cabG: '#7fb6d8', red: '#d0453a', roofT: '#c0503a', roofG: '#3f7f6a',
    c1: '#d8463a', c2: '#3c78c0', c3: '#f0b43a', c4: '#4f9a5a', jdW: '#f1eee6', glassT: '#7fa7c4', gold: '#d9b25a', palmLeaf: '#4f9a58',
    cliff: '#8f8a84', snowC: '#f6f7fa', hillMid: '#93b79a', hillFar: '#b9c9d8', hull: '#34507a', hull2: '#b8473c', lampG: '#ffd77a', dark: '#3a3f4c'});
  const {add, box, cyl, blob, tree, cloud, M} = Kc;
  if (scene.fog) { scene.fog.near = 130; scene.fog.far = 440; }
  if (sky.children[0]) sky.children[0].scale.setScalar(0.9);
  // ── земля по зонам: Китай трава / Сингапур парк / Вегас пустыня / Дубай песок
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / st)), nz = Math.max(1, Math.round((z1 - z0) / st)), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  const ZONES = [['grass', -150, -38], ['port', -38, 8], ['desert', 8, 58], ['sand', 58, 170]];
  for (const [r, a, b] of ZONES) { grid(r, a, b, -80, 0, S, 1.5); grid(r === 'port' || r === 'grass' ? 'sand' : r, a, b, 0, 8, (x, z) => SHORE(z) + 0.05 * Math.sin(x * 0.4), 1.5); }
  { const g = new THREE.PlaneGeometry(1000, 1000, 60, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, -4 + 0.8 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 200, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), M('water', {water: 1, opacity: 0.86, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.z = 300; m.renderOrder = 5; scene.add(m); }
  grid('hillMid', -180, 180, -140, -80, (x, z) => S(x, -80) + 9 * sm((-z - 80) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -280, 280, -310, -140, (x, z) => 8 + 22 * sm((-z - 140) / 110) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);

  // ── стержень между точками
  const UP = new THREE.Vector3(0, 1, 0);
  const rod = (a, b, r, role, parent, seg = 6) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const m = add(new THREE.CylinderGeometry(r, r, L, seg, 1), role, 0, 0, 0, {parent}); m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize()); return m; };
  // ── колёса
  const cabGeo = new THREE.SphereGeometry(1, 12, 8), bandGeo = new THREE.TorusGeometry(1.0, 0.12, 4, 16), gondGeo = new THREE.CylinderGeometry(0.9, 0.7, 1.4, 8);
  const wheels = {};
  const COLS = ['c1', 'c2', 'c3', 'c4'];
  WH.forEach((w, wi) => {
    const g = new THREE.Group(); g.position.set(w.x, w.cy, w.z); scene.add(g);
    const rot = new THREE.Group(); g.add(rot);
    const hl = w.type === 'dbl' ? 2.2 : 1.4; // полуширина ступицы
    if (w.type === 'ring') {
      add(new THREE.TorusGeometry(w.R, 0.75, 8, 72), 'steel', 0, 0, 0, {parent: g});
      add(new THREE.TorusGeometry(w.R - 1.4, 0.3, 6, 72), 'steel2', 0, 0, 0, {parent: g});
      for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; rod([Math.cos(a) * (w.R - 1.3), Math.sin(a) * (w.R - 1.3), 0], [Math.cos(a) * (w.R - 0.4), Math.sin(a) * (w.R - 0.4), 0], 0.14, 'steel2', g, 5); }
    } else {
      const rims = w.type === 'dbl' ? [-1.5, 1.5] : w.type === 'classic' ? [-0.9, 0.9] : [0];
      for (const dz of rims) add(new THREE.TorusGeometry(w.R, w.type === 'dbl' ? 0.55 : 0.4, 6, 80), 'steel', 0, 0, dz, {parent: rot});
      if (w.type === 'dbl') for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; rod([Math.cos(a) * w.R, Math.sin(a) * w.R, -1.5], [Math.cos(a) * w.R, Math.sin(a) * w.R, 1.5], 0.22, 'steel2', rot, 5); }
      cyl(1.3, 1.3, hl * 2, 'hub', 0, 0, 0, {parent: rot, seg: 12, rot: [Math.PI / 2, 0, 0]});
      const ns = w.type === 'classic' ? 30 : 16;
      for (let i = 0; i < ns; i++) { const a = i / ns * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        if (w.type === 'classic') { for (const dz of rims) rod([0, 0, dz * 1.2], [c * w.R, s * w.R, dz], 0.13, 'steel2', rot); }
        else { const rr = rims.length > 1 ? rims : [0]; rod([0, 0, -hl], [c * w.R, s * w.R, rr[rr.length - 1] * 0.6], 0.12, 'steel2', rot, 4); rod([0, 0, hl], [c * w.R, s * w.R, rr[0] * 0.6], 0.12, 'steel2', rot, 4); } }
    }
    // опоры
    const lr = w.type === 'dbl' ? 0.9 : 0.6, gy = (x, z) => (w.type === 'ring' ? 2.25 : S(x, z)) - w.cy;
    if (w.type === 'ring') { for (const s of [-1, 1]) { const a = (s < 0 ? 235 : 305) * Math.PI / 180; rod([s * 3.2, gy(0, 0), 0], [Math.cos(a) * w.R, Math.sin(a) * w.R, 0], 0.8, 'steel', g, 8); } }
    else if (w.type === 'dbl') { for (const sz of [-1, 1]) for (const sx of [-1, 1]) rod([0, 0, sz * hl], [sx * w.R * 0.42, gy(w.x + sx * w.R * 0.42, w.z + sz * 6) - 0.2, sz * 6], lr, 'steel', g, 8);
      for (const sz of [-1, 1]) rod([-w.R * 0.3, -w.cy * 0.7, sz * 4.4], [w.R * 0.3, -w.cy * 0.7, sz * 4.4], 0.5, 'steel', g); }
    else { const base = w.type === 'caps' && wi === 2 ? 4.6 : 0; // Сингапур: опоры с крыши терминала
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) rod([0, 0, sz * hl * 0.9], [sx * w.R * 0.38, (base ? base : S(w.x + sx * w.R * 0.38, w.z + sz * 4.5)) - w.cy - 0.2, sz * 4.5], lr, 'steel', g, 8); }
    // кабины
    const cabs = [];
    for (let i = 0; i < w.n; i++) { const c = new THREE.Group(); g.add(c);
      if (w.type === 'classic') { add(gondGeo, COLS[i % 4], 0, 0, 0, {parent: c}); add(new THREE.ConeGeometry(1.0, 0.5, 8), 'cabW', 0, 0.95, 0, {parent: c}); rod([0, 1.2, 0], [0, 2.1, 0], 0.08, 'dark', c, 4); c.scale.setScalar(w.cs); }
      else { const b = add(cabGeo, 'cabG', 0, 0, 0, {parent: c, mat: {emissive: true, win: true, ei: 0.35}}); b.scale.set(1.25, 0.85, 0.95); const bd = add(bandGeo, w.type === 'ring' ? COLS[i % 4] : 'cabW', 0, 0, 0, {parent: c}); bd.scale.set(1.27, 0.87, 1); c.scale.setScalar(w.cs); }
      cabs.push(c); }
    wheels[w.key] = (ang) => {
      if (w.type !== 'ring') rot.rotation.z = ang;
      cabs.forEach((c, i) => { const a = i / w.n * Math.PI * 2 + ang, r = w.R + (w.type === 'classic' ? 0 : w.co);
        if (w.type === 'classic') c.position.set(Math.cos(a) * w.R, Math.sin(a) * w.R - 2.1 * w.cs - 0.1, 1.6);
        else c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); });
    };
  });

  // 5. Вэйфан: мост в воду, перила, фонари; дома с черепицей, ивы
  { const x = -104; box(8, 0.7, 30, 'concrete', x, 1.9, 13, {r: 0.05}); for (const z of [4, 13, 22]) cyl(1.0, 1.1, 6, 'concrete', x, -1, z, {seg: 10});
    for (const s of [-1, 1]) { box(0.15, 0.7, 30, 'dark', x + s * 3.9, 2.6, 13, {r: 0.02, cast: false}); for (let k = 0; k < 6; k++) { cyl(0.08, 0.08, 2.2, 'dark', x + s * 3.6, 3.35, 1 + k * 5, {seg: 5}); add(new THREE.SphereGeometry(0.28, 8, 6), 'lampG', x + s * 3.6, 4.5, 1 + k * 5, {mat: {emissive: true, win: true, ei: 0.6}}); } } }
  const house = (hx, hz, r, roof) => { const y = S(hx, hz), hh = 2.2 + r() * 2.5, w = 2.8 + r() * 1.6; box(w, hh, 2.4, 'wall', hx, y + hh / 2, hz, {r: 0.04});
    const rf = add(new THREE.ConeGeometry(w * 0.74, 1.2, 4), roof, hx, y + hh + 0.6, hz); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.75);
    for (let k = 0; k < 2; k++) box(0.45, 0.6, 0.06, 'dark', hx - w / 4 + k * w / 2, y + hh * 0.6, hz + 1.24, {r: 0.01, cast: false}); };
  { const r = rnd(21); for (let i = 0; i < 16; i++) house(lerp(-140, -44, i / 15) + r() * 1.2, -16 - (i % 2) * 8 - r() * 2, r, i % 3 ? 'roofT' : 'roofG');
    for (let i = 0; i < 16; i++) { const tx = lerp(-145, -40, r()), tz = lerp(-11, -2, r()); if (Math.abs(tx + 60) < 9) continue; tree(tx, S(tx, tz) - 0.03, tz, 0.6 + r() * 0.3, 0.5 + r() * 0.2, 600 + i); }
    // пагода за Наньчаном
    { const px = -82, pz = -36, y = S(px, pz); for (let k = 0; k < 5; k++) { const s = 1 - k * 0.15; box(4.2 * s, 2.0, 4.2 * s, 'wall', px, y + 1 + k * 2.6, pz, {r: 0.04}); const rf = add(new THREE.ConeGeometry(4.4 * s, 0.9, 4), 'roofT', px, y + 2.4 + k * 2.6, pz); rf.rotation.y = Math.PI / 4; }
      add(new THREE.ConeGeometry(0.4, 2.4, 6), 'gold', px, y + 14.3, pz); } }
  // Наньчан закрыт: шлагбаум и красная лента
  { const x = -60, z = WZ + 4.5, y = S(x, z); for (const s of [-1, 1]) box(0.3, 1.2, 0.3, 'dark', x + s * 5, y + 0.6, z, {r: 0.03}); box(10, 0.3, 0.12, 'red', x, y + 1.0, z, {r: 0.02}); box(10, 0.3, 0.12, 'cabW', x, y + 0.6, z, {r: 0.02}); }
  // 3. Сингапур: терминал на 3 этажа, Марина-Бэй-Сэндс, башни, деревья
  { const x = -16; box(30, 4, 12, 'glassT', x, S(x, WZ) + 2, WZ, {r: 0.1}); for (let k = 1; k < 3; k++) box(30.3, 0.25, 12.3, 'cabW', x, S(x, WZ) + k * 1.35, WZ, {r: 0.03, cast: false});
    box(31, 0.4, 13, 'cabW', x, S(x, WZ) + 4.2, WZ, {r: 0.05});
    const mx = -18, mz = -60, my = S(mx, mz); for (let k = 0; k < 3; k++) { const tw = box(4, 44, 6, 'stone', mx - 10 + k * 10, my + 22, mz, {r: 0.2}); tw.rotation.z = (k - 1) * 0.0; box(3.4, 42, 0.08, 'glassT', mx - 10 + k * 10, my + 22, mz + 3.04, {r: 0.01, cast: false}); }
    box(34, 1.4, 7, 'cabW', mx + 2, my + 44.8, mz, {r: 0.4});
    const r = rnd(41); for (let i = 0; i < 7; i++) { const tx = -32 + i * 3.5 + r() * 2, tz = -80 - r() * 8, h = 20 + r() * 26; box(5, h, 5, i % 2 ? 'glassT' : 'stone', tx, S(tx, tz) + h / 2, tz, {r: 0.1}); }
    for (let i = 0; i < 12; i++) { const tx = lerp(-36, 6, r()), tz = lerp(-16, -10, r()); tree(tx, S(tx, tz) - 0.03, tz, 0.6 + r() * 0.3, 0.5 + r() * 0.2, 800 + i); } }
  // 2. Лас-Вегас: казино-башни с золотом, пальмы, рыжие горы, вывеска
  function palm(x, y, z, h, a) { const lean = 0.5, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean * 0.5;
    Kc.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.13, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(2.0, 0.06, 0.5, 'palmLeaf', x + dx + Math.cos(b) * 0.9, y + h - 0.25, z + dz + Math.sin(b) * 0.9, {r: 0.02}); lf.rotation.set(0, -b, -0.45); } }
  { const r = rnd(51); for (const [x, z, h, c] of [[16, -26, 26, 'gold'], [44, -28, 30, 'jdW'], [58, -40, 22, 'gold'], [8, -44, 20, 'jdW']]) { const y = S(x, z);
      box(9, h, 5, c, x, y + h / 2, z, {r: 0.15}); box(5, h * 0.8, 9, c, x, y + h * 0.4, z, {r: 0.15}); for (let k = 0; k < Math.floor(h / 2.2); k++) box(8.2, 0.3, 0.08, 'dark', x, y + 1.4 + k * 2.2, z + 2.54, {r: 0.01, cast: false}); }
    for (let i = 0; i < 7; i++) { const x = lerp(10, 60, i / 6) + r() * 3, z = -100 - r() * 12, s = 7 + r() * 4; add(blob(s, 500 + i, 0.3, 1.3, 1.4, 0.7, 1), 'redrock', x, S(x, -80) + 2, z, {cast: false}); }
    for (let i = 0; i < 10; i++) { const x = lerp(10, 56, i / 9) + r() * 2, z = -8 - r() * 3; if (Math.abs(x - 30) < 7) continue; palm(x, S(x, z) - 0.05, z, 3 + r() * 1.5, r() * 6); } }
  // 1. Дубай: белый город, Бурдж-Халифа вдали, пальмы, набережная
  { const r = rnd(71); for (let i = 0; i < 18; i++) { const x = 64 + (i % 9) * 11 + r(), z = -24 - Math.floor(i / 9) * 10 - r() * 2, y = S(x, z), hh = 4 + r() * 12, w = 4 + r() * 3;
      box(w, hh, 4, 'jdW', x, y + hh / 2, z, {r: 0.05}); for (let k = 0; k < Math.floor(hh / 1.6); k++) box(w * 0.7, 0.35, 0.06, 'dark', x, y + 1 + k * 1.6, z + 2.02, {r: 0.01, cast: false}); }
    const bx = 118, bz = -190, by = S(bx, bz); let yy = by; for (const [w, h] of [[14, 30], [11, 28], [8.5, 26], [6.5, 22], [4.6, 18], [3, 14]]) { box(w, h, w, 'steel2', bx, yy + h / 2, bz, {r: 0.4}); yy += h; }
    cyl(0.25, 1.2, 12, 'steel2', bx, yy + 6, bz, {seg: 8});
    for (let i = 0; i < 14; i++) { const x = lerp(60, 150, i / 13) + r() * 2, z = -6 - r() * 3; if (Math.abs(x - 92) < 13) continue; palm(x, S(x, z) - 0.05, z, 3 + r() * 1.5, r() * 6); }
    box(90, 0.12, 2.2, 'concrete', 110, S(110, -1) + 0.05, -1, {r: 0.03, cast: false}); }
  // ── ленты высоты
  const tapes = {};
  const mkTape = (key, x, y0, h, z) => { const g = new THREE.PlaneGeometry(0.45, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = y0 + h; m.position.set(x, yt, z); m.renderOrder = 6; scene.add(m);
    const cap = box(1.2, 0.22, 0.1, 'dark', x, yt + 0.11, z, {r: 0.02, cast: false});
    tapes[key] = (p) => { m.scale.y = Math.max(0.001, (h - y0 * 0) * p); m.visible = cap.visible = p > 0.005; }; };
  for (const w of WH) mkTape(w.key, w.x + w.R + w.co + 2.2 * Math.sign(w.co + 5) + (w.type === 'classic' ? 3 : 0), 0, w.H, w.z + 3);
  // лодки, облака
  const boats = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); scene.add(g); box(2.6, 0.6, 0.9, i % 2 ? 'hull' : 'hull2', 0, 0.15, 0, {parent: g, r: 0.12}); box(1.0, 0.6, 0.7, 'jdW', -0.3, 0.7, 0, {parent: g, r: 0.06}); boats.push(g); }
  const clouds = [cloud(sky, -80, 74, -170, 5, 61), cloud(sky, 0, 86, -190, 6, 62), cloud(sky, 70, 78, -160, 5, 63), cloud(sky, 130, 90, -200, 6, 64), cloud(sky, -150, 82, -200, 6, 65)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const w of WH) { let tt = t;
      if (w.key === 'k4') tt = Math.min(t, q.st4 ?? 1e9);
      if (w.key === 'k1') { const a = q.s1a ?? 1e9, b = q.s1b ?? 1e9; tt = Math.min(t, a) + Math.max(0, t - b); }
      wheels[w.key](tt * w.w * (w.type === 'ring' ? 1 : -1));
      tapes[w.key](sm(q[w.key] ?? 0)); }
    boats.forEach((b, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.008 + i * 0.21) % 1 + 1) % 1; b.position.set(dir * lerp(-130, 150, u), 0.05 * Math.sin(t * 1.3 + i), 34 + i * 9); b.rotation.set(0.03 * Math.sin(t + i), dir > 0 ? 0 : Math.PI, 0.03 * Math.sin(t * 1.1 + i)); });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
