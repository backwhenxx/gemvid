// @ts-nocheck
// Мир «Топ-5 самых тяжёлых машин» (08.12): буроугольный разрез, 1 ед. = 4 м. Дно карьера y = 0, задний борт — три уступа
// с пластами (уголь, глина, песок) и лес наверху. В ряд по x: БелАЗ (5), драглайн Big Muskie (4), лопата Marion 6360
// «Капитан» (3), отвальный мост F60 (2, ездит по рельсам), роторный Bagger 293 (1, колесо вгрызается в уступ).
// q: t, dr5 (БелАЗ подъезжает), tip5 (кузов), sw4 (поворот драглайна), bk4 (ковш: волочение → подъём), bus4 (автобусы),
// d3 (рукоять лопаты), fire3 (пожар), mv2 (мост едет по рельсам), belt (лента), spin (колесо).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
const X5 = -120, Z5 = -4, X4 = -82, Z4 = -14, X3 = -35, Z3 = -16, Z2 = -10, X1 = 170, Z1 = -24;
// борт: уступы по z (с волной по x)
const WZ = [[-40, 0], [-41.6, 5], [-47, 5], [-48.6, 10], [-54, 10], [-55.6, 15]];
const zOff = (x) => 0.7 * Math.sin(0.07 * x) + 0.4 * Math.sin(0.19 * x + 1);
function H(x, z) {
  const zz = z - zOff(x); if (zz >= WZ[0][0]) return 0;
  for (let i = 0; i < WZ.length - 1; i++) { const [za, ya] = WZ[i], [zb, yb] = WZ[i + 1]; if (zz >= zb) return lerp(ya, yb, (za - zz) / (za - zb)); }
  return 15;
}
const STRATA = [[2.4, '#4d3c30'], [5, '#a39a8a'], [7.4, '#5c4837'], [10, '#d4b37a'], [12.6, '#c3905a'], [99, '#b7a17a']];

export const T = {
  kuzov5: [X5 - 1, 2.9, Z5], belaz: [X5 + 2.2, 2.2, Z5],
  house4: [X4, 6, Z4], bucket4: [X4 + 14.8, 7, Z4 + 15.3],
  cap3: [X3, 9.6, Z3], fire3: [X3 - 2, 10.5, Z3],
  f60mid: [62, 20.6, Z2 - 3], f60rail: [12, 0.6, 4], f60end: [125, 18, Z2 - 3],
  mass1: [X1, 10.5, Z1], top1: [X1, 24, Z1], wheel1: [X1 + 28, 11.9, Z1], cab1: [X1 + 22, 10.8, Z1 + 0.6],
};
export const CAMS = {
  hook: {pos: [217, 7, 22], look: [190, 9.5, -22], fov: 45},
  hook2: {pos: [226, 16, 46], look: [181, 11, -22], fov: 45},
  c5a: {pos: [X5 + 12, 3.4, 12], look: [X5 - 0.5, 1.5, Z5], fov: 40},
  c5: {pos: [X5 + 1, 5.4, 18], look: [X5 - 0.8, 1.7, Z5], fov: 40},
  c4: {pos: [-48, 10, 34], look: [-66, 6.5, -7], fov: 55},
  c3: {pos: [-12, 9, 32], look: [-32, 8.5, -16], fov: 45},
  c2: {pos: [5, 12, 34], look: [55, 15, -12], fov: 45},
  c1: {pos: [135, 12, 42], look: [180, 12, -22], fov: 45},
  cw: {pos: [211, 8, 10], look: [197, 9, -24], fov: 40},
  cab: {pos: [206, 13, 5], look: [191, 10.4, -24], fov: 40},
  end: {pos: [150, 30, 95], look: [166, 10, -22], fov: 45},
  cover: {pos: [226, 16, 46], look: [181, 11, -22], fov: 45},
};

export function build(scene, sky) {
  scene.fog.near = 150; scene.fog.far = 460;
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -190; c.right = 190; c.top = 190; c.bottom = -190; c.near = -240; c.far = 340; c.updateProjectionMatrix(); o.shadow.mapSize.set(4096, 4096); o.shadow.normalBias = 0.12; } });
  const pal = {
    belazY: '#e9b43c', belazW: '#f1ede2', frameD: '#3c4048', tyreD: '#2b2c31', muskW: '#ddd8cb', muskR: '#a8b0b6', capB: '#8fa2b2', capD: '#5c6874',
    steelB: '#7e93a8', steelD: '#55626f', bagW: '#e8e4d8', bagO: '#d9682f', bucketD: '#4a4d55', busY: '#e39a2e', busG: '#3b4a5e', soil: '#6b5240',
    smokeD: '#5f5b58', flame: '#ff8a3a', rail: '#6a6460', sleeper: '#7b5a40', pick: '#f4f3ee', coal: '#4d3c30', clayL: '#a39a8a', sandL: '#d4b37a',
    turbine: '#f4f2ec',
  };
  const Kt = makeKit(scene, pal);
  const {add, box, cyl, blob, cloud, fir} = Kt;
  const VM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const beam = (a, b, t, role, parent, o = {}) => {
    const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(t, L, o.d ?? t), role, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, {parent, cast: o.cast});
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  };
  // трос/лента, который тянется между двумя точками каждый кадр
  const rope = (t, role, parent) => { const g = new THREE.BoxGeometry(t, 1, t); const m = add(g, role, 0, 0, 0, {parent, cast: false}); return (a, b) => { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, Math.max(1e-3, L), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); }; };
  // решётчатая стрела: две нижние и одна верхняя полка + раскосы
  const lattice = (a, b, w, h, n, role, parent, t = 0.32) => {
    const A = new V3(...a), B = new V3(...b), dir = B.clone().sub(A), side = new V3(0, 0, 1), up = new V3().crossVectors(side, dir).normalize();
    const P = (u, s, k) => A.clone().addScaledVector(dir, u).addScaledVector(side, s * w / 2).addScaledVector(up, k * h).toArray();
    const ta = 1 - 0.45; // сужение к концу
    const S = (u) => lerp(1, ta, u);
    for (const s of [-1, 1]) beam(P(0, s, 0), P(1, s * ta, 0), t, role, parent);
    beam(P(0, 0, 1), P(1, 0, ta), t, role, parent);
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n;
      for (const s of [-1, 1]) beam(P(u0, s * S(u0), 0), P(u1, 0, S(u1)), t * 0.6, role, parent);
      beam(P(u1, -S(u1), 0), P(u1, S(u1), 0), t * 0.6, role, parent); }
  };

  // ── земля: дно + уступы борта + плато с травой
  { const XS = []; for (let x = -420; x <= 460; x += 3) XS.push(x);
    const ZS = []; for (let z = 300; z > -40; z -= 6) ZS.push(z); for (let z = -40; z > -58; z -= 0.4) ZS.push(z); for (let z = -58; z >= -420; z -= 8) ZS.push(z);
    const pos = [], col = [], c = new THREE.Color(), n = new V3(), e1 = new V3(), e2 = new V3();
    const tri = (p) => {
      e1.set(p[3] - p[0], p[4] - p[1], p[5] - p[2]); e2.set(p[6] - p[0], p[7] - p[1], p[8] - p[2]); n.crossVectors(e1, e2).normalize();
      const xm = (p[0] + p[3] + p[6]) / 3, ym = (p[1] + p[4] + p[7]) / 3, zm = (p[2] + p[5] + p[8]) / 3, k = 0.93 + 0.12 * hash3(Math.round(xm), Math.round(zm * 2), 3);
      if (Math.abs(n.y) > 0.92) {
        if (ym > 14.9) c.set('#8fae5c').lerp(new THREE.Color('#a9b86a'), vnoise(xm * 0.05, 1, zm * 0.05));
        else if (ym > 0.2) c.set('#d6c29a');
        else c.set('#c6b08a').lerp(new THREE.Color('#a8957a'), 0.6 * vnoise(xm * 0.04, 2, zm * 0.04));
      } else { let i = 0; while (ym > STRATA[i][0]) i++; c.set(STRATA[i][1]); }
      c.multiplyScalar(k); for (let j = 0; j < 9; j++) pos.push(p[j]); for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    };
    for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) {
      const x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
      const a = [x0, H(x0, z0), z0], b = [x1, H(x1, z0), z0], cc = [x1, H(x1, z1), z1], d = [x0, H(x0, z1), z1];
      tri([...a, ...b, ...cc]); tri([...a, ...cc, ...d]);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, VM); m.receiveShadow = true; m.castShadow = true; scene.add(m); }
  // лес на плато, холмы и ветряки на горизонте, облака
  { const r = rnd(4); for (let i = 0, k = 0; i < 400 && k < 120; i++) { const x = -300 + r() * 560, z = -62 - r() * 70; if (r() < 0.25) continue; fir(x, 15, z, 1.6 + r() * 1.2); k++; }
    for (let i = 0; i < 14; i++) add(blob(30 + r() * 20, 30 + i, 0.25, 1.1, 1.4, 0.35 + r() * 0.2, 1, 1), i % 2 ? 'hillMid' : 'hillFar', -320 + i * 52 + r() * 20, 12, -260 - r() * 80, {cast: false, recv: false});
  }
  const turb = [];
  for (const [x, z, s] of [[-160, -200, 1], [-60, -230, 1.1], [60, -210, 1], [150, -240, 1.1], [250, -205, 1]]) {
    cyl(0.5 * s, 0.9 * s, 30 * s, 'turbine', x, 15 + 15 * s, z, {seg: 8, cast: false});
    box(2.4 * s, 1.2 * s, 1.2 * s, 'turbine', x, 15 + 30.4 * s, z + 0.6, {cast: false});
    const hub = new THREE.Group(); hub.position.set(x, 15 + 30.4 * s, z + 1.6); scene.add(hub);
    for (let k = 0; k < 3; k++) { const bl = add(new THREE.BoxGeometry(0.9 * s, 13 * s, 0.25), 'turbine', 0, 0, 0, {parent: hub, cast: false}); bl.geometry.translate(0, 6.6 * s, 0); bl.rotation.z = k * 2.094; }
    turb.push(hub);
  }
  const clouds = [cloud(sky, -150, 70, -260, 7, 61), cloud(sky, -20, 80, -280, 8, 62), cloud(sky, 110, 66, -250, 6, 63), cloud(sky, 220, 76, -270, 7, 64)];
  // камни и пикапы для масштаба
  { const r = rnd(8); for (let i = 0; i < 40; i++) { const x = -150 + r() * 330, z = -36 + r() * 60; if (x > -12 && x < 140 && z < 25) continue; add(blob(0.3 + r() * 0.5, 80 + i, 0.3, 1.2, 1, 0.6, 1, 0), 'stone', x, 0.12, z); } }
  const pickup = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    box(1.4, 0.32, 0.55, 'pick', 0, 0.36, 0, {parent: g, r: 0.06}); box(0.6, 0.3, 0.52, 'pick', 0.12, 0.66, 0, {parent: g, r: 0.06}); box(0.42, 0.2, 0.53, 'glassDark', 0.14, 0.68, 0, {parent: g, r: 0.04});
    for (const [wx, wz] of [[0.45, 0.26], [0.45, -0.26], [-0.45, 0.26], [-0.45, -0.26]]) add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), 'tyreD', wx, 0.17, wz, {parent: g, rot: [Math.PI / 2, 0, 0]}); };
  pickup(X4 + 10, Z4 + 14, 0.4); pickup(X3 + 9, Z3 + 13, -0.3); pickup(X1 - 14, Z1 + 16, 0.2); pickup(X1 - 11, Z1 + 18.5, 0.5);

  // ── 5. БелАЗ-75710 (20,6 × 9,9 × 8,2 м)
  const g5 = new THREE.Group(); scene.add(g5);
  box(5.0, 0.45, 1.5, 'frameD', 0, 1.05, 0, {parent: g5});
  box(0.45, 0.9, 1.9, 'belazW', 2.3, 1.15, 0, {parent: g5, r: 0.06});            // радиатор/двигатель
  box(0.5, 0.12, 2.5, 'belazW', 2.3, 1.65, 0, {parent: g5});                     // палуба
  box(0.55, 0.55, 0.7, 'belazW', 2.25, 2.0, 0.78, {parent: g5, r: 0.05}); box(0.4, 0.25, 0.72, 'glassDark', 2.4, 2.08, 0.78, {parent: g5, r: 0.03});
  const wheels5 = [];
  for (const wx of [2.05, 0.95, -0.95, -2.05]) for (const wz of [-1.0, 1.0]) { const w = add(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 14), 'tyreD', wx, 0.5, wz, {parent: g5, rot: [Math.PI / 2, 0, 0]}); add(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 8), 'frameD', 0, 0, 0, {parent: w}); wheels5.push(w); }
  const bed = new THREE.Group(); bed.position.set(-2.5, 1.35, 0); g5.add(bed);
  box(4.6, 0.14, 2.5, 'belazY', 2.3, 0.07, 0, {parent: bed}); for (const s of [-1, 1]) box(4.6, 1.1, 0.14, 'belazY', 2.3, 0.6, s * 1.18, {parent: bed});
  box(0.14, 1.3, 2.5, 'belazY', 4.55, 0.7, 0, {parent: bed}); box(0.75, 0.12, 2.5, 'belazY', 4.95, 1.35, 0, {parent: bed});
  const load5 = add(blob(1.0, 21, 0.25, 1.2, 2.0, 0.55, 1.05, 1), 'soil', 2.2, 0.95, 0, {parent: bed});
  const pile5 = add(blob(1.3, 22, 0.25, 1.2, 1.4, 0.6, 1.1, 1), 'soil', X5 - 3.9, 0.02, Z5);

  // ── 4. Big Muskie (12 200 т, стрела 94 м, ковш 168 м³)
  const g4 = new THREE.Group(); g4.position.set(X4, 0, Z4); scene.add(g4);
  cyl(5.7, 5.9, 0.8, 'frameD', 0, 0.4, 0, {parent: g4, seg: 16});
  for (const s of [-1, 1]) { box(10, 0.9, 2.2, 'frameD', 0, 0.46, s * 6.9, {parent: g4}); box(2.2, 3.4, 1.0, 'muskR', 0, 2.4, s * 5.4, {parent: g4}); }
  const h4 = new THREE.Group(); h4.position.y = 0.8; g4.add(h4);
  box(9, 4.6, 6.4, 'muskW', -0.5, 2.3, 0, {parent: h4, r: 0.1}); box(9.2, 0.3, 6.6, 'muskR', -0.5, 4.75, 0, {parent: h4});
  box(1.6, 1.4, 1.6, 'muskW', 3.6, 5.6, 2.2, {parent: h4, r: 0.08}); box(1.2, 0.6, 1.62, 'glassDark', 3.9, 5.8, 2.2, {parent: h4, r: 0.04});
  for (let i = 0; i < 5; i++) box(0.9, 0.5, 0.2, 'glassDark', -3.6 + i * 1.6, 3.4, 3.25, {parent: h4, r: 0.03});
  for (const s of [-1, 1]) { beam([-3, 4.9, s * 2.4], [0.5, 12.5, s * 0.6], 0.5, 'muskR', h4); beam([3.5, 4.9, s * 2.4], [0.5, 12.5, s * 0.6], 0.5, 'muskR', h4); }
  const TIP4 = new V3(23.4, 15.2, 0);
  lattice([4.2, 1.8, 0], TIP4.toArray(), 2.4, 1.6, 9, 'muskR', h4);
  for (const s of [-1, 1]) beam([0.5, 12.5, s * 0.6], [TIP4.x, TIP4.y + 0.6, s * 0.4], 0.16, 'frameD', h4);
  const bk = new THREE.Group(); h4.add(bk);
  box(3.3, 0.18, 1.7, 'bucketD', 0, 0.09, 0, {parent: bk}); for (const s of [-1, 1]) box(3.3, 1.1, 0.16, 'bucketD', 0, 0.55, s * 0.78, {parent: bk}); box(0.16, 1.1, 1.7, 'bucketD', -1.6, 0.55, 0, {parent: bk});
  for (let i = 0; i < 5; i++) box(0.3, 0.14, 0.22, 'frameD', 1.75, 0.08, -0.62 + i * 0.31, {parent: bk});
  const buses = []; for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(0.05, 0.18, s * 0.36); bk.add(b);
    box(3.0, 0.8, 0.6, 'busY', 0, 0.42, 0, {parent: b, r: 0.08}); for (const zz of [0.31, -0.31]) box(2.4, 0.24, 0.02, 'busG', 0.1, 0.56, zz * 1.03, {parent: b, r: 0.01});
    buses.push(b); }
  const hoist4 = rope(0.13, 'frameD', h4), drag4 = rope(0.13, 'frameD', h4);
  const soil4 = add(blob(0.8, 41, 0.25, 1.2, 1.9, 0.45, 0.9, 1), 'soil', 0, 0.45, 0, {parent: bk});

  // ── 3. Marion 6360 «Капитан» (12 700 т, 64 м)
  const g3 = new THREE.Group(); g3.position.set(X3, 0, Z3); scene.add(g3);
  for (const [cx, cz] of [[4, 4.6], [4, -4.6], [-4, 4.6], [-4, -4.6]]) { box(4.4, 1.9, 2.2, 'frameD', cx, 0.97, cz, {parent: g3, r: 0.15}); box(1.4, 1.6, 1.4, 'capD', cx, 2.6, cz, {parent: g3}); }
  box(11.5, 1.4, 10.6, 'capD', 0, 3.9, 0, {parent: g3});
  box(10, 5.4, 8, 'capB', -0.8, 7.3, 0, {parent: g3, r: 0.1}); box(10.2, 0.3, 8.2, 'capD', -0.8, 10.15, 0, {parent: g3});
  box(2, 2.2, 2, 'capB', 3.4, 11.3, 2.6, {parent: g3, r: 0.08}); box(1.4, 0.8, 2.02, 'glassDark', 3.7, 11.6, 2.6, {parent: g3, r: 0.04});
  for (let i = 0; i < 4; i++) box(1.2, 0.6, 0.2, 'glassDark', -4.5 + i * 2.2, 8.6, 4.06, {parent: g3, r: 0.03});
  for (const s of [-1, 1]) beam([-4.5, 10.3, s * 3], [-1, 17, s * 1.2], 0.5, 'capD', g3);
  const B0 = new V3(4, 5.2, 0), TIP3 = new V3(15.3, 16.5, 0), PIV3 = B0.clone().lerp(TIP3, 0.5);
  lattice(B0.toArray(), TIP3.toArray(), 2.2, 1.6, 7, 'capD', g3, 0.36);
  for (const s of [-1, 1]) beam([-1, 17, s * 1.2], [TIP3.x, TIP3.y + 0.5, s * 0.5], 0.16, 'frameD', g3);
  const st3 = new THREE.Group(); st3.position.copy(PIV3); st3.position.z = 0; g3.add(st3);
  for (const s of [-1, 1]) box(10.5, 0.7, 0.5, 'capB', 3.75, 0, s * 0.9, {parent: st3});
  const dip = new THREE.Group(); dip.position.set(9, 0, 0); st3.add(dip);
  box(2.6, 2.6, 2.4, 'capD', 0.4, -0.6, 0, {parent: dip, r: 0.12}); for (let i = 0; i < 4; i++) box(0.5, 0.3, 0.3, 'frameD', 1.9, -1.6, -0.8 + i * 0.53, {parent: dip});
  const hoist3 = rope(0.14, 'frameD', g3);
  const fireSm = Kt.smoke(X3 - 2, 11, Z3, 8, 3);
  const flames = []; for (let i = 0; i < 4; i++) flames.push(add(new THREE.ConeGeometry(0.9, 2.6, 6), 'flame', -5 + i * 1.3, 11.2, -1.5 + (i % 2) * 2.2, {parent: g3, cast: false, mat: {emissive: 1, ei: 0.9}}));

  // ── 2. F60 (502 м, 13 600 т) — мост на двух порталах, порталы на рельсах вдоль z
  const g2 = new THREE.Group(); scene.add(g2);
  const L2 = 125.5, Y0 = 15, Y1 = 20.5, W2 = 4;
  for (const s of [-1, 1]) { beam([0, Y0, s * W2], [L2, Y0, s * W2], 0.7, 'steelB', g2); beam([0, Y1, s * W2], [L2, Y1, s * W2], 0.7, 'steelB', g2); }
  const NP = 20;
  for (let i = 0; i <= NP; i++) { const x = L2 * i / NP;
    for (const s of [-1, 1]) { beam([x, Y0, s * W2], [x, Y1, s * W2], 0.45, 'steelB', g2); if (i < NP) beam([x, i % 2 ? Y1 : Y0, s * W2], [L2 * (i + 1) / NP, i % 2 ? Y0 : Y1, s * W2], 0.35, 'steelB', g2); }
    beam([x, Y1, -W2], [x, Y1, W2], 0.35, 'steelB', g2); beam([x, Y0, -W2], [x, Y0, W2], 0.35, 'steelB', g2); }
  box(L2, 0.18, 2.4, 'frameD', L2 / 2, Y0 + 0.5, 0, {parent: g2, r: 0.02});                          // лента
  for (const px of [12, 110]) {
    for (const sx of [-2.2, 2.2]) for (const s of [-1, 1]) beam([px + sx, 1.3, s * 4.6], [px + sx * 0.6, Y0 - 0.3, s * W2], 0.9, 'steelD', g2);
    for (const s of [-1, 1]) { beam([px - 2.2, 6, s * 4.4], [px + 2.2, 11, s * 4.2], 0.4, 'steelD', g2); beam([px + 2.2, 6, s * 4.4], [px - 2.2, 11, s * 4.2], 0.4, 'steelD', g2); }
    beam([px - 1.5, 10, -4.2], [px - 1.5, 10, 4.2], 0.5, 'steelD', g2);
    for (const sx of [-2.2, 2.2]) box(1.8, 1.1, 10.8, 'frameD', px + sx, 0.85, 0, {parent: g2, r: 0.1});
  }
  box(3, 2, 2.4, 'white', 110, 12, 5.4, {parent: g2, r: 0.08}); box(2.2, 0.8, 0.1, 'glassDark', 110, 12.4, 6.62, {parent: g2, r: 0.02});
  const lumps = []; for (let i = 0; i < 46; i++) lumps.push(add(blob(0.55, 100 + i, 0.3, 1.3, 1.2, 0.6, 1, 0), 'soil', 0, Y0 + 0.95, 0, {parent: g2}));
  const falls = []; for (let i = 0; i < 10; i++) falls.push(add(blob(0.7, 120 + i, 0.3, 1.3, 1, 1, 1, 0), 'soil', 0, 0, 0, {parent: g2}));
  add(blob(9, 23, 0.2, 1.1, 1.0, 0.75, 1.3, 1), 'soil', L2 + 4, -0.5, Z2 - 3);
  // рельсы под порталами (поднимаем на 3 см над дном), шпалы
  for (const px of [12, 110]) for (const sx of [-2.6, -1.8, 1.8, 2.6]) box(0.3, 0.25, 54, 'rail', px + sx, 0.16, -5, {r: 0.02});
  for (const px of [12, 110]) for (let z = -31; z <= 21; z += 2) box(6.6, 0.06, 0.6, 'sleeper', px, 0.04, z, {r: 0.01, cast: false});

  // ── 1. Bagger 293 (14 200 т, 96 м, 225 м, колесо 21 м, 18 ковшей)
  const g1 = new THREE.Group(); g1.position.set(X1, 0, Z1); scene.add(g1);
  for (const [cx, cz] of [[6, 5.5], [6, -5.5], [-6, 0]]) { box(8, 2.4, 4.2, 'frameD', cx, 1.22, cz, {parent: g1, r: 0.2}); box(2.6, 1.6, 2.6, 'steelD', cx, 3.2, cz, {parent: g1}); }
  box(15, 1.4, 13, 'steelD', 0, 4.6, 0, {parent: g1});
  cyl(5.2, 5.4, 1.2, 'frameD', 0, 5.9, 0, {parent: g1, seg: 16});
  box(12, 5, 8, 'bagW', -0.5, 9, 0, {parent: g1, r: 0.12}); box(12.2, 0.3, 8.2, 'steelD', -0.5, 11.65, 0, {parent: g1});
  for (let i = 0; i < 5; i++) box(1.1, 0.6, 0.2, 'glassDark', -5 + i * 2.3, 10, 4.06, {parent: g1, r: 0.03});
  const APEX = [0, 24, 0];
  for (const [ax, az] of [[-4.5, 3], [-4.5, -3], [4, 3], [4, -3]]) beam([ax, 11.8, az], APEX, 0.7, 'bagO', g1);
  beam([-4.5, 18, -2], [3.5, 18, 2], 0.35, 'bagO', g1); beam([-4.5, 18, 2], [3.5, 18, -2], 0.35, 'bagO', g1);
  const HUB = new V3(28, 9, 0);
  lattice([5, 7.4, 0], [HUB.x - 1.6, HUB.y + 0.4, 0], 2.6, 1.8, 10, 'bagW', g1, 0.4);
  lattice([-5, 9, 0], [-21, 13, 0], 2.6, 1.6, 6, 'bagW', g1, 0.4);
  box(5, 4.4, 5, 'steelD', -22, 11.6, 0, {parent: g1, r: 0.1});
  for (const s of [-1, 1]) { beam([0, 24, s * 0.5], [HUB.x - 3, HUB.y + 2.4, s * 0.9], 0.2, 'frameD', g1); beam([0, 24, s * 0.5], [-21, 14, s * 0.9], 0.2, 'frameD', g1); }
  box(1.5, 1.2, 1.3, 'white', 22, 10.9, 1.6, {parent: g1, r: 0.06}); box(1.2, 0.5, 0.1, 'glassDark', 22, 11.1, 2.27, {parent: g1, r: 0.02});
  const wheel = new THREE.Group(); wheel.position.copy(HUB); g1.add(wheel);
  add(new THREE.TorusGeometry(2.4, 0.3, 6, 28), 'bagO', 0, 0, 0.6, {parent: wheel}); add(new THREE.TorusGeometry(2.4, 0.3, 6, 28), 'bagO', 0, 0, -0.6, {parent: wheel});
  cyl(0.7, 0.7, 1.8, 'steelD', 0, 0, 0, {parent: wheel, rot: [Math.PI / 2, 0, 0], seg: 10});
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; for (const zz of [0.6, -0.6]) beam([0, 0, zz], [2.3 * Math.cos(a), 2.3 * Math.sin(a), zz], 0.3, 'bagO', wheel); }
  for (let k = 0; k < 18; k++) { const a = k * Math.PI * 2 / 18, b = add(new THREE.BoxGeometry(0.75, 0.75, 1.5), 'bucketD', 2.75 * Math.cos(a), 2.75 * Math.sin(a), 0, {parent: wheel}); b.rotation.z = a; }
  // уступ, в который вгрызается колесо (пласты: уголь, глина, песок)
  for (const [y0, h, role] of [[0, 4, 'coal'], [4, 4, 'clayL'], [8, 4.4, 'sandL']]) box(115, h, 14.6, role, X1 + 72.5, y0 + h / 2, -32.7, {r: 0.05});
  const chips = []; for (let i = 0; i < 9; i++) chips.push(add(blob(0.35, 140 + i, 0.3, 1.3, 1, 1, 1, 0), 'soil', 0, 0, 0));

  const animate = (q) => {
    const t = q.t ?? 0, cl = (v) => Math.max(0, Math.min(1, v ?? 0));
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    turb.forEach((h, i) => { h.rotation.z = t * 0.5 + i; });
    // 5: подъезд с замедлением, кузов поднимается, груз съезжает в кучу
    const dr = cl(q.dr5 ?? 1), tip = cl(q.tip5), xs = lerp(X5 - 34, X5, 1 - (1 - dr) ** 2);
    g5.position.set(xs, 0, Z5); wheels5.forEach((w) => { w.rotation.y = -(xs - X5) / 0.5; });
    bed.rotation.z = 0.75 * sm(tip); const out = sm((tip - 0.35) / 0.65);
    load5.position.set(2.2 - 2.2 * out, 0.95 - 0.3 * out, 0); load5.visible = out < 0.98; load5.scale.setScalar(1 - 0.5 * out);
    pile5.scale.setScalar(Math.max(0.001, out)); pile5.visible = out > 0.01;
    // 4: поворот и ковш (волочение по дну → подъём), автобусы в ковше
    h4.rotation.y = -0.8 * sm(cl(q.sw4));
    const b = cl(q.bk4), drag = sm(b / 0.5), lift = sm((b - 0.5) / 0.5);
    const bx = lerp(lerp(27.5, 17, drag), 19.3 + 2.0, lift), by = lerp(-0.8 + 0.06, 5.2, lift);
    bk.position.set(bx, by, 0); bk.rotation.z = -0.25 * lift;
    const bs = sm(cl(q.bus4)); soil4.visible = b > 0.3 && bs < 0.02; soil4.scale.set(1, Math.max(0.01, sm((b - 0.25) / 0.3)), 1); buses.forEach((bb) => { bb.visible = bs > 0.01; bb.scale.setScalar(Math.max(0.001, bs)); });
    hoist4(new V3(TIP4.x, TIP4.y - 0.4, 0), new V3(bx, by + 1.2, 0));
    drag4(new V3(4.8, 1.2, 0), new V3(bx - 1.6, by + 0.4, 0));
    // 3: рукоять вверх, пожар
    const d = sm(cl(q.d3 ?? 1)); st3.rotation.z = lerp(-1.55, -0.35, d);
    st3.updateMatrix(); const dp = new V3(9, 0.6, 0).applyMatrix4(st3.matrix); hoist3(new V3(TIP3.x, TIP3.y - 0.3, 0), dp);
    const f = cl(q.fire3); fireSm(t, f); flames.forEach((m, i) => { const s = f * (0.75 + 0.25 * Math.sin(t * 9 + i * 2.1)); m.visible = f > 0.02; m.scale.set(Math.max(0.01, s), Math.max(0.01, s * (1 + 0.2 * Math.sin(t * 7 + i))), Math.max(0.01, s)); });
    // 2: мост едет по рельсам, лента с грунтом, грунт сыплется с конца
    g2.position.set(0, 0, lerp(Z2 + 4, Z2 - 4, sm(cl(q.mv2))));
    const belt = cl(q.belt ?? 1);
    lumps.forEach((m, i) => { const u = ((i / lumps.length + t * 0.03 * belt) % 1 + 1) % 1; m.position.set(u * L2, Y0 + 0.95, (i % 3 - 1) * 0.4); m.visible = belt > 0.01; });
    falls.forEach((m, i) => { const u = ((i / falls.length + t * 0.45) % 1 + 1) % 1; m.position.set(L2 + 1 + u * 2.4, Y0 - u * u * Y0 * 0.9, (i % 3 - 1) * 0.5); m.visible = belt > 0.01 && u < 0.92; });
    // 1: колесо крутится, крошки грунта
    const sp = cl(q.spin ?? 1); wheel.rotation.z = -t * 0.7 * sp;
    chips.forEach((m, i) => { const u = ((i / chips.length + t * 0.6) % 1 + 1) % 1; m.position.set(X1 + HUB.x + 2.2 + 0.4 * Math.sin(i * 3), HUB.y + 2.6 - u * 3.2, Z1 + (i % 3 - 1) * 0.5); m.visible = sp > 0.05 && u < 0.9; });
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
