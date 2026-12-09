// @ts-nocheck
// Мир «Топ-5 самых высоких гейзеров» (10.12): долина гейзеров в ряд (1 ед. = 4 м), копия структуры fontany.ts без моря.
// Строккур 40 м (Исландия: мох, домики с красными крышами, канат вокруг), Старый Служака 55 м (Йеллоустон: гостиница из брёвен, мостки, ели),
// Гигант 76 м (конус-жерло, ели, мостки), Стимбот 123 м (Норрис: серая пустошь, сухие стволы, пар из трещин),
// Ваймангу 460 м (Новая Зеландия: зелёные холмы, кратер, чёрная вода с камнями).
// q: b5..b1 — 0..0.55 столб растёт, 0.55..1 лента высоты.
import * as THREE from 'three';
import {makeKit, house, rnd, sm, lerp, vnoise} from '../kit';

const K = 1 / 4, FZ = 12;
export function S(x, z) { return 0.35 + 0.05 * Math.sin(x * 0.4 + z * 0.3) + 1.6 * sm((-z - 8) / 16) + 0.8 * sm((-z - 20) / 20) * vnoise(x * 0.08, 0, z * 0.08); }
// mound: rT, rB, mh — бугор гейзерита; w0 — ширина столба у жерла
export const JT = [
  {key: 'b5', x: -62, h: 40 * K, lean: 0.04, rT: 0.9, rB: 3.2, mh: 0.45, w0: 0.6, dark: false},
  {key: 'b4', x: -32, h: 55 * K, lean: 0.03, rT: 0.7, rB: 4.6, mh: 1.1, w0: 0.5, dark: false},
  {key: 'b3', x: -2, h: 76 * K, lean: 0.03, rT: 0.8, rB: 2.8, mh: 1.6, w0: 0.6, dark: false},
  {key: 'b2', x: 30, h: 123 * K, lean: 0.03, rT: 1.1, rB: 4.8, mh: 0.6, w0: 0.8, dark: false},
  {key: 'b1', x: 84, h: 460 * K, lean: 0.04, rT: 4.2, rB: 7.0, mh: 0.6, w0: 2.6, dark: true},
];
JT.forEach((j) => { j.y0 = S(j.x, FZ) - 0.1; j.base = j.y0 + j.mh; });
const top = (j) => [j.x + j.lean * j.h, j.h + j.base - 1.5, FZ];
export const T = {b5: top(JT[0]), b4: top(JT[1]), b3: top(JT[2]), b2: top(JT[3]), b1: top(JT[4]),
  b5base: [-62, 0.9, FZ], b4base: [-32, 1.6, FZ], b3base: [-2, 2.0, FZ], b2base: [30, 1.1, FZ], b1base: [84, 1.2, FZ + 4],
  rope: [-62, 1.0, FZ + 4.2], ishouse: [-74, 3, -12], lodge: [-30, 5, -14], walk: [-14, 1.2, FZ + 7], dead: [40, 3, 4], vents: [22, 1, 18],
  rocks: [100, 40, FZ], hut: [104, 3, -6], crater: [84, 1.0, FZ + 6], hills: [90, 14, -60]};
// CAMS: числа — их читает scripts/camcheck.py (camJ считает от JT)
const camJ = (j, k = 2.3, side = 0.22) => { const d = j.h * k; return {pos: [j.x + d * side, j.h * 0.45 + 2, FZ + d], look: [j.x + j.lean * j.h * 0.5, j.h * 0.6, FZ], fov: 40}; };
export const CAMS = {
  hook: {pos: [112, 8, 130], look: [86, 46, 12], fov: 40},
  hook2: {pos: [118, 34, 168], look: [86, 60, 12], fov: 52},
  b5: camJ(JT[0]), b4: camJ(JT[1]), b3: camJ(JT[2]), b2: camJ(JT[3], 2.1, 0.12), b1: {pos: [108, 40, 168], look: [84, 62, 12], fov: 54},
  wide: {pos: [50, 40, 150], look: [-14, 16, 0], fov: 40},
  fin: {pos: [100, 46, 168], look: [72, 58, 4], fov: 54},
  cover: {pos: [118, 34, 168], look: [86, 60, 12], fov: 52},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {moss: '#8f9c5c', grass: '#9cbf6a', norris: '#cfc6b4', nzg: '#7fae5c', sinter: '#e8e1d2', sinterG: '#bdb7ad', mud: '#5b4d44',
    matO: '#d98a48', matY: '#e2c25a', pool: '#3aa7d6', poolDeep: '#2a78bf', spray: '#f2f8fb', roofT: '#c0443a', wallW: '#f1ece2',
    hillMid: '#93b79a', hillFar: '#b9c9d8', cliff: '#8f8a84', yellowL: '#f2c23a', bench: '#8a5a38', rope: '#d8b25a', deadW: '#d9d2c6'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = Kc;
  if (scene.fog) { scene.fog.near = 120; scene.fog.far = 420; } // большой мир: дальние планы без белой пелены
  if (sky.children[0]) sky.children[0].scale.setScalar(0.8);
  // ── земля по зонам
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / st)), nz = Math.max(1, Math.round((z1 - z0) / st)), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  const ZONES = [['moss', -160, -47], ['grass', -47, 14], ['norris', 14, 56], ['nzg', 56, 280]];
  for (const [r, a, b] of ZONES) { grid(r, a, b, -70, 60, S, 1.25); grid(r, a, b, 60, 260, S, 5); }
  grid('hillMid', -180, 280, -130, -70, (x, z) => S(x, -70) + 9 * sm((-z - 70) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -280, 320, -300, -130, (x, z) => 8 + 26 * sm((-z - 130) / 110) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);

  // ── бугры гейзерита: открытый усечённый конус + бассейн сверху (крышки нет — нет совпадающих плоскостей), рыжий пояс
  for (const j of JT) {
    const sinter = j.key === 'b2' ? 'sinterG' : 'sinter';
    cyl(j.rT, j.rB, j.mh + 0.25, sinter, j.x, j.y0 + (j.mh - 0.25) / 2, FZ, {seg: 22, open: true, cast: false});
    cyl(j.rB + 0.9, j.rB + 1.6, 0.4, j.dark ? 'mud' : 'matO', j.x, j.y0 + 0.05, FZ, {seg: 22, open: true, cast: false});
    add(new THREE.CircleGeometry(j.rB + 0.9, 22), j.dark ? 'mud' : 'matY', j.x, j.y0 + 0.25, FZ, {rot: [-Math.PI / 2, 0, 0], cast: false});
    add(new THREE.CircleGeometry(j.rT, 22), j.dark ? 'mud' : 'pool', j.x, j.base, FZ, {rot: [-Math.PI / 2, 0, 0], cast: false});
    if (!j.dark) add(new THREE.CircleGeometry(j.rT * 0.45, 16), 'poolDeep', j.x, j.base + 0.06, FZ, {rot: [-Math.PI / 2, 0, 0], cast: false});
  }
  // гейзерит Гиганта — обломанный конус: зубец сбоку
  add(blob(0.9, 301, 0.3, 1.3, 0.8, 1.6, 0.8), 'sinter', JT[2].x + 0.6, JT[2].base + 0.3, FZ - 0.5);
  // кратер Ваймангу: бровка из камней
  { const r = rnd(5), j = JT[4]; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, R = j.rB + 2.3 + r() * 0.8; add(blob(0.5 + r() * 0.6, 320 + i, 0.3, 1.3, 1.2, 0.7, 1), i % 3 ? 'stone' : 'mud', j.x + Math.cos(a) * R, j.y0 + 0.2, FZ + Math.sin(a) * R); } }

  // ── столбы: капли-комья, шапка пара, пена у основания
  const mk = (c, e, o) => new THREE.MeshLambertMaterial({color: c, emissive: e, emissiveIntensity: 0.3, transparent: true, opacity: o, depthWrite: false});
  const mistW = mk('#f2f8fc', '#a9c8da', 0.42), colW = mk('#eef7fc', '#9fc3d6', 0.86), mistD = mk('#8c8178', '#3a322c', 0.5), colD = mk('#4a3f38', '#1e1814', 0.92);
  const jets = {};
  const mkJet = (j, seed) => {
    const NC = j.dark ? 34 : 26, NM = 18, NF = 9, col = [], mist = [], foam = [];
    for (let i = 0; i < NC; i++) { const m = add(blob(1, seed + i, 0.14, 1.4), 'spray', 0, 0, 0, {material: j.dark ? colD : colW, cast: false, recv: false}); m.renderOrder = 9; col.push(m); }
    for (let i = 0; i < NM; i++) { const m = add(blob(1, seed + 40 + i, 0.2, 1.5), 'smoke', 0, 0, 0, {material: j.dark && i % 2 ? mistD : mistW, cast: false, recv: false}); m.renderOrder = 10; mist.push(m); }
    for (let i = 0; i < NF; i++) foam.push(add(blob(0.5, seed + 70 + i, 0.18, 1.5), j.dark ? 'mud' : 'spray', 0, 0, 0, {cast: false}));
    const NR = j.dark ? 16 : 0, rocks = []; for (let i = 0; i < NR; i++) rocks.push(add(blob(1.0 + (i % 4) * 0.45, seed + 90 + i, 0.3, 1.3, 1.2, 0.8, 1), 'stone', 0, 0, 0, {}));
    jets[j.key] = (h, t) => {
      const on = h > 0.3, H = h, w0 = j.w0, w1 = 0.7 + 0.03 * j.h + (j.dark ? 1.5 : 0);
      col.forEach((m, i) => { const u = (i + 0.5) / NC, wv = 1 + 0.15 * Math.sin(t * 8 + i * 1.7);
        m.visible = on; if (!on) return; m.position.set(j.x + j.lean * H * u * u + 0.08 * Math.sin(t * 3 + i), j.base + u * H, FZ);
        const r = lerp(w0, w1, u) * wv; m.scale.set(r, H / NC * 0.75 + 0.2, r); m.rotation.y = i * 1.3 + t; });
      const tx = j.x + j.lean * H, ty = j.base + H;
      mist.forEach((m, i) => { const u = ((t * 0.09 + i / NM) % 1 + 1) % 1, a = i * 2.39, R = 0.16 * H * u;
        m.visible = on && H > 4; if (!m.visible) return;
        m.position.set(tx + Math.cos(a) * R + 0.12 * H * u, ty - 0.55 * H * u * u + 0.5, FZ + Math.sin(a) * R * 0.6);
        const s = Math.max(0.01, (0.4 + 0.05 * j.h * (0.3 + u)) * sm(u / 0.15) * (1 - sm((u - 0.75) / 0.25)) * sm(H / j.h * 1.5)); m.scale.setScalar(s); m.rotation.y = i; });
      foam.forEach((m, i) => { const a = i / NF * Math.PI * 2 + t * 0.3, rr = w0 + 0.5 + 0.25 * Math.sin(t * 2 + i);
        m.visible = on; if (!on) return; m.position.set(j.x + Math.cos(a) * rr, j.base + 0.1 + 0.08 * Math.sin(t * 4 + i), FZ + Math.sin(a) * rr); m.scale.setScalar(0.9 + 0.3 * Math.sin(t * 3 + i * 2)); });
      // камни Ваймангу: летят по дугам вверх и падают вокруг (медленно — без ряби)
      rocks.forEach((m, i) => { const u = ((t * 0.16 + i / NR) % 1 + 1) % 1, a = i * 2.39, R = (10 + 14 * ((i * 0.618) % 1)) * u, hh = H * (0.25 + 0.4 * ((i * 0.37) % 1));
        m.visible = on && H > 20 && u < 0.97; if (!m.visible) return;
        m.position.set(j.x + Math.cos(a) * R, j.base + 4 * hh * u * (1 - u) + 0.3, FZ + Math.sin(a) * R * 0.7); m.rotation.set(t * 0.8 + i, i, t * 0.5); });
    };
  };
  JT.forEach((j, i) => mkJet(j, 1000 + i * 100));

  // 5. Строккур (Исландия): мох, канат на столбиках вокруг, домики с красными крышами, камни
  { const j = JT[0], r = rnd(21);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, R = 6.2; const x = j.x + Math.cos(a) * R, z = FZ + Math.sin(a) * R; cyl(0.06, 0.06, 1.0, 'woodDark', x, S(x, z) + 0.45, z, {seg: 6});
      const a2 = (i + 1) / 18 * Math.PI * 2, x2 = j.x + Math.cos(a2) * R, z2 = FZ + Math.sin(a2) * R, L = Math.hypot(x2 - x, z2 - z);
      const rp = box(L, 0.05, 0.05, 'rope', (x + x2) / 2, S(x, z) + 0.85, (z + z2) / 2, {r: 0.01, cast: false}); rp.rotation.y = -Math.atan2(z2 - z, x2 - x); }
    for (let i = 0; i < 7; i++) { const hx = lerp(-92, -52, i / 6) + r() * 1.5, hz = -10 - (i % 2) * 9 - r() * 2, y = S(hx, hz), hh = 1.6 + r() * 1.0, w = 2.4 + r() * 1.2;
      box(w, hh, 2.2, i % 3 ? 'wallW' : 'wood', hx, y + hh / 2, hz, {r: 0.04}); const rf = add(new THREE.ConeGeometry(w * 0.72, 1.3, 4), 'roofT', hx, y + hh + 0.65, hz); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.75);
      for (let k = 0; k < 2; k++) box(0.45, 0.6, 0.06, 'dark', hx - w / 4 + k * w / 2, y + hh * 0.55, hz + 1.14, {r: 0.01, cast: false}); }
    for (let i = 0; i < 16; i++) { const x = lerp(-120, -48, r()), z = lerp(-8, 40, r()); if (Math.hypot(x - j.x, z - FZ) < 8) continue; add(blob(0.4 + r() * 0.7, 340 + i, 0.3, 1.4, 1.2, 0.6, 1), 'stone', x, S(x, z), z); } }
  // 4–3. Йеллоустон: гостиница из брёвен, мостки со скамейками, ели, пар над горячими источниками
  { const g = new THREE.Group(); g.position.set(-30, S(-30, -16), -16); g.scale.setScalar(1.1); scene.add(g); house(Kc, 0, -3, 3, {parent: g, w: 12, wall: 'wood'}); }
  const WZ = FZ + 7.5;
  box(56, 0.12, 1.6, 'wood', -17, S(-17, WZ) + 0.45, WZ, {r: 0.02});
  for (let x = -44; x <= 10; x += 3) { box(0.14, 0.6, 0.14, 'woodDark', x, S(x, WZ) + 0.2, WZ - 0.7, {r: 0.01}); box(0.14, 0.6, 0.14, 'woodDark', x, S(x, WZ) + 0.2, WZ + 0.7, {r: 0.01}); }
  for (const x of [-38, -22, -8]) { box(1.6, 0.1, 0.45, 'bench', x, S(x, WZ) + 0.95, WZ - 1.25, {r: 0.02}); for (const dx of [-0.65, 0.65]) box(0.1, 0.45, 0.4, 'woodDark', x + dx, S(x, WZ) + 0.72, WZ - 1.25, {r: 0.01}); }
  { const r = rnd(9); let n = 0; for (let i = 0; i < 500 && n < 70; i++) { const x = lerp(-48, 14, r()), z = lerp(-6, -58, r()); if (x > -40 && x < -20 && z > -24 && z < -8) continue; fir(x, S(x, z) - 0.1, z, 1.0 + r() * 1.0); n++; } }
  const pools = [];
  for (const [px, pz] of [[-46, 22], [-16, 3], [8, 24]]) { cyl(1.7, 1.9, 0.3, 'matO', px, S(px, pz) - 0.1, pz, {seg: 18, cast: false}); cyl(1.3, 1.3, 0.3, 'pool', px, S(px, pz) - 0.05, pz, {seg: 18, cast: false}); pools.push(Kc.smoke(px + 0.3, S(px, pz) + 0.3, pz, 6, 1.0)); }
  // 2. Норрис (Стимбот): серая пустошь, сухие белые стволы, пар из трещин
  { const r = rnd(12); for (let i = 0; i < 16; i++) { const x = lerp(16, 54, r()), z = lerp(-30, 6, r()); if (Math.abs(x - 30) < 6 && z > 2) continue; cyl(0.12, 0.2, 3.5 + r() * 2.5, 'deadW', x, S(x, z) + 1.6, z, {seg: 6, rot: [0, 0, (r() - 0.5) * 0.25]}); }
    for (const [px, pz] of [[20, 20], [40, 26], [46, 0], [18, -4]]) pools.push(Kc.smoke(px, S(px, pz) + 0.1, pz, 6, 1.2));
    for (let i = 0; i < 12; i++) { const x = lerp(15, 55, r()), z = lerp(-8, 40, r()); if (Math.hypot(x - 30, z - FZ) < 7) continue; add(blob(0.3 + r() * 0.5, 360 + i, 0.3, 1.4, 1.2, 0.6, 1), 'stone', x, S(x, z), z); } }
  // 1. Ваймангу (Новая Зеландия): зелёные деревья, домик-приют на склоне, папоротники-кусты
  { const r = rnd(31); for (let i = 0; i < 40; i++) { const x = lerp(58, 150, r()), z = lerp(-60, -4, r()); if (Math.abs(x - 104) < 5 && z > -10) continue; tree(x, S(x, z) - 0.03, z, 0.8 + r() * 0.5, 0.6 + r() * 0.3, 800 + i); }
    const hx = 104, hz = -6, y = S(hx, hz); box(4, 2.2, 3, 'wood', hx, y + 1.1, hz, {r: 0.04}); const rf = add(new THREE.ConeGeometry(3.2, 1.4, 4), 'roofT', hx, y + 2.9, hz); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.8);
    box(0.8, 1.3, 0.06, 'dark', hx, y + 0.75, hz + 1.53, {r: 0.01, cast: false}); }
  // ── ленты высоты
  const tapes = {};
  const mkTape = (key, x, y0, h, z, xo) => { const g = new THREE.PlaneGeometry(0.4 + h * 0.004, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); const yt = y0 + h; m.position.set(x + xo, yt, z); m.renderOrder = 6; scene.add(m);
    const cap = box(1.0, 0.2, 0.1, 'dark', m.position.x, yt + 0.1, z, {r: 0.02, cast: false});
    const lead = box(Math.abs(xo) - 0.6, 0.1, 0.1, 'dark', x + xo / 2 + Math.sign(-xo) * 0.3, yt, z, {cast: false});
    tapes[key] = (p) => { m.scale.y = Math.max(0.001, h * p); m.visible = cap.visible = lead.visible = p > 0.005; }; };
  for (const j of JT) mkTape(j.key, j.x + j.lean * j.h, j.y0, j.h + j.mh, FZ + 3, j.key === 'b1' ? -14 : 0.3 * j.h + 1.2);
  const clouds = [cloud(sky, -60, 70, -160, 5, 61), cloud(sky, 0, 82, -180, 6, 62), cloud(sky, 60, 74, -150, 5, 63), cloud(sky, 110, 96, -190, 6, 64), cloud(sky, 170, 86, -190, 6, 65)];

  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    pools.forEach((f) => f(t, 1));
    for (const j of JT) { const p = q[j.key] ?? 0; jets[j.key](j.h * sm(p / 0.55), t); tapes[j.key](sm((p - 0.55) / 0.45)); }
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
