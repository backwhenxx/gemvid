// @ts-nocheck
// Мир «Топ-5 самых сильных водоворотов» (18.12, «Хм, интересно!»), 1 ед. = 1 м. Копия устройства volny.ts.
// Пролив вдоль x, пять «станций» через 200 м. У каждой воронка в (XS[k], 0, 0): сила q.v5..q.v1 (0..1).
// №5 Корриврекан — скалистые острова с вереском, толчея волн; №4 Наруто — висячий мост, прогулочный катер;
// №3 Олд-Соу — ели, маячок, лодка ловцов омаров и буйки; №2 Мальстрём — горы Лофотен, красные домики на сваях,
// стрелки встречных течений q.ar; №1 Сальтстраумен — узкий пролив 150 м, арочный мост, малые воронки-спутники,
// жёлтые мерки q.rw (ширина 10 м) и q.rd (глубина 5 м), полосы течения q.fl.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 1.5;
export const XS = {5: -400, 4: -200, 3: 0, 2: 200, 1: 400};
const VR = {5: 9, 4: 10, 3: 12, 2: 13, 1: 5};    // радиус воронки
const VD = {5: 2.2, 4: 3, 3: 3, 2: 3.5, 1: 5};   // глубина
const SAT = [[14, -9, 3, 2.0, 0.7], [-13, 7, 2.6, 1.6, 1.9], [6, 15, 2.2, 1.2, 3.1]]; // спутники №1: dx, dz, R, D, фаза
export const SKYFOLLOW = true;
let Q = {};
const swell = (x, z, t) => 0.32 * Math.sin(x * 0.05 + z * 0.07 + t * 0.9) + 0.2 * Math.sin(x * -0.09 + z * 0.12 + t * 1.3) + 0.12 * Math.sin(x * 0.17 - z * 0.08 + t * 1.9);
const nearK = (x) => (x < -300 ? 5 : x < -100 ? 4 : x < 100 ? 3 : x < 300 ? 2 : 1);
const funnel = (r, R, D) => -D * Math.exp(-((r / R) ** 1.6));
export function water(x, z, q = Q) {
  const t = q.t ?? 0; let y = swell(x, z, t);
  const k = nearK(x), v = sm(q['v' + k] ?? 0); if (v < 1e-3) return y;
  const dx = x - XS[k], r = Math.hypot(dx, z);
  y += v * funnel(r, VR[k], VD[k]);
  if (k === 5) y += v * 0.7 * Math.exp(-((r / 30) ** 2)) * (Math.sin(dx * 0.55 + t * 2.1) * Math.sin(z * 0.48 - t * 1.7));
  if (k === 1) for (const s of SAT) y += v * funnel(Math.hypot(dx - s[0], z - s[1]), s[2], s[3]);
  return y;
}
export const T = {
  f5: [XS[5] + 6, 0.4, 9], f4: [XS[4] + 7, 0.4, 9], f3: [XS[3] + 9, 0.4, 10], f2: [XS[2] + 9, 0.4, 11], f1: [XS[1] + 4, 0.3, 4],
  isle5: [XS[5] - 30, 10, -52], bridge4: [XS[4] + 30, 41, -28], light3: [XS[3] + 42, 16, -58], cab2: [XS[2] - 26, 6, -50],
  bridge1: [XS[1] + 60, 30, -20], rw1: [XS[1], 0.6, -6], rd1: [XS[1], -2.5, 0], flow1: [XS[1] - 20, 0.5, 8], arr2: [XS[2] - 16, 3.5, -18],
};
const ob = (k, a0, a1, r0, r1, h0, h1, cy = 2, cz = -6) => ({c: [XS[k], cy, cz], r: [r0, r1], h: [h0, h1], a: [a0, a1], fov: 44});
export const ORBITS = {
  hook: ob(1, 75, -15, 70, 40, 26, 13),
  mid: ob(2, 50, -30, 115, 85, 40, 28, 4, -10),
  fin: ob(1, -60, 75, 40, 70, 13, 26),
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const st = (k, dx, y, dz, ly = -1, lz = 0, fov = 44, lx = 0) => ({pos: [XS[k] + dx, y, dz], look: [XS[k] + lx, ly, lz], fov});
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid),
  s1a: st(1, -20, 18, 40, -1, -2, 44),
  over: {pos: [-200, 85, 200], look: [-360, 0, -10], fov: 46},
  s5: st(5, 40, 30, 85, 2, -30), s5b: st(5, -50, 28, 80, 3, -30),
  s4: st(4, 50, 32, 90, 8, -30), s4b: st(4, -40, 30, 84, 8, -30),
  s3: st(3, 45, 30, 88, 3, -30), s3b: st(3, -40, 28, 80, 3, -30),
  s2: st(2, -40, 34, 95, 4, -30), s2b: st(2, 45, 30, 85, 6, -40), s2c: st(2, 60, 36, 100, 10, -50),
  s1: st(1, -45, 28, 80, 3, -30), s1b: st(1, 40, 32, 90, 6, -20, 46, 20), s1c: st(1, -26, 20, 50, 0, -10),
  s1d: st(1, 16, 14, 30, -1, -4, 44), up1: st(1, -10, 70, 160, 4, -30, 46), deb: st(1, 35, 30, 80, 4, -30),
  finStart: (() => { const o = ORBITS.fin, a = o.a[0] * Math.PI / 180; return {pos: [o.c[0] + o.r[0] * Math.sin(a), o.c[1] + o.h[0], o.c[2] + o.r[0] * Math.cos(a)], look: [...o.c], fov: o.fov}; })(),
  cover: st(1, 24, 22, 50, 0, -10, 44),
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 590; }
  const K = makeKit(scene, {sea: '#2f6a80', rock: '#7d7266', rock2: '#646058', grassT: '#7f9a5c', heath: '#8a6f86', snowR: '#eef0ee', steel: '#9aa0a6', bridgeW: '#e8e4da', bridgeG: '#7f8a8e',
    hullW: '#f2efe6', hullR: '#b8443a', hullB: '#2f4a6a', deck: '#9a7a58', dark: '#2f3238', cabR: '#a8382e', cabW: '#efe8da', lhR: '#c8483a', buoyO: '#f07a2a', buoyY: '#ffd23a', tapeY: '#ffd23a', arrow: '#f6ecd2', win: '#3a4656', concrete: '#c9c3b6'});
  const {add, box, cyl, blob, fir} = K;

  // ── вода: тензорная сетка, густая (0,8 м) у воронок, редкая (6 м) вдали; цвета вершин, плоские грани
  const axis = (a0, a1, dense) => { const out = []; let v = a0; while (v <= a1 + 1e-6) { out.push(v); const d = dense.some(([c, w]) => Math.abs(v - c) < w); v += d ? 0.8 : 6; } return out; };
  const XA = axis(-560, 600, Object.values(XS).map((c) => [c, 42])), ZA = axis(-300, 200, [[0, 42]]);
  const nx = XA.length, nz = ZA.length, N = nx * nz;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), wx = new Float32Array(N), wz = new Float32Array(N);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i; wx[n] = XA[i]; wz[n] = ZA[j]; pos[n * 3] = XA[i]; pos[n * 3 + 2] = ZA[j]; }
  const idx = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c2 = a + nx, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
  let wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); wg.setAttribute('color', new THREE.BufferAttribute(col, 3)); wg.setIndex(idx);
  const WM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.55, metalness: 0.05, color: '#b4c6c8'});
  const wm = new THREE.Mesh(wg, WM); wm.receiveShadow = true; wm.frustumCulled = false; scene.add(wm);
  const X0 = XA[0], X1 = XA[nx - 1], Z0 = ZA[nz - 1], Z1 = ZA[0];
  { const sh = new THREE.Shape(); sh.moveTo(-3000, -3000); sh.lineTo(3000, -3000); sh.lineTo(3000, 3000); sh.lineTo(-3000, 3000); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(X0, -Z0); hole.lineTo(X0, -Z1); hole.lineTo(X1, -Z1); hole.lineTo(X1, -Z0); hole.closePath(); sh.holes.push(hole);
    const fg = new THREE.ShapeGeometry(sh); fg.rotateX(-Math.PI / 2); const far = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({color: '#25566e', roughness: 0.45, side: THREE.DoubleSide})); far.position.y = -1; scene.add(far); }
  const edge = (x, z) => sm(Math.min(x - X0, X1 - x, Z0 - z, z - Z1) / 60);
  const cDeep = new THREE.Color('#163c52'), cMid = new THREE.Color('#2b6a86'), cHi = new THREE.Color('#3f97ae'), cFoam = new THREE.Color('#eef4f2'), cEye = new THREE.Color('#0e2a3a'), c = new THREE.Color();

  // ── берега: скалы с травой (за проливом, z ≈ −60…−110) у каждой станции
  const shore = (x, z, s, seed, top = 'grassT', sy = 0.55) => { add(blob(s, seed, 0.2, 1.2, 1.5, sy, 0.9, 2), 'rock', x, s * sy * 0.3, z); add(blob(s * 0.92, seed + 50, 0.15, 1.1, 1.45, sy * 0.35, 0.85, 2), top, x, s * sy * 0.62 + 0.5, z - 2); };
  { const r = rnd(11); for (let x = -560; x <= 600; x += 34 + r() * 16) shore(x, -96 - r() * 16, 18 + r() * 10, 100 + x, r() < 0.3 ? 'heath' : 'grassT', 0.5 + r() * 0.2); }

  // №5 Корриврекан: два острова (Джура и Скарба) с вереском и скальный «столб»
  { const x = XS[5]; shore(x - 46, -54, 26, 21, 'heath', 0.75); shore(x + 52, -58, 24, 22, 'heath', 0.62); add(blob(4, 23, 0.25, 1.4, 0.8, 1.6, 0.8), 'rock2', x + 26, 2, -26); }

  // №4 Наруто: висячий мост вдоль x над проливом (z = −28), два пилона, тросы, катер
  { const x = XS[4], z = -28, H = 40; box(260, 2.6, 12, 'bridgeW', x, H, z, {r: 0.2}); box(258, 1.2, 0.6, 'bridgeG', x, H - 1.6, z + 5.8, {r: 0.05});
    for (const px of [-80, 80]) { for (const dz of [-5.5, 5.5]) box(3.2, 68, 3.2, 'bridgeW', x + px, 30, z + dz, {r: 0.2}); box(3.2, 3, 14, 'bridgeW', x + px, 62, z, {r: 0.2}); box(3, 3, 14, 'bridgeW', x + px, H - 4, z, {r: 0.2});
      add(blob(8, 40 + px, 0.18, 1.2, 1.2, 0.5, 1.1), 'rock2', x + px, -0.5, z); }
    for (const dz of [-5.5, 5.5]) { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, xx = -130 + 260 * u; const y = Math.abs(xx) < 80 ? H + 3 + 19 * (xx / 80) ** 2 : 64 - (Math.abs(xx) - 80) * 0.45; pts.push([x + xx, y, z + dz]); } K.tube(pts, 0.35, 'dark', {n: 80, tension: 0.2});
      for (let xx = -72; xx <= 72; xx += 12) cyl(0.08, 0.08, 19 * (xx / 80) ** 2 + 3, 'dark', x + xx, H + 1.3 + (19 * (xx / 80) ** 2 + 3) / 2, z + dz, {seg: 4, cast: false}); }
    for (const sx of [-1, 1]) { box(10, H + 2, 12, 'bridgeW', x + sx * 126, H / 2, z, {r: 0.2}); add(blob(9, 45 + sx, 0.18, 1.2, 1.3, 0.6, 1.2), 'rock2', x + sx * 126, 0, z); }
    shore(x - 150, -40, 30, 41, 'grassT', 0.8); shore(x + 150, -36, 30, 42, 'grassT', 0.8); }

  // №3 Олд-Соу: ели на мысу, маячок, буйки ловцов омаров
  { const x = XS[3]; shore(x + 42, -66, 24, 31, 'grassT', 0.6); shore(x - 50, -70, 28, 32, 'grassT', 0.7);
    const r = rnd(33); for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 14; fir(x + 36 + Math.cos(a) * d, 8 + r() * 1.5, -72 + Math.sin(a) * d * 0.5, 2.6 + r() * 1.2); }
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * 16; fir(x - 56 + Math.cos(a) * d, 10 + r() * 2, -78 + Math.sin(a) * d * 0.5, 2.8 + r() * 1.3); }
    cyl(2.2, 2.6, 12, 'cabW', x + 42, 13, -58, {seg: 12}); cyl(2.4, 2.4, 1.2, 'lhR', x + 42, 19.6, -58, {seg: 12}); cyl(1.4, 1.4, 1.8, 'lamp', x + 42, 21.1, -58, {seg: 10, mat: {emissive: true, win: true, ei: 1}});
    add(new THREE.ConeGeometry(2.1, 2, 12), 'lhR', x + 42, 23, -58); }
  const buoys = []; { const r = rnd(34); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); scene.add(g); cyl(0.45, 0.35, 0.9, i % 2 ? 'buoyO' : 'buoyY', 0, 0.3, 0, {parent: g, seg: 8}); cyl(0.05, 0.05, 1.2, 'dark', 0, 1.2, 0, {parent: g, seg: 4});
    const a = r() * 6.28, d = 26 + r() * 14; buoys.push({g, x: XS[3] + Math.cos(a) * d, z: Math.sin(a) * d * 0.8 + 6, ph: r() * 6}); } }

  // №2 Мальстрём (Лофотены): крутые горы со снегом, красные домики-рорбу на сваях
  { const x = XS[2]; for (const [dx, dz, s, sy, sd] of [[-60, -110, 40, 1.5, 51], [10, -130, 48, 1.8, 52], [80, -112, 38, 1.4, 53], [-120, -140, 44, 1.6, 54]]) {
      add(blob(s, sd, 0.26, 1.2, 1.1, sy, 0.8, 2), 'rock2', x + dx, s * sy * 0.25, dz); add(blob(s * 0.42, sd + 9, 0.2, 1.3, 1.0, sy * 0.8, 0.8, 2), 'snowR', x + dx, s * sy * 0.25 + s * sy * 0.62, dz + 2); }
    shore(x - 20, -60, 22, 55, 'grassT', 0.42);
    for (let i = 0; i < 6; i++) { const hx = x - 46 + i * 8.5, hz = -46 + (i % 2) * 3; const g = new THREE.Group(); g.position.set(hx, 0, hz); scene.add(g);
      for (const [px, pz] of [[-2.4, 2.4], [2.4, 2.4]]) cyl(0.25, 0.25, 4, 'dark', px, 0.6, pz, {parent: g, seg: 5});
      box(6, 4, 6, i === 3 ? 'cabW' : 'cabR', 0, 4.6, 0, {parent: g, r: 0.1}); const roof = new THREE.CylinderGeometry(0.01, 4.6, 3, 4, 1); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 0.7);
      add(roof, 'dark', 0, 8.1, 0, {parent: g}); box(1.3, 1.2, 0.2, 'win', -1.3, 4.9, 3.05, {parent: g, r: 0.03, cast: false}); box(1.1, 2.2, 0.2, 'cabW', 1.4, 3.7, 3.05, {parent: g, r: 0.03, cast: false}); } }
  // стрелки встречных течений (мягкие, бумажные, над водой)
  const arrows = []; { const shp = new THREE.Shape(); shp.moveTo(-14, -2.2); shp.lineTo(6, -2.2); shp.lineTo(6, -5.5); shp.lineTo(15, 0); shp.lineTo(6, 5.5); shp.lineTo(6, 2.2); shp.lineTo(-14, 2.2); shp.closePath();
    const ag = new THREE.ExtrudeGeometry(shp, {depth: 0.6, bevelEnabled: false}); ag.rotateX(-Math.PI / 2);
    for (const [dz, dir] of [[-16, 1], [16, -1]]) { const m = add(ag, 'arrow', 0, 0, 0, {cast: false, mat: {emissive: true, ei: 0.25}}); m.userData = {dz, dir}; arrows.push(m); } }

  // №1 Сальтстраумен: узкий пролив — берега с двух сторон, арочный мост вдоль z, домики
  { const x = XS[1]; shore(x - 70, -82, 30, 61, 'grassT', 0.7); shore(x + 20, -88, 34, 62, 'grassT', 0.62); shore(x + 120, -84, 30, 63, 'grassT', 0.7);
    shore(x - 90, 84, 26, 64, 'grassT', 0.5); shore(x + 140, 82, 26, 65, 'grassT', 0.5);
    const bx = x + 60, H = 30; box(12, 2.2, 190, 'concrete', bx, H, 0, {r: 0.2}); box(12.4, 1.2, 190, 'bridgeG', bx, H + 1.5, 0, {r: 0.1});
    { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30, z = -70 + 140 * u; pts.push([bx, 1 + (H - 2) * Math.sin(Math.PI * u) ** 0.8, z]); } for (const dx of [-4, 4]) K.tube(pts.map((p) => [p[0] + dx, p[1], p[2]]), 1.3, 'concrete', {n: 90}); }
    for (let z = -56; z <= 56; z += 14) { const u = (z + 70) / 140, ya = 1 + (H - 2) * Math.sin(Math.PI * u) ** 0.8; if (H - ya > 1.5) for (const dx of [-4, 4]) box(1, H - ya, 1, 'concrete', bx + dx, (H + ya) / 2, z, {r: 0.05}); }
    for (const z of [-82, 82]) box(10, 12, 10, 'rock2', bx, 4, z, {r: 0.3});
    for (const z of [-90, 90]) box(9, H + 1, 10, 'concrete', bx, H / 2, z, {r: 0.2});
    const r = rnd(66); for (let i = 0; i < 5; i++) { const hx = x - 60 + i * 11 + r() * 3; box(7, 5, 6, i % 2 ? 'cabR' : 'cabW', hx, 9.5, -70 - r() * 4, {r: 0.1}); add(new THREE.ConeGeometry(5.2, 2.6, 4).rotateY(Math.PI / 4), 'dark', hx, 13.3, -72); }
    for (let i = 0; i < 16; i++) fir(x + 100 + r() * 50, 9 + r() * 3, -84 - r() * 14, 2.6 + r() * 1.2); }
  // жёлтые мерки №1: ширина (вдоль x через центр) и глубина (вертикаль по оси воронки)
  const tY = {emissive: true, ei: 0.35};
  const rw = new THREE.Group(); scene.add(rw); const rwBar = box(1, 0.5, 0.5, 'tapeY', 0, 0, 0, {parent: rw, cast: false, mat: tY}), rwL = box(0.5, 2.2, 0.5, 'tapeY', 0, 0, 0, {parent: rw, cast: false, mat: tY}), rwR = box(0.5, 2.2, 0.5, 'tapeY', 0, 0, 0, {parent: rw, cast: false, mat: tY});
  const rd = new THREE.Group(); scene.add(rd); const rdBar = cyl(0.3, 0.3, 1, 'tapeY', 0, 0.5, 0, {parent: rd, seg: 8, cast: false, mat: tY}), rdT = box(2.6, 0.4, 0.4, 'tapeY', 0, 0, 0, {parent: rd, cast: false, mat: tY}), rdB = box(2.6, 0.4, 0.4, 'tapeY', 0, 0, 0, {parent: rd, cast: false, mat: tY});

  // ── лодки, кружащие у воронок: №4 катер, №3 лодка ловцов, №1 моторка
  const mkBoat = (L, hull, sup, seed) => { const o = new THREE.Group(); scene.add(o); const g = new THREE.Group(); o.add(g);
    const s = new THREE.Shape(); const B = L * 0.32; s.moveTo(-B / 2, -L / 2); s.lineTo(B / 2, -L / 2); s.lineTo(B / 2, L * 0.15); s.quadraticCurveTo(B / 2, L * 0.42, 0, L / 2); s.quadraticCurveTo(-B / 2, L * 0.42, -B / 2, L * 0.15); s.closePath();
    const hg = new THREE.ExtrudeGeometry(s, {depth: L * 0.12, bevelEnabled: false}); hg.rotateX(-Math.PI / 2); add(hg, hull, 0, -L * 0.04, 0, {parent: g});
    const dg = new THREE.ExtrudeGeometry(s, {depth: 0.08, bevelEnabled: false}); dg.rotateX(-Math.PI / 2); dg.scale(0.9, 1, 0.94); add(dg, 'deck', 0, L * 0.08 + 0.02, 0, {parent: g});
    box(B * 0.7, L * 0.14, L * 0.3, sup, 0, L * 0.17, -L * 0.08, {parent: g, r: 0.08}); box(B * 0.72, L * 0.05, L * 0.12, 'win', 0, L * 0.2, L * 0.03, {parent: g, r: 0.02, cast: false});
    box(B * 0.78, 0.12, L * 0.34, 'dark', 0, L * 0.245, -L * 0.08, {parent: g, r: 0.03}); cyl(0.06, 0.06, L * 0.25, 'steel', 0, L * 0.36, -L * 0.12, {parent: g, seg: 4}); return o; };
  const boats = [{o: mkBoat(16, 'hullW', 'hullW', 1), k: 4, rho: 26, w: 0.16, ph: 0.6}, {o: mkBoat(10, 'hullB', 'cabW', 2), k: 3, rho: 30, w: -0.12, ph: 2.2}, {o: mkBoat(7, 'hullR', 'hullW', 3), k: 1, rho: 13, w: 0.3, ph: 4.0}];
  const wakeM = new THREE.MeshStandardMaterial({color: '#f4f8f6', roughness: 1, flatShading: true, emissive: '#c8d4d4', emissiveIntensity: 0.3});
  const wakes = boats.map((b) => { const arr = []; for (let i = 0; i < 6; i++) arr.push(add(blob(0.7 + i * 0.12, 900 + i + b.k * 10, 0.3, 1.3, 1.6, 0.4, 1.0, 1), 'foam', 0, 0, 0, {cast: false, material: wakeM})); return arr; });

  // ── облака
  const clouds = [K.cloud(sky, -330, 120, -420, 15, 71), K.cloud(sky, -40, 140, -470, 19, 72), K.cloud(sky, 260, 115, -410, 15, 73), K.cloud(sky, 520, 135, -480, 18, 74)];

  const tilt = (o, x, z, len, q, yo = 0, amp = 1, yaw = 0) => { const s = Math.sin(yaw), cc = Math.cos(yaw);
    const yb = water(x + s * len / 2, z + cc * len / 2, q), ya = water(x - s * len / 2, z - cc * len / 2, q), yl = water(x - cc * 2, z + s * 2, q), yr = water(x + cc * 2, z - s * 2, q);
    o.position.set(x, (yb + ya) / 2 + yo, z); o.rotation.set(0, yaw, 0); o.children[0].rotation.set(-Math.atan2(yb - ya, len) * amp, 0, Math.atan2(yr - yl, 4) * amp); };

  const animate = (q) => {
    Q = q; const t = q.t ?? 0, fl = q.fl ?? 0, ar = sm(q.ar ?? 0);
    clouds.forEach((g, k) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.0 + 0.3 * k); });
    for (let n = 0; n < N; n++) { const x = wx[n], z = wz[n]; const e = edge(x, z), y = lerp(-1, water(x, z, q), e); pos[n * 3 + 1] = y;
      const k = nearK(x), v = sm(q['v' + k] ?? 0), dx = x - XS[k], r = Math.hypot(dx, z), R = VR[k];
      c.copy(cDeep).lerp(cMid, sm((y + 1.2) / 1.6)).lerp(cHi, 0.35 * sm((y - 0.1) / 0.5));
      let foam = 0.18 * sm((y - 0.35) / 0.3) * vnoise(x * 0.2, t * 0.3, z * 0.2);
      if (v > 0.01 && r < 4.2 * R + 10) { const ph = Math.atan2(z, dx), arm = Math.sin(4 * (ph - 0.55 * t) + 5.5 * Math.log(r / R + 0.4));
        foam += v * sm((arm - 0.15) / 0.6) * 0.85 * Math.exp(-(((r - 1.3 * R) / (1.6 * R)) ** 2)) * (0.6 + 0.5 * vnoise(x * 0.25, 0, z * 0.25));
        c.lerp(cEye, v * 0.75 * Math.exp(-((r / (0.55 * R)) ** 2)));
        if (k === 5) foam += v * 0.6 * sm((y - 0.3) / 0.35);
        if (k === 1) for (const s of SAT) { const sx = dx - s[0], sz = z - s[1], sr = Math.hypot(sx, sz); if (sr < 3 * s[2]) { const a2 = Math.sin(3 * (Math.atan2(sz, sx) - 0.7 * t + s[4]) + 4 * Math.log(sr / s[2] + 0.4)); foam += v * 0.7 * sm((a2 - 0.2) / 0.6) * Math.exp(-(((sr - 1.2 * s[2]) / (1.3 * s[2])) ** 2)); } } }
      if (k === 1 && fl > 0.01 && Math.abs(z) < 70) foam += fl * 0.5 * sm((Math.sin(x * 0.09 - t * 2.4 + 2 * vnoise(x * 0.03, z * 0.12, 0)) - 0.55) / 0.4) * sm((70 - Math.abs(z)) / 25) * (r > 2.5 * R ? 1 : 0.3);
      c.lerp(cFoam, Math.min(0.9, foam)); col[n * 3] = c.r; col[n * 3 + 1] = c.g; col[n * 3 + 2] = c.b; }
    wg.attributes.position.needsUpdate = true; wg.attributes.color.needsUpdate = true; wg.computeBoundingSphere();
    // буйки
    buoys.forEach((b) => { const y = water(b.x, b.z, q); b.g.position.set(b.x, y, b.z); b.g.rotation.set(0.15 * Math.sin(t * 1.3 + b.ph), b.ph, 0.15 * Math.cos(t * 1.1 + b.ph)); const v3 = sm(Math.min(1, (q.v3 ?? 0) * 1.5)); b.g.visible = v3 > 0.01; b.g.scale.setScalar(Math.max(0.01, v3)); });
    // лодки: по кругу у воронки, нос по ходу, с кильватером
    boats.forEach((b, bi) => { const v = sm(q['v' + b.k] ?? 0); b.o.visible = v > 0.02; wakes[bi].forEach((w) => (w.visible = b.o.visible)); if (!b.o.visible) return;
      b.o.scale.setScalar(Math.max(0.01, sm(Math.min(1, v * 1.5)))); const a = b.ph + b.w * t, x = XS[b.k] + b.rho * Math.cos(a), z = b.rho * Math.sin(a) * 0.85; const yaw = Math.atan2(-Math.sin(a) * Math.sign(b.w), Math.cos(a) * Math.sign(b.w) * 0.85);
      tilt(b.o, x, z, 6, q, 0.15, 0.6, yaw);
      wakes[bi].forEach((w, i) => { const a2 = a - Math.sign(b.w) * (0.09 + i * 0.07) * (14 / b.rho), wx2 = XS[b.k] + b.rho * Math.cos(a2), wz2 = b.rho * Math.sin(a2) * 0.85;
        w.position.set(wx2, water(wx2, wz2, q) - 0.05, wz2); w.scale.setScalar(Math.max(0.05, 1 - i * 0.12)); w.rotation.set(0.2, i + t * 0.2, 0); }); });
    // стрелки течений у №2
    arrows.forEach((m) => { const {dz, dir} = m.userData; m.visible = ar > 0.01; m.position.set(XS[2] - dir * 34 + dir * ar * 22, 3.2, dz); m.rotation.set(0, dir > 0 ? 0 : Math.PI, 0); m.scale.set(Math.max(0.01, ar), 1, Math.max(0.01, ar)); });
    // мерки №1
    const w1 = sm(q.rw ?? 0), d1 = sm(q.rd ?? 0); rw.visible = w1 > 0.01; rd.visible = d1 > 0.01;
    if (rw.visible) { const hw = 5 * w1, y = 0.9; rw.position.set(XS[1], y, -5.6); rwBar.scale.set(Math.max(0.01, 2 * hw), 1, 1); rwL.position.x = -hw; rwR.position.x = hw; }
    if (rd.visible) { const y0 = water(XS[1], 0, q), y1 = 0.6, yb = lerp(y1, y0, d1); rd.position.set(XS[1], 0, 0); rdBar.scale.set(1, Math.max(0.01, y1 - yb), 1); rdBar.position.y = (y1 + yb) / 2; rdT.position.y = y1; rdB.position.y = yb; rdB.visible = d1 > 0.9; }
  };
  animate({t: 0, v1: 1});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
