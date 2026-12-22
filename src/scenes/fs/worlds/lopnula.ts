// @ts-nocheck
// Мир «Лопнула» (22.12, «Минута знаний!»): дачный сруб зимой (каркас из burzhuyka.ts), отопления нет, передняя стена снята. 1 ед. ≈ 10 см.
// Внутри — водопровод «рентгеном»: прозрачная труба, стояк из пола у левой (холодной) стены → горизонталь вдоль задней стены →
// кран над раковиной справа. Лёд растёт от стены (ice), вода за пробкой краснеет от давления (press), манометр, раздутие и трещина
// далеко ото льда (bulge, burst), струя (spray), лужа (puddle), капли из приоткрытого крана (open, drip), утеплитель у стены (insul).
// q: t, cut, ice, press, push (стрелки в воде), cold (стрелки мороза), bulge, burst, spray, puddle, open, drip, insul (всё 0..1), tRoom (°C −30..30)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const FL = 3, HW = 20, HD = 13, CEIL = 25;
const PY = 15, PZ = -9, PR = 1.0, RX = -17, VX = 12; // высота горизонтали, z трубы, радиус, x стояка, x крана
const BXp = 4, GX = 8; // место разрыва, манометр
const IL = 13.5; // длина ледяной пробки по горизонтали при ice=1 (от стояка)
const SINKY = 11; // верх тумбы

export function S(x, z) {
  const near = sm((Math.hypot(x, z) - 45) / 40);
  const lake = sm((-z - 62) / 14);
  return near * (1.2 * vnoise(x * 0.03, 1, z * 0.03) + 0.6 * vnoise(x * 0.09, 2, z * 0.09)) * (1 - lake) - 4 * lake;
}
export const T = {
  burst: [BXp, PY + 0.4, PZ + 1], ice: [RX + 6, PY + 0.4, PZ + 1], riser: [RX, PY - 4, PZ + 1], wall: [-HW + 0.5, PY + 3, PZ + 3],
  valve: [VX, PY + 0.6, PZ + 1], gauge: [GX, PY + 4.4, PZ + 0.6], puddle: [BXp, FL + 0.6, PZ + 7], spout: [VX + 1.4, SINKY + 1.4, PZ + 1],
  sink: [VX + 1.4, SINKY + 0.6, PZ + 1], dial: [-3, FL + 17, -11.2], insul: [RX + 2, PY + 1.2, PZ + 1.4], house: [-8, 30, 14],
};
export const CAMS = {
  c1: {pos: [-1, 16, 44], look: [-1, 13.5, -8], fov: 44},
  c1b: {pos: [1, 15.5, 36], look: [1, 13, -8], fov: 44},
  ice: {pos: [-11, 16, 30], look: [-12, 13.5, -8], fov: 42},
  wall: {pos: [-8, 19, 50], look: [-15, 13, -8], fov: 44},
  wall2: {pos: [-10, 17, 36], look: [-14, 13.5, -8], fov: 42},
  ice2: {pos: [-8, 16, 28], look: [-11, 14, -8], fov: 42},
  push: {pos: [0, 17, 42], look: [0, 14, -8], fov: 44},
  tap: {pos: [10, 15, 30], look: [11, 13, -7], fov: 42},
  gauge: {pos: [7, 17, 30], look: [6, 15, -8], fov: 42},
  burst: {pos: [5, 15, 30], look: [4, 13, -6], fov: 42},
  puddle: {pos: [4, 21, 36], look: [4, 9, -4], fov: 44},
  tap2: {pos: [11, 14.5, 26], look: [12, 12.5, -7], fov: 42},
  drip: {pos: [0, 17, 50], look: [0, 13.5, -8], fov: 44},
  insul: {pos: [-10, 16, 32], look: [-13, 13, -8], fov: 42},
  cover: {pos: [0, 16, 46], look: [-1, 13.5, -8], fov: 44},
  midStart: {pos: [-23, 22, 37.30], look: [2, 13, -6], fov: 44},
  midEnd: {pos: [18.90, 17, 30.25], look: [2, 13, -6], fov: 44},
  finStart: {pos: [75.60, 31.5, 56.28], look: [-1, 13.5, -8], fov: 44},
};
export const ORBITS = {
  mid: {c: [2, 13, -6], r: [50, 40], h: [9, 4], a: [-30, 25], fov: 44},
  fin: {c: [-1, 13.5, -8], r: [100, 52], h: [18, 2.5], a: [50, 0], fov: 44},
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

  // ── водопровод «рентгеном»
  const shellM = new THREE.MeshStandardMaterial({color: '#dfe7ec', transparent: true, opacity: 0.3, depthWrite: false, roughness: 0.25, metalness: 0.1});
  const RY0 = FL - 2.5, RH = PY - RY0; // стояк от фундамента до горизонтали
  const HL = VX - 0.8 - RX;
  const sh = (m) => { m.renderOrder = 6; m.castShadow = false; return m; };
  sh(cyl(PR, PR, RH, 'glass', RX, RY0 + RH / 2, PZ, {seg: 18, material: shellM}));
  sh(add(new THREE.SphereGeometry(PR, 16, 12), 'glass', RX, PY, PZ, {material: shellM}));
  { const g = new THREE.CylinderGeometry(PR, PR, HL, 18); g.rotateZ(-Math.PI / 2); sh(add(g, 'glass', RX + HL / 2, PY, PZ, {material: shellM})); }
  // муфты и хомуты к стене
  const ringM = new THREE.MeshStandardMaterial({color: '#8a949c', roughness: 0.45, metalness: 0.5});
  for (const x of [-9, 0, 9]) { const m = add(new THREE.TorusGeometry(PR + 0.06, 0.16, 6, 20), 'metal', x, PY, PZ, {material: ringM}); m.rotation.y = Math.PI / 2;
    box(0.5, 0.4, 2.0, 'metal', x, PY, PZ - 1.9, {r: 0.05, material: ringM}); }
  for (const y of [FL + 4, FL + 9]) { const m = add(new THREE.TorusGeometry(PR + 0.06, 0.16, 6, 20), 'metal', RX, y, PZ, {material: ringM}); m.rotation.x = Math.PI / 2; }
  // вода внутри: стояк, горизонталь (единичная длина, масштаб по x)
  const watM = new THREE.MeshStandardMaterial({color: '#4f9ad8', roughness: 0.3, emissive: '#000000'});
  const wR = add(new THREE.CylinderGeometry(0.8, 0.8, RH, 14), 'water', RX, RY0 + RH / 2, PZ, {material: watM, cast: false});
  const unitX = (r, seg) => { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.rotateZ(-Math.PI / 2); g.translate(0.5, 0, 0); return g; };
  const pressM = new THREE.MeshStandardMaterial({color: '#4f9ad8', roughness: 0.3, emissive: '#ff3a1a', emissiveIntensity: 0});
  const wH = add(unitX(0.8, 14), 'water', RX, PY, PZ, {material: pressM, cast: false});
  // лёд: в колене, верх стояка, по горизонтали; иней на трубе поверх льда
  const iceM = new THREE.MeshStandardMaterial({color: '#e8f4fb', roughness: 0.35, flatShading: true, emissive: '#bfe2f5', emissiveIntensity: 0.25});
  const iH = add(unitX(0.83, 7), 'ice', RX, PY, PZ, {material: iceM, cast: false});
  const iE = add(new THREE.IcosahedronGeometry(0.86, 0), 'ice', RX, PY, PZ, {material: iceM, cast: false});
  const iR = add((() => { const g = new THREE.CylinderGeometry(0.83, 0.83, 1, 7); g.translate(0, -0.5, 0); return g; })(), 'ice', RX, PY, PZ, {material: iceM, cast: false});
  const frM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.9, flatShading: true});
  const fH = sh(add(unitX(PR + 0.08, 9), 'snow', RX, PY, PZ, {material: frM}));
  const fR = sh(add((() => { const g = new THREE.CylinderGeometry(PR + 0.08, PR + 0.08, 1, 9); g.translate(0, -0.5, 0); return g; })(), 'snow', RX, PY, PZ, {material: frM}));
  // кристаллы инея на трубе у стены (появляются со льдом)
  const cry = []; { const r = rnd(77); for (let i = 0; i < 16; i++) { const along = r(), onR = i < 6;
    const m = add(new THREE.OctahedronGeometry(0.22 + r() * 0.18, 0), 'ice', 0, 0, 0, {material: iceM, cast: false});
    const a = r() * Math.PI * 2; if (onR) m.position.set(RX + Math.cos(a) * (PR + 0.05), PY - along * 5, PZ + Math.abs(Math.sin(a)) * (PR + 0.05));
    else m.position.set(RX + along * IL, PY + Math.cos(a) * (PR + 0.05), PZ + Math.abs(Math.sin(a)) * (PR + 0.05));
    m.userData.u = onR ? along * 0.35 : along; cry.push(m); } }
  // кран (латунный корпус, красный рычаг), излив-гусак, раковина на тумбе
  const brass = new THREE.MeshStandardMaterial({color: '#c8ced4', roughness: 0.3, metalness: 0.35});
  box(1.8, 1.8, 1.8, 'metal', VX, PY, PZ, {r: 0.2, material: brass});
  const lever = new THREE.Group(); lever.position.set(VX, PY + 1.0, PZ); scene.add(lever);
  cyl(0.25, 0.25, 0.6, 'metal', 0, 0.3, 0, {parent: lever, material: brass});
  box(0.45, 0.35, 3.0, 'red', 0, 0.7, 1.3, {parent: lever, r: 0.12});
  const spoutC = new THREE.CatmullRomCurve3([[VX + 0.8, PY, PZ], [VX + 1.6, PY + 2.2, PZ], [VX + 2.8, PY + 2.9, PZ], [VX + 3.4, PY + 1.6, PZ], [VX + 3.4, PY - 1.0, PZ]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(spoutC, 30, 0.42, 8), 'metal', 0, 0, 0, {material: brass});
  const SX = VX + 3.4, SPY = PY - 1.0;
  box(6.4, SINKY - FL - 0.3, 5.2, 'logL', SX, (SINKY + FL + 0.3) / 2, PZ + 0.2, {r: 0.1});
  box(0.25, 0.25, 0.3, 'metal', SX - 1.5, FL + 5, PZ + 2.9, {r: 0.05}); box(0.25, 0.25, 0.3, 'metal', SX + 1.5, FL + 5, PZ + 2.9, {r: 0.05});
  { const enamel = new THREE.MeshStandardMaterial({color: '#f4f6f7', roughness: 0.25, side: DS});
    add(new THREE.CylinderGeometry(2.4, 1.8, 1.4, 18, 1, true), 'white', SX, SINKY + 0.7, PZ + 0.2, {material: enamel});
    const b = add(new THREE.CircleGeometry(1.8, 18), 'white', SX, SINKY + 0.06, PZ + 0.2, {material: enamel}); b.rotation.x = -Math.PI / 2;
    add(new THREE.TorusGeometry(2.4, 0.12, 6, 18), 'white', SX, SINKY + 1.4, PZ + 0.2, {material: enamel, rot: [Math.PI / 2, 0, 0]}); }
  // капли из крана
  const dropM = new THREE.MeshStandardMaterial({color: '#7fc0ec', roughness: 0.15, emissive: '#2f6f9f', emissiveIntensity: 0.3});
  const drops = []; for (let i = 0; i < 3; i++) { const m = add(new THREE.SphereGeometry(0.28, 10, 8), 'water', SX, SPY - 0.4, PZ, {material: dropM, cast: false}); m.scale.y = 1.4; drops.push(m); }
  // манометр на тройнике
  cyl(0.35, 0.35, 2.4, 'metal', GX, PY + 2.0, PZ, {seg: 10, material: brass});
  const gauge = (() => { const g = new THREE.Group(); g.position.set(GX, PY + 4.4, PZ + 0.1); scene.add(g);
    cyl(1.7, 1.7, 0.6, 'metal', 0, 0, 0, {parent: g, seg: 24, rot: [Math.PI / 2, 0, 0], material: ringM});
    add(new THREE.CircleGeometry(1.5, 28), 'dialW', 0, 0, 0.32, {parent: g, cast: false, mat: {smooth: true}});
    for (const [a0, a1, col] of [[135, 45, '#4fae5a'], [45, -45, '#e6a03c'], [-45, -135, '#d8402e']])
      add(new THREE.RingGeometry(1.05, 1.38, 12, 1, (a1 + 90) * Math.PI / 180, (a0 - a1) * Math.PI / 180), col, 0, 0, 0.36, {parent: g, cast: false, material: new THREE.MeshBasicMaterial({color: col})});
    const n = new THREE.Group(); n.position.z = 0.44; g.add(n);
    box(0.18, 1.25, 0.05, 'dark', 0, 0.5, 0, {parent: n, r: 0.02, cast: false}); cyl(0.2, 0.2, 0.1, 'dark', 0, 0, 0, {parent: n, seg: 10, rot: [Math.PI / 2, 0, 0], cast: false});
    return n; })();
  // раздутие и трещина в месте разрыва
  const bulM = new THREE.MeshStandardMaterial({color: '#dfe7ec', transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.3});
  const bul = sh(add(new THREE.SphereGeometry(PR, 18, 12), 'glass', BXp, PY, PZ, {material: bulM}));
  const bulW = add(new THREE.SphereGeometry(0.8, 14, 10), 'water', BXp, PY, PZ, {material: pressM, cast: false});
  const crack = (() => { const s = new THREE.Shape(); const P = [[-1.3, 0], [-0.8, 0.22], [-0.4, -0.12], [0, 0.32], [0.45, -0.08], [0.9, 0.2], [1.3, 0], [0.9, -0.12], [0.45, -0.34], [0, 0.02], [-0.4, -0.38], [-0.8, -0.1]];
    s.moveTo(...P[0]); for (const p of P.slice(1)) s.lineTo(...p); s.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({color: '#1d2a36', side: DS})); m.renderOrder = 9; scene.add(m); return m; })();
  // струя: конус + капли
  const jetM = new THREE.MeshStandardMaterial({color: '#bfe2f5', transparent: true, opacity: 0.5, depthWrite: false, roughness: 0.2});
  const jet = (() => { const g = new THREE.ConeGeometry(1.1, 6, 12, 1, true); g.translate(0, -3, 0); const m = add(g, 'water', BXp, PY, PZ + 1.2, {material: jetM, cast: false}); m.rotation.x = -Math.PI / 2 - 0.5; m.renderOrder = 8; return m; })();
  const spr = []; { const r = rnd(31); for (let i = 0; i < 34; i++) { const m = add(new THREE.IcosahedronGeometry(0.2 + r() * 0.12, 0), 'water', 0, 0, 0, {material: dropM, cast: false});
    m.userData = {vx: (r() - 0.5) * 4, vy: 1 + r() * 3.5, vz: 7 + r() * 4, ph: r()}; spr.push(m); } }
  // лужа на полу
  const pudM = new THREE.MeshStandardMaterial({color: '#6fa8d6', transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const pud = (() => { const g = new THREE.CircleGeometry(1, 30); const p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
    const m = add(g, 'water', BXp + 1, FL + 0.62, PZ + 6.5, {material: pudM, cast: false}); m.rotation.x = -Math.PI / 2; m.renderOrder = 7; return m; })();
  // стрелки давления в воде (к крану)
  const pushA = []; for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(arrowGeo(2.6, 1.3), new THREE.MeshBasicMaterial({color: '#f08a3c', transparent: true, opacity: 0.95, depthWrite: false, side: DS})); m.renderOrder = 11; m.position.set(0, PY, PZ + PR + 0.25); scene.add(m); pushA.push(m); }
  // стрелки мороза снаружи через левую стену
  const coldA = []; for (const [y, z] of [[PY + 3, PZ + 3], [PY - 3, PZ + 1], [PY - 8, PZ + 4]]) { const m = new THREE.Mesh(arrowGeo(1, 1), new THREE.MeshBasicMaterial({color: '#6fb0f5', transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: DS})); m.renderOrder = 12; scene.add(m);
    const L = orientArrow(m, [-HW - 13, y, z], [RX - 1.6, y - 0.6, z]); m.geometry.dispose(); m.geometry = arrowGeo(L, 1.8); m.userData.x0 = m.position.x; coldA.push(m); }
  // утеплитель: стояк (над полом) и первые 8 ед. горизонтали
  const insM = new THREE.MeshStandardMaterial({color: '#8d96a0', roughness: 0.95, flatShading: true});
  const insR = add((() => { const g = new THREE.CylinderGeometry(1.55, 1.55, PY - FL - 0.4, 12); g.translate(0, (PY - FL - 0.4) / 2, 0); return g; })(), 'insul', RX, FL + 0.4, PZ, {material: insM});
  const insH = add(unitX(1.55, 12), 'insul', RX + 0.2, PY, PZ, {material: insM});
  const insE = add(new THREE.SphereGeometry(1.6, 12, 8), 'insul', RX, PY, PZ, {material: insM});
  // мелочи: ведро под раковиной, табурет, полка с банками
  cyl(1.3, 1.0, 2.4, 'metal', 4.5, FL + 1.5, 6, {seg: 14, material: ringM}); add(new THREE.TorusGeometry(1.0, 0.07, 5, 14, Math.PI), 'dark', 4.5, FL + 3.0, 6, {});
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.35, 3.4, 0.35, 'logD', -8 + dx * 1.2, FL + 2, 5 + dz * 1.2, {r: 0.05});
  box(3.2, 0.4, 3.2, 'logL', -8, FL + 3.9, 5, {r: 0.08});
  box(9, 0.4, 2.4, 'logL', -10, FL + 15.6, -11.0, {r: 0.05});
  { const cols = ['#c8402e', '#e6a03c', '#4fae5a', '#c8402e']; cols.forEach((c, i) => { cyl(0.7, 0.7, 1.8, c, -13 + i * 2, FL + 16.7, -11.0, {seg: 12, material: new THREE.MeshStandardMaterial({color: c, roughness: 0.4})}); cyl(0.75, 0.75, 0.3, 'metal', -13 + i * 2, FL + 17.75, -11.0, {seg: 12, material: ringM}); }); }
  // градусник комнаты: спиртовой столбик (−30..+30), красный
  box(2.6, 10, 0.4, 'dialW', -3, FL + 17, -11.9, {r: 0.1});
  cyl(0.32, 0.32, 8.2, 'glass', -3, FL + 17.3, -11.5, {seg: 10, mat: {smooth: true}});
  cyl(0.55, 0.55, 0.9, 'red', -3, FL + 12.8, -11.5, {seg: 12, material: new THREE.MeshBasicMaterial({color: '#d8402e'})});
  for (let i = 0; i <= 6; i++) box(0.7, 0.1, 0.05, 'dark', -3.9, FL + 13.6 + i * 1.2, -11.65, {r: 0.01, cast: false});
  box(1.1, 0.14, 0.05, '#4f8fe8', -2.1, FL + 13.6 + 3 * 1.2, -11.65, {r: 0.01, cast: false, material: new THREE.MeshBasicMaterial({color: '#4f8fe8'})});
  const col = add((() => { const g = new THREE.CylinderGeometry(0.2, 0.2, 1, 8); g.translate(0, 0.5, 0); return g; })(), 'red', -3, FL + 13.2, -11.3, {material: new THREE.MeshBasicMaterial({color: '#d8402e'}), cast: false});
  const tintM = new THREE.MeshBasicMaterial({color: '#4f8fe8', transparent: true, opacity: 0.0, depthWrite: false, side: DS});
  const tint = new THREE.Mesh(new THREE.PlaneGeometry(2 * HW - 2, CEIL - FL - 0.4), tintM); tint.position.set(0, (CEIL + FL) / 2, -HD + LR + 0.25); tint.renderOrder = 5; tint.visible = false; scene.add(tint);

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

  const cBlue = new THREE.Color('#4f9ad8'), cRed = new THREE.Color('#d8462e');
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    const cu = sm(q.cut ?? 1); front.visible = cu < 0.995; front.position.set(0, 30 * cu, 22 * cu);
    const ic = cl(q.ice ?? 0), ir = sm(ic * 3), ih = cl((ic - 0.12) / 0.88);
    // лёд: колено и верх стояка, потом по горизонтали
    const rl = 6 * ir; iR.visible = rl > 0.02; iR.scale.y = Math.max(0.01, rl); iR.position.y = PY;
    iE.visible = ir > 0.3; iE.scale.setScalar(Math.max(0.01, sm((ir - 0.3) / 0.4)));
    const hl = IL * ih; iH.visible = hl > 0.02; iH.scale.x = Math.max(0.01, hl);
    fR.visible = iR.visible; fR.scale.y = Math.max(0.01, rl); fR.position.y = PY + 0.05;
    fH.visible = iH.visible; fH.scale.x = Math.max(0.01, hl); frM.opacity = 0.35 * Math.min(1, ic * 4);
    cry.forEach((m) => { const v = sm((ic - m.userData.u * 0.95) * 6); m.visible = v > 0.02; m.scale.setScalar(Math.max(0.01, v)); });
    // вода за пробкой
    const x0 = RX + (iH.visible ? hl : 0); wH.position.x = x0; wH.scale.x = Math.max(0.01, VX - 0.8 - x0);
    const pr = cl(q.press ?? 0); pressM.color.copy(cBlue).lerp(cRed, pr); pressM.emissiveIntensity = 0.25 * pr * pr;
    gauge.rotation.z = lerp(135, -135, pr) * Math.PI / 180;
    const pu = cl(q.push ?? 0); pushA.forEach((m, i) => { const span = VX - 2.5 - (x0 + 0.5); const u = ((t * 0.18 + i / 3) % 1);
      m.position.x = x0 + 0.5 + u * Math.max(0, span - 2.6); const v = pu * sm(u * 6) * sm((1 - u) * 6); m.visible = v > 0.02 && span > 3; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); });
    const co = cl(q.cold ?? 0); coldA.forEach((m, i) => { const v = sm(co * 2.2 - i * 0.4); m.visible = v > 0.01; m.scale.set(Math.max(0.01, v), Math.max(0.01, v), 1); m.position.x = m.userData.x0 + Math.sin(t * 1.4 + i) * 0.6; });
    // раздутие → трещина → струя
    const bu = cl(q.bulge ?? 0), bs = cl(q.burst ?? 0);
    const sw = sm(bu) * (1 - 0.35 * sm(bs)); bul.visible = sw > 0.01; bul.scale.set(1.5 + 0.6 * sw, 1 + 0.45 * sw, 1 + 0.45 * sw); bulM.color.set('#dfe7ec').lerp(cRed, 0.3 * sw);
    bulW.visible = bul.visible; bulW.scale.set(1.5 + 0.6 * sw, 1 + 0.45 * sw, 1 + 0.45 * sw);
    const cr = sm(bs * 2); crack.visible = cr > 0.02; crack.scale.set(Math.max(0.01, cr) * (1 + 0.3 * sw), Math.max(0.01, cr), 1); crack.position.set(BXp, PY + 0.05, PZ + PR + 0.45 * sw + 0.08);
    const sp = cl(q.spray ?? 0) * (bs > 0.5 ? 1 : 0); jet.visible = sp > 0.02; jet.scale.set(sp, 0.6 + 0.4 * sp, sp); jetM.opacity = 0.45 * sp;
    spr.forEach((m) => { const d = m.userData, tau = ((t * 0.9 + d.ph) % 1) * 1.1; const y = PY + d.vy * tau - 7 * tau * tau;
      m.position.set(BXp + d.vx * tau, Math.max(FL + 0.7, y), PZ + PR + 0.6 + d.vz * tau); m.visible = sp > 0.15 && y > FL + 0.7 && (d.ph < sp); });
    const pd = cl(q.puddle ?? 0); pud.visible = pd > 0.01; pud.scale.set(Math.max(0.01, 9 * pd), Math.max(0.01, 6.5 * pd), 1);
    // кран и капли
    lever.rotation.y = -0.6 * sm(cl(q.open ?? 0));
    const dr = cl(q.drip ?? 0); drops.forEach((m, i) => { const tau = (t * 0.8 + i / 3) % 1; m.position.y = SPY - 0.35 - 3.2 * tau * tau; m.visible = dr > 0.3 && m.position.y > SINKY + 0.5; m.scale.setScalar(dr); m.scale.y = 1.4 * dr; });
    // утеплитель
    const ins = cl(q.insul ?? 0), a1 = sm(ins / 0.55), a2 = sm((ins - 0.45) / 0.55);
    insR.visible = a1 > 0.01; insR.scale.y = Math.max(0.01, a1); insE.visible = a1 > 0.97; insH.visible = a2 > 0.01; insH.scale.x = Math.max(0.01, 8 * a2);
    col.scale.y = 0.4 + 7.2 * cl(((q.tRoom ?? 0) + 30) / 60);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
