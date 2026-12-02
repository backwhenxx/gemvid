// @ts-nocheck
// Мир «Топ-5 самых высоких маяков» (02.12): побережье в ряд (1 ед. = 4 м), море спереди (+z), маяки на берегу слева направо 5 → 1.
// Мулантоу 72, Лесной мол 73 (решётка + передний створный огонь), Гаттевиль 75 (спираль 365 ступеней), Генуя 76 на скале (огонь 117 м),
// Иль-Вьерж 82,5 + старый маяк 33 м. Вдали — башня Джидды 131 м (спор). Лучи вращаются по глобальному времени, к камере гаснут.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const K = 1 / 4, Z = -3;
export function S(x, z) { return 0.35 + 0.05 * Math.sin(x * 0.4 + z * 0.3) + 1.6 * sm((-z - 8) / 16) + 0.8 * sm((-z - 20) / 20) * vnoise(x * 0.08, 0, z * 0.08); }
const SHORE = (z) => 0.35 - 2.8 * sm(z / 7); // пляж под воду
const ROCK2 = 8.6; // верх скалы Генуи (36 м)
export const TW = [
  {key: 'b5', x: -36, base: S(-36, Z), h: 72 * K},
  {key: 'b4', x: -18, base: S(-18, Z), h: 73 * K},
  {key: 'b3', x: 0, base: S(0, Z), h: 75 * K},
  {key: 'b2', x: 18, base: ROCK2 + 0.5, h: 76 * K},
  {key: 'b1', x: 36, base: S(36, Z), h: 82.5 * K},
];
const JX = 50, JZ = -24, JH = 131 * K;
const top = (t) => [t.x, t.base + t.h - 1.0, Z];
export const T = {b5: top(TW[0]), b4: top(TW[1]), b3: top(TW[2]), b2: top(TW[3]), b1: top(TW[4]),
  palms: [-31.5, 3.2, 0.6], front: [-18, 4.6, 9], stairs: [0, 9, Z + 1.5], rock: [17, 5, 1], fire117: [11.5, 117 * K - 0.6, 6],
  old: [41.5, 8.6, Z], jd: [JX, JH - 3, JZ], uncle: [18, ROCK2 + 6, Z + 1.7]};
const cam = (x, y, d) => ({pos: [x + 5, y + 1.5, d], look: [x, y, Z], fov: 40});
export const CAMS = {
  hook: {pos: [24, 24, 27], look: [18, 22.5, Z], fov: 40},
  hook2: {pos: [27, 17, 50], look: [17, 15, Z], fov: 40},
  b5: cam(-36, 10, 38), b4: cam(-18, 10, 40), b3: cam(0, 10.5, 39), b2: cam(18, 14.5, 50), b1: cam(36, 11.5, 42),
  jd: {pos: [36, 17, 46], look: [45, 17, -14], fov: 40},
  wide: {pos: [58, 19, 34], look: [0, 10, -8], fov: 40},
  cover: {pos: [52, 17, 30], look: [4, 11, -8], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {seabed: '#6f8f96', sand: '#ecd9a8', grass: '#9cbf6a', granite: '#9a9a9e', graniteD: '#6f7179', lant: '#e4cfa6', lantD: '#b89b72',
    rw: '#f4efe6', red: '#d0453a', lampG: '#ffd77a', dome: '#3b3f48', yellowL: '#f2c23a', crane: '#d98f2c', hull: '#34507a', hull2: '#b8473c', palmLeaf: '#4f9a58',
    jdW: '#ecebe6', roofT: '#b85a3e', cliff: '#8f8a84', hillMid: '#93b79a', hillFar: '#b9c9d8'});
  const {add, box, cyl, blob, tree, cloud, M} = Kc; const skyG = sky;
  // ── земля: сетка суши, пляж под воду, дно, вода
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  grid('grass', -80, 80, -70, 0, S, 1.2);
  grid('sand', -80, 80, 0, 8, (x, z) => SHORE(z) + 0.05 * Math.sin(x * 0.4), 1);
  { const g = new THREE.PlaneGeometry(700, 700, 60, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, -4 + 0.8 * vnoise(p.getX(i) * 0.05, 1, p.getZ(i) * 0.05)); g.computeVertexNormals(); add(g, 'seabed', 0, 0, 120, {cast: false}); }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), M('water', {water: 1, opacity: 0.86, smooth: true})); m.geometry.rotateX(-Math.PI / 2); m.position.z = 200; m.renderOrder = 5; scene.add(m); }
  grid('hillMid', -120, 120, -130, -70, (x, z) => S(x, -70) + 7 * sm((-z - 70) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -200, 200, -260, -130, (x, z) => 6 + 18 * sm((-z - 130) / 90) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);

  // ── маяк-цилиндр: ствол, полосы, галерея, фонарь (светится), купол
  const lanterns = {};
  const round = (t, r0, r1, role, seg, bands = []) => {
    const sh = t.h - 2.4, y0 = t.base;
    cyl(r1, r0, sh, role, t.x, y0 + sh / 2, Z, {seg});
    for (const [a, b, rl] of bands) { const ra = lerp(r0, r1, a / sh), rb = lerp(r0, r1, b / sh); cyl(rb + 0.06, ra + 0.06, b - a, rl, t.x, y0 + (a + b) / 2, Z, {seg}); }
    cyl(r1 + 0.55, r1 + 0.45, 0.3, 'dome', t.x, y0 + sh + 0.15, Z, {seg: 16});
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cyl(0.04, 0.04, 0.6, 'dome', t.x + Math.cos(a) * (r1 + 0.42), y0 + sh + 0.6, Z + Math.sin(a) * (r1 + 0.42), {seg: 4, cast: false}); }
    cyl(r1 + 0.47, r1 + 0.47, 0.06, 'dome', t.x, y0 + sh + 0.9, Z, {seg: 16, cast: false});
    return lantern(t, y0 + sh + 0.3, Math.max(0.55, r1 * 0.7));
  };
  const lantern = (t, y, r) => {
    cyl(r + 0.05, r + 0.05, 0.25, 'dome', t.x, y + 0.12, Z, {seg: 12});
    add(new THREE.CylinderGeometry(r, r, 1.1, 12), 'lampG', t.x, y + 0.8, Z, {mat: {emissive: true, win: true, ei: 0.7}});
    add(new THREE.ConeGeometry(r + 0.15, 0.8, 12), 'dome', t.x, y + 1.75, Z); cyl(0.04, 0.04, 0.5, 'dome', t.x, y + 2.35, Z, {seg: 4});
    const g = mkBeam(t.x, y + 0.8, Z); lanterns[t.key] = g; return g;
  };
  // луч: два открытых конуса из фонаря, вращаются; к камере (+z) гаснут
  const beams = [];
  function mkBeam(x, y, z, len = 26, rr = 2.4) {
    const g = new THREE.Group(); g.position.set(x, y, z); skyG.add(g); g.userData.ms = []; // в sky: без карандашного контура
    for (const s of [0, Math.PI]) { const geo = new THREE.ConeGeometry(rr, len, 14, 1, true); geo.translate(0, -len / 2, 0); geo.rotateZ(Math.PI / 2);
      const m = new THREE.MeshBasicMaterial({color: '#fff1bf', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide});
      const me = new THREE.Mesh(geo, m); me.rotation.y = s; me.renderOrder = 9; g.add(me); g.userData.ms.push([m, s]); }
    beams.push(g); return g;
  }

  // 5. Мулантоу: белый восьмигранный, красные полосы, пальмы и пляж
  { const t = TW[0]; round(t, 1.5, 0.85, 'rw', 8, [[3, 4.2, 'red'], [9, 10.2, 'red']]); box(4.4, 0.5, 4.4, 'concrete', t.x, t.base + 0.05, Z, {r: 0.05});
    box(14, 0.2, 9, 'sand', t.x + 1, S(t.x, Z) + 0.02, Z - 1, {r: 0.05, cast: false});
    const r = rnd(5); for (let i = 0; i < 9; i++) { const x = t.x - 6 + r() * 13, z = lerp(-7, 1.5, r()); if (Math.abs(x - t.x) < 2.6 && Math.abs(z - Z) < 2.6) continue; palm(x, Math.max(S(x, Math.min(z, 0)), SHORE(Math.max(z, 0))) - 0.05, z, 3 + r() * 1.6, r() * 6); } }
  function palm(x, y, z, h, a) {
    const lean = 0.5, dx = Math.cos(a) * lean, dz = Math.sin(a) * lean * 0.5;
    Kc.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.13, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const b = i / 7 * Math.PI * 2 + a; const lf = box(2.0, 0.06, 0.5, 'palmLeaf', x + dx + Math.cos(b) * 0.9, y + h - 0.25, z + dz + Math.sin(b) * 0.9, {r: 0.02});
      lf.rotation.set(0, -b, -0.45); }
  }
  // 4. Лесной мол: красно-белая решётка, площадка, фонарь; бетонный мол в море и передний низкий створный огонь
  { const t = TW[1], H = t.h - 2.4, y0 = t.base, w0 = 1.7, w1 = 0.6, legs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (const [sx, sz] of legs) Kc.tube([[t.x + sx * w0, y0, Z + sz * w0], [t.x + sx * w1, y0 + H, Z + sz * w1]], 0.12, 'red', {n: 2, rs: 6, tension: 0});
    const W = (y) => lerp(w0, w1, (y - y0) / H);
    for (let k = 0; k < 7; k++) { const ya = y0 + k * H / 7, yb = y0 + (k + 1) * H / 7, wa = W(ya), wb = W(yb);
      for (let f = 0; f < 4; f++) { const [ax, az] = legs[f], [bx, bz] = legs[(f + 1) % 4];
        const p = (w, y, u) => [t.x + lerp(ax, bx, u) * w, y, Z + lerp(az, bz, u) * w];
        Kc.tube([p(wa, ya, 0), p(wb, yb, 1)], 0.06, k % 2 ? 'rw' : 'red', {n: 2, rs: 4, tension: 0});
        Kc.tube([p(wb, yb, 0), p(wb, yb, 1)], 0.06, 'rw', {n: 2, rs: 4, tension: 0}); } }
    cyl(0.25, 0.25, H, 'rw', t.x, y0 + H / 2, Z, {seg: 8}); // шахта лестницы
    box(2.2, 0.25, 2.2, 'dome', t.x, y0 + H + 0.1, Z, {r: 0.03});
    lantern(t, y0 + H + 0.25, 0.55);
    box(5, 0.5, 18, 'concrete', t.x, 0.1, 6, {r: 0.05}); box(5.2, 0.12, 18.2, 'stone', t.x, 0.4, 6, {r: 0.03, cast: false});
    const f = {key: 'f4', x: t.x, base: 0.46, h: 4.4}; // передний огонь
    { const fz = 9; cyl(0.35, 0.45, 3, 'red', t.x, 0.46 + 1.5, fz, {seg: 8}); cyl(0.36, 0.36, 0.6, 'rw', t.x, 0.46 + 1.8, fz, {seg: 8});
      cyl(0.55, 0.55, 0.15, 'dome', t.x, 3.5, fz, {seg: 10}); add(new THREE.CylinderGeometry(0.35, 0.35, 0.6, 10), 'lampG', t.x, 3.9, fz, {mat: {emissive: true, win: true, ei: 0.7}}); add(new THREE.ConeGeometry(0.45, 0.45, 10), 'dome', t.x, 4.4, fz); }
    // портовые краны за молом
    for (const [x, z, a] of [[-24, -14, 0.6], [-12, -16, -0.4], [-7, -13, 0.2]]) { const y = S(x, z); box(0.7, 7, 0.7, 'crane', x, y + 3.5, z, {r: 0.04}); const arm = box(7, 0.45, 0.45, 'crane', x + 2.5, y + 7.2, z, {r: 0.03}); arm.rotation.y = a; box(1.4, 1.1, 1.2, 'crane', x, y + 7.6, z, {r: 0.05}); }
  }
  // створная линия: пунктир от верхнего огня через нижний в море
  const fwD = []; { const a = new THREE.Vector3(-18, TW[1].base + TW[1].h - 1.6, Z), b = new THREE.Vector3(-18, 3.9, 9), d = b.clone().sub(a); const L = d.length() * 2.2, n = 26;
    for (let i = 0; i < n; i++) { const m = box(0.18, 0.18, L / n * 0.55, 'yellowL', 0, 0, 0, {cast: false, r: 0.02}); const u = (i + 0.5) / n; m.position.copy(a).addScaledVector(d, u * 2.2); m.lookAt(a.clone().addScaledVector(d, 3)); m.renderOrder = 6; fwD.push(m); } }
  // 3. Гаттевиль: серый гранит, рядом старый семафор, поля и домики; жёлтая спираль ступеней
  let helix;
  { const t = TW[2]; round(t, 1.7, 1.15, 'granite', 16); cyl(2.4, 2.6, 1.2, 'graniteD', t.x, t.base + 0.6, Z, {seg: 16});
    box(2.2, 5.2, 2.2, 'granite', t.x + 4.5, S(t.x + 4.5, Z - 1) + 2.6, Z - 1, {r: 0.05}); box(2.5, 0.3, 2.5, 'graniteD', t.x + 4.5, S(t.x + 4.5, Z - 1) + 5.3, Z - 1, {r: 0.04});
    for (const [x, z] of [[-6, -9], [5, -12], [8, -8]]) { const y = S(x, z); box(3, 1.6, 2, 'wall', x, y + 0.8, z, {r: 0.04}); const rf = add(new THREE.ConeGeometry(2.0, 1.2, 4), 'roofT', x, y + 2.2, z); rf.rotation.y = Math.PI / 4; rf.scale.set(1.05, 1, 0.72); }
    const r = rnd(9); for (let i = 0; i < 14; i++) { const x = lerp(-8, 8, r()), z = lerp(-2, 2.5, r()); if (Math.abs(x) < 3) continue; add(blob(0.5 + r() * 0.6, 200 + i, 0.3, 1.4, 1.2, 0.7, 1), 'cliff', x, z > 0 ? SHORE(z) : S(x, z), z); }
    const N = 6, sh = t.h - 2.4, pts = []; for (let i = 0; i <= N * 24; i++) { const u = i / (N * 24), a = u * N * Math.PI * 2, y = t.base + 0.3 + u * (sh - 0.5), rr = lerp(1.7, 1.15, (y - t.base) / sh) + 0.2;
      pts.push(new THREE.Vector3(t.x + Math.cos(a) * rr, y, Z + Math.sin(a) * rr)); }
    helix = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 48, 0.11, 5), 'yellowL', 0, 0, 0, {cast: false}); }
  // 2. Генуя: скала у моря, квадратная башня в два яруса с террасами, порт
  { const t = TW[1 + 2];
    const rk = add(blob(5.2, 77, 0.3, 1.6, 1, 1, 1), 'cliff', t.x, ROCK2 - 4.4, Z - 0.5); rk.scale.set(1.55, 1.0, 1.2); const rk2 = add(blob(3.4, 78, 0.3, 1.6), 'cliff', t.x - 5, 2.2, Z + 0.6); rk2.scale.set(1.3, 0.9, 1.1);
    box(6.5, 1.2, 6, 'cliff', t.x, ROCK2 + 0.1, Z, {r: 0.2}); box(5, 0.5, 5, 'lantD', t.x, ROCK2 + 0.5, Z, {r: 0.04});
    const y0 = t.base, h1 = 7.6, h2 = 6.8;
    box(3.3, h1, 3.3, 'lant', t.x, y0 + h1 / 2, Z, {r: 0.04});
    const terr = (y, w) => { box(w + 0.5, 0.3, w + 0.5, 'lantD', t.x, y + 0.15, Z, {r: 0.03});
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const off = (i - 1.5) / 3.5 * w; box(0.32, 0.5, 0.32, 'lant', t.x + off, y + 0.55, Z + s * (w / 2 + 0.1), {r: 0.02}); box(0.32, 0.5, 0.32, 'lant', t.x + s * (w / 2 + 0.1), y + 0.55, Z + off, {r: 0.02}); } };
    terr(y0 + h1, 3.3); box(2.6, h2, 2.6, 'lant', t.x, y0 + h1 + 0.3 + h2 / 2, Z, {r: 0.04}); terr(y0 + h1 + 0.3 + h2, 2.6);
    for (const yy of [2, 4.5]) for (const s of [-0.6, 0.6]) box(0.35, 0.8, 0.1, 'dome', t.x + s, y0 + yy, Z + 1.7, {r: 0.02, cast: false});
    cyl(0.95, 0.95, 0.4, 'lantD', t.x, y0 + h1 + 0.3 + h2 + 0.5, Z, {seg: 12});
    lantern(t, y0 + h1 + 0.3 + h2 + 0.7, 0.75);
    for (const [x, z, a] of [[26, -10, 2.4], [29, -14, 2.0]]) { const y = S(x, z); box(0.8, 8, 0.8, 'crane', x, y + 4, z, {r: 0.04}); const arm = box(8, 0.5, 0.5, 'crane', x - 2.5, y + 8.2, z, {r: 0.03}); arm.rotation.y = a; }
  }
  // 1. Иль-Вьерж: тёмный гранит, широкий цоколь; справа старый квадратный маяк 33 м с домом смотрителя; камни
  { const t = TW[4]; round(t, 1.9, 1.3, 'graniteD', 16); cyl(2.8, 3.0, 1.0, 'granite', t.x, t.base + 0.5, Z, {seg: 16});
    const ox = t.x + 5.5, oy = S(ox, Z), oh = 33 * K - 1.6; box(1.6, oh, 1.6, 'rw', ox, oy + oh / 2, Z, {r: 0.04}); box(2.1, 0.25, 2.1, 'dome', ox, oy + oh + 0.1, Z, {r: 0.03});
    add(new THREE.CylinderGeometry(0.5, 0.5, 0.8, 10), 'lampG', ox, oy + oh + 0.65, Z, {mat: {emissive: true, win: true, ei: 0.5}}); add(new THREE.ConeGeometry(0.65, 0.6, 10), 'dome', ox, oy + oh + 1.35, Z);
    box(4.5, 2.2, 3, 'wall', ox + 0.5, oy + 1.1, Z - 2.6, {r: 0.04}); const rf = add(new THREE.ConeGeometry(3.0, 1.3, 4), 'roofT', ox + 0.5, oy + 2.85, Z - 2.6); rf.rotation.y = Math.PI / 4; rf.scale.set(1.08, 1, 0.75);
    const r = rnd(11); for (let i = 0; i < 18; i++) { const x = lerp(t.x - 9, t.x + 10, r()), z = lerp(-3, 4, r()); if (Math.abs(x - t.x) < 3.4 && z < 0) continue; if (Math.abs(x - ox) < 2 && z < 0) continue; add(blob(0.5 + r() * 0.9, 300 + i, 0.3, 1.4, 1.2, 0.6, 1), 'cliff', x, z > 0 ? SHORE(z) - 0.1 : S(x, z), z); } }
  // Джидда: бело-серая башня 131 м с шаром наверху, вдали на берегу
  { const y = S(JX, JZ); cyl(1.0, 1.4, JH - 4, 'jdW', JX, y + (JH - 4) / 2, JZ, {seg: 14}); add(new THREE.SphereGeometry(2.3, 16, 10), 'jdW', JX, y + JH - 4.5, JZ);
    cyl(2.5, 2.5, 0.25, 'dome', JX, y + JH - 4.5, JZ, {seg: 16}); cyl(0.12, 0.12, 3, 'dome', JX, y + JH - 1.6, JZ, {seg: 5});
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 10), 'lampG', JX, y + JH - 2.0, JZ, {mat: {emissive: true, win: true, ei: 0.6}}); }
  // ленты высоты
  const tapes = {};
  const mkTape = (key, x, y0, h, z, xo) => { const g = new THREE.PlaneGeometry(0.24, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = y0 + h; m.position.set(x + xo, yt, z); m.renderOrder = 6; scene.add(m);
    const cap = box(0.6, 0.12, 0.1, 'dark', m.position.x, yt + 0.06, z, {r: 0.02, cast: false});
    const lead = box(Math.abs(xo) - 0.4, 0.06, 0.06, 'dark', x + xo / 2 + Math.sign(-xo) * 0.2, yt, z, {cast: false});
    tapes[key] = (p) => { m.scale.y = Math.max(0.001, h * p); m.visible = cap.visible = lead.visible = p > 0.005; }; };
  for (const t of TW) mkTape(t.key, t.x, t.base, t.h, Z + 3, t.key === 'b1' ? -3.8 : 3.6);
  mkTape('r117', 18, 0, 117 * K, 6, -6.5); mkTape('jd', JX, S(JX, JZ), JH, JZ + 2.6, -3.6);
  // лодки, облака, пальмы-деревья на холмах
  const boats = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); scene.add(g); box(2.6, 0.6, 0.9, i % 2 ? 'hull' : 'hull2', 0, 0.15, 0, {parent: g, r: 0.12}); box(1.0, 0.6, 0.7, 'rw', -0.3, 0.7, 0, {parent: g, r: 0.06}); boats.push(g); }
  { const r = rnd(41); for (let i = 0, n = 0; i < 300 && n < 40; i++) { const x = lerp(-70, 70, r()), z = lerp(-60, -9, r()); if (TW.some((t) => Math.abs(t.x - x) < 7) || Math.abs(x - JX) < 5) continue; tree(x, S(x, z) - 0.03, z, 0.6 + r() * 0.3, 0.5 + r() * 0.2, n + 400); n++; } }
  const clouds = [cloud(sky, -30, 40, -80, 3.2, 61), cloud(sky, 10, 46, -90, 3.8, 62), cloud(sky, 44, 38, -70, 2.6, 63), cloud(sky, -60, 44, -95, 4, 64)];

  // q: b5..b1 — 0..0.3 луч загорается, 0.3..1 лента; r117 — лента от моря до огня Генуи; fw — створная линия; hx — спираль ступеней; jd — лента Джидды
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    for (const tw of TW) { const p = q[tw.key] ?? 0; const on = sm(p / 0.3); tapes[tw.key](sm((p - 0.3) / 0.7));
      const g = lanterns[tw.key]; g.rotation.y = t * 0.7 + tw.x * 0.05; g.visible = on > 0.01;
      for (const [m, s] of g.userData.ms) { const a = g.rotation.y + s, dz = -Math.sin(a); m.opacity = 0.4 * on * sm((0.2 - dz) / 0.7); } }
    tapes.r117(sm(q.r117 ?? 0)); tapes.jd(sm(q.jd ?? 0));
    const fw = q.fw ?? 0; fwD.forEach((m, i) => (m.visible = fw * fwD.length > i + 0.5));
    const hx = sm(q.hx ?? 0), ic = helix.geometry.index.count; helix.geometry.setDrawRange(0, Math.floor(ic * hx / 6) * 6); helix.visible = hx > 0.003;
    boats.forEach((b, i) => { const dir = i % 2 ? -1 : 1, u = ((t * 0.012 + i * 0.27) % 1 + 1) % 1; b.position.set(dir * lerp(-60, 70, u), 0.05 * Math.sin(t * 1.3 + i), 22 + i * 7); b.rotation.set(0.03 * Math.sin(t + i), dir > 0 ? 0 : Math.PI, 0.03 * Math.sin(t * 1.1 + i)); });
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
