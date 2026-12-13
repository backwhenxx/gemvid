// @ts-nocheck
// Мир «Горячая компостная куча» (13.12, «Энциклопедия!»): дачный участок морозным утром. 1 ед. ≈ 10 см.
// В центре (0,0,0) — деревянный ящик-компостер из досок со щелями, внутри куча слоями (трава / сухие листья).
// Разрез по плоскости z=0: передние половины досок и слоёв (frontG) уезжают, на срезе — слои, бактерии, семена, тепловая карта.
// Справа сзади (PX,PZ) — куча Жана Пена: полукупол из щепы 6 м, внутри спираль трубы, труба к сараю с краном и тазом.
// Вокруг: дом, теплица-арка, грядки, тачка с травой, вилы, бочка, голые яблони, ели, забор, холмы.
// q: t, fill (0..7 слоёв), rot (перепревание 0..1), wet (влажность 0..1), pour (лейка 0..1), temp (°C на термометре),
//    cut (разрез 0..1), bact (бактерии 0..1), seed (0..1 появляются, 1..2 гибнут), heat (тепловая карта 0..1),
//    air (стрелки воздуха 0..1), mix (перемешали 0..1), vap (пар 0..1), pcut (разрез кучи Пена 0..1), pflow (вода из крана 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const PX = 80, PZ = -80, PR = 30, PH = 27; // куча Пена
const HX0 = 6.85, HZ0 = 6.2, NL = 7, LH = 1.55, Y0 = 0.35;
// граница слоёв: k=0 — низ, k=NL — верх с горбом
const B = (k, x, z) => { if (k === 0) return Y0; let y = Y0 + k * LH + 0.28 * (vnoise(x * 0.35 + k * 3.1, k, z * 0.35) - 0.5) * 2;
  if (k === NL) y += 2.6 * (1 - (x / 7.2) ** 2) * (1 - (z / 6.6) ** 2); return y; };

export function S(x, z) {
  const d = Math.hypot(x - 20, z + 30), f = sm((d - 150) / 110);
  return f * (3 * vnoise(x * 0.012, 1, z * 0.012) + 1.5 * vnoise(x * 0.04, 2, z * 0.04)) + sm((-z - 260) / 120) * 22 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1));
}
export const T = {
  bin: [-5.5, 6, 6.9], pile: [0, 13.6, 1], green: [-3, 4.2, 0.2], brown: [3.5, 5.7, 0.2], top: [0, 14.2, 0], dial: [3, 17.6, -2.1],
  center: [0, 6.5, 0.3], seeds: [-3.5, 3.2, 0.3], air: [-6.9, 7.5, 0.5], steam: [0, 18, 0], barrow: [-13, 5, 11],
  can: [-6, 19, 1], pain: [PX - 6, 24, PZ + 2], coil: [PX - 11, 9, PZ + 1.2], tap: [PX + 50.6, 10, PZ + 21.6], basin: [PX + 50.6, 2.6, PZ + 25],
  house: [-70, 30, -70], green2: [32, 14, -30], bed: [28, 4, 34], layer1: [-1, 2.6, 1], layer2: [1, 6.5, 1], manure: [6, 2.4, 16], saw: [-2, 1.4, 17],
};
export const CAMS = {
  garden: {pos: [48, 26, 78], look: [-2, 7, -6], fov: 42},
  bin: {pos: [20, 15, 34], look: [0, 7, 0], fov: 40},
  binTop: {pos: [7, 36, 17], look: [0, 3, 0], fov: 40},
  top: {pos: [6, 21, 20], look: [0, 13, 0], fov: 40},
  therm: {pos: [9, 19, 18], look: [2, 15, -1], fov: 40},
  cut: {pos: [0, 9, 40], look: [0, 6.5, 0], fov: 40},
  cutC: {pos: [-2.5, 6.5, 22], look: [-1.5, 5.5, 0], fov: 40},
  cutR: {pos: [8, 9, 30], look: [1, 7, 0], fov: 40},
  painW: {pos: [118, 34, 10], look: [PX + 4, 12, PZ], fov: 42},
  painCut: {pos: [PX + 4, 40, PZ + 70], look: [PX + 2, 10, PZ], fov: 42},
  tap: {pos: [PX + 34, 14, PZ + 52], look: [PX + 50, 6, PZ + 22], fov: 40},
  cover: {pos: [22, 15, 32], look: [0, 8, 0], fov: 40},
  binTop2: {pos: [-6, 36, 18], look: [0, 4, 0], fov: 40}
  , choice2: {pos: [-2, 23, 56], look: [-2, 4, 7], fov: 42},
  midEnd: {pos: [-11.833, 15, 25.377], look: [0, 8, 0], fov: 42},
  choice: {pos: [-2, 26, 64], look: [-2, 4, 6], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 8, 0], r: [46, 32], h: [18, 7], a: [-80, 35], fov: 42},
  mid: {c: [0, 8, 0], r: [32, 28], h: [12, 7], a: [35, -25], fov: 42},
  fin: {c: [0, 8, 0], r: [30, 46], h: [7, 18], a: [35, -80], fov: 42},
};

// объём слоя k (между границами k и k+1) на отрезке z0..z1
const slabGeo = (k, z0, z1) => {
  const nx = 16, nz = 7, P = [], I = []; const v = (x, y, z) => { P.push(x, y, z); return P.length / 3 - 1; };
  const top = [], bot = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-HX0, HX0, i / nx), z = lerp(z0, z1, j / nz); top.push(v(x, B(k + 1, x, z), z)); bot.push(v(x, B(k, x, z), z)); }
  const id = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1);
    I.push(top[a], top[c], top[b], top[b], top[c], top[d]); I.push(bot[a], bot[b], bot[c], bot[b], bot[d], bot[c]); }
  const side = (ids) => { for (let s = 0; s < ids.length - 1; s++) { const [a, b] = [ids[s], ids[s + 1]]; I.push(bot[a], bot[b], top[a], bot[b], top[b], top[a]); } };
  side([...Array(nx + 1).keys()].map((i) => id(i, 0))); side([...Array(nx + 1).keys()].map((i) => id(nx - i, nz)));
  side([...Array(nz + 1).keys()].map((j) => id(0, nz - j))); side([...Array(nz + 1).keys()].map((j) => id(nx, j)));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const ng = g.toNonIndexed(); ng.computeVertexNormals(); return ng;
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 220; scene.fog.far = 700; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -95; c.right = 95; c.top = 95; c.bottom = -95; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {grassF: '#9fb08c', fresh: '#6f9a3e', dry: '#c08a3e', chip: '#a07a52', chipCut: '#7d5a3c', soilD: '#5a4434', can: '#4f8a6a',
    hose: '#2c2f36', bark: '#6a5040', frost: '#e9eef2', glassT: '#dfeef6', manure: '#4a3020', basin: '#8a96a4', red: '#c8483a'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: инеистая трава, у кучи и на дорожке — тёмная земля
  { const X0 = -400, X1 = 400, Z0 = 170, Z1 = -400, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#a7b597'), cB = new THREE.Color('#cdd6c6'), cC = new THREE.Color('#8f9f7c'), cS = new THREE.Color('#7d6654');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 24;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.05, 0, z * 0.05) * 0.8).lerp(cC, hash3(i, j, 4) * 0.35);
      const bare = Math.max(1 - Math.hypot(x / 11, z / 10), 1 - Math.hypot((x - PX) / 38, (z - PZ) / 38)); if (bare > 0) c.lerp(cS, sm(bare * 3));
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  for (const [z0, z1, role, amp, base] of [[-280, -340, 'hillMid', 26, 8], [-330, -395, 'hillFar', 46, 18]]) {
    const nx = 80, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-400, 400, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#9fb0a0' : '#b9c4d2', flatShading: true, roughness: 1, side: DS})});
  }

  // ── ящик-компостер: столбы, доски со щелями (передние половины боковых досок и передняя стенка — во frontG)
  const backG = new THREE.Group(), frontG = new THREE.Group(); scene.add(backG, frontG);
  for (const [x, z] of [[-7.95, -6.95], [7.95, -6.95], [-7.95, 6.95], [7.95, 6.95]]) box(0.9, 13.4, 0.9, 'woodDark', x, 6.7, z, {r: 0.08, parent: z > 0 ? frontG : backG});
  for (let i = 0; i < 7; i++) { const y = 0.95 + i * 1.75;
    box(15.0, 1.3, 0.45, 'wood', 0, y, -6.75, {r: 0.06, parent: backG});
    box(15.0, 1.3, 0.45, 'wood', 0, y, 6.75, {r: 0.06, parent: frontG});
    for (const s of [-1, 1]) { box(0.45, 1.3, 6.15, 'wood', s * 7.45, y, -3.15, {r: 0.06, parent: backG}); box(0.45, 1.3, 6.15, 'wood', s * 7.45, y, 3.15, {r: 0.06, parent: frontG}); } }

  // ── слои кучи: задние и передние половины
  const layers = []; const cFresh = new THREE.Color('#6f9a3e'), cDry = new THREE.Color('#c08a3e'), cRot = new THREE.Color('#5e4630'), cMix = new THREE.Color('#5a4232'), cWet = new THREE.Color('#3e2e22');
  for (let k = 0; k < NL; k++) { const green = k % 2 === 0, m = new THREE.MeshStandardMaterial({color: green ? '#6f9a3e' : '#c08a3e', flatShading: true, roughness: 1});
    const gb = new THREE.Group(), gf = new THREE.Group(); backG.add(gb); frontG.add(gf);
    for (const [g, z0, z1] of [[gb, -HZ0, 0], [gf, 0, HZ0]]) { const o = new THREE.Mesh(slabGeo(k, z0, z1), m); o.castShadow = o.receiveShadow = true; g.add(o); }
    // крошки на верхней поверхности: стебли/листья
    { const r = rnd(40 + k); for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * 12.6, z = (r() - 0.5) * 11.4, y = B(k + 1, x, z);
      const c = add(blob(0.35 + r() * 0.3, 90 + k * 30 + i, 0.3, 1.4, 1.6, 0.35, 1, 0), green ? 'leaf2' : 'dry', x, y + 0.05, z, {parent: z > 0 ? gf : gb, rot: [0, r() * 3, 0]}); } }
    layers.push({gb, gf, m, green}); }

  // ── срез: тепловая карта, бактерии, семена, стрелки воздуха (всё в плоскости перед z=0)
  const cutG = new THREE.Group(); cutG.position.z = 0.16; scene.add(cutG);
  const heatO = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({color: '#f2c04a', transparent: true, opacity: 0, depthWrite: false}));
  heatO.scale.set(5.6, 4.2, 1); heatO.position.set(0, 6.2, 0); heatO.renderOrder = 6; cutG.add(heatO);
  const heatI = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({color: '#e8743c', transparent: true, opacity: 0, depthWrite: false}));
  heatI.scale.set(3.4, 2.5, 1); heatI.position.set(0, 6.2, 0.05); heatI.renderOrder = 7; cutG.add(heatI);
  const bactM = new THREE.MeshBasicMaterial({color: '#fff3d6'}), bacts = [];
  { const r = rnd(7); for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 5.8, y = 6.2 + Math.sin(a) * d * 4.4;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), bactM); m.position.set(x, y, 0.1); m.renderOrder = 9; cutG.add(m); bacts.push({m, d}); } }
  bacts.sort((a, b) => a.d - b.d);
  const seedM = new THREE.MeshBasicMaterial({color: '#2b2118', transparent: true}), seeds = [];
  { const r = rnd(11); for (let i = 0; i < 16; i++) { const x = (r() - 0.5) * 11, y = 1.6 + r() * 9.2; const m = new THREE.Mesh(new THREE.CircleGeometry(0.2, 10), seedM);
    m.position.set(x, y, 0.12); m.rotation.z = r() * 3; m.renderOrder = 10; cutG.add(m); seeds.push(m); } }
  const aG = arrowGeo(4.2, 1.1), aM = new THREE.MeshBasicMaterial({color: '#4f8fe8', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const arrows = []; for (const [s, y] of [[-1, 3.2], [1, 4.9], [-1, 8.4], [1, 9.9]]) { const m = new THREE.Mesh(aG, aM); m.position.set(s * 6.6, y, 0.2); m.renderOrder = 11; cutG.add(m); arrows.push({m, s}); }

  // ── термометр для компоста: штырь + циферблат
  const dial = new THREE.Group(); dial.position.set(3, 17.6, -2.4); scene.add(dial);
  const rod = cyl(0.13, 0.13, 10.5, 'metal', 3, 12.3, -2.4, {seg: 8, mat: {smooth: true, metal: 0.5, rough: 0.4}});
  cyl(1.6, 1.6, 0.5, 'metal', 0, 0, 0, {parent: dial, seg: 24, rot: [Math.PI / 2, 0, 0], mat: {smooth: true}});
  add(new THREE.CircleGeometry(1.38, 28), 'white', 0, 0, 0.27, {parent: dial, cast: false, mat: {smooth: true}});
  for (const [a0, a1, col] of [[135, 50.6, '#4f8fe8'], [50.6, -94.5, '#e6a03c'], [-94.5, -135, '#d8402e']]) {
    const g = new THREE.RingGeometry(1.0, 1.28, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180);
    add(g, col, 0, 0, 0.31, {parent: dial, cast: false, material: new THREE.MeshBasicMaterial({color: col})}); }
  const needle = new THREE.Group(); needle.position.z = 0.38; dial.add(needle);
  box(0.14, 1.15, 0.05, 'dark', 0, 0.5, 0, {parent: needle, r: 0.02, cast: false}); cyl(0.16, 0.16, 0.08, 'dark', 0, 0, 0, {parent: needle, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});

  // ── лейка (поворачивается вокруг носика), струя
  const can = new THREE.Group(); scene.add(can);
  cyl(1.35, 1.45, 2.6, 'can', -5.2, -2.4, 0, {parent: can, seg: 16, mat: {smooth: true, metal: 0.3, rough: 0.5}});
  K.tube([[-4.2, -3.2, 0], [-2.4, -1.8, 0], [-0.4, -0.25, 0]], 0.22, 'can', {parent: can, n: 10, rs: 8});
  cyl(0.5, 0.2, 0.6, 'can', 0, 0, 0, {parent: can, seg: 12, rot: [0, 0, -Math.PI / 4]});
  add(new THREE.TorusGeometry(1.1, 0.16, 6, 14, Math.PI), 'can', -5.2, -1.0, 0, {parent: can});
  const stream = cyl(0.3, 0.12, 1, 'water', 0, 0, 0, {seg: 8, cast: false, mat: {water: true, opacity: 0.7, smooth: true}}); stream.renderOrder = 6;

  // ── пар: полупрозрачные клочья над кучей
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false, flatShading: false, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.7});
  const NW = 18, wisps = []; for (let i = 0; i < NW; i++) { const m = new THREE.Mesh(blob(0.9, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); wisps.push(m); }

  // ── у компостера: тачка с травой, мешок листьев, вилы, ведро
  { const g = new THREE.Group(); g.position.set(-13, 0, 11); g.rotation.y = 0.3; scene.add(g);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 2.4, 2.4, 4, 1, true), M('bucket', {side: DS})); tray.rotation.y = Math.PI / 4; tray.scale.set(1, 1, 0.7); tray.position.y = 3.6; tray.castShadow = true; g.add(tray);
    add(blob(2.6, 33, 0.3, 1.3, 1.25, 0.5, 0.85), 'fresh', 0, 4.6, 0, {parent: g});
    cyl(1.1, 1.1, 0.5, 'tyre', 4.4, 1.1, 0, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]});
    for (const s of [-1, 1]) K.tube([[4.4, 1.1, s * 0.4], [0, 2.6, s * 1.6], [-5.5, 3.2, s * 1.7]], 0.16, 'metal', {parent: g, n: 8, rs: 6});
    for (const s of [-1, 1]) box(0.25, 2.4, 0.25, 'metal', -2.4, 1.2, s * 1.5, {parent: g, r: 0.03}); }
  add(blob(2.8, 51, 0.25, 1.3, 1.1, 0.8, 1), 'dry', -14, 2.1, -6, {});
  { const r = rnd(3); for (let i = 0; i < 14; i++) add(blob(0.5, 300 + i, 0.35, 1.4, 1.5, 0.3, 1, 0), 'dry', -14 + (r() - 0.5) * 9, 0.15, -6 + (r() - 0.5) * 8, {cast: false, rot: [0, r() * 3, 0]}); }
  { const g = new THREE.Group(); g.position.set(9.3, 0, 4); g.rotation.set(0.05, 0, 0.22); scene.add(g);
    cyl(0.17, 0.17, 13, 'trunk', 0, 9.5, 0, {parent: g, seg: 7}); box(2.2, 0.3, 0.3, 'metal', 0, 3.0, 0, {parent: g, r: 0.05});
    for (let i = 0; i < 4; i++) cyl(0.08, 0.05, 3, 'metal', -0.8 + i * 0.53, 1.5, 0, {parent: g, seg: 5}); }
  add(blob(3.0, 66, 0.22, 1.3, 1.2, 0.55, 1.1), 'manure', 6, 0.9, 16, {}); add(blob(2.2, 67, 0.2, 1.3, 1.25, 0.42, 1.15), 'sand', -2, 0.6, 17, {});
  cyl(1.2, 1.0, 2.6, 'bucket', 12, 1.3, -6, {seg: 14, open: true, mat: {side: DS}}); add(blob(1.0, 61, 0.3, 1.3, 1, 0.45, 1), 'jarA', 12, 2.4, -6);

  // ── дача: дом, теплица, грядки, бочка, деревья, забор
  { const g = new THREE.Group(); g.position.set(-70, 0, -78); g.rotation.y = 0.35; g.scale.setScalar(10); scene.add(g); house(K, 0, -2.6, 2.6, {parent: g}); }
  const chim = K.smoke(-60, 60, -90, 6, 9);
  { const gx = 32, gz = -38, L = 44, R = 12; const g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = -0.25; scene.add(g);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 20, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({color: '#dfeef6', transparent: true, opacity: 0.38, depthWrite: false, roughness: 0.3, side: DS}));
    sh.rotation.x = -Math.PI / 2; sh.rotation.y = 0; sh.position.y = 0.2; sh.renderOrder = 5; g.add(sh);
    for (let i = 0; i <= 5; i++) { const t = add(new THREE.TorusGeometry(R + 0.12, 0.22, 6, 20, Math.PI), 'white', 0, 0.2, -L / 2 + i * L / 5, {parent: g}); }
    box(2 * R, 0.6, 0.6, 'wood', 0, 0.3, 0, {parent: g, r: 0.05});
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) add(blob(1.4, 150 + i + s * 7, 0.25, 1.3, 1, 0.8, 1), 'leaf', s * 5, 1.2, -18 + i * 9, {parent: g}); }
  for (const [x, z] of [[-32, 30], [-32, 50], [28, 34], [28, 54]]) { box(26, 2.2, 11, 'wood', x, 1.1, z, {r: 0.1}); box(24.6, 0.6, 9.6, 'soilD', x, 2.0, z, {r: 0.1, cast: false});
    for (let i = 0; i < 5; i++) { add(blob(1.3, 200 + i + x, 0.3, 1.4, 1, 0.7, 1), 'leafDark', x - 10 + i * 5, 2.9, z, {}); add(blob(0.9, 230 + i + x, 0.3, 1.4, 1, 0.5, 1), 'frost', x - 10 + i * 5, 3.75, z, {cast: false}); } }
  cyl(3.6, 3.6, 8, 'barrel', -40, 4, -24, {seg: 14}); for (const y of [1.5, 6.5]) cyl(3.72, 3.72, 0.4, 'dark', -40, y, -24, {seg: 14});
  cyl(3.3, 3.3, 0.1, 'ice', -40, 7.9, -24, {seg: 14, cast: false});
  for (const [x, z, h, s] of [[-30, -20, 28, 71], [-58, 20, 26, 72], [62, 18, 30, 73], [20, -70, 27, 74], [-95, -20, 30, 75]]) K.tree(x, 0, z, h, 11, s, {bare: true});
  for (const [x, z, s] of [[-150, -140, 13], [-128, -160, 15], [150, -150, 14], [175, -120, 12], [-180, -90, 14], [120, -190, 16], [-60, -200, 15], [10, -230, 13], [70, -215, 14]]) K.fir(x, S(x, z), z, s);
  { const r = rnd(41); for (let x = -130; x <= 160; x += 11) { const z = -130; box(1, 14, 1, 'woodDark', x, S(x, z) + 6.5, z, {r: 0.08});
      if (x < 160) for (const y of [4.5, 10]) box(11, 0.7, 0.4, 'wood', x + 5.5, S(x, z) + y, z + 0.75, {r: 0.05, rot: [0, 0, (r() - 0.5) * 0.02]}); } }

  // ── куча Жана Пена: полукупол из щепы, разрез по z=PZ (передняя половина уезжает), спираль трубы, сарай с краном
  const prof = (() => { const P = [[0, 0]]; for (let i = 0; i <= 14; i++) { const y = PH * i / 14; P.push([PR * Math.pow(Math.max(0, 1 - (y / PH) ** 2), 0.55) + 0.001, y]); } P.push([0, PH]); return P; })();
  const lathe = (front) => new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(p[0], p[1])), 26, front ? -Math.PI / 2 : Math.PI / 2, Math.PI);
  const capGeo = (left) => { const s = new THREE.Shape(); prof.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ShapeGeometry(s); if (left) g.scale(-1, 1, 1); return g; };
  const pB = new THREE.Group(), pF = new THREE.Group(); pB.position.set(PX, 0.02, PZ); pF.position.set(PX, 0.02, PZ); scene.add(pB, pF);
  add(lathe(false), 'chip', 0, 0, 0, {parent: pB, mat: {side: DS}}); add(lathe(true), 'chip', 0, 0, 0, {parent: pF, mat: {side: DS}});
  add(capGeo(false), 'chipCut', 0, 0, 0, {parent: pB, cast: false, mat: {side: DS}}); add(capGeo(true), 'chipCut', 0, 0, 0, {parent: pB, cast: false, mat: {side: DS}});
  // щепки и ветки на поверхности
  { const r = rnd(19); for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, y = r() * PH * 0.85, rr = PR * Math.pow(1 - (y / PH) ** 2, 0.55);
      const x = rr * Math.cos(a), z = rr * Math.sin(a); if (Math.abs(z) < 1.2) continue;
      const m = cyl(0.18, 0.12, 3 + r() * 3, 'bark', x, y + 0.3, z, {seg: 5, parent: z > 0 ? pF : pB, rot: [r() * 3, r() * 3, r() * 3]}); }
    for (let i = 0; i < 12; i++) { const a = r() * 6.283, d = PR + 3 + r() * 8; cyl(0.5, 0.4, 7 + r() * 5, 'bark', PX + d * Math.cos(a), 0.5, PZ + d * Math.sin(a), {seg: 6, rot: [Math.PI / 2, r() * 3, 0]}); } }
  // спираль: в задней половине — полувитки до среза, в передней — свои
  const coilB = [], coilF = [];
  for (let n = 0; n < 7; n++) for (const back of [true, false]) { const pts = [];
    for (let i = 0; i <= 16; i++) { const a = (back ? Math.PI : 0) + Math.PI * i / 16, y = 3 + (n + i / 16 * 0.5 + (back ? 0.5 : 0)) * 2.8, rr = Math.min(13, PR * Math.pow(Math.max(0, 1 - (y / PH) ** 2), 0.55) - 6);
      pts.push(new THREE.Vector3(rr * Math.cos(a), y, back ? 0.8 : rr * Math.sin(a))); }
    const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.7, 8), 'hose', 0, 0, 0, {parent: back ? pB : pF, mat: {smooth: true, rough: 0.6}}); (back ? coilB : coilF).push(m); if (!back) { pF.remove(m); m.position.set(PX, 0.02, PZ); scene.add(m); } }
  // труба к сараю и сарай
  K.pipe([[PX + PR - 2, 1.0, PZ], [PX + 44, 1.0, PZ], [PX + 44, 1.0, PZ + 20], [PX + 50, 1.0, PZ + 20]], 0.7, 'hose', {mat: {smooth: true}});
  { const g = new THREE.Group(); g.position.set(PX + 64, 0, PZ + 6); g.rotation.y = -Math.PI / 2; g.scale.setScalar(5.5); scene.add(g); house(K, 0, -2.2, 2.2, {parent: g, wall: 'stone'}); }
  K.pipe([[PX + 50, 1.0, PZ + 20], [PX + 50.6, 1.0, PZ + 20], [PX + 50.6, 9.4, PZ + 20], [PX + 50.6, 9.4, PZ + 22]], 0.4, 'metal', {mat: {smooth: true, metal: 0.4}});
  box(0.5, 0.9, 0.5, 'red', PX + 50.6, 10.1, PZ + 21.5, {r: 0.08});
  cyl(3.4, 2.8, 2.4, 'basin', PX + 50.6, 1.2, PZ + 25, {seg: 18, open: true, mat: {side: DS, metal: 0.4, smooth: true}});
  const basinW = cyl(3.15, 3.15, 0.1, 'water', PX + 50.6, 1.0, PZ + 25, {seg: 18, cast: false, mat: {water: true, opacity: 0.85, smooth: true}}); basinW.renderOrder = 6;
  const tapS = cyl(0.18, 0.18, 1, 'water', PX + 50.6, 5, PZ + 22.6, {seg: 8, cast: false, mat: {water: true, opacity: 0.8, smooth: true}}); tapS.renderOrder = 6;
  const tw = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(blob(0.6, 800 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); tw.push(m); }

  const pw = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(blob(1.6, 850 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); pw.push(m); }
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];

  const cSoil = new THREE.Color();
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    chim(t, 1);
    const fill = q.fill ?? NL, rot = sm(q.rot ?? 0), wet = sm(q.wet ?? 0), mix = sm(q.mix ?? 0);
    layers.forEach((L, k) => { const f = cl(fill - k), v = sm(f) > 0.06; L.gb.visible = L.gf.visible = v; const sc = Math.max(0.01, sm(f)), base = Y0 + k * LH; L.gb.scale.y = L.gf.scale.y = sc; L.gb.position.y = L.gf.position.y = base * (1 - sc);
      L.m.color.copy(L.green ? cFresh : cDry).lerp(cRot, rot * (L.green ? 0.55 : 0.35)).lerp(cMix, mix * 0.8).lerp(cWet, wet * 0.22); });
    // лейка
    const pr = cl(q.pour ?? 0), pin = sm(pr / 0.2), pout = sm((pr - 0.85) / 0.15), tilt = sm((pr - 0.15) / 0.2) * (1 - sm((pr - 0.75) / 0.12));
    can.visible = pr > 0.001 && pr < 0.999; can.position.set(1.5 + 12 * (1 - pin) + 12 * pout, 19 + 6 * (1 - pin) + 6 * pout, 0.5); can.rotation.z = -lerp(0.1, 0.65, tilt);
    const topY = B(NL, 1.5, 0.5) + 0.2; stream.visible = tilt > 0.85 && can.visible; stream.scale.y = Math.max(0.01, 19 - topY); stream.position.set(1.5, (19 + topY) / 2, 0.5);
    // термометр
    dial.visible = rod.visible = fill > 6.6;
    const T_ = q.temp ?? 12; needle.rotation.z = lerp(135, -135, cl(T_ / 80)) * Math.PI / 180;
    // разрез
    const cu = sm(q.cut ?? 0); frontG.visible = cu < 0.995; frontG.position.set(0, 22 * cu, 10 * cu);
    cutG.visible = cu > 0.9;
    const ht = sm(q.heat ?? 0); heatO.material.opacity = 0.2 * ht; heatI.material.opacity = 0.3 * ht; heatO.visible = heatI.visible = ht > 0.01;
    const nb = Math.round(cl(q.bact ?? 0) * bacts.length); bacts.forEach((b, i) => { b.m.visible = i < nb; });
    const sd = q.seed ?? 0, sIn = sm(sd), sOut = sm(sd - 1); seeds.forEach((m, i) => { const s = Math.max(0.01, sIn * (1 - sOut)); m.scale.set(s * 1.7, s, 1); m.visible = s > 0.02; });
    const ai = cl(q.air ?? 0); arrows.forEach(({m, s}, k) => { const v = sm(ai * 1.8 - (k % 2) * 0.3 - Math.floor(k / 2) * 0.3); m.visible = v > 0.01; m.scale.set(-s * Math.max(0.01, v), Math.max(0.01, v), 1); m.position.x = s * (6.6 + 1.2 * (1 - v)); });
    // пар над кучей
    const vap = cl(q.vap ?? 1), topH = B(NL, 0, 0);
    wisps.forEach((m, i) => { const x0 = (hash3(i, 1, 2) - 0.5) * 11, z0 = (hash3(i, 4, 2) - 0.5) * 9, u = ((t * 0.18 + hash3(i, 3, 4)) % 1 + 1) % 1;
      m.position.set(x0 + u * 2.5, topH - 1 + u * 9, z0 - u * 1.5); const v = sm(vap * 1.5) * Math.sin(Math.PI * u), sc = Math.max(0.01, (0.7 + u * 1.6) * v);
      m.scale.set(sc * 1.5, sc * 0.6, sc * 1.5); m.rotation.set(u * 2 + i, i, u); m.visible = v > 0.02 && !(cu > 0.2 && z0 > 0); });
    // куча Пена
    const pv = cl(q.pvap ?? 1); pw.forEach((m, i) => { const a = hash3(i, 5, 5) * 6.283, d = hash3(i, 6, 6) * 14, u = ((t * 0.15 + hash3(i, 8, 8)) % 1 + 1) % 1;
      m.position.set(PX + d * Math.cos(a) + u * 4, PH - 3 + u * 14, PZ + d * Math.sin(a) * 0.6 - 4); const v = pv * Math.sin(Math.PI * u), sc = Math.max(0.01, (1.4 + u * 2.4) * v); m.scale.set(sc * 1.5, sc * 0.6, sc * 1.5); m.visible = v > 0.02; });
    const pc = sm(q.pcut ?? 0); pF.visible = pc < 0.995; pF.position.set(PX - 80 * pc, 0.02 + 30 * pc, PZ - 10 * pc);
    const fl = cl(q.pflow ?? 0); tapS.visible = fl > 0.05; tapS.scale.y = Math.max(0.01, 8.8 * sm(fl * 3)); tapS.position.y = 9.6 - tapS.scale.y / 2;
    basinW.position.y = 0.4 + 1.6 * sm(fl);
    tw.forEach((m, i) => { const u = ((t * 0.25 + hash3(i, 7, 1)) % 1 + 1) % 1, v = sm(fl * 2) * Math.sin(Math.PI * u), sc = Math.max(0.01, (0.6 + u * 1.4) * v);
      m.position.set(PX + 50.6 + (hash3(i, 2, 9) - 0.5) * 4, basinW.position.y + 0.5 + u * 6, PZ + 25 + (hash3(i, 3, 9) - 0.5) * 4); m.scale.set(sc * 1.4, sc * 0.6, sc * 1.4); m.visible = v > 0.02; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
