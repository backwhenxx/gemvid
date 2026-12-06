// @ts-nocheck
// Мир «Топ-5 самых крутых улиц» (06.12, структура nizina): улицы-«лестница» слева направо, каждая начинается там,
// где кончилась предыдущая (1 ед. = 1 м). Срез спереди (z=0) — пласты породы и жёлтый «треугольник уклона».
// 5 Эльдред (ЛА: пальмы, розовая штукатурка), 4 Болдуин (Данидин: деревянные дома, бетон), 3 Кантон (Питтсбург:
// кирпич, крутой отрезок 6 м), 2 Харлех (камень, шифер, замок), 1 Вайпио (джунгли, джип, шлагбаум).
import * as THREE from 'three';
import {makeKit, cutFace, house, rnd, sm, lerp, hash3, vnoise} from '../kit';

const FLAT = 16;
const DEF = [
  {key: 's5', segs: [[24, 0.33]], road: '#5d6170', grass: '#a7b86a', wall: '#f2c3a6', roof: '#c9673f', car: '#3f8fc4'},
  {key: 's4', segs: [[24, 0.35]], road: '#b9b4aa', grass: '#86b65e', wall: '#fbf3df', roof: '#c4473a', car: '#e0a030'},
  {key: 's3', segs: [[9, 0.2], [6, 0.37], [9, 0.2]], road: '#8a6250', grass: '#9aa86a', wall: '#b85c42', roof: '#4e4a52', car: '#d84a3a'},
  {key: 's2', segs: [[24, 0.3745]], road: '#5f6472', grass: '#7fb062', wall: '#b3ada2', roof: '#4c5566', car: '#5aa05a'},
  {key: 's1', segs: [[6, 0.3], [16, 0.45], [6, 0.3]], road: '#a9a59c', grass: '#4f9a4a', wall: '#fff', roof: '#c4473a', car: '#e8dcc0'},
];
// раскладка: x начала улицы, длина, высота у подножия и наверху
const ST = []; { let x = -100, y = 0; for (const d of DEF) { const L = d.segs.reduce((a, s) => a + s[0], 0), H = d.segs.reduce((a, s) => a + s[0] * s[1], 0); ST.push({...d, xb: x, L, y0: y, H}); x += L + FLAT; y += H; } }
const XEND = ST[4].xb + ST[4].L;
export function f(x) {
  let y = 0;
  for (const s of ST) {
    if (x <= s.xb) return y;
    let u = x - s.xb;
    for (const [l, g] of s.segs) { const d = Math.min(u, l); y += d * g; u -= d; if (u <= 0) return y; }
  }
  return y;
}
const slope = (x) => (f(x + 0.25) - f(x - 0.25)) / 0.5;
const ZB = -26;
export function S(x, z) {
  const b = f(x);
  if (z > ZB) return b + (z < -18 ? 0.25 * vnoise(x * 0.2, 0, z * 0.2) * sm((-z - 18) / 8) : 0);
  const k = sm((-z + ZB) / 30);
  return b + 0.25 * vnoise(x * 0.2, 0, z * 0.2) + k * (9 + 7 * Math.sin(x * 0.045 + 1.3) + 5 * vnoise(x * 0.05, 2, z * 0.05)) + 10 * sm((-z + ZB - 40) / 60);
}
const COL = {topsoil: '#7a5a48', clay: '#d99a6c', sandst: '#d9b27a', lime: '#e2d4b0', rock: '#a08e84', sandst2: '#cfa070', lime2: '#e6dcc0', deep: '#8f7f88', deeper: '#776d84', deep2: '#6a6480'};
// слои: верх — почва 0,7 м вдоль поверхности, ниже горизонтальные пласты; сортировка по высоте
const LEV = [60, 50, 40, 30, 22, 14, 6, 0, -6, -14, -24, -40, -60, -90, -140];
const STR = ['lime2', 'sandst2', 'rock', 'lime', 'sandst', 'clay', 'lime', 'rock', 'deep', 'deeper', 'rock', 'deep', 'deeper', 'deep2'];

const mid = (s) => s.xb + s.L / 2;
export const T = Object.fromEntries([
  ...ST.map((s) => [s.key, [mid(s), f(mid(s)) + 0.3, -4.5]]),
  ...ST.map((s) => ['tri' + s.key[1], [mid(s) + 2, f(mid(s)) - 1.5, 0.4]]),
  ['seg3', [ST[2].xb + 12, f(ST[2].xb + 12) + 0.3, -4.5]],
  ['castle', [ST[3].xb + ST[3].L + 9, f(ST[3].xb + ST[3].L) + 9, -22]],
  ['jeep', [ST[4].xb + 7, f(ST[4].xb + 7) + 2, -4.5]],
  ['gate', [ST[4].xb - 3, f(ST[4].xb) + 2.6, -4.5]],
]);
const camOf = (s, dx = 0) => { const xc = mid(s) + dx, yc = f(xc); return {pos: [xc + 12, yc + 11, 26], look: [xc - 1, yc + 3.2, -6], fov: 40}; };
export const CAMS = {
  s5: camOf(ST[0]), s4: camOf(ST[1]), s3: camOf(ST[2]), s2: camOf(ST[3], 2), s1: camOf(ST[4], 4),
  h1: {pos: [ST[4].xb - 5, f(ST[4].xb) + 4.5, 15], look: [ST[4].xb + 12, f(ST[4].xb + 12) + 1, -5], fov: 40},
  fin: {pos: [ST[4].xb - 16, f(ST[4].xb) + 15, 42], look: [ST[4].xb + 16, f(ST[4].xb + 16) - 1, -8], fov: 40},
  ov: {pos: [40, 100, 90], look: [-20, 12, -12], fov: 40},
  ovB: {pos: [150, 62, 62], look: [0, 18, -15], fov: 40},
  ovC: {pos: [-60, 80, 120], look: [-10, 12, -14], fov: 40},
  ov2: {pos: [125, 74, 105], look: [-8, 14, -12], fov: 40},
  cover: {pos: [118, 66, 96], look: [-5, 16, -12], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 220; scene.fog.far = 600; }
  const Kt = makeKit(scene, {...COL, hillMid: '#9cbf8a', hillFar: '#b9c9d8', leaf: '#5f9e48', leaf2: '#86c25c', palm: '#4f9a3e', jungle: '#3f8a46', jungle2: '#6ab04e',
    castle: '#a8a196', castleDark: '#8d877c', slate: '#4c5566', gateR: '#d84a3a', triY: '#ffd23a', tyre: '#2e3038', glassDark: '#33415a'});
  const {add, box, cyl, blob, cloud, tree, fir} = Kt;
  const X0 = -150, X1 = 150, Z0 = -130, DX = 0.5;
  // тень следует за камерой (мир широкий)
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.near = 1; c.far = 220; c.updateProjectionMatrix(); }
  const fwd = new THREE.Vector3(), base = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3();
  scene.onBeforeRender = (r, sc, cam) => {
    if (!sun || !cam || !cam.isPerspectiveCamera) return;
    dir.copy(sun.position).sub(sun.userData.set ? sun.userData.tgt : base);
    if (sun.userData.set && sun.position.equals(sun.userData.set)) dir.copy(sun.userData.dir); else sun.userData.dir = dir.clone().normalize();
    cam.getWorldDirection(fwd); tgt.copy(cam.position).addScaledVector(fwd, 32);
    tgt.x = Math.round(tgt.x / 2) * 2; tgt.z = Math.round(Math.min(0, tgt.z) / 2) * 2; tgt.y = Math.round(f(tgt.x) / 2) * 2;
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 90); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone(); sun.userData.tgt = tgt.clone();
  };

  // срез: почва вдоль поверхности, ниже горизонтальные пласты
  {
    const roles = ['topsoil', ...STR];
    const bound = (k, x) => (k === 0 ? S(x, 0) : Math.min(S(x, 0) - 0.7, LEV[k - 1]));
    cutFace(Kt, roles, bound, X0, X1, [], 0, DX);
  }
  // поверхность: дорога, тротуары, газоны
  const stOf = (x) => { let s = ST[0]; for (const q of ST) if (x >= q.xb - FLAT * 0.5) s = q; return s; };
  const colAt = (x, z) => {
    const s = stOf(x);
    if (z > -1.2) return s.grass;
    if (z > -2 || (z < -7 && z >= -8.6)) return '#d6cfc2';
    if (z >= -7) return s.road;
    return z < ZB - 25 ? '#8fb27e' : s.grass;
  };
  {
    const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += DX) xs.push(x);
    for (let z = 0; z >= Z0 - 1e-6; z -= z > -18 ? 0.5 : z > -30 ? 1 : 3) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = S(x, z);
      P.push(x, y, z); c.set(colAt(x + 0.25, z - 0.01)); const sh = 1 + (hash3(i, j, 5) - 0.5) * 0.06; C.push(c.r * sh, c.g * sh, c.b * sh);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // дальние горы — широкое кольцо
  {
    const nx = 100, nz = 18, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(Z0 + 2, -330, j / nz); P.push(x, f(Math.max(X0, Math.min(X1, x))) + 18 + 30 * sm(j / nz) * (0.55 + 0.45 * Math.sin(x * 0.02 + 2.5)) + 6 * vnoise(x * 0.03, 3, z * 0.03), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, 'hillFar', 0, 0, 0, {cast: false, recv: false});
    // земля слева и справа от среза (чтобы край мира не висел)
    Kt.P.grassSide = '#93b77a';
    for (const [xa, xb] of [[-420, X0], [X1, 420]]) { const w = xb - xa, y = f(xa < 0 ? X0 : X1); box(w, 2, 135, 'grassSide', (xa + xb) / 2, y - 1.02, -66, {r: 0.1, cast: false, mat: {}}); }
  }

  // пальма
  const palm = (x, z, h, seed) => {
    const y0 = S(x, z) - 0.1, r = rnd(seed), lean = (r() - 0.5) * 0.15;
    const g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.z = lean; scene.add(g);
    cyl(0.16, 0.26, h, 'trunk', 0, h / 2, 0, {parent: g, seg: 7});
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + r(); const fr = new THREE.Group(); fr.position.set(0, h, 0); fr.rotation.y = a; g.add(fr);
      const m = box(3.0, 0.08, 0.75, 'palm', 1.35, -0.35, 0, {parent: fr, r: 0.03}); m.rotation.z = -0.45; }
    add(blob(0.35, seed, 0.2), 'woodDark', 0, h - 0.1, 0, {parent: g});
  };
  // дом на склоне: цоколь по уклону
  const slopeHouse = (s, HX, o = {}) => {
    const HW = 5.2, yl = f(HX - HW / 2 - 0.4), yh = f(HX + HW / 2 + 0.4), g = new THREE.Group(); g.position.set(0, yh + 0.05, 0); scene.add(g);
    const ph = yh - yl + 0.9; box(HW + 0.5, ph, 6.6, o.plinth ?? 'stone', HX, 0.15 - ph / 2, -13.5, {parent: g, r: 0.05});
    const wr = 'w_' + (o.wall ?? s.wall), rr = 'r_' + s.roof; Kt.P[wr] = o.wall ?? s.wall; Kt.P[rr] = s.roof;
    house(Kt, HX, -16.5, -10.5, {parent: g, wall: wr});
    const roofM = Kt.M('roof'), myRoof = Kt.M(rr); g.traverse((m) => { if (m.material === roofM) m.material = myRoof; });
    return g;
  };

  const placeHouses = (s, xs, o) => xs.forEach((x, i) => slopeHouse(s, x, typeof o === 'function' ? o(i) : o));
  const [S5, S4, S3, S2, S1] = ST;
  // 5 — Эльдред: розовые и персиковые дома, пальмы
  placeHouses(S5, [S5.xb - 7, S5.xb + 3.5, S5.xb + 10.5, S5.xb + 17.5, S5.xb + 26], (i) => ({wall: ['#f2c3a6', '#f6dcb4', '#eab3a8', '#f2c3a6', '#f6e0c0'][i]}));
  for (const [dx, z, h] of [[-12, -19, 8], [0, -18.5, 9], [7, -19.5, 7.5], [14, -18.8, 9.5], [21, -19.2, 8], [30, -19, 9]]) palm(S5.xb + dx, z, h, 300 + dx);
  // 4 — Болдуин: деревянные дома разных цветов, ели
  placeHouses(S4, [S4.xb - 7, S4.xb + 3.5, S4.xb + 10.5, S4.xb + 17.5, S4.xb + 26], (i) => ({wall: ['#fbf3df', '#cfe0ea', '#f4e2a0', '#fbf3df', '#d8e8cf'][i], plinth: 'concrete'}));
  for (const dx of [-11, 0.5, 7, 14, 21, 31]) fir(S4.xb + dx, S(S4.xb + dx, -19.5) - 0.1, -19.5, 1.5);
  // 3 — Кантон: кирпичные дома, голые деревья
  placeHouses(S3, [S3.xb - 7, S3.xb + 3.5, S3.xb + 10.5, S3.xb + 17.5, S3.xb + 26], {wall: '#b85c42', plinth: 'concreteCut'});
  for (const dx of [-12, 0, 7, 14, 21, 30]) tree(S3.xb + dx, S(S3.xb + dx, -19.5) - 0.1, -19.5, 2.6, 1.6, 400 + dx, {bare: true});
  // 2 — Харлех: каменные дома, шифер, каменные стенки, замок на горке
  placeHouses(S2, [S2.xb - 7, S2.xb + 3.5, S2.xb + 10.5, S2.xb + 17.5], {wall: '#b3ada2'});
  for (const dx of [-12, 0, 7, 14, 21]) tree(S2.xb + dx, S(S2.xb + dx, -19.5) - 0.1, -19.5, 2.4, 1.5, 500 + dx);
  {
    const cx = S2.xb + S2.L + 9, cz = -22, cy = f(S2.xb + S2.L) - 0.3, W = 18, D = 14, h = 9;
    for (const [dx, dz, w, d] of [[0, -D / 2, W, 1.4], [0, D / 2, W, 1.4], [-W / 2, 0, 1.4, D], [W / 2, 0, 1.4, D]]) {
      box(w, h, d, 'castle', cx + dx, cy + h / 2, cz + dz, {r: 0.05});
      const n = Math.round(Math.max(w, d) / 1.6);
      for (let i = 0; i < n; i += 1) { if (i % 2) continue; const t = (i + 0.5) / n - 0.5; box(w > d ? 0.7 : 1.5, 0.9, w > d ? 1.5 : 0.7, 'castle', cx + dx + (w > d ? t * w : 0), cy + h + 0.42, cz + dz + (w > d ? 0 : t * d), {r: 0.03}); }
    }
    for (const [dx, dz] of [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [-2.6, D / 2 + 0.6], [2.6, D / 2 + 0.6]]) {
      cyl(2.1, 2.4, h + 4, 'castle', cx + dx, cy + (h + 4) / 2, cz + dz, {seg: 12});
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; box(0.7, 0.9, 0.7, 'castle', cx + dx + Math.cos(a) * 1.75, cy + h + 4.42, cz + dz + Math.sin(a) * 1.75, {r: 0.03}); }
    }
    box(2.2, 3.2, 0.3, 'woodDark', cx, cy + 1.6, cz + D / 2 + 0.85, {r: 0.04});
  }
  // 1 — Вайпио: джунгли, пальмы, обрывы
  for (let i = 0; i < 16; i++) { const r = rnd(600 + i), x = S1.xb + 6 + i * 3.4 + r() * 1.5, z = -19 - r() * 5; if (r() < 0.4) palm(x, z, 7 + r() * 3, 700 + i); else tree(x, S(x, z) - 0.1, z, 2 + r(), 1.7 + r() * 0.5, 650 + i, {leafA: 'jungle', leafB: 'jungle2'}); }
  // шлагбаум «закрыто» у подножия Вайпио
  const gate = new THREE.Group(); { const gx = S1.xb - 3, gy = f(gx); gate.position.set(gx, gy + 1.05, -7.4); scene.add(gate);
    box(0.3, 1.3, 0.3, 'metal', gx, gy + 0.65, -7.4, {}); box(0.3, 1.3, 0.3, 'metal', gx, gy + 0.65, -1.6, {});
    for (let i = 0; i < 6; i++) box(0.18, 0.18, 0.96, i % 2 ? 'white' : 'gateR', 0, 0, 0.5 + i * 0.96, {parent: gate, r: 0.03}); }
  // фонари
  for (const s of ST) for (const dx of [2, s.L - 2]) { const x = s.xb + dx, y = f(x); cyl(0.07, 0.09, 4.2, 'woodDark', x, y + 2.1, -8.2, {seg: 6}); box(0.5, 0.25, 0.35, 'lamp', x, y + 4.25, -7.9, {mat: {emissive: 1, ei: 0.5}}); }

  // машины
  const mkCar = (col, jeep = false) => {
    const g = new THREE.Group(), b = new THREE.Group(); g.add(b); scene.add(g); Kt.P['car_' + col] = col;
    box(3.9, 0.75, 1.75, 'car_' + col, 0, 0.75, 0, {parent: b, r: 0.18});
    box(jeep ? 2.3 : 2.0, 0.65, 1.6, 'car_' + col, jeep ? -0.4 : -0.2, 1.42, 0, {parent: b, r: 0.14});
    box(jeep ? 2.36 : 2.06, 0.42, 1.64, 'glassDark', jeep ? -0.4 : -0.2, 1.42, 0, {parent: b, r: 0.1});
    for (const [dx, dz] of [[-1.25, -0.85], [1.25, -0.85], [-1.25, 0.85], [1.25, 0.85]]) cyl(jeep ? 0.46 : 0.36, jeep ? 0.46 : 0.36, 0.3, 'tyre', dx, jeep ? 0.46 : 0.36, dz, {parent: b, rot: [Math.PI / 2, 0, 0], seg: 12});
    box(0.1, 0.18, 0.4, 'lamp', 1.96, 0.85, -0.55, {parent: b, mat: {emissive: 1, ei: 0.8}}); box(0.1, 0.18, 0.4, 'lamp', 1.96, 0.85, 0.55, {parent: b, mat: {emissive: 1, ei: 0.8}});
    return g;
  };
  const cars = ST.map((s, i) => ({s, g: mkCar(s.car, i === 4), x0: s.xb - 9, x1: s.xb + s.L + 6}));
  const placeCar = (g, x, z) => { const xr = x - 1.25, xf = x + 1.25, yr = f(xr), yf = f(xf); g.position.set(x, (yr + yf) / 2 + 0.02, z); g.rotation.set(0, 0, Math.atan2(yf - yr, 2.5)); };

  // жёлтые треугольники уклона на срезе
  const tris = ST.map((s) => {
    const steep = s.segs.reduce((a, sg, i) => (sg[1] > s.segs[a][1] ? i : a), 0);
    let xa = s.xb; for (let i = 0; i < steep; i++) xa += s.segs[i][0];
    const run = Math.min(10, s.segs[steep][0]), g = s.segs[steep][1]; xa += (s.segs[steep][0] - run) / 2;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color: '#ffd23a', transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide})); m.renderOrder = 9; m.frustumCulled = false; scene.add(m);
    return {m, xa, ya: f(xa) - 0.55, run, g};
  });

  sky.position.z = 120;
  const clouds = [cloud(sky, -120, 70, -260, 4.0, 51), cloud(sky, -30, 82, -280, 4.5, 52), cloud(sky, 60, 76, -250, 3.6, 53), cloud(sky, 150, 88, -290, 5.0, 54)];

  // q: car5..car1 0..1 — машина едет вверх; m5..m1 0..1 — треугольник (катет, затем подъём); rm2 0..1 — перемер Харлеха;
  // gate 0..1 — шлагбаум опускается
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    cars.forEach((c, i) => { const p = q['car' + c.s.key[1]] ?? 0; c.g.visible = p > 0.001; placeCar(c.g, lerp(c.x0, c.x1, sm(p) * 0.5 + p * 0.5), i === 4 ? -3.4 : -3.6); });
    tris.forEach((T_, i) => {
      const key = ST[i].key[1], p = q['m' + key] ?? 0, a = sm(p * 2), b = sm(p * 2 - 1);
      let g = T_.g; if (key === '2') g = lerp(0.3745, 0.286, sm(q.rm2 ?? 0));
      const run = Math.max(0.01, T_.run * a), rise = Math.max(0.01, g * T_.run * b);
      const P = T_.m.geometry.attributes.position; P.setXYZ(0, T_.xa, T_.ya - 0.25, 0.4); P.setXYZ(1, T_.xa + run, T_.ya - 0.25, 0.4); P.setXYZ(2, T_.xa + run, T_.ya - 0.25 + rise, 0.4); P.needsUpdate = true;
      T_.m.visible = p > 0.003;
    });
    gate.rotation.x = -Math.PI / 2 * (1 - sm(q.gate ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
