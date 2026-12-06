// @ts-nocheck
// Мир «Как устроен кяриз» (07.12, ШТА?!): персидская пустыня в золотой час (1 ед. ≈ 1 м, вертикаль утрирована). Структура — как taran.ts.
// Слева гора со снегом, под ней в гравии водоносный слой. От него к оазису справа почти ровно идёт тоннель (срез z=0),
// над ним цепочка колодцев с валами вынутой земли — «кратеры». Земля снаружи падает круче, и у x≈32 тоннель выходит наружу → арык → пруд → сады.
// Крышка lid (полоса земли z 0..12) закрывает срез на хуке и уезжает вниз-вперёд.
// q: t, lid (0 закрыт → 1 убрана), seep (капли в горе), flow (вода в тоннеле), lamp (огонёк копателей 0 — у деревни → 1 — у горы),
//    lift (ворот: подъём ведра, циклы), slope (пунктиры уклонов 0..1), irr (вода в садах), pump (насос 0..1), drop (уровень воды падает 0..1).
import * as THREE from 'three';
import {makeKit, cutFace, hills, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const M = (x) => 26 * sm((-x - 36) / 42) + 6 * sm((-x - 60) / 20) * (0.5 + 0.5 * Math.sin(x * 0.21));
const base = (x) => lerp(4 - 0.13 * x, -2.2, sm((x - 40) / 14)) + M(x);
const PX = 47, PZ = -9, PR = 4.2; // пруд
export function S(x, z) {
  const back = (x < -30 ? 1 : 0.3) * 4 * sm((-z - 45) / 40) * (0.6 + 0.4 * Math.sin(x * 0.07));
  const dune = 0.35 * vnoise(x * 0.12, 2, z * 0.12) * (1 - sm((x - 36) / 8)) + 0.08 * vnoise(x * 0.3, 5, z * 0.3);
  const d = Math.hypot(x - PX, z - PZ), pond = -0.9 * (1 - sm((d - PR + 1) / 2));
  return base(x) + back + dune + pond;
}
const yT = (x) => -1.0 + (46 - x) * 0.012; // низ тоннеля
const TH = 1.3, XH = -48, XO = 37; // высота тоннеля, голова, выход
const SH = [-48, -40, -32, -24, -16, -8, 0, 8, 16, 24, 31]; // колодцы
const G = -8; // низ гравия
const CAP = 9, GT = 4; // ниже CAP в горе — глина/гравий, верх гравия
const WT0 = (x) => Math.min(S(x, 0) - 3.3, Math.max(G + 0.25, yT(x) + 0.5 - 0.17 * (x + 38)));
const KX = 40; // скважина с насосом (на срезе)
const COL = {sand: '#e9c995', clay: '#cf8f62', rock: '#8a7f8e', rockM: '#a67c62', gravel: '#b7a58c', spoil: '#efd5a2', hole: '#2f2420', tun: '#47362c', wtr: '#3f9ae0',
  adobe: '#d8b083', adobeDark: '#b88a62', palm: '#8a6a4c', frond: '#5c9a4a', frond2: '#86b55a', field: '#7fb24e', dash: '#ffd84a', dash2: '#fbf6ec',
  rig: '#6a7380', engine: '#c8483a', hillFar: '#c9b6a6', hillMid: '#c79f7a', lantern: '#ffcf6a', leather: '#7a5034'};
export const T = {
  chain: [0, S(0, 0) + 0.6, -0.5], kyariz: [-8, yT(-8) + 0.65, 0.1], mtn: [-62, S(-62, 0) - 3, 0.1], aq: [-62, WT0(-62) - 2.5, 0.1], snow: [-80, S(-80, -20) + 1, -20],
  mother: [XH, S(XH, 0) - 4, 0.1], head: [XH + 1, yT(XH) + 0.6, 0.1], village: [60, S(60, -14) + 3, -14], shaft: [8, S(8, 0) - 0.8, 0.1], windlass: [8, S(8, 0) + 1.6, -0.3],
  tunnel: [12, yT(12) + 0.6, 0.1], surf: [0, S(0, 0) + 0.2, 0], outlet: [XO, S(XO, 0) + 0.3, -0.3], pond: [PX, S(PX, PZ) + 0.9, PZ], garden: [62, -1.6, -20],
  pump: [KX, S(KX, -1) + 3.5, -1], well: [KX, -8, 0.1], wt: [-30, WT0(-30) - 1, 0.1],
};
export const CAMS = {
  hook: {pos: [16, 52, 40], look: [-4, 0, -14], fov: 40},
  hook2: {pos: [26, 24, 34], look: [-6, 0, -6], fov: 40},
  reveal: {pos: [40, 14, 36], look: [-12, 0, 0], fov: 40},
  mtn: {pos: [-56, 20, 58], look: [-60, 9, 0], fov: 40},
  mother: {pos: [-40, 11, 38], look: [-47, 5, 0], fov: 40},
  dig: {pos: [38, 6, 22], look: [2, 0.5, 0], fov: 40},
  shaft: {pos: [12, 5.5, 15], look: [8, 2, 0], fov: 40},
  slope: {pos: [50, 10, 38], look: [-16, 1, 0], fov: 40},
  outlet: {pos: [42, 5, 16], look: [36, -0.8, -3], fov: 40},
  outlet2: {pos: [48, 7, 28], look: [30, -1, -2], fov: 40},
  oasis: {pos: [66, 12, 22], look: [54, -1.5, -12], fov: 40},
  aerial: {pos: [40, 50, 52], look: [-6, 0, -16], fov: 40},
  digM: {pos: [-64, 15, 26], look: [0, -3, 0], fov: 40},
  oasis2: {pos: [58, 16, 32], look: [40, -2, -6], fov: 40},
  pump: {pos: [48, 4, 24], look: [38, -3, 0], fov: 40},
  dry: {pos: [34, 8, 34], look: [-12, -0.5, 0], fov: 40},
  end: {pos: [26, 20, 54], look: [-8, 1, -6], fov: 40},
  cover: {pos: [38, 10, 30], look: [-6, 1, 0], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 140; scene.fog.far = 480; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -100; c.right = 100; c.top = 100; c.bottom = -100; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, COL);
  const {add, box, cyl, blob, cloud} = K;
  const lid = new THREE.Group(); scene.add(lid);

  // ── рельеф с цветом по высоте и крутизне: песок → камень → снег
  const cSand = new THREE.Color('#e6c48e'), cSand2 = new THREE.Color('#d9b07c'), cRock = new THREE.Color('#c79c7c'), cSnow = new THREE.Color('#f4f6fa'), cOas = new THREE.Color('#c9b27a');
  const tMat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const terr = (X0, X1, Z0, Z1, step, parent) => {
    const nx = Math.round((X1 - X0) / step), nz = Math.round(Math.abs(Z1 - Z0) / step), P = [], C = [], I = [], c = new THREE.Color();
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      let x = lerp(X0, X1, i / nx), z = lerp(Z0, Z1, j / nz);
      const edge = j === 0 || j === nz || i === 0 || i === nx;
      if (!edge) { x += (hash3(i, j, 1) - 0.5) * 0.5; z += (hash3(i, j, 2) - 0.5) * 0.5; }
      const y = S(x, z) + (edge && Math.abs(z) < 1e-6 ? 0 : (hash3(i, j, 3 + (Z1 > 0 ? 7 : 0)) - 0.5) * 0.16 * (Math.abs(z) < 1e-6 ? 0 : 1));
      P.push(x, y, z);
      const sl = Math.abs(S(x + 0.5, z) - S(x - 0.5, z)) + Math.abs(S(x, z + 0.5) - S(x, z - 0.5));
      c.copy(cSand).lerp(cSand2, hash3(i, j, 4) * 0.6).lerp(cRock, sm((y - 7) / 6) * 0.8 + sm(sl - 0.5) * 0.3).lerp(cSnow, sm((y - 27) / 3)).lerp(cOas, sm((x - 44) / 6) * 0.5);
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; if (Z1 < Z0) I.push(a, b, cc, b, d, cc); else I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, tMat); m.receiveShadow = true; (parent || scene).add(m); return m;
  };
  terr(-95, 190, 0, -75, 0.9);
  terr(-95, 190, 0, 12, 0.9, lid);
  hills(K, 'hillMid', -74.5, -120, (x, z) => S(x, -74) + 8 * sm((-z - 74) / 30) * (0.55 + 0.45 * Math.sin(x * 0.06 + 0.8)) + 2 * vnoise(x * 0.1, 0, z * 0.1), 3);
  hills(K, 'hillFar', -118, -220, (x, z) => 14 + 30 * sm((-z - 118) / 60) * (0.5 + 0.5 * Math.sin(x * 0.03 + 2.5)) + 5 * vnoise(x * 0.05, 3, z * 0.05), 6);

  // ── срез (основной z=0 и торец крышки z=12)
  const LAY = ['sand', 'rockM', 'clay', 'gravel', 'rock'];
  const bnd = (zz) => (k, x) => { const s = S(x, zz), b2 = Math.min(s - 1, CAP + 0.8 * Math.sin(x * 0.3)), w = 0.12 * Math.sin(x * 0.5 + k * 1.7);
    return [s, s - 1.0, b2, Math.min(b2 - 2.2, GT + w), G + 0.6 * Math.sin(x * 0.13), -130][k]; };
  cutFace(K, LAY, bnd(0), -95, 190, [], 0, 0.25);
  { const K2 = Object.assign({}, K, {add: (g, r, x, y, z, o = {}) => K.add(g, r, x, y, z, Object.assign({}, o, {parent: lid}))}); cutFace(K2, LAY, bnd(12), -95, 190, [], 12, 0.5); }
  { const r = rnd(4); for (let i = 0; i < 60; i++) { const x = lerp(-90, 90, r()), y = S(x, 0) - lerp(1.4, 12, r()); if (Math.abs(y - yT(x) - 0.6) < 1.6 && x > XH - 1 && x < XO) continue; if (SH.some((s) => Math.abs(s - x) < 1.2)) continue; if (Math.abs(x - KX) < 1.2) continue; add(blob(0.12 + r() * 0.22, i, 0.25, 1.3, 1.3, 0.8, 0.4), 'stone', x, y, 0.04, {cast: false}); } }

  // ── водоносный слой: полупрозрачная вода в гравии, верх — уровень воды (пересчитывается при drop)
  const NA = 190, aG = new THREE.PlaneGeometry(1, 1, NA, 1), aM = new THREE.MeshStandardMaterial({color: '#3f8fdc', transparent: true, opacity: 0.6, roughness: 0.6, depthWrite: false});
  const aq = new THREE.Mesh(aG, aM); aq.position.z = 0.05; aq.renderOrder = 3; scene.add(aq);
  const wtLine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, NA, 1), new THREE.MeshBasicMaterial({color: '#bfe4ff'})); wtLine.position.z = 0.06; wtLine.renderOrder = 4; scene.add(wtLine);
  const WT = (x, drop) => Math.max(G + 0.2, WT0(x) - drop * (4.6 + 4 * Math.exp(-(((x - KX) / 14) ** 2))));
  const setAq = (drop) => { const p = aG.attributes.position, l = wtLine.geometry.attributes.position;
    for (let i = 0; i <= NA; i++) { const x = lerp(-95, 60, i / NA), w = WT(x, drop), g = G + 0.6 * Math.sin(x * 0.13) + 0.02; p.setXYZ(i, x, w, 0); p.setXYZ(i + NA + 1, x, Math.min(w, g), 0); l.setXYZ(i, x, w + 0.06, 0); l.setXYZ(i + NA + 1, x, w - 0.06, 0); }
    p.needsUpdate = true; l.needsUpdate = true; aG.computeBoundingSphere(); wtLine.geometry.computeBoundingSphere(); };

  // ── тоннель и колодцы (тёмные вставки на срезе), вода в тоннеле
  const dark = new THREE.MeshStandardMaterial({color: COL.tun, roughness: 1});
  { const n = 160, g = new THREE.PlaneGeometry(1, 1, n, 1), p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const x = lerp(XH - 0.45, XO + 1.2, i / n), top = Math.min(yT(x) + TH, S(x, 0) - 0.05); p.setXYZ(i, x, Math.max(top, yT(x) + 0.05), 0); p.setXYZ(i + n + 1, x, yT(x) - 0.05, 0); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, dark); m.position.z = 0.08; m.renderOrder = 2; scene.add(m); }
  for (const x of SH) { const top = S(x, 0) - 0.02, bot = yT(x) + TH - 0.01; if (top - bot < 0.1) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, top - bot), dark); m.position.set(x, (top + bot) / 2, 0.08); m.renderOrder = 2; scene.add(m); }
  // крепь у забоя (каменная кладка у головы тоннеля) и рамы в тоннеле
  for (let x = XO - 3; x > XH; x -= 9) box(0.16, TH, 0.1, 'woodDark', x, yT(x) + TH / 2, 0.1, {r: 0.02, cast: false});
  const wM = new THREE.MeshStandardMaterial({color: COL.wtr, roughness: 0.4, transparent: true, opacity: 0.92});
  const NWn = 120, wG = new THREE.PlaneGeometry(1, 1, NWn, 1); const tw = new THREE.Mesh(wG, wM); tw.position.z = 0.11; tw.renderOrder = 5; scene.add(tw);
  const setTW = (f) => { const p = wG.attributes.position, h = 0.38 * f; for (let i = 0; i <= NWn; i++) { const x = lerp(XH - 0.4, XO + 1.1, i / NWn); p.setXYZ(i, x, yT(x) + 0.02 + Math.max(0.004, h), 0); p.setXYZ(i + NWn + 1, x, yT(x) + 0.02, 0); } p.needsUpdate = true; wG.computeBoundingSphere(); };
  const dotM = new THREE.MeshBasicMaterial({color: '#d4ecff'});
  const ND = 70, dots = []; for (let i = 0; i < ND; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), dotM); d.renderOrder = 6; scene.add(d); dots.push(d); }

  // ── воронки колодцев: валы вынутой земли и тёмные устья (передние половины — в крышке)
  const crater = (x, z, seed, split) => {
    const y0 = S(x, z), sl = Math.atan2(S(x + 0.5, z) - S(x - 0.5, z), 1), r = rnd(seed);
    for (let k = 0; k < 13; k++) { const a = k / 13 * Math.PI * 2 + r() * 0.2, R = 1.55 + r() * 0.25, bx = x + R * Math.cos(a), bz = z + R * Math.sin(a);
      add(blob(0.62 + r() * 0.18, seed * 13 + k, 0.25, 1.3, 1.25, 0.5, 1.0), 'spoil', bx, S(bx, bz) + 0.08, bz, {parent: split && bz > z ? lid : scene, rot: [0, r() * 3, 0]}); }
    const disc = (th, parent) => add(new THREE.CircleGeometry(0.62, 18, th, Math.PI), 'hole', x, y0 + 0.07, z, {parent, cast: false, rot: [-Math.PI / 2, 0, 0]}).rotation.set(-Math.PI / 2, sl, 0);
    if (split) { disc(0, scene); disc(Math.PI, lid); } else add(new THREE.CircleGeometry(0.62, 18), 'hole', x, y0 + 0.07, z, {cast: false}).rotation.set(-Math.PI / 2, sl, 0);
  };
  SH.forEach((x, i) => crater(x, 0, 30 + i, true));
  for (const [zz, x0, x1, s] of [[-22, -52, 26, 70], [-40, -58, 22, 90], [-58, -60, 18, 110]]) for (let x = x0, k = 0; x <= x1; x += 8, k++) crater(x, zz + 0.6 * Math.sin(x * 0.07), s + k, false);

  // ── вороты (у материнского колодца и у колодца x=8): стойки, вал, верёвка, ведро
  const winds = [];
  for (const x of [XH, 8]) { const y = S(x, -0.3);
    for (const dx of [-1.05, 1.05]) box(0.16, 1.5, 0.16, 'woodDark', x + dx, y + 0.72, -0.3, {r: 0.03});
    const roll = cyl(0.13, 0.13, 2.3, 'wood', x, y + 1.42, -0.3, {seg: 8, rot: [0, 0, Math.PI / 2]});
    for (const dx of [-1.2]) box(0.06, 0.5, 0.06, 'woodDark', x + dx - 0.05, y + 1.2, -0.05, {r: 0.01});
    const rope = cyl(0.025, 0.025, 1, 'rope', x, 0, 0.18, {seg: 5, cast: false});
    const bk = new THREE.Group(); scene.add(bk); cyl(0.24, 0.19, 0.36, 'leather', 0, 0, 0, {parent: bk, seg: 10, mat: {}}); add(new THREE.TorusGeometry(0.22, 0.02, 4, 12, Math.PI), 'rope', 0, 0.18, 0, {parent: bk, cast: false});
    winds.push({x, top: y + 1.42, bot: yT(x) + 0.4, roll, rope, bk}); }
  // мешки и кучка камней у ворота
  for (const [dx, dz] of [[1.8, -1.2], [2.2, -0.6]]) add(blob(0.32, 700 + dx * 10, 0.15, 1.2, 1, 0.7, 0.8), 'rope', 8 + dx, S(8 + dx, dz) + 0.2, dz);

  // ── выход тоннеля: каменный оголовок, арык к пруду, пруд, канавки в сады
  for (const dz of [-1.3, 0]) box(0.5, 1.0, 0.5, 'stone', XO + 0.6, S(XO + 0.6, dz - 0.2) + 0.3, dz - 0.25, {r: 0.1});
  box(0.6, 0.35, 1.9, 'stone', XO + 0.6, S(XO + 0.6, -0.6) + 0.95, -0.65, {r: 0.08});
  const ribbon = (pts, w, lift = 0.1) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], 0, p[1]))), n = 60, P = [], I = [];
    for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPointAt(u), tg = c.getTangentAt(u), nx = -tg.z, nz = tg.x;
      for (const s of [-1, 1]) { const x = p.x + s * nx * w / 2, z = p.z + s * nz * w / 2; P.push(x, S(x, z) + lift, z); } }
    for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return {g, c}; };
  const ark = ribbon([[XO + 0.9, -0.6], [40, -2.6], [42, -5], [44, -7]], 0.9, 0.14);
  const arkM = add(ark.g, 'water', 0, 0, 0, {cast: false, mat: {water: true, opacity: 0.9, smooth: true, side: THREE.DoubleSide}}); arkM.renderOrder = 4;
  { const r = rnd(17); for (let i = 0; i < 22; i++) { const u = r(), p = ark.c.getPointAt(u), tg = ark.c.getTangentAt(u), s = r() < 0.5 ? -1 : 1, x = p.x - s * tg.z * 0.65, z = p.z + s * tg.x * 0.65; add(blob(0.14 + r() * 0.1, 800 + i, 0.25, 1.3, 1.2, 0.6, 1), 'stone', x, S(x, z) + 0.06, z, {cast: false}); } }
  const pond = add(new THREE.CircleGeometry(PR + 0.2, 40), 'water', PX, base(PX) - 0.5, PZ, {rot: [-Math.PI / 2, 0, 0], cast: false, mat: {water: true, opacity: 0.9, smooth: true}}); pond.renderOrder = 4;
  const ditches = [], dPaths = [[[50, -11], [55, -14], [60, -16]], [[48, -12.5], [52, -19], [57, -24]], [[51, -8], [58, -8.5], [66, -9]], [[60, -16], [68, -17], [76, -18]]];
  for (const pts of dPaths) { const d = ribbon(pts, 0.5, 0.16); const m = add(d.g, 'water', 0, 0, 0, {cast: false, mat: {water: true, opacity: 0.9, smooth: true, side: THREE.DoubleSide}}); m.renderOrder = 4; ditches.push(m); }
  // грядки-поля: общий материал (зелень ↔ сухо)
  const fieldM = new THREE.MeshStandardMaterial({color: COL.field, roughness: 1, flatShading: true});
  { const r = rnd(21); for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = 53 + i * 6.2, z = -11 - j * 5; if (i === 0 && j === 0) continue; const m = add(new THREE.BoxGeometry(5.2, 0.3, 4, 3, 1, 3), 'field', x + r() * 0.4, S(x, z) + 0.12, z, {material: fieldM}); m.rotation.y = 0.04 * (r() - 0.5); } }
  // пальмы
  const palm = (x, z, h, seed) => { const r = rnd(seed), g = new THREE.Group(); g.position.set(x, S(x, z) - 0.1, z); scene.add(g); const bend = (r() - 0.5) * 1.4;
    const pts = [[0, 0, 0], [bend * 0.2, h * 0.35, 0], [bend * 0.6, h * 0.7, 0.1], [bend, h, 0]]; K.tube(pts, 0.2, 'palm', {parent: g, n: 10, rs: 7});
    for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.21, 0.04, 4, 8), 'adobeDark', bend * (0.15 + k * 0.22) ** 1.6, h * (0.15 + k * 0.22), 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false});
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + r(), f = new THREE.Group(); f.position.set(bend, h, 0); f.rotation.set(0, a, -0.35 - r() * 0.4); g.add(f);
      add(blob(0.5, seed * 7 + k, 0.15, 1.2, 3.4, 0.16, 0.75, 1), k % 2 ? 'frond' : 'frond2', 1.45, 0, 0, {parent: f}); }
    cyl(0.32, 0.3, 0.3, 'palm', bend, h - 0.05, 0, {parent: g, seg: 7}); };
  { const r = rnd(33); const L = [[37, -6], [41, -12], [44, -3.5], [50, -5], [54, -4], [58, -6], [66, -5], [72, -7], [79, -12], [84, -6], [70, -28], [62, -30], [52, -27], [80, -24], [88, -18], [46, -16], [74, -14]];
    L.forEach(([x, z], i) => palm(x, z, 4.2 + r() * 2.6, 40 + i)); }
  // глиняные дома: плоские крыши, двери и окна, купол, ветроловка-бадгир
  const hut = (x, z, w, d, h, ry, o = {}) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.15, z); g.rotation.y = ry; scene.add(g);
    box(w, h, d, 'adobe', 0, h / 2, 0, {parent: g, r: 0.12}); box(w + 0.2, 0.25, d + 0.2, 'adobeDark', 0, h + 0.05, 0, {parent: g, r: 0.06});
    box(0.9, 1.6, 0.16, 'door', -w * 0.2, 0.8, d / 2 + 0.04, {parent: g, r: 0.03});
    for (const sx of [0.22, 0.38]) box(0.5, 0.55, 0.16, 'glassDark', w * sx, h * 0.62, d / 2 + 0.04, {parent: g, r: 0.03});
    if (o.dome) add(new THREE.SphereGeometry(Math.min(w, d) * 0.36, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 'adobe', 0, h + 0.15, 0, {parent: g});
    if (o.badgir) { box(1.4, 3.2, 1.4, 'adobe', w * 0.28, h + 1.6, -d * 0.2, {parent: g, r: 0.08}); for (const sx of [-0.35, 0, 0.35]) box(0.18, 1.0, 0.16, 'glassDark', w * 0.28 + sx, h + 2.5, -d * 0.2 + 0.68, {parent: g, r: 0.02}); box(1.6, 0.18, 1.6, 'adobeDark', w * 0.28, h + 3.25, -d * 0.2, {parent: g, r: 0.04}); } };
  hut(60, -36, 6, 5, 3.2, 0.1, {badgir: true}); hut(70, -37, 5, 4.5, 2.8, -0.1, {dome: true}); hut(80, -34, 5.5, 4.5, 3, -0.25); hut(88, -28, 4.5, 4, 2.6, -0.5, {dome: true}); hut(52, -38, 4.5, 4, 2.6, 0.2);
  // пустыня: камни, сухие кусты
  { const r = rnd(51); for (let i = 0; i < 80; i++) { const x = lerp(-60, 36, r()), z = lerp(-2.5, -70, r()); add(blob(0.15 + r() * 0.35, 900 + i, 0.3, 1.3, 1.2, 0.7, 1), r() < 0.5 ? 'stone' : 'adobeDark', x, S(x, z) + 0.05, z, {cast: false}); }
    for (let i = 0; i < 40; i++) { const x = lerp(-40, 36, r()), z = lerp(-3, -60, r()); add(blob(0.35 + r() * 0.2, 990 + i, 0.35, 2.2, 1, 0.6, 1, 1), 'leafDark', x, S(x, z) + 0.15, z, {cast: false}); } }
  const clouds = [cloud(sky, -40, 56, -140, 5, 61), cloud(sky, 30, 62, -150, 6, 62), cloud(sky, 80, 50, -130, 4, 63)];

  // ── снег на горе тает: капли сквозь породу к водоносному слою
  const NSd = 36, seepD = []; for (let i = 0; i < NSd; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), dotM); d.renderOrder = 6; scene.add(d); seepD.push(d); }
  // огонёк копателей
  const lamp = new THREE.Group(); scene.add(lamp); add(new THREE.SphereGeometry(0.32, 10, 8), 'lantern', 0, 0, 0, {parent: lamp, cast: false, mat: {emissive: true}}); box(0.08, 0.3, 0.08, 'dark', 0, 0.22, 0, {parent: lamp, r: 0.01});
  // пунктиры уклонов: тоннель (жёлтый) и поверхность (белый)
  const NDa = 44, dashT = [], dashS = []; const dG = new THREE.BoxGeometry(1.15, 0.36, 0.06);
  for (let i = 0; i < NDa; i++) { const x = lerp(XH, XO, (i + 0.5) / NDa), a1 = Math.atan2(yT(x + 0.5) - yT(x - 0.5), 1), a2 = Math.atan2(S(x + 0.5, 0) - S(x - 0.5, 0), 1);
    const m1 = add(dG, 'dash', x, yT(x) + TH + 0.45, 0.2, {cast: false, mat: {smooth: true}}); m1.rotation.z = a1; m1.renderOrder = 7; dashT.push(m1);
    const m2 = add(dG, 'dash2', x, S(x, 0) + 0.55, 0.2, {cast: false, mat: {smooth: true}}); m2.rotation.z = a2; m2.renderOrder = 7; dashS.push(m2); }

  // ── насос соседа: буровая тренога, мотор, труба, струя; скважина на срезе
  const pumpG = new THREE.Group(); pumpG.position.set(KX, S(KX, -1.2), -1.2); scene.add(pumpG);
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2, m = cyl(0.07, 0.07, 4.6, 'rig', 1.0 * Math.cos(a), 2.15, 1.0 * Math.sin(a), {parent: pumpG, seg: 6}); m.rotation.set(Math.sin(a) * 0.23, 0, -Math.cos(a) * 0.23); }
  box(1.3, 0.9, 0.9, 'engine', 1.2, 0.45, 0.9, {parent: pumpG, r: 0.08}); cyl(0.07, 0.07, 0.8, 'dark', 1.5, 1.2, 0.9, {parent: pumpG, seg: 6});
  K.pipe([[0, 0.2, 1.2], [0, 0.6, 1.2], [-2, 0.6, 1.2], [-3, 0.35, -2]], 0.12, 'rig', {parent: pumpG});
  const gush = add(new THREE.ConeGeometry(0.35, 1.0, 10, 1, true), 'water', -3.1, 0.3, -2.3, {parent: pumpG, cast: false, mat: {water: true, opacity: 0.7, smooth: true}});
  const pumpSmoke = K.smoke(KX + 1.5, S(KX, -1.2) + 1.7, -0.3, 5, 0.5);
  const bore = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1), new THREE.MeshStandardMaterial({color: COL.rig, roughness: 0.7})); bore.position.z = 0.09; bore.renderOrder = 3; scene.add(bore);
  const BTop = S(KX, 0) - 0.02, BBot = G + 0.4;

  const cG = new THREE.Color(COL.field), cG2 = new THREE.Color('#5fa83c'), cDry = new THREE.Color('#c9a86a');
  const animate = (q) => {
    const t = q.t ?? 0, L = sm(q.lid ?? 1);
    lid.visible = L < 0.995; lid.position.set(0, -26 * L * L, 30 * L);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    const drop = sm(q.drop ?? 0); setAq(drop);
    const fl = (q.flow ?? 1) * (1 - sm((drop - 0.35) / 0.55)); setTW(Math.max(0, fl));
    // точки воды: от головы к выходу (чистая функция t)
    dots.forEach((d, i) => { const u = ((i / ND + t * 0.045) % 1 + 1) % 1, x = lerp(XH + 0.3, XO + 0.8, u); d.position.set(x, yT(x) + 0.22, 0.15); d.visible = fl > 0.05; d.scale.setScalar(Math.max(0.01, sm(fl * 2))); });
    // капли в горе
    const sp = q.seep ?? 0;
    seepD.forEach((d, i) => { const x = -86 + (i % 12) * 3 + 0.8 * Math.sin(i * 3.1), y0 = S(x, 0) - 0.6, y1 = WT0(x) + 0.1, u = ((hash3(i, 1, 1) + t * 0.32) % 1 + 1) % 1; d.position.set(x, lerp(y0, y1, u), 0.14); d.visible = sp > 0.02 && x < -45; d.scale.setScalar(Math.max(0.01, sm(sp * 2) * (1 - sm((u - 0.85) / 0.15)))); });
    // вороты
    const lf = q.lift ?? 0;
    winds.forEach((w, k) => { const ph = ((lf + k * 0.37) % 1 + 1) % 1, up = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2), by = lerp(w.bot, w.top - 0.55, up); w.bk.position.set(w.x, by, 0.2); w.rope.scale.y = Math.max(0.01, w.top - by - 0.15); w.rope.position.set(w.x, (w.top + by + 0.15) / 2, 0.18); w.roll.rotation.x = lf * 14; });
    // огонёк
    const lp = q.lamp ?? -1; lamp.visible = lp > 0.001 && lp < 0.999; const lx = lerp(XO - 1, XH + 1, sm(Math.max(0, Math.min(1, lp)))); lamp.position.set(lx, yT(lx) + 0.75 + 0.05 * Math.sin(t * 6), 0.2);
    // пунктиры
    const s = q.slope ?? 0; for (let i = 0; i < NDa; i++) { const v = sm(s * NDa * 1.15 - i); dashT[i].visible = v > 0.01; dashS[i].visible = v > 0.01; dashT[i].scale.set(v, 1, 1); dashS[i].scale.set(v, 1, 1); }
    // сады: канавки, цвет полей
    const irr = q.irr ?? 0; ditches.forEach((m, i) => { const v = sm(irr * 2.2 - i * 0.4) * (1 - sm((drop - 0.5) / 0.4)); m.visible = v > 0.01; m.scale.y = 1; m.position.y = -0.5 * (1 - v); });
    fieldM.color.copy(cG).lerp(cG2, sm(irr)).lerp(cDry, sm((drop - 0.45) / 0.5));
    arkM.visible = fl > 0.03; pond.position.y = base(PX) - 0.5 - 0.5 * sm((drop - 0.5) / 0.5);
    // насос
    const pm = sm(q.pump ?? 0); pumpG.visible = pm > 0.002; pumpG.scale.set(1, Math.max(0.01, pm), 1);
    const bl = sm(((q.pump ?? 0) - 0.3) / 0.7); bore.visible = bl > 0.002; const bb = lerp(BTop, BBot, bl); bore.scale.y = Math.max(0.01, BTop - bb); bore.position.set(KX, (BTop + bb) / 2, 0.09);
    gush.visible = (q.pump ?? 0) > 0.95; gush.scale.setScalar(0.8 + 0.2 * Math.sin(t * 11) ** 2); pumpSmoke(t, (q.pump ?? 0) > 0.95 ? 1 : 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
