// @ts-nocheck
// Мир «Запах» (28.12, «Минута знаний!», Ф4 «выключи это»): почему газ на кухне пахнет. 1 ед. ≈ 0,25 м.
// loc 0 — дом-аквариум (подвал, кухня, спальня, чердак) + улица и труба в разрезе; 1 — станция (капля вони, прозрачная труба, дом из газа, ложка);
// 2 — школа в Техасе с подполом. Язык ролика: голубые точки — сам газ (не пахнет), зелёные — вонь.
// q: t, loc, fl (пламя), leak (газ на кухне 0..1), sm (запах на кухне), hot (окраска слоя в оранжевый), fr (мороз в земле), crk (трещина), lk (утечка под землёй),
// eat (грунт съел запах), bo (взрыв, секунды), sen (датчик), al (тревога), shut (клапан), el (электроплитка), cold (холодильник включён), spk (искра),
// gz (шкала 1 % / 5 %), dr (капает), off (секунд после закрытия вентиля), vl (вентиль), gh (запах в доме из газа), sp (наклон ложки), cs (газ под школой), csm (запах под школой), wn (ночь за окном)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, cutFace, house} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const HX = 13, ZB = -16; // полуширина дома, задняя стена
const KF = 1, KC = 12, BF = 13.2, BC = 23, CF = -11.5; // пол/потолок кухни, пол/потолок спальни, пол подвала
const SX = 5, SZ = -13.2, ST = 5.6; // плита: x, z, верх
const PX = 36, PY = -8; // трещина на трубе
const GLX = 38; // дом из газа на станции

export const T = {
  layer: [-3, 10.6, -4], fridge: [-9, 8, -11], stove: [SX, 5, -11], sensor: [0.5, 10.6, -15], crack: [PX, PY + 1, 1], frost: [27, -2.6, 0.3], cellar: [0, -5, -6], soil: [22, -6.4, 1],
  nose: [-6.6, KC - 2.2, -1.6], boom: [-6.6, KC - 9.6, -1.6], drop: [0, 11.6, 0], barrel: [0, 18, 0.5], spoon: [GLX + 1, 33.4, 2], cube: [GLX - 6, 18, 6], crawl: [-5, -3, 0], pipe: [18, PY, 1],
};
export const CAMS = {
  k0: {pos: [8.6, 10.2, 0.5], look: [5.6, 5.9, -13], fov: 44}, k1: {pos: [7.0, 9.4, -1.0], look: [5.3, 5.8, -13], fov: 44},
  g0: {pos: [7.5, 8.8, 0], look: [5.2, 6.4, -13], fov: 44}, g0b: {pos: [6.4, 9.2, 4], look: [4.6, 7.2, -13], fov: 44}, g1: {pos: [0.5, 9, 33], look: [0.5, 7, -10], fov: 44},
  b1: {pos: [-1, 14.5, 38], look: [0, 12.2, -9], fov: 44}, h1: {pos: [3, 14, 56], look: [1, 11, -6], fov: 44},
  f1: {pos: [-4.5, 8.6, 11], look: [-8.6, 5.6, -11], fov: 44}, e1: {pos: [12, 15, 66], look: [7, 9.5, -5], fov: 44},
  n0: {pos: [-1, 9, 31], look: [-0.5, 7.4, -9], fov: 44}, n1: {pos: [-1.5, 8.6, 27], look: [-1, 7.4, -9], fov: 44},
  s0: {pos: [36, 10, 48], look: [33, 2.5, -6], fov: 46}, s1: {pos: [31, 4, 38], look: [31, -2, -4], fov: 46},
  s2: {pos: [14, 2, 42], look: [13, -0.8, -5], fov: 46}, s3: {pos: [5, 1.5, 40], look: [5, -0.2, -6], fov: 46},
  d0: {pos: [3.5, 7.4, 13], look: [1, 6.8, -14], fov: 44}, d1: {pos: [2.6, 7.6, 7], look: [1, 7.6, -14], fov: 44},
  q0: {pos: [9.8, 10.6, 6], look: [7.4, 5.9, -13], fov: 44}, q1: {pos: [9.4, 10.4, 4.6], look: [7.3, 5.9, -13], fov: 44},
  m0: {pos: [4, 13, 25], look: [0.6, 10.4, 0], fov: 44}, m1: {pos: [2, 12.4, 27], look: [1, 10.2, 0], fov: 44},
  w0: {pos: [2, 15, 46], look: [2, 10, -3], fov: 44}, w1: {pos: [32, 21, 72], look: [GLX, 18.5, -5], fov: 44},
  c0: {pos: [-16, 13, 78], look: [-1, 7.5, -8], fov: 44}, c1: {pos: [-9, 9, 64], look: [-1, 5.2, -8], fov: 44}, c2: {pos: [-12, 7, 60], look: [-7, 3.4, -8], fov: 44},
  cover: {pos: [5, 13, 50], look: [1, 8.5, -6], fov: 44},
};
export const ORBITS = {};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 130; scene.fog.far = 430; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -75; c.right = 75; c.top = 75; c.bottom = -75; c.far = 260; c.updateProjectionMatrix(); o.shadow.normalBias = 0.12; } });
  const K = makeKit(scene, {topsoil: '#6a4c3b', loam: '#a9714e', clayR: '#c98a5e', stoneL: '#8c8fa6', deepR: '#5f6480', wallK: '#f0dcb8', wallB: '#b9d3dc', tile: '#e8f0ee', tileD: '#a9cbc6', enamel: '#f7f5ef', gasPipe: '#eebb3c',
    counter: '#8a5d3f', cab: '#5f9a94', cabD: '#4b807b', linen: '#d8604a', brickH: '#b85f47', brickD: '#9c4c38', cellar: '#a39c92', cellarD: '#8a8379', grassT: '#a9b566', schoolB: '#b9654a', trimS: '#f3e7cd', stink: '#7ab52e', steelB: '#6f8396'});
  const {add, box, cyl, blob, cloud} = K;
  const V3 = (a) => new THREE.Vector3(...a);
  const A = new THREE.Group(), B = new THREE.Group(), Cg = new THREE.Group(); scene.add(A, B, Cg);
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: 0.6, flatShading: true}, o));
  const glow = (c, o = {}) => new THREE.MeshBasicMaterial(Object.assign({color: c}, o));

  // ── точки газа: одна сетка на облако, положение — чистая функция параметров
  const D = new THREE.Object3D();
  const dots = (n, color, parent, r = 0.2) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(r, 1), glow(color), n); m.frustumCulled = false; m.castShadow = false; parent.add(m);
    return {m, set: (i, x, y, z, s) => { D.position.set(x, y, z); D.scale.setScalar(s > 0.02 ? s : 0); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }, done: () => { m.instanceMatrix.needsUpdate = true; }}; };
  const BLUE = '#3f8ff0', GREEN = '#79b81f';

  // ── общий рельеф: снежное (или травяное) поле с холмами вдали, срез по z = 0
  const field = (parent, role, far, far2, layers, bnd, holes, X = 90) => {
    const mk = (z0, z1, st, hf, r, W) => { const nx = Math.round(2 * W / st), nz = Math.round((z0 - z1) / st), P = [], I = [];
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-W, W, i / nx), z = lerp(z0, z1, j / nz); P.push(x, hf(x, z) + (j > 0 ? (hash3(i, j, 9) - 0.5) * st * 0.05 : 0), z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); add(g, r, 0, 0, 0, {parent, cast: false}); };
    mk(0, -150, 5, (x, z) => 3.2 * sm((-z - 55) / 60) * vnoise(x * 0.03, 1, z * 0.03), role, 200);
    mk(-140, -230, 9, (x, z) => -3 + 26 * sm((-z - 140) / 60) * (0.45 + 0.55 * vnoise(x * 0.018, 4, 1)), far, 260);
    mk(-215, -300, 12, (x, z) => -3 + 48 * sm((-z - 215) / 60) * (0.5 + 0.5 * vnoise(x * 0.012, 7, 2)), far2, 330);
    const K2 = {add: (g, r, x, y, z, o) => add(g, r, x, y, z, Object.assign({}, o, {parent}))};
    cutFace(K2, layers, bnd, -X, X, holes, 0, 0.5);
    // камни в срезе — на 0,2 перед гранью
    const r = rnd(33); for (let i = 0; i < 70; i++) { const x = -60 + r() * 130, y = -13 - r() * 32; if (holes.some((h) => x > h.x0 - 2 && x < h.x1 + 2 && y > h.y0 - 2)) continue; add(blob(0.5 + r() * 1.0, i * 3.1, 0.25, 1.3, 1.3, 0.8, 0.35, 0), i % 3 ? 'pebble' : 'stone', x, y, 0.15, {parent, cast: false}); }
  };
  const wave = (k, x) => (k === 0 ? 0 : -[0, 0.7, 4.4, 14, 23, 33, 80][k] + (k > 1 ? (0.5 + k * 0.25) * (vnoise(x * 0.09, k * 5, 1) - 0.5) * 2 : 0));

  // ════════ A. ДОМ ════════
  field(A, 'snow', 'hillMid', 'hillFar', ['snow', 'topsoil', 'loam', 'clayR', 'stoneL', 'deepR'], wave, [{x0: -HX, x1: HX, y0: CF - 0.8, y1: 0.01}]);
  // подвал
  box(2 * HX, 0.8, 16.4, 'cellarD', 0, CF - 0.4, -8.2, {parent: A, r: 0.05}); box(2 * HX, -CF, 0.8, 'cellar', 0, CF / 2, ZB - 0.4, {parent: A, r: 0.05});
  box(0.9, -CF, 16, 'cellar', -HX + 0.45, CF / 2, -8, {parent: A, r: 0.05});
  box(0.9, -CF, 16, 'cellar', HX - 0.45, CF / 2, -8, {parent: A, r: 0.05});
  for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) box(3.0, 1.5, 0.12, (i + j) % 3 ? 'cellar' : 'cellarD', -HX + 2.4 + i * 3.2 + (j % 2) * 0.8 - 0.4, CF + 1 + j * 1.75, ZB + 0.18, {parent: A, r: 0.05, cast: false});
  // перекрытия, стены, кухня и спальня
  box(2 * HX + 0.8, 1.0, 17, 'wood', 0, KF - 0.5, -8.4, {parent: A, r: 0.05}); box(2 * HX, 1.2, 16.6, 'wood', 0, KC + 0.6, -8.3, {parent: A, r: 0.05}); box(2 * HX + 0.8, 1.0, 17, 'wood', 0, BC + 0.5, -8.4, {parent: A, r: 0.05});
  box(2 * HX, KC - KF, 0.6, 'wallK', 0, (KC + KF) / 2, ZB - 0.3, {parent: A, r: 0.05}); box(2 * HX, BC - BF, 0.6, 'wallB', 0, (BC + BF) / 2, ZB - 0.3, {parent: A, r: 0.05});
  for (const s of [-1, 1]) { box(1.0, BC - BF + 1.2, 16.4, 'brickH', s * (HX - 0.1), (BC + BF - 1.2) / 2, -8.2, {parent: A, r: 0.05}); }
  box(1.0, KC - KF, 16.4, 'brickH', -HX + 0.1, (KC + KF) / 2, -8.2, {parent: A, r: 0.05});
  // правая стена кухни — кирпичные блоки, которые вылетят
  { const mm = new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(0.5, 0.5, 1), fog: false}); scene.userData.maskMat = mm; }
  const chunks = []; { const r = rnd(5), ny = 6, nz = 8, hy = (KC - KF) / ny, hz = 16.4 / nz; for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) {
    const m = box(1.0, hy, hz, (i + j) % 2 ? 'brickH' : 'brickD', HX - 0.1, KF + hy * (j + 0.5), -hz * (i + 0.5), {parent: A, r: 0.06});
    const y0 = m.position.y, vx = 13 + r() * 15, vy = 3 + r() * 13 + j * 1.2, vz = (r() - 0.5) * 9, g = 34, yl = 0.6, tl = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - yl))) / g;
    m.userData = {p0: m.position.clone(), vx, vy, vz, g, tl, w: [(r() - 0.5) * 9, (r() - 0.5) * 9, (r() - 0.5) * 9]}; chunks.push(m); } }
  // крыша: скаты, снег, труба
  { const w = HX + 2.2, hR = 10, ang = Math.atan2(hR, w), len = Math.hypot(w, hR) + 0.6; const sh = new THREE.Shape(); sh.moveTo(-HX + 0.3, 0); sh.lineTo(HX - 0.3, 0); sh.lineTo(0, hR * (HX - 0.3) / w); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: 0.6, bevelEnabled: false}), 'woodDark', 0, BC + 1, ZB - 0.4, {parent: A});
    for (const s of [-1, 1]) { const cx = s * w / 2, cy = BC + 1.2 + hR / 2; const m = box(len, 0.7, 18.4, 'roof', cx, cy, -8.2, {parent: A, r: 0.08}); m.rotation.z = -ang * s;
      const n = box(len - 0.8, 0.7, 18, 'snow', cx + Math.sin(ang) * s * 0.75, cy + Math.cos(ang) * 0.75, -8.2, {parent: A, r: 0.3, cast: false}); n.rotation.z = -ang * s; }
    box(2.4, 6, 2.4, 'brickH', -6, BC + 10, -10, {parent: A, r: 0.06}); box(3, 0.6, 3, 'stone', -6, BC + 13.2, -10, {parent: A, r: 0.06});
    // чердак: сундук и коробки
    box(5, 2.6, 3, 'counter', -1, BC + 2.4, -9, {parent: A, r: 0.15}); box(2.6, 2.2, 2.6, 'clayR', 4.4, BC + 2.2, -8, {parent: A, r: 0.05}); box(2, 1.7, 2, 'sand', 4.2, BC + 4.2, -8, {parent: A, r: 0.05}); }
  const chim = K.smoke(-6, BC + 14, -10, 5, 2.2);
  // спальня: кровать, одеяло, тумба с лампой, картина, окно, шкаф, коврик
  const quilt = (() => { box(12, 1.4, 6.4, 'woodDark', -3.5, BF + 1.5, -10, {parent: A, r: 0.1}); box(0.7, 4.6, 6.4, 'woodDark', -9.6, BF + 2.6, -10, {parent: A, r: 0.1}); box(11.6, 1.0, 6.1, 'white', -3.4, BF + 2.6, -10, {parent: A, r: 0.3});
    box(2.4, 1.0, 4.2, 'white', -7.9, BF + 3.5, -10, {parent: A, r: 0.45}); return add(blob(3.2, 88, 0.1, 1.0, 1.35, 0.46, 0.92, 2), 'linen', -1.8, BF + 3.1, -10, {parent: A}); })();
  box(2.6, 3, 2.6, 'wood', 4.4, BF + 1.5, -11, {parent: A, r: 0.08}); cyl(0.25, 0.5, 1.6, 'metal', 4.4, BF + 3.8, -11, {parent: A}); cyl(0.7, 1.2, 1.4, 'lamp', 4.4, BF + 5.0, -11, {parent: A, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
  box(4.4, 8.2, 3.4, 'cabD', 9.6, BF + 4.1, -13.6, {parent: A, r: 0.08}); box(0.12, 7.4, 0.1, 'dark', 9.6, BF + 4.1, -11.8, {parent: A, r: 0.02, cast: false});
  box(3.6, 2.6, 0.2, 'woodDark', -4, BF + 7.2, ZB + 0.2, {parent: A, r: 0.03}); box(3.0, 2.0, 0.15, 'hillMid', -4, BF + 7.2, ZB + 0.36, {parent: A, r: 0.02, cast: false});
  // окна (за ними день или ночь)
  const winM = glow('#9fc8ec');
  for (const [x, y, w, h] of [[-2.5, KF + 6.7, 4.6, 4.8], [4.4, BF + 6.9, 3.6, 3.6]]) { box(w + 0.8, h + 0.8, 0.3, 'white', x, y, ZB + 0.2, {parent: A, r: 0.04}); box(w, h, 0.2, 'glass', x, y, ZB + 0.42, {parent: A, r: 0.02, cast: false, material: winM});
    box(0.22, h, 0.2, 'white', x, y, ZB + 0.62, {parent: A, r: 0.02, cast: false}); box(w, 0.22, 0.2, 'white', x, y, ZB + 0.62, {parent: A, r: 0.02, cast: false}); }
  // кухня: фартук, тумбы, плита, электроплитка, полки, стол, часы, лампа
  for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) box(1.18, 1.18, 0.14, (i + j) % 2 ? 'tile' : 'tileD', 2.0 + i * 1.24, ST + 0.75 + j * 1.24, ZB + 0.16, {parent: A, r: 0.04, cast: false});
  box(4.4, ST - KF - 0.3, 4.6, 'enamel', SX, (ST + KF - 0.3) / 2, SZ, {parent: A, r: 0.15}); box(4.5, 0.3, 4.7, 'dark', SX, ST - 0.15, SZ, {parent: A, r: 0.08});
  box(3.4, 2.2, 0.2, 'glassDark', SX, KF + 1.7, SZ + 2.36, {parent: A, r: 0.08, cast: false}); cyl(0.12, 0.12, 3.2, 'metal', SX, KF + 3.15, SZ + 2.65, {parent: A, rot: [0, 0, Math.PI / 2]});
  const knobs = [-1.4, -0.45, 0.5, 1.45].map((dx, i) => { const g = new THREE.Group(); g.position.set(SX + dx, ST - 0.72, SZ + 2.4); A.add(g); cyl(0.34, 0.34, 0.3, i === 3 ? 'red' : 'dark', 0, 0, 0.1, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 14}); box(0.13, 0.6, 0.16, 'white', 0, 0, 0.34, {parent: g, r: 0.03, cast: false}); return g; });
  const FX = SX + 1.05, FZ = SZ + 0.7;
  for (const [x, z] of [[SX - 1.05, SZ + 0.7], [FX, FZ], [SX - 1.05, SZ - 1.2], [SX + 1.05, SZ - 1.2]]) { cyl(0.55, 0.62, 0.24, 'metal', x, ST + 0.14, z, {parent: A, seg: 16}); cyl(0.4, 0.45, 0.14, 'dark', x, ST + 0.34, z, {parent: A, seg: 16});
    for (const a of [0, 1]) box(a ? 0.13 : 1.9, 0.14, a ? 1.7 : 0.13, 'dark', x, ST + 0.72, z, {parent: A, r: 0.03}); for (const s of [-1, 1]) box(0.13, 0.74, 0.13, 'dark', x + s * 0.88, ST + 0.36, z, {parent: A, r: 0.03}); }
  // чайник на левой задней конфорке
  { const g = new THREE.Group(); g.position.set(SX - 1.05, ST + 0.82, SZ - 1.1); A.add(g); add(blob(1.05, 7, 0.02, 1, 1, 0.85, 1, 2), 'red', 0, 0.8, 0, {parent: g}); cyl(0.5, 0.6, 0.2, 'red', 0, 1.65, 0, {parent: g, seg: 14}); add(new THREE.SphereGeometry(0.17, 8, 6), 'dark', 0, 1.88, 0, {parent: g});
    const sp = cyl(0.14, 0.26, 1.1, 'red', -1.1, 1.0, 0.1, {parent: g}); sp.rotation.z = 0.8; const h = add(new THREE.TorusGeometry(0.85, 0.09, 6, 16, Math.PI), 'dark', 0, 1.35, 0, {parent: g}); }
  // пламя: внутренние голубые язычки
  const flM = glow('#4aa3ff', {transparent: true, opacity: 0.85, depthWrite: false}), flI = glow('#d6f0ff', {transparent: true, opacity: 0.9, depthWrite: false});
  const flames = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const g = new THREE.Group(); g.position.set(FX + Math.cos(a) * 0.52, ST + 0.34, FZ + Math.sin(a) * 0.52); g.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); A.add(g);
    for (const [mt, r, h] of [[flM, 0.23, 1.05], [flI, 0.12, 0.5]]) { const c = new THREE.ConeGeometry(r, h, 7); c.translate(0, h / 2, 0); const m = new THREE.Mesh(c, mt); m.renderOrder = mt === flI ? 9 : 8; m.layers.enable(1); m.userData.noLine = true; g.add(m); } flames.push(g); }
  box(5.6, 4.2, 4.4, 'cab', 10.1, KF + 2.1, SZ, {parent: A, r: 0.08}); box(5.7, 0.34, 4.7, 'counter', 10.1, ST - 0.17, SZ, {parent: A, r: 0.06});
  for (const s of [-1, 1]) { box(2.4, 3.4, 0.16, 'cabD', 10.1 + s * 1.35, KF + 2.2, SZ + 2.28, {parent: A, r: 0.05, cast: false}); cyl(0.09, 0.09, 1.0, 'metal', 10.1 + s * 0.4, KF + 3, SZ + 2.5, {parent: A}); }
  box(4.2, 0.24, 3.4, 'dark', 9.9, ST + 0.14, SZ + 0.3, {parent: A, r: 0.1});
  const elM = std('#3a3436', {emissive: '#ff3a14', emissiveIntensity: 0}); for (const r of [0.45, 0.85, 1.25]) { const m = add(new THREE.TorusGeometry(r, 0.12, 6, 28), 'dark', 9.9, ST + 0.34, SZ + 0.3, {parent: A, material: elM, cast: false}); m.rotation.x = Math.PI / 2; }
  // полка над рабочей зоной
  box(9.4, 0.3, 2, 'wood', 8, KF + 9.0, ZB + 1.1, {parent: A, r: 0.05}); ['jarA', 'jarC', 'jarB', 'cab', 'jarA'].forEach((c, i) => { cyl(0.55, 0.55, 1.3, c, 4.6 + i * 1.7, KF + 9.85, ZB + 1.1, {parent: A, seg: 12}); cyl(0.6, 0.6, 0.2, 'white', 4.6 + i * 1.7, KF + 10.6, ZB + 1.1, {parent: A, seg: 12}); });
  // холодильник: дверь, ручка, огонёк, искра сзади снизу
  box(5, 9, 4.6, 'enamel', -9.2, KF + 4.6, -13.3, {parent: A, r: 0.4}); box(4.7, 2.9, 0.3, 'white', -9.2, KF + 7.4, -10.95, {parent: A, r: 0.15}); box(4.7, 5.3, 0.3, 'white', -9.2, KF + 3.1, -10.95, {parent: A, r: 0.15});
  cyl(0.13, 0.13, 1.8, 'metal', -7.4, KF + 7.2, -10.6, {parent: A}); cyl(0.13, 0.13, 2.6, 'metal', -7.4, KF + 4.0, -10.6, {parent: A});
  const ledM = glow('#4a5560'); box(0.5, 0.28, 0.16, 'dark', -10.6, KF + 8.3, -10.74, {parent: A, r: 0.05, cast: false, material: ledM});
  for (const [x, y, c] of [[-10.4, 4.6, 'red'], [-9.2, 5.0, 'jarA'], [-9.9, 3.5, 'leaf']]) box(0.7, 0.7, 0.12, c, x, KF + y, -10.72, {parent: A, r: 0.05, cast: false});
  const sparkM = glow('#fff2b0', {transparent: true, depthWrite: false}); const spark = new THREE.Group(); spark.position.set(-6.3, KF + 1.6, -10.6); A.add(spark);
  for (let i = 0; i < 7; i++) { const c = new THREE.ConeGeometry(0.11, 1.5, 4); c.translate(0, 0.9, 0); const m = new THREE.Mesh(c, sparkM); m.rotation.z = i / 7 * Math.PI * 2; m.renderOrder = 14; m.userData.noLine = true; spark.add(m); }
  cyl(0.09, 0.09, 1.4, 'dark', -6.4, KF + 1.0, -11, {parent: A}); box(0.7, 0.9, 0.3, 'dark', -6.3, KF + 1.6, -11.0, {parent: A, r: 0.05});
  // стол, чашка, стул, часы, лампа, цветок
  cyl(3.1, 3.1, 0.35, 'wood', -2.6, KF + 3.7, -6.4, {parent: A, seg: 20}); cyl(0.3, 0.4, 3.4, 'woodDark', -2.6, KF + 1.8, -6.4, {parent: A}); cyl(1.4, 1.6, 0.3, 'woodDark', -2.6, KF + 0.2, -6.4, {parent: A, seg: 12});
  cyl(0.45, 0.34, 0.7, 'red', -1.4, KF + 4.25, -5.6, {parent: A, seg: 12}); cyl(0.8, 0.5, 0.5, 'white', -3.6, KF + 4.15, -6.4, {parent: A, seg: 14}); for (const [dx, dz] of [[-0.25, 0], [0.25, 0.1], [0, -0.3]]) add(new THREE.IcosahedronGeometry(0.33, 1), 'jarA', -3.6 + dx, KF + 4.6, -6.4 + dz, {parent: A});
  const chair = new THREE.Group(); { const g = chair; g.position.set(1.0, KF, -3.0); A.add(g); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.25, 2.4, 0.25, 'woodDark', a * 0.9, 1.2, b * 0.9, {parent: g, r: 0.03}); box(2.3, 0.3, 2.3, 'wood', 0, 2.5, 0, {parent: g, r: 0.06}); box(0.25, 2.8, 2.2, 'wood', 1.05, 3.9, 0, {parent: g, r: 0.06}); }
  cyl(0.06, 0.06, 1.8, 'dark', -2.6, KC - 0.9, -6.4, {parent: A}); add(new THREE.ConeGeometry(1.5, 1.2, 14, 1, true), 'red', -2.6, KC - 2.2, -6.4, {parent: A, mat: {side: DS}}); add(new THREE.SphereGeometry(0.5, 12, 8), 'lamp', -2.6, KC - 2.6, -6.4, {parent: A, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}});
  let kLight = null; for (const [y, z, b] of [[KC - 3.4, -5, 60], [BF + 6, -7, 46], [CF + 8.6, -5, 46]]) { const L = new THREE.PointLight('#ffd9a0', b, 40, 1.6); L.position.set(0, y, z); L.userData.base = b; A.add(L); K.lamps.push(L); kLight ??= L; }
  // датчик на стене под потолком и красный клапан на трубе
  const sens = new THREE.Group(); sens.position.set(0.9, KC - 1.5, ZB + 0.4); A.add(sens); box(2.2, 1.5, 0.6, 'white', 0, 0, 0.1, {parent: sens, r: 0.2}); for (let i = 0; i < 4; i++) box(0.1, 0.7, 0.1, 'dark', -0.7 + i * 0.25, 0, 0.45, {parent: sens, r: 0.02, cast: false});
  const senM = glow('#4fae5a'); const senL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), senM); senL.position.set(0.65, 0, 0.45); sens.add(senL);
  const rings = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.7 + i * 0.95, 0.12, 6, 30, Math.PI * 0.7), glow('#e0402c', {transparent: true, depthWrite: false})); m.rotation.z = Math.PI * 1.15; m.position.set(0.6, 0, 0.7); m.renderOrder = 12; sens.add(m); return m; });
  // газовая труба: улица → подвал → плита
  K.pipe([[80, PY, 0.5], [12.4, PY, 0.5]], 0.85, 'gasPipe', {parent: A, rs: 12, n: 10}); for (const x of [18, 28, 45, 56]) cyl(1.08, 1.08, 0.9, 'gasPipe', x, PY, 0.5, {parent: A, rot: [0, 0, Math.PI / 2], seg: 12});
  K.pipe([[13.2, PY, 0.5], [11, PY, 0.5], [11, PY, -14.6], [11, -2, -14.6], [7.6, -2, -14.6], [7.6, 3, -14.6]], 0.42, 'gasPipe', {parent: A, bend: 0.8, rs: 10});
  const valve = new THREE.Group(); valve.position.set(11, -4.4, -14.1); A.add(valve); box(0.4, 0.3, 2.6, 'red', 0, 0, 0.9, {parent: valve, r: 0.1});
  const crack = (() => { const s = new THREE.Shape(); const P = [[-1.1, 0.05], [-0.6, 0.3], [-0.2, 0], [0.25, 0.34], [0.7, 0.02], [1.2, 0.16], [0.7, -0.24], [0.25, 0.02], [-0.2, -0.32], [-0.6, -0.02]]; s.moveTo(...P[0]); P.slice(1).forEach((p) => s.lineTo(...p)); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), glow('#2a1a10', {side: DS})); m.position.set(PX, PY + 0.4, 1.42); m.rotation.x = -0.4; m.renderOrder = 5; A.add(m); return m; })();
  // подвал: котёл, полки с банками, ящики, лампа
  box(4.6, 7, 4, 'cab', -9.6, CF + 3.6, -13.4, {parent: A, r: 0.2}); box(2.4, 1.6, 0.2, 'dark', -9.6, CF + 2.6, -11.3, {parent: A, r: 0.1, cast: false}); cyl(0.5, 0.5, 0.2, 'white', -9.6, CF + 5.4, -11.3, {parent: A, rot: [Math.PI / 2, 0, 0], seg: 16}); cyl(0.6, 0.6, 4.4, 'metal', -9.6, CF + 9.2, -13.4, {parent: A, seg: 12});
  for (const y of [2.4, 5.2, 8.0]) { box(10, 0.3, 2.4, 'wood', 0.5, CF + y, -14.5, {parent: A, r: 0.05}); for (let i = 0; i < 6; i++) { cyl(0.6, 0.6, 1.4, ['jarA', 'jarB', 'jarC'][(i + Math.round(y)) % 3], -3.4 + i * 1.6, CF + y + 0.9, -14.4, {parent: A, seg: 12}); cyl(0.64, 0.64, 0.22, 'white', -3.4 + i * 1.6, CF + y + 1.72, -14.4, {parent: A, seg: 12}); } }
  for (const x of [-4.4, 5.4]) box(0.35, 9.4, 2.4, 'woodDark', x, CF + 4.7, -14.5, {parent: A, r: 0.05});
  box(3.6, 2.8, 3, 'counter', -2.6, CF + 1.5, -5.6, {parent: A, r: 0.08}); for (let i = 0; i < 7; i++) add(blob(0.62, 20 + i, 0.15, 1.2), 'clayR', -3.8 + (i % 4) * 0.8, CF + 3.1, -6.2 + Math.floor(i / 4) * 1.1, {parent: A}); cyl(1.5, 1.3, 3.2, 'barrel', 4.6, CF + 1.6, -5, {parent: A, seg: 14}); cyl(1.56, 1.56, 0.25, 'metal', 4.6, CF + 2.6, -5, {parent: A, seg: 14}); cyl(1.45, 1.45, 0.25, 'wood', 4.6, CF + 3.3, -5, {parent: A, seg: 14});
  // улица: дорога в глубину, сугробы, фонари, соседи, ели
  box(17, 0.5, 120, 'asphalt', PX, 0.12, -61, {parent: A, r: 0.05, cast: false}); for (let i = 0; i < 9; i++) box(0.6, 0.2, 5, 'white', PX, 0.42, -6 - i * 12, {parent: A, r: 0.02, cast: false});
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) add(blob(2.6, i * 3 + s, 0.15, 1.2, 0.9, 0.55, 2.6), 'snow', PX + s * 10.3, 0.5, -5 - i * 12, {parent: A, cast: false});
  const posts = (z, s) => { cyl(0.22, 0.32, 15, 'dark', PX + s * 12.4, 7.5, z, {parent: A}); box(3.4, 0.3, 0.3, 'dark', PX + s * 11, 15, z, {parent: A, r: 0.05}); box(1.6, 0.4, 0.8, 'lamp', PX + s * 9.6, 14.7, z, {parent: A, r: 0.1, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); };
  posts(-6, -1); posts(-44, 1); posts(-80, -1);
  const nb = (P, x, z, ry, o) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(3.4); P.add(g); house(K, 0, -4, 0, Object.assign({parent: g}, o)); };
  nb(A, 68, -38, -0.5, {snow: true}); nb(A, 62, -92, -0.4, {snow: true, wall: 'wallB'}); nb(A, 8, -84, 0.3, {snow: true, wall: 'sand'}); nb(A, -40, -58, 0.4, {snow: true, wall: 'wallK'});
  for (const [x, z, s] of [[-24, -14, 4.6], [-31, -26, 6], [-22, -46, 6.5], [-60, -40, 7], [-52, -84, 8], [20, -44, 4.6], [84, -60, 7], [58, -14, 4.4], [66, -8, 3.6], [22, -110, 7], [90, -20, 6]]) { const g = new THREE.Group(); A.add(g); const n0 = scene.children.length; K.fir(x, 0, z, s, true); while (scene.children.length > n0) g.add(scene.children[n0]); }
  { const g = new THREE.Group(); g.position.set(-20, 0, -3.4); A.add(g); [[0, 1.6, 1.9], [0, 4.2, 1.4], [0, 6.2, 0.95]].forEach(([x, y, r], i) => add(blob(r, 70 + i, 0.05, 1, 1, 0.95, 1, 2), 'snow', x, y, 0, {parent: g})); add(new THREE.ConeGeometry(0.22, 1.2, 7), 'jarA', 0, 6.2, 1.4, {parent: g, rot: [Math.PI / 2, 0, 0]}); cyl(0.7, 0.8, 0.9, 'red', 0, 7.4, 0, {parent: g}); for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.13, 8, 6), 'dark', s * 0.35, 6.5, 0.85, {parent: g}); }
  // мёрзлый слой: ползёт сверху вниз, с кристаллами
  const frM = new THREE.MeshStandardMaterial({color: '#cfe9f7', emissive: '#7db6dc', emissiveIntensity: 0.25, transparent: true, opacity: 0.93, depthWrite: false, roughness: 0.5}); const frs = [];
  for (const [a, b] of [[HX + 0.6, 80], [-80, -HX - 0.6]]) { const g = new THREE.PlaneGeometry(b - a, 1); g.translate((a + b) / 2, -0.5, 0); const m = new THREE.Mesh(g, frM); m.position.set(0, -0.75, 0.22); m.renderOrder = 3; m.receiveShadow = true; A.add(m); frs.push(m); }
  const crys = []; { const r = rnd(61); for (let i = 0; i < 90; i++) { let x = -46 + r() * 108; if (Math.abs(x) < 14.6) continue; const u = r(); const m = add(new THREE.OctahedronGeometry(0.34 + r() * 0.34, 0), 'ice', x, -1.2 - u * 3.0, 0.5, {parent: A, cast: false, material: std('#f2fbff', {emissive: '#a9d8f2', emissiveIntensity: 0.35, roughness: 0.3})}); m.scale.z = 0.5; m.rotation.z = r() * 3; m.userData.u = u; crys.push(m); } }

  // газ на кухне
  const NK = 300, kg = dots(NK, BLUE, A, 0.17), ks = dots(NK, GREEN, A, 0.2), KD = []; { const r = rnd(12); for (let i = 0; i < NK; i++) KD.push({x: -11.6 + r() * 23.2, z: -14.6 + r() * 13.6, h: r(), g: Math.pow(i / NK, 1), p: r() * 6.28}); }
  const layM = new THREE.MeshBasicMaterial({color: BLUE, transparent: true, opacity: 0.2, depthWrite: false, side: DS});
  const lay = (() => { const g = new THREE.PlaneGeometry(2 * HX - 1.4, 1); g.translate(0, -0.5, 0); const m = new THREE.Mesh(g, layM); m.position.set(0, KC - 0.05, -0.6); m.renderOrder = 10; m.userData.noLine = true; A.add(m); return m; })();
  // шкала: 1 % — нос, 5 % — взрыв (столбик растёт сверху вниз вместе со слоем)
  const scale = new THREE.Group(); scale.position.set(-6.6, KC - 0.4, -1.6); A.add(scale);
  box(1.7, 9.8, 0.3, 'white', 0, -4.9, 0, {parent: scale, r: 0.1, cast: false}); const barM = glow(GREEN); const bar = new THREE.Mesh((() => { const g = new THREE.BoxGeometry(1.1, 1, 0.2); g.translate(0, -0.5, 0); return g; })(), barM); bar.position.set(0, -0.3, 0.3); scale.add(bar);
  for (let i = 1; i <= 5; i++) box(1.7, 0.14, 0.2, i === 5 ? 'red' : 'dark', 0, -0.3 - i * 1.84, 0.42, {parent: scale, r: 0.02, cast: false}); 
  // взрыв: огненные комья и дым — вылетают из кухни вправо и вверх
  const fireN = 120, fires = []; { const r = rnd(91); for (let i = 0; i < fireN; i++) { const m = new THREE.Mesh(blob(1.5, i * 2.3, 0.25, 1.5), new THREE.MeshBasicMaterial({color: '#ffb23c'})); m.visible = false; m.layers.enable(1); m.userData = {noLine: true, x: -10 + r() * 21, y: KF + 1.5 + r() * 8.5, z: -14 + r() * 12, vx: 5 + r() * 19, vy: 1 + r() * 9, d: r() * 0.25, s: 0.45 + r() * 0.75, l: 0.6 + r() * 0.9}; A.add(m); fires.push(m); } }
  const smk = []; { const r = rnd(92); for (let i = 0; i < 16; i++) { const m = add(blob(2.2, i * 5.1, 0.2, 1.4), 'smoke', 0, 0, 0, {parent: A, cast: false, material: std('#5b5458', {roughness: 1})}); m.visible = false; m.userData = {x: 10 + r() * 9, y: 4 + r() * 6, z: -12 + r() * 9, vx: 2 + r() * 3, vy: 4 + r() * 4, d: 0.35 + r() * 0.8, s: 0.7 + r() * 0.8}; smk.push(m); } }
  const sootM = new THREE.MeshBasicMaterial({color: '#2b2326', transparent: true, opacity: 0, depthWrite: false}); const soot = new THREE.Mesh(new THREE.PlaneGeometry(2 * HX - 1.4, KC - KF), sootM); soot.position.set(0, (KC + KF) / 2, -0.4); soot.renderOrder = 11; soot.userData.noLine = true; A.add(soot);

  // утечка под улицей: вверх до мёрзлого слоя → вдоль трубы → в подвал
  const NL = 230, lb = dots(NL, BLUE, A, 0.24), lg = dots(NL, GREEN, A, 0.26), LD = []; { const r = rnd(44); for (let i = 0; i < NL; i++) LD.push({g: i / NL * 0.5, y: -5.3 - r() * 5.0, bx: -11 + r() * 21, by: CF + 2 + r() * 8.6, bz: -13.6 + r() * 12.4, stick: 16 + r() * 17, up: -5.1 - r() * 0.9, jx: (r() - 0.5) * 7, p: r() * 6.28}); }
  const leakPos = (d, a, out) => { // a 0..1
    if (a < 0.2) { const k = sm(a / 0.2); out.set(lerp(PX, PX + d.jx * 0.8, k), lerp(PY + 0.8, d.up, k), 1.7); }
    else if (a < 0.75) { const k = (a - 0.2) / 0.55; out.set(lerp(PX + d.jx * 0.8, 13.4, k), lerp(d.up, lerp(d.y, -6.6, sm((k - 0.75) * 4)), sm(k * 1.4)) + 0.35 * Math.sin(k * 9 + d.p), 1.7); }
    else { const k = sm((a - 0.75) / 0.25); out.set(lerp(13.4, d.bx, k), lerp(-6.6 , d.by, k), lerp(1.7, d.bz, sm(k * 2))); }
    return out; };

  // ════════ B. СТАНЦИЯ ════════
  field(B, 'snow', 'hillMid', 'hillFar', ['snow', 'topsoil', 'loam', 'clayR', 'stoneL', 'deepR'], wave, [], 110);
  const glassM = new THREE.MeshStandardMaterial({color: '#dcebf2', transparent: true, opacity: 0.28, depthWrite: false, roughness: 0.15, side: DS});
  const TY = 6, TR = 2.4;
  { const g = new THREE.CylinderGeometry(TR, TR, 26, 28, 1, true); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, glassM); m.position.set(3, TY, 0); m.renderOrder = 12; B.add(m);
    const gb2 = new THREE.CylinderGeometry(TR + 0.05, TR + 0.05, 26, 28, 1, true, Math.PI, Math.PI); gb2.rotateZ(Math.PI / 2); const m2 = new THREE.Mesh(gb2, new THREE.MeshStandardMaterial({color: '#9fc3da', side: DS, roughness: 0.6})); m2.position.set(3, TY, 0); B.add(m2); for (const x of [-4.5, 7.5]) { const k = add(new THREE.TorusGeometry(TR + 0.1, 0.22, 8, 36), 'steelB', x, TY, 0, {parent: B}); k.rotation.y = Math.PI / 2; } }
  K.pipe([[-90, TY, 0], [-10, TY, 0]], TR, 'gasPipe', {parent: B, rs: 20, n: 8}); K.pipe([[16, TY, 0], [19, TY, 0], [19, -70, 0]], TR, 'gasPipe', {parent: B, rs: 20, bend: 1.6}); for (const x of [-10, 16]) for (const d of [-0.5, 0.5]) cyl(TR + 0.8, TR + 0.8, 0.7, 'steelB', x + d, TY, 0, {parent: B, rot: [0, 0, Math.PI / 2], seg: 24});
  for (const x of [-22, -10, 16]) { box(2.2, 3.6, 5, 'concrete', x, 1.7, 0, {parent: B, r: 0.1}); add(blob(2.2, x, 0.15, 1.2, 1.7, 0.4, 1.2), 'snow', x, 0.3, 3, {parent: B, cast: false}); }
  // бочка с вонью, окошко уровня, вентиль, трубка с каплей
  cyl(4.2, 4.2, 8.6, 'stink', 0, 19.4, 0, {parent: B, seg: 22}); for (const y of [15.6, 19.4, 23.2]) cyl(4.36, 4.36, 0.5, 'leafDark', 0, y, 0, {parent: B, seg: 22}); cyl(4.4, 4.4, 0.4, 'snow', 0, 24.0, 0, {parent: B, seg: 22, cast: false});
  for (const [x, z] of [[-6.4, -3.6], [6.4, -3.6]]) box(0.7, 15, 0.7, 'steelB', x, 7.6, z, {parent: B, r: 0.05}); box(14, 0.6, 9, 'steelB', 0, 14.8, 0, {parent: B, r: 0.08});
  cyl(0.55, 0.55, 3.0, 'steelB', 0, 13.2, 0, {parent: B, seg: 14}); add(new THREE.SphereGeometry(0.95, 14, 10), 'steelB', 0, 12.0, 0, {parent: B}); cyl(0.42, 0.42, 1.4, 'steelB', 0, 11.0, 0, {parent: B, seg: 14});
  cyl(0.62, 0.42, 0.5, 'dark', 0, 10.4, 0, {parent: B, seg: 14}); { const g = new THREE.CylinderGeometry(0.95, 0.95, 2.2, 18, 1, true); const m = new THREE.Mesh(g, glassM); m.position.set(0, 9.3, 0); m.renderOrder = 12; B.add(m); }
  const wheel = new THREE.Group(); wheel.position.set(0, 12.4, 1.7); B.add(wheel); cyl(0.16, 0.16, 1.2, 'metal', 0, 0, -0.5, {parent: wheel, rot: [Math.PI / 2, 0, 0]}); add(new THREE.TorusGeometry(1.15, 0.17, 8, 22), 'red', 0, 0, 0, {parent: wheel}); for (let i = 0; i < 3; i++) box(2.2, 0.2, 0.16, 'red', 0, 0, 0, {parent: wheel, r: 0.04}).rotation.z = i * Math.PI / 3;
  const dropM = std('#8ccc22', {roughness: 0.2, emissive: '#5a9a10', emissiveIntensity: 0.35, flatShading: false}); const drop = add(new THREE.SphereGeometry(0.42, 14, 12), 'stink', 0, 10, 0, {parent: B, material: dropM, cast: false});
  // будка станции, забор, ели
  { const g = new THREE.Group(); g.position.set(-14, 0, -26); B.add(g); box(18, 9, 12, 'brickH', 0, 4.5, 0, {parent: g, r: 0.1}); box(20, 0.8, 14, 'steelB', 0, 9.4, 0, {parent: g, r: 0.1}); box(19.6, 0.7, 13.6, 'snow', 0, 10.2, 0, {parent: g, r: 0.3, cast: false}); box(3.4, 6.4, 0.3, 'cabD', -4.6, 3.3, 6.1, {parent: g, r: 0.05}); box(4, 3, 0.3, 'glass', 3.6, 5, 6.1, {parent: g, r: 0.05, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}}); box(4.6, 0.3, 0.5, 'white', 3.6, 3.3, 6.3, {parent: g, r: 0.05}); }
  for (const [x, z, s] of [[14, -40, 6.5], [22, -52, 7], [-36, -46, 7], [-46, -30, 6], [62, -34, 6.5], [70, -50, 8], [6, -64, 7], [84, -30, 6]]) { const n0 = scene.children.length; K.fir(x, 0, z, s, true); while (scene.children.length > n0) B.add(scene.children[n0]); }
  // дом из газа: 3 этажа, 10 × 10 × 10 м — каркас и точки
  const GW = 24, GH = 26, gx0 = GLX - GW / 2, gx1 = GLX + GW / 2; const fr = (w, h, d, x, y, z) => box(w, h, d, 'white', x, y, z, {parent: B, r: 0.05});
  for (const x of [gx0, gx1]) for (const z of [-0.6, -14.6]) fr(0.7, GH, 0.7, x, GH / 2, z); for (const y of [0.5, GH / 3, GH * 2 / 3, GH]) { for (const z of [-0.6, -14.6]) fr(GW, 0.6, 0.6, GLX, y, z); for (const x of [gx0, gx1]) fr(0.6, 0.6, 14, x, y, -7.6); }
  for (let f = 0; f < 3; f++) for (let i = 0; i < 3; i++) { if (f === 0 && i === 1) { box(3.6, 6.4, 0.2, 'door', GLX, 3.7, -0.8, {parent: B, r: 0.05}); continue; } const x = GLX - 7.6 + i * 7.6, y = f * GH / 3 + 4.8; for (const s of [-1, 1]) { box(0.3, 4.2, 0.3, 'cabD', x + s * 2, y, -0.4, {parent: B, r: 0.03}); box(4.3, 0.3, 0.3, 'cabD', x, y + s * 2.1, -0.4, {parent: B, r: 0.03}); } }
  { const s = new THREE.Shape(); s.moveTo(-GW / 2 - 1.4, 0); s.lineTo(GW / 2 + 1.4, 0); s.lineTo(0, 0.01); }
  box(GW + 2, 0.7, 16.4, 'roof', GLX, GH + 0.65, -7.6, {parent: B, r: 0.1});
  // ложка
  const spoon = new THREE.Group(); spoon.position.set(GLX - 5, GH + 8.4, 1.5); B.add(spoon); const spM = std('#c9d1d8', {roughness: 0.25, metalness: 0.35, side: DS, flatShading: false});
  { const g = new THREE.SphereGeometry(3, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); g.scale(1.35, 0.55, 1); add(g, 'metal', 0, 0, 0, {parent: spoon, material: spM}); const h = K.tube([[3.9, 0, 0], [6.5, 0.7, 0], [10, 1.5, 0], [14, 1.7, 0]], 0.36, 'metal', {parent: spoon, material: spM}); }
  const liq = (() => { const g = new THREE.CircleGeometry(2.8, 24); g.scale(1.35, 1, 1); const m = add(g, 'stink', 0, -0.25, 0, {parent: spoon, material: dropM, cast: false}); m.rotation.x = -Math.PI / 2; return m; })();
  const pour = [0, 1, 2, 3, 4, 5].map((i) => add(new THREE.SphereGeometry(0.55, 12, 10), 'stink', 0, 0, 0, {parent: B, material: dropM, cast: false}));
  const NG = 340, gb = dots(NG, BLUE, B, 0.3), gg = dots(NG, GREEN, B, 0.33), GD = []; { const r = rnd(71); for (let i = 0; i < NG; i++) GD.push({x: gx0 + 1.2 + r() * (GW - 2.4), y: 1.4 + r() * (GH - 2.8), z: -13.6 + r() * 12, p: r() * 6.28}); }
  const NP = 170, pb = dots(NP, BLUE, B, 0.17), pg = dots(NP, GREEN, B, 0.2), PD = []; { const r = rnd(72); for (let i = 0; i < NP; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 2.0; PD.push({u: i / NP, y: Math.cos(a) * rr, z: Math.sin(a) * rr, p: r() * 6.28, d: r()}); } }

  // ════════ C. ШКОЛА, ТЕХАС ════════
  const CW = 18, CY0 = -5.6; field(Cg, 'grassT', 'hillMid', 'hillFar', ['grassT', 'topsoil', 'clayR', 'loam', 'stoneL', 'deepR'], wave, [{x0: -CW, x1: CW, y0: CY0 - 0.6, y1: 0.01}]);
  box(2 * CW, 0.6, 20, 'cellarD', 0, CY0 - 0.3, -10.2, {parent: Cg, r: 0.05}); box(2 * CW, -CY0, 0.8, 'cellar', 0, CY0 / 2, -20.4, {parent: Cg, r: 0.05}); for (const s of [-1, 1]) box(0.8, -CY0, 20, 'cellar', s * (CW - 0.4), CY0 / 2, -10.2, {parent: Cg, r: 0.05});
  for (let i = 0; i < 5; i++) for (const z of [-4, -14]) box(1.2, -CY0, 1.2, 'brickH', -13 + i * 6.5, CY0 / 2, z, {parent: Cg, r: 0.05});
  box(2 * CW + 0.8, 0.9, 21, 'concrete', 0, 0.35, -10.3, {parent: Cg, r: 0.05}); box(2 * CW, 15, 20, 'schoolB', 0, 8.2, -10.6, {parent: Cg, r: 0.08}); box(2 * CW + 1, 1, 21, 'trimS', 0, 16.1, -10.6, {parent: Cg, r: 0.08}); box(2 * CW + 0.2, 0.5, 0.4, 'trimS', 0, 8.3, -0.45, {parent: Cg, r: 0.05});
  box(9, 18.5, 2, 'schoolB', 0, 10, -0.9, {parent: Cg, r: 0.08}); { const s = new THREE.Shape(); s.moveTo(-5.2, 0); s.lineTo(5.2, 0); s.lineTo(0, 3.4); s.closePath(); add(new THREE.ExtrudeGeometry(s, {depth: 2.4, bevelEnabled: false}), 'trimS', 0, 19.2, -2, {parent: Cg}); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let f = 0; f < 2; f++) { const x = s * (6.9 + i * 4.1), y = 4.6 + f * 7.2; box(2.9, 4.6, 0.3, 'trimS', x, y, -0.5, {parent: Cg, r: 0.04}); box(2.3, 4.0, 0.3, 'glassDark', x, y, -0.3, {parent: Cg, r: 0.03, cast: false}); box(0.2, 4, 0.2, 'trimS', x, y, -0.05, {parent: Cg, r: 0.02, cast: false}); box(2.3, 0.2, 0.2, 'trimS', x, y, -0.05, {parent: Cg, r: 0.02, cast: false}); }
  box(4.6, 6.6, 0.3, 'trimS', 0, 4.2, 0.25, {parent: Cg, r: 0.05}); for (const s of [-1, 1]) box(1.8, 5.8, 0.3, 'door', s * 1.0, 3.9, 0.45, {parent: Cg, r: 0.04}); 
  { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f3e7cd'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#4a3020'; x.font = 'bold 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SCHOOL', 256, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    box(8, 2.2, 0.3, 'trimS', 0, 10.4, 0.25, {parent: Cg, r: 0.05}); const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.85), new THREE.MeshBasicMaterial({map: t})); m.position.set(0, 10.4, 0.56); Cg.add(m); }
  // колокол в проёме, вышки на горизонте, деревья
  add(new THREE.SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'jarA', 0, 14.2, 0.4, {parent: Cg}); cyl(1.1, 1.35, 0.8, 'jarA', 0, 13.8, 0.4, {parent: Cg, seg: 14});
  for (const [x, z, h] of [[-46, -52, 30], [44, -60, 32], [-70, -90, 32], [30, -110, 34], [74, -84, 30], [-24, -120, 34]]) { const g = new THREE.Group(); g.position.set(x, 1, z); Cg.add(g); const leg = (a, b) => { const p = V3(a), q = V3(b), d = q.clone().sub(p); const m = add(new THREE.CylinderGeometry(0.34, 0.34, d.length(), 5), 'woodDark', 0, 0, 0, {parent: g}); m.position.copy(p.add(q).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    const w = (y) => 5.4 * (1 - y / h) + 0.9 * (y / h); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) leg([a * w(0), 0, b * w(0)], [a * w(h), h, b * w(h)]); for (let k = 0; k < 4; k++) { const y0 = h * k / 4, y1 = h * (k + 1) / 4; for (const b of [-1, 1]) { leg([-w(y0), y0, b * w(y0)], [w(y1), y1, b * w(y1)]); leg([-w(y1), y1, b * w(y1)], [w(y1), y1, b * w(y1)]); } } box(3, 1.4, 3, 'woodDark', 0, h + 0.6, 0, {parent: g, r: 0.05}); }
  for (const [x, z, h, sd] of [[-27, -12, 8, 5], [28, -16, 9, 6], [-36, -34, 9, 7]]) { const n0 = scene.children.length; K.tree(x, 0, z, h, 3.4, sd); while (scene.children.length > n0) Cg.add(scene.children[n0]); }
  K.pipe([[-90, -10, 0.5], [-24, -10, 0.5], [-24, -3.4, 0.5], [-16.4, -3.4, 0.5]], 0.8, 'gasPipe', {parent: Cg, bend: 1.4, rs: 12}); { const e = cyl(1.1, 1.1, 0.8, 'gasPipe', -16.8, -3.4, 0.5, {parent: Cg, rot: [0, 0, Math.PI / 2], seg: 14}); }
  const NC = 300, cb = dots(NC, BLUE, Cg, 0.26), cgD = dots(NC, GREEN, Cg, 0.3), CD = []; { const r = rnd(81); for (let i = 0; i < NC; i++) CD.push({x: -16 + r() * 32.4, y: CY0 + 0.7 + r() * 4.4, z: -18 + r() * 17.6, g: i / NC, p: r() * 6.28}); }

  const clouds = [cloud(sky, -120, 95, -300, 10, 61), cloud(sky, 60, 120, -330, 13, 62), cloud(sky, 170, 85, -290, 9, 63)];
  const cB = new THREE.Color(BLUE), cO = new THREE.Color('#ff8a2a'), v = new THREE.Vector3(), cDay = new THREE.Color('#a9d2f2'), cNight = new THREE.Color('#22375f');
  const fc = [new THREE.Color('#fff0b0'), new THREE.Color('#ff9a2c'), new THREE.Color('#c9421c'), new THREE.Color('#4a3b3c')];

  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0);
    A.visible = loc === 0; B.visible = loc === 1; Cg.visible = loc === 2;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    chim(loc === 0 ? t : 0, loc === 0 ? 1 : 0);
    if (loc === 0) {
      winM.color.copy(cDay).lerp(cNight, cl(q.wn ?? 0));
      quilt.scale.set(1, 1 + 0.05 * Math.sin(t * 1.5), 1);
      const fl = cl(q.fl ?? 0); flames.forEach((g, i) => { g.visible = fl > 0.02; g.scale.set(1, Math.max(0.01, fl * (0.9 + 0.1 * Math.sin(t * 5 + i * 2.4))), 1); });
      const lkK = cl(q.leak ?? 0), kn = Math.max(sm(cl(q.knob ?? 0)), fl); knobs[3].rotation.z = -1.5 * kn;
      const dep = 0.5 + 9.2 * lkK, smq = cl(q.sm ?? 0);
      KD.forEach((d, i) => { const a = (lkK - d.g * 0.94) / 0.045; const on = cl(a * 3) * (lkK > 0.001 ? 1 : 0), k1 = sm(cl(a)), k2 = sm(cl(a - 0.75));
        const yR = KC - 0.45 - d.h * dep; const x = lerp(FX, lerp(FX + Math.sin(d.p) * 0.9, d.x, k2), k1) + 0.25 * Math.sin(t * 0.7 + d.p), z = lerp(FZ, lerp(FZ + 0.8, d.z, k2), k1), y = lerp(ST + 0.6, yR, k1) + 0.18 * Math.sin(t * 0.9 + d.p * 2);
        kg.set(i, x, y, z, on); ks.set(i, x + 0.34, y + 0.22, z + 0.1, on * smq * (i % 2 ? 1 : 0)); }); kg.done(); ks.done();
      const hot = cl(q.hot ?? 0); lay.visible = lkK > 0.004; lay.scale.y = Math.max(0.01, dep * sm(lkK * 12)); layM.color.copy(cB).lerp(cO, hot); layM.opacity = 0.13 + 0.2 * hot;
      const gz = cl(q.gz ?? 0); scale.visible = gz > 0.01; scale.scale.set(gz, gz, 1); bar.scale.y = Math.max(0.05, 1.84 * (q.pc ?? 1)); barM.color.set((q.pc ?? 1) > 4.6 ? '#d84a3a' : GREEN);
      const co = cl(q.cold ?? 0); ledM.color.set(co > 0.5 ? '#6dff8a' : '#4a5560'); const sk = cl(q.spk ?? 0); spark.visible = sk > 0.02; spark.scale.setScalar(Math.max(0.01, sk * (1 + 0.12 * Math.sin(t * 9))));
      // взрыв
      const bo = Math.max(0, q.bo ?? 0);
      chunks.forEach((m) => { const d = m.userData, tau = Math.min(bo, d.tl); m.position.set(d.p0.x + d.vx * tau, d.p0.y + d.vy * tau - d.g * tau * tau / 2, d.p0.z + d.vz * tau); m.rotation.set(d.w[0] * tau, d.w[1] * tau, d.w[2] * tau); });
      fires.forEach((m) => { const d = m.userData, a = (bo - d.d) / d.l; m.visible = bo > 0 && a > 0 && a < 1; if (!m.visible) return; const e = 1 - Math.pow(1 - a, 2.2), sc = Math.max(0.02, d.s * Math.sin(Math.PI * Math.pow(a, 0.6)) * 1.5), R = 1.9 * sc, x = d.x + d.vx * e, y = d.y + d.vy * e, out = sm((x - HX - R) / 3); m.position.set(x, Math.max(KF + R, lerp(Math.min(y, KC - R), y, out)), Math.min(-R, d.z + e * 2)); m.scale.setScalar(sc); m.rotation.set(d.x + a, d.y + a, 0);
        const c = a * 3, i = Math.min(2, Math.floor(c)); m.material.color.copy(fc[i]).lerp(fc[i + 1], c - i); });
      smk.forEach((m) => { const d = m.userData, a = Math.max(0, bo - d.d); m.visible = a > 0; if (!m.visible) return; m.position.set(d.x + d.vx * a, d.y + d.vy * a, d.z); m.scale.setScalar(Math.max(0.02, d.s * (1 - Math.exp(-a * 1.3)) * 1.5)); m.rotation.set(d.x + a * 0.3, d.y, 0); });
      const bk = sm(cl((bo - 0.2) / 0.8)); sootM.opacity = 0.6 * bk; soot.visible = bo > 0.2; kLight.intensity *= 1 - 0.9 * bk; chair.rotation.z = 1.52 * sm(cl((bo - 0.1) / 0.45)); chair.position.y = KF + 1.2 * sm(cl((bo - 0.1) / 0.45)); if (bo > 0) { layM.color.set('#ff9a3a'); layM.opacity = 0.5 * Math.max(0, 1 - bo * 1.4); lay.visible = layM.opacity > 0.01; kg.m.visible = bo < 0.12; } else kg.m.visible = true;
      // мороз и утечка
      const f = cl(q.fr ?? 0); frs.forEach((m) => { m.visible = f > 0.01; m.scale.y = Math.max(0.01, 3.7 * f); }); crys.forEach((m) => { const s = sm((f - m.userData.u * 0.85) * 7); m.visible = s > 0.02; m.scale.set(Math.max(0.01, s), Math.max(0.01, s), Math.max(0.01, 0.5 * s)); });
      const ck = cl(q.crk ?? 0); crack.visible = ck > 0.02; crack.scale.set(1.5 * Math.max(0.01, ck), 1.5 * Math.max(0.01, ck), 1);
      const lk = q.lk ?? 0; LD.forEach((d, i) => { const a = (lk - d.g) / 0.5, on = lk > 0.001 ? cl(a * 14) : 0, aa = cl(a); leakPos(d, aa, v); const bx = 0.2 * Math.sin(t * 0.9 + d.p), by = 0.2 * Math.cos(t * 0.8 + d.p); lb.set(i, v.x + bx, v.y + by, v.z, on);
        if (i % 2) { lg.set(i, 0, 0, 0, 0); return; } if (v.x < d.stick && aa >= 0.2) { const k = cl((d.stick - 13.4) / (PX + d.jx * 0.8 - 13.4)); leakPos(d, 0.2 + 0.55 * (1 - k), v); lg.set(i, v.x + 0.45, v.y + 0.3, v.z + 0.1, on); } else lg.set(i, v.x + 0.45 + bx, v.y + 0.3 + by, v.z + 0.1, on); }); lb.done(); lg.done();
      // датчик, клапан, электроплитка
      const se = cl(q.sen ?? 0); sens.visible = se > 0.02; sens.scale.setScalar(Math.max(0.01, se)); const al = cl(q.al ?? 0); senM.color.set(al > 0.5 ? '#ff3a24' : '#4fae5a'); rings.forEach((m, i) => { m.visible = al > 0.3; m.material.opacity = al * (0.35 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 5 - i * 1.1), 2)); });
      valve.rotation.y = 1.57 * sm(cl(q.shut ?? 0)); elM.emissiveIntensity = 1.5 * cl(q.el ?? 0);
    } else if (loc === 1) {
      const dr = cl(q.dr ?? 1), off = q.off ?? 0; wheel.rotation.z = -4 * sm(cl(q.vl ?? 0));
      const c = (t * 0.8) % 1; const hang = Math.min(1, c / 0.55), fall = Math.max(0, (c - 0.55) / 0.45); drop.visible = dr > 0.5; drop.position.y = 10.0 - (10.0 - TY - 1.2) * fall * fall; drop.scale.set(hang, hang * (1 + 0.35 * Math.min(1, fall * 4)), hang); if (fall > 0.96) drop.visible = false;
      const vX = 3.4; PD.forEach((d, i) => { const L = 26, x = -10 + ((d.u * L + t * vX) % L), ed = cl((x + 10) / 0.8) * cl((16 - x) / 0.8); const y = TY + d.y + 0.12 * Math.sin(t + d.p); pb.set(i, x, y, d.z, ed);
        const seen = x > 0.4 + d.d * 2.4 && x > off * vX; const k = seen ? cl((x - 0.4 - d.d * 2.4) / 1.2) * (off > 0 ? cl((x - off * vX) / 0.8) : 1) : 0; pg.set(i, x + 0.25, lerp(TY + 1.6, y + 0.24, k), d.z + 0.1, i % 3 ? k * ed : 0); }); pb.done(); pg.done();
      const sp = cl(q.sp ?? 0), gh = cl(q.gh ?? 0); spoon.rotation.z = 0.5 * sm(sp); liq.scale.setScalar(Math.max(0.05, 1 - 0.75 * sm(cl(q.gh ?? 0) * 1.3)));
      pour.forEach((m, i) => { const u = (t * 0.9 + i / 6) % 1; m.visible = sp > 0.85 && gh < 0.75 && u > 0.02; m.position.set(GLX - 8.7, GH + 6.6 - u * u * 6.4, 1.2); m.scale.setScalar(0.6 + 0.4 * u); });
      GD.forEach((d, i) => { const x = d.x + 0.35 * Math.sin(t * 0.6 + d.p), y = d.y + 0.3 * Math.cos(t * 0.7 + d.p); gb.set(i, x, y, d.z, 1); const dist = Math.hypot(d.x - (GLX - 8.7), GH - d.y) / 36; gg.set(i, x + 0.5, y + 0.36, d.z + 0.1, i % 2 ? sm((gh * 1.25 - dist) * 5) : 0); }); gb.done(); gg.done();
    } else {
      const cs = cl(q.cs ?? 0), cm = cl(q.csm ?? 0); CD.forEach((d, i) => { const a = cl((cs - d.g * 0.85) / 0.15), k = sm(a); const x = lerp(-16.2, d.x, k) + 0.25 * Math.sin(t * 0.7 + d.p), y = lerp(-3.4, d.y, k) + 0.2 * Math.cos(t * 0.8 + d.p), z = lerp(0.2, d.z, k); cb.set(i, x, y, z, cs > 0.001 ? cl(a * 5) : 0);
        cgD.set(i, x + 0.42, y + 0.3, z + 0.1, i % 2 ? cl(a * 5) * sm((cm * 1.3 - (d.x + 17) / 36) * 4) : 0); }); cb.done(); cgD.done();
    }
  };
  return {animate, wins: K.wins, lamps: K.lamps};
}
