// @ts-nocheck
// Мир «Соляная пещера с нефтью» (24.12, «Энциклопедия!», Ф6). 1 ед. = 10 м (пещера 76 ед. = 760 м; толща над ней сжата, скважина толще настоящей).
// Постоянный разрез по z=0. Лицо соли — своя сетка: общие полосы + «колонны» вокруг пещер, где край соли идёт по радиусу r(y),
// поэтому пещера растёт на глазах (grow) и расширяется (ex). Внутри — задняя половина стенки и две жидкости: вода снизу, нефть сверху.
// q: t, grow (0 скважина … 1 пещера), ex (растворение после откачки 0..1), lev (граница вода/нефть: 0 дно … 1 верх), drill (0..1 глубина скважины),
//    der (вышка 0..1), inj (вода вниз 0..1), up (поток вверх 0..1), upc (0 рассол, 1 нефть), dis (кристаллы тают 0..1), tow (0..2 башни), ruler (0..1),
//    br (0..8 бочки), sh (помост 0..1), leak (капли бьются о стенку 0..1), sq (стрелки давления 0..1), crack (0..1), old (пунктир прежней стенки 0..1), coin (0..1), hs (дом 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, ground, house, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.8;
const cl = (v) => Math.min(1, Math.max(0, v));
export function S(x, z) { return 0.5 * sm((-z - 22) / 14) * Math.sin(x * 0.09 + 1) + 0.03 * Math.sin(x * 0.7 + z * 0.5); }
const X0 = -130, X1 = 130, BOT = -200;
const CT = -32, CB = -108, CH = CT - CB;           // верх и низ пещеры
const PT = -29, PB = -112, PW = 7;                 // колонна соли вокруг пещеры
const saltTop = (x) => -21 - 46 * sm((Math.abs(x) - 66) / 46) + 0.6 * Math.sin(x * 0.16) + 0.3 * Math.sin(x * 0.41 + 1);
const B = [(x) => S(x, 0), (x) => -1.1 + 0.1 * Math.sin(x * 0.5), (x) => -6 + 0.4 * Math.sin(x * 0.12 + 1), (x) => -12.5 + 0.5 * Math.sin(x * 0.09 + 2), (x) => Math.min(-13.5, saltTop(x))];
const LAYERS = ['soil', 'clay', 'sandL', 'slate'];
const NBX = [-46, -23, 23, 46, 69, -69];

// радиус стенки по высоте: купол сверху, чаша снизу, лёгкие «волны» выщелачивания
const prof = (y, seed) => {
  const u = (y - CB) / CH; if (u <= 0 || u >= 1) return 0;
  const cap = Math.sqrt(1 - Math.pow(cl((u - 0.94) / 0.06), 2)) * Math.sqrt(1 - Math.pow(cl((0.05 - u) / 0.05), 2));
  return cap * (3.9 + 0.32 * Math.sin(y * 0.21 + seed) + 0.2 * Math.sin(y * 0.55 + seed * 2.3) + 0.45 * sm((0.4 - u) / 0.4));
};
const rad = (y, g, ex, seed = 0) => { const p = prof(y, seed); return Math.max(Math.min(p, 0.62), lerp(0.62, p, g)) * (p > 0 ? 1 : 0) + ex * (p > 0.5 ? 0.75 + 0.55 * sm((CB + 34 - y) / 30) : 0) * cl(p / 3); };

export const T = {
  cave: [-2.6, -62, 0.1], top: [0, -33, 0.1], bottom: [0, -106, 0.1], salt: [9.5, -58, 0.05], salt2: [-10, -74, 0.05], well: [0.5, -14, 0.3], wellS: [0, 2.6, 0.3],
  pond: [-19, 0.1, -9], tow: [12.5, -52, 3], tow1: [12.5, -86, 3], tow2: [12.5, -53, 3], ruler: [-7.6, -70, 0.4], tank: [18, 5.2, -8], brine: [0.6, -20, 0.5], oil: [2.2, -60, 0.1], water: [2, -98, 0.1],
  crack: [8.2, -66.4, 0.2], wall: [4.1, -60, 0.1], old: [4.0, -80, 0.2], add: [5.0, -92, 0.1], face: [0, -100, 0.1], nb: [23, -40, 0.1], coinT: [21, 13, -6], coinW: [7.8, 0.9, -3], house: [-8, 5, -3], saltD: [6, -38, 0.1], bore: [0.3, -84, 0.2], oilLow: [-2, -86, 0.1], brl: [1.4, 1.4, 1.5],
};
export const CAMS = {
  h1: {pos: [10, -56, 52], look: [0, -66, 0], fov: 46},
  h2: {pos: [6, -50, 96], look: [1, -67, 0], fov: 50},
  tow: {pos: [9, -56, 104], look: [4, -68, 0], fov: 50},
  wide: {pos: [0, 16, 172], look: [0, -56, 0], fov: 52},
  station: {pos: [7, 9, 36], look: [0, 1.5, -4], fov: 46},
  drillD: {pos: [8, -20, 60], look: [0, -30, 0], fov: 48},
  bore: {pos: [8, -78, 52], look: [0, -84, 0], fov: 46},
  grown: {pos: [6, -58, 88], look: [0, -66, 0], fov: 50},
  up1: {pos: [6, 3, 44], look: [0, -6, 0], fov: 48},
  barrels: {pos: [4, 6.5, 26], look: [0, 1.2, -2], fov: 46},
  midS: {pos: [-40.15, -54, 44.59], look: [0, -66, 0], fov: 46},
  midE: {pos: [-4.81, -63, 45.75], look: [0, -66, 0], fov: 46},
  wall: {pos: [6, -58, 30], look: [4, -61, 0], fov: 44},
  sq: {pos: [7, -62, 34], look: [4.5, -66, 0], fov: 46},
  crack: {pos: [8, -63.5, 24], look: [6, -66, 0], fov: 44},
  puzzle: {pos: [5, -50, 84], look: [0, -62, 0], fov: 50},
  low: {pos: [7, -90, 40], look: [0, -97, 0], fov: 46},
  rise: {pos: [6, -26, 48], look: [0, -36, 0], fov: 48},
  tanks: {pos: [14.6, 9.5, 34], look: [14.4, 2.6, -6], fov: 50},
  finE: {pos: [13.54, 7, 76.82], look: [0, -30, 0], fov: 52},
  tanks2: {pos: [14.6, 8.5, 29], look: [14.4, 2.6, -6], fov: 50},
  cover: {pos: [8, -58, 74], look: [1.5, -66, 0], fov: 46},
};
export const ORBITS = {
  mid: {c: [0, -66, 0], r: [60, 46], h: [12, 3], a: [-42, -6], fov: 46},
  fin: {c: [0, -30, 0], r: [56, 78], h: [38, 37], a: [-30, 10], fov: 52},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 230; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.far = 160; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {grass: '#93c160', soil: '#6f4f3e', clay: '#c98a5e', sandL: '#e8cc92', slate: '#8a90a8', hillMid: '#8fb886', hillFar: '#b9c9d8',
    steel: '#8b96a1', steelD: '#4d565f', chan: '#2b3138', red: '#cf4b3a', white: '#f3efe6', iron: '#7a5238', yellow: '#f2c230', wB: '#4ab0f0', oB: '#e08a2e', crys: '#fff8f4',
    barB: '#3f8fd8', barO: '#e0a02e', gold: '#f2c230', crackC: '#3a2018', arrow: '#e8643c', tankW: '#e9e5dc', tankC: '#a9b0b6', water: '#4aa8e8', bld: '#d9c9a8'});
  const {add, box, cyl, pipe, tree, cloud, blob} = K;
  const DS = {side: THREE.DoubleSide};

  // ── слои над солью, поверхность, холмы
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, [], 0, 0.5);
  ground(K, S, 'grass', X0, X1, -60, 1.6);
  hills(K, 'hillMid', -58, -100, (x, z) => S(x, -60) - 0.3 + 6 * sm((-z - 58) / 26) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + 0.8 * vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -96, -190, (x, z) => 5 + 15 * sm((-z - 96) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 1.6 * vnoise(x * 0.07, 3, z * 0.07), 5);

  // ── соль: текстура с мягкими складками, единые uv по миру
  const saltT = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const im = g.createImageData(512, 512);
    const A = [232, 205, 198], Bc = [214, 176, 168], C = [244, 228, 222];
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const a = x / 512 * Math.PI * 2, v = y / 512 * Math.PI * 2;
      const w = Math.sin(v * 5 + 1.6 * Math.sin(a * 2) + 0.8 * Math.sin(a * 3 + v)) * 0.5 + 0.5, w2 = Math.sin(v * 11 + 1.3 * Math.sin(a + 1) + a) * 0.5 + 0.5;
      const k1 = sm((w - 0.45) / 0.5) * 0.75, k2 = sm((w2 - 0.7) / 0.3) * 0.6; const i = (y * 512 + x) * 4;
      for (let j = 0; j < 3; j++) { let q = lerp(A[j], Bc[j], k1); q = lerp(q, C[j], k2); im.data[i + j] = q; } im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const saltM = new THREE.MeshStandardMaterial({map: saltT, roughness: 1, side: THREE.DoubleSide});
  const UV = 46;
  const strip = (quads) => { const P = [], N = [], U = []; for (const [xa, xb, a0, a1, b0, b1] of quads) for (const [x, y] of [[xa, a0], [xb, b0], [xb, b1], [xa, a0], [xb, b1], [xa, a1]]) { P.push(x, y, 0); N.push(0, 0, 1); U.push(x / UV, y / UV); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; };
  { const Q = []; const cols = [0, ...NBX];
    for (let x = X0; x < X1; x += 1) { const hit = cols.some((c) => x >= c - PW && x < c + PW);
      if (hit) { Q.push([x, x + 1, PT, saltTop(x), PT, saltTop(x + 1)]); Q.push([x, x + 1, BOT, PB, BOT, PB]); } else Q.push([x, x + 1, BOT, saltTop(x), BOT, saltTop(x + 1)]); }
    const m = new THREE.Mesh(strip(Q), saltM); scene.add(m); }

  // ── пещера: лицо соли вокруг неё, задняя стенка, жидкости
  const NR = 96, SEG = 20;
  const shellM = new THREE.MeshStandardMaterial({color: '#e9d2ca', roughness: 1, side: THREE.DoubleSide, flatShading: true, emissive: new THREE.Color('#8a5a50'), emissiveIntensity: 0.18});
  const oilM = new THREE.MeshStandardMaterial({color: '#4a2a18', roughness: 0.5, transparent: true, opacity: 0.93, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color('#5a2f12'), emissiveIntensity: 0.3});
  const watM = new THREE.MeshStandardMaterial({color: '#3f9fe0', roughness: 0.4, transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide, emissive: new THREE.Color('#2a7fc0'), emissiveIntensity: 0.25});
  // объём жидкости: тёмные края, мягкие блики вдоль столба
  const liqT = (lo, hi) => { const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, lo); g.addColorStop(0.16, '#a8a8a8'); g.addColorStop(0.3, hi); g.addColorStop(0.42, '#b0b0b0'); g.addColorStop(0.75, '#8c8c8c'); g.addColorStop(0.86, '#a0a0a0'); g.addColorStop(1, lo); x.fillStyle = g; x.fillRect(0, 0, 256, 8);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  oilM.map = oilM.emissiveMap = liqT('#4a4a4a', '#ffffff'); watM.map = liqT('#8a8a8a', '#ffffff'); watM.color.set('#6cc0ff'); watM.emissive.set('#1f78c0'); watM.emissiveIntensity = 0.35;
  const rimM = new THREE.MeshStandardMaterial({color: '#8c5a4c', roughness: 1, side: THREE.DoubleSide});
  const mirM = new THREE.MeshStandardMaterial({color: '#f0b45a', roughness: 0.4, side: THREE.DoubleSide, emissive: new THREE.Color('#c07a2a'), emissiveIntensity: 0.4});
  const RY = []; for (let i = 0; i <= NR; i++) { // гуще у верха и низа
    const u = i / NR; RY.push(PB + (PT - PB) * (u - 0.09 * Math.sin(u * Math.PI * 2) / 1.0 * 0.9)); }
  for (const yy of [CB, CT]) { let b = 0; RY.forEach((y, i) => { if (Math.abs(y - yy) < Math.abs(RY[b] - yy)) b = i; }); RY[b] = yy; }
  const grid = (cols, rows, mat, ro = 0) => { const g = new THREE.BufferGeometry(); const n = (cols + 1) * (rows + 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const nn = new Float32Array(n * 3); for (let i = 0; i < n; i++) nn[i * 3 + 2] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    const I = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1; I.push(a, b, c, b, d, c); } g.setIndex(I);
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = ro; scene.add(m); return m; };
  const cavern = (cx, seed) => {
    const L = grid(1, NR, saltM), R = grid(1, NR, saltM), sh = grid(SEG, NR, shellM), oil = grid(1, 60, oilM, 5), wat = grid(1, 60, watM, 5), mir = grid(SEG, 1, mirM, 4), rl = grid(1, NR, rimM), rr = grid(1, NR, rimM);
    for (const m of [oil, wat]) { const u = m.geometry.attributes.uv; for (let j = 0; j <= 60; j++) { u.setXY(j * 2, 0, j / 60); u.setXY(j * 2 + 1, 1, j / 60); } }
    return (g, ex, lev) => {
      const pl = L.geometry.attributes.position, pr = R.geometry.attributes.position, ul = L.geometry.attributes.uv, ur = R.geometry.attributes.uv, ps = sh.geometry.attributes.position;
      for (let j = 0; j <= NR; j++) { const y = RY[j], r = rad(y, g, ex, seed);
        const put = (p, u, i, x) => { p.setXYZ(j * 2 + i, x, y, 0); u.setXY(j * 2 + i, x / UV, y / UV); };
        put(pl, ul, 0, cx - PW); put(pl, ul, 1, cx - r); put(pr, ur, 0, cx + r); put(pr, ur, 1, cx + PW);
        const w = r > 0 ? 0.24 : 0, q1 = rl.geometry.attributes.position, q2 = rr.geometry.attributes.position; q1.setXYZ(j * 2, cx - r - w, y, 0.03); q1.setXYZ(j * 2 + 1, cx - r, y, 0.03); q2.setXYZ(j * 2, cx + r, y, 0.03); q2.setXYZ(j * 2 + 1, cx + r + w, y, 0.03);
        for (let i = 0; i <= SEG; i++) { const a = Math.PI * i / SEG; ps.setXYZ(j * (SEG + 1) + i, cx + Math.cos(a) * r, y, -Math.sin(a) * r); } }
      for (const a of [pl, pr, ul, ur, ps, rl.geometry.attributes.position, rr.geometry.attributes.position]) a.needsUpdate = true; sh.geometry.computeVertexNormals();
      const yw = lerp(CB + 0.05, CT - 0.05, cl(lev));
      const fill = (m, y0, y1) => { const p = m.geometry.attributes.position; for (let j = 0; j <= 60; j++) { const y = lerp(y0, y1, j / 60), r = Math.max(0.001, rad(y, g, ex, seed) - 0.03); p.setXYZ(j * 2, cx - r, y, -0.04); p.setXYZ(j * 2 + 1, cx + r, y, -0.04); } p.needsUpdate = true; m.visible = y1 - y0 > 0.12; };
      fill(wat, CB + 0.02, yw); fill(oil, yw, CT - 0.02);
      const pm = mir.geometry.attributes.position, rw = Math.max(0.001, rad(yw, g, ex, seed) - 0.05); for (let i = 0; i <= SEG; i++) { const a = Math.PI * i / SEG; pm.setXYZ(i, cx, yw, -0.05); pm.setXYZ(SEG + 1 + i, cx + Math.cos(a) * rw, yw, -Math.sin(a) * rw - 0.05); } pm.needsUpdate = true; mir.visible = lev > 0.01 && lev < 0.99;
    };
  };
  const main = cavern(0, 0);
  NBX.forEach((x, i) => { cavern(x, 1.7 + i * 1.3)(1, 0, [0.06, 0.12, 0.05, 0.3, 0.1, 0.18][i]);
    box(1.1, 31.7, 0.1, 'steelD', x, (CT + 0.4) / 2, 0.08, {r: 0.02, cast: false}); box(0.5, 32, 0.12, 'oB', x, CT / 2, 0.12, {r: 0.02, cast: false});
    cyl(0.6, 0.75, 1.6, 'red', x, 0.8, -0.2, {seg: 10}); box(2, 0.4, 0.5, 'steel', x, 1.4, -0.2); });
  // кристаллы в соли
  { const r = rnd(12); for (let i = 0, n = 0; i < 700 && n < 90; i++) { const x = lerp(-60, 60, r()), y = lerp(-128, -25, r()); if (y < PB || [0, ...NBX].some((c) => Math.abs(x - c) < 7.4) && y < PT + 1) { if (Math.abs(x) < 5.6 || [0, ...NBX].some((c) => Math.abs(x - c) < 6)) continue; }
    const s = 0.16 + r() * 0.26; box(s, s, s * 0.5, 'crys', x, y, 0.03, {r: 0.01, cast: false, rot: [0, 0, r() * 1.5]}); n++; } }

  // ── скважина: канал с двумя дорожками до верха пещеры, труба до дна
  const well = new THREE.Group(); scene.add(well);
  const WH = -CT + 0.6, wy = -WH / 2 + 0.3;
  box(2.5, WH, 0.06, 'chan', 0, wy, 0.06, {parent: well, r: 0.01, cast: false});
  for (const x of [-1.25, 0, 1.25]) box(x === 0 ? 0.16 : 0.26, WH, 0.3, 'steel', x, wy, 0.16, {parent: well, r: 0.03, cast: false});
  const tubeL = CT - (CB + 3); const tubing = cyl(0.34, 0.34, tubeL, 'steel', -0.55, CT - tubeL / 2, 0.42, {seg: 12, cast: false});
  const bit = add(new THREE.ConeGeometry(0.75, 1.6, 7), 'steelD', 0, 0, 0.45, {rot: [Math.PI, 0, 0], cast: false});
  const rod = cyl(0.22, 0.22, 1, 'steelD', 0, 0, 0.45, {seg: 8, cast: false});
  // бусины: вода вниз, рассол/нефть вверх
  const bG = new THREE.IcosahedronGeometry(0.36, 1);
  const dnM = new THREE.MeshStandardMaterial({color: '#4ab8ff', emissive: new THREE.Color('#2f9be8'), emissiveIntensity: 0.6, flatShading: true});
  const upM = new THREE.MeshStandardMaterial({color: '#e8f2f6', emissive: new THREE.Color('#9fc8dc'), emissiveIntensity: 0.4, flatShading: true});
  const dn = [], ups = []; for (let i = 0; i < 44; i++) dn.push(add(bG, 'wB', 0, 0, 0, {material: dnM, cast: false})); for (let i = 0; i < 20; i++) ups.push(add(bG, 'wB', 0, 0, 0, {material: upM, cast: false}));

  // ── устье, насосная, пруд с водой, труба
  cyl(1.7, 1.9, 0.4, 'concrete', 0, 0.2, 0, {seg: 16, ts: Math.PI / 2, tl: Math.PI}); box(3.6, 0.4, 0.1, 'concreteCut', 0, 0.2, 0.0, {r: 0.01, cast: false});
  cyl(0.75, 0.85, 1.6, 'red', 0, 1.1, -0.2, {seg: 12}); cyl(1.0, 1.0, 0.25, 'steel', 0, 1.95, -0.2, {seg: 12}); cyl(0.5, 0.5, 1.5, 'red', 0, 2.7, -0.2, {seg: 12}); box(3.0, 0.55, 0.6, 'steel', 0, 2.6, -0.2, {r: 0.08});
  const wheel = add(new THREE.TorusGeometry(0.6, 0.1, 6, 16), 'yellow', 0, 3.7, -0.2, {rot: [Math.PI / 2, 0, 0]});
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.42, 0.08, 6, 14), 'yellow', s * 1.0, 2.6, 0.22);
  pipe([[-1.4, 2.6, -0.2], [-4.4, 2.6, -0.2], [-4.4, 1.0, -0.2], [-4.4, 1.0, -7], [-12.4, 1.0, -7]], 0.3, 'wB', {bend: 0.7});
  pipe([[1.4, 2.6, -0.2], [4.2, 2.6, -0.2], [4.2, 1.0, -0.2], [4.2, 1.0, -10], [16.2, 1.0, -10]], 0.3, 'steel', {bend: 0.7});
  box(5.4, 3.4, 4, 'bld', -10, 1.7, -13, {r: 0.06}); box(6, 0.4, 4.6, 'steelD', -10, 3.6, -13, {r: 0.05}); for (let i = 0; i < 3; i++) box(0.9, 1.1, 0.08, 'glass', -11.7 + i * 1.7, 2.1, -10.97, {mat: {emissive: 1, win: 1, ei: 0.7}, cast: false});
  add(new THREE.CircleGeometry(6.4, 28).rotateX(-Math.PI / 2).scale(1, 1, 0.62), 'sandL', -19, 0.14, -8.6, {cast: false}); add(new THREE.CircleGeometry(5.6, 28).rotateX(-Math.PI / 2).scale(1, 1, 0.6), 'water', -19, 0.4, -8.6, {cast: false});
  pipe([[-12.4, 1.0, -7], [-15.6, 1.0, -7.6], [-15.6, 0.3, -7.6]], 0.3, 'wB', {bend: 0.4});
  // стальные баки
  for (const [x, z, s] of [[18, -11, 1], [26.5, -13, 1], [22, -22, 1.05], [31, -23, 1.05]]) { cyl(3.6 * s, 3.6 * s, 4.6, 'tankW', x, 2.3, z, {seg: 28}); cyl(0.4, 3.7 * s, 0.8, 'tankC', x, 5.0, z, {seg: 28}); for (const y of [1.5, 3.1]) cyl(3.68 * s, 3.68 * s, 0.14, 'tankC', x, y, z, {seg: 28, cast: false});
    for (let k = 0; k < 7; k++) box(1.1, 0.12, 0.5, 'steelD', x + 3.75 * s * Math.sin(-0.6 + k * 0.2), 0.7 + k * 0.6, z + 3.75 * s * Math.cos(-0.6 + k * 0.2), {r: 0.02, cast: false}); }
  // монеты: 10 у баков, 1 у скважины
  const coins = []; for (let i = 0; i < 10; i++) coins.push(cyl(1.5, 1.5, 0.62, 'gold', 21.5, 0.45 + i * 0.74, -4, {seg: 24})); const coin1 = cyl(1.5, 1.5, 0.62, 'gold', 7.8, 0.45, -4, {seg: 24});
  // бочки: 7 воды и 1 место
  const brl = []; for (let i = 0; i < 8; i++) { const g = new THREE.Group(); const x = i < 7 ? -5.1 + (i % 4) * 1.75 + (i > 3 ? 0.87 : 0) : 4.6; g.position.set(x, i > 3 && i < 7 ? 2.95 : 0.55, 2.2); scene.add(g); const role = i < 7 ? 'barB' : 'barO';
    cyl(0.8, 0.8, 2.3, role, 0, 1.15, 0, {parent: g, seg: 18}); for (const y of [0.08, 0.8, 1.5, 2.22]) cyl(0.85, 0.85, 0.12, 'steelD', 0, y, 0, {parent: g, seg: 18, cast: false}); brl.push(g); }
  const shelf = box(15, 0.5, 2.6, 'concrete', -0.4, 0.27, 2.2, {r: 0.05, cast: false});
  // вышка
  const der = new THREE.Group(); scene.add(der);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = K.tube([[sx * 2.4, 0.2, sz * 1.8 - 0.4], [sx * 0.5, 13, sz * 0.4 - 0.4]], 0.16, 'yellow', {parent: der, n: 4}); }
  for (let k = 0; k < 6; k++) { const u = k / 6, w = lerp(2.4, 0.5, u), w2 = lerp(2.4, 0.5, u + 1 / 6), y = 0.4 + u * 12.8, y2 = y + 2.1, d = lerp(1.8, 0.4, u) - 0.4, d2 = lerp(1.8, 0.4, u + 1 / 6) - 0.4;
    K.tube([[-w, y, d], [w2, y2, d2]], 0.09, 'steel', {parent: der, n: 2, rs: 4}); K.tube([[w, y, d], [-w2, y2, d2]], 0.09, 'steel', {parent: der, n: 2, rs: 4}); }
  box(1.6, 0.5, 1.6, 'red', 0, 13.2, -0.4, {parent: der});

  // ── две башни рядом с пещерой (простой ажурный силуэт, 33 ед. = 330 м)
  const mkTower = (y0) => { const g = new THREE.Group(); g.position.set(12.5, y0, 1.6); scene.add(g); const Hh = 33; const hw = (y) => 0.35 + 5.7 * Math.pow(1 - y / Hh, 2.3) + 0.25 * (1 - y / Hh); const lw = (y) => 0.16 + 0.75 * Math.pow(1 - y / Hh, 1.5);
    for (const s of [-1, 1]) for (const z of [0, 1.6]) { const pts = []; for (let i = 0; i <= 12; i++) { const y = Hh * 0.9 * i / 12; pts.push([s * (hw(y) - lw(y) * 0.5), y, z * (0.35 + 0.65 * (1 - y / Hh))]); } for (let i = 0; i < 12; i++) K.tube([pts[i], pts[i + 1]], 0.1 + lw(pts[i][1]) * 0.42, 'iron', {parent: g, n: 1, rs: 6, cast: false}); }
    for (const [y, w, h] of [[5.6, 1.15, 0.7], [11.4, 1.2, 0.6], [27.6, 1.7, 0.5]]) box(2 * hw(y) * w, h, 2.2, 'iron', 0, y, 0.7, {parent: g, r: 0.05, cast: false});
    { const pts = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; pts.push([Math.cos(a) * 3.7, 0.9 + Math.sin(a) * 3.7, 0.4]); } K.tube(pts, 0.16, 'iron', {parent: g, n: 30, rs: 5, cast: false}); }
    for (let k = 0; k < 8; k++) { const y = 6.4 + k * 2.5, y2 = y + 2.4, a = hw(y) * 0.8, b = hw(y2) * 0.8; K.tube([[-a, y, 0.6], [b, y2, 0.6]], 0.09, 'iron', {parent: g, n: 1, rs: 4, cast: false}); K.tube([[a, y, 0.6], [-b, y2, 0.6]], 0.09, 'iron', {parent: g, n: 1, rs: 4, cast: false}); }
    cyl(0.12, 0.3, 4.4, 'iron', 0, 30.8, 0.4, {parent: g, seg: 6, cast: false}); return g; };
  const tw = [mkTower(CB), mkTower(CB + 33)];
  // линейка 760 м
  const rul = new THREE.Group(); rul.position.set(-6.6, CB, 0.35); scene.add(rul); box(0.3, CH, 0.14, 'yellow', 0, CH / 2, 0, {parent: rul, r: 0.03, cast: false}); for (let i = 0; i <= 8; i++) box(i % 4 ? 1.0 : 1.7, 0.28, 0.14, 'yellow', 0, Math.min(CH - 0.14, Math.max(0.14, CH * i / 8)), 0.02, {parent: rul, r: 0.03, cast: false});

  // ── кристаллы, которые отходят от стенки и тают
  const cr = []; { const r = rnd(41); for (let i = 0; i < 70; i++) cr.push({m: box(1, 1, 1, 'crys', 0, 0, 0, {r: 0.08, cast: false}), y: lerp(CB + 5, CT - 5, r()), s: i % 2 ? 1 : -1, o: r(), z: r(), k: 0.4 + r() * 0.45}); }
  // капли нефти бьются о стенку
  const dr = []; { const r = rnd(8); for (let i = 0; i < 18; i++) dr.push({m: add(bG, 'oB', 0, 0, 0, {cast: false}), y: -50 - (i >> 1) * 4.2 - (i % 2) * 1.7, o: r(), sd: i % 2 ? 1 : -1}); }
  // стрелки давления
  const arrM = new THREE.MeshStandardMaterial({color: '#e8643c', flatShading: true, emissive: new THREE.Color('#e8643c'), emissiveIntensity: 0.25});
  const arrow = () => { const g = new THREE.Group(); box(2.0, 0.7, 0.3, 'arrow', -1.5, 0, 0, {parent: g, r: 0.05, cast: false, material: arrM}); const c = add(new THREE.ConeGeometry(0.95, 1.4, 4), 'arrow', 0.2, 0, 0, {parent: g, rot: [0, 0, -Math.PI / 2], cast: false, material: arrM}); c.scale.z = 0.35; scene.add(g); return g; };
  const sqA = []; for (const s of [-1, 1]) for (const y of [-54, -60, -72, -78]) { const g = arrow(); g.rotation.z = s > 0 ? Math.PI : 0; sqA.push({g, s, y}); }
  const crA = [arrow(), arrow()]; crA[0].rotation.z = -Math.PI / 2; crA[1].rotation.z = Math.PI / 2;
  // трещина: ломаная от стенки вправо
  const CN = 14, crk = grid(1, CN, new THREE.MeshStandardMaterial({color: '#3a2018', roughness: 1, side: THREE.DoubleSide}));
  const cy = (u) => -66 + 0.9 * u + 0.55 * Math.sin(u * 17) * (u > 0.02 ? 1 : 0);
  // пунктир прежней стенки
  const old = []; for (const s of [-1, 1]) for (let y = CB + 4; y < CT - 3; y += 2.6) old.push(box(0.26, 1.5, 0.1, 'yellow', s * prof(y + 0.7, 0), y + 0.7, 0.2, {r: 0.02, cast: false}));

  // ── дом для вопроса
  const hg = new THREE.Group(); hg.position.set(-8.4, 0, 0); hg.userData.k = 1.35; scene.add(hg); house(K, 0, -8.4, -1.6, {parent: hg, wall: 'white'});
  // ── деревья, облака
  { const r = rnd(3); for (const [x, z, h, s] of [[-32, -14, 3, 1.5], [-38, -24, 3.4, 1.7], [-28, -28, 3.2, 1.6], [-50, -18, 3.4, 1.8], [40, -14, 3.2, 1.6], [46, -26, 3.6, 1.8], [54, -12, 3, 1.5], [10, -34, 3.4, 1.7], [-6, -36, 3.6, 1.8], [-14, -30, 3.2, 1.6], [62, -30, 3.6, 1.8], [-64, -28, 3.6, 1.9], [36, -40, 3.6, 1.9], [-44, -42, 3.6, 1.9]]) tree(x, S(x, z) - 0.05, z, h, s, Math.floor(r() * 99)); }
  const clouds = [cloud(sky, -34, 44, -90, 4.4, 51), cloud(sky, 14, 54, -100, 5.0, 52), cloud(sky, 46, 42, -94, 4.0, 53), cloud(sky, -70, 58, -100, 4.6, 54)];

  const pop = (o, k) => { const e = cl(k), f = o.userData.k ?? 1; const s = f * (e < 1e-3 ? 0.001 : e * (1 + 0.18 * Math.sin(e * Math.PI))); o.scale.setScalar(s); o.visible = e > 0.01; };
  const cB = new THREE.Color('#eef6fa'), cO = new THREE.Color('#e08a2e'), eB = new THREE.Color('#9fc8dc'), eO = new THREE.Color('#c0651a');
  const animate = (q) => {
    const t = q.t ?? 0, g = cl(q.grow ?? 1), ex = cl(q.ex ?? 0), lev = q.lev ?? 0.04, dl = q.drill ?? 1;
    clouds.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + t * (0.3 + 0.07 * i); });
    // пока скважину бурят, внизу целая соль: радиус 0 ниже долота закрывает соль-накладка (колонна при grow<0)
    main(g, ex, lev);
    const depth = lerp(0.3, -CB - 2, cl(dl)); // глубина долота
    const cut = dl < 0.999; plug.visible = cut; if (cut) { const top = Math.min(CT + 0.5, -depth); plug.scale.y = Math.max(0.01, top - (CB - 1)); plug.position.y = (top + CB - 1) / 2; }
    const wk = Math.min(1, depth / WH); well.scale.y = Math.max(0.01, wk);
    bit.visible = rod.visible = cut; bit.position.y = -depth - 0.4; bit.rotation.y = t * 5; rod.scale.y = depth + 3; rod.position.y = -depth / 2 + 1.5;
    tubing.visible = !cut; const dv = cl(q.der ?? 0); der.visible = dv > 0.01; der.scale.setScalar(Math.max(0.001, dv));
    // потоки
    const inj = cl(q.inj ?? 0), up = cl(q.up ?? 0), upc = cl(q.upc ?? 1); const L = -(CB + 3) + 1;
    dn.forEach((m, i) => { const u = ((t * 0.085 + i / 44) % 1 + 1) % 1, y = 1 - u * L; m.position.set(-0.6, y, y > CT ? 0.42 : 0.82); m.visible = !cut && inj > 0.02 && i / 44 < inj * 1.02; });
    upM.color.copy(cB).lerp(cO, upc); upM.emissive.copy(eB).lerp(eO, upc);
    ups.forEach((m, i) => { const u = ((t * 0.17 + i / 20) % 1 + 1) % 1; m.position.set(0.62, CT - 1 + u * (-CT + 1.4), 0.42); m.visible = !cut && up > 0.02 && i / 20 < up * 1.05; });
    wheel.rotation.z = t * 0.8 * Math.max(inj, up);
    // кристаллы
    const dis = cl(q.dis ?? 0); cr.forEach(({m, y, s, o, z, k}) => { const u = ((t * 0.3 + o) % 1 + 1) % 1, r = rad(y, g, ex); const a = Math.max(0.3, r - 0.1) * (1 - 0.62 * u); m.position.set(s * a, y - u * 3, 0.25 - z * 0.5); const sc = k * Math.sin(Math.PI * Math.pow(u, 0.5)) * dis * Math.min(1, r / 2); m.scale.setScalar(Math.max(0.001, sc)); m.rotation.set(u * 2 + o * 6, u * 1.5, o * 6); m.visible = sc > 0.02; });
    // капли о стенку
    const lk = cl(q.leak ?? 0); dr.forEach(({m, y, o, sd}) => { const u = ((t * 0.42 + o) % 1 + 1) % 1, w = 1 - Math.abs(1 - 2 * u), r = rad(y, g, ex) - 0.4; m.position.set(sd * lerp(r - 2.4, r, sm(w)), y, 0.35); m.scale.set(w > 0.94 ? 0.7 : 1, 1, 1); m.visible = lk > 0.02 && o < lk * 1.05; });
    // стрелки
    const sq = cl(q.sq ?? 0); sqA.forEach(({g: a, s, y}, i) => { const u = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.4); a.position.set(s * (rad(y, g, ex) + 1.6 + 0.7 * u), y, 0.45); a.scale.setScalar(Math.max(0.001, sq)); a.visible = sq > 0.02; });
    const ck = q.crack ?? 0, press = cl(q.press ?? 0); { const p = crk.geometry.attributes.position; const x0 = rad(-66, g, ex) - 0.15; for (let j = 0; j <= CN; j++) { const u = j / CN, w = 0.55 * ck * (1 - Math.pow(u, 1.4)); const x = x0 + u * 7.2 * Math.min(1, ck * 1.3); const y = cy(u); p.setXYZ(j * 2, x, y - w, 0.06); p.setXYZ(j * 2 + 1, x, y + w, 0.06); } p.needsUpdate = true; crk.visible = ck > 0.015; }
    crA.forEach((a, i) => { const s = i ? -1 : 1, d = lerp(3.4, 1.5, press) + 0.2 * Math.sin(t * 3); a.position.set(7.4, -65.7 + s * d, 0.45); a.scale.setScalar(Math.max(0.001, 0.8 * sm(Math.min(1, press * 3)))); a.visible = press > 0.01; });
    // пунктир
    const od = q.old ?? 0; old.forEach((m, i) => { m.visible = od > 0.02 && (i % (old.length / 2)) / (old.length / 2) < od * 1.05; });
    // башни, линейка
    const tk = q.tow ?? 0; tw.forEach((o, i) => { const e = sm(cl(tk - i)); o.scale.y = Math.max(0.001, e); o.visible = e > 0.01; });
    const rk = sm(cl(q.ruler ?? 0)); rul.scale.y = Math.max(0.001, rk); rul.visible = rk > 0.01;
    // бочки, монеты, дом
    const bk = q.br ?? 0; brl.forEach((o, i) => pop(o, bk - i)); const shk = sm(cl(q.sh ?? 0)); shelf.visible = shk > 0.005; shelf.scale.x = Math.max(0.001, shk);
    const cn = (q.coin ?? 0) * 11; coins.forEach((o, i) => pop(o, cn - i - 1)); pop(coin1, cn);
    pop(hg, sm(cl(q.hs ?? 0)));
  };
  // накладка «целая соль» на время бурения
  const plug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1), new THREE.MeshStandardMaterial({color: '#e2c4bb', roughness: 1})); plug.position.z = 0.05; scene.add(plug);
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
