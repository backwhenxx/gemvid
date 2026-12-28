// @ts-nocheck
// Мир «Секвойя» (28.12, «Энциклопедия!», Ф3 «собери природу»). Лес, пожар, кора, шишка, росток.
// loc 0 — роща (1 ед. = 3 м): g — рост главной, bld — дом-мерка 25 этажей, fr — фронт огня 0..1 (слева направо), fi — сила, fh — высота огня, fw — ширина полосы,
//   ch — обугленный низ, nb — соседние ели (0 зелёные … 1 сгорели), ot — другие гиганты, su — лучи солнца, se — дождь семян, yg — молодые секвойи, dn — чаща, br — хворост,
//   cf — верховой огонь, dead — один гигант погиб, to — факел (поджигатель) идёт вместе с фронтом
// loc 1 — кора в разрезе (1 ед. = 0,25 м): ht — жар, cr — обугливание, ru — линейка
// loc 2 — хвоя и земля (1 ед. = 0,5 см): sd — семя падает, ro — корешок, wi — засох, bn — хвоя сгорает слева направо, s2 — семена с неба, r2 — новый корень, sp — росток
// loc 3 — шишки: cl — закрываются 1..0, o1 — вскрыта одна, op — раскрылись все, hot — жар снизу, fs — семена летят
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, hash3, vnoise, hills, cutFace} from '../kit';

export const NEAR = 1;
const cl = (v) => Math.min(1, Math.max(0, v));
const FZ = 2.6;

export const T = {
  crown: [1.2, 19, 1], trunk: [1.1, 7, 0.6], house: [8.2, 21, -1.5], root: [4.6, -0.75, FZ + 0.1], fire: [3, 1.2, 1.5],
  bark: [0, 4.05, -1.0], wood: [-1.5, 4.05, -4.5], chr: [2.2, 0.5, -0.1], rul: [0.9, 4.2, -1],
  seed: [0.3, 5.6, 0.9], rice: [2.5, 5.6, 0.9], litter: [-3.4, 2.6, 0.5], soil: [-3.0, -2.2, 0.5], tip: [0.35, 2.3, 0.6], tip2: [0.1, -2.6, 0.6], sprout: [0.3, 3.4, 0.9],
  cone: [0.6, 0.4, 2.0], young: [-4.6, 1.6, 1.2], bush: [3.4, 0.9, 1.3], deadT: [7.2, 13, -11], torch: [0, 1.4, 1.8],
};
export const CAMS = {
  h0: {pos: [4.5, 4.2, 23], look: [0.2, 4.2, 0], fov: 44},
  h1: {pos: [0.5, 6.5, 33], look: [0, 9.2, 0], fov: 44},
  b0: {pos: [2.5, 4.5, 26], look: [1.4, 4.0, 0], fov: 44},
  b1: {pos: [5, 9.5, 46], look: [3.0, 10.2, 0], fov: 44},
  f1: {pos: [-3.5, 4.2, 23], look: [0.2, 4.0, 0], fov: 44},
  k0: {pos: [3.6, 12.5, 11.5], look: [0, 1.6, -2.6], fov: 44},
  k1: {pos: [-2.6, 10.2, 11.0], look: [0, 1.8, -1.8], fov: 44},
  s0: {pos: [1.6, 9.5, 15], look: [0.5, 4.0, 0], fov: 42},
  s1: {pos: [0.6, 5.4, 19], look: [0, 2.6, 0], fov: 42},
  s2: {pos: [-1.6, 5.0, 23], look: [0, 3.6, 0], fov: 42},
  s3: {pos: [0.6, 3.4, 17], look: [0, 0.8, 0], fov: 42},
  c0: {pos: [2.6, 1.6, 15], look: [0, -0.4, 0], fov: 42},
  c1: {pos: [0.4, 0.6, 18], look: [0, -1.2, 0], fov: 42},
  c2: {pos: [-1.2, 0.2, 23], look: [0, -1.6, 0], fov: 44},
  w0: {pos: [-5, 5.0, 32], look: [0, 7.0, -3], fov: 44},
  w1: {pos: [-2, 7.0, 40], look: [0, 9.4, -3], fov: 44},
  w2: {pos: [1.5, 6.6, 38], look: [0.5, 8.4, -3], fov: 44},
  w3: {pos: [3.5, 7.4, 42], look: [1.0, 10.2, -4], fov: 44},
  w4: {pos: [2.5, 9.0, 40], look: [2.2, 10.6, -5], fov: 44},
  t0: {pos: [-4.5, 3.2, 16.5], look: [-2.2, 2.7, 1], fov: 44},
  t1: {pos: [-1.0, 2.8, 16.5], look: [0.4, 3.0, 0.5], fov: 44},
  cover: {pos: [4.5, 4.6, 30], look: [0, 8.0, 0], fov: 44},
};

const S = (x, z) => { const d = Math.hypot(x, z), k = sm(cl((d - 7) / 14)); return k * (vnoise(x * 0.08 + 3, 1, z * 0.08) - 0.42) * 2.6; };
const FX0 = -15, FX1 = 15;

// цвет по вершинам: красим геометрию одним цветом (для слияния)
const paint = (g, hex, j = 0) => { g = g.index ? g.toNonIndexed() : g; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 1 + j * (hash3(Math.floor(i / 3), 3, 7) - 0.5); a[3 * i] = c.r * k; a[3 * i + 1] = c.g * k; a[3 * i + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; };
const merge = (L) => { const g = mergeGeometries(L); g.computeVertexNormals(); return g; };

export function build(scene, sky) {
  const K = makeKit(scene, {duff: '#a8683a', soilA: '#6b4630', soilB: '#8a5c3c', soilC: '#a3754c', soilD: '#7d6a62', stoneB: '#9a8e88', rootC: '#c98a5a', wallB: '#e9dfcf', winB: '#6f93ab', forest: '#4f7a55', forestB: '#6c9468',
    yel: '#ffcc3d', coneIn: '#4a3024', steelR: '#c8412f', green1: '#5f9a4c', green2: '#7db35c', rice: '#fbf3dc', wick: '#ffd76a', twig: '#7a5a3c', branch: '#8c5a3a'});
  const {add, box, cyl, blob, cloud, tube, M} = K;
  const vm = (o = {}) => new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, flatShading: true, roughness: 1, ...o});
  const inst = (geo, n, material, parent) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const o3 = new THREE.Object3D(), c1 = new THREE.Color(), c2 = new THREE.Color();
  const put = (im, i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => { o3.position.set(x, y, z); o3.scale.set(sx, sy, sz); o3.rotation.set(rx, ry, rz); o3.updateMatrix(); im.setMatrixAt(i, o3.matrix); };
  const L0 = new THREE.Group(), L1 = new THREE.Group(), L2 = new THREE.Group(), L3 = new THREE.Group(); scene.add(L0, L1, L2, L3);
  const uT = {value: 0};

  // ── огонь: языки пламени, кончики качаются; цвет от жёлтого низа к красному кончику
  const flameG = (() => { const mk = (s, a, b, d) => { const pr = [[0.2, 0], [0.46, 0.16], [0.5, 0.36], [0.36, 0.66], [0.16, 0.98], [0, 1.3]].map(([r, y]) => new THREE.Vector2(r * s, y * s + d)); const g = new THREE.LatheGeometry(pr, 7).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3), A = new THREE.Color(a), B = new THREE.Color(b), C = new THREE.Color(); for (let i = 0; i < p.count; i++) { C.copy(A).lerp(B, cl(p.getY(i) / (1.25 * s))); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g; };
    const a = mk(1, '#ff9d2e', '#e2441c', 0), b = mk(0.62, '#fff0a0', '#ffb52e', 0.02); b.translate(0, 0, 0.32); return mergeGeometries([a, b]); })();
  const flameM = new THREE.MeshBasicMaterial({vertexColors: true, fog: false});
  flameM.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float ph = instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7; float hy = position.y * position.y; transformed.x += hy * (.2 * sin(uT * 4.2 + ph + position.y * 2.5) + .08); transformed.z += hy * .12 * cos(uT * 3.4 + ph);'); };
  flameM.customProgramCacheKey = () => 'sekv-flame';
  const maskM = new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(0.5, 0.5, 1), fog: false}); maskM.onBeforeCompile = flameM.onBeforeCompile; maskM.customProgramCacheKey = () => 'sekv-mask'; scene.userData.maskMat = maskM;
  const flames = (n, parent) => { const m = inst(flameG, n, flameM, parent); m.castShadow = m.receiveShadow = false; m.userData.noLine = true; m.layers.enable(1); return m; };
  const flick = (i, t) => 0.86 + 0.14 * Math.sin(t * (4 + (i % 5) * 0.7) + i * 1.9);

  // ── дым: мягкие пятна
  const smT = (() => { const n = 64, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.hypot(i - 31.5, j - 31.5) / 31.5, a = Math.pow(cl(1 - r), 1.6); d.set([255, 255, 255, Math.round(255 * a)], (j * n + i) * 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const smokeSet = (n, parent, col) => { const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: smT, color: col, transparent: true, opacity: 0, depthWrite: false, fog: false})); m.userData.noLine = true; m.renderOrder = 8; parent.add(m); L.push(m); } return L; };

  // ═════ loc 0: роща
  const farG = new THREE.Group(); scene.add(farG);
  // земля с перекраской по фронту огня
  const NX = 150, NZ = 46, gP = [], gI = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { let x = lerp(-60, 60, i / NX), z = FZ - 72 * Math.pow(j / NZ, 1.5); if (j > 0 && j < NZ) { x += (hash3(i, j, 1) - 0.5) * 0.4; z += (hash3(i, j, 2) - 0.5) * 0.3; } gP.push(x, S(x, z) + (j ? (hash3(i, j, 3) - 0.5) * 0.12 : 0), z); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; gI.push(a, b, c, b, d, c); }
  const gG = new THREE.BufferGeometry(); gG.setAttribute('position', new THREE.Float32BufferAttribute(gP, 3)); gG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gP.length), 3)); gG.setIndex(gI); gG.computeVertexNormals();
  const gnd = new THREE.Mesh(gG, vm({side: THREE.DoubleSide})); gnd.receiveShadow = true; L0.add(gnd);
  const GA = new THREE.Color('#b5814a'), GB = new THREE.Color('#8f9a50'), GC = new THREE.Color('#544a48'), GD = new THREE.Color('#ff8a30'), GE = new THREE.Color('#86ad58');
  // срез: слои + полоса хвои сверху
  { const k0 = scene.children.length; cutFace(K, ['soilA', 'soilB', 'soilC', 'soilD'], (k, x) => k === 0 ? S(x, FZ) - 0.22 : k === 4 ? -18 : -[0, 1.5, 3.8, 7][k] + 0.3 * Math.sin(x * 0.45 + k * 2), -60, 60, [], FZ, 1); scene.children.slice(k0).forEach((m) => L0.add(m)); }
  const NF = 160, fG = new THREE.BufferGeometry(); { const P = [], I = []; for (let i = 0; i <= NF; i++) { const x = lerp(-60, 60, i / NF), y = S(x, FZ); P.push(x, y, FZ, x, y - 0.24 - 0.05 * Math.sin(x * 2.1), FZ); if (i < NF) { const a = 2 * i; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } fG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length), 3)); fG.setIndex(I); fG.computeVertexNormals(); }
  L0.add(new THREE.Mesh(fG, vm({side: THREE.DoubleSide})));
  // камни и корни на срезе: корни неглубокие, но широкие
  { const r = rnd(5); for (let i = 0; i < 105; i++) { const x = lerp(-17, 17, r()), y = -1.3 - r() * 9; add(blob(0.12 + r() * 0.42, i, 0.25, 1.4, 1.35, 0.8, 0.5, 0), i % 3 ? 'stoneB' : 'stone', x, y, FZ, {parent: L0, cast: false}); } }
  const rootG = new THREE.Group(); L0.add(rootG); { const m = add(blob(1, 77, 0.12, 1.3), 'rootC', 0, -0.32, FZ - 0.05, {parent: rootG, cast: false}); m.scale.set(1.25, 0.62, 0.22); }
  { const r = rnd(9); [[-1, 0.3, 11, -0.95], [1, 0.3, 10.5, -0.85], [-1, 0.17, 7.5, -1.5], [1, 0.19, 8.2, -1.55], [-1, 0.13, 4.5, -2.1], [1, 0.12, 4, -2.2], [-1, 0.12, 13, -0.6], [1, 0.12, 13, -0.55]].forEach(([s, w, L, d], i) => {
    const pts = []; for (let k = 0; k <= 7; k++) { const u = k / 7; pts.push([s * (0.5 + L * u), lerp(-0.35 - (i % 3) * 0.12, d, sm(u * 1.3)) + 0.14 * Math.sin(u * 9 + i * 2), FZ + 0.02]); }
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, 40, w, 6), p = g.attributes.position; for (let v = 0; v < p.count; v++) { const u = Math.floor(v / 7) / 40, q = c.getPointAt(Math.min(1, u)), k = 1 - 0.82 * u; p.setXYZ(v, q.x + (p.getX(v) - q.x) * k, q.y + (p.getY(v) - q.y) * k, q.z + (p.getZ(v) - q.z) * k * 0.7); } g.computeVertexNormals(); add(g, 'rootC', 0, 0, 0, {parent: rootG, cast: false});
    for (let k = 0; k < 3; k++) { const q = c.getPointAt(0.35 + 0.2 * k + r() * 0.1), l = 0.5 + r() * 0.8; tube([[q.x, q.y, FZ + 0.03], [q.x + s * l * 0.6, q.y - l * 0.35, FZ + 0.03], [q.x + s * l, q.y - l * 0.5, FZ + 0.03]], 0.045, 'rootC', {parent: rootG, n: 8, rs: 5, cast: false}); } }); }

  // секвойя: рифлёный рыжий ствол с раструбом внизу + крона из комьев
  const RS = (y) => { const u = y / 25; return 0.62 * Math.pow(1 - cl(u), 0.75) + 0.62 * Math.exp(-y / 7) + 0.75 * Math.exp(-y / 1.1); };
  const NA = 44, NY = 46;
  const trunkGeo = () => { const P = [], C = [], I = []; for (let j = 0; j <= NY; j++) { const y = 24.6 * Math.pow(j / NY, 1.35) - 0.5; for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, f = Math.sin(a * 11 + 0.5 * Math.sin(y * 0.6)); const r = RS(Math.max(0, y)) * (1 + 0.075 * f + 0.1 * Math.exp(-Math.max(0, y) / 1.6) * Math.sin(a * 5 + 1)); P.push(Math.cos(a) * r, y, Math.sin(a) * r); C.push(1, 1, 1); } } for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const TA = new THREE.Color('#b9694a'), TB = new THREE.Color('#874430'), TK = new THREE.Color('#2e2826');
  const paintTrunk = (g, ch) => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), f = Math.sin(a * 11 + 0.5 * Math.sin(y * 0.6)); c1.copy(TB).lerp(TA, cl(0.55 + 0.45 * f + 0.25 * (vnoise(a * 4, y * 0.5, 2) - 0.5))); const h = ch * (2.2 + 3.4 * vnoise(Math.cos(a) * 2 + 3, 5, Math.sin(a) * 2)) * (ch > 1 ? ch * ch * 3 : 1); c1.lerp(TK, 0.93 * sm(cl((h - y) / 0.7 + 0.5)) * cl(ch * 6)); c.setXYZ(i, c1.r, c1.g, c1.b); } c.needsUpdate = true; };
  // комья кроны: центры запоминаем, чтобы крона могла сгореть
  const CR = []; { const r = rnd(31); for (let i = 0; i < 46; i++) { const u = i / 45, y = lerp(11.2, 25.6, u), a = i * 2.4, w = (i > 42 ? 0.2 : 1) * (1.15 + 2.5 * Math.sin(Math.PI * cl(0.12 + u * 0.86)) * (0.55 + 0.45 * r())); CR.push([Math.cos(a) * w, y, Math.sin(a) * w * 0.95, 0.95 + 0.75 * r() * (1 - 0.35 * u) + (u < 0.8 ? 0.25 : 0), i]); } }
  const LFA = new THREE.Color('#3f7d48'), LFB = new THREE.Color('#6da553'), LK = new THREE.Color('#33291f');
  const crownGeo = () => { const L = [], N = []; CR.forEach(([x, y, z, s, i]) => { const g = paint(blob(s, i * 3.1, 0.26, 1.7, 1.15, 0.72, 1.15), i % 3 ? '#4c8a4e' : '#6da553', 0.22); g.translate(x, y, z); L.push(g); for (let v = 0; v < g.attributes.position.count; v++) N.push(x, y, z); }); const g = merge(L); g.userData.c = new Float32Array(N); g.userData.p = g.attributes.position.array.slice(); g.userData.col = g.attributes.color.array.slice(); return g; };
  const branchGeo = () => { const L = []; CR.forEach(([x, y, z, s, i]) => { if (i > 42) return; const c = new THREE.LineCurve3(new THREE.Vector3(x * 0.12, y - 0.5 - 0.12 * Math.hypot(x, z), z * 0.12), new THREE.Vector3(x, y, z)); L.push(paint(new THREE.TubeGeometry(c, 2, 0.1, 5), '#9a5236')); }); return merge(L); };
  const setCrown = (g, k) => { const p = g.attributes.position.array, c = g.attributes.color.array, {p: p0, c: cc, col} = g.userData; for (let i = 0; i < p.length; i += 3) { const kk = sm(cl(k * 1.9 - (cc[i + 1] - 11) / 15 * 0.8)), s = 1 - 0.86 * sm(cl(kk * 1.6 - 0.6)), d = cl(kk * 2.2); for (let j = 0; j < 3; j++) p[i + j] = cc[i + j] + (p0[i + j] - cc[i + j]) * s; c[i] = lerp(col[i], LK.r, d); c[i + 1] = lerp(col[i + 1], LK.g, d); c[i + 2] = lerp(col[i + 2], LK.b, d); } g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; };
  const tM = vm(), cM = vm();
  const tgMain = trunkGeo(), cgMain = crownGeo(), bG = branchGeo(); paintTrunk(tgMain, 0);
  const mk = (tg, cg) => { const G = new THREE.Group(); for (const [g, m] of [[tg, tM], [cg, cM], [bG, cM]]) { const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; G.add(q); } L0.add(G); return G; };
  const main = mk(tgMain, cgMain);
  const tgOth = trunkGeo(), cgOth = crownGeo(), tgD = trunkGeo(), cgD = crownGeo(); paintTrunk(tgOth, 0.25); paintTrunk(tgD, 0.25);
  const OT = [[-9.4, -10, 0.92], [7.2, -11, 0.9], [-15, -24, 1.04], [16.5, -25, 1.02], [2.4, -33, 1.08]], oth = OT.map(([x, z, s], i) => { const G = i === 1 ? mk(tgD, cgD) : mk(tgOth, cgOth); G.position.set(x, S(x, z) - 0.1, z); G.scale.setScalar(s); G.rotation.y = i * 1.3 + 0.6; return G; });

  // ели: ствол + ярусы с рваным краем
  const firC = (() => { const L = []; for (let k = 0; k < 7; k++) { const u = k / 7, r = 1.25 * (1 - u * 0.82), g = new THREE.ConeGeometry(r, 2.1 - 0.7 * u, 11, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.2 * Math.sin(a * 5 + k * 2); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); p.setY(i, p.getY(i) - 0.16 * Math.sin(a * 5 + k * 2)); } g.translate(0, 2.4 + k * 1.05, 0); g.rotateY(k * 0.7); L.push(paint(g, k % 2 ? '#ffffff' : '#dfe8dc', 0.16)); } return merge(L); })();
  const firT = merge([paint(new THREE.CylinderGeometry(0.06, 0.22, 9.6, 7), '#ffffff', 0.2).translate(0, 4.7, 0), ...[...Array(14)].map((_, i) => { const a = i * 2.4, y = 2.4 + i * 0.45, l = 0.9 * (1 - i / 17); return paint(new THREE.CylinderGeometry(0.02, 0.045, l, 4).translate(0, l / 2, 0).rotateZ(-1.35).rotateY(a), '#ffffff').translate(0, y, 0); })]);
  const fM = vm({side: THREE.DoubleSide});
  const NEARF = [[-4.6, -1.6, 0.85], [4.3, -2.2, 0.95], [-7.2, 0.4, 0.7], [7.6, 0.2, 0.75], [-2.9, -5.4, 1.05], [3.2, -6.2, 1.0], [-11, -3.5, 1.05], [11.2, -4, 1.0], [-6.3, -7, 1.1], [-13.5, 0.6, 0.8], [13.6, 0.8, 0.85], [10.4, -8.5, 1.1], [0.6, -9.5, 1.05], [-12.4, -9.5, 1.15], [14.5, -11, 1.1], [-3.5, -13, 1.15], [4.6, -15, 1.1]];
  const nfC = inst(firC, NEARF.length, fM, L0), nfT = inst(firT, NEARF.length, fM, L0);
  // чаща под гигантами: густой подлесок (растёт век без огня)
  const DN = []; { const r = rnd(44); while (DN.length < 110) { const x = lerp(-15, 15, r()), z = 1.6 - r() * 17; if (Math.hypot(x, z) < 2.1 || OT.some(([a, b]) => Math.hypot(x - a, z - b) < 1.8)) continue; DN.push([x, z, 0.32 + 0.42 * r() + (z < -5 ? 0.25 : 0), r()]); } }
  const dnC = inst(firC, DN.length, fM, L0), dnT = inst(firT, DN.length, fM, L0);
  // хворост: сухие ветки кучами
  const brG = paint(new THREE.CylinderGeometry(0.035, 0.07, 1.9, 5), '#ffffff', 0.2); brG.computeVertexNormals();
  const NB = 210, brI = inst(brG, NB, vm(), L0); { const r = rnd(12); for (let i = 0; i < NB; i++) { const k = i % 14, bx = [-10, -6.4, -3.4, 3.4, 6.2, 9.4, 12.6, -13, -8, 5, -5, 8, 2.2, -2.4][k], bz = [1, 0.9, 1.3, 1.2, 0.8, 1.2, 0.6, 0.9, -3, -3.4, -3.6, -4, 1.9, 1.9][k], q = Math.floor(i / 14); brI.setColorAt(i, c1.set(['#a57a52', '#8a6244', '#bb8f62'][i % 3])); brI.userData[i] = [bx + (r() - 0.5) * 1.5, bz + (r() - 0.5) * 0.9, 0.08 + q * 0.055, r() * 6.3, (r() - 0.5) * 0.7, q / 15]; } }
  // даль: лес рядами, холмы, облака
  hills(K, 'forestB', -62, -130, (x, z) => -1 + 13 * vnoise(x * 0.03 + 3, 2, z * 0.04) + (-z - 62) * 0.16, 6);
  { const r = rnd(71), P = []; for (let i = 0; i < 150; i++) { const x = lerp(-42, 42, r()), z = -17 - r() * 42; if (OT.some(([a, b]) => Math.hypot(x - a, z - b) < 3)) continue; P.push([x, z, 0.9 + 0.55 * r()]); } const a = inst(firC, P.length, fM, farG), b = inst(firT, P.length, fM, farG); P.forEach(([x, z, s], i) => { put(a, i, x, S(x, z) - 0.2, z, s * 1.15, s, s * 1.15, 0, i); a.setColorAt(i, c1.set(['#4f8256', '#5d9160', '#447550'][i % 3])); put(b, i, x, S(x, z) - 0.2, z, s, s, s, 0, i); b.setColorAt(i, c1.set('#7a5a48')); }); }
  const clouds = new THREE.Group(); scene.add(clouds); [[-34, 46, -100, 5], [24, 58, -110, 6], [-6, 72, -115, 5], [58, 44, -105, 5]].forEach((c, i) => cloud(clouds, c[0], c[1], c[2], c[3], i * 7));
  // папоротники у среза — передний план
  const fernG = merge([...Array(8)].map((_, i) => { const g = new THREE.ConeGeometry(0.09, 0.95, 4).translate(0, 0.47, 0).scale(1, 1, 0.35).rotateZ(0.75 + 0.25 * (i % 2)).rotateY(i * 0.79); return paint(g, i % 2 ? '#5d9a4c' : '#79b158'); }));
  const NFn = 46, fern = inst(fernG, NFn, vm({side: THREE.DoubleSide}), L0), FN = []; { const r = rnd(8); for (let i = 0; i < NFn; i++) FN.push([(i % 2 ? 1 : -1) * (1.9 + r() * 13), 2.3 - r() * 3.4, 0.55 + r() * 0.6, r() * 6]); }
  // дом-мерка 25 этажей
  const bldG = new THREE.Group(); L0.add(bldG); bldG.position.set(8.2, 0, -2.5);
  box(5, 25, 4, 'wallB', 0, 12.5, 0, {parent: bldG, r: 0.05}); { const w = inst(new THREE.BoxGeometry(0.62, 0.55, 0.3), 25 * 9, M('winB'), bldG); w.castShadow = false; let n = 0; for (let f = 0; f < 25; f++) { for (let k = 0; k < 5; k++) put(w, n++, -1.9 + k * 0.95, f + 0.52, 2.0, 1); for (let k = 0; k < 4; k++) put(w, n++, -2.5, f + 0.52, -1.35 + k * 0.9, 1, 1, 1, 0, Math.PI / 2); } }
  // лучи солнца
  const rayT = (() => { const d = new Uint8Array(32 * 32 * 4); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) d.set([255, 255, 255, Math.round(255 * Math.pow(Math.sin(Math.PI * (i + 0.5) / 32), 2) * (0.25 + 0.75 * j / 31))], (j * 32 + i) * 4); const t = new THREE.DataTexture(d, 32, 32); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const rayM = new THREE.MeshBasicMaterial({color: '#ffe9a8', map: rayT, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false}), rays = new THREE.Group(); L0.add(rays);
  [[-6.5, 0, 2.2], [-3.2, -3, 1.5], [3.8, -1, 2.0], [7.6, -4, 2.6]].forEach(([x, z, w]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x - w / 2, 0, z, x + w / 2, 0, z, x - 9 + w * 0.3, 26, z, x - 9 - w * 0.3, 26, z], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); const m = new THREE.Mesh(g, rayM); m.userData.noLine = true; m.renderOrder = 6; rays.add(m); });
  // огонь рощи, верховой огонь, искры, дым, свет
  const N0 = 130, fl0 = flames(N0, L0), FP = []; { const r = rnd(3); for (let i = 0; i < N0; i++) { const z = 2.3 - 9 * Math.pow(r(), 1.4); FP.push([r(), z, 0.6 + 0.7 * r(), (r() - 0.5) * 1.6]); } }
  const NC = 90, flC = flames(NC, L0), CP = []; { const r = rnd(17); for (let i = 0; i < NC; i++) { if (i < 34) { const b = CR[(i * 5) % 44], s = OT[1][2]; CP.push([OT[1][0] + b[0] * s * 1.05, b[1] * s, OT[1][1] + b[2] * s + 1.2, 2.5 + r() * 1.3, (b[1] - 11) / 15 * 0.5 + 0.35]); } else { const d = DN[(i * 3) % DN.length], h = r() * r() * 4 * d[2]; CP.push([d[0], h, d[1] + 0.6, 2.2 + r() * 1.6, 0.02 + h * 0.06]); } } }
  const NE = 70, emb = inst(new THREE.OctahedronGeometry(0.055, 0), NE, new THREE.MeshBasicMaterial({color: '#ffb648', fog: false}), L0); emb.castShadow = emb.receiveShadow = false; emb.userData.noLine = true;
  const sm0 = smokeSet(26, L0, '#8d8580');
  const glow = new THREE.PointLight('#ff8a3a', 0, 26, 1.4); scene.add(glow);
  // семена и молодые секвойи
  const seedG = (() => { const w = paint(new THREE.SphereGeometry(1, 9, 5).scale(1, 0.75, 0.16), '#e0b06a'), k = paint(new THREE.SphereGeometry(0.42, 7, 5).scale(1, 1.5, 0.75), '#8a5230'); return merge([w, k]); })();
  const NS = 220, seeds0 = inst(seedG, NS, vm({emissive: '#a06a2a', emissiveIntensity: 0.35}), L0); seeds0.castShadow = false;
  const yG = (() => { const L = [paint(new THREE.CylinderGeometry(0.03, 0.09, 1.5, 6).translate(0, 0.75, 0), '#a8583a')]; for (let k = 0; k < 5; k++) L.push(paint(blob(0.5 - k * 0.07, k + 2, 0.2, 1.5, 1, 0.75, 1, 0).translate(0, 0.65 + k * 0.38, 0), k % 2 ? '#79bd58' : '#5da54c', 0.15)); return merge(L); })();
  const YP = []; { const r = rnd(55); while (YP.length < 46) { const x = lerp(-13, 13, r()), z = 2 - r() * 10; if (Math.hypot(x, z) < 2.6 || OT.some(([a, b]) => Math.hypot(x - a, z - b) < 2)) continue; YP.push([x, z, 0.55 + r() * 0.65, r()]); } }
  const yng = inst(yG, YP.length, vm(), L0);
  // факел лесника: бачок с горящим фитилём
  const torch = new THREE.Group(); L0.add(torch); cyl(0.36, 0.36, 0.95, 'steelR', 0, 0.45, 0, {parent: torch, seg: 14}); cyl(0.2, 0.36, 0.2, 'metal', 0, 1.02, 0, {parent: torch, seg: 14}); cyl(0.3, 0.3, 0.12, 'yel', 0, 0.3, 0, {parent: torch, seg: 14}).scale.set(1.24, 1, 1.24);
  tube([[0, 1.05, 0], [0.05, 1.4, 0], [0.45, 1.55, 0], [0.95, 1.35, 0]], 0.06, 'metal', {parent: torch, n: 18}); tube([[-0.36, 0.2, 0], [-0.72, 0.35, 0], [-0.72, 0.75, 0], [-0.36, 0.88, 0]], 0.05, 'metal', {parent: torch, n: 18}); cyl(0.11, 0.11, 0.3, 'dark', 1.02, 1.3, 0, {parent: torch, rot: [0, 0, 1.2]});
  const tfl = flames(3, L0);

  // ═════ общий задник для крупных планов: земля и лес за ними
  const macB = new THREE.Group(); scene.add(macB); macB.add((() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 60).rotateX(-Math.PI / 2), M('duff')); m.position.set(0, -1.2, -34); m.receiveShadow = true; return m; })());
  { const a = inst(firC, 26, fM, macB), b = inst(firT, 26, fM, macB), r = rnd(6); for (let i = 0; i < 26; i++) { const x = lerp(-19, 19, i / 25) + (r() - 0.5) * 2, z = -17 - r() * 11, s = 1.5 + r() * 0.7; put(a, i, x, -1.4, z, s, s, s, 0, i); a.setColorAt(i, c1.set(['#4f8256', '#5d9160', '#447550'][i % 3])); put(b, i, x, -1.4, z, s, s, s, 0, i); b.setColorAt(i, c1.set('#7a5a48')); } }

  // ═════ loc 1: кора в разрезе
  const R1 = 8, B1 = 6, Z1 = -8, TOP = 4, A0 = 0.02, A1 = Math.PI - 0.02;
  const NR = 74, NB1 = 90, dP = [], dI = []; const rAt = (a) => R1 + 0.16 * Math.sin(a * 34) + 0.1 * Math.sin(a * 13 + 1);
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NB1; i++) { const a = lerp(A0, A1, i / NB1), r = j < NR ? lerp(0.6, R1 - 0.12, j / (NR - 1)) : rAt(a); dP.push(Math.cos(a) * r, TOP, Z1 + Math.sin(a) * r); }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NB1; i++) { const a = j * (NB1 + 1) + i, b = a + 1, c = a + NB1 + 1, d = c + 1; dI.push(a, b, c, b, d, c); }
  const dG = new THREE.BufferGeometry(); dG.setAttribute('position', new THREE.Float32BufferAttribute(dP, 3)); dG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(dP.length), 3)); dG.setIndex(dI); dG.computeVertexNormals();
  const disc = new THREE.Mesh(dG, vm({flatShading: false, side: THREE.DoubleSide})); disc.receiveShadow = true; L1.add(disc);
  const NBY = 40, bP = [], bI = []; for (let j = 0; j <= NBY; j++) for (let i = 0; i <= NB1 * 2; i++) { const a = lerp(A0, A1, i / NB1 / 2), y = lerp(TOP, -13, j / NBY), r = rAt(a) - (j ? 0.1 * vnoise(a * 20, y * 0.7, 3) : 0); bP.push(Math.cos(a) * r, y, Z1 + Math.sin(a) * r); }
  for (let j = 0; j < NBY; j++) for (let i = 0; i < NB1 * 2; i++) { const w = NB1 * 2 + 1, a = j * w + i, b = a + 1, c = a + w, d = c + 1; bI.push(a, b, c, b, d, c); }
  const bkG = new THREE.BufferGeometry(); bkG.setAttribute('position', new THREE.Float32BufferAttribute(bP, 3)); bkG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bP.length), 3)); bkG.setIndex(bI); bkG.computeVertexNormals();
  const bkM = new THREE.Mesh(bkG, vm({side: THREE.DoubleSide})); bkM.receiveShadow = bkM.castShadow = true; L1.add(bkM);
  const W1 = new THREE.Color('#f0cf9c'), W2 = new THREE.Color('#d9a066'), BK1 = new THREE.Color('#b9552f'), BK2 = new THREE.Color('#d67a48'), GRN = new THREE.Color('#8ecb58'), HOT = new THREE.Color('#ff8b25');
  const paint1 = (ht, cr) => { const p = dG.attributes.position, c = dG.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - Z1, r = Math.hypot(x, z), a = Math.atan2(z, x);
      if (r < B1) c1.copy(W1).lerp(W2, sm(cl(0.5 + 0.9 * Math.sin(r * 9 + 0.5 * vnoise(a * 3, r, 1)))) * 0.85); else if (r < B1 + 0.18) c1.copy(GRN); else { c1.copy(BK1).lerp(BK2, cl(0.5 + 0.8 * (vnoise(a * 26, r * 2.2, 4) - 0.5) * 2)); const d = R1 - r; c1.lerp(HOT, 0.85 * ht * Math.exp(-d / 0.34)); c1.lerp(TK, 0.95 * cr * sm(cl((0.42 - d) / 0.16))); } c.setXYZ(i, c1.r, c1.g, c1.b); } c.needsUpdate = true;
    const q = bkG.attributes.position, k = bkG.attributes.color; for (let i = 0; i < q.count; i++) { const y = q.getY(i), a = Math.atan2(q.getZ(i) - Z1, q.getX(i)), f = Math.sin(a * 34); c1.copy(TB).lerp(BK2, cl(0.5 + 0.5 * f + 0.4 * (vnoise(a * 14, y * 0.8, 7) - 0.5))); const h = -9 + cr * (15 + 3 * vnoise(a * 9, 1, 2)); c1.lerp(TK, 0.94 * sm(cl((h - y) / 1.4))); c.needsUpdate = true; k.setXYZ(i, c1.r, c1.g, c1.b); } k.needsUpdate = true; };
  const rul = new THREE.Group(); L1.add(rul); box(0.34, 0.12, 2, 'yel', 0, TOP + 0.12, -1.0, {parent: rul, r: 0.02}); for (let i = 0; i <= 10; i++) box(i % 5 ? 0.16 : 0.34, 0.03, 0.045, 'dark', i % 5 ? 0.08 : 0, TOP + 0.2, -i * 0.2 + (i === 0 ? -0.03 : i === 10 ? 0.03 : 0), {parent: rul, r: 0.005, cast: false});
  const N1 = 64, fl1 = flames(N1, L1), P1 = []; { const r = rnd(23); for (let i = 0; i < N1; i++) { const a = lerp(0.42, Math.PI - 0.42, (i % 16 + r() * 0.8) / 16), row = Math.floor(i / 16), rr = R1 + 0.5 + row * 0.75; P1.push([Math.cos(a) * rr, -5.6 + row * -0.4, Z1 + Math.sin(a) * rr, 1.5 + r() * 1.1]); } }

  // ═════ loc 2: хвоя и земля
  { const k0 = scene.children.length; cutFace(K, ['soilA', 'soilB', 'soilC'], (k, x) => k === 3 ? -22 : -[0, 5, 11][k] + 0.18 * Math.sin(x * 1.3) * (k ? 3 : 1), -26, 26, [], 0, 0.5); scene.children.slice(k0).forEach((m) => L2.add(m)); const top = new THREE.Mesh(new THREE.PlaneGeometry(52, 30).rotateX(-Math.PI / 2), M('soilA')); top.position.set(0, -0.12, -15); top.receiveShadow = true; L2.add(top);
    const r = rnd(41); for (let i = 0; i < 74; i++) add(blob(0.14 + r() * 0.42, i, 0.3, 1.5, 1.25, 0.85, 0.5, 0), ['stoneB', 'soilC', 'stone'][i % 3], lerp(-10, 10, r()), -0.9 - r() * 11, 0, {parent: L2, cast: false}); }
  // хвоинки и веточки: слой толщиной 5
  const ndG = paint(new THREE.BoxGeometry(1.7, 0.13, 0.13), '#ffffff'); ndG.computeVertexNormals();
  const NN = 2600, nd = inst(ndG, NN, vm(), L2), NP2 = []; { const r = rnd(19), C = ['#b5733c', '#8f5630', '#c98d4c', '#a1642f', '#75482c', '#94803f']; for (let i = 0; i < NN; i++) { const f = i < 1500; NP2.push([lerp(-12, 12, r()), r() * 5, f ? -0.6 * r() : -0.6 - r() * 9, r() * 6.3, (r() - 0.5) * 1.1, C[Math.floor(r() * 6)], 0.75 + r() * 0.8, r()]); } }
  const ltB = box(24, 4.7, 9, 'twig', 0, 2.35, -5.1, {parent: L2, r: 0.05}); // тёмная подложка слоя
  const ash = inst(new THREE.IcosahedronGeometry(0.2, 0), 420, vm({vertexColors: false}), L2); { const r = rnd(66); for (let i = 0; i < 420; i++) { put(ash, i, lerp(-11, 11, r()), 0.02 + r() * 0.1, 0.05 - r() * 9, 0.7 + r() * 1.5, 0.5, 0.7 + r() * 1.2, 0, r() * 6); ash.setColorAt(i, c1.set(['#8d8883', '#b3ada6', '#5b5452', '#3a3533'][i % 4])); } }
  const seedA = new THREE.Mesh(seedG, vm()); seedA.castShadow = true; L2.add(seedA); const seedB = new THREE.Mesh(seedG, vm()); seedB.castShadow = true; L2.add(seedB);
  const rice = add(new THREE.SphereGeometry(1, 10, 7), 'rice', 2.5, 5.35, 0.7, {parent: L2}); rice.scale.set(1.15, 0.36, 0.4); rice.rotation.set(0, 0.35, 0.06);
  // корешок/росток: гибкая трубка, растёт длиной
  const NT = 34, mkRoot = (pts, w, role) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), g = new THREE.BufferGeometry(), P = new Float32Array((NT + 1) * 7 * 3), I = []; for (let j = 0; j < NT; j++) for (let i = 0; i < 7; i++) { const a = j * 7 + i, b = j * 7 + (i + 1) % 7; I.push(a, b, a + 7, b, b + 7, a + 7); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: role, roughness: 1, flatShading: true, emissive: role, emissiveIntensity: 0.25})); m.frustumCulled = false; m.castShadow = true; L2.add(m);
    return {m, c, set: (u, wk = 1) => { m.visible = u > 0.01; if (!m.visible) return; for (let j = 0; j <= NT; j++) { const q = c.getPointAt(u * j / NT), t = c.getTangentAt(u * j / NT), n = new THREE.Vector3(-t.y, t.x, 0).normalize(), r = w * wk * (1 - 0.8 * Math.pow(j / NT, 2)); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P.set([q.x + n.x * Math.cos(a) * r, q.y + n.y * Math.cos(a) * r, q.z + Math.sin(a) * r], (j * 7 + i) * 3); } } g.attributes.position.needsUpdate = true; g.computeVertexNormals(); return c.getPointAt(u); }}; };
  const rootA = mkRoot([[0.3, 5.4, 0.8], [0.6, 4.5, 0.85], [0.1, 3.7, 0.85], [0.55, 3.0, 0.85], [0.3, 2.2, 0.85]], 0.23, '#fff4d8');
  const rootB = mkRoot([[0.1, 0.3, 0.4], [0.3, -0.7, 0.35], [-0.1, -1.7, 0.35], [0.25, -2.9, 0.35], [0, -4.4, 0.35]], 0.2, '#fff4d8');
  const sideR = [[[0.2, -1.2, 0.35], [1.0, -1.7, 0.35], [1.9, -1.9, 0.35]], [[0, -1.9, 0.35], [-0.9, -2.3, 0.35], [-1.7, -2.4, 0.35]], [[0.2, -2.7, 0.35], [1.0, -3.3, 0.35], [1.5, -3.5, 0.35]]].map((p) => mkRoot(p, 0.09, '#fff4d8'));
  const stem = mkRoot([[0.1, 0.2, 0.4], [0.0, 1.0, 0.45], [0.2, 2.0, 0.5], [0.15, 3.1, 0.5]], 0.17, '#8fc25a');
  const leafG = paint(new THREE.SphereGeometry(1, 7, 5).scale(1.05, 0.13, 0.2).translate(1.0, 0, 0), '#6fb84c'); leafG.computeVertexNormals(); const leafs = inst(leafG, 9, vm(), L2);
  const N2 = 70, fl2 = flames(N2, L2), P2 = []; { const r = rnd(29); for (let i = 0; i < N2; i++) P2.push([(r() - 0.5) * 5, 0.5 - r() * 7, 0.9 + r() * 1.3]); }
  const NS2 = 60, sd2 = inst(seedG, NS2, vm({emissive: '#a06a2a', emissiveIntensity: 0.3}), L2), SP2 = []; { const r = rnd(83); for (let i = 0; i < NS2; i++) { let x = lerp(-8.5, 8.5, r()); if (Math.abs(x) < 1.6) x += 3; SP2.push([x, 0.7 - r() * 8, r(), r() * 6]); } }
  const ray2 = new THREE.Mesh(new THREE.BufferGeometry(), rayM.clone()); ray2.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-3, 0, -1, 4, 0, -1, -5, 22, -1, -12, 22, -1], 3)); ray2.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); ray2.geometry.setIndex([0, 1, 2, 0, 2, 3]); ray2.userData.noLine = true; ray2.renderOrder = 6; L2.add(ray2);

  // ═════ loc 3: шишки
  const scG = (() => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 / Math.pow(Math.pow(Math.abs(x), 1.4) + Math.pow(Math.abs(y), 1.4), 0.12); p.setXYZ(i, x * 0.74 * Math.min(1.3, k), y * 0.46 * Math.min(1.3, k), z * 0.3 - 0.16 * Math.exp(-(x * x * 3 + y * y * 22)) * (z > 0 ? 1 : 0)); } const q = g; q.deleteAttribute('uv'); q.computeVertexNormals(); return q; })();
  const NSC = 46, CONES = [[0, 0, 1.2, 1, 0], [-3.7, 2.2, -1.6, 0.72, 0.18], [3.9, 1.5, -2.0, 0.76, -0.16], [-3.4, -4.4, -2.6, 0.66, 0.1], [3.6, -4.9, -2.2, 0.68, -0.1], [-6.6, -1.3, -4.6, 0.7, 0.1], [6.8, -1.9, -4.4, 0.7, -0.1], [0.6, 6.2, -3.4, 0.7, 0.05]];
  const cones = CONES.map(([x, y, z, s, rz], k) => { const G = new THREE.Group(); G.position.set(x, y, z); G.scale.setScalar(s); G.rotation.z = rz; L3.add(G); const core = add(new THREE.SphereGeometry(1, 12, 9), 'coneIn', 0, 0, 0, {parent: G}); core.scale.set(1.3, 2.05, 1.3); const im = inst(scG, NSC, new THREE.MeshStandardMaterial({color: '#fff', flatShading: true, roughness: 1}), G); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NSC * 3), 3); return {G, im, k}; });
  const CG = new THREE.Color('#6d9a45'), CG2 = new THREE.Color('#87ad52'), CB = new THREE.Color('#a9713f'), CB2 = new THREE.Color('#c08a50');
  const nrmV = new THREE.Vector3(), upV = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  const setCone = (c, op) => { for (let i = 0; i < NSC; i++) { const u = (i + 0.5) / NSC, yy = 1 - 2 * u, r = Math.sqrt(1 - yy * yy), a = i * 2.39996 + c.k; nrmV.set(Math.cos(a) * r / 1.62, yy / 2.4, Math.sin(a) * r / 1.62).normalize(); X.crossVectors(upV, nrmV).normalize(); Y.crossVectors(nrmV, X); const e = 1 + 0.03 * op; o3.position.set(Math.cos(a) * r * 1.62 * e, yy * 2.4 * e, Math.sin(a) * r * 1.62 * e); m4.makeBasis(X, Y, nrmV); o3.quaternion.setFromRotationMatrix(m4); const s = (1 - 0.16 * op) * (0.62 + 0.34 * r); o3.scale.set(s * 1.05, s * (1 - 0.35 * op), s * (1 + 2.6 * op)); o3.updateMatrix(); c.im.setMatrixAt(i, o3.matrix); c1.copy(i % 3 ? CG : CG2).lerp(i % 3 ? CB : CB2, cl(op * 1.3)); c.im.setColorAt(i, c1); } c.im.instanceMatrix.needsUpdate = true; c.im.instanceColor.needsUpdate = true; };
  // ветки с чешуйчатой хвоей
  { const br = (pts, r) => tube(pts, r, 'branch', {parent: L3, n: 24, rs: 7}); br([[-13, 6.2, -3], [-5, 5.4, -1.6], [0, 4.2, 0.6], [5.5, 5.2, -1.6], [13, 6.8, -4]], 0.34); br([[0, 4.2, 0.6], [0.1, 3.3, 1.1], [0, 2.3, 1.2]], 0.17); br([[-5, 5.4, -1.6], [-4.2, 4.6, -1.6], [-3.9, 3.8, -1.6]], 0.13); br([[5.2, 5.2, -1.6], [4.4, 4.2, -2], [4.0, 3.2, -2]], 0.13); br([[-13, -1, -5], [-7, 0.6, -4], [-3.2, -1.8, -2.6], [-3.4, -3, -2.6]], 0.2); br([[13, -1.4, -5], [7, 0, -4], [3.4, -2.2, -2.2], [3.6, -3.4, -2.2]], 0.2); br([[-3, 11, -5], [0.2, 9, -3.6], [0.6, 7.8, -3.4]], 0.2);
    const tw = merge([...Array(9)].map((_, i) => paint(new THREE.ConeGeometry(0.13, 1.5, 5).translate(0, 0.75, 0).rotateZ((i - 4) * 0.27).rotateY((i % 3 - 1) * 0.4).translate((i - 4) * 0.05, i % 2 * 0.3, 0), i % 2 ? '#5f9d4c' : '#7db95a'))); const r = rnd(90), L = []; for (let i = 0; i < 120; i++) { const x = lerp(-11, 11, r()), up = i % 3 !== 0; const y = up ? 5.2 + Math.abs(x) * 0.1 + (r() - 0.5) * 2 : (Math.abs(x) > 4.6 ? 0.2 : 7.5) + (r() - 0.5) * 2.4; L.push([x, y, up ? -1.4 - r() * 2.4 : -4.4 - r() * 2, 0.8 + r() * 0.7, (r() - 0.5) * 2.4 + (r() > 0.5 ? 0 : 3.0), (r() - 0.5) * 1.4]); }
    const im = inst(tw, L.length, vm(), L3); L.forEach((p, i) => put(im, i, p[0], p[1], p[2], p[3], p[3], p[3], p[5], 0, p[4])); }
  const NS3 = 150, sd3 = inst(seedG, NS3, vm({emissive: '#b0762e', emissiveIntensity: 0.4}), L3), SP3 = []; { const r = rnd(47); for (let i = 0; i < NS3; i++) { const k = i < 26 ? 2 : i < 70 ? 0 : i % 8; SP3.push([k, r() * 6.3, (r() - 0.5) * 3.4, r(), 0.6 + r() * 0.7, r() * 6]); } }
  const N3 = 44, fl3 = flames(N3, L3), P3 = []; { const r = rnd(37); for (let i = 0; i < N3; i++) P3.push([lerp(-9, 9, (i % 15 + r()) / 15), 0.5 - r() * 7, 1.8 + r() * 1.5]); }
  const sm3 = smokeSet(12, L3, '#b9a79a');

  let kG = '', kT = '', kC = '', k1 = '', kd = -1;
  const animate = (q) => {
    const t = q.t ?? 0, loc = Math.round(q.loc ?? 0), n = (k, d = 0) => q[k] ?? d; uT.value = t;
    L0.visible = farG.visible = loc === 0; L1.visible = loc === 1; L2.visible = loc === 2; L3.visible = loc === 3; macB.visible = loc !== 0;
    scene.fog.near = 52; scene.fog.far = 200; clouds.position.x = t * 0.12; clouds.visible = loc !== 3;
    macB.position.y = loc === 1 ? -7 : loc === 3 ? -13 : -0.2; glow.intensity = 0;
    if (loc === 0) {
      const fr = n('fr'), fi = n('fi'), fw = n('fw', 6), fh = n('fh', 1), X0 = lerp(FX0 - 2, FX1 + fw, fr), nb = n('nb'), dn = n('dn'), cf = n('cf'), dead = n('dead'), ye = n('yg'), g = n('g', 1);
      // земля
      const key = [X0.toFixed(2), ye.toFixed(2), dn.toFixed(2)].join();
      if (key !== kG) { kG = key; for (const [geo, face] of [[gG, 0], [fG, 1]]) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), w = vnoise(x * 0.6, 2, z * 0.6); c1.copy(GA).lerp(GB, face ? 0.1 : cl(w * 1.5 - 0.35)); const e = X0 - x + (w - 0.5) * 2.4, b = sm(cl(e / 1.1)) * (Math.abs(z) < 24 ? 1 : 0); c1.lerp(GC, b * 0.94); c1.lerp(GD, 0.8 * b * (1 - cl(e / 2.2)) * cl(fi * 2)); c1.lerp(GE, 0.7 * ye * b * cl(w * 1.6 - 0.2)); const s = 0.94 + 0.12 * hash3(i, 3, 1); c.setXYZ(i, c1.r * s, c1.g * s, c1.b * s); } c.needsUpdate = true; } }
      const kt = n('ch').toFixed(2); if (kt !== kT) { kT = kt; paintTrunk(tgMain, n('ch')); }
      const kc = dead.toFixed(2); if (kc !== kC) { kC = kc; setCrown(cgD, dead); paintTrunk(tgD, 0.25 + dead * 1.3); }
      const gs = Math.max(0.001, g); main.scale.set(lerp(gs, 1, g) * gs / Math.max(gs, 0.001), gs, gs); main.scale.setScalar(gs); rootG.visible = g > 0.5; rootG.position.y = -(1 - sm(cl((g - 0.5) * 2))) * 0.02; rootG.scale.x = sm(cl((g - 0.45) * 1.9)) || 0.001;
      oth.forEach((o) => { o.visible = n('ot', 1) > 0.5; });
      bldG.visible = n('bld') > 0.005; bldG.scale.y = Math.max(0.001, n('bld'));
      // соседние ели горят, когда проходит фронт; nb>1 — упали
      NEARF.forEach(([x, z, s], i) => { const hid = n('bld') > 0.005 && Math.abs(x - 8.2) < 4 && z < 0.5 && z > -7 ? 0.001 : 1; const k = sm(cl(nb * 2.2 - (x + 14) / 28 * 1.1 - 0.1 * (i % 3))), y = S(x, z) - 0.1, w = s * (1 - 0.9 * k) * hid; put(nfC, i, x, y + (1 - s) * 0, z, w, s * (1 - 0.35 * k) * hid, w, 0, i); nfC.setColorAt(i, c1.set(['#477c4e', '#568a56', '#3f7048'][i % 3]).lerp(c2.set('#3a2c22'), cl(k * 1.7))); put(nfT, i, x, y, z, s * hid, s * hid, s * hid, 0, i); nfT.setColorAt(i, c1.set('#7f5c48').lerp(c2.set('#2d2725'), k)); });
      nfC.instanceMatrix.needsUpdate = nfC.instanceColor.needsUpdate = nfT.instanceMatrix.needsUpdate = nfT.instanceColor.needsUpdate = true;
      dnC.visible = dnT.visible = dn > 0.01;
      if (dn > 0.01) { DN.forEach(([x, z, s, r], i) => { const gk = sm(cl(dn * 1.5 - r * 0.5)) * s, k = sm(cl(cf * 2.4 - r * 0.8)), y = S(x, z) - 0.08, w = gk * (1 - 0.88 * k) * 1.1; put(dnC, i, x, y, z, w, gk * (1 - 0.3 * k), w, 0, i); dnC.setColorAt(i, c1.set(['#54864e', '#6f9a50', '#7f8f48'][i % 3]).lerp(c2.set('#3a2c22'), cl(k * 1.7))); put(dnT, i, x, y, z, gk, gk, gk, 0, i); dnT.setColorAt(i, c1.set('#7f5c48').lerp(c2.set('#2d2725'), k)); }); dnC.instanceMatrix.needsUpdate = dnC.instanceColor.needsUpdate = dnT.instanceMatrix.needsUpdate = dnT.instanceColor.needsUpdate = true; }
      brI.visible = n('br') > 0.01; if (brI.visible) { for (let i = 0; i < NB; i++) { const [x, z, h, a, tl, u] = brI.userData[i], k = sm(cl(n('br') * 3.4 - u * 2.4)) * (1 - 0.9 * sm(cl(cf * 2 - 0.4))); put(brI, i, x, S(x, z) + h * 1.6 + (1 - k) * 0.8, z, Math.max(0.001, k * 1.7), Math.max(0.001, k * 1.25), Math.max(0.001, k * 1.7), 0, a, Math.PI / 2 + tl); } brI.instanceMatrix.needsUpdate = true; }
      FN.forEach(([x, z, s, a], i) => { const k = n('bld') + n('fnoff') > 0.005 && Math.abs(x) < 0 ? 0 : 1 - sm(cl((X0 - x) / 1.4)); put(fern, i, x, S(x, z), z, s * Math.max(0.001, k), s * Math.max(0.001, k), s * Math.max(0.001, k), 0, a); }); fern.instanceMatrix.needsUpdate = true;
      // пламя фронта
      fl0.visible = fi > 0.01; if (fl0.visible) { FP.forEach(([u, z, s, j], i) => { const x = X0 - u * fw + j * 0.6, e = Math.sin(Math.PI * cl(0.12 + 0.88 * (1 - u))), kx = cl((x + 15.5) / 2) * cl((16.5 - x) / 2), hit = Math.hypot(x, z) < 1.55; const k = Math.max(0.001, fi * s * e * kx * flick(i, t)); const zz = hit ? 1.75 + (i % 3) * 0.15 : z; put(fl0, i, x, S(x, zz) - 0.06, zz, k * 0.9 * (0.6 + 0.4 * fh), k * 1.55 * fh, k * 0.9 * (0.6 + 0.4 * fh), 0, i); }); fl0.instanceMatrix.needsUpdate = true; }
      flC.visible = cf > 0.01; if (flC.visible) { CP.forEach(([x, y, z, s, d], i) => { const a = cl((cf - d * 0.62) * 5), b = 1 - sm(cl((cf - d * 0.62 - 0.3) * 4)), k = Math.max(0.001, s * a * b * flick(i, t)); put(flC, i, x, y + S(x, z) - 0.2, z, k, k * 1.6, k, 0, i); }); flC.instanceMatrix.needsUpdate = true; }
      const hot = Math.max(fi * cl(fh * 1.2), cf > 0.01 ? Math.sin(Math.PI * cl(cf)) * 1.2 : 0);
      emb.visible = hot > 0.05; for (let i = 0; i < NE; i++) { const u = (t * (0.1 + 0.05 * hash3(i, 1, 1)) + hash3(i, 2, 1)) % 1, x = cf > 0.01 ? lerp(-12, 12, hash3(i, 3, 1)) : X0 - fw * hash3(i, 3, 1), k = hot * Math.sin(Math.PI * u) * 1.1; put(emb, i, x + Math.sin(t * 0.9 + i) * 0.5 + u * 1.5, 0.5 + u * 12 * (0.4 + 0.6 * cl(hot)), 1.8 - 5 * hash3(i, 4, 1), Math.max(0.001, k), Math.max(0.001, k * 1.6), Math.max(0.001, k)); } emb.instanceMatrix.needsUpdate = true;
      sm0.forEach((m, i) => { const u = (t * 0.07 + i / sm0.length) % 1, x = cf > 0.01 ? lerp(-13, 13, hash3(i, 5, 1)) : X0 - fw * 1.2 * hash3(i, 5, 1); m.position.set(x + u * 3.5, 2 + u * 15, -2.5 - 5 * hash3(i, 6, 1)); const s = 3 + u * 6; m.scale.set(s, s, 1); m.material.opacity = 0.4 * cl(hot) * Math.sin(Math.PI * u) * cl((x + 18) / 4); m.visible = m.material.opacity > 0.005; });
      if (hot > 0.02) { glow.position.set(cf > 0.01 ? 4 : cl((X0 - fw / 2 + 12) / 24) * 24 - 12, 2.6 + cf * 5, 4.4); glow.intensity = 34 * cl(hot) * (0.94 + 0.06 * Math.sin(t * 5)); }
      rays.visible = n('su') > 0.01; rayM.opacity = 0.16 * n('su');
      const se = n('se'); seeds0.visible = se > 0.01; if (se > 0.01) { for (let i = 0; i < NS; i++) { const u = (t * (0.1 + 0.05 * hash3(i, 1, 9)) + hash3(i, 2, 9)) % 1, a = hash3(i, 3, 9) * 6.3, R = 0.8 + 3.4 * hash3(i, 4, 9) + u * 3, k = hash3(i, 5, 9) < se ? 0.15 * Math.min(1, 8 * u, 8 * (1 - u)) : 0.0001; put(seeds0, i, Math.cos(a) * R + Math.sin(t * 1.6 + i) * 0.35, lerp(17, 0.2, u), Math.sin(a) * R * 0.8 + 1, Math.max(0.0001, k), Math.max(0.0001, k), Math.max(0.0001, k), t * 1.4 + i, i, t * 1.1 + i * 2); } seeds0.instanceMatrix.needsUpdate = true; }
      yng.visible = ye > 0.01; if (yng.visible) { YP.forEach(([x, z, s, r], i) => { const k = Math.max(0.001, 1.4 * s * sm(cl(ye * 1.5 - r * 0.5))); put(yng, i, x, S(x, z), z, k, k * 1.25, k, 0, i); }); yng.instanceMatrix.needsUpdate = true; }
      const to = n('to'); torch.visible = tfl.visible = to > 0.01; if (torch.visible) { const x = X0 - 0.2, y = S(x, 2.2) + 0.55 + 0.06 * Math.sin(t * 2) + n('tup') * 9; torch.position.set(x, y, 2.2); torch.rotation.z = -0.16; for (let i = 0; i < 3; i++) { const k = (i ? 0.26 : 0.42) * flick(i, t) * (i && n('tup') > 0.02 ? 0.001 : 1); put(tfl, i, x + 1.35 + i * 0.05, y + 1.05 - i * 0.42, 2.25, k, k * 1.4, k); } tfl.instanceMatrix.needsUpdate = true; }
    } else if (loc === 1) {
      const ht = n('ht'), cr = n('cr'), key = ht.toFixed(2) + cr.toFixed(2); if (key !== k1) { k1 = key; paint1(ht, cr); }
      rul.visible = n('ru') > 0.01; rul.scale.set(1, 1, Math.max(0.001, n('ru')));
      P1.forEach(([x, y, z, s], i) => { const k = Math.max(0.001, s * sm(cl(ht * 1.6 - 0.3 * hash3(i, 1, 1))) * flick(i, t)); put(fl1, i, x, y, z, k * 0.9, k * 2.0, k * 0.9, 0, i); }); fl1.instanceMatrix.needsUpdate = true; fl1.visible = ht > 0.01;
      glow.position.set(0, -1.5, 3.5); glow.intensity = 60 * ht * (0.95 + 0.05 * Math.sin(t * 5));
    } else if (loc === 2) {
      const bn = n('bn'), bx = lerp(-13, 14.5, bn), wi = n('wi'), kk = Math.round(bn * 400);
      if (kk !== kd) { kd = kk; NP2.forEach(([x, y, z, a, tl, c, s, r], i) => { const e = bx - x + (r - 0.5) * 1.6, k = 1 - sm(cl((e - 0.6) / 2.2)); put(nd, i, x, (y + 0.12) * (0.25 + 0.75 * k), z, Math.max(0.001, s * k), Math.max(0.001, k), Math.max(0.001, k), 0, a, tl); c1.set(c).lerp(c2.set('#ff8a2a'), cl(e * 1.4 + 0.6) * (bn > 0.001 ? 1 : 0) * 0.9).lerp(c2.set('#2c2523'), sm(cl(e / 1.6)) * (bn > 0.001 ? 1 : 0)); nd.setColorAt(i, c1); }); nd.instanceMatrix.needsUpdate = nd.instanceColor.needsUpdate = true; nd.visible = bn < 0.995;
        const l = cl((bx + 12) / 24); ltB.visible = l < 0.99; ltB.scale.x = Math.max(0.001, 1 - l); ltB.position.x = l * 12; }
      ash.visible = bn > 0.01; if (ash.visible) { ash.position.y = -0.35 * (1 - sm(bn * 1.5)); }
      const sd = n('sd'), pr = q.r2 === undefined; seedA.visible = pr; if (pr) { const u = cl(sd), h = Math.pow(1 - u, 1.2); seedA.position.set(0.3 + Math.sin(u * 9) * 2.0 * (1 - u), 5.75 + 9 * h, 0.75); seedA.rotation.set(0.9 * (1 - u) * Math.sin(u * 14), 0.3, 0.35 + (1 - u) * 5); }
      rice.visible = pr && bn < 0.01; rootA.set(pr ? n('ro') : 0, 1 - 0.55 * wi); rootA.m.material.color.set('#fff4d8').lerp(c2.set('#7a5230'), wi); rootA.m.material.emissiveIntensity = 0.25 * (1 - wi); seedA.material.color.set('#ffffff').lerp(c2.set('#8a6a50'), wi);
      if (pr) { seedA.rotation.z += 0.9 * wi; }
      fl2.visible = bn > 0.005 && bn < 0.995; if (fl2.visible) { P2.forEach(([dx, z, s], i) => { const x = bx + dx * 0.55 - 0.6, k = Math.max(0.001, s * cl((12.5 - Math.abs(x)) / 2) * flick(i, t)); put(fl2, i, x, 0.1 + 2.0 * hash3(i, 1, 1) * cl(1 - dx / 5), z, k, k * 1.9, k, 0, i); }); fl2.instanceMatrix.needsUpdate = true; glow.position.set(bx, 4, 5); glow.intensity = 60; }
      const s2 = n('s2'); sd2.visible = s2 > 0.001; seedB.visible = s2 > 0.001; const fall = (u, x, y0, i) => [x + Math.sin(u * 8 + i) * 1.5 * (1 - u), y0 + 17 * Math.pow(1 - u, 1.15)];
      if (s2 > 0.001) { SP2.forEach(([x, z, r, a], i) => { const u = cl(s2 * 1.7 - r * 0.7), [xx, yy] = fall(u, x, 0.3, i), k = 0.62; put(sd2, i, xx, yy, z, k, k, k, -1.2 * u + (1 - u) * 4 * Math.sin(u * 9 + i), a, a + (1 - u) * 6); }); sd2.instanceMatrix.needsUpdate = true; const u = cl(s2 * 1.35), [xx, yy] = fall(u, 0.1, 0.55, 0); seedB.position.set(xx, yy + 3.0 * sm(cl(n('sp') * 1.4)), 0.55); seedB.rotation.set(0, 0.2, 0.3 + (1 - u) * 5); const so = 1 - sm(cl(n('sp') * 3 - 1.6)); seedB.scale.setScalar(Math.max(0.001, so)); }
      const r2 = n('r2'); rootB.set(r2); sideR.forEach((s, i) => s.set(sm(cl(r2 * 3 - 1.2 - i * 0.4)))); const sp = n('sp'), top = stem.set(sp); leafs.visible = sp > 0.3; if (leafs.visible && top) { const o = sm(cl((sp - 0.35) / 0.65)); for (let i = 0; i < 9; i++) { const a = i * 2.1, lv = i < 4 ? 0 : 0.42 + 0.16 * (i - 4), k = Math.max(0.001, o * (i < 4 ? 1 : 0.62 - 0.03 * i)); put(leafs, i, top.x, top.y + lv * o, top.z, k, k, k, 0, i < 4 ? i * 1.57 + 0.4 : a, 0.35 + (i < 4 ? 0 : 0.35)); } leafs.instanceMatrix.needsUpdate = true; }
      ray2.visible = n('su') > 0.01; ray2.material.opacity = 0.2 * n('su');
    } else {
      const c0 = n('cl'), op = n('op'), o1 = n('o1'); cones.forEach((c) => setCone(c, Math.max(c0 * (c.k ? 0.9 : 1), c.k === 2 ? o1 : 0, sm(cl(op * 1.5 - 0.07 * c.k)))));
      const fs = n('fs'), f1 = n('f1'); sd3.visible = fs + f1 > 0.001; if (sd3.visible) { SP3.forEach(([k, a, y, r, sp, b], i) => { const C = CONES[k], one = i < 26, u = one ? cl(f1 * 1.8 - r * 0.8) : cl(fs * 1.9 - r * 0.9), s = 0.36 * cl(u * 14) * (u >= 1 ? 0 : 1), R = 1.5 * C[3] + u * 3.4 * sp; put(sd3, i, C[0] + Math.cos(a) * R + Math.sin(u * 9 + b) * 0.5, C[1] + y * C[3] - 15 * Math.pow(u, 1.25), C[2] + 0.4 + Math.abs(Math.sin(a)) * R, Math.max(0.001, s), Math.max(0.001, s), Math.max(0.001, s), u * 9 + b, b, u * 7); }); sd3.instanceMatrix.needsUpdate = true; }
      const hot = n('hot'); fl3.visible = hot > 0.01; if (fl3.visible) { P3.forEach(([x, z, s], i) => { const k = Math.max(0.001, s * flick(i, t)); put(fl3, i, x, -18 + 6.0 * sm(hot) - (i % 3) * 0.5, z, k * 1.1, k * 2.5, k * 1.1, 0, i); }); fl3.instanceMatrix.needsUpdate = true; } glow.position.set(0, -7, 7); glow.intensity = 90 * hot * (0.95 + 0.05 * Math.sin(t * 5));
      sm3.forEach((m, i) => { const u = (t * 0.1 + i / 12) % 1; m.position.set((i % 2 ? 1 : -1) * (5 + 4 * hash3(i, 1, 1)), -8 + 18 * u, -3); m.scale.set(6 + 5 * u, 6 + 5 * u, 1); m.material.opacity = 0.3 * hot * Math.sin(Math.PI * u); });
    }
  };
  return {animate, wins: K.wins, lamps: K.lamps};
}
