// @ts-nocheck
// Мир «Китайская солнечная теплица» (16.12, «Хм, интересно!»): зимнее снежное поле, 1 ед. = 1 м. Каркас — pogreb (срез z=0).
// Теплица тянется вдоль z (от среза z=0 до z=-30), юг — к −x (туда смотрит плёнка, оттуда солнце), север — +x (глухая стена).
// В разрезе: стена из утрамбованной глины слоями, задняя крыша, дуга плёнки на рёбрах, пол опущен на 0,8 м, грядки с огурцами
// и помидорами; под землёй — снег, промёрзший слой (под теплицей его нет), тёплый грунт. Слева — обычная стеклянная теплица.
// Справа вдали — поле таких же теплиц (farm). Соломенное одеяло раскатывается по плёнке (mat).
// q: t, frost (стеклянная теплица замерзает 0..1), loss (тепло уходит сквозь стекло 0..1), sun (лучи в плёнку и стену 0..1),
//    warm (стена и пол нагреты 0..1), mat (одеяло раскатано 0..1), heat (стена отдаёт тепло 0..1), gnd (тепло земли снизу 0..1),
//    cold (мороз упирается в одеяло 0..1), farm (поле теплиц 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const XS = -4.5, XN = 3.5, XO = 5.0, WH = 2.6, FL = -0.8, L = 30; // юг (низ плёнки), внутренняя грань стены, наружная, высота стены, пол, длина
const RX = 2.5, RY = 3.5;                                           // конёк
const pitX = (x) => sm((x + 4.3) / 0.5) * (x < XN ? 1 : sm((XN + 0.4 - x) / 0.4));
const pitZ = (z) => sm((z + L - 0.2) / 0.3) * (z <= 0.001 ? 1 : 0);
export function S(x, z) {
  const p = pitX(x) * pitZ(z);
  return FL * p + (1 - p) * 0.12 * vnoise(x * 0.15, 2, z * 0.15) * sm((Math.abs(x) - 6) / 4 + sm((-z - 34) / 4)) + 2.5 * sm((-z - 120) / 40);
}
// дуга плёнки: s=0 у конька, s=1 у земли на юге
const arc = (s) => [lerp(RX, XS, s), RY * Math.pow(Math.max(0, 1 - s * s), 0.6)];
const arcN = (s) => { const a = arc(Math.max(0, s - 0.01)), b = arc(Math.min(0.999, s + 0.01)); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); return [dy / l, -dx / l].map((v) => v) ; };
const LV = [null, -0.3, -1.4, -2.6, -4.2, -7, -30];
const LAYERS = ['snow', 'frozen', 'soil', 'loam', 'clay', 'rock'];
const COL = {snow: '#eef2f7', frozen: '#8c8794', soil: '#6e4e3a', loam: '#8a6346', clay: '#b9805a', rock: '#8a8fa6',
  wallA: '#c98f5c', wallB: '#b57a4c', roofB: '#8f6a48', straw: '#c9a058', strawD: '#a9833f', rib: '#8a939c', bed: '#5a3f2c',
  leafC: '#3f8f45', leafT: '#5aa04c', cuke: '#2f6e34', flower: '#f2c23a', tomato: '#d8402e', frame: '#d7dde2', dead: '#8a7a5a',
  wallF: '#c08a58', filmF: '#e6eef2', house: '#e8dcc8', roofH: '#b5523e'};
const bound = (k, x) => {
  const s = S(x, 0); if (k === 0) return s;
  if (k === 1) return Math.min(s, LV[1]);
  if (k === 2) return Math.min(s, lerp(LV[2] + 0.1 * Math.sin(x * 0.7), s, pitX(x) * sm((x + 6.5) / 2) * (x < XN ? 1 : sm((XO + 1.5 - x) / 1.5))));
  return Math.min(s, LV[k] + 0.08 * Math.sin(x * 0.9 + k));
};
export const T = {
  wall: [4.5, 1.6, 0], film: [-2.6, arc(0.62)[1], 0], blanket: [-1.2, 3.25, -4], floor: [-1.5, FL + 0.05, -0.5], frozen: [-9, -0.9, 0.02],
  soil: [0, -2.0, 0.02], cuke: [-0.6, 0.7, -1.2], tomato: [1.6, 0.4, -1.2], glass: [-15, 2.8, -6], farm: [44, 3.6, -36], ridge: [RX, RY, -2],
};
export const CAMS = {
  wide: {pos: [6, 6.5, 24], look: [-1, 1.2, -6], fov: 42},
  glass: {pos: [-10.5, 3.4, -0.5], look: [-15, 1.2, -9], fov: 42},
  cut: {pos: [0.3, 2.4, 25], look: [0.3, 0.6, -2], fov: 40},
  wall: {pos: [5.5, 2.2, 12], look: [3.8, 0.9, -1], fov: 40},
  film: {pos: [-5, 4.2, 13], look: [-2.2, 2.0, -1], fov: 40},
  inside: {pos: [-1.6, 1.0, 4.5], look: [0.2, 0.6, -10], fov: 44},
  inside2: {pos: [-1.3, 0.9, 2.4], look: [0.2, 0.6, -12], fov: 44},
  roof: {pos: [-13, 8, 12], look: [-0.5, 2.0, -7], fov: 42},
  pit: {pos: [0.5, 0.2, 18], look: [0.2, -1.0, -1], fov: 40},
  farm: {pos: [-16, 34, 40], look: [26, 0, -42], fov: 44},
  cover: {pos: [-3, 3.5, 16], look: [0, 1.3, -3], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 1.3, -3], r: [26, 15], h: [7, 2.6], a: [-55, 12], fov: 42},
  mid: {c: [0, 1.6, -4], r: [17, 15], h: [5, 2.2], a: [-40, 18], fov: 42},
  fin: {c: [0, 1.3, -3], r: [15, 26], h: [2.6, 7], a: [12, -55], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const orientArrow = (m, a, b, face = [0, 0, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const Ln = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return Ln; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 90; scene.fog.far = 330; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, fir, cloud, smoke, M} = K;
  cutFace(K, LAYERS, bound, -100, 100, [{x0: XN, x1: XO, y0: FL, y1: 0.5}], 0, 0.25);
  { const r = rnd(3); for (let i = 0, n = 0; i < 300 && n < 22; i++) { const x = lerp(-40, 40, r()), y = lerp(-7, -1.6, r()), rr = 0.15 + r() * 0.25; add(blob(rr, n, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); n++; } }

  // ── земля: снег снаружи, грунт в котловане теплицы (цвет по вершинам)
  { const xs = [], zs = []; for (let x = -100; x <= 100 + 1e-6; x += Math.abs(x) < 14 ? 0.25 : 2) xs.push(x);
    for (let z = 0; z >= -160 - 1e-6; z -= z > -32 ? 0.25 : 2) zs.push(z);
    const P = [], C = [], I = [], c = new THREE.Color(), sn = new THREE.Color('#eef2f7'), sb = new THREE.Color('#d9e2ee'), so = new THREE.Color('#5a4030');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) { const x = xs[i], z = zs[j], y = S(x, z); P.push(x, y, z);
      const p = pitX(x) * pitZ(z); c.copy(sn).lerp(sb, vnoise(x * 0.2, 5, z * 0.2) * 0.7).lerp(so, sm((p - 0.05) / 0.2)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.04})); m.receiveShadow = true; scene.add(m); }
  hills(K, 'hillMid', -158, -200, (x, z) => 2.5 + 10 * sm((-z - 158) / 30) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  hills(K, 'hillFar', -196, -290, (x, z) => 6 + 26 * sm((-z - 196) / 60) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 2 * vnoise(x * 0.05, 3, z * 0.05), 8);

  // ── северная стена: слои утрамбованной глины (наружная грань наклонная), вниз до пола котлована
  const wallMs = [M('wallA'), M('wallB')]; const wallC0 = wallMs.map((m) => m.color.clone()), hotC = new THREE.Color('#e9874a');
  const NS = 8;
  for (let k = 0; k < NS; k++) { const y0 = lerp(FL, WH, k / NS), y1 = lerp(FL, WH, (k + 1) / NS), xo = (y) => lerp(XO, 4.6, cl((y - 0) / WH));
    const sh = new THREE.Shape(); sh.moveTo(XN, y0); sh.lineTo(xo(y0), y0); sh.lineTo(xo(y1), y1); sh.lineTo(XN, y1); sh.closePath();
    const m = add(new THREE.ExtrudeGeometry(sh, {depth: L + 0.6, bevelEnabled: false}), k % 2 ? 'wallB' : 'wallA', 0, 0, -L - 0.6, {}); m.material = wallMs[k % 2]; }
  // задняя крыша от стены к коньку (утеплённая, тёмная)
  { const sh = new THREE.Shape(); sh.moveTo(XN - 0.1, WH); sh.lineTo(4.75, WH); sh.lineTo(RX + 0.1, RY + 0.22); sh.lineTo(RX - 0.05, RY - 0.02); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: L + 0.6, bevelEnabled: false}), 'roofB', 0, 0, -L - 0.6, {}); }
  // торцевая стена в конце (z = −L)
  { const sh = new THREE.Shape(); sh.moveTo(XS, 0); for (let i = 40; i >= 0; i--) { const [x, y] = arc(i / 40); sh.lineTo(x, y); }
    sh.lineTo(RX + 0.1, RY + 0.22); sh.lineTo(4.75, WH); sh.lineTo(XO, 0); sh.lineTo(XO, FL); sh.lineTo(-3.8, FL); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: 0.6, bevelEnabled: false}), 'wallA', 0, 0, -L - 0.5, {}); }
  // сугробы у северной стены
  { const r = rnd(12); for (let z = -1.2; z > -L; z -= 1.8) add(blob(0.9 + r() * 0.4, 300 + z, 0.2, 1.3, 1.6, 0.45, 1.3), 'snow', 5.6 + r() * 0.3, 0.05, z, {cast: false}); }

  // ── плёнка (полупрозрачная) и рёбра-дуги
  const NA = 48, NZ = 25;
  const strip = (off, colorA, colorB) => { const P = [], C = [], ca = new THREE.Color(colorA), cb = new THREE.Color(colorB);
    for (let i = 0; i < NA; i++) { const s0 = i / NA, s1 = (i + 1) / NA, a0 = arc(s0), a1 = arc(s1), n0 = arcN(s0), n1 = arcN(s1);
      const p0 = [a0[0] + n0[0] * off, a0[1] + n0[1] * off], p1 = [a1[0] + n1[0] * off, a1[1] + n1[1] * off];
      for (let j = 0; j < NZ; j++) { const z0 = -j * L / NZ, z1 = -(j + 1) * L / NZ, c = (j % 2) ? cb : ca;
        for (const [x, y, z] of [[p0[0], p0[1], z0], [p1[0], p1[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z0], [p1[0], p1[1], z1], [p0[0], p0[1], z1]]) { P.push(x, y, z); C.push(c.r, c.g, c.b); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; };
  const filmM = new THREE.MeshStandardMaterial({color: '#eaf5ff', transparent: true, opacity: 0.22, roughness: 0.15, metalness: 0, side: DS, depthWrite: false, vertexColors: true});
  const film = new THREE.Mesh(strip(0, '#ffffff', '#f2f8ff'), filmM); film.renderOrder = 5; film.userData.noLine = true; scene.add(film);
  for (let z = -0.15; z > -L; z -= 3) { const pts = []; for (let i = 0; i <= 24; i++) { const [x, y] = arc(i / 24), n = arcN(i / 24); pts.push(new THREE.Vector3(x - n[0] * 0.06, y - n[1] * 0.06, z)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.06, 6), 'rib', 0, 0, 0, {mat: {metal: 0.3, rough: 0.5}}); }
  // соломенное одеяло (раскрывается по s через drawRange) и рулон
  const matG = strip(0.2, '#c9a058', '#ad8642');
  const blanket = new THREE.Mesh(matG, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); blanket.castShadow = true; blanket.receiveShadow = true; scene.add(blanket);
  const roll = new THREE.Group(); scene.add(roll);
  { const m = cyl(1, 1, L, 'straw', 0, 0, -L / 2, {parent: roll, seg: 12, rot: [Math.PI / 2, 0, 0]}); m.userData.isRoll = true;
    for (let k = 0; k < 6; k++) cyl(1.04, 1.04, 0.25, 'strawD', 0, 0, -1.5 - k * 5.4, {parent: roll, seg: 12, rot: [Math.PI / 2, 0, 0], cast: false}); }

  // ── внутри: грядки и растения (огурцы — два ряда, помидоры — у стены)
  const rows = [[-2.6, 'c'], [-0.6, 'c'], [1.6, 't']];
  for (const [x] of rows) box(1.0, 0.24, L - 1.2, 'bed', x, FL + 0.12, -L / 2, {r: 0.05, cast: false});
  { const r = rnd(21); for (const [x, kind] of rows) for (let z = -1.0; z > -L + 1; z -= 2.0) {
      const hgt = kind === 'c' ? 2.1 : 1.5, g = new THREE.Group(); g.position.set(x, FL + 0.24, z); scene.add(g);
      cyl(0.03, 0.04, hgt, 'leafC', 0, hgt / 2, 0, {parent: g, seg: 5, cast: false});
      for (let k = 0; k < 5; k++) add(blob(kind === 'c' ? 0.34 : 0.3, 500 + k + z * 3 + x, 0.2, 1.5, 1.3, 0.75, 1.1, 0), k % 2 ? 'leafT' : 'leafC', (r() - 0.5) * 0.35, 0.3 + k * hgt / 5.5, (r() - 0.5) * 0.35, {parent: g, cast: k % 2 === 0});
      if (kind === 'c') { for (let k = 0; k < 3; k++) add(new THREE.CapsuleGeometry(0.06, 0.28, 3, 6), 'cuke', 0.25 * Math.cos(k * 2.1), 0.5 + k * 0.5, 0.25 * Math.sin(k * 2.1), {parent: g, cast: false});
        for (let k = 0; k < 2; k++) add(new THREE.IcosahedronGeometry(0.08, 0), 'flower', -0.28 + k * 0.5, 1.1 + k * 0.5, 0.2, {parent: g, cast: false}); }
      else for (let k = 0; k < 5; k++) add(new THREE.SphereGeometry(0.11, 8, 6), 'tomato', 0.24 * Math.cos(k * 1.7), 0.35 + (k % 3) * 0.32, 0.24 * Math.sin(k * 1.7), {parent: g, cast: false, mat: {smooth: true}});
    } }

  // ── обычная стеклянная теплица слева (сравнение)
  const GX = -15, GZ = -9, GW = 4, GD = 6, GH = 2, GR = 3;
  const glassM = new THREE.MeshStandardMaterial({color: '#dff0fa', transparent: true, opacity: 0.2, roughness: 0.1, side: DS, depthWrite: false});
  const frostC0 = new THREE.Color('#dff0fa'), frostC1 = new THREE.Color('#ffffff');
  const pane = (w, h, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.renderOrder = 4; m.userData.noLine = true; scene.add(m); };
  pane(GW, GH, GX, GH / 2 + 0.05, GZ + GD / 2); pane(GW, GH, GX, GH / 2 + 0.05, GZ - GD / 2);
  pane(GD, GH, GX - GW / 2, GH / 2 + 0.05, GZ, Math.PI / 2); pane(GD, GH, GX + GW / 2, GH / 2 + 0.05, GZ, Math.PI / 2);
  { const sl = Math.hypot(GW / 2, GR - GH), ang = Math.atan2(GR - GH, GW / 2);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sl, GD), glassM); m.position.set(GX + s * GW / 4, (GH + GR) / 2 + 0.05, GZ); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -s * ang); m.renderOrder = 4; m.userData.noLine = true; scene.add(m); }
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.1, GH, 0.1, 'frame', GX + dx * GW / 2, GH / 2 + 0.05, GZ + dz * GD / 2, {r: 0.02});
    box(0.12, 0.12, GD + 0.1, 'frame', GX, GR + 0.05, GZ, {r: 0.02});
    for (const s of [-1, 1]) { box(0.1, 0.1, GD + 0.1, 'frame', GX + s * GW / 2, GH + 0.05, GZ, {r: 0.02}); const m = box(sl, 0.08, 0.08, 'frame', GX + s * GW / 4, (GH + GR) / 2 + 0.05, GZ + GD / 2, {r: 0.02}); m.rotation.z = -s * ang;
      const m2 = box(sl, 0.08, 0.08, 'frame', GX + s * GW / 4, (GH + GR) / 2 + 0.05, GZ - GD / 2, {r: 0.02}); m2.rotation.z = -s * ang; }
    box(0.08, GH, 0.08, 'frame', GX, GH / 2 + 0.05, GZ + GD / 2, {r: 0.02}); }
  const seedM = new THREE.MeshStandardMaterial({color: '#4f9a4a', flatShading: true, roughness: 1}), seedC0 = seedM.color.clone(), seedC1 = new THREE.Color('#8a7f6a');
  const seeds = [];
  for (const dx of [-1, 1]) { box(1.2, 0.3, GD - 0.8, 'bed', GX + dx * 1.0, 0.15, GZ, {r: 0.04, cast: false});
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(blob(0.22, 700 + k + dx * 9, 0.25, 1.4, 1, 1.3, 1, 0), seedM); m.position.set(GX + dx * 1.0, 0.5, GZ - 2.3 + k * 0.92); m.castShadow = true; scene.add(m); seeds.push(m); } }
  const icM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0, roughness: 0.5, depthWrite: false});
  const ice = []; { const r = rnd(77); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(blob(0.18 + r() * 0.1, 800 + i, 0.3, 1.4, 1.4, 0.35, 1), icM); m.position.set(GX + (r() - 0.5) * 3.2, 0.45 + r() * 0.3, GZ + (r() - 0.5) * 5); m.renderOrder = 6; scene.add(m); ice.push(m); } }

  // ── поле таких же теплиц справа (farm): упрощённые копии, вырастают по очереди
  const farm = [];
  { const fw = (x0, z0, len) => { const g = new THREE.Group(); g.position.set(x0, -0.1, z0); scene.add(g);
      const sh = new THREE.Shape(); sh.moveTo(XS, 0); for (let i = 40; i >= 0; i--) { const [x, y] = arc(i / 40); sh.lineTo(x, y); } sh.lineTo(RX + 0.1, RY + 0.22); sh.lineTo(4.75, WH); sh.lineTo(XO, 0); sh.closePath();
      const body = add(new THREE.ExtrudeGeometry(sh, {depth: len, bevelEnabled: false}), 'filmF', 0, 0, -len, {parent: g, mat: {rough: 0.35}});
      const wsh = new THREE.Shape(); wsh.moveTo(XN, 0); wsh.lineTo(XO, 0); wsh.lineTo(4.6, WH); wsh.lineTo(XN, WH); wsh.closePath();
      add(new THREE.ExtrudeGeometry(wsh, {depth: len + 0.4, bevelEnabled: false}), 'wallF', 0.12, 0.01, -len - 0.2, {parent: g});
      for (const z of [0.01, -len - 0.31]) add(new THREE.ExtrudeGeometry(sh, {depth: 0.3, bevelEnabled: false}), 'wallF', 0, 0, z, {parent: g});
      cyl(0.5, 0.5, len, 'straw', RX - 0.3, RY + 0.45, -len / 2, {parent: g, seg: 10, rot: [Math.PI / 2, 0, 0]});
      return g; };
    let i = 0; for (const z0 of [-2, -38, -74, -110]) for (const x0 of [16, 30, 44, 58, 72]) { const g = fw(x0, z0, 30); g.userData.i = i++; farm.push(g); } }

  // ── фон: ели в снегу, дом с дымом, облака
  { const r = rnd(9); for (let i = 0, n = 0; i < 400 && n < 40; i++) { const x = lerp(-90, 10, r()), z = lerp(-150, -18, r()); if (x > -22 && z > -40) continue; if (x > -20 && z > -60 && x < 12) continue; fir(x, S(x, z) - 0.05, z, 2.4 + r() * 1.6, true); n++; } }
  for (let i = 0; i < 8; i++) { const x = -40 - i * 7 + hash3(i, 1, 2) * 3, z = -6 - hash3(i, 2, 3) * 8; fir(x, S(x, z) - 0.05, z, 2.2 + hash3(i, 4, 5) * 1.5, true); }
  { const x = -32, z = -46, y = S(x, z); box(8, 4, 6, 'house', x, y + 2, z, {r: 0.05}); const sh = new THREE.Shape(); sh.moveTo(-4.6, 0); sh.lineTo(4.6, 0); sh.lineTo(0, 2.6); sh.closePath();
    add(new THREE.ExtrudeGeometry(sh, {depth: 6.8, bevelEnabled: false}), 'roofH', x, y + 4, z - 3.4, {}); add(new THREE.ExtrudeGeometry((() => { const s2 = new THREE.Shape(); s2.moveTo(-4.7, 0.15); s2.lineTo(4.7, 0.15); s2.lineTo(0, 2.85); s2.closePath(); return s2; })(), {depth: 6.0, bevelEnabled: false}), 'snow', x, y + 4.12, z - 3.0, {cast: false});
    for (const dx of [-2.2, 2.2]) box(1.4, 1.2, 0.1, 'glass', x + dx, y + 2.2, z + 3.06, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}}); box(0.8, 1.6, 0.8, 'brick', x + 2.4, y + 6.4, z, {r: 0.03}); }
  const hsmoke = smoke(-29.6, S(-32, -46) + 7.4, -46, 6, 1.6);
  const clouds = [cloud(sky, -70, 60, -230, 8, 51), cloud(sky, 30, 70, -250, 10, 52), cloud(sky, 110, 55, -220, 7, 53)];

  // ── стрелки (в плоскости чуть перед срезом z=+0.15)
  const aMat = (c) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.95, depthWrite: false, side: DS});
  const mkArrow = (a, b, col, w, face = [0, 0, 1]) => { const m = new THREE.Mesh(arrowGeo(1, 1), aMat(col)); m.renderOrder = 10; m.userData.noLine = true; scene.add(m); const Ln = orientArrow(m, a, b, face); m.geometry.dispose(); m.geometry = arrowGeo(Ln, w); m.visible = false; return m; };
  const Z = 0.2;
  const sunA = [mkArrow([-13, 10.5, Z], [-2.6, arc(0.6)[1] - 0.6, Z], '#f2b23a', 0.55), mkArrow([-12, 8, Z], [3.3, 1.2, Z], '#f2b23a', 0.55), mkArrow([-12.5, 6.2, Z], [-0.5, -0.6, Z], '#f2b23a', 0.55)];
  const heatA = [mkArrow([3.3, 1.6, Z], [0.9, 1.4, Z], '#ec6a2c', 0.45), mkArrow([3.3, 0.4, Z], [1.0, 0.1, Z], '#ec6a2c', 0.45), mkArrow([3.3, 2.3, Z], [0.4, 2.6, Z], '#ec6a2c', 0.45)];
  const gndA = [mkArrow([-2.6, -2.6, Z], [-2.6, -0.95, Z], '#ec6a2c', 0.45), mkArrow([-0.4, -2.8, Z], [-0.4, -0.95, Z], '#ec6a2c', 0.45), mkArrow([1.8, -2.6, Z], [1.8, -0.95, Z], '#ec6a2c', 0.45)];
  const coldA = [mkArrow([-8.8, 5.6, Z], [-5.6, 3.6, Z], '#4f8fe8', 0.5), mkArrow([-9.2, 2.2, Z], [-6.0, 1.4, Z], '#4f8fe8', 0.5), mkArrow([-6.2, 7.6, Z], [-2.6, 4.4, Z], '#4f8fe8', 0.5)];
  const lossA = [mkArrow([GX - 0.8, 1.6, GZ], [GX - 1.6, 5.5, GZ], '#ec6a2c', 0.5, [0.3, 0, 1]), mkArrow([GX + 0.8, 1.6, GZ], [GX + 1.6, 5.5, GZ], '#ec6a2c', 0.5, [0.3, 0, 1]), mkArrow([GX, 1.3, GZ + 2], [GX, 1.8, GZ + 5.5], '#ec6a2c', 0.5, [1, 0, 0.3])];
  const showArr = (Ls, v, stagger = 0.3) => Ls.forEach((m, i) => { const k = sm(v * (1 + stagger * Ls.length) - i * stagger); m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); });

  const floorM = M('bed'), floorC0 = floorM.color.clone(), floorHot = new THREE.Color('#9a5a34');
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.15 * i); });
    hsmoke(t, 1);
    // одеяло: раскрыто до s = mat; рулон стоит на краю
    const mt = cl(q.mat ?? 0), k = Math.round(mt * NA);
    blanket.geometry.setDrawRange(0, k * NZ * 6); blanket.visible = k > 0;
    { const s = mt * 0.985, [x, y] = arc(s), n = arcN(s), rr = lerp(0.6, 0.28, mt); roll.position.set(x + n[0] * (0.2 + rr), y + n[1] * (0.2 + rr), 0); roll.scale.set(rr, rr, 1); }
    // стена и пол прогреты
    const wm = cl(q.warm ?? 0); wallMs.forEach((m, i) => m.color.copy(wallC0[i]).lerp(hotC, wm * 0.55)); floorM.color.copy(floorC0).lerp(floorHot, wm * 0.5);
    // стеклянная теплица замерзает
    const fr = sm(q.frost ?? 0); seedM.color.copy(seedC0).lerp(seedC1, fr); seeds.forEach((m) => { m.scale.set(1, Math.max(0.05, 1 - 0.55 * fr), 1); m.position.y = 0.5 - 0.12 * fr; });
    glassM.opacity = 0.2 + 0.35 * fr; glassM.color.copy(frostC0).lerp(frostC1, fr); icM.opacity = 0.85 * fr; ice.forEach((m) => (m.visible = fr > 0.02));
    showArr(sunA, cl(q.sun ?? 0)); showArr(heatA, cl(q.heat ?? 0)); showArr(gndA, cl(q.gnd ?? 0)); showArr(coldA, cl(q.cold ?? 0)); showArr(lossA, cl(q.loss ?? 0));
    // поле теплиц: по очереди поднимаются из снега
    const fm = cl(q.farm ?? 1); farm.forEach((g) => { const v = sm(fm * 2.2 - g.userData.i / farm.length * 1.2); g.visible = v > 0.01; g.scale.set(1, Math.max(0.01, v), 1); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
