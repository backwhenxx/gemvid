// @ts-nocheck
// Мир «Топ-5 самых древних деревьев» (10.12): пять деревьев в ряд (1 ед. = 2 м), срез земли спереди, копия структуры derev.ts.
// 5 — кипарис Абаркух (Иран: охра, глинобитная стенка, домик с куполом), 4 — Мафусаил и 3 — Прометей (остистые сосны на белых камнях),
// 2 — Старый Тикко (маленькая ель на голом склоне, корень виден на срезе), 1 — Пандо (золотая осиновая роща, общий корень на срезе).
// q: sign 0..1 — табличка «?» у Мафусаила; cut 0..1 — Прометей падает, остаётся пень с кольцами;
//    tk 0..1 — у Тикко вырастают новые стволы; troot 0..1 — корень Тикко; pd 0..1 — роща вырастает слева направо;
//    proot 0..1 — общий корень Пандо; eat 0..1 — молодые побеги исчезают (их съели олени).
import * as THREE from 'three';
import {makeKit, cutFace, ground, hills, rnd, sm, lerp, hash3, vnoise} from '../kit';

export function S(x, z) { return 0.25 + 0.06 * Math.sin(x * 0.5 + z * 0.4) + 0.5 * sm((-z - 3) / 6) * (0.6 + 0.4 * Math.sin(x * 0.15)) + 2.2 * sm((-z - 12) / 14); }
const B = [(x) => S(x, 0), (x) => S(x, 0) - 0.3, (x) => S(x, 0) - 1.7 - 0.1 * Math.sin(x * 0.7), (x) => -3.6 + 0.3 * Math.sin(x * 0.3), (x) => -9 + 0.5 * Math.sin(x * 0.2), () => -30];
const LAYERS = ['grass', 'soil', 'clay', 'rock', 'deep'];
const Z = -4;
const CY = {x: -22, h: 12.5}, ME = {x: -12, h: 4.6}, PR = {x: -7, h: 4.4}, TK = {x: 1, z: -1.3, h: 2.6};
const G0 = 7, G1 = 25; // роща Пандо по x
const y0 = (x, z = Z) => S(x, z) - 0.08;
export const T = {
  cyp: [CY.x, y0(CY.x) + CY.h * 0.75, Z], cypBase: [CY.x, y0(CY.x) + 1.2, Z + 1.5],
  meth: [ME.x, y0(ME.x) + 3.4, Z], sign: [ME.x + 1.8, y0(ME.x + 1.8, Z + 2.2) + 1.5, Z + 2.2],
  prom: [PR.x, y0(PR.x) + 3.2, Z], stump: [PR.x, y0(PR.x) + 0.95, Z + 0.4],
  tk: [TK.x, y0(TK.x, TK.z) + 1.8, TK.z], troot: [TK.x, -0.75, 0.3],
  pando: [16, 7.5, Z], proot: [14, -0.8, 0.3], shoot: [15.5, 0.9, 1],
};
export const CAMS = {
  hook: {pos: [13.5, 1.6, 9], look: [15.5, 4.2, -4], fov: 46},
  c1: {pos: [17, 6, 26], look: [16, 3.5, -4], fov: 44},
  wide: {pos: [-10, 9, 36], look: [-14, 5, -4], fov: 44},
  c5: {pos: [-19, 6, 20], look: [-22, 6, -4], fov: 44},
  c4: {pos: [-10.5, 3.2, 9], look: [-12, 2.6, -4], fov: 44},
  c3: {pos: [-4.5, 3.4, 11], look: [-5.2, 2.0, -4], fov: 44},
  c2: {pos: [2.2, 1.6, 7.5], look: [1, 0.7, -1.3], fov: 44},
  c1b: {pos: [19, 3, 13], look: [16, 2.6, -4], fov: 46},
  fin: {pos: [14, 9, 34], look: [13, 4.5, -4], fov: 44},
  cover: {pos: [17, 6, 26], look: [16, 4, -4], fov: 44},
};

function signTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
  g.fillStyle = '#7a5134'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#f3e6c8'; g.fillRect(12, 12, 232, 136);
  g.fillStyle = '#3a2a1e'; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function build(scene, sky) {
  const K = makeKit(scene, {grass: '#a7b764', soil: '#7d5a44', clay: '#c98a5c', rock: '#8a8fa6', ochre: '#d9b27a', adobe: '#cf9e6c', adobeD: '#b9865a',
    dolo: '#e4ddd0', doloD: '#cbc3b6', deadW: '#d8cfc0', bark: '#7b5a44', pineG: '#3f7a5a', cypG: '#2f6b4f', cypG2: '#3f8360',
    aspen: '#eeeae0', aspenD: '#4a4440', aspY: '#e9b43a', aspY2: '#f2cf5a', aspO: '#e09a3a', root: '#5a3a28', ringL: '#e2c08e', ringD: '#b98b5a',
    tundra: '#9aa77a', hillMid: '#9cb48a', hillFar: '#b9c9d8', sprout: '#8fbf5a'});
  const {add, box, cyl, blob, tube, fir, cloud} = K;
  cutFace(K, LAYERS, (k, x) => B[k](x), -60, 60, []);
  ground(K, S, 'grass', -60, 60, -40, 1.0);
  hills(K, 'hillMid', -39.5, -80, (x, z) => S(x, -40) - 0.3 + 8 * sm((-z - 40) / 30) * (0.55 + 0.45 * Math.sin(x * 0.07 + 0.8)) + vnoise(x * 0.12, 0, z * 0.12), 3);
  hills(K, 'hillFar', -76, -170, (x, z) => 4 + 22 * sm((-z - 76) / 60) * (0.55 + 0.45 * Math.sin(x * 0.05 + 2.5)) + 2 * vnoise(x * 0.06, 3, z * 0.06), 6);
  { const r = rnd(3); for (let i = 0; i < 30; i++) { const x = lerp(-50, 50, r()), y = lerp(-8, -2.2, r()), rr = 0.2 + r() * 0.35; add(blob(rr, i, 0.25, 1.3, 1.3, 0.8, 0.5), 'dolo', x, y, 0.05, {cast: false, rot: [0, 0, r() * 3]}); } }

  // ── 5. Кипарис Абаркух: охристая площадка, низкая глинобитная стенка, домик с куполом
  { const b = y0(CY.x);
    cyl(5.2, 5.4, 0.3, 'ochre', CY.x, b + 0.12, Z, {seg: 20, cast: false});
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.4) continue; box(1.55, 0.55, 0.35, i % 2 ? 'adobe' : 'adobeD', CY.x + Math.cos(a) * 3.3, b + 0.5, Z + Math.sin(a) * 3.3, {r: 0.08, rot: [0, -a + Math.PI / 2, 0]}); }
    cyl(0.75, 1.0, CY.h * 0.35, 'bark', CY.x, b + CY.h * 0.175 + 0.2, Z, {seg: 10});
    for (let i = 0; i < 13; i++) { const u = i / 12, r = 2.1 * Math.sin(Math.PI * (0.12 + 0.82 * u)) * (1 - 0.55 * u) + 0.35, y = b + CY.h * (0.2 + 0.74 * u);
      add(blob(r, 100 + i, 0.2, 1.4, 1, 1.25, 1, 1), i % 3 ? 'cypG' : 'cypG2', CY.x + Math.sin(i * 1.7) * 0.15, y, Z + Math.cos(i * 1.3) * 0.15, {rot: [0, i * 0.8, 0]}); }
    const hx = CY.x - 7.5, hz = Z - 4, hy = y0(hx, hz);
    box(3.4, 2.2, 3.0, 'adobe', hx, hy + 1.1, hz, {r: 0.1});
    add(new THREE.SphereGeometry(1.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'adobeD', hx, hy + 2.2, hz, {});
    box(0.7, 1.2, 0.06, 'door', hx + 0.6, hy + 0.6, hz + 1.53, {r: 0.02, cast: false});
    box(0.5, 0.45, 0.06, 'glass', hx - 0.8, hy + 1.4, hz + 1.53, {r: 0.02, cast: false, mat: {emissive: 1, win: 1, ei: 0.6}});
  }

  // ── остистая сосна: витой ствол, серебряные мёртвые ветви, редкие пучки хвои
  const bristle = (x, z, h, seed, parent) => {
    const r = rnd(seed), P = [];
    for (let i = 0; i <= 5; i++) { const u = i / 5; P.push([Math.sin(u * 3 + seed) * 0.35 * u, u * h * 0.75, Math.cos(u * 2.5 + seed) * 0.25 * u]); }
    tube(P, 0.34, 'deadW', {parent, n: 20, rs: 8});
    tube(P.slice(0, 5).map((p, i) => [p[0] + 0.2 - 0.03 * i, p[1], p[2] + 0.12]), 0.2, 'bark', {parent, n: 16, rs: 7});
    const top = P[5];
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + r(), len = 1.0 + r() * 1.1, y = h * (0.45 + 0.1 * k), s = P[Math.min(5, 2 + (k >> 1))];
      const e = [s[0] + Math.cos(a) * len, y + 0.4 + r() * 0.6, s[2] + Math.sin(a) * len * 0.5];
      tube([[s[0], y - 0.3, s[2]], [(s[0] + e[0]) / 2, y + 0.1, (s[2] + e[2]) / 2], e], 0.09, k % 2 ? 'deadW' : 'bark', {parent, n: 8, rs: 5});
      add(blob(0.38 + r() * 0.2, seed + k, 0.25, 1.5, 1.2, 0.8, 1), 'pineG', e[0], e[1] + 0.1, e[2], {parent});
    }
    add(blob(0.45, seed + 9, 0.25, 1.5, 1.2, 0.9, 1), 'pineG', top[0] + 0.3, top[1] + 0.2, top[2], {parent});
  };
  const rocks = (x, n, seed) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 1 + r() * 3.2, px = x + Math.cos(a) * d, pz = Z + Math.sin(a) * d * 0.8 + 0.5; add(blob(0.25 + r() * 0.35, seed + i, 0.3, 1.4, 1.2, 0.7, 1), i % 2 ? 'dolo' : 'doloD', px, y0(px, pz) + 0.1, pz, {rot: [0, r() * 3, 0]}); } };
  // 4. Мафусаил
  { const g = new THREE.Group(); g.position.set(ME.x, y0(ME.x), Z); scene.add(g); bristle(0, 0, ME.h, 11, g);
    add(blob(1.6, 7, 0.2, 1.3, 1.3, 0.35, 1.1), 'doloD', ME.x, y0(ME.x) + 0.05, Z, {}); rocks(ME.x, 14, 21); }
  const sign = new THREE.Group(); sign.position.set(ME.x + 1.8, y0(ME.x + 1.8, Z + 2.2), Z + 2.2); scene.add(sign);
  cyl(0.06, 0.07, 1.3, 'wood', 0, 0.65, 0, {parent: sign, seg: 6});
  box(1.0, 0.62, 0.06, 'wood', 0, 1.45, 0, {parent: sign, r: 0.02});
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.54), new THREE.MeshStandardMaterial({map: signTex(), roughness: 1})); m.position.set(0, 1.45, 0.06); sign.add(m); }
  // 3. Прометей: падает вправо, остаётся пень с годовыми кольцами
  const prom = new THREE.Group(); prom.position.set(PR.x, y0(PR.x) + 0.9, Z); scene.add(prom); bristle(0, 0, PR.h, 37, prom);
  const rings = new THREE.Group(); scene.add(rings);
  { const b = y0(PR.x); cyl(0.4, 0.5, 0.9, 'bark', PR.x, b + 0.45, Z, {seg: 12});
    [[0.38, 'ringL'], [0.3, 'ringD'], [0.22, 'ringL'], [0.14, 'ringD'], [0.06, 'ringL']].forEach(([r, c], i) => cyl(r, r, 0.04, c, PR.x, b + 0.9 + 0.02 + i * 0.025, Z, {seg: 16, cast: false, parent: rings}));
    add(blob(1.4, 8, 0.2, 1.3, 1.3, 0.35, 1.1), 'doloD', PR.x, b + 0.02, Z, {}); rocks(PR.x + 0.5, 10, 41); }

  // ── 2. Старый Тикко: маленькая ель на голом склоне + корень на срезе
  { const r = rnd(51); for (let i = 0; i < 10; i++) { const x = TK.x + (r() - 0.5) * 6, z = TK.z - r() * 4; add(blob(0.2 + r() * 0.25, 60 + i, 0.3, 1.4, 1.2, 0.6, 1), 'doloD', x, y0(x, z) + 0.06, z, {}); } }
  cyl(2.8, 3.2, 0.25, 'tundra', TK.x, y0(TK.x, TK.z) + 0.05, TK.z - 0.8, {seg: 16, cast: false});
  fir(TK.x, y0(TK.x, TK.z) + 0.15, TK.z, 0.85);
  const kids = [[-0.9, -0.5, 0.55], [0.85, -0.3, 0.45], [0.2, -1.2, 0.5]].map(([dx, dz, s]) => { const g = new THREE.Group(); g.position.set(TK.x + dx, y0(TK.x + dx, TK.z + dz) + 0.15, TK.z + dz); scene.add(g);
    cyl(0.07, 0.1, 0.6, 'trunk', 0, 0.3, 0, {parent: g, seg: 6}); for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry((0.9 - i * 0.22), 1.0, 7), 'leafDark', 0, 0.85 + i * 0.55, 0, {parent: g, rot: [0, i, 0]}); g.userData.s = s; return g; });
  const troot = new THREE.Group(); troot.position.set(TK.x, S(TK.x, 0) - 0.35, 0.2); scene.add(troot);
  { const r = rnd(71); tube([[0, 0.2, 0], [0.05, -0.35, 0], [-0.1, -0.9, 0]], 0.12, 'root', {parent: troot, n: 10, rs: 6, cast: false});
    for (let k = 0; k < 7; k++) { const sx = k % 2 ? 1 : -1, d = 0.6 + r() * 1.3, y = -0.2 - r() * 0.7; tube([[0, y + 0.1, 0], [sx * d * 0.5, y - 0.15, 0], [sx * d, y - 0.25 - r() * 0.3, 0]], 0.05, 'root', {parent: troot, n: 8, rs: 5, cast: false}); } }

  // ── 1. Пандо: золотая осиновая роща, один общий корень
  const aspens = [];
  { const r = rnd(81);
    for (let i = 0; i < 46; i++) {
      const x = lerp(G0, G1, (i + r() * 0.8) / 46), z = Z + 2.6 - r() * 9, h = 6 + r() * 3.5;
      const g = new THREE.Group(); g.position.set(x, y0(x, z), z); scene.add(g);
      cyl(0.13, 0.2, h, 'aspen', 0, h / 2, 0, {parent: g, seg: 7});
      for (let k = 0; k < 3; k++) box(0.2, 0.06, 0.05, 'aspenD', Math.sin(k * 2 + i) * 0.04, 1 + k * h * 0.22, 0.15, {parent: g, r: 0.02, cast: false, rot: [0, 0, 0.3 * (k - 1)]});
      const n = 3 + (i % 3);
      for (let k = 0; k < n; k++) add(blob(0.85 + r() * 0.5, 200 + i * 7 + k, 0.2, 1.5, 1, 1.15, 1), ['aspY', 'aspY2', 'aspO'][(i + k) % 3], (r() - 0.5) * 1.3, h * (0.72 + 0.12 * k) + 0.3, (r() - 0.5) * 1.1, {parent: g});
      g.userData.u = (x - G0) / (G1 - G0); aspens.push(g);
    }
  }
  const shoots = [];
  { const r = rnd(91); for (let i = 0; i < 12; i++) { const x = lerp(G0 + 1, G1 - 1, r()), z = 1.4 - r() * 1.2; const g = new THREE.Group(); g.position.set(x, y0(x, z), z); scene.add(g);
    cyl(0.03, 0.05, 0.7, 'aspen', 0, 0.35, 0, {parent: g, seg: 5}); add(blob(0.24, 300 + i, 0.2, 1.4), 'sprout', 0.02, 0.78, 0, {parent: g}); add(blob(0.17, 320 + i, 0.2, 1.4), 'sprout', -0.12, 0.6, 0.05, {parent: g}); shoots.push(g); } }
  const proot = new THREE.Group(); proot.position.set(G0 - 1, 0, 0.2); scene.add(proot);
  { const r = rnd(97), L = G1 - G0 + 2, yb = (x) => S(G0 - 1 + x, 0) - 0.95 - 0.12 * Math.sin(x * 0.8);
    const P = []; for (let i = 0; i <= 24; i++) { const x = i / 24 * L; P.push([x, yb(x), 0]); } tube(P, 0.18, 'root', {parent: proot, n: 120, rs: 6, cast: false});
    for (let i = 0; i < 16; i++) { const x = 0.6 + i / 15 * (L - 1.2) + (r() - 0.5) * 0.4, yt = S(G0 - 1 + x, 0) - 0.32; tube([[x, yb(x), 0], [x + 0.15, (yb(x) + yt) / 2, 0], [x + 0.05, yt, 0]], 0.06, 'root', {parent: proot, n: 8, rs: 5, cast: false}); }
    for (let i = 0; i < 10; i++) { const x = r() * L, s = r() > 0.5 ? 1 : -1; tube([[x, yb(x), 0], [x + s * 0.5, yb(x) - 0.3, 0], [x + s * 0.9, yb(x) - 0.45, 0]], 0.04, 'root', {parent: proot, n: 6, rs: 5, cast: false}); } }

  // фон: ели на заднем склоне, облака
  for (let i = 0; i < 30; i++) { const x = -40 + i * 2.9 + hash3(i, 1, 1) * 1.4, z = Z - 9 - hash3(i, 2, 1) * 12; if ((x > G0 - 1 && x < G1 + 1 && z > Z - 12) || (x > -6 && x < 7)) continue; fir(x, S(x, z) - 0.05, z, 1.0 + hash3(i, 3, 1) * 0.6, false); }
  const clouds = [cloud(sky, -20, 26, -40, 3.0, 51), cloud(sky, 12, 30, -50, 3.5, 52), cloud(sky, 30, 22, -36, 2.0, 53), cloud(sky, -36, 32, -60, 4.0, 54)];

  const animate = (q) => {
    const t = q.t;
    clouds.forEach((g, i) => { g.userData.x0 ??= g.position.x; g.position.x = g.userData.x0 + t * (0.25 + 0.06 * i); });
    const sg = sm(q.sign ?? 0); sign.scale.setScalar(Math.max(0.001, sg)); sign.visible = sg > 0.01;
    const c = q.cut ?? 0; const f = c * c; prom.rotation.z = -1.42 * f; rings.visible = c > 0.03;
    const tk = q.tk ?? 0; kids.forEach((g, i) => { const s = sm((tk - i * 0.2) / 0.5) * g.userData.s; g.scale.setScalar(Math.max(0.001, s)); g.visible = s > 0.01; });
    const tr = sm(q.troot ?? 0); troot.scale.set(Math.max(0.001, tr), Math.max(0.001, tr), 1); troot.visible = tr > 0.01;
    const pd = q.pd ?? 1; for (const g of aspens) { const s = sm((pd * 1.25 - g.userData.u) / 0.25); g.scale.set(Math.max(0.001, 0.4 + 0.6 * s), Math.max(0.001, s), Math.max(0.001, 0.4 + 0.6 * s)); g.visible = s > 0.01; }
    const pr = sm(q.proot ?? 0); proot.scale.set(Math.max(0.001, pr), 1, 1); proot.visible = pr > 0.01;
    const e = q.eat ?? 0; shoots.forEach((g, i) => { const s = 1 - sm((e * 1.4 - (i % 6) * 0.07)); g.scale.setScalar(Math.max(0.001, s)); g.visible = s > 0.01; });
  };
  animate({t: 0});
  return {animate, T, wins: K.wins, lamps: K.lamps};
}
