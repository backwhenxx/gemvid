// @ts-nocheck
// Мир «Топ-5 самых высоких волн в открытом море» (15.12, «Хм, интересно!»), 1 ед. = 1 м.
// Штормовой океан, пять «станций» в ряд по x через 200 м. У каждой станции своя волна-вал (гребень вдоль x,
// идёт к +z): высота q.h5..q.h1 (м), положение гребня q.w5..q.w1 (z). Жёлтая мерка q.r5..q.r1 (0..1) — от подошвы до гребня.
// №5 Уклулет — оранжевый буй; №4 Драупнер — платформа с лазером; №3 Назарэ — мыс с фортом и красным маяком,
// тёмная полоса подводного каньона (q.cn); №2 Иван — жёлтый буй-датчик;
// №1 Рамапо — танкер 146 м, мачта с «вороньим гнездом»; q.bld 0..1 — 11-этажный дом-мерка встаёт из воды рядом.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1.5;
export const XS = {5: -400, 4: -200, 3: 0, 2: 200, 1: 400};
export const HS = {5: 17.6, 4: 25.6, 3: 26.2, 2: 27.7, 1: 34};
const SEC = (k) => (k === 1 ? 26 : 14); // полуширина склона позади гребня
const swell = (x, z, t) => 1.7 * Math.sin(x * 0.04 + z * 0.06 + t * 0.9) + 0.9 * Math.sin(x * -0.07 + z * 0.11 + t * 1.3) + 0.5 * Math.sin(x * 0.13 - z * 0.05 + t * 1.7) + 0.35 * Math.sin(x * 0.31 + z * 0.23 + t * 2.3);
const prof = (d, H) => H * (d > 0 ? Math.exp(-(Math.sqrt(d * d + 9) - 3) / 7) : Math.exp(-((d / 34) ** 2))) - 0.16 * H * Math.exp(-(((d - 34) / 16) ** 2)) - 0.12 * H * Math.exp(-(((d + 70) / 26) ** 2));
const env = (x, k) => Math.exp(-(((x - XS[k]) / 85) ** 4)) * (0.72 + 0.28 * Math.exp(-(((x - XS[k]) / 38) ** 2)));
export const SKYFOLLOW = true;
let Q = {};
export function water(x, z, q = Q) {
  const t = q.t ?? 0; let y = swell(x, z, t);
  for (const k of [5, 4, 3, 2, 1]) { const H = q['h' + k] ?? 0; if (H < 0.01) continue; const e = env(x, k); if (e < 1e-3) continue; y += e * prof(z - (q['w' + k] ?? -120), H); }
  return y;
}
const SHIP = {x: 400, z: 20, L: 146};
export const T = {
  buoy: [XS[5] + 16, 5, 0], rig: [XS[4], 36, -6], laser: [XS[4] + 6, 14, 6], cliff: [XS[3] - 56, 40, -100], light: [XS[3] - 52, 62, -122],
  canyon: [XS[3] - 10, 0, 70], sensor: [XS[2], 2, 10], ship: [SHIP.x, 10, SHIP.z + 30], mast: [SHIP.x, 24, SHIP.z - 52], house: [SHIP.x + 75, 30, -30],
  c5: [XS[5] + 6, 17.6, -14], c4: [XS[4] + 6, 25.6, 8], c3: [XS[3] + 6, 26.2, -14], c2: [XS[2] + 6, 27.7, -14], c1: [XS[1] + 6, 34, -94],
};
const ob = (k, a0, a1, r0, r1, h0, h1, cy = 14, cz = -30) => ({c: [XS[k], cy, cz], r: [r0, r1], h: [h0, h1], a: [a0, a1], fov: 42});
export const ORBITS = {
  hook: {c: [400, 16, -60], r: [170, 125], h: [22, 8], a: [55, 10], fov: 44},
  mid: ob(3, 45, -15, 190, 150, 26, 10, 16, -40),
  fin: {c: [400, 16, -60], r: [125, 170], h: [8, 22], a: [-35, 55], fov: 44},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const st = (k, dx, y, dz, ly = 12, lz = -30, fov = 42) => ({pos: [XS[k] + dx, y, dz], look: [XS[k], ly, lz], fov});
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid), finStart: {pos: [400 + 125 * Math.sin(-35 * Math.PI / 180), 24, -60 + 125 * Math.cos(-35 * Math.PI / 180)], look: [400, 16, -60], fov: 44},
  deck: {pos: [440, 14, 110], look: [400, 22, -60], fov: 44},
  over: {pos: [-170, 60, 190], look: [-330, 4, -20], fov: 46},
  s5: {pos: [-365, 9, 45], look: [-382, 6, -6], fov: 42}, s5b: {pos: [-280, 10, 30], look: [-382, 9, -12], fov: 42},
  s4: st(4, -30, 22, 130, 16, -20), s4b: {pos: [-280, 12, 112], look: [-212, 18, -15], fov: 42},
  s3: st(3, 70, 22, 140, 14, -30), s3b: st(3, 120, 14, 60, 14, -30),
  s2: st(2, 90, 16, 120, 12, -30), s2b: {pos: [250, 9, 62], look: [197, 9, -8], fov: 42},
  s1: st(1, -120, 20, 140, 16, -50, 44), s1b: {pos: [560, 30, 90], look: [430, 18, -50], fov: 44},
  cover: {pos: [480, 12, 120], look: [410, 20, -60], fov: 44},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 280; scene.fog.far = 595; }
  const K = makeKit(scene, {sea: '#2f5f78', rigY: '#e7b83a', rigD: '#4a4f57', steel: '#8b929a', hullR: '#9a3a2e', hullB: '#2d3440', deck: '#7a6a58', sup: '#eeeae0',
    buoyO: '#f07a2a', buoyY: '#ffd23a', tapeY: '#ffd23a', laser: '#ff3a2a', rock: '#8a7a68', rock2: '#6e6254', grassT: '#7fa060', fort: '#e9e2d4', lhR: '#c8483a', win: '#3a4656', wallH: '#d8d2c4', dark: '#2f3238'});
  const {add, box, cyl, blob} = K;

  // ── вода: сетка с цветами вершин (впадина тёмная, гребень светлый с пеной), плоские грани
  const X0 = -580, X1 = 700, Z0 = 220, Z1 = -340, DX = 4;
  const nx = Math.round((X1 - X0) / DX), nz = Math.round((Z0 - Z1) / DX);
  const wg = new THREE.PlaneGeometry(X1 - X0, Z0 - Z1, nx, nz); wg.rotateX(-Math.PI / 2); wg.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2);
  const wp = wg.attributes.position, N = wp.count, wx = new Float32Array(N), wz = new Float32Array(N);
  for (let i = 0; i < N; i++) { wx[i] = wp.getX(i); wz[i] = wp.getZ(i); }
  const col = new Float32Array(N * 3); wg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const WM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.6, metalness: 0.05, color: '#a9bcc0'});
  const wm = new THREE.Mesh(wg, WM); wm.receiveShadow = true; wm.frustumCulled = false; scene.add(wm);
  // дальнее море — кольцо вокруг сетки (без перекрытия), край сетки плавно опущен к −1
  { const sh = new THREE.Shape(); sh.moveTo(-3000, -3000); sh.lineTo(3000, -3000); sh.lineTo(3000, 3000); sh.lineTo(-3000, 3000); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(X0, -Z0); hole.lineTo(X0, -Z1); hole.lineTo(X1, -Z1); hole.lineTo(X1, -Z0); hole.closePath(); sh.holes.push(hole);
    const fg = new THREE.ShapeGeometry(sh); fg.rotateX(-Math.PI / 2); const far = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color: '#1f4a63', roughness: 0.4, side: THREE.DoubleSide})); far.position.y = -1; scene.add(far); }
  const edge = (x, z) => sm(Math.min(x - X0, X1 - x, Z0 - z, z - Z1) / 70);
  const cDeep = new THREE.Color('#1a4058'), cMid = new THREE.Color('#29618a'), cHi = new THREE.Color('#3296b4'), cFoam = new THREE.Color('#eef4f2'), cCan = new THREE.Color('#163a52'), c = new THREE.Color();

  // ── №5 буй (Уклулет): оранжевый поплавок, мачта, огонь
  const buoyO = new THREE.Group(); scene.add(buoyO); const buoy = new THREE.Group(); buoy.scale.setScalar(1.7); buoyO.add(buoy);
  cyl(2.2, 1.6, 2.2, 'buoyO', 0, 0.4, 0, {parent: buoy, seg: 14}); cyl(2.25, 2.25, 0.4, 'dark', 0, 1.6, 0, {parent: buoy, seg: 14});
  for (const a of [0, 2.1, 4.2]) cyl(0.12, 0.12, 4.2, 'steel', Math.cos(a) * 1.1, 3.8, Math.sin(a) * 1.1, {parent: buoy, seg: 5, rot: [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]});
  box(1.4, 1.0, 1.4, 'buoyY', 0, 5.6, 0, {parent: buoy, r: 0.08}); cyl(0.25, 0.25, 0.6, 'lamp', 0, 6.5, 0, {parent: buoy, seg: 8, mat: {emissive: true, win: true, ei: 1}});
  box(0.8, 0.1, 0.8, 'steel', 0, 6.9, 0, {parent: buoy, r: 0.02});

  // ── №4 платформа Драупнер: 4 колонны, палуба 34 м, модули, вышка, вертолётная площадка, кран, лазер вниз
  { const x = XS[4], g = new THREE.Group(); g.position.set(x, 0, -6); scene.add(g);
    for (const [dx, dz] of [[-14, -10], [14, -10], [-14, 10], [14, 10]]) { cyl(2.2, 2.6, 40, 'rigY', dx, 12, dz, {parent: g, seg: 14}); cyl(1.5, 1.5, 0.8, 'rigD', dx, 32.4, dz, {parent: g, seg: 12}); }
    for (const y of [22]) { box(28, 1.0, 1.0, 'rigD', 0, y, -10, {parent: g}); box(28, 1.0, 1.0, 'rigD', 0, y, 10, {parent: g}); box(1.0, 1.0, 20, 'rigD', -14, y, 0, {parent: g}); box(1.0, 1.0, 20, 'rigD', 14, y, 0, {parent: g}); }
    box(40, 3, 30, 'steel', 0, 34.5, 0, {parent: g, r: 0.2});
    box(16, 7, 12, 'sup', -8, 39.5, -6, {parent: g, r: 0.2}); box(10, 5, 10, 'buoyO', 9, 38.5, -7, {parent: g, r: 0.2});
    for (let i = 0; i < 4; i++) box(15.5, 0.8, 0.2, 'win', -8, 38 + i * 1.6, 0.05, {parent: g, r: 0.05, cast: false});
    // вышка: сужающаяся решётка (4 стойки + перекладины)
    { const h = 22, y0 = 36; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = new THREE.Vector3(sx * 1.2, h, sz * 1.2).sub(new THREE.Vector3(sx * 3.2, 0, sz * 3.2)); const m = cyl(0.25, 0.25, v.length(), 'rigY', 5 + sx * 2.2, y0 + h / 2, 7 + sz * 2.2, {parent: g, seg: 5}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); }
      for (let k = 1; k < 6; k++) { const y = y0 + k * h / 6, w = lerp(6.4, 2.4, k / 6); for (const dz of [-1, 1]) box(w, 0.25, 0.25, 'rigY', 5, y, 7 + dz * w / 2, {parent: g}); for (const dx of [-1, 1]) box(0.25, 0.25, w, 'rigY', 5 + dx * w / 2, y, 7, {parent: g}); } }
    cyl(7, 7, 0.6, 'rigD', -11, 37.8, 9, {parent: g, seg: 16}); cyl(4.5, 4.5, 0.1, 'buoyY', -11, 38.15, 9, {parent: g, seg: 16, cast: false});
    box(1.2, 1.2, 18, 'buoyO', 16, 40, 2, {parent: g, rot: [0.5, 0, 0]});
    // лазер: красный луч с края палубы к воде
    box(1.2, 1.2, 1.2, 'dark', 20.5, 33.5, 12, {parent: g}); cyl(0.12, 0.12, 33, 'laser', 20.5, 16.5, 12, {parent: g, seg: 6, cast: false, mat: {emissive: true, ei: 1.2}}); }

  // ── №3 Назарэ: мыс (скала + трава), форт с красным маяком; дальние дома городка
  { const x = XS[3] - 60; const g = new THREE.Group(); g.position.set(x, 0, -110); g.scale.set(-1, 1, 1); scene.add(g);
    add(blob(34, 31, 0.18, 1.1, 1.0, 1.35, 1.6, 2), 'rock', 0, 8, 0, {parent: g});
    add(blob(28, 32, 0.16, 1.2, 1.05, 0.5, 1.55, 2), 'grassT', 6, 46, -4, {parent: g});
    add(blob(40, 33, 0.2, 1.0, 1.1, 1.1, 2.4, 2), 'rock2', 40, 4, -40, {parent: g});
    const fy = 52; box(22, 5, 22, 'fort', -6, fy + 2.5, -8, {parent: g, r: 0.2}); box(18.5, 5.2, 18.5, 'rock2', -6, fy + 2.6, -8, {parent: g, r: 0.2});
    for (const [dx, dz] of [[-17, -19], [5, -19], [-17, 3], [5, 3]]) box(3.2, 6.5, 3.2, 'fort', dx, fy + 3.2, dz, {parent: g, r: 0.15});
    box(5, 9, 5, 'lhR', -8, fy + 9, -12, {parent: g, r: 0.1}); box(5.6, 0.6, 5.6, 'dark', -8, fy + 13.8, -12, {parent: g, r: 0.1});
    cyl(1.4, 1.4, 2.0, 'lamp', -8, fy + 15.1, -12, {parent: g, seg: 10, mat: {emissive: true, win: true, ei: 1}}); add(new THREE.ConeGeometry(2.0, 1.6, 4).rotateY(Math.PI / 4), 'lhR', -8, fy + 16.9, -12, {parent: g});
    const r = rnd(7); for (let i = 0; i < 10; i++) { const hx = 30 + r() * 50, hz = -70 - r() * 60; box(7, 6, 7, r() < 0.5 ? 'fort' : 'wallH', hx, 20 + r() * 8, hz, {parent: g, r: 0.2}); } }

  // ── №2 Иван: жёлтый буй-датчик
  const sens = new THREE.Group(); scene.add(sens); const sin = new THREE.Group(); sin.scale.setScalar(1.8); sens.add(sin);
  cyl(1.6, 1.4, 1.6, 'buoyY', 0, 0.3, 0, {parent: sin, seg: 12}); cyl(0.12, 0.12, 4.5, 'steel', 0, 3.2, 0, {parent: sin, seg: 5}); box(1.0, 0.6, 1.0, 'dark', 0, 5.4, 0, {parent: sin, r: 0.06});
  cyl(0.18, 0.18, 0.5, 'lamp', 0, 5.95, 0, {parent: sin, seg: 8, mat: {emissive: true, win: true, ei: 1}});

  // ── №1 танкер «Рамапо»: корпус 146 м вдоль z (нос к +z), надстройка в середине, мачта с «вороньим гнездом» к корме
  const ship = new THREE.Group(); scene.add(ship); const sh = new THREE.Group(); ship.add(sh);
  { const L = SHIP.L, B = 18; const s = new THREE.Shape(); s.moveTo(-B / 2, -L / 2 + 6); s.quadraticCurveTo(-B / 2, -L / 2, -B / 2 + 4, -L / 2); s.lineTo(B / 2 - 4, -L / 2); s.quadraticCurveTo(B / 2, -L / 2, B / 2, -L / 2 + 6);
    s.lineTo(B / 2, L / 2 - 26); s.quadraticCurveTo(B / 2, L / 2 - 6, 0, L / 2); s.quadraticCurveTo(-B / 2, L / 2 - 6, -B / 2, L / 2 - 26); s.closePath();
    const low = new THREE.ExtrudeGeometry(s, {depth: 5, bevelEnabled: false}); low.rotateX(-Math.PI / 2); add(low, 'hullR', 0, -5, 0, {parent: sh});
    const up = new THREE.ExtrudeGeometry(s, {depth: 5, bevelEnabled: false}); up.rotateX(-Math.PI / 2); add(up, 'hullB', 0, 0.02, 0, {parent: sh});
    const dk = new THREE.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: false}); dk.rotateX(-Math.PI / 2); dk.scale(0.96, 1, 0.98); add(dk, 'deck', 0, 5.0, 0, {parent: sh});
    box(16, 7, 12, 'sup', 0, 8.6, 14, {parent: sh, r: 0.2}); box(13, 3, 9, 'sup', 0, 13.5, 15, {parent: sh, r: 0.2}); box(13.2, 1.0, 9.2, 'win', 0, 14, 15, {parent: sh, r: 0.05, cast: false}); box(14, 0.4, 10, 'dark', 0, 15.2, 15, {parent: sh, r: 0.05});
    box(14, 6, 16, 'sup', 0, 8, -58, {parent: sh, r: 0.2}); cyl(1.8, 2.0, 9, 'dark', 0, 15, -60, {parent: sh, seg: 10});
    // мачты
    cyl(0.45, 0.6, 24, 'steel', 0, 17, -40, {parent: sh, seg: 8}); cyl(1.4, 1.2, 1.6, 'dark', 0, 25, -40, {parent: sh, seg: 10}); box(8, 0.3, 0.3, 'steel', 0, 21, -40, {parent: sh});
    cyl(0.4, 0.5, 20, 'steel', 0, 15, 50, {parent: sh, seg: 8}); box(7, 0.3, 0.3, 'steel', 0, 19, 50, {parent: sh});
    for (let z = -30; z < 40; z += 10) box(14, 0.8, 2, 'rigD', 0, 5.6, z, {parent: sh, r: 0.1}); // трубопроводы/люки палубы
    box(0.5, 0.5, 120, 'rigD', 4, 6.2, -2, {parent: sh}); box(0.5, 0.5, 120, 'rigD', -4, 6.2, -2, {parent: sh}); }

  // ── 11-этажный дом-мерка (34 м) — встаёт из воды
  const house = new THREE.Group(); house.position.set(SHIP.x + 75, 0, -30); scene.add(house); const hin = new THREE.Group(); house.add(hin);
  box(16, 34, 14, 'wallH', 0, 17, 0, {parent: hin, r: 0.15}); box(16.6, 0.8, 14.6, 'dark', 0, 34.3, 0, {parent: hin, r: 0.1});
  for (let f = 0; f < 11; f++) for (let w = 0; w < 4; w++) { box(2.2, 1.6, 0.3, 'win', -5.4 + w * 3.6, 1.9 + f * 3.1, 7.05, {parent: hin, r: 0.05, cast: false}); box(0.3, 1.6, 2.2, 'win', 8.05, 1.9 + f * 3.1, -4.6 + w * 3.1, {parent: hin, r: 0.05, cast: false}); }

  // ── жёлтые мерки высоты у каждой волны
  const rulers = {}; for (const k of [5, 4, 3, 2, 1]) { const g = new THREE.Group(); scene.add(g);
    const bar = cyl(0.7, 0.7, 1, 'tapeY', 0, 0.5, 0, {parent: g, seg: 8, cast: false, mat: {emissive: true, ei: 0.35}});
    const top = box(7, 0.9, 0.9, 'tapeY', 0, 1, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.35}}); const bot = box(7, 0.9, 0.9, 'tapeY', 0, 0, 0, {parent: g, cast: false, mat: {emissive: true, ei: 0.35}});
    rulers[k] = {g, bar, top, bot}; }

  // ── тучи и брызги-пена на гребнях
  const clouds = [K.cloud(sky, -260, 120, -420, 16, 61), K.cloud(sky, 60, 140, -460, 20, 62), K.cloud(sky, 330, 110, -400, 15, 63), K.cloud(sky, 520, 135, -480, 18, 64), K.cloud(sky, -480, 130, -470, 17, 65)];
  const foamM = new THREE.MeshStandardMaterial({color: '#f4f8f6', roughness: 1, flatShading: true, emissive: '#c8d4d4', emissiveIntensity: 0.35});
  const spray = []; { const r = rnd(5); for (const k of [5, 4, 3, 2, 1]) for (let i = 0; i < 46; i++) spray.push({k, m: add(blob(2.6 + r() * 1.6, 700 + spray.length, 0.3, 1.3, 1.6, 0.55, 1.0, 1), 'foam', 0, 0, 0, {cast: false, material: foamM}), u: -118 + i * (236 / 45) + (r() - 0.5) * 3, dz: r() * 2.5, ph: r() * 6}); }

  const tilt = (o, x, z, len, q, yo = 0, amp = 1) => { const yb = water(x, z + len / 2, q), ya = water(x, z - len / 2, q), yl = water(x - 4, z, q), yr = water(x + 4, z, q);
    o.position.set(x, (yb + ya) / 2 + yo, z); o.rotation.set(-Math.atan2(yb - ya, len) * amp, 0, Math.atan2(yr - yl, 8) * 0.5 * amp); };

  const animate = (q) => {
    Q = q; const t = q.t ?? 0;
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.2 + 0.3 * k); });
    const cn = q.cn ?? 0;
    for (let i = 0; i < N; i++) { const x = wx[i], z = wz[i]; const e = edge(x, z), y = lerp(-1, water(x, z, q), e); wp.setY(i, y);
      let crest = 0; for (const k of [5, 4, 3, 2, 1]) { const H = q['h' + k] ?? 0; if (H < 4) continue; const d = z - (q['w' + k] ?? -120); const lv = env(x, k) * H; crest = Math.max(crest, env(x, k) * Math.exp(-(((d - 1) / 4.5) ** 2)) * sm((H - 4) / 8) * sm((y - 0.72 * lv) / (0.12 * lv + 0.1))); }
      const v = sm((y - 2) / 30); c.copy(cDeep).lerp(cMid, sm((y + 2.5) / 5)).lerp(cHi, v * 0.55).lerp(cFoam, Math.min(0.92, crest * (0.75 + 0.4 * vnoise(x * 0.15, 1, z * 0.2)) + 0.3 * sm((y - 1.6) / 1.2) * vnoise(x * 0.3, t * 0.5, z * 0.3)));
      if (cn > 0) { const dc = Math.abs((x - XS[3] + 10) - (z - 40) * 0.35); c.lerp(cCan, cn * 0.55 * Math.exp(-((dc / 18) ** 2)) * sm((140 - Math.abs(x - XS[3])) / 40)); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    wp.needsUpdate = true; wg.attributes.color.needsUpdate = true; wg.computeBoundingSphere();
    // объекты на волне
    tilt(buoyO, XS[5] + 16, 0, 4, q, 0.2, 0.8); buoyO.rotation.y = t * 0.2;
    tilt(sens, XS[2] - 8, 10, 3.5, q, 0.2, 0.8);
    tilt(ship, SHIP.x, SHIP.z, 110, q, -1.2, 0.7); ship.rotation.y = 0;
    // дом-мерка
    const b = sm(q.bld ?? 0); house.visible = b > 0.002; hin.scale.set(1, Math.max(0.002, b), 1); house.position.y = water(SHIP.x + 75, -30, q) * 0 - 1.5;
    // мерки
    for (const k of [5, 4, 3, 2, 1]) { const R = rulers[k], r = sm(q['r' + k] ?? 0), H = q['h' + k] ?? 0; R.g.visible = r > 0.002 && H > 1;
      if (!R.g.visible) continue; const wz0 = q['w' + k] ?? -120, x = XS[k] + 6, z = wz0 + 16; const y0 = water(x, wz0 + 34, q) - 0.3, y1 = water(x, wz0, q) + 0.4;
      const yt = lerp(y0, y1, r); R.g.position.set(x, 0, z); R.bar.scale.set(1, Math.max(0.01, yt - y0), 1); R.bar.position.y = y0 + (yt - y0) / 2; R.bot.position.y = y0; R.top.position.y = yt; R.top.visible = r > 0.9; }
    // пена-брызги на гребнях
    spray.forEach((s) => { const H = q['h' + s.k] ?? 0, x = XS[s.k] + s.u, e = env(x, s.k), f = sm((H * e - 6) / 6); s.m.visible = f > 0.02; if (!s.m.visible) return; const wz0 = q['w' + s.k] ?? -120;
      const z = wz0 + 1.2 + s.dz; s.m.position.set(x, water(x, wz0, q) - 0.4 + 0.3 * Math.sin(t * 2 + s.ph), z); s.m.rotation.set(0.3, s.ph + t * 0.3, 0); s.m.scale.setScalar(Math.max(0.05, f * (0.8 + 0.25 * Math.sin(t * 1.7 + s.ph)))); });
  };
  animate({t: 0, h1: 34, w1: -110});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
