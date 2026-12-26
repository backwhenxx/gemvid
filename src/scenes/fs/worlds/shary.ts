// @ts-nocheck
// Мир «96 миллионов чёрных шаров» (27.12, «Разберём!», Ф1). Три места, каждое в начале координат, видно одно — q.loc.
// 0 — водохранилище в разрезе (срез z = 0): слева бетонный берег с самосвалом, вода, холмы, город вдали.
//     q: cov 0..1 — ковёр шаров выдвигается от берега; pour 0..1 — шары сыплются; br — бромид (точки), cl — хлор падает сверху,
//        bad — точки краснеют (бромат); ray — лучи солнца в воде; ev — вода испаряется; lvl — уровень воды (0 … −8.6); cap — крышка ползёт
// 1 — шар крупно на парапете (1 ед. ≈ 1,7 см): op — раскрывается, wat — вода внутри, wind — пустой шар уносит, bk 0..3 — вёдра, coin — монеты,
//     glass — стакан воды
// 2 — столбы воды одинаковой ширины: c1 — на производство, c2 — сбережено (высота в ед., 10 ед. = 1 млн т), mark — жёлтая черта
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 1.5;
export const SKYFOLLOW = true;
const cl = (x) => Math.min(1, Math.max(0, x));
const TOPY = 4.6, BX0 = -13, BX1 = -3.5, BED = -9.4, SHX = -9.7, R = 0.36, DXB = 0.74, DZB = 0.64, NZ = 92, NXB = 76;
// высота берега/дна вдоль x (на срезе), вглубь — чаша
const bank = (x) => (x < BX0 ? TOPY : x < BX1 ? lerp(TOPY, BED, (x - BX0) / (BX1 - BX0)) : BED + 0.35 * Math.sin(x * 0.5) * cl((x - BX1) / 4));
const bedH = (x, z) => {
  let y = bank(x);
  if (x > 66) y = lerp(y, 5, sm((x - 66) / 14));
  if (z < -84) y = Math.max(y, lerp(BED, 4.5, sm((-z - 84) / 16)));
  return y;
};

export const T = {
  brT: [1.2, -4.2, 0.4], badT: [2.4, -4.4, 0.4], clT: [0.2, -1.6, 0.4], truck: [-15.5, 8, -5], bed: [4, BED, -8], capT: [10, 0.7, -30],
  ball: [0, 3.2, 3], inW: [0.6, 1.9, 0.4], empty: [7.5, 3, 0], bucket: [0, 12, -12], tag1: [-7, 26, 5.2], tag2: [7, 14, 5.2], mk: [0, 29, 5.4], gl: [-4, 4, 0],
};
export const CAMS = {
  h0: {pos: [-3.5, 7.6, 24], look: [-10.6, 1.6, -5], fov: 48}, h1: {pos: [3, 9, 33], look: [-5.4, 0.6, -8], fov: 48},
  h2: {pos: [5, 13, 38], look: [0, 1, -18], fov: 50},
  u0: {pos: [2.5, 0.6, 21], look: [1.2, -3.4, 0], fov: 44}, u1: {pos: [2, -0.2, 19], look: [1.2, -3.8, 0], fov: 44},
  dr: {pos: [12, 12, 38], look: [5, -6, -18], fov: 50},
  cp0: {pos: [2, 24, 44], look: [10, -4, -22], fov: 52}, cp1: {pos: [0, 20, 40], look: [9, -4, -22], fov: 52},
  f0: {pos: [4, 4.5, 24], look: [-1, -1, -8], fov: 48}, f1: {pos: [6, 17, 42], look: [5, -2, -22], fov: 50}, u2: {pos: [3, 1.6, 24], look: [1.6, -2.6, -1], fov: 46},
  u3: {pos: [4, 4.6, 29], look: [2.6, -0.6, -8], fov: 46},
  b0: {pos: [3, 10, 35], look: [1.3, -1.6, 0], fov: 38}, b1: {pos: [2, 10.5, 32], look: [0.9, -1.4, 0], fov: 38},
  k0: {pos: [2, 11, 38], look: [0.5, -1.6, 0], fov: 38}, k1: {pos: [6, 38, 100], look: [0, -1, -4], fov: 44},
  g0: {pos: [2, 11, 37], look: [0, -1.2, 0], fov: 40}, g1: {pos: [0.6, 10, 33], look: [0, -0.8, 0], fov: 40},
  q0: {pos: [34, 22, 58], look: [-2, 11, 0], fov: 48}, q1: {pos: [32, 25, 68], look: [0, 12, 0], fov: 48}, q2: {pos: [40, 32, 96], look: [0, 19, 0], fov: 48},
  cover: {pos: [4, 12, 34], look: [-1, -1.5, -14], fov: 50},
};

export function build(scene, sky) {
  const K = makeKit(scene, {ballB: '#23262d', clay: '#c39269', soil: '#7d6450', slab: '#cfc8ba', dry: '#c9b27c', dry2: '#a9a566', chap: '#7f9658', hillA: '#c2ac7c', hillB: '#a99f8a', cat: '#e8a92e', catD: '#b97f1c', capM: '#b9bfb4', capL: '#8f978d',
    palmT: '#9a7a5a', palmL: '#5f9a56', zinc: '#a9b4bd', price: '#f6ecd2', cent: '#c9824a', wet: '#4f9fd6', cityA: '#c6cbd6', cityB: '#aab4c6', sunC: '#fff0b0', shellIn: '#4a4f5a', plant: '#8fa85e'});
  const {add, box, cyl, cloud, M, blob} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  if (sun) { const c = sun.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.near = 1; c.far = 400; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.1; }
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 420; }
  const G = [0, 1, 2].map(() => { const g = new THREE.Group(); scene.add(g); return g; });
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const C3 = (h) => new THREE.Color(h), tc = new THREE.Color(), o4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), e3 = new THREE.Euler();
  const put = (im, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { const S = Array.isArray(s) ? s : [s, s, s]; im.setMatrixAt(i, o4.compose(v3.set(x, y, z), q0.setFromEuler(e3.set(rx, ry, rz)), s3.set(S[0], S[1], S[2]))); };
  const inst = (parent, geo, material, n, cast = true) => { const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = cast; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im; };
  const grid = (parent, x0, x1, z0, z1, st, y, col) => {
    const nx = Math.round((x1 - x0) / st), nz = Math.round((z0 - z1) / st), P = [], Cc = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); if (i && j && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * st * 0.5; z += (hash3(i, j, 2) - 0.5) * st * 0.5; }
      const h = y(x, z); P.push(x, h, z); const c = col(x, h, z); Cc.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, VM); m.receiveShadow = true; parent.add(m); return m;
  };
  const cloudG = new THREE.Group(); sky.add(cloudG);
  [[-70, 74, -230, 7, 3], [40, 92, -250, 8, 11], [105, 66, -220, 6, 21], [-10, 118, -260, 6, 31]].forEach((c) => cloud(cloudG, ...c));
  const ballM = new THREE.MeshStandardMaterial({color: '#262a32', roughness: 0.42, metalness: 0.05});
  const ballG = new THREE.IcosahedronGeometry(1, 2);
  const hillsAt = (parent, z0, cA, cB, h, seed, y0) => grid(parent, -230, 230, z0, z0 - 90, 9, (x, z) => y0 + h * sm((z0 - z) / 50) * (0.45 + 0.9 * vnoise(x * 0.022 + seed, 3, z * 0.03 + seed)), (x, y, z) => tc.set(cA).lerp(C3(cB), vnoise(x * 0.06 + seed, 8, z * 0.06 + 40)));
  const winTex = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#dfe2e6'; g.fillRect(0, 0, 64, 128); for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) { g.fillStyle = hash3(i, j, 2) > 0.3 ? '#7f97b2' : '#a5b8cc'; g.fillRect(5 + i * 15, 5 + j * 12.6, 9, 7); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const towerM = new THREE.MeshStandardMaterial({map: winTex, roughness: 1});
  const palm = (parent, x, y, z, h, seed) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); cyl(0.13, 0.24, h, 'palmT', 0, h / 2, 0, {parent: g, seg: 6, rot: [0, 0, 0.03]});
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + seed, p = new THREE.Group(); p.position.set(0, h, 0); p.rotation.set(0, a, 0); g.add(p); const l = add(new THREE.ConeGeometry(0.34, 2.6, 4, 1), 'palmL', 1.1, -0.15 - 0.25 * (i % 2), 0, {parent: p}); l.rotation.set(0, 0, -1.85 - 0.25 * (i % 2)); l.scale.set(1, 1, 0.35); } };

  // ═════ 0 — водохранилище
  const L0 = G[0];
  { // разрез берега и дна
    const KK = {add: (g, r, x, y, z, o = {}) => add(g, r, x, y, z, Object.assign({parent: L0}, o))};
    const B = [bank, (x) => bank(x) - 1.3, (x) => Math.min(bank(x) - 2.6, lerp(-1.2, -11.6, sm((x + 17) / 13)) + 0.4 * Math.sin(x * 0.3)), (x) => lerp(-6.6, -15, sm((x + 18) / 14)) + 0.5 * Math.sin(x * 0.17), () => -30];
    cutFace(KK, ['soil', 'clay', 'sand', 'rock'], (k, x) => B[k](x), -60, 80, [], 0);
    const r = rnd(5); for (let i = 0; i < 100; i++) { const x = i < 60 ? -20 + r() * 44 : -26 + r() * 14, y = i < 60 ? -11.5 - r() * 9 : 1.6 - r() * 9 - Math.max(0, x + 16) * 1.3; add(blob(0.25 + r() * 0.4, i, 0.2, 1.4, 1.2, 0.8, 0.4, 0), i % 2 ? 'pebble' : 'stone', x, y, 0.05, {parent: L0, cast: false}); }
    grid(L0, -60, 150, 0, -110, 3, (x, z) => (x < BX1 + 2 && x > BX0 - 1.5 ? bank(x) - 0.25 : bedH(x, z)) - 0.02, (x, y, z) => (y > 2.6 ? tc.set('#c9b27c').lerp(C3('#93a45c'), vnoise(x * 0.2 + 40, 1, z * 0.2 + 60)) : tc.set('#b89f78').lerp(C3('#96805f'), vnoise(x * 0.25 + 50, 2, z * 0.25 + 70))));
  }
  // бетонная облицовка берега: плита со швами, парапет, дорога
  { const len = Math.hypot(BX1 - BX0, TOPY - BED), a = Math.atan2(BED - TOPY, BX1 - BX0);
    for (let i = 0; i < 9; i++) box(len, 0.35, 10.6, 'slab', (BX0 + BX1) / 2 + 0.05, (TOPY + BED) / 2 + 0.06, -5.4 - i * 10.9, {parent: L0, r: 0.05, rot: [0, 0, a]});
    box(9, 0.3, 98, 'asphalt', -18.6, TOPY + 0.12, -49.2, {parent: L0, r: 0.05}); box(0.7, 0.55, 98, 'concrete', -13.6, TOPY + 0.28, -49.2, {parent: L0, r: 0.08});
    for (let i = 0; i < 12; i++) box(0.18, 0.04, 2.6, 'white', -18.6, TOPY + 0.42, -4 - i * 8, {parent: L0, r: 0.01, cast: false});
    for (let i = 0; i < 9; i++) palm(L0, -25 - (i % 2) * 3, TOPY, -6 - i * 9.5, 7 + (i * 1.7) % 3, i); }
  // дальний берег, холмы, город в дымке
  hillsAt(L0, -104, '#b9a670', '#8f9c5e', 13, 30, 4); { const h2 = hillsAt(L0, -210, '#b7ad9a', '#a3a593', 62, 70, 2); h2.receiveShadow = false; }
  { const r = rnd(8), bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), im = inst(L0, bg, towerM, 46, false); for (let i = 0; i < 46; i++) { const u = i / 46, x = -34 + u * 74 + r() * 3, k = Math.exp(-((x - 6) ** 2) / 260); put(im, i, x * 0.8 + 6, 9, -132 - r() * 8, [1.7 + r() * 1.2, 5 + 13 * k * (0.35 + r() * 0.75) + r() * 2, 2.2]); } im.receiveShadow = false; }
  { const r = rnd(3), im = inst(L0, blob(1, 4, 0.2, 1.4, 1.2, 0.8, 1.1, 0), M('chap'), 130); for (let i = 0; i < 130; i++) { const far = i < 90; const x = far ? -40 + r() * 120 : -30 - r() * 22, z = far ? -99 - r() * 8 : -2 - r() * 80; put(im, i, x, (far ? 4.4 : TOPY) + 0.3, z, 0.7 + r() * 1.3, 0, r() * 6); } }
  // самосвал: кузов поднят, внутри шары
  const truck = new THREE.Group(); truck.position.set(-16.6, TOPY + 0.28, -4.6); L0.add(truck);
  { const g = truck; box(7.6, 0.45, 2.0, 'dark', -0.6, 1.0, 0, {parent: g}); box(2.1, 2.3, 2.5, 'cat', -4.4, 2.2, 0, {parent: g, r: 0.18}); box(1.0, 0.95, 2.56, 'glassDark', -4.75, 2.65, 0, {parent: g, r: 0.08}); box(0.3, 0.6, 2.3, 'catD', -5.5, 1.35, 0, {parent: g});
    for (const x of [-4.2, 0.6, 2.2]) for (const s of [-1, 1]) { cyl(0.72, 0.72, 0.5, 'tyre', x, 0.72, s * 1.15, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]}); cyl(0.32, 0.32, 0.54, 'metal', x, 0.72, s * 1.15, {parent: g, seg: 8, rot: [Math.PI / 2, 0, 0]}); }
    const b = new THREE.Group(); b.position.set(2.7, 1.35, 0); b.rotation.z = -0.62; g.add(b); box(5.8, 0.2, 2.6, 'cat', -2.9, 0, 0, {parent: b}); for (const s of [-1, 1]) box(5.8, 1.7, 0.16, 'cat', -2.9, 0.85, s * 1.25, {parent: b}); box(0.18, 1.9, 2.6, 'cat', -5.8, 0.9, 0, {parent: b});
    for (let i = 0; i < 4; i++) box(0.16, 1.7, 0.1, 'catD', -0.9 - i * 1.4, 0.85, 1.37, {parent: b, r: 0.02});
    cyl(0.16, 0.16, 3.2, 'metal', -0.7, 2.2, 0, {parent: g, rot: [0, 0, 0.25]});
    const im = inst(b, ballG, ballM, 150), r = rnd(2); for (let i = 0; i < 150; i++) put(im, i, -0.3 - r() * 5.2, 0.4 + r() * 1.35, (r() - 0.5) * 2.0, R); }
  // вода: торец (градиент) и гладь
  const wC = [C3('#62bfe6'), C3('#1f5f8e')], faceG = new THREE.PlaneGeometry(1, 1, 1, 10); { const p = faceG.attributes.position, c = []; for (let i = 0; i < p.count; i++) { tc.copy(wC[1]).lerp(wC[0], Math.pow(p.getY(i) + 0.5, 1.3)); c.push(tc.r, tc.g, tc.b); } faceG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); faceG.translate(0.5, 0.5, 0); }
  const faceM = new THREE.MeshBasicMaterial({vertexColors: true}), face = new THREE.Mesh(faceG, faceM); face.position.set(-13, BED - 0.6, -0.12); L0.add(face);
  const seaA = C3('#3f9fce'), seaB = C3('#2f86b8');
  const top = grid(L0, -13, 100, -0.12, -104, 2.4, (x, z) => (z > -0.3 ? 0 : 0.16 * (hash3(x, z, 5) - 0.5)), (x, y, z) => tc.copy(seaA).lerp(seaB, vnoise(x * 0.12 + 50, 2, z * 0.16 + 50)));
  const topM = VM.clone(); topM.roughness = 0.5; top.material = topM;
  // ковёр шаров
  const N = NXB * NZ, raft = inst(L0, new THREE.IcosahedronGeometry(1, 1), ballM, N), rx = new Float32Array(N), rz = new Float32Array(N), rp = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NXB; i++) { const k = j * NXB + i; rz[k] = -0.42 - j * DZB + (hash3(i, j, 4) - 0.5) * 0.12; rx[k] = i * DXB + (j % 2) * DXB / 2 + (hash3(i, j, 6) - 0.5) * 0.12 + 7 * vnoise(j * 0.11 + 3, 1, 4) + 2.2 * vnoise(j * 0.45, 8, 2); rp[k] = hash3(i, j, 9) * 6.28; }
  const deckM = new THREE.MeshStandardMaterial({color: '#1d2026', roughness: 0.8});
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1).translate(0.5, 0, 0), deckM); deck.receiveShadow = true; L0.add(deck);          // тёмная подложка под шарами
  const farD = grid(L0, -11, 100, -0.42 - NZ * DZB, -104, 1.6, (x, z) => 0.2 + 0.28 * hash3(x, z, 5), (x, y, z) => tc.set('#262a32').lerp(C3('#343944'), hash3(x, z, 3)));
  const rightD = grid(L0, SHX + NXB * DXB - 6, 100, -0.2, -0.42 - NZ * DZB, 1.6, (x, z) => 0.2 + 0.2 * hash3(x, z, 5), (x, y, z) => tc.set('#262a32').lerp(C3('#343944'), hash3(x, z, 3)));
  // сыплющиеся шары
  const NP = 260, fall = inst(L0, ballG, ballM, NP), fr = rnd(12), fs_ = Array.from({length: NP}, () => [fr(), fr(), fr(), fr()]);
  // точки в воде
  const dotM = new THREE.MeshBasicMaterial({color: '#ffffff'}), ND = 46, dots = inst(L0, new THREE.IcosahedronGeometry(1, 1), dotM, ND, false), clo = inst(L0, new THREE.IcosahedronGeometry(1, 1), dotM, ND, false);
  { const c = C3('#fff'); for (let i = 0; i < ND; i++) { dots.setColorAt(i, c); clo.setColorAt(i, c); } }
  const dr_ = rnd(31), DP = Array.from({length: ND}, (_, i) => { const u = (i % 8) / 8, v = Math.floor(i / 8) / 6; return [-3.6 + u * 11.4 + (dr_() - 0.5) * 1.0, -1.5 - v * 6.6 + (dr_() - 0.5) * 0.8, dr_() * 6.28]; });
  const cB = C3('#eaf7ff'), cCl = C3('#b8e04a'), cBad = C3('#ff4a35');
  // лучи солнца в воде
  const rayM = new THREE.MeshBasicMaterial({color: '#fff2b8', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide}), rays = [];
  for (let i = 0; i < 6; i++) { const w = 0.7 + 0.5 * (i % 3), x = -4.5 + i * 2.7, s = new THREE.Shape(); s.moveTo(x, 0); s.lineTo(x + w, 0); s.lineTo(x + w * 1.9 + 3.6, -9.2); s.lineTo(x + 3.2, -9.2); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), rayM); m.position.z = 0.06; m.renderOrder = 4; m.userData.noLine = true; L0.add(m); rays.push(m); }
  // пар
  const pufT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const pufs = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: pufT, transparent: true, depthWrite: false, opacity: 0})); s.userData = {x: -0.5 + hash3(i, 1, 1) * 11, z: -1.5 - hash3(i, 2, 1) * 26, o: hash3(i, 3, 1), noLine: true}; s.renderOrder = 8; L0.add(s); pufs.push(s); }
  // крышка
  const capG = new THREE.Group(); L0.add(capG); { for (let i = 0; i < 11; i++) box(9.6, 0.5, 98, i % 2 ? 'capM' : 'slab', 5 + i * 9.8, 0.55, -50, {parent: capG, r: 0.1}); for (let i = 0; i < 11; i++) for (let j = 0; j < 9; j++) box(8.4, 0.22, 0.5, 'capL', 5 + i * 9.8, 0.88, -5 - j * 11, {parent: capG, r: 0.06, cast: false}); }
  // трещины/лужа на дне при сливе
  const pud = add(new THREE.CircleGeometry(7, 18).rotateX(-Math.PI / 2), 'wet', 11, BED + 0.52, -26, {parent: L0, cast: false}); pud.scale.set(1.5, 1, 0.9); { const p = pud.geometry.attributes.position; for (let i = 1; i < p.count; i++) { const k = 0.6 + 0.7 * vnoise(p.getX(i) * 0.35 + 9, 1, p.getZ(i) * 0.35 + 9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }

  // ═════ 1 — шар крупно
  const L1 = G[1];
  box(300, 3, 120, 'slab', 0, -4.5, 27, {parent: L1, r: 0.2}); for (let i = -4; i < 5; i++) box(0.25, 0.05, 120, 'concreteCut', i * 26 + 13, -2.99, 27, {parent: L1, r: 0.01, cast: false});
  { const n = 1500, im = inst(L1, ballG, ballM, n); let k = 0; for (let j = 0; j < 25; j++) for (let i = 0; i < 60; i++) put(im, k++, (i - 30) * 6.1 + (j % 2) * 3.05, -7.4 + 0.5 * hash3(i, j, 1), -37 - j * 5.3, 3); const d = new THREE.Mesh(new THREE.PlaneGeometry(500, 150).rotateX(-Math.PI / 2), deckM); d.position.set(0, -8, -108); L1.add(d); }
  hillsAt(L1, -178, '#b9a670', '#8f9c5e', 46, 30, -8);
  { const r = rnd(8), im = inst(L1, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), towerM, 30, false); for (let i = 0; i < 30; i++) { const x = -60 + i * 4.4 + r() * 2, k = Math.exp(-((x - 14) ** 2) / 420); put(im, i, x * 0.8 + 4, -4, -168 - r() * 6, [2.6 + r() * 1.4, 7 + 14 * k * (0.35 + r() * 0.75), 3]); } im.receiveShadow = false; }
  [[-9.6, 8.5], [10.8, 9.5], [-16, 24], [17, 29], [-11, 42], [12, 47], [-24, 46], [27, 45]].forEach(([x, z]) => add(new THREE.SphereGeometry(3, 28, 20), 'ballB', x, 0, z, {parent: L1, material: ballM}));
  const RB = 3, hero = new THREE.Group(); L1.add(hero);
  const shM = (side) => new THREE.MeshStandardMaterial({color: side === THREE.BackSide ? '#565c69' : '#262a32', roughness: 0.4, side});
  const half = (parent, front) => { // полушарие ±z
    const g = new THREE.SphereGeometry(RB, 40, 28, front ? 0 : Math.PI, Math.PI), gi = new THREE.SphereGeometry(RB - 0.22, 40, 28, front ? 0 : Math.PI, Math.PI);
    const a = new THREE.Mesh(g, shM(THREE.FrontSide)), b = new THREE.Mesh(gi, shM(THREE.BackSide)); a.castShadow = true; parent.add(a, b);
    const ring = new THREE.Mesh(new THREE.RingGeometry(RB - 0.22, RB, 48), new THREE.MeshStandardMaterial({color: '#7b828f', side: THREE.DoubleSide, roughness: 0.7})); parent.add(ring); };
  half(hero, false);
  const lid = new THREE.Group(), lidH = new THREE.Group(); lidH.position.set(-RB, 0, 0); hero.add(lidH); lid.position.set(RB, 0, 0); lidH.add(lid); half(lid, true);
  // вода внутри: сегмент круга на срезе + половина диска поверхности
  const RI = RB - 0.26, WL = -0.35, wa = Math.asin(WL / RI), wi = new THREE.Group(); hero.add(wi);
  { const s = new THREE.Shape(); s.absarc(0, 0, RI, Math.PI - wa, 2 * Math.PI + wa, false); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 40), new THREE.MeshBasicMaterial({color: '#4fa9de', side: THREE.DoubleSide})); m.position.z = -0.06; wi.add(m);
    const d = new THREE.Mesh(new THREE.CircleGeometry(RI * Math.cos(wa), 40, 0, Math.PI).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#9bd8f2', side: THREE.DoubleSide})); d.position.set(0, WL, -0.07); wi.add(d); }
  const empty = add(new THREE.SphereGeometry(RB, 32, 24), 'ballB', 0, 0, 0, {parent: L1, material: ballM});
  const windM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false}), wl = [];
  for (let i = 0; i < 7; i++) { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [3, 0.5, 0], [6, 0, 0], [9, 0.4, 0]].map((p) => new THREE.Vector3(...p))), m = new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.09, 5), windM); m.userData = {y: 0.2 + i * 1.15, z: -4 + (i * 3.7) % 8, o: hash3(i, 5, 5), noLine: true}; L1.add(m); wl.push(m); }
  // ценник и монеты
  const priceG = new THREE.Group(); L1.add(priceG); { const cents = [25, 10, 1], rr = [1.42, 1.05, 1.12]; let y = -3; const role = ['zinc', 'zinc', 'cent']; [[-2.2, 8.6, 0], [1.4, 9.6, 1], [4.4, 7.8, 2]].forEach(([x, z, i]) => { cyl(rr[i] * 1.0, rr[i] * 1.0, 0.22, role[i], x, -2.86, z, {parent: priceG, seg: 28}); cyl(rr[i] * 0.8, rr[i] * 0.8, 0.06, role[i], x, -2.72, z, {parent: priceG, seg: 28}); }); }
  // гранулы пластика — сырьё шаров
  const gran = inst(L1, new THREE.CylinderGeometry(0.3, 0.3, 0.42, 9), ballM, 190); { const r = rnd(77); for (let i = 0; i < 190; i++) { const a = r() * 6.283, d = Math.pow(r(), 0.7), h = i < 90 ? (1 - d) * 1.1 : 0; put(gran, i, 0.8 + Math.cos(a) * d * 5.6, -2.76 + h, 10 + Math.sin(a) * d * 3.4, 1, r() * 3, r() * 6, r() * 3); } }
  // вёдра по 10 литров
  const pails = []; [[-17.5, -14], [0, -17], [17.5, -14]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); L1.add(g); g.userData.x = x;
    add(new THREE.CylinderGeometry(8.2, 6, 16, 28, 1, true), 'zinc', 0, 5, 0, {parent: g, mat: {smooth: true, side: THREE.DoubleSide, metal: 0.2, rough: 0.5}}); cyl(6, 6, 0.3, 'zinc', 0, -2.8, 0, {parent: g, seg: 28}); add(new THREE.TorusGeometry(8.25, 0.32, 8, 36), 'zinc', 0, 13, 0, {parent: g, rot: [Math.PI / 2, 0, 0]}); add(new THREE.TorusGeometry(7.2, 0.18, 6, 36), 'zinc', 0, 5.2, 0, {parent: g, rot: [Math.PI / 2, 0, 0]});
    add(new THREE.CircleGeometry(7.95, 32).rotateX(-Math.PI / 2), 'wet', 0, 12, 0, {parent: g, material: new THREE.MeshBasicMaterial({color: '#6cc0ea'})}); add(new THREE.TorusGeometry(8.2, 0.2, 6, 30, Math.PI), 'dark', 0, 13, 0, {parent: g, rot: [-1.15, 0, 0]}); pails.push(g); });
  // стакан
  const glassG = new THREE.Group(); glassG.position.set(-3.2, -3, 0.5); L1.add(glassG);
  { const gm = new THREE.MeshBasicMaterial({color: '#e9f6fb', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide}); const g1 = add(new THREE.CylinderGeometry(2.5, 2.0, 8, 32, 1, true), 'white', 0, 4, 0, {parent: glassG, material: gm, cast: false, ro: 6}); g1.userData.noLine = true;
    add(new THREE.CylinderGeometry(2.3, 1.88, 5.6, 32), 'wet', 0, 3.15, 0, {parent: glassG, material: new THREE.MeshBasicMaterial({color: '#7cc7ec', transparent: true, opacity: 0.72, depthWrite: false}), ro: 5, cast: false}); const tp = add(new THREE.CircleGeometry(2.3, 32).rotateX(-Math.PI / 2), 'wet', 0, 5.97, 0, {parent: glassG, material: new THREE.MeshBasicMaterial({color: '#c4e9f8'}), cast: false});
    add(new THREE.TorusGeometry(2.5, 0.09, 6, 40), 'white', 0, 8, 0, {parent: glassG, rot: [Math.PI / 2, 0, 0], cast: false}); cyl(2.0, 2.0, 0.35, 'ice', 0, 0.18, 0, {parent: glassG, seg: 32}); }

  // ═════ 2 — столбы воды
  const L2 = G[2];
  grid(L2, -160, 160, 60, -150, 5, (x, z) => 0.5 * (vnoise(x * 0.07 + 50, 1, z * 0.07 + 50) - 0.5) * sm((Math.hypot(x, z) - 18) / 14) - 0.05, (x, y, z) => tc.set('#cdb884').lerp(C3('#a3b068'), vnoise(x * 0.09 + 50, 2, z * 0.09 + 50)));
  hillsAt(L2, -130, '#b9a670', '#8f9c5e', 44, 30, -1);
  box(30, 0.6, 15, 'concrete', 0, 0.2, 0, {parent: L2, r: 0.1});
  { const r = rnd(17), bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), im = inst(L2, bg, towerM, 60); for (let i = 0; i < 60; i++) { let x = -46 + r() * 92, z = i < 26 ? 11 + r() * 16 : -16 - r() * 60; if (i < 26) x = -26 + (i % 13) * 4.2 + r(); put(im, i, x, 0, z, [1.8 + r() * 1.4, i < 26 ? 0.8 + r() * 1.7 : 2 + r() * 9, 1.8 + r()]); }
    const t = inst(L2, blob(1, 4, 0.2, 1.4, 1, 1.1, 1, 0), M('leaf'), 90); for (let i = 0; i < 90; i++) { put(t, i, -30 + r() * 60, 0.4, 9.5 + r() * 24, 0.4 + r() * 0.45, 0, r() * 6); } }
  const col = (x, a, b) => { const g = new THREE.Group(); g.position.set(x, 0.5, 0); L2.add(g); const m = new THREE.Mesh(new THREE.BoxGeometry(10, 1, 10, 1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({color: a, roughness: 0.35, emissive: a, emissiveIntensity: 0.18})); m.castShadow = true; m.receiveShadow = true; g.add(m); const t = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.35, 10.3), new THREE.MeshStandardMaterial({color: b, roughness: 0.4})); g.add(t);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = box(0.3, 1, 0.3, 'white', sx * 5.25, 0, sz * 5.25, {parent: g, r: 0.02}); p.geometry.translate(0, 0.5, 0); p.userData.post = 1; } return {g, m, t}; };
  const A1 = col(-7, '#3f9bd2', '#a4dcf4'), A2 = col(7, '#4fb58a', '#b5ecd2');
  const mk = box(27, 0.35, 0.35, 'yell', 0, 29.5, 5.6, {parent: L2, r: 0.05, mat: {emissive: true, ei: 0.4}}); mk.material = new THREE.MeshBasicMaterial({color: '#FFD54A'}); mk.castShadow = false;

  const FULL = NXB * DXB + 9;
  function animate(q) {
    const loc = Math.round(q.loc ?? 0), t = q.t ?? 0;
    G.forEach((g, i) => (g.visible = i === loc));
    if (loc === 0) {
      const lvl = q.lvl ?? 0, cov = q.cov ?? 0, fr0 = cov * FULL, cap = q.cap ?? 0;
      face.scale.set(100, lvl - BED + 0.6, 1); face.visible = top.visible = lvl > BED + 0.25; top.position.y = lvl;
      const dk = 1 - 0.55 * sm((cov - 0.35) / 0.5) - 0.4 * cap; faceM.color.setRGB(dk, dk, lerp(dk, 1, 0.25));
      if ((q.bad ?? 0) > 0) faceM.color.lerp(tc.set('#f2b0a0'), 0.45 * q.bad);
      pud.visible = lvl < BED + 0.6;
      raft.visible = deck.visible = cov > 0.002;
      if (raft.visible) { for (let k = 0; k < N; k++) { const x = SHX + fr0 - rx[k]; const s = x < SHX - 0.2 ? 0 : R; put(raft, k, x, lvl + 0.1 + (x < SHX + 0.7 ? (SHX + 0.7 - x) * 0.9 : 0) + 0.045 * Math.sin(t * 1.3 + rp[k] + x * 0.2), rz[k], s || 1e-5, rp[k], rp[k] * 2, 0); } raft.instanceMatrix.needsUpdate = true; }
      deck.scale.set(Math.max(0.01, fr0 - 10.5), 1, NZ * DZB); deck.position.set(SHX, lvl + 0.02, -0.5 - NZ * DZB / 2); deck.visible = fr0 > 11;
      farD.visible = rightD.visible = cov > 0.985; farD.position.y = rightD.position.y = lvl;
      const po = q.pour ?? 0; fall.visible = po > 0.01;
      if (fall.visible) { for (let i = 0; i < NP; i++) { const [a, b, c, d] = fs_[i], u = ((t * 0.55 + a) % 1 + 1) % 1; const on = b < po; let x, y;
        if (u < 0.3) { const k = u / 0.3; x = lerp(-13.9, -12.3, k); y = lerp(6.3, bank(-12.3) + 0.55, k * k); } else { const k = (u - 0.3) / 0.7, e = Math.pow(k, 0.85); x = lerp(-12.3, SHX + 0.7, e); y = Math.max(lvl + 0.15, bank(x) + 0.55) + 0.75 * Math.abs(Math.sin(k * 9 + d * 6)) * (1 - k) * d; }
        const sp = lerp(0.9, 5.2, sm(u)); put(fall, i, x, y + (c * 0.5) * (1 - u), Math.min(-0.5, -4.6 + (c - 0.5) * 2 * sp), on ? R : 1e-5, u * 14 + d * 6, 0, d * 6); } fall.instanceMatrix.needsUpdate = true; }
      const br = q.br ?? 0, cx = q.cl ?? 0, bad = q.bad ?? 0; dots.visible = br > 0.01; clo.visible = cx > 0.01 && br > 0.01;
      if (dots.visible) { for (let i = 0; i < ND; i++) { const [x, y, f] = DP[i], X = x + 0.25 * Math.sin(t * 0.7 + f), Y = y + 0.2 * Math.sin(t * 0.9 + f * 2), a = sm((br * 1.6 - (i * 0.37 % 1) * 0.6)), b = sm(bad * 1.8 - (i * 0.61 % 1) * 0.8);
        put(dots, i, X, Y, 0.35, 0.2 * a * (1 + 0.5 * b) + 1e-5); dots.setColorAt(i, tc.copy(cB).lerp(cBad, b));
        const h = sm(cx * 1.7 - (i * 0.83 % 1) * 0.7), ox = 0.75 * Math.cos(f * 3), oy = 0.6 * Math.sin(f * 3); put(clo, i, X + ox * (1 - b), lerp(1.6, Y + oy * (1 - b), h), 0.38, (h > 0.01 ? 0.2 : 0) * (1 - b * 0.98) + 1e-5); clo.setColorAt(i, cCl); }
        for (const m of [dots, clo]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
      const ray = q.ray ?? 0; rayM.opacity = 0.3 * ray; rays.forEach((m, i) => { m.visible = ray > 0.01; m.position.x = 0.35 * Math.sin(t * 0.5 + i); m.position.y = lvl; });
      const ev = q.ev ?? 0; pufs.forEach((s) => { const u = ((t * 0.22 + s.userData.o) % 1 + 1) % 1; s.visible = ev > 0.02; s.position.set(s.userData.x + u * 1.6, 0.6 + u * 7.5, s.userData.z); s.scale.set(2.2 + u * 3.2, 2.8 + u * 4, 1); s.material.opacity = 0.3 * ev * Math.sin(Math.PI * u); });
      capG.visible = cap > 0.005; capG.position.x = lerp(74, -9.2, cap);
    } else if (loc === 1) {
      gran.visible = (q.gran ?? 0) > 0.5; const op = q.op ?? 0; lidH.rotation.y = -op * 2.0; wi.visible = op > 0.01; hero.position.set(q.hx ?? 0, 0, 0);
      const w = q.wind ?? 0, e = q.emp ?? 0; empty.visible = e > 0 && w < 0.995; const ww = sm(w); empty.position.set(7.4 + 26 * ww * ww, 3.4 * Math.abs(Math.sin(ww * 5)) * ww * 1.6, -1.5 - 6 * ww); empty.rotation.z = -ww * 14;
      wl.forEach((m) => { const u = ((t * 0.8 + m.userData.o) % 1 + 1) % 1; m.visible = (q.gust ?? 0) > 0.02; m.position.set(-16 + u * 30, m.userData.y, m.userData.z); }); windM.opacity = 0.7 * (q.gust ?? 0);
      priceG.visible = (q.coin ?? 0) > 0.01; priceG.position.y = lerp(9, 0, sm(q.coin ?? 0));
      pails.forEach((g, i) => { const k = cl((q.bk ?? 0) - i); g.visible = k > 0.001; const f = cl(k / 0.8); g.position.y = 42 * (1 - f * f) + (k > 0.8 ? 0.8 * Math.sin((k - 0.8) / 0.2 * Math.PI) : 0); });
      glassG.visible = (q.glass ?? 0) > 0.5;
    } else {
      [[A1, q.c1 ?? 0], [A2, q.c2 ?? 0]].forEach(([A, h]) => { A.g.visible = h > 0.02; A.m.scale.y = Math.max(0.02, h); A.t.position.y = h + 0.1; A.g.children.forEach((c) => { if (c.userData.post) { c.position.y = 0; c.scale.y = Math.max(0.02, h); } }); });
      mk.visible = (q.mark ?? 0) > 0.01; mk.scale.x = Math.max(0.01, q.mark ?? 0);
    }
  }
  return {animate, wins: K.wins, lamps: K.lamps};
}
