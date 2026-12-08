// @ts-nocheck
// Мир «Топ-5 самых высоких дюн» (08.12, по структуре skaly): пять дюн в ряд, наветренный склон смотрит на зрителя (+z).
// 1 ед. = 20 м. Слева направо: 1 Кирбус (Аргентина, 1230 м, Анды сзади, левая половина отъезжает — внутри скала),
// 2 Серро-Бланко (Перу, 1176 м, линии Наска, следы доски), 3 Меданосо (Атакама, больше 500 м, купола обсерваторий),
// 4 Бадан-Джаран (Китай, до 480 м, озёра и храм, песок срывается с гребня), 5 Дюна 7 (Намибия, около 380 м, джип, акации).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const D = [
  {key: 'd1', xc: -110, hw: 44, H: 61.5, zc: -12, dF: 78, sand: '#d29a5e', zone: 'kirbus'},
  {key: 'd2', xc: -22, hw: 36, H: 58.8, zc: -12, dF: 74, sand: '#e2d2b6', zone: 'nazca'},
  {key: 'd3', xc: 38, hw: 20, H: 26, zc: -12, dF: 38, sand: '#dcc398', zone: 'atacama'},
  {key: 'd4', xc: 80, hw: 19, H: 24, zc: -12, dF: 34, sand: '#e3b45e', zone: 'badain'},
  {key: 'd5', xc: 120, hw: 17, H: 19, zc: -12, dF: 28, sand: '#d8723e', zone: 'namib'},
];
const [D1, D2, D3, D4, D5] = D;
const XCUT = D1.xc; // по этой линии Кирбус «разрезан»
// гребень и профиль дюны: наветренный склон к +z (вогнутый), подветренный (crest → −z) круче
const crestZ = (c, x) => c.zc + 0.12 * c.hw * Math.sin((x - c.xc) / c.hw * 2.6 + c.H);
const dune = (c, x, z) => {
  const u = (x - c.xc) / c.hw; if (Math.abs(u) >= 1) return 0;
  const h = c.H * sm((1 - Math.abs(u)) * 1.7) * (0.93 + 0.07 * Math.cos(u * 6)), zc = crestZ(c, x), k = h / c.H;
  const dF = c.dF * (0.35 + 0.65 * k), dB = dF * 0.36;
  if (z >= zc) { const s = 1 - (z - zc) / dF; return s <= 0 ? 0 : h * Math.pow(s, 1.35); }
  const s = 1 - (zc - z) / dB; return s <= 0 ? 0 : h * Math.pow(s, 1.1);
};
// озёра Бадан-Джарана (между дюнами, перед гребнем)
const LAKES = [[D4.xc - 12, 22, 3.8], [D4.xc + 13, 24, 3.2], [D4.xc - 2, 34, 3.0], [D4.xc + 6, 44, 2.4]];
const base = (x, z) => {
  let y = 0.35 * vnoise(x * 0.12, 0, z * 0.12) + 0.25 * Math.sin(x * 0.55 + z * 0.2) * 0.5;
  for (const [lx, lz, r] of LAKES) { const d = Math.hypot(x - lx, (z - lz) * 1.3); y -= 1.0 * (1 - sm((d - r + 0.4) / 1.4)); }
  // дальние барханы и горы
  y += 8 * sm((-z - 50) / 30) * (0.6 + 0.4 * vnoise(x * 0.05, 1, z * 0.05)) + 12 * sm((-z - 90) / 40) + 3 * sm((z - 120) / 40);
  return y;
};
export function G(x, z) {
  let y = base(x, z);
  for (const c of D) { if (c === D1 && x < XCUT + 1 - 1e-6) continue; y = Math.max(y, base(x, z) + dune(c, x, z)); }
  return y;
}
const zoneCol = (x) => (x < -62 ? D1.sand : x < 16 ? D2.sand : x < 59 ? D3.sand : x < 100 ? D4.sand : D5.sand);

export const T = {
  top1: [D1.xc, D1.H + 0.8, D1.zc], top2: [D2.xc, D2.H + 0.8, D2.zc], top3: [D3.xc, D3.H + 0.8, D3.zc], top4: [D4.xc, D4.H + 0.8, D4.zc], top5: [D5.xc, D5.H + 0.8, D5.zc],
  r1: [D1.xc - D1.hw - 6, D1.H * 0.55, D1.zc + 4], r2: [D2.xc + D2.hw + 4, D2.H * 0.55, D2.zc + 4], r3: [D3.xc + D3.hw + 3, D3.H * 0.55, D3.zc + 4], r4: [D4.xc - D4.hw - 2, D4.H * 0.55, D4.zc + 4], r5: [D5.xc + D5.hw + 2, D5.H * 0.55, D5.zc + 4],
  jeep: [D5.xc - 4, 1, 26], tree5: [D5.xc + 12, 3, 24], lake: [LAKES[0][0], 0, LAKES[0][1]], temple: [D4.xc + 17, 2, 34], crest4: [D4.xc + 4, D4.H - 1, D4.zc],
  domes: [D3.xc, 9, -60], salt: [D3.xc - 8, 0.3, 30], nazca: [D2.xc + 6, 0.3, 66], board: [D2.xc + 10, 18, 36],
  eif: [D1.xc + 40, 40, 58], andes: [D1.xc - 30, 70, -200], rock: [XCUT - 0.5, 22, 8], sandL: [XCUT - 0.5, 40, 2],
};
export const CAMS = {
  hook: {pos: [-40, 60, 260], look: [-80, 36, -10], fov: 40},
  ov: {pos: [10, 80, 300], look: [10, 24, -10], fov: 40},
  c5: {pos: [150, 22, 85], look: [118, 10, -5], fov: 40},
  c5b: {pos: [104, 6, 56], look: [116, 5, 20], fov: 40},
  c4: {pos: [104, 26, 100], look: [78, 12, -5], fov: 40},
  c4b: {pos: [58, 14, 64], look: [72, 4, 22], fov: 40},
  c3: {pos: [58, 30, 110], look: [38, 14, -15], fov: 40},
  c3b: {pos: [20, 36, 60], look: [40, 16, -55], fov: 40},
  c2: {pos: [20, 52, 200], look: [-22, 30, -10], fov: 40},
  c2b: {pos: [5, 22, 135], look: [-18, 6, 70], fov: 40},
  c1: {pos: [-60, 56, 220], look: [-108, 34, -10], fov: 40},
  c1b: {pos: [-20, 50, 200], look: [-80, 38, 20], fov: 40},
  cut: {pos: [-210, 50, 120], look: [-112, 28, 0], fov: 40},
  fin: {pos: [-200, 70, 240], look: [-60, 30, -10], fov: 40},
  cover: {pos: [-30, 62, 250], look: [-70, 36, -10], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 230; scene.fog.far = 640; }
  const Kt = makeKit(scene, {jeep: '#e8dcc0', water: '#3f8fb0', temple: '#f1e6d2', roofR: '#b8463a', dome: '#f3f3f0', triY: '#ffd23a', rockB: '#8a7462', rockG: '#7d7670', eif: '#8a6446', reed: '#7f9a4c', snow: '#f4f6f8'});
  const {add, box, cyl, blob, cloud, tree} = Kt;
  const VC = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide}), VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -190; c.right = 190; c.top = 130; c.bottom = -130; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const b0 = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 20, 0);
  scene.onBeforeRender = (r_, s_, cam) => {
    if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(b0).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 350); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();
  const mesh = (P, Cc, I, mt = VC, parent = scene) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (I) g.setIndex(I);
    const ng = I ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, mt); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const sandCol = (x, z, y, sc) => {
    col.set(sc); const lift = 1 + 0.08 * sm(y / 40); col.multiplyScalar(lift);
    const wet = LAKES.some(([lx, lz, r]) => Math.hypot(x - lx, (z - lz) * 1.3) < r + 1.3); if (wet) col.lerp(col2.set('#9a8a5c'), 0.45);
    if (z < -50) col.lerp(col2.set('#c9a98a'), 0.3 * sm((-z - 50) / 60));
    return col;
  };

  // ── земля с дюнами: мелкая сетка в середине
  {
    const xs = []; for (let x = -330; x <= 330 + 1e-6; x += x > -170 && x < 170 ? 1 : 6) xs.push(x);
    const zs = []; for (let z = 220; z >= -140 - 1e-6; z -= z < 90 && z > -60 ? 1 : 3) zs.push(z);
    const P = [], Cc = [], I = [];
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      const zx = (x + 2) % 1; const s = 1 + (hash3(i, j, 5) - 0.5) * 0.05;
      sandCol(x, z, y, zoneCol(x + 0.5)); Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = true;
  }
  // дальние горы: Анды со снегом слева, бурые хребты справа
  {
    const nx = 120, nz = 16, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(-480, 480, i / nx), z = lerp(-132, -380, j / nz), u = j / nz, andes = 1 - sm((x + 20) / 80);
      const y = -6 + 26 * sm(u * 5) + (40 + 72 * andes) * sm(u * 1.4) * (0.55 + 0.45 * Math.sin(x * 0.019 + 1.5)) + 12 * vnoise(x * 0.03, 3, z * 0.03) * sm(u * 5);
      P.push(x, y, z); col.set(y > 82 ? '#eef1f4' : andes > 0.5 ? '#a99a90' : '#c4a585'); Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = false; m.receiveShadow = false;
  }

  // ── левая половина Кирбуса: отдельная сетка, отъезжает назад (cut)
  const half = new THREE.Group(); scene.add(half);
  {
    const x0 = D1.xc - D1.hw - 1, zs0 = D1.zc - 40, zs1 = D1.zc + D1.dF + 2;
    const xs = []; for (let x = x0; x <= XCUT + 1 + 1e-6; x += 1) xs.push(x);
    const zs = []; for (let z = zs1; z >= zs0 - 1e-6; z -= 1) zs.push(z);
    const P = [], Cc = [], I = [];
    xs.forEach((x, i) => zs.forEach((z, j) => { const d = dune(D1, x, z); P.push(x, base(x, z) + d - 0.35, z); sandCol(x, z, d, D1.sand); const s = 1 + (hash3(i, j, 7) - 0.5) * 0.05; Cc.push(col.r * s, col.g * s, col.b * s); }));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const a = i * zs.length + j, b = a + 1, c = a + zs.length, d = c + 1; I.push(a, c, b, b, c, d); }
    mesh(P, Cc, I, VC, half);
  }
  // срез Кирбуса: песчаная корка + скальное ядро полосами; sg = −1 — грань правой части (смотрит в −x), +1 — отъехавшей половины
  const capCut = (X, sg, parent) => {
    const zA = D1.zc - 40, zB = D1.zc + D1.dF + 2, P = [], Cc = [], Pr = [], Cr = [];
    const top = (z) => dune(D1, X, z) + base(X, z) - (sg > 0 ? 0.35 : 0);
    const core = (z) => Math.max(0, top(z) - 4.5 - 0.12 * top(z) - 1.5 * vnoise(z * 0.15, 4, 1));
    const quad = (A, Cl, z0, z1, ya0, yb0, ya1, yb1, xo) => { for (const [zz, yy] of [[z0, ya0], [z0, ya1], [z1, yb1], [z0, ya0], [z1, yb1], [z1, yb0]]) { A.push(xo, yy, zz); Cl.push(col.r, col.g, col.b); } };
    const band = ['#7d7069', '#8f8178', '#6d625d', '#9a8b80', '#83766e'];
    for (let z = zA; z < zB; z += 1) {
      col.set(D1.sand).multiplyScalar(0.9); quad(P, Cc, z, z + 1, -0.6, -0.6, top(z) - 0.05, top(z + 1) - 0.05, X + sg * 0.02);
      const c0 = core(z), c1 = core(z + 1); if (c0 < 0.3 && c1 < 0.3) continue;
      for (let y = -0.6; y < Math.max(c0, c1); y += 3) {
        const ya0 = Math.min(y + 3, c0), ya1 = Math.min(y + 3, c1); if (ya0 <= y && ya1 <= y) continue;
        col.set(band[Math.floor((y + 3 + 1.5 * Math.sin(z * 0.08)) / 3) % band.length]); quad(Pr, Cr, z, z + 1, y, y, Math.max(y, ya0), Math.max(y, ya1), X + sg * 0.12);
      }
    }
    const m1 = mesh(P, Cc, null, VC, parent), m2 = mesh(Pr, Cr, null, VC, parent); m1.castShadow = m2.castShadow = false;
  };
  capCut(XCUT, -1, scene); capCut(XCUT + 1, 1, half);
  // скальные выходы на склонах Кирбуса и Серро-Бланко (песок на горе)
  for (const [c, seed] of [[D1, 300], [D2, 400]]) for (let i = 0; i < 9; i++) {
    const r = rnd(seed + i), x = c.xc + (r() - 0.5) * c.hw * 1.7, z = c.zc + 8 + r() * c.dF * 0.6;
    if (c === D1 && x < XCUT + 2) continue;
    add(blob(1.6 + r() * 2.2, seed + i, 0.3, 1.3, 1.3, 0.7, 1.1), 'rockG', x, G(x, z) + 0.2, z, {rot: [0, r() * 3, 0]});
  }

  // ── 5 Дюна 7: джип, акации
  const jeep = new THREE.Group(); scene.add(jeep);
  { box(2.4, 0.7, 1.15, 'jeep', 0, 0.55, 0, {parent: jeep, r: 0.12}); box(1.3, 0.55, 1.05, 'glassDark', -0.25, 1.15, 0, {parent: jeep, r: 0.1}); box(1.25, 0.1, 1.1, 'jeep', -0.25, 1.46, 0, {parent: jeep, r: 0.04});
    for (const [dx, dz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) cyl(0.34, 0.34, 0.26, 'tyre', dx, 0.34, dz, {parent: jeep, rot: [Math.PI / 2, 0, 0], seg: 12}); }
  for (const [x, z, s] of [[D5.xc + 12, 24, 1.3], [D5.xc + 18, 30, 1.0], [D5.xc - 15, 30, 1.1], [D5.xc + 6, 36, 0.9], [D5.xc - 22, 22, 1.0]]) tree(x, G(x, z) - 0.05, z, 1.4 * s, 1.1 * s, 500 + x, {bare: true});
  for (let i = 0; i < 10; i++) { const r = rnd(560 + i), x = D5.xc - 20 + r() * 40, z = 32 + r() * 20; add(blob(0.5 + r() * 0.4, 560 + i, 0.3, 1.4, 1.3, 0.6, 1.2), 'reed', x, G(x, z), z); }
  // ── 4 Бадан-Джаран: озёра, тростник, храм
  const wM = Kt.M('water', {water: 1, opacity: 0.92, smooth: true});
  const lakes = LAKES.map(([x, z, r], i) => { const w = new THREE.Mesh(new THREE.CircleGeometry(r + 0.6, 28), wM); w.geometry.rotateX(-Math.PI / 2); w.scale.z = 1 / 1.3; w.position.set(x, -0.42, z); w.renderOrder = 5; scene.add(w); return w; });
  LAKES.forEach(([lx, lz, r], k) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + k, x = lx + Math.cos(a) * (r + 1.2), z = lz + Math.sin(a) * (r + 1.2) / 1.3; cyl(0.05, 0.12, 1.2, 'reed', x, G(x, z) + 0.5, z, {seg: 4}); } });
  {
    const [tx, , tz] = T.temple, ty = G(tx, tz) + 0.1;
    box(5, 1.6, 3.2, 'temple', tx, ty + 0.8, tz, {r: 0.05}); add(new THREE.ConeGeometry(4, 1.4, 4, 1), 'roofR', tx, ty + 2.3, tz, {rot: [0, Math.PI / 4, 0]});
    box(1.4, 3.2, 1.4, 'temple', tx + 3.6, ty + 1.6, tz + 0.4, {r: 0.05}); add(new THREE.ConeGeometry(1.3, 1, 4, 1), 'roofR', tx + 3.6, ty + 3.7, tz + 0.4, {rot: [0, Math.PI / 4, 0]});
  }
  // ── 3 Меданосо: соль, камни, купола обсерваторий на хребте сзади
  for (let i = 0; i < 12; i++) { const r = rnd(620 + i), x = D3.xc - 20 + r() * 40, z = 22 + r() * 26; add(blob(0.6 + r() * 0.6, 620 + i, 0.3, 1.3, 1.3, 0.6, 1.1), 'rockB', x, G(x, z), z); }
  const domes = [[D3.xc - 10, -64], [D3.xc + 2, -60], [D3.xc + 14, -66]].map(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, G(x, z) - 0.2, z); scene.add(g);
    cyl(2.2, 2.2, 3, 'dome', 0, 1.5, 0, {parent: g, seg: 14});
    const cap = add(new THREE.SphereGeometry(2.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'dome', 0, 3, 0, {parent: g});
    box(0.8, 1.6, 0.4, 'glassDark', 0, 3.9, 1.9, {parent: cap, r: 0.05}); cap.userData.i = i; g.userData.cap = cap; return g;
  });
  // ── 2 Серро-Бланко: линии Наска на равнине, след доски по склону
  const lM = new THREE.MeshStandardMaterial({color: '#f4ecdc', roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4});
  const NZ = [[[-44, 70], [-8, 92]], [[-40, 92], [6, 64]], [[-30, 60], [-30, 100]], [[-12, 58], [14, 100]], [[-46, 80], [10, 80]]];
  const nazca = NZ.map(([[x0, z0], [x1, z1]]) => {
    const L = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.9), lM); m.geometry.rotateX(-Math.PI / 2); m.geometry.translate(0.5, 0, 0);
    m.position.set(x0, Math.max(G(x0, z0), G(x1, z1)) + 0.12, z0); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.userData.L = L; m.receiveShadow = true; scene.add(m); return m;
  });
  const bPts = []; for (let k = 0; k <= 40; k++) { const u = k / 40, z = lerp(D2.zc + 4, D2.zc + D2.dF * 0.75, u), x = D2.xc + 10 + 5 * Math.sin(u * 14); bPts.push([x, z]); }
  const trail = []; for (let k = 0; k < bPts.length - 1; k++) {
    const [x0, z0] = bPts[k], [x1, z1] = bPts[k + 1], y0 = G(x0, z0), y1 = G(x1, z1), L = Math.hypot(x1 - x0, z1 - z0, y1 - y0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, L), lM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.12, (z0 + z1) / 2); m.lookAt(x1, y1 + 0.12, z1); scene.add(m); trail.push(m);
  }
  const board = box(0.5, 0.12, 1.6, 'roofR', 0, 0, 0, {r: 0.05});
  // ── 1 Кирбус: стопка из четырёх Эйфелевых башен (по 330 м = 16,5 ед.)
  const eifs = [];
  {
    const prof = [[5.2, 0], [3.6, 1.6], [2.6, 3.6], [1.6, 5.8], [0.95, 8.4], [0.55, 11.5], [0.3, 14.5], [0.08, 16.5]].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(prof, 4); geo.rotateY(Math.PI / 4);
    const [ex, , ez] = T.eif, ey = G(ex, ez);
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.position.set(ex, ey + i * 16.5, ez); scene.add(g);
      add(geo, 'eif', 0, 0, 0, {parent: g}); box(5.6, 0.4, 5.6, 'eif', 0, 3.6, 0, {parent: g, r: 0.05}); box(2.6, 0.35, 2.6, 'eif', 0, 8.4, 0, {parent: g, r: 0.05});
      eifs.push(g);
    }
  }

  // ── жёлтые линейки высоты: вертикаль у края дюны + пунктир от гребня
  const yM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const ruler = (c, side) => {
    const x = side < 0 ? c.xc - c.hw - 3 : c.xc + c.hw + 3, z = c.zc + 2, D_ = [];
    for (let y = c.H; y > 0.3; y -= Math.max(1.6, c.H / 22)) { const s = Math.max(0.32, c.H / 70); const m = new THREE.Mesh(new THREE.BoxGeometry(s, s * 2.6, s), yM); m.position.set(x, y - s * 1.3, z); m.renderOrder = 8; scene.add(m); D_.push(m); }
    const hs = []; for (let xx = c.xc; side < 0 ? xx > x : xx < x; xx += side * Math.max(1.6, c.H / 22)) { const s = Math.max(0.32, c.H / 70); const m = new THREE.Mesh(new THREE.BoxGeometry(s * 2.6, s, s), yM); m.position.set(xx, c.H + 0.4, z - 2); m.renderOrder = 8; scene.add(m); hs.push(m); }
    return [...hs, ...D_];
  };
  const rulers = [ruler(D1, -1), ruler(D2, 1), ruler(D3, 1), ruler(D4, -1), ruler(D5, 1)];
  // песок срывается с гребня (поющий песок)
  const SM = Kt.M('smoke');
  const plume = []; for (let i = 0; i < 8; i++) plume.push(add(blob(0.7, 90 + i, 0.25), 'smoke', 0, 0, 0, {cast: false, recv: false, material: new THREE.MeshStandardMaterial({color: '#f0d9a6', roughness: 1, transparent: true, opacity: 0.55, flatShading: true})}));

  const clouds = [cloud(sky, -170, 110, -300, 6.0, 61), cloud(sky, -40, 125, -320, 6.5, 62), cloud(sky, 90, 112, -300, 5.5, 63), cloud(sky, 220, 122, -270, 6.5, 64)];
  const cM = new THREE.MeshBasicMaterial({color: '#f6f1e8', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));

  // q: t — секунды; jeep 0..1 — едет вдоль подножия Дюны 7; r1..r5 0..1 — линейка растёт сверху вниз; lake 0..1 — озёра наполняются;
  // wind 0..1 — песок с гребня Бадан-Джарана; dome 0..1 — купола поворачиваются; nazca 0..1 — линии прочерчиваются;
  // board 0..1 — доска едет по склону Серро-Бланко со следом; eif 0..1 — башни ставятся одна на другую; cut 0..1 — половина Кирбуса уезжает назад
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    const jp = q.jeep ?? 0.3, jx = lerp(D5.xc - 22, D5.xc + 14, jp), jz = 27; jeep.position.set(jx, G(jx, jz) + 0.02, jz);
    rulers.forEach((R, k) => { const v = q['r' + (k + 1)] ?? 0; R.forEach((m, i) => { m.visible = v * R.length > i + 0.2; }); });
    const lk = q.lake ?? 1; lakes.forEach((w, i) => { const s = sm(lk * 4 - i * 0.8); w.visible = s > 0.01; w.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s) / 1.3); });
    const wd = q.wind ?? 0;
    plume.forEach((m, i) => { const u = ((t * 0.35 + i / plume.length) % 1 + 1) % 1, x = D4.xc - 9 + (i % 4) * 6; m.visible = wd > 0.02 && u < 0.96; m.position.set(x + u * 3, dune(D4, x, crestZ(D4, x)) - 0.4 + u * 2.5, crestZ(D4, x) - 1 - u * 9); m.scale.setScalar((0.6 + u * 1.6) * wd); m.material.opacity = 0.55 * (1 - u); });
    const dm = q.dome ?? 0; domes.forEach((g, i) => { g.userData.cap.rotation.y = 0.6 + dm * (1.5 + i * 0.4); });
    const nz = q.nazca ?? 0; nazca.forEach((m, i) => { const s = sm(nz * NZ.length * 0.6 - i * 0.6 + 0.4); m.visible = s > 0.01; m.scale.x = Math.max(0.01, s * m.userData.L); });
    const bd = q.board ?? 0, nb = Math.floor(bd * (bPts.length - 1));
    trail.forEach((m, i) => { m.visible = i < nb; });
    board.visible = bd > 0.01 && bd < 0.995;
    if (board.visible) { const k = Math.min(bPts.length - 2, nb), [x0, z0] = bPts[k], [x1, z1] = bPts[k + 1], f = bd * (bPts.length - 1) - k, x = lerp(x0, x1, f), z = lerp(z0, z1, f); board.position.set(x, G(x, z) + 0.2, z); board.lookAt(x1, G(x1, z1) + 0.2, z1); }
    const ef = q.eif ?? 0; eifs.forEach((g, i) => { const s = sm(ef * 4 - i); g.visible = s > 0.01; g.scale.set(1, Math.max(0.01, s), 1); });
    const ct = sm(q.cut ?? 0); half.position.set(0, -2 * ct, -110 * ct);
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
