// @ts-nocheck
// Мир «Шлюпка» (25.12, «Энциклопедия!», Ф0). 1 ед. = 2 м. Нефтяная платформа слева, море с постоянным срезом z=0, шлюпка свободного падения.
// Шлюпка (`makeBoat`) собирается на глазах: борт — живая сетка (sharp: плоская лодка → клин), кресла, купол, двигатель, плёнка воды, баллоны.
// q: t, loc (0 — путь с горки, 1 — на тросах, 2 — испытание с крана), tau (секунды пути с горки), tau2 (секунды падения с крана),
//    flat (0/1 удар плашмя), hy/sw (тросы: высота, раскачка), ramp, dav, cab (тросы на горке), lift, dent, sharp, seat, toss, can, eng, spray, open, tank, air,
//    roll (обороты/2: 1 = вверх дном), fire (нефть вокруг), pf (пожар на платформе), wave, dx, ruler, house, heli, wind
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp} from '../kit';

export const NEAR = 0.6;
const cl = (v) => Math.min(1, Math.max(0, v));
const ZB = -1.7, FX = 17, EX = 4;
const WAVE = (A, x, z, t) => A * (0.62 * Math.sin(0.42 * x - 1.3 * t) + 0.38 * Math.sin(0.19 * x + 0.13 * z - 0.9 * t + 1.3));
// ── путь: горка → падение → нырок → всплытие
const TH = 33 * Math.PI / 180, D = [Math.cos(TH), -Math.sin(TH)], N = [Math.sin(TH), Math.cos(TH)], E = [-6.2, 19.2], ACC = 2.4, S0 = 5.2, G = 4.9;
const T1 = Math.sqrt(2 * S0 / ACC), V1 = ACC * T1;
const PX1 = E[0] + N[0] * 1.0, PY1 = E[1] + N[1] * 1.0;
const VX = V1 * D[0], VY = V1 * D[1];
const T2 = (VY + Math.sqrt(VY * VY + 2 * G * (PY1 - 0.4))) / G; // падение до воды
const VXK = (EX - PX1) / T2; // чуть подправлено, чтобы вход был ровно в EX
export const TW = T1 + T2; // момент удара о воду
const DIVE = [[0, 4, 0.4, -58], [0.3, 5.9, -3.0, -52], [0.75, 8.2, -5.0, -28], [1.4, 10.8, -4.9, 4], [2.1, 13.0, -2.3, 26], [2.6, 14.3, 0.4, 20], [3.1, 15.4, 0.85, 1], [3.7, 16.4, 0.05, -4], [4.6, 17, 0.3, 0]];
const dive = (w) => {
  const K = DIVE; if (w >= 4.6) return [17, 0.3, 0]; let i = 0; while (i < K.length - 2 && w > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], h = b[0] - a[0], u = cl((w - a[0]) / h), out = [];
  const tan = (j, c) => (j === 0 ? (c === 1 ? 5 : c === 2 ? -14 : 10) : j === K.length - 1 ? 0 : (K[j + 1][c] - K[j - 1][c]) / (K[j + 1][0] - K[j - 1][0]));
  for (const c of [1, 2, 3]) { const u2 = u * u, u3 = u2 * u; out.push(a[c] * (2 * u3 - 3 * u2 + 1) + b[c] * (3 * u2 - 2 * u3) + tan(i, c) * h * (u3 - 2 * u2 + u) + tan(i + 1, c) * h * (u3 - u2)); }
  return out;
};
const slap = (w) => { const b = Math.exp(-3 * w) * Math.sin(7 * w); return [EX + 0.9 * (1 - Math.exp(-2 * w)), 0.3 - 0.75 * b, 5 * b]; };
const track = (tau, flat) => {
  if (tau < T1) { const s = -S0 + 0.5 * ACC * tau * tau; return [E[0] + D[0] * s + N[0], E[1] + D[1] * s + N[1], -33]; }
  if (tau < TW) { const u = tau - T1, k = u / T2; return [PX1 + VXK * u, PY1 + VY * u - 0.5 * G * u * u, flat ? -33 + 33 * sm(k) : -33 - 25 * k * k * (2 - k)]; }
  return flat ? slap(tau - TW) : dive(tau - TW);
};
const H2 = 33.4; const TD = Math.sqrt(2 * (H2 - 0.4) / G);
const track2 = (t2) => { if (t2 <= 0) return [EX, H2, -33]; if (t2 < TD) return [EX, H2 - 0.5 * G * t2 * t2, -33 - 25 * sm(t2 / TD)]; return dive((t2 - TD) * 1.0); };

export const T = {
  seat: [17.2, 0.75, ZB + 0.45], canopy: [17, 1.4, ZB + 0.6], engine: [14.7, -0.35, ZB + 0.7], nozzle: [15.6, 1.5, ZB], intake: [16.2, -0.9, ZB + 0.4],
  tank: [17.3, -0.25, ZB + 0.6], nose: [20.4, 0.7, ZB], rampT: [-8.6, 20.6, ZB + 0.8], noseR: [-7.4, 20.7, ZB + 0.4], leg: [-9.4, 9, -1], engIn: [14.9, 0.0, ZB + 0.5],
  m40: [8.6, 20, ZB], m67: [8.6, 33.4, ZB], house: [14.5, 22, -9], dentT: [-7.4, 11.4, ZB + 0.6], bottom: [4.8, -0.3, ZB + 0.8],
};
export const CAMS = {
  hook0: {pos: [1, 21, 23], look: [-7.4, 18.6, -2], fov: 50},
  hook1: {pos: [6, 7, 27], look: [2.5, 5.5, -2], fov: 52},
  cab0: {pos: [2, 17, 13], look: [-5, 15, -2], fov: 50},
  cab1: {pos: [6, 17, 28], look: [-7, 16.5, -3], fov: 52},
  cab2: {pos: [-0.5, 13, 14.5], look: [-6.6, 10.6, -2], fov: 52},
  ramp0: {pos: [3, 22, 19], look: [-7.5, 21, -2], fov: 50},
  ramp1: {pos: [6, 19, 25], look: [-4.5, 17.5, -2], fov: 52},
  slap0: {pos: [10, 9, 23], look: [2, 7.5, -2], fov: 52},
  slap1: {pos: [7, 4.4, 15], look: [4.6, 0.0, -2], fov: 50},
  slap2: {pos: [8, 2.6, 11], look: [4.9, -0.6, -2], fov: 50},
  nose0: {pos: [-0.5, 21.8, 13], look: [-9.2, 20.2, -2], fov: 48},
  nose1: {pos: [-2.2, 21.8, 12.4], look: [-8.8, 20.2, -2], fov: 46},
  dive0: {pos: [10, 5, 24], look: [4.5, 4, -2], fov: 52},
  dive1: {pos: [9, 0.5, 21], look: [6, -1.0, -2], fov: 52},
  seat0: {pos: [21.5, 9.0, 7.6], look: [17.0, -0.7, -1.4], fov: 48},
  seat1: {pos: [20.8, 7.8, 6.4], look: [17.2, -0.6, -1.4], fov: 48},
  und0: {pos: [8, 1.4, 21], look: [6.6, -2.2, -2], fov: 52},
  und1: {pos: [12.5, 1.2, 19], look: [11.6, -2.2, -2], fov: 52},
  cap1: {pos: [18, 2.8, 14], look: [16.6, -1.0, -2], fov: 50},
  asm0: {pos: [21, 4.4, 15], look: [16.9, 0.2, -1.7], fov: 50},
  asm1: {pos: [15, 1.6, 13], look: [16.4, -1.1, -1.7], fov: 50},
  roll1: {pos: [18, 2.6, 14.5], look: [16.9, -1.0, -1.7], fov: 50},
  fire0: {pos: [20, 6.0, 18], look: [17, -0.2, -2.5], fov: 52},
  spr0: {pos: [20, 3.0, 12.5], look: [17, -0.9, -1.7], fov: 50},
  spr1: {pos: [13.5, 4.4, 13.5], look: [17, -0.6, -1.7], fov: 50},
  cut0: {pos: [16.6, 0.9, 10.2], look: [16.9, -0.75, -1.7], fov: 48},
  cut1: {pos: [17.3, 0.8, 9.2], look: [17.0, -0.7, -1.7], fov: 48},
  test0: {pos: [10, 32.5, 24], look: [4.0, 31.6, -2], fov: 52},
  test1: {pos: [9, 18.5, 41], look: [5.5, 16.2, -2], fov: 52},
  test2: {pos: [9, 9, 33], look: [6, 7, -2], fov: 52},
  fin0: {pos: [22, 4.6, 21], look: [16, 4.2, -2], fov: 52},
  fin1: {pos: [24, 5.0, 19], look: [18, 4.0, -2], fov: 52},
  loop0: {pos: [4, 21.6, 26], look: [-6.8, 18.6, -2], fov: 50},
  cover: {pos: [7, 13, 25], look: [-1.5, 13, -2], fov: 50},
};
export const ORBITS = {};

const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };

// ── форма шлюпки: s −1 (корма) … 1 (нос); k = sharp
const cu = (s, a) => Math.max(0, (s - a) / (1 - a));
const SH = {
  x: (s, k) => lerp(3.0 * s, s < 0 ? 3.0 * s : 3.95 * s, k),
  w: (s, k) => lerp(1.0 - 0.32 * Math.pow(cu(s, 0.55), 2), 1.02 - 1.0 * Math.pow(cu(s, 0.05), 2.1) - 0.1 * Math.pow(cu(-s, 0.6), 2), k),
  d: (s, k) => lerp(0.75 - 0.3 * Math.pow(cu(s, 0.6), 2), 0.98 - 0.94 * Math.pow(cu(s, 0.15), 1.9), k),
  y: (s, k) => k * 0.42 * Math.pow(cu(s, 0.2), 1.7),
  h: (s) => 1.0 * (1 - Math.pow(cu(s, -0.15), 2.3)) + 0.02,
};
const NS = 26, NA = 8;
function makeBoat(K, parent) {
  const {add, box, cyl} = K, DS = {side: THREE.DoubleSide};
  const g = new THREE.Group(); parent.add(g);
  // половина борта/купола: side +1 — к зрителю (её можно «раскрыть»), up — купол
  const shell = (role, side, up, off, mat) => {
    const geo = new THREE.BufferGeometry(), P = new Float32Array((NS + 1) * (NA + 1) * 3), I = [];
    for (let i = 0; i < NS; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I);
    const m = add(geo, role, 0, 0, 0, mat ? {parent: g, material: mat, cast: false, recv: false} : {parent: g, mat: DS}); m.frustumCulled = false;
    m.userData.set = (k, s0, dent, fl) => {
      const pw = up ? 0.72 : lerp(0.36, 0.72, k);
      for (let i = 0; i <= NS; i++) { const s = lerp(s0, 1, i / NS), w = Math.max(0.01, SH.w(s, k)) + off, d = up ? SH.h(s) + off : SH.d(s, k) + off, y0 = SH.y(s, k); let x = SH.x(s, k) + (off ? off * 0.6 * s : 0);
        x += dent * 0.75 * Math.pow(cu(-s, 0.55), 1.2) * 1;
        for (let j = 0; j <= NA; j++) { const a = (j / NA) * Math.PI / 2, c = Math.pow(Math.max(0, Math.cos(a)), pw), sn = Math.pow(Math.max(0, Math.sin(a)), pw); const o = 3 * (i * (NA + 1) + j);
          let yy = up ? y0 + d * sn : y0 - d * sn; if (!up && fl > 0) yy += fl * 0.42 * sn * Math.max(0, Math.cos(1.4 * s)) * (0.7 + 0.3 * Math.sin(9 * s + 3 * j));
          P[o] = x + dent * 0.18 * Math.sin(5 * j) * cu(-s, 0.6); P[o + 1] = yy; P[o + 2] = side * w * c * (1 - dent * 0.25 * cu(-s, 0.6)); } }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    };
    return m;
  };
  // торец кормы и плоского носа (веер)
  const cap = (role, s, up) => { const n = 17, geo = new THREE.BufferGeometry(), P = new Float32Array((n + 1) * 3), I = []; for (let i = 0; i < n - 1; i++) I.push(0, i + 1, i + 2);
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I); const m = add(geo, role, 0, 0, 0, {parent: g, mat: DS}); m.frustumCulled = false;
    m.userData.set = (k, dent) => { const pw = up ? 0.72 : lerp(0.36, 0.72, k), w = Math.max(0.01, SH.w(s, k)), d = up ? SH.h(s) : SH.d(s, k), y0 = SH.y(s, k), x = SH.x(s, k) + (s < 0 ? dent * 0.75 : 0), dw = s < 0 ? 1 - dent * 0.25 : 1; P[0] = x; P[1] = y0; P[2] = 0;
      for (let i = 0; i < n; i++) { const a = i / (n - 1) * Math.PI, c = Math.cos(a), o = 3 * (i + 1); P[o] = x; P[o + 1] = y0 + (up ? 1 : -1) * d * Math.pow(Math.max(0, Math.sin(a)), pw); P[o + 2] = dw * w * Math.sign(c) * Math.pow(Math.abs(c), pw); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
    return m; };
  const hF = shell('orange', 1, false, 0), hB = shell('orange', -1, false, 0), cF = shell('orange2', 1, true, 0), cB = shell('orange2', -1, true, 0);
  const lH = shell('liner', -1, false, -0.05), lC = shell('liner', -1, true, -0.05); const capS = cap('orange', -1, false), capN = cap('orange', 1, false), capC = cap('orange2', -1, true);
  // привальный брус (тёмная резина) по борту
  const rims = [1, -1].map((side) => { const nr = 30, geo = new THREE.BufferGeometry(), P = new Float32Array((nr + 1) * 12), I = [];
    for (let i = 0; i < nr; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(I); const m = add(geo, 'fender', 0, 0, 0, {parent: g, mat: DS}); m.frustumCulled = false;
    m.userData.set = (k, dent) => { for (let i = 0; i <= nr; i++) { const s = lerp(-1, 1, i / nr), w = Math.max(0.01, SH.w(s, k)) * (1 - dent * 0.25 * cu(-s, 0.6)), x = SH.x(s, k) + dent * 0.75 * Math.pow(cu(-s, 0.55), 1.2) + (s > 0.99 ? 0.08 : s < -0.99 ? -0.08 : 0), y = SH.y(s, k);
      [[-0.06, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.06, 0.1]].forEach(([a, b], j) => { const o = i * 12 + j * 3; P[o] = x; P[o + 1] = y + b; P[o + 2] = side * Math.max(0.0, w + a); }); }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); };
    return m; });
  // пол и кресла
  box(4.0, 0.1, 1.5, 'floor', 0.35, -0.32, 0, {parent: g, r: 0.03});
  const seats = [], vests = [];
  for (let i = 0; i < 6; i++) for (const z of [-0.43, 0.43]) { const s = new THREE.Group(); s.position.set(-1.2 + i * 0.58, -0.27, z); g.add(s);
    box(0.36, 0.14, 0.42, 'seatB', 0, 0.12, 0, {parent: s, r: 0.03}); box(0.12, 0.62, 0.42, 'seatB', -0.2, 0.36, 0, {parent: s, r: 0.03}); box(0.03, 0.46, 0.08, 'belt', -0.125, 0.4, 0, {parent: s, r: 0.01, cast: false}); seats.push([s, i]);
    const v = box(0.24, 0.3, 0.3, 'vest', 0, 0, 0, {parent: g, r: 0.06}); vests.push([v, i, z]); }
  // двигатель, вал, винт в кольце
  const eng = new THREE.Group(); g.add(eng);
  { box(1.0, 0.6, 0.8, 'engine', -2.25, -0.35, 0, {parent: eng, r: 0.06}); box(0.8, 0.16, 0.56, 'engine2', -2.25, 0.03, 0, {parent: eng, r: 0.04}); for (let i = 0; i < 4; i++) cyl(0.08, 0.08, 0.16, 'belt', -2.55 + i * 0.2, 0.18, 0, {parent: eng, seg: 8});
    cyl(0.07, 0.07, 0.8, 'steel', -3.1, -0.55, 0, {parent: eng, seg: 8, rot: [0, 0, Math.PI / 2]}); add(new THREE.TorusGeometry(0.42, 0.08, 6, 16), 'fender', -3.4, -0.55, 0, {parent: eng, rot: [0, Math.PI / 2, 0]}); }
  const prop = new THREE.Group(); prop.position.set(-3.4, -0.55, 0); eng.add(prop); for (let i = 0; i < 3; i++) { const b = box(0.06, 0.36, 0.16, 'brass', 0, 0, 0, {parent: prop, r: 0.02}); b.rotation.x = i * 2.094; b.position.set(0, 0.18 * Math.cos(i * 2.094), 0.18 * Math.sin(i * 2.094)); }
  // рубка, люк, иллюминаторы на куполе
  const top = new THREE.Group(); g.add(top);
  box(1.15, 0.62, 1.05, 'orange2', -2.1, 1.18, 0, {parent: top, r: 0.14}); box(0.08, 0.26, 0.8, 'glassDark', -1.53, 1.24, 0, {parent: top, r: 0.03, cast: false}); box(0.7, 0.26, 0.06, 'glassDark', -2.1, 1.24, 0.54, {parent: top, r: 0.03, cast: false});
  cyl(0.03, 0.03, 0.7, 'steel', -2.4, 1.8, 0, {parent: top, seg: 6}); box(0.12, 0.12, 0.12, 'lampW', -2.4, 2.15, 0, {parent: top, r: 0.03, cast: false, mat: {emissive: 1, ei: 1.1}});
  const ports = []; for (let i = 0; i < 4; i++) { const x = -0.9 + i * 0.72, ss = x < 0 ? x / 3 : x / 3.95, sn = Math.pow(0.42 / SH.h(ss), 1 / 0.72), zz = SH.w(ss, 1) * Math.pow(Math.sqrt(1 - sn * sn), 0.72), m = cyl(0.13, 0.13, 0.1, 'glassDark', x, 0.42, zz - 0.01, {parent: g, seg: 12, rot: [Math.PI / 2 - 0.35, 0, 0], cast: false}); ports.push([m, x]); }
  // труба орошения по хребту и струи
  const sp = new THREE.Group(); g.add(sp); const jets = [], drops = []; const jm = new THREE.MeshBasicMaterial({color: '#e9f7ff', transparent: true, opacity: 0.75, depthWrite: false});
  const filmM = new THREE.MeshStandardMaterial({color: '#bfe9ff', transparent: true, opacity: 0.42, roughness: 0.15, flatShading: true, depthWrite: false, side: THREE.DoubleSide});
  const fF = shell('film', 1, true, 0.07, filmM), fB = shell('film', -1, true, 0.07, filmM); fF.renderOrder = fB.renderOrder = 4;
  for (let i = 0; i < 8; i++) for (const sd of [1, -1]) { const x = -1.35 + i * 0.52, h = SH.h(x / 3.6) + 0.1; const f = (u) => new THREE.Vector3(x, h + 1.15 * u - 2.35 * u * u - (h - 0.2) * u * u * u * 0.0, sd * (0.05 + 1.75 * u));
    const c = new THREE.CatmullRomCurve3([0, 0.25, 0.5, 0.75, 1].map(f)); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.028, 5), jm); m.userData.noLine = true; m.renderOrder = 8; sp.add(m); jets.push(m);
    for (let j = 0; j < 3; j++) { const d = add(new THREE.IcosahedronGeometry(0.06, 0), 'dropW', 0, 0, 0, {parent: sp, cast: false}); drops.push([d, f, (j + i * 0.37) / 3]); } }
  // баллоны под полом
  const tanks = []; for (let i = 0; i < 4; i++) { const t = new THREE.Group(); g.add(t); cyl(0.2, 0.2, 0.7, 'tankY', 0, 0, 0, {parent: t, seg: 12, rot: [0, 0, Math.PI / 2]}); for (const e of [-1, 1]) add(new THREE.SphereGeometry(0.2, 10, 8), 'tankY', e * 0.35, 0, 0, {parent: t}); cyl(0.05, 0.05, 0.14, 'steel', 0.6, 0, 0, {parent: t, seg: 6, rot: [0, 0, Math.PI / 2]}); tanks.push([t, i]); }
  // воздух: светлые бусины к двигателю
  const airs = []; for (let i = 0; i < 26; i++) airs.push(add(new THREE.IcosahedronGeometry(0.055, 1), 'airC', 0, 0, 0, {parent: g, cast: false, mat: {emissive: 1, ei: 0.5}}));
  const hh = rnd(77), aS = airs.map(() => [hh(), hh(), hh()]);
  const set = (q) => {
    const k = sm(q.sharp ?? 1), dent = q.dent ?? 0, fl = q.crush ?? 0, op = sm(q.open ?? 0), s0 = lerp(-1, 0.72, op), t = q.t ?? 0;
    hF.userData.set(k, s0, dent, fl); hB.userData.set(k, -1, dent, fl); lH.visible = lC.visible = op > 0.01; if (op > 0.01) { lH.userData.set(1, -0.98, 0, 0); lC.userData.set(1, -0.98, 0, 0); } capS.userData.set(k, dent); capN.userData.set(k, 0); rims.forEach((r) => r.userData.set(k, dent));
    const cn = q.can ?? 1, ck = sm(cn), cy = 13 * Math.pow(1 - ck, 1.5); const cv = cn > 0.004;
    for (const m of [cF, cB, capC, top]) { m.visible = cv; m.position.y = cy; } cF.userData.set(1, s0, 0, 0); cB.userData.set(1, -1, 0, 0); capC.userData.set(1, 0);
    ports.forEach(([m, x]) => { const v = cl((x - SH.x(s0, 1)) / 0.3 - 0.4); m.visible = cv && v > 0.01; m.scale.setScalar(Math.max(0.01, v)); m.position.y = 0.42 + cy; });
    const st = q.seat ?? 1; seats.forEach(([s, i]) => { s.rotation.y = Math.PI * sm(cl(st * 1.9 - i * 0.18)); });
    const ts = q.toss ?? -1; vests.forEach(([v, i, z], n) => { v.visible = ts > -0.5; if (!v.visible) return; const x0 = -1.2 + i * 0.58, kk = sm(cl(ts * 1.5 - (5 - i) * 0.06)); v.position.set(lerp(x0 + (st > 0.5 ? 0.02 : 0.02), 2.15 + 0.16 * (n % 4) - 0.1 * i * 0.6, kk), 0.12 + 0.9 * Math.sin(Math.PI * kk) + 0.12 * (n % 3) * kk, lerp(z, z * 0.55, kk)); v.rotation.set(kk * (2 + n), kk * n * 0.7, -kk * (3 + 0.5 * n)); });
    const ek = sm(q.eng ?? 1); eng.visible = (q.eng ?? 1) > 0.004; eng.position.set(-5.5 * (1 - ek), -2.6 * (1 - ek) * (ek < 1 ? 1 : 0), 0); prop.rotation.x = t * 9 * (q.pr ?? 1);
    const s = cl(q.spray ?? 0); sp.visible = s > 0.01; fF.visible = fB.visible = s > 0.01; filmM.opacity = 0.42 * s; jm.opacity = 0.7 * s; if (s > 0.01) { fF.userData.set(1, Math.max(s0, -0.97), 0, 0); fB.userData.set(1, -0.97, 0, 0);
      jets.forEach((m, i) => { m.visible = !(op > 0.02 && i % 2 === 0); m.scale.set(1, 1, 1); m.geometry.setDrawRange(0, Math.floor(14 * sm(cl(s * 1.6 - 0.05 * (i >> 1)))) * 30); }); drops.forEach(([d, f, o], i) => { const u = (t * 0.9 + o) % 1; d.visible = s > 0.6 && !(op > 0.02 && Math.floor(i / 3) % 2 === 0); d.position.copy(f(u)); d.scale.setScalar(0.7 + 0.6 * u); }); }
    const tk = q.tank ?? 0; tanks.forEach(([m, i]) => { const e = sm(cl(tk * 1.6 - i * 0.2)); m.visible = e > 0.004; m.position.set(-1.0 + i * 1.0 + 0 * e, -0.58 - 0.0 * (1 - e), 0.42 + 3.0 * (1 - e)); m.scale.setScalar(Math.max(0.01, e)); });
    const ar = cl(q.air ?? 0); airs.forEach((m, i) => { const [a, b, c] = aS[i], u = (t * 0.32 + a) % 1; m.visible = ar > 0.02; const x0 = -1.2 + 3.4 * b, fr = cl(q.airT ?? 0); const x = lerp(lerp(x0, -1 + 3 * b, fr), -1.9, u), y = lerp(lerp(0.35 + 0.35 * c, -0.5, fr), -0.05, u) + lerp(0.25, 0.75, fr) * Math.sin(Math.PI * u); m.position.set(x, y, 0.15 + 0.5 * c); m.scale.setScalar(Math.max(0.01, ar * Math.sin(Math.PI * Math.min(1, u * 1.02)) * 1.3)); });
  };
  return {g, set};
}

export function build(scene, sky) {
  const K = makeKit(scene, {orange: '#ee6a28', orange2: '#f78f3c', fender: '#2b3038', floor: '#e9e4d8', liner: '#f4ead6', seatB: '#3a7fbb', belt: '#f2c230', vest: '#f2c230', engine: '#59626e', engine2: '#3a4250', steel: '#aab2ba', brass: '#d8a94a', lampW: '#fff3c0',
    dropW: '#eaf8ff', tankY: '#3f9fd8', airC: '#ffffff', film: '#bfe9ff', legC: '#e2b13c', legD: '#c98f2c', deckC: '#8d949c', deckD: '#5b636d', mod1: '#d8d2c4', mod2: '#4f8a9a', mod3: '#c9553c', mod4: '#e8e2d2', derr: '#c4473a', rampC: '#e9c548', splW: '#eef8fd', cable: '#30343a', bodyH: '#f2efe6', bandH: '#4a7fa0', heliR: '#c8423a', lvl: '#f2c230', arr: '#ffd54a', windC: '#f4f7fb'});
  const {add, box, cyl, cloud, M} = K, DS = {side: THREE.DoubleSide};
  // ── вода: тёмная даль, срез, поверхность
  { const g = new THREE.PlaneGeometry(800, 300, 4, 120); g.translate(0, -150, 0); const p = g.attributes.position, c = [], a = new THREE.Color('#2f86ab'), b = new THREE.Color('#0c2a45'); for (let i = 0; i < p.count; i++) { const col = a.clone().lerp(b, Math.pow(cl(-p.getY(i) / 26), 0.7)); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false})); m.position.set(0, -0.6, -40); scene.add(m); const fl = new THREE.Mesh(new THREE.PlaneGeometry(900, 420), new THREE.MeshBasicMaterial({color: '#2b6d92', transparent: true, depthWrite: false})); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -1.2, -249); fl.userData.noLine = m.userData.noLine = true; scene.add(fl); }
  const NXS = 520, XS0 = -130, XS1 = 130, sliceG = new THREE.BufferGeometry();
  { const P = [], I = [], c = [], a = new THREE.Color('#5fb0cf'), b = new THREE.Color('#1d5f86'); for (let i = 0; i <= NXS; i++) { const x = XS0 + (XS1 - XS0) * i / NXS; P.push(x, 0, 0.05, x, -7, 0.05); c.push(a.r, a.g, a.b, b.r, b.g, b.b); }
    for (let i = 0; i < NXS; i++) { const q = 2 * i; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } sliceG.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sliceG.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sliceG.setIndex(I); const lo = new THREE.PlaneGeometry(260, 60, 1, 6); lo.translate(0, -37, 0.05); const lp = lo.attributes.position, lc = [], e = new THREE.Color('#0f3354'); for (let i = 0; i < lp.count; i++) { const k = b.clone().lerp(e, Math.pow(cl((-7 - lp.getY(i)) / 14), 0.8)); lc.push(k.r, k.g, k.b); } lo.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3)); const lm = new THREE.Mesh(lo, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.25, depthWrite: false})); lm.renderOrder = 5; lm.userData.noLine = true; scene.add(lm); }
  const slice = new THREE.Mesh(sliceG, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide})); slice.renderOrder = 5; slice.userData.noLine = true; slice.frustumCulled = false; scene.add(slice);
  const edgeG = new THREE.BufferGeometry(); { const I = []; for (let i = 0; i < NXS; i++) { const q = 2 * i; I.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } edgeG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((NXS + 1) * 6), 3)); edgeG.setIndex(I); }
  const edge = new THREE.Mesh(edgeG, new THREE.MeshBasicMaterial({color: '#dff3fb', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide})); edge.renderOrder = 6; edge.frustumCulled = false; edge.userData.noLine = true; scene.add(edge);
  const surfG = new THREE.PlaneGeometry(520, 380, 208, 90); surfG.rotateX(-Math.PI / 2); surfG.translate(0, 0, -190);
  { const p = surfG.attributes.position; for (let i = 0; i < p.count; i++) { const u = -p.getZ(i) / 380; p.setZ(i, -380 * Math.pow(u, 1.8)); const x = p.getX(i) / 260; p.setX(i, 260 * Math.sign(x) * Math.pow(Math.abs(x), 1.4)); } }
  const surf = new THREE.Mesh(surfG, new THREE.MeshStandardMaterial({color: '#4a93b8', transparent: true, opacity: 0.88, roughness: 0.35, metalness: 0.05, depthWrite: false, side: THREE.DoubleSide, flatShading: true})); surf.renderOrder = 3; surf.userData.noLine = true; surf.frustumCulled = false; scene.add(surf);
  // лучи света под водой и медленная взвесь
  const rays = [], rr0 = rnd(17); for (let i = 0; i < 16; i++) { const x = -26 + i * 4.6 + 2 * rr0(), g = new THREE.BufferGeometry(), w0 = 0.5 + 0.7 * rr0(), w1 = w0 * 2.6, L = 14 + 8 * rr0(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, -0.7, 0, x + w0, -0.7, 0, x - 5 + w1, -L, 0, x - 5, -L, 0], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([0.16, 0.24, 0.26, 0.16, 0.24, 0.26, 0, 0, 0, 0, 0, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false})); m.position.z = -18 - i % 3; m.userData.noLine = true; m.renderOrder = 1; scene.add(m); rays.push(m); }
  // ── платформа
  for (const [x, z] of [[-10.2, -2.4], [-26, -2.4], [-10.2, -14], [-26, -14]]) { cyl(1.15, 1.35, 75, 'legC', x, 16.5 - 37.5, z, {seg: 14}); for (const y of [3, 9]) cyl(1.32, 1.32, 0.5, 'legD', x, y, z, {seg: 14}); }
  const bar = (a, b, r, role) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), m = cyl(r, r, L, role, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, {seg: 8}); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return m; };
  for (const z of [-2.4, -14]) { for (const [y0, y1] of [[2, 15], [-14, 1]]) { bar([-11.2, y0, z], [-25, y1, z], 0.32, 'legC'); bar([-25, y0, z], [-11.2, y1, z], 0.32, 'legC'); } bar([-11.2, 1.6, z], [-25, 1.6, z], 0.36, 'legC'); }
  box(21, 1.6, 15.5, 'deckC', -18.4, 17.2, -8.2, {r: 0.08}); box(21.3, 0.35, 15.8, 'legC', -18.4, 17.85, -8.2, {r: 0.05});
  for (let i = 0; i < 9; i++) box(0.2, 1.3, 0.3, 'deckD', -27.5 + i * 2.3, 17.1, -0.38, {r: 0.03, cast: false});
  const mod = (w, h, d, role, x, z, y = 18) => { box(w, h, d, role, x, y + h / 2, z, {r: 0.08}); const n = Math.floor(w / 1.1), m = Math.floor(h / 1.5); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) box(0.55, 0.6, 0.1, 'glassDark', x - w / 2 + (i + 0.5) * w / n, y + 0.95 + j * 1.45, z + d / 2 + 0.05, {r: 0.03, cast: false, mat: {emissive: 1, win: 1, ei: 0.5}}); };
  mod(6, 6, 5, 'mod4', -24.5, -5); mod(5, 3.4, 5, 'mod2', -18.6, -5); mod(4.2, 4.6, 4, 'mod3', -14.4, -11.5); mod(6, 4.4, 4, 'mod1', -21, -12); box(5.6, 0.4, 5.6, 'deckD', -25, 24.4, -5, {r: 0.05}); cyl(2.6, 2.6, 0.3, 'hbase', -25, 24.75, -5, {seg: 8, material: M('mod2')});
  for (const x of [-19.8, -18.6, -17.4]) cyl(0.5, 0.5, 2.6, 'steel', x, 22.7, -5.2, {seg: 12});
  { const X = -17, Z = -9.5, B = 2.0, H0 = 21, Hh = 13; for (const sx of [-1, 1]) for (const sz of [-1, 1]) bar([X + sx * B, H0 - 3, Z + sz * B], [X + sx * 0.5, H0 + Hh, Z + sz * 0.5], 0.17, 'derr');
    for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, wa = lerp(B, 0.5, a), wb = lerp(B, 0.5, b), ya = lerp(H0 - 3, H0 + Hh, a), yb = lerp(H0 - 3, H0 + Hh, b); for (const sz of [-1, 1]) { bar([X - wa, ya, Z + sz * wa], [X + wb, yb, Z + sz * wb], 0.1, 'derr'); bar([X + wa, ya, Z + sz * wa], [X - wb, yb, Z + sz * wb], 0.1, 'derr'); } } box(1.6, 0.5, 1.6, 'derr', X, H0 + Hh + 0.2, Z, {r: 0.05}); }
  // кран
  const TIP = [EX, 44, ZB]; cyl(0.7, 0.8, 7, 'legC', -10.2, 21.5, -10, {seg: 12}); box(2.4, 1.8, 2, 'mod4', -10.2, 25.6, -10, {r: 0.1});
  { const a = new THREE.Vector3(-9.6, 26, -9.8), b = new THREE.Vector3(...TIP); for (const o of [[0, 0.45], [0, -0.45]]) bar([a.x, a.y + o[1], a.z], [b.x, b.y + o[1] * 0.3, b.z], 0.12, 'rampC'); for (let i = 0; i < 12; i++) { const u = i / 12, v = (i + 1) / 12, p = a.clone().lerp(b, u), r = a.clone().lerp(b, v), s = i % 2 ? 1 : -1; bar([p.x, p.y + s * 0.45 * (1 - 0.7 * u), p.z], [r.x, r.y - s * 0.45 * (1 - 0.7 * v), r.z], 0.06, 'rampC'); } bar([-10.6, 26.5, -10], [-10.6, 31, -10], 0.15, 'legC'); bar([-10.6, 31, -10], [-1, 33.6, -4.9], 0.05, 'cable'); }
  // ── горка: два рельса с роликами, растёт из палубы вниз; опоры
  const ramp = new THREE.Group(); ramp.position.set(E[0] - D[0] * 9, E[1] - D[1] * 9, ZB); ramp.rotation.z = -TH; scene.add(ramp);
  for (const z of [-0.62, 0.62]) box(9, 0.22, 0.2, 'rampC', 4.5, -0.13, z, {parent: ramp, r: 0.04}); for (let i = 0; i < 12; i++) cyl(0.1, 0.1, 1.2, 'steel', 0.5 + i * 0.73, -0.15, 0, {parent: ramp, seg: 8, rot: [Math.PI / 2, 0, 0]});
  const legsR = new THREE.Group(); scene.add(legsR); for (const s of [-8.2, -5, -2.3]) for (const z of [-0.62, 0.62]) { const x = E[0] + D[0] * s, y = E[1] + D[1] * s - 0.3; box(0.2, y - 17.9, 0.2, 'legC', x, (y + 17.9) / 2, ZB + z, {parent: legsR, r: 0.03}); }
  // ── шлюпбалки и тросы
  const dav = new THREE.Group(); scene.add(dav); box(8.6, 0.4, 0.5, 'legC', -5.6, 21.2, ZB, {parent: dav, r: 0.05}); box(0.45, 3.4, 0.5, 'legC', -9.4, 19.6, ZB, {parent: dav, r: 0.05}); bar([-9.3, 18.6, ZB], [-6.2, 21, ZB], 0.14, 'legC'); dav.add(scene.children[scene.children.length - 1]);
  for (const x of [-6.6, -2.6]) cyl(0.32, 0.32, 0.3, 'fender', x, 20.85, ZB, {parent: dav, seg: 12, rot: [Math.PI / 2, 0, 0]});
  const cabs = [0, 1, 2].map(() => cyl(0.045, 0.045, 1, 'cable', 0, 0, 0, {seg: 6, cast: false}));
  const cable = (m, a, b, on) => { m.visible = on; if (!on) return; const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = Math.max(0.01, d.length()); m.scale.set(1, L, 1); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  // ── шлюпка
  const boat = makeBoat(K, scene), B = boat.g;
  // ── огонь: гранёные языки
  const flameG = (r, h) => { const g = new THREE.ConeGeometry(r, h, 6, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + 0.5; const bl = 1 + 0.55 * Math.sin(v * Math.PI) * (1 - v); p.setX(i, p.getX(i) * bl + 0.18 * h * v * v * Math.sin(v * 4)); p.setZ(i, p.getZ(i) * bl); } g.translate(0, h / 2, 0); return g; };
  const fO = new THREE.MeshBasicMaterial({color: '#f4661c'}), fY = new THREE.MeshBasicMaterial({color: '#ffc53a'}), fg1 = flameG(0.5, 2.0), fg2 = flameG(0.3, 1.25);
  const flame = (x, y, z, s, seed) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const a = new THREE.Mesh(fg1, fO), b = new THREE.Mesh(fg2, fY); b.position.z = 0.32; g.add(a, b); return {g, a, b, s, seed}; };
  const doF = (f, t, on) => { f.g.visible = on > 0.01; const w = 1 + 0.16 * Math.sin(t * 5.1 + f.seed * 7) + 0.1 * Math.sin(t * 8.3 + f.seed * 3); f.g.scale.set(f.s * (0.6 + 0.4 * on), f.s * w * Math.max(0.01, on), f.s * (0.6 + 0.4 * on)); f.g.rotation.y = f.seed * 2 + 0.25 * Math.sin(t * 2.2 + f.seed); f.a.rotation.z = 0.08 * Math.sin(t * 4 + f.seed * 5); };
  const fr = rnd(31), sea = [], plat = [];
  for (let i = 0; i < 46; i++) { const a = fr() * Math.PI * 2, r = 1 + fr() * 1.0; const x = FX + Math.cos(a) * (4.6 + 4.2 * (r - 1) * 1.6), z = -7.2 + Math.sin(a) * (4.2 + 3.2 * (r - 1)); if (z > -0.55 || (Math.abs(x - FX) < 4.7 && z > -3.6)) continue; sea.push(flame(x, 0.02, z, 0.8 + 0.9 * fr(), i + 1)); }
  for (const [x, z, s] of [[12.0, -1.2, 0.95], [11.0, -2.2, 1.3], [22.2, -1.1, 0.9], [23.3, -2.3, 1.35], [9.6, -1.4, 1.0], [24.6, -1.3, 1.0], [12.9, -3.4, 1.1], [21.3, -3.6, 1.15]]) sea.push(flame(x, 0.02, z, s, x));
  for (const [x, y, z, s] of [[-15, 22.4, -9.6, 1.7], [-13.6, 22.4, -10, 1.3], [-18, 21.3, -3.4, 1.2], [-16.6, 18, -2.4, 1.3], [-19.4, 21.3, -3.6, 0.9], [-12.6, 18, -3.4, 1.0], [-21.5, 22.3, -11, 1.3]]) plat.push(flame(x, y, z, s, x + z));
  const glow = new THREE.PointLight('#ff8a3a', 0, 34, 1.3); glow.position.set(FX, 6, 8); scene.add(glow);
  // нефть: тёмное пятно
  const oil = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshBasicMaterial({color: '#1d1a1c', transparent: true, opacity: 0.72, depthWrite: false})); oil.rotation.x = -Math.PI / 2; oil.position.set(FX, 0.14, -9.2); oil.renderOrder = 4; scene.add(oil);
  // дым: мягкие спрайты
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; { const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }
  const stx = new THREE.CanvasTexture(cv); const puff = (col) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: stx, color: col, transparent: true, depthWrite: false, fog: false})); m.userData.noLine = true; m.renderOrder = 7; scene.add(m); return m; };
  const smP = Array.from({length: 26}, () => puff('#4a4448')), smF = Array.from({length: 22}, () => puff('#3d383c'));
  // ── всплеск: лепестки воды и пена
  const sr = rnd(9); const spk = Array.from({length: 34}, (_, i) => { const m = add(new THREE.ConeGeometry(0.2, 1.7, 5), 'splW', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.25}}); return {m, a: i / 34 * Math.PI * 2 + sr() * 0.2, v: 5.2 + 4.2 * sr(), r: 1.2 + 1.9 * sr(), s: 0.6 + 0.8 * sr()}; });
  const spd = Array.from({length: 46}, () => { const m = add(new THREE.IcosahedronGeometry(0.13, 0), 'splW', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.25}}); return {m, a: sr() * 6.28, v: 5 + 6.5 * sr(), r: 0.8 + 3.6 * sr(), s: 0.6 + sr()}; });
  const foamM = new THREE.MeshBasicMaterial({color: '#f2fafd', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide}); const foam = new THREE.Mesh(new THREE.RingGeometry(0.62, 1, 34), foamM); foam.rotation.x = -Math.PI / 2; foam.renderOrder = 6; foam.userData.noLine = true; scene.add(foam);
  const splash = (ts, x, amp) => { const on = ts > 0 && ts < 2.4; for (const p of spk) { const y = (0.72 * p.v * ts * amp - 0.5 * G * 1.25 * ts * ts); p.m.visible = on && y > -1.2; if (!p.m.visible) continue; const r = (0.9 + p.r * ts) * (0.8 + 0.2 * amp); p.m.position.set(x + r * Math.cos(p.a) * 1.35, y, ZB + r * Math.sin(p.a) * 0.7 - 0.2); const vy = 0.72 * p.v * amp - G * 1.25 * ts; p.m.rotation.set(0.25 * Math.sin(p.a), 0, -Math.atan2(p.r * Math.cos(p.a), Math.abs(vy) + 1) + (vy < 0 ? Math.PI : 0) * sm(cl(-vy / 2))); p.m.scale.setScalar(p.s * sm(cl(ts * 9)) * (1 - 0.85 * cl(ts / 1.9))); }
    for (const p of spd) { const y = 0.75 * p.v * ts * amp - 0.5 * G * 1.25 * ts * ts; p.m.visible = on && y > -0.3; if (p.m.visible) { p.m.position.set(x + p.r * ts * Math.cos(p.a) * 1.3, y, ZB + p.r * ts * Math.sin(p.a) * 0.7); p.m.scale.setScalar(p.s * sm(cl(ts * 6))); } }
    foam.visible = ts > 0 && ts < 5; const fr2 = 1.4 + 1.5 * Math.sqrt(Math.max(0, ts)) * amp; foam.scale.set(fr2 * 1.5, fr2 * 0.42, 1); foam.position.set(x, 0.12, ZB - 0.55); foamM.opacity = 0.6 * cl(1 - ts / 5) * cl(ts * 6); };
  // пузыри за шлюпкой под водой
  const bub = Array.from({length: 60}, (_, i) => { const m = add(new THREE.IcosahedronGeometry(0.1, 1), 'splW', 0, 0, 0, {cast: false, mat: {emissive: 1, ei: 0.35}}); return {m, w: 0.02 + 2.3 * i / 60, dx: (sr() - 0.5) * 1.2, dz: (sr() - 0.5) * 1.2, s: 0.5 + 1.2 * sr(), v: 1.1 + 1.2 * sr()}; });
  // ── линейка, дом-мерка, вертолёт, ветер
  const rul = box(0.4, 1, 0.16, 'lvl', 8.6, 0, ZB, {r: 0.03, cast: false}); const tick = []; for (let y = 5; y <= 30; y += 5) tick.push(box(1.2, 0.16, 0.16, 'lvl', 8.6, y, ZB + 0.02, {r: 0.02, cast: false}));
  const m40 = box(2.2, 0.26, 0.2, 'heliR', 8.6, 20, ZB + 0.04, {r: 0.03, cast: false}), m67 = box(2.2, 0.26, 0.2, 'heliR', 8.6, 33.4, ZB + 0.04, {r: 0.03, cast: false});
  const house = new THREE.Group(); scene.add(house); house.position.set(15, 0, -11); box(8.4, 33, 6, 'bodyH', 0, 16.5, 0, {parent: house, r: 0.05}); box(9.6, 6, 7.4, 'stone', 0, -2.4, 0, {parent: house, r: 0.1}); box(8.8, 0.5, 6.4, 'bandH', 0, 33.2, 0, {parent: house, r: 0.05}); box(2.4, 1.2, 2, 'mod1', -1.5, 34, 0, {parent: house, r: 0.05});
  { const wg = new THREE.BoxGeometry(0.85, 0.8, 0.12), im = new THREE.InstancedMesh(wg, M('glassDark', {emissive: 1, win: 1, ei: 0.35}), 22 * 5), mt = new THREE.Matrix4(); let n = 0; for (let j = 0; j < 22; j++) for (let i = 0; i < 5; i++) im.setMatrixAt(n++, mt.makeTranslation(-3.2 + i * 1.6, 1.0 + j * 1.45, 3.05)); im.frustumCulled = false; house.add(im); }
  const heli = new THREE.Group(); scene.add(heli); { const b = new THREE.SphereGeometry(1, 12, 8); b.scale(1.7, 0.95, 0.9); add(b, 'heliR', 0, 0, 0, {parent: heli}); const w = new THREE.SphereGeometry(0.8, 12, 8); w.scale(1, 0.8, 0.98); add(w, 'glassDark', 0.95, 0.12, 0, {parent: heli}); box(3.4, 0.4, 0.3, 'heliR', -2.9, 0.25, 0, {parent: heli, r: 0.08}); box(0.6, 1.2, 0.12, 'bodyH', -4.5, 0.75, 0, {parent: heli, r: 0.05}); cyl(0.12, 0.16, 0.6, 'fender', 0, 1.15, 0, {parent: heli, seg: 8}); for (const z of [-0.7, 0.7]) box(2.4, 0.1, 0.12, 'fender', 0.1, -1.2, z, {parent: heli, r: 0.03}); for (const x of [-0.6, 0.8]) for (const z of [-0.65, 0.65]) box(0.09, 0.5, 0.09, 'fender', x, -0.95, z, {parent: heli, r: 0.02}); }
  const rot = new THREE.Group(); rot.position.y = 1.5; heli.add(rot); const rd = new THREE.Mesh(new THREE.CircleGeometry(3.6, 30), new THREE.MeshBasicMaterial({color: '#39404a', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide})); rd.rotation.x = -Math.PI / 2; rd.userData.noLine = true; rot.add(rd); box(7.0, 0.07, 0.24, 'fender', 0, 0.05, 0, {parent: rot, r: 0.02}); box(0.24, 0.07, 7.0, 'fender', 0, 0.05, 0, {parent: rot, r: 0.02});
  const winds = [0, 1, 2].map((i) => { const m = add(arrowGeo(3.2, 1.0), 'windC', 0, 0, 0, {cast: false, mat: DS}); m.rotation.y = Math.PI; m.renderOrder = 9; return m; });
  const kick = add(arrowGeo(2.6, 0.9), 'arr', 0, 0, 0, {cast: false, mat: DS}); kick.renderOrder = 9;
  const down = add(arrowGeo(1.7, 0.8), 'arr', 0, 0, 0, {cast: false, mat: DS}); down.rotation.z = -Math.PI / 2; down.renderOrder = 9;
  const inA = add(arrowGeo(1.7, 0.7), 'dropW', 0, 0, 0, {cast: false, mat: DS}); inA.rotation.z = Math.PI / 2; inA.renderOrder = 9;
  // ── дальние платформы и облака
  for (const [x, z, s] of [[-70, -230, 1.3], [62, -260, 1.5]]) { for (const dx of [-3, 3]) box(0.8 * s, 9 * s, 0.8 * s, 'deckC', x + dx * s, 4.4 * s, z, {r: 0.05, cast: false}); box(9 * s, 1.6 * s, 6, 'deckC', x, 9 * s, z, {r: 0.05, cast: false}); box(3 * s, 3 * s, 4, 'mod4', x - 2 * s, 11 * s, z, {r: 0.05, cast: false}); add(new THREE.ConeGeometry(1.1 * s, 8 * s, 4), 'derr', x + 2 * s, 13.6 * s, z, {cast: false}); }
  const clouds = [cloud(sky, -70, 62, -300, 6, 81), cloud(sky, 14, 78, -340, 6.4, 82), cloud(sky, 80, 56, -310, 5, 83), cloud(sky, -20, 44, -330, 4.4, 84), cloud(sky, 40, 110, -330, 6, 85)];

  const animate = (q) => {
    const t = q.t ?? 0, A = 0.9 * (q.wave ?? 0.3), loc = Math.round(q.loc ?? 0);
    scene.fog.near = 90; scene.fog.far = 420;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.1 * i); });
    { const p = surfG.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, WAVE(A, p.getX(i), z, t) * cl(1 - (-z - 40) / 160)); } p.needsUpdate = true; surfG.computeVertexNormals();
      const s = sliceG.attributes.position, e = edgeG.attributes.position; for (let i = 0; i <= NXS; i++) { const x = s.getX(2 * i), y = WAVE(A, x, 0, t); s.setY(2 * i, y); e.setXYZ(2 * i, x, y + 0.02, 0.1); e.setXYZ(2 * i + 1, x, y - 0.09, 0.1); } s.needsUpdate = true; e.needsUpdate = true; }
    rays.forEach((m, i) => { m.material.opacity = 0.65 + 0.35 * Math.sin(t * 0.5 + i * 1.9); m.position.x = 0.8 * Math.sin(t * 0.25 + i); });
    // положение шлюпки
    let x, y, a, w = 0, ts = -1; const flat = (q.flat ?? 0) > 0.5;
    if (loc === 1) { const sw = q.sw ?? 0; x = -4.6 + sw; y = (q.hy ?? 15) + 0.12 * sw * sw; a = -2.2 * sw; }
    else if (loc === 2) { const t2 = q.tau2 ?? 0; [x, y, a] = track2(t2); ts = t2 - TD; }
    else { const tau = q.tau ?? 20; [x, y, a] = track(tau, flat); ts = tau - TW; y += q.lift ?? 0; }
    w = loc === 1 ? 0 : ts; const fk = sm(cl((w - (flat ? 1.0 : 3.0)) / 1.2)); // насколько держится на волне
    const wx = x + (q.dx ?? 0); y += fk * 0.85 * WAVE(A, wx, ZB, t); a += fk * 57.3 * 0.6 * A * (0.62 * 0.42 * Math.cos(0.42 * wx - 1.3 * t));
    B.position.set(wx, y, ZB); B.rotation.set(Math.PI * (q.roll ?? 0) + fk * 0.05 * Math.sin(t * 1.1), 0, a * Math.PI / 180, 'ZYX'); B.scale.setScalar(1);
    boat.set(q); B.updateMatrixWorld();
    // горка, шлюпбалки, тросы
    const rk = sm(q.ramp ?? 1); ramp.visible = legsR.visible = rk > 0.01; ramp.scale.set(Math.max(0.01, rk), 1, 1); legsR.children.forEach((m, i) => { const v = sm(cl(rk * 3 - (i >> 1) * 0.9)); m.visible = v > 0.01; m.scale.y = Math.max(0.01, v); });
    dav.visible = (q.dav ?? 0) > 0.5; const V1_ = new THREE.Vector3(-2, 0.05, 0).applyMatrix4(B.matrixWorld), V2_ = new THREE.Vector3(2, 0.05, 0).applyMatrix4(B.matrixWorld), cb = q.cab ?? 0;
    if (loc === 1) { cable(cabs[0], [-6.6, 20.85, ZB], V1_.toArray(), true); cable(cabs[1], [-2.6, 20.85, ZB], V2_.toArray(), true); }
    else { const up = 14 * (1 - cb); cable(cabs[0], [V1_.x, 60, ZB], [V1_.x, V1_.y + up, ZB], cb > 0.01); cable(cabs[1], [V2_.x, 60, ZB], [V2_.x, V2_.y + up, ZB], cb > 0.01); }
    { const t2 = q.tau2 ?? 0, yb = loc === 2 && t2 <= 0 ? y + 1.25 : 35.6 + 0.0; cable(cabs[2], TIP, [EX, yb, ZB], loc === 2 || (q.hookc ?? 1) > 0.5); }
    // пожар на платформе и дым
    const pf = cl(q.pf ?? 1); plat.forEach((f) => doF(f, t, pf)); smP.forEach((m, i) => { const u = (t * 0.075 + i / smP.length) % 1; m.visible = pf > 0.02; m.position.set(-15.5 + (i % 3) * 1.4 - 9 * u * u * 2 - 3 * u, 23.5 + 24 * u, -10 + (i % 4)); m.scale.setScalar(3 + 11 * u); m.material.opacity = 0.62 * pf * Math.sin(Math.PI * Math.min(1, u * 1.0)) ** 0.8; m.material.rotation = i + u; });
    // нефть горит
    const fi = cl(q.fire ?? 0); sea.forEach((f, i) => { doF(f, t, sm(cl(fi * 1.7 - 0.7 * Math.abs(f.g.position.x - FX) / 10 * 0.6 - 0.02 * (i % 9)))); f.g.position.y = WAVE(A, f.g.position.x, f.g.position.z, t) - 0.02; });
    oil.visible = fi > 0.01; const ok = sm(cl(fi * 1.6)); oil.scale.set(11.5 * ok, 8.4 * ok, 1); glow.intensity = 120 * fi * (1 + 0.08 * Math.sin(t * 6));
    smF.forEach((m, i) => { const u = (t * 0.11 + i / smF.length) % 1; m.visible = fi > 0.05; m.position.set(FX + ((i * 7.3) % 17) - 8.5 - 2.5 * u, 2.2 + 11 * u, -9 - (i % 4)); m.scale.setScalar(2.6 + 5.5 * u); m.material.opacity = 0.5 * fi * Math.sin(Math.PI * u); });
    // всплеск и пузыри
    const w2 = ts; if (!flat && w2 > 2.35) splash(w2 - 2.35, 14.6, 0.55); else splash(w2, EX + (flat ? 0.3 : 0.4), flat ? 1.0 : 0.95);
    bub.forEach((b) => { const u = w2 - b.w; const on = !flat && loc !== 1 && u > 0.05 && u < 3.4; b.m.visible = on; if (!on) return; const p = dive(b.w); const yy = p[1] + b.dx * 0.6 + b.v * u; b.m.visible = yy < -0.25; b.m.position.set(p[0] - 1.2 + b.dx + 0.15 * Math.sin(3 * t + b.s * 9), yy, ZB + b.dz + 1.0); b.m.scale.setScalar(b.s * sm(cl(u * 5)) * cl((-0.25 - yy) * 2)); });
    // линейка, дом, вертолёт
    const rr = q.ruler ?? 0; rul.visible = rr > 0.01; const L = Math.max(0.01, 33.4 * rr); rul.scale.y = L; rul.position.y = L / 2; tick.forEach((m, i) => { m.visible = rr > 0.01 && (i + 1) * 5 < L; }); { const v = sm(cl((L - 20) / 1.5)); m40.visible = v > 0.01; m40.scale.setScalar(Math.max(0.01, v)); const v2 = sm(cl((L - 32.4) / 1)); m67.visible = v2 > 0.01; m67.scale.setScalar(Math.max(0.01, v2)); }
    const hs = q.house ?? 0; house.visible = hs > 0.004; house.position.y = -48 * (1 - sm(hs));
    const he = q.heli ?? 0; heli.visible = he > 0.004; heli.position.set(lerp(-14, 13.5, sm(he)), 9.8 + 0.25 * Math.sin(t * 1.4), -4.5); heli.rotation.set(0, -0.35, -0.22 * Math.sin(Math.PI * cl(he)) + 0.02 * Math.sin(t * 2)); rot.rotation.y = t * 7.3;
    // стрелки
    const wi = sm(q.wind ?? 0); winds.forEach((m, i) => { m.visible = wi > 0.01; m.scale.setScalar(Math.max(0.01, wi)); m.position.set(0.7 - i * 0.5 - 1.1 * ((t * 0.9 + i * 0.33) % 1), [15.4, 13.6, 8.6][i], 0.6); });
    const kk = sm(q.kick ?? 0); kick.visible = kk > 0.01; kick.scale.setScalar(Math.max(0.01, kk)); kick.position.set(wx - 1.6 + 0.25 * Math.sin(t * 5), y + 1.35, ZB); kick.rotation.x = -0.9;
    const dk = sm(q.down ?? 0); down.visible = dk > 0.01; down.scale.setScalar(Math.max(0.01, dk)); down.position.set(wx - 2.25, y - 1.15 + 0.12 * Math.sin(t * 4), ZB + 1.1);
    const ik = sm(q.intake ?? 0); inA.visible = ik > 0.01; inA.scale.setScalar(Math.max(0.01, ik)); inA.position.set(wx - 0.8, y - 3.1 + 0.25 * ((t * 1.1) % 1), ZB + 1.1);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
