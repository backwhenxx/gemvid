// @ts-nocheck
// Мир «Великий смрад» (17.12, «Разберём!»): Лондон 1858 → канализация Базалджета под набережной Виктории. 1 ед. = 1 м, срез z=0.
// Река идёт вглубь (вдоль −z), x < −14 — Темза (дно −6), x∈[−14,0] — старый илистый берег, x > 0 — город. Вдали (z≈−80…−160)
// на берегу — Вестминстерский дворец и часовая башня, мост на z=−74. Набережная: гранитная стена x≈−15, засыпка до x=0
// (выступает на 0,2 м перед срезом), в ней — круглый перехватчик (центр x=−12, y=−3.8) и тоннель метро.
// q: t, dirt (грязная вода 0..1), stink (дымка вони), out (старый сток льёт в реку), wall, emb (засыпка + тоннели), conn (сток врезан
//    в перехватчик), flow (поток в перехватчике), brick (кирпичная обделка вглубь), road (дорога, сад, фонари), train (поезд въезжает),
//    calc (жёлтое кольцо расчёта), dbl (кольцо удваивается), clean (река чистая)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const WL = -1.8, SX = -12.3, SY = -3.8, SR = 1.4, SO = 1.75, FZ = 0.2, ZB = -72;
export function S(x, z) {
  if (x >= 0) return 0;
  if (x > -14) return -3.2 * Math.pow(-x / 14, 1.3);
  if (x > -20) return lerp(-3.2, -6, sm((-14 - x) / 6));
  if (x > -100) return -6 + 0.25 * (vnoise(x * 0.08, 3, z * 0.08) - 0.5);
  if (x > -112) return lerp(-6, 0.2, sm((-100 - x) / 12));
  return 0.2;
}
const LV = [null, -7, -12, -40];
const LAYERS = ['silt', 'gravelL', 'clayL'];
const bound = (k, x) => { const s = S(x, 0); if (k === 0) return s; return Math.min(s - 0.6, LV[k] + 0.3 * Math.sin(x * 0.2 + k * 2)); };
const COL = {silt: '#6e5a45', gravelL: '#a89878', clayL: '#8a8fa3', mud: '#6b5640', fillC: '#b3a68c', granite: '#b5b0a8', brickS: '#b0583f',
  sand: '#d9c39a', sandD: '#b9a37a', clock: '#f4efe2', gold: '#d9a83c', bridge: '#4f7f5e', sewage: '#6b5232', train: '#7a3a2f',
  stinkC: '#cfc48c', rub: '#5a4630', cobble: '#8c857a', grassG: '#7fa55a', yellow: '#f2c230', lampP: '#2f3338', house1: '#b46a4e', house2: '#c9b796', house3: '#9e5a46'};
export const T = {
  tower: [-4, 61, -82], palace: [-12.2, 9, -104], outlet: [-8.3, -1.45, 0.5], river: [-40, WL, -6], wall: [-15.4, -0.5, 0.25],
  sewer: [SX, SY + 0.6, 0.3], oldpipe: [3, -1.2, 0.5], newpipe: [-6, -1.2, 0.55], metro: [-5.8, -2.2, 0.25], road: [-11, 0.2, -4],
  garden: [-4, 1.2, -4], fill: [-4, -5.4, 0.25], bridge: [-60, 4.2, -74], house: [12, 6, -2],
};
export const CAMS = {
  parlA: {pos: [-80, 32, -40], look: [-6, 42, -84], fov: 42},
  parlB: {pos: [-62, 14, -58], look: [-12, 12, -104], fov: 42},
  parlC: {pos: [-95, 24, -18], look: [-6, 40, -84], fov: 42},
  pipeW: {pos: [1, 3, 30], look: [-2, -1.2, -3], fov: 42},
  river2: {pos: [-26, 9, 24], look: [-28, -1, -40], fov: 44},
  sect: {pos: [-8, 1, 36], look: [-8, -3, -2], fov: 42},
  sect2: {pos: [-5, -1, 22], look: [-9, -3, -2], fov: 42},
  tunnel: {pos: [-12, -3.3, 7], look: [-12, -3.7, -30], fov: 42},
  sectHi: {pos: [-4, 7, 32], look: [-8, -1.5, -4], fov: 42},
  ring: {pos: [-11.6, -3.4, 9.5], look: [-12, -3.6, 0], fov: 42},
  wide2: {pos: [-30, 14, 40], look: [-18, 2, -34], fov: 44},
};
export const ORBITS = {
  hook: {c: [-4, 42, -82], r: [150, 112], h: [-6, 4], a: [-80, -25], fov: 42},
  mid: {c: [-8, -2, -2], r: [34, 24], h: [9, 4], a: [-40, 25], fov: 42},
  fin: {c: [-4, 42, -82], r: [112, 150], h: [4, -6], a: [-25, -80], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 160; scene.fog.far = 520; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.far = 300; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud, smoke, M} = K;
  const DS = THREE.DoubleSide;

  // ── разрез земли + камни
  cutFace(K, LAYERS, bound, -200, 160, [], 0, 0.25);
  { const r = rnd(5); for (let i = 0; i < 30; i++) { const x = lerp(-120, 60, r()), y = lerp(-11, -7.5, r());
    add(blob(0.2 + r() * 0.3, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.03, {cast: false, rot: [0, 0, r() * 3]}); } }
  // поверхность: дно реки и дальний берег (x ≤ −14.2), город (x ≥ 0), старый илистый берег отдельно (прячется под засыпкой)
  const surf = (X0, X1, dx, Z1, colF) => { const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += dx) xs.push(x); for (let z = 0; z >= Z1 - 1e-6; z -= z > -40 ? 0.5 : 2) zs.push(z);
    const P = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) { const x = xs[i], z = zs[j]; P.push(x, S(x, z), z); colF(c, x, z); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const me = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); me.receiveShadow = true; scene.add(me); return me; };
  const cMud = new THREE.Color('#6a5d4c'), cBank = new THREE.Color('#8f8a76'), cCob = new THREE.Color('#8c857a'), cN = new THREE.Color('#a39a86');
  surf(-200, -14.25, 1, -220, (c, x, z) => c.copy(x < -108 ? cBank : cMud).lerp(cN, 0.2 * vnoise(x * 0.3, 2, z * 0.3)));
  surf(0, 160, 1, -220, (c, x, z) => c.copy(cCob).lerp(cN, 0.25 * vnoise(x * 0.3, 2, z * 0.3)));
  const shore = surf(-14.25, 0, 0.25, -76, (c, x, z) => c.copy(cMud).lerp(new THREE.Color('#7a6a52'), 0.5 * sm((x + 9) / 9)));

  // ── Темза: верх воды и вода в разрезе (z=−0.3), мусор, дымка вони
  const wM = K.M('water', {water: 1, opacity: 0.9, smooth: true, rough: 0.3}).clone(); const cDirty = new THREE.Color('#7f7a45'), cClean = new THREE.Color('#5a90b0');
  const wFM = wM.clone(); wFM.side = DS; wFM.opacity = 0.6;
  const wPl = (x0, x1, z1) => { const g = new THREE.PlaneGeometry(x1 - x0, -0.3 - z1); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, WL, (z1 - 0.3) / 2); const m = new THREE.Mesh(g, wM); m.renderOrder = 5; scene.add(m);
    const g2 = new THREE.PlaneGeometry(x1 - x0, WL + 6.4); g2.translate((x0 + x1) / 2, (WL - 6.4) / 2, -0.3); const m2 = new THREE.Mesh(g2, wFM); m2.renderOrder = 6; scene.add(m2); return [m, m2]; };
  wPl(-117, -14.3, -320); const wStrip = wPl(-14.3, -8.4, -76);
  const rubbish = []; { const r = rnd(41); for (let i = 0; i < 60; i++) { const x = lerp(-100, -17, r()), z = lerp(-2, -70, r());
    const m = add(blob(0.25 + r() * 0.35, i + 5, 0.3, 1.4, 1.4, 0.35, 1.1, 0), 'rub', x, WL + 0.05, z, {cast: false, rot: [0, r() * 3, 0]}); m.userData.ph = r() * 6; rubbish.push(m); } }
  const stinkM = K.M('stinkC').clone(); stinkM.transparent = true; stinkM.opacity = 0.3; stinkM.depthWrite = false;
  const stink = []; { const r = rnd(7); for (let i = 0; i < 22; i++) { const m = add(blob(3 + r() * 3, i + 30, 0.25, 1.2, 1.6, 0.45, 1.2), 'stinkC', lerp(-100, -20, r()), WL + 1 + r() * 2, lerp(-8, -130, r()), {material: stinkM, cast: false, recv: false});
    m.userData = {noLine: true, x0: m.position.x, y0: m.position.y, ph: r() * 6}; m.renderOrder = 9; stink.push(m); } }

  // ── старый сток: от подвала дома под улицей к выпуску на берегу; новый — в перехватчик
  const pM = K.M('pipe', {smooth: true}).clone(); pM.color.set('#7c8a96'); pM.transparent = true; pM.opacity = 0.75; pM.depthWrite = false;
  const oldC = K.pipeCurve([[11, 2.4, 0.55], [11, -1.2, 0.55], [-8.3, -1.2, 0.55], [-8.6, -1.45, 0.55]], 0.5);
  const newC = K.pipeCurve([[11, 2.4, 0.55], [11, -1.2, 0.55], [SX, -1.2, 0.55], [SX, SY + SO - 0.15, 0.55]], 0.5);
  const oldP = (() => { const m = new THREE.Mesh(new THREE.TubeGeometry(oldC, 120, 0.25, 10), pM); m.renderOrder = 8; scene.add(m); return m; })();
  const newPM = pM.clone(); const newP = (() => { const m = new THREE.Mesh(new THREE.TubeGeometry(newC, 140, 0.25, 10), newPM); m.renderOrder = 8; scene.add(m); return m; })();
  const bG = new THREE.IcosahedronGeometry(0.11, 0), beads = []; for (let i = 0; i < 60; i++) { const m = add(bG, 'sewage', 0, 0, 0, {cast: false}); m.renderOrder = 9; beads.push(m); }
  const jets = []; for (let i = 0; i < 26; i++) { const m = add(new THREE.IcosahedronGeometry(0.1 + 0.06 * hash3(i, 2, 3), 0), 'sewage', 0, 0, 0, {cast: false}); jets.push(m); }

  // ── дома города (x ≥ 7): ряды викторианских домов с окнами и трубами
  const WIN = [], r0 = rnd(12), chim = [];
  const row = (x0, z0, n, side) => { let z = z0; for (let i = 0; i < n; i++) { const D = 7 + Math.floor(r0() * 3) * 1.5, W = 9 + r0() * 4, H = 9 + Math.floor(r0() * 3) * 3, cz = z - D / 2;
    box(W, H, D, ['house1', 'house2', 'house3'][(i + side) % 3], x0 + W / 2, H / 2, cz, {r: 0.05});
    box(W + 0.4, 0.4, D + 0.4, 'stone', x0 + W / 2, H + 0.2, cz, {r: 0.04, cast: false});
    for (let f = 0; f < H / 3; f++) for (let k = 0; k < Math.floor(D / 2); k++) WIN.push([x0 - 0.05, f * 3 + 1.7, z - (k + 0.5) * D / Math.floor(D / 2)]);
    const cx = x0 + W * 0.7; box(0.9, 2.2, 1.6, 'brickS', cx, H + 1.1, cz, {r: 0.03}); chim.push([cx, H + 2.4, cz]);
    z -= D + 0.4; } };
  row(7, -0.6, 9, 0); row(30, -0.6, 8, 1); row(52, -0.6, 7, 2);
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 1.6, 1.0), K.M('glass', {emissive: 1, win: 1, ei: 0.5}), WIN.length), m4 = new THREE.Matrix4();
    WIN.forEach((w, i) => { m4.makeTranslation(w[0], w[1], w[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); }
  const smokes = chim.filter((_, i) => i % 3 === 0).slice(0, 6).map(([x, y, z]) => smoke(x, y, z, 5, 1.2));
  // фасад дома у среза — вскрытый подвал, откуда идёт сток (стенка + пол)
  box(0.3, 3.4, 3, 'brickS', 13.2, -1.7, -1.6, {r: 0.02}); box(6, 0.25, 3, 'stone', 10.3, -3.3, -1.6, {r: 0.02});

  // ── дальний берег: дома, деревья; холмы
  { const r = rnd(19); for (let i = 0; i < 60; i++) { const x = lerp(-200, -118, r()), z = lerp(-8, -220, r()), w = 8 + r() * 8, h = 6 + r() * 14;
      box(w, h, 8 + r() * 6, ['house2', 'house1', 'stone'][i % 3], x, 0.2 + h / 2, z, {r: 0.05, cast: false}); }
    for (let i = 0; i < 26; i++) { const x = lerp(-117, -109, r()), z = lerp(-6, -200, r()); K.tree(x, S(x, z) - 0.1, z, 4 + r() * 2, 1.2 + r() * 0.5, 50 + i); } }
  hills(K, 'hillMid', -230, -330, (x, z) => 2 + 10 * sm((-z - 230) / 80) + 2 * vnoise(x * 0.05, 2, z * 0.05), 4);

  // ── Вестминстерский мост (зелёный) на z=−74
  box(98, 0.9, 9, 'bridge', -63, 3.6, -74, {r: 0.05}); box(98, 0.8, 0.3, 'stone', -63, 4.4, -69.8, {r: 0.03}); box(98, 0.8, 0.3, 'stone', -63, 4.4, -78.2, {r: 0.03});
  for (let x = -104; x <= -22; x += 14) box(2.6, 9.6, 10, 'stone', x, -1.2, -74, {r: 0.05});
  box(16, 9.8, 12, 'stone', -7, -1.4, -74, {r: 0.05});
  // ── Вестминстерский дворец: платформа, корпус вдоль реки, башня Виктории, часовая башня
  box(46, 6.6, 86, 'stone', 9, -3.1, -123, {r: 0.05});
  box(20, 18, 70, 'sand', -2, 9, -115, {r: 0.05});
  { const g = new THREE.ConeGeometry(0.6, 3, 4); for (let z = -82; z > -150; z -= 4) for (const x of [-11.6, 7.6]) add(g, 'sandD', x, 19.4, z, {cast: false});
    const PW = []; for (let f = 0; f < 4; f++) for (let z = -82.5; z > -149; z -= 2.6) PW.push([-12.08, 2.5 + f * 4, z]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 2.4, 1.1), K.M('glassDark'), PW.length), m4 = new THREE.Matrix4();
    PW.forEach((w, i) => { m4.makeTranslation(w[0], w[1], w[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im);
    for (let z = -84; z > -150; z -= 2.6) box(0.3, 18, 0.35, 'sandD', -12.15, 9, z, {r: 0.02, cast: false}); }
  box(17, 70, 17, 'sand', 0, 35, -155, {r: 0.05}); for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) add(new THREE.ConeGeometry(1, 6, 4), 'sandD', dx, 73, -155 + dz);
  const tower = new THREE.Group(); tower.position.set(-4, 0, -82); scene.add(tower);
  { box(10, 54, 10, 'sand', 0, 27, 0, {parent: tower, r: 0.05});
    for (let y = 6; y < 52; y += 3) for (const s of [-1, 1]) { box(0.3, 2.2, 0.8, 'sandD', s * 5.1, y, 0, {parent: tower, r: 0.02, cast: false}); box(0.8, 2.2, 0.3, 'sandD', 0, y, s * 5.1, {parent: tower, r: 0.02, cast: false}); }
    box(12, 10, 12, 'sand', 0, 59, 0, {parent: tower, r: 0.05});
    const face = (rot) => { const g = new THREE.Group(); g.rotation.y = rot; tower.add(g);
      add(new THREE.CircleGeometry(3.7, 28), 'gold', 0, 59, 6.08, {parent: g, cast: false});
      add(new THREE.CircleGeometry(3.3, 28), 'clock', 0, 59, 6.16, {parent: g, cast: false, mat: {emissive: 1, ei: 0.25}});
      box(0.25, 2.6, 0.08, 'dark', 0, 60.1, 6.26, {parent: g, r: 0.01, cast: false}); const h = box(0.3, 1.8, 0.08, 'dark', 0.55, 58.6, 6.26, {parent: g, r: 0.01, cast: false}); h.rotation.z = 2.1; h.position.set(0.75, 58.6, 6.28); };
    for (let k = 0; k < 4; k++) face(k * Math.PI / 2);
    box(10.4, 6, 10.4, 'sandD', 0, 67, 0, {parent: tower, r: 0.04}); for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) { box(0.2, 3.6, 1.8, 'dark', s * 5.22, 67, k * 3, {parent: tower, r: 0.01, cast: false}); box(1.8, 3.6, 0.2, 'dark', k * 3, 67, s * 5.22, {parent: tower, r: 0.01, cast: false}); }
    add(new THREE.ConeGeometry(7.6, 16, 4), 'dark', 0, 78, 0, {parent: tower, rot: [0, Math.PI / 4, 0]});
    cyl(0.2, 0.35, 5, 'gold', 0, 88.5, 0, {parent: tower, seg: 6}); for (const [dx, dz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) add(new THREE.ConeGeometry(0.7, 4.5, 4), 'gold', dx, 72, dz, {parent: tower}); }

  // ── набережная: гранитная стена, засыпка с дырами (перехватчик и метро), обделки, поток
  const wallG = new THREE.Group(); wallG.position.y = -6.3; scene.add(wallG);
  box(1.7, 7.3, 72.2 + FZ, 'granite', -15.45, 3.65, (FZ + 0.15 + ZB) / 2, {parent: wallG, r: 0.04});
  for (let z = -2; z > ZB + 1; z -= 4) box(0.9, 0.2, 0.9, 'lampP', -15.45, 7.4, z, {parent: wallG, r: 0.02, cast: false});
  const embG = new THREE.Group(); embG.position.y = -6.3; scene.add(embG);
  const MX0 = -9.6, MX1 = -2, MY0 = -5.8, MY1 = -1.3;
  const ext = (shape, role, o = {}) => { const g = new THREE.ExtrudeGeometry(shape, {depth: FZ - ZB, bevelEnabled: false, curveSegments: 24}); g.translate(0, 6.3, ZB);
    return add(g, role, 0, 0, 0, Object.assign({parent: embG}, o)); };
  const hole = (path, cx, cy, r) => { path.absarc(cx, cy, r, 0, Math.PI * 2, true); return path; };
  const rectP = (x0, y0, x1, y1, cw) => { const p = new THREE.Path(); if (cw) { p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); } else { p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); } p.closePath(); return p; };
  { const sh = new THREE.Shape(); sh.moveTo(-14.6, -6.3); sh.lineTo(0, -6.3); sh.lineTo(0, 0); sh.lineTo(-14.6, 0); sh.closePath();
    sh.holes.push(hole(new THREE.Path(), SX, SY, SO)); sh.holes.push(rectP(MX0 - 0.4, MY0 - 0.3, MX1 + 0.4, MY1 + 0.4, true)); ext(sh, 'fillC'); }
  // слои засыпки на срезе (полоски чуть впереди)
  for (const [y, c] of [[-0.5, 'gravelL'], [-5.6, 'silt']]) box(14.4, 0.12, 0.06, c, -7.3, y + 6.3, FZ + 0.03, {parent: embG, cast: false, r: 0.01});
  // обделка перехватчика (кирпичное кольцо) — растёт вглубь (brick)
  const linG = new THREE.Group(); linG.position.z = FZ; embG.add(linG);
  { const sh = new THREE.Shape(); sh.absarc(SX, SY, SO, 0, Math.PI * 2, false); sh.holes.push(hole(new THREE.Path(), SX, SY, SR));
    const g = new THREE.ExtrudeGeometry(sh, {depth: 1, bevelEnabled: false, curveSegments: 28}); g.translate(0, 6.3, -1); add(g, 'brickS', 0, 0, 0, {parent: linG});
    const ring = add(new THREE.RingGeometry(SR, SO, 32), 'brickS', SX, SY + 6.3, 0.02, {parent: embG, cast: false}); ring.position.z = FZ + 0.02; }
  // тоннель метро: кирпичная обделка, рельсы
  { const sh = rectP(MX0 - 0.4, MY0 - 0.3, MX1 + 0.4, MY1 + 0.4, false); const s2 = new THREE.Shape(sh.getPoints()); s2.holes.push(rectP(MX0, MY0, MX1, MY1, true)); ext(s2, 'brickS');
    for (const x of [-6.55, -5.05]) box(0.12, 0.14, -ZB, 'metal', x, MY0 + 0.07 + 6.3, ZB / 2, {parent: embG, r: 0.01, cast: false});
    box(MX1 - MX0 - 0.1, 0.1, 0.1, 'dark', (MX0 + MX1) / 2, MY0 + 0.05 + 6.3, ZB + 0.5, {parent: embG, cast: false});
    box(MX1 - MX0, MY1 - MY0, 0.2, 'dark', (MX0 + MX1) / 2, (MY0 + MY1) / 2 + 6.3, ZB + 0.3, {parent: embG, cast: false}); }
  { const c = new THREE.Mesh(new THREE.CircleGeometry(SR, 24), K.M('dark')); c.position.set(SX, SY + 6.3, ZB + 0.3); embG.add(c); }
  // поток в перехватчике: полоса нечистот + сегмент на срезе + бусины вглубь
  const fy = SY - 0.7, fw = 2 * Math.sqrt(SR * SR - 0.7 * 0.7) - 0.1;
  const flowM = K.M('sewage', {water: 1, opacity: 0.92, smooth: true}).clone();
  const flowTop = (() => { const g = new THREE.PlaneGeometry(fw, -ZB - 0.5); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, flowM); m.position.set(SX, fy, (ZB + FZ) / 2); m.renderOrder = 7; scene.add(m); return m; })();
  const flowFront = (() => { const sh = new THREE.Shape(); const a0 = Math.asin(-0.7 / SR); sh.absarc(SX, SY, SR - 0.02, Math.PI - a0, Math.PI * 2 + a0, false); sh.closePath();
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), flowM); m.position.z = FZ + 0.05; m.renderOrder = 7; scene.add(m); return m; })();
  const fb = []; for (let i = 0; i < 40; i++) { const m = add(new THREE.IcosahedronGeometry(0.1, 0), 'rub', 0, 0, 0, {cast: false}); fb.push(m); }
  // жёлтое кольцо расчёта (перед срезом)
  const yM = K.M('yellow', {emissive: 1, ei: 0.5}).clone(); yM.transparent = true;
  const yRing = add(new THREE.TorusGeometry(1, 0.06, 6, 40), 'yellow', SX, SY, FZ + 0.35, {material: yM, cast: false}); yRing.renderOrder = 11;
  // поезд метро (въезжает из глубины)
  const train = new THREE.Group(); scene.add(train);
  { for (let k = 0; k < 2; k++) { const z0 = -k * 9.4; box(2.7, 3.1, 9, 'train', 0, 1.75, z0 - 4.5, {parent: train, r: 0.15});
      box(2.8, 0.25, 9.1, 'dark', 0, 3.4, z0 - 4.5, {parent: train, r: 0.05});
      for (let w = 0; w < 4; w++) for (const s of [-1, 1]) box(0.08, 0.9, 1.4, 'glass', s * 1.37, 2.2, z0 - 1.3 - w * 2.1, {parent: train, cast: false, mat: {emissive: 1, ei: 0.9}}); }
    box(1.6, 0.9, 0.1, 'glass', 0, 2.3, 0.02, {parent: train, cast: false, mat: {emissive: 1, ei: 0.9}});
    add(new THREE.CircleGeometry(0.22, 12), 'lamp', 0, 1.0, 0.03, {parent: train, cast: false, mat: {emissive: 1, ei: 1.4}}); }
  train.position.set(-5.8, MY0 + 0.15, ZB);
  // дорога, сад, фонари-«дельфины», деревья
  const roadG = new THREE.Group(); scene.add(roadG);
  box(7.6, 0.14, -ZB + FZ, 'asphalt', -10.4, 0.07, (ZB + FZ) / 2, {parent: roadG, r: 0.01, cast: false});
  box(6.4, 0.12, -ZB + FZ, 'grassG', -3.4, 0.06, (ZB + FZ) / 2, {parent: roadG, r: 0.01, cast: false});
  box(1, 0.2, -ZB + FZ, 'stone', -6.7, 0.1, (ZB + FZ) / 2, {parent: roadG, r: 0.01, cast: false});
  const trees = []; for (let z = -3, i = 0; z > ZB + 3; z -= 8, i++) { const t = K.tree(-3.4, 0.1, z, 4.5, 1.25, 70 + i); trees.push(t.g); }
  for (let z = -4; z > ZB + 3; z -= 8) { cyl(0.09, 0.14, 4, 'lampP', -15.45, 9.5, z, {parent: wallG, seg: 6}); add(new THREE.SphereGeometry(0.26, 10, 8), 'lamp', -15.45, 11.65, z, {parent: wallG, cast: false, mat: {emissive: 1, ei: 0.8}}); }

  const clouds = [cloud(sky, -80, 80, -240, 8, 1), cloud(sky, 10, 92, -260, 9, 2), cloud(sky, 90, 76, -230, 7, 3), cloud(sky, -160, 84, -220, 7, 4)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    smokes.forEach((f) => f(t, 1));
    const clean = sm(q.clean ?? 0), dirt = (q.dirt ?? 1) * (1 - clean);
    wM.color.copy(cDirty).lerp(cClean, clean); wFM.color.copy(wM.color);
    rubbish.forEach((m, i) => { m.visible = dirt > 0.05 && hash3(i, 5, 5) < dirt; m.position.y = WL + 0.05 + 0.05 * Math.sin(t * 1.3 + m.userData.ph); m.rotation.y = m.userData.ph + t * 0.05; });
    const stk = (q.stink ?? 1) * (1 - clean); stinkM.opacity = 0.45 * stk;
    stink.forEach((m) => { const u = m.userData; m.visible = stk > 0.03; m.position.x = u.x0 + 1.5 * Math.sin(t * 0.25 + u.ph); m.position.y = u.y0 + 0.4 * Math.sin(t * 0.4 + u.ph); m.scale.setScalar(0.85 + 0.15 * Math.sin(t * 0.3 + u.ph)); });
    // стена и засыпка растут снизу
    const wl = sm(q.wall ?? 0); wallG.scale.y = Math.max(0.001, wl); wallG.position.y = -6.3; wallG.visible = wl > 0.005;
    const em = sm(q.emb ?? 0); embG.scale.y = Math.max(0.001, em); embG.visible = em > 0.005; shore.visible = em < 0.999; wStrip.forEach((m) => { m.visible = em < 0.999; });
    // кирпичная обделка вглубь
    linG.scale.z = Math.max(0.02, sm(q.brick ?? 1)) * (-ZB + FZ);
    // старый / новый сток
    const conn = sm(q.conn ?? 0), out = q.out ?? 0;
    pM.opacity = 0.75 * (1 - conn); oldP.visible = conn < 0.98; newPM.opacity = 0.75 * conn; newP.visible = conn > 0.02;
    beads.forEach((m, i) => { const useNew = i % 2 === 0 ? conn > 0.5 : conn > 0.5; const C = useNew ? newC : oldC; const on = useNew ? conn : out;
      const u = (((i / beads.length) + t * 0.12) % 1 + 1) % 1; m.position.copy(C.getPointAt(u)); m.visible = on > 0.1 && hash3(i, 3, 1) < 0.4 + 0.6 * on; });
    jets.forEach((m, i) => { const ph = hash3(i, 7, 2), u = ((t * 0.9 + ph) % 1 + 1) % 1; const vx = -0.9 - 0.8 * hash3(i, 4, 4);
      m.position.set(-8.7 + vx * u, -1.5 - 1.2 * u * u, 0.55 + 0.3 * (hash3(i, 1, 9) - 0.5) * u); m.visible = out * (1 - conn) > 0.1 && -1.5 - 1.2 * u * u > WL - 0.05; });
    // поток в перехватчике
    const fl = sm(q.flow ?? 0) * em; flowTop.visible = flowFront.visible = fl > 0.02; flowM.opacity = 0.92 * Math.min(1, fl * 1.5);
    fb.forEach((m, i) => { const u = (((hash3(i, 2, 8)) + t * 0.08) % 1 + 1) % 1; m.position.set(SX + (hash3(i, 6, 1) - 0.5) * fw * 0.8, fy + 0.04, FZ - 1 - u * 60); m.visible = fl > 0.3; });
    // расчёт и удвоение
    const calc = sm(q.calc ?? 0), dbl = sm(q.dbl ?? 0); const rr = lerp(SR * 0.5, SR, dbl); yRing.scale.set(rr, rr, 1); yRing.visible = calc > 0.02; yM.opacity = calc * (1 - 0.6 * sm((dbl - 0.8) * 5));
    // дорога, сад, фонари, поезд
    const rd = sm(q.road ?? 0); roadG.visible = rd > 0.01; roadG.scale.y = Math.max(0.001, rd);
    trees.forEach((g, i) => { const k = sm(rd * 1.6 - (i % 5) * 0.12); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.01 && em > 0.99; });
    const tr = q.train ?? 0; train.visible = tr > 0.001 && em > 0.99; train.position.z = lerp(ZB + 20, -2.2, sm(tr)) ;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
