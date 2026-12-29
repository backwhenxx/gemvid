// @ts-nocheck
// Мир «Поезд порвался пополам» (29.12, «Сплав 2»): путь на склоне, паровоз и пять товарных вагонов, под каждым — труба, бак, цилиндр и колодки.
// Масштаб: 1 ед. ≈ 0,55 м. Путь идёт вдоль x и поднимается вправо (уклон SL). Локальные координаты поезда — вдоль рельсов, y=0 — головка рельса.
// q: s — куда смотрит камера (fol) и где поезд по умолчанию; f — передняя часть (паровоз + 2 вагона), b — хвост (3 вагона, первый из них — «герой»)
//  cl 0..1 колодки прижаты (clF — у передней части), pa 0..1 воздух в трубе, pl 0..1 труба выросла от паровоза к хвосту, br 0..1 шланги разошлись (качаются), jet 0..1 воздух бьёт из шланга
//  sys 0..1 бак с клапаном встал на место, tk 0..1 запас в баке, open 0..1 разрез цилиндра и бака, fin/fcyl/ftank/fout 0..1 бусины: в трубу / в цилиндр / в бак / из бака в цилиндр
//  sp 0..1 искры, hw 0..1 ручные колёса на крышах, solo 1 — на пути один вагон, shoe 0..1 башмак ложится на рельс, lamp 0..1 фонарь
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';
import {makeHero, pbr} from '../hero';

export const LOOK = 2, NEAR = 1, FAR = 1100, FOG = [120, 560], SHADOW = 24, SUNAT = [0, 0, 0], SKYR = 1000, SKYFOLLOW = 1;
const SL = 0.055, AN = Math.atan(SL), WR = 0.95, PITCH = 17.6, BX = 5.2, WB = 1.35, GZ = 1.45; // уклон, радиус колеса, шаг вагонов, тележка, колея
const loc = (x, y = 0, z = 0) => [x * Math.cos(AN) - y * Math.sin(AN), x * Math.sin(AN) + y * Math.cos(AN), z];
export const base = (s) => loc(s);
// точки для подписей относительно героя (@имя)
export const FT = {shoeB: loc(2.75, 1.0, 1.7), pipe: loc(-5.5, 2.25, 2.45), tank: loc(-2.0, 2.0, 2.2), cyl: loc(1.0, 1.7, 2.3), hose: loc(8.6, 1.3, 2.45), gap: loc(2.72, 1.5, 1.7), wheel: loc(-6.6, 10.1, 0), skid: loc(-7.9, 0.5, 1.5)};
export const T = {};
const F = (pos, look, fov = 40) => ({pos: loc(...pos), look: loc(...look), fov});
export const FOL = {
  a0: F([19.5, 7.0, 16.5], [8.4, 3.0, 0.6]), a1: F([28, 10.5, 25], [12.5, 2.4, 0]),
  b0: F([30, 13, 34], [0, 1.8, 0]), b1: F([25, 9.5, 28], [-1, 1.8, 0]),
  c0: F([10.4, 3.6, 13.4], [3.9, 1.0, 1.2]), c1: F([8.2, 2.6, 9.2], [3.4, 1.7, 1.2]),
  d0: F([16, 8.6, 25], [0, 4.2, 0]),
  r0: F([-20, 15.6, 7.0], [3, 8.0, -0.6], 44), r1: F([-13, 14.2, 5.0], [9, 7.8, -0.6], 44),
  p0: F([24, 6.5, 26], [6, 2.4, 0]), p1: F([10, 4.8, 21], [1.0, 1.6, 1]),
  m0: F([5.6, 4.2, 16.2], [2.1, 0.75, 1.6]), m1: F([4.4, 3.8, 15.2], [2.0, 0.75, 1.6]),
  h0: F([15.5, 5.2, 15], [7.2, 1.0, 1.4]), h1: F([13.5, 5.0, 16.5], [6.0, 0.9, 1.4]),
  k0: F([5.4, 4.0, 16.4], [1.7, 0.75, 1.6]), k1: F([4.2, 3.7, 15.2], [1.9, 0.75, 1.6]),
  w0: F([116, 19, 36], [48, 4.4, 0]), w1: F([110, 15, 32], [50, 4.4, 0]),
  n0: F([17, 9.5, 25], [-1.5, 4.0, 0]), n1: F([4.6, 4.0, 16.6], [1.0, 0.85, 1.4]),
  g0: F([30, 13, 22], [-6, 3.0, -2]), g1: F([33, 15, 23], [-14, 2.0, -3]),
  s0: F([-13.6, 2.3, 8.0], [-7.4, 0.95, 1.2]), s1: F([-14.6, 3.0, 9.6], [-7.0, 1.4, 1.2]),
  e0: F([-30, 11, 27], [-1, 3.6, 0]), e1: F([-24, 7, 24], [-2.5, 3.2, 0]),
  t0: F([-1.0, 3.9, 13.6], [-1.7, 0.75, 1.6]), q0: F([15, 7.5, 27], [1.5, 2.2, 0]),
  z0: F([26, 9, 30], [6, 3.0, 0]), z1: F([18, 5.6, 15.5], [8.6, 3.0, 0.6]),
  cover: F([17, 5.0, 16], [8.2, 3.4, 0.6]),
};
const V = (a) => new THREE.Vector3(...a);
const hs = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function build(scene, sky) {
  const K = makeKit(scene, {far1: '#a4bccb', far2: '#7fa58a', meadow: '#8fb65c', gravel: '#a39c90', dirt: '#8a6b50', flower: '#f0d25a'}), {cloud, add: kadd, blob} = K, H = makeHero(scene), {M} = H;
  const sun = scene.children.find((c) => c.isDirectionalLight && c.castShadow);
  // слить неподвижные детали группы по материалам: тысячи мелочей → несколько сеток
  const bake = (root) => { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), del = [];
    root.traverse((e) => { if (!e.isMesh || e.isInstancedMesh || e.material.transparent || e.userData.keep) return; const key = e.material.uuid + e.castShadow; if (!by.has(key)) by.set(key, {m: e.material, c: e.castShadow, L: []}); let g = e.geometry.index ? e.geometry.toNonIndexed() : e.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, e.matrixWorld)); by.get(key).L.push(g); del.push(e); });
    del.forEach((e) => e.parent.remove(e)); for (const {m, c, L} of by.values()) { const e = new THREE.Mesh(mergeGeometries(L), m); e.castShadow = c; e.receiveShadow = true; root.add(e); } return root; };

  // ════ СКЛОН: луг, насыпь, лес, городок внизу
  const G = (x, z) => { const a = Math.abs(z), up = z < -9 ? 26 * sm((-z - 9) / 120) * (0.45 + 0.75 * vnoise(x * 0.016, 2, z * 0.02)) + 1.8 * sm((-z - 9) / 16) * vnoise(x * 0.07, 7, z * 0.07) : 0, dn = z > 9 ? -2.6 * sm((z - 9) / 34) + 0.7 * sm((z - 9) / 10) * (vnoise(x * 0.12, 4, z * 0.12) - 0.4) : 0; const xx = Math.max(-330, x); return xx * SL - 1.75 - 0.5 * sm((a - 4) / 3) + up * sm((x + 340) / 90) + dn; };
  { const g = new THREE.PlaneGeometry(1500, 620, 230, 100); g.rotateX(-Math.PI / 2); g.translate(0, 0, -210); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, G(x, z) + (Math.abs(z) > 9 ? 0.35 * vnoise(x * 0.3, 1, z * 0.3) : 0)); } g.computeVertexNormals(); kadd(g, 'meadow', 0, 0, 0, {cast: false}); }
  { const g = new THREE.PlaneGeometry(1500, 60, 120, 14); g.rotateX(-Math.PI / 2); const mt = (h, role, z, k) => { const c = g.clone(), p = c.attributes.position; for (let i = 0; i < p.count; i++) { const u = (30 - p.getZ(i)) / 60; p.setY(i, -34 + ((h * (0.55 + 0.6 * vnoise(p.getX(i) * 0.006 + k, 3, 0)) + 12) * sm(u * 1.3) + 6 * u * vnoise(p.getX(i) * 0.03, k, u * 4)) * (0.05 + 0.95 * sm((p.getX(i) + 745) / 420))); } c.computeVertexNormals(); kadd(c, role, 0, 0, z, {cast: false, recv: false}); }; mt(105, 'far2', -330, 1); mt(165, 'far1', -470, 5); }
  // горы вниз по склону, за городком: конец пути не обрывается в пустоту
  { const g = new THREE.PlaneGeometry(900, 80, 80, 12); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (40 - p.getZ(i)) / 80; p.setY(i, -30 + (75 * sm(u * 1.2) * (0.5 + 0.7 * vnoise(p.getX(i) * 0.011, 8, 0)) + 5 * u * vnoise(p.getX(i) * 0.05, 1, u * 5)) * sm((400 - p.getX(i)) / 420)); } g.computeVertexNormals(); kadd(g, 'far1', -640, 0, 120, {rot: [0, Math.PI / 2, 0], cast: false, recv: false}); }
  const NAT = H.grp(); { const n0 = scene.children.length, r = rnd(17);
    for (let i = 0; i < 74; i++) { const x = -300 + i * 8.4 + r() * 6, z = -17 - r() * r() * 80; K.fir(x, G(x, z) - 0.4, z, 3.0 + r() * 2.4); }
    for (let i = 0; i < 20; i++) { const x = -290 + i * 31 + r() * 14, z = -19 - r() * 22; K.tree(x, G(x, z) - 0.3, z, 4.6 + r() * 1.6, 2.4 + r() * 0.8, 40 + i); }
    for (let i = 0; i < 34; i++) { const x = -300 + i * 18 + r() * 9, z = -11 - r() * 5, s = 0.8 + r() * 1.1; kadd(blob(s, 90 + i, 0.2, 1.6, 1.3, 0.75, 1), i % 2 ? 'leaf' : 'leaf2', x, G(x, z) + 0.35 * s, z); }
    for (let i = 0; i < 130; i++) { const x = -300 + i * 4.7 + r() * 4, z = 7.2 + r() * 13, s = 0.18 + r() * r() * 0.75; kadd(blob(s, 140 + i, 0.3, 1.4, 1.3, 0.75, 1, 0), i % 3 ? 'stone' : 'rock', x, G(x, z) + 0.15 * s, z); }
    for (let i = 0; i < 1500; i++) { const cl = Math.floor(i / 5), x = -240 + cl * 1.35 + 3 * hs(cl, 1) + r() * 1.3, z = 5.6 + 15 * hs(cl, 2) ** 1.3 + r() * 1.2, h = z < 9 ? 0.9 + r() * 1.2 : 0.5 + r() * 0.9; kadd(new THREE.ConeGeometry(0.16 + r() * 0.16, h, 4), i % 4 ? 'leaf' : 'leaf2', x, G(x, z) + h * 0.4, z, {rot: [(r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.5]}); if (i % 6 === 0) kadd(blob(0.2, i, 0.1, 1, 1, 0.7, 1, 0), i % 12 ? 'flower' : 'white', x + 0.4, G(x, z) + h * 0.8, z + 0.2); }
    // городок в долине
    const wall = ['wall', 'clay', 'white'], winM = K.M('glass', {emissive: 1, win: 1, ei: 1.1});
    for (let i = 0; i < 30; i++) { const x = -262 - r() * 74, z = i < 9 ? -10 - i * 5 - r() * 2 : 9 - r() * 92, w = 6 + r() * 3, h = 5 + r() * 4, d = 6 + r() * 2; if (Math.abs(z) < 9) continue; const y = G(x, z); K.box(w, h, d, wall[i % 3], x, y + h / 2 - 0.4, z, {r: 0.05}); const s = new THREE.Shape(); s.moveTo(-d / 2 - 0.5, 0); s.lineTo(d / 2 + 0.5, 0); s.lineTo(0, 3.4); s.closePath(); kadd(new THREE.ExtrudeGeometry(s, {depth: w + 0.8, bevelEnabled: false}), 'roof', x + w / 2 + 0.4, y + h - 0.45, z, {rot: [0, -Math.PI / 2, 0]});
      for (const a of [-1.6, 1.6]) for (let k = 0; k < (h > 7 ? 2 : 1); k++) { kadd(new THREE.BoxGeometry(0.12, 1.7, 1.3), 'glass', x + w / 2 + 0.05, y + 2.4 + k * 3, z + a, {material: winM, cast: false}); kadd(new THREE.BoxGeometry(1.3, 1.7, 0.12), 'glass', x + a, y + 2.4 + k * 3, z + d / 2 + 0.05, {material: winM, cast: false}); } }
    { const x = -286, z = -34, y = G(x, z); K.box(5, 15, 5, 'white', x, y + 7, z); kadd(new THREE.ConeGeometry(4.2, 9, 4), 'roof', x, y + 19, z, {rot: [0, Math.PI / 4, 0]}); }
    scene.children.slice(n0).forEach((c) => NAT.add(c)); bake(NAT); }
  const clouds = [cloud(sky, -210, 190, -700, 28, 51), cloud(sky, 150, 250, -760, 32, 52), cloud(sky, 340, 150, -660, 22, 53), cloud(sky, -480, 200, -700, 22, 54), cloud(sky, 30, 135, -780, 20, 55)];

  // ════ ПУТЬ (всё ниже — вдоль рельсов)
  const R = H.grp(); R.rotation.z = AN; const TR = H.grp(R);
  { const s = new THREE.Shape([[-4.6, -2.3], [4.6, -2.3], [3.1, -0.52], [-3.1, -0.52]].map((a) => new THREE.Vector2(...a))), g = new THREE.ExtrudeGeometry(s, {depth: 900, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-420, 0, 0); H.add(g, pbr('#8f877c', 0, 0.95, {bump: 'conc', bk: 2}), TR, 0, 0, 0, {cast: false}); }
  const railM = pbr('#8d8f93', 0.85, 0.32);
  for (const z of [-GZ, GZ]) { H.add(new THREE.BoxGeometry(900, 0.14, 0.24), railM, TR, 30, -0.07, z); H.add(new THREE.BoxGeometry(900, 0.2, 0.09), 'iron', TR, 30, -0.22, z, {cast: false}); H.add(new THREE.BoxGeometry(900, 0.08, 0.42), 'iron', TR, 30, -0.35, z, {cast: false}); }
  { const n = 420, im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.72, 0.4, 5.2), M.woodDark, n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { d.position.set(-370 + i * 1.75, -0.52, 0.12 * (hs(i, 1) - 0.5)); d.rotation.y = 0.03 * (hs(i, 2) - 0.5); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.receiveShadow = true; im.castShadow = true; TR.add(im); }
  { const n = 5200, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), pbr('#b3aa9c', 0, 0.95, {flatShading: true}), n), d = new THREE.Object3D(); for (let i = 0; i < n; i++) { const z = i < 2600 ? (hs(i, 3) + hs(i, 4) - 1) * 4.4 : 2.9 + hs(i, 3) * 1.9, a = Math.abs(z), y = a < 3 ? -0.5 : -0.5 - (a - 3) * 1.15 - (i >= 2600 ? 0.02 : 0); d.position.set(-330 + hs(i, 5) * 620, y, z); d.rotation.set(hs(i, 6) * 6, hs(i, 7) * 6, 0); d.scale.setScalar(0.11 + hs(i, 8) * 0.17); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.receiveShadow = true; TR.add(im); }

  // ════ ВАГОН
  const paint = ['#a8402c', '#a8402c', '#46707e', '#8d6a3a', '#5d7048'].map((c) => pbr(c, 0.05, 0.6, {bump: 'wood', bk: 0.6})), dark = pbr('#2b2f33', 0.45, 0.5, {bump: 'cast', bk: 0.3}), roofM = pbr('#4c5156', 0.25, 0.6), plankM = pbr('#c49a68', 0, 0.75, {bump: 'wood', bk: 1.6}), seamM = pbr('#4a2a20', 0, 0.9);
  const pipeM = pbr('#8b959d', 0.6, 0.35, {emissive: '#2a9cff', emissiveIntensity: 0}), hoseM = pbr('#2a2d31', 0, 0.6, {emissive: '#2a9cff', emissiveIntensity: 0}), shoeM = pbr('#d98a2b', 0.35, 0.45, {emissive: '#ff5a18', emissiveIntensity: 0}), blueA = '#4db8ff';
  const wheelset = (p, x) => { const g = H.grp(p, x, WR, 0), st = H.grp(g); H.rod(0.16, 2.9, 'steel', st, 0, 0, 0, 'z'); for (const s of [-1, 1]) { H.turned([[0, -0.2], [0.3, -0.2], [0.34, -0.1], [0.74, -0.06], [0.78, -0.2], [WR, -0.2], [WR, 0.16], [1.1, 0.18], [1.1, 0.27], [0.76, 0.27], [0.72, 0.1], [0.32, 0.14], [0.28, 0.24], [0, 0.24]], 'iron', st, 0, 0, s * GZ, {seg: 40, rot: [-s * Math.PI / 2, 0, 0]}); for (let i = 0; i < 6; i++) { const e = H.bbox(0.5, 0.13, 0.12, 'steel', st, 0, 0, s * (GZ + 0.12), {b: 0.03}); const a = i * Math.PI / 3; e.position.x = Math.cos(a) * 0.53; e.position.y = Math.sin(a) * 0.53; e.rotation.z = a; } } bake(st); return g; };
  const allWheels = [];
  const wagon = (p, x, ci, o = {}) => {
    const g = H.grp(p, x, 0, 0), S = H.grp(g), m = paint[ci];
    H.bbox(15, 0.62, 5.0, dark, S, 0, 2.92, 0, {b: 0.08}); H.bbox(15.02, 0.3, 0.16, 'steel', S, 0, 2.98, 2.56, {b: 0.04});
    H.bbox(14.7, 5.0, 4.9, m, S, 0, 5.72, 0, {b: 0.06});
    for (const s of [-1, 1]) { for (let i = 0; i < 25; i++) { const xx = -7.0 + i * 0.585; if (Math.abs(xx) > 2.3) H.add(new THREE.BoxGeometry(0.07, 4.7, 0.05), seamM, S, xx, 5.7, s * 2.45, {cast: false}); } for (const xx of [-7.2, -2.35, 2.35, 7.2]) H.bbox(0.3, 5.0, 0.16, dark, S, xx, 5.7, s * 2.53, {b: 0.04});
      H.bbox(4.3, 4.5, 0.16, m, S, 0, 5.6, s * 2.56, {b: 0.05}); for (const a of [-1, 1]) { const e = H.bbox(5.6, 0.22, 0.1, plankM, S, 0, 5.6, s * 2.68, {b: 0.03}); e.rotation.z = a * 0.8; } H.bbox(15, 0.14, 0.2, 'steel', S, 0, 8.14, s * 2.62, {b: 0.04}); H.ring(0.3, 0.06, 'steel', S, 1.75, 5.2, s * 2.78, 'z'); }
    { const sh = new THREE.Shape(); sh.moveTo(-2.9, 0); sh.quadraticCurveTo(0, 1.35, 2.9, 0); sh.lineTo(2.9, -0.2); sh.lineTo(-2.9, -0.2); const e = new THREE.ExtrudeGeometry(sh, {depth: 15.4, bevelEnabled: false, curveSegments: 14}); e.rotateY(Math.PI / 2); H.add(e, roofM, S, -7.7, 8.32, 0); for (let i = 0; i < 9; i++) { const t2 = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V([0, 0.02, -2.9]), V([0, 1.37, 0]), V([0, 0.02, 2.9])), 12, 0.06, 5); H.add(t2, dark, S, -7.2 + i * 1.8, 8.33, 0); } }
    for (const z of [-0.36, 0.36]) H.bbox(15.6, 0.12, 0.62, plankM, S, 0, 9.2, z, {b: 0.03}); for (let i = 0; i < 6; i++) H.bbox(0.3, 0.2, 1.3, dark, S, -6.6 + i * 2.64, 9.08, 0, {b: 0.03});
    for (const a of [-1, 1]) { for (let i = 0; i < 5; i++) H.rod(0.05, 1.3, 'steel', S, a * 6.2, 3.5 + i * 0.95, 2.78, 'x', {seg: 8}); // лестница, буфер, сцепка
      H.bbox(1.3, 0.5, 0.7, 'iron', S, a * 7.9, 2.75, 0, {b: 0.08}); H.bbox(0.5, 0.75, 0.95, 'iron', S, a * 8.35, 2.75, 0, {b: 0.1}); }
    for (const a of [-1, 1]) { H.bbox(4.2, 0.5, 0.3, 'iron', S, a * BX, 1.35, 1.98, {b: 0.08}); H.bbox(4.2, 0.5, 0.3, 'iron', S, a * BX, 1.35, -1.98, {b: 0.08}); for (const w of [-WB, WB]) { H.bbox(0.6, 0.7, 0.4, 'iron', S, a * BX + w, 1.05, 2.04, {b: 0.08}); } H.bbox(1.0, 0.95, 4.2, dark, S, a * BX, 2.0, 0, {b: 0.08}); H.spring(4, 0.2, 0.9, 0.05, 'steel', S, a * BX - 0.35, 1.55, 2.05); H.spring(4, 0.2, 0.9, 0.05, 'steel', S, a * BX + 0.35, 1.55, 2.05); }
    bake(S);
    const ws = [-1, 1].flatMap((a) => [-WB, WB].map((w) => { const e = wheelset(g, a * BX + w); allWheels.push({e, g}); return e; }));
    // ручное колесо на крыше
    const hw = H.grp(g, -6.6, 10.5, 0); H.ring(0.95, 0.1, 'red', hw, 0, 0, 0, 'y', {seg: 36}); for (let i = 0; i < 4; i++) { const e = H.rod(0.06, 1.85, 'red', hw, 0, 0, 0, 'x', {seg: 10}); e.rotation.y = 0; const h2 = H.grp(hw); h2.add(e); h2.rotation.y = i * Math.PI / 4; } H.rod(0.09, 2.2, 'steel', g, -6.6, 9.6, 0); H.rod(0.2, 0.16, 'brass', hw, 0, 0.05, 0);
    // труба под вагоном, спуск, шланги
    const PZ = 2.42, PY = 2.28, pg = H.grp(g, 7.75, 0, 0); H.rod(0.15, 15.5, pipeM, pg, -7.75, PY, PZ, 'x', {seg: 20}); const extra = H.grp(g); H.hose([[-0.1, PY, PZ], [-0.1, 1.9, PZ - 0.05], [-0.02, 1.35, PZ - 0.3], [0.3, 1.15, PZ - 0.42]], 0.12, pipeM, extra, {n: 24}); H.rod(0.24, 0.3, 'brass', extra, -0.1, PY, PZ, 'x');
    const mkHose = (s) => { const e = H.grp(g, s * 7.7, PY, PZ); H.hose([[0, 0, 0], [s * 0.35, -0.12, 0], [s * 0.62, -0.62, 0], [s * 0.9, -0.98, 0], [s * 1.08, -1.04, 0]], 0.16, hoseM, e, {n: 24}); H.rod(0.21, 0.26, 'brass', e, s * 0.98, -1.03, 0, 'x'); H.rod(0.22, 0.24, 'brass', e, 0, 0, 0, 'x'); return e; }; const hR = mkHose(1), hL = mkHose(-1);
    // колодки: дуга по ободу; ближняя пара с тягой от поршня
    const arc = (() => { const s = new THREE.Shape(), a0 = Math.PI - 0.62, a1 = Math.PI + 0.62; s.absarc(0, 0, WR + 0.02, a0, a1, false); s.absarc(0, 0, WR + 0.32, a1, a0, true); return s; })();
    const shoes = [[BX - WB, 1], [-BX + WB, -1]].map(([sx, dir]) => { const e = H.grp(g, sx, WR, 0); for (const z of [-GZ, GZ]) { const c = H.plate(arc, 0.34, shoeM, e, 0, 0, z - 0.17, {b: 0.03}); if (dir < 0) c.rotation.y = Math.PI, c.position.z = z + 0.17; H.rod(0.07, 1.5, 'steel', e, -dir * 1.2, 0.72, z, 'y', {seg: 10}); } H.rod(0.13, 3.6, 'steel', e, -dir * 1.28, 0.06, 0, 'z', {seg: 16}); return {e, sx, dir}; });
    const bM = pbr('#8fb6c9', 0.5, 0.35);
    // цилиндр (ось вдоль x), поршень со штоком
    const cz = 1.92, cy = 1.16, CG = H.grp(g, 0.35, cy, cz); CG.rotation.z = -Math.PI / 2; const cylP = [[0.52, 0], [0.52, 1.62], [0.13, 1.62], [0.13, 1.8], [0.66, 1.8], [0.66, -0.16], [0, -0.16], [0, 0]];
    const cc = H.qcut(cylP, bM, 'cut', CG, {a0: -1.15, a1: 1.15}); H.bolts([0, 1, 2, 3, 4].map((i) => { const a = 1.5 + i * 0.8; return [Math.sin(a) * 0.6, 1.84, Math.cos(a) * 0.6]; }), 0.06, 'steel', CG);
    const PG = H.grp(CG); H.turned([[0, 0], [0.5, 0], [0.5, 0.3], [0, 0.3]], 'chrome', PG); H.ring(0.49, 0.05, 'rubber', PG, 0, 0.15, 0); H.rod(0.11, 2.35, 'steel', PG, 0, 1.45, 0);
    const link = H.grp(g); H.bbox(0.3, 0.42, 0.42, 'steel', link, 2.6, cy - 0.08, cz - 0.06, {b: 0.05});
    const airC = H.add(new THREE.CylinderGeometry(0.47, 0.47, 1, 36).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({color: blueA, transparent: true, opacity: 0, depthWrite: false}), CG); airC.userData.noLine = true;
    // бак и клапан
    const TK = H.grp(g), TG = H.grp(TK, -3.5, 1.2, 1.92); TG.rotation.z = -Math.PI / 2; const tP = [[0, 0.1], [0.55, 0.12], [0.72, 0.3], [0.72, 2.3], [0.55, 2.48], [0, 2.5], [0, 2.66], [0.6, 2.64], [0.88, 2.42], [0.88, 0.18], [0.6, -0.04], [0, -0.06]]; const tc = H.qcut(tP, pbr('#e8b53a', 0.3, 0.4), 'cut2', TG, {a0: -1.15, a1: 1.15}); for (const y of [0.55, 2.05]) { const e = H.ring(0.9, 0.05, 'steel', TG, 0, y, 0, 'y', {arc: Math.PI * 2 - 2.5}); e.rotation.z = -0.32; }
    const tAir = H.add(new THREE.CapsuleGeometry(0.66, 0.95, 8, 32).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({color: blueA, transparent: true, opacity: 0, depthWrite: false}), TG); tAir.userData.noLine = true;
    const VB = H.grp(TK, -0.18, 1.2, 1.95); H.bbox(0.62, 1.0, 0.95, 'brass', VB, 0, 0, 0, {b: 0.08}); H.rod(0.2, 0.3, 'steel', VB, 0, 0.6, 0.2); H.rod(0.24, 0.12, 'steel', VB, 0, 0, 0.5, 'z'); H.rod(0.17, 0.5, 'steel', VB, -0.45, 0, 0, 'x');
    const nD = 46, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({color: '#d8f1ff', transparent: true, opacity: 0.95}), nD); dots.frustumCulled = false; dots.userData.noLine = true; TG.add(dots);
    // искры у колодок ближней стороны
    const spk = shoes.map(({sx, dir}) => H.flow([[sx - dir * 1.0, WR - 0.25, GZ + 0.2], [sx - dir * 1.5, 0.35, GZ + 0.55], [sx - dir * 2.6, 0.25, GZ + 0.95], [sx - dir * 4.0, -0.35, GZ + 1.3]], 30, 0.035, '#ffb347', g, {j: 0.55, stretch: 7, hot: 2.6}));
    return {g, ws, hw, pg, extra, hR, hL, shoes, cc, tc, PG, link, airC, TK, tAir, dots, spk, nD};
  };
  const FR = H.grp(R), TL = H.grp(R);
  const W = [wagon(TL, 0, 0), wagon(TL, -PITCH, 2), wagon(TL, -PITCH * 2, 3), wagon(FR, PITCH, 4), wagon(FR, PITCH * 2, 1)];
  // звено сцепки у каждого стыка: половинки расходятся вместе с вагонами
  const linkH = (p, x, s) => { const e = H.ring(0.42, 0.11, 'steel', p, x, 2.78, 0, 'y', {arc: Math.PI, seg: 28}); e.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; e.scale.set(1, 1.5, 1); return e; };
  linkH(TL, PITCH / 2, 1); linkH(FR, PITCH / 2, -1); for (const [p, x] of [[TL, -PITCH / 2], [TL, -PITCH * 1.5], [FR, PITCH * 1.5]]) { linkH(p, x, 1); linkH(p, x, -1); }

  // ════ ПАРОВОЗ
  const LO = H.grp(FR, PITCH * 2 + 21.5, 0, 0), driv = [], blk = pbr('#23282d', 0.55, 0.34, {bump: 'cast', bk: 0.12}), grn = pbr('#2f5f4c', 0.25, 0.4);
  { const S = H.grp(LO); H.bbox(22, 0.7, 3.4, dark, S, 0, 2.4, 0, {b: 0.08}); const bo = H.grp(S, -2.5, 5.2, 0); H.turned([[0, 0], [1.85, 0], [1.85, 9.6], [2.0, 9.6], [2.0, 12.4], [1.8, 12.6], [0, 12.7]], blk, bo, 0, 0, 0, {rot: [0, 0, -Math.PI / 2]}); for (const x of [1.5, 4.2, 6.9, 9.5]) H.ring(1.87, 0.07, 'brass', bo, x, 0, 0, 'x'); H.ring(1.5, 0.08, 'brass', bo, 12.65, 0, 0, 'x');
    H.turned([[0.55, 0], [0.5, 1.3], [0.62, 1.4], [1.35, 3.0], [1.45, 3.2], [1.0, 3.7], [0.8, 3.7]], blk, S, 8.4, 7.0, 0); H.turned([[0.75, 0], [0.75, 0.8], [0.5, 1.25], [0, 1.4]], 'brass', S, 4.6, 6.9, 0); H.turned([[0.65, 0], [0.65, 0.7], [0.4, 1.1], [0, 1.2]], blk, S, 1.2, 6.9, 0);
    H.bbox(4.8, 5.0, 4.9, grn, S, -5.2, 5.6, 0, {b: 0.08}); H.bbox(6.2, 0.26, 5.7, roofM, S, -5.4, 8.3, 0, {b: 0.08}); for (const s of [-1, 1]) for (const x of [-6.3, -4.2]) { H.bbox(1.5, 1.7, 0.1, 'brass', S, x, 6.6, s * 2.46, {b: 0.03}); H.bbox(1.2, 1.4, 0.12, K.M('glass', {emissive: 1, win: 1, ei: 0.9}), S, x, 6.6, s * 2.5, {b: 0.03}); }
    H.turned([[0, 0], [0.7, 0], [0.75, 1.0], [0.85, 1.1], [0, 1.1]], 'brass', S, 10.2, 7.4, 0, {rot: [0, 0, -Math.PI / 2]}); for (let i = 0; i < 9; i++) { const e = H.rod(0.1, 3.0, 'red', S, 12.2, 1.2, -1.8 + i * 0.45); e.rotation.z = 0.75; } H.bbox(0.5, 0.5, 4.6, 'red', S, 11.1, 2.3, 0); for (const s of [-1, 1]) { H.rod(0.8, 2.6, blk, S, 7.6, 2.3, s * 2.1, 'x'); H.bbox(13, 0.14, 1.1, dark, S, 2.5, 3.6, s * 2.1, {b: 0.03}); }
    // тендер
    H.bbox(7.8, 0.7, 4.4, dark, S, -14.6, 2.7, 0, {b: 0.08}); H.bbox(7.6, 3.2, 4.6, grn, S, -14.6, 4.6, 0, {b: 0.1}); H.bbox(7.7, 0.18, 4.8, 'brass', S, -14.6, 6.1, 0, {b: 0.04}); const r = rnd(3); for (let i = 0; i < 60; i++) H.add(blob(0.55, 300 + i, 0.4, 1.4, 1, 0.8, 1, 0), 'black', S, -17.4 + r() * 5.6, 6.2 + r() * 0.8, (r() - 0.5) * 3.8); H.bbox(2.2, 0.5, 0.7, 'iron', S, -19.0, 2.75, 0, {b: 0.08}); bake(S);
    for (const x of [-12.4, -16.8]) { const e = wheelset(LO, x); allWheels.push({e, g: LO, off: PITCH * 2 + 21.5}); } for (const x of [8.2, 10.4]) allWheels.push({e: wheelset(LO, x), g: LO});
    for (const x of [-1.5, 2.6]) { const g = H.grp(LO, x, 1.95, 0), st = H.grp(g); for (const s of [-1, 1]) { H.ring(1.78, 0.17, 'steel', st, 0, 0, s * GZ, 'z', {seg: 48}); H.rod(0.36, 0.4, 'red', st, 0, 0, s * GZ, 'z'); for (let i = 0; i < 6; i++) { const e = H.rod(0.09, 3.4, 'red', st, 0, 0, s * GZ, 'y', {seg: 8}); e.rotation.z = i * Math.PI / 6; } } H.rod(0.2, 2.9, 'steel', st, 0, 0, 0, 'z'); bake(st); driv.push(g); } }
  const srod = [-1, 1].map((s) => H.bbox(4.9, 0.3, 0.16, 'chrome', LO, 0.55, 1.95, s * 1.95, {b: 0.05})), lpipe = H.rod(0.15, 28, pipeM, LO, -5.6, 2.28, 2.42, 'x');
  const smoke = H.vapor(LO, 8.4, 10.8, 0, {n: 14, s: 4.2, dx: -4.5, op: 0.6, color: '#e9e6e2', v: 0.32});

  // бусины воздуха у героя (группа TL, координаты вагона 0) и вдоль всего поезда
  const g0 = W[0].g, PZ = 2.42, fin = H.flow([[8.7, 2.28, PZ], [-8.7, 2.28, PZ]], 13, 0.2, blueA, g0, {hot: 1.3}), finA = H.flow([[-8.7, 2.28, PZ], [-44, 2.28, PZ]], 26, 0.2, blueA, g0, {hot: 1.3}), finF = H.flow([[62, 2.28, PZ], [8.9, 2.28, PZ]], 40, 0.2, blueA, FR, {hot: 1.3});
  const fcyl = H.flow([[-0.1, 2.28, PZ], [-0.1, 1.9, PZ], [0.0, 1.35, PZ - 0.25], [0.35, 1.16, 2.0], [1.0, 1.16, 1.95]], 7, 0.13, blueA, g0, {hot: 1.4}), ftank = H.flow([[-0.1, 2.28, PZ], [-0.12, 1.75, PZ], [-0.3, 1.25, 2.5], [-0.9, 1.2, 2.1], [-2.6, 1.2, 2.0]], 9, 0.13, blueA, g0, {hot: 1.4}), fout = H.flow([[-2.8, 1.2, 2.0], [-1.0, 1.2, 2.1], [-0.18, 1.22, 2.52], [0.3, 1.16, 2.1], [1.1, 1.16, 1.95]], 12, 0.15, blueA, g0, {hot: 1.4});
  const back = H.flow([[-8.0, 2.28, PZ], [7.6, 2.28, PZ], [8.6, 1.35, PZ]], 12, 0.2, blueA, g0, {hot: 1.3});
  const jetL = H.flow([[1.0, -1.03, 0], [1.45, -1.2, 0.6], [2.0, -1.45, 1.5], [2.7, -1.8, 2.7]], 44, 0.024, '#eaf7ff', W[0].hR, {j: 0.38, stretch: 8, op: 0.75}), jetR = H.flow([[-1.0, -1.03, 0], [-1.35, -1.2, 0.6], [-1.75, -1.45, 1.5], [-2.2, -1.8, 2.7]], 44, 0.024, '#eaf7ff', W[3].hL, {j: 0.38, stretch: 8, op: 0.75});
  const puffL = H.vapor(W[0].hR, 1.2, -1.5, 0.9, {n: 8, s: 1.1, op: 0.45, v: 1.1, dx: 3}), puffR = H.vapor(W[3].hL, -1.2, -1.5, 0.9, {n: 8, s: 1.1, op: 0.45, v: 1.1, dx: -3});
  // башмак: подошва на рельсе, клин по колесу, ручка
  const SK = H.grp(R); { const s = new THREE.Shape(); s.moveTo(-0.95, 0.1); s.lineTo(1.25, 0.1); s.lineTo(1.25, 0.16); s.lineTo(0.0, 0.2); s.absarc(1.12, WR + 0.2, WR + 0.12, Math.PI + 0.62, Math.PI - 0.05, true); s.lineTo(-0.45, WR + 0.3); s.lineTo(-0.95, 0.3); s.closePath(); H.plate(s, 0.34, 'red', SK, 0, 0, GZ - 0.17, {b: 0.04}); H.bbox(2.5, 0.1, 0.44, 'steel', SK, 0.2, 0.06, GZ, {b: 0.03}); for (const z of [GZ - 0.24, GZ + 0.24]) H.bbox(1.9, 0.24, 0.06, 'red', SK, 0.0, -0.02, z, {b: 0.02}); H.hose([[-0.6, 0.75, GZ], [-1.3, 1.1, GZ], [-2.0, 0.95, GZ], [-2.0, 0.55, GZ], [-1.3, 0.45, GZ], [-0.85, 0.35, GZ]], 0.09, 'black', SK, {n: 40}); H.bbox(0.12, 0.5, 0.36, 'yellow', SK, -0.3, 0.62, GZ, {b: 0.02}); }
  // фонарь на столбе у стоянки (освещает вагон ночью); стоит у x = -140
  const LX = -140, LP = H.grp(R, LX + 9.5, 0, -6.2); H.rod(0.2, 11, 'iron', LP, 0, 4.0, 0); H.hose([[0, 9.2, 0], [0, 10, 0.3], [0, 10.3, 1.2], [0, 10.0, 1.9]], 0.12, 'iron', LP); H.turned([[0.95, 0], [0.3, 0.55], [0.12, 0.7], [0, 0.7]], 'green', LP, 0, 9.5, 1.95); const lampB = H.add(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshBasicMaterial({color: '#ffe0a0'}), LP, 0, 9.4, 1.95, {cast: false}); const PL = new THREE.PointLight('#ffc67a', 0, 46, 1.5); PL.position.set(0, 8.6, 3.2); LP.add(PL);
  const PL2 = new THREE.PointLight('#ffd49a', 0, 26, 1.4); R.add(PL2);

  const d = new THREE.Object3D(), c0 = new THREE.Color('#c8ccd0'), cB = new THREE.Color('#3aa0ff');
  const animate = (q) => {
    const t = q.t ?? 0, s = q.s ?? 0, b = q.b ?? s, f = q.f ?? s, cl = sm(q.cl ?? 0), clF = q.clF === undefined ? cl : sm(q.clF), pa = q.pa ?? 0, pl = q.pl ?? 1, solo = (q.solo ?? 0) > 0.5;
    TL.position.x = b; FR.position.x = f; FR.visible = !solo; W[1].g.visible = W[2].g.visible = !solo;
    const L = loc(q.sx ?? s); sun.target.position.set(...L); sun.position.add(sun.target.position);
    allWheels.forEach(({e, g}) => { const X = g.parent.position.x; e.children[0].rotation.z = -(X + g.position.x + e.position.x) / WR; });
    const dr = -f / 1.95; driv.forEach((e) => (e.rotation.z = dr)); srod.forEach((e, i) => { const a = dr + i * 1.57; e.position.x = 0.55 + 0.95 * Math.cos(a); e.position.y = 1.95 + 0.95 * Math.sin(a); });
    pipeM.color.set('#8b959d').lerp(cB, 0.75 * pa); pipeM.emissiveIntensity = 0.75 * pa; hoseM.emissiveIntensity = 0.4 * pa;
    shoeM.emissiveIntensity = 0.9 * (q.sp ?? 0);
    const sys = q.sys ?? 0, tk = q.tk ?? 0, op = q.open ?? 0, brk = q.br ?? 0;
    W.forEach((w, i) => {
      const k = i > 2 ? clF : cl, tr = 0.42 * (1 - k); w.shoes.forEach(({e, sx, dir}) => (e.position.x = sx - dir * tr)); w.link.position.x = 0.0 - tr; w.PG.position.y = 0.04 + 0.62 * k; w.airC.scale.y = Math.max(0.01, 0.04 + 0.62 * k); w.airC.material.opacity = 0.5 * k;
      // труба растёт от паровоза к хвосту: порядок вагонов 4, 3, 0, 1, 2
      const ord = [2, 3, 4, 1, 0][i], g1 = Math.min(1, Math.max(0, pl * 5 - ord)); w.pg.visible = g1 > 0.002; w.pg.scale.x = Math.max(0.002, g1); w.extra.visible = g1 > 0.52; w.hR.visible = g1 > 0.002; w.hL.visible = g1 > 0.995;
      const o = i === 0 ? op : 0; w.cc.plug.visible = w.tc.plug.visible = o < 0.999; w.cc.plug.position.set(0, -9 * sm(Math.max(0, (o - 0.2) / 0.8)), 1.5 * sm(o / 0.35)); w.tc.plug.position.copy(w.cc.plug.position);
      // бак приезжает вдоль борта из-за края кадра
      const y1 = sm(Math.min(1, sys / 0.75)), y2 = sm(Math.max(0, (sys - 0.6) / 0.4)); w.TK.visible = sys > 0.001; w.TK.position.set(-13 * (1 - y1), 0, 2.0 * (1 - y2));
      const kk = i > 2 ? (q.tkF ?? tk) : tk; w.tAir.visible = sys > 0.9 && o > 0.02; w.tAir.material.opacity = 0.5 * kk; w.dots.visible = w.tAir.visible && kk > 0.01;
      if (w.dots.visible) { for (let j = 0; j < w.nD; j++) { const on = Math.min(1, Math.max(0, kk * w.nD - j)), a = hs(j, 1) * 6.28 + 0.7 * Math.sin(t * 1.3 + j), r = 0.58 * Math.sqrt(hs(j, 2)); d.position.set(Math.cos(a) * r, 0.35 + 1.9 * (0.5 + 0.5 * Math.sin(hs(j, 3) * 6.28 + t * (0.5 + hs(j, 4)))), Math.sin(a) * r); d.scale.setScalar(Math.max(0.001, on)); d.updateMatrix(); w.dots.setMatrixAt(j, d.matrix); } w.dots.instanceMatrix.needsUpdate = true; }
      w.spk.forEach((fn, j) => fn(t * 2.6 + j * 0.3 + i * 0.17, (q.sp ?? 0) * (i > 2 ? (q.spF ?? 1) : 1)));
      const a = (q.hw ?? 0) * 5, tu = sm(Math.min(1, Math.max(0, a - [1.4, 0.7, 0, 2.1, 2.8][i]))); w.hw.rotation.y = -tu * 7.5;
    });
    if (solo) W[0].hL.visible = false;
    // шланги у разрыва
    const wh = brk * (0.55 + 0.35 * Math.sin(t * 17) * (q.jet ?? 0)); W[0].hR.rotation.z = -0.35 * brk + 0.3 * wh; W[0].hR.rotation.y = 0.5 * brk * Math.sin(t * 11) * (q.jet ?? 0); W[3].hL.rotation.z = 0.35 * brk - 0.3 * wh; W[3].hL.rotation.y = -0.5 * brk * Math.sin(t * 12 + 1) * (q.jet ?? 0);
    const jt = q.jet ?? 0; for (const [fn, sg] of [[jetL, 1], [jetR, -1]]) fn(t * 3.2 + sg * 0.2, jt); puffL(t, jt * 0.9); puffR(t + 0.4, jt * 0.9);
    const u = t * 0.55; fin(u, q.fin ?? 0); finA(u, q.fin ?? 0); finF(u, q.finF ?? q.fin ?? 0); fcyl(t * 0.8, q.fcyl ?? 0); ftank(t * 0.7, q.ftank ?? 0); fout(t * 1.1, q.fout ?? 0); back(t * 1.3, q.back ?? 0);
    const so = q.shoe ?? 0; SK.visible = so > 0.001; SK.position.x = (q.skx ?? 0) - 9 * (1 - sm(so));
    const lm = q.lamp ?? 0; PL.intensity = 420 * lm; lampB.material.color.set('#8a8270').lerp(d.userData.c ??= new THREE.Color('#ffe6b0'), lm); PL2.intensity = 55 * lm * (q.near ?? 0); PL2.position.set(b + 4, 5.5, 13);
    smoke(t, solo ? 0 : 1 - 0.4 * (q.quiet ?? 0));
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (1.4 + 0.3 * i); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
