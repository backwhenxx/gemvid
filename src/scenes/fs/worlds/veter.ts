// @ts-nocheck
// Мир «Топ-5 рекордов ветра» (18.12, «Разберём!»), каркас molnii. Океан с островами, 1 ед. ≈ 1 м:
// Барроу (0,0) — красный плоский остров, метеомачта с анемометром, качалки, дорога с болидом;
// Антарктида (AX,AZ) — ледяной остров с хижиной и сугробом; гора Вашингтон (MX,MZ) — станция на вершине с цепями;
// Гуам (GX,GZ) — пальмы и анемометр, чашки улетают; ураган (HX,HZ) — спираль облаков над морем.
// q: t, carX (болид по x), drift (0..1 сугроб), hur (0..1 ураган растёт), chain (0..1 цепи), rime (0..1 изморозь),
//    brk (0..1 чашки улетают), wind (0..1 полосы ветра), bend (0..1 пальмы гнутся)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 3;
const AX = -210, AZ = 150, MX = -230, MZ = -230, GX = 230, GZ = -90, HX = 110, HY = 34, HZ = -440;
const MH = 105, MR = 135, PLAT = 86; // гора: высота, радиус, плато вершины
const isl = (x, z, cx, cz, r, h, e = 0.2) => h * sm((r - Math.hypot(x - cx, z - cz)) / (r * e));
export function S(x, z) {
  const n = vnoise(x * 0.02, 1, z * 0.02), n2 = vnoise(x * 0.07, 2, z * 0.07);
  let h = -9 + 2 * n;
  h = Math.max(h, isl(x, z, 0, 0, 105, 2.2 + 0.5 * n2, 0.25) - 0.6);
  h = Math.max(h, isl(x, z, GX, GZ, 70, 5 + 0.8 * n, 0.3) - 0.6);
  h = Math.max(h, isl(x, z, AX, AZ, 85, 11 + 1.5 * n2, 0.08) - 0.6);
  { const d = Math.hypot(x - MX, z - MZ) / MR; if (d < 1.15) h = Math.max(h, Math.min(PLAT, MH * Math.pow(Math.max(0, 1 - d), 1.35) * (0.85 + 0.3 * n2)) - 4 * sm((d - 0.85) / 0.3)); }
  return h;
}
const MTOP = S(MX, MZ);
export const T = {
  mast: [0, 14, 0], cups: [0, 15.5, 0], car: [0, 1.5, 24], island: [-30, 4, -40], jack: [34, 5, -26],
  hut: [AX, 13.5, AZ + 6], ice: [AX + 40, 8, AZ + 70], snowS: [AX - 10, 16, AZ + 20],
  hur: [HX, HY + 20, HZ], eye: [HX, HY + 6, HZ],
  station: [MX - 2, MTOP + 2, MZ + 1], chain: [MX - 1, MTOP + 3.4, MZ + 2], mtop: [MX + 4.3, MTOP + 12, MZ - 3.5], mount: [MX + 40, 50, MZ + 50],
  guam: [GX, 6, GZ + 20], gmast: [GX, 13, GZ], palm: [GX - 22, 12, GZ + 10],
};
export const ORBITS = {
  hook: {c: [0, 10, 0], r: [34, 26], h: [-2, 3], a: [-55, 35], fov: 44},
  mid: {c: [HX, HY, HZ], r: [190, 175], h: [250, 230], a: [-30, 45], fov: 44},
  fin: {c: [0, 10, 0], r: [26, 34], h: [3, -2], a: [35, -55], fov: 44},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const oStart = (o) => { const a = o.a[0] * Math.PI / 180; return {pos: [o.c[0] + o.r[0] * Math.sin(a), o.c[1] + o.h[0], o.c[2] + o.r[0] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const cc = (x) => ({pos: [x - 9, 3.6, 30], look: [x + 3, 2.6, 22], fov: 42}); // камера у болида
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid), midStart: oStart(ORBITS.mid), finStart: oStart(ORBITS.fin),
  c0: cc(-40), c1: cc(10),
  wideA: {pos: [-30, 26, 80], look: [10, 4, -10], fov: 44},
  wideB: {pos: [-60, 40, 110], look: [-40, 6, 0], fov: 44},
  a5a: {pos: [AX + 60, 32, AZ + 78], look: [AX, 12, AZ], fov: 42},
  a5b: {pos: [AX + 20, 16, AZ + 28], look: [AX - 2, 13, AZ], fov: 42},
  h4a: {pos: [HX + 60, 160, HZ + 330], look: [HX, HY, HZ], fov: 44},
  h4b: {pos: [HX - 40, 230, HZ + 220], look: [HX, HY, HZ], fov: 44},
  m3a: {pos: [MX + 110, MTOP - 30, MZ + 150], look: [MX, MTOP - 12, MZ], fov: 44},
  m3b: {pos: [MX + 34, MTOP + 4, MZ + 40], look: [MX, MTOP + 3, MZ], fov: 42},
  m3c: {pos: [MX + 26, MTOP + 7, MZ + 26], look: [MX - 1, MTOP + 5, MZ], fov: 42},
  m3d: {pos: [MX + 22, MTOP + 13, MZ + 16], look: [MX + 4, MTOP + 10, MZ - 3], fov: 42},
  b1c: {pos: [-30, 9, 50], look: [4, 7, 2], fov: 42},
  g2a: {pos: [GX - 40, 18, GZ + 95], look: [GX, 8, GZ], fov: 44},
  g2b: {pos: [GX - 22, 14, GZ + 34], look: [GX + 2, 11, GZ], fov: 42},
  g2c: {pos: [GX - 13, 13, GZ + 22], look: [GX + 6, 13, GZ], fov: 42},
  b1a: {pos: [-60, 30, 90], look: [0, 6, 0], fov: 44},
  b1b: {pos: [-26, 10, 46], look: [2, 8, 0], fov: 42},
  q: {pos: [30, 22, 70], look: [-10, 10, -30], fov: 44},
  cover: {pos: [-24, 5, 30], look: [0, 10, 0], fov: 44},
  dbg: {pos: [0, 420, 260], look: [0, 0, -120], fov: 60},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 280; scene.fog.far = 700; }
  const K = makeKit(scene, {sea: '#3f86b4', red: '#c0583a', redD: '#a24a30', spin: '#b7a24e', asph: '#4c4f58', line: '#f2efe6',
    mast: '#e8e6e0', cup: '#f2f2ee', vane: '#d24a3a', hutW: '#8a6444', hutR: '#5e4a3c', iceA: '#eef4f8', iceB: '#bcd9ea', rockD: '#4f4b48',
    jack: '#d7a93a', jackD: '#3b3d42', f1: '#d0322c', f1D: '#2a2b30', f1W: '#f3f1ea', st: '#8c8f94', chain: '#2e2f33', palm: '#8a6a4a', frond: '#4e9a4a', frond2: '#6fb35a',
    gbld: '#efe9dc', hurA: '#fbf8f2', hurB: '#dfe4ea', foam: '#f6fafc', mrock: '#7d7a76', msnow: '#f4f6f8'});
  const {add, box, cyl, blob, M} = K;

  // ── рельеф: острова цветом вершин, дно под морем
  { const X0 = -470, X1 = 470, Z0 = 320, Z1 = -640, s = 6, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const red = new THREE.Color('#c0583a'), red2 = new THREE.Color('#d2744a'), green = new THREE.Color('#5f9a4a'), sand = new THREE.Color('#e8d6a2'),
      snow = new THREE.Color('#f2f5f8'), ice = new THREE.Color('#bcd9ea'), rock = new THREE.Color('#7d7a76'), grass = new THREE.Color('#8a9a5a'), deep = new THREE.Color('#2e5a74');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z); P.push(x, y, z);
      const n = vnoise(x * 0.05, 3, z * 0.05);
      if (y < -1.5) c.copy(deep);
      else if (y < 0.8) c.copy(sand);
      else if (Math.hypot(x - AX, z - AZ) < 110) c.copy(y > 6 ? snow : ice).lerp(ice, y > 6 ? 0.55 * sm((n - 0.45) / 0.2) : 0);
      else if (Math.hypot(x - MX, z - MZ) < MR * 1.2) { c.copy(grass).lerp(rock, sm((y - 20) / 30)).lerp(new THREE.Color('#f4f6f8'), sm((y - 70) / 14) * (0.6 + 0.4 * n)); }
      else if (Math.hypot(x - GX, z - GZ) < 90) c.copy(green).lerp(new THREE.Color('#9cc46a'), sm((n - 0.3) / 0.4)).lerp(new THREE.Color('#3f7a3e'), sm((vnoise(x * 0.12, 5, z * 0.12) - 0.6) / 0.15));
      else c.copy(red).lerp(red2, n);
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc2 = a + nx + 1, d = cc2 + 1; I.push(a, cc2, b, b, cc2, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  // море
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), M('sea', {rough: 0.3})); w.rotation.x = -Math.PI / 2; w.position.set(0, 0, -160); w.receiveShadow = true; scene.add(w); }
  // пена у берегов: полоски бегут по ветру
  const foam = []; { const rr = rnd(5); for (const [cx, cz, r] of [[0, 0, 104], [GX, GZ, 70], [AX, AZ, 86]]) for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, rad = r + 3 + rr() * 10;
      const m = box(4 + rr() * 5, 0.12, 0.6, 'foam', cx + Math.cos(a) * rad, 0.25, cz + Math.sin(a) * rad, {r: 0.05, cast: false, recv: false}); m.userData = {x0: m.position.x, ph: rr()}; foam.push(m); } }

  // ── БАРРОУ: метеомачта, будка, качалки, дорога, спинифекс
  cyl(0.18, 0.28, 14, 'mast', 0, S(0, 0) + 7, 0, {seg: 8});
  for (const [dx, dz] of [[6, 0], [-3, 5.2], [-3, -5.2]]) K.tube([[0, S(0, 0) + 12, 0], [dx, S(dx, dz) + 0.1, dz]], 0.03, 'jackD', {n: 4, rs: 4, cast: false});
  const cups = new THREE.Group(); cups.position.set(0, S(0, 0) + 14.4, 0); scene.add(cups);
  const mkCups = (g, s = 1) => { cyl(0.08 * s, 0.08 * s, 0.5 * s, 'mast', 0, 0, 0, {parent: g, seg: 6}); const arms = [];
    for (let i = 0; i < 3; i++) { const a = new THREE.Group(); a.rotation.y = i * Math.PI * 2 / 3; g.add(a); box(1.1 * s, 0.06 * s, 0.06 * s, 'mast', 0.55 * s, 0.15 * s, 0, {parent: a, r: 0.01});
      const cup = add(new THREE.SphereGeometry(0.32 * s, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'cup', 1.15 * s, 0.15 * s, 0, {parent: a, rot: [0, 0, Math.PI / 2], mat: {side: THREE.DoubleSide}}); arms.push({a, cup}); }
    return arms; };
  mkCups(cups, 1.6);
  const vane = new THREE.Group(); vane.position.set(0, S(0, 0) + 13.2, 0); scene.add(vane); box(2.2, 0.08, 0.08, 'mast', -0.4, 0, 0, {parent: vane}); box(0.7, 0.6, 0.05, 'vane', -1.4, 0.1, 0, {parent: vane, r: 0.01});
  box(2.6, 2.2, 2.2, 'gbld', 4, S(4, -4) + 1.1, -4, {r: 0.05}); box(2.9, 0.2, 2.5, 'redD', 4, S(4, -4) + 2.3, -4, {r: 0.03});
  const jacks = []; for (const [jx, jz, ry] of [[34, -26, 0.4], [-34, -34, -0.3], [52, 16, 1.2], [-58, 6, 2.6]]) { const g = new THREE.Group(); g.position.set(jx, S(jx, jz), jz); g.rotation.y = ry; scene.add(g);
    box(7, 0.6, 2.4, 'jackD', 0, 0.3, 0, {parent: g}); for (const s of [-1, 1]) { const l = box(0.3, 5, 0.3, 'jack', 0.2, 2.8, s * 0.7, {parent: g}); l.rotation.x = s * 0.12; }
    const beam = new THREE.Group(); beam.position.set(0.2, 5.2, 0); g.add(beam); box(7, 0.5, 0.5, 'jack', 0.3, 0, 0, {parent: beam}); box(0.6, 1.8, 0.7, 'jack', 3.9, -0.6, 0, {parent: beam});
    box(1.6, 1.2, 0.5, 'jackD', -3, -0.4, 0, {parent: beam}); cyl(0.05, 0.05, 4, 'jackD', 4.2, -2.5, 0, {parent: g, seg: 4}); jacks.push({beam, ph: jx * 0.1}); }
  box(190, 0.6, 7, 'asph', 0, 1.75, 22, {r: 0.05, cast: false}); for (let x = -90; x <= 90; x += 9) box(3.5, 0.06, 0.25, 'line', x, 2.07, 22, {r: 0.01, cast: false});
  { const rr = rnd(31); const g = blob(0.9, 4, 0.3, 1.6, 1.2, 0.6, 1.2, 0); const n = 340, im = new THREE.InstancedMesh(g, M('spin'), n); const o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const a = rr() * Math.PI * 2, r = 12 + rr() * 85, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z - 22) < 6) continue; o.position.set(x, S(x, z) + 0.2, z); o.scale.setScalar(0.6 + rr()); o.rotation.y = rr() * 3; o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
    im.count = k; im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  for (const [x, z, r] of [[-70, -40, 3], [60, -55, 4], [-20, -70, 2.5], [80, 50, 3]]) add(blob(r, x, 0.3, 1.4, 1.3, 0.6, 1, 1), 'redD', x, S(x, z) + r * 0.2, z);
  // болид (нос по +x)
  const car = new THREE.Group(); car.position.set(-40, 2.05, 22); scene.add(car);
  { box(4.2, 0.45, 0.9, 'f1', 0, 0.4, 0, {parent: car, r: 0.12}); box(1.4, 0.5, 1.5, 'f1', -0.6, 0.45, 0, {parent: car, r: 0.15});
    add(new THREE.ConeGeometry(0.42, 1.3, 8), 'f1', 2.7, 0.33, 0, {parent: car, rot: [0, 0, -Math.PI / 2]}).scale.set(1, 1, 0.6);
    box(0.5, 0.06, 1.9, 'f1D', 3.25, 0.12, 0, {parent: car, r: 0.02}); box(0.5, 0.45, 1.3, 'f1D', -2.2, 1.0, 0, {parent: car, r: 0.03}); box(0.6, 0.08, 1.4, 'f1', -2.2, 1.25, 0, {parent: car, r: 0.02});
    box(0.06, 0.6, 0.06, 'f1D', -2.2, 0.75, 0, {parent: car, r: 0.01}); box(0.9, 0.35, 0.55, 'f1D', 0.5, 0.75, 0, {parent: car, r: 0.1}); box(0.2, 0.8, 0.3, 'f1W', -0.2, 0.95, 0, {parent: car, r: 0.06});
    for (const [wx, w] of [[1.7, 0.6], [-1.6, 0.75]]) for (const s of [-1, 1]) cyl(0.36, 0.36, w * 0.55, 'f1D', wx, 0.36, s * 1.0, {parent: car, seg: 14, rot: [Math.PI / 2, 0, 0]}); }

  // ── АНТАРКТИДА: ледяной остров, хижина, камни, сугроб
  const AY = S(AX, AZ);
  { const hg = new THREE.Group(); hg.position.set(AX, AY, AZ); hg.rotation.y = 0.3; scene.add(hg);
    box(8, 2.6, 7, 'hutW', 0, 1.3, 0, {parent: hg, r: 0.05}); add(new THREE.ConeGeometry(6.2, 3.2, 4, 1), 'hutR', 0, 4.2, 0, {parent: hg, rot: [0, Math.PI / 4, 0]});
    box(3, 2, 4, 'hutW', -5.4, 1.0, 0.5, {parent: hg, r: 0.05}); box(3.4, 0.25, 4.4, 'hutR', -5.4, 2.1, 0.5, {parent: hg, r: 0.03}); box(0.9, 1.6, 0.1, 'f1D', 1.5, 0.85, 3.55, {parent: hg, r: 0.02, cast: false});
    cyl(0.05, 0.05, 6, 'mast', 4.8, 3, -3, {parent: hg, seg: 5}); }
  for (const [dx, dz, r] of [[22, -12, 3], [-24, 20, 4], [30, 26, 2.4], [-14, -30, 3.5], [8, 34, 2]]) add(blob(r, dx + 9, 0.3, 1.4, 1.2, 0.6, 1, 1), 'rockD', AX + dx, S(AX + dx, AZ + dz) + r * 0.15, AZ + dz);
  { const rr = rnd(19); for (let i = 0; i < 40; i++) { const x = AX + (rr() - 0.5) * 120, z = AZ + (rr() - 0.5) * 110; if (Math.hypot(x - AX, z - AZ) > 70 || Math.hypot(x - AX, z - AZ) < 12) continue;
    const m = add(blob(1, 500 + i, 0.2, 1.3, 3 + rr() * 3, 0.35, 0.8, 0), 'iceB', x, S(x, z) + 0.05, z, {cast: false}); m.rotation.y = 0.15; } }
  const drift = add(blob(1, 88, 0.15, 1.3, 1, 1, 1, 1), 'iceA', AX - 4.5, AY - 0.2, AZ - 1.6, {mat: {smooth: true}}); drift.rotation.y = 0.3;
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; const x = AX + Math.cos(a) * 92, z = AZ + Math.sin(a) * 92; add(blob(9 + (i % 3) * 3, 40 + i, 0.25, 1.2, 1, 1.4, 1, 1), i % 2 ? 'iceA' : 'iceB', x, 2, z, {mat: {smooth: false}}); }

  // ── ГОРА ВАШИНГТОН: станция, башня, цепи
  const st = new THREE.Group(); st.position.set(MX, MTOP + 0.02, MZ); st.rotation.y = 0.5; scene.add(st);
  const stMat = M('st'), stRoof = M('hutR');
  const bw = 9, bd = 6, bh = 3.4;
  box(bw, bh, bd, 'st', 0, bh / 2, 0, {parent: st, r: 0.05, material: stMat}); { const r = box(bw + 0.4, 0.3, bd + 0.4, 'hutR', 0, bh + 0.15, 0, {parent: st, r: 0.03}); }
  for (const wx of [-2.6, 0, 2.6]) box(1.1, 1.1, 0.1, 'glassDark', wx, 2, bd / 2 + 0.06, {parent: st, r: 0.02, cast: false});
  cyl(1.3, 1.6, 9, 'st', 5.5, 4.5, -1, {parent: st, seg: 10, material: stMat}); cyl(1.7, 1.7, 0.3, 'hutR', 5.5, 9.1, -1, {parent: st, seg: 10});
  cyl(0.08, 0.08, 3, 'mast', 5.5, 10.6, -1, {parent: st, seg: 5}); const cupsM = new THREE.Group(); cupsM.position.set(5.5, 12.2, -1); st.add(cupsM); mkCups(cupsM, 0.9);
  for (const [x, z, r] of [[-8, 5, 2.4], [-6, -6, 2], [8, 6, 2.2], [11, -5, 2.6]]) add(blob(r, x * 3, 0.3, 1.4, 1.2, 0.7, 1, 1), 'mrock', x, 0.2, z, {parent: st});
  const chains = []; { const ch = (pts, s0) => { const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2); const geo = new THREE.TubeGeometry(path, 40, 0.09, 5, false);
      const m = new THREE.Mesh(geo, M('chain')); m.castShadow = true; st.add(m); chains.push({m, n: geo.index.count, per: 30, s0}); };
    for (const [x, s0] of [[-3.2, 0], [0, 0.2], [3.2, 0.4]]) ch([[x, -0.2, bd / 2 + 1.4], [x, bh + 0.35, bd / 2 + 0.25], [x, bh + 0.4, 0], [x, bh + 0.35, -bd / 2 - 0.25], [x, -0.2, -bd / 2 - 1.4]], s0); }

  // ── ГУАМ: пальмы, анемометр (чашки улетают), белый корпус
  const palms = []; { const rr = rnd(61); for (let i = 0; i < 14; i++) { const a = rr() * Math.PI * 2, r = 14 + rr() * 42, x = GX + Math.cos(a) * r, z = GZ + Math.sin(a) * r;
      const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.2, z); scene.add(g); const h = 9 + rr() * 5, b = new THREE.Group(); g.add(b);
      K.tube([[0, 0, 0], [0.4, h * 0.5, 0], [1.2, h, 0]], 0.3, 'palm', {parent: b, n: 8, rs: 6});
      const top = new THREE.Group(); top.position.set(1.2, h, 0); b.add(top);
      for (let k = 0; k < 7; k++) { const f = add(blob(1, 70 + k, 0.15, 1, 2.4, 0.18, 0.7, 0), k % 2 ? 'frond' : 'frond2', 0, 0, 0, {parent: new THREE.Group()}); const fg = f.parent; fg.rotation.y = k / 7 * Math.PI * 2; fg.rotation.z = -0.35; f.position.x = 2; top.add(fg); }
      palms.push({b, ph: rr() * 6}); } }
  const GY = S(GX, GZ);
  box(90, 2.4, 9, 'asph', GX + 5, GY - 0.9, GZ + 30, {r: 0.05, cast: false}); for (let x = -35; x <= 45; x += 10) box(5, 0.06, 0.5, 'line', GX + x, GY + 0.34, GZ + 30, {r: 0.01, cast: false});
  { const rr = rnd(44); const g = blob(1.4, 9, 0.3, 1.5, 1.2, 0.7, 1.1, 0); const n = 160, im = new THREE.InstancedMesh(g, M('frond'), n); const o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const a2 = rr() * Math.PI * 2, r = 8 + rr() * 58, x = GX + Math.cos(a2) * r, z = GZ + Math.sin(a2) * r; if (Math.abs(z - GZ - 30) < 7 || S(x, z) < 1) continue; o.position.set(x, S(x, z), z); o.scale.setScalar(0.6 + rr() * 0.9); o.rotation.y = rr() * 3; o.updateMatrix(); im.setMatrixAt(k++, o.matrix); }
    im.count = k; im.castShadow = true; scene.add(im); }
  box(10, 4, 7, 'gbld', GX + 9, GY + 2, GZ - 6, {r: 0.05}); box(10.4, 0.3, 7.4, 'redD', GX + 9, GY + 4.15, GZ - 6, {r: 0.03});
  cyl(0.16, 0.24, 12, 'mast', GX, GY + 6, GZ, {seg: 8});
  const gcups = new THREE.Group(); gcups.position.set(GX, GY + 12.4, GZ); scene.add(gcups); const garms = mkCups(gcups, 1.4);
  garms.forEach((a) => { a.cw = new THREE.Vector3(); a.home = a.cup.position.clone(); a.homeR = a.cup.rotation.clone(); });

  // ── УРАГАН: спираль облаков с глазом
  const hur = new THREE.Group(); hur.position.set(HX, HY, HZ); scene.add(hur);
  { const rr = rnd(345); for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 26; i++) { const u = i / 26, a = arm * Math.PI / 2 + u * 3.6, r = 16 + u * 95;
      add(blob(10 + 9 * (1 - u) + rr() * 4, 900 + arm * 40 + i, 0.15, 1.2, 1.4, 0.35, 1.0, 1), rr() < 0.7 ? 'hurA' : 'hurB', Math.cos(a) * r, (1 - u) * 10 + rr() * 3, Math.sin(a) * r, {parent: hur, cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.3}}); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; add(blob(9, 960 + i, 0.15, 1.2, 1.2, 0.8, 1.2, 1), 'hurA', Math.cos(a) * 14, 12, Math.sin(a) * 14, {parent: hur, cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.3}}); } }

  // ── облака на небе
  { const rr = rnd(8); for (let i = 0; i < 12; i++) K.cloud(scene, lerp(-420, 420, rr()), 120 + rr() * 60, lerp(-560, -250, rr()), 9 + rr() * 6, 30 + i); }

  // ── полосы ветра у каждой точки (метры, 1 ед. = 1 м)
  const streakM = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false, fog: true});
  const streakG = new THREE.BoxGeometry(1, 1, 1);
  const fields = []; { const rr = rnd(77);
    const snowM = new THREE.MeshBasicMaterial({color: '#8fb4cf', transparent: true, opacity: 0.75, depthWrite: false, fog: true});
    const F = (cx, cy, cz, w, h, d, th, n, v, mt = streakM) => { const L = []; for (let i = 0; i < n; i++) { const m = new THREE.Mesh(streakG, mt); m.renderOrder = 8; m.userData = {noLine: true}; scene.add(m);
        L.push({m, u0: rr(), y: cy + rr() * h, z: cz + (rr() - 0.5) * d, len: (0.5 + rr() * 0.6), s: 0.7 + rr() * 0.6}); } fields.push({cx, w, th, L, v}); };
    F(0, 1.5, 6, 130, 16, 60, 0.3, 60, 34); // Барроу
    F(AX, AY + 0.5, AZ + 10, 130, 8, 70, 0.35, 70, 30, snowM); // Антарктида
    F(MX, MTOP - 6, MZ + 6, 90, 22, 40, 0.35, 50, 30); // вершина
    F(GX, 3, GZ + 10, 120, 16, 60, 0.3, 50, 30); }

  const animate = (q) => {
    const t = q.t ?? 0, wind = q.wind ?? 1;
    cups.rotation.y = -t * 7; vane.rotation.y = 0.04 * Math.sin(t * 3.1);
    cupsM.rotation.y = -t * 6;
    jacks.forEach((j) => { j.beam.rotation.z = 0.22 * Math.sin(t * 1.6 + j.ph); });
    car.position.x = q.carX ?? -40;
    drift.scale.set(1 + 6 * sm(q.drift ?? 0.3), 0.6 + 2.2 * sm(q.drift ?? 0.3), 1 + 3.4 * sm(q.drift ?? 0.3));
    { const h = q.hur ?? 1; hur.scale.setScalar(0.25 + 0.75 * sm(h)); hur.rotation.y = t * 0.12; }
    { const c = q.chain ?? 1; for (const p of chains) { const v = Math.min(1, Math.max(0, (c - p.s0) / 0.6)); p.m.visible = v > 0.002; p.m.geometry.setDrawRange(0, Math.ceil(v * p.n / p.per) * p.per); } }
    { const r = sm(q.rime ?? 0); stMat.color.set('#8c8f94').lerp(new THREE.Color('#f2f5f7'), r * 0.85); }
    { const b = q.brk ?? 0; gcups.rotation.y = -t * 7 * (1 - sm(b * 3)); garms.forEach((a, i) => { const u = Math.max(0, b - i * 0.08); if (u <= 0) { a.cup.position.copy(a.home); a.cup.rotation.copy(a.homeR); a.cup.visible = true; return; }
        const k = u * 1.2; a.cup.position.set(a.home.x + k * 30 * (1 + i * 0.3), a.home.y + Math.sin(Math.min(1, k) * Math.PI) * 4 - k * 3, a.home.z + k * (6 - i * 6)); a.cup.rotation.set(k * 8, k * 5, Math.PI / 2 + k * 6); a.cup.visible = k < 1.1; }); }
    palms.forEach((p) => { p.b.rotation.z = -(0.08 + 0.22 * (q.bend ?? 0.6)) - 0.05 * (q.bend ?? 0.6) * Math.sin(t * 2.4 + p.ph); });
    foam.forEach((m) => { const u = ((m.userData.ph + t * 0.25) % 1 + 1) % 1; m.position.x = m.userData.x0 + u * 10; m.scale.x = Math.sin(Math.PI * u) + 0.01; });
    for (const f of fields) for (const s of f.L) { const u = ((s.u0 + t * f.v * s.s / f.w) % 1 + 1) % 1, x = f.cx - f.w / 2 + u * f.w, e = Math.sin(Math.PI * u);
      const L = 6 + 10 * s.len * wind; s.m.position.set(x, s.y, s.z); s.m.scale.set(Math.max(0.01, L * e * wind), f.th, f.th); s.m.visible = wind * e > 0.03; }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
