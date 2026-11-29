// @ts-nocheck
// Мир «Топ-5 самых больших радиотелескопов» (30.11, по образцу truby): долина в ряд (1 ед. = 25 м).
// Эффельсберг 100 м · Грин-Бэнк 100×110 м · Аресибо 305 м (платформа 900 т рухнула в 2020) · FAST 500 м (4450 панелей) · РАТАН-600 кольцо 576 м (895 щитов).
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

const K = 1 / 25;
export const PITS = [
  {key: 'b3', x: -18, z: -14, R: 305 * K / 2, D: 1.6, rim: 0.6},
  {key: 'b2', x: 6, z: -17, R: 500 * K / 2, D: 2.6, rim: 0.8},
];
const RAT = {x: 36, z: -17, R: 576 * K / 2};
const EF = {x: -44, z: -9, R: 2, h: 2.3}, GB = {x: -33, z: -9, R: 2.2, h: 2.7};
const base = (x, z) => 0.06 * Math.sin(x * 0.3 + z * 0.2) * sm((-z - 2) / 4) + 1.5 * sm((-z - 31) / 9);
const bowlY = (c, r) => c.rim - c.D * (1 - (r / c.R) ** 2);
export function S(x, z) {
  for (const c of PITS) {
    const r = Math.hypot(x - c.x, z - c.z);
    if (r < c.R) return bowlY(c, r) - 0.5;
    if (r < c.R + 0.7) return lerp(c.rim - 0.5, c.rim + 0.15, sm((r - c.R) / 0.7));
    if (r < c.R + 4) return lerp(c.rim + 0.15, base(x, z), sm((r - c.R - 0.7) / 3.3));
  }
  return base(x, z);
}
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.4, (x) => -1.6 - 0.1 * Math.sin(x * 0.7), (x) => -4.4 + 0.3 * Math.sin(x * 0.3), (x) => -11 + 0.4 * Math.sin(x * 0.2), () => -32];
const LAYERS = ['soilTop', 'gravel', 'clay', 'rock', 'deep'];
export const T = {
  b5: [EF.x, EF.h + 1.6, EF.z + 1.2], b4: [GB.x, GB.h + 1.8, GB.z + 1.2], town: [-29.5, 0.9, -3.2],
  b3: [-18, 0.9, -14 + 6.1], plat: [-18, 5, -14], b2: [6, 1.1, -17 + 10], cab: [6, 4.4, -17], field: [12, 0.3, -1.8], efb: [EF.x + 0.8, 0.8, EF.z + 0.7], panels: [9, 0.2, -14],
  b1: [36, 0.7, -17 + 11.5], ring: [36 + 11.3, 0.6, -17 + 2], cabin1: [36, 0.8, -12], mount: [52, 24, -118],
};
const cam = (x, y, z, d, h) => ({pos: [x + d * 0.22, y + h, z + d], look: [x, y, z], fov: 40});
export const CAMS = {
  hook: {pos: [11, 13, 15], look: [6, 1, -15], fov: 40},
  hook2: {pos: [13, 21, 25], look: [6, 0.5, -16], fov: 40},
  b5: cam(EF.x, 2.6, EF.z, 13, 2.5), b5b: cam(EF.x + 0.6, 2.6, EF.z, 11, 3.5),
  b4: cam(GB.x + 1, 3, GB.z, 15, 3), b4b: cam(GB.x + 2.5, 2.4, GB.z + 1.5, 15, 2.5),
  b3: cam(-18, 1.2, -14, 30, 13), b3b: cam(-18, 0, -14, 26, 15),
  b2: cam(6, 0, -15, 42, 22), b2b: cam(6, 0, -16, 38, 24),
  b1: cam(36, 0, -16, 46, 20), b1b: cam(37, 0, -17, 52, 28),
  cover: {pos: [12, 20, 24], look: [6, 0.5, -16], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {soilTop: '#7a5a48', gravel: '#9a948c', clay: '#c98a5c', rock: '#8a8fa6', deep: '#77707c', grass: '#9fbf62', hillMid: '#86ad7e', hillFar: '#a9bccf',
    concrete: '#cfc8bc', dishW: '#e8e6e0', yellowK: '#e8b23a', karst: '#5f9a5e', mtn: '#9aa3b8', fieldG: '#6fae4e', rail: '#55565e', roofR: '#b8574a', wallC: '#efe2cc', panel: '#d6dade'});
  const {add, box, cyl, blob, tree, cloud, smoke} = Kc;
  cutFace(Kc, LAYERS, (k, x) => B[k](x), -60, 60, []);
  ground(Kc, S, 'grass', -60, 60, -40, 1.0);
  hills(Kc, 'hillMid', -39.5, -80, (x, z) => base(x, -40) - 0.3 + 6 * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(Kc, 'hillFar', -76, -170, (x, z) => 4 + 14 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.04 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  // Кавказ за РАТАНом: конусы со снежными шапками (шапка чуть больше конуса — без общих граней)
  { const r = rnd(7); for (let i = 0; i < 7; i++) { const x = lerp(8, 90, i / 6) + r() * 6, z = -105 - r() * 35, R = 16 + r() * 10, H = 20 + r() * 14, y0 = 2;
      add(new THREE.CylinderGeometry(0, R, H, 7), 'mtn', x, y0 + H / 2, z, {cast: false, recv: false, rot: [0, r() * 3, 0]});
      const f = 0.3; add(new THREE.CylinderGeometry(0, R * f * 1.04, H * f * 1.04, 7), 'snow', x, y0 + H - H * f * 1.04 / 2 + 0.25, z, {cast: false, recv: false, rot: [0, 0, 0]}); } }
  { const r = rnd(3); for (let i = 0; i < 22; i++) { const x = lerp(-56, 56, r()), y = lerp(-9, -1.8, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'stone', x, y, 0.02, {cast: false, rot: [0, 0, r() * 3]}); } }

  // ── чаша из панелей: кольца от центра наружу (drawRange = сборка), цвет по вершинам
  const dishMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.85, side: THREE.DoubleSide, emissive: '#f2ede2', emissiveIntensity: 0.18});
  const dish = (R, D, Nr, Ns, seed) => {
    const P = [], C = [], quads = [], col = new THREE.Color();
    const y = (r) => D * (r / R) ** 2;
    for (let j = 0; j < Nr; j++) for (let i = 0; i < Ns; i++) {
      const r0 = R * j / Nr, r1 = R * (j + 1) / Nr, a0 = i / Ns * Math.PI * 2, a1 = (i + 1) / Ns * Math.PI * 2;
      const v = [[r0 * Math.cos(a0), y(r0), r0 * Math.sin(a0)], [r1 * Math.cos(a0), y(r1), r1 * Math.sin(a0)], [r1 * Math.cos(a1), y(r1), r1 * Math.sin(a1)], [r0 * Math.cos(a1), y(r0), r0 * Math.sin(a1)]];
      for (const k of [0, 1, 2, 0, 2, 3]) P.push(...v[k]);
      const tone = (0.92 + 0.1 * hash3(i, j, seed)) * (j % 3 === 2 ? 0.93 : 1);
      col.set('#ebe7de').multiplyScalar(tone); for (let k = 0; k < 6; k++) C.push(col.r, col.g, col.b);
      const rm = (r0 + r1) / 2, am = (a0 + a1) / 2; quads.push({x: rm * Math.cos(am), z: rm * Math.sin(am), tone});
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    return {g, quads, n: P.length / 3, mesh: null};
  };
  const ruler = (L) => { const g = new THREE.BoxGeometry(1, 0.2, 0.08); g.translate(0.5, 0, 0); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.renderOrder = 6; return (p) => { m.scale.x = Math.max(0.001, L * p); m.visible = p > 0.005; return m; }; };
  const rulers = {};

  // деревья (не в чашах, не на поле, не в кольце РАТАНа)
  { const r = rnd(31); for (let i = 0, n = 0; i < 900 && n < 70; i++) { const x = lerp(-58, 58, r()), z = lerp(-36, -0.8, r());
      if (PITS.some((c) => Math.hypot(x - c.x, z - c.z) < c.R + 2.2)) continue; if (Math.hypot(x - RAT.x, z - RAT.z) < RAT.R + 2) continue;
      if (Math.abs(x - 12) < 3.4 && z > -4.4) continue; if (Math.hypot(x - EF.x, z - EF.z) < 3.4 || Math.hypot(x - GB.x, z - GB.z) < 3.8) continue; if (x > -32 && x < -26 && z > -5) continue;
      if (x > 20 && r() > 0.25) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.35, 0.45 + r() * 0.2, n + 300); n++; } }
  // карстовые холмы-моготы вокруг Аресибо и FAST (сзади и по бокам)
  { const r = rnd(41); for (const c of PITS) for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + 0.9 * i / 8) + (r() - 0.5) * 0.2, d = c.R + 4.5 + r() * 3; const x = c.x + d * Math.cos(a), z = c.z + d * Math.sin(a);
      if (Math.hypot(x - RAT.x, z - RAT.z) < RAT.R + 3) continue; const s = 1.4 + r() * 1.2; add(blob(s, 70 + i + c.x, 0.25, 1.3, 1, 1.5, 1), 'karst', x, S(x, z) + s * 0.5, z, {cast: false}); } }

  // ── 5 и 4: полноповоротные (опора на рельсовом круге, вилка, чаша на оси возвышения)
  const steer = (o, key, gbt) => {
    const mount = new THREE.Group(); mount.position.set(o.x, S(o.x, o.z), o.z); scene.add(mount);
    add(new THREE.TorusGeometry(o.R * 0.8, 0.07, 4, 40), 'rail', 0, 0.05, 0, {parent: mount, rot: [Math.PI / 2, 0, 0], cast: false});
    const az = new THREE.Group(); mount.add(az);
    box(o.R * 1.7, 0.45, 1.3, 'concrete', 0, 0.2, 0, {parent: az});
    for (const s of [-1, 1]) { box(0.36, o.h, 1.0, gbt ? 'dishW' : 'concrete', s * o.R * 0.75, o.h / 2, 0, {parent: az}); box(0.5, 0.3, 0.5, 'dark', s * o.R * 0.75, o.h, 0, {parent: az, r: 0.05}); }
    const el = new THREE.Group(); el.position.y = o.h; az.add(el);
    const d = dish(o.R, o.R * 0.25, 7, 40, key.length + o.x); const m = add(d.g, 'x', 0, 0.8, 0, {parent: el, material: dishMat}); d.mesh = m;
    if (gbt) m.scale.z = 1.1;
    cyl(o.R * 0.55, 0.3, 0.7, 'dark', 0, 0.3, 0, {parent: el, seg: 10});
    const f = o.R * o.R / (4 * o.R * 0.25), top = 0.8 + f * 0.95;
    if (!gbt) { for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, A = new THREE.Vector3(o.R * 0.9 * Math.cos(a), 0.8 + o.R * 0.25 * 0.81, o.R * 0.9 * Math.sin(a)), Bv = new THREE.Vector3(0, top, 0), L = A.distanceTo(Bv);
        const c = new THREE.CylinderGeometry(0.05, 0.05, L, 5); c.translate(0, L / 2, 0); const mm = add(c, 'dark', A.x, A.y, A.z, {parent: el}); mm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize()); }
      box(0.4, 0.4, 0.4, 'dishW', 0, top, 0, {parent: el, r: 0.06}); }
    else { Kc.tube([[0, 0.8 + o.R * 0.25, -o.R * 1.05], [0, 2.4, -o.R * 1.2], [0, 4.0, -o.R * 0.9], [0, 4.6, -0.5]], 0.09, 'dishW', {parent: el}); box(0.6, 0.5, 0.6, 'dishW', 0, 4.6, -0.4, {parent: el, r: 0.06}); }
    const ru = ruler(o.R * 2); const rm = ru(0); rm.position.set(-o.R, 0.8 + o.R * 0.25 + 0.15, 0); el.add(rm); rulers[key] = ru;
    return {mount, az, el, d};
  };
  const ef = steer(EF, 'b5', false), gb = steer(GB, 'b4', true);
  // посёлок Грин-Бэнк: домики без вайфая
  const house = (x, z, w, s) => { const y0 = S(x, z); box(w, 0.9, 1.0, 'wallC', x, y0 + 0.35, z, {r: 0.03}); add(new THREE.CylinderGeometry(0.62, 0.62, w + 0.2, 3), 'roofR', x, y0 + 1.05, z, {rot: [0, 0, Math.PI / 2], cast: true}).scale.set(1, 1, 0.9);
    box(0.24, 0.28, 0.06, 'glass', x - w * 0.22, y0 + 0.45, z + 0.52, {r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}}); box(0.24, 0.28, 0.06, 'glass', x + w * 0.22, y0 + 0.45, z + 0.52, {r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}}); };
  house(-29.5, -3.6, 1.4, 1); house(-27.4, -4.8, 1.2, 2); house(-30.6, -6.2, 1.3, 3);
  // домики управления у каждого телескопа
  for (const [x, z] of [[-40.5, -6.5], [-21, -4.2], [-6, -6.5], [24, -6.5]]) { const y0 = S(x, z); box(2.2, 1.1, 1.4, 'wallC', x, y0 + 0.45, z, {r: 0.04}); box(2.3, 0.14, 1.5, 'stone', x, y0 + 1.03, z, {r: 0.03}); for (let i = 0; i < 3; i++) box(0.34, 0.34, 0.06, 'glass', x - 0.65 + i * 0.65, y0 + 0.6, z + 0.72, {r: 0.01, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}}); }

  // ── 3: Аресибо — чаша в воронке, три башни, платформа на тросах (рушится)
  const pitDish = (c, Nr, Ns) => { const d = dish(c.R, c.D, Nr, Ns, c.x); d.mesh = add(d.g, 'x', c.x, c.rim - c.D, c.z, {material: dishMat}); d.mesh.receiveShadow = true;
    add(new THREE.CylinderGeometry(c.R + 0.03, c.R + 0.03, 0.85, 64, 1, true), 'concrete', c.x, c.rim - 0.4, c.z, {cast: false});
    const ru = ruler(c.R * 2); const m = ru(0); m.position.set(c.x - c.R, c.rim + 0.35, c.z + 0.2); scene.add(m); rulers[c.key] = ru; return d; };
  const A3 = PITS[0], ar = pitDish(A3, 10, 48);
  const arT = [], tops = [];
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 3, d = A3.R + 1.3, x = A3.x + d * Math.cos(a), z = A3.z + d * Math.sin(a), y0 = S(x, z) - 0.2, H = 7.2 - y0;
    const g = new THREE.Group(); g.position.set(x, y0, z); scene.add(g); add(new THREE.CylinderGeometry(0.28, 0.55, H, 4), 'concrete', 0, H / 2, 0, {parent: g, rot: [0, Math.PI / 4, 0]}); arT.push(g); tops.push(new THREE.Vector3(x, y0 + H, z));
    const bx = A3.x + (d + 3) * Math.cos(a), bz = A3.z + (d + 3) * Math.sin(a); g.userData.back = new THREE.Vector3(bx, S(bx, bz), bz); }
  const plat = new THREE.Group(); scene.add(plat); const PY = 5;
  const corners = [0, 1, 2].map((k) => { const a = -Math.PI / 2 + k * Math.PI * 2 / 3; return new THREE.Vector3(1.6 * Math.cos(a), 0, 1.6 * Math.sin(a)); });
  for (let k = 0; k < 3; k++) { const A = corners[k], Bc = corners[(k + 1) % 3], L = A.distanceTo(Bc); const m = box(L, 0.28, 0.3, 'dark', (A.x + Bc.x) / 2, 0, (A.z + Bc.z) / 2, {parent: plat, r: 0.03}); m.rotation.y = -Math.atan2(Bc.z - A.z, Bc.x - A.x); }
  add(new THREE.TorusGeometry(1.3, 0.11, 4, 16, Math.PI), 'dishW', 0, -0.1, 0, {parent: plat, rot: [Math.PI, 0, 0]});
  add(new THREE.SphereGeometry(0.55, 14, 10), 'dishW', 0.6, -1.25, 0, {parent: plat}); box(0.7, 0.4, 0.5, 'dishW', -0.7, -1.0, 0, {parent: plat, r: 0.05});
  const line = (role, r = 0.045) => { const g = new THREE.CylinderGeometry(r, r, 1, 4); g.translate(0, 0.5, 0); return add(g, role, 0, 0, 0, {cast: false}); };
  const setLine = (m, A, Bv) => { m.position.copy(A); const v = Bv.clone().sub(A); m.scale.set(1, v.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); };
  const cab3 = tops.map(() => line('dark')), back3 = tops.map(() => line('dark', 0.04));
  tops.forEach((tp, k) => setLine(back3[k], tp, arT[k].userData.back));

  // ── 2: FAST — чаша 500 м, шесть опор, кабина облучателя на тросах, «рабочее пятно» 300 м
  const F2 = PITS[1], fa = pitDish(F2, 14, 64);
  const fTops = []; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, d = F2.R + 1.0, x = F2.x + d * Math.cos(a), z = F2.z + d * Math.sin(a), y0 = S(x, z) - 0.2, H = 7.6 - y0;
    add(new THREE.CylinderGeometry(0.16, 0.34, H, 6), 'concrete', x, y0 + H / 2, z); fTops.push(new THREE.Vector3(x, y0 + H, z)); }
  const cabin = new THREE.Group(); scene.add(cabin); cyl(0.5, 0.5, 0.42, 'dishW', 0, 0, 0, {parent: cabin, seg: 12}); cyl(0.3, 0.42, 0.25, 'dark', 0, -0.3, 0, {parent: cabin, seg: 12});
  const cabL = fTops.map(() => line('dark', 0.05));
  // футбольное поле для масштаба
  const field = new THREE.Group(); field.position.set(12, S(12, -1.8), -1.8); scene.add(field);
  box(4.2, 0.4, 2.72, 'fieldG', 0, 0.05, 0, {parent: field, r: 0.02, cast: false});
  const fl = (w, d, x, z) => box(w, 0.05, d, 'white', x, 0.27, z, {parent: field, r: 0.005, cast: false});
  fl(4.0, 0.06, 0, 1.28); fl(4.0, 0.06, 0, -1.28); fl(0.06, 2.6, 2.0, 0); fl(0.06, 2.6, -2.0, 0); fl(0.06, 2.6, 0, 0);
  add(new THREE.TorusGeometry(0.36, 0.03, 3, 24), 'white', 0, 0.275, 0, {parent: field, rot: [Math.PI / 2, 0, 0], cast: false});
  for (const s of [-1, 1]) { box(0.06, 0.5, 0.7, 'white', s * 2.0, 0.5, 0, {parent: field, r: 0.01}); }

  // ── 1: РАТАН-600 — кольцо щитов, рельсы внутрь, кабины вторичных зеркал
  const NP = 150, panels = [];
  for (let i = 0; i < NP; i++) { const a = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) / NP * Math.PI * 2, x = RAT.x + RAT.R * Math.cos(a), z = RAT.z + RAT.R * Math.sin(a);
    const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.15, z); g.rotation.y = -a + Math.PI / 2; scene.add(g);
    const m = box(RAT.R * Math.PI * 2 / NP * 0.9, 0.85, 0.1, 'panel', 0, 0.42, 0, {parent: g, r: 0.01}); m.rotation.x = -0.28; box(0.08, 0.6, 0.08, 'dark', 0, 0.3, -0.18, {parent: g, r: 0.01, cast: false});
    panels.push(g); }
  { const ru = ruler(RAT.R * 2); const m = ru(0); m.position.set(RAT.x - RAT.R, 1.1, RAT.z); scene.add(m); rulers.b1 = ru; }
  const rcab = [];
  for (const a of [Math.PI / 2, Math.PI / 2 + 2.1, Math.PI / 2 - 2.1]) { const c = Math.cos(a), s = Math.sin(a);
    for (const o of [-0.35, 0.35]) { const m = box(0.1, 0.35, RAT.R - 1.5, 'rail', 0, 0, 0, {parent: scene, r: 0.01, cast: false}); const mx = RAT.x + c * (RAT.R / 2 + 0.2) - s * o, mz = RAT.z + s * (RAT.R / 2 + 0.2) + c * o; m.position.set(mx, S(mx, mz) + 0.02, mz); m.rotation.y = -a + Math.PI / 2; }
    const g = new THREE.Group(); scene.add(g); box(1.0, 0.75, 0.8, 'dishW', 0, 0.55, 0, {parent: g, r: 0.05}); box(1.05, 0.12, 0.85, 'roofR', 0, 0.98, 0, {parent: g, r: 0.03}); box(0.5, 0.4, 0.06, 'dark', 0, 0.55, 0.42, {parent: g, r: 0.02, cast: false});
    g.rotation.y = -a + Math.PI / 2; rcab.push({g, c, s}); }

  const clouds = [cloud(sky, -20, 30, -50, 3.0, 51), cloud(sky, 12, 34, -60, 3.5, 52), cloud(sky, 34, 27, -46, 2.2, 53), cloud(sky, -40, 36, -70, 4.0, 54), cloud(sky, 50, 32, -64, 3.2, 55)];

  // q: b5..b1 — 0..0.55 сборка, 0.55..1 рулетка; m5/m4 — поворот; fall — Аресибо рушится; fa — угол рабочего пятна FAST, fon — пятно видно; rc — кабины РАТАНа
  const colA = new THREE.Color('#ebe7de'), colB = new THREE.Color('#f2c25a'), tmp = new THREE.Color();
  const build3 = (d, p) => { const n = Math.floor(d.n / 6 * sm(p)) * 6; d.g.setDrawRange(0, n); d.mesh.visible = n > 0; };
  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const gr = (p, a, b) => sm((p - a) / (b - a));
    // 5, 4
    for (const [s, key, mk] of [[ef, 'b5', 'm5'], [gb, 'b4', 'm4']]) { const p = q[key] ?? 0, m = q[mk] ?? 0;
      s.mount.visible = p > 0.003; s.mount.scale.set(1, Math.max(0.001, gr(p, 0, 0.25)), 1); build3(s.d, gr(p, 0.15, 0.55)); rulers[key](gr(p, 0.55, 1));
      s.az.rotation.y = lerp(-0.35, 0.45, sm(m)); s.el.rotation.x = lerp(0.95, 0.5, sm(m)); }
    // 3
    { const p = q.b3 ?? 0, f = q.fall ?? 0; build3(ar, gr(p, 0, 0.45)); rulers.b3(gr(p, 0.55, 1) * (1 - gr(f, 0, 0.05)));
      const tw = gr(p, 0.2, 0.45); arT.forEach((g) => { g.visible = tw > 0.003; g.scale.set(1, Math.max(0.001, tw), 1); });
      const pv = gr(p, 0.4, 0.55), drop = Math.min(1, f / 0.6), yl = 0.35;
      plat.visible = pv > 0.003; plat.scale.setScalar(Math.max(0.001, pv));
      plat.position.set(A3.x + 0.6 * sm((f - 0.1) / 0.5), lerp(PY, yl, drop * drop), A3.z); plat.rotation.set(0.05 * sm(f / 0.6), 0, 0.32 * sm((f - 0.15) / 0.45));
      const on = pv > 0.6 && f < 0.03; tops.forEach((tp, k) => { setLine(cab3[k], tp, plat.position.clone().add(corners[k])); cab3[k].visible = on; back3[k].visible = tw > 0.95; }); }
    // 2
    { const p = q.b2 ?? 0; build3(fa, gr(p, 0, 0.45)); rulers.b2(gr(p, 0.55, 1));
      const on = (q.fon ?? 0) * gr(p, 0.4, 0.5), a = q.fa ?? 0, px = 3.6 * Math.cos(a), pz = 3.6 * Math.sin(a);
      const C = fa.g.attributes.color, arr = C.array; let k = 0;
      for (const qd of fa.quads) { const w = on * (1 - sm((Math.hypot(qd.x - px, qd.z - pz) - 3.4) / 0.8)); tmp.copy(colA).lerp(colB, w * 0.75).multiplyScalar(qd.tone); for (let v = 0; v < 6; v++) { arr[k++] = tmp.r; arr[k++] = tmp.g; arr[k++] = tmp.b; } }
      C.needsUpdate = true;
      const cv = gr(p, 0.35, 0.5); cabin.visible = cv > 0.01; cabin.position.set(F2.x + 0.45 * px * on, 4.4, F2.z + 0.45 * pz * on); cabL.forEach((m, i) => { m.visible = cabin.visible; setLine(m, fTops[i], cabin.position); }); }
    field.visible = (q.fld ?? 0) > 0.01; field.scale.setScalar(Math.max(0.001, sm(q.fld ?? 0)));
    // 1
    { const p = q.b1 ?? 0, n = gr(p, 0, 0.55) * NP; panels.forEach((g, i) => { const s = Math.min(1, Math.max(0, n - i)); g.visible = s > 0.01; g.scale.set(1, Math.max(0.001, s), 1); });
      rulers.b1(gr(p, 0.55, 1)); const cv = gr(p, 0.4, 0.55), rc = q.rc ?? 0;
      rcab.forEach((o, i) => { const d = lerp(4, 8.5, 0.5 + 0.5 * Math.sin(rc * 1.2 + i * 2.1)), x = RAT.x + o.c * d, z = RAT.z + o.s * d; o.g.position.set(x, S(x, z) + 0.22, z); o.g.visible = cv > 0.01; o.g.scale.setScalar(Math.max(0.001, cv)); }); }
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
