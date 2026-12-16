// @ts-nocheck
// Мир «Самовар» (16.12, «Минута знаний!»): дача, золотой вечер. 1 ед. ≈ 10 см. Каркас — solnduh (земля, холмы, дом, сад).
// В центре (0,0,0) — деревянный настил, на нём стол со скатертью; на столе (y=TOP) — жаровой самовар: поддон с дырочками,
// тулово с водой, внутри — жаровая труба с углями и пламенем, сверху — конфорка и съёмная труба-удлинитель с дымом.
// Разрез: передняя половина (fr) уезжает вверх, на срезе — вода вокруг трубы, стенки, угли, пламя.
// Слева у сада — костёр с котелком на треноге (сравнение: жар уходит мимо котелка).
// q: t, cut (разрез 0..1), fire (угли/пламя 0..1), heat (нагрев воды 0..1), hx (стрелки жара в воду 0..1), air (воздух снизу и дым вверх 0..1),
//    pot (стрелки у котелка 0..1), loop (стрелки круговорота воды 0..1), bub (пузырьки 0..1), boil (кипение: много пузырей и пар 0..1),
//    chim (труба-удлинитель снята 0..1), boot (сапог на трубе 0..1), pump (качание сапога 0..1), tea (чайник на конфорке 0..1),
//    pour (струя из крана 0..1), cup (налито в чашку 0..1), smoke (дым из трубы 0..1)
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise, hash3, house} from '../kit';

export const NEAR = 0.3;
const cl = (v) => Math.min(1, Math.max(0, v));
const DS = THREE.DoubleSide;
const Y0 = 0.4;            // верх настила
const TOP = 8.0;           // верх скатерти
const SY = TOP + 0.03;     // низ самовара
const FP = [-24, 0, 8];    // костёр

export function S(x, z) {
  const d = Math.hypot(x, z + 40), f = sm((d - 170) / 120);
  return f * (3 * vnoise(x * 0.012, 1, z * 0.012) + 1.5 * vnoise(x * 0.04, 2, z * 0.04)) + sm((-z - 300) / 100) * 26 * (0.5 + 0.5 * Math.sin(x * 0.011 + 1));
}
const W = (p) => [p[0], p[1] + SY, p[2]];
export const T = {
  samovar: W([-1.9, 4.4, 1.2]), pipe: W([0.2, 4.6, 0.15]), coals: W([0.1, 1.7, 0.25]), water: W([1.25, 2.4, 0.1]), holes: W([0.88, 1.25, 0.25]),
  chim: W([0.4, 8.0, 0.2]), top: W([0.9, 6.0, 0.4]), cones: [-5.9, TOP + 1.0, 1.6], boot: [5.0, 1.3, 6.6], tea: W([-0.6, 7.2, 0.6]), tap: W([3.4, 1.9, 0]),
  cup: [3.42, TOP + 0.7, 0.3], pot: [FP[0] + 1.2, 4.6, FP[2] + 0.8], fire: [FP[0] + 0.5, 1.0, FP[2] + 1.2], house: [-60, 30, -60],
};
export const CAMS = {
  wide: {pos: [30, 18, 40], look: [-2, 9, 0], fov: 42},
  table: {pos: [8, 14, 20], look: [0, 11.2, 0], fov: 40},
  fire: {pos: [-12, 9, 26], look: [-24, 4.5, 8], fov: 40},
  cut: {pos: [0, 12.2, 15], look: [0, 11.2, 0], fov: 40},
  coals: {pos: [0.8, 10.4, 8], look: [0, 9.9, 0], fov: 40},
  air: {pos: [4.5, 10.2, 9.5], look: [0, 9.8, 0], fov: 40},
  top: {pos: [5, 18.5, 12], look: [0, 14.2, 0], fov: 40},
  boot: {pos: [8, 12, 23], look: [2, 7.8, 2], fov: 42},
  water: {pos: [-1.5, 12.4, 10.5], look: [0, 11.4, 0], fov: 40},
  tea: {pos: [2, 16, 15.5], look: [-1, 12.8, 0], fov: 40},
  tap: {pos: [9, 11.2, 8.5], look: [3.4, 9.4, 0], fov: 40},
  cover: {pos: [0, 12.5, 17], look: [0, 11.5, 0], fov: 40},
};
export const ORBITS = {
  hook: {c: [0, 11.2, 0], r: [26, 15], h: [5, 1.2], a: [-75, 22], fov: 42},
  mid: {c: [0, 11.2, 0], r: [15, 13], h: [2.5, 1.2], a: [-30, 32], fov: 42},
  fin: {c: [0, 11.2, 0], r: [15, 26], h: [1.2, 5], a: [22, -75], fov: 42},
};
const arrowGeo = (len, w) => { const s = new THREE.Shape(), hw = w / 2, hl = w * 1.1; s.moveTo(0, -hw * 0.45); s.lineTo(len - hl, -hw * 0.45); s.lineTo(len - hl, -hw); s.lineTo(len, 0); s.lineTo(len - hl, hw); s.lineTo(len - hl, hw * 0.45); s.lineTo(0, hw * 0.45); s.closePath(); return new THREE.ShapeGeometry(s); };
const orientArrow = (m, a, b, face = [0, 0, 1]) => { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)); const L = d.length(); d.normalize();
  const f = new THREE.Vector3(...face).normalize(); const z = f.sub(d.clone().multiplyScalar(f.dot(d))).normalize(); const y = new THREE.Vector3().crossVectors(z, d);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, z)); m.position.set(...a); return L; };

// профиль тулова (r, y) в координатах самовара
const BODY = [[0.9, 1.6], [1.6, 1.75], [2.2, 2.2], [2.45, 3.0], [2.45, 4.3], [2.25, 5.0], [1.6, 5.4], [1.05, 5.55]];
const rAt = (y) => { for (let i = 1; i < BODY.length; i++) if (y <= BODY[i][1]) { const [r0, y0] = BODY[i - 1], [r1, y1] = BODY[i]; return lerp(r0, r1, (y - y0) / (y1 - y0)); } return BODY[BODY.length - 1][0]; };
const WL = 5.0, PR = 0.6, PW = 0.12; // уровень воды, радиус трубы, толщина стенки

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 200; scene.fog.far = 620; }
  scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) { const c = o.shadow.camera; c.left = -40; c.right = 40; c.top = 40; c.bottom = -40; c.far = 260; c.updateProjectionMatrix(); } });
  const K = makeKit(scene, {brass: '#d39a45', brassD: '#a8722e', soot: '#2c2522', ember: '#ff6a24', ember2: '#ffb347', coal: '#3a2c26', cloth: '#f3ece0', clothR: '#c8483a',
    plank: '#b7865a', plankD: '#9a6c46', porc: '#f6f1e8', porcB: '#3f6fb8', leather: '#4a3224', tea: '#9a4f1e', cone: '#8a5a34', iron: '#3a3c42', basket: '#c89a5a',
    jam: '#b8303a', bread: '#e0b070', tomato: '#d8402e', petal: '#f2c23a', seedD: '#5a3a22', soilD: '#6a4c38', apple: '#cf3b2e'});
  const {add, box, cyl, blob, cloud, M} = K;

  // ── земля и холмы (как в solnduh)
  { const X0 = -420, X1 = 420, Z0 = 200, Z1 = -420, st = 4, nx = (X1 - X0) / st, nz = (Z0 - Z1) / st, P = [], C = [], I = [], c = new THREE.Color();
    const cA = new THREE.Color('#8fbd5e'), cB = new THREE.Color('#b5cf74'), cC = new THREE.Color('#78a64e');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { let x = X0 + i * st, z = Z0 - j * st; const far = Math.hypot(x, z) > 30;
      if (far && i > 0 && j > 0 && i < nx && j < nz) { x += (hash3(i, j, 1) - 0.5) * 1.6; z += (hash3(i, j, 2) - 0.5) * 1.6; }
      P.push(x, S(x, z) + (far ? (hash3(i, j, 3) - 0.5) * 0.3 : 0) - 0.05, z);
      c.copy(cA).lerp(cB, vnoise(x * 0.05, 0, z * 0.05) * 0.8).lerp(cC, hash3(i, j, 4) * 0.35); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: DS})); m.receiveShadow = true; scene.add(m); }
  for (const [z0, z1, role, amp, base] of [[-300, -360, 'hillMid', 26, 8], [-350, -415, 'hillFar', 46, 18]]) {
    const nx = 84, nz = 8, P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-420, 420, i / nx), z = lerp(z0, z1, j / nz);
      P.push(x, base + amp * sm(j / nz * 1.6) * (0.55 + 0.45 * Math.sin(x * 0.012 + z0)) + 4 * vnoise(x * 0.03, j, 1) + (hash3(i, j, 9) - 0.5) * 2, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    add(g, role, 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: role === 'hillMid' ? '#9fb79a' : '#b9c4d2', flatShading: true, roughness: 1, side: DS})});
  }

  // ── настил, стол со скатертью, скамья
  for (let i = 0; i < 13; i++) box(32, 0.4, 2.3, i % 2 ? 'plank' : 'plankD', 0, 0.2, -12 + i * 2.4, {r: 0.06, cast: false});
  for (const [x, z] of [[-8.6, -4.6], [8.6, -4.6], [-8.6, 4.6], [8.6, 4.6]]) box(0.9, TOP - 0.6 - Y0, 0.9, 'plankD', x, Y0 + (TOP - 0.6 - Y0) / 2, z, {r: 0.06});
  box(19, 0.5, 10.4, 'plank', 0, TOP - 0.35, 0, {r: 0.08});
  box(15, 0.12, 8.6, 'cloth', 0, TOP - 0.06, 0, {r: 0.03});
  for (const s of [-1, 1]) box(15.02, 0.16, 0.5, 'clothR', 0, TOP - 0.06, s * 3.8, {r: 0.03, cast: false});
  // скамья позади стола
  box(18, 0.5, 2.6, 'plankD', 0, 4.6, -8.5, {r: 0.08}); for (const x of [-7.5, 7.5]) box(0.7, 4.2, 2.2, 'plankD', x, Y0 + 2.1, -8.5, {r: 0.05});

  // ── на столе: чашки на блюдцах, вазочка варенья, хлеб, корзинка шишек
  const lathe = (pts, role, seg = 16, o = {}) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, o.ps ?? 0, o.pl ?? Math.PI * 2), o.material || M(role, o.mat || {}));
  const cupAt = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, TOP + 0.03, z); g.rotation.y = ry; scene.add(g);
    const s = lathe([[0, 0], [1.05, 0.02], [1.1, 0.1], [0.5, 0.12]], 'porc', 18, {mat: {smooth: true, side: DS}}); g.add(s); s.castShadow = true;
    const c = lathe([[0, 0.12], [0.38, 0.13], [0.55, 0.4], [0.62, 0.9], [0.58, 0.92]], 'porc', 18, {mat: {smooth: true, side: DS}}); g.add(c); c.castShadow = true;
    add(new THREE.TorusGeometry(0.2, 0.05, 6, 10, Math.PI * 1.3), 'porc', 0.68, 0.55, 0, {parent: g, rot: [0, 0, -0.7]});
    add(new THREE.TorusGeometry(0.6, 0.04, 6, 18), 'porcB', 0, 0.72, 0, {parent: g, rot: [Math.PI / 2, 0, 0], cast: false});
    return g; };
  const cupA = cupAt(3.42, 0, -0.3); cupAt(-3.4, 2.9, 0.6); cupAt(5.6, 2.8, 2.2);
  const teaM = new THREE.MeshStandardMaterial({color: '#9a4f1e', roughness: 0.3});
  const teaIn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.42, 1, 16), teaM); cupA.add(teaIn);
  { const g = new THREE.Group(); g.position.set(-1.5, TOP + 0.03, 3.2); scene.add(g); g.add(lathe([[0, 0], [0.5, 0], [0.3, 0.3], [0.65, 0.8], [0.6, 0.85]], 'porc', 14, {mat: {smooth: true, side: DS}}));
    add(new THREE.CylinderGeometry(0.55, 0.5, 0.06, 14), 'jam', 0, 0.68, 0, {parent: g}); }
  { const g = new THREE.Group(); g.position.set(6.0, TOP + 0.03, -1.6); scene.add(g); add(new THREE.CylinderGeometry(1.6, 1.5, 0.15, 16), 'porc', 0, 0.08, 0, {parent: g});
    for (let i = 0; i < 4; i++) add(blob(0.6, 40 + i, 0.15, 1.2, 1.4, 0.55, 0.9), 'bread', -0.6 + i * 0.45, 0.45, (i % 2) * 0.4 - 0.2, {parent: g}); }
  { const g = new THREE.Group(); g.position.set(-5.9, TOP + 0.03, 1.4); scene.add(g); g.add(lathe([[0, 0], [1.2, 0.02], [1.45, 0.9], [1.5, 0.95]], 'basket', 12, {mat: {side: DS}}));
    const r = rnd(7); for (let i = 0; i < 9; i++) { const m = add(new THREE.ConeGeometry(0.28, 0.75, 6), 'cone', (r() - 0.5) * 1.6, 0.85 + r() * 0.25, (r() - 0.5) * 1.6, {parent: g}); m.rotation.set(r() * 2, r() * 3, 1.3 + r()); } }

  // ── самовар: группа sam, задняя половина (bk) и передняя (fr)
  const sam = new THREE.Group(); sam.position.set(0, SY, 0); scene.add(sam);
  const bk = new THREE.Group(), fr = new THREE.Group(); sam.add(bk, fr);
  const brassM = M('brass', {metal: 0.45, rough: 0.35, side: DS}), brassD = M('brassD', {metal: 0.4, rough: 0.45, side: DS});
  const sootM = M('soot', {side: DS});
  const halves = (pts, mat, seg = 20) => { for (const [g, ps] of [[bk, Math.PI / 2], [fr, -Math.PI / 2]]) { const m = lathe(pts, null, seg, {ps, pl: Math.PI, material: mat}); m.castShadow = true; m.receiveShadow = true; g.add(m); } };
  // поддон и шейка (внутри — тёмная камера поддувала)
  halves([[1.7, 0.3], [1.78, 0.45], [1.35, 0.7], [0.95, 0.9], [0.9, 1.6]], brassM);
  halves([[1.6, 0.32], [0.86, 0.9], [0.84, 1.55]], sootM, 16);
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.785; add(new THREE.SphereGeometry(0.17, 10, 8), 'brassD', 1.35 * Math.sin(a), 0.17, 1.35 * Math.cos(a), {parent: bk, mat: {smooth: true, metal: 0.4}}); }
  { const m = add(new THREE.CircleGeometry(1.65, 20), 'soot', 0, 0.31, 0, {parent: bk, cast: false}); m.rotation.x = -Math.PI / 2; }
  // дырочки поддувала на шейке: тёмные овалы, по кругу
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const m = add(new THREE.CircleGeometry(0.11, 10), 'soot', 0.95 * Math.sin(a), 1.25, 0.95 * Math.cos(a), {parent: Math.cos(a) > 0 ? fr : bk, cast: false}); m.rotation.y = a; m.scale.y = 1.6; }
  // тулово
  halves(BODY, brassM, 24);
  // пояски по тулову
  for (const y of [3.0, 4.3]) halves([[2.47, y - 0.08], [2.52, y], [2.47, y + 0.08]], brassD, 24);
  // конфорка (венец)
  halves([[1.05, 5.55], [1.12, 5.85], [0.98, 6.0], [0.72, 6.02]], brassD, 20);
  // жаровая труба: снаружи латунь, внутри сажа
  halves([[PR, 0.9], [PR, 6.05]], sootM, 16);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.5; add(new THREE.SphereGeometry(0.09, 8, 6), 'soot', 1.0 * Math.sin(a), 5.9, 1.0 * Math.cos(a), {parent: Math.cos(a) > 0 ? fr : bk, cast: false}); }
  // колосник (решётка) в трубе
  for (let i = 0; i < 4; i++) box(0.08, 0.08, 1.1, 'iron', -0.36 + i * 0.24, 1.15, 0, {parent: bk, r: 0.02, cast: false});
  // ручки — чёрное дерево на латунных ушках
  for (const s of [-1, 1]) { add(new THREE.TorusGeometry(0.55, 0.13, 6, 12, Math.PI), 'leather', s * 2.42, 4.7, 0, {parent: bk, rot: [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]}); }
  // кран (вправо, по +x) с «веткой»-ручкой
  { const g = new THREE.Group(); g.position.set(2.2, 2.1, 0); bk.add(g);
    const m = add(new THREE.CylinderGeometry(0.2, 0.26, 1.3, 10), 'brassD', 0.6, 0, 0, {parent: g, rot: [0, 0, Math.PI / 2], mat: {metal: 0.4, rough: 0.4}});
    add(new THREE.CylinderGeometry(0.17, 0.12, 0.5, 10), 'brassD', 1.2, -0.25, 0, {parent: g, mat: {metal: 0.4, rough: 0.4}});
    add(new THREE.SphereGeometry(0.24, 10, 8), 'brassD', 0.75, 0.2, 0, {parent: g, mat: {metal: 0.4, rough: 0.4, smooth: true}});
    box(0.14, 0.5, 0.75, 'brass', 0.75, 0.5, 0, {parent: g, r: 0.05}); }
  // срез: вода (слева и справа от трубы), латунная стенка, стенка трубы
  const waterM = new THREE.MeshStandardMaterial({color: '#4f8fe8', roughness: 0.4, side: DS}); const cutG = new THREE.Group(); cutG.position.z = 0.02; bk.add(cutG);
  const cCold = new THREE.Color('#4f8fe8'), cMid = new THREE.Color('#8fc6e6'), cHot = new THREE.Color('#e8874a'), tmpC = new THREE.Color();
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(), y0 = 1.78; sh.moveTo(s * (PR + PW), y0);
    for (let k = 0; k <= 16; k++) { const y = lerp(y0, WL, k / 16); sh.lineTo(s * (rAt(y) - PW), y); }
    sh.lineTo(s * (PR + PW), WL); sh.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), waterM); cutG.add(m);
    const wl = new THREE.Shape(); const ys = []; for (let k = 0; k <= 24; k++) ys.push(lerp(1.6, 5.55, k / 24));
    wl.moveTo(s * rAt(ys[0]), ys[0]); ys.forEach((y) => wl.lineTo(s * rAt(y), y)); [...ys].reverse().forEach((y) => wl.lineTo(s * (rAt(y) - PW), y)); wl.closePath();
    const mw = new THREE.Mesh(new THREE.ShapeGeometry(wl), brassD); mw.position.z = 0.005; cutG.add(mw);
    box(PW, 5.15, 0.04, 'brassD', s * (PR + PW / 2), 0.9 + 5.15 / 2, 0.0, {parent: cutG, r: 0.01, cast: false});
  }
  // угли на колоснике, пламя в трубе, шишки среди углей
  const coals = []; { const r = rnd(31); for (let i = 0; i < 11; i++) { const m = add(blob(0.17 + r() * 0.08, 80 + i, 0.3, 1.5), i % 3 ? 'coal' : 'ember', (r() - 0.5) * 0.75, 1.32 + r() * 0.75, -0.05 - r() * 0.3, {parent: bk, cast: false, mat: i % 3 ? {} : {emissive: 1, ei: 1.4}}); coals.push(m); }
    for (let i = 0; i < 3; i++) { const m = add(new THREE.ConeGeometry(0.16, 0.45, 6), 'cone', -0.25 + i * 0.25, 2.05, -0.15, {parent: bk, cast: false}); m.rotation.set(0.4, i, 1.2); } }
  const glowM = new THREE.MeshStandardMaterial({color: '#ff6a24', emissive: new THREE.Color('#ff6a24'), emissiveIntensity: 1.2, roughness: 1});
  const glows = []; { const r = rnd(32); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(blob(0.15 + r() * 0.05, 90 + i, 0.3, 1.5), glowM); m.position.set((r() - 0.5) * 0.7, 1.35 + r() * 0.7, -0.1 - r() * 0.25); bk.add(m); glows.push(m); } }
  const flames = []; for (let i = 0; i < 7; i++) { const f = add(new THREE.ConeGeometry(0.16 + 0.06 * hash3(i, 1, 1), 1.2, 6), i % 2 ? 'ember' : 'ember2', -0.3 + i * 0.1, 2.6, -0.2 + 0.05 * (i % 3), {parent: bk, cast: false, mat: {emissive: 1, ei: 1.7}}); flames.push(f); }
  // пузырьки в воде (на срезе)
  const bubM = new THREE.MeshStandardMaterial({color: '#f4fbff', transparent: true, opacity: 0.85, roughness: 0.2, depthWrite: false});
  const bubs = []; { const r = rnd(41); for (let i = 0; i < 34; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + r() * 0.07, 8, 6), bubM); m.renderOrder = 9; bk.add(m);
    bubs.push({m, s: r() < 0.5 ? -1 : 1, u: r(), w: r(), sp: 0.35 + r() * 0.3}); } }
  // стрелки (на срезе): жар в воду, круговорот, воздух снизу, газы вверх
  const aMat = (c) => new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.95, depthWrite: false, side: DS});
  const mkArrow = (a, b, col, w, parent, face = [0, 0, 1]) => { const m = new THREE.Mesh(arrowGeo(1, 1), aMat(col)); m.renderOrder = 10; parent.add(m); const L = orientArrow(m, a, b, face); m.geometry.dispose(); m.geometry = arrowGeo(L, w); m.visible = false; return m; };
  const hx = []; for (const y of [2.5, 3.5, 4.4]) for (const s of [-1, 1]) hx.push(mkArrow([s * 0.8, y, 0.1], [s * (rAt(y) - 0.35), y + 0.15, 0.1], '#ec6a2c', 0.42, bk));
  const loopA = []; for (const s of [-1, 1]) { loopA.push(mkArrow([s * 1.0, 2.2, 0.12], [s * 1.0, 4.7, 0.12], '#ec6a2c', 0.45, bk)); loopA.push(mkArrow([s * 1.9, 4.6, 0.12], [s * 1.9, 2.4, 0.12], '#3f86e0', 0.45, bk)); }
  const airA = []; for (const s of [-1, 1]) airA.push(mkArrow([s * 2.8, 0.85, 0.3], [s * 1.05, 1.22, 0.3], '#4f8fe8', 0.42, bk));
  airA.push(mkArrow([0, 2.9, 0.18], [0, 5.5, 0.18], '#f2a65a', 0.5, bk));

  // съёмная труба-удлинитель (колено вверх) и дым
  const chim = new THREE.Group(); sam.add(chim);
  cyl(0.52, 0.52, 3.6, 'iron', 0, 6.05 + 1.8, 0, {parent: chim, seg: 14, mat: {metal: 0.3, rough: 0.5}}); cyl(0.6, 0.6, 0.35, 'iron', 0, 6.25, 0, {parent: chim, seg: 14});
  cyl(0.6, 0.55, 0.25, 'iron', 0, 9.7, 0, {parent: chim, seg: 14});
  const smoke = K.smoke(0, SY + 9.9, 0, 7, 1.1);
  // крышка-глушилка и заварочный чайник
  const cap = new THREE.Group(); sam.add(cap); cyl(0.68, 0.68, 0.2, 'brassD', 0, 6.15, 0, {parent: cap, seg: 16, mat: {metal: 0.4, rough: 0.4}});
  const tea = new THREE.Group(); scene.add(tea);
  { const b = lathe([[0, 0], [0.6, 0.02], [0.95, 0.5], [1.0, 0.95], [0.75, 1.45], [0.5, 1.55]], 'porc', 18, {mat: {smooth: true, side: DS}}); b.castShadow = true; tea.add(b);
    add(new THREE.TorusGeometry(0.98, 0.07, 6, 20), 'porcB', 0, 0.85, 0, {parent: tea, rot: [Math.PI / 2, 0, 0], cast: false});
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.15, 16), 'porc', 0, 1.6, 0, {parent: tea, mat: {smooth: true}}); add(new THREE.SphereGeometry(0.16, 10, 8), 'porcB', 0, 1.78, 0, {parent: tea});
    const sp = add(new THREE.CylinderGeometry(0.1, 0.2, 1.0, 8), 'porc', 1.15, 0.95, 0, {parent: tea, rot: [0, 0, -0.9], mat: {smooth: true}});
    add(new THREE.TorusGeometry(0.42, 0.09, 6, 12, Math.PI), 'porc', -1.0, 0.85, 0, {parent: tea, rot: [0, 0, Math.PI / 2]}); }
  const TEA0 = [-4.4, TOP + 0.03, -1.4], TEA1 = [0, SY + 6.27, 0];
  // сапог (кирза): голенище + носок; на трубе стоит вверх подошвой
  const boot = new THREE.Group(); scene.add(boot);
  const shaft = new THREE.Group(); boot.add(shaft);
  cyl(0.55, 0.66, 3.0, 'leather', 0, 1.5, 0, {parent: shaft, seg: 12, open: true, mat: {side: DS, rough: 0.6}});
  const foot = new THREE.Group(); boot.add(foot); foot.position.y = 3.0;
  add(blob(0.75, 55, 0.08, 1.1, 1.75, 0.6, 1.0), 'leather', 0.6, 0.3, 0, {parent: foot, mat: {rough: 0.6}});
  box(2.9, 0.22, 1.3, 'soot', 0.6, 0.72, 0, {parent: foot, r: 0.08}); box(0.9, 0.4, 1.15, 'soot', -0.45, 0.98, 0, {parent: foot, r: 0.06});
  add(new THREE.TorusGeometry(0.6, 0.06, 5, 16), 'soot', 0, 0.02, 0, {parent: shaft, rot: [Math.PI / 2, 0, 0], cast: false});
  const BOOT0 = [6.6, Y0 + 0.68, 6.6];

  // ── костёр с котелком на треноге
  { const [x, , z] = FP; const r = rnd(5);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; add(blob(0.75 + r() * 0.3, 150 + i, 0.25, 1.4, 1.2, 0.7, 1), 'stone', x + 2.6 * Math.cos(a), 0.35, z + 2.6 * Math.sin(a)); }
    for (let i = 0; i < 4; i++) { const a = i * 0.8; add(new THREE.CylinderGeometry(0.28, 0.32, 3.6, 7), 'trunk', x + Math.cos(a) * 0.3, 0.55 + i * 0.1, z + Math.sin(a) * 0.3, {rot: [Math.PI / 2, 0, a]}); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283 + 0.3; K.tube([[x + 3.6 * Math.cos(a), 0, z + 3.6 * Math.sin(a)], [x, 9.0, z]], 0.13, 'trunk', {n: 2, rs: 6}); }
    cyl(0.03, 0.03, 3.0, 'iron', x, 7.5, z, {seg: 5});
    const pot = lathe([[0, 2.9], [1.2, 3.0], [1.45, 3.6], [1.5, 4.8], [1.55, 4.9]], 'iron', 16, {mat: {side: DS, metal: 0.3, rough: 0.6}}); pot.position.set(x, 0, z); pot.castShadow = true; scene.add(pot);
    add(new THREE.TorusGeometry(1.5, 0.05, 5, 20, Math.PI), 'iron', x, 4.9, z, {rot: [0, 0, 0]});
    add(new THREE.CylinderGeometry(1.42, 1.42, 0.05, 16), 'water', x, 4.6, z, {cast: false, mat: {smooth: true}}); }
  const cfl = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; cfl.push(add(new THREE.ConeGeometry(0.35 + 0.15 * hash3(i, 2, 1), 2.2, 6), i % 2 ? 'ember' : 'ember2', FP[0] + 0.8 * Math.cos(a), 1.6, FP[2] + 0.8 * Math.sin(a), {cast: false, mat: {emissive: 1, ei: 1.6}})); }
  const csmoke = K.smoke(FP[0] + 0.5, 6.0, FP[2] - 1, 6, 1.4);
  const potA = []; for (const [dx, dz] of [[-2.2, 0.6], [2.2, 0.6], [-1.6, 1.6], [1.7, 1.5]]) potA.push(mkArrow([FP[0] + dx * 0.7, 2.4, FP[2] + dz], [FP[0] + dx * 1.15, 8.0, FP[2] + dz], '#ec6a2c', 0.55, scene, [0.5, 0.1, 1]));
  potA.push(mkArrow([FP[0], 1.6, FP[2] + 1.6], [FP[0], 2.75, FP[2] + 1.6], '#ec6a2c', 0.45, scene, [0.5, 0.1, 1]));

  // ── дача: дом, яблони, грядки, подсолнухи, забор
  { const g = new THREE.Group(); g.position.set(-55, 0, -62); g.rotation.y = 0.45; g.scale.setScalar(10); scene.add(g); house(K, 0, -2.6, 2.6, {parent: g}); }
  for (const [x, z, h, s] of [[-30, -30, 26, 71], [32, -26, 28, 72], [-80, 0, 30, 73], [48, 10, 26, 74], [5, -48, 27, 75], [-45, 30, 24, 76]]) { K.tree(x, 0, z, h, 11, s, {leafA: 'leafDark', leafB: 'leaf'});
    const r = rnd(s); for (let k = 0; k < 7; k++) add(new THREE.SphereGeometry(0.8, 8, 6), 'apple', x + (r() - 0.5) * 12, h + 7 + (r() - 0.5) * 8, z + 12.6, {mat: {smooth: true}}); }
  for (const [x, z] of [[30, 30], [30, 46]]) { box(18, 2.0, 9, 'plankD', x, 1.0, z, {r: 0.1}); box(16.8, 0.6, 7.8, 'soilD', x, 1.9, z, {r: 0.1, cast: false});
    for (let i = 0; i < 4; i++) { add(blob(1.5, 200 + i + x + z, 0.3, 1.4, 1, 1.2, 1), 'leafDark', x - 6 + i * 4, 3.6, z, {});
      for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.5, 10, 8), 'tomato', x - 6.6 + i * 4 + k * 0.6, 3.0 + k * 0.7, z + 1.4, {mat: {smooth: true}}); } }
  for (let i = 0; i < 6; i++) { const x = 24 + i * 4.5, z = -34 + (i % 2) * 2; const y = 16 + (i % 3) * 2; cyl(0.25, 0.3, y, 'leafDark', x, y / 2, z, {seg: 6});
    const g = new THREE.Group(); g.position.set(x, y, z + 0.4); g.rotation.x = -0.35; scene.add(g);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const p = add(new THREE.ConeGeometry(0.7, 2.2, 4), 'petal', 2.4 * Math.cos(a), 2.4 * Math.sin(a), 0, {parent: g, cast: false}); p.rotation.z = a - Math.PI / 2; }
    cyl(1.7, 1.7, 0.6, 'seedD', 0, 0, 0.1, {parent: g, seg: 14, rot: [Math.PI / 2, 0, 0]}); }
  { for (let x = -120; x <= 120; x += 3.2) box(1.2, 12, 0.5, 'plank', x, 6, -95, {r: 0.1}); box(242, 1, 0.5, 'plankD', 0, 3.5, -94.4, {r: 0.05}); box(242, 1, 0.5, 'plankD', 0, 9.5, -94.4, {r: 0.05}); }
  const clouds = [cloud(sky, -170, 150, -330, 16, 61), cloud(sky, 80, 175, -350, 19, 62), cloud(sky, 240, 140, -300, 14, 63)];
  // струя из крана и пар над конфоркой
  const jetM = new THREE.MeshStandardMaterial({color: '#d9ecf7', transparent: true, opacity: 0.8, depthWrite: false, roughness: 0.2});
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 6), jetM); jet.renderOrder = 6; scene.add(jet);
  const wispM = new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.5});
  const wisps = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(blob(0.3, 700 + i, 0.25, 1.5), wispM); m.renderOrder = 8; m.userData.noLine = true; scene.add(m); wisps.push(m); }

  const vA = new THREE.Vector3(), vB = new THREE.Vector3();
  const showArr = (L, v, stagger = 0.3) => L.forEach((m, i) => { const k = sm(v * (1 + stagger * L.length) - i * stagger); m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), Math.max(0.01, k), 1); });
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.5 + 0.2 * i); });
    // разрез: передняя половина уходит вверх и назад
    const cu = sm(q.cut ?? 0); fr.visible = cu < 0.995; fr.position.set(0, 14 * cu, 4 * cu); cutG.visible = cu > 0.01;
    // огонь
    const fi = cl(q.fire ?? 1);
    flames.forEach((f, i) => { const s = fi * (0.75 + 0.3 * Math.sin(t * 9 + i * 1.9)); f.visible = fi > 0.02; f.scale.set(1, Math.max(0.01, s * (1 + 0.6 * fi)), 1); f.position.y = 2.2 + 0.6 * s; });
    glowM.emissiveIntensity = 0.6 + 1.4 * fi + 0.25 * Math.sin(t * 5);
    // вода: от синей к тёплой
    const he = cl(q.heat ?? 0); if (he < 0.5) waterM.color.copy(cCold).lerp(cMid, he * 2); else waterM.color.copy(cMid).lerp(cHot, (he - 0.5) * 2 * 0.85);
    showArr(hx, cl(q.hx ?? 0), 0.2); showArr(loopA, cl(q.loop ?? 0), 0.25); showArr(airA, cl(q.air ?? 0), 0.4); showArr(potA, cl(q.pot ?? 0), 0.25);
    // пузырьки: у трубы (bub) или по всей воде (boil)
    const bu = cl(q.bub ?? 0), bo = cl(q.boil ?? 0);
    bubs.forEach((b, i) => { const n = (i / bubs.length) < (0.35 + 0.65 * bo) ? 1 : 0; const on = Math.min(1, bu + bo) * n * (cu > 0.5 ? 1 : 0);
      const u = ((b.u + t * b.sp) % 1 + 1) % 1, x = lerp(PR + PW + 0.12, lerp(PR + 0.5, 2.0, b.w), bo), y = lerp(1.9, WL - 0.1, u);
      const xx = Math.min(x, rAt(y) - PW - 0.15); b.m.position.set(b.s * xx, y, 0.1); b.m.visible = on > 0.02 && u > 0.02 && u < 0.97; b.m.scale.setScalar(Math.max(0.01, on * (0.6 + 0.6 * u))); });
    // труба-удлинитель / сапог / крышка+чайник
    const ch = sm(q.chim ?? 0); chim.position.set(-4 * ch, 30 * ch, 0); chim.visible = ch < 0.98;
    const bt = sm(q.boot ?? 0), pump = cl(q.pump ?? 0);
    { const p0 = BOOT0, p1 = [0, SY + 6.06, 0]; boot.position.set(lerp(p0[0], p1[0], bt), lerp(p0[1], p1[1], bt) + 6 * Math.sin(Math.PI * bt), lerp(p0[2], p1[2], bt)); // лежит на боку у ножки стола → на трубе голенищем вниз, подошвой вверх
      boot.rotation.set(0, -0.6 * (1 - bt), (Math.PI / 2) * (1 - sm(bt * 1.3)));
      const sq = 1 - 0.22 * pump * (0.5 + 0.5 * Math.sin(t * 9)); shaft.scale.y = sq; foot.position.y = 3.0 * sq; }
    const te = sm(q.tea ?? 0); cap.visible = te > 0.02; tea.position.set(lerp(TEA0[0], TEA1[0], te), lerp(TEA0[1], TEA1[1], te) + 5 * Math.sin(Math.PI * te), lerp(TEA0[2], TEA1[2], te));
    smoke(t, cl(q.smoke ?? 1) * (1 - ch));
    csmoke(t, 1);
    cfl.forEach((f, i) => { const s = 0.8 + 0.3 * Math.sin(t * 8 + i * 2.3); f.scale.set(1, s, 1); f.position.y = 1.0 + 1.1 * s; });
    // кран: струя и чай в чашке
    const po = cl(q.pour ?? 0); jet.visible = po > 0.02; { const yTop = SY + 2.1 - 0.5, yBot = TOP + 0.2 + 0.75 * cl(q.cup ?? 0); const L = Math.max(0.01, (yTop - yBot) * sm(po * 3)); jet.scale.y = L; jet.position.set(3.42, yTop - L / 2, 0); }
    const cp = cl(q.cup ?? 0); teaIn.visible = cp > 0.02; teaIn.scale.set(1, Math.max(0.01, 0.72 * cp), 1); teaIn.position.y = 0.14 + 0.36 * cp;
    // пар над конфоркой при кипении
    const st = cl(Math.max(bo, q.steam ?? 0));
    wisps.forEach((m, i) => { const u = ((t * 0.22 + hash3(i, 3, 4)) % 1 + 1) % 1, a = i / 8 * 6.283; m.position.set(1.0 * Math.sin(a) + u * 0.8, SY + 6.0 + u * 3.5, 1.0 * Math.cos(a));
      const v = st * Math.sin(Math.PI * u), sc = Math.max(0.01, (0.8 + u * 2.0) * v); m.scale.set(sc, sc * 0.8, sc); m.rotation.set(u * 2 + i, i, u); m.visible = v > 0.02; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
