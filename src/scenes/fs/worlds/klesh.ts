// @ts-nocheck
// Мир «Клешня под кораблём» (01.01, «Разберём!», Ф6 «огромный предмет со скрытой хитростью» + история): «Гломар Эксплорер», 1974.
// 1 ед. = 3 м (корабль), глубина сжата: дно на y = −150. Корабль вдоль z, нос в −z; срез поперёк на z = ZC.
// q: set 0 океан | 1 стол с газетой | 2 вечернее море (венок)
//  cutm 1 срез / 0 корабль целиком; gate 0..1 створки разъехались; lvl 0..1 вода в колодце; sink 0..1 корабль просел; rink 0/1 каток-мерка; tug — x буксира (нет → скрыт), tz — его z
//  s — высота хребта клешни (y); pip 0/1 труба; cw 0/1 клешня видна; cl 0..1 захваты сжаты; brk 0..1 лопнуло и упало; up 0/1 лодка едет с клешнёй; dock 0..1 кусок в колодце (0 — ниже дна корабля)
//  dk 0..1 темнота глубины; lm 0..1 фары; fs яркость дна; mod 0/1 наши дни (другая краска и сборщик камней); col — z сборщика; silt 0..1 муть; face 0 — без водяной стенки
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1700, FOG = [290, 1300], SHADOW = 30, SUNAT = [0, 2, 0], SKYR = 1500;
const cl = (v) => Math.min(1, Math.max(0, v)), BED = -150, GR = -146.1;
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const T = {
  wallL: [-4.75, 0.6, 2.6], wallR: [4.75, 0.6, 2.6], level: [1.8, 0, 2.4], sea: [-9, 0, 2.6], rinkT: [14.5, 0.8, 4], ship: [0, 10, 0], floorT: [0, -148, 20], stone: [3.4, 1.7, 3.6], tugT: [15, 5, -4], dockT: [0.9, -1.4, 2.5], collT: [0, -147, 4],
};
export const CAMS = {
  h0: {pos: [11, 5.5, 41], look: [0, 0.6, 0], fov: 40}, h1: {pos: [8, 3.5, 35], look: [0, -0.2, 0], fov: 40},
  o0: {pos: [46, 26, 62], look: [0, 4, 0], fov: 40}, o1: {pos: [56, 21, 52], look: [0, 4, 0], fov: 40},
  r0: {pos: [33, 34, 27], look: [7, 0.5, 0], fov: 40}, r1: {pos: [30, 31, 25], look: [7.5, 0.5, 0], fov: 40},
  w0: {pos: [6, 4.2, 32], look: [0, -0.2, 0], fov: 40}, w1: {pos: [2.5, 2.2, 24], look: [0, -0.4, 0], fov: 40},
  u0: {pos: [13, -34, 24], look: [0, -4, -1], fov: 42}, u1: {pos: [6, -27, 13], look: [0, -4, 0], fov: 42},
  t0: {pos: [5.5, 13.5, 15.5], look: [0, 1.4, 0], fov: 40}, t1: {pos: [4.4, 10.5, 12], look: [0.6, 1.2, 0.8], fov: 40},
  z0: {pos: [20, 6, 74], look: [0, -9, 0], fov: 40}, z1: {pos: [36, -46, 236], look: [0, -66, 0], fov: 40},
  p0: {pos: [9, 11.5, 33], look: [0, 5.2, 0], fov: 40}, p1: {pos: [7, 4.5, 30], look: [0, -2.2, 0], fov: 40},
  y1: {pos: [34, -60, 236], look: [0, -66, 0], fov: 40},
  g0: {pos: [28, 7, 50], look: [9, -1.5, 0], fov: 40}, g1: {pos: [22, 4, 46], look: [8, -4, 0], fov: 40},
  b0: {pos: [17, -140, 19], look: [0, -147, -3], fov: 42}, b1: {pos: [15, -142.5, 16], look: [0, -147.8, -2.5], fov: 42},
  c0: {pos: [19, -139, 23], look: [0, -145.5, -1.5], fov: 42}, c1: {pos: [13, -143, 18], look: [0, -147, -1.5], fov: 42},
  k0: {pos: [13, -143, 18], look: [0, -147, -1.5], fov: 42}, k1: {pos: [10.5, -144.6, 12.5], look: [0, -147.4, -1], fov: 42},
  f0: {pos: [15, -84, 20], look: [0, -90.5, -1], fov: 42}, f1: {pos: [14, -80, 17], look: [0, -96, 0], fov: 42},
  e0: {pos: [13, -87, -1], look: [0, -88.6, -6.2], fov: 42}, e1: {pos: [10.5, -88, -1.5], look: [0, -88.9, -6.4], fov: 42},
  d0: {pos: [9, 3.4, 33], look: [1.6, -1.2, 0], fov: 40}, d1: {pos: [12, 4.4, 40], look: [3.4, -0.6, 0], fov: 40},
  m0: {pos: [11.5, -141.5, 17], look: [0, -147.6, 0], fov: 42}, m1: {pos: [10, -143, 15], look: [0, -147.2, -2], fov: 42},
  m2: {pos: [15, -128, 22], look: [0.4, -131, 0], fov: 42},
  n0: {pos: [9, 8.6, 11.5], look: [-0.4, 0.6, -0.6], fov: 40}, n1: {pos: [5.4, 5.2, 9.6], look: [1.2, 0.6, 1.4], fov: 40},
  v0: {pos: [2.4, 4.2, 15], look: [0, 1.6, 0], fov: 40}, v1: {pos: [1.6, 3.4, 12.6], look: [0, 1.5, 0], fov: 40},
};
export const base = (s) => [0, s, 0];
export const FOL = {
  a0: {pos: [9, 23, 15], look: [0, 19, 0], fov: 42}, a1: {pos: [17, 5.5, 23], look: [0, -1, 0], fov: 42}, a2: {pos: [19, 4.5, 21], look: [0, -1.4, -0.5], fov: 42},
  l0: {pos: [10.5, 1.5, 12.5], look: [0, -1.3, -1], fov: 42}, l1: {pos: [17, 3, 23], look: [0, -1.6, -0.5], fov: 42}, l2: {pos: [15, 4, 20], look: [0, -2.5, -1], fov: 42},
};
export const FT = {claw: [1.9, -0.4, 4], sub: [1.2, -2.6, 2], piece: [1.3, -2.6, -6]};
const V = (a) => new THREE.Vector3(...a);

export function build(scene, sky) {
  const K = makeKit(scene, {}), {cloud, blob} = K, H = makeHero(scene), {M} = H;
  const suns = scene.children.filter((c) => c.isLight);
  const O = H.grp(), TB = H.grp(), VK = H.grp();
  const ZC = 2.6, bm = (c, o = {}) => { const m = new THREE.MeshBasicMaterial({color: c, ...o}); return m; };
  const B = (w, h, d, m, p, x, y, z, b = 0.05) => H.bbox(w, h, d, m, p, x, y, z, {b});
  // ── вода: поверхность, водяная стенка на срезе, толща
  const mkSea = (x0, x1, z0, z1, key) => { const e = H.water(x1 - x0, z1 - z0, O, (x0 + x1) / 2, 0, (z0 + z1) / 2, {color: '#1f7596', f: 0.42, a: 0.05}); e.material.customProgramCacheKey = () => 'kls'; return e; };
  const seaF = [mkSea(-900, 900, -1300, 500)], seaC = [mkSea(-900, -5.4, -1300, ZC - 0.04), mkSea(5.4, 900, -1300, ZC - 0.04), mkSea(-5.5, 5.5, -1300, -29)];
  const belly = H.add(new THREE.PlaneGeometry(1200, 1200), bm('#8fe3ee', {side: 1}), O, 0, -0.06, 0, {rot: [-Math.PI / 2, 0, 0], cast: false, recv: false}); belly.userData.noLine = true;
  const depthC = (y) => { const k = [[0, '#3fa9c4'], [-10, '#2688ad'], [-34, '#125a86'], [-75, '#0a3459'], [-115, '#051c36'], [-150, '#030f20']].map(([a, c]) => [a, new THREE.Color(c)]); let i = 0; while (i < k.length - 2 && y < k[i + 1][0]) i++; return k[i][1].clone().lerp(k[i + 1][1], cl((k[i][0] - y) / (k[i][0] - k[i + 1][0]))); };
  const grad = (g) => { const p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const q = depthC(p.getY(i)); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; };
  const vol = H.add(grad(new THREE.CylinderGeometry(260, 260, 153, 48, 60, true).translate(0, -76.6, 0)), bm('#ffffff', {vertexColors: true, side: 1, fog: false}), O, 0, 0, 0, {cast: false, recv: false}); vol.userData.noLine = true;
  const wallG = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, Math.max(2, Math.round((y1 - y0) / 2.5))); g.translate((x0 + x1) / 2, (y0 + y1) / 2, ZC - 0.05); return g; };
  const faceM = bm('#ffffff', {vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, fog: false});
  const face = H.grp(O); for (const a of [[-400, -5.5, BED, 0], [5.5, 400, BED, 0], [-5.5, 5.5, BED, -3.8]]) { const e = H.add(grad(wallG(...a)), faceM, face, 0, 0, 0, {cast: false, recv: false}); e.renderOrder = 4; e.userData.noLine = true; }
  const foamM = bm('#eafaff', {transparent: true, opacity: 0.85, depthWrite: false}), edge = [[-400, -5.8], [5.8, 400]].map(([a, b]) => { const e = H.add(new THREE.PlaneGeometry(b - a, 0.1), foamM, face, (a + b) / 2, -0.03, ZC - 0.02, {cast: false}); e.renderOrder = 5; e.userData.noLine = true; return e; });
  const rays = H.grp(O); for (let i = 0; i < 7; i++) { const e = H.add(new THREE.PlaneGeometry(2.4 + hs(i, 1) * 3, 46), bm('#bff4ff', {transparent: true, opacity: 0.055, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, fog: false}), rays, -20 + i * 7, -23, -12 - hs(i, 2) * 10, {cast: false, recv: false}); e.rotation.z = 0.28; e.userData.noLine = true; }
  // «морской снег» — по нему видно, что мы погружаемся
  const SN = 900, snow = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), bm('#cfeaf2', {transparent: true, opacity: 0.55, depthWrite: false}), SN); { const d = new THREE.Object3D(); for (let i = 0; i < SN; i++) { d.position.set((hs(i, 1) - 0.5) * 44, -9 - hs(i, 2) * 139, (hs(i, 3) - 0.5) * 36); d.scale.setScalar(0.035 + 0.05 * hs(i, 4)); d.updateMatrix(); snow.setMatrixAt(i, d.matrix); } } snow.userData.noLine = true; snow.frustumCulled = false; O.add(snow);

  // ── корабль
  const SH = H.grp(O), FULL = H.grp(SH), CUTG = H.grp(SH);
  const hullTop = pbr('#23466b', 0.3, 0.42, {bump: 'brush', bk: 0.06}), hullRed = pbr('#a23a2c', 0.25, 0.5, {bump: 'brush', bk: 0.06}), wl = pbr('#f2ede2', 0.05, 0.4), deckM = pbr('#5d7a6c', 0.15, 0.7), wht = pbr('#f3f0e8', 0.08, 0.4), inner = pbr('#d9dfe2', 0.25, 0.55, {side: 2}), yel = M.yellow, dkM = pbr('#2b3138', 0.4, 0.5);
  // план корпуса: bow — нос в −z
  const hullBlock = (pts, p) => { for (const [y0, y1, m, o] of [[-4, -0.45, hullRed, 0], [-0.45, 0.0, wl, 0.02], [0.0, 3, hullTop, 0]]) { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x + Math.sign(x) * o, -z))); const g = new THREE.ExtrudeGeometry(s, {depth: y1 - y0, steps: 3, bevelEnabled: false, curveSegments: 12}); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i), y = q.getY(i); if (z < -17) { const u = cl((-17 - z) / 14); q.setZ(i, z - (y - 0) * 0.42 * u); q.setX(i, q.getX(i) * (1 + 0.05 * y * u)); } if (y < -3.5 && Math.abs(q.getX(i)) > 5) q.setX(i, q.getX(i) * 0.93); } g.computeVertexNormals(); H.add(g, m, p); } };
  hullBlock([[5.8, -10], [5.8, -17], [5.2, -21.5], [3.7, -26], [1.7, -29.6], [0, -31], [-1.7, -29.6], [-3.7, -26], [-5.2, -21.5], [-5.8, -17], [-5.8, -10]], SH);
  hullBlock([[-5.8, 10], [-5.8, 26], [-5.0, 30], [-3.6, 31], [3.6, 31], [5.0, 30], [5.8, 26], [5.8, 10]], FULL);
  // борта колодца: пустые коробки
  const wing = (z0, z1, p, open) => { for (const s of [-1, 1]) { for (const [y0, y1, m, o] of [[-4, -0.45, hullRed, 0], [-0.45, 0.0, wl, 0.02], [0.0, 3, hullTop, 0]]) { const e = H.add(new THREE.BoxGeometry(0.16, y1 - y0, z1 - z0), m, p, s * (5.72 + o), (y0 + y1) / 2, (z0 + z1) / 2); }
    H.add(new THREE.BoxGeometry(0.16, 7, z1 - z0), inner, p, s * 3.74, -0.5, (z0 + z1) / 2); H.add(new THREE.BoxGeometry(2.14, 0.16, z1 - z0), deckM, p, s * 4.73, 3, (z0 + z1) / 2); H.add(new THREE.BoxGeometry(2.14, 0.16, z1 - z0), hullRed, p, s * 4.73, -4, (z0 + z1) / 2); for (const y of [-1.7, 0.65]) H.add(new THREE.BoxGeometry(2, 0.1, z1 - z0), inner, p, s * 4.73, y, (z0 + z1) / 2); H.add(new THREE.BoxGeometry(2, 7, 0.1), inner, p, s * 4.73, -0.5, z0 + 0.1);
    for (let z = z0 + 1.8; z < z1 - 0.4; z += 2.1) for (const x of [3.95, 5.5]) H.add(new THREE.BoxGeometry(0.14, 6.8, 0.12), inner, p, s * x, -0.5, z); } };
  wing(-10, ZC, SH); wing(ZC, 10, FULL);
  { const w = 2.14, S = new THREE.Shape([[-w / 2, -4.08], [w / 2, -4.08], [w / 2, 3.08], [-w / 2, 3.08]].map((a) => new THREE.Vector2(...a))); for (const [a, b] of [[-3.85, -1.78], [-1.62, 0.57], [0.73, 2.85]]) S.holes.push(new THREE.Path([[-w / 2 + 0.18, a], [-w / 2 + 0.18, b], [w / 2 - 0.18, b], [w / 2 - 0.18, a]].map((q) => new THREE.Vector2(...q)))); const g = new THREE.ExtrudeGeometry(S, {depth: 0.06, bevelEnabled: false}); for (const s of [-1, 1]) H.add(g, M.cut, CUTG, s * 4.73, 0, ZC); }
  // створки
  const gate = (z0, z1, p) => { const g = H.grp(p), L = z1 - z0, c = (z0 + z1) / 2; H.add(new THREE.BoxGeometry(7.3, 0.8, L), yel, g, 0, -3.5, c); for (let i = 0; i < 5; i++) H.add(new THREE.BoxGeometry(7.32, 0.12, 0.3), dkM, g, 0, -3.13, z0 + (i + 0.5) * L / 5); for (let i = 0; i < 4; i++) H.add(new THREE.BoxGeometry(0.35, 0.1, L * 0.98), dkM, g, -2.7 + i * 1.8, -3.93, c); return g; };
  const gA = gate(-9.9, ZC, SH), gB = gate(ZC + 0.02, 9.9, FULL); const gCut = H.grp(gA); { const S = new THREE.Shape([[-3.65, -3.9], [3.65, -3.9], [3.65, -3.1], [-3.65, -3.1]].map((a) => new THREE.Vector2(...a))); for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.16; S.holes.push(new THREE.Path([[x, -3.74], [x, -3.26], [x + 0.98, -3.26], [x + 0.98, -3.74]].map((a) => new THREE.Vector2(...a)))); } H.add(new THREE.ExtrudeGeometry(S, {depth: 0.05, bevelEnabled: false}), M.cut2, gCut, 0, 0, ZC); }
  // палуба: надстройка, вышка, башни, краны
  const house = (p) => { B(9, 2.4, 6, wht, p, 0, 4.2, -21); B(7.8, 2.0, 5, wht, p, 0, 6.3, -20.8); B(8.6, 1.5, 3.4, wht, p, 0, 8.0, -21.2); B(8.7, 0.62, 3.5, dkM, p, 0, 8.15, -21.2); H.rod(0.16, 5, 'steel', p, 0, 11, -21); H.rod(0.07, 3, 'steel', p, 0, 12, -21, 'x'); for (let i = 0; i < 7; i++) for (const y of [4.4, 6.5]) for (const s of [-1, 1]) H.add(new THREE.BoxGeometry(0.06, 0.45, 0.45), dkM, p, s * (y > 5 ? 3.93 : 4.53), y, -23.2 + i * 0.75); for (let i = 0; i < 7; i++) for (const y of [4.4, 6.5]) H.add(new THREE.BoxGeometry(0.5, 0.45, 0.06), dkM, p, -3 + i, y, y > 5 ? -18.27 : -17.97); };
  house(SH);
  for (const s of [-1, 1]) { H.rod(0.5, 2.6, yel, SH, s * 3.6, 4.4, -14.6); H.rod(0.2, 9, yel, SH, s * 3.4, 7.8, -11.6, 'y').rotation.x = 0.95; }
  const lattice = (p, x, y0, z, w0, w1, h, n, m, r = 0.13) => { const g = [], add = (a, b, rr) => { const d = V(b).sub(V(a)), c = new THREE.CylinderGeometry(rr, rr, d.length(), 7); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), d.clone().normalize())); c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); g.push(c); };
    const at = (i, k) => { const u = i / n, w = lerp(w0, w1, u) / 2, a = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return [x + a[0] * w, y0 + h * u, z + a[1] * w]; }; for (let k = 0; k < 4; k++) add(at(0, k), at(n, k), r * 1.5); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { add(at(i + 1, k), at(i + 1, k + 1), r); add(at(i, k), at(i + 1, k + 1), r * 0.7); add(at(i, k + 1), at(i + 1, k), r * 0.7); } return H.add(mergeGeometries(g), m, p); };
  const derM = pbr('#e8e3d6', 0.3, 0.4);
  for (const z of [-2.4, 2.1]) B(10.6, 0.7, 0.6, dkM, SH, 0, 3.45, z); B(5.4, 0.3, 5, yel, SH, 0, 3.95, -0.1); lattice(SH, 0, 4.1, -0.1, 4.6, 1.5, 17, 6, derM); B(1.9, 0.5, 1.9, yel, SH, 0, 21.3, -0.1); lattice(SH, 0, 3, -12.4, 2.6, 2.6, 14, 6, hullRed, 0.11); lattice(FULL, 0, 3, 12.4, 2.6, 2.6, 14, 6, hullRed, 0.11);
  const rackM = pbr('#b9c2ca', 0.75, 0.35); { const g = []; for (let i = 0; i < 26; i++) g.push(new THREE.CylinderGeometry(0.2, 0.2, 6.1, 10).rotateX(Math.PI / 2).translate(-4.4 + (i % 13) * 0.42 + (i > 12 ? 0.21 : 0), 3.3 + (i > 12 ? 0.36 : 0), 19.2)); H.add(mergeGeometries(g), rackM, FULL, 2, 0, 0); }
  H.rod(4.4, 0.35, deckM, FULL, 0, 4.4, 27, 'y', {seg: 32}); H.ring(3.1, 0.14, wl, FULL, 0, 4.6, 27); for (const s of [-1, 1]) { B(1.4, 1.2, 4.6, wht, FULL, s * 4.4, 3.7, 14.5); H.rod(0.22, 7, yel, FULL, s * 4.2, 6.5, 22.5, 'y').rotation.x = -0.6; }
  { const L = []; for (const s of [-1, 1]) for (let z = -16; z < 26; z += 1.6) if (z < ZC - 0.3) L.push([s * 5.6, 3.55, z]); const i = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1, 6), wl, L.length), d = new THREE.Object3D(); L.forEach((a, k) => { d.position.set(...a); d.updateMatrix(); i.setMatrixAt(k, d.matrix); }); SH.add(i); for (const s of [-1, 1]) H.rod(0.045, 18.4, wl, SH, s * 5.6, 4.05, -6.7, 'z'); }
  // вода в колодце
  const pw = H.water(7.3, 12.5, O, 0, 0, -3.7, {color: '#2a8fb0', f: 1.0, a: 0.05}); pw.material.customProgramCacheKey = () => 'klp';
  const pfM = bm('#3fa9c4', {transparent: true, opacity: 0.6, depthWrite: false}), pf = H.add(new THREE.PlaneGeometry(7.32, 1).translate(0, 0.5, 0), pfM, O, 0, -3.1, ZC - 0.05, {cast: false, recv: false}); pf.renderOrder = 4; pf.userData.noLine = true; const pl = H.add(new THREE.PlaneGeometry(7.32, 0.1), foamM, O, 0, 0, ZC - 0.02, {cast: false}); pl.renderOrder = 5; pl.userData.noLine = true;
  const NS = 320, spl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), pbr('#eef9fd', 0, 0.3), NS), D3 = new THREE.Object3D(); spl.frustumCulled = false; O.add(spl); const NB = 160, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), bm('#e6fbff', {transparent: true, opacity: 0.7, depthWrite: false}), NB); bub.frustumCulled = false; bub.userData.noLine = true; O.add(bub);
  const setI = (im, i, x, y, z, s) => { D3.position.set(x, y, z); D3.rotation.set(0, 0, 0); D3.scale.setScalar(Math.max(1e-4, s)); D3.updateMatrix(); im.setMatrixAt(i, D3.matrix); };
  // каток-мерка
  const rinkG = H.grp(O, 14.2, 0.35, 0); { const c = document.createElement('canvas'); c.width = 512; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#f4fafc'; g.fillRect(0, 0, 512, 1200); g.fillStyle = '#c8372b'; g.fillRect(0, 590, 512, 20); g.fillRect(0, 80, 512, 7); g.fillRect(0, 1113, 512, 7); g.fillStyle = '#2f6fb0'; g.fillRect(0, 395, 512, 20); g.fillRect(0, 785, 512, 20); g.lineWidth = 8; g.strokeStyle = '#2f6fb0'; g.beginPath(); g.arc(256, 600, 80, 0, 7); g.stroke(); g.strokeStyle = '#c8372b'; for (const [x, y] of [[130, 220], [382, 220], [130, 980], [382, 980]]) { g.beginPath(); g.arc(x, y, 76, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#c8372b'; g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    B(8.9, 0.6, 20.6, wht, rinkG, 0, 0, 0, 0.1); H.add(new THREE.PlaneGeometry(8.5, 20.2), new THREE.MeshPhysicalMaterial({map: t, roughness: 0.2, clearcoat: 1}), rinkG, 0, 0.42, 0, {rot: [-Math.PI / 2, 0, 0], cast: false}); for (const s of [-1, 1]) { H.add(new THREE.BoxGeometry(0.16, 0.8, 20.6), M.glass, rinkG, s * 4.4, 0.75, 0); H.add(new THREE.BoxGeometry(8.9, 0.8, 0.16), M.glass, rinkG, 0, 0.75, s * 10.25); H.add(new THREE.BoxGeometry(0.2, 0.16, 20.6), yel, rinkG, s * 4.4, 0.45, 0); H.add(new THREE.BoxGeometry(8.9, 0.16, 0.2), yel, rinkG, 0, 0.45, s * 10.25); for (const x of [-0.6, 0.6]) H.rod(0.05, 0.75, M.red, rinkG, x, 0.8, s * 8.8); H.rod(0.05, 1.25, M.red, rinkG, 0, 1.16, s * 8.8, 'x'); } }
  // буксир
  const TUG = H.grp(O); { const g = TUG, hp = [[2.1, 7], [2.2, 0], [1.9, -4], [0.9, -7], [0, -7.9], [-0.9, -7], [-1.9, -4], [-2.2, 0], [-2.1, 7]]; const ex = (y0, y1, m, k) => { const s = new THREE.Shape(hp.map(([x, z]) => new THREE.Vector2(x * k, -z))), q = new THREE.ExtrudeGeometry(s, {depth: y1 - y0, bevelEnabled: false}); q.rotateX(-Math.PI / 2); H.add(q, m, g, 0, y0, 0); }; ex(-1.6, 0.1, hullRed, 0.94); ex(0.1, 1.5, pbr('#454d54', 0.35, 0.5), 1); ex(1.5, 1.7, deckM, 0.96);
    B(3, 1.5, 5.4, wht, g, 0, 2.4, -1.2); B(2.6, 1.2, 3.2, wht, g, 0, 3.7, -2); B(2.66, 0.42, 3.26, dkM, g, 0, 3.85, -2, 0.02); H.rod(0.62, 2.0, wht, g, 0, 4.2, 1.1); H.rod(0.64, 0.6, M.red, g, 0, 4.7, 1.1); lattice(g, 0, 4.3, -2.4, 0.7, 0.25, 4.4, 4, derM, 0.05); H.rod(0.05, 2.2, 'steel', g, 0, 7.4, -2.4, 'x'); H.add(new THREE.SphereGeometry(0.5, 16, 10, 0, 6.3, 0, 1.5), wht, g, 0, 5.9, -2.0); H.rod(0.5, 1.6, dkM, g, 0, 2.2, 4, 'x'); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) H.ring(0.36, 0.13, 'rubber', g, s * 2.22, 0.9, -3 + i * 2.1, 'x', {seg: 18, ts: 8}); }
  // ── труба со звеньями по 18 м
  const pipeA = H.rod(0.2, 1, 'steel', O, 0, 0, 0, 'y', {seg: 20}), NJ = 30, joints = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.55, 18), yel, NJ); joints.frustumCulled = false; O.add(joints);
  // ── клешня: хребет, четыре пары захватов
  const CLW = H.grp(O), spM = pbr('#d08a22', 0.4, 0.4, {bump: 'brush', bk: 0.1}), fM = pbr('#9aa5ae', 0.85, 0.3, {bump: 'brush', bk: 0.12});
  const PZ = [-6.9, -4.9, -0.4, 3.9], fingers = [];
  const arc = (a0, a1, r0, r1, n = 14) => { const p = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); p.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n), w = (r1 - r0) * (1 - 0.55 * i / n); p.push([Math.cos(a) * (r1 - w), Math.sin(a) * (r1 - w)]); } return p; };
  const mkClaw = (p, z0, z1, pz, list) => { for (const s of [-1, 1]) B(0.5, 0.95, z1 - z0, spM, p, s * 1.3, 0, (z0 + z1) / 2, 0.06); for (let z = z0 + 0.5; z < z1; z += 1.72) B(2.4, 0.45, 0.32, spM, p, 0, 0, z, 0.04); for (const z of pz) B(3.9, 0.6, 0.95, dkM, p, 0, 0.1, z, 0.08);
    pz.forEach((z, i) => { for (const s of [-1, 1]) { const g = H.grp(p, s * 1.85, -0.1, z); H.rod(0.34, 1.05, 'steel', g, 0, 0, 0, 'z'); const mk = (a0, a1, r0, r1, gg) => { const pts = arc(a0, a1, r0, r1).map(([x, y]) => [s * (x - 1.85), y - 2.5]); H.plate(s > 0 ? [...pts].reverse() : pts, 0.42, fM, gg, 0, 0, -0.21, {b: 0.05}); }; const root = H.grp(g), tip = H.grp(g); mk(0.98, -0.12, 1.62, 2.26, root); mk(-0.12, -1.32, 1.62, 2.12, tip); H.rod(0.13, 1.5, 'chrome', g, s * 0.62, -0.75, 0).rotation.z = s * 0.35; list?.push({g, root, tip, s, i}); } }); };
  mkClaw(CLW, -9, 6.6, PZ, fingers); for (const [x, z] of [[-1.2, -7.5], [1.2, -7.5], [-1.2, 5.2], [1.2, 5.2]]) H.hose([[x, 0.4, z], [x * 0.2, 4.2, z * 0.04]], 0.1, 'steel', CLW, {n: 2, rs: 8}); B(1.3, 0.9, 1.3, yel, CLW, 0, 4.3, 0, 0.1);
  const lampM = new THREE.MeshBasicMaterial({color: '#fff4d2'}), lampL = [[-1.9, 0.75, -8.6], [1.9, 0.75, -8.6], [1.9, 0.75, 1.8], [-1.9, 0.75, 1.8], [1.9, 0.75, 6.2]].map((a) => { H.rod(0.3, 0.4, dkM, CLW, a[0], a[1] - 0.15, a[2]); const e = H.add(new THREE.SphereGeometry(0.26, 14, 10), lampM, CLW, a[0], a[1] + 0.1, a[2], {cast: false}); e.userData.noLine = true; return e; });
  // ── подлодка: нос (12 м), часть, которая упадёт (30 м), корма отдельно на дне
  const subM = pbr('#4c5a55', 0.35, 0.6, {bump: 'cast', bk: 0.5}), subR = pbr('#6e4234', 0.2, 0.75, {bump: 'cast', bk: 0.5}), subI = pbr('#1b2226', 0.2, 0.8, {side: 2});
  const jag = (p, z, dir, seed) => { const s = new THREE.Shape(), h = new THREE.Path(), n = 30; for (let i = 0; i <= n; i++) { const a = i / n * 6.2832; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.41, Math.sin(a) * 1.41); h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.18, Math.sin(a) * 1.18); } s.holes.push(h); H.add(new THREE.ShapeGeometry(s, 1), M.cut, p, 0, 0, z + dir * 0.015); H.add(new THREE.CircleGeometry(1.2, 28), subI, p, 0, 0, z - dir * 0.9); const L = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, l = 0.25 + hs(i, seed) * 0.8; L.push(new THREE.ConeGeometry(0.24, l, 4).rotateX(dir * Math.PI / 2).translate(Math.cos(a) * 1.3, Math.sin(a) * 1.3, z + dir * l / 2)); } H.add(mergeGeometries(L), subM, p); for (const x of [-0.5, 0.45]) B(0.7, 0.9, 0.5, 'iron', p, x, -0.3, z - dir * 0.55); };
  const subPart = (p, pts, low = true) => { H.turned(pts.map(([z, r]) => [r, z]), subM, p, 0, 0, 0, {rot: [Math.PI / 2, 0, 0], seg: 40}); };
  const SUBF = H.grp(O), SUBR = H.grp(O), SUBT = H.grp(O, -15, BED + 1.1, 13); SUBT.rotation.set(0.05, -0.9, 0.5);
  subPart(SUBF, [[-8.05, 0], [-7.9, 0.5], [-7.4, 0.95], [-6.4, 1.3], [-5.2, 1.4], [-4.25, 1.41]]); jag(SUBF, -4.25, 1, 5); for (const [x, y] of [[-0.45, 0.35], [0.45, 0.35], [-0.45, -0.1], [0.45, -0.1], [-0.45, -0.55], [0.45, -0.55]]) H.rod(0.19, 0.5, subI, SUBF, x, y, -7.62 - 0.1 * (0.6 - Math.abs(y)), 'z'); B(3.6, 0.1, 0.8, subM, SUBF, 0, 0.35, -6.3, 0.03); B(0.9, 0.16, 3.4, subR, SUBF, 0, 1.38, -5.9, 0.04);
  subPart(SUBR, [[-4.2, 1.41], [0, 1.42], [5.8, 1.4]]); jag(SUBR, -4.2, -1, 9); jag(SUBR, 5.8, 1, 13); B(1.0, 0.2, 9.4, subR, SUBR, 0, 1.4, 0.8, 0.04);
  subPart(SUBT, [[0, 1.4], [5, 1.3], [8, 0.8], [9.6, 0.25], [9.8, 0]]); jag(SUBT, 0, -1, 21); B(3.4, 0.12, 0.9, subM, SUBT, 0, 0, 8.7, 0.03); B(0.12, 2.6, 0.9, subM, SUBT, 0, 0, 8.7, 0.03); for (let i = 0; i < 4; i++) B(0.3, 0.7, 0.08, 'brass', SUBT, 0, 0, 9.9, 0.02).rotation.z = i * 0.785;
  { const s = [[-1.6, 0], [2.5, 0], [2.3, 1.5], [1.9, 1.65], [-1.2, 1.65], [-1.6, 1.2]]; const e = H.plate(s.map(([z, y]) => [-z, y]).reverse(), 0.62, subM, SUBR, 0.3, 1.35, 0, {b: 0.1}); e.rotation.y = Math.PI / 2; e.position.x = -0.31; e.scale.set(1, 1, 1); } // рубка: стоит между балками хребта, прижата набок
  // ── дно
  const FL = H.grp(O), hf = (x, z) => 0.9 * (vnoise(x * 0.09, 2, z * 0.09) - 0.5) * cl((Math.hypot(x, z) - 6) / 14) * 2.4 + 0.12 * vnoise(x * 0.6, 4, z * 0.6); const flM = pbr('#a3917a', 0, 0.95, {flatShading: true}); { const g = new THREE.PlaneGeometry(420, 420, 150, 150).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = (u) => u * (0.25 + 0.75 * Math.abs(u) / 210); const x = f(p.getX(i)), z = f(p.getZ(i)); p.setXYZ(i, x, BED + hf(x, z), z); } g.computeVertexNormals(); H.add(g, flM, FL); }
  const ND = 1500, nodM = pbr('#3a3230', 0.35, 0.55, {flatShading: true}), nod = new THREE.InstancedMesh(blob(1, 4, 0.22, 1.6, 1.25, 0.72, 1, 2), nodM, ND), NP = []; for (let i = 0; i < ND; i++) { const R = 3 + 42 * Math.pow(hs(i, 1), 0.7), a = hs(i, 2) * 6.283; NP.push([i < 420 ? (hs(i, 5) - 0.5) * 9 : Math.cos(a) * R, i < 420 ? (hs(i, 6) - 0.5) * 40 : Math.sin(a) * R, 0.13 + 0.2 * hs(i, 3) ** 2, hs(i, 4) * 6]); } nod.frustumCulled = false; nod.receiveShadow = true; FL.add(nod);
  const siltM = [0, 1, 2, 3, 4].map((i) => H.vapor(O, [-3.4, 3.2, 0.5, -2.5, 3.6][i], BED - 0.6, [-5, -2, 5, 3, 6][i], {s: 3.0, n: 7, color: '#b7a285', op: 0.5, v: 0.22}));
  // сборщик камней (наши дни)
  const COL = H.grp(O), hoseM = pbr('#e9e4d8', 0.1, 0.4, {transparent: true, opacity: 0.45, side: 2}), org = pbr('#e2701f', 0.25, 0.34, {phys: 1, clearcoat: 0.7, clearcoatRoughness: 0.2}); { const g = COL; for (const s of [-1, 1]) { const t = [[-2.2, 0.15], [-2.45, 0.6], [-2.1, 1.05], [2.1, 1.05], [2.45, 0.6], [2.2, 0.15]]; const e = H.plate(t, 0.7, 'rubber', g, s * 1.35 - 0.35, 0, 0, {b: 0.06}); e.rotation.y = Math.PI / 2; for (let i = 0; i < 4; i++) H.rod(0.3, 0.8, 'steel', g, s * 1.35, 0.58, -1.6 + i * 1.07, 'x'); }
    B(2.6, 0.9, 4.2, org, g, 0, 1.55, 0, 0.12); B(2.0, 0.8, 2.0, wht, g, 0, 2.35, 0.7, 0.12); B(3.7, 0.55, 1.1, yel, g, 0, 0.5, -3.1, 0.1); for (let i = 0; i < 9; i++) H.rod(0.08, 0.6, 'steel', g, -1.6 + i * 0.4, 0.22, -3.6).rotation.x = 0.5; for (const s of [-1, 1]) { B(0.3, 0.3, 1.8, dkM, g, s * 1.0, 1.0, -2.3, 0.05); const e = H.add(new THREE.SphereGeometry(0.22, 14, 10), lampM, g, s * 1.05, 2.1, -2.1, {cast: false}); e.userData.noLine = true; } H.rod(0.45, 0.7, 'steel', g, 0, 2.6, -1.0); }
  const HP = [[0, 2.9, -1.0], [0.1, 6, -0.4], [0.9, 10, 1.4], [0.4, 16, 1.2], [0, 26, 0], [0, 40, 0]]; H.hose(HP, 0.34, hoseM, COL, {n: 90}); const nodFlow = H.flow([[0, 0.5, -3.0], [0, 1.6, -2.0], ...HP], 46, 0.17, '#4a3d36', COL, {}); for (let i = 0; i < 9; i++) { const c = new THREE.CatmullRomCurve3(HP.map(V)), q = c.getPointAt(0.1 + i * 0.1); H.ring(0.36, 0.07, yel, COL, q.x, q.y, q.z); }
  // стеклянная труба наших дней под кораблём
  const RIS = H.grp(O); H.rod(0.42, 60, hoseM, RIS, 0, -27, 0); const risF = H.flow([[0, -56, 0], [0, -20, 0], [0, 3, 0]], 60, 0.19, '#4a3d36', RIS, {}); for (let i = 0; i < 10; i++) H.rod(0.52, 0.4, yel, RIS, 0, 0.6 - i * 6, 0);
  // кусок в колодце
  const DOCK = H.grp(O); mkClaw(DOCK, -8, 2.2, [-3.2, -1.2], null); { const f = H.grp(DOCK, 0, -2.5, 3.9); f.add(...SUBF.clone().children); }
  // свет в глубине
  const key = new THREE.PointLight('#fff0cc', 0, 60, 1.1), key2 = new THREE.PointLight('#9fd8ff', 0, 60, 1.1); O.add(key, key2);

  // ════ стол с газетой
  for (let i = 0; i < 9; i++) B(34, 0.6, 2.9, 'wood', TB, 0, -0.3, -11 + i * 2.95, 0.06);
  { const c = document.createElement('canvas'); c.width = 1200; c.height = 1500; const g = c.getContext('2d'), r = rnd(5); g.fillStyle = '#e9e1cb'; g.fillRect(0, 0, 1200, 1500); g.fillStyle = '#26211c'; g.textAlign = 'center'; g.font = '700 74px "PT Serif", Georgia, serif'; g.fillText('МОРСКИЕ НОВОСТИ', 600, 110); g.fillRect(60, 140, 1080, 6); g.fillRect(60, 152, 1080, 2); g.font = '900 150px "PT Serif", Georgia, serif'; g.fillText('КАМНИ', 600, 310); g.fillText('СО ДНА', 600, 460); g.fillRect(60, 500, 1080, 3);
    const gy = 530; const q = g.createLinearGradient(0, gy, 0, gy + 480); q.addColorStop(0, '#cfc7b2'); q.addColorStop(0.55, '#b5ad99'); q.addColorStop(0.56, '#6d685c'); q.addColorStop(1, '#3f3c35'); g.fillStyle = q; g.fillRect(60, gy, 1080, 480); g.fillStyle = '#2a2723'; g.beginPath(); g.moveTo(180, 740); g.lineTo(1050, 740); g.lineTo(980, 830); g.lineTo(250, 830); g.fill(); g.fillStyle = '#e4dcc6'; g.fillRect(820, 670, 130, 70); g.fillRect(845, 630, 80, 40); g.strokeStyle = '#2a2723'; g.lineWidth = 9; g.beginPath(); g.moveTo(520, 740); g.lineTo(590, 560); g.lineTo(660, 740); g.moveTo(545, 680); g.lineTo(635, 680); g.moveTo(565, 625); g.lineTo(615, 625); g.moveTo(400, 740); g.lineTo(400, 610); g.moveTo(750, 740); g.lineTo(750, 610); g.stroke();
    g.fillStyle = '#5a5348'; for (let k = 0; k < 3; k++) for (let i = 0; i < 17; i++) g.fillRect(70 + k * 365, 1050 + i * 25, 300 - (i % 5 === 4 ? 120 : r() * 30), 9); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const e = H.grp(TB, -1.4, 0.03, -0.6); e.rotation.y = 0.16; for (let i = 0; i < 3; i++) B(8.1, 0.05, 10.1, pbr('#ddd4bd', 0, 0.95), e, i * 0.07, 0.03 + i * 0.055, i * 0.05, 0.01); H.add(new THREE.PlaneGeometry(8, 10), new THREE.MeshStandardMaterial({map: t, roughness: 0.95}), e, 0.14, 0.24, 0.1, {rot: [-Math.PI / 2, 0, 0], cast: false}); }
  const st = (x, z, s, i) => { const e = H.add(blob(s, 30 + i, 0.2, 2.2, 1.2, 0.8, 1, 4), pbr('#4a3e39', 0.45, 0.5, {bump: 'cast', bk: 0.8}), TB, x, 0.72 * s, z); return e; }; [[3.9, -1.2, 1.0], [5.6, 0.4, 0.8], [2.3, 5.4, 0.7], [5.3, 4.9, 1.0], [0.6, 5.9, 0.5], [6.4, 2.6, 0.55], [-4.6, 5.8, 0.8], [6.6, -2.8, 0.75], [3.7, 7.1, 0.75], [-1.8, 7.4, 0.9]].forEach((a, i) => st(...a, i));
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#2e2623'; g.fillRect(0, 0, 512, 512); for (let i = 22; i > 0; i--) { g.fillStyle = ['#6b5446', '#2f2725', '#a98d72', '#4b3d37', '#8c97a0'][i % 5]; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * 6.2832, R = i * 11.2 * (1 + 0.07 * Math.sin(a * 3 + i * 0.2) + 0.04 * Math.sin(a * 7 + i)); g.lineTo(256 + Math.cos(a) * R, 256 + Math.sin(a) * R); } g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const e = H.grp(TB, 3.4, 1.35, 3.0); e.rotation.set(-0.5, 0.35, 0); H.add(new THREE.SphereGeometry(1.45, 40, 20, 0, 6.2832, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2 + Math.PI), pbr('#4a3e39', 0.45, 0.55, {bump: 'cast', bk: 0.8, side: 2}), e); H.add(new THREE.CircleGeometry(1.45, 48), new THREE.MeshPhysicalMaterial({map: t, roughness: 0.25, metalness: 0.35, clearcoat: 0.6}), e, 0, 0, 0.01); }
  { const g = H.grp(TB, -5.9, 0, 3.4); H.turned([[0, 0.05], [1.0, 0.05], [1.05, 0.15], [1.05, 1.9], [0.95, 1.9], [0.93, 0.3], [0, 0.25]], 'white', g); H.rod(0.92, 0.1, pbr('#3b2415', 0, 0.2), g, 0, 1.55, 0); H.ring(0.55, 0.13, 'white', g, 1.3, 1.0, 0, 'z'); }
  // ════ вечернее море: венок
  const sea2 = H.water(1800, 1500, VK, 0, 0, -600, {color: '#2b5f86', f: 0.7, a: 0.05}); const WR = H.grp(VK, 0, 0.12, 0); { const L = [], F = []; for (let i = 0; i < 150; i++) { const a = i * 2.39996, R = 1.75 + 0.42 * (hs(i, 1) - 0.5) * 2, y = 0.18 + 0.42 * hs(i, 2); L.push(new THREE.ConeGeometry(0.12, 0.85, 5).rotateX(1.2 + hs(i, 3)).rotateY(a + hs(i, 4) * 3).translate(Math.cos(a) * R, y, Math.sin(a) * R)); } H.ring(1.75, 0.36, pbr('#2f5138', 0, 0.9), WR, 0, 0.12, 0); H.add(mergeGeometries(L), pbr('#3d6b45', 0, 0.85, {flatShading: true}), WR); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.3; for (let k = 0; k < 14; k++) { const b = k * 2.4, r = 0.045 * Math.sqrt(k) * 1.7; F.push(new THREE.SphereGeometry(0.13, 8, 6).scale(1, 0.55, 1).translate(Math.cos(a) * 1.75 + Math.cos(b) * r, 0.66 + 0.12 * (1 - k / 14), Math.sin(a) * 1.75 + Math.sin(b) * r)); } } H.add(mergeGeometries(F), pbr('#c5342b', 0, 0.6), WR); H.hose([[0.5, 0.35, 1.8], [0.9, 0.2, 2.7], [0.6, 0.08, 3.6], [1.1, 0.05, 4.4]], 0.1, wl, WR, {n: 30}).scale.y = 0.5; H.hose([[-0.1, 0.35, 1.9], [-0.5, 0.2, 2.8], [-0.2, 0.08, 3.7], [-0.8, 0.05, 4.3]], 0.1, wl, WR, {n: 30}).scale.y = 0.5; }
  const FS = H.grp(VK, -34, 0, -165); { const s = SH.clone(); FS.add(s); FS.rotation.y = 1.15; }
  [[-300, 190, -900, 34, 61], [230, 260, -950, 40, 62], [480, 170, -860, 26, 63], [-560, 230, -820, 30, 64], [30, 330, -1000, 26, 65]].forEach((a) => cloud(sky, ...a));

  const C0 = {top: hullTop.color.clone(), der: derM.color.clone()}, C1 = {top: new THREE.Color('#d9632a')}, fl0 = flM.color.clone(), nd0 = nodM.color.clone();
  let lastCol = null;
  const animate = (q) => {
    const t = q.t, set = q.set ?? 0; O.visible = set === 0; TB.visible = set === 1; VK.visible = set === 2;
    const dk = q.dk ?? 0; for (const l of suns) l.intensity *= 1 - 0.93 * dk; scene.environmentIntensity *= 1 - 0.86 * dk;
    if (set === 2) { sea2.userData.setT(t); WR.position.y = 0.05 + 0.1 * Math.sin(t * 1.1); WR.rotation.set(0.05 * Math.sin(t * 0.9), 0.25 + t * 0.03, 0.05 * Math.cos(t * 1.2)); return; }
    if (set !== 0) return;
    const cutm = (q.cutm ?? 1) > 0.5, mod = (q.mod ?? 0) > 0.5, gt = q.gate ?? 1, lv = q.lvl ?? 1, sk = q.sink ?? 0;
    const bob = 0.07 * Math.sin(t * 0.9) - 0.5 * sk; SH.position.y = bob; SH.rotation.z = 0.007 * Math.sin(t * 0.7 + 1);
    FULL.visible = !cutm; CUTG.visible = cutm; gCut.visible = cutm; gA.position.z = -12.3 * gt; gB.position.z = 7.4 * gt;
    seaF.forEach((e) => { e.visible = !cutm; e.userData.setT(t); }); seaC.forEach((e) => { e.visible = cutm; e.userData.setT(t); }); belly.visible = (q.under ?? 0) > 0.5; if (belly.visible) seaF.concat(seaC).forEach((e) => (e.visible = false));
    const fOn = cutm && (q.face ?? 1) > 0.5; face.visible = fOn; rays.visible = dk < 0.3; edge.forEach((e, i) => (e.position.y = -0.03 + 0.04 * Math.sin(t * 1.3 + i)));
    const L0 = -3.1, L1 = 0.02 + 0.05 * Math.sin(t * 1.3), y = lerp(L0, L1, lv), wet = lv > 0.005; pw.visible = cutm && wet && !belly.visible; pw.position.y = y; pw.userData.setT(t * (1 + 1.4 * (lv < 0.98))); pf.visible = pl.visible = fOn && wet; const yb = gt > 0.02 ? -3.8 : -3.1; pf.position.y = yb; pf.scale.y = Math.max(0.01, y - yb); pl.position.y = y - 0.03;
    // брызги, пока вода поднимается
    const sp = q.spl ?? -1; spl.visible = sp >= 0 && sp < 1; if (spl.visible) { for (let i = 0; i < NS; i++) { const u = (sp * 2.6 - hs(i, 1) * 1.2), T0 = Math.max(0, u) * 1.1, vy = 3.4 + 6.5 * hs(i, 2), Y = lerp(L0, L1, cl(lv - 0.1)) + vy * T0 - 5.2 * T0 * T0, X = (hs(i, 3) - 0.5) * 6.4 + (hs(i, 5) - 0.5) * 1.2 * T0, Z = ZC - 0.4 - hs(i, 4) * 9; setI(spl, i, X, Y, Z, u <= 0 || Y < y - 0.1 || Math.abs(X) > 3.6 ? 0 : 0.05 + 0.08 * hs(i, 6)); } spl.instanceMatrix.needsUpdate = true; }
    const bb = q.bub ?? 0; bub.visible = bb > 0.01; if (bub.visible) { for (let i = 0; i < NB; i++) { const u = (t * (0.28 + 0.2 * hs(i, 2)) + hs(i, 1)) % 1; setI(bub, i, (hs(i, 3) - 0.5) * 6.6, -13 + 12.6 * u, ZC - 0.5 - hs(i, 4) * 9, (0.05 + 0.09 * hs(i, 5)) * Math.sin(Math.PI * u) * bb); } bub.instanceMatrix.needsUpdate = true; }
    rinkG.visible = (q.rink ?? 0) > 0.5; rinkG.position.y = 0.35 + 0.05 * Math.sin(t * 0.8);
    TUG.visible = q.tug !== undefined; if (TUG.visible) { TUG.position.set(q.tug, 0.1 * Math.sin(t * 1.1 + 2), q.tz ?? -6); TUG.rotation.set(0.02 * Math.sin(t), q.tr ?? 0.5, 0.03 * Math.sin(t * 1.2)); }
    // труба
    const s = q.s ?? -30, pOn = (q.pip ?? 0) > 0.5, top = 15; pipeA.visible = joints.visible = pOn; if (pOn) { const y0 = s + 4.4, L = Math.max(0.2, top - y0); pipeA.scale.y = L; pipeA.position.y = y0 + L / 2; for (let i = 0; i < NJ; i++) { const jy = y0 + 1 + i * 6.1; setI(joints, i, 0, jy, 0, jy < top - 0.3 ? 1 : 0); } joints.instanceMatrix.needsUpdate = true; }
    // клешня и лодка
    const cw = (q.cw ?? 0) > 0.5, cz = q.cl ?? 0, bk = q.brk ?? 0, up = (q.up ?? 0) > 0.5; CLW.visible = cw; CLW.position.set(0, s, 0); CLW.rotation.set(0.012 * Math.sin(t * 1.1) + 0.05 * sm(bk * 4) * Math.exp(-bk * 5) * Math.sin(bk * 60), 0, 0.012 * Math.sin(t * 0.9));
    const fall = 62 * bk * bk; fingers.forEach((f) => { f.g.rotation.z = f.s * 0.62 * (1 - sm(cz)); if (f.i >= 2 && bk > 0) { const d = cl(bk * 1.05 - (f.i === 2 ? 0.04 : 0) - (f.s > 0 ? 0 : 0.02)); f.tip.position.set(f.s * 5 * d, -58 * d * d, (f.i - 2.5) * 3 * d); f.tip.rotation.set(d * 3, 0, -f.s * 4 * d); } else { f.tip.position.set(0, 0, 0); f.tip.rotation.set(0, 0, 0); } });
    const sub = (q.sub ?? 1) > 0.5 && !mod, sy = up ? s : GR, half = (q.half ?? 0) > 0.5; SUBF.visible = sub; SUBR.visible = sub && !half; SUBT.visible = sub; SUBF.position.set(0, sy - 2.5, 0); SUBR.position.set(0.8 * bk, sy - 2.5 - fall, 1.8 * bk); SUBR.rotation.set(0.75 * bk, 0.1 * bk, 0.35 * bk);
    if (up) { SUBF.rotation.copy(CLW.rotation); if (bk === 0) SUBR.rotation.copy(CLW.rotation); } else SUBF.rotation.set(0, 0, 0);
    // дно и камни
    const fs = q.fs ?? 1; flM.color.copy(fl0).multiplyScalar(fs); nodM.color.copy(nd0).multiplyScalar(fs); const cy = mod ? q.col ?? 0 : 999; if (lastCol !== cy) { lastCol = cy; for (let i = 0; i < ND; i++) { const [x, z, r, a] = NP[i], sub0 = !mod && Math.abs(x) < 2.6 && z > -10 && z < 8, eat = mod && Math.abs(x) < 1.95 ? cl((cy - 3.2 - z) / -0.35) : 0; D3.position.set(x, BED + hf(x, z) + r * 0.45, z); D3.rotation.set(0, a, 0); D3.scale.setScalar(Math.max(1e-4, sub0 ? 0 : r * (1 - eat))); D3.updateMatrix(); nod.setMatrixAt(i, D3.matrix); } nod.instanceMatrix.needsUpdate = true; }
    COL.visible = mod && q.col !== undefined; if (COL.visible) { COL.position.set(0, BED + 0.05, cy); nodFlow(t * 0.12, 1); } RIS.visible = (q.ris ?? 0) > 0.5; if (RIS.visible) risF(t * 0.1, 1);
    const sl = q.silt ?? 0; siltM.forEach((f, i) => f(t + i * 0.7, sl));
    snow.visible = (q.sn ?? 1) > 0.5; snow.position.y = -((t * 0.12) % 1);
    DOCK.visible = q.dock !== undefined; if (DOCK.visible) DOCK.position.set(0, lerp(-13, 0.9, q.dock) + bob * 0.5, -1.2);
    const lm = q.lm ?? 0, ly = COL.visible ? BED + 6 : s + 1.6, lz = COL.visible ? cy : 0; key.position.set(6.5, ly + 1.5, lz + 7); key2.position.set(-6, ly - 1, lz - 9); key.intensity = 34 * lm; key2.intensity = 20 * lm; lampM.color.set('#fff4d2').multiplyScalar(0.7 + 1.6 * lm);
    hullTop.color.copy(mod ? C1.top : C0.top);
  };
  return {animate, wins: [], lamps: []};
}
