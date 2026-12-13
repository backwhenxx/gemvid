// @ts-nocheck
// Мир «Сауна: +100 °C и не обжигает» (13.12, «Хм, интересно!»): зимний берег замёрзшего озера, золотой час. 1 ед. ≈ 10 см.
// В центре — бревенчатая сауна 40×26 (пол на y=FL), передняя стена (front) уезжает — разрез-«аквариум».
// Внутри: печь-каменка слева (железо, огонь в дверце, камни в сетке, труба с дымом), двухъярусные полки справа у задней стены,
// между ними — два больших термометра (под потолком и у пола), кадушка с ковшом на полу.
// q: t, cut (передняя стена снята 0..1), tTop / tBot (°C на термометрах), dots (редкие частицы воздуха 0..1),
//    air (стрелки круговорота 0..1), strat (слои тепла на задней стене 0..1), pour (ковш: 0 в кадушке → 0.6 над камнями → 1 вылил),
//    steam (пар с камней 0..1), fire (огонь в топке 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const FL = 3, HW = 20, HD = 13, CEIL = 25; // пол, полуширина, полуглубина, потолок
const ST = [-13, -5]; // печь (x, z)
const STONE_Y = FL + 19; // верх камней

export function S(x, z) {
  const near = sm((Math.hypot(x, z) - 45) / 40);
  const lake = sm((-z - 62) / 14);
  return near * (1.2 * vnoise(x * 0.03, 1, z * 0.03) + 0.6 * vnoise(x * 0.09, 2, z * 0.09)) * (1 - lake) - 4 * lake;
}
export const T = {
  sauna: [-8, 30, 14], stove: [-13, FL + 9, -1.3], stones: [-12, STONE_Y, -3], shelf: [10, FL + 12.6, -8], shelfLow: [10, FL + 6.6, -3.5],
  dialTop: [-4, FL + 19, -10.6], dialBot: [-4, FL + 3.6, -10.6], bucket: [-4, FL + 3.2, 3], door: [-13, FL + 4, -1.2], lake: [40, 0, -150],
  steam: [-11, FL + 22, -4], ceil: [6, FL + 21, 0], floor: [6, FL + 1.5, 2], chimney: [-13, 40, -8],
};
export const CAMS = {
  wide: {pos: [62, 40, 104], look: [0, 14, -10], fov: 42},
  ext: {pos: [34, 26, 84], look: [0, 16, 0], fov: 42},
  in: {pos: [2, 18, 68], look: [1, 14, -4], fov: 42},
  top: {pos: [-3, 22, 30], look: [-4, 20, -10], fov: 40},
  dials: {pos: [-3, 13, 30], look: [-4, 11.5, -11], fov: 40},
  bucket: {pos: [3, 12, 22], look: [-4, 6, 2], fov: 40},
  stove: {pos: [-4, 15, 26], look: [-12, 12, -5], fov: 40},
  shelf: {pos: [18, 16, 30], look: [8, 11, -7], fov: 40},
  steam: {pos: [-2, 20, 32], look: [-10, 19, -5], fov: 40},
  lake: {pos: [58, 34, 70], look: [10, 6, -90], fov: 42},
  cover: {pos: [6, 17, 46], look: [-3, 14, -4], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 17, 0], r: [135, 88], h: [34, 10], a: [-80, 15], fov: 42},
  mid: {c: [0, 15, -3], r: [52, 46], h: [8, 4], a: [32, -28], fov: 42},
  fin: {c: [0, 17, 0], r: [88, 135], h: [10, 34], a: [15, -80], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const orientArrow = (m, a, b, face = [0, 0.1, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const L = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return L; };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 240; scene.fog.far = 720; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -90; c.right = 90; c.top = 90; c.bottom = -90; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {log: '#a87a52', logD: '#8a6244', logL: '#c4a27e', plankL: '#d2b48e', iron: '#35363b', ironD: '#26272b', stoneA: '#8d8780', stoneB: '#6a655f',
    fire: '#ff9a3c', roofD: '#5b4636', hoop: '#4a4d55', waterB: '#5f9fd0', red: '#c8402e', ice: '#d4e6f0', hole: '#24405a', dialW: '#fbf6ec', towel: '#d8503e'});
  const {add, box, cyl, blob, cloud, M} = K;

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

  // ── сауна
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

  // ── печь-каменка
  box(7, 12, 7, 'iron', ST[0], FL + 6.3, ST[1], {r: 0.25, mat: {smooth: true, metal: 0.4, rough: 0.55}});
  box(7.6, 0.6, 7.6, 'ironD', ST[0], FL + 12.4, ST[1], {r: 0.1});
  box(3.8, 3.2, 0.4, 'ironD', ST[0], FL + 4, ST[1] + 3.65, {r: 0.1, mat: {smooth: true, metal: 0.5, rough: 0.4}});
  const fireM = M('fire', {emissive: 1, ei: 1.4}); const fireB = add(new THREE.BoxGeometry(2.6, 1.0, 0.2), 'fire', ST[0], FL + 4.3, ST[1] + 3.95, {material: fireM, cast: false});
  box(1.8, 0.35, 0.5, 'ironD', ST[0], FL + 2.2, ST[1] + 4.0, {r: 0.1});
  // сетка для камней
  for (const [dx, dz] of [[-3.8, -3.8], [3.8, -3.8], [-3.8, 3.8], [3.8, 3.8]]) box(0.35, 7, 0.35, 'ironD', ST[0] + dx, FL + 16, ST[1] + dz, {r: 0.05});
  for (const y of [FL + 15, FL + 18.5]) for (const [w, d, dx, dz] of [[7.9, 0.3, 0, -3.8], [7.9, 0.3, 0, 3.8], [0.3, 7.9, -3.8, 0], [0.3, 7.9, 3.8, 0]]) box(w, 0.3, d, 'ironD', ST[0] + dx, y, ST[1] + dz, {r: 0.05});
  { const r = rnd(23); for (let i = 0; i < 30; i++) { const x = ST[0] + (r() - 0.5) * 6.4, z = ST[1] + (r() - 0.5) * 6.4, y = FL + 13.5 + r() * 4.6 + (i > 22 ? 1 : 0);
    add(blob(1.1 + r() * 0.7, 300 + i, 0.25, 1.4, 1.1, 0.8, 1), r() < 0.5 ? 'stoneA' : 'stoneB', x, y, z, {rot: [r() * 3, r() * 3, 0]}); } }
  cyl(1.1, 1.1, 44 - (FL + 12), 'ironD', ST[0], (44 + FL + 12) / 2, -9, {seg: 12, mat: {smooth: true, metal: 0.4}});
  cyl(2.0, 2.0, 1.2, 'ironD', ST[0], 44, -9, {seg: 12, mat: {smooth: true}});
  const smoke = K.smoke(ST[0], 45, -9, 7, 7);
  const fireL = new THREE.PointLight('#ffb36a', 20, 46, 1.6); fireL.position.set(ST[0] + 3, FL + 6, ST[1] + 6); scene.add(fireL);

  // ── полки у задней стены (x 0..19)
  for (let i = 0; i < 5; i++) box(19, 0.6, 1.05, i % 2 ? 'plankL' : 'logL', 9.5, FL + 12, -11.6 + i * 1.25, {r: 0.08});
  for (let i = 0; i < 3; i++) box(19, 0.6, 1.05, i % 2 ? 'plankL' : 'logL', 9.5, FL + 6, -5.2 + i * 1.25, {r: 0.08});
  for (const x of [0.8, 9.5, 18.2]) { box(0.9, 11.7, 0.9, 'logD', x, FL + 0.3 + 5.85, -6.6, {r: 0.05}); box(0.9, 5.7, 0.9, 'logD', x, FL + 0.3 + 2.85, -2.9, {r: 0.05});
    box(0.8, 0.8, 7, 'logD', x, FL + 11.3, -9, {r: 0.05}); }
  box(19, 1.4, 0.5, 'logL', 9.5, FL + 15.5, -11.3, {r: 0.1});
  // полотенце и шапка на полке
  box(5, 0.35, 3, 'towel', 13, FL + 12.5, -9, {r: 0.1}); add(new THREE.ConeGeometry(1.5, 2.2, 10), 'snowShade', 4, FL + 13.4, -9.5, {mat: {smooth: true}});

  // ── термометры (доска + два циферблата)
  box(5, 21, 0.4, 'logL', -4, FL + 11.5, -11.5, {r: 0.1});
  const dial = (y) => { const g = new THREE.Group(); g.position.set(-4, y, -11.0); scene.add(g);
    cyl(2.1, 2.1, 0.5, 'metal', 0, 0, 0, {parent: g, seg: 24, rot: [Math.PI / 2, 0, 0], mat: {smooth: true, metal: 0.4}});
    add(new THREE.CircleGeometry(1.85, 28), 'dialW', 0, 0, 0.27, {parent: g, cast: false, mat: {smooth: true}});
    for (const [a0, a1, col] of [[135, 45, '#4f8fe8'], [45, -45, '#e6a03c'], [-45, -135, '#d8402e']])
      add(new THREE.RingGeometry(1.35, 1.7, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180), col, 0, 0, 0.31, {parent: g, cast: false, material: new THREE.MeshBasicMaterial({color: col})});
    const nd = new THREE.Group(); nd.position.z = 0.4; g.add(nd);
    box(0.2, 1.5, 0.06, 'dark', 0, 0.62, 0, {parent: nd, r: 0.02, cast: false}); cyl(0.22, 0.22, 0.1, 'dark', 0, 0, 0, {parent: nd, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
    return nd; };
  const ndTop = dial(FL + 19), ndBot = dial(FL + 3.6);
  // слои тепла на задней стене (между брёвнами и доской)
  const NV = 24, sG = new THREE.PlaneGeometry(2 * HW - 2, CEIL - FL, 1, NV), sc = new Float32Array((NV + 1) * 2 * 3); sG.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  { const cH = new THREE.Color('#e8743c'), cC = new THREE.Color('#4f8fe8'), c = new THREE.Color(); for (let j = 0; j <= NV; j++) { c.copy(cH).lerp(cC, sm(j / NV * 1.1)); for (let s = 0; s < 2; s++) { const o = (j * 2 + s) * 3; sc[o] = c.r; sc[o + 1] = c.g; sc[o + 2] = c.b; } } }
  const stratM = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: DS});
  const strat = new THREE.Mesh(sG, stratM); strat.position.set(0, (CEIL + FL) / 2, -HD + LR + 0.3); strat.renderOrder = 5; scene.add(strat);

  // ── кадушка с водой и ковш
  const BK = [-4, 3];
  cyl(2.1, 1.75, 3.6, 'logD', BK[0], FL + 0.3 + 1.8, BK[1], {seg: 16, open: true, mat: {side: DS}});
  cyl(1.75, 1.75, 0.3, 'logD', BK[0], FL + 0.45, BK[1], {seg: 16});
  for (const y of [FL + 1.2, FL + 3.1]) cyl(lerp(1.8, 2.1, (y - FL - 0.3) / 3.6) + 0.12, lerp(1.8, 2.1, (y - FL - 0.3) / 3.6) + 0.12, 0.35, 'hoop', BK[0], y, BK[1], {seg: 16, open: true, mat: {side: DS, smooth: true, metal: 0.4}});
  { const w = add(new THREE.CircleGeometry(1.95, 16), 'waterB', BK[0], FL + 3.3, BK[1], {cast: false, mat: {smooth: true, rough: 0.2}}); w.rotation.x = -Math.PI / 2; }
  const ladle = new THREE.Group(); scene.add(ladle);
  add(new THREE.SphereGeometry(0.95, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 'metal', 0, 0.6, 0, {parent: ladle, mat: {smooth: true, metal: 0.5, side: DS, rough: 0.35}});
  box(0.35, 0.35, 6, 'logL', 0, 0.9, 3.2, {parent: ladle, r: 0.08});
  const drops = []; { const dm = new THREE.MeshBasicMaterial({color: '#7fb8e8'}); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), dm); m.renderOrder = 9; scene.add(m); drops.push(m); } }
  // пар: полупрозрачные клубы от камней к потолку и вправо
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.3, depthWrite: false, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5});
  const wisps = []; for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(blob(1.4, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); wisps.push(m); }
  // частицы воздуха (редкие)
  const dotM = new THREE.MeshBasicMaterial({color: '#f0a050', transparent: true, opacity: 0.85, depthWrite: false}); const dots = [];
  { const r = rnd(77); for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), dotM); m.renderOrder = 9; scene.add(m); dots.push({m, x: -8 + r() * 26, y: FL + 2 + r() * 20, z: -1 + r() * 9, ph: r() * 6.28}); } }
  // стрелки круговорота воздуха
  const airA = []; for (const [a, b, col] of [[[-8, FL + 9, 3], [-8, FL + 20, 3], '#e8743c'], [[-5, FL + 21.3, 3], [15, FL + 21.3, 3], '#e8743c'], [[18, FL + 18, 3], [18, FL + 6, 3], '#e6a03c'], [[15, FL + 1.8, 4], [-4, FL + 1.8, 4], '#4f8fe8']]) {
    const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: 0.9, depthWrite: false, side: DS})); m.renderOrder = 10; scene.add(m);
    const L = orientArrow(m, a, b); m.geometry.dispose(); m.geometry = arrowGeo(L, 2.2); airA.push(m); }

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

  const v3 = new THREE.Vector3(), L0 = new THREE.Vector3(BK[0] + 0.6, FL + 3.4, BK[1] - 1.2), L1 = new THREE.Vector3(ST[0] + 1.5, STONE_Y + 4.5, ST[1] + 3.5);
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    smoke(t, 1);
    const cu = sm(q.cut ?? 0); front.visible = cu < 0.995; front.position.set(0, 30 * cu, 22 * cu);
    const fi = q.fire ?? 1; fireM.emissiveIntensity = 1.2 + 0.25 * Math.sin(t * 7) * fi; fireL.intensity = 18 + 3 * Math.sin(t * 5.3);
    ndTop.rotation.z = lerp(135, -135, cl((q.tTop ?? 20) / 120)) * Math.PI / 180;
    ndBot.rotation.z = lerp(135, -135, cl((q.tBot ?? 20) / 120)) * Math.PI / 180;
    stratM.opacity = 0.38 * cl(q.strat ?? 0); strat.visible = stratM.opacity > 0.01;
    const ar = cl(q.air ?? 0); airA.forEach((m, i) => { const v = sm(ar * 2.2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    const dt = cl(q.dots ?? 0); dots.forEach(({m, x, y, z, ph}) => { m.visible = dt > 0.01; m.scale.setScalar(Math.max(0.01, dt)); m.position.set(x + 0.8 * Math.sin(t * 0.4 + ph), y + 0.8 * Math.sin(t * 0.33 + ph * 1.7), z); });
    // ковш: 0..0.6 — поднимается из кадушки к камням, 0.6..1 — наклон и капли
    const pr = cl(q.pour ?? 0), mv = sm(pr / 0.6), tl = sm((pr - 0.6) / 0.25);
    v3.copy(L0).lerp(L1, mv); v3.y += Math.sin(mv * Math.PI) * 4; ladle.position.copy(v3);
    ladle.rotation.set(lerp(-0.35, -0.15, mv) + tl * 1.2, lerp(0.4, -0.6, mv), 0);
    drops.forEach((m, i) => { const u = ((t * 1.6 + i / drops.length) % 1 + 1) % 1, on = tl > 0.3 && pr < 0.999; m.visible = on;
      m.position.set(L1.x + (hash3(i, 1, 1) - 0.5) * 1.2, L1.y - 0.5 - u * (L1.y - STONE_Y - 0.5), L1.z - 1.0 + (hash3(i, 2, 1) - 0.5) * 1.2); });
    const stm = cl(q.steam ?? 0);
    wisps.forEach((m, i) => { const u = ((t * 0.16 + hash3(i, 3, 4)) % 1 + 1) % 1, k = hash3(i, 5, 6);
      const yy = STONE_Y + 1 + u * 7, side = sm((u - 0.45) / 0.5) * 22 * (0.3 + k);
      m.position.set(ST[0] + (hash3(i, 1, 2) - 0.5) * 5 + side, Math.min(yy, CEIL - 2.2), ST[1] + (hash3(i, 4, 2) - 0.5) * 5 + u * 3);
      const v = stm * Math.sin(Math.PI * u), s = Math.max(0.01, (0.8 + u * 1.8) * v); m.scale.set(s * 1.4, s * 0.7, s * 1.3); m.rotation.set(u * 2 + i, i, u); m.visible = v > 0.02; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
