// @ts-nocheck
// Мир «Как устроена градирня» (29.11): башня-гиперболоид (1 ед. = 10 м, высота 17) у электростанции, вторая градирня и труба вдали.
// Передняя половина оболочки (front) уезжает — видно нутро: опоры с щелью для воздуха, бассейн, ороситель-решётка,
// трубы с форсунками, дождь внутри, тяга воздуха, испарение, облако над башней. Структура как geyser.ts.
// q: front (1 = целая башня), flow (горячая вода по трубе), back (холодная обратно), spray, rain, air, up, evap, plume, wind, ruler.
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, rnd, sm, lerp, vnoise} from '../kit';

export function S(x, z) { return 1.2 * sm((-z - 32) / 18) * (0.6 + 0.4 * Math.sin(x * 0.09)) + 0.12 * vnoise(x * 0.3, 2, z * 0.3) * sm((-z - 18) / 6); }
const RW = 3.5, YW = 12.5, CC = 8.26, YB = 1.6, YT = 17, TH = 0.2;
export const rT = (y) => RW * Math.sqrt(1 + ((y - YW) / CC) ** 2);
const LB = [null, -0.8, -3.5, -9, -30];
const LAYERS = ['soil', 'clay', 'sand', 'rock'];
const COL = {soil: '#7a5a48', clay: '#d8956a', sand: '#ecd3a0', rock: '#8a8fa6', shell: '#d9d3c8', shellIn: '#c9c2b6', shellCut: '#8f897f', wallC: '#bdb6aa',
  basin: '#4b9fd8', fillBack: '#55646c', fillSlat: '#d2c7ae', hallB: '#b9654c', hallRoof: '#6f6a66', chimR: '#cf4a3a', chimW: '#f1ece2', field: '#c9b56a', field2: '#a9c46a', road: '#6a6c74'};
const base = (k, x) => (k === 0 ? S(x, 0) : LB[k] + 0.1 * Math.sin(x * 0.6 + k * 1.7));
const HDR = [-1.3, -3.4]; // коллекторы с форсунками (z)
const YF0 = 1.75, YF1 = 2.35, YD = 2.9, YWAT = 0.35;
export const T = {
  plume: [1.5, 20.5, -1], top: [0, YT, -1.5], tower: [-2.6, 9, 2.8], hall: [13, 3.6, -10.3], second: [-17, 11, -26], chimney: [18, 16, -24],
  spray: [1.6, YD - 0.2, -1.3], fill: [-3.2, 2.05, 0.06], rain: [1.2, 1.1, -1.2], basin: [-3.5, YWAT, -0.6], gap: [5.75, 1.1, -0.4], hot: [9.5, 0.95, -2.5],
  cold: [9.5, 0.55, -1.0], shell: [-4.1, 11.5, 0.02], inside: [0, 8, -2], ruler: [6.6, 17, 1], air: [8, 1.1, -1.5], vapor: [0.8, 7, -1.5],
};
export const CAMS = {
  hook: {pos: [8, 12, 26], look: [0.5, 17, -1], fov: 40},
  wide: {pos: [9, 7, 50], look: [1, 8, -6], fov: 40},
  tall: {pos: [-5, 1.5, 40], look: [0.8, 11, -2], fov: 40},
  cut: {pos: [2.5, 7.5, 36], look: [0, 7.5, -2], fov: 40},
  inside: {pos: [1.5, 3.6, 15], look: [0, 2.3, -2], fov: 40},
  rain: {pos: [0.6, 1.8, 12.5], look: [0, 1.3, -2], fov: 40},
  air: {pos: [9, 3.2, 21], look: [3.5, 1.8, -2], fov: 40},
  updraft: {pos: [2, 9, 37], look: [0, 10, -2], fov: 40},
  back: {pos: [-6, 5, 30], look: [4, 3, -6], fov: 40},
  plume: {pos: [4, 16, 31], look: [0.5, 19.5, -2], fov: 40},
  shell: {pos: [-13, 9, 25], look: [-2, 10, -1], fov: 40},
  end: {pos: [-6, 10, 46], look: [0, 12, -6], fov: 40},
  cover: {pos: [7, 10, 35], look: [0.5, 13, -1], fov: 40},
};

// лента-полоса в плоскости z=0 между профилями r1(y)..r2(y) по x>0 (s=1) или x<0 (s=-1)
function cutStrip(s, r1, r2, y0, y1, n = 24) {
  const P = []; for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), b = lerp(y0, y1, (i + 1) / n);
    const q = [[s * r1(a), a], [s * r2(a), a], [s * r2(b), b], [s * r1(b), b]], o = s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of o) P.push(q[k][0], q[k][1], 0.002); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }

export function build(scene, sky) {
  const K = makeKit(scene, {...COL, pipeC: '#6d7078'});
  const {add, box, cyl, blob, cloud, fir, tree, pipe} = K;
  cutFace(K, LAYERS, base, -60, 60, [], 0, 0.5);
  ground(K, S, 'grass', -60, 60, -60, 0.9);
  hills(K, 'hillMid', -59.5, -95, (x, z) => S(x, -60) + 6 * sm((-z - 60) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -92, -180, (x, z) => 3 + 16 * sm((-z - 92) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 3 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // камни в породе
  { const r = rnd(4); for (let i = 0; i < 30; i++) { const x = lerp(-30, 30, r()), y = lerp(-9, -1.3, r()); add(blob(0.12 + r() * 0.22, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); } }

  // ── оболочка: профиль гиперболоида, задняя половина (φ π/2..3π/2 → z ≤ 0) и передняя (группа front)
  const prof = (dr, rev) => { const L = []; for (let i = 0; i <= 28; i++) { const y = lerp(YB, YT, i / 28); L.push(new THREE.Vector2(rT(y) + dr, y)); } return rev ? L.reverse() : L; };
  const shellHalf = (phi0, parent) => {
    add(new THREE.LatheGeometry(prof(0, false), 28, phi0, Math.PI), 'shell', 0, 0, 0, {parent, mat: {smooth: true}});
    add(new THREE.LatheGeometry(prof(-TH, true), 28, phi0, Math.PI), 'shellIn', 0, 0, 0, {parent, mat: {smooth: true}, cast: false});
    const rim = new THREE.RingGeometry(rT(YT) - TH, rT(YT), 28, 1, 0, Math.PI); add(rim, 'shell', 0, YT, 0, {parent, rot: [phi0 > 1 ? -Math.PI / 2 : Math.PI / 2, 0, 0], cast: false, mat: {side: THREE.DoubleSide}});
    const bot = new THREE.RingGeometry(rT(YB) - TH, rT(YB), 28, 1, 0, Math.PI); add(bot, 'shell', 0, YB, 0, {parent, rot: [phi0 > 1 ? -Math.PI / 2 : Math.PI / 2, 0, 0], cast: false, mat: {side: THREE.DoubleSide}});
  };
  shellHalf(Math.PI / 2, scene);
  for (const s of [-1, 1]) add(cutStrip(s, (y) => rT(y) - TH, rT, YB, YT), 'shellCut', 0, 0, 0, {cast: false});
  const front = new THREE.Group(); scene.add(front); shellHalf(-Math.PI / 2, front);
  // под передней половиной — «пробка» земли слоями (уезжает вместе с ней)
  { const RP = 7.0; add(new THREE.CircleGeometry(RP, 32, 0, Math.PI), 'grass', 0, 0.0, 0, {parent: front, rot: [Math.PI / 2, 0, 0], cast: false, mat: {side: THREE.DoubleSide}});
    for (let k = 1; k <= 3; k++) { const y1 = k === 1 ? 0 : LB[k - 1], y0 = LB[k]; cyl(RP, RP, y1 - y0, LAYERS[k - 1], 0, (y0 + y1) / 2, 0, {parent: front, seg: 32, ts: -Math.PI / 2, tl: Math.PI, open: true, cast: false}); } }
  // опоры-«ножки» косыми парами между стенкой бассейна (y 0.6) и оболочкой (YB)
  const RL = rT(YB) - TH / 2, NL = 36;
  for (let i = 0; i < NL; i++) for (const d of [-1, 1]) {
    const a0 = (i + 0.5) / NL * Math.PI * 2, a1 = a0 + d * (Math.PI * 2 / NL) * 0.5, am = (a0 + a1) / 2;
    const p0 = [RL * Math.sin(a0), 0.62, RL * Math.cos(a0)], p1 = [RL * Math.sin(a1), YB + 0.02, RL * Math.cos(a1)];
    const v = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), L = v.length();
    const parent = Math.cos(am) > 0 ? front : scene;
    const m = add(new THREE.CylinderGeometry(0.07, 0.07, L, 6), 'shell', (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, {parent});
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  }
  // бассейн: стенка (две стороны), вода, срез
  const RB0 = RL - 0.25, RB1 = RL + 0.25;
  cyl(RB1, RB1, 0.6, 'wallC', 0, 0.3, 0, {seg: 32, ts: Math.PI / 2, tl: Math.PI, open: true, cast: false});
  cyl(RB0, RB0, 0.6, 'wallC', 0, 0.3, 0, {seg: 32, ts: Math.PI / 2, tl: Math.PI, open: true, cast: false, mat: {side: THREE.BackSide}});
  add(new THREE.RingGeometry(RB0, RB1, 32, 1, 0, Math.PI), 'wallC', 0, 0.6, 0, {rot: [-Math.PI / 2, 0, 0], cast: false});
  cyl(RB1, RB1, 0.6, 'wallC', 0, 0.3, 0, {seg: 32, ts: -Math.PI / 2, tl: Math.PI, open: true, cast: false, parent: front});
  add(new THREE.RingGeometry(RB0, RB1, 32, 1, 0, Math.PI), 'wallC', 0, 0.6, 0, {rot: [Math.PI / 2, 0, 0], cast: false, parent: front, mat: {side: THREE.DoubleSide}});
  for (const s of [-1, 1]) box(0.5, 0.6, 0.04, 'shellCut', s * RL, 0.3, 0.0, {r: 0.005, cast: false});
  add(new THREE.CircleGeometry(RB0, 32, 0, Math.PI), 'basin', 0, YWAT, 0, {rot: [-Math.PI / 2, 0, 0], cast: false});
  add(new THREE.PlaneGeometry(2 * RB0, YWAT), 'basin', 0, YWAT / 2, 0.004, {cast: false});
  // ороситель: тёмная основа + светлые рейки (решётка), полудиск
  const RF = rT(YF1) - TH - 0.08;
  cyl(RF, RF, YF1 - YF0, 'fillBack', 0, (YF0 + YF1) / 2, 0, {seg: 28, ts: Math.PI / 2, tl: Math.PI, cast: false});
  add(new THREE.PlaneGeometry(2 * RF, YF1 - YF0), 'fillBack', 0, (YF0 + YF1) / 2, 0.003, {cast: false});
  for (let x = -RF + 0.2; x < RF - 0.1; x += 0.36) box(0.2, YF1 - YF0 - 0.08, 0.06, 'fillSlat', x, (YF0 + YF1) / 2, 0.04, {r: 0.01, cast: false});
  box(2 * RF, 0.07, 0.08, 'fillSlat', 0, YF1 - 0.02, 0.05, {r: 0.01, cast: false}); box(2 * RF, 0.07, 0.08, 'fillSlat', 0, YF0 + 0.02, 0.05, {r: 0.01, cast: false});
  // трубы: горячая от станции → стояк → коллекторы с форсунками; холодная из бассейна → станция
  const hotP = [[13, 0.95, -10.3], [13, 0.95, -2.5], [0.6, 0.95, -2.5], [0.6, YD, -2.5], [0.6, YD, -2.4]];
  const hotM = pipe(hotP, 0.17, 'hot', {bend: 0.6});
  const nozz = [];
  for (const z of HDR) { const hw = Math.sqrt(Math.max(0, (rT(YD) - TH - 0.25) ** 2 - z * z)); cyl(0.11, 0.11, 2 * hw, 'hot', 0, YD, z, {rot: [0, 0, Math.PI / 2], seg: 10});
    for (let x = -hw + 0.4; x < hw - 0.2; x += 0.75) { add(new THREE.ConeGeometry(0.08, 0.16, 6), 'pipeC', x, YD - 0.15, z, {cast: false}); nozz.push([x, z]); } }
  cyl(0.11, 0.11, Math.abs(HDR[1] - HDR[0]) + 0.2, 'hot', 0.6, YD, (HDR[0] + HDR[1]) / 2, {rot: [Math.PI / 2, 0, 0], seg: 10});
  const coldP = [[-4.4, YWAT - 0.05, -2.6], [-4.4, 0.5, -2.6], [-4.4, 0.5, -1.0], [14.5, 0.5, -1.0], [14.5, 0.5, -10.3]];
  const coldM = pipe(coldP, 0.17, 'cold', {bend: 0.6});
  // насосная будка у бассейна на холодной трубе
  box(1.2, 1.0, 1.0, 'wall', 8.5, 0.5, -1.0, {r: 0.04}); box(1.4, 0.12, 1.2, 'roof', 8.5, 1.06, -1.0, {r: 0.03});

  // ── электростанция: корпус с окнами, крыша, труба в полосах, вторая градирня
  box(10, 4.2, 6, 'hallB', 14, 2.1, -13.5, {r: 0.05}); box(10.4, 0.3, 6.4, 'hallRoof', 14, 4.35, -13.5, {r: 0.05});
  box(4, 2.2, 3, 'hallB', 7.5, 1.1, -14, {r: 0.05}); box(4.3, 0.25, 3.3, 'hallRoof', 7.5, 2.32, -14, {r: 0.05});
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) box(0.7, 0.9, 0.1, 'glass', 9.9 + i * 1.35, 1.4 + j * 1.6, -10.47, {r: 0.02, cast: false, mat: {emissive: true, ei: 0.5, win: true}});
  box(1.4, 2.2, 0.1, 'door', 17.8, 1.1, -10.47, {r: 0.02, cast: false});
  { const N = 6, H = 22, r0 = 0.9, r1 = 0.6; for (let i = 0; i < N; i++) { const y0 = i * H / N, y1 = (i + 1) * H / N; cyl(lerp(r0, r1, (i + 1) / N), lerp(r0, r1, i / N), H / N, i % 2 ? 'chimW' : 'chimR', 18, (y0 + y1) / 2, -24, {seg: 14}); } }
  const chimSmoke = K.smoke(18, 22.2, -24, 6, 1.2);
  { const pr = []; for (let i = 0; i <= 28; i++) { const y = lerp(YB, YT, i / 28); pr.push(new THREE.Vector2(rT(y), y)); }
    const g = new THREE.Group(); g.position.set(-17, 0, -27); g.scale.setScalar(0.95); scene.add(g);
    add(new THREE.LatheGeometry(pr, 28), 'shell', 0, 0, 0, {parent: g, mat: {smooth: true}});
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; cyl(0.08, 0.08, YB, 'shell', rT(YB) * Math.sin(a), YB / 2, rT(YB) * Math.cos(a), {parent: g, seg: 5, rot: [0.25 * Math.cos(a), 0, -0.25 * Math.sin(a)]}); } }
  // поля, дорога, деревья, облака
  box(60, 0.06, 2.2, 'road', 0, 0.06, -17.5, {r: 0.01, cast: false});
  { const r = rnd(5); for (let i = 0; i < 8; i++) { const x = lerp(-50, 50, (i + 0.5) / 8), z = lerp(-36, -50, r()); box(9 + r() * 4, 0.08, 6 + r() * 4, i % 2 ? 'field' : 'field2', x, S(x, z) + 0.2, z, {r: 0.02, cast: false}); } }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 500 && n < 60; i++) { const x = lerp(-55, 55, r()), z = lerp(-8, -58, r());
    if (Math.abs(z + 17.5) < 2) continue; if (x > 2 && x < 21 && z > -27 && z < -8) continue; if (x * x + z * z < 64) continue; if ((x + 17) ** 2 + (z + 27) ** 2 < 64) continue; if (z > -36 && z < -30 && Math.abs(x) < 50) { if (r() < 0.6) continue; }
    if (r() < 0.75) fir(x, S(x, z) - 0.1, z, 0.8 + r() * 0.8); else tree(x, S(x, z) - 0.1, z, 1.4, 0.6 + r() * 0.3, 20 + n); n++; } }
  const clouds = [cloud(sky, -22, 30, -70, 3.0, 51), cloud(sky, 16, 34, -80, 3.4, 52), cloud(sky, 36, 27, -60, 2.4, 53)];

  // ── динамика
  const sph = (r, color, n, o = {}) => { const mat = new THREE.MeshBasicMaterial({color, ...o}); const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat); m.renderOrder = 8; m.frustumCulled = false; scene.add(m); L.push(m); } return L; };
  const hotDots = sph(0.12, '#ffb070', 14), coldDots = sph(0.12, '#bfe0ff', 14);
  const spr = []; { const mat = new THREE.MeshBasicMaterial({color: '#f6c08a', transparent: true, opacity: 0.85, depthWrite: false}); for (const [x, z] of nozz) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 8, 1, true), mat); m.position.set(x, YD - 0.45, z); m.renderOrder = 7; scene.add(m); spr.push(m); } }
  const rainW = new THREE.MeshBasicMaterial({color: '#f2b47e'}), rainC = new THREE.MeshBasicMaterial({color: '#9cc8ee'});
  const rain = []; { const r = rnd(41); for (let i = 0; i < 110; i++) { const lo = i % 4 !== 0; const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, lo ? 0.32 : 0.2, 0.035), lo ? rainC : rainW);
    const x = lerp(-RF + 0.4, RF - 0.4, r()), zm = Math.sqrt(Math.max(0.1, (RF - 0.3) ** 2 - x * x)); m.userData = {x, z: -lerp(0.25, zm, r()), o: r(), lo}; m.renderOrder = 7; m.frustumCulled = false; scene.add(m); rain.push(m); } }
  const chev = []; { const mat = new THREE.MeshBasicMaterial({color: '#ffd04a'}); for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 3), mat); m.renderOrder = 9; m.frustumCulled = false; scene.add(m); chev.push(m); } }
  const cPath = (s, u) => { // снаружи → щель → вверх по оси
    const P = [[s * 12, 1.1], [s * 5.2, 1.1], [s * 2.6, 3.4], [s * 1.6, 9], [s * 1.4, 17.8]];
    const seg = [6.8, 3.5, 5.7, 8.8], tot = seg.reduce((a, b) => a + b), d = u * tot; let acc = 0;
    for (let k = 0; k < 4; k++) { if (d <= acc + seg[k] || k === 3) { const f = Math.min(1, (d - acc) / seg[k]); return [lerp(P[k][0], P[k + 1][0], f), lerp(P[k][1], P[k + 1][1], f), k]; } acc += seg[k]; } };
  const stM = new THREE.MeshLambertMaterial({color: '#ffffff', emissive: '#dfe3e8', emissiveIntensity: 0.45, transparent: true, opacity: 0.24, depthWrite: false});
  const vap = []; for (let i = 0; i < 9; i++) { const m = add(blob(1, 110 + i, 0.2, 1.5), 'smoke', 0, 0, 0, {material: stM, cast: false, recv: false}); m.renderOrder = 10; vap.push(m); }
  const plM = new THREE.MeshLambertMaterial({color: '#ffffff', emissive: '#e4e8ee', emissiveIntensity: 0.55, transparent: true, opacity: 0.92, depthWrite: false});
  const plume = []; for (let i = 0; i < 14; i++) { const m = add(blob(1, 130 + i, 0.18, 1.3), 'cloud', 0, 0, 0, {material: plM, cast: false, recv: false}); m.renderOrder = 11; plume.push(m); }
  const plume2 = []; for (let i = 0; i < 9; i++) { const m = add(blob(1, 160 + i, 0.18, 1.3), 'cloud', 0, 0, 0, {material: plM, cast: false, recv: false}); m.renderOrder = 11; plume2.push(m); }
  const windM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false});
  const wind = []; { const r = rnd(77); for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 0.12), windM); m.userData = {y: lerp(4, 16, r()), z: lerp(1, 4, r()), o: r()}; m.renderOrder = 9; scene.add(m); wind.push(m); } }
  const ruler = box(0.25, 1, 0.25, 'jarA', 6.6, 0, 1, {r: 0.02, cast: false});
  const tick = box(0.9, 0.12, 0.25, 'jarA', 6.6, 0, 1, {r: 0.02, cast: false});
  const up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();

  const animate = (q) => {
    const t = q.t ?? 0, fr = q.front ?? 1, fl = q.flow ?? 0, bk = q.back ?? 0, sp = q.spray ?? 0, rn = q.rain ?? 0, ai = q.air ?? 0, upd = q.up ?? 0, ev = q.evap ?? 0, pl = q.plume ?? 1, wd = q.wind ?? 0, ru = q.ruler ?? 0;
    const k = sm(1 - fr); front.visible = fr > 0.002; front.position.set(30 * k, 0, 10 * k);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    chimSmoke(t, 0.7);
    // точки воды по трубам
    hotDots.forEach((m, i) => { const u = ((t * 0.12 + i / hotDots.length) % 1 + 1) % 1; m.position.copy(hotM.userData.curve.getPointAt(u)); m.position.z += 0.0; m.visible = fl > 0.03; m.scale.setScalar(Math.max(0.01, sm(fl * 2)) * 1.6); });
    coldDots.forEach((m, i) => { const u = ((t * 0.12 + i / coldDots.length) % 1 + 1) % 1; m.position.copy(coldM.userData.curve.getPointAt(u)); m.visible = bk > 0.03; m.scale.setScalar(Math.max(0.01, sm(bk * 2)) * 1.6); });
    spr.forEach((m, i) => { m.visible = sp > 0.02; const s = Math.max(0.01, sm(sp * 1.5)) * (1 + 0.08 * Math.sin(t * 9 + i)); m.scale.set(s, s, s); });
    // дождь: над оросителем тёплые капли, под ним — холодные струйки до воды
    rain.forEach((m) => { const d = m.userData, u = (d.o + t * (d.lo ? 0.9 : 1.3)) % 1, y = d.lo ? lerp(YF0 - 0.1, YWAT + 0.12, u) : lerp(YD - 0.5, YF1 + 0.1, u); m.position.set(d.x, y, d.z); m.visible = rn > 0.03 && (d.lo || sp > 0.03); m.scale.setScalar(Math.max(0.01, sm(rn * 1.5))); });
    // воздух: шевроны входят в щель и поднимаются
    chev.forEach((m, i) => { const s = i % 2 ? 1 : -1, w = lerp(0.42, 1, sm(upd)), u = ((t * 0.07 + (i >> 1) / 8) % 1 + 1) % 1 * w, [x, y, seg] = cPath(s, u), [x2, y2] = cPath(s, Math.min(1, u + 0.01));
      dv.set(x2 - x, y2 - y, 0).normalize(); m.quaternion.setFromUnitVectors(up, dv); m.position.set(x, y, -1.6 - 0.2 * (i % 3));
      const on = seg >= 1 ? sm(upd * 2) : sm(ai * 2), fade = lerp(1 - sm((u - 0.38) / 0.04), 1 - sm((u - 0.9) / 0.1), sm(upd)); m.visible = ai > 0.03 && on * fade > 0.02; m.scale.setScalar(Math.max(0.01, on * fade)); });
    vap.forEach((m, i) => { const u = ((t * 0.08 + i / vap.length) % 1 + 1) % 1; m.position.set(2.2 * Math.sin(i * 2.3), lerp(YD + 0.8, YT + 0.5, u), -2.2 - 0.5 * (i % 3)); m.scale.setScalar(Math.max(0.01, (0.9 + u * 1.2) * sm(ev * 1.6) * (1 - sm((u - 0.85) / 0.15)))); m.visible = ev > 0.03; });
    plume.forEach((m, i) => { const u = ((t * 0.05 + i / plume.length) % 1 + 1) % 1; m.position.set(0.8 * Math.sin(i * 1.7) + u * u * 9, YT + 1.0 + u * 7.5, -1.5 + 1.2 * Math.cos(i * 2.1) * u);
      m.scale.setScalar(Math.max(0.01, (2.3 + u * 3.2) * sm(pl * 1.2) * (1 - sm((u - 0.82) / 0.18)))); m.rotation.y = i + t * 0.05; m.visible = pl > 0.02; });
    plume2.forEach((m, i) => { const u = ((t * 0.05 + i / plume2.length) % 1 + 1) % 1; m.position.set(-17 + 0.6 * Math.sin(i * 1.7) + u * u * 8, YT * 0.95 + 1 + u * 7, -27); m.scale.setScalar(Math.max(0.01, (2.1 + u * 3) * (1 - sm((u - 0.82) / 0.18)))); });
    wind.forEach((m) => { const d = m.userData, u = (d.o + t * 0.35) % 1; m.position.set(lerp(-16, -rT(d.y) - 1.3, u), d.y, d.z); m.visible = wd > 0.03; m.scale.set(Math.max(0.01, sm(wd * 1.5) * (1 - sm((u - 0.85) / 0.15))), 1, 1); });
    const H = YT * sm(ru); ruler.visible = tick.visible = ru > 0.01; ruler.scale.y = Math.max(0.01, H); ruler.position.y = H / 2; tick.position.y = H;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
