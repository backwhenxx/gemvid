// @ts-nocheck
// Мир «Топ-5 самых больших пустынь» (18.12, «Энциклопедия!»), каркас veter. Океан с «материками», 1 ед. ≈ 1 м (условно):
// Сахара (0,0) — жёлтые дюны, пальмы, пыль летит через океан к зелёной Амазонии (AMX,AMZ);
// Аравия (RX,RZ) — высокие оранжевые дюны + рейка 250 м; Австралия (UX,UZ) — красная равнина, спинифекс, Улуру, зерно «ржавеет»;
// Арктика (CX,CZ) — ледяной щит, тундра, льдины, осадкомер; Антарктида (NX,NZ) — ледяной щит с бурой Сухой долиной и хижиной.
// q: t, dust (0..1 пыль летит), rust (0..1 зерно краснеет), ruler (0..1 рейка растёт), gauge (0..1 осадкомер), blow (0..1 снег сдуло), wind (0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 3;
export const SKYFOLLOW = true;
const RX = -200, RZ = 150, UX = 200, UZ = 150, CX = -210, CZ = -190, NX = 170, NZ = -230, AMX = 310, AMZ = -20;
const isl = (x, z, cx, cz, r, h, e = 0.2) => h * sm((r - Math.hypot(x - cx, z - cz)) / (r * e));
const ridge = (x, z, f, w) => { const s = Math.abs(Math.sin((x + w * Math.sin(z * 0.035)) * f)); return Math.pow(1 - s, 1.6); };
const inValley = (x, z) => sm((24 - Math.abs(z - NZ - 0.12 * (x - NX))) / 12) * sm((x - NX + 50) / 20);
export function S(x, z) {
  const n = vnoise(x * 0.02, 1, z * 0.02), n2 = vnoise(x * 0.07, 2, z * 0.07);
  let h = -9 + 2 * n;
  { const m = sm((112 - Math.hypot(x, z)) / 22); h = Math.max(h, m * (2 + 9 * ridge(x, z, 0.06, 18) * (0.7 + 0.5 * n2)) - 0.6); }
  { const m = sm((92 - Math.hypot(x - RX, z - RZ)) / 22); h = Math.max(h, m * (3 + 17 * Math.pow(ridge(x - RX, z - RZ, 0.04, 24), 0.7) * (0.75 + 0.4 * n2)) - 0.6); }
  h = Math.max(h, isl(x, z, UX, UZ, 100, 2.4 + 0.6 * n2, 0.22) - 0.6);
  h = Math.max(h, isl(x, z, AMX, AMZ, 80, 4 + 1.2 * n2, 0.25) - 0.6);
  h = Math.max(h, isl(x, z, CX, CZ, 95, 2.5, 0.08) - 0.6 + isl(x, z, CX - 10, CZ - 10, 78, 7 + 5 * n2, 0.25));
  { const ice = isl(x, z, NX, NZ, 140, 22 + 3 * n2, 0.1) - 0.6; const v = inValley(x, z); h = Math.max(h, lerp(ice, 4.5 + 1.2 * n2, v * sm((ice - 3) / 6))); }
  return h;
}
const UL = [UX + 10, UZ - 20];
export const T = {
  dune: [0, 11, 0], palm: [-38, 6, 30], dust: [120, 55, -10], amazon: [AMX - 30, 14, AMZ + 20],
  rdune: [RX, 26, RZ], ruler: [RX + 34, 30, RZ + 22], rsand: [RX - 10, 22, RZ + 10],
  uluru: [UL[0], 16, UL[1]], grain: [UX - 26, 3.6, UZ + 46], ured: [UX - 40, 3, UZ + 20],
  arctic: [CX, 14, CZ], floe: [CX + 60, 1, CZ + 95], gauge: [CX + 24, 0, CZ + 50],
  ant: [NX - 40, 24, NZ - 40], valley: [NX + 30, 6, NZ + 0.12 * 30], hut: [NX - 34, 0, NZ + 40],
};
T.gauge[1] = S(CX + 24, CZ + 50) + 5; T.ring = [CX + 25.3, S(CX + 24, CZ + 50) + 6.6, CZ + 50]; T.hut[1] = S(NX - 34, NZ + 40) + 5;
export const ORBITS = {
  hook: {c: [0, 9, 0], r: [34, 26], h: [-1, 4], a: [-55, 40], fov: 44},
  mid: {c: [CX, 8, CZ], r: [150, 130], h: [60, 45], a: [-40, 45], fov: 44},
  fin: {c: [0, 9, 0], r: [26, 34], h: [4, -1], a: [40, -55], fov: 44},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const oStart = (o) => { const a = o.a[0] * Math.PI / 180; return {pos: [o.c[0] + o.r[0] * Math.sin(a), o.c[1] + o.h[0], o.c[2] + o.r[0] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const GP = [CX + 24, S(CX + 24, CZ + 50) + 3.5, CZ + 50];
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midStart: oStart(ORBITS.mid), midEnd: oEnd(ORBITS.mid), finStart: oStart(ORBITS.fin),
  wideA: {pos: [-30, 50, 150], look: [30, 0, -100], fov: 46},
  wideA2: {pos: [-40, 60, 140], look: [60, 0, -120], fov: 46},
  wideA3: {pos: [-20, 55, 110], look: [90, 0, -150], fov: 46},
  wideB: {pos: [-60, 90, 190], look: [-120, 5, 60], fov: 46},
  r5a: {pos: [RX + 110, 55, RZ + 100], look: [RX, 12, RZ], fov: 44},
  r5b: {pos: [RX + 70, 34, RZ + 72], look: [RX + 5, 14, RZ], fov: 42},
  r5c: {pos: [RX + 62, 28, RZ + 60], look: [RX + 26, 16, RZ + 16], fov: 42},
  u4a: {pos: [UX - 110, 45, UZ + 110], look: [UX, 6, UZ], fov: 44},
  u4b: {pos: [UX - 60, 14, UZ + 80], look: [UL[0] - 10, 8, UL[1]], fov: 42},
  u4c: {pos: [UX - 35, 6.5, UZ + 57], look: [UX - 25, 3, UZ + 44], fov: 40},
  s3a: {pos: [-80, 36, 110], look: [0, 6, 0], fov: 44},
  s3b: {pos: [-30, 22, 70], look: [20, 8, -10], fov: 42},
  s3c: {pos: [40, 60, 120], look: [190, 25, -20], fov: 50},
  c2a: {pos: [GP[0] + 45, GP[1] + 18, GP[2] + 45], look: GP, fov: 42},
  c2b: {pos: [GP[0] + 16, GP[1] + 5, GP[2] + 16], look: GP, fov: 40},
  c2c: {pos: [GP[0] + 11, GP[1] + 4, GP[2] + 11], look: [GP[0], GP[1] + 1.6, GP[2]], fov: 40},
  n1a: {pos: [NX - 120, 110, NZ + 170], look: [NX + 40, 4, NZ], fov: 46},
  n1b: {pos: [NX - 20, 75, NZ + 90], look: [NX + 50, 4, NZ + 6], fov: 44},
  n1c: {pos: [NX + 20, 34, NZ + 38], look: [NX + 80, 4, NZ + 10], fov: 42},
  n1d: {pos: [NX + 30, 15, NZ + 32], look: [NX + 90, 5, NZ + 12], fov: 42},
  n1e: {pos: [NX + 27, 17.5, NZ + 34], look: [NX + 90, 5, NZ + 12], fov: 44},
  q: {pos: [NX - 60, 140, NZ + 170], look: [NX + 40, 4, NZ], fov: 46},
  cover: {pos: [-24, 8, 34], look: [0, 9, 0], fov: 44},
  dbg: {pos: [0, 330, 160], look: [0, 0, -60], fov: 80},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 280; scene.fog.far = 700; }
  const K = makeKit(scene, {sea: '#3f86b4', red: '#c0583a', redD: '#9c4430', spin: '#b7a24e', palm: '#8a6a4a', frond: '#4e9a4a', frond2: '#6fb35a',
    sandD: '#c99a52', ruleR: '#d0322c', ruleW: '#f3f1ea', hutW: '#8a6444', hutR: '#5e4a3c', mast: '#e8e6e0', iceA: '#eef4f8', iceB: '#bcd9ea',
    rockD: '#5a4f46', glass: '#dfeef6', water: '#3d8fd0', ring: '#d0322c', jungle: '#3f7a3e', jungle2: '#5c9a48', dust: '#e4c48e', gbase: '#4c4f58', grain: '#e9e2cf'});
  const {add, box, cyl, blob, M} = K;

  // ── рельеф: цвет по зонам
  { const X0 = -420, X1 = 420, Z0 = 290, Z1 = -420, s = 4, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const sandA = new THREE.Color('#e8c87e'), sandB = new THREE.Color('#d9ac62'), orA = new THREE.Color('#e3a256'), orB = new THREE.Color('#c97f3e'),
      red = new THREE.Color('#c0583a'), red2 = new THREE.Color('#d2744a'), beach = new THREE.Color('#e8d6a2'), deep = new THREE.Color('#2e5a74'),
      snow = new THREE.Color('#f2f5f8'), ice = new THREE.Color('#bcd9ea'), tundra = new THREE.Color('#8a8a6c'), brown = new THREE.Color('#7a6450'), brown2 = new THREE.Color('#5e4c3e'),
      green = new THREE.Color('#3f7a3e'), green2 = new THREE.Color('#5c9a48');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z); P.push(x, y, z);
      const n = vnoise(x * 0.05, 3, z * 0.05);
      if (y < -1.5) c.copy(deep);
      else if (Math.hypot(x, z) < 130) c.copy(y < 0.8 ? beach : sandA).lerp(sandB, y < 0.8 ? 0 : 0.6 * (1 - ridge(x, z, 0.06, 18)) * n);
      else if (Math.hypot(x - RX, z - RZ) < 120) c.copy(y < 0.8 ? beach : orA).lerp(orB, y < 0.8 ? 0 : 0.7 * (1 - ridge(x - RX, z - RZ, 0.045, 24)));
      else if (Math.hypot(x - UX, z - UZ) < 125) c.copy(y < 0.8 ? beach : red).lerp(red2, y < 0.8 ? 0 : n);
      else if (Math.hypot(x - AMX, z - AMZ) < 105) c.copy(y < 0.8 ? beach : green).lerp(green2, sm((n - 0.35) / 0.3));
      else if (Math.hypot(x - CX, z - CZ) < 120) c.copy(y < 2.6 ? tundra : snow).lerp(ice, y < 2.6 ? 0 : 0.5 * sm((n - 0.5) / 0.2)).lerp(new THREE.Color('#6e6a60'), y < 2.6 ? 0.4 * sm((n - 0.5) / 0.2) : 0);
      else if (Math.hypot(x - NX, z - NZ) < 170) { const v = inValley(x, z); c.copy(y > 8 ? snow : ice).lerp(ice, y > 8 ? 0.4 * sm((n - 0.5) / 0.2) : 0).lerp(new THREE.Color('#6b5e55'), sm((v - 0.12) / 0.2) * (y < 18 ? 1 : 0)).lerp(brown, sm((v - 0.55) / 0.2)).lerp(brown2, sm((v - 0.4) / 0.3) * sm((n - 0.5) / 0.2)); }
      else c.copy(beach);
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc2 = a + nx + 1, d = cc2 + 1; I.push(a, cc2, b, b, cc2, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), M('sea', {rough: 0.3})); w.rotation.x = -Math.PI / 2; w.position.set(0, 0, -120); w.receiveShadow = true; scene.add(w); }

  // ── САХАРА: пальмы оазиса, камни
  const palms = []; { const rr = rnd(61); for (let i = 0; i < 9; i++) { const a = rr() * Math.PI * 2, r = 4 + rr() * 12, x = -40 + Math.cos(a) * r, z = 32 + Math.sin(a) * r;
      const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.2, z); scene.add(g); const h = 7 + rr() * 4, b = new THREE.Group(); g.add(b);
      K.tube([[0, 0, 0], [0.4, h * 0.5, 0], [1.0, h, 0]], 0.28, 'palm', {parent: b, n: 8, rs: 6});
      const top = new THREE.Group(); top.position.set(1.0, h, 0); b.add(top); b.rotation.y = rr() * 6;
      for (let k = 0; k < 7; k++) { const f = add(blob(1, 70 + k, 0.15, 1, 2.2, 0.18, 0.7, 0), k % 2 ? 'frond' : 'frond2', 0, 0, 0, {parent: new THREE.Group()}); const fg = f.parent; fg.rotation.y = k / 7 * Math.PI * 2; fg.rotation.z = -0.35; f.position.x = 1.8; top.add(fg); }
      palms.push({b, ph: rr() * 6}); } }
  for (const [x, z, r] of [[60, 50, 4], [-70, -50, 5], [30, -80, 3], [-90, 10, 3.5]]) add(blob(r, x, 0.3, 1.4, 1.3, 0.6, 1, 1), 'sandD', x, S(x, z) + r * 0.15, z);

  // пыль: облачка по дуге Сахара → Амазония
  const dust = []; { const rr = rnd(91); const p0 = new THREE.Vector3(40, 14, -10), p1 = new THREE.Vector3(AMX - 40, 22, AMZ + 10);
    const dm = M('dust', {smooth: true}); dm.transparent = true; dm.opacity = 0.75; dm.depthWrite = false;
    for (let i = 0; i < 46; i++) { const u = i / 46, p = p0.clone().lerp(p1, u); p.y += Math.sin(u * Math.PI) * 45 + (rr() - 0.5) * 8; p.z += (rr() - 0.5) * 30;
      const m = add(blob(6 + rr() * 6, 300 + i, 0.2, 1.3, 1.5, 0.7, 1.1, 1), 'dust', p.x, p.y, p.z, {cast: false, recv: false, material: dm}); m.renderOrder = 6; m.userData = {u, p, ph: rr() * 6}; dust.push(m); } }
  // Амазония: лес
  { const rr = rnd(44); const g = blob(2.4, 9, 0.3, 1.5, 1.2, 0.9, 1.1, 0); const n = 420, im = new THREE.InstancedMesh(g, M('jungle'), n), im2 = new THREE.InstancedMesh(g, M('jungle2'), n); const o = new THREE.Object3D(); let k = 0, k2 = 0;
    for (let i = 0; i < n * 2; i++) { const a2 = rr() * Math.PI * 2, r = rr() * 78, x = AMX + Math.cos(a2) * r, z = AMZ + Math.sin(a2) * r; if (S(x, z) < 1) continue; o.position.set(x, S(x, z) + 1, z); o.scale.setScalar(0.8 + rr() * 1.1); o.rotation.y = rr() * 3; o.updateMatrix();
      if (i % 2) { if (k < n) im.setMatrixAt(k++, o.matrix); } else if (k2 < n) im2.setMatrixAt(k2++, o.matrix); }
    im.count = k; im2.count = k2; im.castShadow = im2.castShadow = true; scene.add(im, im2); }

  // ── АРАВИЯ: рейка 250 м (красно-белая), камни
  const ruler = new THREE.Group(); { const x = RX + 34, z = RZ + 22; ruler.position.set(x, S(x, z), z); scene.add(ruler);
    for (let i = 0; i < 10; i++) box(1.4, 2.8, 1.4, i % 2 ? 'ruleW' : 'ruleR', 0, 1.4 + i * 2.8, 0, {parent: ruler, r: 0.02}); }

  // ── АВСТРАЛИЯ: Улуру, спинифекс, «зерно»
  { const m = add(blob(1, 777, 0.18, 1.2, 1, 1, 1, 1), 'red', UL[0], S(UL[0], UL[1]) + 2, UL[1], {mat: {smooth: false}}); m.scale.set(46, 15, 22); m.rotation.y = 0.4; }
  { const rr = rnd(31); const g = blob(0.5, 4, 0.3, 1.6, 1.2, 0.6, 1.2, 0); const n = 420, im = new THREE.InstancedMesh(g, M('spin'), n); const o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const a = rr() * Math.PI * 2, r = 10 + rr() * 88, x = UX + Math.cos(a) * r, z = UZ + Math.sin(a) * r; if (Math.hypot(x - UL[0], z - UL[1]) < 30 || Math.hypot(x - UX + 26, z - UZ - 46) < 4) continue; o.position.set(x, S(x, z) + 0.2, z); o.scale.setScalar(0.6 + rr()); o.rotation.y = rr() * 3; o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
    im.count = k; im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  const grainM = M('grain', {smooth: true}); const grainCol = new THREE.Color('#e9e2cf'), rustCol = new THREE.Color('#b8442a');
  { const x = UX - 26, z = UZ + 46; const g = add(blob(1.6, 515, 0.12, 1.3, 1.1, 0.9, 1, 1), 'grain', x, S(x, z) + 1.4, z, {material: grainM}); g.rotation.set(0.3, 0.8, 0.2);
    for (const [dx, dz, r] of [[2.6, -1, 0.5], [-2.4, 0.8, 0.6], [1.2, 2, 0.4], [-1, -2.2, 0.45]]) add(blob(r, 520 + dx * 10, 0.15, 1.3, 1.1, 0.9, 1, 1), 'red', x + dx, S(x + dx, z + dz) + r * 0.6, z + dz); }

  // ── АРКТИКА: льдины, осадкомер
  const floes = []; { const rr = rnd(23); for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, r = 105 + rr() * 50, x = CX + Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (S(x, z) > -2) continue;
      const m = add(blob(5 + rr() * 7, 600 + i, 0.15, 1.3, 1, 0.12, 1, 0), i % 3 ? 'iceA' : 'iceB', x, 0.35, z, {mat: {smooth: false}}); m.userData = {x0: x, z0: z, ph: rr() * 6}; floes.push(m); } }
  const peak = (x, z, r, h, seed) => { const y = S(x, z) - 1; const c = add(new THREE.ConeGeometry(r, h, 5, 1), 'rockD', x, y + h / 2, z, {rot: [0, seed, 0]});
    add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 5, 1), 'iceA', x, y + h * 0.79 + 0.05, z, {rot: [0, seed, 0], cast: false}); return c; };
  for (const [dx, dz, r, h] of [[-35, -25, 16, 26], [-12, -45, 12, 19], [-55, 5, 11, 16], [5, -15, 9, 13]]) peak(CX + dx, CZ + dz, r, h, dx * 0.1);
  for (const [dx, dz, r, h] of [[-50, -70, 14, 22], [-70, -40, 12, 18], [-20, -85, 11, 17], [60, 55, 10, 15], [20, 60, 9, 14]]) peak(NX + dx, NZ + dz, r, h, dx * 0.07);
  const gaugeFill = new THREE.Group(); { const x = CX + 24, z = CZ + 50, y0 = S(x, z);
    box(4, 0.6, 4, 'gbase', x, y0 + 0.3, z, {r: 0.05});
    const gl = add(new THREE.CylinderGeometry(1.3, 1.3, 7, 20, 1, true), 'glass', x, y0 + 4.1, z, {cast: false, mat: {side: THREE.DoubleSide}}); gl.material.transparent = true; gl.material.opacity = 0.35; gl.material.depthWrite = false; gl.renderOrder = 7;
    add(new THREE.TorusGeometry(1.33, 0.09, 6, 24), 'ring', x, y0 + 0.6 + 6, z, {rot: [Math.PI / 2, 0, 0], cast: false});
    for (let i = 1; i <= 5; i++) box(0.5, 0.06, 0.06, 'gbase', x + 1.33, y0 + 0.6 + i * 1.2, z, {r: 0.01, cast: false});
    gaugeFill.position.set(x, y0 + 0.65, z); scene.add(gaugeFill); cyl(1.15, 1.15, 1, 'water', 0, 0.5, 0, {parent: gaugeFill, seg: 20, cast: false}); }

  // ── АНТАРКТИДА: хижина, снежные пятна в долине (сдувает), камни
  { const x = NX - 34, z = NZ + 40; const hg = new THREE.Group(); hg.position.set(x, S(x, z) + 0.02, z); hg.rotation.y = 0.3; scene.add(hg);
    box(8, 2.6, 7, 'hutW', 0, 1.3, 0, {parent: hg, r: 0.05}); add(new THREE.ConeGeometry(6.2, 3.2, 4, 1), 'hutR', 0, 4.2, 0, {parent: hg, rot: [0, Math.PI / 4, 0]});
    box(0.9, 1.6, 0.1, 'rockD', 1.5, 0.85, 3.55, {parent: hg, r: 0.02, cast: false}); cyl(0.05, 0.05, 6, 'mast', 4.8, 3, -3, {parent: hg, seg: 5}); }
  const patches = []; { const rr = rnd(57); for (let i = 0; i < 34; i++) { const x = NX - 30 + rr() * 150, z = NZ + 0.12 * (x - NX) + (rr() - 0.5) * 36; if (inValley(x, z) < 0.8) continue;
      const m = add(blob(2 + rr() * 3, 700 + i, 0.2, 1.3, 1.4, 0.25, 1, 0), 'iceA', x, S(x, z) + 0.15, z, {cast: false}); m.userData = {s: m.scale.clone(), x0: x, k: rr()}; patches.push(m); }
    for (let i = 0; i < 8; i++) { const x = NX - 20 + rr() * 140, z = NZ + 0.12 * (x - NX) + (rr() - 0.5) * 30; if (inValley(x, z) < 0.8) continue; add(blob(0.8 + rr() * 1.2, 760 + i, 0.3, 1.4, 1.2, 0.6, 1, 1), 'rockD', x, S(x, z) + 0.2, z); } }

  // облака
  { const rr = rnd(8); for (let i = 0; i < 12; i++) K.cloud(scene, lerp(-420, 420, rr()), 120 + rr() * 60, lerp(-560, -250, rr()), 9 + rr() * 6, 30 + i); }

  // ── полосы ветра: песок (Сахара, Аравия), снег (Антарктида — вдоль долины)
  const streakG = new THREE.BoxGeometry(1, 1, 1);
  const fields = []; { const rr = rnd(77);
    const mk = (c, o) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, fog: true});
    const sandM = mk('#f6e2b0', 0.6), oM = mk('#f3cf98', 0.6), snowM = mk('#ffffff', 0.7);
    const F = (cx, cy, cz, w, h, d, th, n, v, mt) => { const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(streakG, mt); m.renderOrder = 8; m.userData = {noLine: true}; scene.add(m);
        L.push({m, u0: rr(), y: cy + rr() * h, z: cz + (rr() - 0.5) * d, len: (0.5 + rr() * 0.6), s: 0.7 + rr() * 0.6}); } fields.push({cx, w, th, L, v, ant: mt === snowM}); };
    F(0, 6, 0, 110, 9, 70, 0.3, 60, 26, sandM);
    F(RX, 16, RZ, 120, 18, 80, 0.4, 60, 30, oM);
    F(NX + 40, 5.5, NZ + 4, 170, 7, 36, 0.35, 70, 40, snowM); }

  const animate = (q) => {
    const t = q.t ?? 0, wind = q.wind ?? 1;
    palms.forEach((p) => { p.b.rotation.z = -0.06 - 0.04 * Math.sin(t * 1.6 + p.ph); });
    { const d = q.dust ?? 0; for (const m of dust) { const u = m.userData.u, v = sm((d - u * 0.9) / 0.1); m.visible = v > 0.01; m.scale.setScalar(0.3 + 0.7 * v);
        m.position.set(m.userData.p.x + 3 * Math.sin(t * 0.5 + m.userData.ph), m.userData.p.y + 1.5 * Math.sin(t * 0.7 + m.userData.ph), m.userData.p.z); } }
    ruler.scale.y = Math.max(0.001, sm(q.ruler ?? 0)); ruler.visible = (q.ruler ?? 0) > 0.005;
    grainM.color.copy(grainCol).lerp(rustCol, sm(q.rust ?? 0));
    gaugeFill.scale.y = 0.02 + 4.6 * sm(q.gauge ?? 0);
    floes.forEach((m) => { m.position.x = m.userData.x0 + 4 * Math.sin(t * 0.15 + m.userData.ph); m.position.z = m.userData.z0 + 3 * Math.cos(t * 0.12 + m.userData.ph); m.rotation.y = 0.1 * t + m.userData.ph; });
    { const b = q.blow ?? 0; patches.forEach((m) => { const v = 1 - sm((b - m.userData.k * 0.6) / 0.4); m.scale.copy(m.userData.s).multiplyScalar(Math.max(0.001, v)); m.visible = v > 0.01; }); }
    for (const f of fields) { const ww = f.ant ? Math.max(wind, q.blow ?? 0) : wind; for (const s of f.L) { const u = ((s.u0 + t * f.v * s.s / f.w) % 1 + 1) % 1, x = f.cx - f.w / 2 + u * f.w, e = Math.sin(Math.PI * u);
      const L = 6 + 10 * s.len * ww; const z = f.ant ? s.z + 0.12 * (x - NX) : s.z; const y = f.ant ? S(x, z) + 1 + (s.y - f.L[0].y * 0) * 0.4 : s.y;
      s.m.position.set(x, f.ant ? y : s.y + Math.max(0, S(x, z) - 2), z); s.m.scale.set(Math.max(0.01, L * e * ww), f.th, f.th); s.m.visible = ww * e > 0.03; } }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
