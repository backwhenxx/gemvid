// @ts-nocheck
// Мир «Топ-5 рукотворных островов: пять способов» (21.12, «Энциклопедия!»). Пять мест, каждое в начале координат,
// видно только одно — q.pl (5 Пальма, 4 Кансай, 3 Джуронг, 2 Флевополдер, 1 Рене-Левассёр).
// q: palm — пальма вырастает (0..1), town — дома на ней, jet — судно с песком · sink — Кансай оседает, fly — самолёт садится
//    merge — семь островов срастаются, tanks — баки · dike — дамба замыкается, dry — воду выкачали, green — поля и дома
//    hit — астероид летит (0..0.4) и кратер (0.4..1), hot — жар · dam — плотина вырастает,
//    w — вода 0 (два озера-полумесяца) … 1 (кольцо), spb — круг площадью с Петербург, wood — ели, water — есть ли вода
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 2;
export const SKYFOLLOW = true;
const WL0 = -6.5, WL1 = 2.4, DAMZ = 104;
const cl = (x) => Math.min(1, Math.max(0, x));

// ── рельеф №1: плато, кольцевая впадина, гора в центре, долина к плотине (+z)
const vx = (z) => 5 * Math.sin((z - 50) * 0.05);
export function H1(x, z) {
  const r0 = Math.hypot(x, z), a = Math.atan2(x, z), r = r0 + 3.5 * (vnoise(x * 0.05 + 9, 2, z * 0.05) - 0.5) + 1.2 * Math.sin(a * 5);
  const plat = 8.5 + 5 * (vnoise(x * 0.035 + 50, 4, z * 0.035 + 50) - 0.3) + sm((r0 - 150) / 120) * 16 * vnoise(x * 0.015 + 50, 7, z * 0.015 + 50) + 1.2 * (vnoise(x * 0.16 + 50, 1, z * 0.16 + 50) - 0.5);
  const c = Math.cos(a), floor = lerp(-9.2, c < 0 ? -1.6 : -4.2, sm((Math.abs(c) - 0.45) / 0.4));
  let y;
  if (r < 49) { // остров: пологий берег, к центру гора
    const u = sm((45.8 - r) / 8), pk = Math.max(0, 1 - Math.hypot(x + 3, z + 2) / 30);
    y = lerp(floor, 5.5 + 5 * (vnoise(x * 0.08 + 50, 5, z * 0.08 + 50) - 0.35), u) + u * (15 * Math.pow(pk, 1.25) * (0.75 + 0.5 * vnoise(x * 0.12 + 50, 8, z * 0.12 + 50)));
  } else y = lerp(floor, plat, sm((r - 52) / 8));
  if (z > 40) { // долина реки
    const d = Math.abs(x - vx(z)), v = z < DAMZ + 2 ? -6 : -6 - 3 * sm((z - DAMZ - 2) / 14), k = sm((d - 6) / 12);
    y = lerp(y, Math.min(y, lerp(v, plat, k)), sm((z - 40) / 6));
  }
  return y;
}
// ── №3: семь островов
const ISL = [[-26, -8, 8.5], [-9, -17, 9.5], [11, -14, 8], [28, -5, 9], [-17, 9, 8], [3, 4, 9], [20, 13, 7.5]];

export const T = {
  shore: [0, 3, 44], peak: [-3, 24, -2], spb: [25, 21, 25], dam: [vx(DAMZ), 6, DAMZ], lakeW: [-48, -5, 4], lakeE: [48, -5, 4], close: [2, 2.4, -48],
  crater: [46, 6, 26], river: [vx(74), -5, 74], isl: [-12, 12, 18], lake: [47, 2.4, 12],
  palmTip: [-18, 1.5, -16], ship: [35, 3, 22], sand: [27, 7.5, 13], cres: [0, 1.4, -45], trunk: [0, 1.5, 12],
  term: [-6, 6, -13], clay: [8, -12, 0.1], ghost: [22, 2.8, 0.4], runway: [14, 3.2, -4], drop: [12, 2.2, 0.4],
  jur: [-9, 3, -17], jgap: [-6, 1, -6], tank: [8, 4, -3],
  dike: [30, 2, 14], bed: [4, -3, 6], pump: [30, 4, 18], town: [-20, 1, 6], mill: [30, 5, -8],
};
export const CAMS = {
  h1: {pos: [60, 150, 165], look: [0, 0, 8], fov: 55}, h2: {pos: [40, 155, 165], look: [0, 0, 6], fov: 55}, hs: {pos: [10, 185, 130], look: [0, 0, 2], fov: 55},
  c0: {pos: [80, 70, 190], look: [14, 34, 0], fov: 55}, c1: {pos: [70, 105, 160], look: [0, 2, 0], fov: 55}, m1: {pos: [36, 56, 112], look: [-2, 4, 0], fov: 50},
  d0: {pos: [-14, 34, 176], look: [2, -3, 96], fov: 48}, d1: {pos: [-8, 28, 164], look: [2, -1, 92], fov: 48},
  w1: {pos: [20, 120, 205], look: [0, 0, 28], fov: 55}, w2: {pos: [-10, 185, 130], look: [0, 0, 2], fov: 55},
  k1: {pos: [-70, 130, 150], look: [0, 0, 4], fov: 55}, k2: {pos: [-95, 100, 135], look: [0, 0, 4], fov: 55}, q1: {pos: [-50, 150, 165], look: [0, 0, 6], fov: 55},
  p1: {pos: [34, 110, 120], look: [0, 0, -6], fov: 50}, p2: {pos: [16, 120, 108], look: [0, 0, -8], fov: 50}, ps: {pos: [4, 16, 48], look: [29, 3, 7], fov: 50}, ps2: {pos: [4, 24, 54], look: [25, 2, 4], fov: 50},
  k4a: {pos: [38, 36, 100], look: [0, 1, -8], fov: 50}, k4b: {pos: [22, 16, 100], look: [2, 2, -4], fov: 50}, k4c: {pos: [28, 12, 80], look: [7, 1, -2], fov: 50},
  j1: {pos: [36, 86, 104], look: [0, 0, -2], fov: 50}, j2: {pos: [18, 90, 100], look: [0, 0, -2], fov: 50}, j3: {pos: [-18, 66, 92], look: [0, 0, -2], fov: 50},
  f1: {pos: [46, 76, 94], look: [0, -1, -4], fov: 50}, f2: {pos: [32, 80, 92], look: [0, -1, -4], fov: 50}, f3: {pos: [46, 46, 82], look: [8, -1, 0], fov: 50}, f4: {pos: [10, 62, 94], look: [0, -2, -3], fov: 50}, f5: {pos: [-14, 42, 76], look: [0, -2, -3], fov: 50},
  p1b: {pos: [30, 112, 117], look: [0, 0, -6], fov: 50}, f1b: {pos: [50, 74, 96], look: [0, -1, -4], fov: 50}, c0b: {pos: [76, 74, 186], look: [10, 28, 0], fov: 55}, d2: {pos: [-4, 34, 160], look: [2, 0, 84], fov: 50}, q2: {pos: [10, 150, 175], look: [0, 0, 8], fov: 55},
  cover: {pos: [50, 140, 165], look: [0, 0, 0], fov: 52},
};

export function build(scene, sky) {
  const K = makeKit(scene, {leafDark: '#3f7d5e', sandW: '#f0d9a4', clayS: '#a98a78', clayD: '#8b7060', fill: '#cdb98f', conc: '#d9d3c6', tankW: '#f2efe8', dike: '#7fae58', hull: '#c8483a', tile: '#d9654a', palmLeaf: '#6fae5a', foam: '#eaf6fb', yell: '#FFD54A', ember: '#ff9a4a', rockA: '#6a5d58'});
  const {add, box, cyl, cloud, M, blob} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.near = 1; c.far = 700; c.updateProjectionMatrix();
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12; }
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 600; }
  const PL = {}; for (const k of [1, 2, 3, 4, 5]) { const g = new THREE.Group(); scene.add(g); PL[k] = g; }
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const C3 = (h) => new THREE.Color(h), tmp = new THREE.Color(), o4 = new THREE.Matrix4(), qz = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  // сетка с растущим к краям шагом (warp): y и цвет — функции
  const grid = (parent, n, warp, y, col, z0 = -1e9, z1 = 1e9) => {
    const P = new Float32Array((n + 1) * (n + 1) * 3), Cc = new Float32Array(P.length), I = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3;
      let x = warp(i / n * 2 - 1), z = warp(j / n * 2 - 1); if (i % n && j % n) { const s = (warp((i + 1) / n * 2 - 1) - x) * 0.35; x += (hash3(i, j, 1) - 0.5) * s; z += (hash3(i, j, 2) - 0.5) * s; }
      z = Math.min(z1, Math.max(z0, z)); P[k] = x; P[k + 2] = z; P[k + 1] = y(x, z); const c = col(x, P[k + 1], z); Cc[k] = c.r; Cc[k + 1] = c.g; Cc[k + 2] = c.b; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, VM); m.receiveShadow = true; m.castShadow = true; m.frustumCulled = false; parent.add(m); return m;
  };
  // море: гранёное, у берега светлее (sh(x,z) 0..1 — мелководье)
  const seaA = C3('#2f8fc0'), seaB = C3('#2478ac'), seaS = C3('#6fd0cf');
  const seaCol = (x, z, s) => tmp.copy(seaA).lerp(seaB, vnoise(x * 0.06 + 50, 2, z * 0.09 + 50)).lerp(seaS, 0.85 * cl(s));
  const sea = (parent, sh, z1 = 1e9) => { const m = grid(parent, 150, (u) => 85 * u + 400 * Math.pow(u, 7), (x, z) => 0.22 * (hash3(x, z, 5) - 0.5), (x, y, z) => seaCol(x, z, sh(x, z)), -1e9, z1); m.castShadow = false; return m; };
  const put = (im, i, e, f) => { const s = Array.isArray(e[3]) ? e[3] : [e[3], e[3], e[3]]; o4.compose(v3.set(e[0], e[1], e[2]), qz.setFromAxisAngle(UP, e[4] || 0), s3.set(s[0] * f, s[1] * f, s[2] * f)); im.setMatrixAt(i, o4); };
  const inst = (parent, geo, role, list, o = {}) => { const im = new THREE.InstancedMesh(geo, o.material || M(role, o.mat || {}), list.length); list.forEach((e, i) => put(im, i, e, 1)); im.castShadow = o.cast !== false; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); im.userData.list = list; return im; };
  // рост списка: k 0..1, порядок e[5]
  const growInst = (im, k) => { im.userData.list.forEach((e, i) => put(im, i, e, Math.max(0.001, sm((k * 1.7 - (e[5] ?? 0) * 0.7 * 1.9) / 0.35)))); im.instanceMatrix.needsUpdate = true; im.visible = k > 0.005; };
  const winTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#efe6d6'; g.fillRect(0, 0, 64, 128); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = hash3(i, j, 2) > 0.3 ? '#5f87a6' : '#86aec6'; g.fillRect(5 + i * 15, 5 + j * 16, 9, 10); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const towerM = new THREE.MeshStandardMaterial({map: winTex, roughness: 1, flatShading: true});
  const boxG = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const wallG = new THREE.BoxGeometry(1, 0.7, 0.8).translate(0, 0.35, 0);
  const roofG = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1.14, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-0.57, 0.7, 0); return g; })();
  const crownG = blob(1, 5, 0.2, 1.4, 1, 1.1, 1, 0).translate(0, 1.0, 0);
  const shipOf = (parent, len, hull = 'hull') => { const g = new THREE.Group(); parent.add(g); const s = new THREE.Shape(); s.moveTo(-len / 2, -len * 0.09); s.lineTo(len * 0.36, -len * 0.09); s.lineTo(len / 2, 0); s.lineTo(len * 0.36, len * 0.09); s.lineTo(-len / 2, len * 0.09); s.closePath();
    const hg = new THREE.ExtrudeGeometry(s, {depth: len * 0.11, bevelEnabled: false}); hg.rotateX(-Math.PI / 2); add(hg, hull, 0, -len * 0.02, 0, {parent: g}); box(len * 0.14, len * 0.15, len * 0.13, 'white', -len * 0.36, len * 0.165, 0, {parent: g}); box(len * 0.1, len * 0.035, len * 0.14, 'glassDark', -len * 0.335, len * 0.2, 0, {parent: g}); cyl(len * 0.02, len * 0.025, len * 0.08, 'dark', -len * 0.4, len * 0.27, 0, {parent: g}); return g; };

  // ═════ №5 Пальма (Дубай): 1 ед. ≈ 60 м
  const P5 = PL[5], fr = [], p5list = [];
  sea(P5, (x, z) => { const r = Math.hypot(x, z + 6); return sm((44 - r) / 12) * 0.95 + sm((z - 16) / 12); });
  const frond = (len, w) => { const s = new THREE.Shape(); s.moveTo(0, -w * 0.4); s.quadraticCurveTo(len * 0.5, -w * 0.55, len - w / 2, -w / 2); s.absarc(len - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2, false); s.quadraticCurveTo(len * 0.5, w * 0.55, 0, w * 0.4); s.closePath(); return s; };
  { const s = new THREE.Shape(); s.moveTo(-3, 0); s.lineTo(3, 0); s.lineTo(2.4, 48); s.lineTo(-2.4, 48); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1.1, bevelEnabled: false}); g.rotateX(-Math.PI / 2); add(g, 'sandW', 0, -0.16, 27, {parent: P5}); box(1.0, 0.16, 46, 'asphalt', 0, 1.05, 3, {parent: P5, cast: false}); }
  for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) { // ветви: пары, веером к морю
    const z = 6 - k * 3.7, len = [15, 20, 23.5, 25, 24.5, 22, 18, 13][k], a = 0.12 + k * 0.105;
    const g = new THREE.Group(); g.position.set(sd * 1.8, 0, z); g.rotation.y = sd > 0 ? a : Math.PI - a; P5.add(g);
    const eg = new THREE.ExtrudeGeometry(frond(len, 2.1), {depth: 1.05, bevelEnabled: false, curveSegments: 6}); eg.rotateX(-Math.PI / 2); add(eg, 'sandW', 0, -0.2, 0, {parent: g});
    fr.push({g, ord: k / 8 + (sd > 0 ? 0.04 : 0)});
    for (let i = 0; i < Math.floor(len / 1.25) - 1; i++) for (const e of [-1, 1]) { const u = 2.2 + i * 1.25, c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y), lz = e * 0.55; p5list.push([g.position.x + u * c + lz * s, 0.84, z - u * s + lz * c, 0.62, g.rotation.y, k / 8]); }
  }
  const pW = inst(P5, wallG, 'white', p5list), pR = inst(P5, roofG, 'tile', p5list);
  const cresSeg = []; for (let i = 0; i < 44; i++) { const a = lerp(-2.25, 2.25, (i + 0.5) / 44); if (Math.abs(a) > 0.98 && Math.abs(a) < 1.06) continue; const g = new THREE.Group(); g.position.set(39 * Math.sin(a), 0, -7 - 38 * Math.cos(a)); g.rotation.y = -a; P5.add(g); box(4.5, 1.2, 2.6, 'sandW', 0, 0.3, 0, {parent: g, r: 0.2}); if (i % 3 === 1) add(crownG, 'palmLeaf', 0, 0.7, 0.3, {parent: g}).scale.setScalar(0.8); cresSeg.push({g, ord: i / 44, y: 0}); }
  { const h = new THREE.Group(); P5.add(h); h.position.set(0, 0.85, -45); for (const s of [-1, 1]) box(4, 4.2, 1.8, 'wall', s * 3, 2.1, 0, {parent: h}); box(2.4, 1.6, 1.6, 'wall', 0, 3.4, 0, {parent: h}); for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.9, 1.4, 6), 'tile', s * 3, 4.9, 0, {parent: h}); cresSeg.push({g: h, ord: 0.9, y: 0.85}); }
  { const s = new THREE.Shape(); s.moveTo(-260, -160); s.lineTo(260, -160); for (let i = 40; i >= -40; i--) s.lineTo(i * 6.5, -26 + 1.6 * Math.sin(i * 0.8) - 0.006 * i * i); s.closePath(); const eg = new THREE.ExtrudeGeometry(s, {depth: 1.2, bevelEnabled: false}); eg.rotateX(-Math.PI / 2); add(eg, 'sandW', 0, -0.2, 0, {parent: P5, cast: false});
    const X = [], r = rnd(5); for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 170, z = 33 + r() * 34; if (Math.abs(x) < 4) continue; X.push([x, 0.9, z, [2 + r() * 1.4, 3 + r() * r() * 9, 2 + r() * 1.4], r() * 0.4]); } inst(P5, boxG, 'white', X, {material: towerM}); }
  // судно распыляет песок дугой
  const dr = shipOf(P5, 13, 'hull'); dr.position.set(T.ship[0], 0, T.ship[2] - 4); dr.rotation.y = 2.75; box(4.6, 0.6, 1.6, 'sandW', 1.6, 1.6, 0, {parent: dr});
  const jetIm = (() => { const L = []; for (let i = 0; i < 260; i++) L.push([0, 0, 0, 1]); return inst(P5, blob(0.34, 9, 0.2, 1.5, 1, 1, 1, 0), 'sandW', L, {cast: false}); })();

  // ═════ №4 Кансай: срез по z=0. 1 ед. ≈ 40 м, просадка показана крупнее
  const P4 = PL[4];
  sea(P4, (x, z) => sm((5 - Math.max(Math.abs(x) - 26, Math.abs(z + 9) - 9)) / 5) * 0.6, -0.3);
  const isl4 = new THREE.Group(); P4.add(isl4);
  box(52, 14, 17.9, 'fill', 0, -4.6, -9.1, {parent: isl4, r: 0.05}); box(52.6, 0.7, 18.2, 'conc', 0, 2.1, -9.1, {parent: isl4, r: 0.05});
  { const g = new THREE.Group(); isl4.add(g); g.position.y = 2.46;
    box(50, 0.12, 2.6, 'asphalt', 0, 0.08, -3.2, {parent: g, cast: false}); for (let i = -11; i <= 11; i++) box(1.2, 0.05, 0.16, 'white', i * 2.1, 0.2, -3.2, {parent: g, cast: false, r: 0.01});
    box(50, 0.1, 9, 'grass', 0, 0.06, -11, {parent: g, cast: false});
    const s = new THREE.Shape(); s.moveTo(-2.4, 0); s.lineTo(2.4, 0); s.lineTo(2.4, 1.2); s.quadraticCurveTo(0.4, 3.6, -2.4, 1.6); s.closePath(); const eg = new THREE.ExtrudeGeometry(s, {depth: 34, bevelEnabled: false}); eg.rotateY(Math.PI / 2); add(eg, 'metal', -17, 0.05, -11.5, {parent: g});
    for (let i = 0; i < 16; i++) for (const e of [1]) box(1.5, 0.7, 0.3, 'glassDark', -15.6 + i * 2.1, 0.7, -9.05, {parent: g, cast: false});
    cyl(0.4, 0.6, 5, 'white', 21, 2.5, -13, {parent: g}); cyl(1.1, 0.7, 1, 'glassDark', 21, 5.4, -13, {parent: g}); cyl(1.2, 1.2, 0.2, 'white', 21, 6, -13, {parent: g}); }
  const planeOf = (parent, s) => { const g = new THREE.Group(); g.scale.setScalar(s); parent.add(g); const b = new THREE.CapsuleGeometry(0.34, 4.2, 4, 10); b.rotateZ(Math.PI / 2); add(b, 'white', 0, 0.75, 0, {parent: g, mat: {smooth: true}}); const w = new THREE.Shape(); w.moveTo(0.7, 0); w.lineTo(-0.9, 2.7); w.lineTo(-1.4, 2.7); w.lineTo(-0.6, 0); w.lineTo(-1.4, -2.7); w.lineTo(-0.9, -2.7); w.closePath(); const wg = new THREE.ExtrudeGeometry(w, {depth: 0.1, bevelEnabled: false}); wg.rotateX(-Math.PI / 2); add(wg, 'white', 0.3, 0.6, 0, {parent: g}); add(wg.clone().scale(0.42, 1, 0.42), 'white', -1.9, 0.85, 0, {parent: g}); const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(-1, 0); f.lineTo(-1.1, 1.3); f.lineTo(-0.7, 1.3); f.closePath(); add(new THREE.ExtrudeGeometry(f, {depth: 0.1, bevelEnabled: false}), 'pipe', -1.6, 0.95, -0.05, {parent: g}); for (const e of [-1, 1]) cyl(0.17, 0.17, 0.7, 'metal', 0.2, 0.42, e * 1.1, {parent: g, rot: [0, 0, Math.PI / 2]}); return g; };
  for (let i = 0; i < 5; i++) { const p = planeOf(isl4, 0.72); p.position.set(-14 + i * 6.6, 2.55, -7.2); p.rotation.y = Math.PI / 2; }
  const jetP = planeOf(P4, 1.1);
  box(120, 0.5, 1.6, 'conc', 86, 4.6, -12, {parent: P4}); for (let i = 0; i < 15; i++) box(0.7, 8, 1.2, 'conc', 30 + i * 7, 0.6, -12, {parent: P4});
  const wfM = new THREE.MeshStandardMaterial({color: '#4f9fc8', transparent: true, opacity: 0.62, depthWrite: false, roughness: 0.5});
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(220, 7), wfM); m.position.set(s * 136, -3.5, 0.06); m.renderOrder = 5; P4.add(m); }
  { const bk = new THREE.Mesh(new THREE.PlaneGeometry(520, 8), M('clayS', {smooth: true})); bk.position.set(0, -4, -18.6); P4.add(bk); const fl = new THREE.Mesh(new THREE.PlaneGeometry(520, 18.6).rotateX(-Math.PI / 2), M('clayS', {smooth: true})); fl.position.set(0, -7.1, -9.6); P4.add(fl); }
  const NC = 160, stripOf = (role) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NC * 18), 3)); const nn = new Float32Array(NC * 18); for (let i = 2; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); const m = new THREE.Mesh(g, M(role, {smooth: true})); m.frustumCulled = false; P4.add(m); return m; };
  const xs4 = []; for (let i = 0; i <= NC; i++) { const u = i / NC * 2 - 1; xs4.push(70 * u + 160 * Math.pow(u, 5)); }
  const strips = [['clayS', 0], ['clayD', 1], ['clayS', 2], ['clayD', 3], ['rock', 4], ['clayD', 5], ['deep', 6]].map(([r, k]) => ({m: stripOf(r), k}));
  const bnd = (k, x, d) => { const load = sm((27 - Math.abs(x)) / 1.5); return [-7, -10.2, -13.4, -16.6, -19.8, -27, -36, -90][k] - load * d * [1, 0.75, 0.5, 0.25, 0, 0, 0, 0][k] + (k ? 0.25 * Math.sin(x * 0.15 + k) : 0); };
  { const L = []; for (let i = 0; i < 26; i++) L.push([-25 + i * 2, -19.4, 0.12, [0.1, 7.4, 0.1]]); inst(P4, boxG, 'sandW', L, {cast: false}); }
  const gh = new THREE.Group(); P4.add(gh); for (let i = 0; i < 30; i++) box(1.1, 0.22, 0.22, 'yell', -27.5 + i * 1.9, 6.1, 0.35, {parent: gh, cast: false, mat: {emissive: 1, ei: 0.45}});
  const arr = []; for (const x of [-16, 0, 16]) { const g = new THREE.Group(); g.position.set(x, 0, 0.5); P4.add(g); box(0.7, 2.4, 0.3, 'red', 0, 1.6, 0, {parent: g, cast: false}); const c = add(new THREE.ConeGeometry(1.1, 1.5, 4), 'red', 0, -0.2, 0, {parent: g, rot: [Math.PI, 0, 0], cast: false}); c.scale.z = 0.35; arr.push(g); }

  // материк на заднем плане: берег, деревья, дома (чтобы не было пустого моря)
  const coast = (parent, z, role, tw, seed) => { const s = new THREE.Shape(); s.moveTo(-320, -z + 440); s.lineTo(-320, -z); for (let i = -40; i <= 40; i++) s.lineTo(i * 8, -z + 5 * Math.sin(i * 0.7 + seed) + 3 * Math.sin(i * 1.9)); s.lineTo(320, -z + 440); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: false}); g.rotateX(-Math.PI / 2); add(g, role, 0, -0.3, 0, {parent, cast: false});
    const r = rnd(seed + 60), A = [], B = [], H = []; for (let i = 0; i < 330; i++) { const x = (r() - 0.5) * 230, zz = z - 11 - r() * r() * 110; if (r() < 0.6) A.push([x, 1.0, zz, 1.2 + r() * 1.3, r() * 3]); else if (r() < tw) B.push([x, 1.05, zz, [2.6 + r() * 2, 5 + r() * 12, 2.6 + r() * 2], r()]); else H.push([x, 1.05, zz, 2 + r(), r() * 3]); }
    inst(parent, crownG, 'leaf', A); inst(parent, wallG, 'white', H); inst(parent, roofG, 'tile', H); if (B.length) inst(parent, boxG, 'white', B, {material: towerM}); };
  coast(PL[3], -52, 'grass', 0.75, 3); coast(PL[2], -56, 'grass', 0.08, 7);

  // ═════ №3 Джуронг
  const P3 = PL[3];
  sea(P3, (x, z) => { let f = 0; for (const [a, b, r] of ISL) f += Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r * 1.7)); return sm((f - 0.12) / 0.5) * 0.9; });
  const f3 = (x, z) => { let f = 0; for (const [a, b, r] of ISL) { const n = 1 + 0.6 * (vnoise(x * 0.18 + 50, a + 50, z * 0.18 + 50) - 0.5); f += Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r * 0.62) * n); } return f; };
  const f3b = (x, z) => sm((1.02 - Math.hypot(x / 40, (z + 2) / 26)) / 0.14 + 0.25 * (vnoise(x * 0.1 + 50, 3, z * 0.1 + 50) - 0.5));
  const N3 = 130, g3 = grid(P3, N3, (u) => 50 * u, () => 0, () => tmp.set('#fff')), p3 = g3.geometry.attributes.position, c3 = g3.geometry.attributes.color, F3 = [], cGr = C3('#6fa85a'), cGr2 = C3('#94bd62'), cSd = C3('#efd9a6'), cFl = C3('#d8c79c');
  for (let i = 0; i < p3.count; i++) F3.push([f3(p3.getX(i), p3.getZ(i)), f3b(p3.getX(i), p3.getZ(i)), hash3(i, 2, 2)]);
  let last3 = -1;
  const upd3 = (k) => { if (k === last3) return; last3 = k; for (let i = 0; i < p3.count; i++) { const [a, b, n] = F3[i], y0 = Math.min(1.5, (a - 0.42) * 6), y1 = Math.min(1.25, (b - 0.4) * 5), rise = lerp(-3, y1, sm(k * 1.5 - 0.5 * (1 - Math.min(1, a * 2)))), isl = y0 > 0.6 && y0 >= rise - 0.35;
    p3.setY(i, Math.max(-2.5, Math.max(y0, rise)) + 0.12 * n); tmp.copy(isl ? (n > 0.5 ? cGr : cGr2) : cSd).lerp(cFl, isl ? 0 : n * 0.6); c3.setXYZ(i, tmp.r, tmp.g, tmp.b); } p3.needsUpdate = true; c3.needsUpdate = true; g3.geometry.computeVertexNormals(); };
  const tr3 = []; { const r = rnd(8); for (let i = 0; i < 900 && tr3.length < 190; i++) { const [a, b, R] = ISL[i % 7], an = r() * 6.28, d = R * 0.72 * Math.sqrt(r()), x = a + d * Math.cos(an), z = b + d * Math.sin(an); if (f3(x, z) > 0.75) tr3.push([x, 1.2, z, 0.55 + r() * 0.5, r() * 3, r()]); } }
  const tk = [], pp = []; [[-4, -4], [10, -4], [-20, 0], [15, 3], [31, 4], [-8, 14], [11, 15], [-1, -11], [-30, 1]].forEach(([cx, cz], n) => { for (let i = 0; i < 6; i++) { const x = cx + (i % 3) * 3 - 3, z = cz + Math.floor(i / 3) * 3.2 - 1.5; if (f3b(x, z) > 0.9) tk.push([x, 1.1, z, [1.25, 1.7 + 0.5 * hash3(i, n, 1), 1.25], 0, n / 9]); } });
  const tr3b = tr3.filter(([x, , z]) => !tk.some((e) => Math.hypot(e[0] - x, e[2] - z) < 2.1)); inst(P3, crownG, 'leaf', tr3b);
  const tkI = inst(P3, new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0), 'tankW', tk), tkR = inst(P3, new THREE.CylinderGeometry(1.06, 1.06, 0.08, 18).translate(0, 0.8, 0), 'roof', tk, {cast: false});
  for (const [x, z, h, i] of [[-13, -4, 9, 0], [24, 7, 11, 1], [3, 12, 8, 2]]) pp.push([x, 1.1, z, [0.6, h, 0.6], 0, 0.5 + i * 0.1]);
  const ppI = inst(P3, new THREE.CylinderGeometry(0.55, 1, 1, 8).translate(0, 0.5, 0), 'red', pp);
  const s3a = shipOf(P3, 14, 'pipe'), s3b = shipOf(P3, 11, 'hull');

  // ═════ №2 Флевополдер
  const P2 = PL[2], rad2 = (a) => 30 + 3.2 * Math.sin(a * 2 + 0.6) + 2.4 * Math.sin(a * 3 + 2);
  const out2 = (a) => [rad2(a) * 1.22 * Math.sin(a), rad2(a) * 0.86 * Math.cos(a)];
  const OUT = []; for (let i = 0; i < 120; i++) OUT.push(out2(i / 120 * Math.PI * 2));
  const inR = (x, z) => Math.hypot(x / 1.22, z / 0.86) / rad2(Math.atan2(x / 1.22, z / 0.86));
  const wM2 = new THREE.MeshStandardMaterial({color: '#2f86b8', roughness: 1});
  { const s = new THREE.Shape(); s.moveTo(-500, -500); s.lineTo(500, -500); s.lineTo(500, 500); s.lineTo(-500, 500); s.closePath(); s.holes.push(new THREE.Path(OUT.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM2); m.receiveShadow = true; P2.add(m);
    const rr = rnd(4), wv = []; for (let i = 0; i < 260; i++) { const x = (rr() - 0.5) * 240, z = (rr() - 0.6) * 200; if (inR(x, z) < 1.15) continue; wv.push([x, 0.02, z, [1.6 + rr() * 2.4, 0.12, 0.22], 0]); } inst(P2, boxG, 'cold', wv, {cast: false}); }
  const cMud = C3('#8a7358'), cMud2 = C3('#9d8666'), FC = ['#a8c95c', '#d9c85e', '#7fb256', '#e2b24a', '#c9d977', '#8cc070', '#d86a7a', '#b8a0d8'].map(C3), cCan = C3('#4f9cc4');
  // поля — отдельные плитки (чёткие края): цвет меняется с грязи на посевы
  const bed = grid(P2, 60, (u) => 44 * u, () => -4.3, () => tmp.copy(cMud)); bed.castShadow = false;
  const FW = 5.6, FD = 3.8, fl2 = []; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = i * FW, z = j * FD; if ([[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => inR(x + a * FW / 2, z + b * FD / 2) < 0.97)) fl2.push([x, -4.2, z, [FW - (i % 4 ? 0.12 : 0.7), 0.25, FD - (j % 3 ? 0.12 : 0.6)], 0, i, j]); }
  const flI = inst(P2, boxG, 'white', fl2, {cast: false, material: new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 1})});
  const upd2 = (g) => { fl2.forEach((e, n) => { const o = hash3(e[5], e[6], 2) * 0.4 + cl((e[0] + 40) / 80) * 0.6; tmp.copy(cMud).lerp(cMud2, hash3(n, 1, 1)).lerp(FC[Math.floor(hash3(e[5], e[6], 6) * 8)], sm((g * 1.4 - o) / 0.35)); flI.setColorAt(n, tmp); }); flI.instanceColor.needsUpdate = true;
    const c = bed.geometry.attributes.color; tmp.copy(cMud).lerp(cCan, sm(g * 1.5)); if (bed.userData.g !== g) { bed.userData.g = g; for (let i = 0; i < c.count; i++) c.setXYZ(i, tmp.r, tmp.g, tmp.b); c.needsUpdate = true; } };
  const seg2 = []; for (let i = 0; i < 120; i++) { const [x0, z0] = OUT[i], [x1, z1] = OUT[(i + 1) % 120], g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); P2.add(g); const L = Math.hypot(x1 - x0, z1 - z0) + 0.35; const s = new THREE.Shape(); s.moveTo(-2.4, -4.4); s.lineTo(2.4, -4.4); s.lineTo(0.75, 1.5); s.lineTo(-0.75, 1.5); s.closePath(); const eg = new THREE.ExtrudeGeometry(s, {depth: L, bevelEnabled: false}); eg.rotateY(Math.PI / 2); add(eg, 'dike', -L / 2, 0, 0, {parent: g}); box(L, 0.2, 0.7, 'conc', 0, 1.56, 0, {parent: g, cast: false, r: 0.02}); seg2.push(g); }
  const inW = (() => { const s = new THREE.Shape(OUT.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, wM2); m.receiveShadow = true; P2.add(m); return m; })();
  // насосные станции: дом на дамбе, струи наружу
  const pumps = []; for (const a of [0.95, 0.25, -0.4]) { const [x, z] = out2(a), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; P2.add(g); box(4.2, 2.6, 2.4, 'brick', 0, 2.8, 0, {parent: g}); box(4.6, 0.4, 2.8, 'roof', 0, 4.3, 0, {parent: g}); for (let k = -1; k <= 1; k++) box(0.7, 1.2, 0.2, 'glassDark', k * 1.2, 2.9, 1.24, {parent: g, cast: false}); const js = []; for (let k = -1; k <= 1; k++) js.push(K.tube([[k * 1.2, 1.4, 1.2], [k * 1.2, 1.5, 2.6], [k * 1.2, 0.9, 4.0], [k * 1.2, -0.1, 4.8]], 0.36, 'foam', {parent: g, cast: false, mat: {smooth: true}})); js.push(add(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 14), 'foam', 0, 0.05, 5.6, {parent: g, cast: false})); pumps.push({g, js}); }
  { const [x, z] = out2(0.95); T.pump = [x, 4, z]; }
  const h2 = [], t2 = [], tl = []; { const r = rnd(21); for (const [cx, cz, n, R] of [[-20, 6, 46, 7], [14, -8, 26, 5], [2, 13, 18, 4], [22, 6, 16, 4]]) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = R * Math.sqrt(r()), x = cx + d * Math.cos(a), z = cz + d * Math.sin(a) * 0.8; if (inR(x, z) > 0.88) continue; (r() < 0.75 ? h2 : t2).push([x, -3.97, z, 0.95 + r() * 0.4, r() < 0.5 ? 0 : 1.57, r()]); } for (const [x, z, h] of [[-22, 5, 6], [-19, 8, 4.5], [-17, 4, 5.2], [-24, 8, 3.6], [15, -9, 3.6]]) tl.push([x, -3.97, z, [1.5, h, 1.5], 0, 0.5]); }
  const hW = inst(P2, wallG, 'white', h2), hR = inst(P2, roofG, 'tile', h2), tI = inst(P2, crownG, 'leaf', t2), tlI = inst(P2, boxG, 'white', tl, {material: towerM});
  const s2a = shipOf(P2, 12, 'hull'), s2b = shipOf(P2, 9, 'pipe');
  const mills = []; for (let i = 0; i < 7; i++) { const [x, z] = out2(1.5 + i * 0.27), g = new THREE.Group(); g.position.set(x * 0.88, -4, z * 0.88); P2.add(g); cyl(0.16, 0.32, 9.5, 'white', 0, 4.75, 0, {parent: g}); const h = new THREE.Group(); h.position.set(0, 9.5, 0.5); g.add(h); for (let b = 0; b < 3; b++) { const e = box(0.36, 4, 0.12, 'white', 2 * Math.sin(b * 2.094), 2 * Math.cos(b * 2.094), 0, {parent: h, r: 0.03}); e.rotation.z = -b * 2.094; } mills.push({g, h, i}); }

  // ═════ №1 Рене-Левассёр
  const P1 = PL[1], N1 = 210;
  const cT = ['#5b935e', '#4c8757', '#6fa364', '#85b069'].map(C3), cRk = C3('#a39a94'), cRk2 = C3('#c5bcb2'), cBeach = C3('#cbb78f'), cBed = C3('#9a8a70'), cRiv = C3('#3b93c4'), cHot = C3('#ff8a3c'), cBurn = C3('#5a4640'), cPlain = C3('#a9b56a'), cPlain2 = C3('#c2b873');
  const land = grid(P1, N1, (u) => 125 * u + 330 * Math.pow(u, 7), H1, () => tmp.set('#fff')), pl = land.geometry.attributes.position, cL = land.geometry.attributes.color, HF = [], CF = [];
  for (let i = 0; i < pl.count; i++) { const x = pl.getX(i), z = pl.getZ(i), y = H1(x, z), n = hash3(i, 7, 1), r = Math.hypot(x, z);
    if (y > 15.5 + 3 * n && r < 40) tmp.copy(cRk).lerp(cRk2, n); else if (y < WL1 + 0.9) tmp.copy(cBed).lerp(cBeach, cl((y + 6) / 9)); else tmp.copy(cT[Math.floor(hash3(Math.floor(x / 9), Math.floor(z / 9), 2) * 4)]).lerp(cT[Math.floor(n * 4)], 0.5);
    if (z > 46 && Math.abs(x - vx(z)) < 2.2 && y < -5) tmp.copy(cRiv);
    HF.push(y); CF.push(tmp.r, tmp.g, tmp.b); }
  let lastL = ''; const col = new THREE.Color();
  const upd1 = (k, hot) => { const key = k + '_' + hot; if (key === lastL) return; lastL = key;
    for (let i = 0; i < pl.count; i++) { const x = pl.getX(i), z = pl.getZ(i), r = Math.hypot(x, z), flat = 8 + 1.6 * (vnoise(x * 0.05 + 50, 3, z * 0.05 + 50) - 0.5), n = hash3(i, 7, 1);
      const kk = sm(k * 1.5 - 0.5 * Math.min(1, r / 90)), rim = k < 1 ? 7 * Math.sin(Math.PI * kk) * Math.exp(-(((r - 58) / 9) ** 2)) : 0;
      pl.setY(i, lerp(flat, HF[i], kk) + rim);
      col.setRGB(CF[i * 3], CF[i * 3 + 1], CF[i * 3 + 2]);
      if (k < 1 || hot > 0) { tmp.copy(cPlain).lerp(cPlain2, n); const b = kk * sm((78 - r) / 14); tmp.lerp(cBurn, b); if (hot > 0) tmp.lerp(cHot, hot * b * (0.35 + 0.65 * vnoise(x * 0.12 + 50, 1, z * 0.12 + 50)) * sm((62 - r) / 12)); col.lerp(tmp, k < 1 ? 1 : cl(hot * 1.6)); }
      cL.setXYZ(i, col.r, col.g, col.b); }
    pl.needsUpdate = true; cL.needsUpdate = true; land.geometry.computeVertexNormals(); };
  const wat = grid(P1, 90, (u) => 130 * u, (x, z) => 0.16 * (hash3(x, z, 5) - 0.5), (x, y, z) => seaCol(x, z, 0), -130, DAMZ - 0.5); wat.castShadow = false;
  const firG = new THREE.LatheGeometry([[0.001, 0], [0.14, 0], [0.14, 0.4], [0.95, 0.4], [0.4, 1.4], [0.7, 1.4], [0.001, 3]].map(([a, b]) => new THREE.Vector2(a, b)), 6);
  const FL = []; { const r = rnd(33); for (let i = 0; i < 14000 && FL.length < 3600; i++) { const x = (r() - 0.5) * 240, z = lerp(-110, 150, r()), y = H1(x, z); if (y < WL1 + 1.3 || (y > 15 && Math.hypot(x, z) < 40)) continue; if (vnoise(x * 0.07 + 50, 6, z * 0.07 + 50) < 0.36) continue; if (z > DAMZ - 6 && Math.abs(x - vx(z)) < 24 && z < DAMZ + 40) continue; FL.push([x, y - 0.15, z, 0.85 + 0.6 * r(), r() * 3, r()]); } }
  const firI = inst(P1, firG, 'leafDark', FL);
  // древний лес до удара
  const AL = []; { const r = rnd(71); for (let i = 0; i < 900; i++) { const x = (r() - 0.5) * 260, z = lerp(-130, 165, r()); if (vnoise(x * 0.05 + 50, 9, z * 0.05 + 50) < 0.42) continue; AL.push([x, 7.4, z, 1.2 + r(), r() * 3]); } }
  const oldF = inst(P1, crownG, 'leafDark', AL);
  // плотина: ряд арок между контрфорсами (Даниэль-Джонсон)
  const DM = new THREE.Group(); P1.add(DM); DM.position.set(vx(DAMZ), 0, DAMZ);
  { const top = 5.2; for (let i = -5; i <= 5; i++) { const x = i * 4, b = Math.max(-8.5, H1(x + vx(DAMZ), DAMZ) - 2.5); if (b > top - 1) continue; const h = top - b;
      add(new THREE.CylinderGeometry(1.95, 1.95, h, 10, 1, false, Math.PI / 2, Math.PI), 'conc', x, b + h / 2, 0.4, {parent: DM, mat: {side: THREE.DoubleSide}});
      for (const e of i === 5 ? [-1, 1] : [-1]) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(4.2, 0); s.lineTo(0.7, h); s.lineTo(0, h); s.closePath(); const eg = new THREE.ExtrudeGeometry(s, {depth: 0.5, bevelEnabled: false}); eg.rotateY(-Math.PI / 2); add(eg, 'conc', x + e * 2 + 0.25, b, 0.2, {parent: DM}); } }
    box(45, 0.5, 1.8, 'stone', 0, top + 0.2, 0.2, {parent: DM}); }
  const sta = new THREE.Group(); P1.add(sta); sta.position.set(vx(DAMZ + 14) + 5, -9, DAMZ + 13); box(9, 4, 4, 'wall', 0, 2, 0, {parent: sta}); box(9.6, 0.4, 4.6, 'roof', 0, 4.2, 0, {parent: sta}); for (let k = 0; k < 4; k++) box(1.1, 1.6, 0.2, 'glass', -3 + k * 2, 2.2, 2.08, {parent: sta, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}});
  // круг площадью с Петербург
  const ringG = new THREE.Group(); P1.add(ringG); for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2; box(3.2, 1.0, 1.9, 'yell', 35.5 * Math.sin(a), 0, 35.5 * Math.cos(a), {parent: ringG, cast: false, r: 0.2, mat: {emissive: 1, ei: 0.5}, rot: [0, a, 0]}); }
  // астероид
  const ast = new THREE.Group(); P1.add(ast); add(blob(6.5, 12, 0.35, 1.3), 'rockA', 0, 0, 0, {parent: ast}); for (let i = 1; i < 12; i++) add(blob(6 - i * 0.38, 20 + i, 0.25, 1.3), i < 6 ? 'ember' : 'warm', i * 4.2, i * 5.4, -i * 2.4, {parent: ast, cast: false, mat: {emissive: 1, ei: 0.7}});
  const deb = []; for (let i = 0; i < 46; i++) deb.push({m: add(blob(0.8 + 1.4 * hash3(i, 2, 2), 40 + i, 0.3, 1.4, 1, 1, 1, 0), i % 3 ? 'rockA' : 'ember', 0, 0, 0, {parent: P1}), a: hash3(i, 1, 1) * 6.28, v: 34 + 46 * hash3(i, 3, 3), h: 26 + 34 * hash3(i, 4, 4)});

  const clouds = [cloud(sky, -90, 84, -190, 7, 51), cloud(sky, -10, 96, -210, 8, 52), cloud(sky, 80, 80, -180, 6.5, 53)];
  const nrm = (v) => (v === undefined ? 1 : v);
  const animate = (q) => {
    const t = q.t ?? 0, pn = Math.round(q.pl ?? 1);
    for (const k of [1, 2, 3, 4, 5]) PL[k].visible = k === pn;
    if (sun) { const d = sun.position.clone().sub(sun.target.position).normalize(); sun.position.copy(sun.target.position).addScaledVector(d, 320); }
    clouds.forEach((g) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * 0.4; });
    if (pn === 5) {
      const k = nrm(q.palm), tw = nrm(q.town), jn = nrm(q.jet);
      fr.forEach((f) => { const u = sm((k * 1.35 - f.ord) / 0.35); f.g.scale.set(Math.max(0.001, u), 1, lerp(0.5, 1, u)); f.g.visible = u > 0.01; });
      cresSeg.forEach((f) => { const u = sm((k * 1.3 - f.ord) / 0.3); f.g.position.y = lerp(f.y - 7, f.y, u); f.g.visible = u > 0.02; });
      growInst(pW, tw); growInst(pR, tw);
      dr.visible = jetIm.visible = jn > 0.01; dr.position.y = 0.12 * Math.sin(t * 1.3);
      const ax = T.ship[0] - 5, az = T.ship[2] - 6, bx = 20, bz = 3;
      for (let i = 0; i < 260; i++) { const u = ((t * 0.55 + i / 260) % 1 + 1) % 1, sp = 0.3 + 1.5 * u; o4.compose(v3.set(lerp(ax, bx, u) + (hash3(i, 1, 1) - 0.5) * sp * 1.6, lerp(2.4, 0.7, u) + 23 * u * (1 - u) + (hash3(i, 2, 1) - 0.5) * sp, lerp(az, bz, u) + (hash3(i, 3, 1) - 0.5) * sp * 1.6), qz.setFromAxisAngle(UP, i), s3.setScalar(0.45 + 0.55 * u)); jetIm.setMatrixAt(i, o4); } jetIm.instanceMatrix.needsUpdate = true;
    } else if (pn === 4) {
      const d = 4.2 * (q.sink ?? 0), u = q.fly ?? 0.5; isl4.position.y = 3.6 - d; gh.visible = d > 0.05; arr.forEach((g) => { g.visible = d > 0.05 && d < 4.15; g.position.y = 9 - d; });
      for (const {m, k} of strips) { const p = m.geometry.attributes.position; for (let i = 0; i < NC; i++) { const x0 = xs4[i], x1 = xs4[i + 1], a0 = bnd(k + 1, x0, d), a1 = bnd(k + 1, x1, d), b0 = bnd(k, x0, d), b1 = bnd(k, x1, d); [[x0, a0], [x1, a1], [x1, b1], [x0, a0], [x1, b1], [x0, b0]].forEach(([x, y], j) => p.setXYZ(i * 6 + j, x, y, 0)); } p.needsUpdate = true; }
      jetP.position.set(lerp(58, -30, u), 6.2 - d + 22 * Math.pow(1 - cl(u * 1.25), 1.4), -3.2); jetP.rotation.set(0, Math.PI, -0.12 * (1 - cl((u - 0.6) / 0.15)));
    } else if (pn === 3) {
      const tn = nrm(q.tanks); upd3(nrm(q.merge)); growInst(tkI, tn); growInst(tkR, tn); growInst(ppI, tn);
      s3a.position.set(-50 + ((t * 2.2) % 100), 0.1, 31); s3b.position.set(46, 0.1, 30 - ((t * 1.8) % 80)); s3b.rotation.y = Math.PI / 2;
    } else if (pn === 2) {
      const dk = nrm(q.dike), dy = nrm(q.dry), gn = nrm(q.green), on = dy > 0.02 && dy < 0.98;
      seg2.forEach((g, i) => { const u = sm((dk * 1.12 - ((i + 40) % 120) / 120) / 0.1); g.position.y = lerp(-6.5, 0, u); g.visible = u > 0.01; });
      s2a.position.set(-46 + ((t * 2) % 110), 0.1, 45); s2b.position.set(40 - ((t * 1.7) % 100), 0.1, -46); s2b.rotation.y = Math.PI; inW.position.y = lerp(0, -4.6, dy); inW.visible = dy < 0.995; upd2(gn);
      growInst(hW, gn); growInst(hR, gn); growInst(tI, gn); growInst(tlI, gn);
      pumps.forEach((p) => { p.g.visible = dk > 0.98; p.js.forEach((j) => { j.visible = on; }); });
      mills.forEach((m) => { const u = sm((gn * 1.6 - m.i * 0.1) / 0.5); m.g.scale.setScalar(Math.max(0.001, u)); m.g.visible = u > 0.01; m.h.rotation.z = -t * 1.1 + m.i; });
    } else {
      const h = q.hit ?? 1, fl = cl(h / 0.4), kr = cl((h - 0.4) / 0.6), dm = nrm(q.dam), s = q.spb ?? 0;
      upd1(kr, q.hot ?? 0); firI.visible = (q.wood ?? 1) > 0.5;
      ast.visible = h < 0.42; ast.position.set(lerp(62, 0, fl * fl), lerp(92, 6, fl * fl), lerp(-38, 0, fl * fl));
      oldF.visible = h < 0.4;
      deb.forEach((e) => { const u = kr; e.m.visible = kr > 0.01 && kr < 0.98; e.m.position.set(Math.sin(e.a) * e.v * (0.25 + u), 8 + e.h * 4 * u * (1 - u) - 6 * u * u, Math.cos(e.a) * e.v * (0.25 + u)); e.m.rotation.set(u * 6 + e.a, u * 5, 0); });
      wat.position.y = lerp(WL0, WL1, q.w ?? 1); wat.visible = (q.water ?? 1) > 0.5 && kr > 0.99;
      DM.position.y = lerp(-15, 0, sm(dm)); DM.visible = dm > 0.005; sta.visible = dm > 0.6; sta.position.y = lerp(-14, -9, sm((dm - 0.6) / 0.4));
      ringG.visible = s > 0.01; ringG.position.y = lerp(40, 21, sm(s)); ringG.scale.setScalar(lerp(0.3, 1, sm(s)));
    }
  };
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
