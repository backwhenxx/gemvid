// @ts-nocheck
// Мир «Топ-5 самых тяжёлых колоколов» (04.12): ряд вдоль x (1 ед. = 1 м), река спереди (+z), колокола слева направо 5 → 1.
// 5 Тион-ин (Киото, павильон, бревно-било), 4 Лаврский (звонница, язык), 3 Мингун (опоры, пагода-руина; землетрясение),
// 2 Колокол удачи (красные колонны, жёлтая крыша, бревно), 1 Царь-колокол (постамент, Иван Великий, стена; пожар, вода, кусок).
// В реке — плот с колоколом Дхаммадзеди, тонет. Колокола — LatheGeometry по профилю с толщиной стенки.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, vnoise} from '../kit';

const Z = -3, PL = 0.12; // ось ряда, верх плит площадок
export function S(x, z) { return -0.05 + 0.04 * Math.sin(x * 0.3 + z * 0.2) + 1.2 * sm((-z - 10) / 14) * vnoise(x * 0.07, 2, z * 0.07); }
const BANK = (z) => -0.05 - 8.9 * sm((z - 4) / 9);
const PROF = {
  ru: [[1, 0], [0.97, 0.04], [0.88, 0.12], [0.78, 0.24], [0.7, 0.38], [0.65, 0.55], [0.62, 0.72], [0.61, 0.84], [0.56, 0.93], [0.42, 0.985], [0.2, 1], [0, 1]],
  jp: [[0.92, 0], [0.95, 0.03], [0.92, 0.08], [0.88, 0.3], [0.86, 0.6], [0.84, 0.82], [0.77, 0.92], [0.5, 0.99], [0, 1]],
  cn: [[1, 0], [0.96, 0.05], [0.86, 0.15], [0.8, 0.35], [0.77, 0.6], [0.75, 0.82], [0.68, 0.93], [0.45, 0.99], [0, 1]],
};
export const BL = [
  {key: 'b5', x: -36, H: 3.3, D: 2.8, y0: 1.75, prof: 'jp', role: 'bronzeD'},
  {key: 'b4', x: -18, H: 4.5, D: 4.5, y0: 2.3, prof: 'ru', role: 'lavra'},
  {key: 'b3', x: 0, H: 3.7, D: 4.95, y0: 1.0, prof: 'ru', role: 'mingun'},
  {key: 'b2', x: 18, H: 8.1, D: 5.1, y0: 2.3, prof: 'cn', role: 'luck'},
  {key: 'b1', x: 36, H: 6.14, D: 6.6, y0: 1.75, prof: 'ru', role: 'tsar'},
];
const RX = 52, RZ = 17, WL = -0.6, BED = -8.95; // плот Дхаммадзеди
const mid = (b) => [b.x, b.y0 + b.H * 0.5, Z];
export const T = {b5: mid(BL[0]), b4: mid(BL[1]), b3: mid(BL[2]), b2: [18, 2.3 + 6.5, Z], b1: [36, 1.75 + 3.6, Z],
  log5: [-33.6, 3.0, Z], log2: [22.4, 4.4, Z], tape2: [22.6, 10.2, Z + 3], piece: [40.5, 1.4, -0.3], pagoda: [-3, 14, -46], ivan: [40, 34, -26],
  cath: [-14, 12, -24], raft: [RX, 1.6, RZ], dno: [RX + 2.1, BED + 3.2, RZ + 0.5], tsarW: [33, 4.2, Z]};
const cam = (x, y, dz, dx = 5, dy = 2) => ({pos: [x + dx, y + dy, Z + dz], look: [x, y, Z], fov: 40});
export const CAMS = {
  hook: {pos: [45, 4, 14], look: [36, 4.4, -3], fov: 40},
  hook2: {pos: [48, 7, 22], look: [35, 4.6, -3], fov: 40},
  b5: {pos: [-32, 4.8, 14], look: [-36, 3.3, -3], fov: 40},
  b4: {pos: [-14, 6.4, 18], look: [-18, 4.6, -3], fov: 40},
  b3: {pos: [4, 5, 16], look: [0, 3.2, -3], fov: 40},
  b2: {pos: [23, 7.9, 22], look: [18, 6.4, -3], fov: 40}, b1: {pos: [43, 6.6, 20], look: [37.5, 4.2, -3], fov: 40},
  b1w: {pos: [47, 5.4, 13], look: [37, 3.4, -2], fov: 40},
  raft: {pos: [44, 7, 34], look: [52, -0.5, 16], fov: 40},
  dno: {pos: [46, 3.2, 33], look: [54, -6.6, 17.5], fov: 40},
  wide: {pos: [66, 17, 30], look: [12, 3, -4], fov: 40},
  cover: {pos: [50, 8, 20], look: [26, 4.6, -4], fov: 40},
};

export function build(scene, sky) {
  const Kc = makeKit(scene, {sand: '#e4cf9c', grass: '#9cbf6a', seabed: '#7d8f86', bronzeD: '#55524c', lavra: '#c59a4c', mingun: '#6f6152', luck: '#c9a04a', tsar: '#7e7d5e',
    tsarIn: '#4a4736', granite: '#a39a90', graniteD: '#7d756d', postJ: '#6b3b2c', roofJ: '#4d5058', redC: '#b83a2e', goldT: '#e2b23e', marble: '#ece6da', whiteW: '#f3eee4',
    green: '#5f8f6a', gold: '#e8bf4a', blueD: '#3d6fae', brickR: '#c39a78', brickD: '#7a5540', kremlin: '#b04a3a', iron: '#454850', maple: '#d8583a', maple2: '#ec8f3c',
    fire: '#f0642a', fire2: '#ffc23a', crack: '#ff7a2a', rope: '#cdb58a', logW: '#9a6a44', raftW: '#8c6440', palmLeaf: '#4f9a58', hillMid: '#93b79a', roofT: '#b85a3e', hillFar: '#b9c9d8', cliff: '#8f8a84'});
  const {add, box, cyl, blob, tree, fir, cloud, M} = Kc;
  if (scene.fog) { scene.fog.near = 70; scene.fog.far = 280; }
  // ── земля, берег, дно реки, вода, холмы
  const grid = (role, x0, x1, z0, z1, f, st = 1) => { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), P = [], I = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz); P.push(x, f(x, z), z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return add(g, role, 0, 0, 0, {cast: false}); };
  grid('grass', -90, 100, -75, 4, S, 1.2);
  grid('sand', -90, 100, 4, 14, (x, z) => BANK(z) + 0.06 * Math.sin(x * 0.5), 1);
  { const g = new THREE.PlaneGeometry(600, 400, 50, 40); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, BED - 0.05 + 0.5 * vnoise(p.getX(i) * 0.06, 1, p.getZ(i) * 0.06));
    g.computeVertexNormals(); add(g, 'seabed', 0, 0, 214, {cast: false}); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), M('water', {water: 1, opacity: 0.5, smooth: true})); water.geometry.rotateX(-Math.PI / 2); water.position.set(0, WL, 210); water.renderOrder = 5; scene.add(water);
  grid('hillMid', -130, 130, -135, -75, (x, z) => S(x, -75) + 7 * sm((-z - 75) / 40) * (0.55 + 0.45 * Math.sin(x * 0.05 + 0.8)) + vnoise(x * 0.1, 0, z * 0.1), 4);
  grid('hillFar', -220, 220, -270, -135, (x, z) => 6 + 18 * sm((-z - 135) / 90) * (0.55 + 0.45 * Math.sin(x * 0.03 + 2.5)) + 3 * vnoise(x * 0.05, 3, z * 0.05), 8);
  for (const b of BL) box(b.key === 'b2' ? 14 : 11, 0.3, 10, 'stone', b.x, PL - 0.15, Z, {r: 0.04, cast: false});

  // ── колокол: тело (с толщиной стенки), пояски, ушки; Царь-колокол — с отдельным куском
  const prof = (b) => { const P = PROF[b.prof], R = b.D / 2, Hb = b.H * 0.88;
    const r = (u) => { for (let i = 1; i < P.length; i++) if (u <= P[i][1] + 1e-6) { const [r0, u0] = P[i - 1], [r1, u1] = P[i]; return R * lerp(r0, r1, u1 > u0 ? (u - u0) / (u1 - u0) : 1); } return 0; };
    const th = (u) => R * (0.12 - 0.06 * u);
    const U = [0, 0.04, 0.08, 0.12, 0.18, 0.24, 0.31, 0.38, 0.46, 0.55, 0.64, 0.72, 0.8, 0.86, 0.9];
    return {R, Hb, r, th, U}; };
  const V2 = (x, y) => new THREE.Vector2(Math.max(0, x), y);
  const bells = {};
  const mkBell = (b, notch = null) => {
    const g = new THREE.Group(); g.position.set(b.x, b.y0, Z); scene.add(g);
    const {R, Hb, r, th, U} = prof(b), mt = {side: THREE.DoubleSide}, SEG = b.key === 'b1' ? 24 : 20;
    const inner = (u0, u1) => U.filter((u) => u >= u0 && u <= u1).concat([u0, u1]).filter((v, i, a) => a.indexOf(v) === i).sort((a, c) => c - a).map((u) => V2(r(u) - th(u), u * Hb));
    const outer = (u0, u1) => U.concat([0.93, 0.96, 0.985, 1]).filter((u) => u >= u0 && u <= u1).concat([u0, u1]).filter((v, i, a) => a.indexOf(v) === i).sort((a, c) => a - c).map((u) => V2(r(u), u * Hb));
    if (!notch) { add(new THREE.LatheGeometry([V2(0, 0.92 * Hb), ...inner(0, 0.9), ...outer(0, 1)], SEG), b.role, 0, 0, 0, {parent: g, mat: mt}); }
    else {
      const ys = notch.ys, [a0, a1] = notch.phi;
      add(new THREE.LatheGeometry([V2(0, 0.92 * Hb), ...inner(ys, 0.9), ...outer(ys, 1)], SEG), b.role, 0, 0, 0, {parent: g, mat: mt});
      const low = [...inner(0, ys), ...outer(0, ys)];
      add(new THREE.LatheGeometry(low, SEG, a1, Math.PI * 2 - (a1 - a0)), b.role, 0, 0, 0, {parent: g, mat: mt});
      const shp = new THREE.Shape(low.map((v) => new THREE.Vector2(v.x, v.y)));
      const cap = (phi, par, role) => { const m = add(new THREE.ShapeGeometry(shp), role, 0, 0, 0, {parent: par, mat: mt}); m.rotation.y = phi - Math.PI / 2; return m; };
      cap(a0, g, 'tsarIn'); cap(a1, g, 'tsarIn');
      // кусок: группа с центром в его середине
      const am = (a0 + a1) / 2, rc = r(ys / 2) - th(ys / 2) / 2, c = new THREE.Vector3(Math.sin(am) * rc, ys * Hb / 2, Math.cos(am) * rc);
      const pg = new THREE.Group(); pg.position.copy(c); g.add(pg); const inn = new THREE.Group(); inn.position.copy(c).multiplyScalar(-1); pg.add(inn);
      add(new THREE.LatheGeometry(low, Math.max(3, Math.round(SEG * (a1 - a0) / (Math.PI * 2)) + 2), a0, a1 - a0), b.role, 0, 0, 0, {parent: inn, mat: mt});
      cap(a0, inn, 'tsarIn'); cap(a1, inn, 'tsarIn');
      // светящиеся трещины по краям куска
      const glow = []; for (const a of [a0, a1]) { const m = box(0.09, ys * Hb, 0.09, 'crack', Math.sin(a) * (r(ys / 2) + 0.03), ys * Hb / 2, Math.cos(a) * (r(ys / 2) + 0.03), {parent: g, cast: false, mat: {emissive: true, ei: 1.4}}); glow.push(m); }
      { const m = box(r(ys) * (a1 - a0), 0.09, 0.09, 'crack', Math.sin(am) * (r(ys) + 0.03), ys * Hb, Math.cos(am) * (r(ys) + 0.03), {parent: g, cast: false, mat: {emissive: true, ei: 1.4}}); m.rotation.y = am; glow.push(m); }
      g.userData.piece = {pg, c: c.clone(), am, glow};
    }
    for (const [ua, ub] of [[0.6, 0.64], [0.8, 0.83]]) add(new THREE.LatheGeometry([V2(r(ua), ua * Hb), V2(r(ua) + 0.05, ua * Hb), V2(r(ub) + 0.05, ub * Hb), V2(r(ub), ub * Hb)], SEG), b.role, 0, 0, 0, {parent: g, mat: mt});
    if (!notch) add(new THREE.LatheGeometry([V2(r(0.1), 0.1 * Hb), V2(r(0.1) + 0.04, 0.1 * Hb), V2(r(0.14) + 0.04, 0.14 * Hb), V2(r(0.14), 0.14 * Hb)], SEG), b.role, 0, 0, 0, {parent: g, mat: mt});
    const cr = b.H - Hb; for (let k = 0; k < 4; k++) { const tq = add(new THREE.TorusGeometry(cr * 0.42, cr * 0.13, 5, 10, Math.PI), b.role, 0, Hb - 0.02, 0, {parent: g}); tq.rotation.y = k * Math.PI / 4; }
    cyl(cr * 0.22, cr * 0.26, cr * 0.5, b.role, 0, Hb + cr * 0.25, 0, {parent: g, seg: 8});
    bells[b.key] = g; return g;
  };
  // подвес от ушек до балки
  const hang = (b, beamY, par) => cyl(0.1, 0.1, beamY - (b.y0 + b.H) + 0.05, 'iron', 0, b.H + (beamY - (b.y0 + b.H)) / 2, 0, {parent: par, seg: 6});
  // волны звона: кольца в sky (без контура)
  const waves = {};
  const mkWaves = (b) => { const L = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 4, 48), new THREE.MeshBasicMaterial({color: '#fff3c8', transparent: true, opacity: 0, depthWrite: false}));
    m.geometry.rotateX(Math.PI / 2); m.position.set(b.x, b.y0 + b.H * (0.35 + 0.25 * i), Z); m.renderOrder = 9; sky.add(m); L.push(m); } waves[b.key] = L; };
  const setWaves = (b, ph, on) => waves[b.key].forEach((m, i) => { const u = Math.min(1, Math.max(0, ph - i * 0.12)); const s = b.D / 2 * (1.15 + 2.4 * u); m.scale.set(s, 1, s);
    m.material.opacity = on ? 0.6 * sm(u / 0.08) * (1 - u) : 0; m.visible = m.material.opacity > 0.01; });
  // бревно-било на верёвках: маятник от балки, ось вдоль z
  const mkLog = (b, beamY, hitY, len, rad) => { const {r, Hb} = prof(b), u = (hitY - b.y0) / Hb, xr = b.x + r(u) + 0.08 + len / 2;
    const pv = new THREE.Group(); pv.position.set(xr, beamY, Z); scene.add(pv); const L = beamY - hitY;
    cyl(rad, rad, len, 'logW', 0, -L, 0, {parent: pv, seg: 9, rot: [0, 0, Math.PI / 2]});
    cyl(rad * 0.7, rad, 0.3, 'logW', -len / 2 - 0.12, -L, 0, {parent: pv, seg: 9, rot: [0, 0, Math.PI / 2]});
    for (const s of [-0.32, 0.32]) cyl(0.03, 0.03, L, 'rope', s * len, -L / 2, 0, {parent: pv, seg: 4, cast: false});
    return pv; };

  // 5. Тион-ин: павильон на каменном цоколе, тёмная черепица, бревно; клёны и каменный фонарь
  let log5, log2, clap4, ming, mingFrame;
  { const b = BL[0], x = b.x; box(7.4, 0.6, 7.4, 'granite', x, PL + 0.3, Z, {r: 0.05}); const top = PL + 0.6;
    const beamY = b.y0 + b.H + 0.5;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.2, 0.24, beamY - top + 0.3, 'postJ', x + sx * 2.9, top + (beamY - top + 0.3) / 2, Z + sz * 2.9, {seg: 8});
    box(6.6, 0.35, 0.35, 'postJ', x, beamY + 0.1, Z, {r: 0.03}); for (const sz of [-1, 1]) box(6.6, 0.3, 0.3, 'postJ', x, beamY + 0.15, Z + sz * 2.9, {r: 0.03});
    const rf = add(new THREE.ConeGeometry(6.4, 2.4, 4), 'roofJ', x, beamY + 1.55, Z); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 1);
    box(1.0, 0.5, 1.0, 'roofJ', x, beamY + 2.8, Z, {r: 0.05});
    const g = mkBell(b); hang(b, beamY, g); mkWaves(b); log5 = mkLog(b, beamY, b.y0 + 1.0, 2.2, 0.2);
    // каменный фонарь
    const lx = x - 5.6, lz = Z + 3.5; box(0.5, 1.0, 0.5, 'granite', lx, PL + 0.5, lz, {r: 0.04}); box(0.9, 0.6, 0.9, 'granite', lx, PL + 1.3, lz, {r: 0.04});
    const lr = add(new THREE.ConeGeometry(0.85, 0.5, 4), 'granite', lx, PL + 1.85, lz); lr.rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(0.4, 0.3, 0.92), 'lamp', lx, PL + 1.32, lz, {mat: {emissive: true, win: true, ei: 0.6}});
  }
  // 4. Лаврский: белая звонница с зелёной крышей и золотой главкой; позади собор с синими куполами
  const onion = (x, y, z, r, role) => { const s = add(new THREE.SphereGeometry(r, 12, 8), role, x, y + r * 0.9, z); s.scale.set(1, 1.15, 1); add(new THREE.ConeGeometry(r * 0.45, r * 1.1, 12), role, x, y + r * 2.3, z); cyl(0.03 * r, 0.03 * r, r * 0.9, 'gold', x, y + r * 3.2, z, {seg: 4}); };
  { const b = BL[1], x = b.x, beamY = b.y0 + b.H + 0.6;
    for (const s of [-1, 1]) box(1.3, beamY + 0.6, 2.4, 'whiteW', x + s * 3.9, (beamY + 0.6) / 2, Z, {r: 0.05});
    box(9.4, 0.9, 2.6, 'whiteW', x, beamY + 0.9, Z, {r: 0.05}); box(0.5, 0.5, 0.5, 'iron', x, beamY + 0.2, Z, {r: 0.03});
    const rf = add(new THREE.ConeGeometry(3.4, 1.8, 4), 'green', x, beamY + 2.25, Z); rf.rotation.y = Math.PI / 4; rf.scale.set(1.4, 1, 0.6);
    cyl(0.4, 0.4, 0.8, 'green', x, beamY + 3.4, Z, {seg: 10}); onion(x, beamY + 3.75, Z, 0.55, 'gold');
    const g = mkBell(b); hang(b, beamY, g); mkWaves(b);
    // язык внутри: от ушек до низа (виден под краем)
    clap4 = new THREE.Group(); clap4.position.set(0, b.H * 0.8, 0); g.add(clap4);
    cyl(0.06, 0.06, b.H * 0.8 + 0.1, 'iron', 0, -(b.H * 0.8 + 0.1) / 2, 0, {parent: clap4, seg: 6}); add(new THREE.SphereGeometry(0.32, 10, 8), 'iron', 0, -b.H * 0.8 - 0.1, 0, {parent: clap4});
    // собор
    const cx = -13, cz = -24; box(11, 9, 10, 'whiteW', cx, 4.5, cz, {r: 0.05}); for (const s of [-1, 1]) box(11.4, 0.5, 10.4, 'whiteW', cx, 9.1, cz, {r: 0.04});
    for (const [dx, dz, rr, rl] of [[0, 0, 1.7, 'gold'], [-3.4, -2.8, 1.1, 'blueD'], [3.4, -2.8, 1.1, 'blueD'], [-3.4, 2.8, 1.1, 'blueD'], [3.4, 2.8, 1.1, 'blueD']]) { cyl(rr * 0.8, rr * 0.8, 2.2, 'whiteW', cx + dx, 10.4, cz + dz, {seg: 10}); onion(cx + dx, 11.4, cz + dz, rr, rl); }
    for (let i = 0; i < 5; i++) box(0.5, 2.2, 0.1, 'glassDark', cx - 4 + i * 2, 5, cz + 5.06, {r: 0.02, cast: false});
  }
  // 3. Мингун: две массивные опоры, балка, ярусная крыша; позади недостроенная кирпичная пагода с трещиной; пальмы
  { const b = BL[2], x = b.x, beamY = b.y0 + b.H + 0.6;
    mingFrame = new THREE.Group(); scene.add(mingFrame);
    for (const s of [-1, 1]) box(1.4, beamY + 0.4, 1.6, 'marble', x + s * 3.8, (beamY + 0.4) / 2, Z, {r: 0.05, parent: mingFrame});
    box(9.2, 0.8, 1.2, 'iron', x, beamY + 0.4, Z, {r: 0.04, parent: mingFrame});
    for (let k = 0; k < 3; k++) { const rf = add(new THREE.ConeGeometry(5.8 - k * 1.6, 1.1, 4), k % 2 ? 'goldT' : 'roofT', x, beamY + 1.35 + k * 0.9, Z, {parent: mingFrame}); rf.rotation.y = Math.PI / 4; rf.scale.set(1.1, 1, 0.55); }
    ming = mkBell(b); hang(b, beamY, ming); mkWaves(b);
    const px = -2, pz = -46, py = S(px, pz); box(28, 4, 24, 'brickR', px, py + 1.8, pz, {r: 0.1}); box(21, 12, 18, 'brickR', px, py + 9.5, pz, {r: 0.1});
    box(0.9, 10, 0.6, 'brickD', px + 3, py + 9.5, pz + 9.1, {r: 0.05, rot: [0, 0, 0.12]}); box(0.7, 6, 0.6, 'brickD', px - 6, py + 11, pz + 9.1, {r: 0.05, rot: [0, 0, -0.2]});
    box(3.4, 5, 0.4, 'brickD', px, py + 6.3, pz + 9.05, {r: 0.05});
    const r = rnd(5); for (let i = 0; i < 10; i++) { const xx = x - 11 + r() * 22, zz = lerp(-16, -8, r()); palm(xx, S(xx, zz) - 0.05, zz, 4 + r() * 2, r() * 6); }
  }
  function palm(x, y, z, h, a) {
    const dx = Math.cos(a) * 0.5, dz = Math.sin(a) * 0.25;
    Kc.tube([[x, y, z], [x + dx * 0.3, y + h * 0.5, z + dz * 0.3], [x + dx, y + h, z + dz]], 0.15, 'trunk', {n: 10, rs: 6});
    for (let i = 0; i < 7; i++) { const bb = i / 7 * Math.PI * 2 + a; const lf = box(2.3, 0.07, 0.55, 'palmLeaf', x + dx + Math.cos(bb) * 1.0, y + h - 0.25, z + dz + Math.sin(bb) * 1.0, {r: 0.02}); lf.rotation.set(0, -bb, -0.45); }
  }
  // 2. Колокол удачи: белая терраса, красные колонны, двойная жёлтая крыша, бревно; лента высоты
  const tapes = {};
  const mkTape = (key, x, y0, h, z) => { const g = new THREE.PlaneGeometry(0.2, 1); g.translate(0, -0.5, 0);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#ffd23a'})); m.position.set(x, y0 + h, z); m.renderOrder = 6; scene.add(m);
    const cap = box(0.6, 0.1, 0.08, 'dark', x, y0 + h + 0.05, z, {r: 0.02, cast: false}); const cap2 = box(0.6, 0.1, 0.08, 'dark', x, y0 - 0.02, z, {r: 0.02, cast: false});
    tapes[key] = (p) => { m.scale.y = Math.max(0.001, h * p); m.position.y = y0 + h; m.visible = cap.visible = cap2.visible = p > 0.005; }; };
  { const b = BL[3], x = b.x; box(13, 1.0, 12, 'marble', x, PL + 0.5, Z, {r: 0.06}); const top = PL + 1.0;
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(0.25, 0.7, 0.25, 'marble', x - 6 + i * 1.5, top + 0.35, Z + s * 5.8, {r: 0.03});
    const beamY = b.y0 + b.H + 0.5;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.38, 0.42, beamY - top + 0.4, 'redC', x + sx * 5, top + (beamY - top + 0.4) / 2, Z + sz * 4.6, {seg: 10});
    box(10.8, 0.6, 0.6, 'redC', x, beamY + 0.2, Z, {r: 0.04}); for (const sz of [-1, 1]) box(10.8, 0.5, 0.5, 'redC', x, beamY + 0.25, Z + sz * 4.6, {r: 0.04});
    const r1 = add(new THREE.ConeGeometry(9.2, 2.2, 4), 'goldT', x, beamY + 1.6, Z); r1.rotation.y = Math.PI / 4; r1.scale.set(1.05, 1, 0.92);
    box(5.6, 1.6, 5, 'redC', x, beamY + 3.2, Z, {r: 0.04});
    const r2 = add(new THREE.ConeGeometry(5.6, 2.0, 4), 'goldT', x, beamY + 4.9, Z); r2.rotation.y = Math.PI / 4; r2.scale.set(1.05, 1, 0.9);
    const g = mkBell(b); hang(b, beamY, g); mkWaves(b); log2 = mkLog(b, beamY, b.y0 + 2.0, 3.0, 0.3);
    mkTape('h2', x - b.D / 2 - 1.3, b.y0, b.H, Z + 3.2);
  }
  // 1. Царь-колокол: восьмигранный постамент, кусок; позади Иван Великий, красная стена с зубцами, ели
  let tsar, fires = [], arcs = [], steam = [];
  { const b = BL[4], x = b.x; cyl(4.3, 4.5, 1.6, 'granite', x, PL + 0.8, Z, {seg: 8}); cyl(4.5, 4.6, 0.2, 'graniteD', x, PL + 1.62, Z, {seg: 8});
    tsar = mkBell(b, {ys: 0.4, phi: [0.75, 1.3]});
    const ix = 40, iz = -27; let y = S(ix, iz);
    for (const [r0, h, role] of [[3.4, 15, 'whiteW'], [2.8, 10, 'whiteW'], [2.2, 7, 'whiteW'], [1.5, 4, 'whiteW']]) { cyl(r0 * 0.94, r0, h, role, ix, y + h / 2, iz, {seg: 8}); cyl(r0 * 1.06, r0 * 1.06, 0.4, 'whiteW', ix, y + h - 0.1, iz, {seg: 8}); for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; box(0.6, h * 0.35, 0.12, 'glassDark', ix + Math.sin(a) * r0 * 0.96, y + h * 0.6, iz + Math.cos(a) * r0 * 0.96, {cast: false, rot: [0, a, 0]}); } y += h; }
    onion(ix, y - 0.2, iz, 1.9, 'gold');
    for (let xx = 27; xx < 66; xx += 3) { box(3, 6, 2, 'kremlin', xx + 1.5, S(xx, -36) + 3, -36, {r: 0.04}); box(0.9, 1.2, 1.6, 'kremlin', xx + 1.5, S(xx, -36) + 6.6, -36, {r: 0.03}); }
    box(4.5, 11, 4.5, 'kremlin', 58, S(58, -36) + 5.5, -36, {r: 0.05}); const tr = add(new THREE.ConeGeometry(3.4, 5, 4), 'green', 58, S(58, -36) + 13.5, -36); tr.rotation.y = Math.PI / 4;
    for (let i = 0; i < 12; i++) { const xx = 20 + i * 3.8, zz = -40 - (i % 3) * 2; fir(xx, S(xx, zz), zz, 2.0 + (i % 4) * 0.3); }
    for (const fx of [-1, 1]) for (let i = 0; i < 4; i++) { const a = (fx > 0 ? 0.1 : 2.6) + i * 0.4, rr = 4.9; { const fg = new THREE.Group(); fg.position.set(x + Math.sin(a) * rr, PL, Z + Math.cos(a) * rr); scene.add(fg); add(new THREE.ConeGeometry(0.75, 3.0, 5), 'fire', 0, 1.5, 0, {parent: fg, cast: false, rot: [0, i, 0], mat: {emissive: true, ei: 1.1}}); add(new THREE.ConeGeometry(0.4, 1.8, 5), 'fire2', 0.1, 0.9, 0.35, {parent: fg, cast: false, rot: [0, i + 1, 0], mat: {emissive: true, ei: 1.2}}); fires.push(fg); } }
    for (const s of [-1, 1]) { const p0 = new THREE.Vector3(x + s * 11, 0.6, Z + 7), p2 = new THREE.Vector3(x + s * 1.8, b.y0 + b.H * 0.75, Z + 1.5), p1 = new THREE.Vector3(x + s * 6, b.y0 + b.H + 3.5, Z + 5);
      const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, p1, p2), 40, 0.16, 6); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#bfe2f7', transparent: true, opacity: 0.8, depthWrite: false})); m.renderOrder = 8; sky.add(m); arcs.push(m);
      box(0.5, 0.5, 0.9, 'iron', p0.x, 0.3, p0.z, {r: 0.04}); }
    steam = [Kc.smoke(x - 2.2, b.y0 + b.H * 0.6, Z + 2.4, 5, 1.0), Kc.smoke(x + 2.6, b.y0 + b.H * 0.5, Z + 2.0, 5, 1.0)];
  }
  // Дхаммадзеди: плот из брёвен с большим колоколом на реке
  const raft = new THREE.Group(); scene.add(raft);
  for (let i = 0; i < 8; i++) cyl(0.32, 0.32, 7, 'raftW', 0, 0, -2.6 + i * 0.75, {parent: raft, seg: 8, rot: [0, 0, Math.PI / 2]});
  for (const s of [-2.6, 2.6]) box(0.3, 0.25, 6, 'raftW', s, 0.35, 0, {parent: raft, r: 0.03});
  const dham = mkBell({key: 'bd', x: 0, y0: 0, H: 4.6, D: 4.8, prof: 'ru', role: 'mingun'}); scene.remove(dham); dham.position.set(0, 0, 0); const dhG = new THREE.Group(); dhG.add(dham); scene.add(dhG);
  { const r = rnd(77); for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 3.4 + r() * 5, x = RX + 2 + Math.cos(a) * d, z = RZ + 0.5 + Math.sin(a) * d * 0.7;
      if (i < 8) add(blob(0.5 + r() * 0.7, 500 + i, 0.3, 1.4, 1.2, 0.6, 1), 'cliff', x, BED + 0.1, z); else add(new THREE.ConeGeometry(0.25, 2 + r() * 1.5, 5), 'leafDark', x, BED + 1.2, z, {cast: false}); } }
  // деревья по зонам
  { const r = rnd(41); for (let i = 0, n = 0; i < 400 && n < 46; i++) { const x = lerp(-75, 75, r()), z = lerp(-60, -9, r()); if (BL.some((t) => Math.abs(t.x - x) < 8 && z > -12)) continue; if (x > -10 && x < 8 && z < -14) continue; if (x > 30 && x < 50 && z < -20 && z > -34) continue; if (x > -20 && x < -6 && z < -18 && z > -30) continue;
    if (x > 27) { fir(x, S(x, z) - 0.03, z, 1.8 + r() * 0.6); n++; continue; }
    if (x > -10 && x < 8) { palm(x, S(x, z) - 0.05, z, 4 + r() * 2, r() * 6); n++; continue; }
    tree(x, S(x, z) - 0.03, z, 1.4 + r() * 0.6, 1.1 + r() * 0.4, n + 400, x < -27 ? {leafA: 'maple', leafB: 'maple2'} : {}); n++; } }
  const clouds = [cloud(sky, -40, 42, -90, 3.4, 61), cloud(sky, 0, 48, -100, 3.8, 62), cloud(sky, 40, 40, -85, 2.8, 63), cloud(sky, 75, 46, -95, 3.6, 64)];

  // q: s5/s2 — удары бревном (3 и 2), s4 — язык (2 качания), quake/drop/lift — Мингун, fire/water/crack/fall — Царь-колокол,
  //    raft — плот приплывает, sink — тонет, h2 — лента высоты
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.08 * i); });
    const strike = (pv, b, p, n, A) => { pv.rotation.z = A * Math.sin(Math.PI * n * p) ** 2; const k = n * p; setWaves(b, k - Math.floor(k), k >= 1 && p < 1); };
    strike(log5, BL[0], q.s5 ?? 0, 3, 0.5); strike(log2, BL[3], q.s2 ?? 0, 2, 0.4);
    { const p = q.s4 ?? 0, n = 2; clap4.rotation.z = 0.16 * Math.sin(2 * Math.PI * n * p); const k = 2 * n * p - 0.5; setWaves(BL[1], k - Math.floor(k), k >= 0 && p < 1); }
    setWaves(BL[2], 0, false);
    { const b = BL[2], qk = q.quake ?? 0, dr = sm(q.drop ?? 0) * (1 - sm(q.lift ?? 0)), sh = 0.09 * Math.sin(Math.PI * Math.min(1, qk)) * (qk > 0 && qk < 1 ? 1 : 0);
      const jx = sh * Math.sin(t * 23), jz = sh * Math.sin(t * 17 + 1);
      mingFrame.position.set(jx, 0, jz); ming.position.set(b.x + jx + 0.3 * dr, b.y0 - 0.62 * dr, Z + jz); ming.rotation.z = -0.07 * dr; }
    { const b = BL[4], fi = q.fire ?? 0, wa = q.water ?? 0, on = sm(fi / 0.15) * (1 - sm((wa - 0.3) / 0.4));
      fires.forEach((m, i) => { const f = 0.75 + 0.25 * Math.sin(t * 9 + i * 1.7); m.scale.set(on, on * f, on); m.visible = on > 0.02; });
      arcs.forEach((m) => { const ic = m.geometry.index.count; const u = sm(wa / 0.4) * (1 - sm((wa - 0.85) / 0.15)); m.geometry.setDrawRange(0, Math.floor(ic * u / 6) * 6); m.visible = u > 0.01; });
      steam.forEach((f) => f(t, sm((wa - 0.25) / 0.2) * (1 - sm((wa - 0.9) / 0.1)) + 0.0001 * 0));
      const P = tsar.userData.piece, cr = q.crack ?? 0, fa = sm(q.fall ?? 0);
      P.glow.forEach((m) => { m.visible = cr > 0.02 && fa < 0.05; m.scale.set(1, Math.max(0.01, sm(cr)), 1); });
      const d = new THREE.Vector3(Math.sin(P.am), 0, Math.cos(P.am)), out = 2.2 * fa, drop = (b.y0 - PL - 0.02) * fa;
      P.pg.position.copy(P.c).addScaledVector(d, out); P.pg.position.y = P.c.y - drop + 0.5 * Math.sin(Math.PI * fa) * 0.6;
      P.pg.rotation.set(0, 0, 0); P.pg.rotateOnWorldAxis(new THREE.Vector3(Math.cos(P.am), 0, -Math.sin(P.am)), -0.25 * fa); }
    { const ra = sm(q.raft ?? 0), sk = q.sink ?? 0, tilt = sm(sk / 0.35), dn = sm((sk - 0.15) / 0.85);
      raft.position.set(RX + 18 * (1 - ra), -0.5 + 0.05 * Math.sin(t * 1.3) - 0.3 * tilt, RZ); raft.rotation.set(0.02 * Math.sin(t), 0, -0.4 * tilt + 0.15 * dn);
      const rz = raft.rotation.z, rx0 = raft.position.x - Math.sin(-rz) * 0.34 + 1.2 * tilt, ry = raft.position.y + Math.cos(rz) * 0.34 - 0.3 * tilt;
      dhG.position.set(rx0 + 1.0 * dn, ry + (BED + 0.15 - ry) * dn, RZ + 0.5 * dn); dhG.rotation.set(0, 0.4, rz * (1 - dn) - 0.12 * dn); }
    tapes.h2(sm(q.h2 ?? 0));
  };
  animate({t: 0});
  return {animate, T, wins: Kc.wins, lamps: Kc.lamps};
}
