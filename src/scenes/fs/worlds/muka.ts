// @ts-nocheck
// Мир «Мука взорвала мельницу» (14.12, «Минута знаний!»): Миннеаполис, 02.05.1878, мельница Washburn A. 1 ед. = 4 м.
// Каркас — pivo.ts. Берег реки, ряд мельниц; главная — 7 этажей известняка (стена из блоков-«кирпичей» с окнами),
// передняя стена снимается разрезом: внутри этажи с балками (на балках — мука), жернова внизу, бункеры с зерном.
// q: t, cut (разрез 0..1), du (облако муки внизу), du2 (пыль поднялась на все этажи), ml (спичка у мешка 0..1),
//    gr (зерно в бункере пары-виновницы 1..0), sp (искры), ff (огонь по первому этажу 0..1), f2 (огонь на все этажи),
//    ex (взрыв: стены и крыша разлетаются 0..1), nf (пожар у соседей 0..1), rb (новая мельница растёт 0..1), pl (три кучи 0..1)
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.4;
const W = 6, D = 8, NF = 7, FH = 1.0, TW = 0.3, BANK = 7;
const SPK = [-1.8, 0.6, 1.2];

export const T = {
  mill: [1.5, 4.6, 4.1], top: [0, 7.6, 0], stones: [-1.8, 0.62, 1.6], spark: [-1.8, 0.6, 1.6], hopper: [-1.8, 1.0, 1.2],
  pile: [5.2, 0.3, 5.4], sack: [6.0, 0.4, 4.9], dust: [0.6, 0.55, 2.0], dust3: [0.8, 3.5, 2.0], beams: [1.0, 2.96, 2.2],
  fire0: [0.5, 0.5, 2], roof: [0, 8.2, 0], ruin: [0, 0.6, 3], neigh: [10, 4.6, 1.8], humb: [17, 5.6, 1.8], city: [0, 6, -40],
  col: [1, 8.0, 1.2], newm: [1.5, 6, 4.1], pFlour: [-2, 0.5, 5.4], pSugar: [0, 0.5, 5.4], pCoal: [2, 0.5, 5.4],
};
export const CAMS = {
  wide: {pos: [6, 8, 30], look: [1, 3, -2], fov: 46},
  mill: {pos: [7, 4.5, 17], look: [0.5, 3.8, 0], fov: 42},
  pile: {pos: [7.6, 1.5, 9.3], look: [5.3, 0.35, 5.4], fov: 40},
  cut: {pos: [0.3, 4.0, 16], look: [0, 3.6, 0], fov: 44},
  low: {pos: [0.4, 1.3, 8.8], look: [0, 0.7, 1], fov: 44},
  grain: {pos: [1.2, 0.75, 3.3], look: [0.3, 0.6, 1.5], fov: 40},
  stones: {pos: [-0.3, 0.9, 3.4], look: [-1.4, 0.6, 1.2], fov: 44},
  spark: {pos: [-1.0, 0.8, 2.6], look: [-1.8, 0.62, 1.2], fov: 40},
  floor0: {pos: [0.6, 1.6, 11], look: [0, 0.8, 0], fov: 44},
  floors: {pos: [0.8, 4.0, 15], look: [0, 3.6, 0], fov: 46},
  blast: {pos: [8, 9, 30], look: [0, 5.5, -2], fov: 50},
  neigh: {pos: [13.577, 6.5, 26.311], look: [4, 3, 0], fov: 46}, // = конец ORBITS.mid
  neigh2: {pos: [17, 6, 21], look: [10.5, 3, 0], fov: 46},
  ruins: {pos: [3, 4.5, 15], look: [1.5, 2, 0], fov: 46},
  newm: {pos: [7, 5, 18], look: [0.5, 4, 0], fov: 44},
  piles: {pos: [1.5, 2.4, 12], look: [0, 1.2, 3.5], fov: 44},
  cover: {pos: [8, 6, 21], look: [0.5, 4, 0], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 3.6, 0], r: [24, 18], h: [6, 2.5], a: [-55, 35], fov: 44},
  mid: {c: [4, 3, 0], r: [24, 28], h: [8, 3.5], a: [-40, 20], fov: 46},
  fin: {c: [0, 3.6, 0], r: [18, 24], h: [2.5, 6], a: [35, -55], fov: 44},
};

export function build(scene, sky) {
  const K = makeKit(scene, {stoneM: '#cbbd9f', stoneM2: '#bfb092', stoneN: '#d6cbb3', millstone: '#a49d93', flour: '#f6efe0', grain: '#d9aa52',
    sack: '#d8c7a2', fire: '#ff8a34', fireY: '#ffd25a', spark: '#ffb030', slate: '#5d6478', iron: '#3c4048', brick2: '#a5553f', brick3: '#86493a',
    brickY: '#c49b6c', coal: '#2f2e33', sugar: '#fbfaf6', cyc: '#9aa3ad', river: '#4f7f9c', bankS: '#9a8f80'});
  const {add, box, cyl, tree, cloud} = K;

  // ── земля, берег, река; дальние холмы с городом
  { const g = new THREE.PlaneGeometry(240, 70 + BANK, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'gravel', 0, 0, (BANK - 70) / 2, {cast: false}); }
  { const g = new THREE.PlaneGeometry(240, 80, 1, 1); g.rotateX(-Math.PI / 2); add(g, 'river', 0, -0.45, BANK + 40, {cast: false}); }
  box(240, 0.9, 0.5, 'bankS', 0, -0.4, BANK + 0.05, {r: 0.02, cast: false});
  const hf = (x, z) => -1.2 + 6 * sm((-z - 60) / 34) * (0.6 + 0.4 * Math.sin(x * 0.05 + 1)) + 0.5 * vnoise(x * 0.12, 0, z * 0.12);
  hills(K, 'hillMid', -58, -126, hf, 2.2);
  hills(K, 'hillFar', -122, -210, (x, z) => 6 + 10 * sm((-z - 122) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + vnoise(x * 0.08, 3, z * 0.08), 5);
  { const r = rnd(9); for (let i = 0; i < 110; i++) { const x = lerp(-80, 80, r()), z = lerp(-16, -84, r()), w = 1.6 + r() * 1.8, h = 1.4 + r() * 2.2;
    if (Math.abs(x) < 30 && z > -22) continue; const y0 = z < -60 ? Math.max(0, hf(x, z)) : 0;
    box(w, h, 1.8, ['brick', 'brick2', 'brick3', 'brickY', 'wall'][i % 5], x, y0 + h / 2 - 0.05, z, {r: 0.03, cast: false}); } }
  for (const [x, z] of [[-14, -34], [22, -46]]) { box(2.4, 4, 3, 'brickY', x, 2, z, {r: 0.03}); box(1.2, 3.4, 1.2, 'brickY', x, 5.7, z + 1); add(new THREE.ConeGeometry(0.75, 3, 4), 'slate', x, 8.9, z + 1, {rot: [0, Math.PI / 4, 0]}); }
  for (const [x, z, s] of [[-34, 5, 3], [-40, 2, 4], [36, 4, 5], [44, 1, 6], [-29, -6, 7], [31, -8, 8]]) tree(x, 0, z, 2.2, 1.0, s, {});
  const clouds = [cloud(sky, -24, 32, -64, 2.6, 51), cloud(sky, 12, 36, -72, 3, 52), cloud(sky, 36, 31, -66, 2.2, 53), cloud(sky, -46, 29, -60, 2.4, 54)];

  // ── главная мельница: стены из блоков с окнами (группы — разлетаются при взрыве)
  const winM = K.M('glass', {emissive: 1, win: 1, ei: 0.9});
  const blocks = [], front = [];
  const wallBlock = (x, y, z, w, ax, side, j, i, win) => {
    const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    const sx = ax === 'x' ? w - 0.02 : TW, sz = ax === 'x' ? TW : w - 0.02;
    box(sx, FH - 0.02, sz, (i + j) % 3 ? 'stoneM' : 'stoneM2', 0, 0, 0, {parent: g, r: 0.02});
    if (win) { const ww = 0.34, wh = 0.5, n = side; // окно выступает на 0.06 наружу
      const wm = add(new THREE.BoxGeometry(ax === 'x' ? ww : 0.12, wh, ax === 'x' ? 0.12 : ww), 'glass', ax === 'x' ? 0 : n * (TW / 2 + 0.0), 0.05, ax === 'x' ? n * (TW / 2 + 0.0) : 0, {parent: g, material: winM, cast: false});
      box(ax === 'x' ? ww + 0.12 : 0.16, 0.08, ax === 'x' ? 0.16 : ww + 0.12, 'stoneN', ax === 'x' ? 0 : n * (TW / 2 + 0.02), -0.27, ax === 'x' ? n * (TW / 2 + 0.02) : 0, {parent: g, r: 0.01}); }
    const c = new THREE.Vector3(x, 0, z), dir = c.clone().normalize(); if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
    g.userData = {win: g.children[1] && g.children[1].material === winM ? g.children[1] : null, p: g.position.clone(), dir: new THREE.Vector3(x * 0.25 + (ax === 'x' ? 0 : side * 1), 0, z * 0.25 + (ax === 'x' ? side * 1 : 0)).normalize(), j, h: hash3(i, j, side + (ax === 'x' ? 3 : 7)), ax};
    blocks.push(g); return g;
  };
  for (let j = 0; j < NF; j++) {
    const y = j * FH + FH / 2 + 0.1;
    for (let i = 0; i < W; i++) { const x = -W / 2 + i + 0.5; const win = j > 0 || (i % 3 !== 1);
      wallBlock(x, y, -D / 2 + TW / 2, 1, 'x', -1, j, i, win); front.push(wallBlock(x, y, D / 2 - TW / 2, 1, 'x', 1, j, i, j > 0 ? true : i !== 2)); }
    for (let i = 0; i < D; i++) { const z = -D / 2 + i + 0.5, wz = i > 0 && i < D - 1;
      if (i === 0 || i === D - 1) continue; // углы закрыты длинными стенами
      wallBlock(-W / 2 + TW / 2, y, z, 1, 'z', -1, j, i + 20, wz); wallBlock(W / 2 - TW / 2, y, z, 1, 'z', 1, j, i + 30, wz); }
  }
  // боковые стены: заделать углы до полной глубины (блоки по 1 и края)
  for (let j = 0; j < NF; j++) { const y = j * FH + FH / 2 + 0.1; for (const s of [-1, 1]) for (const zz of [-D / 2 + 0.5, D / 2 - 0.5]) {
    const g = wallBlock(s * (W / 2 - TW / 2), y, zz, 1, 'z', s, j, 40 + (zz > 0 ? 1 : 0), false); if (zz > 0) front.push(g); } }
  // цоколь и карниз
  box(W + 0.3, 0.12, D + 0.3, 'stoneN', 0, 0.06, 0, {r: 0.02});
  const corn = box(W + 0.3, 0.14, D + 0.3, 'stoneN', 0, NF * FH + 0.17, 0, {r: 0.02});
  // крыша (двускатная) с трубой
  const roof = new THREE.Group(); roof.position.set(0, NF * FH + 0.24, 0); scene.add(roof);
  { const sh = new THREE.Shape(); sh.moveTo(-D / 2 - 0.25, 0); sh.lineTo(D / 2 + 0.25, 0); sh.lineTo(0, 1.3); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {depth: W + 0.4, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(-W / 2 - 0.2, 0, 0); add(g, 'slate', 0, 0, 0, {parent: roof});
    box(0.6, 1.4, 0.6, 'brick3', 3, 1.1, -0.6, {parent: roof}); box(1.6, 0.7, 1.0, 'stoneN', -2.5, 1.1, 0, {parent: roof, r: 0.03}); }

  // ── внутри: полы, балки с мукой, столбы, бункеры; жернова на первом этаже
  const floors = [], dustOn = [];
  for (let j = 1; j < NF; j++) {
    const g = new THREE.Group(); g.position.set(0, j * FH + 0.06, 0); scene.add(g);
    box(W - 2 * TW - 0.04, 0.08, D - 2 * TW - 0.04, 'wood', 0, 0, 0, {parent: g, r: 0.01});
    for (let k = 0; k < 3; k++) { const z = -2.6 + k * 2.4; box(W - 2 * TW - 0.06, 0.12, 0.14, 'woodDark', 0, -0.12, z, {parent: g, r: 0.01});
      const f = box(W - 2 * TW - 0.3, 0.05, 0.16, 'flour', 0, -0.035, z + 0.0, {parent: g, r: 0.01, cast: false}); f.position.y = -0.03; dustOn.push(f); }
    // полка с мешками и ящики-рассевы
    const r = rnd(200 + j); for (let k = 0; k < 3; k++) { const x = lerp(-2.0, 2.0, (k + 0.5) / 3) + (r() - 0.5) * 0.4;
      box(0.9, 0.42, 0.6, 'wood', x, 0.27, -3.2, {parent: g, r: 0.02}); const f = box(0.86, 0.05, 0.56, 'flour', x, 0.5, -3.2, {parent: g, r: 0.01, cast: false}); dustOn.push(f); }
    g.userData = {j, h: hash3(j, 1, 9)}; floors.push(g);
  }
  box(W - 2 * TW - 0.04, 0.08, D - 2 * TW - 0.04, 'woodDark', 0, 0.16, 0, {r: 0.01});
  const posts = []; for (const x of [-1.5, 1.5]) posts.push(box(0.16, NF * FH, 0.16, 'woodDark', x, NF * FH / 2 + 0.1, -1.6, {r: 0.02}));
  const legs = []; for (const x of [-2.35, 2.35]) legs.push(box(0.28, NF * FH - 0.2, 0.28, 'wood', x, NF * FH / 2, -3.0, {r: 0.02}));
  // жернова: 5 пар, у пары №2 кончилось зерно
  const runners = [], grains = [];
  for (let k = 0; k < 3; k++) { const x = -1.8 + k * 1.8, Z = SPK[2];
    box(1.1, 0.3, 1.1, 'wood', x, 0.35, Z, {r: 0.03});
    cyl(0.42, 0.42, 0.12, 'millstone', x, 0.56, Z, {seg: 16});
    const rn = new THREE.Group(); rn.position.set(x, 0.7, Z); scene.add(rn); cyl(0.42, 0.42, 0.14, 'millstone', 0, 0, 0, {parent: rn, seg: 16});
    box(0.5, 0.05, 0.08, 'iron', 0, 0.095, 0, {parent: rn, r: 0.01}); box(0.1, 0.06, 0.1, 'iron', 0.3, 0.1, 0, {parent: rn, r: 0.01}); runners.push(rn);
    const hop = add(new THREE.CylinderGeometry(0.34, 0.08, 0.36, 8, 1, true), 'wood', x, 1.02, Z, {mat: {side: THREE.DoubleSide}});
    const gm = add(new THREE.CylinderGeometry(0.3, 0.07, 0.3, 8, 1, false), 'grain', x, 1.0, Z, {cast: false}); gm.userData.k = k; grains.push(gm);
    box(0.06, 0.12, 0.06, 'woodDark', x, 0.8, Z, {r: 0.01});
    // мука из-под камня — лоток
    box(0.22, 0.08, 0.5, 'wood', x + 0.5, 0.42, Z + 0.7, {r: 0.01}); }
  // мешки муки у камней
  { const r = rnd(31); for (let i = 0; i < 10; i++) { const x = lerp(-2.4, 2.4, r()), z = lerp(-1.4, -0.9, r()); box(0.26, 0.36, 0.2, 'sack', x, 0.38, z, {r: 0.07, rot: [0, r() * 0.6, 0]}); } }

  // ── пыль: прозрачная дымка по этажам + частицы
  const hazeM = [];
  for (let j = 0; j < NF; j++) { const m = new THREE.MeshStandardMaterial({color: '#f4e9d2', transparent: true, opacity: 0, depthWrite: false, roughness: 1, side: THREE.DoubleSide, emissive: new THREE.Color('#5c5446')});
    const me = new THREE.Mesh(new THREE.BoxGeometry(W - 2 * TW - 0.2, FH - 0.24, D - 2 * TW - 0.2), m); me.position.set(0, j * FH + 0.12 + 0.12 + (FH - 0.24) / 2, 0); me.renderOrder = 5; scene.add(me); hazeM.push(me); }
  const cHz = new THREE.Color('#f4e9d2'), cHe = new THREE.Color('#5c5446'), cHf = new THREE.Color('#ff7a2a');
  const ND = 900, dG = new THREE.IcosahedronGeometry(0.03, 0), dM = K.M('flour', {emissive: 1, ei: 0.25}), dust = new THREE.InstancedMesh(dG, dM, ND), dP = [];
  { const r = rnd(77); for (let i = 0; i < ND; i++) { const j = i < 360 ? 0 : 1 + (i % 6); dP.push([lerp(-W / 2 + 0.5, W / 2 - 0.5, r()), j * FH + 0.3 + r() * 0.6, lerp(-D / 2 + 0.5, D / 2 - 0.4, r()), j, r() * 6.28, 0.6 + r() * 0.8]); } }
  dust.frustumCulled = false; scene.add(dust); const m4 = new THREE.Matrix4(), qd = new THREE.Quaternion(), vd = new THREE.Vector3(), sd = new THREE.Vector3();

  // свет фонарей на первом этаже (сила — по времени суток)
  for (const x of [-1.2, 1.4]) { const L = new THREE.PointLight('#ffcf8a', 3, 5, 1.5); L.position.set(x, 0.85, 2.0); L.userData.base = 3; scene.add(L); K.lamps.push(L);
    add(new THREE.SphereGeometry(0.06, 8, 6), 'lamp', x, 0.9, 2.0, {material: K.M('lamp', {emissive: 1, win: 1, ei: 0.8}), cast: false}); cyl(0.01, 0.01, 0.12, 'iron', x, 0.99, 2.0, {seg: 4}); }
  // ── искры у пары №2
  const sparks = []; for (let i = 0; i < 16; i++) sparks.push(add(new THREE.IcosahedronGeometry(0.04, 0), 'spark', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 2.2}}));

  // ── огонь: языки по этажам (прозрачные светящиеся грани)
  const fireMs = ['fire', 'fireY'].map((c) => { const m = K.M(c, {emissive: 1, ei: 1.5}).clone(); m.transparent = true; m.opacity = 0.82; m.depthWrite = false; return m; });
  const flames = []; { const r = rnd(91); for (let j = 0; j < NF; j++) for (let i = 0; i < 22; i++) {
    const x = lerp(-W / 2 + 0.6, W / 2 - 0.6, r()), y = j * FH + 0.3 + r() * 0.5, z = lerp(-D / 2 + 0.6, D / 2 - 0.6, r());
    const m = add(new THREE.ConeGeometry(0.15, 0.5, 5), 'fire', x, y, z, {material: fireMs[i % 4 === 0 ? 1 : 0], cast: false, recv: false}); m.renderOrder = 7;
    const d = Math.hypot(x - SPK[0], z - SPK[2]); m.userData = {x, y, z, j, d, s: 0.7 + r() * 0.9, ph: r() * 6}; flames.push(m); } }

  // ── взрыв: вспышка-облака и дым (прозрачные), пожар на руинах
  const smM = new THREE.MeshStandardMaterial({color: '#57524d', transparent: true, opacity: 0.55, depthWrite: false, flatShading: true, roughness: 1});
  const smL = new THREE.MeshStandardMaterial({color: '#cfc4b0', transparent: true, opacity: 0.45, depthWrite: false, flatShading: true, roughness: 1});
  const puffs = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(K.blob(1, 500 + i, 0.25, 1.5), i % 2 ? smM : smL); m.renderOrder = 8; scene.add(m);
    const a = hash3(i, 2, 5) * 6.28, e = hash3(i, 3, 5); m.userData = {a, e, k: hash3(i, 4, 5)}; puffs.push(m); }
  const blastF = []; for (let i = 0; i < 18; i++) { const m = add(K.blob(1, 700 + i, 0.3, 1.5), 'fire', 0, 0, 0, {material: fireMs[i % 2], cast: false, recv: false}); m.renderOrder = 7;
    m.userData = {a: hash3(i, 7, 1) * 6.28, e: hash3(i, 8, 1), k: hash3(i, 9, 1)}; blastF.push(m); }
  const colS = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(K.blob(1, 800 + i, 0.25, 1.5), smM); m.renderOrder = 8; scene.add(m); colS.push(m); }
  const ruinF = []; { const r = rnd(66); for (let i = 0; i < 34; i++) { const m = add(new THREE.ConeGeometry(0.24, 0.8, 5), 'fire', lerp(-2.6, 2.6, r()), 0.3 + r() * 0.3, lerp(-3.5, 3.6, r()), {material: fireMs[i % 3 === 0 ? 1 : 0], cast: false, recv: false}); m.renderOrder = 7; m.userData = {y: m.position.y, s: 0.7 + r() * 0.8, ph: r() * 6}; ruinF.push(m); } }

  // ── соседние мельницы (5): корпус, крыша, окна; при пожаре окна краснеют, на крыше огонь, дым столбом
  const nWin = K.M('glass', {emissive: 1, ei: 0.9}).clone(); nWin.userData.base = 0.9; K.wins.push(nWin);
  const nCol = new THREE.Color(), cG = new THREE.Color('#ffd27a'), cF = new THREE.Color('#ff6a2a');
  const NB = [[-10, 6, 5, 'stoneM'], [-17, 6, 4, 'brick2'], [10, 6, 5, 'brick2'], [17, 6, 6, 'stoneM2'], [24, 5.5, 4, 'brick3']];
  const nFl = [], nSm = []; const NWP = [];
  NB.forEach(([x, w, fl, role], n) => { const h = fl * FH + 0.2; box(w, h, 4.4, role, x, h / 2, -0.2, {r: 0.03}); box(w + 0.2, 0.12, 4.6, 'stoneN', x, h + 0.06, -0.2, {r: 0.02});
    const sh = new THREE.Shape(); sh.moveTo(-2.4, 0); sh.lineTo(2.4, 0); sh.lineTo(0, 1.1); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, {depth: w + 0.2, bevelEnabled: false}); g.rotateY(Math.PI / 2); g.translate(x - w / 2 - 0.1, h + 0.12, -0.2); add(g, 'slate', 0, 0, 0);
    for (let f = 0; f < fl; f++) for (let k = 0; k < Math.floor(w / 0.9); k++) NWP.push([x - w / 2 + 0.45 + k * 0.9 + (w % 0.9) / 2, f * FH + 0.6, 2.04]);
    const r = rnd(40 + n); for (let i = 0; i < 9; i++) { const m = add(new THREE.ConeGeometry(0.35, 1.1, 5), 'fire', x + (r() - 0.5) * w * 0.8, h + 0.5 + r() * 0.5, -0.2 + (r() - 0.5) * 3, {material: fireMs[i % 2], cast: false, recv: false}); m.renderOrder = 7; m.userData = {y: m.position.y, s: 0.7 + r() * 0.7, ph: r() * 6, n}; nFl.push(m); }
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(K.blob(1, 1000 + n * 10 + i, 0.25, 1.5), smM); m.renderOrder = 8; m.userData = {x, h, n, i}; scene.add(m); nSm.push(m); } });
  { const g = new THREE.BoxGeometry(0.34, 0.5, 0.1), im = new THREE.InstancedMesh(g, nWin, NWP.length); NWP.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); }

  // ── двор: бочки, телеги, фонари; куча муки и мешки (сцена со спичкой)
  { const r = rnd(55); for (let i = 0; i < 18; i++) { const x = lerp(-9, 9, r()), z = lerp(4.5, 6.3, r()); if (Math.abs(x - 5.2) < 1.6 && z > 4.3) continue; if (Math.abs(x) < 3.6) continue;
    cyl(0.17, 0.17, 0.42, 'barrel', x, 0.21, z, {seg: 10}); } }
  for (const [x, z, a] of [[-6.5, 5.4, 0.3], [-9.5, 3.6, -0.2]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; scene.add(g);
    box(1.3, 0.3, 0.7, 'wood', 0, 0.45, 0, {parent: g, r: 0.03}); for (const sx of [-0.45, 0.45]) for (const sz of [-0.38, 0.38]) cyl(0.2, 0.2, 0.06, 'woodDark', sx, 0.2, sz, {parent: g, seg: 12, rot: [Math.PI / 2, 0, 0]});
    for (let k = 0; k < 4; k++) box(0.26, 0.3, 0.2, 'sack', -0.4 + k * 0.27, 0.75, 0, {parent: g, r: 0.07}); box(0.06, 0.06, 1.2, 'woodDark', 1.1, 0.35, 0, {parent: g, r: 0.01, rot: [0, Math.PI / 2, 0.3]}); }
  const lampM = K.M('lamp', {emissive: 1, win: 1, ei: 0.8});
  for (let x = -30; x <= 30; x += 7.5) { cyl(0.05, 0.07, 1.5, 'iron', x + 3.75, 0.75, BANK - 0.5, {seg: 6}); add(new THREE.SphereGeometry(0.13, 10, 8), 'lamp', x + 3.75, 1.6, BANK - 0.5, {material: lampM, cast: false}); }
  add(new THREE.ConeGeometry(0.55, 0.45, 14), 'flour', 5.2, 0.225, 5.4, {});
  for (const [x, z, a] of [[6.0, 5.0, 0.2], [6.3, 5.5, -0.3], [4.5, 4.9, 0.5]]) box(0.3, 0.44, 0.24, 'sack', x, 0.22, z, {r: 0.08, rot: [0, a, 0]});
  const match = add(new THREE.ConeGeometry(0.06, 0.18, 6), 'fire', 4.85, 0.12, 5.75, {material: fireMs[1], cast: false}); match.renderOrder = 7;
  const ember = add(K.blob(0.07, 33, 0.3, 1.5), 'fire', 4.9, 0.05, 5.7, {material: fireMs[0], cast: false});
  const wisp = []; for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(K.blob(0.08, 40 + i, 0.25, 1.5), smL); m.renderOrder = 8; scene.add(m); wisp.push(m); }

  // ── новая мельница (1880): корпус растёт снизу, на крыше пылеуловители-циклоны и вытяжные трубы
  const nm = new THREE.Group(); scene.add(nm);
  box(W + 0.2, NF * FH + 0.3, D + 0.2, 'stoneN', 0, (NF * FH + 0.3) / 2, 0, {parent: nm, r: 0.03});
  box(W + 0.5, 0.16, D + 0.5, 'stoneM2', 0, NF * FH + 0.38, 0, {parent: nm, r: 0.02});
  { const P2 = []; for (let j = 0; j < NF; j++) for (let i = 0; i < W; i++) P2.push([-W / 2 + i + 0.5, j * FH + 0.7, D / 2 + 0.12]);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.5, 0.1), winM, P2.length); P2.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); im.setMatrixAt(i, m4); }); nm.add(im); }
  const cyc = new THREE.Group(); scene.add(cyc);
  for (let k = 0; k < 3; k++) { const x = -1.8 + k * 1.8, y = NF * FH + 0.46;
    box(0.7, 0.3, 0.7, 'iron', x, y + 0.15, 0.4, {parent: cyc, r: 0.02});
    add(new THREE.ConeGeometry(0.32, 0.5, 14), 'cyc', x, y + 0.55, 0.4, {parent: cyc, rot: [Math.PI, 0, 0]});
    cyl(0.32, 0.32, 0.55, 'cyc', x, y + 1.07, 0.4, {parent: cyc, seg: 14}); cyl(0.1, 0.1, 0.5, 'iron', x, y + 1.55, 0.4, {parent: cyc, seg: 8});
    cyl(0.09, 0.09, 0.7, 'cyc', x + 0.35, y + 1.0, 0.4, {parent: cyc, seg: 8, rot: [0, 0, Math.PI / 2.4]}); }
  // три кучи в финале: мука, сахар, уголь
  const piles = [['flour', -2], ['sugar', 0], ['coal', 2]].map(([role, x]) => add(new THREE.ConeGeometry(0.7, 0.6, 7), role, x, 0.3, 5.4, {}));

  const anim = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    const cut = sm(q.cut ?? 0), ex = q.ex ?? 0, rb = sm(q.rb ?? 0), du = sm(q.du ?? 0), du2 = sm(q.du2 ?? 0), ff = q.ff ?? 0, f2 = q.f2 ?? 0, nf = sm(q.nf ?? 0);
    const exK = sm(ex / 0.12), gone = sm((ex - 0.05) / 0.25);
    // толчок первого хлопка
    const jolt = Math.max(0, 1 - Math.abs(ff - 0.92) / 0.08) * 0.035 * Math.sin(t * 50);
    // блоки стен: разрез (передние уходят вниз сверху) и разлёт
    blocks.forEach((g) => { const u = g.userData;
      const stay = u.j === 0 || (u.j === 1 && u.h < 0.55);
      const isF = front.includes(g);
      const cs = isF ? sm(cut * 1.7 - (NF - 1 - u.j) / NF * 0.7) : 0;
      const tau = stay ? 0 : sm((ex - 0.02 - 0.05 * u.h - 0.02 * (NF - u.j)) / 0.55);
      const dist = (2.5 + 9 * u.h + 0.8 * u.j) * (u.h > 0.93 ? 3.5 : 1), up = 1.5 + 4 * u.h + 0.5 * u.j;
      g.position.set(u.p.x + u.dir.x * dist * tau, lerp(u.p.y, 0.18 + 0.05 * u.h, tau) + up * 4 * tau * (1 - tau) + jolt, u.p.z + u.dir.z * dist * tau);
      g.rotation.set(2.5 * tau * (u.h - 0.5), 1.5 * tau * u.h, 3 * tau * (u.h - 0.3));
      const sc = Math.max(0.001, (1 - cs) * (1 - sm(rb * 2.2)));
      for (let c = 1; c < g.children.length; c++) g.children[c].visible = tau < 0.02;
      const sh = 1 - 0.4 * tau; g.scale.set(sh, sc * sh, sh); g.visible = sc > 0.004 && !(isF && cs > 0.99); });
    corn.visible = ex < 0.03; corn.position.y = NF * FH + 0.17 + jolt;
    { const tau = sm(ex / 0.85); roof.position.set(-1.5 * tau, NF * FH + 0.24 + 16 * 4 * tau * (1 - tau) * 0.9 + (0.3 - (NF * FH + 0.24)) * tau * tau, -9 * tau);
      roof.rotation.set(-0.9 * tau, 0.6 * tau, 0.5 * Math.sin(tau * 3)); roof.visible = rb < 0.05; }
    floors.forEach((g) => { const u = g.userData, tau = sm((ex - 0.04) / 0.5); g.position.set(0, lerp(u.j * FH + 0.06, 0.25 + 0.12 * u.j, tau) + jolt, 0); g.rotation.set(0.25 * tau * (u.h - 0.5), 0, 0.3 * tau * (u.h - 0.5)); g.visible = rb < 0.1; });
    dustOn.forEach((m, i) => { const k = Math.max(0.001, 1 - sm(du2 * 1.3 - (i % 5) * 0.06)); m.scale.set(1, k, 1); m.visible = k > 0.01 && ex < 0.05; });
    posts.forEach((m, i) => { m.visible = ex < 0.05; }); legs.forEach((m) => { m.visible = ex < 0.05; });
    // жернова крутятся; у пары №2 кончается зерно
    runners.forEach((g, k) => { g.rotation.y = t * 2.2 + k; g.visible = gone < 0.98 || rb < 0.01; });
    grains.forEach((m) => { const s = m.userData.k === 0 ? Math.max(0.001, q.gr ?? 1) : 1; m.scale.set(s, s, s); m.position.y = 1.0 - 0.12 * (1 - s); m.visible = s > 0.02 && ex < 0.05; });
    // искры
    const sp = q.sp ?? 0; sparks.forEach((m, i) => { const u = (((t * 1.6 + i / 16) % 1) + 1) % 1, a = hash3(i, 1, 1) * 6.28;
      m.position.set(SPK[0] + Math.cos(a) * (0.42 + u * 0.7), 0.64 + 0.35 * u - 0.6 * u * u, SPK[2] + Math.sin(a) * (0.42 + u * 0.7) * 0.6 + 0.2);
      m.visible = sp > 0.05 && u < 0.9 && ex < 0.05; m.scale.setScalar(Math.max(0.001, sp * (1 - u))); });
    // пыль
    hazeM.forEach((me, j) => { const o = j === 0 ? Math.max(du * (1 - 0.8 * sm(ff * 1.5)), du2 * (1 - sm(f2 * 2))) : du2 * (1 - sm(f2 * 1.5 - (j - 1) * 0.12));
      const fo = j === 0 ? Math.max(sm(ff * 1.6), sm(f2 * 2)) : sm(f2 * 1.6 - (j - 1) * 0.12); me.material.color.copy(cHz).lerp(cHf, fo); me.material.emissive.copy(cHe).lerp(cHf, fo); me.material.emissiveIntensity = 1 + 0.6 * fo;
      me.material.opacity = Math.max(0.28 * o * (q.hz ?? 1), 0.38 * fo) * (1 - exK); me.visible = me.material.opacity > 0.005; });
    for (let i = 0; i < ND; i++) { const p = dP[i], j = p[3];
      const a = j === 0 ? Math.max(du * (1 - sm((ff - Math.hypot(p[0] - SPK[0], p[2] - SPK[2]) / 6.5) * 6)), du2 * (1 - sm(f2 * 2))) : du2 * (1 - sm(f2 * 1.6 - (j - 1) * 0.1));
      vd.set(p[0] + 0.12 * Math.sin(t * 0.25 + p[4]), p[1] + 0.08 * Math.sin(t * 0.2 + p[4] * 1.3) + 0.25 * (1 - du2) * (j > 0 ? -1 : 0) * 0, p[2] + 0.1 * Math.cos(t * 0.22 + p[4]));
      const s = Math.max(0.0001, a * p[5] * (1 - exK) * (q.dp ?? 1)); sd.set(s, s, s); m4.compose(vd, qd, sd); dust.setMatrixAt(i, m4); }
    dust.instanceMatrix.needsUpdate = true;
    // огонь внутри
    flames.forEach((m, i) => { const u = m.userData; let on;
      if (u.j === 0) on = sm((ff * 1.15 - u.d / 6.5) * 5); else on = sm((f2 * 1.25 - (u.j - 1) / 6 * 0.6 - u.d / 6.5 * 0.4) * 5);
      on *= 1 - sm((ex - 0.08) / 0.12);
      const fl = 0.75 + 0.25 * Math.sin(t * 13 + u.ph) + 0.1 * Math.sin(t * 29 + u.ph * 2);
      const s = Math.max(0.001, on * u.s * fl); m.scale.set(s, s * (1.1 + 0.35 * Math.sin(t * 9 + u.ph)), s); m.position.set(u.x, u.y + 0.05 * Math.sin(t * 7 + u.ph) + jolt, u.z); m.rotation.set(0.25 * Math.sin(t * 5 + u.ph), u.ph, 0.25 * Math.cos(t * 6 + u.ph)); m.visible = on > 0.01; });
    // окна: свет от огня
    winM.userData.fire = Math.max(f2, sm(ff * 1.2) * 0.5) * (1 - gone);
    // вспышка взрыва и облака
    blastF.forEach((m) => { const u = m.userData, k = sm(ex / 0.22), fade = 1 - sm((ex - 0.1) / 0.25), r = (3 + 6 * u.k) * k;
      m.position.set(Math.cos(u.a) * r * (0.6 + 0.6 * u.e), 1.5 + 6 * u.e * k + 1.5 * k, Math.sin(u.a) * r * 0.6 + 0.5); const s = Math.max(0.001, (0.5 + 0.9 * u.k) * k * fade); m.scale.setScalar(s); m.visible = s > 0.02; });
    puffs.forEach((m) => { const u = m.userData, k = sm(ex / 0.5), fade = 1 - sm((ex - 0.45) / 0.5) * 0.85, r = (3 + 9 * u.k) * k;
      m.position.set(Math.cos(u.a) * r, 1 + 7 * u.e * k + 2 * k, Math.sin(u.a) * r * 0.7); const s = Math.max(0.001, (0.6 + 1.0 * u.k) * k * fade * (1 - rb)); m.scale.setScalar(s); m.rotation.set(u.a + t * 0.1, u.e, 0); m.visible = ex > 0.01 && s > 0.02; });
    const smk = sm((ex - 0.3) / 0.4) * (1 - rb);
    colS.forEach((m, i) => { const u = (((t * 0.08 + i / colS.length) % 1) + 1) % 1; m.position.set(0.5 + 3 * u * u + 0.8 * Math.sin(i * 2.3), 1 + u * 16, 0.3 * Math.cos(i * 1.7) - 2 * u);
      const s = Math.max(0.001, (0.9 + 2.4 * u) * smk * Math.min(1, (1 - u) * 4)); m.scale.setScalar(s); m.visible = s > 0.02; });
    const rf = sm((ex - 0.35) / 0.3) * (1 - sm(rb * 3));
    ruinF.forEach((m) => { const u = m.userData, fl = 0.75 + 0.25 * Math.sin(t * 11 + u.ph); const s = Math.max(0.001, rf * u.s * fl); m.scale.set(s, s * 1.3, s); m.position.y = u.y + 0.04 * Math.sin(t * 6 + u.ph); m.visible = s > 0.01; });
    // соседи горят
    nCol.copy(cG).lerp(cF, nf); nWin.color.copy(nCol); nWin.emissive.copy(nCol); { const wf = nWin.emissiveIntensity / (nWin.userData.base || 1); nWin.userData.base = 0.9 + 1.2 * nf; nWin.emissiveIntensity = nWin.userData.base * wf; }
    nFl.forEach((m) => { const u = m.userData, on = sm(nf * 1.6 - u.n * 0.12) * (1 - rb), fl = 0.75 + 0.25 * Math.sin(t * 10 + u.ph); const s = Math.max(0.001, on * u.s * fl); m.scale.set(s, s * 1.4, s); m.position.y = u.y + 0.05 * Math.sin(t * 6 + u.ph); m.visible = s > 0.01; });
    nSm.forEach((m) => { const d = m.userData, u = (((t * 0.08 + d.i / 6 + d.n * 0.13) % 1) + 1) % 1, on = sm(nf * 1.6 - d.n * 0.12) * (1 - rb);
      m.position.set(d.x + 2.5 * u * u, d.h + 1.2 + u * 12, -0.5 - 2 * u); const s = Math.max(0.001, (0.6 + 2.0 * u) * on * Math.min(1, (1 - u) * 4)); m.scale.setScalar(s); m.visible = s > 0.02; });
    // спичка у кучи: тлеет и гаснет
    const ml = q.ml ?? 0, mk = Math.max(0, Math.min(1, ml * 3)) * (1 - sm((ml - 0.75) / 0.25));
    match.scale.setScalar(Math.max(0.001, mk * (0.8 + 0.2 * Math.sin(t * 17)))); match.visible = mk > 0.02;
    ember.scale.setScalar(Math.max(0.001, sm(ml * 2) * (0.7 + 0.3 * Math.sin(t * 5)))); ember.visible = ml > 0.05 && ex < 0.01;
    wisp.forEach((m, i) => { const u = (((t * 0.25 + i / 5) % 1) + 1) % 1; m.position.set(4.9 + 0.15 * Math.sin(t + i), 0.15 + u * 1.1, 5.7 + 0.1 * u); const s = Math.max(0.001, (0.6 + 1.4 * u) * sm(ml * 2) * (1 - u)); m.scale.setScalar(s); m.visible = s > 0.02 && ex < 0.01; });
    // новая мельница, циклоны, три кучи
    nm.scale.set(1, Math.max(0.001, rb), 1); nm.visible = rb > 0.004;
    const ck = sm(((q.rb ?? 0) - 0.75) / 0.25); cyc.scale.set(1, Math.max(0.001, ck), 1); cyc.position.y = (NF * FH + 0.46) * (1 - ck) * 0; cyc.visible = ck > 0.01;
    const pl = q.pl ?? 0; piles.forEach((m, i) => { const s = Math.max(0.001, sm(pl * 1.5 - i * 0.25)); m.scale.set(s, s, s); m.position.y = 0.3 * s; m.visible = s > 0.01; });
  };
  // окна главной мельницы краснеют от огня (поверх света по времени суток)
  const cWin = new THREE.Color('#ffd27a');
  const animate = (q) => { anim(q); const f = winM.userData.fire || 0; winM.color.copy(cWin).lerp(cF, f); winM.emissive.copy(winM.color); const wf = winM.emissiveIntensity / (winM.userData.base || 1); winM.userData.base = 0.9 + 1.4 * f; winM.emissiveIntensity = winM.userData.base * wf; };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
