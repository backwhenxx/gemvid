// @ts-nocheck
// Мир «Куда делся тук-тук» (19.12, «Хм, интересно!»): бесстыковой путь. 1 ед. = 0,5 м. Каркас — parabola (земля, холмы, облака).
// Путь вдоль x по насыпи: щебёночная призма, бетонные шпалы, подкладки, зажимы, рельсы (профиль Р65, кусками по 1 ед. — инстансы).
// Стыки каждые 50 ед. (25 м): щель + накладки с болтами. Поезд (тепловоз + 4 вагона) идёт вдоль +x.
// Слева у x≈−120 — участок с узкой призмой (мало щебня), где путь выбрасывает змейкой.
// q: t; tr — x головы поезда; joint 1..0 — щели открыты/сварены; grow 0..1 — рельсы удлиняются в щель (жара);
//    weld 0..1 — сварка (свечение шва, искры); heat 0..1 — рельс нагрет (тёплый оттенок, марево); temp — число на табло;
//    ruler 0..1 — жёлтая мерная лента 1 м у рельса; force 0..1 — красные стрелки «рельс давит»; hold 0..1 — синие стрелки «шпалы держат»;
//    buckle 0..1 — выброс пути змейкой.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const X0 = -300, X1 = 300, JL = 50, GAP = 0.09;      // путь, длина звена (25 м), щель (преувеличена)
const RZ = 1.57, RTOP = 1.74, RB = 1.38, SLP = 1.1;  // ось рельса, верх головки, низ подошвы, шаг шпал
const XB = -120, WB = 36, AB = 2.6;                  // выброс: центр, длина, размах
const bshape = (x) => { const u = (x - (XB - WB / 2)) / WB; return u <= 0 || u >= 1 ? 0 : Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u); };
const bslope = (x) => (bshape(x + 0.05) - bshape(x - 0.05)) / 0.1;

export function S(x, z) {
  const a = Math.abs(z);
  const emb = 0.9 * sm((10.5 - a) / 4);                                 // насыпь
  const far = sm((a - 12) / 30);
  return emb + far * (1.2 * vnoise(x * 0.02, 1, z * 0.02) - 0.3) + sm((-z - 150) / 60) * 14 * (0.5 + 0.5 * Math.sin(x * 0.013 + 1));
}
export const T = {
  gap: [0, RTOP + 0.05, RZ], rail: [6, RTOP, RZ], sleeper: [3.3, 1.3, 2.9], clip: [2.2, 1.5, RZ + 0.25], ballast: [4, 1.25, 3.4],
  plates: [0.4, 1.6, RZ + 0.1], therm: [-5, 4.6, 7.3], weld: [0, RTOP, RZ], ruler: [1, RTOP + 0.15, RZ + 0.55], buckle: [XB, 1.8, 0],
  shoulder: [XB + 10, 1.0, 3.6], j50: [50, RTOP, RZ], wheelT: [-9, 3.0, RZ], train: [-30, 7, 3.3], wheel: [0, 2.7, RZ + 0.2], forceL: [-6, 2.6, RZ], track: [40, 1.5, 0],
};
export const CAMS = {
  side: {pos: [9, 4.5, 17], look: [0, 2.2, 0], fov: 42},
  len: {pos: [-10, 7, 13], look: [30, 0.6, 0], fov: 42},
  joint: {pos: [3.5, 3.0, 8.5], look: [0, 2.3, RZ], fov: 40},
  joint2: {pos: [-1.8, 2.5, 4.6], look: [0, 1.8, RZ], fov: 40},
  therm: {pos: [2, 3.8, 12], look: [-3, 3, 3], fov: 42},
  weld: {pos: [1.6, 2.6, 4.2], look: [0, 1.75, RZ], fov: 40},
  wide: {pos: [-14, 16, 28], look: [30, 0, 0], fov: 42},
  ruler: {pos: [3.6, 3.4, 5.6], look: [1, 1.8, RZ], fov: 40},
  midEnd: {pos: [-4.767, 4.8, 9.356], look: [0, 2.2, 0], fov: 42},
  force3: {pos: [-10, 12, 24], look: [2, 1.6, 0], fov: 42},
  clips: {pos: [3.2, 3.6, 5.6], look: [2.2, 1.35, 1.2], fov: 42},
  clips2: {pos: [-1.5, 4.2, 7.5], look: [3, 1.3, 1.2], fov: 42},
  force: {pos: [-4, 6, 14], look: [2, 1.8, 0], fov: 42},
  force2: {pos: [8, 7, 16], look: [0, 1.6, 0], fov: 42},
  cold: {pos: [-6, 8, 18], look: [6, 1.6, 0], fov: 42},
  buck: {pos: [XB + 14, 16, 24], look: [XB - 2, 1, 0], fov: 42},
  buck2: {pos: [XB + 34, 9, 9], look: [XB - 6, 1, 0], fov: 42},
  quiet: {pos: [14, 6, 26], look: [-6, 5, 0], fov: 42},
  trio: {pos: [-12, 9, 30], look: [8, 4, 0], fov: 44},
  cover: {pos: [8, 4, 15], look: [-1, 3, 0], fov: 42},
};
export const ORBITS = {
  hook: {c: [0, 3.2, 0], r: [44, 30], h: [14, 6], a: [75, -15], fov: 42},
  mid: {c: [0, 2.2, 0], r: [14, 10.5], h: [6, 2.6], a: [70, -27], fov: 42},
  fin: {c: [0, 3.2, 0], r: [30, 44], h: [6, 14], a: [-15, 75], fov: 42},
};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 160; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -45; c.right = 45; c.top = 45; c.bottom = -45; c.far = 300; c.updateProjectionMatrix(); o.shadow.mapSize?.set?.(4096, 4096); } });
  const K = makeKit(scene, {ballast: '#9a928a', ballastD: '#7d766f', sleeper: '#b3aea5', plateS: '#3d3b3a', clipS: '#2d2c2e', steelR: '#6e6560', fish: '#4a4644',
    bolt: '#2e2d2c', carBody: '#c9cdd2', carRed: '#b8322b', carWin: '#2e3a4c', carRoof: '#7c8288', loco: '#2f6b4a', locoY: '#e8c23a', bogie: '#2a2a2c', wheelS: '#5e5a56',
    post: '#f1ede4', postB: '#2a2a2a', ruler: '#f2c62e', grass: '#8bb65a', flower: '#f4e7a0', kmpost: '#f4f1ea', kmstripe: '#1e1e1e', roofH: '#9a4b34', trunkB: '#ece8de'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: насыпь, луг, поля
  { const XA = -320, XZ = 320, ZA = 120, ZB = -300, st = 2, nx = (XZ - XA) / st, nz = (ZA - ZB) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#8fbd5e'), cB = new THREE.Color('#b9cf72'), cC = new THREE.Color('#77a44c'), cE = new THREE.Color('#a79a7c');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = XA + i * st, z = ZA - j * st; const a = Math.abs(z);
      if (a > 12 && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 0.9; z += (hash3(i, j, 2) - 0.5) * 0.9; }
      P.push(x, S(x, z) + (a > 12 ? (hash3(i, j, 3) - 0.5) * 0.15 : 0), z);
      c.copy(cA).lerp(cB, vnoise(x * 0.04, 0, z * 0.04) * 0.8).lerp(cC, hash3(i, j, 4) * 0.35);
      if (a < 10.5) c.lerp(cE, 0.55 * sm((10.5 - a) / 3)); // склоны насыпи — песок с травой
      if (z < -40 && z > -110 && Math.sin(x * 0.02) > -0.2) c.lerp(new THREE.Color('#d9c36a'), 0.6); // поле пшеницы
      C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  for (const [z0, z1, col, amp, base] of [[-240, -290, '#9fb79a', 26, 6], [-280, -330, '#b9c4d2', 44, 14]]) {
    const nx = 90, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-340, 340, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.015 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, 'hill', 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: col, flatShading: true, roughness: 1, side: DS})});
  }

  // ── щебёночная призма (у выброса — узкая: мало щебня)
  { const P = [], I = [], C = [], c = new THREE.Color(), cA = new THREE.Color('#9a928a'), cB = new THREE.Color('#857d75');
    const prof = (x) => { const k = 1 - 0.75 * sm(1 - Math.abs(x - XB) / (WB * 0.7)); return [[-5.6 * (0.8 + 0.2 * k), 0.82], [-3.75 * (0.6 + 0.4 * k), 1.2], [3.75 * (0.6 + 0.4 * k), 1.2], [5.6 * (0.8 + 0.2 * k), 0.82]]; };
    let n = 0; for (let x = X0; x <= X1 + 1e-6; x += 1, n++) { const pr = prof(x); for (const [z, y] of pr) { P.push(x, y + (hash3(x, z, 5) - 0.5) * 0.04, z); c.copy(cA).lerp(cB, hash3(x, z, 6)); C.push(c.r, c.g, c.b); } }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 1, cc = a + 4, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  // камешки щебня у камер (инстансы)
  { const r = rnd(5), N = 5200, geo = blob(0.09, 31, 0.35, 1.6), m = new THREE.InstancedMesh(geo, M('ballastD'), N), m2 = new THREE.InstancedMesh(geo, M('ballast'), N), d = new THREE.Object3D();
    let a = 0, b = 0; for (let i = 0; i < 40000 && (a < N || b < N); i++) { const x = lerp(-60, 60, r()), z = lerp(-3.7, 3.7, r()); const sx = ((x - X0 - 0.55) % SLP + SLP) % SLP; if (sx < 0.36 || sx > SLP - 0.36) continue;
      d.position.set(x, 1.2 + 0.02, z); d.rotation.set(r() * 3, r() * 3, r() * 3); d.scale.setScalar(0.7 + r() * 0.8); d.updateMatrix(); if (r() < 0.5) { if (a < N) m.setMatrixAt(a++, d.matrix); } else if (b < N) m2.setMatrixAt(b++, d.matrix); }
    const hide = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = a; i < N; i++) m.setMatrixAt(i, hide); for (let i = b; i < N; i++) m2.setMatrixAt(i, hide);
    for (const mm of [m, m2]) { mm.receiveShadow = true; mm.frustumCulled = false; scene.add(mm); } }

  // ── шпалы, подкладки, зажимы (инстансы; у выброса смещаются вбок)
  const NS = Math.floor((X1 - X0) / SLP), dmy = new THREE.Object3D();
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(5.5, 0.38, 0.52), M('sleeper'), NS);
  const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.1, 0.36), M('plateS', {metal: 0.3, rough: 0.6}), NS * 2);
  const clipG = (() => { const g = new THREE.TorusGeometry(0.1, 0.035, 5, 8, Math.PI); g.rotateY(Math.PI / 2); return g; })();
  const clips = new THREE.InstancedMesh(clipG, M('clipS', {metal: 0.3, rough: 0.5}), NS * 4);
  for (const m of [sleepers, plates, clips]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const SX = []; for (let i = 0; i < NS; i++) SX.push(X0 + 0.55 + i * SLP);
  const placeTies = (bk) => {
    SX.forEach((x, i) => { const dz = AB * bk * bshape(x), ang = -Math.atan(AB * bk * bslope(x));
      dmy.position.set(x, 1.16, dz); dmy.rotation.set(0, Math.PI / 2 + ang, 0); dmy.scale.set(1, 1, 1); dmy.updateMatrix(); sleepers.setMatrixAt(i, dmy.matrix);
      for (let s = 0; s < 2; s++) { const z = (s ? RZ : -RZ) + dz; dmy.position.set(x, 1.32, z); dmy.rotation.set(0, ang, 0); dmy.updateMatrix(); plates.setMatrixAt(i * 2 + s, dmy.matrix);
        for (let k = 0; k < 2; k++) { dmy.position.set(x, 1.42, z + (k ? 0.17 : -0.17)); dmy.rotation.set(0, ang + (k ? Math.PI : 0), 0); dmy.updateMatrix(); clips.setMatrixAt(i * 4 + s * 2 + k, dmy.matrix); } } });
    sleepers.instanceMatrix.needsUpdate = plates.instanceMatrix.needsUpdate = clips.instanceMatrix.needsUpdate = true; };

  // ── рельсы: профиль Р65, кусками по 1 ед. (подошва 0,3 · шейка 0,05 · головка 0,15 · высота 0,36)
  const railGeo = (() => { const s = new THREE.Shape(), pts = [[-0.15, 0], [0.15, 0], [0.15, 0.03], [0.04, 0.07], [0.025, 0.09], [0.025, 0.24], [0.06, 0.26], [0.075, 0.29], [0.075, 0.36], [-0.075, 0.36], [-0.075, 0.29], [-0.06, 0.26], [-0.025, 0.24], [-0.025, 0.09], [-0.04, 0.07], [-0.15, 0.03]];
    s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.rotateY(Math.PI / 2); // профиль в (z,y), длина вдоль +x от 0 до 1
    const ng = g.index ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const p = ng.attributes.position, n = ng.attributes.normal, col = new Float32Array(p.count * 3), cT = new THREE.Color('#cfccc8'), cS = new THREE.Color('#7a706a');
    for (let i = 0; i < p.count; i++) { const c = n.getY(i) > 0.9 && p.getY(i) > 0.355 ? cT : cS; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); return ng; })();
  const railM = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.45, metalness: 0.35, emissive: new THREE.Color('#ff5a1a'), emissiveIntensity: 0});
  const NP = (X1 - X0) * 2, rails = new THREE.InstancedMesh(railGeo, railM, NP); rails.castShadow = true; rails.receiveShadow = true; rails.frustumCulled = false; scene.add(rails);
  // накладки и болты у стыков
  const JX = []; for (let x = Math.ceil(X0 / JL) * JL; x <= X1; x += JL) if (x > X0 && x < X1) JX.push(x);
  const fishM = M('fish', {metal: 0.3, rough: 0.6}), fishes = [];
  for (const x of JX) for (const s of [-1, 1]) for (const side of [-1, 1]) { const g = new THREE.Group(); g.position.set(x, RB, s * RZ); scene.add(g);
    box(1.6, 0.14, 0.05, 'fish', 0, 0.165, side * 0.065, {parent: g, r: 0.01, material: fishM});
    for (const bx of [-0.6, -0.2, 0.2, 0.6]) cyl(0.035, 0.035, 0.16, 'bolt', bx, 0.165, side * 0.1, {parent: g, seg: 6, rot: [Math.PI / 2, 0, 0], cast: false});
    fishes.push(g); }
  // шов сварки: светящееся кольцо + искры
  const weldM = new THREE.MeshBasicMaterial({color: '#ffcf6a', transparent: true, opacity: 0, depthWrite: false});
  const welds = []; for (const x of JX) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.34), weldM); w.position.set(x, RB + 0.18, s * RZ); w.renderOrder = 9; scene.add(w); welds.push(w); }
  const sparkM = new THREE.MeshBasicMaterial({color: '#ffd27a'}), sparks = [];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.035), sparkM); m.visible = false; scene.add(m); sparks.push(m); }

  let railKey = '';
  const placeRails = (jo, gr, bk) => {
    const key = jo.toFixed(3) + '_' + gr.toFixed(3) + '_' + bk.toFixed(3); if (key === railKey) return; railKey = key;
    const gap = GAP * jo * (1 - 0.8 * gr); let k = 0;
    for (const s of [-1, 1]) for (let x = X0; x < X1; x++) {
      const j0 = Math.floor(x / JL) * JL, L = JL - gap, f = L / JL, xs = j0 + (x - j0) * f; // кусок внутри звена [j0, j0+L]
      const dz = AB * bk * bshape(xs + 0.5 * f), ang = -Math.atan(AB * bk * bslope(xs + 0.5 * f));
      dmy.position.set(xs, RB, s * RZ + dz); dmy.rotation.set(0, ang, 0); dmy.scale.set(f, 1, 1); dmy.updateMatrix(); rails.setMatrixAt(k++, dmy.matrix);
    }
    rails.instanceMatrix.needsUpdate = true;
  };

  // ── поезд: тепловоз + 4 вагона (вдоль +x, голова = tr)
  const train = new THREE.Group(); scene.add(train); const wheels = [];
  const CARL = 50, BY = 3.5;
  const bogie = (g, x) => { box(7, 0.5, 2.6, 'bogie', x, 2.7, 0, {parent: g, r: 0.08});
    for (const ax of [-2.4, 2.4]) for (const s of [-1, 1]) { const w = cyl(0.95, 0.95, 0.22, 'wheelS', x + ax, 2.69, s * (RZ - 0.02), {parent: g, seg: 16, rot: [Math.PI / 2, 0, 0], mat: {metal: 0.4, rough: 0.5}});
      const sp = box(1.5, 0.12, 0.05, 'bogie', 0, 0, 0, {parent: w, r: 0.01, cast: false}); sp.rotation.x = -Math.PI / 2; sp.position.y = s * 0.12; wheels.push(w); }
    for (const ax of [-2.4, 2.4]) cyl(0.12, 0.12, 3.6, 'bogie', x + ax, 2.69, 0, {parent: g, seg: 6, rot: [Math.PI / 2, 0, 0], cast: false}); };
  // тепловоз
  { const g = new THREE.Group(); g.position.x = -20; train.add(g); const L = 40;
    box(L, 0.6, 6.2, 'bogie', 0, BY, 0, {parent: g, r: 0.08}); box(L - 9, 4.6, 5.0, 'loco', -3.5, BY + 2.6, 0, {parent: g, r: 0.25});
    box(7.6, 6.2, 6.2, 'loco', L / 2 - 4.6, BY + 3.4, 0, {parent: g, r: 0.35}); box(7.8, 0.5, 6.3, 'locoY', L / 2 - 4.6, BY + 1.0, 0, {parent: g, r: 0.08});
    box(L - 9, 0.4, 5.1, 'locoY', -3.5, BY + 1.0, 0, {parent: g, r: 0.06});
    box(0.1, 1.8, 5.2, 'carWin', L / 2 - 0.75, BY + 5.0, 0, {parent: g, r: 0.02, cast: false}); for (const s of [-1, 1]) box(2.4, 1.5, 0.1, 'carWin', L / 2 - 4.2, BY + 4.9, s * 3.12, {parent: g, r: 0.02, cast: false});
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) box(1.4, 2.2, 0.08, 'bogie', -14 + i * 4.4, BY + 3.2, s * 2.52, {parent: g, r: 0.02, cast: false});
    cyl(0.5, 0.5, 1.2, 'bogie', -10, BY + 5.4, 0, {parent: g, seg: 10}); box(0.3, 0.3, 0.05, 'post', L / 2 - 0.1, BY + 1.8, 2.2, {parent: g, cast: false, mat: {emissive: 1, ei: 0.6}}); box(0.3, 0.3, 0.05, 'post', L / 2 - 0.1, BY + 1.8, -2.2, {parent: g, cast: false, mat: {emissive: 1, ei: 0.6}});
    bogie(g, -13); bogie(g, 11); }
  for (let c = 1; c <= 4; c++) { const g = new THREE.Group(); g.position.x = -66.2 - (c - 1) * 51.2; train.add(g); const L = CARL;
    box(L, 0.5, 6.4, 'bogie', 0, BY, 0, {parent: g, r: 0.06}); box(L, 6.0, 6.4, 'carBody', 0, BY + 3.25, 0, {parent: g, r: 0.3});
    box(L + 0.02, 0.7, 6.45, 'carRed', 0, BY + 1.3, 0, {parent: g, r: 0.05}); box(L - 0.6, 0.5, 5.6, 'carRoof', 0, BY + 6.4, 0, {parent: g, r: 0.25});
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) box(2.6, 1.6, 0.08, 'carWin', -20 + i * 4.45, BY + 4.0, s * 3.21, {parent: g, r: 0.03, cast: false});
    for (const s of [-1, 1]) box(1.6, 4.0, 0.08, 'carRoof', s * (L / 2 - 2.4), BY + 3.2, 3.21, {parent: g, r: 0.02, cast: false});
    bogie(g, -17.5); bogie(g, 17.5); }

  // ── табло-термометр на столбе (у пути, со стороны зрителя)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const ctx = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  let tempKey = null; const drawTemp = (v) => { const k = Math.round(v); if (k === tempKey) return; tempKey = k;
    ctx.fillStyle = '#1d2a33'; ctx.fillRect(0, 0, 256, 160); ctx.fillStyle = '#f2efe6'; ctx.fillRect(10, 10, 236, 140); ctx.fillStyle = k >= 30 ? '#c8352b' : k <= 0 ? '#2f6fb0' : '#2a2a2a';
    ctx.font = 'bold 92px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((k > 0 ? '+' : k < 0 ? '−' : '') + Math.abs(k) + '°', 128, 84); tex.needsUpdate = true; };
  drawTemp(20); let board = null;
  { const bg = new THREE.Group(); scene.add(bg); bg.position.set(-5, 0, 7.5); board = bg; cyl(0.09, 0.09, 4.4, 'postB', 0, 2.2 + 0.9, 0, {parent: bg, seg: 6}); box(3.0, 1.95, 0.16, 'postB', 0, 4.7, 0, {parent: bg, r: 0.05});
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), new THREE.MeshBasicMaterial({map: tex})); pl.position.set(0, 4.7, 0.1); bg.add(pl); }
  // километровый столб и пикетные столбики
  { cyl(0.22, 0.22, 3, 'kmpost', -14, 0.9 + 1.5, 7.3, {seg: 8}); for (let i = 0; i < 3; i++) cyl(0.225, 0.225, 0.3, 'kmstripe', -14, 1.6 + i * 0.7, 7.3, {seg: 8, cast: false});
    for (const x of [-64, 36, 86]) cyl(0.1, 0.1, 1.3, 'kmpost', x, 0.9 + 0.65, 7.0, {seg: 6}); }
  // мерная лента 1 м (2 ед.) у рельса
  const rcv = document.createElement('canvas'); rcv.width = 512; rcv.height = 48; { const c = rcv.getContext('2d'); c.fillStyle = '#f2c62e'; c.fillRect(0, 0, 512, 48); c.fillStyle = '#1e1e1e';
    for (let i = 0; i <= 100; i++) { const x = 4 + i * 5.04, h = i % 10 === 0 ? 30 : i % 5 === 0 ? 20 : 11; c.fillRect(x - 1, 0, 2, h); } }
  const rtex = new THREE.CanvasTexture(rcv); rtex.colorSpace = THREE.SRGBColorSpace;
  const rulerG = new THREE.Group(); scene.add(rulerG); rulerG.position.set(0, RTOP + 0.12, RZ + 0.5);
  const rulerM = new THREE.Mesh(new THREE.BoxGeometry(2, 0.03, 0.22), [M('ruler'), M('ruler'), new THREE.MeshStandardMaterial({map: rtex, roughness: 0.7}), M('ruler'), M('ruler'), M('ruler')]);
  rulerM.position.x = 1; rulerG.add(rulerM); const rulerCase = box(0.35, 0.3, 0.35, 'ruler', -0.15, 0.05, 0, {parent: rulerG, r: 0.06});

  // ── стрелки: красные «рельс давит» (наружу вдоль рельса), синие «шпалы держат» (навстречу)
  const fM = new THREE.MeshBasicMaterial({color: '#e2452f', transparent: true, opacity: 0, side: DS, depthWrite: false});
  const hM = new THREE.MeshBasicMaterial({color: '#2f7fd0', transparent: true, opacity: 0, side: DS, depthWrite: false});
  const fArr = [], hArr = [];
  for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(arrowGeo(2.4, 0.7), fM); m.rotation.y = dir > 0 ? 0 : Math.PI; m.userData = {dir, i}; m.renderOrder = 12; scene.add(m); fArr.push(m); }
  for (const dir of [-1, 1]) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(arrowGeo(1.4, 0.5), hM); m.rotation.x = -Math.PI / 2; m.rotation.z = dir > 0 ? Math.PI : 0; m.userData = {dir, i}; m.renderOrder = 12; scene.add(m); hArr.push(m); }

  // ── деревья, деревня, поле
  for (const [x, z, h, s] of [[-40, -26, 16, 11], [-28, -30, 18, 12], [24, -24, 15, 13], [60, -30, 19, 14], [110, -28, 17, 15], [-90, -34, 18, 16], [-150, -26, 16, 17], [150, -36, 20, 18], [36, 26, 15, 19], [-60, 30, 17, 20], [90, 34, 18, 21], [-120, 36, 16, 22]]) K.tree(x, S(x, z), z, h * 0.85, 4, s, {leafA: 'leafDark', leafB: 'leaf'});
  { const r = rnd(77); for (let i = 0; i < 36; i++) { const x = lerp(-220, 220, r()), z = lerp(-70, -150, r()); if (z > -100 && z < -112) continue; K.fir(x, S(x, z), z, 3 + r() * 2.5); } }
  for (const [x, z, ry] of [[-70, -125, 0.2], [-52, -132, -0.1], [-30, -128, 0.3], [70, -130, -0.25], [92, -122, 0.1]]) { const g = new THREE.Group(); g.position.set(x, S(x, z), z); g.rotation.y = ry; g.scale.setScalar(3.4); scene.add(g); house(K, 0, -1.3, 1.3, {parent: g}); }
  const clouds = [cloud(sky, -170, 120, -280, 15, 61), cloud(sky, 60, 140, -300, 18, 62), cloud(sky, 220, 115, -260, 13, 63), cloud(sky, -40, 150, -320, 16, 64)];
  // марево над рельсами
  const hazeM = new THREE.MeshBasicMaterial({color: '#fff2d0', transparent: true, opacity: 0, depthWrite: false});
  const haze = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(blob(0.5, 400 + i, 0.3, 1.4, 2.4, 0.5, 0.6), hazeM); m.userData.noLine = true; m.renderOrder = 7; scene.add(m); haze.push(m); }

  placeTies(0); placeRails(1, 0, 0);
  let tieKey = '0';
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.15 * i); });
    const jo = cl(q.joint ?? 1), gr = cl(q.grow ?? 0), bk = sm(cl(q.buckle ?? 0)), wd = cl(q.weld ?? 0);
    placeRails(jo, gr, bk); const tk = bk.toFixed(3); if (tk !== tieKey) { tieKey = tk; placeTies(bk); }
    fishes.forEach((g) => { const s = sm(jo * 1.3 - 0.15); g.visible = s > 0.01; g.scale.set(1, Math.max(0.01, s), 1); });
    weldM.opacity = 0.95 * Math.sin(Math.PI * wd); welds.forEach((w) => { w.visible = wd > 0.01 && wd < 0.99; });
    sparks.forEach((m, i) => { const u = ((t * 1.7 + hash3(i, 1, 2)) % 1), on = Math.sin(Math.PI * wd) > 0.3; m.visible = on;
      if (on) { const a = hash3(i, 2, 3) * 6.283; m.position.set(0.3 * Math.cos(a) * u * 4, RTOP + 0.2 + 1.6 * u - 2.6 * u * u, RZ + 0.3 * Math.sin(a) * u * 4); m.rotation.set(t * 9 + i, i, 0); } });
    const ht = cl(q.heat ?? 0); railM.emissiveIntensity = 0.07 * ht;
    hazeM.opacity = 0.12 * ht; haze.forEach((m, i) => { const u = ((t * 0.18 + hash3(i, 4, 5)) % 1); m.position.set(-8 + i * 2.2 + Math.sin(t + i) * 0.3, RTOP + 0.3 + u * 2.5, (i % 2 ? RZ : -RZ)); const s_ = Math.sin(Math.PI * u); m.scale.setScalar(Math.max(0.01, s_)); m.visible = ht > 0.02; });
    drawTemp(q.temp ?? 20); board.visible = (q.board ?? 0) > 0.5;
    const ru = sm(cl(q.ruler ?? 0)); rulerG.visible = ru > 0.01; rulerM.scale.x = Math.max(0.01, ru); rulerM.position.x = ru;
    const fo = cl(q.force ?? 0), ho = cl(q.hold ?? 0); fM.opacity = 0.92 * sm(fo); hM.opacity = 0.9 * sm(ho);
    fArr.forEach((m) => { const {dir, i} = m.userData, p = ((t * 0.6 + i * 0.25) % 1); m.visible = fo > 0.01; m.position.set(dir * (0.6 + i * 3.2 + p * 0.8), RTOP + 0.95, RZ); });
    hArr.forEach((m) => { const {dir, i} = m.userData; m.visible = ho > 0.01; m.position.set(dir * (2.2 + i * 3.3 + 0.2 * Math.sin(t * 3 + i)), 1.6, RZ + 1.0); });
    // поезд
    const tx = q.tr ?? -400; train.position.x = tx; train.visible = tx > X0 - 120 && tx < X1 + 260;
    wheels.forEach((w) => { w.rotation.y = -tx / 0.95; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
