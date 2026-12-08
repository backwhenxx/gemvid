// @ts-nocheck
// Мир «Топ-5 самых больших подводных лодок» (08.12), копия гавани korabli: Манхэттен справа, Эмпайр-стейт для масштаба (1 ед. = 10 м).
// Лодки в надводном положении стоят параллельно, носом к +z, кормы на линии ZS.
// p5 «Вэнгард» (всплывает, рядом всплывает и толкает французская лодка), p4 «Огайо» (24 крышки шахт открываются),
// p3 «Борей» (идёт, водомёт-кольцо, пена), p2 «Белгород» (рулетка 184 м, мини-лодка выходит из-под брюха),
// p1 «Акула» (из корпуса поднимается срез-«долька»: два прочных корпуса рядом, бассейн, сауна).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const ZS = -22, BED = -6, QX = 12, QY = 0.8;
export const SUBS = [
  {key: 'p5', x: -38, L: 15.0, R: 0.64, W: 1, role: 'hullA'},
  {key: 'p4', x: -30, L: 17.1, R: 0.65, W: 1, role: 'hullB'},
  {key: 'p3', x: -22, L: 17.0, R: 0.68, W: 1, role: 'hullC'},
  {key: 'p2', x: -14, L: 18.4, R: 0.75, W: 1, role: 'hullB'},
  {key: 'p1', x: -3, L: 17.5, R: 0.95, W: 1.25, role: 'hullA'},
];
const SH = Object.fromEntries(SUBS.map((s) => [s.key, s]));
const CY = (s) => -0.42 * s.R; // ось корпуса: над водой ~0.58 R
const ESB = [22, 16];
const tapeX = (s) => s.x + s.R * s.W + 1.0;
const A = SH.p1, AZ = ZS + A.L * 0.5; // срез «Акулы»
export const SLICE_Y = 3.6;
export const T = Object.assign(
  Object.fromEntries(SUBS.map((s) => [s.key, [tapeX(s), 0.3, ZS + s.L * 0.62]])),
  Object.fromEntries(SUBS.map((s) => [s.key + 'b', [s.x, 1.6, ZS + s.L * 0.6]])),
  {esb: [ESB[0] - 2.2, 30, ESB[1]], fr: [SH.p5.x + 2.6, 0.6, ZS + 11], hatch: [SH.p4.x, 0.62, ZS + 8.0], ring: [SH.p3.x, 0.2, ZS - 0.2],
    mini: [SH.p2.x + 2.4, 0.4, ZS + 7.5], hullL: [A.x - 0.55, SLICE_Y + 0.2, AZ + 0.75], hullR: [A.x + 0.55, SLICE_Y + 0.2, AZ + 0.75],
    pool: [A.x - 0.55, SLICE_Y - 0.12, AZ + 0.75], sauna: [A.x + 0.55, SLICE_Y - 0.1, AZ + 0.75], akTop: [A.x, 1.0, ZS + A.L * 0.75], quay: [QX + 2, QY + 0.5, -5]});
export const CAMS = {
  hook: {pos: [-6.5, 4.6, -3.75], look: [-2.7, 2.2, -13.25], fov: 40},
  hook2: {pos: [-7.5, 5.0, -1.25], look: [-2.7, 2.0, -13.75], fov: 40},
  p5: {pos: [-41.5, 3.4, 2], look: [-37.4, 0.4, -15.25], fov: 40},
  p4: {pos: [-33.5, 3.4, 4.1], look: [-29.4, 0.4, -14.3], fov: 40},
  p3: {pos: [-25.5, 3.4, 4], look: [-21.4, 0.4, -14.35], fov: 40},
  p2: {pos: [-17.5, 3.4, 5.4], look: [-13.4, 0.4, -13.7], fov: 40},
  p1: {pos: [-7.5, 4.2, 5.5], look: [-2.4, 0.6, -14.1], fov: 40},
  p1a: {pos: [-15, 6.5, 6], look: [-3.5, 0, -10], fov: 40},
  p1b: {pos: [1.5, 4.6, -3.75], look: [-3.3, 2.2, -13.25], fov: 40},
  wide: {pos: [4, 9, 22], look: [-20, 1, -12], fov: 40},
  cover: {pos: [-7, 4.8, -2.25], look: [-2.7, 2.0, -13.25], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {seabed: '#6f8f96', quayC: '#b8b2a6', quayD: '#8f897e', esbC: '#d8cdb8', bA: '#c9c2b6', bB: '#9fa6b2', bC: '#d7b48e', bD: '#b9c4cc', bE: '#c98f6e',
    hullA: '#2a2e35', hullB: '#33373e', hullC: '#2d3540', frHull: '#4a525c', deckS: '#454a52', bottom: '#8a3a33', lid: '#59606a', tube: '#1b1d21', yellowL: '#f2c23a',
    metalP: '#a9b0b8', inner: '#e2d6bd', pool: '#4fb0d6', sauna: '#c49a6c', woodD: '#6e4a33', foam: '#f4f6f7', mini: '#d8a03a', hillMid: '#93b79a', hillFar: '#b9c9d8', tug: '#d8483a'});
  const {add, box, cyl, blob, cloud, M, smoke} = K;

  // ── море, дно, холмы на горизонте (как в korabli)
  { const g = new THREE.PlaneGeometry(700, 700, 70, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, BED + 0.6 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 0, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('water', {water: 1, opacity: 0.88, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.renderOrder = 5; scene.add(m); }
  { const P = [], I = [], NA = 96, NR = 8;
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const a = (i / NA) * Math.PI * 2, r = lerp(230, 300, j / NR), x = Math.cos(a) * r, z = Math.sin(a) * r;
      P.push(x, -0.5 + (6 + 10 * (0.5 + 0.5 * Math.sin(a * 5 + 1.3))) * Math.sin((j / NR) * Math.PI * 0.9) + 2 * vnoise(x * 0.05, 2, z * 0.05), z); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = add(ng, 'hillFar', 0, 0, 0, {cast: false, recv: false}); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; }

  // ── Манхэттен: набережная, небоскрёбы, Эмпайр-стейт
  box(80, QY - BED, 220, 'quayC', QX + 40, (QY + BED) / 2, -20, {r: 0.05, cast: false});
  box(0.5, 0.5, 220, 'quayD', QX + 0.3, QY + 0.25 + 0.03, -20, {cast: false});
  const winG = [];
  const bands = (w, d, x, z, y0, y1, step) => { for (let y = y0 + 0.9; y < y1 - 0.4; y += step) { const g1 = new THREE.BoxGeometry(w + 0.32, 0.45, d + 0.32); g1.translate(x, y, z); winG.push(g1); } };
  const tower = (x, z, w, d, h, role) => { box(w, h, d, role, x, QY + h / 2 + 0.03, z, {r: 0.05}); bands(w, d, x, z, QY, QY + h, 1.25); box(w + 0.2, 0.3, d + 0.2, 'quayD', x, QY + h + 0.18, z, {cast: false}); };
  { const r = rnd(41), roles = ['bA', 'bB', 'bC', 'bD', 'bE'];
    const spots = [[17, -6], [30, -14], [17, -48], [27, -50], [36, -38], [38, 4], [46, -22], [44, -54], [18, -30], [29, -28], [50, 14], [33, -66], [19, -68], [48, -8], [40, 30], [36, 44]];
    spots.forEach(([x, z], i) => { const w = 4 + r() * 3, d = 4 + r() * 3, h = 8 + r() * (x > 35 ? 20 : 14); tower(x, z, w, d, h, roles[i % 5]); }); }
  { const [x, z] = ESB; const y = QY + 0.03;
    const tier = (w, y0, y1) => { box(w, y1 - y0, w, 'esbC', x, y0 + (y1 - y0) / 2, z, {r: 0.04}); for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) {
      const g1 = new THREE.BoxGeometry(0.3, y1 - y0 - 0.8, 0.3); g1.translate(x + k * w / 5.5, y0 + (y1 - y0) / 2, z + s * (w / 2 + 0.06)); winG.push(g1);
      const g2 = new THREE.BoxGeometry(0.3, y1 - y0 - 0.8, 0.3); g2.translate(x + s * (w / 2 + 0.06), y0 + (y1 - y0) / 2, z + k * w / 5.5); winG.push(g2); } };
    tier(7.5, y, y + 6); tier(5.4, y + 6, y + 31); tier(4.2, y + 31, y + 35.5); tier(2.8, y + 35.5, y + 37.6);
    cyl(0.9, 1.3, 2.2, 'esbC', x, y + 38.7, z, {seg: 8}); cyl(0.08, 0.25, 4.4, 'quayD', x, y + 42.0, z, {seg: 6}); }
  { const g = mergeGeometries(winG); add(g, 'glassDark', 0, 0, 0, {cast: false}); }
  for (let z = -100; z < 70; z += 7) { if (Math.abs(z - ESB[1]) < 6) continue; K.tree(QX + 2.2, QY + 0.02, z, 0.9, 0.55, 700 + z); }
  for (let z = -96; z < 70; z += 14) { cyl(0.05, 0.06, 1.4, 'dark', QX + 1.0, QY + 0.7, z, {seg: 5}); add(new THREE.SphereGeometry(0.14, 8, 6), 'lamp', QX + 1.0, QY + 1.45, z, {mat: {emissive: 1, ei: 1.2}, cast: false}); }
  // пирс с буями у кормы ряда
  box(44, 0.4, 1.6, 'quayD', -20, 0.45, ZS - 3.2, {r: 0.05}); for (let x = -41; x <= 1; x += 4) cyl(0.12, 0.12, 1.6 - BED * 0.2, 'woodD', x, -0.2, ZS - 2.6, {seg: 6});

  // ── корпус подлодки: тело вращения вдоль z (0..L), нос — эллипс, корма — конус
  const prof = (L, R, bowL, sternL) => { const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.max(0.02, R * Math.cos(t * Math.PI / 2) ** 0.7), L - bowL + bowL * Math.sin(t * Math.PI / 2))); }
    pts.reverse(); const out = [new THREE.Vector2(0.001, 0)]; for (let i = 0; i <= 6; i++) { const t = i / 6; out.push(new THREE.Vector2(0.08 * R + R * 0.92 * sm(t), sternL * t)); }
    return out.concat(pts.filter((p) => p.y > sternL + 0.01).sort((a, b) => a.y - b.y)).concat([new THREE.Vector2(0.001, L)]); };
  const hullGeo = (s, sternL) => { const g = new THREE.LatheGeometry(prof(s.L, s.R, s.R * 2.2, sternL), 16); g.rotateX(Math.PI / 2); g.scale(s.W, 1, 1); return g; };
  const sail = (parent, s, z, h, len, role) => { const sh = new THREE.Shape(); sh.moveTo(0, -len / 2); sh.quadraticCurveTo(0.16, -len * 0.1, 0.1, len / 2 * 0.8); sh.lineTo(-0.1, len / 2 * 0.8); sh.quadraticCurveTo(-0.16, -len * 0.1, 0, -len / 2);
    const top = new THREE.Shape(); top.moveTo(-0.14, -len / 2); top.lineTo(0.14, -len / 2); top.lineTo(0.14, len / 2); top.lineTo(-0.14, len / 2);
    const g = new THREE.BoxGeometry(0.3, h, len); const m = add(g, role, 0, CY(s) + s.R * 0.92 + h / 2, z, {parent});
    add(new THREE.CylinderGeometry(0.15, 0.15, h, 10, 1, false, 0, Math.PI).rotateY(Math.PI / 2), role, 0, CY(s) + s.R * 0.92 + h / 2, z + len / 2, {parent});
    // рули на рубке
    box(1.4, 0.06, 0.4, role, 0, CY(s) + s.R * 0.92 + h * 0.62, z + len * 0.15, {parent, cast: false}); return m; };
  const tail = (parent, s, ring) => { const y = CY(s), z = 0.6;
    if (ring) { // водомёт: кольцо-насадка и лопатки статора
      add(new THREE.CylinderGeometry(s.R * 0.5, s.R * 0.42, 1.1, 16, 1, true).rotateX(Math.PI / 2), 'deckS', 0, y, 0.15, {parent, mat: {side: THREE.DoubleSide}});
      add(new THREE.TorusGeometry(s.R * 0.47, 0.05, 6, 16), 'yellowL', 0, y, -0.38, {parent, cast: false});
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; box(0.04, s.R * 0.42, 0.5, 'metalP', Math.sin(a) * s.R * 0.2, y + Math.cos(a) * s.R * 0.2, 0.2, {parent, cast: false, rot: [0, 0, -a]}); }
    } else { // открытый винт
      const hub = cyl(0.08, 0.12, 0.4, 'metalP', 0, y, -0.12, {parent, seg: 8, rot: [Math.PI / 2, 0, 0]});
      for (let k = 0; k < 7; k++) { const a = k * 2 * Math.PI / 7; box(0.05, s.R * 0.55, 0.16, 'metalP', Math.sin(a) * s.R * 0.3, y + Math.cos(a) * s.R * 0.3, -0.15, {parent, cast: false, rot: [0.3, 0, -a]}); } }
    // крестовые рули
    box(s.R * 2.4 * s.W, 0.06, 0.8, 'deckS', 0, y, z + 0.6, {parent, cast: false}); box(0.06, s.R * 2.2, 0.8, 'deckS', 0, y, z + 0.6, {parent, cast: false}); };

  const subs = {};
  for (const s of SUBS) {
    const g = new THREE.Group(); g.position.set(s.x, 0, ZS); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const o = {g, inner, s};
    add(hullGeo(s, s.L * 0.22), s.role, 0, CY(s), 0, {parent: inner, mat: {side: THREE.DoubleSide}});
    // ватерлиния: тонкий красный пояс ниже воды не нужен — вода непрозрачна; палуба-«горб» сверху
    const deckLen = s.key === 'p4' ? 7.4 : s.L * 0.5;
    if (s.key === 'p1') { // «Акула»: рубка сдвинута к корме, два ряда шахт ПЕРЕД рубкой, широкая палуба
      sail(inner, s, s.L * 0.38, 1.25, 2.4, s.role);
      box(1.3, 0.14, 4.6, 'deckS', 0, CY(s) + s.R * 0.95 + 0.04, s.L * 0.7, {parent: inner, cast: false, r: 0.04});
      for (let k = 0; k < 10; k++) for (const sx of [-0.3, 0.3]) cyl(0.17, 0.17, 0.05, 'lid', sx, CY(s) + s.R * 0.95 + 0.14, s.L * 0.7 - 2.1 + k * 0.47, {parent: inner, seg: 10, cast: false});
    } else {
      const sz = s.key === 'p4' ? s.L * 0.72 : s.L * 0.68;
      sail(inner, s, sz, s.key === 'p5' ? 0.95 : 1.0, 1.9, s.role);
      if (s.key !== 'p4') { box(0.7, 0.12, deckLen, 'deckS', 0, CY(s) + s.R * 0.96 + 0.03, s.L * 0.45, {parent: inner, cast: false, r: 0.04}); }
    }
    tail(inner, s, s.key === 'p3' || s.key === 'p5');
    // пена за кормой (идёт / всплывает)
    o.wake = add(new THREE.PlaneGeometry(s.R * 2.2, 8).rotateX(-Math.PI / 2), 'foam', 0, 0.1, -4.6, {parent: g, mat: {water: 1, opacity: 0.5}, cast: false, ro: 6});
    o.ring = add(new THREE.RingGeometry(s.R * 1.2, s.R * 2.6, 24).rotateX(-Math.PI / 2), 'foam', 0, 0.09, s.L * 0.5, {parent: g, mat: {water: 1, opacity: 0.45}, cast: false, ro: 6});
    o.ring.scale.set(1, 1, s.L * 0.32);
    subs[s.key] = o;
  }
  // «Огайо»: палуба над шахтами и 24 крышки в два ряда (за рубкой, к корме)
  const O = SH.p4, lids = [];
  { const y = CY(O) + O.R * 0.96, z0 = O.L * 0.17;
    box(1.2, 0.16, 7.4, 'deckS', 0, y + 0.05, z0 + 3.6, {parent: subs.p4.inner, cast: false, r: 0.04});
    for (let k = 0; k < 12; k++) for (const sx of [-0.28, 0.28]) { const z = z0 + 0.35 + k * 0.6;
      cyl(0.2, 0.2, 0.05, 'tube', sx, y + 0.14, z, {parent: subs.p4.inner, seg: 10, cast: false});
      const hg = new THREE.Group(); hg.position.set(sx + Math.sign(sx) * 0.2, y + 0.17, z); subs.p4.inner.add(hg);
      cyl(0.21, 0.21, 0.06, 'lid', -Math.sign(sx) * 0.2, 0, 0, {parent: hg, seg: 10, cast: false}); lids.push({hg, s: Math.sign(sx), k}); } }
  // французская лодка рядом с «Вэнгардом»
  const FR = {L: 13.8, R: 0.56, W: 1, role: 'frHull'}, frG = new THREE.Group(); scene.add(frG);
  add(hullGeo(FR, 3), 'frHull', 0, CY(FR), 0, {parent: frG, mat: {side: THREE.DoubleSide}}); sail(frG, FR, FR.L * 0.7, 0.85, 1.6, 'frHull'); tail(frG, FR, true);
  // мини-лодка под «Белгородом»
  const MI = {L: 7.0, R: 0.36, W: 1, role: 'mini'}, miG = new THREE.Group(); scene.add(miG);
  add(hullGeo(MI, 1.6), 'mini', 0, CY(MI), 0, {parent: miG, mat: {side: THREE.DoubleSide}}); box(0.2, 0.32, 1.0, 'mini', 0, CY(MI) + MI.R + 0.14, MI.L * 0.6, {parent: miG, cast: false}); tail(miG, MI, false);

  // ── срез «Акулы»: долька корпуса длиной 1.5, лицом к камере (+z)
  const slice = new THREE.Group(); scene.add(slice);
  { const D = 1.5, Ro = A.R, Wo = A.W, ri = 0.4;
    const outer = new THREE.Shape(); outer.absellipse(0, 0, Ro * Wo * 1.03, Ro * 1.03, 0, Math.PI * 2, false, 0);
    const hole = new THREE.Path(); hole.absellipse(0, 0, Ro * Wo - 0.08, Ro - 0.08, 0, Math.PI * 2, true, 0); outer.holes.push(hole);
    const sg = new THREE.ExtrudeGeometry(outer, {depth: D, bevelEnabled: false, curveSegments: 28}); sg.translate(0, 0, -D / 2); add(sg, 'hullA', 0, 0, 0, {parent: slice});
    add(new THREE.CircleGeometry(1, 28).scale(Ro * Wo - 0.08, Ro - 0.08, 1), 'inner', 0, 0, -D / 2 + 0.02, {parent: slice, cast: false});
    // лёгкий корпус и прочные: два цилиндра рядом
    for (const sx of [-0.55, 0.55]) { add(new THREE.CylinderGeometry(ri, ri, D - 0.1, 20, 1, true).rotateX(Math.PI / 2), 'metalP', sx, -0.08, 0, {parent: slice, mat: {side: THREE.DoubleSide}});
      add(new THREE.CircleGeometry(ri - 0.01, 20), 'inner', sx, -0.08, -(D - 0.1) / 2 + 0.06, {parent: slice, cast: false});
      add(new THREE.RingGeometry(ri - 0.05, ri, 24), 'tube', sx, -0.08, (D - 0.1) / 2 + 0.01, {parent: slice, cast: false}); }
    // палубы внутри прочных корпусов
    for (const sx of [-0.55, 0.55]) box(0.72, 0.03, D - 0.1, 'deckS', sx, -0.2, 0, {parent: slice, cast: false});
    // бассейн (лев.), сауна (прав.)
    box(0.5, 0.14, D - 0.4, 'pool', -0.55, -0.11, 0.05, {parent: slice, cast: false});
    box(0.48, 0.3, D - 0.4, 'sauna', 0.55, -0.03, 0.05, {parent: slice, cast: false, r: 0.02});
    for (let k = 0; k < 3; k++) box(0.5, 0.025, D - 0.38, 'woodD', 0.55, -0.12 + k * 0.1, 0.06, {parent: slice, cast: false});
    // рубка над срезом не нужна: долька из середины
  }
  // проём в корпусе, откуда вынута долька: тёмная вставка
  const gap = add(new THREE.CylinderGeometry(A.R * 1.04, A.R * 1.04, 1.52, 24, 1, true).rotateX(Math.PI / 2).scale(A.W, 1, 1), 'tube', A.x, CY(A), AZ, {mat: {side: THREE.DoubleSide}, cast: false});

  // рулетки длины
  const tapes = {};
  for (const s of SUBS) { const x = tapeX(s);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 1), new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, 0.25, ZS); scene.add(m);
    const caps = [0, 1].map((e) => cyl(0.08, 0.08, 0.9, 'dark', x, 0.5, ZS + e * s.L, {seg: 6, cast: false}));
    tapes[s.key] = (u) => { m.scale.z = Math.max(0.001, s.L * u); m.position.z = ZS + s.L * u / 2; m.visible = u > 0.005; caps[0].visible = u > 0.005; caps[1].visible = u > 0.97; }; }
  // буксир и чайки для жизни
  { const g = new THREE.Group(); g.position.set(4.5, 0, 18); g.rotation.y = -0.5; scene.add(g);
    add(new THREE.BoxGeometry(1.2, 0.6, 3), 'tug', 0, 0.15, 0, {parent: g}); box(0.8, 0.6, 1, 'white', 0, 0.75, 0.2, {parent: g}); }
  const clouds = [cloud(sky, -40, 30, -140, 4.0, 51), cloud(sky, 10, 34, -160, 4.5, 52), cloud(sky, 60, 28, -120, 3.2, 53), cloud(sky, -90, 32, -60, 4.0, 54), cloud(sky, 40, 36, 150, 4.2, 55), cloud(sky, -30, 30, 170, 3.6, 56)];

  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    for (const s of SUBS) { const o = subs[s.key], v = s.key === 'p1' ? 1 : (q[s.key] ?? 0), a = sm(v), mv = v > 0.002 && v < 0.998;
      const rise = s.key === 'p5' ? (q.rise5 ?? 1) : 1, ra = sm(rise);
      o.g.visible = v > 0.002; o.g.position.z = ZS - 30 * (1 - a); o.inner.position.y = -2.4 * s.R * (1 - ra) + (s.key === 'p3' ? 0.16 : 0);
      o.wake.visible = mv; o.ring.visible = rise > 0.05 && rise < 0.995; o.ring.material.opacity = 0.5 * Math.sin(Math.PI * rise);
      tapes[s.key](q['L' + s.key.slice(1)] ?? 0); }
    // француз всплывает справа и «толкает» борт
    const fr = q.fr5 ?? 0, fa = sm(fr), bump = sm(q.bump5 ?? 0);
    frG.visible = fr > 0.002; frG.position.set(SH.p5.x + 2.9 - 1.25 * bump, -2.2 * (1 - fa), ZS + 0.6); frG.rotation.y = -0.06 * bump;
    subs.p5.inner.rotation.z = 0.05 * Math.sin(Math.PI * bump) * (1 - 0.3 * bump); subs.p5.inner.position.x = -0.25 * bump;
    // крышки шахт «Огайо»: по очереди от рубки к корме
    const op = q.open4 ?? 0; lids.forEach(({hg, s, k}) => { const u = sm(op * 15 - (11 - k)); hg.rotation.z = s * u * 1.9; });
    // «Борей»: пена за водомётом всегда, пока идёт; см. wake
    // мини-лодка: выходит из-под брюха и всплывает рядом
    const mi = sm(q.mini2 ?? 0), B = SH.p2; miG.visible = (q.p2 ?? 0) > 0.5;
    miG.position.set(B.x + 2.4 * mi, -1.7 + 1.7 * mi, ZS + 4 + 2.0 * mi + (B.x === B.x ? 0 : 0) - 30 * (1 - sm(q.p2 ?? 0)));
    // долька «Акулы»: поднимается из корпуса на SLICE_Y и разворачивается боком
    const sl = sm(q.slice ?? 0); slice.position.set(A.x, CY(A) + (SLICE_Y - CY(A)) * sl, AZ + 0.0);
    slice.visible = sl > 0.001; gap.visible = sl > 0.12;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
