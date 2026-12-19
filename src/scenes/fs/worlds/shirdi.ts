// @ts-nocheck
// Мир «Солнечная кухня Ширди» (19.12, «Минута знаний!»), 1 ед. = 1 м. Плоская крыша храмовой кухни (84×52, высота 10),
// на ней 73 тарелки (ряды 13+12×5), каждая — гранёный эллипс-параболоид около 5×4 м (≈16 м²), повёрнута на юг (+z) и наклонена.
// Перед каждой — приёмник на стойке, по рядам — паропровод к барабану, оттуда труба вниз в кухню. Фасад кухни открыт (разрез):
// внутри котлы с паром. Вокруг — пастельные дома с плоскими крышами, пальмы, храм с белой башней и золотым навершием, холмы.
// q: t, aim (0 тарелки лежат → 1 наведены, волной), glint (блики-лучи в приёмники 0..1), flow (пар по трубам 0..1), steam (пар из котлов 0..1),
//    count (подсветка тарелок по одной 0..1, для счёта 73), gas (баллоны газа уезжают 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
export const SKYFOLLOW = true;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
export function S(x, z) {
  const far = sm((Math.hypot(x, z) - 140) / 120);
  return far * (2.5 * vnoise(x * 0.01, 1, z * 0.01)) + sm((-z - 420) / 160) * 60 * (0.5 + 0.5 * Math.sin(x * 0.006 + 1));
}
const RH = 10, BW = 84, BD = 52, BX = 0, BZ = 0; // крыша: высота, ширина, глубина
const ROWS = [13, 12, 12, 12, 12, 12];
const DISH = []; ROWS.forEach((n, r) => { for (let i = 0; i < n; i++) DISH.push([BX + (i - (n - 1) / 2) * 6.2, RH + 0.3, BZ - 20 + r * 8.2, r, i]); });
export const T = {
  roof: [0, RH + 4, 18], dish: [DISH[66][0], RH + 3.6, DISH[66][2]], recv: [DISH[66][0], RH + 4.6, DISH[66][2] + 3.4], drum: [BW / 2 - 4, RH + 3, 6],
  kitchen: [6, 4, BD / 2 - 2], pots: [-10, 3.2, BD / 2 - 6], temple: [-70, 30, -90], gas: [60, 2, 40], pipe: [BW / 2 + 1.5, 5, 10],
};
export const CAMS = {
  far: {pos: [70, 48, 110], look: [0, 8, 0], fov: 42},
  roof: {pos: [52, 40, 82], look: [0, 10, 0], fov: 42},
  roof2: {pos: [-40, 34, 70], look: [0, 11, 0], fov: 42},
  dish: {pos: [DISH[66][0] + 10, RH + 9, DISH[66][2] + 20], look: [DISH[66][0], RH + 3, DISH[66][2]], fov: 42},
  pipes: {pos: [78, 26, 52], look: [BW / 2, 9, 8], fov: 42},
  kitchen: {pos: [8, 9, 70], look: [0, 4.5, BD / 2 - 6], fov: 42},
  crowd: {pos: [-30, 22, 110], look: [-10, 8, 0], fov: 42},
  gas: {pos: [80, 20, 96], look: [50, 4, 40], fov: 42},
  midEnd: {pos: [-19.13, 42, 89.99], look: [0, 10, 0], fov: 42},
};
export const ORBITS = {
  mid: {c: [0, 10, 0], r: [115, 92], h: [48, 32], a: [38, -12], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 900; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 400; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {wallK: '#efe3cc', wallK2: '#e3cfae', parapet: '#d9c3a0', roofT: '#cdb89a', steelP: '#6f7c8a', recv: '#2f2e33', drum: '#b9c2cc',
    pot: '#c9ced4', potD: '#8e969e', fireK: '#ff7a2a', pink: '#e9b8a8', mint: '#bcd9c4', sky2: '#b8d2e6', yel: '#f0d48a', temple: '#f6f1e6', gold: '#e0a838',
    palm: '#6a9a4a', palmT: '#9a7a54', dust: '#d8b98a', gasR: '#c8483a', tankW: '#ece7dc', road: '#b89a76', flag: '#f08a2a'});
  const {add, box, cyl, blob, cloud, M} = K;
  // ── земля: пыльная охра, холмы сзади
  { const X0 = -600, X1 = 600, Z0 = 400, Z1 = -600, st = 8, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#cfa46c'), cB = new THREE.Color('#b98f5c'), cG = new THREE.Color('#8fa456'), cH = new THREE.Color('#a9a088');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; if (i && j && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 3; z += (hash3(i, j, 2) - 0.5) * 3; }
      const y = S(x, z); P.push(x, y - 0.05, z); c.copy(cA).lerp(cB, vnoise(x * 0.03, 0, z * 0.03)).lerp(cG, 0.7 * sm((vnoise(x * 0.015, 5, z * 0.015) - 0.45) * 4)).lerp(cH, sm((y - 8) / 30)); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  const clouds = [cloud(sky, -200, 190, -500, 22, 61), cloud(sky, 120, 220, -540, 26, 62), cloud(sky, 330, 170, -460, 18, 63)];
  // двор и дорога
  box(BW + 40, 0.3, 40, 'road', 0, 0.15, BD / 2 + 20, {r: 0.1, cast: false});

  // ── здание кухни: стены, крыша с парапетом, открытый фасад первого этажа (разрез)
  box(BW, 0.6, BD, 'roofT', BX, RH - 0.3, BZ, {r: 0.1});
  box(BW, RH - 0.6, 0.8, 'wallK', BX, (RH - 0.6) / 2, BZ - BD / 2 + 0.4, {r: 0.1});
  for (const s of [-1, 1]) box(0.8, RH - 0.6, BD, 'wallK', BX + s * (BW / 2 - 0.4), (RH - 0.6) / 2, BZ, {r: 0.1});
  for (const [w, x, z, dx, dz] of [[BW, 0, -BD / 2, 0, 0.6], [BW, 0, BD / 2, 0, 0.6], [BD, -BW / 2, 0, 0.6, 0], [BD, BW / 2, 0, 0.6, 0]]) box(dz ? w : dx, 1.1, dz ? dz : w, 'parapet', BX + x, RH + 0.55, BZ + z, {r: 0.08});
  // фасад: колонны и балка, окна по бокам
  box(BW, 2.0, 0.9, 'wallK2', BX, RH - 1.6, BZ + BD / 2 - 0.45, {r: 0.1});
  for (let i = 0; i <= 8; i++) box(1.2, RH - 2.6, 1.2, 'wallK2', BX - BW / 2 + 0.6 + i * (BW - 1.2) / 8, (RH - 2.6) / 2, BZ + BD / 2 - 0.6, {r: 0.1});
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(0.25, 2.2, 3, 'glassDark', BX + s * (BW / 2 + 0.05), 5, BZ - 20 + i * 8, {r: 0.05, cast: false});
  // пол кухни и котлы рядами, газовые горелки не горят
  box(BW - 2, 0.25, BD - 2, 'concrete', BX, 0.15, BZ, {r: 0.05, cast: false});
  const vents = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = BX - 34 + i * 8.5, z = BZ + BD / 2 - 6 - r * 9;
    cyl(1.9, 1.7, 2.6, 'pot', x, 1.6, z, {seg: 16, mat: {smooth: true, metal: 0.45, rough: 0.35}}); cyl(2.0, 2.0, 0.25, 'potD', x, 3.0, z, {seg: 16, mat: {smooth: true, metal: 0.4}});
    cyl(0.12, 0.12, 2.4, 'steelP', x + 1.2, 4.2, z - 0.8, {seg: 6}); vents.push([x, 3.3, z]); }
  K.pipe([[BW / 2 - 3, 7.6, BZ + BD / 2 - 15], [-BW / 2 + 4, 7.6, BZ + BD / 2 - 15]], 0.35, 'steelP', {mat: {metal: 0.4, rough: 0.5}});
  K.pipe([[BW / 2 - 3, 7.6, BZ + BD / 2 - 6], [-BW / 2 + 4, 7.6, BZ + BD / 2 - 6]], 0.35, 'steelP', {mat: {metal: 0.4, rough: 0.5}});
  // лампы внутри
  for (let i = 0; i < 6; i++) box(2.4, 0.2, 0.5, 'lamp', BX - 30 + i * 12, RH - 2.8, BZ + 10, {r: 0.05, cast: false, mat: {emissive: 1, ei: 1.0}});

  // ── 73 тарелки: гранёный эллипс-параболоид, ось наклонена к югу (+z) и вверх
  const dishGeo = (() => { const NR = 4, NS = 16, a = 2.55, b = 2.05, f = 2.6, P = [];
    const pt = (u, ph) => { const x = a * u * Math.cos(ph), y = b * u * Math.sin(ph); return [x, y, (x * x + y * y) / (4 * f)]; };
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const u0 = i / NR, u1 = (i + 1) / NR, p0 = j / NS * 6.283, p1 = (j + 1) / NS * 6.283;
      const A = pt(u0, p0), B = pt(u1, p0), C = pt(u1, p1), D = pt(u0, p1); P.push(...A, ...C, ...B); if (i) P.push(...A, ...D, ...C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; })();
  const mirM = new THREE.MeshStandardMaterial({color: '#eef4fa', roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#dcecfa'), emissiveIntensity: 0.7, flatShading: true, side: THREE.FrontSide});
  const litM = new THREE.MeshStandardMaterial({color: '#fff1c0', roughness: 0.2, metalness: 0.2, emissive: new THREE.Color('#ffd76a'), emissiveIntensity: 0.9, flatShading: true, side: THREE.FrontSide});
  const backM = new THREE.MeshStandardMaterial({color: '#7a8796', roughness: 0.7, flatShading: true, side: THREE.BackSide});
  const N = DISH.length;
  const dM = new THREE.InstancedMesh(dishGeo, mirM, N), dL = new THREE.InstancedMesh(dishGeo, litM, N), dB = new THREE.InstancedMesh(dishGeo, backM, N);
  dM.castShadow = dB.castShadow = true; scene.add(dM, dL, dB); dL.count = 0;
  const frameG = new THREE.TorusGeometry(1, 0.05, 4, 16);
  const frames = new THREE.InstancedMesh(frameG, M('steelP'), N); scene.add(frames);
  for (const [x, y, z] of DISH) { box(0.25, 1.6, 0.25, 'steelP', x, y + 0.8, z - 0.2, {r: 0.03}); box(1.8, 0.2, 0.25, 'steelP', x, y + 0.1, z - 0.2, {r: 0.03, cast: false});
    // приёмник на стойке перед тарелкой
    box(0.18, 3.6, 0.18, 'steelP', x, y + 1.8, z + 3.6, {r: 0.03}); cyl(0.34, 0.34, 0.8, 'recv', x, y + 3.9, z + 3.4, {seg: 10, rot: [Math.PI / 2, 0, 0]}); }
  // паропроводы по рядам (у приёмников) → коллектор вдоль края → барабан → вниз в кухню
  ROWS.forEach((n, r) => { const z = BZ - 20 + r * 8.2 + 3.4, x0 = -(n - 1) / 2 * 6.2; K.pipe([[x0, RH + 4.4, z], [BW / 2 - 4, RH + 4.4, z]], 0.16, 'steelP', {mat: {metal: 0.4, rough: 0.5}, cast: false}); });
  K.pipe([[BW / 2 - 4, RH + 4.4, BZ - 16.6], [BW / 2 - 4, RH + 4.4, 25.6]], 0.28, 'steelP', {mat: {metal: 0.4, rough: 0.5}});
  const drumY = RH + 2.6; { const m = cyl(1.3, 1.3, 9, 'drum', BW / 2 - 4, drumY, 6, {seg: 16, rot: [Math.PI / 2, 0, 0], mat: {smooth: true, metal: 0.45, rough: 0.35}}); }
  for (const z of [2.5, 9.5]) box(0.4, 2, 0.4, 'steelP', BW / 2 - 4, RH + 1, z, {r: 0.04});
  const down = K.pipe([[BW / 2 - 4, drumY, 10.6], [BW / 2 + 1.5, drumY, 10.6], [BW / 2 + 1.5, 7.6, 10.6], [BW / 2 + 1.5, 7.6, 20], [BW / 2 - 3, 7.6, 20]], 0.38, 'steelP', {mat: {metal: 0.4, rough: 0.5}, bend: 0.8});
  const flowPts = [[BW / 2 - 4, RH + 4.4, -16.6], [BW / 2 - 4, RH + 4.4, 6], [BW / 2 - 4, drumY, 10.6], [BW / 2 + 1.5, drumY, 10.6], [BW / 2 + 1.5, 7.6, 10.6], [BW / 2 + 1.5, 7.6, 20], [BW / 2 - 3, 7.6, 20], [-BW / 2 + 4, 7.6, 20]];
  const flowC = new THREE.CatmullRomCurve3(flowPts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.1);
  const dotM = new THREE.MeshBasicMaterial({color: '#fff3d0'}); const dots = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), dotM); m.renderOrder = 6; scene.add(m); dots.push(m); }
  // лучи-блики: от тарелок первого ряда к приёмникам
  const bM = new THREE.MeshBasicMaterial({color: '#fff1c8', transparent: true, opacity: 0, depthWrite: false});
  const up = new THREE.Vector3(0, 1, 0);
  DISH.forEach(([x, y, z], k) => { if (k % 2) return; const a = new THREE.Vector3(x, y + 1.9, z + 0.4), b = new THREE.Vector3(x, y + 3.9, z + 3.0), L = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.15, 1.3, L, 8, 1, true); g.translate(0, L / 2, 0); const o = new THREE.Mesh(g, bM); o.position.copy(a); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.renderOrder = 8; scene.add(o); });
  // пар из котлов (через открытый фасад) и из клапана на барабане
  const steams = vents.filter((_, i) => i % 2 === 0).map(([x, y, z]) => K.smoke(x, y, z, 5, 1.4));
  const vSteam = K.smoke(BW / 2 - 4, drumY + 1.4, 6, 6, 2.2);

  // ── газовые баллоны во дворе (уезжают — экономия)
  const gasG = new THREE.Group(); scene.add(gasG);
  box(10, 1.2, 4.6, 'steelP', 0, 1.2, 0, {parent: gasG, r: 0.2}); for (let i = 0; i < 4; i++) box(0.9, 1.4, 0.9, 'tyre', -3.5 + i * 2.3 + (i > 1 ? 0.6 : 0), 0.7, 2.4, {parent: gasG, r: 0.3});
  for (let i = 0; i < 4; i++) box(0.9, 1.4, 0.9, 'tyre', -3.5 + i * 2.3 + (i > 1 ? 0.6 : 0), 0.7, -2.4, {parent: gasG, r: 0.3});
  for (let i = 0; i < 12; i++) cyl(0.45, 0.45, 1.6, 'gasR', -4.2 + (i % 6) * 1.6, 2.6, -1.1 + Math.floor(i / 6) * 2.2, {parent: gasG, seg: 10, mat: {smooth: true}});
  box(3.2, 2.8, 4.4, 'white', 6.4, 2.2, 0, {parent: gasG, r: 0.3}); box(0.2, 1.2, 3.4, 'glassDark', 8.05, 2.8, 0, {parent: gasG, r: 0.05, cast: false});
  const GAS0 = [58, 0, 42];

  // ── город: пастельные дома с плоскими крышами, пальмы, храм
  const houseC = ['pink', 'mint', 'sky2', 'yel', 'wallK', 'wallK2'];
  const hs = (x, z, w, d, h, ry, k) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.2, z); g.rotation.y = ry; scene.add(g);
    box(w, h, d, houseC[k % 6], 0, h / 2, 0, {parent: g, r: 0.2}); box(w + 0.4, 0.8, d + 0.4, 'parapet', 0, h + 0.2, 0, {parent: g, r: 0.1});
    for (let fl = 0; fl < Math.floor(h / 3.4); fl++) for (let i = 0; i < Math.max(1, Math.floor(w / 4)); i++) box(1.2, 1.5, 0.2, 'glassDark', -w / 2 + 2 + i * 4, 2 + fl * 3.4, d / 2 + 0.05, {parent: g, r: 0.05, cast: false});
    if (k % 3 === 0) cyl(0.6, 0.6, 1.6, 'tankW', w / 4, h + 1.3, 0, {parent: g, seg: 10}); };
  { const r = rnd(5); let k = 0;
    for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = lerp(70, 170, r()), x = d * Math.cos(a), z = d * Math.sin(a) - 30; if (z > 10) continue; if (Math.hypot(x + 70, z + 90) < 30) continue;
      hs(x, z, 8 + r() * 10, 8 + r() * 8, 4 + Math.floor(r() * 3) * 3.4, (r() - 0.5) * 0.3, k++); } }
  { const r = rnd(23); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = lerp(52, 150, r()), x = d * Math.cos(a), z = d * Math.sin(a) - 10; if (z > 10) continue; if (Math.hypot(x + 70, z + 90) < 28) continue;
    K.tree(x, S(x, z), z, 7 + r() * 4, 3 + r() * 1.5, 500 + i, {leafA: 'leafDark', leafB: 'leaf'}); } }
  const palm = (x, z, h, s) => { const y0 = S(x, z); K.tube([[x, y0, z], [x + 0.8, y0 + h * 0.5, z + 0.3], [x + 1.4, y0 + h, z]], 0.32, 'palmT', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + s; const m = add(new THREE.ConeGeometry(0.9, 6, 4), 'palm', x + 1.4 + 2.6 * Math.cos(a), y0 + h - 0.6, z + 2.6 * Math.sin(a), {cast: true});
      m.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); m.scale.set(1, 1, 0.35); } };
  for (const [x, z, h] of [[-50, 34, 11], [52, -36, 12], [-60, -20, 10], [-62, 52, 12], [95, -10, 12], [-100, 10, 11]]) palm(x, z, h, x * 0.1);
  // храм: ступенчатое основание, белая башня-шикхара, золотое навершие, флаг
  { const [x, , z] = [-70, 0, -90]; box(40, 4, 30, 'temple', x, 2, z, {r: 0.3}); box(30, 8, 22, 'temple', x, 8, z, {r: 0.3});
    for (let i = 0; i < 6; i++) cyl(9 - i * 1.3, 10 - i * 1.3, 4.6, 'temple', x, 12 + 2.3 + i * 4.6, z, {seg: 8});
    cyl(0.2, 3.2, 3, 'gold', x, 12 + 6 * 4.6 + 1.5, z, {seg: 8, mat: {metal: 0.6, rough: 0.35}}); add(new THREE.SphereGeometry(1.4, 10, 8), 'gold', x, 12 + 6 * 4.6 + 3.6, z, {mat: {metal: 0.6, rough: 0.35}});
    cyl(0.12, 0.12, 6, 'steelP', x + 2, 12 + 6 * 4.6 + 5, z, {seg: 5}); box(3, 1.6, 0.1, 'flag', x + 3.6, 12 + 6 * 4.6 + 7, z, {r: 0.02});
    for (const s of [-1, 1]) { cyl(3.6, 4, 10, 'temple', x + s * 22, 5, z + 8, {seg: 8}); add(new THREE.SphereGeometry(3.8, 10, 6, 0, 6.283, 0, Math.PI / 2), 'temple', x + s * 22, 10, z + 8); add(new THREE.SphereGeometry(0.7, 8, 6), 'gold', x + s * 22, 14.2, z + 8, {mat: {metal: 0.6}}); } }

  const v3 = new THREE.Vector3(), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.6 + 0.2 * i); });
    const aim = q.aim ?? 1, cnt = cl(q.count ?? 0); let lit = 0;
    DISH.forEach(([x, y, z, r, i], k) => { const a = sm(aim * 1.6 - (r * 0.08 + i * 0.03));
      E.set(lerp(-Math.PI / 2 + 0.05, -0.55, a), 0, 0); Q.setFromEuler(E); v3.set(x, y + 1.9, z); Mx.compose(v3, Q, one); dM.setMatrixAt(k, Mx); dB.setMatrixAt(k, Mx);
      sc.set(2.6, 2.1, 1); Mx.compose(v3, Q, sc); frames.setMatrixAt(k, Mx);
      if (k < cnt * N) { Mx.compose(v3, Q, one); dL.setMatrixAt(lit++, Mx); } });
    dM.instanceMatrix.needsUpdate = dB.instanceMatrix.needsUpdate = frames.instanceMatrix.needsUpdate = true; dL.count = lit; dL.instanceMatrix.needsUpdate = true;
    bM.opacity = 0.32 * sm(q.glint ?? 0) * (0.85 + 0.15 * Math.sin(t * 3));
    const fl = cl(q.flow ?? 0); dots.forEach((d, i) => { const u = ((i / dots.length + t * 0.05) % 1 + 1) % 1; flowC.getPointAt(u, d.position); d.position.z += 0.5; d.visible = fl > 0.02; d.scale.setScalar(Math.max(0.01, sm(fl * 2))); });
    const st = cl(q.steam ?? 0); steams.forEach((f) => f(t, st)); vSteam(t, st * 0.8);
    const gs = sm(q.gas ?? 0); gasG.position.set(GAS0[0] + 90 * gs, 0, GAS0[2] + 30 * gs);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
