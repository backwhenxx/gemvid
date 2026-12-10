// @ts-nocheck
// Мир «Топ-5 снежных рекордов по высоте» (10.12, по образцу holod), 1 ед. = 1 м. Пять станций в ряд по x, растут по размеру:
// 5 — снежинка 38 см над пнём с тарелкой; 4 — Силвер-Лейк: машину засыпает слоем 1,93 м; 3 — Ибуки: столб снега 11,82 м
// глотает тории (слои на срезе); 2 — Татеяма: коридор в стенах 20 м, по нему едет автобус; 1 — Маунт-Бейкер: столб 29 м
// за зиму рядом с домом в 10 этажей, потом оседает (squash). Гора Бейкер — конус вдали.
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, hash3, vnoise, house, fence} from '../kit';

export const NEAR = 0.5;
export const SX = [-40, -28, -8, 25, 59];
const H4 = 1.93, H3 = 11.82, H1 = 29, HW = 20;

// земля: ровно у станций и в коридоре, бугры дальше, подъём к горам сзади
export function S(x, z) {
  const corr = x > 12 && x < 38 && z > -64 && z < 24 ? 1 : 0;
  const n = 0.35 * Math.sin(x * 0.21 + z * 0.17) + 0.4 * vnoise(x * 0.1, 1, z * 0.1);
  return n * sm((Math.abs(z) - 10) / 14) * (1 - corr) + 6 * sm((-z - 70) / 40);
}

export const T = {
  flake: [SX[0] - 0.25, 0.98, 0], plate: [SX[0] - 0.33, 0.64, 0.05], mail: [SX[0] + 0.75, 1.25, -0.8],
  car: [SX[1] - 0.6, 1.3, 0.2], ant: [SX[1] - 1.1, 2.6, -0.3], lvl4: [SX[1] + 2.6, H4, 1.6],
  torii: [SX[2], 6.4, -1], lvl3: [SX[2] - 4, H3, 3], meteo: [SX[2] + 11, 4.5, -8],
  wall: [21.4, 17, -2], bus: [25, 3.4, -6], plow: [39, 2.4, 14],
  lvl1: [SX[4], H1, 0], tower: [73, 29.5, 1], baker: [95, 120, -330], lvl1s: [SX[4], H1 * 0.33, 0],
};
export const CAMS = {
  hook0: {pos: [61, 9, 44], look: [61.5, 12, -2], fov: 40},
  hook: {pos: [67, 15, 62], look: [66, 14, -2], fov: 40},
  wide: {pos: [72, 42, 112], look: [12, 8, -20], fov: 40},
  c5: {pos: [SX[0] + 0.2, 1.55, 2.4], look: [SX[0] - 0.25, 0.85, 0], fov: 40},
  c4: {pos: [SX[1] + 1, 2.4, 11], look: [SX[1], 1.0, 0], fov: 40},
  c3: {pos: [SX[2] + 2, 8, 36], look: [SX[2], 6.3, 0], fov: 40},
  c2: {pos: [25.5, 11, 58], look: [25, 8, 0], fov: 40},
  c2b: {pos: [26, 30, 44], look: [25, 4, -18], fov: 40},
  c1: {pos: [67, 15, 62], look: [66, 14, -2], fov: 40},
  c1b: {pos: [61, 9, 38], look: [61, 8, -3], fov: 40},
  fin: {pos: [50, 28, 95], look: [44, 12, -10], fov: 40},
  cover: {pos: [66, 13, 58], look: [65, 14, -2], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {snowB: '#f2f6f9', snowShade: '#c6d5e4', layer: '#b9cbe0', dust: '#c9b99b', car: '#b8433a', torii: '#c94a32', toriiTop: '#2d2a2a',
    bus: '#eef0ea', busStripe: '#2f7a5a', pole: '#c8443a', mailR: '#b8433a', plow: '#e2a634', orange: '#e0883a', yakut: '#8f6a4c', tower: '#d9cbb4', towerD: '#8c7e6c', dome: '#e9ecef'});
  const {add, box, cyl, blob, fir, cloud, smoke} = K;

  // земля
  {
    const xs = [], zs = []; for (let x = -70; x <= 110 + 1e-6; x += 1) xs.push(x); for (let z = 45; z >= -100 - 1e-6; z -= 1) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color(), c1 = new THREE.Color('#f4f7fa'), c2 = new THREE.Color('#cbd8e5');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      let x = xs[i], z = zs[j];
      const y = S(x, z); P.push(x, y + (hash3(i, j, 3) - 0.5) * 0.05 * sm((Math.abs(z) - 10) / 14), z);
      c.copy(c1).lerp(c2, Math.min(1, Math.max(0, 0.4 - y)) * 0.35 + hash3(i, j, 4) * 0.12); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.06})); m.receiveShadow = true; scene.add(m);
  }
  hills(K, 'snow', -99.5, -190, (x, z) => 6 + 16 * sm((-z - 100) / 50) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 2 * vnoise(x * 0.08, 0, z * 0.08), 4);
  // гора Бейкер и соседние вершины (далеко, в дымке)
  add(new THREE.ConeGeometry(140, 150, 11, 3), 'snow', 95, 70, -340, {cast: false, recv: false, rot: [0, 0.3, 0]});
  add(new THREE.ConeGeometry(90, 80, 9, 2), 'hillFar', -10, 35, -300, {cast: false, recv: false});
  add(new THREE.ConeGeometry(70, 60, 8, 2), 'hillFar', 180, 25, -280, {cast: false, recv: false});
  // ельник вокруг
  { const r = rnd(7); for (let i = 0; i < 140; i++) { const x = lerp(-68, 108, r()), z = lerp(-95, -14, r());
    if (x > 12 && x < 40 && z > -66) continue; fir(x, S(x, z) - 0.05, z, 1.2 + r() * 1.4, true); } }
  for (const [x, z, s] of [[-43.5, -5, 0.9], [-36, -7, 1.1], [-33, -4, 0.8], [-22, -6, 1.2], [-19, -10, 1.5], [6, -12, 1.8], [10, -6, 1.3], [44, -10, 2], [50, -16, 2.4], [86, -9, 2.2], [92, -14, 2.6], [47, 6, 1.6]]) fir(x, S(x, z) - 0.05, z, s, true);
  const clouds = [cloud(sky, -40, 46, -170, 6, 51), cloud(sky, 30, 54, -190, 7, 52), cloud(sky, 90, 44, -160, 5.5, 53)];

  // снежный «столб»: блок с закруглением, срез со слоями-полосами (выступают на 0.15)
  const column = (x, z, w, d, Hmax, lines, role = 'snowB', lineRole = 'layer') => {
    const m = box(w, 1, d, role, x, 0, z, {r: 0.12}); m.visible = false;
    const L = lines.map((f) => { const b = box(w + 0.3, 0.16, d + 0.3, lineRole, x, f * Hmax, z, {r: 0.04, cast: false}); b.userData.f = f; b.visible = false; return b; });
    const tops = []; { const r = rnd(Math.round(x * 7 + 99)); for (let i = 0; i < 6; i++) { const t = add(blob(Math.min(w, d) * (0.12 + 0.06 * r()), i + x, 0.25, 1.4, 1.6, 0.35, 1.3, 1), role, x + (r() - 0.5) * w * 0.6, 0, z + (r() - 0.5) * d * 0.6, {cast: false}); t.visible = false; tops.push(t); } }
    return (k, sq = 1) => {
      // блок всегда есть: низ на −0.6, верх выходит из-под земли (при k=0 он на 0.2 ниже земли) — без появления скачком
      const top = -0.2 + (Hmax + 0.2) * k * sq, h = Math.max(top, 0); m.visible = k > 0.001; m.scale.y = top + 0.6; m.position.y = (top - 0.6) / 2;
      // полосы и комья не появляются скачком: полосы едут вместе с верхом (доля высоты), комья растут с толщиной слоя
      L.forEach((b) => { b.position.y = b.userData.f * top - 0.4 * (1 - Math.min(1, h / 2)); b.visible = m.visible; });
      const ts = Math.min(1, h / 1.2); tops.forEach((t) => { t.position.y = top - 0.05 * ts; t.scale.setScalar(Math.max(ts, 0.01)); t.visible = m.visible; });
    };
  };

  // ── 5: снежинка 38 см над пнём с тарелкой, почтовый ящик, санки, забор, изба с дымом
  {
    const x0 = SX[0];
    cyl(0.32, 0.38, 0.62, 'trunk', x0 - 0.33, 0.28, 0.05, {seg: 10});
    cyl(0.31, 0.31, 0.04, 'wood', x0 - 0.33, 0.61, 0.05, {seg: 14});
    cyl(0.12, 0.09, 0.025, 'white', x0 - 0.33, 0.66, 0.05, {seg: 18});
    cyl(0.045, 0.05, 1.15, 'woodDark', x0 + 0.75, 0.55, -0.8, {seg: 6});
    box(0.48, 0.32, 0.3, 'mailR', x0 + 0.75, 1.24, -0.8, {r: 0.05}); box(0.5, 0.06, 0.34, 'snow', x0 + 0.75, 1.43, -0.8, {r: 0.03, cast: false});
    box(0.04, 0.16, 0.03, 'white', x0 + 0.93, 1.38, -0.64, {});
    const sl = new THREE.Group(); sl.position.set(x0 - 1.1, 0.02, 0.7); sl.rotation.y = 0.5; scene.add(sl);
    for (const s of [-1, 1]) box(1.0, 0.04, 0.04, 'metal', 0, 0.03, s * 0.2, {parent: sl, r: 0.01});
    for (let k = 0; k < 5; k++) box(0.12, 0.03, 0.46, 'wood', -0.36 + k * 0.18, 0.16, 0, {parent: sl, r: 0.01});
    for (const s of [-1, 1]) for (const dx of [-0.3, 0.3]) box(0.03, 0.12, 0.03, 'metal', dx, 0.09, s * 0.2, {parent: sl});
    fence(K, S, x0 - 4.5, x0 + 4.4, -2.6, true);
    const g = new THREE.Group(); g.position.set(x0 + 3, 0, -7.5); g.scale.setScalar(0.6); scene.add(g);
    house(K, 0, -1.6, 1.6, {snow: true, parent: g, wall: 'wood'});
  }
  const smk = [smoke(SX[0] + 3 + 0.81, 3.6, -8.4, 6, 0.6)];
  // снежинка: 6 лучей с веточками, в плоскости XY
  const flake = new THREE.Group(); scene.add(flake);
  {
    const fm = {mat: {emissive: 1, ei: 0.25}, cast: false};
    for (let a = 0; a < 6; a++) {
      const arm = new THREE.Group(); arm.rotation.z = a * Math.PI / 3; flake.add(arm);
      box(0.19, 0.024, 0.012, 'ice', 0.095, 0, 0, {...fm, parent: arm, r: 0.004});
      for (const [p, L] of [[0.07, 0.06], [0.13, 0.045]]) for (const s of [-1, 1]) {
        const b = box(L, 0.018, 0.012, 'ice', p + L * 0.35, s * L * 0.35, 0, {...fm, parent: arm, r: 0.004}); b.rotation.z = s * Math.PI / 4;
      }
    }
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.014, 6), 'ice', 0, 0, 0, {...fm, parent: flake, rot: [Math.PI / 2, 0, 0]});
  }

  // ── 4: Силвер-Лейк — машина, слой 1,93 м, мерная рейка, домик
  const car = new THREE.Group(); car.position.set(SX[1] - 0.6, 0, -0.2); car.rotation.y = 0.45; scene.add(car);
  {
    box(4.2, 0.72, 1.8, 'car', 0, 0.66, 0, {parent: car, r: 0.14});
    box(2.3, 0.62, 1.6, 'car', -0.25, 1.3, 0, {parent: car, r: 0.12});
    box(2.0, 0.42, 1.64, 'glassDark', -0.25, 1.32, 0, {parent: car, r: 0.06});
    box(2.36, 0.4, 1.4, 'glassDark', -0.25, 1.32, 0, {parent: car, r: 0.06});
    for (const sx of [-1.35, 1.35]) for (const s of [-1, 1]) cyl(0.36, 0.36, 0.26, 'tyre', sx, 0.36, s * 0.8, {parent: car, rot: [Math.PI / 2, 0, 0], seg: 12});
    for (const s of [-1, 1]) box(0.05, 0.14, 0.3, 'lamp', 2.11, 0.8, s * 0.6, {parent: car, mat: {emissive: 1, ei: 0.6}, cast: false});
    box(2.2, 0.12, 1.5, 'snow', -0.25, 1.66, 0, {parent: car, r: 0.05, cast: false});
    cyl(0.012, 0.016, 1.05, 'metal', -1.25, 2.12, -0.55, {parent: car, seg: 5});
    box(0.28, 0.17, 0.012, 'orange', -1.11, 2.55, -0.55, {parent: car, cast: false, mat: {side: THREE.DoubleSide}});
  }
  const snow4 = column(SX[1] - 0.6, -0.6, 9, 7, H4, [0.3, 0.62], 'snowB', 'layer');
  for (let k = 0; k < 12; k++) cyl(0.06, 0.06, 0.25, k % 2 ? 'white' : 'pole', SX[1] + 2.6, 0.125 + k * 0.25, 1.6, {seg: 8});
  { const g = new THREE.Group(); g.position.set(SX[1] - 2.5, 0, -9); g.scale.setScalar(0.55); scene.add(g); house(K, 0, -1.6, 1.6, {snow: true, parent: g, wall: 'yakut'}); }
  smk.push(smoke(SX[1] - 2.5 + 0.74, 3.3, -9.8, 6, 0.55));
  for (let k = 0; k < 2; k++) { const x = SX[1] + 4.5 + k * 3, z = -4 - k * 2; cyl(0.05, 0.06, 2.8, 'woodDark', x, 1.4, z, {seg: 6}); box(0.22, 0.12, 0.22, 'lamp', x + 0.12, 2.75, z, {mat: {emissive: 1, ei: 0.8, win: 1}, cast: false}); }

  // ── 3: Ибуки — тории, каменные фонари, мерный столб 14 м, метеостанция с куполом справа
  {
    const x0 = SX[2], z0 = -1;
    for (const s of [-1, 1]) { cyl(0.3, 0.34, 6, 'torii', x0 + s * 2.4, 3, z0, {seg: 12}); cyl(0.38, 0.38, 0.4, 'toriiTop', x0 + s * 2.4, 0.18, z0, {seg: 12}); }
    box(5.6, 0.32, 0.36, 'torii', x0, 5.0, z0, {r: 0.04});
    box(7.4, 0.36, 0.62, 'torii', x0, 6.05, z0, {r: 0.05}); box(7.9, 0.24, 0.7, 'toriiTop', x0, 6.36, z0, {r: 0.06});
    box(0.4, 0.7, 0.3, 'toriiTop', x0, 5.55, z0, {r: 0.03});
    box(7.6, 0.14, 0.5, 'snow', x0, 6.55, z0, {r: 0.05, cast: false});
    for (const s of [-1, 1]) { const x = x0 + s * 4.2, z = z0 + 2.2;
      box(0.6, 0.3, 0.6, 'stone', x, 0.15, z, {r: 0.04}); cyl(0.12, 0.14, 0.9, 'stone', x, 0.75, z, {seg: 6});
      box(0.6, 0.45, 0.6, 'stone', x, 1.4, z, {r: 0.04}); box(0.3, 0.22, 0.62, 'lamp', x, 1.4, z, {mat: {emissive: 1, ei: 0.5, win: 1}, cast: false});
      add(new THREE.ConeGeometry(0.62, 0.4, 4), 'stone', x, 1.83, z, {rot: [0, Math.PI / 4, 0]}); add(new THREE.ConeGeometry(0.5, 0.24, 4), 'snow', x, 1.99, z, {rot: [0, Math.PI / 4, 0], cast: false}); }
    for (let k = 0; k < 14; k++) cyl(0.16, 0.16, 1, k % 2 ? 'white' : 'pole', x0 - 4, 0.5 + k, 3, {seg: 10});
    cyl(0.22, 0.22, 0.12, 'woodDark', x0 - 4, 14.06, 3, {seg: 10});
    const mx = x0 + 11, mz = -8;
    box(6, 3.2, 4.5, 'white', mx, 1.6, mz, {r: 0.08}); box(6.3, 0.18, 4.8, 'snow', mx, 3.3, mz, {r: 0.05, cast: false});
    for (let k = 0; k < 3; k++) box(0.8, 0.7, 0.08, 'glass', mx - 2 + k * 2, 1.9, mz + 2.27, {mat: {emissive: 1, ei: 0.8, win: 1}, cast: false});
    cyl(0.9, 1.0, 1.2, 'white', mx + 1, 4.0, mz, {seg: 12}); add(new THREE.SphereGeometry(1.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'dome', mx + 1, 4.6, mz, {});
    cyl(0.05, 0.05, 3, 'metal', mx - 2.2, 4.7, mz - 1, {seg: 5});
  }
  const snow3 = column(SX[2] - 0.5, -0.5, 11, 9, H3, [0.14, 0.3, 0.45, 0.62, 0.78, 0.9], 'snowB', 'layer');

  // ── 2: Татеяма — коридор: дорога и стены 20 м со слоями пыли, автобус, роторный снегоочиститель
  {
    box(7.4, 0.3, 82, 'asphalt', 25, 0.0, -21, {r: 0.04});
    for (const [cx, inner] of [[18.25, 21.5], [31.75, 28.5]]) {
      box(6.5, HW, 76, 'snowB', cx, HW / 2 - 0.1, -24, {r: 0.6});
      for (const [y, rl] of [[3.2, 'dust'], [6.1, 'layer'], [8.4, 'dust'], [11.5, 'layer'], [14.2, 'dust'], [17.3, 'layer']]) box(6.8, 0.22 + 0.1 * hash3(y, cx, 1), 76.3, rl, cx, y, -24, {r: 0.05, cast: false});
      const r = rnd(Math.round(cx * 13)); for (let i = 0; i < 9; i++) add(blob(1.6 + r(), i + cx, 0.25, 1.4, 1.5, 0.35, 1.4, 1), 'snowB', cx + (r() - 0.5) * 3, HW - 0.3, 12 - i * 8.5 - r() * 3, {cast: false});
    }
  }
  const bus = new THREE.Group(); scene.add(bus);
  {
    box(2.5, 2.9, 11, 'bus', 0, 1.85, 0, {parent: bus, r: 0.3});
    box(2.56, 0.36, 11.06, 'busStripe', 0, 1.0, 0, {parent: bus, r: 0.05});
    box(2.56, 0.85, 9.6, 'glassDark', 0, 2.35, 0.3, {parent: bus, r: 0.05});
    box(2.2, 1.1, 11.06, 'glassDark', 0, 2.25, 0, {parent: bus, r: 0.05});
    for (const z of [-3.6, 3.4]) for (const s of [-1, 1]) cyl(0.52, 0.52, 0.34, 'tyre', s * 1.12, 0.52, z, {parent: bus, rot: [0, 0, Math.PI / 2], seg: 12});
    for (const s of [-1, 1]) box(0.36, 0.2, 0.06, 'lamp', s * 0.85, 0.85, 5.52, {parent: bus, mat: {emissive: 1, ei: 0.8}, cast: false});
    for (const s of [-1, 1]) box(0.36, 0.2, 0.06, 'lamp', s * 0.85, 0.85, -5.52, {parent: bus, mat: {emissive: 1, ei: 0.8}, cast: false});
  }
  {
    const x = 39, z = 14, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -0.6; scene.add(g);
    box(2.4, 1.8, 4.2, 'plow', 0, 1.4, 0, {parent: g, r: 0.15}); box(2.2, 1.1, 1.8, 'plow', 0, 2.6, -0.8, {parent: g, r: 0.12});
    box(2.26, 0.6, 1.6, 'glassDark', 0, 2.7, -0.8, {parent: g, r: 0.05});
    cyl(0.9, 0.9, 2.8, 'metal', 0, 1.0, 2.6, {parent: g, rot: [0, 0, Math.PI / 2], seg: 14});
    cyl(0.3, 0.35, 2.2, 'plow', 0.6, 2.9, 1.8, {parent: g, rot: [0.5, 0, 0], seg: 10});
    for (const z2 of [-1.3, 0.9]) for (const s of [-1, 1]) cyl(0.5, 0.5, 0.4, 'tyre', s * 1.15, 0.5, z2, {parent: g, rot: [0, 0, Math.PI / 2], seg: 12});
  }

  // ── 1: Маунт-Бейкер — столб 29 м (слои по месяцам), дом в 10 этажей, база с домиком
  {
    const x0 = 73, z0 = -4, W = 12, D = 10, Hf = 2.9;
    box(W, 10 * Hf, D, 'tower', x0, 5 * Hf, z0, {r: 0.1});
    for (let f = 1; f < 10; f++) box(W + 0.3, 0.22, D + 0.3, 'towerD', x0, f * Hf, z0, {r: 0.03, cast: false});
    box(W + 0.4, 0.5, D + 0.4, 'towerD', x0, 10 * Hf + 0.2, z0, {r: 0.05}); box(W + 0.2, 0.25, D + 0.2, 'snow', x0, 10 * Hf + 0.58, z0, {r: 0.05, cast: false});
    for (let f = 0; f < 10; f++) for (let k = 0; k < 4; k++) {
      const y = f * Hf + 1.55, x = x0 - W / 2 + 1.6 + k * 2.93;
      if (f === 0 && k === 1) { box(1.6, 2.3, 0.3, 'door', x, 1.15, z0 + D / 2 + 0.05, {r: 0.03}); continue; }
      box(1.6, 1.4, 0.3, 'glass', x, y, z0 + D / 2 + 0.04, {r: 0.04, cast: false, mat: {emissive: 1, ei: 0.5, win: 1}});
      if (k < 3) box(1.6, 1.4, 0.3, 'glass', x0 - W / 2 - 0.04, y, z0 - D / 2 + 1.7 + k * 3.3, {r: 0.04, cast: false, rot: [0, Math.PI / 2, 0], mat: {emissive: 1, ei: 0.5, win: 1}});
    }
    const g = new THREE.Group(); g.position.set(50, 0, -12); scene.add(g); house(K, 0, -2.5, 2.5, {snow: true, parent: g, wall: 'wood', w: 7});
    for (let k = 0; k < 4; k++) { const x = 47 + k * 9, z = -24 - k * 2; cyl(0.25, 0.3, 9, 'metal', x, 4.5, z, {seg: 6}); box(3.2, 0.3, 0.3, 'metal', x, 8.9, z, {}); }
  }
  const snow1 = column(SX[4], 0, 8, 8, H1, [0.12, 0.3, 0.52, 0.72, 0.88], 'snowB', 'layer');
  smk.push(smoke(50 + 1.35, 6.2, -12 - 0.7, 6, 0.8));

  // q: flake 0..1 — падение; s4, s3, s1 0..1 — высота снега; bus 0..1 — проезд; squash 0..1 — оседание
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.08 * i); });
    smk.forEach((f) => f(t * 0.6, 1));
    const fp = sm(q.flake ?? 0);
    flake.position.set(SX[0] - 0.25 + 0.12 * Math.sin(fp * 5) * (1 - fp), lerp(2.6, 0.98, fp), 0.0);
    flake.rotation.set(-0.25 * (1 - fp), 0.4 * Math.sin(t * 0.7) * (1 - 0.6 * fp), t * 0.15 + fp * 1.2);
    snow4(sm(q.s4 ?? 0)); snow3(sm(q.s3 ?? 0));
    snow1(sm(q.s1 ?? 0), lerp(1, 0.33, sm(q.squash ?? 0)));
    const bp = q.bus ?? 0; bus.position.set(25 - 1.6, 0.15, lerp(30, -30, bp));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
