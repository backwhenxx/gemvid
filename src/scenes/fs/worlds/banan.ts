// @ts-nocheck
// Мир «Путь банана» (25.12, «ШТА?!», Ф5): кисть бананов из Эквадора до кухни. 1 ед. ≈ 0,2 м (корабль — 1 ед. = 4 м).
// Пять мест в одном начале координат, переключение loc только на склейках: 0 плантация + мойка (путь s, камера fol), 1 океан,
// 2 контейнер, 3 камера дозревания, 4 кухня.
// q: loc, s, ripe (герой 0 зелёный..1 жёлтый), cold (0..1 почернел), wave (0..1 волна созревания ящиков), temp (табло), gas (0..1),
//    door (дверь камеры 0..1), avo (авокадо 0..1), fridge (дверца 0..1), nb (сосед 0..1), lid (крышка 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
export const SKYFOLLOW = true;

// путь по плантации и мойке: x растёт, y — высота кисти
const PTS = [[-60, 8.4, 0], [62, 8.4, 0], [65, 6.4, 0], [66.6, 2.35, 0], [75, 2.35, 0], [79, 4.9, 0], [83.4, 4.9, 0], [85.6, 4.1, 0], [86.5, 1.12, 0]];
const CUM = [0]; for (let i = 1; i < PTS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(...PTS[i].map((v, k) => v - PTS[i - 1][k])));
const raw = (s) => { let i = 0; while (i < CUM.length - 2 && s > CUM[i + 1]) i++; const k = Math.min(1, Math.max(0, (s - CUM[i]) / (CUM[i + 1] - CUM[i]))); return PTS[i].map((v, j) => lerp(v, PTS[i + 1][j], k)); };
const smooth = (s) => { const L = CUM[CUM.length - 1], a = [0, 0, 0]; for (let i = -3; i <= 3; i++) { const p = raw(Math.min(L, Math.max(0, s + i * 0.35))); for (let j = 0; j < 3; j++) a[j] += p[j] / 7; } return a; };
export const base = (s) => smooth(s);
export const SEND = CUM[CUM.length - 1];

export const FOL = {
  p0: {pos: [3.5, 0.4, 8.5], look: [0.4, 0.2, 0], fov: 44}, p1: {pos: [7, 3.5, 19], look: [0.5, 0.2, -2], fov: 46},
  p2: {pos: [2.5, 1.6, 15], look: [1.4, -3.0, 0], fov: 48}, p3: {pos: [16, 6, 21], look: [-1, -0.2, -3], fov: 46},
  w0: {pos: [5, 7.5, 15], look: [1.5, -0.6, 0], fov: 44}, w1: {pos: [2.2, 6.2, 9.5], look: [0.6, -0.4, 0], fov: 44},
  b0: {pos: [3.2, 9.5, 10.5], look: [0.6, -0.6, 0], fov: 44},
  b1: {pos: [1.5, 8.5, 8.5], look: [0.2, 0, 0], fov: 44},
};
export const FT = {hero: [0, 0.6, 0.8], stem: [0, -0.7, 0.3]};
export const CAMS = {
  // океан
  sea0: {pos: [92, 34, 62], look: [0, 6, 0], fov: 44}, sea1: {pos: [38, 19, 42], look: [9, 9, 0], fov: 44},
  // контейнер
  c0: {pos: [2.6, 8.2, 13], look: [0.4, 7.2, 0], fov: 44}, c1: {pos: [0.6, 7.6, 11.5], look: [0, 7.3, 0], fov: 44},
  c2: {pos: [-1.8, 7.4, 15.2], look: [-1.25, 6.7, 0], fov: 44}, c3: {pos: [26, 21, 36], look: [2.2, 5.6, -11], fov: 44},
  // камера дозревания
  r0: {pos: [3.0, 7.8, 13], look: [0.2, 6.6, 0], fov: 44}, r1: {pos: [7, 9, 25], look: [0, 6.4, 0], fov: 46},
  r2b: {pos: [6.5, 11, 16.5], look: [0, 6.6, -4], fov: 48},
  r2: {pos: [9, 13, 18], look: [0, 6.8, -5], fov: 48}, r3: {pos: [4.0, 8.5, 12], look: [0, 6.4, -1], fov: 46},
  cov: {pos: [2.4, 3.4, 12], look: [0, 2.3, 0], fov: 42},
  // кухня
  k0: {pos: [2.6, 2.6, 8.4], look: [0, 0.7, 0], fov: 42}, k1: {pos: [0.6, 1.7, 6.2], look: [0, 0.75, 0], fov: 42},
  k2: {pos: [0.6, 3.6, 10.6], look: [1.0, 0.8, 0], fov: 42}, k3: {pos: [2.0, 2.8, 9.2], look: [1.1, 0.75, 0], fov: 42},
  k4: {pos: [2.2, 5.4, 17], look: [3.1, 2.6, -2], fov: 48}, k5: {pos: [-1.0, 4.2, 14.5], look: [3.0, 1.8, -2], fov: 46},
};
export const ORBITS = {
  hook: {c: [0, 0.9, 0], r: [9.5, 6.6], h: [3.4, 1.6], a: [-62, 22], fov: [44, 40]},
  rip: {c: [0, 6.6, -1], r: [15, 11.5], h: [6.5, 2.2], a: [46, -6], fov: 46},
  end: {c: [0, 0.9, 0], r: [8.6, 6.8], h: [2.6, 1.8], a: [34, -20], fov: 42},
};
export const T = {
  bruise: [23.6, 1.2, 3.4], bags: [6, 9, -7], ship: [-7.5, 16.5, 5], shipc: [13, 13.2, 5.4], disp: [0, 12.7, 1.2], nb: [-2.6, 5.6, 1.2], cooler: [0, 9, -33],
  fan: [-3.4, 15, -14], gasp: [2.6, 13.6, -2], avo: [2.35, 0.9, 0.9], fr: [6.9, 6, -5], hero: [0, 1.4, 0.6], heroC: [0, 7.6, 1.6],
};

const COL = {bruiseC: '#4b3323', soilP: '#a9764f', ridge: '#8fae52', leafB: '#7cb93f', leafB2: '#5fa23c', leafB3: '#94c84c', stemB: '#a7b45a', bag: '#6fb4e8', cable: '#6d7580', post: '#c9cdd2', trol: '#e2543c', foam: '#f3ead2',
  floorP: '#d9d3c6', tank: '#6cc0cf', tankD: '#3f94a8', tileW: '#eef3f2', belt: '#4b5563', carton: '#d6a669', cartonD: '#b98548', cartonL: '#efc98f', sea: '#2f86b8', seaD: '#1f6a99', hull: '#22486e', hullR: '#c2402f', contW: '#f2f4f5', contY: '#ffcf2e',
  shellW: '#e8eef2', shellD: '#b8c6d0', unit: '#8fa1af', roomW: '#f1e4cb', roomD: '#d8c39e', steelK: '#a8b3bc', fanD: '#39434f', doorR: '#5b8fb0', wallK: '#bfe0da', wallK2: '#a9d3cc', tableK: '#b87a4a', board: '#e6bd84', fridge: '#fdf6e8', fridgeD: '#d9d2c4', fridgeIn: '#eaf6ff', frame: '#fffaf0', tileK: '#f7efe0', plate: '#f4f8fa', orange: '#f58a2c', apple: '#d8412f', volc: '#8c93b0', cherry: '#d8412f'};

// ── геометрия кисти: n бананов веером от общей ножки, цвет вершин: кончик и ножка темнее
function handGeo(n, fan, seed, k = 1) {
  const P = [], C = [], I = [], RS = 5, NS = 9;
  const ring = (c, u, v, r, col) => { const b = P.length / 3; for (let i = 0; i < RS; i++) { const a = i / RS * Math.PI * 2; P.push(c.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * r, c.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * r, c.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * r); C.push(...col); } return b; };
  const link = (a, b) => { for (let i = 0; i < RS; i++) { const j = (i + 1) % RS; I.push(a + i, b + j, b + i, a + i, a + j, b + j); } };
  for (let f = 0; f < n; f++) {
    const az = n > 1 ? lerp(-fan, fan, f / (n - 1)) : 0, h = hash3(f, seed, 2), R = 0.98 * k * (0.93 + 0.14 * h), dir = new THREE.Vector3(Math.sin(az), 0, Math.cos(az)), side = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const phi = 1.72 + 0.3 * h, y0 = 1.16 * k; let prev = -1;
    const at = (t) => { const a = t * phi; return new THREE.Vector3().addScaledVector(dir, (0.05 + 0.93 * Math.sin(a)) * R).setY(y0 - R * (1 - Math.cos(a)) * 0.98); };
    const RAD = [[0, 0.085, 0.62], [0.1, 0.08, 0.78], [0.2, 0.1, 0.93], [0.31, 0.15, 1], [0.45, 0.178, 1], [0.62, 0.178, 1], [0.78, 0.145, 1], [0.9, 0.085, 0.92], [0.955, 0.055, 0.4], [1, 0.045, 0.25]];
    for (const [t, r, c] of RAD) { const c0 = at(t), tan = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize(), nn = new THREE.Vector3().crossVectors(side, tan).normalize(); const b = ring(c0, side, nn, r * k, [c, c * (c < 0.5 ? 0.8 : 1), c * (c < 0.5 ? 0.7 : 1)]); if (prev >= 0) link(prev, b); prev = b; }
    const e = P.length / 3, tip = at(1.01); P.push(tip.x, tip.y, tip.z); C.push(0.2, 0.16, 0.14); for (let i = 0; i < RS; i++) I.push(prev + i, prev + (i + 1) % RS, e);
  }
  // общая ножка
  const top = [ring(new THREE.Vector3(0, 1.1 * k, 0.05), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), 0.24 * k, [0.8, 0.8, 0.7]), ring(new THREE.Vector3(0, 1.32 * k, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), 0.2 * k, [0.62, 0.55, 0.45])];
  for (let i = 0; i < RS; i++) { const j = (i + 1) % RS; I.push(top[0] + i, top[1] + i, top[1] + j, top[0] + i, top[1] + j, top[0] + j); } const e = P.length / 3; P.push(0, 1.33 * k, 0); C.push(0.5, 0.42, 0.34); for (let i = 0; i < RS; i++) I.push(top[1] + i, e, top[1] + (i + 1) % RS);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const GREEN = new THREE.Color('#7fbf3a'), LIME = new THREE.Color('#c6d63c'), YEL = new THREE.Color('#ffd22e'), COLD = new THREE.Color('#5a4838');
const ripeC = (k, out = new THREE.Color()) => (k < 0.5 ? out.copy(GREEN).lerp(LIME, k * 2) : out.copy(LIME).lerp(YEL, k * 2 - 1));

export function build(scene, sky) {
  const K = makeKit(scene, COL), {box, cyl, add, blob, cloud, tube, rbox} = K;
  let sun = null; scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) sun = o; });
  const bm = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide});
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), cc = new THREE.Color();
  const put = (im, i, x, y, z, rx = 0, ry = 0, rz = 0, sc = S1) => { E.set(rx, ry, rz, 'YXZ'); im.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E), typeof sc === 'number' ? new THREE.Vector3(sc, sc, sc) : sc)); };
  const inst = (geo, m, n, parent, o = {}) => { const im = new THREE.InstancedMesh(geo, m, n); im.frustumCulled = false; im.castShadow = o.cast !== false; im.receiveShadow = o.recv !== false; parent.add(im); return im; };
  const wm = new THREE.MeshStandardMaterial({color: '#ffffff', flatShading: true, roughness: 1});
  const G = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const H6 = handGeo(6, 1.12, 3), H5 = handGeo(5, 0.95, 5);
  const sign = (txt, w, h, x, y, z, bg, fg, parent, px = 60) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const c = cv.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = fg; c.font = `bold ${px}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 256, cv.height / 2 + 4);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tx, fog: false})); m.position.set(x, y, z); m.userData.noLine = true; parent.add(m); return m; };
  // мягкие полупрозрачные клубы (газ, холод)
  const soft = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,0.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();
  const puffs = (n, color, parent) => { const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: soft, color, transparent: true, depthWrite: false, fog: false})); m.userData.noLine = true; m.renderOrder = 6; parent.add(m); L.push(m); } return L; };

  // ── герой: кисть с синей наклейкой
  const heroM = bm.clone(), hero = new THREE.Group(); scene.add(hero); { const m = new THREE.Mesh(H6, heroM); m.castShadow = m.receiveShadow = true; hero.add(m); }
  const stick = (x, y, z, ry, rx) => { const a = new THREE.Mesh(new THREE.CircleGeometry(0.155, 18), new THREE.MeshBasicMaterial({color: '#fff6e0'})), b = new THREE.Mesh(new THREE.CircleGeometry(0.125, 18), new THREE.MeshBasicMaterial({color: '#2464c4'})), d = new THREE.Mesh(new THREE.CircleGeometry(0.055, 5), new THREE.MeshBasicMaterial({color: '#ffd22e'})); b.position.z = 0.012; d.position.z = 0.024; const g = new THREE.Group(); g.add(a, b, d); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ'); g.traverse((o) => { o.userData.noLine = true; }); hero.add(g); };
  { const az = -0.224; stick(Math.sin(az) * 1.09, 0.66, Math.cos(az) * 1.09, az, -0.42); }

  // ═══ 0. плантация и мойка ═══
  const P0 = G[0]; const p0 = {parent: P0};
  { const g = new THREE.PlaneGeometry(420, 260, 105, 65); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 90; p.setZ(i, z); p.setY(i, z < -4 || z > 7 ? (vnoise(x * 0.12, 0, z * 0.12) - 0.5) * 0.9 - 0.05 : -0.05); } g.computeVertexNormals(); add(g, 'ridge', 0, 0, 0, {parent: P0, cast: false}); }
  box(122, 0.12, 5.6, 'soilP', -4, 0.02, 1.2, {parent: P0, r: 0.05, cast: false});
  box(122, 0.1, 2.2, 'tankD', -4, 0.03, 6.4, {parent: P0, r: 0.04, cast: false}); for (const z of [5.0, 7.8]) box(122, 0.34, 0.6, 'soilP', -4, 0.08, z, {parent: P0, r: 0.12, cast: false});
  // горы: вулкан со снегом
  cyl(5, 62, 58, 'volc', 70, 27, -190, {parent: P0, seg: 9, cast: false}); cyl(4.6, 21, 17, 'snow', 70, 49.4, -189, {parent: P0, seg: 9, cast: false});
  for (const [x, h, w] of [[-90, 26, 70], [-20, 20, 60], [150, 24, 70]]) add(new THREE.ConeGeometry(w, h, 8), 'hillMid', x, h / 2 - 2, -170, {parent: P0, cast: false});
  // банановые растения: стволы, листья, синие мешки на гроздьях
  const leaf = (() => { const P = [], I = [], N = 7; for (let i = 0; i <= N; i++) { const t = i / N, w = 1.25 * Math.pow(Math.sin(Math.PI * (0.06 + 0.92 * t)), 0.6), x = 8.2 * t - 1.6 * t * t, y = 4.6 * t - 6.2 * t * t; P.push(x, y - 0.42 * w, -w, x, y, 0, x, y - 0.42 * w, w); } for (let i = 0; i < N; i++) { const a = i * 3; for (const k of [0, 1]) I.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; })();
  const PL = []; { const r = rnd(5); for (const [z, st, h0] of [[-7.5, 8.5, 9], [-15, 9, 10], [-24, 10, 11], [-36, 12, 12], [-52, 14, 12]]) for (let x = -72 + r() * 6; x < 150; x += st) if (!(z > -12 && x > 55)) PL.push([x + r() * 3, z + r() * 3, h0 + r() * 2.5, r() * 6.28, r()]); }
  { const n = 34, y = inst(leaf, new THREE.MeshStandardMaterial({color: '#ffffff', flatShading: true, roughness: 1, side: THREE.DoubleSide}), n * 6, P0); for (let i = 0; i < n; i++) { const x = -62 + i * 3.5 + hash3(i, 1, 2) * 2, z = 9.4 + hash3(i, 2, 2) * 2.6 + (i % 2) * 3; for (let j = 0; j < 6; j++) { put(y, i * 6 + j, x, 0.2, z, 0, j * 1.05 + i, 0.75, (0.2 + 0.1 * hash3(i, j, 1)) * (x > 58 ? 0.001 : 1)); y.setColorAt(i * 6 + j, cc.set(['#7cb93f', '#94c84c'][j % 2])); } } }
  const stems = inst(new THREE.CylinderGeometry(0.42, 0.75, 1, 7), wm, PL.length, P0), leaves = inst(leaf, new THREE.MeshStandardMaterial({color: '#ffffff', flatShading: true, roughness: 1, side: THREE.DoubleSide}), PL.length * 8, P0), bags = inst(new THREE.CylinderGeometry(0.55, 0.85, 3.4, 8), wm, PL.length, P0);
  PL.forEach(([x, z, h, a, u], i) => { put(stems, i, x, h / 2 - 0.3, z, 0, a, 0.03, new THREE.Vector3(1, h, 1)); stems.setColorAt(i, cc.set(u > 0.5 ? '#a7b45a' : '#94a552')); for (let j = 0; j < 8; j++) { put(leaves, i * 8 + j, x, h - 0.6, z, 0, a + j * 0.785 + 0.25 * hash3(i, j, 3), 0.14 * (hash3(i, j, 6) - 0.3), 0.82 + 0.3 * hash3(i, j, 4)); leaves.setColorAt(i * 8 + j, cc.set(['#7cb93f', '#5fa23c', '#94c84c'][Math.floor(hash3(i, j, 5) * 3)])); } put(bags, i, x + 1.5 * Math.cos(a), h - 3.4, z + 1.2, 0, a, 0, u > 0.45 && z > -30 ? 1 : 0.001); bags.setColorAt(i, cc.set('#6fb4e8')); });
  // канатка: трос, опоры-«Г» за тросом, тележки со штангами
  const CY = 11.8; cyl(0.07, 0.07, 126, 'cable', 3, CY, 0, {...p0, rot: [0, 0, Math.PI / 2], seg: 6});
  for (let x = -52; x <= 64; x += 14.5) { cyl(0.2, 0.26, 14.8, 'post', x, 7.1, -3.4, {...p0, seg: 8}); box(0.28, 0.28, 3.7, 'post', x, 14.4, -1.7, {...p0}); cyl(0.07, 0.07, 2.5, 'post', x, 13.15, 0, {...p0, seg: 6}); }
  tube([[66, CY, 0], [67.2, CY, -0.25], [68.1, CY, -0.9], [68.75, CY, -1.85], [69, CY, -3], [69, CY, -15]], 0.07, 'cable', p0);
  const bunch = () => { const g = new THREE.Group(); P0.add(g); cyl(0.17, 0.22, 7.0, 'stemB', 0, -4.2, 0, {parent: g, seg: 7}); cyl(0.09, 0.09, 0.9, 'dark', 0, -0.4, 0, {parent: g, seg: 6}); box(0.9, 0.34, 0.3, 'trol', 0, 0.12, 0, {parent: g}); for (const s of [-0.28, 0.28]) cyl(0.2, 0.2, 0.16, 'dark', s, 0.2, 0.22, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]}); return g; };
  const TI = 6, PER = 4, hands = (g, skip) => { const im = inst(H5, bm, TI * PER, g); let k = 0; for (let j = 0; j < TI; j++) for (let i = 0; i < PER; i++, k++) { const a = i * Math.PI / 2 + j * 0.62 + (skip ? 0 : 0.3), hid = skip && j === 3 && Math.abs(((a + Math.PI) % (2 * Math.PI)) - Math.PI) < 0.8; put(im, k, 0.1 * Math.sin(a), -2.3 - j * 0.92, 0.1 * Math.cos(a), Math.PI, a, 0, hid ? 0.001 : 1.12 - 0.07 * j); im.setColorAt(k, ripeC(0.02 + 0.1 * hash3(j, i, 7), cc)); } return im; };
  const train = [-3, -2, -1, 0, 1, 2, 3].map((n) => { const g = bunch(); hands(g, n === 0); return {g, n}; });
  const bars = []; for (let i = 0; i < 6; i++) bars.push(cyl(0.06, 0.06, 5.2, 'foam', 0, CY + 0.1, 0, {...p0, rot: [0, 0, Math.PI / 2], seg: 6}));
  // упавшая кисть с чёрными пятнами
  { const g = new THREE.Group(); g.position.set(23.6, 0.2, 2.6); g.rotation.set(-0.25, 0.5, 0.35); g.scale.setScalar(1.25); P0.add(g); const m = new THREE.Mesh(H6, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide, color: '#b4bb42'})); m.castShadow = true; g.add(m);
    const r = rnd(4); for (let i = 0; i < 15; i++) { const f = i % 6, az = lerp(-1.12, 1.12, f / 5), a = 0.55 + r() * 0.95, R = 0.98, o = R * Math.sin(a) + 0.15 * Math.sin(a), y = 1.16 - R * (1 - Math.cos(a)) + 0.15 * Math.cos(a); add(blob(0.085 + r() * 0.075, i, 0.3, 1.5, 0.8, 1.3, 0.4), 'bruiseC', Math.sin(az) * o, y, Math.cos(az) * o, {parent: g, rot: [0, az, 0], cast: false}); } }
  // мойка: навес, бассейн, лента, коробки
  box(48, 0.3, 26, 'floorP', 84, 0.0, -4, {...p0, r: 0.05, cast: false}); for (const x of [62, 78, 94, 106]) cyl(0.3, 0.3, 17, 'post', x, 8.4, -14, {...p0}); box(50, 0.5, 10, 'trol', 84, 17.2, -13, {...p0, rot: [0.14, 0, 0]});
  box(48, 6, 0.4, 'tileW', 84, 3, -15, {...p0});
  { box(12.6, 2.9, 0.4, 'tank', 70.5, 1.6, 3.4, {...p0}); box(12.6, 2.9, 0.4, 'tank', 70.5, 1.6, -4.6, {...p0}); for (const x of [64.2, 76.8]) box(0.4, 2.9, 8, 'tank', x, 1.6, -0.6, {...p0}); box(13.4, 0.22, 0.8, 'tileW', 70.5, 3.12, 3.4, {...p0}); box(13.4, 0.22, 0.8, 'tileW', 70.5, 3.12, -4.6, {...p0}); box(12, 0.2, 7.6, 'tankD', 70.5, 0.6, -0.6, {...p0, cast: false}); }
  const wat = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 7.6, 26, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#7fd4ea', flatShading: true, transparent: true, opacity: 0.72, depthWrite: false, roughness: 0.6})); wat.position.set(70.5, 2.72, -0.6); wat.renderOrder = 2; P0.add(wat); const wp = wat.geometry.attributes.position, w0 = wp.array.slice();
  for (let i = 0; i < 4; i++) { const x = 66 + i * 3; tube([[x, 0.4, -5.6], [x, 5.4, -5.6], [x, 5.9, -5.0], [x, 5.4, -4.4]], 0.16, 'steelK', p0); }
  const jets = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.26, 2.7, 7), new THREE.MeshBasicMaterial({color: '#dff6ff', transparent: true, opacity: 0.75, depthWrite: false})); m.position.set(66 + i * 3, 4.1, -4.1); m.rotation.x = -0.18; m.renderOrder = 3; P0.add(m); jets.push(m); }
  const FL = 6, floaters = inst(H5, bm, FL, P0); for (let i = 0; i < FL; i++) floaters.setColorAt(i, ripeC(0.03 + 0.08 * hash3(i, 1, 1), cc));
  const sap = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#fffdf0', transparent: true, opacity: 0.6, depthWrite: false})); m.renderOrder = 4; m.userData.noLine = true; P0.add(m); sap.push(m); }
  const drops = [0, 1, 2].map(() => add(new THREE.IcosahedronGeometry(0.18, 1), 'white', 0, 0, 0, {...p0, cast: false}));
  box(5.2, 0.24, 2.6, 'belt', 77.6, 3.6, 0, {...p0, rot: [0, 0, 0.4]}); box(5.4, 0.24, 2.6, 'belt', 82, 4.25, 0, {...p0}); for (const x of [79.6, 84]) box(0.3, 4.1, 2.2, 'steelK', x, 2.1, 0, {...p0});
  // открытая коробка
  const boxG = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const q = {parent: g, r: 0.03}; box(4.0, 0.12, 3.2, 'cartonD', 0, 0, 0, q); for (const s of [-1, 1]) { box(4.0, 1.7, 0.12, 'carton', 0, 0.85, s * 1.55, q); box(0.12, 1.7, 3.0, 'carton', s * 1.95, 0.85, 0, q); } box(4.04, 0.34, 0.05, 'leafB2', 0, 0.62, 1.64, q); return g; };
  boxG(P0, 86.4, 1.45, 0); box(6, 1.3, 4, 'steelK', 86.4, 0.72, 0, {...p0}); { const im = inst(H5, bm, 4, P0); [[85.1, 1.55, -0.95, 0.2], [87.1, 1.55, -0.75, -0.2], [87.2, 1.55, 0.3, 0.3], [86.4, 1.55, -1.1, 0]].forEach(([x, y, z, a], i) => { put(im, i, x, y, z, 0, a, 0, 0.86); im.setColorAt(i, ripeC(0.05 * i, cc)); }); }
  const lids = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(86.4, 3.18, s * 1.6); P0.add(h); box(4.0, 0.1, 1.6, 'cartonL', 0, 0, -s * 0.8, {parent: h, r: 0.02}); return {h, s}; });
  { let k = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { box(3.9, 1.75, 3, k++ % 3 ? 'carton' : 'cartonL', 93.5 + (i % 2) * 4.1, 1.05 + j * 1.85, -2 - Math.floor(i / 2) * 3.2, {...p0}); } for (let j = 0; j < 4; j++) for (const dx of [0, 4.1]) box(3.94, 0.34, 0.05, 'leafB2', 93.5 + dx, 0.85 + j * 1.85, -0.46, {...p0, cast: false}); }

  // ═══ 1. океан и корабль ═══
  const P1 = G[1], p1 = {parent: P1};
  const seaG = new THREE.PlaneGeometry(440, 440, 88, 88).rotateX(-Math.PI / 2), seaP = seaG.attributes.position, sea0 = seaP.array.slice(); add(seaG, 'sea', 0, 0, 0, {parent: P1, cast: false});
  const shipG = new THREE.Group(); P1.add(shipG); const ps = {parent: shipG};
  const hullS = (L, B, bow) => { const s = new THREE.Shape(); s.moveTo(-L / 2, -B / 2); s.lineTo(L / 2 - bow, -B / 2); s.quadraticCurveTo(L / 2 - bow * 0.25, -B / 2 * 0.8, L / 2, 0); s.quadraticCurveTo(L / 2 - bow * 0.25, B / 2 * 0.8, L / 2 - bow, B / 2); s.lineTo(-L / 2, B / 2); s.closePath(); return s; };
  { const up = add(new THREE.ExtrudeGeometry(hullS(66, 12, 13), {depth: 5.2, bevelEnabled: false, curveSegments: 5}), 'hull', 0, 6.2, 0, ps); up.rotation.x = Math.PI / 2; const lo = add(new THREE.ExtrudeGeometry(hullS(64.5, 11.4, 13), {depth: 3.2, bevelEnabled: false, curveSegments: 5}), 'hullR', 0, 1.5, 0, ps); lo.rotation.x = Math.PI / 2; const st = add(new THREE.ExtrudeGeometry(hullS(66.4, 12.4, 13), {depth: 0.5, bevelEnabled: false, curveSegments: 5}), 'contW', 0, 6.5, 0, ps); st.rotation.x = Math.PI / 2; }
  box(5, 11, 10, 'contW', -25, 12, 0, ps); box(5.4, 1.1, 11.4, 'glassDark', -24.9, 15.4, 0, ps); box(4, 1.2, 9, 'contW', -25, 18.0, 0, ps); cyl(1.1, 1.3, 5, 'hullR', -28.6, 17.5, 0, {...ps, seg: 10}); cyl(0.15, 0.2, 6, 'contW', -25, 21, 0, ps);
  { const CC = ['#f2f4f5', '#f2f4f5', '#dfe6ea', '#e8855a', '#5d9ccc', '#f2f4f5', '#7fb77a'], L = []; for (let i = 0; i < 13; i++) { const x = -20.4 + i * 3.45, hh = i < 9 ? 4 : i < 11 ? 3 : 2; for (let j = 0; j < hh; j++) for (let k = 0; k < 5; k++) { if (x > 17 && (k === 0 || k === 4) && i > 11) continue; L.push([x, 7.6 + j * 1.75, -4.5 + k * 2.25, i, j, k]); } }
    const HC = L.findIndex(([x, y, z, i, j, k]) => i === 9 && j === 2 && k === 4); const im = inst(rbox(3.2, 1.65, 2.1, 0.04), wm, L.length, shipG); L.forEach(([x, y, z, i, j, k], n) => { put(im, n, x, y, z); im.setColorAt(n, cc.set(n === HC ? '#ffcf2e' : CC[Math.floor(hash3(i, j, k) * 7)])); }); const h = L[HC]; T.shipc = [h[0], h[1] + 0.5, h[2] + 1.1]; box(1.5, 0.9, 0.06, 'hull', h[0], h[1], h[2] + 1.08, ps); }
  const foam = []; for (let i = 0; i < 26; i++) { const m = add(blob(1, 90 + i, 0.3, 1.3, 2.0, 0.1, 0.9, 1), 'white', 0, 0, 0, {parent: P1, cast: false}); foam.push(m); }

  // ═══ 2/3. ящики: общая стопка для контейнера и камеры ═══
  const PC = new THREE.Group(); scene.add(PC);
  const NX = 4, NY = 7, NZ = 16, BX = 2.62, BY = 1.72, BZ = 2.1, Y0 = 0.5, cr = [], hs = [];
  const HX = 0; // герой — в нише между ящиками, выдвинут вперёд
  for (let iz = 0; iz < NZ; iz++) for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) { if (!(iz === 0 || ix === NX - 1 || iy === NY - 1)) continue; const x = (ix - 1.5) * BX, y = Y0 + iy * BY, z = -iz * BZ; const front = iz === 0; if (front && iy >= 3 && iy <= 4 && (ix === 1 || ix === 2)) continue; cr.push([x, y, z]); const a = front ? 0 : ix === NX - 1 ? Math.PI / 2 : 0;
    for (const o of [-0.62, 0.62]) hs.push([x + (front || a === 0 ? o : 0.12), y + 0.16, z + (front ? 0.02 : a ? o * 0.8 : 0), a + (hash3(ix, iy, iz + o) - 0.5) * 0.3]); }
  const TR = [[2.5, 0.1, 1.98, 0, 0, 0], [2.5, 0.62, 0.08, 0, 0.3, 0.96], [0.08, 0.62, 1.9, 1.22, 0.3, 0], [0.08, 0.62, 1.9, -1.22, 0.3, 0]].map(([w, h, d, X, Y, Z]) => { const im = inst(rbox(w, h, d, 0.02), wm, cr.length, PC); cr.forEach(([x, y, z], i) => { put(im, i, x + X, y + Y, z + Z); im.setColorAt(i, cc.set(hash3(i, 2, 3) > 0.6 ? '#e2b67c' : '#d6a669')); }); return im; });
  const crateH = inst(H5, bm, hs.length, PC), NBX = [-1.5 * BX, Y0 + 3 * BY, 0]; hs.forEach(([x, y, z, a], i) => put(crateH, i, x, y, z - 0.25, 0, a, 0, 0.78));
  const maxD = 36, dOf = hs.map(([x, y, z], i) => (Math.hypot(x - NBX[0], y - NBX[1], z - NBX[2]) + 2.2 * hash3(i, 5, 5)) / maxD);
  // ниша героя: ящик крупнее, стоит на полке
  const HB = [0, Y0 + 3 * BY - 0.02, 0.25]; { const q = {parent: PC, r: 0.03}; box(5.1, 0.16, 3.4, 'cartonD', HB[0], HB[1], HB[2], q); box(5.1, 0.5, 0.1, 'cartonL', HB[0], HB[1] + 0.25, HB[2] + 1.65, q); for (const s of [-1, 1]) box(0.1, 0.9, 3.3, 'carton', s * 2.5, HB[1] + 0.45, HB[2], q); box(5.0, 3.3, 0.1, 'cartonD', 0, HB[1] + 1.65, -1.2, q); }
  const nbM = bm.clone(), nbH = [-0.62, 0.62].map((o) => { const m = new THREE.Mesh(H5, nbM); m.castShadow = true; m.position.set(NBX[0] + o, NBX[1] + 0.16, -0.25); m.scale.setScalar(0.79); PC.add(m); return m; });
  hs.forEach(([x, y, z], i) => { if (Math.abs(x - NBX[0]) < 0.7 && Math.abs(y - 0.16 - NBX[1]) < 0.1 && z > -0.5) { put(crateH, i, x, y, z, 0, 0, 0, 0.001); } });

  // контейнер: оболочка
  const P2 = G[2], p2 = {parent: P2}; box(12, 0.4, 37, 'shellD', 0, 0.1, -16, p2); box(0.3, 13.6, 37, 'shellW', -5.95, 7, -16, p2); for (let z = 1; z > -34; z -= 1.5) box(0.3, 13.2, 0.7, 'shellD', -6.15, 7, z, {...p2, cast: false}); box(12, 13.6, 0.4, 'shellW', 0, 7, -34.5, p2); box(8, 9, 2.4, 'unit', 0, 7, -36, p2);
  for (const s of [-5.95, 5.95]) box(0.5, 13.9, 0.5, 'doorR', s, 7, 2.3, p2); box(12.4, 1.0, 0.6, 'doorR', 0, 13.9, 2.3, p2); box(12.4, 0.5, 0.5, 'doorR', 0, 0.1, 2.3, p2); { const d = box(0.4, 13.4, 5.6, 'doorR', -7.0, 7, 5.0, p2); d.rotation.y = -0.5; } box(0.4, 0.4, 37, 'doorR', 5.95, 13.8, -16, p2);
  { const CL = ['contW', 'hull', 'trol', 'contW', 'cable', 'leafB2', 'contW', 'hull']; let k = 0; for (const x of [-26, -13, 0, 13, 26, 39]) for (const z of [-16, 23.4]) { box(12.6, 13.4, 38.6, CL[k++ % 8], x, -7.0, z, {...p2, cast: false, r: 0.1}); for (let i = 0; i < 12; i++) box(12.0, 0.12, 0.7, CL[(k - 1) % 8], x, -0.24, z - 17.5 + i * 3.2, {...p2, cast: false, r: 0.05}); } add(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), 'sea', 0, -30, 0, {...p2, cast: false}); for (const [x, z, c] of [[-13, -56, 'contY'], [0, -56, 'contW'], [13, -56, 'trol'], [26, -56, 'contW'], [39, -56, 'hull']]) box(12.6, 13.4, 38.6, c, x, 6.6, z - 0.5, {...p2, cast: false, r: 0.1}); }
  // табло температуры
  const dcv = document.createElement('canvas'); dcv.width = 512; dcv.height = 192; const dtx = new THREE.CanvasTexture(dcv); dtx.colorSpace = THREE.SRGBColorSpace; let dLast = null;
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.72), new THREE.MeshBasicMaterial({map: dtx, fog: false})); disp.position.set(0, 12.4, 2.75); disp.userData.noLine = true; P2.add(disp); box(5.0, 2.1, 0.3, 'dark', 0, 12.4, 2.55, p2);
  const drawT = (v) => { const n = Math.round(v); if (n === dLast) return; dLast = n; const c = dcv.getContext('2d'); c.fillStyle = '#10181f'; c.fillRect(0, 0, 512, 192); c.fillStyle = n < 12 ? '#6cc6ff' : n > 14 ? '#ff7a45' : '#86f08c'; c.font = 'bold 150px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`+${n} °C`, 256, 104); dtx.needsUpdate = true; }; drawT(13);
  const mist = puffs(9, '#d8f0ff', P2, 0.22), eth = puffs(16, '#ffe88a', scene, 0.34);

  // камера дозревания: стены, вентиляторы, труба с газом, сдвижная дверь
  const P3 = G[3], p3 = {parent: P3}; box(30, 0.4, 54, 'roomD', 0, 0.05, -14, {...p3, cast: false}); box(0.5, 22, 50, 'roomW', -8.5, 11, -16, p3); box(26, 22, 0.5, 'roomW', 2, 11, -37, p3); for (let z = -34; z < 8; z += 6) box(0.3, 22, 0.35, 'roomD', -8.1, 11, z, {...p3, cast: false});
  const fans = []; for (const z of [-4, -13, -22, -31]) { cyl(2.9, 2.9, 0.7, 'steelK', -8.0, 16.2, z, {...p3, rot: [0, 0, Math.PI / 2], seg: 20}); cyl(2.55, 2.55, 0.1, 'fanD', -7.55, 16.2, z, {...p3, rot: [0, 0, Math.PI / 2], seg: 20, cast: false}); const g = new THREE.Group(); g.position.set(-7.3, 16.2, z); P3.add(g); for (let i = 0; i < 4; i++) { const b = box(0.1, 2.1, 0.8, 'contW', 0, 0, 0, {parent: g, cast: false}); b.rotation.x = i * Math.PI / 2; b.position.set(0, 1.2 * Math.cos(i * Math.PI / 2), 1.2 * Math.sin(i * Math.PI / 2)); } cyl(0.35, 0.35, 0.3, 'trol', 0, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2]}); fans.push(g); }
  cyl(0.28, 0.28, 40, 'leafB2', 3.0, 14.6, -14, {...p3, rot: [Math.PI / 2, 0, 0], seg: 8}); for (let z = 1; z > -32; z -= 4) cyl(0.12, 0.3, 0.8, 'steelK', 3.0, 14.0, z, p3); cyl(0.9, 0.9, 5.4, 'leafB2', 7.4, 2.9, 1.6, {...p3, seg: 12}); cyl(0.35, 0.35, 0.8, 'steelK', 7.4, 6.0, 1.6, p3); sign('C2H4', 1.3, 0.8, 7.4, 3.4, 2.53, '#fff6e0', '#2c5a2a', P3, 190); tube([[7.4, 6.2, 1.6], [7.4, 9, 1.6], [6.4, 14, 1.2], [3.0, 14.6, 0.6]], 0.14, 'dark', p3);
  // портал и дверь спереди
  const portal = new THREE.Group(); P3.add(portal); const pp = {parent: portal}; box(6, 20, 0.6, 'roomW', -9.4, 10, 4.6, pp); box(9, 20, 0.6, 'roomW', 10.9, 10, 4.6, pp); box(26, 5.6, 0.6, 'roomW', 2, 17.2, 4.6, pp); box(13, 0.7, 0.5, 'steelK', 2, 14.6, 5.2, pp);
  const door = new THREE.Group(); portal.add(door); { const q = {parent: door}; box(13.2, 14, 0.5, 'doorR', 0, 7.1, 5.5, q); for (const y of [2, 12.2]) box(13.2, 0.4, 0.1, 'steelK', 0, y, 5.8, q); cyl(2.1, 2.1, 0.14, 'steelK', 0, 7.4, 5.8, {...q, rot: [Math.PI / 2, 0, 0], seg: 20}); cyl(1.75, 1.75, 0.1, 'glassDark', 0, 7.4, 5.87, {...q, rot: [Math.PI / 2, 0, 0], seg: 20, cast: false}); box(0.4, 2.6, 0.5, 'steelK', -5.4, 6.6, 6.0, q); sign('ДОЗРЕВАНИЕ', 6.4, 1.5, 0, 10.8, 5.86, '#ffd22e', '#23262d', door, 72); }
  const gasP = puffs(22, '#d8f5a8', P3, 0.3);

  // ═══ 4. кухня ═══
  const P4 = G[4], p4 = {parent: P4};
  box(17, 0.6, 9, 'tableK', 0.6, -0.42, -0.6, {...p4, r: 0.08}); for (const [x, z] of [[-7, 3], [8, 3], [-7, -4.4], [8, -4.4]]) box(0.8, 7, 0.8, 'tableK', x, -4, z, p4); for (let x = -7; x < 9; x += 1.7) box(0.04, 0.02, 9.02, 'woodDark', x, -0.105, -0.6, {...p4, cast: false});
  box(4.4, 0.24, 3.0, 'board', 0, 0.03, 0.1, {...p4, r: 0.1}); cyl(0.18, 0.18, 0.1, 'woodDark', -1.95, 0.13, 0.1, {...p4, seg: 12, cast: false});
  box(60, 34, 0.6, 'wallK', 0, 9, -13, {...p4, cast: false}); box(0.6, 34, 46, 'wallK2', 20, 9, 6, {...p4, cast: false}); box(0.6, 34, 46, 'wallK2', -20, 9, 6, {...p4, cast: false}); box(60, 0.4, 46, 'roomD', 0, -7.6, 6, {...p4, cast: false});
  // окно с зимой
  { box(9.6, 9.6, 0.5, 'frame', -6, 8.2, -12.6, {...p4, cast: false}); const w = sign(' ', 8.6, 8.6, -6, 8.2, -12.3, '#a9cdec', '#fff', P4); const c = w.material.map.image.getContext('2d'); const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#6fa6dc'); gr.addColorStop(1, '#e8eef6'); c.fillStyle = gr; c.fillRect(0, 0, 512, 512); c.fillStyle = '#8b93ad'; for (let i = 0; i < 7; i++) c.fillRect(i * 78 - 10, 250 + 60 * hash3(i, 1, 1), 62, 300); c.fillStyle = '#ffe2a0'; for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if (hash3(i, j, 2) > 0.45) c.fillRect(i * 78 + 4 + (j % 2) * 24, 330 + j * 26, 12, 14); c.fillStyle = '#f7f9fc'; c.beginPath(); c.ellipse(256, 520, 400, 70, 0, 0, 7); c.fill(); const r = rnd(9); for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(r() * 512, r() * 480, 3 + r() * 3, 0, 7); c.fill(); } w.material.map.needsUpdate = true; box(0.35, 8.8, 0.3, 'frame', -6, 8.2, -12.1, {...p4, cast: false}); box(8.8, 0.35, 0.3, 'frame', -6, 8.2, -12.1, {...p4, cast: false}); box(10.4, 0.4, 1.4, 'frame', -6, 3.2, -12.2, {...p4}); }
  for (let i = 0; i < 3; i++) box(6, 0.3, 1.8, 'tableK', -15, 6 + i * 4, -11.8, p4);
  // миска с апельсинами и чашка
  { const g = new THREE.LatheGeometry([[0.05, 0], [0.8, 0], [1.5, 0.55], [1.75, 1.05], [1.6, 1.05], [1.3, 0.6], [0.05, 0.22]].map(([a, b]) => new THREE.Vector2(a, b)), 16); add(g, 'plate', -4.6, -0.1, -2.6, {...p4, mat: {side: THREE.DoubleSide}}); [[-5.2, 0.85, -2.5], [-4.1, 0.85, -2.2], [-4.6, 0.85, -3.3], [-4.6, 1.55, -2.7]].forEach(([x, y, z], i) => add(new THREE.IcosahedronGeometry(0.62, 2), i === 2 ? 'apple' : 'orange', x, y, z, p4)); }
  cyl(0.6, 0.5, 1.1, 'doorR', 5.0, 0.45, -2.4, {...p4, seg: 14}); add(new THREE.TorusGeometry(0.32, 0.09, 6, 14), 'doorR', 5.65, 0.45, -2.4, p4);
  // авокадо
  const avoM = new THREE.MeshStandardMaterial({color: '#6fae3c', flatShading: true, roughness: 1}), avo = new THREE.Mesh(new THREE.LatheGeometry([[0.001, -0.72], [0.4, -0.62], [0.64, -0.28], [0.62, 0.08], [0.42, 0.5], [0.27, 0.82], [0.1, 0.98], [0.001, 1.0]].map(([a, b]) => new THREE.Vector2(a, b)), 12), avoM); avo.castShadow = avo.receiveShadow = true; avo.position.set(2.35, 0.56, 0.9); avo.rotation.set(0.35, 0, -1.25); P4.add(avo); cyl(0.07, 0.09, 0.16, 'woodDark', 0, 1.04, 0, {parent: avo, seg: 6});
  // холодильник
  const FX = 6.9, FZ = -8.6; box(6.2, 19, 5.4, 'fridgeD', FX, 2, FZ, {...p4, r: 0.4}); box(5.4, 11.4, 0.3, 'fridgeIn', FX, 5.0, FZ + 2.75, {...p4, cast: false, mat: {emissive: 1, ei: 0.85}}); for (let j = 0; j < 4; j++) box(5.2, 0.16, 0.3, 'steelK', FX, 1.2 + j * 2.7, FZ + 3.0, {...p4, cast: false}); [[-1.6, 1.9, 'orange'], [-0.4, 1.9, 'apple'], [1.4, 4.75, 'leafB2'], [0.2, 4.6, 'cream'], [-1.5, 7.4, 'trol'], [1.2, 7.4, 'tank']].forEach(([x, y, c], i) => (i < 3 ? add(new THREE.IcosahedronGeometry(0.45, 1), c, FX + x, y - 0.12, FZ + 3.12, {...p4, cast: false}) : cyl(0.4, 0.4, 1.5, c === 'cream' ? 'frame' : c, FX + x, y - 0.0, FZ + 3.12, {...p4, seg: 10, cast: false})));
  box(6.2, 6.4, 0.5, 'fridge', FX, -4.0, FZ + 2.9, {...p4, r: 0.2}); box(0.25, 2.6, 0.35, 'steelK', FX - 2.5, -2.8, FZ + 3.3, p4);
  for (const s of [-1, 1]) box(0.35, 12, 1.0, 'fridge', FX + s * 2.92, 5.2, FZ + 3.1, {...p4, cast: false}); for (const y of [-0.7, 11.1]) box(6.2, 0.35, 1.0, 'fridge', FX, y, FZ + 3.1, {...p4, cast: false});
  const fd = new THREE.Group(); fd.position.set(FX + 3.1, 5.2, FZ + 2.75); P4.add(fd); box(6.2, 12, 0.6, 'fridge', -3.1, 0, 1.2, {parent: fd, r: 0.2}); box(0.25, 3.6, 0.35, 'steelK', -5.6, -2, 1.65, {parent: fd});
  const kg = puffs(12, '#ffe88a', P4, 0.3);
  const clouds = [cloud(sky, -90, 92, -260, 8, 1), cloud(sky, 30, 104, -280, 9, 2), cloud(sky, 130, 86, -260, 7, 3)];

  const setP = (m, x, y, z, s, op) => { m.position.set(x, y, z); m.scale.setScalar(Math.max(0.001, s * 2.9)); m.material.opacity = Math.min(1, op * 1.7); m.visible = op > 0.01; };
  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 4), s = q.s ?? 0, B = base(s);
    G.forEach((g, i) => { g.visible = i === loc; }); PC.visible = loc === 2 || loc === 3;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.5; });
    if (scene.fog) { scene.fog.near = loc === 1 ? 90 : 60; scene.fog.far = loc === 1 ? 300 : 260; }
    if (sun) { const c = loc === 0 ? [B[0], 4, -2] : loc === 1 ? [0, 6, 0] : loc >= 2 && loc < 4 ? [0, 6, -6] : [2, 2, -2]; sun.position.x += c[0]; sun.position.y += c[1]; sun.position.z += c[2]; if (loc === 2 || loc === 3) { sun.position.x += 20; sun.position.z += 8; } if (loc === 4) sun.position.z += 8; sun.target.position.set(...c); const cs = sun.shadow.camera, w = loc === 1 ? 44 : 26; if (cs.right !== w) { cs.left = cs.bottom = -w; cs.right = cs.top = w; cs.updateProjectionMatrix(); } }
    // герой
    ripeC(q.ripe ?? 0, heroM.color); heroM.color.lerp(COLD, q.cold ?? 0);
    if (loc === 0) {
      const on = 1 - sm((B[0] - 61.5) / 3.2), inW = sm((B[0] - 65.4) / 0.8) * (1 - sm((B[0] - 76) / 1.5)); hero.visible = true; hero.scale.setScalar(1.05);
      const sw = 0.05 * Math.sin(t * 2.1) * on; hero.position.set(B[0] + 0.0 + sw * 1.5, B[1] + 0.05 * Math.sin(t * 2.4) * inW, B[2] + 0.12); hero.rotation.set(Math.PI * on, 0.35 * Math.sin((B[0] - 65) * 0.22) * (1 - on), sw + 0.07 * Math.sin(t * 1.9) * inW);
      const X62 = CUM[1] , bx = s < X62 ? s - 60 : 62 + 3 * (1 - Math.exp(-(s - X62) / 3));
      train.forEach(({g, n}) => { const x = bx + n * 5.2, o = x - 66, a = Math.min(Math.PI / 2, Math.max(0, o / 3)), zz = o > 0 ? -3 * (1 - Math.cos(a)) - Math.max(0, o - 3 * Math.PI / 2) : 0; g.position.set(o > 0 ? 66 + 3 * Math.sin(a) : x, CY + 0.05, zz); g.visible = zz > -14.4; g.rotation.z = 0.05 * Math.sin(t * 2.1 + n * 0.9 * (n ? 1 : 0)); }); bars.forEach((m, i) => { m.position.x = bx + (i - 2.5) * 5.2; m.visible = m.position.x < 63.6; });
      for (let i = 0; i < wp.count; i++) { const x = w0[i * 3], z = w0[i * 3 + 2]; wp.setY(i, 0.09 * Math.sin(x * 1.3 + t * 2.6) + 0.07 * Math.cos(z * 1.9 - t * 2.1 + x)); } wp.needsUpdate = true; wat.geometry.computeVertexNormals();
      for (let i = 0; i < FL; i++) { const lane = [-3.2, 2.45, -2.9][i % 3], x = 65.4 + ((i * 10.2 / FL + hash3(i, 3, 3) * 0.8 + t * 0.55) % 10.2), e = Math.min(1, (x - 65.4) / 1.2, (75.6 - x) / 1.2); put(floaters, i, x, 2.55 + 0.05 * Math.sin(t * 2 + i), lane, 0, i * 1.7 + 0.2 * Math.sin(t * 0.6 + i), 0.08 * Math.sin(t * 1.7 + i), Math.max(0.001, (i % 3 === 1 ? 0.72 : 0.95) * e)); } floaters.instanceMatrix.needsUpdate = true;
      sap.forEach((m, i) => { const u = B[0] - 66 - i * 1.4; m.position.set(66 + i * 1.4 - 0.2, 2.86 + i * 0.006, 0.5 * Math.sin(i * 2.3)); const k = Math.max(0, u); m.scale.setScalar(0.01 + 0.35 * Math.min(4, k)); m.material.opacity = u > 0 ? 0.62 * Math.exp(-k * 0.28) * Math.min(1, k * 3) : 0; m.visible = m.material.opacity > 0.01; });
      drops.forEach((m, i) => { const u = (t * 1.1 + i / 3) % 1, k = sm((B[0] - 50) / 2) * on; m.position.set(B[0] + 0.05, B[1] - 1.25 - 4.2 * u * u, B[2] + 0.12); m.scale.set(k, 1.5 * k, k).multiplyScalar(Math.max(0.001, Math.min(1, u * 6))); m.visible = k > 0.02; });
      jets.forEach((m, i) => { m.scale.x = m.scale.z = 1 + 0.1 * Math.sin(t * 9 + i); });
      lids.forEach(({h, s: g}) => { h.rotation.x = g * lerp(2.1, 0.0, sm(((q.lid ?? 0) - (g > 0 ? 0.12 : 0)) / 0.88)); h.position.y = 3.18 + (g > 0 ? 0.1 : 0); });
    }
    if (loc === 1) {
      hero.visible = false; const w = t * 7, wave = (x, z) => 0.7 * Math.sin(x * 0.13 + z * 0.06 + t * 0.9) + 0.5 * Math.sin(z * 0.21 - x * 0.07 + t * 1.1) + 0.5 * (vnoise((x + w) * 0.16, 1, z * 0.16) - 0.5);
      for (let i = 0; i < seaP.count; i++) { const x = sea0[i * 3], z = sea0[i * 3 + 2]; seaP.setY(i, wave(x, z)); } seaP.needsUpdate = true;
      shipG.position.y = 0.35 * Math.sin(t * 0.9); shipG.rotation.z = 0.018 * Math.sin(t * 0.8); shipG.rotation.x = 0.014 * Math.sin(t * 0.7);
      foam.forEach((m, i) => { const sd = i % 2 ? 1 : -1, u = ((i / 26 + t * 0.16) % 1), x = 31 - u * 78, z = sd * (0.6 + 7.2 * Math.min(1, u * 4.2) + u * 5.5); m.position.set(x, wave(x, z) + 0.12, z); m.scale.setScalar(0.25 + 1.15 * Math.sin(Math.PI * Math.min(1, u * 1.02))); });
    }
    if (loc === 2 || loc === 3) {
      hero.visible = true; hero.scale.setScalar(1.85); hero.position.set(0, HB[1] + 0.32, 0.1); hero.rotation.set(0, 0, 0);
      const wv = (q.wave ?? 0) * 1.25; for (let i = 0; i < hs.length; i++) { crateH.setColorAt(i, ripeC(Math.max(0.04 + 0.1 * hash3(i, 3, 9), sm((wv - dOf[i]) / 0.16)), cc)); } crateH.instanceColor.needsUpdate = true;
      ripeC(Math.max(q.nb ?? 0, sm(wv / 0.16)), nbM.color); drawT(q.temp ?? 13);
      mist.forEach((m, i) => { const a = t * 0.25 + i * 1.7; setP(m, -4 + (i * 1.13 % 1) * 9 + 0.7 * Math.sin(a), 0.7 + 0.3 * Math.sin(a * 1.3), 3.2 + 1.2 * Math.cos(a), 1.3 + 0.4 * Math.sin(i), 0.2 * sm((16 - (q.temp ?? 13)) / 4)); });
      gasP.forEach((m, i) => { const u = ((i * 0.37 + t * 0.42) % 1), z = 1 - (i % 8) * 4, g = q.gas ?? 0; setP(m, 3 + 1.6 * Math.sin(i * 2.4) * u + (i % 3 - 1) * 2.6 * u, 13.6 - 7 * u * u - 2.5 * u, z + 2.2 * u + 0.8 * Math.sin(i), 0.35 + 1.7 * u, 0.34 * g * Math.sin(Math.PI * u)); });
      fans.forEach((f) => { f.rotation.x = t * 5; }); const dk = sm(q.door ?? 0); door.position.x = lerp(16, 1.9, dk); portal.visible = (q.in ?? 0) < 0.5;
    }
    // этилен от соседа
    eth.forEach((m, i) => { const g = loc === 2 ? q.eth ?? 0 : 0, u = (i / 16 + t * 0.3) % 1, a = i * 2.4; setP(m, NBX[0] + (0.6 + 4.6 * u) * Math.cos(a) * 0.9 + 1.4 * u, NBX[1] + 0.9 + 3.6 * u * Math.sin(a), 1.5 + 0.8 * u, 0.22 + 0.55 * u, 0.42 * g * Math.sin(Math.PI * u)); });
    if (loc === 4) {
      hero.visible = true; hero.scale.setScalar(1.3); hero.position.set(0, 0.32, -0.3); hero.rotation.set(0, 0, 0); const g = q.gas ?? 0, av = q.avo ?? 0;
      kg.forEach((m, i) => { const u = (i / 12 + t * 0.26) % 1, a = i * 2.1; if (q.tow) setP(m, 0.7 + 1.7 * u + 0.15 * Math.sin(a), 0.9 + 0.5 * Math.sin(Math.PI * u) + 0.25 * Math.sin(a * 1.3), 1.0 + 0.3 * Math.cos(a), 0.12 + 0.16 * Math.sin(Math.PI * u), 0.5 * g * Math.sin(Math.PI * u)); else setP(m, (2.7 - 0.9 * u) * Math.cos(a + t * 0.5), 0.35 + 2.4 * u, (2.4 - 0.8 * u) * Math.sin(a + t * 0.5), 0.3 + 0.55 * u, 0.36 * g * Math.sin(Math.PI * u)); });
      avoM.color.set('#7cbc42').lerp(cc.set('#4a3a4c'), av); fd.rotation.y = 1.75 * sm(q.fridge ?? 0);
    }
  };
  animate({t: 0, loc: 4});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
