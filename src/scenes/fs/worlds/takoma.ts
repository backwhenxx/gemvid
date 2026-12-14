// @ts-nocheck
// Мир «Мост Такома-Нэрроуз, 1940» (14.12, 1 ед. = 10 м, полотно чуть шире для читаемости): пролив вдоль z, висячий мост
// вдоль x (пролёт 853 м между башнями x = ±42,6), берега-обрывы с елями, анкеры, дорога, будки сбора платы.
// Полотно — «лента» из станций с H-профилем (сплошные балки по краям), пересчитывается каждый кадр:
// gal — вертикальные волны (галоп), tw — скручивание (антисимметричная форма, узел в центре, период 5 с),
// wind — струи ветра у точки wx, vort — вихри за балкой, cut — убрать кусок c2 и показать срез профиля на x = −20,
// fallA — рушится кусок 183 м (x 6…24,3), fallB — остальные куски к башням, cars — машины (галоп), carsOut — уезжают,
// car1 — брошенная машина въезжает и встаёт на x = 14, truss — новый мост с решётчатой фермой растёт от башен.
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

const TX = 42.6, DY = 6, W = 2.0, TH = 13.5, AX = 78, DEND = 74, CUTX = -20;
const GT = 0.09, GB = -0.34, GTOP = 0.08, PB = -0.1;
export const NEAR = 1;
export function S(x, z) {
  const ax = Math.abs(x), sh = 54 + 4 * Math.sin(z * 0.035 + (x > 0 ? 1 : 3));
  const road = sm((Math.abs(z) - 2.5) / 4);
  return -3 + 8.7 * sm((ax - sh) / 20) + 1.3 * vnoise(x * 0.07, 2, z * 0.07) * sm((ax - sh - 4) / 10) * road + 14 * sm((-z - 150) / 90);
}
const deg = Math.PI / 180;
// форма движения полотна
const twA = (u, t) => 45 * deg * Math.sin(2 * Math.PI * u) * Math.sin((2 * Math.PI * t) / 5);
const galV = (u, t) => 0.45 * Math.sin(3 * Math.PI * u) * Math.sin((2 * Math.PI * t) / 2.4);

export const T = {
  span: [0, DY + 0.2, 0.8], tower: [-TX, TH + 0.4, 1.15], deck: [-21, DY + 0.1, 0.8], girder: [CUTX, DY - 0.12, 0.8],
  vort: [CUTX - 0.3, DY + 0.7, -2.6], cable: [-30, DY + 4.2, 0.8], gap: [15, DY - 1.5, 0], truss: [-21, DY - 0.55, 0.8],
  car: [14, DY + 0.4, 0.3], water: [12, 0.2, 6], wind: [CUTX - 0.3, DY + 1.6, 4],
};
export const CAMS = {
  est: {pos: [72, 16, 46], look: [2, 7, -6], fov: 40},
  gal: {pos: [-36, DY + 4, 8], look: [-2, DY, -1], fov: 40},
  gal2: {pos: [-20, 9.5, 12], look: [8, DY, -2], fov: 40},
  wind: {pos: [-8, 10, 20], look: [-20, DY, -1], fov: 40},
  twist: {pos: [-38, DY + 3.2, 5.5], look: [-12, DY, -0.5], fov: 40},
  twist2: {pos: [-46, 13, 22], look: [0, 6, -3], fov: 40},
  sec: {pos: [-9.5, DY + 0.5, 0.3], look: [CUTX - 0.6, DY - 0.05, -0.3], fov: 40},
  sec2: {pos: [-10.5, DY + 1.0, 0.9], look: [CUTX - 0.6, DY - 0.1, -0.9], fov: 40},
  fall: {pos: [36, 13, 34], look: [14, 4, -2], fov: 40},
  after: {pos: [52, 15, 42], look: [4, 5, -4], fov: 40},
  truss: {pos: [-30, 9, 13], look: [-12, DY - 0.4, -1], fov: 40},
  truss2: {pos: [-26, 7.5, 8], look: [-14, DY - 0.5, -1], fov: 40},
  est2: {pos: [34, 12, 34], look: [-4, 7, -2], fov: 40},
  twist2b: {pos: [-43, 12.5, 25], look: [2, 6, -3], fov: 40},
  twist3: {pos: [-32, DY + 2.2, 3.5], look: [-14, DY, -0.3], fov: 40},
  sec3: {pos: [-11.5, DY + 0.3, -0.6], look: [CUTX - 0.6, DY - 0.1, -1.2], fov: 40},
  sec4: {pos: [-11, DY + 0.9, 1.0], look: [CUTX - 0.6, DY - 0.05, -0.8], fov: 40},
  fall2: {pos: [32, 10, 30], look: [14, 3, -2], fov: 40},
  truss3: {pos: [-27.1, 8.7, 9.75], look: [-21, 6.3, 0], fov: 42},
  cover: {pos: [-36.65, 10.3, 3.33], look: [-21, 6.3, 0], fov: 42},
};
export const ORBITS = {
  hook: {c: [-21, 6.3, 0], r: [16, 11.5], h: [4, 2.4], a: [-78, -32], fov: 42},
  mid: {c: [-21, 6.5, 0], r: [16, 13], h: [6, 4], a: [35, -30], fov: 42},
  fin: {c: [-21, 6.3, 0], r: [11.5, 16], h: [2.4, 4], a: [-32, -78], fov: 42},
};

export function build(scene, sky) {
  const K = makeKit(scene, {steelG: '#5f8a80', steelD: '#47675f', cableC: '#3d4a4c', asph: '#5d6170', cutC: '#e9d6a6', truss: '#b8604a', sandW: '#e6d3a2', cliff: '#a08a74', forest: '#4f8a5a', meadow: '#86b35e'});
  const {add, box, cyl, blob, fir, cloud, tube, M} = K;

  // ── земля: обрывы с лесом по обе стороны пролива, холмы на горизонте
  {
    const xs = [], zs = []; for (let x = -200; x <= 200 + 1e-6; x += Math.abs(x) < 100 ? 1.5 : 3) xs.push(x); for (let z = 90; z >= -280 - 1e-6; z -= z > -60 ? 1.5 : 4) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color(), cs = {sand: new THREE.Color('#e6d3a2'), cliff: new THREE.Color('#a08a74'), f: new THREE.Color('#4f8a5a'), m: new THREE.Color('#86b35e'), far: new THREE.Color('#93b79a')};
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = S(x, z), n = hash3(i, j, 3);
      if (y < 0.5) c.copy(cs.sand); else if (y < 3.2 && Math.abs(x) < 80) c.copy(cs.cliff).lerp(cs.m, sm((y - 1.5) / 2)); else c.copy(n < 0.55 ? cs.f : cs.m);
      if (z < -150) c.lerp(cs.far, 0.5);
      P.push(x, y, z); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // вода пролива
  { const wm = new THREE.Mesh(new THREE.PlaneGeometry(420, 380), K.M('water', {water: 1, opacity: 0.9, smooth: true})); wm.geometry.rotateX(-Math.PI / 2); wm.position.set(0, 0, -95); wm.renderOrder = 5; scene.add(wm); }
  // ели на берегах (не на дороге)
  { const r = rnd(11); for (let i = 0, n = 0; i < 2000 && n < 130; i++) { const s = r() < 0.5 ? -1 : 1, x = s * lerp(60, 150, r()), z = lerp(-90, 40, r()); if (Math.abs(z) < 4.5 || (Math.abs(x) > 86 && Math.abs(x) < 96 && Math.abs(z) < 8)) continue; const y = S(x, z); if (y < 3.5) continue; fir(x, y - 0.1, z, 1.1 + r() * 0.7, false); n++; } }

  // ── дорога на берегах, абатменты, анкеры, будки сбора платы
  for (const s of [-1, 1]) {
    box(200 - DEND, 0.3, 2.4, 'asph', s * (DEND + (200 - DEND) / 2), DY - 0.15, 0, {r: 0.02, cast: false});
    for (let x = DEND + 1.5; x < 140; x += 3) box(1.2, 0.04, 0.1, 'white', s * x, DY + 0.02, 0, {r: 0.01, cast: false});
    box(2.2, 3.2, 3.0, 'concrete', s * (DEND + 0.9), DY - 1.9, 0, {r: 0.05});
    box(3.6, 2.6, 4.2, 'concrete', s * AX, DY - 0.6, 0, {r: 0.06});
    // пилоны-башенки на въезде
    for (const dz of [-1.5, 1.5]) box(0.6, 2.2, 0.6, 'concrete', s * (DEND - 0.6), DY + 1.0, dz, {r: 0.05});
  }
  for (const dz of [-2.6, 2.6]) { box(1.2, 1.4, 0.9, 'wall', 90, DY + 0.7, dz, {r: 0.05}); box(1.6, 0.18, 1.3, 'roof', 90, DY + 1.5, dz, {r: 0.04}); }
  box(0.25, 2.2, 7.5, 'roof', 90, DY + 2.2, 0, {r: 0.04, cast: false});

  // ── башни
  for (const s of [-1, 1]) {
    const x = s * TX;
    box(3.6, 2.2, 5.0, 'concrete', x, -0.6, 0, {r: 0.08});
    for (const dz of [-1.45, 1.45]) box(0.5, TH + 0.1, 0.5, 'steelG', x, 0.45 + TH / 2, dz, {r: 0.04});
    for (const y of [TH - 0.3, TH - 4.2, DY - 1.4]) box(0.42, 0.42, 3.4, 'steelG', x, y, 0, {r: 0.04});
    for (const y of [TH - 2.2, 3.0]) { for (const sgn of [-1, 1]) { const m = box(0.22, 5.3, 0.22, 'steelD', x, y, 0, {r: 0.02}); m.rotation.x = sgn * 0.5; } }
    for (const dz of [-1.0, 1.0]) box(0.7, 0.35, 0.5, 'steelD', x, TH + 0.12, dz, {r: 0.05});
  }
  // ── главные тросы: пролёт и боковые пролёты
  const cabY = (x) => {
    const ax = Math.abs(x);
    if (ax <= TX) return DY + 0.6 + (TH - DY - 0.6) * (x / TX) ** 2;
    const s = (ax - TX) / (AX - TX); return lerp(TH, DY + 0.6, s) - 1.4 * 4 * s * (1 - s);
  };
  for (const dz of [-W / 2, W / 2]) {
    const pts = []; for (let i = 0; i <= 60; i++) { const x = lerp(-TX, TX, i / 60); pts.push([x, cabY(x) + 0.12, dz]); }
    tube(pts, 0.11, 'cableC', {n: 120, rs: 6, cast: false});
    for (const s of [-1, 1]) { const p2 = []; for (let i = 0; i <= 16; i++) { const x = s * lerp(TX, AX, i / 16); p2.push([x, cabY(x) + 0.12, dz]); } tube(p2, 0.11, 'cableC', {n: 40, rs: 6, cast: false}); }
  }

  // ── H-профиль полотна: 12 рёбер, свои вершины у каждого ребра (цвет по ребру)
  const PR = [[-W / 2, GB], [-W / 2 + GT, GB], [-W / 2 + GT, PB], [W / 2 - GT, PB], [W / 2 - GT, GB], [W / 2, GB], [W / 2, GTOP], [W / 2 - GT, GTOP], [W / 2 - GT, 0], [-W / 2 + GT, 0], [-W / 2 + GT, GTOP], [-W / 2, GTOP]];
  const ROADE = 8; // ребро (8→9) — асфальт сверху
  const cG = new THREE.Color('#5f8a80'), cA = new THREE.Color('#5d6170'), cC = new THREE.Color('#f2c14e');
  const NS = 120, XS = []; for (let i = 0; i <= NS; i++) XS.push(lerp(-TX, TX, i / NS));
  const ribbon = (x0, x1, caps) => {
    const ix = XS.map((x, i) => i).filter((i) => XS[i] >= x0 - 1e-6 && XS[i] <= x1 + 1e-6);
    const xs = ix.map((i) => XS[i]); if (xs[0] > x0 + 1e-6) xs.unshift(x0); if (xs[xs.length - 1] < x1 - 1e-6) xs.push(x1);
    const n = xs.length, nv = n * 24 + (caps ? 24 : 0), P = new Float32Array(nv * 3), Cl = new Float32Array(nv * 3), I = [];
    for (let i = 0; i < n; i++) for (let e = 0; e < 12; e++) { const c = e === ROADE ? cA : cG; for (let k = 0; k < 2; k++) Cl.set([c.r, c.g, c.b], (i * 24 + e * 2 + k) * 3); }
    for (let i = 0; i < n - 1; i++) for (let e = 0; e < 12; e++) { const a = i * 24 + e * 2, b = a + 1, c = a + 24, d = c + 1; I.push(a, c, b, b, c, d); }
    // торцы: три прямоугольника H (левая балка, плита, правая балка); вершины 0..11 — профиль
    const capIdx = [[0, 1, 10, 11], [2, 3, 8, 9], [4, 5, 6, 7]];
    if (caps) { for (let k = 0; k < 24; k++) Cl.set([cC.r, cC.g, cC.b], (n * 24 + k) * 3); for (const [ci, base] of [[0, n * 24], [1, n * 24 + 12]]) for (const q of capIdx) { const [a, b, c, d] = q.map((v) => base + v); if (ci === 0) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cl, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide})); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    const set = (fA, fV, amp = 1) => {
      for (let i = 0; i < n; i++) {
        const x = xs[i], u = (x + TX) / (2 * TX), a = fA(u) * amp, ca = Math.cos(a), sa = Math.sin(a), dy = DY + fV(u);
        for (let e = 0; e < 12; e++) for (let k = 0; k < 2; k++) { const p = PR[(e + k) % 12]; P.set([x, dy + p[0] * sa + p[1] * ca, p[0] * ca - p[1] * sa], (i * 24 + e * 2 + k) * 3); }
        if (caps && (i === 0 || i === n - 1)) for (let v = 0; v < 12; v++) { const p = PR[v]; P.set([x, dy + p[0] * sa + p[1] * ca, p[0] * ca - p[1] * sa], (n * 24 + (i === 0 ? 0 : 12) + v) * 3); }
      }
      g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
    };
    return {m, set, x0, x1};
  };
  const CH = [[-TX, -35], [-35, CUTX], [CUTX, 6], [6, 24.3], [24.3, 35], [35, TX]];
  const chunks = CH.map(([a, b]) => { const r = ribbon(a, b, true); const g = new THREE.Group(); g.position.set((a + b) / 2, DY, 0); r.m.position.set(-(a + b) / 2, -DY, 0); g.add(r.m); scene.add(g); return {...r, g}; });
  // боковые пролёты — неподвижные
  const sideDeck = (s) => {
    const x0 = s > 0 ? TX : -DEND, x1 = s > 0 ? DEND : -TX, L = x1 - x0, xc = (x0 + x1) / 2;
    box(L, GTOP - GB, GT, 'steelG', xc, DY + (GTOP + GB) / 2, W / 2 - GT / 2, {r: 0.01}); box(L, GTOP - GB, GT, 'steelG', xc, DY + (GTOP + GB) / 2, -W / 2 + GT / 2, {r: 0.01});
    box(L, -PB, W - 2 * GT - 0.01, 'asph', xc, DY + PB / 2, 0, {r: 0.01});
  };
  sideDeck(-1); sideDeck(1);

  // ── подвески: пролёт (инстансы, следуют за полотном) и боковые (статичные)
  const HX = []; for (let i = 2; i < NS - 1; i += 2) HX.push(XS[i]);
  const hGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 4, 1); hGeo.translate(0, 0.5, 0);
  const hang = new THREE.InstancedMesh(hGeo, M('cableC'), HX.length * 2); hang.frustumCulled = false; scene.add(hang);
  for (const s of [-1, 1]) for (let x = TX + 1.4; x < DEND - 0.8; x += 1.42) for (const dz of [-W / 2, W / 2]) { const y0 = DY + GTOP, h = cabY(s * x) - y0; if (h > 0.2) cyl(0.045, 0.045, h, 'cableC', s * x, y0 + h / 2, dz, {seg: 4, cast: false}); }
  const LX = []; for (let i = 3; i < NS - 1; i += 4) LX.push(XS[i]);
  const lGeo = mergeGeometries([new THREE.CylinderGeometry(0.035, 0.05, 0.95, 5, 1).translate(0, 0.475, 0), new THREE.BoxGeometry(0.1, 0.07, 0.32).translate(0, 0.95, 0)]);
  const lamps = new THREE.InstancedMesh(lGeo, M('steelD'), LX.length * 2); lamps.frustumCulled = false; lamps.castShadow = true; scene.add(lamps);
  const mtx = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), sc = new THREE.Vector3();

  // ── новый мост 1950: решётчатая ферма (две половины растут от башен)
  const trussHalf = (s) => {
    const parts = [], H = 1.0, y0 = DY - H, y1 = DY;
    const bx = (w, h, d, x, y, z, rz = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rz) g.rotateZ(rz); g.translate(x, y, z); parts.push(g); };
    const L = TX, xc = -s * L / 2; // локально: от башни (0) к центру (−s·L)
    for (const dz of [-W / 2, W / 2]) {
      bx(L, 0.12, 0.12, xc, y1 - 0.1 - DY, dz); bx(L, 0.12, 0.12, xc, y0 + 0.06 - DY, dz);
      for (let k = 0; k <= 30; k++) { const x = -s * k * (L / 30); bx(0.08, H - 0.05, 0.08, x, (y0 + y1) / 2 - DY - 0.02, dz); if (k < 30) { const xm = x - s * (L / 60), len = Math.hypot(L / 30, H); bx(0.07, len, 0.07, xm, (y0 + y1) / 2 - DY, dz, (k % 2 ? 1 : -1) * Math.atan2(L / 30, H)); } }
    }
    for (let k = 0; k <= 30; k++) bx(0.07, 0.07, W, -s * k * (L / 30), y0 + 0.06 - DY, 0);
    // настил с двумя продольными щелями-решётками
    for (const [zc, w] of [[-0.7, 0.52], [0, 0.52], [0.7, 0.52]]) bx(L, 0.08, w, xc, -0.04, zc);
    const g = mergeGeometries(parts); const grp = new THREE.Group(); grp.position.set(s * TX, DY, 0); scene.add(grp);
    add(g, 'truss', 0, 0, 0, {parent: grp}); return grp;
  };
  const trussG = [trussHalf(-1), trussHalf(1)];
  // решётка в щелях (тёмная, ниже настила)
  // ── ветер: струи; вихри за балкой
  const NW = 44, wGeo = new THREE.BoxGeometry(0.045, 0.045, 2.2);
  const wMat = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false});
  const wind = new THREE.InstancedMesh(wGeo, wMat, NW); wind.frustumCulled = false; wind.renderOrder = 7; scene.add(wind);
  const wr = rnd(5), WP = Array.from({length: NW}, () => ({dx: -0.2 - wr() * 2.6, dy: (wr() - 0.5) * 3.4, ph: wr(), sp: 0.85 + wr() * 0.3}));
  const vGeo = new THREE.TorusGeometry(0.5, 0.05, 5, 22, Math.PI * 1.55); vGeo.rotateY(Math.PI / 2);
  const vMat = new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false});
  const VX = [0, -1.6], vort = []; for (const ox of VX) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(vGeo, vMat); m.renderOrder = 7; m.frustumCulled = false; scene.add(m); vort.push({m, ox, k}); }

  // ── машины
  const carMk = (col) => { const g = new THREE.Group(); box(1.0, 0.32, 0.55, col, 0, 0.27, 0, {parent: g, r: 0.1}); box(0.55, 0.26, 0.5, col, -0.08, 0.52, 0, {parent: g, r: 0.1}); box(0.5, 0.16, 0.52, 'glassDark', -0.08, 0.52, 0, {parent: g, r: 0.05, cast: false}); for (const [x, z] of [[-0.32, 0.27], [0.32, 0.27], [-0.32, -0.27], [0.32, -0.27]]) cyl(0.12, 0.12, 0.08, 'tyre', x, 0.12, z, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 10}); scene.add(g); return g; };
  const cars = ['red', 'carBody', 'jarA', 'white'].map(carMk);
  const car1 = carMk('dark');
  // лодки
  const boats = [[-12, -30, 0.6], [26, 22, -0.4]].map(([x, z, v]) => { const g = new THREE.Group(); g.position.set(x, 0.05, z); box(2.2, 0.45, 0.8, 'white', 0, 0.12, 0, {parent: g, r: 0.12}); box(0.8, 0.45, 0.55, 'roof', -0.3, 0.55, 0, {parent: g, r: 0.06}); scene.add(g); g.userData = {x, v}; return g; });
  // всплески
  const splash = CH.map(([a, b], ci) => { const L = []; const r = rnd(40 + ci); for (let i = 0; i < 7; i++) { const m = add(blob(1.0 + r() * 0.6, ci * 9 + i, 0.25, 1.4, 1.2, 0.9, 1.1), 'cloud', lerp(a, b, (i + 0.5) / 7), 0.4, (r() - 0.5) * 3, {cast: false, recv: false}); m.visible = false; L.push(m); } return L; });
  const clouds = [cloud(sky, -40, 30, -90, 4.0, 71), cloud(sky, 10, 34, -110, 5.0, 72), cloud(sky, 50, 28, -85, 3.6, 73), cloud(sky, -70, 36, -130, 5.5, 74), cloud(sky, 80, 33, -120, 4.4, 75)];

  // q: см. шапку файла
  const deckAt = (x, t, tw, gal) => { const u = (x + TX) / (2 * TX); if (u <= 0 || u >= 1) return {a: 0, y: DY}; return {a: tw * twA(u, t), y: DY + gal * galV(u, t)}; };
  const animate = (q) => {
    const t = q.t ?? 0, tw = q.tw ?? 0, gal = q.gal ?? 0, fA = q.fallA ?? 0, fB = q.fallB ?? 0, tr = q.truss ?? 0, cut = q.cut ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    boats.forEach((g) => { g.position.x = g.userData.x + t * g.userData.v; });
    // падение кусков: c3 — fallA; c1, c2, c4 — fallB по очереди; c0, c5 остаются висеть, пока не появится ферма
    const fall = [0, sm(fB * 1.6 - 0.35), sm(fB * 1.6), fA, sm(fB * 1.6 - 0.6), 0];
    const fA_ = (u) => twA(u, t) * tw, fV_ = (u) => galV(u, t) * gal;
    chunks.forEach((c, i) => {
      const f = fall[i], d = Math.min(1, f / 0.6);
      c.set(fA_, fV_, 1 - 0.7 * d);
      c.g.position.y = DY - d * d * (DY + 5); c.g.rotation.x = (i % 2 ? 1 : -1) * 0.7 * d; c.g.rotation.z = (i < 3 ? 0.12 : -0.12) * d;
      c.g.visible = f < 0.6 && !(cut > 0.5 && i === 2) && !(tr > 0.001 && (i === 0 || i === 5));
      splash[i].forEach((m, k) => { const s = sm((f - 0.5) / 0.15) * (1 - sm((f - 0.8) / 0.2)); m.visible = s > 0.01; m.scale.set(s, s * (1.2 + 0.3 * Math.sin(k)), s); });
    });
    // подвески
    const cutTr = TX * (1 - tr);
    HX.forEach((x, j) => {
      const ci = CH.findIndex(([a, b]) => x >= a && x < b), f = fall[ci];
      for (let s = 0; s < 2; s++) {
        const dz = s ? W / 2 : -W / 2, yc = cabY(x);
        let y0, z0 = dz, vis = true;
        if (tr > 0.001) { vis = Math.abs(x) >= cutTr; y0 = DY + 0.05; }
        else { const D = deckAt(x, t, tw, gal), ca = Math.cos(D.a * (1 - 0.7 * Math.min(1, f / 0.6))), sa = Math.sin(D.a); y0 = D.y + dz * sa + GTOP * ca; z0 = dz * ca - GTOP * sa;
          if (f > 0.02) { y0 = yc - 1.2; z0 = dz; } if (cut > 0.5 && (ci === 2 || x > CUTX - 6)) vis = false; }
        v1.set(x, y0, z0); v2.set(x, yc, dz); const L = v1.distanceTo(v2);
        if (!vis || L < 0.05) { mtx.makeScale(0, 0, 0); hang.setMatrixAt(j * 2 + s, mtx); continue; }
        qt.setFromUnitVectors(up, v2.clone().sub(v1).normalize()); sc.set(1, L, 1); mtx.compose(v1, qt, sc); hang.setMatrixAt(j * 2 + s, mtx);
      }
    });
    hang.instanceMatrix.needsUpdate = true;
    LX.forEach((x, j) => {
      const ci = CH.findIndex(([a, b]) => x >= a && x < b), f = fall[ci], D = deckAt(x, t, tw, gal), ca = Math.cos(D.a), sa = Math.sin(D.a);
      for (let s = 0; s < 2; s++) {
        const dz = s ? W / 2 - GT / 2 : -W / 2 + GT / 2, hide = f > 0.02 || tr > 0.001 || (cut > 0.5 && ci === 2);
        if (hide) { mtx.makeScale(0, 0, 0); lamps.setMatrixAt(j * 2 + s, mtx); continue; }
        v1.set(x, D.y + dz * sa + GTOP * ca, dz * ca - GTOP * sa); v2.set(0, ca, -sa); qt.setFromUnitVectors(up, v2); sc.set(1, 1, 1); mtx.compose(v1, qt, sc); lamps.setMatrixAt(j * 2 + s, mtx);
      }
    });
    lamps.instanceMatrix.needsUpdate = true;
    trussG.forEach((g) => { g.visible = tr > 0.001; g.scale.x = Math.max(0.001, tr); });
    // ветер
    const wv = q.wind ?? 0, wx = q.wx ?? CUTX - 0.3;
    WP.forEach((p, i) => {
      const z = 14 - ((t * 6 * p.sp + p.ph * 28) % 28), x = wx + p.dx, D = deckAt(x, t, tw, gal), dyo = p.dy;
      const solid = 1 - tr, bump = (zz) => solid * Math.max(0, 1 - (zz / 2.4) ** 2) * Math.max(0, 1 - Math.abs(dyo) / 2.3) * 0.8 * (dyo >= 0 ? 1 : -1);
      const wig = (zz) => solid * 0.28 * Math.sin(zz * 2.2 + t * 4 + i) * sm(-zz / 2.5);
      const yA = D.y - 0.12 + dyo + bump(z) + wig(z), yB = D.y - 0.12 + dyo + bump(z - 0.3) + wig(z - 0.3);
      const s = wv * sm((14 - Math.abs(z)) / 3) * (i / NW < wv ? 1 : 0);
      mtx.compose(v1.set(x, yA, z), qt.setFromEuler(new THREE.Euler(Math.atan2(yB - yA, 0.3) * 1, 0, 0)), sc.set(s, s, s));
      wind.setMatrixAt(i, mtx);
    });
    wind.instanceMatrix.needsUpdate = true;
    // вихри: попеременно сверху и снизу, уходят назад и растут
    const vo = q.vort ?? 0;
    vort.forEach(({m, ox, k}) => {
      const x = wx + ox, D = deckAt(x, t, tw, gal), u = ((t / 2.4 + k / 4) % 1 + 1) % 1, top = k % 2 === 0;
      m.position.set(x, D.y - 0.12 + (top ? 0.55 : -0.7) + (top ? 0.3 : -0.3) * u, -1.1 - u * 2.8);
      const s = vo * (0.45 + 0.8 * u) * sm(u / 0.15) * (1 - sm((u - 0.8) / 0.2)); m.scale.setScalar(Math.max(0.001, s)); m.visible = s > 0.01;
      m.rotation.x = (top ? -1 : 1) * (t * 3 + k);
    });
    // машины
    const cv = q.cars ?? 0, co = q.carsOut ?? 0;
    cars.forEach((c, i) => {
      const dir = i % 2 ? -1 : 1, u = ((t * 0.035 + i * 0.25) % 1 + 1) % 1; let x = dir * lerp(-70, 70, u); x += co * 150 * (dir > 0 ? 1 : -1);
      const D = deckAt(x, t, tw, gal), lane = dir * 0.35, ca = Math.cos(D.a), sa = Math.sin(D.a);
      c.position.set(x, D.y + lane * sa, lane * ca); c.rotation.set(-D.a, dir > 0 ? 0 : Math.PI, 0); c.visible = cv > 0.5 && Math.abs(x) < 130;
    });
    { const k1 = q.car1 ?? 0, x = lerp(100, 14, sm(k1)), f = fall[3], D = deckAt(x, t, tw, gal), lane = 0.35, a = D.a * (1 - 0.7 * Math.min(1, f / 0.6)), ca = Math.cos(a), sa = Math.sin(a);
      car1.position.set(x, D.y + lane * sa, lane * ca); car1.rotation.set(-a, 0, 0); car1.visible = k1 > 0.001 && f < 0.6;
      if (f > 0) { const d = Math.min(1, f / 0.6); car1.position.y -= d * d * (DY + 5); } }
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
