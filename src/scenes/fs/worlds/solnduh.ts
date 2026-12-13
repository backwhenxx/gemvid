// @ts-nocheck
// Мир «Солнечный душ-термосифон» (13.12, «Минута знаний!»): южная дача летом. 1 ед. ≈ 10 см.
// В центре (0,0,0) — деревянная кабинка летнего душа 14×12, на крыше (y=RY) — солнечная панель под 35° (смотрит на +z)
// и бак выше панели (ось вдоль x). Две прозрачные трубы: холодная — со дна бака вниз в панель, горячая — из верха панели в бак.
// Разрез бака: передняя половина (tankF) уезжает, на срезе — вода слоями (горячая сверху, холодная снизу).
// Вокруг: дом, грядки, подсолнухи, умывальник, яблони, забор; дальше посёлок белых домов с плоскими крышами — на каждой панель и бак.
// q: t, glass (стекло панели снято 0..1), rays (стрелки солнца 0..1), flow (скорость круга 0..1), heat (нагрев в панели 0..1),
//    pipes (подсветка труб 0..1), cut (разрез бака 0..1), lev (горячий слой в баке 0..1), temp (°C на термометре),
//    loop (большие стрелки круга 0..1), shower (вода из лейки 0..1), cold (панель остыла ночью 0..1), door (дверь открыта 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const RY = 23; // верх крыши кабинки
const A = 35 * Math.PI / 180, CA = Math.cos(A), SA = Math.sin(A);
// точка панели (x, h над плитой, u вдоль ската 0..-14) → координаты крыши
const PB = [0, 1.2, 6.5];
const pan = (x, h, u) => [x, PB[1] + h * CA - u * SA, PB[2] + h * SA + u * CA];
const TK = {y: 14.5, z: -9.5, r: 3.3, L: 9}; // бак: центр, радиус, полудлина
const HB = pan(0, 0.85, -0.8), HT = pan(0, 0.85, -13.2); // нижний и верхний коллекторы
// трубы круга (координаты крыши)
const COLD = [[-TK.L, 12.2, TK.z], [-10.6, 12.2, TK.z], [-10.6, HB[1], HB[2]], [-8.8, HB[1], HB[2]]];
const HOT = [[8.8, HT[1], HT[2]], [10.6, HT[1], HT[2]], [10.6, 16.6, TK.z], [TK.L, 16.6, TK.z]];

export function S(x, z) {
  const d = Math.hypot(x, z + 40), f = sm((d - 170) / 120);
  return f * (3 * vnoise(x * 0.012, 1, z * 0.012) + 1.5 * vnoise(x * 0.04, 2, z * 0.04)) + sm((-z - 300) / 100) * 26 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1));
}
const R = (p) => [p[0], p[1] + RY, p[2]];
export const T = {
  booth: [-5, 12, 6.2], roof: [0, RY + 0.5, 7], panel: R(pan(-3, 1.3, -7)), glass: R(pan(4, 1.4, -4)), tube: R(pan(1, 1, -6)),
  tank: [-4, RY + TK.y + 2.5, TK.z + 3], cold: R([-10.6, 7, 0]), hot: R([10.6, 13, -6.7]), dial: [4.5, RY + 19.6, TK.z + 1],
  hotL: [-2, RY + TK.y + 2, TK.z + 0.3], coldL: [2, RY + TK.y - 2.2, TK.z + 0.3], head: [1.5, 18.6, -1], house: [-60, 30, -60],
  town: [-40, 40, -150], sun: [-60, 90, 40],
};
export const CAMS = {
  wide: {pos: [58, 34, 100], look: [-6, 18, -12], fov: 42},
  full: {pos: [24, 27, 64], look: [0, 21, 0], fov: 42},
  roof: {pos: [17, 42, 36], look: [0, 31, -2], fov: 40},
  panel: {pos: [8, 47, 29], look: [0, 29, 0.5], fov: 40},
  panelC: {pos: [4, 37.5, 17], look: [0, 28, 1], fov: 40},
  loop: {pos: [5, 35, 44], look: [0, 31, -3], fov: 42},
  tank: {pos: [16, 47, 38], look: [0, 33, -6], fov: 40},
  side: {pos: [54, 33, 8], look: [0, 30, -2], fov: 42},
  shower: {pos: [17, 15, 44], look: [1, 12, 0], fov: 40},
  night: {pos: [8, 36, 48], look: [0, 31, -3], fov: 42},
  town: {pos: [70, 120, 175], look: [-20, 10, -110], fov: 42},
  cover: {pos: [24, 31, 50], look: [0, 28, 0], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 27, 0], r: [72, 50], h: [22, 6], a: [-80, 30], fov: 42},
  mid: {c: [0, 31, -3], r: [42, 36], h: [12, 6], a: [35, -35], fov: 42},
  fin: {c: [0, 27, 0], r: [50, 72], h: [6, 22], a: [30, -80], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
// стрелка от a к b, плоскостью к зрителю (face — примерное направление на камеру)
const orientArrow = (m, a, b, face = [0.3, 0.25, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const L = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.matrixAutoUpdate = true; m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return L; };
// ломаная → функция точки по доле длины
const poly = (P) => { const V = P.map((p) => new THREE.Vector3(...p)), L = [0]; for (let i = 1; i < V.length; i++) L.push(L[i - 1] + V[i].distanceTo(V[i - 1]));
  const tot = L[L.length - 1]; return {tot, at: (u, out) => { const s = cl(u) * tot; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return out.copy(V[i - 1]).lerp(V[i], k); }}; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 720; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {grassS: '#86b55a', plank: '#b7865a', plankD: '#9a6c46', tankW: '#ece7dc', absorb: '#263248', alu: '#b9c2cc', copper: '#c8783e',
    glassT: '#dff1fb', hose: '#3a3f48', cube: '#f4efe4', cubeD: '#e2d9c8', curtain: '#3f8fc4', towel: '#d8503e', sun1: '#f2c04a', hotA: '#e8743c', coldA: '#4f8fe8',
    tomato: '#d8402e', petal: '#f2c23a', seedD: '#5a3a22', soilD: '#6a4c38', path: '#d6cbb8'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: летняя трава, у душа и дорожки — плитка
  { const X0 = -420, X1 = 420, Z0 = 200, Z1 = -420, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#8fbd5e'), cB = new THREE.Color('#b5cf74'), cC = new THREE.Color('#78a64e'), cS = new THREE.Color('#d6cbb8');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 30;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.05, 0, z * 0.05) * 0.8).lerp(cC, hash3(i, j, 4) * 0.35);
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  for (const [z0, z1, role, amp, base] of [[-300, -360, 'hillMid', 26, 8], [-350, -415, 'hillFar', 46, 18]]) {
    const nx = 84, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#9fb79a' : '#b9c4d2', flatShading: true, roughness: 1, side: DS})});
  }
  // плитка под душем и дорожка к дому
  box(20, 0.5, 18, 'path', 0, 0.25, 1, {r: 0.1, cast: false});
  for (let i = 0; i < 9; i++) { const x = -12 - i * 5.2, z = 4 - i * 5.6; box(4.2, 0.4, 3.6, 'path', x, 0.2, z, {r: 0.3, cast: false, rot: [0, 0.75, 0]}); }

  // ── кабинка душа: доски с щелями, крыша-площадка, задние стойки, открытая дверь
  const W = 7, D = 6, H = 22;
  for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D]]) box(1.0, H + 0.6, 1.0, 'plankD', x, (H + 0.6) / 2 + 0.5, z, {r: 0.08});
  for (let i = 0; i < 9; i++) { const x = -W + 0.85 + i * 1.53; box(1.38, H - 1, 0.5, i % 2 ? 'plank' : 'plankD', x, H / 2 + 0.5, -D, {r: 0.06}); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = -D + 0.9 + i * 1.7; box(0.5, H - 1, 1.55, i % 2 ? 'plank' : 'plankD', s * W, H / 2 + 0.5, z, {r: 0.06}); }
  // перед: левая часть стены, дверь открыта на петлях справа
  for (let i = 0; i < 3; i++) { const x = -W + 0.85 + i * 1.53; box(1.38, H - 1, 0.5, i % 2 ? 'plank' : 'plankD', x, H / 2 + 0.5, D, {r: 0.06}); }
  box(2 * W, 1.6, 0.6, 'plankD', 0, H + 0.1, D, {r: 0.08});
  const door = new THREE.Group(); door.position.set(W - 0.4, 0.8, D + 0.3); scene.add(door);
  for (let i = 0; i < 6; i++) box(1.5, H - 2.4, 0.45, i % 2 ? 'plank' : 'plankD', -0.85 - i * 1.55, (H - 2.4) / 2, 0.25, {parent: door, r: 0.06});
  box(9.2, 1.0, 0.4, 'plankD', -4.7, 3.5, 0.75, {parent: door, r: 0.06}); box(9.2, 1.0, 0.4, 'plankD', -4.7, 15.5, 0.75, {parent: door, r: 0.06});
  add(new THREE.TorusGeometry(0.55, 0.12, 6, 12), 'metal', -8.4, 9.5, 1.1, {parent: door});
  // полотенце на двери, шторка внутри
  box(3.6, 6, 0.25, 'towel', -4.6, 10.5, 1.15, {parent: door, r: 0.1});
  for (let i = 0; i < 4; i++) box(3.62, 0.35, 0.28, 'white', -4.6, 8 + i * 1.6, 1.16, {parent: door, r: 0.05, cast: false});
  // крыша-площадка с выносом назад, задние столбы
  box(19, 1.0, 26, 'plankD', 0, RY - 0.5, -2.5, {r: 0.1});
  for (const x of [-8.8, 8.8]) box(1.0, RY - 1, 1.0, 'plankD', x, (RY - 1) / 2, -14.8, {r: 0.08});
  // внутри: решётка-пол, полочка с мылом, лейка
  for (let i = 0; i < 7; i++) box(11.5, 0.5, 1.1, 'plank', 0, 1.0, -4.6 + i * 1.6, {r: 0.08});
  box(4, 0.4, 1.6, 'plank', -4.5, 11, -5.0, {r: 0.05}); box(1.4, 0.7, 0.9, 'jarA', -4.6, 11.55, -5.0, {r: 0.2});
  // ступенька, шлёпанцы, ведро, умывальник на столбе
  box(9, 0.8, 3.2, 'plankD', 0, 0.9, D + 2.2, {r: 0.08});
  for (const [x, c] of [[-2.2, 'curtain'], [-0.4, 'curtain']]) box(1.2, 0.3, 2.8, c, x, 1.45, D + 2.3, {r: 0.25});
  cyl(1.6, 1.25, 3, 'metal', 10.5, 1.5, 9, {seg: 14, open: true, mat: {side: DS, smooth: true, metal: 0.4}});
  { const x = -14, z = 9; box(0.8, 12, 0.8, 'plankD', x, 6, z, {r: 0.05}); cyl(1.6, 1.3, 3.2, 'tankW', x, 12.6, z + 1.3, {seg: 14, mat: {smooth: true}});
    box(4, 0.4, 3, 'plank', x, 9.5, z + 1.6, {r: 0.05}); cyl(1.4, 0.9, 0.8, 'metal', x, 9.0, z + 3.2, {seg: 12, open: true, mat: {side: DS, smooth: true}}); }

  // ── установка на крыше: группа rig (y=RY)
  const rig = new THREE.Group(); rig.position.y = RY; scene.add(rig);
  // панель: своя система (x, h, u), повернута на 35°
  const pg = new THREE.Group(); pg.position.set(...PB); pg.rotation.x = A; rig.add(pg);
  box(16.6, 0.8, 14.6, 'alu', 0, 0, -7, {parent: pg, r: 0.08, mat: {smooth: true, metal: 0.4, rough: 0.5}});
  for (const [w, d, x, z] of [[16.6, 0.6, 0, -0.3], [16.6, 0.6, 0, -13.7], [0.6, 14.6, -8.0, -7], [0.6, 14.6, 8.0, -7]]) box(w, 1.5, d, 'alu', x, 0.55, z, {parent: pg, r: 0.06, mat: {smooth: true, metal: 0.4, rough: 0.5}});
  box(15.2, 0.12, 13.0, 'absorb', 0, 0.48, -7, {parent: pg, r: 0.02, mat: {rough: 0.6}});
  const tubeM = M('copper', {smooth: true, metal: 0.5, rough: 0.35});
  const RX = [-6, -4, -2, 0, 2, 4, 6];
  for (const x of RX) { const m = add(new THREE.CylinderGeometry(0.3, 0.3, 12.4, 10), 'copper', x, 0.86, -7, {parent: pg, material: tubeM}); m.rotation.x = Math.PI / 2; }
  for (const u of [-0.8, -13.2]) { const m = add(new THREE.CylinderGeometry(0.48, 0.48, 17.6, 12), 'copper', 0, 0.86, u, {parent: pg, material: tubeM}); m.rotation.z = Math.PI / 2; }
  const glass = new THREE.Group(); pg.add(glass);
  const glassM = new THREE.MeshStandardMaterial({color: '#dff1fb', transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.2, depthWrite: false, side: DS});
  { const m = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.1, 13.0), glassM); m.position.set(0, 1.45, -7); m.renderOrder = 7; glass.add(m);
    for (const k of [0.25, 0.55]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 13), new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false, side: DS}));
      b.rotation.x = -Math.PI / 2; b.rotation.z = 0.5; b.position.set(-7 + k * 14, 1.52, -7); b.renderOrder = 8; glass.add(b); } }
  // ножки панели
  for (const s of [-1, 1]) { box(0.7, 1.4, 0.7, 'alu', s * 7.4, 0.7, PB[2], {parent: rig, r: 0.05}); const top = pan(0, 0, -13.6); box(0.7, top[1], 0.7, 'alu', s * 7.4, top[1] / 2, top[2], {parent: rig, r: 0.05});
}
  // бак: задняя половина + торцы-половинки (tankB), передняя (tankF)
  const tankM = M('tankW', {smooth: true, metal: 0.15, rough: 0.45, side: DS});
  const tankB = new THREE.Group(), tankF = new THREE.Group(); tankB.position.set(0, TK.y, TK.z); tankF.position.set(0, TK.y, TK.z); rig.add(tankB, tankF);
  for (const [g, t0] of [[tankB, Math.PI / 2], [tankF, -Math.PI / 2]]) { const m = add(new THREE.CylinderGeometry(TK.r, TK.r, 2 * TK.L, 24, 1, true, t0, Math.PI), 'tankW', 0, 0, 0, {parent: g, material: tankM}); m.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const c = add(new THREE.CircleGeometry(TK.r, 16, t0 === -Math.PI / 2 ? -Math.PI / 2 : Math.PI / 2, Math.PI), 'tankW', s * TK.L, 0, 0, {parent: g, material: tankM}); c.rotation.y = -Math.PI / 2; }
    for (const x of [-6.5, 6.5]) { const m2 = add(new THREE.CylinderGeometry(TK.r + 0.15, TK.r + 0.15, 0.7, 24, 1, true, t0, Math.PI), 'alu', x, 0, 0, {parent: g, mat: {smooth: true, side: DS, metal: 0.4}}); m2.rotation.z = Math.PI / 2; } }
  for (const x of [-6, 6]) { box(0.9, TK.y - TK.r + 0.4, 0.9, 'alu', x, (TK.y - TK.r) / 2, TK.z - 2, {parent: rig, r: 0.05}); box(0.9, TK.y - TK.r + 0.4, 0.9, 'alu', x, (TK.y - TK.r) / 2, TK.z + 2, {parent: rig, r: 0.05});
    box(0.9, 0.7, 5.2, 'alu', x, TK.y - TK.r - 0.15, TK.z, {parent: rig, r: 0.05}); }
  // срез: вода слоями, вокруг — слой утеплителя и стальная стенка
  const NV = 30, wG = new THREE.PlaneGeometry(2 * TK.L - 1.8, 2 * TK.r - 1.8, 1, NV); const wc = new Float32Array((NV + 1) * 2 * 3); wG.setAttribute('color', new THREE.BufferAttribute(wc, 3));
  const water = new THREE.Group(); water.position.set(0, TK.y, TK.z); rig.add(water);
  { const wm = new THREE.Mesh(wG, new THREE.MeshBasicMaterial({vertexColors: true, side: DS})); wm.position.z = 0.06; water.add(wm);
    add(new THREE.PlaneGeometry(2 * TK.L - 0.3, 2 * TK.r - 0.3), 'foam', 0, 0, 0.0, {parent: water, cast: false, material: new THREE.MeshStandardMaterial({color: '#e6cf7e', side: DS, roughness: 1})});
    for (const s of [-1, 1]) { box(2 * TK.L, 0.3, 0.5, 'tankW', 0, s * (TK.r - 0.15), 0.1, {parent: water, r: 0.05, cast: false}); box(0.3, 2 * TK.r, 0.5, 'tankW', s * (TK.L - 0.15), 0, 0.1, {parent: water, r: 0.05, cast: false}); }
    // вход горячей сверху справа, выход холодной снизу слева
    for (const [x, y] of [[TK.L - 1.4, 2.1], [-TK.L + 1.4, -2.1]]) box(2.2, 0.9, 0.3, 'copper', x, y, 0.2, {parent: water, r: 0.1, cast: false, material: tubeM}); }
  // трубы: прозрачные, с медными муфтами на углах; внутри — бусины воды
  const pipeM = new THREE.MeshStandardMaterial({color: '#dff1fb', transparent: true, opacity: 0.32, roughness: 0.15, depthWrite: false, side: DS});
  const pipeCold = K.pipe(COLD, 0.62, 'glassT', {parent: rig, material: pipeM, bend: 0.8, cast: false}); pipeCold.renderOrder = 6;
  const pipeHot = K.pipe(HOT, 0.62, 'glassT', {parent: rig, material: pipeM, bend: 0.8, cast: false}); pipeHot.renderOrder = 6;
  for (const p of [...COLD.slice(1, 3), ...HOT.slice(1, 3)]) add(new THREE.SphereGeometry(0.85, 12, 8), 'copper', ...p, {parent: rig, material: tubeM});
  for (const p of [COLD[0], HOT[3]]) { const m = add(new THREE.CylinderGeometry(0.85, 0.85, 1.2, 12), 'copper', p[0] + (p[0] < 0 ? -0.5 : 0.5), p[1], p[2], {parent: rig, material: tubeM}); m.rotation.z = Math.PI / 2; }
  for (const p of [COLD[3], HOT[0]]) { const m = add(new THREE.CylinderGeometry(0.75, 0.75, 1.0, 12), 'copper', p[0], p[1], p[2], {parent: rig, material: tubeM}); m.rotation.z = Math.PI / 2; }
  // труба к лейке: от дна бака вниз сквозь крышу, кран с красной ручкой
  K.pipe([[2.5, TK.y - TK.r, TK.z], [2.5, 1.2, TK.z], [2.5, 1.2, -5]], 0.45, 'metal', {parent: rig, mat: {smooth: true, metal: 0.5, rough: 0.4}});
  box(1.6, 0.5, 0.5, 'towel', 2.5, 5, TK.z + 0.8, {parent: rig, r: 0.1});
  K.pipe([[2.5, RY - 1, -5], [2.5, 19.6, -5], [1.5, 19.6, -1]], 0.4, 'metal', {mat: {smooth: true, metal: 0.5, rough: 0.4}});
  { const h = add(new THREE.CylinderGeometry(1.5, 0.4, 0.9, 16), 'metal', 1.5, 19.0, -1, {mat: {smooth: true, metal: 0.5, rough: 0.35}}); }
  // струи душа
  const jetM = new THREE.MeshStandardMaterial({color: '#9fd3f5', transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.2});
  const jets = []; { const r = rnd(12); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, rr = 0.4 + r() * 0.9; const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 5), jetM); m.renderOrder = 6; scene.add(m);
    jets.push({m, x: 1.5 + rr * Math.cos(a), z: -1 + rr * Math.sin(a), dx: Math.cos(a) * (0.15 + r() * 0.15), dz: Math.sin(a) * (0.15 + r() * 0.15)}); } }
  // бусины воды: в стояках панели и в трубах
  const beadG = new THREE.SphereGeometry(0.36, 10, 8), cCold = new THREE.Color('#3f86e0'), cMid = new THREE.Color('#efe6d2'), cHot = new THREE.Color('#ec6a2c'), tmpC = new THREE.Color();
  const tcol = (f, out) => (f < 0.5 ? out.copy(cCold).lerp(cMid, f * 2) : out.copy(cMid).lerp(cHot, f * 2 - 1));
  const mkBead = () => { const m = new THREE.Mesh(beadG, new THREE.MeshBasicMaterial({color: '#3f86e0'})); m.renderOrder = 9; return m; };
  const rb = []; for (const x of RX) for (let k = 0; k < 4; k++) { const m = mkBead(); pg.add(m); rb.push({m, x, k}); }
  const cPath = poly(COLD), hPath = poly(HOT), pb = [];
  for (let k = 0; k < 14; k++) { const m = mkBead(); rig.add(m); pb.push({m, cold: true, k}); }
  for (let k = 0; k < 11; k++) { const m = mkBead(); rig.add(m); pb.push({m, cold: false, k}); }
  // стрелки: солнце → панель, круг (горячая вверх, холодная вниз)
  const aGeo = arrowGeo(7, 1.8), rays = [];
  const nrm = [0, CA, SA];
  for (const [dx, du] of [[-4, -4], [1, -8], [5, -5]]) { const tgt = R(pan(dx, 2.0, du)); const src = [tgt[0] - 2, tgt[1] + nrm[1] * 9 + 2, tgt[2] + nrm[2] * 9 + 1];
    const m = new THREE.Mesh(aGeo, new THREE.MeshBasicMaterial({color: '#f2c04a', transparent: true, opacity: 0.95, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, src, tgt); m.userData.L = L; m.userData.src = src; rays.push(m); }
  const loopA = []; for (const [a, b, col] of [[[12.4, RY + 10.5, -2.5], [12.4, RY + 16.8, -7.5], '#ec6a2c'], [[-12.4, RY + 11, -6.5], [-12.4, RY + 4.5, 2.8], '#3f86e0']]) {
    const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.92, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, a, b, [1, 0.3, 0.6]); m.geometry.dispose(); m.geometry = arrowGeo(L, 2.2); loopA.push(m); }
  // термометр-циферблат на баке
  const dial = new THREE.Group(); dial.position.set(4.5, RY + TK.y + TK.r + 1.6, TK.z + 1.0); dial.rotation.x = -0.25; scene.add(dial);
  cyl(0.18, 0.18, 1.6, 'metal', 4.5, RY + TK.y + TK.r + 0.5, TK.z + 0.8, {seg: 8});
  cyl(1.5, 1.5, 0.5, 'metal', 0, 0, 0, {parent: dial, seg: 24, rot: [Math.PI / 2, 0, 0], mat: {smooth: true}});
  add(new THREE.CircleGeometry(1.3, 28), 'white', 0, 0, 0.27, {parent: dial, cast: false, mat: {smooth: true}});
  for (const [a0, a1, col] of [[135, 45, '#4f8fe8'], [45, -60, '#e6a03c'], [-60, -135, '#d8402e']]) {
    add(new THREE.RingGeometry(0.95, 1.2, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180), col, 0, 0, 0.31, {parent: dial, cast: false, material: new THREE.MeshBasicMaterial({color: col})}); }
  const needle = new THREE.Group(); needle.position.z = 0.38; dial.add(needle);
  box(0.14, 1.05, 0.05, 'dark', 0, 0.45, 0, {parent: needle, r: 0.02, cast: false}); cyl(0.16, 0.16, 0.08, 'dark', 0, 0, 0, {parent: needle, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
  // пар от горячей воды в кабинке
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.15, depthWrite: false, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.6});
  const wisps = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(blob(0.9, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); wisps.push(m); }

  // ── дача: дом, грядки с помидорами, подсолнухи, яблони, забор
  { const g = new THREE.Group(); g.position.set(-62, 0, -58); g.rotation.y = 0.5; g.scale.setScalar(10); scene.add(g); house(K, 0, -2.6, 2.6, {parent: g}); }
  for (const [x, z] of [[30, 26], [30, 44], [52, 26]]) { box(18, 2.0, 9, 'plankD', x, 1.0, z, {r: 0.1}); box(16.8, 0.6, 7.8, 'soilD', x, 1.9, z, {r: 0.1, cast: false});
    for (let i = 0; i < 4; i++) { add(blob(1.5, 200 + i + x + z, 0.3, 1.4, 1, 1.2, 1), 'leafDark', x - 6 + i * 4, 3.6, z, {});
      for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.5, 10, 8), 'tomato', x - 6.6 + i * 4 + k * 0.6, 3.0 + k * 0.7, z + 1.4, {mat: {smooth: true}}); } }
  for (let i = 0; i < 6; i++) { const x = -34 + i * 4.5, z = -24 + (i % 2) * 2; cyl(0.25, 0.3, 16 + (i % 3) * 2, 'leafDark', x, (16 + (i % 3) * 2) / 2, z, {seg: 6});
    const y = 16 + (i % 3) * 2; const g = new THREE.Group(); g.position.set(x, y, z + 0.4); g.rotation.x = -0.35; scene.add(g);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const p = add(new THREE.ConeGeometry(0.7, 2.2, 4), 'petal', 2.4 * Math.cos(a), 2.4 * Math.sin(a), 0, {parent: g, cast: false}); p.rotation.z = a - Math.PI / 2; }
    cyl(1.7, 1.7, 0.6, 'seedD', 0, 0, 0.1, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]});
    add(blob(1.3, 330 + i, 0.3, 1.3, 1.4, 0.4, 0.8), 'leaf', x + 1, y * 0.5, z, {}); }
  for (const [x, z, h, s] of [[-45, -35, 26, 71], [48, -28, 28, 72], [-100, -10, 30, 73], [80, 2, 26, 74], [-10, -72, 27, 75]]) { const tr = K.tree(x, 0, z, h, 11, s, {leafA: 'leafDark', leafB: 'leaf'});
    const r = rnd(s); for (let k = 0; k < 6; k++) add(new THREE.SphereGeometry(0.8, 8, 6), 'tomato', x + (r() - 0.5) * 10, h + 9.9 + (r() - 0.5) * 8, z + 12.8, {mat: {smooth: true}}); }
  { for (let x = -120; x <= 120; x += 3.2) { const z = -95; box(1.2, 12, 0.5, 'plank', x, 6, z, {r: 0.1}); } box(242, 1, 0.5, 'plankD', 0, 3.5, -94.4, {r: 0.05}); box(242, 1, 0.5, 'plankD', 0, 9.5, -94.4, {r: 0.05}); }

  // ── посёлок: белые дома с плоскими крышами, на каждой — панель и бак
  const cubeHouse = (x, z, w, d, h, ry, seed) => { const y0 = S(x, z) - 0.3, g = new THREE.Group(); g.position.set(x, y0, z); g.rotation.y = ry; scene.add(g);
    box(w, h, d, seed % 3 ? 'cube' : 'cubeD', 0, h / 2, 0, {parent: g, r: 0.4});
    box(w + 1.2, 2.2, 1.2, 'cube', 0, h + 1.1, d / 2 - 0.6, {parent: g, r: 0.2}); box(w + 1.2, 2.2, 1.2, 'cube', 0, h + 1.1, -d / 2 + 0.6, {parent: g, r: 0.2});
    for (const s of [-1, 1]) box(1.2, 2.2, d, 'cube', s * (w / 2 + 0.0), h + 1.1, 0, {parent: g, r: 0.2});
    const nw = Math.max(2, Math.floor(w / 18)); for (let fl = 0; fl < Math.round(h / 28); fl++) for (let i = 0; i < nw; i++) { const wx = -w / 2 + (i + 0.5) * w / nw, wy = 10 + fl * 26;
      box(8, 10, 2.4, 'glassDark', wx, wy, d / 2 + 0.6, {parent: g, r: 0.1, cast: false}); box(10, 1.2, 3.2, 'cubeD', wx, wy - 5.6, d / 2 + 0.9, {parent: g, r: 0.1}); for (const s of [-1, 1]) box(2.5, 10.5, 2.6, 'shutter', wx + s * 5.4, wy, d / 2 + 0.7, {parent: g, r: 0.1}); }
    box(8, 18, 2.4, 'door', w / 2 - 9, 9, d / 2 + 0.6, {parent: g, r: 0.1});
    // мини-установка на крыше
    const rg = new THREE.Group(); rg.position.set(0, h + 0.05, 0); g.add(rg);
    const p2 = new THREE.Group(); p2.position.set(0, 1.2, 6); p2.rotation.x = A; rg.add(p2);
    box(16.6, 0.8, 14.6, 'alu', 0, 0, -7, {parent: p2, r: 0.08, mat: {smooth: true, metal: 0.4, rough: 0.5}}); box(15.2, 0.2, 13, 'absorb', 0, 0.5, -7, {parent: p2, r: 0.03, cast: false});
    const tk = add(new THREE.CylinderGeometry(3.3, 3.3, 18, 16), 'tankW', 0, 14.5, -10, {parent: rg, mat: {smooth: true, metal: 0.15, rough: 0.45}}); tk.rotation.z = Math.PI / 2;
    for (const sx of [-6, 6]) box(0.9, 11.2, 4.5, 'alu', sx, 5.6, -10, {parent: rg, r: 0.05});
    for (const sx of [-10.6, 10.6]) cyl(0.5, 0.5, 12, 'hose', sx, 7.5, -3, {parent: rg, seg: 8, rot: [0.95, 0, 0]}); };
  { const r = rnd(91); const spots = [[-150, -150], [-95, -165], [-40, -180], [20, -160], [80, -170], [140, -150], [190, -120], [-200, -110], [-170, -220], [-100, -235], [-30, -250], [45, -235], [115, -245], [185, -215], [240, -170], [-250, -170]];
    spots.forEach(([x, z], i) => cubeHouse(x + (r() - 0.5) * 10, z + (r() - 0.5) * 10, 40 + r() * 20, 34 + r() * 10, i % 3 === 0 ? 50 : 26, (r() - 0.5) * 0.4, i)); }
  for (const [x, z, s] of [[-128, -120, 13], [104, -120, 14], [160, -95, 12], [-180, -70, 14], [-60, -205, 15], [10, -205, 13], [150, -190, 14]]) K.tree(x, S(x, z), z, s * 2, s * 0.8, 300 + x, {leafA: 'leafDark', leafB: 'leaf'});
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];

  const v3 = new THREE.Vector3();
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const dr = sm(q.door ?? 1); door.rotation.y = lerp(0, 1.75, dr);
    const gl = sm(q.glass ?? 0); glass.visible = gl < 0.995; glass.position.set(18 * gl, 1.5 * gl, 0); glass.children.forEach((m, i) => { m.material.opacity = (i ? 0.22 : 0.28) * (1 - sm((gl - 0.3) / 0.65)); });
    const ry = cl(q.rays ?? 0); rays.forEach((m, i) => { const v = sm(ry * 2.2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    const fl = q.flow ?? 0, heat = cl(q.heat ?? 0), cold = sm(q.cold ?? 0);
    const on = sm(Math.min(1, Math.abs(fl) * 4 + (q.beads ?? 0)));
    // бусины в стояках: снизу (u=-0.8) вверх (u=-13.2), цвет от холодного к горячему
    rb.forEach(({m, x, k}) => { const u = (((k / 4) + t * 0.09 * fl) % 1 + 1) % 1; m.position.set(x, 1.22, lerp(-1.6, -12.4, u));
      tcol(cl(heat * (0.35 + 0.65 * u)) * (1 - cold), tmpC); m.material.color.copy(tmpC); m.visible = on > 0.02; m.scale.setScalar(Math.max(0.01, on)); });
    pb.forEach(({m, cold: c, k}) => { const n = c ? 14 : 11, u = (((k / n) + t * (c ? 0.05 : 0.065) * fl) % 1 + 1) % 1; (c ? cPath : hPath).at(u, v3); m.position.copy(v3);
      m.material.color.copy(c ? cCold : tcol(heat * (1 - cold * 0.6), tmpC)); m.visible = on > 0.02; m.scale.setScalar(Math.max(0.01, on)); });
    const lp = cl(q.loop ?? 0); loopA.forEach((m, i) => { const v = sm(lp * 1.8 - i * 0.5); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    const cu = sm(q.cut ?? 0); tankF.visible = cu < 0.995; tankF.position.set(0, TK.y + 16 * cu, TK.z + 10 * cu); water.visible = cu > 0.02;
    const lev = cl(q.lev ?? 0), yl = lerp(1, -1, lev);
    for (let j = 0; j <= NV; j++) { const yy = 1 - 2 * j / NV, f = sm((yy - yl) / 0.35 + 0.5); tcol(f, tmpC); for (let s = 0; s < 2; s++) { const o = (j * 2 + s) * 3; wc[o] = tmpC.r; wc[o + 1] = tmpC.g; wc[o + 2] = tmpC.b; } }
    wG.attributes.color.needsUpdate = true;
    const T_ = q.temp ?? 20; needle.rotation.z = lerp(135, -135, cl(T_ / 80)) * Math.PI / 180;
    const sh = cl(q.shower ?? 0); jets.forEach(({m, x, z, dx, dz}) => { const L = 17.4 * sm(sh * 3); m.visible = L > 0.1; m.scale.y = Math.max(0.01, L);
      m.position.set(x + dx * L * 0.5, 18.5 - L / 2, z + dz * L * 0.5); m.rotation.set(dz * 0.6, 0, -dx * 0.6); });
    wisps.forEach((m, i) => { const u = ((t * 0.18 + hash3(i, 3, 4)) % 1 + 1) % 1; m.position.set(1.5 + (hash3(i, 1, 2) - 0.5) * 8 + u * 2, 4 + u * 15, -1 + (hash3(i, 4, 2) - 0.5) * 6 + u * 4);
      const v = sm(sh * 2) * Math.sin(Math.PI * u), sc = Math.max(0.01, (0.8 + u * 1.6) * v); m.scale.set(sc * 1.5, sc * 0.6, sc * 1.5); m.rotation.set(u * 2 + i, i, u); m.visible = false; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
