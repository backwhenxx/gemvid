// @ts-nocheck
// Мир «Топ-5 рекордов молний» (18.12, «ШТА?!»): равнина под грозовой тучей (каркас smerchi), 1 ед. ≈ 1 м у фермы.
// Озеро «Маракайбо» слева вдали (хижины на сваях, вышки), самолёт над полем, песчаный карьер со срезом (фульгурит),
// «долгая» молния-паук под тучей, мегавспышка №1 вдоль тучи от камеры к горизонту + жёлтая линейка «829 км».
// q: t, mega (0..1 молния №1 растёт), megaOp (яркость 0..1), ruler (0..1), many (0..1 — молнии над озером по одной),
//    px (самолёт по x), pbolt (0..1 удар в нос), pcur (0..1 ток по обшивке нос→хвост), pexit (0..1 разряд с хвоста),
//    fbolt (0..1 удар в карьер), fhot (0..1 жар пятна), fglass (0..1 корень растёт), long (0..1 долгая молния ползёт), longOp,
//    tbolt (0..1 удар в дерево), carX
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 2;
const CB = 200; // низ тучи
const LK = [-200, -230], LR = [135, 95]; // озеро: центр и полуоси
const WL = -1.0; // уровень воды
const PY = 120, PZ = -60; // самолёт
const QX0 = 30, QX1 = 90, QZ0 = 22, QZ1 = 60, QH = 12; // карьер
const FX = 60; // точка удара в карьер
const TREE = [26, -26];
const lakeD = (x, z) => Math.hypot((x - LK[0]) / LR[0], (z - LK[1]) / LR[1]);
export function S(x, z) {
  const near = sm((Math.hypot(x, z + 30) - 120) / 160);
  const h = (0.06 + near) * (1.8 * vnoise(x * 0.008, 1, z * 0.008) + 0.8 * vnoise(x * 0.03, 2, z * 0.03)) + 0.4 + 0.03 * Math.sin(x * 0.37) * Math.sin(z * 0.29);
  return h - 7 * sm((1.12 - lakeD(x, z)) / 0.3);
}
const M0 = [-110, 188, 150], M1 = [170, 186, -560]; // мегавспышка
export const T = {
  mega: [10, 186, -150], megaFar: [120, 186, -420], rulerM: [20, 158, -160],
  lake: [LK[0] + 30, 20, LK[1]], huts: [-112, 4, -205], rig: [-235, 25, -200], boltL: [-170, 80, -250],
  plane: [0, PY + 2, PZ], nose: [18, PY, PZ], tail: [-18, PY + 5, PZ],
  qtop: [FX, QH, QZ1 - 2], qbolt: [FX + 4, 60, QZ1 - 6], glass: [FX, QH - 4, QZ1 + 0.3], sand: [QX0 + 6, 6, QZ1 + 0.3],
  long: [0, 186, -180], longL: [-120, 186, -150],
  car: [-6, 2, 2], tree: [TREE[0], 9, TREE[1]], field: [-30, 1, 30],
};
export const ORBITS = {
  hook: {c: [20, 150, -170], r: [250, 215], h: [-118, -110], a: [-38, 28], fov: 44},
  mid: {c: [FX, 8, QZ1], r: [34, 27], h: [9, 5], a: [-48, 34], fov: 42},
  fin: {c: [20, 150, -170], r: [215, 250], h: [-110, -118], a: [28, -38], fov: 44},
};
const oEnd = (o) => { const a = o.a[1] * Math.PI / 180; return {pos: [o.c[0] + o.r[1] * Math.sin(a), o.c[1] + o.h[1], o.c[2] + o.r[1] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
const oStart = (o) => { const a = o.a[0] * Math.PI / 180; return {pos: [o.c[0] + o.r[0] * Math.sin(a), o.c[1] + o.h[0], o.c[2] + o.r[0] * Math.cos(a)], look: [...o.c], fov: o.fov}; };
// самолёт: камера сзади-сбоку, едет вместе с ним (та же кривая, что и px)
const pc = (x) => ({pos: [x - 58, PY - 22, PZ + 66], look: [x + 2, PY + 6, PZ], fov: 42});
export const CAMS = {
  hookEnd: oEnd(ORBITS.hook), midEnd: oEnd(ORBITS.mid), midStart: oStart(ORBITS.mid), finStart: oStart(ORBITS.fin),
  wide: {pos: [60, 26, 150], look: [10, 150, -200], fov: 44},
  wideB: {pos: [40, 22, 130], look: [-20, 120, -220], fov: 44},
  st5a: {pos: [-52, 12, -160], look: [-175, 45, -250], fov: 42},
  st5b: {pos: [-58, 14, -168], look: [-185, 62, -258], fov: 42},
  pA: pc(-70), pB: pc(70),
  q3a: {pos: [76, 30, 150], look: [62, 52, 30], fov: 42},
  q3b: {pos: [74, 16, 104], look: [60, 14, 50], fov: 42},
  st2a: {pos: [30, 14, 110], look: [-90, 175, -170], fov: 44},
  st2b: {pos: [40, 14, 112], look: [80, 175, -230], fov: 44},
  st1a: {pos: [-40, 24, 175], look: [20, 175, -200], fov: 44},
  st1b: {pos: [-60, 30, 190], look: [40, 165, -260], fov: 44},
  qa: {pos: [-2, 10, 66], look: [8, 6, -12], fov: 42},
  qb: {pos: [4, 9, 58], look: [10, 7, -14], fov: 42},
  dbg: {pos: [0, 160, 160], look: [0, 0, -120], fov: 60},
  cover: {pos: [-30, 22, 160], look: [30, 160, -220], fov: 44},
};

// ── молния: ломаная со смещением средних точек + ветки; рост по drawRange, без мигания
function boltPts(a, b, seed, rough, n = 6) {
  const rr = rnd(seed); let P = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const d = new THREE.Vector3().subVectors(P[1], P[0]); let amp = d.length() * rough;
  for (let k = 0; k < n; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const m = P[i].clone().add(P[i + 1]).multiplyScalar(0.5);
      m.x += (rr() - 0.5) * amp; m.y += (rr() - 0.5) * amp * 0.7; m.z += (rr() - 0.5) * amp; Q.push(m, P[i + 1]); } P = Q; amp *= 0.52; }
  return P;
}
function mkBolt(scene, a, b, o = {}) {
  const g = new THREE.Group(); scene.add(g); const rr = rnd((o.seed ?? 1) * 31 + 7);
  const core = new THREE.MeshBasicMaterial({color: '#fffbe8', fog: false, transparent: true});
  const glow = new THREE.MeshBasicMaterial({color: '#a9c8ff', fog: false, transparent: true, opacity: 0.32, depthWrite: false});
  const parts = [];
  const tube = (pts, r, s0, s1) => {
    const path = new THREE.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
    const segs = (pts.length - 1) * 2, rad = 5;
    for (const [m, k, ro] of [[core, 1, 9], [glow, 2.8, 10]]) { const geo = new THREE.TubeGeometry(path, segs, r * k, rad, false); const mesh = new THREE.Mesh(geo, m); mesh.renderOrder = ro; mesh.frustumCulled = false; g.add(mesh);
      parts.push({mesh, n: geo.index.count, per: rad * 6, s0, s1}); }
  };
  const main = boltPts(a, b, o.seed ?? 1, o.rough ?? 0.12, o.n ?? 6); tube(main, o.r ?? 1, 0, o.mainEnd ?? 1);
  const nb = o.br ?? 5;
  for (let i = 0; i < nb; i++) { const k = Math.floor(lerp(0.12, 0.85, rr()) * (main.length - 1)), p0 = main[k];
    const dir = new THREE.Vector3().subVectors(main[Math.min(main.length - 1, k + 4)], p0).normalize();
    const len = (o.brLen ?? 40) * (0.5 + rr() * 0.8); const side = new THREE.Vector3((rr() - 0.5) * 1.6, -(o.brDown ?? 0.6) - rr() * 0.5, (rr() - 0.5) * 1.6);
    const p1 = p0.clone().add(dir.multiplyScalar(len * 0.6)).add(side.multiplyScalar(len * 0.6));
    const s0 = (o.mainEnd ?? 1) * k / (main.length - 1); tube(boltPts(p0.toArray(), p1.toArray(), (o.seed ?? 1) * 100 + i, 0.18, 4), (o.r ?? 1) * 0.5, s0, Math.min(1, s0 + 0.25)); }
  (o.extra ?? []).forEach((e, i) => { const k = Math.floor(e[0] * (main.length - 1)), p0 = main[k]; const s0 = (o.mainEnd ?? 1) * e[0];
    tube(boltPts(p0.toArray(), e[1], (o.seed ?? 1) * 300 + i, 0.1, 5), (o.r ?? 1) * 0.7, s0, Math.min(1, s0 + (e[2] ?? 0.2))); });
  const set = (u, op = 1) => {
    g.visible = u > 0.002 && op > 0.01; if (!g.visible) return; core.opacity = op; glow.opacity = 0.32 * op;
    for (const p of parts) { const v = Math.min(1, Math.max(0, (u - p.s0) / Math.max(1e-4, p.s1 - p.s0))); p.mesh.visible = v > 0.002; p.mesh.geometry.setDrawRange(0, Math.ceil(v * p.n / p.per) * p.per); }
  };
  set(0); return {g, set};
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 260; scene.fog.far = 640; }
  const K = makeKit(scene, {wheat: '#c9b26a', asph: '#4e535e', line: '#f2d24a', pole: '#8a6a4c',
    hwall: '#efe6d4', hroof: '#6a4a3a', barn: '#a8392e', barnT: '#f1ebdf', silo: '#c9ccd0', siloT: '#9aa3ac', mill: '#b8bec6', hay: '#d8b860',
    truckB: '#f2f0ea', truckC: '#c8402e', dish: '#e8ecef', stormA: '#4f5863', stormB: '#66707a', stormC: '#8e969e',
    tapeY: '#ffd23a', dark: '#33302c', carBody: '#3f7fae', water: '#4d6874', shore: '#9a8a62',
    hutA: '#5b8fc0', hutB: '#e0b84a', hutC: '#c9574a', hutD: '#6fae8a', tin: '#9aa1a6', stilt: '#6a5038', rig: '#3e4146',
    planeW: '#f3f4f6', planeS: '#2c5ea8', planeT: '#c9363a', eng: '#9aa2ab',
    sandL: '#e6cd92', sandM: '#d4b277', sandD: '#b98f5c', clay: '#9a6c4a', pebble: '#8b7c6a', glass: '#cfd8c2', hot: '#ff9a3a'});
  const {add, box, cyl, blob, M} = K;

  // ── равнина: полосы полей + озеро (цвет вершин)
  { const X0 = -460, X1 = 460, Z0 = 230, Z1 = -580, s = 6, nx = (X1 - X0) / s, nz = (Z0 - Z1) / s, P = [], C = [], I = [], c = new THREE.Color();
    const cols = ['#c9b26a', '#7d9a52', '#8a6a4c', '#b9a45e', '#6f8f4a', '#a8945a'].map((h) => new THREE.Color(h)), far = new THREE.Color('#8c9480'), shore = new THREE.Color('#9a8a62');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * s, z = Z0 - j * s, y = S(x, z); P.push(x, y, z);
      const fi = Math.abs(Math.floor((x + 1000) / 70) * 7 + Math.floor((z + 1000) / 90) * 3) % 6;
      c.copy(cols[fi]).lerp(new THREE.Color('#ffffff'), 0.05 * vnoise(x * 0.05, 3, z * 0.05)).lerp(shore, sm((1.35 - lakeD(x, z)) / 0.2)).lerp(far, sm((-z - 260) / 260) * 0.6); C.push(c.r, c.g, c.b); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, cc = a + nx + 1, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k + 1]; ix[k + 1] = ix[k + 2]; ix[k + 2] = t; } g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m); }
  // вода озера (дно на 4+ м ниже — без совпадающих плоскостей)
  { const w = new THREE.Mesh(new THREE.CircleGeometry(1, 48), M('water', {rough: 0.25})); w.geometry.rotateX(-Math.PI / 2); w.scale.set(LR[0] * 1.22, 1, LR[1] * 1.22); w.position.set(LK[0], WL, LK[1]); w.receiveShadow = true; scene.add(w); }

  // ── дорога и столбы
  box(920, 0.4, 9, 'asph', 0, 0.5, 0, {r: 0.05, cast: false});
  for (let x = -200; x <= 200; x += 10) box(4, 0.06, 0.35, 'line', x, 0.73, 0, {r: 0.01, cast: false});
  for (let x = -300; x <= 300; x += 40) { if (x > 20 && x < 100) continue; cyl(0.18, 0.24, 9, 'pole', x, 4.5, -7, {seg: 6}); box(2.6, 0.2, 0.2, 'pole', x, 8.4, -7, {r: 0.03}); }

  // ── ферма: дом, амбар, силос, ветряк, тюки, деревья, забор
  { const hg = new THREE.Group(); hg.position.set(-40, 0.4, -30); scene.add(hg);
    box(12, 5, 8, 'hwall', 0, 2.75, 0, {parent: hg, r: 0.05}); box(12.6, 0.5, 8.6, 'stone', 0, 0.25, 0, {parent: hg, r: 0.05});
    for (const wx of [-3.5, 0, 3.5]) box(1.6, 1.8, 0.12, 'glassDark', wx, 3, 4.06, {parent: hg, r: 0.02, cast: false});
    for (const s of [-1, 1]) { const p = box(13, 0.35, 5.2, 'hroof', 0, 6.75, s * 2.1, {parent: hg, r: 0.05}); p.rotation.x = s * 0.62; }
    const tri = new THREE.Shape(); tri.moveTo(-4, 0); tri.lineTo(4, 0); tri.lineTo(0, 2.9); tri.closePath(); for (const s of [-1, 1]) { const m = add(new THREE.ShapeGeometry(tri), 'hwall', s * 5.95, 5.25, 0, {parent: hg, mat: {side: THREE.DoubleSide}}); m.rotation.y = Math.PI / 2; } }
  { const bg = new THREE.Group(); bg.position.set(-64, 0.3, -40); bg.rotation.y = 0.25; scene.add(bg);
    box(12, 7, 18, 'barn', 0, 3.5, 0, {parent: bg, r: 0.05});
    for (const s of [-1, 1]) { const a = box(0.4, 4.2, 18.6, 'roof', s * 4.6, 8.4, 0, {parent: bg, r: 0.05}); a.rotation.z = -s * 0.75; const b = box(0.4, 3.6, 18.6, 'roof', s * 1.5, 10.6, 0, {parent: bg, r: 0.05}); b.rotation.z = -s * 1.25; }
    box(5, 5, 0.3, 'barnT', 0, 2.6, 9.05, {parent: bg, r: 0.04}); box(4.4, 4.4, 0.32, 'barn', 0, 2.6, 9.1, {parent: bg, r: 0.04}); }
  cyl(3.2, 3.2, 16, 'silo', -79, 8, -30, {seg: 16}); add(new THREE.SphereGeometry(3.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'siloT', -79, 16, -30);
  for (let y = 2; y < 16; y += 3) cyl(3.28, 3.28, 0.25, 'siloT', -79, y, -30, {seg: 16});
  const rotor = new THREE.Group(); { const mx = -22, mz = -48; for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) { const l = box(0.18, 13, 0.18, 'mill', mx + dx * 0.55, 6.4, mz + dz * 0.55, {r: 0.02}); l.rotation.z = -dx * 0.1; l.rotation.x = dz * 0.1; }
    rotor.position.set(mx, 13.2, mz + 0.6); scene.add(rotor); for (let i = 0; i < 14; i++) { const b = box(0.5, 2.6, 0.05, 'mill', 0, 1.6, 0, {parent: new THREE.Group(), r: 0.01}); const p = new THREE.Group(); p.add(b); p.rotation.z = i / 14 * Math.PI * 2; rotor.add(p); }
    box(0.4, 0.4, 3, 'mill', mx, 13.2, mz - 0.8, {r: 0.05}); }
  { const rr = rnd(12); for (let i = 0; i < 14; i++) { const x = lerp(-150, -95, rr()), z = lerp(-20, -90, rr()); cyl(0.9, 0.9, 1.4, 'hay', x, S(x, z) + 0.95, z, {seg: 10, rot: [Math.PI / 2, rr() * 3, 0]}); }
    for (const [tx, tz, s] of [[-60, -62, 1.1], [-90, -55, 1.2], [-48, -58, 1.0], [-100, -20, 1.1], [-112, -35, 0.8], [140, -25, 1.0], [170, -80, 1.2], [-150, -8, 1.1], [120, 40, 0.9], [150, 70, 1.1]]) { const t = K.tree(0, 0, 0, 9 * s, 3.6 * s, 800 + tx); t.g.position.set(tx, S(tx, tz), tz); }
    for (let x = -100; x <= -8; x += 4) box(0.2, 1.4, 0.2, 'pole', x, 0.7, -10, {r: 0.03, cast: false});
    for (const h of [0.6, 1.2]) box(92, 0.1, 0.1, 'pole', -54, h, -10, {r: 0.02, cast: false}); }
  // одинокое дерево в поле (для вопроса в конце)
  { const t = K.tree(0, 0, 0, 13, 5.2, 4242); t.g.position.set(TREE[0], S(TREE[0], TREE[1]), TREE[1]); }
  // фургон охотников за грозой
  { const tg = new THREE.Group(); tg.position.set(-26, 0.4, 13); tg.rotation.y = 0.3; scene.add(tg);
    box(7, 3, 2.5, 'truckB', -0.8, 2.1, 0, {parent: tg, r: 0.12}); box(2.2, 2.2, 2.4, 'truckC', 3.7, 1.7, 0, {parent: tg, r: 0.15}); box(0.05, 1, 2, 'glassDark', 4.83, 2.1, 0, {parent: tg, r: 0.02, cast: false});
    for (const wx of [-2.8, 3.6]) for (const s of [-1, 1]) cyl(0.55, 0.55, 0.35, 'tyre', wx, 0.55, s * 1.15, {parent: tg, seg: 12, rot: [Math.PI / 2, 0, 0]});
    cyl(0.25, 0.3, 1.6, 'metal', -1.5, 4.3, 0, {parent: tg, seg: 8});
    const d = add(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, 0.9), 'dish', -0.1, 5.3, 0, {parent: tg, mat: {side: THREE.DoubleSide, rough: 0.5}}); d.rotation.z = Math.PI / 2 - 0.35; }
  // машина
  const car = new THREE.Group(); car.position.set(-6, 0.72, 2); scene.add(car);
  box(4.4, 0.7, 1.8, 'carBody', 0, 0.7, 0, {parent: car, r: 0.18}); box(2.4, 0.6, 1.62, 'carBody', -0.3, 1.32, 0, {parent: car, r: 0.18});
  for (const s of [-1, 1]) box(2.1, 0.42, 0.04, 'glassDark', -0.3, 1.34, s * 0.82, {parent: car, r: 0.02, cast: false});
  for (const wx of [-1.4, 1.4]) for (const s of [-1, 1]) cyl(0.38, 0.38, 0.26, 'tyre', wx, 0.38, s * 0.82, {parent: car, seg: 12, rot: [Math.PI / 2, 0, 0]});
  { const hl = new THREE.MeshBasicMaterial({color: '#fff3c4'}); for (const s of [-0.55, 0.55]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), hl); m.rotation.y = Math.PI / 2; m.position.set(2.21, 0.78, s); car.add(m); } }

  // ── озеро: хижины на сваях, мостки, нефтевышки
  { const rr = rnd(77); const huts = [[-104, -196], [-112, -212], [-100, -228], [-118, -240], [-108, -256], [-124, -224], [-128, -204], [-96, -244]];
    huts.forEach(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, WL, z); g.rotation.y = (rr() - 0.5) * 0.5; scene.add(g);
      for (const [dx, dz] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.6], [2.2, 1.6], [0, 0]]) cyl(0.14, 0.16, 3.8, 'stilt', dx, 0.6, dz, {parent: g, seg: 6});
      box(5.4, 0.3, 4.2, 'stilt', 0, 2.6, 0, {parent: g, r: 0.03}); box(4.6, 2.4, 3.4, ['hutA', 'hutB', 'hutC', 'hutD'][i % 4], 0, 4, 0, {parent: g, r: 0.05});
      box(1, 1.6, 0.1, 'dark', 0.8, 3.6, 1.72, {parent: g, r: 0.02, cast: false}); box(0.9, 0.8, 0.1, 'glassDark', -1.2, 4.2, 1.72, {parent: g, r: 0.02, cast: false});
      for (const s of [-1, 1]) { const p = box(5.4, 0.15, 2.4, 'tin', 0, 5.75, s * 1.0, {parent: g, r: 0.02}); p.rotation.x = s * 0.32; } });
    for (let z = -200; z >= -250; z -= 2.2) box(1.6, 0.18, 2, 'stilt', -92 + (z + 200) * 0.05, WL + 2.4, z, {r: 0.02});
    // нефтевышки (решётчатые пирамиды на сваях)
    for (const [x, z, h] of [[-232, -200, 30], [-262, -262, 26], [-190, -292, 24], [-290, -215, 22]]) { const g = new THREE.Group(); g.position.set(x, WL, z); scene.add(g);
      box(9, 0.6, 9, 'rig', 0, 2, 0, {parent: g, r: 0.05}); for (const [dx, dz] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) cyl(0.3, 0.3, 4, 'rig', dx, 0, dz, {parent: g, seg: 6});
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(0.35, h, 0.35, 'rig', dx * 1.9, 2.3 + h / 2, dz * 1.9, {parent: g, r: 0.03}); l.rotation.z = -dx * 0.1; l.rotation.x = dz * 0.1; }
      for (let y = 5; y < h; y += 5) { const w = 3.8 * (1 - (y - 2) / h * 0.95) + 0.4; box(w * 2, 0.25, 0.25, 'rig', 0, y, w, {parent: g}); box(w * 2, 0.25, 0.25, 'rig', 0, y, -w, {parent: g}); box(0.25, 0.25, w * 2, 'rig', w, y, 0, {parent: g}); box(0.25, 0.25, w * 2, 'rig', -w, y, 0, {parent: g}); } } }

  // ── песчаный карьер: высокий берег, срез с пластами спереди (z = QZ1)
  { const W = QX1 - QX0, D = QZ1 - QZ0, cx = (QX0 + QX1) / 2, cz = (QZ0 + QZ1) / 2;
    for (const [y0, y1, role] of [[-1, 3, 'clay'], [3, 6.5, 'sandD'], [6.5, 9.5, 'sandM'], [9.5, QH, 'sandL']]) box(W, y1 - y0, D, role, cx, (y0 + y1) / 2, cz, {r: 0.04});
    // галька и прожилки на срезе (выступают на 0.2)
    { const rr = rnd(9); for (let i = 0; i < 60; i++) { const x = lerp(QX0 + 1, QX1 - 1, rr()), y = lerp(0, QH - 1, rr()); if (Math.abs(x - FX) < 6 && y > 3) continue; add(blob(0.3 + rr() * 0.4, 300 + i, 0.25, 1, 1, 0.7, 1, 1), 'pebble', x, y, QZ1 + 0.05, {cast: false}); } }
    for (const [x, z, r, h] of [[QX0 - 6, QZ1 + 8, 7, 4], [QX0 + 4, QZ1 + 14, 5, 3], [QX1 + 3, QZ1 + 10, 6, 3.5]]) cyl(0.3, r, h, 'sandM', x, S(x, z) + h / 2 - 0.3, z, {seg: 12});
    // пятно жара на гребне (линза, наполовину в песке)
  }
  const hot = add(new THREE.SphereGeometry(1, 16, 8), 'hot', FX, QH, QZ1 - 2.5, {cast: false, recv: false, mat: {emissive: true, ei: 1}}); hot.scale.set(2.4, 0.35, 2.4);
  // фульгурит: стеклянный корень вниз по срезу (наполовину в песке)
  const glass = []; const gm = new THREE.MeshStandardMaterial({color: '#cfd8c2', emissive: '#ff6a10', emissiveIntensity: 0, roughness: 0.35, flatShading: true}); {
    const root = (pts, r, s0, s1) => { const path = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const geo = new THREE.TubeGeometry(path, 40, r, 7, false); const m = new THREE.Mesh(geo, gm); m.castShadow = true; scene.add(m); glass.push({m, n: geo.index.count, per: 42, s0, s1}); };
    const z = QZ1 + 0.05, X = FX;
    root([[X, QH + 0.2, QZ1 - 2.5], [X, QH - 0.3, z], [X + 0.6, QH - 2.2, z], [X - 0.3, QH - 4.4, z], [X + 0.4, QH - 6.4, z], [X - 0.2, QH - 8.2, z]], 0.42, 0, 0.9);
    root([[X + 0.2, QH - 1.8, z], [X + 1.6, QH - 3.0, z], [X + 2.4, QH - 4.6, z], [X + 3.4, QH - 5.6, z]], 0.24, 0.2, 0.65);
    root([[X - 0.1, QH - 3.4, z], [X - 1.4, QH - 4.6, z], [X - 2.0, QH - 6.2, z], [X - 3.0, QH - 7.0, z]], 0.22, 0.35, 0.8);
    root([[X + 0.3, QH - 5.6, z], [X + 1.4, QH - 6.8, z], [X + 1.7, QH - 8.4, z]], 0.18, 0.55, 0.95);
    root([[X - 0.2, QH - 7.0, z], [X - 1.2, QH - 8.4, z], [X - 1.5, QH - 9.6, z]], 0.16, 0.7, 1); }

  // ── самолёт (нос по +x)
  const plane = new THREE.Group(); plane.position.set(0, PY, PZ); scene.add(plane);
  { const L = 38, r = 2.1;
    add(new THREE.CylinderGeometry(r, r, L * 0.7, 14), 'planeW', 0, 0, 0, {parent: plane, rot: [0, 0, Math.PI / 2]});
    add(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'planeW', L * 0.35, 0, 0, {parent: plane, rot: [0, 0, -Math.PI / 2]}).scale.set(1, 1.7, 1);
    add(new THREE.ConeGeometry(r, L * 0.25, 14), 'planeW', -L * 0.475, r * 0.3, 0, {parent: plane, rot: [0, 0, Math.PI / 2]}).scale.set(1, 1, 0.9);
    for (const s of [-1, 1]) box(L * 0.62, 0.5, 0.06, 'planeS', 0, -0.2, s * (r + 0.01), {parent: plane, r: 0.02, cast: false});
    for (const s of [-1, 1]) { const wing = new THREE.Shape(); wing.moveTo(0, 0); wing.lineTo(-7, 16.5); wing.lineTo(-9.5, 16.5); wing.lineTo(-8, 0); wing.closePath(); const g = new THREE.ExtrudeGeometry(wing, {depth: 0.5, bevelEnabled: false}); g.rotateX(Math.PI / 2);
      const m = add(g, 'planeW', 3, -1.3, 0, {parent: plane}); m.scale.z = s; m.position.z = 0;
      cyl(0.95, 0.85, 4.2, 'eng', -1, -2.6, s * 6.5, {parent: plane, seg: 12, rot: [0, 0, Math.PI / 2]}); add(new THREE.CircleGeometry(0.8, 12), 'dark', 1.12, -2.6, s * 6.5, {parent: plane, cast: false}).rotation.y = Math.PI / 2;
      const st = new THREE.Shape(); st.moveTo(0, 0); st.lineTo(-3, 6.5); st.lineTo(-4.6, 6.5); st.lineTo(-4, 0); st.closePath(); const sg = new THREE.ExtrudeGeometry(st, {depth: 0.3, bevelEnabled: false}); sg.rotateX(Math.PI / 2); const sm2 = add(sg, 'planeW', -L * 0.4, 1.2, 0, {parent: plane}); sm2.scale.z = s; }
    const fin = new THREE.Shape(); fin.moveTo(0, 0); fin.lineTo(-4.5, 7.5); fin.lineTo(-7, 7.5); fin.lineTo(-6, 0); fin.closePath(); const fg = new THREE.ExtrudeGeometry(fin, {depth: 0.4, bevelEnabled: false}); fg.translate(0, 0, -0.2);
    add(fg, 'planeT', -L * 0.36, r * 0.6, 0, {parent: plane});
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(0.5, 0.45, 0.05, 'glassDark', 10 - i * 2.2, 0.75, s * (r + 0.03), {parent: plane, r: 0.02, cast: false}); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.32, 6, 20), new THREE.MeshBasicMaterial({color: '#fff2b0', transparent: true, fog: false})); ring.rotation.y = Math.PI / 2; ring.renderOrder = 9; plane.add(ring);
  const pIn = mkBolt(plane, [22, 82, -14], [19.5, 0.6, 0], {seed: 41, r: 0.55, br: 3, brLen: 14, rough: 0.14, n: 5});
  const pOut = mkBolt(plane, [-20, 3.5, 0], [-44, -PY - 2, 16], {seed: 43, r: 0.6, br: 4, brLen: 16, rough: 0.12, n: 6});

  // ── грозовая туча
  { const rr = rnd(55); const puff = (x, y, z, r, role, sy = 0.5) => add(blob(r, 600 + Math.round(x + z), 0.12, 1.1, 1.3, sy, 1.1, 2), role, x, y, z, {cast: false, recv: false, mat: {smooth: true, emissive: true, ei: 0.3}});
    for (let i = 0; i < 52; i++) puff(lerp(-440, 440, rr()), CB + 18 + rr() * 20, lerp(-60, -560, rr()), 50 + rr() * 30, i % 3 ? 'stormA' : 'stormB');
    for (let i = 0; i < 14; i++) puff(lerp(-420, 420, rr()), CB + 70 + rr() * 50, lerp(-420, -560, rr()), 70 + rr() * 30, i % 2 ? 'stormB' : 'stormC', 0.6);
    for (let i = 0; i < 14; i++) puff(lerp(-320, 320, rr()), CB + 30 + rr() * 20, lerp(60, -60, rr()), 40 + rr() * 20, 'stormB', 0.35); }

  // ── молнии
  const mega = mkBolt(scene, M0, M1, {seed: 829, r: 1.7, br: 16, brLen: 70, brDown: 0.25, rough: 0.07, n: 7,
    extra: [[0.32, [-60, S(-60, -100), -110], 0.12], [0.58, [90, S(90, -290), -300], 0.12], [0.82, [150, S(150, -430), -440], 0.12]]});
  const longB = mkBolt(scene, [-240, 190, -110], [250, 188, -250], {seed: 171, r: 1.3, br: 14, brLen: 45, brDown: 0.3, rough: 0.09, n: 7, extra: [[0.66, [70, S(70, -160), -170], 0.15]]});
  const lakeB = []; { const rr = rnd(230); for (let i = 0; i < 12; i++) { const x = LK[0] + (rr() - 0.4) * LR[0] * 1.3, z = LK[1] + (rr() - 0.5) * LR[1] * 1.3;
      lakeB.push({b: mkBolt(scene, [x + (rr() - 0.5) * 40, CB - 4, z - 20], [x, WL + 0.1, z], {seed: 500 + i, r: 0.9, br: 3, brLen: 28, rough: 0.12, n: 6}), th: i / 12}); } }
  const qB = mkBolt(scene, [FX + 30, CB - 4, QZ1 - 60], [FX, QH + 0.1, QZ1 - 2.5], {seed: 77, r: 0.9, br: 4, brLen: 30, rough: 0.12, n: 6});
  const tB = mkBolt(scene, [TREE[0] + 20, CB - 4, TREE[1] - 50], [TREE[0], S(TREE[0], TREE[1]) + 12.5, TREE[1]], {seed: 91, r: 0.8, br: 3, brLen: 24, rough: 0.12, n: 6});

  // ── линейка №1 вдоль мегавспышки (ниже на 26 м)
  const ruler = new THREE.Group(); scene.add(ruler);
  { const a = new THREE.Vector3(M0[0], M0[1] - 26, M0[2]), b = new THREE.Vector3(M1[0], M1[1] - 26, M1[2]), d = b.clone().sub(a), L = d.length();
    ruler.position.copy(a); ruler.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); ruler.userData.L = L; }
  const rbar = new THREE.Mesh(new THREE.BoxGeometry(1, 2.6, 2.6), M('tapeY', {emissive: true, ei: 0.5})); ruler.add(rbar);
  const rEnd = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.6, 14, 2.8), M('tapeY', {emissive: true, ei: 0.5})); ruler.add(m); return m; });

  const animate = (q) => {
    const t = q.t ?? 0;
    mega.set(q.mega ?? 0, q.megaOp ?? 1);
    longB.set(q.long ?? 0, q.longOp ?? 1);
    { const m = q.many ?? 0; lakeB.forEach((l) => { const u = (m - l.th) / 0.14; l.b.set(Math.min(1, u * 2.5), u < 0 ? 0 : Math.max(0.25, 1 - Math.max(0, u - 0.4) * 0.6)); }); }
    plane.position.x = q.px ?? -999; plane.visible = (q.px ?? -999) > -500; plane.rotation.z = 0.01 * Math.sin(t * 0.8);
    pIn.set(q.pbolt ?? 0, 1 - sm(((q.pcur ?? 0) - 0.6) / 0.4) * 0.7);
    { const c = q.pcur ?? 0; ring.visible = c > 0.01 && c < 0.99; ring.position.x = lerp(19, -19, c); ring.material.opacity = Math.sin(Math.PI * c); }
    pOut.set(q.pexit ?? 0, 1 - sm(((q.pexit ?? 0) - 0.7) / 0.3) * 0.6);
    qB.set(q.fbolt ?? 0, 1 - sm(((q.fhot ?? 0) - 0.5) / 0.5) * 0.9 * sm(q.fglass ?? 0));
    { const h = q.fhot ?? 0; hot.visible = h > 0.01; hot.scale.set(2.4 * h + 0.01, 0.35, 2.4 * h + 0.01); }
    { const u = q.fglass ?? 0; gm.emissiveIntensity = 1.2 * Math.max(0, q.fhot ?? 0); for (const p of glass) { const v = Math.min(1, Math.max(0, (u - p.s0) / (p.s1 - p.s0))); p.m.visible = v > 0.002; p.m.geometry.setDrawRange(0, Math.ceil(v * p.n / p.per) * p.per); } }
    tB.set(q.tbolt ?? 0, 1);
    { const r = sm(q.ruler ?? 0), L = ruler.userData.L; ruler.visible = r > 0.004; rbar.scale.x = Math.max(0.01, L * r); rbar.position.x = L * r / 2; rEnd[0].position.x = 0; rEnd[1].position.x = L; rEnd[1].visible = r > 0.98; }
    car.position.x = q.carX ?? -6;
    rotor.rotation.z = -t * 4;
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
