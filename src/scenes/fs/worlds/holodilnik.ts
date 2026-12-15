// @ts-nocheck
// Мир «Открытый холодильник греет кухню» (16.12, «ШТА?!»): дача летом, день. 1 ед. ≈ 10 см. Каркас — banya.ts.
// В центре — бревенчатая кухня 40×26 (пол y=FL), передняя стена (front) уезжает — разрез-«аквариум».
// Внутри: большой холодильник у задней стены слева (дверца на петле справа), за ним решётка-конденсатор и компрессор,
// внутри на задней стенке — трубка-испаритель; справа окно со шторками, стол (арбуз, кувшин, вентилятор), градусник на стене.
// У соседа (справа за забором) — дом с наружным блоком кондиционера.
// q: t, cut (передняя стена снята 0..1), door (дверца 0..1), xray (корпус прозрачный 0..1), flow (точки хладагента 0..1),
//    evap (иней/синева испарителя 0..1), hot (решётка греется 0..1), motor (компрессор гудит 0..1), cold (холод из дверцы 0..1),
//    heat (тёплые клубы от решётки 0..1), arrows (стрелки холод/тепло 0..1), temp (°C на градуснике), sheet (мокрая простыня 0..1),
//    fan (вентилятор 0..1), ac (кондиционер соседа работает 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const FL = 3, HW = 20, HD = 13, CEIL = 25;
const FX = -9, FW = 7, FH = 19, FB = -9.5, FF = -2.9; // холодильник: центр x, ширина, высота, зад, перед
const FY0 = FL + 0.7;
const NX = 82, NZ0 = -55, NZ1 = 5; // соседский дом (x, фасад z1)

export function S(x, z) {
  const near = sm((Math.hypot(x, z) - 40) / 40);
  return near * (1.0 * vnoise(x * 0.03, 1, z * 0.03) + 0.5 * vnoise(x * 0.09, 2, z * 0.09));
}
export const T = {
  house: [-6, 30, 14], fridge: [FX - 1, FL + 16, FF + 0.4], door: [FX + 2, FL + 9, FF + 2], food: [FX, FL + 8, -5],
  evap: [FX, FL + 17, FB + 0.8], comp: [FX + 1.5, FL + 2.2, -10.9], grille: [FX + 3.2, FL + 12, -10.2], floor: [FX + 2, FL + 1, 4],
  dial: [16.5, FL + 15, -11.2], top: [FX, 23.6, -8], window: [6, FL + 14, -11.4], fan: [10, FL + 10.2, -6], sheet: [6, FL + 12, -10.6],
  ac: [92, 8, NZ1 + 2.6], tablet: [3, FL + 8.4, -6],
};
export const CAMS = {
  wide: {pos: [52, 30, 92], look: [6, 14, -2], fov: 42},
  in: {pos: [0, 16, 56], look: [-2, 13, -6], fov: 42},
  front: {pos: [-3, 14, 24], look: [-8, 11, -5], fov: 40},
  xray: {pos: [-1, 15, 27], look: [-8, 12, -7], fov: 40},
  evap: {pos: [-3, 19, 13], look: [-9, 18, -8], fov: 40},
  comp: {pos: [3, 7, 9], look: [-7, 5, -9.5], fov: 40},
  back: {pos: [6, 22, 22], look: [-8, 17, -10], fov: 40},
  room: {pos: [-2, 16, 40], look: [-2, 12, -5], fov: 42},
  dial: {pos: [13, 18, 10], look: [16.5, 17.5, -11.2], fov: 40},
  dial2: {pos: [9, 17, 22], look: [16, 16.8, -11.2], fov: 40},
  ac: {pos: [52, 26, 66], look: [90, 12, 4], fov: 42},
  ac2: {pos: [72, 15, 46], look: [91, 9, 6], fov: 40},
  cover: {pos: [8, 16, 42], look: [-1, 13, -6], fov: 44},
};
export const ORBITS = {
  hook: {c: [-4, 12, -5], r: [62, 40], h: [18, 4], a: [-34, 10], fov: 42},
  mid: {c: [-6, 12, -6], r: [34, 30], h: [7, 4], a: [30, -26], fov: 42},
  fin: {c: [-4, 12, -5], r: [40, 62], h: [4, 18], a: [10, -34], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const orientArrow = (m, a, b, face = [0, 0.1, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const L = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return L; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 760; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -110; c.right = 110; c.top = 110; c.bottom = -110; c.far = 300; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {log: '#b8875a', logD: '#9a6c48', logL: '#d2ae84', plankL: '#d9bc94', roofD: '#b5503c', fridge: '#f3f1ec', fridgeD: '#d9d6cf',
    liner: '#eef3f6', iron: '#3a3c42', melon: '#e0483c', rind: '#4f9a4a', cloth: '#e6efe9', check: '#d8503e', jug: '#e7c873', sheet: '#e9eef4',
    bed: '#7a5a42', hoop: '#4a4d55', sprout: '#6fae4e', fan: '#4f8fe8', acW: '#eceae4', nbr: '#e8dcc8'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: летняя трава
  { const X0 = -420, X1 = 420, Z0 = 220, Z1 = -420, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#8fbf5a'), cB = new THREE.Color('#6fa64c'), cC = new THREE.Color('#a9cc6a');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 40;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.04, 0, z * 0.04) * 0.9).lerp(cC, hash3(i, j, 4) * 0.3); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  // дальние холмы и лес
  for (const [z0, z1, role, amp, base] of [[-330, -380, 'hillMid', 22, 2], [-370, -420, 'hillFar', 46, 10]]) {
    const nx = 84, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#7fae7a' : '#b4c8d8', flatShading: true, roughness: 1, side: DS})});
  }
  { const r = rnd(17); for (let i = 0; i < 40; i++) { const x = -400 + r() * 800, z = -335 - r() * 40; K.fir(x, 6 + r() * 10, z, 9 + r() * 6, false); } }

  // ── кухня (бревенчатая)
  box(42, FL, 28, 'stone', 0, FL / 2 - 0.2, 0, {r: 0.3});
  box(40, 0.6, 26, 'plankL', 0, FL + 0.0, 0, {r: 0.05});
  const LR = 1.0, NL = 11;
  const logX = (y, z, len, role, parent) => { const m = add(new THREE.CylinderGeometry(LR, LR, len, 10), role, 0, y, z, {parent}); m.rotation.z = Math.PI / 2; return m; };
  const logZ = (x, y, len, role) => { const m = add(new THREE.CylinderGeometry(LR, LR, len, 10), role, x, y, 0); m.rotation.x = Math.PI / 2; return m; };
  // задняя стена с проёмом окна (x 1..11, y FL+8..FL+19)
  for (let i = 0; i < NL; i++) { const y = FL + 1 + i * 2, role = i % 2 ? 'log' : 'logD';
    if (y > FL + 8 && y < FL + 19) { const a = -HW - 1.7, b = 1; const m = logX(y, -HD, b - a, role); m.position.x = (a + b) / 2; const m2 = logX(y, -HD, HW + 1.7 - 11, role); m2.position.x = (11 + HW + 1.7) / 2; }
    else logX(y, -HD, 2 * HW + 3.4, role); }
  for (let i = 0; i < NL; i++) { const y = FL + 2 + i * 2; for (const s of [-1, 1]) logZ(s * HW, y, 2 * HD + 3.4, i % 2 ? 'logD' : 'log'); }
  // окно в задней стене: рама, стекло-«сад», шторки, подоконник
  box(10.4, 0.8, 2.8, 'logL', 6, FL + 8.2, -HD, {r: 0.1});
  box(10.4, 0.8, 2.8, 'logL', 6, FL + 19.0, -HD, {r: 0.1});
  for (const x of [1, 11]) box(0.8, 11.6, 2.8, 'logL', x, FL + 13.6, -HD, {r: 0.1});
  box(0.4, 10.4, 0.5, 'logL', 6, FL + 13.6, -HD + 0.2, {r: 0.05}); box(9.4, 0.4, 0.5, 'logL', 6, FL + 14.5, -HD + 0.2, {r: 0.05});
  { const g = new THREE.PlaneGeometry(9.6, 10.6, 1, 4), n = g.attributes.position.count, cc = new Float32Array(n * 3), cT = new THREE.Color('#bfe3ff'), cB = new THREE.Color('#9fd07a'), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const y = g.attributes.position.getY(i); c.copy(cB).lerp(cT, sm((y + 2) / 6)); cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true})); m.position.set(6, FL + 13.6, -HD - 0.4); scene.add(m); }
  for (const s of [-1, 1]) box(2.2, 11, 0.4, 'check', 6 + s * 6.6, FL + 13.4, -HD + 1.6, {r: 0.1});
  box(15.6, 0.4, 0.6, 'logD', 6, FL + 19.3, -HD + 1.6, {r: 0.05});
  box(11.4, 0.5, 2.0, 'logL', 6, FL + 8.0, -HD + 1.6, {r: 0.05});
  { const g = new THREE.Group(); g.position.set(9, FL + 8.3, -HD + 1.6); scene.add(g); cyl(0.7, 0.55, 1.2, 'clay', 0, 0.6, 0, {parent: g, seg: 10}); add(blob(1.0, 81, 0.3, 1.5, 1, 0.8, 1), 'leaf', 0, 1.8, 0, {parent: g}); }
  // мокрая простыня (опускается со штанги над окном)
  const sheetG = new THREE.Group(); sheetG.position.set(6, FL + 19.6, -HD + 2.4); scene.add(sheetG);
  const sheetM = box(11.2, 11, 0.15, 'sheet', 0, -5.5, 0, {parent: sheetG, r: 0.05, cast: false});
  // передняя стена (уезжает): брёвна с дверью, окно с геранью, фонарь
  const front = new THREE.Group(); scene.add(front);
  for (let i = 0; i < NL; i++) { const y = FL + 1 + i * 2;
    if (y < FL + 17) { const a = -HW - 1.7, b = 7; const m = logX(y, HD, b - a, i % 2 ? 'log' : 'logD', front); m.position.x = (a + b) / 2;
      const m2 = logX(y, HD, 4.7, i % 2 ? 'log' : 'logD', front); m2.position.x = 19.35; }
    else logX(y, HD, 2 * HW + 3.4, i % 2 ? 'log' : 'logD', front); }
  for (let i = 0; i < 5; i++) box(1.95, 16.4, 0.6, i % 2 ? 'door' : 'logD', 8 + i * 2, FL + 8.4, HD + 0.2, {parent: front, r: 0.05});
  box(0.9, 0.5, 0.8, 'metal', 9, FL + 8.5, HD + 0.8, {parent: front, r: 0.1});
  box(7.4, 6.2, 0.6, 'white', -7, FL + 13, HD + 1.0, {parent: front, r: 0.05});
  box(6.2, 5.0, 0.3, 'glass', -7, FL + 13, HD + 1.4, {parent: front, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}});
  box(0.3, 5.0, 0.45, 'white', -7, FL + 13, HD + 1.6, {parent: front, r: 0.02}); box(6.2, 0.3, 0.45, 'white', -7, FL + 13, HD + 1.6, {parent: front, r: 0.02});
  box(8.4, 0.6, 1.8, 'white', -7, FL + 9.7, HD + 1.6, {parent: front, r: 0.05});
  for (const dx of [-2.6, 0, 2.6]) { cyl(0.8, 0.6, 1.4, 'clay', -7 + dx, FL + 10.7, HD + 1.8, {parent: front, seg: 10}); add(blob(1.0, 90 + dx, 0.3, 1.5, 1, 0.8, 1), 'leaf', -7 + dx, FL + 12, HD + 1.8, {parent: front}); add(blob(0.45, 95 + dx, 0.2, 1.5), 'red', -7 + dx + 0.4, FL + 12.7, HD + 2.3, {parent: front}); }
  // потолок, крыша, фронтоны, труба
  box(2 * HW + 1, 1, 2 * HD + 1, 'plankL', 0, CEIL + 0.6, 0, {r: 0.05});
  const TH = Math.atan2(12, 18);
  for (const s of [-1, 1]) { const m = box(2 * HW + 9, 1.0, 21.6, 'roofD', 0, 30.5, s * 9, {r: 0.1}); m.rotation.x = s * TH; }
  { const sh = new THREE.Shape(); sh.moveTo(-HD - 1, 0); sh.lineTo(HD + 1, 0); sh.lineTo(0, 10); sh.closePath();
    for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(sh, {depth: 1.2, bevelEnabled: false}); const m = add(g, 'logL', s * HW - 0.6, CEIL + 1.1, 0, {}); m.rotation.y = Math.PI / 2; m.position.x = s * HW - 0.6; } }
  box(3, 9, 3, 'brick', 12, 35, -7, {r: 0.1});
  // лампа под потолком
  cyl(0.1, 0.1, 3, 'dark', 2, CEIL - 1.4, 2, {seg: 6}); cyl(0.6, 2.4, 1.6, 'red', 2, CEIL - 3.4, 2, {seg: 14, open: true, mat: {side: DS}});
  const roomL = new THREE.PointLight('#ffe2b8', 16, 60, 1.4); roomL.position.set(4, FL + 17, 6); scene.add(roomL);

  // ── холодильник: корпус (материалы свои — для прозрачности)
  const shellM = new THREE.MeshStandardMaterial({color: '#f3f1ec', roughness: 0.45, metalness: 0.05, flatShading: true, transparent: true, opacity: 1});
  const linerM = new THREE.MeshStandardMaterial({color: '#e8f0f5', roughness: 0.6, flatShading: true, transparent: true, opacity: 1, emissive: new THREE.Color('#cfe6ff'), emissiveIntensity: 0});
  const shell = [], FD = FF - FB, FZ = (FF + FB) / 2;
  const sbox = (w, h, d, x, y, z, m = shellM) => { const o = box(w, h, d, 'fridge', x, y, z, {r: 0.12, material: m}); shell.push(o); return o; };
  sbox(0.6, FH, FD, FX - FW / 2 + 0.3, FY0 + FH / 2, FZ); sbox(0.6, FH, FD, FX + FW / 2 - 0.3, FY0 + FH / 2, FZ);
  sbox(FW, 0.6, FD, FX, FY0 + FH - 0.3, FZ); sbox(FW, 1.1, FD, FX, FY0 + 0.55, FZ); sbox(FW, FH, 0.5, FX, FY0 + FH / 2, FB + 0.25);
  // внутренняя обшивка (светится, когда дверца открыта)
  const lin = add(new THREE.PlaneGeometry(FW - 1.3, FH - 1.8), 'liner', FX, FY0 + FH / 2 + 0.2, FB + 0.55, {material: linerM, cast: false}); shell.push(lin);
  for (const dx of [-2.8, 2.8]) box(0.5, 0.5, 0.5, 'dark', FX + dx, FL + 0.55, FF - 0.6, {r: 0.05}); // ножки
  // полки и морозилка
  const glassSh = new THREE.MeshStandardMaterial({color: '#cfe6f2', transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false});
  for (const y of [FY0 + 5.2, FY0 + 9.4]) { const m = box(FW - 1.3, 0.2, FD - 1.2, 'glass', FX, y, FZ + 0.1, {r: 0.03, material: glassSh, cast: false}); m.renderOrder = 4; }
  box(FW - 1.3, 0.5, FD - 1.0, 'fridgeD', FX, FY0 + 13.3, FZ + 0.1, {r: 0.05});
  // еда
  { const y1 = FY0 + 1.1, y2 = FY0 + 5.3, y3 = FY0 + 9.5;
    cyl(0.9, 0.9, 2.4, 'jarB', FX - 2, y1 + 1.2, FZ + 0.5, {seg: 12}); cyl(0.95, 0.95, 0.35, 'metal', FX - 2, y1 + 2.55, FZ + 0.5, {seg: 12});
    cyl(0.6, 0.6, 3.6, 'jarC', FX + 0.2, y1 + 1.8, FZ - 0.4, {seg: 10}); cyl(0.3, 0.3, 1.0, 'jarC', FX + 0.2, y1 + 4.1, FZ - 0.4, {seg: 8});
    { const m = add(new THREE.SphereGeometry(1.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'rind', FX + 1.6, y2 + 0.1, FZ, {}); m.rotation.x = Math.PI; m.position.y = y2 + 1.8;
      const c = add(new THREE.CircleGeometry(1.62, 16), 'melon', FX + 1.6, y2 + 1.82, FZ, {cast: false}); c.rotation.x = -Math.PI / 2; }
    box(2.4, 1.6, 2.2, 'white', FX - 1.6, y2 + 0.9, FZ, {r: 0.1}); box(2.4, 0.4, 2.2, 'jarA', FX - 1.6, y2 + 1.9, FZ, {r: 0.08});
    for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.75, 10, 8), ['jarA', 'red', 'jarC'][i], FX - 1.8 + i * 1.6, y3 + 0.8, FZ + 0.4, {});
    cyl(1.0, 1.0, 2.6, 'jug', FX + 1.6, y3 + 1.4, FZ - 0.6, {seg: 12}); }
  // трубка-испаритель на задней стенке морозилки (змейка)
  const evapPts = []; for (let k = 0; k < 6; k++) { const y = FY0 + FH - 1.6 - k * 0.65, x0 = FX + 2.6, x1 = FX - 2.6; evapPts.push(k % 2 ? [x1, y, FB + 0.9] : [x0, y, FB + 0.9], k % 2 ? [x0, y, FB + 0.9] : [x1, y, FB + 0.9]); }
  const evapM = new THREE.MeshStandardMaterial({color: '#7fb4e8', roughness: 0.35, metalness: 0.3, emissive: new THREE.Color('#5aa8ff'), emissiveIntensity: 0});
  K.pipe(evapPts, 0.2, 'cold', {material: evapM, bend: 0.3});
  // иней-комочки на испарителе
  const frost = []; { const r = rnd(41); for (let i = 0; i < 14; i++) { const m = add(blob(0.32 + r() * 0.2, 500 + i, 0.3, 1.4), 'snow', FX - 2.4 + r() * 4.8, FY0 + FH - 1.6 - r() * 3.3, FB + 1.1, {cast: false}); frost.push(m); } }
  // дверца на петле справа
  const doorG = new THREE.Group(); doorG.position.set(FX + FW / 2, FY0 + FH / 2, FF + 0.35); scene.add(doorG);
  const doorM = shellM;
  const dOuter = box(FW, FH, 0.7, 'fridge', -FW / 2, 0, 0, {parent: doorG, r: 0.15, material: doorM}); shell.push(dOuter);
  const dIn = box(FW - 1.6, FH - 1.4, 0.5, 'liner', -FW / 2, 0, -0.55, {parent: doorG, r: 0.1, material: linerM}); shell.push(dIn);
  box(0.5, 6, 0.6, 'metal', -FW + 0.8, 1.5, 0.6, {parent: doorG, r: 0.15});
  for (const y of [-5, 0, 4.5]) box(FW - 1.8, 1.4, 1.0, 'liner', -FW / 2, y, -1.2, {parent: doorG, r: 0.1, material: linerM});
  for (let i = 0; i < 3; i++) cyl(0.35, 0.35, 2.4, ['jarC', 'red', 'white'][i], -FW / 2 - 1.6 + i * 1.6, 4.5 + 1.6, -1.2, {parent: doorG, seg: 8});
  cyl(0.7, 0.7, 2.6, 'white', -FW / 2, -5 + 1.7, -1.2, {parent: doorG, seg: 10});
  // магнитики на дверце
  for (const [dx, dy, c] of [[-2, 6, 'red'], [-4.6, 3.5, 'jarA'], [-3.2, -2, 'fan']]) box(0.9, 0.9, 0.2, c, dx, dy, 0.45, {parent: doorG, r: 0.1});
  const fridgeL = new THREE.PointLight('#d8ecff', 0, 22, 1.6); fridgeL.position.set(FX, FY0 + 12, FF + 1); scene.add(fridgeL);
  // компрессор (за холодильником внизу)
  const compG = new THREE.Group(); compG.position.set(FX + 1.5, FL + 0.6, -10.9); scene.add(compG);
  cyl(0.95, 1.0, 1.6, 'iron', 0, 0.8, 0, {parent: compG, seg: 14, mat: {smooth: true, metal: 0.4, rough: 0.5}});
  add(new THREE.SphereGeometry(0.95, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'iron', 0, 1.6, 0, {parent: compG, mat: {smooth: true, metal: 0.4, rough: 0.5}});
  box(2.6, 0.3, 1.8, 'iron', 0, 0.15, 0, {parent: compG, r: 0.05});
  // решётка-конденсатор на спине
  const condPts = []; for (let k = 0; k < 12; k++) { const y = FL + 3.5 + k * 1.3, x0 = FX - 3.0, x1 = FX + 3.0; condPts.push(k % 2 ? [x1, y, -10.2] : [x0, y, -10.2], k % 2 ? [x0, y, -10.2] : [x1, y, -10.2]); }
  condPts.reverse();
  const condM = new THREE.MeshStandardMaterial({color: '#3a3c42', roughness: 0.5, metalness: 0.3, emissive: new THREE.Color('#ff7a2e'), emissiveIntensity: 0});
  K.pipe(condPts, 0.17, 'iron', {material: condM, bend: 0.5});
  for (let i = 0; i < 7; i++) cyl(0.09, 0.09, 15, 'iron', FX - 2.7 + i * 0.9, FL + 10.65, -10.45, {seg: 5, material: condM, cast: false});
  // контур хладагента (для точек): испаритель → всасывание → компрессор → нагнетание → решётка → капилляр
  const loop = [...evapPts, [FX - 2.6, FY0 + FH - 5.4, FB + 0.9], [FX - 2.6, FY0 + FH - 5.4, -10.1], [FX - 3.3, FL + 2.4, -10.1], [FX + 0.6, FL + 2.4, -10.9],
    [FX + 2.4, FL + 2.4, -10.9], [FX + 3.4, FL + 2.6, -10.2], [FX + 3.4, FL + 3.5 + 11 * 1.3, -10.2], ...condPts, [FX - 3.4, FL + 3.0, -10.6], [FX - 3.4, FY0 + FH - 1.0, -10.6], [FX + 2.6, FY0 + FH - 1.0, -10.0], [FX + 2.6, FY0 + FH - 1.6, FB + 0.9]];
  K.pipe(loop.slice(evapPts.length, evapPts.length + 3), 0.16, 'iron', {material: condM, bend: 0.4});
  K.pipe([[FX + 2.4, FL + 2.4, -10.9], [FX + 3.4, FL + 2.6, -10.2], [FX + 3.4, FL + 3.5 + 11 * 1.3, -10.2]], 0.16, 'iron', {material: condM, bend: 0.4});
  K.pipe([[FX - 3.0, FL + 3.5, -10.2], [FX - 3.4, FL + 3.0, -10.6], [FX - 3.4, FY0 + FH - 1.0, -10.6], [FX + 2.6, FY0 + FH - 1.0, -10.0], [FX + 2.6, FY0 + FH - 1.6, FB + 0.9]], 0.08, 'metal', {bend: 0.4});
  const loopC = K.pipeCurve(loop, 0.4), loopL = loopC.getLength();
  const lens = []; { let acc = 0; for (let i = 0; i < loop.length; i++) { if (i) acc += Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1], loop[i][2] - loop[i - 1][2]); lens.push(acc); } }
  const uAt = (i) => lens[i] / lens[lens.length - 1];
  const U_COMP = uAt(evapPts.length + 4), U_CONDEND = uAt(evapPts.length + 7 + condPts.length - 1);
  const dotMs = ['#4f8fe8', '#f07a3c', '#7ec8f0'].map((c) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.95, depthWrite: false}));
  const dots = []; for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), dotMs[0]); m.renderOrder = 12; scene.add(m); dots.push(m); }

  // ── стол, вентилятор, кувшин, арбуз
  { const TX = 6, TZ = -6, TY = FL + 7.6;
    box(13, 0.6, 7, 'wood', TX, TY, TZ, {r: 0.1}); for (const [dx, dz] of [[-5.8, -2.8], [5.8, -2.8], [-5.8, 2.8], [5.8, 2.8]]) box(0.6, 7.3, 0.6, 'woodDark', TX + dx, FL + 3.95, TZ + dz, {r: 0.05});
    box(13.4, 0.12, 7.4, 'cloth', TX, TY + 0.36, TZ, {r: 0.03, cast: false});
    for (let i = 0; i < 6; i++) box(13.5, 0.14, 0.5, 'check', TX, TY + 0.38, TZ - 3.1 + i * 1.24, {r: 0.02, cast: false});
    cyl(1.1, 0.9, 2.8, 'jug', TX - 4.6, TY + 1.8, TZ - 1, {seg: 12}); box(0.3, 1.6, 0.9, 'jug', TX - 5.8, TY + 2, TZ - 1, {r: 0.1});
    { const m = add(new THREE.SphereGeometry(1.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'rind', TX - 0.4, TY + 0.4, TZ + 1.2, {}); m.rotation.x = Math.PI; m.position.y = TY + 2.3;
      const c = add(new THREE.CircleGeometry(1.82, 16), 'melon', TX - 0.4, TY + 2.34, TZ + 1.2, {cast: false}); c.rotation.x = -Math.PI / 2; }
    for (const s of [-1, 1]) box(3, 1.6, 0.25, 'melon', TX + 1.6 + s * 0.3, TY + 1.2, TZ + 2.6 + s * 0.4, {r: 0.1, rot: [0, s * 0.3, 0]});
    // табуретки
    for (const dx of [-3.5, 3.5]) { box(3.2, 0.5, 3.2, 'wood', TX + dx, FL + 4.8, TZ + 6, {r: 0.1}); for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) box(0.4, 4.4, 0.4, 'woodDark', TX + dx + a, FL + 2.5, TZ + 6 + b, {r: 0.05}); }
  }
  const fanG = new THREE.Group(); fanG.position.set(10, FL + 8.2, -6); fanG.rotation.y = -0.5; scene.add(fanG);
  cyl(1.2, 1.4, 0.4, 'fan', 0, 0.2, 0, {parent: fanG, seg: 14}); cyl(0.2, 0.2, 2.6, 'metal', 0, 1.6, 0, {parent: fanG, seg: 6});
  cyl(0.6, 0.6, 1.2, 'fan', 0, 3.0, -0.3, {parent: fanG, seg: 10, rot: [Math.PI / 2, 0, 0]});
  add(new THREE.TorusGeometry(2.1, 0.12, 5, 24), 'metal', 0, 3.0, 0.6, {parent: fanG, cast: false});
  const blades = new THREE.Group(); blades.position.set(0, 3.0, 0.45); fanG.add(blades);
  for (let i = 0; i < 3; i++) { const b = box(0.9, 1.8, 0.1, 'fan', 0, 1.0, 0, {r: 0.05, cast: false}); const h = new THREE.Group(); h.rotation.z = i * Math.PI * 2 / 3; h.add(b); blades.add(h); }
  // градусник на стене
  box(4.8, 6, 0.4, 'logL', 16.5, FL + 15, -11.8, {r: 0.1});
  const dialG = new THREE.Group(); dialG.position.set(16.5, FL + 15, -11.4); scene.add(dialG);
  cyl(2.2, 2.2, 0.5, 'metal', 0, 0, 0, {parent: dialG, seg: 24, rot: [Math.PI / 2, 0, 0], mat: {smooth: true, metal: 0.4}});
  add(new THREE.CircleGeometry(1.95, 28), 'white', 0, 0, 0.27, {parent: dialG, cast: false, mat: {smooth: true}});
  for (const [a0, a1, col] of [[135, 45, '#4f8fe8'], [45, -45, '#e6a03c'], [-45, -135, '#d8402e']])
    add(new THREE.RingGeometry(1.4, 1.78, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180), col, 0, 0, 0.31, {parent: dialG, cast: false, material: new THREE.MeshBasicMaterial({color: col})});
  const nd = new THREE.Group(); nd.position.z = 0.4; dialG.add(nd);
  box(0.2, 1.6, 0.06, 'dark', 0, 0.66, 0, {parent: nd, r: 0.02, cast: false}); cyl(0.22, 0.22, 0.1, 'dark', 0, 0, 0, {parent: nd, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
  // полка с банками справа
  box(8, 0.5, 2.4, 'logL', -16.5 + 31, FL + 21, -11.2, {r: 0.05});
  for (let i = 0; i < 4; i++) cyl(0.8, 0.8, 1.8, ['jarA', 'jarB', 'jarC', 'jarA'][i], 12 + i * 1.8, FL + 22.2, -11.2, {seg: 10});

  // ── холод из дверцы и тепло от решётки
  const coldM = new THREE.MeshStandardMaterial({color: '#dff0ff', transparent: true, opacity: 0.22, depthWrite: false, roughness: 1, emissive: new THREE.Color('#bfe0ff'), emissiveIntensity: 0.5});
  const colds = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(blob(1.0, 700 + i, 0.25, 1.5), coldM); m.renderOrder = 8; scene.add(m); colds.push(m); }
  const heatM = new THREE.MeshStandardMaterial({color: '#ffb070', transparent: true, opacity: 0.16, depthWrite: false, roughness: 1, emissive: new THREE.Color('#ff9a50'), emissiveIntensity: 0.5});
  const heats = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(blob(1.1, 760 + i, 0.25, 1.5), heatM); m.renderOrder = 8; scene.add(m); heats.push(m); }
  const arrows = []; for (const [a, b, col, face] of [[[FX + 1, FL + 1.4, FF + 2], [FX + 3, FL + 1.4, 11], '#4f8fe8', [0, 1, 0]], [[FX - 4.6, 12, -10.8], [FX - 4.6, 22.6, -10.8], '#f07a3c', [0.3, 0, 1]],
    [[FX - 1, 23.7, -9.5], [FX + 12, 23.2, 4], '#f07a3c', [0.3, 0.3, 1]]]) {
    const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.9, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, a, b, face); m.geometry.dispose(); m.geometry = arrowGeo(L, 2.2); arrows.push(m); }

  // ── снаружи: грядки, забор, яблони, бочка, лейка
  { const r = rnd(9); for (let k = 0; k < 4; k++) { const z = 30 + k * 7; box(30, 1.0, 4.2, 'bed', -38, 0.4, z, {r: 0.2}); for (let i = 0; i < 9; i++) add(blob(1.2 + r() * 0.4, 900 + k * 10 + i, 0.3, 1.5, 1, 0.8, 1), 'sprout', -51 + i * 3.2, 1.6, z, {cast: false}); } }
  for (let x = -100; x <= 100; x += 3) { box(1.2, 12, 0.5, 'wood', x, 6, -70, {r: 0.1}); }
  for (const y of [3, 9]) box(203, 0.7, 0.4, 'woodDark', 0, y, -70.5, {r: 0.05});
  for (let z = -66; z <= 120; z += 3) box(0.5, 12, 1.2, 'wood', 52, 6, z, {r: 0.1});
  for (const y of [3, 9]) box(0.4, 0.7, 188, 'woodDark', 52.5, y, 27, {r: 0.05});
  { const x = -HW - 5, z = 6; cyl(2.6, 2.3, 6, 'barrel', x, 3, z, {seg: 14}); for (const y of [1.2, 4.8]) cyl(2.62, 2.62, 0.4, 'hoop', x, y, z, {seg: 14, open: true, mat: {side: DS}}); const w = add(new THREE.CircleGeometry(2.3, 14), 'water', x, 5.7, z, {cast: false}); w.rotation.x = -Math.PI / 2; }
  { const g = new THREE.Group(); g.position.set(26, 0, 26); g.rotation.y = 0.8; scene.add(g); cyl(1.4, 1.6, 2.6, 'hose', 0, 1.3, 0, {parent: g, seg: 12}); const s = cyl(0.25, 0.3, 4, 'hose', 1.6, 2.6, 0, {parent: g, seg: 6}); s.rotation.z = -1.0; }
  for (let i = 0; i < 3; i++) box(8, 1.0, 2.2, 'logD', 11, FL - 0.6 - i * 1.0, HD + 2.2 + i * 2.2, {r: 0.1});
  for (const [x, z, h, sd] of [[-48, -30, 34, 71], [-70, 10, 30, 72], [30, -40, 32, 73], [-90, -50, 38, 74], [100, 60, 30, 75], [-40, 70, 28, 76]]) K.tree(x, S(x, z), z, h, 10, sd);
  for (const [x, z, s] of [[-140, -60, 12], [-160, 0, 14], [150, -90, 12], [-120, -110, 13], [170, 20, 11]]) K.fir(x, S(x, z) - 0.2, z, s, false);
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];

  // ── соседский дом с кондиционером (дом из набора, масштаб ×10)
  { const g = new THREE.Group(); g.position.set(NX, 0, (NZ0 + NZ1) / 2); g.scale.setScalar(10); scene.add(g); house(K, 0, (NZ0 - NZ1) / 20, (NZ1 - NZ0) / 20, {parent: g, w: 4.6, wall: 'nbr'}); }
  const acG = new THREE.Group(); acG.position.set(92, 6.5, NZ1 + 2.6); scene.add(acG);
  box(9, 6.4, 3.4, 'acW', 0, 0, 0, {parent: acG, r: 0.3});
  cyl(2.5, 2.5, 0.3, 'dark', -1.4, 0, 1.6, {parent: acG, seg: 22, rot: [Math.PI / 2, 0, 0]});
  for (let i = 0; i < 4; i++) box(0.15, 5.6, 0.15, 'metal', -1.4 - 2.1 + i * 1.4, 0, 1.95, {parent: acG, r: 0.03, cast: false});
  for (let i = 0; i < 6; i++) box(2.2, 0.25, 0.3, 'fridgeD', 2.9, -2.3 + i * 0.9, 1.6, {parent: acG, r: 0.05});
  const acBl = new THREE.Group(); acBl.position.set(-1.4, 0, 1.85); acG.add(acBl);
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(); h.rotation.z = i * Math.PI / 2; acBl.add(h); box(0.9, 2.0, 0.1, 'metal', 0, 1.1, 0, {parent: h, r: 0.05, cast: false}); }
  for (const s of [-1, 1]) box(0.5, 0.5, 2.6, 'metal', s * 3.6, -3.6, -1, {parent: acG, r: 0.05});
  K.pipe([[96.2, 7, NZ1 + 2], [98.5, 7, NZ1 + 2], [98.5, 12, NZ1 + 0.8]], 0.3, 'white', {bend: 0.8});
  const acHeat = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(blob(1.1, 820 + i, 0.25, 1.5), heatM); m.renderOrder = 8; scene.add(m); acHeat.push(m); }

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const cu = sm(q.cut ?? 0); front.visible = cu < 0.995; front.position.set(0, 30 * cu, 22 * cu);
    const dr = sm(q.door ?? 0); doorG.rotation.y = dr * 1.75; fridgeL.intensity = 14 * dr; linerM.emissiveIntensity = 0.35 * dr;
    const xr = cl(q.xray ?? 0), op = 1 - 0.72 * xr; shellM.opacity = op; linerM.opacity = op; shellM.depthWrite = linerM.depthWrite = op > 0.98;
    shell.forEach((m) => { m.renderOrder = op < 0.98 ? 6 : 0; });
    const ev = cl(q.evap ?? 0); evapM.emissiveIntensity = 0.9 * ev; frost.forEach((m) => { m.visible = ev > 0.02; m.scale.setScalar(Math.max(0.01, ev)); });
    condM.emissiveIntensity = 0.75 * cl(q.hot ?? 0);
    const mo = cl(q.motor ?? 0); compG.position.x = FX + 1.5 + 0.05 * mo * Math.sin(t * 41); compG.position.y = FL + 0.6 + 0.03 * mo * Math.sin(t * 37);
    const fl = cl(q.flow ?? 0);
    dots.forEach((m, i) => { const u = ((i / dots.length + t * 0.025) % 1 + 1) % 1; m.visible = fl > 0.01; if (!m.visible) return;
      m.position.copy(loopC.getPointAt(u)); m.scale.setScalar(Math.max(0.01, fl)); m.material = u < U_COMP ? dotMs[0] : u < U_CONDEND ? dotMs[1] : dotMs[2]; });
    const co = cl(q.cold ?? 0);
    colds.forEach((m, i) => { const u = ((t * 0.18 + hash3(i, 3, 4)) % 1 + 1) % 1, k = hash3(i, 5, 6);
      m.position.set(FX + 0.5 + (k - 0.5) * 6 + u * 4 * (k - 0.3), FY0 + 1.2 + (1 - u) * 6 * hash3(i, 7, 1) * (1 - u), FF + 1 + u * 14);
      const v = co * Math.sin(Math.PI * u), s = Math.max(0.01, (0.7 + u * 1.6) * v); m.scale.set(s * 1.5, s * 0.5, s * 1.3); m.rotation.set(0, i, u); m.visible = v > 0.02; });
    const he = cl(q.heat ?? 0);
    heats.forEach((m, i) => { const u = ((t * 0.16 + hash3(i, 9, 4)) % 1 + 1) % 1, k = hash3(i, 2, 6);
      const yy = FL + 6 + u * 22, fwd = sm((yy - (CEIL - 3)) / 5);
      m.position.set(FX - 2 + k * 5 + fwd * 10 * k, Math.min(yy, CEIL - 2.4), -10.6 + fwd * 14 * (0.4 + k));
      const v = he * Math.sin(Math.PI * u), s = Math.max(0.01, (0.6 + u * 1.2) * v); m.scale.set(s * 1.1, s * 0.45, s * 0.9); m.rotation.set(0, i, u * 0.3); m.visible = v > 0.02; });
    const ar = cl(q.arrows ?? 0); arrows.forEach((m, i) => { const v = sm(ar * 2.2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    nd.rotation.z = lerp(135, -135, cl(((q.temp ?? 28) - 10) / 30)) * Math.PI / 180;
    const sh = sm(q.sheet ?? 0); sheetG.scale.y = Math.max(0.01, sh); sheetG.visible = sh > 0.01;
    blades.rotation.z = -t * 7 * cl(q.fan ?? 0);
    const ac = cl(q.ac ?? 0); acBl.rotation.z = -t * 6 * ac;
    acHeat.forEach((m, i) => { const u = ((t * 0.2 + hash3(i, 4, 4)) % 1 + 1) % 1, k = hash3(i, 6, 6);
      m.position.set(90.6 + (k - 0.5) * 5 - u * 3, 6.5 + (k - 0.5) * 3 + u * 6, NZ1 + 7 + u * 10);
      const v = ac * Math.sin(Math.PI * u), s = Math.max(0.01, (0.6 + u * 1.4) * v); m.scale.set(s * 1.0, s * 0.5, s * 0.9); m.rotation.set(0, i, u * 0.3); m.visible = v > 0.02; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
