// @ts-nocheck
// Мир «Эскалатор» (01.12): Шанхай, Луцзяцзуй. Эскалатор с площади на пешеходный мост (подъём 5 м, 30°), срез z=0 по ближнему борту.
// Ступени — тележки на замкнутой цепи: ведущее колесо (жёлтое) на оси цепи, заднее (синее) — на своём рельсе.
// Наверху ступени огибают звёздочку и едут обратно вверх ногами. Позади — второй эскалатор (вниз), мост на колоннах,
// площадь, дорога, «Восточная жемчужина» и небоскрёбы. 1 ед. = 1 м.
import * as THREE from 'three';
import {makeKit, cutFace, rnd, sm, lerp, hash3} from '../kit';

export const NEAR = 0.3;
const H = 5, TANA = Math.tan(Math.PI / 6), W = 1.6, B = H / TANA; // подъём, уклон, переход, длина наклона
const XS = -2.6, XE = 12.9, XCL = -1.4, XCU = B + W + 1.2, D = 0.9, PITCH0 = 0.4, AX = 0.12; // развороты, гребёнки, зазор ветвей, шаг, ось ниже настила
const TR = [-0.31, -0.09]; // заднее колесо в системе ступени
const slope = (x) => TANA * sm(x / W) * (1 - sm((x - B) / W));
// высота оси цепи на верхней ветви (численный интеграл уклона)
const YT = (() => { const a = [], dx = 0.01; let y = -0.03 - AX; for (let x = XS - 1; x <= XE + 1 + 1e-9; x += dx) { a.push(y); y += slope(x + dx / 2) * dx; } return (x) => { const i = (x - XS + 1) / dx, k = Math.max(0, Math.min(a.length - 2, Math.floor(i))); return lerp(a[k], a[k + 1], i - k); }; })();
const TOPY = (x) => YT(x) + AX; // верх настила ступени

// замкнутая петля цепи: верхняя ветвь → звёздочка → обратная ветвь (ниже на D) → натяжная звёздочка
const LOOP = (() => {
  const P = [], R = D / 2;
  for (let x = XS; x < XE; x += 0.02) P.push([x, YT(x)]);
  for (let k = 0; k <= 60; k++) { const a = Math.PI / 2 - Math.PI * k / 60; P.push([XE + R * Math.cos(a), YT(XE) - R + R * Math.sin(a)]); }
  for (let x = XE - 0.02; x > XS; x -= 0.02) P.push([x, YT(x) - D]);
  for (let k = 0; k <= 60; k++) { const a = -Math.PI / 2 - Math.PI * k / 60; P.push([XS + R * Math.cos(a), YT(XS) - R + R * Math.sin(a)]); }
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return {P, S, L: S[S.length - 1]};
})();
const N = Math.round(LOOP.L / PITCH0), PITCH = LOOP.L / N;
// точка петли по длине s: позиция и наклон ступени (0 — настилом вверх, π — вверх ногами)
const at = (s) => {
  const {P, S, L} = LOOP; s = ((s % L) + L) % L;
  let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  const u = (s - S[lo]) / Math.max(1e-9, S[hi] - S[lo]), x = lerp(P[lo][0], P[hi][0], u), y = lerp(P[lo][1], P[hi][1], u);
  const tx = P[hi][0] - P[lo][0], ty = P[hi][1] - P[lo][1];
  const phi = Math.atan2(ty, tx) - Math.atan(slope(Math.min(XE, Math.max(XS, x))));
  return [x, y, phi];
};
const V = 0.5; // м/с
export const T = {
  step: [5.0, TOPY(5.0) - 0.05, -0.05], wheelA: [5.0, YT(5.0), 0.01], wheelB: [4.72, YT(4.72) - 0.09, -0.04], comb: [XCU, H + 0.05, -0.3], sprocket: [XE + 0.25, YT(XE) - 0.2, 0.02],
  ret: [6.4, YT(6.4) - D + 0.05, -0.05], ret2: [9.2, YT(9.2) - D + 0.05, -0.05], motor: [XE - 0.5, H - 2.0 + 0.45, -0.25], rail: [6.6, YT(6.6) - 0.07, 0.02], railB: [6.0, YT(6.0) + 0.0, -0.04], hand: [7.5, TOPY(7.5) + 0.97, -1.1],
  pearl: [-70, 120, -420], floor: [XCU - 0.6, H - 0.02, -0.4], stairs: [4.0, TOPY(4.0), -0.3],
};
export const CAMS = {
  hook: {pos: [5.6, 2.2, 4.2], look: [6.6, 2.6, -0.5], fov: 40},
  wide: {pos: [4.5, 3.0, 40], look: [5.0, 5.2, -20], fov: 40},
  side: {pos: [5.0, 3.2, 9.5], look: [5.5, 2.6, -0.5], fov: 40},
  step: {pos: [4.9, 3.2, 2.2], look: [4.85, 2.55, -0.3], fov: 40},
  climb: {pos: [3.0, 3.6, 4.4], look: [5.0, 2.7, -0.5], fov: 40},
  top: {pos: [10.4, 5.7, 3.6], look: [11.0, 4.75, -0.5], fov: 40},
  turn: {pos: [12.2, 4.7, 2.9], look: [12.5, 4.25, -0.3], fov: 40},
  under: {pos: [9.3, 3.0, 2.9], look: [10.5, 3.85, -0.5], fov: 40},
  motor: {pos: [12.0, 5.0, 3.9], look: [12.6, 4.6, -0.6], fov: 40},
  feet: {pos: [2.6, 7.6, 2.4], look: [5.6, 3.0, -0.6], fov: 40},
  final: {pos: [-2, 3.0, 38], look: [4, 5.5, -20], fov: 40},
  cover: {pos: [6.0, 2.2, 4.6], look: [7.5, 3.1, -0.5], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {pave: '#d9cbb3', pave2: '#cbbca3', asph: '#6a6d76', steel: '#8d96a0', steelD: '#4b525c', skin: '#cfd5da', skinCut: '#eef1f3', tread: '#6f7782', treadY: '#f2c230',
    wheelA: '#f0b429', wheelB: '#3f86d8', railA: '#d99a1e', railB: '#2f6fc0', hand: '#25272c', glassB: '#a9cbe0', conc: '#cdc6ba', concCut: '#a59d90', motor: '#4f7fa8', pearl: '#c4546a', pier: '#ddd6cb',
    towerA: '#8fb0cc', towerB: '#b9c6d2', towerC: '#d8cdb8', band: '#5d7590', foot: '#e8743a', soil: '#8f6d52', clay: '#cf8d5e', sand: '#e9cf98', gravel: '#b4afa4', red: '#c8483a', yellowCar: '#e8b832', blue: '#3f6f9a', dark: '#3a3e48'});
  const {add, box, cyl, blob, tree, cloud} = K;

  // ── земля в разрезе (яма под нижний разворот)
  const LAYERS = ['pave', 'gravel', 'sand', 'soil', 'clay'];
  const BL = [() => 0.0, () => -0.25, (x) => -0.7 + 0.03 * Math.sin(x * 1.3), (x) => -1.4 + 0.05 * Math.sin(x * 0.7 + 1), (x) => -2.6 + 0.1 * Math.sin(x * 0.4 + 2), () => -30];
  cutFace(K, LAYERS, (k, x) => BL[k](x), -120, 140, [{x0: -3.7, x1: 3.3, y0: -1.85, y1: 0.01}], 0, 0.5);
  // площадь: плиты вокруг проёма
  const plane = (x0, x1, z0, z1, y, role, o = {}) => { const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1); g.rotateX(-Math.PI / 2); return add(g, role, (x0 + x1) / 2, y, (z0 + z1) / 2, {cast: false, ...o}); };
  plane(-120, -3.7, 0, -1.12, 0, 'pave'); plane(3.3, 140, 0, -1.12, 0, 'pave'); plane(-120, 140, -1.12, -12, 0, 'pave');
  for (let x = -40; x < 60; x += 3) box(0.04, 0.012, 10.8, 'pave2', x, 0.006, -6.6, {r: 0.003, cast: false}); // швы плитки
  plane(-300, 300, -12, -20, 0.01, 'asph'); plane(-300, 300, -20, -40, 0, 'pave2'); plane(-400, 400, -40, -560, -0.02, 'pave2');
  for (let x = -60; x < 80; x += 6) box(2.2, 0.01, 0.14, 'white', x, 0.02, -16, {cast: false});
  // яма: бетонные стенки и дно
  box(7.0, 0.15, 1.2, 'conc', -0.2, -1.92, -0.6, {r: 0.01, cast: false}); box(0.15, 1.85, 1.2, 'conc', -3.77, -0.93, -0.6, {r: 0.01, cast: false});
  box(7.0, 1.85, 0.1, 'conc', -0.2, -0.93, -1.2, {r: 0.01, cast: false});
  { const m = K.M('concCut'); const g = new THREE.PlaneGeometry(7.15, 0.15); const me = new THREE.Mesh(g, m); me.position.set(-0.2, -1.92, 0.002); scene.add(me); }

  // ── мост (настил на колоннах), машинное отделение под верхней площадкой
  const DX0 = XCU, DT = 2.0;
  box(60, DT, 7.0, 'conc', DX0 + 30 + 2.4, H - DT / 2, -3.5, {r: 0.05}); // за машинным отделением (x ≥ XCU+2.4)
  box(2.4, DT, 5.9, 'conc', DX0 + 1.2, H - DT / 2, -4.05, {r: 0.05}); // рядом с проёмом
  box(2.4, 0.15, 1.1, 'conc', DX0 + 1.2, H - DT + 0.02, -0.55, {r: 0.02, cast: false}); // дно машинного отделения
  { const m = K.M('concCut'); for (const [x0, x1, y0, y1] of [[DX0 + 2.4, DX0 + 62.4, H - DT, H], [DX0, DX0 + 2.4, H - DT - 0.03, H - DT + 0.095]]) { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0); const me = new THREE.Mesh(g, m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.003); scene.add(me); } }
  box(60, 0.08, 5.88, 'pave', DX0 + 30, H + 0.04, -4.06, {r: 0.01, cast: false}); box(57.5, 0.08, 1.1, 'pave', DX0 + 2.45 + 28.75, H + 0.04, -0.55, {r: 0.01, cast: false}); // покрытие моста
  for (const x of [DX0 + 6, DX0 + 16, DX0 + 26, DX0 + 36]) cyl(0.45, 0.5, H - DT, 'pier', x, (H - DT) / 2, -3.5, {seg: 14});
  // стеклянный парапет моста (дальний край)
  const glassM = new THREE.MeshStandardMaterial({color: '#a9cbe0', transparent: true, opacity: 0.28, roughness: 0.15, depthWrite: false});
  { const g = new THREE.BoxGeometry(60, 1.1, 0.03); const m = new THREE.Mesh(g, glassM); m.position.set(DX0 + 30, H + 0.63, -6.95); m.renderOrder = 5; scene.add(m); box(60, 0.07, 0.09, 'steel', DX0 + 30, H + 1.2, -6.95, {r: 0.02, cast: false}); }

  // ── эскалатор: петля ступеней
  const stepGeo = (() => { const s = new THREE.Shape(); s.moveTo(0.02, AX - 0.04); s.lineTo(-0.37, AX - 0.04); s.lineTo(-0.37, -0.14); s.lineTo(0.02, AX - 0.04); return s; })();
  const sideG = new THREE.ExtrudeGeometry(stepGeo, {depth: 0.02, bevelEnabled: false});
  const M = K.M; const treadM = M('tread'), yM = M('treadY'), sideM = M('steelD'), wA = M('wheelA'), wB = M('wheelB'), footM = M('foot');
  const treadG = K.rbox(0.35, 0.04, 0.98, 0.006), edgeG = K.rbox(0.05, 0.04, 0.98, 0.006), riserG = K.rbox(0.03, AX + 0.14 - 0.04, 0.98, 0.006);
  const wheelG = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14); wheelG.rotateX(Math.PI / 2);
  const footG = (() => { const g = new THREE.CylinderGeometry(0.05, 0.045, 0.012, 10); g.scale(1.9, 1, 1); return g; })();
  const mesh = (g, m, parent, x, y, z) => { const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; };
  const steps = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(); scene.add(g);
    mesh(treadG, treadM, g, -0.205, AX - 0.02, -0.51); mesh(edgeG, yM, g, -0.005, AX - 0.02, -0.51);
    mesh(riserG, treadM, g, -0.355, (AX - 0.04 - 0.14) / 2, -0.51);
    mesh(sideG, sideM, g, 0, 0, -0.1); mesh(sideG, sideM, g, 0, 0, -0.94);
    mesh(wheelG, wA, g, 0, 0, 0.0); mesh(wheelG, wB, g, TR[0], TR[1], -0.045);
    mesh(wheelG, wA, g, 0, 0, -1.02); mesh(wheelG, wB, g, TR[0], TR[1], -0.975);
    // следы ботинок: справа (ближе к нам) и слева
    const fR = new THREE.Group(), fL = new THREE.Group(); g.add(fR, fL);
    for (const [grp, z] of [[fR, -0.28], [fL, -0.74]]) for (const dz of [-0.07, 0.07]) mesh(footG, footM, grp, -0.17, AX + 0.007, z + dz);
    g.userData = {fR, fL, h: hash3(i, 3, 7)};
    steps.push(g);
  }
  // рельсы: жёлтый — под осью цепи, синий — под задними колёсами (верхняя и обратная ветви)
  const railLine = (pts, role, z, r = 0.016) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, z))); return add(new THREE.TubeGeometry(c, Math.max(40, pts.length), r, 5), role, 0, 0, 0, {cast: false}); };
  const run = (x0, x1, f) => { const P = []; for (let x = x0; x <= x1 + 1e-6; x += 0.1) P.push(f(x)); return P; };
  const RA0 = 0.05 + 0.017, RA = (x) => RA0 * Math.hypot(1, slope(x)), rails = [];
  rails.push(railLine(run(XS, XE, (x) => [x, YT(x) - RA(x)]), 'railA', 0.0));
  rails.push(railLine(run(XS, XE, (x) => [x, YT(x) + RA(x) - D]), 'railA', 0.0));
  rails.push(railLine(run(XS + 0.4, XE - 0.4, (x) => [x + TR[0], YT(x) + TR[1] - RA(x)]), 'railB', -0.045));
  rails.push(railLine(run(XS + 0.4, XE - 0.4, (x) => [x - TR[0], YT(x) - D - TR[1] + RA(x)]), 'railB', -0.045));
  // звёздочки: ведущая (вверху) и натяжная (внизу)
  const sprock = (x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0.06); scene.add(g);
    const r = D / 2 - 0.06; add(new THREE.TorusGeometry(r, 0.025, 6, 32), 'steel', 0, 0, 0, {parent: g, cast: false});
    add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), 'steelD', 0, 0, 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false});
    for (let k = 0; k < 3; k++) box(r * 2, 0.035, 0.03, 'steelD', 0, 0, 0, {parent: g, rot: [0, 0, k * Math.PI / 3], r: 0.008, cast: false});
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; box(0.06, 0.05, 0.04, 'steel', Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0, {parent: g, rot: [0, 0, a], r: 0.008, cast: false}); }
    return g; };
  const spU = sprock(XE, YT(XE) - D / 2), spL = sprock(XS, YT(XS) - D / 2);
  // мотор с цепной передачей к звёздочке
  const MX = XE - 0.55, MY = H - DT + 0.35, CU = YT(XE) - D / 2;
  box(0.62, 0.42, 0.55, 'motor', MX, MY, -0.5, {r: 0.05}); cyl(0.2, 0.2, 0.62, 'motor', MX + 0.05, MY + 0.03, -0.5, {rot: [Math.PI / 2, 0, 0], seg: 14});
  const spM = new THREE.Group(); spM.position.set(MX + 0.05, MY + 0.03, 0.0); scene.add(spM); add(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 14), 'steelD', 0, 0, 0, {parent: spM, rot: [Math.PI / 2, 0, 0]});
  for (let k = 0; k < 4; k++) box(0.2, 0.025, 0.05, 'steel', 0, 0, 0.01, {parent: spM, rot: [0, 0, k * Math.PI / 4], r: 0.006, cast: false});
  cyl(0.06, 0.06, 0.62, 'steelD', MX + 0.05, MY + 0.03, -0.28, {rot: [Math.PI / 2, 0, 0], seg: 10, cast: false});
  // приводная цепь: две ветви от звёздочки мотора к ступице ведущей звёздочки
  for (const sg of [-1, 1]) railLine([[MX + 0.05 + sg * 0.11, MY + 0.03], [XE + sg * 0.09, CU]], 'hand', 0.09, 0.014);
  // гребёнки и площадки
  const comb = (x, y, sgn) => { box(0.5, 0.05, 1.0, 'steel', x - sgn * 0.25 + sgn * 0.0, y + 0.025, -0.51, {r: 0.01}); for (let k = 0; k < 14; k++) box(0.12, 0.02, 0.025, 'treadY', x + sgn * 0.04 - sgn * 0.0, y + 0.012, -0.05 - k * 0.07, {r: 0.005, cast: false}); };
  box(XCL - (-3.75), 0.05, 1.08, 'steel', (XCL - 3.75) / 2, 0.025, -0.56, {r: 0.01}); comb(XCL, 0.0, 1);
  box(2.45, 0.05, 1.08, 'steel', XCU + 1.22, H + 0.025, -0.56, {r: 0.01}); comb(XCU, H, -1);
  // борт: дальняя стенка с фермой, днище, кромки среза
  const ribbon = (f0, f1, x0, x1, z, role, o = {}) => { const pos = [], idx = []; let n = 0; for (let x = x0; x <= x1 + 1e-6; x += 0.1, n++) { pos.push(x, f0(x), z, x, f1(x), z); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false, mat: {side: THREE.DoubleSide}, ...o}); };
  const TOPE = (x) => TOPY(Math.min(XCU, Math.max(XCL, x))) + 0.12, BOT = (x) => YT(x) - D - 0.42, XB1 = DX0 - 0.05;
  const X0e = XS - 0.75, X1e = XE + 0.75;
  ribbon(BOT, TOPE, X0e, X1e, -1.09, 'skin');
  for (let x = X0e + 0.6; x < X1e - 0.3; x += 1.1) { const y0 = BOT(x) + 0.05, y1 = TOPE(x) - 0.06; box(0.07, y1 - y0, 0.06, 'steelD', x, (y0 + y1) / 2, -1.04, {r: 0.01, cast: false});
    const x2 = x + 1.1, yb = TOPE(x2) - 0.06, dl = Math.hypot(1.1, yb - y0); if (x2 < X1e - 0.3) { const m = box(0.05, dl, 0.05, 'steelD', (x + x2) / 2, (y0 + yb) / 2, -1.035, {r: 0.01, cast: false}); m.rotation.z = Math.atan2(1.1, yb - y0) * -1; } }
  { const pos = [], idx = []; let n = 0; for (let x = X0e; x <= XB1 + 1e-6; x += 0.1, n++) { const y = BOT(x); pos.push(x, y, 0.06, x, y, -1.12); if (n) idx.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, 'skin', 0, 0, 0, {cast: true, mat: {side: THREE.DoubleSide}}); }
  ribbon((x) => BOT(x) - 0.06, (x) => BOT(x) + 0.04, -0.2, XB1, 0.065, 'skinCut'); // кромка среза снизу
  // ближняя обшивка (снимается: skin 1 → 0)
  const nearM = new THREE.MeshStandardMaterial({color: '#cfd5da', flatShading: true, roughness: 0.6, transparent: true, opacity: 1, side: THREE.DoubleSide, depthWrite: true});
  const nearG = new THREE.Group(); scene.add(nearG);
  { const pos = [], idx = []; let n = 0; for (let x = XCL; x <= XB1 + 1e-6; x += 0.1, n++) { pos.push(x, Math.max(0.03, BOT(x) + 0.04), 0.2, x, TOPE(x), 0.2); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, nearM); m.renderOrder = 8; nearG.add(m);
    const lineM = K.M('steelD'); for (let x = 1.6; x < XB1 - 0.5; x += 1.6) { const y0 = Math.max(0.03, BOT(x) + 0.04), gg = new THREE.BoxGeometry(0.03, TOPE(x) - y0 - 0.04, 0.03); const mm = new THREE.Mesh(gg, lineM); mm.position.set(x, (TOPE(x) + y0) / 2, 0.215); nearG.add(mm); mm.userData.fade = 1; } }
  // балюстрада: стекло и поручень (дальний борт)
  { const pos = [], idx = []; let n = 0; for (let x = XCL - 0.6; x <= XCU + 0.6 + 1e-6; x += 0.1, n++) { const y = TOPY(Math.min(XCU, Math.max(XCL, x))); pos.push(x, y + 0.12, -1.11, x, y + 0.92, -1.11); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#a9cbe0', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, roughness: 0.15})); m.renderOrder = 5; scene.add(m); }
  { const yh = (x) => TOPY(Math.min(XCU, Math.max(XCL, x))) + 0.97, R = 0.42, P2 = [];
    for (let k = 0; k <= 16; k++) { const a = -Math.PI / 2 - Math.PI * k / 16; P2.push([XCL - 0.6 + 0.9 * R * Math.cos(a), yh(XCL) - R + R * Math.sin(a)]); }
    for (let x = XCL - 0.5; x <= XCU + 0.5 + 1e-6; x += 0.1) P2.push([x, yh(x)]);
    for (let k = 0; k <= 16; k++) { const a = Math.PI / 2 - Math.PI * k / 16; P2.push([XCU + 0.6 + 0.9 * R * Math.cos(a), yh(XCU) - R + R * Math.sin(a)]); }
    const c = new THREE.CatmullRomCurve3(P2.map(([x, y]) => new THREE.Vector3(x, y, -1.11))); add(new THREE.TubeGeometry(c, 260, 0.045, 6), 'hand', 0, 0, 0);
    box(0.5, 0.95, 0.12, 'steel', XCL - 0.85, 0.47, -1.11, {r: 0.04}); box(0.5, 0.95, 0.12, 'steel', XCU + 0.85, H + 0.47, -1.11, {r: 0.04}); }

  // ── второй эскалатор (вниз), за первым: закрытый корпус, ступени только сверху
  const Z2 = -2.25;
  { const g = new THREE.Group(); scene.add(g); g.position.z = Z2 + 0.55;
    const pos = [], idx = []; let n = 0; for (let x = XCL - 0.2; x <= XCU + 0.2 + 1e-6; x += 0.1, n++) { pos.push(x, BOT(x), 0, x, TOPE(x), 0); if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); add(gg, 'skin', 0, 0, 0.0, {parent: g, mat: {side: THREE.DoubleSide}}); add(gg.clone(), 'skin', 0, 0, -1.2, {parent: g, mat: {side: THREE.DoubleSide}}); }
  const steps2 = []; { const g = new THREE.BoxGeometry(0.4, 0.26, 1.0); g.translate(0, -0.13, 0); for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(g, treadM); m.castShadow = true; scene.add(m); steps2.push(m); } }
  { const yh = (x) => TOPY(Math.min(XCU, Math.max(XCL, x))) + 0.97, P = []; for (let x = XCL - 0.6; x <= XCU + 0.6; x += 0.2) P.push(new THREE.Vector3(x, yh(x), Z2 + 0.55)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 160, 0.045, 6), 'hand', 0, 0, 0);
    const P2 = P.map((v) => new THREE.Vector3(v.x, v.y, Z2 - 0.65)); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P2), 160, 0.045, 6), 'hand', 0, 0, 0); }
  box(XCL + 3.75, 0.06, 1.25, 'steel', (XCL - 3.75) / 2, 0.0, Z2, {r: 0.01, cast: false});

  // ── площадь: деревья в кадках, фонари, скамьи; дорога с машинами
  for (const [x, z, h] of [[-9, -4, 5], [-17, -6, 6], [20, -9, 5.5], [30, -9, 6], [42, -9, 5], [-26, -5, 5.5], [-6, -9, 4.5]]) { box(1.4, 0.5, 1.4, 'conc', x, 0.25, z, {r: 0.06}); tree(x, 0.45, z, h * 0.55, h * 0.3, 40 + x); }
  for (const x of [-12, -4, 8, 18]) { cyl(0.06, 0.08, 4.2, 'steelD', x, 2.1, -1.8, {seg: 6}); box(0.5, 0.12, 0.24, 'steelD', x + 0.2, 4.2, -1.8, {r: 0.04}); box(0.3, 0.05, 0.18, 'lamp', x + 0.3, 4.13, -1.8, {r: 0.02, cast: false, mat: {emissive: 1, ei: 0.8}}); }
  const cars = []; for (let i = 0; i < 8; i++) { const c = new THREE.Group(); scene.add(c); const col = ['red', 'white', 'blue', 'yellowCar', 'dark'][i % 5];
    box(4.4, 0.75, 1.8, col, 0, 0.62, 0, {parent: c, r: 0.2}); box(2.4, 0.6, 1.66, 'glassDark', -0.2, 1.25, 0, {parent: c, r: 0.18});
    for (const wx of [-1.4, 1.4]) for (const wz of [-0.85, 0.85]) cyl(0.34, 0.34, 0.2, 'tyre', wx, 0.34, wz, {parent: c, rot: [Math.PI / 2, 0, 0], seg: 12});
    c.userData = {lane: i % 2, off: i * 37.5}; cars.push(c); }

  // ── Луцзяцзуй: «Восточная жемчужина», Шанхайская башня, «открывалка», Цзинь Мао и кварталы
  const sph = (r, role, y, g) => add(new THREE.SphereGeometry(r, 16, 12), role, 0, y, 0, {parent: g, cast: false});
  { const g = new THREE.Group(); g.position.set(-70, 0, -420); g.scale.setScalar(0.55); scene.add(g); const Hh = 468;
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3, m = cyl(5, 7, 120, 'pier', Math.cos(a) * 34, 52, Math.sin(a) * 34, {parent: g, seg: 8, cast: false}); m.rotation.z = -Math.cos(a) * 0.45; m.rotation.x = Math.sin(a) * 0.45; }
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 1.05; cyl(5, 5, Hh * 0.6, 'pier', Math.cos(a) * 11, Hh * 0.3, Math.sin(a) * 11, {parent: g, seg: 8, cast: false}); }
    sph(50, 'pearl', 112, g); for (const y of [0.36, 0.42, 0.48]) sph(12, 'pearl', Hh * y, g); sph(30, 'pearl', 0.6 * Hh, g);
    cyl(5, 7, 58, 'pier', 0, 0.71 * Hh, 0, {parent: g, seg: 8, cast: false}); sph(11, 'pearl', 0.78 * Hh, g); cyl(1.2, 3.5, 95, 'pier', 0, 0.9 * Hh, 0, {parent: g, seg: 6, cast: false}); }
  const bands = (x, z, w, d, h, role, n = 0) => { box(w, h, d, role, x, h / 2, z, {r: 0.6, cast: false}); for (let y = 8; y < h - 4; y += 9) box(w + 0.6, 1.0, d + 0.6, 'band', x, y, z, {r: 0.2, cast: false}); };
  { // Шанхайская башня: скрученные ярусы
    const g = new THREE.Group(); g.position.set(70, 0, -500); g.scale.setScalar(0.55); scene.add(g);
    for (let k = 0; k < 9; k++) { const r0 = lerp(36, 20, k / 9), r1 = lerp(36, 20, (k + 1) / 9), hh = 632 * 0.92 / 9; const m = add(new THREE.CylinderGeometry(r1, r0, hh, 9), 'towerA', 0, k * hh + hh / 2, 0, {parent: g, cast: false}); m.rotation.y = k * 0.13; add(new THREE.CylinderGeometry(r1 + 1, r1 + 1, 2.5, 9), 'band', 0, (k + 1) * hh, 0, {parent: g, cast: false, rot: [0, k * 0.13, 0]}); }
    add(new THREE.CylinderGeometry(8, 18, 50, 9), 'towerA', 0, 632 * 0.92 + 25, 0, {parent: g, cast: false}); }
  { // Всемирный финансовый центр: «открывалка»
    const g = new THREE.Group(); g.position.set(118, 0, -470); g.scale.setScalar(0.55); scene.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-29, 0); sh.lineTo(29, 0); sh.lineTo(26, 380); sh.lineTo(4, 492); sh.lineTo(-4, 492); sh.lineTo(-26, 380); sh.lineTo(-29, 0);
    const hole = new THREE.Path(); hole.moveTo(-14, 446); hole.lineTo(14, 446); hole.lineTo(12, 478); hole.lineTo(-12, 478); hole.lineTo(-14, 446); sh.holes.push(hole);
    const ge = new THREE.ExtrudeGeometry(sh, {depth: 40, bevelEnabled: false}); ge.translate(0, 0, -20); add(ge, 'towerB', 0, 0, 0, {parent: g, cast: false});
    for (let y = 20; y < 440; y += 22) box(56 - y * 0.02, 2, 41, 'band', 0, y, 0, {parent: g, r: 0.5, cast: false}); }
  { // Цзинь Мао: ступенчатые ярусы-пагода
    const g = new THREE.Group(); g.position.set(10, 0, -470); g.scale.setScalar(0.55); scene.add(g); let y = 0;
    for (let k = 0; k < 12; k++) { const s = lerp(54, 20, k / 12), hh = 30 - k * 1.2; box(s, hh, s, 'towerC', 0, y + hh / 2, 0, {parent: g, r: 1, cast: false}); box(s + 3, 1.6, s + 3, 'band', 0, y + hh, 0, {parent: g, r: 0.4, cast: false}); y += hh; }
    cyl(1.5, 6, 60, 'towerC', 0, y + 30, 0, {parent: g, seg: 8, cast: false}); }
  { const r = rnd(17); let n = 0; for (let i = 0; i < 600 && n < 30; i++) { const x = lerp(-260, 300, r()), z = lerp(-160, -380, r()), w = 16 + r() * 14, d = 16 + r() * 14, h = 22 + r() * 55;
      if (x > -130 && x < -10) continue; if (Math.abs(x - 60) < 90 && z < -300) continue; bands(x, z, w, d, h, ['towerA', 'towerB', 'towerA', 'towerC'][n % 4]); n++; } }
  const clouds = [cloud(sky, -80, 160, -480, 14, 61), cloud(sky, 60, 190, -520, 18, 62), cloud(sky, 160, 150, -470, 12, 63)];

  // q: t — время ролика; skin 0..1 — ближняя обшивка на месте; mark — подсветка одной ступени (номер); hiA/hiB — подсветка колёс и рельсов;
  // feetR/feetL 0..1 — доля ступеней со следами справа/слева; spin — множитель скорости (по умолчанию 1)
  const mkM = new THREE.MeshStandardMaterial({color: '#e8743a', flatShading: true, roughness: 0.8});
  const cA = new THREE.Color('#f0b429'), cB = new THREE.Color('#3f86d8');
  const animate = (q) => {
    const t = q.t ?? 0, s0 = V * t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.6 + 0.1 * i); });
    // помеченная ступень: та, что в момент mkT (с ролика) стоит у x = mkX на верхней ветви
    let mk = q.mark ?? -1; if (q.mkX !== undefined) { let k = 0; while (k < LOOP.P.length - 1 && LOOP.P[k][0] < q.mkX) k++; mk = ((Math.round((LOOP.S[k] - V * (q.mkT ?? 0)) / PITCH) % N) + N) % N; }
    const fr = q.feetR ?? 0, fl = q.feetL ?? 0;
    steps.forEach((g, i) => { const [x, y, phi] = at(i * PITCH + s0); g.position.set(x, y, 0); g.rotation.z = phi;
      const up = Math.cos(phi) > 0.995; const h = g.userData.h; g.userData.fR.visible = up && h < fr; g.userData.fL.visible = up && hash3(i, 9, 1) < fl; });
    steps.forEach((g, i) => { const on = i === mk; for (const m of g.children) if (m.isMesh && (m.material === treadM || m.material === mkM)) m.material = on ? mkM : treadM; });
    const ha = q.hiA ?? 0, hb = q.hiB ?? 0;
    wA.emissive = cA; wA.emissiveIntensity = 0.7 * ha; wB.emissive = cB; wB.emissiveIntensity = 0.7 * hb;
    const ang = -s0 / (D / 2 - 0.05); spU.rotation.z = ang; spL.rotation.z = ang; spM.rotation.z = ang * 2.1;
    const sk = q.skin ?? 1; nearM.opacity = sk; nearG.visible = sk > 0.01; nearG.position.z = 1.2 * (1 - sk); nearM.depthWrite = sk > 0.98;
    // второй эскалатор: ступени едут вниз
    steps2.forEach((m, i) => { const xx = XCU + 0.2 - (((i * 0.4 + s0) % 14.4) + 14.4) % 14.4; m.position.set(xx, TOPY(Math.min(XCU, Math.max(XCL, xx))) - 0.03, Z2); m.visible = xx > XCL - 1.2 && xx < XCU + 1.0; });
    cars.forEach((c) => { const L = 360, x = ((c.userData.off + t * 9) % L + L) % L - 180; c.position.set(c.userData.lane ? -x : x, 0, c.userData.lane ? -18 : -14); c.rotation.y = c.userData.lane ? Math.PI : 0; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
