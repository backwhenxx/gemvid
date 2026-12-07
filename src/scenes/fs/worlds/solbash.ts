// @ts-nocheck
// Мир «Как устроена солнечная башня» (07.12, Энциклопедия!): Атакама, Серро-Доминадор (1 ед. ≈ 4–6 м, башня утрирована).
// Структура — как kyariz.ts. В центре башня с приёмником, вокруг кольца зеркал (InstancedMesh, наводятся на приёмник),
// перед башней — энергоблок: два бака соли в разрезе (передняя половина снята), трубы на башне, парогенератор, машзал с открытым фасадом,
// воздушный конденсатор с вентиляторами. Справа вдали — поле панелей, сзади Анды со снегом.
// q: t, aim (0 зеркала лежат → 1 наведены, волной от центра), glow (свечение приёмника), beam (лучи), sw (качание солнца −1..1),
//    ray (выделенный луч от ближнего зеркала 0..1), flow (соль течёт по трубам), hot (уровень горячего бака 0..1), steam (пар/турбина),
//    birds (пролёт птиц 0..1).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
export function S(x, z) {
  const r = Math.hypot(x, z), flat = 0.12 + 0.6 * sm((r - 90) / 60);
  const mtn = sm((-z - 170) / 90) * (38 + 34 * vnoise(x * 0.012, 2, z * 0.012)) + 6 * sm((-z - 150) / 40) * vnoise(x * 0.05, 4, z * 0.05);
  const side = sm((Math.abs(x) - 190) / 70) * (10 + 8 * vnoise(x * 0.03, 6, z * 0.03));
  return flat * (vnoise(x * 0.05, 1, z * 0.05) - 0.5) * 2 + mtn + side;
}
const H = 34, RT = 2.9, RY = H + 3; // верх ствола, радиус приёмника, центр приёмника
const RCV = new THREE.Vector3(0, RY, 0);
const TC = [-6, 13], TH_ = [8, 13], TR = 4.6, TK = 7; // баки: холодный, горячий; радиус, высота
const inBlock = (x, z) => x > -16 && x < 40 && z > -8 && z < 28;
// раскладка зеркал (общая для T, CAMS и build)
const MIR = [];
{ for (let r = 13, k = 0; r <= 72; r += 3.0, k++) { const n = Math.floor(2 * Math.PI * r / 3.3);
    for (let i = 0; i < n; i++) { const a = (i + (k % 2) * 0.5) / n * Math.PI * 2, x = r * Math.cos(a), z = r * Math.sin(a);
      if (inBlock(x, z)) continue; MIR.push([x, S(x, z) + 1.75, z, r]); } } }
const near = (px, pz) => MIR.reduce((b, m) => (Math.hypot(m[0] - px, m[2] - pz) < Math.hypot(b[0] - px, b[2] - pz) ? m : b), MIR[0]);
const MS = near(-22, 6); // «наше» зеркало для крупного плана
const COL = {ground: '#d8a47a', tower: '#ddd5c8', towerDark: '#b9b0a3', rcv: '#3b3533', tank: '#e4e0d8', cut: '#6a5f55', saltC: '#8fb0c9', saltH: '#ff9a48',
  pipeC: '#6f93b8', pipeH: '#c8643a', hall: '#e9e2d4', hallDark: '#b8ad9c', roof: '#8e9aa4', turb: '#5f8a6e', gen: '#c9a43a', steel: '#8a949e', mirror: '#bcd6ee',
  frame: '#4c535c', pv: '#2f4a73', red: '#ff4a3a', truck: '#f2f0ea', truck2: '#e0b040', bird: '#2a2624', spark: '#ffc060', dotC: '#d8ecff', dotH: '#ffd08a', road: '#b98d6a'};
export const T = {
  tower: [0, 20, 3.2], recv: [0, RY + 1, RT], top: [0, H + 6.5, 0], mir: [MS[0], MS[1] + 0.2, MS[2]], field: [-34, 2, -26],
  coldT: [TC[0], 2.2, TC[1] + 0.1], hotT: [TH_[0], 3.2, TH_[1] + 0.1], coldP: [-0.9, 16, 3.6], hotP: [0.9, 24, 3.6],
  turb: [25, 2.6, 12.5], sg: [14.6, 2.2, 13.5], steam: [27, 10.5, 9], birds: [-4, 31, 8], pv: [130, 1, -20],
};
const mc = (dx, dy, dz, lx, ly, lz) => ({pos: [MS[0] + dx, MS[1] + dy, MS[2] + dz], look: [MS[0] + lx, MS[1] + ly, MS[2] + lz], fov: 42});
export const CAMS = {
  hook: {pos: [-34, 4.5, 40], look: [0, 30, 0], fov: 46},
  hook2: {pos: [-28, 9, 50], look: [0, 27, 0], fov: 46},
  wide: {pos: [30, 120, 150], look: [0, 6, -18], fov: 46},
  mirror: mc(-17, 4.5, 15, 12, 10, -6),
  mirror2: mc(-6, 1.4, 5, 10, 12, -3),
  recv: {pos: [-15, 40, 21], look: [0, 35.5, 0], fov: 40},
  pipes: {pos: [10, 16, 34], look: [0, 13, 4], fov: 42},
  temps: {pos: [8, 9, 44], look: [1, 6, 8], fov: 44},
  tanks: {pos: [1, 9, 52], look: [1, 3, 12], fov: 46},
  hall: {pos: [31, 7, 38], look: [21, 3.5, 11], fov: 44},
  night: {pos: [-46, 26, 86], look: [2, 16, 0], fov: 44},
  night2: {pos: [-40, 20, 70], look: [4, 14, 4], fov: 44},
  birds: {pos: [-30, 24, 42], look: [0, 32, 2], fov: 46},
  birds2: {pos: [-24, 27, 36], look: [0, 33, 2], fov: 44},
  end: {pos: [-58, 24, 96], look: [0, 20, -4], fov: 44},
  cover: {pos: [-36, 6, 46], look: [0, 27, 0], fov: 46},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 160; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 300; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud} = K;

  // ── рельеф: красноватая Атакама → бурые холмы → Анды со снегом
  const cA = new THREE.Color('#dcab80'), cB = new THREE.Color('#c98f66'), cRock = new THREE.Color('#a9806a'), cFar = new THREE.Color('#b58c7c'), cSnow = new THREE.Color('#f4f6fa');
  const tMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  { const X0 = -320, X1 = 320, Z0 = 150, Z1 = -340, step = 2.5, nx = Math.round((X1 - X0) / step), nz = Math.round((Z0 - Z1) / step), P = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz);
      if (i && j && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 0.8; z += (hash3(i, j, 2) - 0.5) * 0.8; }
      const y = S(x, z); P.push(x, y, z);
      const sl = Math.abs(S(x + 1, z) - S(x - 1, z)) + Math.abs(S(x, z + 1) - S(x, z - 1));
      c.copy(cA).lerp(cB, hash3(i, j, 4) * 0.7).lerp(cRock, sm(sl - 0.6) * 0.6).lerp(cFar, sm((y - 14) / 20) * 0.6).lerp(cSnow, sm((y - 52) / 8));
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, tMat); m.receiveShadow = true; scene.add(m); }
  const clouds = [cloud(sky, -70, 70, -190, 5, 61), cloud(sky, 50, 82, -210, 6, 62), cloud(sky, 120, 64, -170, 4, 63)];
  // камни по пустыне (вне поля)
  { const r = rnd(51); for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = lerp(76, 140, r()), x = d * Math.cos(a), z = d * Math.sin(a); if (x > 90 && Math.abs(z) < 70) continue; add(blob(0.5 + r() * 0.9, 900 + i, 0.3, 1.3, 1.3, 0.7, 1), 'cut', x, S(x, z) + 0.1, z, {cast: false}); } }

  // ── башня: бетонный ствол, площадки, приёмник, корона, огни
  cyl(2.45, 3.2, H, 'tower', 0, H / 2, 0, {seg: 16});
  for (const y of [11, 22]) cyl(3.25 - y * 0.023, 3.25 - y * 0.023, 0.5, 'towerDark', 0, y, 0, {seg: 16});
  cyl(3.3, 3.3, 0.8, 'towerDark', 0, H + 0.1, 0, {seg: 24});
  const rcvM = new THREE.MeshStandardMaterial({color: COL.rcv, roughness: 0.7, flatShading: true, emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0});
  add(new THREE.CylinderGeometry(RT, RT, 6, 36, 1, true), 'rcv', 0, RY, 0, {material: rcvM});
  { const g = new THREE.BoxGeometry(0.22, 6, 0.2); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; add(g, 'rcv', (RT + 0.08) * Math.sin(a), RY, (RT + 0.08) * Math.cos(a), {material: rcvM, rot: [0, a, 0], cast: false}); } }
  cyl(3.2, 3.2, 0.6, 'towerDark', 0, RY + 3.3, 0, {seg: 24});
  cyl(2.0, 2.6, 2.4, 'tower', 0, RY + 4.8, 0, {seg: 16});
  cyl(0.12, 0.12, 2.2, 'steel', 0, RY + 7.1, 0, {seg: 6});
  const redL = []; for (const [x, z] of [[0, 0], [2.2, 0], [-2.2, 0]]) redL.push(add(new THREE.SphereGeometry(0.28, 8, 6), 'red', x, x ? RY + 6.1 : RY + 8.3, z, {cast: false, mat: {emissive: true, ei: 0.9}}));
  // лестница-шахта сбоку (тёмная полоса)
  box(0.9, H - 1, 0.5, 'towerDark', 0, H / 2, -2.85 - 0.25, {r: 0.05});

  // ── зеркала: стойки (статично) + зеркало (наводится). Верх (+y) — зеркальный, остальное — рама
  const N = MIR.length, mirG = new THREE.BoxGeometry(2.5, 0.08, 1.9);
  const mTop = new THREE.MeshStandardMaterial({color: COL.mirror, roughness: 0.22, metalness: 0.1, emissive: new THREE.Color('#9cc4ea'), emissiveIntensity: 0.12, flatShading: true});
  const mFr = new THREE.MeshStandardMaterial({color: COL.frame, roughness: 0.8, flatShading: true});
  const mirs = new THREE.InstancedMesh(mirG, [mFr, mFr, mTop, mFr, mFr, mFr], N); mirs.castShadow = true; mirs.receiveShadow = true; scene.add(mirs);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.18, 1.0, 6), mFr, N); posts.castShadow = true; scene.add(posts);
  { const mm = new THREE.Matrix4(); MIR.forEach((m, i) => { mm.makeTranslation(m[0], m[1] - 0.95 + 0.06, m[2]); posts.setMatrixAt(i, mm); }); posts.instanceMatrix.needsUpdate = true; }
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion(), M4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3();
  const sun0 = new THREE.Vector3(-11, 17, 13).normalize(), sun = new THREE.Vector3();
  const setMirrors = (aim, sw) => {
    sun.copy(sun0).applyAxisAngle(up, sw * 0.45); sun.y += sw * 0.1; sun.normalize();
    for (let i = 0; i < N; i++) { const m = MIR[i], a = sm(aim * 1.8 - (m[3] - 13) / 59 * 0.8);
      v1.set(-m[0], RY - m[1], -m[2]).normalize().add(sun).normalize(); // биссектриса: на солнце и на приёмник
      v2.copy(up).lerp(v1, a).normalize(); qq.setFromUnitVectors(up, v2); pp.set(m[0], m[1], m[2]); M4.compose(pp, qq, one); mirs.setMatrixAt(i, M4); }
    mirs.instanceMatrix.needsUpdate = true; };

  // ── лучи: тонкие конусы от зеркал к приёмнику (общий материал), выделенный луч «зайчик»
  const bM = new THREE.MeshBasicMaterial({color: '#fff1c8', transparent: true, opacity: 0, depthWrite: false});
  const beamTo = (m, r0, mat, seedy) => { const a = new THREE.Vector3(m[0], m[1] + 0.1, m[2]), b = new THREE.Vector3(0.6 * Math.sin(seedy), RY + 1.6 * Math.cos(seedy * 1.7), 0.6 * Math.cos(seedy)), L = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.12, r0, L, 6, 1, true); g.translate(0, L / 2, 0);
    const o = new THREE.Mesh(g, mat); o.position.copy(a); o.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize()); o.renderOrder = 8; scene.add(o); return o; };
  { const r = rnd(7); for (let i = 0; i < 30; i++) { const m = MIR[Math.floor(r() * N)]; if (m[2] < -20 && r() < 0.6) continue; beamTo(m, 0.9, bM, i * 1.3); } }
  const rM = new THREE.MeshBasicMaterial({color: '#fff6d8', transparent: true, opacity: 0.45, depthWrite: false});
  const ray = beamTo(MS, 1.1, rM, 0.4);

  // ── трубы соли по башне: холодная вверх (слева), горячая вниз (справа)
  const pC = K.pipe([[TC[0], 1.2, TC[1] - TR - 0.1], [TC[0], 1.2, 5], [-0.9, 1.2, 5], [-0.9, 1.2, 3.6], [-0.9, H - 0.5, 3.6], [-0.9, RY - 2, 3.2]], 0.34, 'pipeC', {bend: 0.6});
  const pH = K.pipe([[0.9, RY - 2, 3.2], [0.9, H - 0.5, 3.6], [0.9, 1.2, 3.6], [0.9, 1.2, 5], [TH_[0], 1.2, 5], [TH_[0], 1.2, TH_[1] - TR - 0.1]], 0.34, 'pipeH', {bend: 0.6});
  for (let y = 4; y < H; y += 5) box(2.6, 0.18, 0.9, 'steel', 0, y, 3.2, {r: 0.03, cast: false});
  const NDt = 26, dC = [], dH = [], dS = [];
  const dotG = new THREE.SphereGeometry(0.26, 8, 6), dmC = new THREE.MeshBasicMaterial({color: COL.dotC}), dmH = new THREE.MeshBasicMaterial({color: COL.dotH});
  for (let i = 0; i < NDt; i++) { for (const [arr, mm] of [[dC, dmC], [dH, dmH]]) { const d = new THREE.Mesh(dotG, mm); d.renderOrder = 6; scene.add(d); arr.push(d); } }

  // ── баки соли в разрезе (передняя половина снята)
  const tankSalt = (cx, cz, col, emi) => {
    cyl(TR + 0.5, TR + 0.6, 0.5, 'towerDark', cx, 0.25, cz, {seg: 28});
    cyl(TR, TR, TK, 'tank', cx, 0.5 + TK / 2, cz, {seg: 28, open: true, ts: Math.PI / 2, tl: Math.PI, mat: {side: THREE.DoubleSide}});
    add(new THREE.ConeGeometry(TR + 0.15, 1.3, 28, 1, true, Math.PI / 2, Math.PI), 'roof', cx, 0.5 + TK + 0.65, cz, {mat: {side: THREE.DoubleSide}});
    for (const s of [-1, 1]) box(0.34, TK + 0.05, 0.34, 'cut', cx + s * TR, 0.5 + TK / 2, cz, {r: 0.04});
    for (let k = 1; k < 4; k++) add(new THREE.TorusGeometry(TR + 0.05, 0.06, 4, 28, Math.PI), 'cut', cx, 0.5 + k * TK / 4, cz, {rot: [Math.PI / 2, 0, Math.PI], cast: false});
    const g = new THREE.Group(); g.position.set(cx, 0.52, cz); scene.add(g);
    const sm_ = new THREE.MeshStandardMaterial({color: col, roughness: 0.5, side: THREE.DoubleSide, emissive: new THREE.Color(col), emissiveIntensity: emi});
    const wall = new THREE.CylinderGeometry(TR - 0.18, TR - 0.18, 1, 28, 1, true, Math.PI / 2, Math.PI); wall.translate(0, 0.5, 0); g.add(new THREE.Mesh(wall, sm_));
    const face = new THREE.PlaneGeometry(2 * (TR - 0.18), 1); face.translate(0, 0.5, 0.04); g.add(new THREE.Mesh(face, sm_));
    const top = new THREE.Mesh(new THREE.CircleGeometry(TR - 0.18, 28, 0, Math.PI), sm_); top.rotation.x = -Math.PI / 2; top.position.y = 1; g.add(top);
    return g; };
  const gC = tankSalt(TC[0], TC[1], COL.saltC, 0.08), gH = tankSalt(TH_[0], TH_[1], COL.saltH, 0.35);

  // ── парогенератор, машзал (без фасада), турбина, конденсатор с вентиляторами
  cyl(1.0, 1.0, 4.2, 'steel', 15, 2.2, 13, {seg: 14, rot: [Math.PI / 2, 0, 0]});
  for (const z of [11.6, 14.4]) box(0.3, 1.2, 0.3, 'towerDark', 15, 0.6, z, {r: 0.03});
  K.pipe([[TH_[0] + TR + 0.05, 1.6, TH_[1]], [14, 1.6, TH_[1]]], 0.26, 'pipeH');
  K.pipe([[15, 3.1, 13], [15, 4.6, 13], [17.4, 4.6, 13]], 0.24, 'steel');
  const HX = 25, HZ = 12; // центр машзала
  box(15, 0.3, 10, 'hallDark', HX, 0.15, HZ, {r: 0.04});
  box(15, 8, 0.4, 'hall', HX, 4.3, HZ - 5, {r: 0.05});
  for (const s of [-1, 1]) box(0.4, 8, 10, 'hall', HX + s * 7.3, 4.3, HZ, {r: 0.05});
  box(15.6, 0.5, 10.6, 'roof', HX, 8.55, HZ, {r: 0.06});
  for (let i = 0; i < 5; i++) box(1.6, 1.1, 0.12, 'glass', HX - 5.6 + i * 2.8, 6.2, HZ - 4.72, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}});
  for (const s of [-1, 1]) box(0.12, 1.1, 1.6, 'glass', HX + s * 7.54, 6.2, HZ + 1, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}});
  cyl(1.45, 1.15, 6, 'turb', HX - 2.2, 2.0, HZ, {seg: 16, rot: [0, 0, Math.PI / 2]});
  box(3.2, 2.8, 2.6, 'gen', HX + 3.8, 1.75, HZ, {r: 0.2});
  const shaft = new THREE.Group(); shaft.position.set(HX + 1.6, 2.0, HZ); scene.add(shaft);
  cyl(0.45, 0.45, 1.4, 'steel', 0, 0, 0, {parent: shaft, seg: 10, rot: [0, 0, Math.PI / 2]});
  for (let k = 0; k < 4; k++) box(1.42, 0.18, 0.2, k % 2 ? 'red' : 'gen', 0, 0.38 * Math.cos(k * Math.PI / 2), 0.38 * Math.sin(k * Math.PI / 2), {parent: shaft, r: 0.03, rot: [k * Math.PI / 2, 0, 0], cast: false});
  K.pipe([[17.4, 4.6, 13], [HX - 5.4, 4.6, 13], [HX - 5.4, 3.0, 12.5]], 0.24, 'steel');
  box(1.2, 2.4, 1.2, 'steel', HX + 4.8, 9.9, HZ - 3, {r: 0.1});
  const steam = K.smoke(HX + 4.8, 11.2, HZ - 3, 7, 1.3);
  // конденсатор: стол на ногах позади зала, вентиляторы
  const CX = 25, CZ = -2.5; box(16, 1.2, 7, 'steel', CX, 7.4, CZ, {r: 0.08});
  for (const x of [-7.5, -2.5, 2.5, 7.5]) for (const z of [-3, 3]) box(0.4, 6.8, 0.4, 'frame', CX + x, 3.45, CZ + z * 0.95, {r: 0.04});
  const fans = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(CX - 6 + i * 4, 8.1, CZ); scene.add(g); cyl(1.75, 1.75, 0.18, 'frame', 0, 0, 0, {parent: g, seg: 20, open: false});
    for (let k = 0; k < 3; k++) box(3.0, 0.08, 0.45, 'steel', 0, 0.15, 0, {parent: g, r: 0.02, rot: [0, k * Math.PI / 3, 0], cast: false}); fans.push(g); }
  // бытовые мелочи: пикапы, мойщик зеркал, щитовые, вагончик
  box(3.6, 1.5, 1.8, 'truck', 34, 0.95, 22, {r: 0.25}); box(1.6, 1.0, 1.7, 'truck', 32.6, 2.0, 22, {r: 0.2});
  box(3.6, 1.5, 1.8, 'truck2', -12, 0.95, 24, {r: 0.25, rot: [0, 0.3, 0]});
  { const wash = new THREE.Group(); wash.position.set(-14, S(-14, -6), -6); wash.rotation.y = 1.2; scene.add(wash); box(4.4, 1.4, 2.0, 'truck', 0, 1.1, 0, {parent: wash, r: 0.2}); cyl(0.8, 0.8, 2.8, 'tank', -0.5, 2.4, 0, {parent: wash, seg: 12, rot: [0, 0, Math.PI / 2]}); }
  for (const [x, z] of [[38, 4], [38, 7]]) box(2.0, 2.4, 1.6, 'hallDark', x, 1.2, z, {r: 0.08});
  box(6, 2.8, 3, 'hall', -10, 1.5, 22, {r: 0.1}); for (const dx of [-1.6, 1.0]) box(1.0, 0.8, 0.1, 'glass', -10 + dx, 1.9, 23.52, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.9}});
  // поле солнечных панелей справа вдали
  { const rowG = new THREE.BoxGeometry(3.4, 0.12, 70); for (let i = 0; i < 16; i++) { const x = 100 + i * 5.2; add(rowG, 'pv', x, S(x, -15) + 1.4, -15, {rot: [0, 0, 0.45], cast: false}); } }

  // ── птицы: три «галочки» летят к башне, в лучах вспыхивают и оставляют дымный след
  const birdM = new THREE.MeshStandardMaterial({color: COL.bird, roughness: 1, flatShading: true});
  const sparkM = new THREE.MeshBasicMaterial({color: COL.spark});
  const BP = [[-46, 29, 12, 12, 34, 4, -9], [-50, 32, 6, 14, 35, -2, -7], [-42, 27, 17, 10, 31, 9, -11]]; // старт, финиш, x вспышки
  const birds = BP.map((b, i) => { const g = new THREE.Group(); scene.add(g); const wings = [];
    for (const s of [-1, 1]) { const w = new THREE.Group(); g.add(w); add(new THREE.BoxGeometry(1.0, 0.07, 0.34), 'bird', s * 0.5, 0, 0, {parent: w, material: birdM, cast: false}); wings.push([w, s]); }
    add(new THREE.BoxGeometry(0.3, 0.16, 0.6), 'bird', 0, 0, 0, {parent: g, material: birdM, cast: false});
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), sparkM); scene.add(spark);
    const trail = []; for (let k = 0; k < 9; k++) trail.push(add(blob(0.36, 300 + i * 10 + k, 0.2, 1.5), 'smoke', 0, 0, 0, {cast: false, recv: false}));
    return {g, wings, spark, trail, b}; });
  const bpos = (b, u, o) => o.set(lerp(b[0], b[3], u), lerp(b[1], b[4], u) - (u > 0 ? 0 : 0), lerp(b[2], b[5], u));
  const bv = new THREE.Vector3();

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const aim = q.aim ?? 1; setMirrors(aim, q.sw ?? 0);
    const glow = q.glow ?? 1; rcvM.emissiveIntensity = 1.25 * sm(glow); rcvM.color.set(COL.rcv).lerp(new THREE.Color('#ffcf8a'), sm(glow) * 0.6);
    bM.opacity = 0.1 * sm(q.beam ?? glow) * (0.85 + 0.15 * Math.sin(t * 3.1));
    const ry = q.ray ?? 0; ray.visible = ry > 0.01; ray.scale.set(1, Math.max(0.01, sm(ry)), 1);
    // соль по трубам: чистая функция t
    const fl = q.flow ?? 1;
    for (let i = 0; i < NDt; i++) { const u = ((i / NDt + t * 0.07) % 1 + 1) % 1;
      dC[i].position.copy(pC.userData.curve.getPointAt(u)).add(bv.set(0, 0, 0.36)); dH[i].position.copy(pH.userData.curve.getPointAt(u)).add(bv.set(0, 0, 0.36));
      const sc = Math.max(0.01, sm(fl * 2)); dC[i].scale.setScalar(sc); dH[i].scale.setScalar(sc); dC[i].visible = dH[i].visible = fl > 0.02; }
    // уровни баков
    const hot = Math.min(1, Math.max(0, q.hot ?? 0.55)), cold = Math.min(1, Math.max(0.04, 1.02 - hot));
    gH.visible = hot > 0.015; gH.scale.y = Math.max(0.01, hot * (TK - 0.6)); gC.scale.y = cold * (TK - 0.6);
    // турбина и пар
    const st = q.steam ?? 1; shaft.rotation.x = t * 9; steam(t, st); fans.forEach((f, i) => { f.rotation.y = t * (2.2 + 0.2 * i); });
    redL.forEach((m) => { m.visible = Math.sin(t * 3.4) > -0.3; });
    // птицы
    const bd = q.birds ?? 0;
    birds.forEach(({g, wings, spark, trail, b}, i) => {
      const u = bd * 1.25 - i * 0.12, ub = (b[6] - b[0]) / (b[3] - b[0]);
      const fly = u > 0 && u < ub; g.visible = fly; if (fly) { bpos(b, u, g.position); g.rotation.y = Math.atan2(b[3] - b[0], b[5] - b[2]); wings.forEach(([w, s]) => { w.rotation.z = s * 0.5 * Math.sin(t * 14 + i); }); }
      const db = u - ub; spark.visible = db > 0 && db < 0.08; if (spark.visible) { bpos(b, ub, spark.position); spark.scale.setScalar(Math.max(0.01, 1.2 * (1 - db / 0.08))); }
      trail.forEach((m, k) => { const uk = ub + k * 0.035; const vis = u > uk && u - uk < 0.5; m.visible = vis;
        if (vis) { const age = (u - uk) / 0.5; bpos(b, uk, m.position); m.position.y += age * 1.6 - k * 0.25; m.scale.setScalar(Math.max(0.01, (0.6 + age * 1.4) * (1 - sm((age - 0.6) / 0.4)))); m.rotation.set(age * 2 + k, k, age); } });
    });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
