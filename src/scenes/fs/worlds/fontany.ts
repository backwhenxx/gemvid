// @ts-nocheck
// Мир «Топ-5 самых высоких фонтанов» (04.12): берег в ряд (1 ед. = 4 м), вода спереди (+z), струи в воде на FZ слева направо 5 → 1.
// Женева 140 (каменный мол с маячком, дома, Альпы), Фаунтин-Хиллс 171 (пустыня, кактусы, рыжие горы), Карачи 189 (порт, краны, контейнеры),
// Гейтвей 192 (арка 192 м за водой; струю можно «выключить» — b2off), Джидда 312 (пальмы, белый город, платформа в море).
// Структура как mayaki.ts. q: b5..b1 — 0..0.55 струя растёт, 0.55..1 лента высоты; b4L — доля высоты Фаунтин-Хиллс; b2off — фонтан закрыт.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const K = 1 / 4, FZ = 12;
export function S(x, z) { return 0.35 + 0.05 * Math.sin(x * 0.4 + z * 0.3) + 1.6 * sm((-z - 8) / 16) + 0.8 * sm((-z - 20) / 20) * vnoise(x * 0.08, 0, z * 0.08); }
const SHORE = (z) => 0.35 - 2.8 * sm(z / 7);
export const JT = [
  {key: 'b5', x: -60, h: 140 * K, lean: 0.07, base: 0.05},
  {key: 'b4', x: -30, h: 171 * K, lean: 0.03, base: 0.05},
  {key: 'b3', x: 0, h: 189 * K, lean: 0.04, base: 0.75},
  {key: 'b2', x: 30, h: 192 * K, lean: 0.03, base: 0.05},
  {key: 'b1', x: 66, h: 312 * K, lean: 0.05, base: 0.75},
];
const AX = 30, AZ = -34, AH = 192 * K, AW = 192 * K; // арка Гейтвей
const top = (j) => [j.x + j.lean * j.h, j.h + j.base - 1.5, FZ];
export const T = {b5: top(JT[0]), b4: top(JT[1]), b3: top(JT[2]), b2: top(JT[3]), b1: top(JT[4]),
  b4half: [-30 + 0.03 * 24.8, 24.3, FZ], jetty: [-62.5, 1.2, 6], lh: [-62.5, 3.2, 10.5], alps: [-80, 30, -200], cact: [-37, 3.5, -7],
  cranes: [-6, 9, -13], cont: [6, 2.5, -9], arch: [AX, AH + S(AX, AZ) - 1, AZ], archL: [AX - AW / 2 + 2, 6, AZ], base1: [66, 1.5, FZ], sea: [66, 0.3, 30],
  palms: [60, 4, -4], b2base: [30, 0.8, FZ]};
// CAMS: числа, не FZ — их читает scripts/camcheck.py
const camJ = (j, k = 1.8, side = 0.22) => { const d = j.h * k; return {pos: [j.x + d * side, j.h * 0.42 + 2, FZ + d], look: [j.x + j.lean * j.h * 0.5, j.h * 0.52, FZ], fov: 40}; };
export const CAMS = {
  hook: {pos: [80, 14, 98], look: [63, 34, 12], fov: 40},
  hook2: {pos: [88, 28, 150], look: [60, 38, 12], fov: 40},
  b5: camJ(JT[0]), b4: camJ(JT[1]), b3: camJ(JT[2]), b2: camJ(JT[3], 1.75, 0.1), b1: camJ(JT[4], 1.75),
  arch: {pos: [36, 22, 98], look: [30, 26, -10], fov: 40},
  wide: {pos: [104, 40, 140], look: [8, 28, 0], fov: 40},
  row: {pos: [110, 30, 100], look: [0, 28, 0], fov: 40},
  cover: {pos: [88, 28, 150], look: [60, 38, 12], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {seabed: '#5f8a94', sand: '#ecd9a8', grass: '#9cbf6a', desert: '#e0b47e', redrock: '#b8683e', port: '#c9c2b4',
    spray: '#f2f8fb', archM: '#d4d8de', lant: '#e9dcc0', red: '#d0453a', lampG: '#ffd77a', dome: '#3b3f48', crane: '#d98f2c', hull: '#34507a', hull2: '#b8473c',
    palmLeaf: '#4f9a58', cactus: '#5f8f4a', jdW: '#f1eee6', roofT: '#b85a3e', cliff: '#8f8a84', hillMid: '#93b79a', hillFar: '#b9c9d8', snowC: '#f6f7fa',
    c1: '#c8503c', c2: '#3c6fa8', c3: '#e0a63a', c4: '#4f8a5a', yellowL: '#f2c23a'});
  const {add, box, cyl, blob, tree, cloud, M} = Kc;
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 420; } // большой мир: дальние планы без белой пелены
  if (sky.children[0]) sky.children[0].scale.setScalar(0.9); // купол неба внутри far=600 с дальних камер
  // ── земля по зонам: трава / пустыня / порт / трава / песок
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / st)), nz = Math.max(1, Math.round((z1 - z0) / st)), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  const ZONES = [['grass', -130, -45], ['desert', -45, -15], ['port', -15, 14], ['grass', 14, 48], ['sand', 48, 140]];
  for (const [r, a, b] of ZONES) { grid(r, a, b, -70, 0, S, 1.25); grid(r === 'port' || r === 'grass' ? 'sand' : r, a, b, 0, 8, (x, z) => SHORE(z) + 0.05 * Math.sin(x * 0.4), 1.25); }
  { const g = new THREE.PlaneGeometry(900, 900, 60, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, -4 + 0.8 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 200, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), M('water', {water: 1, opacity: 0.86, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.z = 300; m.renderOrder = 5; scene.add(m); }
  grid('hillMid', -160, 160, -130, -70, (x, z) => S(x, -70) + 9 * sm((-z - 70) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -260, 260, -300, -130, (x, z) => 8 + 26 * sm((-z - 130) / 110) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);
  // Альпы за Женевой: снежные пики
  for (const [x, z, h, r] of [[-120, -235, 40, 26], [-92, -255, 46, 30], [-150, -245, 36, 24]]) { add(new THREE.ConeGeometry(r, h, 7), 'cliff', x, h / 2 + 4, z, {cast: false}); add(new THREE.ConeGeometry(r * 0.36, h * 0.36, 7), 'snowC', x, h * 0.82 + 4.4, z, {cast: false}); }
  // рыжие горы за пустыней
  { const r = rnd(7); for (let i = 0; i < 6; i++) { const x = lerp(-48, -14, i / 5) + r() * 3, z = -38 - r() * 10, s = 5 + r() * 4; const b = add(blob(s, 500 + i, 0.3, 1.3, 1.4, 0.7, 1), 'redrock', x, S(x, z) - 0.6, z); } }

  // ── струя: столб капель, шапка, падающий туман, пена у основания
  const mistM = new THREE.MeshLambertMaterial({color: '#f2f8fc', emissive: '#a9c8da', emissiveIntensity: 0.3, transparent: true, opacity: 0.42, depthWrite: false});
  const colM = new THREE.MeshLambertMaterial({color: '#eef7fc', emissive: '#9fc3d6', emissiveIntensity: 0.35, transparent: true, opacity: 0.86, depthWrite: false});
  const jets = {};
  const mkJet = (j, seed) => {
    const NC = 26, NM = 18, NF = 9, col = [], mist = [], foam = [];
    for (let i = 0; i < NC; i++) { const m = add(blob(1, seed + i, 0.12, 1.4), 'spray', 0, 0, 0, {material: colM, cast: false, recv: false}); m.renderOrder = 9; col.push(m); }
    for (let i = 0; i < NM; i++) { const m = add(blob(1, seed + 40 + i, 0.2, 1.5), 'smoke', 0, 0, 0, {material: mistM, cast: false, recv: false}); m.renderOrder = 10; mist.push(m); }
    for (let i = 0; i < NF; i++) foam.push(add(blob(0.5, seed + 70 + i, 0.18, 1.5), 'spray', 0, 0, 0, {cast: false}));
    jets[j.key] = (h, t) => {
      const on = h > 0.3, H = h, w0 = 0.35 + 0.004 * j.h, w1 = 0.7 + 0.03 * j.h;
      col.forEach((m, i) => { const u = (i + 0.5) / NC, wv = 1 + 0.15 * Math.sin(t * 8 + i * 1.7);
        m.visible = on; if (!on) return; m.position.set(j.x + j.lean * H * u * u + 0.08 * Math.sin(t * 3 + i), j.base + u * H, FZ);
        const r = lerp(w0, w1, u) * wv; m.scale.set(r, H / NC * 0.75 + 0.2, r); m.rotation.y = i * 1.3 + t; });
      const tx = j.x + j.lean * H, ty = j.base + H;
      mist.forEach((m, i) => { const u = ((t * 0.09 + i / NM) % 1 + 1) % 1, a = i * 2.39, R = 0.16 * H * u;
        m.visible = on && H > 4; if (!m.visible) return;
        m.position.set(tx + Math.cos(a) * R + 0.12 * H * u, ty - 0.55 * H * u * u + 0.5, FZ + Math.sin(a) * R * 0.6);
        const s = Math.max(0.01, (0.4 + 0.05 * j.h * (0.3 + u)) * sm(u / 0.15) * (1 - sm((u - 0.75) / 0.25)) * sm(H / j.h * 1.5)); m.scale.setScalar(s); m.rotation.y = i; });
      foam.forEach((m, i) => { const a = i / NF * Math.PI * 2 + t * 0.3, rr = w0 + 0.6 + 0.25 * Math.sin(t * 2 + i);
        m.visible = on; if (!on) return; m.position.set(j.x + Math.cos(a) * rr, j.base + 0.1 + 0.08 * Math.sin(t * 4 + i), FZ + Math.sin(a) * rr); m.scale.setScalar(0.9 + 0.3 * Math.sin(t * 3 + i * 2)); });
    };
  };
  JT.forEach((j, i) => mkJet(j, 1000 + i * 100));

  // 5. Женева: каменный мол к струе, маячок на конце, дома с черепицей, деревья
  { const x = -62.5; box(2.4, 0.9, 13, 'stone', x, 0.2, 4.5, {r: 0.05}); box(2.6, 0.12, 13.2, 'concrete', x, 0.7, 4.5, {r: 0.03, cast: false});
    cyl(0.45, 0.6, 3.2, 'lant', x, 0.76 + 1.6, 10.3, {seg: 8}); cyl(0.65, 0.65, 0.15, 'dome', x, 3.45, 10.3, {seg: 10});
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 10), 'lampG', x, 3.85, 10.3, {mat: {emissive: true, win: true, ei: 0.6}}); add(new THREE.ConeGeometry(0.55, 0.6, 10), 'red', x, 4.45, 10.3);
    const r = rnd(21); for (let i = 0; i < 12; i++) { const hx = lerp(-92, -48, i / 11) + r() * 0.8, hz = -12 - (i % 2) * 8 - r() * 2, y = S(hx, hz), hh = 2.2 + r() * 2.5, w = 2.6 + r() * 1.5;
      box(w, hh, 2.4, 'wall', hx, y + hh / 2, hz, {r: 0.04}); const rf = add(new THREE.ConeGeometry(w * 0.72, 1.3, 4), 'roofT', hx, y + hh + 0.65, hz); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.75);
      for (let k = 0; k < 2; k++) box(0.45, 0.6, 0.06, 'dome', hx - w / 4 + k * w / 2, y + hh * 0.6, hz + 1.24, {r: 0.01, cast: false}); }
    for (let i = 0; i < 14; i++) { const tx = lerp(-100, -46, r()), tz = lerp(-9, -3, r()); if (Math.abs(tx - x) < 3) continue; tree(tx, S(tx, tz) - 0.03, tz, 0.6 + r() * 0.3, 0.5 + r() * 0.2, 600 + i); } }
  // 4. Фаунтин-Хиллс: кактусы-сагуаро, камни, рыжие горы
  const saguaro = (x, z, h) => { const y = S(x, z) - 0.05; cyl(0.28, 0.32, h, 'cactus', x, y + h / 2, z, {seg: 8}); add(new THREE.SphereGeometry(0.28, 8, 6), 'cactus', x, y + h, z);
    for (const s of [-1, 1]) { const ah = h * (0.35 + 0.1 * s), ay = y + h * 0.45; cyl(0.18, 0.18, 0.7, 'cactus', x + s * 0.4, ay, z, {seg: 6, rot: [0, 0, Math.PI / 2]}); cyl(0.2, 0.2, ah, 'cactus', x + s * 0.75, ay + ah / 2 - 0.1, z, {seg: 6}); add(new THREE.SphereGeometry(0.2, 8, 6), 'cactus', x + s * 0.75, ay + ah - 0.1, z); } };
  { const r = rnd(31); for (let i = 0; i < 13; i++) { const x = lerp(-44, -16, r()), z = lerp(-20, -2, r()); if (Math.abs(x + 30) < 2.5 && z > -4) continue; saguaro(x, z, 2.2 + r() * 1.6); }
    for (let i = 0; i < 10; i++) { const x = lerp(-44, -16, r()), z = lerp(-14, 0, r()); add(blob(0.4 + r() * 0.5, 540 + i, 0.3, 1.4, 1.2, 0.6, 1), 'redrock', x, S(x, Math.min(z, -0.5)), z); } }
  // 3. Карачи: платформа в море, краны, контейнеры, корабль у причала
  { cyl(2.2, 2.4, 1.6, 'concrete', 0, -0.05, FZ, {seg: 14});
    box(28, 1.0, 5, 'concrete', 0, 0.1, 1.5, {r: 0.05}); // причал
    for (const [x, z, a] of [[-11, -6, 0.5], [-4, -7, -0.3], [4, -6, 0.2]]) { const y = S(x, z); box(0.8, 8, 0.8, 'crane', x, y + 4, z, {r: 0.04}); const arm = box(8, 0.5, 0.5, 'crane', x + 2.5, y + 8.3, z, {r: 0.03}); arm.rotation.y = a; box(1.5, 1.2, 1.3, 'crane', x, y + 8.8, z, {r: 0.05}); }
    const r = rnd(51), C = ['c1', 'c2', 'c3', 'c4']; for (let i = 0; i < 18; i++) { const x = -12 + (i % 6) * 2.6, z = -9 - Math.floor(i / 6) * 1.4, st = 1 + Math.floor(r() * 3);
      for (let k = 0; k < st; k++) box(2.4, 1.0, 1.2, C[(i + k) % 4], x, S(x, z) + 0.5 + k * 1.02, z, {r: 0.03}); }
    const sh = new THREE.Group(); scene.add(sh); sh.position.set(8, 0, 6.2); box(14, 2.2, 3, 'hull', 0, 0.5, 0, {parent: sh, r: 0.25}); box(4, 2.2, 2.6, 'jdW', -4, 2.7, 0, {parent: sh, r: 0.08});
    for (let k = 0; k < 4; k++) box(2.0, 1.0, 2.6, C[k], 0.5 + k * 2.1, 2.1, 0, {parent: sh, r: 0.03}); }
  // 2. Гейтвей: арка-катеноида (треугольное сечение, сужается к верху) за водой; парк, деревья
  { const base = S(AX, AZ), pts = [], N = 48, kk = 2.4, ch = Math.cosh(kk) - 1;
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, x = AX + u * AW / 2, y = base + AH * (1 - (Math.cosh(kk * u) - 1) / ch); pts.push(new THREE.Vector3(x, y, AZ)); }
    const curve = new THREE.CatmullRomCurve3(pts), TS = 96, RS = 3, g = new THREE.TubeGeometry(curve, TS, 1, RS, false), p = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i <= TS; i++) { const c = curve.getPointAt(i / TS), rr = lerp(2.0, 0.65, sm(Math.max(0, (c.y - base) / AH))); for (let k = 0; k <= RS; k++) { const id = i * (RS + 1) + k; v.fromBufferAttribute(p, id).sub(c).multiplyScalar(rr).add(c); p.setXYZ(id, v.x, v.y, v.z); } }
    g.computeVertexNormals(); add(g, 'archM', 0, 0, 0);
    const r = rnd(61); for (let i = 0; i < 26; i++) { const x = lerp(14, 48, r()), z = lerp(-48, -4, r()); if (Math.abs(z - AZ) < 3 && Math.abs(Math.abs(x - AX) - AW / 2) < 4) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.5 + r() * 0.2, 700 + i); }
  }
  // 1. Джидда: платформа в море, пальмы, белый город, набережная
  function palm(x, y, z, h, a) { const lean = 0.5, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean * 0.5;
    Kc.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.13, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(2.0, 0.06, 0.5, 'palmLeaf', x + dx + Math.cos(b) * 0.9, y + h - 0.25, z + dz + Math.sin(b) * 0.9, {r: 0.02}); lf.rotation.set(0, -b, -0.45); } }
  { cyl(3.0, 3.3, 1.6, 'concrete', 66, -0.05, FZ, {seg: 16}); cyl(0.9, 1.0, 0.5, 'dome', 66, 0.95, FZ, {seg: 12});
    const r = rnd(71); for (let i = 0; i < 18; i++) { const x = 52 + (i % 9) * 7 + r(), z = -11 - Math.floor(i / 9) * 8 - r() * 2, y = S(x, z), hh = 2 + r() * 6, w = 3 + r() * 2.5;
      box(w, hh, 3, 'jdW', x, y + hh / 2, z, {r: 0.05}); for (let k = 0; k < Math.floor(hh / 1.4); k++) box(w * 0.7, 0.35, 0.06, 'dome', x, y + 0.9 + k * 1.4, z + 1.52, {r: 0.01, cast: false}); }
    for (let i = 0; i < 16; i++) { const x = lerp(50, 110, i / 15) + r() * 2, z = -3 - r() * 4; palm(x, S(x, z) - 0.05, z, 3 + r() * 1.5, r() * 6); }
    box(62, 0.12, 2.2, 'concrete', 80, S(80, -1) + 0.05, -1, {r: 0.03, cast: false}); }
  // ── ленты высоты
  const tapes = {};
  const mkTape = (key, x, y0, h, z, xo) => { const g = new THREE.PlaneGeometry(0.4, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = y0 + h; m.position.set(x + xo, yt, z); m.renderOrder = 6; scene.add(m);
    const cap = box(1.0, 0.2, 0.1, 'dark', m.position.x, yt + 0.1, z, {r: 0.02, cast: false});
    const lead = box(Math.abs(xo) - 0.6, 0.1, 0.1, 'dark', x + xo / 2 + Math.sign(-xo) * 0.3, yt, z, {cast: false});
    tapes[key] = (p) => { m.scale.y = Math.max(0.001, h * p); m.visible = cap.visible = lead.visible = p > 0.005; }; };
  for (const j of JT) mkTape(j.key, j.x + j.lean * j.h, 0, j.h + j.base, FZ + 3, j.key === 'b1' ? -9 : 7);
  // лодки, облака
  const boats = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); scene.add(g); box(2.6, 0.6, 0.9, i % 2 ? 'hull' : 'hull2', 0, 0.15, 0, {parent: g, r: 0.12}); box(1.0, 0.6, 0.7, 'jdW', -0.3, 0.7, 0, {parent: g, r: 0.06}); boats.push(g); }
  const clouds = [cloud(sky, -60, 70, -160, 5, 61), cloud(sky, 0, 82, -180, 6, 62), cloud(sky, 60, 74, -150, 5, 63), cloud(sky, 110, 86, -190, 6, 64), cloud(sky, -120, 80, -190, 6, 65)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const j of JT) { const p = q[j.key] ?? 0; let h = j.h * sm(p / 0.55);
      if (j.key === 'b4') h *= q.b4L ?? 1; if (j.key === 'b2') h *= 1 - sm(q.b2off ?? 0);
      jets[j.key](h, t); tapes[j.key](sm((p - 0.55) / 0.45) * (j.key === 'b4' ? (q.b4L ?? 1) : 1)); }
    boats.forEach((b, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.008 + i * 0.21) % 1 + 1) % 1; b.position.set(dir * lerp(-110, 130, u), 0.05 * Math.sin(t * 1.3 + i), 30 + i * 9); b.rotation.set(0.03 * Math.sin(t + i), dir > 0 ? 0 : Math.PI, 0.03 * Math.sin(t * 1.1 + i)); });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
