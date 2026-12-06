// @ts-nocheck
// Мир «Топ-5 самых высоких отвесных скал» (06.12, по структуре kruche): пять массивов в ряд, стены смотрят на зрителя (+z).
// 1 ед. = 20 м. Слева направо: 1 Тор (Баффинова Земля, 1200 м, наклон 105°, торец-срез слева), 2 Тролльвеген (1100 м,
// верх нависает на 50 м), 3 Кьерагболтен (≈980 м, валун в расщелине над фьордом), 4 Эль-Капитан (≈900 м, палатки на стене),
// 5 Прекестулен (604 м, «кафедра» над фьордом). Перед стенами — тундра, долина Ромсдал, фьорд, Йосемити, фьорд.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const C = [
  {key: 'c1', xc: -96, H: 60, lean: 16, capL: true, rock: '#7b8292', rock2: '#99a0ad', top: '#f3f5f7', zone: 'tundra'},
  {key: 'c2', xc: -48, H: 55, lean: 2.5, rock: '#6e7282', rock2: '#868b99', top: '#7f9f5c', zone: 'valley', spires: true},
  {key: 'c3', xc: 0, H: 49, lean: 0, rock: '#8e939b', rock2: '#a4a8ae', top: '#87a463', zone: 'fjord', cleft: true},
  {key: 'c4', xc: 48, H: 45, lean: -0.5, rock: '#c6c9cf', rock2: '#acb0b8', top: '#9aa877', zone: 'yosemite'},
  {key: 'c5', xc: 96, H: 30.2, lean: 0, rock: '#8a909a', rock2: '#a2a8b2', top: '#86a85e', zone: 'fjord', tap: 6},
];
const HW = 17;
const by = Object.fromEntries(C.map((c) => [c.key, c]));
const [C1, C2, C3, C4, C5] = C;
const PX1 = C1.xc - HW + 1.6; // отвес Тора — у самого торца
const PX2 = C2.xc + 3;
export const T = {
  top1: [PX1, C1.H + 0.5, C1.lean - 0.5], top2: [C2.xc, C2.H + 1, C2.lean - 1], top3: [C3.xc + 6, C3.H + 0.5, -1], top4: [C4.xc, C4.H + 1, -1], top5: [C5.xc, C5.H + 1, -1],
  mid1: [PX1, C1.H * 0.5, C1.lean * 0.5], mid2: [C2.xc - 6, C2.H * 0.5, 0.6], mid3: [C3.xc + 7, C3.H * 0.5, 0.6], mid4: [C4.xc - 6, C4.H * 0.5, 0.6], mid5: [C5.xc - 6, C5.H * 0.5, 0.6],
  foot1: [PX1, 0.3, C1.lean * 0.5], foot2: [PX2, 0.3, C2.lean * 0.5 + 0.5],
  pulpit: [C5.xc, C5.H + 1, 2.4], ledge: [C4.xc + 2, 25, 0.9], boulder: [C3.xc, C3.H - 0.75, -0.9], spire: [C2.xc - 5, C2.H + 4, -2],
  boat: [C5.xc, 0.6, 18], stone1: [PX1, 30, C1.lean + 0.4],
};
const front = (c, dx = 8) => ({pos: [c.xc + dx, c.H * 0.45, c.H * 1.75 + 12], look: [c.xc, c.H * 0.5, 0], fov: 40});
export const CAMS = {
  c1: front(C1, 14), c2: front(C2), c3: front(C3, 6), c4: front(C4), c5: front(C5, -6),
  hook: {pos: [C1.xc - HW - 92, 26, 52], look: [C1.xc - HW, 31, 6], fov: 40},
  hook0: {pos: [C1.xc - HW - 70, 14, 40], look: [C1.xc - HW, 40, 6], fov: 40},
  c5b: {pos: [C5.xc + 12, C5.H + 5, 20], look: [C5.xc, C5.H - 2, 0], fov: 40},
  c4b: {pos: [C4.xc + 9, 27, 21], look: [C4.xc + 1, 25, 0], fov: 40},
  c3b: {pos: [C3.xc + 4, C3.H - 5, 10], look: [C3.xc, C3.H - 1.5, -1], fov: 40},
  c3c: {pos: [C3.xc + 3, 20, 24], look: [C3.xc, C3.H - 6, -1], fov: 40},
  c2b: {pos: [C2.xc + 34, 22, 52], look: [C2.xc, 30, 1], fov: 40},
  c1b: {pos: [C1.xc - HW - 104, 34, 60], look: [C1.xc - HW, 30, 6], fov: 40},
  ovL: {pos: [-235, 78, 185], look: [-20, 22, -12], fov: 40},
  c4m: {pos: [C4.xc + 10, 26, 46], look: [C4.xc + 1, 24, 0], fov: 40},
  ov: {pos: [175, 70, 165], look: [-15, 22, -10], fov: 40},
  fin: {pos: [-215, 62, 150], look: [-40, 28, -8], fov: 40},
  cover: {pos: [-200, 56, 140], look: [-50, 30, -8], fov: 40},
};

// земля
const zoneOf = (x) => (x < -72 ? 'tundra' : x < -24 ? 'valley' : x < 24 ? 'fjord' : x < 72 ? 'yosemite' : 'fjord');
const fj = (x) => Math.max(1 - sm((Math.abs(x) - 20) / 3), 1 - sm((76 - x) / 3));
const RIV = {valley: 26, tundra: 30};
export function G(x, z) {
  const k = fj(x);
  let y = 0.15 * vnoise(x * 0.2, 0, z * 0.2) * (1 - k) - 1.5 * k;
  const zn = zoneOf(x);
  if (RIV[zn] && k < 0.01) y -= 0.7 * (1 - sm((Math.abs(z - RIV[zn]) - 1.2) / 0.8));
  y += 7 * sm((-z - 36) / 30) + 14 * sm((-z - 70) / 50) + 3 * vnoise(x * 0.06, 2, z * 0.06) * sm((-z - 36) / 20);
  y += 4.5 * sm((z - 125) / 20);
  return y;
}

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 210; scene.fog.far = 620; }
  const Kt = makeKit(scene, {snow: '#f4f6f8', boat: '#f7f4ee', boatBlue: '#3f6fa8', tent: '#e8762e', rockB: '#9b958d', triY: '#ffd23a', hillFar: '#aab8cc', hillMid: '#93ab86', castleDark: '#77737a', rockP: '#8a909a'});
  const {add, box, cyl, blob, cloud, tree, fir} = Kt;
  const VC = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide}), VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -175; c.right = 175; c.top = 120; c.bottom = -120; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const base = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 22, -10);
  scene.onBeforeRender = (r_, s_, cam) => {
    if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(base).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 350); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();
  const mesh = (P, Cc, I, mt = VC) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (I) g.setIndex(I);
    const ng = I ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, mt); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };

  // ── земля: мелкая сетка в середине, крупная по краям
  {
    const xs = []; for (let x = -320; x <= 320 + 1e-6; x += Math.abs(x) < 140 ? 1 : 6) xs.push(x);
    const zs = []; for (let z = 210; z >= -130 - 1e-6; z -= z < 60 && z > -60 ? 1 : 3) zs.push(z);
    const P = [], Cc = [], I = [];
    const gcol = (x, z, y) => {
      const zn = zoneOf(x), k = fj(x);
      if (z < -6) return y > 9 ? '#8fa77e' : '#86a868';
      if (k > 0.5) return '#7a8a6a';
      if (RIV[zn] && Math.abs(z - RIV[zn]) < 2.2) return '#8f8a7c';
      if (zn === 'tundra') return '#a9a98e';
      if (zn === 'valley') return Math.abs(z - 12) < 1 ? '#77777c' : '#7fb062';
      if (zn === 'yosemite') return '#a6bd6c';
      return '#8eac66';
    };
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      col.set(gcol(x + 0.5, z - 0.5, y)); const s = 1 + (hash3(i, j, 5) - 0.5) * 0.07; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = false;
  }
  // дальние горы
  {
    const nx = 110, nz = 16, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(-460, 460, i / nx), z = lerp(-128, -360, j / nz), u = j / nz;
      const y = 18 + 70 * sm(u * 1.4) * (0.55 + 0.45 * Math.sin(x * 0.017 + 2.5)) + 14 * vnoise(x * 0.03, 3, z * 0.03);
      P.push(x, y, z); col.set(y > 70 ? '#eef1f4' : '#9fb0c4'); Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I, VF); m.castShadow = false; m.receiveShadow = false;
  }

  // ── массив: сетка «столбцы по x × точки профиля (z,y)»
  const prof = (c, h, x, i, jit = true) => {
    const L = c.lean * Math.max(0, h) / c.H, pts = [[0.4, -2.2]];
    for (let k = 0; k <= 12; k++) {
      const y = (k / 12) * h, jj = jit && k > 0 && k < 12 ? (hash3(i, k, c.H) - 0.5) * 0.4 : 0;
      pts.push([L * (y / Math.max(h, 1e-3)) + jj, y]);
    }
    const tn = jit ? (hash3(i, 3, 9) - 0.5) * 0.4 : 0;
    pts.push([L - 1.2, h + 0.35], [L - 4, h + 0.7 + tn], [L - 9, h + 0.5], [-15, h * 0.86], [-23, h * 0.58], [-31, h * 0.28], [-40, -2.5]);
    return pts;
  };
  const NWALL = 14; // индекс последней точки стены
  const colH = (c, x) => {
    const eL = c.capL ? 99 : x - (c.xc - HW), eR = c.xc + HW - x;
    const e = Math.min(eL, eR);
    return (c.H + 2.2) * sm(e / (c.tap ?? 13)) * (1 + 0.015 * Math.sin(x * 0.7)) - 2.2;
  };
  const massif = (c, x0, x1, capL, capR) => {
    const xs = []; for (let x = x0; x <= x1 + 1e-6; x += 1) xs.push(x); if (xs[xs.length - 1] < x1 - 1e-6) xs.push(x1);
    const P = [], Cc = [], I = []; let NP = 0;
    xs.forEach((x, i) => {
      const end = i === 0 || i === xs.length - 1, h = colH(c, x), pts = prof(c, h, x, i + Math.round(x * 3), !end);
      NP = pts.length; const st = 0.96 + 0.08 * vnoise(x * 0.25, 1, c.H);
      pts.forEach(([z, y], j) => {
        P.push(x, y, z);
        if (j <= NWALL) { col.set(c.rock); col2.set(c.rock2); col.lerp(col2, sm(y / c.H)); col.multiplyScalar(st * (1 + (hash3(i, j, 2) - 0.5) * 0.025)); if (j <= 1) col.lerp(col2.set('#6c665e'), 0.4); }
        else if (j <= NWALL + 3) col.set(c.top);
        else { col.set(c.top); col2.set(c.rock); col.lerp(col2, 0.35); }
        Cc.push(col.r, col.g, col.b);
      });
    });
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, b = a + 1, cc = a + NP, d = cc + 1; I.push(a, cc, b, b, cc, d); }
    mesh(P, Cc, I);
    // торцы-срезы: горизонтальные полосы с пластами
    const cap = (x, sgn) => {
      const pts = prof(c, colH(c, x), x, 0, false), Pp = [], Cp = [];
      const span = (y) => { let lo = 1e9, hi = -1e9; for (let k = 0; k < pts.length; k++) { const [za, ya] = pts[k], [zb, yb] = pts[(k + 1) % pts.length]; if ((y - ya) * (y - yb) <= 0 && ya !== yb) { const z = za + (zb - za) * (y - ya) / (yb - ya); lo = Math.min(lo, z); hi = Math.max(hi, z); } } return [lo, hi]; };
      const top = Math.max(...pts.map((p) => p[1]));
      const band = ['#828794', '#9ca1ac', '#747a88', '#a9acb5', '#8d929d', '#6a6f7e'];
      for (let y = -2.2; y < top - 1e-3; y += 0.5) {
        const y2 = Math.min(top - 0.001, y + 0.5), [a0, a1] = span(y + 1e-4), [b0, b1] = span(y2 - 1e-4); if (a0 > a1 || b0 > b1) continue;
        const bi = Math.floor((y + 3 + 1.2 * Math.sin(y * 0.3)) / 4.5) % band.length; col.set(y2 > top - 0.9 ? c.top : band[bi]);
        const xo = x + sgn * 0.02;
        for (const [zz, yy] of (sgn < 0 ? [[a0, y], [a1, y], [b1, y2], [a0, y], [b1, y2], [b0, y2]] : [[a0, y], [b1, y2], [a1, y], [a0, y], [b0, y2], [b1, y2]])) { Pp.push(xo, yy, zz); Cp.push(col.r, col.g, col.b); }
      }
      const m = mesh(Pp, Cp); m.castShadow = false;
    };
    if (capL) cap(x0, -1); if (capR) cap(x1, 1);
  };
  const CG = 0.65;
  for (const c of C) {
    if (c.cleft) { massif(c, c.xc - HW, c.xc - CG, false, true); massif(c, c.xc + CG, c.xc + HW, true, false); }
    else massif(c, c.xc - HW, c.xc + HW, !!c.capL, false);
  }
  const wallZ = (c, y) => c.lean * y / c.H;

  // ── детали
  // 5 Прекестулен: «кафедра» и трещина, паром на фьорде
  box(5, 3.2, 4.2, 'rockP', C5.xc, C5.H - 1.0, 0.9, {r: 0.15});
  box(4.4, 0.08, 0.2, 'woodDark', C5.xc, C5.H + 0.64, -1.25, {r: 0.03});
  const boat = new THREE.Group(); scene.add(boat);
  box(2.0, 0.36, 0.62, 'boat', 0, 0.12, 0, {parent: boat, r: 0.1}); box(0.9, 0.3, 0.46, 'boatBlue', -0.2, 0.45, 0, {parent: boat, r: 0.06}); box(0.25, 0.32, 0.14, 'woodDark', -0.25, 0.75, 0, {parent: boat, r: 0.03});
  // 4 Эль-Капитан: сосны в долине, палатки на стене
  for (let i = 0; i < 46; i++) { const r = rnd(800 + i), x = C4.xc - 23 + r() * 46, z = 5 + r() * 42; if (Math.abs(z - 22) < 4 && r() < 0.7) continue; fir(x, G(x, z) - 0.05, z, 0.42 + r() * 0.25); }
  const ledges = [[C4.xc - 5, 14], [C4.xc + 2, 25], [C4.xc + 7, 34]].map(([x, y]) => {
    const g = new THREE.Group(); g.position.set(x, y, Math.max(0, wallZ(C4, y)) + 0.62); scene.add(g);
    box(0.62, 0.1, 0.4, 'metal', 0, 0, 0, {parent: g, r: 0.03}); box(0.62, 0.34, 0.4, 'tent', 0, 0.2, 0, {parent: g, r: 0.08});
    cyl(0.025, 0.025, 1.6, 'woodDark', 0, 1.15, -0.2, {parent: g, seg: 4}); return g;
  });
  // 3 Кьерагболтен: валун в расщелине, скалы-берега фьорда
  const boulder = add(blob(0.74, 33, 0.16, 1.3, 0.92, 0.85, 1.0), 'rockB', C3.xc, C3.H - 0.78, -0.9);
  // 2 Тролльвеген: шпили на гребне, деревья, дорога, река
  for (const [dx, h, r] of [[-9, 5, 1.6], [-5, 6.5, 1.9], [-1, 4.5, 1.5], [4, 5.5, 1.7], [8, 3.8, 1.4]]) add(new THREE.ConeGeometry(r, h, 6, 1), 'castleDark', C2.xc + dx, colH(C2, C2.xc + dx) + h / 2 - 0.4, C2.lean - 3.2, {rot: [0, dx, 0]});
  for (let i = 0; i < 40; i++) { const r = rnd(900 + i), x = C2.xc - 22 + r() * 44, z = 4 + r() * 40; if (Math.abs(z - 12) < 2.2 || Math.abs(z - RIV.valley) < 3) continue; if (r() < 0.5) fir(x, G(x, z) - 0.05, z, 0.45 + r() * 0.2); else tree(x, G(x, z) - 0.05, z, 1.1, 0.75, 950 + i); }
  // 1 Тор: тундра, валуны, снежные пятна
  for (let i = 0; i < 22; i++) { const r = rnd(700 + i), x = C1.xc - 24 + r() * 48, z = 3 + r() * 45; if (Math.abs(z - RIV.tundra) < 3) continue; add(blob(0.4 + r() * 0.7, 700 + i, 0.25, 1.4, 1, 0.6, 1), r() < 0.3 ? 'snow' : 'rockB', x, G(x, z) + 0.1, z); }
  // реки и фьорды
  const wM = Kt.M('water', {water: 1, opacity: 0.9, smooth: true});
  for (const [x0, x1] of [[-23, 23], [73, 150]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 152), wM); w.geometry.rotateX(-Math.PI / 2); w.position.set((x0 + x1) / 2, 0, 64); w.renderOrder = 5; scene.add(w); }
  for (const [zn, x0, x1] of [['valley', -71, -25], ['tundra', -150, -73]]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 2.6), wM); w.geometry.rotateX(-Math.PI / 2); w.position.set((x0 + x1) / 2, -0.28, RIV[zn]); w.renderOrder = 5; scene.add(w); }

  // ── жёлтые отвесы (пунктир сверху вниз) и падающие камни
  const yM = new THREE.MeshBasicMaterial({color: '#ffd23a'});
  const plumb = (x, z, H) => { const D = []; for (let y = H; y > 0.3; y -= 1.6) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.9, 0.32), yM); m.position.set(x, y - 0.45, z); m.renderOrder = 8; scene.add(m); D.push(m); } return D; };
  const pl1 = plumb(PX1, C1.lean + 0.45, C1.H), pl2 = plumb(PX2, C2.lean + 0.45, C2.H);
  const bar1 = box(1, 0.12, 0.5, 'triY', PX1, G(PX1, C1.lean / 2) + 0.35, C1.lean / 2, {mat: {emissive: 1, ei: 0.4}});
  const stone1 = add(blob(0.9, 71, 0.25), 'rockB', 0, 0, 0), stone3 = add(blob(0.28, 72, 0.25), 'rockB', 0, 0, 0);
  const dust = []; for (let i = 0; i < 6; i++) dust.push(add(blob(0.6, 80 + i, 0.2), 'smoke', 0, 0, 0, {cast: false, recv: false}));

  const clouds = [cloud(sky, -150, 100, -280, 6.0, 61), cloud(sky, -30, 115, -300, 6.5, 62), cloud(sky, 90, 105, -285, 5.5, 63), cloud(sky, 200, 118, -250, 6.5, 64), cloud(sky, -250, 110, -220, 5, 65)];

  const cM = new THREE.MeshBasicMaterial({color: '#f6f1e8', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));
  // q: t — секунды; boat 0..1 — паром идёт по фьорду; led 0..1 — палатки по одной; pl1/pl2 0..1 — отвес растёт вниз;
  // f1 0..1 — камень падает с края Тора (у земли — пыль); f3 0..1 — камешек из-под валуна летит в фьорд
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    const bp = q.boat ?? 0.3; boat.position.set(lerp(C5.xc - 16, C5.xc + 16, bp), 0.02, 17); boat.rotation.y = 0;
    ledges.forEach((g, i) => { const s = sm((q.led ?? 1) * 3 - i); g.visible = s > 0.01; g.scale.setScalar(Math.max(0.01, s)); });
    for (const [D, k] of [[pl1, q.pl1 ?? 0], [pl2, q.pl2 ?? 0]]) D.forEach((m, i) => { m.visible = k * D.length > i + 0.2; });
    const b1 = sm(q.bar1 ?? 0); bar1.visible = b1 > 0.01; bar1.scale.z = Math.max(0.01, b1 * C1.lean * 2); bar1.position.z = b1 * C1.lean / 2 + 0.2;
    const f1 = q.f1 ?? 0, y1 = lerp(C1.H + 0.4, G(PX1, C1.lean + 0.4) + 0.4, Math.min(1, f1 * f1));
    stone1.visible = f1 > 0.001; stone1.position.set(PX1 + 0.6, y1, C1.lean + 1.0); stone1.rotation.set(f1 * 9, f1 * 5, 0);
    const dp = f1 >= 0.999 ? (q.dust ?? 0) : 0;
    dust.forEach((m, i) => { const a = i / 6 * Math.PI * 2; m.visible = dp > 0.01 && dp < 0.98; m.position.set(PX1 + 0.6 + Math.cos(a) * dp * 2.2, G(PX1, C1.lean) + 0.5 + dp * 0.8, C1.lean + 0.45 + Math.sin(a) * dp * 2.2); m.scale.setScalar(0.3 + dp * 1.1); });
    const f3 = q.f3 ?? 0; stone3.visible = f3 > 0.001 && f3 < 0.999; stone3.position.set(C3.xc + 0.1, lerp(C3.H - 1.6, 0.1, f3 * f3), -0.6); stone3.rotation.set(f3 * 8, f3 * 3, 0);
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
