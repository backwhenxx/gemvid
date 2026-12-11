// @ts-nocheck
// Мир «Топ-5 самых длинных лестниц» (12.12, каркас skaly): пять мест в ряд вдоль x, лестницы смотрят на зрителя (+z).
// Слева направо: 1 Низен (пирамида, фуникулёр + 11 674 ступени), 2 Тайшань (извилистая лестница, ворота, Южные небесные
// ворота на вершине), 3 Флёрли (склон над фьордом, труба ГЭС и деревянная лестница), 4 Хайку (острый хребет, металлическая
// лестница, радиостанция; разбирают секциями), 5 Чанд Баори (колодец-перевёрнутая пирамида, 13 ярусов, лестницы «Λ»).
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise, house} from '../kit';

export const NEAR = 0.5;
const NX = -120, TX = -60, FX = 0, HX = 60, BX = 120;
const NH = 50, NR = 46, NTOP = 47; // Низен: высота, полуоснова, срез вершины
const BS = 12, BW = 0.8, BL = 13, BHS = 0.5; // Баори: полуширина, ширина яруса, ярусов, высота яруса

const niesen = (x, z) => Math.min(NTOP, NH * (1 - Math.pow(Math.pow(Math.abs(x - NX), 5) + Math.pow(Math.abs(z), 5), 0.2) / NR));
const tai = (x, z) => { const dx = x - TX; return 40 * Math.exp(-Math.pow(Math.hypot(dx, z * 1.15) / 26, 2)) + 9 * Math.exp(-Math.pow(Math.hypot(dx + 16, z + 10) / 11, 2)) + 7 * Math.exp(-Math.pow(Math.hypot(dx - 15, z + 6) / 10, 2)); };
const florli = (x, z) => (30 + 2.5 * vnoise(x * 0.25, 5, z * 0.25)) * sm((12 - z) / 30) * (1 - sm((Math.abs(x - FX) - 24) / 8));
const haikuC = (z) => 30 * sm((24 - z) / 52);
const haiku = (x, z) => { const hc = haikuC(z); return hc * Math.max(0, 1 - Math.abs(x - HX) / (3 + hc * 0.38)); };
export function G(x, z) {
  let y = 0.15 * vnoise(x * 0.2, 0, z * 0.2);
  y += 7 * sm((-z - 60) / 30) + 14 * sm((-z - 100) / 50) + 3 * vnoise(x * 0.06, 2, z * 0.06) * sm((-z - 60) / 20);
  y = Math.max(y, niesen(x, z), tai(x, z) + 0.8 * vnoise(x * 0.3, 4, z * 0.3) * sm(tai(x, z) / 6), florli(x, z), haiku(x, z));
  // фьорд Флёрли
  if (z > 15) { const k = (1 - sm((Math.abs(x - FX) - 18) / 4)) * sm((z - 15) / 2.5); y = lerp(y, -2.2, k); }
  // колодец Чанд Баори
  if (Math.max(Math.abs(x - BX), Math.abs(z)) < BS - 0.5) y = -7.6;
  return y;
}

const ST = {}; // пути лестниц [x,z] снизу вверх
ST.n = [[NX + 0.1, 44.5], [NX + 0.1, 3.4]];
ST.t = [[TX + 4, 37], [TX - 3, 29], [TX + 4, 21], [TX - 3, 13.5], [TX + 2, 7], [TX, 2.2]];
ST.f = [[FX + 1.3, 13.2], [FX + 1.3, -18.5]];
ST.h = [[HX, 21], [HX, -27]];

export const T = {
  nStairs: [NX - 0.2, niesen(NX, 22) + 0.3, 22], nTop: [NX, NTOP + 3, 0], nCar: [NX - 1.9, niesen(NX, 30) + 1.2, 30], nBase: [NX - 1, 1.5, 47],
  tStairs: [TX - 3, tai(TX - 3, 13.5) + 0.4, 13.5], tGate: [TX, 43.5, -0.5], tPail: [TX + 4, tai(TX + 4, 21) + 2.5, 21],
  fStairs: [FX + 1.3, florli(FX, -2) + 0.4, -2], fPipe: [FX - 1.4, florli(FX, 4) + 1.2, 4], fPlant: [FX - 1.4, 3, 14.2], fFjord: [FX, 0, 30],
  hStairs: [HX, haikuC(4) + 0.4, 4], hRadio: [HX, 33.5, -31], hRidge: [HX, haikuC(-10) + 0.3, -10],
  bPit: [BX, -3, 2], bPal: [BX, 1.5, -10], bWater: [BX, -6, 0],
};
export const CAMS = {
  ov: {pos: [215, 115, 200], look: [-60, 12, -15], fov: 40},
  ov2: {pos: [190, 95, 170], look: [-15, 8, -12], fov: 40},
  b5: {pos: [BX + 4, 30, 44], look: [BX, -3, -2], fov: 42},
  b5b: {pos: [BX + 3, 16, 24], look: [BX, -5, -3], fov: 42},
  h4: {pos: [HX + 26, 17, 58], look: [HX, 14, -3], fov: 40},
  h4b: {pos: [HX + 9, 33, 14], look: [HX, 25, -18], fov: 40},
  f3: {pos: [FX + 22, 13, 66], look: [FX, 12, -2], fov: 40},
  f3b: {pos: [FX + 13, 8, 34], look: [FX, 15, -4], fov: 40},
  t2: {pos: [TX + 20, 24, 84], look: [TX, 19, 5], fov: 40},
  t2b: {pos: [TX + 12, 46, 18], look: [TX, 40, -1], fov: 40},
  n1: {pos: [NX + 22, 26, 112], look: [NX, 25, 8], fov: 40},
  n1b: {pos: [NX + 14, 30, 58], look: [NX - 1, 24, 22], fov: 40},
  n1c: {pos: [NX + 10, 56, 16], look: [NX, 47, -1], fov: 40},
  t2m: {pos: [-80.395, 32, 66.769], look: [TX, 18, 4], fov: 40},
  cover: {pos: [NX + 34, 30, 96], look: [NX + 4, 26, 6], fov: 40},
};
export const ORBITS = {
  hook: {c: [NX, 24, 8], r: [95, 68], h: [16, 8], a: [-50, 18], fov: 40},
  mid: {c: [TX, 18, 4], r: [84, 66], h: [20, 14], a: [32, -18], fov: 40},
  fin: {c: [NX, 24, 8], r: [68, 95], h: [8, 16], a: [18, -50], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 230; scene.fog.far = 640; }
  const Kt = makeKit(scene, {snow: '#f4f6f8', rockB: '#9b958d', red: '#c8372d', redDark: '#9e2a24', tile: '#5f6b6a', sandst: '#cfa96f', sandst2: '#bf9a62', sandLight: '#e5c48e', archDark: '#5a3f2e', stepN: '#ece6d8', stepT: '#c9c1b2', stepF: '#9c6a42', stepH: '#7d8792', boat: '#f7f4ee', boatBlue: '#3f6fa8', flagRed: '#d52b1e', mast: '#c9ccd0'});
  const {add, box, cyl, blob, cloud, tree, fir, M} = Kt;
  const VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -185; c.right = 185; c.top = 120; c.bottom = -120; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const base = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 20, -6);
  scene.onBeforeRender = (r_, s_, cam) => {
    if (cam && cam.isPerspectiveCamera) { sky.position.set(cam.position.x, 0, cam.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(base).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 350); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();
  const mesh = (P, Cc, I, mt = VF) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); if (I) g.setIndex(I);
    const ng = I ? g.toNonIndexed() : g; ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, mt); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };

  // ── земля
  {
    const xs = []; for (let x = -340; x <= 340 + 1e-6; x += Math.abs(x) < 160 ? 1 : 6) xs.push(x);
    const zs = []; for (let z = 210; z >= -140 - 1e-6; z -= z < 70 && z > -70 ? 1 : 3) zs.push(z);
    const P = [], Cc = [], I = [];
    const gcol = (x, z, y) => {
      const gx = G(x + 0.5, z) - G(x - 0.5, z), gz = G(x, z + 0.5) - G(x, z - 0.5), sl = Math.hypot(gx, gz);
      if (x > 92) { if (Math.max(Math.abs(x - BX), Math.abs(z)) < BS + 2.5) return '#b89a6c'; return z < -60 ? '#c7b07e' : '#dcbd86'; }
      if (z > 15 && Math.abs(x - FX) < 22 && y < 0.3) return '#7f8a74';
      if (z < -60) return y > 14 ? '#8fa77e' : '#86a868';
      if (x > 34) return sl > 1.6 ? '#3f7f48' : '#4f9a52';
      let c = x < -84 ? (y > 38 ? '#9a9890' : '#86ad5e') : x < -30 ? (y > 26 ? '#a29c8e' : '#7d9a6a') : '#7a9a62';
      if (sl > 1.25 && x > -30) c = '#8c929a';
      return c;
    };
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      col.set(gcol(x, z, y)); if (x < 92 && y > 0.3) col.lerp(col2.set('#a9c06c'), 0.28 * sm(vnoise(x * 0.09, 7, z * 0.09) * 1.6 - 0.4)); const s = 1 + (hash3(i, j, 5) - 0.5) * 0.07; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I); m.castShadow = false;
  }
  // дальние горы
  {
    const nx = 110, nz = 16, P = [], I = [], Cc = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = lerp(-470, 470, i / nx), z = lerp(-138, -370, j / nz), u = j / nz;
      const y = 18 + 70 * sm(u * 1.4) * (0.55 + 0.45 * Math.sin(x * 0.017 + 2.5)) + 14 * vnoise(x * 0.03, 3, z * 0.03);
      P.push(x, y, z); col.set(y > 70 ? '#eef1f4' : '#9fb0c4'); Cc.push(col.r, col.g, col.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, b, c, b, d, c); }
    const m = mesh(P, Cc, I); m.castShadow = false; m.receiveShadow = false;
  }

  // ── лестница: ступени-брусья по пути, снизу вверх (InstancedMesh, count = сколько видно)
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = new THREE.Vector3(), ss = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const stairs = (path, step, w, role, yOff = 0.2) => {
    const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'catmullrom', 0.35);
    const L = curve.getLength(), n = Math.floor(L / step), ms = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, p = curve.getPointAt(u), t = curve.getTangentAt(u);
      const y = G(p.x, p.z), y2 = G(p.x + t.x * step, p.z + t.z * step), rise = Math.abs(y2 - y), h = 0.5 + rise * 1.6;
      qq.setFromAxisAngle(up, Math.atan2(t.x, t.z)); vv.set(p.x, y + yOff - h / 2, p.z); ss.set(w, h, step * 1.03);
      ms.push(new THREE.Matrix4().compose(vv, qq, ss));
    }
    const im = new THREE.InstancedMesh(BOX, M(role), n); ms.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = true; im.receiveShadow = true; scene.add(im); im.userData.ms = ms; return im;
  };
  const sN = stairs(ST.n, 0.42, 1.6, 'stepN'), sT = stairs(ST.t, 0.42, 1.5, 'stepT'), sF = stairs(ST.f, 0.38, 1.0, 'stepF'), sH = stairs(ST.h, 0.4, 0.9, 'stepH', 0.25);

  // ── 1 Низен: полотно фуникулёра, вагон, станции, флаг
  const ang = Math.atan(NH / NR), zA = 45, zB = 3.6, zc = (zA + zB) / 2, Lt = (zA - zB) / Math.cos(ang);
  const track = box(1.5, 0.3, Lt, 'concrete', NX - 1.9, NH * (1 - zc / NR) + 0.06, zc, {r: 0.05}); track.rotation.x = ang;
  const car = new THREE.Group(); scene.add(car);
  box(1.25, 1.25, 2.6, 'red', 0, 0.85, 0, {parent: car, r: 0.12}); box(1.37, 0.42, 2.0, 'glassDark', 0, 1.05, 0, {parent: car, r: 0.06}); box(0.9, 0.12, 2.3, 'white', 0, 1.53, 0, {parent: car, r: 0.04});
  const st = new THREE.Group(); st.position.set(NX - 1.5, 0, 48.5); scene.add(st);
  box(6, 3, 4.5, 'wall', 0, 1.5, 0, {parent: st}); box(6.6, 0.5, 5.1, 'roof', 0, 3.2, 0, {parent: st, r: 0.08}); box(1.4, 1.9, 0.2, 'door', 0, 0.95, 2.3, {parent: st});
  const kulm = new THREE.Group(); kulm.position.set(NX + 1.2, NTOP - 0.05, -1.2); scene.add(kulm);
  box(4.2, 2.4, 3.0, 'wall', 0, 1.2, 0, {parent: kulm}); box(4.7, 0.45, 3.5, 'roof', 0, 2.6, 0, {parent: kulm, r: 0.08});
  for (let i = 0; i < 4; i++) box(0.55, 0.6, 0.12, 'glass', -1.4 + i * 0.95, 1.4, 1.53, {parent: kulm, mat: {emissive: 1, ei: 0.25, win: true}});
  cyl(0.09, 0.09, 4, 'mast', -1.1, 4.4, -0.6, {parent: kulm, seg: 6});
  const fl = box(1.3, 1.3, 0.08, 'flagRed', -0.42, 5.7, -0.6, {parent: kulm, r: 0.02});
  box(0.82, 0.24, 0.1, 'white', -0.42, 5.7, -0.6 + 0.05, {parent: kulm, r: 0.01}); box(0.24, 0.82, 0.1, 'white', -0.42, 5.7, -0.6 + 0.05, {parent: kulm, r: 0.01});
  for (let i = 0; i < 9; i++) { const r = rnd(300 + i), x = NX - 22 + r() * 44, z = 50 + r() * 30; const g = new THREE.Group(); g.position.set(x, G(x, z) - 0.05, z); g.scale.setScalar(0.55); g.rotation.y = (r() - 0.5) * 0.5; scene.add(g); house(Kt, 0, -2, 2, {parent: g}); }
  for (let i = 0; i < 70; i++) { const r = rnd(400 + i), x = NX - 50 + r() * 100, z = 44 + r() * 60; if (Math.abs(x - NX + 1.5) < 6 && z < 60) continue; fir(x, G(x, z) - 0.05, z, 0.5 + r() * 0.3); }
  { const r = rnd(4507); for (let i = 0; i < 160; i++) { const x = NX - 46 + r() * 92, z = 4 + r() * 44; if (Math.abs(x - NX + 1) < 4.5 || niesen(x, z) > 30) continue; fir(x, G(x, z) - 0.05, z, 0.45 + r() * 0.25); } }

  for (let i = 0; i < 26; i++) { const r = rnd(480 + i), x = NX - 30 + r() * 60, z = 6 + r() * 34, y = niesen(x, z); if (Math.abs(x - NX + 0.8) < 4 || y < 12 || y > 44 || Math.abs(z) < Math.abs(x - NX)) continue; add(blob(0.8 + r() * 1.4, 480 + i, 0.3, 1.3, 1.3, 0.45, 1), 'rockB', x, y + 0.1, z); }
  // ── 2 Тайшань: ворота-пайлоу на лестнице, Южные небесные ворота, сосны
  const pailou = (x, z, s = 1) => {
    const g = new THREE.Group(); g.position.set(x, G(x, z) - 0.1, z); g.scale.setScalar(s); scene.add(g);
    for (const sx of [-1.15, 1.15]) cyl(0.16, 0.18, 3.0, 'red', sx, 1.5, 0, {parent: g, seg: 8});
    box(3.0, 0.32, 0.36, 'red', 0, 2.75, 0, {parent: g}); box(3.9, 0.3, 0.95, 'tile', 0, 3.2, 0, {parent: g, r: 0.08}); box(2.6, 0.26, 0.7, 'tile', 0, 3.48, 0, {parent: g, r: 0.08});
    return g;
  };
  const gates = [pailou(TX + 4, 36.2), pailou(TX + 2.6, 22.6, 0.9), pailou(TX - 1.6, 12.6, 0.85)];
  const sg = new THREE.Group(); sg.position.set(TX, tai(TX, -1.5) - 0.4, -1.8); scene.add(sg);
  box(6, 3.2, 3.4, 'red', 0, 1.6, 0, {parent: sg}); box(1.5, 2.1, 0.2, 'archDark', 0, 1.05, 1.66, {parent: sg, r: 0.3});
  box(7.2, 0.4, 4.4, 'tile', 0, 3.4, 0, {parent: sg, r: 0.1}); box(4.2, 1.2, 2.6, 'red', 0, 4.2, 0, {parent: sg}); box(5.2, 0.38, 3.4, 'tile', 0, 4.95, 0, {parent: sg, r: 0.1});
  for (let i = 0; i < 80; i++) { const r = rnd(500 + i), x = TX - 34 + r() * 68, z = -12 + r() * 50, y = G(x, z); if (y < 2 || x > -24 || x < -96) continue; let near = false; for (const [px, pz] of ST.t) if (Math.hypot(x - px, z - pz) < 4.5) near = true; if (near) continue; fir(x, y - 0.05, z, 0.45 + r() * 0.25); }
  const sea = []; for (let i = 0; i < 7; i++) { const r = rnd(560 + i); sea.push(add(blob(3 + r() * 2, 560 + i, 0.15, 1.2, 1.6, 0.5, 1.1), 'cloud', TX - 28 + i * 9 + r() * 3, 15 + r() * 4, -14 - r() * 6, {cast: false, recv: false})); }

  // ── 3 Флёрли: труба ГЭС вдоль склона, станция у фьорда, домики, лодка
  const pp = []; for (let z = 13.5; z >= -19; z -= 1.5) pp.push([FX - 1.4, florli(FX - 1.4, z) + 0.95, z]);
  const pipe = Kt.pipe(pp, 0.55, 'metal', {bend: 0.6}); const pipeN = pipe.geometry.index ? pipe.geometry.index.count : pipe.geometry.attributes.position.count;
  for (let i = 1; i < pp.length; i += 2) box(0.5, 0.9, 0.5, 'concrete', pp[i][0], pp[i][1] - 0.75, pp[i][2]);
  const pl = new THREE.Group(); pl.position.set(FX - 2, 0, 14.6); scene.add(pl);
  box(6, 3.6, 3.2, 'white', 0, 1.8, 0, {parent: pl}); box(6.6, 0.45, 3.8, 'roof', 0, 3.8, 0, {parent: pl, r: 0.08});
  for (let i = 0; i < 3; i++) box(0.8, 1.4, 0.12, 'glass', -1.8 + i * 1.8, 2.0, 1.64, {parent: pl, mat: {emissive: 1, ei: 0.2, win: true}});
  for (const [x, z, ry] of [[FX + 9, 13.6, 0.2], [FX + 14, 13.2, -0.15], [FX - 10, 13.8, 0.1]]) { const g = new THREE.Group(); g.position.set(x, G(x, z) - 0.05, z); g.scale.setScalar(0.5); g.rotation.y = ry; scene.add(g); house(Kt, 0, -2, 2, {parent: g, wall: x > 0 ? 'red' : 'wall'}); }
  for (let i = 0; i < 40; i++) { const r = rnd(600 + i), x = FX - 26 + r() * 52, z = -24 + r() * 34, y = G(x, z); if (Math.abs(x - FX) < 4.5 || y < 1) continue; if (r() < 0.6) fir(x, y - 0.05, z, 0.4 + r() * 0.2); else tree(x, y - 0.05, z, 1.0, 0.7, 640 + i); }
  const boat = new THREE.Group(); scene.add(boat);
  box(2.4, 0.4, 0.75, 'boat', 0, 0.12, 0, {parent: boat, r: 0.1}); box(1.0, 0.36, 0.55, 'boatBlue', -0.3, 0.5, 0, {parent: boat, r: 0.06});
  const wM = M('water', {water: 1, opacity: 0.9, smooth: true});
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(44, 190), wM); w.geometry.rotateX(-Math.PI / 2); w.position.set(FX, 0, 110); w.renderOrder = 5; scene.add(w); }

  // ── 4 Хайку: радиостанция на вершине, мачты, пальмы внизу
  const rs = new THREE.Group(); rs.position.set(HX, haikuC(-31) - 0.3, -31.5); scene.add(rs);
  box(5, 2.2, 3.2, 'concrete', 0, 1.1, 0, {parent: rs}); for (let i = 0; i < 3; i++) box(0.7, 0.7, 0.12, 'glassDark', -1.4 + i * 1.4, 1.3, 1.62, {parent: rs});
  const masts = [[-3, -2], [3.5, -1.5], [0.5, -5]].map(([x, z], i) => cyl(0.16, 0.24, 9 + i * 1.5, 'mast', x, (9 + i * 1.5) / 2, z, {parent: rs, seg: 6}));
  for (let i = 0; i < 30; i++) { const r = rnd(700 + i), x = HX - 22 + r() * 44, z = 22 + r() * 22; if (Math.abs(x - HX) < 3 && z < 26) continue; tree(x, G(x, z) - 0.05, z, 1.6 + r() * 0.6, 0.6, 720 + i); }
  for (let i = 0; i < 40; i++) { const r = rnd(760 + i), x = HX - 26 + r() * 52, z = -30 + r() * 50, y = G(x, z); if (Math.abs(x - HX) < 3.5 || y < 2) continue; tree(x, y - 0.05, z, 0.9, 0.75, 780 + i); }

  // ── 5 Чанд Баори: 13 ярусов-колец, лестницы «Λ», павильон, вода на дне
  const ringH = 8.2;
  for (let k = 0; k < BL; k++) {
    const a = k === 0 ? BS + 2 : BS - k * BW, b = BS - (k + 1) * BW, top = 0.35 - k * BHS, cy = top - ringH / 2, w = a - b, role = k % 2 ? 'sandst2' : 'sandst';
    box(2 * a, ringH, w, role, BX, cy, (a + b) / 2, {r: 0.02}); box(2 * a, ringH, w, role, BX, cy, -(a + b) / 2, {r: 0.02});
    box(w, ringH, 2 * b, role, BX + (a + b) / 2, cy, 0, {r: 0.02}); box(w, ringH, 2 * b, role, BX - (a + b) / 2, cy, 0, {r: 0.02});
  }
  const flights = [];
  for (let k = 1; k < BL; k++) {
    const bK = BS - k * BW, top = 0.35 - k * BHS; // ступени стоят на ярусе k у стенки яруса k−1
    for (const side of [0, 1, 2]) {
      const n = Math.max(1, Math.floor((2 * bK - 1.6) / 2.6));
      for (let c = 0; c < n; c++) {
        const along = -((n - 1) * 2.6) / 2 + c * 2.6;
        for (let j = 0; j < 6; j++) {
          const hj = j < 3 ? (j + 1) / 3 : (6 - j) / 3, s = along - 1.0 + j * 0.4, h = hj * BHS;
          const dx = side === 0 ? bK - 0.2 : side === 1 ? -(bK - 0.2) : s, dz = side === 2 ? bK - 0.2 : s;
          flights.push([BX + dx, top + h / 2, dz, side === 2 ? 0.4 : 0.4, h, k]);
        }
      }
    }
  }
  const fim = new THREE.InstancedMesh(BOX, M('sandLight'), flights.length);
  flights.forEach(([x, y, z, w, h], i) => { const sideZ = Math.abs(z) > Math.abs(x - BX) + 0.01; fim.setMatrixAt(i, mtx.compose(vv.set(x, y, z), qq.identity(), sideZ ? ss.set(0.4, h, 0.4) : ss.set(0.4, h, 0.4))); });
  fim.castShadow = true; fim.receiveShadow = true; scene.add(fim);
  // павильон на северной стороне
  const pal = new THREE.Group(); pal.position.set(BX, 0, -(BS - 2.6)); scene.add(pal);
  box(2 * (BS - 1), 11.2, 4.4, 'sandst', 0, -2.2, -1.8, {parent: pal, r: 0.03});
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) box(1.0, 1.5, 0.2, 'archDark', -8.4 + c * 2.8, -5.6 + r * 2.4, 0.5, {parent: pal, r: 0.25});
  for (const x of [-6, 0, 6]) { box(2.4, 0.3, 2.4, 'sandst2', x, 3.55, -1.8, {parent: pal}); add(new THREE.ConeGeometry(1.25, 1.3, 8), 'sandLight', x, 4.35, -1.8, {parent: pal}); for (const [sx, sz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) cyl(0.12, 0.12, 0.9, 'sandst2', x + sx, 3.0, -1.8 + sz, {parent: pal, seg: 6}); }
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(2 * (BS - BL * BW) + 0.3, 2 * (BS - BL * BW) + 0.3), M('water', {water: 1, opacity: 0.85, smooth: true})); bw.geometry.rotateX(-Math.PI / 2); bw.position.set(BX, -6.2, 0); bw.renderOrder = 5; scene.add(bw);
  { const r = rnd(9001); for (let i = 0; i < 18; i++) { const a = r() * Math.PI * 2, d = 18 + r() * 22, x = BX + Math.cos(a) * d, z = Math.sin(a) * d * 0.9 + 4; tree(x, G(x, z) - 0.05, z, 1.1, 0.9, 920 + i); } }
  for (let i = 0; i < 6; i++) { const r = rnd(960 + i), x = BX - 24 + i * 9 + r() * 2, z = 26 + r() * 8; box(3.2, 2.0, 2.6, 'sandLight', x, 1.0, z); box(3.4, 0.2, 2.8, 'sandst2', x, 2.1, z); }

  const clouds = [cloud(sky, -160, 100, -285, 6.0, 61), cloud(sky, -40, 115, -300, 6.5, 62), cloud(sky, 90, 105, -285, 5.5, 63), cloud(sky, 210, 118, -255, 6.5, 64), cloud(sky, -260, 110, -225, 5, 65)];
  const cM = new THREE.MeshBasicMaterial({color: '#f6f1e8', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));

  // q: t — сек; s1..s4 0..1 — лестница растёт снизу вверх; s5 0..1 — «Λ» по ярусам сверху вниз; car 0..1 — вагон вверх;
  // gt 0..1 — ворота Тайшаня по очереди; pp 0..1 — труба Флёрли сверху вниз; boat 0..1; hk 0..1 — Хайку разбирают сверху секциями;
  // ant 0..1 — мачты радиостанции; w5 0..1 — вода в колодце поднимается
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    sea.forEach((m, i) => { m.userData.x0 ??= m.position.x; m.position.x = m.userData.x0 + Math.sin(t * 0.15 + i) * 1.5; });
    for (const [im, k] of [[sN, q.s1 ?? 1], [sT, q.s2 ?? 0], [sF, q.s3 ?? 0]]) { im.count = Math.round(im.userData.ms.length * sm(k) ); im.visible = im.count > 0; }
    { const ms = sH.userData.ms, n = ms.length, vis = Math.round(n * sm(q.s4 ?? 0)), hk = q.hk ?? 0, SEC = 12, nsec = Math.ceil(n / SEC), gone = Math.floor(hk * nsec + 1e-6);
      for (let i = 0; i < n; i++) { const sec = Math.floor((n - 1 - i) / SEC); sH.setMatrixAt(i, i < vis && sec >= gone ? ms[i] : zero); }
      sH.instanceMatrix.needsUpdate = true; sH.count = n; }
    { const k5 = q.s5 ?? 0; let c = 0; flights.forEach((f, i) => { if (f[5] <= Math.ceil(k5 * (BL - 1) - 1e-6)) c = i + 1; }); fim.count = c; fim.visible = c > 0; }
    const cp = sm(q.car ?? 0), cz = lerp(43, 5.5, cp); car.position.set(NX - 1.9, NH * (1 - cz / NR) + 0.21, cz); car.rotation.x = ang;
    gates.forEach((g, i) => { const s = sm((q.gt ?? 1) * 3 - i); g.visible = s > 0.01; g.scale.setScalar(Math.max(0.01, s) * (i ? (i === 1 ? 0.9 : 0.85) : 1)); });
    { const k = q.pp ?? 1; pipe.geometry.setDrawRange(0, Math.round(pipeN * sm(k) / 3) * 3); pipe.visible = k > 0.001; }
    const bp = q.boat ?? 0.3; boat.position.set(FX + lerp(-9, 9, bp), 0.02, 34);
    masts.forEach((m, i) => { const s = sm((q.ant ?? 1) * 3 - i); m.visible = s > 0.01; m.scale.y = Math.max(0.01, s); m.position.y = m.geometry.parameters.height * m.scale.y / 2; });
    bw.position.y = lerp(-6.9, -6.15, q.w5 ?? 1);
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
