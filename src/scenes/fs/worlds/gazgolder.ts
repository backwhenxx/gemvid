// @ts-nocheck
// Мир «Газгольдер» (19.12, «Разберём!»). 1 ед. = 4 м. Структура — как neftbak.ts (постоянный разрез по z=0, передней половины нет).
// В центре мокрый газгольдер Ø 60 м: кирпичный бассейн с водой в земле, в нём два телескопических кольца (внутренний колокол
// с куполом + наружное кольцо), гидрозатвор «чаша и крюк» между ними, газ под колоколом, стояки ввода/вывода газа,
// чугунный каркас-направляющие (колонны, пояса, раскосы) и ролики на кольцах. Слева — газовый завод (корпус печей, труба
// с дымом, уголь), справа — город (ряды кирпичных домов, фонари), сзади — ещё четыре газгольдера (три в ряд + один):
// в финале колокола уходят, в трёх каркасах растут дома-«барабаны», в четвёртом — парк.
// q: t, H (подъём 0..1: 0–0.5 — внутренний колокол, 0.5–1 — наружное кольцо), gin, gout (бусины газа в трубах 0..1),
//    gas (тон газа под колоколом 0..1), edge (жёлтая подсветка нижнего края 0..1), cup (подсветка чаши 0..1),
//    press (стрелка веса 0..1), dim (размерная линия 0..1), bells (колокола сзади 0..1), flats (дома в каркасах 0..1),
//    park (парк 0..1), smk (дым завода 0..1)
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.5;
const cl = (v) => Math.min(1, Math.max(0, v));
export function S(x, z) {
  return 1.2 * sm((-z - 50) / 14) * (0.6 + 0.4 * Math.sin(x * 0.09)) + 0.03 * Math.sin(x * 0.7 + z * 0.5) * sm((-z - 14) / 4);
}
const BOT = -30;
const B = [() => 0, () => -0.25, (x) => -1.2 - 0.1 * Math.sin(x * 0.3), (x) => -3.6 + 0.25 * Math.sin(x * 0.17 + 1), (x) => -8.5 + 0.4 * Math.sin(x * 0.21 + 2), () => BOT];
const LAYERS = ['grass', 'soil', 'sand', 'clay', 'rock'];
const TR = 7.5, TW = 0.35, TY = 0.35, TB = -2.8, WY = 0.15;     // бассейн: радиус, стенка, верх, дно, вода
const r2 = 7.25, r1 = 6.9, LH = 3.0, B0 = -2.55, TRV = 2.6;      // кольца: радиусы, высота, низ в нижнем положении, ход
const DH = 0.9, RS = (r1 * r1 + DH * DH) / (2 * DH);             // купол
const GR = 8.1, GTOP = 7.6;                                       // каркас
const lift = (H) => { const u1 = cl(H * 2), u2 = cl(H * 2 - 1); const b2 = B0 + TRV * u2; return {b2, b1: B0 + TRV * u1 + TRV * u2}; };

export const T = {
  holder: [-3.5, 4.4, -2], bell: [2.5, 1.5, -6.2], water: [5.2, -1.8, 0.05], gas: [-2.4, 0.9, 0.05], edge: [r1 + 0.05, -0.15, 0.05],
  cup: [r1 + 0.15, 0.62, 0.05], grip: [r2 - 0.1, 1.0, 0.05], frame: [3.1, 5.0, -7.5], roller: [5.5, 2.15, -5.5], pipeIn: [-3, 0.5, -2.5],
  pipeOut: [12, 0.75, -3], works: [-24, 4.2, -12], city: [24, 3.2, -11.5], flats: [12.2, 5.6, -30], park: [20.6, 1.4, -34.3],
  weight: [0, 6.2, 0.3], tank: [-TR - 0.15, -1.4, 0.05],
};
export const CAMS = {
  wide: {pos: [8, 17, 25], look: [0, 1.5, -4], fov: 50},
  wide2: {pos: [-6, 19, 27], look: [-1, 1.2, -4], fov: 52},
  cut: {pos: [3.6, 2.0, 15], look: [3.6, 0.3, -2], fov: 46},
  gas: {pos: [-3.6, 1.4, 15], look: [-3.6, -0.3, -2], fov: 44},
  edge: {pos: [5.2, 0.9, 7.6], look: [6.6, -0.2, -0.6], fov: 40},
  cup: {pos: [5.6, 1.6, 6.4], look: [7.0, 0.6, -0.5], fov: 38},
  press: {pos: [4, 9.5, 24], look: [1, 3.6, -3], fov: 48},
  works: {pos: [-14, 7.5, 18], look: [-22, 3.2, -10], fov: 50},
  city: {pos: [10, 7.5, 21], look: [20, 2.5, -10], fov: 50},
  dusk: {pos: [2, 6.5, 26], look: [5, 2.4, -7], fov: 54},
  roller: {pos: [4, 9, 14], look: [6.5, 3, -4], fov: 40},
  empty: {pos: [-2, 6.5, 22], look: [0, 1, -4], fov: 50},
  reuse: {pos: [9, 21, -7], look: [14, 0.5, -32], fov: 50},
  choice: {pos: [3, 13, 31], look: [4, 2.2, -12], fov: 56},
  cover: {pos: [6, 7, 18.5], look: [1, 3.4, -3], fov: 44},
};
export const ORBITS = {
  hook: {c: [0, 3, -2], r: [22, 16.5], h: [7, 2.6], a: [-60, -22], fov: 44},
  mid: {c: [0, 2.6, -2], r: [16.5, 16.5], h: [3.2, 2.4], a: [32, -8], fov: 44},
  fin: {c: [0, 3, -2], r: [16.5, 22], h: [2.6, 7], a: [-22, -60], fov: 44},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#93bd66', brickT: '#9b5a44', brickC: '#7a4636', bell: '#74838a', bellC: '#4d5860', frame: '#46685a', water: '#3f86b8',
    lvl: '#f2c230', gasV: '#ead98a', gasB: '#e6c34e', coal: '#2c2a2b', rail: '#4d575f', soot: '#5e5550', roofD: '#4a4f57', glassW: '#9cc3dd',
    flatW: '#d9d3c4', path: '#c9b99a', tankW: '#cfc8b8', rubber: '#2d2e33', foam: '#c9463a'});
  const {add, box, cyl, pipe, fir, tree, cloud, blob, smoke, M} = K;
  const DS = {side: THREE.DoubleSide};
  const X0 = -60, X1 = 60, Z0 = -52;
  cutFace(K, LAYERS, (k, x) => B[k](x), X0, X1, [{x0: -TR - TW, x1: TR + TW, y0: TB - 0.32, y1: 0.6}]);
  // земля с круглой дырой под бассейн
  { const xs = [], zs = []; for (let x = X0; x <= X1 + 1e-6; x += 0.5) xs.push(x); for (let z = 0; z >= Z0 - 1e-6; z -= z > -10 ? 0.5 : 1.0) zs.push(z);
    const P = [], I = []; for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) P.push(xs[i], S(xs[i], zs[j]), zs[j]);
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (Math.hypot(cx, cz) < TR + TW + 0.4) continue;
      const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, M('grass')); m.receiveShadow = true; scene.add(m); }
  hills(K, 'hillMid', -51.5, -90, (x, z) => S(x, -52) - 0.3 + 6 * sm((-z - 52) / 26) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 0.8 * vnoise(x * 0.15, 0, z * 0.15), 3);
  hills(K, 'hillFar', -86, -170, (x, z) => 4 + 15 * sm((-z - 86) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 1.6 * vnoise(x * 0.08, 3, z * 0.08), 5);
  { const r = rnd(5); for (let n = 0; n < 24; n++) { let x = lerp(-34, 34, r()); if (Math.abs(x) < TR + 1) x += Math.sign(x || 1) * (TR + 1.5); const y = lerp(-3.3, -1.6, r()), rr = 0.12 + r() * 0.16; add(blob(rr, n * 3 + 1, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }

  const half = (r, h, role, x, y, z, seg = 40, o = {}) => cyl(r, r, h, role, x, y, z, Object.assign({open: true, ts: Math.PI / 2, tl: Math.PI, seg, mat: DS}, o));
  const halfDisc = (r, role, x, y, z, seg = 40, o = {}) => { const g = new THREE.CircleGeometry(r, seg, 0, Math.PI); g.rotateX(-Math.PI / 2); return add(g, role, x, y, z, Object.assign({cast: false, mat: DS}, o)); };
  const halfRingF = (ri, ro, role, x, y, z, o = {}) => add(new THREE.RingGeometry(ri, ro, 40, 1, 0, Math.PI).rotateX(-Math.PI / 2), role, x, y, z, Object.assign({cast: false, mat: DS}, o));
  const halfTor = (r, tube, role, x, y, z, o = {}) => add(new THREE.TorusGeometry(r, tube, 5, 40, Math.PI).rotateX(-Math.PI / 2), role, x, y, z, Object.assign({cast: false}, o));

  // ── бассейн: дно (плита), кирпичная стенка (задняя половина), срезы, венец
  box(2 * (TR + TW), 0.34, 0.05, 'concrete', 0, TB - 0.15, -0.025, {r: 0.005, cast: false});
  half(TR + TW, 0.3, 'concrete', 0, TB - 0.15, 0, 40, {open: false});
  halfDisc(TR, 'concrete', 0, TB + 0.05, 0, 40);
  half(TR, TY - TB, 'brickT', 0, (TY + TB) / 2, 0, 48);
  half(TR + TW, TY - TB, 'brickT', 0, (TY + TB) / 2, 0, 48);
  for (const s of [-1, 1]) box(TW, TY - TB, 0.06, 'brickC', s * (TR + TW / 2), (TY + TB) / 2, -0.03, {r: 0.005, cast: false});
  for (let i = 1; i < 9; i++) for (const s of [-1, 1]) box(TW + 0.01, 0.025, 0.065, 'soot', s * (TR + TW / 2), TB + i * (TY - TB) / 9, -0.03, {r: 0.002, cast: false});
  halfRingF(TR - 0.05, TR + TW + 0.9, 'concrete', 0, TY + 0.03, 0);
  half(TR + TW + 0.9, TY + 0.53, 'concrete', 0, (TY + 0.03 - 0.5) / 2, 0, 48);
  for (const s of [-1, 1]) box(0.95, TY + 0.03, 0.07, 'concrete', s * (TR + TW + 0.45), (TY + 0.03) / 2, -0.035, {r: 0.005, cast: false});

  // ── вода
  const wM = new THREE.MeshStandardMaterial({color: '#3f86b8', transparent: true, opacity: 0.55, roughness: 0.45, depthWrite: false, side: THREE.DoubleSide});
  const wH = WY - TB - 0.02;
  { const wb = new THREE.Mesh(new THREE.CylinderGeometry(TR - 0.03, TR - 0.03, wH, 40, 1, true, Math.PI / 2, Math.PI), wM); wb.position.y = TB + 0.02 + wH / 2; wb.renderOrder = 5; scene.add(wb);
    const wf = new THREE.Mesh(new THREE.PlaneGeometry(2 * (TR - 0.03), wH), wM); wf.position.set(0, TB + 0.02 + wH / 2, 0.025); wf.renderOrder = 5; scene.add(wf);
    const wtG = new THREE.CircleGeometry(TR - 0.03, 40, 0, Math.PI); wtG.rotateX(-Math.PI / 2);
    const wt = new THREE.Mesh(wtG, new THREE.MeshStandardMaterial({color: '#5aa0cf', transparent: true, opacity: 0.7, roughness: 0.45, metalness: 0, depthWrite: false, side: THREE.DoubleSide})); wt.position.y = WY; wt.renderOrder = 6; scene.add(wt); }

  // ── наружное кольцо (группа, origin — низ)
  const g2 = new THREE.Group(); scene.add(g2);
  half(r2, LH, 'bell', 0, LH / 2, 0, 48, {parent: g2});
  for (const s of [-1, 1]) box(0.07, LH, 0.06, 'bellC', s * r2, LH / 2, -0.03, {parent: g2, r: 0.005, cast: false});
  for (let i = 1; i < 4; i++) halfTor(r2 + 0.012, 0.014, 'bellC', 0, i * LH / 4, 0, {parent: g2});
  // крюк сверху: полка внутрь + юбка вниз
  halfRingF(r1 + 0.1, r2, 'bellC', 0, LH, 0, {parent: g2});
  half(r1 + 0.12, 0.3, 'bell', 0, LH - 0.15, 0, 48, {parent: g2});
  for (const s of [-1, 1]) { box(r2 - r1 - 0.08, 0.06, 0.06, 'bellC', s * (r1 + 0.1 + (r2 - r1 - 0.1) / 2), LH, -0.03, {parent: g2, r: 0.005, cast: false});
    box(0.05, 0.3, 0.06, 'bellC', s * (r1 + 0.12), LH - 0.15, -0.03, {parent: g2, r: 0.005, cast: false}); }
  // ролики наружного кольца (на вершине, к колоннам)
  const ANG = []; for (let k = 1; k < 8; k++) ANG.push(Math.PI * k / 8);
  for (const a of ANG) { const c = Math.cos(a), s = -Math.sin(a), L = GR - 0.22 - r2;
    const m = box(L, 0.1, 0.12, 'rail', c * (r2 + L / 2), LH - 0.18, s * (r2 + L / 2), {parent: g2, r: 0.01}); m.rotation.y = a;
    cyl(0.12, 0.12, 0.14, 'rubber', c * (GR - 0.32), LH - 0.18, s * (GR - 0.32), {parent: g2, seg: 10}); }

  // ── внутренний колокол (группа, origin — низ)
  const g1 = new THREE.Group(); scene.add(g1);
  half(r1, LH, 'bell', 0, LH / 2, 0, 48, {parent: g1});
  for (const s of [-1, 1]) box(0.07, LH, 0.06, 'bellC', s * r1, LH / 2, -0.03, {parent: g1, r: 0.005, cast: false});
  for (let i = 1; i < 4; i++) halfTor(r1 + 0.012, 0.014, 'bellC', 0, i * LH / 4, 0, {parent: g1});
  for (let k = 1; k < 12; k++) { const a = Math.PI * k / 12; box(0.1, LH - 0.1, 0.1, 'bellC', Math.cos(a) * (r1 - 0.08), LH / 2, -Math.sin(a) * (r1 - 0.08), {parent: g1, r: 0.01, cast: false, rot: [0, a, 0]});
    box(0.1, LH - 0.4, 0.1, 'bellC', Math.cos(a + 0.13) * (r2 - 0.08), LH / 2 - 0.15, -Math.sin(a + 0.13) * (r2 - 0.08), {parent: g2, r: 0.01, cast: false, rot: [0, a, 0]}); }
  { const th = Math.asin(r1 / RS); const dg = new THREE.SphereGeometry(RS, 64, 8, Math.PI, Math.PI, 0, th);
    add(dg, 'bell', 0, LH + DH - RS, 0, {parent: g1, mat: DS});
    const pts = []; for (let i = 0; i <= 40; i++) { const x = -r1 + 2 * r1 * i / 40; pts.push(new THREE.Vector3(x, LH + DH - RS + Math.sqrt(RS * RS - x * x), -0.03)); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045, 5), 'bellC', 0, 0, 0, {parent: g1, cast: false});
    // рёбра купола
    for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, P2 = []; for (let i = 0; i <= 12; i++) { const rr = r1 * i / 12; P2.push(new THREE.Vector3(Math.cos(a) * rr, LH + DH - RS + Math.sqrt(RS * RS - rr * rr) + 0.03, -Math.sin(a) * rr)); }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P2), 24, 0.03, 4), 'bellC', 0, 0, 0, {parent: g1, cast: false}); }
    cyl(0.45, 0.5, 0.18, 'bellC', 0, LH + DH + 0.06, -0.2, {parent: g1, seg: 14}); }
  // чаша внизу (U-профиль наружу) + вода в чаше
  const CW = 0.3, CH = 0.4;
  half(r1 + CW, CH, 'bell', 0, CH / 2 - 0.05, 0, 48, {parent: g1});
  halfRingF(r1, r1 + CW, 'bellC', 0, -0.05, 0, {parent: g1});
  for (const s of [-1, 1]) { box(CW + 0.04, 0.05, 0.06, 'bellC', s * (r1 + CW / 2), -0.05, -0.03, {parent: g1, r: 0.005, cast: false});
    box(0.05, CH, 0.06, 'bellC', s * (r1 + CW), CH / 2 - 0.05, -0.03, {parent: g1, r: 0.005, cast: false}); }
  const cupWM = new THREE.MeshStandardMaterial({color: '#4f97c9', transparent: true, opacity: 0.85, roughness: 0.15, depthWrite: false, side: THREE.DoubleSide});
  { const cw = new THREE.Mesh(new THREE.RingGeometry(r1 + 0.03, r1 + CW - 0.03, 40, 1, 0, Math.PI).rotateX(-Math.PI / 2), cupWM); cw.position.y = 0.25; cw.renderOrder = 6; g1.add(cw);
    for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(CW - 0.06, 0.28), cupWM); f.position.set(s * (r1 + CW / 2), 0.11, 0.01); f.renderOrder = 6; g1.add(f); } }
  // ролики внутреннего колокола
  for (const a of ANG) { const c = Math.cos(a), s = -Math.sin(a), L = GR - 0.22 - r1;
    const m = box(L, 0.1, 0.12, 'rail', c * (r1 + L / 2), LH + 0.12, s * (r1 + L / 2), {parent: g1, r: 0.01}); m.rotation.y = a;
    cyl(0.12, 0.12, 0.14, 'rubber', c * (GR - 0.32), LH + 0.12, s * (GR - 0.32), {parent: g1, seg: 10}); }
  // подсветки: край (жёлтые риски на срезе), чаша
  const edgeM = [];
  for (const s of [-1, 1]) edgeM.push(box(0.12, 0.45, 0.07, 'lvl', s * r1, 0.17, 0.01, {parent: g1, r: 0.01, cast: false}));
  const cupM = [];
  for (const s of [-1, 1]) cupM.push(add(new THREE.TorusGeometry(0.36, 0.035, 5, 28), 'lvl', s * (r1 + CW / 2 - 0.05), 0.15, 0.06, {parent: g1, cast: false}));

  // ── газ под колоколом
  const gM = new THREE.MeshStandardMaterial({color: '#f2e6a0', transparent: true, opacity: 0.16, roughness: 1, depthWrite: false, side: THREE.DoubleSide});
  const gBody = new THREE.Mesh(new THREE.CylinderGeometry(r1 - 0.06, r1 - 0.06, 1, 40, 1, true, Math.PI / 2, Math.PI), gM); gBody.renderOrder = 7; scene.add(gBody);
  const gFront = new THREE.Mesh(new THREE.PlaneGeometry(2 * (r1 - 0.06), 1), gM); gFront.position.z = 0.02; gFront.renderOrder = 7; scene.add(gFront);

  // ── стояки ввода/вывода газа и трубы
  const ZP = -2.5, TX = Math.sqrt(TR * TR - ZP * ZP);
  const pIn = pipe([[-40, 0.62, ZP], [-TR - 1.6, 0.62, ZP], [-TR - 1.6, -2.2, ZP], [-3, -2.2, ZP], [-3, 0.8, ZP]], 0.2, 'metal', {bend: 0.6});
  const pOut = pipe([[3, 0.8, ZP], [3, -2.2, ZP], [TR + 1.6, -2.2, ZP], [TR + 1.6, 0.62, ZP], [44, 0.62, ZP]], 0.2, 'metal', {bend: 0.6});
  for (const x of [-3, 3]) cyl(0.3, 0.3, 0.12, 'rail', x, 0.82, ZP, {seg: 12});
  for (let x = -38; x < -TR - 2; x += 3) box(0.14, 0.42, 0.5, 'concrete', x, 0.2, ZP, {r: 0.02});
  for (let x = TR + 3; x < 44; x += 3) box(0.14, 0.42, 0.5, 'concrete', x, 0.2, ZP, {r: 0.02});
  for (const x of [-TR - 3.2, TR + 3.2]) { box(0.08, 0.5, 0.08, 'rail', x, 1.05, ZP, {r: 0.01}); cyl(0.26, 0.26, 0.05, 'foam', x, 1.32, ZP, {seg: 12}); }
  const bGeo = new THREE.IcosahedronGeometry(0.13, 0), bMat = M('gasB');
  const inB = [], outB = []; for (let i = 0; i < 46; i++) { inB.push(add(bGeo, 'gasB', 0, 0, 0, {material: bMat, cast: false})); outB.push(add(bGeo, 'gasB', 0, 0, 0, {material: bMat, cast: false})); }
  const inC = pIn.userData.curve, outC = pOut.userData.curve;

  // ── каркас: колонны, пояса, раскосы
  const TIERS = [0.55, 2.75, 5.15, GTOP];
  const colA = []; for (let k = 0; k <= 8; k++) colA.push(Math.PI * k / 8);
  for (const a of colA) { const x = Math.cos(a) * GR, z = -Math.sin(a) * GR;
    box(0.6, 0.3, 0.6, 'concrete', x, TY + 0.2, z, {r: 0.03});
    cyl(0.17, 0.2, GTOP - 0.55, 'frame', x, (GTOP + 0.55) / 2, z, {seg: 10});
    for (const y of TIERS.slice(1)) cyl(0.24, 0.24, 0.14, 'frame', x, y, z, {seg: 10});
    cyl(0.04, 0.16, 0.5, 'frame', x, GTOP + 0.3, z, {seg: 8}); }
  for (const y of TIERS.slice(1)) { halfTor(GR, 0.09, 'frame', 0, y, 0); halfTor(GR, 0.06, 'frame', 0, y - 0.28, 0); }
  for (let k = 0; k < 8; k++) { const a0 = colA[k], a1 = colA[k + 1];
    const p0 = [Math.cos(a0) * GR, -Math.sin(a0) * GR], p1 = [Math.cos(a1) * GR, -Math.sin(a1) * GR];
    for (let t = 1; t < 3; t++) { const y0 = TIERS[t], y1 = TIERS[t + 1] - 0.28;
      for (const [A, Bp] of [[[...p0, y0], [...p1, y1]], [[...p1, y0], [...p0, y1]]]) {
        const v0 = new THREE.Vector3(A[0], A[2], A[1]), v1 = new THREE.Vector3(Bp[0], Bp[2], Bp[1]), d = v1.clone().sub(v0), L = d.length();
        const g = new THREE.CylinderGeometry(0.05, 0.05, L, 5); const m = add(g, 'frame', (v0.x + v1.x) / 2, (v0.y + v1.y) / 2, (v0.z + v1.z) / 2, {cast: false});
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } } }

  // ── стрелка веса и размерная линия
  const wArr = new THREE.Group(); scene.add(wArr);
  add(arrowGeo(2.2, 0.9).rotateZ(-Math.PI / 2), 'lvl', 0, 2.2, 0, {parent: wArr, cast: false, mat: DS});
  const dimW = new THREE.Group(); dimW.position.set(0, TY + 0.45, 0.35); scene.add(dimW);
  box(2 * TR, 0.09, 0.09, 'lvl', 0, 0, 0, {parent: dimW, r: 0.02, cast: false});
  for (const s of [-1, 1]) box(0.09, 0.55, 0.09, 'lvl', s * TR, 0, 0, {parent: dimW, r: 0.02, cast: false});

  // ── газовый завод слева: корпус печей, труба, уголь, очистители
  { const RX = -27, RZ = -13;
    box(13, 4.2, 4.6, 'brickT', RX, 2.1, RZ, {r: 0.05}); box(13.6, 0.35, 5.2, 'roofD', RX, 4.35, RZ, {r: 0.05});
    for (const s of [-1, 1]) { const m = box(13.4, 0.25, 2.9, 'roofD', RX, 5.0, RZ + s * 1.25, {r: 0.04}); m.rotation.x = s * 0.45; }
    box(13.2, 0.5, 0.6, 'roofD', RX, 5.65, RZ, {r: 0.04});
    for (let i = 0; i < 6; i++) { box(1.0, 1.9, 0.08, 'glass', RX - 5.2 + i * 2.08, 2.2, RZ + 2.33, {mat: {emissive: 1, win: 1, ei: 0.8}, cast: false}); box(1.2, 0.12, 0.1, 'stone', RX - 5.2 + i * 2.08, 3.25, RZ + 2.34, {r: 0.01}); }
    box(2.2, 2.6, 0.08, 'door', RX + 7.5, 1.3, RZ + 2.33, {cast: false});
    cyl(0.95, 1.25, 13, 'brickT', RX + 4, 6.5, RZ - 4.5, {seg: 14}); cyl(1.05, 1.05, 0.4, 'soot', RX + 4, 12.9, RZ - 4.5, {seg: 14});
    for (const [x, z, s] of [[RX - 4, RZ + 6.5, 1.6], [RX - 1.5, RZ + 7.5, 1.2], [RX - 6.5, RZ + 7.6, 1.0]]) add(blob(s, 700 + x, 0.25, 1.3, 1.6, 0.55, 1.3), 'coal', x, 0.15, z, {});
    for (const x of [RX - 9.5, RX - 12]) { box(2, 1.6, 2, 'tankW', x, 0.8, RZ + 4.5, {r: 0.05}); box(2.2, 0.15, 2.2, 'roofD', x, 1.68, RZ + 4.5, {r: 0.03}); } }
  const wSmoke = smoke(-27 + 4, 13.3, -13 - 4.5, 7, 2.2);
  const wSmoke2 = smoke(-27 + 4.6, 13.3, -13 - 4.5, 5, 1.6);

  // ── город справа: ряды кирпичных домов, фонари
  const BRK = ['brickT', 'brickC', 'tankW', 'brickT', 'sand'];
  const terrace = (x0, z, n, seed) => { const r = rnd(seed);
    for (let i = 0; i < n; i++) { const x = x0 + i * 2.2, h = 2.6 + Math.floor(r() * 3) * 0.55, c = BRK[Math.floor(r() * BRK.length)];
      box(2.15, h, 3, c, x, h / 2, z, {r: 0.03}); box(2.3, 0.22, 3.2, 'roofD', x, h + 0.11, z, {r: 0.03});
      box(0.35, 0.8, 0.35, 'brickC', x + 0.6, h + 0.6, z - 0.6, {r: 0.02});
      for (let f = 0; f < Math.floor(h / 0.9); f++) for (const dx of [-0.5, 0.5]) box(0.45, 0.5, 0.06, 'glass', x + dx, 0.6 + f * 0.85, z + 1.52, {mat: {emissive: 1, win: 1, ei: 0.85}, cast: false});
      box(0.5, 0.85, 0.06, 'door', x - 0.05, 0.43, z + 1.53, {cast: false}); } };
  terrace(14, -12.5, 15, 11); terrace(13, -19.5, 15, 12); terrace(-46, -24, 9, 13);
  for (let x = 13; x < 46; x += 5.5) { box(0.08, 1.7, 0.08, 'rail', x, 0.85, -9.6, {r: 0.01}); box(0.26, 0.32, 0.26, 'glassW', x, 1.82, -9.6, {r: 0.04, mat: {emissive: 1, win: 1, ei: 1}, cast: false}); }
  box(36, 0.04, 2.4, 'path', 30, 0.02, -9.0, {r: 0.01, cast: false});

  // ── газгольдеры сзади: три в ряд (квартиры) + один (парк)
  const BG = [[8, -27, 4.2, 'f'], [16.4, -27, 4.2, 'f'], [12.2, -34.3, 4.2, 'f'], [20.6, -34.3, 4.2, 'p']];
  const bgBells = [], flats = [], parks = [];
  for (const [cx, cz, R, kind] of BG) {
    cyl(R + 0.15, R + 0.15, 0.3, 'concrete', cx, 0.15, cz, {seg: 28});
    const n = 12; for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n, x = cx + Math.cos(a) * (R + 0.25), z = cz + Math.sin(a) * (R + 0.25); cyl(0.13, 0.15, 6.2, 'frame', x, 3.25, z, {seg: 8}); cyl(0.03, 0.1, 0.35, 'frame', x, 6.5, z, {seg: 6}); }
    for (const y of [2.2, 4.3, 6.3]) add(new THREE.TorusGeometry(R + 0.25, 0.07, 5, 36).rotateX(-Math.PI / 2), 'frame', cx, y, cz, {cast: false});
    const bg = new THREE.Group(); bg.position.set(cx, 0, cz); scene.add(bg);
    cyl(R - 0.1, R - 0.1, 3.6, 'bell', 0, 1.8, 0, {parent: bg, seg: 28});
    { const rs = ((R - 0.1) ** 2 + 0.36) / 1.2, th = Math.asin((R - 0.1) / rs); add(new THREE.SphereGeometry(rs, 28, 5, 0, Math.PI * 2, 0, th), 'bell', 0, 3.6 + 0.6 - rs, 0, {parent: bg}); }
    for (const y of [1.2, 2.4]) cyl(R - 0.08, R - 0.08, 0.04, 'bellC', 0, y, 0, {parent: bg, seg: 28, cast: false});
    bgBells.push(bg);
    if (kind === 'f') { const fg = new THREE.Group(); fg.position.set(cx, 0.3, cz); scene.add(fg);
      cyl(R - 0.55, R - 0.55, 5.6, 'flatW', 0, 2.8, 0, {parent: fg, seg: 24});
      for (let f = 0; f < 6; f++) cyl(R - 0.51, R - 0.51, 0.32, 'glassW', 0, 0.55 + f * 0.85, 0, {parent: fg, seg: 24, cast: false, mat: {emissive: 1, win: 1, ei: 0.7}});
      cyl(R - 0.35, R - 0.35, 0.12, 'roofD', 0, 5.66, 0, {parent: fg, seg: 24});
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; box(0.7, 0.35, 0.5, 'roofD', Math.cos(a) * (R - 1.5), 5.85, Math.sin(a) * (R - 1.5), {parent: fg, r: 0.03, rot: [0, -a, 0]}); }
      flats.push(fg); }
    else { const pg = new THREE.Group(); pg.position.set(cx, 0.31, cz); scene.add(pg);
      cyl(R - 0.1, R - 0.1, 0.05, 'grass', 0, 0.02, 0, {parent: pg, seg: 28, cast: false});
      add(new THREE.RingGeometry(1.6, 2.0, 28).rotateX(-Math.PI / 2), 'path', 0, 0.06, 0, {parent: pg, cast: false});
      for (let k = 0; k < 6; k++) pg.add(tree(Math.cos(k * 1.05 + 0.3) * (R - 1.1), 0.05, Math.sin(k * 1.05 + 0.3) * (R - 1.1), 1.7, 0.8, 950 + k * 5).g);
      cyl(0.9, 0.9, 0.9, 'glassW', 0, 0.5, 0, {parent: pg, seg: 20, mat: {emissive: 1, win: 1, ei: 0.5}});
      parks.push(pg); }
  }

  // ── ели, деревья, облака
  for (const [x, z, s] of [[-12, -16, 1.5], [-15, -20, 1.8], [-9, -22, 1.6], [34, -36, 1.6], [40, -32, 1.9], [46, -38, 1.7], [-46, -12, 1.8], [-40, -36, 1.4], [-20, -38, 1.5], [0, -40, 1.6], [30, -42, 1.6]]) fir(x, S(x, z) - 0.05, z, s, false);
  tree(-11, S(-11, -6) - 0.05, -6, 2.4, 1.0, 31); tree(11.5, S(11.5, -5) - 0.05, -5, 2.2, 1.0, 41); tree(-42, S(-42, -4) - 0.05, -4, 2.6, 1.1, 51);
  const clouds = [cloud(sky, -12, 32, -44, 2.6, 51), cloud(sky, 12, 36, -54, 3.0, 52), cloud(sky, 30, 40, -50, 2.2, 53), cloud(sky, -30, 28, -48, 2.4, 54)];

  const animate = (q) => {
    const t = q.t ?? 0, H = q.H ?? 0.6, {b1, b2} = lift(H);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    g1.position.y = b1; g2.position.y = b2;
    // газ: от воды до верха стенки колокола
    const gt = b1 + LH - 0.03, gh = Math.max(0.02, gt - WY - 0.02), ga = q.gas ?? 1;
    gBody.scale.y = gh; gBody.position.y = WY + 0.02 + gh / 2; gFront.scale.y = gh; gFront.position.y = WY + 0.02 + gh / 2;
    gM.opacity = 0.16 * ga; gBody.visible = gFront.visible = ga > 0.01 && gt > WY + 0.05;
    const gi = q.gin ?? 0, go = q.gout ?? 0;
    inB.forEach((m, i) => { const u = ((t * 0.07 + i / 46) % 1 + 1) % 1, p = inC.getPointAt(u); m.position.set(p.x, p.y, p.z + 0.26); m.visible = gi > 0.02 && i / 46 < gi * 1.05; });
    outB.forEach((m, i) => { const u = ((t * 0.07 + i / 46) % 1 + 1) % 1, p = outC.getPointAt(u); m.position.set(p.x, p.y, p.z + 0.26); m.visible = go > 0.02 && i / 46 < go * 1.05; });
    const e = sm(q.edge ?? 0); edgeM.forEach((m) => { m.visible = e > 0.01; m.scale.y = Math.max(0.01, e); });
    const cu = sm(q.cup ?? 0); cupM.forEach((m) => { m.visible = cu > 0.01; m.scale.setScalar(Math.max(0.01, cu)); });
    const pr = sm(q.press ?? 0); wArr.visible = pr > 0.01; wArr.position.set(0, b1 + LH + DH + 0.35 + 0.25 * Math.sin(t * 2.2) * pr, 0.4); wArr.scale.setScalar(Math.max(0.01, pr * 1.8));
    const dm = sm(q.dim ?? 0); dimW.scale.x = Math.max(0.001, dm); dimW.visible = dm > 0.01;
    const bl = cl(q.bells ?? 1); bgBells.forEach((g, i) => { g.position.y = -4.6 * (1 - bl) + 0.2 * Math.sin(i * 1.7) * bl; g.visible = bl > 0.02; });
    const fl = sm(q.flats ?? 0); flats.forEach((g) => { g.scale.set(1, Math.max(0.01, fl), 1); g.visible = fl > 0.01; });
    const pk = sm(q.park ?? 0); parks.forEach((g) => { g.scale.setScalar(Math.max(0.01, pk)); g.visible = pk > 0.01; });
    const sk = q.smk ?? 1; wSmoke(t, sk); wSmoke2(t + 2.5, sk);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
