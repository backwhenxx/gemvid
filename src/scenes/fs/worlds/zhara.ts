// @ts-nocheck
// Мир «Топ-5 самых жарких мест Земли» (12.12, каркас lestnicy): пять мест в ряд вдоль x, вид с +z.
// Слева направо: 1 Лут (калуты — гребни, выдутые ветром, чёрная лава, яйцо), 2 Огненные горы (красные гребни, спутник),
// 3 Долина Смерти (белый солончак, бурые горы, дорога, градусник-башня 41 м), 4 Кувейт (станки-качалки, метеобудка),
// 5 Даллол (жёлто-зелёные кислотные озёра, соляные трубы, пар). У каждого места — большой градусник, столбик растёт до рекорда.
import * as THREE from 'three';
import {makeKit, rnd, sm, lerp, hash3, vnoise} from '../kit';

export const NEAR = 0.5;
const LX = -120, FX = -60, VX = 0, KX = 60, DX = 120;
const KT = 0.25; // ед. на градус
const TEMPS = {m1: 80.8, m2: 66.8, m3: 56.7, m4: 53.9, m5: 34.6};
const THX = {m1: LX + 14, m2: FX + 15, m3: VX + 14, m4: KX + 14, m5: DX + 15}, THZ = 8;
const THH = {m1: 24, m2: 24, m3: 30, m4: 24, m5: 24};
const EGG = [LX - 1, 11];

const flaming = (x, z) => 21 * Math.exp(-Math.pow((z + 30) / 9, 2)) * (1 - sm((Math.abs(x - FX) - 24) / 8)) * (0.72 + 0.28 * Math.abs(Math.sin(x * 0.55)));
const dvMount = (x, z) => 24 * Math.exp(-Math.pow((z + 52) / 11, 2)) * (1 - sm((Math.abs(x - VX) - 34) / 10)) * (0.7 + 0.3 * vnoise(x * 0.08, 1, z * 0.08));
const flat = (x, z) => Math.max(1 - sm((Math.abs(x - DX) - 22) / 6), 1 - sm((Math.abs(x - VX) - 24) / 6)) * (1 - sm((Math.abs(z) - 24) / 6));
const lava = (x, z) => (1 - sm((Math.hypot((x - LX) / 1.6, z - 9) - 9) / 3));
export function G(x, z) {
  let y = 0.9 * vnoise(x * 0.07, 0, z * 0.07) + 0.6 * Math.sin(x * 0.11 + z * 0.07);
  y *= 1 - flat(x, z);
  y += 8 * sm((-z - 60) / 30) + 14 * sm((-z - 100) / 50) + 3 * vnoise(x * 0.06, 2, z * 0.06) * sm((-z - 60) / 20);
  y = Math.max(y, flaming(x, z), dvMount(x, z));
  y = lerp(y, 0.5, lava(x, z));
  return y;
}

export const T = {
  ...Object.fromEntries(['m1', 'm2', 'm3', 'm4', 'm5'].map((k) => [k, [THX[k], G(THX[k], THZ) + 2.6 + TEMPS[k] * KT, THZ + 1.2]])),
  dPool: [DX - 6, 0.4, -2], dChim: [DX + 2, 2.5, -10], kPump: [KX - 8, 5, -10], kBox: [KX - 2, 3.4, 6],
  vSalt: [VX - 8, 0.4, 2], vTop: [VX + 14, 31, THZ + 0.5], vRoad: [VX - 12, 0.4, 16], vMount: [VX - 10, 18, -50],
  fRidge: [FX - 8, 18, -30], fSat: [FX, 40, -12], lKalut: [LX - 12, 7, -22], lLava: [LX + 4, 0.8, 6], lEgg: [EGG[0], 1.2, EGG[1]],
};
const cam = (X, d = 60, h = 15) => ({pos: [X + 16, h, d], look: [X + 6, 10, -2], fov: 40});
export const CAMS = {
  ov: {pos: [165, 78, 165], look: [-30, 8, -15], fov: 40},
  ov2: {pos: [185, 88, 160], look: [10, 8, -12], fov: 40},
  d5: cam(DX), d5b: {pos: [DX + 8, 12, 42], look: [DX + 4, 7, -3], fov: 40},
  k4: cam(KX), k4b: {pos: [KX + 6, 12, 44], look: [KX + 2, 8, -4], fov: 40},
  v3: cam(VX, 66, 20), v3b: {pos: [VX + 28, 24, 54], look: [VX + 10, 17, -2], fov: 40},
  f2: {pos: [FX + 14, 22, 70], look: [FX + 2, 14, -8], fov: 40}, f2b: {pos: [FX + 22, 20, 64], look: [FX + 6, 17, -6], fov: 40},
  l1: cam(LX, 64, 18), l1b: {pos: [LX + 16, 14, 48], look: [LX + 8, 11, 0], fov: 40},
  f2m: {pos: [-73.641, 21, 53.521], look: [FX + 4, 11, -8], fov: 40},
  egg: {pos: [LX + 4, 5.5, EGG[1] + 15], look: [EGG[0], 0.8, EGG[1]], fov: 40},
  cover: {pos: [LX + 22, 14, 60], look: [LX + 5, 10, 0], fov: 40},
};
export const ORBITS = {
  hook: {c: [LX + 4, 10, 0], r: [72, 56], h: [14, 6], a: [-55, 18], fov: 40},
  mid: {c: [FX + 4, 11, -8], r: [80, 64], h: [18, 10], a: [32, -16], fov: 40},
  fin: {c: [LX + 4, 10, 0], r: [56, 72], h: [6, 14], a: [18, -55], fov: 40},
};

export function build(scene, sky) {
  if (scene.fog) { scene.fog.near = 320; scene.fog.far = 900; }
  const Kt = makeKit(scene, {sand: '#e3bf86', sand2: '#d4a96e', kalut: '#c99b62', lavaB: '#3b3537', redR: '#c4553a', board: '#f7f3ea', tick: '#3a3f4c',
    merc: '#d8322a', glass: '#dfe9ee', pool1: '#d9c23a', pool2: '#86b85a', pool3: '#d08a3a', crust: '#efe3b8', chim: '#e6cf6a', jack: '#4a6a96', head: '#e0a43a',
    road: '#4c4c52', dash: '#f2d04a', boxW: '#f7f4ee', sat: '#dfe3ea', panel: '#3f6fb8', eggW: '#fbf7ee', yolk: '#f2a91c', steel: '#9aa3ad'});
  const {add, box, cyl, blob, cloud, smoke, M} = Kt;
  const VF = new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 1});
  const sun = scene.children.find((o) => o.isDirectionalLight);
  if (sun) { const c = sun.shadow.camera; c.left = -185; c.right = 185; c.top = 120; c.bottom = -120; c.near = 1; c.far = 800; c.updateProjectionMatrix(); sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.12; }
  const base = new THREE.Vector3(0, -2, -2), dir = new THREE.Vector3(), tgt = new THREE.Vector3(0, 20, -6);
  scene.onBeforeRender = (r_, s_, cm) => {
    if (cm && cm.isPerspectiveCamera) { sky.position.set(cm.position.x, 0, cm.position.z); sky.updateMatrixWorld(true); }
    if (!sun) return;
    if (!(sun.userData.set && sun.position.equals(sun.userData.set))) sun.userData.dir = dir.copy(sun.position).sub(base).normalize().clone();
    sun.target.position.copy(tgt); sun.target.updateMatrixWorld();
    sun.position.copy(tgt).addScaledVector(sun.userData.dir, 350); sun.updateMatrixWorld();
    sun.userData.set = sun.position.clone();
  };
  const col = new THREE.Color(), col2 = new THREE.Color();

  // ── земля
  {
    const xs = []; for (let x = -340; x <= 340 + 1e-6; x += Math.abs(x) < 170 ? 1 : 6) xs.push(x);
    const zs = []; for (let z = 210; z >= -140 - 1e-6; z -= z < 70 && z > -70 ? 1 : 3) zs.push(z);
    const P = [], Cc = [], I = [];
    const gcol = (x, z, y) => {
      if (lava(x, z) > 0.5) return '#3b3537';
      if (flaming(x, z) > 1.5 && flaming(x, z) >= y - 0.01) return y > 12 ? '#c4553a' : y > 6 ? '#b8603e' : '#c97a4a';
      if (dvMount(x, z) > 1.5 && dvMount(x, z) >= y - 0.01) return y > 14 ? '#8a6f62' : '#9c7c64';
      if (Math.abs(x - VX) < 26 && Math.abs(z) < 26 && flat(x, z) > 0.5) return '#f1ece0';
      if (Math.abs(x - DX) < 24 && Math.abs(z) < 26 && flat(x, z) > 0.5) return '#e8dcae';
      if (z < -70) return y > 16 ? '#c9a77e' : '#d6b483';
      return '#e3bf86';
    };
    for (let j = 0; j < zs.length; j++) for (let i = 0; i < xs.length; i++) {
      const x = xs[i], z = zs[j], y = G(x, z); P.push(x, y, z);
      col.set(gcol(x, z, y)); col.lerp(col2.set('#d2a670'), 0.25 * sm(vnoise(x * 0.09, 7, z * 0.09) * 1.6 - 0.4) * (1 - flat(x, z)));
      const s = 1 + (hash3(i, j, 5) - 0.5) * 0.06; Cc.push(col.r * s, col.g * s, col.b * s);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I);
    const ng = g.toNonIndexed(); ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, VF); m.receiveShadow = true; scene.add(m);
  }

  // ── градусники
  const th = {};
  for (const k of ['m1', 'm2', 'm3', 'm4', 'm5']) {
    const x = THX[k], z = THZ, H = THH[k], g = new THREE.Group(); g.position.set(x, G(x, z), z); scene.add(g);
    box(4.2, 3.2, 2.6, 'steel', 0, 0.1, 0, {parent: g, r: 0.2});
    box(3.0, H, 0.7, 'board', 0, 1.6 + H / 2, -0.4, {parent: g, r: 0.25});
    box(1.5, H - 2.4, 0.2, 'glass', 0, 1.6 + H / 2 + 0.6, 0.25, {parent: g, r: 0.08, cast: false});
    for (let t = 0; t <= 90 && t * KT + 2.6 < H; t += 10) box(t % 20 ? 0.6 : 1.0, 0.22, 0.3, 'tick', -1.05, 2.6 + t * KT, 0.12, {parent: g, r: 0.05, cast: false});
    const bulb = add(new THREE.SphereGeometry(1.45, 16, 12), 'merc', 0, 2.3, 1.0, {parent: g});
    const colm = cyl(0.55, 0.55, 1, 'merc', 0, 0, 1.0, {parent: g, seg: 12});
    colm.geometry.translate(0, 0.5, 0);
    th[k] = {g, colm, bulb, T: TEMPS[k]};
  }

  // ── 5 Даллол: кислотные озёра, соляные трубы, пар
  const pools = [];
  { const r = rnd(5), cs = ['pool1', 'pool2', 'pool3', 'pool1', 'pool2', 'pool1', 'pool3', 'pool2'];
    for (let i = 0; i < 8; i++) { const x = DX - 16 + (i % 4) * 8 + r() * 3, z = -16 + Math.floor(i / 4) * 12 + r() * 3, rr = 2.4 + r() * 1.8;
      cyl(rr + 0.7, rr + 0.9, 0.35, 'crust', x, 0.12, z, {seg: 14, cast: false});
      const p = cyl(rr, rr, 0.2, cs[i], x, 0.32, z, {seg: 14, cast: false}); pools.push(p); }
  }
  const chims = [];
  { const r = rnd(7); for (let i = 0; i < 6; i++) { const x = DX - 18 + i * 7 + r() * 2, z = -22 + r() * 6; chims.push(add(blob(1.2 + r() * 0.8, 700 + i, 0.25, 1.5, 1, 1.6, 1), i % 2 ? 'chim' : 'crust', x, 1.2, z)); } }
  const steam = [smoke(DX - 11, 3.2, -20, 6, 1.6), smoke(DX + 3, 3.2, -18, 6, 1.4), smoke(DX + 15, 3.2, -21, 6, 1.5)];

  // ── 4 Кувейт: станки-качалки и метеобудка
  const beams = [];
  for (const [x, z, s] of [[KX - 8, -10, 1.4], [KX + 6, -24, 1.2], [KX - 22, -30, 1.1]]) {
    const g = new THREE.Group(); g.position.set(x, G(x, z) - 0.1, z); g.scale.setScalar(s); scene.add(g);
    box(7, 0.5, 1.8, 'steel', 0, 0.25, 0, {parent: g});
    box(0.35, 4.2, 0.35, 'jack', -0.5, 2.3, -0.6, {parent: g, rot: [0.14, 0, 0]}); box(0.35, 4.2, 0.35, 'jack', -0.5, 2.3, 0.6, {parent: g, rot: [-0.14, 0, 0]});
    const pv = new THREE.Group(); pv.position.set(-0.5, 4.4, 0); g.add(pv);
    box(6.2, 0.5, 0.6, 'jack', 0.4, 0, 0, {parent: pv});
    box(0.8, 1.8, 0.7, 'head', 3.6, -0.5, 0, {parent: pv, r: 0.2});
    box(1.2, 1.2, 1.0, 'tick', -2.6, -0.6, 0, {parent: pv});
    cyl(0.7, 0.7, 0.4, 'jack', -2.6, -2.6, 0, {parent: g, rot: [Math.PI / 2, 0, 0], seg: 12});
    cyl(0.25, 0.3, 1.2, 'steel', 3.1, 0.9, 0, {parent: g, seg: 8});
    beams.push(pv);
  }
  const station = new THREE.Group(); station.position.set(KX - 3, G(KX - 3, 5), 5); scene.add(station);
  { for (const [dx, dz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(0.18, 1.6, 0.18, 'boxW', dx, 0.8, dz, {parent: station});
    box(1.8, 1.4, 1.6, 'boxW', 0, 2.3, 0, {parent: station, r: 0.08}); box(2.1, 0.18, 1.9, 'boxW', 0, 3.1, 0, {parent: station, r: 0.05});
    cyl(0.14, 0.16, 6, 'steel', 2.2, 3, 0, {parent: station, seg: 8}); }
  const anem = new THREE.Group(); anem.position.set(KX - 3 + 2.2, station.position.y + 6.2, 5); scene.add(anem);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; box(1.3, 0.1, 0.1, 'steel', Math.cos(a) * 0.65, 0, Math.sin(a) * 0.65, {parent: anem, rot: [0, -a, 0]}); add(new THREE.SphereGeometry(0.26, 10, 8), 'boxW', Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3, {parent: anem}); }

  // ── 3 Долина Смерти: дорога с разметкой
  box(50, 0.22, 4.4, 'road', VX, 0.1, 17, {r: 0.05, cast: false});
  for (let x = VX - 22; x < VX + 23; x += 5) box(2.2, 0.06, 0.35, 'dash', x, 0.24, 17, {r: 0.02, cast: false});

  // ── 2 Огненные горы: спутник с лучом
  const satG = new THREE.Group(); scene.add(satG);
  box(2.2, 2.2, 3.0, 'sat', 0, 0, 0, {parent: satG, r: 0.15}); box(6, 0.12, 2.2, 'panel', -4.4, 0, 0, {parent: satG, r: 0.04}); box(6, 0.12, 2.2, 'panel', 4.4, 0, 0, {parent: satG, r: 0.04});
  cyl(0.5, 0.8, 0.9, 'steel', 0, -1.5, 0, {parent: satG, seg: 10});
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 36, 20, 1, true), new THREE.MeshBasicMaterial({color: '#ffcf6a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide}));
  beam.renderOrder = 9; scene.add(beam);

  // ── 1 Лут: калуты, чёрные камни, яйцо
  { const r = rnd(11); for (let row = 0; row < 6; row++) for (let k = 0; k < 3; k++) {
      const x = LX - 26 + row * 7 + r() * 2.5, z = -14 - k * 22 - r() * 6; if (z > -12) continue;
      const h = 5 + r() * 5;
      add(blob(3.2, 1100 + row * 5 + k, 0.24, 1.4, 0.9, h / 3.2, 3.2), 'kalut', x, G(x, z) + h * 0.35, z, {rot: [0, (r() - 0.5) * 0.15, 0]});
    } }
  { const r = rnd(13); for (let i = 0, n = 0; i < 80 && n < 16; i++) { const x = LX + lerp(-13, 13, r()), z = lerp(2, 16, r()); if (lava(x, z) < 0.7 || Math.hypot(x - EGG[0], z - EGG[1]) < 3) continue; add(blob(0.4 + r() * 0.6, 1300 + n, 0.3, 1.4, 1.2, 0.6, 1), 'lavaB', x, 0.6, z); n++; } }
  const eggG = new THREE.Group(); eggG.position.set(EGG[0], 0.5, EGG[1]); scene.add(eggG);
  const shell = add(new THREE.SphereGeometry(0.6, 16, 12), 'eggW', 0, 0.8, 0, {parent: eggG}); shell.scale.set(1, 1.3, 1);
  const white = add(blob(1.4, 1400, 0.16, 1.2, 1, 0.09, 1), 'eggW', 0, 0.12, 0, {parent: eggG, cast: false});
  const yolk = add(new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'yolk', 0.15, 0.2, 0.1, {parent: eggG});

  const clouds = [cloud(sky, -170, 105, -285, 5.0, 61), cloud(sky, 40, 118, -300, 5.5, 62), cloud(sky, 220, 110, -255, 5.0, 64)];
  const cM = new THREE.MeshBasicMaterial({color: '#f8f2e6', fog: false});
  clouds.forEach((g) => g.traverse((m) => { if (m.isMesh) m.material = cM; }));

  // q: t — сек; m1..m5 0..1 — столбик градусника до рекорда; d5 0..1 — озёра наливаются; sat 0..1 — пролёт спутника (0 — нет);
  // egg 0..1 — яйцо падает и жарится
  const animate = (q) => {
    const t = q.t ?? 0;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.4 + 0.1 * i); });
    for (const k in th) { const o = th[k], p = sm(q[k] ?? 0), L = Math.max(0.15, 0.4 + o.T * KT * p); o.colm.scale.y = L - 0.1; o.colm.position.y = 2.3; }
    { const p = q.d5 ?? 1; pools.forEach((m, i) => { const s = sm(p * 2 - i / 8); m.visible = s > 0.01; m.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s)); }); }
    steam.forEach((f, i) => f(t + i * 1.7, 0.8));
    beams.forEach((b, i) => { b.rotation.z = 0.22 * Math.sin(t * 1.5 + i * 1.9); });
    anem.rotation.y = t * 3.2;
    { const s = q.sat ?? 0, on = s > 0.001 && s < 0.999; satG.visible = on; beam.visible = on;
      const x = lerp(FX - 45, FX + 45, s); satG.position.set(x, 40, -12); satG.rotation.y = 0.2;
      beam.position.set(x, 40 - 18, -12); beam.material.opacity = on ? 0.2 * sm(Math.min(s, 1 - s) * 6) * (Math.abs(x - FX) < 26 ? 1 : 0.5) : 0; }
    { const e = q.egg ?? 0, drop = sm(e / 0.3);
      shell.visible = e > 0.001 && e < 0.38; shell.position.y = lerp(5, 0.8, drop * drop);
      const f = sm((e - 0.36) / 0.4); white.visible = yolk.visible = f > 0.01; white.scale.setScalar(Math.max(0.01, f)); yolk.scale.setScalar(Math.max(0.01, sm((e - 0.36) / 0.25))); }
  };
  animate({t: 0});
  return {animate, T, wins: Kt.wins, lamps: Kt.lamps};
}
