// @ts-nocheck
// Мир «Ондоль — пол топят дымом» (19.12, «Энциклопедия!»), 1 ед. = 1 м, каркас badgir. Корейский дом зимой в разрезе (срез z=0).
// Слева кухня (пол на земле) с топкой-агунги и котлом, справа комната на каменном цоколе: под полом каналы (корэ) вдоль x,
// сверху каменные плиты (кудыль) → глина → бумага с маслом. Дым: топка → каналы → короб → отдельная труба справа (культтук).
// q: t, lid (0 закрыт → 1 убран), fire (огонь 0..1), smk (стрелки дыма 0..1), heat (камни нагреты 0..1), warm (тепло вверх в комнату 0..1),
//    steam (пар над котлом 0..1), chim (дым из трубы 0..1), pipes (трубы с водой вместо дыма 0..1), lay (слои глина/бумага прозрачнее 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
export const SKYFOLLOW = true;
const G0 = 0.5;
export function S(x, z) {
  const far = sm((Math.hypot(x, z + 20) - 50) / 60);
  return G0 + far * (0.8 * vnoise(x * 0.05, 1, z * 0.05) + 0.25 * vnoise(x * 0.2, 2, z * 0.2));
}
// кухня x −8..−3, комната x −3..7.5, дом z −8..0; топка x −4.6..−3; труба x 9.6..10.8
const FY0 = 1.62, FY1 = 1.82, CY1 = 1.95, PY1 = 2.0; // плиты, глина, бумага (пол комнаты = 2.0)
const CHX = 10.2, CHZ = -0.6, CHTOP = 5.6;
const COL = {wallW: '#f3ede0', post: '#6e4a33', beam: '#8a5a3a', roofT: '#4c535c', roofD: '#3a4048', stoneF: '#a9a39a', stoneD: '#8e877e', slab: '#9b958c',
  clayL: '#c98e62', paper: '#e2b866', dirt: '#8a6a52', soilC: '#7a5a48', frost: '#8c7262', hillMid: '#c3ceda', hillFar: '#a9b9cc', onggi: '#6b3f2a', onggiL: '#8a5236',
  quilt: '#d8606a', quilt2: '#5f8fc0', quilt3: '#e8c25a', soban: '#a0623a', pot: '#2d2a28', potL: '#4a4440', ember: '#ff6a24', ember2: '#ffb347', persim: '#f08a2a', pipeR: '#d24a3a', snowG: '#eef2f7'};
export const T = {
  house: [0, 7.6, -4], chim: [CHX, CHTOP + 0.3, CHZ], fire: [-3.85, 1.0, -0.6], pot: [-3.85, 2.35, -1.4], flue: [1.5, 1.15, -0.5], slab: [3, FY1 - 0.05, -0.1],
  clay: [4.6, CY1 - 0.06, -0.1], paper: [5.6, PY1 + 0.02, -0.6], duct: [8.6, 1.2, -0.5], hot: [-2.2, PY1 + 0.05, -2.2], room: [2, 3.2, -4], wood: [-7, 1.2, -6],
  jars: [-12.5, 1.6, -3], mat: [-0.3, 2.1, -5.85], pipes: [2.5, 1.9, -2.5], cold: [6.6, PY1 + 0.05, -2.2],
};
export const ORBITS = {
  hook: {c: [-0.5, 2.4, -3], r: [32, 23], h: [9, 2.2], a: [-110, 0], fov: 42},
  mid: {c: [-0.5, 2.4, -3], r: [22, 22], h: [5, 4], a: [40, -35], fov: 42},
  fin: {c: [-0.5, 2.4, -3], r: [23, 32], h: [2.2, 9], a: [0, -110], fov: 42},
};
const oAt = (o, k) => { const a = o.a[k] * Math.PI / 180; return {pos: [o.c[0] + o.r[k] * Math.sin(a), o.c[1] + o.h[k], o.c[2] + o.r[k] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
export const CAMS = {
  hookStart: oAt(ORBITS.hook, 0), hookEnd: oAt(ORBITS.hook, 1), midStart: oAt(ORBITS.mid, 0), midEnd: oAt(ORBITS.mid, 1), finEnd: oAt(ORBITS.fin, 1),
  ext: {pos: [-15, 4.5, 24], look: [1, 4, -4], fov: 42},
  ext2: {pos: [-5, 8, 33], look: [2, 4.5, -4], fov: 42},
  village: {pos: [18, 24, 44], look: [0, 3, -42], fov: 44},
  front: {pos: [0.5, 5, 32], look: [0.5, 3, -3], fov: 42},
  kitch: {pos: [-5.4, 2.9, 8.5], look: [-3.9, 1.45, -1.2], fov: 42},
  flue: {pos: [0.5, 2.6, 7.5], look: [1.0, 1.9, -1], fov: 42},
  slab: {pos: [3.6, 2.7, 6.5], look: [3.6, 1.8, -1], fov: 42},
  lay: {pos: [5.0, 2.6, 5.0], look: [5.0, 2.0, -0.6], fov: 42},
  chim: {pos: [5.5, 3.8, 16], look: [8.8, 3.2, -1], fov: 42},
  room: {pos: [2, 4.6, 16], look: [2, 2.6, -4], fov: 42},
  hot: {pos: [-0.6, 3.6, 8.5], look: [-1.8, 2.1, -2.6], fov: 42},
  sleep: {pos: [3.5, 5, 11], look: [2.5, 2.2, -4], fov: 42},
  pipes: {pos: [2.5, 7, 9.5], look: [2.5, 1.9, -3.2], fov: 42},
  flueB: {pos: [2.6, 2.5, 6.8], look: [2.8, 1.65, -1], fov: 42},
  layB: {pos: [4.2, 3.1, 7.5], look: [4.6, 1.95, -1], fov: 42},
  hot2: {pos: [-3.2, 4.6, 6.5], look: [-2.0, 2.1, -2.4], fov: 42},
  sleep2: {pos: [1.2, 4.1, 6.5], look: [0, 2.1, -5.6], fov: 42},
  wide: {pos: [1, 6.5, 44], look: [1, 3.5, -3], fov: 42},
  cover: {pos: [0, 4.5, 25], look: [0, 2.6, -3], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 480; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.far = 220; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud} = K;
  const lid = new THREE.Group(); scene.add(lid);

  // ── заснеженная земля (позади среза), перед срезом — за крышкой
  const cS = new THREE.Color('#eef2f7'), cS2 = new THREE.Color('#d7e0ea');
  const tMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color('#dfe6f0'), emissiveIntensity: 0.08});
  const terr = (X0, X1, Z0, Z1, step) => {
    const nx = Math.max(1, Math.round((X1 - X0) / step)), nz = Math.max(1, Math.round(Math.abs(Z1 - Z0) / step)), P = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz);
      const edge = j === 0 || j === nz || i === 0 || i === nx;
      if (!edge) { x += (hash3(i + X0, j, 1) - 0.5) * 0.4; z += (hash3(i + X0, j, 2) - 0.5) * 0.4; }
      P.push(x, S(x, z) + (edge ? 0 : (hash3(i, j, 3) - 0.5) * 0.08), z);
      c.copy(cS).lerp(cS2, hash3(i + X0, j, 4) * 0.8); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; if (Z1 < Z0) I.push(a, b, cc, b, d, cc); else I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, tMat); m.receiveShadow = true; scene.add(m); return m;
  };
  terr(-130, 130, -9, -170, 1.6);
  terr(-130, -8.2, 0, -9, 1.0);
  terr(7.8, 130, 0, -9, 1.0);
  terr(-130, 130, 60, 130, 1.6);
  box(260, 1, 60, 'stoneD', 0, -20.5, 30, {r: 0.05, cast: false});
  hills(K, 'hillMid', -150, -215, (x, z) => S(x, -150) + 16 * sm((-z - 150) / 45) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 3 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -210, -330, (x, z) => 30 + 60 * sm((-z - 210) / 80) * (0.5 + 0.5 * Math.sin(x * 0.03 + 2.5)) + 8 * vnoise(x * 0.05, 3, z * 0.05), 6);

  // ── срез земли z=0: снег, мёрзлый слой, грунт, глина, камень
  const LAY = ['snowG', 'frost', 'soilC', 'clay', 'stoneD'];
  const bnd = (k, x) => { const s = S(x, 0), w = 0.15 * Math.sin(x * 0.4 + k * 1.7); return [s, s - 0.2, -1.2 + w, -4 + w, -8 + w, -60][k]; };
  cutFace(K, LAY, bnd, -130, 130, [], 0, 0.5);
  { const r = rnd(4); for (let i = 0; i < 60; i++) { const x = lerp(-50, 50, r()), y = lerp(-1.4, -12, r()); add(blob(0.12 + r() * 0.22, i, 0.25, 1.3, 1.3, 0.8, 0.4), 'stoneF', x, y, 0.05, {cast: false}); } }

  const W = (x0, x1, y0, y1, z0, z1, role = 'wallW', o = {}) => box(x1 - x0, y1 - y0, z1 - z0, role, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Object.assign({r: 0.04}, o));

  // ── цоколь и каналы под комнатой
  W(-3.0, 7.6, 0.38, 0.62, -8.2, 0, 'dirt', {cast: false});            // дно каналов (выше земли на 12 см)
  W(-3.2, -3.0, 0.4, FY0, -8.2, -2.9, 'stoneD');                         // стенка к кухне (позади топки)
  W(7.4, 7.8, 0.4, FY0, -8.2, 0, 'stoneD');                               // правая стенка
  W(-3.2, 7.8, 0.4, FY0, -8.6, -8.2, 'stoneD');                           // задняя стенка
  for (const z of [-7.0, -5.6, -4.2, -2.8, -1.4]) {                       // гребни-перегородки каналов (камень)
    const r = rnd(10 + z * 3); for (let x = -2.9; x < 7.3; x += 0.62) add(blob(0.3, 50 + x * 7 + z, 0.18, 1.3, 1.05, 1.7, 0.75), 'stoneF', x + 0.3, 1.06, z, {rot: [0, r() * 3, 0]});
  }
  // плиты: 6 полос по x — цвет нагрева падает от топки к трубе
  const slabMs = [], NSL = 6;
  for (let k = 0; k < NSL; k++) { const m = new THREE.MeshStandardMaterial({color: COL.slab, roughness: 1, flatShading: true}); slabMs.push(m);
    const x0 = -3.0 + k * 10.4 / NSL, x1 = x0 + 10.4 / NSL - 0.03; box(x1 - x0, FY1 - FY0, 8.2, 'slab', (x0 + x1) / 2, (FY0 + FY1) / 2, -4.1, {r: 0.03, material: m}); }
  const clayM = new THREE.MeshStandardMaterial({color: COL.clayL, roughness: 1, flatShading: true, transparent: true, opacity: 1});
  const papM = new THREE.MeshStandardMaterial({color: COL.paper, roughness: 0.7, flatShading: true, transparent: true, opacity: 1});
  box(10.4, CY1 - FY1, 8.2, 'clayL', 2.2, (FY1 + CY1) / 2, -4.1, {r: 0.02, material: clayM});
  box(10.4, PY1 - CY1, 8.2, 'paper', 2.2, (CY1 + PY1) / 2, -4.1, {r: 0.01, material: papM, cast: false});
  // короб к трубе и труба (полая, срез виден)
  W(7.8, CHX - 0.6, 0.4, 0.62, -1.2, 0, 'stoneD'); W(7.8, CHX - 0.6, 1.36, 1.6, -1.2, 0, 'stoneD'); W(7.8, CHX - 0.6, 0.62, 1.36, -1.4, -1.2, 'stoneD');
  const CW = (x0, x1, z0, z1) => W(x0, x1, 0.4, CHTOP, z0, z1, 'stoneF', {r: 0.05});
  CW(CHX - 0.6, CHX - 0.35, -1.4, 0); CW(CHX + 0.35, CHX + 0.6, -1.4, 0); CW(CHX - 0.6, CHX + 0.6, -1.4, -1.15);
  W(CHX - 0.6, CHX - 0.35, 0.4, 0.62, -1.15, 0, 'stoneF'); // порог
  W(CHX - 0.75, CHX + 0.75, CHTOP, CHTOP + 0.22, -1.55, 0, 'roofT'); // шапка
  add(blob(0.5, 7, 0.15, 1.4, 1.6, 0.35, 1.4), 'snow', CHX, CHTOP + 0.3, -0.75, {cast: false});

  // ── кухня: пол, топка, котёл, дрова
  W(-8.2, -2.95, 0.44, 0.58, -8.2, 0, 'dirt', {cast: false}); W(-8.5, 7.8, 0.3, 0.42, -9.3, 0, 'snowG', {cast: false});
  // топка: задняя стенка, левая стенка над устьем, плита сверху
  W(-4.7, -3.0, 0.58, FY1, -3.1, -2.8, 'stoneD');
  W(-4.7, -4.45, 1.35, FY1 + 0.1, -2.8, 0, 'clayL');
  W(-4.7, -4.45, 0.58, 0.68, -2.8, 0, 'clayL');
  W(-4.7, -3.0, FY1 + 0.1, FY1 + 0.32, -3.1, -2.05, 'clayL'); W(-4.7, -3.0, FY1 + 0.1, FY1 + 0.32, -0.75, 0, 'clayL');
  W(-4.7, -4.55, FY1 + 0.1, FY1 + 0.32, -2.05, -0.75, 'clayL'); W(-3.15, -3.0, FY1 + 0.1, FY1 + 0.32, -2.05, -0.75, 'clayL');
  // котёл (сот): чаша вниз в топку, крышка-купол, ручка
  const potY = FY1 + 0.3;
  add(new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'pot', -3.85, potY, -1.4);
  cyl(0.78, 0.78, 0.06, 'pot', -3.85, potY + 0.02, -1.4, {seg: 16});
  add(new THREE.SphereGeometry(0.6, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'potL', -3.85, potY + 0.05, -1.4, {mat: {rough: 0.6}});
  cyl(0.09, 0.12, 0.12, 'beam', -3.85, potY + 0.66, -1.4, {seg: 8});
  // огонь в топке
  const glowM = new THREE.MeshStandardMaterial({color: '#ff6a24', emissive: new THREE.Color('#ff6a24'), emissiveIntensity: 1.2, roughness: 1});
  const embers = []; { const r = rnd(32); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(blob(0.13 + r() * 0.05, 90 + i, 0.3, 1.5), i % 3 ? glowM : K.M('dirt')); m.position.set(-4.25 + r() * 1.0, 0.72, -2.5 + r() * 2.2); scene.add(m); embers.push(m); } }
  for (let i = 0; i < 4; i++) cyl(0.08, 0.08, 1.1, 'post', -4.1 + i * 0.28, 0.74, -1.4 + (i % 2) * 0.4, {seg: 6, rot: [0.2 * (i - 1.5), 0, Math.PI / 2 + 0.25]});
  const flames = []; for (let i = 0; i < 8; i++) flames.push(add(new THREE.ConeGeometry(0.14 + 0.05 * hash3(i, 1, 1), 0.7, 6), i % 2 ? 'ember' : 'ember2', -4.2 + (i % 4) * 0.28, 1.05, -1.9 + Math.floor(i / 4) * 0.9, {cast: false, mat: {emissive: 1, ei: 1.7}}));
  // дрова у стены, ведро-кувшин
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) cyl(0.13, 0.13, 1.4, 'beam', -7.6 + (i + j * 0.5) * 0.27, 0.72 + j * 0.24, -6.6, {seg: 7, rot: [Math.PI / 2, 0, 0]});
  add(new THREE.SphereGeometry(0.4, 10, 8), 'onggi', -6.6, 0.95, -3.6); cyl(0.2, 0.26, 0.3, 'onggi', -6.6, 1.38, -3.6, {seg: 10});

  // ── стены, столбы, потолок
  W(-8.2, 7.8, 0.4, 4.6, -8.6, -8.3);                     // задняя стена
  W(-8.5, -8.2, 0.4, 4.6, -8.6, 0);                        // левая (кухня)
  W(-3.15, -2.9, PY1, 4.6, -8.3, 0);                       // перегородка кухня/комната
  W(7.5, 7.8, PY1, 4.6, -8.3, 0);                          // правая
  for (const x of [-8.35, -3.02, 7.65]) for (const z of [-8.45, -0.15]) W(x - 0.17, x + 0.17, 0.4, 4.8, z - 0.15, z + 0.15, 'post');
  W(-8.5, 7.8, 4.6, 4.85, -8.6, 0, 'beam');                // потолок/балка
  // окна-двери с бумагой на задней стене комнаты (выступают на 0.15)
  for (const x of [0, 4]) { W(x - 1.0, x + 1.0, 2.3, 4.2, -8.3, -8.12, 'post', {r: 0.02}); W(x - 0.88, x + 0.88, 2.42, 4.08, -8.12, -7.97, 'white', {r: 0.02});
    W(x - 0.04, x + 0.04, 2.42, 4.08, -7.97, -7.82, 'post', {r: 0.01}); W(x - 0.88, x + 0.88, 3.21, 3.29, -7.97, -7.82, 'post', {r: 0.01}); }
  // вещи в комнате: столик, подушка для гостя у топки, свёрнутые одеяла, сундук
  const fl = PY1 + 0.02;
  cyl(0.75, 0.75, 0.08, 'soban', 2.5, fl + 0.42, -4.6, {seg: 16}); for (const a of [0, 1, 2, 3]) cyl(0.05, 0.05, 0.4, 'soban', 2.5 + 0.55 * Math.cos(a * 1.57 + 0.78), fl + 0.2, -4.6 + 0.55 * Math.sin(a * 1.57 + 0.78), {seg: 6});
  for (const [x, z, c] of [[2.1, -4.5, 'white'], [2.8, -4.8, 'quilt3']]) cyl(0.16, 0.12, 0.12, c, x, fl + 0.52, z, {seg: 10});
  W(-2.6, -1.4, fl, fl + 0.14, -3.0, -1.8, 'quilt', {r: 0.06});                             // подушка-сиденье для гостя
  for (let k = 0; k < 4; k++) W(5.4, 7.1, fl + k * 0.26, fl + (k + 1) * 0.26 - 0.02, -8.1 + 0.05 * k, -6.9 + 0.05 * k, ['quilt', 'quilt2', 'quilt3', 'white'][k], {r: 0.08});
  W(3.4, 4.9, fl, fl + 0.8, -8.1, -7.4, 'soban', {r: 0.04}); W(3.5, 4.8, fl + 0.82, fl + 0.86, -8.0, -7.5, 'quilt3', {r: 0.01});
  W(-1.8, 1.2, fl, fl + 0.06, -6.5, -5.2, 'quilt2', {r: 0.03, cast: false});              // тонкий матрас

  // ── крыша: скаты из «черепицы», конёк с загнутыми концами, снег
  const RX0 = -9.6, RX1 = 9.0, RW = RX1 - RX0, RXC = (RX0 + RX1) / 2;
  const slope = (zA, yA, zB, yB, role, th, parent) => { const L = Math.hypot(zB - zA, yB - yA), a = Math.atan2(yB - yA, zB - zA);
    const m = box(RW, th, L, role, RXC, (yA + yB) / 2, (zA + zB) / 2, {r: 0.05, parent}); m.rotation.x = -a; return m; };
  slope(-0.25, 4.85, -4.2, 7.3, 'roofT', 0.35); slope(-4.2, 7.3, -9.9, 4.4, 'roofT', 0.35);
  slope(-0.5, 5.3, -4.2, 7.59, 'snow', 0.12); slope(-4.2, 7.57, -9.6, 4.82, 'snow', 0.12);
  W(RX0 - 0.2, RX1 + 0.2, 7.4, 7.9, -4.5, -3.9, 'roofD', {r: 0.08});
  for (const s of [-1, 1]) { const x = s < 0 ? RX0 - 0.2 : RX1 + 0.2; const m = box(0.9, 0.35, 0.6, 'roofD', x + s * 0.2, 8.0, -4.2, {r: 0.08}); m.rotation.z = s * 0.45; }

  // ── крышка: фасад (стены, двери, цоколь), полоса земли перед срезом
  const LW = (x0, x1, y0, y1, role = 'wallW', z0 = 0.02, z1 = 0.36) => box(x1 - x0, y1 - y0, z1 - z0, role, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, {r: 0.04, parent: lid});
  LW(-8.5, -3.0, G0, 4.85); LW(-3.0, 7.8, PY1, 4.85); LW(-3.0, 7.8, G0, PY1, 'stoneF');
  LW(-9.6, 9.0, 4.85, 5.2, 'roofT');
  for (const x of [-8.35, -3.02, 7.65]) LW(x - 0.18, x + 0.18, G0, 4.85, 'post', 0.36, 0.52);
  LW(-6.6, -4.8, G0, 3.4, 'door', 0.36, 0.5);                                     // дверь кухни
  for (const x of [-1.2, 1.4, 4.0, 6.0]) { LW(x - 0.9, x + 0.9, 2.3, 4.3, 'post', 0.36, 0.5); LW(x - 0.78, x + 0.78, 2.42, 4.18, 'white', 0.5, 0.64); LW(x - 0.04, x + 0.04, 2.42, 4.18, 'post', 0.64, 0.78); }
  LW(-2.6, 7.4, 1.95, 2.1, 'beam', 0.36, 1.2);                                    // настил-ступень
  LW(-4.3, -3.3, 0.75, 1.3, 'dirt', 0.36, 0.5);                                    // устье (снаружи видно чёрное)
  box(260, G0 + 8, 59.9, 'snowG', 0, (G0 - 8) / 2, 30.05, {parent: lid, r: 0.05, cast: false});

  // ── двор: стена из камня, кувшины онги с шапками снега, хурма, сосны
  for (let x = -24; x < 22; x += 1.2) { if (x > -10 && x < 12) continue; W(x, x + 1.15, G0 - 0.1, G0 + 1.2, -11.6, -10.9, 'stoneF', {r: 0.15}); }
  W(-24, 22, G0 - 0.1, G0 + 1.2, -12.2, -11.5, 'stoneF', {r: 0.15});
  W(-15, -10, G0 - 0.1, G0 + 0.45, -5, -1, 'stoneF', {r: 0.06});
  { const r = rnd(21); for (let i = 0; i < 9; i++) { const x = -14.4 + (i % 5) * 1.0 + (i > 4 ? 0.5 : 0), z = -4.2 + (i > 4 ? 1.6 : 0), s = 0.75 + r() * 0.35, y = G0 + 0.45 + 0.42 * s;
      add(new THREE.SphereGeometry(0.42 * s, 12, 8), i % 3 ? 'onggi' : 'onggiL', x, y, z, {rot: [0, 0, 0]}); cyl(0.3 * s, 0.32 * s, 0.1, 'onggi', x, y + 0.42 * s, z, {seg: 12});
      add(blob(0.3 * s, 300 + i, 0.12, 1.2, 1.1, 0.4, 1.1), 'snow', x, y + 0.5 * s, z, {cast: false}); } }
  { const tr = K.tree(13.5, G0, -5.5, 3.2, 1.3, 41, {bare: true, snow: true}); const r = rnd(5);
    for (let i = 0; i < 16; i++) add(new THREE.SphereGeometry(0.13, 8, 6), 'persim', 13.5 + (r() - 0.5) * 2.6, G0 + 3.6 + r() * 1.6, -5.5 + (r() - 0.5) * 2, {cast: false}); }
  { const r = rnd(66); for (let i = 0; i < 46; i++) { const x = lerp(-90, 90, r()), z = lerp(-30, -150, r()); if (Math.abs(x) < 26 && z > -40) continue; K.fir(x, S(x, z), z, 1.6 + r() * 1.4, true); } }

  // ── деревня: маленькие дома с тёмными крышами, у некоторых дым
  const smokes = [];
  const hanok = (x, z, w, d, ry, sm_) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.05, z); g.rotation.y = ry; scene.add(g); const h = 2.6;
    box(w + 0.4, 0.5, d + 0.4, 'stoneF', 0, 0.25, 0, {parent: g, r: 0.05}); box(w, h, d, 'wallW', 0, 0.5 + h / 2, 0, {parent: g, r: 0.05});
    for (const sx of [-1, 1]) box(0.25, h, 0.25, 'post', sx * w / 2, 0.5 + h / 2, d / 2 + 0.05, {parent: g, r: 0.03});
    box(1, 1.7, 0.14, 'white', -w * 0.2, 1.6, d / 2 + 0.1, {parent: g, r: 0.02});
    for (const s of [-1, 1]) { const L = Math.hypot(d / 2 + 1, 1.8), a = Math.atan2(1.8, d / 2 + 1); const m = box(w + 1.6, 0.3, L, 'roofT', 0, 0.5 + h + 0.9, s * (d / 2 + 1) / 2, {parent: g, r: 0.05}); m.rotation.x = s * a;
      const sn = box(w + 1.3, 0.1, L * 0.9, 'snow', 0, 0.5 + h + 1.12, s * (d / 2 + 1) / 2, {parent: g, r: 0.03, cast: false}); sn.rotation.x = s * a; }
    box(w + 2, 0.4, 0.5, 'roofD', 0, 0.5 + h + 1.85, 0, {parent: g, r: 0.06});
    if (sm_) { const cx = w / 2 + 1.2; box(0.6, 3.2, 0.6, 'stoneF', cx, 1.6, -d * 0.2, {parent: g, r: 0.05}); const wp = new THREE.Vector3(cx, 3.3, -d * 0.2).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).add(g.position); smokes.push(K.smoke(wp.x, wp.y, wp.z, 6, 0.9)); } };
  { const r = rnd(77); let n = 0;
    for (let i = 0; i < 400 && n < 60; i++) { const x = lerp(-95, 95, r()), z = lerp(-16, -130, r());
      if (x > -26 && x < 24 && z > -17) continue; hanok(x, z, 5 + r() * 2.5, 4 + r() * 1.5, (r() - 0.5) * 0.35, n < 14 && r() < 0.6); n++; }
    for (const [x, z] of [[-30, -3], [-44, -6], [28, -4], [42, -7]]) hanok(x, z, 6, 4.5, (r() - 0.5) * 0.2, true); }

  const clouds = [cloud(sky, -60, 70, -170, 6, 61), cloud(sky, 40, 78, -190, 7, 62), cloud(sky, 110, 64, -160, 5, 63)];
  const chimSmoke = K.smoke(CHX, CHTOP + 0.5, CHZ, 8, 1.2);

  // ── стрелки дыма: топка → каналы → короб → вверх по трубе → наружу
  const V = (a) => a.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CatmullRomCurve3(V([[-4.2, 0.95, -0.6], [-3.6, 1.15, -0.6], [-2.6, 1.15, -0.6], [0, 1.12, -0.6], [3, 1.12, -0.6], [6, 1.12, -0.6], [7.6, 1.02, -0.6], [9.2, 0.98, -0.6],
    [CHX, 1.4, -0.65], [CHX, 3.5, -0.65], [CHX, CHTOP + 0.6, -0.65], [CHX + 0.6, CHTOP + 1.8, -0.65]]), false, 'centripetal');
  const cHot = new THREE.Color('#ff6a2a'), cMid = new THREE.Color('#f0b070'), cCool = new THREE.Color('#8d8c92');
  const coneG = new THREE.ConeGeometry(0.12, 0.42, 8); coneG.rotateX(Math.PI / 2);
  const arrows = []; for (let i = 0; i < 48; i++) { const m = new THREE.Mesh(coneG, new THREE.MeshBasicMaterial({color: '#fff'})); m.renderOrder = 8; scene.add(m); arrows.push(m); }
  const pP = new THREE.Vector3(), pQ = new THREE.Vector3();
  // тепло вверх в комнату: маленькие стрелки поднимаются над полом, гуще у топки
  const upG = new THREE.ConeGeometry(0.1, 0.34, 7);
  const ups = []; { const r = rnd(12); for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(upG, new THREE.MeshBasicMaterial({color: '#ff8a3a', transparent: true, opacity: 0.85, depthWrite: false})); m.renderOrder = 9;
    m.userData = {x: -2.6 + Math.pow(r(), 1.6) * 9.8, z: -1.0 - r() * 6.5, o: r()}; scene.add(m); ups.push(m); } }
  // пар над котлом
  const evM = new THREE.MeshBasicMaterial({color: '#f4fbff', transparent: true, opacity: 0.4, depthWrite: false});
  const wisps = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(blob(0.14, 400 + i, 0.2, 1.5, 1.4, 0.8, 1), evM); m.userData.noLine = true; m.renderOrder = 6; scene.add(m); wisps.push(m); }
  // трубы с водой (современный тёплый пол): змейка между плитами и глиной, растёт drawRange
  const sp = []; for (let k = 0; k < 6; k++) { const z = -1.0 - k * 1.2; const [a, b] = k % 2 ? [7.0, -2.4] : [-2.4, 7.0]; sp.push([a, FY1 + 0.07, z], [b, FY1 + 0.07, z]); }
  const pipeM = K.pipe(sp, 0.09, 'pipeR', {bend: 0.5}); const pipeN = pipeM.geometry.index.count;

  const cSlab = new THREE.Color(COL.slab), cWarm = new THREE.Color('#e8874a');
  const animate = (q) => {
    const t = q.t ?? 0, L = sm(q.lid ?? 1);
    lid.visible = L < 0.995; lid.position.set(0, -34 * L * L, 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    smokes.forEach((f) => f(t, 1)); chimSmoke(t, q.chim ?? 1);
    const fi = Math.min(1, Math.max(0, q.fire ?? 1));
    glowM.emissiveIntensity = 0.3 + 1.3 * fi + 0.2 * fi * Math.sin(t * 6);
    flames.forEach((f, i) => { const s = fi * (0.75 + 0.3 * Math.sin(t * 7 + i * 1.9)); f.visible = s > 0.03; f.scale.set(Math.max(0.01, s), Math.max(0.01, s * (1 + 0.25 * Math.sin(t * 9 + i))), Math.max(0.01, s)); });
    const sk = q.smk ?? 0;
    arrows.forEach((m, i) => { const u = ((i / arrows.length + t * 0.045) % 1 + 1) % 1; const v = sk * sm(u / 0.03) * sm((1 - u) / 0.05); m.visible = v > 0.02; if (!m.visible) return;
      path.getPointAt(u, pP); path.getPointAt(Math.min(1, u + 0.004), pQ); m.position.copy(pP); m.lookAt(pQ); m.scale.setScalar(v);
      const c = m.material.color; if (u < 0.35) c.copy(cHot).lerp(cMid, u / 0.35); else c.copy(cMid).lerp(cCool, sm((u - 0.35) / 0.3)); });
    const ht = q.heat ?? 0; slabMs.forEach((m, k) => m.color.copy(cSlab).lerp(cWarm, sm(ht) * (1 - 0.13 * k)));
    const wm = q.warm ?? 0; ups.forEach((m) => { const d = m.userData, u = ((d.o + t * 0.35) % 1 + 1) % 1, near = 1 - 0.75 * sm((d.x + 2.6) / 9.8); const v = wm * near * sm(u / 0.15) * (1 - sm((u - 0.65) / 0.35));
      m.visible = v > 0.03; m.position.set(d.x, PY1 + 0.25 + u * 1.4, d.z); m.scale.setScalar(Math.max(0.01, v)); });
    const st = q.steam ?? 0; wisps.forEach((m, i) => { const u = ((hash3(i, 2, 3) + t * 0.3) % 1 + 1) % 1; m.position.set(-3.85 + 0.35 * Math.sin(i * 2.3) + u * 0.3, potY + 0.7 + u * 1.6, -1.4 + 0.3 * Math.cos(i * 1.7));
      const v = st * sm(u / 0.2) * (1 - sm((u - 0.55) / 0.45)); m.visible = v > 0.02; m.scale.setScalar(Math.max(0.01, v * (0.7 + u * 1.2))); });
    const ly = sm(q.lay ?? 0); clayM.opacity = 1 - 0.75 * ly; papM.opacity = 1 - 0.8 * ly; clayM.depthWrite = papM.depthWrite = ly < 0.01;
    const pp = q.pipes ?? 0; pipeM.visible = pp > 0.005; pipeM.geometry.setDrawRange(0, Math.max(3, Math.floor(pipeN * sm(pp) / 3) * 3));
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
