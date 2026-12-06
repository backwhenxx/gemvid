// @ts-nocheck
// Мир «Топ-5 самых холодных мест» (06.12, по образцу iglu): снежная равнина, пять «станций» в ряд по x слева направо
// (5 — Снэг/Юкон в тайге, 4 — Верхоянск/Оймякон, 3 — Клинк/Гренландия, 2 — Восток, 1 — плато Антарктиды).
// У каждой — большой уличный градусник на столбе (шкала +20…−100), столбик падает параметром gN (0 — ноль градусов, 1 — рекорд).
// Справа равнина переходит в ледяное плато с застругами. Спутник (sat) и мягкое сияние (aur) — над плато.
import * as THREE from 'three';
import {makeKit, hills, rnd, sm, lerp, hash3, vnoise, house, fence} from '../kit';

export const SX = [-24, -12, 0, 12, 24];           // x станций (5..1)
const REC = [-63, -67.8, -69.6, -89.2, -98];      // рекорды
const TH = 6.2, TMAX = 20, TMIN = -100;            // высота шкалы и её пределы
const lev = (t) => (t - TMIN) / (TMAX - TMIN) * TH; // высота столбика над колбой

export function S(x, z) {
  const ice = sm((x + 4) / 12);                       // справа — ледяной щит
  const n = 0.22 * Math.sin(x * 0.31 + z * 0.23) + 0.25 * vnoise(x * 0.15, 1, z * 0.15);
  return n * (1 - 0.6 * ice) + 0.9 * ice + 2.2 * sm((-z - 22) / 16);
}

// градусник стоит слева-сзади от своей станции
const TX = (i) => SX[i] - 1.6, TZ = -2.2;
export const T = {
  ...Object.fromEntries(SX.map((x, i) => [`th${5 - i}`, [TX(i) + 0.05, S(TX(i), TZ) + 1.1 + lev(REC[i]), TZ + 0.3]])),
  ...Object.fromEntries(SX.map((x, i) => [`zero${5 - i}`, [TX(i) + 0.05, S(TX(i), TZ) + 1.1 + lev(0), TZ + 0.3]])),
  cabin: [SX[0] + 1.6, 1.6, -1.0], sock: [SX[0] + 2.9, 3.2, -3.4], village: [SX[1] + 1.6, 1.8, -1.2], smoke4: [SX[1] + 1.9, 4.4, -2.0],
  stela: [SX[1] + 3.0, 2.6, -0.6], mast: [SX[2] + 0.9, 3.6, -1.6], cups: [SX[2] + 0.9, 4.25, -1.6], panel: [SX[2] + 2.0, 1.6, -1.2],
  vostok: [SX[3] + 1.8, 2.6, -1.8], tractor: [SX[3] + 2.9, 1.2, 0.2], ridge: [SX[4] + 1.6, 1.25, -0.4], hollow: [SX[4] + 1.0, 1.0, 0.4],
  sat: [SX[4] - 1.0, 9.0, -6.0],
};
const camAt = (x, d = 13.5, y = 3.6, ly = 3.0) => ({pos: [x + 1.2, y, d], look: [x + 0.4, ly, -1.6], fov: 40});
export const CAMS = {
  hook0: {pos: [SX[4] + 0.4, 2.6, 8.5], look: [SX[4] - 0.6, 3.2, -1.8], fov: 40},
  hook: {pos: [SX[4] + 1.0, 3.2, 11.5], look: [SX[4] - 0.2, 3.4, -1.8], fov: 40},
  wide: {pos: [SX[4] - 3, 7.5, 27], look: [SX[4] - 4.5, 3.2, -4], fov: 40},
  c5: camAt(SX[0]), c4: camAt(SX[1]), c3: camAt(SX[2]), c2: camAt(SX[3]), c1: camAt(SX[4]),
  c1b: {pos: [SX[4] + 0.2, 4.4, 15.5], look: [SX[4] - 0.4, 4.6, -2.5], fov: 40},
  fin: {pos: [SX[4] - 4, 6.5, 24], look: [SX[4] - 5.5, 3.6, -3], fov: 40},
  cover: {pos: [SX[4] + 0.8, 3.4, 12.5], look: [SX[4] - 0.4, 3.4, -1.8], fov: 40},
};

export function build(scene, sky) {
  const K = makeKit(scene, {snowB: '#eef3f7', snowShade: '#d3deea', column: '#c8443a', board: '#f3eee4', post: '#7a5a44', tick: '#3a3f4c',
    yakut: '#8f6a4c', vostokR: '#c8553f', vostokW: '#e9e4da', panelD: '#2f4566', orange: '#e0883a', sock: '#e8823c', sat: '#c9ccd2', gold: '#d9b25a', drum: '#5b7fa6'});
  const {add, box, cyl, blob, fir, cloud, smoke} = K;

  // земля: гранёная сетка с цветом (снег, тени в низинах, голубоватый лёд справа)
  {
    const xs = [], zs = []; for (let x = -46; x <= 46 + 1e-6; x += 0.8) xs.push(x); for (let z = 40; z >= -40 - 1e-6; z -= 0.8) zs.push(z);
    const P = [], I = [], C = [], c = new THREE.Color(), c1 = new THREE.Color('#f4f7fa'), c2 = new THREE.Color('#cbd8e5'), c3 = new THREE.Color('#dbe9f3');
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      let x = xs[i], z = zs[j];
      if (i > 0 && j > 0 && i < xs.length - 1 && j < zs.length - 1) { x += (hash3(i, j, 1) - 0.5) * 0.35; z += (hash3(i, j, 2) - 0.5) * 0.35; }
      const y = S(x, z); P.push(x, y + (hash3(i, j, 3) - 0.5) * 0.06, z);
      c.copy(c1).lerp(c2, Math.min(1, Math.max(0, 0.5 - y)) * 0.5 + (hash3(i, j, 4) - 0.5) * 0.05).lerp(c3, sm((x - 4) / 14) * 0.5); C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, cc = a + xs.length, d = cc + 1; I.push(a, b, cc, b, d, cc); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.06})); m.receiveShadow = true; scene.add(m);
  }
  hills(K, 'snow', -39.5, -95, (x, z) => S(x, -40) + (x < 4 ? 9 : 3) * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.08 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -90, -175, (x, z) => 4 + (x < 10 ? 20 : 6) * sm((-z - 90) / 60) * (0.55 + 0.45 * Math.sin(x * 0.05 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);

  // ── градусники: столб, доска, шкала, трубка, колба, столбик
  const cols = [];
  SX.forEach((sx, i) => {
    const x = TX(i), z = TZ, y0 = S(x, z) - 0.1;
    cyl(0.16, 0.2, TH + 2.4, 'post', x, y0 + (TH + 2.4) / 2, z - 0.25, {seg: 8});
    box(1.15, TH + 1.6, 0.14, 'board', x, y0 + 0.4 + (TH + 1.6) / 2, z - 0.02, {r: 0.05});
    box(1.3, 0.16, 0.36, 'post', x, y0 + 0.4 + TH + 1.68, z - 0.02, {r: 0.04});
    box(1.22, 0.1, 0.4, 'snow', x, y0 + 0.4 + TH + 1.82, z - 0.02, {r: 0.04, cast: false});
    for (let t = TMAX; t >= TMIN - 1e-6; t -= 10) {
      const big = t % 50 === 0, yy = y0 + 1.1 + lev(t);
      box(big ? 0.46 : 0.26, big ? 0.09 : 0.06, 0.04, t === 0 ? 'column' : 'tick', x - 0.38 + (big ? 0 : -0.1), yy, z + 0.07, {r: 0.01, cast: false});
    }
    cyl(0.11, 0.11, TH + 0.3, 'white', x + 0.05, y0 + 1.1 + (TH + 0.3) / 2 - 0.1, z + 0.16, {seg: 10});
    add(new THREE.SphereGeometry(0.3, 14, 10), 'column', x + 0.05, y0 + 0.82, z + 0.18, {});
    const c = cyl(0.14, 0.14, 1, 'column', x + 0.05, 0, z + 0.16, {seg: 10, cast: false}); c.userData = {x, y0: y0 + 0.95, i}; cols.push(c);
  });

  // ── 5: Снэг, Юкон — тайга, избушка с дымом, полосатый ветроуказатель аэродрома
  { const r = rnd(5); for (let i = 0; i < 26; i++) { const x = lerp(-44, -15, r()), z = lerp(-34, -5, r()); if (Math.abs(x - SX[0]) < 4 && z > -9) continue; fir(x, S(x, z) - 0.05, z, 0.8 + r() * 0.6, true); } }
  for (const [x, z] of [[-20.2, -6.5], [-27.8, -5.2], [-19.6, -11]]) fir(x, S(x, z) - 0.05, z, 1.1, true);
  const g5 = new THREE.Group(); g5.position.set(SX[0] + 1.6, S(SX[0] + 1.6, -1.6) - 0.05, -1.6); g5.scale.setScalar(0.5); scene.add(g5);
  house(K, 0, -1.6, 1.6, {snow: true, parent: g5, wall: 'yakut'});
  const sm5 = smoke(SX[0] + 1.6 + 0.68, g5.position.y + 3.05, -2.3, 6, 0.55);
  { const x = SX[0] + 2.9, z = -3.4, y = S(x, z); cyl(0.05, 0.06, 3.2, 'metal', x, y + 1.6, z, {seg: 6});
    const sock = new THREE.Group(); sock.position.set(x, y + 3.05, z); scene.add(sock);
    for (let k = 0; k < 4; k++) add(new THREE.CylinderGeometry(0.22 - k * 0.035, 0.22 - (k + 1) * 0.035, 0.32, 10, 1, true), k % 2 ? 'white' : 'sock', 0.18 + k * 0.32, 0, 0, {parent: sock, rot: [0, 0, Math.PI / 2], mat: {side: THREE.DoubleSide}});
    g5.userData.sock = sock; }

  // ── 4: Верхоянск / Оймякон — два дома, дым столбом, поленница, стела
  const g4a = new THREE.Group(); g4a.position.set(SX[1] + 1.2, S(SX[1] + 1.2, -2) - 0.05, -2); g4a.scale.setScalar(0.5); scene.add(g4a);
  house(K, 0, -1.6, 1.6, {snow: true, parent: g4a, wall: 'yakut'});
  const g4b = new THREE.Group(); g4b.position.set(SX[1] + 4.6, S(SX[1] + 4.6, -6.5) - 0.05, -6.5); g4b.scale.setScalar(0.45); scene.add(g4b);
  house(K, 0, -1.6, 1.6, {snow: true, parent: g4b, wall: 'wood'});
  const sm4 = [smoke(g4a.position.x + 0.68, g4a.position.y + 3.05, -2.7, 7, 0.5), smoke(g4b.position.x + 0.61, g4b.position.y + 2.75, -7.1, 6, 0.45)];
  fence(K, S, SX[1] - 0.2, SX[1] + 3.1, 0.6, true);
  for (let k = 0; k < 9; k++) cyl(0.12, 0.12, 1.1, 'woodDark', SX[1] - 0.2 + (k % 3) * 0.26, S(SX[1], -0.6) + 0.12 + Math.floor(k / 3) * 0.22, -0.4, {rot: [Math.PI / 2, 0, 0], seg: 7});
  { const x = SX[1] + 3.0, z = -0.6, y = S(x, z); box(0.9, 0.3, 0.9, 'stone', x, y + 0.1, z, {r: 0.04}); box(0.42, 2.3, 0.42, 'white', x, y + 1.4, z, {r: 0.04}); add(new THREE.ConeGeometry(0.3, 0.5, 4), 'gold', x, y + 2.8, z, {rot: [0, Math.PI / 4, 0]}); }
  for (let k = 0; k < 2; k++) { const x = SX[1] - 3 + k * 7.5, z = -4.5 - k, y = S(x, z); cyl(0.05, 0.06, 2.8, 'woodDark', x, y + 1.4, z, {seg: 6}); const l = box(0.22, 0.12, 0.22, 'lamp', x + 0.12, y + 2.75, z, {mat: {emissive: 1, ei: 0.8, win: 1}, cast: false}); }

  // ── 3: Клинк, Гренландия — автоматическая метеостанция на ледяном щите
  const cups = new THREE.Group();
  { const x = SX[2] + 0.9, z = -1.6, y = S(x, z) - 0.05;
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const m = cyl(0.04, 0.05, 1.5, 'metal', x + Math.cos(a) * 0.45, y + 0.68, z + Math.sin(a) * 0.45, {seg: 5}); m.rotation.set(Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32); }
    cyl(0.05, 0.06, 4.0, 'metal', x, y + 2.0, z, {seg: 6});
    box(1.6, 0.06, 0.06, 'metal', x, y + 3.6, z, {r: 0.01});
    for (let k = 0; k < 4; k++) cyl(0.17, 0.17, 0.05, 'white', x - 0.6, y + 3.25 + k * 0.08, z, {seg: 10});
    cyl(0.13, 0.13, 0.09, 'white', x - 0.6, y + 3.6, z, {seg: 10});
    box(0.5, 0.42, 0.3, 'white', x + 0.25, y + 1.3, z + 0.08, {r: 0.03});
    cups.position.set(x + 0.62, y + 3.95, z); scene.add(cups); cyl(0.02, 0.02, 0.3, 'metal', x + 0.62, y + 3.75, z, {seg: 5});
    for (let k = 0; k < 3; k++) { const a = k * 2.094; box(0.36, 0.03, 0.03, 'metal', Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18, {parent: cups, rot: [0, -a, 0], cast: false}); add(new THREE.SphereGeometry(0.08, 8, 6, 0, Math.PI), 'white', Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36, {parent: cups, rot: [0, -a, 0], mat: {side: THREE.DoubleSide}}); }
    const px = SX[2] + 2.1, pz = -1.0, py = S(px, pz); cyl(0.04, 0.04, 1.1, 'metal', px, py + 0.5, pz, {seg: 5});
    const p = box(1.1, 0.06, 0.8, 'panelD', px, py + 1.15, pz, {r: 0.01}); p.rotation.x = 1.0;
    box(0.5, 0.45, 0.4, 'orange', SX[2] - 0.2, S(SX[2] - 0.2, 0.6) + 0.2, 0.6, {r: 0.04}); }
  // заструги — вытянутые гребни снега по ветру
  { const r = rnd(33); for (let i = 0; i < 55; i++) { const x = lerp(-6, 44, r()), z = lerp(-30, 10, r()); if (SX.some((sx) => Math.abs(x - sx) < 2.6 && z > -4.5 && z < 2.5)) continue;
    add(blob(0.5 + r() * 0.5, i * 3, 0.2, 1.4, 2.4, 0.38, 0.8, 1), r() > 0.5 ? 'snowB' : 'snow', x, S(x, z) + 0.02, z, {rot: [0, 0.5 + r() * 0.2, 0], cast: true}); } }

  // ── 2: станция Восток — дома на сваях, мачта, вездеход, бочки
  const g2 = new THREE.Group(); g2.position.set(SX[3], 0, 0); scene.add(g2);
  const y2 = S(SX[3] + 1.8, -2.4);
  for (const [dx, dz, w, h, col] of [[1.8, -2.4, 3.4, 1.4, 'vostokR'], [4.8, -6.4, 3.0, 1.2, 'vostokW']]) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.07, 0.07, 1.0, 'metal', dx + sx * (w / 2 - 0.25), y2 + 0.45, dz + sz * 0.55, {parent: g2, seg: 6});
    box(w, h, 1.5, col, dx, y2 + 0.95 + h / 2, dz, {parent: g2, r: 0.05});
    box(w + 0.15, 0.12, 1.65, 'snow', dx, y2 + 0.95 + h + 0.08, dz, {parent: g2, r: 0.04, cast: false});
    for (let k = 0; k < 3; k++) box(0.36, 0.3, 0.06, 'glass', dx - w / 2 + 0.6 + k * (w - 1.2) / 2, y2 + 0.95 + h * 0.58, dz + 0.77, {parent: g2, mat: {emissive: 1, win: 1, ei: 0.9}, cast: false});
  }
  cyl(0.06, 0.08, 5.2, 'metal', SX[3] + 3.6, y2 + 2.6, -4.2, {seg: 6}); box(0.9, 0.05, 0.05, 'metal', SX[3] + 3.6, y2 + 4.6, -4.2, {});
  const beacon = box(0.14, 0.14, 0.14, 'column', SX[3] + 3.6, y2 + 5.25, -4.2, {mat: {emissive: 1, ei: 0.6, win: 1}, cast: false});
  { const x = SX[3] + 2.9, z = 0.2, y = S(x, z); box(1.5, 0.6, 0.9, 'orange', x, y + 0.6, z, {r: 0.06}); box(0.7, 0.4, 0.8, 'orange', x + 0.25, y + 1.1, z, {r: 0.05}); box(0.5, 0.25, 0.05, 'glassDark', x + 0.25, y + 1.12, z + 0.43, {});
    for (const s of [-1, 1]) box(1.7, 0.3, 0.22, 'tyre', x, y + 0.17, z + s * 0.5, {r: 0.1}); }
  for (let k = 0; k < 5; k++) cyl(0.2, 0.2, 0.55, 'drum', SX[3] - 0.4 + (k % 3) * 0.42, S(SX[3], 0.8) + 0.27, 0.8 + Math.floor(k / 3) * 0.42, {seg: 10});

  // ── 1: плато — пусто: заструги, ямки, только градусник; над ним спутник
  for (let k = 0; k < 4; k++) { const x = SX[4] + 0.4 + k * 1.1, z = 0.6 - k * 0.5; add(blob(0.9, 70 + k, 0.18, 1.3, 2.6, 0.34, 0.9, 1), 'snowB', x, S(x, z) + 0.05, z, {rot: [0, 0.55, 0]}); }
  const sat = new THREE.Group(); scene.add(sat);
  box(0.5, 0.5, 0.75, 'sat', 0, 0, 0, {parent: sat, r: 0.04, cast: false}); box(0.3, 0.3, 0.12, 'gold', 0, 0, 0.42, {parent: sat, cast: false});
  for (const s of [-1, 1]) { box(1.4, 0.04, 0.6, 'panelD', s * 1.05, 0, 0, {parent: sat, cast: false}); }
  const beamM = new THREE.MeshBasicMaterial({color: '#cfe8ff', transparent: true, opacity: 0, depthWrite: false});
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 16, 1, true), beamM); beam.renderOrder = 8; scene.add(beam);
  // сияние: мягкие ленты в небе (полупрозрачные), только ночью по параметру aur
  const aurM = [], aur = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.PlaneGeometry(170, 26, 48, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, 14 * Math.sin(x * 0.03 + k * 1.7)); p.setY(i, p.getY(i) + 5 * Math.sin(x * 0.05 + k)); }
    const m = new THREE.MeshBasicMaterial({color: k === 1 ? '#a9d8e6' : '#b6e2cf', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false});
    const me = new THREE.Mesh(g, m); me.position.set(10 + k * 12, 70 + k * 9, -230 - k * 20); me.rotation.x = 0.25; me.renderOrder = -1; sky.add(me); aurM.push(m); aur.push(me);
  }
  const clouds = [cloud(sky, -30, 30, -120, 4, 51), cloud(sky, 10, 36, -140, 4.6, 52), cloud(sky, 40, 28, -110, 3.4, 53)];

  // q: g5..g1 — столбик (0 = 0 °C, 1 = рекорд), sat 0..1 — пролёт спутника, scan 0..1 — луч, aur 0..1, wind 0..1
  const animate = (q) => {
    const t = q.t;
    cols.forEach((c) => { const i = c.userData.i, k = sm(q['g' + (5 - i)] ?? 0), tt = lerp(0, REC[i], k), h = Math.max(0.04, lev(tt) + 0.15); c.scale.y = h; c.position.set(c.userData.x + 0.05, c.userData.y0 + h / 2, TZ + 0.16); });
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.3 + 0.06 * i); });
    sm5(t, 1); sm4.forEach((f) => f(t * 0.6, 1));
    if (g5.userData.sock) g5.userData.sock.rotation.y = -0.4 + 0.15 * Math.sin(t * 0.9);
    cups.rotation.y = t * 5.5 * (q.wind ?? 1);
    beacon.material.emissiveIntensity = 0.3 + 0.9 * (Math.sin(t * 3) > 0.6 ? 1 : 0.2);
    const sp = q.sat ?? 0; sat.visible = sp > 0.001 && sp < 0.999;
    sat.position.set(lerp(SX[4] - 14, SX[4] + 12, sp), 10.5 + 1.2 * Math.sin(sp * 3), -7); sat.rotation.set(0.2, 0.3, 0.1 + sp * 0.4);
    const sc = sm(q.scan ?? 0); beamM.opacity = 0.16 * sc * (sat.visible ? 1 : 0); beam.visible = beamM.opacity > 0.003;
    const by = S(sat.position.x, -3), H = sat.position.y - by - 0.4; beam.scale.set(1, H, 1); beam.position.set(sat.position.x, by + H / 2, -6.3); beam.rotation.set(0.05, 0, 0);
    const au = sm(q.aur ?? 0); aurM.forEach((m, k) => { m.opacity = au * (0.16 + 0.05 * Math.sin(t * 0.5 + k * 2)); }); aur.forEach((m, k) => { m.visible = au > 0.01; m.position.x = 10 + k * 12 + 4 * Math.sin(t * 0.15 + k); });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
