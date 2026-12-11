// @ts-nocheck
// Мир «Топ-5 самых тяжёлых зданий, которые передвинули целиком» (12.12, каркас angary/lestnicy). 1 ед. = 2 м.
// Пять площадок в ряд вдоль x, фасадами к зрителю (+z), справа налево 5 → 1:
// 5 школа Лагена, Шанхай (идёт на «ногах»-домкратах, 62 м с поворотом 21°, вдали Шанхай), 4 музей в Нинся (ярусная башня
// на самоходных тележках, у Хуанхэ), 3 Indiana Bell (8 этажей, поворот на 90°, провода телефона остаются подключены),
// 2 костёл в Мосте (рельсы по дуге, угольный карьер, старый город уходит в землю), 1 особняк в Баку (домкраты, дорога шире).
// q: t — сек; m5, m4, r3, m2, m1 — ход 0..1; town 0..1 — дома старого Моста уходят; w1 0..1 — дорога у особняка шире.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, house} from '../kit';

export const NEAR = 0.5;
const X5 = 100, X4 = 50, X3 = 0, X2 = -50, X1 = -100, RZ = 24;
const PIT = (x, z) => { const u = Math.max(Math.abs(x + 53) / 25, Math.abs(z + 62) / 18); return u < 1 ? Math.min(8, Math.ceil((1 - u) * 5) * 1.8) : 0; }; // уступы карьера
const RIV = (x, z) => (x > 18 && x < 84 ? sm((5 - Math.abs(z + 48)) / 2) : 0); // Хуанхэ за музеем
export function S(x, z) {
  let y = 0.04 * vnoise(x * 0.2, 0, z * 0.2);
  y += 6 * sm((-z - 95) / 40) * (0.6 + 0.4 * Math.sin(x * 0.03 + 1)) + 2 * vnoise(x * 0.05, 3, z * 0.05) * sm((-z - 90) / 20);
  y -= PIT(x, z) + 2.2 * RIV(x, z);
  return y;
}
// костёл: квадратичная кривая A → C → B
const CA = [-58, -22], CC = [-66, 4], CB = [-46, 10];
const cpath = (u) => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return [a * CA[0] + b * CC[0] + c * CB[0], a * CA[1] + b * CC[1] + c * CB[1]]; };
const cang = (u) => { const p = cpath(Math.max(0, u - 0.01)), q = cpath(Math.min(1, u + 0.01)); return Math.atan2(q[0] - p[0], q[1] - p[1]); };
const S5 = [106, -17], E5 = [96, 11.5], ROT5 = -21 * Math.PI / 180;
const M4Z0 = -24, M4Z1 = 11;
const M1Z0 = 7, M1D = 5.25, BEAMZ = 17.6;

export const T = {
  school: [X5 - 4, 12, 2], legs5: [100, 1.0, 4], city5: [150, 40, -190],
  mus4: [X4, 20, -4], cart4: [X4 + 9, 0.9, -2], river4: [X4 + 14, 0.2, -48],
  bell3: [X3, 15.5, -6], wire3: [X3 + 14, 11, 8], roll3: [X3 + 8, 0.5, 0.5],
  church2: [-52, 14, 10], rails2: [-62, 0.4, -4], pit2: [-53, -4, -64], town2: [-70, 3, -34],
  mansion1: [X1, 11.5, 4], jacks1: [X1 + 4, 0.8, 16], road1: [X1 + 8, 0.3, 15],
};
export const CAMS = {
  ov: {pos: [150, 95, 150], look: [-10, 4, -12], fov: 40},
  ov2: {pos: [140, 62, 112], look: [92, 6, -2], fov: 40},
  s5: {pos: [134, 22, 52], look: [101, 7, -2], fov: 40},
  s5b: {pos: [124, 13, 52], look: [97, 6, 8], fov: 40},
  s4: {pos: [80, 24, 56], look: [50, 10, -10], fov: 40},
  s4b: {pos: [74, 17, 62], look: [50, 9, 6], fov: 40},
  s3: {pos: [-22.535, 20, 36.381], look: [0, 8, -6], fov: 40},
  s3b: {pos: [24, 15, 46], look: [0, 8, -4], fov: 40},
  s3c: {pos: [14, 12, 36], look: [0, 9, -2], fov: 40},
  s2: {pos: [-20, 30, 52], look: [-54, 5, -14], fov: 40},
  s2b: {pos: [-22, 24, 58], look: [-52, 5, 2], fov: 40},
  s1: {pos: [-70, 15, 58], look: [-100, 6, 6], fov: 40},
  s1b: {pos: [-80, 9, 44], look: [-100, 5, 8], fov: 40},
  s1c: {pos: [-124, 13, 52], look: [-100, 6, 5], fov: 40},
  cover: {pos: [-76, 12, 56], look: [-101, 6.5, 5], fov: 40},
};
export const ORBITS = {
  hook: {c: [X1, 6, 5], r: [72, 52], h: [16, 8], a: [-45, 22], fov: 40},
  mid: {c: [X3, 8, -6], r: [60, 48], h: [18, 12], a: [42, -28], fov: 40},
  fin: {c: [X1, 6, 5], r: [52, 72], h: [8, 16], a: [22, -45], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 200; scene.fog.far = 560; }
  const K = makeKit(scene, {lawn: '#8fbf63', asphalt: '#5d6170', cream: '#efe3c8', brickB: '#a8573f', roofT: '#6d4b3e', glassD: '#3b4c66',
    slab: '#a9a49a', legY: '#f0b62e', legD: '#4a4f5a', museR: '#b5432f', museRoof: '#4c5a55', museBase: '#cfc6b4', gold: '#d9a63a',
    spmt: '#f2c23a', river: '#c09a5a', limest: '#ddd5c4', cornice: '#c8bfae', churchS: '#b9b0a2', churchR: '#4a4e57', coal: '#2f2f33',
    pitA: '#8a6a4e', pitB: '#6f5644', rail: '#6d6f75', sandst: '#e2c99a', sandst2: '#cbb184', dome: '#6f9d93', jack: '#e8a23a', beam: '#4c525c',
    pearl: '#c9476a', tower: '#c9d3dd', towerG: '#8fa8c2', carA: '#c33b33', carB: '#3b5f9c', carC: '#e6e6e6', pole: '#6e4a33', wire: '#2b2d33'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -170; c.right = 170; c.top = 110; c.bottom = -110; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.1; }
  scene.onBeforeRender = (r_, s_, cam) => { if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); } };

  // ── земля (вершинные цвета: трава, карьер, берег)
  {
    const xs = []; for (let x = -380; x <= 380 + 1e-6; x += Math.abs(x) < 150 ? 1 : 6) xs.push(x);
    const zs = []; for (let z = 220; z >= -330 - 1e-6; z -= z < 60 && z > -90 ? 1 : 4) zs.push(z);
    const P = [], C = [], I = [], col = new THREE.Color();
    for (const z of zs) for (const x of xs) {
      const y = S(x, z); P.push(x, y, z);
      const pd = PIT(x, z);
      if (pd > 0) col.set(pd > 6 ? '#3a3638' : (Math.round(pd / 1.8) % 2 ? '#8a6a4e' : '#a07c58'));
      else if (RIV(x, z) > 0.05) col.set('#b7a47c');
      else if (z < -95) col.set(y > 4 ? '#9cb98a' : '#8db06c');
      else col.set(vnoise(x * 0.1, 1, z * 0.1) > 0.55 ? '#86b85e' : '#8fc066');
      C.push(col.r, col.g, col.b);
    }
    const nx = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // река
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(70, 7), M('river', {water: 1, opacity: 0.92, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.set(51, -0.9, -48); m.renderOrder = 5; scene.add(m); }
  // дорога вдоль всех площадок + разметка
  box(330, 0.14, 6, 'asphalt', 0, 0.09, RZ, {cast: false, r: 0.02});
  for (let x = -160; x < 165; x += 6) box(2.4, 0.03, 0.22, 'white', x, 0.18, RZ, {cast: false, r: 0.01});
  // машины на дороге (едут)
  const cars = []; { const CL = ['carA', 'carB', 'carC', 'carB', 'carA', 'carC']; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); scene.add(g);
    box(2.2, 0.75, 1.1, CL[i], 0, 0.62, 0, {parent: g, r: 0.18}); box(1.2, 0.55, 1.0, 'glassD', -0.1, 1.2, 0, {parent: g, r: 0.15});
    for (const sx of [-0.7, 0.7]) for (const sz of [-0.5, 0.5]) cyl(0.28, 0.28, 0.2, 'tyre', sx, 0.3, sz, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10});
    g.userData = {x0: -150 + i * 52, dir: i % 2 ? -1 : 1, v: 3 + (i % 3)}; cars.push(g); } }
  // фонари вдоль дороги
  for (let x = -150; x <= 150; x += 25) { cyl(0.12, 0.15, 5, 'dark', x, 2.6, RZ + 3.6, {seg: 6}); box(1.2, 0.15, 0.15, 'dark', x - 0.5, 5.1, RZ + 3.6, {r: 0.03}); box(0.5, 0.2, 0.35, 'lamp', x - 1.0, 4.95, RZ + 3.6, {mat: {emissive: 1, ei: 0.6}, cast: false}); }

  // ── 5. Школа Лагена: корпус, центральная башня, плита на «ногах»
  const sch = new THREE.Group(); scene.add(sch);
  const legs = [];
  { const W = 22, H = 9, D = 8, y0 = 1.9;
    box(W + 0.6, 0.6, D + 0.6, 'slab', 0, 1.6, 0, {parent: sch, r: 0.05});
    box(W, H, D, 'cream', 0, y0 + H / 2, 0, {parent: sch, r: 0.06});
    for (let f = 0; f < 5; f++) box(W + 0.16, 0.3, D + 0.16, 'brickB', 0, y0 + 0.2 + f * 1.8, 0, {parent: sch, r: 0.03, cast: false});
    box(W + 0.5, 0.4, D + 0.5, 'roofT', 0, y0 + H + 0.2, 0, {parent: sch, r: 0.05});
    for (let f = 0; f < 5; f++) for (let i = 0; i < 9; i++) { if (f === 0 && i === 4) continue; const x = -9.6 + i * 2.4; box(1.1, 1.0, 0.15, 'glassD', x, y0 + 1.1 + f * 1.8, D / 2 + 0.05, {parent: sch, cast: false}); }
    for (let f = 0; f < 5; f++) for (let i = 0; i < 3; i++) box(0.15, 1.0, 1.1, 'glassD', W / 2 + 0.05, y0 + 1.1 + f * 1.8, -2.4 + i * 2.4, {parent: sch, cast: false});
    box(5, 13, 5, 'cream', 0, y0 + 6.5, 0.6, {parent: sch, r: 0.06});
    for (let f = 0; f < 6; f++) box(1.2, 1.2, 0.15, 'glassD', 0, y0 + 1.2 + f * 2, 3.15, {parent: sch, cast: false});
    box(5.6, 0.5, 5.6, 'roofT', 0, y0 + 13.25, 0.6, {parent: sch, r: 0.05}); add(new THREE.ConeGeometry(2.9, 2.2, 4), 'roofT', 0, y0 + 14.6, 0.6, {parent: sch, rot: [0, Math.PI / 4, 0]});
    box(2.2, 2.4, 0.2, 'door', 0, y0 + 1.2, D / 2 + 0.1, {parent: sch});
    for (let iz = 0; iz < 3; iz++) for (let ix = 0; ix < 8; ix++) { const g = new THREE.Group(); g.position.set(-9.8 + ix * 2.8, 0, -3 + iz * 3); sch.add(g);
      const leg = cyl(0.26, 0.26, 1, 'legY', 0, 0.5, 0, {parent: g, seg: 8}); const foot = box(0.9, 0.18, 0.9, 'legD', 0, 0.09, 0, {parent: g, r: 0.03});
      legs.push({g, leg, foot, grp: (ix + iz) % 2}); }
  }
  // старое место школы: светлый след фундамента
  box(23, 0.06, 9, 'concrete', S5[0], 0.05, S5[1], {cast: false, r: 0.02});
  // Шанхай вдали: телебашня «Жемчужина» и высотки
  { const px = 168, pz = -205;
    for (const [dx, dz] of [[-3, -2], [3, -2], [0, 3]]) cyl(1.0, 1.4, 30, 'tower', px + dx, 15, pz + dz, {seg: 8, rot: [dz * 0.01, 0, -dx * 0.01]});
    add(new THREE.SphereGeometry(6, 16, 12), 'pearl', px, 32, pz); cyl(1.4, 1.4, 34, 'tower', px, 50, pz, {seg: 8});
    add(new THREE.SphereGeometry(3.6, 16, 12), 'pearl', px, 70, pz); cyl(0.9, 1.1, 14, 'tower', px, 80, pz, {seg: 8}); add(new THREE.SphereGeometry(1.3, 12, 8), 'pearl', px, 88, pz); cyl(0.2, 0.5, 12, 'tower', px, 96, pz, {seg: 6});
    const r = rnd(77); for (let i = 0; i < 9; i++) { const x = 120 + i * 13 + r() * 4, z = -185 - r() * 40, h = 28 + r() * 40, w = 7 + r() * 4; if (Math.abs(x - px) < 12) continue;
      box(w, h, w, i % 2 ? 'tower' : 'towerG', x, h / 2, z, {r: 0.1}); for (let k = 3; k < h - 2; k += 4) box(w + 0.3, 0.8, w + 0.3, 'glassD', x, k, z, {r: 0.05, cast: false}); } }

  // ── 4. Музей в Нинся: подиум и три яруса с выносными крышами, на самоходных тележках
  const mus = new THREE.Group(); scene.add(mus);
  const wheels = [];
  { box(22, 0.8, 17, 'spmt', 0, 1.0, 0, {parent: mus, r: 0.06});
    for (let i = 0; i < 12; i++) for (const sx of [-10.4, -7, 7, 10.4]) { const w = cyl(0.42, 0.42, 0.5, 'tyre', sx, 0.45, -7.4 + i * 1.35, {parent: mus, rot: [0, 0, Math.PI / 2], seg: 10}); wheels.push(w); }
    let y = 1.4; box(18, 2.4, 14, 'museBase', 0, y + 1.2, 0, {parent: mus, r: 0.06}); y += 2.4;
    const tier = (w, d, h, rw, rd) => { box(w, h, d, 'museR', 0, y + h / 2, 0, {parent: mus, r: 0.05});
      for (let i = 0; i < Math.round(w / 2.4); i++) box(0.9, h * 0.55, 0.15, 'glassD', -w / 2 + 1.2 + i * 2.4, y + h * 0.45, d / 2 + 0.05, {parent: mus, cast: false});
      y += h; const rg = new THREE.CylinderGeometry(rw * 0.6 / Math.SQRT2, (rw + 4) / Math.SQRT2, 1.6, 4, 1); rg.rotateY(Math.PI / 4);
      const roof = add(rg, 'museRoof', 0, y + 0.8, 0, {parent: mus}); roof.scale.set(1, 1, rd / rw); y += 1.6; };
    tier(14, 10, 5, 14, 10); tier(10, 7, 4.2, 10, 7); tier(6.5, 4.5, 3.6, 6.5, 4.5);
    cyl(0.25, 0.5, 2.2, 'gold', 0, y + 1.1, 0, {parent: mus, seg: 8}); add(new THREE.SphereGeometry(0.45, 10, 8), 'gold', 0, y + 2.4, 0, {parent: mus});
  }
  // колея тележек
  box(23, 0.06, 40, 'concrete', X4, 0.05, -5, {cast: false, r: 0.02});

  // ── 3. Indiana Bell: 8 этажей, известняк, карниз; стоит на катках; провода к столбам
  const bell = new THREE.Group(); bell.position.set(X3, 0, -6); scene.add(bell);
  { const W = 20, D = 12, H = 15, y0 = 1.0;
    for (let i = 0; i < 14; i++) cyl(0.4, 0.4, D + 2, 'legD', -9.1 + i * 1.4, 0.45, 0, {parent: bell, rot: [Math.PI / 2, 0, 0], seg: 10});
    box(W + 0.6, 0.3, D + 0.6, 'slab', 0, 0.95, 0, {parent: bell, r: 0.04});
    box(W, H, D, 'limest', 0, y0 + 0.1 + H / 2, 0, {parent: bell, r: 0.05});
    box(W + 0.4, 2.2, D + 0.4, 'cornice', 0, y0 + 0.1 + 1.1, 0, {parent: bell, r: 0.05});
    box(W + 0.9, 0.6, D + 0.9, 'cornice', 0, y0 + H + 0.1, 0, {parent: bell, r: 0.05});
    for (let f = 0; f < 7; f++) for (let i = 0; i < 7; i++) box(1.3, 1.1, 0.15, 'glass', -8.1 + i * 2.7, y0 + 3.4 + f * 1.75, D / 2 + 0.05, {parent: bell, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
    for (let f = 0; f < 7; f++) for (let i = 0; i < 4; i++) box(0.15, 1.1, 1.3, 'glass', W / 2 + 0.05, y0 + 3.4 + f * 1.75, -4.2 + i * 2.8, {parent: bell, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
    for (let f = 0; f < 7; f++) for (let i = 0; i < 4; i++) box(0.15, 1.1, 1.3, 'glass', -W / 2 - 0.05, y0 + 3.4 + f * 1.75, -4.2 + i * 2.8, {parent: bell, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
    for (let i = 0; i < 6; i++) cyl(0.35, 0.4, 2.0, 'white', -7.5 + i * 3, y0 + 1.25, D / 2 + 0.4, {parent: bell, seg: 10});
  }
  // столбы и провода: концы на здании — локальные точки, пересчитываются при повороте
  const poles = [[X3 + 13, 11], [X3 + 16, 8.5], [X3 + 19, 6]];
  poles.forEach(([x, z]) => { cyl(0.18, 0.22, 11, 'pole', x, 5.5, z, {seg: 6}); box(2.2, 0.18, 0.18, 'pole', x, 10.6, z, {r: 0.03}); });
  const wireEnds = [[10.6, 13.5, 4], [10.6, 14.2, 0], [10.6, 13.5, -4]];
  const wires = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1), M('wire')); scene.add(m); wires.push(m); }

  // ── 2. Костёл в Мосте: рельсы по дуге, угольный карьер, старый город
  { const N = 60; for (const off of [-2.6, 2.6]) { const pts = []; for (let i = -6; i <= N + 6; i++) { const u = i / N, p = cpath(u), a = cang(Math.min(1, Math.max(0, u))); pts.push([p[0] + Math.cos(a) * off, 0.12, p[1] - Math.sin(a) * off]); }
      K.tube(pts, 0.14, 'rail', {n: 160, rs: 5, cast: false});
      for (let i = -6; i <= N + 6; i += 1) { const u = i / N, p = cpath(Math.min(1, Math.max(0, u))), a = cang(Math.min(1, Math.max(0, u))); if (off > 0) { const sl = box(7.2, 0.12, 0.6, 'woodDark', p[0], 0.06, p[1], {cast: false, r: 0.02}); sl.rotation.y = a; } } } }
  const church = new THREE.Group(); scene.add(church);
  { const L = 26, W = 9, H = 9, y0 = 1.3;
    box(W + 1.4, 0.7, L + 1, 'spmt', 0, 0.75, 0, {parent: church, r: 0.05});
    box(W, H, L, 'churchS', 0, y0 + H / 2, 0, {parent: church, r: 0.05});
    const sh = new THREE.Shape(); sh.moveTo(-W / 2 - 0.5, 0); sh.lineTo(W / 2 + 0.5, 0); sh.lineTo(0, 7.5); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: L + 0.8, bevelEnabled: false}), 'churchR', 0, y0 + H, -L / 2 - 0.4, {parent: church});
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const z = -L / 2 + 2.2 + i * 4.3;
      box(1.0, 7.5, 1.3, 'churchS', s * (W / 2 + 0.5), y0 + 3.75, z, {parent: church, r: 0.05});
      if (i < 5) { box(0.15, 5.2, 1.5, 'glassD', s * (W / 2 + 0.05), y0 + 4.2, z + 2.15, {parent: church, cast: false}); add(new THREE.ConeGeometry(0.75, 1.2, 4), 'glassD', s * (W / 2 + 0.02), y0 + 7.4, z + 2.15, {parent: church, rot: [0, Math.PI / 4, 0], cast: false}).scale.set(0.2, 1, 1); } }
    box(1.8, 6, 0.15, 'glassD', 0, y0 + 4.5, L / 2 + 0.05, {parent: church, cast: false}); box(2.4, 3.2, 0.2, 'door', 0, y0 + 1.6, L / 2 + 0.06, {parent: church});
    cyl(0.9, 0.9, 3, 'churchR', 0, y0 + H + 8, -6, {parent: church, seg: 8}); add(new THREE.ConeGeometry(1.2, 5, 8), 'churchR', 0, y0 + H + 12, -6, {parent: church}); add(new THREE.SphereGeometry(0.3, 8, 6), 'gold', 0, y0 + H + 14.7, -6, {parent: church});
  }
  // старый Мост: дома между костёлом и карьером
  const town = []; [[-74, -34, 0.1], [-66, -36, -0.1], [-42, -35, 0.15], [-34, -24, 1.4], [-80, -26, 0.3], [-36, -36, 0.05]].forEach(([x, z, a], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; scene.add(g); house(K, 0, -2.4, 2.4, {parent: g, w: 4.8}); g.userData.i = i; town.push(g); });
  // экскаватор на дне карьера
  { const g = new THREE.Group(); g.position.set(-53, -8, -62); g.rotation.y = 0.6; scene.add(g);
    box(4, 0.8, 3, 'legD', 0, 0.45, 0, {parent: g, r: 0.08}); box(3.4, 2.2, 2.6, 'spmt', 0, 2.0, 0, {parent: g, r: 0.08});
    const arm = box(0.5, 0.5, 7, 'spmt', 0, 3.6, 3.6, {parent: g, r: 0.05}); arm.rotation.x = -0.5; box(1.6, 1.2, 1.2, 'legD', 0, 1.6, 7, {parent: g, r: 0.08});
    for (let i = 0; i < 5; i++) add(blob(0.9 + 0.3 * i % 2, 300 + i, 0.25, 1.4), 'coal', -6 + i * 1.6, 0.4, 3 - i * 0.5, {parent: g}); }

  // ── 1. Особняк в Баку: песчаник, три этажа арочных окон, угловые башни с куполами
  const man = new THREE.Group(); scene.add(man);
  { const W = 26, D = 14, H = 10, y0 = 0.15;
    box(W, H, D, 'sandst', 0, y0 + H / 2, 0, {parent: man, r: 0.06});
    box(W + 0.5, 0.5, D + 0.5, 'sandst2', 0, y0 + 0.25, 0, {parent: man, r: 0.05});
    for (const y of [3.4, 6.7]) box(W + 0.3, 0.3, D + 0.3, 'sandst2', 0, y0 + y, 0, {parent: man, r: 0.04, cast: false});
    box(W + 0.8, 0.6, D + 0.8, 'sandst2', 0, y0 + H, 0, {parent: man, r: 0.05});
    for (let f = 0; f < 3; f++) for (let i = 0; i < 8; i++) { const x = -9.1 + i * 2.6; if (f === 0 && (i === 3 || i === 4)) continue;
      box(1.2, 1.9, 0.15, 'glassD', x, y0 + 1.5 + f * 3.3, D / 2 + 0.05, {parent: man, cast: false});
      add(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 10, 1, false, 0, Math.PI), 'glassD', x, y0 + 2.45 + f * 3.3, D / 2 + 0.05, {parent: man, rot: [Math.PI / 2, 0, Math.PI / 2], cast: false}); }
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) box(0.15, 1.9, 1.2, 'glassD', W / 2 + 0.05, y0 + 1.5 + f * 3.3, -4.5 + i * 3, {parent: man, cast: false});
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) box(0.15, 1.9, 1.2, 'glassD', -W / 2 - 0.05, y0 + 1.5 + f * 3.3, -4.5 + i * 3, {parent: man, cast: false});
    box(4.2, 3.0, 0.25, 'door', 0, y0 + 1.5, D / 2 + 0.08, {parent: man}); box(5.4, 0.3, 1.4, 'sandst2', 0, y0 + 4.6, D / 2 + 0.7, {parent: man, r: 0.04});
    for (const s of [-1, 1]) { cyl(2.3, 2.3, 12, 'sandst', s * (W / 2 - 0.6), y0 + 6, D / 2 - 0.6, {parent: man, seg: 12});
      cyl(2.6, 2.6, 0.5, 'sandst2', s * (W / 2 - 0.6), y0 + 12.1, D / 2 - 0.6, {parent: man, seg: 12});
      add(new THREE.SphereGeometry(2.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'dome', s * (W / 2 - 0.6), y0 + 12.35, D / 2 - 0.6, {parent: man});
      for (let f = 0; f < 3; f++) box(1.0, 1.7, 0.15, 'glassD', s * (W / 2 - 0.6), y0 + 1.6 + f * 3.3, D / 2 + 1.75, {parent: man, cast: false}); }
  }
  // рельсы под особняком (видны сбоку) и упорная балка с домкратами
  for (const x of [-10, 10]) box(0.5, 0.3, 15.5, 'rail', X1 + x, 0.15, 2.25, {cast: false, r: 0.03});
  const beamM = box(20, 1.0, 0.8, 'beam', X1, 0.55, BEAMZ + 0.4, {r: 0.05});
  const jacks = []; for (let i = 0; i < 9; i++) { const x = X1 - 8.25 + i * 2.06;
    const body = cyl(0.32, 0.32, 1.4, 'jack', x, 0.65, 0, {rot: [Math.PI / 2, 0, 0], seg: 10}); const rod = cyl(0.16, 0.16, 1, 'metal', x, 0.65, 0, {rot: [Math.PI / 2, 0, 0], seg: 8}); jacks.push({body, rod}); }
  // старый фундамент и полоса расширения дороги
  const roadW = box(34, 0.14, 1, 'asphalt', X1, 0.11, RZ - 3, {cast: false, r: 0.02});

  // ── деревья и облака
  { const r = rnd(9); const busy = (x, z) => (z > -45 && z < 30 && Math.abs(x - X1) < 22) || (Math.abs(x - X3) < 18 && z > -22 && z < 20) || (Math.abs(x - X4) < 18 && z > -36 && z < 20)
      || (x > 80 && x < 124 && z > -26 && z < 30) || (x > -84 && x < -26 && z > -84 && z < 24) || (z > RZ - 6 && z < RZ + 6) || RIV(x, z) > 0;
    for (let i = 0, n = 0; i < 1600 && n < 120; i++) { const x = lerp(-170, 170, r()), z = lerp(-150, 60, r()); if (busy(x, z)) continue; const y = S(x, z) - 0.05;
      n % 3 ? tree(x, y, z, 2.6 + r() * 1.4, 1.5 + r() * 0.7, n + 300) : fir(x, y, z, 2.4 + r() * 1.2, false); n++; } }
  const clouds = [cloud(sky, -160, 100, -285, 6.0, 61), cloud(sky, -40, 115, -300, 6.5, 62), cloud(sky, 90, 105, -285, 5.5, 63), cloud(sky, 210, 118, -255, 6.5, 64), cloud(sky, -260, 110, -225, 5, 65)];

  const ez = (k) => (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
  const va = new THREE.Vector3(), vb = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    cars.forEach((g) => { const u = g.userData; let x = u.x0 + u.dir * u.v * t; x = ((x + 165) % 330 + 330) % 330 - 165; g.position.set(x, 0.16, RZ + (u.dir > 0 ? 1.5 : -1.5)); g.rotation.y = u.dir > 0 ? 0 : Math.PI; });
    // 5: ровный ход (лёгкий разгон/торможение), ноги шагают группами
    { const m = q.m5 ?? 0, k = ez(m); sch.position.set(lerp(S5[0], E5[0], k), 0, lerp(S5[1], E5[1], k)); sch.rotation.y = ROT5 * k;
      const walking = m > 0.001 && m < 0.999, ph = m * 26;
      legs.forEach((L) => { const s = walking ? Math.max(0, Math.sin((ph + L.grp * 0.5) * Math.PI * 2)) : 0, lift = 0.35 * s;
        L.foot.position.y = 0.09 + lift; L.leg.scale.y = 1.3 - lift; L.leg.position.y = lift + (1.3 - lift) / 2; }); }
    // 4
    { const k = ez(q.m4 ?? 0), z = lerp(M4Z0, M4Z1, k); mus.position.set(X4, 0, z); wheels.forEach((w) => { w.rotation.x = (z - M4Z0) / 0.42; }); }
    // 3: поворот на 90° по часовой (вид сверху), провода следуют
    { const k = ez(q.r3 ?? 0); bell.rotation.y = -Math.PI / 2 * k; bell.updateMatrixWorld(true);
      wires.forEach((m, i) => { const pi = i % 3, P = poles[pi]; va.set(P[0] + (i < 3 ? -0.9 : 0.9), 10.7, P[1]); vb.set(...wireEnds[pi]); vb.z += i < 3 ? -0.5 : 0.5; bell.localToWorld(vb);
        const mid = va.clone().add(vb).multiplyScalar(0.5); mid.y -= 0.6; // лёгкий провис
        m.position.copy(mid); m.lookAt(vb); m.scale.z = va.distanceTo(vb); }); }
    // 2: дома уходят, костёл едет по дуге
    { const tw = q.town ?? 0; town.forEach((g) => { const s = sm(tw * 1.6 - g.userData.i * 0.12); g.position.y = -7.5 * s; g.visible = s < 0.999; });
      const k = ez(q.m2 ?? 0), p = cpath(k); church.position.set(p[0], 0, p[1]); church.rotation.y = cang(k); }
    // 1: особняк отъезжает назад, домкраты выдвигаются, дорога шире
    { const k = ez(q.m1 ?? 0), z = M1Z0 - M1D * k; man.position.set(X1, 0, z);
      const front = z + 7.1, len = BEAMZ - front, w = sm(q.w1 ?? 0), dn = -1.6 * sm(w * 2.5);
      jacks.forEach(({body, rod}) => { body.position.set(body.position.x, 0.65 + dn, BEAMZ - 0.7); rod.scale.y = Math.max(0.05, len - 1.4); rod.position.set(rod.position.x, 0.65 + dn, front + (len - 1.4) / 2); body.visible = rod.visible = w < 0.999; });
      beamM.position.y = 0.55 + dn; beamM.visible = w < 0.999;
      const L = 0.01 + 10 * w; roadW.scale.z = L; roadW.position.z = RZ - 3 - L / 2; roadW.visible = w > 0.005; }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
