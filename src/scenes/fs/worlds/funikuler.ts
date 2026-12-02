// @ts-nocheck
// Мир «Как устроен фуникулёр» (03.12): водяной фуникулёр Линтон–Линмут (Англия, 1890). 1 ед. = 4 м.
// Скала сбоку в разрезе (срез z=0), два пути рядом, два вагона на одном тросе через колесо наверху (и хвостовой трос через колесо внизу).
// Под полом каждого вагона — треугольная рама-бак (в разрезе видна вода). Наверху бак наливают из горной реки по трубе, внизу сливают в море.
// Движение вагонов — по ГЛОБАЛЬНОМУ времени (таблица RIDE, тайминги озвучки), камеры rideX едут вместе с вагоном A (функции от t).
import * as THREE from 'three';
import {makeKit, cutFace, ground, house, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const X0 = -26.75, Y0 = 1.0, DX = 53.5, DY = 38.1, TH = Math.atan2(DY, DX), CS = Math.cos(TH), SN = Math.sin(TH), TG = DY / DX;
const LT = Math.hypot(DX, DY); // 65.7 ед = 263 м
const ZA = -1.2, ZB = -2.3, ZC = (ZA + ZB) / 2;
const WT = LT + 1.6, WB = -1.8, WR = 0.55; // колёса (локальный x вдоль пути)
const trackY = (x) => Y0 + (x - X0) * TG;
const at = (s, z) => [X0 + DX * s, Y0 + DY * s, z];
const loc = (lx, ly, z) => [X0 + lx * CS - ly * SN, Y0 + lx * SN + ly * CS, z];

// ── поездки: [t0, t1, от, до, разгон, торможение] (секунды озвучки)
const RIDE = [[-3, 18.4, 0.10, 0.97, 2.5, 3.0], [37.9, 52.7, 0.97, 0.38, 2.5, 2.4], [54.0, 60.3, 0.38, 0.03, 1.8, 2.5]];
const TAB = RIDE.map(([t0, t1, a, b, ra, rd]) => { const N = 600, T = t1 - t0, F = [0]; let acc = 0;
  for (let i = 1; i <= N; i++) { const tau = (i - 0.5) / N * T; acc += sm(tau / ra) * sm((T - tau) / rd); F.push(acc); }
  return F.map((f) => f / acc); });
export const caAt = (t) => {
  if (t <= RIDE[0][0]) return RIDE[0][2];
  for (let k = 0; k < RIDE.length; k++) { const [t0, t1, a, b] = RIDE[k];
    if (t < t0) return RIDE[k - 1][3];
    if (t <= t1) { const u = (t - t0) / (t1 - t0) * 600, i = Math.min(599, Math.floor(u)), f = TAB[k][i] + (TAB[k][i + 1] - TAB[k][i]) * (u - i); return lerp(a, b, f); } }
  return RIDE[RIDE.length - 1][3];
};
const carC = (s, z) => { const p = at(s, z); return [p[0], p[1] + 0.6, z]; };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const ride = (off, lk = [0.3, 0.2, 0], fov = 40) => (t) => { const c = carC(caAt(t), ZA); return {pos: add3(c, off), look: add3(c, lk), fov}; };

// ── рельеф: скала 156 м, внизу Линмут у моря, наверху Линтон; вдоль пути — выемка/насыпь
const C0 = (x, z) => {
  let h = 0.35 + 39 * sm((x + 32) / 66) + 1.8 * vnoise(x * 0.12, 1, z * 0.12) * sm((x + 28) / 6) * sm((20 - x) / 6) * sm((-z - 1) / 4) - 1.5 * sm(z / 8) * sm((x + 30) / 4) * sm((34 - x) / 4)
    + 10 * sm((-z - 25) / 35) * (0.6 + 0.4 * Math.sin(x * 0.07));
  if (x < -36) h -= 2.95 * sm((-36 - x) / 14);
  return h;
};
export function S(x, z) {
  const w = sm((Math.abs(z - ZC) - 2.0) / 3), inR = sm((x - X0 + 1) / 2) * sm((X0 + DX + 1 - x) / 2);
  let h = lerp(trackY(x) - 0.9, C0(x, z), 1 - (1 - w) * inR);
  if (z > 0) h = lerp(h, Math.min(h, trackY(x) - 0.9 - 0.3 * z), inR * sm(z / 2)); // впереди пути склон уходит вниз — вагоны видно спереди
  return h;
}
const TOPC = carC(0.97, ZA), BOTB = carC(0.03, ZB);
const WTW = loc(WT, 0.05, ZC);
export const T = {
  carA: (t) => carC(caAt(t), ZA),
  wheel: [WTW[0], WTW[1] + 0.1, ZC + 0.4],
  rope: loc(LT - 5.5, 0.06, ZA),
  tankA: add3(TOPC, [-0.55, -0.15, 0.36]),
  pipe: [33.5, S(33.5, -8.5) + 0.7, -8.5],
  river: [41, S(41, -14) + 0.9, -14],
  outlet: [-38.9, 0.5, -1.75],
  shoe: add3(carC(0.38, ZA), [0.35, -0.55, 0.2]),
  town: [37, S(37, -9) + 1.4, -9],
  lynmouth: [-32.5, 1.6, -7],
  tape: [27.4, 22, 0.4],
  sea: [-46, 0.2, 4],
};
export const CAMS = {
  rideHook: ride([5.6, 5.0, 10.5], [0.6, 1.6, 0]),
  rideA: ride([4.2, 4.0, 8.2], [0.3, 1.5, 0]),
  rideLow: ride([2.4, 1.8, 4.8], [0.15, 0.5, 0]),
  side: {pos: [7, 40, 38], look: [1, 26, -2], fov: 40},
  wheel: {pos: add3(WTW, [-2.6, 3.8, 7.6]), look: add3(WTW, [-1.6, -0.2, 0]), fov: 40},
  wide: {pos: [30, 58, 50], look: [-4, 23, -3], fov: 40},
  top: {pos: add3(TOPC, [3.0, 3.0, 6.6]), look: add3(TOPC, [-0.2, 1.0, 0]), fov: 40},
  town: {pos: [27, 50, 15], look: [38, 40.5, -9], fov: 40},
  tankA: {pos: add3(TOPC, [0.4, 1.6, 5.2]), look: add3(TOPC, [-0.15, 0.7, 0]), fov: 40},
  tankA2: {pos: add3(TOPC, [2.0, 2.2, 5.6]), look: add3(TOPC, [0.35, 1.1, 0]), fov: 40},
  over: {pos: [30, 62, 40], look: [-8, 18, -3], fov: 40},
  end: {pos: [32, 60, 38], look: [-20, 13, -4], fov: 40},
  final: {pos: [-13, 14, 15], look: [-27, 5.5, -3], fov: 40},
  cover: ride([4.6, 3.8, 8.6]),
};

export function build(scene, sky) {
  const K = makeKit(scene, {soil: '#6e5040', sandst: '#c9945e', slate: '#7a7f92', deep: '#5f6274', grass: '#8fbd62', sand: '#ecd7a4', seabed: '#6f8f96',
    bed: '#b9ad98', wallS: '#a39a8a', sleeper: '#8f7c66', rail: '#5a5f68', ropeC: '#c9b48a', wheelC: '#3f4650', tankA: '#3f6b4f', tankB: '#3f6b4f', cabC: '#f1e4c4',
    cabR: '#2f5a43', brass: '#d6a845', tankW: '#3f9fe6', stream: '#7cc4f4', shoe: '#2f3238', stoneH: '#cfc6b6', roofS: '#5d6676', roofR: '#b5563e', river: '#5ab4f0',
    hull: '#34507a', hull2: '#b8473c', pipeC: '#4c5560'});
  const {add, box, cyl, tube, blob, tree, cloud, M} = K;
  if (scene.fog) { scene.fog.near = 75; scene.fog.far = 300; } // большой мир: дальние планы без белой пелены

  // ── земля, пляж, срез, море
  ground(K, (x, z) => S(x, z + 60), 'grass', -38, 75, -150, 0.8).position.z = 60;
  { const nx = 28, nz = 180, P = [], I = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-62, -38, i / nx), z = lerp(60, -90, j / nz); P.push(x, Math.max(S(x, z), -2.6), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, 'sand', 0, 0, 0, {cast: false}); }
  const LAY = ['soil', 'sandst', 'slate', 'deep'];
  const BD = (k, x) => { const b0 = Math.max(S(x, 60), -2.6); if (k === 0) return b0; const b1 = b0 - 0.4; if (k === 1) return b1;
    const b2 = Math.min(b1 - 0.3, 0.55 * b0 - 2 + 0.8 * Math.sin(x * 0.3)); if (k === 2) return b2; const b3 = Math.min(b2 - 0.5, -6 + Math.sin(x * 0.2)); if (k === 3) return b3; return -16; };
  cutFace(K, LAY, BD, -62, 75, [], 60, 0.4);
  { const g = new THREE.PlaneGeometry(400, 600); g.rotateX(-Math.PI / 2); add(g, 'seabed', -237.5, -3, 0, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(400, 600), M('water', {water: 1, opacity: 0.86, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.set(-237.5, 0, 0); m.renderOrder = 5; scene.add(m); }

  // ── путь: группа вдоль склона (локальный x — вдоль пути, y — нормаль)
  const TGp = new THREE.Group(); TGp.position.set(X0, Y0, 0); TGp.rotation.z = TH; scene.add(TGp);
  const P = (o = {}) => Object.assign({parent: TGp}, o);
  box(LT + 5.2, 0.3, 3.0, 'bed', LT / 2, -0.25, ZC, P({r: 0.04}));
  box(LT + 5.0, 3.0, 3.2, 'wallS', LT / 2, -1.8, ZC, P({r: 0.04}));
  for (const z of [ZA, ZB]) { for (const s of [-1, 1]) box(LT + 3.6, 0.06, 0.05, 'rail', LT / 2 + 0.4, -0.075, z + s * 0.15, P({r: 0.01, cast: false}));
    for (let x = -1.6; x < LT + 2.2; x += 0.6) box(0.09, 0.04, 0.48, 'sleeper', x, -0.09, z, P({r: 0.005, cast: false})); }
  for (let x = 1; x < LT; x += 3) for (const z of [ZA, ZB]) cyl(0.04, 0.04, 0.12, 'wheelC', x, 0.0, z, P({rot: [Math.PI / 2, 0, 0], seg: 6, cast: false})); // ролики под трос
  // колёса-шкивы: наверху и внизу, лежат в плоскости склона
  const mkWheel = (x) => { const g = new THREE.Group(); g.position.set(x, 0.05, ZC); TGp.add(g);
    add(new THREE.TorusGeometry(WR, 0.05, 6, 28), 'ropeC', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false});
    add(new THREE.TorusGeometry(WR - 0.05, 0.05, 6, 28), 'wheelC', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0]});
    for (let i = 0; i < 3; i++) { const m = box(WR * 1.9, 0.05, 0.08, 'wheelC', 0, 0, 0, {parent: g, r: 0.01, cast: false}); m.rotation.y = i * Math.PI / 3; }
    cyl(0.1, 0.1, 0.16, 'brass', 0, 0, 0, {parent: g, seg: 10});
    box(0.4, 0.5, 0.4, 'wallS', 0, -0.3, 0, P({r: 0.02})).position.set(x, -0.3, ZC); return g; };
  const wTop = mkWheel(WT), wBot = mkWheel(WB);
  // тросы: тяговый (вагон → верхнее колесо) и хвостовой (вагон → нижнее колесо)
  const ropeG = new THREE.CylinderGeometry(0.03, 0.03, 1, 5); ropeG.rotateZ(-Math.PI / 2); ropeG.translate(0.5, 0, 0);
  const ropeM = M('ropeC'); const mkRope = (z) => { const m = new THREE.Mesh(ropeG, ropeM); m.position.set(0, 0.05, z); TGp.add(m); return m; };
  const ropes = {hA: mkRope(ZA), hB: mkRope(ZB), tA: mkRope(ZA), tB: mkRope(ZB)};
  const seg = (m, x0, x1) => { m.position.x = x0; m.scale.x = Math.max(0.001, x1 - x0); m.visible = x1 - x0 > 0.02; };

  // ── станции: навесы над концами пути, каменные домики
  const shed = (lx0, lx1) => { const a = loc(lx0, 0, 0), b = loc(lx1, 0, 0), y = Math.max(a[1], b[1]) + 1.45;
    for (const x of [a[0] + 0.2, b[0] - 0.2]) for (const z of [0.2 - 0.5, ZB - 0.85]) { const yb = Math.min(S(x, z), trackY(x) - 0.3); box(0.12, y - yb, 0.12, 'cabR', x, (y + yb) / 2, z, {r: 0.02}); }
    box(b[0] - a[0] + 0.6, 0.12, 3.0, 'roofS', (a[0] + b[0]) / 2, y + 0.06, ZC, {r: 0.03}); };
  shed(-2.6, 0.2);
  const H = (x, z, sc, ry, wall, seed) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.05, z); g.rotation.y = ry; g.scale.setScalar(sc); scene.add(g); house(K, 0, -1.6, 1.6, {parent: g, wall}); return g; };
  H(31.6, -3.4, 0.42, 0, 'stoneH', 1); H(-29.6, -6.2, 0.4, 0, 'stoneH', 2);
  // Линтон наверху и Линмут внизу
  { const r = rnd(7); for (const [x, z] of [[34, -3.5], [38.5, -4.5], [43, -3.2], [35.5, -10], [40.5, -11], [46, -9], [33, -16], [39, -18], [45, -16], [50, -6]]) H(x + r() - 0.5, z, 0.36 + r() * 0.06, (r() - 0.5) * 0.4, r() > 0.5 ? 'wall' : 'stoneH', 0);
    for (const [x, z] of [[-34.5, -3.0], [-31.6, -3.2], [-35, -9], [-32, -12], [-28.8, -14], [-35.5, -15], [-30, -19]]) H(x + r() * 0.6, z, 0.34 + r() * 0.05, (r() - 0.5) * 0.4, r() > 0.4 ? 'wall' : 'stoneH', 0); }
  // церковь Линтона
  { const x = 48, z = -14, y = S(x, z); box(1.6, 5.2, 1.6, 'stoneH', x, y + 2.6, z, {r: 0.03}); add(new THREE.ConeGeometry(1.25, 1.6, 4), 'roofS', x, y + 6.0, z, {rot: [0, Math.PI / 4, 0]}); box(3.6, 2.0, 2.2, 'stoneH', x - 2.4, y + 1.0, z, {r: 0.03}); }
  // гавань Линмута: каменный мол и башенка
  box(8, 0.9, 1.4, 'stoneH', -43, 0.25, -6, {r: 0.05});
  { const x = -46.5, z = -6; cyl(0.55, 0.6, 2.6, 'stoneH', x, 0.7 + 1.3, z, {seg: 10}); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; box(0.22, 0.3, 0.22, 'stoneH', x + Math.cos(a) * 0.5, 3.45, z + Math.sin(a) * 0.5, {r: 0.02}); }
    cyl(0.12, 0.12, 0.6, 'pipeC', x, 3.6, z, {seg: 6}); add(new THREE.SphereGeometry(0.16, 10, 8), 'lamp', x, 3.95, z, {mat: {emissive: true, win: true, ei: 0.6}}); }
  // деревья на склоне (скала Линтона лесистая) и у деревень
  { const r = rnd(31); let n = 0; for (let i = 0; i < 900 && n < 110; i++) { const x = lerp(-37, 62, r()), z = lerp(-45, -0.4, r());
      if (Math.abs(z - ZC) < 4.4 && x > X0 - 3 && x < X0 + DX + 4) continue; if (z > -4.6 && (x < -28 || x > 29)) continue; if (x > 29 && z > -21 && x < 51) continue; if (x < -27 && z > -21) continue;
      tree(x, S(x, z) - 0.05, z, 0.8 + r() * 0.5, 0.42 + r() * 0.16, 100 + n, {leafA: r() > 0.5 ? 'leaf' : 'leafDark'}); n++; }
    for (let i = 0, m = 0; i < 400 && m < 40; i++) { const x = lerp(-37, 60, r()), z = lerp(14, 52, r()); if (x > -22 && x < 36) continue; tree(x, S(x, z) - 0.05, z, 0.8 + r() * 0.5, 0.42 + r() * 0.16, 300 + m); m++; } }
  { const r = rnd(5); for (let i = 0; i < 26; i++) { const x = lerp(-20, 22, r()), z = lerp(-14, -1.5, r()); if (Math.abs(z - ZC) < 4.2) continue; add(blob(0.4 + r() * 0.4, 200 + i, 0.3, 1.4, 1.3, 0.8, 1), 'slate', x, S(x, z) - 0.1, z, {rot: [0, r() * 3, 0]}); } }

  // ── река, водозабор и труба к верхнему вагону
  const riv = [[66, -44], [60, -36], [55, -30], [49, -23], [44.5, -17], [41, -14]];
  for (let i = 0; i < riv.length - 1; i++) { const [xa, za] = riv[i], [xb, zb] = riv[i + 1]; const L = Math.hypot(xb - xa, zb - za), xm = (xa + xb) / 2, zm = (za + zb) / 2;
    const ym = Math.max(S(xa, za), S(xb, zb), S(xm, zm)) + 0.22; const m = box(L + 0.6, 0.1, 1.0, 'river', xm, ym, zm, {r: 0.04, cast: false, mat: {smooth: true}}); m.rotation.y = -Math.atan2(zb - za, xb - xa); }
  { const x = 41, z = -14, y = S(x, z); box(2.2, 0.7, 1.8, 'stoneH', x, y + 0.3, z, {r: 0.05}); box(1.9, 0.06, 1.5, 'river', x, y + 0.68, z, {r: 0.02, cast: false}); }
  const F = add3(TOPC, [0.86, 0.5, 0]); // воронка на открытой площадке вагона A наверху (y = верх рамы + 0.07)
  const funY = TOPC[1] - 0.6 + 0.712 * 0 + 1.12;
  tube([[41, S(41, -14) + 0.6, -12.9], [37.5, S(37.5, -10.5) + 0.35, -10.5], [33.5, S(33.5, -8.5) + 0.35, -8.5], [29.2, funY + 1.25, -5.2], [F[0], funY + 1.2, -3.6], [F[0], funY + 1.2, ZA - 0.6], [F[0], funY + 1.2, ZA]], 0.09, 'pipeC', {n: 80, rs: 8, tension: 0.2});
  cyl(0.06, 0.08, 0.3, 'pipeC', F[0], funY + 1.03, ZA, {seg: 8});
  const strA = cyl(0.05, 0.05, 1, 'stream', 0, 0, 0, {seg: 8, cast: false, mat: {smooth: true}}); strA.geometry.translate(0, -0.5, 0); strA.position.set(F[0], funY + 0.88, ZA);
  // слив внизу: лоток вдоль пути у нижнего вагона и выпуск в море
  const bo = add3(at(0.03, ZB), [-0.9, -0.3, 0.36]); // выпуск на передней стенке нижнего вагона B
  const trY = trackY(bo[0]) + 0.12;
  box(0.3, 0.3, 0.36, 'stoneH', bo[0] + 0.25, trY - 0.1, -1.75, {r: 0.02, cast: false}); // приёмник между путями
  const strB = tube([[bo[0], bo[1], bo[2]], [bo[0] - 0.05, bo[1] - 0.12, -1.85], [bo[0] - 0.08, trY + 0.08, -1.75]], 0.05, 'stream', {n: 10, rs: 6, cast: false, mat: {smooth: true}});
  box(10.6, 0.5, 0.4, 'stoneH', -33.6, 0.5, -1.75, {r: 0.03}); // канава к морю
  const gut = box(10.6, 0.04, 0.26, 'stream', -33.6, 0.77, -1.75, {r: 0.01, cast: false, mat: {smooth: true}});
  const fall = cyl(0.14, 0.2, 0.78, 'stream', -39.0, 0.39, -1.75, {seg: 8, cast: false, mat: {smooth: true}});
  const foam = add(new THREE.CircleGeometry(0.9, 16), 'cloud', -39.3, 0.04, -1.75, {rot: [-Math.PI / 2, 0, 0], cast: false}); foam.renderOrder = 6;

  // ── вагоны: треугольная рама-бак (низ вдоль склона, верх горизонтальный) + кабина + колёса + тормозные колодки
  const POLY = [[-1, -0.512], [1, 0.912], [1, 1.05], [-1, 1.05]];
  const shapeOf = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); s.closePath(); return s; };
  const chassisG = new THREE.ExtrudeGeometry(shapeOf(POLY), {depth: 0.7, bevelEnabled: false}); chassisG.translate(0, 0, -0.35);
  const wCache = new Map();
  const waterGeo = (lv) => { const k = Math.round(Math.min(1, Math.max(0, lv)) * 80); if (wCache.has(k)) return wCache.get(k);
    const y = lerp(-0.4, 1.0, k / 80), xb = (y - 0.26) / 0.712; let pts;
    if (k === 0) pts = null; else if (xb < 0.94) pts = [[-0.94, -0.409], [Math.max(-0.93, xb), y], [-0.94, y]]; else pts = [[-0.94, -0.409], [0.94, 0.929], [0.94, y], [-0.94, y]];
    let g = null; if (pts) { g = new THREE.ExtrudeGeometry(shapeOf(pts), {depth: 0.6, bevelEnabled: false}); g.translate(0, 0, -0.3); }
    wCache.set(k, g); return g; };
  const mkCar = (z, tankRole) => {
    const g = new THREE.Group(); scene.add(g);
    const tm = M(tankRole).clone(); const ch = new THREE.Mesh(chassisG, tm); ch.castShadow = true; ch.receiveShadow = true; ch.renderOrder = 4; g.add(ch);
    const wm = new THREE.Mesh(wCache.get(-1) ?? new THREE.BufferGeometry(), M('tankW', {smooth: true})); g.add(wm);
    box(1.68, 0.7, 0.74, 'cabC', -0.17, 1.4, 0, {parent: g, r: 0.03});
    box(1.5, 0.26, 0.78, 'glassDark', -0.17, 1.5, 0, {parent: g, r: 0.02, cast: false});
    for (let i = 0; i < 5; i++) box(0.04, 0.27, 0.8, 'cabC', -0.92 + i * 0.375, 1.5, 0, {parent: g, r: 0.005, cast: false});
    box(1.75, 0.07, 0.86, 'cabR', -0.17, 1.79, 0, {parent: g, r: 0.03});
    box(2.04, 0.05, 0.76, 'cabR', 0, 1.075, 0, {parent: g, r: 0.01, cast: false}); // пол-площадка
    for (const x of [0.97]) box(0.03, 0.28, 0.74, 'brass', x, 1.24, 0, {parent: g, r: 0.01, cast: false}); // поручень открытой площадки
    cyl(0.11, 0.05, 0.12, 'brass', 0.86, 1.16, 0, {parent: g, seg: 10}); // воронка бака
    box(0.12, 0.08, 0.5, 'brass', -0.6, 0.38, 0.36, {parent: g, r: 0.01, cast: false}); box(0.12, 0.08, 0.5, 'brass', 0.4, 1.0, 0.36, {parent: g, r: 0.01, cast: false});
    // колёса на рельсах (центр над линией пути на радиус по нормали)
    for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) cyl(0.12, 0.12, 0.05, 'wheelC', x - 0.12 * SN, TG * x + 0.12 * CS, s * 0.15, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12});
    const shoes = []; for (const x of [-0.35, 0.35]) for (const s of [-1, 1]) { const m = box(0.24, 0.07, 0.1, 'shoe', x, 0, s * 0.15, {parent: g, r: 0.01, cast: false}); m.rotation.z = TH; shoes.push({m, x});
      const p = cyl(0.03, 0.03, 0.18, 'pipeC', x, 0, s * 0.15, {parent: g, seg: 5, cast: false}); shoes.push({m: p, x, rod: 1}); }
    return {g, tm, wm, shoes};
  };
  const cA = mkCar(ZA, 'tankA'), cB = mkCar(ZB, 'tankB');
  const shoeM = M('shoe'); const shoeBase = shoeM.color.clone();
  // лента высоты 152 м (перед срезом)
  const tapeM = new THREE.Mesh((() => { const g = new THREE.PlaneGeometry(0.3, 1); g.translate(0, -0.5, 0); return g; })(), new THREE.MeshBasicMaterial({color: '#ffd23a'}));
  tapeM.position.set(27.4, Y0 + DY + 0.1, 0.35); tapeM.visible = false; tapeM.renderOrder = 6; scene.add(tapeM);
  const tapeCap = box(0.9, 0.14, 0.1, 'dark', 27.4, Y0 + DY + 0.17, 0.35, {r: 0.02, cast: false});
  // лодки и облака
  const boats = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(); scene.add(g); box(1.3, 0.3, 0.45, i % 2 ? 'hull' : 'hull2', 0, 0.08, 0, {parent: g, r: 0.08}); box(0.5, 0.3, 0.35, 'white', -0.15, 0.35, 0, {parent: g, r: 0.04}); boats.push(g); }
  const clouds = [cloud(sky, -40, 62, -90, 4.2, 61), cloud(sky, 10, 70, -100, 4.8, 62), cloud(sky, 48, 60, -80, 3.6, 63), cloud(sky, -75, 58, -70, 3.8, 64)];
  const Y = new THREE.Color('#ffd23a'), O = new THREE.Color('#ff7a2a'), ropeBase = ropeM.color.clone();

  const place = (c, s, z, lv, xr, cl, flow) => {
    const p = at(s, z); c.g.position.set(p[0], p[1], z);
    const g = waterGeo(lv); c.wm.visible = !!g; if (g) c.wm.geometry = g;
    c.tm.transparent = xr > 0.01; c.tm.opacity = 1 - 0.72 * xr; c.tm.depthWrite = xr < 0.5;
    for (const {m, x, rod} of c.shoes) { const gap = 0.1 * (1 - cl); const yb = TG * x + (gap - 0.01) / CS;
      if (rod) { m.position.y = (yb + TG * x + 0.2) / 2; m.scale.y = Math.max(0.1, (TG * x + 0.2 - yb) / 0.18); } else m.position.y = yb; }
  };
  // q: ca (иначе по времени), wA/wB 0..1 уровень в баках, xray 0..1, flowA/flowB 0..1, hlR трос, hlK колодки, tape 0..1
  const animate = (q) => {
    const t = q.t ?? 0, ca = q.ca ?? caAt(t), cb = 1 - ca;
    const cl = Math.max(sm((t - 50.2) / 0.5) * (1 - sm((t - 53.4) / 0.5)), q.clamp ?? 0);
    place(cA, ca, ZA, q.wA ?? 0.35, q.xray ?? 0, cl, 0); place(cB, cb, ZB, q.wB ?? 0.35, q.xray ?? 0, 0, 0);
    const xa = ca * LT, xb = cb * LT, hc = 1.0 / CS;
    seg(ropes.hA, xa + hc, WT); seg(ropes.hB, xb + hc, WT); seg(ropes.tA, WB, xa - hc); seg(ropes.tB, WB, xb - hc);
    wTop.rotation.y = -xa / WR; wBot.rotation.y = -xa / WR;
    ropeM.color.copy(ropeBase).lerp(Y, sm(q.hlR ?? 0)); shoeM.color.copy(shoeBase).lerp(O, sm(q.hlK ?? 0));
    const fa = q.flowA ?? 0; strA.visible = fa > 0.02; strA.scale.set(0.6 + 0.4 * fa + 0.06 * Math.sin(t * 23), 0.78 * fa + 0.001, 0.6 + 0.4 * fa);
    const fb = q.flowB ?? 0; strB.visible = fb > 0.02; gut.visible = fb > 0.02; gut.scale.z = 0.3 + 0.7 * fb; fall.visible = fb > 0.05; fall.scale.set(fb, 1, fb); foam.visible = fb > 0.05; foam.scale.setScalar(0.5 + 0.5 * fb + 0.05 * Math.sin(t * 7));
    const tp = sm(q.tape ?? 0); tapeM.scale.y = Math.max(0.001, DY * tp); tapeM.visible = tapeCap.visible = tp > 0.005;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    boats.forEach((b, i) => { const u = ((t * 0.01 + i * 0.33) % 1 + 1) % 1; b.position.set(-48 - u * 40, 0.04 * Math.sin(t * 1.3 + i), 6 + i * 6 - 4); b.rotation.set(0.03 * Math.sin(t + i), 0.4 + i, 0); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
