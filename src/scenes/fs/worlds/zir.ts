// @ts-nocheck
// Мир «Зир — холодильник из двух горшков» (13.12, «ШТА?!»): деревня на севере Нигерии, жара. 1 ед. ≈ 10 см.
// В центре (0,0,0) — зир: большой глиняный горшок, в нём маленький, щель с песком, сверху мокрая ткань.
// Разрез по плоскости z=0: передние половины (frontG) уезжают вверх, задние с сечениями остаются.
// Вокруг: базарный прилавок с овощами (SX,SZ), круглые хижины с соломенными крышами, забор из циновок, ним, баобаб, пальмы, холмы.
// q: t, inner (маленький горшок опускается 0..1), sand (уровень песка 0..1), wet (мокрый песок 0..1), pour (кувшин льёт 0..1),
//    cloth (ткань 0 — нет, 1 — лежит), cut (разрез 0..1), vap (испарение 0..1), seep (капли сквозь стенку 0..1), heat (стрелки тепла 0..1),
//    tout / tin (термометры, °C), rot (овощи на рынке портятся 0..1), hum (влажный день: тучи, испарение стоп 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
// ── профили горшков (радиус от высоты)
const Ro = (y) => (y <= 3.6 ? 2.35 + 1.4 * Math.sin(cl(y / 3.6) * Math.PI / 2) : 3.75 - 0.5 * sm((y - 3.6) / 2.0));
const WO = 0.32, BO = 0.35, HO = 6.1;
const Ri = (y) => (y <= 4 ? 1.5 + 1.0 * Math.sin(cl((y - 1) / 3) * Math.PI / 2) : 2.5 - 0.25 * sm((y - 4) / 2.2));
const YI = 1.0, WI = 0.25, BI = 0.3, HI = 6.5;
const outerProf = () => { const P = [[0, 0]]; for (let i = 0; i <= 16; i++) { const y = 5.6 * i / 16; P.push([Ro(y), y]); }
  P.push([3.45, 5.75], [3.45, HO], [Ro(5.6) - WO, HO]); for (let i = 16; i >= 0; i--) { const y = lerp(BO, 5.6, i / 16); P.push([Ro(y) - WO, y]); } P.push([0, BO]); return P; };
const innerProf = () => { const P = [[0, YI]]; for (let i = 0; i <= 14; i++) { const y = lerp(YI, 6.2, i / 14); P.push([Ri(y), y]); }
  P.push([2.4, 6.25], [2.4, HI], [Ri(6.2) - WI, HI]); for (let i = 14; i >= 0; i--) { const y = lerp(YI + BI, 6.2, i / 14); P.push([Ri(y) - WI, y]); } P.push([0, YI + BI]); return P; };
const sandProf = (L) => { const yb = BO + 0.01, top = Math.max(L, YI - 0.01), P = [[0, yb]];
  for (let i = 0; i <= 12; i++) { const y = lerp(yb, top, i / 12); P.push([Ro(y) - WO - 0.02, y]); }
  if (top <= YI) { P.push([0, top]); return P; }
  for (let i = 12; i >= 0; i--) { const y = lerp(YI, top, i / 12); P.push([Ri(y) + 0.02, y]); }
  P.push([Ri(YI) + 0.02, YI - 0.01], [0, YI - 0.01]); return P; };
const lathe = (P, front, seg = 22) => new THREE.LatheGeometry(P.map((p) => new THREE.Vector2(p[0], p[1])), seg, front ? -Math.PI / 2 : Math.PI / 2, Math.PI);
const capGeo = (P, left) => { const s = new THREE.Shape(); P.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ShapeGeometry(s); if (left) g.scale(-1, 1, 1); return g; };

export function S(x, z) {
  const d = Math.hypot(x + 30, z + 20), f = sm((d - 110) / 120);
  return f * (2.5 * vnoise(x * 0.012, 1, z * 0.012) + 1.2 * vnoise(x * 0.04, 2, z * 0.04)) + sm((-z - 230) / 120) * 16 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1));
}
const SX = -62, SZ = -42; // прилавок
export const T = {
  pot: [0.6, 2.6, 3.7], inner: [0.4, 6.5, 2.2], sand: [2.9, 5.9, 0.9], cloth: [0.5, 6.6, 1.2], wall: [3.5, 3.2, 0.1], veg: [-0.6, 3.4, -0.9],
  tout: [6.3, 6.4, 1.4], tin: [1.2, 5.2, -0.45], stall: [SX, 9.5, SZ + 3], egg: [SX, 9.6, SZ + 2], village: [-50, 22, -150], heat: [2.8, 4.4, 0.35],
  jug: [-3.4, 8.6, -0.6], sun: [-40, 60, -200],
};
export const CAMS = {
  village: {pos: [40, 30, 95], look: [-40, 8, -50], fov: 42},
  stall: {pos: [-30, 18, 2], look: [-62, 8, -42], fov: 40},
  stallC: {pos: [-49, 14, -22], look: [-62, 8.8, -42], fov: 40},
  pot: {pos: [14, 13, 24], look: [0, 3.6, 0], fov: 40},
  potTop: {pos: [8, 19, 15], look: [0, 4.4, 0], fov: 40},
  pot2: {pos: [6, 11, 27], look: [0, 3.8, 0], fov: 40},
  cut: {pos: [0, 7.5, 27], look: [0, 3.6, 0], fov: 40},
  cutC: {pos: [2.6, 5.2, 15], look: [1.9, 3.7, 0], fov: 40},
  therm: {pos: [6.5, 6.5, 21], look: [3.3, 3.8, 0], fov: 40},
  days: {pos: [24, 14, 36], look: [-22, 5, -18], fov: 40},
  side: {pos: [16, 10, 27], look: [-1, 5.5, -4], fov: 42},
  cover: {pos: [15, 11, 25], look: [0, 3.8, 0], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 3.2, 0], r: [34, 26], h: [16, 6], a: [-80, 40], fov: 42},
  mid: {c: [0, 3.2, 0], r: [24, 20], h: [10, 6], a: [30, -70], fov: 42},
  fin: {c: [0, 3.2, 0], r: [22, 32], h: [6, 16], a: [40, -80], fov: 42},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 200; scene.fog.far = 640; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -70; c.right = 70; c.top = 70; c.bottom = -70; c.far = 160; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {clayP: '#c97a4c', clayCut: '#a85a38', clayI: '#d68e5c', clayICut: '#b4683f', sandD: '#e9cc92', adobe: '#c98a5a', adobeDark: '#a86c44',
    thatch: '#cdb06a', thatchD: '#a88c4c', zana: '#c9a656', laterite: '#d39a62', tomato: '#d8402e', egg: '#5a2f6e', stem: '#4f8a3a', cloth: '#d8c9aa',
    glassT: '#eef6ff', basket: '#b98d4e', grassDry: '#c8b26a', palm: '#8a6a4c', frond: '#5c9a4a', frond2: '#86b55a', cloudG: '#c3c7d0', hot: '#f07a3c', drop: '#3f9ae0'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля: латерит и песок, сухая трава
  { const X0 = -380, X1 = 380, Z0 = 150, Z1 = -380, st = 5, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#d9a46a'), cB = new THREE.Color('#e6c08a'), cC = new THREE.Color('#c48a58');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 30;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 2; z += (hash3(i, j, 2) - 0.5) * 2; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.25 : 0), z);
      c.copy(cA).lerp(cB, vnoise(x * 0.03, 0, z * 0.03)).lerp(cC, hash3(i, j, 4) * 0.3); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  // дальние холмы
  for (const [z0, z1, role, amp, base] of [[-250, -310, 'hillMid', 22, 6], [-300, -375, 'hillFar', 40, 14]]) {
    const nx = 76, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-380, 380, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, mat: {side: DS}, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#c99f78' : '#c3b2ac', flatShading: true, roughness: 1, side: DS})});
  }
  { const r = rnd(5); for (let i = 0; i < 160; i++) { const a = r() * 6.283, d = 16 + r() * 240, x = d * Math.sin(a), z = d * Math.cos(a) * 0.9 - 30;
      if (Math.hypot(x - SX, z - SZ) < 24 || z > 120) continue;
      add(blob(0.9 + r() * 0.9, 300 + i, 0.4, 2.4, 1, 0.55, 1, 0), 'grassDry', x, S(x, z) + 0.2, z, {cast: false}); }
    for (let i = 0; i < 70; i++) { const a = r() * 6.283, d = 6 + r() * 40, x = d * Math.sin(a), z = d * Math.cos(a);
      add(blob(0.12 + r() * 0.22, 500 + i, 0.3, 1.3, 1.2, 0.6, 1), r() < 0.5 ? 'stone' : 'adobeDark', x, S(x, z) + 0.04, z, {cast: false}); } }

  // ── зир: задние половины + сечения (backG), передние (frontG)
  const backG = new THREE.Group(), frontG = new THREE.Group(); backG.position.y = 0.03; frontG.position.y = 0.03; scene.add(backG, frontG);
  const clayM = M('clayP', {side: DS}), clayCutM = M('clayCut', {side: DS}), clayIM = M('clayI', {side: DS}), clayICutM = M('clayICut', {side: DS});
  const sandM = new THREE.MeshStandardMaterial({color: '#e9cc92', flatShading: true, roughness: 1, side: DS});
  const sandCutM = new THREE.MeshStandardMaterial({color: '#dcbb80', flatShading: true, roughness: 1, side: DS});
  const mesh = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const OP = outerProf(), IP = innerProf();
  mesh(lathe(OP, false), clayM, backG); mesh(lathe(OP, true), clayM, frontG);
  mesh(capGeo(OP, false), clayCutM, backG); mesh(capGeo(OP, true), clayCutM, backG);
  // маленький горшок: свои группы (опускается внутрь)
  const innerB = new THREE.Group(), innerF = new THREE.Group(); backG.add(innerB); frontG.add(innerF);
  mesh(lathe(IP, false), clayIM, innerB); mesh(lathe(IP, true), clayIM, innerF);
  mesh(capGeo(IP, false), clayICutM, innerB); mesh(capGeo(IP, true), clayICutM, innerB);
  // овощи внутри (только в задней половине)
  { const r = rnd(77); const tomM = new THREE.MeshStandardMaterial({color: '#d8402e', flatShading: true, roughness: 0.7}), eggM = new THREE.MeshStandardMaterial({color: '#5a2f6e', flatShading: true, roughness: 0.6}), stM = M('stem');
    const rows = [[1.85, 6], [2.7, 7], [3.55, 8], [4.35, 8]];
    rows.forEach(([y, n], k) => { const rc = Ri(y) - WI - 0.55; for (let i = 0; i < n; i++) { const a = Math.PI * (0.08 + 0.84 * (i + r() * 0.5) / n) + Math.PI, rr = rc * (0.35 + 0.6 * r());
      const x = rr * Math.cos(a), z = Math.min(-0.55, rr * Math.sin(a)); const isE = (i + k) % 3 === 0;
      if (isE) { const e = mesh(new THREE.SphereGeometry(0.42, 10, 8), eggM, innerB); e.scale.set(1, 0.85, 2.0); e.position.set(x, y, z); e.rotation.y = r() * 3; const cp = mesh(new THREE.ConeGeometry(0.3, 0.35, 7), stM, e); cp.position.set(0, 0, 0.42); cp.rotation.x = Math.PI / 2; }
      else { const tm = mesh(new THREE.SphereGeometry(0.46, 12, 9), tomM, innerB); tm.scale.set(1, 0.85, 1); tm.position.set(x, y, z); const st = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 5), stM, innerB); st.position.set(x, y + 0.44, z); } } }); }
  // песок: геометрия пересобирается по уровню (детерминированно)
  const sandB = mesh(new THREE.BufferGeometry(), sandM, backG), sandF = mesh(new THREE.BufferGeometry(), sandM, frontG);
  const sandCR = mesh(new THREE.BufferGeometry(), sandCutM, backG), sandCL = mesh(new THREE.BufferGeometry(), sandCutM, backG);
  let lastL = null;
  const setSand = (L) => { if (lastL !== null && Math.abs(L - lastL) < 1e-5) return; lastL = L; const P = sandProf(L);
    for (const [m, g] of [[sandB, lathe(P, false)], [sandF, lathe(P, true)], [sandCR, capGeo(P, false)], [sandCL, capGeo(P, true)]]) { m.geometry.dispose(); m.geometry = g; } };
  // ткань
  const cloth = (() => { const nr = 12, na = 40, P = [], I = [];
    const cy = (r) => (r < 2.4 ? 6.58 - 0.25 * (1 - (r / 2.4) ** 2) : r < 3.5 ? lerp(6.58, 6.16, (r - 2.4) / 1.1) : 6.16 - (r - 3.5) * 1.7);
    for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const r = 4.1 * j / nr, a = i / na * Math.PI * 2; P.push(r * Math.sin(a), cy(r) + 0.06 * Math.sin(a * 7) * (r / 4.1) ** 2, r * Math.cos(a)); }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i, b = a + 1, c = a + na + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return mesh(g, M('cloth', {side: DS}), scene); })();
  // термометры
  const thermo = (len, parent, board) => { const g = new THREE.Group(); parent.add(g);
    const tb = cyl(0.15, 0.15, len, 'glassT', 0, len / 2 + 0.2, 0, {parent: g, seg: 10, mat: {water: true, opacity: 0.5, smooth: true}}); tb.renderOrder = 6;
    add(new THREE.SphereGeometry(0.28, 12, 10), 'red', 0, 0.1, 0, {parent: g, mat: {smooth: true}});
    const col = cyl(0.08, 0.08, 1, 'red', 0, 0.5, 0, {parent: g, seg: 8, mat: {smooth: true}});
    if (board) { box(1.1, len + 1.4, 0.2, 'wood', 0, len / 2 + 0.2, -0.3, {parent: g, r: 0.05}); for (let k = 1; k < 10; k++) box(0.42, 0.07, 0.06, 'dark', 0.38, 0.2 + len * k / 10, -0.17, {parent: g, r: 0.01, cast: false});
      box(0.25, 3, 0.25, 'woodDark', 0, -1.2, -0.3, {parent: g, r: 0.03}); }
    return {g, col, len}; };
  const thOut = thermo(7, scene, true); thOut.g.position.set(6.3, 1.1, 1.2); thOut.g.rotation.y = -0.35;
  const thIn = thermo(4.4, innerB, false); thIn.g.position.set(1.2, YI + BI + 0.05, -0.45); thIn.g.rotation.z = -0.08;
  const setT = (th, T) => { const h = Math.max(0.05, th.len * cl(T / 50)); th.col.scale.y = h; th.col.position.y = 0.2 + h / 2; };
  // кувшин и струя
  const jug = new THREE.Group(); scene.add(jug);
  { const JP = [[0, 0], [0.75, 0], [1.25, 0.6], [1.35, 1.35], [1.05, 2.05], [0.45, 2.45], [0.52, 2.95], [0.3, 2.95], [0, 2.9]];
    const jb = mesh(lathe(JP, false, 16), clayM, jug); const jf = mesh(lathe(JP, true, 16), clayM, jug); jb.position.y = jf.position.y = -2.95; }
  const stream = cyl(0.13, 0.13, 1, 'water', -2.6, 0, -0.62, {seg: 8, cast: false, mat: {water: true, opacity: 0.8, smooth: true}}); stream.renderOrder = 6;
  const sStream = cyl(0.16, 0.16, 1, 'sandD', 2.6, 0, -0.62, {seg: 8, cast: false});
  // пар: полупрозрачные клочья у наружной стенки
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.17, depthWrite: false, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.15});
  const NW = 16, wisps = []; for (let i = 0; i < NW; i++) { const m = new THREE.Mesh(blob(0.38, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; scene.add(m); wisps.push(m); }
  // капли воды сквозь стенку (на сечении)
  const dropM = new THREE.MeshBasicMaterial({color: '#3f9ae0'});
  const ND = 28, drops = []; for (let i = 0; i < ND; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dropM); d.renderOrder = 7; scene.add(d); drops.push(d); }
  // стрелки тепла: от овощей наружу
  const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
  const aG = arrowGeo(3.5, 0.95), aM = new THREE.MeshBasicMaterial({color: '#f07a3c', side: DS, transparent: true, opacity: 0.92, depthWrite: false});
  const arrows = []; for (const [sx, y] of [[1, 2.6], [-1, 2.6], [1, 4.4], [-1, 4.4]]) { const m = new THREE.Mesh(aG, aM); m.position.set(sx * 0.7, y + 0.03, 0.4); m.renderOrder = 9; scene.add(m); arrows.push({m, sx}); }

  const spareM = clayM.clone();
  // ── у зира: корзина с помидорами, запасные горшки вверх дном, большой кувшин для воды, миска
  { const bx = -7.5, bz = 5; cyl(1.9, 1.6, 1.7, 'basket', bx, 0.85, bz, {seg: 14, open: true, mat: {side: DS}}); cyl(1.75, 1.75, 0.2, 'basket', bx, 0.12, bz, {seg: 14});
    const r = rnd(9); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, rr = i ? 1.05 : 0; add(new THREE.SphereGeometry(0.46, 12, 9), 'tomato', bx + rr * Math.cos(a), 1.55 + (i ? 0 : 0.35) + r() * 0.1, bz + rr * Math.sin(a), {mat: {smooth: true}}); } }
  for (const [x, z, s] of [[9.5, -7, 0.55], [12.5, -4.5, 0.5]]) { const g = mesh(lathe(OP, false), spareM, scene); const g2 = mesh(lathe(OP, true), spareM, scene); for (const m of [g, g2]) { m.scale.set(s, -s, s); m.position.set(x, HO * s + 0.02, z); } }
  { const JP = [[0, 0], [1.6, 0], [2.8, 1.6], [3.0, 3.4], [2.2, 5.2], [1.2, 5.8], [1.35, 6.3], [0, 6.3]]; const g = mesh(new THREE.LatheGeometry(JP.map((p) => new THREE.Vector2(p[0], p[1])), 18), clayIM, scene); g.position.set(-9, 0.02, -7); }
  cyl(1.2, 0.7, 0.6, 'clayI', 6.5, 0.32, -5, {seg: 14});

  // ── прилавок на базаре
  const tomSt = new THREE.MeshStandardMaterial({color: '#d8402e', flatShading: true, roughness: 0.7}), eggSt = new THREE.MeshStandardMaterial({color: '#5a2f6e', flatShading: true, roughness: 0.6});
  const pileG = new THREE.Group(); pileG.position.set(SX, 8.85, SZ); scene.add(pileG);
  for (const [dx, dz] of [[-14, -5], [14, -5], [-14, 5], [14, 5]]) box(0.8, 8.4, 0.8, 'woodDark', SX + dx, 4.2, SZ + dz, {r: 0.05});
  box(30, 0.8, 11.5, 'wood', SX, 8.4, SZ, {r: 0.1});
  for (const [dx, dz] of [[-16, -7], [16, -7], [-16, 7], [16, 7]]) box(0.7, 21, 0.7, 'woodDark', SX + dx, 10.5, SZ + dz, {r: 0.05});
  box(37, 0.7, 18, 'thatch', SX, 21.2, SZ, {r: 0.2, rot: [0.06, 0, 0]});
  { const r = rnd(31); const pile = (cx, cz, n, egg) => { for (let k = 0; k < n; k++) { const m = n - k; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) {
      const x = cx + (i - (m - 1) / 2) * 0.95 + (r() - 0.5) * 0.15, z = cz + (j - (m - 1) / 2) * (egg ? 0.95 : 0.95), y = 0.45 + k * 0.72;
      if (egg) { const e = mesh(new THREE.SphereGeometry(0.42, 10, 8), eggSt, pileG); e.scale.set(1, 0.85, 1.0); e.position.set(x, y, z); }
      else { const t = mesh(new THREE.SphereGeometry(0.46, 12, 9), tomSt, pileG); t.scale.set(1, 0.85, 1); t.position.set(x, y, z); } } } };
    pile(-8.5, 0, 4, false); pile(0, 0, 4, true); pile(8.5, 0, 4, false); }
  for (const dx of [-9, 0, 9]) { cyl(1.7, 1.4, 1.6, 'basket', SX + dx, 0.8, SZ + 9, {seg: 14, open: true, mat: {side: DS}}); cyl(1.55, 1.55, 0.2, 'basket', SX + dx, 1.3, SZ + 9, {seg: 14}); }
  cyl(2.4, 2.0, 1.4, 'clayI', SX + 18, 0.7, SZ + 6, {seg: 14});

  // ── деревня: круглые хижины с соломенными крышами, прямоугольные дома, забор из циновок
  const rhut = (x, z, r, h, ry) => { const y = S(x, z) - 0.4; cyl(r, r * 1.04, h, 'adobe', x, y + h / 2, z, {seg: 14});
    add(new THREE.ConeGeometry(r * 1.32, h * 0.95, 14, 1), 'thatch', x, y + h + h * 0.95 / 2 - 1.2, z);
    add(new THREE.ConeGeometry(r * 0.3, h * 0.3, 10, 1), 'thatchD', x, y + h + h * 0.95 - 1.0, z);
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g); box(r * 0.42, h * 0.62, 1.2, 'door', 0, h * 0.31, r * 0.97, {parent: g, r: 0.1}); };
  const hut = (x, z, w, d, h, ry) => { const g = new THREE.Group(); g.position.set(x, S(x, z) - 0.4, z); g.rotation.y = ry; scene.add(g);
    box(w, h, d, 'adobe', 0, h / 2, 0, {parent: g, r: 0.6}); box(w + 2, 1.6, d + 2, 'adobeDark', 0, h + 0.3, 0, {parent: g, r: 0.4});
    box(8, 15, 1.4, 'door', -w * 0.2, 7.5, d / 2 + 0.3, {parent: g, r: 0.2}); for (const sx of [0.18, 0.36]) box(4.5, 4.5, 1.4, 'glassDark', w * sx, h * 0.6, d / 2 + 0.3, {parent: g, r: 0.2}); };
  [[-120, -95, 16, 17, 0.2], [-62, -150, 18, 18, -0.3], [40, -165, 17, 17, 0.4], [118, -112, 16, 16, -0.6], [-175, -45, 18, 18, 0.9], [168, -42, 17, 17, -0.9], [95, -225, 20, 19, 0], [-150, -205, 19, 18, 0.3], [-10, -215, 16, 17, 0.1], [-95, -270, 18, 18, 0]]
    .forEach(([x, z, r, h, ry]) => rhut(x, z, r, h, ry));
  hut(-20, -120, 52, 40, 26, 0.05); hut(78, -128, 46, 38, 24, -0.2); hut(-200, -120, 50, 40, 26, 0.5);
  { const r = rnd(41); for (let x = -40; x < 70; x += 9.2) { const z = -70 + 3 * Math.sin(x * 0.05); box(9, 15 + r() * 2, 0.6, 'zana', x, S(x, z) + 7.5, z, {r: 0.05, rot: [(r() - 0.5) * 0.06, (r() - 0.5) * 0.1, (r() - 0.5) * 0.03]}); box(0.6, 18, 0.6, 'woodDark', x + 4.6, S(x, z) + 9, z + 0.5, {r: 0.05}); } }
  // деревья: ним у зира, баобаб, пальмы
  K.tree(38, 0, -52, 26, 12, 11, {leafA: 'leafDark', leafB: 'leaf'});
  K.tree(60, 0, -95, 24, 11, 13, {leafA: 'leafDark', leafB: 'leaf'});
  { const bx = 120, bz = -170, y = S(bx, bz); cyl(8, 11, 30, 'trunk', bx, y + 15, bz, {seg: 12});
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283, L2 = 14; K.tube([[bx, y + 27, bz], [bx + L2 * 0.5 * Math.cos(a), y + 34, bz + L2 * 0.5 * Math.sin(a)], [bx + L2 * Math.cos(a), y + 38, bz + L2 * Math.sin(a)]], 1.6, 'trunk', {n: 8, rs: 6});
      add(blob(5, 900 + k, 0.2, 1.5, 1.3, 0.7, 1.3), 'leafDark', bx + L2 * Math.cos(a), y + 40, bz + L2 * Math.sin(a)); } }
  const palm = (x, z, h, seed, s) => { const r = rnd(seed), g = new THREE.Group(); g.position.set(x, S(x, z) - 0.5, z); g.scale.setScalar(s); scene.add(g); const bend = (r() - 0.5) * 1.4;
    K.tube([[0, 0, 0], [bend * 0.2, h * 0.35, 0], [bend * 0.6, h * 0.7, 0.1], [bend, h, 0]], 0.2, 'palm', {parent: g, n: 10, rs: 7});
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + r(), f = new THREE.Group(); f.position.set(bend, h, 0); f.rotation.set(0, a, -0.35 - r() * 0.4); g.add(f);
      add(blob(0.5, seed * 7 + k, 0.15, 1.2, 3.4, 0.16, 0.75, 1), k % 2 ? 'frond' : 'frond2', 1.45, 0, 0, {parent: f}); } };
  [[-140, -150, 5.5], [-128, -165, 6.2], [150, -80, 5], [30, -260, 6], [-60, -230, 5.4]].forEach(([x, z, h], i) => palm(x, z, h, 20 + i, 8));
  // небо: облака; тучи влажного дня
  const clouds = [cloud(sky, -160, 150, -330, 16, 61), cloud(sky, 90, 170, -340, 18, 62), cloud(sky, 230, 140, -300, 14, 63)];
  const humid = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); sky.add(g); const P_ = [[0, 0, 0, 1.5], [-1.6, -0.25, 0.1, 1.05], [1.6, -0.2, -0.1, 1.15], [0.7, 0.75, 0, 0.95], [-0.7, 0.6, 0.1, 0.85], [2.7, -0.45, 0, 0.7], [-2.6, -0.5, 0, 0.65]];
    P_.forEach((p, k) => add(blob(p[3] * 22, 80 + i * 9 + k, 0.12, 1.4, 1.1, 0.85, 0.8), 'cloudG', p[0] * 22, p[1] * 22, p[2] * 22, {parent: g, cast: false, recv: false})); g.position.set(-440 - i * 120, 95 + (i % 2) * 30, -280 - (i % 2) * 40); g.userData.x0 = g.position.x; humid.push(g); }

  const cTom = new THREE.Color('#d8402e'), cEgg = new THREE.Color('#5a2f6e'), cRot = new THREE.Color('#6b4a2a'), cRotE = new THREE.Color('#5d4a30');
  const cSand = new THREE.Color('#e9cc92'), cSandW = new THREE.Color('#9a7448'), cSandC = new THREE.Color('#dcbb80'), cSandCW = new THREE.Color('#8c6a42');
  const cClay = new THREE.Color('#c97a4c'), cClayW = new THREE.Color('#a85e3c'), cCut = new THREE.Color('#a85a38'), cCutW = new THREE.Color('#8e4a30');
  const animate = (q) => {
    const t = q.t ?? 0, hum = sm(q.hum ?? 0);
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.6 + 0.2 * i); });
    humid.forEach((g, i) => { g.visible = hum > 0.01; g.position.x = g.userData.x0 + hum * (520 + i * 60); });
    const inn = sm(q.inner ?? 1); innerB.visible = innerF.visible = inn > 0.001; innerB.position.y = innerF.position.y = 14 * (1 - inn);
    const sd = cl(q.sand ?? 1); setSand(lerp(YI - 0.01, 5.85, sd)); const L = lerp(YI - 0.01, 5.85, sd);
    sStream.visible = sd > 0.01 && sd < 0.985; sStream.scale.y = Math.max(0.01, 22 - L); sStream.position.y = (22 + L) / 2;
    const w = sm(q.wet ?? 1); sandM.color.copy(cSand).lerp(cSandW, w); sandCutM.color.copy(cSandC).lerp(cSandCW, w); clayM.color.copy(cClay).lerp(cClayW, w * 0.7); clayCutM.color.copy(cCut).lerp(cCutW, w * 0.7);
    // кувшин: опускается сверху, наклоняется, льёт, уходит вверх
    const pr = cl(q.pour ?? 0), pin = sm(pr / 0.2), pout = sm((pr - 0.85) / 0.15), tilt = sm((pr - 0.15) / 0.2) * (1 - sm((pr - 0.75) / 0.12));
    jug.visible = pr > 0.001 && pr < 0.999; jug.position.set(-2.6, 7.7 + 14 * (1 - pin) + 14 * pout, -0.62); jug.rotation.z = -lerp(0.15, 0.8, tilt) * Math.PI;
    stream.visible = tilt > 0.9; stream.scale.y = Math.max(0.01, 7.6 - L); stream.position.y = (7.6 + L) / 2;
    const c = sm(q.cloth ?? 1); cloth.visible = c > 0.005; cloth.position.y = 12 * (1 - c);
    const cu = sm(q.cut ?? 0); frontG.visible = cu < 0.995; frontG.position.set(0, 0.03 + 32 * cu, 6 * cu);
    thIn.g.visible = cu > 0.5; setT(thOut, q.tout ?? 40); setT(thIn, q.tin ?? 31);
    const vap = cl(q.vap ?? 1) * (1 - hum);
    wisps.forEach((m, i) => { const th = (i / NW) * 6.283 + hash3(i, 1, 2), y0 = 1.3 + 3.8 * hash3(i, 2, 3), u = ((t * 0.22 + hash3(i, 3, 4)) % 1 + 1) % 1;
      const r = Ro(y0) + 0.35 + u * 1.3, y = y0 + u * 2.6; m.position.set(r * Math.sin(th), y, r * Math.cos(th));
      const v = sm(vap * 1.5) * Math.sin(Math.PI * u); const sc = Math.max(0.01, (0.6 + u * 1.5) * v); m.scale.set(sc * 1.5, sc * 0.55, sc * 1.5); m.rotation.set(u * 2 + i, i, u);
      m.visible = v > 0.02 && !(cu > 0.3 && Math.cos(th) > -0.1); });
    const sp = cl(q.seep ?? 0) * (1 - hum);
    drops.forEach((d, i) => { const s = i % 2 ? 1 : -1, y = 1.4 + (Math.floor(i / 2) % 7) * 0.62, u = ((t * 0.32 + hash3(i, 5, 6)) % 1 + 1) % 1;
      const r = lerp(Ri(y) + 0.15, Ro(y) + 0.12, u); d.position.set(s * r, y + 0.03, 0.15); d.visible = sp > 0.02 && cu > 0.95 && u < 0.97; d.scale.setScalar(Math.max(0.01, sm(sp * 2))); });
    const ht = cl(q.heat ?? 0); arrows.forEach(({m, sx}, k) => { const v = sm(ht * 1.8 - (k % 2) * 0.25 - Math.floor(k / 2) * 0.35); m.visible = v > 0.01 && cu > 0.95; m.scale.set(sx * Math.max(0.01, v), Math.max(0.01, v), 1); });
    const rt = sm(q.rot ?? 0); tomSt.color.copy(cTom).lerp(cRot, rt); eggSt.color.copy(cEgg).lerp(cRotE, rt); pileG.scale.y = 1 - 0.22 * rt;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
