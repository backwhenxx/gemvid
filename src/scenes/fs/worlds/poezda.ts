// @ts-nocheck
// Мир «Топ-5 самых длинных поездов» (12.12, каркас pereezd). 1 ед. = 10 м.
// Пять параллельных путей по плавной S-кривой через равнину: слева Альпы (зелень, снежные пики), в середине степь,
// справа красная земля и столовые горы. Головы всех поездов стоят на одной линии у станции (x≈300), хвосты уходят к горизонту.
// Путь r (1..5) — поезд с местом r; ближний к зрителю (+z) — №1. Длины в ед.: 760, 735, 730, 650, 191.
// q: t — сек; n1..n5 — доля видимой длины поезда (растёт от головы к хвосту, последний вагон «вытягивается»);
//    g1..g5 — сдвиг поезда вперёд по пути (ед).
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

export const NEAR = 0.5;
const PZ = (x) => 75 * Math.sin((x + 40) / 125);
const PZd = (x) => 0.6 * Math.cos((x + 40) / 125);
const XH = 300, XR = 160, X0 = -560, X1 = 560, DX = 0.5;
const OFF = (r) => (3 - r) * 2.5;

// ── пути: полилинии с длиной дуги
const TR = {}; const IH = Math.round((XH - X0) / DX);
for (let r = 1; r <= 5; r++) {
  const X = [], Z = [], Sx = [], NX = [], NZ = []; let s = 0;
  for (let i = 0, x = X0; x <= X1 + 1e-6; i++, x += DX) {
    const d = PZd(x), l = Math.hypot(1, d), nx = -d / l, nz = 1 / l, o = OFF(r);
    const px = x + nx * o, pz = PZ(x) + nz * o;
    if (i) s += Math.hypot(px - X[i - 1], pz - Z[i - 1]);
    X.push(px); Z.push(pz); Sx.push(s); NX.push(nx); NZ.push(nz);
  }
  TR[r] = {X, Z, S: Sx, NX, NZ, sH: Sx[IH]};
}
const at = (r, s) => { // точка, направление и нормаль на пути r по длине дуги s
  const T = TR[r], S_ = T.S; let lo = 0, hi = S_.length - 1;
  s = Math.min(S_[hi], Math.max(0, s));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S_[m] > s) hi = m; else lo = m; }
  const k = (s - S_[lo]) / Math.max(1e-6, S_[hi] - S_[lo]);
  const dx = T.X[hi] - T.X[lo], dz = T.Z[hi] - T.Z[lo], l = Math.hypot(dx, dz) || 1;
  return {x: lerp(T.X[lo], T.X[hi], k), z: lerp(T.Z[lo], T.Z[hi], k), dx: dx / l, dz: dz / l, nx: T.NX[lo], nz: T.NZ[lo]};
};
// точка: путь r, d ед. позади головы (d < 0 — впереди), off — вбок (+ к зрителю), y — высота
export const TP = (r, d, off = 0, y = 0) => { const p = at(r, TR[r].sH - d); return [p.x + p.nx * off, y, p.z + p.nz * off]; };

// ── поезда: длина (ед.), число вагонов, группы локомотивов (доля состава, сколько)
const TRAINS = {
  1: {L: 760, N: 696, locos: [[0, 4], [0.25, 2], [0.5, 2], [0.75, 2]], kind: 'open', body: '#a8582f', floor: '#3a2a22', loco: '#d8742f'},
  2: {L: 735, N: 682, locos: [[0, 2], [0.25, 2], [0.5, 2], [0.75, 2]], kind: 'open', body: '#b9bcc0', floor: '#3a3632', load: '#9c4527', loco: '#e5b33a'},
  3: {L: 730, N: 660, locos: [[0, 4], [0.25, 4], [0.5, 4], [0.75, 4]], kind: 'open', body: '#6f8aa0', floor: '#3a2d24', load: '#a2502e', loco: '#3e6fa6'},
  4: {L: 650, N: 439, locos: [[0, 2], [0.33, 2], [0.66, 2]], kind: 'open', body: '#4d6b4a', floor: '#2b2b2b', load: '#252528', loco: '#4f7048'},
  5: {L: 191, N: 100, locos: [], kind: 'coach', body: '#c2312c', loco: '#c2312c'},
};
const LL = 2.0; // длина локомотива
export const T = {
  head1: TP(1, 1, 0, 0.5), empty1: TP(1, 80, 0, 0.42), empty1b: TP(1, 88, 0, 0.42), ore2b: TP(2, 96, 0, 0.52), tail1: TP(1, 700, 0, 0.5), loco1b: TP(1, 192, 0, 0.5),
  ore2: TP(2, 64, 0, 0.52), cab2: TP(2, 0.5, 0, 0.55), head2: TP(2, 1, 0, 0.5),
  locos3: TP(3, 186, 0, 0.5), ore3: TP(3, 150, 0, 0.52),
  coal4: TP(4, 250, 0, 0.52), tail4: TP(4, 600, 0, 0.5),
  coach5: TP(5, 34, 0, 0.5), tail5: TP(5, 185, 0, 0.5),
  cars: [XR + 0.3, 0.2, PZ(XR) + 10.5], station: TP(1, 12, 1.75, 0.7),
};
const cam = (pos, look, fov = 40) => ({pos, look, fov});
export const CAMS = {
  e2a: cam(TP(1, 52, 2.4, 4.2), TP(1, 60, 0, 0.3)),
  e2b: cam(TP(1, 66, 2.2, 3.8), TP(1, 74, 0, 0.3)),
  ov: cam(TP(1, -14, 8, 7), TP(1, 60, 0, -6)),
  ovA: cam(TP(1, -18, 3, 9), TP(2, 70, 0, -6)),
  r5: cam(TP(5, -10, -7, 5), TP(5, 70, 0, 0.3)),
  r5b: cam(TP(5, 14, -4.5, 3), TP(5, 30, 0, 0.4)),
  r4: cam(TP(4, 90, -1.25, 6), TP(4, 150, 0, -5)),
  r3: cam(TP(2, 160, 0, 6), TP(3, 200, 0, 0.3)),
  r2: cam(TP(2, 125, -1.25, 7), TP(2, 195, 0, -5)),
  m10a: cam(TP(2, 20, -1.25, 3.5), TP(2, 45, 0, -0.5)),
  m10b: cam(TP(2, 40, -1.25, 4), TP(2, 65, 0, -0.5)),
  ovB: cam(TP(1, 20, 3, 4.5), TP(1, 70, 0, -1)),
  r1: cam(TP(1, -12, 7, 5), TP(1, 50, 0, -4)),
  e12a: cam(TP(1, 54, -1.25, 4.4), TP(1, 62, -1.25, 0.3)),
  e12b: cam(TP(1, 68, -1.25, 4.0), TP(1, 76, -1.25, 0.3)),
  cover: cam(TP(1, -14, 9, 5), TP(2, 30, 0, -2)),
};
const hc = TP(1, 6, 0, 0.5), mc = TP(2, 4, 0, 0.5), fc = TP(1, 6, 0, 0.5);
const yawN = (() => { const p = at(1, TR[1].sH); return Math.atan2(p.nx, p.nz) * 180 / Math.PI; })(); // угол «сбоку, к зрителю»
export const ORBITS = {
  hook: {c: hc, r: [11, 5], h: [5, 1.6], a: [yawN + 150, yawN + 50], fov: 40},
  mid: {c: mc, r: [12, 7], h: [6, 2.2], a: [yawN + 70, yawN + 5], fov: 40},
  fin: {c: fc, r: [5, 11], h: [1.6, 5], a: [yawN + 50, yawN + 150], fov: 40},
};

// земля: ровная полоса под путями, Альпы слева сзади, холмы спереди
const dC = (x, z) => (z - PZ(x)) / Math.hypot(1, PZd(x));
const MNT = (x, z) => sm((-z - 150) / 110) * sm((60 - x) / 160) * (40 + 34 * vnoise(x * 0.012, 5, z * 0.012));
export function S(x, z) {
  const d = Math.abs(dC(x, z));
  let y = 0.9 * (vnoise(x * 0.02, 0, z * 0.02) - 0.35) + MNT(x, z) + 14 * sm((z - 170) / 110) * vnoise(x * 0.01, 2, z * 0.01);
  return y * sm((d - 10) / 18);
}

// геометрия из коробок с цветом вершин (одна InstancedMesh на тип вагона)
const C_ = new THREE.Color();
const part = (w, h, d, x, y, z, col, shrink) => {
  let g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  if (shrink) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * shrink[0], p.getY(i), p.getZ(i) * shrink[1]); g.computeVertexNormals(); }
  g.translate(x, y, z); C_.set(col); const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { c[i * 3] = C_.r; c[i * 3 + 1] = C_.g; c[i * 3 + 2] = C_.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
};
const DARK = '#2a2b2f';
const bogies = (L) => [part(0.24, 0.07, 0.24, L / 2 - 0.22, 0.17, 0, DARK), part(0.24, 0.07, 0.24, -L / 2 + 0.22, 0.17, 0, DARK), part(L - 0.04, 0.04, 0.27, 0, 0.225, 0, DARK)];
function wagonGeo(tr, L) {
  if (tr.kind === 'coach') {
    return mergeGeometries([...bogies(L), part(L, 0.19, 0.29, 0, 0.34, 0, tr.body), part(L - 0.06, 0.1, 0.27, 0, 0.485, 0, '#2c3442'),
      part(L, 0.05, 0.29, 0, 0.56, 0, tr.body), part(L - 0.1, 0.04, 0.24, 0, 0.6, 0, '#8b8f94')]);
  }
  const W = 0.3, t = 0.025, y0 = 0.245, H = 0.25;
  const L_ = [...bogies(L), part(L - 2 * t, 0.03, W - 2 * t, 0, y0 + 0.015, 0, tr.floor),
    part(L, H, t, 0, y0 + H / 2, W / 2 - t / 2, tr.body), part(L, H, t, 0, y0 + H / 2, -W / 2 + t / 2, tr.body),
    part(t, H, W - 2 * t, L / 2 - t / 2, y0 + H / 2, 0, tr.body), part(t, H, W - 2 * t, -L / 2 + t / 2, y0 + H / 2, 0, tr.body)];
  if (tr.load) L_.push(part(L - 0.08, 0.13, W - 0.06, 0, y0 + H - 0.03, 0, tr.load, [0.8, 0.45]));
  return mergeGeometries(L_);
}
function locoGeo(tr) {
  const L = LL - 0.1, c = tr.loco;
  return mergeGeometries([...bogies(L), part(L, 0.05, 0.3, 0, 0.26, 0, DARK), part(L - 0.5, 0.22, 0.24, -0.2, 0.395, 0, c),
    part(0.42, 0.3, 0.3, L / 2 - 0.25, 0.435, 0, c), part(0.06, 0.1, 0.28, L / 2 - 0.02, 0.52, 0, '#2c3442'),
    part(0.44, 0.035, 0.31, L / 2 - 0.25, 0.6, 0, '#d9d4c8'), part(0.5, 0.05, 0.2, -0.5, 0.53, 0, '#6b6e73'), part(0.2, 0.04, 0.3, L / 2 - 0.03, 0.29, 0, '#f2d34a')]);
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 330; scene.fog.far = 595; }
  const K = makeKit(scene, {lawn: '#a9b06e', asphalt: '#5d6170', cream: '#efe3c8', roofT: '#8a4b34', glassD: '#3b4c66', ballast: '#8b8079', rail: '#4b4a4e',
    mesa: '#b9653d', mesaT: '#a5552f', tank: '#7d8a96', plat: '#b9b2a6', carA: '#c33b33', carB: '#3b5f9c', carC: '#e6e6e6', bar: '#e9e4dc', barR: '#c8362f',
    leaf: '#7f9a4a', leaf2: '#93ad58'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = K;
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
  const SC = new THREE.Vector3(170, 0, 30);
  if (sun) { const c = sun.shadow.camera; c.left = -190; c.right = 190; c.top = 150; c.bottom = -150; c.near = 1; c.far = 1200; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004; }
  scene.onBeforeRender = (r_, s_, cm) => { if (cm && cm.isPerspectiveCamera) { sky.position.set(cm.position.x, 0, cm.position.z); sky.updateMatrixWorld(true); } };

  // ── земля (вершинные цвета: Альпы — степь — красная земля)
  {
    const xs = []; for (let x = -650; x <= 650 + 1e-6; x += 4) xs.push(x);
    const zs = []; for (let z = 380; z >= -480 - 1e-6; z -= 4) zs.push(z);
    const P = [], C = [], I = [], col = new THREE.Color(), cA = new THREE.Color('#8fae68'), cB = new THREE.Color('#c4b47c'), cR = new THREE.Color('#c98652'), cG = new THREE.Color('#8e9d56'), cY = new THREE.Color('#d8bf7a');
    for (const z of zs) for (const x of xs) {
      const y = S(x, z); P.push(x, y, z);
      col.copy(cA).lerp(cB, sm((x + 260) / 260)).lerp(cR, sm((x - 40) / 260));
      const n = vnoise(x * 0.05, 1, z * 0.05), n2 = vnoise(x * 0.013, 7, z * 0.013);
      col.lerp(cG, 0.55 * sm((n2 - 0.45) / 0.2)).lerp(cY, 0.4 * sm((n - 0.55) / 0.15)); col.multiplyScalar(0.9 + 0.16 * n);
      if (y > 50) col.set('#f3f4f2'); else if (y > 22) col.lerp(new THREE.Color('#8e8a86'), sm((y - 22) / 10));
      C.push(col.r, col.g, col.b);
    }
    const nx = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1})); m.receiveShadow = true; scene.add(m);
  }
  // ── насыпь и рельсы: призмы вдоль путей
  const prism = (r, off, wTop, wBot, yTop, yBot, role, step = 4) => {
    const T_ = TR[r], P = [], I = [];
    for (let i = 0; i < T_.X.length; i += step) {
      const x = T_.X[i], z = T_.Z[i], nx = T_.NX[i], nz = T_.NZ[i], cx = x + nx * off, cz = z + nz * off;
      P.push(cx - nx * wBot / 2, yBot, cz - nz * wBot / 2, cx - nx * wTop / 2, yTop, cz - nz * wTop / 2, cx + nx * wTop / 2, yTop, cz + nz * wTop / 2, cx + nx * wBot / 2, yBot, cz + nz * wBot / 2);
    }
    const n = P.length / 12; for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 4 + k, b = a + 1, c = a + 4, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals(); const m = new THREE.Mesh(ng, M(role)); m.receiveShadow = true; scene.add(m); return m;
  };
  for (let r = 1; r <= 5; r++) { prism(r, 0, 0.42, 0.7, 0.1, -0.06, 'ballast'); for (const o of [-0.072, 0.072]) prism(r, o, 0.03, 0.05, 0.135, 0.08, 'rail', 2); }

  // ── поезда
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.85, metalness: 0.05});
  const trains = {};
  for (let r = 1; r <= 5; r++) {
    const tr = TRAINS[r], nl = tr.locos.reduce((a, b) => a + b[1], 0), pitch = (tr.L - nl * LL) / tr.N;
    const items = []; let wi = 0; const groups = tr.locos.map(([f, c]) => [Math.round(f * tr.N), c]);
    for (let i = 0; i <= tr.N; i++) { for (const [gi, c] of groups) if (gi === i) for (let k = 0; k < c; k++) items.push({L: true, len: LL}); if (i < tr.N) items.push({L: false, len: pitch}); }
    let a = 0; items.forEach((it) => { it.a = a; a += it.len; });
    const wm = new THREE.InstancedMesh(wagonGeo(tr, pitch - 0.1), mat, tr.N), lm = nl ? new THREE.InstancedMesh(locoGeo(tr), mat, nl) : null;
    for (const m of [wm, lm]) if (m) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    let li = 0, wj = 0; items.forEach((it) => { it.idx = it.L ? li++ : wj++; });
    trains[r] = {items, wm, lm, total: a, key: ''};
  }
  const dmy = new THREE.Object3D(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  const place = (r, n, g) => {
    const tn = trains[r], key = n.toFixed(5) + '_' + g.toFixed(4); if (tn.key === key) return; tn.key = key;
    const v = n * tn.total, sH = TR[r].sH + g;
    for (const it of tn.items) {
      const im = it.L ? tn.lm : tn.wm;
      const part_ = Math.min(1, (v - it.a) / it.len);
      const sc = sH - it.a - it.len * Math.max(part_, 0) / 2;
      if (part_ <= 0.001 || sc < 1) { im.setMatrixAt(it.idx, Z0); continue; }
      const p = at(r, sc); dmy.position.set(p.x, 0, p.z); dmy.rotation.set(0, Math.atan2(-p.dz, p.dx), 0); dmy.scale.set(part_, 1, 1); dmy.updateMatrix(); im.setMatrixAt(it.idx, dmy.matrix);
    }
    tn.wm.instanceMatrix.needsUpdate = true; if (tn.lm) tn.lm.instanceMatrix.needsUpdate = true;
  };

  // ── станция у голов поездов: платформа, вокзал, водонапорная башня, светофоры
  { const p = at(1, TR[1].sH - 12), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = Math.atan2(-p.dz, p.dx); scene.add(g);
    // локальные оси: x — вперёд по пути, z — от путей к зрителю (нормаль)
    box(12, 0.16, 0.6, 'plat', -3, 0.08, 0.92, {parent: g, r: 0.02});
    box(2.4, 0.55, 0.7, 'cream', -3, 0.45, 1.75, {parent: g, r: 0.03}); box(2.6, 0.06, 0.85, 'roofT', -3, 0.76, 1.75, {parent: g, r: 0.02});
    add(new THREE.ConeGeometry(0.62, 0.3, 4), 'roofT', -3, 0.94, 1.75, {parent: g, rot: [0, Math.PI / 4, 0]}).scale.set(2.2, 1, 0.75);
    for (let i = 0; i < 5; i++) box(0.22, 0.2, 0.04, 'glassD', -3.9 + i * 0.45, 0.48, 1.4, {parent: g, cast: false});
    box(0.3, 0.32, 0.04, 'door', -3, 0.33, 1.39, {parent: g, cast: false});
    for (let i = 0; i < 6; i++) { cyl(0.025, 0.025, 0.34, 'dark', -8 + i * 2, 0.33, 1.05, {parent: g, seg: 6}); } box(11, 0.04, 0.5, 'roofT', -3, 0.52, 1.0, {parent: g, r: 0.01});
    // водонапорная башня
    for (const [sx, sz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) cyl(0.03, 0.04, 1.2, 'dark', 3 + sx, 0.6, 2.6 + sz, {parent: g, seg: 5});
    cyl(0.42, 0.42, 0.55, 'tank', 3, 1.45, 2.6, {parent: g, seg: 14}); add(new THREE.ConeGeometry(0.46, 0.25, 14), 'roofT', 3, 1.85, 2.6, {parent: g});
    // светофоры между путями перед головами
    for (let r = 1; r <= 5; r++) { const o = OFF(r) - OFF(1) - 1.25; cyl(0.03, 0.03, 0.7, 'dark', 2.2, 0.35, o, {parent: g, seg: 6}); box(0.1, 0.22, 0.08, 'dark', 2.2, 0.78, o, {parent: g, r: 0.02}); box(0.05, 0.05, 0.02, 'lamp', 2.2, 0.83, o + 0.05, {parent: g, mat: {emissive: 1, ei: 0.8}, cast: false}); }
  }
  // ── переезд: дорога поперёк путей, шлагбаумы, машины ждут
  { const zN = PZ(XR) + 9, zF = PZ(XR) - 9.5;
    const road = (z0, z1) => { const P = [], I = []; const n = Math.ceil(Math.abs(z1 - z0)); for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n); P.push(XR - 0.35, S(XR - 0.35, z) + 0.1, z, XR + 0.35, S(XR + 0.35, z) + 0.1, z); }
      const up = z1 > z0; for (let i = 0; i < n; i++) { const a = i * 2; if (up) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
      const m = new THREE.Mesh(g, M('asphalt')); m.receiveShadow = true; scene.add(m); };
    road(zN - 0.8, 170); road(zF + 0.8, -160);
    for (const [z, s] of [[zN - 0.6, 1], [zF + 0.6, -1]]) { cyl(0.04, 0.05, 0.3, 'bar', XR + 0.5 * s, 0.15, z, {seg: 6});
      for (let i = 0; i < 4; i++) box(0.17, 0.035, 0.035, i % 2 ? 'barR' : 'bar', XR + 0.5 * s - s * (0.085 + i * 0.17), 0.27, z, {r: 0.005, cast: false}); }
    const CL = ['carA', 'carC', 'carB', 'carA'];
    [[zN + 0.4, 1], [zN + 1.2, 1], [zN + 2.0, 1], [zF - 0.5, -1]].forEach(([z, s], i) => { const g = new THREE.Group(); g.position.set(XR + 0.17 * s, S(XR, z) + 0.1, z); g.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(g);
      box(0.44, 0.12, 0.19, CL[i], 0, 0.1, 0, {parent: g, r: 0.03}); box(0.24, 0.09, 0.17, 'glassD', -0.03, 0.2, 0, {parent: g, r: 0.03}); });
  }
  // ── столовые горы справа сзади
  { const r = rnd(41); for (let i = 0; i < 8; i++) { const x = 120 + i * 50 + r() * 20, z = -175 - r() * 90, R = 14 + r() * 16, H = 18 + r() * 26;
    cyl(R * 0.82, R, H, 'mesa', x, H / 2 - 1, z, {seg: 7, rot: [0, r() * 3, 0], cast: false}); cyl(R * 0.84, R * 0.84, 3, 'mesaT', x, H + 0.4, z, {seg: 7, rot: [0, r() * 3, 0], cast: false}); } }

  // ── деревья (инстансы): ели в Альпах, плоские акации в саванне; кусты
  { const r = rnd(9); const busy = (x, z) => Math.abs(dC(x, z)) < 11 || (Math.abs(x - XR) < 2.5) || (Math.abs(x - XH) < 26 && dC(x, z) > 0 && dC(x, z) < 22);
    const dmy = new THREE.Object3D();
    const mk = (geo, role, n) => { const m = new THREE.InstancedMesh(geo, M(role), n); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; };
    const crownA = blob(0.42, 3, 0.2, 1.5, 1.5, 0.42, 1.5), crownF = new THREE.ConeGeometry(0.2, 0.75, 7), trunk = new THREE.CylinderGeometry(0.035, 0.05, 0.5, 6);
    const NA = 1500, NF = 700, NB = 2600;
    const mA = mk(crownA, 'leaf', NA), mA2 = mk(crownA, 'leaf2', NA), mT = mk(trunk, 'trunk', NA), mF = mk(crownF, 'leafDark', NF), mB = mk(blob(0.16, 8, 0.25, 1.5, 1.3, 0.6, 1.2), 'leaf', NB);
    let a = 0, a2 = 0, f = 0, b = 0; const hide = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < 40000 && (a + a2 < NA || f < NF); i++) {
      const x = lerp(-500, 500, r()), z = PZ(x) + lerp(-170, 170, r()); if (busy(x, z)) continue; const y = S(x, z); if (y > 26) continue;
      const dens = vnoise(x * 0.03, 4, z * 0.03); if (r() > sm((dens - 0.25) / 0.25)) continue; const s_ = 0.9 + r() * 0.9;
      if (x < -170 + 60 * r()) { if (f >= NF) continue; dmy.position.set(x, y + 0.35 * s_, z); dmy.rotation.set(0, r() * 6, 0); dmy.scale.setScalar(s_); dmy.updateMatrix(); mF.setMatrixAt(f++, dmy.matrix); continue; }
      if (a + a2 >= NA) continue;
      dmy.position.set(x, y + 0.25 * s_, z); dmy.rotation.set(0, 0, 0.06); dmy.scale.setScalar(s_); dmy.updateMatrix(); mT.setMatrixAt(a + a2, dmy.matrix);
      dmy.position.set(x, y + 0.56 * s_, z); dmy.rotation.set(0, r() * 6, 0); dmy.updateMatrix(); if (r() < 0.5) mA.setMatrixAt(a++, dmy.matrix); else mA2.setMatrixAt(a2++, dmy.matrix);
    }
    for (let i = a; i < NA; i++) mA.setMatrixAt(i, hide); for (let i = a2; i < NA; i++) mA2.setMatrixAt(i, hide); for (let i = a + a2; i < NA; i++) mT.setMatrixAt(i, hide); for (let i = f; i < NF; i++) mF.setMatrixAt(i, hide);
    for (let i = 0; i < 30000 && b < NB; i++) { const x = lerp(-420, 480, r()), z = lerp(-160, 180, r()); if (busy(x, z)) continue; const y = S(x, z); if (y > 20) continue;
      dmy.position.set(x, y + 0.03, z); dmy.rotation.set(0, r() * 6, 0); dmy.scale.setScalar(0.6 + r() * 0.9); dmy.updateMatrix(); mB.setMatrixAt(b++, dmy.matrix); }
    for (let i = b; i < NB; i++) mB.setMatrixAt(i, hide);
  }
  const clouds = [cloud(sky, -160, 100, -285, 6.0, 61), cloud(sky, -40, 115, -300, 6.5, 62), cloud(sky, 90, 105, -285, 5.5, 63), cloud(sky, 210, 118, -255, 6.5, 64), cloud(sky, -260, 110, -225, 5, 65)];

  const animate = (q) => {
    const t = q.t ?? 0;
    if (sun) { const d = sun.position.clone().normalize(); sun.target.position.copy(SC); sun.position.copy(SC).addScaledVector(d, 500); sun.target.updateMatrixWorld(); }
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    for (let r = 1; r <= 5; r++) place(r, Math.min(1, Math.max(0, q['n' + r] ?? 0)), q['g' + r] ?? 0);
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
