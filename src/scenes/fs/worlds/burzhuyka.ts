// @ts-nocheck
// Мир «Буржуйка» (22.12, «Разберём!»): дачный сруб зимой на берегу озера, золотой час. 1 ед. ≈ 10 см. Каркас дома — из banya.ts.
// Внутри: буржуйка (лежачая бочка на ножках) слева, чайник на ней; кирпичная печь справа у задней стены (для сравнения);
// градусник комнаты на задней стене; кирпичный экран вокруг бочки (растёт рядами); труба: прямо вверх → перекладывается
// через всю комнату (горизонталь под потолком + стояк справа), на ней градиент жара.
// q: t, cut (передняя стена снята 0..1), fire (огонь 0..1), heat (железо раскалено 0..1), tRoom (°C на градуснике −20..40),
//    air (стрелки жара от бочки 0..1), warm (тёплый тон комнаты 0..1), kir (кирпичная печь появляется 0..1), kfire, khot (её огонь/жар),
//    brick (экран растёт 0..1), bhot (экран горячий 0..1), pipe (труба через комнату 0..1), parr (стрелки тепла от трубы 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const FL = 3, HW = 20, HD = 13, CEIL = 25;
const BX = -11, BY = FL + 5.6, BZ = -3.5, BR = 3, BL = 8; // бочка: центр, радиус, длина (ось вдоль z)
const PY = 20.5, PZ = -6.4, RX = 16; // высота горизонтальной трубы, её z, x стояка
const KX = 9, KZ = -8, KW = 9, KD = 7, KH = 15; // кирпичная печь

export function S(x, z) {
  const near = sm((Math.hypot(x, z) - 45) / 40);
  const lake = sm((-z - 62) / 14);
  return near * (1.2 * vnoise(x * 0.03, 1, z * 0.03) + 0.6 * vnoise(x * 0.09, 2, z * 0.09)) * (1 - lake) - 4 * lake;
}
export const T = {
  house: [-8, 30, 14], stove: [BX, BY + 1, BZ + 2], wall: [BX - 2.6, BY + 1.4, BZ + 2.5], door: [BX, BY - 0.4, BZ + BL / 2 + 0.3], kettle: [BX, BY + BR + 1.6, BZ],
  kir: [KX - 2, FL + 9, KZ + KD / 2], dial: [-1, FL + 13, -12.2], screen: [BX - 5, FL + 6, BZ - 1], pipe: [3, PY, PZ], riser: [RX, PY + 2, PZ], chimney: [BX, 40, PZ],
  smokeR: [RX, 44, PZ], flue: [BX, 16, PZ], lake: [40, 0, -150],
};
export const CAMS = {
  c1: {pos: [-3, 15, 48], look: [-3, 10.5, -5], fov: 44},
  stove: {pos: [-4, 13, 24], look: [-11, 9, -3], fov: 40},
  stoveW: {pos: [-3, 14, 34], look: [-9, 10, -4], fov: 42},
  room: {pos: [1, 17, 58], look: [0, 13, -5], fov: 44},
  dial: {pos: [-2, 15, 26], look: [-4, 11, -6], fov: 42},
  kir: {pos: [14, 14, 30], look: [6, 10, -6], fov: 42},
  screen: {pos: [-2, 12, 26], look: [-11, 8, -4], fov: 42},
  pipe: {pos: [6, 15, 46], look: [3, 16, -5], fov: 46},
  pipe2: {pos: [2, 14, 62], look: [2, 15, -5], fov: 48},
  ext: {pos: [40, 28, 96], look: [0, 18, 0], fov: 42},
  ext2: {pos: [26, 22, 80], look: [-1, 18, 0], fov: 42},
  cover: {pos: [-3, 15, 40], look: [-4, 11, -4], fov: 42},
  c1b: {pos: [-5, 14, 40], look: [-6, 10, -4], fov: 44},
  midStart: {pos: [-24.23, 22, 52.49], look: [-1, 12, -5], fov: 44},
  midEnd: {pos: [24.35, 17, 42.68], look: [-1, 12, -5], fov: 44},
  finStart: {pos: [72.36, 28.5, 47.77], look: [-3, 10.5, -5], fov: 44},
};
export const ORBITS = {
  mid: {c: [-1, 12, -5], r: [62, 54], h: [10, 5], a: [-22, 28], fov: 44},
  fin: {c: [-3, 10.5, -5], r: [92, 53], h: [18, 4.5], a: [55, 0], fov: 44},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const orientArrow = (m, a, b, face = [0, 0.1, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const L = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return L; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 720; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {log: '#a87a52', logD: '#8a6244', logL: '#c4a27e', plankL: '#d2b48e', iron: '#35363b', ironD: '#26272b', stoneA: '#8d8780', stoneB: '#6a655f',
    fire: '#ff9a3c', roofD: '#5b4636', hoop: '#4a4d55', waterB: '#5f9fd0', red: '#c8402e', ice: '#d4e6f0', hole: '#24405a', dialW: '#fbf6ec', towel: '#d8503e', brick: '#b5553a', brickD: '#9a4630', brickL: '#c56a4c', kettle: '#3f6f8f', ember: '#ff5a1e'});
  const {add, box, cyl, blob, cloud, M, rbox} = K;

  // ── земля: снег, у озера уходит вниз
  { const X0 = -420, X1 = 420, Z0 = 200, Z1 = -420, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#f3f6fa'), cB = new THREE.Color('#e2eaf3'), cC = new THREE.Color('#fbfbfc');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 40;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.04, 0, z * 0.04) * 0.9).lerp(cC, hash3(i, j, 4) * 0.3); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  // лёд озера (на 2,8 выше дна), прорубь с мостками
  { const m = add(new THREE.PlaneGeometry(840, 330), 'ice', 0, -1.2, -235, {cast: false, mat: {smooth: true, rough: 0.5}}); m.rotation.x = -Math.PI / 2; }
  { const h = add(new THREE.CircleGeometry(5, 18), 'hole', 38, -0.85, -112, {cast: false, mat: {smooth: true, rough: 0.2}}); h.rotation.x = -Math.PI / 2;
    add(new THREE.TorusGeometry(5.6, 0.9, 6, 18), 'snow', 38, -0.9, -112, {cast: false, rot: [Math.PI / 2, 0, 0]});
    for (let i = 0; i < 16; i++) box(9, 0.5, 2.4, i % 2 ? 'log' : 'logD', 38, 1.4, -58 - i * 2.8, {r: 0.1});
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(0.9, 7, 0.9, 'logD', 38 + s * 4, -2, -60 - i * 8.4, {r: 0.05});
    for (const s of [-1, 1]) { box(0.6, 6, 0.6, 'logD', 38 + s * 4, 4, -102, {r: 0.05}); box(0.5, 0.5, 6, 'logD', 38 + s * 4, 6.6, -101, {r: 0.05}); } }
  // дальний берег: холмы, ели
  for (const [z0, z1, role, amp, base] of [[-330, -380, 'hillMid', 22, 2], [-370, -420, 'hillFar', 46, 10]]) {
    const nx = 84, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#7f9e92' : '#b9c6d6', flatShading: true, roughness: 1, side: DS})});
  }
  { const r = rnd(17); for (let i = 0; i < 46; i++) { const x = -400 + r() * 800, z = -335 - r() * 40; K.fir(x, 6 + r() * 10, z, 9 + r() * 6, true); } }

  // ── дачный домик (сруб), передняя стена уезжает
  box(42, FL, 28, 'stoneB', 0, FL / 2 - 0.2, 0, {r: 0.3});
  box(40, 0.6, 26, 'plankL', 0, FL + 0.0, 0, {r: 0.05});
  const LR = 1.0, NL = 11; // брёвна
  const logX = (y, z, len, role, parent) => { const m = add(new THREE.CylinderGeometry(LR, LR, len, 10), role, 0, y, z, {parent}); m.rotation.z = Math.PI / 2; return m; };
  const logZ = (x, y, len, role) => { const m = add(new THREE.CylinderGeometry(LR, LR, len, 10), role, x, y, 0); m.rotation.x = Math.PI / 2; return m; };
  for (let i = 0; i < NL; i++) { const y = FL + 1 + i * 2; logX(y, -HD, 2 * HW + 3.4, i % 2 ? 'log' : 'logD'); }
  for (let i = 0; i < NL; i++) { const y = FL + 2 + i * 2; for (const s of [-1, 1]) logZ(s * HW, y, 2 * HD + 3.4, i % 2 ? 'logD' : 'log'); }
  // передняя стена (уезжает): брёвна с проёмом двери, дверь, окошко, фонарь, веник
  const front = new THREE.Group(); scene.add(front);
  for (let i = 0; i < NL; i++) { const y = FL + 1 + i * 2;
    if (y < FL + 17) { const a = -HW - 1.7, b = 7; const m = logX(y, HD, b - a, i % 2 ? 'log' : 'logD', front); m.position.x = (a + b) / 2;
      const m2 = logX(y, HD, 4.7, i % 2 ? 'log' : 'logD', front); m2.position.x = 19.35; }
    else logX(y, HD, 2 * HW + 3.4, i % 2 ? 'log' : 'logD', front); }
  for (let i = 0; i < 5; i++) box(1.95, 16.4, 0.6, i % 2 ? 'door' : 'logD', 8 + i * 2, FL + 8.4, HD + 0.2, {parent: front, r: 0.05});
  box(0.9, 0.5, 0.8, 'metal', 9, FL + 8.5, HD + 0.8, {parent: front, r: 0.1});
  box(6.4, 5.2, 0.6, 'logD', -6, FL + 14, HD + 1.0, {parent: front, r: 0.05});
  box(5.2, 4.0, 0.3, 'glass', -6, FL + 14, HD + 1.4, {parent: front, cast: false, mat: {emissive: 1, win: 1, ei: 0.8}});
  box(0.25, 4.0, 0.45, 'logD', -6, FL + 14, HD + 1.6, {parent: front, r: 0.02}); box(5.2, 0.25, 0.45, 'logD', -6, FL + 14, HD + 1.6, {parent: front, r: 0.02});
  box(1.4, 1.8, 1.4, 'lamp', 4.6, FL + 15, HD + 1.6, {parent: front, r: 0.15, cast: false, mat: {emissive: 1, win: 1, ei: 1}});
  { const g = new THREE.Group(); g.position.set(-14, FL + 13, HD + 1.4); front.add(g); add(blob(1.6, 41, 0.3, 1.6, 0.9, 1.6, 0.5), 'leafDark', 0, -1.3, 0, {parent: g}); box(0.4, 2.6, 0.4, 'trunk', 0, 1, 0, {parent: g, r: 0.05}); }
  // потолок, крыша со снегом, фронтоны
  box(2 * HW + 1, 1, 2 * HD + 1, 'plankL', 0, CEIL + 0.6, 0, {r: 0.05});
  const TH = Math.atan2(12, 18);
  for (const s of [-1, 1]) { const m = box(2 * HW + 9, 1.0, 21.6, 'roofD', 0, 30.5, s * 9, {r: 0.1}); m.rotation.x = s * TH;
    const n = box(2 * HW + 8.4, 1.0, 21, 'snow', 0, 30.5 + Math.cos(TH) * 1.0, s * 9 + s * Math.sin(TH) * 1.0, {r: 0.4, cast: false}); n.rotation.x = s * TH; }
  { const sh = new THREE.Shape(); sh.moveTo(-HD - 1, 0); sh.lineTo(HD + 1, 0); sh.lineTo(0, 10); sh.closePath();
    for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(sh, {depth: 1.2, bevelEnabled: false}); const m = add(g, 'logL', s * HW - 0.6, CEIL + 1.1, 0, {}); m.rotation.y = Math.PI / 2; m.position.x = s * HW - 0.6; } }
  // сосульки по карнизам
  { const r = rnd(5); for (let i = 0; i < 18; i++) { const x = -HW - 3 + i * 2.6 + r() * 1.2, L = 1.2 + r() * 2.4; for (const s of [-1]) add(new THREE.ConeGeometry(0.28, L, 5), 'ice', x, 24.4 - L / 2, s * 19.5, {rot: [Math.PI, 0, 0], cast: false}); } }

  // ── пол: доски поверх фундамента уже есть; половик у печи
  box(10, 0.2, 7, 'red', 2, FL + 0.42, 6, {r: 0.05, cast: false});
  // ── буржуйка: лежачая бочка на ножках, дверца с огнём спереди (+z), чайник сверху
  const ironC = new THREE.Color('#34353a'), hotC = new THREE.Color('#9c3a22'), emC = new THREE.Color('#ff4a1c');
  const barM = new THREE.MeshStandardMaterial({color: '#34353a', flatShading: false, roughness: 0.55, metalness: 0.35});
  { const m = add(new THREE.CylinderGeometry(BR, BR, BL, 24), 'iron', BX, BY, BZ, {material: barM}); m.rotation.x = Math.PI / 2;
    for (const dz of [-BL / 2 + 0.6, 0, BL / 2 - 0.6]) { const h = add(new THREE.TorusGeometry(BR + 0.05, 0.16, 6, 24), 'ironD', BX, BY, BZ + dz, {material: barM}); }
    for (const [dx, dz] of [[-1.8, -2.6], [1.8, -2.6], [-1.8, 2.6], [1.8, 2.6]]) box(0.45, BY - BR - FL + 0.6, 0.45, 'ironD', BX + dx, (BY - BR + FL + 0.4) / 2 + 0.1, BZ + dz, {r: 0.05});
    box(2.6, 0.4, 3.0, 'ironD', BX, BY + BR - 0.1, BZ, {r: 0.08}); }
  // дверца и огонь за ней
  const fireM = new THREE.MeshBasicMaterial({color: '#ffa040'});
  const fireP = add(new THREE.CircleGeometry(1.25, 20), 'fire', BX, BY - 0.4, BZ + BL / 2 + 0.06, {material: fireM, cast: false});
  { const dr = add(new THREE.RingGeometry(1.25, 1.65, 20), 'ironD', BX, BY - 0.4, BZ + BL / 2 + 0.08, {cast: false, mat: {side: DS}});
    for (let i = -1; i <= 1; i++) box(0.18, 2.3, 0.18, 'ironD', BX + i * 0.6, BY - 0.4, BZ + BL / 2 + 0.2, {r: 0.02, cast: false});
    box(0.9, 0.3, 0.5, 'metal', BX + 1.9, BY - 0.4, BZ + BL / 2 + 0.25, {r: 0.05}); }
  const fireL = new THREE.PointLight('#ffb36a', 0, 40, 1.6); fireL.position.set(BX + 2, BY, BZ + BL / 2 + 4); scene.add(fireL);
  // чайник
  { const g = new THREE.Group(); g.position.set(BX - 0.4, BY + BR + 0.15, BZ); scene.add(g);
    add(new THREE.SphereGeometry(1.25, 14, 10), 'kettle', 0, 1.0, 0, {parent: g, mat: {smooth: true, rough: 0.4, metal: 0.2}}).scale.set(1, 0.8, 1);
    cyl(0.9, 1.15, 0.5, 'kettle', 0, 0.25, 0, {parent: g, seg: 14, mat: {smooth: true, rough: 0.4, metal: 0.2}});
    const sp = cyl(0.14, 0.25, 1.6, 'kettle', 1.4, 1.5, 0, {parent: g, seg: 8, mat: {smooth: true, rough: 0.4, metal: 0.2}}); sp.rotation.z = -0.9;
    add(new THREE.TorusGeometry(0.75, 0.1, 6, 14, Math.PI), 'ironD', 0, 2.0, 0, {parent: g}); }
  // дрова у печки
  { const r = rnd(41); for (let i = 0; i < 7; i++) { const m = add(new THREE.CylinderGeometry(0.55, 0.55, 4.5, 7), i % 2 ? 'log' : 'logL', -3.8 + (i % 4) * 1.15 + (i > 3 ? 0.55 : 0), FL + 0.9 + (i > 3 ? 1.0 : 0), 1.5, {}); m.rotation.x = Math.PI / 2; m.rotation.y = (r() - 0.5) * 0.2; } }

  // ── труба буржуйки: короткий вертикальный участок до колена (всегда), прямая вверх (уходит), горизонталь + стояк (появляются)
  const pipeM = new THREE.MeshStandardMaterial({color: '#2e2f33', roughness: 0.5, metalness: 0.35});
  cyl(0.75, 0.75, PY - (BY + BR) , 'ironD', BX, (PY + BY + BR) / 2, PZ, {seg: 14, material: pipeM});
  add(new THREE.SphereGeometry(0.85, 12, 8), 'ironD', BX, PY, PZ, {material: pipeM});
  const straight = add((() => { const g = new THREE.CylinderGeometry(0.75, 0.75, 44 - PY, 14); g.translate(0, (44 - PY) / 2, 0); return g; })(), 'ironD', BX, PY, PZ, {material: pipeM});
  const capA = cyl(1.2, 1.2, 0.8, 'ironD', BX, 44, PZ, {seg: 14, material: pipeM});
  const HL = RX - BX;
  const horG = new THREE.CylinderGeometry(0.75, 0.75, HL, 18, 12); horG.rotateZ(-Math.PI / 2); horG.translate(HL / 2, 0, 0);
  const hc = new Float32Array(horG.attributes.position.count * 3); horG.setAttribute('color', new THREE.BufferAttribute(hc, 3));
  const horM = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: 0.5, metalness: 0.3});
  const hor = add(horG, 'ironD', BX, PY, PZ, {material: horM});
  const elbow = add(new THREE.SphereGeometry(0.85, 12, 8), 'ironD', RX, PY, PZ, {material: pipeM});
  const riser = add((() => { const g = new THREE.CylinderGeometry(0.75, 0.75, 42 - PY, 14); g.translate(0, (42 - PY) / 2, 0); return g; })(), 'ironD', RX, PY, PZ, {material: pipeM});
  const capB = cyl(1.2, 1.2, 0.8, 'ironD', RX, 42, PZ, {seg: 14, material: pipeM});
  const smokeA = K.smoke(BX, 45, PZ, 7, 6), smokeB = K.smoke(RX, 43, PZ, 7, 6);
  const parr = []; for (const x of [-4, 3, 10]) { const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: '#e8743c', transparent: true, opacity: 0.9, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, [x, PY - 1.6, PZ + 2], [x, PY - 6.5, PZ + 4]); m.geometry.dispose(); m.geometry = arrowGeo(L, 1.8); parr.push(m); }

  // ── кирпичный экран вокруг бочки (U: зад, бока), ряды растут
  const brM = new THREE.MeshStandardMaterial({color: '#b5553a', flatShading: true, roughness: 0.95});
  const brM2 = new THREE.MeshStandardMaterial({color: '#9e4a32', flatShading: true, roughness: 0.95});
  const courses = []; { const NC = 9, bh = 1.05;
    for (let k = 0; k < NC; k++) { const g = new THREE.Group(); g.position.y = FL + 0.3 + k * bh; scene.add(g); courses.push(g); const off = (k % 2) * 1.3;
      for (let i = -3; i <= 2; i++) { const x = BX + i * 2.6 + off; if (x < BX - 6.0 || x > BX + 6.0) continue; add(rbox(2.5, bh - 0.08, 1.2, 0.08), 'brick', x, bh / 2, BZ - BL / 2 - 1.6, {parent: g, material: (i + k) % 3 ? brM : brM2}); }
      for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const z = BZ - BL / 2 - 1.6 + 1.9 + j * 2.6 - (k % 2) * 0.6; if (z > BZ + BL / 2 - 0.4) continue; add(rbox(1.2, bh - 0.08, 2.5, 0.08), 'brick', BX + s * 6.1, bh / 2, z, {parent: g, material: (j + k) % 3 ? brM : brM2}); } } }

  // ── кирпичная печь справа у задней стены (ряды), дверца, своя труба
  const kM = new THREE.MeshStandardMaterial({color: '#c06446', flatShading: true, roughness: 0.95}), kM2 = new THREE.MeshStandardMaterial({color: '#a9533a', flatShading: true, roughness: 0.95});
  const kc = []; { const N = 14, bh = KH / N; for (let k = 0; k < N; k++) { const g = new THREE.Group(); g.position.y = FL + 0.3 + k * bh; scene.add(g); kc.push(g);
    add(rbox(KW + (k % 2) * 0.12, bh - 0.1, KD + (k % 2) * 0.12, 0.12), 'brick', KX, bh / 2, KZ, {parent: g, material: k % 2 ? kM : kM2}); }
    for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.position.y = FL + 0.3 + KH + k * 1.0; scene.add(g); kc.push(g); add(rbox(3.4, 0.92, 3.4, 0.1), 'brick', KX + 1.5, 0.5, -10, {parent: g, material: k % 2 ? kM : kM2}); } }
  const kdoor = box(3.2, 2.4, 0.3, 'ironD', KX - 1.5, FL + 4.5, KZ + KD / 2 + 0.25, {r: 0.08});
  const kfM = new THREE.MeshBasicMaterial({color: '#ff9a3c', transparent: true, opacity: 0});
  const kf = add(new THREE.PlaneGeometry(2.0, 1.1), 'fire', KX - 1.5, FL + 4.3, KZ + KD / 2 + 0.5, {material: kfM, cast: false});
  box(4.0, 0.5, 0.4, 'ironD', KX - 1.5, FL + 9, KZ + KD / 2 + 0.25, {r: 0.05});
  { const g = new THREE.Group(); scene.add(g); kc.push(g); cyl(1.6, 1.6, 44 - CEIL - 1.2, 'brick', KX + 1.5, (44 + CEIL + 1.2) / 2, -10, {parent: g, seg: 4, material: kM}); }

  // ── градусник комнаты на задней стене (−20..+40)
  box(5.2, 7.2, 0.4, 'logL', -1, FL + 13, -12.0, {r: 0.1});
  const nd = (() => { const g = new THREE.Group(); g.position.set(-1, FL + 13.6, -11.6); scene.add(g);
    cyl(2.3, 2.3, 0.5, 'metal', 0, 0, 0, {parent: g, seg: 24, rot: [Math.PI / 2, 0, 0], mat: {smooth: true, metal: 0.4}});
    add(new THREE.CircleGeometry(2.05, 28), 'dialW', 0, 0, 0.27, {parent: g, cast: false, mat: {smooth: true}});
    for (const [a0, a1, col] of [[135, 45, '#4f8fe8'], [45, -45, '#e6a03c'], [-45, -135, '#d8402e']])
      add(new THREE.RingGeometry(1.5, 1.9, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180), col, 0, 0, 0.31, {parent: g, cast: false, material: new THREE.MeshBasicMaterial({color: col})});
    const n = new THREE.Group(); n.position.z = 0.4; g.add(n);
    box(0.22, 1.7, 0.06, 'dark', 0, 0.7, 0, {parent: n, r: 0.02, cast: false}); cyl(0.24, 0.24, 0.1, 'dark', 0, 0, 0, {parent: n, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
    return n; })();
  // тёплый/холодный тон комнаты на задней стене
  const tintM = new THREE.MeshBasicMaterial({color: '#4f8fe8', transparent: true, opacity: 0, depthWrite: false, side: DS});
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW - 2, CEIL - FL - 0.4), tintM); tint.position.set(0, (CEIL + FL) / 2, -HD + LR + 0.25); tint.renderOrder = 5; scene.add(tint);
  const cCold = new THREE.Color('#4f8fe8'), cWarm = new THREE.Color('#f08a3c');
  // стрелки жара от бочки
  const airA = []; for (const [a, b] of [[[BX, BY + BR + 3.2, BZ + 2], [BX, BY + BR + 9.5, BZ + 2]], [[BX + BR + 1.2, BY + 1, BZ + 3], [BX + BR + 9, BY + 3.5, BZ + 4]], [[BX + BR + 1.2, BY - 2.2, BZ + 3], [BX + BR + 9, BY - 3.2, BZ + 5]]]) {
    const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: '#e8743c', transparent: true, opacity: 0.9, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, a, b); m.geometry.dispose(); m.geometry = arrowGeo(L, 2.0); airA.push(m); }

  // ── снаружи: поленница, бочка, санки, сугробы, ступени
  { const r = rnd(9); for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) { const m = add(new THREE.CylinderGeometry(0.85, 0.85, 6, 7), i % 3 ? 'log' : 'logL', -HW - 4.5, 0.9 + row * 1.6, -10 + i * 1.75 + (row % 2) * 0.85, {}); m.rotation.z = Math.PI / 2; m.rotation.x = (r() - 0.5) * 0.08; }
    box(6.6, 0.8, 17, 'roofD', -HW - 4.5, 9.3, -2, {r: 0.1}); box(6.2, 0.8, 16.4, 'snow', -HW - 4.5, 10.2, -2, {r: 0.3, cast: false}); }
  { const x = HW + 5, z = 10; cyl(2.6, 2.3, 6, 'barrel', x, 3, z, {seg: 14}); for (const y of [1.2, 4.8]) cyl(2.62, 2.62, 0.4, 'hoop', x, y, z, {seg: 14, open: true, mat: {side: DS}}); add(blob(2.3, 51, 0.2, 1.4, 1, 0.35, 1), 'snow', x, 6.3, z, {cast: false}); }
  { const g = new THREE.Group(); g.position.set(30, 0.3, 30); g.rotation.y = 0.6; scene.add(g); for (const s of [-1, 1]) box(0.4, 0.5, 9, 'red', s * 2, 0.25, 0, {parent: g, r: 0.1});
    for (let i = 0; i < 5; i++) box(4.6, 0.4, 1.0, 'logL', 0, 1.6, -3 + i * 1.5, {parent: g, r: 0.08}); for (const s of [-1, 1]) for (const z of [-3, 3]) box(0.35, 1.3, 0.35, 'red', s * 2, 0.9, z, {parent: g, r: 0.05}); }
  for (let i = 0; i < 3; i++) box(8, 1.0, 2.2, 'logD', 11, FL - 0.6 - i * 1.0, HD + 2.2 + i * 2.2, {r: 0.1});
  for (const [x, z, rr] of [[-22, 14, 3.5], [24, -14, 4], [-24, -16, 3.2], [16, 20, 2.8], [-6, 22, 3]]) add(blob(rr, x * 3, 0.15, 1.2, 1.6, 0.45, 1.0), 'snow', x, 0.2, z, {cast: false});
  // ели и берёзы вокруг
  for (const [x, z, s] of [[-60, -30, 11], [-120, -25, 9], [60, -45, 8], [70, -40, 10], [86, 0, 12], [-100, -50, 12], [110, -60, 11], [-35, -55, 9]]) K.fir(x, S(x, z) - 0.2, z, s, true);
  for (const [x, z, h, sd] of [[-45, -40, 30, 71], [62, -22, 34, 72], [-70, -60, 36, 73], [80, -72, 30, 74]]) K.tree(x, S(x, z), z, h, 10, sd, {bare: true, snow: true});
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];

  const tmp = new THREE.Color(), cP = new THREE.Color('#2e2f33'), cR = new THREE.Color('#a8402a');
  const pos = horG.attributes.position;
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const cu = sm(q.cut ?? 1); front.visible = cu < 0.995; front.position.set(0, 30 * cu, 22 * cu);
    const fi = cl(q.fire ?? 1), he = cl(q.heat ?? 0);
    fireM.color.set('#3a160c').lerp(tmp.set('#ffa040'), fi); fireM.color.lerp(tmp.set('#ffd27a'), 0.15 * fi * (0.5 + 0.5 * Math.sin(t * 7)));
    fireL.intensity = (14 + 3 * Math.sin(t * 5.3)) * fi;
    barM.color.copy(ironC).lerp(hotC, Math.pow(he, 1.6)); barM.emissive.copy(emC); barM.emissiveIntensity = 0.55 * he * he;
    const pp = cl(q.pipe ?? 0), a1 = sm(pp / 0.6), a2 = sm((pp - 0.55) / 0.35), a3 = sm((pp - 0.3) / 0.6);
    hor.visible = a1 > 0.005; hor.scale.x = Math.max(0.005, a1); elbow.visible = a1 > 0.98; riser.visible = a2 > 0.005; riser.scale.y = Math.max(0.005, a2); capB.visible = a2 > 0.98;
    straight.visible = a3 < 0.995; straight.scale.y = Math.max(0.005, 1 - a3); capA.visible = a3 < 0.02;
    smokeA(t, fi * (1 - a3)); smokeB(t, fi * a2);
    const ph = cl(q.pipeHot ?? pp) * fi;
    for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / HL; tmp.copy(cP).lerp(cR, ph * Math.pow(1 - u, 1.4)); hc[i * 3] = tmp.r; hc[i * 3 + 1] = tmp.g; hc[i * 3 + 2] = tmp.b; }
    horG.attributes.color.needsUpdate = true;
    const pa = cl(q.parr ?? 0); parr.forEach((m, i) => { const v = sm(pa * 2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    // экран
    const br = cl(q.brick ?? 0) * courses.length; courses.forEach((g, k) => { const v = cl(br - k); g.visible = v > 0.01; g.scale.y = Math.max(0.01, sm(v)); });
    const bh = cl(q.bhot ?? 0); for (const m of [brM, brM2]) { m.emissive.set('#ff5a1e'); m.emissiveIntensity = 0.32 * bh; }
    // кирпичная печь
    const kk = cl(q.kir ?? 1) * kc.length; kc.forEach((g, k) => { const v = cl(kk - k); g.visible = v > 0.01; g.scale.y = Math.max(0.01, sm(v)); });
    kdoor.visible = (q.kir ?? 1) > 0.25;
    kfM.opacity = cl(q.kfire ?? 0) * (0.85 + 0.15 * Math.sin(t * 6)); kf.visible = kfM.opacity > 0.02 && kdoor.visible;
    const kh = cl(q.khot ?? 0); for (const m of [kM, kM2]) { m.emissive.set('#ff6a2a'); m.emissiveIntensity = 0.18 * kh; }
    nd.rotation.z = lerp(135, -135, cl(((q.tRoom ?? 0) + 20) / 60)) * Math.PI / 180;
    const w = cl(q.warm ?? 0); tintM.color.copy(cCold).lerp(cWarm, w); tintM.opacity = 0.16 + 0.06 * Math.abs(w - 0.5) * 2;
    const ar = cl(q.air ?? 0); airA.forEach((m, i) => { const v = sm(ar * 2.2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
