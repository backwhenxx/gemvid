// @ts-nocheck
// Мир «Топ-5 самых огромных зданий по объёму» (10.12). 1 ед. = 10 м. Здания в ряд, фасадом к камере (z = -19), слева направо 5 → 1.
// 5 Крытый док «Майер» (504×125×75, лайнер выходит кормой вперёд в реку), 4 «Аэриум» (ангар дирижабля 360×210×107, внутри пляж и пальмы),
// 3 цех A380 в Тулузе (A380 выкатывается), 2 Гигафабрика Техас (1310 м — лента вдоль), 1 Боинг Эверетт (ворота-муралы, 747, контур «Диснейленда» на крыше).
// Структура как krylo.ts / fontany.ts. q: g5 ворота, s5 лайнер, c4 торец ангара прозрачный, p4 пальмы, bal4 шар, d3 ворота, a3 A380, t2 лента, d1 ворота, a1 747, dz1 контур.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const FZ = -19, MX = -135, AX = -90, AR = 10.5, LX = -50, GX = -11, EX = 55;
const CH = (x) => sm((5.2 - Math.abs(x - MX)) / 1.4); // русло у верфи
export function S(x, z) { return 0.06 + 0.05 * vnoise(x * 0.15, 0, z * 0.15) - 2.4 * CH(x) * sm((z + 72) / 2) + 2.5 * sm((-z - 175) / 40) * (0.6 + 0.4 * Math.sin(x * 0.04)); }
export const T = {hall5: [MX, 7.6, -40], gate5: [MX, 3, FZ], ship5: [MX, 4.5, 4], stern5: [MX, 2, 20],
  air4: [AX, 10.8, -38], in4: [AX - 3, 1.5, -24], bal4: [AX + 3, 6.5, -30],
  hall3: [LX + 8, 4.7, -40], a3: [LX, 1.2, 2],
  roof2: [GX, 6.2, -60], tape2: [4.7, 0.4, -84], far2: [4.7, 0.4, -148],
  roof1: [EX, 3.6, -40], door1: [48.4, 1.5, FZ], a1: [48.4, 1.2, 2], disney: [EX + 20, 3.8, -30]};
// CAMS: числа — их читает scripts/camcheck.py
export const CAMS = {
  hook: {pos: [57, 6.5, 24], look: [46, 1.2, -6], fov: 40},
  hook2: {pos: [82, 40, 62], look: [55, 0, -34], fov: 40},
  c5a: {pos: [-104, 26, 62], look: [-135, 2, -30], fov: 40},
  c5: {pos: [-106, 18, 52], look: [-136, 2, -10], fov: 40},
  c4: {pos: [-74, 9, 12], look: [-90, 4, -30], fov: 40},
  c3: {pos: [-32, 11, 34], look: [-50, 1.5, -10], fov: 40},
  c2: {pos: [30, 30, 22], look: [-8, 0, -78], fov: 40},
  c1: {pos: [74, 13, 36], look: [52, 1.5, -22], fov: 40},
  c1b: {pos: [80, 34, 52], look: [55, 0, -36], fov: 40},
  cw: {pos: [-10, 70, 95], look: [-25, 0, -50], fov: 40},
  end: {pos: [-14, 82, 118], look: [-28, 0, -55], fov: 40},
  cover: {pos: [80, 30, 48], look: [54, 1, -30], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {lawn: '#93bd62', apron: '#b9b5ab', road: '#5d5f64', mBlue: '#3f6fa8', mWhite: '#eef0f2', roofG: '#c9ccd0',
    silver: '#d6dadf', ribs: '#a9b0b9', sandB: '#f1dca2', palmLeaf: '#4f9a58', lagoon: '#4fb8c9', umbR: '#e0533e', umbY: '#f2c23a',
    abGrey: '#d4d7db', abBand: '#2d5ca8', tesla: '#eceff1', solar: '#2c3e63', glassB: '#7fa6c4', boeW: '#e9ebee', mural: '#4c86c6', muralL: '#8fc0e8',
    hull5: '#1f3557', deck5: '#f4f5f6', funnel: '#2b5fae', tug: '#c8432f', primer: '#6fa36a', yellowL: '#ffd23a', blue: '#2d5ca8',
    balR: '#d94a3a', balY: '#f2c23a', basket: '#8a5a32', hillMid: '#9cbf8a', hillFar: '#b9c9d8', field: '#c9c07a', carA: '#c33b33', carB: '#3b5f9c', carC: '#e3e3e3'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = K;
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 460; }
  if (sky.children[0]) sky.children[0].scale.setScalar(0.95);
  const DS = (role) => { const m = M(role).clone(); m.side = THREE.DoubleSide; return m; };
  // ── земля
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / st)), nz = Math.max(1, Math.round((z1 - z0) / st)), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  grid('lawn', -150, -120, -215, 140, S, 1);
  grid('lawn', -200, -150, -215, 140, S, 2.5); grid('lawn', -120, 160, -215, 140, S, 2.5);
  grid('hillMid', -260, 260, -330, -215, (x, z) => S(x, -215) + 14 * sm((-z - 215) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 0.8)) + 2 * vnoise(x * 0.06, 0, z * 0.06), 6);
  grid('hillFar', -380, 380, -420, -330, (x, z) => 14 + 36 * sm((-z - 330) / 60) * (0.55 + 0.45 * Math.sin(x * 0.025 + 2.5)) + 4 * vnoise(x * 0.04, 3, z * 0.04), 10);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 400), M('water', {water: 1, opacity: 0.9, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.set(MX, -0.9, -70 + 200); m.renderOrder = 5; scene.add(m); }
  for (const s of [-1, 1]) box(0.5, 1.3, 150, 'concrete', MX + s * 5.35, -0.45, -30 + 75 - 20, {cast: false});
  // перроны и дорога (поверх травы на 0.2)
  box(26, 0.3, 30, 'apron', LX, 0.06, -4, {cast: false}); box(84, 0.3, 30, 'apron', EX, 0.06, -4, {cast: false}); box(30, 0.3, 14, 'apron', GX, 0.06, -12, {cast: false});
  box(290, 0.3, 3, 'road', 16, 0.07, 18, {cast: false}); for (let x = -125; x < 150; x += 5) box(2.2, 0.02, 0.18, 'white', x, 0.25, 18, {cast: false});
  for (const x of [LX, 48.44]) box(0.25, 0.02, 20, 'yellowL', x, 0.24, -6, {cast: false});
  // стоянка у Теслы: ряды машин
  { const C = ['carA', 'carB', 'carC', 'carC', 'dark']; const r = rnd(3); for (let row = 0; row < 4; row++) for (let i = 0; i < 26; i++) { if (r() < 0.25) continue; box(0.42, 0.18, 0.2, C[Math.floor(r() * 5)], GX - 13 + i * 1.0, 0.31, -16.5 + row * 2.4, {r: 0.04, cast: false}); } }

  // ── 5. Крытый док «Майер»: стены синие снизу, белые сверху; ворота-створки разъезжаются
  { const W = 12.5, L = 50, H = 7.5, z0 = -69, zc = z0 + L / 2;
    for (const s of [-1, 1]) { box(0.4, H, L, 'mWhite', MX + s * (W / 2 - 0.2), H / 2, zc, {r: 0.05}); box(0.12, H * 0.45, L - 0.4, 'mBlue', MX + s * (W / 2 + 0.06), H * 0.22, zc, {r: 0.02, cast: false}); }
    box(W, 0.5, L, 'roofG', MX, H + 0.25, zc, {r: 0.05}); box(W, H, 0.4, 'mWhite', MX, H / 2, z0, {r: 0.05});
    box(W, 0.8, 0.4, 'mBlue', MX, H - 0.4, FZ - 0.2, {r: 0.03});
    for (let k = 0; k < 9; k++) box(W + 0.2, 0.12, 0.3, 'ribs', MX, H + 0.56, z0 + 3 + k * 5.5, {r: 0.02, cast: false});
    // кран-балка внутри
    box(W - 1, 0.4, 0.6, 'umbY', MX, H - 1.2, -40, {r: 0.03}); }
  const gate5 = [-1, 1].map((s) => box(5.6, 6.6, 0.3, 'mBlue', MX + s * 2.8, 3.4, FZ + 0.35, {r: 0.04}));
  // лайнер: нос к -z, корма к +z
  const ship = new THREE.Group(); scene.add(ship);
  { const L = 30, B = 3.8; const hull = new THREE.Shape(); hull.moveTo(-B / 2, L / 2); hull.lineTo(B / 2, L / 2); hull.lineTo(B / 2, -L / 2 + 5); hull.quadraticCurveTo(B / 2, -L / 2 + 1, 0, -L / 2 - 1); hull.quadraticCurveTo(-B / 2, -L / 2 + 1, -B / 2, -L / 2 + 5); hull.closePath();
    const hg = new THREE.ExtrudeGeometry(hull, {depth: 2.6, bevelEnabled: false}); hg.rotateX(Math.PI / 2); hg.translate(0, 0.8, 0); add(hg, 'hull5', 0, 0, 0, {parent: ship}); // от -1.8 до 0.8
    for (let d = 0; d < 5; d++) { const w = B - 0.25 - d * 0.18, l = L - 7 - d * 1.6; box(w, 0.62, l, 'deck5', 0, 1.1 + d * 0.64, 1.2 - d * 0.2, {parent: ship, r: 0.03});
      for (const s of [-1, 1]) box(0.04, 0.2, l - 0.6, 'glassB', s * (w / 2 + 0.02), 1.15 + d * 0.64, 1.2 - d * 0.2, {parent: ship, cast: false}); }
    box(B - 1.4, 0.5, 4, 'deck5', 0, 4.5, -7.5, {parent: ship, r: 0.05}); box(0.06, 0.18, 3.6, 'glassB', 0, 4.55, -9.5, {parent: ship, cast: false});
    cyl(0.55, 0.7, 1.6, 'funnel', 0, 5.0, 6, {parent: ship, seg: 10}); add(new THREE.CylinderGeometry(0.58, 0.58, 0.25, 10), 'dark', 0, 5.9, 6, {parent: ship});
    for (const z of [-3, 1, 9]) cyl(0.9, 0.9, 0.15, 'lagoon', 0, 4.27, z, {parent: ship, seg: 12}); }
  const tugs = [-1, 1].map((s) => { const g = new THREE.Group(); scene.add(g); box(0.9, 0.6, 2.2, 'tug', 0, -0.7, 0, {parent: g, r: 0.15}); box(0.6, 0.5, 0.8, 'mWhite', 0, -0.1, -0.2, {parent: g, r: 0.05}); g.userData.s = s; return g; });
  const ropes = tugs.map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1), M('dark')); scene.add(m); return m; });

  // ── 4. «Аэриум»: полуцилиндр, рёбра, торец прозрачнеет — внутри пляж, лагуна, пальмы, воздушный шар
  { const L = 36, z0 = -55, zc = z0 + L / 2;
    const g = new THREE.CylinderGeometry(AR, AR, L, 32, 1, true, Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); add(g, 'silver', AX, 0, zc, {material: DS('silver')});
    for (let k = 0; k <= 8; k++) add(new THREE.TorusGeometry(AR + 0.22, 0.16, 4, 32, Math.PI), 'ribs', AX, 0, z0 + 0.2 + k * (L - 0.4) / 8, {cast: false});
    add(new THREE.CircleGeometry(AR, 32, 0, Math.PI), 'silver', AX, 0, z0, {material: DS('silver')});
    box(2 * AR - 0.6, 0.3, L - 0.6, 'sandB', AX, 0.2, zc, {mat: {emissive: 1, ei: 0.12}, cast: false});
    const lg = new THREE.Mesh(new THREE.CircleGeometry(4.2, 20), M('lagoon', {water: 1, opacity: 0.92, smooth: true, emissive: 1, ei: 0.25})); lg.geometry.rotateX(-Math.PI / 2); lg.scale.set(1.1, 1, 1.7); lg.position.set(AX + 2.5, 0.42, -36); lg.renderOrder = 5; scene.add(lg); }
  const cap4 = add(new THREE.CircleGeometry(AR, 32, 0, Math.PI), 'silver', AX, 0, FZ, {material: (() => { const m = DS('silver'); m.transparent = true; return m; })()});
  const capRibs = []; for (let k = 1; k < 6; k++) capRibs.push(box(0.2, Math.sqrt(AR * AR - (k * 3.5 - AR) ** 2) * 0.98, 0.2, 'ribs', AX - AR + k * 3.5, Math.sqrt(AR * AR - (k * 3.5 - AR) ** 2) * 0.49, FZ + 0.2, {cast: false}));
  capRibs.forEach((m) => { m.material = m.material.clone(); m.material.transparent = true; });
  function palm(x, y, z, h, a, parent) { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g);
    K.tube([[0, 0, 0], [0.15, h * 0.5, 0.05], [0.45, h, 0.1]], 0.12, 'trunk', {n: 8, rs: 6, parent: g});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(1.8, 0.06, 0.45, 'palmLeaf', 0.45 + Math.cos(b) * 0.8, h - 0.2, 0.1 + Math.sin(b) * 0.8, {parent: g, r: 0.02, mat: {emissive: 1, ei: 0.12}}); lf.rotation.set(0, -b, -0.45); }
    return g; }
  const palms = []; { const r = rnd(41); for (let i = 0; i < 16; i++) { const x = AX - 8 + r() * 16, z = -52 + r() * 31; if (Math.hypot((x - AX - 2.5) / 4.6, (z + 36) / 7.2) < 1.05) continue; palms.push(palm(x, 0.34, z, 2.2 + r() * 1.6, r() * 6)); } }
  const umb = []; { const r = rnd(43); for (let i = 0; i < 7; i++) { const x = AX - 5 + r() * 4, z = -44 + i * 2.6; const g = new THREE.Group(); g.position.set(x, 0.34, z); scene.add(g);
    cyl(0.04, 0.04, 1.0, 'dark', 0, 0.5, 0, {parent: g, seg: 5}); add(new THREE.ConeGeometry(0.75, 0.35, 8), i % 2 ? 'umbR' : 'umbY', 0, 1.1, 0, {parent: g}); umb.push(g); } }
  const bal = new THREE.Group(); scene.add(bal);
  { for (let i = 0; i < 8; i++) { const g = new THREE.SphereGeometry(1.3, 12, 10, i / 8 * Math.PI * 2, Math.PI / 4); add(g, i % 2 ? 'balR' : 'balY', 0, 0, 0, {parent: bal}); }
    add(new THREE.ConeGeometry(0.75, 0.9, 12), 'balR', 0, -1.35, 0, {parent: bal, rot: [Math.PI, 0, 0]}); box(0.5, 0.35, 0.5, 'basket', 0, -2.0, 0, {parent: bal, r: 0.05}); }

  // ── 3. Цех A380 (Тулуза): длинный серо-белый корпус, синяя полоса; передняя секция с проёмом
  { const W = 25, H = 4.6, zB = -68, zF = -30;
    box(W, H, zF - zB, 'abGrey', LX, H / 2, (zB + zF) / 2, {r: 0.05}); box(W + 0.1, 0.5, zF - zB + 0.1, 'abBand', LX, H - 0.6, (zB + zF) / 2, {r: 0.03, cast: false});
    box(W, 0.4, 11, 'abGrey', LX, H - 0.2, -24.5, {r: 0.04}); for (const s of [-1, 1]) box(0.4, H, 11, 'abGrey', LX + s * (W / 2 - 0.2), H / 2, -24.5, {r: 0.04});
    box(W, 0.1, 11, 'dark', LX, 0.165, -24.5, {cast: false}); // пол внутри
    for (const s of [-1, 1]) box((W - 10.4) / 2, H, 0.4, 'abGrey', LX + s * (W / 2 - (W - 10.4) / 4), H / 2, FZ - 0.2, {r: 0.04});
    box(10.6, H - 3.3, 0.4, 'abGrey', LX, 3.3 + (H - 3.3) / 2, FZ - 0.2, {r: 0.04}); box(W + 0.1, 0.5, 0.5, 'abBand', LX, H - 0.6, FZ - 0.2, {r: 0.03, cast: false});
    for (let k = 0; k < 6; k++) box(0.15, 0.4, 0.9, 'lamp', LX - 10 + k * 4, H - 0.5, -24.5, {mat: {emissive: 1, ei: 0.8}, cast: false}); }
  const door3 = [-1, 1].map((s) => box(5.3, 3.25, 0.25, 'abGrey', LX + s * 2.6, 1.82, FZ + 0.3, {r: 0.03}));

  // ── 2. Гигафабрика Техас: 28×131, средняя часть выше, солнечные панели, стеклянный фасад
  { const W = 28, z0 = -150, L = 131, zc = z0 + L / 2;
    box(W, 3.5, L, 'tesla', GX, 1.75, zc, {r: 0.05}); box(12, 2.6, 80, 'tesla', GX, 3.5 + 1.3, -80, {r: 0.05});
    for (let k = 0; k < 20; k++) box(W - 15.5 > 0 ? 6 : 6, 0.06, 2.4, 'solar', GX - 10, 3.53, z0 + 4 + k * 6.4, {r: 0.01, cast: false});
    for (let k = 0; k < 20; k++) box(6, 0.06, 2.4, 'solar', GX + 10, 3.53, z0 + 4 + k * 6.4, {r: 0.01, cast: false});
    box(W - 2, 1.6, 0.12, 'glassB', GX, 1.6, FZ + 0.08, {cast: false}); box(0.12, 1.2, L - 4, 'glassB', GX + W / 2 + 0.08, 1.7, zc, {cast: false}); }
  // лента длины вдоль правой стороны
  const tapeM = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 1), new THREE.MeshBasicMaterial({color: '#ffd23a'})); tapeM.position.set(4.7, 0.42, FZ); scene.add(tapeM);
  const tapeCaps = [FZ, -150].map((z) => box(0.2, 1.2, 0.2, 'dark', 4.7, 0.9, z, {cast: false}));
  box(1.6, 0.3, 131, 'road', 4.7, 0.07, -84.5, {cast: false});

  // ── 1. Боинг Эверетт: 80×45, 6 ворот с муралами, открывается одно; внутри фюзеляж в сборке
  { const W = 80, H = 3.5, zB = -64, zF = -30;
    box(W, H, zF - zB, 'boeW', EX, H / 2, (zB + zF) / 2, {r: 0.05}); box(W, 0.4, 11, 'boeW', EX, H - 0.2, -24.5, {r: 0.04});
    for (const s of [-1, 1]) box(0.4, H, 11, 'boeW', EX + s * (W / 2 - 0.2), H / 2, -24.5, {r: 0.04});
    box(W - 1, 0.1, 10.6, 'dark', EX, 0.165, -24.5, {cast: false});
    box(W, H - 2.7, 0.4, 'boeW', EX, 2.7 + (H - 2.7) / 2, FZ - 0.2, {r: 0.04});
    for (let i = 0; i < 7; i++) box(1.3, 2.7, 0.4, 'boeW', EX - W / 2 + 0.65 + i * ((W - 1.3) / 6), 1.35, FZ - 0.2, {r: 0.04});
    for (let i = 0; i < 6; i++) for (const zz of [-36, -48, -58]) box(10, 0.15, 1.2, 'roofG', EX - W / 2 + 7 + i * 13.2, H + 0.075, zz, {r: 0.05, cast: false});
 }
  const doorW = (80 - 1.3 * 7) / 6;
  const doors1 = []; for (let i = 0; i < 6; i++) { const x = EX - 40 + 1.3 + doorW / 2 + i * ((80 - 1.3) / 6); const g = new THREE.Group(); g.position.set(x, 0, FZ + 0.32); scene.add(g);
    box(doorW, 2.65, 0.25, 'mural', 0, 1.6, 0, {parent: g, r: 0.03}); box(doorW, 0.9, 0.05, 'muralL', 0, 2.4, 0.15, {parent: g, cast: false});
    box(4.2, 0.35, 0.05, 'boeW', 0.3 * (i % 2 ? 1 : -1), 1.55, 0.16, {parent: g, cast: false}); box(0.5, 0.3, 0.05, 'boeW', 1.9 * (i % 2 ? -1 : 1), 1.8, 0.16, {parent: g, cast: false});
    box(0.9, 1.6, 0.05, 'boeW', 0.3 * (i % 2 ? 1 : -1), 1.55, 0.17, {parent: g, cast: false, rot: [0, 0, 0.5 * (i % 2 ? 1 : -1)]}); doors1.push(g); }
  // контур «Диснейленда» (34 га) на крыше
  const dz = []; { const w = 78, d = 43, y = 3.72, cx = EX, cz = -41.5; for (const [x, z, sx, sz] of [[cx, cz - d / 2, w, 1.1], [cx, cz + d / 2, w, 1.1], [cx - w / 2, cz, 1.1, d], [cx + w / 2, cz, 1.1, d]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.08, sz), new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, y, z); scene.add(m); dz.push(m); } }

  // ── самолёты (из krylo.ts): A380 и 747
  const mkPlane = (p) => {
    const g = new THREE.Group(); scene.add(g); const inner = g;
    const L = p.len, r = p.r, yc = 0.62;
    const body = add(new THREE.CylinderGeometry(r, r, L * 0.72, 12), p.col, 0, yc, 0, {parent: inner, rot: [Math.PI / 2, 0, 0]}); if (p.deck2) body.scale.set(1, 1, 1.35);
    add(new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), p.col, 0, yc, L * 0.36, {parent: inner, rot: [Math.PI / 2, 0, 0]}).scale.set(1, 1.5, p.deck2 ? 1.35 : 1);
    add(new THREE.ConeGeometry(r, L * 0.26, 12), p.col, 0, yc + r * 0.25, -L * 0.49, {parent: inner, rot: [-Math.PI / 2, 0, 0]});
    if (p.hump) { const h = add(new THREE.SphereGeometry(r * 0.8, 12, 8), p.col, 0, yc + r * 0.55, L * 0.2, {parent: inner}); h.scale.set(0.95, 0.9, 2.4); }
    for (const s of [-1, 1]) box(0.06, r * 0.5, L * 0.5, p.stripe, s * r * 0.99, yc, 0.1, {parent: inner, cast: false});
    for (const s of [-1, 1]) cyl(0.07, 0.07, 0.5, 'dark', s * r * 0.6, 0.25, -0.3, {parent: inner, seg: 8, rot: [0, 0, Math.PI / 2]});
    cyl(0.06, 0.06, 0.4, 'dark', 0, 0.25, L * 0.3, {parent: inner, seg: 8, rot: [0, 0, Math.PI / 2]});
    const tz = -L * 0.5, fh = r * 2.4; const fin = box(0.12, fh, 1.0, p.tail, 0, yc + r + fh / 2 - 0.1, tz + 0.2, {parent: inner, r: 0.03}); fin.rotation.x = -0.35;
    box(p.span * 0.3, 0.08, 0.7, p.col, 0, yc + r * 0.3, tz + 0.25, {parent: inner, r: 0.02});
    const wy = yc - r * 0.55, half = p.span / 2, c0 = 1.6, c1 = 0.55, sw = 1.3;
    const wg = new THREE.Shape(); wg.moveTo(-half, -sw + c1 / 2); wg.lineTo(0, c0 / 2); wg.lineTo(half, -sw + c1 / 2); wg.lineTo(half, -sw - c1 / 2); wg.lineTo(0, -c0 / 2); wg.lineTo(-half, -sw - c1 / 2); wg.closePath();
    const wgeo = new THREE.ExtrudeGeometry(wg, {depth: 0.12, bevelEnabled: false}); wgeo.rotateX(Math.PI / 2); add(wgeo, p.col, 0, wy + 0.06, 0.2, {parent: inner});
    for (const u of [0.45, 0.75, -0.45, -0.75]) { const x = u * half * 0.85, z = 0.2 + 0.55 - Math.abs(x / half) * sw; cyl(0.18, 0.2, 0.9, 'silver', x, wy - 0.25, z, {parent: inner, rot: [Math.PI / 2, 0, 0], seg: 10}); add(new THREE.CircleGeometry(0.16, 10), 'dark', x, wy - 0.25, z + 0.46, {parent: inner, cast: false}); }
    return g; };
  const a380 = mkPlane({span: 7.98, len: 7.27, r: 0.42, col: 'white', stripe: 'blue', tail: 'blue', deck2: true});
  const b747 = mkPlane({span: 6.44, len: 7.07, r: 0.38, col: 'white', stripe: 'blue', tail: 'blue', hump: true});
  const g747 = mkPlane({span: 6.44, len: 7.07, r: 0.38, col: 'primer', stripe: 'primer', tail: 'primer', hump: true}); g747.position.set(EX + 30, 0.045, -6); g747.rotation.y = -0.5;
  a380.position.y = b747.position.y = 0.045;

  // ── деревья, поля, облака
  { const r = rnd(9); const free = (x, z) => !(Math.abs(x - MX) < 8 && z > -75) && !(x > -142 && x < 98 && z > -72 && z < 12) && !(x > -26 && x < 6 && z > -153);
    for (let i = 0, n = 0; i < 900 && n < 110; i++) { const x = lerp(-185, 150, r()), z = lerp(-205, 10, r()); if (!free(x, z)) continue; const y = S(x, z) - 0.05;
      n % 3 ? tree(x, y, z, 1.0 + r() * 0.6, 0.8 + r() * 0.4, n + 300) : fir(x, y, z, 1.0 + r() * 0.5, false); n++; }
    for (let i = 0; i < 8; i++) { const x = -175 + i * 42, z = -195; grid('field', x - 16, x + 16, z - 8, z + 8, (xx, zz) => S(xx, zz) + 0.3, 4); } }
  const clouds = [cloud(sky, -140, 70, -230, 6, 51), cloud(sky, -60, 80, -250, 7, 52), cloud(sky, 20, 74, -220, 6, 53), cloud(sky, 100, 84, -250, 7, 54), cloud(sky, 170, 76, -230, 6, 55)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    // 5
    const g5 = sm(q.g5 ?? 0); gate5.forEach((m, i) => { m.position.x = MX + (i ? 1 : -1) * (2.8 + 6.0 * g5); });
    const s5 = q.s5 ?? 0, zS = lerp(-44, 6, s5 < 0.5 ? 2 * s5 * s5 : 1 - 2 * (1 - s5) * (1 - s5)); ship.position.set(MX, -0.9 + 0.03 * Math.sin(t * 0.8), zS);
    tugs.forEach((g, i) => { const s = g.userData.s, tz = zS + 15 + 5 + (i ? 1.5 : 0); g.position.set(MX + s * 2.2, -0.05 * 0 + 0.0 + 0.02 * Math.sin(t * 1.3 + i), tz); g.visible = zS > -32;
      const a = new THREE.Vector3(MX + s * 1.2, 0.6, zS + 15), b = new THREE.Vector3(g.position.x, -0.2, tz - 1.0); const m = ropes[i]; m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.scale.z = a.distanceTo(b); m.visible = g.visible; });
    // 4
    const c4 = sm(q.c4 ?? 0); cap4.material.opacity = 1 - 0.92 * c4; cap4.material.depthWrite = c4 < 0.5; cap4.visible = c4 < 0.999; cap4.castShadow = c4 < 0.5;
    capRibs.forEach((m) => { m.material.opacity = 1 - c4; m.visible = c4 < 0.98; });
    const p4 = q.p4 ?? 0; palms.forEach((g, i) => { const u = sm((p4 * 1.6 - i / palms.length * 0.6)); g.scale.setScalar(Math.max(0.001, u)); g.visible = u > 0.01; g.rotation.y = 0.05 * Math.sin(t * 0.7 + i); });
    umb.forEach((g, i) => { const u = sm(p4 * 1.4 - i * 0.05); g.scale.setScalar(Math.max(0.001, u)); g.visible = u > 0.01; });
    const b4 = sm(q.bal4 ?? 0); bal.position.set(AX + 3, 2.8 + 4.6 * b4 + 0.1 * Math.sin(t), -30); bal.visible = b4 > 0.01; bal.scale.setScalar(Math.max(0.01, Math.min(1, b4 * 4)));
    // 3
    const d3 = sm(q.d3 ?? 0); door3.forEach((m, i) => { m.position.x = LX + (i ? 1 : -1) * (2.6 + 5.4 * d3); });
    const a3 = q.a3 ?? 0, za = lerp(-24.6, 3, a3 < 0.5 ? 2 * a3 * a3 : 1 - 2 * (1 - a3) * (1 - a3)); a380.position.set(LX, 0.045, za);
    // 2
    const t2 = sm(q.t2 ?? 0); tapeM.scale.z = Math.max(0.001, 131 * t2); tapeM.position.z = FZ - 131 * t2 / 2; tapeM.visible = t2 > 0.005; tapeCaps[0].visible = t2 > 0.005; tapeCaps[1].visible = t2 > 0.97;
    // 1
    const d1 = sm(q.d1 ?? 0); doors1[2].position.x = EX - 40 + 1.3 + doorW / 2 + 2 * ((80 - 1.3) / 6) - (doorW + 1.3) * d1 * 0.98; doors1[2].position.z = FZ + 0.32 + 0.5 * sm(d1 * 5);
    const a1 = q.a1 ?? 0, zb = lerp(-24.6, 3, a1 < 0.5 ? 2 * a1 * a1 : 1 - 2 * (1 - a1) * (1 - a1)); b747.position.set(EX - 40 + 1.3 + doorW / 2 + 2 * ((80 - 1.3) / 6), 0.045, zb);
    const z1 = sm(q.dz1 ?? 0); dz.forEach((m, i) => { m.scale[i < 2 ? 'x' : 'z'] = Math.max(0.001, z1); m.visible = z1 > 0.005; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
